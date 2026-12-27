import { msg } from "@toonflow/i18n";
import { woven } from "../../../../../woven";
import type { releaseCategories as defaultCategories } from "./updateNotes";

export const releaseIntro = msg`构建 ${woven.build}`;

export const releaseCategories: typeof defaultCategories = [
  {
    title: "重点更新",
    sections: [{ text: "恢复新版首次启动时的更新说明，补齐多语言提示，调整插件卸载保护。" }],
  },
];
