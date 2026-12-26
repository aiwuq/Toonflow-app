import { computed, ref, shallowRef, type Ref } from "vue";
import { platformNameKey } from "@toonflow/node-shared/groupNodeModels";
import type { UserIdentity, UserSession } from "@toonflow/multi-tenant-scaffold/member/types";
import type { SiteInfo } from "@toonflow/multi-tenant-scaffold/admin/types";
import defaultLogo from "@toonflow/assets/logo.svg";
import { translate } from "@toonflow/i18n/vue";
import { woven } from "../../../../woven";

// 会话接口的内容：账号与运行模式由基座给出，其余由各模块各出各的，哪个模块没装就没有对应的那一项
// （例如站点信息、维护状态与内容来源）。单机模式下都没有。
export type Session = UserSession & {
  site?: SiteInfo;
  maintenance?: { enabled: boolean; message: string; endsAt: number };
};
export const currentUser = shallowRef<UserIdentity | null>(null);
// 当前页面运行在多租户模式下（所有人经网址登录访问）；模式在服务启动时确定，页面运行期间不变。
export const publicWeb = ref(false);
// 项目文件放在云端文件存储里（单机与多租户都可能）；同样在服务启动时确定。单机下据此在应用里浏览云端的工作目录，不弹本机的文件夹选择框。
export const cloudStorage = ref(false);
// 多租户站点的名称、标识与公告，由管理员在后台维护；单机模式始终为空，页面显示默认名称与标识。
export const site = ref<SiteInfo>({ name: "", logoUrl: "", announcement: "", loginImageUrl: "" });
// 成员包根据本站会话中自己提供的字段决定当前可用操作。宿主不解析业务来源。
export const memberSession = shallowRef<UserSession>();
// 画布版只替换单机客户端的默认品牌，站点名称和官方服务标识保持原样。
export const wovenClient = computed(() => !!import.meta.env.wovenMac && !publicWeb.value);
// 单机画布版不打包上游的宣传、客服和插件发布链接。
export const upstreamLinks = import.meta.env.wovenMac ? undefined : {
  website: "https://toonflow.net",
  contact: "https://work.weixin.qq.com/u/vc66e4c7f8432af0d8?v=5.0.13.84802&bb=c03c3ad130",
  tutorial: "https://qcn7xdsqgc4z.feishu.cn/docx/RXFqdgR2Xo0dXZxGfd0cZCGgnwf",
  feedback: "https://docs.qq.com/smartsheet/form/EmvmQBrmlPmr%2Fss_vsqk2v%2FvhiGzE?tab=ss_vsqk2v",
  pluginConsole: "https://api.toonflow.net/console/plugIn",
  pluginGuide: "https://qcn7xdsqgc4z.feishu.cn/docx/KNBNd9naqolsy6xjAOCcEAkqnRd",
};
export const brandName = computed(() => site.value.name || (wovenClient.value ? woven.name : "Toonflow"));
// 节点读不到这里的 store：多租户时站点名称经全局键交给节点（平台模型的分组名、费用提醒标题、空模型提示），单机为空。
(globalThis as { [platformNameKey]?: Readonly<Ref<string>> })[platformNameKey] = computed(() => publicWeb.value ? brandName.value : "");
export const brandLogo = computed(() => site.value.logoUrl || (wovenClient.value ? "/woven.png" : defaultLogo));
// 默认标识是单色图形，深色主题下由样式反色；自定义标识按原样显示。
export const customLogo = computed(() => wovenClient.value || !!site.value.logoUrl);

// 仅供明确指向本机应用的界面文案使用，保留原有译文，账号、模型和远端服务仍标明提供方。
export function clientText(message: string) {
  const label = translate(message);
  return wovenClient.value ? label.replaceAll("Toonflow", woven.name).replaceAll("插件市场", "插件管理") : label;
}

export function applySite(value: SiteInfo) {
  site.value = value;
  document.title = brandName.value;
  let icon = document.querySelector<HTMLLinkElement>("link#siteIcon");
  if (!value.logoUrl) { icon?.remove(); return; }
  if (!icon) {
    icon = document.createElement("link");
    icon.id = "siteIcon";
    icon.rel = "icon";
    document.head.append(icon);
  }
  icon.href = value.logoUrl;
}
