/* Taxonomy Constellation for Obsidian (MIT)
 * Layer 3 of the Researcher Suite — Cross-Corpus Epistemic Synthesis & Discovery.
 * Desktop & Mobile compatible (isDesktopOnly: false): pure Web & Obsidian APIs only.
 */
/* global ConstellationCore, activeDocument */
"use strict";

const {
  Plugin,
  ItemView,
  Modal,
  Notice,
  PluginSettingTab,
  Setting,
  FuzzySuggestModal,
  TFile,
  TFolder,
  MarkdownView,
  requestUrl,
  normalizePath,
} = require("obsidian");

const Core = typeof ConstellationCore !== "undefined" ? ConstellationCore : require("./core/constellation-core.js");

const VIEW_TYPE_CONSTELLATION = "taxonomy-constellation-view";
const ZOTERO_LOCAL_API = Core.ZOTERO_LOCAL_API_BASE || "http://localhost:23119";

function getTctUiTheme() {
  return typeof document !== "undefined" && document.body && document.body.classList.contains("theme-light")
    ? "light"
    : "dark";
}

function appendSafeTctLogoSvg(host, svgMarkup) {
  if (!host || !svgMarkup || typeof DOMParser !== "function") return;
  try {
    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgRoot = parsed && parsed.documentElement;
    if (svgRoot && svgRoot.nodeName.toLowerCase() === "svg") {
      host.appendChild(host.ownerDocument.importNode(svgRoot, true));
    }
  } catch {
    // Graceful fallback if SVG parsing fails.
  }
}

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
  const gradId = `tct-logo-hub-${theme}`;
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

