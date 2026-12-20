# Taxonomy Constellation for Obsidian (`v1.7.0`)

**Layer 3 of the Asstrole Researcher Suite**: a local-first, verbatim-grounded **cross-corpus epistemic synthesis and blind-spot discovery engine** for Obsidian (`Desktop + Mobile`, `isDesktopOnly: false`), powered by a zero-dependency pure-JavaScript core (`src/core/constellation-core.js`) shared with canonical `visual-book-core.js`.

![Taxonomy Constellation Interactive Canvas & Dual-Quote Provenance Drawer](docs/constellation-preview.svg)

![Researcher Suite 4-Layer Architecture & Unified Suite Health Strip](docs/suite-architecture-onboarding.svg)

---

## Why Taxonomy Constellation?

Standard similarity and embedding tools collapse a paper's **Findings**, **Methods**, **Knowledge Gaps**, **Ethical Critiques**, and **Background Literature Review** into a single flat bag of words. Two papers reporting opposite empirical outcomes on the same construct score "94% similar" while hiding the contradiction, and exact PDF page provenance disappears.

Because the Researcher Suite codes passages across a **9-slot semantic taxonomy** (<span style="color: #FFD400;">●</span> Directives · <span style="color: #F19837;">●</span> Ethics/Tensions · <span style="color: #FF6666;">●</span> Imperatives · <span style="color: #5FB236;">●</span> Findings · <span style="color: #2EA8E5;">●</span> Frameworks · <span style="color: #9956BE;">●</span> Methods · <span style="color: #E56EEE;">●</span> Knowledge Gaps · <span style="color: #7E8386;">●</span> Archival Context · <span style="color: #FFFFFF;">●</span> Standout Emphasis), **Taxonomy Constellation** computes typed epistemic relationships that flat cosine embeddings miss, starting **100% offline in `< 60 ms` with zero API cost**.

![Epistemic Taxonomy Graphs vs. Flat Cosine Embeddings & Dual-Track Workflow](docs/dual-track-workflow.svg)

---

## What's New in `v1.7.0` (Closed-Loop Layer 4 Provenance, Hydrated `.base` Views & Drawer Synthesis)

- **💾 Living `.base` Hydration:** One-click **`💾 Hydrate .base Properties`** writes `tct_cluster`, `tct_design`, `tct_sample_n`, `tct_maverick`, and `tct_open_gaps` to source notes while preserving Layer 4 `tct_audit` statuses.
- **🛡️ Live Layer 4 Integrity Rings & Reviewer #2 Metric #7:** Surfaces retracted (`crimson double ring`) and concern/preprint-upgraded (`dashed amber ring`) nodes directly from `Citation Provenance Auditor` (`window.__researcherSuiteRegistry`) and flags corpus risk in Reviewer #2.
- **🎯 / 🔭 In-Drawer AI Synthesis Previews:** Displays verified Track A scaffolds and Track B Epoché hypotheses directly in the Corpus Overview drawer without requiring export.
- **Fixed:** ZotFlow IndexedDB `raw.data` unwrapping, `[!tnt-1..9]` `lineStart` indexing, `[!zotflow-` prefilter drop, cross-library `dc:relation` URL resolution, and Obsidian 1.13+ `getSettingDefinitions()`.

## What's New in `v1.3.0` (Live `📡 Research Radar` Registry Bridge)

- **📡 Read-Only `getEgoNeighbors(keyOrPath)` API on `window.__researcherSuiteRegistry`:** Streams cached Swanson Bridges, Dialectical Clashes, Gap → Finding arcs, Method Twins, and paired verbatim Dual-Quotes directly into `Taxonomy Triage`'s right-sidebar **`📡 Research Radar`** Mini Ego-Constellation SVG.
- **🌌 `focusPaper(keyOrPath)` & `ConstellationView.focusSource(sourceId)`:** Clicking **`🌌 Expand`** in Research Radar opens Taxonomy Constellation centered directly on that exact paper node with its Provenance Drawer open.

