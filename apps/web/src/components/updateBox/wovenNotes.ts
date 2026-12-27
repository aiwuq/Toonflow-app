import { msg } from "@toonflow/i18n";
import { woven } from "../../../../../woven";
import type { releaseCategories as defaultCategories } from "./updateNotes";

export const releaseIntro = msg`构建 ${woven.build}`;

export const releaseCategories: typeof defaultCategories = [
  {
    title: "重点更新",
    sections: [{ text: "恢复了完整的插件说明、手动安装流程和启动时的插件识别方式。" }],
  },
];
