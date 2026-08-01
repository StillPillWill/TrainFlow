/**
 * Tests for WsClient — ws-client.ts
 * Uses vitest. Run: npx vitest run src/lib/ws-client.test.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import WsClient from './ws-client';

// Mock WebSocket globally
class MockWebSocket {
  static instances: MockWebSocket[] = [];

  url: string;
  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  readyState = 0; // CONNECTING

  constructor(url: string) {
    this.url = url;
    MockWebSocket.instances.push(this);
  }

  send = vi.fn();
  close = vi.fn(() => {
    this.readyState = 3; // CLOSED
  });

  simulateOpen() {
    this.readyState = 1; // OPEN
    this.onopen?.(new Event('open'));
  }

  simulateMessage(data: string) {
    this.onmessage?.(new MessageEvent('message', { data }));
  }

  simulateClose(code = 1000) {
    this.readyState = 3;
    this.onclose?.(new CloseEvent('close', { code }));
  }

  simulateError() {
    this.onerror?.(new Event('error'));
  }
}

beforeEach(() => {
  MockWebSocket.instances = [];
  vi.stubGlobal('WebSocket', MockWebSocket);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('WsClient', () => {
  it('instantiates with default url', () => {
    const client = new WsClient();
    expect(client).toBeDefined();
  });

  it('starts with disconnected status', () => {
    const client = new WsClient();
    expect(client.status).toBe('disconnected');
  });

  it('connect() changes status to connecting then connected', () => {
    const client = new WsClient();
    client.connect();

    expect(client.status).toBe('connecting');
    expect(MockWebSocket.instances.length).toBe(1);

    MockWebSocket.instances[0].simulateOpen();
    expect(client.status).toBe('connected');
  });

  it('on/off register and unregister handlers', () => {
    const client = new WsClient();
    const handler = vi.fn();

    client.on('metric', handler);
    client.connect();
    MockWebSocket.instances[0].simulateOpen();

    MockWebSocket.instances[0].simulateMessage(JSON.stringify({ type: 'metric', data: { loss: 0.5 } }));
    expect(handler).toHaveBeenCalledWith({ loss: 0.5 });

    client.off('metric', handler);
    MockWebSocket.instances[0].simulateMessage(JSON.stringify({ type: 'metric', data: { loss: 0.3 } }));
    expect(handler).toHaveBeenCalledTimes(1); // not called again
  });

  it('send() serializes to JSON and calls ws.send()', () => {
    const client = new WsClient();
    client.connect();
    MockWebSocket.instances[0].simulateOpen();

    client.send('subscribe', { channel: 'ticks' });
    expect(MockWebSocket.instances[0].send).toHaveBeenCalledWith(
      JSON.stringify({ type: 'subscribe', payload: { channel: 'ticks' } })
    );
  });

  it('reconnects after disconnect with exponential backoff', () => {
    const client = new WsClient();
    client.connect();
    MockWebSocket.instances[0].simulateOpen();

    // Simulate server disconnect
    MockWebSocket.instances[0].simulateClose(1006);
    expect(client.status).toBe('reconnecting');

    // First reconnect after 1s
    vi.advanceTimersByTime(1000);
    expect(MockWebSocket.instances.length).toBe(2);
    MockWebSocket.instances[1].simulateOpen();

    // Disconnect again
    MockWebSocket.instances[1].simulateClose(1006);

    // Second reconnect after 2s
    vi.advanceTimersByTime(2000);
    expect(MockWebSocket.instances.length).toBe(3);
  });

  it('does not reconnect after intentional disconnect', () => {
    const client = new WsClient();
    client.connect();
    MockWebSocket.instances[0].simulateOpen();

    client.disconnect();
    expect(client.status).toBe('disconnected');

    vi.advanceTimersByTime(60000);
    expect(MockWebSocket.instances.length).toBe(1); // no new instances
  });

  it('does not connect twice', () => {
    const client = new WsClient();
    client.connect();
    client.connect(); // should be no-op
    expect(MockWebSocket.instances.length).toBe(1);
  });

  it('emits status events on status changes', () => {
    const client = new WsClient();
    const statusHandler = vi.fn();
    client.on('status', statusHandler);

    client.connect();
    expect(statusHandler).toHaveBeenCalledWith({ status: 'connecting' });

    MockWebSocket.instances[0].simulateOpen();
    expect(statusHandler).toHaveBeenCalledWith({ status: 'connected' });
  });
});
