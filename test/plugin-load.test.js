"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

class El {
  constructor(tag, opts) {
    this.tag = tag;
    this.children = [];
    this.classes = new Set(String((opts && opts.cls) || "").split(/\s+/).filter(Boolean));
    this.textContent = (opts && opts.text) || "";
    this.listeners = {};
    this.attrs = {};
    this.styleProps = {};
    this.value = "";
    this.checked = false;
    this.style = {
      setProperty: (k, v) => { this.styleProps[k] = v; },
      removeProperty: (k) => { delete this.styleProps[k]; },
    };
    this.classList = {
      add: (c) => this.classes.add(c),
      remove: (c) => this.classes.delete(c),
      contains: (c) => this.classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (this.classes.has(c)) this.classes.delete(c);
          else this.classes.add(c);
        } else if (force) this.classes.add(c);
        else this.classes.delete(c);
      },
    };
    this.ownerDocument = global.activeDocument;
  }
  createDiv(o) { return this.createEl("div", o); }
  createSpan(o) { return this.createEl("span", o); }
  createEl(tag, o) { const e = new El(tag, o); this.children.push(e); return e; }
  appendChild(c) { this.children.push(c); return c; }
  appendText(t) { this.textContent += String(t || ""); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  addClass(c) { this.classes.add(c); }
  setCssProps(map) { Object.assign(this.styleProps, map); }
  empty() { this.children = []; this.textContent = ""; }
  addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 920, height: 580 }; }
  getContext() {
    const noop = () => {};
    return {
      setTransform: noop, fillRect: noop, save: noop, restore: noop, beginPath: noop,
      arc: noop, fill: noop, stroke: noop, setLineDash: noop, fillText: noop, moveTo: noop, lineTo: noop,
      quadraticCurveTo: noop, rect: noop, roundRect: noop,
      createRadialGradient: () => ({ addColorStop: noop }),
      createLinearGradient: () => ({ addColorStop: noop }),
      measureText: (s) => ({ width: String(s || "").length * 6.5 }),
    };
  }
  click() { (this.listeners.click || []).forEach((f) => f({ preventDefault() {} })); }
}

const winListeners = {};
global.window = {
  devicePixelRatio: 1,
  addEventListener: (k, f) => { (winListeners[k] = winListeners[k] || []).push(f); },
  removeEventListener: (k, f) => { winListeners[k] = (winListeners[k] || []).filter((x) => x !== f); },
  open: () => {},
};
global.activeDocument = {
  body: new El("body", { cls: "theme-dark" }),
  defaultView: global.window,
  createElement: (tag) => new El(tag),
  createElementNS: (_ns, tag) => new El(tag),
};

