"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("../src/core/constellation-core.js");

// ── 1. True-Color Dot Standard & Zero U+1F338 Flower Vestiges ───────────────

test("DEFAULT_SLOTS uses crisp true-color dot ● and zero U+1F338 flower glyphs", () => {
  assert.equal(Core.DEFAULT_SLOTS.length, 9);
  for (const s of Core.DEFAULT_SLOTS) {
    assert.equal(s.dot, "●");
    assert.equal(s.emoji, "●");
    assert.ok(/^#[0-9A-F]{6}$/.test(s.hex));
    assert.equal(s.dot.includes("\u{1F338}"), false);
  }
  const magentaHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[6]);
  assert.equal(magentaHtml, '<span style="color: #E56EEE;">●</span>');
  const whiteHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[8]);
  assert.ok(whiteHtml.includes("tct-dot-white") && whiteHtml.includes("-webkit-text-stroke"));
  const whiteZotHtml = Core.renderSlotDotHtml(Core.DEFAULT_SLOTS[8], { proseMirror: true });
  assert.ok(whiteZotHtml.includes("background-color"));
  // Legacy glyph normalizer strips U+1F338 cleanly via escape without storing literal flower
  assert.equal(Core.stripLegacySlotGlyphs("\u{1F338} Knowledge Gaps"), "Knowledge Gaps");
});

// ── 2. Universal Harvester & 2-Tier Deduplication (Human Trumps AI + Dual Back-Links) ─

test("Multi-channel identical quote collapses to 1 atom, human trumps AI, and preserves dual back-links", () => {
  const quoteText = "Participants receiving fluent rationales accepted erroneous AI outputs 29% more frequently than the no-rationale control.";
  const hyphenatedPdfQuote = "Participants receiving fluent rationales accepted erro-\nneous AI outputs 29% more frequently than the no-rationale control.";

  const mdNote = {
    path: "_Literature_Notes/@kozak2024explanations.md",
    content: [
      "---",
      'title: "Explanations and Over-Reliance in Human-AI Decision-Making"',
      'citekey: "kozak2024explanations"',
      'doi: "10.1145/3613904.3642001"',
      'authors: ["Kozak, M.", "Fel, T."]',
      "year: 2024",
      'zotero_key: "ABCD1234"',
      "---",
      "",
      "| Slot | Color | Hex | Meaning |",
      "| 7 | Bright Magenta | #E56EEE | Knowledge Gaps |",
      "",
      "<details><summary>tnt-palette-v1</summary>",
      '<span style="color:#E56EEE;">Palette sample should be ignored completely</span>',
      "</details>",
      "",
      `Manual highlight: <mark class="hl-green">Participants receiving fluent rationales accepted erroneous AI outputs 29% more frequently than the no-rationale control.</mark> ^manual-anchor`,
      "",
      "<!-- TNT_AI_SUMMARY_START -->",
      "> [!tnt-4] Green — Results & Findings",
      "> **Takeaways**",
      "> - Fluent rationales increase erroneous acceptance by 29% over control (p. 11).",
      "> **Verified passages**",
      `> - "${quoteText}" — [p. 11](zotero://open-pdf/library/items/PDF98765?page=11&annotation=ANN54321)`,
      ">   - *[AI] Quantifies automation bias amplification.*",
      ">   - *Note:* Direct clash with Singh & Wu (2021).",
      "<!-- TNT_AI_SUMMARY_END -->",
    ].join("\n"),
  };

  const zotflowRecords = {
    libraries: [{ libraryID: 1, libraryType: "user" }],
    items: [
      {
        key: "ABCD1234",
        libraryID: 1,
        itemType: "conferencePaper",
        title: "Explanations and Over-Reliance in Human-AI Decision-Making",
        DOI: "10.1145/3613904.3642001",
        date: "2024",
        extra: "Citation Key: kozak2024explanations",
        creators: [{ firstName: "M.", lastName: "Kozak" }, { firstName: "T.", lastName: "Fel" }],
      },
      { key: "PDF98765", libraryID: 1, itemType: "attachment", parentItem: "ABCD1234" },
      {
        key: "ANN54321",
        libraryID: 1,
        itemType: "annotation",
        parentItem: "PDF98765",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationText: hyphenatedPdfQuote,
        annotationPageLabel: "11",
        annotationPosition: JSON.stringify({ pageIndex: 10, rects: [[72, 412, 295, 436]] }),
        tags: [{ tag: "#ai-first-pass" }],
      },
      {
        key: "SUM45678",
        libraryID: 1,
        itemType: "note",
        parentItem: "ABCD1234",
        note: '<div data-schema-version="9"><h1>AI Taxonomy Summary</h1><ul><li><p><strong>Takeaway:</strong> Paraphrased Zotero takeaway must stay out of atoms.</p></li></ul></div>',
      },
    ],
  };

  const corpus = Core.harvestCorpus({ markdownNotes: [mdNote], zotflowRecords }, { vaultName: "PhD" });
  assert.equal(corpus.sources.length, 1, "All channels resolve into 1 canonical source");
  assert.equal(corpus.atoms.length, 1, "PDF highlight + Obsidian callout + manual mark collapse into 1 atom");

  const atom = corpus.atoms[0];
  assert.equal(atom.isAiFirstPass, false, "Human manual highlight overrides AI-first-pass");
  assert.equal(atom.origin, "human-verified");
  assert.ok(atom.backlinks.zoteroPdfUri.includes("zotero://open-pdf/library/items/PDF98765?page=11&annotation=ANN54321"));
  assert.ok(atom.backlinks.zotflowUri.includes("obsidian://zotflow?type=open-annotation"));
  assert.ok(atom.backlinks.obsidianWiki.includes("#^manual-anchor"), "Existing ^blockId preserved");
  assert.equal(atom.locator.blockIdPersisted, true);
  assert.ok(atom.userComment.includes("Direct clash"));
  assert.equal(corpus.sources[0].takeaways.length, 2, "Both Obsidian and Zotero takeaways captured separately from atoms");
});

test("Codebook tables, palette details, dark-mode paste noise, and Takeaways produce 0 quote atoms", () => {
  const note = {
    path: "Codebook_And_Noise.md",
    content: [
      "---",
      'title: "Codebook Test"',
      "year: 2025",
      "---",
      "| Slot | Shortcut | Swatch | Role |",
      "| 1 | Alt+1 | <span style=\"color:#FFD400\">●</span> | Directives |",
      "",
      '<span style="color: #E56EEE;">●</span>',
      '<span style="background-color: rgb(255, 255, 255); color: rgb(18, 18, 18);">Dark mode opaque paste noise should be ignored cleanly.</span>',
      "",
      "> [!tnt-4] Green — Findings",
      "> **Takeaways**",
      "> - This is strictly an LLM-paraphrased takeaway and must never become a verbatim atom.",
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [note] });
  assert.equal(corpus.atoms.length, 0);
  assert.equal(corpus.sources[0].takeaways.length, 1);
});

test("Layered Highlight + Cross-Code Underline fuses into 1 dual-role anchor atom + lazy ^block hydration works", () => {
  const raw = [
    "---",
    'title: "Cross-Code Test"',
    'citekey: "cross2025"',
    "year: 2025",
    "---",
    'Body: <mark class="hl-green">Empirical audit trials cut error deference dramatically <u style="text-decoration-color: #2EA8E5">via inspectable provenance anchors</u> in practice.</mark>',
  ].join("\n");
  const corpus = Core.harvestCorpus({ markdownNotes: [{ path: "Notes/cross.md", content: raw }] });
  assert.equal(corpus.atoms.length, 1);
  const a = corpus.atoms[0];
  assert.equal(a.slotNum, "4");
  assert.equal(a.secondarySlotNum, "5");
  assert.equal(a.emphasis, "anchor");
  assert.equal(a.anchorSubphrase, "via inspectable provenance anchors");
  assert.equal(a.locator.blockIdPersisted, false);

  const hydrated = Core.hydrateNoteBlockAnchors(raw, corpus.atoms);
  assert.equal(hydrated.modified, true);
  assert.equal(hydrated.hydratedCount, 1);
  assert.ok(hydrated.text.includes(`^${a.locator.blockId}`));
  assert.equal(a.locator.blockIdPersisted, true);
  assert.ok(a.backlinks.obsidianWiki.includes(`#^${a.locator.blockId}`));
});

test("Zotero Group Library records emit groups/<groupID> URIs and Zotero Local API base uses localhost:23119", () => {
  assert.equal(Core.ZOTERO_LOCAL_API_BASE, "http://localhost:23119");
  assert.equal(Core.ZOTERO_LOCAL_API_BASE.includes("127.0.0.1"), false);
  const res = Core.harvestZoteroApiRecords([
    {
      key: "GRPITEM1",
      library: { type: "group", id: 551234 },
      data: { itemType: "journalArticle", title: "Group Shared Study", date: "2024", extra: "Citation Key: grp2024" },
    },
    { key: "GRPPDF01", library: { type: "group", id: 551234 }, data: { itemType: "attachment", parentItem: "GRPITEM1" } },
    {
      key: "GRPANN01",
      library: { type: "group", id: 551234 },
      data: {
        itemType: "annotation",
        parentItem: "GRPPDF01",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationText: "Group library findings remain linked with group URI prefixes.",
        annotationPageLabel: "4",
        annotationPosition: { pageIndex: 3, rects: [] },
      },
    },
  ]);
  assert.equal(res.length, 1);
  assert.equal(res[0].atoms.length, 1);
  assert.ok(res[0].atoms[0].backlinks.zoteroPdfUri.startsWith("zotero://open-pdf/groups/551234/items/GRPPDF01?page=4&annotation=GRPANN01"));
});

test("Visual Book fallback atoms activate ONLY when a source has 0 primary atoms", () => {
  const vbOnly = {
    path: "Visual Summaries/VS - Orphan Paper.excalidraw.md",
    content: [
      "---",
      "tpt_visual_book: true",
      'citekey: "orphan2024"',
      'title: "Orphan Visual Paper"',
      "---",
      "# Excalidraw Data",
      "## Text Elements",
      '"Fallback visual quote extracted when no primary atoms exist anywhere." ^vb1',
      "## Element Links",
      "vb1: zotero://open-pdf/library/items/PDFORPH1?page=3",
    ].join("\n"),
  };
  const emptyPrimary = {
    path: "_Literature_Notes/@orphan2024.md",
    content: "---\ntitle: \"Orphan Visual Paper\"\ncitekey: \"orphan2024\"\nyear: 2024\n---\nNo coded highlights yet.",
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [emptyPrimary, vbOnly] });
  assert.equal(corpus.sources.length, 1);
  assert.equal(corpus.sources[0].obsidian.visualBookPaths.length, 1);
  assert.equal(corpus.atoms.length, 1);
  assert.ok(corpus.atoms[0].originsMerged.includes("visual-book-fallback"));
});

// ── 3. Offline Graph Determinism (10 Permutations Byte-Identical) ───────────

test("analyzeCorpusOffline produces byte-identical output across 10 permuted source orders", () => {
  const demo = Core.buildStarterDemoCorpus();
  const baseJson = JSON.stringify(demo.offlineGraph);
  assert.equal(demo.corpus.sources.length, 8);
  assert.ok(demo.corpus.atoms.length >= 25);

  for (let p = 1; p <= 10; p++) {
    const permutedSources = demo.corpus.sources.slice().sort((a, b) => {
      const ha = Core.fnv1a32(`${p}:${a.sourceId}`);
      const hb = Core.fnv1a32(`${p}:${b.sourceId}`);
      return ha.localeCompare(hb);
    });
    const permutedAtoms = demo.corpus.atoms.slice().sort((a, b) => {
      const ha = Core.fnv1a32(`${p}:${a.atomId}`);
      const hb = Core.fnv1a32(`${p}:${b.atomId}`);
      return ha.localeCompare(hb);
    });
    const permutedCorpus = Object.assign({}, demo.corpus, { sources: permutedSources, atoms: permutedAtoms });
    const out = Core.analyzeCorpusOffline(permutedCorpus);
    assert.equal(JSON.stringify(out), baseJson, `Permutation ${p} drifted from deterministic baseline`);
  }
});

// ── 4. Offline Discovery Detectors: Louvain, Brandes, Swanson A-B-C, Gap->Finding, Drift, Maverick ─

