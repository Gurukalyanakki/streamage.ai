/**
 * Centralized Real-time WebSocket Client for Streamage.ai
 * Handles channel subscriptions, auto-reconnection with exponential backoff,
 * heartbeat ping/pong, and type-safe event dispatching.
 */

export type RealtimeStatus = 'connected' | 'reconnecting' | 'disconnected' | 'connecting';

export interface RealtimeEvent<T = any> {
  type: string;
  project_id?: number;
  task_id?: number;
  blocker_id?: number;
  department_id?: number;
  changes?: Record<string, any>;
  task?: any;
  blocker?: any;
  project?: any;
  comment?: any;
  actor?: {
    id: number;
    name: string;
    role: string;
  };
  presence?: any[];
  user?: any;
  active_viewers?: any[];
  timestamp: string;
  [key: string]: any;
}

export type EventCallback = (event: RealtimeEvent) => void;
export type StatusCallback = (status: RealtimeStatus) => void;

class RealtimeChannel {
  private url: string;
  private ws: WebSocket | null = null;
  private status: RealtimeStatus = 'disconnected';
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectTimer: any = null;
  private pingInterval: any = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private statusListeners: Set<StatusCallback> = new Set();
  private isExplicitlyClosed = false;

  constructor(private path: string) {
    this.url = this.resolveWsUrl(path);
  }

  private resolveWsUrl(path: string): string {
    const isHttps = window.location.protocol === 'https:';
    const proto = isHttps ? 'wss:' : 'ws:';
    // If backend is on standard dev port 8000
    const host = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? `${window.location.hostname}:8000`
      : window.location.host;
    return `${proto}//${host}${path}`;
  }

  public connect(): void {
    this.isExplicitlyClosed = false;
    const token = localStorage.getItem('streamage_token') || localStorage.getItem('token');
    if (!token) {
      this.setStatus('disconnected');
      return;
    }

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    try {
      const fullUrl = `${this.url}?token=${encodeURIComponent(token)}`;
      this.ws = new WebSocket(fullUrl);

      this.ws.onopen = () => {
        this.setStatus('connected');
        this.reconnectAttempts = 0;
        this.startHeartbeat();
      };

      this.ws.onmessage = (e) => {
        try {
          const data: RealtimeEvent = JSON.parse(e.data);
          this.dispatchEvent(data);
        } catch (err) {
          console.debug('[Realtime] Failed to parse message:', e.data);
        }
      };

      this.ws.onclose = (e) => {
        this.stopHeartbeat();
        this.ws = null;

        // Code 4001 (Auth failed) or 4003 (Forbidden) -> do not aggressively reconnect
        if (e.code === 4001 || e.code === 4003 || e.code === 4004) {
          this.setStatus('disconnected');
          console.warn(`[Realtime] WS closed with code ${e.code}: ${e.reason}`);
          return;
        }

        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        } else {
          this.setStatus('disconnected');
        }
      };

      this.ws.onerror = () => {
        // Handled in onclose
      };
    } catch (err) {
      this.scheduleReconnect();
    }
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'PING', timestamp: new Date().toISOString() }));
      }
    }, 25000);
  }

  private stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus('disconnected');
      return;
    }

    this.setStatus('reconnecting');
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 15000);
    this.reconnectAttempts++;

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (!this.isExplicitlyClosed) {
        this.connect();
      }
    }, delay);
  }

  public disconnect(): void {
    this.isExplicitlyClosed = true;
    this.stopHeartbeat();
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  public subscribe(eventType: string, cb: EventCallback): () => void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)!.add(cb);

    return () => {
      const set = this.listeners.get(eventType);
      if (set) {
        set.delete(cb);
        if (set.size === 0) this.listeners.delete(eventType);
      }
    };
  }

  public onStatusChange(cb: StatusCallback): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private setStatus(status: RealtimeStatus) {
    if (this.status !== status) {
      this.status = status;
      this.statusListeners.forEach((cb) => cb(status));
    }
  }

  private dispatchEvent(event: RealtimeEvent) {
    // Specific listeners
    const specific = this.listeners.get(event.type);
    if (specific) {
      specific.forEach((cb) => {
        try {
          cb(event);
        } catch (err) {
          console.error('[Realtime] Callback error:', err);
        }
      });
    }

    // Wildcard listeners
    const wildcard = this.listeners.get('*');
    if (wildcard) {
      wildcard.forEach((cb) => {
        try {
          cb(event);
        } catch (err) {
          console.error('[Realtime] Wildcard callback error:', err);
        }
      });
    }
  }

  public getStatus(): RealtimeStatus {
    return this.status;
  }
}

class RealtimeClient {
  private channels: Map<string, RealtimeChannel> = new Map();

  public getProjectChannel(projectId: number | string): RealtimeChannel {
    const key = `/ws/projects/${projectId}`;
    if (!this.channels.has(key)) {
      const channel = new RealtimeChannel(key);
      this.channels.set(key, channel);
    }
    return this.channels.get(key)!;
  }

  public getMyWorkChannel(): RealtimeChannel {
    const key = `/ws/my-work`;
    if (!this.channels.has(key)) {
      const channel = new RealtimeChannel(key);
      this.channels.set(key, channel);
    }
    return this.channels.get(key)!;
  }

  public getNotificationsChannel(): RealtimeChannel {
    const key = `/ws/notifications`;
    if (!this.channels.has(key)) {
      const channel = new RealtimeChannel(key);
      this.channels.set(key, channel);
    }
    return this.channels.get(key)!;
  }
}

export const realtimeClient = new RealtimeClient();