function buildMockObsidian() {
  const log = { commands: {}, views: {}, notices: [], created: {}, modified: {}, binaries: {}, requests: [], openedFiles: [], ribbon: false, tab: null, fileMenuRegistered: false };
  const files = new Map();
  const folders = new Set(["Papers"]);

  class TFile {
    constructor(p, content = "") {
      this.path = p;
      this.extension = p.split(".").pop();
      this.basename = p.split("/").pop().replace(/\.[^.]+$/, "");
      this.parent = { path: p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "" };
      this._content = content;
    }
  }
  class TFolder { constructor(p) { this.path = p; } }
  class MarkdownView { constructor(file) { this.file = file; this.editor = { replaceSelection: (t) => { log.inserted = t; } }; } }
  class Plugin {
    constructor(app, manifest) { this.app = app; this.manifest = manifest; }
    async loadData() { return {}; }
    async saveData() {}
    registerView(t, f) { log.views[t] = f; }
    addRibbonIcon() { log.ribbon = true; }
    addCommand(c) { log.commands[c.id] = c; }
    addSettingTab(t) { log.tab = t; }
    registerEvent() { log.fileMenuRegistered = true; }
  }
  class ItemView {
    constructor(leaf) { this.leaf = leaf; this.contentEl = new El("div"); this.containerEl = new El("div"); }
  }
  class Modal {
    constructor(app) { this.app = app; this.contentEl = new El("div"); this.modalEl = new El("div"); }
    open() { this.onOpen(); }
    close() { this.onClose && this.onClose(); }
  }
  class FuzzySuggestModal extends Modal {
    setPlaceholder() {}
    onOpen() {}
  }
  class PluginSettingTab { constructor(app, p) { this.app = app; this.containerEl = new El("div"); } }
  class Setting {
    constructor(containerEl) {
      this.settingEl = containerEl && typeof containerEl.createDiv === "function" ? containerEl.createDiv({ cls: "setting-item" }) : new El("div");
      this.settingEl.dataset = {};
      this.nameEl = this.settingEl.createDiv({ cls: "setting-item-name" });
      this.descEl = this.settingEl.createDiv({ cls: "setting-item-description" });
      this.controlEl = this.settingEl.createDiv({ cls: "setting-item-control" });
    }
    setName(t) { this.nameEl.textContent = String(t || ""); return this; }
    setDesc(t) { this.descEl.textContent = String(t || ""); return this; }
    addToggle(f) { f({ setValue() { return this; }, onChange() { return this; } }); return this; }
    addDropdown(f) { f({ addOption() { return this; }, setValue() { return this; }, onChange() { return this; } }); return this; }
    addText(f) { f({ setValue() { return this; }, onChange() { return this; } }); return this; }
    addSlider(f) { f({ setLimits() { return this; }, setValue() { return this; }, setDynamicTooltip() { return this; }, onChange() { return this; } }); return this; }
    addButton(f) { f({ setButtonText() { return this; }, setCta() { return this; }, onClick() { return this; } }); return this; }
  }
  class Notice { constructor(m) { log.notices.push(m); } hide() {} }

  const p1 = new TFile("Papers/@alpha2023.md", [
    "---", 'title: "Alpha Provenance Study"', 'citekey: "alpha2023"', 'authors: ["Alpha, A."]', "year: 2023", 'zotero_key: "ZKEY0001"', "---",
    "> [!tnt-4] Green — Findings",
    '> - "Verifiable provenance citations significantly improved human audit accuracy by 25% across complex tasks." — [p. 4](zotero://open-pdf/library/items/PDF01?page=4&annotation=ANN01)',
    "> [!tnt-7] Bright Magenta — Gaps",
    '> - "Future work must test whether clinical cognitive forcing strengthens audit calibration in hospitals." — [p. 12](zotero://open-pdf/library/items/PDF01?page=12&annotation=ANN02)',
  ].join("\n"));
  const p2 = new TFile("Papers/@beta2025.md", [
    "---", 'title: "Beta Clinical Forcing Trial"', 'citekey: "beta2025"', 'authors: ["Beta, B."]', "year: 2025", 'zotero_key: "ZKEY0002"', "---",
    "> [!tnt-4] Green — Findings",
    '> - "Clinical cognitive forcing strengthened audit calibration across three teaching hospitals." — [p. 6](zotero://open-pdf/library/items/PDF02?page=6&annotation=ANN03)',
    "> [!tnt-6] Deep Violet — Methods",
    '> - "Randomized controlled clinical experiment (N=210 clinicians) evaluating forcing cards." — [p. 3](zotero://open-pdf/library/items/PDF02?page=3&annotation=ANN04)',
  ].join("\n"));
  files.set(p1.path, p1);
  files.set(p2.path, p2);

  let activeConstellationLeaf = null;
  const vault = {
    getName: () => "TestVault",
    getMarkdownFiles: () => [...files.values()].filter((f) => f.extension === "md"),
    getAllLoadedFiles: () => [...files.values(), ...[...folders].map((p) => new TFolder(p))],
    getAbstractFileByPath: (p) => files.get(p) || (folders.has(p) ? new TFolder(p) : null),
    cachedRead: async (f) => f._content,
    read: async (f) => f._content,
    createFolder: async (p) => { folders.add(p); },
    create: async (p, body) => { const f = new TFile(p, body); files.set(p, f); log.created[p] = body; return f; },
    modify: async (f, body) => { f._content = body; log.modified[f.path] = body; },
    createBinary: async (p, buf) => { const f = new TFile(p, ""); files.set(p, f); log.binaries[p] = buf; return f; },
    modifyBinary: async (f, buf) => { log.binaries[f.path] = buf; },
  };
  const workspace = {
    on: () => ({}),
    getLeavesOfType: (t) => (t === "taxonomy-constellation-view" && activeConstellationLeaf ? [activeConstellationLeaf] : []),
    getActiveViewOfType: () => new MarkdownView(p1),
    getLeaf: () => {
      const leaf = {
        view: null,
        openFile: async (f, opts) => { log.openedFiles.push({ path: f?.path || "", opts: opts || null }); },
        setViewState: async ({ type }) => {
          if (log.views[type]) {
            leaf.view = log.views[type](leaf);
            await leaf.view.onOpen();
            activeConstellationLeaf = leaf;
          }
        },
      };
      return leaf;
    },
    revealLeaf: async () => {},
  };

  const triageMock = {
    settings: {
      provider: "openai",
      openaiBaseURL: "http://localhost:11434/v1",
      openaiModel: "qwen2.5:14b",
      researchProfiles: [{ id: "prof_inherited", name: "Inherited Lens", enabled: true, archived: false, color: "#FFD400", lenses: ["Audit"] }],
    },
  };
  const app = {
    vault,
    workspace,
    plugins: { plugins: { "taxonomy-pdf-triage": triageMock } },
    secretStorage: {
      getSecret: async (k) => (k === "taxonomy-pdf-triage-gemini" ? "test-inherited-secret" : ""),
    },
  };

  const obsidian = {
    Plugin, ItemView, Modal, Notice, PluginSettingTab, Setting, FuzzySuggestModal,
    TFile, TFolder, MarkdownView,
    normalizePath: (p) => String(p || "").replace(/\/+/g, "/").replace(/^\/|\/$/g, ""),
    requestUrl: async (req) => {
      if (typeof state.onRequestUrl === "function") return state.onRequestUrl(req);
      log.requests.push(req.url);
      return { status: 200, text: "[]", json: [] };
    },
  };
  const state = { onRequestUrl: null };

  return { log, app, obsidian, triageMock, files, state };
}