test("Starter Demo Corpus detects communities, Gap->Finding resolution, Empirical Contradiction, Swanson Bridge, and Maverick Outlier", () => {
  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();
  assert.ok(offlineGraph.communities.length >= 2, "Detects >= 2 Louvain communities");
  assert.ok(Object.keys(offlineGraph.paperBetweenness).length === 8);

  // Gap -> Finding: Lacroux (2022) Slot 7 -> Chen & Patel (2025) Slot 4
  const lacrouxSrc = corpus.sources.find((s) => s.citekey === "lacroux2022recruiting");
  const chenSrc = corpus.sources.find((s) => s.citekey === "chen2025provenance");
  const lacMatch = offlineGraph.gapMatches.find((g) => g.gapSourceId === lacrouxSrc.sourceId);
  assert.ok(lacMatch, "Lacroux gap evaluated");
  assert.notEqual(lacMatch.status, "persistent-open-frontier", "Lacroux gap matched by Chen & Patel (2025)");
  assert.equal(lacMatch.findingSourceId, chenSrc.sourceId);

  // Contradiction: Singh & Wu (2021) vs Kozak & Fel (2024)
  const singhSrc = corpus.sources.find((s) => s.citekey === "singh2021explainability");
  const kozakSrc = corpus.sources.find((s) => s.citekey === "kozak2024explanations");
  const clash = offlineGraph.frictionCandidates.find(
    (f) =>
      f.kind === "slot4-vs-slot4" &&
      ((f.sourceA === singhSrc.sourceId && f.sourceB === kozakSrc.sourceId) ||
        (f.sourceA === kozakSrc.sourceId && f.sourceB === singhSrc.sourceId))
  );
  assert.ok(clash, "Offline friction detector catches Singh (2021) vs Kozak (2024) opposite-polarity Slot 4 clash");

  // Maverick: Okafor (2026) qualitative ethnography outlier
  const okaforSrc = corpus.sources.find((s) => s.citekey === "okafor2026ethnography");
  assert.ok(
    offlineGraph.mavericks.some((m) => m.sourceId === okaforSrc.sourceId),
    "Okafor (2026) qualitative ethnography flagged as Maverick outlier"
  );

  // Chronological drift computed cleanly across 8 dated papers
  assert.equal(offlineGraph.drift.insufficientDatedSources, false);
  assert.ok(offlineGraph.drift.epochs.length >= 2);
});

test("Swanson A-B-C bridge detector finds cross-cluster uncited triad and enforces strict A-C novelty", () => {
  const makeNote = (ck, yr, title, q1, q2) => ({
    path: `Swanson/${ck}.md`,
    content: [
      "---",
      `title: "${title}"`,
      `citekey: "${ck}"`,
      `authors: ["Author${ck}, A."]`,
      `year: ${yr}`,
      "---",
      "> [!tnt-4] Green — Findings",
      `> - "${q1}" — [p. 4](zotero://open-pdf/library/items/PDF_${ck}?page=4)`,
      `> - "${q2}" — [p. 8](zotero://open-pdf/library/items/PDF_${ck}?page=8)`,
    ].join("\n"),
  });

  // Cluster 1: magnesium deficiency <-> vascular spasm (cited within cluster)
  // Cluster 2: vascular spasm <-> migraine aura (cited within cluster)
  // Zero papers mention BOTH magnesium deficiency AND migraine aura!
  const notes = [
    makeNote(
      "c1a",
      2021,
      "Dietary Magnesium and Vascular Tone",
      "Magnesium supplementation stabilizes endothelial relaxation and prevents vascular spasm during acute stress.",
      "Magnesium deficiency correlates with elevated platelet reactivity and recurring vascular spasm episodes."
    ),
    makeNote(
      "c1b",
      2022,
      "Magnesium Transport Mechanisms",
      "Cellular magnesium transport governs endothelial relaxation and suppresses arterial vascular spasm in @c1a.",
      "Oral magnesium uptake restores endothelial relaxation across deficient metabolic cohorts."
    ),
    makeNote(
      "c2a",
      2023,
      "Cortical Migraine Aura Vasospasm",
      "Cerebral vascular spasm triggers cortical spreading depression and visual migraine aura onset.",
      "Acute migraine aura frequency intensifies whenever transient cerebral vascular spasm recurs."
    ),
    makeNote(
      "c2b",
      2024,
      "Neurovascular Migraine Pathophysiology",
      "Cortical spreading depression precedes visual migraine aura following focal vascular spasm in @c2a.",
      "Prophylactic reduction of cerebral vascular spasm alleviates visual migraine aura severity."
    ),
  ];

  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  const graph = Core.analyzeCorpusOffline(corpus);
  assert.ok(graph.communities.length >= 2, "Forms distinct Magnesium vs Migraine clusters");
  assert.ok(graph.swansonBridges.length >= 1, "Detects Swanson A-B-C bridge across uncited clusters");
  const top = graph.swansonBridges[0];
  assert.ok(top.pivotB.toLowerCase().includes("vascular") || top.pivotB.toLowerCase().includes("spasm"));
  assert.ok(top.atomIdA && top.atomIdC && top.atomIdA !== top.atomIdC);
});

// ── 5. All 5 Methodological Peer-Reviewer Guards (§6) ───────────────────────

test("Guard 1: Quant scale asymmetry flagged while qualitative cross-paradigm is protected from sample-N discounting", () => {
  const pilot = {
    sourceId: "src_pilot",
    methodProfile: Core.classifyMethodologicalProfile({ title: "Pilot Study" }, [
      { slotNum: "6", verbatimQuote: "Exploratory pilot randomized experiment with N=14 participants." },
    ]),
  };
  const meta = {
    sourceId: "src_meta",
    methodProfile: Core.classifyMethodologicalProfile({ title: "PRISMA Meta-Analysis" }, [
      { slotNum: "6", verbatimQuote: "PRISMA systematic review and meta-analysis pooling 60 studies (N=42,000 participants)." },
    ]),
  };
  const qual = {
    sourceId: "src_qual",
    methodProfile: Core.classifyMethodologicalProfile({ title: "Field Ethnography" }, [
      { slotNum: "6", verbatimQuote: "Twelve-month qualitative field ethnography with semi-structured interviews of 18 clinicians." },
    ]),
  };

  assert.equal(pilot.methodProfile.paradigm, "quantitative");
  assert.equal(meta.methodProfile.paradigm, "meta-synthesis");
  assert.equal(qual.methodProfile.paradigm, "qualitative");

  const quantParity = Core.evaluateMethodologicalParity(pilot, meta);
  assert.equal(quantParity.asymmetryFlag, "quant-scale-asymmetry");
  assert.ok(quantParity.badge.includes("Scale Asymmetry"));

  const crossParity = Core.evaluateMethodologicalParity(qual, meta);
  assert.equal(crossParity.asymmetryFlag, null, "Qualitative ethnography must NOT be discounted on sample N");
  assert.equal(crossParity.parityKind, "boundary-or-paradigm-complementarity");
});

test("Guard 2: Temporal DAG rejects earlier findings (2019) from resolving later knowledge gaps (2024)", () => {
  const oldFinding = {
    path: "Temporal/old2019.md",
    content: [
      "---",
      'title: "Early Audit Mechanism"',
      'citekey: "old2019"',
      "year: 2019",
      "---",
      "> [!tnt-4] Green — Findings",
      '> - "Verifiable cryptographic audit logs eliminated synthetic provenance spoofing in archival workflows." — [p. 5](zotero://open-pdf/library/items/OLD1?page=5)',
    ].join("\n"),
  };
  const newerGap = {
    path: "Temporal/new2024.md",
    content: [
      "---",
      'title: "Recent Provenance Challenge"',
      'citekey: "new2024"',
      "year: 2024",
      "---",
      "> [!tnt-7] Bright Magenta — Knowledge Gaps",
      '> - "Future work must test whether verifiable cryptographic audit logs eliminate synthetic provenance spoofing in archival workflows." — [p. 12](zotero://open-pdf/library/items/NEW1?page=12)',
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [oldFinding, newerGap] });
  const graph = Core.analyzeCorpusOffline(corpus);
  assert.equal(graph.gapMatches.length, 1);
  assert.equal(graph.gapMatches[0].status, "persistent-open-frontier", "2019 finding cannot resolve 2024 gap");
  assert.equal(graph.gapMatches[0].findingAtomId, null);

  // Cross-epoch caution on delta >= 5 years
  const tc = Core.enforceTemporalCoherenceGuard({ year: 2019 }, { year: 2024 }, graph.drift);
  assert.equal(tc.temporalCaution, "cross-epoch-shift");
});

test("Guard 3: Jingle polysemy downweights ambiguous pivot terms across unrelated semantic contexts", () => {
  const notes = [
    {
      path: "Jingle/econ1.md",
      content:
        "---\ntitle: \"Principal-Agent Shareholder Contracts\"\ncitekey: \"econ1\"\nyear: 2022\n---\n> [!tnt-5] Blue\n> - \"Economic agency describes contractual principal-agent shareholder incentives and corporate executive compensation governance.\" — [p. 3](zotero://open-pdf/library/items/E1?page=3)\n> [!tnt-4] Green\n> - \"Shareholder fiduciary dividends mitigate agency cost across publicly traded corporate boards.\" — [p. 9](zotero://open-pdf/library/items/E1?page=9)",
    },
    {
      path: "Jingle/phil1.md",
      content:
        "---\ntitle: \"Moral Autonomy and Phenomenological Choice\"\ncitekey: \"phil1\"\nyear: 2023\n---\n> [!tnt-5] Blue\n> - \"Phenomenological agency entails embodied subjective autonomy, existential intentionality, and ethical responsibility.\" — [p. 14](zotero://open-pdf/library/items/P1?page=14)\n> [!tnt-4] Green\n> - \"Embodied deliberative reflection preserves human moral agency during creative sculptural composition.\" — [p. 21](zotero://open-pdf/library/items/P1?page=21)",
    },
  ];
  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  const concepts = Core.extractEpistemicConcepts(corpus);
  const guard = Core.guardJingleJangleSemantics(corpus, concepts);
  const s1 = new Set([corpus.sources[0].sourceId]);
  const s2 = new Set([corpus.sources[1].sourceId]);
  const check = guard.evaluateJingleForPair("agency", s1, s2);
  assert.equal(check.isPolysemous, true);
  assert.equal(check.gamma, 0.45);
});

test("Guard 4: Preprint + Journal version collapse into 1 canonicalWorkId & single-lab N_eff downgrades echo chamber", () => {
  const preprint = {
    path: "Lineage/preprint2023.md",
    content: [
      "---",
      'title: "Calibrated Provenance Trails in Automated Clinical Triage"',
      'citekey: "smith2023preprint"',
      'doi: "10.48550/arXiv.2305.01234"',
      'authors: ["Smith, J.", "Patel, R."]',
      "year: 2023",
      'venue: "arXiv preprint"',
      "---",
      "> [!tnt-4] Green",
      '> - "Source-locked provenance cues cut diagnostic deference errors by 34% in clinical simulation." — [p. 6](zotero://open-pdf/library/items/PRE1?page=6)',
    ].join("\n"),
  };
  const journal = {
    path: "Lineage/journal2024.md",
    content: [
      "---",
      'title: "Calibrated Provenance Trails in Automated Clinical Triage"',
      'citekey: "smith2024journal"',
      'doi: "10.1038/s41746-024-00999-1"',
      'authors: ["Smith, J.", "Patel, R."]',
      "year: 2024",
      'venue: "npj Digital Medicine"',
      "---",
      "> [!tnt-4] Green",
      '> - "Source-locked provenance cues cut diagnostic deference errors by 34% in clinical simulation." — [p. 8](zotero://open-pdf/library/items/JRN1?page=8)',
      '> - "Longitudinal hospital audit replicated the error reduction across four clinics." — [p. 11](zotero://open-pdf/library/items/JRN1?page=11)',
    ].join("\n"),
  };

  const corpus = Core.harvestCorpus({ markdownNotes: [preprint, journal] });
  assert.equal(corpus.sources.length, 1, "Preprint and published journal collapse to 1 canonical source");
  assert.equal(corpus.sources[0].pubStage, "published");
  assert.equal(corpus.sources[0].mergedVariantIds.length, 1);

  // Single-lab N_eff counter
  const labSources = new Map([
    ["s1", { sourceId: "s1", authorSurnamesNorm: ["smith", "chen"] }],
    ["s2", { sourceId: "s2", authorSurnamesNorm: ["smith", "lee"] }],
    ["s3", { sourceId: "s3", authorSurnamesNorm: ["garcia", "chen"] }],
    ["s4", { sourceId: "s4", authorSurnamesNorm: ["okafor", "wu"] }],
  ]);
  // s1, s2, s3 share PI/coauthor chain (smith/chen), only s4 is independent -> N_eff = 2
  assert.equal(Core.countIndependentAuthorGroups(["s1", "s2", "s3", "s4"], labSources), 2);
});

