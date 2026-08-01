/**
 * WsClient — Native WebSocket client for TrainFlow backend.
 * No external dependencies. Pure TypeScript.
 * Compiled by: Hermes Leaf Compiler v12
 */

export type WsMessageType = 'metric' | 'state_change' | 'exception' | 'agent_action' | 'kernel_state';

export type WsStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export interface WsMessage {
  type: WsMessageType;
  data: Record<string, unknown>;
}

type Handler = (data: Record<string, unknown>) => void;

const BACKOFF_DELAYS = [1000, 2000, 4000, 8000, 16000, 30000];

export class WsClient {
  private url: string;
  private ws: WebSocket | null = null;
  private handlers: Map<string, Set<Handler>> = new Map();
  private _status: WsStatus = 'disconnected';
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private backoffIndex = 0;
  private intentionalClose = false;

  constructor(url: string = 'ws://localhost:8420/ws') {
    this.url = url;
  }

  get status(): WsStatus {
    return this._status;
  }

  /** Open WebSocket connection to the backend. */
  connect(): void {
    if (this._status === 'connected' || this._status === 'connecting') {
      return;
    }

    this.intentionalClose = false;
    this.setStatus('connecting');

    try {
      this.ws = new WebSocket(this.url);
    } catch (e) {
      console.error('[ws-client] Failed to create WebSocket:', e);
      this.setStatus('disconnected');
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.backoffIndex = 0;
      this.setStatus('connected');
    };

    this.ws.onclose = (event) => {
      this.ws = null;
      if (!this.intentionalClose) {
        this.setStatus('reconnecting');
        this.scheduleReconnect();
      } else {
        this.setStatus('disconnected');
      }
    };

    this.ws.onerror = (event) => {
      console.error('[ws-client] WebSocket error:', event);
    };

    this.ws.onmessage = (event) => {
      this.handleMessage(event.data);
    };
  }

  /** Close the WebSocket connection cleanly. No auto-reconnect. */
  disconnect(): void {
    this.intentionalClose = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close(1000, 'client disconnect');
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  /** Send a typed JSON message to the backend. */
  send(type: string, payload: object): void {
    if (this._status !== 'connected' || !this.ws) {
      console.warn('[ws-client] Cannot send — not connected');
      return;
    }
    const message = JSON.stringify({ type, payload });
    this.ws.send(message);
  }

  /** Register a handler for a specific message type. */
  on(type: string, handler: Handler): void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);
  }

  /** Unregister a previously registered handler. */
  off(type: string, handler: Handler): void {
    const set = this.handlers.get(type);
    if (set) {
      set.delete(handler);
      if (set.size === 0) {
        this.handlers.delete(type);
      }
    }
  }

  // --- Internal ---

  private setStatus(status: WsStatus): void {
    if (this._status === status) return;
    this._status = status;
    this.emit('status', { status });
  }

  private handleMessage(raw: string): void {
    try {
      const msg: WsMessage = JSON.parse(raw) as WsMessage;
      if (msg && msg.type) {
        this.emit(msg.type, msg.data ?? {});
      }
    } catch (e) {
      console.error('[ws-client] Failed to parse message:', e);
    }
  }

  private emit(type: string, data: Record<string, unknown>): void {
    const set = this.handlers.get(type);
    if (set) {
      for (const handler of set) {
        try {
          handler(data);
        } catch (e) {
          console.error(`[ws-client] Handler error for "${type}":`, e);
        }
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.intentionalClose) return;

    const delay = BACKOFF_DELAYS[Math.min(this.backoffIndex, BACKOFF_DELAYS.length - 1)];
    this.backoffIndex++;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }
}

export default WsClient;
