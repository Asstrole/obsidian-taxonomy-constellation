# Taxonomy Constellation for Obsidian

**Layer 3 of the Asstrole Researcher Suite** — a local-first, verbatim-grounded **cross-corpus epistemic synthesis and blind-spot discovery engine** for Obsidian (`Desktop + Mobile`, `isDesktopOnly: false`), powered by a byte-portable pure-JavaScript core (`src/core/constellation-core.js`) engineered for direct reuse in Zotero 7+.

![Taxonomy Constellation Interactive Canvas & Dual-Quote Provenance Drawer](docs/constellation-preview.svg)

---

## Why Taxonomy Constellation?

Standard similarity and embedding plugins treat a paper's **Findings**, **Methods**, **Knowledge Gaps**, **Ethical Critiques**, and **Background Literature Review** as a flat bag of words. Two papers arguing opposite empirical conclusions get ranked "94% similar" while hiding the contradiction—and exact PDF page provenance vanishes.

Because the Researcher Suite already codes passages across a **9-slot semantic taxonomy** (<span style="color: #FFD400;">●</span> Directives · <span style="color: #F19837;">●</span> Ethics/Conflict · <span style="color: #FF6666;">●</span> Imperatives · <span style="color: #5FB236;">●</span> Findings · <span style="color: #2EA8E5;">●</span> Frameworks · <span style="color: #9956BE;">●</span> Methods · <span style="color: #E56EEE;">●</span> Knowledge Gaps · <span style="color: #7E8386;">●</span> Archival Context · <span style="color: #FFFFFF;">●</span> Standout Emphasis), **Taxonomy Constellation** computes relationships that flat vector embeddings cannot see—starting **100% offline with zero API cost**.

![Epistemic Taxonomy Graphs vs. Flat Cosine Embeddings & Dual-Track Workflow](docs/dual-track-workflow.svg)

---

## Core Capabilities

### 1. Universal Epistemic Atom Harvester (`tct-atom-v1`)
Harvests, resolves, and deduplicates verbatim-locked passages across 5 ingestion channels without duplicating notes:
- **Obsidian `[!tnt-1..9]` & `[!tnt-objective]` Callouts** (strictly separating LLM `**Takeaways**` from primary verbatim quotes)
- **Inline Zing & Manual Coded Spans** (`<mark class="hl-...">`, `<span style="color|background-color">`, `<u style="text-decoration-color">`, Zotero `data-annotation`, with dark-mode paste noise immunity and Cross-Code layered highlight+underline fusion)
- **Batch `_Triage_Reports/` & `.excalidraw.md` Visual Books** (reloading embedded `tpt-methodology-pack-v1` packs; Visual Book quote recovery activates only as a 0-atom fallback)
- **ZotFlow IndexedDB (`zotflow-dev`)** via **streaming `openCursor()`** (never loading 18k+ library records via `.getAll()`, never creating a ghost DB)
- **Zotero 7 Local API (`http://localhost:23119`)** with Personal & Group Library URI resolution

Every deduplicated atom enforces **Human-over-AI precedence** (`isAiFirstPass = false` whenever a human verified or manually coded the passage) and preserves unbroken **dual back-links** (`zotero://open-pdf/...&annotation=` + `[[Note#^block]]`).

### 2. 100% Offline Pure-JS Graph Discovery Engine (`0` API Cost)
Runs deterministically in `< 60 ms` on Desktop and Mobile with zero external requests:
- **Epistemically Weighted Okapi BM25:** Clause-level lemmatization, academic stopword filtering, Church–Hanks PMI hapax-guarded 1..3-gram extraction, and automatic Slot 8 archival exclusion.
- **Deterministic Louvain Community Detection + Exact Brandes Betweenness Centrality:** Zero randomness (permutation-invariant), Traag BFS connectedness split, and top-decile **★ Broker** identification.
- **Swanson A–B–C Structural Hole & Latent Bridge Detector:** Discovers uncited cross-cluster bridges (`Construct A ↔ [Pivot B] ↔ Construct C`) where zero papers in your corpus link `A` and `C`.
- **Gap-to-Finding Matchmaker (`Slot 7 → Slot 4`):** Classifies every coded Knowledge Gap as **Resolved**, **Partially Resolved**, or **Persistent Open Frontier** (ranked by author-disjoint effective source count $N_{\text{eff}}$).
- **Chronological Paradigm Drift & Maverick Outlier Detection:** Tracks epoch centroid velocity, polarity flips over time, and flags heterodox **Maverick** papers using cosine distance + 9-slot Jensen-Shannon Divergence + methodological rarity.