test("Guard 5: Prior-literature foil claims excluded & Intra-Paper Slot 2/7 Caveats bound onto Slot 4 Findings", () => {
  const note = {
    path: "Guard5/caveat.md",
    content: [
      "---",
      'title: "Context-Bound Fluency Effects"',
      'citekey: "doe2025"',
      "year: 2025",
      "---",
      "> [!tnt-4] Green — Findings",
      '> - "While early scholars (Brown, 2018) claimed fluent explanations always boost trust, our controlled test reveals opposite dynamics." — [p. 2](zotero://open-pdf/library/items/D1?page=2)',
      '> - "Fluent natural-language explanations degraded clinician verification accuracy on ambiguous radiography tasks." — [p. 9](zotero://open-pdf/library/items/D1?page=9)',
      "> [!tnt-2] Orange — Doubt & Caveat",
      '> - "However, fluent natural-language explanations showed minimal degradation on unambiguous radiography tasks with senior specialists." — [p. 14](zotero://open-pdf/library/items/D1?page=14)',
    ].join("\n"),
  };
  const corpus = Core.harvestCorpus({ markdownNotes: [note] });
  const foilAtom = corpus.atoms.find((a) => a.verbatimQuote.startsWith("While early scholars"));
  const primaryFinding = corpus.atoms.find((a) => a.verbatimQuote.startsWith("Fluent natural-language explanations degraded"));
  const caveatAtom = corpus.atoms.find((a) => a.slotNum === "2");

  assert.equal(foilAtom.attributionClass, "prior-literature-claim");
  assert.equal(primaryFinding.attributionClass, "author-primary-claim");
  assert.ok(primaryFinding.qualifyingAtomIds.includes(caveatAtom.atomId), "Intra-paper Slot 2 caveat bound onto Slot 4 finding");
});

// ── 6. Dual-Track Epistemology: Track A Verifier & Track B Epoché Firewall ──

test("Track B Epoché firewall throws TypeError if Research Objectives are passed & drops any insight with < 2 cross-work atoms", () => {
  const { corpus, offlineGraph, activeProfiles } = Core.buildStarterDemoCorpus();

  // Hard TypeError firewall
  assert.throws(
    () => Core.buildTrackBEpochePrompt({ corpus, offlineGraph, activeProfiles }),
    /Epoché violation/
  );
  assert.throws(
    () => Core.buildTrackBEpochePrompt({ corpus, offlineGraph, researchProfiles: activeProfiles }),
    /Epoché violation/
  );

  // Strip objectives cleanly before Track B
  const stripped = Core.stripObjectivesForEpoche(corpus);
  for (const a of stripped.atoms) {
    assert.equal(a.objectiveTags.length, 0);
    assert.equal(a.objectiveLinks.length, 0);
  }
  const promptB = Core.buildTrackBEpochePrompt({ corpus: stripped, offlineGraph });
  assert.equal(promptB.user.includes("Trustworthy AI Triad"), false, "No objective names leak into Track B prompt");

  // Hard < 2 cross-work atomId drop gate
  const kozakAtoms = corpus.atoms.filter((a) => a.citekey === "kozak2024explanations");
  const kellerAtoms = corpus.atoms.filter((a) => a.citekey === "keller2023friction");
  const chenAtoms = corpus.atoms.filter((a) => a.citekey === "chen2025provenance");
  const moralesAtoms = corpus.atoms.filter((a) => a.citekey === "morales2025clinical");

  const kozakSlot4 = kozakAtoms.find((a) => a.slotNum === "4");
  const kellerSlot2 = kellerAtoms.find((a) => a.slotNum === "2");
  const mockTrackBResponse = {
    schema: "tct-track-b-v1",
    emergentBridgeHypotheses: [
      {
        id: "br_valid",
        title: "Dual-Stage Calibration Shield",
        constructA: "verbatim provenance",
        pivotMechanismB: "calibration friction",
        constructC: "pre-AI forcing",
        hypothesis: "Valid cross-cluster bridge.",
        clusterAAtomIds: [chenAtoms[0].atomId],
        clusterCAtomIds: [moralesAtoms[0].atomId],
      },
      {
        id: "br_hallucinated",
        title: "Hallucinated Bridge",
        constructA: "a",
        pivotMechanismB: "b",
        constructC: "c",
        hypothesis: "Fabricated atom IDs must drop.",
        clusterAAtomIds: ["atm_fake_1"],
        clusterCAtomIds: ["atm_fake_2"],
      },
      {
        id: "br_same_paper",
        title: "Same Paper Pseudo-Bridge",
        constructA: "a",
        pivotMechanismB: "b",
        constructC: "c",
        hypothesis: "2 atoms from the SAME paper must drop!",
        clusterAAtomIds: [kozakAtoms[0].atomId],
        clusterCAtomIds: [kozakAtoms[1].atomId],
      },
    ],
    dialecticalTensions: [
      {
        id: "dt_valid",
        title: "Seamlessness vs Fluent Rationales",
        thesisSideA: "Seamlessness collapses judgment.",
        sideAAtomIds: [kellerSlot2.atomId],
        antithesisSideB: "Fluent rationales increase erroneous deference.",
        sideBAtomIds: [kozakSlot4.atomId],
        emergentSynthesis: "Productive friction restores calibration.",
      },
      {
        id: "dt_single_atom",
        title: "Only 1 Atom",
        thesisSideA: "A",
        sideAAtomIds: [kellerAtoms[0].atomId],
        antithesisSideB: "B",
        sideBAtomIds: [],
        emergentSynthesis: "Must drop.",
      },
    ],
    gapFrontierVerdicts: [
      {
        id: "gf_drop_single",
        status: "persistent-open-frontier",
        summary: "Only 1 open atom fails >= 2 cross-work gate.",
        gapAtomIds: [kellerAtoms[2].atomId],
        findingAtomIds: [],
      },
    ],
    unclaimedTheses: [
      {
        id: "ut_valid",
        title: "Friction as Calibration Mechanism",
        claim: "Cross-paper emergent thesis.",
        groundingAtomIds: [kellerAtoms[0].atomId, chenAtoms[0].atomId],
      },
      {
        id: "ut_same_work",
        title: "Single Paper Thesis",
        claim: "Should drop.",
        groundingAtomIds: [kozakAtoms[0].atomId, kozakAtoms[1].atomId],
      },
    ],
  };

  const verifiedB = Core.verifyTrackBResponse(mockTrackBResponse, corpus, offlineGraph);
  assert.equal(verifiedB.emergentBridgeHypotheses.length, 1);
  assert.equal(verifiedB.emergentBridgeHypotheses[0].id, "br_valid");
  assert.equal(verifiedB.emergentBridgeHypotheses[0].isTrulyUncited, true);
  assert.equal(verifiedB.dialecticalTensions.length, 1);
  assert.equal(verifiedB.dialecticalTensions[0].verifiedDialecticKind, "slot2-vs-slot4");
  assert.equal(verifiedB.gapFrontierVerdicts.length, 0);
  assert.equal(verifiedB.unclaimedTheses.length, 1);
  assert.equal(verifiedB.diagnostics.droppedUngroundedCount, 5);
});

test("Track A verification enforces source-bound atomIds, N_eff single-lab warning, method diversity, and saturation scorecard", () => {
  const { corpus, offlineGraph, activeProfiles } = Core.buildStarterDemoCorpus();
  const promptA = Core.buildTrackASynthesisPrompt({ corpus, offlineGraph, activeProfiles });
  assert.ok(promptA.user.includes("Trustworthy AI Triad"));

  const kozakSrc = corpus.sources.find((s) => s.citekey === "kozak2024explanations");
  const singhSrc = corpus.sources.find((s) => s.citekey === "singh2021explainability");
  const chenSrc = corpus.sources.find((s) => s.citekey === "chen2025provenance");
  const liSrc = corpus.sources.find((s) => s.citekey === "li2024triad");
  const kozakAtom = corpus.atoms.find((a) => a.sourceId === kozakSrc.sourceId && a.slotNum === "4");
  const singhAtom = corpus.atoms.find((a) => a.sourceId === singhSrc.sourceId && a.slotNum === "4");
  const chenAtom = corpus.atoms.find((a) => a.sourceId === chenSrc.sourceId && a.slotNum === "4");
  const liAtom = corpus.atoms.find((a) => a.sourceId === liSrc.sourceId && a.slotNum === "5");
  const kozakMeth = corpus.atoms.find((a) => a.sourceId === kozakSrc.sourceId && a.slotNum === "6");

  const verifiedA = Core.verifyTrackAResponse(
    {
      schema: "tct-track-a-v1",
      evidenceMatrix: [
        {
          sourceId: kozakSrc.sourceId,
          profileId: "prof_reliance_gov",
          lensName: "Automation Bias & Over-Reliance",
          stance: "supports",
          claim: "Fluent rationales inflate erroneous acceptance.",
          atomIds: [kozakAtom.atomId, "atm_nonexistent"],
        },
        {
          sourceId: kozakSrc.sourceId,
          profileId: "prof_reliance_gov",
          lensName: "Automation Bias & Over-Reliance",
          stance: "supports",
          claim: "Wrong-source atom must drop cell.",
          atomIds: [chenAtom.atomId],
        },
      ],
      convergences: [
        {
          id: "conv_1",
          profileId: "prof_trust_triad",
          lensName: "Verifiable Provenance & Integrity",
          proposition: "Inspectable provenance improves calibration.",
          supportingAtomIds: [liAtom.atomId, chenAtom.atomId, kozakAtom.atomId],
        },
        {
          id: "conv_too_few",
          profileId: "prof_trust_triad",
          lensName: "Verifiable Provenance & Integrity",
          proposition: "Only 2 sources in an 8-paper corpus drops.",
          supportingAtomIds: [liAtom.atomId, chenAtom.atomId],
        },
      ],
      contradictions: [
        {
          id: "clash_1",
          profileId: "prof_reliance_gov",
          lensName: "Explanation Efficacy",
          tensionTitle: "Explanations Help vs Harm",
          clashType: "direct-empirical",
          sideAClaim: "Keyword explanations helped.",
          sideAAtomIds: [singhAtom.atomId],
          sideBClaim: "Fluent LLM rationales harmed.",
          sideBAtomIds: [kozakAtom.atomId],
          methodologicalExplanation: "Stimulus fluency differed.",
          methodAtomIds: [kozakMeth.atomId],
        },
      ],
      thematicScaffolds: [
        {
          profileId: "prof_trust_triad",
          sections: [
            {
              heading: "Valid Multi-Paper Section",
              coreArgument: "Provenance beats fluent prose.",
              claims: [{ discourseRole: "consensus", statement: "Supported across studies.", atomIds: [liAtom.atomId, chenAtom.atomId] }],
            },
            {
              heading: "Single-Paper Summary Rejected",
              coreArgument: "Should drop.",
              claims: [{ discourseRole: "consensus", statement: "Only one paper.", atomIds: [kozakAtom.atomId] }],
            },
          ],
        },
      ],
    },
    corpus,
    activeProfiles,
    offlineGraph
  );

  assert.equal(verifiedA.evidenceMatrix.length, 1);
  assert.deepEqual(verifiedA.evidenceMatrix[0].atomIds, [kozakAtom.atomId]);
  assert.equal(verifiedA.convergences.length, 1);
  assert.equal(verifiedA.convergences[0].methodDiversity, "heterogeneous");
  assert.equal(verifiedA.contradictions.length, 1);
  assert.equal(verifiedA.contradictions[0].methodAtomIds.length, 1);
  assert.equal(verifiedA.thematicScaffolds[0].sections.length, 1);
  assert.equal(verifiedA.lensSaturation.length, 4);
});

// ── 7. Serendipity Dice, Reviewer #2 & Deterministic Canvas Layout ──────────

