import { appVersion } from "./appVersion";
import { woven } from "./woven";
import type { ElectrobunConfig } from "./.hutch/devkit/api/config/ElectrobunConfig.ts";
import runtimeInfo from "./apps/desktop/runtimeInfo.json" with { type: "json" };

const startupTarget = process.platform === "darwin" ? (process.arch === "x64" ? "macX64" : "macArm64")
  : process.platform === "win32" && process.arch === "x64" ? "windowsX64" : undefined;
export const desktopTarget = process.platform === "darwin" ? (process.arch === "x64" ? "macX64" : "macArm64")
  : process.platform === "linux" ? (process.arch === "x64" ? "linuxX64" : "linuxArm64")
  : process.arch === "arm64" ? "windowsArm64" : "";

const wovenMac = process.platform === "darwin" && process.env.WOVEN_MAC === "1";
const startupAssets = wovenMac ? "build/woven" : "packages/startup/assets";

export default {
  app: {
    name: wovenMac ? woven.name : "toonflow",
    identifier: wovenMac ? woven.identifier : "local.toonflow.desktop",
    version: appVersion,
    urlSchemes: [wovenMac ? woven.scheme : "toonflow"],
  },
  build: {
    mainProcess: "bun",
    // ACT: Photon、anydoc 与沙盒依赖保留运行时目录，避免 WASM/Worker 引用构建机路径。
    bun: {
      // Hutch 0.30 按此字段选择托管运行时，Electrobun 2.0.7 的配置类型尚未声明该字段。
      version: runtimeInfo.version,
      entrypoint: "apps/desktop/src/bootstrap.ts", minify: true,
      define: wovenMac ? { "process.env.WOVEN_MAC": '"1"', WOVEN_DESKTOP: "true" } : undefined,
      external: ["@silvia-odwyer/photon-node", "@firecrawl/anydoc", "@firecrawl/anydoc-wasm", "just-bash"],
    },
    copy: {
      "build/desktop/ffmpeg/ffmpegWorker.js": "bun/ffmpegWorker.js",
      "build/desktop/ffmpeg/localModelProcess.js": "bun/localModelProcess.js",
      "build/desktop/sandbox/sandboxProcess.js": "bun/sandboxProcess.js",
      "build/desktop/node_modules": "bun/node_modules",
      "build/desktop/photon": "bun/node_modules/@silvia-odwyer/photon-node",
      ...(process.platform === "win32" ? {
        "build/desktop/protocol/startupLauncher.exe": "startupLauncher.exe",
        "build/desktop/protocol/protocolLauncher.exe": "protocolLauncher.exe",
        "build/desktop/protocol/saveFileDialog.exe": "saveFileDialog.exe",
        "build/desktop/protocol/updateHelper.exe": "updateHelper.exe",
        "build/desktop/protocol/runtimeDownloader.exe": "runtimeDownloader.exe",
      } : {}),
      ...(process.platform === "win32" && process.arch === "x64" ? {
        "build/desktop/startup/windowsSplashWorker.js": "startup/windowsSplashWorker.js",
      } : {}),
      ...(process.platform === "linux" ? {
        "build/desktop/linux/linuxLauncher.js": "linuxLauncher.js",
      } : {}),
      "build/web": "views/mainview",
      ...(wovenMac ? {
        "LICENSE": "licenses/LICENSE.txt",
        "build/woven/NOTICE.txt": "licenses/NOTICE.txt",
        "build/woven/pluginSdk": "pluginSdk",
      } : {}),
      ...(process.env.TOONFLOW_STAGED_MODULES ? { [process.env.TOONFLOW_STAGED_MODULES]: "views/multiTenant" } : {}),
      ...(wovenMac ? { "build/mcp/stdio.js": "mcp/stdio.js" } : { "build/mcp": "mcp" }),
      "build/tools": "tools",
      // ACT: 团队暂不打包，恢复时取消注释。
      // "build/agents": "agents",
      "build/nodes": "nodes",
      "build/ext": "ext",
      [wovenMac ? "build/woven/skills" : "packages/skills"]: "skills",
      ...(startupTarget ? {
        [`${startupAssets}/startup.json`]: "startup/startup.json",
        "packages/startup/assets/license.txt": "startup/license.txt",
        [`${startupAssets}/${startupTarget}`]: `startup/${startupTarget}`,
      } : {}),
    },
    buildFolder: "build/desktop/app",
    artifactFolder: wovenMac ? `build/woven/artifacts/${desktopTarget}` : `build/desktop/artifacts${desktopTarget ? `/${desktopTarget}` : ""}`,
    win: {
      icon: "packages/assets/logo.ico",
      autoGrantPermissions: ["microphone", "notifications"],
    },
    mac: {
      icons: wovenMac ? "build/woven/woven.iconset" : "packages/assets/logo.iconset",
      createDmg: false,
      entitlements: { "com.apple.security.device.audio-input": true },
      // ACT: CI 同时开启签名与公证；本地未配置凭据时仍可构建未签名包。
      codesign: process.env.macCodesign === "1",
      notarize: process.env.macCodesign === "1",
    },
    linux: {
      icon: "packages/assets/logo.iconset/icon_256x256.png",
    },
  },
  release: {
    // ACT: 构建基线和补丁固定取 GitHub；客户端更新源由设置单独控制，默认官方源。
    baseUrl: wovenMac ? "" : `${process.env.GITHUB_SERVER_URL || "https://github.com"}/${process.env.GITHUB_REPOSITORY || "HBAI-Ltd/Toonflow-app"}/releases/latest/download`,
    // ACT: 常规构建不访问更新服务器；release:desktop 显式开启增量构建。
    generatePatch: process.env.generateUpdatePatch === "1",
  },
  ...(process.platform === "darwin" ? {
    scripts: {
      postBuild: "apps/desktop/scripts/localizeMac.ts",
      postWrap: "apps/desktop/scripts/localizeMac.ts",
    },
  } : process.platform === "win32" ? {
    scripts: { postBuild: "apps/desktop/scripts/restoreWindowsRuntime.ts" },
  } : {}),
} satisfies ElectrobunConfig & { build: { bun: { version: string } } };
