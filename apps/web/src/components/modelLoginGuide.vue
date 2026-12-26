<template>
  <div class="modelLoginGuide">
    <span v-if="wovenClient">{{ media ? "请先添加图片、视频或音频供应商。" : "请先添加文本模型供应商。" }}</span>
    <span v-else>登录 Toonflow 后即可使用官方模型，无需手动配置 API Key。</span>
    <el-button type="primary" size="small" @click.stop="openSettings">{{ wovenClient ? "配置模型" : "前往登录" }}</el-button>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from "vue";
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