async function zoteroLocalGet(pathStr) {
  const res = await httpObsidian({
    url: `${ZOTERO_LOCAL_API}${pathStr}`,
    method: "GET",
    headers: { "Zotero-Allowed-Request": "1" },
  });
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Zotero Local API unavailable (HTTP ${res.status})`);
  }
  return res.json;
}

async function fetchZoteroLocalCollections() {
  const all = [];
  let start = 0;
  while (start < 500) {
    const cols = await zoteroLocalGet(`/api/users/0/collections?limit=100&start=${start}`);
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

async function fetchZoteroCollectionItemsWithChildren(collectionKey) {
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
      `/api/users/0/collections/${encodeURIComponent(collectionKey)}/items?limit=100&start=${start}`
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
      const ch = await zoteroLocalGet(`/api/users/0/items/${encodeURIComponent(pk)}/children?limit=100`);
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
        const ch = await zoteroLocalGet(`/api/users/0/items/${encodeURIComponent(ak)}/children?limit=100&start=${aStart}`);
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
    contentEl.createEl("h3", { text: "Multi-Select Vault Notes for Constellation" });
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
    contentEl.createEl("h3", { text: "Select Corpus Scope — Taxonomy Constellation" });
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
    addInGrid("📚", "Zotero Collection (Local API localhost:23119)", "Harvest PDF highlights and child notes directly from a running Zotero 7 collection.", () => this.onSelectScope({ kind: "zotero-collection" }));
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
    contentEl.createEl("h3", { text: "📚 Curated Discipline Methodology Presets" });
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: "Zero-PII starter packs with 9 tailored semantic color slots and 2 pre-primed Research Objectives. Imports directly into Constellation and syncs automatically to companion Researcher Suite plugins.",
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
      acts.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "Import Full Pack" }).addEventListener("click", () => runImport("both"));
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
    contentEl.createEl("h3", { text: `📑 Individual Notes — ${parsed.displayAuthorYear}` });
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
        row.createSpan({
          cls: "setting-item-description",
          text: `~${cn.wordCount.toLocaleString()} words · lines ${cn.lineStart}–${cn.lineEnd} · clean scrubbed Markdown`,
        });
        row.addEventListener("click", async () => {
          this.close();
          if (preview.matched) {
            await this.plugin.openOrCreateIndividualNote(preview);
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

    const fullBtn = footer.createEl("button", { cls: "tct-btn", text: "📜 Open Full Source File" });
    fullBtn.addEventListener("click", async () => {
      this.close();
      await this.plugin.openVaultPath(this.sourcePath);
    });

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
    contentEl.createEl("h3", { text: "Export Cross-Corpus Constellation" });
    contentEl.createEl("p", {
      cls: "setting-item-description",
      text: `Output folder: ${this.plugin.settings.outputFolder} · Zero external network calls · True-color circular dots everywhere.`,
    });

    let chosenTheme = this.plugin.settings.muralTheme || "auto";
    const themeRow = contentEl.createDiv({ cls: "tct-export-theme-row" });
    themeRow.createEl("strong", { text: "Panoramic Mural Theme:" });
    const themeSel = themeRow.createEl("select", { cls: "dropdown" });
    for (const [val, lbl] of this.plugin.getMuralThemeOptions({ currentTheme: chosenTheme })) {
      const opt = themeSel.createEl("option", { text: lbl });
      opt.value = val;
      if (val === chosenTheme) opt.selected = true;
    }
    themeSel.value = chosenTheme;
    themeSel.addEventListener("change", async () => {
      chosenTheme = themeSel.value || "auto";
      this.plugin.settings.muralTheme = chosenTheme;
      await this.plugin.saveSettings();
    });

    const list = contentEl.createDiv({ cls: "tct-picker-list" });
    const addExp = (title, desc, fn) => {
      const row = list.createDiv({ cls: "tct-clickable-row" });
      row.createEl("strong", { text: title });
      row.createSpan({ cls: "setting-item-description", text: desc });
      row.addEventListener("click", async () => {
        this.close();
        await fn();
      });
    };

    addExp(
      "🎨 Panoramic Corpus Synthesis Mural (.excalidraw.md)",
      "5-Zone editable Excalidraw canvas with cluster neighborhoods, curved tension/bridge arrows, Gap River, and manual-edit hash guard.",
      () => this.plugin.exportPanoramicMural(this.state, "excalidraw", chosenTheme)
    );
    addExp(
      "📐 Panoramic Mural — Pure Vector (.svg)",
      "Crisp standalone vector SVG with true-color circular dots and clickable zotero:// & obsidian:// quote links.",
      () => this.plugin.exportPanoramicMural(this.state, "svg", chosenTheme)
    );
    addExp(
      "📄 Panoramic Mural — Shareable Vector (.pdf)",
      "Pure-JS PDF 1.4 poster with embedded clickable /URI link hotspots — zero browser print artifacts.",
      () => this.plugin.exportPanoramicMural(this.state, "pdf", chosenTheme)
    );
    addExp(
      "📝 Convergence & Contradiction Synthesis Report (.md)",
      "Structured Markdown synthesis report with true-color dots, Slot 6 methodological clashes, Gap ledger, Swanson bridges, and Reviewer #2 scorecard.",
      () => this.plugin.exportSynthesisReportMarkdown(this.state)
    );
    addExp(
      "🗂️ Living Obsidian .base + UTF-8 BOM .csv Evidence Matrix",
      "Generates a 3-view Obsidian Bases file plus an Excel/R/Python-ready CSV matrix across all sources and active objective lenses.",
      () => this.plugin.exportMatrixAndBase(this.state)
    );
    addExp(
      "💾 Hydrate .base Properties (tct_* Frontmatter)",
      "Writes tct_cluster, tct_design, tct_sample_n, tct_maverick, and tct_open_gaps into source notes (preserving Layer 4 tct_audit values).",
      () => this.plugin.hydrateBaseFrontmatterProperties(this.state)
    );
    addExp(
      "🌐 Standalone Interactive Advisor Brief (.html)",
      "Self-contained zero-CDN single HTML file for advisors or co-authors with interactive slot/track filters, embedded SVG graph, and print stylesheet.",
      () => this.plugin.exportStandaloneAdvisorBrief(this.state)
    );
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
    contentEl.createEl("h3", { text: `Confirm Optional AI Synthesis (${this.info.trackLabel})` });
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
  constructor(app, plugin, onLaunchDemo) {
    super(app);
    this.plugin = plugin;
    this.onLaunchDemo = onLaunchDemo;
    this.activeTab = "nodes";
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    this.modalEl?.addClass("tct-modal");
    contentEl.createEl("h2", { text: "How to Read Your Taxonomy Constellation" });

    const tabsBar = contentEl.createDiv({ cls: "tct-tabs" });
    const body = contentEl.createDiv();
    const tabs = [
      { id: "nodes", label: "Reading Multi-Ring Nodes" },
      { id: "uv", label: "4 Invisible Lines & UV Blacklight" },
      { id: "tracks", label: "Objective-Guided vs. Epoché" },
      { id: "demo", label: "Launch 60-Second Demo" },
    ];

    const renderTab = () => {
      tabsBar.empty();
      for (const t of tabs) {
        const b = tabsBar.createEl("button", {
          cls: `tct-tab-btn${this.activeTab === t.id ? " is-active" : ""}`,
          text: t.label,
        });
        b.addEventListener("click", () => { this.activeTab = t.id; renderTab(); });
      }
      body.empty();
      const doc = getDoc(body);

      if (this.activeTab === "nodes") {
        body.createEl("p", {
          text: "Each paper appears as a Multi-Ring Epistemic Node whose outer arc proportions encode its exact 9-color taxonomy profile—letting you tell a Methods-heavy paper from a Findings-heavy or Critique-heavy paper at a glance.",
        });
        // Crisp pure-DOM vector diagram illustrating Multi-Ring Node
        const svg = createSvgNode(doc, "svg", { viewBox: "0 0 560 155", class: "tct-guide-svg" });
        if (svg) {
          svg.appendChild(createSvgNode(doc, "rect", { x: 0, y: 0, width: 560, height: 155, fill: "#111724" }));
          // Sample multi-ring node
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 42, fill: "none", stroke: "#A855F7", "stroke-width": 2, "stroke-dasharray": "4 3" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: "#182032", stroke: "#5FB236", "stroke-width": 7, "stroke-dasharray": "75 120" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: "none", stroke: "#9956BE", "stroke-width": 7, "stroke-dasharray": "48 150", "stroke-dashoffset": "-78" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 30, fill: "none", stroke: "#E56EEE", "stroke-width": 7, "stroke-dasharray": "36 160", "stroke-dashoffset": "-129" }));
          svg.appendChild(createSvgNode(doc, "circle", { cx: 95, cy: 78, r: 22, fill: "#182032", stroke: "#475569", "stroke-width": 1.2 }));
          const tStar = createSvgNode(doc, "text", { x: 95, y: 83, "text-anchor": "middle", fill: "#F8FAFC", "font-size": 14, "font-weight": 700 });
          tStar.textContent = "★";
          svg.appendChild(tStar);
          const labels = [
            [185, 36, "#5FB236", "Outer Donut Arcs: True-color 9-slot distribution (Findings, Methods, Gaps...)"],
            [185, 64, "#F8FAFC", "Inner Circle Size: Scales with total verified epistemic atoms"],
            [185, 92, "#FFD400", "★ Center Star: Top-decile Brandes Betweenness Broker bridging clusters"],
            [185, 120, "#A855F7", "Dashed Violet Orbit: Maverick / Outlier paper deviating from consensus"],
          ];
          for (const [lx, ly, col, txt] of labels) {
            svg.appendChild(createSvgNode(doc, "circle", { cx: lx, cy: ly - 4, r: 4.5, fill: col }));
            const tEl = createSvgNode(doc, "text", { x: lx + 12, y: ly, fill: "#CBD5E1", "font-size": 12 });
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

// ── Interactive Frosted-Glass ConstellationView (Obsidian ItemView) ─────────

class ConstellationView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.state = {
      corpus: null,
      offlineGraph: null,
      trackA: null,
      trackB: null,
      activeProfiles: [],
      layout: null,
      mode: "objective", // "objective" | "epoche"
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
      drawerMode: "overview", // "overview" | "edge" | "node" | "serendipity" | "reviewer2"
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
    this._resizeObserver = null;
  }

  getViewType() { return VIEW_TYPE_CONSTELLATION; }
  getDisplayText() { return "Taxonomy Constellation"; }
  getIcon() { return "sparkles"; }

  async onOpen() {
    this.buildShell();
    this.bindKeyboardUV();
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
      // Load 60-second in-memory demo automatically on virgin open so first-time users see an active constellation immediately
      this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: false });
    } else {
      this.renderAll();
    }
  }

  async onClose() {
    if (typeof this._unsubCommandCenter === "function") {
      this._unsubCommandCenter();
      this._unsubCommandCenter = null;
    }
    const win = this.containerEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    if (win) {
      if (this._onKeyDown) win.removeEventListener("keydown", this._onKeyDown);
      if (this._onKeyUp) win.removeEventListener("keyup", this._onKeyUp);
      if (this._onBlur) win.removeEventListener("blur", this._onBlur);
    }
    if (this._resizeObserver) {
      try { this._resizeObserver.disconnect(); } catch (_) {}
      this._resizeObserver = null;
    }
  }

  isUvActive() {
    return Boolean(this.state.uvPinned || this.state.shiftHeld);
  }

  bindKeyboardUV() {
    const win = this.containerEl?.ownerDocument?.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win || typeof win.addEventListener !== "function") return;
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
  }

  buildShell() {
    const root = this.contentEl;
    root.empty();
    root.addClass("tct-view-root");

    // 0. Suite-Unified Brand + Action Header (matches Researcher Suite Command Center exact swap position)
    const brandBar = root.createDiv({ cls: "tct-brand-bar" });
    const brandTop = brandBar.createDiv({ cls: "tct-brand-top" });
    const brandLeft = brandTop.createDiv({ cls: "tct-brand-left" });
    const logoHost = brandLeft.createDiv({ cls: "tct-logo-graphic" });
    appendSafeTctLogoSvg(logoHost, renderConstellationLogoBentoSVG(getTctUiTheme()));
    brandLeft.createEl("h2", { cls: "tct-brand-title", text: "Taxonomy Constellation" });
    this.brandPill = brandLeft.createSpan({ cls: "tct-brand-pill", text: "Loading corpus…" });
    const brandRight = brandTop.createDiv({ cls: "tct-brand-right" });
    brandRight.createSpan({ cls: "tct-brand-sub", text: "Cross-Corpus Epistemic Synthesis" });

    // Row 1: Primary Suite Bar — 🎛️ Command Center sits first left-aligned to swap in-place with Command Center's 🌌 Constellation button
    const actionBar = brandBar.createDiv({ cls: "tct-header" });
    const leftGrp = actionBar.createDiv({ cls: "tct-header-group" });

    const ccBtn = leftGrp.createEl("button", { cls: "tct-btn tct-btn-cc-swap", text: "🎛️ Command Center" });
    setObsTip(ccBtn, "Switch directly to Researcher Suite Command Center (cursor-aligned with Constellation button)");
    ccBtn.addEventListener("click", () => {
      this.plugin.openCommandCenter("objectives");
    });

    this.scopeBtn = leftGrp.createEl("button", { cls: "tct-btn", text: "📂 Scope" });
    setObsTip(this.scopeBtn, "Choose corpus scope (Folder, Multi-Select, Triage Report, Zotero Collection, Whole Vault, or Demo)");
    this.scopeBtn.addEventListener("click", () => {
      new ScopePickerModal(this.app, this.plugin, (choice) => this.plugin.loadScopeIntoView(choice, this)).open();
    });

    const seg = leftGrp.createDiv({ cls: "tct-segmented" });
    this.btnObj = seg.createEl("button", { cls: "tct-seg-btn is-active", text: "🎯 Objective-Guided" });
    setObsTip(this.btnObj, "Track A: Align corpus against active Research Objectives & Analytical Lenses");
    this.btnEpo = seg.createEl("button", { cls: "tct-seg-btn", text: "🔭 Epoché" });
    setObsTip(this.btnEpo, "Track B: Bracket all objectives to surface blind spots, uncited contradictions, and Swanson A-B-C bridges");

    this.btnObj.addEventListener("click", () => this.setMode("objective"));
    this.btnEpo.addEventListener("click", () => this.setMode("epoche"));

    this.uvBtn = leftGrp.createEl("button", { cls: "tct-btn", text: "🌌 UV Blacklight" });
    setObsTip(this.uvBtn, "Hold Shift or toggle to fade routine citations and illuminate only uncited invisible lines");
    this.uvBtn.addEventListener("click", () => {
      this.state.uvPinned = !this.state.uvPinned;
      this.updateUvUi();
      this.drawCanvas();
    });

    const rightGrp = actionBar.createDiv({ cls: "tct-header-group" });
    const diceBtn = rightGrp.createEl("button", { cls: "tct-btn", text: "🎲 Dice" });
    setObsTip(diceBtn, "Serendipity Dice: pick 2 unlinked papers from opposite clusters for a Forced Collision research prompt");
    diceBtn.addEventListener("click", () => this.triggerSerendipityDice());

    const rev2Btn = rightGrp.createEl("button", { cls: "tct-btn", text: "🦉 Reviewer #2" });
    setObsTip(rev2Btn, "Deterministic 6-metric Devil's Advocate methodological stress test (+ optional hostile referee AI)");
    rev2Btn.addEventListener("click", () => this.openReviewer2Drawer());

    const aiBtn = rightGrp.createEl("button", { cls: "tct-btn", text: "✨ AI Synthesis" });
    setObsTip(aiBtn, "Optional BYOK / Local Ollama synthesis for the active track (requires explicit confirmation)");
    aiBtn.addEventListener("click", () => this.triggerOptionalAiSynthesis());

    const presetsBtn = rightGrp.createEl("button", { cls: "tct-btn", text: "📚 Presets" });
    setObsTip(presetsBtn, "Browse 5 Curated Discipline Methodology Presets (Psychology, Phenomenology, Legal/Policy, CS/HCI, Biomedical)");
    presetsBtn.addEventListener("click", () => {
      this.plugin.openDisciplinePresetsModal(() => {
        this.state.activeProfiles = this.plugin.resolveActiveProfiles();
        this.renderAll();
      });
    });

    const sparkleBtn = rightGrp.createEl("button", { cls: "tct-btn tct-btn-sm", text: "✨" });
    setObsTip(sparkleBtn, "Constellation Studio (Easter egg: rapid-click 5× or press Alt+Shift+E for Epoché!)");
    sparkleBtn.addEventListener("click", () => {
      this.plugin.recordSparkleClick(actionBar);
    });

    this.healthBadge = rightGrp.createSpan({ cls: "tct-health-badge", text: "✅ Healthy" });
    setObsTip(this.healthBadge, "Corpus provenance health (triple-click for Reviewer #2 shortcut)");
    this.healthBadge.addEventListener("click", () => {
      this.state.healthClickCount++;
      if (this.state.healthClickTimer) clearTimeout(this.state.healthClickTimer);
      this.state.healthClickTimer = setTimeout(() => { this.state.healthClickCount = 0; }, 650);
      if (this.state.healthClickCount >= 3) {
        this.state.healthClickCount = 0;
        this.openReviewer2Drawer();
      }
    });

    const expBtn = rightGrp.createEl("button", { cls: "tct-btn is-primary", text: "📤 Export" });
    setObsTip(expBtn, "Export Panoramic Mural (.excalidraw.md/.svg/.pdf), .base/.csv Matrix, Markdown Report, or Standalone HTML Brief");
    expBtn.addEventListener("click", () => {
      if (!this.state.corpus) return;
      new ExportConstellationModal(this.app, this.plugin, this.state).open();
    });

    // 1. Bespoke Suite Bento Page Banner (matching Command Center Bento headers with colored vertical bar)
    const banner = root.createDiv({ cls: "tct-page-banner" });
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
    const bannerActions = banner.createDiv({ cls: "tct-page-banner-actions" });
    const helpBtn = bannerActions.createEl("button", { cls: "tct-btn tct-btn-sm tct-guide-btn", text: "? Visual Guide" });
    setObsTip(helpBtn, "How to Read Your Constellation & 60-Second Interactive Demo");
    helpBtn.addEventListener("click", () => {
      new HowToReadConstellationModal(this.app, this.plugin, () => {
        this.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      }).open();
    });

    // 1b. Milestone Constellation Shimmer Banner (Swanson A-B-C First Discovery)
    this.milestoneBannerEl = root.createDiv({ cls: "tct-milestone-banner is-hidden" });

    // 2. Visually Differentiated Filter Rail (Clusters Micro-Bar + Color Slots Micro-Bar + Year/Search)
    const sub = root.createDiv({ cls: "tct-subbar" });

    const clusterSection = sub.createDiv({ cls: "tct-filter-section is-clusters" });
    clusterSection.createSpan({ cls: "tct-filter-kicker", text: "CLUSTERS" });
    this.clusterChipsEl = clusterSection.createDiv({ cls: "tct-slot-chips" });

    const slotRow = sub.createDiv({ cls: "tct-subbar-slot-row" });
    const slotSection = slotRow.createDiv({ cls: "tct-filter-section is-slots" });
    slotSection.createSpan({ cls: "tct-filter-kicker", text: "SLOTS" });
    this.slotChipsEl = slotSection.createDiv({ cls: "tct-slot-chips" });

    const controlsRight = slotRow.createDiv({ cls: "tct-header-group tct-filter-right" });
    const scrubWrap = controlsRight.createDiv({ cls: "tct-scrubber-wrap" });
    this.yearLabelEl = scrubWrap.createSpan({ text: "Year: All" });
    this.yearInput = scrubWrap.createEl("input", { type: "range", cls: "tct-scrubber-input" });
    setObsTip(this.yearInput, "Scrub publication year ceiling to watch knowledge gaps and paradigm drift evolve");
    this.yearInput.addEventListener("input", () => {
      this.state.yearMax = Number(this.yearInput.value);
      this.yearLabelEl.textContent = `≤ ${this.state.yearMax}`;
      this.drawCanvas();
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
    zFit.addEventListener("click", () => { this.state.zoom = 1; this.state.panX = 0; this.state.panY = 0; this.drawCanvas(); });

    this.legendBarEl = canvasPane.createDiv({ cls: "tct-legend-bar" });
    this.drawerEl = body.createDiv({ cls: "tct-drawer" });

    this.bindCanvasPointerEvents();
    if (typeof ResizeObserver !== "undefined" && this.stageEl) {
      this._resizeObserver = new ResizeObserver(() => this.drawCanvas());
      this._resizeObserver.observe(this.stageEl);
    }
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
        setTimeout(() => {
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
    if (!bundleIsDemo || !this.plugin._lastConstellationBundle || this.plugin._lastConstellationBundle.isDemo) {
      this.plugin._lastConstellationBundle = {
        corpus,
        offlineGraph: this.state.offlineGraph,
        isDemo: bundleIsDemo,
        updatedAt: new Date().toISOString(),
      };
    }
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
    this.state.mode = mode === "epoche" ? "epoche" : "objective";
    this.btnObj?.classList?.toggle("is-active", this.state.mode === "objective");
    this.btnEpo?.classList?.toggle("is-active", this.state.mode === "epoche");
    this.drawCanvas();
    this.renderDrawer();
  }

  updateUvUi() {
    const active = this.isUvActive();
    this.uvBtn?.classList?.toggle("is-uv-on", active);
    this.uvBannerEl?.classList?.toggle("is-hidden", !active);
  }

  renderAll() {
    const c = this.state.corpus;
    const g = this.state.offlineGraph;
    if (!c || !g) return;

    if (this.scopeBtn) this.scopeBtn.textContent = `📂 ${c.scopeLabel || "Corpus"}`;
    if (this.brandPill) {
      const clusters = Array.isArray(g.communities) ? g.communities.length : 0;
      const modeTag = this.state.mode === "epoche" ? "Epoché" : "Track A";
      const demoTag = c.isDemo ? " · Starter Demo" : "";
      this.brandPill.textContent = `${c.sources.length} source${c.sources.length === 1 ? "" : "s"} · ${c.atoms.length} atom${c.atoms.length === 1 ? "" : "s"} · ${clusters} cluster${clusters === 1 ? "" : "s"} · ${modeTag}${demoTag}`;
    }
    if (this.healthBadge) {
      const r2 = g.reviewer2;
      this.healthBadge.textContent =
        r2 && r2.fatalCount > 0 ? `⚠️ ${r2.fatalCount} Critique${r2.fatalCount === 1 ? "" : "s"}` : `✅ ${c.sources.length} Sources · ${c.atoms.length} Atoms`;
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
      text: isAllOff ? "All Clusters ○" : "All Clusters",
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

    const maxInline = 6;
    const visibleComms = this.state.clustersExpanded ? comms : comms.slice(0, maxInline);
    visibleComms.forEach((comm, idx) => {
      const cnt = (comm.memberSourceIds || comm.memberIds || []).length;
      const isOn = sel === null ? true : sel.has(comm.clusterId);
      const chip = this.clusterChipsEl.createEl("button", {
        cls: `tct-chip${sel !== null && isOn ? " is-active" : !isOn ? " is-off" : ""}`,
      });
      appendSwatchDot(chip, palette[idx % palette.length]);
      chip.createSpan({ text: `${String(comm.label || comm.clusterId).slice(0, 34)} (${cnt})` });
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
      text: isAllOff ? "All Slots ○" : "All Slots",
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
        cls: `tct-chip${sel !== null && isOn ? " is-active" : !isOn ? " is-off" : ""}`,
      });
      appendSwatchDot(chip, sl.hex);
      chip.createSpan({ text: `${sl.name} (${cnt})` });
      setObsTip(chip, `Click to toggle Slot ${sl.num}: ${sl.label}`);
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

  getCanvasMetrics() {
    const el = this.canvasEl;
    const rect = el && typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : { width: 920, height: 580 };
    const cssW = Math.max(300, Math.round(rect.width || 920));
    const cssH = Math.max(240, Math.round(rect.height || 580));
    const layout = this.state.layout || { width: 920, height: 580, nodes: [], clusters: [] };
    const fitScale = Math.min(cssW / layout.width, cssH / layout.height) * 0.96;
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

  getVisibleEdges() {
    const g = this.state.offlineGraph;
    if (!g) return [];
    const mode = this.state.mode;
    return (g.discoveryEdges || []).filter((e) => !Array.isArray(e.tracks) || e.tracks.includes(mode));
  }

  drawCanvas() {
    const canvas = this.canvasEl;
    if (!canvas || typeof canvas.getContext !== "function" || !this.state.corpus || !this.state.layout) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const m = this.getCanvasMetrics();
    const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
    canvas.width = Math.round(m.cssW * dpr);
    canvas.height = Math.round(m.cssH * dpr);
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
    if (this.state.mode === "objective") {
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
      ctx.fillText(c.label.slice(0, 38), sx, sy - Math.max(36, c.radius * m.scale) - 6);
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
      const curveLift = e.kind === "swanson-abc" ? -34 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 26 : e.kind === "contradicts" || e.kind === "friction" ? -20 : 8;
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2 + curveLift * m.scale;

      let alpha = gram.alpha;
      if (uv) alpha = e.isInvisible ? 1.0 : 0.05;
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
      ctx.lineWidth = (selected ? gram.width + 1.6 : gram.width) * Math.max(0.8, Math.min(1.4, m.scale));
      ctx.setLineDash(gram.dash || []);
      if ((uv && e.isInvisible) || e.kind === "swanson-abc" || selected) {
        ctx.shadowColor = gram.color;
        ctx.shadowBlur = uv ? 12 : 7;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.restore();

      if ((uv && e.isInvisible) || selected || e.kind === "swanson-abc") {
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
    if (pendingPills.length) {
      pendingPills.sort((a, b) => (b.selected ? 1 : 0) - (a.selected ? 1 : 0) || b.score - a.score);
      const placedPillBoxes = [];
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

    // 3. Multi-Ring Taxonomy Paper Nodes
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
        ctx.beginPath();
        ctx.arc(sx, sy, rRing, startAng, startAng + sweep);
        ctx.strokeStyle = sl.hex;
        ctx.lineWidth = 5;
        ctx.stroke();
        if (!isDark && sl.hex === "#FFFFFF") {
          ctx.beginPath();
          ctx.arc(sx, sy, rRing + 2.5, startAng, startAng + sweep);
          ctx.strokeStyle = "#64748B";
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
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

      // Node Author (Year) Label
      ctx.fillStyle = fgText;
      ctx.font = "600 11.5px Inter, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(n.label, sx, sy + rIn + 14);
      ctx.restore();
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

    // 1. Check Paper Nodes first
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
      const curveLift = e.kind === "swanson-abc" ? -34 : e.kind === "gap-resolved" || e.kind === "gap-partial" ? 26 : e.kind === "contradicts" || e.kind === "friction" ? -20 : 8;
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
    let moved = false;

    c.addEventListener("mousedown", (ev) => {
      moved = false;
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

    c.addEventListener("mousemove", (ev) => {
      if (this.state.dragNodeId && this.state.layout) {
        const m = this.getCanvasMetrics();
        const rect = c.getBoundingClientRect();
        const [wx, wy] = this.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top, m);
        const node = this.state.layout.nodes.find((n) => n.sourceId === this.state.dragNodeId);
        if (node) {
          node.x = wx;
          node.y = wy;
          moved = true;
          this.drawCanvas();
        }
      } else if (this.state.isPanning && this.state.dragStart) {
        const dx = ev.clientX - this.state.dragStart.x;
        const dy = ev.clientY - this.state.dragStart.y;
        if (Math.hypot(dx, dy) > 3) moved = true;
        this.state.panX = this.state.dragStart.panX + dx;
        this.state.panY = this.state.dragStart.panY + dy;
        this.drawCanvas();
      } else {
        const hit = this.hitTestCanvas(ev.clientX, ev.clientY);
        if (this.canvasStatusEl) {
          this.canvasStatusEl.textContent = hit
            ? hit.kind === "node"
              ? `Paper: ${hit.node.label} (click to inspect coded passages)`
              : `Edge: ${hit.edge.title} (click for Dual-Quote Provenance)`
            : "Click any glowing edge or paper ring · Hold Shift for UV Blacklight";
        }
      }
    });

    const endDrag = (ev) => {
      c.classList.remove("is-dragging");
      const wasMoved = moved;
      this.state.dragNodeId = null;
      this.state.isPanning = false;
      this.state.dragStart = null;
      if (!wasMoved && ev && ev.type === "mouseup") {
        const hit = this.hitTestCanvas(ev.clientX, ev.clientY);
        if (hit && hit.kind === "node") {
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
    c.addEventListener("mouseup", endDrag);
    c.addEventListener("mouseleave", endDrag);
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
    new ConfirmLLMSynthesisModal(this.app, {
      providerLabel: `${cfg.provider} (${cfg.model})`,
      endpoint,
      trackLabel: isEpoche ? "Track B: Epoché Blind-Spot" : "Track A: Objective-Guided",
      atomCount: promptObj.packet.atoms.length,
      charCount: promptObj.packet.usedChars,
      onConfirm: async () => {
        const notice = new Notice(`Running ${isEpoche ? "Track B Epoché" : "Track A"} verified synthesis...`, 0);
        try {
          const raw = await Core.callLLM(cfg, promptObj, httpObsidian);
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
    }).open();
  }

  // ── Right Dual-Quote Provenance Drawer Rendering ──────────────────────────

  renderQuoteCard(parent, atom, source) {
    const card = parent.createDiv({ cls: "tct-card tct-quote-card" });
    setCssVar(card, "--tct-slot-border", atom.slotHex || "#2ea8e5");
    const meta = card.createDiv({ cls: "tct-quote-meta" });
    const left = meta.createSpan({ cls: "tct-legend-item" });
    appendSwatchDot(left, atom.slotHex);
    left.createEl("strong", { text: `${atom.slotName} · ${source ? source.displayAuthorYear : atom.citekey}` });
    const mp = source && source.methodProfile;
    meta.createSpan({
      text: `${mp ? `${mp.designClass}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}` : ""}${atom.pageLabel ? ` · p. ${atom.pageLabel}` : ""}`,
    });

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

    // Unbroken Dual Jump Buttons ([📄 Open PDF] + [📝 Open Note])
    const actions = card.createDiv({ cls: "tct-card-actions" });
    const pdfUri = this.plugin.resolveBestPdfUri(atom, source);
    if (pdfUri) {
      const isDemoJump = this.plugin.isDemoUriOrAtom(pdfUri, atom, source);
      const pdfBtn = actions.createEl("button", { cls: "tct-btn tct-btn-sm", text: `📄 Open PDF${atom.pageLabel ? ` (p. ${atom.pageLabel})` : ""}` });
      setObsTip(
        pdfBtn,
        isDemoJump
          ? "Preview bundled Starter Demo passage (no local Zotero PDF for synthetic demo papers)"
          : `Jump directly to highlighted annotation: ${pdfUri}`
      );
      pdfBtn.addEventListener("click", () => this.plugin.openExternalUri(pdfUri, { atom, source, view: this }));
    }
    if (atom.locator?.notePath) {
      const noteBtn = actions.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📝 Open Note" });
      setObsTip(
        noteBtn,
        this.plugin.settings.noteOpenMode !== "full"
          ? `Open clean individual note for this passage (auto-extracts child notes from monolithic ZotFlow files without touching the original)`
          : `Open ${atom.locator.notePath}${atom.locator.lineStart ? ` at line ${atom.locator.lineStart}` : ""}`
      );
      noteBtn.addEventListener("click", () => this.plugin.openNoteAtAtom(atom, source));
    }
  }

  renderDrawer() {
    const el = this.drawerEl;
    if (!el || !this.state.corpus || !this.state.offlineGraph) return;
    el.empty();

    const { corpus, offlineGraph } = this.state;
    const srcById = new Map(corpus.sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(corpus.atoms.map((a) => [a.atomId, a]));

    // ── MODE 1: EDGE SELECTED (Dual-Quote Provenance Inspector) ──
    if (this.state.drawerMode === "edge" && this.state.selectedEdgeId) {
      const edge = (offlineGraph.discoveryEdges || []).find((e) => e.edgeId === this.state.selectedEdgeId);
      if (edge) {
        const head = el.createDiv({ cls: "tct-drawer-head" });
        head.createEl("h3", { cls: "tct-drawer-title", text: edge.title });
        head.createSpan({ cls: "tct-pill", text: edge.isInvisible ? "Invisible Line" : "Cited" });

        // Methodological & Temporal Guard Chips
        const chips = el.createDiv({ cls: "tct-header-group" });
        if (edge.parity && edge.parity.badge) chips.createSpan({ cls: "tct-pill is-warn", text: edge.parity.badge });
        if (edge.temporal && edge.temporal.badge) chips.createSpan({ cls: "tct-pill is-warn", text: edge.temporal.badge });
        if (edge.jingleWarning) chips.createSpan({ cls: "tct-pill is-warn", text: `⚠️ Term Polysemy Check ("${edge.pivotB}")` });

        // "Why Flat Embeddings Miss This" strip
        const contrast = el.createDiv({ cls: "tct-contrast-strip" });
        contrast.createEl("strong", { text: "Why Flat Embeddings Miss This: " });
        contrast.appendText(
          edge.kind === "contradicts" || edge.kind === "friction"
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
            text: `${srcA.displayAuthorYear}: ${srcA.methodProfile?.paradigm} · ${srcA.methodProfile?.designClass}${srcA.methodProfile?.sampleN ? ` (N=${srcA.methodProfile.sampleN})` : ""}`,
          });
          det.createDiv({
            cls: "setting-item-description",
            text: `${srcB.displayAuthorYear}: ${srcB.methodProfile?.paradigm} · ${srcB.methodProfile?.designClass}${srcB.methodProfile?.sampleN ? ` (N=${srcB.methodProfile.sampleN})` : ""}`,
          });
        }

        // 1-Click Action Bar
        const bar = el.createDiv({ cls: "tct-card-actions" });
        const insBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "📌 Insert Dialectical Pair" });
        insBtn.addEventListener("click", () => this.plugin.insertDialecticalPairInActiveNote(edge, corpus));

        const hydBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "⚓ Persist ^block Anchors" });
        hydBtn.addEventListener("click", () => this.plugin.hydrateAtomsInVault([atomA, atomB].filter(Boolean)));

        const relBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🔗 Zotero dc:relation" });
        relBtn.addEventListener("click", () => this.plugin.linkZoteroDcRelation(srcA, srcB));

        const copyBtn = bar.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📋 Copy APA Pair" });
        copyBtn.addEventListener("click", async () => {
          const txt = Core.formatDialecticalPairCalloutMD(edge, corpus);
          await this.plugin.copyToClipboard(txt);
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
        if (sm.isMaverick) head.createSpan({ cls: "tct-pill is-warn", text: "👻 Maverick" });
        else if (sm.isBroker) head.createSpan({ cls: "tct-pill is-good", text: "★ Broker" });

        const info = el.createDiv({ cls: "tct-card" });
        info.createEl("strong", { text: s.title });
        info.createDiv({
          cls: "setting-item-description",
          text: `${s.methodProfile?.paradigm || ""} · ${s.methodProfile?.designClass || ""}${s.methodProfile?.sampleN ? ` (N=${s.methodProfile.sampleN})` : ""} · Betweenness ${sm.betweenness || 0} · Maverick ${sm.maverickScore || 0}`,
        });
        if (s.mergedVariantIds && s.mergedVariantIds.length) {
          info.createSpan({ cls: "tct-pill", text: `📄 +${s.mergedVariantIds.length} Preprint Merged` });
        }
        const acts = info.createDiv({ cls: "tct-card-actions" });
        if (s.obsidian?.primaryNotePath) {
          const b = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📝 Open Note" });
          setObsTip(
            b,
            this.plugin.settings.noteOpenMode !== "full"
              ? "Open individual note (or pick a single child note if this is a multi-note ZotFlow export)"
              : `Open ${s.obsidian.primaryNotePath}`
          );
          b.addEventListener("click", () => this.plugin.openPaperNoteSmart(s));
        }
        if (s.zotero?.parentKey) {
          const b = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📚 Open in Zotero" });
          b.addEventListener("click", () =>
            this.plugin.openExternalUri(`zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}`, { source: s, view: this })
          );
        }
        if (s.obsidian?.visualBookPaths?.length) {
          const b = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🎨 Visual Book" });
          b.addEventListener("click", () => this.plugin.openVaultPath(s.obsidian.visualBookPaths[0]));
        }

        const myAtoms = corpus.atoms.filter((a) => a.sourceId === s.sourceId);
        for (const a of myAtoms) this.renderQuoteCard(el, a, s);
        return;
      }
    }

    // ── MODE 3: SERENDIPITY DICE FORCED COLLISION ──
    if (this.state.drawerMode === "serendipity" && this.state.serendipityRoll) {
      const roll = this.state.serendipityRoll;
      const head = el.createDiv({ cls: "tct-drawer-head" });
      head.createEl("h3", { cls: "tct-drawer-title", text: `🎲 ${roll.promptTitle}` });
      head.createSpan({ cls: "tct-pill", text: roll.crossCluster ? "Cross-Cluster" : "Uncited Pair" });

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
        row.createSpan({ cls: `tct-pill ${m.severity === "fatal" ? "is-fatal" : m.severity === "vulnerable" ? "is-warn" : "is-good"}`, text: `${m.severity} (${m.value})` });
        card.createDiv({ cls: "tct-quote-text", text: m.commentary });
      }

      const acts = el.createDiv({ cls: "tct-card-actions" });
      const aiRefBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm is-primary", text: "🔥 Hostile Referee AI Q&A" });
      aiRefBtn.addEventListener("click", () => this.runReviewer2Ai());
      const expRefBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "📄 Export Referee Audit (.md)" });
      expRefBtn.addEventListener("click", () => this.plugin.exportSynthesisReportMarkdown(this.state));

      if (this.state.reviewer2Ai && this.state.reviewer2Ai.questions.length) {
        el.createEl("h4", { text: `AI Referee Verdict: ${this.state.reviewer2Ai.overallVerdict}` });
        for (const q of this.state.reviewer2Ai.questions) {
          const qCard = el.createDiv({ cls: "tct-card" });
          qCard.createEl("strong", { text: q.question });
          qCard.createDiv({ cls: "setting-item-description", text: `Fortification: ${q.fortificationAction}` });
        }
      }
      return;
    }

    // ── MODE 5: DEFAULT CORPUS OVERVIEW & TOP DISCOVERIES ──
    const head = el.createDiv({ cls: "tct-drawer-head" });
    head.createEl("h3", {
      cls: "tct-drawer-title",
      text: this.state.mode === "objective" ? "🎯 Track A: Corpus Overview" : "🔭 Track B: Epoché Discoveries",
    });
    head.createSpan({ cls: "tct-pill", text: `${corpus.sources.length} Papers` });

    // Saturation / Gap Summary Card
    const resolvedGaps = offlineGraph.gapMatches.filter((g) => g.status === "resolved").length;
    const partialGaps = offlineGraph.gapMatches.filter((g) => g.status === "partially-resolved").length;
    const openGaps = offlineGraph.gapMatches.filter((g) => g.status === "persistent-open-frontier").length;
    const statCard = el.createDiv({ cls: "tct-card" });
    statCard.createEl("strong", { text: "Epistemic Diagnostics (100% Offline)" });
    statCard.createDiv({
      cls: "setting-item-description",
      text: `Gaps: ${resolvedGaps} resolved · ${partialGaps} partial · ${openGaps} open frontiers | Clashes: ${offlineGraph.frictionCandidates.length} | Swanson Bridges: ${offlineGraph.swansonBridges.length} | Mavericks: ${offlineGraph.mavericks.length}`,
    });

    // Track A Lens Saturation Scorecard + AI Synthesis Scaffolds preview
    if (this.state.mode === "objective" && this.state.activeProfiles.length) {
      const sat = (this.state.trackA && this.state.trackA.lensSaturation) || Core.computeLensSaturationScorecard(corpus, this.state.activeProfiles, []);
      if (sat.length) {
        const scCard = el.createDiv({ cls: "tct-card" });
        scCard.createEl("strong", { text: "Objective Lens Saturation" });
        for (const sr of sat) {
          const r = scCard.createDiv({ cls: "tct-quote-meta" });
          const l = r.createSpan({ cls: "tct-legend-item" });
          appendSwatchDot(l, sr.profileColor);
          l.createSpan({ text: `${sr.lensName} (${sr.distinctWorkCount} works)` });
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

    if (!corpus.isDemo) {
      const actRow = el.createDiv({ cls: "tct-card-actions" });
      const hydBtn = actRow.createEl("button", { cls: "tct-btn tct-btn-sm", text: "💾 Hydrate .base Properties" });
      hydBtn.addEventListener("click", () => this.plugin.hydrateBaseFrontmatterProperties(this.state));
    }

    // Clickable Top Invisible-Line Discoveries
    const topEdges = this.getVisibleEdges().filter((e) => e.kind !== "direct-citation").slice(0, 8);
    if (topEdges.length) {
      el.createEl("strong", { text: "Click to Inspect Dual-Quote Provenance:" });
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
    new ConfirmLLMSynthesisModal(this.app, {
      providerLabel: `${cfg.provider} (${cfg.model})`,
      endpoint,
      trackLabel: "Reviewer #2 Defense Q&A",
      atomCount: Math.min(30, this.state.corpus.atoms.length),
      charCount: promptObj.user.length,
      onConfirm: async () => {
        const n = new Notice("Generating Reviewer #2 hostile referee questions...", 0);
        try {
          const raw = await Core.callLLM(cfg, promptObj, httpObsidian);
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
    }).open();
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
    const settingsBrand = containerEl.createDiv({ cls: "tct-settings-brand" });
    const logoHost = settingsBrand.createDiv({ cls: "tct-logo-graphic" });
    appendSafeTctLogoSvg(logoHost, renderConstellationLogoBentoSVG(getTctUiTheme()));
    settingsBrand.createEl("h2", { text: "Taxonomy Constellation (Layer 3) Settings" });

    // Researcher Suite Health Strip (Zero-Fragmentation Companion Discovery)
    const status = this.plugin.getSuiteHealthStatus();
    const strip = containerEl.createDiv({ cls: "tct-suite-strip" });
    const top = strip.createDiv({ cls: "tct-suite-top" });
    const pills = top.createDiv({ cls: "tct-suite-pills" });
    for (const comp of status.companions) {
      const pill = pills.createSpan({ cls: `tct-pill${comp.active ? " is-good" : ""}` });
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
        ? "Atelier Collector Mural Themes unlocked! (Click 5× or press Alt+Shift+E to shimmer)"
        : "Researcher Suite Studio (Easter egg: rapid-click 5× or press Alt+Shift+E for Epoché!)"
    );
    sparkleBtn.addEventListener("click", () => {
      this.plugin.recordSparkleClick(strip, () => this.display());
    });

    const syncBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "🔄 Sync Palette Across Suite" });
    setObsTip(syncBtn, "Synchronize your 9-slot semantic color palette across Note-Taker, PDF Triage, and Constellation");
    syncBtn.addEventListener("click", async () => {
      const n = await this.plugin.syncPaletteAcrossSuite();
      new Notice(
        n > 0
          ? `Synced 9-slot semantic palette across ${n} companion plugin${n === 1 ? "" : "s"}.`
          : "Palette ready (install Taxonomy Note-Taker or PDF Triage for cross-suite sync)."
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

    const howBtn = acts.createEl("button", { cls: "tct-btn tct-btn-sm", text: "? How to Read" });
    howBtn.addEventListener("click", async () => {
      const view = await this.plugin.activateView();
      new HowToReadConstellationModal(this.app, this.plugin, () => {
        if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      }).open();
    });

    new Setting(containerEl)
      .setName("Inherit LLM provider, models & API keys from Taxonomy Triage")
      .setDesc("Automatically reuses your Taxonomy Triage secretStorage credentials and Research Objectives so you never enter keys twice.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.inheritTriageConfig).onChange(async (v) => {
          this.plugin.settings.inheritTriageConfig = v;
          await this.plugin.saveSettings();
          this.display();
        })
      );

    new Setting(containerEl)
      .setName("Optional AI Provider (Track A / Track B / Reviewer #2)")
      .setDesc("All local graph discovery runs 100% offline. Select a provider only if using optional AI synthesis.")
      .addDropdown((d) =>
        d
          .addOption("gemini", "Google Gemini (BYOK)")
          .addOption("anthropic", "Anthropic Claude (BYOK)")
          .addOption("openai", "OpenAI-Compatible / Local Ollama")
          .setValue(this.plugin.settings.provider)
          .onChange(async (v) => {
            this.plugin.settings.provider = v;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("OpenAI-Compatible / Local Ollama Base URL")
      .setDesc("Default: http://localhost:11434/v1 for local Ollama.")
      .addText((t) =>
        t.setValue(this.plugin.settings.openaiBaseURL).onChange(async (v) => {
          this.plugin.settings.openaiBaseURL = v.trim() || "http://localhost:11434/v1";
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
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

    new Setting(containerEl)
      .setName("Exclude Slot 8 (Archival Context) from Empirical Claim Vectors")
      .setDesc("Recommended: keeps third-party background abstracts out of empirical contradiction & Swanson bridge vectors.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.excludeArchivalSlot8).onChange(async (v) => {
          this.plugin.settings.excludeArchivalSlot8 = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Read ZotFlow IndexedDB (Streaming openCursor)")
      .setDesc("Passively harvests PDF annotations & child notes from local zotflow-dev cache without loading all records into RAM.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableZotFlowIdb).onChange(async (v) => {
          this.plugin.settings.enableZotFlowIdb = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Enable Zotero 7 Local API (http://localhost:23119)")
      .setDesc("Allows harvesting Zotero Collections directly when Zotero Desktop 7+ is running locally.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableZoteroLocalApi).onChange(async (v) => {
          this.plugin.settings.enableZoteroLocalApi = v;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Multi-note Literature Open Mode")
      .setDesc("When clicking Open Note on a monolithic ZotFlow file containing multiple concatenated child notes/annotations, automatically extract & open a clean individual .md file instead of the full multi-note dump (original ZotFlow file stays untouched; extracted files are skipped on re-scan so zero double-counting occurs).")
      .addDropdown((d) =>
        d
          .addOption("individual", "Individual Extracted .md Note (Recommended)")
          .addOption("full", "Always Open Full Source Note")
          .setValue(this.plugin.settings.noteOpenMode || "individual")
          .onChange(async (v) => {
            this.plugin.settings.noteOpenMode = v === "full" ? "full" : "individual";
            await this.plugin.saveSettings();
          })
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

    new Setting(containerEl)
      .setName("Export Output Folder")
      .setDesc("Vault folder where Panoramic Murals (.excalidraw.md/.svg/.pdf), .base/.csv matrices, and HTML Advisor Briefs are saved.")
      .addText((t) =>
        t.setValue(this.plugin.settings.outputFolder).onChange(async (v) => {
          this.plugin.settings.outputFolder = v.trim() || "_Constellation_Exports";
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Panoramic Mural theme")
      .setDesc(
        this.plugin.isAtelierUnlocked()
          ? "Includes 4 unlocked Atelier Collector Mural themes (1890s Cyanotype, Illuminated Parchment, Swiss Bauhaus, Obsidian Synthwave)."
          : "Choose Auto, Dark, or Light (press Alt+Shift+E or rapid-click ✨ 5× to unlock 4 collector Atelier Mural themes)."
      )
      .addDropdown((d) => {
        for (const [val, lbl] of this.plugin.getMuralThemeOptions({ currentTheme: this.plugin.settings.muralTheme })) {
          d.addOption(val, lbl);
        }
        d.setValue(this.plugin.settings.muralTheme || "auto").onChange(async (v) => {
          this.plugin.settings.muralTheme = v;
          await this.plugin.saveSettings();
        });
      });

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

    new Setting(containerEl)
      .setName("Milestone Constellation Shimmer (Swanson A-B-C bridge discovery)")
      .setDesc("Traces a subtle 2-second golden constellation shimmer and quiet scholarly aphorism when your corpus uncovers its first Swanson A-B-C bridge.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.enableMilestoneShimmer !== false).onChange(async (v) => {
          this.plugin.settings.enableMilestoneShimmer = v;
          await this.plugin.saveSettings();
        })
      );

    const chimeSetting = new Setting(containerEl)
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
      { id: "enableMilestoneShimmer", name: "Milestone Constellation Shimmer", desc: "Golden shimmer on first Swanson A-B-C bridge.", type: "toggle" },
      { id: "focusChimeEnabled", name: "Studio Focus Chime", desc: "Pure-WebAudio Rhodes chord on optional AI synthesis completion.", type: "toggle" },
    ];
  }
}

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
    this.addRibbonIcon("sparkles", "Open Taxonomy Constellation", () => this.activateView());
    this.addSettingTab(new TaxonomyConstellationSettingTab(this.app, this));
    this.registerWithSuiteRegistry();

    this.addCommand({
      id: "constellation-open-command-center",
      name: "🎛️ Open Researcher Suite Command Center",
      callback: () => this.openCommandCenter("objectives"),
    });

    this.addCommand({
      id: "open-constellation",
      name: "Open Taxonomy Constellation",
      callback: () => this.activateView(),
    });
    this.addCommand({
      id: "constellation-current-folder",
      name: "Harvest & Open Constellation for Current Folder",
      callback: async () => {
        const view = await this.activateView();
        if (view) await this.loadScopeIntoView({ kind: "current-folder" }, view);
      },
    });
    this.addCommand({
      id: "constellation-whole-vault",
      name: "Harvest & Open Constellation for Whole Vault",
      callback: async () => {
        const view = await this.activateView();
        if (view) await this.loadScopeIntoView({ kind: "whole-vault" }, view);
      },
    });
    this.addCommand({
      id: "constellation-demo-sandbox",
      name: "Launch 60-Second Interactive Demo Constellation",
      callback: async () => {
        const view = await this.activateView();
        if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
      },
    });
    this.addCommand({
      id: "constellation-live-playground",
      name: "🧪 Launch 60-Second Live Playground Note (Zero-Download Sandbox)",
      callback: () => this.launchLivePlayground(),
    });
    this.addCommand({
      id: "constellation-browse-discipline-presets",
      name: "📚 Browse Curated Discipline Methodology Presets…",
      callback: () => this.openDisciplinePresetsModal(),
    });
    this.addCommand({
      id: "constellation-unlock-atelier-epoche",
      name: "✨ Epoché: Unlock Atelier Collector Mural Themes",
      hotkeys: [{ modifiers: ["Alt", "Shift"], key: "E" }],
      callback: () => {
        this.unlockAtelierThemes();
      },
    });
    this.addCommand({
      id: "constellation-export-mural",
      name: "Export Panoramic Corpus Synthesis Mural (.excalidraw.md / .svg / .pdf)",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) new ExportConstellationModal(this.app, this, view.state).open();
      },
    });
    this.addCommand({
      id: "constellation-export-matrix",
      name: "Export Living Obsidian .base + CSV Evidence Matrix",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) await this.exportMatrixAndBase(view.state);
      },
    });
    this.addCommand({
      id: "constellation-export-html",
      name: "Export Standalone Interactive HTML Advisor Brief",
      callback: async () => {
        const view = await this.activateView();
        if (view && view.state.corpus) await this.exportStandaloneAdvisorBrief(view.state);
      },
    });
    this.addCommand({
      id: "constellation-how-to-read",
      name: "Open How to Read Your Constellation Guide",
      callback: async () => {
        const view = await this.activateView();
        new HowToReadConstellationModal(this.app, this, () => {
          if (view) view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: true });
        }).open();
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
  }

  onunload() {
    this.unregisterFromSuiteRegistry();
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

  registerWithSuiteRegistry() {
    const reg = this.getSuiteRegistry();
    if (!reg) return;
    try {
      const getEgo = (keyOrPath, opts) => this.getEgoNeighbors(keyOrPath, opts);
      const focusP = (keyOrPath, opts) => this.focusPaper(keyOrPath, opts);
      const entry = reg.registerPlugin({
        id: "taxonomy-constellation",
        name: "Taxonomy Constellation",
        layer: 3,
        version: this.manifest?.version || "1.3.1",
        getHealth: () => this.getSuiteHealthStatus(),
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
    new Notice("Install or update Taxonomy Triage (v1.13.0+) to open the Researcher Suite Command Center.");
    return null;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async activateView() {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_CONSTELLATION);
    if (existing.length) {
      await this.app.workspace.revealLeaf(existing[0]);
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
      new FolderSuggestModal(this.app, folders, (folder) => this.harvestFolderIntoView(folder.path, view)).open();
      return;
    }
    if (choice.kind === "multi-select") {
      const files = this.app.vault.getMarkdownFiles();
      new MultiSelectNotesModal(this.app, files, (picked) => this.harvestFilesIntoView(picked, `${picked.length} Selected Notes`, view)).open();
      return;
    }
    if (choice.kind === "triage-report") {
      const reports = this.app.vault.getMarkdownFiles().filter((f) => f.path.includes("_Triage_Reports") || /triage\s+report/i.test(f.basename));
      if (!reports.length) {
        new Notice("No _Triage_Reports/ files found in vault.");
        return;
      }
      new MultiSelectNotesModal(this.app, reports, (picked) => this.harvestTriageReportsIntoView(picked, view)).open();
      return;
    }
    if (choice.kind === "zotero-collection") {
      if (!this.settings.enableZoteroLocalApi) {
        new Notice("Enable Zotero 7 Local API (http://localhost:23119) in Settings first.");
        return;
      }
      try {
        const cols = await fetchZoteroLocalCollections();
        if (!cols.length) {
          new Notice("No Zotero collections returned from http://localhost:23119.");
          return;
        }
        const picker = new FuzzySuggestModal(this.app);
        picker.getItems = () => cols;
        picker.getItemText = (c) => c.name;
        picker.onChooseItem = async (col) => {
          const n = new Notice(`Harvesting Zotero collection "${col.name}"...`, 0);
          try {
            const zotItems = await fetchZoteroCollectionItemsWithChildren(col.key);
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
        picker.open();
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
    const prefix = folderPath ? `${folderPath.replace(/\/+$/, "")}/` : "";
    const files = this.app.vault.getMarkdownFiles().filter((f) => (!prefix ? true : f.path.startsWith(prefix)));
    await this.harvestFilesIntoView(files, folderPath || "Vault Root", view);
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

  async harvestFilesIntoView(files, scopeLabel, view, { extraProfiles = [] } = {}) {
    const notice = new Notice(`Harvesting epistemic atoms from ${files.length} notes...`, 0);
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
        if (!content || (!content.includes("[!tnt-") && !content.includes("[!zotflow-") && !content.includes("<mark") && !content.includes("background-color:") && !content.includes("text-decoration-color:") && !content.includes("tpt_visual_book") && !content.includes("tpt-batch-report-v1") && !content.includes("data-annotation="))) {
          continue;
        }
        addZotKeysFromContent(content);
        markdownNotes.push({ path: f.path, content });
      }

      let zotflowRecords = null;
      if (this.settings.enableZotFlowIdb && zotKeys.size > 0) {
        try {
          zotflowRecords = await readZotFlowIdbStreaming({ filterParentKeys: zotKeys });
        } catch (_) {
          zotflowRecords = null;
        }
      }

      const corpus = Core.harvestCorpus(
        { markdownNotes, zotflowRecords },
        {
          taxonomy: this.resolveActiveTaxonomy(),
          scopeLabel,
          vaultName: this.app.vault.getName ? this.app.vault.getName() : "Vault",
          preferZotFlow: Boolean(this.settings.preferZotFlowLinks && this.isZotFlowPluginInstalled()),
        }
      );

      if (!corpus.sources.length) {
        new Notice(`No taxonomy-coded passages found in "${scopeLabel}". Tip: click 🧪 Demo in Scope Picker to explore immediately.`);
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
      view.loadCorpusBundle({ corpus, offlineGraph: graph, activeProfiles: mergedProfiles });
    } finally {
      notice.hide();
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
    contentEl.createEl("h3", { cls: "tct-demo-modal-title", text: `📄 Starter Demo Passage — ${title}` });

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
        new ScopePickerModal(this.app, this, (choice) => this.loadScopeIntoView(choice, view)).open();
      });
    }
    const closeBtn = row.createEl("button", { cls: "tct-btn", text: "Close" });
    closeBtn.addEventListener("click", () => modal.close());

    modal.open();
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
    const zfInstalled = this.isZotFlowPluginInstalled();
    const zfUri = String(atom.backlinks.zotflowUri || "").trim();
    const zotUri = String(atom.backlinks.zoteroPdfUri || "").trim();
    if (this.settings.preferZotFlowLinks && zfInstalled && zfUri) return zfUri;
    if (zotUri) return zotUri;
    if (zfUri) return zfInstalled ? zfUri : this.translateZotFlowUriToZotero(zfUri, atom, source);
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
    if (/^obsidian:\/\/zotflow\b/i.test(finalUri) && !this.isZotFlowPluginInstalled()) {
      finalUri =
        opts?.atom?.backlinks?.zoteroPdfUri ||
        this.translateZotFlowUriToZotero(finalUri, opts?.atom, opts?.source);
      if (!finalUri) {
        new Notice("ZotFlow is not enabled in this vault and no Zotero PDF link was found on this passage.");
        return;
      }
    }
    const win = typeof window !== "undefined" ? window : null;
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

  async openOrCreateIndividualNote(extracted, { focusQuote = "" } = {}) {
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
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file, { eState: { line: targetLine } });
    return true;
  }

  async openPaperNoteSmart(source) {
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
                await this.openOrCreateIndividualNote(ex);
                return;
              }
            }
            new IndividualNotePickerModal(this.app, this, {
              source,
              sourcePath: filePath,
              rawMarkdown: rawText,
              parsed,
            }).open();
            return;
          }
        }
      } catch (_) {}
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(f);
  }

  async openVaultPath(filePath) {
    let f = this.app.vault.getAbstractFileByPath(filePath);
    if (!(f instanceof TFile)) {
      const mat = await this.materializeDemoNoteIfNeeded(filePath);
      f = mat.file;
    }
    if (f instanceof TFile) {
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(f);
    } else {
      new Notice(`File not found in vault: ${filePath}`);
    }
  }

  async openNoteAtAtom(atom, source = null) {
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
          const opened = await this.openOrCreateIndividualNote(extracted, { focusQuote: atom.verbatimQuote });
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
    const leaf = this.app.workspace.getLeaf("tab");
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

  async insertDialecticalPairInActiveNote(edge, corpus) {
    const mdView = this.app.workspace.getActiveViewOfType(MarkdownView);
    const md = Core.formatDialecticalPairCalloutMD(edge, corpus);
    if (mdView && mdView.editor && typeof mdView.editor.replaceSelection === "function") {
      mdView.editor.replaceSelection(`\n${md}\n`);
      new Notice("Inserted Dialectical Pair Callout with dual back-links.");
    } else {
      await this.copyToClipboard(md);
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

  async copyToClipboard(text) {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
    }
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

  async exportPanoramicMural(state, format, themeOverride = "") {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const slug = this.safeScopeSlug(state);
    const theme = this.resolveExportTheme(themeOverride);
    const vaultName = this.app.vault.getName ? this.app.vault.getName() : "Vault";
    const opts = { theme, mode: state.mode, obsidianVaultName: vaultName };

    if (format === "excalidraw") {
      const out = Core.renderConstellationMuralExcalidraw(state, opts);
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
      await this.writeOrOverwriteText(target, out.markdown);
      new Notice(`Exported Panoramic Mural (.excalidraw.md): ${target}`);
      return target;
    }
    if (format === "svg") {
      const out = Core.renderConstellationMuralSVG(state, opts);
      const target = normalizePath(`${folder}/Constellation_Mural_${slug}.svg`);
      await this.writeOrOverwriteText(target, out.svg);
      new Notice(`Exported Pure-Vector Mural (.svg): ${target}`);
      return target;
    }
    const out = Core.renderConstellationMuralPDF(state, opts);
    const target = normalizePath(`${folder}/Constellation_Mural_${slug}.pdf`);
    await this.writeOrOverwriteBinary(target, out.bytes);
    new Notice(`Exported Vector Mural (.pdf, ${out.linkCount} clickable links): ${target}`);
    return target;
  }

  async exportSynthesisReportMarkdown(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const slug = this.safeScopeSlug(state);
    const md = Core.formatSynthesisReportMD(state);
    const target = normalizePath(`${folder}/Constellation_Synthesis_${slug}.md`);
    await this.writeOrOverwriteText(target, md);
    new Notice(`Exported Synthesis Report: ${target}`);
    return target;
  }

  async exportMatrixAndBase(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const slug = this.safeScopeSlug(state);
    const csv = Core.exportCorpusMatrixCSV(state);
    const csvPath = normalizePath(`${folder}/Constellation_Matrix_${slug}.csv`);
    await this.writeOrOverwriteText(csvPath, csv);

    const firstNotePath = state.corpus?.sources?.[0]?.obsidian?.primaryNotePath || "";
    const scopeFolder = firstNotePath.includes("/") ? firstNotePath.slice(0, firstNotePath.lastIndexOf("/")) : "";
    const baseYaml = Core.exportObsidianBaseYAML({ scopeFolder, scopeName: state.corpus?.scopeLabel || "Corpus" });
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
        if (hist && hist.frontmatterSummary && hist.frontmatterSummary.tct_audit) return hist.frontmatterSummary.tct_audit;
      }
      if (source && source.doi && typeof cpa.getItemIntegrityStatus === "function") {
        return cpa.getItemIntegrityStatus(source.doi) || null;
      }
    } catch (_) {}
    return null;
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
    const map = Core.buildFrontmatterHydrationMap(state.corpus, state.offlineGraph);
    const layer4Vals = new Set(["retracted", "concern", "erratum", "preprint-upgraded", "warn", "pass"]);
    let updated = 0;
    for (const [notePath, props] of Object.entries(map)) {
      const f = this.app.vault.getAbstractFileByPath(notePath);
      if (!(f instanceof TFile)) continue;
      await this.app.fileManager.processFrontMatter(f, (fm) => {
        fm.tct_cluster = props.tct_cluster;
        fm.tct_design = props.tct_design;
        if (props.tct_sample_n !== "") fm.tct_sample_n = props.tct_sample_n;
        fm.tct_maverick = props.tct_maverick;
        fm.tct_open_gaps = props.tct_open_gaps;
        const existingAudit = String(fm.tct_audit || "").toLowerCase();
        if (!layer4Vals.has(existingAudit)) fm.tct_audit = props.tct_audit;
      });
      updated++;
    }
    new Notice(`Hydrated tct_* Living .base properties on ${updated} source note(s).`);
    return updated;
  }

  async exportStandaloneAdvisorBrief(state) {
    const folder = normalizePath(this.settings.outputFolder || "_Constellation_Exports");
    await this.ensureFolder(folder);
    const slug = this.safeScopeSlug(state);
    const html = Core.renderStandaloneAdvisorBriefHTML(state);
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
    el.classList.remove("is-prismatic-shimmer");
    el.classList.add("is-prismatic-shimmer");
    if (typeof setTimeout === "function") {
      setTimeout(() => {
        try { el.classList.remove("is-prismatic-shimmer"); } catch (_) {}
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
          : "✨ Epoché! Unlocked 4 Atelier Collector Panoramic Mural Themes across the Researcher Suite!",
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

  openDisciplinePresetsModal(onComplete = null) {
    const modal = new ConstellationDisciplinePresetModal(this.app, this, { onComplete });
    modal.open();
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
    const bridgePlugin =
      plugins["obsidian-zotlit-zotflow-bridge"] ||
      plugins["zotlit-zotflow-bridge"] ||
      plugins["zotflow"] ||
      null;
    const ntPlugin = plugins["taxonomy-notetaker"] || null;
    const tptPlugin = plugins["taxonomy-pdf-triage"] || null;
    const reg = this.getSuiteRegistry();
    const provPlugin =
      (reg && typeof reg.getPlugin === "function" && reg.getPlugin("citation-provenance")) ||
      plugins["citation-provenance"] ||
      null;

    const companions = [
      {
        id: "bridge",
        label: "Bridge",
        active: Boolean(bridgePlugin),
        version: bridgePlugin?.manifest?.version || "",
        tooltip: bridgePlugin
          ? "Zotero ⇄ Obsidian literature bridge active"
          : "Optional: Zotero Local API sync (legacy ZotLit + ZotFlow Bridge supported)",
      },
      {
        id: "notetaker",
        label: "Note-Taker",
        active: Boolean(ntPlugin),
        version: ntPlugin?.manifest?.version || "",
        tooltip: ntPlugin
          ? "Taxonomy Note-Taker active (canonical 9-slot semantic palette)"
          : "Optional: install Taxonomy Note-Taker for Alt+1..9 live manual coding & Summary Cards",
      },
      {
        id: "triage",
        label: "Taxonomy Triage",
        active: Boolean(tptPlugin),
        version: tptPlugin?.manifest?.version || "",
        tooltip: tptPlugin
          ? "Taxonomy Triage active (auto-inheriting credentials & Research Objectives)"
          : "Optional: install Taxonomy Triage for verbatim PDF & Note auto-highlighting & Visual Books",
      },
      {
        id: "constellation",
        label: "Constellation",
        active: true,
        version: this.manifest?.version || "1.7.0",
        tooltip: "Taxonomy Constellation active (cross-corpus Louvain clusters, Swanson A-B-C bridges & 5-Zone Murals)",
      },
      {
        id: "provenance",
        label: "Provenance",
        active: Boolean(provPlugin),
        version: (provPlugin && (provPlugin.version || provPlugin.manifest?.version)) || "",
        tooltip: provPlugin
          ? "Citation Provenance Auditor active (Layer 4 verbatim, locator & retraction integrity rings)"
          : "Optional: install Citation Provenance Auditor for live retraction rings & draft verification",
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
      "# 🧪 60-Second Researcher Suite Playground (CC-BY 4.0 Sandbox)",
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
    const target = normalizePath("_Taxonomy_Playground/60-Second Researcher Suite Playground.md");
    await this.writeOrOverwriteText(target, md);
    await this.openVaultPath(target);
    new Notice("🧪 Opened 60-Second Live Playground — try Alt+1..9, ✨ Zing, Constellation, or Alt+Shift+E!");
    return target;
  }
}

module.exports = TaxonomyConstellationPlugin;
