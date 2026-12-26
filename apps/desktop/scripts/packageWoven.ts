import { $ } from "bun";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "@toonflow/file";
import { resolve } from "node:path";
import { woven } from "../../../woven";

if (process.platform !== "darwin" || !["arm64", "x64"].includes(process.arch)) {
  throw new Error("Woven 需要在 macOS 上打包。");
}
const root = resolve(import.meta.dir, "../../..");
const icon = resolve(process.env.WOVEN_ICON || resolve(root, "../Woven.icns"));
if (!existsSync(icon)) throw new Error("找不到 Woven 图标，请用 WOVEN_ICON 指定本机的 .icns 文件。");
const version = process.env.appVersion?.trim() ||
  (await $`git describe --tags --abbrev=0 --match "v[0-9]*"`.cwd(root).quiet()).text().trim().replace(/^v/, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("请设置三段式的 appVersion 后再打包。");

// 原始图标不进源码库；Dock、启动页与应用内标识取自同一份 ICNS。
const assets = resolve(root, "build/woven");
const arch = process.arch === "arm64" ? "arm64" : "x86_64";
const target = process.arch === "arm64" ? "macArm64" : "macX64";
const native = resolve(assets, target);
mkdirSync(native, { recursive: true });
await $`/usr/bin/iconutil -c iconset ${icon} -o ${resolve(assets, "woven.iconset")}`;
copyFileSync(icon, resolve(assets, "AppIcon.icns"));
// 只改安装包内置的说明，保留署名、来源、文件协议和用户自己安装的技能。
const skills = resolve(assets, "skills");
rmSync(skills, { recursive: true, force: true });
cpSync(resolve(root, "packages/skills"), skills, { recursive: true });
for (const path of new Bun.Glob("**/*.md").scanSync({ cwd: skills, absolute: true })) {
  const source = readFileSync(path, "utf8");
  const text = source
    .replace(/^[ \t]*(?:author: Toonflow|github: https:\/\/github\.com\/HBAI-Ltd\/Toonflow-app)\r?\n/gm, "")
    .replace(/\[Toonflow-app v1\.1\.8\]\(https:\/\/github\.com\/HBAI-Ltd\/Toonflow-app\/tree\/[a-f0-9]+\)/g, "v1.1.8（原始出处见安装包许可说明）")
    .replaceAll("Toonflow 模型", "自定义模型")
    .replace(/ToonFlow (?:供应商)?最新(?:「全能图片」|全能图片)/g, "用户配置并确认的图片模型")
    .replace(/ToonFlow (?:供应商)?最新 Seedance/g, "用户配置并确认的视频模型")
    .replace(/Toonflow(?= )/g, woven.name);
  if (text !== source) writeFileSync(path, text);
}
writeFileSync(resolve(assets, "NOTICE.txt"), [
  "Woven 画布版的基础程序、内置节点、工具与技能源自 Toonflow。原许可全文见 LICENSE.txt。",
  "Copyright (c) 2026 HBAI-Ltd",
  "https://github.com/HBAI-Ltd/Toonflow-app",
  "分集制作流程来源 v1.1.8",
  "https://github.com/HBAI-Ltd/Toonflow-app/tree/cd3e7c4e83963bea255be2e621eb78d2cd1c2188",
  "",
].join("\n"));

// 保留轻量编译器的快速路径，缺依赖时使用本次构建的完整 SDK。
const developer = resolve(root, "packages/tools/pluginDeveloper");
await $`${process.execPath} run build:sdk`.cwd(developer);
const sdk = resolve(assets, "pluginSdk");
rmSync(sdk, { recursive: true, force: true });
mkdirSync(sdk, { recursive: true });
const sdkName = process.arch === "arm64" ? "sdkMacosArm64" : "sdkMacosX64";
for (const suffix of [".json", ".tar.zst"]) {
  copyFileSync(resolve(developer, "build", sdkName + suffix), resolve(sdk, sdkName + suffix));
}
const startup = resolve(root, "packages/startup");
copyFileSync(resolve(startup, "assets", target, "libthorvg.dylib"), resolve(native, "libthorvg.dylib"));
// 保留原动画的明暗主题、光晕和就绪时序。图标、名称由 AppKit 按屏幕倍率绘制。
const animation = JSON.parse(readFileSync(resolve(startup, "assets/startup.json"), "utf8"));
animation.layers = animation.layers.filter((layer: { nm: string }) => ["aurora", "logoWrap"].includes(layer.nm));
animation.nm = `${woven.name} startup`;
writeFileSync(resolve(assets, "startup.json"), JSON.stringify(animation));
const flags = ["-arch", arch, "-mmacosx-version-min=14.0", "-dynamiclib", "-Os", "-fobjc-arc", "-fblocks", "-Wall", "-Wextra", "-DWOVEN_MAC",
  "-framework", "AppKit", "-framework", "QuartzCore", "-framework", "CoreGraphics", "-Wl,-dead_strip", "-Wl,-install_name,@rpath/nativeSplash.dylib"];
await $`xcrun clang ${flags} ${resolve(startup, "native/macSplash.m")} -o ${resolve(native, "nativeSplash.dylib")}`;
await $`${process.execPath} run package:desktop`.cwd(root).env({
  ...process.env, WOVEN_MAC: "1", VITE_WOVEN_MAC: "1", appVersion: version, TOONFLOW_EXTERNAL_RUNTIME: "0",
});
