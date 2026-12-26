import { Router } from "express";
import u from "@/utils";
import { getRuntimePlatform } from "@/lib/platform";
import skill from "@toonflow/mcp/skill" with { type: "text" };

// 保留画布格式标记和工具协议，只为画布版导出实际可用的操作。
const wovenSkill = skill.split("\n").filter(line => !line.includes("searchPluginMarket") && !line.includes("installMarketPlugin")).join("\n")
  .replace("name: toonflow", "name: woven").replaceAll("Toonflow", "Woven")
  .replace("没有前端连接时，市场搜索可直接调用。", "")
  .replace("带 `toonflowCanvas` 标记的 JSON", "画布 JSON 文件");

export default Router().get("/", (req, res) => {
  u.mcpControl.assertAppRequest(req);
  res.set({ "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": 'attachment; filename="SKILL.md"', "Cache-Control": "no-store" }).send(getRuntimePlatform().wovenClient ? wovenSkill : skill);
});