### 3. Five Built-In Peer-Reviewer Methodological Guards
1. **Epistemic Weight & Paradigm Parity:** Flags quantitative sample-scale asymmetry (`N=14` pilot vs. `N=42,000` meta-analysis) while explicitly **protecting qualitative designs** from positivist sample-$N$ discounting (`🧭 Cross-Paradigm Complementarity`).
2. **Temporal Coherence DAG:** Prevents an earlier finding (e.g., 2019) from "resolving" a newer knowledge gap (e.g., 2024) and flags `Δ ≥ 5 yrs` cross-epoch clashes.
3. **Cross-Discipline Jingle–Jangle Guard:** Downweights polysemous single-word pivots across unrelated semantic contexts (`⚠️ Term Polysemy Check`) while auto-resolving parenthetical Slot 5 synonyms.
4. **Preprint/Journal Lineage Collapsing & Single-Lab $N_{\text{eff}}$:** Collapses preprint + published versions into 1 `canonicalWorkId` vote and distinguishes true independent convergence from single-lab co-author replication.
5. **Prior-Work Foil Exclusion & Intra-Paper Caveat Binding:** Excludes literature-review foils (`"While prior authors claimed..."`) from representing an author's own empirical position, and binds same-paper Slot 2/7 caveats onto Slot 4 findings so cherry-picking is visible at a glance.

### 4. Interactive Frosted-Glass `ConstellationView` & Signature Discovery Tools
- **Multi-Ring Taxonomy Paper Nodes:** Outer true-color arc segments visibly encode each paper's exact 9-slot profile.
- **🌌 UV Blacklight (`Hold Shift` or Toggle):** Fades ordinary direct citations to 5% opacity so ONLY uncited invisible lines (Swanson A–B–C gold arcs, Gap→Finding closures, uncited clashes) glow.
- **🔎 Dual-Quote Provenance Drawer:** Click any edge or node to inspect both verbatim quotes side-by-side with 1-click PDF highlight jump, Note jump, expandable `Slot 6` Methods comparison, `📌 Insert Dialectical Pair Callout`, `⚓ Persist ^block Anchors`, and `🔗 Zotero dc:relation` linking.
- **🎲 Serendipity Dice:** Picks 2 unlinked papers from opposite clusters, animates an electric-violet collision arc, generates a role-specific *Forced Collision* research prompt, and offers 1-click **`🎯 Save as Research Objective`** (syncing directly into `_Research_Objectives/` and `Taxonomy PDF Triage`).
- **🦉 Reviewer #2 Stress-Test Mode:** Instant 0-token 6-metric Devil's Advocate audit (*Methodological Monoculture HHI, Confirmation Bias/Critique Starvation, Theoretical Name-Dropping, Temporal Myopia, Silo Insularity, Unanswered Slot 7 Graveyard*) plus optional hostile referee AI Q&A. *(Easter Egg: triple-click the `✅ Healthy` badge!)*

### 5. Optional Dual-Track LLM Synthesis (Auto-Inherits `Taxonomy PDF Triage` Credentials)
If you use **Taxonomy PDF Triage**, Constellation automatically inherits your configured provider, models, Local Ollama URL (`http://localhost:11434/v1`), `app.secretStorage` API keys, custom 9-color palette, and active Research Objectives—zero double entry:
- **Track A (`🎯 Objective-Guided`):** Cross-Corpus Evidence Matrix, Convergence vs. Contradiction Ledger (citing `Slot 6` Methods), Deterministic Lens Saturation Scorecard, and Thematic Literature-Review Scaffolds (`≥ 2` distinct works per section).
- **Track B (`🔭 Epoché / Blind-Spot`):** Hard code firewall (`buildTrackBEpochePrompt` throws a `TypeError` if any Research Objectives are passed!), strips all `[!tnt-objective]` links, and unconditionally drops any returned insight with fewer than **2 surviving verbatim `atomId`s across distinct canonical works**.

### 6. Cross-Corpus Visual & Document Exporters

![5-Zone Zero-Overlap Panoramic Corpus Synthesis Mural](docs/mural-preview.svg)

- **5-Zone Panoramic Corpus Synthesis Mural** in `.excalidraw.md` (with `tpt_generated_hash` manual-edit protection so hand-edited canvases are never overwritten), pure-vector `.svg`, and pure-JS `.pdf` (1.4 with embedded `/URI` clickable hotspots).
- **Living Obsidian `.base` (3 pre-built views) + UTF-8 BOM `.csv` Evidence Matrix** across all sources and active Objective lenses.
- **Markdown Convergence & Contradiction Synthesis Report** using true-color `<span style="color: #HEX;">●</span>` dots throughout.
- **Standalone Self-Contained Interactive `.html` Advisor Brief** (`0` external CDNs, Dark/Light toggle, `@media print` academic stylesheet, inline SVG graph, client-side Track/Cluster/Slot/Search filters, and `https://doi.org/...` + `zotero://` links).

---

## 3-Minute Worked Walkthrough (CC-BY 4.0 *Human-AI Trust* Starter Pack)

No setup or API key required—click **`?` → `Launch 60-Second Interactive Demo`** (or run command `Taxonomy Constellation: Launch 60-Second Interactive Demo Constellation`) to load the bundled 8-paper CC-BY *Human-AI Trust & Decision-Making* corpus purely in memory (zero files written):

