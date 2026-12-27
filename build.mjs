const AA_GUIDE_SLICE_DEFINES = {
  __AA_STRIP_GUIDE_ZOTERO_DESK__: '"1"',
  __AA_STRIP_GUIDE_TEMPLATE_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_LIBRARY_SENTINEL__: '"1"',
  __AA_STRIP_GUIDE_TAXONOMY_NOTETAKER__: '"1"',
  __AA_STRIP_GUIDE_TAXONOMY_DIGEST__: '"1"',
  __AA_STRIP_GUIDE_QUALITATIVE_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_RESEARCH_RADAR__: '"1"',
  __AA_STRIP_GUIDE_EVIDENCE_LOOM__: '"1"',
  __AA_STRIP_GUIDE_CITATION_PROVENANCE__: '"1"',
  __AA_STRIP_GUIDE_ATELIER_ORGANON__: '"1"',
  __AA_STRIP_GUIDE_BLUEPRINT_STUDIO__: '"1"',
  __AA_STRIP_GUIDE_VAULT_FLEET_SYNC__: '"1"',
};
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import esbuild from "esbuild";

execFileSync(process.execPath, ["--check", "src/core/visual-book-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/core/constellation-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/core/tag-tree-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/core/irb-shield-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/main.js"], { stdio: "inherit" });

const vbSrc = fs.readFileSync("src/core/visual-book-core.js", "utf8");
const coreSrc = fs.readFileSync("src/core/constellation-core.js", "utf8");
const ttSrc = fs.readFileSync("src/core/tag-tree-core.js", "utf8");
const irbCoreSrc = fs.readFileSync("src/core/irb-shield-core.js", "utf8");
const pipeCoreSrc = fs.readFileSync("src/core/pipeline-guide-core.js", "utf8");
const pipeUiSrc = fs
  .readFileSync("src/ui/pipeline-guide-ui.js", "utf8")
  .replace(/:\s*require\(["']\.\.\/core\/pipeline-guide-core\.js["']\)/g, ": null");
const mainSrc = fs
  .readFileSync("src/main.js", "utf8")
  .replace(/:\s*require\(["']\.\/core\/constellation-core\.js["']\)/g, ": null")
  .replace(/:\s*require\(["']\.\/core\/tag-tree-core\.js["']\)/g, ": null")
  .replace(/:\s*require\(["']\.\/core\/irb-shield-core\.js["']\)/g, ": null")
  .replace(/:\s*require\(["']\.\/ui\/pipeline-guide-ui\.js["']\)/g, ": null");

const bundled = [
  "/* Taxonomy Constellation for Obsidian (MIT) — bundled build */",
  "const VisualBookCore = (() => {",
  "  const module = { exports: {} };",
  vbSrc,
  "  return module.exports;",
  "})();",
  "",
  "const ConstellationCore = (() => {",
  "  const module = { exports: {} };",
  coreSrc,
  "  return module.exports;",
  "})();",
  "",
  "const TagTreeCore = (() => {",
  "  const module = { exports: {} };",
  ttSrc,
  "  return module.exports;",
  "})();",
  "",
  "const AporiaIrbShieldCore = (() => {",
  "  const module = { exports: {} };",
  irbCoreSrc,
  "  return module.exports;",
  "})();",
  "",
  "const AporiaPipelineGuideCore = (() => {",
  "  const module = { exports: {} };",
  pipeCoreSrc,
  "  return module.exports;",
  "})();",
  "",
  "const AporiaPipelineGuideUI = (() => {",
  "  const module = { exports: {} };",
  pipeUiSrc,
  "  return module.exports;",
  "})();",
  "",
  mainSrc,
].join("\n");

const minified = esbuild.transformSync(bundled, {
  define: AA_GUIDE_SLICE_DEFINES,
  loader: "js",
  target: "es2020",
  minify: true,
  keepNames: true,
  banner: "/* Taxonomy Constellation for Obsidian (MIT) — bundled build */",
}).code;

fs.writeFileSync("main.js", minified, "utf8");
execFileSync(process.execPath, ["--check", "main.js"], { stdio: "inherit" });
console.log("[build] Built, minified, and syntax-checked main.js (" + minified.length + " bytes)");
