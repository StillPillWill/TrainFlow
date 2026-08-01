// api/rest.ts — Real API client for TrainFlow backend
import { API_BASE } from '../lib/config';

export async function healthCheck(): Promise<{ status: string; version: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
  return res.json();
}

export async function executeGraph(graphData: any): Promise<{ prompt_id: string; status: string }> {
  const res = await fetch(`${API_BASE}/agent/v1/graph/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ graph: graphData }),
  });
  if (!res.ok) throw new Error(`Execute failed: ${res.status}`);
  return res.json();
}

export async function validateGraph(graphData: any): Promise<{ valid: boolean; errors?: string[] }> {
  const res = await fetch(`${API_BASE}/agent/v1/graph/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ graph: graphData }),
  });
  if (!res.ok) throw new Error(`Validate failed: ${res.status}`);
  return res.json();
}

export async function getNodeSchema(): Promise<any> {
  const res = await fetch(`${API_BASE}/agent/v1/schema`);
  if (!res.ok) throw new Error(`Schema fetch failed: ${res.status}`);
  return res.json();
}

export async function executePartialGraph(
  graphData: any,
  nodeId: string,
  mode: 'upstream' | 'downstream',
): Promise<{ execution_id: string; status: string; executed_nodes: string[]; results: Record<string, any> }> {
  const res = await fetch(`${API_BASE}/agent/v1/graph/execute-partial`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ graph: graphData, node_id: nodeId, mode }),
  });
  if (!res.ok) throw new Error(`Partial execute failed: ${res.status}`);
  return res.json();
}

export async function stopExecution(executionId?: string): Promise<void> {
  const url = executionId
    ? `${API_BASE}/agent/v1/graph/execution-stop?execution_id=${encodeURIComponent(executionId)}`
    : `${API_BASE}/agent/v1/graph/execution-stop`;
  const res = await fetch(url, { method: 'POST' });
  if (!res.ok) throw new Error(`Stop failed: ${res.status}`);
}