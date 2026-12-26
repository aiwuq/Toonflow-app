import { readFile } from "@toonflow/file";
import { isBuiltin } from "node:module";
import { dirname } from "node:path";

const sfcManifest = Bun.resolveSync("@vue/compiler-sfc/package.json", dirname(Bun.resolveSync("vue/compiler-sfc", import.meta.dir)));
const sfcDependencies = JSON.parse(await readFile(sfcManifest, "utf8")).dependencies;

export const sfcOptionalEngines: Bun.BunPlugin = {
  name: "sfcOptionalEngines",
  setup(builder) {
    builder.onResolve({ filter: /^[a-z@]/ }, args => {
      if (!args.importer.replaceAll("\\", "/").endsWith("/@vue/compiler-sfc/dist/compiler-sfc.cjs.js")) return;
      // Vue 同时支持 Pug 等可选模板引擎，工作区只接受内联 HTML 模板。
      if (!isBuiltin(args.path) && args.path !== "typescript" && !Object.hasOwn(sfcDependencies, args.path)) {
        return { path: "templateEngine", namespace: "unsupportedSfcEngine" };
      }
    });
    builder.onLoad({ filter: /^templateEngine$/, namespace: "unsupportedSfcEngine" }, () => ({
      contents: "module.exports = {};",
      loader: "js",
    }));
  },
};