test("Serendipity Dice, Reviewer #2 deterministic/LLM verifiers, and zero-overlap Canvas layout work cleanly", () => {
  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();

  // Serendipity Dice rotates across visited pairs
  const roll1 = Core.rollSerendipityCollision(corpus, offlineGraph, { seed: 42, visitedPairs: [] });
  assert.ok(roll1 && roll1.sourceA !== roll1.sourceB && roll1.provocation.length > 20);
  const roll2 = Core.rollSerendipityCollision(corpus, offlineGraph, { seed: 42, visitedPairs: [roll1.pairKey] });
  assert.ok(roll2 && roll2.pairKey !== roll1.pairKey);

  // Reviewer #2 deterministic 6-metric audit
  assert.equal(offlineGraph.reviewer2.metrics.length, 6);
  const r2Prompt = Core.buildReviewer2Prompt({ corpus, offlineGraph });
  assert.ok(r2Prompt.user.includes("Methodological Monoculture"));
  const r2Ver = Core.verifyReviewer2Response(
    {
      overallVerdict: "Major Revisions",
      questions: [
        { id: "q1", severity: "fatal", question: "Grounded critique.", fortificationAction: "Add field study.", atomIds: [corpus.atoms[0].atomId] },
        { id: "q2", severity: "vulnerable", question: "Ungrounded hallucination.", fortificationAction: "Drop.", atomIds: ["atm_fake"] },
      ],
    },
    corpus
  );
  assert.equal(r2Ver.questions.length, 1);
  assert.equal(r2Ver.diagnostics.droppedCount, 1);

  // Canvas Layout has zero overlapping node circles
  const layout = Core.computeConstellationLayout(corpus, offlineGraph, { width: 1000, height: 640 });
  assert.equal(layout.nodes.length, 8);
  for (let i = 0; i < layout.nodes.length; i++) {
    for (let j = i + 1; j < layout.nodes.length; j++) {
      const a = layout.nodes[i];
      const b = layout.nodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= a.rIn + b.rIn, `Nodes ${a.label} and ${b.label} must not overlap (dist=${d})`);
    }
  }
});

// ── 8. v1.0.1 Real-World ZotFlow, Triage Report & Performance Regressions ───

test("v1.0.1: Tag-depth-balanced ZotFlow data-annotation spans preserve full quote, PDF URI, clean headings & avoid Soft-Gray fragmentation", () => {
  const ann1 = encodeURIComponent(
    JSON.stringify({
      attachmentURI: "http://zotero.org/users/99999/items/ATT11111",
      annotationKey: "ANN22222",
      color: "#ffd400",
      pageLabel: "89",
      position: { pageIndex: 12, rects: [[60, 400, 260, 412]] },
      citationItem: { uris: ["http://zotero.org/users/99999/items/PAR33333"], locator: "89" },
    })
  );
  const headingAnn = encodeURIComponent(
    JSON.stringify({
      attachmentURI: "http://zotero.org/users/99999/items/ATT11111",
      pageLabel: "88",
      position: { pageIndex: 11, rects: [[60, 500, 260, 512]] },
      citationItem: { uris: ["http://zotero.org/users/99999/items/PAR33333"], locator: "88" },
    })
  );
  const md = [
    "---",
    'citekey: "alpha2024thematic"',
    'title: "Nested Span Stress Test"',
    "year: 2024",
    "---",
    `## <span class="highlight" data-annotation="${headingAnn}"><span style="color: rgb(126, 131, 134)">“Phase 2: generating initial codes”</span></span>`,
    "",
    `<span class="highlight" data-annotation="${ann1}"><a class="zotflow-span-link" href="obsidian://zotflow?type=open-attachment&amp;libraryID=99999&amp;key=ATT11111"><span style="color: rgb(126, 131, 134)">“Work systematically through the entire dataset and </span><span style="color: #05a2ef">identify repeated thematic patterns</span><span style="color: rgb(126, 131, 134)"> across cases.”</span></a></span>`,
  ].join("\n");

  const res = Core.harvestObsidianMarkdownNote(md, { path: "_Literature_Notes/@alpha2024thematic.md" });
  // Must collapse to 2 balanced atoms (heading + highlight), NOT shatter into Soft Gray fragments!
  assert.equal(res.atoms.length, 2);
  const bodyAtom = res.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANN22222");
  assert.ok(bodyAtom, "Outer data-annotation highlight must survive nested <span> tags intact");
  assert.ok(bodyAtom.verbatimQuote.includes("Work systematically through the entire dataset"));
  assert.ok(bodyAtom.verbatimQuote.includes("identify repeated thematic patterns"));
  assert.equal(bodyAtom.pageLabel, "89");
  assert.equal(bodyAtom.backlinks.zoteroPdfUri, "zotero://open-pdf/library/items/ATT11111?page=13&annotation=ANN22222");
  assert.equal(bodyAtom.anchorSubphrase, "identify repeated thematic patterns");
  assert.equal(bodyAtom.emphasis, "anchor");
  assert.equal(bodyAtom.secondarySlotNum, "5");
  assert.equal(res.source.zotero.parentKey, "PAR33333");
  // Heading and obsidianWiki must NEVER leak raw HTML or data-annotation JSON!
  assert.equal(bodyAtom.locator.heading, "Phase 2: generating initial codes");
  assert.ok(!bodyAtom.backlinks.obsidianWiki.includes("<span"), "obsidianWiki must strip HTML from headings");
  assert.ok(!bodyAtom.backlinks.obsidianWiki.includes("data-annotation"), "obsidianWiki must not leak annotation JSON");
});

test("v1.0.1: harvestTriageReportMeta parses 7-column 1.8+/1.9+ reports and tagged tpt-methodology-pack-v1 JSON fences", () => {
  const reportMd = [
    "---",
    'tpt_schema: "tpt-batch-report-v1"',
    'scope: "Batch Highlight Folder: Test_Folder (3 notes)"',
    "---",
    "# Full Triage Run Report — Test_Folder",
    "",
    "## 2. Per-PDF Self-Audit & Coverage Summary",
    "",
    "| Paper | Pages | Verified / Drop (Prec%) | Body Cov | Slots | Lenses | Self-Audit Health |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :--- |",
    "| 01_Empirical_Notes | 1 | 9 / 0 (100%) | 1/1 (100%) | 4/9 | — | ✅ Healthy · 9 spans |",
    "| [[_Literature_Notes/@beta2025|Beta (2025)]] | 12 | 5 / 2 (71.4%) | 10/12 (83.3%) | 3/9 | 2 | ⚠️ 1 check · 5 spans |",
    "| 03_Skipped_Note | — | 0 / 0 (—) | — | — | — | ⏭ Skipped (already triaged) |",
    "",
    "```json tpt-methodology-pack-v1",
    JSON.stringify({
      schema: "tpt-methodology-pack-v1",
      objectives: [{ id: "prof_pack_1", name: "Pack Objective", color: "#FFD400", lenses: ["Governance"] }],
    }),
    "```",
  ].join("\n");

  const meta = Core.harvestTriageReportMeta(reportMd, { path: "_Triage_Reports/Report.md" });
  assert.equal(meta.isReport, true);
  assert.equal(meta.sourceHealth.length, 3);
  assert.equal(meta.sourceHealth[0].title, "01_Empirical_Notes");
  assert.equal(meta.sourceHealth[0].auditHealth, "healthy");
  assert.equal(meta.sourceHealth[0].bodyCoveragePct, 100);
  assert.equal(meta.sourceHealth[1].linkTarget, "_Literature_Notes/@beta2025");
  assert.equal(meta.sourceHealth[1].auditHealth, "warn");
  assert.equal(meta.sourceHealth[1].bodyCoveragePct, 83.3);
  assert.equal(meta.sourceHealth[2].auditHealth, "skipped");
  assert.ok(meta.pack && meta.pack.objectives && meta.pack.objectives[0].id === "prof_pack_1");
});

test("v1.0.1: Offline engine stays fast (< 600 ms) on dense multi-cluster corpora and Advisor Brief declares color-scheme:dark", () => {
  const themes = [
    ["calibration", "provenance", "auditability", "deference", "rationale"],
    ["radiology", "triage", "forcing", "anchoring", "diagnostic"],
    ["governance", "accountability", "oversight", "liability", "compliance"],
    ["ethnography", "workplace", "deliberation", "friction", "negotiation"],
  ];
  const notes = [];
  for (let s = 0; s < 16; s++) {
    const t = themes[s % themes.length];
    const pivot = themes[(s + 1) % themes.length][0];
    const lines = [
      "---",
      `citekey: "bench${2015 + (s % 10)}p${s}"`,
      `title: "Benchmark Study ${s} on ${t[0]} and ${t[1]}"`,
      `year: ${2015 + (s % 10)}`,
      "---",
      "> [!tnt-4] Findings",
    ];
    for (let a = 0; a < 45; a++) {
      const w1 = t[a % t.length];
      const w2 = t[(a + 2) % t.length];
      lines.push(`> - "Empirical passage ${a} in paper ${s} evaluates ${w1} ${w2} alongside ${pivot} controls across cohort ${a}." — [p. ${a + 1}](zotero://open-pdf/library/items/ATT000${s}?page=${a + 1})`);
    }
    lines.push("> [!tnt-7] Gaps");
    lines.push(`> - "Future work must evaluate longitudinal ${t[1]} ${pivot} interactions in real settings." — [p. 46](zotero://open-pdf/library/items/ATT000${s}?page=46)`);
    notes.push({ path: `Bench/bench${s}.md`, content: lines.join("\n") });
  }
  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  assert.ok(corpus.atoms.length >= 700);
  const t0 = Date.now();
  const graph = Core.analyzeCorpusOffline(corpus);
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 600, `analyzeCorpusOffline took ${elapsed}ms on ${corpus.atoms.length} dense atoms (expected < 600ms)`);
  assert.ok(graph.communities.length >= 2);

  const html = Core.renderStandaloneAdvisorBriefHTML({ corpus: Core.buildStarterDemoCorpus().corpus });
  assert.ok(html.includes("color-scheme:dark;"), "Advisor Brief must declare color-scheme:dark on :root");
});

test("v1.3.1 Anthropic callLLM omits deprecated temperature and auto-retries when any model rejects temperature", async () => {
  let anthSent = null;
  const outAnth = await Core.callLLM(
    { provider: "anthropic", apiKey: "sk-ant-test", model: "claude-sonnet-5-5" },
    { system: "Sys", user: "Usr", jsonExample: '{"ok":true}' },
    async (req) => {
      anthSent = JSON.parse(req.body);
      return { status: 200, json: { content: [{ type: "text", text: '{"ok":true}' }] } };
    }
  );
  assert.equal(outAnth, '{"ok":true}');
  assert.equal(Object.prototype.hasOwnProperty.call(anthSent, "temperature"), false, "Anthropic /v1/messages omits temperature");

  const oaiBodies = [];
  const outOai = await Core.callLLM(
    { provider: "openai", baseURL: "https://api.openai.com/v1", apiKey: "k", model: "o3-mini" },
    { system: "Sys", user: "Usr", jsonExample: '{"ok":true}' },
    async (req) => {
      oaiBodies.push(JSON.parse(req.body));
      if (oaiBodies.length === 1) return { status: 400, json: { error: { message: "temperature is deprecated for this model" } } };
      return { status: 200, json: { choices: [{ message: { content: '{"ok":true}' } }] } };
    }
  );
  assert.equal(outOai, '{"ok":true}');
  assert.equal(oaiBodies.length, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(oaiBodies[1], "temperature"), false);
});

test("v1.5.0 renderConstellationBentoBannerSVG emits valid pure-vector dark and light Bento graphics with zero NaN or flowers", () => {
  for (const theme of ["dark", "light"]) {
    const svg = Core.renderConstellationBentoBannerSVG({ theme });
    assert.ok(svg.startsWith("<svg ") && svg.endsWith("</svg>"));
    assert.ok(svg.includes('viewBox="0 0 144 56"'));
    assert.ok(!svg.includes("NaN"));
    assert.ok(!svg.includes("\u{1F338}"));
  }
});

