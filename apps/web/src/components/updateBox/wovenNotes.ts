import { woven } from "../../../../../woven";
import type { releaseCategories as defaultCategories } from "./updateNotes";

export const releaseIntro = `${woven.name} · 构建 ${woven.build}`;

export const releaseCategories: typeof defaultCategories = [
  {
    title: "快速开始",
    sections: [{ text: "首次使用可配置第三方模型，也可选择稍后配置或进入设备互联。" }],
  },
  {
    title: "本地插件",
    sections: [{ text: "勾选强制安装后可以连续覆盖同版本或降级。安装前请核对文件来源，完成后可手动取消勾选。" }],
  },
  {
    title: "画布与模型",
    sections: [{ text: "恢复逐帧拉片的完整说明和文件扩展的多语言提示。片段重拍会在原模型不可用时尝试选择可用模型。" }],
  },
];
