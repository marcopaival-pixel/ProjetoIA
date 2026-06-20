export interface SyncTask {
  id: string;
  type: "MEMORY" | "MESSAGE" | "CONVERSATION" | "USAGE_LOG";
  payload: any;
  createdAt: number;
}

class SyncManager {
  private queue: SyncTask[] = [];

  public enqueue(task: Omit<SyncTask, "id" | "createdAt">) {
    const newTask: SyncTask = {
      ...task,
      id: Math.random().toString(36).substring(7),
      createdAt: Date.now(),
    };
    this.queue.push(newTask);
    this.persistQueue();
  }

  public getQueue() {
    return [...this.queue];
  }

  public clearTask(taskId: string) {
    this.queue = this.queue.filter(t => t.id !== taskId);
    this.persistQueue();
  }

  private persistQueue() {
    if (typeof window !== "undefined") {
      localStorage.setItem("nexus_sync_queue", JSON.stringify(this.queue));
    }
  }

  public loadQueue() {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("nexus_sync_queue");
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    }
  }
}

export const syncManager = new SyncManager();