test("v1.6.0 ZotFlow monolithic notes resolve creators, PDF attachment keys, scrub DarkReader noise, and extract clean individual .md notes without double-counting", () => {
  const sampleZotFlowMd = [
    "---",
    "zotflow-locked: true",
    "zotero-key: PARNT001",
    "library-id: 999888",
    "citationKey: vance2024clarity",
    "title: Cognitive Clarity in Complex Decisions",
    "creators:",
    "  - Elena Vance",
    "year: 2024",
    "---",
    "# Cognitive Clarity in Complex Decisions",
    "## Attachments",
    "- [Vance - 2024 - Cognitive Clarity.pdf](obsidian://zotflow?type=open-attachment&libraryID=999888&key=PDFATT01)",
    "",
    "## Notes",
    "<!-- ZF_NOTE_BEG_CHILD001 -->",
    '<!-- ZF_NOTE_META data-citation-items="%5B%7B%22title%22%3A%22Cognitive%20Clarity%22%7D%5D" data-schema-version="9" -->',
    "# Findings Summary",
    '<span style="color: #7e8386"><span style="background-color: none">Participants rated verified provenance higher across every trial</span></span>**<span style="color: #7e8386"><span style="background-color: var(--darkreader-bg--v3-inline-citation-background-color, var(--darkreader-background-ffffff, #181a1b))">2930</span></span>**.',
    "<!-- ZF_NOTE_END_CHILD001 -->",
    "",
    "<!-- ZF_NOTE_BEG_CHILD002 -->",
    '<!-- ZF_NOTE_META data-schema-version="9" -->',
    '# <span class="highlight" data-annotation="%7B%22pageLabel%22%3A%2214%22%7D"><span style="color: rgb(126, 131, 134);">“Theoretical Synthesis”</span></span>',
    '<span class="highlight" data-annotation="%7B%22annotationKey%22%3A%22ANN00002%22%2C%22pageLabel%22%3A%2214%22%7D"><a class="zotflow-span-link" href="obsidian://zotflow?type=open-attachment&libraryID=999888&key=PDFATT01">“Structured frameworks unify prior typologies.”</a></span> <span class="citation"><a class="zotflow-span-link" href="obsidian://zotflow?type=open-note&libraryID=999888&key=PARNT001">(<span class="citation-item">Vance, 2024, p. 14</span>)</a></span>',
    "<!-- ZF_NOTE_END_CHILD002 -->",
    "",
    "## Annotations",
    "> [!zotflow-highlight-#5fb236] [Vance - 2024 - Cognitive Clarity.pdf, p.11](obsidian://zotflow?type=open-annotation&libraryID=999888&key=ANNO0011)",
    "> > Verification cues raised decision calibration by 24 percent across both experimental cohorts.",
    ">",
    "> <!-- ZF_ANNO_BEG_ANNO0011 -->",
    "> Core replication finding",
    "> <!-- ZF_ANNO_END_ANNO0011 -->",
    "> #Methodology #Calibration",
    "^ANNO0011",
  ].join("\n");

  const corpus = Core.harvestCorpus({
    markdownNotes: [{ path: "Lit/vance2024clarity.md", content: sampleZotFlowMd }],
  });
  assert.equal(corpus.sources.length, 1);
  const src = corpus.sources[0];
  assert.equal(src.displayAuthorYear, "Vance (2024)", "Parses ZotFlow creators: YAML list cleanly");
  assert.equal(src.zotero.attachmentKey, "PDFATT01", "Captures PDF attachment key from ## Attachments");
  assert.ok(!corpus.atoms.some((a) => /^2930$/.test(a.verbatimQuote)), "Drops pure-numeric NotebookLM DarkReader chips");

  const annoAtom = corpus.atoms.find((a) => a.locator.zoteroAnnotationKey === "ANNO0011");
  assert.ok(annoAtom, "Harvests ZotFlow annotation callout");
  assert.equal(
    annoAtom.backlinks.zoteroPdfUri,
    "zotero://open-pdf/library/items/PDFATT01?page=11&annotation=ANNO0011",
    "Synthesizes direct Zotero PDF URI using discovered attachment key"
  );

  assert.equal(Core.isMonolithicMultiNote(sampleZotFlowMd), true);
  const parsed = Core.parseZotFlowIndividualBlocks(sampleZotFlowMd);
  assert.equal(parsed.childNotes.length, 2);
  assert.equal(parsed.annotations.length, 1);
  assert.equal(parsed.pdfAttachmentKey, "PDFATT01");

  const exChild1 = Core.buildExtractedIndividualNote({
    rawMarkdown: sampleZotFlowMd,
    sourcePath: "Lit/vance2024clarity.md",
    source: src,
    blockKey: "CHILD001",
    blockKind: "child-note",
  });
  assert.equal(exChild1.matched, true);
  assert.ok(exChild1.filePath.includes("Vance (2024)/Findings Summary [CHILD001].md"));
  assert.ok(!exChild1.markdownContent.includes("ZF_NOTE_META"));
  assert.ok(!/darkreader/i.test(exChild1.markdownContent));
  assert.ok(!exChild1.markdownContent.includes("****"));
  assert.ok(exChild1.markdownContent.includes("constellation_extracted_child: true"));

  const exChild2 = Core.buildExtractedIndividualNote({
    rawMarkdown: sampleZotFlowMd,
    sourcePath: "Lit/vance2024clarity.md",
    source: src,
    blockKey: "CHILD002",
    blockKind: "child-note",
  });
  assert.equal(exChild2.matched, true);
  assert.ok(!exChild2.markdownContent.includes("data-annotation"));
  assert.ok(exChild2.markdownContent.includes("zotero://open-pdf/library/items/PDFATT01?page=14"));

  const exAnno = Core.buildExtractedIndividualNote({
    rawMarkdown: sampleZotFlowMd,
    sourcePath: "Lit/vance2024clarity.md",
    atom: annoAtom,
    source: src,
  });
  assert.equal(exAnno.matched, true);
  assert.equal(exAnno.blockKind, "annotation");
  assert.ok(exAnno.filePath.includes("[ANNO0011].md"));
  assert.ok(exAnno.markdownContent.includes("Core replication finding"));

  // Re-harvesting extracted child note must skip to guarantee zero double-counting
  const reHarvest = Core.harvestObsidianMarkdownNote(exAnno.markdownContent, { path: exAnno.filePath });
  assert.equal(reHarvest.skippedReason, "extracted-child-note");
  assert.equal(reHarvest.atoms.length, 0);

  const digest = Core.buildExtractedAnnotationsDigestNote({
    rawMarkdown: sampleZotFlowMd,
    sourcePath: "Lit/vance2024clarity.md",
    source: src,
  });
  assert.equal(digest.matched, true);
  assert.ok(digest.markdownContent.includes("constellation_extracted_child: true"));
});

test("1.7.0: harvestZotFlowRecords unwraps nested raw.data, [!tnt-*] lineStart accurate, hydration map & Reviewer #2 Metric #7", () => {
  // 1. Nested ZotFlow IDB payload (record.raw.data)
  const harvested = Core.harvestZotFlowRecords({
    items: [
      {
        libraryID: 1,
        key: "PARENT01",
        itemType: "journalArticle",
        trashed: 0,
        raw: {
          data: {
            title: "Nested Provenance Study",
            date: "2024",
            DOI: "10.1234/nested.1",
            creators: [{ firstName: "Ada", lastName: "Lovelace" }],
          },
        },
      },
      {
        libraryID: 1,
        key: "PDFATT99",
        parentItem: "PARENT01",
        itemType: "attachment",
        trashed: 0,
        raw: { data: { contentType: "application/pdf", filename: "nested.pdf" } },
      },
      {
        libraryID: 1,
        key: "ANNKEY01",
        parentItem: "PDFATT99",
        itemType: "annotation",
        trashed: 0,
        raw: {
          data: {
            annotationType: "highlight",
            annotationColor: "#5FB236",
            annotationText: "Nested ZotFlow IndexedDB records must unwrap cleanly for graph synthesis.",
            annotationPageLabel: "11",
            annotationPosition: { pageIndex: 10 },
          },
        },
      },
    ],
  });
  assert.equal(harvested.length, 1);
  assert.equal(harvested[0].source.title, "Nested Provenance Study");
  assert.equal(harvested[0].atoms.length, 1);
  assert.equal(harvested[0].atoms[0].pageLabel, "11");

  // 2. [!tnt-*] quoteStartLine preserved across sub-bullets
  const tntMd = [
    "---",
    "title: Test Note",
    "year: 2025",
    "---",
    "> [!tnt-4] Findings",
    '> - "Empirical signals stabilize buyer judgment." — [p. 4](zotero://open-pdf/library/items/PDFATT99?page=4)',
    ">   - *[AI] High relevance finding.*",
    ">   - *Note:* Key benchmark quote.",
  ].join("\n");
  const mdRes = Core.harvestObsidianMarkdownNote(tntMd, { path: "Lit/Test.md" });
  assert.equal(mdRes.atoms.length, 1);
  assert.equal(mdRes.atoms[0].locator.lineStart, 6);
  assert.equal(mdRes.atoms[0].locator.lineEnd, 8);

  // 3. buildFrontmatterHydrationMap + Reviewer #2 Metric #7 when retracted source present
  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();
  corpus.sources[0].obsidian.primaryNotePath = "Lit/First.md";
  corpus.sources[0].auditHealth = "retracted";
  const hMap = Core.buildFrontmatterHydrationMap(corpus, offlineGraph);
  assert.ok(hMap["Lit/First.md"]);
  assert.equal(hMap["Lit/First.md"].audit_status, "retracted");
  const rev2 = Core.runReviewer2DeterministicAudit(corpus, offlineGraph);
  const m7 = rev2.metrics.find((m) => m.id === "integrity-risk");
  assert.ok(m7 && m7.severity === "fatal");
});

test("1.9.0 buildBasesSynthesisMatrixModel, nextMatrixFieldCycleValue, and exportObsidianBaseYAML", () => {
  assert.equal(Core.nextMatrixFieldCycleValue("tpt_reading_tier", ""), "1_Full_Read");
  assert.equal(Core.nextMatrixFieldCycleValue("tpt_reading_tier", "3_Parked"), "");
  assert.equal(Core.nextMatrixFieldCycleValue("prisma_status", "Included"), "Screening");
  assert.equal(Core.nextMatrixFieldCycleValue("tct_stance", "Supporting"), "Contrasting");

  const rows = [
    {
      filePath: "01_Auth/@locher2015.md",
      title: "Locher (2015)",
      year: "2015",
      frontmatter: { citekey: "locher2015", tpt_reading_tier: "1_Full_Read", prisma_status: "Included", tct_cluster: "C1" },
      slotCounts: { 4: 3, 5: 2 },
      slotQuotes: { 4: [{ text: "Authenticity shapes aesthetic valuation.", pageLabel: "12" }] },
      auditHealth: "pass",
    },
    {
      filePath: "01_Auth/@bad2020.md",
      title: "Bad (2020)",
      year: "2020",
      frontmatter: { citekey: "bad2020", tct_audit: "retracted" },
      slotCounts: { 2: 1 },
      slotQuotes: {},
      auditHealth: "retracted",
    },
  ];

  const mSlots = Core.buildBasesSynthesisMatrixModel(rows, { columnMode: "slots" });
  assert.equal(mSlots.columns.length, 9);
  assert.equal(mSlots.summary.totalPapers, 2);
  assert.equal(mSlots.summary.totalCoded, 6);
  assert.equal(mSlots.summary.passCount, 1);
  assert.equal(mSlots.summary.retractedCount, 1);
  assert.equal(mSlots.rows[0].cells["4"].count, 3);

  const mObjs = Core.buildBasesSynthesisMatrixModel(rows, {
    columnMode: "objectives",
    objectives: [{ id: "o1", name: "Authenticity", shortName: "Auth", color: "#38bdf8", keywords: ["authenticity"] }],
  });
  assert.equal(mObjs.columns.length, 1);
  assert.equal(mObjs.rows[0].cells.o1.count, 1);

  const mProps = Core.buildBasesSynthesisMatrixModel(rows, { columnMode: "properties" });
  assert.equal(mProps.rows[0].cells.cluster.value, "C1");
  assert.equal(mProps.rows[0].totalCoded, 5, "totalCoded stays accurate even in properties mode (fixes 0/N active bug)");
  assert.equal(mProps.summary.codedSourcesCount, 2);

  const mGaps = Core.buildBasesSynthesisMatrixModel(rows, {
    columnMode: "gaps",
    rowFilter: "gaps_mavericks",
    inferredMap: {
      "01_Auth/@locher2015.md": { cluster: "C1", study_design: "controlled-experiment", sample_n: 120, maverick: true, open_gaps: 1 },
    },
  });
  assert.equal(mGaps.rows.length, 2, "Maverick + retracted rows both surface in gaps_mavericks view");

  const mMeth = Core.buildBasesSynthesisMatrixModel(rows, {
    columnMode: "methodology",
    inferredMap: {
      "01_Auth/@locher2015.md": { study_design: "controlled-experiment", sample_n: 120 },
    },
  });
  assert.equal(mMeth.rows[0].studyDesign, "Experiment");
  assert.equal(mMeth.rows[0].sampleN, "120");

  const gaugeSvg = Core.renderSynthesisMatrixReadinessGaugeSVG(mProps.summary, { theme: "dark" });
  assert.ok(gaugeSvg.startsWith("<svg") && gaugeSvg.includes("100%") && !gaugeSvg.includes("NaN"));
  const shareMd = Core.formatSynthesisMatrixShareMarkdown(mProps, { scopeLabel: "Synthesis_Matrix" });
  assert.ok(shareMd.includes("# Synthesis_Matrix") && shareMd.includes("@locher2015"));

  const yaml = Core.exportObsidianBaseYAML({ scopeFolder: "01_Auth", scopeName: "Auth" });
  assert.ok(yaml.includes('file.ext == "md"'));
  assert.ok(yaml.includes("type: taxonomy-synthesis-matrix"));
  assert.ok(yaml.includes("columnMode: slots"));
  assert.ok(yaml.includes("columnMode: properties"));
  assert.ok(yaml.includes("columnMode: gaps"));
  assert.ok(yaml.includes("columnMode: methodology"));
  assert.equal(yaml.includes("type: table"), false, "All 4 built-in Constellation Base views use styled taxonomy-synthesis-matrix");

  const legacyYaml = [
    "filters:",
    "  and:",
    '    - file.inFolder("05_Full_Suite_Stress_Corpus")',
    "views:",
    "  - type: taxonomy-synthesis-matrix",
    '    name: "Synthesis Matrix (Interactive)"',
    "    columnMode: properties",
    "  - type: table",
    '    name: "All Corpus Sources"',
    "    order:",
    "      - file.name",
    "  - type: table",
    '    name: "Open Knowledge Gaps & Mavericks"',
    "  - type: table",
    '    name: "Methodological Breakdown"',
    "  - type: table",
    '    name: "My Custom Extra View"',
  ].join("\n");
  const upg = Core.upgradeLegacyConstellationBaseYAML(legacyYaml);
  assert.equal(upg.changed, true);
  assert.ok(upg.yaml.includes('file.ext == "md"'));
  assert.ok(upg.yaml.includes("columnMode: gaps"));
  assert.ok(upg.yaml.includes("columnMode: methodology"));
  assert.ok(upg.yaml.includes('name: "My Custom Extra View"'), "Preserves user-created custom views");
  assert.equal(Core.upgradeLegacyConstellationBaseYAML(upg.yaml).changed, false, "Idempotent on second run");
});

