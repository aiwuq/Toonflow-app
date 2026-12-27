import { t, translate } from "@toonflow/i18n/vue";
import { wovenClient } from "@/stores/multiTenant";

// 媒体供应商和存储驱动共用浏览器工具。用现有菜单译名拼出实际安装和启用路径。
export function requireBrowserTool(tools: { name: string; enabled: boolean; loadError?: string }[]) {
  const browser = tools.find(tool => tool.name === "browser");
  if (wovenClient.value && !browser?.enabled) {
    const path = [translate("设置"), translate("插件管理"), translate("已安装")];
    if (browser) path.push(translate("工具"), "browser", translate("启用"));
    else path.push(translate("安装插件"));
    const state = browser ? translate("已停用") : translate("未安装");
    throw new Error(`${translate("浏览器")} (browser) · ${state} · ${path.join(" → ")}`);
  }
  if (!browser) throw new Error(translate("未安装网页浏览器工具，请在「插件市场」的「工具」中安装"));
  if (!browser.enabled) throw new Error(translate("网页浏览器工具已停用，请在「插件市场」的「工具」中启用"));
  if (browser.loadError) throw new Error(t`浏览器工具加载失败：${browser.loadError}`);
}
