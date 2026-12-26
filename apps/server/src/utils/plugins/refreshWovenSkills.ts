import { lstat, readFile, realpath, writeAtomic } from "@toonflow/file";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

// 仅迁移 004 原封未动的内置文档。已移除、用户改写或由链接提供的技能保持原状。
const originals = new Map([
  ["canvas/SKILL.md", "10829e88672f361bedef32b0da6dacd897ba0268b78d923bab6ffd89f95ec18e"],
  ["v118workflow/SKILL.md", "f6bf6bb5043b2f75488df1eada65530159c1581fa37f895e43b35a54c6550af8"],
  ["v118workflow/references/sourceMap.md", "1f0ca376f243d2bd6051909ff4a786ff16f93f9918c9706f3fed833d13b818a8"],
  ["workflow/SKILL.md", "c0cf02c5ab4e4d02c3e5e80f4eb50903c9d5d6798721dbea288b75c87752612f"],
  ["workflow/old/SKILL.md", "f57abe96472c4e98b0e382283ec2fbba0f0d0ce186a654307a5ed15103c48b58"],
]);

export default async function refreshWovenSkills(target: string, source: string) {
  for (const [name, sha256] of originals) {
    try {
      const path = resolve(target, name);
      const info = await lstat(path);
      if (!info.isFile() || info.size > 4 * 1024 * 1024 || await realpath(path) !== path) continue;
      const previous = await readFile(path);
      if (createHash("sha256").update(previous).digest("hex") !== sha256) continue;
      const incoming = await readFile(resolve(source, name));
      if (!incoming.equals(previous)) await writeAtomic(path, incoming, { mode: info.mode & 0o777 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.warn("未能同步内置技能说明，已保留现有文件", name, error);
    }
  }
}