## What's New in `v1.2.0` (Researcher Suite Command Center Integration)

- **🎛️ 1-Click Command Center Launcher & Live Sync:** Click **`🎛️ Command Center`** in the Constellation top toolbar (or run `constellation-open-command-center`) to jump directly into the **Researcher Suite Command Center** (`Taxonomy Triage`), with live refresh whenever objectives or palettes change.
- **🎯 Per-Objective Track A Arming (`enabledInConstellation`):** `resolveActiveProfiles()` honors per-objective Track A vs. Epoché toggles set in the Command Center without archiving or disabling objectives in Batch Triage.
- **🛰️ Extensible Suite Registry (`window.__researcherSuiteRegistry`):** Automatically registers Constellation (Layer 3) on load and unregisters on unload for unified Suite Cockpit visibility and atomic palette broadcasts.

---

## Highlights From `v1.1.0` (Creative Craft, Atelier Murals & Zero-Friction Onboarding)

- **🎨 4 Unlockable "Atelier" Panoramic Mural Themes:** Press **`Alt+Shift+E`** (*Epoché!*) or rapid-click any **`✨`** sparkle button 5 times (in the Constellation header or Settings) to trigger a 1.5s prismatic shimmer and unlock 4 museum-grade collector themes across 5-Zone Panoramic Murals (`.excalidraw.md`, `.svg`, and PDF 1.4 `.pdf`):
  1. **📐 1890s Blueprint Cyanotype:** Prussian-blue drafting paper (`#0A2948`), architectural hairlines, corner drafting ticks, and crisp chalk-white ink.
  2. **📜 Illuminated Manuscript Parchment:** Warm archival vellum (`#F3E7CE`), deep sepia ink, rubricated double margins, and gold-leaf objective medallions.
  3. **🟥 Swiss Bauhaus Grid:** High-contrast modernist zero-radius grid rules (`#111111`), geometric primary blocks, and bold typographic hierarchy.
  4. **🌃 Obsidian Synthwave:** Midnight indigo slate (`#0B0719`) with cyan (`#00F0FF`) and magenta (`#FF2A85`) neon hairlines.
- **📚 5 Built-In Curated Discipline Methodology Presets (`📚 Presets`):** Click **`📚 Presets`** in the Constellation toolbar, Scope Picker, `? How to Read` guide, or Settings to import 9 tailored color slots + 2 pre-primed Research Objectives for *Experimental & Cognitive Psychology*, *Qualitative Phenomenology & Reflexive Thematic Analysis*, *Legal, Governance & Policy Analysis*, *Computer Science, AI & HCI*, or *Biomedical & Clinical Evidence Synthesis* (syncing automatically to companion Note-Taker and PDF Triage plugins).
- **✦ First Swanson Bridge Milestone Shimmer & Pure-WebAudio Rhodes Focus Chime:** Discovering your first real-corpus Swanson A-B-C structural-hole bridge illuminates a 2-second golden constellation shimmer across the canvas banner with a quiet Don Swanson (1986) scholarly aphorism (dismissible & toggleable). Optional pure-WebAudio 2-note Rhodes chord (`C5+G5 -> E5+A5`, zero audio files, muted by default) chimes gently when optional AI synthesis finishes.
- **🧪 Dual Zero-Download Onboarding & Unified Suite Health Strip:** Launch the **8-paper in-memory CC-BY Constellation Demo** on first open (zero files written) *or* click **`🧪 Try 60-Second Live Playground`** to create `_Taxonomy_Playground/60-Second Researcher Suite Playground.md` for end-to-end live coding.

---

## Dual-Track Epistemology: `🎯 Objective-Guided` vs. `🔭 Epoché`

Constellation separates confirmatory literature-review alignment from exploratory blind-spot discovery at both the graph and prompt-architecture levels:

