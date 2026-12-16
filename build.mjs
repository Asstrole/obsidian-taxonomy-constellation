import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["--check", "src/core/visual-book-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/core/constellation-core.js"], { stdio: "inherit" });
execFileSync(process.execPath, ["--check", "src/main.js"], { stdio: "inherit" });

const vbSrc = fs.readFileSync("src/core/visual-book-core.js", "utf8");
const coreSrc = fs.readFileSync("src/core/constellation-core.js", "utf8");
const mainSrc = fs.readFileSync("src/main.js", "utf8");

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
  mainSrc,
].join("\n");

fs.writeFileSync("main.js", bundled, "utf8");
execFileSync(process.execPath, ["--check", "main.js"], { stdio: "inherit" });
console.log("[build] Built and syntax-checked main.js (" + bundled.length + " bytes)");
