/* Taxonomy Constellation for Obsidian (MIT)
 * Layer 3 of Aporia Atelier — Cross-Corpus Epistemic Synthesis & Discovery.
 * Desktop & Mobile compatible (isDesktopOnly: false): pure Web & Obsidian APIs only.
 */
/* global ConstellationCore, TagTreeCore, activeDocument */
"use strict";

const {
  Plugin,
  ItemView,
  Menu,
  Modal,
  Notice,
  PluginSettingTab,
  Setting,
  FuzzySuggestModal,
  TFile,
  TFolder,
  MarkdownView,
  BasesView,
  setIcon,
  requestUrl,
  normalizePath,
  Platform,
} = require("obsidian");

const BasesViewBase = typeof BasesView === "function" ? BasesView : null;

const Core = typeof ConstellationCore !== "undefined" ? ConstellationCore : require("./core/constellation-core.js");
const TagTree = typeof TagTreeCore !== "undefined" ? TagTreeCore : require("./core/tag-tree-core.js");
const IrbShieldCore = typeof AporiaIrbShieldCore !== "undefined" ? AporiaIrbShieldCore : require("./core/irb-shield-core.js");
const PipelineGuideUI = typeof AporiaPipelineGuideUI !== "undefined" ? AporiaPipelineGuideUI : require("./ui/pipeline-guide-ui.js");

const VIEW_TYPE_CONSTELLATION = "taxonomy-constellation-view";
const ZOTERO_LOCAL_API = Core.ZOTERO_LOCAL_API_BASE || "http://localhost:23119";
const TCT_IRB_KEY_PATH = (IrbShieldCore && IrbShieldCore.IRB_KEY_PATH) || "_IRB_Key_Local_Only/pseudonyms.json";

function tctNormalizeIrbStore(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Invalid IRB pseudonym store format (expected JSON object).");
  }
  if (
    (raw.entries !== undefined && !Array.isArray(raw.entries)) ||
    (raw.participants !== undefined && !Array.isArray(raw.participants)) ||
    (raw.pseudonyms !== undefined && !Array.isArray(raw.pseudonyms))
  ) {
    throw new Error("Invalid IRB pseudonym store format (expected entries array).");
  }
  return IrbShieldCore.normalizePseudonymStore(raw);
}

function tctScrubTextWithStore(text, store) {
  return IrbShieldCore.scrubTextWithShield(text, store);
}

function getTctUiTheme(docOverride = null) {
  const d = docOverride || (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
  return d && d.body && d.body.classList && typeof d.body.classList.contains === "function" && d.body.classList.contains("theme-light")
    ? "light"
    : "dark";
}

function openTctModal(modal, sourceEl = null) {
  if (!modal) return null;
  if (PipelineGuideUI && typeof PipelineGuideUI.openModalInHostDoc === "function") {
    return PipelineGuideUI.openModalInHostDoc(modal, sourceEl);
  }
  if (typeof modal.open === "function") modal.open();
  return modal;
}

function focusRevealedTctLeaf(leaf, sourceDoc, viewLabel) {
  const leafDoc = leaf && leaf.view && leaf.view.containerEl && leaf.view.containerEl.ownerDocument;
  try {
    if (leafDoc && leafDoc.defaultView && typeof leafDoc.defaultView.focus === "function") {
      leafDoc.defaultView.focus();
    }
  } catch (_) {}
  if (sourceDoc && leafDoc && leafDoc !== sourceDoc && PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
    PipelineGuideUI.showWindowAwareNotice(sourceDoc, `Focused existing ${viewLabel} in its open window.`);
  }
}

function isNearWhiteSlotHex(hex) {
  const clean = String(hex || "").trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) >= 218;
}

function renderTctSuiteIconDock(host, app, selfTarget) {
  const plugins = (app && app.plugins && app.plugins.plugins) || {};
  const cmds = (app && app.commands && app.commands.commands) || {};
  const execCmd = (id) => {
    if (cmds[id] && app && app.commands && typeof app.commands.executeCommandById === "function") {
      app.commands.executeCommandById(id);
      return true;
    }
    return false;
  };
  const focusIfCrossWindow = (viewTypes, sourceBtn, label) => {
    try {
      const ws = app && app.workspace;
      if (!ws || typeof ws.getLeavesOfType !== "function") return;
      const srcDoc = sourceBtn && sourceBtn.ownerDocument;
      for (const vt of viewTypes || []) {
        const leaves = ws.getLeavesOfType(vt) || [];
        if (leaves.length) {
          focusRevealedTctLeaf(leaves[0], srcDoc, label);
          return;
        }
      }
    } catch (_) {}
  };
  const defs = [
    { target: "zotero-desk", pluginId: "taxonomy-zotero-sync", viewTypes: ["taxonomy-zotero-sync-cc"], icon: "library", tone: "zotero", label: "Zotero Desk", tip: "L0 · Zotero Desk — Open Library & Sync", run: () => { const p = plugins["taxonomy-zotero-sync"]; if (p && typeof p.openCommandCenter === "function") return p.openCommandCenter("sync"); execCmd("taxonomy-zotero-sync:open-command-center"); } },
    { target: "library-sentinel", pluginId: "taxonomy-zotero-sync", viewTypes: ["taxonomy-zotero-sync-sentinel"], icon: "shield-check", tone: "sentinel", label: "Library Sentinel", tip: "L0 · Library Sentinel — Open Right Sidebar (APA 7, Preprints, Filenames & Hygiene)", run: () => { const p = plugins["taxonomy-zotero-sync"]; if (p && typeof p.openSentinelSidebar === "function") return p.openSentinelSidebar(); execCmd("taxonomy-zotero-sync:open-sentinel-sidebar"); } },
    { target: "taxonomy-notetaker", pluginId: "taxonomy-notetaker", viewTypes: [], icon: "highlighter", tone: "notetaker", label: "Taxonomy Note-Taker", tip: "L1 · Taxonomy Note-Taker — Open 9-Slot Coding Quick-Start Guide", run: () => { const p = plugins["taxonomy-notetaker"]; if (p && typeof p.openQuickStartGuide === "function") return p.openQuickStartGuide(); execCmd("taxonomy-notetaker:taxonomy-quick-start-guide"); } },
    { target: "qualitative-studio", pluginId: "qualitative-studio", viewTypes: ["qualitative-studio-workspace", "qualitative-studio-view"], icon: "tags", tone: "qual", label: "Qualitative Studio", tip: "L1.5 · Qualitative Studio — Open CAQDAS Workspace", run: () => { const p = plugins["qualitative-studio"]; if (p && typeof p.activateView === "function") return p.activateView(); execCmd("qualitative-studio:open-qualitative-studio"); } },
    { target: "command-center", pluginId: "taxonomy-pdf-triage", viewTypes: ["taxonomy-command-center"], icon: "layout-dashboard", tone: "cc", label: "Command Center", tip: "Aporia Atelier Command Center", run: () => { const p = plugins["taxonomy-pdf-triage"]; if (p && typeof p.activateCommandCenterView === "function") return p.activateCommandCenterView("objectives"); execCmd("taxonomy-pdf-triage:open-command-center"); } },
    { target: "research-radar", pluginId: "taxonomy-pdf-triage", viewTypes: ["taxonomy-research-radar"], icon: "radar", tone: "radar", label: "Research Radar", tip: "L2 · Taxonomy Triage — Open Research Radar", run: () => { const p = plugins["taxonomy-pdf-triage"]; if (p && typeof p.activateResearchRadarView === "function") return p.activateResearchRadarView(); execCmd("taxonomy-pdf-triage:open-research-radar"); } },
    { target: "taxonomy-constellation", pluginId: "taxonomy-constellation", viewTypes: [VIEW_TYPE_CONSTELLATION], icon: "sparkles", tone: "constellation", label: "Taxonomy Constellation", tip: "L3 · Taxonomy Constellation — Open Visual Literature Canvas", run: (btn) => { const p = plugins["taxonomy-constellation"]; if (p && typeof p.activateView === "function") return p.activateView(btn); execCmd("taxonomy-constellation:open-constellation"); } },
    { target: "evidence-loom", pluginId: "evidence-loom", viewTypes: ["evidence-loom-workspace", "evidence-loom-view"], icon: "layers", tone: "loom", label: "Evidence Loom", tip: "L3.5 · Evidence Loom — Open Manuscript Outliner", run: () => { const p = plugins["evidence-loom"]; if (p && typeof p.activateView === "function") return p.activateView(); execCmd("evidence-loom:open-evidence-loom"); } },
    { target: "citation-provenance", pluginId: "citation-provenance", viewTypes: ["citation-provenance-audit"], icon: "shield-check", tone: "shield", label: "Citation Provenance Auditor", tip: "L4 · Citation Provenance Auditor — Open Audit Sidebar", run: () => { const p = plugins["citation-provenance"]; if (p && typeof p.activateView === "function") return p.activateView(); execCmd("citation-provenance:open-sidebar"); } },
    { target: "atelier-organon", pluginId: "atelier-organon", viewTypes: ["atelier-organon-view"], icon: "compass", tone: "organon", label: "Atelier Organon", tip: "L5 · Atelier Organon — Open AI Workbench", run: () => { const p = plugins["atelier-organon"]; if (p && typeof p.activateView === "function") return p.activateView(); execCmd("atelier-organon:open-workbench"); } },
    { target: "vault-fleet-sync", pluginId: "vault-fleet-sync", viewTypes: ["vault-fleet-matrix-view"], icon: "folder-sync", tone: "fleet", label: "Vault Fleet Sync", tip: "L5 · Vault Fleet Sync — Open Fleet Matrix", run: () => { const p = plugins["vault-fleet-sync"]; if (p && typeof p.activateMatrixView === "function") return p.activateMatrixView(); execCmd("vault-fleet-sync:open-fleet-matrix"); } },
  ];
  const items = defs.filter((d) => d.target !== selfTarget && Boolean(plugins[d.pluginId]));
  if (!items.length) return;
  host.createSpan({ cls: "tct-suite-dock-sep" });
  const dock = host.createDiv({ cls: "tct-suite-dock" });
  for (const item of items) {
    const btn = dock.createEl("button", { type: "button", cls: `tct-suite-icon-btn is-suite-${item.tone}` });
    btn.setAttribute("data-suite-target", item.target);
    btn.setAttribute("aria-label", item.tip);
    if (typeof setIcon === "function") setIcon(btn, item.icon);
    else btn.textContent = item.label[0];
    setObsTip(btn, item.tip);
    btn.addEventListener("click", () => {
      Promise.resolve(item.run(btn)).then(() => focusIfCrossWindow(item.viewTypes, btn, item.label)).catch(() => {});
    });
  }
}

function appendSafeTctLogoSvg(host, svgMarkup) {
  if (!host || !svgMarkup || typeof DOMParser !== "function") return;
  try {
    const doc = host.ownerDocument || (typeof document !== "undefined" ? document : null);
    if (doc && doc.URL !== doc.baseURI && /(?:linearGradient|radialGradient)\b/i.test(svgMarkup) && typeof doc.createElementNS === "function") {
      const mVb = /viewBox="([^"]+)"/.exec(svgMarkup);
      const mW = /\bwidth="([^"]+)"/.exec(svgMarkup);
      const mH = /\bheight="([^"]+)"/.exec(svgMarkup);
      const vbParts = mVb ? mVb[1].trim().split(/[\s,]+/) : ["0", "0", "76", "46"];
      const ns = "http://www.w3.org/2000/svg";
      const svg = doc.createElementNS(ns, "svg");
      svg.setAttribute("viewBox", mVb ? mVb[1] : "0 0 76 46");
      if (mW) svg.setAttribute("width", mW[1]);
      if (mH) svg.setAttribute("height", mH[1]);
      svg.setAttribute("role", "img");
      const img = doc.createElementNS(ns, "image");
      img.setAttribute("href", "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgMarkup));
      img.setAttribute("width", vbParts[2] || (mW ? mW[1] : "76"));
      img.setAttribute("height", vbParts[3] || (mH ? mH[1] : "46"));
      svg.appendChild(img);
      host.appendChild(svg);
      return;
    }
    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgRoot = parsed && parsed.documentElement;
    if (svgRoot && svgRoot.nodeName.toLowerCase() === "svg" && doc) {
      if (typeof svgRoot.removeAttribute === "function") svgRoot.removeAttribute("aria-label");
      host.appendChild(doc.importNode(svgRoot, true));
    }
  } catch {
    // Graceful fallback if SVG parsing fails.
  }
}

function renderAporiaAtelierEmblemSVG(theme = "dark", size = 16) {
  const isLight = theme === "light";
  const ring = isLight ? "#4F46E5" : "#6366F1";
  const spark = isLight ? "#7C3AED" : "#A78BFA";
  const apex = isLight ? "#6D28D9" : "#8B5CF6";
  const bar = isLight ? "#5B21B6" : "#7C3AED";
  const nodeStroke = isLight ? "#DDD6FE" : "#C4B5FD";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="${size}" height="${size}" role="img" aria-label="Aporia Atelier">`,
    `<path d="M 19.8 4.2 A 11.4 11.4 0 1 0 23.8 8.2" fill="none" stroke="${ring}" stroke-width="1.75" stroke-linecap="round"/>`,
    `<circle cx="22.3" cy="5.7" r="1.5" fill="${spark}"/>`,
    `<path d="M 8.6 20.4 L 14 7.0 L 19.4 20.4" fill="none" stroke="${apex}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<line x1="10.6" y1="15.8" x2="17.4" y2="15.8" stroke="${bar}" stroke-width="1.45" stroke-linecap="round"/>`,
    `<circle cx="14" cy="15.8" r="1.75" fill="${bar}" stroke="${nodeStroke}" stroke-width="0.9"/>`,
    `</svg>`,
  ].join("");
}

function appendTctAporiaAtelierMark(parent, label = "Taxonomy Constellation", { iconOnly = false, inModal = false } = {}) {
  if (!parent) return null;
  const hostDoc = parent.ownerDocument || (typeof document !== "undefined" ? document : null);
  const theme = getTctUiTheme(hostDoc);
  const mark = parent.createSpan({ cls: `tct-aa-mark${iconOnly ? " is-icon-only" : ""}${inModal ? " is-in-modal" : ""}` });
  const tipBase = `Aporia Atelier · Scholarly Research Suite — ${label}`;
  mark.setAttribute("aria-label", tipBase);
  mark.setAttribute("data-tooltip-position", "top");
  appendSafeTctLogoSvg(mark, renderAporiaAtelierEmblemSVG(theme, iconOnly ? 18 : 15));
  if (!iconOnly) mark.createSpan({ cls: "tct-aa-mark-txt", text: "Aporia Atelier" });
  const win = hostDoc && hostDoc.defaultView;
  const appRef = (win && (win.app || (win.opener && win.opener.app))) || (typeof window !== "undefined" && window.app) || null;
  const cmds = appRef && appRef.commands && appRef.commands.commands;
  const targetCmd = cmds && cmds["taxonomy-pdf-triage:open-command-center"]
    ? "taxonomy-pdf-triage:open-command-center"
    : cmds && cmds["taxonomy-constellation:constellation-how-to-read"]
      ? "taxonomy-constellation:constellation-how-to-read"
      : "";
  const destLabel = targetCmd.indexOf("open-command-center") >= 0 ? "Command Center" : "Constellation Guide";
  const go = (ev) => {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    if (!targetCmd) return;
    try { appRef.commands.executeCommandById(targetCmd); } catch (_err) {}
  };
  if (targetCmd) {
    mark.classList.add("is-clickable");
    mark.setAttribute("role", "button");
    mark.setAttribute("tabindex", "0");
    mark.setAttribute("aria-label", `${tipBase} · Click to open ${destLabel}`);
    mark.addEventListener("click", go);
    mark.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") go(ev);
    });
  }
  if (!iconOnly) {
    const seal = parent.createEl("button", {
      type: "button",
      cls: `tct-aa-corner-seal${inModal ? " is-in-modal" : ""}`,
    });
    seal.setAttribute("aria-label", targetCmd ? `${tipBase} · Click to open ${destLabel}` : tipBase);
    seal.setAttribute("data-tooltip-position", "top");
    appendSafeTctLogoSvg(seal, renderAporiaAtelierEmblemSVG(theme, 24));
    seal.addEventListener("click", go);
  }
  return mark;
}

let _tctBentoGradSeq = 0;

/**
 * Pure-vector 76x46 "logo" bento for Taxonomy Constellation: an indigo star-graph
 * hub beaming into a corpus cluster card and a Swanson A-B-C bridge bar.
 */
function renderConstellationLogoBentoSVG(theme = "dark") {
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b101b";
  const cell = isLight ? "#ffffff" : "#111827";
  const stroke = isLight ? "#cbd5e1" : "#24324a";
  const muted = isLight ? "#64748b" : "#94a3b8";
  const acc = isLight ? "#4f46e5" : "#818cf8";
  const sky = isLight ? "#0284c7" : "#38bdf8";
  const ok = isLight ? "#059669" : "#34d399";
  const warn = isLight ? "#d97706" : "#fbbf24";
  const gradId = `tct-logo-hub-${theme}-${++_tctBentoGradSeq}`;
  const hubTop = isLight ? "#6366f1" : "#818cf8";
  const hubBottom = isLight ? "#3730a3" : "#4338ca";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Taxonomy Constellation logo">`,
    `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0" stop-color="${hubTop}"/><stop offset="1" stop-color="${hubBottom}"/>`,
    `</linearGradient></defs>`,
    `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
    `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gradId})"/>`,
    `<line x1="12.5" y1="28" x2="19" y2="14" stroke="#ffffff" stroke-width="1.35" stroke-opacity="0.72"/>`,
    `<line x1="19" y1="14" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.35" stroke-opacity="0.72"/>`,
    `<line x1="12.5" y1="28" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.48" stroke-dasharray="2.2 1.6"/>`,
    `<line x1="12.5" y1="28" x2="20" y2="32.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.6"/>`,
    `<line x1="20" y1="32.5" x2="26" y2="23.5" stroke="#ffffff" stroke-width="1.2" stroke-opacity="0.6"/>`,
    `<circle cx="19" cy="14" r="2.7" fill="#ffffff"/>`,
    `<circle cx="12.5" cy="28" r="2.2" fill="#ffffff" opacity="0.9"/>`,
    `<circle cx="26" cy="23.5" r="2.4" fill="#ffffff" opacity="0.95"/>`,
    `<circle cx="20" cy="32.5" r="1.8" fill="#ffffff" opacity="0.8"/>`,
    `<path d="M33 17 C36.5 17 36.5 14 40 14 M33 29 C36.5 29 36.5 34.5 40 34.5" fill="none" stroke="${acc}" stroke-width="1.25" stroke-linecap="round" opacity="0.82"/>`,
    `<circle cx="36.2" cy="23" r="1.4" fill="${acc}"/>`,
    `<rect x="40" y="5" width="31" height="20" rx="4.5" fill="${cell}" stroke="${acc}" stroke-opacity="0.55"/>`,
    `<line x1="47.5" y1="12" x2="56" y2="18.5" stroke="${muted}" stroke-width="1" stroke-opacity="0.65"/>`,
    `<line x1="56" y1="18.5" x2="64" y2="11" stroke="${muted}" stroke-width="1" stroke-opacity="0.65"/>`,
    `<line x1="47.5" y1="12" x2="64" y2="11" stroke="${acc}" stroke-width="0.9" stroke-opacity="0.55"/>`,
    `<circle cx="47.5" cy="12" r="2.5" fill="${acc}"/>`,
    `<circle cx="56" cy="18.5" r="2.7" fill="${sky}"/>`,
    `<circle cx="64" cy="11" r="2.3" fill="${ok}"/>`,
    `<rect x="40" y="28" width="31" height="13" rx="4.5" fill="${cell}" stroke="${sky}" stroke-opacity="0.5"/>`,
    `<line x1="47.5" y1="34.5" x2="63.5" y2="34.5" stroke="${muted}" stroke-width="1.2" stroke-dasharray="2 1.6" stroke-opacity="0.8"/>`,
    `<circle cx="47.5" cy="34.5" r="2.6" fill="${acc}"/>`,
    `<circle cx="55.5" cy="34.5" r="2.9" fill="${warn}"/>`,
    `<circle cx="63.5" cy="34.5" r="2.6" fill="${ok}"/>`,
    `</svg>`,
  ].join("");
}

/**
 * Pure-vector 76x46 "logo" bento for Synthesis Matrix (1:1 parity with Zotero Desktop):
 * violet 3x2 matrix grid with chromatic dots + semicircular readiness gauge + 5-slot spectrum.
 */
function renderSynthesisMatrixLogoBentoSVG(theme = "dark", width = 76, height = 46) {
  const isLight = theme === "light";
  const bgFill = isLight ? "#F8FAFC" : "#0B101B";
  const bgStroke = isLight ? "#CBD5E1" : "#24324A";
  const cardFill = isLight ? "#FFFFFF" : "#111827";
  const cardStroke = isLight ? "#CBD5E1" : "#1F2937";
  const gid = `tct-mat-bento-${isLight ? "light" : "dark"}-${++_tctBentoGradSeq}`;
  const sw = ["#FFD400", "#5FB236", "#2EA8E5", "#A28AE5", "#E56EEE"]
    .map((hex, idx) => `<rect x="${(44.5 + idx * 5.0).toFixed(1)}" y="29.5" width="3.8" height="7" rx="1.2" fill="${hex}"/>`)
    .join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="${width}" height="${height}" role="img" aria-label="Synthesis Matrix">`,
    `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#4C1D95"/></linearGradient></defs>`,
    `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bgFill}" stroke="${bgStroke}" stroke-width="1.1"/>`,
    `<rect x="5" y="5" width="31" height="36" rx="7" fill="url(#${gid})"/>`,
    `<rect x="9.5" y="10" width="22" height="26" rx="3.5" fill="none" stroke="#EDE9FE" stroke-width="1.3"/>`,
    `<line x1="9.5" y1="18.6" x2="31.5" y2="18.6" stroke="#DDD6FE" stroke-width="1.15"/>`,
    `<line x1="9.5" y1="27.3" x2="31.5" y2="27.3" stroke="#DDD6FE" stroke-width="1.15"/>`,
    `<line x1="18" y1="10" x2="18" y2="36" stroke="#DDD6FE" stroke-width="1.15"/>`,
    `<circle cx="22.2" cy="14.3" r="1.9" fill="#FDE047"/>`,
    `<circle cx="27.2" cy="23" r="1.9" fill="#34D399"/>`,
    `<circle cx="22.2" cy="31.6" r="1.9" fill="#F472B6"/>`,
    `<rect x="41" y="5" width="30" height="16.5" rx="5" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1"/>`,
    `<path d="M 46 17.5 A 9.5 9.5 0 0 1 66 17.5" fill="none" stroke="${isLight ? "#CBD5E1" : "#334155"}" stroke-width="2.4" stroke-linecap="round"/>`,
    `<path d="M 46 17.5 A 9.5 9.5 0 0 1 62.5 10.5" fill="none" stroke="#A78BFA" stroke-width="2.4" stroke-linecap="round"/>`,
    `<rect x="41" y="24.5" width="30" height="16.5" rx="5" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1"/>`,
    sw,
    `</svg>`,
  ].join("");
}

const SECRET_KEYS = {
  gemini: ["taxonomy-constellation-gemini", "taxonomy-pdf-triage-gemini"],
  anthropic: ["taxonomy-constellation-anthropic", "taxonomy-pdf-triage-anthropic"],
  openai: ["taxonomy-constellation-openai", "taxonomy-pdf-triage-openai"],
  zotero: ["taxonomy-constellation-zotero", "taxonomy-pdf-triage-zotero"],
};

const DEFAULT_SETTINGS = {
  inheritTriageConfig: true,
  provider: "gemini",
  geminiModel: "gemini-3.8-flash",
  anthropicModel: "claude-sonnet-5-5",
  openaiBaseURL: "http://localhost:11434/v1",
  openaiModel: "qwen2.5:7b",
  openaiJsonMode: true,
  louvainResolution: 1.0,
  excludeArchivalSlot8: true,
  useZoteroDesk: true,
  enableZotFlowIdb: true,
  enableZoteroLocalApi: true,
  preferZotFlowLinks: true,
  noteOpenMode: "individual",
  individualNotesFolder: "_Constellation_Exports/Individual_Notes",
  outputFolder: "_Constellation_Exports",
  objectivesFolder: "_Research_Objectives",
  muralTheme: "auto",
  researchProfiles: [],
  customSlots: [],
  // v1.1.0 Atelier Collector Mural Themes, Swanson Milestone Shimmer & Studio Focus Chime
  atelierUnlocked: false,
  showAtelierThemes: true,
  swansonMilestoneShown: false,
  enableMilestoneShimmer: true,
  focusChimeEnabled: false,
  // Fallback only if app.secretStorage unavailable
  geminiApiKey: "",
  anthropicApiKey: "",
  openaiApiKey: "",
  zoteroApiKey: "",
};

// ── Pure-DOM & Obsidian Accessibility Helpers ───────────────────────────────

function getDoc(el) {
  if (el && el.ownerDocument) return el.ownerDocument;
  if (typeof activeDocument !== "undefined" && activeDocument) return activeDocument;
  if (typeof globalThis !== "undefined" && globalThis.activeDocument) return globalThis.activeDocument;
  return null;
}

function setCssVar(el, name, val) {
  if (!el) return;
  if (typeof el.setCssProps === "function") el.setCssProps({ [name]: val });
  else if (el.style && typeof el.style.setProperty === "function") el.style.setProperty(name, val);
}

function setObsTip(el, text, pos = "top") {
  if (!el || typeof el.setAttribute !== "function") return;
  if (typeof el.removeAttribute === "function") el.removeAttribute("title");
  const clean = String(text || "").trim();
  if (clean) {
    el.setAttribute("aria-label", clean);
    el.setAttribute("data-tooltip-position", pos);
  } else if (typeof el.removeAttribute === "function") {
    el.removeAttribute("aria-label");
    el.removeAttribute("data-tooltip-position");
  }
}

function appendSwatchDot(parent, hex) {
  const norm = Core.validHex(hex, "#64748B");
  const isWhite = norm === "#FFFFFF" || Core.relativeLuminance(norm) > 0.88;
  const dot = parent.createSpan({ cls: `tct-swatch-dot${isWhite ? " is-white" : ""}` });
  setCssVar(dot, "--tct-dot-color", norm);
  return dot;
}

function createSvgNode(doc, tag, attrs = {}) {
  const ns = "http://www.w3.org/2000/svg";
  const el = doc && typeof doc.createElementNS === "function" ? doc.createElementNS(ns, tag) : null;
  if (!el) return null;
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null && typeof el.setAttribute === "function") el.setAttribute(k, String(v));
  }
  return el;
}

function synthesizeConstellationFocusChime() {
  try {
    const g = typeof window !== "undefined" ? window : globalThis;
    const Ctx = g && (g.AudioContext || g.webkitAudioContext);
    if (typeof Ctx !== "function") return false;
    const ctx = new Ctx();
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const playRhodesDyad = (freqs, startOffset, durationSec, peakGain) => {
      const t0 = now + startOffset;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, t0);
      master.gain.linearRampToValueAtTime(peakGain, t0 + 0.018);
      master.gain.exponentialRampToValueAtTime(0.0008, t0 + durationSec);
      master.connect(ctx.destination);
      for (const f of freqs) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t0);
        const bodyGain = ctx.createGain();
        bodyGain.gain.setValueAtTime(0.5, t0);
        osc.connect(bodyGain);
        bodyGain.connect(master);
        osc.start(t0);
        osc.stop(t0 + durationSec + 0.04);

        const tine = ctx.createOscillator();
        tine.type = "triangle";
        tine.frequency.setValueAtTime(f * 3, t0);
        const tineGain = ctx.createGain();
        tineGain.gain.setValueAtTime(0.045, t0);
        tineGain.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.095);
        tine.connect(tineGain);
        tineGain.connect(master);
        tine.start(t0);
        tine.stop(t0 + 0.12);
      }
    };
    playRhodesDyad([523.25, 783.99], 0.0, 1.05, 0.11);
    playRhodesDyad([659.25, 880.0], 0.21, 1.35, 0.12);
    if (typeof setTimeout === "function") {
      setTimeout(() => {
        try {
          if (typeof ctx.close === "function") ctx.close();
        } catch (_) {}
      }, 1800);
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function httpObsidian({ url, method = "GET", headers = {}, body = undefined }) {
  const req = { url, method, headers, throw: false };
  if (body !== undefined) {
    req.body = body;
    const ct = Object.keys(headers).find((k) => k.toLowerCase() === "content-type");
    if (ct) req.contentType = headers[ct];
  }
  const res = await requestUrl(req);
  const text = typeof res.text === "string" ? res.text : "";
  let json = res.json || null;
  if (!json && text) {
    try { json = JSON.parse(text); } catch (_) { json = null; }
  }
  return { status: res.status || 0, headers: res.headers || {}, text, json };
}

// ── Streaming ZotFlow IndexedDB Reader (openCursor streaming) ───────────────

async function readZotFlowIdbStreaming({ filterParentKeys = null, maxRecords = 25000 } = {}) {
  const idb = typeof globalThis !== "undefined" ? globalThis.indexedDB : null;
  if (!idb || typeof idb.open !== "function") return null;

  // Discover existing ZotFlow DB name without ever creating a ghost database
  let dbName = "";
  if (typeof idb.databases === "function") {
    try {
      const dbs = await idb.databases();
      const names = (Array.isArray(dbs) ? dbs : []).map((d) => d && d.name).filter(Boolean);
      if (names.includes("zotflow-dev")) dbName = "zotflow-dev";
      else if (names.includes("zotflow")) dbName = "zotflow";
      else dbName = names.find((n) => /^zotflow/i.test(n)) || "";
    } catch (_) {
      dbName = "zotflow-dev";
    }
  } else {
    dbName = "zotflow-dev";
  }
  if (!dbName) return null;

  const db = await new Promise((resolve) => {
    let settled = false;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    try {
      const req = idb.open(dbName);
      req.onupgradeneeded = () => {
        try { req.transaction?.abort(); } catch (_) {}
        finish(null);
      };
      req.onerror = () => finish(null);
      req.onsuccess = () => finish(req.result || null);
    } catch (_) {
      finish(null);
    }
  });
  if (!db) return null;

  const storeNames = Array.from(db.objectStoreNames || []);
  if (!storeNames.includes("items")) {
    try { db.close(); } catch (_) {}
    return null;
  }

  const streamStore = (storeName, predicate) =>
    new Promise((resolve) => {
      const out = [];
      try {
        const tx = db.transaction([storeName], "readonly");
        const store = tx.objectStore(storeName);
        const curReq = store.openCursor();
        curReq.onerror = () => resolve(out);
        curReq.onsuccess = (ev) => {
          const cursor = ev && ev.target && ev.target.result;
          if (!cursor || out.length >= maxRecords) {
            resolve(out);
            return;
          }
          const val = cursor.value;
          if (!predicate || predicate(val)) out.push(val);
          cursor.continue();
        };
      } catch (_) {
        resolve(out);
      }
    });

  const libraries = storeNames.includes("libraries") ? await streamStore("libraries") : [];
  const keySet = filterParentKeys && filterParentKeys.size ? filterParentKeys : null;

  // Stream items via openCursor(), filtering to relevant items & annotations/notes cleanly
  const allMatched = await streamStore("items", (it) => {
    if (!it || it.trashed === 1 || it.deleted) return false;
    if (!keySet) return true;
    const k = String(it.key || it.itemKey || "").toUpperCase();
    const p = String(it.parentItem || "").toUpperCase();
    return keySet.has(k) || keySet.has(p) || it.itemType === "annotation" || it.itemType === "attachment";
  });

  try { db.close(); } catch (_) {}

  if (!keySet) return { items: allMatched, libraries };
  // Keep attachments belonging to keySet, plus annotations belonging to those attachments
  const attKeys = new Set();
  for (const it of allMatched) {
    if (it.itemType === "attachment" && keySet.has(String(it.parentItem || "").toUpperCase())) {
      attKeys.add(String(it.key || it.itemKey || "").toUpperCase());
    }
  }
  const filtered = allMatched.filter((it) => {
    const k = String(it.key || it.itemKey || "").toUpperCase();
    const p = String(it.parentItem || "").toUpperCase();
    return keySet.has(k) || keySet.has(p) || attKeys.has(p);
  });
  return { items: filtered, libraries };
}

// ── Zotero 7 Local API Reader (http://localhost:23119) ──────────────────────

function resolveZoteroLocalApiBase(app) {
  const port = Number(app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-zotero-sync"] && app.plugins.plugins["taxonomy-zotero-sync"].settings && app.plugins.plugins["taxonomy-zotero-sync"].settings.localPort);
  if (Number.isFinite(port) && port > 0 && port <= 65535) {
    return `http://localhost:${Math.round(port)}`;
  }
  return ZOTERO_LOCAL_API;
}

async function zoteroLocalGet(pathStr, app) {
  const baseUrl = resolveZoteroLocalApiBase(app);
  const res = await httpObsidian({
    url: `${baseUrl}${pathStr}`,
    method: "GET",
    headers: { "Zotero-Allowed-Request": "1" },
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Zotero Local API unavailable (HTTP ${res.status})`);
  }
  return res.json;
}

async function fetchZoteroLocalCollections(app) {
  const all = [];
  let start = 0;
  while (start < 500) {
    const cols = await zoteroLocalGet(`/api/users/0/collections?limit=100&start=${start}`, app);
    if (!Array.isArray(cols) || !cols.length) break;
    for (const c of cols) {
      const key = c.key || (c.data && c.data.key) || "";
      if (!key) continue;
      all.push({
        key,
        name: (c.data && c.data.name) || c.name || "Untitled Collection",
      });
    }
    if (cols.length < 100) break;
    start += 100;
  }
  return all;
}

async function fetchZoteroCollectionItemsWithChildren(collectionKey, app) {
  const byKey = new Map();
  const addItem = (it) => {
    if (!it || typeof it !== "object") return;
    const d = it.data || it;
    const k = String(it.key || d.key || "").trim();
    if (k && !byKey.has(k)) byKey.set(k, it);
  };

  let start = 0;
  while (start < 1000) {
    const batch = await zoteroLocalGet(
      `/api/users/0/collections/${encodeURIComponent(collectionKey)}/items?limit=100&start=${start}`,
      app
    );
    if (!Array.isArray(batch) || !batch.length) break;
    for (const it of batch) addItem(it);
    if (batch.length < 100) break;
    start += 100;
  }

  // Hop 1: Top-level collection items (journalArticle, book, etc.) do NOT return child PDFs/notes
  // inside /collections/{key}/items in Zotero API v3 — fetch /items/{parentKey}/children first!
  const topParents = [...byKey.values()].filter((it) => {
    const d = it.data || it;
    return d.itemType && !["attachment", "note", "annotation"].includes(d.itemType);
  });
  for (const parent of topParents) {
    const pk = parent.key || (parent.data && parent.data.key);
    if (!pk) continue;
    try {
      const ch = await zoteroLocalGet(`/api/users/0/items/${encodeURIComponent(pk)}/children?limit=100`, app);
      if (Array.isArray(ch)) for (const c of ch) addItem(c);
    } catch (_) {}
  }

  // Hop 2: Fetch PDF annotation children for every PDF attachment discovered (direct or via Hop 1)
  const pdfAttachments = [...byKey.values()].filter((it) => {
    const d = it.data || it;
    return d.itemType === "attachment" && /pdf/i.test(String(d.contentType || ""));
  });
  for (const att of pdfAttachments) {
    const ak = att.key || (att.data && att.data.key);
    if (!ak) continue;
    let aStart = 0;
    while (aStart < 500) {
      try {
        const ch = await zoteroLocalGet(`/api/users/0/items/${encodeURIComponent(ak)}/children?limit=100&start=${aStart}`, app);
        if (!Array.isArray(ch) || !ch.length) break;
        for (const c of ch) addItem(c);
        if (ch.length < 100) break;
        aStart += 100;
      } catch (_) {
        break;
      }
    }
  }
  return [...byKey.values()];
}

// ── Modals: Folder Picker, Multi-Select, Scope Picker, Export, Confirm, Guide ─

class FolderSuggestModal extends FuzzySuggestModal {
  constructor(app, folders, onChoose) {
    super(app);
    this.folders = folders;
    this.onChoose = onChoose;
    this.setPlaceholder("Choose a vault folder to map in Taxonomy Constellation...");
  }
  getItems() { return this.folders; }
  getItemText(folder) { return folder.path || "/"; }
  onChooseItem(folder) { this.onChoose(folder); }
}

function renderTctModalHeader(modal, titleText, emblemLabel, opts = {}) {
  const { contentEl } = modal;
  if (modal.titleEl && modal.titleEl.parentElement) {
    modal.titleEl.empty();
    modal.titleEl.style.display = "none";
  }
  const uhead = PipelineGuideUI.renderUnifiedHeader(contentEl, modal.app, {
    variant: "modal",
    inModal: true,
    extraClass: "tct-aa-modal-head",
    rightClass: "tct-aa-modal-cluster",
    tone: "constellation",
    stageId: "l3",
    bentoSvg: renderConstellationLogoBentoSVG(getTctUiTheme()),
    title: titleText,
    subtitle: opts.subtitle || "",
    titleTag: "h3",
  });
  const cluster = uhead.rightEl;
  if (PipelineGuideUI && typeof PipelineGuideUI.appendBetaBadge === "function") {
    PipelineGuideUI.appendBetaBadge(cluster, modal.app, {
      sourcePluginId: "taxonomy-constellation",
      sourcePluginName: titleText,
    });
  }
  if (PipelineGuideUI && typeof PipelineGuideUI.appendSuiteDoctorButton === "function") {
    PipelineGuideUI.appendSuiteDoctorButton(cluster, modal.app, {
      compact: true,
      sourcePluginId: "taxonomy-constellation",
      sourcePluginName: titleText,
    });
  }
  if (!opts.hideHelp && !/Guide/i.test(String(titleText || "")) && PipelineGuideUI && typeof PipelineGuideUI.openStudioGuideModal === "function") {
    const helpBtn = cluster.createEl("button", {
      type: "button",
      cls: "aa-guide-icon-btn is-compact",
      attr: {
        "aria-label": `Open Taxonomy Constellation Guide (${emblemLabel || titleText})`,
        "data-tooltip-position": "bottom",
      },
    });
    if (typeof PipelineGuideUI.mountGuideQuestionIcon === "function") {
      PipelineGuideUI.mountGuideQuestionIcon(helpBtn, 13);
    } else {
      helpBtn.textContent = "?";
    }
    const guideId = opts.guideId || "taxonomy-constellation";
    const defaultTab =
      opts.helpTab ||
      (opts.guideId
        ? undefined
        : /Export|Mural|Base/i.test(String(titleText || ""))
        ? "exports"
        : /Snowball|Reviewer|Tag/i.test(String(titleText || ""))
        ? "snowball"
        : /Dialectical|Pair|Toulmin/i.test(String(titleText || ""))
        ? "dialectical"
        : /AI|Epoch/i.test(String(titleText || ""))
        ? "tracks"
        : "nodes");
    helpBtn.addEventListener("click", () => {
      PipelineGuideUI.openStudioGuideModal(modal.app, guideId, {
        ...(defaultTab ? { initialTab: defaultTab } : {}),
        sourceEl: helpBtn,
      });
    });
  }
  appendTctAporiaAtelierMark(cluster, emblemLabel || titleText, { iconOnly: true, inModal: true });
  return uhead.rootEl;
}

class MultiSelectNotesModal extends Modal {
  constructor(app, files, onConfirm) {
    super(app);
    this.files = files;
    this.onConfirm = onConfirm;
    this.selected = new Set();
    this.query = "";
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "Multi-Select Vault Notes for Constellation", "Multi-Select Notes");
    const search = contentEl.createEl("input", {
      type: "text",
      cls: "tct-search-input",
      attr: { placeholder: "Filter markdown notes..." },
    });
    const listEl = contentEl.createDiv({ cls: "tct-picker-list" });
    const footer = contentEl.createDiv({ cls: "tct-header-group" });
    const countSpan = footer.createSpan({ cls: "tct-pill", text: "0 selected" });
    const goBtn = footer.createEl("button", { cls: "tct-btn is-primary", text: "Map Selected Notes" });

    const renderList = () => {
      listEl.empty();
      const q = this.query.toLowerCase();
      const matches = this.files.filter((f) => !q || f.path.toLowerCase().includes(q)).slice(0, 120);
      for (const f of matches) {
        const row = listEl.createEl("label", { cls: "tct-picker-row" });
        const cb = row.createEl("input", { type: "checkbox" });
        cb.checked = this.selected.has(f.path);
        cb.addEventListener("change", () => {
          if (cb.checked) this.selected.add(f.path);
          else this.selected.delete(f.path);
          countSpan.textContent = `${this.selected.size} selected`;
        });
        row.createSpan({ text: f.path });
      }
    };
    search.addEventListener("input", () => { this.query = search.value; renderList(); });
    goBtn.addEventListener("click", () => {
      const picked = this.files.filter((f) => this.selected.has(f.path));
      if (!picked.length) {
        new Notice("Select at least one note first.");
        return;
      }
      this.close();
      this.onConfirm(picked);
    });
    renderList();
  }
}

class ScopePickerModal extends Modal {
  constructor(app, plugin, onSelectScope) {
    super(app);
    this.plugin = plugin;
    this.onSelectScope = onSelectScope;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "Select Corpus Scope — Taxonomy Constellation", "Corpus Scope");
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "All harvesting, TF-IDF/BM25, Louvain clustering, Swanson A-B-C structural holes, Gap-to-Finding matching, and Reviewer #2 audits run 100% offline locally (zero API cost).",
    });

    const addOption = (icon, title, desc, onClick) => {
      const row = contentEl.createDiv({ cls: "tct-clickable-row" });
      const head = row.createDiv({ cls: "tct-header-group" });
      head.createSpan({ text: `${icon} ` });
      head.createEl("strong", { text: title });
      row.createSpan({ cls: "setting-item-description", text: desc });
      row.addEventListener("click", () => { this.close(); onClick(); });
    };

    const grid = contentEl.createDiv({ cls: "tct-picker-list" });
    const addSectionLabel = (text) => {
      grid.createDiv({ cls: "tct-picker-section-label", text });
    };
    const addInGrid = (icon, title, desc, onClick) => {
      const row = grid.createDiv({ cls: "tct-clickable-row" });
      const head = row.createDiv({ cls: "tct-header-group" });
      head.createSpan({ text: `${icon} ` });
      head.createEl("strong", { text: title });
      row.createSpan({ cls: "setting-item-description", text: desc });
      row.addEventListener("click", () => { this.close(); onClick(); });
    };

    addSectionLabel("1. Corpus Data Sources (Loads Papers & Graph)");
    addInGrid("📁", "Current Note's Folder", "Harvest all coded Markdown notes & Visual Books in the active note's parent folder.", () => this.onSelectScope({ kind: "current-folder" }));
    addInGrid("🗂️", "Pick Any Vault Folder...", "Browse and select any literature folder in your vault.", () => this.onSelectScope({ kind: "pick-folder" }));
    addInGrid("☑️", "Multi-Select Notes...", "Cherry-pick specific papers or synthesis notes to cross-analyze.", () => this.onSelectScope({ kind: "multi-select" }));
    addInGrid("📋", "From Batch Triage Report (_Triage_Reports/)", "Load sources and reloadable Methodology Pack from a saved Triage Report.", () => this.onSelectScope({ kind: "triage-report" }));
    const zdActive = Boolean(this.plugin.getZoteroDeskApi && this.plugin.getZoteroDeskApi());
    const liveZotHostPort = resolveZoteroLocalApiBase(this.app).replace(/^https?:\/\//i, "");
    addInGrid(
      "📚",
      zdActive ? "Zotero Collection (Zotero Desk + Groups)" : `Zotero Collection (Local API ${liveZotHostPort})`,
      zdActive
        ? "Harvest PDF highlights and child notes across Personal & Group Libraries via Zotero Desk (instant, offline-ready)."
        : `Harvest PDF highlights and child notes directly from a running Zotero 7–11 collection (${liveZotHostPort}).`,
      () => this.onSelectScope({ kind: "zotero-collection" })
    );
    addInGrid("🌍", "Whole Vault Coded Corpus", "Scan all Markdown notes carrying [!tnt-1..9] callouts or Zing/manual highlights.", () => this.onSelectScope({ kind: "whole-vault" }));
    addInGrid("🧪", "Launch 60-Second Interactive Demo (In-Memory)", "Load the bundled 8-paper CC-BY Human-AI Trust Starter Pack — zero files written to vault.", () => this.onSelectScope({ kind: "demo" }));

    addSectionLabel("2. Methodology Codebook Presets (Updates Color Slots & Objectives Only)");
    addInGrid("📚", "Browse 5 Curated Discipline Methodology Presets...", "Import a zero-PII 9-slot codebook + 2 pre-primed Research Objectives (keeps your currently loaded papers on the canvas).", () => this.plugin.openDisciplinePresetsModal());
    void addOption;
  }
}

class ConstellationDisciplinePresetModal extends Modal {
  constructor(app, plugin, { onComplete = null } = {}) {
    super(app);
    this.plugin = plugin;
    this.onComplete = typeof onComplete === "function" ? onComplete : null;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "Curated Discipline Methodology Presets", "Discipline Presets");
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "Zero-PII starter packs with 9 tailored semantic color slots and 2 pre-primed Research Objectives. Imports directly into Constellation and syncs automatically to companion Aporia Atelier plugins.",
    });

    const gallery = contentEl.createDiv({ cls: "tct-preset-gallery" });
    const packs = typeof Core.getBuiltinDisciplinePacks === "function" ? Core.getBuiltinDisciplinePacks() : [];

    for (const pack of packs) {
      const card = gallery.createDiv({ cls: "tct-card" });
      const head = card.createDiv({ cls: "tct-quote-meta" });
      head.createEl("strong", { text: `${pack.icon || "📚"} ${pack.title}` });
      head.createSpan({ cls: "tct-pill", text: `${(pack.slots || []).length} slots · ${(pack.objectives || []).length} objectives` });
      if (pack.summary) {
        card.createDiv({ cls: "setting-item-description", text: pack.summary });
      }

      const slotsRow = card.createDiv({ cls: "tct-preset-slots" });
      for (const s of pack.slots || []) {
        const chip = slotsRow.createSpan({ cls: "tct-pill" });
        appendSwatchDot(chip, s.hex);
        chip.createSpan({ text: `${s.num}. ${s.name}` });
        setObsTip(chip, `${s.hex} — ${s.label || s.name}`);
      }

      const objsRow = card.createDiv({ cls: "tct-preset-objs" });
      for (const obj of pack.objectives || []) {
        const oChip = objsRow.createSpan({ cls: "tct-pill is-good" });
        appendSwatchDot(oChip, obj.color || "#FFD400");
        const lCount = Array.isArray(obj.lensEntries) ? obj.lensEntries.length : 0;
        oChip.createSpan({ text: `🎯 ${obj.name}${lCount ? ` (${lCount} lenses)` : ""}` });
        setObsTip(oChip, obj.objective || obj.name);
      }

      const acts = card.createDiv({ cls: "tct-card-actions" });
      const runImport = async (scope) => {
        await this.plugin.applyDisciplinePack(pack.id, scope);
        if (this.onComplete) this.onComplete();
        this.close();
      };
      acts.createEl("button", { cls: "tct-btn tct-btn-sm is-stage-outline", text: "Import Full Pack" }).addEventListener("click", () => runImport("both"));
      acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "Objectives Only" }).addEventListener("click", () => runImport("objectives"));
      acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "Taxonomy Only" }).addEventListener("click", () => runImport("palette"));
    }

    const footer = contentEl.createDiv({ cls: "tct-header-group" });
    footer.createEl("button", { cls: "tct-btn", text: "Close" }).addEventListener("click", () => this.close());
  }
}

class IndividualNotePickerModal extends Modal {
  constructor(app, plugin, { source, sourcePath, rawMarkdown, parsed }) {
    super(app);
    this.plugin = plugin;
    this.source = source;
    this.sourcePath = sourcePath;
    this.rawMarkdown = rawMarkdown;
    this.parsed = parsed;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    const parsed = this.parsed;
    renderTctModalHeader(this, "Individual Notes", "Individual Notes", { subtitle: parsed.displayAuthorYear });
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `${parsed.title} · Multi-note ZotFlow file (${parsed.childNotes.length} child note${parsed.childNotes.length === 1 ? "" : "s"}, ${parsed.annotations.length} PDF annotation${parsed.annotations.length === 1 ? "" : "s"}). Pick any item to open as a clean standalone .md note (original ZotFlow file stays untouched).`,
    });

    const folder = this.plugin.getIndividualNotesFolder();
    const list = contentEl.createDiv({ cls: "tct-picker-list" });

    if (parsed.childNotes.length) {
      list.createDiv({ cls: "tct-picker-section-label", text: `Child Notes (${parsed.childNotes.length})` });
      for (const cn of parsed.childNotes) {
        const preview = Core.buildExtractedIndividualNote({
          rawMarkdown: this.rawMarkdown,
          sourcePath: this.sourcePath,
          source: this.source,
          blockKey: cn.key,
          blockKind: "child-note",
          preferZotFlow: Boolean(this.plugin.settings.preferZotFlowLinks && this.plugin.isZotFlowPluginInstalled()),
          individualNotesFolder: folder,
        });
        const exists = preview.matched && this.app.vault.getAbstractFileByPath(normalizePath(preview.filePath)) instanceof TFile;
        const row = list.createDiv({ cls: "tct-clickable-row" });
        const head = row.createDiv({ cls: "tct-header-group" });
        head.createEl("strong", { text: `📝 ${cn.title}` });
        head.createSpan({ cls: "tct-pill", text: cn.key });
        if (exists) head.createSpan({ cls: "tct-pill is-good", text: "✓ Individual .md Ready" });
        const cnOpenBtn = head.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "Open" });
        cnOpenBtn.addEventListener("click", async (ev) => {
          ev.stopPropagation();
          this.close();
          if (preview.matched) {
            await this.plugin.openOrCreateIndividualNote(preview, { newWindow: false });
          }
        });
        if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
          PipelineGuideUI.pairButtonWithDualOpenPopout(cnOpenBtn, {
            winTip: `Open ${cn.title} in a floating pop-out window`,
            onNewWindowOpen: async () => {
              this.close();
              if (preview.matched) {
                await this.plugin.openOrCreateIndividualNote(preview, { newWindow: true });
              }
            },
          });
        }
        row.createSpan({
          cls: "setting-item-description",
          text: `~${cn.wordCount.toLocaleString()} words · lines ${cn.lineStart}–${cn.lineEnd} · clean scrubbed Markdown`,
        });
        row.addEventListener("click", async () => {
          this.close();
          if (preview.matched) {
            await this.plugin.openOrCreateIndividualNote(preview, { newWindow: false });
          }
        });
      }
    }

    if (parsed.annotations.length) {
      list.createDiv({ cls: "tct-picker-section-label", text: `PDF Annotations (${parsed.annotations.length})` });
      const digestRow = list.createDiv({ cls: "tct-clickable-row" });
      const dHead = digestRow.createDiv({ cls: "tct-header-group" });
      dHead.createEl("strong", { text: `🗒️ Clean PDF Annotations Digest (${parsed.annotations.length} highlights)` });
      digestRow.createSpan({
        cls: "setting-item-description",
        text: "Opens a single clean, comment-free Markdown digest of all PDF highlights with direct page jump links.",
      });
      digestRow.addEventListener("click", async () => {
        this.close();
        const digest = Core.buildExtractedAnnotationsDigestNote({
          rawMarkdown: this.rawMarkdown,
          sourcePath: this.sourcePath,
          source: this.source,
          preferZotFlow: Boolean(this.plugin.settings.preferZotFlowLinks && this.plugin.isZotFlowPluginInstalled()),
          individualNotesFolder: folder,
        });
        if (digest.matched) await this.plugin.openOrCreateIndividualNote(digest);
      });
    }

    const footer = contentEl.createDiv({ cls: "tct-header-group" });
    if (parsed.childNotes.length > 1) {
      const splitBtn = footer.createEl("button", {
        cls: "tct-btn is-primary",
        text: `✨ Extract All ${parsed.childNotes.length} Child Notes (.md)`,
      });
      splitBtn.addEventListener("click", async () => {
        this.close();
        let created = 0;
        let firstOpened = null;
        for (const cn of parsed.childNotes) {
          const ex = Core.buildExtractedIndividualNote({
            rawMarkdown: this.rawMarkdown,
            sourcePath: this.sourcePath,
            source: this.source,
            blockKey: cn.key,
            blockKind: "child-note",
            preferZotFlow: Boolean(this.plugin.settings.preferZotFlowLinks && this.plugin.isZotFlowPluginInstalled()),
            individualNotesFolder: folder,
          });
          if (!ex.matched) continue;
          const res = await this.plugin.materializeIndividualNoteFile(ex);
          if (res.created) created++;
          if (!firstOpened) firstOpened = res.file;
        }
        new Notice(`Ready: ${parsed.childNotes.length} individual note(s) in ${folder} (${created} newly extracted).`);
        if (firstOpened instanceof TFile) {
          const leaf = this.app.workspace.getLeaf("tab");
          await leaf.openFile(firstOpened);
        }
      });
    }

    const fullBtn = footer.createEl("button", { type: "button", cls: "tct-btn", text: "📜 Open Full Source File" });
    fullBtn.addEventListener("click", async () => {
      this.close();
      await this.plugin.openVaultPath(this.sourcePath, { newWindow: false });
    });
    if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
      PipelineGuideUI.pairButtonWithDualOpenPopout(fullBtn, {
        winTip: `Open ${this.sourcePath} in a floating pop-out window`,
        onNewWindowOpen: async () => {
          this.close();
          await this.plugin.openVaultPath(this.sourcePath, { newWindow: true });
        },
      });
    }

    const closeBtn = footer.createEl("button", { cls: "tct-btn", text: "Close" });
    closeBtn.addEventListener("click", () => this.close());
  }
}

class ExportConstellationModal extends Modal {
  constructor(app, plugin, state) {
    super(app);
    this.plugin = plugin;
    this.state = state;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "Export Cross-Corpus Constellation", "Export Constellation");
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `Output folder: ${this.plugin.settings.outputFolder} · Zero external network calls · True-color circular dots everywhere.`,
    });

    let chosenTheme = this.plugin.settings.muralTheme || "auto";
    const themeRow = contentEl.createDiv({ cls: "tct-export-theme-row" });
    themeRow.createEl("strong", { text: "Panoramic Mural Theme:" });
    PipelineGuideUI.createAvionicsSelect(themeRow, {
      app: this.app,
      heading: "Panoramic Mural Theme",
      ariaLabel: "Panoramic Mural Theme",
      options: this.plugin.getMuralThemeOptions({ currentTheme: chosenTheme }).map(([val, lbl]) => ({
        value: val,
        label: lbl,
      })),
      value: chosenTheme,
      onChange: async (val) => {
        chosenTheme = val || "auto";
        this.plugin.settings.muralTheme = chosenTheme;
        await this.plugin.saveSettings();
      },
    });

    const list = contentEl.createDiv({ cls: "tct-picker-list" });
    const collectExportPaths = (res) => {
      const paths = [];
      if (typeof res === "string" && res) paths.push(normalizePath(res));
      else if (res && typeof res === "object") {
        if (res.csvPath) paths.push(normalizePath(res.csvPath));
        if (res.basePath) paths.push(normalizePath(res.basePath));
      }
      return paths;
    };
    const addExp = (title, desc, fn, { shareable = false, matchFile = null } = {}) => {
      const row = list.createDiv({ cls: "tct-clickable-row tct-export-row" });
      const copy = row.createDiv({ cls: "tct-export-row-copy" });
      copy.createEl("strong", { text: title });
      copy.createSpan({ cls: "setting-item-description", text: desc });
      if (shareable) {
        let stagedPaths = [];
        const acts = row.createDiv({ cls: "tct-export-row-actions" });
        const skBtn = acts.createEl("button", {
          type: "button",
          cls: "tct-btn tct-btn-sm tct-share-kit-btn",
        });
        PipelineGuideUI.bindObsidianShareKitToggle(skBtn, this.app, {
          matchItem: (it) => {
            if (!it) return false;
            const rel = String(it.relPath || it.id || "");
            const fnName = String(it.fileName || "");
            if (stagedPaths.length && stagedPaths.some((sp) => rel === sp || fnName === sp.split("/").pop())) {
              return true;
            }
            return typeof matchFile === "function" ? Boolean(matchFile(rel, fnName)) : false;
          },
          sourcePluginId: "taxonomy-constellation",
          sourcePluginName: "Taxonomy Constellation",
          stageId: "l3",
          tipIdle: "Export file to vault and stage into Colleague Share Kit",
          tipLoaded: "Staged in Colleague Share Kit — click again to remove",
          buildAssets: async () => {
            const saved = await fn();
            stagedPaths = collectExportPaths(saved);
            return stagedPaths;
          },
        });
      }
      row.addEventListener("click", async () => {
        this.close();
        await fn();
      });
    };

    addExp(
      "🎨 Panoramic Corpus Synthesis Mural (.excalidraw.md)",
      "5-Zone editable Excalidraw canvas with cluster neighborhoods, curved tension/bridge arrows, Gap River, and manual-edit hash guard.",
      () => this.plugin.exportPanoramicMural(this.state, "excalidraw", chosenTheme),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".excalidraw.md") && /Mural|Constellation/i.test(fn) }
    );
    addExp(
      "📐 Panoramic Mural — Pure Vector (.svg)",
      "Crisp standalone vector SVG with true-color circular dots and clickable zotero:// & obsidian:// quote links.",
      () => this.plugin.exportPanoramicMural(this.state, "svg", chosenTheme),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".svg") && !/Timeline/i.test(fn) && /Mural|Constellation/i.test(fn) }
    );
    addExp(
      "📄 Panoramic Mural — Shareable Vector (.pdf)",
      "Pure-JS PDF 1.4 poster with embedded clickable /URI link hotspots — zero browser print artifacts.",
      () => this.plugin.exportPanoramicMural(this.state, "pdf", chosenTheme),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".pdf") && /Mural|Constellation/i.test(fn) }
    );
    addExp(
      "📝 Convergence & Contradiction Synthesis Report (.md)",
      "Structured Markdown synthesis report with true-color dots, Slot 6 methodological clashes, Gap ledger, Swanson bridges, and Reviewer #2 scorecard.",
      () => this.plugin.exportSynthesisReportMarkdown(this.state),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".md") && !fn.endsWith(".excalidraw.md") && /Synthesis|Report/i.test(fn) }
    );
    addExp(
      "🗂️ Living Obsidian .base + UTF-8 BOM .csv Evidence Matrix",
      "Generates a 3-view Obsidian Bases file plus an Excel/R/Python-ready CSV matrix across all sources and active objective lenses.",
      () => this.plugin.exportMatrixAndBase(this.state),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".base") || (fn.endsWith(".csv") && /Matrix|Constellation/i.test(fn)) }
    );
    addExp(
      "💾 Hydrate .base Properties (tct_* Frontmatter)",
      "Writes cluster, study_design, sample_n, maverick, and open_gaps (customizable in YAML Property Map) into source notes while preserving Layer 4 audit_status.",
      () => this.plugin.hydrateBaseFrontmatterProperties(this.state)
    );
    addExp(
      "🌐 Standalone Interactive Advisor Brief (.html)",
      "Self-contained zero-CDN single HTML file for advisors or co-authors with interactive slot/track filters, embedded SVG graph, and print stylesheet.",
      () => this.plugin.exportStandaloneAdvisorBrief(this.state),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".html") && /Brief|Constellation/i.test(fn) }
    );
    addExp(
      "📅 Paradigm-Shift Timeline (.svg)",
      "Horizontal cluster swimlanes over publication years with Gap→Finding & Swanson A-B-C arcs and Layer 4 integrity rings.",
      () => this.plugin.exportParadigmTimelineSvg(this.state),
      { shareable: true, matchFile: (_r, fn) => fn.endsWith(".svg") && /Timeline/i.test(fn) }
    );
  }
}

class SnowballModal extends Modal {
  constructor(app, plugin, view, hostDoc = null) {
    super(app);
    this.plugin = plugin;
    this.view = view;
    this.hostDoc = hostDoc;
    this.busy = false;
    this.statusMsg = "";
  }

  onOpen() {
    if (!this.__aaHostEscBound && this.hostDoc && this.containerEl && this.hostDoc.body && this.containerEl.parentNode !== this.hostDoc.body) {
      this.hostDoc.body.appendChild(this.containerEl);
      const onEsc = (ev) => {
        if (ev.key === "Escape") {
          if (ev.defaultPrevented) return;
          const isTop =
            PipelineGuideUI && typeof PipelineGuideUI.isTopmostModalInDoc === "function"
              ? PipelineGuideUI.isTopmostModalInDoc(this.containerEl || this.modalEl)
              : (() => {
                  const all = this.hostDoc && typeof this.hostDoc.querySelectorAll === "function"
                    ? this.hostDoc.querySelectorAll(".modal-container")
                    : null;
                  return !all || !all.length || all[all.length - 1] === this.containerEl;
                })();
          if (!isTop) return;
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
          this.close();
        }
      };
      this.hostDoc.addEventListener("keydown", onEsc, true);
      this._hostEscCleanup = () => {
        this.hostDoc.removeEventListener("keydown", onEsc, true);
        this._hostEscCleanup = null;
      };
    }
    this.modalEl?.addClass("tct-modal");
    this.modalEl?.addClass("tct-snowball-modal");
    this.render();
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();
    const corpus = this.view.state.corpus;
    const seeds = Core.extractSeedWorksForSnowball(corpus);
    const withDoi = seeds.filter((s) => Boolean(s.doi)).length;

    const snowHeadRow = renderTctModalHeader(this, "Citation Snowballing", "Citation Snowballing", {
      subtitle: "OpenAlex forward/backward discovery & PRISMA TARCiS log",
      helpTab: "snowball",
    });
    void snowHeadRow;
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `${seeds.length} seed paper(s) in current constellation · ${withDoi} with DOI. Live OpenAlex lookup sends only bare DOIs after you click Run (zero note prose transmitted).`,
    });

    const actRow = contentEl.createDiv({ cls: "tct-header-group" });
    const runBtn = actRow.createEl("button", {
      type: "button",
      cls: "tct-btn is-primary",
      text: this.busy ? "Snowballing…" : "🔍 Run OpenAlex Snowball",
    });
    runBtn.disabled = this.busy || withDoi === 0;
    runBtn.addEventListener("click", async () => {
      this.busy = true;
      this.statusMsg = "Querying OpenAlex (forward + backward links)…";
      this.render();
      try {
        const res = await this.plugin.runOpenAlexSnowball(corpus, (msg) => {
          this.statusMsg = msg;
          const st = contentEl.querySelector(".tct-snowball-status");
          if (st) st.textContent = msg;
        });
        this.view.state.snowballResult = res;
        this.statusMsg = `Done: ${res.candidates.length} Missing Pillar candidate(s) ranked.`;
      } catch (err) {
        this.statusMsg = `OpenAlex query failed: ${err && err.message ? err.message : String(err)}`;
      } finally {
        this.busy = false;
        this.render();
      }
    });

    const demoBtn = actRow.createEl("button", { type: "button", cls: "tct-btn", text: "✨ Offline Demo Preview" });
    demoBtn.disabled = this.busy;
    demoBtn.addEventListener("click", () => {
      this.view.state.snowballResult = Core.buildDemoSnowballResult(corpus);
      this.statusMsg = "Loaded deterministic offline Missing Pillar preview (0 network requests).";
      this.render();
    });

    const sr = this.view.state.snowballResult;
    if (sr && Array.isArray(sr.candidates) && sr.candidates.length) {
      PipelineGuideUI.createAvionicsRockerSwitch(actRow, {
        label: "Ghost Nodes",
        value: Boolean(this.view.state.showSnowballGhosts),
        tip: "Toggle candidate Missing Pillar ghost nodes on the Constellation canvas",
        onChange: (isOn) => {
          this.view.state.showSnowballGhosts = isOn;
          this.view.drawCanvas();
          this.render();
        },
      });

      const logBtn = actRow.createEl("button", { type: "button", cls: "tct-btn", text: "💾 Save PRISMA TARCiS Log (.md)" });
      logBtn.addEventListener("click", () => this.plugin.savePrismaTarcisLog(sr, corpus?.scopeLabel || "Constellation"));

      const skLogBtn = actRow.createEl("button", { type: "button", cls: "tct-btn tct-share-kit-btn" });
      PipelineGuideUI.bindObsidianShareKitToggle(skLogBtn, this.app, {
        matchItem: (it) => Boolean(it && String(it.fileName || "").startsWith("PRISMA_TARCiS_Snowball_")),
        sourcePluginId: "taxonomy-constellation",
        sourcePluginName: "Taxonomy Constellation",
        stageId: "l3",
        tipIdle: "Save PRISMA 2020 + TARCiS Snowball Log and stage into Colleague Share Kit",
        tipLoaded: "PRISMA TARCiS Log staged in Share Kit — click again to remove",
        buildAssets: async () => {
          const savedPath = await this.plugin.savePrismaTarcisLog(sr, corpus?.scopeLabel || "Constellation");
          return savedPath ? [savedPath] : [];
        },
      });
    }

    if (this.statusMsg) {
      contentEl.createDiv({ cls: "tct-snowball-status setting-item-description", text: this.statusMsg });
    }

    if (sr && Array.isArray(sr.candidates) && sr.candidates.length) {
      const list = contentEl.createDiv({ cls: "tct-snowball-list" });
      for (const c of sr.candidates.slice(0, 15)) {
        const card = list.createDiv({ cls: "tct-snowball-card" });
        const top = card.createDiv({ cls: "tct-quote-meta" });
        top.createSpan({ cls: "aa-lcd-readout tct-snowball-score", text: `Score ${c.pillarScore}` });
        top.createSpan({ cls: "aa-lcd-readout tct-snowball-dir", text: c.direction === "both" ? "⇄ Both" : c.direction === "forward" ? "→ Forward" : "← Backward" });
        top.createSpan({ cls: "aa-lcd-readout tct-snowball-lcd", text: `Cited ${c.citedByCount}×` });
        top.createSpan({ cls: "aa-lcd-readout tct-snowball-lcd", text: `${c.seedLinksCount} seed(s)` });
        card.createEl("strong", { text: c.title });
        const meta = card.createDiv({ cls: "setting-item-description", text: `${c.authors} · ${c.year || "n.d."}${c.doi ? ` · ${c.doi}` : ""}` });
        if (c.oaPdfUrl && /^https?:\/\//i.test(String(c.oaPdfUrl).trim())) {
          const safeOaUrl = String(c.oaPdfUrl).trim();
          const oaBtn = card.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "📄 Open OA Link" });
          oaBtn.addEventListener("click", () => {
            const w = oaBtn.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
            if (w && typeof w.open === "function") w.open(safeOaUrl, "_blank", "noopener,noreferrer");
          });
        }
        void meta;
      }
    }
  }

  onClose() {
    if (typeof this._hostEscCleanup === "function") this._hostEscCleanup();
    this.contentEl.empty();
  }
}

class ConfirmLLMSynthesisModal extends Modal {
  constructor(app, { providerLabel, endpoint, trackLabel, atomCount, charCount, onConfirm }) {
    super(app);
    this.info = { providerLabel, endpoint, trackLabel, atomCount, charCount, onConfirm };
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "Confirm Optional AI Synthesis", "AI Synthesis", {
      subtitle: this.info.trackLabel,
      helpTab: "tracks",
    });
    const box = contentEl.createDiv({ cls: "tct-card" });
    box.createEl("p", {
      text: `You are about to send ${this.info.atomCount} verified verbatim epistemic atoms (~${this.info.charCount.toLocaleString()} chars) to ${this.info.providerLabel} (${this.info.endpoint}).`,
    });
    box.createEl("p", {
      cls: "setting-item-description",
      text: this.info.trackLabel.includes("Epoché")
        ? "Track B Firewall Active: All Research Objectives and [!tnt-objective] text have been stripped prior to transmission. Every returned insight must retain >= 2 cross-paper atom IDs or is dropped."
        : "Track A Active: Active Research Objectives and Slot 6 Methods are included. Every returned matrix cell and scaffold claim is verified against real atom IDs.",
    });
    const btns = contentEl.createDiv({ cls: "tct-header-group" });
    const cancel = btns.createEl("button", { cls: "tct-btn", text: "Cancel" });
    const go = btns.createEl("button", { cls: "tct-btn is-primary", text: "Run Verified Synthesis" });
    cancel.addEventListener("click", () => this.close());
    go.addEventListener("click", () => { this.close(); this.info.onConfirm(); });
  }
}

// ── M4 In-App "? How to Read Your Constellation" 4-Tab Visual Walkthrough ───

class HowToReadConstellationModal extends Modal {
  constructor(app, plugin, onLaunchDemo, initialTab = "nodes") {
    super(app);
    this.plugin = plugin;
    this.onLaunchDemo = onLaunchDemo;
    this.activeTab = initialTab || "nodes";
  }
  open() {
    if (PipelineGuideUI && typeof PipelineGuideUI.openStudioGuideModal === "function") {
      const actions = [];
      if (typeof this.onLaunchDemo === "function") {
        actions.push({
          label: "🧪 Launch 60-Second Demo",
          accent: true,
          closeOnClick: true,
          onClick: () => this.onLaunchDemo(),
        });
      }
      return PipelineGuideUI.openStudioGuideModal(this.app, "taxonomy-constellation", {
        initialTab: this.activeTab,
        actions,
        targetDoc: this.hostDoc,
        sourceEl: this.sourceEl,
      });
    }
    return super.open();
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    renderTctModalHeader(this, "How to Read Your Taxonomy Constellation", "Visual Guide");

    const tabsBar = contentEl.createDiv({ cls: "tct-tabs" });
    const body = contentEl.createDiv();
    const footer = contentEl.createDiv({ cls: "tct-guide-footer" });
    const gotItBtn = footer.createEl("button", { type: "button", cls: "tct-btn is-primary", text: "Got it" });
    gotItBtn.addEventListener("click", () => this.close());
    const tabs = [
      { id: "nodes", label: "Reading Multi-Ring Nodes" },
      { id: "uv", label: "Invisible Lines & UV Blacklight" },
      { id: "tracks", label: "Objective-Guided vs. Epoché" },
      { id: "tags", label: "Tag Tree, Links & Snowballing" },
      { id: "demo", label: "Launch 60-Second Demo" },
    ];

    const renderTab = () => {
      tabsBar.empty();
      for (const t of tabs) {
        const b = tabsBar.createEl("button", {
          type: "button",
          cls: `tct-tab-btn${this.activeTab === t.id ? " is-active" : ""}`,
          text: t.label,
        });
        b.addEventListener("click", () => { this.activeTab = t.id; renderTab(); });
      }
      body.empty();
      const doc = getDoc(body);
      const hostDoc = (this.containerEl && this.containerEl.ownerDocument) || (this.contentEl && this.contentEl.ownerDocument) || doc;
      const isLight = Boolean(
        hostDoc &&
        hostDoc.body &&
        hostDoc.body.classList &&
        typeof hostDoc.body.classList.contains === "function" &&
        hostDoc.body.classList.contains("theme-light")
      );

      if (this.activeTab === "nodes") {
        body.createEl("p", {
          text: "Each paper appears as a Multi-Ring Epistemic Node whose outer arc proportions encode its exact 9-color taxonomy profile—letting you tell a Methods-heavy paper from a Findings-heavy or Critique-heavy paper at a glance.",
        });
        // Crisp pure-DOM theme-aware vector diagram illustrating Multi-Ring Node
        const svgBg = isLight ? "#F8FAFC" : "#111724";
        const svgBorder = isLight ? "#CBD5E1" : "#1E293B";
        const nodeFill = isLight ? "#FFFFFF" : "#182032";
        const nodeStroke = isLight ? "#94A3B8" : "#475569";
        const starFill = isLight ? "#0F172A" : "#F8FAFC";
        const labelTextFill = isLight ? "#334155" : "#CBD5E1";
        const starDotColor = isLight ? "#D97706" : "#FFD400";
        const svg = createSvgNode(doc, "svg", { viewBox: "0 0 560 155", class: "tct-guide-svg" });
        if (svg) {
          svg.appendChild(createSvgNode(doc, "rect", { x: 0.5, y: 0.5, width: 559, height: 154, rx: 8, fill: svgBg, stroke: svgBorder, "stroke-width": 1 }));
          // Sample multi-ring node
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 42, fill: "none", stroke: "#A855F7", "stroke-width": 2, "stroke-dasharray": "4 3" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: nodeFill, stroke: "#5FB236", "stroke-width": 7, "stroke-dasharray": "75 120" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: "none", stroke: "#9956BE", "stroke-width": 7, "stroke-dasharray": "48 150", "stroke-dashoffset": "-78" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: "none", stroke: "#E56EEE", "stroke-width": 7, "stroke-dasharray": "36 160", "stroke-dashoffset": "-129" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 22, fill: nodeFill, stroke: nodeStroke, "stroke-width": 1.2 }));
          const tStar = createSvgNode(doc, "text", { x: 95, y: 83, "text-anchor": "middle", fill: starFill, "font-size": 14, "font-weight": 700 });
          tStar.textContent = "★";
          svg.appendChild(tStar);
          const labels = [
            [185, 36, "#5FB236", "Outer Donut Arcs: True-color 9-slot distribution (Findings, Methods, Gaps...)"],
            [185, 64, starFill, "Inner Circle Size: Scales with total verified epistemic atoms"],
            [185, 92, starDotColor, "★ Center Star: Top-decile Brandes Betweenness Broker bridging clusters"],
            [185, 120, "#A855F7", "Dashed Violet Orbit: Maverick / Outlier paper deviating from consensus"],
          ];
          for (const [lx, ly, col, txt] of labels) {
            svg.appendChild(createSvgNode(doc, "circle", { cx: lx, cy: ly - 4, r: 4.5, fill: col }));
            const tEl = createSvgNode(doc, "text", { x: lx + 12, y: ly, fill: labelTextFill, "font-size": 12 });
            tEl.textContent = txt;
            svg.appendChild(tEl);
          }
          body.appendChild(svg);
        }
        body.createEl("p", {
          cls: "setting-item-description",
          text: "Click any node to inspect all of its verbatim passages, methodological profile, and direct PDF/Note jump links.",
        });
      } else if (this.activeTab === "uv") {
        body.createEl("p", {
          text: "Hold Shift (or click UV Blacklight) to dim ordinary direct citations to 5% opacity so ONLY uncited invisible lines glow across communities:",
        });
        const ul = body.createDiv({ cls: "tct-picker-list" });
        const rows = [
          ["#5FB236", "Emerald Solid — Corroborated Convergence", "Independent papers supporting overlapping constructs across distinct works."],
          ["#F19837", "Crimson-Orange Dashed — Empirical / Cross-Silo Contradiction", "Opposite polarity Slot 4 Findings or Slot 2 Ethics vs. Slot 4/5—click to compare Slot 6 Methods side-by-side."],
          ["#E56EEE", "Magenta to Green Arrow — Gap-to-Finding Closure", "An earlier paper's Slot 7 Knowledge Gap answered (or partially answered) by a newer paper's Slot 4 Finding."],
          ["#FFD400", "Luminous Gold Dashed — Swanson A-B-C Structural Hole", "Two uncited communities linked through a shared pivot mechanism B where zero papers connect A to C."],
        ];
        for (const [hex, heading, desc] of rows) {
          const card = ul.createDiv({ cls: "tct-card" });
          const h = card.createDiv({ cls: "tct-header-group" });
          appendSwatchDot(h, hex);
          h.createEl("strong", { text: heading });
          card.createSpan({ cls: "setting-item-description", text: desc });
        }
      } else if (this.activeTab === "tracks") {
        const cardA = body.createDiv({ cls: "tct-card" });
        cardA.createEl("strong", { text: "🎯 Track A: Objective-Guided Synthesis" });
        cardA.createEl("p", {
          text: "Use when writing a structured literature review or testing lens saturation against your Research Objectives (auto-inherited from Taxonomy Triage or Methodology Packs). Highlights matched papers with an objective corona and builds Evidence Matrices, Saturation Scorecards, and Thematic Review Scaffolds.",
        });
        const cardB = body.createDiv({ cls: "tct-card" });
        cardB.createEl("strong", { text: "🔭 Track B: Epoché / Blind-Spot Discovery" });
        cardB.createEl("p", {
          text: "Use when bracketing your prior assumptions to uncover unasked dissertation gaps, cross-silo ethical tensions, Maverick outliers, and Swanson A-B-C bridges. Strictly strips all Research Objectives before optional LLM passes and unconditionally drops any claim with fewer than 2 surviving cross-paper atom IDs.",
        });
      } else if (this.activeTab === "tags") {
        const list = body.createDiv({ cls: "tct-picker-list" });
        const features = [
          ["#34D399", "🌳 Nested Tag Tree Explorer", "Click 🌳 Tag Tree in the Constellation toolbar to browse hierarchical / and :: tags across Vault frontmatter, #subcode chips, and Zotero Desk items with OR / AND filtering and 1-click canvas focus."],
          ["#FACC15", "🔗 Cross-PDF Manual Annotation Edges (Gold)", "Embed cross-PDF zotero://open-pdf/...&annotation=... deep links inside notes or Zotero annotations to render luminous Gold manual-link arcs with typed relations (Supports, Contrasts, Extends, Method)."],
          ["#38BDF8", "❄️ Citation Snowballing & ⚖️ Toulmin Stance Map", "Click ❄️ Snowball to rank backward/forward Missing Pillar candidates (ghost nodes + PRISMA TARCiS log), or filter canvas arcs by Toulmin stance in the right drawer."],
        ];
        for (const [hex, heading, desc] of features) {
          const card = list.createDiv({ cls: "tct-card" });
          const h = card.createDiv({ cls: "tct-header-group" });
          appendSwatchDot(h, hex);
          h.createEl("strong", { text: heading });
          card.createSpan({ cls: "setting-item-description", text: desc });
        }
      } else {
        body.createEl("p", {
          text: "Load the bundled 8-paper CC-BY 4.0 Human-AI Trust & Decision-Making Starter Pack purely in memory (zero files written to your vault or Zotero library) to experience:",
        });
        const ul = body.createEl("ul");
        ul.createEl("li", { text: "Multi-ring true-color paper nodes + Okafor (2026) dashed Maverick qualitative ethnography halo." });
        ul.createEl("li", { text: "Hold Shift UV Blacklight revealing Lacroux (2022) -> Chen & Patel (2025) Gap Closure and Swanson A-B-C bridges." });
        ul.createEl("li", { text: "Singh & Wu (2021) vs. Kozak & Fel (2024) empirical contradiction with side-by-side Slot 6 Methods inspection." });
        ul.createEl("li", { text: "Serendipity Dice forced collisions and deterministic Reviewer #2 stress testing." });
        ul.createEl("li", { text: "Scholar Easter Egg (Epoché!): Press Alt+Shift+E (or rapid-click ✨ 5×) to unlock 4 collector Atelier Panoramic Mural themes (1890s Cyanotype, Illuminated Parchment, Swiss Bauhaus, Obsidian Synthwave)." });
        const actBtns = body.createDiv({ cls: "tct-header-group" });
        const launch = actBtns.createEl("button", { cls: "tct-btn is-primary", text: "🌌 Launch 60-Second Constellation Demo" });
        launch.addEventListener("click", () => {
          this.close();
          if (typeof this.onLaunchDemo === "function") this.onLaunchDemo();
        });
        const playBtn = actBtns.createEl("button", { cls: "tct-btn", text: "🧪 Open 60-Second Live Playground Note (.md)" });
        playBtn.addEventListener("click", async () => {
          this.close();
          await this.plugin.launchLivePlayground();
        });
        const presBtn = actBtns.createEl("button", { cls: "tct-btn", text: "📚 Browse 5 Discipline Presets" });
        presBtn.addEventListener("click", () => {
          this.close();
          this.plugin.openDisciplinePresetsModal();
        });
      }
    };
    renderTab();
  }
}

class NestedTagTreeModal extends Modal {
  constructor(app, plugin, view = null) {
    super(app);
    this.plugin = plugin;
    this.view = view;
    this.query = "";
    this.mode = "OR";
    this.nestedOnly = false;
    this.typeFilter = "all";
    this.splitPct = 46;
    this.showHelp = false;
    this.selectedIds = new Set();
    this.expandedIds = new Set();
    this.items = [];
    this.tree = [];
    this.maxSubtreeCount = 1;
    this.nestedBranchCount = 0;
    this.totalTagNodes = 0;
  }

  async onOpen() {
    this.modalEl?.addClass("tct-modal");
    this.modalEl?.addClass("tct-tag-tree-modal");
    await this.collectTags();
    // Auto-expand top-level hierarchical branches (up to 15) so tree structure is immediately visible
    let expanded = 0;
    for (const n of this.tree) {
      if (n.hasChildren && expanded < 15) {
        this.expandedIds.add(n.id);
        expanded++;
      }
    }
    this.render();
  }

  onClose() {
    if (typeof this._cleanupSplitDrag === "function") this._cleanupSplitDrag();
    this.contentEl.empty();
  }

  classifyVaultItemType(file, fm, src) {
    const p = String((file && file.path) || "");
    const base = String((file && file.basename) || "");
    if (p.endsWith(".excalidraw.md") || Boolean(fm && fm["excalidraw-plugin"])) return "visual_book";
    if (
      (fm && Object.keys(fm).some((k) => k.startsWith("tpt_"))) ||
      /(?:^|\/)(?:_Triage_Reports|_Synthesis|Synthesis_Matrix|Triage_Report)/i.test(p)
    ) {
      return "triage_synthesis";
    }
    if (
      Boolean(
        src ||
        (fm && (fm.citekey || fm.citation_key || fm.doi || fm.zotero_key || fm.zotero_item_key || fm.itemType)) ||
        /^@[A-Za-z0-9]/.test(base)
      )
    ) {
      return "lit_note";
    }
    return "general_note";
  }

  async collectTags() {
    const itemsByKey = new Map();
    const ensureItem = (key, meta) => {
      if (!itemsByKey.has(key)) {
        itemsByKey.set(key, {
          key,
          title: meta.title || key,
          year: meta.year || "",
          notePath: meta.notePath || "",
          zoteroKey: meta.zoteroKey || "",
          sourceId: meta.sourceId || "",
          itemType: meta.itemType || "general_note",
          tags: new Set(),
        });
      }
      const rec = itemsByKey.get(key);
      if (meta.notePath && !rec.notePath) rec.notePath = meta.notePath;
      if (meta.zoteroKey && !rec.zoteroKey) rec.zoteroKey = meta.zoteroKey;
      if (meta.sourceId && !rec.sourceId) rec.sourceId = meta.sourceId;
      if (meta.itemType && rec.itemType === "general_note") rec.itemType = meta.itemType;
      return rec;
    };

    const activeSources = (this.view && this.view.state && this.view.state.corpus && this.view.state.corpus.sources) || [];
    const sourceByPath = new Map();
    const sourceByZotKey = new Map();
    for (const s of activeSources) {
      if (s?.obsidian?.primaryNotePath) sourceByPath.set(s.obsidian.primaryNotePath, s);
      if (s?.zotero?.parentKey) sourceByZotKey.set(String(s.zotero.parentKey).toUpperCase(), s);
    }

    const mdFiles = this.app.vault.getMarkdownFiles();
    for (const f of mdFiles) {
      const cache = this.app.metadataCache.getFileCache(f) || {};
      const fm = cache.frontmatter || {};
      const rawTags = [];
      if (Array.isArray(fm.tags)) rawTags.push(...fm.tags);
      else if (typeof fm.tags === "string") rawTags.push(...fm.tags.split(/[,\s]+/));
      if (Array.isArray(cache.tags)) {
        for (const t of cache.tags) if (t && t.tag) rawTags.push(t.tag);
      }
      let txt = "";
      try {
        txt = await this.app.vault.cachedRead(f);
      } catch (_) {}
      if (txt && (txt.includes("data-subcode=") || txt.includes("data-tnt-subcode="))) {
        const subRe = /data-(?:tnt-)?subcode=["']([^"']+)["']/g;
        let sm;
        while ((sm = subRe.exec(txt)) !== null) {
          if (sm[1]) rawTags.push(sm[1]);
        }
      }
      const cleanTags = rawTags.map((t) => String(t || "").replace(/^#+/, "").trim()).filter(Boolean);
      if (!cleanTags.length) continue;
      const src = sourceByPath.get(f.path);
      const ym = /\b(1[89]\d{2}|20\d{2})\b/.exec(String(fm.year || fm.date || ""));
      const itemType = this.classifyVaultItemType(f, fm, src);
      const rec = ensureItem(`vault:${f.path}`, {
        title: (src && src.displayAuthorYear) || fm.title || f.basename,
        year: (src && src.year) || (ym ? ym[1] : ""),
        notePath: f.path,
        sourceId: (src && src.sourceId) || "",
        itemType,
      });
      for (const ct of cleanTags) rec.tags.add(ct);
    }

    const zdApi = this.plugin.getZoteroDeskApi && this.plugin.getZoteroDeskApi();
    if (zdApi && typeof zdApi.getItems === "function") {
      try {
        for (const row of zdApi.getItems() || []) {
          if (!row || !Array.isArray(row.tags) || !row.tags.length) continue;
          const zk = String(row.key || "").toUpperCase();
          const src = sourceByZotKey.get(zk);
          const rec = ensureItem(`zotero:${row.libraryScope || "users/0"}:${zk}`, {
            title: (src && src.displayAuthorYear) || row.title || zk,
            year: row.year || "",
            notePath: (src && src.obsidian && src.obsidian.primaryNotePath) || "",
            zoteroKey: zk,
            sourceId: (src && src.sourceId) || "",
            itemType: "lit_note",
          });
          for (const t of row.tags) {
            const clean = String(typeof t === "string" ? t : (t && t.tag) || "").replace(/^#+/, "").trim();
            if (clean) rec.tags.add(clean);
          }
        }
      } catch (_) {}
    }

    this.items = [...itemsByKey.values()].map((r) => ({
      key: r.key,
      title: r.title,
      year: r.year,
      notePath: r.notePath,
      zoteroKey: r.zoteroKey,
      sourceId: r.sourceId,
      itemType: r.itemType || "general_note",
      tags: [...r.tags],
    }));
    this.tree = TagTree.buildNestedTagTree(this.items);
    let maxC = 1;
    let nestedBranches = 0;
    let totalNodes = 0;
    const scanStats = (nodes) => {
      for (const n of nodes || []) {
        totalNodes++;
        if ((n.subtreeCount || 0) > maxC) maxC = n.subtreeCount;
        if (n.hasChildren) {
          nestedBranches++;
          scanStats(n.children);
        }
      }
    };
    scanStats(this.tree);
    this.maxSubtreeCount = maxC;
    this.nestedBranchCount = nestedBranches;
    this.totalTagNodes = totalNodes;
  }

  collectExpandableIds(nodes, out) {
    for (const n of nodes || []) {
      if (n.hasChildren) {
        out.add(n.id);
        this.collectExpandableIds(n.children, out);
      }
    }
  }

  findNodeById(nodes, id) {
    for (const n of nodes || []) {
      if (n.id === id) return n;
      if (n.children && n.children.length) {
        const hit = this.findNodeById(n.children, id);
        if (hit) return hit;
      }
    }
    return null;
  }

  renderVisualHelpSVG(theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0f172a";
    const card = isLight ? "#ffffff" : "#1e293b";
    const bd = isLight ? "#cbd5e1" : "#334155";
    const txt = isLight ? "#0f172a" : "#e2e8f0";
    const muted = isLight ? "#475569" : "#94a3b8";
    const line = isLight ? "#a78bfa" : "#6366f1";
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 124" width="100%" height="124" role="img" aria-label="Nested Tag Tree workflow diagram">`,
      `<rect x="1" y="1" width="638" height="122" rx="10" fill="${bg}" stroke="${bd}" stroke-width="1"/>`,
      // Step 1: Nested Hierarchy Tree
      `<rect x="12" y="12" width="206" height="100" rx="8" fill="${card}" stroke="${bd}"/>`,
      `<text x="24" y="30" fill="#818cf8" font-size="10" font-weight="700" font-family="system-ui,sans-serif">1. HIERARCHICAL TREE (/ OR ::)</text>`,
      `<circle cx="28" cy="48" r="4" fill="#818cf8"/>`,
      `<text x="38" y="52" fill="${txt}" font-size="11" font-weight="600" font-family="ui-monospace,monospace">#theory</text>`,
      `<rect x="172" y="40" width="34" height="15" rx="7" fill="rgba(99,102,241,0.22)"/>`,
      `<text x="189" y="51" text-anchor="middle" fill="#a5b4fc" font-size="9.5" font-weight="700" font-family="system-ui,sans-serif">12</text>`,
      `<path d="M28 54 V95 M28 72 H44 M28 95 H44" fill="none" stroke="${line}" stroke-width="1.4" opacity="0.65"/>`,
      `<circle cx="48" cy="72" r="3.5" fill="#38bdf8"/>`,
      `<text x="58" y="76" fill="${txt}" font-size="10.5" font-family="ui-monospace,monospace">/authenticity</text>`,
      `<text x="189" y="76" text-anchor="middle" fill="${muted}" font-size="9.5" font-family="system-ui,sans-serif">7</text>`,
      `<circle cx="48" cy="95" r="3.5" fill="#34d399"/>`,
      `<text x="58" y="99" fill="${txt}" font-size="10.5" font-family="ui-monospace,monospace">/aura</text>`,
      `<text x="189" y="99" text-anchor="middle" fill="${muted}" font-size="9.5" font-family="system-ui,sans-serif">5</text>`,
      // Arrow 1 -> 2
      `<path d="M222 62 H240 M236 57 L242 62 L236 67" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>`,
      // Step 2: OR vs AND Filter
      `<rect x="246" y="12" width="182" height="100" rx="8" fill="${card}" stroke="${bd}"/>`,
      `<text x="258" y="30" fill="#38bdf8" font-size="10" font-weight="700" font-family="system-ui,sans-serif">2. SUBTREE FILTER (OR / AND)</text>`,
      `<rect x="258" y="42" width="74" height="22" rx="6" fill="rgba(56,189,248,0.18)" stroke="rgba(56,189,248,0.5)"/>`,
      `<text x="295" y="57" text-anchor="middle" fill="#38bdf8" font-size="10" font-weight="700" font-family="system-ui,sans-serif">OR = Union</text>`,
      `<rect x="340" y="42" width="76" height="22" rx="6" fill="rgba(167,139,250,0.18)" stroke="rgba(167,139,250,0.5)"/>`,
      `<text x="378" y="57" text-anchor="middle" fill="#c4b5fd" font-size="10" font-weight="700" font-family="system-ui,sans-serif">AND = Both</text>`,
      `<text x="258" y="82" fill="${muted}" font-size="10" font-family="system-ui,sans-serif">Clicking #theory matches ALL</text>`,
      `<text x="258" y="96" fill="${muted}" font-size="10" font-family="system-ui,sans-serif">child sub-tags automatically.</text>`,
      // Arrow 2 -> 3
      `<path d="M432 62 H450 M446 57 L452 62 L446 67" fill="none" stroke="${line}" stroke-width="1.8" stroke-linecap="round"/>`,
      // Step 3: Action
      `<rect x="456" y="12" width="172" height="100" rx="8" fill="${card}" stroke="${bd}"/>`,
      `<text x="468" y="30" fill="#34d399" font-size="10" font-weight="700" font-family="system-ui,sans-serif">3. OPEN OR MAP TO GRAPH</text>`,
      `<rect x="468" y="42" width="148" height="22" rx="6" fill="rgba(124,58,237,0.28)" stroke="rgba(167,139,250,0.65)"/>`,
      `<text x="542" y="57" text-anchor="middle" fill="#ede9fe" font-size="10" font-weight="700" font-family="system-ui,sans-serif">✨ Map Notes in Graph</text>`,
      `<rect x="468" y="72" width="84" height="22" rx="6" fill="${bg}" stroke="${bd}"/>`,
      `<text x="488" y="87" fill="${txt}" font-size="10" font-family="system-ui,sans-serif">Open</text>`,
      `<rect x="515" y="76" width="30" height="14" rx="3" fill="rgba(245,158,11,0.2)" stroke="rgba(251,191,36,0.6)"/>`,
      `<text x="530" y="86" text-anchor="middle" fill="#fbbf24" font-size="8" font-weight="700" font-family="system-ui,sans-serif">NOTE</text>`,
      `<text x="560" y="87" fill="${muted}" font-size="9.5" font-family="system-ui,sans-serif">or Focus</text>`,
      `</svg>`,
    ].join("");
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();
    renderTctModalHeader(this, "Nested Tag Tree Explorer", "Nested Tag Tree", { guideId: "nested-tag-tree" });

    // Compact plain-language purpose strip
    const intro = contentEl.createDiv({ cls: "tct-tt-intro" });
    intro.createSpan({
      text: `Browse your "/" and "::" tag hierarchy across ${this.items.length} tagged items (${this.totalTagNodes} tags · ${this.nestedBranchCount} nested branch${this.nestedBranchCount === 1 ? "" : "es"}). Filter by tag branch and item type, drag the center divider, or pop notes out in a new window while keeping Constellation in view.`,
    });

    // Interactive Visual Help Drawer (toggled via Purple ? icon)
    if (this.showHelp) {
      const helpCard = contentEl.createDiv({ cls: "tct-tt-help-card" });
      const helpHead = helpCard.createDiv({ cls: "tct-tt-help-head" });
      helpHead.createEl("strong", { text: "How Nested Tag Tree Explorer Works" });
      const hideBtn = helpHead.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "Got it" });
      hideBtn.addEventListener("click", () => {
        this.showHelp = false;
        this.render();
      });
      const svgHost = helpCard.createDiv({ cls: "tct-tt-help-svg" });
      appendSafeTctLogoSvg(svgHost, this.renderVisualHelpSVG(getTctUiTheme()));
      const tips = helpCard.createDiv({ cls: "tct-tt-help-grid" });
      const addTip = (badge, title, body) => {
        const c = tips.createDiv({ cls: "tct-tt-help-item" });
        c.createDiv({ cls: "tct-tt-help-kicker", text: badge });
        c.createDiv({ cls: "tct-tt-help-title", text: title });
        c.createDiv({ cls: "tct-tt-help-body", text: body });
      };
      addTip("TREE STRUCTURE", "Slash & Colon Taxonomies", "Tags like #theory/authenticity or #methods::phenomenology roll up into expandable parent branches with automatic subtree counts across Vault notes, #subcode chips, and Zotero Desk.");
      addTip("INTERSECTION & TYPES", "OR/AND + Item Type Tracks", "Combine tag branches with OR or AND, then isolate Literature Notes, Visual Books, Triage & Synthesis reports, or General Notes on the Item Types track.");
      addTip("DUAL-OPEN & GRAPH", "Tab, Pop-Out Window, or Graph", "Open any note in a tab, pop it into a separate window (⧉) so Constellation stays visible, copy the Markdown tag outline, or map the slice into Constellation.");
    }

    // Track 1: Constellation-style 3px Violet Edge-Accented HIERARCHY & MATCH Track
    const trackWrap = contentEl.createDiv({ cls: "tct-tt-tracks" });
    const hierTrack = trackWrap.createDiv({ cls: "aa-edge-track is-violet tct-tt-toolbar" });
    const hierItems = hierTrack.createDiv({ cls: "aa-edge-track-items" });

    const searchInp = hierItems.createEl("input", {
      type: "search",
      cls: "tct-search-input tct-tt-search",
      attr: { placeholder: "Filter tags (e.g. theory/ or methods::)...", value: this.query },
    });
    searchInp.value = this.query;
    searchInp.addEventListener("input", () => {
      this.query = searchInp.value;
      this.renderSplit(splitHost, typeTrackHost);
    });

    const scopeSeg = hierItems.createDiv({ cls: "tct-segmented tct-tt-seg" });
    const btnAll = scopeSeg.createEl("button", {
      type: "button",
      cls: `tct-seg-btn${!this.nestedOnly ? " is-active" : ""}`,
      text: `All (${this.tree.length})`,
      attr: { "aria-pressed": !this.nestedOnly ? "true" : "false" },
    });
    setObsTip(btnAll, "Show all root tags (both nested hierarchies and flat tags)");
    btnAll.addEventListener("click", () => {
      this.nestedOnly = false;
      this.render();
    });
    const nestedRoots = this.tree.filter((n) => n.hasChildren).length;
    const btnNested = scopeSeg.createEl("button", {
      type: "button",
      cls: `tct-seg-btn${this.nestedOnly ? " is-active" : ""}`,
      text: `Nested (${nestedRoots})`,
      attr: { "aria-pressed": this.nestedOnly ? "true" : "false" },
    });
    setObsTip(btnNested, "Show only hierarchical parent/child branches (/ or ::)");
    btnNested.addEventListener("click", () => {
      this.nestedOnly = true;
      this.render();
    });

    const modeBtn = hierItems.createEl("button", {
      type: "button",
      cls: `tct-btn tct-btn-sm tct-latched-key${this.mode === "AND" ? " is-active" : ""}`,
      text: this.mode === "OR" ? "ANY (OR)" : "ALL (AND)",
      attr: { "aria-pressed": this.mode === "AND" ? "true" : "false" },
    });
    setObsTip(modeBtn, "Toggle ANY (OR: items matching any selected tag branch) vs ALL (AND: items matching every selected tag branch)");
    modeBtn.addEventListener("click", () => {
      this.mode = this.mode === "OR" ? "AND" : "OR";
      this.render();
    });

    if (this.nestedBranchCount > 0) {
      const expBtn = hierItems.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "Expand" });
      setObsTip(expBtn, "Expand all nested tag branches");
      expBtn.addEventListener("click", () => {
        this.collectExpandableIds(this.tree, this.expandedIds);
        this.renderSplit(splitHost, typeTrackHost);
      });
      const colBtn = hierItems.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "Collapse" });
      setObsTip(colBtn, "Collapse all nested tag branches to top-level roots");
      colBtn.addEventListener("click", () => {
        this.expandedIds.clear();
        this.renderSplit(splitHost, typeTrackHost);
      });
    }

    const copyOutlineBtn = hierItems.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm",
      text: "📋 Copy Outline",
    });
    setObsTip(copyOutlineBtn, "Copy the visible hierarchical tag tree with item counts as a Markdown bullet outline");
    copyOutlineBtn.addEventListener("click", async () => {
      const md = this.buildMarkdownOutline();
      const doc = copyOutlineBtn.ownerDocument || this.hostDoc || null;
      const ok =
        PipelineGuideUI && typeof PipelineGuideUI.copyTextInHostWindow === "function"
          ? await PipelineGuideUI.copyTextInHostWindow(copyOutlineBtn, md)
          : await this.plugin.copyTextToClipboard(md, copyOutlineBtn);
      const msg = ok ? "Copied tag hierarchy outline to clipboard." : "Clipboard unavailable in this context.";
      if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
        PipelineGuideUI.showWindowAwareNotice(doc, msg);
      } else {
        new Notice(msg);
      }
    });

    const skOutlineBtn = hierItems.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm tct-share-kit-btn",
    });
    PipelineGuideUI.bindObsidianShareKitToggle(skOutlineBtn, this.app, {
      itemKey: "virtual:Tag_Hierarchy_Outline.md",
      fileName: "Tag_Hierarchy_Outline.md",
      sourcePluginId: "taxonomy-constellation",
      sourcePluginName: "Taxonomy Constellation",
      stageId: "l3",
      tipIdle: "Stage visible Tag Hierarchy Outline (.md) into Colleague Share Kit",
      tipLoaded: "Tag Hierarchy Outline staged in Share Kit — click again to remove",
      buildAssets: () => [
        {
          id: "virtual:Tag_Hierarchy_Outline.md",
          fileName: "Tag_Hierarchy_Outline.md",
          title: "Tag Hierarchy Outline",
          content: this.buildMarkdownOutline(),
          stageId: "l3",
        },
      ],
    });

    if (this.selectedIds.size > 0) {
      const clearBtn = hierItems.createEl("button", {
        type: "button",
        cls: "tct-btn tct-btn-sm",
        text: `Clear (${this.selectedIds.size})`,
      });
      setObsTip(clearBtn, "Clear all active tag selections");
      clearBtn.addEventListener("click", () => {
        this.selectedIds.clear();
        this.render();
      });
    }
    hierTrack.createSpan({ cls: "aa-edge-track-kicker", text: "HIERARCHY & MATCH" });

    // Track 2: Constellation-style 3px Cyan Edge-Accented ITEM TYPES Filter Track
    const typeTrackHost = trackWrap.createDiv();

    // Active Filter Breadcrumb Bar
    if (this.selectedIds.size > 0 || this.typeFilter !== "all") {
      const crumbBar = contentEl.createDiv({ cls: "tct-tt-crumbs" });
      crumbBar.createSpan({ cls: "tct-tt-crumb-label", text: this.mode === "AND" ? "Filtering ALL:" : "Filtering ANY:" });
      for (const id of this.selectedIds) {
        const nd = this.findNodeById(this.tree, id);
        const label = nd ? `#${nd.fullPath}` : `#${id}`;
        const chip = crumbBar.createEl("button", { type: "button", cls: "tct-tt-crumb-chip" });
        chip.createSpan({ text: label });
        chip.createSpan({ cls: "tct-tt-crumb-x", text: "×" });
        setObsTip(chip, `Click to remove ${label} filter`);
        chip.addEventListener("click", () => {
          this.selectedIds.delete(id);
          this.render();
        });
      }
      if (this.typeFilter !== "all") {
        const typeNames = {
          lit_note: "Literature Notes",
          visual_book: "Visual Books",
          triage_synthesis: "Triage & Synthesis",
          general_note: "General Notes",
        };
        const tChip = crumbBar.createEl("button", { type: "button", cls: "tct-tt-crumb-chip is-type-crumb" });
        tChip.createSpan({ text: `Type: ${typeNames[this.typeFilter] || this.typeFilter}` });
        tChip.createSpan({ cls: "tct-tt-crumb-x", text: "×" });
        setObsTip(tChip, "Click to reset Item Type filter to All");
        tChip.addEventListener("click", () => {
          this.typeFilter = "all";
          this.render();
        });
      }
    }

    const splitHost = contentEl.createDiv();
    this.renderSplit(splitHost, typeTrackHost);
  }

  buildMarkdownOutline() {
    const q = this.query.trim();
    let visibleTree = q ? TagTree.filterTagTree(this.tree, q) : this.tree;
    if (this.nestedOnly) visibleTree = visibleTree.filter((n) => n.hasChildren);
    const lines = [`# Tag Hierarchy Outline (${this.items.length} items · ${this.totalTagNodes} tags)`];
    const walk = (nodes, depth) => {
      for (const n of nodes || []) {
        const indent = "  ".repeat(depth);
        const detail = n.hasChildren && n.directCount !== n.subtreeCount
          ? `${n.subtreeCount} total, ${n.directCount} direct`
          : `${n.subtreeCount}`;
        lines.push(`${indent}- \`#${n.fullPath}\` (${detail})`);
        if (n.children && n.children.length) walk(n.children, depth + 1);
      }
    };
    walk(visibleTree, 0);
    return lines.join("\n");
  }

  renderTypeTrack(typeTrackHost, tagMatchedItems) {
    if (!typeTrackHost) return;
    typeTrackHost.empty();
    const counts = {
      all: tagMatchedItems.length,
      lit_note: 0,
      visual_book: 0,
      triage_synthesis: 0,
      general_note: 0,
    };
    for (const it of tagMatchedItems) {
      const k = counts[it.itemType] !== undefined ? it.itemType : "general_note";
      counts[k]++;
    }
    const track = typeTrackHost.createDiv({ cls: "aa-edge-track is-cyan tct-tt-type-track" });
    const itemsWrap = track.createDiv({ cls: "aa-edge-track-items" });
    const defs = [
      { id: "all", label: `All (${counts.all})`, tip: "Show all tagged items matching the active branch filter" },
      { id: "lit_note", label: `Literature Notes (${counts.lit_note})`, tip: "Show academic literature notes & Zotero-linked works" },
      { id: "visual_book", label: `Visual Books (${counts.visual_book})`, tip: "Show Excalidraw Visual Book & panoramic mural canvases" },
      { id: "triage_synthesis", label: `Triage & Synthesis (${counts.triage_synthesis})`, tip: "Show Taxonomy Triage & synthesis matrix notes" },
      { id: "general_note", label: `General Notes (${counts.general_note})`, tip: "Show empirical transcripts, memos, and general vault Markdown notes" },
    ];
    for (const d of defs) {
      const isSelectedType = this.typeFilter === d.id;
      const b = itemsWrap.createEl("button", {
        type: "button",
        cls: `tct-btn tct-btn-sm tct-tt-type-filter-btn is-tf-${d.id}${isSelectedType ? " is-active" : ""}`,
        text: d.label,
        attr: { "aria-pressed": isSelectedType ? "true" : "false" },
      });
      setObsTip(b, d.tip);
      b.addEventListener("click", () => {
        this.typeFilter = this.typeFilter === d.id && d.id !== "all" ? "all" : d.id;
        this.render();
      });
    }
    track.createSpan({ cls: "aa-edge-track-kicker", text: "ITEM TYPES" });
  }

  renderSplit(host, typeTrackHost = null) {
    host.empty();
    const split = host.createDiv({ cls: "tct-tt-split" });
    const applySplitCols = () => {
      const pct = Math.max(28, Math.min(70, Number(this.splitPct) || 46));
      split.style.setProperty("--tct-tt-left-fr", `${pct}fr`);
      split.style.setProperty("--tct-tt-right-fr", `${100 - pct}fr`);
    };
    applySplitCols();

    const leftPane = split.createDiv({ cls: "tct-tt-pane tct-tt-tree-pane" });
    const resizer = split.createDiv({
      cls: "tct-tt-resizer",
      attr: { role: "separator", "aria-orientation": "vertical", "aria-label": "Drag to resize Tag Hierarchy and Matching Items panes" },
    });
    setObsTip(resizer, "Drag left or right to resize panes (double-click to reset)");
    resizer.addEventListener("dblclick", () => {
      this.splitPct = 46;
      applySplitCols();
    });
    resizer.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      const doc = resizer.ownerDocument || document;
      const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
      const rect = split.getBoundingClientRect();
      if (!rect || rect.width < 200) return;
      if (typeof this._cleanupSplitDrag === "function") this._cleanupSplitDrag();
      resizer.classList.add("is-dragging");
      const onMove = (me) => {
        const rel = ((me.clientX - rect.left) / rect.width) * 100;
        this.splitPct = Math.max(28, Math.min(70, Math.round(rel)));
        applySplitCols();
      };
      const stopDrag = () => {
        resizer.classList.remove("is-dragging");
        doc.removeEventListener("mousemove", onMove);
        doc.removeEventListener("mouseup", stopDrag);
        doc.removeEventListener("pointerup", stopDrag);
        doc.removeEventListener("pointercancel", stopDrag);
        if (win) win.removeEventListener("blur", stopDrag);
        this._cleanupSplitDrag = null;
      };
      this._cleanupSplitDrag = stopDrag;
      doc.addEventListener("mousemove", onMove);
      doc.addEventListener("mouseup", stopDrag);
      doc.addEventListener("pointerup", stopDrag);
      doc.addEventListener("pointercancel", stopDrag);
      if (win) win.addEventListener("blur", stopDrag);
    });
    const rightPane = split.createDiv({ cls: "tct-tt-pane tct-tt-results-pane" });

    const leftHead = leftPane.createDiv({ cls: "tct-tt-pane-head" });
    leftHead.createEl("strong", { text: "Tag Hierarchy" });
    leftHead.createSpan({ cls: "tct-tt-pane-meta", text: "Click arrow to expand · row to filter" });

    const q = this.query.trim();
    let visibleTree = q ? TagTree.filterTagTree(this.tree, q) : this.tree;
    if (this.nestedOnly) {
      visibleTree = visibleTree.filter((n) => n.hasChildren);
    }

    if (!visibleTree.length) {
      const emptyBox = leftPane.createDiv({ cls: "tct-tt-empty" });
      emptyBox.createDiv({
        text: this.nestedOnly
          ? "No nested tags using '/' or '::' were found yet."
          : "No tags matched your filter.",
      });
      if (this.nestedOnly && this.tree.length > 0) {
        const showAllBtn = emptyBox.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "Show All Flat Tags" });
        showAllBtn.addEventListener("click", () => {
          this.nestedOnly = false;
          this.render();
        });
      }
    } else {
      const treeRoot = leftPane.createDiv({ cls: "tct-tt-tree" });
      const depthColors = ["#818cf8", "#38bdf8", "#34d399", "#fbbf24", "#f472b6"];

      const renderBranch = (container, nodes, depth) => {
        for (const n of nodes) {
          const branch = container.createDiv({ cls: `tct-tt-branch${depth > 0 ? " is-child-branch" : ""}` });
          const isSel = this.selectedIds.has(n.id);
          const hasKids = Boolean(n.hasChildren && Array.isArray(n.children) && n.children.length > 0);
          const isExpanded = hasKids && (Boolean(n._autoExpand) || this.expandedIds.has(n.id));
          const row = branch.createDiv({
            cls: `tct-tt-node-row${isSel ? " is-selected" : ""}${hasKids ? " has-children" : ""}`,
            attr: {
              tabindex: "0",
              role: "treeitem",
              "aria-selected": isSel ? "true" : "false",
              ...(hasKids ? { "aria-expanded": isExpanded ? "true" : "false" } : {}),
            },
          });

          // Subtle proportional density fill bar behind the row
          const pct = Math.max(4, Math.min(100, Math.round(((n.subtreeCount || 0) / Math.max(1, this.maxSubtreeCount)) * 100)));
          const bar = row.createDiv({ cls: "tct-tt-density-bar" });
          bar.style.width = `${pct}%`;

          const leftSide = row.createDiv({ cls: "tct-tt-node-left" });
          if (depth > 0) {
            leftSide.createSpan({ cls: "tct-tt-branch-elbow", attr: { "aria-hidden": "true" } });
          }
          if (hasKids) {
            const twirl = leftSide.createEl("button", {
              type: "button",
              cls: "tct-tt-twirl",
              text: isExpanded ? "▾" : "▸",
            });
            twirl.setAttribute("aria-label", isExpanded ? `Collapse ${n.label}` : `Expand ${n.label}`);
            twirl.addEventListener("click", (ev) => {
              ev.stopPropagation();
              if (this.expandedIds.has(n.id)) this.expandedIds.delete(n.id);
              else this.expandedIds.add(n.id);
              this.renderSplit(host, typeTrackHost);
            });
          } else {
            leftSide.createSpan({ cls: "tct-tt-twirl-spacer" });
          }

          const dot = leftSide.createSpan({ cls: "tct-tt-depth-dot" });
          dot.style.backgroundColor = depthColors[Math.min(depth, depthColors.length - 1)];

          const prefix = depth === 0 ? "#" : "/";
          leftSide.createSpan({ cls: "tct-tt-node-label", text: `${prefix}${n.label}` });
          const countTip = hasKids
            ? `#${n.fullPath} — ${n.directCount} direct · ${n.subtreeCount} total across ${n.children.length} child branch${n.children.length === 1 ? "" : "es"}`
            : `#${n.fullPath} — ${n.subtreeCount} item${n.subtreeCount === 1 ? "" : "s"}`;
          setObsTip(row, countTip);

          const countWrap = row.createDiv({ cls: "tct-tt-count-wrap" });
          if (hasKids && n.directCount > 0 && n.directCount !== n.subtreeCount) {
            countWrap.createSpan({ cls: "tct-tt-direct-badge", text: `${n.directCount}/` });
          }
          countWrap.createSpan({ cls: "tct-pill tct-tt-count-pill", text: String(n.subtreeCount || 0) });

          row.addEventListener("click", () => {
            if (this.selectedIds.has(n.id)) this.selectedIds.delete(n.id);
            else this.selectedIds.add(n.id);
            this.render();
          });
          row.addEventListener("keydown", (ev) => {
            const rows = Array.from(treeRoot.querySelectorAll(".tct-tt-node-row"));
            const idx = rows.indexOf(row);
            if (ev.key === "ArrowDown" && idx >= 0 && idx < rows.length - 1) {
              ev.preventDefault();
              rows[idx + 1].focus();
            } else if (ev.key === "ArrowUp" && idx > 0) {
              ev.preventDefault();
              rows[idx - 1].focus();
            } else if (ev.key === "ArrowRight" && hasKids && !isExpanded) {
              ev.preventDefault();
              this.expandedIds.add(n.id);
              this.renderSplit(host, typeTrackHost);
            } else if (ev.key === "ArrowLeft" && hasKids && isExpanded) {
              ev.preventDefault();
              this.expandedIds.delete(n.id);
              this.renderSplit(host, typeTrackHost);
            } else if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              if (this.selectedIds.has(n.id)) this.selectedIds.delete(n.id);
              else this.selectedIds.add(n.id);
              this.render();
            }
          });

          if (hasKids && isExpanded) {
            const kidsEl = branch.createDiv({ cls: "tct-tt-children" });
            renderBranch(kidsEl, n.children, depth + 1);
          }
        }
      };

      renderBranch(treeRoot, visibleTree, 0);
    }

    const selArr = [...this.selectedIds];
    const matchedKeyArr = selArr.length
      ? TagTree.collectMatchingItemKeys(this.tree, selArr, { mode: this.mode })
      : null;
    const matchedKeys = matchedKeyArr ? new Set(matchedKeyArr) : new Set(this.items.map((it) => it.key));
    const tagMatchedItems = this.items.filter((it) => matchedKeys.has(it.key));
    this.renderTypeTrack(typeTrackHost, tagMatchedItems);
    const matchedItems = this.typeFilter === "all"
      ? tagMatchedItems
      : tagMatchedItems.filter((it) => (it.itemType || "general_note") === this.typeFilter);

    const headRow = rightPane.createDiv({ cls: "tct-tt-pane-head" });
    headRow.createEl("strong", { text: `Matching Items (${matchedItems.length})` });
    const noteFiles = matchedItems
      .map((it) => (it.notePath ? this.app.vault.getAbstractFileByPath(it.notePath) : null))
      .filter((f) => f instanceof TFile);
    if (this.view && (selArr.length > 0 || this.typeFilter !== "all") && noteFiles.length > 0) {
      const mapBtn = headRow.createEl("button", {
        type: "button",
        cls: "tct-btn tct-btn-sm is-primary",
        text: `✨ Map ${noteFiles.length} in Graph`,
      });
      setObsTip(mapBtn, "Harvest these tag-matched vault notes directly into Taxonomy Constellation");
      mapBtn.addEventListener("click", async () => {
        const selLabels = selArr.map((id) => {
          const nd = this.findNodeById(this.tree, id);
          return "#" + (nd ? nd.fullPath : id);
        });
        const label = selLabels.length
          ? `Tag Filter (${selLabels.join(this.mode === "AND" ? " + " : " | ")})`
          : `Item Type (${this.typeFilter})`;
        this.close();
        await this.plugin.harvestFilesIntoView(noteFiles, label, this.view);
      });
    }

    if (!matchedItems.length) {
      const emptyRes = rightPane.createDiv({ cls: "tct-tt-empty" });
      emptyRes.createDiv({
        text: this.mode === "AND" && selArr.length > 1
          ? "No single item contains ALL selected tag branches. Try switching to ANY (OR)."
          : "No items match the current tag and item-type selection.",
      });
      return;
    }

    const typeBadgeSpec = {
      lit_note: { label: "LIT NOTE", cls: "is-lit" },
      visual_book: { label: "VISUAL BOOK", cls: "is-visual" },
      triage_synthesis: { label: "TRIAGE", cls: "is-triage" },
      general_note: { label: "NOTE", cls: "is-general" },
    };

    const listEl = rightPane.createDiv({ cls: "tct-tt-results-list" });
    for (const it of matchedItems.slice(0, 60)) {
      const tKey = typeBadgeSpec[it.itemType] ? it.itemType : "general_note";
      const tSpec = typeBadgeSpec[tKey];
      const card = listEl.createDiv({ cls: `tct-card tct-tt-item-card is-type-${tKey}` });
      const topLine = card.createDiv({ cls: "tct-tt-item-top" });
      topLine.createEl("strong", { cls: "tct-tt-item-title", text: it.title });
      const metaRight = topLine.createDiv({ cls: "tct-tt-item-meta-right" });
      metaRight.createSpan({ cls: `tct-tt-kind-badge ${tSpec.cls}`, text: tSpec.label });
      if (it.year) metaRight.createSpan({ cls: "tct-tt-year-pill", text: String(it.year) });

      const tagRow = card.createDiv({ cls: "tct-tt-item-tags" });
      for (const t of it.tags.slice(0, 6)) {
        const parsed = TagTree.parseTagPath(t);
        const tid = (parsed.normalized || t).toLowerCase();
        const tChip = tagRow.createEl("button", {
          type: "button",
          cls: `tct-tt-item-tag${this.selectedIds.has(tid) ? " is-selected" : ""}`,
          text: `#${t}`,
        });
        setObsTip(tChip, `Click to filter tree by #${t}`);
        tChip.addEventListener("click", () => {
          if (this.selectedIds.has(tid)) this.selectedIds.delete(tid);
          else this.selectedIds.add(tid);
          this.render();
        });
      }
      if (it.tags.length > 6) {
        tagRow.createSpan({ cls: "tct-tt-more-tags", text: `+${it.tags.length - 6}` });
      }

      const acts = card.createDiv({ cls: "tct-card-actions tct-tt-card-acts" });
      if (this.view && it.sourceId) {
        const focBtn = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm is-stage-outline", text: "Focus Node" });
        setObsTip(focBtn, "Center and highlight this paper inside the active Constellation graph");
        focBtn.addEventListener("click", () => {
          this.close();
          this.view.focusSource(it.sourceId);
        });
      }
      if (it.notePath) {
        const openPair = acts.createDiv({ cls: "tct-tt-dual-open" });
        const openBtn = openPair.createEl("button", {
          type: "button",
          cls: "tct-btn tct-btn-sm tct-tt-open-btn",
          attr: { "aria-label": `Open note ${it.title || it.notePath} in a new tab` },
        });
        openBtn.createSpan({ cls: "tct-tt-type-pill is-note", text: "NOTE" });
        openBtn.createSpan({ text: " Open" });
        setObsTip(openBtn, `Open Markdown note in a new tab: ${it.notePath}`);
        openBtn.addEventListener("click", async () => {
          this.close();
          await this.plugin.openVaultPath(it.notePath);
        });

        const popBtn = openPair.createEl("button", {
          type: "button",
          cls: "tct-btn tct-btn-sm tct-tt-popout-btn",
          attr: { "aria-label": `Open ${it.notePath} in a new pop-out window` },
        });
        if (typeof setIcon === "function") setIcon(popBtn, "external-link");
        else popBtn.textContent = "⧉";
        setObsTip(popBtn, `Open in a new pop-out window (keeps Tag Tree & Constellation in view): ${it.notePath}`);
        popBtn.addEventListener("click", async (ev) => {
          ev.stopPropagation();
          await this.plugin.openVaultPath(it.notePath, { newWindow: true });
        });
      } else if (it.zoteroKey) {
        const zotBtn = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm tct-tt-open-btn" });
        zotBtn.createSpan({ cls: "tct-tt-type-pill is-zot", text: "ZOT" });
        zotBtn.createSpan({ text: "Open" });
        setObsTip(zotBtn, `Reveal Zotero item ${it.zoteroKey} in Zotero Desk`);
        zotBtn.addEventListener("click", () => {
          this.close();
          const zd = this.app.plugins?.plugins?.["taxonomy-zotero-sync"];
          if (zd && typeof zd.openCommandCenter === "function") zd.openCommandCenter("sync");
        });
      }
    }
    if (matchedItems.length > 60) {
      listEl.createDiv({
        cls: "setting-item-description tct-tt-trunc-note",
        text: `Showing first 60 of ${matchedItems.length} matching items — select deeper tag branches to narrow further.`,
      });
    }
  }
}

// ── Interactive Frosted-Glass ConstellationView (Obsidian ItemView) ─────────

class ConstellationView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.app = this.app || (plugin && plugin.app);
    this.state = {
      corpus: null,
      offlineGraph: null,
      trackA: null,
      trackB: null,
      activeProfiles: [],
      layout: null,
      mode: "unified", // "objective" | "epoche" | "unified"
      uvPinned: false,
      shiftHeld: false,
      slotFilter: "",
      selectedSlots: null, // null = All On, Set (size 0 = Blank Canvas / All Off, size > 0 = subset)
      selectedClusters: null, // null = All On, Set (size 0 = Blank Canvas / All Off, size > 0 = subset)
      clustersExpanded: false,
      yearMax: null,
      yearBounds: [2000, 2026],
      searchQuery: "",
      selectedEdgeId: null,
      selectedSourceId: null,
      lastDetailKind: null,
      drawerMode: "overview", // "overview" | "edge" | "node" | "serendipity" | "reviewer2" | "drift"
      serendipityRoll: null,
      serendipityVisited: [],
      serendipitySeed: 1,
      reviewer2Ai: null,
      zoom: 1,
      panX: 0,
      panY: 0,
      dragNodeId: null,
      isPanning: false,
      dragStart: null,
      healthClickCount: 0,
      healthClickTimer: null,
    };
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._onBlur = null;
    this._boundUvWin = null;
    this._drawRafId = 0;
    this._drawRafWin = null;
    this._drawRafIsTimeout = false;
    this._hoverRafId = 0;
    this._hoverRafWin = null;
    this._hoverRafIsTimeout = false;
    this._milestoneSvgTimer = null;
    this._resizeObserver = null;
  }

  getViewType() { return VIEW_TYPE_CONSTELLATION; }
  getDisplayText() { return "Taxonomy Constellation"; }
  getIcon() { return "sparkles"; }

  async onOpen() {
    this.buildShell();
    this.bindKeyboardUV();
    const regEv = typeof this.registerEvent === "function"
      ? this.registerEvent.bind(this)
      : (this.plugin && typeof this.plugin.registerEvent === "function" ? this.plugin.registerEvent.bind(this.plugin) : null);
    if (regEv && this.app && this.app.workspace && typeof this.app.workspace.on === "function") {
      regEv(
        this.app.workspace.on("css-change", () => {
          const theme = getTctUiTheme(this.contentEl && this.contentEl.ownerDocument);
          const lh = this.contentEl && typeof this.contentEl.querySelector === "function" ? this.contentEl.querySelector(".tct-logo-graphic") : null;
          if (lh) {
            lh.empty();
            appendSafeTctLogoSvg(lh, renderConstellationLogoBentoSVG(theme));
          }
          const ab = this.contentEl && typeof this.contentEl.querySelector === "function" ? this.contentEl.querySelector(".tct-atlas-bento") : null;
          if (ab && typeof Core.renderConstellationBentoBannerSVG === "function") {
            ab.empty();
            appendSafeTctLogoSvg(ab, Core.renderConstellationBentoBannerSVG({ theme }));
          }
          if (typeof this.drawCanvas === "function") this.drawCanvas();
        })
      );
      regEv(this.app.workspace.on("window-open", () => this.rebindHostWindowObservers()));
      regEv(this.app.workspace.on("layout-change", () => this.rebindHostWindowObservers()));
    }
    const tpt = this.app?.plugins?.plugins?.["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.onCommandCenterChange === "function") {
      this._unsubCommandCenter = tpt.onCommandCenterChange(() => {
        this.state.activeProfiles = this.plugin.resolveActiveProfiles();
        if (this.state.corpus) {
          this.state.corpus.taxonomy = this.plugin.resolveActiveTaxonomy();
          this.renderAll();
        }
      });
    }
    if (!this.state.corpus) {
      let autoLoadedVault = false;
      if (this.app && this.app.metadataCache && typeof this.plugin.findCodedVaultMarkdownFiles === "function") {
        try {
          const codedFiles = await this.plugin.findCodedVaultMarkdownFiles();
          if (codedFiles.length > 0) {
            await this.plugin.harvestFilesIntoView(codedFiles, "Vault Corpus", this, { notice: false, silentIfEmpty: true });
            autoLoadedVault = Boolean(this.state.corpus && Array.isArray(this.state.corpus.sources) && this.state.corpus.sources.length > 0);
          }
        } catch (_) {
          autoLoadedVault = false;
        }
      }
      if (!autoLoadedVault) {
        // Load 60-second in-memory demo automatically on virgin open so first-time users see an active constellation immediately
        this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: false });
      }
    } else {
      this.renderAll();
    }
  }

  async onClose() {
    if (typeof this._unsubCommandCenter === "function") {
      this._unsubCommandCenter();
      this._unsubCommandCenter = null;
    }
    this.unbindKeyboardUV();
    this.cancelScheduledDrawCanvas();
    this.cancelHoverRaf();
    if (this._resizeObserver) {
      try { this._resizeObserver.disconnect(); } catch (_) {}
      this._resizeObserver = null;
    }
    if (this._timelineTimer) {
      clearInterval(this._timelineTimer);
      this._timelineTimer = null;
    }
    if (this.state && this.state.healthClickTimer) {
      clearTimeout(this.state.healthClickTimer);
      this.state.healthClickTimer = null;
    }
    if (this._milestoneSvgTimer) {
      clearTimeout(this._milestoneSvgTimer);
      this._milestoneSvgTimer = null;
    }
    if (typeof this._unbindBodyResizer === "function") {
      this._unbindBodyResizer();
      this._unbindBodyResizer = null;
    }
  }

  isUvActive() {
    return Boolean(this.state.uvPinned || this.state.shiftHeld);
  }

  unbindKeyboardUV() {
    const win = this._boundUvWin;
    if (win && typeof win.removeEventListener === "function") {
      if (this._onKeyDown) win.removeEventListener("keydown", this._onKeyDown);
      if (this._onKeyUp) win.removeEventListener("keyup", this._onKeyUp);
      if (this._onBlur) win.removeEventListener("blur", this._onBlur);
    }
    this._boundUvWin = null;
    this._onKeyDown = null;
    this._onKeyUp = null;
    this._onBlur = null;
  }

  bindKeyboardUV() {
    const win = this.containerEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win || typeof win.addEventListener !== "function") return;
    if (this._boundUvWin === win && this._onKeyDown) return;
    this.unbindKeyboardUV();
    this._onKeyDown = (ev) => {
      if (ev.key === "Shift" && !this.state.shiftHeld) {
        this.state.shiftHeld = true;
        this.updateUvUi();
        this.drawCanvas();
      }
    };
    this._onKeyUp = (ev) => {
      if (ev.key === "Shift" && this.state.shiftHeld) {
        this.state.shiftHeld = false;
        this.updateUvUi();
        this.drawCanvas();
      }
    };
    this._onBlur = () => {
      if (this.state.shiftHeld) {
        this.state.shiftHeld = false;
        this.updateUvUi();
        this.drawCanvas();
      }
    };
    win.addEventListener("keydown", this._onKeyDown);
    win.addEventListener("keyup", this._onKeyUp);
    win.addEventListener("blur", this._onBlur);
    this._boundUvWin = win;
  }

  bindStageResizeObserver() {
    if (this._resizeObserver) {
      try { this._resizeObserver.disconnect(); } catch (_) {}
      this._resizeObserver = null;
    }
    if (!this.stageEl) return;
    const hostWin = this.stageEl.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    const RO =
      (hostWin && typeof hostWin.ResizeObserver === "function" ? hostWin.ResizeObserver : null) ||
      (typeof ResizeObserver === "function" ? ResizeObserver : null);
    if (RO) {
      this._resizeObserver = new RO(() => this.drawCanvas());
      this._resizeObserver.observe(this.stageEl);
    }
  }

  rebindHostWindowObservers() {
    const curWin = this.containerEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    if (!curWin || curWin === this._boundUvWin) return;
    this.bindKeyboardUV();
    this.bindStageResizeObserver();
    this.scheduleDrawCanvas();
  }

  resolveActivePathChipSpec() {
    const sc = this.state && this.state.scope;
    if (sc && typeof sc === "object") {
      if (sc.folderPath && typeof sc.folderPath === "string") {
        const cleanF = normalizePath(sc.folderPath);
        return { path: cleanF, label: cleanF + "/", icon: "folder" };
      }
      if (sc.filePath && typeof sc.filePath === "string") {
        const cleanP = normalizePath(sc.filePath);
        return { path: cleanP, label: cleanP, icon: "file-text" };
      }
      if (Array.isArray(sc.paths) && sc.paths.length === 1 && typeof sc.paths[0] === "string") {
        const cleanS = normalizePath(sc.paths[0]);
        return { path: cleanS, label: cleanS, icon: cleanS.endsWith(".md") ? "file-text" : "folder" };
      }
    }
    const outFolder = normalizePath((this.plugin && this.plugin.settings && this.plugin.settings.outputFolder) || "_Constellation_Exports");
    return { path: outFolder, label: outFolder + "/", icon: "folder" };
  }

  buildShell() {
    const root = this.contentEl;
    root.empty();
    root.addClass("tct-view-root");
    if (PipelineGuideUI && typeof PipelineGuideUI.recordWorkspaceNavState === "function") {
      PipelineGuideUI.recordWorkspaceNavState(this, this.state.mode || "objective");
    }

    // 0. Unified Header (76x46 Bento + L3 SYNTHESIS micro-pill under Bento + ALL-CAPS Violet Title + [<-][->] [Path Chip] beneath title)
    const brandBar = root.createDiv({ cls: "tct-brand-bar" });
    const uhead = PipelineGuideUI.renderUnifiedHeader(brandBar, this.app, {
      variant: "workspace",
      extraClass: "tct-brand-top",
      logoClass: "tct-logo-graphic",
      titleClass: "tct-brand-title",
      rightClass: "tct-brand-right",
      dockClass: "tct-suite-dock",
      tone: "constellation",
      stageId: "l3",
      selfTarget: "taxonomy-constellation",
      bentoSvg: renderConstellationLogoBentoSVG(getTctUiTheme()),
      title: "Taxonomy Constellation",
      pathChip: this.resolveActivePathChipSpec(),
      navView: this,
      navOpts: {
        getCurrentState: () => this.state.mode || "objective",
        onRestoreState: (m) => this.setMode(m),
      },
    });
    this._navBackBtn = uhead.backBtn;
    this._navFwdBtn = uhead.fwdBtn;
    this._pathChipEl = uhead.pathChipEl || null;
    const brandRight = uhead.rightEl;
    this.brandPill = brandRight.createSpan({ cls: "tct-brand-pill", text: "Loading corpus…" });
    if (PipelineGuideUI && typeof PipelineGuideUI.appendBetaBadge === "function") {
      PipelineGuideUI.appendBetaBadge(brandRight, this.app, {
        sourcePluginId: "taxonomy-constellation",
        sourcePluginName: "Taxonomy Constellation",
      });
    }
    if (PipelineGuideUI && typeof PipelineGuideUI.appendSuiteDoctorButton === "function") {
      PipelineGuideUI.appendSuiteDoctorButton(brandRight, this.app, {
        compact: true,
        sourcePluginId: "taxonomy-constellation",
        sourcePluginName: "Taxonomy Constellation",
      });
    }
    const quickGuideBtn = brandRight.createEl("button", { type: "button", cls: "aa-guide-icon-btn is-compact" });
    quickGuideBtn.setAttribute("aria-label", "How to Read Your Constellation & 60-Second Interactive Demo");
    if (PipelineGuideUI && typeof PipelineGuideUI.mountGuideQuestionIcon === "function") {
      PipelineGuideUI.mountGuideQuestionIcon(quickGuideBtn, 13);
    } else {
      quickGuideBtn.textContent = "?";
    }
    setObsTip(quickGuideBtn, "How to Read Your Constellation & 60-Second Interactive Demo");
    quickGuideBtn.addEventListener("click", () => {
      openTctModal(new HowToReadConstellationModal(this.app, this.plugin, () => {
        this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      }), quickGuideBtn);
    });
    appendTctAporiaAtelierMark(brandRight, "Taxonomy Constellation", { iconOnly: true });

    const moreBtn = brandRight.createEl("button", { type: "button", cls: "tct-header-more-btn aa-ws-nav-btn" });
    moreBtn.setAttribute("aria-label", "More options");
    if (typeof setIcon === "function") setIcon(moreBtn, "more-vertical"); else moreBtn.textContent = "⋮";
    setObsTip(moreBtn, "More options (view & pane actions)");
    moreBtn.addEventListener("click", (ev) => {
      const extraItems = [
        {
          title: "Toggle Constellation Atlas Overview Banner",
          icon: "info",
          onClick: () => {
            if (this.atlasBannerEl) this.atlasBannerEl.classList.toggle("is-collapsed");
          },
        },
        {
          title: "Open Nested Tag Tree Explorer",
          icon: "git-branch",
          onClick: () => openTctModal(new NestedTagTreeModal(this.app, this.plugin, this), moreBtn),
        },
      ];
      if (PipelineGuideUI && typeof PipelineGuideUI.openWorkspaceMoreMenu === "function") {
        PipelineGuideUI.openWorkspaceMoreMenu(this.app, this, ev, {
          Menu: typeof Menu === "function" ? Menu : undefined,
          anchorEl: moreBtn,
          sourcePluginId: "taxonomy-constellation",
          sourcePluginName: "Taxonomy Constellation",
          items: extraItems,
        });
        return;
      }
      if (typeof Menu !== "function") return;
      const menu = new Menu();
      if (typeof menu.addItem === "function") {
        for (const xi of extraItems) {
          menu.addItem((it) => it.setTitle(xi.title).setIcon(xi.icon).onClick(xi.onClick));
        }
      }
      if (typeof this.onPaneMenu === "function") this.onPaneMenu(menu, "more-options");
      if (PipelineGuideUI && typeof PipelineGuideUI.showTrackedWorkspaceMenu === "function") {
        PipelineGuideUI.showTrackedWorkspaceMenu(this.app, menu, moreBtn, ev, { useEventPosition: true });
      } else {
        menu.showAtMouseEvent(ev);
      }
    });

    // Row 1: Consolidated Single-Flow Primary Toolbar
    const actionBar = brandBar.createDiv({ cls: "tct-header" });

    this.scopeBtn = actionBar.createEl("button", { cls: "tct-btn tct-scope-btn", text: "📂 Scope" });
    setObsTip(this.scopeBtn, "Choose corpus scope (Folder, Multi-Select, Triage Report, Zotero Collection, Whole Vault, or Demo)");
    this.scopeBtn.addEventListener("click", () => {
      openTctModal(new ScopePickerModal(this.app, this.plugin, (choice) => this.plugin.loadScopeIntoView(choice, this)), this.scopeBtn);
    });

    this.demoQuickBtn = actionBar.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm tct-demo-quick-btn", text: "🧪 Demo" });
    setObsTip(this.demoQuickBtn, "Load 60-second in-memory 8-paper Starter Demo (zero files written to vault)");
    this.demoQuickBtn.addEventListener("click", () => {
      this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
    });

    this.matrixQuickBtn = actionBar.createEl("button", { type: "button", cls: "tct-btn tct-matrix-btn", text: "⊞ Matrix" });
    setObsTip(this.matrixQuickBtn, "Open companion Synthesis Matrix (.base) 5-lens corpus table");
    this.matrixQuickBtn.addEventListener("click", () => {
      this.plugin.openOrCreateSynthesisMatrixBase();
    });

    const seg = actionBar.createDiv({ cls: "tct-segmented" });
    this.btnObj = seg.createEl("button", { cls: "tct-seg-btn", text: "🎯 Objective" });
    setObsTip(this.btnObj, "Track A: Align corpus against active Research Objectives & Analytical Lenses");
    this.btnEpo = seg.createEl("button", { cls: "tct-seg-btn", text: "🔭 Epoché" });
    setObsTip(this.btnEpo, "Track B: Bracket all objectives to surface blind spots, uncited contradictions, and Swanson A-B-C bridges");
    this.btnUni = seg.createEl("button", { cls: "tct-seg-btn is-active", text: "🌌 Unified" });
    setObsTip(this.btnUni, "Unified view showing both Track A objectives and Track B blind spots simultaneously");

    this.btnObj.addEventListener("click", () => this.setMode("objective"));
    this.btnEpo.addEventListener("click", () => this.setMode("epoche"));
    this.btnUni.addEventListener("click", () => this.setMode("unified"));

    this.uvBtn = actionBar.createEl("button", {
      type: "button",
      cls: "tct-btn tct-uv-rocker",
      attr: { "aria-pressed": "false" },
    });
    this.uvBtn.createSpan({ cls: "tct-rocker-led" });
    this.uvBtn.createSpan({ text: "UV" });
    this.uvStateEl = this.uvBtn.createSpan({ cls: "tct-rocker-state", text: "OFF" });
    setObsTip(this.uvBtn, "UV Blacklight Rocker (Hold Shift or toggle to fade routine citations and illuminate uncited invisible lines)");
    this.uvBtn.addEventListener("click", () => {
      this.state.uvPinned = !this.state.uvPinned;
      this.updateUvUi();
      this.drawCanvas();
    });

    actionBar.createSpan({ cls: "tct-tb-sep" });

    const diceBtn = actionBar.createEl("button", { cls: "tct-btn", text: "🎲 Dice" });
    setObsTip(diceBtn, "Serendipity Dice: pick 2 unlinked papers from opposite clusters for a Forced Collision research prompt");
    diceBtn.addEventListener("click", () => this.triggerSerendipityDice());

    const pairBtn = actionBar.createEl("button", { cls: "tct-btn", text: "⚖️ Dialectical Pair" });
    setObsTip(pairBtn, "Insert or copy a Dialectical Pair Callout from the selected (or highest-friction) discovery arc");
    pairBtn.addEventListener("click", () => {
      const edges = this.getVisibleEdges();
      const targetEdge =
        (this.state.selectedEdgeId && edges.find((e) => e.edgeId === this.state.selectedEdgeId)) ||
        edges.find((e) => e.kind === "contradicts" || e.kind === "friction") ||
        edges[0] ||
        null;
      if (!targetEdge) {
        new Notice("No discovery arcs in the current scope yet — load a corpus or click 🎲 Dice first.");
        return;
      }
      this.state.selectedEdgeId = targetEdge.edgeId;
      this.state.lastDetailKind = "edge";
      this.state.drawerMode = "edge";
      this.drawCanvas();
      this.renderDrawer();
      this.plugin.insertDialecticalPairInActiveNote(targetEdge, this.state.corpus, pairBtn);
    });

    const rev2Btn = actionBar.createEl("button", { cls: "tct-btn", text: "🦉 Reviewer #2" });
    setObsTip(rev2Btn, "Devil's Advocate (Reviewer #2) — Deterministic 6-metric methodological stress test (+ optional hostile referee AI)");
    rev2Btn.addEventListener("click", () => this.openReviewer2Drawer());

    const snowBtn = actionBar.createEl("button", { cls: "tct-btn", text: "❄️ Snowball" });
    setObsTip(snowBtn, "Open Citation Snowballing (opt-in OpenAlex + offline Missing Pillar preview & PRISMA TARCiS log)");
    snowBtn.addEventListener("click", () => {
      openTctModal(new SnowballModal(this.app, this.plugin, this, this.contentEl && this.contentEl.ownerDocument), snowBtn);
    });

    const tagTreeBtn = actionBar.createEl("button", { cls: "tct-btn", text: "🌳 Tag Tree" });
    setObsTip(tagTreeBtn, "Open Nested Tag Tree Explorer (hierarchical / and :: tags across Vault notes, #subcode chips & Zotero Desk)");
    tagTreeBtn.addEventListener("click", () => {
      openTctModal(new NestedTagTreeModal(this.app, this.plugin, this), tagTreeBtn);
    });

    const aiBtn = actionBar.createEl("button", { cls: "tct-btn", text: "✨ AI" });
    setObsTip(aiBtn, "Optional BYOK / Local Ollama synthesis for the active track (requires explicit confirmation)");
    aiBtn.addEventListener("click", () => this.triggerOptionalAiSynthesis());

    const presetsBtn = actionBar.createEl("button", { cls: "tct-btn", text: "📚 Presets" });
    setObsTip(presetsBtn, "Browse 5 Curated Discipline Methodology Presets (Psychology, Phenomenology, Legal/Policy, CS/HCI, Biomedical)");
    presetsBtn.addEventListener("click", () => {
      this.plugin.openDisciplinePresetsModal(() => {
        this.state.activeProfiles = this.plugin.resolveActiveProfiles();
        this.renderAll();
      }, presetsBtn);
    });

    const sparkleBtn = actionBar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "✨" });
    setObsTip(sparkleBtn, "Constellation Studio (Easter egg: rapid-click 5× or press Alt+Shift+E for Epoché!)");
    sparkleBtn.addEventListener("click", () => {
      this.plugin.recordSparkleClick(actionBar);
    });

    // 1. Bespoke Suite Bento Page Banner (collapsed by default to maximize graph canvas; toggle via ⋮ pane menu)
    const banner = root.createDiv({ cls: "tct-page-banner is-collapsed" });
    this.atlasBannerEl = banner;
    const svgBox = banner.createDiv({ cls: "tct-page-banner-graphic" });
    const doc = getDoc(root);
    const isLightTheme = Boolean(doc && doc.body && doc.body.classList.contains("theme-light") && !doc.body.classList.contains("theme-dark"));
    if (typeof Core.renderConstellationBentoBannerSVG === "function" && typeof DOMParser === "function") {
      try {
        const parsed = new DOMParser().parseFromString(
          Core.renderConstellationBentoBannerSVG({ theme: isLightTheme ? "light" : "dark" }),
          "image/svg+xml"
        );
        const svgRoot = parsed && parsed.documentElement;
        if (svgRoot && svgRoot.nodeName && svgRoot.nodeName.toLowerCase() === "svg") {
          svgBox.appendChild((doc || document).importNode(svgRoot, true));
        }
      } catch (_) {}
    }
    const bannerCopy = banner.createDiv({ cls: "tct-page-banner-copy" });
    const bannerTitleRow = bannerCopy.createDiv({ cls: "tct-page-banner-title-row" });
    bannerTitleRow.createSpan({ cls: "tct-page-banner-kicker", text: "EPISTEMIC GRAPH & SWANSON DISCOVERY" });
    bannerTitleRow.createEl("h3", { cls: "tct-page-banner-title", text: "Cross-Corpus Constellation Atlas" });
    bannerCopy.createDiv({
      cls: "tct-page-banner-desc",
      text: "Explore Louvain clusters, uncited Swanson A-B-C structural bridges, Gap→Finding links, Dialectical Friction, and Reviewer #2 audits — 100% offline.",
    });

    // 1a. 1-Click Starter Demo -> Vault Corpus Switch Banner
    this.demoSwitchBannerEl = root.createDiv({ cls: "tct-demo-switch-banner is-hidden" });

    // 1b. Milestone Constellation Shimmer Banner (Swanson A-B-C First Discovery)
    this.milestoneBannerEl = root.createDiv({ cls: "tct-milestone-banner is-hidden" });

    // 2. Consolidated Filter Rail (Row 1: Clusters + compact status pill + purple Export icon; Row 2: Slots + Year/Search)
    const sub = root.createDiv({ cls: "tct-subbar" });

    const clusterRow = sub.createDiv({ cls: "tct-subbar-cluster-row" });
    const clusterSection = clusterRow.createDiv({ cls: "tct-filter-section is-clusters" });
    this.clusterChipsEl = clusterSection.createDiv({ cls: "tct-slot-chips" });
    clusterSection.createSpan({ cls: "tct-filter-kicker", text: "CLUSTERS" });

    const rightTail = clusterRow.createDiv({ cls: "tct-header-tail" });
    this.healthBadge = rightTail.createSpan({ cls: "tct-health-badge is-compact", text: "✅ Healthy" });
    setObsTip(this.healthBadge, "Corpus provenance health (triple-click for Reviewer #2 shortcut)");
    this.healthBadge.addEventListener("click", () => {
      this.state.healthClickCount++;
      if (this.state.healthClickTimer) {
        clearTimeout(this.state.healthClickTimer);
        this.state.healthClickTimer = null;
      }
      this.state.healthClickTimer = setTimeout(() => {
        this.state.healthClickCount = 0;
        this.state.healthClickTimer = null;
      }, 650);
      if (this.state.healthClickCount >= 3) {
        this.state.healthClickCount = 0;
        if (this.state.healthClickTimer) {
          clearTimeout(this.state.healthClickTimer);
          this.state.healthClickTimer = null;
        }
        this.openReviewer2Drawer();
      }
    });

    const expBtn = rightTail.createEl("button", { type: "button", cls: "tct-btn tct-export-icon-btn" });
    expBtn.setAttribute("aria-label", "Export Panoramic Mural (.excalidraw.md/.svg/.pdf), .base/.csv Matrix, Markdown Report, or Standalone HTML Brief");
    if (typeof setIcon === "function") setIcon(expBtn, "upload");
    else expBtn.textContent = "📤";
    setObsTip(expBtn, "Export — Panoramic Mural (.excalidraw.md/.svg/.pdf), .base/.csv Matrix, Markdown Report, or Standalone HTML Brief");
    expBtn.addEventListener("click", () => {
      if (!this.state.corpus) return;
      openTctModal(new ExportConstellationModal(this.app, this.plugin, this.state), expBtn);
    });

    const slotSection = sub.createDiv({ cls: "tct-filter-section is-slots" });
    this.slotChipsEl = slotSection.createDiv({ cls: "tct-slot-chips" });
    slotSection.createSpan({ cls: "tct-filter-kicker", text: "SLOTS" });

    const controlsRight = sub.createDiv({ cls: "tct-header-group tct-filter-right" });
    const scrubWrap = controlsRight.createDiv({ cls: "tct-scrubber-wrap" });
    this.playTimelineBtn = scrubWrap.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm tct-timeline-play-btn",
      text: "▶",
    });
    setObsTip(this.playTimelineBtn, "Play/Pause Paradigm-Shift Timeline across publication years");
    this.playTimelineBtn.addEventListener("click", () => this.toggleTimelinePlayback());
    this.yearLabelEl = scrubWrap.createSpan({ text: "Year: All" });
    this.yearInput = scrubWrap.createEl("input", { type: "range", cls: "tct-scrubber-input" });
    setObsTip(this.yearInput, "Scrub publication year ceiling to watch knowledge gaps and paradigm drift evolve");
    this.yearInput.addEventListener("input", () => {
      this.stopTimelinePlayback();
      this.state.yearMax = Number(this.yearInput.value);
      this.yearLabelEl.textContent = `≤ ${this.state.yearMax}`;
      this.drawCanvas();
    });
    const timelinePopBtn = scrubWrap.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm tct-timeline-popout-btn",
      text: "⤢",
    });
    setObsTip(timelinePopBtn, "Pop out interactive Paradigm-Shift Timeline Chart Lightbox (Zoom, Pan, .svg, 2× .png & Share Kit)");
    timelinePopBtn.addEventListener("click", () => {
      if (!this.state.corpus || !this.state.offlineGraph) return;
      if (PipelineGuideUI && typeof PipelineGuideUI.openAporiaChartLightbox === "function") {
        PipelineGuideUI.openAporiaChartLightbox(this.app, {
          title: `Paradigm-Shift Timeline — ${this.state.corpus.scopeLabel || "Constellation"}`,
          fileNameBase: "Constellation_Paradigm_Timeline",
          stageId: "l3",
          collection: this.state.corpus.scopeLabel || "Taxonomy Constellation",
          sourceEl: timelinePopBtn,
          targetDoc: getDoc(this.containerEl),
          getSvgForTheme: (th) => Core.renderParadigmTimelineSVG(this.state.corpus, this.state.offlineGraph, { theme: th }),
        });
      } else {
        this.plugin.exportParadigmTimelineSvg(this.state);
      }
    });

    this.searchInput = controlsRight.createEl("input", {
      type: "search",
      cls: "tct-search-input",
      attr: { placeholder: "Filter papers or quotes..." },
    });
    this.searchInput.addEventListener("input", () => {
      this.state.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.drawCanvas();
      if (this.state.drawerMode === "overview") this.renderDrawer();
    });

    // 3. Split-Pane Interactive Body
    const body = root.createDiv({ cls: "tct-body" });
    const canvasPane = body.createDiv({ cls: "tct-canvas-pane" });
    this.stageEl = canvasPane.createDiv({ cls: "tct-canvas-stage" });
    this.canvasEl = this.stageEl.createEl("canvas", { cls: "tct-canvas" });
    this.emptyStateEl = this.stageEl.createDiv({ cls: "tct-empty-state-card is-hidden" });
    this.uvBannerEl = this.stageEl.createDiv({
      cls: "tct-uv-banner is-hidden",
      text: "🌌 UV Blacklight Active: Illuminating Uncited Invisible Lines Only",
    });
    this.canvasStatusEl = this.stageEl.createDiv({ cls: "tct-canvas-status", text: "Click any glowing edge or paper ring" });

    const zoomBar = this.stageEl.createDiv({ cls: "tct-canvas-zoom" });
    const zIn = zoomBar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "+" });
    const zOut = zoomBar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "−" });
    const zFit = zoomBar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "Fit" });
    setObsTip(zIn, "Zoom in");
    setObsTip(zOut, "Zoom out");
    setObsTip(zFit, "Reset zoom and pan");
    zIn.addEventListener("click", () => { this.state.zoom = Math.min(3.5, this.state.zoom * 1.2); this.drawCanvas(); });
    zOut.addEventListener("click", () => { this.state.zoom = Math.max(0.35, this.state.zoom / 1.2); this.drawCanvas(); });
    zFit.addEventListener("click", () => this.fitToView());

    this.legendBarEl = canvasPane.createDiv({ cls: "tct-legend-bar" });
    const resizer = body.createDiv({
      cls: "tct-body-resizer",
      attr: {
        role: "separator",
        "aria-orientation": "vertical",
        "aria-label": "Drag to resize graph canvas and provenance drawer (double-click to reset)",
      },
    });
    setObsTip(resizer, "Drag to resize graph & provenance drawer · Double-click to reset");
    this.drawerEl = body.createDiv({ cls: "tct-drawer" });
    this.bindBodyResizer(body, resizer);

    this.bindCanvasPointerEvents();
    this.bindStageResizeObserver();
  }

  bindBodyResizer(bodyEl, resizerEl) {
    if (!bodyEl || !resizerEl || typeof resizerEl.addEventListener !== "function") return;
    if (typeof this._unbindBodyResizer === "function") {
      this._unbindBodyResizer();
      this._unbindBodyResizer = null;
    }
    let drag = null;
    const endResize = (ev) => {
      if (!drag || (ev && ev.pointerId !== undefined && drag.id !== undefined && ev.pointerId !== drag.id)) return;
      if (drag.id !== undefined && typeof resizerEl.releasePointerCapture === "function") {
        try { resizerEl.releasePointerCapture(drag.id); } catch (_) {}
      }
      resizerEl.classList.remove("is-dragging");
      bodyEl.classList.remove("is-resizing-split");
      drag = null;
      this.scheduleDrawCanvas();
    };
    const onMove = (ev) => {
      if (!drag) return;
      const bRect = bodyEl.getBoundingClientRect();
      if (!bRect || bRect.width < 520) return;
      const minDrawer = 280;
      const maxDrawer = Math.max(minDrawer + 40, Math.round(bRect.width * 0.62));
      const desired = Math.round(bRect.right - ev.clientX);
      const clamped = Math.max(minDrawer, Math.min(maxDrawer, desired));
      bodyEl.classList.add("has-custom-split");
      setCssVar(bodyEl, "--tct-drawer-w", `${clamped}px`);
      this.scheduleDrawCanvas();
    };
    const onDown = (ev) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      ev.preventDefault();
      drag = { id: ev.pointerId };
      resizerEl.classList.add("is-dragging");
      bodyEl.classList.add("is-resizing-split");
      if (ev.pointerId !== undefined && typeof resizerEl.setPointerCapture === "function") {
        try { resizerEl.setPointerCapture(ev.pointerId); } catch (_) {}
      }
    };
    const onDbl = () => {
      bodyEl.classList.remove("has-custom-split");
      if (bodyEl.style && typeof bodyEl.style.removeProperty === "function") {
        bodyEl.style.removeProperty("--tct-drawer-w");
      }
      this.scheduleDrawCanvas();
    };
    const hostWin = (bodyEl.ownerDocument && bodyEl.ownerDocument.defaultView) || (typeof window !== "undefined" ? window : null);
    if (typeof resizerEl.addEventListener === "function") {
      resizerEl.addEventListener("pointerdown", onDown);
      resizerEl.addEventListener("pointermove", onMove);
      resizerEl.addEventListener("pointerup", endResize);
      resizerEl.addEventListener("pointercancel", endResize);
      resizerEl.addEventListener("dblclick", onDbl);
    }
    if (hostWin && typeof hostWin.addEventListener === "function") {
      hostWin.addEventListener("blur", endResize);
    }
    this._unbindBodyResizer = () => {
      endResize();
      if (typeof resizerEl.removeEventListener === "function") {
        resizerEl.removeEventListener("pointerdown", onDown);
        resizerEl.removeEventListener("pointermove", onMove);
        resizerEl.removeEventListener("pointerup", endResize);
        resizerEl.removeEventListener("pointercancel", endResize);
        resizerEl.removeEventListener("dblclick", onDbl);
      }
      if (hostWin && typeof hostWin.removeEventListener === "function") {
        hostWin.removeEventListener("blur", endResize);
      }
    };
  }

  triggerMilestoneBannerShimmer(aphorismText) {
    if (!this.milestoneBannerEl || !aphorismText) return;
    this.milestoneBannerEl.empty();
    this.milestoneBannerEl.classList.remove("is-hidden");
    const doc = getDoc(this.milestoneBannerEl);
    const svg = createSvgNode(doc, "svg", { viewBox: "0 0 360 40", preserveAspectRatio: "none", class: "tct-milestone-svg" });
    if (svg) {
      svg.appendChild(createSvgNode(doc, "path", { d: "M 12 30 L 76 10 L 152 26 L 234 9 L 310 24 L 348 12", class: "tct-milestone-path" }));
      for (const [cx, cy] of [[12, 30], [76, 10], [152, 26], [234, 9], [310, 24], [348, 12]]) {
        svg.appendChild(createSvgNode(doc, "circle", { cx, cy, r: 2.3, class: "tct-milestone-star" }));
      }
      this.milestoneBannerEl.appendChild(svg);
      if (typeof setTimeout === "function") {
        if (this._milestoneSvgTimer) clearTimeout(this._milestoneSvgTimer);
        this._milestoneSvgTimer = setTimeout(() => {
          this._milestoneSvgTimer = null;
          try { if (typeof svg.remove === "function") svg.remove(); } catch (_) {}
        }, 2250);
      }
    }
    this.milestoneBannerEl.classList.remove("is-milestone-shimmer");
    this.milestoneBannerEl.classList.add("is-milestone-shimmer");
    this.milestoneBannerEl.createSpan({ cls: "tct-milestone-text", text: `✦ ${aphorismText}` });
    const disBtn = this.milestoneBannerEl.createEl("button", { cls: "tct-btn tct-btn-sm", text: "×" });
    setObsTip(disBtn, "Dismiss milestone note");
    disBtn.addEventListener("click", () => {
      this.milestoneBannerEl.classList.add("is-hidden");
    });
  }

  loadCorpusBundle({ corpus, offlineGraph, activeProfiles = [], isDemo = false }, { notice = true } = {}) {
    this.state.corpus = corpus;
    if (this._pathChipEl && typeof this._pathChipEl.__aaUpdatePathChip === "function") {
      this._pathChipEl.__aaUpdatePathChip(this.resolveActivePathChipSpec());
    }
    this.state.offlineGraph = offlineGraph || Core.analyzeCorpusOffline(corpus, {
      resolution: this.plugin.settings.louvainResolution,
      excludeArchivalSlot8FromClaims: this.plugin.settings.excludeArchivalSlot8,
    });
    this.state.activeProfiles = activeProfiles.length ? activeProfiles : this.plugin.resolveActiveProfiles();
    this.state.trackA = null;
    this.state.trackB = null;
    this.state.reviewer2Ai = null;
    this.state.selectedEdgeId = null;
    this.state.selectedSourceId = null;
    this.state.selectedGhostId = null;
    this.state.lastDetailKind = null;
    this.state.stanceFilter = "all";
    this.state.snowballResult = null;
    this.state.showSnowballGhosts = false;
    this.stopTimelinePlayback();
    this.state.serendipityRoll = null;
    this.state.serendipityVisited = [];
    this.state.slotFilter = "";
    this.state.selectedSlots = null;
    this.state.selectedClusters = null;
    this.state.clustersExpanded = false;
    this.state.drawerMode = "overview";
    this.state.zoom = 1;
    this.state.panX = 0;
    this.state.panY = 0;

    const yrs = (corpus.sources || []).map((s) => s.year).filter((y) => Number.isInteger(y));
    const minY = yrs.length ? Math.min(...yrs) : 2020;
    const maxY = yrs.length ? Math.max(...yrs) : new Date().getFullYear();
    this.state.yearBounds = [minY, maxY];
    this.state.yearMax = maxY;

    this.state.layout = Core.computeConstellationLayout(corpus, this.state.offlineGraph, { width: 920, height: 580 });
    const bundleIsDemo = Boolean(isDemo || corpus?.isDemo);
    this.plugin._lastConstellationBundle = {
      corpus,
      offlineGraph: this.state.offlineGraph,
      isDemo: bundleIsDemo,
      updatedAt: new Date().toISOString(),
    };
    this.renderAll();
    if (!bundleIsDemo) {
      try {
        const tpt = this.app?.plugins?.plugins?.["taxonomy-pdf-triage"];
        if (tpt && typeof tpt.notifyCommandCenterChanged === "function") {
          tpt.notifyCommandCenterChanged("constellation-updated");
        }
      } catch (_) {}
    }
    if (!isDemo && (this.state.offlineGraph?.swansonBridges || []).length > 0) {
      this.plugin.checkAndRecordSwansonMilestone().then((aphorism) => {
        if (aphorism) this.triggerMilestoneBannerShimmer(aphorism);
      }).catch(() => {});
    }
    if (notice) {
      new Notice(`Constellation ready: ${corpus.sources.length} sources · ${corpus.atoms.length} verified atoms (${this.state.offlineGraph.communities.length} clusters)`);
    }
  }

  setMode(mode) {
    const nextMode = mode === "epoche" ? "epoche" : mode === "unified" ? "unified" : "objective";
    this.state.mode = nextMode;
    if (PipelineGuideUI && typeof PipelineGuideUI.recordWorkspaceNavState === "function") {
      PipelineGuideUI.recordWorkspaceNavState(this, nextMode, (m) => this.setMode(m));
    }
    this.btnObj?.classList?.toggle("is-active", this.state.mode === "objective");
    this.btnEpo?.classList?.toggle("is-active", this.state.mode === "epoche");
    this.btnUni?.classList?.toggle("is-active", this.state.mode === "unified");
    this.updateBrandPill();
    this.drawCanvas();
    this.renderDrawer();
  }

  updateBrandPill() {
    const c = this.state.corpus;
    const g = this.state.offlineGraph;
    if (!this.brandPill || !c || !g) return;
    const clusters = Array.isArray(g.communities) ? g.communities.length : 0;
    const modeTag = this.state.mode === "epoche" ? "Track B: Epoché" : this.state.mode === "unified" ? "Unified" : "Track A";
    const demoTag = c.isDemo ? " · Starter Demo" : "";
    this.brandPill.textContent = `${c.sources.length} source${c.sources.length === 1 ? "" : "s"} · ${c.atoms.length} atom${c.atoms.length === 1 ? "" : "s"} · ${clusters} cluster${clusters === 1 ? "" : "s"} · ${modeTag}${demoTag}`;
  }

  updateUvUi() {
    const active = this.isUvActive();
    this.uvBtn?.classList?.toggle("is-uv-on", active);
    if (this.uvBtn && typeof this.uvBtn.setAttribute === "function") {
      this.uvBtn.setAttribute("aria-pressed", active ? "true" : "false");
    }
    if (this.uvStateEl) this.uvStateEl.textContent = active ? "ON" : "OFF";
    this.uvBannerEl?.classList?.toggle("is-hidden", !active);
  }

  renderAll() {
    const c = this.state.corpus;
    const g = this.state.offlineGraph;
    if (!c || !g) return;

    if (this.scopeBtn) {
      const fullScope = c.scopeLabel || "Corpus";
      const isDemo = Boolean(c.isDemo) || /starter demo/i.test(fullScope);
      const compactScope = isDemo
        ? "Demo"
        : (fullScope.replace(/\s*\([^)]*\)\s*$/g, "").trim() || fullScope);
      this.scopeBtn.textContent = `📂 Scope: ${compactScope}`;
      setObsTip(this.scopeBtn, `Active Scope: ${fullScope} — Click to switch corpus scope`);
      this.demoQuickBtn?.classList?.toggle("is-active", isDemo);
    }
    this.renderDemoSwitchBanner();
    this.renderEmptyStateOverlay();
    this.updateBrandPill();
    if (this.healthBadge) {
      const r2 = g.reviewer2;
      const toneCls = r2 && r2.fatalCount > 0 ? "is-fatal" : r2 && r2.vulnerableCount > 0 ? "is-warn" : "is-good";
      this.healthBadge.className = `tct-health-badge is-compact ${toneCls}`;
      this.healthBadge.textContent =
        r2 && r2.fatalCount > 0
          ? `⚠ ${r2.fatalCount} CRITIQUE${r2.fatalCount === 1 ? "" : "S"}`
          : `${c.sources.length} SRC · ${c.atoms.length} ATOMS`;
    }

    if (this.yearInput) {
      this.yearInput.min = String(this.state.yearBounds[0]);
      this.yearInput.max = String(this.state.yearBounds[1]);
      this.yearInput.value = String(this.state.yearMax || this.state.yearBounds[1]);
    }
    if (this.yearLabelEl) this.yearLabelEl.textContent = `≤ ${this.state.yearMax}`;

    this.renderClusterChips();
    this.renderSlotChips();
    this.renderLegendBar();
    this.updateUvUi();
    this.drawCanvas();
    this.renderDrawer();
  }

  focusSource(sourceId) {
    if (!sourceId || !this.state.corpus || !this.state.layout) return false;
    const src = (this.state.corpus.sources || []).find((s) => s && s.sourceId === sourceId);
    if (!src) return false;
    this.state.selectedSourceId = src.sourceId;
    this.state.selectedEdgeId = null;
    this.state.drawerMode = "node";
    const node = (this.state.layout.nodes || []).find((n) => n && n.sourceId === src.sourceId);
    if (node) {
      this.state.zoom = Math.max(1.15, Math.min(2.2, this.state.zoom || 1.25));
      const m = this.getCanvasMetrics();
      const layout = this.state.layout || { width: 920, height: 580 };
      this.state.panX = Math.round((layout.width / 2 - node.x) * m.scale);
      this.state.panY = Math.round((layout.height / 2 - node.y) * m.scale);
    }
    this.drawCanvas();
    this.renderDrawer();
    return true;
  }

  renderClusterChips() {
    if (!this.clusterChipsEl || !this.state.offlineGraph) return;
    this.clusterChipsEl.empty();
    const comms = this.state.offlineGraph.communities || [];
    const parentSec = this.clusterChipsEl.parentElement;
    if (parentSec) parentSec.hidden = comms.length === 0;
    if (!comms.length) return;

    const palette = ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"];
    const sel = this.state.selectedClusters;
    const isAllOn = sel === null;
    const isAllOff = sel !== null && sel.size === 0;

    const allChip = this.clusterChipsEl.createEl("button", {
      cls: `tct-chip tct-chip-master${isAllOn ? " is-active" : isAllOff ? " is-blank-off" : ""}`,
      text: isAllOff ? "All ○" : "All",
    });
    setObsTip(
      allChip,
      isAllOn
        ? "All clusters visible — click to clear all to a blank canvas"
        : "Click to restore all clusters on the canvas"
    );
    allChip.addEventListener("click", () => {
      this.state.selectedClusters = isAllOn ? new Set() : null;
      this.renderClusterChips();
      this.drawCanvas();
    });

    const maxInline = 4;
    const visibleComms = this.state.clustersExpanded ? comms : comms.slice(0, maxInline);
    visibleComms.forEach((comm, idx) => {
      const cnt = (comm.memberSourceIds || comm.memberIds || []).length;
      const isOn = sel === null ? true : sel.has(comm.clusterId);
      const chip = this.clusterChipsEl.createEl("button", {
        cls: `tct-chip${sel !== null && isOn ? " is-active" : !isOn ? " is-off" : ""}`,
      });
      appendSwatchDot(chip, palette[idx % palette.length]);
      const rawLbl = String(comm.label || comm.clusterId);
      const shortLbl = rawLbl.length > 20 ? `${rawLbl.slice(0, 19)}…` : rawLbl;
      chip.createSpan({ text: `${shortLbl} (${cnt})` });
      setObsTip(chip, `Click to toggle cluster "${comm.label}" (${cnt} paper${cnt === 1 ? "" : "s"})`);
      chip.addEventListener("click", () => {
        if (this.state.selectedClusters === null) {
          this.state.selectedClusters = new Set([comm.clusterId]);
        } else {
          const next = new Set(this.state.selectedClusters);
          if (next.has(comm.clusterId)) next.delete(comm.clusterId);
          else next.add(comm.clusterId);
          this.state.selectedClusters = next.size >= comms.length ? null : next;
        }
        this.renderClusterChips();
        this.drawCanvas();
      });
    });

    if (comms.length > maxInline) {
      const moreBtn = this.clusterChipsEl.createEl("button", {
        cls: "tct-chip tct-chip-more",
        text: this.state.clustersExpanded ? "▴ Less" : `+${comms.length - maxInline} more ▾`,
      });
      moreBtn.addEventListener("click", () => {
        this.state.clustersExpanded = !this.state.clustersExpanded;
        this.renderClusterChips();
      });
    }
  }

  renderSlotChips() {
    if (!this.slotChipsEl || !this.state.corpus) return;
    this.slotChipsEl.empty();
    const slots = (this.state.corpus.taxonomy && this.state.corpus.taxonomy.slots) || Core.DEFAULT_SLOTS;
    const visibleSlots = slots.filter((sl) => {
      const cnt = (this.state.corpus.atoms || []).filter((a) => String(a.slotNum) === String(sl.num)).length;
      return cnt > 0 || sl.enabled !== false;
    });
    const sel = this.state.selectedSlots;
    const isAllOn = sel === null;
    const isAllOff = sel !== null && sel.size === 0;

    const allChip = this.slotChipsEl.createEl("button", {
      cls: `tct-chip tct-chip-master${isAllOn ? " is-active" : isAllOff ? " is-blank-off" : ""}`,
      text: isAllOff ? "All ○" : "All",
    });
    setObsTip(
      allChip,
      isAllOn
        ? "All color slots visible — click to clear all to a blank canvas"
        : "Click to restore all color slots on the canvas"
    );
    allChip.addEventListener("click", () => {
      this.state.selectedSlots = isAllOn ? new Set() : null;
      this.state.slotFilter = "";
      this.renderSlotChips();
      this.drawCanvas();
    });

    for (const sl of visibleSlots) {
      const numStr = String(sl.num);
      const cnt = (this.state.corpus.atoms || []).filter((a) => String(a.slotNum) === numStr).length;
      const isOn = sel === null ? true : sel.has(numStr);
      const chip = this.slotChipsEl.createEl("button", {
        cls: `tct-chip tct-slot-pill${sel !== null && isOn ? " is-active" : !isOn ? " is-off" : ""}${cnt === 0 ? " is-zero" : ""}`,
      });
      appendSwatchDot(chip, sl.hex);
      chip.createSpan({ text: String(cnt) });
      setObsTip(chip, `Slot ${sl.num} · ${sl.name}: ${sl.label} (${cnt}) — Click to toggle`);
      chip.addEventListener("click", () => {
        if (this.state.selectedSlots === null) {
          this.state.selectedSlots = new Set([numStr]);
        } else {
          const next = new Set(this.state.selectedSlots);
          if (next.has(numStr)) next.delete(numStr);
          else next.add(numStr);
          this.state.selectedSlots = next.size >= visibleSlots.length ? null : next;
        }
        this.state.slotFilter = this.state.selectedSlots && this.state.selectedSlots.size === 1 ? [...this.state.selectedSlots][0] : "";
        this.renderSlotChips();
        this.drawCanvas();
      });
    }
  }

  renderLegendBar() {
    if (!this.legendBarEl || !this.state.corpus) return;
    this.legendBarEl.empty();
    const left = this.legendBarEl.createDiv({ cls: "tct-legend-items" });
    const edgesKey = [
      ["#5FB236", "Converges"],
      ["#F19837", "Contradicts / Friction"],
      ["#E56EEE", "Gap→Finding"],
      ["#FFD400", "Swanson A–B–C"],
      ["#A855F7", "Maverick Orbit"],
    ];
    for (const [hex, lbl] of edgesKey) {
      const it = left.createSpan({ cls: "tct-legend-item" });
      appendSwatchDot(it, hex);
      it.createSpan({ text: lbl });
    }
    const right = this.legendBarEl.createSpan({
      text: `${this.state.offlineGraph.communities.length} Clusters · Q=${this.state.offlineGraph.modularity} · Hold Shift for UV`,
    });
    void right;
  }

  // ── Canvas Transform, Multi-Ring Drawing & Pointer Hit-Testing ────────────

  fitToView() {
    this.state.zoom = 1;
    this.state.panX = 0;
    this.state.panY = 0;
    this.drawCanvas();
  }

  renderDemoSwitchBanner() {
    const el = this.demoSwitchBannerEl;
    if (!el) return;
    const c = this.state.corpus;
    const isDemo = Boolean(c && (c.isDemo || /starter demo/i.test(String(c.scopeLabel || ""))));
    if (!isDemo) {
      el.classList.add("is-hidden");
      el.empty();
      return;
    }
    el.empty();
    el.classList.remove("is-hidden");
    const labelSpan = el.createSpan({ text: "🧪 Viewing 8-Paper Starter Demo (in-memory)" });
    const acts = el.createDiv({ cls: "tct-header-group" });
    const vaultBtn = acts.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm is-primary",
      text: "📂 Switch to Vault Corpus",
    });
    vaultBtn.addEventListener("click", async () => {
      await this.plugin.loadScopeIntoView({ kind: "whole-vault" }, this);
    });
    const pickBtn = acts.createEl("button", {
      type: "button",
      cls: "tct-btn tct-btn-sm",
      text: "Choose Scope…",
    });
    pickBtn.addEventListener("click", () => {
      openTctModal(new ScopePickerModal(this.app, this.plugin, (choice) => this.plugin.loadScopeIntoView(choice, this)), pickBtn);
    });
    if (typeof this.plugin.findCodedVaultMarkdownFiles === "function") {
      Promise.resolve(this.plugin.findCodedVaultMarkdownFiles())
        .then((coded) => {
          if (!Array.isArray(coded) || !coded.length) return;
          const n = coded.length;
          labelSpan.textContent = `🧪 Viewing 8-Paper Starter Demo — Switch to Vault Corpus (${n} paper${n === 1 ? "" : "s"})`;
          vaultBtn.textContent = `📂 Switch to Vault Corpus (${n} paper${n === 1 ? "" : "s"})`;
        })
        .catch(() => {});
    }
  }

  renderEmptyStateOverlay() {
    const el = this.emptyStateEl;
    if (!el) return;
    const c = this.state.corpus;
    const sourcesCount = Array.isArray(c && c.sources) ? c.sources.length : 0;
    const atomsCount = Array.isArray(c && c.atoms) ? c.atoms.length : 0;
    if (!c || (sourcesCount > 0 && atomsCount > 0)) {
      el.classList.add("is-hidden");
      el.empty();
      return;
    }
    const scopeName = String(c.scopeLabel || "Selected Scope").trim() || "Selected Scope";
    el.empty();
    el.classList.remove("is-hidden");
    el.createEl("h4", { text: `0 coded passages found in '${scopeName}'` });
    el.createEl("p", {
      text: "Highlight passages or add #subcodes with Taxonomy Note-Taker (L1), Qualitative Studio (L1.5), or Taxonomy Triage (L2), or switch to another corpus scope.",
    });
    const acts = el.createDiv({ cls: "tct-empty-state-actions" });
    const switchBtn = acts.createEl("button", { type: "button", cls: "tct-btn is-primary", text: "📂 Switch Scope" });
    switchBtn.addEventListener("click", () => {
      openTctModal(new ScopePickerModal(this.app, this.plugin, (choice) => this.plugin.loadScopeIntoView(choice, this)), switchBtn);
    });
    const demoBtn = acts.createEl("button", { type: "button", cls: "tct-btn", text: "🧪 Load Starter Demo" });
    demoBtn.addEventListener("click", () => {
      this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
    });
  }

  getCanvasMetrics() {
    const el = this.canvasEl;
    const rect = el && typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : { width: 920, height: 580 };
    const cssW = Math.max(300, Math.round(rect.width || 920));
    const cssH = Math.max(240, Math.round(rect.height || 580));
    const layout = this.state.layout || { width: 920, height: 580, nodes: [], clusters: [] };
    const padX = 56;
    const availW = Math.max(160, cssW - padX * 2);
    const fitScale = Math.min(availW / layout.width, (cssH * 0.96) / layout.height);
    const scale = fitScale * this.state.zoom;
    const offX = cssW / 2 - (layout.width / 2) * scale + this.state.panX;
    const offY = cssH / 2 - (layout.height / 2) * scale + this.state.panY;
    return { cssW, cssH, scale, offX, offY };
  }

  worldToScreen(wx, wy, m) {
    return [wx * m.scale + m.offX, wy * m.scale + m.offY];
  }

  screenToWorld(sx, sy, m) {
    return [(sx - m.offX) / m.scale, (sy - m.offY) / m.scale];
  }

  stopTimelinePlayback() {
    if (this._timelineTimer) {
      clearInterval(this._timelineTimer);
      this._timelineTimer = null;
    }
    if (this.playTimelineBtn) {
      this.playTimelineBtn.textContent = "▶";
      this.playTimelineBtn.classList?.remove("is-playing");
    }
  }

  toggleTimelinePlayback() {
    if (this._timelineTimer) {
      this.stopTimelinePlayback();
      return;
    }
    const bounds = Array.isArray(this.state.yearBounds) ? this.state.yearBounds : [2020, 2026];
    const minY = bounds[0];
    const maxY = bounds[1];
    if (minY >= maxY) return;
    if (!Number.isFinite(this.state.yearMax) || this.state.yearMax >= maxY) {
      this.state.yearMax = minY;
    }
    if (this.yearInput) this.yearInput.value = String(this.state.yearMax);
    if (this.yearLabelEl) this.yearLabelEl.textContent = `≤ ${this.state.yearMax}`;
    this.drawCanvas();
    if (this.playTimelineBtn) {
      this.playTimelineBtn.textContent = "⏸";
      this.playTimelineBtn.classList?.add("is-playing");
    }
    this._timelineTimer = setInterval(() => {
      if (this.state.yearMax >= maxY) {
        this.stopTimelinePlayback();
        return;
      }
      this.state.yearMax += 1;
      if (this.yearInput) this.yearInput.value = String(this.state.yearMax);
      if (this.yearLabelEl) this.yearLabelEl.textContent = `≤ ${this.state.yearMax}`;
      this.drawCanvas();
    }, 650);
  }

  getVisibleEdges() {
    const g = this.state.offlineGraph;
    if (!g) return [];
    const mode = this.state.mode;
    const sf = this.state.stanceFilter || "all";
    return (g.discoveryEdges || []).filter((e) => {
      if (sf === "all" && mode !== "unified" && Array.isArray(e.tracks) && !e.tracks.includes(mode)) return false;
      if (sf !== "all" && Core.classifyEdgeStance(e).stance !== sf) return false;
      return true;
    });
  }

  cancelScheduledDrawCanvas() {
    if (!this._drawRafId) return;
    const id = this._drawRafId;
    const win = this._drawRafWin;
    const isTo = this._drawRafIsTimeout;
    this._drawRafId = 0;
    this._drawRafWin = null;
    this._drawRafIsTimeout = false;
    try {
      if (isTo) {
        if (win && typeof win.clearTimeout === "function") win.clearTimeout(id);
        else if (typeof clearTimeout === "function") clearTimeout(id);
      } else if (win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(id);
      } else if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(id);
      }
    } catch (_) {}
  }

  cancelHoverRaf() {
    if (!this._hoverRafId) return;
    const id = this._hoverRafId;
    const win = this._hoverRafWin;
    const isTo = this._hoverRafIsTimeout;
    this._hoverRafId = 0;
    this._hoverRafWin = null;
    this._hoverRafIsTimeout = false;
    try {
      if (isTo) {
        if (win && typeof win.clearTimeout === "function") win.clearTimeout(id);
        else if (typeof clearTimeout === "function") clearTimeout(id);
      } else if (win && typeof win.cancelAnimationFrame === "function") {
        win.cancelAnimationFrame(id);
      } else if (typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(id);
      }
    } catch (_) {}
  }

  scheduleDrawCanvas() {
    if (this._drawRafId) return;
    const win = this.canvasEl?.ownerDocument?.defaultView || this.containerEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    this._drawRafWin = win;
    if (win && typeof win.requestAnimationFrame === "function") {
      this._drawRafIsTimeout = false;
      this._drawRafId = win.requestAnimationFrame(() => {
        this._drawRafId = 0;
        this._drawRafWin = null;
        this.drawCanvas();
      });
    } else if (typeof requestAnimationFrame === "function") {
      this._drawRafIsTimeout = false;
      this._drawRafId = requestAnimationFrame(() => {
        this._drawRafId = 0;
        this._drawRafWin = null;
        this.drawCanvas();
      });
    } else {
      this._drawRafIsTimeout = true;
      const st = win && typeof win.setTimeout === "function" ? win.setTimeout.bind(win) : setTimeout;
      this._drawRafId = st(() => {
        this._drawRafId = 0;
        this._drawRafWin = null;
        this._drawRafIsTimeout = false;
        this.drawCanvas();
      }, 16);
    }
  }

  drawCanvas() {
    const canvas = this.canvasEl;
    if (!canvas || typeof canvas.getContext !== "function" || !this.state.corpus || !this.state.layout) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const m = this.getCanvasMetrics();
    const hostWin = canvas.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    const dpr = (hostWin && hostWin.devicePixelRatio) || (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    const targetW = Math.round(m.cssW * dpr);
    const targetH = Math.round(m.cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    } else if (typeof ctx.clearRect === "function") {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const doc = getDoc(canvas);
    const isDark = !doc || !doc.body || doc.body.classList.contains("theme-dark") || !doc.body.classList.contains("theme-light");
    const bg = isDark ? "#0d111a" : "#f7f6f1";
    const cardFill = isDark ? "#182032" : "#ffffff";
    const fgText = isDark ? "#e2e8f0" : "#0f172a";
    const mutedText = isDark ? "#94a3b8" : "#475569";
    const uv = this.isUvActive();

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, m.cssW, m.cssH);

    // Subtle UV ultraviolet radial vignette when UV Blacklight is active
    if (uv) {
      const grad = ctx.createRadialGradient(m.cssW / 2, m.cssH / 2, 40, m.cssW / 2, m.cssH / 2, Math.max(m.cssW, m.cssH) * 0.7);
      grad.addColorStop(0, isDark ? "rgba(109, 40, 217, 0.16)" : "rgba(109, 40, 217, 0.08)");
      grad.addColorStop(1, "rgba(109, 40, 217, 0.02)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, m.cssW, m.cssH);
    }

    const { corpus, offlineGraph, layout } = this.state;
    const slots = (corpus.taxonomy && corpus.taxonomy.slots) || Core.DEFAULT_SLOTS;
    const srcById = new Map(corpus.sources.map((s) => [s.sourceId, s]));
    const nodeById = new Map(layout.nodes.map((n) => [n.sourceId, n]));
    const clusterColors = ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"];

    const sourcePassesFilter = (s) => {
      if (!s) return false;
      if (this.state.yearMax != null && s.year != null && s.year > this.state.yearMax) return false;
      if (this.state.selectedClusters !== null) {
        if (this.state.selectedClusters.size === 0) return false;
        const cid = offlineGraph?.nodeToCluster?.[s.sourceId];
        if (!this.state.selectedClusters.has(cid)) return false;
      }
      if (this.state.selectedSlots !== null) {
        if (this.state.selectedSlots.size === 0) return false;
        const hasAnySlot = [...this.state.selectedSlots].some((sn) => ((s.slotCounts && s.slotCounts[sn]) || 0) > 0);
        if (!hasAnySlot) return false;
      } else if (this.state.slotFilter && !((s.slotCounts && s.slotCounts[this.state.slotFilter]) > 0)) {
        return false;
      }
      if (this.state.searchQuery) {
        const q = this.state.searchQuery;
        const hay = `${s.displayAuthorYear} ${s.title} ${s.citekey}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const objHitSet = new Set();
    if (this.state.mode !== "epoche") {
      for (const a of corpus.atoms) {
        if (a.objectiveLinks && a.objectiveLinks.length) objHitSet.add(a.sourceId);
      }
      for (const cell of this.state.trackA?.evidenceMatrix || []) objHitSet.add(cell.sourceId);
    }

    // 1. Cluster Aura Hulls
    for (const c of layout.clusters || []) {
      const [sx, sy] = this.worldToScreen(c.x, c.y, m);
      const col = clusterColors[c.index % clusterColors.length];
      const clusterDimmed =
        this.state.selectedClusters !== null && !this.state.selectedClusters.has(c.clusterId);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(36, c.radius * m.scale), 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(56, 189, 248, 0.04)" : "rgba(37, 99, 235, 0.04)";
      ctx.fill();
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = col;
      ctx.globalAlpha = clusterDimmed ? 0.06 : uv ? 0.14 : 0.25;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = clusterDimmed ? 0.15 : uv ? 0.35 : 0.72;
      ctx.fillStyle = mutedText;
      ctx.font = "600 11px Inter, sans-serif";
      ctx.textAlign = "center";
      const clusterHeading = c.label.slice(0, 38);
      const halfHeadingW = (ctx.measureText(clusterHeading).width || 0) / 2;
      const clampedHeadingX = Math.max(halfHeadingW + 10, Math.min(m.cssW - halfHeadingW - 10, sx));
      ctx.fillText(clusterHeading, clampedHeadingX, sy - Math.max(36, c.radius * m.scale) - 6);
      ctx.restore();
    }

    // 2. Curved Discovery Edges (stroke arcs first, then collision-guarded midpoint pills)
    const edges = this.getVisibleEdges();
    const pendingPills = [];
    for (const e of edges) {
      const nA = nodeById.get(e.sourceA);
      const nB = nodeById.get(e.sourceB);
      if (!nA || !nB) continue;
      const visA = sourcePassesFilter(srcById.get(e.sourceA));
      const visB = sourcePassesFilter(srcById.get(e.sourceB));
      const gram = Core.EDGE_VISUAL_GRAMMAR[e.kind] || Core.EDGE_VISUAL_GRAMMAR.converges;
      const selected = this.state.selectedEdgeId === e.edgeId;

      const [x1, y1] = this.worldToScreen(nA.x, nA.y, m);
      const [x2, y2] = this.worldToScreen(nB.x, nB.y, m);
      const curveLift = e.kind === "manual-link" ? -42 : e.kind === "swanson-abc" ? -34 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 26 : e.kind === "contradicts" || e.kind === "friction" ? -20 : 8;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 + curveLift * m.scale;

      let alpha = gram.alpha;
      const lampArmed = Boolean(this.state.stanceFilter && this.state.stanceFilter !== "all");
      if (uv) {
        alpha = e.isInvisible ? 1.0 : 0.06;
      } else if (lampArmed) {
        alpha = 0.96;
      } else {
        alpha = Math.max(Number(gram.alpha) || 0.55, e.isInvisible ? 0.78 : 0.52);
      }
      if (!visA || !visB) alpha *= 0.2;
      if (selected) alpha = 1.0;

      ctx.save();
      ctx.globalAlpha = alpha;
      if (gram.colorTo) {
        const lg = ctx.createLinearGradient(x1, y1, x2, y2);
        lg.addColorStop(0, gram.color);
        lg.addColorStop(1, gram.colorTo);
        ctx.strokeStyle = lg;
      } else {
        ctx.strokeStyle = gram.color;
      }
      const baseEdgeW = Math.max(1.75, Number(gram.width) || 1.8);
      ctx.lineWidth = (selected ? baseEdgeW + 1.6 : lampArmed ? baseEdgeW + 0.6 : baseEdgeW) * Math.max(0.85, Math.min(1.4, m.scale));
      ctx.setLineDash(gram.dash || []);
      if ((uv && e.isInvisible) || e.kind === "swanson-abc" || e.kind === "manual-link" || selected) {
        ctx.shadowColor = gram.color;
        ctx.shadowBlur = uv ? 12 : 7;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.restore();

      if ((uv && e.isInvisible) || selected || e.kind === "swanson-abc" || e.kind === "manual-link") {
        const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
        const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        const pillLabel = e.pivotB ? String(e.pivotB).slice(0, 22) : gram.badge;
        if (pillLabel) {
          pendingPills.push({
            mx,
            my,
            pillLabel,
            color: gram.color,
            alpha,
            selected,
            score: Number(e.score) || 0,
          });
        }
      }
    }

    // 2a. Collision-guarded floating midpoint pills (selected edge always wins)
    const placedPillBoxes = [];
    if (pendingPills.length) {
      pendingPills.sort((a, b) => (b.selected ? 1 : 0) - (a.selected ? 1 : 0) || b.score - a.score);
      ctx.save();
      ctx.font = "700 10.5px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const p of pendingPills) {
        const tw = ctx.measureText(p.pillLabel).width + 12;
        const th = 18;
        const bx = p.mx - tw / 2;
        const by = p.my - th / 2;
        const padX = 5;
        const padY = 4;
        const collides =
          !p.selected &&
          placedPillBoxes.some(
            (b) =>
              bx - padX < b.x + b.w &&
              bx + tw + padX > b.x &&
              by - padY < b.y + b.h &&
              by + th + padY > b.y
          );
        if (collides) continue;
        placedPillBoxes.push({ x: bx, y: by, w: tw, h: th });
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? "#111724" : "#ffffff";
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.selected ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx, by, tw, th, 9) : ctx.rect(bx, by, tw, th);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
        ctx.fillText(p.pillLabel, p.mx, p.my);
      }
      ctx.restore();
    }

    // 2b. Serendipity Forced Collision Electric-Violet Arc
    if (this.state.serendipityRoll) {
      const nA = nodeById.get(this.state.serendipityRoll.sourceA);
      const nB = nodeById.get(this.state.serendipityRoll.sourceB);
      if (nA && nB) {
        const [x1, y1] = this.worldToScreen(nA.x, nA.y, m);
        const [x2, y2] = this.worldToScreen(nB.x, nB.y, m);
        ctx.save();
        ctx.strokeStyle = "#C084FC";
        ctx.lineWidth = 3.2;
        ctx.setLineDash([8, 5]);
        ctx.shadowColor = "#A855F7";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 42, x2, y2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Multi-Ring Taxonomy Paper Nodes (with screen-space label collision separation)
    const placedLabels = [];
    for (const c of layout.clusters || []) {
      const [csx, csy] = this.worldToScreen(c.x, c.y, m);
      if (!Number.isFinite(csx) || !Number.isFinite(csy)) continue;
      const clusterHeading = String(c.label || "").slice(0, 38);
      const hw = (ctx.measureText(clusterHeading).width || 80) / 2;
      const hx = Math.max(hw + 10, Math.min(m.cssW - hw - 10, csx));
      const hy = csy - Math.max(36, c.radius * m.scale) - 6;
      placedLabels.push([hx - hw - 4, hy - 12, hx + hw + 4, hy + 4]);
    }
    for (const pb of placedPillBoxes) {
      placedLabels.push([pb.x - 2, pb.y - 2, pb.x + pb.w + 2, pb.y + pb.h + 2]);
    }
    const nodeCircleBoxes = layout.nodes.map((nd) => {
      const [nx, ny] = this.worldToScreen(nd.x, nd.y, m);
      const nr = (nd.rIn * Math.max(0.75, Math.min(1.35, m.scale))) + 8;
      return { id: nd.sourceId, box: [nx - nr, ny - nr, nx + nr, ny + nr] };
    });

    const labelPrioritySet = new Map();
    for (const ln of layout.nodes) {
      const ls = srcById.get(ln.sourceId);
      const prio =
        (this.state.selectedSourceId === ln.sourceId ? 10000 : 0) +
        (ln.isMaverick ? 2000 : 0) +
        (ln.isBroker ? 1000 : 0) +
        ((ls && ls.totalAtoms) || 0);
      labelPrioritySet.set(ln.sourceId, prio);
    }
    const labelPlacementById = new Map();
    const forceShowAll = layout.nodes.length <= 28;
    const sortedForLabels = layout.nodes
      .slice()
      .sort((a, b) => (labelPrioritySet.get(b.sourceId) || 0) - (labelPrioritySet.get(a.sourceId) || 0));
    ctx.save();
    ctx.font = "600 11.5px Inter, sans-serif";
    const overlapArea = (a, b) => {
      const ox = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
      const oy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      return ox * oy;
    };
    for (const ln of sortedForLabels) {
      const ls = srcById.get(ln.sourceId);
      if (!ls) continue;
      const [lx, ly] = this.worldToScreen(ln.x, ln.y, m);
      const lrIn = ln.rIn * Math.max(0.75, Math.min(1.35, m.scale));
      const tw = ctx.measureText(String(ln.label || "")).width;
      const alwaysShow = forceShowAll || this.state.selectedSourceId === ln.sourceId || this.state.hoveredSourceId === ln.sourceId;
      const sideX = lrIn + tw / 2 + 12;
      const diagX = Math.round(tw * 0.42 + lrIn * 0.7);
      const candidates = [
        { dx: 0, dy: lrIn + 12, leader: false },
        { dx: 0, dy: -(lrIn + 24), leader: false },
        { dx: -diagX, dy: lrIn + 14, leader: false },
        { dx: diagX, dy: lrIn + 14, leader: false },
        { dx: -diagX, dy: -(lrIn + 24), leader: false },
        { dx: diagX, dy: -(lrIn + 24), leader: false },
        { dx: -sideX, dy: -7, leader: true },
        { dx: sideX, dy: -7, leader: true },
        { dx: 0, dy: lrIn + 30, leader: true },
        { dx: 0, dy: -(lrIn + 40), leader: true },
        { dx: -diagX, dy: lrIn + 32, leader: true },
        { dx: diagX, dy: lrIn + 32, leader: true },
        { dx: 0, dy: lrIn + 48, leader: true },
        { dx: 0, dy: -(lrIn + 56), leader: true },
      ];
      let chosen = null;
      let bestFallback = null;
      let bestPenalty = Infinity;
      for (let ci = 0; ci < candidates.length; ci++) {
        const cand = candidates[ci];
        const cxLbl = Math.max(tw / 2 + 6, Math.min(m.cssW - tw / 2 - 6, lx + cand.dx));
        const cyLbl = Math.max(6, Math.min(m.cssH - 18, ly + cand.dy));
        const rect = [cxLbl - tw / 2 - 4, cyLbl - 2, cxLbl + tw / 2 + 4, cyLbl + 15];
        let lblOverlap = 0;
        for (const r of placedLabels) lblOverlap += overlapArea(rect, r);
        let nodeOverlap = 0;
        for (const nb of nodeCircleBoxes) {
          if (nb.id !== ln.sourceId) nodeOverlap += overlapArea(rect, nb.box);
        }
        if (lblOverlap === 0 && nodeOverlap === 0) {
          chosen = { x: cxLbl, y: cyLbl, tw, rect, leader: cand.leader };
          break;
        }
        const penalty = lblOverlap * 4 + nodeOverlap * 6 + ci * 12;
        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestFallback = { x: cxLbl, y: cyLbl, tw, rect, leader: cand.leader };
        }
      }
      if (!chosen && alwaysShow && bestFallback) {
        chosen = bestFallback;
      }
      if (chosen) {
        labelPlacementById.set(ln.sourceId, chosen);
        placedLabels.push(chosen.rect);
      }
    }
    ctx.restore();

    for (const n of layout.nodes) {
      const s = srcById.get(n.sourceId);
      if (!s) continue;
      const [sx, sy] = this.worldToScreen(n.x, n.y, m);
      const rIn = n.rIn * Math.max(0.75, Math.min(1.35, m.scale));
      const passes = sourcePassesFilter(s);
      const objMatched = this.state.mode !== "objective" || objHitSet.size === 0 || objHitSet.has(s.sourceId);
      const isSelected = this.state.selectedSourceId === s.sourceId;

      ctx.save();
      ctx.globalAlpha = !passes ? 0.16 : !objMatched ? 0.5 : 1.0;

      // Objective Corona (Track A)
      if (this.state.mode === "objective" && objHitSet.has(s.sourceId)) {
        const profCol = (this.state.activeProfiles[0] && this.state.activeProfiles[0].color) || "#FFD400";
        ctx.beginPath();
        ctx.arc(sx, sy, rIn + 10.5, 0, Math.PI * 2);
        ctx.strokeStyle = profCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Dashed Violet Maverick Orbit
      if (n.isMaverick) {
        ctx.beginPath();
        ctx.setLineDash([3, 3]);
        ctx.arc(sx, sy, rIn + 12.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#A855F7";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Layer 4 Citation Provenance Integrity Ring (live Registry override or frontmatter tct_audit)
      const liveProv = this.plugin.getLayer4AuditStatusForSource(s);
      const effAudit = String(liveProv || s.auditHealth || "").toLowerCase();
      if (effAudit === "retracted") {
        ctx.beginPath();
        ctx.arc(sx, sy, rIn + 15.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#EF4444";
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(sx, sy, rIn + 19, 0, Math.PI * 2);
        ctx.strokeStyle = "#DC2626";
        ctx.lineWidth = 1.3;
        ctx.stroke();
      } else if (effAudit === "concern" || effAudit === "erratum" || effAudit === "preprint-upgraded") {
        ctx.beginPath();
        ctx.setLineDash([4, 3]);
        ctx.arc(sx, sy, rIn + 15.5, 0, Math.PI * 2);
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Outer 9-Slot True-Color Proportional Donut Ring
      const tot = Math.max(1, s.totalAtoms || 0);
      const nonZeroSlots = slots.filter((sl) => (s.slotCounts && s.slotCounts[sl.num]) > 0);
      const gapRad = nonZeroSlots.length >= 2 ? 0.035 : 0;
      let startAng = -Math.PI / 2;
      const rRing = rIn + 5;
      for (const sl of nonZeroSlots) {
        const share = (s.slotCounts[sl.num] || 0) / tot;
        const sweep = Math.max(0.06, share * Math.PI * 2 - gapRad);
        if (!isDark && isNearWhiteSlotHex(sl.hex)) {
          ctx.beginPath();
          ctx.arc(sx, sy, rRing, startAng, startAng + sweep);
          ctx.strokeStyle = "#64748b";
          ctx.lineWidth = 6.6;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(sx, sy, rRing, startAng, startAng + sweep);
        ctx.strokeStyle = sl.hex;
        ctx.lineWidth = 5;
        ctx.stroke();
        startAng += share * Math.PI * 2;
      }

      // Inner Core Circle
      ctx.beginPath();
      ctx.arc(sx, sy, rIn, 0, Math.PI * 2);
      ctx.fillStyle = cardFill;
      ctx.fill();
      ctx.strokeStyle = isSelected ? "#38BDF8" : (isDark ? "#475569" : "#94A3B8");
      ctx.lineWidth = isSelected ? 2.6 : 1.3;
      ctx.stroke();

      // Center Glyph: Broker Star / Meta Balance / Atom Count
      ctx.fillStyle = fgText;
      ctx.font = "700 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const glyph = n.isBroker ? "★" : s.methodProfile?.isMetaOrReview ? "⚖" : String(s.totalAtoms || 0);
      ctx.fillText(glyph, sx, sy);

      // Node Author (Year) Label (collision-separated)
      const placedLbl = labelPlacementById.get(n.sourceId);
      if (placedLbl) {
        if (placedLbl.leader && typeof ctx.lineTo === "function") {
          ctx.save();
          ctx.strokeStyle = mutedText;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(sx, placedLbl.y < sy ? sy - rIn - 6 : sy + rIn + 6);
          ctx.lineTo(placedLbl.x, placedLbl.y < sy ? placedLbl.y + 13 : placedLbl.y - 1);
          ctx.stroke();
          ctx.restore();
        }
        const bw = (placedLbl.tw || ctx.measureText(n.label).width) + 8;
        ctx.save();
        ctx.fillStyle = isDark ? "rgba(7, 10, 19, 0.82)" : "rgba(248, 250, 252, 0.88)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") ctx.roundRect(placedLbl.x - bw / 2, placedLbl.y - 1.5, bw, 15, 4);
        else ctx.rect(placedLbl.x - bw / 2, placedLbl.y - 1.5, bw, 15);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = fgText;
        ctx.font = "600 11.5px Inter, sans-serif";
        ctx.textBaseline = "top";
        ctx.fillText(n.label, placedLbl.x, placedLbl.y);
      }
      ctx.restore();
    }

    // 4. Optional Missing Pillar Snowball Ghost Nodes (dashed cyan outer ring)
    this._ghostHitTargets = [];
    if (this.state.showSnowballGhosts && this.state.snowballResult && Array.isArray(this.state.snowballResult.candidates)) {
      const ghosts = this.state.snowballResult.candidates.slice(0, 8);
      const cxWorld = layout.width / 2;
      const cyWorld = layout.height / 2;
      ghosts.forEach((gh, idx) => {
        const ang = -Math.PI / 2 + (idx / Math.max(1, ghosts.length)) * Math.PI * 2;
        const radW = Math.min(layout.width, layout.height) * 0.44;
        const gxW = cxWorld + Math.cos(ang) * radW;
        const gyW = cyWorld + Math.sin(ang) * (radW * 0.78);
        const [gx, gy] = this.worldToScreen(gxW, gyW, m);
        this._ghostHitTargets.push({ ghost: gh, sx: gx, sy: gy, r: 16 });
        ctx.save();
        ctx.strokeStyle = "#22d3ee";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.65;
        for (const sid of (gh.linkedSeedIds || []).slice(0, 2)) {
          const sn = nodeById.get(sid);
          if (!sn) continue;
          const [sx2, sy2] = this.worldToScreen(sn.x, sn.y, m);
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1.0;
        ctx.beginPath();
        ctx.arc(gx, gy, 13, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "rgba(34, 211, 238, 0.14)" : "rgba(6, 182, 212, 0.1)";
        ctx.fill();
        ctx.strokeStyle = this.state.selectedGhostId === gh.id ? "#ffffff" : "#22d3ee";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? "#67e8f9" : "#0e7490";
        ctx.font = "700 9.5px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(gh.pillarScore), gx, gy);
        ctx.font = "600 10px Inter, sans-serif";
        ctx.textBaseline = "top";
        const gLbl = `${String(gh.authors || "").split(/[&,]/)[0].trim().slice(0, 14)} (${gh.year || "?"})`;
        ctx.fillText(gLbl, gx, gy + 16);
        ctx.restore();
      });
    }
    void offlineGraph;
  }

  hitTestCanvas(clientX, clientY) {
    const rect = this.canvasEl.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const m = this.getCanvasMetrics();
    const layout = this.state.layout;
    if (!layout) return null;

    // 1. Check Ghost Nodes first when shown
    if (this.state.showSnowballGhosts && Array.isArray(this._ghostHitTargets)) {
      for (const gt of this._ghostHitTargets) {
        if (Math.hypot(sx - gt.sx, sy - gt.sy) <= gt.r + 4) {
          return { kind: "ghost", ghost: gt.ghost };
        }
      }
    }

    // 2. Check Paper Nodes next
    for (let i = layout.nodes.length - 1; i >= 0; i--) {
      const n = layout.nodes[i];
      const [nx, ny] = this.worldToScreen(n.x, n.y, m);
      if (Math.hypot(sx - nx, sy - ny) <= n.outerR * Math.max(0.8, m.scale) + 5) {
        return { kind: "node", node: n };
      }
    }

    // 2. Check Quadratic Bezier Discovery Edges
    const nodeById = new Map(layout.nodes.map((n) => [n.sourceId, n]));
    const edges = this.getVisibleEdges();
    let bestEdge = null;
    let bestDist = 11;
    for (const e of edges) {
      if (this.isUvActive() && !e.isInvisible) continue;
      const nA = nodeById.get(e.sourceA);
      const nB = nodeById.get(e.sourceB);
      if (!nA || !nB) continue;
      const [x1, y1] = this.worldToScreen(nA.x, nA.y, m);
      const [x2, y2] = this.worldToScreen(nB.x, nB.y, m);
      const curveLift = e.kind === "manual-link" ? -42 : e.kind === "swanson-abc" ? -34 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 26 : e.kind === "contradicts" || e.kind === "friction" ? -20 : 8;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 + curveLift * m.scale;

      for (let step = 1; step <= 16; step++) {
        const t = step / 17;
        const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
        const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
        const d = Math.hypot(sx - bx, sy - by);
        if (d < bestDist) {
          bestDist = d;
          bestEdge = e;
        }
      }
    }
    if (bestEdge) return { kind: "edge", edge: bestEdge };
    return null;
  }

  bindCanvasPointerEvents() {
    const c = this.canvasEl;
    if (!c || typeof c.addEventListener !== "function") return;
    c.style.touchAction = "none";
    let moved = false;
    let activePointerId = null;

    c.addEventListener("pointerdown", (ev) => {
      if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
      moved = false;
      activePointerId = ev.pointerId;
      if (activePointerId !== undefined && typeof c.setPointerCapture === "function") {
        try { c.setPointerCapture(activePointerId); } catch (_) {}
      }
      const hit = this.hitTestCanvas(ev.clientX, ev.clientY);
      this.state.dragStart = { x: ev.clientX, y: ev.clientY, panX: this.state.panX, panY: this.state.panY };
      if (hit && hit.kind === "node") {
        this.state.dragNodeId = hit.node.sourceId;
        c.classList.add("is-dragging");
      } else {
        this.state.isPanning = true;
        c.classList.add("is-dragging");
      }
    });

    c.addEventListener("pointermove", (ev) => {
      if (this.state.dragNodeId && this.state.layout) {
        const m = this.getCanvasMetrics();
        const rect = c.getBoundingClientRect();
        const [wx, wy] = this.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top, m);
        const node = this.state.layout.nodes.find((n) => n.sourceId === this.state.dragNodeId);
        if (node) {
          node.x = wx;
          node.y = wy;
          moved = true;
          this.scheduleDrawCanvas();
        }
      } else if (this.state.isPanning && this.state.dragStart) {
        const dx = ev.clientX - this.state.dragStart.x;
        const dy = ev.clientY - this.state.dragStart.y;
        if (Math.hypot(dx, dy) > 3) moved = true;
        this.state.panX = this.state.dragStart.panX + dx;
        this.state.panY = this.state.dragStart.panY + dy;
        this.scheduleDrawCanvas();
      } else {
        this._pendingHoverEv = { x: ev.clientX, y: ev.clientY };
        if (!this._hoverRafId) {
          const hoverWin = this.canvasEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
          const runHover = () => {
            this._hoverRafId = 0;
            this._hoverRafWin = null;
            this._hoverRafIsTimeout = false;
            const pt = this._pendingHoverEv;
            if (!pt || !this.canvasEl?.isConnected) return;
            const hit = this.hitTestCanvas(pt.x, pt.y);
            if (this.canvasStatusEl) {
              const nextTxt = hit
                ? hit.kind === "node"
                  ? `Paper: ${hit.node.label} (click to inspect coded passages)`
                  : hit.kind === "ghost"
                  ? `Citation Snowball Candidate: ${hit.ghost.title || hit.ghost.label || "Discovered paper"} (click to inspect)`
                  : `Edge: ${hit.edge?.title || "Discovery Edge"} (click for Dual-Quote Provenance)`
                : "Click any glowing edge or paper ring · Hold Shift for UV Blacklight";
              if (this._lastCanvasStatusTxt !== nextTxt) {
                this._lastCanvasStatusTxt = nextTxt;
                this.canvasStatusEl.textContent = nextTxt;
              }
            }
          };
          this._hoverRafWin = hoverWin;
          if (hoverWin && typeof hoverWin.requestAnimationFrame === "function") {
            this._hoverRafIsTimeout = false;
            this._hoverRafId = hoverWin.requestAnimationFrame(runHover);
          } else if (typeof requestAnimationFrame === "function") {
            this._hoverRafIsTimeout = false;
            this._hoverRafId = requestAnimationFrame(runHover);
          } else {
            this._hoverRafIsTimeout = true;
            const st = hoverWin && typeof hoverWin.setTimeout === "function" ? hoverWin.setTimeout.bind(hoverWin) : setTimeout;
            this._hoverRafId = st(runHover, 16);
          }
        }
      }
    });

    const endDrag = (ev) => {
      if (activePointerId !== null && typeof c.releasePointerCapture === "function") {
        try { c.releasePointerCapture(activePointerId); } catch (_) {}
      }
      activePointerId = null;
      c.classList.remove("is-dragging");
      const wasMoved = moved;
      this.state.dragNodeId = null;
      this.state.isPanning = false;
      this.state.dragStart = null;
      if (!wasMoved && ev && (ev.type === "pointerup" || ev.type === "mouseup")) {
        const hit = this.hitTestCanvas(ev.clientX, ev.clientY);
        if (hit && hit.kind === "ghost") {
          this.state.selectedGhostId = hit.ghost.id;
          this.state.selectedSourceId = null;
          this.state.selectedEdgeId = null;
          this.state.drawerMode = "ghost";
          this.drawCanvas();
          this.renderDrawer();
        } else if (hit && hit.kind === "node") {
          this.state.selectedSourceId = hit.node.sourceId;
          this.state.selectedEdgeId = null;
          this.state.drawerMode = "node";
          this.drawCanvas();
          this.renderDrawer();
        } else if (hit && hit.kind === "edge") {
          this.state.selectedEdgeId = hit.edge.edgeId;
          this.state.selectedSourceId = null;
          this.state.drawerMode = "edge";
          this.drawCanvas();
          this.renderDrawer();
        } else {
          this.state.selectedEdgeId = null;
          this.state.selectedSourceId = null;
          this.state.drawerMode = "overview";
          this.drawCanvas();
          this.renderDrawer();
        }
      }
    };
    c.addEventListener("pointerup", endDrag);
    c.addEventListener("pointercancel", endDrag);
    c.addEventListener("pointerleave", (ev) => {
      if (activePointerId === null) endDrag(ev);
    });
    c.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.12 : 0.89;
      this.state.zoom = Math.max(0.35, Math.min(3.5, this.state.zoom * factor));
      this.drawCanvas();
    }, { passive: false });
  }

  // ── Signature Interactive Actions: Serendipity, Reviewer #2, Optional AI ──

  triggerSerendipityDice() {
    if (!this.state.corpus || !this.state.offlineGraph) return;
    this.state.serendipitySeed++;
    const roll = Core.rollSerendipityCollision(this.state.corpus, this.state.offlineGraph, {
      seed: this.state.serendipitySeed * 1337,
      visitedPairs: this.state.serendipityVisited,
    });
    if (!roll) {
      new Notice("Need at least 2 unlinked papers to roll Serendipity Dice.");
      return;
    }
    this.state.serendipityRoll = roll;
    this.state.serendipityVisited.push(roll.pairKey);
    if (this.state.serendipityVisited.length > 20) this.state.serendipityVisited.shift();
    this.state.drawerMode = "serendipity";
    this.drawCanvas();
    this.renderDrawer();
  }

  openReviewer2Drawer() {
    this.state.drawerMode = "reviewer2";
    this.renderDrawer();
  }

  async triggerOptionalAiSynthesis() {
    if (!this.state.corpus || !this.state.offlineGraph) return;
    const cfg = await this.plugin.resolveLlmConfig();
    if (!Core.isLocalLLM(cfg) && !cfg.apiKey) {
      new Notice("Configure a BYOK API key (Gemini/Claude/OpenAI) or Local Ollama in Settings (auto-inherited from Taxonomy Triage if installed).");
      return;
    }
    const isEpoche = this.state.mode === "epoche";
    const promptObj = isEpoche
      ? Core.buildTrackBEpochePrompt({
          corpus: Core.stripObjectivesForEpoche(this.state.corpus),
          offlineGraph: this.state.offlineGraph,
          llmConfig: cfg,
        })
      : Core.buildTrackASynthesisPrompt({
          corpus: this.state.corpus,
          offlineGraph: this.state.offlineGraph,
          activeProfiles: this.state.activeProfiles,
          llmConfig: cfg,
        });

    const endpoint = cfg.provider === "openai" ? cfg.openaiBaseURL || cfg.baseURL : cfg.provider === "anthropic" ? "https://api.anthropic.com" : "https://generativelanguage.googleapis.com";
    openTctModal(new ConfirmLLMSynthesisModal(this.app, {
      providerLabel: `${cfg.provider} (${cfg.model})`,
      endpoint,
      trackLabel: isEpoche ? "Track B: Epoché Blind-Spot" : "Track A: Objective-Guided",
      atomCount: promptObj.packet.atoms.length,
      charCount: promptObj.packet.usedChars,
      onConfirm: async () => {
        const notice = new Notice(`Running ${isEpoche ? "Track B Epoché" : "Track A"} verified synthesis...`, 0);
        try {
          const raw = await this.plugin.callLlmWithIrbGuard(cfg, promptObj);
          if (isEpoche) {
            this.state.trackB = Core.verifyTrackBResponse(raw, this.state.corpus, this.state.offlineGraph);
            new Notice(`Track B complete: ${this.state.trackB.emergentBridgeHypotheses.length} bridges, ${this.state.trackB.dialecticalTensions.length} tensions (${this.state.trackB.diagnostics.droppedUngroundedCount} ungrounded dropped).`);
          } else {
            this.state.trackA = Core.verifyTrackAResponse(raw, this.state.corpus, this.state.activeProfiles, this.state.offlineGraph);
            new Notice(`Track A complete: ${this.state.trackA.evidenceMatrix.length} matrix cells, ${this.state.trackA.contradictions.length} clashes verified.`);
          }
          this.renderAll();
          this.plugin.playStudioFocusChime();
        } catch (err) {
          new Notice(`AI synthesis failed: ${err && err.message ? err.message : String(err)}`);
        } finally {
          notice.hide();
        }
      },
    }), this.contentEl);
  }

  // ── Right Dual-Quote Provenance Drawer Rendering ──────────────────────────

  formatCleanMethodAndPageMeta(mp, rawPageLabel) {
    const parts = [];
    if (mp && typeof mp === "object") {
      const dm = Core.formatStudyDesignMeta ? Core.formatStudyDesignMeta(mp.designClass) : null;
      const cleanDesign = dm && !dm.isEmpty
        ? dm.label
        : (mp.designClass && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(String(mp.designClass).trim())
            ? String(mp.designClass).trim()
            : "");
      if (cleanDesign) {
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (mp.sampleN) {
        parts.push(`N=${mp.sampleN}`);
      }
    }
    const cleanPg = Core.normalizeExtractedPageLabel
      ? Core.normalizeExtractedPageLabel(rawPageLabel)
      : String(rawPageLabel || "").trim();
    if (cleanPg) {
      parts.push(`p. ${cleanPg}`);
    }
    return parts.join(" · ");
  }

  formatCleanPaperHeaderMeta(mp, sm) {
    const parts = [];
    if (mp && typeof mp === "object") {
      const rawPar = String(mp.paradigm || "").trim();
      const dm = Core.formatStudyDesignMeta ? Core.formatStudyDesignMeta(mp.designClass) : null;
      const cleanPar = rawPar && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(rawPar)
        ? rawPar
        : (dm && !dm.isEmpty && dm.paradigm ? dm.paradigm : "");
      const cleanDesign = dm && !dm.isEmpty
        ? dm.fullLabel || dm.label
        : (mp.designClass && !/^(?:unknown|unclassified|unspecified|none|null)$/i.test(String(mp.designClass).trim())
            ? String(mp.designClass).trim()
            : "");
      if (cleanPar && cleanDesign && cleanPar.toLowerCase() !== cleanDesign.toLowerCase()) {
        parts.push(cleanPar);
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (cleanDesign) {
        parts.push(`${cleanDesign}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (cleanPar) {
        parts.push(`${cleanPar}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}`);
      } else if (mp.sampleN) {
        parts.push(`N=${mp.sampleN}`);
      }
    }
    if (sm && typeof sm === "object") {
      parts.push(`Betweenness ${sm.betweenness || 0}`);
      parts.push(`Maverick ${sm.maverickScore || 0}`);
    }
    return parts.join(" · ");
  }

  renderQuoteCard(parent, atom, source) {
    const card = parent.createDiv({ cls: "tct-card tct-quote-card" });
    setCssVar(card, "--tct-slot-border", atom.slotHex || "#2ea8e5");
    const meta = card.createDiv({ cls: "tct-quote-meta" });
    const left = meta.createSpan({ cls: "tct-legend-item" });
    appendSwatchDot(left, atom.slotHex);
    left.createEl("strong", { text: `${atom.slotName} · ${source ? source.displayAuthorYear : atom.citekey}` });
    const mp = source && source.methodProfile;
    const cleanPg = Core.normalizeExtractedPageLabel
      ? Core.normalizeExtractedPageLabel(atom.pageLabel)
      : String(atom.pageLabel || "").trim();
    const rightMetaTxt = this.formatCleanMethodAndPageMeta(mp, cleanPg);
    if (rightMetaTxt) {
      meta.createSpan({ text: rightMetaTxt });
    }

    // Verbatim quote (underlining anchorSubphrase cleanly with border-bottom class, never text-decoration)
    const qEl = card.createDiv({ cls: "tct-quote-text" });
    const q = atom.verbatimQuote || "";
    const sub = atom.anchorSubphrase || "";
    const idx = sub ? q.indexOf(sub) : -1;
    if (idx >= 0) {
      qEl.appendText(`"${q.slice(0, idx)}`);
      const hi = qEl.createSpan({ cls: "tct-anchor-hl", text: sub });
      setCssVar(hi, "--tct-slot-border", atom.slotHex);
      qEl.appendText(`${q.slice(idx + sub.length)}"`);
    } else {
      qEl.textContent = `"${q}"`;
    }

    if (atom.aiRationale || atom.userComment) {
      card.createDiv({
        cls: "setting-item-description",
        text: [atom.userComment ? `Note: ${atom.userComment}` : "", atom.aiRationale ? `[AI] ${atom.aiRationale}` : ""].filter(Boolean).join(" · "),
      });
    }

    // Attached Intra-Paper Author Caveat (Guard 5b)
    if (atom.qualifyingAtomIds && atom.qualifyingAtomIds.length && this.state.corpus) {
      const cavAtom = this.state.corpus.atoms.find((a) => a.atomId === atom.qualifyingAtomIds[0]);
      if (cavAtom) {
        const cav = card.createDiv({ cls: "tct-caveat-box" });
        cav.createEl("strong", { text: `⚠️ Author Caveat Attached (p. ${cavAtom.pageLabel || "?"}): ` });
        cav.appendText(`"${cavAtom.verbatimQuote}"`);
      }
    }

    // Unbroken Dual Jump Buttons ([📄 Open PDF | ⧉] + [📝 Open Note | ⧉])
    const actions = card.createDiv({ cls: "tct-card-actions" });
    const pdfUri = this.plugin.resolveBestPdfUri(atom, source);
    if (pdfUri) {
      const isDemoJump = this.plugin.isDemoUriOrAtom(pdfUri, atom, source);
      const pdfBtn = actions.createEl("button", {
        type: "button",
        cls: "tct-btn tct-btn-sm",
        text: `📄 Open PDF${cleanPg ? ` (p. ${cleanPg})` : ""}`,
      });
      setObsTip(
        pdfBtn,
        isDemoJump
          ? "Preview bundled Starter Demo passage (no local Zotero PDF for synthetic demo papers)"
          : `Jump directly to highlighted annotation: ${pdfUri}`
      );
      pdfBtn.addEventListener("click", () => this.plugin.openExternalUri(pdfUri, { atom, source, view: this, newWindow: false }));
      if (!isDemoJump && PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
        PipelineGuideUI.pairButtonWithDualOpenPopout(pdfBtn, {
          winTip: `Open PDF${cleanPg ? ` (p. ${cleanPg})` : ""} in a floating Zotero Desk Reader window`,
          onNewWindowOpen: () => this.plugin.openExternalUri(pdfUri, { atom, source, view: this, newWindow: true }),
        });
      }
    }
    if (atom.locator?.notePath) {
      const noteBtn = actions.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "📝 Open Note" });
      setObsTip(
        noteBtn,
        this.plugin.settings.noteOpenMode !== "full"
          ? `Open clean individual note for this passage (auto-extracts child notes from monolithic ZotFlow files without touching the original)`
          : `Open ${atom.locator.notePath}${atom.locator.lineStart ? ` at line ${atom.locator.lineStart}` : ""}`
      );
      noteBtn.addEventListener("click", () => this.plugin.openNoteAtAtom(atom, source, { newWindow: false }));
      if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
        PipelineGuideUI.pairButtonWithDualOpenPopout(noteBtn, {
          winTip: `Open ${atom.locator.notePath}${atom.locator.lineStart ? ` at line ${atom.locator.lineStart}` : ""} in a floating pop-out window`,
          onNewWindowOpen: () => this.plugin.openNoteAtAtom(atom, source, { newWindow: true }),
        });
      }
    }
  }

  isConstellationDeliverableStaged(deliverableId) {
    if (!deliverableId || !PipelineGuideUI || typeof PipelineGuideUI.getObsidianShareKitCartStore !== "function") {
      return false;
    }
    try {
      const shareStore = PipelineGuideUI.getObsidianShareKitCartStore(this.app);
      const items = (shareStore && Array.isArray(shareStore.items) && shareStore.items) || [];
      return items.some((it) => it && (it.id === deliverableId || it.path === deliverableId));
    } catch (_) {
      return false;
    }
  }

  syncConstellationShareToggleBtn(btn, deliverableId, unloadedTip) {
    if (!btn) return;
    const staged = this.isConstellationDeliverableStaged(deliverableId);
    btn.classList.add("aa-share-toggle-btn");
    btn.classList.toggle("is-loaded-toggle", staged);
    btn.setAttribute("aria-pressed", staged ? "true" : "false");
    btn.textContent = staged ? "✓ Share Kit" : "🎁 + Share Kit";
    setObsTip(
      btn,
      staged
        ? "Loaded in Colleague Share Kit (🛒 Mode 1) — Click again to unload (Shift+Click to open drawer)"
        : `${unloadedTip} (Shift+Click to open drawer)`
    );
  }

  async toggleConstellationDeliverableInShareKit({ id, title, fileName, content, sourceEl, openDrawer = false, unloadedTip = "" }) {
    if (!PipelineGuideUI) return;
    const hostDoc = (sourceEl && sourceEl.ownerDocument) || getDoc(this.containerEl);
    if (this.isConstellationDeliverableStaged(id)) {
      if (openDrawer && typeof PipelineGuideUI.openCaptureCartDrawer === "function") {
        PipelineGuideUI.openCaptureCartDrawer(this.app, {
          compartment: "share",
          targetDoc: hostDoc,
          sourcePluginId: "taxonomy-constellation",
          sourcePluginName: "Taxonomy Constellation",
        });
        return;
      }
      if (typeof PipelineGuideUI.unstageUniversalShareKitAssets === "function") {
        PipelineGuideUI.unstageUniversalShareKitAssets(this.app, [id]);
      }
      this.syncConstellationShareToggleBtn(sourceEl, id, unloadedTip);
      if (typeof PipelineGuideUI.showWindowAwareNotice === "function") {
        PipelineGuideUI.showWindowAwareNotice(hostDoc, `Unloaded ${fileName} from Colleague Share Kit.`);
      }
      return;
    }
    if (typeof PipelineGuideUI.stageUniversalShareKitAssets !== "function") return;
    let scrubbed = String(content || "");
    if (this.plugin && typeof this.plugin.getFailClosedIrbExportScrubber === "function") {
      const scrubber = await this.plugin.getFailClosedIrbExportScrubber();
      if (scrubber) scrubbed = scrubber.scrubStr(scrubbed);
    }
    await PipelineGuideUI.stageUniversalShareKitAssets(
      this.app,
      [
        {
          id,
          title,
          fileName,
          ext: ".md",
          category: "L3 Constellation Synthesis (.md)",
          stageId: "l3",
          content: scrubbed,
          virtualTextContent: scrubbed,
          sizeBytes: scrubbed.length,
        },
      ],
      {
        openCartDrawer: Boolean(openDrawer),
        sourceEl: sourceEl || this.containerEl,
        targetDoc: hostDoc,
        sourceLabel: "Taxonomy Constellation",
        stageId: "l3",
      }
    );
    this.syncConstellationShareToggleBtn(sourceEl, id, unloadedTip);
    if (!openDrawer && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
      PipelineGuideUI.showWindowAwareNotice(hostDoc, `🎁 Staged ${fileName} in Colleague Share Kit!`);
    }
  }

  resolveActiveDetailTabMeta() {
    const pref = this.state.drawerMode;
    const order = [pref, this.state.lastDetailKind, "node", "edge", "serendipity", "ghost"];
    for (const kind of order) {
      if (kind === "edge" && this.state.selectedEdgeId) {
        return { id: "edge", label: "⚡ Arc", clear: () => { this.state.selectedEdgeId = null; if (this.state.lastDetailKind === "edge") this.state.lastDetailKind = null; } };
      }
      if (kind === "node" && this.state.selectedSourceId) {
        return { id: "node", label: "📄 Paper", clear: () => { this.state.selectedSourceId = null; if (this.state.lastDetailKind === "node") this.state.lastDetailKind = null; } };
      }
      if (kind === "serendipity" && this.state.serendipityRoll) {
        return { id: "serendipity", label: "🎲 Dice", clear: () => { this.state.serendipityRoll = null; if (this.state.lastDetailKind === "serendipity") this.state.lastDetailKind = null; } };
      }
      if (kind === "ghost" && this.state.selectedGhostId) {
        return { id: "ghost", label: "👻 Pillar", clear: () => { this.state.selectedGhostId = null; if (this.state.lastDetailKind === "ghost") this.state.lastDetailKind = null; } };
      }
    }
    return null;
  }

  renderDrawerMasterTabs(el) {
    const mode = this.state.drawerMode || "overview";
    if (mode === "edge" || mode === "node" || mode === "serendipity" || mode === "ghost") {
      this.state.lastDetailKind = mode;
    }
    const tabBar = el.createDiv({ cls: "tct-drawer-tabs", attr: { role: "tablist" } });
    const baseTabs = [
      { id: "overview", label: "⊞ Overview", tip: "Epistemic Readiness Annunciator, Toulmin Stance Map & Top Discovery Arcs" },
      { id: "reviewer2", label: "🦉 Rev #2", tip: "Reviewer #2 — Deterministic Methodological Stress-Test & Hostile Referee Defense" },
      { id: "drift", label: "⏳ Drift", tip: "Chronological Paradigm Drift across publication eras" },
    ];
    for (const tb of baseTabs) {
      const btn = tabBar.createEl("button", {
        type: "button",
        cls: `tct-drawer-tab${mode === tb.id ? " is-active" : ""}`,
        text: tb.label,
        attr: { role: "tab", "aria-selected": mode === tb.id ? "true" : "false" },
      });
      setObsTip(btn, tb.tip);
      btn.addEventListener("click", () => {
        this.state.drawerMode = tb.id;
        this.renderDrawer();
      });
    }
    const detailMeta = this.resolveActiveDetailTabMeta();
    if (detailMeta) {
      const isDetailActive = mode === detailMeta.id;
      const wrap = tabBar.createDiv({ cls: `tct-drawer-tab is-detail${isDetailActive ? " is-active" : ""}` });
      const lblBtn = wrap.createEl("button", {
        type: "button",
        cls: "tct-drawer-tab-lbl-btn",
        text: detailMeta.label,
        attr: { role: "tab", "aria-selected": isDetailActive ? "true" : "false" },
      });
      lblBtn.addEventListener("click", () => {
        this.state.drawerMode = detailMeta.id;
        this.state.lastDetailKind = detailMeta.id;
        this.renderDrawer();
      });
      const xBtn = wrap.createEl("button", { type: "button", cls: "tct-drawer-tab-x", text: "×" });
      setObsTip(xBtn, "Close detail tab and return to Corpus Overview");
      xBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        detailMeta.clear();
        if (this.state.drawerMode === detailMeta.id) {
          this.state.drawerMode = "overview";
        }
        this.drawCanvas();
        this.renderDrawer();
      });
    }
  }

  renderDrawer() {
    const el = this.drawerEl;
    if (!el || !this.state.corpus || !this.state.offlineGraph) return;
    el.empty();
    this.renderDrawerMasterTabs(el);

    const { corpus, offlineGraph } = this.state;
    const srcById = new Map(corpus.sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(corpus.atoms.map((a) => [a.atomId, a]));

    // ── MODE 1: EDGE SELECTED (Dual-Quote Provenance Inspector) ──
    if (this.state.drawerMode === "edge" && this.state.selectedEdgeId) {
      const edge = (offlineGraph.discoveryEdges || []).find((e) => e.edgeId === this.state.selectedEdgeId);
      if (edge) {
        const head = el.createDiv({ cls: "tct-drawer-head" });
        head.createEl("h3", { cls: "tct-drawer-title", text: edge.title });
        head.createSpan({ cls: "tct-pill", text: edge.isInvisible ? "INVISIBLE ARC" : "CITED" });

        // Methodological & Temporal Guard Chips
        const chips = el.createDiv({ cls: "tct-header-group" });
        if (edge.parity && edge.parity.badge) chips.createSpan({ cls: "tct-pill is-warn", text: edge.parity.badge });
        if (edge.temporal && edge.temporal.badge) chips.createSpan({ cls: "tct-pill is-warn", text: edge.temporal.badge });
        if (edge.jingleWarning) chips.createSpan({ cls: "tct-pill is-warn", text: `⚠️ Term Polysemy Check ("${edge.pivotB}")` });

        // Edge Stance Badge (Wave 9)
        const stanceInfo = Core.classifyEdgeStance(edge);
        const sRow = el.createDiv({ cls: "tct-stance-pills" });
        const sPill = sRow.createSpan({ cls: "tct-pill" });
        appendSwatchDot(sPill, stanceInfo.color);
        sPill.createSpan({ text: `STANCE · ${stanceInfo.label}` });

        // "Why Flat Embeddings Miss This" strip
        const contrast = el.createDiv({ cls: "tct-contrast-strip" });
        contrast.createEl("strong", { text: "Why Flat Embeddings Miss This: " });
        contrast.appendText(
          edge.kind === "manual-link"
            ? `Human-curated cross-PDF annotation link (${edge.relation || "Related"}) verified across exact highlight anchors.`
            : edge.kind === "contradicts" || edge.kind === "friction"
            ? "Cosine similarity groups both papers together under shared topic words without detecting opposite epistemic polarity or comparing Slot 6 Methods."
            : edge.kind === "swanson-abc"
            ? `Zero shared citations between clusters—offline Louvain + Swanson A-B-C uncovers shared pivot "${edge.pivotB}" linking "${edge.constructA}" and "${edge.constructC}".`
            : edge.kind === "gap-resolved" || edge.kind === "gap-partial"
            ? "Explicitly pairs an earlier Slot 7 Knowledge Gap against a newer Slot 4 Empirical Finding while enforcing chronological DAG order."
            : edge.summary
        );

        const atomA = edge.atomIdA ? atomById.get(edge.atomIdA) : null;
        const atomB = edge.atomIdB ? atomById.get(edge.atomIdB) : null;
        const srcA = srcById.get(edge.sourceA);
        const srcB = srcById.get(edge.sourceB);
        if (atomA) this.renderQuoteCard(el, atomA, srcA);
        if (atomB) this.renderQuoteCard(el, atomB, srcB);

        // Expandable Slot 6 Methodological Comparison Block
        if (srcA && srcB) {
          const det = el.createEl("details", { cls: "tct-card" });
          if (edge.kind === "contradicts" || edge.kind === "friction") det.open = true;
          const sum = det.createEl("summary");
          appendSwatchDot(sum, "#9956BE");
          sum.appendText(" Slot 6 Methodological Comparison");
          det.createDiv({
            cls: "setting-item-description",
            text: `${srcA.displayAuthorYear}: ${this.formatCleanPaperHeaderMeta(srcA.methodProfile, null) || "Method profile unspecified"}`,
          });
          det.createDiv({
            cls: "setting-item-description",
            text: `${srcB.displayAuthorYear}: ${this.formatCleanPaperHeaderMeta(srcB.methodProfile, null) || "Method profile unspecified"}`,
          });
        }

        // 1-Click Action Bar
        const bar = el.createDiv({ cls: "tct-card-actions" });
        const insBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "📌 Insert Dialectical Pair" });
        insBtn.addEventListener("click", () => this.plugin.insertDialecticalPairInActiveNote(edge, corpus, insBtn));

        const safeSlug = String(edge.edgeId || "pair").replace(/[^a-zA-Z0-9_-]+/g, "_");
        const pairDelivId = `virtual:constellation-pair:${safeSlug}`;
        const pairTip = "Stage this dual-quote Dialectical Pair (.md) in Colleague Share Kit (🛒 Mode 1)";
        const sharePairBtn = bar.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm tct-share-kit-btn aa-share-toggle-btn" });
        this.syncConstellationShareToggleBtn(sharePairBtn, pairDelivId, pairTip);
        sharePairBtn.addEventListener("click", (ev) => {
          const md = Core.formatDialecticalPairCalloutMD(edge, corpus);
          void this.toggleConstellationDeliverableInShareKit({
            id: pairDelivId,
            title: `Dialectical Pair — ${edge.title || safeSlug}`,
            fileName: `Dialectical_Pair_${safeSlug}.md`,
            content: md,
            sourceEl: sharePairBtn,
            openDrawer: Boolean(ev && ev.shiftKey),
            unloadedTip: pairTip,
          });
        });

        const hydBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "⚓ Persist ^block Anchors" });
        hydBtn.addEventListener("click", () => this.plugin.hydrateAtomsInVault([atomA, atomB].filter(Boolean)));

        const relBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🔗 Zotero dc:relation" });
        relBtn.addEventListener("click", () => this.plugin.linkZoteroDcRelation(srcA, srcB));

        const copyBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📋 Copy APA Pair" });
        copyBtn.addEventListener("click", async () => {
          const txt = Core.formatDialecticalPairCalloutMD(edge, corpus);
          await this.plugin.copyToClipboard(txt, copyBtn);
          new Notice("Copied dual-quote APA dialectical pair callout to clipboard.");
        });
        return;
      }
    }

    // ── MODE 2: PAPER NODE SELECTED ──
    if (this.state.drawerMode === "node" && this.state.selectedSourceId) {
      const s = srcById.get(this.state.selectedSourceId);
      if (s) {
        const sm = offlineGraph.sourceMetrics[s.sourceId] || {};
        const head = el.createDiv({ cls: "tct-drawer-head" });
        head.createEl("h3", { cls: "tct-drawer-title", text: s.displayAuthorYear });
        if (sm.isMaverick) head.createSpan({ cls: "tct-pill is-warn", text: "★ MAVERICK" });
        else if (sm.isBroker) head.createSpan({ cls: "tct-pill is-good", text: "★ BROKER" });

        const info = el.createDiv({ cls: "tct-card" });
        info.createEl("strong", { text: s.title });
        info.createDiv({
          cls: "setting-item-description",
          text: this.formatCleanPaperHeaderMeta(s.methodProfile, sm),
        });
        if (s.mergedVariantIds && s.mergedVariantIds.length) {
          info.createSpan({ cls: "tct-pill", text: `📄 +${s.mergedVariantIds.length} Preprint Merged` });
        }
        const acts = info.createDiv({ cls: "tct-card-actions" });
        if (s.obsidian?.primaryNotePath) {
          const b = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "📝 Open Note" });
          setObsTip(
            b,
            this.plugin.settings.noteOpenMode !== "full"
              ? "Open individual note (or pick a single child note if this is a multi-note ZotFlow export)"
              : `Open ${s.obsidian.primaryNotePath}`
          );
          b.addEventListener("click", () => this.plugin.openPaperNoteSmart(s, { newWindow: false }));
          if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
            PipelineGuideUI.pairButtonWithDualOpenPopout(b, {
              winTip: `Open ${s.obsidian.primaryNotePath} in a floating pop-out window`,
              onNewWindowOpen: () => this.plugin.openPaperNoteSmart(s, { newWindow: true }),
            });
          }
        }
        if (s.zotero?.parentKey) {
          const b = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "📚 Open in Zotero" });
          b.addEventListener("click", () =>
            this.plugin.openExternalUri(`zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}`, { source: s, view: this })
          );
        }
        if (s.obsidian?.visualBookPaths?.length) {
          const vbPath = s.obsidian.visualBookPaths[0];
          const b = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm", text: "🎨 Visual Book" });
          setObsTip(b, `Open Visual Book (${vbPath})`);
          b.addEventListener("click", () => this.plugin.openVaultPath(vbPath, { newWindow: false }));
          if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
            PipelineGuideUI.pairButtonWithDualOpenPopout(b, {
              winTip: `Open Visual Book (${vbPath}) in a floating pop-out window`,
              onNewWindowOpen: () => this.plugin.openVaultPath(vbPath, { newWindow: true }),
            });
          }
        }

        const myAtoms = corpus.atoms.filter((a) => a.sourceId === s.sourceId);
        if (myAtoms.length) {
          el.createDiv({ cls: "tct-engraved-head", text: `CODED VERBATIM PASSAGES (${myAtoms.length})` });
        }
        for (const a of myAtoms) this.renderQuoteCard(el, a, s);
        return;
      }
    }

    // ── MODE 3: SERENDIPITY DICE FORCED COLLISION ──
    if (this.state.drawerMode === "serendipity" && this.state.serendipityRoll) {
      const roll = this.state.serendipityRoll;
      const head = el.createDiv({ cls: "tct-drawer-head" });
      head.createEl("h3", { cls: "tct-drawer-title", text: `🎲 ${roll.promptTitle}` });
      head.createSpan({ cls: "tct-pill", text: roll.crossCluster ? "CROSS-CLUSTER" : "UNCITED PAIR" });

      const box = el.createDiv({ cls: "tct-contrast-strip" });
      box.createEl("strong", { text: "Forced-Collision Prompt: " });
      box.appendText(roll.provocation);

      const atomA = atomById.get(roll.atomIdA);
      const atomB = atomById.get(roll.atomIdB);
      if (atomA) this.renderQuoteCard(el, atomA, srcById.get(roll.sourceA));
      if (atomB) this.renderQuoteCard(el, atomB, srcById.get(roll.sourceB));

      const acts = el.createDiv({ cls: "tct-card-actions" });
      const saveObjBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "🎯 Save as Research Objective" });
      saveObjBtn.addEventListener("click", () => this.plugin.saveCollisionAsResearchObjective(roll, corpus, this));

      const rollAgain = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🎲 Roll Another Pair" });
      rollAgain.addEventListener("click", () => this.triggerSerendipityDice());
      return;
    }

    // ── MODE 4: REVIEWER #2 STRESS-TEST PANEL ──
    if (this.state.drawerMode === "reviewer2") {
      const rev2 = offlineGraph.reviewer2 || Core.runReviewer2DeterministicAudit(corpus, offlineGraph);
      const head = el.createDiv({ cls: "tct-drawer-head" });
      head.createEl("h3", { cls: "tct-drawer-title", text: "🦉 Reviewer #2 Stress-Test" });
      head.createSpan({
        cls: `tct-pill ${rev2.fatalCount ? "is-fatal" : rev2.vulnerableCount ? "is-warn" : "is-good"}`,
        text: rev2.overallStatus.toUpperCase(),
      });

      for (const m of rev2.metrics || []) {
        const card = el.createDiv({ cls: "tct-card" });
        const row = card.createDiv({ cls: "tct-quote-meta" });
        const dotHex = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
        const left = row.createSpan({ cls: "tct-legend-item" });
        appendSwatchDot(left, dotHex);
        left.createEl("strong", { text: m.name });
        row.createSpan({ cls: `tct-pill ${m.severity === "fatal" ? "is-fatal" : m.severity === "vulnerable" ? "is-warn" : "is-good"}`, text: `${m.severity.toUpperCase()} · ${m.value}` });
        card.createDiv({ cls: "tct-quote-text", text: m.commentary });
      }

      const acts = el.createDiv({ cls: "tct-card-actions" });
      const aiRefBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "🔥 Hostile Referee AI Q&A" });
      aiRefBtn.addEventListener("click", () => this.runReviewer2Ai());
      const revSlug = this.plugin.safeScopeSlug ? this.plugin.safeScopeSlug(this.state) : "Corpus";
      const revDelivId = `virtual:constellation-rev2:${revSlug}`;
      const revTip = "Stage Synthesis & Reviewer #2 Referee Audit (.md) in Colleague Share Kit (🛒 Mode 1)";
      const shareRefBtn = acts.createEl("button", { type: "button", cls: "tct-btn tct-btn-sm tct-share-kit-btn aa-share-toggle-btn" });
      this.syncConstellationShareToggleBtn(shareRefBtn, revDelivId, revTip);
      shareRefBtn.addEventListener("click", (ev) => {
        const md = Core.formatSynthesisReportMD(this.state);
        void this.toggleConstellationDeliverableInShareKit({
          id: revDelivId,
          title: `Constellation & Reviewer #2 Audit (${corpus.scopeLabel || revSlug})`,
          fileName: `Constellation_Referee_Audit_${revSlug}.md`,
          content: md,
          sourceEl: shareRefBtn,
          openDrawer: Boolean(ev && ev.shiftKey),
          unloadedTip: revTip,
        });
      });
      const expRefBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📄 Export Audit (.md)" });
      expRefBtn.addEventListener("click", () => this.plugin.exportSynthesisReportMarkdown(this.state));

      if (this.state.reviewer2Ai && this.state.reviewer2Ai.questions.length) {
        el.createDiv({ cls: "tct-engraved-head", text: `HOSTILE REFEREE VERDICT · ${this.state.reviewer2Ai.overallVerdict}` });
        for (const q of this.state.reviewer2Ai.questions) {
          const qCard = el.createDiv({ cls: "tct-card" });
          qCard.createEl("strong", { text: q.question });
          qCard.createDiv({ cls: "setting-item-description", text: `Fortification: ${q.fortificationAction}` });
        }
      }
      return;
    }

    // ── MODE 4B: CHRONOLOGICAL PARADIGM DRIFT PANEL ──
    if (this.state.drawerMode === "drift") {
      const drift = offlineGraph.chronologicalDrift || { eras: [] };
      const head = el.createDiv({ cls: "tct-drawer-head" });
      head.createEl("h3", { cls: "tct-drawer-title", text: "⏳ Chronological Paradigm Drift" });
      head.createSpan({ cls: "tct-pill", text: `${(drift.eras || []).length} ERA${(drift.eras || []).length === 1 ? "" : "S"}` });

      if (!(drift.eras || []).length) {
        const emptyDrift = el.createDiv({ cls: "tct-card" });
        emptyDrift.createEl("strong", { text: "No multi-era publication drift detected yet" });
        emptyDrift.createDiv({
          cls: "setting-item-description",
          text: "Chronological Paradigm Drift compares recurring concepts across distinct publication eras (requires coded sources spanning multiple years). Click ⤢ on the year scrubber to inspect the Paradigm-Shift Timeline.",
        });
      }
      for (const era of drift.eras || []) {
        const card = el.createDiv({ cls: "tct-card" });
        const meta = card.createDiv({ cls: "tct-quote-meta" });
        meta.createEl("strong", { text: `${era.label} (${era.minYear}–${era.maxYear})` });
        meta.createSpan({ cls: "tct-pill", text: `${era.sourceCount} SOURCES` });
        card.createDiv({ cls: "setting-item-description", text: `Top constructs: ${(era.topConcepts || []).join(", ") || "—"}` });
      }
      if (drift.emergingConcepts?.length || drift.decliningConcepts?.length) {
        el.createDiv({ cls: "tct-engraved-head", text: "CONSTRUCT TRAJECTORY" });
        const chCard = el.createDiv({ cls: "tct-card" });
        if (drift.emergingConcepts?.length) chCard.createDiv({ cls: "setting-item-description", text: `↗ Emerging: ${drift.emergingConcepts.join(", ")}` });
        if (drift.decliningConcepts?.length) chCard.createDiv({ cls: "setting-item-description", text: `↘ Declining: ${drift.decliningConcepts.join(", ")}` });
      }
      return;
    }

    // ── MODE 5: DEFAULT CORPUS OVERVIEW & TOP DISCOVERIES ──
    if (this.state.drawerMode === "ghost" && this.state.selectedGhostId && this.state.snowballResult) {
      const gh = (this.state.snowballResult.candidates || []).find((c) => c.id === this.state.selectedGhostId);
      if (gh) {
        const ghHead = el.createDiv({ cls: "tct-drawer-head" });
        ghHead.createEl("h3", { cls: "tct-drawer-title", text: "👻 Missing Pillar Candidate" });
        ghHead.createSpan({ cls: "tct-pill is-good", text: `SCORE ${gh.pillarScore}` });
        const gCard = el.createDiv({ cls: "tct-card" });
        gCard.createEl("strong", { text: gh.title });
        gCard.createDiv({ cls: "setting-item-description", text: `${gh.authors} · ${gh.year || "n.d."} · ${gh.direction} · Cited ${gh.citedByCount}× · ${gh.seedLinksCount} seed(s) linked` });
        if (gh.doi) gCard.createDiv({ cls: "setting-item-description", text: `DOI: ${gh.doi}` });
        const gActs = gCard.createDiv({ cls: "tct-card-actions" });
        if (gh.oaPdfUrl) {
          const b = gActs.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "📄 Open OA PDF" });
          b.addEventListener("click", () => {
            const safeOa = String(gh.oaPdfUrl || "").trim();
            const w = b.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
            if (/^https?:\/\//i.test(safeOa) && w && typeof w.open === "function") w.open(safeOa, "_blank", "noopener,noreferrer");
          });
        }
        const backB = gActs.createEl("button", { cls: "tct-btn tct-btn-sm", text: "← Overview" });
        backB.addEventListener("click", () => { this.state.selectedGhostId = null; this.state.drawerMode = "overview"; this.drawCanvas(); this.renderDrawer(); });
        return;
      }
    }

    const head = el.createDiv({ cls: "tct-drawer-head" });
    head.createEl("h3", {
      cls: "tct-drawer-title",
      text: this.state.mode === "objective" ? "🎯 Track A: Corpus Overview" : this.state.mode === "epoche" ? "🔭 Track B: Epoché Discoveries" : "🌌 Unified Epistemic Overview",
    });
    head.createSpan({ cls: "tct-pill", text: `${corpus.sources.length} SOURCES` });

    // Avionics 4-Lamp Interactive Epistemic Annunciator Grid (100% Offline)
    const resolvedGaps = offlineGraph.gapMatches.filter((g) => g.status === "resolved").length;
    const partialGaps = offlineGraph.gapMatches.filter((g) => g.status === "partially-resolved").length;
    const openGaps = offlineGraph.gapMatches.filter((g) => g.status === "persistent-open-frontier").length;
    const r2 = offlineGraph.reviewer2 || { fatalCount: 0, vulnerableCount: 0 };
    const lampGrid = el.createDiv({ cls: "tct-annunciator-grid" });
    const toggleStanceLamp = (targetStance) => {
      this.state.stanceFilter = (this.state.stanceFilter || "all") === targetStance ? "all" : targetStance;
      this.drawCanvas();
      this.renderDrawer();
    };
    const lamps = [
      {
        kicker: "SWANSON BRIDGES",
        val: `${offlineGraph.swansonBridges.length} A–B–C arc${offlineGraph.swansonBridges.length === 1 ? "" : "s"}`,
        tone: offlineGraph.swansonBridges.length > 0 ? "gold" : "slate",
        active: this.state.stanceFilter === "swanson-bridge",
        tip: "Uncited cross-cluster Swanson A–B–C bridges — Click to filter canvas arcs",
        onClick: () => toggleStanceLamp("swanson-bridge"),
      },
      {
        kicker: "KNOWLEDGE GAPS",
        val: `${openGaps} open · ${resolvedGaps + partialGaps} linked`,
        tone: openGaps + resolvedGaps + partialGaps > 0 ? "fuchsia" : "slate",
        active: this.state.stanceFilter === "gap-resolution",
        tip: `${resolvedGaps} resolved · ${partialGaps} partial · ${openGaps} open frontiers — Click to filter Gap→Finding arcs`,
        onClick: () => toggleStanceLamp("gap-resolution"),
      },
      {
        kicker: "DIALECTICAL FRICTION",
        val: `${offlineGraph.frictionCandidates.length} clash${offlineGraph.frictionCandidates.length === 1 ? "" : "es"}`,
        tone: offlineGraph.frictionCandidates.length > 0 ? "amber" : "slate",
        active: this.state.stanceFilter === "contrasting",
        tip: "Empirical / theoretical friction pairs — Click to filter contrasting arcs",
        onClick: () => toggleStanceLamp("contrasting"),
      },
      {
        kicker: "MAVERICKS & AUDIT",
        val: `${offlineGraph.mavericks.length} mav · ${r2.fatalCount ? `${r2.fatalCount} fatal` : "healthy"}`,
        tone: r2.fatalCount > 0 ? "crimson" : offlineGraph.mavericks.length > 0 ? "violet" : "emerald",
        active: false,
        tip: "Open Reviewer #2 7-metric deterministic methodological stress test",
        onClick: () => this.openReviewer2Drawer(),
      },
    ];
    for (const lp of lamps) {
      const lBtn = lampGrid.createEl("button", {
        type: "button",
        cls: `tct-annunciator-lamp is-tone-${lp.tone}${lp.active ? " is-active" : ""}`,
        attr: { "aria-pressed": lp.active ? "true" : "false" },
      });
      const lTop = lBtn.createDiv({ cls: "tct-annunciator-top" });
      lTop.createSpan({ cls: "tct-annunciator-led" });
      lTop.createSpan({ cls: "tct-annunciator-kicker", text: lp.kicker });
      lBtn.createDiv({ cls: "tct-annunciator-val", text: lp.val });
      setObsTip(lBtn, lp.tip);
      lBtn.addEventListener("click", lp.onClick);
    }

    // Wave 9: Toulmin Argument & Stance Filter Map
    const toulmin = Core.buildToulminArgumentMap(corpus, offlineGraph);
    const toulDet = el.createEl("details", { cls: "tct-card tct-toulmin-card" });
    toulDet.open = true;
    toulDet.createEl("summary", {
      text: `⚖️ Toulmin & Stance Map (${toulmin.claims.length}C · ${toulmin.warrants.length}W · ${toulmin.rebuttals.length}R · ${toulmin.gaps.length}G)`,
    });
    const stanceTrack = toulDet.createDiv({ cls: "aa-edge-track is-amber tct-stance-track" });
    const stanceRow = stanceTrack.createDiv({ cls: "aa-edge-track-items tct-stance-pills" });
    const stanceDefs = [
      { id: "all", label: "All Edges" },
      { id: "supporting", label: "Supporting" },
      { id: "contrasting", label: "Contrasting" },
      { id: "gap-resolution", label: "Gap" },
      { id: "swanson-bridge", label: "Swanson" },
    ];
    for (const st of stanceDefs) {
      const sb = stanceRow.createEl("button", {
        type: "button",
        cls: `tct-btn tct-btn-sm${(this.state.stanceFilter || "all") === st.id ? " is-active" : ""}`,
        text: st.label,
      });
      sb.addEventListener("click", () => {
        this.state.stanceFilter = st.id;
        this.drawCanvas();
        this.renderDrawer();
      });
    }
    stanceTrack.createSpan({ cls: "aa-edge-track-kicker", text: "STANCE" });

    // Track A Lens Saturation Scorecard + AI Synthesis Scaffolds preview
    if (this.state.mode === "objective" && this.state.activeProfiles.length) {
      const sat = (this.state.trackA && this.state.trackA.lensSaturation) || Core.computeLensSaturationScorecard(corpus, this.state.activeProfiles, []);
      if (sat.length) {
        el.createDiv({ cls: "tct-engraved-head", text: "OBJECTIVE LENS SATURATION" });
        const scCard = el.createDiv({ cls: "tct-card" });
        for (const sr of sat) {
          const r = scCard.createDiv({ cls: "tct-quote-meta" });
          const l = r.createSpan({ cls: "tct-legend-item" });
          appendSwatchDot(l, sr.profileColor);
          l.createSpan({ cls: "tct-legend-label", text: `${sr.lensName} (${sr.distinctWorkCount} works)` });
          setObsTip(l, `${sr.lensName} (${sr.distinctWorkCount} works) — ${sr.status}`);
          r.createSpan({ cls: "tct-pill", text: sr.status });
        }
      }
    }

    if (this.state.mode === "objective" && this.state.trackA) {
      const ta = this.state.trackA;
      const convs = Array.isArray(ta.convergences) ? ta.convergences : [];
      const conts = Array.isArray(ta.contradictions) ? ta.contradictions : [];
      const scafs = Array.isArray(ta.thematicScaffolds) ? ta.thematicScaffolds : [];
      if (convs.length || conts.length || scafs.length) {
        const det = el.createEl("details", { cls: "tct-card" });
        det.open = true;
        det.createEl("summary", { text: `🎯 Track A AI Synthesis (${convs.length} conv · ${conts.length} clash · ${scafs.length} scaffold)` });
        for (const c of convs.slice(0, 4)) {
          const item = det.createDiv({ cls: "tct-quote-card" });
          item.createEl("strong", { text: c.title || c.theme || "Convergence" });
          if (c.claim || c.summary) item.createDiv({ cls: "setting-item-description", text: c.claim || c.summary });
        }
        for (const x of conts.slice(0, 4)) {
          const item = det.createDiv({ cls: "tct-quote-card" });
          item.createEl("strong", { text: `⚡ ${x.title || x.axis || "Contradiction"}` });
          if (x.claim || x.summary) item.createDiv({ cls: "setting-item-description", text: x.claim || x.summary });
        }
        for (const sc of scafs.slice(0, 3)) {
          const item = det.createDiv({ cls: "tct-quote-card" });
          item.createEl("strong", { text: `📑 ${sc.title || sc.heading || "Thematic Scaffold"}` });
          for (const sec of (sc.sections || []).slice(0, 5)) {
            item.createDiv({ cls: "setting-item-description", text: `• ${sec.heading || sec.title || "Section"} (${(sec.atomIds || []).length} atoms)` });
          }
        }
      }
    }

    if (this.state.mode === "epoche" && this.state.trackB) {
      const tb = this.state.trackB;
      const groups = [
        ["Emergent Bridge Hypotheses", tb.emergentBridgeHypotheses || []],
        ["Dialectical Tensions", tb.dialecticalTensions || []],
        ["Gap Frontier Verdicts", tb.gapFrontierVerdicts || []],
        ["Unclaimed Theses", tb.unclaimedTheses || []],
      ].filter(([, arr]) => arr.length > 0);
      if (groups.length) {
        const det = el.createEl("details", { cls: "tct-card" });
        det.open = true;
        const totalItems = groups.reduce((n, [, arr]) => n + arr.length, 0);
        det.createEl("summary", { text: `🔭 Track B Epoché AI Synthesis (${totalItems} verified)` });
        for (const [label, arr] of groups) {
          det.createEl("strong", { text: `${label} (${arr.length})` });
          for (const it of arr.slice(0, 4)) {
            const item = det.createDiv({ cls: "tct-quote-card" });
            item.createEl("strong", { text: it.title || it.label || it.hypothesis || label });
            const desc = it.rationale || it.summary || it.verdict || it.thesis || "";
            if (desc) item.createDiv({ cls: "setting-item-description", text: String(desc).slice(0, 260) });
          }
        }
      }
    }

    const actRow = el.createDiv({ cls: "tct-card-actions" });
    const openMatBtn = actRow.createEl("button", { cls: "tct-btn tct-btn-sm tct-matrix-btn", text: "⊞ Open Synthesis Matrix" });
    openMatBtn.addEventListener("click", () => this.plugin.openOrCreateSynthesisMatrixBase());
    if (!corpus.isDemo) {
      const hydBtn = actRow.createEl("button", { cls: "tct-btn tct-btn-sm", text: "💾 Hydrate .base Properties" });
      hydBtn.addEventListener("click", () => this.plugin.hydrateBaseFrontmatterProperties(this.state));
    }

    // Clickable Top Invisible-Line Discoveries
    const topEdges = this.getVisibleEdges().filter((e) => e.kind !== "direct-citation").slice(0, 8);
    if (topEdges.length) {
      el.createDiv({ cls: "tct-engraved-head", text: `DUAL-QUOTE DISCOVERY ARCS (${topEdges.length})` });
      for (const e of topEdges) {
        const row = el.createDiv({ cls: "tct-clickable-row" });
        const gram = Core.EDGE_VISUAL_GRAMMAR[e.kind] || Core.EDGE_VISUAL_GRAMMAR.converges;
        const h = row.createDiv({ cls: "tct-legend-item" });
        appendSwatchDot(h, gram.color);
        h.createEl("strong", { text: e.title });
        row.createSpan({ cls: "setting-item-description", text: e.summary });
        row.addEventListener("click", () => {
          this.state.selectedEdgeId = e.edgeId;
          this.state.selectedSourceId = null;
          this.state.drawerMode = "edge";
          this.drawCanvas();
          this.renderDrawer();
        });
      }
    }
  }

  async runReviewer2Ai() {
    const cfg = await this.plugin.resolveLlmConfig();
    if (!Core.isLocalLLM(cfg) && !cfg.apiKey) {
      new Notice("Configure an LLM key or Local Ollama in Settings to run Hostile Referee AI Q&A.");
      return;
    }
    const promptObj = Core.buildReviewer2Prompt({ corpus: this.state.corpus, offlineGraph: this.state.offlineGraph, llmConfig: cfg });
    const endpoint = cfg.provider === "openai" ? cfg.openaiBaseURL || cfg.baseURL : cfg.provider === "anthropic" ? "https://api.anthropic.com" : "https://generativelanguage.googleapis.com";
    openTctModal(new ConfirmLLMSynthesisModal(this.app, {
      providerLabel: `${cfg.provider} (${cfg.model})`,
      endpoint,
      trackLabel: "Reviewer #2 Defense Q&A",
      atomCount: Math.min(30, this.state.corpus.atoms.length),
      charCount: promptObj.user.length,
      onConfirm: async () => {
        const n = new Notice("Generating Reviewer #2 hostile referee questions...", 0);
        try {
          const raw = await this.plugin.callLlmWithIrbGuard(cfg, promptObj);
          this.state.reviewer2Ai = Core.verifyReviewer2Response(raw, this.state.corpus);
          this.renderDrawer();
          this.plugin.playStudioFocusChime();
          new Notice(`Reviewer #2 generated ${this.state.reviewer2Ai.questions.length} grounded defense questions.`);
        } catch (err) {
          new Notice(`Reviewer #2 AI failed: ${err && err.message ? err.message : String(err)}`);
        } finally {
          n.hide();
        }
      },
    }), this.drawerEl || this.contentEl);
  }
}

// ── Settings Tab w/ Suite Health Strip & Companion Credential Inheritance ───

class TaxonomyConstellationSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    const uhead = PipelineGuideUI.renderUnifiedHeader(containerEl, this.app, {
      variant: "modal",
      extraClass: "tct-settings-brand",
      titleClass: "tct-settings-brand-title",
      tone: "constellation",
      stageId: "l3",
      bentoSvg: renderConstellationLogoBentoSVG(getTctUiTheme(containerEl && containerEl.ownerDocument)),
      title: "Taxonomy Constellation",
      subtitle: "Epistemic graph synthesis, Nested Tag Tree, Citation Snowball & Advisor Briefs",
      rightClass: "tct-settings-brand-right",
    });
    const settingsBrandRight = uhead.rightEl;
    if (PipelineGuideUI && typeof PipelineGuideUI.appendBetaBadge === "function") {
      PipelineGuideUI.appendBetaBadge(settingsBrandRight, this.app, {
        sourcePluginId: "taxonomy-constellation",
        sourcePluginName: "Taxonomy Constellation Settings",
      });
    }
    if (PipelineGuideUI && typeof PipelineGuideUI.appendSuiteDoctorButton === "function") {
      PipelineGuideUI.appendSuiteDoctorButton(settingsBrandRight, this.app, {
        compact: true,
        sourcePluginId: "taxonomy-constellation",
        sourcePluginName: "Taxonomy Constellation Settings",
      });
    }
    const settingsGuideBtn = settingsBrandRight.createEl("button", { type: "button", cls: "aa-guide-icon-btn is-compact" });
    settingsGuideBtn.setAttribute("aria-label", "How to Read Your Constellation & 60-Second Interactive Demo");
    if (PipelineGuideUI && typeof PipelineGuideUI.mountGuideQuestionIcon === "function") {
      PipelineGuideUI.mountGuideQuestionIcon(settingsGuideBtn, 13);
    } else {
      settingsGuideBtn.textContent = "?";
    }
    setObsTip(settingsGuideBtn, "How to Read Your Constellation & 60-Second Interactive Demo");
    settingsGuideBtn.addEventListener("click", () => {
      openTctModal(new HowToReadConstellationModal(this.app, this.plugin, async () => {
        const view = await this.plugin.activateView(settingsGuideBtn);
        if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      }), settingsGuideBtn);
    });
    appendTctAporiaAtelierMark(settingsBrandRight, "Taxonomy Constellation Settings", { iconOnly: true });

    // Researcher Suite Health Strip (Zero-Fragmentation Companion Discovery)
    const status = this.plugin.getSuiteHealthStatus();
    const strip = containerEl.createDiv({ cls: "tct-suite-strip" });
    const top = strip.createDiv({ cls: "tct-suite-top" });
    const pills = top.createDiv({ cls: "tct-suite-pills" });
    for (const comp of status.companions) {
      const pill = pills.createSpan({ cls: `aa-lcd-readout tct-suite-lcd${comp.active ? " is-good" : ""}` });
      appendSwatchDot(pill, comp.active ? "#5FB236" : "#7E8386");
      pill.createSpan({ text: `${comp.label}${comp.version ? ` v${comp.version}` : ""}` });
      setObsTip(pill, comp.tooltip);
    }
    top.createSpan({
      cls: "tct-suite-provider",
      text: `AI Provider: ${status.providerSummary}`,
    });

    const acts = strip.createDiv({ cls: "tct-suite-actions" });
    const sparkleBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "✨" });
    setObsTip(
      sparkleBtn,
      this.plugin.isAtelierUnlocked()
        ? "Atelier Collector Mural Themes unlocked! (Click 5× or run Epoché to shimmer)"
        : "Aporia Atelier Studio (Easter egg: rapid-click 5× or run Epoché command!)"
    );
    sparkleBtn.addEventListener("click", () => {
      this.plugin.recordSparkleClick(strip, () => this.display());
    });

    const syncBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🔄 Sync Palette Across Suite" });
    setObsTip(syncBtn, "Synchronize your 9-slot semantic color palette across Note-Taker, Taxonomy Triage, and Constellation");
    syncBtn.addEventListener("click", async () => {
      const n = await this.plugin.syncPaletteAcrossSuite();
      new Notice(
        n > 0
          ? `Synced 9-slot semantic palette across ${n} companion plugin${n === 1 ? "" : "s"}.`
          : "Palette ready (install Taxonomy Note-Taker or Taxonomy Triage for cross-suite sync)."
      );
      this.display();
    });

    const presetBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📚 Discipline Presets" });
    setObsTip(presetBtn, "Browse 5 zero-PII starter Methodology Packs (Psychology, Qualitative Phenomenology, Legal/Policy, CS/HCI, Biomedical)");
    presetBtn.addEventListener("click", () => {
      this.plugin.openDisciplinePresetsModal(() => this.display());
    });

    const playBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🧪 Try 60-Second Live Playground" });
    setObsTip(playBtn, "Create & open a temporary CC-BY 4.0 sandbox note pre-loaded with 3 short academic paragraphs — zero downloads required");
    playBtn.addEventListener("click", async () => {
      await this.plugin.launchLivePlayground();
    });

    const tagSet = (setting, id) => {
      if (setting && setting.settingEl && id) setting.settingEl.dataset.settingId = id;
      return setting;
    };

    tagSet(new Setting(containerEl), "inheritTriageConfig")
      .setName("Inherit LLM provider, models & API keys from Taxonomy Triage")
      .setDesc("Automatically reuses your Taxonomy Triage secretStorage credentials and Research Objectives so you never enter keys twice.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.inheritTriageConfig).onChange(async (v) => {
          this.plugin.settings.inheritTriageConfig = v;
          await this.plugin.saveSettings();
          this.display();
        })
      );

    PipelineGuideUI.replaceSettingDropdownWithAvionicsSelect(
      tagSet(new Setting(containerEl), "provider")
        .setName("Optional AI Provider (Track A / Track B / Reviewer #2)")
        .setDesc("All local graph discovery runs 100% offline. Select a provider only if using optional AI synthesis."),
      (d) =>
        d
          .addOption("gemini", "Google Gemini (BYOK)")
          .addOption("anthropic", "Anthropic Claude (BYOK)")
          .addOption("openai", "OpenAI-Compatible / Local Ollama")
          .setValue(this.plugin.settings.provider)
          .onChange(async (v) => {
            this.plugin.settings.provider = v;
            await this.plugin.saveSettings();
          }),
      { app: this.app }
    );

    tagSet(new Setting(containerEl), "openaiBaseURL")
      .setName("OpenAI-Compatible / Local Ollama Base URL")
      .setDesc("Default: http://localhost:11434/v1 for local Ollama.")
      .addText((t) =>
        t.setValue(this.plugin.settings.openaiBaseURL).onChange(async (v) => {
          this.plugin.settings.openaiBaseURL = v.trim() || "http://localhost:11434/v1";
          await this.plugin.saveSettings();
        })
      );

    tagSet(new Setting(containerEl), "modelId")
      .setName("Model ID")
      .setDesc("Model used for optional synthesis when not inheriting from Taxonomy Triage.")
      .addText((t) =>
        t
          .setValue(
            this.plugin.settings.provider === "openai"
              ? this.plugin.settings.openaiModel
              : this.plugin.settings.provider === "anthropic"
              ? this.plugin.settings.anthropicModel
              : this.plugin.settings.geminiModel
          )
          .onChange(async (v) => {
            const clean = v.trim();
            if (this.plugin.settings.provider === "openai") this.plugin.settings.openaiModel = clean;
            else if (this.plugin.settings.provider === "anthropic") this.plugin.settings.anthropicModel = clean;
            else this.plugin.settings.geminiModel = clean;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Louvain Clustering Resolution (gamma)")
      .setDesc("Higher values split the corpus into finer topical sub-communities (default 1.0).")
      .addSlider((s) =>
        s.setLimits(0.6, 1.6, 0.1).setValue(this.plugin.settings.louvainResolution).setDynamicTooltip().onChange(async (v) => {
          this.plugin.settings.louvainResolution = v;
          await this.plugin.saveSettings();
        })
      );

    tagSet(new Setting(containerEl), "excludeArchivalSlot8")
      .setName("Exclude Slot 8 (Archival Context) from Empirical Claim Vectors")
      .setDesc("Recommended: keeps third-party background abstracts out of empirical contradiction & Swanson bridge vectors.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.excludeArchivalSlot8).onChange(async (v) => {
          this.plugin.settings.excludeArchivalSlot8 = v;
          await this.plugin.saveSettings();
        })
      );

    tagSet(new Setting(containerEl), "useZoteroDesk")
      .setName("Use Zotero Desk (Layer 0 Public API)")
      .setDesc("Preferred source for PDF highlights, child notes, Personal & Group collections, and in-tab PDF jumps when Zotero Desk is active.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.useZoteroDesk !== false).onChange(async (v) => {
          this.plugin.settings.useZoteroDesk = v;
          await this.plugin.saveSettings();
        })
      );

    tagSet(new Setting(containerEl), "enableZotFlowIdb")
      .setName("Read local ZotFlow annotation cache")
      .setDesc("Reads PDF highlights and child notes incrementally from a local ZotFlow cache with low memory usage when Zotero Desk is unavailable.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableZotFlowIdb).onChange(async (v) => {
          this.plugin.settings.enableZotFlowIdb = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName(`Enable Zotero 7–11 Local API (${resolveZoteroLocalApiBase(this.app)})`)
      .setDesc("Allows harvesting Zotero Collections directly when Zotero Desktop 7+ is running locally.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableZoteroLocalApi).onChange(async (v) => {
          this.plugin.settings.enableZoteroLocalApi = v;
          await this.plugin.saveSettings();
        })
      );

    PipelineGuideUI.replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Multi-note Literature Open Mode")
        .setDesc("When clicking Open Note on a monolithic ZotFlow file containing multiple concatenated child notes/annotations, automatically extract & open a clean individual .md file instead of the full multi-note dump (original ZotFlow file stays untouched; extracted files are skipped on re-scan so zero double-counting occurs)."),
      (d) =>
        d
          .addOption("individual", "Individual Extracted .md Note (Recommended)")
          .addOption("full", "Always Open Full Source Note")
          .setValue(this.plugin.settings.noteOpenMode || "individual")
          .onChange(async (v) => {
            this.plugin.settings.noteOpenMode = v === "full" ? "full" : "individual";
            await this.plugin.saveSettings();
          }),
      { app: this.app }
    );

    new Setting(containerEl)
      .setName("Individual Extracted Notes Folder")
      .setDesc("Vault folder where clean standalone child notes extracted from monolithic ZotFlow files are stored.")
      .addText((t) =>
        t.setValue(this.plugin.settings.individualNotesFolder || "_Constellation_Exports/Individual_Notes").onChange(async (v) => {
          this.plugin.settings.individualNotesFolder = v.trim() || "_Constellation_Exports/Individual_Notes";
          await this.plugin.saveSettings();
        })
      );

    tagSet(new Setting(containerEl), "outputFolder")
      .setName("Export Output Folder")
      .setDesc("Vault folder where Panoramic Murals (.excalidraw.md/.svg/.pdf), .base/.csv matrices, and HTML Advisor Briefs are saved.")
      .addText((t) =>
        t.setValue(this.plugin.settings.outputFolder).onChange(async (v) => {
          this.plugin.settings.outputFolder = v.trim() || "_Constellation_Exports";
          await this.plugin.saveSettings();
        })
      );

    PipelineGuideUI.replaceSettingDropdownWithAvionicsSelect(
      tagSet(new Setting(containerEl), "muralTheme")
        .setName("Panoramic Mural theme")
        .setDesc(
          this.plugin.isAtelierUnlocked()
            ? "Includes 4 unlocked Atelier Collector Mural themes (1890s Cyanotype, Illuminated Parchment, Swiss Bauhaus, Obsidian Synthwave)."
            : "Choose Auto, Dark, or Light (press Alt+Shift+E or rapid-click ✨ 5× to unlock 4 collector Atelier Mural themes)."
        ),
      (d) => {
        for (const [val, lbl] of this.plugin.getMuralThemeOptions({ currentTheme: this.plugin.settings.muralTheme })) {
          d.addOption(val, lbl);
        }
        d.setValue(this.plugin.settings.muralTheme || "auto").onChange(async (v) => {
          this.plugin.settings.muralTheme = v;
          await this.plugin.saveSettings();
        });
      },
      { app: this.app }
    );

    if (this.plugin.isAtelierUnlocked()) {
      new Setting(containerEl)
        .setName("Show Atelier Collector Mural themes")
        .setDesc("Display the 4 museum-grade Atelier themes in Panoramic Mural export pickers.")
        .addToggle((t) =>
          t.setValue(this.plugin.settings.showAtelierThemes !== false).onChange(async (v) => {
            this.plugin.settings.showAtelierThemes = v;
            const atelierIds = Core.ATELIER_THEME_IDS || ["cyanotype", "parchment", "bauhaus", "synthwave"];
            if (!v && atelierIds.includes(String(this.plugin.settings.muralTheme || "").toLowerCase())) {
              this.plugin.settings.muralTheme = "auto";
            }
            await this.plugin.saveSettings();
            this.plugin.propagateAtelierStateToSuite(true, v);
            this.display();
          })
        );
    }

    tagSet(new Setting(containerEl), "enableMilestoneShimmer")
      .setName("Milestone Constellation Shimmer (Swanson A-B-C bridge discovery)")
      .setDesc("Traces a subtle 2-second golden constellation shimmer and quiet scholarly aphorism when your corpus uncovers its first Swanson A-B-C bridge.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableMilestoneShimmer !== false).onChange(async (v) => {
          this.plugin.settings.enableMilestoneShimmer = v;
          await this.plugin.saveSettings();
        })
      );

    const chimeSetting = tagSet(new Setting(containerEl), "focusChimeEnabled")
      .setName("Studio Focus Chime on synthesis completion")
      .setDesc("Synthesizes a warm pure-WebAudio 2-note Rhodes pentatonic chord when optional AI synthesis completes (zero audio files; muted by default).");
    if (typeof chimeSetting.addButton === "function") {
      chimeSetting.addButton((b) =>
        b.setButtonText("▶ Preview Chime").onClick(() => {
          this.plugin.playStudioFocusChime({ force: true });
        })
      );
    }
    chimeSetting.addToggle((t) =>
      t.setValue(!!this.plugin.settings.focusChimeEnabled).onChange(async (v) => {
        this.plugin.settings.focusChimeEnabled = v;
        await this.plugin.saveSettings();
      })
    );
  }

  getSettingDefinitions() {
    return [
      { id: "inheritTriageConfig", name: "Inherit LLM provider, models & API keys from Taxonomy Triage", desc: "Reuse secretStorage credentials and Research Objectives.", type: "toggle" },
      { id: "provider", name: "Optional AI Provider", desc: "Gemini, Anthropic Claude, or OpenAI-Compatible / Local Ollama.", type: "dropdown" },
      { id: "openaiBaseURL", name: "OpenAI-Compatible / Local Ollama Base URL", desc: "Default: http://localhost:11434/v1.", type: "text" },
      { id: "modelId", name: "Model ID", desc: "Model used for optional synthesis when not inheriting.", type: "text" },
      { id: "muralTheme", name: "Panoramic Mural theme", desc: "Auto, Dark, Light, or unlocked Atelier Collector themes.", type: "dropdown" },
      { id: "excludeArchivalSlot8", name: "Exclude Slot 8 (Archival Context) from Empirical Claim Vectors", desc: "Keeps background abstracts out of empirical claim vectors.", type: "toggle" },
      { id: "useZoteroDesk", name: "Use Zotero Desk (Layer 0 Public API)", desc: "Prefer Zotero Desk for annotations, notes, collections, and in-tab PDF jumps.", type: "toggle" },
      { id: "enableZotFlowIdb", name: "Read local ZotFlow annotation cache", desc: "Reads PDF highlights and child notes incrementally from a local ZotFlow cache with low memory usage.", type: "toggle" },
      { id: "outputFolder", name: "Export Output Folder", desc: "Vault folder where Panoramic Murals, matrices, and HTML Advisor Briefs are saved.", type: "text" },
      { id: "enableMilestoneShimmer", name: "Milestone Constellation Shimmer", desc: "Golden shimmer on first Swanson A-B-C bridge.", type: "toggle" },
      { id: "focusChimeEnabled", name: "Studio Focus Chime", desc: "Pure-WebAudio Rhodes chord on optional AI synthesis completion.", type: "toggle" },
    ];
  }

  renderTab() {
    this.display();
  }

  getElementForDefinition(def) {
    if (!this.containerEl) return null;
    const defId = String((def && def.id) || "").trim();
    if (defId) {
      const byId = this.containerEl.querySelector(`.setting-item[data-setting-id="${defId.replace(/"/g, "")}"]`);
      if (byId) return byId;
    }
    const want = String((def && def.name) || "").trim().toLowerCase();
    if (!want) return null;
    const items = Array.from(this.containerEl.querySelectorAll(".setting-item"));
    let partial = null;
    for (const item of items) {
      const nameEl = item.querySelector(".setting-item-name");
      const txt = String((nameEl && nameEl.textContent) || "").trim().toLowerCase();
      if (!txt) continue;
      if (txt === want) return item;
      if (!partial && (txt.includes(want) || want.includes(txt))) partial = item;
    }
    return partial;
  }
}

// ── Native Obsidian Bases Custom View (Wave 8.2) ────────────────────────────

function resolveMatrixCycleMeta(fieldKey, rawVal) {
  const clean = String(rawVal || "").trim();
  if (!clean) return { label: "—", tone: "empty" };
  const low = clean.toLowerCase();
  if (low.includes("full_read") || low === "full read") return { label: "Full Read", tone: "emerald" };
  if (low.includes("targeted_skim") || low === "targeted skim") return { label: "Skim", tone: "cyan" };
  if (low.includes("parked")) return { label: "Parked", tone: "slate" };
  if (low === "included") return { label: "Included", tone: "emerald" };
  if (low === "screening") return { label: "Screening", tone: "cyan" };
  if (low === "excluded") return { label: "Excluded", tone: "crimson" };
  if (low === "supporting" || low === "confirming") return { label: "Supporting", tone: "emerald" };
  if (low === "contrasting" || low === "discrepant") return { label: "Contrasting", tone: "amber" };
  if (low === "methodological" || low === "extending") return { label: "Method.", tone: "cyan" };
  if (low === "neutral") return { label: "Neutral", tone: "slate" };
  return { label: clean.replace(/^\d+_/, "").replace(/_/g, " "), tone: "violet" };
}

function appendBasesBtnIcon(parent, iconName, fallbackChar = "") {
  const ico = parent.createSpan({ cls: "tct-bases-ico" });
  if (typeof setIcon === "function") {
    setIcon(ico, iconName);
  }
  if (!ico.firstChild && fallbackChar) {
    ico.textContent = fallbackChar;
  }
  return ico;
}

const SynthesisMatrixBasesView = BasesViewBase
  ? class SynthesisMatrixBasesView extends BasesViewBase {
      constructor(controller, containerEl, plugin) {
        super(controller);
        this.type = "taxonomy-synthesis-matrix";
        this.containerEl = containerEl;
        this.plugin = plugin;
        this.selectedCell = null;
        this._inspectorTabs = [];
        this._columnModeOverride = null;
        this._rowFilterOverride = null;
        this._lastConfigSig = "";
        this._compactOverride = null;
        this._noteHarvestCache = new Map();
        this._liveSynthesisCache = null;
        this._renderSeq = 0;
        this._topHeaderHostEl = null;
        this._cartUnbind = null;
        if (typeof this.register === "function") {
          this.register(() => {
            this._unbindCartListener();
            this._destroyTopHeader({ removeHost: true });
          });
        }
        if (
          typeof this.registerEvent === "function" &&
          this.app &&
          this.app.workspace &&
          typeof this.app.workspace.on === "function"
        ) {
          this.registerEvent(
            this.app.workspace.on("css-change", () => {
              this._renderMatrix();
            })
          );
        }
        this._bindCartListener();
      }

      _bindCartListener() {
        this._unbindCartListener();
        if (!PipelineGuideUI || typeof PipelineGuideUI.getObsidianCaptureCartStore !== "function") return;
        try {
          const store = PipelineGuideUI.getObsidianCaptureCartStore(this.app);
          if (store && store.listeners && typeof store.listeners.add === "function") {
            const fn = () => {
              this._syncShareKitToggleButtonState();
            };
            store.listeners.add(fn);
            this._cartUnbind = () => {
              try { store.listeners.delete(fn); } catch (_) {}
            };
          }
        } catch (_) {}
      }

      _unbindCartListener() {
        if (typeof this._cartUnbind === "function") {
          const fn = this._cartUnbind;
          this._cartUnbind = null;
          fn();
        }
      }

      _getShareDeliverableId(baseFile, columnMode) {
        const bp = (baseFile && baseFile.path) || "Synthesis_Matrix.base";
        return `virtual:constellation-synthesis-matrix:${bp}:${columnMode || "slots"}`;
      }

      _isShareDeliverableStaged(deliverableId) {
        if (!deliverableId || !PipelineGuideUI || typeof PipelineGuideUI.getObsidianShareKitCartStore !== "function") {
          return false;
        }
        try {
          const shareStore = PipelineGuideUI.getObsidianShareKitCartStore(this.app);
          const items = (shareStore && Array.isArray(shareStore.items) && shareStore.items) || [];
          return items.some((it) => it && (it.id === deliverableId || it.path === deliverableId));
        } catch (_) {
          return false;
        }
      }

      _syncShareKitToggleButtonState() {
        const btn = this._shareToggleBtnEl;
        const delivId = this._activeShareDeliverableId;
        if (!btn || !btn.isConnected || !delivId) return;
        const staged = this._isShareDeliverableStaged(delivId);
        btn.classList.toggle("is-loaded-toggle", staged);
        btn.setAttribute("aria-pressed", staged ? "true" : "false");
        if (this._shareToggleLblEl) {
          this._shareToggleLblEl.textContent = staged ? "✓ Share Kit" : "+ Share Kit";
        }
        setObsTip(
          btn,
          staged
            ? "Loaded in Colleague Share Kit (🛒 Mode 1) — Click to unload from cart"
            : "Stage this Synthesis Matrix lens as a clean Markdown table in Colleague Share Kit (🛒 Mode 1)"
        );
      }

      onunload() {
        this._unbindCartListener();
        this._destroyTopHeader({ removeHost: true });
        if (BasesViewBase && BasesViewBase.prototype && typeof BasesViewBase.prototype.onunload === "function") {
          BasesViewBase.prototype.onunload.call(this);
        }
      }

      _destroyTopHeader({ removeHost = false } = {}) {
        const host = this._topHeaderHostEl;
        if (!host) return;
        try {
          if (typeof host.querySelectorAll === "function") {
            const uheads = host.querySelectorAll(".aa-uhead");
            for (const u of uheads) {
              if (u && typeof u.__aaDestroyFloatingDock === "function") {
                u.__aaDestroyFloatingDock();
              }
            }
          }
          if (typeof host.empty === "function") host.empty();
          else while (host.firstChild) host.removeChild(host.firstChild);
        } catch (_) {}
        if (removeHost) {
          if (this._basesLeafContentEl && this._basesLeafContentEl.classList) {
            try { this._basesLeafContentEl.classList.remove("tct-bases-host-leaf"); } catch (_) {}
          }
          this._basesLeafContentEl = null;
          try {
            if (typeof host.remove === "function") host.remove();
            else if (host.parentNode) host.parentNode.removeChild(host);
          } catch (_) {}
          this._topHeaderHostEl = null;
        }
      }

      _resolveHostBasesContext() {
        const root = this.containerEl;
        const viewContentEl =
          root && typeof root.closest === "function" ? root.closest(".view-content") : null;
        let hostLeaf = null;
        let hostView = null;
        let baseFile = null;
        try {
          const ws = this.app && this.app.workspace;
          if (ws && typeof ws.iterateAllLeaves === "function" && root) {
            ws.iterateAllLeaves((leaf) => {
              if (hostLeaf) return;
              const v = leaf && leaf.view;
              const cEl = v && v.containerEl;
              if (cEl && typeof cEl.contains === "function" && cEl.contains(root)) {
                hostLeaf = leaf;
                hostView = v;
              }
            });
          }
          if (hostView && hostView.file instanceof TFile) {
            baseFile = hostView.file;
          } else if (this.controller && this.controller.file instanceof TFile) {
            baseFile = this.controller.file;
          }
        } catch (_) {}
        return { viewContentEl, hostLeaf, hostView, baseFile };
      }

      async _copyBaseFilePath(baseFile, sourceEl = null) {
        if (!baseFile || !baseFile.path) return false;
        const hostDoc = (sourceEl && sourceEl.ownerDocument) || (this.containerEl && this.containerEl.ownerDocument) || null;
        let copied = false;
        if (PipelineGuideUI && typeof PipelineGuideUI.copyTextInHostWindow === "function") {
          copied = await PipelineGuideUI.copyTextInHostWindow(sourceEl || this.containerEl, baseFile.path);
        }
        if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
          PipelineGuideUI.showWindowAwareNotice(
            hostDoc,
            copied ? `Copied path: ${baseFile.path}` : baseFile.path
          );
        } else {
          new Notice(copied ? `Copied path: ${baseFile.path}` : baseFile.path);
        }
        return copied;
      }

      async _revealBaseFileInExplorer(baseFile, sourceEl = null) {
        if (!baseFile) return;
        const hostDoc = (sourceEl && sourceEl.ownerDocument) || (this.containerEl && this.containerEl.ownerDocument) || null;
        try {
          const ws = this.app && this.app.workspace;
          let feLeaf = ws && typeof ws.getLeavesOfType === "function" ? (ws.getLeavesOfType("file-explorer") || [])[0] : null;
          if (!feLeaf && this.app && this.app.commands && typeof this.app.commands.executeCommandById === "function") {
            this.app.commands.executeCommandById("file-explorer:open");
            feLeaf = ws && typeof ws.getLeavesOfType === "function" ? (ws.getLeavesOfType("file-explorer") || [])[0] : null;
          }
          if (feLeaf) {
            if (ws && typeof ws.revealLeaf === "function") {
              await ws.revealLeaf(feLeaf);
            }
            if (feLeaf.view && typeof feLeaf.view.revealInFolder === "function") {
              feLeaf.view.revealInFolder(baseFile);
              focusRevealedTctLeaf(feLeaf, hostDoc, "File Explorer");
              if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
                PipelineGuideUI.showWindowAwareNotice(hostDoc, `Revealed ${baseFile.path} in File Explorer.`);
              }
              return;
            }
          }
        } catch (_) {}
        await this._copyBaseFilePath(baseFile, sourceEl);
      }

      onDataUpdated() {
        this._renderMatrix();
      }

      async _harvestFileCached(file) {
        if (!(file instanceof TFile)) return { slotCounts: {}, slotQuotes: {}, searchText: "" };
        const mtime = (file.stat && file.stat.mtime) || 0;
        const cached = this._noteHarvestCache.get(file.path);
        if (cached && cached.mtime === mtime) return cached.data;
        try {
          const text = await this.app.vault.cachedRead(file);
          const tax = typeof this.plugin.resolveActiveTaxonomy === "function" ? this.plugin.resolveActiveTaxonomy() : null;
          const slots = (tax && Array.isArray(tax.slots) && tax.slots.length ? tax.slots : Core.DEFAULT_SLOTS);
          const res = Core.harvestObsidianMarkdownNote(text, { path: file.path }, { taxonomy: slots });
          const slotCounts = {};
          const slotQuotes = {};
          for (const atom of res.atoms || []) {
            const sn = String(atom.slot || atom.slotNum || "");
            if (!sn) continue;
            slotCounts[sn] = (slotCounts[sn] || 0) + 1;
            if (!slotQuotes[sn]) slotQuotes[sn] = [];
            slotQuotes[sn].push({
              text: atom.verbatimQuote || atom.quote || atom.text || "",
              pageLabel: atom.pageLabel || (atom.locator && atom.locator.pageLabel) || "",
              line: (atom.locator && atom.locator.lineStart) || 0,
              userComment: atom.userComment || "",
              aiRationale: atom.aiRationale || "",
              zoteroPdfUri: (atom.backlinks && atom.backlinks.zoteroPdfUri) || "",
              zotflowUri: (atom.backlinks && atom.backlinks.zotflowUri) || "",
              zoteroSelectUri: (atom.backlinks && atom.backlinks.zoteroSelectUri) || "",
              zoteroAttachmentKey: (atom.locator && atom.locator.zoteroAttachmentKey) || "",
              zoteroAnnotationKey: (atom.locator && atom.locator.zoteroAnnotationKey) || "",
            });
          }
          const data = {
            slotCounts,
            slotQuotes,
            zotero: (res.source && res.source.zotero) || null,
            tags: Array.isArray(res.source && res.source.tags) ? res.source.tags.slice() : [],
            rawText: text,
            searchText: `${file.basename} ${(res.source && res.source.title) || ""} ${(text || "").slice(0, 1200)}`,
          };
          this._noteHarvestCache.set(file.path, { mtime, data });
          return data;
        } catch (_) {
          return { slotCounts: {}, slotQuotes: {}, zotero: null, tags: [], rawText: "", searchText: file.basename };
        }
      }

      _resolveLiveOfflineSynthesis(noteRecords, scopeLabel = "Synthesis Matrix") {
        if (!Array.isArray(noteRecords) || !noteRecords.length) {
          return { corpus: null, offlineGraph: null, inferredMap: {} };
        }
        const fp = noteRecords
          .map((r) => `${r.file.path}:${(r.file.stat && r.file.stat.mtime) || 0}`)
          .sort()
          .join("|");
        if (this._liveSynthesisCache && this._liveSynthesisCache.fp === fp) {
          return this._liveSynthesisCache;
        }
        try {
          const markdownNotes = [];
          for (const rec of noteRecords) {
            const content = String(rec.rawText || "");
            if (!content) continue;
            markdownNotes.push({ path: rec.file.path, content });
          }
          if (!markdownNotes.length) {
            const emptyRes = { fp, corpus: null, offlineGraph: null, inferredMap: {} };
            this._liveSynthesisCache = emptyRes;
            return emptyRes;
          }
          const tax = typeof this.plugin.resolveActiveTaxonomy === "function"
            ? this.plugin.resolveActiveTaxonomy()
            : { slots: Core.DEFAULT_SLOTS };
          const corpus = Core.harvestCorpus(
            { markdownNotes },
            {
              taxonomy: tax,
              scopeLabel,
              vaultName: this.app && this.app.vault && typeof this.app.vault.getName === "function" ? this.app.vault.getName() : "Vault",
              preferZotFlow: false,
            }
          );
          if (!corpus || !Array.isArray(corpus.sources) || !corpus.sources.length) {
            const emptyCorpusRes = { fp, corpus, offlineGraph: null, inferredMap: {} };
            this._liveSynthesisCache = emptyCorpusRes;
            return emptyCorpusRes;
          }
          const settings = (this.plugin && this.plugin.settings) || {};
          const offlineGraph = Core.analyzeCorpusOffline(corpus, {
            resolution: settings.louvainResolution || 1.0,
            excludeArchivalSlot8FromClaims: settings.excludeArchivalSlot8 !== false,
          });
          const inferredMap = typeof Core.buildFrontmatterHydrationMap === "function"
            ? Core.buildFrontmatterHydrationMap(corpus, offlineGraph)
            : {};
          const res = { fp, corpus, offlineGraph, inferredMap };
          this._liveSynthesisCache = res;
          return res;
        } catch (_) {
          return { fp, corpus: null, offlineGraph: null, inferredMap: {} };
        }
      }

      _selectOrToggleInspectorCell(tabSpec) {
        if (!tabSpec || !tabSpec.filePath || !tabSpec.colKey) return;
        const tabId = `${tabSpec.filePath}::${tabSpec.colKey}`;
        const curActiveId = this.selectedCell ? `${this.selectedCell.filePath}::${this.selectedCell.colKey}` : "";
        const existingIdx = this._inspectorTabs.findIndex((t) => `${t.filePath}::${t.colKey}` === tabId);
        if (curActiveId === tabId && existingIdx >= 0) {
          this._inspectorTabs.splice(existingIdx, 1);
          this.selectedCell = this._inspectorTabs.length ? this._inspectorTabs[this._inspectorTabs.length - 1] : null;
          return;
        }
        const entry = Object.assign({}, tabSpec);
        if (existingIdx >= 0) {
          this._inspectorTabs[existingIdx] = entry;
        } else {
          if (this._inspectorTabs.length >= 6) this._inspectorTabs.shift();
          this._inspectorTabs.push(entry);
        }
        this.selectedCell = entry;
      }

      async _cycleFrontmatterField(file, fieldKey, currentVal) {
        const nextVal = Core.nextMatrixFieldCycleValue(fieldKey, currentVal);
        if (typeof this.app.fileManager.processFrontMatter !== "function") return;
        const pgCore = (typeof AporiaPipelineGuideCore !== "undefined" ? AporiaPipelineGuideCore : (typeof globalThis !== "undefined" && globalThis.AporiaPipelineGuideCore)) || null;
        let aliasCleanList = [fieldKey];
        if (pgCore && typeof pgCore.listFrontmatterCandidateKeys === "function") {
          for (const fid of ["readingTier", "stance"]) {
            const cands = pgCore.listFrontmatterCandidateKeys(fid);
            if (cands.indexOf(fieldKey) !== -1) {
              aliasCleanList = cands;
              break;
            }
          }
        }
        await this.app.fileManager.processFrontMatter(file, (fm) => {
          for (const ak of aliasCleanList) {
            if (ak !== fieldKey && Object.prototype.hasOwnProperty.call(fm, ak)) delete fm[ak];
          }
          if (nextVal) fm[fieldKey] = nextVal;
          else delete fm[fieldKey];
        });
        this._renderMatrix();
      }

      _openFileInNewWindow(file) {
        if (!file || !this.app || !this.app.workspace) return;
        try {
          const leaf =
            typeof this.app.workspace.getLeaf === "function"
              ? this.app.workspace.getLeaf("window")
              : null;
          if (leaf && typeof leaf.openFile === "function") {
            void leaf.openFile(file);
            return;
          }
        } catch (_) {}
        this.app.workspace.openLinkText(file.path, "", true);
      }

      async _renderMatrix() {
        const seq = ++this._renderSeq;
        const root = this.containerEl;
        if (!root || !this.data) return;
        root.empty();
        const hostDoc = root.ownerDocument || (typeof document !== "undefined" ? document : null);
        const uiTheme = getTctUiTheme(hostDoc);
        const leafContentEl =
          typeof root.closest === "function"
            ? root.closest('.workspace-leaf-content[data-type="bases"], .workspace-leaf-content')
            : null;
        if (leafContentEl && leafContentEl.classList) {
          leafContentEl.classList.add("tct-bases-host-leaf");
          this._basesLeafContentEl = leafContentEl;
        }
        const wrap = root.createDiv({ cls: "tct-bases-matrix-root" });

        const { viewContentEl, hostView, baseFile } = this._resolveHostBasesContext();
        if (viewContentEl && typeof viewContentEl.querySelectorAll === "function") {
          for (const staleNative of viewContentEl.querySelectorAll(".tct-bases-native-uhead-host")) {
            try {
              for (const u of staleNative.querySelectorAll(".aa-uhead")) {
                if (u && typeof u.__aaDestroyFloatingDock === "function") u.__aaDestroyFloatingDock();
              }
              staleNative.remove();
            } catch (_) {}
          }
        }
        if (baseFile && this.plugin && typeof this.plugin.maybeUpgradeLegacyBaseFile === "function") {
          void this.plugin.maybeUpgradeLegacyBaseFile(baseFile);
        }

        const entries = this.data && Array.isArray(this.data.data) ? this.data.data : [];
        let cfgColumnMode = "slots";
        let cfgRowFilter = "all";
        let showAuditShield = true;
        let compactRows = false;
        try {
          const cfg = this.config;
          if (cfg && typeof cfg.get === "function") {
            cfgColumnMode = cfg.get("columnMode") || "slots";
            cfgRowFilter = cfg.get("rowFilter") || "all";
            showAuditShield = cfg.get("showAuditShield") !== false;
            compactRows = Boolean(cfg.get("compactRows"));
          }
        } catch (_) {}
        const cfgSig = `${cfgColumnMode}|${cfgRowFilter}`;
        if (cfgSig !== this._lastConfigSig) {
          this._lastConfigSig = cfgSig;
          this._columnModeOverride = null;
          this._rowFilterOverride = null;
        }
        const columnMode = this._columnModeOverride || cfgColumnMode;
        const activeRowFilter = this._rowFilterOverride || cfgRowFilter || "all";
        if (typeof this._compactOverride === "boolean") compactRows = this._compactOverride;
        if (compactRows) wrap.addClass("is-compact");

        const pgCore =
          (PipelineGuideUI && PipelineGuideUI.pipeCore) ||
          (typeof globalThis !== "undefined" && globalThis.AporiaPipelineGuideCore) ||
          null;
        const reg = typeof window !== "undefined" ? window.__researcherSuiteRegistry : null;
        const cpa = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("citation-provenance") : null;
        const tpt = this.app && this.app.plugins && this.app.plugins.plugins ? this.app.plugins.plugins["taxonomy-pdf-triage"] : null;
        const activeObjs = tpt && typeof tpt.getActiveObjectiveProfiles === "function"
          ? tpt.getActiveObjectiveProfiles()
          : (typeof this.plugin.resolveActiveProfiles === "function" ? this.plugin.resolveActiveProfiles() : []);
        const tax = typeof this.plugin.resolveActiveTaxonomy === "function" ? this.plugin.resolveActiveTaxonomy() : null;
        const slots = (tax && Array.isArray(tax.slots) && tax.slots.length ? tax.slots : Core.DEFAULT_SLOTS);

        const rawRows = [];
        const noteRecords = [];
        const fileByPath = new Map();
        for (const entry of entries) {
          const file = entry && entry.file;
          if (!(file instanceof TFile) || file.extension !== "md") continue;
          fileByPath.set(file.path, file);
          const fileCache = this.app.metadataCache.getFileCache(file) || {};
          const fm = fileCache.frontmatter || {};
          const harvested = await this._harvestFileCached(file);
          if (seq !== this._renderSeq) return;
          noteRecords.push({ file, rawText: harvested.rawText });
          const hist = cpa && typeof cpa.getLastAuditForFile === "function" ? cpa.getLastAuditForFile(file.path) : null;
          const fmSum = hist && hist.frontmatterSummary;
          const liveAudit = fmSum ? (pgCore && pgCore.readFrontmatterField ? pgCore.readFrontmatterField(fmSum, "auditStatus") : (fmSum.audit_status || fmSum.tct_audit)) : "";
          const fmAudit = pgCore && pgCore.readFrontmatterField ? pgCore.readFrontmatterField(fm, "auditStatus") : (fm.audit_status || fm.tct_audit);
          const ym = /\d{4}/.exec(String(fm.year || fm.date || ""));
          const mergedTags = [];
          const seenTagSet = new Set();
          const pushTag = (rawT) => {
            const cleanT = String(rawT || "").trim();
            if (!cleanT) return;
            const lowT = cleanT.toLowerCase();
            if (seenTagSet.has(lowT)) return;
            seenTagSet.add(lowT);
            mergedTags.push(cleanT);
          };
          if (Array.isArray(fm.tags)) fm.tags.forEach(pushTag);
          else if (typeof fm.tags === "string") fm.tags.split(/[,\s]+/).forEach(pushTag);
          if (Array.isArray(fileCache.tags)) fileCache.tags.forEach((t) => pushTag(t && t.tag));
          if (Array.isArray(harvested.tags)) harvested.tags.forEach(pushTag);
          const fmZotKey = String(fm.zotero_key || fm.zoteroKey || "").trim();
          const zoteroInfo =
            (harvested.zotero && harvested.zotero.parentKey ? harvested.zotero : null) ||
            (fmZotKey ? { libPath: String(fm.zotero_library_path || "library").trim() || "library", parentKey: fmZotKey } : harvested.zotero || null);
          rawRows.push({
            filePath: file.path,
            title: fm.title || file.basename,
            citekey: (pgCore && pgCore.readFrontmatterField ? pgCore.readFrontmatterField(fm, "citekey") : "") || fm.citationKey || fm.citekey || fm.citation_key || "",
            year: ym ? ym[0] : "",
            frontmatter: fm,
            zotero: zoteroInfo,
            tags: mergedTags,
            slotCounts: harvested.slotCounts,
            slotQuotes: harvested.slotQuotes,
            searchText: harvested.searchText,
            auditHealth: String(liveAudit || fmAudit || ""),
          });
        }

        const scopeLabel = (baseFile && baseFile.basename) || "Synthesis Matrix";
        const liveSynth = this._resolveLiveOfflineSynthesis(noteRecords, scopeLabel);
        let model = Core.buildBasesSynthesisMatrixModel(rawRows, {
          columnMode,
          rowFilter: activeRowFilter,
          slots,
          objectives: activeObjs,
          inferredMap: liveSynth.inferredMap,
        });
        let emptyPresetFallback = false;
        if (!model.rows.length && rawRows.length > 0 && activeRowFilter === "gaps_mavericks" && !this._rowFilterOverride) {
          emptyPresetFallback = true;
          model = Core.buildBasesSynthesisMatrixModel(rawRows, {
            columnMode,
            rowFilter: "all",
            slots,
            objectives: activeObjs,
            inferredMap: liveSynth.inferredMap,
          });
        }
        const s = model.summary;
        const codedSourcesCount = s.codedSourcesCount;

        // ── Top Unified Workspace Header (above Obsidian .bases-header toolbar) ──
        let topHeaderHost = this._topHeaderHostEl;
        if (viewContentEl) {
          if (!topHeaderHost || topHeaderHost.parentElement !== viewContentEl) {
            this._destroyTopHeader({ removeHost: true });
            topHeaderHost = hostDoc.createElement("div");
            topHeaderHost.className = "tct-brand-bar tct-bases-top-uhead-host";
            viewContentEl.insertBefore(topHeaderHost, viewContentEl.firstChild || null);
            this._topHeaderHostEl = topHeaderHost;
          } else {
            this._destroyTopHeader({ removeHost: false });
          }
          if (viewContentEl.firstChild !== topHeaderHost) {
            viewContentEl.insertBefore(topHeaderHost, viewContentEl.firstChild);
          }
        } else {
          this._destroyTopHeader({ removeHost: true });
          topHeaderHost = wrap.createDiv({ cls: "tct-brand-bar tct-bases-top-uhead-host is-inline-fallback" });
        }

        let lcdParent = null;
        if (PipelineGuideUI && typeof PipelineGuideUI.renderUnifiedHeader === "function") {
          const uhead = PipelineGuideUI.renderUnifiedHeader(topHeaderHost, this.app, {
            variant: "workspace",
            extraClass: "tct-brand-top tct-bases-top-uhead",
            logoClass: "tct-logo-graphic",
            titleClass: "tct-brand-title",
            rightClass: "tct-brand-right",
            dockClass: "tct-suite-dock",
            tone: "constellation",
            stageId: "l3",
            microLabel: "MATRIX",
            selfTarget: "synthesis-matrix",
            bentoSvg: renderSynthesisMatrixLogoBentoSVG(uiTheme),
            title: "Synthesis Matrix",
            theme: uiTheme,
            pathChip: baseFile && baseFile.path ? { path: baseFile.path, icon: "folder" } : null,
            navView: hostView || this,
          });
          if (uhead && uhead.logoHostEl) {
            if (typeof uhead.logoHostEl.empty === "function") uhead.logoHostEl.empty();
            else while (uhead.logoHostEl.firstChild) uhead.logoHostEl.removeChild(uhead.logoHostEl.firstChild);
            appendSafeTctLogoSvg(uhead.logoHostEl, renderSynthesisMatrixLogoBentoSVG(uiTheme));
          }
          const subrow = (uhead && uhead.subrowEl) || topHeaderHost.createDiv({ cls: "tct-bases-uhead-subrow" });
          subrow.addClass("tct-bases-uhead-subrow");
          const titleStack = (subrow && subrow.parentElement) || topHeaderHost;
          lcdParent = titleStack.createDiv({ cls: "tct-bases-uhead-telemetry-row" });

          const brandRight = uhead && uhead.rightEl;
          if (brandRight) {
            if (typeof PipelineGuideUI.appendBetaBadge === "function") {
              PipelineGuideUI.appendBetaBadge(brandRight, this.app, {
                sourcePluginId: "taxonomy-constellation",
                sourcePluginName: "Taxonomy Constellation",
              });
            }
            if (typeof PipelineGuideUI.appendSuiteDoctorButton === "function") {
              PipelineGuideUI.appendSuiteDoctorButton(brandRight, this.app, {
                compact: true,
                sourcePluginId: "taxonomy-constellation",
                sourcePluginName: "Taxonomy Constellation",
              });
            }
            const quickGuideBtn = brandRight.createEl("button", {
              type: "button",
              cls: "aa-guide-icon-btn is-compact",
            });
            quickGuideBtn.setAttribute("aria-label", "Open 4-Tab Synthesis Matrix Visual Studio Guide");
            if (typeof PipelineGuideUI.mountGuideQuestionIcon === "function") {
              PipelineGuideUI.mountGuideQuestionIcon(quickGuideBtn, 13);
            } else {
              quickGuideBtn.textContent = "?";
            }
            setObsTip(quickGuideBtn, "Open 4-Tab Synthesis Matrix Visual Studio Guide");
            quickGuideBtn.addEventListener("click", () => {
              if (PipelineGuideUI && typeof PipelineGuideUI.openStudioGuideModal === "function") {
                PipelineGuideUI.openStudioGuideModal(this.app, "synthesis-matrix", {
                  sourceEl: quickGuideBtn,
                  actions: [
                    {
                      label: "🌌 Constellation Graph Guide",
                      closeOnClick: true,
                      onClick: () => PipelineGuideUI.openStudioGuideModal(this.app, "taxonomy-constellation", { sourceEl: quickGuideBtn }),
                    },
                  ],
                });
                return;
              }
              openTctModal(
                new HowToReadConstellationModal(this.app, this.plugin, async () => {
                  const view = await this.plugin.activateView(quickGuideBtn);
                  if (view) {
                    view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
                  }
                }),
                quickGuideBtn
              );
            });
            appendTctAporiaAtelierMark(brandRight, "Synthesis Matrix", { iconOnly: true });

            const moreBtn = brandRight.createEl("button", {
              type: "button",
              cls: "tct-header-more-btn aa-ws-nav-btn",
            });
            moreBtn.setAttribute("aria-label", "More options");
            if (typeof setIcon === "function") setIcon(moreBtn, "more-vertical");
            else moreBtn.textContent = "⋮";
            setObsTip(moreBtn, "More options (file, view & pane actions)");
            moreBtn.addEventListener("click", (ev) => {
              const extraItems = [];
              if (baseFile) {
                extraItems.push(
                  {
                    title: "Reveal .base File in File Explorer",
                    icon: "folder-search",
                    onClick: () => {
                      void this._revealBaseFileInExplorer(baseFile, moreBtn);
                    },
                  },
                  {
                    title: "Copy .base File Path",
                    icon: "copy",
                    onClick: () => {
                      void this._copyBaseFilePath(baseFile, moreBtn);
                    },
                  }
                );
              }
              extraItems.push({
                title: "Open Interactive Taxonomy Constellation",
                icon: "sparkles",
                onClick: () => this.plugin.activateView(moreBtn),
              });
              const targetPaneView = hostView || this;
              if (typeof PipelineGuideUI.openWorkspaceMoreMenu === "function") {
                PipelineGuideUI.openWorkspaceMoreMenu(this.app, targetPaneView, ev, {
                  Menu: typeof Menu === "function" ? Menu : undefined,
                  anchorEl: moreBtn,
                  sourcePluginId: "taxonomy-constellation",
                  sourcePluginName: "Taxonomy Constellation",
                  items: extraItems,
                });
                return;
              }
              if (typeof Menu !== "function") return;
              const menu = new Menu();
              if (typeof menu.addItem === "function") {
                for (const xi of extraItems) {
                  menu.addItem((it) => it.setTitle(xi.title).setIcon(xi.icon).onClick(xi.onClick));
                }
              }
              if (targetPaneView && typeof targetPaneView.onPaneMenu === "function") {
                targetPaneView.onPaneMenu(menu, "more-options");
              }
              menu.showAtMouseEvent(ev);
            });
          }
        }

        // ── Line 3 of Left Title Stack: Recessed Avionics LCD Readout Strip ──
        const lcdStrip = (lcdParent || wrap).createDiv({ cls: "tct-bases-lcd-strip" });
        const mkLcd = (numText, lblText, toneCls = "", tipText = "") => {
          const cellEl = lcdStrip.createSpan({ cls: `tct-bases-lcd-cell${toneCls ? ` ${toneCls}` : ""}` });
          cellEl.createSpan({ cls: "tct-bases-stat-val", text: String(numText) });
          cellEl.createSpan({ cls: "tct-bases-stat-lbl", text: lblText });
          if (tipText) setObsTip(cellEl, tipText);
          return cellEl;
        };
        mkLcd(s.totalPapers, s.totalPapers === 1 ? "SOURCE" : "SOURCES", "", "Markdown notes in this Base scope");
        mkLcd(s.totalCoded, "CODED", "is-violet", "Total taxonomy-coded verbatim passages harvested across 9 slots");
        mkLcd(`${codedSourcesCount}/${s.totalPapers}`, "ACTIVE", codedSourcesCount > 0 ? "is-cyan" : "", "Markdown sources with at least 1 taxonomy-coded passage");
        if (s.clusterCount > 0) {
          mkLcd(s.clusterCount, s.clusterCount === 1 ? "CLUSTER" : "CLUSTERS", "", "Thematic clusters detected via offline Louvain synthesis");
        }
        if (showAuditShield && s.retractedCount > 0) {
          const badLcd = mkLcd(s.retractedCount, "RETRACTED", "tct-bases-shield-bad", "Layer 4 Citation Provenance: Retracted source warning");
          appendBasesBtnIcon(badLcd, "shield-alert", "!");
        }
        if (showAuditShield && s.warnCount > 0) {
          const warnLcd = mkLcd(s.warnCount, "REVIEW", "tct-bases-shield-warn", "Layer 4 Citation Provenance: Sources flagged for review");
          appendBasesBtnIcon(warnLcd, "alert-triangle", "!");
        }
        if (showAuditShield && s.passCount > 0) {
          const okLcd = mkLcd(s.passCount, "VERIFIED", "tct-bases-shield-ok", "Layer 4 Citation Provenance: Verified sources");
          appendBasesBtnIcon(okLcd, "shield-check", "✓");
        }

        // ── Avionics Synthesis Readiness Telemetry Deck ──
        if (rawRows.length > 0) {
          const deck = wrap.createDiv({ cls: "tct-bases-telemetry-deck" });
          const deckMain = deck.createDiv({ cls: "tct-bases-telemetry-main" });
          const gaugeWell = deckMain.createDiv({ cls: "tct-bases-gauge-well" });
          if (typeof Core.renderSynthesisMatrixReadinessGaugeSVG === "function") {
            appendSafeTctLogoSvg(gaugeWell, Core.renderSynthesisMatrixReadinessGaugeSVG(s, { theme: uiTheme }));
          }
          setObsTip(
            gaugeWell,
            `Synthesis Coverage: ${codedSourcesCount} of ${s.totalPapers} Markdown notes contain coded passages (${s.totalCoded} total passages)`
          );

          const lampGrid = deckMain.createDiv({ cls: "tct-bases-annunciator-grid" });
          const toggleRowFilter = (targetFilter, targetMode = "") => {
            if (targetMode && model.columnMode !== targetMode) {
              this._columnModeOverride = targetMode;
              this._rowFilterOverride = targetFilter;
            } else {
              this._rowFilterOverride = activeRowFilter === targetFilter ? "all" : targetFilter;
            }
            this._renderMatrix();
          };
          const lamps = [
            {
              kicker: "CORPUS SOURCES",
              val: `${codedSourcesCount}/${s.totalPapers} coded`,
              tone: codedSourcesCount > 0 ? "emerald" : "slate",
              active: activeRowFilter === "all" && !emptyPresetFallback,
              tip: "Show all Markdown notes in this Base scope",
              onClick: () => {
                this._rowFilterOverride = "all";
                this._renderMatrix();
              },
            },
            {
              kicker: "CODED PASSAGES",
              val: `${s.totalCoded} passage${s.totalCoded === 1 ? "" : "s"}`,
              tone: "violet",
              active: activeRowFilter === "coded",
              tip: "Filter matrix to coded & literature sources only (hides uncoded manifests/notes)",
              onClick: () => toggleRowFilter("coded"),
            },
            {
              kicker: "THEMATIC CLUSTERS",
              val: `${s.clusterCount} cluster${s.clusterCount === 1 ? "" : "s"}`,
              tone: "cyan",
              active: model.columnMode === "properties",
              tip: "Inspect Corpus Synthesis Dossier (Cluster, Study Design, Sample N, Open Gaps & Mavericks)",
              onClick: () => {
                this._columnModeOverride = "properties";
                this._renderMatrix();
              },
            },
            {
              kicker: "GAPS & MAVERICKS",
              val: `${s.frontierCount} frontier${s.frontierCount === 1 ? "" : "s"} · ${s.maverickCount} mav`,
              tone: s.frontierCount > 0 ? "fuchsia" : "slate",
              active: model.columnMode === "gaps" || activeRowFilter === "gaps_mavericks",
              tip: "Switch to Open Knowledge Gaps & Mavericks lens (Slot-7 gaps, structural mavericks & contrasting stances)",
              onClick: () => toggleRowFilter(s.frontierCount > 0 ? "gaps_mavericks" : "all", "gaps"),
            },
            {
              kicker: "EPISTEMIC STANCE",
              val: `${s.supportingCount} sup · ${s.contrastingCount} con`,
              tone: s.contrastingCount > 0 ? "amber" : "emerald",
              active: activeRowFilter === "stance",
              tip: "Filter to sources with an assigned Epistemic Stance (click Stance cells in table to cycle)",
              onClick: () => toggleRowFilter("stance"),
            },
            {
              kicker: "L4 PROVENANCE",
              val: s.retractedCount > 0
                ? `${s.retractedCount} retracted`
                : s.warnCount > 0
                ? `${s.warnCount} review · ${s.passCount} ok`
                : s.passCount > 0
                ? `${s.passCount} verified`
                : `${s.hydratedCount}/${s.totalPapers} YAML`,
              tone: s.retractedCount > 0 ? "crimson" : s.warnCount > 0 ? "amber" : s.passCount > 0 ? "emerald" : "cyan",
              active: activeRowFilter === "audited",
              tip: s.passCount + s.warnCount + s.retractedCount > 0
                ? "Filter to sources audited by Layer 4 Citation Provenance"
                : `${s.hydratedCount} of ${s.totalPapers} notes have persisted YAML synthesis fields (live inference fills the rest automatically)`,
              onClick: () => {
                if (s.passCount + s.warnCount + s.retractedCount > 0) {
                  toggleRowFilter("audited");
                } else {
                  this._columnModeOverride = "methodology";
                  this._renderMatrix();
                }
              },
            },
          ];
          for (const lp of lamps) {
            const btn = lampGrid.createEl("button", {
              type: "button",
              cls: `tct-bases-lamp is-tone-${lp.tone}${lp.active ? " is-active" : ""}`,
              attr: { "aria-pressed": lp.active ? "true" : "false" },
            });
            const top = btn.createDiv({ cls: "tct-bases-lamp-top" });
            top.createSpan({ cls: "tct-bases-lamp-led" });
            top.createSpan({ cls: "tct-bases-lamp-kicker", text: lp.kicker });
            btn.createDiv({ cls: "tct-bases-lamp-val", text: lp.val });
            setObsTip(btn, lp.tip);
            btn.addEventListener("click", lp.onClick);
          }

          if (s.totalCoded > 0) {
            const specRow = deck.createDiv({ cls: "tct-bases-spectrum-row" });
            const specBar = specRow.createDiv({ cls: "tct-bases-spectrum-bar" });
            const specChips = specRow.createDiv({ cls: "tct-bases-spectrum-chips" });
            for (const sl of slots) {
              const sk = String(sl.num);
              const cnt = Number((s.slotTotals && s.slotTotals[sk]) || 0);
              if (cnt <= 0) continue;
              const hex = Core.validHex(sl.hex || "#a78bfa", "#a78bfa");
              const nearWhite = isNearWhiteSlotHex(hex);
              const seg = specBar.createSpan({ cls: `tct-bases-spectrum-seg${nearWhite ? " is-near-white" : ""}` });
              setCssVar(seg, "--tct-seg-grow", String(cnt));
              setCssVar(seg, "--tct-seg-color", hex);
              setObsTip(seg, `Slot ${sk} (${sl.name || `Slot ${sk}`}): ${cnt} passage${cnt === 1 ? "" : "s"}`);

              const slotFilterKey = `slot:${sk}`;
              const isSlotActive = activeRowFilter === slotFilterKey;
              const chip = specChips.createEl("button", {
                type: "button",
                cls: `tct-bases-slot-filter-chip${isSlotActive ? " is-active" : ""}`,
              });
              setCssVar(chip, "--tct-chip-accent", hex);
              appendSwatchDot(chip, hex);
              chip.createSpan({ text: `S${sk}` });
              chip.createSpan({ cls: "tct-bases-slot-filter-cnt", text: String(cnt) });
              setObsTip(
                chip,
                `${sl.name || `Slot ${sk}`}: ${cnt} coded passage${cnt === 1 ? "" : "s"} — Click to ${isSlotActive ? "clear filter" : "filter sources coded in this slot"}`
              );
              chip.addEventListener("click", () => {
                this._rowFilterOverride = isSlotActive ? "all" : slotFilterKey;
                this._renderMatrix();
              });
            }
          }
        }

        // ── De-Pilled Matrix Lens & Action Console Bar ──
        const lensBar = wrap.createDiv({ cls: "tct-bases-lens-bar" });
        const lensLeft = lensBar.createDiv({ cls: "tct-bases-lens-left" });
        lensLeft.createSpan({ cls: "tct-bases-engraved-kicker", text: "LENS" });

        const tabStrip = lensLeft.createDiv({ cls: "tct-bases-underline-tabs" });
        [
          ["slots", "9 Slots", "9-Slot Chromatic Matrix — coding counts & verbatim passage drill-down"],
          ["objectives", "Objectives", "Research Objectives Alignment — passages matched against active objectives"],
          ["properties", "Synthesis Dossier", "All Corpus Sources — thematic cluster, study design, sample N, open gaps & mavericks"],
          ["gaps", "Gaps & Mavericks", "Open Knowledge Gaps & Mavericks — Slot-7 gaps, structural mavericks & dissenting stances"],
          ["methodology", "Methodology", "Methodological Breakdown — study design paradigm, sample N, methods (S6), findings (S4) & cautions (S2/3)"],
        ].forEach(([mKey, mLbl, mTip]) => {
          const tb = tabStrip.createEl("button", {
            type: "button",
            cls: `tct-bases-tab-btn${model.columnMode === mKey ? " is-active" : ""}`,
            text: mLbl,
          });
          setObsTip(tb, mTip);
          tb.addEventListener("click", () => {
            this._columnModeOverride = mKey;
            try {
              if (this.config && typeof this.config.set === "function") {
                this.config.set("columnMode", mKey);
              }
            } catch (_) {}
            this._renderMatrix();
          });
        });

        if (s.uncodedNotesCount > 0 && codedSourcesCount > 0) {
          const codedOnlyOn = activeRowFilter === "coded";
          const rocker = lensLeft.createEl("button", {
            type: "button",
            cls: `tct-bases-rocker${codedOnlyOn ? " is-on" : ""}`,
            attr: { "aria-pressed": codedOnlyOn ? "true" : "false" },
          });
          rocker.createSpan({ cls: "tct-bases-rocker-led" });
          rocker.createSpan({ text: `Coded (${codedSourcesCount})` });
          rocker.createSpan({ cls: "tct-bases-rocker-state", text: codedOnlyOn ? "ON" : "OFF" });
          setObsTip(
            rocker,
            codedOnlyOn
              ? `Showing ${codedSourcesCount} coded/literature notes (hiding ${s.uncodedNotesCount} uncoded notes) — Click to show all ${s.totalPapers}`
              : `Hide ${s.uncodedNotesCount} uncoded notes/manifests and focus on ${codedSourcesCount} coded sources`
          );
          rocker.addEventListener("click", () => {
            this._rowFilterOverride = codedOnlyOn ? "all" : "coded";
            this._renderMatrix();
          });
        }

        const acts = lensBar.createDiv({ cls: "tct-bases-actions" });
        const denseBtn = acts.createEl("button", {
          type: "button",
          cls: `tct-bases-icon-btn${compactRows ? " is-active" : ""}`,
        });
        appendBasesBtnIcon(denseBtn, compactRows ? "rows-3" : "align-justify", "≡");
        setObsTip(denseBtn, compactRows ? "Switch to comfortable row spacing" : "Switch to compact row spacing");
        denseBtn.addEventListener("click", () => {
          const nextCompact = !compactRows;
          this._compactOverride = nextCompact;
          try {
            if (this.config && typeof this.config.set === "function") {
              this.config.set("compactRows", nextCompact);
            }
          } catch (_) {}
          this._renderMatrix();
        });

        // 2-Way Latched Emerald Mode-1 Colleague Share Kit Toggle
        const shareDelivId = this._getShareDeliverableId(baseFile, model.columnMode);
        this._activeShareDeliverableId = shareDelivId;
        const shareBtn = acts.createEl("button", {
          type: "button",
          cls: "tct-bases-act-btn aa-share-toggle-btn",
        });
        appendBasesBtnIcon(shareBtn, "gift", "🎁");
        const shareLbl = shareBtn.createSpan({ text: "+ Share Kit" });
        this._shareToggleBtnEl = shareBtn;
        this._shareToggleLblEl = shareLbl;
        this._syncShareKitToggleButtonState();
        shareBtn.addEventListener("click", async (ev) => {
          if (!PipelineGuideUI) return;
          if (this._isShareDeliverableStaged(shareDelivId)) {
            if (typeof PipelineGuideUI.unstageUniversalShareKitAssets === "function") {
              PipelineGuideUI.unstageUniversalShareKitAssets(this.app, [shareDelivId]);
            }
            this._syncShareKitToggleButtonState();
            if (typeof PipelineGuideUI.showWindowAwareNotice === "function") {
              PipelineGuideUI.showWindowAwareNotice(hostDoc, "Unloaded Synthesis Matrix table from Colleague Share Kit.");
            }
            return;
          }
          let mdOut = Core.formatSynthesisMatrixShareMarkdown(model, { scopeLabel });
          if (this.plugin && typeof this.plugin.getFailClosedIrbExportScrubber === "function") {
            const scrubber = await this.plugin.getFailClosedIrbExportScrubber();
            if (scrubber) mdOut = scrubber.scrubStr(mdOut);
          }
          const slugMode = String(model.columnMode || "slots").replace(/[^a-z0-9_-]+/gi, "-");
          const safeBase = String(scopeLabel || "Synthesis_Matrix").replace(/[^a-zA-Z0-9_-]+/g, "_");
          const virtualAsset = {
            id: shareDelivId,
            title: `${scopeLabel} (${model.columnMode})`,
            fileName: `${safeBase}_${slugMode}.md`,
            ext: ".md",
            category: "L3 Synthesis Matrix (.md)",
            stageId: "l3",
            content: mdOut,
            virtualTextContent: mdOut,
            sizeBytes: mdOut.length,
          };
          if (typeof PipelineGuideUI.stageUniversalShareKitAssets === "function") {
            const wantOpenDrawer = Boolean(ev && ev.shiftKey);
            await PipelineGuideUI.stageUniversalShareKitAssets(this.app, [virtualAsset], {
              openCartDrawer: wantOpenDrawer,
              sourceEl: shareBtn,
              targetDoc: hostDoc,
              sourceLabel: "Synthesis Matrix",
              stageId: "l3",
            });
            if (!wantOpenDrawer && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
              PipelineGuideUI.showWindowAwareNotice(hostDoc, "🎁 Staged Synthesis Matrix (.md) in Colleague Share Kit!");
            }
          }
          this._syncShareKitToggleButtonState();
        });

        const openConBtn = acts.createEl("button", { type: "button", cls: "tct-bases-act-btn is-violet" });
        appendBasesBtnIcon(openConBtn, "sparkles");
        openConBtn.createSpan({ text: "Constellation" });
        setObsTip(openConBtn, "Open interactive Taxonomy Constellation graph workspace");
        openConBtn.addEventListener("click", () => this.plugin.activateView(openConBtn));

        const hydBtn = acts.createEl("button", { type: "button", cls: "tct-bases-act-btn" });
        appendBasesBtnIcon(hydBtn, "database");
        hydBtn.createSpan({ text: "Hydrate YAML" });
        setObsTip(hydBtn, "Persist live-inferred cluster, study_design, sample_n, maverick, and open_gaps into source note YAML frontmatter");
        hydBtn.addEventListener("click", async () => {
          const lastView = this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION)[0]?.view;
          if (liveSynth && liveSynth.corpus && liveSynth.offlineGraph && !liveSynth.corpus.isDemo) {
            await this.plugin.hydrateBaseFrontmatterProperties({
              corpus: liveSynth.corpus,
              offlineGraph: liveSynth.offlineGraph,
            });
            this._renderMatrix();
          } else if (lastView && lastView.state && lastView.state.corpus && !lastView.state.corpus.isDemo) {
            await this.plugin.hydrateBaseFrontmatterProperties(lastView.state);
            this._renderMatrix();
          } else {
            this.plugin.activateView(hydBtn);
          }
        });

        const expMatBtn = acts.createEl("button", { type: "button", cls: "tct-bases-act-btn" });
        appendBasesBtnIcon(expMatBtn, "download", "💾");
        expMatBtn.createSpan({ text: "Export ▾" });
        setObsTip(expMatBtn, "Export active Synthesis Matrix lens as Markdown (.md), Corpus CSV (.csv), or copy Markdown table");
        const exportMatrixTextToVault = async (ext, rawContent, label) => {
          let outText = String(rawContent || "");
          if (this.plugin && typeof this.plugin.getFailClosedIrbExportScrubber === "function") {
            const scrubber = await this.plugin.getFailClosedIrbExportScrubber();
            if (scrubber) outText = scrubber.scrubStr(outText);
          }
          const outFolder = normalizePath((this.plugin && this.plugin.settings && this.plugin.settings.outputFolder) || "_Constellation_Exports");
          if (this.plugin && typeof this.plugin.ensureFolder === "function") {
            await this.plugin.ensureFolder(outFolder);
          }
          const safeBase = String(scopeLabel || "Synthesis_Matrix").replace(/[^a-zA-Z0-9_-]+/g, "_");
          const slugMode = String(model.columnMode || "slots").replace(/[^a-z0-9_-]+/gi, "-");
          const targetPath = normalizePath(`${outFolder}/${safeBase}_${slugMode}${ext}`);
          if (this.plugin && typeof this.plugin.writeOrOverwriteText === "function") {
            await this.plugin.writeOrOverwriteText(targetPath, outText);
          } else {
            const existing = this.app.vault.getAbstractFileByPath(targetPath);
            if (existing instanceof TFile) await this.app.vault.modify(existing, outText);
            else await this.app.vault.create(targetPath, outText);
          }
          if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
            PipelineGuideUI.showWindowAwareNotice(hostDoc, `💾 Exported ${label}: ${targetPath}`);
          } else {
            new Notice(`Exported ${label}: ${targetPath}`);
          }
        };
        const buildFallbackModelCsv = () => {
          const escCsv = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""').replace(/\r?\n+/g, " ")}"`;
          const hdr = ["Source", "Year", "Citekey", "Tier", "PRISMA", "Stance", ...model.columns.map((c) => c.label)];
          const csvRows = [hdr.map(escCsv).join(",")];
          for (const r of model.rows) {
            const dyn = model.columns.map((c) => {
              const cell = (r.cells && r.cells[c.key]) || {};
              if (c.kind === "gap_signal") return (cell.badges || []).map((b) => b.label).join("; ");
              if (c.kind === "gap_excerpt") return cell.excerpt || "";
              if (typeof cell.count === "number") return String(cell.count);
              return cell.displayLabel || cell.value || "";
            });
            csvRows.push([r.title, r.year || "", r.citekey || "", r.readingTier || "", r.prismaStatus || "", r.stance || "", ...dyn].map(escCsv).join(","));
          }
          return csvRows.join("\n");
        };
        expMatBtn.addEventListener("click", (ev) => {
          if (typeof Menu !== "function") {
            void exportMatrixTextToVault(".md", Core.formatSynthesisMatrixShareMarkdown(model, { scopeLabel }), "Synthesis Matrix (.md)");
            return;
          }
          const menu = new Menu();
          menu.addItem((it) =>
            it
              .setTitle(`Save Active Lens Table (.md)`)
              .setIcon("file-text")
              .onClick(() => {
                void exportMatrixTextToVault(".md", Core.formatSynthesisMatrixShareMarkdown(model, { scopeLabel }), "Synthesis Matrix (.md)");
              })
          );
          menu.addItem((it) =>
            it
              .setTitle(`Save Corpus Synthesis Matrix (.csv)`)
              .setIcon("table")
              .onClick(() => {
                const csvOut =
                  liveSynth && liveSynth.corpus && liveSynth.offlineGraph
                    ? Core.exportCorpusMatrixCSV({ corpus: liveSynth.corpus, offlineGraph: liveSynth.offlineGraph })
                    : buildFallbackModelCsv();
                void exportMatrixTextToVault(".csv", csvOut, "Synthesis Matrix (.csv)");
              })
          );
          menu.addItem((it) =>
            it
              .setTitle(`Copy Active Lens Markdown Table`)
              .setIcon("copy")
              .onClick(async () => {
                let mdOut = Core.formatSynthesisMatrixShareMarkdown(model, { scopeLabel });
                if (this.plugin && typeof this.plugin.getFailClosedIrbExportScrubber === "function") {
                  const scrubber = await this.plugin.getFailClosedIrbExportScrubber();
                  if (scrubber) mdOut = scrubber.scrubStr(mdOut);
                }
                await this.plugin.copyToClipboard(mdOut, expMatBtn);
                if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
                  PipelineGuideUI.showWindowAwareNotice(hostDoc, "📋 Copied Synthesis Matrix Markdown table to clipboard.");
                }
              })
          );
          if (PipelineGuideUI && typeof PipelineGuideUI.showTrackedWorkspaceMenu === "function") {
            PipelineGuideUI.showTrackedWorkspaceMenu(this.app, menu, expMatBtn, ev, { useEventPosition: true });
          } else {
            menu.showAtMouseEvent(ev);
          }
        });

        // ── Methodological Distribution Strip (shown in `methodology` lens) ──
        if (model.columnMode === "methodology" && s.designCounts && Object.keys(s.designCounts).length > 0) {
          const mStrip = wrap.createDiv({ cls: "tct-bases-method-strip" });
          mStrip.createSpan({ cls: "tct-bases-engraved-kicker", text: "STUDY DESIGNS" });
          const mChips = mStrip.createDiv({ cls: "tct-bases-method-chips" });
          const orderedDesigns = Object.entries(s.designCounts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
          for (const [dKey, dCnt] of orderedDesigns) {
            const dMeta = typeof Core.formatStudyDesignMeta === "function"
              ? Core.formatStudyDesignMeta(dKey === "unclassified" ? "" : dKey)
              : { label: dKey, fullLabel: dKey };
            const filterTok = `design:${dKey}`;
            const isAct = activeRowFilter === filterTok;
            const dBtn = mChips.createEl("button", {
              type: "button",
              cls: `tct-bases-design-chip${isAct ? " is-active" : ""}`,
              text: `${dMeta.label} (${dCnt})`,
            });
            setObsTip(dBtn, `${dMeta.fullLabel}: ${dCnt} source${dCnt === 1 ? "" : "s"} — Click to ${isAct ? "show all designs" : "filter"}`);
            dBtn.addEventListener("click", () => {
              this._rowFilterOverride = isAct ? "all" : filterTok;
              this._renderMatrix();
            });
          }
        }

        if (emptyPresetFallback) {
          const infoCard = wrap.createDiv({ cls: "tct-bases-empty-card" });
          infoCard.createSpan({
            cls: "tct-bases-empty-txt",
            text: "0 unresolved Slot-7 Knowledge Gaps or structural Mavericks detected in this scope — showing all Markdown sources below for inspection.",
          });
        }

        if (!model.rows.length) {
          const emptyCard = wrap.createDiv({ cls: "tct-bases-empty-card" });
          emptyCard.createSpan({
            cls: "tct-bases-empty-txt",
            text: rawRows.length > 0
              ? `No sources match active filter (${activeRowFilter}).`
              : "No matching Markdown notes in this Base filter.",
          });
          if (rawRows.length > 0 && activeRowFilter !== "all") {
            const resetBtn = emptyCard.createEl("button", {
              type: "button",
              cls: "tct-bases-act-btn is-violet",
              text: `Show All ${rawRows.length} Sources`,
            });
            resetBtn.addEventListener("click", () => {
              this._rowFilterOverride = "all";
              this._renderMatrix();
            });
          }
          return;
        }

        const tableWrap = wrap.createDiv({ cls: "tct-bases-table-wrap" });
        const table = tableWrap.createEl("table", { cls: "tct-bases-table" });
        const thead = table.createEl("thead");
        const htr = thead.createEl("tr");
        htr.createEl("th", { cls: "tct-bases-col-paper", text: "Paper / Source" });
        htr.createEl("th", { cls: "tct-bases-col-cycle", text: "Tier" });
        htr.createEl("th", { cls: "tct-bases-col-cycle", text: "PRISMA" });
        htr.createEl("th", { cls: "tct-bases-col-cycle", text: "Stance" });
        for (const col of model.columns) {
          const isWide = col.kind === "gap_excerpt";
          const th = htr.createEl("th", { cls: `tct-bases-col-dyn${isWide ? " is-wide-excerpt" : ""}` });
          const thChip = th.createSpan({ cls: `tct-bases-th-chip${col.hex ? " has-swatch" : ""}` });
          if (col.hex) {
            setCssVar(thChip, "--tct-col-accent", Core.validHex(col.hex, "#a78bfa"));
            appendSwatchDot(thChip, col.hex);
          }
          thChip.createSpan({ cls: "tct-bases-th-lbl", text: col.label });
          setObsTip(th, `${col.label} — ${col.fullLabel}`);
        }

        const tbody = table.createEl("tbody");
        const maxHeat = Math.max(1, Number(s.maxCellCount || 1));
        for (const row of model.rows) {
          const file = fileByPath.get(row.filePath);
          const isRowSelected = Boolean(this.selectedCell && this.selectedCell.filePath === row.filePath);
          const rowClasses = [];
          if (isRowSelected) rowClasses.push("is-selected-row");
          if (row.isMaverick) rowClasses.push("is-maverick-row");
          if (!row.isLiteratureOrCoded) rowClasses.push("is-uncoded-row");
          const tr = tbody.createEl("tr", { cls: rowClasses.join(" ") });
          const ptd = tr.createEl("td", { cls: "tct-bases-col-paper" });
          const pRow = ptd.createDiv({ cls: "tct-bases-paper-row" });
          if (row.isMaverick) {
            const mavStar = pRow.createSpan({ cls: "tct-bases-mav-mini", text: "★" });
            setObsTip(mavStar, "Structural Maverick Outlier — high cross-cluster bridge / non-consensus profile");
          }
          const link = pRow.createEl("button", { type: "button", cls: "tct-bases-paper-link", text: row.title });
          setObsTip(link, `${row.title}\n${row.filePath}`);
          link.addEventListener("click", () => {
            if (file) this.app.workspace.openLinkText(file.path, "", false);
          });
          if (showAuditShield && row.auditHealth) {
            const shieldIcon =
              row.auditHealth === "retracted"
                ? "shield-alert"
                : row.auditHealth === "pass" || row.auditHealth === "healthy"
                ? "shield-check"
                : "alert-triangle";
            const shieldCls =
              row.auditHealth === "retracted"
                ? "tct-bases-shield-bad"
                : row.auditHealth === "pass" || row.auditHealth === "healthy"
                ? "tct-bases-shield-ok"
                : "tct-bases-shield-warn";
            const sb = pRow.createSpan({ cls: `tct-bases-shield-dot ${shieldCls}` });
            appendBasesBtnIcon(sb, shieldIcon);
            setObsTip(sb, `Layer 4 Citation Provenance: ${row.auditHealth}`);
          }
          if (file) {
            const popBtn = pRow.createEl("button", {
              type: "button",
              cls: "tct-bases-popout-btn",
              attr: { "aria-label": `Open ${row.title} in new window` },
            });
            appendBasesBtnIcon(popBtn, "external-link", "↗");
            setObsTip(popBtn, "Open note in a new pop-out window (keeps Synthesis Matrix visible)");
            popBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              this._openFileInNewWindow(file);
            });
          }

          const subRow = ptd.createDiv({ cls: "tct-bases-paper-sub" });
          if (row.year) {
            subRow.createSpan({ cls: "tct-bases-year", text: String(row.year) });
          }
          if (row.citekey) {
            subRow.createSpan({ cls: "tct-bases-citekey", text: `@${String(row.citekey).replace(/^@/, "")}` });
          }
          if (!row.year && !row.citekey) {
            const folderHint = row.filePath.includes("/") ? row.filePath.split("/").slice(0, -1).join("/") : "Vault root";
            subRow.createSpan({ cls: "tct-bases-path-hint", text: folderHint });
          }
          if (Array.isArray(row.slotSpectrum) && row.slotSpectrum.length > 0) {
            const spark = subRow.createSpan({ cls: "tct-bases-row-sparkbar" });
            for (const segInfo of row.slotSpectrum) {
              const segHex = Core.validHex(segInfo.hex, "#a78bfa");
              const seg = spark.createSpan({ cls: `tct-bases-row-sparkseg${isNearWhiteSlotHex(segHex) ? " is-near-white" : ""}` });
              setCssVar(seg, "--tct-seg-grow", String(segInfo.count));
              setCssVar(seg, "--tct-seg-color", segHex);
            }
            setObsTip(
              spark,
              row.slotSpectrum.map((sg) => `S${sg.slotNum} ${sg.label}: ${sg.count}`).join(" · ")
            );
          }
          if (row.totalCoded > 0) {
            subRow.createSpan({
              cls: "tct-bases-row-total",
              text: `${row.totalCoded} highlight${row.totalCoded === 1 ? "" : "s"}`,
            });
          } else if (!row.citekey) {
            subRow.createSpan({ cls: "tct-bases-uncoded-tag", text: "uncoded" });
          }

          const makeCycleTd = (fieldKey, fieldTitle, rawVal) => {
            const td = tr.createEl("td", { cls: "tct-bases-col-cycle" });
            const meta = resolveMatrixCycleMeta(fieldKey, rawVal);
            const btn = td.createEl("button", {
              type: "button",
              cls: `tct-bases-cycle-pill${rawVal ? " is-set" : ""}`,
              text: meta.label,
            });
            btn.setAttribute("data-cycle-tone", meta.tone);
            setObsTip(btn, `${fieldTitle}: ${rawVal || "Unset"} — Click to cycle (${fieldKey} in YAML frontmatter)`);
            btn.addEventListener("click", () => {
              if (file) this._cycleFrontmatterField(file, fieldKey, rawVal);
            });
          };
          const tierCycleKey = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("readingTier")) || "reading_tier";
          const stanceCycleKey = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("stance")) || "stance";
          makeCycleTd(tierCycleKey, "Reading Tier", row.readingTier);
          makeCycleTd("prisma_status", "PRISMA Status", row.prismaStatus);
          makeCycleTd(stanceCycleKey, "Epistemic Stance", row.stance);

          const renderCountBtn = (td, col, cell, accentHexOverride = "") => {
            const isSelectedCell = Boolean(
              this.selectedCell && this.selectedCell.filePath === row.filePath && this.selectedCell.colKey === col.key
            );
            const btn = td.createEl("button", {
              type: "button",
              cls: `tct-bases-dot-btn${isSelectedCell ? " is-active" : ""}`,
            });
            const accentHex = Core.validHex(accentHexOverride || col.hex || "#a78bfa", "#a78bfa");
            const heatPct = Math.min(100, Math.max(20, Math.round((cell.count / maxHeat) * 100)));
            setCssVar(btn, "--tct-cell-accent", accentHex);
            setCssVar(btn, "--tct-cell-heat", `${heatPct}%`);
            appendSwatchDot(btn, accentHex);
            btn.createSpan({ cls: "tct-bases-dot-cnt", text: String(cell.count) });
            btn.createSpan({ cls: "tct-bases-dot-bar" });
            setObsTip(btn, `${col.fullLabel}: ${cell.count} passage${cell.count === 1 ? "" : "s"} — Click to inspect verbatim text`);
            btn.addEventListener("click", () => {
              this._selectOrToggleInspectorCell({
                filePath: row.filePath,
                title: row.title,
                colKey: col.key,
                colLabel: col.fullLabel,
                shortLabel: col.label,
                hex: accentHex,
                quotes: cell.quotes || [],
                zotero: row.zotero || null,
              });
              this._renderMatrix();
            });
          };

          const renderAuditBadge = (td, rawAudit) => {
            const av = String(rawAudit || "").toLowerCase();
            if (!av) {
              td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              return;
            }
            const tone = av === "retracted" ? "crimson" : (av === "pass" || av === "healthy") ? "emerald" : "amber";
            const lbl = av === "retracted" ? "Retracted" : (av === "pass" || av === "healthy") ? "Verified" : "Review";
            const b = td.createSpan({ cls: `tct-bases-prop-badge is-tone-${tone}`, text: lbl });
            setObsTip(b, `Layer 4 Citation Provenance: ${av}`);
          };

          for (const col of model.columns) {
            const isWide = col.kind === "gap_excerpt";
            const td = tr.createEl("td", { cls: `tct-bases-col-dyn${isWide ? " is-wide-excerpt" : ""}` });
            const cell = row.cells[col.key] || {};

            if (col.kind === "gap_signal") {
              const badges = Array.isArray(cell.badges) ? cell.badges : [];
              if (!badges.length) {
                td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              } else {
                const stack = td.createDiv({ cls: "tct-bases-signal-stack" });
                for (const bg of badges) {
                  stack.createSpan({
                    cls: `tct-bases-prop-badge is-tone-${bg.tone || "violet"}`,
                    text: bg.icon === "star" ? `★ ${bg.label}` : bg.label,
                  });
                }
              }
            } else if (col.kind === "gap_excerpt") {
              if (cell.excerpt) {
                const isSel = Boolean(
                  this.selectedCell && this.selectedCell.filePath === row.filePath && this.selectedCell.colKey === col.key
                );
                const exBtn = td.createEl("button", {
                  type: "button",
                  cls: `tct-bases-excerpt-btn${isSel ? " is-active" : ""}`,
                });
                const preview = cell.excerpt.length > 135 ? `${cell.excerpt.slice(0, 134)}…` : cell.excerpt;
                exBtn.createSpan({ cls: "tct-bases-excerpt-quote", text: `“${preview}”` });
                if (cell.pageLabel) {
                  exBtn.createSpan({ cls: "tct-bases-quote-pg", text: `p. ${cell.pageLabel}` });
                }
                setObsTip(
                  exBtn,
                  `${cell.isTensionFallback ? "Slot 2/3 Caution/Tension" : "Slot 7 Open Knowledge Gap"} — Click to inspect all (${(cell.quotes || []).length}) passage(s)`
                );
                exBtn.addEventListener("click", () => {
                  this._selectOrToggleInspectorCell({
                    filePath: row.filePath,
                    title: row.title,
                    colKey: col.key,
                    colLabel: col.fullLabel,
                    shortLabel: "Gaps",
                    hex: col.hex || "#E56EEE",
                    quotes: cell.quotes || [],
                    zotero: row.zotero || null,
                  });
                  this._renderMatrix();
                });
              } else {
                td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              }
            } else if (col.kind === "prop_cluster") {
              if (cell.value) {
                const b = td.createSpan({
                  cls: `tct-bases-prop-badge is-tone-violet${cell.inferred ? " is-live-inferred" : ""}`,
                  text: cell.value,
                });
                setObsTip(
                  b,
                  cell.inferred
                    ? `Thematic Cluster: ${cell.value} (live offline synthesis — click Hydrate YAML to save to frontmatter)`
                    : `Thematic Cluster: ${cell.value}`
                );
              } else {
                td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              }
            } else if (col.kind === "prop_design") {
              if (cell.value) {
                const b = td.createSpan({
                  cls: `tct-bases-prop-badge is-tone-${cell.tone || "violet"}${cell.inferred ? " is-live-inferred" : ""}`,
                  text: cell.value,
                });
                setObsTip(
                  b,
                  cell.inferred
                    ? `${cell.fullLabel || cell.value} (inferred from coded Methods/ text — click Hydrate YAML to persist)`
                    : (cell.fullLabel || cell.value)
                );
              } else {
                td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              }
            } else if (col.kind === "prop_sample") {
              if (cell.value) {
                const sp = td.createSpan({
                  cls: `tct-bases-lcd-sample${cell.inferred ? " is-live-inferred" : ""}`,
                  text: /^n\s*=/i.test(cell.value) ? cell.value : `N=${cell.value}`,
                });
                setObsTip(sp, cell.inferred ? "Extracted sample size (click Hydrate YAML to persist)" : `Sample size: ${cell.value}`);
              } else {
                td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
              }
            } else if (col.kind === "prop_audit") {
              renderAuditBadge(td, cell.value);
            } else if (col.kind === "prop") {
              if (cell.propKind === "cluster") {
                if (cell.value) {
                  const b = td.createSpan({
                    cls: `tct-bases-prop-badge is-tone-violet${cell.inferred ? " is-live-inferred" : ""}`,
                    text: cell.value,
                  });
                  setObsTip(
                    b,
                    cell.inferred
                      ? `Thematic Cluster: ${cell.value} (live offline synthesis — click Hydrate YAML to persist)`
                      : `Thematic Cluster: ${cell.value}`
                  );
                } else {
                  td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
                }
              } else if (cell.propKind === "studyDesign") {
                const disp = cell.displayLabel || cell.value;
                if (disp) {
                  const b = td.createSpan({
                    cls: `tct-bases-prop-badge is-tone-${cell.tone || "violet"}${cell.inferred ? " is-live-inferred" : ""}`,
                    text: disp,
                  });
                  setObsTip(
                    b,
                    cell.inferred
                      ? `${cell.fullLabel || disp} (live offline synthesis — click Hydrate YAML to persist)`
                      : (cell.fullLabel || disp)
                  );
                } else {
                  td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
                }
              } else if (cell.propKind === "sampleN") {
                if (cell.value) {
                  const sp = td.createSpan({
                    cls: `tct-bases-lcd-sample${cell.inferred ? " is-live-inferred" : ""}`,
                    text: /^n\s*=/i.test(cell.value) ? cell.value : `N=${cell.value}`,
                  });
                  setObsTip(sp, cell.inferred ? "Extracted sample size (click Hydrate YAML to persist)" : `Sample size: ${cell.value}`);
                } else {
                  td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
                }
              } else if (cell.propKind === "openGaps") {
                if (Number(cell.count || 0) > 0) {
                  renderCountBtn(td, col, cell, col.hex || "#E56EEE");
                } else {
                  td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
                }
              } else if (cell.propKind === "maverick") {
                if (cell.isMaverick) {
                  const b = td.createSpan({
                    cls: `tct-bases-prop-badge is-tone-amber${cell.inferred ? " is-live-inferred" : ""}`,
                    text: "★ Maverick",
                  });
                  setObsTip(b, "Structural Maverick Outlier — non-consensus cross-cluster bridge");
                } else {
                  td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
                }
              } else if (cell.propKind === "auditStatus") {
                renderAuditBadge(td, cell.value);
              } else {
                td.createSpan({
                  cls: `tct-bases-prop-val${cell.value ? " is-populated" : ""}`,
                  text: cell.value || "·",
                });
              }
            } else if (cell.count > 0) {
              renderCountBtn(td, col, cell);
            } else {
              td.createSpan({ cls: "tct-bases-empty-dot", text: "·" });
            }
          }
        }

        if (this.selectedCell) {
          const selFile = fileByPath.get(this.selectedCell.filePath);
          const drw = wrap.createDiv({ cls: "tct-bases-quote-drawer" });
          setCssVar(drw, "--tct-drawer-accent", Core.validHex(this.selectedCell.hex || "#a78bfa", "#a78bfa"));

          if (this._inspectorTabs.length > 1) {
            const tabRow = drw.createDiv({ cls: "tct-bases-inspector-tabs" });
            for (let ti = 0; ti < this._inspectorTabs.length; ti++) {
              const tab = this._inspectorTabs[ti];
              const isActTab = tab.filePath === this.selectedCell.filePath && tab.colKey === this.selectedCell.colKey;
              const pill = tabRow.createDiv({ cls: `tct-bases-insp-tab${isActTab ? " is-active" : ""}` });
              setCssVar(pill, "--tct-tab-accent", Core.validHex(tab.hex || "#a78bfa", "#a78bfa"));
              const tBtn = pill.createEl("button", { type: "button", cls: "tct-bases-insp-tab-btn" });
              appendSwatchDot(tBtn, tab.hex);
              const shortTitle = tab.title.length > 22 ? `${tab.title.slice(0, 21)}…` : tab.title;
              tBtn.createSpan({ text: `${shortTitle} · ${tab.shortLabel || tab.colLabel}` });
              tBtn.createSpan({ cls: "tct-bases-insp-tab-cnt", text: `(${(tab.quotes || []).length})` });
              tBtn.addEventListener("click", () => {
                this.selectedCell = tab;
                this._renderMatrix();
              });
              const txBtn = pill.createEl("button", { type: "button", cls: "tct-bases-insp-tab-x", text: "×" });
              setObsTip(txBtn, "Close this comparison tab");
              txBtn.addEventListener("click", (ev) => {
                ev.stopPropagation();
                this._inspectorTabs.splice(ti, 1);
                if (isActTab) {
                  this.selectedCell = this._inspectorTabs.length ? this._inspectorTabs[this._inspectorTabs.length - 1] : null;
                }
                this._renderMatrix();
              });
            }
          }

          const dh = drw.createDiv({ cls: "tct-bases-drawer-head" });
          const dTitle = dh.createDiv({ cls: "tct-bases-drawer-title" });
          appendSwatchDot(dTitle, this.selectedCell.hex);
          dTitle.createEl("strong", { text: this.selectedCell.title });
          dTitle.createSpan({ cls: "tct-bases-kicker", text: this.selectedCell.colLabel });
          dTitle.createSpan({
            cls: "tct-bases-lcd-cell is-violet",
            text: `${this.selectedCell.quotes.length} passage${this.selectedCell.quotes.length === 1 ? "" : "s"}`,
          });
          const dActs = dh.createDiv({ cls: "tct-bases-actions" });
          const openBtn = dActs.createEl("button", { type: "button", cls: "tct-bases-act-btn" });
          appendBasesBtnIcon(openBtn, "file-text");
          openBtn.createSpan({ text: "Open Note" });
          openBtn.addEventListener("click", () => this.app.workspace.openLinkText(this.selectedCell.filePath, "", false));
          const selZot = this.selectedCell.zotero;
          const firstSelectUri =
            (selZot && selZot.parentKey ? `zotero://select/${selZot.libPath || "library"}/items/${selZot.parentKey}` : "") ||
            ((this.selectedCell.quotes || []).find((q) => q && q.zoteroSelectUri) || {}).zoteroSelectUri ||
            "";
          if (firstSelectUri) {
            const zotBtn = dActs.createEl("button", { type: "button", cls: "tct-bases-act-btn" });
            appendBasesBtnIcon(zotBtn, "library", "📚");
            zotBtn.createSpan({ text: "Zotero" });
            setObsTip(zotBtn, `Select source item in Zotero Desktop (${firstSelectUri})`);
            zotBtn.addEventListener("click", () => {
              this.plugin.openExternalUri(firstSelectUri, { source: { title: this.selectedCell.title, zotero: selZot } });
            });
          }
          if (selFile) {
            const popNoteBtn = dActs.createEl("button", { type: "button", cls: "tct-bases-icon-btn" });
            appendBasesBtnIcon(popNoteBtn, "external-link", "↗");
            setObsTip(popNoteBtn, "Open source note in a new pop-out window");
            popNoteBtn.addEventListener("click", () => this._openFileInNewWindow(selFile));
          }
          const xBtn = dActs.createEl("button", { type: "button", cls: "tct-bases-icon-btn" });
          appendBasesBtnIcon(xBtn, "x", "×");
          setObsTip(xBtn, this._inspectorTabs.length > 1 ? "Close all passage tabs" : "Close passage preview drawer");
          xBtn.addEventListener("click", () => {
            this._inspectorTabs = [];
            this.selectedCell = null;
            this._renderMatrix();
          });
          if (!this.selectedCell.quotes.length) {
            drw.createDiv({ cls: "tct-bases-empty", text: "Matched via note metadata or objective keywords." });
          } else {
            const qGrid = drw.createDiv({ cls: "tct-bases-quote-list" });
            for (const q of this.selectedCell.quotes.slice(0, 12)) {
              const qc = qGrid.createDiv({ cls: "tct-bases-quote-card" });
              const qBody = qc.createDiv({ cls: "tct-bases-quote-body" });
              qBody.createSpan({ cls: "tct-bases-quote-txt", text: `“${q.text}”` });
              if (q.userComment || q.aiRationale) {
                qBody.createDiv({
                  cls: "tct-bases-quote-note",
                  text: [q.userComment ? `Note: ${q.userComment}` : "", q.aiRationale ? `[AI] ${q.aiRationale}` : ""].filter(Boolean).join(" · "),
                });
              }
              const qMeta = qc.createDiv({ cls: "tct-bases-quote-jumps" });
              if (q.pageLabel) qMeta.createSpan({ cls: "tct-bases-quote-pg", text: `p. ${q.pageLabel}` });
              const pseudoAtom = {
                pageLabel: q.pageLabel || "",
                verbatimQuote: q.text || "",
                locator: {
                  notePath: this.selectedCell.filePath,
                  lineStart: q.line || 0,
                  zoteroAttachmentKey: q.zoteroAttachmentKey || "",
                  zoteroAnnotationKey: q.zoteroAnnotationKey || "",
                },
                backlinks: {
                  zoteroPdfUri: q.zoteroPdfUri || "",
                  zotflowUri: q.zotflowUri || "",
                  zoteroSelectUri: q.zoteroSelectUri || "",
                },
              };
              const pdfJumpUri = this.plugin.resolveBestPdfUri(pseudoAtom, { title: this.selectedCell.title, zotero: selZot });
              if (pdfJumpUri) {
                const pdfBtn = qMeta.createEl("button", { type: "button", cls: "tct-bases-jump-btn is-pdf" });
                appendBasesBtnIcon(pdfBtn, "file-symlink", "📄");
                pdfBtn.createSpan({ text: "PDF ↗" });
                setObsTip(pdfBtn, `Open highlighted PDF page${q.pageLabel ? ` (p. ${q.pageLabel})` : ""} in Zotero Desk or Zotero Reader`);
                pdfBtn.addEventListener("click", () => {
                  this.plugin.openExternalUri(pdfJumpUri, {
                    atom: pseudoAtom,
                    source: { title: this.selectedCell.title, zotero: selZot, obsidian: { primaryNotePath: this.selectedCell.filePath } },
                    newWindow: false,
                  });
                });
                if (this.plugin.getZoteroDeskApi() && PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
                  PipelineGuideUI.pairButtonWithDualOpenPopout(pdfBtn, {
                    winTip: `Open PDF${q.pageLabel ? ` (p. ${q.pageLabel})` : ""} in a floating Zotero Desk Reader window`,
                    onNewWindowOpen: () => {
                      this.plugin.openExternalUri(pdfJumpUri, {
                        atom: pseudoAtom,
                        source: { title: this.selectedCell.title, zotero: selZot, obsidian: { primaryNotePath: this.selectedCell.filePath } },
                        newWindow: true,
                      });
                    },
                  });
                }
              }
              if (selFile && q.line > 0) {
                const lnBtn = qMeta.createEl("button", { type: "button", cls: "tct-bases-jump-btn", text: `L${q.line}` });
                setObsTip(lnBtn, `Jump to line ${q.line} in ${selFile.basename}`);
                lnBtn.addEventListener("click", async () => {
                  if (PipelineGuideUI && typeof PipelineGuideUI.openObsidianFileTarget === "function") {
                    await PipelineGuideUI.openObsidianFileTarget(this.app, { file: selFile, lineNumber: q.line }, { newWindow: false });
                  } else {
                    const leaf = this.app.workspace.getLeaf("tab");
                    await leaf.openFile(selFile, { eState: { line: Math.max(0, q.line - 1) } });
                  }
                });
                if (PipelineGuideUI && typeof PipelineGuideUI.pairButtonWithDualOpenPopout === "function") {
                  PipelineGuideUI.pairButtonWithDualOpenPopout(lnBtn, {
                    winTip: `Open ${selFile.basename} at line ${q.line} in a floating pop-out window`,
                    onNewWindowOpen: async () => {
                      if (PipelineGuideUI && typeof PipelineGuideUI.openObsidianFileTarget === "function") {
                        await PipelineGuideUI.openObsidianFileTarget(this.app, { file: selFile, lineNumber: q.line }, { newWindow: true });
                      }
                    },
                  });
                }
              }
            }
          }
        }
      }
    }
  : null;

// ── Main Obsidian Plugin Class ──────────────────────────────────────────────

class TaxonomyConstellationPlugin extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, (await this.loadData()) || {});
    if (globalThis.__ASSTROLE_ATELIER_UNLOCKED__ === true && !this.settings.atelierUnlocked) {
      this.settings.atelierUnlocked = true;
    } else if (this.settings.atelierUnlocked) {
      globalThis.__ASSTROLE_ATELIER_UNLOCKED__ = true;
    }

    this.registerView(VIEW_TYPE_CONSTELLATION, (leaf) => new ConstellationView(leaf, this));
    if (SynthesisMatrixBasesView && typeof this.registerBasesView === "function") {
      try {
        this.registerBasesView("taxonomy-synthesis-matrix", {
          name: "Synthesis Matrix",
          icon: "table-2",
          factory: (controller, containerEl) => new SynthesisMatrixBasesView(controller, containerEl, this),
          options: () => [
            {
              type: "dropdown",
              key: "columnMode",
              displayName: "Matrix Columns",
              options: {
                slots: "9-Slot Chromatic Matrix",
                objectives: "Active Research Objectives",
                properties: "Corpus Synthesis Dossier (All Sources)",
                gaps: "Open Knowledge Gaps & Mavericks",
                methodology: "Methodological Breakdown",
              },
              default: "slots",
            },
            {
              type: "dropdown",
              key: "rowFilter",
              displayName: "Row Scope",
              options: {
                all: "All Markdown Sources",
                coded: "Coded / Literature Sources Only",
                gaps_mavericks: "Open Gaps, Mavericks & Tensions Only",
              },
              default: "all",
            },
            { type: "toggle", key: "showAuditShield", displayName: "Show Layer 4 Audit Shield", default: true },
            { type: "toggle", key: "compactRows", displayName: "Compact Rows", default: false },
          ],
        });
      } catch (e) {
        console.debug("[taxonomy-constellation] registerBasesView skipped", e);
      }
    }
    this.addRibbonIcon("sparkles", "Open Taxonomy Constellation", () => this.activateView());
    this.addSettingTab(new TaxonomyConstellationSettingTab(this.app, this));
    if (PipelineGuideUI && typeof PipelineGuideUI.installSuiteMultiWindowMenuGuard === "function") {
      PipelineGuideUI.installSuiteMultiWindowMenuGuard(this.app, (this.manifest && this.manifest.id) || "taxonomy-constellation");
    }
    this.registerWithSuiteRegistry();

    this.addCommand({
      id: "open-synthesis-matrix-base",
      name: "Open or create synthesis matrix (.base)",
      callback: () => this.openOrCreateSynthesisMatrixBase(),
    });

    this.addCommand({
      id: "constellation-open-command-center",
      name: "Open Aporia Atelier command center",
      callback: () => this.openCommandCenter("objectives"),
    });

    this.addCommand({
      id: "open-constellation",
      name: "Open workspace",
      callback: () => this.activateView(),
    });
    this.addCommand({
      id: "constellation-current-folder",
      name: "Harvest and open workspace for current folder",
      callback: async () => {
        const view = await this.activateView();
        if (view) await this.loadScopeIntoView({ kind: "current-folder" }, view);
      },
    });
    this.addCommand({
      id: "constellation-whole-vault",
      name: "Harvest and open workspace for whole vault",
      callback: async () => {
        const view = await this.activateView();
        if (view) await this.loadScopeIntoView({ kind: "whole-vault" }, view);
      },
    });
    this.addCommand({
      id: "constellation-demo-sandbox",
      name: "Launch 60-second interactive demo workspace",
      callback: async () => {
        const view = await this.activateView();
        if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      },
    });
    this.addCommand({
      id: "constellation-live-playground",
      name: "Launch 60-second live playground note",
      callback: () => this.launchLivePlayground(),
    });
    this.addCommand({
      id: "constellation-browse-discipline-presets",
      name: "Browse curated discipline methodology presets",
      callback: () => this.openDisciplinePresetsModal(),
    });
    this.addCommand({
      id: "constellation-unlock-atelier-epoche",
      name: "Epoché: unlock Atelier collector mural themes",
      callback: () => {
        this.unlockAtelierThemes();
      },
    });
    this.addCommand({
      id: "constellation-export-mural",
      name: "Export panoramic corpus synthesis mural (.excalidraw.md, .svg, .pdf)",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) openTctModal(new ExportConstellationModal(this.app, this, view.state), view.contentEl);
      },
    });
    this.addCommand({
      id: "constellation-export-matrix",
      name: "Export living .base and CSV evidence matrix",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) await this.exportMatrixAndBase(view.state);
      },
    });
    this.addCommand({
      id: "constellation-export-html",
      name: "Export standalone interactive HTML advisor brief",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) await this.exportStandaloneAdvisorBrief(view.state);
      },
    });
    this.addCommand({
      id: "constellation-how-to-read",
      name: "Open quick guide",
      callback: async () => {
        const view = await this.activateView();
        openTctModal(new HowToReadConstellationModal(this.app, this, () => {
          if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
        }), view && view.contentEl);
      },
    });
    this.addCommand({
      id: "constellation-open-tag-tree",
      name: "Open nested tag tree explorer",
      callback: async () => {
        const view = await this.activateView();
        openTctModal(new NestedTagTreeModal(this.app, this, view), view && view.contentEl);
      },
    });

    // File Explorer folder context menu
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (file instanceof TFolder) {
          menu.addItem((item) => {
            item.setTitle("Explore Folder in Taxonomy Constellation").setIcon("sparkles").onClick(async () => {
              const view = await this.activateView();
              if (view) await this.harvestFolderIntoView(file.path, view);
            });
          });
        }
      })
    );

    // Keep Aporia .base leaves upgraded & skinned even if user switches to a custom native table/cards view
    this.registerEvent(this.app.workspace.on("layout-change", () => this._scheduleAporiaBasesLeafSync()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this._scheduleAporiaBasesLeafSync()));
    if (typeof this.app.workspace.onLayoutReady === "function") {
      this.app.workspace.onLayoutReady(() => this._scheduleAporiaBasesLeafSync());
    } else {
      this._scheduleAporiaBasesLeafSync();
    }
  }

  onunload() {
    if (this._basesSyncTimer) {
      clearTimeout(this._basesSyncTimer);
      this._basesSyncTimer = null;
    }
    this._teardownNativeAporiaBasesHeaders();
    if (this._shimmerTimer) {
      clearTimeout(this._shimmerTimer);
      this._shimmerTimer = null;
    }
    try {
      const leaves = (this.app && this.app.workspace && typeof this.app.workspace.getLeavesOfType === "function")
        ? this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION) || []
        : [];
      for (const leaf of leaves) {
        const v = leaf && leaf.view;
        if (v && v.state && v.state.healthClickTimer) {
          clearTimeout(v.state.healthClickTimer);
          v.state.healthClickTimer = null;
        }
      }
    } catch (_) {}
    this.unregisterFromSuiteRegistry();
    if (PipelineGuideUI) {
      if (typeof PipelineGuideUI.dismissActiveWorkspaceMenu === "function") {
        try { PipelineGuideUI.dismissActiveWorkspaceMenu(null, this.app); } catch (_) {}
      }
      if (typeof PipelineGuideUI.teardownFloatingSuiteDocks === "function") {
        try { PipelineGuideUI.teardownFloatingSuiteDocks(this.app); } catch (_) {}
      }
      if (typeof PipelineGuideUI.teardownSuiteWorkspaceHistoryIfEmpty === "function") {
        try { PipelineGuideUI.teardownSuiteWorkspaceHistoryIfEmpty(this.app); } catch (_) {}
      }
      if (typeof PipelineGuideUI.teardownSuiteMultiWindowMenuGuard === "function") {
        try { PipelineGuideUI.teardownSuiteMultiWindowMenuGuard(this.app, (this.manifest && this.manifest.id) || "taxonomy-constellation"); } catch (_) {}
      }
    }
  }

  getSuiteRegistry() {
    const host = typeof window !== "undefined" ? window : globalThis;
    if (!host) return null;
    if (!host.__researcherSuiteRegistry || typeof host.__researcherSuiteRegistry.registerPlugin !== "function") {
      const plugins = new Map();
      const listeners = new Set();
      const notify = (ev, detail) => {
        for (const fn of [...listeners]) {
          try { fn(ev, detail); } catch (_) {}
        }
      };
      host.__researcherSuiteRegistry = {
        version: "1.0",
        registerPlugin(desc) {
          if (!desc || !desc.id) return null;
          const entry = Object.assign({ layer: 99, version: "", registeredAt: new Date().toISOString() }, desc);
          plugins.set(String(desc.id), entry);
          notify("register", entry);
          return entry;
        },
        unregisterPlugin(id) {
          const ok = plugins.delete(String(id || ""));
          if (ok) notify("unregister", { id });
          return ok;
        },
        getPlugin(id) { return plugins.get(String(id || "")) || null; },
        listPlugins() { return [...plugins.values()].sort((a, b) => (a.layer || 99) - (b.layer || 99) || String(a.name || "").localeCompare(String(b.name || ""))); },
        subscribe(fn) {
          if (typeof fn !== "function") return () => {};
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        getEgoNeighbors(keyOrPath, opts = {}) {
          for (const p of host.__researcherSuiteRegistry.listPlugins()) {
            if (p && typeof p.getEgoNeighbors === "function") {
              try {
                const res = p.getEgoNeighbors(keyOrPath, opts);
                if (Array.isArray(res) && res.length) return res;
              } catch (_) {}
            }
          }
          return [];
        },
        focusPaper(keyOrPath, opts = {}) {
          for (const p of host.__researcherSuiteRegistry.listPlugins()) {
            if (p && typeof p.focusPaper === "function") {
              try {
                return p.focusPaper(keyOrPath, opts);
              } catch (_) {}
            }
          }
          return false;
        },
      };
    }
    const existing = host.__researcherSuiteRegistry;
    if (typeof existing.getEgoNeighbors !== "function") {
      existing.getEgoNeighbors = (keyOrPath, opts = {}) => {
        const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
        for (const p of list) {
          if (p && typeof p.getEgoNeighbors === "function") {
            try {
              const res = p.getEgoNeighbors(keyOrPath, opts);
              if (Array.isArray(res) && res.length) return res;
            } catch (_) {}
          }
        }
        return [];
      };
    }
    if (typeof existing.focusPaper !== "function") {
      existing.focusPaper = (keyOrPath, opts = {}) => {
        const list = typeof existing.listPlugins === "function" ? existing.listPlugins() : [];
        for (const p of list) {
          if (p && typeof p.focusPaper === "function") {
            try {
              return p.focusPaper(keyOrPath, opts);
            } catch (_) {}
          }
        }
        return false;
      };
    }
    return existing;
  }

  getCachedConstellationBundle({ includeDemo = false } = {}) {
    try {
      const leaves = this.app?.workspace?.getLeavesOfType?.(VIEW_TYPE_CONSTELLATION) || [];
      for (const leaf of leaves) {
        const st = leaf?.view?.state;
        if (st && st.corpus && st.offlineGraph) {
          const isDemo = Boolean(st.corpus.isDemo);
          if (!isDemo || includeDemo) {
            return { corpus: st.corpus, offlineGraph: st.offlineGraph, isDemo, view: leaf.view };
          }
        }
      }
    } catch (_) {}
    if (this._lastConstellationBundle && this._lastConstellationBundle.corpus && this._lastConstellationBundle.offlineGraph) {
      if (!this._lastConstellationBundle.isDemo || includeDemo) {
        return this._lastConstellationBundle;
      }
    }
    return null;
  }

  matchSourceInCorpus(corpus, keyOrPath) {
    if (!corpus || !Array.isArray(corpus.sources) || !keyOrPath) return null;
    const rawTokens = new Set();
    const addTok = (val) => {
      const s = String(val || "").trim().toLowerCase();
      if (!s) return;
      rawTokens.add(s);
      const noAt = s.replace(/^@+/, "");
      if (noAt) rawTokens.add(noAt);
      const noExt = noAt.replace(/\.md$/i, "").replace(/\.pdf$/i, "");
      if (noExt) rawTokens.add(noExt);
      if (noExt.includes("/")) {
        const base = noExt.slice(noExt.lastIndexOf("/") + 1);
        if (base) rawTokens.add(base);
      }
    };
    if (typeof keyOrPath === "string") {
      addTok(keyOrPath);
    } else if (typeof keyOrPath === "object") {
      addTok(keyOrPath.sourceId);
      addTok(keyOrPath.path);
      addTok(keyOrPath.notePath);
      addTok(keyOrPath.citekey);
      addTok(keyOrPath.key);
      addTok(keyOrPath.itemKey);
      addTok(keyOrPath.zoteroItemKey);
      addTok(keyOrPath.title);
    }
    if (!rawTokens.size) return null;

    for (const s of corpus.sources) {
      if (!s) continue;
      const cands = [
        s.sourceId,
        s.notePath,
        s.citekey,
        s.zoteroItemKey,
        s.displayAuthorYear,
        s.title,
      ];
      for (const c of cands) {
        if (!c) continue;
        const low = String(c).trim().toLowerCase();
        const noAt = low.replace(/^@+/, "");
        const noExt = noAt.replace(/\.md$/i, "").replace(/\.pdf$/i, "");
        const base = noExt.includes("/") ? noExt.slice(noExt.lastIndexOf("/") + 1) : noExt;
        if (rawTokens.has(low) || rawTokens.has(noAt) || rawTokens.has(noExt) || (base && rawTokens.has(base))) {
          return s;
        }
      }
    }
    return null;
  }

  getEgoNeighbors(keyOrPath, { limit = 5, includeDemo = false } = {}) {
    const bundle = this.getCachedConstellationBundle({ includeDemo });
    if (!bundle || !bundle.corpus || !bundle.offlineGraph) return [];
    const matched = this.matchSourceInCorpus(bundle.corpus, keyOrPath);
    if (!matched) return [];

    const srcById = new Map((bundle.corpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((bundle.corpus.atoms || []).map((a) => [a.atomId, a]));
    const priorityByKind = {
      contradicts: 6,
      friction: 5,
      "swanson-abc": 5,
      "gap-resolved": 4,
      "gap-partial": 4,
      converges: 3,
      "direct-citation": 2,
    };
    const labelByKind = {
      contradicts: "Dialectical Clash",
      friction: "Dialectical Clash",
      "swanson-abc": "Swanson Bridge",
      "gap-resolved": "Gap → Finding",
      "gap-partial": "Gap → Finding",
      converges: "Method Twin",
      "direct-citation": "Citation Link",
    };

    const byOther = new Map();
    for (const e of bundle.offlineGraph.discoveryEdges || []) {
      if (!e || (e.sourceA !== matched.sourceId && e.sourceB !== matched.sourceId)) continue;
      const aIsSelf = e.sourceA === matched.sourceId;
      const otherId = aIsSelf ? e.sourceB : e.sourceA;
      if (!otherId || otherId === matched.sourceId) continue;
      const otherSrc = srcById.get(otherId);
      if (!otherSrc) continue;

      const aidSelf = aIsSelf ? e.atomIdA || e.atomA : e.atomIdB || e.atomB;
      const aidOther = aIsSelf ? e.atomIdB || e.atomB : e.atomIdA || e.atomA;
      const atomSelf = aidSelf ? atomById.get(aidSelf) : null;
      const atomOther = aidOther ? atomById.get(aidOther) : null;
      const kind = String(e.kind || "converges");
      const prio = priorityByKind[kind] || 1;
      const score = Number(e.score) || 0;

      const candidate = {
        id: otherSrc.sourceId,
        key: otherSrc.citekey || otherSrc.notePath || otherSrc.sourceId,
        itemKey: String(otherSrc.zoteroItemKey || "").trim(),
        path: String(otherSrc.notePath || "").trim(),
        citekey: String(otherSrc.citekey || "").replace(/^@+/, "").trim(),
        title: String(otherSrc.title || otherSrc.displayAuthorYear || otherSrc.sourceId).trim(),
        kind,
        edgeType: labelByKind[kind] || "Constellation Link",
        score,
        quoteActive: String((atomSelf && atomSelf.verbatimQuote) || e.summary || "").trim(),
        quoteNeighbor: String((atomOther && atomOther.verbatimQuote) || e.summary || "").trim(),
        pageActive: String((atomSelf && atomSelf.pageLabel) || "").trim(),
        pageNeighbor: String((atomOther && atomOther.pageLabel) || "").trim(),
        summary: String(e.summary || e.title || "").trim(),
        pivot: String(e.pivotB || "").trim(),
        _prio: prio,
      };
      const prev = byOther.get(otherId);
      if (!prev || candidate._prio > prev._prio || (candidate._prio === prev._prio && candidate.score > prev.score)) {
        byOther.set(otherId, candidate);
      }
    }

    const cap = Math.max(1, Math.min(10, Number(limit) || 5));
    return [...byOther.values()]
      .sort((a, b) => b._prio - a._prio || b.score - a.score || a.title.localeCompare(b.title))
      .slice(0, cap)
      .map(({ _prio, ...clean }) => clean);
  }

  async focusPaper(keyOrPath, opts = {}) {
    const view = await this.activateView();
    if (!view) return false;
    let matched = this.matchSourceInCorpus(view.state?.corpus, keyOrPath);
    if (!matched || view.state?.corpus?.isDemo) {
      const pathHint =
        typeof keyOrPath === "string"
          ? keyOrPath
          : String((keyOrPath && (keyOrPath.path || keyOrPath.notePath)) || opts.folderPath || "").trim();
      const folderPath = pathHint && pathHint.includes("/") ? pathHint.slice(0, pathHint.lastIndexOf("/")) : "";
      if (folderPath && typeof this.harvestFolderIntoView === "function") {
        await this.harvestFolderIntoView(folderPath, view);
        matched = this.matchSourceInCorpus(view.state?.corpus, keyOrPath);
      }
      if (!matched && typeof this.loadScopeIntoView === "function") {
        await this.loadScopeIntoView({ kind: "whole-vault" }, view);
        matched = this.matchSourceInCorpus(view.state?.corpus, keyOrPath);
      }
    }
    if (matched && typeof view.focusSource === "function") {
      return view.focusSource(matched.sourceId);
    }
    return false;
  }

  getChronicleLevelReport(opts = {}) {
    const o = opts && typeof opts === "object" ? opts : {};
    const bundle = this._lastConstellationBundle || this.getCachedConstellationBundle({ includeDemo: true }) || {};
    const isDemo = Boolean(bundle.isDemo || (bundle.corpus && bundle.corpus.isDemo));
    const g = bundle.offlineGraph || {};
    const rawCorpus = bundle.corpus;
    const sources = Array.isArray(rawCorpus && rawCorpus.sources)
      ? rawCorpus.sources
      : Array.isArray(rawCorpus)
      ? rawCorpus
      : [];
    const nCount = Array.isArray(g.nodes)
      ? g.nodes.length
      : sources.length > 0
      ? sources.length
      : Array.isArray(g.paperGraph && g.paperGraph.nodes)
      ? g.paperGraph.nodes.length
      : 0;
    const eCount = Array.isArray(g.edges)
      ? g.edges.length
      : Array.isArray(g.discoveryEdges)
      ? g.discoveryEdges.length
      : Array.isArray(g.paperGraph && g.paperGraph.edges)
      ? g.paperGraph.edges.length
      : 0;
    const clusterCount = Array.isArray(g.clusters)
      ? g.clusters.length
      : Array.isArray(g.communities)
      ? g.communities.length
      : 0;
    const bridgeCount = Array.isArray(g.swansonBridges) ? g.swansonBridges.length : 0;
    const hasActivity = (nCount > 0 || eCount > 0) && !(o.autoSnapshot && isDemo);
    const runAt = hasActivity ? (bundle.updatedAt || new Date().toISOString()) : "";
    const citekeys = hasActivity && !isDemo
      ? sources.map((s) => s && s.citekey).filter(Boolean).slice(0, 300)
      : [];
    return {
      levelCode: "L3",
      hasRun: hasActivity,
      runAt,
      pluginId: "taxonomy-constellation",
      pluginName: "Taxonomy Constellation",
      platform: "obsidian",
      headline: hasActivity
        ? `${nCount} corpus nodes · ${eCount} synthesis edges · ${clusterCount} Louvain clusters · ${bridgeCount} Swanson bridges${isDemo ? " (Starter Demo)" : ""}`
        : "No Constellation synthesis graph built yet",
      metrics: hasActivity
        ? {
            graphNodes: nCount,
            synthesisEdges: eCount,
            louvainClusters: clusterCount,
            swansonBridges: bridgeCount,
          }
        : {},
      rehydration: citekeys.length ? { citekeys } : {},
    };
  }

  async stagePathsInShareKit(paths, { openDrawer = true } = {}) {
    const clean = (Array.isArray(paths) ? paths : [paths])
      .map((p) => normalizePath(String(p || "").trim()))
      .filter(Boolean);
    if (!clean.length) return false;
    const g = typeof window !== "undefined" ? window : globalThis;
    const reg = g && g.__researcherSuiteRegistry;
    if (reg && typeof reg.stageAssetsInShareKit === "function") {
      await reg.stageAssetsInShareKit(clean, { openDrawer });
      return true;
    }
    const triage = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("taxonomy-pdf-triage") : null;
    if (triage && typeof triage.stageAssetsInShareKit === "function") {
      await triage.stageAssetsInShareKit(clean, { openDrawer });
      return true;
    }
    if (PipelineGuideUI && typeof PipelineGuideUI.stageUniversalShareKitAssets === "function") {
      const uRes = await PipelineGuideUI.stageUniversalShareKitAssets(this.app, clean, {
        openDrawer,
        sourceLabel: "Taxonomy Constellation",
        stageId: "l3",
      });
      return Boolean(uRes && uRes.ok);
    }
    const doc = (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
    const msg = `Saved to ${clean[0]} and ready for Colleague Share Kit staging.`;
    if (PipelineGuideUI && typeof PipelineGuideUI.showWindowAwareNotice === "function") {
      PipelineGuideUI.showWindowAwareNotice(doc, msg);
    } else {
      new Notice(msg);
    }
    return false;
  }

  registerWithSuiteRegistry() {
    const reg = this.getSuiteRegistry();
    if (!reg) return;
    try {
      const getEgo = (keyOrPath, opts) => this.getEgoNeighbors(keyOrPath, opts);
      const focusP = (keyOrPath, opts) => this.focusPaper(keyOrPath, opts);
      const getAssetFolders = () => [this.settings.outputFolder || "_Constellation_Exports"];
      const getChronicle = (opts) => this.getChronicleLevelReport(opts);
      const entry = reg.registerPlugin({
        id: "taxonomy-constellation",
        name: "Taxonomy Constellation",
        layer: 3,
        version: this.manifest?.version || "1.12.6",
        getHealth: () => this.getSuiteHealthStatus(),
        getAssetFolders,
        getChronicleLevelReport: getChronicle,
        getPalette: () => this.resolveActiveTaxonomy(),
        applyPalette: async (slots) => {
          await this.refreshCompanionPalette({ slots });
        },
        getEgoNeighbors: getEgo,
        focusPaper: focusP,
        getActions: () => [
          {
            label: "🌌 Open Constellation",
            tooltip: "Open Taxonomy Constellation cross-corpus synthesis view",
            run: () => this.activateView(),
          },
        ],
      });
      if (entry && typeof entry.getEgoNeighbors !== "function") entry.getEgoNeighbors = getEgo;
      if (entry && typeof entry.focusPaper !== "function") entry.focusPaper = focusP;
      if (entry && typeof entry.getAssetFolders !== "function") entry.getAssetFolders = getAssetFolders;
      if (entry && typeof entry.getChronicleLevelReport !== "function") entry.getChronicleLevelReport = getChronicle;
    } catch (_) {}
  }

  unregisterFromSuiteRegistry() {
    const reg = this.getSuiteRegistry();
    if (!reg) return;
    try {
      reg.unregisterPlugin("taxonomy-constellation");
    } catch (_) {}
  }

  async openCommandCenter(tab = "objectives") {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const tpt = plugins["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.activateCommandCenterView === "function") {
      return await tpt.activateCommandCenterView(tab);
    }
    new Notice("Install or update Taxonomy Triage (v1.13.0+) to open the Aporia Atelier Command Center.");
    return null;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async activateView(sourceEl = null) {
    const sourceDoc = (sourceEl && sourceEl.ownerDocument) || (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION);
    if (existing.length) {
      await this.app.workspace.revealLeaf(existing[0]);
      focusRevealedTctLeaf(existing[0], sourceDoc, "Taxonomy Constellation");
      return existing[0].view;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: VIEW_TYPE_CONSTELLATION, active: true });
    await this.app.workspace.revealLeaf(leaf);
    return leaf.view;
  }

  // ── Companion Discovery: Palette, Objectives & SecretStorage Credentials ──

  resolveActiveTaxonomy() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const nt = plugins["taxonomy-notetaker"];
    if (nt && nt.settings && Array.isArray(nt.settings.slots) && nt.settings.slots.length) {
      return { source: "taxonomy-notetaker", slots: nt.settings.slots };
    }
    const tpt = plugins["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.resolveActiveTaxonomy === "function") {
      try { return tpt.resolveActiveTaxonomy(); } catch (_) {}
    }
    if (Array.isArray(this.settings.customSlots) && this.settings.customSlots.length) {
      return { source: "constellation-custom", slots: this.settings.customSlots };
    }
    return { source: "built-in", slots: Core.DEFAULT_SLOTS };
  }

  resolveActiveProfiles() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const tpt = plugins["taxonomy-pdf-triage"];
    const inherited = (tpt && tpt.settings && Array.isArray(tpt.settings.researchProfiles)) ? tpt.settings.researchProfiles : [];
    const own = Array.isArray(this.settings.researchProfiles) ? this.settings.researchProfiles : [];
    const combined = [...inherited, ...own];
    const seen = new Set();
    return combined.filter((p) => {
      if (!p || !p.id || seen.has(p.id)) return false;
      seen.add(p.id);
      if (p.archived || p.enabled === false) return false;
      if (p.enabledInConstellation === false) return false;
      return true;
    });
  }

  async readSecret(kind) {
    const keys = SECRET_KEYS[kind] || [];
    const store = this.app && this.app.secretStorage;
    if (store && typeof store.getSecret === "function") {
      for (const k of keys) {
        try {
          const val = await store.getSecret(k);
          if (val && String(val).trim()) return String(val).trim();
        } catch (_) {}
      }
    }
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const tpt = plugins["taxonomy-pdf-triage"];
    const field = `${kind}ApiKey`;
    if (this.settings[field]) return this.settings[field];
    if (tpt && tpt.settings && tpt.settings[field]) return tpt.settings[field];
    return "";
  }

  async resolveLlmConfig() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const tpt = this.settings.inheritTriageConfig ? plugins["taxonomy-pdf-triage"] : null;
    const src = (tpt && tpt.settings) || this.settings;
    const provider = String(src.provider || this.settings.provider || "gemini").toLowerCase();
    const apiKey = await this.readSecret(provider);
    return {
      provider,
      apiKey,
      model:
        provider === "openai"
          ? src.openaiModel || this.settings.openaiModel
          : provider === "anthropic"
          ? src.anthropicModel || this.settings.anthropicModel
          : src.geminiModel || this.settings.geminiModel,
      baseURL: src.openaiBaseURL || this.settings.openaiBaseURL || "http://localhost:11434/v1",
      jsonMode: src.openaiJsonMode !== false,
    };
  }

  isLocalLlmConfig(cfg) {
    const prov = String((cfg && cfg.provider) || "").toLowerCase().trim();
    if (prov === "ollama" || prov === "lmstudio") return true;
    if (typeof Core.isLocalLLM === "function" && Core.isLocalLLM(cfg)) return true;
    if (prov === "openai") {
      const url = String((cfg && (cfg.baseURL || cfg.openaiBaseURL)) || "").trim();
      if (/^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\]|0\.0\.0\.0)(?::\d+)?(?:\/|$)/i.test(url)) return true;
    }
    return false;
  }

  async loadVaultIrbStoreFailClosed() {
    const vault = this.app && this.app.vault;
    if (!vault) return null;
    const keyPath = normalizePath(TCT_IRB_KEY_PATH);
    const rawAbstract = typeof vault.getAbstractFileByPath === "function"
      ? vault.getAbstractFileByPath(keyPath)
      : null;
    const keyFile =
      rawAbstract && typeof rawAbstract === "object" && (rawAbstract instanceof TFile || typeof rawAbstract.path === "string")
        ? rawAbstract
        : null;
    const adapter = vault.adapter;
    let existsViaAdapter = false;
    if (!keyFile && adapter && typeof adapter.exists === "function") {
      try {
        existsViaAdapter = Boolean(await adapter.exists(keyPath));
      } catch (err) {
        throw new Error(
          `IRB Pseudonym Shield fail-closed: could not inspect ${keyPath} (${err && err.message ? err.message : String(err)}). Cloud LLM request blocked.`
        );
      }
    }
    if (!keyFile && !existsViaAdapter) return null;

    let rawText = "";
    try {
      if (keyFile && typeof vault.read === "function") {
        rawText = await vault.read(keyFile);
      } else if (adapter && typeof adapter.read === "function") {
        rawText = await adapter.read(keyPath);
      } else {
        throw new Error("Vault reader unavailable for IRB key file.");
      }
    } catch (err) {
      throw new Error(
        `IRB Pseudonym Shield fail-closed: ${keyPath} exists but could not be read (${err && err.message ? err.message : String(err)}). Cloud LLM request blocked.`
      );
    }

    let parsed;
    try {
      parsed = JSON.parse(String(rawText || ""));
    } catch (err) {
      throw new Error(
        `IRB Pseudonym Shield fail-closed: ${keyPath} contains corrupt JSON (${err && err.message ? err.message : String(err)}). Cloud LLM request blocked.`
      );
    }
    try {
      return tctNormalizeIrbStore(parsed);
    } catch (err) {
      throw new Error(
        `IRB Pseudonym Shield fail-closed: ${keyPath} is invalid (${err && err.message ? err.message : String(err)}). Cloud LLM request blocked.`
      );
    }
  }

  async scrubPromptForIrbIfCloud(promptObj, cfg) {
    if (!promptObj || typeof promptObj !== "object") {
      return { promptObj, replacements: 0, localBypass: false };
    }
    if (this.isLocalLlmConfig(cfg)) {
      return { promptObj, replacements: 0, localBypass: true };
    }
    const g = typeof window !== "undefined" ? window : globalThis;
    const reg = g && g.__researcherSuiteRegistry;
    let scrubFn = null;
    if (reg && typeof reg.scrubIrbText === "function") {
      scrubFn = (s) => {
        try {
          const res = reg.scrubIrbText(s);
          if (!res || typeof res.text !== "string") {
            throw new Error("Registry IRB scrubber returned invalid output.");
          }
          return { text: res.text, replacements: Number(res.replacements) || 0 };
        } catch (err) {
          throw new Error(
            `IRB Pseudonym Shield fail-closed: ${err && err.message ? err.message : String(err)}. Cloud LLM request blocked.`
          );
        }
      };
    } else {
      const store = await this.loadVaultIrbStoreFailClosed();
      if (store && store.enabled !== false && store.entries.length > 0) {
        scrubFn = (s) => tctScrubTextWithStore(s, store);
      }
    }
    if (!scrubFn) {
      return { promptObj, replacements: 0, localBypass: false };
    }
    let total = 0;
    const next = Object.assign({}, promptObj);
    for (const field of ["system", "user", "jsonExample"]) {
      if (typeof next[field] === "string" && next[field]) {
        const res = scrubFn(next[field]);
        next[field] = res.text;
        total += res.replacements || 0;
      }
    }
    return { promptObj: next, replacements: total, localBypass: false };
  }

  async callLlmWithIrbGuard(cfg, promptObj) {
    const guarded = await this.scrubPromptForIrbIfCloud(promptObj, cfg);
    return await Core.callLLM(cfg, guarded.promptObj, httpObsidian);
  }

  // ── Scope Harvesting (Vault Markdown + ZotFlow openCursor + Zotero localhost:23119) ──

  async loadScopeIntoView(choice, view) {
    if (!choice || !view) return;
    if (choice.kind === "demo") {
      view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      return;
    }
    if (choice.kind === "current-folder") {
      const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
      const folderPath = mdView && mdView.file && mdView.file.parent ? mdView.file.parent.path : "";
      await this.harvestFolderIntoView(folderPath, view);
      return;
    }
    if (choice.kind === "pick-folder") {
      const folders = this.app.vault.getAllLoadedFiles().filter((f) => f instanceof TFolder);
      openTctModal(new FolderSuggestModal(this.app, folders, (folder) => this.harvestFolderIntoView(folder.path, view)), view && view.contentEl);
      return;
    }
    if (choice.kind === "multi-select") {
      const files = this.app.vault.getMarkdownFiles();
      openTctModal(new MultiSelectNotesModal(this.app, files, (picked) => this.harvestFilesIntoView(picked, `${picked.length} Selected Notes`, view)), view && view.contentEl);
      return;
    }
    if (choice.kind === "triage-report") {
      const reports = this.app.vault.getMarkdownFiles().filter((f) => f.path.includes("_Triage_Reports") || /triage\s+report/i.test(f.basename));
      if (!reports.length) {
        new Notice("No _Triage_Reports/ files found in vault.");
        return;
      }
      openTctModal(new MultiSelectNotesModal(this.app, reports, (picked) => this.harvestTriageReportsIntoView(picked, view)), view && view.contentEl);
      return;
    }
    if (choice.kind === "zotero-collection") {
      const zdApi = this.getZoteroDeskApi();
      if (zdApi) {
        const zdCols = this.listZoteroDeskCollections(zdApi);
        if (zdCols.length) {
          const picker = new FuzzySuggestModal(this.app);
          picker.getItems = () => zdCols;
          picker.getItemText = (c) => `${c.name} (${c.count})`;
          picker.onChooseItem = async (col) => {
            const n = new Notice(`Harvesting Zotero Desk collection "${col.name}"...`, 0);
            try {
              const allRows = zdApi.getItems() || [];
              const colRows = allRows.filter(
                (r) => r && r.libraryScope === col.libraryScope && Array.isArray(r.collectionKeys) && r.collectionKeys.some((ck) => String(ck || "").toUpperCase() === col.key)
              );
              const zotItems = this.buildZoteroApiItemsFromDesk(zdApi, colRows);
              const corpus = Core.harvestCorpus(
                { zoteroItems: zotItems },
                {
                  taxonomy: this.resolveActiveTaxonomy(),
                  scopeLabel: `Zotero: ${col.name}`,
                  vaultName: this.app.vault.getName ? this.app.vault.getName() : "Vault",
                  preferZotFlow: false,
                }
              );
              view.loadCorpusBundle({ corpus, activeProfiles: this.resolveActiveProfiles() });
            } catch (err) {
              new Notice(`Zotero Desk harvest failed: ${err && err.message ? err.message : String(err)}`);
            } finally {
              n.hide();
            }
          };
          openTctModal(picker, view && view.contentEl);
          return;
        }
      }
      if (!this.settings.enableZoteroLocalApi) {
        new Notice("Install/index Zotero Desk or enable Zotero 7 Local API (http://localhost:23119) in Settings first.");
        return;
      }
      try {
        const cols = await fetchZoteroLocalCollections(this.app);
        if (!cols.length) {
          new Notice(`No Zotero collections returned from ${resolveZoteroLocalApiBase(this.app)}.`);
          return;
        }
        const picker = new FuzzySuggestModal(this.app);
        picker.getItems = () => cols;
        picker.getItemText = (c) => c.name;
        picker.onChooseItem = async (col) => {
          const n = new Notice(`Harvesting Zotero collection "${col.name}"...`, 0);
          try {
            const zotItems = await fetchZoteroCollectionItemsWithChildren(col.key, this.app);
            const corpus = Core.harvestCorpus(
              { zoteroItems: zotItems },
              {
                taxonomy: this.resolveActiveTaxonomy(),
                scopeLabel: `Zotero: ${col.name}`,
                vaultName: this.app.vault.getName ? this.app.vault.getName() : "Vault",
                preferZotFlow: Boolean(this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
              }
            );
            view.loadCorpusBundle({ corpus, activeProfiles: this.resolveActiveProfiles() });
          } catch (err) {
            new Notice(`Zotero harvest failed: ${err && err.message ? err.message : String(err)}`);
          } finally {
            n.hide();
          }
        };
        openTctModal(picker, view && view.contentEl);
      } catch (err) {
        new Notice(`Zotero 7 Local API (localhost:23119) unreachable: ${err && err.message ? err.message : String(err)}`);
      }
      return;
    }
    if (choice.kind === "whole-vault") {
      await this.harvestFilesIntoView(this.app.vault.getMarkdownFiles(), "Whole Vault", view);
    }
  }

  async harvestFolderIntoView(folderPath, view) {
    const rawPath =
      typeof folderPath === "string"
        ? folderPath
        : folderPath && typeof folderPath.path === "string"
        ? folderPath.path
        : "";
    let targetView = view;
    if (!targetView || typeof targetView.loadCorpusBundle !== "function") {
      const leaf = await this.activateView();
      targetView = leaf && leaf.view;
    }
    const prefix = rawPath ? `${rawPath.replace(/\/+$/, "")}/` : "";
    const files = this.app.vault.getMarkdownFiles().filter((f) => (!prefix ? true : f.path.startsWith(prefix)));
    await this.harvestFilesIntoView(files, rawPath || "Vault Root", targetView);
  }

  async harvestTriageReportsIntoView(reportFiles, view) {
    if (!Array.isArray(reportFiles) || !reportFiles.length) return;
    const allMd = this.app.vault.getMarkdownFiles();
    const byPath = new Map(allMd.map((f) => [f.path.toLowerCase(), f]));
    const byBase = new Map();
    const byNormBase = new Map();
    const normTitle = (s) => String(s || "").toLowerCase().replace(/^@/, "").replace(/[^a-z0-9]+/g, "");
    for (const f of allMd) {
      const bLower = f.basename.toLowerCase();
      if (!byBase.has(bLower)) byBase.set(bLower, f);
      const nb = normTitle(f.basename);
      if (nb && !byNormBase.has(nb)) byNormBase.set(nb, f);
    }

    const resolvedMap = new Map();
    const extraProfiles = [];
    for (const rf of reportFiles) {
      resolvedMap.set(rf.path, rf);
      const txt = await this.app.vault.cachedRead(rf);
      const meta = Core.harvestTriageReportMeta(txt, { path: rf.path });

      // Reload embedded Methodology Pack Research Objectives if present
      if (meta && meta.pack) {
        const rawProfs = Array.isArray(meta.pack.objectives)
          ? meta.pack.objectives
          : meta.pack.objective
          ? [meta.pack.objective]
          : [];
        for (const p of rawProfs) {
          if (p && p.id && !extraProfiles.some((x) => x.id === p.id)) extraProfiles.push(p);
        }
      }

      // Resolve every Paper row in the Triage Report back to its actual vault note
      for (const row of (meta && meta.sourceHealth) || []) {
        const candidates = [row.linkTarget, row.title].filter(Boolean);
        let found = null;
        for (const cand of candidates) {
          const clean = String(cand).replace(/\.md$/i, "").trim();
          const low = clean.toLowerCase();
          found =
            byPath.get(`${low}.md`) ||
            byPath.get(low) ||
            byBase.get(low) ||
            byBase.get(`@${low}`) ||
            byNormBase.get(normTitle(clean)) ||
            null;
          if (found) break;
        }
        if (found) resolvedMap.set(found.path, found);
      }

      // Fallback: if report scope names a folder (e.g. "Batch Highlight Folder: Zing_Test_Sandbox (6 notes)"), include matching folder files
      if (resolvedMap.size <= reportFiles.length && meta && meta.scope) {
        const folderM = /Folder:\s*([^(]+?)(?:\s*\(|$)/i.exec(meta.scope);
        if (folderM) {
          const fHint = folderM[1].trim().toLowerCase();
          for (const f of allMd) {
            if (f.path.toLowerCase().includes(`/${fHint}/`) || f.path.toLowerCase().startsWith(`${fHint}/`)) {
              resolvedMap.set(f.path, f);
            }
          }
        }
      }
    }

    const label = reportFiles.length === 1 ? `Triage Report (${reportFiles[0].basename})` : `${reportFiles.length} Triage Reports`;
    await this.harvestFilesIntoView([...resolvedMap.values()], label, view, { extraProfiles });
  }

  async findCodedVaultMarkdownFiles() {
    if (!this.app || !this.app.vault || typeof this.app.vault.getMarkdownFiles !== "function") return [];
    const outFolder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    const allFiles = this.app.vault.getMarkdownFiles();
    const matched = [];
    for (const f of allFiles) {
      const p = String((f && f.path) || "");
      if (
        !p ||
        p.startsWith("_Study_Chronicles/") ||
        p.startsWith("_Demo/") ||
        p.startsWith("_Taxonomy_Playground/") ||
        p.startsWith(`${outFolder}/`) ||
        p.endsWith(".excalidraw.md")
      ) {
        continue;
      }
      let isCoded = false;
      if (this.app.metadataCache && typeof this.app.metadataCache.getFileCache === "function") {
        const cache = this.app.metadataCache.getFileCache(f);
        const fm = cache && cache.frontmatter;
        if (fm && (fm.tpt_visual_book || fm.visual_book || fm.tzs_synced_at || fm.cluster || fm.tct_cluster)) {
          isCoded = true;
        }
        if (!isCoded && cache && Array.isArray(cache.tags) && cache.tags.some((t) => /^#(?:slot-|tnt-|code\/)/i.test(String(t && t.tag)))) {
          isCoded = true;
        }
      }
      if (!isCoded && typeof this.app.vault.cachedRead === "function") {
        try {
          const content = await this.app.vault.cachedRead(f);
          if (
            content &&
            (
              content.includes("[!tnt-") ||
              content.includes("[!zotflow-") ||
              content.includes("<mark") ||
              content.includes("background-color:") ||
              content.includes("text-decoration-color:") ||
              content.includes("tpt_visual_book") ||
              content.includes("tpt-batch-report-v1") ||
              content.includes("data-annotation=") ||
              content.includes("tzs_synced_at:") ||
              content.includes("TNT_META_START")
            )
          ) {
            isCoded = true;
          }
        } catch (_) {}
      }
      if (isCoded) matched.push(f);
    }
    return matched;
  }

  async harvestFilesIntoView(files, scopeLabel, view, { extraProfiles = [], notice: showReadyNotice = true, silentIfEmpty = false } = {}) {
    if (!view || typeof view.loadCorpusBundle !== "function") {
      const leaf = await this.activateView();
      view = leaf && leaf.view;
      if (!view || typeof view.loadCorpusBundle !== "function") return;
    }
    const notice = showReadyNotice ? new Notice(`Harvesting epistemic atoms from ${files.length} notes...`, 0) : null;
    try {
      const markdownNotes = [];
      const zotKeys = new Set();
      const addZotKeysFromContent = (content) => {
        const fmRe = /zotero[_-]key:\s*["']?([A-Za-z0-9]{8})["']?/gi;
        const uriRe = /(?:zotero:\/\/select\/(?:library|groups\/\d+)\/items\/|zotero\.org(?:\/|%2F)(?:users|groups)(?:\/|%2F)\d+(?:\/|%2F)items(?:\/|%2F))([A-Za-z0-9]{8})/gi;
        let m;
        while ((m = fmRe.exec(content)) !== null) zotKeys.add(m[1].toUpperCase());
        while ((m = uriRe.exec(content)) !== null) zotKeys.add(m[1].toUpperCase());
      };

      for (const f of files) {
        const content = await this.app.vault.cachedRead(f);
        if (
          !content ||
          (
            !content.includes("[!tnt-") &&
            !content.includes("[!zotflow-") &&
            !content.includes("<mark") &&
            !content.includes("background-color:") &&
            !content.includes("text-decoration-color:") &&
            !content.includes("tpt_visual_book") &&
            !content.includes("tpt-batch-report-v1") &&
            !content.includes("data-annotation=") &&
            !content.includes("tzs_synced_at:") &&
            !content.includes("TNT_META_START")
          )
        ) {
          continue;
        }
        addZotKeysFromContent(content);
        markdownNotes.push({ path: f.path, content });
      }

      let zoteroDeskItems = [];
      const zdApi = this.getZoteroDeskApi();
      if (zdApi && zotKeys.size > 0) {
        try {
          const matchedRows = [];
          const seenRowIds = new Set();
          for (const zk of zotKeys) {
            const row = typeof zdApi.getItemByKey === "function" ? zdApi.getItemByKey(zk) : null;
            if (row && !seenRowIds.has(row.id || `${row.libraryScope}:${row.key}`)) {
              seenRowIds.add(row.id || `${row.libraryScope}:${row.key}`);
              matchedRows.push(row);
            }
          }
          if (matchedRows.length) {
            zoteroDeskItems = this.buildZoteroApiItemsFromDesk(zdApi, matchedRows);
          }
        } catch (_) {
          zoteroDeskItems = [];
        }
      }

      let zotflowRecords = null;
      if (!zoteroDeskItems.length && this.settings.enableZotFlowIdb && zotKeys.size > 0) {
        try {
          zotflowRecords = await readZotFlowIdbStreaming({ filterParentKeys: zotKeys });
        } catch (_) {
          zotflowRecords = null;
        }
      }

      const corpus = Core.harvestCorpus(
        {
          markdownNotes,
          zotflowRecords,
          zoteroItems: zoteroDeskItems.length ? zoteroDeskItems : undefined,
        },
        {
          taxonomy: this.resolveActiveTaxonomy(),
          scopeLabel,
          vaultName: this.app.vault.getName ? this.app.vault.getName() : "Vault",
          preferZotFlow: Boolean(!zdApi && this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
        }
      );

      if (!corpus.sources.length) {
        if (!silentIfEmpty) {
          view.loadCorpusBundle({ corpus, activeProfiles: this.resolveActiveProfiles() }, { notice: false });
          new Notice(`No taxonomy-coded passages found in "${scopeLabel}". Switch scope or load Starter Demo from the canvas card.`);
        }
        return;
      }

      const graph = Core.analyzeCorpusOffline(corpus, {
        resolution: this.settings.louvainResolution,
        excludeArchivalSlot8FromClaims: this.settings.excludeArchivalSlot8,
      });
      const baseProfiles = this.resolveActiveProfiles();
      const mergedProfiles = [...baseProfiles];
      for (const p of extraProfiles || []) {
        if (p && p.id && !mergedProfiles.some((x) => x.id === p.id)) mergedProfiles.push(p);
      }
      view.loadCorpusBundle({ corpus, offlineGraph: graph, activeProfiles: mergedProfiles }, { notice: showReadyNotice });
    } finally {
      if (notice) notice.hide();
    }
  }

  // ── Navigation, Demo Materialization, Block Anchor Hydration, Objective Saving & Zotero Write-Back ──

  isDemoUriOrAtom(uri = "", atom = null, source = null) {
    const u = String(uri || "");
    if (/\/items\/(?:PDF0000\d|DEMO_)/i.test(u)) return true;
    const np = String(atom?.locator?.notePath || source?.obsidian?.primaryNotePath || "");
    if (np.startsWith("_Demo/")) return true;
    return false;
  }

  getBundledDemoNoteByPath(filePath) {
    const clean = String(filePath || "").replace(/^\/+/, "");
    if (!clean) return null;
    if (!this._demoNotesByPath) {
      this._demoNotesByPath = new Map();
      try {
        const bundle = Core.buildStarterDemoCorpus();
        for (const n of bundle?.demoNotes || []) {
          if (n && n.path && typeof n.content === "string") {
            this._demoNotesByPath.set(n.path, n.content);
          }
        }
      } catch (_) {}
    }
    return this._demoNotesByPath.get(clean) || null;
  }

  async ensureVaultFolderPath(folderPath) {
    const parts = String(folderPath || "").split("/").filter(Boolean);
    let cur = "";
    for (const seg of parts) {
      cur = cur ? `${cur}/${seg}` : seg;
      const existing = this.app.vault.getAbstractFileByPath(cur);
      if (!existing) {
        try {
          await this.app.vault.createFolder(cur);
        } catch (_) {}
      }
    }
  }

  async materializeDemoNoteIfNeeded(filePath) {
    const existing = this.app.vault.getAbstractFileByPath(filePath);
    if (existing instanceof TFile) return { file: existing, created: false };
    const demoContent = this.getBundledDemoNoteByPath(filePath);
    if (!demoContent) return { file: null, created: false };
    const slash = filePath.lastIndexOf("/");
    if (slash > 0) await this.ensureVaultFolderPath(filePath.slice(0, slash));
    const createdFile = await this.app.vault.create(filePath, demoContent);
    new Notice(`✨ Created Starter Demo note in vault: ${filePath}`);
    return { file: createdFile, created: true };
  }

  openDemoPassagePreviewModal({ uri = "", atom = null, source = null, view = null } = {}) {
    const modal = new Modal(this.app);
    const { contentEl } = modal;
    contentEl.empty();
    modal.modalEl?.addClass("tct-modal");

    const title = source?.title || atom?.citekey || "Starter Demo Paper";
    renderTctModalHeader(modal, `Starter Demo Passage — ${title}`, "Starter Demo");

    const noteBanner = contentEl.createDiv({ cls: "tct-demo-info-box" });
    noteBanner.createEl("strong", { text: "Bundled Synthetic Demo Paper (No Local Zotero PDF)" });
    noteBanner.createDiv({
      cls: "setting-item-description",
      text: "The 60-second Human-AI Trust Starter Demo uses synthetic CC-BY citations (PDF00001–PDF00008), so there is no local PDF inside your Zotero library to jump to. Create the Demo Markdown note in your vault to read the full source, or switch Scope to your own Vault / Zotero collection for live PDF page jumps.",
    });

    if (atom?.verbatimQuote) {
      const qBox = contentEl.createDiv({ cls: "tct-card" });
      qBox.createEl("strong", {
        text: `${source?.citekey || atom.citekey || ""}${atom.pageLabel ? ` · p. ${atom.pageLabel}` : ""}`,
      });
      qBox.createDiv({ cls: "tct-quote-text", text: `"${atom.verbatimQuote}"` });
      if (atom.aiRationale || atom.userComment) {
        qBox.createDiv({
          cls: "setting-item-description",
          text: [atom.userComment, atom.aiRationale].filter(Boolean).join(" · "),
        });
      }
    }

    const row = contentEl.createDiv({ cls: "tct-header-group" });
    const notePath = atom?.locator?.notePath || source?.obsidian?.primaryNotePath || "";
    if (notePath) {
      const openNoteBtn = row.createEl("button", { cls: "tct-btn is-primary", text: "📝 Create & Open Demo Note" });
      openNoteBtn.addEventListener("click", async () => {
        modal.close();
        if (atom) await this.openNoteAtAtom(atom, source);
        else await this.openVaultPath(notePath);
      });
    }
    if (view) {
      const scopeBtn = row.createEl("button", { cls: "tct-btn", text: "📂 Switch to Your Vault / Zotero Scope" });
      scopeBtn.addEventListener("click", () => {
        modal.close();
        openTctModal(new ScopePickerModal(this.app, this, (choice) => this.loadScopeIntoView(choice, view)), view.contentEl);
      });
    }
    const closeBtn = row.createEl("button", { cls: "tct-btn", text: "Close" });
    closeBtn.addEventListener("click", () => modal.close());

    openTctModal(modal, view && view.contentEl);
  }

  getZoteroDeskApi() {
    if (this.settings && this.settings.useZoteroDesk === false) return null;
    const g = typeof window !== "undefined" ? window : globalThis;
    try {
      const regApi = g?.__researcherSuiteRegistry?.getPlugin?.("taxonomy-zotero-sync");
      if (regApi && Number(regApi.apiVersion) >= 1) return regApi;
    } catch (_) {}
    const directApi = this.app?.plugins?.plugins?.["taxonomy-zotero-sync"]?.api;
    if (directApi && Number(directApi.apiVersion) >= 1) return directApi;
    return null;
  }

  listZoteroDeskCollections(zdApi) {
    if (!zdApi || typeof zdApi.getItems !== "function") return [];
    const rows = zdApi.getItems() || [];
    const byId = new Map();
    for (const row of rows) {
      if (!row) continue;
      const scope = String(row.libraryScope || "users/0");
      const libName = String(row.libraryName || scope);
      const isGroup = scope.startsWith("groups/");
      const colKeys = Array.isArray(row.collectionKeys) ? row.collectionKeys : [];
      const colNames = Array.isArray(row.collectionNames) ? row.collectionNames : [];
      for (let i = 0; i < colKeys.length; i++) {
        const key = String(colKeys[i] || "").trim().toUpperCase();
        if (!key) continue;
        const colName = String(colNames[i] || key).trim();
        const id = `${scope}:${key}`;
        if (!byId.has(id)) {
          byId.set(id, {
            id,
            key,
            libraryScope: scope,
            libraryName: libName,
            name: isGroup ? `[${libName}] ${colName}` : colName,
            count: 0,
          });
        }
        byId.get(id).count += 1;
      }
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  buildZoteroApiItemsFromDesk(zdApi, rows) {
    if (!zdApi || !Array.isArray(rows) || !rows.length) return [];
    const out = [];
    const seen = new Set();
    const pushRec = (rec) => {
      if (!rec || !rec.data || !rec.data.key) return;
      const libKey = `${rec.library?.type || "user"}:${rec.library?.id || 0}:${String(rec.data.key).toUpperCase()}`;
      if (seen.has(libKey)) return;
      seen.add(libKey);
      out.push(rec);
    };

    for (const row of rows) {
      if (!row || !row.key) continue;
      const scope = String(row.libraryScope || "users/0");
      const gMatch = /^groups\/(\d+)$/i.exec(scope);
      const library = gMatch
        ? { type: "group", id: Number(gMatch[1]) }
        : { type: "user", id: 0 };
      const parentKey = String(row.key).toUpperCase();
      const rawCreators = String(row.creators || "").replace(/\bet\s+al\.?/i, "").trim();
      const creators = rawCreators
        ? rawCreators.split(/\s*(?:;|,|&|\band\b)\s*/i).map((n) => n.trim()).filter(Boolean).map((name) => ({ creatorType: "author", lastName: name }))
        : [];
      const extraParts = [];
      if (row.extra) extraParts.push(String(row.extra));
      if (row.citekey && !/citation\s*key\s*:/i.test(String(row.extra || ""))) {
        extraParts.push(`Citation Key: ${row.citekey}`);
      }
      pushRec({
        key: parentKey,
        library,
        data: {
          key: parentKey,
          itemType: row.itemType || "journalArticle",
          title: row.title || parentKey,
          creators,
          date: row.date || row.year || "",
          DOI: row.doi || "",
          publicationTitle: row.publicationTitle || "",
          extra: extraParts.join("\n"),
          abstractNote: row.abstractNote || "",
          tags: Array.isArray(row.tags) ? row.tags.map((t) => (typeof t === "string" ? { tag: t } : t)) : [],
          collections: Array.isArray(row.collectionKeys) ? row.collectionKeys : [],
          relations: row.relations && typeof row.relations === "object" ? row.relations : {},
        },
      });

      const primaryAttKey = row.primaryPdf?.key ? String(row.primaryPdf.key).toUpperCase() : "";
      if (primaryAttKey) {
        pushRec({
          key: primaryAttKey,
          library,
          data: {
            key: primaryAttKey,
            itemType: "attachment",
            parentItem: parentKey,
            contentType: "application/pdf",
            filename: row.primaryPdf.filename || `${parentKey}.pdf`,
            title: row.primaryPdf.title || row.primaryPdf.filename || "PDF",
          },
        });
      }
      if (Array.isArray(row.children)) {
        for (const ch of row.children) {
          if (!ch || !ch.key || ch.subType === "note" || ch.subType === "vault") continue;
          if (ch.badge?.kind === "pdf") {
            const ak = String(ch.key).toUpperCase();
            pushRec({
              key: ak,
              library,
              data: {
                key: ak,
                itemType: "attachment",
                parentItem: parentKey,
                contentType: "application/pdf",
                filename: ch.filename || ch.label || `${ak}.pdf`,
                title: ch.label || ch.filename || "PDF",
              },
            });
          }
        }
      }

      if (typeof zdApi.getAllNotes === "function") {
        const notes = zdApi.getAllNotes({ parentItemId: `${scope}:${parentKey}` }) || [];
        for (const n of notes) {
          if (!n || !n.key) continue;
          const nk = String(n.key).toUpperCase();
          pushRec({
            key: nk,
            library,
            data: {
              key: nk,
              itemType: "note",
              parentItem: parentKey,
              note: String(n.rawHtml || n.fullText || ""),
              tags: Array.isArray(n.tags) ? n.tags.map((t) => (typeof t === "string" ? { tag: t } : t)) : [],
            },
          });
        }
      }

      if (typeof zdApi.getAnnotationsForItem === "function") {
        const anns = zdApi.getAnnotationsForItem(parentKey, scope) || [];
        for (const a of anns) {
          if (!a || !a.annotationKey) continue;
          const ak = String(a.annotationKey).toUpperCase();
          const attKey = a.attachmentKey ? String(a.attachmentKey).toUpperCase() : (primaryAttKey || parentKey);
          pushRec({
            key: ak,
            library,
            data: {
              key: ak,
              itemType: "annotation",
              parentItem: attKey,
              annotationType: a.annotationType || "highlight",
              annotationText: a.text || "",
              annotationComment: a.comment || "",
              annotationColor: a.color || a.sourceColor || "#FFD400",
              annotationPageLabel: a.pageLabel || "",
              annotationPosition: a.position || null,
              tags: Array.isArray(a.tags) ? a.tags.map((t) => (typeof t === "string" ? { tag: t } : t)) : [],
            },
          });
        }
      }
    }
    return out;
  }

  isZotFlowPluginInstalled() {
    const plugins = this.app?.plugins?.plugins || {};
    return Boolean(plugins.zotflow);
  }

  translateZotFlowUriToZotero(uri, atom = null, source = null) {
    const raw = String(uri || "").trim();
    if (!/^obsidian:\/\/zotflow\b/i.test(raw)) return raw;
    try {
      const parsed = new URL(raw);
      const type = String(parsed.searchParams.get("type") || "").toLowerCase();
      const key = parsed.searchParams.get("key") || parsed.searchParams.get("attachment") || "";
      let annotation = parsed.searchParams.get("annotation") || "";
      const navRaw = parsed.searchParams.get("navigation") || "";
      if (!annotation && navRaw) {
        try {
          const nav = JSON.parse(navRaw);
          if (nav && nav.annotationID) annotation = String(nav.annotationID);
        } catch (_) {}
      }
      const page = parsed.searchParams.get("page") || atom?.pageLabel || "";
      const libPrefix =
        source?.zotero?.libPath ||
        (source?.zotero?.libraryType === "groups" && source?.zotero?.libraryId
          ? `groups/${encodeURIComponent(source.zotero.libraryId)}`
          : "library");

      if (type === "open-note" && key) {
        return `zotero://select/${libPrefix}/items/${encodeURIComponent(key)}`;
      }
      if (type === "open-annotation" && key) {
        const annKey = annotation || key;
        const attKey =
          atom?.locator?.zoteroAttachmentKey ||
          atom?.backlinks?.zoteroAttachmentKey ||
          source?.zotero?.attachmentKey ||
          (Array.isArray(source?.zotero?.pdfAttachmentKeys) ? source.zotero.pdfAttachmentKeys[0] : "") ||
          "";
        if (attKey) {
          const params = [];
          if (page) params.push(`page=${encodeURIComponent(String(page))}`);
          params.push(`annotation=${encodeURIComponent(annKey)}`);
          return `zotero://open-pdf/${libPrefix}/items/${encodeURIComponent(attKey)}?${params.join("&")}`;
        }
        return `zotero://select/${libPrefix}/items/${encodeURIComponent(source?.zotero?.parentKey || annKey)}`;
      }
      if (key) {
        const params = [];
        if (page) params.push(`page=${encodeURIComponent(String(page))}`);
        if (annotation) params.push(`annotation=${encodeURIComponent(annotation)}`);
        return `zotero://open-pdf/${libPrefix}/items/${encodeURIComponent(key)}${params.length ? `?${params.join("&")}` : ""}`;
      }
    } catch (_) {}
    return atom?.backlinks?.zoteroPdfUri || "";
  }

  resolveBestPdfUri(atom, source = null) {
    if (!atom || !atom.backlinks) return "";
    const zdActive = Boolean(this.getZoteroDeskApi());
    const zfInstalled = this.isZotFlowPluginInstalled();
    const zfUri = String(atom.backlinks.zotflowUri || "").trim();
    const zotUri = String(atom.backlinks.zoteroPdfUri || "").trim();
    if (!zdActive && this.settings.preferZotFlowLinks && zfInstalled && zfUri) return zfUri;
    if (zotUri) return zotUri;
    if (zfUri) return (!zdActive && zfInstalled) ? zfUri : this.translateZotFlowUriToZotero(zfUri, atom, source);
    const fallbackAtt =
      source?.zotero?.attachmentKey ||
      (Array.isArray(source?.zotero?.pdfAttachmentKeys) ? source.zotero.pdfAttachmentKeys[0] : "") ||
      "";
    if (fallbackAtt) {
      const libPrefix = source?.zotero?.libPath || "library";
      const pagePart = atom.pageLabel ? `?page=${encodeURIComponent(String(atom.pageLabel))}` : "";
      return `zotero://open-pdf/${libPrefix}/items/${encodeURIComponent(fallbackAtt)}${pagePart}`;
    }
    return "";
  }

  openExternalUri(uri, opts = {}) {
    if (this.isDemoUriOrAtom(uri, opts?.atom, opts?.source)) {
      this.openDemoPassagePreviewModal(Object.assign({ uri }, opts));
      return;
    }
    let finalUri = String(uri || "").trim();
    const zdApi = this.getZoteroDeskApi();
    if (/^obsidian:\/\/zotflow\b/i.test(finalUri) && (zdApi || !this.isZotFlowPluginInstalled())) {
      finalUri =
        opts?.atom?.backlinks?.zoteroPdfUri ||
        this.translateZotFlowUriToZotero(finalUri, opts?.atom, opts?.source);
      if (!finalUri) {
        new Notice("ZotFlow is not enabled in this vault and no Zotero PDF link was found on this passage.");
        return;
      }
    }
    const win = typeof window !== "undefined" ? window : null;
    const paneMode = opts && opts.newWindow && !(Platform && Platform.isMobileApp) ? "window" : "split-right";
    if (zdApi && typeof zdApi.openPdfInReaderTab === "function" && /^zotero:\/\/open-pdf\//i.test(finalUri)) {
      return Promise.resolve(zdApi.openPdfInReaderTab(finalUri, paneMode))
        .then((ok) => {
          if (ok) return true;
          if (win && typeof win.open === "function") win.open(finalUri, "_blank");
          return false;
        })
        .catch(() => {
          if (win && typeof win.open === "function") win.open(finalUri, "_blank");
          return false;
        });
    }
    if (win && typeof win.open === "function" && finalUri) win.open(finalUri, "_blank");
  }

  getIndividualNotesFolder() {
    const raw = String(this.settings.individualNotesFolder || "").trim();
    if (raw) return normalizePath(raw);
    const out = String(this.settings.outputFolder || "_Constellation_Exports").trim() || "_Constellation_Exports";
    return normalizePath(`${out}/Individual_Notes`);
  }

  async materializeIndividualNoteFile(extracted) {
    const cleanPath = normalizePath(extracted.filePath);
    let existing = this.app.vault.getAbstractFileByPath(cleanPath);
    if (existing instanceof TFile) {
      return { file: existing, created: false };
    }
    if (extracted.folderPath) {
      await this.ensureFolder(extracted.folderPath);
    }
    const createdFile = await this.app.vault.create(cleanPath, extracted.markdownContent);
    return { file: createdFile, created: true };
  }

  async openOrCreateIndividualNote(extracted, { focusQuote = "", newWindow = false } = {}) {
    if (!extracted || !extracted.matched || !extracted.filePath) return false;
    const { file, created } = await this.materializeIndividualNoteFile(extracted);
    if (!(file instanceof TFile)) return false;

    let targetLine = 0;
    try {
      const content = await this.app.vault.cachedRead(file);
      const lines = content.split(/\r?\n/);
      // Jump past YAML frontmatter by default
      if (lines[0] === "---") {
        const endFm = lines.indexOf("---", 1);
        if (endFm > 0) targetLine = Math.min(lines.length - 1, endFm + 2);
      }
      const needle = String(focusQuote || extracted.targetQuote || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 44)
        .toLowerCase();
      if (needle.length >= 12) {
        const hitIdx = lines.findIndex((ln, idx) => idx >= targetLine && ln.toLowerCase().includes(needle));
        if (hitIdx >= 0) targetLine = hitIdx;
      }
    } catch (_) {}

    if (created) {
      new Notice(`Opened individual note: ${extracted.fileName}`);
    }
    if (PipelineGuideUI && typeof PipelineGuideUI.openObsidianFileTarget === "function") {
      return await PipelineGuideUI.openObsidianFileTarget(this.app, { file, lineNumber: targetLine + 1 }, { newWindow });
    }
    const leaf = this.app.workspace.getLeaf(newWindow && !(Platform && Platform.isMobileApp) ? "window" : "tab");
    await leaf.openFile(file, { eState: { line: targetLine } });
    return true;
  }

  async openPaperNoteSmart(source, opts = {}) {
    const wantWin = Boolean(opts && opts.newWindow);
    const filePath = source?.obsidian?.primaryNotePath || "";
    if (!filePath) return;
    let f = this.app.vault.getAbstractFileByPath(filePath);
    if (!(f instanceof TFile)) {
      const mat = await this.materializeDemoNoteIfNeeded(filePath);
      f = mat.file;
    }
    if (!(f instanceof TFile)) {
      new Notice(`File not found in vault: ${filePath}`);
      return;
    }
    if (this.settings.noteOpenMode !== "full") {
      try {
        const rawText = await this.app.vault.cachedRead(f);
        if (Core.isMonolithicMultiNote(rawText)) {
          const parsed = Core.parseZotFlowIndividualBlocks(rawText, {
            title: source?.title,
            citekey: source?.citekey,
            authors: source?.authors,
            year: source?.year,
            zoteroParentKey: source?.zotero?.parentKey,
            pdfAttachmentKey: source?.zotero?.attachmentKey || source?.zotero?.pdfAttachmentKeys?.[0] || "",
            preferZotFlow: Boolean(this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
          });
          if (parsed.isMonolithic && (parsed.childNotes.length > 0 || parsed.annotations.length > 0)) {
            if (parsed.childNotes.length === 1 && parsed.annotations.length === 0) {
              const ex = Core.buildExtractedIndividualNote({
                rawMarkdown: rawText,
                sourcePath: filePath,
                source,
                blockKey: parsed.childNotes[0].key,
                blockKind: "child-note",
                preferZotFlow: Boolean(this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
                individualNotesFolder: this.getIndividualNotesFolder(),
              });
              if (ex.matched) {
                await this.openOrCreateIndividualNote(ex, { newWindow: wantWin });
                return;
              }
            }
            openTctModal(new IndividualNotePickerModal(this.app, this, {
              source,
              sourcePath: filePath,
              rawMarkdown: rawText,
              parsed,
            }));
            return;
          }
        }
      } catch (_) {}
    }
    await this.openVaultPath(filePath, { newWindow: wantWin });
  }

  async openVaultPath(filePath, opts = {}) {
    let f = this.app.vault.getAbstractFileByPath(filePath);
    if (!(f instanceof TFile)) {
      const mat = await this.materializeDemoNoteIfNeeded(filePath);
      f = mat.file;
    }
    if (f instanceof TFile) {
      const wantWin = Boolean(opts && opts.newWindow);
      let leaf = null;
      let fellBackToTab = false;
      if (wantWin) {
        if (Platform && Platform.isMobileApp) {
          fellBackToTab = true;
        } else {
          try {
            leaf = this.app.workspace.getLeaf("window");
          } catch (_) {
            fellBackToTab = true;
          }
        }
      }
      if (!leaf) leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(f);
      if (fellBackToTab) {
        new Notice("Pop-out windows are unavailable on Mobile — opened in a new tab instead.");
      }
    } else {
      new Notice(`File not found in vault: ${filePath}`);
    }
  }

  async openNoteAtAtom(atom, source = null, opts = {}) {
    const wantWin = Boolean(opts && opts.newWindow);
    if (!atom || !atom.locator || !atom.locator.notePath) return;
    let f = this.app.vault.getAbstractFileByPath(atom.locator.notePath);
    if (!(f instanceof TFile)) {
      const mat = await this.materializeDemoNoteIfNeeded(atom.locator.notePath);
      f = mat.file;
    }
    if (!(f instanceof TFile)) {
      new Notice(`Source note not found: ${atom.locator.notePath}`);
      return;
    }
    let targetLine = Math.max(0, (atom.locator.lineStart || 1) - 1);
    try {
      const rawText = await this.app.vault.cachedRead(f);
      if (this.settings.noteOpenMode !== "full" && Core.isMonolithicMultiNote(rawText)) {
        const extracted = Core.buildExtractedIndividualNote({
          rawMarkdown: rawText,
          sourcePath: atom.locator.notePath,
          atom,
          source,
          preferZotFlow: Boolean(this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
          individualNotesFolder: this.getIndividualNotesFolder(),
        });
        if (extracted.matched) {
          const opened = await this.openOrCreateIndividualNote(extracted, { focusQuote: atom.verbatimQuote, newWindow: wantWin });
          if (opened) return;
        }
      }
      const lines = rawText.split(/\r?\n/);
      const needle = String(atom.verbatimQuote || "").replace(/\s+/g, " ").trim().slice(0, 48).toLowerCase();
      if (needle.length >= 14) {
        const hitIdx = lines.findIndex((ln) => !/^\s*<!--/.test(ln) && ln.toLowerCase().includes(needle));
        if (hitIdx >= 0) targetLine = hitIdx;
      }
      let inComment = false;
      for (let i = 0; i <= Math.min(targetLine, lines.length - 1); i++) {
        const ln = lines[i];
        if (ln.includes("<!--")) inComment = true;
        if (ln.includes("-->")) inComment = false;
      }
      while (
        targetLine < lines.length - 1 &&
        (inComment || /^\s*<!--/.test(lines[targetLine]) || /^\s*-->\s*$/.test(lines[targetLine]))
      ) {
        if (lines[targetLine].includes("-->")) inComment = false;
        targetLine++;
      }
    } catch (_) {}
    if (PipelineGuideUI && typeof PipelineGuideUI.openObsidianFileTarget === "function") {
      await PipelineGuideUI.openObsidianFileTarget(this.app, { file: f, lineNumber: targetLine + 1 }, { newWindow: wantWin });
      return;
    }
    const leaf = this.app.workspace.getLeaf(wantWin && !(Platform && Platform.isMobileApp) ? "window" : "tab");
    await leaf.openFile(f, { eState: { line: targetLine } });
  }

  async hydrateAtomsInVault(atoms) {
    const byPath = new Map();
    for (const a of atoms) {
      if (!a || !a.locator?.notePath || a.locator.blockIdPersisted) continue;
      if (!byPath.has(a.locator.notePath)) byPath.set(a.locator.notePath, []);
      byPath.get(a.locator.notePath).push(a);
    }
    let total = 0;
    for (const [p, list] of byPath.entries()) {
      const f = this.app.vault.getAbstractFileByPath(p);
      if (!(f instanceof TFile)) continue;
      const orig = await this.app.vault.read(f);
      const res = Core.hydrateNoteBlockAnchors(orig, list);
      if (res.modified) {
        await this.app.vault.modify(f, res.text);
        total += res.hydratedCount;
      }
    }
    new Notice(total > 0 ? `Persisted ${total} ^tct-xxxxxx block anchor(s) cleanly.` : "All selected passages already carry persisted ^block anchors.");
  }

  async insertDialecticalPairInActiveNote(edge, corpus, sourceEl = null) {
    const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
    const md = Core.formatDialecticalPairCalloutMD(edge, corpus);
    if (mdView && mdView.editor && typeof mdView.editor.replaceSelection === "function") {
      mdView.editor.replaceSelection(`\n${md}\n`);
      new Notice("Inserted Dialectical Pair Callout with dual back-links.");
    } else {
      await this.copyToClipboard(md, sourceEl);
      new Notice("No active Markdown editor — copied Dialectical Pair Callout to clipboard.");
    }
  }

  async saveCollisionAsResearchObjective(roll, corpus, view) {
    const newProf = {
      id: `prof_col_${Core.fnv1a32(roll.pairKey).slice(0, 6)}`,
      name: roll.suggestedObjectiveName,
      enabled: true,
      archived: false,
      color: "#A855F7",
      objective: roll.provocation,
      contextBrief: `Generated from Taxonomy Constellation Forced Collision (${roll.promptTitle}).`,
      lensEntries: [
        { name: "Collision Mechanism", description: roll.provocation },
      ],
      lenses: ["Collision Mechanism"],
    };

    if (!this.settings.researchProfiles.some((p) => p.id === newProf.id)) {
      this.settings.researchProfiles.push(newProf);
      await this.saveSettings();
    }
    // Also register inside taxonomy-pdf-triage if installed
    const tpt = this.app?.plugins?.plugins?.["taxonomy-pdf-triage"];
    if (tpt && tpt.settings && Array.isArray(tpt.settings.researchProfiles)) {
      if (!tpt.settings.researchProfiles.some((p) => p.id === newProf.id)) {
        tpt.settings.researchProfiles.push(newProf);
        if (typeof tpt.saveSettings === "function") await tpt.saveSettings();
      }
    }

    const folder = normalizePath(this.settings.objectivesFolder || "_Research_Objectives");
    await this.ensureFolder(folder);
    const safeName = roll.suggestedObjectiveName.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 64);
    const filePath = normalizePath(`${folder}/Objective — ${safeName}.md`);
    const body = [
      "---",
      'tpt_schema: "research-objective-v1"',
      `title: "${safeName}"`,
      `color: "#A855F7"`,
      "tags:",
      "  - research-objective",
      "  - taxonomy-constellation",
      "---",
      "",
      `# 🎯 Research Objective — ${roll.suggestedObjectiveName}`,
      "",
      `> ${roll.provocation}`,
      "",
      "```json",
      JSON.stringify({ schema: "research-objective-v1", objective: newProf }, null, 2),
      "```",
      "",
    ].join("\n");
    await this.writeOrOverwriteText(filePath, body);
    if (view) {
      view.state.activeProfiles = this.resolveActiveProfiles();
    }
    new Notice(`Saved "${roll.suggestedObjectiveName}" as Research Objective (${filePath}).`);
  }

  async linkZoteroDcRelation(srcA, srcB) {
    if (!srcA?.zotero?.parentKey || !srcB?.zotero?.parentKey) {
      new Notice("Both papers need Zotero item keys to link via dc:relation.");
      return;
    }
    const apiKey = await this.readSecret("zotero");
    if (!apiKey) {
      new Notice("Configure a Zotero Web API key (or inherit from Taxonomy Triage) to write dc:relation.");
      return;
    }
    const libIdA = srcA.zotero.libraryId;
    if (!libIdA || libIdA === "0") {
      new Notice("Zotero numeric user/group library ID unavailable for Web API write-back.");
      return;
    }
    const libSegA = srcA.zotero.libraryType === "groups" ? "groups" : "users";
    const libSegB = srcB.zotero.libraryType === "groups" ? "groups" : "users";
    const libIdB = srcB.zotero.libraryId && srcB.zotero.libraryId !== "0" ? srcB.zotero.libraryId : libIdA;
    const baseA = `https://api.zotero.org/${libSegA}/${libIdA}/items`;
    const baseB = `https://api.zotero.org/${libSegB}/${libIdB}/items`;
    const uriA = `http://zotero.org/${libSegA}/${libIdA}/items/${srcA.zotero.parentKey}`;
    const uriB = `http://zotero.org/${libSegB}/${libIdB}/items/${srcB.zotero.parentKey}`;
    const headers = { "Zotero-API-Key": apiKey, "Zotero-API-Version": "3", "Content-Type": "application/json" };
    try {
      for (const [baseUrl, key, targetUri] of [[baseA, srcA.zotero.parentKey, uriB], [baseB, srcB.zotero.parentKey, uriA]]) {
        const cur = await httpObsidian({ url: `${baseUrl}/${key}`, method: "GET", headers });
        if (cur.status !== 200 || !cur.json) throw new Error(`GET ${key} failed (${cur.status})`);
        const rels = Object.assign({}, (cur.json.data && cur.json.data.relations) || {});
        const existing = Array.isArray(rels["dc:relation"]) ? rels["dc:relation"] : rels["dc:relation"] ? [rels["dc:relation"]] : [];
        if (!existing.includes(targetUri)) existing.push(targetUri);
        rels["dc:relation"] = existing;
        const patch = await httpObsidian({
          url: `${baseUrl}/${key}`,
          method: "PATCH",
          headers: Object.assign({}, headers, { "If-Unmodified-Since-Version": String(cur.json.version) }),
          body: JSON.stringify({ relations: rels }),
        });
        if (patch.status < 200 || patch.status >= 300) throw new Error(`PATCH ${key} failed (${patch.status})`);
      }
      new Notice(`Linked ${srcA.displayAuthorYear} ↔ ${srcB.displayAuthorYear} via Zotero dc:relation!`);
    } catch (err) {
      new Notice(`Zotero dc:relation write failed: ${err && err.message ? err.message : String(err)}`);
    }
  }

  async copyToClipboard(text, sourceEl = null) {
    if (PipelineGuideUI && typeof PipelineGuideUI.copyTextInHostWindow === "function") {
      return await PipelineGuideUI.copyTextInHostWindow(sourceEl || getDoc(sourceEl), text);
    }
    const doc = getDoc(sourceEl);
    const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
    if (win && win.navigator && win.navigator.clipboard && typeof win.navigator.clipboard.writeText === "function") {
      await win.navigator.clipboard.writeText(String(text == null ? "" : text));
      return true;
    }
    return false;
  }

  // ── M3 Cross-Corpus Exporters (Vault File Writers w/ Manual-Edit Guard) ───

  async ensureFolder(folderPath) {
    const clean = normalizePath(folderPath);
    if (!clean) return;
    const parts = clean.split("/").filter(Boolean);
    let cur = "";
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(cur)) {
        try {
          await this.app.vault.createFolder(cur);
        } catch (_) {}
      }
    }
  }

  async writeOrOverwriteText(filePath, content) {
    const clean = normalizePath(filePath);
    const existing = this.app.vault.getAbstractFileByPath(clean);
    if (existing instanceof TFile) {
      await this.app.vault.modify(existing, content);
      return existing;
    }
    return await this.app.vault.create(clean, content);
  }

  async writeOrOverwriteBinary(filePath, uint8) {
    const clean = normalizePath(filePath);
    const existing = this.app.vault.getAbstractFileByPath(clean);
    const buf = uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength);
    if (existing instanceof TFile && typeof this.app.vault.modifyBinary === "function") {
      await this.app.vault.modifyBinary(existing, buf);
      return existing;
    }
    return await this.app.vault.createBinary(clean, buf);
  }

  resolveExportTheme(themeOverride = "") {
    const raw = String(themeOverride || this.settings.muralTheme || "auto").toLowerCase();
    if (
      raw === "light" ||
      raw === "dark" ||
      raw === "cyanotype" ||
      raw === "parchment" ||
      raw === "bauhaus" ||
      raw === "synthwave"
    ) {
      return raw;
    }
    const doc = getDoc(null);
    return doc && doc.body && doc.body.classList.contains("theme-light") ? "light" : "dark";
  }

  safeScopeSlug(state) {
    return String(state?.corpus?.scopeLabel || "Corpus").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_").slice(0, 48);
  }

  async getFailClosedIrbExportScrubber() {
    const store = await this.loadVaultIrbStoreFailClosed();
    const g = typeof window !== "undefined" ? window : globalThis;
    const reg = g && g.__researcherSuiteRegistry;
    const hasReg = Boolean(reg && typeof reg.scrubIrbText === "function");
    const hasStore = Boolean(store && store.enabled !== false && Array.isArray(store.entries) && store.entries.length > 0);
    if (!hasReg && !hasStore) return null;
    const scrubStr = (val) => {
      if (typeof val !== "string" || !val) return val;
      let out = val;
      if (hasStore) {
        const sr = tctScrubTextWithStore(out, store);
        if (sr && typeof sr.text === "string") out = sr.text;
      }
      if (hasReg) {
        const rr = reg.scrubIrbText(out);
        if (typeof rr === "string") out = rr;
        else if (rr && typeof rr.text === "string") out = rr.text;
      }
      return out;
    };
    const deepScrub = (node, seen = new WeakMap()) => {
      if (typeof node === "string") return scrubStr(node);
      if (!node || typeof node !== "object") return node;
      if (seen.has(node)) return seen.get(node);
      if (Array.isArray(node)) {
        const arr = [];
        seen.set(node, arr);
        for (let i = 0; i < node.length; i++) arr.push(deepScrub(node[i], seen));
        return arr;
      }
      if (node instanceof Set) {
        const s = new Set();
        seen.set(node, s);
        for (const v of node) s.add(deepScrub(v, seen));
        return s;
      }
      if (node instanceof Map) {
        const m = new Map();
        seen.set(node, m);
        for (const [k, v] of node.entries()) m.set(typeof k === "string" ? scrubStr(k) : k, deepScrub(v, seen));
        return m;
      }
      const proto = Object.getPrototypeOf(node);
      if (proto !== Object.prototype && proto !== null) return node;
      const copy = {};
      seen.set(node, copy);
      for (const [k, v] of Object.entries(node)) copy[k] = deepScrub(v, seen);
      return copy;
    };
    return { scrubStr, deepScrub };
  }

  async exportPanoramicMural(state, format, themeOverride = "") {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const scrubber = await this.getFailClosedIrbExportScrubber();
    const effState = scrubber ? scrubber.deepScrub(state) : state;
    const slug = this.safeScopeSlug(effState);
    const theme = this.resolveExportTheme(themeOverride);
    const rawVaultName = this.app.vault.getName ? this.app.vault.getName() : "Vault";
    const vaultName = scrubber ? scrubber.scrubStr(rawVaultName) : rawVaultName;
    const opts = { theme, mode: effState.mode, obsidianVaultName: vaultName };

    if (format === "excalidraw") {
      const out = Core.renderConstellationMuralExcalidraw(effState, opts);
      let target = normalizePath(`${folder}/Constellation_Mural_${slug}.excalidraw.md`);
      const existing = this.app.vault.getAbstractFileByPath(target);
      if (existing instanceof TFile) {
        const prev = await this.app.vault.read(existing);
        if (!Core.isUntouchedAutoGenerated(prev).untouched) {
          const ts = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
          target = normalizePath(`${folder}/Constellation_Mural_${slug}_${ts}.excalidraw.md`);
          new Notice("Preserved your hand-edited mural — saving fresh sibling canvas.");
        }
      }
      await this.writeOrOverwriteText(target, scrubber ? scrubber.scrubStr(out.markdown) : out.markdown);
      new Notice(`Exported Panoramic Mural (.excalidraw.md): ${target}`);
      return target;
    }
    if (format === "svg") {
      const out = Core.renderConstellationMuralSVG(effState, opts);
      const target = normalizePath(`${folder}/Constellation_Mural_${slug}.svg`);
      await this.writeOrOverwriteText(target, scrubber ? scrubber.scrubStr(out.svg) : out.svg);
      new Notice(`Exported Pure-Vector Mural (.svg): ${target}`);
      return target;
    }
    const out = Core.renderConstellationMuralPDF(effState, opts);
    const target = normalizePath(`${folder}/Constellation_Mural_${slug}.pdf`);
    await this.writeOrOverwriteBinary(target, out.bytes);
    new Notice(`Exported Vector Mural (.pdf, ${out.linkCount} clickable links): ${target}`);
    return target;
  }

  async exportSynthesisReportMarkdown(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const scrubber = await this.getFailClosedIrbExportScrubber();
    const effState = scrubber ? scrubber.deepScrub(state) : state;
    const slug = this.safeScopeSlug(effState);
    const rawMd = Core.formatSynthesisReportMD(effState);
    const md = scrubber ? scrubber.scrubStr(rawMd) : rawMd;
    const target = normalizePath(`${folder}/Constellation_Synthesis_${slug}.md`);
    await this.writeOrOverwriteText(target, md);
    new Notice(`Exported Synthesis Report: ${target}`);
    return target;
  }

  async exportMatrixAndBase(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const scrubber = await this.getFailClosedIrbExportScrubber();
    const effState = scrubber ? scrubber.deepScrub(state) : state;
    const slug = this.safeScopeSlug(effState);
    const rawCsv = Core.exportCorpusMatrixCSV(effState);
    const csv = scrubber ? scrubber.scrubStr(rawCsv) : rawCsv;
    const csvPath = normalizePath(`${folder}/Constellation_Matrix_${slug}.csv`);
    await this.writeOrOverwriteText(csvPath, csv);

    const firstNotePath = effState.corpus?.sources?.[0]?.obsidian?.primaryNotePath || "";
    const scopeFolder = firstNotePath.includes("/") ? firstNotePath.slice(0, firstNotePath.lastIndexOf("/")) : "";
    const rawBaseYaml = Core.exportObsidianBaseYAML({ scopeFolder, scopeName: effState.corpus?.scopeLabel || "Corpus" });
    const baseYaml = scrubber ? scrubber.scrubStr(rawBaseYaml) : rawBaseYaml;
    const basePath = normalizePath(`${folder}/Constellation_Base_${slug}.base`);
    await this.writeOrOverwriteText(basePath, baseYaml);
    new Notice(`Exported Living .base + CSV Matrix to ${folder}/`);
    return { csvPath, basePath };
  }

  getLayer4AuditStatusForSource(source) {
    try {
      const reg = this.getSuiteRegistry();
      const cpa = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("citation-provenance") : null;
      if (!cpa) return null;
      const notePath = source && source.obsidian && source.obsidian.primaryNotePath;
      if (notePath && typeof cpa.getLastAuditForFile === "function") {
        const hist = cpa.getLastAuditForFile(notePath);
        if (hist && hist.frontmatterSummary) {
          const pg = (typeof AporiaPipelineGuideCore !== "undefined" ? AporiaPipelineGuideCore : (typeof globalThis !== "undefined" && globalThis.AporiaPipelineGuideCore)) || null;
          const st = pg && pg.readFrontmatterField ? pg.readFrontmatterField(hist.frontmatterSummary, "auditStatus") : (hist.frontmatterSummary.audit_status || hist.frontmatterSummary.tct_audit);
          if (st) return st;
        }
      }
      if (source && source.doi && typeof cpa.getItemIntegrityStatus === "function") {
        return cpa.getItemIntegrityStatus(source.doi) || null;
      }
    } catch (_) {}
    return null;
  }

  async exportParadigmTimelineSvg(state) {
    const outFolder = normalizePath(String(this.settings.outputFolder || "_Constellation_Exports").trim() || "_Constellation_Exports");
    await this.ensureFolder(outFolder);
    const scrubber = await this.getFailClosedIrbExportScrubber();
    const effState = scrubber ? scrubber.deepScrub(state) : state;
    const theme = getTctUiTheme();
    const rawSvg = Core.renderParadigmTimelineSVG(effState.corpus, effState.offlineGraph, { theme });
    const svg = scrubber ? scrubber.scrubStr(rawSvg) : rawSvg;
    const dateStr = new Date().toISOString().slice(0, 10);
    const targetPath = normalizePath(`${outFolder}/Paradigm_Timeline_${dateStr}.svg`);
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    if (existing instanceof TFile) await this.app.vault.modify(existing, svg);
    else await this.app.vault.create(targetPath, svg);
    new Notice(`Saved Paradigm-Shift Timeline SVG: ${targetPath}`);
    return targetPath;
  }

  async runOpenAlexSnowball(corpus, onProgress) {
    const seeds = Core.extractSeedWorksForSnowball(corpus).filter((s) => Boolean(s.doi)).slice(0, 8);
    const fetchedRecords = [];
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      if (typeof onProgress === "function") onProgress(`Fetching seed ${i + 1}/${seeds.length}: ${seed.doi}…`);
      const urls = Core.buildOpenAlexSnowballUrls(seed.doi);
      try {
        const wRes = await requestUrl({ url: urls.workUrl, method: "GET" });
        const work = wRes && wRes.json;
        if (work && Array.isArray(work.referenced_works) && work.referenced_works.length) {
          const refUrl = urls.batchRefUrl(work.referenced_works.slice(0, 20));
          if (refUrl) {
            const bRes = await requestUrl({ url: refUrl, method: "GET" });
            for (const item of (bRes && bRes.json && bRes.json.results) || []) {
              fetchedRecords.push({
                id: item.id,
                title: item.title || "",
                authors: ((item.authorships || []).map((a) => a.author && a.author.display_name).filter(Boolean).slice(0, 3).join(", ")) || "Unknown",
                year: item.publication_year || null,
                doi: item.doi || "",
                citedByCount: item.cited_by_count || 0,
                oaPdfUrl: (item.open_access && item.open_access.oa_url) || "",
                direction: "backward",
                seedId: seed.sourceId,
              });
            }
          }
        }
        const fRes = await requestUrl({ url: urls.forwardUrl, method: "GET" });
        for (const item of (fRes && fRes.json && fRes.json.results) || []) {
          fetchedRecords.push({
            id: item.id,
            title: item.title || "",
            authors: ((item.authorships || []).map((a) => a.author && a.author.display_name).filter(Boolean).slice(0, 3).join(", ")) || "Unknown",
            year: item.publication_year || null,
            doi: item.doi || "",
            citedByCount: item.cited_by_count || 0,
            oaPdfUrl: (item.open_access && item.open_access.oa_url) || "",
            direction: "forward",
            seedId: seed.sourceId,
          });
        }
      } catch (e) {
        console.debug("[taxonomy-constellation] snowball seed skipped:", seed.doi, e);
      }
    }
    return Core.computeMissingPillarCandidates(Core.extractSeedWorksForSnowball(corpus), fetchedRecords);
  }

  async savePrismaTarcisLog(snowballResult, scopeName) {
    const outFolder = normalizePath(String(this.settings.outputFolder || "_Constellation_Exports").trim() || "_Constellation_Exports");
    await this.ensureFolder(outFolder);
    const md = Core.formatPrismaTarcisLogMD(snowballResult, { scopeName });
    const dateStr = new Date().toISOString().slice(0, 10);
    const targetPath = normalizePath(`${outFolder}/PRISMA_TARCiS_Snowball_${dateStr}.md`);
    const existing = this.app.vault.getAbstractFileByPath(targetPath);
    if (existing instanceof TFile) await this.app.vault.modify(existing, md);
    else await this.app.vault.create(targetPath, md);
    new Notice(`Saved PRISMA 2020 + TARCiS log: ${targetPath}`);
    return targetPath;
  }

  async maybeUpgradeLegacyBaseFile(baseFile) {
    if (!(baseFile instanceof TFile) || baseFile.extension !== "base") return false;
    if (typeof Core.upgradeLegacyConstellationBaseYAML !== "function") return false;
    if (!this._upgradingBasePaths) this._upgradingBasePaths = new Set();
    if (this._upgradingBasePaths.has(baseFile.path)) return false;
    try {
      const raw = await this.app.vault.cachedRead(baseFile);
      const res = Core.upgradeLegacyConstellationBaseYAML(raw);
      const upgradedYaml = typeof res === "string" ? res : (res && res.changed && typeof res.yaml === "string" ? res.yaml : raw);
      if (upgradedYaml && upgradedYaml !== raw) {
        this._upgradingBasePaths.add(baseFile.path);
        try {
          await this.app.vault.modify(baseFile, upgradedYaml);
          return true;
        } finally {
          setTimeout(() => {
            try { this._upgradingBasePaths.delete(baseFile.path); } catch (_) {}
          }, 800);
        }
      }
    } catch (_) {}
    return false;
  }

  _scheduleAporiaBasesLeafSync() {
    if (this._basesSyncTimer) clearTimeout(this._basesSyncTimer);
    this._basesSyncTimer = setTimeout(() => {
      this._basesSyncTimer = null;
      void this._syncOpenAporiaBasesLeaves();
    }, 60);
  }

  _teardownNativeAporiaBasesHeaders() {
    try {
      const ws = this.app && this.app.workspace;
      if (!ws || typeof ws.iterateAllLeaves !== "function") return;
      ws.iterateAllLeaves((leaf) => {
        const cEl = leaf && leaf.view && leaf.view.containerEl;
        if (!cEl || typeof cEl.querySelectorAll !== "function") return;
        for (const host of cEl.querySelectorAll(".tct-bases-native-uhead-host")) {
          for (const u of host.querySelectorAll(".aa-uhead")) {
            if (u && typeof u.__aaDestroyFloatingDock === "function") u.__aaDestroyFloatingDock();
          }
          host.remove();
        }
      });
    } catch (_) {}
  }

  async _syncOpenAporiaBasesLeaves() {
    try {
      const ws = this.app && this.app.workspace;
      if (!ws || typeof ws.iterateAllLeaves !== "function") return;
      const outFolder = normalizePath(String((this.settings && this.settings.outputFolder) || "_Constellation_Exports").trim() || "_Constellation_Exports");
      const leaves = [];
      ws.iterateAllLeaves((leaf) => {
        const v = leaf && leaf.view;
        const vt = v && typeof v.getViewType === "function" ? v.getViewType() : "";
        if (vt === "bases") leaves.push(leaf);
      });
      for (const leaf of leaves) {
        const v = leaf.view;
        const file = v && v.file instanceof TFile ? v.file : null;
        if (!file) continue;
        await this.maybeUpgradeLegacyBaseFile(file);
        const leafContent = v.containerEl;
        const viewContent = leafContent && typeof leafContent.querySelector === "function"
          ? leafContent.querySelector(".view-content")
          : null;
        if (!leafContent || !viewContent) continue;
        if (viewContent.querySelector(".tct-bases-matrix-root")) {
          for (const h of viewContent.querySelectorAll(".tct-bases-native-uhead-host")) {
            for (const u of h.querySelectorAll(".aa-uhead")) {
              if (u && typeof u.__aaDestroyFloatingDock === "function") u.__aaDestroyFloatingDock();
            }
            h.remove();
          }
          continue;
        }
        const raw = await this.app.vault.cachedRead(file);
        const isAporiaBase =
          file.path.startsWith(`${outFolder}/`) ||
          file.path.startsWith("_Constellation_Exports/") ||
          file.path.startsWith("_Triage_Reports/") ||
          raw.includes("taxonomy-synthesis-matrix") ||
          raw.includes("tct_") ||
          raw.includes("tpt_");
        if (!isAporiaBase) continue;
        leafContent.classList.add("tct-bases-host-leaf");
        let nativeHost = viewContent.querySelector(".tct-bases-native-uhead-host");
        if (!nativeHost && PipelineGuideUI && typeof PipelineGuideUI.renderUnifiedHeader === "function") {
          const hostDoc = viewContent.ownerDocument || (typeof document !== "undefined" ? document : null);
          if (!hostDoc) continue;
          const uiTheme = getTctUiTheme(hostDoc);
          nativeHost = hostDoc.createElement("div");
          nativeHost.className = "tct-brand-bar tct-bases-top-uhead-host tct-bases-native-uhead-host";
          viewContent.insertBefore(nativeHost, viewContent.firstChild || null);
          const uhead = PipelineGuideUI.renderUnifiedHeader(nativeHost, this.app, {
            variant: "workspace",
            extraClass: "tct-brand-top tct-bases-top-uhead",
            logoClass: "tct-logo-graphic",
            titleClass: "tct-brand-title",
            rightClass: "tct-brand-right",
            dockClass: "tct-suite-dock",
            tone: "constellation",
            stageId: "l3",
            microLabel: "MATRIX",
            selfTarget: "synthesis-matrix",
            bentoSvg: renderSynthesisMatrixLogoBentoSVG(uiTheme),
            title: "Synthesis Matrix",
            theme: uiTheme,
            pathChip: { path: file.path, icon: "folder" },
            navView: v,
          });
          if (uhead && uhead.logoHostEl) {
            while (uhead.logoHostEl.firstChild) uhead.logoHostEl.removeChild(uhead.logoHostEl.firstChild);
            appendSafeTctLogoSvg(uhead.logoHostEl, renderSynthesisMatrixLogoBentoSVG(uiTheme));
          }
          const brandRight = uhead && uhead.rightEl;
          if (brandRight) {
            if (typeof PipelineGuideUI.appendBetaBadge === "function") {
              PipelineGuideUI.appendBetaBadge(brandRight, this.app, {
                sourcePluginId: "taxonomy-constellation",
                sourcePluginName: "Taxonomy Constellation",
              });
            }
            if (typeof PipelineGuideUI.appendSuiteDoctorButton === "function") {
              PipelineGuideUI.appendSuiteDoctorButton(brandRight, this.app, {
                compact: true,
                sourcePluginId: "taxonomy-constellation",
                sourcePluginName: "Taxonomy Constellation",
              });
            }
            if (typeof PipelineGuideUI.openStudioGuideModal === "function") {
              const fbGuideBtn = brandRight.createEl("button", { type: "button", cls: "aa-guide-icon-btn is-compact" });
              fbGuideBtn.setAttribute("aria-label", "Open 4-Tab Synthesis Matrix Visual Studio Guide");
              if (typeof PipelineGuideUI.mountGuideQuestionIcon === "function") PipelineGuideUI.mountGuideQuestionIcon(fbGuideBtn, 13);
              else fbGuideBtn.textContent = "?";
              setObsTip(fbGuideBtn, "Open 4-Tab Synthesis Matrix Visual Studio Guide");
              fbGuideBtn.addEventListener("click", () => {
                PipelineGuideUI.openStudioGuideModal(this.app, "synthesis-matrix", { sourceEl: fbGuideBtn });
              });
            }
            appendTctAporiaAtelierMark(brandRight, "Synthesis Matrix", { iconOnly: true });
          }
        }
      }
    } catch (_) {}
  }

  async openOrCreateSynthesisMatrixBase() {
    const outFolder = normalizePath(String(this.settings.outputFolder || "_Constellation_Exports").trim() || "_Constellation_Exports");
    await this.ensureFolder(outFolder);
    const targetPath = normalizePath(`${outFolder}/Synthesis_Matrix.base`);
    let file = this.app.vault.getAbstractFileByPath(targetPath);
    if (!(file instanceof TFile)) {
      const activeFile = this.app.workspace.getActiveFile && this.app.workspace.getActiveFile();
      const scopeFolder = activeFile && activeFile.parent && activeFile.parent.path && activeFile.parent.path !== "/"
        ? activeFile.parent.path
        : "";
      const yaml = Core.exportObsidianBaseYAML({ scopeFolder, scopeName: scopeFolder || "Vault Corpus" });
      file = await this.app.vault.create(targetPath, yaml);
    } else {
      await this.maybeUpgradeLegacyBaseFile(file);
    }

    let existingLeaf = null;
    if (this.app.workspace && typeof this.app.workspace.iterateAllLeaves === "function") {
      this.app.workspace.iterateAllLeaves((l) => {
        if (existingLeaf || !l) return;
        const vf = l.view && l.view.file;
        const stFile = typeof l.getViewState === "function" ? (l.getViewState()?.state?.file || "") : "";
        if ((vf && vf.path === file.path) || stFile === file.path) {
          existingLeaf = l;
        }
      });
    } else if (this.app.workspace && typeof this.app.workspace.getLeavesOfType === "function") {
      const baseLeaves = this.app.workspace.getLeavesOfType("bases") || [];
      existingLeaf = baseLeaves.find((l) => l && l.view && l.view.file && l.view.file.path === file.path) || null;
    }

    if (existingLeaf) {
      if (typeof this.app.workspace.revealLeaf === "function") {
        await this.app.workspace.revealLeaf(existingLeaf);
      }
      if (typeof this.app.workspace.setActiveLeaf === "function") {
        this.app.workspace.setActiveLeaf(existingLeaf, { focus: true });
      }
      return file;
    }

    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file);
    return file;
  }

  async hydrateBaseFrontmatterProperties(state) {
    if (!state || !state.corpus || state.corpus.isDemo) {
      new Notice("Load a real vault corpus before hydrating .base frontmatter properties.");
      return 0;
    }
    if (!this.app.fileManager || typeof this.app.fileManager.processFrontMatter !== "function") {
      new Notice("Frontmatter API unavailable.");
      return 0;
    }
    const pgCore = (typeof AporiaPipelineGuideCore !== "undefined" ? AporiaPipelineGuideCore : (typeof globalThis !== "undefined" && globalThis.AporiaPipelineGuideCore)) || null;
    const kCluster = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("cluster")) || "cluster";
    const kDesign = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("studyDesign")) || "study_design";
    const kSampleN = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("sampleN")) || "sample_n";
    const kMaverick = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("maverick")) || "maverick";
    const kGaps = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("openGaps")) || "open_gaps";
    const kAudit = (pgCore && pgCore.resolveFrontmatterKey && pgCore.resolveFrontmatterKey("auditStatus")) || "audit_status";
    const map = Core.buildFrontmatterHydrationMap(state.corpus, state.offlineGraph);
    const layer4Vals = new Set(["retracted", "concern", "erratum", "preprint-upgraded", "warn", "pass"]);
    let updated = 0;
    for (const [notePath, props] of Object.entries(map)) {
      const f = this.app.vault.getAbstractFileByPath(notePath);
      if (!(f instanceof TFile)) continue;
      await this.app.fileManager.processFrontMatter(f, (fm) => {
        const cleanAliases = (fid, activeK) => {
          const cands = pgCore && pgCore.listFrontmatterCandidateKeys ? pgCore.listFrontmatterCandidateKeys(fid) : [];
          for (const ck of cands) {
            if (ck !== activeK && Object.prototype.hasOwnProperty.call(fm, ck)) delete fm[ck];
          }
        };
        cleanAliases("cluster", kCluster);
        cleanAliases("studyDesign", kDesign);
        cleanAliases("maverick", kMaverick);
        cleanAliases("openGaps", kGaps);
        fm[kCluster] = props[kCluster];
        fm[kDesign] = props[kDesign];
        if (props[kSampleN] !== "") {
          cleanAliases("sampleN", kSampleN);
          fm[kSampleN] = props[kSampleN];
        }
        fm[kMaverick] = props[kMaverick];
        fm[kGaps] = props[kGaps];
        const existingAuditRaw = pgCore && pgCore.readFrontmatterField ? pgCore.readFrontmatterField(fm, "auditStatus") : (fm[kAudit] || fm.audit_status || fm.tct_audit);
        const existingAudit = String(existingAuditRaw || "").toLowerCase();
        if (!layer4Vals.has(existingAudit)) {
          cleanAliases("auditStatus", kAudit);
          fm[kAudit] = props[kAudit];
        }
      });
      updated++;
    }
    new Notice(`Hydrated Living .base properties on ${updated} source note(s).`);
    return updated;
  }

  async exportStandaloneAdvisorBrief(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const scrubber = await this.getFailClosedIrbExportScrubber();
    const effState = scrubber ? scrubber.deepScrub(state) : state;
    const slug = this.safeScopeSlug(effState);
    const rawHtml = Core.renderStandaloneAdvisorBriefHTML(effState);
    const html = scrubber ? scrubber.scrubStr(rawHtml) : rawHtml;
    const target = normalizePath(`${folder}/Constellation_Advisor_Brief_${slug}.html`);
    await this.writeOrOverwriteText(target, html);
    new Notice(`Exported Standalone Interactive HTML Advisor Brief: ${target}`);
    return target;
  }

  // ── v1.1.0 Atelier Collector Mural Themes, Swanson Milestone, Chime, Presets & Playground ──

  isAtelierUnlocked() {
    return Boolean(this.settings.atelierUnlocked || globalThis.__ASSTROLE_ATELIER_UNLOCKED__);
  }

  isAtelierThemesVisible(currentTheme = "") {
    const cur = String(currentTheme || "").toLowerCase();
    const atelierIds = Array.isArray(Core.ATELIER_THEME_IDS)
      ? Core.ATELIER_THEME_IDS
      : ["cyanotype", "parchment", "bauhaus", "synthwave"];
    if (atelierIds.includes(cur)) return true;
    return this.isAtelierUnlocked() && this.settings.showAtelierThemes !== false;
  }

  getMuralThemeOptions({ currentTheme = "" } = {}) {
    const opts = [
      ["auto", "Match Obsidian theme"],
      ["dark", "Dark canvas"],
      ["light", "Light paper canvas"],
    ];
    if (this.isAtelierThemesVisible(currentTheme)) {
      opts.push(
        ["cyanotype", "📐 1890s Blueprint Cyanotype"],
        ["parchment", "📜 Illuminated Manuscript Parchment"],
        ["bauhaus", "🟥 Swiss Bauhaus Grid"],
        ["synthwave", "🌃 Obsidian Synthwave"]
      );
    }
    return opts;
  }

  propagateAtelierStateToSuite(unlocked, showThemes = true) {
    if (unlocked) globalThis.__ASSTROLE_ATELIER_UNLOCKED__ = true;
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    for (const id of ["taxonomy-notetaker", "taxonomy-pdf-triage"]) {
      const p = plugins[id];
      if (p && p.settings) {
        p.settings.atelierUnlocked = Boolean(unlocked);
        p.settings.showAtelierThemes = Boolean(showThemes);
        if (typeof p.saveSettings === "function") {
          Promise.resolve(p.saveSettings()).catch(() => {});
        }
      }
    }
  }

  playPrismaticShimmer(targetEl = null) {
    const doc = getDoc(targetEl);
    const el =
      targetEl ||
      (doc && typeof doc.querySelector === "function" ? doc.querySelector(".tct-suite-strip") : null);
    if (!el || !el.classList) return;
    el.classList.remove("tct-is-prismatic-shimmer");
    el.classList.add("tct-is-prismatic-shimmer");
    if (typeof setTimeout === "function") {
      if (this._shimmerTimer) clearTimeout(this._shimmerTimer);
      this._shimmerTimer = setTimeout(() => {
        this._shimmerTimer = null;
        try { el.classList.remove("tct-is-prismatic-shimmer"); } catch (_) {}
      }, 1550);
    }
  }

  async unlockAtelierThemes({ targetEl = null, silent = false } = {}) {
    const wasUnlocked = this.isAtelierUnlocked();
    this.settings.atelierUnlocked = true;
    this.settings.showAtelierThemes = true;
    await this.saveSettings();
    this.propagateAtelierStateToSuite(true, true);
    this.playPrismaticShimmer(targetEl);
    if (!silent) {
      new Notice(
        wasUnlocked
          ? "✨ Epoché! Atelier Collector Mural Themes active (1890s Cyanotype · Illuminated Parchment · Swiss Bauhaus · Obsidian Synthwave)."
          : "✨ Epoché! Unlocked 4 Atelier Collector Panoramic Mural Themes across Aporia Atelier!",
        5500
      );
    }
    return true;
  }

  recordSparkleClick(targetEl = null, onUnlocked = null) {
    const now = Date.now();
    this._sparkleTapTimes = (this._sparkleTapTimes || []).filter((t) => now - t <= 2200);
    this._sparkleTapTimes.push(now);
    if (this._sparkleTapTimes.length >= 5) {
      this._sparkleTapTimes = [];
      this.unlockAtelierThemes({ targetEl })
        .then(() => {
          if (typeof onUnlocked === "function") onUnlocked();
        })
        .catch(() => {});
      return true;
    }
    return false;
  }

  playStudioFocusChime({ force = false } = {}) {
    if (!force && !this.settings.focusChimeEnabled) return false;
    return synthesizeConstellationFocusChime();
  }

  async checkAndRecordSwansonMilestone() {
    if (this.settings.swansonMilestoneShown) return null;
    this.settings.swansonMilestoneShown = true;
    await this.saveSettings();
    if (this.settings.enableMilestoneShimmer === false) return null;
    const pool = Array.isArray(Core.SWANSON_MILESTONE_APHORISMS) && Core.SWANSON_MILESTONE_APHORISMS.length
      ? Core.SWANSON_MILESTONE_APHORISMS
      : ["First Swanson A-B-C bridge discovered: two non-citing literatures just connected across an unshared concept."];
    return pool[0];
  }

  openDisciplinePresetsModal(onComplete = null, sourceEl = null) {
    const modal = new ConstellationDisciplinePresetModal(this.app, this, { onComplete });
    openTctModal(modal, sourceEl);
    return modal;
  }

  async applyDisciplinePack(packId, scope = "both") {
    const pack = typeof Core.getDisciplinePackById === "function" ? Core.getDisciplinePackById(packId) : null;
    if (!pack) throw new Error(`Unknown discipline preset: ${packId}`);

    const importPal = scope !== "objectives" && Array.isArray(pack.slots) && pack.slots.length;
    const importObj = scope !== "palette" && Array.isArray(pack.objectives) && pack.objectives.length;

    if (importObj) {
      const merged = Array.isArray(this.settings.researchProfiles) ? this.settings.researchProfiles.slice() : [];
      for (const obj of pack.objectives) {
        const clean = Object.assign({}, obj, { enabled: true, archived: false });
        const idx = merged.findIndex((p) => p && p.id === clean.id);
        if (idx >= 0) merged[idx] = clean;
        else merged.push(clean);
      }
      this.settings.researchProfiles = merged;

      const tpt = this.app?.plugins?.plugins?.["taxonomy-pdf-triage"];
      if (tpt && tpt.settings && Array.isArray(tpt.settings.researchProfiles)) {
        for (const obj of pack.objectives) {
          const clean = Object.assign({}, obj, { enabled: true, archived: false });
          const idx = tpt.settings.researchProfiles.findIndex((p) => p && p.id === clean.id);
          if (idx >= 0) tpt.settings.researchProfiles[idx] = clean;
          else tpt.settings.researchProfiles.push(clean);
        }
        if (typeof tpt.saveSettings === "function") await tpt.saveSettings();
      }
    }

    if (importPal) {
      this.settings.customSlots = pack.slots.map((s) => Object.assign({}, s, { enabled: true }));
      const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
      const nt = plugins["taxonomy-notetaker"];
      if (nt && Array.isArray(nt.settings?.slots)) {
        for (const s of pack.slots) {
          const dst = nt.settings.slots.find((x) => String(x.num) === String(s.num));
          if (dst) {
            dst.hex = s.hex;
            dst.name = s.name;
            dst.label = s.label || "";
          }
        }
        if (typeof nt.saveSettings === "function") await nt.saveSettings();
      }
      const tpt = plugins["taxonomy-pdf-triage"];
      if (tpt && Array.isArray(tpt.settings?.ownSlots)) {
        for (const s of pack.slots) {
          const dst = tpt.settings.ownSlots.find((x) => String(x.num) === String(s.num));
          if (dst) {
            dst.hex = s.hex;
            dst.name = s.name;
            dst.label = s.label || "";
          }
        }
        if (typeof tpt.saveSettings === "function") await tpt.saveSettings();
      }
    }

    await this.saveSettings();
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION) || [];
    for (const leaf of leaves) {
      if (leaf && leaf.view && leaf.view.state) {
        leaf.view.state.activeProfiles = this.resolveActiveProfiles();
        leaf.view.state.selectedEdgeId = null;
        leaf.view.state.selectedSourceId = null;
        leaf.view.state.drawerMode = "overview";
        if (leaf.view.state.corpus && importPal) {
          leaf.view.state.corpus.taxonomy = this.resolveActiveTaxonomy();
        }
        if (typeof leaf.view.renderAll === "function") leaf.view.renderAll();
      }
    }
    new Notice(
      `Imported "${pack.title}" (${scope === "both" ? "9 slots + 2 objectives" : scope}). Codebook & inspector updated (your loaded corpus papers remain on canvas).`,
      6000
    );
    return pack;
  }

  async refreshCompanionPalette(payload = null) {
    if (payload && payload.slots) {
      const slotList = Array.isArray(payload.slots)
        ? payload.slots
        : Object.keys(payload.slots)
            .filter((k) => /^[1-9]$/.test(k))
            .sort((a, b) => Number(a) - Number(b))
            .map((k) => Object.assign({ num: k }, payload.slots[k]));
      if (slotList.length) {
        this.settings.customSlots = slotList.map((s, idx) => ({
          num: String(s.num || idx + 1),
          hex: Core.validHex(s.hex, "#FFD400"),
          name: String(s.name || `Slot ${idx + 1}`),
          label: String(s.label || ""),
          enabled: s.enabled !== false,
        }));
        await this.saveSettings();
      }
    }
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION) || [];
    for (const leaf of leaves) {
      if (leaf && leaf.view && leaf.view.state) {
        leaf.view.state.activeProfiles = this.resolveActiveProfiles();
        if (leaf.view.state.corpus) {
          leaf.view.state.corpus.taxonomy = this.resolveActiveTaxonomy();
          if (typeof leaf.view.renderAll === "function") leaf.view.renderAll();
        }
      }
    }
    return true;
  }

  async syncPaletteAcrossSuite() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    let synced = 0;
    const nt = plugins["taxonomy-notetaker"];
    const tpt = plugins["taxonomy-pdf-triage"];
    if (nt && typeof nt.syncPaletteAcrossSuite === "function") {
      return await nt.syncPaletteAcrossSuite();
    }
    if (tpt && typeof tpt.syncPaletteAcrossSuite === "function") {
      return await tpt.syncPaletteAcrossSuite();
    }
    const tax = this.resolveActiveTaxonomy();
    if (nt && Array.isArray(nt.settings?.slots)) {
      for (const s of tax.slots) {
        const dst = nt.settings.slots.find((x) => String(x.num) === String(s.num));
        if (dst) {
          dst.hex = s.hex;
          dst.name = s.name;
          dst.label = s.label || "";
        }
      }
      if (typeof nt.saveSettings === "function") await nt.saveSettings();
      synced++;
    }
    if (tpt && Array.isArray(tpt.settings?.ownSlots)) {
      for (const s of tax.slots) {
        const dst = tpt.settings.ownSlots.find((x) => String(x.num) === String(s.num));
        if (dst) {
          dst.hex = s.hex;
          dst.name = s.name;
          dst.label = s.label || "";
        }
      }
      if (typeof tpt.saveSettings === "function") await tpt.saveSettings();
      synced++;
    }
    return synced;
  }

  getSuiteHealthStatus() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const zdPlugin = plugins["taxonomy-zotero-sync"] || null;
    const bridgePlugin =
      plugins["obsidian-zotlit-zotflow-bridge"] ||
      plugins["zotlit-zotflow-bridge"] ||
      plugins["zotflow"] ||
      null;
    const ntPlugin = plugins["taxonomy-notetaker"] || null;
    const qsPlugin = plugins["qualitative-studio"] || null;
    const tptPlugin = plugins["taxonomy-pdf-triage"] || null;
    const reg = this.getSuiteRegistry();
    const loomPlugin =
      (reg && typeof reg.getPlugin === "function" && reg.getPlugin("evidence-loom")) ||
      plugins["evidence-loom"] ||
      null;
    const provPlugin =
      (reg && typeof reg.getPlugin === "function" && reg.getPlugin("citation-provenance")) ||
      plugins["citation-provenance"] ||
      null;
    const organonPlugin =
      (reg && typeof reg.getPlugin === "function" && reg.getPlugin("atelier-organon")) ||
      plugins["atelier-organon"] ||
      null;
    const vfsPlugin =
      (reg && typeof reg.getPlugin === "function" && reg.getPlugin("vault-fleet-sync")) ||
      plugins["vault-fleet-sync"] ||
      null;

    const companions = [
      {
        id: "bridge",
        label: zdPlugin ? "Zotero Desk" : "Bridge",
        active: Boolean(zdPlugin || bridgePlugin),
        version: zdPlugin?.manifest?.version || bridgePlugin?.manifest?.version || "",
        tooltip: zdPlugin
          ? "L0 · Zotero Desk active (in-tab PDF reader, Personal & Group sync, Library Sentinel & Living Frontier)"
          : bridgePlugin
          ? "Zotero ⇄ Obsidian literature bridge active"
          : "Optional: L0 · Zotero Desk (legacy ZotLit + ZotFlow Bridge supported)",
      },
      {
        id: "notetaker",
        label: "Note-Taker",
        active: Boolean(ntPlugin),
        version: ntPlugin?.manifest?.version || "",
        tooltip: ntPlugin
          ? "L1 · Taxonomy Note-Taker active (canonical 9-slot semantic palette)"
          : "Optional: install L1 · Taxonomy Note-Taker for Alt+1..9 live manual coding & Summary Cards",
      },
      {
        id: "qualitative-studio",
        label: "Qualitative Studio",
        active: Boolean(qsPlugin),
        version: qsPlugin?.manifest?.version || "",
        tooltip: qsPlugin
          ? "L1.5 · Qualitative Studio active (CAQDAS codebook, transcript waveform coder & local IRB Shield)"
          : "Optional: install L1.5 · Qualitative Studio for empirical coding, inter-coder agreement & IRB Shield",
      },
      {
        id: "triage",
        label: "Taxonomy Triage",
        active: Boolean(tptPlugin),
        version: tptPlugin?.manifest?.version || "",
        tooltip: tptPlugin
          ? "L2 · Taxonomy Triage active (auto-inheriting credentials & Research Objectives)"
          : "Optional: install L2 · Taxonomy Triage for verbatim PDF & Note auto-highlighting & Visual Books",
      },
      {
        id: "constellation",
        label: "Constellation",
        active: true,
        version: this.manifest?.version || "1.12.6",
        tooltip: "L3 · Taxonomy Constellation active (cross-corpus Louvain clusters, Swanson A-B-C bridges & 5-Zone Murals)",
      },
      {
        id: "evidence-loom",
        label: "Evidence Loom",
        active: Boolean(loomPlugin),
        version: (loomPlugin && (loomPlugin.version || loomPlugin.manifest?.version)) || "",
        tooltip: loomPlugin
          ? "L3.5 · Evidence Loom active (dialectical pairs, claim weaving & OOXML/LaTeX/Typst manuscript compiler)"
          : "Optional: install L3.5 · Evidence Loom for evidence cart weaving, N_eff meters & R&R rebuttal matrix",
      },
      {
        id: "provenance",
        label: "Citation Provenance",
        active: Boolean(provPlugin),
        version: (provPlugin && (provPlugin.version || provPlugin.manifest?.version)) || "",
        tooltip: provPlugin
          ? "L4 · Citation Provenance active (verbatim quote, page locator & retraction integrity rings)"
          : "Optional: install L4 · Citation Provenance for live retraction rings & draft verification",
      },
      {
        id: "atelier-organon",
        label: "Atelier Organon",
        active: Boolean(organonPlugin),
        version: (organonPlugin && (organonPlugin.version || organonPlugin.manifest?.version)) || "",
        tooltip: organonPlugin
          ? "L5 · Atelier Organon active (citation-grounded AI Workbench & 7-Block Visual Blueprint Studio)"
          : "Optional: install L5 · Atelier Organon for grounded synthesis threads & Blueprint Studio",
      },
      {
        id: "vault-fleet-sync",
        label: "Vault Fleet Sync",
        active: Boolean(vfsPlugin),
        version: (vfsPlugin && (vfsPlugin.version || vfsPlugin.manifest?.version)) || "",
        tooltip: vfsPlugin
          ? "L5 · Vault Fleet Sync active (multi-vault plugin, snippet, suite channel & secret relay matrix)"
          : "Optional: install L5 · Vault Fleet Sync for multi-vault suite synchronization",
      },
    ];

    const src = (this.settings.inheritTriageConfig && tptPlugin?.settings) || this.settings;
    const prov = String(src.provider || "gemini").toLowerCase();
    let providerSummary = "100% Offline Graph + ";
    if (prov === "anthropic") {
      providerSummary += `Claude (${src.anthropicModel || "claude-sonnet-5-5"})`;
    } else if (prov === "openai") {
      const isLocal = Core.isLocalLLM({ provider: "openai", baseURL: src.openaiBaseURL || "" });
      providerSummary += `${isLocal ? "Local LLM" : "OpenAI-Compat"} (${src.openaiModel || "qwen2.5:7b"})`;
    } else {
      providerSummary += `Gemini (${src.geminiModel || "gemini-3.8-flash"})`;
    }
    return { companions, providerSummary };
  }

  async launchLivePlayground() {
    const plugins = (this.app && this.app.plugins && this.app.plugins.plugins) || {};
    const tpt = plugins["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.launchLivePlayground === "function") {
      return await tpt.launchLivePlayground();
    }
    const nt = plugins["taxonomy-notetaker"];
    if (nt && typeof nt.launchLivePlayground === "function") {
      return await nt.launchLivePlayground();
    }
    const tax = this.resolveActiveTaxonomy();
    const slotHex = (num, fb) => {
      const s = (tax.slots || []).find((x) => String(x.num) === String(num));
      return Core.validHex(s?.hex, fb).toLowerCase();
    };
    const h4 = slotHex("4", "#5FB236");
    const h5 = slotHex("5", "#2EA8E5");
    const h2 = slotHex("2", "#F19837");
    const h7 = slotHex("7", "#E56EEE");
    const iso = new Date().toISOString().slice(0, 10);
    const md = [
      "---",
      'title: "60-Second Live Playground — Urban Microclimate Sensors & Civic Adaptation"',
      'citekey: "sandbox2026microclimate"',
      "year: 2026",
      `created: "${iso}"`,
      "tags:",
      "  - taxonomy-playground",
      "  - cc-by-sandbox",
      "---",
      "",
      "# 🧪 60-Second Aporia Atelier Playground (CC-BY 4.0 Sandbox)",
      "",
      "> [!tip]+ Try Every Feature Right Here in 60 Seconds (Zero Downloads Required)",
      "> 1. **10s — Manual Palette (`Alt+1..9`):** Select any sentence in **Section 1** below to code with your 9-slot semantic palette.",
      "> 2. **25s — AI Semantic Zing (`✨ Zing`):** Select **Section 2** (60+ characters) and run **`✨ Zing`**.",
      "> 3. **40s — Summary Card, Visual Book & Constellation:** Section 3 is pre-coded below — open **Taxonomy Constellation** and harvest `_Taxonomy_Playground` (or launch the 8-paper Constellation Demo) immediately with **zero API key**!",
      "> 4. **55s — Collector Easter Egg (*Epoché!*):** Press **`Alt+Shift+E`** (or rapid-click **`✨`** 5×) to unlock the 4 **Atelier Panoramic Mural Themes**.",
      "",
      "## 1. Methods & Deployment Scope *(Select a sentence here to test `Alt+1..9`)*",
      "",
      "Across fourteen consecutive months, eighteen solar-powered microclimate sensor nodes were co-deployed with public branch libraries and neighborhood cooling coalitions across three dense transit corridors (N = 18 stations, 5-minute sampling intervals) [p. 14]. Calibration audits paired low-cost aspirated thermistors against reference meteorological stations while resident stewards logged canopy shade, pavement albedo, and evening plaza occupancy in shared field ledgers [p. 15].",
      "",
      "## 2. Empirical Cooling & Governance Dynamics *(Select this paragraph to test `✨ Zing`)*",
      "",
      "Block-level street-tree corridors combined with permeable courtyard surfacing reduced nocturnal ambient temperatures by a mean of 2.4 °C compared with adjacent unshaded arterial blocks during four July heat-advisory waves (95% CI: 1.9–2.8 °C) [p. 19]. Crucially, sensor stations co-maintained by library youth fellows and tenant associations achieved 96.4% continuous data uptime, outperforming contractor-only municipal kiosks by twenty-two percentage points while directly informing hyperlocal misting-station hours [p. 21].",
      "",
      "## 3. Pre-Coded Synthesis Paragraph *(Ready right now for Constellation, Summary Card & Visual Book!)*",
      "",
      `<span style="background-color: ${h5}40" title="Framework & Concepts">Civic microclimate commons treat environmental sensing not merely as passive telemetry, but as accountable public infrastructure linking neighborhood observation to municipal adaptation budgets</span> [p. 22]. <span style="background-color: ${h4}40" title="Empirical Findings">Neighborhoods that paired open telemetry dashboards with quarterly cooling-charter hearings secured three times as many shade-corridor retrofits within a single budget cycle</span> [p. 23]. <span style="background-color: ${h2}40" title="Tensions & Limits">However, short-term grant horizons and fragmented liability rules around sidewalk hardware repeatedly delayed sensor mounting on privately owned commercial facades</span> [p. 24]. <span style="background-color: ${h7}40" title="Knowledge Gaps">Future longitudinal studies should examine whether participatory thermal mapping sustains municipal maintenance funding across multi-year administrative transitions</span> [p. 26].`,
      "",
    ].join("\n");
    await this.ensureFolder("_Taxonomy_Playground");
    const target = normalizePath("_Taxonomy_Playground/60-Second Aporia Atelier Playground.md");
    await this.writeOrOverwriteText(target, md);
    await this.openVaultPath(target);
    new Notice("🧪 Opened 60-Second Live Playground — try Alt+1..9, ✨ Zing, Constellation, or Alt+Shift+E!");
    return target;
  }
}

module.exports = TaxonomyConstellationPlugin;
