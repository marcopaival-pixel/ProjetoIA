import { syncManager } from "./syncManager";
import { connectionDetector } from "../network/connectionDetector";

class SyncWorker {
  private isSyncing = false;

  constructor() {
    connectionDetector.subscribe((state) => {
      if (state === "ONLINE") {
        this.startSync();
      }
    });
  }

  public async startSync() {
    if (this.isSyncing) return;
    this.isSyncing = true;

    try {
      syncManager.loadQueue();
      const queue = syncManager.getQueue();

      for (const task of queue) {
        if (connectionDetector.getState() !== "ONLINE") {
          console.log("[SyncWorker] Connection lost, pausing sync.");
          break;
        }

        await this.syncTask(task);
        syncManager.clearTask(task.id);
      }
    } catch (error) {
      console.error("[SyncWorker] Sync failed:", error);
    } finally {
      this.isSyncing = false;
    }
  }

  private async syncTask(task: any) {
    console.log(`[SyncWorker] Syncing task ${task.id} of type ${task.type}`);
    // No ambiente real, faríamos um POST para a API em nuvem (ex: /api/sync)
    // transmitindo o payload, resolvendo conflitos pelo 'createdAt' / 'lastSyncAt'.
    return new Promise(resolve => setTimeout(resolve, 500));
  }
}

export const syncWorker = new SyncWorker();
