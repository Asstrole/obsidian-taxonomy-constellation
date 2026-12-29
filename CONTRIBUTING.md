# Contributing to Taxonomy Constellation for Obsidian

Thank you for contributing to **Taxonomy Constellation for Obsidian** (Layer 3 · Cross-Corpus Epistemic Synthesis of the **Aporia Atelier** Scholarly Research Suite).

## Reporting Bugs & Feature Suggestions

- **Recommended (1-Click Scrubbed Diagnostics):** Press **`F4`** (or click the emerald Stethoscope **Suite Doctor** / **`BETA`** header button) inside Obsidian or Zotero to run `$0.00` offline diagnostics, optionally attach `160+`/`110+`-selector privacy-blurred screenshots via **Capture Cart 2.0** (pasted/attached images display an explicit **`⚠️ Unredacted`** badge until scrubbed in 1 click via batch **`✨ Smart Black-out (N)`**), and click **`↗ Open Pre-Filled on GitHub`**. Suite Doctor automatically strips API keys, filesystem paths, emails, library IDs, and note prose.
- **Manual GitHub Issue:** Include your OS, Obsidian or Zotero version, plugin version, and minimal anonymized steps to reproduce (never paste API keys, real participant names, or private manuscript prose).

## Local Development & Verification

```bash
git clone https://github.com/Asstrole/obsidian-taxonomy-constellation.git
cd obsidian-taxonomy-constellation
npm ci
npm run build
npm test
npm run pii
```

## Architecture & Quality Guidelines

- Keep `src/core/constellation-core.js`, `src/core/visual-book-core.js`, and `src/core/tag-tree-core.js` pure JavaScript and byte-identical (`cmp -s`) with sibling Aporia Atelier repositories.
- Follow the True-Color Circular Dot Standard (`<span style="color: #HEX;">●</span>` and vector `<circle fill="#HEX">`, zero flower emoji glyphs) and preserve the Track B `Epoché` objective firewall.
- Keep `isDesktopOnly: false` and `styles.css` free of `!important` and `text-decoration` overrides.
- **Shared Module Byte-Parity (`cmp -s`):** Shared pure-JS cores and cross-app `pipeline-guide-*` modules across the 18-repository Aporia Atelier suite must remain byte-identical across every consuming repository and pass all unit tests + Zero-PII checks before opening a pull request.

## Pull Requests

1. Fork the repository and create a focused branch from `main`.
2. Add or update unit tests using synthetic, zero-PII fixtures for any behavioral change.
3. Verify all build, test, and privacy checks above pass with zero errors before submitting your pull request.