test("1.10.0 Wave 9: stance classification, Toulmin map, Timeline SVG, OpenAlex snowballing & PRISMA TARCiS log", () => {
  assert.equal(Core.classifyEdgeStance({ kind: "contradicts" }).stance, "contrasting");
  assert.equal(Core.classifyEdgeStance({ kind: "swanson-abc" }).stance, "swanson-bridge");
  assert.equal(Core.classifyEdgeStance({ kind: "gap-resolved" }).stance, "gap-resolution");
  assert.equal(Core.classifyEdgeStance({ kind: "methodological-reuse" }).stance, "methodological-reuse");
  assert.equal(Core.classifyEdgeStance({ kind: "converges" }).stance, "supporting");

  const { corpus, offlineGraph } = Core.buildStarterDemoCorpus();
  const toulmin = Core.buildToulminArgumentMap(corpus, offlineGraph);
  assert.ok(toulmin.claims.length > 0);
  assert.ok(toulmin.warrants.length > 0);
  assert.ok(toulmin.gaps.length > 0);

  const svgDark = Core.renderParadigmTimelineSVG(corpus, offlineGraph, { theme: "dark" });
  const svgLight = Core.renderParadigmTimelineSVG(corpus, offlineGraph, { theme: "light" });
  assert.ok(svgDark.startsWith("<svg") && svgDark.endsWith("</svg>"));
  assert.ok(svgLight.includes("#f8fafc"));
  assert.equal(/NaN|\u{1F338}/u.test(svgDark + svgLight), false);

  assert.equal(Core.normalizeDoi("https://doi.org/10.1037/ACA0000026."), "10.1037/aca0000026");
  assert.equal(Core.normalizeDoi("not-a-doi"), "");

  const urls = Core.buildOpenAlexSnowballUrls("10.1037/aca0000026", { mailto: "test@example.org" });
  assert.ok(urls.workUrl.includes("api.openalex.org/works/https://doi.org/10.1037%2Faca0000026"));
  assert.ok(urls.forwardUrl.includes("filter=cites:doi:10.1037%2Faca0000026"));
  assert.ok(urls.batchRefUrl(["https://openalex.org/W1", "W2"]).includes("openalex_id:W1|W2"));

  const seeds = [{ sourceId: "S1", title: "Seed One", year: 2022, doi: "10.1000/seed1" }, { sourceId: "S2", title: "Seed Two", year: 2024, doi: "10.1000/seed2" }];
  const res = Core.computeMissingPillarCandidates(seeds, [
    { id: "X", title: "Seed One", year: 2022, doi: "10.1000/seed1", direction: "backward", seedId: "S2" },
    { id: "P1", title: "Bridge Pillar", year: 2021, doi: "10.1000/p1", citedByCount: 500, oaPdfUrl: "https://example.org/p1.pdf", direction: "backward", seedId: "S1" },
    { id: "P1", title: "Bridge Pillar", year: 2021, doi: "10.1000/p1", citedByCount: 500, oaPdfUrl: "https://example.org/p1.pdf", direction: "forward", seedId: "S2" },
    { id: "P2", title: "Minor Paper", year: 2023, doi: "10.1000/p2", citedByCount: 5, direction: "forward", seedId: "S1" },
  ]);
  assert.equal(res.candidates.length, 2);
  assert.equal(res.candidates[0].title, "Bridge Pillar");
  assert.equal(res.candidates[0].direction, "both");
  assert.ok(res.candidates[0].pillarScore > res.candidates[1].pillarScore);
  assert.equal(res.duplicatesRemoved, 2);

  const demo = Core.buildDemoSnowballResult(corpus);
  assert.equal(demo.candidates.length, 3);
  const md = Core.formatPrismaTarcisLogMD(demo, { scopeName: "Demo", dateISO: "2026-12-20" });
  assert.ok(md.includes("prisma_tarcis: true"));
  assert.ok(md.includes("# PRISMA 2020 + TARCiS Citation Snowballing Log"));
  assert.ok(md.includes("TARCiS Screening Checklist"));
});

test("buildCorpusGraphs honors opts.maxConcepts (default 250, clamped 50..600)", () => {
  const concepts = new Map();
  for (let i = 0; i < 320; i++) {
    const id = `concept_${String(i).padStart(3, "0")}`;
    concepts.set(id, { conceptId: id, totalBm25: 1000 - i, docCount: 1 });
  }
  const corpus = { sources: [], atoms: [] };
  const conceptData = { concepts, atomConcepts: new Map(), sourceVectors: new Map() };
  const gDefault = Core.buildCorpusGraphs(corpus, conceptData, {});
  assert.equal(gDefault.conceptGraph.nodes.length, 250);
  const gExpanded = Core.buildCorpusGraphs(corpus, conceptData, { maxConcepts: 310 });
  assert.equal(gExpanded.conceptGraph.nodes.length, 310);
  const gClampedLow = Core.buildCorpusGraphs(corpus, conceptData, { maxConcepts: 10 });
  assert.equal(gClampedLow.conceptGraph.nodes.length, 50);
});

test("detectManualAnnotationLinkEdges harvests bidirectional cross-PDF links as deduplicated gold edges", () => {
  assert.ok(Core.EDGE_VISUAL_GRAMMAR["manual-link"]);
  const linkToB = "[Link: Contrasts → Jones 2024 p. 8](zotero://open-pdf/library/items/PDFBBB22?page=8&annotation=ANNBBB22)";
  const linkToA = "[Link: Contrasts → Smith 2023 p. 3](zotero://open-pdf/library/items/PDFAAA11?page=3&annotation=ANNAAA11)";
  const corpus = {
    sources: [
      { sourceId: "S_A", title: "Smith", year: 2023, zotero: { pdfAttachmentKeys: ["PDFAAA11"] } },
      { sourceId: "S_B", title: "Jones", year: 2024, zotero: { pdfAttachmentKeys: ["PDFBBB22"] } },
    ],
    atoms: [
      { atomId: "atm_1", sourceId: "S_A", slotNum: "4", verbatimQuote: "First empirical finding.", comment: linkToB, locator: { zoteroAnnotationKey: "ANNAAA11", zoteroAttachmentKey: "PDFAAA11" } },
      { atomId: "atm_2", sourceId: "S_B", slotNum: "4", verbatimQuote: "Contrasting empirical finding.", comment: linkToA, locator: { zoteroAnnotationKey: "ANNBBB22", zoteroAttachmentKey: "PDFBBB22" } },
    ],
  };
  const edges = Core.detectManualAnnotationLinkEdges(corpus);
  assert.equal(edges.length, 1, "Bidirectional pair must deduplicate to 1 gold edge");
  assert.equal(edges[0].kind, "manual-link");
  assert.equal(edges[0].score, 0.99);
  assert.equal(edges[0].relation, "Contrasts");
  assert.equal(edges[0].stance, "contrasting");
  assert.equal(Core.classifyEdgeStance(edges[0]).stance, "contrasting");
});

test("native Zotero Desk tzs-dot bullets, zotero-group-id, TNT_META initialPdfKeys isolation, and [Gloss] separation", () => {
  const zdNote = [
    "---",
    "citekey: rivera2024aura",
    "title: \"Provenance & Aura in Digital Markets\"",
    "zotero-key: PARNT777",
    "zotero-group-id: 554433",
    "---",
    "<!-- TNT_META {\"pdfKeys\":[\"OWNPDF01\"]} -->",
    "- <span class=\"tzs-dot\" style=\"color: #5FB236;\">●</span> **Results** “Empirical provenance seals doubled collector retention across longitudinal cohorts.” ([p. 42](zotero://open-pdf/groups/554433/items/OWNPDF01?page=42&annotation=ANN00001)) — *Compare with [Link: Contrasts → Peer 2023 p. 9](zotero://open-pdf/groups/554433/items/OTHERPDF?page=9&annotation=ANN99999)*",
    "",
    "> [!tnt-5] Concept",
    "> - \"L'aura de l'oeuvre authentique\" ([p. 19](zotero://open-pdf/groups/554433/items/OWNPDF01?page=19&annotation=ANN00002))",
    ">   - [Gloss] The aura of the authentic work",
  ].join("\n");

  const harvested = Core.harvestCorpus({
    markdownNotes: [{ path: "_Literature_Notes/rivera2024aura.md", content: zdNote }],
  });
  assert.equal(harvested.sources.length, 1);
  const src = harvested.sources[0];
  assert.equal(src.zotero.libraryType, "groups");
  assert.equal(src.zotero.libraryId, "554433");
  assert.ok(src.zotero.pdfAttachmentKeys.includes("OWNPDF01"));
  assert.ok(!src.zotero.pdfAttachmentKeys.includes("OTHERPDF"), "Cross-PDF link in body must not pollute source pdfAttachmentKeys");
  assert.equal(harvested.atoms.length, 2);
  const zdAtom = harvested.atoms.find((a) => Array.isArray(a.originsMerged) && a.originsMerged.includes("obsidian-zotero-desk"));
  assert.ok(zdAtom);
  assert.equal(zdAtom.pageLabel, "42");
  const glossAtom = harvested.atoms.find((a) => a.gloss);
  assert.ok(glossAtom);
  assert.equal(glossAtom.gloss, "The aura of the authentic work");
});

test("collapseWorkLineages never merges papers by disjoint authors even when short quote sets overlap", () => {
  const paperA = {
    path: "A.md",
    content: [
      "---",
      'citekey: "alpha2025"',
      'title: "Contextual Framing in Digital Galleries"',
      'authors: ["Alpha, R.", "Beta, S."]',
      "year: 2025",
      'doi: "10.1000/alpha.2025.1"',
      "---",
      "> [!tnt-4] Finding",
      '> - "Shared benchmark stimulus quote across replication studies." — p. 4',
      '> - "Alpha unique museum finding." — p. 5',
    ].join("\n"),
  };
  const paperB = {
    path: "B.md",
    content: [
      "---",
      'citekey: "omega2026"',
      'title: "Replication of Gallery Provenance Labels"',
      'authors: ["Omega, T.", "Delta, L."]',
      "year: 2026",
      'doi: "10.1000/omega.2026.2"',
      "---",
      "> [!tnt-4] Finding",
      '> - "Shared benchmark stimulus quote across replication studies." — p. 2',
      '> - "Omega unique laboratory finding." — p. 8',
    ].join("\n"),
  };
  const harvested = Core.harvestCorpus({ markdownNotes: [paperA, paperB] });
  assert.equal(harvested.sources.length, 2, "Distinct author teams with distinct DOIs must remain separate canonical sources");
});

// ── Wave 2 Hardening Regression Tests (W2-FA-08, 10, 48, 53, 64, 74, 76, 77) ─

