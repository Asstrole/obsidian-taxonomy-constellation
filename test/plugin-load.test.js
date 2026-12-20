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
      arc: noop, fill: noop, stroke: noop, setLineDash: noop, fillText: noop, moveTo: noop,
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
    setName() { return this; }
    setDesc() { return this; }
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
    assert.equal(playPath, "_Taxonomy_Playground/60-Second Researcher Suite Playground.md");
    assert.ok(env.log.created[playPath].includes("60-Second Researcher Suite Playground"));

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
}