| Dimension | Track A: `🎯 Objective-Guided Synthesis` | Track B: `🔭 Epoché / Blind-Spot Discovery` |
| :--- | :--- | :--- |
| **Research Goal** | Test how your corpus supports, complicates, or leaves thin coverage across your Research Objectives & Analytical Lenses. | Bracket (*epoché*) all prior hypotheses to uncover unasked questions, cross-silo clashes, Maverick outliers, and Swanson A-B-C bridges. |
| **Canvas Visuals** | Highlights objective-aligned papers with custom-colored corona halos and displays the **Objective Lens Saturation Scorecard**. | Removes objective coronas so Louvain community topology, Broker stars (`★`), Maverick dashed orbits, and UV invisible lines dominate. |
| **Objective Firewall** | Passes active Research Objectives (auto-inherited from `Taxonomy Triage` or Discipline Presets) into optional Track A synthesis. | **Hard Code Firewall:** `stripObjectivesForEpoche()` removes all `[!tnt-objective]` tags; `buildTrackBEpochePrompt()` throws a `TypeError` if any Research Objectives are supplied. |
| **Anti-Hallucination Gate** | Verifies every Evidence Matrix cell against source-bound `atomId`s, enforces single-lab $N_{\text{eff}}$ checks, and requires `≥ 2` works per thematic section. | Unconditionally drops any emergent bridge, tension, or thesis citing fewer than **2 surviving verbatim `atomId`s across distinct canonical works**. |

---

## `Hold Shift`: UV Blacklight, Dual-Quote Provenance & Reviewer #2

![UV Blacklight Invisible Lines & Dual-Quote Provenance Drawer](docs/uv-blacklight-provenance.svg)

### 1. `Hold Shift` UV Blacklight & The 4 Invisible Lines
Press and hold **`Shift`** anywhere in `ConstellationView` (or toggle **`🌌 UV Blacklight`** in the header; window `blur` auto-resets sticky Shift safely) to dim ordinary direct citations to `5%` opacity so **only uncited cross-corpus relationships** glow:
- <span style="color: #FFD400;">●</span> **Swanson A-B-C Structural Hole (Luminous Gold Dashed Arc):** Two non-citing clusters connected through a shared pivot mechanism `B` (`Construct A <-> [Pivot B] <-> Construct C`) where zero papers in your corpus co-mention or cite `A` and `C`.
- <span style="color: #E56EEE;">●</span> → <span style="color: #5FB236;">●</span> **Gap-to-Finding Closure (Magenta-to-Green Arrow):** An earlier paper's `Slot 7` Knowledge Gap answered or partially answered by a chronologically later paper's `Slot 4` Empirical Finding (guarded by a strict Temporal Coherence DAG).
- <span style="color: #F19837;">●</span> **Empirical / Cross-Silo Contradiction (Crimson-Orange Dashed Arc):** Opposite-polarity `Slot 4` Findings on shared constructs, or `Slot 2` Ethical/Critical Tensions challenging `Slot 4/5` claims.
- <span style="color: #5FB236;">●</span> **Independent Convergence (Emerald Solid Arc):** Author-disjoint works ($N_{\text{eff}} \ge 2$) independently corroborating shared constructs.

### 2. Dual-Quote Provenance Drawer & Worked Dialectical Callout Example
Click any glowing edge in the canvas (or in the right-hand Overview list) to inspect both verbatim passages side-by-side with `zotero://open-pdf/...&annotation=` and `[[Note#^block]]` jump buttons, plus an automatic **`Slot 6` Methodological Comparison** explaining *why* two studies diverged.

Clicking **`📌 Insert Dialectical Pair`** inserts a citation-ready callout directly at your active Obsidian editor cursor:

