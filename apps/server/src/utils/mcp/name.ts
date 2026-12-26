import { getRuntimePlatform } from "@/lib/platform";

// CLI 白名单、工具名和 MCP 握手使用同一名称，等宿主启动后再取值。
export function mcpName() {
  return getRuntimePlatform().wovenClient ? "woven" : "toonflow";
}

export function cliToolPrefix() {
  return `mcp__${mcpName()}__`;
}
