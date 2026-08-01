import { describe, it, expect, vi, beforeEach } from "vitest";
import RestClient from "./rest-client";

// ─── Mock fetch ──────────────────────────────────────────────────────────────

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function jsonResponse(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
  };
}

function networkError() {
  return Promise.reject(new TypeError("Failed to fetch"));
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("RestClient", () => {
  let client: RestClient;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new RestClient();
  });

  it("instantiates with default baseUrl", () => {
    expect(client).toBeInstanceOf(RestClient);
  });

  it("fetchNodes calls GET /api/nodes", async () => {
    const nodes = [{ name: "Train", category: "modeling", inputs: [], outputs: [] }];
    mockFetch.mockResolvedValue(jsonResponse(nodes));

    const result = await client.fetchNodes();

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8420/api/nodes",
      undefined
    );
    expect(result).toEqual(nodes);
  });

  it("validateGraph calls POST /api/graph/validate with correct body", async () => {
    const graph = { nodes: [], links: [] };
    const expected = { valid: true, errors: [] };
    mockFetch.mockResolvedValue(jsonResponse(expected));

    const result = await client.validateGraph(graph);

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8420/api/graph/validate",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(graph),
      }
    );
    expect(result).toEqual(expected);
  });

  it("getKernelState calls GET /api/kernel/state", async () => {
    const state = { vram_used_mb: 1024, vram_total_mb: 8192, variables: {}, step_count: 0, status: "idle" };
    mockFetch.mockResolvedValue(jsonResponse(state));

    const result = await client.getKernelState();

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8420/api/kernel/state",
      undefined
    );
    expect(result).toEqual(state);
  });

  it("executeGraph calls POST /agent/v1/graph/execute", async () => {
    const graph = { nodes: [], links: [] };
    const expected = { status: "queued", job_id: "job-123" };
    mockFetch.mockResolvedValue(jsonResponse(expected));

    const result = await client.executeGraph(graph);

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8420/agent/v1/graph/execute",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(graph),
      }
    );
    expect(result).toEqual(expected);
  });

  it("synthesizeNode calls POST /agent/v1/node/synthesize", async () => {
    const spec = { type: "Train", inputs: {}, outputs: {} };
    const expected = { node_id: "node-abc", type: "Train" };
    mockFetch.mockResolvedValue(jsonResponse(expected));

    const result = await client.synthesizeNode(spec);

    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:8420/agent/v1/node/synthesize",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(spec),
      }
    );
    expect(result).toEqual(expected);
  });

  it("network errors are re-thrown with url", async () => {
    mockFetch.mockImplementation(() => networkError());

    await expect(client.fetchNodes()).rejects.toThrow("Network error: http://localhost:8420/api/nodes");
  });

  it("non-2xx responses throw with status info", async () => {
    mockFetch.mockResolvedValue(jsonResponse({ error: "not found" }, 404));

    await expect(client.fetchNodes()).rejects.toThrow("HTTP 404:");
  });

  it("invalid JSON throws with message", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.reject(new SyntaxError("Unexpected token")),
      text: () => Promise.resolve("not json"),
    });

    await expect(client.fetchNodes()).rejects.toThrow("Invalid JSON response");
  });

  it("trailing slashes are stripped from baseUrl", () => {
    const c = new RestClient("http://localhost:8420///");
    // Access private field for testing
    expect((c as any).base).toBe("http://localhost:8420");
  });
});