```markdown
> [!quote] Dialectical Pair: Empirical Clash on Explanation Fluency
> - <span style="color: #5FB236;">●</span> **Singh & Wu (2021)** (*Slot 4 · Quantitative Experiment, N=120*): "Keyword feature highlights improved human decision accuracy by 11.4% over unassisted baseline trials across structured screening vignettes." ([PDF p. 8](zotero://open-pdf/library/items/SINGH21?page=8&annotation=ANN08) · [[_Demo/Human_AI_Trust/@singh2021explainability#^tct-sw08|Note]])
> - <span style="color: #5FB236;">●</span> **Kozak & Fel (2024)** (*Slot 4 · Quantitative Experiment, N=340*): "Participants receiving fluent LLM rationales accepted erroneous AI outputs 29% more frequently than the no-rationale control condition." ([PDF p. 11](zotero://open-pdf/library/items/KOZAK24?page=11&annotation=ANN11) · [[_Demo/Human_AI_Trust/@kozak2024explanations#^tct-kf11|Note]])
> - <span style="color: #9956BE;">●</span> **Slot 6 Methods Comparison:** Both studies use quantitative controlled experiments, contrasting non-verbal keyword saliency (`N=120`) against persuasive natural-language rationales (`N=340`).
```

### 3. Five Built-In Peer-Reviewer Methodological Guards
1. **Epistemic Weight & Paradigm Parity:** Flags quantitative sample-scale asymmetry (`N=14` pilot vs. `N=42,000` meta-analysis) while **protecting qualitative designs** (ethnography, phenomenology, grounded theory) from positivist sample-$N$ discounting (`🧭 Cross-Paradigm Complementarity`).
2. **Temporal Coherence DAG:** Prevents an earlier finding (2019) from "resolving" a later knowledge gap (2024) and flags `Δ ≥ 5 yrs` cross-epoch shifts.
3. **Cross-Discipline Jingle-Jangle Guard:** Downweights polysemous single-word pivots across unrelated semantic neighborhoods (`⚠️ Term Polysemy Check`) while resolving parenthetical `Slot 5` synonyms.
4. **Preprint/Journal Lineage Collapsing & Single-Lab $N_{\text{eff}}$:** Collapses arXiv/bioRxiv preprints and published journal versions into 1 `canonicalWorkId` vote and separates independent multi-lab convergence from co-author network echo chambers.
5. **Prior-Work Foil Exclusion & Intra-Paper Caveat Binding:** Excludes literature-review foils (`"While early scholars claimed..."`) from representing an author's own finding, and binds same-paper `Slot 2/7` caveats directly onto `Slot 4` findings.

### 4. Serendipity Dice (`🎲`) & Reviewer #2 Stress-Test (`🦉`)
- **🎲 Serendipity Dice:** Picks 2 unlinked papers from opposite clusters, draws an electric-violet collision arc, generates a role-specific *Forced Collision* prompt, and offers 1-click **`🎯 Save as Research Objective`** (saving to `_Research_Objectives/` and syncing live into `Taxonomy Triage`).
- **🦉 Reviewer #2 Stress-Test:** Zero-token deterministic 6-metric audit (*Methodological Monoculture HHI*, *Critique Starvation*, *Theoretical Name-Dropping*, *Temporal Myopia*, *Silo Insularity*, *Unanswered Slot 7 Graveyard*) plus optional Hostile Referee AI Q&A. *(Shortcut: triple-click the `✅ Healthy` badge in the toolbar!)*

---

## 5-Zone Panoramic Corpus Murals, `.base` Matrices & Standalone HTML Briefs

![5-Zone Zero-Overlap Panoramic Corpus Synthesis Mural](docs/mural-preview.svg)

![Unlockable Atelier Collector Panoramic Mural Themes](docs/atelier-themes-gallery.svg)

Click **`📤 Export`** in `ConstellationView` to generate zero-overlap cross-corpus artifacts (stress-tested at `0` bounding-box collisions across `3`, `8`, `25`, and `60+` paper corpora):

