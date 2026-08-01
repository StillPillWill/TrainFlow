"""TrainFlow configuration loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TRAINFLOW_")

    host: str = "0.0.0.0"
    port: int = 8420
    kernel_timeout: int = 30
    node_dirs: list[str] = ["workflows/"]
    workflow_dir: str = "workflows/"
    log_level: str = "INFO"