test("Wave 2 (W2-FA-08, W2-FA-64, W2-FA-74, W2-FA-77): Advisor Brief HTML escapes script breakouts, validates URIs, adds rel=noopener, clamps tiny SVG arcs & pre-groups atoms", () => {
  const demo = Core.buildStarterDemoCorpus();
  const corpus = JSON.parse(JSON.stringify(demo.corpus));
  // Inject HTML5 </script > breakout, line separators, and javascript: URI
  corpus.sources[0].title = "Adversarial </script ><script>alert(1)//\u2028\u2029 & Title";
  corpus.sources[0].slotCounts = { "1": 1, "4": 299 };
  corpus.sources[0].totalAtoms = 300;
  corpus.atoms[0].backlinks = { zoteroPdfUri: "javascript:alert(1)" };
  if (corpus.atoms[1]) {
    corpus.atoms[1].backlinks = { zoteroPdfUri: "zotero://open-pdf/library/items/SAFE1234?page=2" };
  }

  const html = Core.renderStandaloneAdvisorBriefHTML({ corpus, offlineGraph: demo.offlineGraph });
  const scriptMatches = html.match(/<script>[\s\S]*?<\/script>/gi) || [];
  assert.equal(scriptMatches.length, 1, "Only the single legitimate <script> block must exist");
  const scriptBody = scriptMatches[0].replace(/^<script>/i, "").replace(/<\/script>$/i, "");
  assert.equal(scriptBody.includes("</script"), false, "Embedded JSON must never emit raw </script");
  assert.equal(scriptBody.includes("\u2028"), false, "U+2028 must be escaped");
  assert.equal(scriptBody.includes("\u2029"), false, "U+2029 must be escaped");
  assert.equal(scriptBody.includes("javascript:alert(1)"), false, "Unsafe javascript: zoteroPdfUri must be stripped during serialization");
  assert.ok(scriptBody.includes("zotero://open-pdf/library/items/SAFE1234?page=2"), "Safe zotero:// URI preserved");
  assert.ok(scriptBody.includes("atomsBySourceId"), "W2-FA-77: embedded script must pre-group atomsBySourceId");
  assert.ok(scriptBody.includes('rel = "noopener noreferrer"'), "W2-FA-64: target=_blank DOI links must set rel=noopener noreferrer");
  // Script syntax must compile cleanly in JS engine
  assert.doesNotThrow(() => new Function(scriptBody), "Embedded Advisor Brief script must parse without syntax errors");

  // W2-FA-74: tiny 1/300 slice must draw forward small arc (large-arc-flag = 0) and emit zero NaN/Infinity
  const svgPart = html.slice(html.indexOf("<svg "), html.indexOf("</svg>") + 6);
  assert.equal(/NaN|Infinity/.test(svgPart), false, "Advisor Brief inline SVG must contain zero NaN/Infinity");
  const tinyArcMatch = svgPart.match(/<path d="M [^"]+ A [\d.]+ [\d.]+ 0 (\d) 1 [^"]+" fill="none" stroke="#FFD400"/);
  assert.ok(tinyArcMatch, "Tiny Slot 1 arc present");
  assert.equal(tinyArcMatch[1], "0", "Tiny slice (< 0.64%) must not invert into large-arc (~360 deg)");

  // W2-FA-64: Mural SVG target="_blank" anchors must include rel="noopener noreferrer"
  const muralSvg = Core.renderConstellationMuralSVG(demo, { theme: "dark", mode: "objective", obsidianVaultName: "PhD" });
  const blankAnchors = muralSvg.svg.match(/<a\b[^>]*target="_blank"[^>]*>/g) || [];
  assert.ok(blankAnchors.length > 0);
  for (const tag of blankAnchors) {
    assert.ok(tag.includes('rel="noopener noreferrer"'), "Mural SVG anchor missing rel=noopener noreferrer: " + tag);
  }
});

test("Wave 2 (W2-FA-48): N=150 paper corpus (600 atoms) runs detectSwansonBridges and detectOfflineFrictionCandidates well under 200ms", () => {
  const themes = [
    ["algorithmic", "accountability", "governance", "transparency", "oversight", "compliance", "auditability"],
    ["cognitive", "forcing", "calibration", "anchoring", "diagnostic", "radiology", "heuristics"],
    ["provenance", "cryptographic", "authenticity", "watermark", "custody", "archival", "tamper"],
    ["ethnography", "sensemaking", "boundary", "collaborative", "municipal", "participatory", "reflexive"],
    ["epistemic", "trust", "automation", "reliance", "deferral", "skepticism", "vigilance"],
    ["regulatory", "liability", "fiduciary", "certification", "disclosure", "remediation", "sanctions"],
  ];
  const notes = [];
  for (let i = 0; i < 150; i++) {
    const t = themes[i % themes.length];
    const piv = themes[(i + 1) % themes.length][0] + " " + themes[(i + 1) % themes.length][1];
    const yr = 2018 + (i % 9);
    const ck = `scale${i}_${yr}`;
    notes.push({
      path: `Scale/@${ck}.md`,
      content: [
        "---",
        `title: "Scale Study ${i}: ${t[0]} ${t[1]} and ${t[2]}"`,
        `citekey: "${ck}"`,
        `authors: ["Author${i}, A.", "Lab${i % 25}, B."]`,
        `year: ${yr}`,
        "---",
        "> [!tnt-4] Findings",
        `> - "${i % 2 === 0 ? "Significantly improved" : "Severely degraded"} ${t[0]} ${t[1]} outcomes when ${piv} protocols mediated ${t[3]} performance." — [p. 4](zotero://open-pdf/library/items/S${i}?page=4)`,
        `> - "${t[2]} ${t[4]} mechanisms increased ${t[5]} reliability under ${piv} constraints across field trials." — [p. 8](zotero://open-pdf/library/items/S${i}?page=8)`,
        "> [!tnt-2] Ethics & Doubt",
        `> - "Ethical tensions around ${t[0]} ${t[6]} challenge unconstrained ${t[1]} deployment." — [p. 11](zotero://open-pdf/library/items/S${i}?page=11)`,
        "> [!tnt-7] Gaps",
        `> - "Future work must examine longitudinal ${t[3]} ${t[4]} effects alongside ${piv} interventions." — [p. 15](zotero://open-pdf/library/items/S${i}?page=15)`,
      ].join("\n"),
    });
  }
  const corpus = Core.harvestCorpus({ markdownNotes: notes });
  assert.equal(corpus.sources.length, 150);
  assert.equal(corpus.atoms.length, 600);
  const concepts = Core.extractEpistemicConcepts(corpus);
  const graphs = Core.buildCorpusGraphs(corpus, concepts);
  const comm = Core.detectCommunitiesLouvain(graphs.paperGraph);
  const cB = Core.computeBrandesBetweenness(graphs.conceptGraph);
  const jingle = Core.guardJingleJangleSemantics(corpus, concepts);
  const drift = Core.computeChronologicalDrift(corpus, concepts);

  const ts0 = performance.now();
  const swanson = Core.detectSwansonBridges(corpus, concepts, comm, graphs, cB, jingle);
  const swansonMs = performance.now() - ts0;
  assert.ok(swansonMs < 200, `detectSwansonBridges took ${swansonMs.toFixed(1)}ms on N=150 (expected < 200ms)`);
  assert.ok(swanson.swansonBridges.length <= 250, "Swanson bridges capped at 250");

  const tf0 = performance.now();
  const frictions = Core.detectOfflineFrictionCandidates(corpus, concepts, graphs, drift);
  const frictionMs = performance.now() - tf0;
  assert.ok(frictionMs < 200, `detectOfflineFrictionCandidates took ${frictionMs.toFixed(1)}ms on N=150 (expected < 200ms)`);
  assert.ok(frictions.length > 0);
});

test("Wave 2 (W2-FA-53): UTF-8 BOM frontmatter is parsed, excluded from inline scans, and hash-verified", () => {
  const bomMd = [
    "\uFEFF---",
    'title: "BOM Resilience Study"',
    'citekey: "bom2026"',
    "year: 2026",
    'zotero-key: "BOMKEY01"',
    "---",
    "",
    "> [!tnt-4] Findings",
    '> - "UTF-8 BOM files must parse metadata cleanly without losing frontmatter fields." — [p. 3](zotero://open-pdf/library/items/BOMPDF01?page=3)',
  ].join("\n");
  const harvested = Core.harvestCorpus({ markdownNotes: [{ path: "BOM/@bom2026.md", content: bomMd }] });
  assert.equal(harvested.sources.length, 1);
  assert.equal(harvested.sources[0].title, "BOM Resilience Study");
  assert.equal(harvested.sources[0].citekey, "bom2026");
  assert.equal(harvested.sources[0].year, 2026);

  const demo = Core.buildStarterDemoCorpus();
  const exc = Core.renderConstellationMuralExcalidraw(demo, { theme: "dark", mode: "objective", dateISO: "2026-12-24" });
  const bomExc = "\uFEFF" + exc.markdown;
  assert.equal(Core.isUntouchedAutoGenerated(bomExc).untouched, true, "BOM-prefixed Excalidraw hash guard must validate");
});

test("Wave 2 (W2-FA-10, W2-FA-76): tag-tree-core blocks control-char/file/SVG-XSS URIs and detects intra-batch case collisions", () => {
  const TagTree = require("../src/core/tag-tree-core.js");

  // W2-FA-10: _sanitizeRefUrl & _sanitizeImageDataUri via buildPinnedDiagramHtml / parsePinnedDiagramRefs
  const badUrls = [
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "javascript:alert(1)",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "data:text/html,<script>alert(1)</script>",
    "//evil.example/payload",
    "https://example.org/ok\r\nInjected: 1",
  ];
  for (const u of badUrls) {
    const html = TagTree.buildPinnedDiagramHtml({ title: "Test", sourceRef: u });
    assert.equal(html.includes("<a "), false, "Unsafe URL must be dropped: " + JSON.stringify(u));
    assert.equal(TagTree.parsePinnedDiagramRefs(html)[0].sourceRef, "");
  }
  for (const okUrl of [
    "https://example.org/paper",
    "zotero://open-pdf/library/items/ABCD1234?page=5",
    "obsidian://open?vault=PhD&file=Note.md",
    "Notes/Chapter 1.md",
  ]) {
    const html = TagTree.buildPinnedDiagramHtml({ title: "Ok", sourceRef: okUrl });
    assert.ok(html.includes("<a href="), "Safe URL must be allowed: " + okUrl);
    assert.equal(TagTree.parsePinnedDiagramRefs(html)[0].sourceRef, okUrl);
  }

  const svgDataUri = "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+";
  const svgHtml = TagTree.buildPinnedDiagramHtml({ title: "SVG Block", dataUri: svgDataUri });
  assert.equal(svgHtml.includes("<img "), false, "data:image/svg+xml must be rejected");

  const pngDataUri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const pngHtml = TagTree.buildPinnedDiagramHtml({ title: "PNG Ok", dataUri: pngDataUri });
  assert.ok(pngHtml.includes('<img src="data:image/png;base64,'), "Raster PNG data URI allowed");
  assert.equal(TagTree.parsePinnedDiagramRefs(pngHtml)[0].dataUri, pngDataUri);

  // W2-FA-76: intra-batch case collision detection
  const collisionPlan = TagTree.planSubtreeTagRename({ "A/B/x": 2, "a/b/x": 3 }, "A/B", "C/D");
  assert.equal(collisionPlan.valid, false, "A/B/x + a/b/x -> C/D/x must be blocked as intra-batch collision");
  assert.equal(collisionPlan.collisions.length, 1);
  assert.equal(collisionPlan.collisions[0].reason, "intra-batch-collision");

  const caseVariantPlan = TagTree.planSubtreeTagRename({ "A/B/x": 2, "a/b/X": 3 }, "A/B", "C/D");
  assert.equal(caseVariantPlan.valid, false, "A/B/x + a/b/X -> C/D/x & C/D/X must be blocked as case-insensitive intra-batch collision");

  const singleCaseRename = TagTree.planSubtreeTagRename({ "a/b/x": 2 }, "a/b", "A/B");
  assert.equal(singleCaseRename.valid, true, "Single-tag case normalization rename remains valid");
});

