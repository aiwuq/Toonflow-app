declare const WOVEN_DESKTOP: boolean;
export const updateBaseUrls = typeof WOVEN_DESKTOP !== "undefined" && WOVEN_DESKTOP ? { official: "", github: "" } : {
  official: "https://api.toonflow.net/web/version/desktopUpdates",
  github: "https://github.com/HBAI-Ltd/Toonflow-app/releases/latest/download",
};

// 画布版不使用原发布渠道。自建源使用 HTTPS，本机联调允许回环地址。
export function isWovenUpdateSource(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.length > 2048 || value.trim() !== value || !URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash) return false;
  const host = url.hostname.replace(/\.+$/, "");
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(host))) return false;
  if (/(^|\.)toonflow\.net$/i.test(host)) return false;
  if (/(^|\.)(github\.com|githubusercontent\.com)$/i.test(host)) {
    try {
      if (/(^|\/)hbai-ltd(\/|$)/i.test(decodeURIComponent(url.pathname))) return false;
    } catch { return false; }
  }
  return true;
}

export type PluginInstallType = "node" | "tool" | "skill" | "provider" | "agent" | "ext";
export type PluginInstallRequest = { type: PluginInstallType; url: string; fileName: string };

export type desktopUpdateAttempt = {
  attemptId: string;
  runtimeId: string;
  channel: string;
  targetVersion: string;
  targetHash: string;
  failure?: string;
};

export type updateSnapshot = {
  version: string;
  channel: string;
  hash: string;
  latestVersion: string;
  latestHash: string;
  error: string;
  updateAvailable: boolean;
  updateReady: boolean;
  updating: boolean;
  canUpdate: boolean;
  usesSystemInstaller?: boolean;
  updateProgress?: { phase: "downloading" | "preparing"; received: number; total?: number };
  installFailure?: {
    attemptId: string;
    targetVersion: string;
    targetHash: string;
    currentVersion: string;
    currentHash: string;
    message: string;
    downloadUrl: string;
  };
};

export interface DesktopRuntime {
  openUrl(url: string): void;
  showNotification(options: { title: string; body?: string; silent?: boolean }): void | Promise<void>;
  showItemInFolder(path: string): void;
  openPath(path: string): boolean;
  readClipboardText(): string | null;
  readClipboardImage(): Uint8Array | null;
  writeClipboardImage(image: Uint8Array): void;
  writeClipboardText(text: string): void;
  selectProviderFile(): Promise<string | null>;
  selectDirectory(): Promise<string | null>;
  selectSaveFile(fileName: string): Promise<string | null>;
  saveFile(token: string, content: Uint8Array): Promise<boolean>;
  ready(failed?: boolean): Promise<void>;
  openDevTools(): void;
  // 退出并重新打开桌面应用；先返回，稍后才退出，响应能回到页面。
  relaunch(): Promise<void>;
  updater: {
    usesSystemInstaller?: boolean;
    getLocalInfo(): Promise<{ version: string; channel: string; hash: string; baseUrl: string }>;
    updateInfo(): { version?: string; hash?: string; error?: string; installError?: string; updateAvailable?: boolean; updateReady?: boolean; updateProgress?: updateSnapshot["updateProgress"] } | undefined;
    checkForUpdate(): Promise<{ error?: string }>;
    onStatusChange?(callback: ((entry: { status: string; details?: { bytesDownloaded?: number; totalBytes?: number } }) => void) | null): void;
    downloadUpdate?(): Promise<void>;
    applyUpdate?(): Promise<void>;
  };
}