for (const rel of ["../src/main.js", "../main.js"]) {
  const target = path.join(__dirname, rel);
  if (!fs.existsSync(target)) continue;

  test(`plugin-load (${rel}): loads cleanly, inherits credentials/objectives, harvests vault, runs UV/Dice/Reviewer2 & all M3 exports`, async () => {
    const env = buildMockObsidian();
    const origLoad = Module._load;
    Module._load = function (request, ...rest) {
      return request === "obsidian" ? env.obsidian : origLoad.call(this, request, ...rest);
    };
    delete require.cache[require.resolve(target)];
    let PluginClass;
    try {
      PluginClass = require(target);
    } finally {
      Module._load = origLoad;
    }

    delete globalThis.__ASSTROLE_ATELIER_UNLOCKED__;
    const plugin = new PluginClass(env.app, { id: "taxonomy-constellation", version: "1.1.0" });
    await plugin.onload();

    // 1. Registrations
    assert.equal(env.log.ribbon, true);
    assert.equal(env.log.fileMenuRegistered, true);
    assert.ok(env.log.views["taxonomy-constellation-view"]);
    assert.ok(env.log.tab);
    assert.ok(Object.keys(env.log.commands).length >= 8);
    env.log.tab.display();

    // 2. Companion Inheritance from taxonomy-pdf-triage + secretStorage
    const llmCfg = await plugin.resolveLlmConfig();
    assert.equal(llmCfg.provider, "openai");
    assert.equal(llmCfg.model, "qwen2.5:14b");
    assert.equal(llmCfg.baseURL, "http://localhost:11434/v1");
    assert.equal(await plugin.readSecret("gemini"), "test-inherited-secret");
    assert.equal(plugin.resolveActiveProfiles().length, 1);

    // 3. Activate ConstellationView & verify 60-sec Demo loads immediately
    const view = await plugin.activateView();
    assert.equal(view.state.corpus.sources.length, 8);
    view.setMode("epoche");
    assert.equal(view.state.mode, "epoche");

    // 4. UV Blacklight Shift keydown / keyup / blur safety reset
    assert.equal(view.isUvActive(), false);
    winListeners.keydown.forEach((fn) => fn({ key: "Shift" }));
    assert.equal(view.isUvActive(), true);
    winListeners.blur.forEach((fn) => fn());
    assert.equal(view.isUvActive(), false, "Blur safety reset clears shiftHeld");

    // 5. Serendipity Dice + 1-click Save as Research Objective
    view.triggerSerendipityDice();
    assert.ok(view.state.serendipityRoll);
    await plugin.saveCollisionAsResearchObjective(view.state.serendipityRoll, view.state.corpus, view);
    assert.equal(env.triageMock.settings.researchProfiles.length, 2, "Saved objective synced into taxonomy-pdf-triage");
    assert.ok(Object.keys(env.log.created).some((k) => k.startsWith("_Research_Objectives/Objective")));

    // 6. Reviewer #2 drawer & ? How to Read modal
    view.openReviewer2Drawer();
    assert.equal(view.state.drawerMode, "reviewer2");
    await env.log.commands["constellation-how-to-read"].callback();

    // 7. Harvest real vault folder
    await plugin.harvestFolderIntoView("Papers", view);
    assert.equal(view.state.corpus.sources.length, 2);
    assert.equal(view.state.corpus.atoms.length, 4);

    // 7b. v1.0.1: Harvest From Batch Triage Report resolves linked notes + embedded pack objectives!
    const reportPath = "_Triage_Reports/Triage Report — Test Run.md";
    const reportContent = [
      "---",
      'tpt_schema: "tpt-batch-report-v1"',
      'scope: "Batch Folder: Papers (2 notes)"',
      "---",
      "# Full Triage Run Report — Papers",
      "| Paper | Pages | Verified / Drop (Prec%) | Body Cov | Slots | Lenses | Self-Audit Health |",
      "| :--- | :---: | :---: | :---: | :---: | :---: | :--- |",
      "| [[Papers/@alpha2023\\|Alpha (2023)]] | 10 | 2 / 0 (100%) | 9/10 (90%) | 2/9 | 1 | ✅ Healthy |",
      "| @beta2025 | 8 | 2 / 0 (100%) | 8/8 (100%) | 2/9 | 1 | ⚠️ 1 check |",
      "",
      "```json tpt-methodology-pack-v1",
      JSON.stringify({ schema: "tpt-methodology-pack-v1", objectives: [{ id: "prof_from_report", name: "Report Pack Objective", color: "#E56EEE", lenses: ["Provenance"] }] }),
      "```",
    ].join("\n");
    const repFile = await env.app.vault.create(reportPath, reportContent);
    await plugin.harvestTriageReportsIntoView([repFile], view);
    assert.equal(view.state.corpus.sources.length, 2, "Triage report loader must resolve linked vault sources");
    assert.equal(view.state.corpus.atoms.length, 4, "Triage report loader must harvest atoms from linked sources");
    assert.ok(view.state.activeProfiles.some((p) => p.id === "prof_from_report"), "Triage report loader must reload embedded Methodology Pack objectives");

    // 7c. v1.0.1: Group Library dc:relation uses /groups/<id>/items/... URIs
    env.state.onRequestUrl = async ({ url, method, body }) => {
      env.log.requests.push(`${method || "GET"} ${url}${body ? ` :: ${body}` : ""}`);
      return { status: 200, text: '{"version":3,"data":{"relations":{}}}', json: { version: 3, data: { relations: {} } } };
    };
    plugin.settings.zoteroApiKey = "test-zotero-key";
    await plugin.linkZoteroDcRelation(
      { displayAuthorYear: "A (2024)", zotero: { libraryType: "groups", libraryId: "55555", parentKey: "GRPITEM1" } },
      { displayAuthorYear: "B (2025)", zotero: { libraryType: "groups", libraryId: "55555", parentKey: "GRPITEM2" } }
    );
    const patchReq = env.log.requests.find((r) => r.startsWith("PATCH https://api.zotero.org/groups/55555/items/GRPITEM1"));
    assert.ok(patchReq && patchReq.includes("http://zotero.org/groups/55555/items/GRPITEM2"), "Group dc:relation must use groups/<id> URI");
    env.state.onRequestUrl = null;

    // 8. Run ALL M3 Exporters + verify Manual-Edit Hash Guard
    const excPath1 = await plugin.exportPanoramicMural(view.state, "excalidraw");
    assert.ok(env.log.created[excPath1].includes("tpt_generated_hash"));
    // Simulate manual user edit on the saved mural -> second export MUST create a timestamped sibling!
    env.files.get(excPath1)._content += "\n%% Hand edited by user %%\n";
    const excPath2 = await plugin.exportPanoramicMural(view.state, "excalidraw");
    assert.notEqual(excPath2, excPath1, "Hand-edited Excalidraw mural preserved without overwrite");

    const svgPath = await plugin.exportPanoramicMural(view.state, "svg");
    assert.ok(env.log.created[svgPath].startsWith('<?xml version="1.0"'));

    const pdfPath = await plugin.exportPanoramicMural(view.state, "pdf");
    assert.ok(env.log.binaries[pdfPath] instanceof ArrayBuffer);

    const mdPath = await plugin.exportSynthesisReportMarkdown(view.state);
    assert.ok(env.log.created[mdPath].includes('<span style="color: #E56EEE;">●</span>'));

    const { csvPath, basePath } = await plugin.exportMatrixAndBase(view.state);
    assert.ok(env.log.created[csvPath].startsWith("\uFEFFcitekey,"));
    assert.ok(env.log.created[basePath].includes("All Corpus Sources"));

    const htmlPath = await plugin.exportStandaloneAdvisorBrief(view.state);
    assert.ok(env.log.created[htmlPath].startsWith("<!DOCTYPE html>"));

    // 8b. v1.1.0: Atelier Collector Mural Themes, 5 Discipline Presets, Swanson Milestone & Live Playground
    assert.ok(env.log.commands["constellation-live-playground"]);
    assert.ok(env.log.commands["constellation-browse-discipline-presets"]);
    assert.ok(env.log.commands["constellation-unlock-atelier-epoche"]);
    assert.equal(plugin.getMuralThemeOptions().length, 3, "Atelier themes locked by default");
    for (let i = 0; i < 4; i++) assert.equal(plugin.recordSparkleClick(), false);
    assert.equal(plugin.recordSparkleClick(), true, "5th rapid sparkle click unlocks Atelier Mural Themes");
    await plugin.unlockAtelierThemes({ silent: true });
    assert.equal(plugin.getMuralThemeOptions().length, 7, "All 4 Atelier themes available once unlocked");
    env.log.tab.display();

    const cyanSvgPath = await plugin.exportPanoramicMural(view.state, "svg", "cyanotype");
    assert.ok(env.files.get(cyanSvgPath)._content.includes("#0A2948"), "Cyanotype Mural renders Prussian-blue drafting canvas");

    plugin.openDisciplinePresetsModal().close();
    const pack = await plugin.applyDisciplinePack("qualitative-phenomenology-rta", "both");
    assert.equal(pack.title, "Qualitative Phenomenology & Reflexive Thematic Analysis");
    assert.equal(pack.slots.length, 9);
    assert.equal(pack.objectives.length, 2);
    assert.ok(env.triageMock.settings.researchProfiles.some((p) => p.id === pack.objectives[0].id));

    const swansonMsg1 = await plugin.checkAndRecordSwansonMilestone();
    assert.ok(typeof swansonMsg1 === "string" && swansonMsg1.length > 20, "First Swanson discovery returns scholarly aphorism");
    const swansonMsg2 = await plugin.checkAndRecordSwansonMilestone();
    assert.equal(swansonMsg2, null, "Swanson milestone fires only once");

    const playPath = await plugin.launchLivePlayground();
    assert.equal(playPath, "_Taxonomy_Playground/60-Second Aporia Atelier Playground.md");
    assert.ok(env.log.created[playPath].includes("60-Second Aporia Atelier Playground"));

    // 8c. v1.2.0: Command Center Track A arming, __researcherSuiteRegistry & Command Center launcher
    assert.ok(env.log.commands["constellation-open-command-center"], "Command Center command registered");
    assert.ok(global.window.__researcherSuiteRegistry?.getPlugin("taxonomy-constellation"), "Constellation registered in __researcherSuiteRegistry");
    env.triageMock.settings.researchProfiles.push({
      id: "prof_epoche_bracketed",
      name: "Bracketed Objective",
      enabled: true,
      enabledInConstellation: false,
      archived: false,
      color: "#F19837",
      lenses: ["Hidden"],
    });
    const trackAProfiles = plugin.resolveActiveProfiles();
    assert.ok(!trackAProfiles.some((p) => p.id === "prof_epoche_bracketed"), "enabledInConstellation: false must be excluded from Track A");
    let ccActivatedTab = null;
    env.triageMock.activateCommandCenterView = async (tab) => { ccActivatedTab = tab; };
    await plugin.openCommandCenter("objectives");
    assert.equal(ccActivatedTab, "objectives");

    // 8d. v1.3.0: Registry exposes read-only getEgoNeighbors & focusPaper for Research Radar
    assert.equal(typeof global.window.__researcherSuiteRegistry.getEgoNeighbors, "function");
    assert.equal(typeof global.window.__researcherSuiteRegistry.focusPaper, "function");
    const firstSource = view.state?.corpus?.sources?.[0];
    assert.ok(firstSource, "Loaded corpus has sources");
    const egoFromReg = global.window.__researcherSuiteRegistry.getEgoNeighbors(firstSource.notePath || firstSource.citekey || firstSource.sourceId, { includeDemo: true });
    assert.ok(Array.isArray(egoFromReg), "getEgoNeighbors returns an array");
    const focusedOk = view.focusSource(firstSource.sourceId);
    assert.equal(focusedOk, true, "ConstellationView.focusSource selects and centers node");
    assert.equal(view.state.selectedSourceId, firstSource.sourceId);
    assert.equal(view.state.drawerMode, "node");

    // 8e. v1.6.0: Monolithic ZotFlow individual-note extraction & accurate Zotero PDF fallback URI
    const zfTranslated = plugin.translateZotFlowUriToZotero(
      "obsidian://zotflow?type=open-annotation&libraryID=999888&key=ANNO0011",
      { pageLabel: "11", locator: {}, backlinks: {} },
      { zotero: { libPath: "library", attachmentKey: "PDFATT01", pdfAttachmentKeys: ["PDFATT01"] } }
    );
    assert.equal(zfTranslated, "zotero://open-pdf/library/items/PDFATT01?page=11&annotation=ANNO0011");

    const monoContent = [
      "---",
      "zotero-key: PARNT001",
      "citationKey: vance2024clarity",
      "title: Cognitive Clarity in Complex Decisions",
      "creators:",
      "  - Elena Vance",
      "year: 2024",
      "---",
      "## Attachments",
      "- [Vance - 2024.pdf](obsidian://zotflow?type=open-attachment&libraryID=999888&key=PDFATT01)",
      "## Notes",
      "<!-- ZF_NOTE_BEG_CHILD001 -->",
      '<!-- ZF_NOTE_META data-schema-version="9" -->',
      "# Findings",
      "Verified provenance cues improved calibration across every condition.",
      "<!-- ZF_NOTE_END_CHILD001 -->",
    ].join("\n");
    await env.app.vault.create("Papers/vance2024clarity.md", monoContent);
    await plugin.openNoteAtAtom(
      {
        verbatimQuote: "Verified provenance cues improved calibration across every condition.",
        locator: { notePath: "Papers/vance2024clarity.md", lineStart: 15 },
      },
      { title: "Cognitive Clarity in Complex Decisions", citekey: "vance2024clarity", zotero: { parentKey: "PARNT001", attachmentKey: "PDFATT01" } }
    );
    const lastOpened = env.log.openedFiles[env.log.openedFiles.length - 1];
    assert.ok(lastOpened && lastOpened.path.endsWith("Findings [CHILD001].md"), `Expected individual .md opened, got ${lastOpened?.path}`);
    assert.ok(!env.files.get(lastOpened.path)._content.includes("ZF_NOTE_META"));
    // Verify user edits in extracted individual note are never overwritten on re-open
    const extractedFile = env.files.get(lastOpened.path);
    extractedFile._content += "\nMy personal synthesis reflection.\n";
    await plugin.openNoteAtAtom(
      {
        verbatimQuote: "Verified provenance cues improved calibration across every condition.",
        locator: { notePath: "Papers/vance2024clarity.md", lineStart: 15 },
      },
      { title: "Cognitive Clarity in Complex Decisions", citekey: "vance2024clarity", zotero: { parentKey: "PARNT001", attachmentKey: "PDFATT01" } }
    );
    assert.ok(env.files.get(lastOpened.path)._content.includes("My personal synthesis reflection."));

    // 9. Cleanly closes listeners on onClose and unregisters from __researcherSuiteRegistry on onunload
    const suiteHealth = plugin.getSuiteHealthStatus();
    assert.ok(suiteHealth.companions.some((c) => c.id === "provenance"), "Suite Health Strip includes Layer 4 Provenance");
    assert.ok(suiteHealth.companions.some((c) => c.id === "triage" && c.label === "Taxonomy Triage"), "Suite Health Strip uses canonical Taxonomy Triage name");
    assert.ok(plugin.hydrateBaseFrontmatterProperties && typeof plugin.hydrateBaseFrontmatterProperties === "function");

    await view.onClose();
    plugin.onunload();
    assert.equal(global.window.__researcherSuiteRegistry.getPlugin("taxonomy-constellation"), null);
  });

  test(`plugin-load (${rel}): v1.8.0 Zotero Desk Layer 0 adapter harvests group items/collections and routes PDFs to in-tab reader`, async () => {
    const env = buildMockObsidian();
    env.app.plugins.plugins["taxonomy-zotero-sync"] = { manifest: { id: "taxonomy-zotero-sync", version: "1.10.1" } };
    env.app.plugins.plugins.zotflow = { manifest: { id: "zotflow", version: "1.0.0" } };
    const origObs = global.window.open;
    const winOpened = [];
    global.window.open = (u) => { winOpened.push(u); };
    const openedInTab = [];
    const zdApi = {
      apiVersion: 1,
      getItems: () => [
        {
          id: "groups/6804060:T7VSV4FB",
          key: "T7VSV4FB",
          itemType: "journalArticle",
          title: "Art and authenticity",
          creators: "Locher, Krupinski & Schaefer",
          year: "2015",
          date: "2015",
          citekey: "locherArtAuthenticity2015",
          doi: "10.1037/aca0000026",
          publicationTitle: "Psychology of Aesthetics",
          libraryScope: "groups/6804060",
          libraryName: "PhD Group",
          collectionKeys: ["COL12345"],
          collectionNames: ["_Dev_Testing"],
          tags: ["authenticity"],
          primaryPdf: { key: "F7KXN65G", filename: "locher2015.pdf", title: "locher2015.pdf" },
          children: [],
        },
      ],
      getItemByKey: (key) => (key === "T7VSV4FB" ? zdApi.getItems()[0] : null),
      getAllNotes: ({ parentItemId } = {}) => (
        parentItemId === "groups/6804060:T7VSV4FB"
          ? [{ key: "NOTE9999", rawHtml: "<p>Key empirical note.</p>", tags: [] }]
          : []
      ),
      getAnnotationsForItem: (key, scope) => (
        key === "T7VSV4FB" && scope === "groups/6804060"
          ? [{ annotationKey: "ANN99999", attachmentKey: "F7KXN65G", annotationType: "highlight", text: "Authentic art triggered distinct gaze fixation patterns.", comment: "Key result", color: "#2EA8E5", pageLabel: "4", position: { pageIndex: 3 }, tags: [] }]
          : []
      ),
      openPdfInReaderTab: async (uri, mode) => {
        openedInTab.push({ uri, mode });
        return true;
      },
    };
    const origLoad = Module._load;
    Module._load = function (request, ...rest) {
      return request === "obsidian" ? env.obsidian : origLoad.call(this, request, ...rest);
    };
    delete require.cache[require.resolve(target)];
    let PluginClass;
    try {
      PluginClass = require(target);
    } finally {
      Module._load = origLoad;
    }
    const Core = require("../src/core/constellation-core.js");
    const plugin = new PluginClass(env.app, { id: "taxonomy-constellation", version: "1.8.0" });
    await plugin.onload();
    try {
      global.window.__researcherSuiteRegistry.registerPlugin(Object.assign({ id: "taxonomy-zotero-sync", layer: 0 }, zdApi));

      assert.equal(plugin.getZoteroDeskApi().apiVersion, 1);
      plugin.settings.useZoteroDesk = false;
      assert.equal(plugin.getZoteroDeskApi(), null);
      plugin.settings.useZoteroDesk = true;
      assert.equal(plugin.getZoteroDeskApi().apiVersion, 1);

      const cols = plugin.listZoteroDeskCollections(zdApi);
      assert.equal(cols.length, 1);
      assert.equal(cols[0].name, "[PhD Group] _Dev_Testing");
      assert.equal(cols[0].libraryScope, "groups/6804060");

      const apiItems = plugin.buildZoteroApiItemsFromDesk(zdApi, zdApi.getItems());
      const corpus = Core.harvestCorpus({ zoteroItems: apiItems }, { taxonomy: plugin.resolveActiveTaxonomy(), scopeLabel: "Zotero: _Dev_Testing" });
      assert.equal(corpus.sources.length, 1);
      assert.equal(corpus.sources[0].zotero.libPath, "groups/6804060");
      assert.ok(corpus.atoms.length >= 1);
      assert.ok(corpus.atoms[0].backlinks.zoteroPdfUri.startsWith("zotero://open-pdf/groups/6804060/items/F7KXN65G"));

      // Prefer zotero://open-pdf/... when Zotero Desk is active, even if zotflow is installed
      const bestUri = plugin.resolveBestPdfUri(
        { pageLabel: "4", backlinks: { zotflowUri: "obsidian://zotflow?type=open-annotation&libraryID=999&key=ANN99999", zoteroPdfUri: "zotero://open-pdf/groups/6804060/items/F7KXN65G?page=4" } },
        corpus.sources[0]
      );
      assert.equal(bestUri, "zotero://open-pdf/groups/6804060/items/F7KXN65G?page=4");

      await plugin.openExternalUri("zotero://open-pdf/groups/6804060/items/F7KXN65G?page=4");
      assert.equal(openedInTab.length, 1);
      assert.equal(openedInTab[0].mode, "split-right");
      assert.equal(winOpened.length, 0, "Should not invoke window.open when Zotero Desk handled the PDF");

      const sh = plugin.getSuiteHealthStatus();
      assert.equal(sh.companions.find((c) => c.id === "bridge").label, "Zotero Desk");
    } finally {
      global.window.open = origObs;
      global.window.__researcherSuiteRegistry.unregisterPlugin("taxonomy-constellation");
      global.window.__researcherSuiteRegistry.unregisterPlugin("taxonomy-zotero-sync");
      plugin.onunload();
    }
  });

  test(`plugin-load (${rel}): Wave 1 Study Chronicle L3 report, Share Kit staging, Vault Corpus auto-load, and empty-scope card`, async () => {
    const env = buildMockObsidian();
    env.app.metadataCache = {
      getFileCache: () => ({ frontmatter: { tzs_synced_at: "2026-12-23" }, tags: [] }),
    };
    const origLoad = Module._load;
    Module._load = function (request, ...rest) {
      return request === "obsidian" ? env.obsidian : origLoad.call(this, request, ...rest);
    };
    delete require.cache[require.resolve(target)];
    let PluginClass;
    try {
      PluginClass = require(target);
    } finally {
      Module._load = origLoad;
    }
    const Core = require("../src/core/constellation-core.js");
    const plugin = new PluginClass(env.app, { id: "taxonomy-constellation", version: "1.12.0" });
    await plugin.onload();
    try {
      // 1. Live Vault Corpus auto-selected on open when coded notes + metadataCache exist
      const view = await plugin.activateView();
      assert.equal(view.state.corpus.sources.length, 2, "Auto-selects live Vault Corpus when coded notes exist");
      assert.equal(Boolean(view.state.corpus.isDemo), false);

      // 2. Chronicle L3 report on real Vault Corpus
      const realRep = plugin.getChronicleLevelReport({ autoSnapshot: true });
      assert.equal(realRep.hasRun, true);
      assert.equal(realRep.metrics.graphNodes, 2);
      assert.ok(!realRep.headline.includes("Starter Demo"));
      assert.deepEqual(realRep.rehydration.citekeys.sort(), ["alpha2023", "beta2025"]);

      // 3. Chronicle L3 report on Starter Demo: autoSnapshot skips, manual records (Starter Demo)
      view.loadCorpusBundle(Object.assign({ isDemo: true }, Core.buildStarterDemoCorpus()), { notice: false });
      const demoAuto = plugin.getChronicleLevelReport({ autoSnapshot: true });
      assert.equal(demoAuto.hasRun, false, "autoSnapshot must not record synthetic Starter Demo as user corpus");
      const demoManual = plugin.getChronicleLevelReport({});
      assert.equal(demoManual.hasRun, true);
      assert.ok(demoManual.headline.includes("(Starter Demo)"));
      assert.equal(demoManual.metrics.graphNodes, 8);

      // 4. Registry getAssetFolders + 1-click Share Kit staging
      const regEntry = global.window.__researcherSuiteRegistry.getPlugin("taxonomy-constellation");
      assert.deepEqual(regEntry.getAssetFolders(), ["_Constellation_Exports"]);
      let stagedCall = null;
      global.window.__researcherSuiteRegistry.stageAssetsInShareKit = async (paths, opts) => {
        stagedCall = { paths, opts };
      };
      const muralPath = await plugin.exportPanoramicMural(view.state, "svg");
      const stagedOk = await plugin.stagePathsInShareKit([muralPath], { openDrawer: true });
      assert.equal(stagedOk, true);
      assert.deepEqual(stagedCall, { paths: [muralPath], opts: { openDrawer: true } });
      delete global.window.__researcherSuiteRegistry.stageAssetsInShareKit;

      // 5. Empty scope renders centered empty-state card instead of blank void
      await env.app.vault.create("EmptyFolder/plain.md", "# Plain uncoded note\nNo highlights here.");
      await plugin.harvestFolderIntoView("EmptyFolder", view);
      assert.equal(view.emptyStateEl.classList.contains("is-hidden"), false);
      assert.ok(
        view.emptyStateEl.children.some((c) => String(c.textContent || "").includes("0 coded passages found in 'EmptyFolder'")),
        "Empty scope card displays 0 coded passages heading"
      );
    } finally {
      plugin.onunload();
    }
  });

  test(`plugin-load (${rel}): Wave 2 Hardening (W2-FA-02, 22, 23, 24, 29, 31, 34, 61, 77, 80)`, async () => {
    const env = buildMockObsidian();
    const wsHandlers = {};
    env.app.workspace.on = (evName, cb) => {
      (wsHandlers[evName] = wsHandlers[evName] || []).push(cb);
      return { evName, cb };
    };
    const origLoad = Module._load;
    Module._load = function (request, ...rest) {
      return request === "obsidian" ? env.obsidian : origLoad.call(this, request, ...rest);
    };
    delete require.cache[require.resolve(target)];
    let PluginClass;
    try {
      PluginClass = require(target);
    } finally {
      Module._load = origLoad;
    }

    const plugin = new PluginClass(env.app, { id: "taxonomy-constellation" });
    await plugin.onload();
    try {
      // W2-FA-22: No default hotkey on constellation-unlock-atelier-epoche
      assert.equal(env.log.commands["constellation-unlock-atelier-epoche"].hotkeys, undefined);

      // W2-FA-24: No redundant plugin name in open-constellation; no <h2> or "Settings" in settings brand
      assert.equal(env.log.commands["open-constellation"].id, "open-constellation");
      assert.ok(!/Taxonomy Constellation/i.test(env.log.commands["open-constellation"].name));
      env.log.tab.display();
      const walk = (node, out = []) => {
        if (!node) return out;
        out.push(node);
        for (const c of node.children || []) walk(c, out);
        return out;
      };
      const tabNodes = walk(env.log.tab.containerEl);
      assert.equal(tabNodes.some((n) => n.tag === "h2"), false, "Settings tab must not use manual <h2>");
      const brandTitle = tabNodes.find((n) => n.classes && n.classes.has("tct-settings-brand-title"));
      assert.ok(brandTitle && !/\bSettings\b/i.test(brandTitle.textContent), "Settings brand title omits 'Settings'");

      // W2-FA-61: Command & playground rebrand to Aporia Atelier
      assert.ok(env.log.commands["constellation-open-command-center"].name.includes("Aporia Atelier"));
      assert.ok(!env.log.commands["constellation-open-command-center"].name.includes("Researcher Suite"));

      // W2-FA-80: Fallback version matches manifest 1.12.0 when manifest.version absent
      const regEntry = global.window.__researcherSuiteRegistry.getPlugin("taxonomy-constellation");
      assert.equal(regEntry.version, "1.12.6");
      assert.equal(plugin.getSuiteHealthStatus().companions.find((c) => c.id === "constellation").version, "1.12.6");

      // W2-FA-23: Scoped .tct-is-prismatic-shimmer
      const shimmerHost = new El("div");
      plugin.playPrismaticShimmer(shimmerHost);
      assert.equal(shimmerHost.classList.contains("tct-is-prismatic-shimmer"), true);
      assert.equal(shimmerHost.classList.contains("is-prismatic-shimmer"), false);

      // W2-FA-29: Popout-safe clipboard routing via anchor ownerDocument.defaultView
      let popCopied = null;
      const popAnchor = new El("button");
      popAnchor.ownerDocument = {
        defaultView: {
          navigator: { clipboard: { writeText: async (txt) => { popCopied = txt; } } },
        },
      };
      const copyOk = await plugin.copyToClipboard("Dialectical pair quote", popAnchor);
      assert.equal(copyOk, true);
      assert.equal(popCopied, "Dialectical pair quote");

      // W2-FA-02: Fail-closed IRB scrubbing before ALL cloud LLM egress (both with Qualitative Studio unloaded and loaded)
      delete global.window.__researcherSuiteRegistry.scrubIrbText;
      const irbFile = await env.app.vault.create(
        "_IRB_Key_Local_Only/pseudonyms.json",
        JSON.stringify({
          schema: "aporia-irb-shield-v1",
          enabled: true,
          entries: [
            { real: "José García", pseudonym: "[P01]" },
            { real: "Dr. Jane Doe", pseudonym: "[P02]" },
            { real: "Al", pseudonym: "[P03]" },
          ],
        })
      );
      let capturedBody = null;
      env.state.onRequestUrl = async (req) => {
        capturedBody = String(req.body || "");
        return { status: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }), json: { candidates: [{ content: { parts: [{ text: "{}" }] } }] } };
      };
      // Cloud Gemini call must scrub NFD, whitespace-wrapped names, and preserve word boundaries ("Also", "editorial")
      await plugin.callLlmWithIrbGuard(
        { provider: "gemini", apiKey: "k", model: "gemini-3.8-flash" },
        { system: "Sys Jose\u0301 Garci\u0301a", user: "Also editorial quote from Dr. Jane\nDoe and Al met here." }
      );
      assert.ok(capturedBody && capturedBody.includes("[P01]"), "NFD participant name scrubbed on cloud egress");
      assert.ok(capturedBody.includes("[P02]"), "Whitespace-wrapped name scrubbed on cloud egress");
      assert.ok(capturedBody.includes("[P03]"), "Standalone short name scrubbed on cloud egress");
      assert.ok(capturedBody.includes("Also editorial"), "Word boundary preserved (no mid-word mangling)");
      assert.ok(!capturedBody.includes("Jane") && !capturedBody.includes("Garc"), "No raw participant PII sent to cloud");

      // Local Ollama / LM Studio bypasses IRB scrubbing
      capturedBody = null;
      const localRes = await plugin.scrubPromptForIrbIfCloud(
        { system: "Sys", user: "Dr. Jane Doe local" },
        { provider: "ollama", model: "qwen2.5:7b" }
      );
      assert.equal(localRes.localBypass, true);
      assert.ok(localRes.promptObj.user.includes("Dr. Jane Doe"));
      const lmRes = await plugin.scrubPromptForIrbIfCloud(
        { system: "Sys", user: "Dr. Jane Doe local" },
        { provider: "lmstudio", model: "local" }
      );
      assert.equal(lmRes.localBypass, true);

      // Corrupt _IRB_Key_Local_Only/pseudonyms.json MUST fail closed with explicit Error & ZERO cloud egress!
      await env.app.vault.modify(irbFile, "{corrupt json!!!");
      capturedBody = null;
      await assert.rejects(
        () => plugin.callLlmWithIrbGuard(
          { provider: "anthropic", apiKey: "k", model: "claude-sonnet-5-5" },
          { system: "Sys", user: "Dr. Jane Doe" }
        ),
        /IRB Pseudonym Shield fail-closed/
      );
      assert.equal(capturedBody, null, "Zero network egress when IRB key file is corrupt");
      env.state.onRequestUrl = null;

      // W2-FA-31 & W2-FA-77: Popout window UV rebinding, ResizeObserver disconnect, RAF cancel, DPR & healthClickTimer cleanup
      const view = await plugin.activateView();
      assert.equal(view._boundUvWin, global.window);
      const popListeners = {};
      const cancelledRafs = [];
      let roConstructed = 0;
      let roDisconnected = 0;
      const popWin = {
        devicePixelRatio: 2,
        addEventListener: (k, f) => { (popListeners[k] = popListeners[k] || []).push(f); },
        removeEventListener: (k, f) => { popListeners[k] = (popListeners[k] || []).filter((x) => x !== f); },
        requestAnimationFrame: () => 4242,
        cancelAnimationFrame: (id) => { cancelledRafs.push(id); },
        ResizeObserver: class {
          constructor() { roConstructed++; }
          observe() {}
          disconnect() { roDisconnected++; }
        },
      };
      const popDoc = { body: new El("body", { cls: "theme-dark" }), defaultView: popWin };
      view.containerEl.ownerDocument = popDoc;
      view.stageEl.ownerDocument = popDoc;
      view.canvasEl.ownerDocument = popDoc;
      (wsHandlers["layout-change"] || []).forEach((fn) => fn());
      assert.equal(view._boundUvWin, popWin, "Rebound UV listeners to popout window");
      assert.equal(roConstructed, 1, "Constructed ResizeObserver from popout window");
      view.drawCanvas();
      assert.equal(view.canvasEl.width, Math.round(920 * 2), "Canvas respects popout window devicePixelRatio");
      view.scheduleDrawCanvas();
      assert.equal(view._drawRafId, 4242);
      assert.equal(view._drawRafWin, popWin);
      view.healthBadge.click();
      assert.ok(view.state.healthClickTimer, "healthClickTimer scheduled");
      await view.onClose();
      assert.equal(view._boundUvWin, null);
      assert.equal((popListeners.keydown || []).length, 0, "UV keydown unbound from popout window");
      assert.equal((popListeners.keyup || []).length, 0, "UV keyup unbound from popout window");
      assert.equal((popListeners.blur || []).length, 0, "UV blur unbound from popout window");
      assert.deepEqual(cancelledRafs, [4242], "Pending draw RAF cancelled on host window");
      assert.equal(roDisconnected, 1, "ResizeObserver disconnected on close");
      assert.equal(view.state.healthClickTimer, null, "healthClickTimer cleared on onClose");

      // W2-FA-34: SnowballModal stacked Escape check + stopImmediatePropagation
      const srcMain = fs.readFileSync(path.join(__dirname, "..", "src", "main.js"), "utf8");
      const snowIdx = srcMain.indexOf("class SnowballModal extends Modal");
      assert.ok(snowIdx >= 0);
      const snowSlice = srcMain.slice(snowIdx, snowIdx + 2000);
      assert.match(snowSlice, /isTopmostModalInDoc/, "SnowballModal checks isTopmostModalInDoc");
      assert.match(snowSlice, /stopImmediatePropagation/, "SnowballModal calls stopImmediatePropagation on Escape");
    } finally {
      plugin.onunload();
    }
  });
}

