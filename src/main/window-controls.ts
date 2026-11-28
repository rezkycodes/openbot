import { IPC_ENDPOINTS, type WindowControlAction, type WindowControlState } from "@openbot/contracts/ipc";
import type { BrowserWindow } from "electron";
import { onTilingLinuxDesktop } from "./linux-tiling-desktop";
import { sendToRenderer } from "./renderer-ipc";

export const integratedWindowControls = process.platform === "linux" && !onTilingLinuxDesktop;

export function integratedWindowOptions(): { frame: false } | Record<string, never> {
  return integratedWindowControls ? { frame: false } : {};
}

export function windowControlState(window: BrowserWindow | null): WindowControlState {
  if (!window || window.isDestroyed()) return { maximized: false, fullScreen: false };
  return { maximized: window.isMaximized(), fullScreen: window.isFullScreen() };
}

export function controlWindow(window: BrowserWindow | null, action: WindowControlAction): void {
  if (!integratedWindowControls || !window || window.isDestroyed()) return;
  switch (action) {
    case "minimize":
      window.minimize();
      return;
    case "toggle-maximize":
      if (window.isFullScreen()) return;
      if (window.isMaximized()) window.unmaximize();
      else window.maximize();
      return;
    case "close":
      window.close();
      return;
  }
}

export function followWindowControlState(window: BrowserWindow): void {
  if (!integratedWindowControls) return;
  const publish = (): void => {
    sendToRenderer(window, IPC_ENDPOINTS.app.windowControlState, windowControlState(window));
  };
  window.on("maximize", publish);
  window.on("unmaximize", publish);
  window.on("enter-full-screen", publish);
  window.on("leave-full-screen", publish);
  window.webContents.on("did-stop-loading", publish);
}
