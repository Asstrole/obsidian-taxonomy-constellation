"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const CC = require("../src/core/constellation-core.js");
const TT = require("../src/core/tag-tree-core.js");

describe("Wave 2 Step 08 Regressions — Constellation & Tag Tree", () => {
  it("B2-W2-FA-58: computeBrandesBetweenness ignores self-loops, aggregates parallel edges, and scales fast at N=600", () => {
    const small = CC.computeBrandesBetweenness({
      nodes: ["A", "B", "C"],
      edges: [
        { u: "A", v: "A", weight: 1 },
        { u: "A", v: "B", weight: 1 },
        { u: "A", v: "B", weight: 1 },
        { u: "B", v: "C", weight: 1 },
      ],
    });
    assert.ok(small.B > 0 && small.A === 0 && small.C === 0);

    const nodes = Array.from({ length: 600 }, (_, i) => `N${i}`);
    const edges = [];
    for (let i = 0; i < 599; i++) {
      edges.push({ u: `N${i}`, v: `N${i + 1}`, weight: 1 });
      if (i % 7 === 0 && i + 13 < 600) edges.push({ u: `N${i}`, v: `N${i + 13}`, weight: 1 });
    }
    const t0 = Date.now();
    const res = CC.computeBrandesBetweenness({ nodes, edges });
    const dt = Date.now() - t0;
    assert.equal(Object.keys(res).length, 600);
    assert.ok(dt < 1500, `Expected <1500ms at N=600, got ${dt}ms`);
  });

  it("B2-W2-FA-60: tag-tree-core.js catches case-insensitive collisions, preserves # prefix, and ignores empty delimiters", () => {
    const plan = TT.planSubtreeTagRename({ "#old/item": 2, "#New/item": 3 }, "old", "new");
    assert.ok(plan.collisions.length >= 1, "must detect case-insensitive collision with #New/item");
    assert.equal(plan.changes[0].newTag, "#new/item", "must preserve leading # prefix");

    const tree = TT.buildNestedTagTree([{ key: "K1", tags: ["alpha/beta"] }], { delimiters: ["", "/"] });
    assert.ok(Array.isArray(tree) && tree.some((r) => r.label === "alpha"), "empty delimiter must not split character-by-character");
  });
});