1. **🎨 5-Zone Panoramic Corpus Synthesis Mural (`.excalidraw.md`, `.svg`, and pure-JS PDF 1.4 `.pdf`):**
   - **Zone 1:** Corpus Header, Scope Telemetry, Active Track Banner & 9-Slot Distribution Bar
   - **Zone 2:** Masonry Louvain Cluster Neighborhoods with Paper Cards, Broker/Maverick badges & verbatim quotes
   - **Zone 3:** Cross-Cluster Swanson A-B-C Structural-Hole Bridges & Dialectical Tension Lanes
   - **Zone 4:** Chronological Gap-to-Finding Resolution River (`Resolved` · `Partial` · `Persistent Open Frontiers`)
   - **Zone 5:** Objective Lens Saturation & Deterministic Reviewer #2 Scorecard Footer
   - Available in **Dark**, **Light**, **Match Obsidian**, plus all **4 Atelier Collector Themes** (`cyanotype`, `parchment`, `bauhaus`, `synthwave`). Excalidraw exports embed `tpt_generated_hash` so hand-edited murals are never overwritten (saving a timestamped sibling canvas instead).
2. **🗂️ Living Obsidian `.base` (3 Views) + UTF-8 BOM `.csv` Evidence Matrix:** Ready for Obsidian Bases (*All Corpus Sources*, *Open Knowledge Gaps & Mavericks*, *Methodological Breakdown*) and Excel/R/Python.
3. **📝 Markdown Convergence & Contradiction Synthesis Report (`.md`):** Full ledger with true-color `<span style="color: #HEX;">●</span>` dots and clickable PDF/Note links.
4. **🌐 Standalone Self-Contained Interactive Advisor Brief (`.html`):** Zero external CDNs, inline SVG graph, Dark/Light toggle, `@media print` academic stylesheet, client-side Track/Cluster/Slot/Search filters, and `https://doi.org/...` + `zotero://` links for sharing with dissertation committees or co-authors.

---

## Universal 5-Channel Epistemic Harvester (`tct-atom-v1`)

Click **`📂 Scope`** in `ConstellationView` to harvest from any source without duplicating files:
- **Current Folder / Pick Vault Folder / Multi-Select Notes / Whole Vault:** Parses `[!tnt-1..9]` callouts (keeping LLM `**Takeaways**` separate from verbatim atoms), `<mark>`, colored `<span>`/`<u>`, Cross-Code layered spans, and tag-depth-balanced ZotFlow `data-annotation` spans.
- **From Batch Triage Report (`_Triage_Reports/`):** Resolves every linked paper in a `Taxonomy Triage` run report and reloads its embedded `tpt-methodology-pack-v1` Research Objectives automatically.
- **ZotFlow IndexedDB (`zotflow-dev`) & Zotero 7 Local API (`http://localhost:23119`):** Uses streaming `openCursor()` (never `.getAll()`) and supports both Personal and Group Library `zotero://open-pdf/groups/<id>/...` URIs.

---

## 3-Minute Worked Walkthrough (Zero-Config Starter Demo)

Open Taxonomy Constellation from the left ribbon (`sparkles` icon) or run **`Taxonomy Constellation: Launch 60-Second Interactive Demo Constellation`**:

1. **Minute 0–1 (Instant Offline Graph):** Within ~35 ms, the bundled 8-paper CC-BY 4.0 *Human-AI Trust & Decision-Making* corpus renders in memory (zero files written). Notice multi-ring true-color arcs on each node, `★` Broker stars, and `Okafor (2026)` circled by a dashed purple **Maverick** orbit (the lone qualitative ethnography in a largely experimental corpus).
2. **Minute 1–2 (Track A Contradiction & Slot 6 Parity):** Click the crimson-orange dashed edge between `Singh & Wu (2021)` and `Kozak & Fel (2024)` to inspect their opposing `Slot 4` quotes and `Slot 6` methodological contrast side-by-side.
3. **Minute 2–3 (Track B `🔭 Epoché` + `Hold Shift` UV Blacklight + Atelier Mural Export):** Switch to **`🔭 Epoché`**, hold **`Shift`** to illuminate the `Lacroux (2022) -> Chen & Patel (2025)` Gap Closure and the `Chen & Patel <-> Morales` **Swanson A-B-C Bridge**, press **`Alt+Shift+E`** to unlock Atelier themes, and click **`📤 Export`** to render a *1890s Blueprint Cyanotype* or *Illuminated Manuscript Parchment* Panoramic Mural.

