import { getCurrentWindow, LogicalPosition, LogicalSize, primaryMonitor } from "@tauri-apps/api/window";

export type WindowUiMode = "login" | "widget" | "hud";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI__" in window;
}

async function positionWidgetBottomRight(): Promise<void> {
  const win = getCurrentWindow();
  const monitor = await primaryMonitor();
  if (!monitor) return;

  const widgetSize = 96;
  const margin = 20;
  const scale = monitor.scaleFactor;
  const screenW = monitor.size.width / scale;
  const screenH = monitor.size.height / scale;
  const x = screenW - widgetSize - margin;
  const y = screenH - widgetSize - margin - 48;
  await win.setPosition(new LogicalPosition(x, y));
}

export async function applyWindowMode(mode: WindowUiMode): Promise<void> {
  if (!isTauriRuntime()) return;

  const win = getCurrentWindow();
  document.body.dataset.windowMode = mode;

  if (mode === "login") {
    await win.setFullscreen(false);
    await win.setAlwaysOnTop(false);
    await win.setDecorations(true);
    await win.setResizable(true);
    await win.setSize(new LogicalSize(380, 520));
    await win.center();
    await win.show();
    await win.setFocus();
    return;
  }

  if (mode === "widget") {
    await win.setFullscreen(false);
    await win.setAlwaysOnTop(true);
    await win.setDecorations(false);
    await win.setResizable(false);
    await win.setSize(new LogicalSize(96, 96));
    await positionWidgetBottomRight();
    await win.show();
    return;
  }

  await win.setDecorations(false);
  await win.setResizable(false);
  await win.setAlwaysOnTop(true);
  await win.setFullscreen(true);
  await win.show();
  await win.setFocus();
}

export async function hideToWidget(): Promise<void> {
  await applyWindowMode("widget");
}

export async function openHudWindow(): Promise<void> {
  await applyWindowMode("hud");
}

export async function openLoginWindow(): Promise<void> {
  await applyWindowMode("login");
}
