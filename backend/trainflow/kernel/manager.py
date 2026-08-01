"""IPyKernel process manager — bridges TrainFlow to a Python subprocess for code execution.

Uses a persistent Python subprocess with stdin/stdout pipe communication.
State persists across executions because the subprocess stays alive.
"""
import base64
import logging
import os
import subprocess
import sys
import threading
import time
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Sentinel for output boundaries
_DONE_MARKER = "__TRAINFLOW_DONE__"


class KernelManager:
    """Manages a persistent Python subprocess for executing training code."""

    def __init__(self, kernel_timeout: int = 60):
        self._process: Optional[subprocess.Popen] = None
        self._timeout = kernel_timeout
        self._variables: dict[str, Any] = {}
        self._step_count: int = 0
        self._lock = threading.Lock()

    def start(self) -> bool:
        """Start the persistent Python subprocess."""
        try:
            env = os.environ.copy()
            env["PYTHONUNBUFFERED"] = "1"
            env["PYTHONDONTWRITEBYTECODE"] = "1"

            self._process = subprocess.Popen(
                [sys.executable, "-u", "-i"],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                env=env,
                bufsize=1,
            )
            time.sleep(1.0)
            if self._process.poll() is None:
                logger.info("Kernel started (pid=%s)", self._process.pid)
                return True

            stderr_output = ""
            if self._process.stderr:
                try:
                    stderr_output = self._process.stderr.read()
                except Exception:
                    pass
            logger.error("Kernel exited immediately. stderr: %s", stderr_output[:500])
            self._process = None
            return False
        except Exception as e:
            logger.error("Failed to start kernel: %s", e)
            self._process = None
            return False

    def is_alive(self) -> bool:
        """Check if the kernel process is still running."""
        return self._process is not None and self._process.poll() is None

    def execute(self, code: str, timeout: float = 60.0) -> dict[str, Any]:
        """Execute Python code in the kernel and return results.

        Uses exec() inside the subprocess to run code with output capture.
        Variables persist between calls because the subprocess stays alive.
        """
        if not self.is_alive():
            if not self.start():
                return {"status": "error", "error": "Kernel not running and failed to restart"}

        try:
            with self._lock:
                # Base64 encoding prevents code injection (no triple-quote escaping issues)
                encoded = base64.b64encode(code.encode()).decode()
                wrapper = (
                    f"import base64; exec(base64.b64decode('{encoded}').decode())\n"
                    f"print('{_DONE_MARKER}' + 'ok')\n"
                )
                self._process.stdin.write(wrapper)
                self._process.stdin.flush()

            # Read output until we hit the done marker (with timeout)
            output_lines = []
            result_status = "ok"
            error_msg = None
            deadline = time.time() + timeout

            while time.time() < deadline:
                line = self._process.stdout.readline()
                if not line:
                    break
                line_stripped = line.rstrip("\n")
                if _DONE_MARKER in line_stripped:
                    result_status = "ok"
                    break
                output_lines.append(line_stripped)
            else:
                result_status = "error"
                error_msg = "Execution timed out"

            return {
                "status": result_status,
                "result": "\n".join(output_lines),
                "error": error_msg,
                "outputs": output_lines,
            }
        except Exception as e:
            logger.error("Kernel execute failed: %s", e)
            return {"status": "error", "error": str(e)}

    def shutdown(self):
        """Shut down the kernel process cleanly."""
        if self._process is not None:
            try:
                self._process.stdin.write("exit()\n")
                self._process.stdin.flush()
                self._process.wait(timeout=5)
            except Exception:
                try:
                    self._process.kill()
                    self._process.wait(timeout=2)
                except Exception:
                    pass
            self._process = None
            logger.info("Kernel shut down")

    @property
    def variables(self) -> dict[str, Any]:
        return self._variables

    @property
    def step_count(self) -> int:
        return self._step_count