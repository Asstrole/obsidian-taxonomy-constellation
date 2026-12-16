# Contributing to Taxonomy Constellation for Obsidian

Thank you for your interest in contributing to **Taxonomy Constellation** (`Asstrole/obsidian-taxonomy-constellation`)!

## Reporting Issues

- Open a GitHub issue with your Obsidian version, platform (Desktop or Mobile), plugin version, corpus scope type, and steps to reproduce.
- For UI, graph, or Mural export issues, include a minimal anonymized Markdown fixture or screenshot (omit API keys and private manuscript prose).

## Local Development

The build and test suite use **pure Node.js built-ins** with zero external npm dependencies (`isDesktopOnly: false`):

```bash
git clone https://github.com/Asstrole/obsidian-taxonomy-constellation.git
cd obsidian-taxonomy-constellation
npm run build
npm test
npm run pii
```

## Architecture & Obsidian Plugin Guidelines

- Keep `isDesktopOnly: false` (zero Node `fs`, `child_process`, `electron`, or raw `fetch()` calls).
- Keep `src/core/constellation-core.js` 100% pure UMD/IIFE JavaScript (zero DOM, zero Obsidian imports) so it remains byte-portable with Zotero 7+.
- Follow the suite's **True-Color Circular Dot Standard** (`<span style="color: #HEX;">●</span>` and vector `<circle fill="#HEX">`) — zero legacy flower emoji glyphs.
- Use `http://localhost:23119` for Zotero 7 Local API access (never raw `127.0.0.1`) and streaming `openCursor()` for ZotFlow IndexedDB (never `.getAll()`).
- Use Obsidian APIs (`requestUrl`, `vault.create`/`modify`/`createBinary`, `workspace.getActiveViewOfType()`, `activeDocument`, `aria-label` + `data-tooltip-position`) rather than deprecated `activeLeaf`, raw `innerHTML`, native `.title =`, or regex lookbehinds.
- Keep `styles.css` free of `!important` and `text-decoration` overrides so light/dark community themes remain clean.
- Ensure `npm run build`, `npm test`, and `npm run pii` pass with zero errors before opening a pull request.

## Pull Requests

1. Fork the repository and create a focused branch from `main`.
2. Add or update unit/geometry tests in `test/` for any core, guard, or exporter change.
3. Submit a pull request describing the motivation, behavior change, and verification output.
