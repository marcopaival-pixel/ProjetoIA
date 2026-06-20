export type ConnectionState = "ONLINE" | "OFFLINE" | "UNSTABLE";

type ConnectionListener = (state: ConnectionState) => void;

class ConnectionDetector {
  private currentState: ConnectionState = "ONLINE";
  private listeners: Set<ConnectionListener> = new Set();
  private checkInterval: ReturnType<typeof setInterval> | null = null;
  private readonly PING_INTERVAL_MS = 5000;
  private readonly PING_URL = "https://1.1.1.1/cdn-cgi/trace"; // Reliable lightweight endpoint

  constructor() {
    if (typeof window !== "undefined") {
      this.initBrowserEvents();
    }
  }

  public start() {
    if (this.checkInterval) return;
    this.checkInterval = setInterval(() => this.checkConnection(), this.PING_INTERVAL_MS);
    this.checkConnection();
  }

  public stop() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  public subscribe(listener: ConnectionListener) {
    this.listeners.add(listener);
    listener(this.currentState);
    return () => this.listeners.delete(listener);
  }

  public getState(): ConnectionState {
    return this.currentState;
  }

  private setState(newState: ConnectionState) {
    if (this.currentState !== newState) {
      this.currentState = newState;
      this.notifyListeners();
    }
  }

  private notifyListeners() {
    this.listeners.forEach((listener) => listener(this.currentState));
  }

  private initBrowserEvents() {
    window.addEventListener("online", () => this.checkConnection());
    window.addEventListener("offline", () => this.setState("OFFLINE"));
  }

  private async checkConnection() {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.setState("OFFLINE");
      return;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      
      const response = await fetch(this.PING_URL, {
        mode: "no-cors",
        signal: controller.signal,
        cache: "no-store",
      });
      
      clearTimeout(timeoutId);
      this.setState("ONLINE");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        this.setState("UNSTABLE");
      } else {
        this.setState("OFFLINE");
      }
    }
  }
}

export const connectionDetector = new ConnectionDetector();
