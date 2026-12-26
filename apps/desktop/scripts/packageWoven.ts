import { $ } from "bun";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "@toonflow/file";
import { resolve } from "node:path";
import { woven } from "../../../woven";

if (process.platform !== "darwin" || !["arm64", "x64"].includes(process.arch)) {
  throw new Error("Woven 需要在 macOS 上打包。");
}
const root = resolve(import.meta.dir, "../../..");
const icon = resolve(process.env.WOVEN_ICON || "/Applications/Woven.app/Contents/Resources/Woven.icns");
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
  const text = source.replaceAll("Toonflow 模型", "自定义模型")
    .replace(/ToonFlow (?:供应商)?最新(?:「全能图片」|全能图片)/g, "用户配置并确认的图片模型")
    .replace(/ToonFlow (?:供应商)?最新 Seedance/g, "用户配置并确认的视频模型")
    .replace(/Toonflow(?= )/g, woven.name);
  if (text !== source) writeFileSync(path, text);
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
  ...process.env, WOVEN_MAC: "1", appVersion: version, TOONFLOW_EXTERNAL_RUNTIME: "0",
});