test("obsidian-taxonomy-constellation Wave 2 static hygiene invariants", () => {
  const root = path.join(__dirname, "..");
  const mainSrc = fs.readFileSync(path.join(root, "src", "main.js"), "utf8");
  const cssSrc = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.doesNotMatch(cssSrc, /^\.is-prismatic-shimmer\b/m, "Unscoped .is-prismatic-shimmer removed");
  assert.match(cssSrc, /^\.tct-is-prismatic-shimmer\b/m, "Scoped .tct-is-prismatic-shimmer present");
  assert.doesNotMatch(mainSrc, /innerHTML|outerHTML|insertAdjacentHTML|activeLeaf|\bfetch\(|\u{1F338}|Taxonomy PDF\s+Triage/u);
  assert.doesNotMatch(cssSrc, /!important/);
  assert.doesNotMatch(mainSrc, /\(\?<[=!]/, "Zero regex lookbehinds in src/main.js");
  assert.match(mainSrc, /function renderSynthesisMatrixLogoBentoSVG\(/, "Obsidian defines Zotero-parity Synthesis Matrix Bento SVG");
  assert.match(mainSrc, /bentoSvg:\s*renderSynthesisMatrixLogoBentoSVG\(uiTheme\)/, "Synthesis Matrix mounts Matrix Bento SVG instead of Constellation star-graph Bento");
  assert.match(mainSrc, /tct-mat-bento-\$\{isLight \? "light" : "dark"\}-\$\{\+\+_tctBentoGradSeq\}/, "Matrix Bento uses unique per-mount linearGradient IDs so background tabs never black-out gradients");
});