1. **Minute 0–1 (Zero-Config Offline Discovery):** Within ~35 ms, 8 multi-ring paper nodes organize into 3 Louvain communities. You immediately see `Li et al. (2024)` dominated by <span style="color: #2EA8E5;">●</span> **Blue (Frameworks)**, `Kozak & Fel (2024)` dominated by <span style="color: #5FB236;">●</span> **Green (Findings)** + <span style="color: #9956BE;">●</span> **Violet (Methods)**, and `Okafor (2026)` circled by a dashed purple **Maverick** orbit (the lone qualitative field ethnography in a largely experimental corpus).
2. **Minute 1–2 (Track A `🎯 Objective-Guided` Contradiction & Saturation):** Inspect the **Objective Lens Saturation** panel to see thin vs. empirical coverage across *Verifiable Provenance & Integrity* and *Organizational Governance*. Click the orange dashed edge between `Singh & Wu (2021)` (`+11.4%` accuracy with explanations) and `Kozak & Fel (2024)` (`+29%` erroneous deference) to open their verbatim quotes side-by-side alongside their <span style="color: #9956BE;">●</span> **Slot 6 Methods** contrast.
3. **Minute 2–3 (Track B `🔭 Epoché` + `Hold Shift` UV Blacklight + Export):** Switch to **`🔭 Epoché`** and hold **`Shift`**. Routine citations vanish while uncited invisible lines glow:
   - <span style="color: #E56EEE;">●</span> → <span style="color: #5FB236;">●</span> **Gap-to-Finding Closure:** `Lacroux & Martin-Lacroux (2022, p. 16, Slot 7)` called for testing source-level audit trails → `Chen & Patel (2025, p. 9, Slot 4)` slashed automation bias from `38%` to `14%`.
   - <span style="color: #FFD400;">●</span> **Swanson A–B–C Bridge:** Connects `Chen & Patel (2025)` (*post-AI verbatim provenance*) and `Morales et al. (2025)` (*4-second pre-AI cognitive forcing*) through shared `calibration friction` with zero direct citations.
   - Click **`📤 Export`** to save a 5-Zone Panoramic Mural (`.excalidraw.md` / `.svg` / `.pdf`), `.base` + `.csv` Matrix, or Standalone `.html` Advisor Brief in one click.

---

## Network & Privacy Disclosure

Taxonomy Constellation is **local-first** and contains **zero telemetry, zero analytics, and zero background cloud syncing**.

| Feature / Action | Network Host | Trigger | Data Sent |
| :--- | :--- | :--- | :--- |
| Atom Harvesting (Vault `.md`, Visual Books, Triage Reports, ZotFlow IDB) | **None (100% Offline)** | Local scope harvest | `0` bytes |
| TF-IDF/BM25, Louvain, Brandes, Swanson A–B–C, Gap→Finding, Drift, Mavericks, Serendipity Dice, Deterministic Reviewer #2 | **None (100% Offline)** | Automatic on scope load | `0` bytes |
| All Exporters (`.excalidraw.md`, `.svg`, `.pdf`, `.md`, `.base`, `.csv`, `.html`) | **None (100% Offline)** | User clicks Export | `0` bytes |
| Zotero Collection Scope Harvesting | `http://localhost:23119` (Local Loopback Only) | User picks *Zotero Collection* scope | Local Zotero 7 API read query |
| Optional AI Synthesis (Track A / Track B / Reviewer #2 AI) | User-configured BYOK endpoint (`generativelanguage.googleapis.com`, `api.anthropic.com`, OpenAI-compatible, or local `http://localhost:11434/v1` Ollama) | User explicitly clicks **✨ AI Synthesis** AND confirms the modal | Token-budgeted verified verbatim atoms (Track B strips all Research Objectives first) |
| Optional Zotero `dc:relation` Write-Back | `https://api.zotero.org` | User clicks **🔗 Zotero dc:relation** on a selected pair | Item keys & relation URIs for the two linked items |

---

## Installation

### Manual / BRAT Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest [GitHub Release](https://github.com/Asstrole/obsidian-taxonomy-constellation/releases).
2. Place all three files into `<YourVault>/.obsidian/plugins/taxonomy-constellation/`.
3. Reload Obsidian and enable **Taxonomy Constellation** in **Settings → Community Plugins**.

### Build From Source (Zero External Dependencies)
```bash
git clone https://github.com/Asstrole/obsidian-taxonomy-constellation.git
cd obsidian-taxonomy-constellation
npm run build
npm test
```

---

## Companion Researcher Suite

Taxonomy Constellation integrates seamlessly (and works 100% standalone) alongside:
- **Layer 0:** `obsidian-zotlit-zotflow-bridge` — Zotero 7 reader parity & transport bridge
- **Layer 1:** `obsidian-taxonomy-notetaker` & `zotero-taxonomy-notetaker` — 9-color semantic coding & true-color dots
- **Layer 2:** `obsidian-taxonomy-triage` & `zotero-taxonomy-triage` — verbatim-verified AI first-pass PDF/Markdown coding & Visual Books
- **Verification:** `obsidian-citation-provenance` — manuscript quote & retraction preflight auditor

---

## License

MIT License — see [LICENSE](LICENSE).
