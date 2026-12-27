import { woven } from "../../../../../woven";
import type { releaseCategories as defaultCategories } from "./updateNotes";

export const releaseIntro = `${woven.name} · 构建 ${woven.build}`;

export const releaseCategories: typeof defaultCategories = [
  {
    title: "开发者选项",
    sections: [{ text: "可在设置中调试供应商、编辑 Agent 系统提示词、管理浏览器持久缓存、设置自定义更新源，或手动打开首次使用引导。" }],
  },
  {
    title: "本地插件管理",
    sections: [{ text: "在插件管理中可进入手动安装，选择本地文件或粘贴文件直链。覆盖同版本或降级时，请勾选强制安装并确认来源。" }],
  },
  {
    title: "操作提示",
    sections: [{ text: "修正插件安装冲突、浏览器工具停用和媒体供应商接入时的操作指引。" }],
  },
];
