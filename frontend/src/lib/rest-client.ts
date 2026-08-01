// ─── TrainFlow REST API Client ───────────────────────────────────────────────

export interface NodeSchema {
  name: string;
  category: string;
  inputs: { name: string; type: string }[];
  outputs: { name: string; type: string }[];
}

export interface KernelState {
  vram_used_mb: number;
  vram_total_mb: number;
  variables: Record<string, string>;
  step_count: number;
  status: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ExecutionResult {
  status: string;
  job_id: string;
}

export interface SynthesisResult {
  node_id: string;
  type: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (e) {
    throw new Error(`Network error: ${url}`);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new Error("Invalid JSON response");
  }
}

export class RestClient {
  private base: string;

  constructor(baseUrl: string = "http://localhost:8420") {
    this.base = baseUrl.replace(/\/+$/, "");
  }

  async fetchNodes(): Promise<NodeSchema[]> {
    return request<NodeSchema[]>(`${this.base}/api/nodes`);
  }

  async validateGraph(graph: object): Promise<ValidationResult> {
    return request<ValidationResult>(`${this.base}/api/graph/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(graph),
    });
  }

  async getKernelState(): Promise<KernelState> {
    return request<KernelState>(`${this.base}/api/kernel/state`);
  }

  async executeGraph(graph: object): Promise<ExecutionResult> {
    return request<ExecutionResult>(`${this.base}/agent/v1/graph/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(graph),
    });
  }

  async synthesizeNode(nodeSpec: object): Promise<SynthesisResult> {
    return request<SynthesisResult>(`${this.base}/agent/v1/node/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nodeSpec),
    });
  }
}

export default RestClient;
