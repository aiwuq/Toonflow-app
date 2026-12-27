<template>
  <div class="modelLoginGuide">
    <span v-if="wovenClient">{{ media ? translate("请先在媒体模型设置中添加供应商") : translate("请先在文本模型设置中配置模型。") }}</span>
    <span v-else>登录 Toonflow 后即可使用官方模型，无需手动配置 API Key。</span>
    <el-button type="primary" size="small" @click.stop="openSettings">
      <template v-if="wovenClient">{{ locale === "zh-CN" ? "配置模型" : translate("配置第三方模型") }}</template>
      <template v-else>前往登录</template>
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
import { locale, translate } from "@toonflow/i18n/vue";
import { wovenClient } from "@/stores/multiTenant";
import type { ModelKind } from "@toonflow/nodes-scaffold/nodeAi";

const props = defineProps<{ modelType?: ModelKind }>();
const media = computed(() => !!props.modelType && props.modelType !== "text");

const emit = defineEmits<{ login: [] }>();
const openSettingsPanel = inject<(id: string) => void>("openSettingsPanel");

function openSettings() {
  emit("login");
  openSettingsPanel?.(wovenClient.value ? (media.value ? "mediaModel" : "languageModel") : "account");
}
</script>

<style lang="scss" scoped>
.modelLoginGuide {
  display: grid;
  justify-items: center;
  gap: 12px;
  padding: 16px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
  white-space: normal;
}
</style>