test("Synthesis Matrix 2-Way Parity: Zotero #tier/#prisma/#stance tags round-trip, fall back on unhydrated notes, and power buildSynthesisMatrixRowsFromCorpus", () => {
  // 1. 2-way tag extraction + canonical serialization + managed-tag predicate
  const parsed = Core.extractMatrixFieldsFromTags([
    { tag: "#tier/full-read" },
    { tag: "#prisma/included" },
    "#stance/contrasting",
    "#custom/keep-me",
  ]);
  assert.deepEqual(parsed, {
    readingTier: "1_Full_Read",
    prismaStatus: "Included",
    stance: "Contrasting",
  });
  assert.equal(Core.matrixFieldValueToZoteroTag("reading_tier", parsed.readingTier), "#tier/full-read");
  assert.equal(Core.matrixFieldValueToZoteroTag("prisma_status", parsed.prismaStatus), "#prisma/included");
  assert.equal(Core.matrixFieldValueToZoteroTag("stance", parsed.stance), "#stance/contrasting");
  assert.equal(Core.matrixFieldValueToZoteroTag("stance", ""), "");
  assert.equal(Core.isMatrixManagedZoteroTag("#tier/targeted-skim", "reading_tier"), true);
  assert.equal(Core.isMatrixManagedZoteroTag("#prisma/screening", "prisma_status"), true);
  assert.equal(Core.isMatrixManagedZoteroTag("#stance/methodological", "stance"), true);
  assert.equal(Core.isMatrixManagedZoteroTag("#custom/keep-me", "reading_tier"), false);

  assert.deepEqual(Core.resolveMatrixFieldDisplayMeta("reading_tier", "1_Full_Read"), { label: "Full Read", tone: "emerald" });
  assert.deepEqual(Core.resolveMatrixFieldDisplayMeta("prisma_status", "Screening"), { label: "Screening", tone: "amber" });
  assert.deepEqual(Core.resolveMatrixFieldDisplayMeta("stance", "Contrasting"), { label: "Contrasting", tone: "amber" });

  // 2. Zotero item tags survive harvestZotFlowRecords -> harvestCorpus -> buildSynthesisMatrixRowsFromCorpus -> buildBasesSynthesisMatrixModel
  const zotflowRecords = {
    libraries: [{ libraryID: 1, libraryType: "user" }],
    items: [
      {
        key: "ZMAT0001",
        libraryID: 1,
        itemType: "journalArticle",
        title: "Alpha Matrix Study",
        date: "2022",
        extra: "Citation Key: alpha2022matrix",
        creators: [{ firstName: "A.", lastName: "Alpha" }],
        tags: [{ tag: "#tier/full-read" }, { tag: "#prisma/included" }, { tag: "#stance/supporting" }],
      },
      { key: "ZPDF0001", libraryID: 1, itemType: "attachment", parentItem: "ZMAT0001" },
      {
        key: "ZANN0001",
        libraryID: 1,
        itemType: "annotation",
        parentItem: "ZPDF0001",
        annotationType: "highlight",
        annotationColor: "#5FB236",
        annotationText: "Provenance trails stabilized expert calibration in controlled archival audits.",
        annotationPageLabel: "7",
        annotationPosition: JSON.stringify({ pageIndex: 6, rects: [[72, 300, 280, 320]] }),
      },
      {
        key: "ZMAT0002",
        libraryID: 1,
        itemType: "journalArticle",
        title: "Zeta Frontier Study",
        date: "2025",
        extra: "Citation Key: zeta2025frontier",
        creators: [{ firstName: "Z.", lastName: "Zeta" }],
        tags: [{ tag: "#tier/targeted-skim" }, { tag: "#prisma/screening" }, { tag: "#stance/contrasting" }],
      },
    ],
  };
  const corpus = Core.harvestCorpus({ zotflowRecords });
  assert.equal(corpus.sources.length, 2);
  const alphaSrc = corpus.sources.find((s) => s.citekey === "alpha2022matrix");
  assert.ok(alphaSrc.tags.includes("#tier/full-read"));

  const offlineGraph = Core.analyzeCorpusOffline(corpus);
  const rawRows = Core.buildSynthesisMatrixRowsFromCorpus(corpus, offlineGraph, {
    auditByKey: { ZMAT0002: "warn" },
  });
  assert.equal(rawRows.length, 2);

  // Verify year_desc, year_asc, and title sort modes + tag fallback + summary counts
  const modelDesc = Core.buildBasesSynthesisMatrixModel(rawRows, { columnMode: "properties", sortMode: "year_desc" });
  assert.equal(modelDesc.rows[0].citekey, "zeta2025frontier");
  assert.equal(modelDesc.rows[0].readingTier, "2_Targeted_Skim");
  assert.equal(modelDesc.rows[0].prismaStatus, "Screening");
  assert.equal(modelDesc.rows[0].stance, "Contrasting");
  assert.equal(modelDesc.rows[0].auditHealth, "warn");
  assert.equal(modelDesc.rows[1].citekey, "alpha2022matrix");
  assert.equal(modelDesc.rows[1].readingTier, "1_Full_Read");
  assert.equal(modelDesc.rows[1].prismaStatus, "Included");
  assert.equal(modelDesc.rows[1].stance, "Supporting");
  assert.ok(modelDesc.rows[1].zotero && modelDesc.rows[1].zotero.parentKey === "ZMAT0001");
  assert.equal(modelDesc.summary.supportingCount, 1);
  assert.equal(modelDesc.summary.contrastingCount, 1);
  assert.equal(modelDesc.summary.warnCount, 1);

  const modelAsc = Core.buildBasesSynthesisMatrixModel(rawRows, { columnMode: "slots", sortMode: "year_asc" });
  assert.equal(modelAsc.rows[0].citekey, "alpha2022matrix");

  const modelTitle = Core.buildBasesSynthesisMatrixModel(rawRows, { columnMode: "slots", sortMode: "title" });
  assert.equal(modelTitle.rows[0].title, "Alpha Matrix Study");
  assert.equal(modelTitle.rows[1].title, "Zeta Frontier Study");

  // 3. Unhydrated Obsidian Markdown note with frontmatter tags falls back cleanly to #tier/#prisma/#stance
  const unhydratedModel = Core.buildBasesSynthesisMatrixModel([
    {
      filePath: "_Literature_Notes/@unhydrated2026.md",
      title: "Unhydrated Note With Zotero Tags",
      frontmatter: {
        citekey: "unhydrated2026",
        year: 2026,
        tags: ["#tier/parked", "#prisma/excluded", "#stance/methodological"],
      },
      slotCounts: {},
      slotQuotes: {},
    },
  ], { columnMode: "properties" });
  assert.equal(unhydratedModel.rows[0].readingTier, "3_Parked");
  assert.equal(unhydratedModel.rows[0].prismaStatus, "Excluded");
  assert.equal(unhydratedModel.rows[0].stance, "Methodological");
});

test("Battery 07 Step 03 regressions: strict [Coded] filter, page-label guard (no p. d), .md/.csv field parity, staggered timeline labels, and 8-paper Drift eras", () => {
  // 1. B7-S2-F02: rowFilter === "coded" filters strictly to r.totalCoded > 0 even when uncoded sources carry a citekey
  const mixedRows = [
    {
      filePath: "Lit/@coded1.md",
      title: "Coded One",
      frontmatter: { citekey: "coded1", tpt_reading_tier: "1_Full_Read", prisma_status: "Included", tct_stance: "Supporting" },
      slotCounts: { 1: 2 },
      slotQuotes: {},
    },
    {
      filePath: "Lit/@uncoded_with_key.md",
      title: "Uncoded Bibliography Stub",
      frontmatter: { citekey: "uncoded_with_key" },
      slotCounts: {},
      slotQuotes: {},
    },
  ];
  const codedModel = Core.buildBasesSynthesisMatrixModel(mixedRows, { columnMode: "slots", rowFilter: "coded" });
  assert.equal(codedModel.summary.codedSourcesCount, 1);
  assert.equal(codedModel.rows.length, codedModel.summary.codedSourcesCount, "rowFilter: coded must exclude 0-highlight citekey stubs");

  // 2. Roman-numeral page-label guard: single-letter c/d/l/m, (n.d.), and Ph.D. never misparse as pageLabel "d"
  assert.equal(Core.normalizeExtractedPageLabel("d"), "");
  assert.equal(Core.normalizeExtractedPageLabel("c"), "");
  assert.equal(Core.normalizeExtractedPageLabel("l"), "");
  assert.equal(Core.normalizeExtractedPageLabel("m"), "");
  assert.equal(Core.normalizeExtractedPageLabel("n.d."), "");
  assert.equal(Core.normalizeExtractedPageLabel("68"), "68");
  assert.equal(Core.normalizeExtractedPageLabel("xiv"), "xiv");
  assert.equal(Core.normalizeExtractedPageLabel("112-115"), "112-115");

  const ndNote = Core.harvestObsidianMarkdownNote(
    [
      "---",
      "title: Undated Doctoral Monograph",
      "citekey: smith_nd",
      "---",
      "> [!tnt-1] Core Thesis",
      '> - "Provenance requires institutional memory (Smith, n.d.; Ph.D. dissertation, Section d)."',
    ].join("\n"),
    { path: "Lit/@smith_nd.md" }
  );
  assert.equal(ndNote.atoms.length, 1);
  assert.equal(ndNote.atoms[0].locator.pageLabel, "", "n.d. / Ph.D. / Section d must never produce pageLabel 'd'");

  // 3. B7-S1-F08: .md human-readable display labels & .csv reading_tier/prisma_status/stance + clean unknown suppression
  const propsAll = Core.buildBasesSynthesisMatrixModel(mixedRows, { columnMode: "properties", rowFilter: "all" });
  const mdOut = Core.formatSynthesisMatrixShareMarkdown(propsAll, { scopeLabel: "Parity Matrix" });
  assert.ok(mdOut.includes("Full Read"), ".md export renders human-readable Reading Tier label");
  assert.ok(!mdOut.includes("1_Full_Read"), ".md export must not leak raw enum token 1_Full_Read");

  const demo = Core.buildStarterDemoCorpus();
  demo.corpus.sources[0].tags = ["#tier/full-read", "#prisma/included", "#stance/supporting"];
  demo.corpus.sources[1].methodProfile = { paradigm: "theoretical", designClass: "unknown", sampleN: null };
  const csvOut = Core.exportCorpusMatrixCSV({ corpus: demo.corpus, offlineGraph: demo.offlineGraph });
  const csvHeader = csvOut.split("\n")[0];
  assert.ok(csvHeader.includes("reading_tier,prisma_status,stance"), "CSV export includes 2-way matrix classification columns");
  assert.ok(csvOut.includes("1_Full_Read,Included,Supporting"));
  assert.ok(!csvOut.includes(",unknown,"), "CSV export suppresses 'unknown' paradigm/design strings");

  // 4. B7-S1-F09 / B7-S2-F07: renderParadigmTimelineSVG staggers same-(lane, year) papers and preserves full Lacroux label
  const svg = Core.renderParadigmTimelineSVG(demo.corpus, demo.offlineGraph, { theme: "dark" });
  assert.ok(svg.includes("Lacroux &amp; Martin-Lacroux (2022)"), "Lacroux & Martin-Lacroux (2022) renders untruncated");
  const circleCys = [...svg.matchAll(/<circle cx="([0-9.]+)" cy="([0-9.]+)" r="7"/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.equal(new Set(circleCys).size, circleCys.length, "same-year papers in the same cluster lane stagger to distinct (cx, cy) coordinates");

  // 5. B7-S1-F13 / B7-S2-F09: 8-paper Demo Corpus populates >= 2 chronological drift eras out of the box
  assert.ok(demo.offlineGraph.chronologicalDrift, "offlineGraph exposes chronologicalDrift alias");
  assert.ok(Array.isArray(demo.offlineGraph.chronologicalDrift.eras));
  assert.ok(demo.offlineGraph.chronologicalDrift.eras.length >= 2, "8-paper Demo Corpus yields >= 2 chronological eras");
  assert.ok(demo.offlineGraph.chronologicalDrift.eras[0].sourceCount >= 2);
});

test("In-suite synthesis-matrix Studio Guide (api._rev >= 5) exposes 4 tabs, Dark/Light SVGs, and 41-module catalog", () => {
  const PipeCore = require("../src/core/pipeline-guide-core.js");
  assert.ok(Number(PipeCore._rev) >= 5, "pipeline-guide-core _rev bumped to >= 5");
  assert.equal(PipeCore.SUITE_COMPONENT_VISUAL_CATALOG.length, 41, "41 strictly in-suite components");
  const spec = PipeCore.getStudioGuideSpec("synthesis-matrix");
  assert.ok(spec && spec.id === "synthesis-matrix", "synthesis-matrix Studio Guide registered");
  assert.equal(spec.tabs.length, 4, "synthesis-matrix Studio Guide has 4 tabs");
  for (const t of spec.tabs) {
    const svgDark = PipeCore.renderStudioGuideTabSVG("synthesis-matrix", t.id, "dark");
    const svgLight = PipeCore.renderStudioGuideTabSVG("synthesis-matrix", t.id, "light");
    assert.ok(svgDark.startsWith("<svg") && svgDark.endsWith("</svg>"), `dark SVG valid for ${t.id}`);
    assert.ok(svgLight.startsWith("<svg") && svgLight.endsWith("</svg>"), `light SVG valid for ${t.id}`);
  }
  const bento = PipeCore.renderStudioGuideBentoLogoSVG("synthesis-matrix", "dark");
  assert.ok(bento.includes("<svg"), "synthesis-matrix Bento logo renders");
});