---

## Network & Privacy Disclosure

Taxonomy Constellation is **local-first** with **zero telemetry, zero analytics, and zero background cloud requests**.

| Feature / Action | Network Host | Trigger | Data Sent |
| :--- | :--- | :--- | :--- |
| Atom Harvesting (Vault `.md`, Visual Books, Triage Reports, ZotFlow IDB), Discipline Presets & Live Playground | **None (100% Offline)** | Local scope harvest / click | `0` bytes |
| Okapi BM25, Louvain, Brandes, Swanson A-B-C, Gap-to-Finding, Drift, Mavericks, Serendipity Dice, Deterministic Reviewer #2 | **None (100% Offline)** | Automatic on scope load | `0` bytes |
| All Exporters (`.excalidraw.md`, `.svg`, `.pdf`, `.md`, `.base`, `.csv`, `.html`) & WebAudio Chime | **None (100% Offline)** | User clicks Export | `0` bytes |
| Zotero Collection Scope Harvesting | `http://localhost:23119` (Local Loopback Only) | User picks *Zotero Collection* scope | Local Zotero 7 API read query |
| Optional AI Synthesis (Track A / Track B / Reviewer #2 AI) | User-configured BYOK endpoint (`generativelanguage.googleapis.com`, `api.anthropic.com`, OpenAI-compatible, or local `http://localhost:11434/v1` Ollama) | User explicitly clicks **✨ AI Synthesis** AND confirms the modal | Token-budgeted verified verbatim atoms (Track B strips all Research Objectives first) |
| Optional Zotero `dc:relation` Write-Back | `https://api.zotero.org` | User clicks **🔗 Zotero dc:relation** on a selected pair | Item keys & relation URIs for the two linked items |

---

## Installation

### Option A: Install via BRAT (1-Click Auto-Updates)
1. Install **[BRAT](https://obsidian.md/plugins?id=obsidian42-brat)** from Community Plugins.
2. Open **Settings → BRAT → Add Beta plugin** and enter:
   ```text
   Asstrole/obsidian-taxonomy-constellation
   ```
3. Enable **Taxonomy Constellation** under **Settings → Community plugins**.

### Option B: Manual Release Install
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/Asstrole/obsidian-taxonomy-constellation/releases/latest).
2. Place all three files into `<YourVault>/.obsidian/plugins/taxonomy-constellation/` and enable **Taxonomy Constellation** in Obsidian.

### Build From Source (Zero External Dependencies)
```bash
git clone https://github.com/Asstrole/obsidian-taxonomy-constellation.git
cd obsidian-taxonomy-constellation
npm run build
npm test
```

---

## Companion Researcher Suite

Taxonomy Constellation works 100% standalone and pairs seamlessly with:
- **Layer 0:** **[ZotLit + ZotFlow Bridge](https://github.com/Asstrole/obsidian-zotlit-zotflow-bridge)** (Zotero 7 split-pane reader & deep-link transport)
- **Layer 1:** **[Taxonomy Note-Taker for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-notetaker)** & **[for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-notetaker)** (`v1.10.0`, 9-color semantic coding & Summary Cards)
- **Layer 2:** **[Taxonomy Triage for Obsidian](https://github.com/Asstrole/obsidian-taxonomy-triage)** & **[for Zotero 7](https://github.com/Asstrole/zotero-taxonomy-triage)** (verbatim-verified AI PDF & Markdown coding, 5 Discipline Packs, 4 Topologies & 4 Atelier Themes)

## License

MIT License. See [LICENSE](LICENSE).
