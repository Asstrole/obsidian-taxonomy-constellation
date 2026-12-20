/* Taxonomy Constellation for Obsidian (MIT) — bundled build */
const VisualBookCore = (() => {
  const module = { exports: {} };
/* Taxonomy Triage — Pure-JS Deterministic Excalidraw Visual Book Engine (MIT).
 * Zero DOM, Node, fs, or network dependencies (Desktop, Mobile & Zotero 7+ compatible).
 */
(function (factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else if (typeof globalThis !== "undefined") globalThis.TaxonomyVisualBookCore = api;
})(function () {
  "use strict";

  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const EXCALIDRAW_SOURCE = "https://github.com/zsviczian/obsidian-excalidraw-plugin";
  const DEFAULT_FONT_FAMILY = 2; // Helvetica / clean sans-serif universally supported in Excalidraw v2

  // ── Color & Contrast Helpers (100% Dynamic, Zero Hardcoded Taxonomy) ─────

  function validHex(v, fallback = "#888888") {
    let s = String(v || "").trim();
    if (/^[0-9a-f]{6}$/i.test(s)) s = "#" + s;
    return HEX_RE.test(s) ? s.toUpperCase() : fallback;
  }

  function hexToRgb(hex) {
    const h = validHex(hex, "#888888").slice(1);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
      "#" +
      [clamp(r), clamp(g), clamp(b)]
        .map((c) => c.toString(16).padStart(2, "0"))
        .join("")
        .toLowerCase()
    );
  }

  function mixHex(hexA, hexB, weightA) {
    const w = Math.max(0, Math.min(1, Number(weightA)));
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    return rgbToHex(r1 * w + r2 * (1 - w), g1 * w + g2 * (1 - w), b1 * w + b2 * (1 - w));
  }

  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(hexA, hexB) {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function ensureContrast(fgHex, bgHex, minRatio = 4.6, darkFallback = "#0f172a", lightFallback = "#f8fafc") {
    if (contrastRatio(fgHex, bgHex) >= minRatio) return fgHex;
    const cDark = contrastRatio(darkFallback, bgHex);
    const cLight = contrastRatio(lightFallback, bgHex);
    if (cDark >= minRatio && cLight >= minRatio) {
      return relativeLuminance(bgHex) > 0.35 ? darkFallback : lightFallback;
    }
    return cDark >= cLight ? darkFallback : lightFallback;
  }

  const VISUAL_BOOK_THEMES = [
    {
      id: "dark",
      label: "Dark",
      menuLabel: "🌙 Scholarly Dark",
      atelier: false,
      excalidrawTheme: "dark",
      description: "Deep slate scholarly canvas with luminous category accents.",
    },
    {
      id: "light",
      label: "Light",
      menuLabel: "☀️ Warm Paper Light",
      atelier: false,
      excalidrawTheme: "light",
      description: "Clean warm archival paper with high-contrast ink.",
    },
    {
      id: "cyanotype",
      label: "📐 1890s Blueprint Cyanotype",
      menuLabel: "📐 1890s Blueprint Cyanotype (Atelier)",
      atelier: true,
      excalidrawTheme: "dark",
      description: "Prussian-blue drafting paper, subtle architectural hairlines, crisp chalk-white ink & precision tick marks.",
    },
    {
      id: "parchment",
      label: "📜 Illuminated Manuscript Parchment",
      menuLabel: "📜 Illuminated Manuscript Parchment (Atelier)",
      atelier: true,
      excalidrawTheme: "light",
      description: "Warm archival vellum, deep sepia typography, rubricated margins & gold-leaf objective medallions.",
    },
    {
      id: "bauhaus",
      label: "🟥 Swiss Bauhaus Grid",
      menuLabel: "🟥 Swiss Bauhaus Grid (Atelier)",
      atelier: true,
      excalidrawTheme: "light",
      description: "High-contrast modernist grid rules, geometric primary accents & bold typographic hierarchy.",
    },
    {
      id: "synthwave",
      label: "🌃 Obsidian Synthwave",
      menuLabel: "🌃 Obsidian Synthwave (Atelier)",
      atelier: true,
      excalidrawTheme: "dark",
      description: "Midnight indigo slate with crisp cyan/magenta neon hairlines.",
    },
  ];

  const ATELIER_THEME_IDS = ["cyanotype", "parchment", "bauhaus", "synthwave"];

  function normalizeThemeName(themeName) {
    const raw = String(themeName || "dark").trim().toLowerCase();
    if (raw === "light" || raw === "cyanotype" || raw === "parchment" || raw === "bauhaus" || raw === "synthwave") {
      return raw;
    }
    return "dark";
  }

  function getCanvasTheme(themeName) {
    const mode = normalizeThemeName(themeName);
    if (mode === "cyanotype") {
      return {
        theme: "cyanotype",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: null,
        canvasBg: "#0a2948",
        gridMinor: "#103962",
        gridMajor: "#184c80",
        ornamentPrimary: "#7ec8fa",
        ornamentSecondary: "#2c6fa8",
        heroBg: "#0e355c",
        heroBorder: "#8ed0fc",
        heroAccent: "#e6f5ff",
        heroTitle: "#f5fbff",
        heroSubtitle: "#b6defa",
        thesisBg: "#12406e",
        thesisBorder: "#7ec8fa",
        thesisText: "#f5fbff",
        badgeBg: "#144677",
        badgeBorder: "#8ed0fc",
        badgeText: "#f2f9ff",
        linkBadgeBg: "#164d82",
        linkBadgeBorder: "#a8dcff",
        linkBadgeText: "#f5fbff",
        diagramBg: "#0c3054",
        diagramBorder: "#5698cf",
        diagramHeaderBg: "#12406e",
        diagramTitle: "#f5fbff",
        diagramMuted: "#aed8f5",
        arrowNeutral: "#9fd2f7",
        edgeLabelBg: "#0e355c",
        edgeLabelText: "#f2f9ff",
        footerBg: "#0c2f52",
        footerBorder: "#4583b8",
        footerText: "#ebf7ff",
        footerMuted: "#a8d4f2",
        objective: {
          border: "#dff2ff",
          cardBg: "#103b66",
          headerBg: "#174b80",
          quoteBg: "#0b2c4d",
          quoteBorder: "#6dbaf0",
          headerText: "#ffffff",
          bodyText: "#f0f9ff",
          mutedText: "#b8dff8",
          pillBg: "#1d5894",
          pillText: "#ffffff",
        },
      };
    }
    if (mode === "parchment") {
      return {
        theme: "parchment",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: { type: 3 },
        canvasBg: "#f3e7ce",
        gridMinor: "#e6d6b5",
        gridMajor: "#d4be94",
        ornamentPrimary: "#9e2a2b",
        ornamentSecondary: "#c59b27",
        heroBg: "#fbf5e6",
        heroBorder: "#8c2d19",
        heroAccent: "#9e2a2b",
        heroTitle: "#241608",
        heroSubtitle: "#5c4024",
        thesisBg: "#f5ebd4",
        thesisBorder: "#b0821e",
        thesisText: "#291a0a",
        badgeBg: "#efe1c1",
        badgeBorder: "#9e7322",
        badgeText: "#2b1b0a",
        linkBadgeBg: "#f7ecd2",
        linkBadgeBorder: "#8c2d19",
        linkBadgeText: "#6e1d1b",
        diagramBg: "#faf3e3",
        diagramBorder: "#bfa577",
        diagramHeaderBg: "#efe2c4",
        diagramTitle: "#241608",
        diagramMuted: "#5c4024",
        arrowNeutral: "#6e4e2e",
        edgeLabelBg: "#fbf5e6",
        edgeLabelText: "#2b1b0a",
        footerBg: "#eadbc0",
        footerBorder: "#bfa577",
        footerText: "#2b1b0a",
        footerMuted: "#5c4024",
        objective: {
          border: "#a67812",
          cardBg: "#fcf5e1",
          headerBg: "#f2e0b1",
          quoteBg: "#fffdf7",
          quoteBorder: "#c59b27",
          headerText: "#4a2e05",
          bodyText: "#241608",
          mutedText: "#5e4019",
          pillBg: "#e8d196",
          pillText: "#3b2303",
        },
      };
    }
    if (mode === "bauhaus") {
      return {
        theme: "bauhaus",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: null,
        canvasBg: "#f2f0e8",
        gridMinor: "#dedad0",
        gridMajor: "#111111",
        ornamentPrimary: "#d92b2b",
        ornamentSecondary: "#1b4db8",
        ornamentTertiary: "#f2b705",
        heroBg: "#ffffff",
        heroBorder: "#111111",
        heroAccent: "#d92b2b",
        heroTitle: "#111111",
        heroSubtitle: "#3f3f46",
        thesisBg: "#f7f5ee",
        thesisBorder: "#111111",
        thesisText: "#111111",
        badgeBg: "#111111",
        badgeBorder: "#111111",
        badgeText: "#ffffff",
        linkBadgeBg: "#eef2ff",
        linkBadgeBorder: "#1b4db8",
        linkBadgeText: "#153b8f",
        diagramBg: "#ffffff",
        diagramBorder: "#111111",
        diagramHeaderBg: "#ece9df",
        diagramTitle: "#111111",
        diagramMuted: "#3f3f46",
        arrowNeutral: "#18181b",
        edgeLabelBg: "#ffffff",
        edgeLabelText: "#111111",
        footerBg: "#e6e3d8",
        footerBorder: "#111111",
        footerText: "#111111",
        footerMuted: "#3f3f46",
        objective: {
          border: "#111111",
          cardBg: "#ffffff",
          headerBg: "#fde68a",
          quoteBg: "#f8f7f2",
          quoteBorder: "#111111",
          headerText: "#111111",
          bodyText: "#111111",
          mutedText: "#3f3f46",
          pillBg: "#d92b2b",
          pillText: "#ffffff",
        },
      };
    }
    if (mode === "synthwave") {
      return {
        theme: "synthwave",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: { type: 3 },
        canvasBg: "#0b0719",
        gridMinor: "#181036",
        gridMajor: "#2b1959",
        ornamentPrimary: "#00f0ff",
        ornamentSecondary: "#ff2a85",
        heroBg: "#140d2b",
        heroBorder: "#00f0ff",
        heroAccent: "#ff2a85",
        heroTitle: "#f8f5ff",
        heroSubtitle: "#c2b5e8",
        thesisBg: "#1c123b",
        thesisBorder: "#ff2a85",
        thesisText: "#f5f0ff",
        badgeBg: "#211545",
        badgeBorder: "#00f0ff",
        badgeText: "#e6fbff",
        linkBadgeBg: "#28134a",
        linkBadgeBorder: "#ff2a85",
        linkBadgeText: "#ffd1e6",
        diagramBg: "#110b24",
        diagramBorder: "#4e2f91",
        diagramHeaderBg: "#1b1238",
        diagramTitle: "#f8f5ff",
        diagramMuted: "#b9addb",
        arrowNeutral: "#00d9eb",
        edgeLabelBg: "#150e2e",
        edgeLabelText: "#f0ebff",
        footerBg: "#110a22",
        footerBorder: "#43277d",
        footerText: "#ede6ff",
        footerMuted: "#b3a5d6",
        objective: {
          border: "#ffb800",
          cardBg: "#1e132c",
          headerBg: "#2e1b3f",
          quoteBg: "#140c21",
          quoteBorder: "#d97706",
          headerText: "#ffe58f",
          bodyText: "#f8f2ff",
          mutedText: "#dfC896".toLowerCase(),
          pillBg: "#422352",
          pillText: "#ffe58f",
        },
      };
    }
    if (mode === "light") {
      return {
        theme: "light",
        excalidrawTheme: "light",
        isAtelier: false,
        cardRoundness: { type: 3 },
        canvasBg: "#f7f6f1",
        heroBg: "#ffffff",
        heroBorder: "#1e293b",
        heroAccent: "#334155",
        heroTitle: "#0f172a",
        heroSubtitle: "#475569",
        thesisBg: "#f1f5f9",
        thesisBorder: "#64748b",
        thesisText: "#1e293b",
        badgeBg: "#e2e8f0",
        badgeBorder: "#94a3b8",
        badgeText: "#1e293b",
        linkBadgeBg: "#eff6ff",
        linkBadgeBorder: "#3b82f6",
        linkBadgeText: "#1d4ed8",
        diagramBg: "#ffffff",
        diagramBorder: "#cbd5e1",
        diagramHeaderBg: "#f1f5f9",
        diagramTitle: "#0f172a",
        diagramMuted: "#475569",
        arrowNeutral: "#475569",
        edgeLabelBg: "#ffffff",
        edgeLabelText: "#334155",
        footerBg: "#efeee8",
        footerBorder: "#cbd5e1",
        footerText: "#334155",
        footerMuted: "#64748b",
        objective: {
          border: "#d97706",
          cardBg: "#fffbeb",
          headerBg: "#fef3c7",
          quoteBg: "#ffffff",
          quoteBorder: "#f59e0b",
          headerText: "#92400e",
          bodyText: "#1f2937",
          mutedText: "#78350f",
          pillBg: "#fde68a",
          pillText: "#78350f",
        },
      };
    }
    return {
      theme: "dark",
      excalidrawTheme: "dark",
      isAtelier: false,
      cardRoundness: { type: 3 },
      canvasBg: "#12151e",
      heroBg: "#1b2030",
      heroBorder: "#44506d",
      heroAccent: "#60a5fa",
      heroTitle: "#f8fafc",
      heroSubtitle: "#9aa8c2",
      thesisBg: "#232a3e",
      thesisBorder: "#56688f",
      thesisText: "#e8eef9",
      badgeBg: "#252c40",
      badgeBorder: "#4a5778",
      badgeText: "#cbd5e1",
      linkBadgeBg: "#1e2e4a",
      linkBadgeBorder: "#60a5fa",
      linkBadgeText: "#93c5fd",
      diagramBg: "#171c29",
      diagramBorder: "#38435e",
      diagramHeaderBg: "#20273a",
      diagramTitle: "#f1f5f9",
      diagramMuted: "#94a3b8",
      arrowNeutral: "#94a3b8",
      edgeLabelBg: "#1b2131",
      edgeLabelText: "#cbd5e1",
      footerBg: "#171b26",
      footerBorder: "#323b52",
      footerText: "#cbd5e1",
      footerMuted: "#8d9bb5",
      objective: {
        border: "#eab308",
        cardBg: "#231e12",
        headerBg: "#362c16",
        quoteBg: "#1c180f",
        quoteBorder: "#a16207",
        headerText: "#fde68a",
        bodyText: "#f5f0df",
        mutedText: "#d6c596",
        pillBg: "#4a3b18",
        pillText: "#fef08a",
      },
    };
  }

  function computeSlotPalette(slotHex, themeName) {
    const raw = validHex(slotHex, "#64748B");
    const mode = normalizeThemeName(themeName);
    const lum = relativeLuminance(raw);

    if (mode === "cyanotype") {
      // Harmonize slot pigment with chalk-cyan on Prussian drafting paper while preserving slot hue identity
      const border = lum < 0.20 ? mixHex(raw, "#bfe6ff", 0.42) : mixHex(raw, "#ccebff", 0.68);
      const cardBg = mixHex(border, "#0d3257", 0.11);
      const headerBg = mixHex(border, "#123f6d", 0.20);
      const quoteBg = "#092542";
      const quoteBorder = mixHex(border, "#27649b", 0.48);
      const headerText = ensureContrast(mixHex(border, "#ffffff", 0.28), headerBg, 5.2, "#071d33", "#f5fbff");
      const pillBg = mixHex(border, "#0f3861", 0.24);
      const pillText = ensureContrast("#f5fbff", pillBg, 4.8, "#071d33", "#f5fbff");
      return {
        accent: border,
        border,
        cardBg,
        headerBg,
        quoteBg,
        quoteBorder,
        headerText,
        bodyText: "#edf7ff",
        mutedText: "#b0daf7",
        pillBg,
        pillText,
      };
    }

    if (mode === "parchment") {
      // Translate slot hex into archival manuscript pigment with deep sepia legibility on warm vellum
      const border = lum > 0.72
        ? mixHex(raw, "#5c3a18", 0.38)
        : lum > 0.48
        ? mixHex(raw, "#4a2c11", 0.62)
        : mixHex(raw, "#3b230d", 0.78);
      const cardBg = lum > 0.92 ? "#fbf4e3" : mixHex(border, "#fcf6e8", 0.07);
      const headerBg = lum > 0.92 ? "#ede0c2" : mixHex(border, "#f2e5c9", 0.18);
      const quoteBg = "#fffdf7";
      const quoteBorder = mixHex(border, "#c9b38c", 0.52);
      const headerText = ensureContrast(mixHex(border, "#241608", 0.34), headerBg, 5.2, "#241608", "#fffdf7");
      const pillBg = mixHex(border, "#efe1c2", 0.22);
      const pillText = ensureContrast(headerText, pillBg, 4.8, "#241608", "#fffdf7");
      return {
        accent: border,
        border,
        cardBg,
        headerBg,
        quoteBg,
        quoteBorder,
        headerText,
        bodyText: "#241608",
        mutedText: "#593e22",
        pillBg,
        pillText,
      };
    }

    if (mode === "bauhaus") {
      // Stark modernist geometry: bold graphic border + crisp black ink + inverted counter pill
      const border = lum > 0.74
        ? mixHex(raw, "#111111", 0.42)
        : lum > 0.52
        ? mixHex(raw, "#111111", 0.68)
        : raw.toLowerCase();
      const cardBg = "#ffffff";
      const headerBg = lum > 0.90 ? "#eae7dc" : mixHex(raw, "#f7f5ee", 0.22);
      const quoteBg = "#f6f4ec";
      const quoteBorder = "#18181b";
      const headerText = ensureContrast("#111111", headerBg, 5.5, "#111111", "#ffffff");
      const pillBg = "#111111";
      const pillText = "#ffffff";
      return {
        accent: border,
        border,
        cardBg,
        headerBg,
        quoteBg,
        quoteBorder,
        headerText,
        bodyText: "#111111",
        mutedText: "#3f3f46",
        pillBg,
        pillText,
      };
    }

    if (mode === "synthwave") {
      // Luminous neon accents against midnight indigo slate
      const border = lum < 0.16 ? mixHex(raw, "#00f0ff", 0.46) : raw.toLowerCase();
      const cardBg = mixHex(border, "#140d2b", 0.11);
      const headerBg = mixHex(border, "#1d133d", 0.24);
      const quoteBg = "#0f0921";
      const quoteBorder = mixHex(border, "#352169", 0.48);
      const headerText = ensureContrast(mixHex(border, "#ffffff", 0.36), headerBg, 5.2, "#0b0719", "#f8f5ff");
      const pillBg = mixHex(border, "#170f33", 0.28);
      const pillText = ensureContrast("#f8f5ff", pillBg, 4.8, "#0b0719", "#f8f5ff");
      return {
        accent: border,
        border,
        cardBg,
        headerBg,
        quoteBg,
        quoteBorder,
        headerText,
        bodyText: "#f1ecff",
        mutedText: "#b8acd9",
        pillBg,
        pillText,
      };
    }

    if (mode === "light") {
      // Ensure borders & headers remain legible on warm paper even for #FFFFFF or bright yellow
      const border = lum > 0.72 ? mixHex(raw, "#334155", 0.44) : lum > 0.55 ? mixHex(raw, "#1e293b", 0.65) : raw.toLowerCase();
      const cardBg = lum > 0.92 ? "#f8fafc" : mixHex(raw, "#ffffff", 0.08);
      const headerBg = lum > 0.92 ? "#e2e8f0" : mixHex(raw, "#ffffff", 0.22);
      const quoteBg = "#ffffff";
      const quoteBorder = mixHex(border, "#cbd5e1", 0.55);
      let headerText = mixHex(raw, "#0f172a", 0.32);
      if (contrastRatio(headerText, headerBg) < 4.8) {
        headerText = "#0f172a";
      }
      const pillBg = mixHex(border, "#ffffff", 0.22);
      const pillText = contrastRatio(headerText, pillBg) >= 4.5 ? headerText : "#0f172a";
      return {
        accent: border,
        border,
        cardBg,
        headerBg,
        quoteBg,
        quoteBorder,
        headerText,
        bodyText: "#1e293b",
        mutedText: "#475569",
        pillBg,
        pillText,
      };
    }

    // Dark canvas: lift very dark user colors so borders & headings pop cleanly
    const border = lum < 0.14 ? mixHex(raw, "#cbd5e1", 0.45) : raw.toLowerCase();
    const cardBg = mixHex(border, "#181d29", 0.11);
    const headerBg = mixHex(border, "#1a202e", 0.24);
    const quoteBg = mixHex(border, "#131722", 0.07);
    const quoteBorder = mixHex(border, "#2b3347", 0.45);
    let headerText = mixHex(border, "#ffffff", 0.42);
    if (contrastRatio(headerText, headerBg) < 5.0) {
      headerText = "#f8fafc";
    }
    const pillBg = mixHex(border, "#12151e", 0.30);
    const pillText = contrastRatio("#f8fafc", pillBg) >= 4.5 ? "#f8fafc" : "#0f172a";
    return {
      accent: border,
      border,
      cardBg,
      headerBg,
      quoteBg,
      quoteBorder,
      headerText,
      bodyText: "#e6ebf4",
      mutedText: "#9aa6be",
      pillBg,
      pillText,
    };
  }

  // ── Pure-JS Deterministic Text Measurement & Word Wrapping ────────────────

  function estimateCharEm(ch) {
    if (!ch) return 0;
    const cp = ch.codePointAt(0);
    if (cp > 0x2000) {
      // CJK, emoji, wide symbols
      if (cp >= 0x2013 && cp <= 0x2022) return 0.72; // dashes, quotes, bullet
      return 1.12;
    }
    if (ch === " ") return 0.30;
    if ("ilIjtf|!.,:;'`".includes(ch)) return 0.34;
    if ("()[]{}-/\\1r".includes(ch)) return 0.42;
    if ("mw".includes(ch)) return 0.86;
    if ("MW".includes(ch)) return 0.94;
    if (ch >= "A" && ch <= "Z") return 0.70;
    if (ch >= "0" && ch <= "9") return 0.58;
    return 0.56;
  }

  function measureLineWidth(line, fontSize = 16) {
    const fs = Number(fontSize) || 16;
    let em = 0;
    for (const ch of Array.from(String(line || ""))) {
      em += estimateCharEm(ch);
    }
    // 1.06 safety factor prevents Excalidraw/SVG glyph clipping on wider system fonts
    return Math.ceil(em * fs * 1.06);
  }

  function sanitizeTextForExcalidraw(raw) {
    // Prevent lines starting with Markdown headings or ending with block-ref tokens from confusing Excalidraw's parsed mode
    return String(raw || "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((ln) => {
        let s = ln.replace(/^(\s*)(#{1,6}\s)/, "$1＃ ");
        s = s.replace(/\s+\^[A-Za-z0-9_-]+$/, "");
        return s;
      })
      .join("\n");
  }

  function wrapText(text, maxChars = 60) {
    const limit = Math.max(8, Math.floor(Number(maxChars) || 60));
    const paragraphs = sanitizeTextForExcalidraw(text).split("\n");
    const out = [];

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        out.push("");
        continue;
      }
      const words = trimmed.split(/\s+/);
      let cur = "";
      for (const word of words) {
        if (!cur) {
          if (word.length <= limit) {
            cur = word;
          } else {
            let rem = word;
            while (rem.length > limit) {
              out.push(rem.slice(0, limit - 1) + "-");
              rem = rem.slice(limit - 1);
            }
            cur = rem;
          }
          continue;
        }
        if (cur.length + 1 + word.length <= limit) {
          cur += " " + word;
        } else {
          out.push(cur);
          if (word.length <= limit) {
            cur = word;
          } else {
            let rem = word;
            while (rem.length > limit) {
              out.push(rem.slice(0, limit - 1) + "-");
              rem = rem.slice(limit - 1);
            }
            cur = rem;
          }
        }
      }
      if (cur) out.push(cur);
    }
    return out.length ? out : [""];
  }

  function wrapTextToWidth(text, maxWidthPx, fontSize = 16, { prefix = "", hangingIndent = "" } = {}) {
    const maxW = Math.max(60, Number(maxWidthPx) || 300);
    const fs = Number(fontSize) || 16;
    const paragraphs = sanitizeTextForExcalidraw(text).split("\n");
    const out = [];

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const rawLine = paragraphs[pIdx].trim();
      if (!rawLine) {
        out.push("");
        continue;
      }
      const firstLead = pIdx === 0 ? prefix : hangingIndent;
      const words = rawLine.split(/\s+/);
      let cur = firstLead;
      let hasWord = false;

      const pushBrokenWord = (word) => {
        const chars = Array.from(word);
        let chunk = hasWord ? "" : cur;
        for (const ch of chars) {
          if (measureLineWidth(chunk + ch, fs) > maxW && chunk.length > (hasWord ? 0 : cur.length)) {
            out.push(chunk);
            chunk = hangingIndent + ch;
            hasWord = true;
          } else {
            chunk += ch;
          }
        }
        cur = chunk;
        hasWord = true;
      };

      for (const word of words) {
        const candidate = hasWord ? cur + " " + word : cur + word;
        if (measureLineWidth(candidate, fs) <= maxW) {
          cur = candidate;
          hasWord = true;
        } else if (!hasWord) {
          pushBrokenWord(word);
        } else {
          out.push(cur);
          cur = hangingIndent;
          hasWord = false;
          if (measureLineWidth(cur + word, fs) <= maxW) {
            cur = cur + word;
            hasWord = true;
          } else {
            pushBrokenWord(word);
          }
        }
      }
      if (hasWord || cur) out.push(cur);
    }
    return out.length ? out : [""];
  }

  function measureTextBlock(lines, fontSize = 16, lineHeight = 1.32) {
    const arr = Array.isArray(lines) ? lines : String(lines || "").split("\n");
    const fs = Number(fontSize) || 16;
    const lh = Number(lineHeight) || 1.32;
    let maxW = 0;
    for (const ln of arr) {
      const w = measureLineWidth(ln, fs);
      if (w > maxW) maxW = w;
    }
    const h = Math.ceil(Math.max(1, arr.length) * fs * lh);
    return { width: Math.max(12, maxW), height: h, lines: arr };
  }

  function measureBoxHeight(lines, fontSize = 16, lineHeight = 1.32, padding = 16) {
    const blk = measureTextBlock(lines, fontSize, lineHeight);
    const padTop = typeof padding === "object" && padding ? Number(padding.top || 0) : Number(padding) || 0;
    const padBottom = typeof padding === "object" && padding ? Number(padding.bottom || 0) : Number(padding) || 0;
    return blk.height + padTop + padBottom;
  }

  // ── Deterministic Hash & Manual-Edit Guard ────────────────────────────────

  function fnv1a32(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  function computeContentHash(bodyStr) {
    const norm = String(bodyStr || "").replace(/\r\n?/g, "\n").trim();
    return fnv1a32(norm, 0x811c9dc5) + fnv1a32(norm, 0x9e3779b9);
  }

  function extractExcalidrawBodyForHash(markdownText) {
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const idx = norm.indexOf("# Excalidraw Data");
    return idx >= 0 ? norm.slice(idx).trim() : norm.trim();
  }

  function extractGeneratedHash(markdownText) {
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const fm = /^---\n([\s\S]*?)\n---/.exec(norm);
    if (!fm) return "";
    const m = /^tpt_generated_hash:\s*["']?([0-9a-f]{8,64})["']?\s*$/im.exec(fm[1]);
    return m ? m[1].toLowerCase() : "";
  }

  function isUntouchedAutoGenerated(markdownText) {
    const storedHash = extractGeneratedHash(markdownText);
    const actualHash = computeContentHash(extractExcalidrawBodyForHash(markdownText));
    return {
      hasHash: Boolean(storedHash),
      storedHash,
      actualHash,
      untouched: Boolean(storedHash) && storedHash === actualHash,
    };
  }

  // ── Link Normalization & Element Builders ─────────────────────────────────

  function normalizeExcalidrawLink(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const wiki = /^\[\[([^\]]+)\]\]$/.exec(s);
    if (wiki) {
      const target = wiki[1].split("|")[0].trim();
      return target ? `[[${target}]]` : null;
    }
    const md = /^\[[^\]]*\]\(([^)]+)\)$/.exec(s);
    if (md) {
      return md[1].trim() || null;
    }
    if (/^(?:zotero:|obsidian:|https?:)/i.test(s)) return s;
    // Bare vault path (e.g. folder/file.pdf#page=3 or notes/Paper.md)
    if (/\.(?:md|pdf)(?:#.*)?$/i.test(s) || s.includes("/")) {
      return `[[${s.replace(/\.md$/i, "")}]]`;
    }
    return s;
  }

  function createIdFactory(seedBase) {
    let state = (Number(seedBase) || 0x4a51c3d7) >>> 0;
    let counter = 0;
    const nextRand = () => {
      // Mulberry32 deterministic PRNG
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0);
    };
    const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    return {
      id(prefix = "e") {
        counter++;
        let suffix = "";
        for (let i = 0; i < 7; i++) {
          suffix += alpha[nextRand() % alpha.length];
        }
        return `${prefix}${counter.toString(36)}${suffix}`;
      },
      seed() {
        return nextRand() % 2000000000;
      },
      nonce() {
        return (nextRand() % 2000000000) + 1;
      },
    };
  }

  function createCanvasBuilder(themeName, seedBase) {
    const ids = createIdFactory(seedBase);
    const updatedTs = 1760000000000;
    const elements = [];
    const topLevelCards = [];
    const themeObj = getCanvasTheme(themeName);
    const defaultRoundness = themeObj.cardRoundness !== undefined ? themeObj.cardRoundness : { type: 3 };

    function addRect({
      x,
      y,
      width,
      height,
      strokeColor = "transparent",
      backgroundColor = "transparent",
      strokeWidth = 2,
      strokeStyle = "solid",
      fillStyle = "solid",
      roundness = defaultRoundness,
      opacity = 100,
      groupIds = [],
      link = null,
      boundElements = [],
      customData = undefined,
      topCardKind = "",
      locked = false,
    }) {
      const id = ids.id("r");
      const el = {
        id,
        type: "rectangle",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(2, Math.round(width)),
        height: Math.max(2, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor,
        fillStyle,
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity,
        groupIds: [...groupIds],
        frameId: null,
        roundness,
        seed: ids.seed(),
        version: 1,
        versionNonce: ids.nonce(),
        isDeleted: false,
        boundElements: [...boundElements],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: Boolean(locked),
      };
      if (customData || topCardKind) {
        el.customData = Object.assign(
          {},
          customData || {},
          topCardKind ? { tptRole: "top-card", tptKind: topCardKind } : {}
        );
      }
      elements.push(el);
      if (topCardKind) {
        topLevelCards.push({
          id: el.id,
          kind: topCardKind,
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        });
      }
      return el;
    }

    function addEllipse({
      x,
      y,
      width,
      height,
      strokeColor = "transparent",
      backgroundColor = "transparent",
      strokeWidth = 1.5,
      strokeStyle = "solid",
      fillStyle = "solid",
      opacity = 100,
      groupIds = [],
      customData = undefined,
    }) {
      const id = ids.id("e");
      const el = {
        id,
        type: "ellipse",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(4, Math.round(width)),
        height: Math.max(4, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor,
        fillStyle,
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity,
        groupIds: [...groupIds],
        frameId: null,
        roundness: { type: 2 },
        seed: ids.seed(),
        version: 1,
        versionNonce: ids.nonce(),
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: null,
        locked: false,
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addText({
      x,
      y,
      width,
      height,
      text,
      fontSize = 16,
      lineHeight = 1.32,
      strokeColor = "#e6ebf4",
      textAlign = "left",
      verticalAlign = "top",
      containerId = null,
      groupIds = [],
      link = null,
      customData = undefined,
    }) {
      const clean = sanitizeTextForExcalidraw(text);
      const id = ids.id("t");
      const el = {
        id,
        type: "text",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(8, Math.round(width)),
        height: Math.max(12, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 1,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        groupIds: [...groupIds],
        frameId: null,
        roundness: null,
        seed: ids.seed(),
        version: 1,
        versionNonce: ids.nonce(),
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: false,
        text: clean,
        rawText: clean,
        originalText: clean,
        fontSize,
        fontFamily: DEFAULT_FONT_FAMILY,
        textAlign,
        verticalAlign,
        containerId,
        autoResize: true,
        lineHeight,
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addBoundPill({
      x,
      y,
      width,
      height,
      text,
      fontSize = 13,
      lineHeight = 1.25,
      strokeColor,
      backgroundColor,
      textColor,
      strokeWidth = 1.5,
      groupIds = [],
      link = null,
      customData = undefined,
    }) {
      const padX = 12;
      const padY = 6;
      const lines = wrapTextToWidth(text, Math.max(40, width - padX * 2), fontSize);
      const blk = measureTextBlock(lines, fontSize, lineHeight);
      const boxW = Math.max(width, blk.width + padX * 2);
      const boxH = Math.max(height, blk.height + padY * 2);
      const rect = addRect({
        x,
        y,
        width: boxW,
        height: boxH,
        strokeColor,
        backgroundColor,
        strokeWidth,
        roundness: defaultRoundness,
        groupIds,
        link,
        customData,
      });
      const txtX = rect.x + Math.max(padX, Math.floor((rect.width - blk.width) / 2));
      const txtY = rect.y + Math.max(padY, Math.floor((rect.height - blk.height) / 2));
      const textCustom = {};
      if (customData && typeof customData === "object") {
        if (customData.tptParentCardId) textCustom.tptParentCardId = customData.tptParentCardId;
        if (customData.tptFontWeight) textCustom.tptFontWeight = customData.tptFontWeight;
        if (customData.tptSwatchColor) textCustom.tptSwatchColor = customData.tptSwatchColor;
        if (customData.tptSwatchRing) textCustom.tptSwatchRing = customData.tptSwatchRing;
      }
      const txt = addText({
        x: txtX,
        y: txtY,
        width: Math.min(blk.width, rect.width - padX * 2),
        height: Math.min(blk.height, rect.height - padY * 2),
        text: lines.join("\n"),
        fontSize,
        lineHeight,
        strokeColor: textColor,
        textAlign: "center",
        verticalAlign: "middle",
        containerId: rect.id,
        groupIds,
        link,
        customData: Object.keys(textCustom).length ? textCustom : undefined,
      });
      rect.boundElements.push({ id: txt.id, type: "text" });
      return { rect, text: txt };
    }

    function addArrow({
      startX,
      startY,
      endX,
      endY,
      curveOffsetX = 0,
      curveOffsetY = 0,
      strokeColor = "#94a3b8",
      strokeWidth = 2,
      strokeStyle = "solid",
      startRect = null,
      endRect = null,
      groupIds = [],
    }) {
      const dx = Math.round(endX - startX);
      const dy = Math.round(endY - startY);
      const points =
        curveOffsetX || curveOffsetY
          ? [
              [0, 0],
              [Math.round(dx / 2 + curveOffsetX), Math.round(dy / 2 + curveOffsetY)],
              [dx, dy],
            ]
          : [
              [0, 0],
              [dx, dy],
            ];
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const id = ids.id("a");
      const el = {
        id,
        type: "arrow",
        x: Math.round(startX),
        y: Math.round(startY),
        width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
        height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity: 92,
        groupIds: [...groupIds],
        frameId: null,
        roundness: { type: 2 },
        seed: ids.seed(),
        version: 1,
        versionNonce: ids.nonce(),
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: null,
        locked: false,
        points,
        lastCommittedPoint: null,
        startBinding: startRect ? { elementId: startRect.id, focus: 0, gap: 6 } : null,
        endBinding: endRect ? { elementId: endRect.id, focus: 0, gap: 6 } : null,
        startArrowhead: null,
        endArrowhead: "arrow",
        elbowed: false,
      };
      elements.push(el);
      if (startRect) startRect.boundElements.push({ id, type: "arrow" });
      if (endRect) endRect.boundElements.push({ id, type: "arrow" });
      return el;
    }

    return {
      ids,
      elements,
      topLevelCards,
      addRect,
      addEllipse,
      addText,
      addBoundPill,
      addArrow,
      theme: themeObj,
    };
  }

  // ── Section Spec Measurement & Rendering ──────────────────────────────────

  function buildZoteroSelectLink(input) {
    if (!input || !input.zoteroParentKey) return null;
    const lib = input.zoteroLibPath && /^groups\/\d+$/i.test(input.zoteroLibPath) ? input.zoteroLibPath : "library";
    return `zotero://select/${lib}/items/${String(input.zoteroParentKey).trim().toUpperCase()}`;
  }

  function buildHeroCard(builder, input, x, y, width) {
    const T = builder.theme;
    const gid = builder.ids.id("grp");
    const padX = 28;
    const padTop = 22;
    const padBottom = 24;
    const innerW = width - padX * 2;

    // Quick-jump header links
    const jumpLinks = [];
    if (input.sourceNotePath) {
      jumpLinks.push({ label: "📝 Source Note", link: normalizeExcalidrawLink(input.sourceNotePath) });
    }
    if (input.pdfPath) {
      jumpLinks.push({ label: "📄 Open PDF", link: normalizeExcalidrawLink(input.pdfPath) });
    }
    const zSel = buildZoteroSelectLink(input);
    if (zSel) {
      jumpLinks.push({ label: "📚 Open in Zotero", link: zSel });
    }

    const modeBadgeText =
      input.stats && input.stats.mode === "offline"
        ? "🎨 Offline Highlights Visual Book"
        : "🧠 Taxonomy Visual Book";
    const badgeH = 30;
    const badgeGap = 10;

    // Compute pill row wrapping if narrow (e.g., radial center hub)
    const leftBadgeW = measureLineWidth(modeBadgeText, 13) + 26;
    const linkPills = jumpLinks.map((jl) => ({
      label: jl.label,
      link: jl.link,
      w: measureLineWidth(jl.label, 13) + 26,
    }));
    const totalLinksW = linkPills.reduce((acc, p) => acc + p.w + badgeGap, 0);
    const pillsTwoRows = leftBadgeW + 16 + totalLinksW > innerW && linkPills.length > 0;
    const pillBlockH = pillsTwoRows ? badgeH * 2 + 10 : badgeH;

    // Title
    const titleFs = width >= 900 ? 30 : 25;
    const titleLines = wrapTextToWidth(input.title || "Untitled Visual Book", innerW, titleFs);
    const titleBlk = measureTextBlock(titleLines, titleFs, 1.24);

    // Subtitle / Metadata
    const subParts = [];
    if (input.subtitle) subParts.push(input.subtitle);
    if (input.citekey) subParts.push(`@${String(input.citekey).replace(/^@/, "")}`);
    if (input.dateISO) subParts.push(input.dateISO);
    const subText = subParts.join("  ·  ");
    const subLines = subText ? wrapTextToWidth(subText, innerW, 15) : [];
    const subBlk = subLines.length ? measureTextBlock(subLines, 15, 1.3) : null;

    // Optional Core Thesis Ribbon
    const thesisText = String(input.thesis || "").trim();
    const thesisPadX = 18;
    const thesisPadY = 12;
    const thesisLines = thesisText
      ? wrapTextToWidth(`✦ Core Thesis: ${thesisText}`, innerW - thesisPadX * 2, 16)
      : [];
    const thesisBlk = thesisLines.length ? measureTextBlock(thesisLines, 16, 1.35) : null;
    const thesisBoxH = thesisBlk ? thesisBlk.height + thesisPadY * 2 : 0;

    let totalH = padTop + pillBlockH + 16 + titleBlk.height;
    if (subBlk) totalH += 8 + subBlk.height;
    if (thesisBoxH) totalH += 16 + thesisBoxH;
    totalH += padBottom;

    const primaryLink = zSel || normalizeExcalidrawLink(input.sourceNotePath) || normalizeExcalidrawLink(input.pdfPath);
    const cardRect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: T.heroBorder,
      backgroundColor: T.heroBg,
      strokeWidth: 2.5,
      groupIds: [gid],
      topCardKind: "hero",
    });

    // Top accent rule inside hero banner
    if (T.theme === "bauhaus") {
      const wA = Math.floor((width - 4) * 0.46);
      const wB = Math.floor((width - 4) * 0.30);
      const wC = Math.max(8, width - 4 - wA - wB);
      builder.addRect({
        x: x + 2,
        y: y + 2,
        width: wA,
        height: 7,
        strokeColor: "transparent",
        backgroundColor: "#d92b2b",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      builder.addRect({
        x: x + 2 + wA,
        y: y + 2,
        width: wB,
        height: 7,
        strokeColor: "transparent",
        backgroundColor: "#f2b705",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      builder.addRect({
        x: x + 2 + wA + wB,
        y: y + 2,
        width: wC,
        height: 7,
        strokeColor: "transparent",
        backgroundColor: "#1b4db8",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    } else if (T.theme === "parchment") {
      builder.addRect({
        x: x + 2,
        y: y + 2,
        width: width - 4,
        height: 4,
        strokeColor: "transparent",
        backgroundColor: "#9e2a2b",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      builder.addRect({
        x: x + 2,
        y: y + 6,
        width: width - 4,
        height: 3,
        strokeColor: "transparent",
        backgroundColor: "#c59b27",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    } else if (T.theme === "synthwave") {
      builder.addRect({
        x: x + 2,
        y: y + 2,
        width: width - 4,
        height: 3,
        strokeColor: "transparent",
        backgroundColor: "#00f0ff",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      builder.addRect({
        x: x + 2,
        y: y + 5,
        width: width - 4,
        height: 3,
        strokeColor: "transparent",
        backgroundColor: "#ff2a85",
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    } else {
      builder.addRect({
        x: x + 2,
        y: y + 2,
        width: width - 4,
        height: 6,
        strokeColor: "transparent",
        backgroundColor: T.heroAccent,
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    }

    let curY = y + padTop;

    // Mode badge pill on left
    builder.addBoundPill({
      x: x + padX,
      y: curY,
      width: leftBadgeW,
      height: badgeH,
      text: modeBadgeText,
      fontSize: 13,
      strokeColor: T.badgeBorder,
      backgroundColor: T.badgeBg,
      textColor: T.badgeText,
      groupIds: [gid],
      customData: { tptFontWeight: "bold", tptSwatchColor: T.heroAccent },
    });

    // Quick-jump link pills on right (or second row if narrow)
    if (linkPills.length) {
      let px;
      let py;
      if (pillsTwoRows) {
        px = x + padX;
        py = curY + badgeH + 10;
      } else {
        px = x + width - padX - (totalLinksW - badgeGap);
        py = curY;
      }
      for (const p of linkPills) {
        if (px + p.w > x + width - padX + 1) break;
        builder.addBoundPill({
          x: px,
          y: py,
          width: p.w,
          height: badgeH,
          text: p.label,
          fontSize: 13,
          strokeColor: T.linkBadgeBorder,
          backgroundColor: T.linkBadgeBg,
          textColor: T.linkBadgeText,
          groupIds: [gid],
          link: p.link,
          customData: { tptFontWeight: "bold", tptSwatchColor: T.linkBadgeBorder },
        });
        px += p.w + badgeGap;
      }
    }

    curY += pillBlockH + 16;

    // Title text
    builder.addText({
      x: x + padX,
      y: curY,
      width: Math.min(titleBlk.width, innerW),
      height: titleBlk.height,
      text: titleLines.join("\n"),
      fontSize: titleFs,
      lineHeight: 1.24,
      strokeColor: T.heroTitle,
      groupIds: [gid],
      link: primaryLink,
      customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold" },
    });
    curY += titleBlk.height;

    if (subBlk) {
      curY += 8;
      builder.addText({
        x: x + padX,
        y: curY,
        width: Math.min(subBlk.width, innerW),
        height: subBlk.height,
        text: subLines.join("\n"),
        fontSize: 15,
        lineHeight: 1.3,
        strokeColor: T.heroSubtitle,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      curY += subBlk.height;
    }

    if (thesisBlk) {
      curY += 16;
      const thesisRect = builder.addRect({
        x: x + padX,
        y: curY,
        width: innerW,
        height: thesisBoxH,
        strokeColor: T.thesisBorder,
        backgroundColor: T.thesisBg,
        strokeWidth: 1.5,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
      builder.addText({
        x: thesisRect.x + thesisPadX,
        y: thesisRect.y + thesisPadY,
        width: Math.min(thesisBlk.width, innerW - thesisPadX * 2),
        height: thesisBlk.height,
        text: thesisLines.join("\n"),
        fontSize: 16,
        lineHeight: 1.35,
        strokeColor: T.thesisText,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    }

    return { rect: cardRect, height: totalH };
  }

  function buildDiagramCard(builder, diagram, slotMap, x, y, width) {
    const nodes = Array.isArray(diagram?.nodes) ? diagram.nodes.filter((n) => n && n.id && n.label).slice(0, 6) : [];
    if (nodes.length < 2) return null;
    const T = builder.theme;
    const gid = builder.ids.id("grp");
    const padX = 28;
    const padTop = 20;
    const padBottom = 26;
    const innerW = width - padX * 2;

    const titleText = `◈ ${diagram.title || "Conceptual Synthesis"}`;
    const titleLines = wrapTextToWidth(titleText, innerW, 18);
    const titleBlk = measureTextBlock(titleLines, 18, 1.25);

    const subText = String(diagram.subtitle || "").trim();
    const subLines = subText ? wrapTextToWidth(subText, innerW, 13) : [];
    const subBlk = subLines.length ? measureTextBlock(subLines, 13, 1.28) : null;

    const headerH = padTop + titleBlk.height + (subBlk ? 4 + subBlk.height : 0) + 14;

    // Choose 1 row (<= 4 nodes and wide enough) or 2 rows (5-6 nodes or narrow center hub)
    const maxPerRow = width < 820 ? Math.min(2, nodes.length) : nodes.length <= 4 ? nodes.length : Math.ceil(nodes.length / 2);
    const rows = [];
    for (let i = 0; i < nodes.length; i += maxPerRow) {
      rows.push(nodes.slice(i, i + maxPerRow));
    }

    const nodeGapX = width < 820 ? 72 : 84;
    const nodeGapY = rows.length >= 2 ? 124 : 96;
    const maxCols = Math.max(...rows.map((r) => r.length));
    const pillW = Math.min(320, Math.max(170, Math.floor((innerW - (maxCols - 1) * nodeGapX) / maxCols)));
    const pillPadX = 14;
    const pillPadY = 12;

    // Pre-measure every node pill height
    const measuredNodes = nodes.map((n) => {
      const slotObj =
        typeof n.slot === "object" && n.slot
          ? n.slot
          : slotMap.get(String(n.slot || "")) || null;
      const rawHex = slotObj ? validHex(slotObj.hex, "#64748B") : "#64748B";
      const slotPal = computeSlotPalette(rawHex, T.theme);
      const headLine = stripLeadingVisualGlyph(n.label) || String(n.label).trim();
      const fullText = n.sublabel ? `${headLine}\n${String(n.sublabel).trim()}` : headLine;
      const lines = wrapTextToWidth(fullText, pillW - pillPadX * 2, 14);
      const blk = measureTextBlock(lines, 14, 1.3);
      return {
        node: n,
        rawHex,
        pal: slotPal,
        lines,
        blk,
        width: pillW,
        height: Math.max(62, blk.height + pillPadY * 2),
      };
    });

    const rowHeights = rows.map((row) =>
      Math.max(...row.map((n) => measuredNodes.find((m) => m.node.id === n.id).height))
    );

    const validEdges = (Array.isArray(diagram.edges) ? diagram.edges : [])
      .filter((e) => e && e.from && e.to && e.from !== e.to && nodes.some((n) => n.id === e.from) && nodes.some((n) => n.id === e.to))
      .slice(0, 8);

    // Extra vertical space below bottom row if any same-row skip-node edge curves underneath
    let hasSkipArc = false;
    const posIndex = new Map();
    rows.forEach((row, rIdx) => row.forEach((n, cIdx) => posIndex.set(n.id, { row: rIdx, col: cIdx })));
    for (const e of validEdges) {
      const a = posIndex.get(e.from);
      const b = posIndex.get(e.to);
      if (a && b && a.row === b.row && Math.abs(a.col - b.col) > 1) hasSkipArc = true;
    }

    const contentH =
      rowHeights.reduce((a, b) => a + b, 0) +
      Math.max(0, rows.length - 1) * nodeGapY +
      (hasSkipArc ? 46 : 0);
    const totalH = headerH + 22 + contentH + padBottom;

    const frameRect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: T.diagramBorder,
      backgroundColor: T.diagramBg,
      strokeWidth: 2,
      groupIds: [gid],
      topCardKind: "diagram",
    });

    // Header band inside diagram frame
    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: width - 4,
      height: headerH - 2,
      strokeColor: "transparent",
      backgroundColor: T.diagramHeaderBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: frameRect.id },
    });

    builder.addText({
      x: x + padX,
      y: y + padTop,
      width: Math.min(titleBlk.width, innerW),
      height: titleBlk.height,
      text: titleLines.join("\n"),
      fontSize: 18,
      lineHeight: 1.25,
      strokeColor: T.diagramTitle,
      groupIds: [gid],
      customData: { tptParentCardId: frameRect.id, tptFontWeight: "bold", tptSwatchColor: T.heroAccent },
    });
    if (subBlk) {
      builder.addText({
        x: x + padX,
        y: y + padTop + titleBlk.height + 4,
        width: Math.min(subBlk.width, innerW),
        height: subBlk.height,
        text: subLines.join("\n"),
        fontSize: 13,
        lineHeight: 1.28,
        strokeColor: T.diagramMuted,
        groupIds: [gid],
        customData: { tptParentCardId: frameRect.id },
      });
    }

    // Place node pills centered in each row
    const nodeRectById = new Map();
    let rowY = y + headerH + 22;
    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      const rh = rowHeights[rIdx];
      const rowTotalW = row.length * pillW + (row.length - 1) * nodeGapX;
      let colX = x + Math.floor((width - rowTotalW) / 2);

      for (const n of row) {
        const m = measuredNodes.find((it) => it.node.id === n.id);
        const ny = rowY + Math.floor((rh - m.height) / 2);
        const nRect = builder.addRect({
          x: colX,
          y: ny,
          width: m.width,
          height: m.height,
          strokeColor: m.pal.border,
          backgroundColor: m.pal.headerBg,
          strokeWidth: 2,
          groupIds: [gid],
          customData: { tptParentCardId: frameRect.id, tptNodeId: n.id },
        });
        builder.addEllipse({
          x: nRect.x + 8,
          y: nRect.y + 8,
          width: 8,
          height: 8,
          strokeColor: m.pal.border,
          backgroundColor: m.rawHex,
          strokeWidth: 1,
          groupIds: [gid],
          customData: { tptParentCardId: frameRect.id, tptRole: "swatch-dot", tptExcalidrawOnly: true },
        });
        const txtX = nRect.x + Math.max(pillPadX, Math.floor((nRect.width - m.blk.width) / 2));
        const txtY = nRect.y + Math.max(pillPadY, Math.floor((nRect.height - m.blk.height) / 2));
        const nTxt = builder.addText({
          x: txtX,
          y: txtY,
          width: Math.min(m.blk.width, nRect.width - pillPadX * 2),
          height: Math.min(m.blk.height, nRect.height - pillPadY * 2),
          text: m.lines.join("\n"),
          fontSize: 14,
          lineHeight: 1.3,
          strokeColor: m.pal.headerText,
          textAlign: "center",
          verticalAlign: "middle",
          containerId: nRect.id,
          groupIds: [gid],
          customData: {
            tptParentCardId: frameRect.id,
            tptFirstLineBold: true,
            tptSwatchColor: m.rawHex,
            tptSwatchRing: m.pal.border,
          },
        });
        nRect.boundElements.push({ id: nTxt.id, type: "text" });
        nodeRectById.set(n.id, { rect: nRect, pal: m.pal, row: rIdx, col: posIndex.get(n.id).col });
        colX += pillW + nodeGapX;
      }
      rowY += rh + nodeGapY;
    }

    // Draw edges & non-overlapping labels cleanly
    const placedEdgeLabels = [];
    for (let eIdx = 0; eIdx < validEdges.length; eIdx++) {
      const edge = validEdges[eIdx];
      const fromInfo = nodeRectById.get(edge.from);
      const toInfo = nodeRectById.get(edge.to);
      if (!fromInfo || !toInfo) continue;

      const a = fromInfo.rect;
      const b = toInfo.rect;
      let sx, sy, ex, ey;
      let curveX = 0;
      let curveY = 0;
      let lblX, lblY;

      if (fromInfo.row === toInfo.row) {
        const rightDir = b.x > a.x;
        if (Math.abs(fromInfo.col - toInfo.col) === 1) {
          // Adjacent horizontal nodes
          sx = rightDir ? a.x + a.width + 4 : a.x - 4;
          sy = a.y + Math.floor(a.height / 2);
          ex = rightDir ? b.x - 4 : b.x + b.width + 4;
          ey = b.y + Math.floor(b.height / 2);
          lblX = Math.floor((sx + ex) / 2);
          lblY = sy - 22;
        } else {
          // Non-adjacent on same row: curve cleanly underneath to avoid crossing intermediate nodes
          sx = a.x + Math.floor(a.width / 2);
          sy = a.y + a.height + 4;
          ex = b.x + Math.floor(b.width / 2);
          ey = b.y + b.height + 4;
          curveY = 36 + (eIdx % 2) * 12;
          lblX = Math.floor((sx + ex) / 2);
          lblY = Math.max(sy, ey) + Math.floor(curveY * 0.56);
        }
      } else {
        // Cross-row edge (stagger diagonal label anchors so crossing X-edges never collide at center)
        const goingDown = b.y > a.y;
        sx = a.x + Math.floor(a.width / 2);
        sy = goingDown ? a.y + a.height + 4 : a.y - 4;
        ex = b.x + Math.floor(b.width / 2);
        ey = goingDown ? b.y - 4 : b.y + b.height + 4;
        const isDiagonal = fromInfo.col !== toInfo.col;
        const diagAnchors = [0.28, 0.72, 0.42, 0.58];
        const t = !isDiagonal
          ? 0.5
          : fromInfo.col < toInfo.col
          ? diagAnchors[eIdx % 2 === 0 ? 0 : 2]
          : diagAnchors[eIdx % 2 === 0 ? 1 : 3];
        lblX = Math.round(sx + (ex - sx) * t);
        lblY = Math.round(sy + (ey - sy) * t) - 8;
      }

      builder.addArrow({
        startX: sx,
        startY: sy,
        endX: ex,
        endY: ey,
        curveOffsetX: curveX,
        curveOffsetY: curveY,
        strokeColor: fromInfo.pal.border || T.arrowNeutral,
        strokeWidth: 2,
        startRect: a,
        endRect: b,
        groupIds: [gid],
      });

      const edgeLabel = String(edge.label || "").trim();
      if (edgeLabel) {
        const shortLbl = edgeLabel.length > 22 ? edgeLabel.slice(0, 19) + "…" : edgeLabel;
        const lw = Math.min(160, measureLineWidth(shortLbl, 11.5) + 10);
        const lh = Math.ceil(11.5 * 1.25);
        let lx = Math.max(x + 12, Math.min(x + width - 12 - lw, Math.round(lblX - lw / 2)));
        let ly = Math.max(y + headerH + 4, Math.min(y + totalH - 8 - lh, Math.round(lblY)));

        // De-collide against previously placed edge labels
        const overlapsPrev = (cx, cy) =>
          placedEdgeLabels.some(
            (p) => !(cx + lw + 4 <= p.x || p.x + p.w + 4 <= cx || cy + lh + 2 <= p.y || p.y + p.h + 2 <= cy)
          );
        for (let attempt = 0; attempt < 6 && overlapsPrev(lx, ly); attempt++) {
          const shift = (attempt % 2 === 0 ? 1 : -1) * (lh + 6) * (Math.floor(attempt / 2) + 1);
          const candY = Math.max(y + headerH + 4, Math.min(y + totalH - 8 - lh, ly + shift));
          if (!overlapsPrev(lx, candY)) {
            ly = candY;
            break;
          }
        }
        placedEdgeLabels.push({ x: lx, y: ly, w: lw, h: lh });

        // Crisp background mask pill behind edge labels so crossing arrows never strike through text
        builder.addRect({
          x: lx - 4,
          y: ly - 2,
          width: lw + 8,
          height: lh + 4,
          strokeColor: "transparent",
          backgroundColor: T.diagramBg,
          strokeWidth: 0,
          roundness: { type: 3 },
          groupIds: [gid],
          customData: { tptParentCardId: frameRect.id, tptEdgeLabelBg: true },
        });

        builder.addText({
          x: lx,
          y: ly,
          width: lw,
          height: lh,
          text: shortLbl,
          fontSize: 11.5,
          lineHeight: 1.25,
          strokeColor: T.edgeLabelText,
          textAlign: "center",
          groupIds: [gid],
          customData: { tptParentCardId: frameRect.id, tptEdgeLabel: true },
        });
      }
    }

    return { rect: frameRect, height: totalH };
  }

  function measureCategoryCardSpec(group, width, themeName, maxQuotesPerCard = 12) {
    const slot = group.slot || { num: "1", hex: "#FFD400", name: "Category", label: "", emoji: "●" };
    const pal = computeSlotPalette(slot.hex, themeName);
    const padLeft = 26; // leaves room for 6px accent bar + breathing room
    const padRight = 22;
    const innerW = width - padLeft - padRight;

    const allQuotes = Array.isArray(group.quotes) ? group.quotes : [];
    const shownQuotes = allQuotes.slice(0, maxQuotesPerCard);
    const hiddenQuoteCount = Math.max(0, allQuotes.length - shownQuotes.length);
    const takeaways = Array.isArray(group.takeaways) ? group.takeaways : [];

    // Header measurement (20px reserved on left for true-color circular dot)
    const countText = `${allQuotes.length || takeaways.length}`;
    const countPillW = Math.max(36, measureLineWidth(countText, 13) + 20);
    const dotReserve = 20;
    const titleAvailW = Math.max(80, innerW - countPillW - 14 - dotReserve);
    const headerTitle = stripLeadingVisualGlyph(slot.name || "Slot " + slot.num) || ("Slot " + slot.num);
    const headerTitleLines = wrapTextToWidth(headerTitle, titleAvailW, 19);
    const headerTitleBlk = measureTextBlock(headerTitleLines, 19, 1.22);

    const headerSub = String(slot.label || "").trim();
    const headerSubLines = headerSub ? wrapTextToWidth(headerSub, innerW, 13) : [];
    const headerSubBlk = headerSubLines.length ? measureTextBlock(headerSubLines, 13, 1.28) : null;

    const headerPadTop = 14;
    const headerPadBottom = 12;
    const headerH = headerPadTop + headerTitleBlk.height + (headerSubBlk ? 4 + headerSubBlk.height : 0) + headerPadBottom;

    let bodyH = 16; // top gap below header
    const takeawaySpecs = [];
    if (takeaways.length) {
      bodyH += 22; // section kicker
      for (const tw of takeaways) {
        const twText = typeof tw === "string" ? tw : String(tw?.text || "").trim();
        if (!twText) continue;
        const pageSuffix =
          typeof tw === "object" && Array.isArray(tw.links) && tw.links.length
            ? ` (${tw.links.map((l) => l.label || "p.").join(", ")})`
            : "";
        const lines = wrapTextToWidth(twText + pageSuffix, innerW, 15, { prefix: "▸ ", hangingIndent: "  " });
        const blk = measureTextBlock(lines, 15, 1.34);
        const firstLink =
          typeof tw === "object" && Array.isArray(tw.links) && tw.links[0] ? tw.links[0].url : null;
        takeawaySpecs.push({ lines, blk, link: firstLink });
        bodyH += blk.height + 8;
      }
      if (shownQuotes.length) bodyH += 8;
    }

    const quoteSpecs = [];
    const qPadX = 14;
    const qPadY = 10;
    const qInnerW = innerW - qPadX * 2;
    if (shownQuotes.length) {
      if (takeaways.length) bodyH += 22; // section kicker
      for (const q of shownQuotes) {
        const qText = String(q?.text || "").trim();
        if (!qText) continue;
        const pageSuffix = q.pageLabel ? `  — p. ${String(q.pageLabel).replace(/^p\.?\s*/i, "")}` : "";
        const qLines = wrapTextToWidth(`❝ “${qText}”${pageSuffix}`, qInnerW, 14);
        const qBlk = measureTextBlock(qLines, 14, 1.34);
        const reasonStr = String(q.reason || "").trim();
        const rLines = reasonStr ? wrapTextToWidth(`↳ ${reasonStr}`, qInnerW, 12.5) : [];
        const rBlk = rLines.length ? measureTextBlock(rLines, 12.5, 1.3) : null;
        const boxH = qPadY + qBlk.height + (rBlk ? 6 + rBlk.height : 0) + qPadY;
        quoteSpecs.push({
          qLines,
          qBlk,
          rLines,
          rBlk,
          boxH,
          link: q.linkUrl || null,
        });
        bodyH += boxH + 10;
      }
    }

    let moreBlk = null;
    let moreLines = [];
    if (hiddenQuoteCount > 0) {
      moreLines = wrapTextToWidth(`+ ${hiddenQuoteCount} additional passage(s) in source note`, innerW, 13);
      moreBlk = measureTextBlock(moreLines, 13, 1.25);
      bodyH += moreBlk.height + 8;
    }

    const totalH = Math.max(headerH + 40, headerH + bodyH + 14);

    return {
      slot,
      pal,
      width,
      height: totalH,
      padLeft,
      padRight,
      innerW,
      countText,
      countPillW,
      headerH,
      headerPadTop,
      headerTitleLines,
      headerTitleBlk,
      headerSubLines,
      headerSubBlk,
      takeawaySpecs,
      quoteSpecs,
      qPadX,
      qPadY,
      moreLines,
      moreBlk,
    };
  }

  function renderCategoryCard(builder, spec, x, y) {
    const gid = builder.ids.id("grp");
    const pal = spec.pal;
    const cardRect = builder.addRect({
      x,
      y,
      width: spec.width,
      height: spec.height,
      strokeColor: pal.border,
      backgroundColor: pal.cardBg,
      strokeWidth: 2,
      groupIds: [gid],
      topCardKind: "category",
      customData: { tptSlotNum: String(spec.slot.num || "") },
    });

    // Header band inside card
    builder.addRect({
      x: x + 8,
      y: y + 2,
      width: spec.width - 10,
      height: spec.headerH - 2,
      strokeColor: "transparent",
      backgroundColor: pal.headerBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    // Left color accent bar strictly inside card
    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: 6,
      height: spec.height - 4,
      strokeColor: "transparent",
      backgroundColor: pal.border,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    // True-color vector circular swatch dot + Header title
    builder.addEllipse({
      x: x + spec.padLeft,
      y: y + spec.headerPadTop + 5,
      width: 12,
      height: 12,
      strokeColor: pal.border,
      backgroundColor: validHex(spec.slot.hex, pal.border),
      strokeWidth: 1.4,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id, tptRole: "swatch-dot" },
    });
    builder.addText({
      x: x + spec.padLeft + 20,
      y: y + spec.headerPadTop,
      width: Math.min(spec.headerTitleBlk.width, Math.max(80, spec.innerW - spec.countPillW - 34)),
      height: spec.headerTitleBlk.height,
      text: spec.headerTitleLines.join("\n"),
      fontSize: 19,
      lineHeight: 1.22,
      strokeColor: pal.headerText,
      groupIds: [gid],
      customData: {
        tptParentCardId: cardRect.id,
        tptFontWeight: "bold",
      },
    });

    // Count pill on right of header
    builder.addBoundPill({
      x: x + spec.width - spec.padRight - spec.countPillW,
      y: y + spec.headerPadTop - 2,
      width: spec.countPillW,
      height: 26,
      text: spec.countText,
      fontSize: 13,
      strokeColor: pal.border,
      backgroundColor: pal.pillBg,
      textColor: pal.pillText,
      strokeWidth: 1,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold" },
    });

    // Optional semantic label subtitle
    if (spec.headerSubBlk) {
      builder.addText({
        x: x + spec.padLeft,
        y: y + spec.headerPadTop + spec.headerTitleBlk.height + 4,
        width: Math.min(spec.headerSubBlk.width, spec.innerW),
        height: spec.headerSubBlk.height,
        text: spec.headerSubLines.join("\n"),
        fontSize: 13,
        lineHeight: 1.28,
        strokeColor: pal.mutedText,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    }

    let curY = y + spec.headerH + 16;

    // Takeaways
    if (spec.takeawaySpecs.length) {
      builder.addText({
        x: x + spec.padLeft,
        y: curY,
        width: Math.min(measureLineWidth("KEY TAKEAWAYS", 11.5), spec.innerW),
        height: 16,
        text: "KEY TAKEAWAYS",
        fontSize: 11.5,
        lineHeight: 1.2,
        strokeColor: pal.headerText,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold" },
      });
      curY += 22;
      for (const tw of spec.takeawaySpecs) {
        builder.addText({
          x: x + spec.padLeft,
          y: curY,
          width: Math.min(tw.blk.width, spec.innerW),
          height: tw.blk.height,
          text: tw.lines.join("\n"),
          fontSize: 15,
          lineHeight: 1.34,
          strokeColor: pal.bodyText,
          groupIds: [gid],
          link: tw.link,
          customData: { tptParentCardId: cardRect.id },
        });
        curY += tw.blk.height + 8;
      }
      if (spec.quoteSpecs.length) curY += 8;
    }

    // Clickable Quote Sub-Cards
    if (spec.quoteSpecs.length) {
      if (spec.takeawaySpecs.length) {
        builder.addText({
          x: x + spec.padLeft,
          y: curY,
          width: Math.min(measureLineWidth("ANCHORED PASSAGES", 11.5), spec.innerW),
          height: 16,
          text: "ANCHORED PASSAGES",
          fontSize: 11.5,
          lineHeight: 1.2,
          strokeColor: pal.headerText,
          groupIds: [gid],
          customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold" },
        });
        curY += 22;
      }
      for (const q of spec.quoteSpecs) {
        const qGid = builder.ids.id("q");
        const qRect = builder.addRect({
          x: x + spec.padLeft,
          y: curY,
          width: spec.innerW,
          height: q.boxH,
          strokeColor: pal.quoteBorder,
          backgroundColor: pal.quoteBg,
          strokeWidth: 1,
          groupIds: [gid, qGid],
          link: q.link,
          customData: { tptParentCardId: cardRect.id, tptSubCard: "quote" },
        });
        builder.addText({
          x: qRect.x + spec.qPadX,
          y: qRect.y + spec.qPadY,
          width: Math.min(q.qBlk.width, spec.innerW - spec.qPadX * 2),
          height: q.qBlk.height,
          text: q.qLines.join("\n"),
          fontSize: 14,
          lineHeight: 1.34,
          strokeColor: pal.bodyText,
          groupIds: [gid, qGid],
          link: q.link,
          customData: { tptParentCardId: cardRect.id, tptQuoteRectId: qRect.id },
        });
        if (q.rBlk) {
          builder.addText({
            x: qRect.x + spec.qPadX,
            y: qRect.y + spec.qPadY + q.qBlk.height + 6,
            width: Math.min(q.rBlk.width, spec.innerW - spec.qPadX * 2),
            height: q.rBlk.height,
            text: q.rLines.join("\n"),
            fontSize: 12.5,
            lineHeight: 1.3,
            strokeColor: pal.mutedText,
            groupIds: [gid, qGid],
            link: q.link,
            customData: { tptParentCardId: cardRect.id, tptQuoteRectId: qRect.id },
          });
        }
        curY += q.boxH + 10;
      }
    }

    if (spec.moreBlk) {
      builder.addText({
        x: x + spec.padLeft,
        y: curY,
        width: Math.min(spec.moreBlk.width, spec.innerW),
        height: spec.moreBlk.height,
        text: spec.moreLines.join("\n"),
        fontSize: 13,
        lineHeight: 1.25,
        strokeColor: pal.mutedText,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id },
      });
    }

    return { rect: cardRect, height: spec.height, pal };
  }

  function resolveObjectivePalette(projectConnections, themeObj) {
    const customHex = validHex(projectConnections && projectConnections.color, "");
    if (!customHex) return themeObj.objective;
    const sp = computeSlotPalette(customHex, themeObj.theme);
    return {
      border: sp.border,
      cardBg: sp.cardBg,
      headerBg: sp.headerBg,
      headerText: sp.headerText,
      bodyText: sp.bodyText,
      quoteBg: sp.quoteBg,
      quoteBorder: sp.quoteBorder,
      pillBg: sp.pillBg,
      pillText: sp.pillText,
      rawHex: customHex,
    };
  }

  function getProjectConnectionsList(input) {
    if (Array.isArray(input && input.projectConnectionsList) && input.projectConnectionsList.length) {
      return input.projectConnectionsList.filter((p) => p && Array.isArray(p.items) && p.items.length);
    }
    if (input && input.projectConnections && Array.isArray(input.projectConnections.items) && input.projectConnections.items.length) {
      return [input.projectConnections];
    }
    return [];
  }

  function buildProjectConnectionsCard(builder, projectConnections, x, y, width) {
    const items = Array.isArray(projectConnections?.items)
      ? projectConnections.items.filter((it) => it && String(it.text || "").trim())
      : [];
    if (!items.length) return null;

    const pal = resolveObjectivePalette(projectConnections, builder.theme);
    const isParchment = builder.theme.theme === "parchment";
    const gid = builder.ids.id("grp");
    const padLeft = 28;
    const padRight = 24;
    const innerW = width - padLeft - padRight;
    const titleOffsetLeft = isParchment ? 26 : 0;

    const projectTitle = String(projectConnections.projectTitle || "Research Objectives").trim();
    const headerTitle = `🎯 Why It Matters — ${projectTitle}`;
    const countText = `${items.length} lens${items.length === 1 ? "" : "es"}`;
    const countPillW = measureLineWidth(countText, 13) + 22;
    const titleLines = wrapTextToWidth(headerTitle, innerW - countPillW - 16 - titleOffsetLeft, 19);
    const titleBlk = measureTextBlock(titleLines, 19, 1.22);
    const headerPadTop = 14;
    const headerH = headerPadTop + titleBlk.height + 14;

    const rowPadX = 16;
    const rowPadY = 10;
    const rowInnerW = innerW - rowPadX * 2;
    const rowSpecs = [];
    let bodyH = 16;

    for (const it of items) {
      const lensLabel = String(it.lens || "Project Lens").trim().toUpperCase();
      const linksArr = Array.isArray(it.links) ? it.links : [];
      const pageSuffix = linksArr.length
        ? ` (${linksArr.map((l) => (typeof l === "string" ? l : l.label || "p.")).join(", ")})`
        : "";
      const firstUrl = linksArr.length
        ? (typeof linksArr[0] === "string" ? null : linksArr[0].url || null)
        : null;
      const lines = wrapTextToWidth(`★ ${lensLabel} — ${String(it.text).trim()}${pageSuffix}`, rowInnerW, 15);
      const blk = measureTextBlock(lines, 15, 1.34);
      const boxH = blk.height + rowPadY * 2;
      rowSpecs.push({ lines, blk, boxH, link: firstUrl });
      bodyH += boxH + 10;
    }

    const totalH = headerH + bodyH + 12;
    const cardRect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: pal.border,
      backgroundColor: pal.cardBg,
      strokeWidth: 2.5,
      groupIds: [gid],
      topCardKind: "project-connections",
    });

    // Header band
    builder.addRect({
      x: x + 8,
      y: y + 2,
      width: width - 10,
      height: headerH - 2,
      strokeColor: "transparent",
      backgroundColor: pal.headerBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    // Left gold accent bar
    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: 6,
      height: totalH - 4,
      strokeColor: "transparent",
      backgroundColor: pal.border,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    if (isParchment) {
      // Concentric gold-leaf & vermilion illuminated objective medallion
      builder.addEllipse({
        x: x + padLeft,
        y: y + headerPadTop + 2,
        width: 18,
        height: 18,
        strokeColor: "#8c620a",
        backgroundColor: "#f2cd5c",
        strokeWidth: 1.6,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptRole: "gold-medallion" },
      });
      builder.addEllipse({
        x: x + padLeft + 5,
        y: y + headerPadTop + 7,
        width: 8,
        height: 8,
        strokeColor: "#8c620a",
        backgroundColor: "#9e2a2b",
        strokeWidth: 0.9,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptRole: "gold-medallion-core" },
      });
    }

    builder.addText({
      x: x + padLeft + titleOffsetLeft,
      y: y + headerPadTop,
      width: Math.min(titleBlk.width, innerW - countPillW - 16 - titleOffsetLeft),
      height: titleBlk.height,
      text: titleLines.join("\n"),
      fontSize: 19,
      lineHeight: 1.22,
      strokeColor: pal.headerText,
      groupIds: [gid],
      customData: isParchment
        ? {
            tptParentCardId: cardRect.id,
            tptFontWeight: "bold",
          }
        : {
            tptParentCardId: cardRect.id,
            tptFontWeight: "bold",
            tptSwatchColor: pal.border,
            tptSwatchRing: pal.headerText,
          },
    });

    builder.addBoundPill({
      x: x + width - padRight - countPillW,
      y: y + headerPadTop - 2,
      width: countPillW,
      height: 26,
      text: countText,
      fontSize: 13,
      strokeColor: pal.border,
      backgroundColor: pal.pillBg,
      textColor: pal.pillText,
      strokeWidth: 1,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold" },
    });

    let curY = y + headerH + 16;
    for (const r of rowSpecs) {
      const rGid = builder.ids.id("obj");
      const rRect = builder.addRect({
        x: x + padLeft,
        y: curY,
        width: innerW,
        height: r.boxH,
        strokeColor: pal.quoteBorder,
        backgroundColor: pal.quoteBg,
        strokeWidth: 1,
        groupIds: [gid, rGid],
        link: r.link,
        customData: { tptParentCardId: cardRect.id, tptSubCard: "objective" },
      });
      builder.addText({
        x: rRect.x + rowPadX,
        y: rRect.y + rowPadY,
        width: Math.min(r.blk.width, rowInnerW),
        height: r.blk.height,
        text: r.lines.join("\n"),
        fontSize: 15,
        lineHeight: 1.34,
        strokeColor: pal.bodyText,
        groupIds: [gid, rGid],
        link: r.link,
        customData: { tptParentCardId: cardRect.id, tptQuoteRectId: rRect.id },
      });
      curY += r.boxH + 10;
    }

    return { rect: cardRect, height: totalH };
  }

  function buildTaxonomyKeyCard(builder, slots, x, y, width) {
    const list = (Array.isArray(slots) ? slots : []).filter((s) => s && s.enabled !== false && (s.name || s.label));
    if (!list.length) return null;
    const T = builder.theme;
    const gid = builder.ids.id("grp");
    const padX = 24;
    const padTop = 16;
    const padBottom = 18;
    const innerW = width - padX * 2;

    const headText = "🎨 Color Taxonomy Key";
    const headLines = wrapTextToWidth(headText, innerW, 16);
    const headBlk = measureTextBlock(headLines, 16, 1.25);

    const cols = width >= 1500 ? 3 : width >= 960 ? 2 : 1;
    const gapX = 14;
    const gapY = 10;
    const itemW = Math.floor((innerW - (cols - 1) * gapX) / cols);
    const itemPadX = 12;
    const itemPadY = 8;

    const specs = list.map((s) => {
      const hex = validHex(s.hex, "#64748B");
      const pal = computeSlotPalette(hex, T.theme);
      const cleanName = stripLeadingVisualGlyph(s.name || "Slot " + s.num) || ("Slot " + s.num);
      const titleLine = `${cleanName} (${hex})`;
      const fullTxt = s.label ? `${titleLine}\n${String(s.label).trim()}` : titleLine;
      const lines = wrapTextToWidth(fullTxt, Math.max(60, itemW - itemPadX * 2 - 20), 12.5);
      const blk = measureTextBlock(lines, 12.5, 1.28);
      return { slot: s, hex, pal, lines, blk, h: Math.max(42, blk.height + itemPadY * 2) };
    });

    const rows = [];
    for (let i = 0; i < specs.length; i += cols) {
      rows.push(specs.slice(i, i + cols));
    }
    const rowHs = rows.map((r) => Math.max(...r.map((it) => it.h)));
    const gridH = rowHs.reduce((a, b) => a + b, 0) + Math.max(0, rows.length - 1) * gapY;
    const totalH = padTop + headBlk.height + 12 + gridH + padBottom;

    const cardRect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: T.footerBorder,
      backgroundColor: T.diagramBg,
      strokeWidth: 1.5,
      groupIds: [gid],
      topCardKind: "taxonomy-key",
    });

    builder.addText({
      x: x + padX,
      y: y + padTop,
      width: Math.min(headBlk.width, innerW),
      height: headBlk.height,
      text: headLines.join("\n"),
      fontSize: 16,
      lineHeight: 1.25,
      strokeColor: T.diagramTitle,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id, tptFontWeight: "bold", tptSwatchColor: T.heroAccent },
    });

    let curY = y + padTop + headBlk.height + 12;
    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      const row = rows[rIdx];
      const rh = rowHs[rIdx];
      for (let cIdx = 0; cIdx < row.length; cIdx++) {
        const it = row[cIdx];
        const ix = x + padX + cIdx * (itemW + gapX);
        const pillRect = builder.addRect({
          x: ix,
          y: curY,
          width: itemW,
          height: rh,
          strokeColor: it.pal.border,
          backgroundColor: it.pal.cardBg,
          strokeWidth: 1.2,
          groupIds: [gid],
          customData: { tptParentCardId: cardRect.id, tptSubCard: "key-item" },
        });
        builder.addEllipse({
          x: pillRect.x + itemPadX,
          y: pillRect.y + itemPadY + 3,
          width: 10,
          height: 10,
          strokeColor: it.pal.border,
          backgroundColor: it.hex,
          strokeWidth: 1.2,
          groupIds: [gid],
          customData: { tptParentCardId: cardRect.id, tptRole: "swatch-dot" },
        });
        builder.addText({
          x: pillRect.x + itemPadX + 16,
          y: pillRect.y + itemPadY,
          width: Math.min(it.blk.width, Math.max(40, itemW - itemPadX * 2 - 16)),
          height: it.blk.height,
          text: it.lines.join("\n"),
          fontSize: 12.5,
          lineHeight: 1.28,
          strokeColor: it.pal.bodyText,
          groupIds: [gid],
          customData: {
            tptParentCardId: cardRect.id,
            tptFirstLineBold: true,
          },
        });
      }
      curY += rh + gapY;
    }
    return { rect: cardRect, height: totalH };
  }

  function buildObjectiveBriefCard(builder, profile, x, y, width) {
    if (!profile || typeof profile !== "object") return null;
    const goal = String(profile.objective || "").trim();
    const brief = String(profile.contextBrief || "").trim();
    const lensEntries = Array.isArray(profile.lensEntries) && profile.lensEntries.length
      ? profile.lensEntries
      : (Array.isArray(profile.lenses) ? profile.lenses.map((n) => ({ name: String(n), description: "" })) : []);
    if (!goal && !brief && !lensEntries.length) return null;

    const T = builder.theme;
    const isParchment = T.theme === "parchment";
    const hex = validHex(profile.color, "#FFD400");
    const pal = computeSlotPalette(hex, T.theme);
    const gid = builder.ids.id("grp");
    const padLeft = 28;
    const padRight = 24;
    const innerW = width - padLeft - padRight;
    const titleOffsetLeft = isParchment ? 26 : 0;

    const titleText = `📋 Research Objective Brief — ${String(profile.name || "Research Objective").trim()}`;
    const titleLines = wrapTextToWidth(titleText, innerW - titleOffsetLeft, 18);
    const titleBlk = measureTextBlock(titleLines, 18, 1.25);
    const headerH = 16 + titleBlk.height + 14;

    const sections = [];
    if (goal) {
      const gl = wrapTextToWidth(`Goal: ${goal}`, innerW, 14);
      sections.push({ lines: gl, blk: measureTextBlock(gl, 14, 1.32), fontSize: 14, color: pal.headerText, boldFirst: true });
    }
    if (brief) {
      const bl = wrapTextToWidth(brief.replace(/\r?\n+/g, " "), innerW, 13.5);
      sections.push({ lines: bl, blk: measureTextBlock(bl, 13.5, 1.34), fontSize: 13.5, color: pal.bodyText, boldFirst: false });
    }
    if (lensEntries.length) {
      const lensText = lensEntries
        .map((l) => (l.description ? `• ${l.name}: ${l.description}` : `• ${l.name}`))
        .join("\n");
      const ll = wrapTextToWidth(lensText, innerW, 13, "  ");
      sections.push({ lines: ll, blk: measureTextBlock(ll, 13, 1.32), fontSize: 13, color: pal.mutedText, boldFirst: false });
    }
    const sources = Array.isArray(profile.sources) ? profile.sources.map((s) => s && (s.title || s.path || s.key)).filter(Boolean) : [];
    if (sources.length) {
      const sl = wrapTextToWidth(`Context Sources: ${sources.join(" · ")}`, innerW, 12);
      sections.push({ lines: sl, blk: measureTextBlock(sl, 12, 1.28), fontSize: 12, color: pal.mutedText, boldFirst: false });
    }

    const bodyH = sections.reduce((sum, s, i) => sum + s.blk.height + (i > 0 ? 10 : 0), 0);
    const totalH = headerH + 14 + bodyH + 20;

    const cardRect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: pal.border,
      backgroundColor: pal.cardBg,
      strokeWidth: 2,
      groupIds: [gid],
      topCardKind: "objective-brief",
    });

    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: width - 4,
      height: headerH - 2,
      strokeColor: "transparent",
      backgroundColor: pal.headerBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: 6,
      height: totalH - 4,
      strokeColor: "transparent",
      backgroundColor: pal.border,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: cardRect.id },
    });

    if (isParchment) {
      builder.addEllipse({
        x: x + padLeft,
        y: y + 17,
        width: 18,
        height: 18,
        strokeColor: "#8c620a",
        backgroundColor: "#f2cd5c",
        strokeWidth: 1.6,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptRole: "gold-medallion" },
      });
      builder.addEllipse({
        x: x + padLeft + 5,
        y: y + 22,
        width: 8,
        height: 8,
        strokeColor: "#8c620a",
        backgroundColor: "#9e2a2b",
        strokeWidth: 0.9,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptRole: "gold-medallion-core" },
      });
    }

    builder.addText({
      x: x + padLeft + titleOffsetLeft,
      y: y + 16,
      width: Math.min(titleBlk.width, innerW - titleOffsetLeft),
      height: titleBlk.height,
      text: titleLines.join("\n"),
      fontSize: 18,
      lineHeight: 1.25,
      strokeColor: pal.headerText,
      groupIds: [gid],
      customData: isParchment
        ? {
            tptParentCardId: cardRect.id,
            tptFontWeight: "bold",
          }
        : {
            tptParentCardId: cardRect.id,
            tptFontWeight: "bold",
            tptSwatchColor: hex,
            tptSwatchRing: pal.headerText,
          },
    });

    let curY = y + headerH + 14;
    for (const sec of sections) {
      builder.addText({
        x: x + padLeft,
        y: curY,
        width: Math.min(sec.blk.width, innerW),
        height: sec.blk.height,
        text: sec.lines.join("\n"),
        fontSize: sec.fontSize,
        lineHeight: 1.32,
        strokeColor: sec.color,
        groupIds: [gid],
        customData: { tptParentCardId: cardRect.id, tptFirstLineBold: sec.boldFirst },
      });
      curY += sec.blk.height + 10;
    }

    return { rect: cardRect, height: totalH };
  }

  function buildFooterCard(builder, input, x, y, width) {
    const T = builder.theme;
    const gid = builder.ids.id("grp");
    const padX = 28;
    const padY = 16;
    const innerW = width - padX * 2;

    const citationStr = String(input.citation || "").trim();
    const citeLines = citationStr ? wrapTextToWidth(`📚 ${citationStr}`, innerW, 14) : [];
    const citeBlk = citeLines.length ? measureTextBlock(citeLines, 14, 1.3) : null;

    const st = input.stats || {};
    const metaParts = [];
    if (st.mode === "offline") {
      metaParts.push("Offline Highlights Mode (Zero AI)");
      if (typeof st.verified === "number") metaParts.push(`${st.verified} passages`);
    } else {
      if (typeof st.verified === "number") metaParts.push(`Verified verbatim: ${st.verified}`);
      if (typeof st.skipped === "number") metaParts.push(`Dropped unverified: ${st.skipped}`);
      if (typeof st.pagesScanned === "number" && st.pagesScanned > 0) metaParts.push(`Pages scanned: ${st.pagesScanned}`);
      if (input.modelLabel) metaParts.push(`Model: ${input.modelLabel}`);
    }
    if (input.dateISO) metaParts.push(`Generated: ${input.dateISO}`);
    metaParts.push("Verify print page numbers before citing");

    const metaLines = wrapTextToWidth(metaParts.join("  ·  "), innerW, 13);
    const metaBlk = measureTextBlock(metaLines, 13, 1.3);

    const totalH = padY + (citeBlk ? citeBlk.height + 8 : 0) + metaBlk.height + padY;
    const footerLink = buildZoteroSelectLink(input) || normalizeExcalidrawLink(input.sourceNotePath) || normalizeExcalidrawLink(input.pdfPath);

    const rect = builder.addRect({
      x,
      y,
      width,
      height: totalH,
      strokeColor: T.footerBorder,
      backgroundColor: T.footerBg,
      strokeWidth: 1.5,
      groupIds: [gid],
      link: footerLink,
      topCardKind: "footer",
    });

    let curY = y + padY;
    if (citeBlk) {
      builder.addText({
        x: x + padX,
        y: curY,
        width: Math.min(citeBlk.width, innerW),
        height: citeBlk.height,
        text: citeLines.join("\n"),
        fontSize: 14,
        lineHeight: 1.3,
        strokeColor: T.footerText,
        groupIds: [gid],
        link: footerLink,
        customData: { tptParentCardId: rect.id },
      });
      curY += citeBlk.height + 8;
    }

    builder.addText({
      x: x + padX,
      y: curY,
      width: Math.min(metaBlk.width, innerW),
      height: metaBlk.height,
      text: metaLines.join("\n"),
      fontSize: 13,
      lineHeight: 1.3,
      strokeColor: T.footerMuted,
      groupIds: [gid],
      link: footerLink,
      customData: { tptParentCardId: rect.id },
    });

    return { rect, height: totalH };
  }

  // ── 3 Selectable Topologies: bento | radial | flow ────────────────────────

  function layoutBento(builder, input, groups, slotMap, opts) {
    const W = 1920;
    const G = 32;
    let curY = 0;

    const hero = buildHeroCard(builder, input, 0, curY, W);
    curY += hero.height + G;

    if (input.diagram) {
      const diag = buildDiagramCard(builder, input.diagram, slotMap, 0, curY, W);
      if (diag) curY += diag.height + G;
    }

    if (groups.length === 1) {
      const spec = measureCategoryCardSpec(groups[0], W, builder.theme.theme, opts.maxQuotesPerCard);
      renderCategoryCard(builder, spec, 0, curY);
      curY += spec.height + G;
    } else if (groups.length > 1) {
      const colW = Math.floor((W - G) / 2);
      const colX = [0, colW + G];
      const colY = [curY, curY];
      for (const grp of groups) {
        const spec = measureCategoryCardSpec(grp, colW, builder.theme.theme, opts.maxQuotesPerCard);
        const col = colY[0] <= colY[1] ? 0 : 1;
        renderCategoryCard(builder, spec, colX[col], colY[col]);
        colY[col] += spec.height + G;
      }
      curY = Math.max(colY[0], colY[1]);
    }

    for (const pc of getProjectConnectionsList(input)) {
      const obj = buildProjectConnectionsCard(builder, pc, 0, curY, W);
      if (obj) curY += obj.height + G;
    }

    if (opts.includeObjectiveBrief && Array.isArray(input.objectiveBriefs)) {
      for (const prof of input.objectiveBriefs) {
        const ob = buildObjectiveBriefCard(builder, prof, 0, curY, W);
        if (ob) curY += ob.height + G;
      }
    }

    if (opts.includeTaxonomyKey) {
      const keySlots = Array.isArray(input.taxonomyKeySlots) && input.taxonomyKeySlots.length
        ? input.taxonomyKeySlots
        : groups.map((g) => g.slot).filter(Boolean);
      const tk = buildTaxonomyKeyCard(builder, keySlots, 0, curY, W);
      if (tk) curY += tk.height + G;
    }

    const footer = buildFooterCard(builder, input, 0, curY, W);
    curY += footer.height;
    return { width: W, height: curY };
  }

  function layoutRadial(builder, input, groups, slotMap, opts) {
    const wingW = 760;
    const hubW = 740;
    const hGap = 136;
    const vGap = 28;
    const leftX = 0;
    const centerX = wingW + hGap;
    const rightX = centerX + hubW + hGap;
    const totalW = rightX + wingW;

    // Measure every category card at wingW and partition greedily into height-balanced left/right wings
    const measured = groups.map((g) => measureCategoryCardSpec(g, wingW, builder.theme.theme, opts.maxQuotesPerCard));
    const leftSpecs = [];
    const rightSpecs = [];
    let leftTotalH = 0;
    let rightTotalH = 0;
    for (const spec of measured) {
      if (leftTotalH <= rightTotalH) {
        leftSpecs.push(spec);
        leftTotalH += spec.height + (leftSpecs.length > 1 ? vGap : 0);
      } else {
        rightSpecs.push(spec);
        rightTotalH += spec.height + (rightSpecs.length > 1 ? vGap : 0);
      }
    }

    // Measure central hero (+ optional diagram) by building on a temporary height estimate?
    // Even cleaner: render hero at provisional y=0, or precompute via a scratch builder to know exact hub stack height!
    const probe = createCanvasBuilder(builder.theme.theme, 1);
    const probeHero = buildHeroCard(probe, input, 0, 0, hubW);
    const probeDiag = input.diagram ? buildDiagramCard(probe, input.diagram, slotMap, 0, probeHero.height + 32, hubW) : null;
    const centerStackH = probeHero.height + (probeDiag ? 32 + probeDiag.height : 0);

    const bandH = Math.max(leftTotalH, rightTotalH, centerStackH);
    const leftStartY = Math.floor((bandH - leftTotalH) / 2);
    const rightStartY = Math.floor((bandH - rightTotalH) / 2);
    const centerStartY = Math.floor((bandH - centerStackH) / 2);

    const hero = buildHeroCard(builder, input, centerX, centerStartY, hubW);
    if (input.diagram) {
      buildDiagramCard(builder, input.diagram, slotMap, centerX, centerStartY + hero.height + 32, hubW);
    }

    // Render left wing & connect curved arrows from central hub left edge -> left card right edge
    let ly = leftStartY;
    for (let i = 0; i < leftSpecs.length; i++) {
      const rendered = renderCategoryCard(builder, leftSpecs[i], leftX, ly);
      const frac = leftSpecs.length === 1 ? 0.5 : 0.2 + (0.6 * i) / (leftSpecs.length - 1);
      const sx = hero.rect.x - 6;
      const sy = hero.rect.y + Math.round(hero.rect.height * frac);
      const ex = rendered.rect.x + rendered.rect.width + 6;
      const ey = rendered.rect.y + Math.min(48, Math.round(rendered.rect.height / 2));
      builder.addArrow({
        startX: sx,
        startY: sy,
        endX: ex,
        endY: ey,
        curveOffsetX: 0,
        curveOffsetY: Math.round((ey - sy) * -0.18),
        strokeColor: rendered.pal.border,
        strokeWidth: 2,
        startRect: hero.rect,
        endRect: rendered.rect,
      });
      ly += leftSpecs[i].height + vGap;
    }

    // Render right wing & connect curved arrows from central hub right edge -> right card left edge
    let ry = rightStartY;
    for (let i = 0; i < rightSpecs.length; i++) {
      const rendered = renderCategoryCard(builder, rightSpecs[i], rightX, ry);
      const frac = rightSpecs.length === 1 ? 0.5 : 0.2 + (0.6 * i) / (rightSpecs.length - 1);
      const sx = hero.rect.x + hero.rect.width + 6;
      const sy = hero.rect.y + Math.round(hero.rect.height * frac);
      const ex = rendered.rect.x - 6;
      const ey = rendered.rect.y + Math.min(48, Math.round(rendered.rect.height / 2));
      builder.addArrow({
        startX: sx,
        startY: sy,
        endX: ex,
        endY: ey,
        curveOffsetX: 0,
        curveOffsetY: Math.round((ey - sy) * -0.18),
        strokeColor: rendered.pal.border,
        strokeWidth: 2,
        startRect: hero.rect,
        endRect: rendered.rect,
      });
      ry += rightSpecs[i].height + vGap;
    }

    let curY = bandH + 40;
    for (const pc of getProjectConnectionsList(input)) {
      const obj = buildProjectConnectionsCard(builder, pc, 0, curY, totalW);
      if (obj) curY += obj.height + 32;
    }
    if (opts.includeObjectiveBrief && Array.isArray(input.objectiveBriefs)) {
      for (const prof of input.objectiveBriefs) {
        const ob = buildObjectiveBriefCard(builder, prof, 0, curY, totalW);
        if (ob) curY += ob.height + 32;
      }
    }
    if (opts.includeTaxonomyKey) {
      const keySlots = Array.isArray(input.taxonomyKeySlots) && input.taxonomyKeySlots.length
        ? input.taxonomyKeySlots
        : groups.map((g) => g.slot).filter(Boolean);
      const tk = buildTaxonomyKeyCard(builder, keySlots, 0, curY, totalW);
      if (tk) curY += tk.height + 32;
    }
    const footer = buildFooterCard(builder, input, 0, curY, totalW);
    curY += footer.height;
    return { width: totalW, height: curY };
  }

  function layoutFlow(builder, input, groups, slotMap, opts) {
    const numCols = Math.min(4, Math.max(1, groups.length));
    const laneW = numCols === 1 ? 1400 : numCols === 2 ? 780 : numCols === 3 ? 600 : 540;
    const laneGap = 76;
    const vGap = 28;
    const totalW = Math.max(1400, numCols * laneW + (numCols - 1) * laneGap);
    const G = 32;

    let curY = 0;
    const hero = buildHeroCard(builder, input, 0, curY, totalW);
    curY += hero.height + G;

    if (input.diagram) {
      const diag = buildDiagramCard(builder, input.diagram, slotMap, 0, curY, totalW);
      if (diag) curY += diag.height + G;
    }

    // Distribute category groups sequentially across horizontal progression lanes
    const lanes = Array.from({ length: numCols }, () => []);
    for (let i = 0; i < groups.length; i++) {
      const laneIdx = Math.min(numCols - 1, Math.floor((i * numCols) / Math.max(1, groups.length)));
      lanes[laneIdx].push(groups[i]);
    }

    const lanesStartX = Math.floor((totalW - (numCols * laneW + (numCols - 1) * laneGap)) / 2);
    const topLaneCards = [];
    let maxLaneBottom = curY;

    for (let c = 0; c < numCols; c++) {
      const lx = lanesStartX + c * (laneW + laneGap);
      let ly = curY;
      for (let k = 0; k < lanes[c].length; k++) {
        const spec = measureCategoryCardSpec(lanes[c][k], laneW, builder.theme.theme, opts.maxQuotesPerCard);
        const rendered = renderCategoryCard(builder, spec, lx, ly);
        if (k === 0) topLaneCards.push(rendered);
        ly += spec.height + vGap;
      }
      if (ly > maxLaneBottom) maxLaneBottom = ly;
    }

    // Directional horizontal flow arrows between consecutive lanes
    for (let c = 0; c < topLaneCards.length - 1; c++) {
      const fromC = topLaneCards[c];
      const toC = topLaneCards[c + 1];
      const ay = curY + Math.min(48, Math.floor(Math.min(fromC.rect.height, toC.rect.height) / 2));
      builder.addArrow({
        startX: fromC.rect.x + fromC.rect.width + 8,
        startY: ay,
        endX: toC.rect.x - 8,
        endY: ay,
        strokeColor: fromC.pal.border,
        strokeWidth: 2.5,
        startRect: fromC.rect,
        endRect: toC.rect,
      });
    }

    curY = groups.length ? maxLaneBottom + 4 : curY;

    for (const pc of getProjectConnectionsList(input)) {
      const obj = buildProjectConnectionsCard(builder, pc, 0, curY, totalW);
      if (obj) curY += obj.height + G;
    }

    if (opts.includeObjectiveBrief && Array.isArray(input.objectiveBriefs)) {
      for (const prof of input.objectiveBriefs) {
        const ob = buildObjectiveBriefCard(builder, prof, 0, curY, totalW);
        if (ob) curY += ob.height + G;
      }
    }

    if (opts.includeTaxonomyKey) {
      const keySlots = Array.isArray(input.taxonomyKeySlots) && input.taxonomyKeySlots.length
        ? input.taxonomyKeySlots
        : groups.map((g) => g.slot).filter(Boolean);
      const tk = buildTaxonomyKeyCard(builder, keySlots, 0, curY, totalW);
      if (tk) curY += tk.height + G;
    }

    const footer = buildFooterCard(builder, input, 0, curY, totalW);
    curY += footer.height;
    return { width: totalW, height: curY };
  }

  // ── 4th Visual Topology: Seminar / Committee Slide Deck (16:9) ────────────

  const SLIDE_W = 1280;
  const SLIDE_H = 720;

  function pickSlideGroups(groups, regex, fallbackNums, usedNums) {
    const out = [];
    const seen = new Set();
    for (const g of groups) {
      if (!g || !g.slot) continue;
      const num = String(g.slot.num || "");
      const hay = `${g.slot.name || ""} ${g.slot.label || ""} ${g.slot.id || ""}`;
      if (regex && regex.test(hay) && !seen.has(num)) {
        seen.add(num);
        out.push(g);
      }
    }
    if (!out.length && Array.isArray(fallbackNums)) {
      for (const n of fallbackNums) {
        const g = groups.find((it) => it && it.slot && String(it.slot.num) === String(n));
        if (g && !seen.has(String(g.slot.num))) {
          seen.add(String(g.slot.num));
          out.push(g);
        }
      }
    }
    if (!out.length) {
      const next = groups.find((g) => g && g.slot && !usedNums.has(String(g.slot.num)));
      if (next) out.push(next);
    }
    for (const g of out) {
      if (g && g.slot) usedNums.add(String(g.slot.num));
    }
    return out;
  }

  function mergeSlideGroupBucket(groupList, fallbackTitle, fallbackHex) {
    const list = (Array.isArray(groupList) ? groupList : []).filter(Boolean);
    if (!list.length) {
      return {
        title: fallbackTitle,
        subtitle: "",
        hex: fallbackHex || "#64748B",
        count: 0,
        takeaways: [],
        quotes: [],
        slots: [],
      };
    }
    const primary = list[0].slot || {};
    const title =
      list.length === 1
        ? stripLeadingVisualGlyph(primary.name || fallbackTitle) || fallbackTitle
        : list.map((g) => stripLeadingVisualGlyph(g.slot?.name || "")).filter(Boolean).slice(0, 2).join(" & ") || fallbackTitle;
    const subtitle =
      list.length === 1
        ? String(primary.label || "").trim()
        : list.map((g) => String(g.slot?.label || "").trim()).filter(Boolean).slice(0, 2).join(" · ");
    const takeaways = [];
    const quotes = [];
    for (const g of list) {
      const gHex = validHex(g.slot?.hex, fallbackHex || "#64748B");
      const gName = stripLeadingVisualGlyph(g.slot?.name || "");
      for (const tw of Array.isArray(g.takeaways) ? g.takeaways : []) {
        const text = typeof tw === "string" ? tw : String(tw?.text || "").trim();
        if (!text) continue;
        takeaways.push({
          text,
          links: typeof tw === "object" && Array.isArray(tw.links) ? tw.links : [],
          hex: gHex,
          slotName: gName,
        });
      }
      for (const q of Array.isArray(g.quotes) ? g.quotes : []) {
        const text = String(q?.text || "").trim();
        if (!text) continue;
        quotes.push({
          text,
          reason: String(q?.reason || "").trim(),
          pageLabel: String(q?.pageLabel || "").trim(),
          linkUrl: q?.linkUrl || "",
          hex: gHex,
          slotName: gName,
        });
      }
    }
    return {
      title,
      subtitle,
      hex: validHex(primary.hex, fallbackHex || "#64748B"),
      count: quotes.length || takeaways.length,
      takeaways,
      quotes,
      slots: list.map((g) => g.slot).filter(Boolean),
    };
  }

  function buildSlideDeckModel(safeInput, groups) {
    const used = new Set();
    const frameworkGroups = pickSlideGroups(groups, /\b(?:theor|framework|concept|context|background|model)\b/i, ["5"], used);
    const methodsGroups = pickSlideGroups(groups, /\b(?:method|methods|methodology|design|data|sample|protocol|procedure)\b/i, ["6"], used);
    const findingsGroups = pickSlideGroups(groups, /\b(?:finding|findings|result|results|empirical|evidence|outcome)\b/i, ["4"], used);
    const claimsGroups = pickSlideGroups(groups, /\b(?:directive|claim|claims|argument|core|key|thesis)\b/i, ["1"], used);
    const gapsGroups = pickSlideGroups(groups, /\b(?:gap|gaps|future|open|unexplored|further)\b/i, ["7"], used);
    const tensionsGroups = pickSlideGroups(groups, /\b(?:tension|critiq|limit|caveat|imperative|action|implication|counter)\b/i, ["2", "3"], used);

    const remaining = groups.filter((g) => g && g.slot && !used.has(String(g.slot.num)));
    const tensionsAll = tensionsGroups.length ? tensionsGroups : remaining.slice(0, 2);

    const firstFallbackThesis = (() => {
      for (const grp of [...claimsGroups, ...findingsGroups, ...groups]) {
        if (!grp) continue;
        if (grp.takeaways && grp.takeaways.length) {
          const t = grp.takeaways[0];
          const txt = typeof t === "string" ? t : String(t?.text || "").trim();
          if (txt) return txt;
        }
        if (grp.quotes && grp.quotes.length && grp.quotes[0].text) {
          return String(grp.quotes[0].text).trim();
        }
      }
      return "Structured evidence overview synthesized from verified document passages.";
    })();

    const thesisText = String(safeInput.thesis || "").trim() || firstFallbackThesis;
    const objectiveBlocks = getProjectConnectionsList(safeInput);
    const flatObjectives = [];
    for (const blk of objectiveBlocks) {
      const col = validHex(blk.color, "#0D9488");
      const pTitle = String(blk.projectTitle || "Research Objective").trim();
      for (const it of Array.isArray(blk.items) ? blk.items : []) {
        if (!it || !String(it.text || "").trim()) continue;
        flatObjectives.push({
          projectTitle: pTitle,
          color: col,
          lens: String(it.lens || "Lens").trim(),
          text: String(it.text || "").trim(),
          links: Array.isArray(it.links) ? it.links : [],
        });
      }
    }

    return {
      thesisText,
      framework: mergeSlideGroupBucket(frameworkGroups, "Theoretical Framework", "#9933FF"),
      methods: mergeSlideGroupBucket(methodsGroups, "Research Methods", "#E67E22"),
      findings: mergeSlideGroupBucket(findingsGroups, "Empirical Findings", "#5FB236"),
      claims: mergeSlideGroupBucket(claimsGroups, "Core Claims & Directives", "#FFD400"),
      gaps: mergeSlideGroupBucket(gapsGroups, "Knowledge Gaps", "#E56EEE"),
      tensions: mergeSlideGroupBucket(tensionsAll, "Tensions & Implications", "#FF6666"),
      flatObjectives,
      diagram: safeInput.diagram && Array.isArray(safeInput.diagram.nodes) && safeInput.diagram.nodes.length >= 2 ? safeInput.diagram : null,
    };
  }

  function clipLinesToBudget(lines, maxLines) {
    if (!Array.isArray(lines) || lines.length <= maxLines) return lines || [];
    const clipped = lines.slice(0, Math.max(1, maxLines));
    const last = clipped[clipped.length - 1];
    clipped[clipped.length - 1] = last.length > 3 ? last.slice(0, last.length - 1).trimEnd() + "…" : last + "…";
    return clipped;
  }

  function renderSlideShell(builder, { slideNum, totalSlides, kicker, slideTitle, accentHex, safeInput, ox = 0, oy = 0 }) {
    const T = builder.theme;
    const gid = builder.ids.id("sl");
    const accent = validHex(accentHex, T.heroAccent);

    // Slide frame
    const frame = builder.addRect({
      x: ox,
      y: oy,
      width: SLIDE_W,
      height: SLIDE_H,
      strokeColor: T.footerBorder,
      backgroundColor: T.canvasBg,
      strokeWidth: 1.5,
      roundness: null,
      groupIds: [gid],
      topCardKind: "slide",
      customData: { tptSlideIndex: slideNum },
    });

    // Top 6px accent bar (Atelier-aware)
    if (T.theme === "bauhaus") {
      const wA = Math.floor(SLIDE_W * 0.46);
      const wB = Math.floor(SLIDE_W * 0.30);
      builder.addRect({ x: ox, y: oy, width: wA, height: 6, strokeColor: "transparent", backgroundColor: "#d92b2b", strokeWidth: 0, roundness: null, groupIds: [gid] });
      builder.addRect({ x: ox + wA, y: oy, width: wB, height: 6, strokeColor: "transparent", backgroundColor: "#f2b705", strokeWidth: 0, roundness: null, groupIds: [gid] });
      builder.addRect({ x: ox + wA + wB, y: oy, width: SLIDE_W - wA - wB, height: 6, strokeColor: "transparent", backgroundColor: "#1b4db8", strokeWidth: 0, roundness: null, groupIds: [gid] });
    } else if (T.theme === "parchment") {
      builder.addRect({ x: ox, y: oy, width: SLIDE_W, height: 4, strokeColor: "transparent", backgroundColor: "#9e2a2b", strokeWidth: 0, roundness: null, groupIds: [gid] });
      builder.addRect({ x: ox, y: oy + 4, width: SLIDE_W, height: 2, strokeColor: "transparent", backgroundColor: "#c59b27", strokeWidth: 0, roundness: null, groupIds: [gid] });
    } else if (T.theme === "synthwave") {
      builder.addRect({ x: ox, y: oy, width: SLIDE_W, height: 3, strokeColor: "transparent", backgroundColor: "#00f0ff", strokeWidth: 0, roundness: null, groupIds: [gid] });
      builder.addRect({ x: ox, y: oy + 3, width: SLIDE_W, height: 3, strokeColor: "transparent", backgroundColor: "#ff2a85", strokeWidth: 0, roundness: null, groupIds: [gid] });
    } else {
      builder.addRect({
        x: ox,
        y: oy,
        width: SLIDE_W,
        height: 6,
        strokeColor: "transparent",
        backgroundColor: accent,
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
      });
    }

    // Subtle Atelier slide-body drafting/rubric rules behind panels
    if (T.theme === "cyanotype") {
      for (let gx = 120; gx < SLIDE_W - 60; gx += 120) {
        builder.addRect({ x: ox + gx, y: oy + 94, width: 1, height: SLIDE_H - 144, strokeColor: "transparent", backgroundColor: T.gridMinor, strokeWidth: 0, roundness: null, groupIds: [gid] });
        builder.addRect({ x: ox + gx, y: oy + 86, width: 1, height: 6, strokeColor: "transparent", backgroundColor: T.ornamentPrimary, strokeWidth: 0, roundness: null, groupIds: [gid] });
      }
      for (let gy = 170; gy < SLIDE_H - 60; gy += 100) {
        builder.addRect({ x: ox + 20, y: oy + gy, width: SLIDE_W - 40, height: 1, strokeColor: "transparent", backgroundColor: T.gridMinor, strokeWidth: 0, roundness: null, groupIds: [gid] });
      }
    } else if (T.theme === "parchment") {
      builder.addRect({ x: ox + 10, y: oy + 10, width: SLIDE_W - 20, height: SLIDE_H - 20, strokeColor: "#c59b27", backgroundColor: "transparent", strokeWidth: 1, roundness: null, groupIds: [gid] });
    } else if (T.theme === "synthwave") {
      for (let gx = 160; gx < SLIDE_W - 80; gx += 160) {
        builder.addRect({ x: ox + gx, y: oy + 94, width: 1, height: SLIDE_H - 144, strokeColor: "transparent", backgroundColor: T.gridMinor, strokeWidth: 0, roundness: null, groupIds: [gid] });
      }
      for (let gy = 180; gy < SLIDE_H - 60; gy += 110) {
        builder.addRect({ x: ox + 20, y: oy + gy, width: SLIDE_W - 40, height: 1, strokeColor: "transparent", backgroundColor: T.gridMajor, strokeWidth: 0, roundness: null, groupIds: [gid] });
      }
    }

    // Header band background
    builder.addRect({
      x: ox + 1,
      y: oy + 6,
      width: SLIDE_W - 2,
      height: 86,
      strokeColor: "transparent",
      backgroundColor: T.heroBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
    });

    // Kicker + Slide Title
    builder.addText({
      x: ox + 44,
      y: oy + 18,
      width: 960,
      height: 18,
      text: kicker,
      fontSize: 12,
      lineHeight: 1.2,
      strokeColor: accent,
      groupIds: [gid],
      customData: { tptFontWeight: "bold" },
    });

    builder.addText({
      x: ox + 44,
      y: oy + 40,
      width: 1020,
      height: 36,
      text: slideTitle,
      fontSize: 26,
      lineHeight: 1.2,
      strokeColor: T.heroTitle,
      groupIds: [gid],
      customData: { tptFontWeight: "bold" },
    });

    // Slide counter pill top-right (high-contrast on both Dark and Light themes)
    builder.addBoundPill({
      x: ox + SLIDE_W - 122,
      y: oy + 32,
      width: 78,
      height: 30,
      text: `${slideNum} / ${totalSlides}`,
      fontSize: 13,
      strokeColor: accent,
      backgroundColor: T.badgeBg,
      textColor: T.badgeText,
      strokeWidth: 1.2,
      groupIds: [gid],
      customData: { tptFontWeight: "bold" },
    });

    // Header divider line
    builder.addRect({
      x: ox + 44,
      y: oy + 92,
      width: SLIDE_W - 88,
      height: 1.5,
      strokeColor: "transparent",
      backgroundColor: T.footerBorder,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
    });

    // Footer band
    builder.addRect({
      x: ox + 1,
      y: oy + SLIDE_H - 48,
      width: SLIDE_W - 2,
      height: 47,
      strokeColor: "transparent",
      backgroundColor: T.footerBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
    });
    builder.addRect({
      x: ox + 44,
      y: oy + SLIDE_H - 48,
      width: SLIDE_W - 88,
      height: 1,
      strokeColor: "transparent",
      backgroundColor: T.footerBorder,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
    });

    const shortTitle = stripLeadingVisualGlyph(safeInput.title || "Untitled Document");
    const clippedTitle = shortTitle.length > 72 ? shortTitle.slice(0, 69).trimEnd() + "…" : shortTitle;
    const leftFooter = [clippedTitle, safeInput.citekey ? `@${String(safeInput.citekey).replace(/^@/, "")}` : ""]
      .filter(Boolean)
      .join("  ·  ");
    builder.addText({
      x: ox + 44,
      y: oy + SLIDE_H - 32,
      width: 820,
      height: 18,
      text: leftFooter,
      fontSize: 12,
      lineHeight: 1.2,
      strokeColor: T.footerMuted,
      groupIds: [gid],
    });

    const st = safeInput.stats || {};
    const rightFooterParts = [];
    if (typeof st.verified === "number" && st.verified > 0) rightFooterParts.push(`${st.verified} verified passages`);
    if (safeInput.dateISO) rightFooterParts.push(safeInput.dateISO);
    rightFooterParts.push(`Slide ${slideNum} of ${totalSlides}`);
    const rightFooter = rightFooterParts.join("  ·  ");
    const rfW = Math.min(360, measureLineWidth(rightFooter, 12) + 12);
    builder.addText({
      x: ox + SLIDE_W - 44 - rfW,
      y: oy + SLIDE_H - 32,
      width: rfW,
      height: 18,
      text: rightFooter,
      fontSize: 12,
      lineHeight: 1.2,
      strokeColor: T.footerMuted,
      groupIds: [gid],
    });

    return { frame, gid };
  }

  function renderSlidePanel(builder, bucket, x, y, width, height, { maxTakeaways = 3, maxQuotes = 3 } = {}) {
    const T = builder.theme;
    const gid = builder.ids.id("pnl");
    const hex = validHex(bucket.hex, "#64748B");
    const pal = computeSlotPalette(hex, T.theme);
    const padL = 22;
    const padR = 18;
    const innerW = width - padL - padR;
    const headerH = bucket.subtitle ? 64 : 48;

    const card = builder.addRect({
      x,
      y,
      width,
      height,
      strokeColor: pal.border,
      backgroundColor: pal.cardBg,
      strokeWidth: 1.8,
      groupIds: [gid],
      customData: { tptSlidePanel: true },
    });

    // Header band & left stripe
    builder.addRect({
      x: x + 7,
      y: y + 2,
      width: width - 9,
      height: headerH - 2,
      strokeColor: "transparent",
      backgroundColor: pal.headerBg,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: card.id },
    });
    builder.addRect({
      x: x + 2,
      y: y + 2,
      width: 5,
      height: height - 4,
      strokeColor: "transparent",
      backgroundColor: pal.border,
      strokeWidth: 0,
      roundness: null,
      groupIds: [gid],
      customData: { tptParentCardId: card.id },
    });

    // True-color vector circle swatch + panel title
    builder.addEllipse({
      x: x + padL,
      y: y + 16,
      width: 12,
      height: 12,
      strokeColor: pal.border,
      backgroundColor: hex,
      strokeWidth: 1.4,
      groupIds: [gid],
      customData: { tptParentCardId: card.id, tptRole: "swatch-dot" },
    });
    const countText = String(bucket.count || 0);
    const pillW = Math.max(34, measureLineWidth(countText, 12) + 18);
    const titleStr = bucket.title.length > 46 ? bucket.title.slice(0, 43).trimEnd() + "…" : bucket.title;
    builder.addText({
      x: x + padL + 20,
      y: y + 12,
      width: Math.max(80, innerW - pillW - 28),
      height: 22,
      text: titleStr,
      fontSize: 16.5,
      lineHeight: 1.2,
      strokeColor: pal.headerText,
      groupIds: [gid],
      customData: { tptParentCardId: card.id, tptFontWeight: "bold" },
    });
    builder.addBoundPill({
      x: x + width - padR - pillW,
      y: y + 11,
      width: pillW,
      height: 24,
      text: countText,
      fontSize: 12,
      strokeColor: pal.border,
      backgroundColor: pal.pillBg,
      textColor: pal.pillText,
      strokeWidth: 1,
      groupIds: [gid],
      customData: { tptParentCardId: card.id, tptFontWeight: "bold" },
    });

    if (bucket.subtitle) {
      const subStr = bucket.subtitle.length > 74 ? bucket.subtitle.slice(0, 71).trimEnd() + "…" : bucket.subtitle;
      builder.addText({
        x: x + padL,
        y: y + 38,
        width: innerW,
        height: 18,
        text: subStr,
        fontSize: 12,
        lineHeight: 1.2,
        strokeColor: pal.mutedText,
        groupIds: [gid],
        customData: { tptParentCardId: card.id },
      });
    }

    let curY = y + headerH + 14;
    const bottomLimit = y + height - 14;

    // Takeaways
    const takeaways = (bucket.takeaways || []).slice(0, maxTakeaways);
    if (takeaways.length && curY + 26 < bottomLimit) {
      for (const tw of takeaways) {
        const pageBit = tw.links && tw.links.length ? ` (${tw.links.map((l) => l.label).slice(0, 2).join(", ")})` : "";
        const rawLines = wrapTextToWidth(`${tw.text}${pageBit}`, innerW, 13.5, { prefix: "• ", hangingIndent: "  " });
        const lines = clipLinesToBudget(rawLines, 3);
        const blk = measureTextBlock(lines, 13.5, 1.3);
        if (curY + blk.height > bottomLimit) break;
        builder.addText({
          x: x + padL,
          y: curY,
          width: innerW,
          height: blk.height,
          text: lines.join("\n"),
          fontSize: 13.5,
          lineHeight: 1.3,
          strokeColor: pal.bodyText,
          link: tw.links && tw.links[0] ? tw.links[0].url : null,
          groupIds: [gid],
          customData: { tptParentCardId: card.id },
        });
        curY += blk.height + 8;
      }
      if (bucket.quotes && bucket.quotes.length) curY += 4;
    }

    // Anchored Quotes strictly within remaining height budget
    const quotes = (bucket.quotes || []).slice(0, maxQuotes);
    if (quotes.length && curY + 44 < bottomLimit) {
      for (const q of quotes) {
        const pfx = q.pageLabel ? ` — p. ${String(q.pageLabel).replace(/^p\.?\s*/i, "")}` : "";
        const maxQChars = width >= 640 ? 220 : 155;
        const trimmedQ = q.text.length > maxQChars ? q.text.slice(0, maxQChars - 1).trimEnd() + "…" : q.text;
        const qLines = clipLinesToBudget(wrapTextToWidth(`“${trimmedQ}”${pfx}`, innerW - 22, 12.5), 4);
        const qBlk = measureTextBlock(qLines, 12.5, 1.3);
        const boxH = qBlk.height + 16;
        if (curY + boxH > bottomLimit) break;

        const qRect = builder.addRect({
          x: x + padL,
          y: curY,
          width: innerW,
          height: boxH,
          strokeColor: pal.quoteBorder,
          backgroundColor: pal.quoteBg,
          strokeWidth: 1,
          link: q.linkUrl || null,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptSubCard: "quote" },
        });
        builder.addText({
          x: qRect.x + 11,
          y: qRect.y + 8,
          width: innerW - 22,
          height: qBlk.height,
          text: qLines.join("\n"),
          fontSize: 12.5,
          lineHeight: 1.3,
          strokeColor: pal.bodyText,
          link: q.linkUrl || null,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptQuoteRectId: qRect.id },
        });
        curY += boxH + 10;
      }
    }

    if (!takeaways.length && !quotes.length) {
      builder.addText({
        x: x + padL,
        y: curY + 8,
        width: innerW,
        height: 22,
        text: "No passages classified into this category for this source.",
        fontSize: 13,
        lineHeight: 1.3,
        strokeColor: pal.mutedText,
        groupIds: [gid],
        customData: { tptParentCardId: card.id },
      });
    }
  }

  function renderSlideContent(builder, slideIndex, model, safeInput, groups, slotMap, ox = 0, oy = 0) {
    const T = builder.theme;
    const totalSlides = 5;
    const contentX = ox + 44;
    const contentY = oy + 112;
    const contentW = SLIDE_W - 88; // 1192

    if (slideIndex === 0) {
      // Slide 1: Title & Thesis
      const { gid } = renderSlideShell(builder, {
        slideNum: 1,
        totalSlides,
        kicker: "SEMINAR / COMMITTEE BRIEFING",
        slideTitle: "Title & Core Thesis",
        accentHex: T.heroAccent,
        safeInput,
        ox,
        oy,
      });

      const titleStr = stripLeadingVisualGlyph(safeInput.title || "Untitled Document");
      const titleLines = clipLinesToBudget(wrapTextToWidth(titleStr, contentW - 20, 30), 3);
      const titleBlk = measureTextBlock(titleLines, 30, 1.22);
      builder.addText({
        x: contentX,
        y: contentY + 4,
        width: contentW,
        height: titleBlk.height,
        text: titleLines.join("\n"),
        fontSize: 30,
        lineHeight: 1.22,
        strokeColor: T.heroTitle,
        groupIds: [gid],
        customData: { tptFontWeight: "bold" },
      });

      let curY = contentY + 4 + titleBlk.height + 10;
      const subStr = [safeInput.citation || safeInput.subtitle || "", safeInput.citekey ? `@${String(safeInput.citekey).replace(/^@/, "")}` : ""]
        .filter(Boolean)
        .join("  ·  ");
      if (subStr) {
        const subLines = clipLinesToBudget(wrapTextToWidth(subStr, contentW, 14.5), 2);
        const subBlk = measureTextBlock(subLines, 14.5, 1.3);
        builder.addText({
          x: contentX,
          y: curY,
          width: contentW,
          height: subBlk.height,
          text: subLines.join("\n"),
          fontSize: 14.5,
          lineHeight: 1.3,
          strokeColor: T.heroSubtitle,
          groupIds: [gid],
        });
        curY += subBlk.height + 18;
      } else {
        curY += 12;
      }

      // Prominent Core Thesis Card
      const thesisCardH = Math.min(200, Math.max(132, 480 - curY + oy));
      const thesisCard = builder.addRect({
        x: contentX,
        y: curY,
        width: contentW,
        height: thesisCardH,
        strokeColor: T.heroAccent,
        backgroundColor: T.thesisBg,
        strokeWidth: 2,
        groupIds: [gid],
      });
      builder.addRect({
        x: contentX + 2,
        y: curY + 2,
        width: 6,
        height: thesisCardH - 4,
        strokeColor: "transparent",
        backgroundColor: T.heroAccent,
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: { tptParentCardId: thesisCard.id },
      });
      builder.addText({
        x: contentX + 26,
        y: curY + 18,
        width: 240,
        height: 18,
        text: "CORE THESIS",
        fontSize: 12,
        lineHeight: 1.2,
        strokeColor: T.heroAccent,
        groupIds: [gid],
        customData: { tptParentCardId: thesisCard.id, tptFontWeight: "bold" },
      });
      const maxThesisLines = Math.max(2, Math.floor((thesisCardH - 56) / (18 * 1.34)));
      const thesisLines = clipLinesToBudget(wrapTextToWidth(model.thesisText, contentW - 52, 18), maxThesisLines);
      const thesisBlk = measureTextBlock(thesisLines, 18, 1.34);
      builder.addText({
        x: contentX + 26,
        y: curY + 42,
        width: contentW - 52,
        height: thesisBlk.height,
        text: thesisLines.join("\n"),
        fontSize: 18,
        lineHeight: 1.34,
        strokeColor: T.thesisText,
        groupIds: [gid],
        customData: { tptParentCardId: thesisCard.id },
      });

      // Bottom Taxonomy Coverage & Metrics Strip
      const stripY = Math.max(curY + thesisCardH + 22, oy + 506);
      const stripH = oy + 654 - stripY;
      if (stripH >= 74) {
        builder.addRect({
          x: contentX,
          y: stripY,
          width: contentW,
          height: stripH,
          strokeColor: T.footerBorder,
          backgroundColor: T.footerBg,
          strokeWidth: 1.4,
          groupIds: [gid],
        });
        const st = safeInput.stats || {};
        const totalPassages = typeof st.verified === "number" ? st.verified : groups.reduce((s, g) => s + (g.quotes?.length || 0), 0);
        const metricStr = [
          `${totalPassages} Verified Passages`,
          st.pagesScanned ? `${st.pagesScanned} Pages Scanned` : "",
          `${groups.length} Active Slots`,
          model.flatObjectives.length ? `${model.flatObjectives.length} Grounded Lenses` : "",
          safeInput.readingTier && safeInput.readingTier.shortLabel ? safeInput.readingTier.shortLabel : "",
        ]
          .filter(Boolean)
          .join("   ·   ");
        builder.addText({
          x: contentX + 20,
          y: stripY + 14,
          width: contentW - 40,
          height: 20,
          text: metricStr,
          fontSize: 13.5,
          lineHeight: 1.2,
          strokeColor: T.heroTitle,
          groupIds: [gid],
          customData: { tptFontWeight: "bold" },
        });

        // True-color vector dot pills for populated slots
        let px = contentX + 20;
        let py = stripY + 44;
        const maxRight = contentX + contentW - 20;
        for (const g of groups.slice(0, 9)) {
          const hex = validHex(g.slot?.hex, "#64748B");
          const pal = computeSlotPalette(hex, T.theme);
          const lbl = `${stripLeadingVisualGlyph(g.slot?.name || "Slot " + g.slot?.num)} (${(g.quotes || []).length})`;
          const itemW = Math.min(240, Math.ceil(measureLineWidth(lbl, 12) + 34));
          if (px + itemW > maxRight) {
            px = contentX + 20;
            py += 30;
            if (py + 24 > stripY + stripH - 8) break;
          }
          builder.addRect({
            x: px,
            y: py,
            width: itemW,
            height: 24,
            strokeColor: pal.border,
            backgroundColor: pal.pillBg,
            strokeWidth: 1,
            groupIds: [gid],
          });
          builder.addEllipse({
            x: px + 8,
            y: py + 7,
            width: 10,
            height: 10,
            strokeColor: pal.border,
            backgroundColor: hex,
            strokeWidth: 1.1,
            groupIds: [gid],
            customData: { tptRole: "swatch-dot" },
          });
          builder.addText({
            x: px + 24,
            y: py + 5,
            width: itemW - 30,
            height: 16,
            text: lbl,
            fontSize: 12,
            lineHeight: 1.2,
            strokeColor: pal.pillText,
            groupIds: [gid],
          });
          px += itemW + 10;
        }
      }
      return;
    }

    if (slideIndex === 1) {
      // Slide 2: Framework & Methods (+ Conceptual Flow Mini-Strip)
      const { gid } = renderSlideShell(builder, {
        slideNum: 2,
        totalSlides,
        kicker: "SLIDE 2 · CONCEPTUAL ARCHITECTURE",
        slideTitle: "Framework & Methods",
        accentHex: model.framework.hex || "#9933FF",
        safeInput,
        ox,
        oy,
      });

      const hasDiag = Boolean(model.diagram);
      const colW = Math.floor((contentW - 28) / 2);
      const panelH = hasDiag ? 364 : 536;
      renderSlidePanel(builder, model.framework, contentX, contentY, colW, panelH, { maxTakeaways: hasDiag ? 2 : 3, maxQuotes: hasDiag ? 2 : 3 });
      renderSlidePanel(builder, model.methods, contentX + colW + 28, contentY, colW, panelH, { maxTakeaways: hasDiag ? 2 : 3, maxQuotes: hasDiag ? 2 : 3 });

      if (hasDiag) {
        const diagY = contentY + panelH + 18;
        const diagH = 154;
        const dFrame = builder.addRect({
          x: contentX,
          y: diagY,
          width: contentW,
          height: diagH,
          strokeColor: T.diagramBorder,
          backgroundColor: T.diagramBg,
          strokeWidth: 1.5,
          groupIds: [gid],
        });
        builder.addText({
          x: contentX + 20,
          y: diagY + 12,
          width: contentW - 40,
          height: 20,
          text: `CONCEPTUAL FLOW: ${stripLeadingVisualGlyph(model.diagram.title || "Synthesis")}`,
          fontSize: 12.5,
          lineHeight: 1.2,
          strokeColor: T.diagramTitle,
          groupIds: [gid],
          customData: { tptParentCardId: dFrame.id, tptFontWeight: "bold" },
        });

        const nodes = model.diagram.nodes.slice(0, 5);
        const nGap = 36;
        const availW = contentW - 40;
        const nodeW = Math.min(210, Math.floor((availW - (nodes.length - 1) * nGap) / nodes.length));
        const totalRowW = nodes.length * nodeW + (nodes.length - 1) * nGap;
        let nx = contentX + Math.floor((contentW - totalRowW) / 2);
        const ny = diagY + 46;
        const nodeH = 88;
        const rects = [];

        for (const n of nodes) {
          const sObj = typeof n.slot === "object" && n.slot ? n.slot : slotMap.get(String(n.slot || "")) || null;
          const nHex = validHex(sObj && sObj.hex, T.heroAccent);
          const nPal = computeSlotPalette(nHex, T.theme);
          const nRect = builder.addRect({
            x: nx,
            y: ny,
            width: nodeW,
            height: nodeH,
            strokeColor: nPal.border,
            backgroundColor: nPal.headerBg,
            strokeWidth: 1.6,
            groupIds: [gid],
            customData: { tptParentCardId: dFrame.id },
          });
          builder.addEllipse({
            x: nx + 10,
            y: ny + 12,
            width: 10,
            height: 10,
            strokeColor: nPal.border,
            backgroundColor: nHex,
            strokeWidth: 1.1,
            groupIds: [gid],
            customData: { tptParentCardId: dFrame.id, tptRole: "swatch-dot" },
          });
          const lblLines = clipLinesToBudget(wrapTextToWidth(stripLeadingVisualGlyph(n.label || ""), nodeW - 34, 13), 2);
          builder.addText({
            x: nx + 26,
            y: ny + 10,
            width: nodeW - 34,
            height: 36,
            text: lblLines.join("\n"),
            fontSize: 13,
            lineHeight: 1.22,
            strokeColor: nPal.headerText,
            groupIds: [gid],
            customData: { tptParentCardId: dFrame.id, tptFontWeight: "bold" },
          });
          if (n.sublabel) {
            const subL = clipLinesToBudget(wrapTextToWidth(String(n.sublabel).trim(), nodeW - 20, 11), 2);
            builder.addText({
              x: nx + 10,
              y: ny + 48,
              width: nodeW - 20,
              height: 30,
              text: subL.join("\n"),
              fontSize: 11,
              lineHeight: 1.24,
              strokeColor: nPal.mutedText,
              groupIds: [gid],
              customData: { tptParentCardId: dFrame.id },
            });
          }
          rects.push({ rect: nRect, border: nPal.border });
          nx += nodeW + nGap;
        }
        for (let i = 0; i < rects.length - 1; i++) {
          const a = rects[i].rect;
          const b = rects[i + 1].rect;
          builder.addArrow({
            startX: a.x + a.width + 4,
            startY: a.y + Math.floor(a.height / 2),
            endX: b.x - 4,
            endY: b.y + Math.floor(b.height / 2),
            strokeColor: rects[i].border || T.arrowNeutral,
            strokeWidth: 2,
            startRect: a,
            endRect: b,
            groupIds: [gid],
          });
        }
      }
      return;
    }

    if (slideIndex === 2) {
      // Slide 3: Key Findings
      renderSlideShell(builder, {
        slideNum: 3,
        totalSlides,
        kicker: "SLIDE 3 · EMPIRICAL EVIDENCE & CLAIMS",
        slideTitle: "Key Findings",
        accentHex: model.findings.hex || "#5FB236",
        safeInput,
        ox,
        oy,
      });

      const hasClaims = model.claims.count > 0 && model.claims.title !== model.findings.title;
      if (hasClaims) {
        const leftW = 708;
        const rightW = contentW - leftW - 28;
        renderSlidePanel(builder, model.findings, contentX, contentY, leftW, 536, { maxTakeaways: 3, maxQuotes: 4 });
        renderSlidePanel(builder, model.claims, contentX + leftW + 28, contentY, rightW, 536, { maxTakeaways: 3, maxQuotes: 3 });
      } else {
        renderSlidePanel(builder, model.findings, contentX, contentY, contentW, 536, { maxTakeaways: 4, maxQuotes: 5 });
      }
      return;
    }

    if (slideIndex === 3) {
      // Slide 4: Gaps & Implications
      renderSlideShell(builder, {
        slideNum: 4,
        totalSlides,
        kicker: "SLIDE 4 · CRITICAL EVALUATION",
        slideTitle: "Gaps & Implications",
        accentHex: model.gaps.hex || "#E56EEE",
        safeInput,
        ox,
        oy,
      });
      const colW = Math.floor((contentW - 28) / 2);
      renderSlidePanel(builder, model.gaps, contentX, contentY, colW, 536, { maxTakeaways: 3, maxQuotes: 3 });
      renderSlidePanel(builder, model.tensions, contentX + colW + 28, contentY, colW, 536, { maxTakeaways: 3, maxQuotes: 3 });
      return;
    }

    // Slide 5: Why It Matters
    const firstObjColor = model.flatObjectives[0]?.color || T.objective.border;
    const { gid } = renderSlideShell(builder, {
      slideNum: 5,
      totalSlides,
      kicker: "SLIDE 5 · RESEARCH SIGNIFICANCE & SYNTHESIS",
      slideTitle: "Why It Matters",
      accentHex: firstObjColor,
      safeInput,
      ox,
      oy,
    });

    const footerStripH = 74;
    const gridAvailH = 536 - footerStripH - 16; // 446

    if (model.flatObjectives.length) {
      const items = model.flatObjectives.slice(0, 6);
      const cols = items.length === 1 ? 1 : 2;
      const rowsCount = Math.ceil(items.length / cols);
      const gapX = 24;
      const gapY = 18;
      const cardW = cols === 1 ? contentW : Math.floor((contentW - gapX) / 2);
      const cardH = Math.floor((gridAvailH - (rowsCount - 1) * gapY) / rowsCount);

      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = contentX + col * (cardW + gapX);
        const cy = contentY + row * (cardH + gapY);
        const pal = computeSlotPalette(it.color, T.theme);
        const firstLink = it.links && it.links[0] ? it.links[0].url : null;
        const pageStr = it.links && it.links.length ? ` (${it.links.map((l) => l.label).slice(0, 3).join(", ")})` : "";

        const card = builder.addRect({
          x: cx,
          y: cy,
          width: cardW,
          height: cardH,
          strokeColor: pal.border,
          backgroundColor: pal.cardBg,
          strokeWidth: 1.6,
          link: firstLink,
          groupIds: [gid],
        });
        builder.addRect({
          x: cx + 2,
          y: cy + 2,
          width: 5,
          height: cardH - 4,
          strokeColor: "transparent",
          backgroundColor: pal.border,
          strokeWidth: 0,
          roundness: null,
          groupIds: [gid],
          customData: { tptParentCardId: card.id },
        });
        builder.addEllipse({
          x: cx + 18,
          y: cy + 16,
          width: 10,
          height: 10,
          strokeColor: pal.border,
          backgroundColor: it.color,
          strokeWidth: 1.1,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptRole: "swatch-dot" },
        });
        const hdr = `${it.lens}  ·  ${it.projectTitle}`;
        const hdrClipped = hdr.length > 56 ? hdr.slice(0, 53).trimEnd() + "…" : hdr;
        builder.addText({
          x: cx + 35,
          y: cy + 12,
          width: cardW - 50,
          height: 20,
          text: hdrClipped,
          fontSize: 13.5,
          lineHeight: 1.2,
          strokeColor: pal.headerText,
          link: firstLink,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptFontWeight: "bold" },
        });

        const maxBodyLines = Math.max(2, Math.floor((cardH - 48) / (13 * 1.3)));
        const bodyLines = clipLinesToBudget(wrapTextToWidth(`${it.text}${pageStr}`, cardW - 36, 13), maxBodyLines);
        const bodyBlk = measureTextBlock(bodyLines, 13, 1.3);
        builder.addText({
          x: cx + 18,
          y: cy + 38,
          width: cardW - 36,
          height: bodyBlk.height,
          text: bodyLines.join("\n"),
          fontSize: 13,
          lineHeight: 1.3,
          strokeColor: pal.bodyText,
          link: firstLink,
          groupIds: [gid],
          customData: { tptParentCardId: card.id },
        });
      }
    } else {
      // Fallback: Cross-Slot Synthesis cards across top active groups
      const showGroups = groups.slice(0, 6);
      const cols = showGroups.length <= 1 ? 1 : 2;
      const rowsCount = Math.max(1, Math.ceil(showGroups.length / cols));
      const gapX = 24;
      const gapY = 18;
      const cardW = cols === 1 ? contentW : Math.floor((contentW - gapX) / 2);
      const cardH = Math.floor((gridAvailH - (rowsCount - 1) * gapY) / rowsCount);

      for (let idx = 0; idx < showGroups.length; idx++) {
        const g = showGroups[idx];
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = contentX + col * (cardW + gapX);
        const cy = contentY + row * (cardH + gapY);
        const hex = validHex(g.slot?.hex, "#64748B");
        const pal = computeSlotPalette(hex, T.theme);
        const topText =
          (g.takeaways && g.takeaways[0] && (typeof g.takeaways[0] === "string" ? g.takeaways[0] : g.takeaways[0].text)) ||
          (g.quotes && g.quotes[0] && `“${g.quotes[0].text}”`) ||
          "Verified passages captured.";
        const topLink = (g.quotes && g.quotes[0] && g.quotes[0].linkUrl) || null;

        const card = builder.addRect({
          x: cx,
          y: cy,
          width: cardW,
          height: cardH,
          strokeColor: pal.border,
          backgroundColor: pal.cardBg,
          strokeWidth: 1.5,
          link: topLink,
          groupIds: [gid],
        });
        builder.addEllipse({
          x: cx + 16,
          y: cy + 16,
          width: 10,
          height: 10,
          strokeColor: pal.border,
          backgroundColor: hex,
          strokeWidth: 1.1,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptRole: "swatch-dot" },
        });
        builder.addText({
          x: cx + 34,
          y: cy + 12,
          width: cardW - 50,
          height: 20,
          text: `${stripLeadingVisualGlyph(g.slot?.name || "Slot")} (${(g.quotes || []).length})`,
          fontSize: 13.5,
          lineHeight: 1.2,
          strokeColor: pal.headerText,
          groupIds: [gid],
          customData: { tptParentCardId: card.id, tptFontWeight: "bold" },
        });
        const maxBodyLines = Math.max(2, Math.floor((cardH - 46) / (12.5 * 1.3)));
        const lines = clipLinesToBudget(wrapTextToWidth(topText, cardW - 34, 12.5), maxBodyLines);
        const blk = measureTextBlock(lines, 12.5, 1.3);
        builder.addText({
          x: cx + 16,
          y: cy + 38,
          width: cardW - 34,
          height: blk.height,
          text: lines.join("\n"),
          fontSize: 12.5,
          lineHeight: 1.3,
          strokeColor: pal.bodyText,
          link: topLink,
          groupIds: [gid],
          customData: { tptParentCardId: card.id },
        });
      }
    }

    // Bottom Source & Provenance Strip
    const srcY = contentY + gridAvailH + 16;
    const srcLink = buildZoteroSelectLink(safeInput) || normalizeExcalidrawLink(safeInput.sourceNotePath) || normalizeExcalidrawLink(safeInput.pdfPath);
    builder.addRect({
      x: contentX,
      y: srcY,
      width: contentW,
      height: footerStripH,
      strokeColor: T.footerBorder,
      backgroundColor: T.footerBg,
      strokeWidth: 1.4,
      link: srcLink,
      groupIds: [gid],
    });
    const citeLine = safeInput.citation || safeInput.subtitle || safeInput.title || "Source Document";
    const clippedCite = citeLine.length > 120 ? citeLine.slice(0, 117).trimEnd() + "…" : citeLine;
    builder.addText({
      x: contentX + 20,
      y: srcY + 14,
      width: contentW - 40,
      height: 20,
      text: `Source: ${clippedCite}`,
      fontSize: 13,
      lineHeight: 1.25,
      strokeColor: T.footerText,
      link: srcLink,
      groupIds: [gid],
      customData: { tptFontWeight: "bold" },
    });
    const provLine = [
      safeInput.modelLabel ? `Model: ${safeInput.modelLabel}` : "Taxonomy Triage",
      safeInput.dateISO ? `Generated: ${safeInput.dateISO}` : "",
      "Verify verbatim quotations and print page numbers before citing.",
    ]
      .filter(Boolean)
      .join("  ·  ");
    builder.addText({
      x: contentX + 20,
      y: srcY + 40,
      width: contentW - 40,
      height: 18,
      text: provLine,
      fontSize: 12,
      lineHeight: 1.25,
      strokeColor: T.footerMuted,
      link: srcLink,
      groupIds: [gid],
    });
  }

  function layoutSlides(builder, input, groups, slotMap) {
    const model = buildSlideDeckModel(input, groups);
    const gap = 36;
    for (let i = 0; i < 5; i++) {
      renderSlideContent(builder, i, model, input, groups, slotMap, 0, i * (SLIDE_H + gap));
    }
    return { width: SLIDE_W, height: 5 * SLIDE_H + 4 * gap };
  }

  function formatSlideDotMd(hex) {
    const c = validHex(hex, "#64748B");
    const isWhite = c.toUpperCase() === "#FFFFFF";
    return isWhite
      ? `<span class="tnt-dot-glyph" style="color: ${c};">●</span>`
      : `<span style="color: ${c};">●</span>`;
  }

  function renderSlideDeckMarpMD(input, opts = {}) {
    const safeInput = input && typeof input === "object" ? input : {};
    const themeName = normalizeThemeName(opts.theme);
    const themeObj = getCanvasTheme(themeName);
    const groups = (Array.isArray(safeInput.groups) ? safeInput.groups : []).filter(
      (g) => g && ((Array.isArray(g.quotes) && g.quotes.length) || (Array.isArray(g.takeaways) && g.takeaways.length))
    );
    const model = buildSlideDeckModel(safeInput, groups);
    const title = stripLeadingVisualGlyph(safeInput.title || "Untitled Document");
    const citekey = safeInput.citekey ? `@${String(safeInput.citekey).replace(/^@/, "")}` : "";
    const dateISO = safeInput.dateISO || new Date().toISOString().slice(0, 10);

    const fmtBucketBullets = (bucket, maxTw = 3, maxQ = 3) => {
      const out = [`### ${formatSlideDotMd(bucket.hex)} ${bucket.title}${bucket.subtitle ? ` — *${bucket.subtitle}*` : ""}`];
      const tws = (bucket.takeaways || []).slice(0, maxTw);
      for (const tw of tws) {
        const pg = tw.links && tw.links.length ? ` (${tw.links.map((l) => l.label).slice(0, 2).join(", ")})` : "";
        out.push(`- ${tw.text}${pg}`);
      }
      const qs = (bucket.quotes || []).slice(0, maxQ);
      for (const q of qs) {
        const pg = q.pageLabel ? ` — p. ${String(q.pageLabel).replace(/^p\.?\s*/i, "")}` : "";
        out.push(`> “${q.text}”${pg}`);
      }
      if (!tws.length && !qs.length) out.push("- *No passages captured for this category.*");
      return out.join("\n");
    };

    const slotPills = groups
      .map((g) => `${formatSlideDotMd(g.slot?.hex)} **${stripLeadingVisualGlyph(g.slot?.name || "Slot")}** (${(g.quotes || []).length})`)
      .join(" · ");

    const slide1 = [
      `# ${title}`,
      safeInput.citation || safeInput.subtitle ? `*${safeInput.citation || safeInput.subtitle}*` : "",
      citekey ? `**Citekey:** \`${citekey}\` · **Generated:** ${dateISO}` : `**Generated:** ${dateISO}`,
      "",
      "## Core Thesis",
      `> ${model.thesisText}`,
      "",
      slotPills ? `**Evidence Map:** ${slotPills}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const diagLines = model.diagram
      ? [
          "",
          `### Conceptual Flow — ${stripLeadingVisualGlyph(model.diagram.title || "Synthesis")}`,
          model.diagram.nodes
            .slice(0, 5)
            .map((n) => `**${stripLeadingVisualGlyph(n.label || "")}**`)
            .join(" → "),
        ].join("\n")
      : "";

    const slide2 = [
      "## Framework & Methods",
      "",
      fmtBucketBullets(model.framework, 2, 2),
      "",
      fmtBucketBullets(model.methods, 2, 2),
      diagLines,
    ]
      .filter(Boolean)
      .join("\n");

    const slide3 = [
      "## Key Findings",
      "",
      fmtBucketBullets(model.findings, 3, 3),
      model.claims.count > 0 && model.claims.title !== model.findings.title ? `\n${fmtBucketBullets(model.claims, 2, 2)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const slide4 = [
      "## Gaps & Implications",
      "",
      fmtBucketBullets(model.gaps, 3, 2),
      "",
      fmtBucketBullets(model.tensions, 3, 2),
    ].join("\n");

    const objLines = model.flatObjectives.length
      ? model.flatObjectives.slice(0, 6).map((it) => {
          const pg = it.links && it.links.length ? ` (${it.links.map((l) => l.label).slice(0, 3).join(", ")})` : "";
          return `- ${formatSlideDotMd(it.color)} **${it.lens}** (*${it.projectTitle}*): ${it.text}${pg}`;
        })
      : groups.slice(0, 6).map((g) => {
          const lead =
            (g.takeaways && g.takeaways[0] && (typeof g.takeaways[0] === "string" ? g.takeaways[0] : g.takeaways[0].text)) ||
            (g.quotes && g.quotes[0] && `“${g.quotes[0].text}”`) ||
            "Verified passages captured.";
          return `- ${formatSlideDotMd(g.slot?.hex)} **${stripLeadingVisualGlyph(g.slot?.name || "Slot")}**: ${lead}`;
        });

    const slide5 = [
      "## Why It Matters",
      "",
      ...objLines,
      "",
      "---",
      `<sub>${safeInput.citation || title}${safeInput.modelLabel ? ` · ${safeInput.modelLabel}` : ""} · Verify print page numbers before citing.</sub>`,
    ].join("\n");

    const frontmatter = [
      "---",
      "marp: true",
      "paginate: true",
      "size: 16:9",
      "theme: default",
      themeObj.excalidrawTheme === "dark" ? "class: invert" : "",
      `tpt_theme: ${yamlQuote(themeName)}`,
      `title: ${yamlQuote(title)}`,
      citekey ? `citekey: ${yamlQuote(citekey.replace(/^@/, ""))}` : "",
      `generated: ${yamlQuote(dateISO)}`,
      "tpt_slide_deck: true",
      "---",
    ]
      .filter(Boolean)
      .join("\n");

    const markdown = `${frontmatter}\n\n${slide1}\n\n---\n\n${slide2}\n\n---\n\n${slide3}\n\n---\n\n${slide4}\n\n---\n\n${slide5}\n`;
    return {
      markdown,
      slideCount: 5,
      meta: { layout: "slides", theme: themeName, groupCount: groups.length, slideCount: 5 },
    };
  }

  // ── Full Excalidraw .excalidraw.md Assembler ──────────────────────────────

  function yamlQuote(v) {
    return `"${String(v == null ? "" : v).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ")}"`;
  }

  function prependAtelierBackdrop(builder, bounds, layout) {
    const T = builder.theme;
    if (!T || !T.isAtelier || layout === "slides") return;
    const W = Math.ceil(Number(bounds?.width) || 1200);
    const H = Math.ceil(Number(bounds?.height) || 900);
    const m = 28; // Outer margin frame [-28 .. W+28] x [-28 .. H+28], inside 56px SVG/PDF padding
    const splitIdx = builder.elements.length;
    const gid = builder.ids.id("atl");
    const cd = { tptRole: "atelier-ornament", tptAtelierTheme: T.theme };

    const addLineRect = (x, y, w, h, color) =>
      builder.addRect({
        x,
        y,
        width: w,
        height: h,
        strokeColor: "transparent",
        backgroundColor: color,
        strokeWidth: 0,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });

    if (T.theme === "cyanotype") {
      // Architectural blueprint drafting grid (80px minor, 240px major)
      for (let gx = 0; gx <= W; gx += 80) {
        addLineRect(gx, -m + 8, 1, H + (m - 8) * 2, gx % 240 === 0 ? T.gridMajor : T.gridMinor);
      }
      for (let gy = 0; gy <= H; gy += 80) {
        addLineRect(-m + 8, gy, W + (m - 8) * 2, 1, gy % 240 === 0 ? T.gridMajor : T.gridMinor);
      }
      // Double architectural drafting border
      builder.addRect({
        x: -m,
        y: -m,
        width: W + m * 2,
        height: H + m * 2,
        strokeColor: T.ornamentPrimary,
        backgroundColor: "transparent",
        strokeWidth: 2,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      builder.addRect({
        x: -m + 8,
        y: -m + 8,
        width: W + (m - 8) * 2,
        height: H + (m - 8) * 2,
        strokeColor: T.ornamentSecondary,
        backgroundColor: "transparent",
        strokeWidth: 1,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      // Precision architectural ruler tick marks along top, bottom, left, right margins
      for (let tx = 0; tx <= W; tx += 80) {
        const major = tx % 240 === 0;
        const tickLen = major ? 12 : 7;
        const tickW = major ? 2 : 1;
        addLineRect(tx, -m, tickW, tickLen, T.ornamentPrimary);
        addLineRect(tx, H + m - tickLen, tickW, tickLen, T.ornamentPrimary);
      }
      for (let ty = 0; ty <= H; ty += 80) {
        const major = ty % 240 === 0;
        const tickLen = major ? 12 : 7;
        const tickH = major ? 2 : 1;
        addLineRect(-m, ty, tickLen, tickH, T.ornamentPrimary);
        addLineRect(W + m - tickLen, ty, tickLen, tickH, T.ornamentPrimary);
      }
      // 4 Corner registration targets
      for (const [cx, cy] of [
        [-m, -m],
        [W + m, -m],
        [-m, H + m],
        [W + m, H + m],
      ]) {
        builder.addEllipse({
          x: cx - 7,
          y: cy - 7,
          width: 14,
          height: 14,
          strokeColor: T.ornamentPrimary,
          backgroundColor: T.canvasBg,
          strokeWidth: 1.5,
          groupIds: [gid],
          customData: cd,
        });
        addLineRect(cx - 10, cy, 20, 1, T.ornamentPrimary);
        addLineRect(cx, cy - 10, 1, 20, T.ornamentPrimary);
      }
    } else if (T.theme === "parchment") {
      // Rubricated vermilion & burnished gold double folio frame
      builder.addRect({
        x: -m,
        y: -m,
        width: W + m * 2,
        height: H + m * 2,
        strokeColor: T.ornamentPrimary,
        backgroundColor: "transparent",
        strokeWidth: 2.2,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      builder.addRect({
        x: -m + 8,
        y: -m + 8,
        width: W + (m - 8) * 2,
        height: H + (m - 8) * 2,
        strokeColor: T.ornamentSecondary,
        backgroundColor: "transparent",
        strokeWidth: 1.4,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      // Illuminated gold-leaf & vermilion corner rosette medallions
      for (const [cx, cy] of [
        [-m + 4, -m + 4],
        [W + m - 4, -m + 4],
        [-m + 4, H + m - 4],
        [W + m - 4, H + m - 4],
      ]) {
        builder.addEllipse({
          x: cx - 8,
          y: cy - 8,
          width: 16,
          height: 16,
          strokeColor: "#8c620a",
          backgroundColor: "#f2cd5c",
          strokeWidth: 1.5,
          groupIds: [gid],
          customData: cd,
        });
        builder.addEllipse({
          x: cx - 3,
          y: cy - 3,
          width: 6,
          height: 6,
          strokeColor: "#8c620a",
          backgroundColor: "#9e2a2b",
          strokeWidth: 0.8,
          groupIds: [gid],
          customData: cd,
        });
      }
    } else if (T.theme === "bauhaus") {
      // Swiss modernist structural grid lines behind cards
      for (let gx = 160; gx < W; gx += 160) {
        addLineRect(gx, -m, 1, H + m * 2, T.gridMinor);
      }
      for (let gy = 160; gy < H; gy += 160) {
        addLineRect(-m, gy, W + m * 2, 1, T.gridMinor);
      }
      // Stark 3px jet-black outer exhibition frame
      builder.addRect({
        x: -m,
        y: -m,
        width: W + m * 2,
        height: H + m * 2,
        strokeColor: "#111111",
        backgroundColor: "transparent",
        strokeWidth: 3,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      // Asymmetric primary geometric blocks in outer margin header & footer
      addLineRect(-m + 2, -m + 2, 96, 11, "#d92b2b");
      addLineRect(-m + 98, -m + 2, 68, 11, "#f2b705");
      addLineRect(-m + 166, -m + 2, 52, 11, "#1b4db8");
      builder.addEllipse({
        x: W + m - 22,
        y: -m + 5,
        width: 14,
        height: 14,
        strokeColor: "#111111",
        backgroundColor: "#d92b2b",
        strokeWidth: 1.8,
        groupIds: [gid],
        customData: cd,
      });
      addLineRect(W + m - 180, H + m - 13, 178, 11, "#1b4db8");
      addLineRect(W + m - 244, H + m - 13, 64, 11, "#f2b705");
    } else if (T.theme === "synthwave") {
      // Nocturnal horizon perspective grid behind cards
      for (let gx = 0; gx <= W; gx += 100) {
        addLineRect(gx, -m + 8, 1, H + (m - 8) * 2, gx % 300 === 0 ? T.gridMajor : T.gridMinor);
      }
      for (let gy = 0; gy <= H; gy += 100) {
        addLineRect(-m + 8, gy, W + (m - 8) * 2, 1, gy % 300 === 0 ? T.gridMajor : T.gridMinor);
      }
      // Dual neon-magenta + electric-cyan perimeter hairlines
      builder.addRect({
        x: -m,
        y: -m,
        width: W + m * 2,
        height: H + m * 2,
        strokeColor: T.ornamentSecondary,
        backgroundColor: "transparent",
        strokeWidth: 2,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      builder.addRect({
        x: -m + 8,
        y: -m + 8,
        width: W + (m - 8) * 2,
        height: H + (m - 8) * 2,
        strokeColor: T.ornamentPrimary,
        backgroundColor: "transparent",
        strokeWidth: 1.4,
        roundness: null,
        groupIds: [gid],
        customData: cd,
        locked: true,
      });
      // Electric-cyan corner laser brackets
      const bLen = 36;
      addLineRect(-m - 2, -m - 2, bLen, 4, T.ornamentPrimary);
      addLineRect(-m - 2, -m - 2, 4, bLen, T.ornamentPrimary);
      addLineRect(W + m - bLen + 2, -m - 2, bLen, 4, T.ornamentPrimary);
      addLineRect(W + m - 2, -m - 2, 4, bLen, T.ornamentPrimary);
      addLineRect(-m - 2, H + m - 2, bLen, 4, T.ornamentSecondary);
      addLineRect(-m - 2, H + m - bLen + 2, 4, bLen, T.ornamentSecondary);
      addLineRect(W + m - bLen + 2, H + m - 2, bLen, 4, T.ornamentSecondary);
      addLineRect(W + m - 2, H + m - bLen + 2, 4, bLen, T.ornamentSecondary);
    }

    const backdropEls = builder.elements.splice(splitIdx);
    if (backdropEls.length) {
      builder.elements.unshift(...backdropEls);
    }
  }

  function buildCanvasLayout(input, opts = {}) {
    const safeInput = input && typeof input === "object" ? input : {};
    const layoutRaw = String(opts.layout || "bento").toLowerCase();
    const layout = layoutRaw === "radial" || layoutRaw === "flow" || layoutRaw === "slides" ? layoutRaw : "bento";
    const themeName = normalizeThemeName(opts.theme);
    const maxQuotesPerCard = opts.maxQuotesPerCard === Infinity ? Infinity : Math.max(1, Number(opts.maxQuotesPerCard) || 12);

    const groups = (Array.isArray(safeInput.groups) ? safeInput.groups : []).filter(
      (g) => g && ((Array.isArray(g.quotes) && g.quotes.length) || (Array.isArray(g.takeaways) && g.takeaways.length))
    );
    const slotMap = new Map();
    for (const g of groups) {
      if (g.slot && g.slot.num != null) slotMap.set(String(g.slot.num), g.slot);
    }

    const seedBase =
      opts.seedBase != null
        ? Number(opts.seedBase)
        : parseInt(computeContentHash(`${safeInput.title || ""}|${layout}|${themeName}`).slice(0, 8), 16);

    const builder = createCanvasBuilder(themeName, seedBase);
    const layoutOpts = {
      maxQuotesPerCard,
      includeTaxonomyKey: opts.includeTaxonomyKey != null ? Boolean(opts.includeTaxonomyKey) : Boolean(safeInput.includeTaxonomyKey),
      includeObjectiveBrief: opts.includeObjectiveBrief != null ? Boolean(opts.includeObjectiveBrief) : Boolean(safeInput.includeObjectiveBrief),
    };

    let bounds;
    if (layout === "radial") {
      bounds = layoutRadial(builder, safeInput, groups, slotMap, layoutOpts);
    } else if (layout === "flow") {
      bounds = layoutFlow(builder, safeInput, groups, slotMap, layoutOpts);
    } else if (layout === "slides") {
      bounds = layoutSlides(builder, safeInput, groups, slotMap, layoutOpts);
    } else {
      bounds = layoutBento(builder, safeInput, groups, slotMap, layoutOpts);
    }

    if (builder.theme.isAtelier && layout !== "slides") {
      prependAtelierBackdrop(builder, bounds, layout);
    }

    return { builder, bounds, layout, themeName, groups, safeInput };
  }

  function renderVisualBookFile(input, opts = {}) {
    const { builder, bounds, layout, themeName, groups, safeInput } = buildCanvasLayout(input, opts);

    const appState = {
      theme: builder.theme.excalidrawTheme || (builder.theme.theme === "light" ? "light" : "dark"),
      viewBackgroundColor: builder.theme.canvasBg,
      currentItemFontFamily: DEFAULT_FONT_FAMILY,
      gridSize: null,
    };

    const drawingJson = {
      type: "excalidraw",
      version: 2,
      source: EXCALIDRAW_SOURCE,
      elements: builder.elements,
      appState,
      files: {},
    };

    // Build ## Text Elements
    const textEntries = [];
    for (const el of builder.elements) {
      if (el.type === "text" && el.text) {
        textEntries.push(`${el.text} ^${el.id}`);
      }
    }

    // Build ## Element Links
    const linkEntries = [];
    for (const el of builder.elements) {
      if (el.link) {
        linkEntries.push(`${el.id}: ${el.link}`);
      }
    }

    // Build human-readable fallback header bar (clickable even without Excalidraw plugin)
    const fallbackLinks = [];
    if (safeInput.sourceNotePath) {
      const noteNorm = normalizeExcalidrawLink(safeInput.sourceNotePath);
      if (noteNorm) fallbackLinks.push(noteNorm);
    }
    if (safeInput.pdfPath) {
      const pdfNorm = normalizeExcalidrawLink(safeInput.pdfPath);
      if (pdfNorm) fallbackLinks.push(pdfNorm);
    }
    const zSel = buildZoteroSelectLink(safeInput);
    if (zSel) fallbackLinks.push(`[📚 Open in Zotero](${zSel})`);

    const excalidrawBodyParts = [
      "# Excalidraw Data",
      "",
      "## Text Elements",
      textEntries.join("\n\n"),
      "",
    ];
    if (linkEntries.length) {
      excalidrawBodyParts.push("## Element Links", linkEntries.join("\n\n"), "");
    }
    excalidrawBodyParts.push(
      "%%",
      "## Drawing",
      "```json",
      JSON.stringify(drawingJson, null, 2),
      "```",
      "%%"
    );

    const excalidrawBody = excalidrawBodyParts.join("\n");
    const hash = computeContentHash(excalidrawBody);

    const tags = Array.isArray(opts.tags) && opts.tags.length ? opts.tags : ["excalidraw", "visual-summary"];
    const fmLines = [
      "---",
      "excalidraw-plugin: parsed",
      "tags:",
      ...tags.map((t) => `  - ${yamlQuote(String(t).replace(/^#/, ""))}`),
      "tpt_visual_book: true",
      `tpt_layout: ${yamlQuote(layout)}`,
      `tpt_theme: ${yamlQuote(themeName)}`,
      `tpt_generated_hash: ${yamlQuote(hash)}`,
    ];
    if (safeInput.citekey) fmLines.push(`citekey: ${yamlQuote(String(safeInput.citekey).replace(/^@/, ""))}`);
    if (safeInput.zoteroParentKey) fmLines.push(`zotero_key: ${yamlQuote(String(safeInput.zoteroParentKey).toUpperCase())}`);
    if (safeInput.sourceNotePath) fmLines.push(`source_note: ${yamlQuote(safeInput.sourceNotePath)}`);
    if (safeInput.dateISO) fmLines.push(`generated: ${yamlQuote(safeInput.dateISO)}`);
    if (opts.extraFrontmatter && typeof opts.extraFrontmatter === "object") {
      for (const [k, v] of Object.entries(opts.extraFrontmatter)) {
        if (/^[A-Za-z0-9_-]+$/.test(k) && v != null && String(v).trim() !== "") {
          fmLines.push(`${k}: ${yamlQuote(v)}`);
        }
      }
    }
    fmLines.push("---");

    const noticeLine = "==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==";
    const headerParts = [fmLines.join("\n"), noticeLine];
    if (fallbackLinks.length) {
      headerParts.push("", `**Quick Links:** ${fallbackLinks.join("  ·  ")}`);
    }
    headerParts.push("", excalidrawBody, "");

    return {
      markdown: headerParts.join("\n"),
      hash,
      elements: builder.elements,
      appState,
      elementLinks: linkEntries,
      textElements: textEntries,
      bounds,
      topLevelCards: builder.topLevelCards,
      meta: { layout, theme: themeName, groupCount: groups.length },
    };
  }

  // ── Shared Vector Helpers (SVG & Pure-JS PDF 1.4) ─────────────────────────

  const EMOJI_STRIP_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0E}\u{FE0F}\u{200D}]+/gu;

  function stripLeadingVisualGlyph(str) {
    return String(str || "")
      .replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "")
      .replace(/^[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u25CF\u25CB\u25AA\u25AB\u25C8\u2022\uFE0E\uFE0F\u200D\s]+/u, "")
      .trim();
  }

  function escapeXml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function cleanVectorLine(line, { isFirstLine = false, hasSwatch = false } = {}) {
    let s = String(line || "");
    s = s.replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "");
    s = s.replace(/\uFF03/g, "#");
    s = s.replace(/\u275D\s*/g, ""); // ❝ (quote already starts with “)
    s = s.replace(/\u25B8\s*/g, "\u2022 "); // ▸ -> •
    s = s.replace(/\u21B3\s*/g, "\u203A "); // ↳ -> ›
    s = s.replace(/\u2605\s*/g, "\u2022 "); // ★ -> •
    s = s.replace(/\u2726\s*/g, "\u2022 "); // ✦ -> •
    s = s.replace(/\u25C8\s*/g, ""); // ◈ (rendered via vector swatch dot)
    s = s.replace(/[\u25CF\u25CB\u25AA\u25AB]\s*/g, ""); // ● ○ ▪ ▫ (rendered via vector circle dot)
    s = s.replace(EMOJI_STRIP_RE, "");
    if (isFirstLine && hasSwatch) {
      s = s.replace(/^\s+/, "");
    } else {
      // Preserve intentional hanging indent ("  ") while trimming orphaned space left by leading emoji
      s = s.replace(/^\s{1}(?=\S)/, "");
    }
    return s;
  }

  function resolveExternalUri(rawLink, opts = {}) {
    const s = String(rawLink || "").trim();
    if (!s) return null;
    if (/^(?:https?:|zotero:|obsidian:)/i.test(s)) return s;
    const wiki = /^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(s);
    if (wiki && opts.obsidianVaultName) {
      const target = wiki[1].split("#")[0].trim();
      if (target) {
        return `obsidian://open?vault=${encodeURIComponent(String(opts.obsidianVaultName))}&file=${encodeURIComponent(target)}`;
      }
    }
    return null;
  }

  function cornerRadiusForRect(el) {
    if (!el || !el.roundness) return 0;
    return Math.min(12, Math.floor(Math.min(el.width, el.height) * 0.24));
  }

  function computeArrowGeometry(el) {
    const pts = Array.isArray(el.points) && el.points.length >= 2 ? el.points : [[0, 0], [1, 0]];
    const p0 = [el.x + pts[0][0], el.y + pts[0][1]];
    const ctrl = pts.length >= 3 ? [el.x + pts[1][0], el.y + pts[1][1]] : null;
    const last = pts[pts.length - 1];
    const p2 = [el.x + last[0], el.y + last[1]];
    const ref = ctrl || p0;
    let dx = p2[0] - ref[0];
    let dy = p2[1] - ref[1];
    let len = Math.hypot(dx, dy);
    if (len < 0.001) {
      dx = p2[0] - p0[0];
      dy = p2[1] - p0[1];
      len = Math.hypot(dx, dy) || 1;
    }
    const ux = dx / len;
    const uy = dy / len;
    const headLen = 10;
    const headHalfW = 4.6;
    const lineEnd = [p2[0] - ux * (headLen * 0.68), p2[1] - uy * (headLen * 0.68)];
    const leftWing = [p2[0] - ux * headLen - uy * headHalfW, p2[1] - uy * headLen + ux * headHalfW];
    const rightWing = [p2[0] - ux * headLen + uy * headHalfW, p2[1] - uy * headLen - ux * headHalfW];
    return { p0, ctrl, p2, lineEnd, leftWing, rightWing };
  }

  function isInnerClippedBand(el) {
    return (
      el &&
      el.type === "rectangle" &&
      el.strokeWidth === 0 &&
      !el.roundness &&
      el.customData &&
      Boolean(el.customData.tptParentCardId)
    );
  }

  // ── Pure-JS Vector SVG Poster Renderer ────────────────────────────────────

  function renderVisualBoardSVG(input, opts = {}) {
    const { builder, bounds, layout, themeName, groups } = buildCanvasLayout(input, opts);
    const T = builder.theme;
    const defaultPad = T.isAtelier && layout !== "slides" ? 56 : 40;
    const pad = Math.max(16, Number(opts.padding) || defaultPad);
    const width = Math.ceil(bounds.width + pad * 2);
    const height = Math.ceil(bounds.height + pad * 2);
    const byId = new Map(builder.elements.map((e) => [e.id, e]));

    const defs = [];
    const clipIdMap = new Map();
    for (const el of builder.elements) {
      if (isInnerClippedBand(el)) {
        const pid = el.customData.tptParentCardId;
        if (!clipIdMap.has(pid)) {
          const parent = byId.get(pid);
          if (parent && parent.type === "rectangle") {
            const cid = `clip_${pid}`;
            const r = Math.max(0, cornerRadiusForRect(parent) - 1);
            defs.push(
              `<clipPath id="${cid}"><rect x="${parent.x + 1}" y="${parent.y + 1}" width="${Math.max(1, parent.width - 2)}" height="${Math.max(1, parent.height - 2)}" rx="${r}" ry="${r}"/></clipPath>`
            );
            clipIdMap.set(pid, cid);
          }
        }
      }
    }

    const fontStack = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
    const bodyParts = [];

    const wrapLink = (uri, inner) =>
      uri ? `<a href="${escapeXml(uri)}" xlink:href="${escapeXml(uri)}" target="_blank">${inner}</a>` : inner;

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);

      if (el.type === "rectangle") {
        const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
        const stroke =
          el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0 ? el.strokeColor : "none";
        const rx = cornerRadiusForRect(el);
        const clipAttr = isInnerClippedBand(el) && clipIdMap.has(el.customData.tptParentCardId)
          ? ` clip-path="url(#${clipIdMap.get(el.customData.tptParentCardId)})"`
          : "";
        const opAttr = el.opacity != null && el.opacity < 100 ? ` opacity="${(el.opacity / 100).toFixed(2)}"` : "";
        const rectTag = `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}"${rx > 0 ? ` rx="${rx}" ry="${rx}"` : ""} fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}"${stroke !== "none" ? ` stroke-width="${el.strokeWidth}"` : ""}${opAttr}${clipAttr}/>`;
        bodyParts.push(wrapLink(uri, rectTag));
        continue;
      }

      if (el.type === "ellipse") {
        if (el.customData && el.customData.tptExcalidrawOnly) continue;
        const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
        const stroke =
          el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0 ? el.strokeColor : "none";
        const cx = el.x + el.width / 2;
        const cy = el.y + el.height / 2;
        const rx = el.width / 2;
        const ry = el.height / 2;
        const opAttr = el.opacity != null && el.opacity < 100 ? ` opacity="${(el.opacity / 100).toFixed(2)}"` : "";
        if (Math.abs(rx - ry) < 0.25) {
          bodyParts.push(
            `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rx.toFixed(1)}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}"${stroke !== "none" ? ` stroke-width="${el.strokeWidth}"` : ""}${opAttr}/>`
          );
        } else {
          bodyParts.push(
            `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}"${stroke !== "none" ? ` stroke-width="${el.strokeWidth}"` : ""}${opAttr}/>`
          );
        }
        continue;
      }

      if (el.type === "arrow") {
        const g = computeArrowGeometry(el);
        const stroke = el.strokeColor || T.arrowNeutral;
        const sw = el.strokeWidth || 2;
        const opAttr = el.opacity != null && el.opacity < 100 ? ` opacity="${(el.opacity / 100).toFixed(2)}"` : "";
        const d = g.ctrl
          ? `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} Q ${g.ctrl[0].toFixed(1)} ${g.ctrl[1].toFixed(1)} ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`
          : `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} L ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`;
        const ptsAttr = `${g.p2[0].toFixed(1)},${g.p2[1].toFixed(1)} ${g.leftWing[0].toFixed(1)},${g.leftWing[1].toFixed(1)} ${g.rightWing[0].toFixed(1)},${g.rightWing[1].toFixed(1)}`;
        bodyParts.push(
          `<g${opAttr}><path d="${d}" fill="none" stroke="${escapeXml(stroke)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><polygon points="${ptsAttr}" fill="${escapeXml(stroke)}"/></g>`
        );
        continue;
      }

      if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fs = Number(el.fontSize) || 16;
        const lh = Number(el.lineHeight) || 1.32;
        const lineStep = fs * lh;
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBoldAll = cd.tptFontWeight === "bold";
        const isFirstBold = Boolean(cd.tptFirstLineBold);
        const swatchColor = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const swatchRing = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatchColor) : swatchColor;
        const dotR = fs >= 18 ? 6 : fs >= 14 ? 4.8 : 4;
        const dotAdvance = dotR * 2 + 7;

        const cleanLines = rawLines.map((ln, idx) =>
          cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatchColor) })
        );

        const groupPieces = [];
        if (cd.tptEdgeLabel) {
          groupPieces.push(
            `<rect x="${el.x - 4}" y="${el.y - 2}" width="${el.width + 8}" height="${el.height + 4}" rx="4" ry="4" fill="${escapeXml(T.edgeLabelBg)}" opacity="0.94"/>`
          );
        }

        const blockH = cleanLines.length * lineStep;
        const startTopY =
          container && el.verticalAlign === "middle"
            ? container.y + (container.height - blockH) / 2
            : el.y;
        const centerX = container ? container.x + container.width / 2 : el.x + el.width / 2;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const line = cleanLines[idx];
          const baselineY = startTopY + idx * lineStep + fs * 0.86;
          const bold = isBoldAll || (isFirstBold && idx === 0);
          const weightAttr = bold ? ' font-weight="700"' : ' font-weight="400"';
          const drawDot = idx === 0 && Boolean(swatchColor);

          if (isCentered) {
            if (drawDot) {
              const estW = measureLineWidth(line, fs) * (bold ? 0.96 : 0.92);
              const totalW = dotAdvance + estW;
              const startX = centerX - totalW / 2;
              const dotCx = startX + dotR;
              const dotCy = baselineY - fs * 0.32;
              groupPieces.push(
                `<circle cx="${dotCx.toFixed(1)}" cy="${dotCy.toFixed(1)}" r="${dotR}" fill="${escapeXml(swatchColor)}" stroke="${escapeXml(swatchRing)}" stroke-width="1.2"/>`
              );
              groupPieces.push(
                `<text x="${(startX + dotAdvance).toFixed(1)}" y="${baselineY.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${weightAttr} fill="${escapeXml(el.strokeColor)}" text-anchor="start">${escapeXml(line)}</text>`
              );
            } else {
              groupPieces.push(
                `<text x="${centerX.toFixed(1)}" y="${baselineY.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${weightAttr} fill="${escapeXml(el.strokeColor)}" text-anchor="middle">${escapeXml(line)}</text>`
              );
            }
          } else {
            let textX = el.x;
            if (drawDot) {
              const dotCx = el.x + dotR + 1;
              const dotCy = baselineY - fs * 0.34;
              groupPieces.push(
                `<circle cx="${dotCx.toFixed(1)}" cy="${dotCy.toFixed(1)}" r="${dotR}" fill="${escapeXml(swatchColor)}" stroke="${escapeXml(swatchRing)}" stroke-width="1.4"/>`
              );
              textX = el.x + dotAdvance + 1;
            }
            groupPieces.push(
              `<text x="${textX.toFixed(1)}" y="${baselineY.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${weightAttr} fill="${escapeXml(el.strokeColor)}" text-anchor="start" xml:space="preserve">${escapeXml(line)}</text>`
            );
          }
        }

        const inner = groupPieces.length > 1 ? `<g>${groupPieces.join("")}</g>` : (groupPieces[0] || "");
        if (inner) bodyParts.push(wrapLink(uri, inner));
      }
    }

    const svg = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
      defs.length ? `<defs>${defs.join("")}</defs>` : "",
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${escapeXml(T.canvasBg)}"/>`,
      `<g transform="translate(${pad},${pad})">`,
      bodyParts.join("\n"),
      `</g>`,
      `</svg>`,
    ]
      .filter(Boolean)
      .join("\n");

    return {
      svg,
      width,
      height,
      bounds,
      meta: { layout, theme: themeName, groupCount: groups.length },
    };
  }

  // ── Pure-JS Self-Contained PDF 1.4 Vector Generator (Zero Dependencies) ───

  // Standard Adobe Type1 Helvetica character widths (per 1000 em units, ASCII 32..126)
  const HELV_WIDTHS = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ];

  const WINANSI_EXTRA = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
    0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
    0x017E: 0x9E, 0x0178: 0x9F,
  };

  const SCHOLARLY_TRANSLIT = {
    "\u2192": "->",
    "\u2190": "<-",
    "\u2194": "<->",
    "\u21D2": "=>",
    "\u2265": ">=",
    "\u2264": "<=",
    "\u2260": "!=",
    "\u2248": "~",
    "\u2212": "-",
    "\u2010": "-",
    "\u2011": "-",
    "\u2012": "-",
    "\u2015": "\u2014",
    "\u00A0": " ",
    "\u2009": " ",
    "\u202F": " ",
    "\u200B": "",
    "\u00AD": "",
  };

  function toWinAnsiBytes(text) {
    const bytes = [];
    for (const ch of Array.from(String(text || ""))) {
      const repl = SCHOLARLY_TRANSLIT[ch];
      if (repl !== undefined) {
        for (const rch of Array.from(repl)) {
          const rcp = rch.codePointAt(0);
          if (rcp >= 0x20 && rcp <= 0x7E) bytes.push(rcp);
          else if (WINANSI_EXTRA[rcp] !== undefined) bytes.push(WINANSI_EXTRA[rcp]);
        }
        continue;
      }
      const cp = ch.codePointAt(0);
      if (cp >= 0x20 && cp <= 0x7E) {
        bytes.push(cp);
      } else if (cp >= 0xA0 && cp <= 0xFF) {
        bytes.push(cp);
      } else if (WINANSI_EXTRA[cp] !== undefined) {
        bytes.push(WINANSI_EXTRA[cp]);
      } else {
        // Decompose Latin Extended characters (e.g. č, ł, ō) cleanly to base ASCII
        const norm = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
        for (const nch of Array.from(norm)) {
          const ncp = nch.codePointAt(0);
          if (ncp >= 0x20 && ncp <= 0x7E) bytes.push(ncp);
          else if (ncp >= 0xA0 && ncp <= 0xFF) bytes.push(ncp);
        }
      }
    }
    return bytes;
  }

  function encodePdfLiteralFromBytes(bytes) {
    let out = "(";
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i] & 0xFF;
      if (b === 0x28) out += "\\(";
      else if (b === 0x29) out += "\\)";
      else if (b === 0x5C) out += "\\\\";
      else if (b >= 0x20 && b <= 0x7E) out += String.fromCharCode(b);
      else out += "\\" + b.toString(8).padStart(3, "0");
    }
    return out + ")";
  }

  function encodePdfInfoUtf16Hex(text) {
    const s = String(text || "");
    let hex = "FEFF";
    for (let i = 0; i < s.length; i++) {
      hex += s.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0");
    }
    return `<${hex}>`;
  }

  function encodePdfUriLiteral(uri) {
    let encoded;
    try {
      encoded = encodeURI(String(uri || "").trim());
    } catch (_) {
      encoded = String(uri || "").trim();
    }
    let out = "(";
    for (let i = 0; i < encoded.length; i++) {
      const c = encoded.charCodeAt(i);
      if (c === 0x28) out += "\\(";
      else if (c === 0x29) out += "\\)";
      else if (c === 0x5C) out += "\\\\";
      else if (c >= 0x20 && c <= 0x7E) out += encoded[i];
      else out += "%" + (c & 0xFF).toString(16).toUpperCase().padStart(2, "0");
    }
    return out + ")";
  }

  function measurePdfHelveticaWidth(bytes, fontSizePt, isBold) {
    let units = 0;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b >= 32 && b <= 126) units += HELV_WIDTHS[b - 32];
      else if (b === 0x85 || b === 0x97) units += 1000;
      else if (b === 0x91 || b === 0x92) units += 222;
      else if (b === 0x93 || b === 0x94 || b === 0x9B || b === 0x8B) units += 333;
      else if (b === 0x95) units += 350;
      else if (b === 0xB7) units += 278;
      else units += 556;
    }
    return (units / 1000) * fontSizePt * (isBold ? 1.055 : 1.0);
  }

  function pdfNum(n) {
    const v = Math.round(Number(n) * 100) / 100;
    return Object.is(v, -0) ? "0" : String(v);
  }

  function pdfRgb(hex) {
    const [r, g, b] = hexToRgb(hex);
    return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
  }

  function pdfRoundedRectPath(x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    if (rad <= 0.1) {
      return `${pdfNum(x)} ${pdfNum(y)} ${pdfNum(w)} ${pdfNum(h)} re`;
    }
    const k = rad * 0.55228475;
    const x0 = x;
    const y0 = y;
    const x1 = x + w;
    const y1 = y + h;
    return [
      `${pdfNum(x0 + rad)} ${pdfNum(y0)} m`,
      `${pdfNum(x1 - rad)} ${pdfNum(y0)} l`,
      `${pdfNum(x1 - rad + k)} ${pdfNum(y0)} ${pdfNum(x1)} ${pdfNum(y0 + rad - k)} ${pdfNum(x1)} ${pdfNum(y0 + rad)} c`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad)} l`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad + k)} ${pdfNum(x1 - rad + k)} ${pdfNum(y1)} ${pdfNum(x1 - rad)} ${pdfNum(y1)} c`,
      `${pdfNum(x0 + rad)} ${pdfNum(y1)} l`,
      `${pdfNum(x0 + rad - k)} ${pdfNum(y1)} ${pdfNum(x0)} ${pdfNum(y1 - rad + k)} ${pdfNum(x0)} ${pdfNum(y1 - rad)} c`,
      `${pdfNum(x0)} ${pdfNum(y0 + rad)} l`,
      `${pdfNum(x0)} ${pdfNum(y0 + rad - k)} ${pdfNum(x0 + rad - k)} ${pdfNum(y0)} ${pdfNum(x0 + rad)} ${pdfNum(y0)} c`,
      "h",
    ].join(" ");
  }

  function pdfCirclePath(cx, cy, r) {
    const k = r * 0.55228475;
    return [
      `${pdfNum(cx + r)} ${pdfNum(cy)} m`,
      `${pdfNum(cx + r)} ${pdfNum(cy + k)} ${pdfNum(cx + k)} ${pdfNum(cy + r)} ${pdfNum(cx)} ${pdfNum(cy + r)} c`,
      `${pdfNum(cx - k)} ${pdfNum(cy + r)} ${pdfNum(cx - r)} ${pdfNum(cy + k)} ${pdfNum(cx - r)} ${pdfNum(cy)} c`,
      `${pdfNum(cx - r)} ${pdfNum(cy - k)} ${pdfNum(cx - k)} ${pdfNum(cy - r)} ${pdfNum(cx)} ${pdfNum(cy - r)} c`,
      `${pdfNum(cx + k)} ${pdfNum(cy - r)} ${pdfNum(cx + r)} ${pdfNum(cy - k)} ${pdfNum(cx + r)} ${pdfNum(cy)} c`,
      "h",
    ].join(" ");
  }

  function renderBuilderToPdfPage(builder, { pageW, pageH, scale, pad = 0, opts = {} }) {
    const T = builder.theme;
    const px = (cx) => (cx + pad) * scale;
    const py = (cy) => pageH - (cy + pad) * scale;
    const ps = (len) => len * scale;

    const byId = new Map(builder.elements.map((e) => [e.id, e]));
    const ops = [];

    // Background fill covering entire page
    ops.push(`${pdfRgb(T.canvasBg)} rg 0 0 ${pdfNum(pageW)} ${pdfNum(pageH)} re f`);

    // Collect clickable link annotations (deduplicated against overlapping identical URIs)
    const linkAnnots = [];
    const registerLink = (uri, rectPdf) => {
      if (!uri) return;
      const [x1, y1, x2, y2] = rectPdf;
      if (x2 <= x1 || y2 <= y1) return;
      const dup = linkAnnots.some(
        (a) =>
          a.uri === uri &&
          Math.min(a.rect[2], x2) > Math.max(a.rect[0], x1) &&
          Math.min(a.rect[3], y2) > Math.max(a.rect[1], y1)
      );
      if (!dup) linkAnnots.push({ uri, rect: [x1, y1, x2, y2] });
    };

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);

      if (el.type === "rectangle") {
        const hasFill = Boolean(el.backgroundColor && el.backgroundColor !== "transparent");
        const hasStroke = Boolean(el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0);
        if (!hasFill && !hasStroke) continue;

        const rx = px(el.x);
        const ry = py(el.y + el.height);
        const rw = ps(el.width);
        const rh = ps(el.height);
        const rad = ps(cornerRadiusForRect(el));

        const clippedParent = isInnerClippedBand(el) ? byId.get(el.customData.tptParentCardId) : null;
        if (clippedParent && clippedParent.type === "rectangle") {
          const cx = px(clippedParent.x + 1);
          const cy = py(clippedParent.y + clippedParent.height - 1);
          const cw = ps(Math.max(1, clippedParent.width - 2));
          const ch = ps(Math.max(1, clippedParent.height - 2));
          const crad = ps(Math.max(0, cornerRadiusForRect(clippedParent) - 1));
          ops.push(`q ${pdfRoundedRectPath(cx, cy, cw, ch, crad)} W n`);
        }

        if (hasFill) ops.push(`${pdfRgb(el.backgroundColor)} rg`);
        if (hasStroke) ops.push(`${pdfRgb(el.strokeColor)} RG ${pdfNum(Math.max(0.5, ps(el.strokeWidth)))} w`);
        const paintOp = hasFill && hasStroke ? "B" : hasFill ? "f" : "S";
        ops.push(`${pdfRoundedRectPath(rx, ry, rw, rh, rad)} ${paintOp}`);

        if (clippedParent && clippedParent.type === "rectangle") {
          ops.push("Q");
        }

        if (uri) registerLink(uri, [rx, ry, rx + rw, ry + rh]);
        continue;
      }

      if (el.type === "ellipse") {
        if (el.customData && el.customData.tptExcalidrawOnly) continue;
        const hasFill = Boolean(el.backgroundColor && el.backgroundColor !== "transparent");
        const hasStroke = Boolean(el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0);
        if (!hasFill && !hasStroke) continue;
        const cx = px(el.x + el.width / 2);
        const cy = py(el.y + el.height / 2);
        const r = ps(Math.min(el.width, el.height) / 2);
        if (hasFill) ops.push(`${pdfRgb(el.backgroundColor)} rg`);
        if (hasStroke) ops.push(`${pdfRgb(el.strokeColor)} RG ${pdfNum(Math.max(0.5, ps(el.strokeWidth)))} w`);
        const paintOp = hasFill && hasStroke ? "B" : hasFill ? "f" : "S";
        ops.push(`${pdfCirclePath(cx, cy, r)} ${paintOp}`);
        continue;
      }

      if (el.type === "arrow") {
        const g = computeArrowGeometry(el);
        const stroke = el.strokeColor || T.arrowNeutral;
        const sw = Math.max(0.75, ps(el.strokeWidth || 2));
        const p0x = px(g.p0[0]);
        const p0y = py(g.p0[1]);
        const e1x = px(g.lineEnd[0]);
        const e1y = py(g.lineEnd[1]);

        ops.push(`q ${pdfRgb(stroke)} RG ${pdfRgb(stroke)} rg ${pdfNum(sw)} w 1 J 1 j`);
        if (g.ctrl) {
          const qx = px(g.ctrl[0]);
          const qy = py(g.ctrl[1]);
          const c1x = p0x + (2 / 3) * (qx - p0x);
          const c1y = p0y + (2 / 3) * (qy - p0y);
          const c2x = e1x + (2 / 3) * (qx - e1x);
          const c2y = e1y + (2 / 3) * (qy - e1y);
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(c1x)} ${pdfNum(c1y)} ${pdfNum(c2x)} ${pdfNum(c2y)} ${pdfNum(e1x)} ${pdfNum(e1y)} c S`);
        } else {
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(e1x)} ${pdfNum(e1y)} l S`);
        }
        ops.push(
          `${pdfNum(px(g.p2[0]))} ${pdfNum(py(g.p2[1]))} m ${pdfNum(px(g.leftWing[0]))} ${pdfNum(py(g.leftWing[1]))} l ${pdfNum(px(g.rightWing[0]))} ${pdfNum(py(g.rightWing[1]))} l h f Q`
        );
        continue;
      }

      if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fsCanvas = Number(el.fontSize) || 16;
        const fsPt = ps(fsCanvas);
        const lh = Number(el.lineHeight) || 1.32;
        const lineStepCanvas = fsCanvas * lh;
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBoldAll = cd.tptFontWeight === "bold";
        const isFirstBold = Boolean(cd.tptFirstLineBold);
        const swatchColor = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const swatchRing = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatchColor) : swatchColor;
        const dotRCanvas = fsCanvas >= 18 ? 6 : fsCanvas >= 14 ? 4.8 : 4;
        const dotAdvanceCanvas = dotRCanvas * 2 + 7;

        const cleanLines = rawLines.map((ln, idx) =>
          cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatchColor) })
        );

        if (cd.tptEdgeLabel) {
          const bx = px(el.x - 4);
          const by = py(el.y + el.height + 2);
          const bw = ps(el.width + 8);
          const bh = ps(el.height + 4);
          ops.push(`${pdfRgb(T.edgeLabelBg)} rg ${pdfRoundedRectPath(bx, by, bw, bh, ps(4))} f`);
        }

        const blockHCanvas = cleanLines.length * lineStepCanvas;
        const startTopY =
          container && el.verticalAlign === "middle"
            ? container.y + (container.height - blockHCanvas) / 2
            : el.y;
        const centerXCanvas = container ? container.x + container.width / 2 : el.x + el.width / 2;
        const parentCard = cd.tptParentCardId ? byId.get(cd.tptParentCardId) : null;
        const availRightCanvas = container
          ? container.x + container.width - 8
          : parentCard
          ? parentCard.x + parentCard.width - 18
          : el.x + el.width + 20;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const lineStr = cleanLines[idx];
          const bytes = toWinAnsiBytes(lineStr);
          if (!bytes.length && !(idx === 0 && swatchColor)) continue;

          const baselineYCanvas = startTopY + idx * lineStepCanvas + fsCanvas * 0.85;
          const bold = isBoldAll || (isFirstBold && idx === 0);
          const fontTag = bold ? "/F2" : "/F1";
          const drawDot = idx === 0 && Boolean(swatchColor);
          const textWidthPt = measurePdfHelveticaWidth(bytes, fsPt, bold);
          const dotAdvPt = ps(dotAdvanceCanvas);
          const dotRPt = ps(dotRCanvas);

          let textXPt;
          let maxLineWPt;

          if (isCentered) {
            const boxMaxW = container ? ps(container.width - 16) : ps(Math.max(el.width, 40));
            if (drawDot) {
              const totalW = Math.min(boxMaxW, dotAdvPt + textWidthPt);
              const startX = px(centerXCanvas) - totalW / 2;
              const dotCx = startX + dotRPt;
              const dotCy = py(baselineYCanvas - fsCanvas * 0.32);
              ops.push(
                `${pdfRgb(swatchColor)} rg ${pdfRgb(swatchRing)} RG ${pdfNum(Math.max(0.5, ps(1.2)))} w ${pdfCirclePath(dotCx, dotCy, dotRPt)} B`
              );
              textXPt = startX + dotAdvPt;
              maxLineWPt = Math.max(20, boxMaxW - dotAdvPt);
            } else {
              const clampedW = Math.min(boxMaxW, textWidthPt);
              textXPt = px(centerXCanvas) - clampedW / 2;
              maxLineWPt = boxMaxW;
            }
          } else {
            let startCanvasX = el.x;
            if (drawDot) {
              const dotCx = px(el.x + dotRCanvas + 1);
              const dotCy = py(baselineYCanvas - fsCanvas * 0.34);
              ops.push(
                `${pdfRgb(swatchColor)} rg ${pdfRgb(swatchRing)} RG ${pdfNum(Math.max(0.5, ps(1.3)))} w ${pdfCirclePath(dotCx, dotCy, dotRPt)} B`
              );
              startCanvasX = el.x + dotAdvanceCanvas + 1;
            }
            textXPt = px(startCanvasX);
            maxLineWPt = Math.max(24, ps(availRightCanvas - startCanvasX));
          }

          if (bytes.length) {
            const tz = textWidthPt > maxLineWPt && textWidthPt > 0
              ? Math.max(76, Math.floor((maxLineWPt / textWidthPt) * 100))
              : 100;
            const tzCmd = tz < 100 ? `${tz} Tz ` : "";
            const resetTz = tz < 100 ? " 100 Tz" : "";
            ops.push(
              `BT ${fontTag} ${pdfNum(fsPt)} Tf ${pdfRgb(el.strokeColor)} rg ${tzCmd}1 0 0 1 ${pdfNum(textXPt)} ${pdfNum(py(baselineYCanvas))} Tm ${encodePdfLiteralFromBytes(bytes)} Tj${resetTz} ET`
            );
          }
        }

        if (uri) {
          registerLink(uri, [px(el.x), py(el.y + el.height), px(el.x + el.width), py(el.y)]);
        }
      }
    }

    return { contentStream: ops.join("\n") + "\n", linkAnnots, pageW, pageH };
  }

  function assembleMultiPagePdf(pageSpecs, { title = "Taxonomy Visual Book", subject = "Taxonomy Triage" } = {}) {
    const titleLiteral = encodePdfInfoUtf16Hex(cleanVectorLine(title));
    const subjectLiteral = encodePdfInfoUtf16Hex(cleanVectorLine(subject));

    // Reserve Obj 1..5: Catalog, Info, Pages (patched after building kids), Font F1, Font F2
    const objects = [
      "<< /Type /Catalog /Pages 3 0 R >>",
      `<< /Title ${titleLiteral} /Subject ${subjectLiteral} /Creator (Taxonomy Triage) /Producer (TaxonomyVisualBookCore PDF 1.4) >>`,
      "", // placeholder for Obj 3 (/Pages)
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    ];

    const pageObjIds = [];
    let totalLinks = 0;

    for (const pg of pageSpecs) {
      const streamObjId = objects.length + 1;
      objects.push(`<< /Length ${pg.contentStream.length} >>\nstream\n${pg.contentStream}endstream`);

      const pageObjId = objects.length + 1;
      pageObjIds.push(pageObjId);
      const annotStartId = pageObjId + 1;
      const annots = Array.isArray(pg.linkAnnots) ? pg.linkAnnots : [];
      totalLinks += annots.length;
      const annotRefs = annots.map((_, i) => `${annotStartId + i} 0 R`).join(" ");

      const pageDictParts = [
        "/Type /Page",
        "/Parent 3 0 R",
        `/MediaBox [0 0 ${pdfNum(pg.pageW)} ${pdfNum(pg.pageH)}]`,
        "/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >>",
        `/Contents ${streamObjId} 0 R`,
      ];
      if (annots.length) pageDictParts.push(`/Annots [${annotRefs}]`);
      objects.push(`<< ${pageDictParts.join(" ")} >>`);

      for (const a of annots) {
        const r = a.rect.map(pdfNum).join(" ");
        objects.push(
          `<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI ${encodePdfUriLiteral(a.uri)} >> >>`
        );
      }
    }

    objects[2] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>`;

    const chunks = [];
    let byteOffset = 0;
    const pushStr = (s) => {
      chunks.push(s);
      byteOffset += s.length;
    };

    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteOffset);
      pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
    }

    const xrefOffset = byteOffset;
    pushStr(`xref\n0 ${objects.length + 1}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i++) {
      pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 2 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const bytes = new Uint8Array(byteOffset);
    let pos = 0;
    for (const ch of chunks) {
      for (let i = 0; i < ch.length; i++) {
        bytes[pos++] = ch.charCodeAt(i) & 0xFF;
      }
    }

    return { bytes, pageCount: pageObjIds.length, linkCount: totalLinks };
  }

  function renderSlideDeckPDF(input, opts = {}) {
    const safeInput = input && typeof input === "object" ? input : {};
    const themeName = normalizeThemeName(opts.theme);
    const groups = (Array.isArray(safeInput.groups) ? safeInput.groups : []).filter(
      (g) => g && ((Array.isArray(g.quotes) && g.quotes.length) || (Array.isArray(g.takeaways) && g.takeaways.length))
    );
    const slotMap = new Map();
    for (const g of groups) {
      if (g.slot && g.slot.num != null) slotMap.set(String(g.slot.num), g.slot);
    }
    const model = buildSlideDeckModel(safeInput, groups);
    const scale = 0.75; // 1280x720 -> 960x540 pt exact 16:9 widescreen PDF
    const pageW = Math.round(SLIDE_W * scale * 100) / 100;
    const pageH = Math.round(SLIDE_H * scale * 100) / 100;

    const seedBase =
      opts.seedBase != null
        ? Number(opts.seedBase)
        : parseInt(computeContentHash(`${safeInput.title || ""}|slides|${themeName}`).slice(0, 8), 16);

    const pageSpecs = [];
    for (let i = 0; i < 5; i++) {
      const b = createCanvasBuilder(themeName, seedBase + i * 97);
      renderSlideContent(b, i, model, safeInput, groups, slotMap, 0, 0);
      pageSpecs.push(renderBuilderToPdfPage(b, { pageW, pageH, scale, pad: 0, opts }));
    }

    const pdf = assembleMultiPagePdf(pageSpecs, {
      title: safeInput.title || "Seminar Slide Deck",
      subject: `Seminar Slide Deck (16:9, ${themeName} theme) — Taxonomy Triage`,
    });

    return {
      bytes: pdf.bytes,
      widthPt: pageW,
      heightPt: pageH,
      pageCount: pdf.pageCount,
      bounds: { width: SLIDE_W, height: SLIDE_H },
      linkCount: pdf.linkCount,
      meta: { layout: "slides", theme: themeName, groupCount: groups.length, slideCount: pdf.pageCount },
    };
  }

  function renderVisualBookPDF(input, opts = {}) {
    if (String(opts.layout || "").toLowerCase() === "slides") {
      return renderSlideDeckPDF(input, opts);
    }
    const { builder, bounds, layout, themeName, groups, safeInput } = buildCanvasLayout(input, opts);
    const defaultPad = builder.theme.isAtelier && layout !== "slides" ? 56 : 40;
    const pad = Math.max(16, Number(opts.padding) || defaultPad);
    const canvasW = bounds.width + pad * 2;
    const canvasH = bounds.height + pad * 2;
    // Standard 96->72 DPI (0.75 pt/px) clamped strictly within PDF 1.4's 14400 pt page limit
    const scale = Math.min(0.75, 14000 / Math.max(canvasW, canvasH, 1));
    const pageW = Math.round(canvasW * scale * 100) / 100;
    const pageH = Math.round(canvasH * scale * 100) / 100;

    const pageSpec = renderBuilderToPdfPage(builder, { pageW, pageH, scale, pad, opts });
    const pdf = assembleMultiPagePdf([pageSpec], {
      title: safeInput.title || "Taxonomy Visual Book",
      subject: `${layout} layout (${themeName} theme) — Taxonomy Triage`,
    });

    return {
      bytes: pdf.bytes,
      widthPt: pageW,
      heightPt: pageH,
      pageCount: 1,
      bounds,
      linkCount: pdf.linkCount,
      meta: { layout, theme: themeName, groupCount: groups.length },
    };
  }

  // ── Plan & Offline Highlight Normalizers ──────────────────────────────────

  function buildVisualBookFromPlan({
    plan,
    taxonomy,
    title = "Document",
    subtitle = "",
    citekey = "",
    citation = "",
    sourceNotePath = "",
    pdfPath = "",
    zoteroParentKey = "",
    zoteroLibPath = "library",
    thesis = "",
    modelLabel = "",
    dateISO = "",
    linkFor = null,
    diagram = null,
    projectConnections = null,
    projectConnectionsList = null,
    includeSlots = null,
    activeProfiles = null,
    includeTaxonomyKey = false,
    includeObjectiveBrief = false,
  } = {}) {
    const slots = taxonomy && Array.isArray(taxonomy.slots) ? taxonomy.slots : [];
    const includeSet = Array.isArray(includeSlots) ? new Set(includeSlots.map(String)) : null;
    const filteredHighlights = (plan?.highlights || []).filter((h) => !includeSet || includeSet.has(String(h.slot)));
    const byId = new Map(filteredHighlights.map((h) => [h.id, h]));

    const resolveUrl = (h) => {
      if (typeof linkFor === "function") return linkFor(h);
      return h.linkUrl || "";
    };

    const dedupeLinksByLabel = (links) => {
      const out = [];
      const seen = new Set();
      for (const ln of Array.isArray(links) ? links : []) {
        if (!ln || !ln.label) continue;
        const k = String(ln.label).trim().toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(ln);
      }
      return out;
    };

    const groups = [];
    for (const s of slots) {
      if (includeSet && !includeSet.has(String(s.num))) continue;
      const slotHl = filteredHighlights.filter((h) => String(h.slot) === String(s.num));
      if (!slotHl.length) continue;

      const slotTw = (plan?.takeaways || [])
        .filter((t) => String(t.slot) === String(s.num) && (t.highlightIds || []).some((id) => byId.has(id)))
        .map((t) => ({
          text: t.text,
          links: dedupeLinksByLabel(
            (t.highlightIds || [])
              .map((id) => byId.get(id))
              .filter(Boolean)
              .map((h) => ({ label: `p. ${h.pageLabel}`, url: resolveUrl(h) }))
          ),
        }));

      groups.push({
        slot: { num: s.num, hex: s.hex, name: s.name, label: s.label, emoji: s.emoji },
        takeaways: slotTw,
        quotes: slotHl.map((h) => ({
          text: h.text,
          reason: h.reason || "",
          pageLabel: h.pageLabel || "",
          linkUrl: resolveUrl(h),
        })),
      });
    }

    const rawSrcList =
      Array.isArray(projectConnectionsList) && projectConnectionsList.length
        ? projectConnectionsList
        : Array.isArray(plan?.projectConnectionsList) && plan.projectConnectionsList.length
        ? plan.projectConnectionsList
        : projectConnections || plan?.projectConnections
        ? [projectConnections || plan?.projectConnections]
        : [];

    const resolvedConnectionsList = [];
    for (const srcConn of rawSrcList) {
      if (!srcConn || !Array.isArray(srcConn.items) || !srcConn.items.length) continue;
      const items = srcConn.items
        .map((it) => {
          const validIds = (Array.isArray(it.highlightIds) ? it.highlightIds : []).filter((id) => byId.has(id));
          if (!validIds.length && (!Array.isArray(it.links) || !it.links.length)) return null;
          const links = dedupeLinksByLabel(
            validIds.length
              ? validIds.map((id) => {
                  const h = byId.get(id);
                  return { label: `p. ${h.pageLabel}`, url: resolveUrl(h) };
                })
              : it.links
          );
          return {
            lens: it.lens || "Project Lens",
            text: it.text,
            highlightIds: validIds,
            links,
          };
        })
        .filter(Boolean);
      if (items.length) {
        const entry = {
          profileId: srcConn.profileId || "",
          projectTitle: srcConn.projectTitle || "Research Objectives",
          items,
        };
        if (srcConn.color) entry.color = validHex(srcConn.color, "");
        resolvedConnectionsList.push(entry);
      }
    }
    const resolvedConnections = resolvedConnectionsList[0] || null;

    const taxonomyKeySlots = slots.filter((s) => s && s.enabled !== false && (!includeSet || includeSet.has(String(s.num))));
    const objectiveBriefs = Array.isArray(activeProfiles)
      ? activeProfiles.filter((p) => p && p.enabled !== false && !p.archived && (p.objective || p.contextBrief || (p.lensEntries && p.lensEntries.length) || (p.lenses && p.lenses.length)))
      : [];

    return {
      title,
      subtitle,
      citekey,
      citation,
      sourceNotePath,
      pdfPath,
      zoteroParentKey,
      zoteroLibPath,
      thesis,
      modelLabel,
      dateISO: dateISO || new Date().toISOString().slice(0, 10),
      stats: {
        verified: filteredHighlights.length,
        skipped: (plan?.skipped || []).length,
        pagesScanned: plan?.pagesScanned || 0,
        mode: "ai",
      },
      groups,
      diagram: diagram || plan?.diagram || null,
      projectConnections: resolvedConnections,
      projectConnectionsList: resolvedConnectionsList,
      taxonomyKeySlots,
      objectiveBriefs,
      includeTaxonomyKey: Boolean(includeTaxonomyKey),
      includeObjectiveBrief: Boolean(includeObjectiveBrief),
    };
  }

  // Offline / Zero-AI extractor for existing Markdown highlights, spans, ZotFlow callouts & [!tnt-N] callouts
  function parseColorHexLoose(raw) {
    const s = String(raw || "").trim();
    const hex8 = /^#([0-9a-f]{6})[0-9a-f]{2}$/i.exec(s);
    if (hex8) return "#" + hex8[1].toUpperCase();
    const hex6 = /^#?([0-9a-f]{6})$/i.exec(s);
    if (hex6) return "#" + hex6[1].toUpperCase();
    const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
    if (hex3) return ("#" + hex3[1] + hex3[1] + hex3[2] + hex3[2] + hex3[3] + hex3[3]).toUpperCase();
    const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    if (rgb) return rgbToHex(Number(rgb[1]), Number(rgb[2]), Number(rgb[3])).toUpperCase();
    return "";
  }

  function matchHexToActiveSlot(hex, markClass, slots) {
    const list = Array.isArray(slots) ? slots : [];
    if (markClass) {
      const m = /^hl-([a-z0-9-]+)$/i.exec(markClass.trim());
      if (m) {
        const key = m[1].toLowerCase();
        const byMark = list.find(
          (s) =>
            String(s.mark || "").toLowerCase() === `hl-${key}` ||
            String(s.id || "").toLowerCase() === key ||
            String(s.name || "").toLowerCase().includes(key)
        );
        if (byMark) return byMark;
      }
    }
    const norm = parseColorHexLoose(hex);
    if (!norm) return null;
    const exact = list.find((s) => validHex(s.hex, "") === norm);
    if (exact) return exact;
    const [r1, g1, b1] = hexToRgb(norm);
    let best = null;
    let bestD = Infinity;
    for (const s of list) {
      const [r2, g2, b2] = hexToRgb(s.hex);
      const d = Math.hypot(r1 - r2, g1 - g2, b1 - b2);
      if (d <= 85 && d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  function stripTags(s) {
    return String(s || "")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractInlineLinkAndPage(str, fallbackLink = "") {
    const s = String(str || "");
    const md = /\[([^\]]+)\]\(((?:zotero:\/\/|obsidian:\/\/|https?:\/\/)[^)\s]+)\)/i.exec(s);
    if (md) {
      const pm = /(?:p\.?\s*|page[= ])([0-9ivxlcdm]+)/i.exec(md[1] + " " + md[2]);
      return { linkUrl: md[2], pageLabel: pm ? pm[1] : "" };
    }
    const wiki = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(s);
    if (wiki) {
      const pm = /(?:#page=|p\.?\s*)([0-9ivxlcdm]+)/i.exec(wiki[1] + " " + (wiki[2] || ""));
      return { linkUrl: `[[${wiki[1]}]]`, pageLabel: pm ? pm[1] : "" };
    }
    const bare = /((?:zotero:\/\/open-pdf\/|obsidian:\/\/zotflow\?)[^\s)\]<>"']+)/i.exec(s);
    if (bare) {
      const pm = /[?&]page=(\d+)/i.exec(bare[1]);
      return { linkUrl: bare[1], pageLabel: pm ? pm[1] : "" };
    }
    return { linkUrl: fallbackLink || "", pageLabel: "" };
  }

  function extractMarkdownHighlightsForOfflineBook(markdownText, taxonomy, { fallbackLinkUrl = "" } = {}) {
    const slots = taxonomy && Array.isArray(taxonomy.slots) ? taxonomy.slots : [];
    const slotByNum = new Map(slots.map((s) => [String(s.num), s]));
    const lines = String(markdownText || "").replace(/\r\n?/g, "\n").split("\n");
    const groupsMap = new Map();

    const ensureGroup = (slotObj) => {
      const key = String(slotObj.num || slotObj.hex || slotObj.name);
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          slot: {
            num: String(slotObj.num || "custom"),
            hex: validHex(slotObj.hex, "#64748B"),
            name: slotObj.name || "Highlighted",
            label: slotObj.label || "",
            emoji: slotObj.emoji || "●",
          },
          takeaways: [],
          quotes: [],
          _seen: new Set(),
        });
      }
      return groupsMap.get(key);
    };

    const addQuote = (slotObj, text, reason, pageLabel, linkUrl) => {
      const clean = String(text || "").trim();
      if (!clean || clean.length < 4) return;
      const grp = ensureGroup(slotObj);
      const dedup = clean.toLowerCase().slice(0, 120);
      if (grp._seen.has(dedup)) return;
      grp._seen.add(dedup);
      grp.quotes.push({
        text: clean,
        reason: String(reason || "").trim(),
        pageLabel: String(pageLabel || "").trim(),
        linkUrl: linkUrl || fallbackLinkUrl || "",
      });
    };

    const inlinePatterns = [
      { re: /<span\s+[^>]*style=["'](?:[^"']*;)?\s*background-color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi },
      { re: /<span\s+[^>]*style=["'](?:[^"']*;)?\s*color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi },
      { re: /<mark\s+[^>]*class=["']([^"']+)["'][^>]*>([\s\S]*?)<\/mark>/gi, isMark: true },
      { re: /<u\s+[^>]*style=["'](?:[^"']*;)?\s*text-decoration-color:\s*([^"';]+)[^"']*["'][^>]*>([\s\S]*?)<\/u>/gi },
    ];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;

      // 1. Existing [!tnt-1..9] summary callouts
      const tntCallout = /^>\s*\[!tnt-([1-9])\][+-]?\s*(.*)$/i.exec(line);
      if (tntCallout) {
        const slot = slotByNum.get(tntCallout[1]);
        let j = i + 1;
        let inTakeaways = false;
        while (j < lines.length && /^>/.test(lines[j])) {
          const body = lines[j].replace(/^>\s?/, "").trim();
          if (/^\*\*Takeaways\*\*/i.test(body)) {
            inTakeaways = true;
            j++;
            continue;
          }
          if (/^\*\*Verified passages\*\*/i.test(body)) {
            inTakeaways = false;
            j++;
            continue;
          }
          if (slot && /^-\s+/.test(body)) {
            const rawItem = body.replace(/^-\s+/, "").trim();
            const linkInfo = extractInlineLinkAndPage(rawItem, fallbackLinkUrl);
            const stripped = rawItem
              .replace(/\s*—\s*(?:\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\)|p\.\s*\S+)\s*$/i, "")
              .replace(/\s*\((?:\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\)|p\.\s*\S+(?:,\s*[^)]+)?)\)\s*$/i, "")
              .replace(/^["“]|["”]$/g, "")
              .trim();
            if (inTakeaways) {
              const grp = ensureGroup(slot);
              if (stripped) {
                grp.takeaways.push({
                  text: stripped,
                  links: linkInfo.linkUrl ? [{ label: linkInfo.pageLabel ? `p. ${linkInfo.pageLabel}` : "Source", url: linkInfo.linkUrl }] : [],
                });
              }
            } else if (stripped && !/^\*\[AI\]/.test(stripped)) {
              let reason = "";
              if (j + 1 < lines.length && /^>\s+-\s+\*(?:\[AI\]|Note:)/.test(lines[j + 1])) {
                reason = lines[j + 1]
                  .replace(/^>\s+-\s+\*(?:\[AI\]|Note:)?\s*/i, "")
                  .replace(/\*$/, "")
                  .trim();
                j++;
              }
              addQuote(slot, stripped, reason, linkInfo.pageLabel, linkInfo.linkUrl);
            }
          }
          j++;
        }
        i = j - 1;
        continue;
      }

      // 2. ZotFlow literature-note callouts (> [!zotflow-highlight-#hex] ...)
      const zfCallout = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\]\s*(.*)$/i.exec(line);
      if (zfCallout) {
        const hex = parseColorHexLoose(zfCallout[2]);
        const linkInfo = extractInlineLinkAndPage(zfCallout[3], fallbackLinkUrl);
        const qParts = [];
        const cParts = [];
        let j = i + 1;
        while (j < lines.length && /^>/.test(lines[j])) {
          const body = lines[j].replace(/^>\s?/, "");
          if (/^<!--\s*ZF_ANNO_/.test(body.trim())) {
            j++;
            continue;
          }
          if (/^>\s*/.test(body)) {
            const q = body.replace(/^>\s?/, "").trim();
            if (q) qParts.push(q);
          } else if (body.trim()) {
            cParts.push(body.trim());
          }
          j++;
        }
        const text = stripTags(qParts.join(" ") || cParts.join(" "));
        const reason = qParts.length ? stripTags(cParts.join(" ")) : "";
        const slot = matchHexToActiveSlot(hex, "", slots) || {
          num: "custom",
          hex: hex || "#64748B",
          name: hex || "Highlight",
          label: "Manual Highlight",
          emoji: "🎨",
        };
        addQuote(slot, text, reason, linkInfo.pageLabel, linkInfo.linkUrl);
        i = j - 1;
        continue;
      }

      // 3. Inline Taxonomy Note-Taker spans, marks, and colored underlines
      if (!line.includes("<span") && !line.includes("<mark") && !line.includes("<u ")) continue;
      for (const pat of inlinePatterns) {
        pat.re.lastIndex = 0;
        let m;
        while ((m = pat.re.exec(line)) !== null) {
          const attr = m[1] || "";
          const inner = m[2] || "";
          const text = stripTags(inner);
          if (!text) continue;
          let slot = null;
          let fallbackHex = "";
          if (pat.isMark) {
            const markCls = attr.split(/\s+/).find((c) => c.startsWith("hl-")) || "";
            if (!markCls) continue;
            slot = matchHexToActiveSlot("", markCls, slots);
          } else {
            fallbackHex = parseColorHexLoose(attr);
            if (!fallbackHex) continue;
            slot = matchHexToActiveSlot(fallbackHex, "", slots);
          }
          const trailing = line.slice(m.index + m[0].length, m.index + m[0].length + 260);
          const linkInfo = extractInlineLinkAndPage(inner + " " + trailing, fallbackLinkUrl);
          addQuote(
            slot || {
              num: "custom",
              hex: fallbackHex || "#64748B",
              name: fallbackHex || "Highlight",
              label: "Manual Highlight",
              emoji: "🎨",
            },
            text,
            "",
            linkInfo.pageLabel,
            linkInfo.linkUrl
          );
        }
      }
    }

    // Preserve active taxonomy order, with custom colors at the end
    const order = slots.map((s) => String(s.num));
    return [...groupsMap.values()]
      .map(({ _seen, ...rest }) => rest)
      .sort((a, b) => {
        const ia = order.indexOf(String(a.slot.num));
        const ib = order.indexOf(String(b.slot.num));
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return String(a.slot.name).localeCompare(String(b.slot.name));
      });
  }

  return {
    VISUAL_BOOK_THEMES,
    ATELIER_THEME_IDS,
    normalizeThemeName,
    ensureContrast,
    validHex,
    hexToRgb,
    rgbToHex,
    mixHex,
    relativeLuminance,
    contrastRatio,
    getCanvasTheme,
    computeSlotPalette,
    measureLineWidth,
    wrapText,
    wrapTextToWidth,
    measureTextBlock,
    measureBoxHeight,
    computeContentHash,
    extractGeneratedHash,
    isUntouchedAutoGenerated,
    normalizeExcalidrawLink,
    renderVisualBookFile,
    renderVisualBoardSVG,
    renderVisualBookPDF,
    renderSlideDeckPDF,
    renderSlideDeckMarpMD,
    buildVisualBookFromPlan,
    extractMarkdownHighlightsForOfflineBook,
    matchHexToActiveSlot,
    parseColorHexLoose,
  };
});

  return module.exports;
})();

const ConstellationCore = (() => {
  const module = { exports: {} };
/* Taxonomy Constellation — Pure-JS Cross-Corpus Epistemic Synthesis & Discovery Core (MIT).
 * Zero DOM, Node fs, child_process, or network/fetch dependencies.
 * Byte-portable between Obsidian (Desktop & Mobile, isDesktopOnly: false) and Zotero 7/8+.
 */
(function (factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (typeof globalThis !== "undefined") globalThis.TaxonomyConstellationCore = api;
})(function () {
  "use strict";

  const SCHEMA_VERSION = "tct-corpus-v1";
  const ZOTERO_LOCAL_API_BASE = "http://localhost:23119";
  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const DASH_RE = /[\u00AD\-\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g;
  const SQUOTE_RE = /[\u2018\u2019\u201A\u201B]/g;
  const DQUOTE_RE = /[\u201C\u201D\u201E\u201F]/g;

  // ── 0. Global True-Color Circular Dot Standard (Zero U+1F338 Literals) ────

  const DEFAULT_SLOTS = [
    { num: "1", id: "yellow",  dot: "●", emoji: "●", hex: "#FFD400", name: "Yellow",         label: "Noteworthy, Emphasis, Important, Directives",                    mark: "hl-yellow" },
    { num: "2", id: "orange",  dot: "●", emoji: "●", hex: "#F19837", name: "Orange",         label: "Questions, Ethics, Conflict, Doubt, Ambiguity, Speculation",     mark: "hl-orange" },
    { num: "3", id: "red",     dot: "●", emoji: "●", hex: "#FF6666", name: "Red",            label: "Reserved, Consequential Emphasis, Imperatives",                  mark: "hl-red" },
    { num: "4", id: "green",   dot: "●", emoji: "●", hex: "#5FB236", name: "Green",          label: "Results, Findings, Assertions, Outcomes, Effects",               mark: "hl-green" },
    { num: "5", id: "blue",    dot: "●", emoji: "●", hex: "#2EA8E5", name: "Blue",           label: "Framework, Theories, Concepts, Variables, Terms",                mark: "hl-blue" },
    { num: "6", id: "violet",  dot: "●", emoji: "●", hex: "#9956BE", name: "Deep Violet",    label: "Purpose, Methods, Procedures, Research Questions, Hypotheses",   mark: "hl-violet" },
    { num: "7", id: "magenta", dot: "●", emoji: "●", hex: "#E56EEE", name: "Bright Magenta", label: "Knowledge Gaps, Further Research",                               mark: "hl-magenta" },
    { num: "8", id: "gray",    dot: "●", emoji: "●", hex: "#7E8386", name: "Slate Gray",     label: "Manavelins, Literature Abstracts, Archival Context",             mark: "hl-gray" },
    { num: "9", id: "white",   dot: "●", emoji: "●", hex: "#FFFFFF", name: "Pure White",     label: "Crisp White Standout Emphasis",                                  mark: "hl-white" },
  ];

  const EDGE_VISUAL_GRAMMAR = {
    "direct-citation": {
      color: "#64748B",
      width: 1.2,
      alpha: 0.32,
      uvAlpha: 0.05,
      dash: [],
      badge: "",
      label: "Direct Citation",
    },
    converges: {
      color: "#5FB236",
      width: 2.2,
      alpha: 0.85,
      uvAlpha: 1.0,
      dash: [],
      badge: "✓",
      label: "Converges",
    },
    contradicts: {
      color: "#F19837",
      width: 2.6,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [6, 4],
      badge: "⚡",
      label: "Contradicts",
    },
    friction: {
      color: "#F19837",
      width: 2.6,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [6, 4],
      badge: "⚡",
      label: "Dialectical Friction",
    },
    "gap-resolved": {
      color: "#E56EEE",
      colorTo: "#5FB236",
      width: 2.5,
      alpha: 0.92,
      uvAlpha: 1.0,
      dash: [],
      badge: "●→●",
      label: "Gap Resolved",
    },
    "gap-partial": {
      color: "#E56EEE",
      colorTo: "#5FB236",
      width: 2.4,
      alpha: 0.88,
      uvAlpha: 1.0,
      dash: [4, 4],
      badge: "●→●",
      label: "Gap Partially Resolved",
    },
    "swanson-abc": {
      color: "#FFD400",
      width: 3.0,
      alpha: 0.95,
      uvAlpha: 1.0,
      glow: 8,
      dash: [8, 4],
      badge: "B",
      label: "Swanson A-B-C Bridge",
    },
  };

  const ACADEMIC_STOPWORDS = new Set([
    "a", "about", "above", "across", "after", "again", "against", "all", "almost", "alone", "along",
    "already", "also", "although", "always", "am", "among", "an", "and", "another", "any", "anyone",
    "anything", "anyway", "anywhere", "are", "around", "as", "at", "back", "be", "became", "because",
    "become", "becomes", "becoming", "been", "before", "began", "begin", "behind", "being", "below",
    "beneath", "beside", "between", "beyond", "both", "but", "by", "can", "cannot", "could", "did",
    "do", "does", "doing", "done", "down", "during", "each", "either", "else", "enough", "even",
    "ever", "every", "everyone", "everything", "few", "first", "five", "for", "former", "formerly",
    "four", "from", "further", "generally", "get", "gets", "given", "go", "goes", "going", "got",
    "had", "has", "have", "having", "he", "hence", "her", "here", "hereafter", "hereby", "herein",
    "hers", "herself", "him", "himself", "his", "how", "however", "i", "ie", "eg", "if", "in",
    "indeed", "instead", "into", "is", "it", "its", "itself", "just", "keep", "kept", "know", "known",
    "large", "last", "latter", "least", "less", "let", "like", "likely", "little", "long", "made",
    "make", "makes", "making", "many", "may", "me", "meanwhile", "might", "more", "moreover", "most",
    "mostly", "much", "must", "my", "myself", "namely", "near", "neither", "never", "nevertheless",
    "new", "next", "nine", "no", "nobody", "none", "nor", "not", "nothing", "now", "nowhere", "of",
    "off", "often", "on", "once", "one", "only", "onto", "or", "other", "others", "otherwise", "our",
    "ours", "ourselves", "out", "over", "own", "part", "per", "perhaps", "please", "put", "quite",
    "rather", "re", "really", "regarding", "same", "say", "says", "second", "see", "seem", "seemed",
    "seeming", "seems", "seen", "several", "shall", "she", "should", "side", "since", "six", "so",
    "some", "somehow", "someone", "something", "sometime", "sometimes", "somewhere", "still", "such",
    "take", "taken", "ten", "than", "that", "the", "their", "theirs", "them", "themselves", "then",
    "thence", "there", "thereafter", "thereby", "therefore", "therein", "thereupon", "these", "they",
    "third", "this", "those", "though", "three", "through", "throughout", "thru", "thus", "to",
    "together", "too", "top", "toward", "towards", "two", "under", "until", "up", "upon", "us", "use",
    "used", "uses", "using", "various", "very", "via", "was", "way", "we", "well", "were", "what",
    "whatever", "when", "whence", "whenever", "where", "whereafter", "whereas", "whereby", "wherein",
    "whereupon", "wherever", "whether", "which", "while", "whither", "who", "whoever", "whole", "whom",
    "whose", "why", "will", "with", "within", "without", "would", "yet", "you", "your", "yours",
    "yourself", "yourselves",
    // Scholarly meta-stopwords (Spec §2.1)
    "study", "studies", "paper", "papers", "article", "articles", "author", "authors", "et", "al",
    "figure", "figures", "fig", "table", "tables", "section", "sections", "chapter", "result",
    "results", "finding", "findings", "show", "shows", "showed", "shown", "demonstrate",
    "demonstrates", "demonstrated", "suggest", "suggests", "suggested", "indicate", "indicates",
    "indicated", "significant", "significantly", "analysis", "analyses", "analyze", "analyzed",
    "data", "dataset", "sample", "samples", "participant", "participants", "method", "methods",
    "methodology", "approach", "approaches", "model", "models", "respectively", "examined",
    "examine", "examines", "investigate", "investigated", "investigating", "research", "researcher",
    "researchers", "work", "future", "prior", "previous", "current", "present", "found", "find",
    "reported", "report", "reports", "observed", "observe", "compare", "compared", "comparison",
    "compared", "evaluate", "evaluated", "evaluation", "test", "tested", "testing", "measure",
    "measured", "measures", "effect", "effects", "level", "levels", "rate", "rates", "score",
    "scores", "group", "groups", "condition", "conditions", "task", "tasks", "item", "items",
    "case", "cases", "type", "types", "form", "forms", "based", "related", "associated", "across",
    "higher", "lower", "greater", "smaller", "increase", "increased", "decrease", "decreased",
    "reduce", "reduced", "improve", "improved", "different", "difference", "differences", "similar",
    "important", "key", "main", "major", "high", "low", "overall", "total", "number", "percent",
    "percentage", "p", "n", "t", "f", "r", "b", "sd", "ci", "df", "se", "ns", "vs", "etc",
  ]);

  const SLOT_BM25_WEIGHTS = {
    "1": 1.15,
    "2": 1.20,
    "3": 1.15,
    "4": 1.25,
    "5": 1.30,
    "6": 1.10,
    "7": 1.25,
    "8": 0.60,
    "9": 1.15,
    custom: 1.00,
    soft: 1.00,
  };

  function validHex(v, fallback) {
    let s = String(v || "").trim();
    if (/^[0-9a-f]{6}$/i.test(s)) s = "#" + s;
    return HEX_RE.test(s) ? s.toUpperCase() : (fallback !== undefined ? fallback : "");
  }

  function hexToRgb(hex) {
    const h = validHex(hex, "#888888").slice(1);
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    const cl = (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
    return (
      "#" +
      [cl(r), cl(g), cl(b)]
        .map((c) => c.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function renderSlotDotHtml(slotOrHex, { lightModeSafe = true, proseMirror = false } = {}) {
    const rawHex = typeof slotOrHex === "string" ? slotOrHex : slotOrHex && slotOrHex.hex;
    const hex = validHex(rawHex, "#64748B");
    const isWhite = hex === "#FFFFFF" || relativeLuminance(hex) > 0.88;
    if (isWhite) {
      if (proseMirror) {
        return `<span style="color: ${hex}; background-color: #33415540; border-radius: 999px; padding: 0 2px;">●</span>`;
      }
      if (lightModeSafe) {
        return `<span class="tct-dot-white" style="color: ${hex}; -webkit-text-stroke: 0.6px #64748B;">●</span>`;
      }
    }
    return `<span style="color: ${hex};">●</span>`;
  }

  // Uses Unicode codepoint escapes so zero literal U+1F338 glyphs appear anywhere in source.
  const LEGACY_GLYPH_RE = /[\u{1F534}-\u{1F7E4}\u{1F7E5}-\u{1F7EB}\u{1FA76}\u{26AA}\u{26AB}\u{1F338}\u{25CF}\u{25CB}\u{25AA}\u{25AB}\u{25C8}\u{FE0F}]+/gu;

  function stripLegacySlotGlyphs(str) {
    return String(str || "")
      .replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "")
      .replace(LEGACY_GLYPH_RE, "")
      .replace(/^\s+/, "")
      .trim();
  }

  function normalizeKey(str) {
    return String(str || "")
      .normalize("NFKC")
      .replace(SQUOTE_RE, "'")
      .replace(DQUOTE_RE, '"')
      .replace(DASH_RE, "")
      .replace(/\s+/g, "");
  }

  function fnv1a32(str, seed = 0x811c9dc5) {
    let h = seed >>> 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  function hashId(prefix, input) {
    const h1 = fnv1a32(input, 0x811c9dc5);
    const h2 = fnv1a32(input, 0x9e3779b9).slice(0, 4);
    return `${prefix}_${h1}${h2}`;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function unescapeHtml(s) {
    return String(s || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&amp;/gi, "&");
  }

  function stripTags(s) {
    return unescapeHtml(String(s || "").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeDoi(raw) {
    const s = String(raw || "")
      .trim()
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
      .replace(/^doi:\s*/i, "")
      .replace(/[.,;)\]]+$/, "")
      .trim()
      .toLowerCase();
    return /^10\.\d{4,9}\/\S+$/.test(s) ? s : "";
  }

  function normalizeTitleKey(title) {
    return String(title || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  function normalizeSurname(s) {
    return String(s || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "");
  }

  function parseColorRgba(raw) {
    const s = String(raw || "").trim();
    const hex8 = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
    if (hex8) {
      return {
        r: parseInt(hex8[1], 16),
        g: parseInt(hex8[2], 16),
        b: parseInt(hex8[3], 16),
        a: parseInt(hex8[4], 16) / 255,
        hex: ("#" + hex8[1] + hex8[2] + hex8[3]).toUpperCase(),
      };
    }
    const hex6 = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
    if (hex6) {
      return {
        r: parseInt(hex6[1], 16),
        g: parseInt(hex6[2], 16),
        b: parseInt(hex6[3], 16),
        a: 1,
        hex: ("#" + hex6[1] + hex6[2] + hex6[3]).toUpperCase(),
      };
    }
    const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(s);
    if (hex3) {
      const r = parseInt(hex3[1] + hex3[1], 16);
      const g = parseInt(hex3[2] + hex3[2], 16);
      const b = parseInt(hex3[3] + hex3[3], 16);
      return { r, g, b, a: 1, hex: rgbToHex(r, g, b) };
    }
    const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(s);
    if (rgba) {
      const r = Math.round(Number(rgba[1]));
      const g = Math.round(Number(rgba[2]));
      const b = Math.round(Number(rgba[3]));
      const a = rgba[4] != null ? Number(rgba[4]) : 1;
      return { r, g, b, a, hex: rgbToHex(r, g, b) };
    }
    return null;
  }

  function isSemanticManualColor(rgba, kind, matchedSlot, { isExplicitMark = false, isAiSpan = false } = {}) {
    if (!rgba) return false;
    if (isExplicitMark || isAiSpan) return true;
    const chroma = Math.max(rgba.r, rgba.g, rgba.b) - Math.min(rgba.r, rgba.g, rgba.b);
    if (kind === "bg") {
      // Reject opaque neutral/white/black paste backgrounds (e.g. rgb(255,255,255) from dark-mode copy-paste)
      if (chroma < 28 && rgba.a >= 0.92) return false;
      return rgba.a < 0.92 || chroma >= 28;
    }
    if (kind === "text") {
      // Allow explicit Slot 8 gray or Slot 9 pure white text highlights, reject dark/near-black default paste text
      if (chroma >= 28) return true;
      const isPureWhite = rgba.r >= 245 && rgba.g >= 245 && rgba.b >= 245;
      const isSlateGray = matchedSlot && String(matchedSlot.num) === "8" && rgba.r >= 95 && rgba.r <= 165;
      return isPureWhite || Boolean(isSlateGray);
    }
    return chroma >= 28 || Boolean(matchedSlot && (String(matchedSlot.num) === "8" || String(matchedSlot.num) === "9"));
  }

  function resolveSlotsList(taxonomy) {
    const raw =
      taxonomy && Array.isArray(taxonomy.slots)
        ? taxonomy.slots
        : Array.isArray(taxonomy)
        ? taxonomy
        : DEFAULT_SLOTS;
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const s = raw[i];
      if (!s || typeof s !== "object") continue;
      const num = String(s.num != null ? s.num : i + 1).trim();
      if (!/^[1-9]$/.test(num)) continue;
      const def = DEFAULT_SLOTS.find((d) => d.num === num) || DEFAULT_SLOTS[0];
      out.push({
        num,
        id: s.id || def.id,
        dot: "●",
        emoji: "●",
        hex: validHex(s.hex, def.hex),
        name: String(s.name || def.name).trim(),
        label: String(s.label || def.label).trim(),
        mark: String(s.mark || def.mark).trim(),
        enabled: s.enabled !== false,
      });
    }
    return out.length ? out : DEFAULT_SLOTS.map((d) => Object.assign({ enabled: true }, d));
  }

  function matchColorToSlot(hexOrRaw, markClass, slots) {
    const list = resolveSlotsList(slots);
    if (markClass) {
      const classes = String(markClass).trim().split(/\s+/);
      for (const cls of classes) {
        const m = /^hl-([a-z0-9-]+)$/i.exec(cls);
        if (!m) continue;
        const key = m[1].toLowerCase();
        const hit = list.find(
          (s) =>
            String(s.mark || "").toLowerCase() === `hl-${key}` ||
            String(s.id || "").toLowerCase() === key ||
            String(s.num) === key.replace(/^slot-/, "") ||
            String(s.name || "").toLowerCase().includes(key)
        );
        if (hit) return hit;
      }
    }
    const rgba = parseColorRgba(hexOrRaw);
    if (!rgba) return null;
    const exact = list.find((s) => validHex(s.hex, "") === rgba.hex);
    if (exact) return exact;
    let best = null;
    let bestDist = Infinity;
    for (const s of list) {
      const [sr, sg, sb] = hexToRgb(s.hex);
      const d = Math.hypot(rgba.r - sr, rgba.g - sg, rgba.b - sb);
      if (d <= 85 && d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  function parseYamlFrontmatter(md) {
    const src = String(md || "").replace(/\r\n?/g, "\n");
    const m = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(src);
    if (!m) return { fm: {}, bodyStart: 0, raw: "" };
    const lines = m[1].split("\n");
    const fm = {};
    let curKey = null;
    for (const line of lines) {
      if (/^\s*$/.test(line) || /^\s*#/.test(line)) continue;
      const listItem = /^\s*-\s+(.*)$/.exec(line);
      if (listItem && curKey) {
        if (!Array.isArray(fm[curKey])) fm[curKey] = [];
        fm[curKey].push(listItem[1].trim().replace(/^["']|["']$/g, ""));
        continue;
      }
      const kv = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
      if (kv) {
        const k = kv[1];
        const v = kv[2].trim();
        curKey = k;
        if (!v) {
          fm[k] = [];
        } else if (v === "true") {
          fm[k] = true;
        } else if (v === "false") {
          fm[k] = false;
        } else if (/^\[.*\]$/.test(v)) {
          // Parse YAML inline array respecting quoted items containing commas (e.g. ["Keller, H.", "Li, W."])
          const inner = v.slice(1, -1).trim();
          const arrItems = [];
          let cur = "";
          let quoteCh = "";
          for (let ci = 0; ci < inner.length; ci++) {
            const ch = inner[ci];
            if (quoteCh) {
              if (ch === quoteCh) quoteCh = "";
              else cur += ch;
            } else if (ch === '"' || ch === "'") {
              quoteCh = ch;
            } else if (ch === ",") {
              if (cur.trim()) arrItems.push(cur.trim());
              cur = "";
            } else {
              cur += ch;
            }
          }
          if (cur.trim()) arrItems.push(cur.trim());
          fm[k] = arrItems;
        } else {
          fm[k] = v.replace(/^["']|["']$/g, "");
        }
      }
    }
    return { fm, bodyStart: m[0].length, raw: m[1] };
  }

  function parseAuthorsList(raw) {
    if (!raw) return [];
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === "string"
      ? raw.split(/\s*(?:;|,(?=\s*[A-Z][a-z]+,)|\band\b|&)\s*/i)
      : [];
    const out = [];
    for (const item of arr) {
      if (!item) continue;
      if (typeof item === "object") {
        const family = String(item.family || item.lastName || item.name || "").trim();
        const given = String(item.given || item.firstName || "").trim();
        if (family) out.push({ family, given });
        continue;
      }
      const s = String(item).replace(/^\[\[|\]\]$/g, "").trim();
      if (!s) continue;
      if (s.includes(",")) {
        const [fam, giv] = s.split(",").map((x) => x.trim());
        if (fam) out.push({ family: fam, given: giv || "" });
      } else {
        const parts = s.split(/\s+/).filter(Boolean);
        if (parts.length === 1) out.push({ family: parts[0], given: "" });
        else out.push({ family: parts[parts.length - 1], given: parts.slice(0, -1).join(" ") });
      }
    }
    return out;
  }

  function formatDisplayAuthorYear(authors, year, fallbackTitle) {
    const list = Array.isArray(authors) ? authors.filter((a) => a && a.family) : [];
    const yStr = year ? ` (${year})` : " (n.d.)";
    if (!list.length) {
      const base = String(fallbackTitle || "Untitled").trim().slice(0, 28);
      return `${base}${yStr}`;
    }
    if (list.length === 1) return `${list[0].family}${yStr}`;
    if (list.length === 2) return `${list[0].family} & ${list[1].family}${yStr}`;
    return `${list[0].family} et al.${yStr}`;
  }

  function parseYearLoose(val) {
    if (typeof val === "number" && Number.isInteger(val) && val >= 1800 && val <= 2100) return val;
    const m = /\b(18\d{2}|19\d{2}|20\d{2})\b/.exec(String(val || ""));
    return m ? Number(m[1]) : null;
  }

  function inferPubStage(venue, doi, rawStage) {
    const s = String(rawStage || "").toLowerCase();
    if (s === "published" || s === "conference" || s === "preprint") return s;
    const hay = `${venue || ""} ${doi || ""}`.toLowerCase();
    if (/(?:arxiv|biorxiv|medrxiv|psyarxiv|socarxiv|ssrn|preprint|osf\.io|10\.48550\/arxiv|10\.1101\/)/i.test(hay)) {
      return "preprint";
    }
    if (/(?:proceedings|proc\.|conference|workshop|symposium|chi\b|neurips|icml|iclr|acl\b|cvpr|cscw|facc?t)/i.test(hay)) {
      return "conference";
    }
    return "published";
  }

  function extractInlineLocators(str) {
    const s = String(str || "");
    let zoteroPdfUri = "";
    let zotflowUri = "";
    let zoteroAnnotationKey = "";
    let zoteroAttachmentKey = "";
    let pageLabel = "";
    let wikiLink = "";

    const zotPdf = /(zotero:\/\/open-pdf\/[^\s)\]<>"']+)/i.exec(s);
    if (zotPdf) {
      zoteroPdfUri = zotPdf[1];
      const attM = /\/items\/([A-Za-z0-9]+)/.exec(zoteroPdfUri);
      if (attM) zoteroAttachmentKey = attM[1];
      const annM = /[?&]annotation=([A-Za-z0-9]+)/i.exec(zoteroPdfUri);
      if (annM) zoteroAnnotationKey = annM[1];
      const pgM = /[?&]page=([0-9ivxlcdm]+)/i.exec(zoteroPdfUri);
      if (pgM) pageLabel = pgM[1];
    }

    const zfM = /(obsidian:\/\/zotflow\?[^\s)\]<>"']+)/i.exec(s);
    if (zfM) {
      zotflowUri = zfM[1];
      const keyM = /[?&]key=([A-Za-z0-9]+)/i.exec(zotflowUri);
      if (keyM && !zoteroAnnotationKey) zoteroAnnotationKey = keyM[1];
    }

    const wikiM = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(s);
    if (wikiM) {
      wikiLink = `[[${wikiM[1]}${wikiM[2] ? "|" + wikiM[2] : ""}]]`;
      if (!pageLabel) {
        const pgM = /(?:#page=|p\.?\s*)([0-9ivxlcdm]+)/i.exec(wikiM[1] + " " + (wikiM[2] || ""));
        if (pgM) pageLabel = pgM[1];
      }
    }

    if (!pageLabel) {
      const pM = /\bp\.?\s*([0-9]{1,5}|[ivxlcdm]{1,6})\b/i.exec(s);
      if (pM) pageLabel = pM[1];
    }

    return { zoteroPdfUri, zotflowUri, zoteroAnnotationKey, zoteroAttachmentKey, pageLabel, wikiLink };
  }

  function extractCitedReferencesFromText(text) {
    const src = String(text || "");
    const dois = new Set();
    const citekeys = new Set();
    const zoteroKeys = new Set();
    const authorYearKeys = new Set();

    let m;
    const doiRe = /\b(10\.\d{4,9}\/[^\s<>"')\]}]+)/gi;
    while ((m = doiRe.exec(src)) !== null) {
      const d = normalizeDoi(m[1]);
      if (d) dois.add(d);
    }

    const ckRe = /(?:^|[\s([,;])@([A-Za-z][A-Za-z0-9_:-]{2,50})/g;
    while ((m = ckRe.exec(src)) !== null) {
      citekeys.add(m[1].replace(/[.,;:\]]+$/, ""));
    }

    const zkRe = /zotero:\/\/(?:select|open-pdf)\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/gi;
    while ((m = zkRe.exec(src)) !== null) {
      zoteroKeys.add(m[1].toUpperCase());
    }

    const ayRe = /\(([A-Z][a-zA-Z-]+)(?:\s+(?:et\s+al\.?|&\s*[A-Z][a-zA-Z-]+))?,?\s*(19\d{2}|20\d{2})\b/g;
    while ((m = ayRe.exec(src)) !== null) {
      const sn = normalizeSurname(m[1]);
      if (sn && sn.length >= 2) authorYearKeys.add(`${sn}:${m[2]}`);
    }

    return {
      dois: [...dois].sort(),
      citekeys: [...citekeys].sort(),
      zoteroKeys: [...zoteroKeys].sort(),
      authorYearKeys: [...authorYearKeys].sort(),
    };
  }

  // ── 1. Universal Epistemic Atom Harvester (Channels 1-5) ──────────────────

  function computeExcludedIntervalsForInlineScan(text) {
    const src = String(text || "");
    const ranges = [];
    const add = (start, end) => {
      if (end > start) ranges.push([start, end]);
    };

    // 1. YAML frontmatter
    const fm = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(src);
    if (fm) add(0, fm[0].length);

    // 2. Embedded summary, methodology pack, and palette detail blocks
    const blockRes = [
      /<!--\s*TNT_AI_SUMMARY_START\s*-->[\s\S]*?<!--\s*TNT_AI_SUMMARY_END\s*-->/gi,
      /<!--\s*TNT_METHODOLOGY_PACK_START\s*-->[\s\S]*?<!--\s*TNT_METHODOLOGY_PACK_END\s*-->/gi,
      /<details[\s\S]*?(?:tnt-palette-v1|tpt-methodology-pack-v1|research-objective-v1)[\s\S]*?<\/details>/gi,
      // Fenced code blocks
      /^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm,
      /^~~~[^\n]*\n[\s\S]*?^~~~[ \t]*$/gm,
      // Display & inline math
      /\$\$[\s\S]*?\$\$/g,
      /\$[^$\n]+\$/g,
      // Inline code
      /`[^`\n]+`/g,
    ];
    for (const re of blockRes) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src)) !== null) {
        add(m.index, m.index + m[0].length);
      }
    }

    // 3. Palette legend tables and callout blocks (Channel 1 parses callouts directly)
    const lines = src.split("\n");
    let offset = 0;
    let inPaletteTable = false;
    let inCallout = false;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const len = ln.length + 1;
      if (/^\|\s*Slot\s*\|\s*(?:Shortcut|Color)\s*\|/i.test(ln)) {
        inPaletteTable = true;
      } else if (inPaletteTable && !/^\s*\|/.test(ln)) {
        inPaletteTable = false;
      }
      if (/^>\s*\[!(?:tnt-|zotflow-)/i.test(ln)) {
        inCallout = true;
      } else if (inCallout && !/^>/.test(ln)) {
        inCallout = false;
      }
      if (inPaletteTable || inCallout) {
        add(offset, offset + len);
      }
      offset += len;
    }

    // Merge overlapping ranges
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const r of ranges) {
      if (!merged.length || r[0] > merged[merged.length - 1][1]) {
        merged.push([r[0], r[1]]);
      } else if (r[1] > merged[merged.length - 1][1]) {
        merged[merged.length - 1][1] = r[1];
      }
    }
    return merged;
  }

  function isOffsetInRanges(pos, ranges) {
    let lo = 0;
    let hi = ranges.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (pos < ranges[mid][0]) hi = mid - 1;
      else if (pos >= ranges[mid][1]) lo = mid + 1;
      else return true;
    }
    return false;
  }

  function buildLineOffsetIndex(src) {
    const starts = [0];
    for (let i = 0; i < src.length; i++) {
      if (src[i] === "\n") starts.push(i + 1);
    }
    return starts;
  }

  function lineNumberAt(lineStarts, offset) {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  }

  function makeObsidianLineUri(vaultName, notePath, lineNum) {
    const v = encodeURIComponent(String(vaultName || "Vault"));
    const f = encodeURIComponent(String(notePath || ""));
    return `obsidian://open?vault=${v}&file=${f}${lineNum ? `&line=${lineNum}` : ""}`;
  }

  function stripTrailingBlockId(line) {
    const m = /\s+\^([A-Za-z0-9_-]+)\s*$/.exec(String(line || ""));
    return m ? { blockId: m[1], clean: String(line).slice(0, m.index) } : { blockId: "", clean: String(line || "") };
  }

  function harvestObsidianMarkdownNote(rawText, meta = {}, opts = {}) {
    const src = String(rawText || "").replace(/\r\n?/g, "\n");
    const slots = resolveSlotsList(opts.taxonomy);
    const slotByNum = new Map(slots.map((s) => [String(s.num), s]));
    const notePath = String(meta.path || meta.notePath || "Untitled.md").trim();
    const notePathNoExt = notePath.replace(/\.md$/i, "");
    const vaultName = String(opts.vaultName || meta.vaultName || "Vault");

    const { fm } = parseYamlFrontmatter(src);
    if (
      fm.tpt_schema === "tpt-batch-report-v1" ||
      fm.tpt_visual_book === true ||
      fm.constellation_extracted_child === true
    ) {
      return {
        source: null,
        atoms: [],
        skippedReason: fm.constellation_extracted_child === true ? "extracted-child-note" : fm.tpt_schema || "visual-book",
      };
    }

    const baseName = notePathNoExt.split("/").pop() || "Untitled";
    const citekey = String(
      fm.citekey || fm.citation_key || fm.citationKey || meta.citekey || (baseName.startsWith("@") ? baseName.slice(1) : "")
    )
      .replace(/^@/, "")
      .trim();
    const doi = normalizeDoi(fm.doi || fm.DOI || meta.doi || "");
    const title = String(fm.title || meta.title || baseName.replace(/^@/, "")).trim();
    const year = parseYearLoose(fm.year || fm.date || meta.year || citekey || title);
    const authors = parseAuthorsList(fm.authors || fm.author || fm.creators || fm.creator || meta.authors);
    const venue = String(fm.venue || fm.journal || fm.publication || fm.publicationTitle || meta.venue || "").trim();
    const zotParentKey = String(fm.zotero_key || fm["zotero-key"] || fm.zoteroKey || meta.zoteroParentKey || "")
      .trim()
      .toUpperCase();
    const zotGroupId = String(fm.zotero_group_id || meta.zoteroGroupId || "").trim();
    const libPath = zotGroupId ? `groups/${zotGroupId}` : "library";

    const initialPdfKeys = [];
    if (fm.pdf_key) initialPdfKeys.push(String(fm.pdf_key).toUpperCase());
    // Capture ZotFlow & Zotero PDF attachment keys declared in the note (e.g. ## Attachments)
    {
      const zfPdfAttRe = /\[[^\]]*\.pdf[^\]]*\]\(obsidian:\/\/zotflow\?(?:[^)]*&)?type=open-attachment[^)]*&key=([A-Za-z0-9]{8})/gi;
      let am;
      while ((am = zfPdfAttRe.exec(src)) !== null) {
        const k = am[1].toUpperCase();
        if (!initialPdfKeys.includes(k)) initialPdfKeys.push(k);
      }
      const zotPdfRe = /zotero:\/\/open-pdf\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/gi;
      while ((am = zotPdfRe.exec(src)) !== null) {
        const k = am[1].toUpperCase();
        if (!initialPdfKeys.includes(k)) initialPdfKeys.push(k);
      }
    }

    const rawSource = {
      doi,
      citekey,
      title,
      authors,
      year,
      venue,
      pubStage: inferPubStage(venue, doi, fm.pubStage),
      zotero: {
        libraryType: zotGroupId ? "groups" : "users",
        libraryId: String(fm.zotero_library_id || fm["library-id"] || meta.zoteroLibraryId || (zotGroupId || "0")),
        libPath,
        parentKey: zotParentKey,
        attachmentKey: initialPdfKeys[0] || "",
        pdfAttachmentKeys: initialPdfKeys,
        summaryNoteKeys: [],
      },
      obsidian: {
        primaryNotePath: notePath,
        allNotePaths: [notePath],
        visualBookPaths: [],
        triageReportPaths: [],
      },
      citedReferences: extractCitedReferencesFromText(src),
      takeaways: [],
      auditHealth: String(fm.tct_audit || fm.audit_health || "healthy"),
    };

    const lines = src.split("\n");
    const lineStarts = buildLineOffsetIndex(src);
    const atoms = [];
    const pendingObjectives = [];

    // Track nearest heading for each line (strip HTML/data-annotation markup so wikilinks stay clean)
    const headingAtLine = new Array(lines.length + 1).fill("");
    let curHeading = "";
    for (let idx = 0; idx < lines.length; idx++) {
      const hm = /^#{1,6}\s+(.+?)\s*$/.exec(lines[idx]);
      if (hm) {
        const cleanH = stripTags(hm[1])
          .replace(/[#*`|\[\]]+/g, "")
          .replace(/^["\u201C]+|["\u201D]+$/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 100);
        curHeading = cleanH;
      }
      headingAtLine[idx + 1] = curHeading;
    }

    const pushAtom = ({
      slotObj,
      secondarySlotObj = null,
      verbatimQuote,
      anchorSubphrase = "",
      emphasis = "base",
      origin,
      isAiFirstPass = false,
      aiRationale = "",
      userComment = "",
      pageLabel = "",
      zoteroPdfUri = "",
      zotflowUri = "",
      zoteroAnnotationKey = "",
      zoteroAttachmentKey = "",
      rects = [],
      lineStart = 1,
      lineEnd = 1,
      existingBlockId = "",
    }) => {
      const cleanQuote = stripLegacySlotGlyphs(String(verbatimQuote || ""))
        .replace(/^["\u201C]|["\u201D]$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!cleanQuote || cleanQuote.length < 4) return;
      if (cleanQuote === "●") return;
      // Reject pure-numeric/punctuation footnote chips (e.g. NotebookLM "2930", "5758", "72...")
      if (!/[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u4E00-\u9FFF]/.test(cleanQuote)) return;

      const normQuoteKey = normalizeKey(cleanQuote);
      if (normQuoteKey.length < 4) return;

      const sl = slotObj || {
        num: "custom",
        hex: "#64748B",
        name: "Custom",
        label: "Custom Coded Passage",
      };
      const heading = headingAtLine[lineStart] || "";
      const blockIdPersisted = Boolean(existingBlockId);
      const blockId =
        existingBlockId ||
        "tct-" + fnv1a32(`${notePath}|${lineStart}|${normQuoteKey}`, 0x811c9dc5).slice(0, 6);
      const dispLabel = citekey
        ? `@${citekey}${pageLabel ? `, p. ${pageLabel}` : ""}`
        : `${baseName}${pageLabel ? `, p. ${pageLabel}` : ""}`;
      const obsidianWiki = blockIdPersisted
        ? `[[${notePathNoExt}#^${blockId}|${dispLabel}]]`
        : heading
        ? `[[${notePathNoExt}#${heading}|${dispLabel}]]`
        : `[[${notePathNoExt}|${dispLabel}]]`;
      const obsidianLineUri = makeObsidianLineUri(vaultName, notePath, lineStart);

      const effectiveAttKey =
        zoteroAttachmentKey ||
        (zoteroAnnotationKey && rawSource.zotero.pdfAttachmentKeys.length ? rawSource.zotero.pdfAttachmentKeys[0] : "");
      let resolvedZotPdf = zoteroPdfUri;
      if (!resolvedZotPdf && effectiveAttKey) {
        const pgParam = pageLabel && /^\d+$/.test(pageLabel) ? `page=${pageLabel}` : "page=1";
        resolvedZotPdf = `zotero://open-pdf/${libPath}/items/${effectiveAttKey}?${pgParam}${
          zoteroAnnotationKey ? `&annotation=${zoteroAnnotationKey}` : ""
        }`;
      }
      if (effectiveAttKey && !rawSource.zotero.pdfAttachmentKeys.includes(effectiveAttKey)) {
        rawSource.zotero.pdfAttachmentKeys.push(effectiveAttKey);
      }
      if (effectiveAttKey && !rawSource.zotero.attachmentKey) {
        rawSource.zotero.attachmentKey = effectiveAttKey;
      }

      atoms.push({
        schema: "tct-atom-v1",
        slotNum: String(sl.num || "custom"),
        secondarySlotNum: secondarySlotObj && String(secondarySlotObj.num) !== String(sl.num) ? String(secondarySlotObj.num) : "",
        slotHex: validHex(sl.hex, "#64748B"),
        slotName: String(sl.name || `Slot ${sl.num}`),
        slotRole: String(sl.label || ""),
        verbatimQuote: cleanQuote,
        normQuoteKey,
        anchorSubphrase: String(anchorSubphrase || "").trim(),
        emphasis: emphasis === "anchor" ? "anchor" : "base",
        origin,
        isAiFirstPass: Boolean(isAiFirstPass),
        originsMerged: [origin],
        aiRationale: String(aiRationale || "").trim(),
        userComment: String(userComment || "").trim(),
        attributionClass: "author-primary-claim",
        qualifyingAtomIds: [],
        pageLabel: String(pageLabel || "").trim(),
        locator: {
          pageIndex: pageLabel && /^\d+$/.test(pageLabel) ? Math.max(0, Number(pageLabel) - 1) : null,
          pageLabel: String(pageLabel || "").trim(),
          zoteroAnnotationKey: String(zoteroAnnotationKey || "").trim(),
          zoteroAttachmentKey: String(effectiveAttKey || "").trim(),
          sortIndex: "",
          rects: Array.isArray(rects) ? rects : [],
          notePath,
          lineStart,
          lineEnd,
          heading,
          blockId,
          blockIdPersisted,
        },
        backlinks: {
          zoteroPdfUri: resolvedZotPdf,
          zotflowUri: String(zotflowUri || "").trim(),
          obsidianWiki,
          obsidianLineUri,
          allObsidianWikis: [obsidianWiki],
          zoteroSelectUri: zotParentKey ? `zotero://select/${libPath}/items/${zotParentKey}` : "",
        },
        objectiveTags: [],
        objectiveLinks: [],
      });
    };

    // ── Channel 1: [!tnt-1..9], [!tnt-soft], [!tnt-custom], [!tnt-objective], [!zotflow-*] ──
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // 1a. [!tnt-objective] callouts
      const objCallout = /^>\s*\[!tnt-objective(?:-\d+)?\][+-]?\s*(.*)$/i.exec(line);
      if (objCallout) {
        const hdrRaw = stripLegacySlotGlyphs(objCallout[1] || "");
        const titleM = /(?:Why It Matters\s*[\u2014\-–]\s*)(.+)$/i.exec(hdrRaw);
        const projectTitle = (titleM ? titleM[1] : hdrRaw).replace(/^[🎯\s]+/, "").trim() || "Research Objective";
        const profileId = hashId("prof", projectTitle.toLowerCase());
        let j = i + 1;
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const body = lines[j].replace(/^>\s?/, "").trim();
          const itemM = /^-\s+\*\*([^*:]+?):?\*\*:?\s*(.+)$/.exec(body);
          if (itemM) {
            const lensName = itemM[1].trim();
            const rawClaim = itemM[2].trim();
            const pages = [];
            let pm;
            const pRe = /\bp\.?\s*([0-9]{1,5}|[ivxlcdm]{1,6})\b/gi;
            while ((pm = pRe.exec(rawClaim)) !== null) {
              pages.push(pm[1]);
            }
            const synthesisClaim = rawClaim
              .replace(/\s*\((?:[^)]*(?:zotero:\/\/|obsidian:\/\/|p\.\s*\d)[^)]*)\)\s*$/i, "")
              .replace(/\s*[\u2014\-–]\s*(?:\[p\.[^\]]+\]\([^)]+\)|\[\[[^\]]+\]\])\s*$/i, "")
              .trim();
            pendingObjectives.push({
              profileId,
              projectTitle,
              lensName,
              synthesisClaim,
              pages,
            });
          }
          j++;
        }
        i = j - 1;
        continue;
      }

      // 1b. [!tnt-1..9] / [!tnt-soft] / [!tnt-custom] callouts
      const tntM = /^>\s*\[!tnt-([1-9]|soft|custom)\][+-]?\s*(.*)$/i.exec(line);
      if (tntM) {
        const slotKey = tntM[1].toLowerCase();
        const slotObj = slotByNum.get(slotKey) || {
          num: slotKey,
          hex: "#64748B",
          name: stripLegacySlotGlyphs(tntM[2] || `Slot ${slotKey}`) || `Slot ${slotKey}`,
          label: "",
        };
        let j = i + 1;
        let inTakeaways = false;
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const rawLine = lines[j];
          const { blockId: existingBlockId, clean: cleanRawLine } = stripTrailingBlockId(rawLine);
          const body = cleanRawLine.replace(/^>\s?/, "").trim();
          if (/^\*\*Takeaways\*\*/i.test(body)) {
            inTakeaways = true;
            j++;
            continue;
          }
          if (/^\*\*Verified passages\*\*/i.test(body)) {
            inTakeaways = false;
            j++;
            continue;
          }
          if (/^-\s+/.test(body)) {
            const rawBullet = body.replace(/^-\s+/, "").trim();
            if (/^\*\[AI\]/i.test(rawBullet) || /^\*Note:\*/i.test(rawBullet)) {
              j++;
              continue;
            }
            const loc = extractInlineLocators(rawBullet);
            const cleanedQuote = rawBullet
              .replace(/\s*[\u2014\-–]\s*\[p\.\s*[^\]]+\]\([^)]+\)\s*$/i, "")
              .replace(/\s*\(\[p\.\s*[^\]]+\]\([^)]+\)\)\s*$/i, "")
              .replace(/\s*\(\[\[[^\]]+\]\]\)\s*$/i, "")
              .replace(/\s*[\u2014\-–]\s*\[\[[^\]]+\]\]\s*$/i, "")
              .replace(/\s*\*\((?:highlight|underline|note)\)\*\s*$/i, "")
              .replace(/\s*\((?:p\.\s*[0-9ivxlcdm]+)\)\s*$/i, "")
              .replace(/^["\u201C]|["\u201D]$/g, "")
              .trim();

            if (inTakeaways) {
              // Spec §1.4: Takeaways NEVER enter atoms[]!
              if (cleanedQuote) {
                rawSource.takeaways.push({
                  slotNum: String(slotObj.num),
                  text: cleanedQuote,
                  pageLabels: loc.pageLabel ? [loc.pageLabel] : [],
                });
              }
            } else if (cleanedQuote) {
              let aiRationale = "";
              let userComment = "";
              let isAiFirstPass = false;
              const quoteStartLine = j + 1;
              let endLine = j + 1;
              while (j + 1 < lines.length && /^>\s{2,}-\s+/.test(lines[j + 1])) {
                const sub = lines[j + 1].replace(/^>\s+-\s+/, "").trim();
                const aiSub = /^\*\[AI\]\s*([\s\S]*?)\*$/.exec(sub);
                const noteSub = /^\*Note:\*\s*([\s\S]*)$/.exec(sub) || /^\*Note:\s*([\s\S]*?)\*$/.exec(sub);
                if (aiSub) {
                  aiRationale = aiSub[1].trim();
                  isAiFirstPass = true;
                } else if (noteSub) {
                  userComment = noteSub[1].replace(/\*$/, "").trim();
                }
                j++;
                endLine = j + 1;
              }
              pushAtom({
                slotObj,
                verbatimQuote: cleanedQuote,
                origin: "obsidian-tnt-callout",
                isAiFirstPass,
                aiRationale,
                userComment,
                pageLabel: loc.pageLabel,
                zoteroPdfUri: loc.zoteroPdfUri,
                zotflowUri: loc.zotflowUri,
                zoteroAnnotationKey: loc.zoteroAnnotationKey,
                zoteroAttachmentKey: loc.zoteroAttachmentKey,
                lineStart: quoteStartLine,
                lineEnd: endLine,
                existingBlockId,
              });
            }
          }
          j++;
        }
        i = j - 1;
        continue;
      }

      // 1c. ZotFlow callout blocks (> [!zotflow-highlight-#hex] ...)
      const zfM = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\][+-]?\s*(.*)$/i.exec(line);
      if (zfM) {
        const hex = validHex(zfM[2], "#64748B");
        const slotObj = matchColorToSlot(hex, "", slots) || { num: "custom", hex, name: hex, label: "" };
        const hdrLoc = extractInlineLocators(zfM[3]);
        const qParts = [];
        const cParts = [];
        let j = i + 1;
        let existingBlockId = "";
        while (j < lines.length && /^>/.test(lines[j]) && !/^>\s*\[!/.test(lines[j])) {
          const { blockId: bId, clean: cl } = stripTrailingBlockId(lines[j]);
          if (bId) existingBlockId = bId;
          const body = cl.replace(/^>\s?/, "");
          if (/^<!--\s*ZF_ANNO_/.test(body.trim())) {
            j++;
            continue;
          }
          if (/^>\s*/.test(body)) {
            const q = body.replace(/^>\s?/, "").trim();
            if (q) qParts.push(q);
          } else if (body.trim()) {
            cParts.push(body.trim());
          }
          j++;
        }
        const quoteTxt = stripTags(qParts.join(" ") || cParts.join(" "));
        const commentTxt = qParts.length ? stripTags(cParts.join(" ")) : "";
        pushAtom({
          slotObj,
          verbatimQuote: quoteTxt,
          origin: "obsidian-inline-span",
          isAiFirstPass: false,
          userComment: commentTxt,
          pageLabel: hdrLoc.pageLabel,
          zoteroPdfUri: hdrLoc.zoteroPdfUri,
          zotflowUri: hdrLoc.zotflowUri,
          zoteroAnnotationKey: hdrLoc.zoteroAnnotationKey,
          zoteroAttachmentKey: hdrLoc.zoteroAttachmentKey,
          lineStart: i + 1,
          lineEnd: j,
          existingBlockId,
        });
        i = j - 1;
      }
    }

    // ── Channel 2: Inline Zing, Manual Spans, & Zotero data-annotation Spans ──
    const excluded = computeExcludedIntervalsForInlineScan(src);
    const consumedInlineSpans = [];
    const isConsumed = (s, e) => consumedInlineSpans.some((r) => s >= r[0] && e <= r[1]);

    const handleInlineMatch = (m, kind, rawColorOrClass, rawAttrs, innerHtml) => {
      const start = m.index;
      const end = m.index + m[0].length;
      if (isOffsetInRanges(start, excluded) || isConsumed(start, end)) return;

      const ln = lineNumberAt(lineStarts, start);
      const fullLine = lines[ln - 1] || "";
      const { blockId: existingBlockId } = stripTrailingBlockId(fullLine);
      const isAi = /data-tnt-ai=["']1["']/i.test(rawAttrs || "");
      let aiRationale = "";
      const titleAttrM = /\btitle=["']([^"']+)["']/i.exec(rawAttrs || "");
      if (titleAttrM) {
        const tVal = unescapeHtml(titleAttrM[1]).trim();
        if (/^\[AI\]/i.test(tVal)) aiRationale = tVal.replace(/^\[AI\]\s*/i, "");
      }

      // Check Zotero/Bridge native data-annotation JSON
      let annMeta = null;
      const dataAnnM = /data-annotation=["']([^"']+)["']/i.exec(rawAttrs || "");
      if (dataAnnM) {
        try {
          annMeta = JSON.parse(decodeURIComponent(dataAnnM[1]));
        } catch (_) {
          try {
            annMeta = JSON.parse(unescapeHtml(dataAnnM[1]));
          } catch (__) {
            annMeta = null;
          }
        }
      }

      let slotObj = null;
      let colorHex = "";
      let anchorSubphrase = "";
      let emphasis = "base";
      let secondarySlotObj = null;
      if (annMeta) {
        if (annMeta.color) {
          colorHex = validHex(annMeta.color, "");
          slotObj = matchColorToSlot(colorHex, "", slots);
        }
        // Inspect inner colored spans inside ZotFlow/Zotero data-annotation quotes:
        // ignore Soft Gray dark-mode readable text (rgb(126,131,134)/#7E8386) and promote
        // explicit inner colored phrases as anchorSubphrase (or primary slot if annMeta.color was absent).
        const innerColorRe = /<span\b[^>]*style=["'](?:[^"']*[;\s])?color:\s*([^;"']+)[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi;
        let icm;
        const innerColored = [];
        while ((icm = innerColorRe.exec(innerHtml)) !== null) {
          const irgba = parseColorRgba(icm[1]);
          if (!irgba) continue;
          const ichroma = Math.max(irgba.r, irgba.g, irgba.b) - Math.min(irgba.r, irgba.g, irgba.b);
          const itxt = stripTags(icm[2]);
          if (ichroma < 28 || !itxt || itxt.length < 3) continue;
          const islot = matchColorToSlot(irgba.hex, "", slots);
          if (islot) innerColored.push({ slot: islot, text: itxt, hex: irgba.hex });
        }
        if (!slotObj && innerColored.length) {
          // Pick longest colored inner phrase as primary slot when outer data-annotation omitted color
          innerColored.sort((a, b) => b.text.length - a.text.length);
          slotObj = innerColored[0].slot;
          colorHex = innerColored[0].hex;
        } else if (slotObj && innerColored.length) {
          const bestInner = innerColored.sort((a, b) => b.text.length - a.text.length)[0];
          anchorSubphrase = bestInner.text;
          emphasis = "anchor";
          if (String(bestInner.slot.num) !== String(slotObj.num)) {
            secondarySlotObj = bestInner.slot;
          }
        }
        if (!slotObj) {
          slotObj = slotByNum.get("1") || slots[0];
          colorHex = slotObj.hex;
        }
      } else if (kind === "mark") {
        slotObj = matchColorToSlot("", rawColorOrClass, slots);
        if (!slotObj) return;
      } else {
        const rgba = parseColorRgba(rawColorOrClass);
        slotObj = matchColorToSlot(rawColorOrClass, "", slots);
        // Reject DarkReader / Zotero dark-mode paste wrapper backgrounds & neutral dark-mode body text
        if (/var\(\s*--darkreader/i.test(String(rawColorOrClass || "")) || /var\(\s*--darkreader/i.test(String(rawAttrs || ""))) {
          return;
        }
        if (kind === "bg" && /(?:none|transparent|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|#1d1f21|#181a1b)/i.test(String(rawColorOrClass || ""))) {
          return;
        }
        if (
          kind === "text" &&
          slotObj &&
          String(slotObj.num) === "8" &&
          /(?:background-color:\s*(?:none|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|var\(\s*--darkreader))/i.test(fullLine)
        ) {
          return;
        }
        // Reject combined paste-noise spans carrying opaque neutral background-color + dark text color
        if (kind === "text" && /background-color\s*:\s*(?:rgb\(\s*25[0-5]\s*,\s*25[0-5]\s*,\s*25[0-5]\s*\)|#ffffff\b|white\b)/i.test(rawAttrs || "")) {
          return;
        }
        if (!isSemanticManualColor(rgba, kind, slotObj, { isAiSpan: isAi })) return;
        colorHex = rgba ? rgba.hex : "";
      }

      // Check for layered inner <u style="text-decoration-color: ...">
      if (kind === "mark" || kind === "bg") {
        const innerUM = /<u\b[^>]*style=["'][^"']*text-decoration-color:\s*([^;"']+)[^"']*["'][^>]*>([\s\S]*?)<\/u>/i.exec(
          innerHtml
        );
        if (innerUM) {
          anchorSubphrase = stripTags(innerUM[2]);
          emphasis = "anchor";
          const innerSlot = matchColorToSlot(innerUM[1], "", slots);
          if (innerSlot && slotObj && String(innerSlot.num) !== String(slotObj.num)) {
            secondarySlotObj = innerSlot;
          }
        }
      }

      const plainText = stripTags(innerHtml);
      if (!plainText || plainText === "●" || (kind === "text" && plainText.length < 4)) return;

      const trailing = src.slice(end, Math.min(src.length, end + 280)).split("\n")[0];
      const loc = extractInlineLocators(innerHtml + " " + trailing);

      let zoteroAttachmentKey = loc.zoteroAttachmentKey;
      let zoteroAnnotationKey = loc.zoteroAnnotationKey;
      let pageLabel = loc.pageLabel;
      let rects = [];
      let zoteroPdfUri = loc.zoteroPdfUri;

      if (annMeta) {
        if (annMeta.annotationKey) zoteroAnnotationKey = String(annMeta.annotationKey);
        if (annMeta.pageLabel != null && String(annMeta.pageLabel).trim()) pageLabel = String(annMeta.pageLabel).trim();
        else if (annMeta.citationItem && annMeta.citationItem.locator != null) pageLabel = String(annMeta.citationItem.locator).trim();
        if (annMeta.position && Array.isArray(annMeta.position.rects)) rects = annMeta.position.rects;
        if (annMeta.citationItem && Array.isArray(annMeta.citationItem.uris) && annMeta.citationItem.uris[0]) {
          const parentM = /\/(users|groups)\/(\d+)\/items\/([A-Za-z0-9]{8})/i.exec(String(annMeta.citationItem.uris[0]));
          if (parentM) {
            if (!rawSource.zotero.parentKey) rawSource.zotero.parentKey = parentM[3].toUpperCase();
            if (!rawSource.zotero.libraryId || rawSource.zotero.libraryId === "0") {
              rawSource.zotero.libraryType = parentM[1].toLowerCase() === "groups" ? "groups" : "users";
              rawSource.zotero.libraryId = parentM[2];
              rawSource.zotero.libPath = parentM[1].toLowerCase() === "groups" ? `groups/${parentM[2]}` : "library";
            }
          }
        }
        if (annMeta.attachmentURI) {
          const attM = /\/items\/([A-Za-z0-9]+)/.exec(String(annMeta.attachmentURI));
          if (attM) zoteroAttachmentKey = attM[1];
          const grpM = /\/groups\/(\d+)\//.exec(String(annMeta.attachmentURI));
          const annLib = grpM ? `groups/${grpM[1]}` : libPath;
          if (zoteroAttachmentKey && !zoteroPdfUri) {
            const pIdx = annMeta.position && typeof annMeta.position.pageIndex === "number" ? annMeta.position.pageIndex + 1 : 1;
            zoteroPdfUri = `zotero://open-pdf/${annLib}/items/${zoteroAttachmentKey}?page=${pIdx}${
              zoteroAnnotationKey ? `&annotation=${zoteroAnnotationKey}` : ""
            }`;
          }
        }
      }

      consumedInlineSpans.push([start, end]);
      pushAtom({
        slotObj: slotObj || { num: "custom", hex: colorHex || "#64748B", name: colorHex || "Custom", label: "" },
        secondarySlotObj,
        verbatimQuote: plainText,
        anchorSubphrase,
        emphasis,
        origin: annMeta ? "zotero-pdf-annotation" : "obsidian-inline-span",
        isAiFirstPass: isAi,
        aiRationale,
        pageLabel,
        zoteroPdfUri,
        zotflowUri: loc.zotflowUri,
        zoteroAnnotationKey,
        zoteroAttachmentKey,
        rects,
        lineStart: ln,
        lineEnd: lineNumberAt(lineStarts, end),
        existingBlockId,
      });
    };

    // Pass 2.1: Tag-depth-balanced outer data-annotation spans (supports nested Note-Taker colored <span> tags)
    {
      const openRe = /<span\b([^>]*data-annotation=["'][^"']+["'][^>]*)>/gi;
      const tagTokenRe = /<span\b[^>]*>|<\/span>/gi;
      let om;
      while ((om = openRe.exec(src)) !== null) {
        const attrs = om[1] || "";
        if (!/class=["'][^"']*(?:highlight|underline)[^"']*["']/i.test(attrs)) continue;
        const start = om.index;
        const innerStart = start + om[0].length;
        const scanLimit = Math.min(src.length, innerStart + 24000);
        tagTokenRe.lastIndex = innerStart;
        let depth = 1;
        let closeStart = -1;
        let closeEnd = -1;
        let tm;
        while ((tm = tagTokenRe.exec(src)) !== null) {
          if (tm.index >= scanLimit) break;
          if (tm[0].startsWith("</")) {
            depth--;
            if (depth === 0) {
              closeStart = tm.index;
              closeEnd = tm.index + tm[0].length;
              break;
            }
          } else {
            depth++;
          }
        }
        if (closeStart < 0) continue;
        const fullMatch = src.slice(start, closeEnd);
        const innerHtml = src.slice(innerStart, closeStart);
        const syntheticMatch = [fullMatch];
        syntheticMatch.index = start;
        handleInlineMatch(syntheticMatch, "zotero-span", "", attrs, innerHtml);
        openRe.lastIndex = closeEnd;
      }
    }
    // Pass 2.2: <mark class="hl-...">
    {
      const re = /<mark\b[^>]*class=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/mark>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "mark", m[1], m[2], m[3]);
    }
    // Pass 2.3: <span style="...background-color:...">
    {
      const re = /<span\b([^>]*style=["'][^"']*background-color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/span>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "bg", m[2], m[1], m[3]);
    }
    // Pass 2.4: <span style="...color:..."> (not background-color)
    {
      const re = /<span\b([^>]*style=["'](?:[^"']*[;\s])?color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/span>/gi;
      let m;
      while ((m = re.exec(src)) !== null) {
        if (/background-color:/i.test(m[1])) continue;
        handleInlineMatch(m, "text", m[2], m[1], m[3]);
      }
    }
    // Pass 2.5: standalone <u style="...text-decoration-color:...">
    {
      const re = /<u\b([^>]*style=["'][^"']*text-decoration-color:\s*([^;"']+)[^"']*["'][^>]*)>([\s\S]*?)<\/u>/gi;
      let m;
      while ((m = re.exec(src)) !== null) handleInlineMatch(m, "underline", m[2], m[1], m[3]);
    }

    // Attach pending [!tnt-objective] links onto atoms matching cited pageLabel (or all if unpaged)
    for (const obj of pendingObjectives) {
      const pageSet = new Set(obj.pages.map((p) => String(p).toLowerCase()));
      const tag = `${obj.profileId}::${obj.lensName}`;
      const matchedAtoms = pageSet.size
        ? atoms.filter((a) => a.pageLabel && pageSet.has(String(a.pageLabel).toLowerCase()))
        : [];
      const targets = matchedAtoms.length ? matchedAtoms : atoms.slice(0, 2);
      for (const a of targets) {
        if (!a.objectiveTags.includes(tag)) a.objectiveTags.push(tag);
        if (!a.objectiveLinks.some((ol) => ol.profileId === obj.profileId && ol.lensName === obj.lensName)) {
          a.objectiveLinks.push({
            profileId: obj.profileId,
            projectTitle: obj.projectTitle,
            lensName: obj.lensName,
            synthesisClaim: obj.synthesisClaim,
          });
        }
      }
    }

    return { source: rawSource, atoms, objectivesFound: pendingObjectives };
  }

  // Channel 3a: _Triage_Reports/ & Zotero #triage-report HTML
  function extractTaggedJsonBlock(rawText, schemaTags) {
    const s = String(rawText || "");
    const tags = Array.isArray(schemaTags) ? schemaTags : [schemaTags];
    // Support both ```json and tagged info strings like ```json tpt-methodology-pack-v1
    const fenceRe = /```[^\n]*\r?\n([\s\S]*?)```/gi;
    let m;
    while ((m = fenceRe.exec(s)) !== null) {
      const body = String(m[1] || "").trim();
      if (!body.startsWith("{")) continue;
      try {
        const obj = JSON.parse(body);
        if (obj && typeof obj === "object" && (!tags.length || tags.includes(obj.schema) || obj.palette || obj.objectives || obj.objective || obj.slots)) {
          return obj;
        }
      } catch (_) {}
    }
    const preRe = /<pre[^>]*>\s*<code[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi;
    while ((m = preRe.exec(s)) !== null) {
      try {
        const obj = JSON.parse(unescapeHtml(m[1]));
        if (obj && typeof obj === "object") return obj;
      } catch (_) {}
    }
    return null;
  }

  function harvestTriageReportMeta(rawText, meta = {}) {
    const src = String(rawText || "");
    const { fm } = parseYamlFrontmatter(src);
    const isBatchMd = fm.tpt_schema === "tpt-batch-report-v1" || /Full Triage Run Report/i.test(src);
    if (!isBatchMd) return { isReport: false, path: meta.path || "", scope: "", pack: null, sourceHealth: [] };

    const packObj = extractTaggedJsonBlock(src, ["tpt-methodology-pack-v1", "research-objective-v1", "tnt-palette-v1"]);
    const sourceHealth = [];
    const seenTitles = new Set();

    // Parse 4..8 column Per-PDF / Per-Note Self-Audit tables (handles both compact 4-col and full 7-col 1.8+/1.9+ reports)
    const reportLines = src.replace(/\r\n?/g, "\n").split("\n");
    let inPaperTable = false;
    for (const rawLine of reportLines) {
      const ln = rawLine.trim();
      if (!ln.startsWith("|")) {
        if (inPaperTable && ln.length > 0) inPaperTable = false;
        continue;
      }
      const splitTableCells = (rowStr) => {
        const inner = rowStr.replace(/^\|/, "").replace(/\|$/, "");
        const out = [];
        let cur = "";
        let wikiDepth = 0;
        for (let ci = 0; ci < inner.length; ci++) {
          const ch = inner[ci];
          const next = inner[ci + 1];
          if (ch === "[" && next === "[") {
            wikiDepth++;
            cur += "[[";
            ci++;
            continue;
          }
          if (ch === "]" && next === "]" && wikiDepth > 0) {
            wikiDepth--;
            cur += "]]";
            ci++;
            continue;
          }
          if (ch === "\\" && next === "|") {
            cur += "|";
            ci++;
            continue;
          }
          if (ch === "|" && wikiDepth === 0) {
            out.push(cur.trim());
            cur = "";
            continue;
          }
          cur += ch;
        }
        out.push(cur.trim());
        return out;
      };
      const cells = splitTableCells(ln);
      if (cells.length < 4) continue;
      // Header detection
      const h0 = stripTags(cells[0]);
      if (/^(?:paper|source|item|document|note)$/i.test(h0)) {
        inPaperTable = true;
        continue;
      }
      if (/^(?:slot|parameter|metric|tier|category)$/i.test(h0)) {
        inPaperTable = false;
        continue;
      }
      // Separator row (| :--- | :---: |)
      if (cells.every((c) => /^[:\-—\s]+$/.test(c))) continue;
      // Only accept rows inside a Paper/Source table, or standalone audit rows carrying Verified/Drop counts (X / Y)
      const lastCell = cells[cells.length - 1] || "";
      const hasVerifiedDropCol = cells.slice(1, -1).some((c) => /\d+\s*\/\s*\d+/.test(c));
      const looksLikeAuditRow =
        inPaperTable ||
        (hasVerifiedDropCol && /(?:healthy|warn|error|skipped|check|spans|✅|⚠️|❌|⏭)/i.test(lastCell));
      if (!looksLikeAuditRow) continue;
      if (/^`?(?:[1-9]|soft)`?$/i.test(h0)) continue;

      const rawFirst = cells[0];
      let linkTarget = "";
      const wikiM = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(rawFirst);
      const mdLinkM = /\[([^\]]+)\]\(([^)]+)\)/.exec(rawFirst);
      let titleRaw = stripTags(rawFirst);
      if (wikiM) {
        linkTarget = wikiM[1].trim();
        titleRaw = (wikiM[2] || wikiM[1]).trim();
      } else if (mdLinkM) {
        titleRaw = stripTags(mdLinkM[1]);
        linkTarget = decodeURIComponent(mdLinkM[2].trim());
      }
      titleRaw = titleRaw.replace(/^\*\*|\*\*$/g, "").trim();
      if (!titleRaw || seenTitles.has(titleRaw.toLowerCase())) continue;
      seenTitles.add(titleRaw.toLowerCase());

      // Find Body Cov % cell (prefer column containing X/Y (Z%) after Verified/Drop)
      let bodyCoveragePct = null;
      for (let ci = 1; ci < cells.length - 1; ci++) {
        const cTxt = cells[ci];
        if (ci >= 2 && /\d+\s*\/\s*\d+\s*\((\d+(?:\.\d+)?)%\)/.test(cTxt)) {
          bodyCoveragePct = Number(RegExp.$1);
        }
      }
      if (bodyCoveragePct == null) {
        const covM = /(\d+(?:\.\d+)?)%/.exec(cells[Math.min(3, cells.length - 2)] || "");
        if (covM) bodyCoveragePct = Number(covM[1]);
      }

      const statusTxt = lastCell.toLowerCase();
      const auditHealth =
        statusTxt.includes("error") || lastCell.includes("❌")
          ? "error"
          : statusTxt.includes("warn") || lastCell.includes("⚠️") || /\bcheck\b/.test(statusTxt)
          ? "warn"
          : statusTxt.includes("skipped") || lastCell.includes("⏭")
          ? "skipped"
          : "healthy";

      sourceHealth.push({
        title: titleRaw,
        linkTarget,
        bodyCoveragePct,
        auditHealth,
        reportPath: meta.path || "",
      });
    }

    return {
      isReport: true,
      path: String(meta.path || ""),
      scope: String(fm.scope || ""),
      pack: packObj,
      sourceHealth,
    };
  }

  // Channel 3b: .excalidraw.md Visual Books
  function harvestVisualBookHeader(rawText, meta = {}, opts = {}) {
    const src = String(rawText || "").replace(/\r\n?/g, "\n");
    const { fm } = parseYamlFrontmatter(src);
    const pathStr = String(meta.path || "");
    if (!fm.tpt_visual_book && !/\.excalidraw\.md$/i.test(pathStr)) {
      return { isVisualBook: false, path: pathStr, linkMeta: null, fallbackAtoms: [] };
    }
    const slots = resolveSlotsList(opts.taxonomy);
    const zoteroKey = String(fm.zotero_key || fm["zotero-key"] || "").trim().toUpperCase();
    const citekey = String(fm.citekey || "").replace(/^@/, "").trim();
    const sourceNote = String(fm.source_note || "").trim();
    const title = String(fm.title || pathStr.split("/").pop().replace(/\.excalidraw\.md$/i, "").replace(/^VS\s*[\u2014\-–]\s*/i, "")).trim();

    // Parse ## Element Links
    const elemLinks = new Map();
    const linksSec = /## Element Links\n([\s\S]*?)(?:\n%%|\n## |$)/.exec(src);
    if (linksSec) {
      for (const ln of linksSec[1].split("\n")) {
        const lm = /^([A-Za-z0-9_-]+):\s*(.+)$/.exec(ln.trim());
        if (lm) elemLinks.set(lm[1], lm[2].trim());
      }
    }

    // Parse ## Text Elements as 0-atom fallback only
    const fallbackAtoms = [];
    const textSec = /## Text Elements\n([\s\S]*?)(?:\n## Element Links|\n%%|$)/.exec(src);
    if (textSec) {
      const blocks = textSec[1].split(/\n\n+/);
      for (const blk of blocks) {
        const bm = /^([\s\S]+?)\s+\^([A-Za-z0-9_-]+)\s*$/.exec(blk.trim());
        if (!bm) continue;
        const txt = bm[1].trim();
        const elId = bm[2];
        const quoteM = /^[\u201C"]([\s\S]{16,})[\u201D"]/.exec(txt);
        if (!quoteM) continue;
        const cleanQ = quoteM[1].replace(/\s+/g, " ").trim();
        const link = elemLinks.get(elId) || "";
        const loc = extractInlineLocators(txt + " " + link);
        fallbackAtoms.push({
          schema: "tct-atom-v1",
          slotNum: "1",
          secondarySlotNum: "",
          slotHex: slots[0].hex,
          slotName: slots[0].name,
          slotRole: slots[0].label,
          verbatimQuote: cleanQ,
          normQuoteKey: normalizeKey(cleanQ),
          anchorSubphrase: "",
          emphasis: "base",
          origin: "visual-book-fallback",
          isAiFirstPass: true,
          originsMerged: ["visual-book-fallback"],
          aiRationale: "",
          userComment: "",
          attributionClass: "author-primary-claim",
          qualifyingAtomIds: [],
          pageLabel: loc.pageLabel,
          locator: {
            pageIndex: loc.pageLabel && /^\d+$/.test(loc.pageLabel) ? Number(loc.pageLabel) - 1 : null,
            pageLabel: loc.pageLabel,
            zoteroAnnotationKey: loc.zoteroAnnotationKey,
            zoteroAttachmentKey: loc.zoteroAttachmentKey,
            sortIndex: "",
            rects: [],
            notePath: pathStr,
            lineStart: 1,
            lineEnd: 1,
            heading: "Visual Book",
            blockId: elId,
            blockIdPersisted: true,
          },
          backlinks: {
            zoteroPdfUri: loc.zoteroPdfUri,
            zotflowUri: loc.zotflowUri,
            obsidianWiki: `[[${pathStr.replace(/\.md$/i, "")}#^${elId}]]`,
            obsidianLineUri: "",
            allObsidianWikis: [`[[${pathStr.replace(/\.md$/i, "")}#^${elId}]]`],
            zoteroSelectUri: zoteroKey ? `zotero://select/library/items/${zoteroKey}` : "",
          },
          objectiveTags: [],
          objectiveLinks: [],
        });
      }
    }

    return {
      isVisualBook: true,
      path: pathStr,
      linkMeta: { zoteroKey, citekey, sourceNote, title },
      fallbackAtoms,
    };
  }

  // Parse Zotero Summary Note HTML (<div data-schema-version="9">) or ProseMirror colored child note
  function harvestZoteroChildNoteHtml(html, sourceCtx, slots) {
    const raw = String(html || "");
    const takeaways = [];
    const objectiveLinks = [];
    const atoms = [];

    const isAiSummary = /data-schema-version=["']9["']|AI Taxonomy Summary/i.test(raw);
    if (isAiSummary) {
      // Extract Takeaways without adding them to atoms[]
      const twRe = /<li[^>]*>\s*(?:<p[^>]*>)?\s*<strong>\s*Takeaway:?\s*<\/strong>\s*([\s\S]*?)(?:<\/p>)?\s*<\/li>/gi;
      let m;
      while ((m = twRe.exec(raw)) !== null) {
        const txt = stripTags(m[1]).trim();
        if (txt) takeaways.push({ slotNum: "4", text: txt, pageLabels: [] });
      }
      // Extract Why It Matters objectives
      const objSec = /Why It Matters[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/i.exec(raw);
      if (objSec) {
        const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        while ((m = liRe.exec(objSec[1])) !== null) {
          const lm = /<strong>([^<:]+?):?<\/strong>:?\s*([\s\S]*)$/i.exec(m[1]);
          if (lm) {
            const lensName = stripTags(lm[1]);
            const claim = stripTags(lm[2]);
            const pages = [];
            const pRe = /\bp\.?\s*([0-9]{1,5})/gi;
            let pm;
            while ((pm = pRe.exec(claim)) !== null) pages.push(pm[1]);
            objectiveLinks.push({
              profileId: hashId("prof", "zotero-objective"),
              projectTitle: "Research Objective",
              lensName,
              synthesisClaim: claim,
              pages,
            });
          }
        }
      }
      return { takeaways, objectiveLinks, atoms };
    }

    // Non-summary Zotero child note: harvest colored ProseMirror spans/underlines
    const spanRe = /<(span|u)\b[^>]*style=["'][^"']*(?:(background-color|text-decoration-color|color)\s*:\s*([^;"']+))[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = spanRe.exec(raw)) !== null) {
      const prop = m[2].toLowerCase();
      const rawColor = m[3];
      const text = stripTags(m[4]);
      if (!text || text.length < 4 || text === "●") continue;
      const rgba = parseColorRgba(rawColor);
      const slotObj = matchColorToSlot(rawColor, "", slots);
      const kind = prop === "background-color" ? "bg" : prop === "text-decoration-color" ? "underline" : "text";
      if (!isSemanticManualColor(rgba, kind, slotObj)) continue;
      const loc = extractInlineLocators(m[0]);
      const sl = slotObj || { num: "custom", hex: (rgba && rgba.hex) || "#64748B", name: "Custom", label: "" };
      atoms.push({
        schema: "tct-atom-v1",
        slotNum: String(sl.num),
        secondarySlotNum: "",
        slotHex: validHex(sl.hex, "#64748B"),
        slotName: sl.name,
        slotRole: sl.label,
        verbatimQuote: text,
        normQuoteKey: normalizeKey(text),
        anchorSubphrase: "",
        emphasis: kind === "underline" ? "anchor" : "base",
        origin: "zotero-child-note-inline",
        isAiFirstPass: false,
        originsMerged: ["zotero-child-note-inline"],
        aiRationale: "",
        userComment: "",
        attributionClass: "author-primary-claim",
        qualifyingAtomIds: [],
        pageLabel: loc.pageLabel,
        locator: {
          pageIndex: loc.pageLabel && /^\d+$/.test(loc.pageLabel) ? Number(loc.pageLabel) - 1 : null,
          pageLabel: loc.pageLabel,
          zoteroAnnotationKey: loc.zoteroAnnotationKey,
          zoteroAttachmentKey: loc.zoteroAttachmentKey,
          sortIndex: "",
          rects: [],
          notePath: "",
          lineStart: 0,
          lineEnd: 0,
          heading: "",
          blockId: "",
          blockIdPersisted: false,
        },
        backlinks: {
          zoteroPdfUri: loc.zoteroPdfUri,
          zotflowUri: loc.zotflowUri,
          obsidianWiki: "",
          obsidianLineUri: "",
          allObsidianWikis: [],
          zoteroSelectUri: sourceCtx.selectUri || "",
        },
        objectiveTags: [],
        objectiveLinks: [],
      });
    }
    return { takeaways, objectiveLinks, atoms };
  }

  function extractCitekeyFromZoteroItem(item) {
    const d = (item && item.data) || item || {};
    if (d.citationKey && String(d.citationKey).trim()) return String(d.citationKey).trim();
    const extra = String(d.extra || "");
    const m = /^Citation Key:\s*(\S+)/im.exec(extra);
    return m ? m[1].trim() : "";
  }

  function extractRelationsKeys(item) {
    const d = (item && item.data) || item || {};
    const rels = (d.relations && d.relations["dc:relation"]) || [];
    const arr = Array.isArray(rels) ? rels : typeof rels === "string" ? [rels] : [];
    const out = [];
    for (const r of arr) {
      const m = /\/items\/([A-Za-z0-9]{8})/.exec(String(r));
      if (m) out.push(m[1].toUpperCase());
    }
    return out;
  }

  // Normalize ZotFlow IndexedDB records: ZotFlow nests Zotero payloads under `record.raw.data`,
  // while unit tests or legacy snapshots may supply flat item records.
  function unwrapZotFlowRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    const d = (raw.raw && raw.raw.data) || raw.data || null;
    if (!d || typeof d !== "object") return raw;
    return Object.assign({}, d, {
      libraryID: raw.libraryID != null ? raw.libraryID : d.libraryID,
      groupID: raw.groupID != null ? raw.groupID : d.groupID,
      key: raw.key || d.key,
      itemKey: raw.itemKey || d.itemKey || raw.key || d.key,
      parentItem: raw.parentItem != null ? raw.parentItem : d.parentItem,
      itemType: raw.itemType || d.itemType,
      trashed: raw.trashed != null ? raw.trashed : d.trashed,
      deleted: raw.deleted != null ? raw.deleted : d.deleted,
    });
  }

  // Channel 4: ZotFlow zotflow-dev IndexedDB normalized records
  function harvestZotFlowRecords(records = {}, opts = {}) {
    const slots = resolveSlotsList(opts.taxonomy);
    const rawItems = Array.isArray(records) ? records : Array.isArray(records.items) ? records.items : [];
    const items = rawItems.map(unwrapZotFlowRecord).filter(Boolean);
    const libraries = Array.isArray(records.libraries) ? records.libraries : [];
    const libById = new Map();
    for (const lib of libraries) {
      if (!lib) continue;
      const id = String(lib.libraryID != null ? lib.libraryID : lib.id != null ? lib.id : "");
      if (id) libById.set(id, lib);
    }

    const resolveLibPath = (libID, record) => {
      const lib = libById.get(String(libID));
      if (lib && (lib.libraryType === "group" || lib.type === "group") && (lib.groupID || lib.id)) {
        return { libraryType: "groups", libPath: `groups/${lib.groupID || lib.id}` };
      }
      if (record && record.groupID) {
        return { libraryType: "groups", libPath: `groups/${record.groupID}` };
      }
      return { libraryType: "users", libPath: "library" };
    };

    const byKey = new Map();
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const k = String(it.key || it.itemKey || "").toUpperCase();
      if (k) byKey.set(`${it.libraryID != null ? it.libraryID : 1}:${k}`, it);
    }

    const sourceMap = new Map();
    const atomsByParent = new Map();

    const ensureParentSource = (libID, parentKey, rec) => {
      const mapKey = `${libID}:${parentKey}`;
      if (sourceMap.has(mapKey)) return sourceMap.get(mapKey);
      const parentRec = byKey.get(mapKey) || rec || {};
      const { libraryType, libPath } = resolveLibPath(libID, parentRec);
      const citekey = extractCitekeyFromZoteroItem(parentRec);
      const doi = normalizeDoi(parentRec.DOI || parentRec.doi || "");
      const title = String(parentRec.title || parentRec.filename || parentKey).trim();
      const year = parseYearLoose(parentRec.date || parentRec.year || citekey);
      const creators = Array.isArray(parentRec.creators) ? parentRec.creators : [];
      const authors = parseAuthorsList(creators);
      const venue = String(parentRec.publicationTitle || parentRec.proceedingsTitle || parentRec.bookTitle || "").trim();
      const relKeys = extractRelationsKeys(parentRec);
      const src = {
        doi,
        citekey,
        title,
        authors,
        year,
        venue,
        pubStage: inferPubStage(venue, doi),
        zotero: {
          libraryType,
          libraryId: String(libID || "0"),
          libPath,
          parentKey,
          pdfAttachmentKeys: [],
          summaryNoteKeys: [],
        },
        obsidian: { primaryNotePath: "", allNotePaths: [], visualBookPaths: [], triageReportPaths: [] },
        citedReferences: { dois: [], citekeys: [], zoteroKeys: relKeys, authorYearKeys: [] },
        takeaways: [],
        auditHealth: "healthy",
      };
      sourceMap.set(mapKey, src);
      atomsByParent.set(mapKey, []);
      return src;
    };

    // First register all regular parent items & attachments
    const attachmentToParent = new Map();
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const libID = it.libraryID != null ? it.libraryID : 1;
      const key = String(it.key || it.itemKey || "").toUpperCase();
      if (!key) continue;
      if (it.itemType === "attachment") {
        const pKey = String(it.parentItem || key).toUpperCase();
        attachmentToParent.set(`${libID}:${key}`, pKey);
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`) || it);
        if (!src.zotero.pdfAttachmentKeys.includes(key)) src.zotero.pdfAttachmentKeys.push(key);
      } else if (it.itemType !== "annotation" && it.itemType !== "note") {
        ensureParentSource(libID, key, it);
      }
    }

    // Harvest annotations & child notes
    for (const it of items) {
      if (!it || it.trashed === 1 || it.deleted) continue;
      const libID = it.libraryID != null ? it.libraryID : 1;
      const key = String(it.key || it.itemKey || "").toUpperCase();
      if (!key) continue;

      if (it.itemType === "annotation") {
        const annType = String(it.annotationType || "highlight").toLowerCase();
        if (!["highlight", "underline", "note", "image"].includes(annType)) continue;
        const attKey = String(it.parentItem || "").toUpperCase();
        const pKey = attachmentToParent.get(`${libID}:${attKey}`) || attKey || key;
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`));
        if (attKey && !src.zotero.pdfAttachmentKeys.includes(attKey)) {
          src.zotero.pdfAttachmentKeys.push(attKey);
        }
        const rawText = String(it.annotationText || "").trim();
        const rawComment = String(it.annotationComment || "").trim();
        const quote = rawText || ((annType === "note" || annType === "image") ? rawComment : "");
        if (!quote || quote.length < 4) continue;

        let posObj = it.annotationPosition;
        if (typeof posObj === "string") {
          try { posObj = JSON.parse(posObj); } catch (_) { posObj = {}; }
        }
        posObj = posObj && typeof posObj === "object" ? posObj : {};
        const pageIndex = typeof posObj.pageIndex === "number" ? posObj.pageIndex : 0;
        const pageLabel = String(it.annotationPageLabel != null ? it.annotationPageLabel : pageIndex + 1).trim();
        const rects = Array.isArray(posObj.rects) ? posObj.rects : [];
        const color = validHex(it.annotationColor, "#FFD400");
        const slotObj = matchColorToSlot(color, "", slots) || { num: "custom", hex: color, name: color, label: "" };
        const tags = Array.isArray(it.tags) ? it.tags.map((t) => (typeof t === "string" ? t : t && t.tag) || "") : [];
        const isAi = tags.some((t) => /^#?ai-first-pass$/i.test(t)) || /^\[AI\]/i.test(rawComment);
        const aiRationale = isAi ? rawComment.replace(/^\[AI\]\s*/i, "").trim() : "";
        const userComment = isAi ? "" : (rawText ? rawComment : "");

        const zoteroPdfUri = attKey
          ? `zotero://open-pdf/${src.zotero.libPath}/items/${attKey}?page=${pageIndex + 1}&annotation=${key}`
          : "";
        const zotflowUri = `obsidian://zotflow?type=open-annotation&libraryID=${encodeURIComponent(String(libID))}&key=${encodeURIComponent(key)}`;

        atomsByParent.get(`${libID}:${pKey}`).push({
          schema: "tct-atom-v1",
          slotNum: String(slotObj.num),
          secondarySlotNum: "",
          slotHex: validHex(slotObj.hex, color),
          slotName: slotObj.name,
          slotRole: slotObj.label,
          verbatimQuote: quote,
          normQuoteKey: normalizeKey(quote),
          anchorSubphrase: "",
          emphasis: annType === "underline" ? "anchor" : "base",
          origin: "zotero-pdf-annotation",
          isAiFirstPass: isAi,
          originsMerged: ["zotero-pdf-annotation"],
          aiRationale,
          userComment,
          attributionClass: "author-primary-claim",
          qualifyingAtomIds: [],
          pageLabel,
          locator: {
            pageIndex,
            pageLabel,
            zoteroAnnotationKey: key,
            zoteroAttachmentKey: attKey,
            sortIndex: String(it.annotationSortIndex || ""),
            rects,
            notePath: "",
            lineStart: 0,
            lineEnd: 0,
            heading: "",
            blockId: "",
            blockIdPersisted: false,
          },
          backlinks: {
            zoteroPdfUri,
            zotflowUri,
            obsidianWiki: "",
            obsidianLineUri: "",
            allObsidianWikis: [],
            zoteroSelectUri: `zotero://select/${src.zotero.libPath}/items/${pKey}`,
          },
          objectiveTags: [],
          objectiveLinks: [],
        });
      } else if (it.itemType === "note") {
        const pKey = String(it.parentItem || "").toUpperCase();
        if (!pKey) continue;
        const src = ensureParentSource(libID, pKey, byKey.get(`${libID}:${pKey}`));
        const res = harvestZoteroChildNoteHtml(
          it.note || "",
          { selectUri: `zotero://select/${src.zotero.libPath}/items/${pKey}` },
          slots
        );
        if (res.takeaways.length || res.objectiveLinks.length) {
          if (!src.zotero.summaryNoteKeys.includes(key)) src.zotero.summaryNoteKeys.push(key);
        }
        src.takeaways.push(...res.takeaways);
        const list = atomsByParent.get(`${libID}:${pKey}`);
        list.push(...res.atoms);
        for (const ol of res.objectiveLinks) {
          const pSet = new Set(ol.pages.map((p) => String(p).toLowerCase()));
          const targets = pSet.size ? list.filter((a) => pSet.has(String(a.pageLabel).toLowerCase())) : list.slice(0, 2);
          for (const a of targets) {
            const tag = `${ol.profileId}::${ol.lensName}`;
            if (!a.objectiveTags.includes(tag)) a.objectiveTags.push(tag);
            a.objectiveLinks.push({
              profileId: ol.profileId,
              projectTitle: ol.projectTitle,
              lensName: ol.lensName,
              synthesisClaim: ol.synthesisClaim,
            });
          }
        }
      }
    }

    const out = [];
    for (const [k, src] of sourceMap.entries()) {
      out.push({ source: src, atoms: atomsByParent.get(k) || [] });
    }
    return out;
  }

  // Channel 5: Zotero 7 Local API (http://localhost:23119) & XPCOM records
  function harvestZoteroApiRecords(apiItems = [], opts = {}) {
    const flat = [];
    for (const entry of Array.isArray(apiItems) ? apiItems : []) {
      if (!entry) continue;
      const d = entry.data && typeof entry.data === "object" ? entry.data : entry;
      const lib = entry.library || {};
      const libType = lib.type === "group" ? "group" : "user";
      const libID = lib.id != null ? lib.id : (d.libraryID != null ? d.libraryID : 0);
      flat.push(
        Object.assign({}, d, {
          key: d.key || entry.key,
          libraryID: libID,
          groupID: libType === "group" ? libID : undefined,
          trashed: d.deleted ? 1 : 0,
        })
      );
    }
    const libraries = [];
    const seenLib = new Set();
    for (const f of flat) {
      if (f.groupID && !seenLib.has(String(f.groupID))) {
        seenLib.add(String(f.groupID));
        libraries.push({ libraryID: f.groupID, libraryType: "group", groupID: f.groupID });
      }
    }
    return harvestZotFlowRecords({ items: flat, libraries }, opts);
  }

  // ── Tier 1 Source Resolution & Guard 4a Work-Lineage Collapsing ───────────

  function computePrimarySourceKey(rawSrc) {
    if (rawSrc.doi) return { type: "doi", key: `doi:${rawSrc.doi}` };
    if (rawSrc.zotero && rawSrc.zotero.parentKey) {
      return {
        type: "zotero",
        key: `zot:${rawSrc.zotero.libPath || "library"}:${rawSrc.zotero.parentKey.toUpperCase()}`,
      };
    }
    if (rawSrc.citekey) return { type: "citekey", key: `ck:${rawSrc.citekey.toLowerCase()}` };
    const tNorm = normalizeTitleKey(rawSrc.title).slice(0, 64) || "untitled";
    const lead = rawSrc.authors && rawSrc.authors[0] ? normalizeSurname(rawSrc.authors[0].family) : "anon";
    return { type: "tay", key: `tay:${tNorm}|${lead}|${rawSrc.year || "nd"}` };
  }

  function mergeSourceRecords(dst, inc) {
    if (!dst.doi && inc.doi) dst.doi = inc.doi;
    if (!dst.citekey && inc.citekey) dst.citekey = inc.citekey;
    if ((!dst.title || dst.title === dst.citekey) && inc.title) dst.title = inc.title;
    if ((!dst.authors || !dst.authors.length) && inc.authors && inc.authors.length) dst.authors = inc.authors.slice();
    if (!dst.year && inc.year) dst.year = inc.year;
    if (!dst.venue && inc.venue) dst.venue = inc.venue;
    const stageRank = { published: 3, conference: 2, preprint: 1 };
    if ((stageRank[inc.pubStage] || 0) > (stageRank[dst.pubStage] || 0)) {
      dst.pubStage = inc.pubStage;
    }
    // Zotero metadata merge
    if (inc.zotero) {
      if (!dst.zotero.parentKey && inc.zotero.parentKey) {
        dst.zotero.parentKey = inc.zotero.parentKey;
        dst.zotero.libraryType = inc.zotero.libraryType || dst.zotero.libraryType;
        dst.zotero.libraryId = inc.zotero.libraryId || dst.zotero.libraryId;
        dst.zotero.libPath = inc.zotero.libPath || dst.zotero.libPath;
      }
      for (const k of inc.zotero.pdfAttachmentKeys || []) {
        if (k && !dst.zotero.pdfAttachmentKeys.includes(k)) dst.zotero.pdfAttachmentKeys.push(k);
      }
      for (const k of inc.zotero.summaryNoteKeys || []) {
        if (k && !dst.zotero.summaryNoteKeys.includes(k)) dst.zotero.summaryNoteKeys.push(k);
      }
    }
    // Obsidian paths merge
    if (inc.obsidian) {
      if (!dst.obsidian.primaryNotePath && inc.obsidian.primaryNotePath) {
        dst.obsidian.primaryNotePath = inc.obsidian.primaryNotePath;
      }
      for (const p of inc.obsidian.allNotePaths || []) {
        if (p && !dst.obsidian.allNotePaths.includes(p)) dst.obsidian.allNotePaths.push(p);
      }
      for (const p of inc.obsidian.visualBookPaths || []) {
        if (p && !dst.obsidian.visualBookPaths.includes(p)) dst.obsidian.visualBookPaths.push(p);
      }
      for (const p of inc.obsidian.triageReportPaths || []) {
        if (p && !dst.obsidian.triageReportPaths.includes(p)) dst.obsidian.triageReportPaths.push(p);
      }
    }
    // Cited references merge
    if (inc.citedReferences) {
      for (const field of ["dois", "citekeys", "zoteroKeys", "authorYearKeys"]) {
        const set = new Set(dst.citedReferences[field] || []);
        for (const v of inc.citedReferences[field] || []) set.add(v);
        dst.citedReferences[field] = [...set].sort();
      }
    }
    // Takeaways merge
    const seenTw = new Set(dst.takeaways.map((t) => `${t.slotNum}:${normalizeKey(t.text)}`));
    for (const tw of inc.takeaways || []) {
      const tk = `${tw.slotNum}:${normalizeKey(tw.text)}`;
      if (!seenTw.has(tk)) {
        seenTw.add(tk);
        dst.takeaways.push(tw);
      }
    }
    return dst;
  }

  function resolveCanonicalSources(sourceBundles = []) {
    const sources = [];
    const byDoi = new Map();
    const byZot = new Map();
    const byCitekey = new Map();
    const byTay = new Map();
    const bundleToSource = new Map();

    // Sort deterministically before resolution so input permutation never alters IDs
    const ordered = (Array.isArray(sourceBundles) ? sourceBundles : [])
      .filter((b) => b && b.source)
      .slice()
      .sort((a, b) => {
        const ka = computePrimarySourceKey(a.source).key;
        const kb = computePrimarySourceKey(b.source).key;
        return ka.localeCompare(kb);
      });

    for (const bundle of ordered) {
      const s = bundle.source;
      const pk = computePrimarySourceKey(s);
      const tKey = normalizeTitleKey(s.title).slice(0, 64);
      const lead = s.authors && s.authors[0] ? normalizeSurname(s.authors[0].family) : "";
      const tayKey = tKey && lead ? `tay:${tKey}|${lead}|${s.year || "nd"}` : "";
      const zotKey = s.zotero && s.zotero.parentKey ? `zot:${s.zotero.libPath || "library"}:${s.zotero.parentKey.toUpperCase()}` : "";
      const ckKey = s.citekey ? `ck:${s.citekey.toLowerCase()}` : "";

      let existing =
        (s.doi && byDoi.get(`doi:${s.doi}`)) ||
        (zotKey && byZot.get(zotKey)) ||
        (ckKey && byCitekey.get(ckKey)) ||
        (tayKey && byTay.get(tayKey)) ||
        null;

      if (!existing) {
        const sourceId = hashId("src", pk.key);
        existing = {
          schema: "tct-source-v1",
          sourceId,
          canonicalWorkId: hashId("wrk", pk.key),
          canonicalKeyType: pk.type,
          canonicalKey: pk.key,
          doi: s.doi || "",
          citekey: s.citekey || "",
          zotero: {
            libraryType: (s.zotero && s.zotero.libraryType) || "users",
            libraryId: String((s.zotero && s.zotero.libraryId) || "0"),
            libPath: (s.zotero && s.zotero.libPath) || "library",
            parentKey: (s.zotero && s.zotero.parentKey) || "",
            attachmentKey: (s.zotero && (s.zotero.attachmentKey || (s.zotero.pdfAttachmentKeys && s.zotero.pdfAttachmentKeys[0]))) || "",
            pdfAttachmentKeys: [...((s.zotero && s.zotero.pdfAttachmentKeys) || [])],
            summaryNoteKeys: [...((s.zotero && s.zotero.summaryNoteKeys) || [])],
          },
          obsidian: {
            primaryNotePath: (s.obsidian && s.obsidian.primaryNotePath) || "",
            allNotePaths: [...((s.obsidian && s.obsidian.allNotePaths) || [])],
            visualBookPaths: [...((s.obsidian && s.obsidian.visualBookPaths) || [])],
            triageReportPaths: [...((s.obsidian && s.obsidian.triageReportPaths) || [])],
          },
          title: s.title || "Untitled",
          titleNormKey: normalizeTitleKey(s.title),
          authors: (s.authors || []).slice(),
          authorSurnamesNorm: (s.authors || []).map((a) => normalizeSurname(a.family)).filter(Boolean),
          displayAuthorYear: formatDisplayAuthorYear(s.authors, s.year, s.title),
          year: s.year || null,
          venue: s.venue || "",
          pubStage: s.pubStage || inferPubStage(s.venue, s.doi),
          mergedVariantIds: [],
          citedReferences: {
            dois: [...((s.citedReferences && s.citedReferences.dois) || [])],
            citekeys: [...((s.citedReferences && s.citedReferences.citekeys) || [])],
            zoteroKeys: [...((s.citedReferences && s.citedReferences.zoteroKeys) || [])],
            authorYearKeys: [...((s.citedReferences && s.citedReferences.authorYearKeys) || [])],
          },
          methodProfile: null,
          takeaways: [...(s.takeaways || [])],
          slotCounts: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0, "9": 0 },
          totalAtoms: 0,
          auditHealth: s.auditHealth || "healthy",
        };
        sources.push(existing);
      } else {
        mergeSourceRecords(existing, s);
        existing.titleNormKey = normalizeTitleKey(existing.title);
        existing.authorSurnamesNorm = (existing.authors || []).map((a) => normalizeSurname(a.family)).filter(Boolean);
        existing.displayAuthorYear = formatDisplayAuthorYear(existing.authors, existing.year, existing.title);
      }

      if (existing.doi) byDoi.set(`doi:${existing.doi}`, existing);
      if (existing.zotero.parentKey) {
        byZot.set(`zot:${existing.zotero.libPath || "library"}:${existing.zotero.parentKey.toUpperCase()}`, existing);
      }
      if (existing.citekey) byCitekey.set(`ck:${existing.citekey.toLowerCase()}`, existing);
      if (tayKey) byTay.set(tayKey, existing);
      bundleToSource.set(bundle, existing);
    }

    return { sources, bundleToSource };
  }

  function tokenizeTitleForJaccard(title) {
    return new Set(
      String(title || "")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 2 && !ACADEMIC_STOPWORDS.has(w))
    );
  }

  function setJaccard(setA, setB) {
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    for (const v of setA) {
      if (setB.has(v)) inter++;
    }
    const union = setA.size + setB.size - inter;
    return union > 0 ? inter / union : 0;
  }

  // Guard 4a: Preprint / Conference / Journal Work-Lineage Collapser
  function collapseWorkLineages(sources, atoms) {
    const list = (Array.isArray(sources) ? sources : []).slice().sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    const n = list.length;
    if (n <= 1) return { sources: list, atoms: atoms || [], mergedPairs: [] };

    const titleTokens = list.map((s) => tokenizeTitleForJaccard(s.title));
    const authorSets = list.map((s) => new Set(s.authorSurnamesNorm || []));
    const quoteSets = list.map(() => new Set());
    const idxBySourceId = new Map(list.map((s, i) => [s.sourceId, i]));
    for (const a of atoms || []) {
      const idx = idxBySourceId.get(a.sourceId);
      if (idx != null && a.normQuoteKey) quoteSets[idx].add(a.normQuoteKey);
    }

    // Union-Find
    const parent = list.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (x, y) => {
      const rx = find(x);
      const ry = find(y);
      if (rx !== ry) parent[ry] = rx;
    };

    const mergedPairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const sA = list[i];
        const sB = list[j];
        const tJac = setJaccard(titleTokens[i], titleTokens[j]);
        const aJac = setJaccard(authorSets[i], authorSets[j]);
        const yrOk = sA.year == null || sB.year == null || Math.abs(sA.year - sB.year) <= 3;
        const qJac = setJaccard(quoteSets[i], quoteSets[j]);
        const isLineage = (tJac >= 0.78 && aJac >= 0.5 && yrOk) || (quoteSets[i].size >= 2 && quoteSets[j].size >= 2 && qJac >= 0.30);
        if (isLineage) {
          union(i, j);
          mergedPairs.push({ sourceA: sA.sourceId, sourceB: sB.sourceId, titleJaccard: tJac, quoteJaccard: qJac });
        }
      }
    }

    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(list[i]);
    }

    const stageRank = { published: 3, conference: 2, preprint: 1 };
    const survivingSources = [];
    const remapSourceId = new Map();
    const remapWorkId = new Map();

    for (const grp of groups.values()) {
      grp.sort((a, b) => {
        const sr = (stageRank[b.pubStage] || 0) - (stageRank[a.pubStage] || 0);
        if (sr !== 0) return sr;
        const yr = (b.year || 0) - (a.year || 0);
        if (yr !== 0) return yr;
        return a.sourceId.localeCompare(b.sourceId);
      });
      const primary = grp[0];
      const canonicalWorkId = hashId("wrk", grp.map((g) => g.canonicalKey).sort().join("|"));
      primary.canonicalWorkId = canonicalWorkId;
      for (let k = 1; k < grp.length; k++) {
        const variant = grp[k];
        if (!primary.mergedVariantIds.includes(variant.sourceId)) {
          primary.mergedVariantIds.push(variant.sourceId);
        }
        mergeSourceRecords(primary, variant);
        remapSourceId.set(variant.sourceId, primary.sourceId);
        remapWorkId.set(variant.sourceId, canonicalWorkId);
      }
      remapSourceId.set(primary.sourceId, primary.sourceId);
      remapWorkId.set(primary.sourceId, canonicalWorkId);
      survivingSources.push(primary);
    }

    const updatedAtoms = (atoms || []).map((a) => {
      const newSrc = remapSourceId.get(a.sourceId) || a.sourceId;
      const newWrk = remapWorkId.get(a.sourceId) || a.canonicalWorkId;
      return Object.assign({}, a, { sourceId: newSrc, canonicalWorkId: newWrk });
    });

    survivingSources.sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    return { sources: survivingSources, atoms: updatedAtoms, mergedPairs };
  }

  // ── Tier 2: Intra-Source Atom Deduplication & Lossless Link Union ─────────

  const CHANNEL_PRIORITY = {
    "zotero-pdf-annotation": 1,
    "obsidian-inline-span": 2,
    "zotero-child-note-inline": 3,
    "obsidian-tnt-callout": 4,
    "zotero-summary-note": 5,
    "visual-book-fallback": 6,
  };

  function charShingles(str, k = 5) {
    const s = String(str || "");
    const out = new Set();
    if (s.length < k) {
      if (s) out.add(s);
      return out;
    }
    for (let i = 0; i <= s.length - k; i++) {
      out.add(s.slice(i, i + k));
    }
    return out;
  }

  function pickPreferredZoteroPdfUri(a, b) {
    if (!a) return b || "";
    if (!b) return a || "";
    const aHasAnn = /[?&]annotation=/.test(a);
    const bHasAnn = /[?&]annotation=/.test(b);
    if (aHasAnn && !bHasAnn) return a;
    if (bHasAnn && !aHasAnn) return b;
    return a.length >= b.length ? a : b;
  }

  function atomsMatchForMerge(a, b) {
    const slotCompat = a.slotNum === b.slotNum || a.slotNum === "custom" || b.slotNum === "custom";
    if (!slotCompat) return false;
    // 1. Shared annotation key
    if (a.locator && b.locator && a.locator.zoteroAnnotationKey && a.locator.zoteroAnnotationKey === b.locator.zoteroAnnotationKey) {
      return true;
    }
    // 2. Exact normQuoteKey equality
    if (a.normQuoteKey && a.normQuoteKey === b.normQuoteKey) return true;
    // 3. Containment or 5-gram shingle near-identity on compatible page
    const pageCompat = !a.pageLabel || !b.pageLabel || String(a.pageLabel).toLowerCase() === String(b.pageLabel).toLowerCase();
    if (!pageCompat) return false;
    const ka = a.normQuoteKey || "";
    const kb = b.normQuoteKey || "";
    const minLen = Math.min(ka.length, kb.length);
    const maxLen = Math.max(ka.length, kb.length);
    if (minLen < 24 || maxLen === 0) return false;
    if ((ka.includes(kb) || kb.includes(ka)) && minLen / maxLen >= 0.72) {
      return true;
    }
    if (setJaccard(charShingles(ka, 5), charShingles(kb, 5)) >= 0.82) {
      return true;
    }
    return false;
  }

  function mergeDuplicateAtoms(rawAtoms = [], { host = "obsidian", preferZotFlow = true } = {}) {
    const bySource = new Map();
    for (const a of Array.isArray(rawAtoms) ? rawAtoms : []) {
      if (!a || !a.sourceId) continue;
      if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
      bySource.get(a.sourceId).push(a);
    }

    const mergedAll = [];
    for (const [sourceId, list] of [...bySource.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
      const sorted = list.slice().sort((a, b) => {
        const pa = CHANNEL_PRIORITY[a.origin] || 9;
        const pb = CHANNEL_PRIORITY[b.origin] || 9;
        if (pa !== pb) return pa - pb;
        return String(a.normQuoteKey || "").localeCompare(String(b.normQuoteKey || ""));
      });

      const kept = [];
      for (const cand of sorted) {
        const target = kept.find((ex) => atomsMatchForMerge(ex, cand));
        if (!target) {
          const clone = Object.assign({}, cand, {
            originsMerged: Array.from(new Set(cand.originsMerged || [cand.origin])).sort(),
            locator: Object.assign({}, cand.locator || {}),
            backlinks: Object.assign({}, cand.backlinks || {}, {
              allObsidianWikis: Array.from(new Set((cand.backlinks && cand.backlinks.allObsidianWikis) || [])),
            }),
            objectiveTags: Array.from(new Set(cand.objectiveTags || [])),
            objectiveLinks: (cand.objectiveLinks || []).slice(),
          });
          kept.push(clone);
          continue;
        }

        // Merge cand into target (Zero Provenance Loss)
        if (target.slotNum === "custom" && cand.slotNum !== "custom") {
          target.slotNum = cand.slotNum;
          target.slotHex = cand.slotHex;
          target.slotName = cand.slotName;
          target.slotRole = cand.slotRole;
        }
        if (!target.secondarySlotNum && cand.secondarySlotNum && cand.secondarySlotNum !== target.slotNum) {
          target.secondarySlotNum = cand.secondarySlotNum;
        }
        // Longer text wins on containment merge while preserving priority-1 text on equal length
        if (cand.normQuoteKey.length > target.normQuoteKey.length && cand.normQuoteKey.includes(target.normQuoteKey)) {
          target.verbatimQuote = cand.verbatimQuote;
          target.normQuoteKey = cand.normQuoteKey;
        }
        if (!target.anchorSubphrase && cand.anchorSubphrase) target.anchorSubphrase = cand.anchorSubphrase;
        if (cand.emphasis === "anchor") target.emphasis = "anchor";

        // Human-Over-AI Precedence
        target.isAiFirstPass = Boolean(target.isAiFirstPass) && Boolean(cand.isAiFirstPass);
        target.origin = target.isAiFirstPass ? "ai-verified" : "human-verified";

        const originsSet = new Set([...(target.originsMerged || []), ...(cand.originsMerged || [cand.origin])]);
        target.originsMerged = [...originsSet].sort();

        if (!target.aiRationale && cand.aiRationale) target.aiRationale = cand.aiRationale;
        if (cand.userComment && !target.userComment.includes(cand.userComment)) {
          target.userComment = target.userComment ? `${target.userComment} | ${cand.userComment}` : cand.userComment;
        }

        // Locator merge
        if (!target.pageLabel && cand.pageLabel) target.pageLabel = cand.pageLabel;
        const tl = target.locator;
        const cl = cand.locator || {};
        if (tl.pageIndex == null && cl.pageIndex != null) tl.pageIndex = cl.pageIndex;
        if (!tl.pageLabel && cl.pageLabel) tl.pageLabel = cl.pageLabel;
        if (!tl.zoteroAnnotationKey && cl.zoteroAnnotationKey) tl.zoteroAnnotationKey = cl.zoteroAnnotationKey;
        if (!tl.zoteroAttachmentKey && cl.zoteroAttachmentKey) tl.zoteroAttachmentKey = cl.zoteroAttachmentKey;
        if (!tl.sortIndex && cl.sortIndex) tl.sortIndex = cl.sortIndex;
        if ((!tl.rects || !tl.rects.length) && cl.rects && cl.rects.length) tl.rects = cl.rects;
        if (!tl.notePath && cl.notePath) {
          tl.notePath = cl.notePath;
          tl.lineStart = cl.lineStart;
          tl.lineEnd = cl.lineEnd;
          tl.heading = cl.heading;
          tl.blockId = cl.blockId;
          tl.blockIdPersisted = cl.blockIdPersisted;
        } else if (cl.blockIdPersisted && !tl.blockIdPersisted) {
          tl.blockId = cl.blockId;
          tl.blockIdPersisted = true;
        }

        // Dual Back-Links Union
        const tb = target.backlinks;
        const cb = cand.backlinks || {};
        tb.zoteroPdfUri = pickPreferredZoteroPdfUri(tb.zoteroPdfUri, cb.zoteroPdfUri);
        tb.zotflowUri = tb.zotflowUri || cb.zotflowUri || "";
        if (!tb.obsidianWiki && cb.obsidianWiki) tb.obsidianWiki = cb.obsidianWiki;
        else if (cb.obsidianWiki && cb.obsidianWiki.includes("#^") && !tb.obsidianWiki.includes("#^")) {
          tb.obsidianWiki = cb.obsidianWiki;
        }
        tb.obsidianLineUri = tb.obsidianLineUri || cb.obsidianLineUri || "";
        tb.zoteroSelectUri = tb.zoteroSelectUri || cb.zoteroSelectUri || "";
        const wikis = new Set([...(tb.allObsidianWikis || []), ...(cb.allObsidianWikis || [])].filter(Boolean));
        tb.allObsidianWikis = [...wikis].sort();

        // Objectives Union
        for (const tag of cand.objectiveTags || []) {
          if (!target.objectiveTags.includes(tag)) target.objectiveTags.push(tag);
        }
        for (const ol of cand.objectiveLinks || []) {
          if (!target.objectiveLinks.some((x) => x.profileId === ol.profileId && x.lensName === ol.lensName)) {
            target.objectiveLinks.push(ol);
          }
        }
      }

      // Finalize deterministic atomId, origin label, and primary backlinkUri
      for (const a of kept) {
        a.origin = a.isAiFirstPass ? "ai-verified" : "human-verified";
        a.atomId = hashId("atm", `${sourceId}|${a.slotNum}|${a.normQuoteKey}`);
        a.backlinkUri =
          host === "zotero"
            ? a.backlinks.zoteroPdfUri || a.backlinks.obsidianLineUri || a.backlinks.obsidianWiki || ""
            : (preferZotFlow && a.backlinks.zotflowUri) ||
              a.backlinks.zoteroPdfUri ||
              a.backlinks.obsidianWiki ||
              a.backlinks.obsidianLineUri ||
              "";
        a.objectiveTags.sort();
        mergedAll.push(a);
      }
    }

    mergedAll.sort((a, b) => a.atomId.localeCompare(b.atomId));
    return mergedAll;
  }

  // ── Guard 5a: Prior-Work Attribution Classifier ───────────────────────────

  const FOIL_OPENER_RE = /^(?:while|although|though|prior|previous|earlier|conventional|traditionally|some\s+(?:scholars|researchers|authors|studies)|it\s+is\s+(?:often|widely|commonly)\s+(?:assumed|claimed|believed|argued)|according\s+to\s+[A-Z])/i;
  const THIRD_PARTY_CITE_RE = /\([A-Z][a-zA-Z-]+(?:\s+(?:et\s+al\.?|&\s*[A-Z][a-zA-Z-]+))?,?\s*(?:19|20)\d{2}\)|\[[0-9,\s-]+\]|\b[A-Z][a-zA-Z-]+\s+(?:et\s+al\.?\s*)?\((?:19|20)\d{2}\)\s+(?:argued|claimed|found|reported|suggested|proposed)/;
  const ADVERSATIVE_PIVOT_RE = /\b(?:however|yet|nevertheless|conversely|in\s+contrast|by\s+contrast|whereas\s+we|but\s+(?:our|we|recent))\b/i;

  function classifyAtomAttribution(atom) {
    if (!atom) return "author-primary-claim";
    if (String(atom.slotNum) === "8") return "prior-literature-claim";
    const q = String(atom.verbatimQuote || "").trim();
    if (!q) return "author-primary-claim";
    if (FOIL_OPENER_RE.test(q) && (THIRD_PARTY_CITE_RE.test(q) || ADVERSATIVE_PIVOT_RE.test(q) || /\b(?:claimed|argued|assumed|believed)\b/i.test(q))) {
      return "prior-literature-claim";
    }
    if (THIRD_PARTY_CITE_RE.test(q) && !/\b(?:our\s+(?:results|findings|study|experiment|analysis|data)|we\s+(?:find|found|show|demonstrate|observe|confirm))\b/i.test(q)) {
      return "prior-literature-claim";
    }
    return "author-primary-claim";
  }

  // ── Guard 1a: Methodological Profile Classifier ───────────────────────────

  function classifyMethodologicalProfile(source, sourceAtoms) {
    const atoms = Array.isArray(sourceAtoms) ? sourceAtoms : [];
    const slot6 = atoms.filter((a) => String(a.slotNum) === "6" || String(a.secondarySlotNum) === "6");
    const textPool = [
      String((source && source.title) || ""),
      ...slot6.map((a) => a.verbatimQuote),
      ...atoms.filter((a) => String(a.slotNum) === "4" || String(a.slotNum) === "5").slice(0, 4).map((a) => a.verbatimQuote),
    ]
      .join(" ")
      .toLowerCase();

    // Extract sample N
    let sampleN = null;
    const nPatterns = [
      /\bn\s*=\s*(\d{1,3}(?:,\d{3})+|\d{1,7})\b/i,
      /\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s+(?:participants|subjects|respondents|clinicians|radiologists|recruiters|patients|users|students|interviews|informants|studies|articles|papers)\b/i,
    ];
    for (const re of nPatterns) {
      const m = re.exec(textPool);
      if (m) {
        const parsed = Number(m[1].replace(/,/g, ""));
        if (Number.isFinite(parsed) && parsed > 0) {
          sampleN = parsed;
          break;
        }
      }
    }

    const isMeta = /\b(?:meta-?analysis|meta-?synthesis|systematic\s+review|scoping\s+review|prisma|umbrella\s+review)\b/i.test(textPool);
    const hasQual = /\b(?:ethnograph|qualitative|semi-?structured\s+interview|in-?depth\s+interview|grounded\s+theory|phenomenolog|thematic\s+analysis|field\s+observation|case\s+study|interpretive|discourse\s+analysis|focus\s+group|participant\s+observation)\b/i.test(textPool);
    const hasQuant = /\b(?:randomized|controlled\s+experiment|between-?subjects|within-?subjects|factorial\s+design|anova|regression|p\s*<\s*0\.\d|statistical|survey|questionnaire|benchmark|accuracy|classification|lab\s+experiment|empirical\s+experiment|quantitative|quasi-?experiment)\b/i.test(textPool);
    const hasMixed = /\b(?:mixed-?methods?|sequential\s+explanatory|convergent\s+parallel)\b/i.test(textPool) || (hasQual && hasQuant);
    const hasTheo = /\b(?:philosophical|conceptual\s+(?:framework|essay|paper)|theoretical\s+(?:framework|model|analysis)|normative\s+critique|essay|taxonomy\s+framework)\b/i.test(textPool);

    let paradigm = "theoretical";
    let designClass = "conceptual-theoretical";
    if (isMeta) {
      paradigm = "meta-synthesis";
      designClass = /\bmeta-?analysis\b/i.test(textPool) ? "meta-analysis" : "systematic-review";
    } else if (hasMixed) {
      paradigm = "mixed";
      designClass = "mixed-methods";
    } else if (hasQual) {
      paradigm = "qualitative";
      if (/\bethnograph/i.test(textPool)) designClass = "ethnography";
      else if (/\bgrounded\s+theory/i.test(textPool)) designClass = "grounded-theory";
      else if (/\bphenomenolog/i.test(textPool)) designClass = "phenomenology";
      else if (/\bcase\s+study/i.test(textPool)) designClass = "case-study";
      else designClass = "qualitative-interview";
    } else if (hasQuant || sampleN != null) {
      paradigm = "quantitative";
      if (/\b(?:pilot|exploratory\s+pilot)\b/i.test(textPool) || (sampleN != null && sampleN < 25)) {
        designClass = "pilot-study";
      } else if (/\b(?:randomized|controlled\s+experiment|between-?subjects|within-?subjects|lab\s+experiment)\b/i.test(textPool)) {
        designClass = "controlled-experiment";
      } else if (/\blongitudinal\b/i.test(textPool)) {
        designClass = "longitudinal-field";
      } else if (/\bsurvey|questionnaire\b/i.test(textPool)) {
        designClass = "survey";
      } else if (/\bbenchmark|audit\b/i.test(textPool)) {
        designClass = "benchmark-audit";
      } else {
        designClass = "quantitative-empirical";
      }
    } else if (hasTheo) {
      paradigm = "theoretical";
      designClass = "conceptual-theoretical";
    } else {
      paradigm = "theoretical";
      designClass = "unknown";
    }

    let withinParadigmWeight = 1.0;
    if (paradigm === "meta-synthesis") {
      withinParadigmWeight = 1.75;
    } else if (paradigm === "quantitative") {
      const nEff = Math.max(10, sampleN || 30);
      withinParadigmWeight = Math.round(Math.min(2.0, 0.5 + 0.3 * Math.log10(nEff)) * 100) / 100;
    }

    return {
      paradigm,
      designClass,
      sampleN,
      isMetaOrReview: isMeta,
      withinParadigmWeight,
      extractedFromAtomIds: slot6.map((a) => a.atomId).filter(Boolean),
    };
  }

  // ── Guard 5b: Intra-Paper Caveat Binder ───────────────────────────────────

  function quickTokenSet(str) {
    return new Set(
      String(str || "")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3 && !ACADEMIC_STOPWORDS.has(w))
        .map(lemmatizeToken)
    );
  }

  function bindIntraPaperCaveats(atoms) {
    const bySource = new Map();
    for (const a of Array.isArray(atoms) ? atoms : []) {
      if (!bySource.has(a.sourceId)) bySource.set(a.sourceId, []);
      bySource.get(a.sourceId).push(a);
    }

    for (const list of bySource.values()) {
      const findings = list.filter((a) => String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4");
      const caveats = list.filter(
        (a) =>
          String(a.slotNum) === "2" ||
          String(a.slotNum) === "7" ||
          String(a.secondarySlotNum) === "2" ||
          String(a.secondarySlotNum) === "7"
      );
      if (!findings.length || !caveats.length) continue;

      const cVecs = caveats.map((q) => quickTokenSet(q.verbatimQuote));
      for (const f of findings) {
        const fSet = quickTokenSet(f.verbatimQuote);
        const linked = [];
        for (let i = 0; i < caveats.length; i++) {
          if (caveats[i].atomId === f.atomId) continue;
          const qSet = cVecs[i];
          let inter = 0;
          for (const t of fSet) {
            if (qSet.has(t)) inter++;
          }
          const cos = fSet.size && qSet.size ? inter / Math.sqrt(fSet.size * qSet.size) : 0;
          if (cos >= 0.28 || (inter >= 2 && cos >= 0.2)) {
            linked.push(caveats[i].atomId);
          }
        }
        f.qualifyingAtomIds = [...new Set(linked)].sort();
      }
    }
    return atoms;
  }

  // Non-destructive lazy ^tct-xxxxxx line hydrator
  function hydrateNoteBlockAnchors(noteText, atomsForNote) {
    const lines = String(noteText || "").replace(/\r\n?/g, "\n").split("\n");
    const hydratedIds = [];
    const targetLines = new Map();
    for (const a of Array.isArray(atomsForNote) ? atomsForNote : []) {
      if (!a || !a.locator || a.locator.blockIdPersisted || !a.locator.lineStart || !a.locator.blockId) continue;
      const lnIdx = a.locator.lineStart - 1;
      if (lnIdx < 0 || lnIdx >= lines.length) continue;
      if (!targetLines.has(lnIdx)) targetLines.set(lnIdx, a);
    }

    for (const [lnIdx, atom] of targetLines.entries()) {
      const line = lines[lnIdx];
      if (/\s+\^[A-Za-z0-9_-]+\s*$/.test(line)) {
        const ex = /\s+\^([A-Za-z0-9_-]+)\s*$/.exec(line);
        if (ex) atom.locator.blockId = ex[1];
        atom.locator.blockIdPersisted = true;
        continue;
      }
      if (!line.trim()) continue;
      lines[lnIdx] = `${line.replace(/\s+$/, "")} ^${atom.locator.blockId}`;
      atom.locator.blockIdPersisted = true;
      const noteNoExt = String(atom.locator.notePath || "").replace(/\.md$/i, "");
      if (noteNoExt) {
        const label = atom.citekey
          ? `@${atom.citekey}${atom.pageLabel ? `, p. ${atom.pageLabel}` : ""}`
          : `${noteNoExt.split("/").pop()}${atom.pageLabel ? `, p. ${atom.pageLabel}` : ""}`;
        atom.backlinks.obsidianWiki = `[[${noteNoExt}#^${atom.locator.blockId}|${label}]]`;
        if (!atom.backlinks.allObsidianWikis.includes(atom.backlinks.obsidianWiki)) {
          atom.backlinks.allObsidianWikis.push(atom.backlinks.obsidianWiki);
        }
      }
      hydratedIds.push(atom.locator.blockId);
    }

    return {
      text: lines.join("\n"),
      modified: hydratedIds.length > 0,
      hydratedCount: hydratedIds.length,
      hydratedIds,
    };
  }

  // End-to-end Universal Harvester Pipeline -> validated tct-corpus-v1
  function harvestCorpus(rawInputs = {}, opts = {}) {
    const taxonomy = { slots: resolveSlotsList(opts.taxonomy) };
    const sourceBundles = [];
    const reportsMeta = [];
    const visualBooks = [];

    // 1. Markdown notes (Channels 1 & 2, plus Channel 3a/3b detection)
    for (const note of Array.isArray(rawInputs.markdownNotes) ? rawInputs.markdownNotes : []) {
      if (!note || typeof note.content !== "string") continue;
      const rep = harvestTriageReportMeta(note.content, note);
      if (rep.isReport) {
        reportsMeta.push(rep);
        continue;
      }
      const vb = harvestVisualBookHeader(note.content, note, { taxonomy });
      if (vb.isVisualBook) {
        visualBooks.push(vb);
        continue;
      }
      const res = harvestObsidianMarkdownNote(note.content, note, { taxonomy, vaultName: opts.vaultName });
      if (res.source) sourceBundles.push(res);
    }

    // 2. Explicit triage reports & visual books
    for (const repInput of Array.isArray(rawInputs.triageReports) ? rawInputs.triageReports : []) {
      const rep = harvestTriageReportMeta(repInput.content || repInput, repInput);
      if (rep.isReport) reportsMeta.push(rep);
    }
    for (const vbInput of Array.isArray(rawInputs.visualBooks) ? rawInputs.visualBooks : []) {
      const vb = harvestVisualBookHeader(vbInput.content || vbInput, vbInput, { taxonomy });
      if (vb.isVisualBook) visualBooks.push(vb);
    }

    // 3. ZotFlow IndexedDB records (Channel 4)
    if (rawInputs.zotflowRecords) {
      sourceBundles.push(...harvestZotFlowRecords(rawInputs.zotflowRecords, { taxonomy }));
    }

    // 4. Zotero 7 Local API / XPCOM records (Channel 5)
    if (Array.isArray(rawInputs.zoteroItems) && rawInputs.zoteroItems.length) {
      sourceBundles.push(...harvestZoteroApiRecords(rawInputs.zoteroItems, { taxonomy }));
    }

    // 5. Direct pre-structured sources/atoms (e.g. Demo Sandbox or tests)
    if (Array.isArray(rawInputs.prestructuredBundles)) {
      for (const b of rawInputs.prestructuredBundles) {
        if (b && b.source) sourceBundles.push(b);
      }
    }

    // Tier 1: Canonical Source Resolution
    const { sources: resolvedSources, bundleToSource } = resolveCanonicalSources(sourceBundles);
    const primaryAtoms = [];
    for (const bundle of sourceBundles) {
      const src = bundleToSource.get(bundle);
      if (!src) continue;
      for (const a of bundle.atoms || []) {
        primaryAtoms.push(
          Object.assign({}, a, {
            sourceId: src.sourceId,
            canonicalWorkId: src.canonicalWorkId,
            citekey: src.citekey,
            year: src.year,
          })
        );
      }
    }

    // Link Visual Books & apply 0-atom fallback ONLY if source has 0 atoms from Channels 1,2,4,5
    const atomCountBySrc = new Map();
    for (const a of primaryAtoms) {
      atomCountBySrc.set(a.sourceId, (atomCountBySrc.get(a.sourceId) || 0) + 1);
    }
    for (const vb of visualBooks) {
      const lm = vb.linkMeta || {};
      const match = resolvedSources.find(
        (s) =>
          (lm.zoteroKey && s.zotero.parentKey && s.zotero.parentKey.toUpperCase() === lm.zoteroKey) ||
          (lm.citekey && s.citekey && s.citekey.toLowerCase() === lm.citekey.toLowerCase()) ||
          (lm.sourceNote && s.obsidian.allNotePaths.includes(lm.sourceNote)) ||
          (lm.title && normalizeTitleKey(s.title) === normalizeTitleKey(lm.title))
      );
      if (match) {
        if (!match.obsidian.visualBookPaths.includes(vb.path)) match.obsidian.visualBookPaths.push(vb.path);
        if ((atomCountBySrc.get(match.sourceId) || 0) === 0 && vb.fallbackAtoms.length) {
          for (const fa of vb.fallbackAtoms) {
            primaryAtoms.push(
              Object.assign({}, fa, {
                sourceId: match.sourceId,
                canonicalWorkId: match.canonicalWorkId,
                citekey: match.citekey,
                year: match.year,
              })
            );
          }
          atomCountBySrc.set(match.sourceId, vb.fallbackAtoms.length);
        }
      }
    }

    // Link Triage Report health metadata onto matching sources
    const extractedPacks = [];
    for (const rep of reportsMeta) {
      if (rep.pack) extractedPacks.push({ path: rep.path, pack: rep.pack });
      for (const h of rep.sourceHealth || []) {
        const tNorm = normalizeTitleKey(h.title);
        const match = resolvedSources.find(
          (s) =>
            (tNorm && s.titleNormKey && (s.titleNormKey.includes(tNorm) || tNorm.includes(s.titleNormKey))) ||
            (s.citekey && h.title.toLowerCase().includes(s.citekey.toLowerCase()))
        );
        if (match) {
          match.auditHealth = h.auditHealth || match.auditHealth;
          if (rep.path && !match.obsidian.triageReportPaths.includes(rep.path)) {
            match.obsidian.triageReportPaths.push(rep.path);
          }
        }
      }
    }

    // Guard 4a: Preprint/Published Work-Lineage Collapsing
    const collapsed = collapseWorkLineages(resolvedSources, primaryAtoms);

    // Tier 2: Intra-Source Atom Deduplication & Lossless Dual Back-Link Union
    const mergedAtoms = mergeDuplicateAtoms(collapsed.atoms, {
      host: opts.host || "obsidian",
      preferZotFlow: opts.preferZotFlow !== false,
    });

    // Guard 5a: Attribution Classification
    for (const a of mergedAtoms) {
      a.attributionClass = classifyAtomAttribution(a);
    }

    // Guard 5b: Intra-Paper Caveat Binding
    bindIntraPaperCaveats(mergedAtoms);

    // Populate source slotCounts, totalAtoms, and Guard 1a Methodological Profiles
    const atomsBySource = new Map();
    for (const s of collapsed.sources) {
      atomsBySource.set(s.sourceId, []);
      s.slotCounts = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0, "9": 0 };
      s.totalAtoms = 0;
    }
    for (const a of mergedAtoms) {
      const list = atomsBySource.get(a.sourceId);
      if (list) list.push(a);
      const src = collapsed.sources.find((s) => s.sourceId === a.sourceId);
      if (src) {
        if (/^[1-9]$/.test(String(a.slotNum))) src.slotCounts[String(a.slotNum)]++;
        src.totalAtoms++;
        a.citekey = src.citekey;
        a.year = src.year;
        a.canonicalWorkId = src.canonicalWorkId;
      }
    }
    for (const s of collapsed.sources) {
      s.methodProfile = classifyMethodologicalProfile(s, atomsBySource.get(s.sourceId) || []);
    }

    return {
      schema: SCHEMA_VERSION,
      scopeLabel: String(opts.scopeLabel || "Corpus"),
      taxonomy,
      sources: collapsed.sources,
      atoms: mergedAtoms,
      mergedLineages: collapsed.mergedPairs,
      methodologyPacks: extractedPacks,
      stats: {
        sourceCount: collapsed.sources.length,
        atomCount: mergedAtoms.length,
        humanVerifiedCount: mergedAtoms.filter((a) => !a.isAiFirstPass).length,
        aiFirstPassCount: mergedAtoms.filter((a) => a.isAiFirstPass).length,
        mergedPreprints: collapsed.mergedPairs.length,
      },
    };
  }

  // ── 2. 100% Offline Pure-JS Graph Discovery Engine (§2 & §6) ──────────────

  function lemmatizeToken(raw) {
    let w = String(raw || "").toLowerCase().replace(/-/g, "");
    if (w.length <= 3) return w;
    if (w.endsWith("izations") && w.length > 9) return w.slice(0, -8) + "ize";
    if (w.endsWith("ization") && w.length > 8) return w.slice(0, -7) + "ize";
    if (w.endsWith("ments") && w.length > 6) return w.slice(0, -1);
    if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
    if (w.endsWith("ing") && w.length > 6) {
      const stem = w.slice(0, -3);
      if (!/[aeiou]$/.test(stem)) return stem;
    }
    if (w.endsWith("ed") && w.length > 5 && !w.endsWith("eed")) {
      const stem = w.slice(0, -2);
      if (stem.length >= 4) return stem;
    }
    if (
      w.endsWith("s") &&
      w.length > 4 &&
      !/(?:ss|us|is|sis|ous|as)$/.test(w)
    ) {
      return w.slice(0, -1);
    }
    return w;
  }

  function tokenizeClauses(text) {
    const clauses = String(text || "").split(/[.!?;:()\[\]{}"\u201C\u201D\u2014\u2013/]+/);
    const out = [];
    for (const cl of clauses) {
      const rawTokens = cl.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || [];
      const seq = [];
      for (const tok of rawTokens) {
        if (/^\d+(?:\.\d+)?$/.test(tok)) {
          seq.push(null); // boundary break on pure numbers
          continue;
        }
        const isAcronym = /^[A-Z]{2,6}$/.test(tok);
        const lower = tok.toLowerCase();
        const canonical = lemmatizeToken(lower);
        if (
          ACADEMIC_STOPWORDS.has(lower) ||
          ACADEMIC_STOPWORDS.has(canonical) ||
          (!isAcronym && canonical.length < 3)
        ) {
          seq.push(null);
          continue;
        }
        seq.push({ surface: tok.toLowerCase(), canonical, isAcronym });
      }
      if (seq.some(Boolean)) out.push(seq);
    }
    return out;
  }

  // Deterministic polarity lexicon for friction & drift detection
  const POSITIVE_POLARITY_RE = /\b(?:improv|increas|enhanc|lift|boost|strengthen|restor|mitigat|prevent|eliminat|slash|cut|reduc(?:ed|es|ing)\s+(?:bias|error|erroneous|overreliance|over-reliance|aversion|risk|hazard)|accurat|calibrat|benefi|effectiv|protect|foster|promot|support|confirm|validat|succeed|higher\s+accuracy|rais(?:ed|es|ing)\s+accurate)/i;
  const NEGATIVE_POLARITY_RE = /\b(?:degrad|harm|fail|erod|collaps|exacerbat|amplif|inflat|induc(?:ed|es|ing)\s+(?:bias|overreliance|over-reliance|deference|error)|erroneous|wrong|mislead|bias|overreliance|over-reliance|aversion|hazard|trap|blind\s+deference|rubber-?stamp|worsen|undermin|threaten|contradict|flaw|vulnerab|uncalibrat|more\s+frequently\s+.*erroneous)/i;

  function scoreAtomPolarity(text) {
    const s = String(text || "");
    const posMatches = s.match(new RegExp(POSITIVE_POLARITY_RE.source, "gi")) || [];
    const negMatches = s.match(new RegExp(NEGATIVE_POLARITY_RE.source, "gi")) || [];
    // Account for "reduced automation bias" -> positive intervention, not negative outcome
    const netPos = posMatches.length;
    const netNeg = negMatches.length;
    if (netPos === 0 && netNeg === 0) return 0;
    const raw = (netPos - netNeg) / (netPos + netNeg + 0.5);
    return Math.round(Math.max(-1, Math.min(1, raw)) * 100) / 100;
  }

  function cosineSparse(mapA, mapB) {
    if (!mapA || !mapB || !mapA.size || !mapB.size) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (const [k, v] of mapA.entries()) {
      normA += v * v;
      const vb = mapB.get(k);
      if (vb) dot += v * vb;
    }
    for (const v of mapB.values()) normB += v * v;
    if (normA <= 0 || normB <= 0) return 0;
    return dot / Math.sqrt(normA * normB);
  }

  function normalizeSparse(map) {
    let sumSq = 0;
    for (const v of map.values()) sumSq += v * v;
    const norm = Math.sqrt(sumSq);
    const out = new Map();
    if (norm <= 0) return out;
    for (const [k, v] of map.entries()) out.set(k, v / norm);
    return out;
  }

  function extractEpistemicConcepts(corpus, opts = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const allAtoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const excludeSlot8 = opts.excludeArchivalSlot8FromClaims !== false;
    const N = Math.max(1, sources.length);
    const conceptAliases = opts.conceptAliases && typeof opts.conceptAliases === "object" ? opts.conceptAliases : {};

    // Filter atoms for empirical/conceptual indexing
    const atoms = allAtoms.filter((a) => {
      if (!a || !a.verbatimQuote) return false;
      if (excludeSlot8 && String(a.slotNum) === "8") return false;
      return true;
    });

    // Extract Jangle parenthetical equivalences from Slot 5 atoms first
    const autoAliases = new Map();
    for (const [k, v] of Object.entries(conceptAliases)) {
      const ck = lemmatizeToken(k);
      const cv = lemmatizeToken(v);
      if (ck && cv && ck !== cv) autoAliases.set(ck, cv);
    }
    for (const a of atoms) {
      if (String(a.slotNum) !== "5" && String(a.secondarySlotNum) !== "5") continue;
      const re = /\b([A-Za-z][a-zA-Z-]{3,}(?:\s+[A-Za-z][a-zA-Z-]{2,})?)\s*\((?:also\s+(?:termed|called|known\s+as)|or|i\.e\.,?)\s+([A-Za-z][a-zA-Z-]{3,}(?:\s+[A-Za-z][a-zA-Z-]{2,})?)\)/gi;
      let m;
      while ((m = re.exec(a.verbatimQuote)) !== null) {
        const c1 = m[1].trim().toLowerCase().split(/\s+/).map(lemmatizeToken).join(" ");
        const c2 = m[2].trim().toLowerCase().split(/\s+/).map(lemmatizeToken).join(" ");
        if (c1 && c2 && c1 !== c2) {
          const [canon, alias] = c1.localeCompare(c2) <= 0 ? [c1, c2] : [c2, c1];
          autoAliases.set(alias, canon);
        }
      }
    }

    const resolveAlias = (id) => autoAliases.get(id) || id;

    // Step 1: Collect candidate 1..3-gram stats
    const unigramAtomCount = new Map();
    const ngramAtomCount = new Map();
    const ngramSourceSet = new Map();
    const surfaceVotes = new Map(); // conceptId -> Map<surface, count>
    const atomRawNgrams = new Map(); // atomId -> Array<{id, surface, words}>
    let totalUnigrams = 0;

    const voteSurface = (id, surf) => {
      if (!surfaceVotes.has(id)) surfaceVotes.set(id, new Map());
      const vm = surfaceVotes.get(id);
      vm.set(surf, (vm.get(surf) || 0) + 1);
    };

    for (const a of atoms) {
      a.polarity = scoreAtomPolarity(a.verbatimQuote);
      const clauses = tokenizeClauses(a.verbatimQuote);
      const extracted = [];
      const seenInAtom = new Set();

      for (const seq of clauses) {
        for (let i = 0; i < seq.length; i++) {
          const t1 = seq[i];
          if (!t1) continue;
          const u1 = resolveAlias(t1.canonical);
          totalUnigrams++;
          unigramAtomCount.set(u1, (unigramAtomCount.get(u1) || 0) + 1);
          extracted.push({ id: u1, surface: t1.surface, words: 1 });
          voteSurface(u1, t1.surface);

          if (!seenInAtom.has(u1)) {
            seenInAtom.add(u1);
            ngramAtomCount.set(u1, (ngramAtomCount.get(u1) || 0) + 1);
          }
          if (!ngramSourceSet.has(u1)) ngramSourceSet.set(u1, new Set());
          ngramSourceSet.get(u1).add(a.sourceId);

          // Bigram
          if (i + 1 < seq.length && seq[i + 1]) {
            const t2 = seq[i + 1];
            const bId = resolveAlias(`${t1.canonical} ${t2.canonical}`);
            const bSurf = `${t1.surface} ${t2.surface}`;
            extracted.push({ id: bId, surface: bSurf, words: 2, parts: [u1, resolveAlias(t2.canonical)] });
            voteSurface(bId, bSurf);
            if (!seenInAtom.has(bId)) {
              seenInAtom.add(bId);
              ngramAtomCount.set(bId, (ngramAtomCount.get(bId) || 0) + 1);
            }
            if (!ngramSourceSet.has(bId)) ngramSourceSet.set(bId, new Set());
            ngramSourceSet.get(bId).add(a.sourceId);

            // Trigram
            if (i + 2 < seq.length && seq[i + 2]) {
              const t3 = seq[i + 2];
              const triId = resolveAlias(`${t1.canonical} ${t2.canonical} ${t3.canonical}`);
              const triSurf = `${t1.surface} ${t2.surface} ${t3.surface}`;
              extracted.push({ id: triId, surface: triSurf, words: 3, parts: [u1, resolveAlias(t2.canonical), resolveAlias(t3.canonical)] });
              voteSurface(triId, triSurf);
              if (!seenInAtom.has(triId)) {
                seenInAtom.add(triId);
                ngramAtomCount.set(triId, (ngramAtomCount.get(triId) || 0) + 1);
              }
              if (!ngramSourceSet.has(triId)) ngramSourceSet.set(triId, new Set());
              ngramSourceSet.get(triId).add(a.sourceId);
            }
          }
        }
      }
      atomRawNgrams.set(a.atomId, extracted);
    }

    // Step 2: Filter 1..3-grams (Spec §2.1: df, PMI >= 3.0, subsumption >= 85%, ubiquity ceiling > 80%)
    const totalTokens = Math.max(1, totalUnigrams);
    const retained = new Set();
    const phraseCountByUnigram = new Map(); // unigram -> Map<phraseId, count>

    for (const [id, atomFreq] of ngramAtomCount.entries()) {
      const df = ngramSourceSet.get(id) ? ngramSourceSet.get(id).size : 0;
      const parts = id.split(" ");
      if (N >= 6 && df / N > 0.80) continue;

      if (parts.length === 1) {
        if (df >= 2 || (N <= 3 && atomFreq >= 2) || atomFreq >= 3) {
          retained.add(id);
        }
      } else {
        let keep = atomFreq >= 2;
        if (!keep && parts.length === 2) {
          const f1 = unigramAtomCount.get(parts[0]) || 0;
          const f2 = unigramAtomCount.get(parts[1]) || 0;
          // Standard Church-Hanks PMI guard: avoid hapax legomena (f1=1, f2=1) inflating PMI to log2(T)
          if (f1 >= 2 && f2 >= 2) {
            const p12 = atomFreq / totalTokens;
            const p1 = f1 / totalTokens;
            const p2 = f2 / totalTokens;
            const pmi = Math.log2(Math.max(1e-9, p12 / (p1 * p2)));
            if (pmi >= 3.0) keep = true;
          }
        }
        if (keep) {
          retained.add(id);
          for (const u of parts) {
            if (!phraseCountByUnigram.has(u)) phraseCountByUnigram.set(u, new Map());
            phraseCountByUnigram.get(u).set(id, atomFreq);
          }
        }
      }
    }

    // Unigram subsumption (>= 85% occurrences inside a single retained multi-word phrase)
    for (const id of [...retained]) {
      if (id.includes(" ")) continue;
      const uFreq = ngramAtomCount.get(id) || 0;
      const parents = phraseCountByUnigram.get(id);
      if (parents && uFreq > 0) {
        for (const pFreq of parents.values()) {
          if (pFreq / uFreq >= 0.85) {
            retained.delete(id);
            break;
          }
        }
      }
    }

    // Ensure small corpora always keep meaningful unigrams if filtering was aggressive
    if (retained.size < 8) {
      for (const [id, atomFreq] of ngramAtomCount.entries()) {
        if (atomFreq >= 1 && id.length >= 3) retained.add(id);
      }
    }

    // Step 3: Epistemically Weighted Okapi BM25
    const sourceWeightedTf = new Map(); // sourceId -> Map<conceptId, tf>
    const sourceSlotTf = new Map(); // sourceId -> Map<slotNum, Map<conceptId, tf>>
    const sourceDocLen = new Map();
    const conceptDf = new Map();
    const conceptAtomIds = new Map();
    const atomConceptCounts = new Map();

    for (const s of sources) {
      sourceWeightedTf.set(s.sourceId, new Map());
      sourceSlotTf.set(s.sourceId, new Map());
      sourceDocLen.set(s.sourceId, 0);
    }

    for (const a of atoms) {
      const wSlot = SLOT_BM25_WEIGHTS[String(a.slotNum)] || 1.0;
      const wEmph = a.emphasis === "anchor" ? 1.2 : 1.0;
      const wHuman = !a.isAiFirstPass ? 1.15 : 1.0;
      const wAtom = wSlot * wEmph * wHuman;

      const sMap = sourceWeightedTf.get(a.sourceId);
      const slotMaps = sourceSlotTf.get(a.sourceId);
      if (!sMap || !slotMaps) continue;

      const extracted = atomRawNgrams.get(a.atomId) || [];
      const localCounts = new Map();
      for (const g of extracted) {
        if (!retained.has(g.id)) continue;
        localCounts.set(g.id, (localCounts.get(g.id) || 0) + 1);
      }
      atomConceptCounts.set(a.atomId, localCounts);
      a.concepts = [...localCounts.keys()].sort().slice(0, 12);

      const slotsForAtom = [String(a.slotNum)];
      if (a.secondarySlotNum && a.secondarySlotNum !== a.slotNum) slotsForAtom.push(String(a.secondarySlotNum));

      for (const [cid, cnt] of localCounts.entries()) {
        const weighted = cnt * wAtom;
        sMap.set(cid, (sMap.get(cid) || 0) + weighted);
        sourceDocLen.set(a.sourceId, (sourceDocLen.get(a.sourceId) || 0) + weighted);

        for (const sn of slotsForAtom) {
          if (!slotMaps.has(sn)) slotMaps.set(sn, new Map());
          const sm = slotMaps.get(sn);
          sm.set(cid, (sm.get(cid) || 0) + weighted);
        }

        if (!conceptAtomIds.has(cid)) conceptAtomIds.set(cid, []);
        conceptAtomIds.get(cid).push(a.atomId);
      }
    }

    for (const s of sources) {
      const sMap = sourceWeightedTf.get(s.sourceId);
      for (const cid of sMap.keys()) {
        conceptDf.set(cid, (conceptDf.get(cid) || 0) + 1);
      }
    }

    let sumLen = 0;
    for (const l of sourceDocLen.values()) sumLen += l;
    const avgLen = Math.max(1, sumLen / N);
    const k1 = 1.5;
    const b = 0.75;

    const conceptIdf = new Map();
    const conceptMeta = new Map();
    for (const [cid, df] of conceptDf.entries()) {
      const words = cid.split(" ").length;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5)) * (1 + 0.25 * (words - 1));
      conceptIdf.set(cid, idf);
      // Vote winning display label deterministically
      const votes = surfaceVotes.get(cid) || new Map();
      let bestSurf = cid;
      let bestCnt = -1;
      for (const [surf, cnt] of [...votes.entries()].sort((x, y) => x[0].localeCompare(y[0]))) {
        if (cnt > bestCnt) {
          bestCnt = cnt;
          bestSurf = surf;
        }
      }
      conceptMeta.set(cid, {
        conceptId: cid,
        displayLabel: bestSurf,
        words,
        df,
        idf,
        totalBm25: 0,
        atomIds: [...new Set(conceptAtomIds.get(cid) || [])].sort(),
      });
    }

    const sourceRawBm25 = new Map();
    const sourceVectors = new Map();
    const sourceSlotVectors = new Map();
    const atomVectors = new Map();

    for (const s of sources) {
      const sMap = sourceWeightedTf.get(s.sourceId);
      const docL = sourceDocLen.get(s.sourceId) || 0;
      const rawMap = new Map();
      for (const [cid, tf] of sMap.entries()) {
        const idf = conceptIdf.get(cid) || 0;
        const score = idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docL / avgLen))));
        if (score > 0) {
          rawMap.set(cid, score);
          const cm = conceptMeta.get(cid);
          if (cm) cm.totalBm25 += score;
        }
      }
      // Retain top K=40 concepts per source, ensuring shared cross-source concepts (df >= 2) are never starved out
      const sortedEntries = [...rawMap.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
      const topEntries = sortedEntries.slice(0, 40);
      const topSetLocal = new Set(topEntries.map((e) => e[0]));
      for (const e of sortedEntries.slice(40)) {
        const cm = conceptMeta.get(e[0]);
        if (cm && cm.df >= 2 && !topSetLocal.has(e[0])) {
          topEntries.push(e);
          topSetLocal.add(e[0]);
        }
      }
      const topMap = new Map(topEntries);
      sourceRawBm25.set(s.sourceId, topMap);
      sourceVectors.set(s.sourceId, normalizeSparse(new Map(sortedEntries.slice(0, 40))));

      // Per-slot normalized vectors
      const perSlotOut = new Map();
      const slotMaps = sourceSlotTf.get(s.sourceId);
      for (const [sn, sm] of slotMaps.entries()) {
        const smBm25 = new Map();
        for (const [cid, tf] of sm.entries()) {
          const idf = conceptIdf.get(cid) || 0;
          const sc = idf * ((tf * (k1 + 1)) / (tf + k1));
          if (sc > 0) smBm25.set(cid, sc);
        }
        perSlotOut.set(sn, normalizeSparse(smBm25));
      }
      sourceSlotVectors.set(s.sourceId, perSlotOut);
    }

    // Per-atom normalized vectors
    for (const a of atoms) {
      const lc = atomConceptCounts.get(a.atomId) || new Map();
      const vMap = new Map();
      for (const [cid, cnt] of lc.entries()) {
        const idf = conceptIdf.get(cid) || 0.5;
        vMap.set(cid, cnt * idf);
      }
      atomVectors.set(a.atomId, normalizeSparse(vMap));
    }

    return {
      concepts: conceptMeta,
      conceptIdf,
      sourceWeightedTf,
      sourceRawBm25,
      sourceVectors,
      sourceSlotVectors,
      atomVectors,
      aliases: Object.fromEntries([...autoAliases.entries()].sort((a, b) => a[0].localeCompare(b[0]))),
    };
  }

  // ── Guard 3: Cross-Discipline Jingle-Jangle Semantics Guard ───────────────

  function buildAtomTokenIndex(atoms) {
    const atomTokens = new Array(atoms.length);
    const postings = new Map(); // lemma -> number[] (atom indices)
    for (let idx = 0; idx < atoms.length; idx++) {
      const a = atoms[idx];
      const toks = (String(a.verbatimQuote || "").toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) || [])
        .map(lemmatizeToken);
      atomTokens[idx] = toks;
      const seenInAtom = new Set();
      for (let t = 0; t < toks.length; t++) {
        const w = toks[t];
        if (!w || seenInAtom.has(w)) continue;
        seenInAtom.add(w);
        let arr = postings.get(w);
        if (!arr) {
          arr = [];
          postings.set(w, arr);
        }
        arr.push(idx);
      }
    }
    return { atomTokens, postings };
  }

  function buildContextVectorForTermIndexed(termId, sourceIdSet, atoms, tokenIndex) {
    const vec = new Map();
    const targetWords = String(termId || "").split(" ").filter(Boolean);
    if (!targetWords.length) return vec;
    const candidateIdxs = tokenIndex.postings.get(targetWords[0]);
    if (!candidateIdxs || !candidateIdxs.length) return vec;

    for (let ci = 0; ci < candidateIdxs.length; ci++) {
      const idx = candidateIdxs[ci];
      const a = atoms[idx];
      if (sourceIdSet && !sourceIdSet.has(a.sourceId)) continue;
      const toks = tokenIndex.atomTokens[idx];
      for (let i = 0; i < toks.length; i++) {
        if (toks[i] !== targetWords[0]) continue;
        let match = true;
        for (let k = 1; k < targetWords.length; k++) {
          if (toks[i + k] !== targetWords[k]) {
            match = false;
            break;
          }
        }
        if (!match) continue;
        const lo = Math.max(0, i - 12);
        const hi = Math.min(toks.length - 1, i + targetWords.length - 1 + 12);
        for (let j = lo; j <= hi; j++) {
          if (j >= i && j < i + targetWords.length) continue;
          const w = toks[j];
          if (!w || w.length < 3 || ACADEMIC_STOPWORDS.has(w)) continue;
          vec.set(w, (vec.get(w) || 0) + 1);
        }
      }
    }
    return normalizeSparse(vec);
  }

  function guardJingleJangleSemantics(corpus, conceptData, communities = null) {
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const jingleWarnings = new Map(); // `${termId}|${cA}|${cB}` -> { cosine, penalty }
    const jangleAliases = Object.assign({}, (conceptData && conceptData.aliases) || {});
    const tokenIndex = buildAtomTokenIndex(atoms);

    // Pre-index Slot 5 definition atoms per conceptId for O(1) lookup
    const slot5AtomsByConcept = new Map();
    const slot5TokCache = new Map();
    for (let idx = 0; idx < atoms.length; idx++) {
      const a = atoms[idx];
      if (String(a.slotNum) !== "5" || !Array.isArray(a.concepts)) continue;
      for (const cid of a.concepts) {
        let arr = slot5AtomsByConcept.get(cid);
        if (!arr) {
          arr = [];
          slot5AtomsByConcept.set(cid, arr);
        }
        arr.push(idx);
      }
    }
    const getSlot5Toks = (idx) => {
      let s = slot5TokCache.get(idx);
      if (!s) {
        s = quickTokenSet(atoms[idx].verbatimQuote);
        slot5TokCache.set(idx, s);
      }
      return s;
    };

    // 1. Jangle second-order distributional context similarity across top concepts
    const topConcepts = [...((conceptData && conceptData.concepts) || new Map()).values()]
      .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
      .slice(0, 60);
    const globalCtx = new Map();
    for (const c of topConcepts) {
      globalCtx.set(c.conceptId, buildContextVectorForTermIndexed(c.conceptId, null, atoms, tokenIndex));
    }
    for (let i = 0; i < topConcepts.length; i++) {
      for (let j = i + 1; j < topConcepts.length; j++) {
        const c1 = topConcepts[i].conceptId;
        const c2 = topConcepts[j].conceptId;
        if (c1.includes(c2) || c2.includes(c1)) continue;
        const cos = cosineSparse(globalCtx.get(c1), globalCtx.get(c2));
        if (cos >= 0.62) {
          const [canon, alias] = c1.localeCompare(c2) <= 0 ? [c1, c2] : [c2, c1];
          if (!jangleAliases[alias]) jangleAliases[alias] = canon;
        }
      }
    }

    // 2. Jingle polysemy detector across cluster pairs (pre-computed once per (cluster, unigram))
    const scoreJingleVectors = (termId, ctxA, ctxB, setA, setB) => {
      if (ctxA.size < 2 || ctxB.size < 2) {
        return { isPolysemous: false, contextCosine: 0, gamma: 1.0 };
      }
      const ctxCos = cosineSparse(ctxA, ctxB);
      let defOverlap = 0;
      if (ctxCos < 0.12) {
        const s5Idxs = slot5AtomsByConcept.get(termId) || [];
        if (s5Idxs.length) {
          const slot5A = new Set();
          const slot5B = new Set();
          for (const idx of s5Idxs) {
            const sid = atoms[idx].sourceId;
            const inA = setA.has(sid);
            const inB = setB.has(sid);
            if (!inA && !inB) continue;
            const toks = getSlot5Toks(idx);
            if (inA) for (const t of toks) if (t !== termId) slot5A.add(t);
            if (inB) for (const t of toks) if (t !== termId) slot5B.add(t);
          }
          for (const t of slot5A) if (slot5B.has(t)) { defOverlap++; break; }
        }
      }
      const isPolysemous = ctxCos < 0.12 && defOverlap === 0;
      return {
        isPolysemous,
        contextCosine: Math.round(ctxCos * 1000) / 1000,
        gamma: isPolysemous ? 0.45 : 1.0,
      };
    };

    const evaluateJingleForPair = (termId, setA, setB) => {
      const isMultiWord = String(termId || "").trim().includes(" ");
      if (isMultiWord) {
        return { isPolysemous: false, contextCosine: 1.0, gamma: 1.0 };
      }
      const ctxA = buildContextVectorForTermIndexed(termId, setA, atoms, tokenIndex);
      const ctxB = buildContextVectorForTermIndexed(termId, setB, atoms, tokenIndex);
      return scoreJingleVectors(termId, ctxA, ctxB, setA, setB);
    };

    if (Array.isArray(communities) && communities.length >= 2) {
      const unigramTop = topConcepts.filter((c) => !String(c.conceptId || "").trim().includes(" "));
      const commSets = communities.map((c) => new Set(c.memberSourceIds));
      // Precompute context vectors ONCE per (clusterIdx, unigram) instead of O(K^2 * C * A)
      const clusterCtxCache = communities.map(() => new Map());
      for (let i = 0; i < communities.length; i++) {
        const setI = commSets[i];
        const mapI = clusterCtxCache[i];
        for (const c of unigramTop) {
          const v = buildContextVectorForTermIndexed(c.conceptId, setI, atoms, tokenIndex);
          if (v.size >= 2) mapI.set(c.conceptId, v);
        }
      }
      for (let i = 0; i < communities.length; i++) {
        const mapI = clusterCtxCache[i];
        if (!mapI.size) continue;
        for (let j = i + 1; j < communities.length; j++) {
          const mapJ = clusterCtxCache[j];
          if (!mapJ.size) continue;
          const cA = communities[i];
          const cB = communities[j];
          for (const [termId, ctxA] of mapI.entries()) {
            const ctxB = mapJ.get(termId);
            if (!ctxB) continue;
            const res = scoreJingleVectors(termId, ctxA, ctxB, commSets[i], commSets[j]);
            if (res.isPolysemous) {
              jingleWarnings.set(`${termId}|${cA.clusterId}|${cB.clusterId}`, res);
              jingleWarnings.set(`${termId}|${cB.clusterId}|${cA.clusterId}`, res);
            }
          }
        }
      }
    }

    return {
      jingleWarnings,
      jangleAliases,
      evaluateJingleForPair,
    };
  }

  // ── Coupled Graphs G_P & G_C ──────────────────────────────────────────────

  function doesSourceCiteTarget(u, v) {
    if (!u || !v || u.sourceId === v.sourceId) return false;
    const refs = u.citedReferences || {};
    if (v.doi && Array.isArray(refs.dois) && refs.dois.includes(v.doi)) return true;
    if (v.citekey && Array.isArray(refs.citekeys) && refs.citekeys.some((c) => c.toLowerCase() === v.citekey.toLowerCase())) {
      return true;
    }
    if (v.zotero && v.zotero.parentKey && Array.isArray(refs.zoteroKeys) && refs.zoteroKeys.includes(v.zotero.parentKey.toUpperCase())) {
      return true;
    }
    if (v.authorSurnamesNorm && v.authorSurnamesNorm.length && v.year && Array.isArray(refs.authorYearKeys)) {
      const ay = `${v.authorSurnamesNorm[0]}:${v.year}`;
      if (refs.authorYearKeys.includes(ay)) return true;
    }
    return false;
  }

  function bibliographicCoupling(u, v) {
    const buildSet = (s) => {
      const refs = (s && s.citedReferences) || {};
      return new Set([
        ...(refs.dois || []).map((x) => `d:${x}`),
        ...(refs.citekeys || []).map((x) => `c:${x.toLowerCase()}`),
        ...(refs.zoteroKeys || []).map((x) => `z:${x}`),
        ...(refs.authorYearKeys || []).map((x) => `a:${x}`),
      ]);
    };
    const rU = buildSet(u);
    const rV = buildSet(v);
    if (!rU.size || !rV.size) return 0;
    let inter = 0;
    for (const x of rU) if (rV.has(x)) inter++;
    return inter / Math.sqrt(rU.size * rV.size);
  }

  function buildCorpusGraphs(corpus, conceptData, opts = {}) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : [])
      .slice()
      .sort((a, b) => a.sourceId.localeCompare(b.sourceId));
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const tauP = opts.paperEdgeThreshold != null ? Number(opts.paperEdgeThreshold) : 0.12;

    // Paper Graph G_P
    const paperNodes = sources.map((s) => s.sourceId);
    const paperEdges = [];
    const citationPairs = new Set();
    const adjCount = new Map(paperNodes.map((id) => [id, 0]));
    const bestBackupEdge = new Map();

    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        const u = sources[i];
        const v = sources[j];
        const uCitesV = doesSourceCiteTarget(u, v);
        const vCitesU = doesSourceCiteTarget(v, u);
        const directCite = uCitesV || vCitesU ? 1 : 0;
        if (directCite) {
          citationPairs.add(`${u.sourceId}|${v.sourceId}`);
          citationPairs.add(`${v.sourceId}|${u.sourceId}`);
        }
        const lexCos = cosineSparse(conceptData.sourceVectors.get(u.sourceId), conceptData.sourceVectors.get(v.sourceId));
        const bib = bibliographicCoupling(u, v);
        const weight = Math.round((0.70 * lexCos + 0.20 * directCite + 0.10 * bib) * 10000) / 10000;

        const edgeObj = {
          u: u.sourceId,
          v: v.sourceId,
          weight,
          lexCos: Math.round(lexCos * 10000) / 10000,
          directCite: Boolean(directCite),
          uCitesV,
          vCitesU,
          bibCoupling: Math.round(bib * 10000) / 10000,
        };

        if (weight >= tauP) {
          paperEdges.push(edgeObj);
          adjCount.set(u.sourceId, adjCount.get(u.sourceId) + 1);
          adjCount.set(v.sourceId, adjCount.get(v.sourceId) + 1);
        } else if (sources.length <= 10 && weight >= 0.05) {
          for (const id of [u.sourceId, v.sourceId]) {
            const prev = bestBackupEdge.get(id);
            if (!prev || weight > prev.weight) bestBackupEdge.set(id, edgeObj);
          }
        }
      }
    }

    // Small-corpus degree-0 rescue
    if (sources.length <= 10) {
      const addedKeys = new Set(paperEdges.map((e) => `${e.u}|${e.v}`));
      for (const id of paperNodes) {
        if ((adjCount.get(id) || 0) === 0 && bestBackupEdge.has(id)) {
          const e = bestBackupEdge.get(id);
          const k = `${e.u}|${e.v}`;
          if (!addedKeys.has(k)) {
            addedKeys.add(k);
            paperEdges.push(e);
          }
        }
      }
    }

    paperEdges.sort((a, b) => a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    // Concept Co-Occurrence Graph G_C (top M <= 250 concepts)
    const topConcepts = [...conceptData.concepts.values()]
      .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
      .slice(0, 250);
    const topSet = new Set(topConcepts.map((c) => c.conceptId));
    const conceptNodes = topConcepts.map((c) => c.conceptId).sort();

    const pairW = new Map();
    const addPairW = (a, b, delta) => {
      if (a === b || delta <= 0) return;
      const [x, y] = a.localeCompare(b) < 0 ? [a, b] : [b, a];
      const k = `${x}\t${y}`;
      pairW.set(k, (pairW.get(k) || 0) + delta);
    };

    // Same-atom co-occurrence
    for (const a of atoms) {
      const cs = (a.concepts || []).filter((c) => topSet.has(c));
      for (let i = 0; i < cs.length; i++) {
        for (let j = i + 1; j < cs.length; j++) {
          const idfMin = Math.min(conceptData.conceptIdf.get(cs[i]) || 0.5, conceptData.conceptIdf.get(cs[j]) || 0.5);
          addPairW(cs[i], cs[j], idfMin);
        }
      }
    }

    // Same-source BM25 co-occurrence
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId);
      if (!bm) continue;
      const entries = [...bm.entries()].filter(([cid]) => topSet.has(cid));
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          addPairW(entries[i][0], entries[j][0], 0.35 * Math.sqrt(entries[i][1] * entries[j][1]));
        }
      }
    }

    const posPairs = [...pairW.entries()]
      .map(([k, w]) => {
        const [u, v] = k.split("\t");
        return { u, v, weight: Math.round(w * 10000) / 10000 };
      })
      .sort((a, b) => a.weight - b.weight || a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    const p60 = posPairs.length ? posPairs[Math.floor(posPairs.length * 0.6)].weight : 0;
    const filtered = posPairs.filter((e) => e.weight >= p60);

    // Cap at top 15 neighbors per concept
    const degMap = new Map();
    const conceptEdges = [];
    for (const e of filtered.slice().sort((a, b) => b.weight - a.weight || a.u.localeCompare(b.u) || a.v.localeCompare(b.v))) {
      const du = degMap.get(e.u) || 0;
      const dv = degMap.get(e.v) || 0;
      if (du >= 15 || dv >= 15) continue;
      degMap.set(e.u, du + 1);
      degMap.set(e.v, dv + 1);
      conceptEdges.push(e);
    }
    conceptEdges.sort((a, b) => a.u.localeCompare(b.u) || a.v.localeCompare(b.v));

    return {
      paperGraph: { nodes: paperNodes, edges: paperEdges },
      conceptGraph: { nodes: conceptNodes, edges: conceptEdges },
      citationPairs,
    };
  }

  // ── 100% Deterministic Louvain Community Detection + Traag BFS Split ──────

  function detectCommunitiesLouvain(graph, { resolution = 1.0, sources = [], conceptData = null } = {}) {
    const nodes = (Array.isArray(graph && graph.nodes) ? graph.nodes : []).slice().sort();
    const edges = Array.isArray(graph && graph.edges) ? graph.edges : [];
    const gamma = Math.max(0.2, Math.min(3.0, Number(resolution) || 1.0));
    const n = nodes.length;
    if (n === 0) return { communities: [], nodeToCluster: {}, modularity: 0 };

    const origAdj = new Map(nodes.map((id) => [id, new Map()]));
    for (const e of edges) {
      if (!origAdj.has(e.u) || !origAdj.has(e.v) || e.weight <= 0) continue;
      origAdj.get(e.u).set(e.v, (origAdj.get(e.u).get(e.v) || 0) + e.weight);
      origAdj.get(e.v).set(e.u, (origAdj.get(e.v).get(e.u) || 0) + e.weight);
    }

    // Active super-node representation
    let curNodes = nodes.map((id) => ({ id, members: [id] }));
    let curAdj = new Map(nodes.map((id) => [id, new Map(origAdj.get(id))]));
    let curSelf = new Map(nodes.map((id) => [id, 0]));

    const computeModularity = (cNodes, cAdj, cSelf, commOf) => {
      let twoM = 0;
      for (const u of cNodes) {
        twoM += (cSelf.get(u.id) || 0) * 2;
        for (const w of (cAdj.get(u.id) || new Map()).values()) twoM += w;
      }
      if (twoM <= 0) return 0;
      const totByC = new Map();
      const inByC = new Map();
      for (const u of cNodes) {
        const cu = commOf.get(u.id);
        let deg = (cSelf.get(u.id) || 0) * 2;
        inByC.set(cu, (inByC.get(cu) || 0) + (cSelf.get(u.id) || 0) * 2);
        for (const [vid, w] of (cAdj.get(u.id) || new Map()).entries()) {
          deg += w;
          if (commOf.get(vid) === cu) inByC.set(cu, (inByC.get(cu) || 0) + w);
        }
        totByC.set(cu, (totByC.get(cu) || 0) + deg);
      }
      let Q = 0;
      for (const [c, tot] of totByC.entries()) {
        const inn = inByC.get(c) || 0;
        Q += inn / twoM - gamma * Math.pow(tot / twoM, 2);
      }
      return Q;
    };

    let prevQ = -Infinity;

    for (let level = 0; level < 10; level++) {
      let twoM = 0;
      const deg = new Map();
      for (const u of curNodes) {
        let d = (curSelf.get(u.id) || 0) * 2;
        for (const w of (curAdj.get(u.id) || new Map()).values()) d += w;
        deg.set(u.id, d);
        twoM += d;
      }
      if (twoM <= 0) break;

      const commOf = new Map(curNodes.map((u) => [u.id, u.id]));
      const totByC = new Map(curNodes.map((u) => [u.id, deg.get(u.id)]));
      const membersByC = new Map(curNodes.map((u) => [u.id, new Set([u.id])]));
      const minMemberOfC = (cId) => {
        const ms = membersByC.get(cId);
        if (!ms || !ms.size) return cId;
        let best = null;
        for (const id of ms) if (best === null || id < best) best = id;
        return best;
      };

      // Deterministic vertex order: (weightedDegree desc, id asc)
      const orderedIds = curNodes
        .map((u) => u.id)
        .sort((a, b) => (deg.get(b) - deg.get(a)) || a.localeCompare(b));

      let anyMoved = false;
      for (let sweep = 0; sweep < 25; sweep++) {
        let maxGain = 0;
        let movedThisSweep = false;

        for (const uid of orderedIds) {
          const curC = commOf.get(uid);
          const ki = deg.get(uid) || 0;
          if (ki <= 0) continue;

          // Remove uid from curC
          totByC.set(curC, (totByC.get(curC) || 0) - ki);
          membersByC.get(curC).delete(uid);

          // Sum weights to neighboring communities
          const neighW = new Map();
          neighW.set(curC, 0);
          for (const [vid, w] of (curAdj.get(uid) || new Map()).entries()) {
            const vc = commOf.get(vid);
            neighW.set(vc, (neighW.get(vc) || 0) + w);
          }

          const curIn = neighW.get(curC) || 0;
          const curTot = totByC.get(curC) || 0;
          const baseScore = curIn / (twoM / 2) - gamma * ((curTot * ki) / (twoM * twoM / 2));

          let bestC = curC;
          let bestDelta = 0;
          let bestMinMem = minMemberOfC(curC);

          for (const [candC, kIn] of [...neighW.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
            if (candC === curC) continue;
            const cTot = totByC.get(candC) || 0;
            const candScore = kIn / (twoM / 2) - gamma * ((cTot * ki) / (twoM * twoM / 2));
            const delta = candScore - baseScore;
            if (delta > bestDelta + 1e-12) {
              bestDelta = delta;
              bestC = candC;
              bestMinMem = minMemberOfC(candC);
            } else if (Math.abs(delta - bestDelta) <= 1e-12 && delta > 1e-12) {
              const candMin = minMemberOfC(candC);
              if (candMin < bestMinMem) {
                bestC = candC;
                bestMinMem = candMin;
              }
            }
          }

          commOf.set(uid, bestC);
          totByC.set(bestC, (totByC.get(bestC) || 0) + ki);
          if (!membersByC.has(bestC)) membersByC.set(bestC, new Set());
          membersByC.get(bestC).add(uid);

          if (bestC !== curC && bestDelta > 1e-12) {
            movedThisSweep = true;
            anyMoved = true;
            if (bestDelta > maxGain) maxGain = bestDelta;
          }
        }
        if (!movedThisSweep || maxGain < 1e-6) break;
      }

      const newQ = computeModularity(curNodes, curAdj, curSelf, commOf);
      if (!anyMoved || newQ - prevQ <= 1e-6) break;
      prevQ = newQ;

      // Phase 2: Aggregate super-nodes
      const nextGroups = new Map();
      for (const u of curNodes) {
        const c = commOf.get(u.id);
        if (!nextGroups.has(c)) nextGroups.set(c, []);
        nextGroups.get(c).push(u);
      }
      if (nextGroups.size === curNodes.length) break;

      const nextNodes = [];
      const superIdOfOld = new Map();
      for (const grp of nextGroups.values()) {
        const allMem = grp.flatMap((g) => g.members).sort();
        const sid = allMem[0];
        nextNodes.push({ id: sid, members: allMem });
        for (const g of grp) superIdOfOld.set(g.id, sid);
      }
      nextNodes.sort((a, b) => a.id.localeCompare(b.id));

      const nextAdj = new Map(nextNodes.map((u) => [u.id, new Map()]));
      const nextSelf = new Map(nextNodes.map((u) => [u.id, 0]));
      for (const u of curNodes) {
        const su = superIdOfOld.get(u.id);
        nextSelf.set(su, nextSelf.get(su) + (curSelf.get(u.id) || 0));
        for (const [vid, w] of (curAdj.get(u.id) || new Map()).entries()) {
          const sv = superIdOfOld.get(vid);
          if (su === sv) {
            nextSelf.set(su, nextSelf.get(su) + w / 2);
          } else {
            nextAdj.get(su).set(sv, (nextAdj.get(su).get(sv) || 0) + w);
          }
        }
      }
      curNodes = nextNodes;
      curAdj = nextAdj;
      curSelf = nextSelf;
    }

    // Connectedness Post-Pass (Traag Guard): split internally disconnected communities
    const connectedGroups = [];
    for (const sup of curNodes) {
      const memberSet = new Set(sup.members);
      const visited = new Set();
      for (const startId of sup.members.slice().sort()) {
        if (visited.has(startId)) continue;
        const comp = [];
        const q = [startId];
        visited.add(startId);
        while (q.length) {
          const cur = q.shift();
          comp.push(cur);
          const nbrs = [...(origAdj.get(cur) || new Map()).keys()].sort();
          for (const nb of nbrs) {
            if (memberSet.has(nb) && !visited.has(nb)) {
              visited.add(nb);
              q.push(nb);
            }
          }
        }
        comp.sort();
        connectedGroups.push(comp);
      }
    }

    const srcById = new Map((Array.isArray(sources) ? sources : []).map((s) => [s.sourceId, s]));
    const minYearOf = (ids) => {
      const yrs = ids.map((id) => srcById.get(id) && srcById.get(id).year).filter((y) => Number.isFinite(y));
      return yrs.length ? Math.min(...yrs) : 9999;
    };

    connectedGroups.sort((a, b) => {
      if (b.length !== a.length) return b.length - a.length;
      const ya = minYearOf(a);
      const yb = minYearOf(b);
      if (ya !== yb) return ya - yb;
      return a[0].localeCompare(b[0]);
    });

    const nodeToCluster = {};
    const communities = connectedGroups.map((members, idx) => {
      const clusterId = `cluster_${idx + 1}`;
      for (const m of members) nodeToCluster[m] = clusterId;

      // Auto-name cluster from top 3 TF-IDF concepts
      const conceptSums = new Map();
      if (conceptData && conceptData.sourceRawBm25) {
        for (const m of members) {
          const bm = conceptData.sourceRawBm25.get(m);
          if (!bm) continue;
          for (const [cid, sc] of bm.entries()) {
            conceptSums.set(cid, (conceptSums.get(cid) || 0) + sc);
          }
        }
      }
      const rankedConcepts = [...conceptSums.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([cid]) => {
          const cm = conceptData && conceptData.concepts && conceptData.concepts.get(cid);
          return cm ? cm.displayLabel : cid;
        });
      const topConcepts = [];
      for (const term of rankedConcepts) {
        const tl = term.toLowerCase();
        if (topConcepts.some((ex) => ex.toLowerCase().includes(tl) || tl.includes(ex.toLowerCase()))) continue;
        topConcepts.push(term);
        if (topConcepts.length >= 3) break;
      }

      const yrs = members.map((id) => srcById.get(id) && srcById.get(id).year).filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
      const medianYear = yrs.length ? yrs[Math.floor(yrs.length / 2)] : null;
      const label = topConcepts.length
        ? topConcepts.map((t) => t.replace(/\b\w/g, (ch) => ch.toUpperCase())).join(" · ")
        : `Cluster ${idx + 1}`;

      return {
        clusterId,
        label,
        topConcepts,
        memberSourceIds: members,
        size: members.length,
        medianYear,
      };
    });

    const finalCommMap = new Map(Object.entries(nodeToCluster));
    const finalMod = computeModularity(
      nodes.map((id) => ({ id, members: [id] })),
      origAdj,
      new Map(nodes.map((id) => [id, 0])),
      finalCommMap
    );

    return {
      communities,
      nodeToCluster,
      modularity: Math.round(finalMod * 10000) / 10000,
    };
  }

  // ── Exact Weighted Brandes Betweenness Centrality (Pure-JS Min-Heap) ──────

  class BinaryMinHeap {
    constructor() {
      this.arr = [];
    }
    get size() {
      return this.arr.length;
    }
    push(item) {
      this.arr.push(item);
      this._up(this.arr.length - 1);
    }
    pop() {
      if (!this.arr.length) return null;
      const top = this.arr[0];
      const last = this.arr.pop();
      if (this.arr.length) {
        this.arr[0] = last;
        this._down(0);
      }
      return top;
    }
    _cmp(a, b) {
      if (a.dist !== b.dist) return a.dist - b.dist;
      return a.id.localeCompare(b.id);
    }
    _up(i) {
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (this._cmp(this.arr[i], this.arr[p]) < 0) {
          const tmp = this.arr[i];
          this.arr[i] = this.arr[p];
          this.arr[p] = tmp;
          i = p;
        } else break;
      }
    }
    _down(i) {
      const n = this.arr.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && this._cmp(this.arr[l], this.arr[best]) < 0) best = l;
        if (r < n && this._cmp(this.arr[r], this.arr[best]) < 0) best = r;
        if (best !== i) {
          const tmp = this.arr[i];
          this.arr[i] = this.arr[best];
          this.arr[best] = tmp;
          i = best;
        } else break;
      }
    }
  }

  function computeBrandesBetweenness(graph) {
    const nodes = (Array.isArray(graph && graph.nodes) ? graph.nodes : []).slice().sort();
    const edges = Array.isArray(graph && graph.edges) ? graph.edges : [];
    const n = nodes.length;
    const cb = {};
    for (const id of nodes) cb[id] = 0;
    if (n <= 2) return cb;

    const adj = new Map(nodes.map((id) => [id, []]));
    for (const e of edges) {
      if (!adj.has(e.u) || !adj.has(e.v) || e.weight <= 0) continue;
      const len = 1 / Math.max(0.01, e.weight);
      adj.get(e.u).push({ to: e.v, len });
      adj.get(e.v).push({ to: e.u, len });
    }
    for (const list of adj.values()) list.sort((a, b) => a.to.localeCompare(b.to));

    const EPS = 1e-9;

    for (const s of nodes) {
      const stack = [];
      const pred = new Map(nodes.map((id) => [id, []]));
      const sigma = new Map(nodes.map((id) => [id, 0]));
      const dist = new Map(nodes.map((id) => [id, Infinity]));
      sigma.set(s, 1);
      dist.set(s, 0);

      const pq = new BinaryMinHeap();
      pq.push({ id: s, dist: 0 });

      while (pq.size > 0) {
        const cur = pq.pop();
        if (cur.dist > dist.get(cur.id) + EPS) continue;
        stack.push(cur.id);
        for (const { to: w, len } of adj.get(cur.id)) {
          const alt = cur.dist + len;
          const dw = dist.get(w);
          if (alt < dw - EPS) {
            dist.set(w, alt);
            sigma.set(w, sigma.get(cur.id));
            pred.set(w, [cur.id]);
            pq.push({ id: w, dist: alt });
          } else if (Math.abs(alt - dw) <= EPS) {
            sigma.set(w, sigma.get(w) + sigma.get(cur.id));
            if (!pred.get(w).includes(cur.id)) pred.get(w).push(cur.id);
          }
        }
      }

      const delta = new Map(nodes.map((id) => [id, 0]));
      while (stack.length) {
        const w = stack.pop();
        const sw = sigma.get(w);
        if (sw > 0) {
          for (const v of pred.get(w)) {
            delta.set(v, delta.get(v) + (sigma.get(v) / sw) * (1 + delta.get(w)));
          }
        }
        if (w !== s) {
          cb[w] += delta.get(w);
        }
      }
    }

    // Undirected graph normalization: each shortest path counted twice (s->t and t->s), divide by (n-1)*(n-2)
    const norm = (n - 1) * (n - 2);
    for (const id of nodes) {
      cb[id] = Math.round((cb[id] / norm) * 10000) / 10000;
    }
    return cb;
  }

  // ── Structural Hole & Swanson A-B-C Bridge Detector (§2.3) ────────────────

  function detectSwansonBridges(corpus, conceptData, communitiesResult, graphs, conceptBetweenness, jingleGuard) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const communities = (communitiesResult && communitiesResult.communities) || [];
    const citationPairs = (graphs && graphs.citationPairs) || new Set();
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));

    if (communities.length < 2) {
      return { structuralHoles: [], swansonBridges: [] };
    }

    // Normalized concept activation per source:
    // - normActivation (BM25-normalized) for distinctive cluster constructs A and C
    // - pivotActivation (TF-normalized within source) for cross-cluster pivots B so bridging mechanisms present across many papers are not penalized by low IDF
    const normActivation = new Map(); // sourceId -> Map<conceptId, number>
    const pivotActivation = new Map(); // sourceId -> Map<conceptId, number>
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId) || new Map();
      const tfMap = (conceptData.sourceWeightedTf && conceptData.sourceWeightedTf.get(s.sourceId)) || bm;
      let mxBm = 0;
      let mxTf = 0;
      for (const v of bm.values()) if (v > mxBm) mxBm = v;
      for (const v of tfMap.values()) if (v > mxTf) mxTf = v;
      const nm = new Map();
      const pm = new Map();
      for (const [cid, sc] of bm.entries()) {
        nm.set(cid, sc / (mxBm || 1));
        const tfVal = tfMap.get(cid) || 0;
        pm.set(cid, Math.min(1, Math.max(sc / (mxBm || 1), tfVal / (mxTf || 1))));
      }
      normActivation.set(s.sourceId, nm);
      pivotActivation.set(s.sourceId, pm);
    }

    // Cluster activation a(c, C) = max_{u in C} b_hat(c, u)
    const clusterActivation = new Map(); // clusterId -> Map<conceptId, number>
    for (const comm of communities) {
      const cm = new Map();
      for (const sid of comm.memberSourceIds) {
        const nm = normActivation.get(sid) || new Map();
        for (const [cid, val] of nm.entries()) {
          if (val > (cm.get(cid) || 0)) cm.set(cid, val);
        }
      }
      clusterActivation.set(comm.clusterId, cm);
    }

    // Check which concepts exist in each source for strict novelty invariant
    const sourcesWithConcept = new Map();
    for (const s of sources) {
      const bm = conceptData.sourceRawBm25.get(s.sourceId) || new Map();
      for (const cid of bm.keys()) {
        if (!sourcesWithConcept.has(cid)) sourcesWithConcept.set(cid, new Set());
        sourcesWithConcept.get(cid).add(s.sourceId);
      }
    }

    const pairAppearsTogetherInAnySource = (cA, cC) => {
      const sA = sourcesWithConcept.get(cA);
      const sC = sourcesWithConcept.get(cC);
      if (!sA || !sC) return false;
      for (const id of sA) if (sC.has(id)) return true;
      return false;
    };

    // Pre-index grounding atoms by (sourceId, conceptId) and fallback top atom per source
    const atomsBySource = new Map();
    const atomsBySourceConcept = new Map(); // `${sourceId}|${conceptId}` -> atom[]
    const bestFallbackBySource = new Map();
    for (const a of atoms) {
      if (a.attributionClass === "prior-literature-claim") continue;
      const baseRank = (a.emphasis === "anchor" ? 0.5 : 0) + (!a.isAiFirstPass ? 0.2 : 0);
      if (!atomsBySource.has(a.sourceId)) atomsBySource.set(a.sourceId, []);
      atomsBySource.get(a.sourceId).push(a);
      const curFb = bestFallbackBySource.get(a.sourceId);
      if (!curFb || baseRank > curFb.rank) {
        bestFallbackBySource.set(a.sourceId, { atom: a, rank: baseRank });
      }
      const cs = a.concepts || [];
      for (let ci = 0; ci < cs.length; ci++) {
        const key = `${a.sourceId}|${cs[ci]}`;
        let arr = atomsBySourceConcept.get(key);
        if (!arr) {
          arr = [];
          atomsBySourceConcept.set(key, arr);
        }
        arr.push(a);
      }
    }

    const bestAtomMemo = new Map();
    const findBestGroundingAtom = (sourceId, term1, term2) => {
      const mKey = `${sourceId}|${term1}|${term2}`;
      if (bestAtomMemo.has(mKey)) return bestAtomMemo.get(mKey);
      const list1 = atomsBySourceConcept.get(`${sourceId}|${term1}`);
      const list2 = atomsBySourceConcept.get(`${sourceId}|${term2}`);
      let best = null;
      let bestSc = -1;
      const evalAtom = (a, has1, has2) => {
        const sc = (has1 && has2 ? 4 : has1 || has2 ? 2 : 0) + (a.emphasis === "anchor" ? 0.5 : 0) + (!a.isAiFirstPass ? 0.2 : 0);
        if (sc > bestSc) {
          bestSc = sc;
          best = a;
        }
      };
      if (list1 && list1.length) {
        const set2 = list2 && list2.length ? new Set(list2) : null;
        for (let i = 0; i < list1.length; i++) {
          const a = list1[i];
          evalAtom(a, true, Boolean(set2 && set2.has(a)));
        }
      }
      if (list2 && list2.length && bestSc < 4) {
        for (let i = 0; i < list2.length; i++) {
          evalAtom(list2[i], false, true);
        }
      }
      if (!best) {
        const fb = bestFallbackBySource.get(sourceId);
        best = fb ? fb.atom : null;
      }
      bestAtomMemo.set(mKey, best);
      return best;
    };

    const conceptWordSets = new Map();
    const getWordSet = (term) => {
      let s = conceptWordSets.get(term);
      if (!s) {
        s = new Set(String(term).split(" "));
        conceptWordSets.set(term, s);
      }
      return s;
    };
    const shareWord = (t1, t2) => {
      const s1 = getWordSet(t1);
      const s2 = getWordSet(t2);
      for (const w of s2) if (s1.has(w)) return true;
      return false;
    };

    const roleMultiplier = (atomU, atomV) => {
      if (!atomU || !atomV) return 1.0;
      const su = String(atomU.slotNum);
      const sv = String(atomV.slotNum);
      if (su === "4" && sv === "4") return 1.25;
      if ((su === "6" && sv === "7") || (su === "7" && sv === "6")) return 1.25;
      if ((su === "2" && (sv === "4" || sv === "5")) || (sv === "2" && (su === "4" || su === "5"))) return 1.25;
      return 1.0;
    };

    const structuralHoles = [];
    const swansonBridges = [];
    const allConcepts = [...conceptData.concepts.keys()].sort();

    for (let i = 0; i < communities.length; i++) {
      for (let j = i + 1; j < communities.length; j++) {
        const cp = communities[i];
        const cq = communities[j];
        const denom = Math.max(1, cp.memberSourceIds.length * cq.memberSourceIds.length);
        let citeCount = 0;
        let lexSum = 0;

        for (const u of cp.memberSourceIds) {
          for (const v of cq.memberSourceIds) {
            if (citationPairs.has(`${u}|${v}`)) citeCount++;
            lexSum += cosineSparse(conceptData.sourceVectors.get(u), conceptData.sourceVectors.get(v));
          }
        }
        const rhoCite = citeCount / denom;
        const rhoLex = lexSum / denom;

        const actP = clusterActivation.get(cp.clusterId) || new Map();
        const actQ = clusterActivation.get(cq.clusterId) || new Map();

        let bestPivotScore = 0;
        let bestPivotConcept = "";
        for (const b of allConcepts) {
          const ap = actP.get(b) || 0;
          const aq = actQ.get(b) || 0;
          if (ap <= 0 || aq <= 0) continue;
          const cbB = (conceptBetweenness && conceptBetweenness[b]) || 0;
          const sc = Math.sqrt(ap * aq * (1 + 2 * cbB));
          if (sc > bestPivotScore) {
            bestPivotScore = sc;
            bestPivotConcept = b;
          }
        }

        const holeScore = Math.round((1 - rhoCite) * (1 - Math.min(1, 2.0 * rhoLex)) * bestPivotScore * 10000) / 10000;
        if (rhoCite <= 0.05 && holeScore >= 0.25) {
          const cm = conceptData.concepts.get(bestPivotConcept);
          structuralHoles.push({
            clusterA: cp.clusterId,
            clusterALabel: cp.label,
            clusterC: cq.clusterId,
            clusterCLabel: cq.label,
            holeScore,
            rhoCite: Math.round(rhoCite * 10000) / 10000,
            rhoLex: Math.round(rhoLex * 10000) / 10000,
            topPivotConcept: cm ? cm.displayLabel : bestPivotConcept,
          });
        }

        // Swanson A-B-C Triad Scoring across non-citing paper pairs (u in Cp, v in Cq)
        for (const uId of cp.memberSourceIds) {
          for (const vId of cq.memberSourceIds) {
            if (citationPairs.has(`${uId}|${vId}`)) continue;
            const sU = srcById.get(uId);
            const sV = srcById.get(vId);
            if (!sU || !sV || sU.canonicalWorkId === sV.canonicalWorkId) continue;

            const actU = normActivation.get(uId) || new Map();
            const actV = normActivation.get(vId) || new Map();
            const pivU = pivotActivation.get(uId) || actU;
            const pivV = pivotActivation.get(vId) || actV;

            // Candidate Pivots B active in both u and v (>= 0.28), deterministically capped to top 24
            const pivots = [];
            for (const [b, bU] of pivU.entries()) {
              const bV = pivV.get(b) || 0;
              if (bU >= 0.28 && bV >= 0.28) {
                const cm = conceptData.concepts.get(b);
                const phraseBonus = cm && cm.words >= 2 ? 1.25 : 1.0;
                const clusterCovP = cp.memberSourceIds.filter((sid) => (pivotActivation.get(sid)?.get(b) || 0) >= 0.2).length / cp.memberSourceIds.length;
                const clusterCovQ = cq.memberSourceIds.filter((sid) => (pivotActivation.get(sid)?.get(b) || 0) >= 0.2).length / cq.memberSourceIds.length;
                const pivotBoost = phraseBonus * (1 + 0.45 * Math.sqrt(clusterCovP * clusterCovQ));
                const cbB = (conceptBetweenness && conceptBetweenness[b]) || 0;
                pivots.push({ b, bU, bV, pivotBoost, cbB, rank: Math.sqrt(bU * bV) * pivotBoost * (1 + 0.5 * cbB) });
              }
            }
            if (!pivots.length) continue;
            pivots.sort((x, y) => y.rank - x.rank || x.b.localeCompare(y.b));
            const topPivots = pivots.slice(0, 24);

            // Distinctive constructs A in Cp and C in Cq (deterministically capped to top 24 each)
            const candA = [];
            for (const [cA, aU] of actU.entries()) {
              if ((actP.get(cA) || 0) >= 0.40 && (actQ.get(cA) || 0) <= 0.12 && aU >= 0.25) {
                candA.push({ cA, aU });
              }
            }
            const candC = [];
            for (const [cC, cV] of actV.entries()) {
              if ((actQ.get(cC) || 0) >= 0.40 && (actP.get(cC) || 0) <= 0.12 && cV >= 0.25) {
                candC.push({ cC, cV });
              }
            }
            if (!candA.length || !candC.length) continue;
            candA.sort((x, y) => y.aU - x.aU || x.cA.localeCompare(y.cA));
            candC.sort((x, y) => y.cV - x.cV || x.cC.localeCompare(y.cC));
            const topA = candA.slice(0, 24);
            const topC = candC.slice(0, 24);

            let bestTriad = null;
            for (const p of topPivots) {
              const jKey = `${p.b}|${cp.clusterId}|${cq.clusterId}`;
              const jInfo = jingleGuard && jingleGuard.jingleWarnings && jingleGuard.jingleWarnings.get(jKey);
              const gammaJingle = jInfo ? jInfo.gamma : 1.0;
              const jingleWarning = Boolean(jInfo && jInfo.isPolysemous);
              const pivFactor = gammaJingle * (1 + 0.5 * p.cbB) * (p.pivotBoost || 1.0);

              // Hoist per-pivot grounding atom lookups outside the A x C inner product!
              const validC = [];
              for (const cItem of topC) {
                if (cItem.cC === p.b || shareWord(cItem.cC, p.b)) continue;
                const atomC = findBestGroundingAtom(vId, cItem.cC, p.b);
                if (atomC) validC.push({ cItem, atomC });
              }
              if (!validC.length) continue;

              for (const aItem of topA) {
                if (aItem.cA === p.b || shareWord(aItem.cA, p.b)) continue;
                const atomA = findBestGroundingAtom(uId, aItem.cA, p.b);
                if (!atomA) continue;

                for (const vc of validC) {
                  const cItem = vc.cItem;
                  if (cItem.cC === aItem.cA || shareWord(aItem.cA, cItem.cC)) continue;
                  // Strict Undiscovered Novelty Invariant
                  if (pairAppearsTogetherInAnySource(aItem.cA, cItem.cC)) continue;

                  const psi = roleMultiplier(atomA, vc.atomC);
                  const rawScore =
                    pivFactor *
                    Math.pow(aItem.aU * p.bU * p.bV * cItem.cV, 0.25) *
                    psi;
                  const score = Math.round(rawScore * 10000) / 10000;
                  if (score >= 0.34 && (!bestTriad || score > bestTriad.score)) {
                    const disp = (cid) => (conceptData.concepts.get(cid) ? conceptData.concepts.get(cid).displayLabel : cid);
                    bestTriad = {
                      bridgeId: hashId("abc", `${uId}|${vId}|${aItem.cA}|${p.b}|${cItem.cC}`),
                      clusterA: cp.clusterId,
                      clusterC: cq.clusterId,
                      sourceA: uId,
                      sourceC: vId,
                      constructA: disp(aItem.cA),
                      pivotB: disp(p.b),
                      constructC: disp(cItem.cC),
                      score,
                      atomIdA: atomA.atomId,
                      atomIdC: vc.atomC.atomId,
                      jingleWarning,
                    };
                  }
                }
              }
            }
            if (bestTriad) swansonBridges.push(bestTriad);
          }
        }
      }
    }

    structuralHoles.sort((a, b) => b.holeScore - a.holeScore || a.clusterA.localeCompare(b.clusterA));
    swansonBridges.sort((a, b) => b.score - a.score || a.bridgeId.localeCompare(b.bridgeId));
    return { structuralHoles, swansonBridges };
  }

  // ── Gap-to-Finding Matchmaker (Slot 7 -> Slot 4 + Guard 2 Temporal DAG) ───

  const GAP_FRAME_RE = /^(?:future\s+(?:research|work|studies)\s+(?:should|must|need\s+to|needs\s+to|ought\s+to)\s+(?:examine|test|investigate|explore|address|evaluate|assess|determine)?\s*(?:whether|how|why|if)?\s*|it\s+remains\s+(?:unclear|unknown|untested|open)\s+(?:whether|how|why|if)?\s*|a\s+key\s+(?:limitation|gap)\s+(?:is|remains)\s*(?:that)?\s*|little\s+is\s+known\s+about\s+)/i;
  const FINDING_FRAME_RE = /^(?:our\s+(?:results|findings|data|analysis|experiments?)\s+(?:show|shows|demonstrate|demonstrates|confirm|confirms|reveal|reveals|indicate|indicates|suggest|suggests)\s*(?:that)?\s*|we\s+(?:find|found|show|showed|demonstrate|demonstrated|observe|observed)\s*(?:that)?\s*)/i;

  function stripEpistemicFraming(quote, slotNum) {
    let s = String(quote || "").trim();
    if (String(slotNum) === "7") s = s.replace(GAP_FRAME_RE, "");
    else if (String(slotNum) === "4") s = s.replace(FINDING_FRAME_RE, "");
    return s.trim() || String(quote || "").trim();
  }

  function coreVectorForText(text, conceptData) {
    const clauses = tokenizeClauses(text);
    const vec = new Map();
    for (const seq of clauses) {
      for (let i = 0; i < seq.length; i++) {
        if (!seq[i]) continue;
        const u = seq[i].canonical;
        const idf = (conceptData && conceptData.conceptIdf && conceptData.conceptIdf.get(u)) || 1.2;
        vec.set(u, (vec.get(u) || 0) + idf);
        if (i + 1 < seq.length && seq[i + 1]) {
          const bg = `${u} ${seq[i + 1].canonical}`;
          const bIdf = (conceptData && conceptData.conceptIdf && conceptData.conceptIdf.get(bg)) || 1.6;
          vec.set(bg, (vec.get(bg) || 0) + bIdf);
        }
      }
    }
    return normalizeSparse(vec);
  }

  // Guard 4b: Author-Disjoint Independence Counter (N_eff)
  function countIndependentAuthorGroups(sourceIds, sourcesById) {
    const ids = [...new Set(Array.isArray(sourceIds) ? sourceIds : [])].filter((id) => sourcesById.has(id));
    if (ids.length <= 1) return ids.length;
    const parent = ids.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (x, y) => {
      const rx = find(x);
      const ry = find(y);
      if (rx !== ry) parent[ry] = rx;
    };

    const surnameLists = ids.map((id) => (sourcesById.get(id).authorSurnamesNorm || []).filter(Boolean));
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = surnameLists[i];
        const b = surnameLists[j];
        if (!a.length || !b.length) continue;
        const sharedFirstOrLast = a[0] === b[0] || a[a.length - 1] === b[b.length - 1];
        const jac = setJaccard(new Set(a), new Set(b));
        if (sharedFirstOrLast || jac >= 0.35) union(i, j);
      }
    }
    const roots = new Set();
    for (let i = 0; i < ids.length; i++) roots.add(find(i));
    return roots.size;
  }

  function matchGapsToFindings(corpus, conceptData, communitiesResult, graphs) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const nodeToCluster = (communitiesResult && communitiesResult.nodeToCluster) || {};
    const citationPairs = (graphs && graphs.citationPairs) || new Set();

    const gapAtoms = atoms.filter(
      (a) => (String(a.slotNum) === "7" || String(a.secondarySlotNum) === "7") && a.attributionClass === "author-primary-claim"
    );
    const findingAtoms = atoms.filter(
      (a) => (String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4") && a.attributionClass === "author-primary-claim"
    );

    const prepAtom = (a) => {
      const core = stripEpistemicFraming(a.verbatimQuote, a.slotNum);
      return {
        atom: a,
        vec: coreVectorForText(core, conceptData),
        shingles4: charShingles(normalizeKey(core).toLowerCase(), 4),
      };
    };

    const preppedGaps = gapAtoms.map(prepAtom);
    const preppedFindings = findingAtoms.map(prepAtom);

    const matchScore = (pA, pB) => {
      const cos = cosineSparse(pA.vec, pB.vec);
      const jac4 = setJaccard(pA.shingles4, pB.shingles4);
      return Math.round((0.65 * cos + 0.35 * jac4) * 10000) / 10000;
    };

    const gapMatches = [];
    const openGaps = [];

    for (const pg of preppedGaps) {
      const u = srcById.get(pg.atom.sourceId);
      if (!u) continue;
      let best = null;

      for (const pf of preppedFindings) {
        const v = srcById.get(pf.atom.sourceId);
        if (!v || u.canonicalWorkId === v.canonicalWorkId) continue;

        // Guard 2: Hard Temporal DAG Gate (reject finding older than gap)
        if (u.year != null && v.year != null && v.year < u.year) continue;
        const temporalUncertain = u.year == null || v.year == null;

        const mScore = matchScore(pg, pf);
        const vCitesU = doesSourceCiteTarget(v, u) ? 1 : 0;
        const slot6U = conceptData.sourceSlotVectors.get(u.sourceId)?.get("6") || new Map();
        const slot6V = conceptData.sourceSlotVectors.get(v.sourceId)?.get("6") || new Map();
        const methCos = cosineSparse(slot6U, slot6V);
        const sameCluster = nodeToCluster[u.sourceId] && nodeToCluster[u.sourceId] === nodeToCluster[v.sourceId] ? 0.5 : 0;
        const omegaCtx = Math.round(Math.max(vCitesU, methCos, sameCluster) * 10000) / 10000;

        if (!best || mScore > best.score || (mScore === best.score && omegaCtx > best.omegaCtx)) {
          best = {
            findingAtom: pf.atom,
            findingSource: v,
            score: mScore,
            omegaCtx,
            temporalUncertain,
            isUncited: !citationPairs.has(`${u.sourceId}|${v.sourceId}`),
          };
        }
      }

      let status = "persistent-open-frontier";
      if (best && best.score >= 0.42 && best.omegaCtx >= 0.35 && !best.temporalUncertain) {
        status = "resolved";
      } else if (best && best.score >= 0.26) {
        status = "partially-resolved";
      }

      const entry = {
        matchId: hashId("gap", `${pg.atom.atomId}|${best ? best.findingAtom.atomId : "open"}`),
        status,
        gapAtomId: pg.atom.atomId,
        gapSourceId: u.sourceId,
        gapYear: u.year,
        findingAtomId: status !== "persistent-open-frontier" && best ? best.findingAtom.atomId : null,
        findingSourceId: status !== "persistent-open-frontier" && best ? best.findingSource.sourceId : null,
        findingYear: status !== "persistent-open-frontier" && best ? best.findingSource.year : null,
        score: best ? best.score : 0,
        contextAlignment: best ? best.omegaCtx : 0,
        temporalUncertain: best ? best.temporalUncertain : u.year == null,
        isUncited: best ? best.isUncited : true,
      };
      gapMatches.push(entry);
      if (status === "persistent-open-frontier") openGaps.push(pg);
    }

    // Convergent Open Frontier Clustering (agglomerative at M >= 0.32 across distinct works)
    const frontierClusters = [];
    const used = new Set();
    for (let i = 0; i < openGaps.length; i++) {
      if (used.has(i)) continue;
      const members = [openGaps[i]];
      used.add(i);
      for (let j = i + 1; j < openGaps.length; j++) {
        if (used.has(j)) continue;
        if (openGaps[j].atom.canonicalWorkId === openGaps[i].atom.canonicalWorkId) continue;
        if (matchScore(openGaps[i], openGaps[j]) >= 0.32) {
          members.push(openGaps[j]);
          used.add(j);
        }
      }
      const sIds = [...new Set(members.map((m) => m.atom.sourceId))];
      const nEff = countIndependentAuthorGroups(sIds, srcById);
      const yrs = sIds.map((id) => srcById.get(id)?.year).filter((y) => Number.isFinite(y));
      const yMin = yrs.length ? Math.min(...yrs) : null;
      const yMax = yrs.length ? Math.max(...yrs) : null;
      const span = yMin != null && yMax != null ? yMax - yMin : 0;
      const priority = Math.round(nEff * (1 + 0.15 * span) * 1000) / 1000;
      frontierClusters.push({
        frontierId: hashId("frt", members.map((m) => m.atom.atomId).sort().join("|")),
        atomIds: members.map((m) => m.atom.atomId).sort(),
        sourceIds: sIds.sort(),
        effectiveIndependentSources: nEff,
        yearRange: yMin != null ? [yMin, yMax] : null,
        priority,
        representativeQuote: members[0].atom.verbatimQuote,
      });
    }
    frontierClusters.sort((a, b) => b.priority - a.priority || a.frontierId.localeCompare(b.frontierId));
    gapMatches.sort((a, b) => b.score - a.score || a.matchId.localeCompare(b.matchId));

    return { gapMatches, openFrontiers: frontierClusters };
  }

  // ── Guard 1b: Methodological Parity Evaluator ─────────────────────────────

  function evaluateMethodologicalParity(sourceA, sourceB) {
    const mA = (sourceA && sourceA.methodProfile) || { paradigm: "unknown", designClass: "unknown", sampleN: null, isMetaOrReview: false };
    const mB = (sourceB && sourceB.methodProfile) || { paradigm: "unknown", designClass: "unknown", sampleN: null, isMetaOrReview: false };

    const isQuantLike = (p) => p === "quantitative" || p === "meta-synthesis";

    if (isQuantLike(mA.paradigm) && isQuantLike(mB.paradigm)) {
      const nA = mA.sampleN;
      const nB = mB.sampleN;
      const ratio = nA && nB ? Math.max(nA, nB) / Math.max(1, Math.min(nA, nB)) : 1;
      const pilotVsMeta =
        (mA.designClass === "pilot-study" && mB.isMetaOrReview) ||
        (mB.designClass === "pilot-study" && mA.isMetaOrReview);
      if (ratio >= 10 || pilotVsMeta) {
        return {
          parityKind: "quant-scale-asymmetry",
          asymmetryFlag: "quant-scale-asymmetry",
          scaleRatio: Math.round(ratio * 10) / 10,
          badge: `⚖️ Scale Asymmetry (${nA ? `N=${nA}` : mA.designClass} vs ${nB ? `N=${nB}` : mB.designClass})`,
          note: `Quantitative scale disparity (${Math.round(ratio)}x) detected; weigh effect reliability alongside design rigor.`,
        };
      }
    }

    if (mA.paradigm !== mB.paradigm && mA.paradigm !== "unknown" && mB.paradigm !== "unknown") {
      // Cross-paradigm protection: NEVER apply sample-N discounting!
      const involvesQual = mA.paradigm === "qualitative" || mB.paradigm === "qualitative";
      return {
        parityKind: "boundary-or-paradigm-complementarity",
        asymmetryFlag: null,
        badge: involvesQual ? "🧭 Cross-Paradigm Complementarity" : "🧭 Multi-Paradigm Pairing",
        note: `${mA.paradigm} (${mA.designClass}) paired with ${mB.paradigm} (${mB.designClass}); evaluated on epistemic complementarity rather than sample-N discounting.`,
      };
    }

    return {
      parityKind: "comparable",
      asymmetryFlag: null,
      badge: "",
      note: "",
    };
  }

  // ── Guard 2b: Temporal Coherence Guard ────────────────────────────────────

  function enforceTemporalCoherenceGuard(sourceA, sourceB, driftResult) {
    if (!sourceA || !sourceB || sourceA.year == null || sourceB.year == null) {
      return { temporalCaution: null, deltaYears: null, badge: "" };
    }
    const deltaYears = Math.abs(sourceA.year - sourceB.year);
    const yLo = Math.min(sourceA.year, sourceB.year);
    const yHi = Math.max(sourceA.year, sourceB.year);

    let crossedHighDriftEpoch = false;
    if (driftResult && Array.isArray(driftResult.transitions)) {
      for (const tr of driftResult.transitions) {
        if (tr.driftVelocity >= 0.32 && yLo <= tr.boundaryYear && yHi > tr.boundaryYear) {
          crossedHighDriftEpoch = true;
          break;
        }
      }
    }

    if (deltaYears >= 5 || crossedHighDriftEpoch) {
      return {
        temporalCaution: "cross-epoch-shift",
        deltaYears,
        badge: `⏳ Δ${deltaYears} yrs (Cross-Epoch)`,
      };
    }
    return { temporalCaution: null, deltaYears, badge: "" };
  }

  // ── Offline Dialectical Friction Detector (Slot 4 vs 4 & Slot 2 vs 4/5) ───

  function detectOfflineFrictionCandidates(corpus, conceptData, graphs, driftResult) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const citationPairs = (graphs && graphs.citationPairs) || new Set();

    const primaryAtoms = atoms.filter((a) => a.attributionClass === "author-primary-claim");
    const findings = primaryAtoms.filter((a) => String(a.slotNum) === "4" || String(a.secondarySlotNum) === "4");
    const ethics = primaryAtoms.filter((a) => String(a.slotNum) === "2" || String(a.secondarySlotNum) === "2");
    const frameworks = primaryAtoms.filter((a) => String(a.slotNum) === "5" || String(a.secondarySlotNum) === "5");

    const frictions = [];
    const seenSourcePair = new Set();

    // 1. Slot 4 vs Slot 4 opposite-polarity empirical clashes
    for (let i = 0; i < findings.length; i++) {
      for (let j = i + 1; j < findings.length; j++) {
        const a = findings[i];
        const b = findings[j];
        if (a.canonicalWorkId === b.canonicalWorkId) continue;
        const pA = a.polarity || 0;
        const pB = b.polarity || 0;
        if (!(pA * pB < 0 && Math.abs(pA - pB) >= 0.55)) continue;

        const sim = cosineSparse(conceptData.atomVectors.get(a.atomId), conceptData.atomVectors.get(b.atomId));
        const tokSim = setJaccard(quickTokenSet(a.verbatimQuote), quickTokenSet(b.verbatimQuote));
        const overlap = Math.max(sim, tokSim);
        if (overlap < 0.14) continue;

        const pairKey = [a.sourceId, b.sourceId].sort().join("|") + "|4v4";
        if (seenSourcePair.has(pairKey)) continue;
        seenSourcePair.add(pairKey);

        const sA = srcById.get(a.sourceId);
        const sB = srcById.get(b.sourceId);
        const parity = evaluateMethodologicalParity(sA, sB);
        const temporal = enforceTemporalCoherenceGuard(sA, sB, driftResult);

        frictions.push({
          frictionId: hashId("frc", `${a.atomId}|${b.atomId}`),
          kind: "slot4-vs-slot4",
          sourceA: a.sourceId,
          sourceB: b.sourceId,
          atomIdA: a.atomId,
          atomIdB: b.atomId,
          polarityA: pA,
          polarityB: pB,
          lexicalOverlap: Math.round(overlap * 1000) / 1000,
          isUncited: !citationPairs.has(`${a.sourceId}|${b.sourceId}`),
          parity,
          temporal,
        });
      }
    }

    // 2. Slot 2 (Ethics/Conflict) vs Slot 4/5 cross-silo tension
    const targets = [...findings, ...frameworks];
    for (const eAtom of ethics) {
      for (const tAtom of targets) {
        if (eAtom.canonicalWorkId === tAtom.canonicalWorkId) continue;
        const sim = cosineSparse(conceptData.atomVectors.get(eAtom.atomId), conceptData.atomVectors.get(tAtom.atomId));
        const tokSim = setJaccard(quickTokenSet(eAtom.verbatimQuote), quickTokenSet(tAtom.verbatimQuote));
        const overlap = Math.max(sim, tokSim);
        if (overlap < 0.12) continue;

        const isUncited = !citationPairs.has(`${eAtom.sourceId}|${tAtom.sourceId}`);
        const pairKey = [eAtom.sourceId, tAtom.sourceId].sort().join("|") + "|2v45";
        if (seenSourcePair.has(pairKey)) continue;
        seenSourcePair.add(pairKey);

        const sA = srcById.get(eAtom.sourceId);
        const sB = srcById.get(tAtom.sourceId);
        const parity = evaluateMethodologicalParity(sA, sB);
        const temporal = enforceTemporalCoherenceGuard(sA, sB, driftResult);

        frictions.push({
          frictionId: hashId("frc", `${eAtom.atomId}|${tAtom.atomId}`),
          kind: String(tAtom.slotNum) === "5" ? "slot2-vs-slot5" : "slot2-vs-slot4",
          sourceA: eAtom.sourceId,
          sourceB: tAtom.sourceId,
          atomIdA: eAtom.atomId,
          atomIdB: tAtom.atomId,
          polarityA: eAtom.polarity || -0.5,
          polarityB: tAtom.polarity || 0.2,
          lexicalOverlap: Math.round(overlap * 1000) / 1000,
          isUncited,
          parity,
          temporal,
        });
      }
    }

    frictions.sort((a, b) => b.lexicalOverlap - a.lexicalOverlap || a.frictionId.localeCompare(b.frictionId));
    return frictions;
  }

  // ── Chronological Paradigm Drift (§2.5.1) ─────────────────────────────────

  function computeChronologicalDrift(corpus, conceptData) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : [])
      .filter((s) => Number.isInteger(s.year))
      .slice()
      .sort((a, b) => a.year - b.year || a.sourceId.localeCompare(b.sourceId));
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];

    if (sources.length < 4) {
      return {
        insufficientDatedSources: true,
        datedSourceCount: sources.length,
        epochs: [],
        transitions: [],
        polarityFlips: [],
      };
    }

    const B = Math.max(2, Math.min(5, Math.floor(sources.length / 2)));
    const epochs = [];
    for (let k = 0; k < B; k++) {
      const start = Math.floor((k * sources.length) / B);
      const end = Math.floor(((k + 1) * sources.length) / B);
      const slice = sources.slice(start, end);
      const minY = slice[0].year;
      const maxY = slice[slice.length - 1].year;

      // Epoch centroid vector & concept prevalence
      const centSum = new Map();
      const prevalence = {};
      const designCounts = {};
      for (const s of slice) {
        const v = conceptData.sourceVectors.get(s.sourceId) || new Map();
        for (const [cid, val] of v.entries()) {
          centSum.set(cid, (centSum.get(cid) || 0) + val);
          prevalence[cid] = (prevalence[cid] || 0) + 1;
        }
        const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
        designCounts[dc] = (designCounts[dc] || 0) + 1;
      }
      for (const cid of Object.keys(prevalence)) {
        prevalence[cid] = Math.round((prevalence[cid] / slice.length) * 1000) / 1000;
      }
      const designShares = {};
      for (const [dc, cnt] of Object.entries(designCounts)) {
        designShares[dc] = Math.round((cnt / slice.length) * 1000) / 1000;
      }
      epochs.push({
        epochId: `epoch_${k + 1}`,
        label: minY === maxY ? String(minY) : `${minY}-${maxY}`,
        minYear: minY,
        maxYear: maxY,
        sourceIds: slice.map((s) => s.sourceId),
        prevalence,
        designShares,
        _centroid: normalizeSparse(centSum),
      });
    }

    const transitions = [];
    for (let k = 0; k < epochs.length - 1; k++) {
      const drift = Math.round((1 - cosineSparse(epochs[k]._centroid, epochs[k + 1]._centroid)) * 10000) / 10000;
      transitions.push({
        fromEpoch: epochs[k].epochId,
        toEpoch: epochs[k + 1].epochId,
        boundaryYear: epochs[k].maxYear,
        driftVelocity: drift,
      });
    }

    // Construct polarity flips across epochs
    const polarityFlips = [];
    const epochOfSource = new Map();
    for (let k = 0; k < epochs.length; k++) {
      for (const sid of epochs[k].sourceIds) epochOfSource.set(sid, k);
    }
    const conceptEpochPol = new Map(); // cid -> Map<epochIdx, number[]>
    for (const a of atoms) {
      const ek = epochOfSource.get(a.sourceId);
      if (ek == null) continue;
      for (const cid of a.concepts || []) {
        if (!conceptEpochPol.has(cid)) conceptEpochPol.set(cid, new Map());
        const em = conceptEpochPol.get(cid);
        if (!em.has(ek)) em.set(ek, []);
        em.get(ek).push(a.polarity || 0);
      }
    }
    for (const [cid, em] of [...conceptEpochPol.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const idxs = [...em.keys()].sort((a, b) => a - b);
      if (idxs.length < 2) continue;
      const means = idxs.map((idx) => {
        const arr = em.get(idx);
        return { idx, mean: arr.reduce((x, y) => x + y, 0) / arr.length };
      });
      for (let a = 0; a < means.length; a++) {
        for (let b = a + 1; b < means.length; b++) {
          const pA = means[a].mean;
          const pB = means[b].mean;
          if ((pA >= 0.25 && pB <= -0.25) || (pA <= -0.25 && pB >= 0.25)) {
            const cm = conceptData.concepts.get(cid);
            polarityFlips.push({
              conceptId: cid,
              displayLabel: cm ? cm.displayLabel : cid,
              fromEpoch: epochs[means[a].idx].label,
              toEpoch: epochs[means[b].idx].label,
              fromPolarity: Math.round(pA * 100) / 100,
              toPolarity: Math.round(pB * 100) / 100,
            });
            break;
          }
        }
      }
    }

    return {
      insufficientDatedSources: false,
      datedSourceCount: sources.length,
      epochs: epochs.map(({ _centroid, ...rest }) => rest),
      transitions,
      polarityFlips,
    };
  }

  // ── Maverick / Outlier Paper Distance (§2.5.2) ────────────────────────────

  function jensenShannonDiv9(p, q) {
    let sum = 0;
    for (let k = 0; k < 9; k++) {
      const m = 0.5 * (p[k] + q[k]);
      if (p[k] > 0 && m > 0) sum += 0.5 * p[k] * Math.log2(p[k] / m);
      if (q[k] > 0 && m > 0) sum += 0.5 * q[k] * Math.log2(q[k] / m);
    }
    return Math.max(0, Math.min(1, sum));
  }

  function medianOf(nums) {
    if (!nums.length) return 0;
    const s = nums.slice().sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
  }

  function computeMaverickOutliers(corpus, conceptData) {
    const sources = (Array.isArray(corpus && corpus.sources) ? corpus.sources : []).slice();
    const eligible = sources.filter((s) => (s.totalAtoms || 0) >= 3);
    const out = {};
    for (const s of sources) {
      out[s.sourceId] = { sourceId: s.sourceId, score: 0, zMad: 0, isMaverick: false, eligible: false };
    }
    if (eligible.length < 3) {
      return { bySource: out, mavericks: [] };
    }

    // Corpus concept centroid
    const centSum = new Map();
    for (const s of eligible) {
      const v = conceptData.sourceVectors.get(s.sourceId) || new Map();
      for (const [cid, val] of v.entries()) centSum.set(cid, (centSum.get(cid) || 0) + val);
    }
    const muV = normalizeSparse(centSum);

    // Laplace-smoothed 9-slot distributions & average pi_bar
    const piMap = new Map();
    const piBar = new Array(9).fill(0);
    const designFreq = new Map();
    for (const s of eligible) {
      const sc = s.slotCounts || {};
      const tot = s.totalAtoms || 0;
      const pi = [];
      for (let k = 1; k <= 9; k++) {
        const p = ((sc[String(k)] || 0) + 0.05) / (tot + 0.45);
        pi.push(p);
        piBar[k - 1] += p;
      }
      piMap.set(s.sourceId, pi);
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      designFreq.set(dc, (designFreq.get(dc) || 0) + 1);
    }
    for (let k = 0; k < 9; k++) piBar[k] /= eligible.length;

    const scored = eligible.map((s) => {
      const cosDist = 1 - cosineSparse(conceptData.sourceVectors.get(s.sourceId), muV);
      const jsd = jensenShannonDiv9(piMap.get(s.sourceId), piBar);
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      const rMeth = 1 - (designFreq.get(dc) || 1) / eligible.length;
      const score = Math.round((0.55 * cosDist + 0.25 * Math.sqrt(jsd) + 0.20 * rMeth) * 10000) / 10000;
      return { sourceId: s.sourceId, score, cosDist, jsd, rMeth };
    });

    const med = medianOf(scored.map((x) => x.score));
    const mad = medianOf(scored.map((x) => Math.abs(x.score - med)));
    const denom = 1.4826 * Math.max(0.02, mad);
    const topCap = Math.min(3, Math.ceil(0.12 * eligible.length));

    scored.sort((a, b) => b.score - a.score || a.sourceId.localeCompare(b.sourceId));
    const mavericks = [];
    for (let idx = 0; idx < scored.length; idx++) {
      const item = scored[idx];
      const zMad = Math.round(((item.score - med) / denom) * 1000) / 1000;
      const isMaverick = zMad >= 1.80 || (idx < topCap && item.score >= 0.45);
      const rec = {
        sourceId: item.sourceId,
        score: item.score,
        zMad,
        isMaverick,
        eligible: true,
        cosDist: Math.round(item.cosDist * 1000) / 1000,
        slotJsd: Math.round(item.jsd * 1000) / 1000,
        methodRarity: Math.round(item.rMeth * 1000) / 1000,
      };
      out[item.sourceId] = rec;
      if (isMaverick) mavericks.push(rec);
    }

    return { bySource: out, mavericks };
  }

  // ── Serendipity Dice (Forced-Collision Generator, §4.1.5) ─────────────────

  function createMulberry32(seed) {
    let state = (Number(seed) || 0x13579bdf) >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const COLLISION_TEMPLATES = {
    "6-7": (u, v) =>
      `What happens if ${u.displayAuthorYear}'s methodological apparatus (${u.methodProfile?.designClass || "Slot 6"}) is deployed directly to test ${v.displayAuthorYear}'s unanswered knowledge gap?`,
    "5-2": (u, v) =>
      `How does ${u.displayAuthorYear}'s conceptual framework survive when stress-tested against ${v.displayAuthorYear}'s ethical/conflict critique?`,
    "4-7": (u, v) =>
      `Does ${u.displayAuthorYear}'s empirical mechanism resolve—or expose a hidden boundary condition inside—${v.displayAuthorYear}'s open frontier?`,
    "2-4": (u, v) =>
      `If ${u.displayAuthorYear}'s ethical hazard holds in practice, what latent institutional cost is masked inside ${v.displayAuthorYear}'s empirical finding?`,
    default: (u, v) =>
      `Forced Cross-Silo Collision: Neither ${u.displayAuthorYear} nor ${v.displayAuthorYear} cites the other. What novel mechanism emerges if their core coded claims are combined in one study design?`,
  };

  function rollSerendipityCollision(corpus, offlineGraph, { seed = 1, visitedPairs = [] } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    if (sources.length < 2) return null;

    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const nodeToCluster = (offlineGraph && offlineGraph.nodeToCluster) || {};
    const citationPairs = new Set((offlineGraph && offlineGraph.citationPairList) || []);
    const visited = new Set(Array.isArray(visitedPairs) ? visitedPairs : []);
    const atomsBySrc = new Map();
    for (const a of atoms) {
      if (a.attributionClass === "prior-literature-claim") continue;
      if (!atomsBySrc.has(a.sourceId)) atomsBySrc.set(a.sourceId, []);
      atomsBySrc.get(a.sourceId).push(a);
    }

    const ROLE_PAIRS = [
      ["6", "7"],
      ["7", "6"],
      ["5", "2"],
      ["2", "5"],
      ["4", "7"],
      ["7", "4"],
      ["2", "4"],
      ["4", "2"],
    ];

    const candidates = [];
    for (let i = 0; i < sources.length; i++) {
      for (let j = i + 1; j < sources.length; j++) {
        const u = sources[i];
        const v = sources[j];
        if (u.canonicalWorkId === v.canonicalWorkId) continue;
        if (citationPairs.has(`${u.sourceId}|${v.sourceId}`)) continue;
        const crossCluster = nodeToCluster[u.sourceId] !== nodeToCluster[v.sourceId];
        const pairKey = [u.sourceId, v.sourceId].sort().join("|");

        const aUList = atomsBySrc.get(u.sourceId) || [];
        const aVList = atomsBySrc.get(v.sourceId) || [];
        if (!aUList.length || !aVList.length) continue;

        let bestPair = null;
        for (const [s1, s2] of ROLE_PAIRS) {
          const hitU = aUList.find((a) => String(a.slotNum) === s1);
          const hitV = aVList.find((a) => String(a.slotNum) === s2);
          if (hitU && hitV) {
            bestPair = { atomA: hitU, atomB: hitV, roleKey: `${s1}-${s2}` };
            break;
          }
        }
        if (!bestPair) {
          bestPair = { atomA: aUList[0], atomB: aVList[0], roleKey: "default" };
        }

        const sim = (offlineGraph && offlineGraph.pairSimilarity && offlineGraph.pairSimilarity[pairKey]) || 0;
        const potential = Math.round(((crossCluster ? 1.3 : 0.75) * (1 - sim) + (bestPair.roleKey !== "default" ? 0.25 : 0)) * 1000) / 1000;
        candidates.push({
          pairKey,
          sourceA: u.sourceId,
          sourceB: v.sourceId,
          atomIdA: bestPair.atomA.atomId,
          atomIdB: bestPair.atomB.atomId,
          roleKey: bestPair.roleKey,
          crossCluster,
          potential,
          alreadyVisited: visited.has(pairKey),
        });
      }
    }

    if (!candidates.length) return null;
    const fresh = candidates.filter((c) => !c.alreadyVisited);
    const pool = fresh.length ? fresh : candidates;
    pool.sort((a, b) => b.potential - a.potential || a.pairKey.localeCompare(b.pairKey));

    const rng = createMulberry32(seed);
    const topSlice = pool.slice(0, Math.min(5, pool.length));
    const chosen = topSlice[Math.floor(rng() * topSlice.length)] || pool[0];
    const u = srcById.get(chosen.sourceA);
    const v = srcById.get(chosen.sourceB);
    const normRole = chosen.roleKey === "7-6" ? "6-7" : chosen.roleKey === "2-5" ? "5-2" : chosen.roleKey === "7-4" ? "4-7" : chosen.roleKey === "4-2" ? "2-4" : chosen.roleKey;
    const tmpl = COLLISION_TEMPLATES[normRole] || COLLISION_TEMPLATES.default;

    return {
      pairKey: chosen.pairKey,
      sourceA: chosen.sourceA,
      sourceB: chosen.sourceB,
      atomIdA: chosen.atomIdA,
      atomIdB: chosen.atomIdB,
      roleKey: normRole,
      crossCluster: chosen.crossCluster,
      potential: chosen.potential,
      promptTitle: `Forced Collision: ${u.displayAuthorYear} × ${v.displayAuthorYear}`,
      provocation: tmpl(u, v),
      suggestedObjectiveName: `${u.displayAuthorYear.split(" (")[0]} × ${v.displayAuthorYear.split(" (")[0]} Collision`,
    };
  }

  // ── Reviewer #2 Deterministic 6-Metric Stress Test (§4.1.6) ───────────────

  function runReviewer2DeterministicAudit(corpus, offlineGraph, { currentYear = new Date().getFullYear() } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const N = sources.length;

    // 1. Methodological Monoculture (HHI_design)
    const designCounts = {};
    for (const s of sources) {
      const dc = (s.methodProfile && s.methodProfile.designClass) || "unknown";
      designCounts[dc] = (designCounts[dc] || 0) + 1;
    }
    let hhi = 0;
    let dominantDesign = "unknown";
    let dominantCount = 0;
    for (const [dc, cnt] of Object.entries(designCounts)) {
      const p = N > 0 ? cnt / N : 0;
      hhi += p * p;
      if (cnt > dominantCount) {
        dominantCount = cnt;
        dominantDesign = dc;
      }
    }
    hhi = Math.round(hhi * 1000) / 1000;
    const m1Severity = N >= 5 && hhi >= 0.55 ? "fatal" : N >= 4 && hhi >= 0.42 ? "vulnerable" : "defensible";
    const m1Comment =
      m1Severity === "fatal"
        ? `Methodological monoculture alert (HHI=${hhi}): ${Math.round((dominantCount / Math.max(1, N)) * 100)}% of your corpus relies on '${dominantDesign}'. Expect a referee to ask whether your findings are design artifacts.`
        : m1Severity === "vulnerable"
        ? `Moderate design concentration (HHI=${hhi}) leaning toward '${dominantDesign}'. Broadening with an orthogonal design would fortify generalizability.`
        : `Methodological diversity looks defensible (HHI=${hhi} across ${Object.keys(designCounts).length} design classes).`;

    // 2. Confirmation Bias / Critique Starvation
    const slot4Count = atoms.filter((a) => String(a.slotNum) === "4").length;
    const slot2Count = atoms.filter((a) => String(a.slotNum) === "2").length;
    const frictionCount = (offlineGraph && Array.isArray(offlineGraph.frictionCandidates) ? offlineGraph.frictionCandidates.length : 0);
    const critiqueRatio = Math.round((slot4Count / (slot2Count + frictionCount + 1)) * 100) / 100;
    const m2Severity = critiqueRatio > 5.0 ? "fatal" : critiqueRatio > 3.0 ? "vulnerable" : "defensible";
    const m2Comment =
      m2Severity === "fatal"
        ? `Confirmation-bias red flag (Findings-to-Critique ratio = ${critiqueRatio}:1). Your corpus collects ${slot4Count} findings against only ${slot2Count} Slot 2 critiques and ${frictionCount} tension pairs. Where is the disconfirming evidence?`
        : m2Severity === "vulnerable"
        ? `Slight positive-evidence skew (${critiqueRatio}:1). Consider adding targeted null-result or critique papers.`
        : `Healthy dialectic tension (${slot4Count} findings balanced by ${slot2Count} Slot 2 critiques and ${frictionCount} friction pairs).`;

    // 3. Theoretical Name-Dropping Skew
    const slot5Count = atoms.filter((a) => String(a.slotNum) === "5").length;
    const theoryRatio = Math.round((slot5Count / (slot4Count + 1)) * 100) / 100;
    const m3Severity = theoryRatio > 3.5 ? "fatal" : theoryRatio > 2.2 ? "vulnerable" : "defensible";
    const m3Comment =
      m3Severity === "fatal"
        ? `Theory-heavy, empirically starved (${theoryRatio}:1 Frameworks to Findings). Referee #2 will call this 'conceptual name-dropping without operational tests'.`
        : m3Severity === "vulnerable"
        ? `Conceptual framing slightly outpaces empirical tests (${theoryRatio}:1). Pair your Slot 5 constructs with empirical Slot 4 evidence.`
        : `Balanced theory-to-evidence ratio (${slot5Count} Slot 5 frameworks vs. ${slot4Count} Slot 4 findings).`;

    // 4. Temporal Myopia / Stale Canon
    const years = sources.map((s) => s.year).filter((y) => Number.isInteger(y)).sort((a, b) => a - b);
    let m4Severity = "defensible";
    let m4Comment = "Insufficient publication dates to evaluate temporal span.";
    if (years.length >= 3) {
      const maxY = years[years.length - 1];
      const minY = years[0];
      let maxIn3Yr = 0;
      for (let i = 0; i < years.length; i++) {
        const cnt = years.filter((y) => y >= years[i] && y <= years[i] + 3).length;
        if (cnt > maxIn3Yr) maxIn3Yr = cnt;
      }
      const share3Yr = maxIn3Yr / years.length;
      if (maxY < currentYear - 5) {
        m4Severity = "fatal";
        m4Comment = `Stale canon alert: newest source is ${maxY} (more than 5 years behind ${currentYear}). Reviewers will immediately ask what happened in the last half-decade.`;
      } else if (share3Yr > 0.80 && years.length >= 5) {
        m4Severity = "vulnerable";
        m4Comment = `Recency/temporal clustering (${Math.round(share3Yr * 100)}% of dated sources fall inside a 3-year band, ${minY}-${maxY}). Verify foundational lineage isn't missing.`;
      } else {
        m4Comment = `Well-distributed historical window (${minY}-${maxY}, ${years.length} dated works).`;
      }
    }

    // 5. Silo Insularity
    const holes = (offlineGraph && offlineGraph.structuralHoles) || [];
    const zeroCiteHoles = holes.filter((h) => h.rhoCite === 0);
    const m5Severity = zeroCiteHoles.length >= 2 ? "vulnerable" : zeroCiteHoles.length === 1 ? "vulnerable" : "defensible";
    const m5Comment =
      zeroCiteHoles.length > 0
        ? `Silo insularity detected: ${zeroCiteHoles.length} community pair(s) share 0 direct citations despite shared mechanisms (top hole score: ${zeroCiteHoles[0].holeScore}). Synthesize across silos explicitly.`
        : "Communities show healthy cross-citation or unified topical linkage.";

    // 6. Unanswered Slot 7 Graveyard
    const openFrontiers = (offlineGraph && offlineGraph.openFrontiers) || [];
    const topOpen = openFrontiers.slice(0, 3);
    const m6Severity = topOpen.length >= 3 ? "vulnerable" : "defensible";
    const m6Comment =
      topOpen.length > 0
        ? `${openFrontiers.length} persistent Slot 7 open frontier(s) remain unaddressed by any empirical Slot 4 finding in your corpus (top priority: "${topOpen[0].representativeQuote.slice(0, 110)}...").`
        : "All coded Slot 7 knowledge gaps have at least partial empirical matches in your corpus.";

    const metrics = [
      { id: "monoculture", name: "Methodological Monoculture (HHI)", value: hhi, severity: m1Severity, commentary: m1Comment },
      { id: "confirmation-bias", name: "Confirmation Bias / Critique Starvation", value: critiqueRatio, severity: m2Severity, commentary: m2Comment },
      { id: "theory-skew", name: "Theoretical Name-Dropping Skew", value: theoryRatio, severity: m3Severity, commentary: m3Comment },
      { id: "temporal-myopia", name: "Temporal Myopia / Stale Canon", value: years.length ? `${years[0]}-${years[years.length - 1]}` : "n/a", severity: m4Severity, commentary: m4Comment },
      { id: "silo-insularity", name: "Silo Insularity", value: zeroCiteHoles.length, severity: m5Severity, commentary: m5Comment },
      { id: "open-gap-graveyard", name: "Unanswered Slot 7 Graveyard", value: openFrontiers.length, severity: m6Severity, commentary: m6Comment, topOpenFrontiers: topOpen },
    ];

    // 7. Retracted / Stale Citation Risk (emitted when Layer 4 tct_audit flags retracted, concern, or preprint-upgraded sources)
    const retractedSources = sources.filter((s) => String(s.auditHealth || "").toLowerCase() === "retracted");
    const flaggedSources = sources.filter((s) => {
      const h = String(s.auditHealth || "").toLowerCase();
      return h === "concern" || h === "erratum" || h === "preprint-upgraded";
    });
    if (retractedSources.length > 0 || flaggedSources.length > 0) {
      const m7Severity = retractedSources.length > 0 ? "fatal" : "vulnerable";
      const parts = [];
      if (retractedSources.length) parts.push(`${retractedSources.length} retracted (${retractedSources.map((s) => s.displayAuthorYear || s.title || s.sourceId).join(", ")})`);
      if (flaggedSources.length) parts.push(`${flaggedSources.length} concern/preprint-upgraded (${flaggedSources.map((s) => s.displayAuthorYear || s.title || s.sourceId).join(", ")})`);
      metrics.push({
        id: "integrity-risk",
        name: "Retracted / Stale Citation Risk",
        value: retractedSources.length + flaggedSources.length,
        severity: m7Severity,
        commentary:
          m7Severity === "fatal"
            ? `Integrity alert from Citation Provenance Auditor: corpus includes ${parts.join("; ")}. Verify or remove retracted claims before submission.`
            : `Citation currency warning: corpus includes ${parts.join("; ")}. Review notices or upgrade superseded preprints.`,
      });
    }

    const fatalCount = metrics.filter((m) => m.severity === "fatal").length;
    const vulnCount = metrics.filter((m) => m.severity === "vulnerable").length;
    const overallStatus = fatalCount > 0 ? "fatal" : vulnCount >= 2 ? "vulnerable" : "defensible";

    return {
      schema: "tct-reviewer2-deterministic-v1",
      overallStatus,
      fatalCount,
      vulnerableCount: vulnCount,
      metrics,
    };
  }

  // ── Master Offline Analyzer (`analyzeCorpusOffline`) ──────────────────────

  function analyzeCorpusOffline(corpus, opts = {}) {
    const rawCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    // Canonical deterministic ordering guarantees 100% permutation invariance
    const safeCorpus = Object.assign({}, rawCorpus, {
      sources: (Array.isArray(rawCorpus.sources) ? rawCorpus.sources : [])
        .slice()
        .sort((a, b) => String(a.sourceId || "").localeCompare(String(b.sourceId || ""))),
      atoms: (Array.isArray(rawCorpus.atoms) ? rawCorpus.atoms : [])
        .slice()
        .sort((a, b) => String(a.atomId || "").localeCompare(String(b.atomId || ""))),
    });
    const conceptData = extractEpistemicConcepts(safeCorpus, opts);
    const graphs = buildCorpusGraphs(safeCorpus, conceptData, opts);
    const commRes = detectCommunitiesLouvain(graphs.paperGraph, {
      resolution: opts.resolution || 1.0,
      sources: safeCorpus.sources,
      conceptData,
    });
    const jingleGuard = guardJingleJangleSemantics(safeCorpus, conceptData, commRes.communities);
    const paperBetweenness = computeBrandesBetweenness(graphs.paperGraph);
    const conceptBetweenness = computeBrandesBetweenness(graphs.conceptGraph);
    const { structuralHoles, swansonBridges } = detectSwansonBridges(
      safeCorpus,
      conceptData,
      commRes,
      graphs,
      conceptBetweenness,
      jingleGuard
    );
    const { gapMatches, openFrontiers } = matchGapsToFindings(safeCorpus, conceptData, commRes, graphs);
    const drift = computeChronologicalDrift(safeCorpus, conceptData);
    const frictionCandidates = detectOfflineFrictionCandidates(safeCorpus, conceptData, graphs, drift);
    const mavericks = computeMaverickOutliers(safeCorpus, conceptData);

    // Flag top-decile broker papers
    const betVals = Object.values(paperBetweenness).sort((a, b) => b - a);
    const brokerCutoff = betVals.length ? Math.max(0.05, betVals[Math.max(0, Math.ceil(betVals.length * 0.15) - 1)]) : 0.05;

    const sourceMetrics = {};
    for (const s of safeCorpus.sources) {
      const cb = paperBetweenness[s.sourceId] || 0;
      const mav = mavericks.bySource[s.sourceId] || { score: 0, zMad: 0, isMaverick: false };
      const topTerms = [...(conceptData.sourceRawBm25.get(s.sourceId) || new Map()).entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 6)
        .map(([cid]) => (conceptData.concepts.get(cid) ? conceptData.concepts.get(cid).displayLabel : cid));
      sourceMetrics[s.sourceId] = {
        sourceId: s.sourceId,
        clusterId: commRes.nodeToCluster[s.sourceId] || "cluster_1",
        betweenness: cb,
        isBroker: cb >= brokerCutoff && cb > 0,
        maverickScore: mav.score,
        maverickZMad: mav.zMad,
        isMaverick: Boolean(mav.isMaverick),
        topTerms,
      };
    }

    // Build unified discovery edges for UI & Mural consumption
    const discoveryEdges = [];
    const seenEdgeKey = new Set();
    const pairSimilarity = {};

    for (const e of graphs.paperGraph.edges) {
      const pk = [e.u, e.v].sort().join("|");
      pairSimilarity[pk] = e.lexCos;
      if (e.directCite) {
        discoveryEdges.push({
          edgeId: hashId("edg", `cite|${e.u}|${e.v}`),
          kind: "direct-citation",
          sourceA: e.u,
          sourceB: e.v,
          isInvisible: false,
          tracks: ["objective", "epoche"],
          score: e.weight,
          title: "Direct Citation Lineage",
          summary: "One paper directly cites or references the other.",
          atomIdA: null,
          atomIdB: null,
        });
      } else if (e.lexCos >= 0.24) {
        // Check if strong uncited convergence across Slot 4/5
        const aA = safeCorpus.atoms.find((a) => a.sourceId === e.u && (a.slotNum === "4" || a.slotNum === "5") && a.attributionClass === "author-primary-claim") ||
          safeCorpus.atoms.find((a) => a.sourceId === e.u);
        const aB = safeCorpus.atoms.find((a) => a.sourceId === e.v && (a.slotNum === "4" || a.slotNum === "5") && a.attributionClass === "author-primary-claim") ||
          safeCorpus.atoms.find((a) => a.sourceId === e.v);
        if (aA && aB) {
          discoveryEdges.push({
            edgeId: hashId("edg", `conv|${e.u}|${e.v}`),
            kind: "converges",
            sourceA: e.u,
            sourceB: e.v,
            isInvisible: !e.directCite,
            tracks: ["objective", "epoche"],
            score: e.lexCos,
            title: "Conceptual / Empirical Convergence",
            summary: `High concept alignment (cos=${e.lexCos}) across verified coded passages.`,
            atomIdA: aA.atomId,
            atomIdB: aB.atomId,
          });
        }
      }
    }

    for (const fr of frictionCandidates) {
      const ek = `frc|${fr.sourceA}|${fr.sourceB}`;
      if (seenEdgeKey.has(ek)) continue;
      seenEdgeKey.add(ek);
      discoveryEdges.push({
        edgeId: fr.frictionId,
        kind: fr.kind === "slot4-vs-slot4" ? "contradicts" : "friction",
        dialecticKind: fr.kind,
        sourceA: fr.sourceA,
        sourceB: fr.sourceB,
        isInvisible: fr.isUncited,
        tracks: fr.kind === "slot4-vs-slot4" ? ["objective", "epoche"] : ["epoche"],
        score: fr.lexicalOverlap,
        title: fr.kind === "slot4-vs-slot4" ? "Empirical Polarity Contradiction (Slot 4 vs Slot 4)" : "Cross-Silo Ethical/Conceptual Friction (Slot 2 vs Slot 4/5)",
        summary: `Opposite epistemic polarity on overlapping constructs (overlap=${fr.lexicalOverlap}).`,
        atomIdA: fr.atomIdA,
        atomIdB: fr.atomIdB,
        parity: fr.parity,
        temporal: fr.temporal,
      });
    }

    for (const gm of gapMatches) {
      if (gm.status === "persistent-open-frontier" || !gm.findingSourceId) continue;
      discoveryEdges.push({
        edgeId: gm.matchId,
        kind: gm.status === "resolved" ? "gap-resolved" : "gap-partial",
        sourceA: gm.gapSourceId,
        sourceB: gm.findingSourceId,
        isInvisible: gm.isUncited,
        tracks: ["objective", "epoche"],
        score: gm.score,
        title: gm.status === "resolved" ? "Knowledge Gap Resolved (Slot 7 -> Slot 4)" : "Knowledge Gap Partially Resolved (Slot 7 -> Slot 4)",
        summary: `Later Slot 4 finding matches earlier Slot 7 gap (score=${gm.score}, context=${gm.contextAlignment}).`,
        atomIdA: gm.gapAtomId,
        atomIdB: gm.findingAtomId,
        temporalUncertain: gm.temporalUncertain,
      });
    }

    for (const br of swansonBridges) {
      discoveryEdges.push({
        edgeId: br.bridgeId,
        kind: "swanson-abc",
        sourceA: br.sourceA,
        sourceB: br.sourceC,
        isInvisible: true,
        tracks: ["epoche"],
        score: br.score,
        title: `Swanson A-B-C Bridge via "${br.pivotB}"`,
        summary: `"${br.constructA}" <-> "${br.pivotB}" <-> "${br.constructC}" across uncited communities.`,
        constructA: br.constructA,
        pivotB: br.pivotB,
        constructC: br.constructC,
        jingleWarning: br.jingleWarning,
        atomIdA: br.atomIdA,
        atomIdB: br.atomIdC,
      });
    }

    discoveryEdges.sort((a, b) => a.edgeId.localeCompare(b.edgeId));

    const offlineGraph = {
      schema: "tct-offline-graph-v1",
      paperGraph: graphs.paperGraph,
      conceptGraph: graphs.conceptGraph,
      citationPairList: [...graphs.citationPairs].sort(),
      pairSimilarity,
      communities: commRes.communities,
      nodeToCluster: commRes.nodeToCluster,
      modularity: commRes.modularity,
      paperBetweenness,
      conceptBetweenness,
      structuralHoles,
      swansonBridges,
      gapMatches,
      openFrontiers,
      frictionCandidates,
      drift,
      mavericks: mavericks.mavericks,
      sourceMetrics,
      jangleAliases: jingleGuard.jangleAliases,
      jingleWarningCount: Math.floor(jingleGuard.jingleWarnings.size / 2),
      discoveryEdges,
      topConcepts: [...conceptData.concepts.values()]
        .sort((a, b) => b.totalBm25 - a.totalBm25 || a.conceptId.localeCompare(b.conceptId))
        .slice(0, 40)
        .map((c) => ({
          conceptId: c.conceptId,
          displayLabel: c.displayLabel,
          df: c.df,
          totalBm25: Math.round(c.totalBm25 * 1000) / 1000,
          betweenness: conceptBetweenness[c.conceptId] || 0,
        })),
    };

    offlineGraph.reviewer2 = runReviewer2DeterministicAudit(safeCorpus, offlineGraph, opts);
    return offlineGraph;
  }

  // ── 3. Optional Dual-Track LLM Synthesis & Anti-Hallucination Contracts ───

  function isLocalLLM(cfg) {
    if (!cfg || String(cfg.provider || "").toLowerCase() !== "openai") return false;
    const url = String(cfg.baseURL || "").toLowerCase();
    return /^https?:\/\/(?:localhost|\[::1\]|0\.0\.0\.0)(?::\d+)?/i.test(url);
  }

  function formatPromptAtomLine(atom, source) {
    const ck = (source && source.citekey) || atom.citekey || atom.sourceId;
    const yr = (source && source.year) || atom.year || "n.d.";
    const pg = atom.pageLabel ? `p. ${atom.pageLabel}` : "p. ?";
    const mp = (source && source.methodProfile) || {};
    const nStr = mp.sampleN ? `, N=${mp.sampleN}` : "";
    const attr = atom.attributionClass === "prior-literature-claim" ? "prior-work" : "primary";
    return `[${atom.atomId}] src=${atom.sourceId} (@${ck}, ${yr}, ${pg}, slot=${atom.slotNum} "${atom.slotName}", paradigm=${mp.paradigm || "unknown"}, design=${mp.designClass || "unknown"}${nStr}, attr=${attr}): "${atom.verbatimQuote}"`;
  }

  function selectGroundingPacket(corpus, offlineGraph, { llmConfig = null, maxChars = null, includeSlot6ForFriction = true } = {}) {
    const budget = maxChars || (isLocalLLM(llmConfig) ? 14000 : 68000);
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));

    // Priority atom IDs from offline discovery candidates
    const priorityIds = new Set();
    const frictionSources = new Set();
    if (offlineGraph) {
      for (const fr of offlineGraph.frictionCandidates || []) {
        priorityIds.add(fr.atomIdA);
        priorityIds.add(fr.atomIdB);
        frictionSources.add(fr.sourceA);
        frictionSources.add(fr.sourceB);
      }
      for (const gm of offlineGraph.gapMatches || []) {
        priorityIds.add(gm.gapAtomId);
        if (gm.findingAtomId) priorityIds.add(gm.findingAtomId);
      }
      for (const br of offlineGraph.swansonBridges || []) {
        priorityIds.add(br.atomIdA);
        priorityIds.add(br.atomIdC);
      }
    }

    const scored = atoms
      .filter((a) => a && a.verbatimQuote && a.attributionClass !== "prior-literature-claim")
      .map((a) => {
        let prio = 0;
        if (priorityIds.has(a.atomId)) prio += 100;
        if (includeSlot6ForFriction && String(a.slotNum) === "6" && frictionSources.has(a.sourceId)) prio += 80;
        if (a.emphasis === "anchor") prio += 25;
        if (!a.isAiFirstPass) prio += 15;
        if (["4", "5", "7", "2", "6"].includes(String(a.slotNum))) prio += 10;
        return { atom: a, prio };
      })
      .sort((x, y) => y.prio - x.prio || x.atom.atomId.localeCompare(y.atom.atomId));

    const selected = [];
    const lines = [];
    let usedChars = 0;
    for (const item of scored) {
      const line = formatPromptAtomLine(item.atom, srcById.get(item.atom.sourceId));
      if (usedChars + line.length + 1 > budget && selected.length > 0) continue;
      selected.push(item.atom);
      lines.push(line);
      usedChars += line.length + 1;
    }

    return {
      atoms: selected,
      atomIds: new Set(selected.map((a) => a.atomId)),
      packetText: lines.join("\n"),
      usedChars,
      budget,
      truncated: selected.length < scored.length,
    };
  }

  // Track A: Objective-Guided Synthesis Prompt
  function buildTrackASynthesisPrompt({ corpus, offlineGraph, activeProfiles = [], taxonomy = null, llmConfig = null } = {}) {
    const profiles = Array.isArray(activeProfiles)
      ? activeProfiles.filter((p) => p && p.enabled !== false && !p.archived)
      : [];
    const slots = resolveSlotsList(taxonomy || (corpus && corpus.taxonomy));
    const packet = selectGroundingPacket(corpus, offlineGraph, { llmConfig, includeSlot6ForFriction: true });

    const profileText = profiles
      .map((p) => {
        const lenses = (Array.isArray(p.lensEntries) && p.lensEntries.length
          ? p.lensEntries
          : (Array.isArray(p.lenses) ? p.lenses : []).map((l) => (typeof l === "string" ? { name: l, description: "" } : l))
        )
          .map((l) => `  - ${l.name}${l.description ? `: ${l.description}` : ""}`)
          .join("\n");
        return [
          `Profile [${p.id}]: ${p.name}`,
          p.objective ? `Goal: ${p.objective}` : "",
          p.contextBrief ? `Framework Brief: ${p.contextBrief}` : "",
          lenses ? `Lenses:\n${lenses}` : "",
        ]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n");

    const system = [
      "You are a rigorous cross-corpus scholarly synthesis analyst executing Track A (Objective-Guided Synthesis).",
      "STRICT GROUNDING CONTRACT:",
      "1. Every claim in `evidenceMatrix`, `convergences`, `contradictions`, and `thematicScaffolds` MUST cite real `[atm_...]` IDs present in the Verified Epistemic Atoms list below. Ungrounded claims are automatically dropped.",
      "2. STRICT CONCEPT BOUNDARY: Never attribute target-paper constructs to the user's framework, and honestly omit any (source, lens) cell lacking verbatim evidence.",
      "3. For every item in `contradictions`, compare the two papers' Slot 6 Methods (`design`, `paradigm`, `sampleN`) and cite `methodAtomIds` when available to hypothesize WHY they disagree.",
      "4. For `thematicScaffolds`, organize by thematic argument spanning >= 2 distinct papers per section — NEVER paper-by-paper summaries.",
      "5. Respond strictly with valid JSON matching schema `tct-track-a-v1`.",
    ].join("\n");

    const user = [
      "=== ACTIVE RESEARCH OBJECTIVES ===",
      profileText || "(No explicit objectives supplied — synthesize around the corpus taxonomy.)",
      "",
      "=== ACTIVE TAXONOMY SLOTS ===",
      slots.map((s) => `Slot ${s.num} (${s.name}): ${s.label}`).join("\n"),
      "",
      "=== VERIFIED EPISTEMIC ATOMS ===",
      packet.packetText,
    ].join("\n");

    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        evidenceMatrix: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              sourceId: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              stance: { type: "STRING" },
              claim: { type: "STRING" },
              atomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["sourceId", "profileId", "lensName", "stance", "claim", "atomIds"],
          },
        },
        convergences: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              proposition: { type: "STRING" },
              supportingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "profileId", "lensName", "proposition", "supportingAtomIds"],
          },
        },
        contradictions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              profileId: { type: "STRING" },
              lensName: { type: "STRING" },
              tensionTitle: { type: "STRING" },
              clashType: { type: "STRING" },
              sideAClaim: { type: "STRING" },
              sideAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              sideBClaim: { type: "STRING" },
              sideBAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              methodologicalExplanation: { type: "STRING" },
              methodAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "tensionTitle", "sideAClaim", "sideAAtomIds", "sideBClaim", "sideBAtomIds", "methodologicalExplanation"],
          },
        },
        thematicScaffolds: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              profileId: { type: "STRING" },
              sections: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    heading: { type: "STRING" },
                    coreArgument: { type: "STRING" },
                    claims: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          discourseRole: { type: "STRING" },
                          statement: { type: "STRING" },
                          atomIds: { type: "ARRAY", items: { type: "STRING" } },
                        },
                        required: ["discourseRole", "statement", "atomIds"],
                      },
                    },
                  },
                  required: ["heading", "coreArgument", "claims"],
                },
              },
            },
            required: ["profileId", "sections"],
          },
        },
      },
      required: ["evidenceMatrix", "convergences", "contradictions", "thematicScaffolds"],
    };

    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-track-a-v1","evidenceMatrix":[{"sourceId":"src_...","profileId":"prof_...","lensName":"Lens","stance":"supports","claim":"...","atomIds":["atm_..."]}],"convergences":[{"id":"conv_1","profileId":"prof_...","lensName":"Lens","proposition":"...","supportingAtomIds":["atm_1","atm_2","atm_3"]}],"contradictions":[{"id":"clash_1","profileId":"prof_...","lensName":"Lens","tensionTitle":"...","clashType":"direct-empirical","sideAClaim":"...","sideAAtomIds":["atm_1"],"sideBClaim":"...","sideBAtomIds":["atm_2"],"methodologicalExplanation":"...","methodAtomIds":["atm_3"]}],"thematicScaffolds":[{"profileId":"prof_...","sections":[{"heading":"...","coreArgument":"...","claims":[{"discourseRole":"consensus","statement":"...","atomIds":["atm_1","atm_2"]}]}]}]}.';

    return { system, user, schema, jsonExample, packet };
  }

  // Deterministic Lens Saturation & Blind-Spot Scorecard (§3.2.4)
  function computeLensSaturationScorecard(corpus, activeProfiles = [], verifiedEvidenceMatrix = []) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(atoms.map((a) => [a.atomId, a]));

    const profiles = Array.isArray(activeProfiles)
      ? activeProfiles.filter((p) => p && p.enabled !== false && !p.archived)
      : [];

    const rows = [];
    for (const p of profiles) {
      const lenses = Array.isArray(p.lensEntries) && p.lensEntries.length
        ? p.lensEntries.map((l) => l.name)
        : Array.isArray(p.lenses)
        ? p.lenses
        : [];
      for (const lensName of lenses) {
        const workIds = new Set();
        const sourceIds = new Set();
        const slotBreakdown = { blueTheory: 0, greenEmpirical: 0, violetMethods: 0, orangeEthics: 0, magentaGaps: 0 };
        const paradigmBreakdown = { quant: 0, qual: 0, mixed: 0, theoretical: 0, meta: 0 };
        const designCounts = {};
        const matchedAtomIds = new Set();

        for (const cell of verifiedEvidenceMatrix || []) {
          if (cell.profileId === p.id && String(cell.lensName).toLowerCase() === String(lensName).toLowerCase()) {
            const s = srcById.get(cell.sourceId);
            if (s) {
              workIds.add(s.canonicalWorkId);
              sourceIds.add(s.sourceId);
            }
            for (const aid of cell.atomIds || []) matchedAtomIds.add(aid);
          }
        }

        // Also include harvested [!tnt-objective] objectiveLinks matching profile/lens
        for (const a of atoms) {
          const hit = (a.objectiveLinks || []).some(
            (ol) =>
              (ol.profileId === p.id || String(ol.projectTitle).toLowerCase() === String(p.name).toLowerCase()) &&
              String(ol.lensName).toLowerCase() === String(lensName).toLowerCase()
          );
          if (hit) {
            matchedAtomIds.add(a.atomId);
            const s = srcById.get(a.sourceId);
            if (s) {
              workIds.add(s.canonicalWorkId);
              sourceIds.add(s.sourceId);
            }
          }
        }

        for (const aid of matchedAtomIds) {
          const a = atomById.get(aid);
          if (!a) continue;
          if (a.slotNum === "5") slotBreakdown.blueTheory++;
          else if (a.slotNum === "4") slotBreakdown.greenEmpirical++;
          else if (a.slotNum === "6") slotBreakdown.violetMethods++;
          else if (a.slotNum === "2") slotBreakdown.orangeEthics++;
          else if (a.slotNum === "7") slotBreakdown.magentaGaps++;
        }

        for (const sid of sourceIds) {
          const s = srcById.get(sid);
          const mp = (s && s.methodProfile) || {};
          if (mp.paradigm === "quantitative") paradigmBreakdown.quant++;
          else if (mp.paradigm === "qualitative") paradigmBreakdown.qual++;
          else if (mp.paradigm === "mixed") paradigmBreakdown.mixed++;
          else if (mp.paradigm === "meta-synthesis") paradigmBreakdown.meta++;
          else paradigmBreakdown.theoretical++;
          const dc = mp.designClass || "unknown";
          designCounts[dc] = (designCounts[dc] || 0) + 1;
        }

        const distinctWorkCount = workIds.size;
        const maxDesignShare =
          sourceIds.size > 0
            ? Math.max(...Object.values(designCounts)) / sourceIds.size
            : 0;
        const distinctDesigns = Object.keys(designCounts).filter((k) => k !== "unknown").length;

        let status = "thin";
        if (distinctWorkCount === 0) status = "starved";
        else if (slotBreakdown.blueTheory >= 3 && slotBreakdown.greenEmpirical === 0) status = "theory-rich-empirically-starved";
        else if (distinctWorkCount >= 4 && maxDesignShare >= 0.80) status = "method-monoculture";
        else if (distinctWorkCount >= 3 && slotBreakdown.greenEmpirical >= 2 && distinctDesigns >= 2) status = "saturated-balanced";
        else if (distinctWorkCount <= 2) status = "thin";
        else status = "moderate";

        rows.push({
          profileId: p.id,
          profileName: p.name,
          profileColor: validHex(p.color, "#FFD400"),
          lensName,
          distinctWorkCount,
          atomCount: matchedAtomIds.size,
          slotBreakdown,
          paradigmBreakdown,
          status,
        });
      }
    }
    return rows;
  }

  // Deterministic Track A Verification Gate (§3.2)
  function verifyTrackAResponse(rawObj, corpus, activeProfiles = [], offlineGraph = null) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const srcById = new Map(sources.map((s) => [s.sourceId, s]));
    const atomById = new Map(atoms.map((a) => [a.atomId, a]));

    const profiles = Array.isArray(activeProfiles) ? activeProfiles : [];
    const validProfileLenses = new Map();
    for (const p of profiles) {
      if (!p) continue;
      const lensSet = new Set(
        (Array.isArray(p.lensEntries) && p.lensEntries.length
          ? p.lensEntries.map((l) => l.name)
          : Array.isArray(p.lenses)
          ? p.lenses
          : []
        ).map((x) => String(x).toLowerCase())
      );
      validProfileLenses.set(p.id, lensSet);
    }

    let droppedCells = 0;
    let droppedConvergences = 0;
    let droppedContradictions = 0;
    let droppedScaffoldClaims = 0;

    // 1. Evidence Matrix Gate
    const evidenceMatrix = [];
    for (const cell of Array.isArray(obj.evidenceMatrix) ? obj.evidenceMatrix : []) {
      if (!cell || !cell.sourceId || !srcById.has(cell.sourceId)) {
        droppedCells++;
        continue;
      }
      if (validProfileLenses.size > 0) {
        const lSet = validProfileLenses.get(cell.profileId);
        if (!lSet || (lSet.size > 0 && !lSet.has(String(cell.lensName || "").toLowerCase()))) {
          droppedCells++;
          continue;
        }
      }
      const validIds = (Array.isArray(cell.atomIds) ? cell.atomIds : []).filter((aid) => {
        const a = atomById.get(aid);
        return a && a.sourceId === cell.sourceId && a.attributionClass !== "prior-literature-claim";
      });
      if (!validIds.length) {
        droppedCells++;
        continue;
      }
      evidenceMatrix.push(Object.assign({}, cell, { atomIds: [...new Set(validIds)] }));
    }

    // 2. Convergence Gate + N_eff Single-Lab Warning + Deterministic Method Diversity
    const convergences = [];
    const minWorksReq = sources.length >= 5 ? 3 : 2;
    for (const conv of Array.isArray(obj.convergences) ? obj.convergences : []) {
      if (!conv) continue;
      const validAtoms = (Array.isArray(conv.supportingAtomIds) ? conv.supportingAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const distinctWorkIds = new Set(validAtoms.map((a) => a.canonicalWorkId));
      if (distinctWorkIds.size < minWorksReq) {
        droppedConvergences++;
        continue;
      }
      const distinctSourceIds = [...new Set(validAtoms.map((a) => a.sourceId))];
      const nEff = countIndependentAuthorGroups(distinctSourceIds, srcById);
      const designSet = new Set(
        distinctSourceIds.map((sid) => srcById.get(sid)?.methodProfile?.designClass || "unknown").filter((x) => x !== "unknown")
      );
      const methodDiversity = designSet.size >= 2 ? "heterogeneous" : "monoculture";
      convergences.push(
        Object.assign({}, conv, {
          supportingAtomIds: [...new Set(validAtoms.map((a) => a.atomId))],
          distinctWorkCount: distinctWorkIds.size,
          effectiveIndependentSources: nEff,
          singleLabWarning: distinctWorkIds.size >= 3 && nEff < 3,
          provisionalSmallCorpus: sources.length < 5,
          methodDiversity,
          methodSummary: [...designSet].sort().join(", ") || "unspecified",
        })
      );
    }

    // 3. Contradiction & Slot 6 Methods Gate
    const contradictions = [];
    for (const cl of Array.isArray(obj.contradictions) ? obj.contradictions : []) {
      if (!cl) continue;
      const sideAAtoms = (Array.isArray(cl.sideAAtomIds) ? cl.sideAAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const sideBAtoms = (Array.isArray(cl.sideBAtomIds) ? cl.sideBAtomIds : [])
        .map((id) => atomById.get(id))
        .filter((a) => a && a.attributionClass !== "prior-literature-claim");
      const worksA = new Set(sideAAtoms.map((a) => a.canonicalWorkId));
      const worksB = new Set(sideBAtoms.map((a) => a.canonicalWorkId));
      let overlap = false;
      for (const w of worksA) if (worksB.has(w)) overlap = true;
      if (!sideAAtoms.length || !sideBAtoms.length || overlap) {
        droppedContradictions++;
        continue;
      }
      const validMethIds = (Array.isArray(cl.methodAtomIds) ? cl.methodAtomIds : []).filter((id) => {
        const a = atomById.get(id);
        return a && (String(a.slotNum) === "6" || String(a.secondarySlotNum) === "6");
      });
      const srcA = srcById.get(sideAAtoms[0].sourceId);
      const srcB = srcById.get(sideBAtoms[0].sourceId);
      const parity = evaluateMethodologicalParity(srcA, srcB);
      const temporal = enforceTemporalCoherenceGuard(srcA, srcB, offlineGraph && offlineGraph.drift);
      contradictions.push(
        Object.assign({}, cl, {
          sideAAtomIds: [...new Set(sideAAtoms.map((a) => a.atomId))],
          sideBAtomIds: [...new Set(sideBAtoms.map((a) => a.atomId))],
          methodAtomIds: [...new Set(validMethIds)],
          sideAMethodProfile: srcA ? Object.assign({ year: srcA.year }, srcA.methodProfile) : null,
          sideBMethodProfile: srcB ? Object.assign({ year: srcB.year }, srcB.methodProfile) : null,
          asymmetryFlag: parity.asymmetryFlag,
          parity,
          temporalCaution: temporal.temporalCaution,
          temporal,
        })
      );
    }

    // 4. Thematic Scaffold Gate (must span >= 2 distinct canonical works per section)
    const thematicScaffolds = [];
    for (const sc of Array.isArray(obj.thematicScaffolds) ? obj.thematicScaffolds : []) {
      if (!sc || !Array.isArray(sc.sections)) continue;
      const validSections = [];
      for (const sec of sc.sections) {
        if (!sec || !Array.isArray(sec.claims)) continue;
        const keptClaims = [];
        const sectionWorks = new Set();
        for (const c of sec.claims) {
          const validIds = (Array.isArray(c && c.atomIds) ? c.atomIds : []).filter((id) => atomById.has(id));
          if (!validIds.length) {
            droppedScaffoldClaims++;
            continue;
          }
          for (const id of validIds) sectionWorks.add(atomById.get(id).canonicalWorkId);
          keptClaims.push(Object.assign({}, c, { atomIds: [...new Set(validIds)] }));
        }
        if (keptClaims.length && sectionWorks.size >= 2) {
          validSections.push(Object.assign({}, sec, { claims: keptClaims, distinctWorkCount: sectionWorks.size }));
        } else {
          droppedScaffoldClaims += keptClaims.length;
        }
      }
      if (validSections.length) {
        thematicScaffolds.push(Object.assign({}, sc, { sections: validSections }));
      }
    }

    const lensSaturation = computeLensSaturationScorecard(corpus, activeProfiles, evidenceMatrix);

    return {
      schema: "tct-track-a-v1",
      evidenceMatrix,
      convergences,
      contradictions,
      thematicScaffolds,
      lensSaturation,
      diagnostics: {
        droppedCells,
        droppedConvergences,
        droppedContradictions,
        droppedScaffoldClaims,
      },
    };
  }

  // ── Track B: Epoché / Blind-Spot Mode Firewall & Hard >= 2 Cross-Work Gate ─

  function stripObjectivesForEpoche(corpus) {
    const src = corpus || { sources: [], atoms: [] };
    const sanitizedSources = (Array.isArray(src.sources) ? src.sources : []).map((s) =>
      Object.assign({}, s, {
        takeaways: (s.takeaways || []).filter((t) => !/objective|why it matters/i.test(String(t.text || ""))),
      })
    );
    const sanitizedAtoms = (Array.isArray(src.atoms) ? src.atoms : []).map((a) =>
      Object.assign({}, a, {
        objectiveTags: [],
        objectiveLinks: [],
      })
    );
    return {
      schema: src.schema || SCHEMA_VERSION,
      scopeLabel: src.scopeLabel || "Corpus",
      taxonomy: src.taxonomy || { slots: DEFAULT_SLOTS },
      sources: sanitizedSources,
      atoms: sanitizedAtoms,
    };
  }

  function buildTrackBEpochePrompt(params = {}) {
    // Hard Anti-Confirmation-Bias Code Invariant (Spec §3.3)
    const hasForbiddenObjectives =
      (Array.isArray(params.activeProfiles) && params.activeProfiles.length > 0) ||
      (Array.isArray(params.researchProfiles) && params.researchProfiles.length > 0) ||
      (Array.isArray(params.objectives) && params.objectives.length > 0) ||
      (params.methodologyPack && Array.isArray(params.methodologyPack.objectives) && params.methodologyPack.objectives.length > 0);
    if (hasForbiddenObjectives) {
      throw new TypeError("Epoché violation: Research Objectives must not be passed to Track B");
    }

    const sanitized = params.sanitizedAtoms && params.sanitizedSources
      ? {
          sources: params.sanitizedSources,
          atoms: params.sanitizedAtoms.map((a) => Object.assign({}, a, { objectiveTags: [], objectiveLinks: [] })),
          taxonomy: params.taxonomy || { slots: DEFAULT_SLOTS },
        }
      : stripObjectivesForEpoche(params.corpus || { sources: [], atoms: [] });

    const offlineGraph = params.offlineGraph || {};
    const packet = selectGroundingPacket(sanitized, offlineGraph, {
      llmConfig: params.llmConfig,
      includeSlot6ForFriction: true,
    });

    const topoHints = [
      `Swanson A-B-C Candidates: ${(offlineGraph.swansonBridges || []).slice(0, 6).map((b) => `${b.constructA} <-> [${b.pivotB}] <-> ${b.constructC} (${b.atomIdA}, ${b.atomIdC})`).join("; ") || "none"}`,
      `Gap->Finding Candidates: ${(offlineGraph.gapMatches || []).filter((g) => g.status !== "persistent-open-frontier").slice(0, 6).map((g) => `${g.gapAtomId} -> ${g.findingAtomId} (${g.status})`).join("; ") || "none"}`,
      `Cross-Silo Friction Candidates: ${(offlineGraph.frictionCandidates || []).slice(0, 6).map((f) => `${f.kind}: ${f.atomIdA} vs ${f.atomIdB}`).join("; ") || "none"}`,
      `Maverick Outliers: ${(offlineGraph.mavericks || []).map((m) => m.sourceId).join(", ") || "none"}`,
    ].join("\n");

    const system = [
      "You are an inductive cross-silo discovery engine practicing phenomenological Epoché (strictly bracketing any external hypotheses or user objectives).",
      "HARD GROUNDING CONTRACT:",
      "1. Every discovery across ALL FOUR arrays MUST cite >= 2 valid `[atm_...]` IDs from >= 2 DISTINCT papers (`canonicalWorkId`). Any insight with < 2 cross-paper atoms is unconditionally dropped.",
      "2. Prioritize uncited cross-cluster discoveries: (a) Swanson A-B-C Emergent Bridge Hypotheses, (b) Cross-Silo Dialectical Tensions (especially Slot 4 vs Slot 4 and Slot 2 Ethics/Conflict vs Slot 4/5), (c) Gap->Finding verdicts, and (d) Unclaimed Emergent Corpus Theses.",
      "3. Respond strictly with valid JSON matching schema `tct-track-b-v1`.",
    ].join("\n");

    const user = [
      "=== OFFLINE TOPOLOGICAL CANDIDATES ===",
      topoHints,
      "",
      "=== OBJECTIVE-STRIPPED VERIFIED EPISTEMIC ATOMS ===",
      packet.packetText,
    ].join("\n");

    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        emergentBridgeHypotheses: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              title: { type: "STRING" },
              constructA: { type: "STRING" },
              pivotMechanismB: { type: "STRING" },
              constructC: { type: "STRING" },
              hypothesis: { type: "STRING" },
              clusterAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              clusterCAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "title", "constructA", "pivotMechanismB", "constructC", "hypothesis", "clusterAAtomIds", "clusterCAtomIds"],
          },
        },
        dialecticalTensions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              dialecticKind: { type: "STRING" },
              title: { type: "STRING" },
              thesisSideA: { type: "STRING" },
              sideAAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              antithesisSideB: { type: "STRING" },
              sideBAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              emergentSynthesis: { type: "STRING" },
            },
            required: ["id", "title", "thesisSideA", "sideAAtomIds", "antithesisSideB", "sideBAtomIds", "emergentSynthesis"],
          },
        },
        gapFrontierVerdicts: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              status: { type: "STRING" },
              summary: { type: "STRING" },
              gapAtomIds: { type: "ARRAY", items: { type: "STRING" } },
              findingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "status", "summary", "gapAtomIds", "findingAtomIds"],
          },
        },
        unclaimedTheses: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              title: { type: "STRING" },
              claim: { type: "STRING" },
              groundingAtomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "title", "claim", "groundingAtomIds"],
          },
        },
      },
      required: ["emergentBridgeHypotheses", "dialecticalTensions", "gapFrontierVerdicts", "unclaimedTheses"],
    };

    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-track-b-v1","emergentBridgeHypotheses":[{"id":"br_1","title":"...","constructA":"...","pivotMechanismB":"...","constructC":"...","hypothesis":"...","clusterAAtomIds":["atm_1"],"clusterCAtomIds":["atm_2"]}],"dialecticalTensions":[{"id":"dt_1","dialecticKind":"slot2-vs-slot4","title":"...","thesisSideA":"...","sideAAtomIds":["atm_1"],"antithesisSideB":"...","sideBAtomIds":["atm_2"],"emergentSynthesis":"..."}],"gapFrontierVerdicts":[{"id":"gf_1","status":"partially-resolved","summary":"...","gapAtomIds":["atm_1"],"findingAtomIds":["atm_2"]}],"unclaimedTheses":[{"id":"ut_1","title":"...","claim":"...","groundingAtomIds":["atm_1","atm_2"]}]}.';

    return { system, user, schema, jsonExample, packet };
  }

  function enforceCrossWorkAtomGate(groups, verifiedAtomMap, { requireDisjointSides = false } = {}) {
    const resolvedGroups = groups.map((ids) =>
      [...new Set((Array.isArray(ids) ? ids : []).filter((id) => verifiedAtomMap.has(id)))].map((id) => verifiedAtomMap.get(id))
    );
    const allAtoms = resolvedGroups.flat();
    const allWorks = new Set(allAtoms.map((a) => a.canonicalWorkId));
    if (allAtoms.length < 2 || allWorks.size < 2) {
      return { ok: false, resolvedGroups };
    }
    if (requireDisjointSides && resolvedGroups.length >= 2) {
      if (resolvedGroups[0].length < 1 || resolvedGroups[1].length < 1) {
        return { ok: false, resolvedGroups };
      }
      const wA = new Set(resolvedGroups[0].map((a) => a.canonicalWorkId));
      const wB = new Set(resolvedGroups[1].map((a) => a.canonicalWorkId));
      for (const w of wA) {
        if (wB.has(w)) return { ok: false, resolvedGroups };
      }
    }
    return { ok: true, resolvedGroups };
  }

  function verifyTrackBResponse(rawObj, corpus, offlineGraph = null) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const atoms = Array.isArray(corpus && corpus.atoms) ? corpus.atoms : [];
    const verifiedAtomMap = new Map(atoms.map((a) => [a.atomId, a]));
    const citationPairs = new Set((offlineGraph && offlineGraph.citationPairList) || []);

    let droppedUngroundedCount = 0;

    // 1. Emergent Bridge Hypotheses
    const emergentBridgeHypotheses = [];
    for (const br of Array.isArray(obj.emergentBridgeHypotheses) ? obj.emergentBridgeHypotheses : []) {
      if (!br) continue;
      const gate = enforceCrossWorkAtomGate([br.clusterAAtomIds, br.clusterCAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      const [atomsA, atomsC] = gate.resolvedGroups;
      let anyCited = false;
      for (const a of atomsA) {
        for (const c of atomsC) {
          if (citationPairs.has(`${a.sourceId}|${c.sourceId}`)) anyCited = true;
        }
      }
      emergentBridgeHypotheses.push(
        Object.assign({}, br, {
          clusterAAtomIds: atomsA.map((a) => a.atomId),
          clusterCAtomIds: atomsC.map((a) => a.atomId),
          isTrulyUncited: !anyCited,
          bridgeKind: anyCited ? "cited-extension" : "swanson-abc",
        })
      );
    }

    // 2. Dialectical Tensions
    const dialecticalTensions = [];
    for (const dt of Array.isArray(obj.dialecticalTensions) ? obj.dialecticalTensions : []) {
      if (!dt) continue;
      const gate = enforceCrossWorkAtomGate([dt.sideAAtomIds, dt.sideBAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      const [atomsA, atomsB] = gate.resolvedGroups;
      const slotsA = new Set(atomsA.map((a) => String(a.slotNum)));
      const slotsB = new Set(atomsB.map((a) => String(a.slotNum)));
      let verifiedDialecticKind = "cross-slot-tension";
      if (slotsA.has("4") && slotsB.has("4")) verifiedDialecticKind = "slot4-vs-slot4";
      else if ((slotsA.has("2") && slotsB.has("5")) || (slotsB.has("2") && slotsA.has("5"))) verifiedDialecticKind = "slot2-vs-slot5";
      else if ((slotsA.has("2") && slotsB.has("4")) || (slotsB.has("2") && slotsA.has("4"))) verifiedDialecticKind = "slot2-vs-slot4";

      dialecticalTensions.push(
        Object.assign({}, dt, {
          sideAAtomIds: atomsA.map((a) => a.atomId),
          sideBAtomIds: atomsB.map((a) => a.atomId),
          verifiedDialecticKind,
        })
      );
    }

    // 3. Gap Frontier Verdicts
    const gapFrontierVerdicts = [];
    for (const gf of Array.isArray(obj.gapFrontierVerdicts) ? obj.gapFrontierVerdicts : []) {
      if (!gf) continue;
      const isOpen = String(gf.status || "").toLowerCase().includes("open");
      const gate = isOpen
        ? enforceCrossWorkAtomGate([gf.gapAtomIds], verifiedAtomMap, { requireDisjointSides: false })
        : enforceCrossWorkAtomGate([gf.gapAtomIds, gf.findingAtomIds], verifiedAtomMap, { requireDisjointSides: true });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      gapFrontierVerdicts.push(
        Object.assign({}, gf, {
          gapAtomIds: gate.resolvedGroups[0].map((a) => a.atomId),
          findingAtomIds: (gate.resolvedGroups[1] || []).map((a) => a.atomId),
        })
      );
    }

    // 4. Unclaimed Theses
    const unclaimedTheses = [];
    for (const ut of Array.isArray(obj.unclaimedTheses) ? obj.unclaimedTheses : []) {
      if (!ut) continue;
      const gate = enforceCrossWorkAtomGate([ut.groundingAtomIds], verifiedAtomMap, { requireDisjointSides: false });
      if (!gate.ok) {
        droppedUngroundedCount++;
        continue;
      }
      unclaimedTheses.push(
        Object.assign({}, ut, {
          groundingAtomIds: gate.resolvedGroups[0].map((a) => a.atomId),
        })
      );
    }

    return {
      schema: "tct-track-b-v1",
      emergentBridgeHypotheses,
      dialecticalTensions,
      gapFrontierVerdicts,
      unclaimedTheses,
      diagnostics: {
        droppedUngroundedCount,
      },
    };
  }

  // Reviewer #2 Optional Hostile Referee Prompt & Verifier
  function buildReviewer2Prompt({ corpus, offlineGraph, llmConfig = null } = {}) {
    const det = (offlineGraph && offlineGraph.reviewer2) || runReviewer2DeterministicAudit(corpus, offlineGraph);
    const packet = selectGroundingPacket(corpus, offlineGraph, { llmConfig, maxChars: isLocalLLM(llmConfig) ? 10000 : 28000 });
    const system = [
      "You are 'Reviewer #2' — a razor-sharp, fair but relentless scholarly methodology referee preparing a doctoral candidate or grant PI for defense.",
      "Produce exactly 3 pointed Defense / Peer-Review Questions strictly grounded in >= 1 real `[atm_...]` ID from the corpus below, each paired with a concrete Manuscript Fortification Action.",
      "Respond ONLY with valid JSON matching schema `tct-reviewer2-v1`.",
    ].join("\n");
    const user = [
      "=== DETERMINISTIC 6-METRIC AUDIT ===",
      det.metrics.map((m) => `- [${m.severity.toUpperCase()}] ${m.name} (${m.value}): ${m.commentary}`).join("\n"),
      "",
      "=== REPRESENTATIVE VERIFIED ATOMS ===",
      packet.packetText,
    ].join("\n");
    const schema = {
      type: "OBJECT",
      properties: {
        schema: { type: "STRING" },
        overallVerdict: { type: "STRING" },
        questions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              severity: { type: "STRING" },
              question: { type: "STRING" },
              fortificationAction: { type: "STRING" },
              atomIds: { type: "ARRAY", items: { type: "STRING" } },
            },
            required: ["id", "severity", "question", "fortificationAction", "atomIds"],
          },
        },
      },
      required: ["overallVerdict", "questions"],
    };
    const jsonExample =
      'Respond ONLY with valid JSON: {"schema":"tct-reviewer2-v1","overallVerdict":"Major Revisions","questions":[{"id":"r2_1","severity":"fatal","question":"...","fortificationAction":"...","atomIds":["atm_..."]}]}.';
    return { system, user, schema, jsonExample, deterministicAudit: det };
  }

  function verifyReviewer2Response(rawObj, corpus) {
    const obj = typeof rawObj === "string" ? parseConstellationJson(rawObj) : rawObj || {};
    const atomSet = new Set((Array.isArray(corpus && corpus.atoms) ? corpus.atoms : []).map((a) => a.atomId));
    let droppedCount = 0;
    const questions = [];
    for (const q of Array.isArray(obj.questions) ? obj.questions : []) {
      if (!q || !q.question) continue;
      const validIds = [...new Set((Array.isArray(q.atomIds) ? q.atomIds : []).filter((id) => atomSet.has(id)))];
      if (!validIds.length) {
        droppedCount++;
        continue;
      }
      questions.push(Object.assign({}, q, { atomIds: validIds }));
    }
    return {
      schema: "tct-reviewer2-v1",
      overallVerdict: String(obj.overallVerdict || "Major Revisions"),
      questions,
      diagnostics: { droppedCount },
    };
  }

  // ── Pure-JS BYOK / Local Ollama LLM Caller (Zero fetch, Injected http) ────

  function redactKey(text, apiKey) {
    let out = String(text || "");
    if (apiKey && String(apiKey).length >= 4) out = out.split(String(apiKey)).join("[REDACTED]");
    return out;
  }

  function parseConstellationJson(rawText) {
    let s = String(rawText || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    const fence = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(s);
    if (fence) s = fence[1].trim();
    else if (/^```(?:json)?\s*/i.test(s)) s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const first = s.indexOf("{");
    const last = s.lastIndexOf("}");
    if (first === -1 || last === -1 || last < first) {
      throw new Error("No JSON object found in LLM response");
    }
    return JSON.parse(s.slice(first, last + 1));
  }

  async function callLLM(cfg, prompt, http) {
    if (typeof http !== "function") throw new Error("http adapter is required");
    const provider = String((cfg && cfg.provider) || "gemini").toLowerCase();
    let req;
    if (provider === "anthropic") {
      const base = String(cfg.baseURL || "https://api.anthropic.com").trim().replace(/\/+$/, "");
      req = {
        url: /\/v1\/messages$/i.test(base) ? base : `${base}/v1/messages`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": String(cfg.apiKey || ""),
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: String(cfg.model || "claude-sonnet-5-5").trim(),
          max_tokens: 16384,
          system: `${prompt.system}\n\n${prompt.jsonExample || ""}`,
          messages: [{ role: "user", content: prompt.user }],
        }),
      };
    } else if (provider === "openai") {
      const base = String(cfg.baseURL || "http://localhost:11434/v1").trim().replace(/\/+$/, "");
      const headers = { "Content-Type": "application/json" };
      if (cfg.apiKey && String(cfg.apiKey).trim()) headers.Authorization = `Bearer ${String(cfg.apiKey).trim()}`;
      const bodyObj = {
        model: String(cfg.model || "qwen2.5:7b").trim(),
        temperature: 0.2,
        messages: [
          { role: "system", content: `${prompt.system}\n\n${prompt.jsonExample || ""}` },
          { role: "user", content: prompt.user },
        ],
      };
      if (cfg.jsonMode !== false) bodyObj.response_format = { type: "json_object" };
      req = { url: `${base}/chat/completions`, method: "POST", headers, body: JSON.stringify(bodyObj) };
    } else {
      const model = encodeURIComponent(String(cfg.model || "gemini-3.8-flash").trim());
      req = {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": String(cfg.apiKey || ""),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt.system }] },
          contents: [{ role: "user", parts: [{ text: prompt.user }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 32768,
            responseMimeType: "application/json",
            responseSchema: prompt.schema,
          },
        }),
      };
    }

    let res = await http(Object.assign({ responseType: "text" }, req));
    let status = res && typeof res.status === "number" ? res.status : 0;
    let parsed = res && res.json ? res.json : null;
    if (!parsed && res && typeof res.text === "string") {
      try { parsed = JSON.parse(res.text); } catch (_) { parsed = null; }
    }
    if (status === 400 || status === 422) {
      const errTxt = (parsed && parsed.error && (parsed.error.message || JSON.stringify(parsed.error))) || (res && res.text) || "";
      if (/temperature/i.test(errTxt) && /(deprecat|unsupport|not\s+support|does\s+not\s+support|invalid|unrecognized|not\s+allowed|forbidden)/i.test(errTxt)) {
        try {
          const obj = JSON.parse(req.body);
          let changed = false;
          if (obj && Object.prototype.hasOwnProperty.call(obj, "temperature")) { delete obj.temperature; changed = true; }
          if (obj && obj.generationConfig && Object.prototype.hasOwnProperty.call(obj.generationConfig, "temperature")) { delete obj.generationConfig.temperature; changed = true; }
          if (changed) {
            req.body = JSON.stringify(obj);
            res = await http(Object.assign({ responseType: "text" }, req));
            status = res && typeof res.status === "number" ? res.status : 0;
            parsed = res && res.json ? res.json : null;
            if (!parsed && res && typeof res.text === "string") {
              try { parsed = JSON.parse(res.text); } catch (_) { parsed = null; }
            }
          }
        } catch (_) {}
      }
    }
    if (status < 200 || status >= 300) {
      const msg = (parsed && parsed.error && (parsed.error.message || JSON.stringify(parsed.error))) || `HTTP ${status}`;
      throw new Error(`LLM request failed (${status}): ${redactKey(msg, cfg && cfg.apiKey)}`);
    }
    if (provider === "anthropic") {
      const blocks = (parsed && parsed.content) || [];
      return blocks.filter((b) => b && b.type === "text").map((b) => b.text).join("").trim();
    }
    if (provider === "openai") {
      return (parsed && parsed.choices && parsed.choices[0] && parsed.choices[0].message && parsed.choices[0].message.content || "").trim();
    }
    const parts = (parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts) || [];
    const nonThought = parts.filter((p) => p && !p.thought && typeof p.text === "string");
    return (nonThought.length ? nonThought : parts).map((p) => p.text || "").join("").trim();
  }

  // ── 4. Bundled 60-Second In-Memory CC-BY Starter Pack Demo Corpus ─────────

  function buildStarterDemoCorpus() {
    const profiles = [
      {
        id: "prof_trust_triad",
        name: "Trustworthy AI Triad",
        enabled: true,
        archived: false,
        color: "#FFD400",
        objective: "Evaluate how Ability, Benevolence, and Integrity mechanisms shape calibrated reliance in Human-AI decision systems.",
        contextBrief: "Partitions Human-AI trust into verifiable system integrity, institutional accountability, and user calibration cues.",
        lensEntries: [
          { name: "Verifiable Provenance & Integrity", description: "Inspectable source-level audit trails and evidence cues." },
          { name: "Organizational Governance", description: "Institutional accountability norms and recruiting/clinical oversight." },
        ],
        lenses: ["Verifiable Provenance & Integrity", "Organizational Governance"],
      },
      {
        id: "prof_reliance_gov",
        name: "Decision Reliance, Bias & Governance",
        enabled: true,
        archived: false,
        color: "#2EA8E5",
        objective: "Compare empirical evidence on post-hoc explanation efficacy, automation bias, and cognitive forcing interventions.",
        contextBrief: "Examines why persuasive textual explanations can diverge from verifiable provenance audits.",
        lensEntries: [
          { name: "Automation Bias & Over-Reliance", description: "Conditions under which users defer uncritically to erroneous AI." },
          { name: "Explanation Efficacy", description: "Empirical effect of textual rationales on decision accuracy." },
        ],
        lenses: ["Automation Bias & Over-Reliance", "Explanation Efficacy"],
      },
    ];

    const markdownNotes = [
      {
        path: "_Demo/Human_AI_Trust/@li2024triad.md",
        content: [
          "---",
          'title: "The Trustworthy AI Triad: Ability, Benevolence, and Integrity in Institutional Systems"',
          'citekey: "li2024triad"',
          'doi: "10.1145/3613904.3641001"',
          'authors: ["Li, W.", "Chen, Y.", "Kramer, R."]',
          "year: 2024",
          'venue: "Proceedings of CHI 2024"',
          'zotero_key: "DEMO0001"',
          "---",
          "Cites @lacroux2022recruiting on institutional recruiting trust.",
          "> [!tnt-5] Blue — Framework",
          '> - "Transparency alone fails to produce calibrated reliance unless users can inspect verifiable provenance cues." — [p. 7](zotero://open-pdf/library/items/PDF00001?page=7&annotation=ANN001) ^tct-li01',
          '> - "Organizational governance requires auditable evidence trails that separate institutional accountability from interface persuasion." — [p. 10](zotero://open-pdf/library/items/PDF00001?page=10&annotation=ANN002) ^tct-li02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "We conducted a conceptual theoretical framework synthesis across institutional governance literature and sociotechnical auditing models." — [p. 4](zotero://open-pdf/library/items/PDF00001?page=4&annotation=ANN003) ^tct-li03',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future research must examine whether longitudinal institutional oversight sustains verifiable provenance auditing in live organizations." — [p. 18](zotero://open-pdf/library/items/PDF00001?page=18&annotation=ANN004) ^tct-li04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Verifiable Provenance & Integrity:** Predicts inspectable provenance cues drive calibrated reliance (p. 7).",
          "> - **Organizational Governance:** Links auditable trails to institutional accountability (p. 10).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@kozak2024explanations.md",
        content: [
          "---",
          'title: "Explanations and Over-Reliance in Human-AI Decision-Making"',
          'citekey: "kozak2024explanations"',
          'doi: "10.1145/3613904.3642001"',
          'authors: ["Kozak, M.", "Fel, T."]',
          "year: 2024",
          'venue: "Proceedings of CHI 2024"',
          'zotero_key: "DEMO0002"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Participants receiving fluent textual explanations accepted erroneous AI outputs 29% more frequently than the no-rationale control, degrading accuracy under subtle errors." — [p. 11](zotero://open-pdf/library/items/PDF00002?page=11&annotation=ANN005) ^tct-kz01',
          ">   - *[AI] Quantifies automation bias amplification under fluent LLM rationales.*",
          '> - "Persuasive post-hoc textual explanations increased blind deference and automation bias across complex classification tasks." — [p. 13](zotero://open-pdf/library/items/PDF00002?page=13&annotation=ANN006) ^tct-kz02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "We ran a randomized controlled experiment (N=312 participants) comparing fluent LLM prose rationales against a no-rationale control." — [p. 6](zotero://open-pdf/library/items/PDF00002?page=6&annotation=ANN007) ^tct-kz03',
          "> [!tnt-2] Orange — Ethics & Doubt",
          '> - "Our laboratory benchmark focused on single-shot classification tasks without domain-expert accountability or team review." — [p. 15](zotero://open-pdf/library/items/PDF00002?page=15&annotation=ANN008) ^tct-kz04',
          "> [!tnt-objective] 🎯 Why It Matters — Decision Reliance, Bias & Governance",
          "> - **Automation Bias & Over-Reliance:** Fluent prose rationales amplify erroneous deference by 29% (p. 11).",
          "> - **Explanation Efficacy:** Post-hoc textual explanations degrade error detection under subtle faults (p. 13).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@lacroux2022recruiting.md",
        content: [
          "---",
          'title: "Algorithmic Recruiting Bias and High-Stakes Hiring Aversion"',
          'citekey: "lacroux2022recruiting"',
          'doi: "10.1016/j.chb.2022.107412"',
          'authors: ["Lacroux, A.", "Martin-Lacroux, C."]',
          "year: 2022",
          'venue: "Computers in Human Behavior"',
          'zotero_key: "DEMO0003"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Recruiters displayed persistent algorithmic aversion when opaque scoring models lacked verifiable institutional audit cues." — [p. 11](zotero://open-pdf/library/items/PDF00003?page=11&annotation=ANN009) ^tct-lc01',
          "> [!tnt-2] Orange — Ethics & Conflict",
          '> - "Opaque hiring automation risks entrenching demographic bias while obscuring moral accountability from human reviewers." — [p. 13](zotero://open-pdf/library/items/PDF00003?page=13&annotation=ANN010) ^tct-lc02',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future work must test whether verifiable source-level audit trails restore appropriate reliance and reduce automation bias in decision workflows." — [p. 16](zotero://open-pdf/library/items/PDF00003?page=16&annotation=ANN011) ^tct-lc03',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Field survey and controlled vignette study of 184 professional HR recruiters evaluating candidate dossiers." — [p. 5](zotero://open-pdf/library/items/PDF00003?page=5&annotation=ANN012) ^tct-lc04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Organizational Governance:** Calls for verifiable source-level audit trails in high-stakes recruiting (p. 16).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@chen2025provenance.md",
        content: [
          "---",
          'title: "Source-Locked UI Audits: Click-to-Highlight Verbatim Provenance Cuts Automation Bias"',
          'citekey: "chen2025provenance"',
          'doi: "10.1145/3706598.3713209"',
          'authors: ["Chen, D.", "Patel, S."]',
          "year: 2025",
          'venue: "Proceedings of CHI 2025"',
          'zotero_key: "DEMO0004"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Verifiable source-level audit trails with click-to-source verbatim provenance reduced automation bias from 38% to 14% while raising accurate overrides and calibrated reliance." — [p. 9](zotero://open-pdf/library/items/PDF00004?page=9&annotation=ANN013) ^tct-cp01',
          '> - "Post-exposure calibration friction enabled by verbatim provenance inspection prevented erroneous acceptance without slowing document review." — [p. 11](zotero://open-pdf/library/items/PDF00004?page=11&annotation=ANN014) ^tct-cp02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Between-subjects controlled experiment (N=240 participants) comparing verbatim click-to-source highlight UI against plain summary cards." — [p. 5](zotero://open-pdf/library/items/PDF00004?page=5&annotation=ANN015) ^tct-cp03',
          "> [!tnt-5] Blue — Framework",
          '> - "Calibration friction (also termed verification micro-friction) anchors post-AI override decisions to inspectable primary text." — [p. 3](zotero://open-pdf/library/items/PDF00004?page=3&annotation=ANN016) ^tct-cp04',
          "> [!tnt-objective] 🎯 Why It Matters — Trustworthy AI Triad",
          "> - **Verifiable Provenance & Integrity:** Empirically confirms click-to-source provenance reduces automation bias from 38% to 14% (p. 9).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@morales2025clinical.md",
        content: [
          "---",
          'title: "Clinical Cognitive Forcing Protocols Prevent Diagnostic Anchoring Drift"',
          'citekey: "morales2025clinical"',
          'doi: "10.1038/s41746-025-01188-4"',
          'authors: ["Morales, R.", "Alvarez, E.", "Tan, K."]',
          "year: 2025",
          'venue: "npj Digital Medicine"',
          'zotero_key: "DEMO0005"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Introducing a 4-second pre-AI independent hypothesis prompt created productive calibration friction that eliminated diagnostic anchoring drift across senior and junior radiologists." — [p. 5](zotero://open-pdf/library/items/PDF00005?page=5&annotation=ANN017) ^tct-mr01',
          '> - "Pre-commitment cognitive forcing cards improved diagnostic override accuracy on rare thoracic anomalies by 22%." — [p. 7](zotero://open-pdf/library/items/PDF00005?page=7&annotation=ANN018) ^tct-mr02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Prospective randomized controlled clinical experiment (N=168 radiologists) across three academic medical centers." — [p. 3](zotero://open-pdf/library/items/PDF00005?page=3&annotation=ANN019) ^tct-mr03',
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@keller2023friction.md",
        content: [
          "---",
          'title: "Epistemic Friction and Moral Accountability in Seamless Interfaces"',
          'citekey: "keller2023friction"',
          'doi: "10.1007/s13347-023-00611-2"',
          'authors: ["Keller, H."]',
          "year: 2023",
          'venue: "Philosophy & Technology"',
          'zotero_key: "DEMO0006"',
          "---",
          "> [!tnt-2] Orange — Ethics & Conflict",
          '> - "Seamlessness is an epistemic hazard: when fluent textual explanations eliminate calibration friction, human moral judgment collapses into blind deference and rubber-stamping." — [p. 214](zotero://open-pdf/library/items/PDF00006?page=214&annotation=ANN020) ^tct-kl01',
          "> [!tnt-5] Blue — Framework",
          '> - "Productive epistemic friction restores deliberative pause before institutional endorsement of automated outputs." — [p. 219](zotero://open-pdf/library/items/PDF00006?page=219&annotation=ANN021) ^tct-kl02',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Philosophical normative critique and conceptual theoretical framework analysis of frictionless decision interfaces." — [p. 212](zotero://open-pdf/library/items/PDF00006?page=212&annotation=ANN021B) ^tct-kl02b',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "Future studies must examine how collective legal liability interacts with deliberate epistemic friction in hospital governance." — [p. 225](zotero://open-pdf/library/items/PDF00006?page=225&annotation=ANN022) ^tct-kl03',
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@singh2021explainability.md",
        content: [
          "---",
          'title: "Explainability Optimism: Post-Hoc Textual Explanations in Classification Benchmarks"',
          'citekey: "singh2021explainability"',
          'doi: "10.1145/3411764.3445717"',
          'authors: ["Singh, A.", "Wu, J."]',
          "year: 2021",
          'venue: "Proceedings of CHI 2021"',
          'zotero_key: "DEMO0007"',
          "---",
          "> [!tnt-4] Green — Findings",
          '> - "Adding post-hoc textual explanations lifted and improved combined human-AI accuracy by 11.4% across all tested classification task tiers." — [p. 6](zotero://open-pdf/library/items/PDF00007?page=6&annotation=ANN023) ^tct-sw01',
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Crowdsourced benchmark controlled experiment (N=190 participants) using simple transparent keyword-level textual explanations on obvious classification errors." — [p. 4](zotero://open-pdf/library/items/PDF00007?page=4&annotation=ANN024) ^tct-sw02',
          "> [!tnt-5] Blue — Framework",
          '> - "Post-hoc textual explanations act as local transparency scaffolds helping novices verify classification cues." — [p. 2](zotero://open-pdf/library/items/PDF00007?page=2&annotation=ANN025) ^tct-sw03',
          "> [!tnt-objective] 🎯 Why It Matters — Decision Reliance, Bias & Governance",
          "> - **Explanation Efficacy:** Reports +11.4% accuracy improvement from keyword-level post-hoc explanations (p. 6).",
        ].join("\n"),
      },
      {
        path: "_Demo/Human_AI_Trust/@okafor2026ethnography.md",
        content: [
          "---",
          'title: "Collaborative Boundary-Work Around Model Errors in Live Workplace Teams"',
          'citekey: "okafor2026ethnography"',
          'doi: "10.1145/3742100.3742199"',
          'authors: ["Okafor, N."]',
          "year: 2026",
          'venue: "Proceedings of CSCW 2026"',
          'zotero_key: "DEMO0008"',
          "---",
          "> [!tnt-6] Deep Violet — Methods",
          '> - "Twelve-month qualitative field ethnography and participant observation across four municipal zoning boards examining street-level team deliberation." — [p. 8](zotero://open-pdf/library/items/PDF00008?page=8&annotation=ANN026) ^tct-ok01',
          '> - "Iterative grounded coding of 140 hours of audio-recorded municipal permit hearings and informal hallway debriefings." — [p. 10](zotero://open-pdf/library/items/PDF00008?page=10&annotation=ANN026B) ^tct-ok01b',
          '> - "Shadowing frontline urban planners revealed informal paper ledger workarounds omitted from software telemetry logs." — [p. 12](zotero://open-pdf/library/items/PDF00008?page=12&annotation=ANN026C) ^tct-ok01c',
          "> [!tnt-2] Orange — Ethics & Doubt",
          '> - "Laboratory scorecard benchmarks erase the collective sensemaking rituals through which municipal planners negotiate contested zoning recommendations." — [p. 14](zotero://open-pdf/library/items/PDF00008?page=14&annotation=ANN027) ^tct-ok02',
          '> - "Treating discrepant model flags as pure noise silences local neighborhood knowledge embedded in veteran clerks." — [p. 16](zotero://open-pdf/library/items/PDF00008?page=16&annotation=ANN027B) ^tct-ok02b',
          "> [!tnt-4] Green — Findings",
          '> - "Municipal teams rarely treated software scoring as an oracle; visible anomalies sparked collaborative boundary-work and cross-role dialogue." — [p. 19](zotero://open-pdf/library/items/PDF00008?page=19&annotation=ANN028) ^tct-ok03',
          "> [!tnt-7] Bright Magenta — Knowledge Gaps",
          '> - "It remains unclear how distributed municipal offices preserve informal hallway boundary-work around contested zoning anomalies." — [p. 23](zotero://open-pdf/library/items/PDF00008?page=23&annotation=ANN029) ^tct-ok04',
        ].join("\n"),
      },
    ];

    const corpus = harvestCorpus(
      { markdownNotes },
      { scopeLabel: "Human-AI Trust Starter Demo (8 CC-BY Papers)", vaultName: "DemoVault" }
    );
    const offlineGraph = analyzeCorpusOffline(corpus);
    return { corpus, offlineGraph, activeProfiles: profiles, demoNotes: markdownNotes };
  }

  // ── 5. Deterministic Canvas Layout (`computeConstellationLayout`) ─────────

  function computeConstellationLayout(corpus, offlineGraph, { width = 960, height = 620 } = {}) {
    const sources = Array.isArray(corpus && corpus.sources) ? corpus.sources : [];
    const communities = (offlineGraph && offlineGraph.communities) || [];
    const sourceMetrics = (offlineGraph && offlineGraph.sourceMetrics) || {};
    const cx = width / 2;
    const cy = height / 2;
    const rx = Math.max(140, width * 0.34);
    const ry = Math.max(110, height * 0.32);

    // Order communities by chronological medianYear asc, then clusterId
    const orderedComms = communities
      .slice()
      .sort((a, b) => ((a.medianYear || 9999) - (b.medianYear || 9999)) || a.clusterId.localeCompare(b.clusterId));

    const clusterCenters = new Map();
    const K = Math.max(1, orderedComms.length);
    for (let i = 0; i < orderedComms.length; i++) {
      const ang = (i / K) * Math.PI * 2 - Math.PI * 0.75;
      const ccx = K === 1 ? cx : cx + Math.cos(ang) * rx;
      const ccy = K === 1 ? cy : cy + Math.sin(ang) * ry;
      clusterCenters.set(orderedComms[i].clusterId, { x: ccx, y: ccy, label: orderedComms[i].label, index: i });
    }

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const nodes = sources.map((s) => {
      const sm = sourceMetrics[s.sourceId] || {};
      const cid = sm.clusterId || (orderedComms[0] && orderedComms[0].clusterId) || "cluster_1";
      const center = clusterCenters.get(cid) || { x: cx, y: cy, index: 0 };
      const comm = orderedComms.find((c) => c.clusterId === cid);
      const localIdx = comm ? Math.max(0, comm.memberSourceIds.indexOf(s.sourceId)) : 0;
      const hashSeed = parseInt(fnv1a32(s.sourceId).slice(0, 6), 16) % 1000;
      const ang = localIdx * goldenAngle + (hashSeed / 1000) * 0.45;
      const rad = localIdx === 0 ? 0 : 48 + Math.sqrt(localIdx) * 34;
      const rIn = Math.max(16, Math.min(30, Math.round(15 + 3.6 * Math.log(1 + (s.totalAtoms || 0)))));
      const outerR = rIn + (sm.isMaverick ? 14 : 9);
      return {
        sourceId: s.sourceId,
        clusterId: cid,
        clusterIndex: center.index,
        x: center.x + Math.cos(ang) * rad,
        y: center.y + Math.sin(ang) * rad,
        vx: 0,
        vy: 0,
        rIn,
        outerR,
        label: s.displayAuthorYear,
        year: s.year,
        isBroker: Boolean(sm.isBroker),
        isMaverick: Boolean(sm.isMaverick),
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.sourceId, n]));
    const edges = (offlineGraph && offlineGraph.paperGraph && offlineGraph.paperGraph.edges) || [];

    // 180 ticks of deterministic spring-repulsion + cluster gravity + hard bounding-circle separation
    const minPad = 30;
    for (let tick = 0; tick < 180; tick++) {
      const cool = 1 - tick / 220;
      // Repulsion & hard separation
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.01) {
            dx = ((i % 2 ? 1 : -1) * 0.5);
            dy = ((j % 2 ? -1 : 1) * 0.5);
            dist = Math.hypot(dx, dy);
          }
          const minGap = a.outerR + b.outerR + minPad;
          if (dist < minGap * 1.8) {
            const push = ((minGap * 1.8 - dist) / (minGap * 1.8)) * 4.5 * cool;
            const ux = dx / dist;
            const uy = dy / dist;
            a.vx -= ux * push;
            a.vy -= uy * push;
            b.vx += ux * push;
            b.vy += uy * push;
          }
        }
      }

      // Spring attraction along paperGraph edges
      for (const e of edges) {
        const a = nodeById.get(e.u);
        const b = nodeById.get(e.v);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const target = a.clusterId === b.clusterId ? 105 : 220;
        const pull = (dist - target) * 0.018 * Math.min(1, e.weight + 0.25) * cool;
        const ux = dx / dist;
        const uy = dy / dist;
        a.vx += ux * pull;
        a.vy += uy * pull;
        b.vx -= ux * pull;
        b.vy -= uy * pull;
      }

      // Gentle pull toward community centroid
      for (const n of nodes) {
        const c = clusterCenters.get(n.clusterId) || { x: cx, y: cy };
        n.vx += (c.x - n.x) * 0.045 * cool;
        n.vy += (c.y - n.y) * 0.045 * cool;
        n.x += n.vx * 0.5;
        n.y += n.vy * 0.5;
        n.vx *= 0.6;
        n.vy *= 0.6;
      }
    }

    // Final deterministic hard-separation pass guaranteeing zero overlapping node circles
    for (let pass = 0; pass < 35; pass++) {
      let moved = false;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.01) { dx = 1; dy = 0; dist = 1; }
          const minGap = a.outerR + b.outerR + minPad;
          if (dist < minGap) {
            const shift = (minGap - dist) / 2 + 0.5;
            const ux = dx / dist;
            const uy = dy / dist;
            a.x -= ux * shift;
            a.y -= uy * shift;
            b.x += ux * shift;
            b.y += uy * shift;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    // Normalize coordinates cleanly into canvas viewport with generous margins
    if (nodes.length) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const n of nodes) {
        minX = Math.min(minX, n.x - n.outerR - 40);
        maxX = Math.max(maxX, n.x + n.outerR + 40);
        minY = Math.min(minY, n.y - n.outerR - 30);
        maxY = Math.max(maxY, n.y + n.outerR + 46);
      }
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const padX = 76;
      const padY = 64;
      const scale = Math.min(1, (width - padX * 2) / spanX, (height - padY * 2) / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      for (const n of nodes) {
        n.x = Math.round((cx + (n.x - midX) * scale) * 10) / 10;
        n.y = Math.round((cy + (n.y - midY) * scale) * 10) / 10;
      }
    }

    // Compute updated cluster hulls
    const clusters = orderedComms.map((comm, idx) => {
      const members = comm.memberSourceIds.map((id) => nodeById.get(id)).filter(Boolean);
      const mx = members.length ? members.reduce((s, n) => s + n.x, 0) / members.length : cx;
      const my = members.length ? members.reduce((s, n) => s + n.y, 0) / members.length : cy;
      let maxR = 48;
      for (const m of members) {
        const d = Math.hypot(m.x - mx, m.y - my) + m.outerR + 28;
        if (d > maxR) maxR = d;
      }
      return {
        clusterId: comm.clusterId,
        label: comm.label,
        index: idx,
        x: Math.round(mx * 10) / 10,
        y: Math.round(my * 10) / 10,
        radius: Math.round(maxR * 10) / 10,
      };
    });

    return { width, height, nodes, clusters };
  }

  // ── 6. Milestone M3: Pure-JS Vector Primitives & 5-Zone Panoramic Mural ───

  function mixHex(hexA, hexB, weightA) {
    const w = Math.max(0, Math.min(1, Number(weightA)));
    const [r1, g1, b1] = hexToRgb(hexA);
    const [r2, g2, b2] = hexToRgb(hexB);
    return rgbToHex(r1 * w + r2 * (1 - w), g1 * w + g2 * (1 - w), b1 * w + b2 * (1 - w));
  }

  const MURAL_THEMES = [
    { id: "dark", label: "Dark", menuLabel: "🌙 Scholarly Dark", atelier: false, excalidrawTheme: "dark" },
    { id: "light", label: "Light", menuLabel: "☀️ Warm Paper Light", atelier: false, excalidrawTheme: "light" },
    { id: "cyanotype", label: "📐 1890s Blueprint Cyanotype", menuLabel: "📐 1890s Blueprint Cyanotype (Atelier)", atelier: true, excalidrawTheme: "dark" },
    { id: "parchment", label: "📜 Illuminated Manuscript Parchment", menuLabel: "📜 Illuminated Manuscript Parchment (Atelier)", atelier: true, excalidrawTheme: "light" },
    { id: "bauhaus", label: "🟥 Swiss Bauhaus Grid", menuLabel: "🟥 Swiss Bauhaus Grid (Atelier)", atelier: true, excalidrawTheme: "light" },
    { id: "synthwave", label: "🌃 Obsidian Synthwave", menuLabel: "🌃 Obsidian Synthwave (Atelier)", atelier: true, excalidrawTheme: "dark" },
  ];

  const ATELIER_THEME_IDS = ["cyanotype", "parchment", "bauhaus", "synthwave"];

  function normalizeMuralThemeName(themeName) {
    const raw = String(themeName || "dark").trim().toLowerCase();
    if (raw === "light" || raw === "cyanotype" || raw === "parchment" || raw === "bauhaus" || raw === "synthwave") {
      return raw;
    }
    return "dark";
  }

  function getMuralTheme(themeName) {
    const mode = normalizeMuralThemeName(themeName);
    if (mode === "cyanotype") {
      return {
        theme: "cyanotype",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: null,
        gridMinor: "#103962",
        gridMajor: "#184C80",
        ornamentPrimary: "#7EC8FA",
        ornamentSecondary: "#2C6FA8",
        canvasBg: "#0A2948",
        zoneBg: "#0E355C",
        zoneBorder: "#5698CF",
        zoneHeaderBg: "#134272",
        cardBg: "#103A64",
        cardBorder: "#68ACE3",
        subCardBg: "#0B2C4D",
        subCardBorder: "#2D6EA6",
        titleText: "#F5FBFF",
        bodyText: "#EAF6FF",
        mutedText: "#AED8F5",
        badgeBg: "#15487A",
        badgeBorder: "#8ED0FC",
        badgeText: "#F2F9FF",
        linkBg: "#174F85",
        linkBorder: "#A8DCFF",
        linkText: "#F5FBFF",
        channelBg: "#0C3054",
        edgeLabelBg: "#0E355C",
        footerBg: "#0C2F52",
        goldAccent: "#E6F5FF",
        amberNote: "#BBE3FF",
        clashAccent: "#FFB370",
        gapAccent: "#F0A8FF",
        clusterAccents: ["#8ED0FC", "#7FE3C5", "#C9B3FF", "#FFE082", "#FF9EB5", "#7DD3FC"],
      };
    }
    if (mode === "parchment") {
      return {
        theme: "parchment",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: { type: 3 },
        gridMinor: "#E6D6B5",
        gridMajor: "#D4BE94",
        ornamentPrimary: "#9E2A2B",
        ornamentSecondary: "#C59B27",
        canvasBg: "#F3E7CE",
        zoneBg: "#FBF5E6",
        zoneBorder: "#BFA577",
        zoneHeaderBg: "#EFE2C4",
        cardBg: "#FCF7EB",
        cardBorder: "#C7AF84",
        subCardBg: "#FFFDF7",
        subCardBorder: "#D6C29C",
        titleText: "#241608",
        bodyText: "#291A0A",
        mutedText: "#5C4024",
        badgeBg: "#EFE1C1",
        badgeBorder: "#9E7322",
        badgeText: "#2B1B0A",
        linkBg: "#F7ECD2",
        linkBorder: "#8C2D19",
        linkText: "#6E1D1B",
        channelBg: "#EADBC0",
        edgeLabelBg: "#FBF5E6",
        footerBg: "#EADBC0",
        goldAccent: "#9A6E08",
        amberNote: "#8C2D19",
        clashAccent: "#A63A14",
        gapAccent: "#86198F",
        clusterAccents: ["#8C2D19", "#1E5631", "#5B3256", "#9A6E08", "#1F4E78", "#7A3E1D"],
      };
    }
    if (mode === "bauhaus") {
      return {
        theme: "bauhaus",
        excalidrawTheme: "light",
        isAtelier: true,
        cardRoundness: null,
        gridMinor: "#DEDAD0",
        gridMajor: "#111111",
        ornamentPrimary: "#D92B2B",
        ornamentSecondary: "#1B4DB8",
        ornamentTertiary: "#F2B705",
        canvasBg: "#F2F0E8",
        zoneBg: "#FFFFFF",
        zoneBorder: "#111111",
        zoneHeaderBg: "#ECE9DF",
        cardBg: "#FFFFFF",
        cardBorder: "#111111",
        subCardBg: "#F6F4EC",
        subCardBorder: "#18181B",
        titleText: "#111111",
        bodyText: "#111111",
        mutedText: "#3F3F46",
        badgeBg: "#111111",
        badgeBorder: "#111111",
        badgeText: "#FFFFFF",
        linkBg: "#EEF2FF",
        linkBorder: "#1B4DB8",
        linkText: "#153B8F",
        channelBg: "#E6E3D8",
        edgeLabelBg: "#FFFFFF",
        footerBg: "#E6E3D8",
        goldAccent: "#B45309",
        amberNote: "#9A3412",
        clashAccent: "#D92B2B",
        gapAccent: "#1B4DB8",
        clusterAccents: ["#D92B2B", "#1B4DB8", "#B45309", "#111111", "#047857", "#7C2D12"],
      };
    }
    if (mode === "synthwave") {
      return {
        theme: "synthwave",
        excalidrawTheme: "dark",
        isAtelier: true,
        cardRoundness: { type: 3 },
        gridMinor: "#181036",
        gridMajor: "#2B1959",
        ornamentPrimary: "#00F0FF",
        ornamentSecondary: "#FF2A85",
        canvasBg: "#0B0719",
        zoneBg: "#140D2B",
        zoneBorder: "#4E2F91",
        zoneHeaderBg: "#1D133D",
        cardBg: "#171030",
        cardBorder: "#5C38AB",
        subCardBg: "#0F0921",
        subCardBorder: "#3A2370",
        titleText: "#F8F5FF",
        bodyText: "#EFEAFF",
        mutedText: "#B9ADDB",
        badgeBg: "#221647",
        badgeBorder: "#00F0FF",
        badgeText: "#E6FBFF",
        linkBg: "#29134D",
        linkBorder: "#FF2A85",
        linkText: "#FFD1E6",
        channelBg: "#100A22",
        edgeLabelBg: "#150E2E",
        footerBg: "#110A22",
        goldAccent: "#FFB800",
        amberNote: "#FFD166",
        clashAccent: "#FF6B35",
        gapAccent: "#FF2A85",
        clusterAccents: ["#00F0FF", "#FF2A85", "#FFB800", "#A855F7", "#2EE59D", "#60A5FA"],
      };
    }
    if (mode === "light") {
      return {
        theme: "light",
        excalidrawTheme: "light",
        isAtelier: false,
        cardRoundness: { type: 3 },
        canvasBg: "#F7F6F1",
        zoneBg: "#FFFFFF",
        zoneBorder: "#CBD5E1",
        zoneHeaderBg: "#F1F5F9",
        cardBg: "#FFFFFF",
        cardBorder: "#CBD5E1",
        subCardBg: "#F8FAFC",
        subCardBorder: "#DCE3EC",
        titleText: "#0F172A",
        bodyText: "#1E293B",
        mutedText: "#475569",
        badgeBg: "#E2E8F0",
        badgeBorder: "#94A3B8",
        badgeText: "#1E293B",
        linkBg: "#EFF6FF",
        linkBorder: "#3B82F6",
        linkText: "#1D4ED8",
        channelBg: "#EFEEE8",
        edgeLabelBg: "#FFFFFF",
        footerBg: "#EFEEE8",
        goldAccent: "#B45309",
        amberNote: "#9A3412",
        clashAccent: "#C2410C",
        gapAccent: "#A21CAF",
        clusterAccents: ["#2563EB", "#059669", "#9333EA", "#D97706", "#DC2626", "#0891B2"],
      };
    }
    return {
      theme: "dark",
      excalidrawTheme: "dark",
      isAtelier: false,
      cardRoundness: { type: 3 },
      canvasBg: "#0D111A",
      zoneBg: "#131926",
      zoneBorder: "#2D3852",
      zoneHeaderBg: "#1A2234",
      cardBg: "#182032",
      cardBorder: "#34415E",
      subCardBg: "#121826",
      subCardBorder: "#2A344D",
      titleText: "#F8FAFC",
      bodyText: "#E2E8F0",
      mutedText: "#94A3B8",
      badgeBg: "#212B42",
      badgeBorder: "#445376",
      badgeText: "#CBD5E1",
      linkBg: "#1B2E4B",
      linkBorder: "#60A5FA",
      linkText: "#93C5FD",
      channelBg: "#101521",
      edgeLabelBg: "#1B2233",
      footerBg: "#131824",
      goldAccent: "#FFD400",
      amberNote: "#FBBF24",
      clashAccent: "#F19837",
      gapAccent: "#E56EEE",
      clusterAccents: ["#38BDF8", "#34D399", "#C084FC", "#FBBF24", "#FB7185", "#2DD4BF"],
    };
  }

  function estimateCharEm(ch) {
    if (!ch) return 0;
    const cp = ch.codePointAt(0);
    if (cp > 0x2000) {
      if (cp >= 0x2013 && cp <= 0x2022) return 0.72;
      return 1.08;
    }
    if (ch === " ") return 0.30;
    if ("ilIjtf|!.,:;'`".includes(ch)) return 0.34;
    if ("()[]{}-/\\1r".includes(ch)) return 0.42;
    if ("mw".includes(ch)) return 0.86;
    if ("MW".includes(ch)) return 0.94;
    if (ch >= "A" && ch <= "Z") return 0.70;
    if (ch >= "0" && ch <= "9") return 0.58;
    return 0.56;
  }

  function measureLineWidth(line, fontSize = 16) {
    const fs = Number(fontSize) || 16;
    let em = 0;
    for (const ch of Array.from(String(line || ""))) em += estimateCharEm(ch);
    return Math.ceil(em * fs * 1.06);
  }

  function sanitizeCanvasText(raw) {
    return String(raw || "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((ln) => ln.replace(/^(\s*)(#{1,6}\s)/, "$1# ").replace(/\s+\^[A-Za-z0-9_-]+$/, ""))
      .join("\n");
  }

  function wrapTextToWidth(text, maxWidthPx, fontSize = 15, { maxLines = 0 } = {}) {
    const maxW = Math.max(60, Number(maxWidthPx) || 300);
    const fs = Number(fontSize) || 15;
    const paras = sanitizeCanvasText(text).split("\n");
    const out = [];
    for (const para of paras) {
      const trimmed = para.trim();
      if (!trimmed) {
        out.push("");
        continue;
      }
      const words = trimmed.split(/\s+/);
      let cur = "";
      for (const word of words) {
        const cand = cur ? `${cur} ${word}` : word;
        if (measureLineWidth(cand, fs) <= maxW) {
          cur = cand;
        } else if (!cur) {
          let piece = "";
          for (const ch of Array.from(word)) {
            if (measureLineWidth(piece + ch, fs) > maxW && piece) {
              out.push(piece);
              piece = ch;
            } else {
              piece += ch;
            }
          }
          cur = piece;
        } else {
          out.push(cur);
          cur = word;
        }
      }
      if (cur) out.push(cur);
    }
    const finalLines = out.length ? out : [""];
    if (maxLines > 0 && finalLines.length > maxLines) {
      const sliced = finalLines.slice(0, maxLines);
      let last = sliced[maxLines - 1];
      while (last.length > 6 && measureLineWidth(last + "...", fs) > maxW) {
        last = last.slice(0, -1).trimEnd();
      }
      sliced[maxLines - 1] = last + "...";
      return sliced;
    }
    return finalLines;
  }

  function measureTextBlock(lines, fontSize = 15, lineHeight = 1.32) {
    const arr = Array.isArray(lines) ? lines : String(lines || "").split("\n");
    let maxW = 0;
    for (const ln of arr) {
      const w = measureLineWidth(ln, fontSize);
      if (w > maxW) maxW = w;
    }
    return {
      width: Math.max(12, maxW),
      height: Math.ceil(Math.max(1, arr.length) * fontSize * lineHeight),
      lines: arr,
    };
  }

  function computeContentHash(bodyStr) {
    const norm = String(bodyStr || "").replace(/\r\n?/g, "\n").trim();
    return fnv1a32(norm, 0x811c9dc5) + fnv1a32(norm, 0x9e3779b9);
  }

  function extractGeneratedHash(markdownText) {
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const fm = /^---\n([\s\S]*?)\n---/.exec(norm);
    if (!fm) return "";
    const m = /^tpt_generated_hash:\s*["']?([0-9a-f]{8,64})["']?\s*$/im.exec(fm[1]);
    return m ? m[1].toLowerCase() : "";
  }

  function isUntouchedAutoGenerated(markdownText) {
    const storedHash = extractGeneratedHash(markdownText);
    const norm = String(markdownText || "").replace(/\r\n?/g, "\n");
    const idx = norm.indexOf("# Excalidraw Data");
    const body = idx >= 0 ? norm.slice(idx).trim() : norm.trim();
    const actualHash = computeContentHash(body);
    return {
      hasHash: Boolean(storedHash),
      storedHash,
      actualHash,
      untouched: Boolean(storedHash) && storedHash === actualHash,
    };
  }

  function normalizeExcalidrawLink(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const wiki = /^\[\[([^\]]+)\]\]$/.exec(s);
    if (wiki) {
      const target = wiki[1].split("|")[0].trim();
      return target ? `[[${target}]]` : null;
    }
    if (/^(?:zotero:|obsidian:|https?:)/i.test(s)) return s;
    if (/\.(?:md|pdf)(?:#.*)?$/i.test(s) || s.includes("/")) {
      return `[[${s.replace(/\.md$/i, "")}]]`;
    }
    return s;
  }

  function createMuralCanvasBuilder(themeName, seedBase) {
    let prngState = (Number(seedBase) || 0x4a51c3d7) >>> 0;
    let counter = 0;
    const nextRand = () => {
      prngState = (prngState + 0x6d2b79f5) >>> 0;
      let t = Math.imul(prngState ^ (prngState >>> 15), 1 | prngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    };
    const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const mkId = (prefix) => {
      counter++;
      let suf = "";
      for (let i = 0; i < 6; i++) suf += alpha[nextRand() % alpha.length];
      return `${prefix}${counter.toString(36)}${suf}`;
    };

    const elements = [];
    const updatedTs = 1765000000000;
    const theme = getMuralTheme(themeName);
    const defaultRoundness = theme.cardRoundness !== undefined ? theme.cardRoundness : { type: 3 };

    function addRect({
      x, y, width, height,
      strokeColor = "transparent",
      backgroundColor = "transparent",
      strokeWidth = 2,
      strokeStyle = "solid",
      roundness = defaultRoundness,
      opacity = 100,
      link = null,
      customData = undefined,
      locked = false,
    }) {
      const el = {
        id: mkId("r"),
        type: "rectangle",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(2, Math.round(width)),
        height: Math.max(2, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor,
        fillStyle: "solid",
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity,
        groupIds: [],
        frameId: null,
        roundness,
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: Boolean(locked),
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addText({
      x, y, width, height, text,
      fontSize = 15,
      lineHeight = 1.32,
      strokeColor = theme.bodyText,
      textAlign = "left",
      verticalAlign = "top",
      containerId = null,
      link = null,
      customData = undefined,
    }) {
      const clean = sanitizeCanvasText(text);
      const el = {
        id: mkId("t"),
        type: "text",
        x: Math.round(x),
        y: Math.round(y),
        width: Math.max(8, Math.round(width)),
        height: Math.max(12, Math.round(height)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 1,
        strokeStyle: "solid",
        roughness: 0,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: normalizeExcalidrawLink(link),
        locked: false,
        text: clean,
        rawText: clean,
        originalText: clean,
        fontSize,
        fontFamily: 2,
        textAlign,
        verticalAlign,
        containerId,
        autoResize: true,
        lineHeight,
      };
      if (customData) el.customData = Object.assign({}, customData);
      elements.push(el);
      return el;
    }

    function addPill({
      x, y, text, fontSize = 12, padX = 10, padY = 5,
      strokeColor = theme.badgeBorder,
      backgroundColor = theme.badgeBg,
      textColor = theme.badgeText,
      link = null,
      swatchColor = "",
      maxWidth = 0,
    }) {
      const dotExtra = swatchColor ? 16 : 0;
      const rawW = measureLineWidth(text, fontSize) + padX * 2 + dotExtra;
      const boxW = maxWidth > 0 ? Math.min(maxWidth, rawW) : rawW;
      const boxH = Math.ceil(fontSize * 1.3 + padY * 2);
      const rect = addRect({
        x, y, width: boxW, height: boxH,
        strokeColor, backgroundColor, strokeWidth: 1.2,
        roundness: defaultRoundness, link,
      });
      const cd = { tptFontWeight: "bold" };
      if (swatchColor) {
        cd.tptSwatchColor = validHex(swatchColor, "#64748B");
        cd.tptSwatchRing = relativeLuminance(cd.tptSwatchColor) > 0.85 ? "#64748B" : cd.tptSwatchColor;
      }
      const txt = addText({
        x: rect.x + padX,
        y: rect.y + padY,
        width: Math.max(20, rect.width - padX * 2),
        height: Math.ceil(fontSize * 1.3),
        text,
        fontSize,
        lineHeight: 1.25,
        strokeColor: textColor,
        textAlign: "center",
        verticalAlign: "middle",
        containerId: rect.id,
        link,
        customData: cd,
      });
      rect.boundElements.push({ id: txt.id, type: "text" });
      return { rect, text: txt, width: rect.width, height: rect.height };
    }

    function addArrow({
      startX, startY, endX, endY,
      ctrlX = null, ctrlY = null,
      strokeColor = "#94A3B8",
      strokeWidth = 2.4,
      strokeStyle = "solid",
      label = "",
    }) {
      const dx = Math.round(endX - startX);
      const dy = Math.round(endY - startY);
      const points =
        ctrlX != null && ctrlY != null
          ? [[0, 0], [Math.round(ctrlX - startX), Math.round(ctrlY - startY)], [dx, dy]]
          : [[0, 0], [dx, dy]];
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      const el = {
        id: mkId("a"),
        type: "arrow",
        x: Math.round(startX),
        y: Math.round(startY),
        width: Math.max(1, Math.max(...xs) - Math.min(...xs)),
        height: Math.max(1, Math.max(...ys) - Math.min(...ys)),
        angle: 0,
        strokeColor,
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth,
        strokeStyle,
        roughness: 0,
        opacity: 94,
        groupIds: [],
        frameId: null,
        roundness: { type: 2 },
        seed: nextRand() % 2000000000,
        version: 1,
        versionNonce: (nextRand() % 2000000000) + 1,
        isDeleted: false,
        boundElements: [],
        updated: updatedTs,
        link: null,
        locked: false,
        points,
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: "arrow",
        elbowed: false,
      };
      elements.push(el);
      if (label) {
        const mx = ctrlX != null ? 0.25 * startX + 0.5 * ctrlX + 0.25 * endX : (startX + endX) / 2;
        const my = ctrlY != null ? 0.25 * startY + 0.5 * ctrlY + 0.25 * endY : (startY + endY) / 2;
        const lw = measureLineWidth(label, 12) + 12;
        addText({
          x: Math.round(mx - lw / 2),
          y: Math.round(my - 10),
          width: lw,
          height: 18,
          text: label,
          fontSize: 12,
          lineHeight: 1.25,
          strokeColor,
          textAlign: "center",
          customData: { tptEdgeLabel: true, tptFontWeight: "bold" },
        });
      }
      return el;
    }

    return { elements, theme, addRect, addText, addPill, addArrow };
  }

  // ── 5-Zone Zero-Overlap Panoramic Mural Layout Engine (Spec §4.2) ─────────

  function prependAtelierMuralBackdrop(b, totalW, totalH) {
    const T = b.theme;
    if (!T || !T.isAtelier) return;
    const splitIdx = b.elements.length;
    const padX = 20;
    const padY = 16;
    const frameW = totalW - padX * 2;
    const frameH = totalH - padY * 2;
    const cd = { tptRole: "atelier-ornament", tptAtelierTheme: T.theme };

    const addLine = (x, y, w, h, color) =>
      b.addRect({
        x, y, width: w, height: h,
        strokeColor: "transparent",
        backgroundColor: color,
        strokeWidth: 0,
        roundness: null,
        customData: cd,
        locked: true,
      });

    if (T.theme === "cyanotype") {
      for (let gx = padX + 80; gx < totalW - padX; gx += 120) {
        addLine(gx, padY + 6, 1, frameH - 12, gx % 360 === 0 ? T.gridMajor : T.gridMinor);
        addLine(gx, padY, gx % 360 === 0 ? 2 : 1, gx % 360 === 0 ? 12 : 7, T.ornamentPrimary);
        addLine(gx, totalH - padY - (gx % 360 === 0 ? 12 : 7), gx % 360 === 0 ? 2 : 1, gx % 360 === 0 ? 12 : 7, T.ornamentPrimary);
      }
      for (let gy = padY + 80; gy < totalH - padY; gy += 120) {
        addLine(padX + 6, gy, frameW - 12, 1, gy % 360 === 0 ? T.gridMajor : T.gridMinor);
        addLine(padX, gy, gy % 360 === 0 ? 12 : 7, gy % 360 === 0 ? 2 : 1, T.ornamentPrimary);
        addLine(totalW - padX - (gy % 360 === 0 ? 12 : 7), gy, gy % 360 === 0 ? 12 : 7, gy % 360 === 0 ? 2 : 1, T.ornamentPrimary);
      }
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 2, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 8, y: padY + 8, width: frameW - 16, height: frameH - 16, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 1, roundness: null, customData: cd, locked: true });
    } else if (T.theme === "parchment") {
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 2.5, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 9, y: padY + 9, width: frameW - 18, height: frameH - 18, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 1.5, roundness: null, customData: cd, locked: true });
    } else if (T.theme === "bauhaus") {
      for (let gx = 200; gx < totalW - padX; gx += 200) addLine(gx, padY, 1, frameH, T.gridMinor);
      for (let gy = 200; gy < totalH - padY; gy += 200) addLine(padX, gy, frameW, 1, T.gridMinor);
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: "#111111", backgroundColor: "transparent", strokeWidth: 3.2, roundness: null, customData: cd, locked: true });
      addLine(padX + 2, padY + 2, 160, 12, "#D92B2B");
      addLine(padX + 162, padY + 2, 110, 12, "#F2B705");
      addLine(padX + 272, padY + 2, 84, 12, "#1B4DB8");
      addLine(totalW - padX - 240, totalH - padY - 14, 160, 12, "#1B4DB8");
      addLine(totalW - padX - 80, totalH - padY - 14, 78, 12, "#F2B705");
    } else if (T.theme === "synthwave") {
      for (let gx = padX + 120; gx < totalW - padX; gx += 140) addLine(gx, padY + 6, 1, frameH - 12, T.gridMinor);
      for (let gy = padY + 120; gy < totalH - padY; gy += 140) addLine(padX + 6, gy, frameW - 12, 1, gy % 420 === 0 ? T.gridMajor : T.gridMinor);
      b.addRect({ x: padX, y: padY, width: frameW, height: frameH, strokeColor: T.ornamentSecondary, backgroundColor: "transparent", strokeWidth: 2.2, roundness: null, customData: cd, locked: true });
      b.addRect({ x: padX + 8, y: padY + 8, width: frameW - 16, height: frameH - 16, strokeColor: T.ornamentPrimary, backgroundColor: "transparent", strokeWidth: 1.5, roundness: null, customData: cd, locked: true });
    }

    const backdrop = b.elements.splice(splitIdx);
    if (backdrop.length) b.elements.unshift(...backdrop);
  }

  function buildConstellationMuralLayout(
    { corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [] } = {},
    opts = {}
  ) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const themeName = normalizeMuralThemeName(opts.theme);
    const mode = String(opts.mode || (activeProfiles && activeProfiles.length ? "objective" : "epoche"));
    const dateISO = String(opts.dateISO || new Date().toISOString().slice(0, 10));
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const slotByNum = new Map(slots.map((s) => [String(s.num), s]));
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));

    const communities = (graph.communities && graph.communities.length)
      ? graph.communities
      : [{ clusterId: "cluster_1", label: "Corpus Sources", memberSourceIds: (safeCorpus.sources || []).map((s) => s.sourceId), medianYear: null }];

    const cols = Math.max(2, Math.min(4, communities.length));
    const colGutter = 72;
    const marginX = 60;
    const colW = 920;
    const totalW = Math.max(3200, cols * colW + (cols - 1) * colGutter + marginX * 2);
    const innerW = totalW - marginX * 2;
    const effColW = Math.floor((innerW - (cols - 1) * colGutter) / cols);
    const zoneChannel = 96; // Reserved inter-zone routing channel

    const seedBase = parseInt(computeContentHash(`${safeCorpus.scopeLabel || "Corpus"}|${mode}|${themeName}`).slice(0, 8), 16);
    const b = createMuralCanvasBuilder(themeName, seedBase);
    const T = b.theme;

    // Bounding-box registry for strict assertZeroMuralOverlaps
    const boxGroups = {
      zones: [],
      zone2Clusters: [],
      zone2PaperCardsByCluster: {},
      zone3Cards: [],
      zone4Cards: [],
      zone5Cards: [],
    };
    const regBox = (arr, id, x, y, width, height) => {
      arr.push({ id, x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });
    };

    const isLargeCorpus = (safeCorpus.sources || []).length > 20;
    const maxQuotesPerPaper = isLargeCorpus ? 1 : 2;
    const maxPapersPerCluster = isLargeCorpus ? 8 : 14;

    let curY = 48;

    // ── ZONE 1: CORPUS HERO BANNER ──────────────────────────────────────────
    const heroTitle = `Taxonomy Constellation — ${safeCorpus.scopeLabel || "Cross-Corpus Synthesis"}`;
    const modeTag = mode === "objective" ? "Track A: Objective-Guided" : "Track B: Epoche Blind-Spot";
    const heroSub = `${modeTag}  ·  ${safeCorpus.sources.length} Sources  ·  ${safeCorpus.atoms.length} Verified Atoms  ·  ${communities.length} Communities  ·  ${graph.swansonBridges.length} Swanson Bridges  ·  ${dateISO}`;

    const heroPad = 26;
    const titleLines = wrapTextToWidth(heroTitle, innerW - heroPad * 2 - 220, 28, { maxLines: 2 });
    const titleBlk = measureTextBlock(titleLines, 28, 1.24);
    const subLines = wrapTextToWidth(heroSub, innerW - heroPad * 2, 15, { maxLines: 2 });
    const subBlk = measureTextBlock(subLines, 15, 1.32);

    // 9-slot distribution bar totals
    const aggSlotCounts = {};
    for (const a of safeCorpus.atoms || []) {
      const sn = String(a.slotNum || "1");
      aggSlotCounts[sn] = (aggSlotCounts[sn] || 0) + 1;
    }
    const heroH = heroPad + titleBlk.height + 8 + subBlk.height + 18 + 34 + heroPad;

    b.addRect({
      x: marginX, y: curY, width: innerW, height: heroH,
      strokeColor: T.zoneBorder, backgroundColor: T.zoneBg, strokeWidth: 2,
    });
    // Left brand accent stripe
    b.addRect({
      x: marginX + 1, y: curY + 1, width: 8, height: heroH - 2,
      strokeColor: "transparent", backgroundColor: mode === "objective" ? "#FFD400" : "#A855F7", strokeWidth: 0, roundness: null,
    });
    b.addText({
      x: marginX + heroPad + 6, y: curY + heroPad,
      width: innerW - heroPad * 2 - 220, height: titleBlk.height,
      text: titleLines.join("\n"), fontSize: 28, lineHeight: 1.24,
      strokeColor: T.titleText, customData: { tptFontWeight: "bold" },
    });
    b.addPill({
      x: marginX + innerW - heroPad - 210, y: curY + heroPad,
      text: mode === "objective" ? "OBJECTIVE-GUIDED" : "EPOCHE DISCOVERY",
      fontSize: 12,
      strokeColor: mode === "objective" ? "#FFD400" : "#A855F7",
      backgroundColor: mixHex(mode === "objective" ? "#FFD400" : "#A855F7", T.zoneBg, 0.2),
      textColor: T.titleText,
    });
    b.addText({
      x: marginX + heroPad + 6, y: curY + heroPad + titleBlk.height + 8,
      width: innerW - heroPad * 2, height: subBlk.height,
      text: subLines.join("\n"), fontSize: 15, lineHeight: 1.32, strokeColor: T.mutedText,
    });

    // True-color 9-slot distribution pill strip
    let px = marginX + heroPad + 6;
    const py = curY + heroPad + titleBlk.height + 8 + subBlk.height + 16;
    for (const sl of slots) {
      const cnt = aggSlotCounts[sl.num] || 0;
      const pillTxt = `${sl.name}: ${cnt}`;
      const pill = b.addPill({
        x: px, y: py, text: pillTxt, fontSize: 12, padX: 10, padY: 5,
        strokeColor: sl.hex === "#FFFFFF" ? "#64748B" : sl.hex,
        backgroundColor: mixHex(sl.hex, T.zoneBg, 0.14),
        textColor: T.bodyText,
        swatchColor: sl.hex,
      });
      px += pill.width + 10;
      if (px > marginX + innerW - 140) break;
    }

    regBox(boxGroups.zones, "zone1_hero", marginX, curY, innerW, heroH);
    curY += heroH + 44;

    // ── ZONE 2: CLUSTER NEIGHBORHOODS (Masonry Columns) ─────────────────────
    const zone2StartY = curY;
    const zone2HdrH = 44;
    b.addText({
      x: marginX, y: curY, width: innerW, height: 28,
      text: "ZONE 2  |  LOUVAIN EPISTEMIC CLUSTER NEIGHBORHOODS (MULTI-SLOT PROVENANCE CARDS)",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.mutedText, customData: { tptFontWeight: "bold" },
    });
    curY += zone2HdrH;

    // Pre-measure every Paper Card inside each community
    const atomsBySrc = new Map();
    for (const a of safeCorpus.atoms || []) {
      if (!atomsBySrc.has(a.sourceId)) atomsBySrc.set(a.sourceId, []);
      atomsBySrc.get(a.sourceId).push(a);
    }

    const measurePaperCard = (source, cardW) => {
      const pad = 16;
      const innerCardW = cardW - pad * 2;
      const sm = (graph.sourceMetrics && graph.sourceMetrics[source.sourceId]) || {};
      const mp = source.methodProfile || {};
      const badges = [];
      if (sm.isBroker) badges.push("BROKER");
      if (sm.isMaverick) badges.push("MAVERICK");
      if (source.mergedVariantIds && source.mergedVariantIds.length) badges.push(`+${source.mergedVariantIds.length} PREPRINT`);
      const badgeStr = badges.length ? ` [${badges.join(" | ")}]` : "";
      const headLine = `${source.displayAuthorYear}${badgeStr}`;
      const headWrapped = wrapTextToWidth(headLine, innerCardW, 16, { maxLines: 2 });
      const headBlk = measureTextBlock(headWrapped, 16, 1.25);

      const metaLine = `${source.title.slice(0, 92)}${source.title.length > 92 ? "..." : ""}  |  ${mp.designClass || "study"}${mp.sampleN ? ` (N=${mp.sampleN})` : ""}  |  ${source.totalAtoms} atoms`;
      const metaWrapped = wrapTextToWidth(metaLine, innerCardW, 12.5, { maxLines: 2 });
      const metaBlk = measureTextBlock(metaWrapped, 12.5, 1.28);

      const srcAtoms = (atomsBySrc.get(source.sourceId) || [])
        .filter((a) => a.attributionClass !== "prior-literature-claim")
        .slice()
        .sort((a, b2) => {
          const scoreSlot = (sn) => (sn === "4" || sn === "7" || sn === "2" || sn === "5" ? 2 : 1);
          return scoreSlot(b2.slotNum) - scoreSlot(a.slotNum) || a.atomId.localeCompare(b2.atomId);
        });
      const shownAtoms = srcAtoms.slice(0, maxQuotesPerPaper);
      const quoteBlocks = shownAtoms.map((a) => {
        const sl = slotByNum.get(String(a.slotNum)) || slots[0];
        const qSnippet = a.verbatimQuote.length > 155 ? a.verbatimQuote.slice(0, 152).trimEnd() + "..." : a.verbatimQuote;
        const pgTag = a.pageLabel ? ` [p. ${a.pageLabel}]` : "";
        const qText = `"${qSnippet}"${pgTag}`;
        const qLines = wrapTextToWidth(qText, innerCardW - 22, 13, { maxLines: isLargeCorpus ? 2 : 3 });
        const qBlk = measureTextBlock(qLines, 13, 1.3);
        return { atom: a, slot: sl, lines: qLines, height: qBlk.height + 12, link: a.backlinks.zoteroPdfUri || a.backlinks.obsidianWiki || "" };
      });

      const quotesH = quoteBlocks.reduce((s, qb) => s + qb.height + 6, 0);
      const portalsH = 30;
      const stripH = 8;
      const totalH = pad + headBlk.height + 6 + metaBlk.height + 10 + stripH + 10 + quotesH + portalsH + pad;

      return { source, sm, headWrapped, headBlk, metaWrapped, metaBlk, quoteBlocks, height: totalH };
    };

    // Place communities into shortest masonry column
    const colHeights = new Array(cols).fill(curY);
    const clusterAnchors = new Map();

    for (let cIdx = 0; cIdx < communities.length; cIdx++) {
      const comm = communities[cIdx];
      let bestCol = 0;
      for (let k = 1; k < cols; k++) {
        if (colHeights[k] < colHeights[bestCol]) bestCol = k;
      }

      const cx = marginX + bestCol * (effColW + colGutter);
      const cy = colHeights[bestCol];
      const accent = T.clusterAccents[cIdx % T.clusterAccents.length];
      const cPad = 20;
      const cardW = effColW - cPad * 2;

      const members = comm.memberSourceIds
        .map((id) => srcById.get(id))
        .filter(Boolean)
        .sort((a, b2) => ((graph.sourceMetrics[b2.sourceId]?.betweenness || 0) - (graph.sourceMetrics[a.sourceId]?.betweenness || 0)) || a.sourceId.localeCompare(b2.sourceId));

      const visibleMembers = members.slice(0, maxPapersPerCluster);
      const overflowCount = Math.max(0, members.length - visibleMembers.length);

      const headerTitle = `Cluster ${cIdx + 1}: ${comm.label}`;
      const headerSub = `${members.length} source${members.length === 1 ? "" : "s"}${comm.medianYear ? `  ·  Median ${comm.medianYear}` : ""}`;
      const chLines = wrapTextToWidth(headerTitle, cardW, 18, { maxLines: 2 });
      const chBlk = measureTextBlock(chLines, 18, 1.25);
      const headerBoxH = chBlk.height + 28 + 18;

      const measuredCards = visibleMembers.map((s) => measurePaperCard(s, cardW));
      const overflowH = overflowCount > 0 ? 54 : 0;
      const cardsGap = 16;
      const bodyH =
        measuredCards.reduce((sum, mc, idx) => sum + mc.height + (idx > 0 ? cardsGap : 0), 0) +
        (overflowCount > 0 ? cardsGap + overflowH : 0);
      const clusterH = headerBoxH + cPad + bodyH + cPad;

      // Draw Cluster Container
      const clusterRect = b.addRect({
        x: cx, y: cy, width: effColW, height: clusterH,
        strokeColor: accent, backgroundColor: T.zoneBg, strokeWidth: 2,
      });
      b.addRect({
        x: cx + 1, y: cy + 1, width: effColW - 2, height: headerBoxH,
        strokeColor: "transparent", backgroundColor: mixHex(accent, T.zoneBg, 0.16), strokeWidth: 0, roundness: null,
        customData: { tptParentCardId: clusterRect.id },
      });
      b.addText({
        x: cx + cPad, y: cy + 14, width: cardW, height: chBlk.height,
        text: chLines.join("\n"), fontSize: 18, lineHeight: 1.25, strokeColor: T.titleText,
        customData: { tptFontWeight: "bold", tptSwatchColor: accent, tptSwatchRing: accent },
      });
      b.addText({
        x: cx + cPad, y: cy + 14 + chBlk.height + 4, width: cardW, height: 18,
        text: headerSub, fontSize: 12.5, lineHeight: 1.25, strokeColor: T.mutedText,
      });

      regBox(boxGroups.zone2Clusters, comm.clusterId, cx, cy, effColW, clusterH);
      boxGroups.zone2PaperCardsByCluster[comm.clusterId] = [];
      clusterAnchors.set(comm.clusterId, { x: cx + effColW / 2, bottomY: cy + clusterH, accent });

      // Draw Paper Cards inside cluster
      let cardY = cy + headerBoxH + cPad;
      for (const mc of measuredCards) {
        const s = mc.source;
        const pad = 16;
        const innerCardW = cardW - pad * 2;
        const borderCol = mc.sm.isMaverick ? "#A855F7" : T.cardBorder;
        b.addRect({
          x: cx + cPad, y: cardY, width: cardW, height: mc.height,
          strokeColor: borderCol, backgroundColor: T.cardBg, strokeWidth: mc.sm.isMaverick ? 2.2 : 1.5,
          strokeStyle: mc.sm.isMaverick ? "dashed" : "solid",
        });
        regBox(boxGroups.zone2PaperCardsByCluster[comm.clusterId], s.sourceId, cx + cPad, cardY, cardW, mc.height);

        let iy = cardY + pad;
        b.addText({
          x: cx + cPad + pad, y: iy, width: innerCardW, height: mc.headBlk.height,
          text: mc.headWrapped.join("\n"), fontSize: 16, lineHeight: 1.25, strokeColor: T.titleText,
          customData: { tptFontWeight: "bold" },
        });
        iy += mc.headBlk.height + 6;

        b.addText({
          x: cx + cPad + pad, y: iy, width: innerCardW, height: mc.metaBlk.height,
          text: mc.metaWrapped.join("\n"), fontSize: 12.5, lineHeight: 1.28, strokeColor: T.mutedText,
        });
        iy += mc.metaBlk.height + 10;

        // 9-slot proportional horizontal distribution strip
        const tot = Math.max(1, s.totalAtoms || 0);
        let sx = cx + cPad + pad;
        for (const sl of slots) {
          const cnt = (s.slotCounts && s.slotCounts[sl.num]) || 0;
          if (!cnt) continue;
          const segW = Math.max(6, Math.round((cnt / tot) * innerCardW));
          const remW = Math.max(0, cx + cPad + pad + innerCardW - sx);
          if (remW <= 0) break;
          b.addRect({
            x: sx, y: iy, width: Math.min(segW, remW), height: 8,
            strokeColor: sl.hex === "#FFFFFF" ? "#64748B" : "transparent",
            backgroundColor: sl.hex, strokeWidth: sl.hex === "#FFFFFF" ? 0.6 : 0, roundness: null,
          });
          sx += Math.min(segW, remW);
        }
        iy += 18;

        // Verbatim Quotes with true-color swatch circles & clickable links
        for (const qb of mc.quoteBlocks) {
          b.addRect({
            x: cx + cPad + pad, y: iy, width: innerCardW, height: qb.height,
            strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1,
            link: qb.link || null,
          });
          b.addText({
            x: cx + cPad + pad + 10, y: iy + 6, width: innerCardW - 20, height: qb.height - 10,
            text: qb.lines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
            link: qb.link || null,
            customData: {
              tptSwatchColor: qb.slot.hex,
              tptSwatchRing: relativeLuminance(qb.slot.hex) > 0.85 ? "#64748B" : qb.slot.hex,
            },
          });
          iy += qb.height + 6;
        }

        // Bottom Portal Pills ([PDF], [Note], [Visual Book])
        let bx = cx + cPad + pad;
        const zotUri = s.zotero && s.zotero.parentKey
          ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}`
          : (mc.quoteBlocks[0] && mc.quoteBlocks[0].link) || "";
        if (zotUri) {
          const p1 = b.addPill({
            x: bx, y: iy + 2, text: "PDF / Zotero", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: T.linkBorder, backgroundColor: T.linkBg, textColor: T.linkText, link: zotUri,
          });
          bx += p1.width + 8;
        }
        if (s.obsidian && s.obsidian.primaryNotePath) {
          const p2 = b.addPill({
            x: bx, y: iy + 2, text: "Obsidian Note", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: T.badgeBorder, backgroundColor: T.badgeBg, textColor: T.badgeText,
            link: `[[${s.obsidian.primaryNotePath.replace(/\.md$/i, "")}]]`,
          });
          bx += p2.width + 8;
        }
        if (s.obsidian && s.obsidian.visualBookPaths && s.obsidian.visualBookPaths.length) {
          b.addPill({
            x: bx, y: iy + 2, text: "Visual Book", fontSize: 11.5, padX: 9, padY: 4,
            strokeColor: "#A855F7", backgroundColor: mixHex("#A855F7", T.cardBg, 0.16), textColor: T.titleText,
            link: `[[${s.obsidian.visualBookPaths[0].replace(/\.md$/i, "")}]]`,
          });
        }

        cardY += mc.height + cardsGap;
      }

      if (overflowCount > 0) {
        const extraNames = members.slice(maxPapersPerCluster, maxPapersPerCluster + 5).map((m) => m.displayAuthorYear).join(", ");
        b.addRect({
          x: cx + cPad, y: cardY, width: cardW, height: overflowH,
          strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, strokeStyle: "dashed",
        });
        b.addText({
          x: cx + cPad + 14, y: cardY + 14, width: cardW - 28, height: 28,
          text: `+${overflowCount} additional source${overflowCount === 1 ? "" : "s"} in cluster: ${extraNames}${overflowCount > 5 ? ", ..." : ""}`,
          fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText,
        });
        regBox(boxGroups.zone2PaperCardsByCluster[comm.clusterId], `${comm.clusterId}_overflow`, cx + cPad, cardY, cardW, overflowH);
      }

      colHeights[bestCol] = cy + clusterH + 28;
    }

    const zone2BottomY = Math.max(...colHeights);
    regBox(boxGroups.zones, "zone2_clusters", marginX, zone2StartY, innerW, zone2BottomY - zone2StartY);

    // ── RESERVED 96px INTER-ZONE ROUTING CHANNEL (Zone 2 -> Zone 3) ─────────
    const ch1TopY = zone2BottomY;
    const zone3StartY = ch1TopY + zoneChannel;
    const halfW = Math.floor((innerW - colGutter) / 2);
    const leftX = marginX;
    const rightX = marginX + halfW + colGutter;

    // Draw clean channel guide & curved routing arrows strictly inside the 96px channel
    const anchorVals = [...clusterAnchors.values()];
    if (anchorVals.length >= 1) {
      b.addArrow({
        startX: anchorVals[0].x,
        startY: Math.min(anchorVals[0].bottomY + 4, ch1TopY + 8),
        ctrlX: (anchorVals[0].x + (leftX + halfW / 2)) / 2,
        ctrlY: ch1TopY + zoneChannel * 0.48,
        endX: leftX + halfW / 2,
        endY: zone3StartY - 8,
        strokeColor: "#F19837",
        strokeWidth: 2.4,
        strokeStyle: "dashed",
        label: "Empirical & Cross-Silo Tensions",
      });
    }
    if (anchorVals.length >= 2) {
      const aLast = anchorVals[anchorVals.length - 1];
      b.addArrow({
        startX: aLast.x,
        startY: Math.min(aLast.bottomY + 4, ch1TopY + 8),
        ctrlX: (aLast.x + (rightX + halfW / 2)) / 2,
        ctrlY: ch1TopY + zoneChannel * 0.48,
        endX: rightX + halfW / 2,
        endY: zone3StartY - 8,
        strokeColor: T.goldAccent,
        strokeWidth: 2.6,
        strokeStyle: "dashed",
        label: "Uncited Swanson A-B-C Bridges",
      });
    }

    // ── ZONE 3: DIALECTICS & SWANSON A-B-C BRIDGE ATRIUM ────────────────────
    b.addText({
      x: leftX, y: zone3StartY, width: halfW, height: 28,
      text: "ZONE 3A  |  EMPIRICAL & CROSS-SILO CONTRADICTION LEDGER",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.clashAccent, customData: { tptFontWeight: "bold" },
    });
    b.addText({
      x: rightX, y: zone3StartY, width: halfW, height: 28,
      text: "ZONE 3B  |  SWANSON A-B-C STRUCTURAL HOLE BRIDGES",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.goldAccent, customData: { tptFontWeight: "bold" },
    });

    let z3LeftY = zone3StartY + 38;
    let z3RightY = zone3StartY + 38;

    const clashesToDraw =
      trackA && Array.isArray(trackA.contradictions) && trackA.contradictions.length
        ? trackA.contradictions.slice(0, 4).map((c) => ({
            id: c.id,
            title: c.tensionTitle,
            atomA: atomById.get(c.sideAAtomIds[0]),
            atomB: atomById.get(c.sideBAtomIds[0]),
            note: c.methodologicalExplanation,
            badge: (c.parity && c.parity.badge) || (c.temporal && c.temporal.badge) || "Slot 6 Compared",
          }))
        : (graph.frictionCandidates || []).slice(0, 4).map((f) => ({
            id: f.frictionId,
            title: f.kind === "slot4-vs-slot4" ? "Direct Empirical Polarity Clash (Slot 4 vs Slot 4)" : "Cross-Silo Ethical / Conceptual Tension (Slot 2 vs Slot 4/5)",
            atomA: atomById.get(f.atomIdA),
            atomB: atomById.get(f.atomIdB),
            note: `${(srcById.get(f.sourceA)?.methodProfile?.designClass || "study")} vs. ${(srcById.get(f.sourceB)?.methodProfile?.designClass || "study")}${f.isUncited ? "  ·  Uncited Pair (Invisible Line)" : ""}`,
            badge: (f.parity && f.parity.badge) || (f.temporal && f.temporal.badge) || "Offline Polarity Clash",
          }));

    if (!clashesToDraw.length) {
      b.addRect({ x: leftX, y: z3LeftY, width: halfW, height: 84, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: leftX + 20, y: z3LeftY + 28, width: halfW - 40, height: 28,
        text: "No opposite-polarity clashes detected in this scope (add Slot 2/4 coded sources or run AI Track A/B).",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone3Cards, "clash_empty", leftX, z3LeftY, halfW, 84);
      z3LeftY += 104;
    } else {
      for (const cl of clashesToDraw) {
        const pad = 18;
        const iw = halfW - pad * 2;
        const sA = cl.atomA ? srcById.get(cl.atomA.sourceId) : null;
        const sB = cl.atomB ? srcById.get(cl.atomB.sourceId) : null;
        const tLines = wrapTextToWidth(cl.title, iw, 16, { maxLines: 2 });
        const tBlk = measureTextBlock(tLines, 16, 1.26);
        const qAText = cl.atomA ? `${sA ? sA.displayAuthorYear : ""} [p. ${cl.atomA.pageLabel || "?"}]: "${cl.atomA.verbatimQuote.slice(0, 170)}"` : "";
        const qBText = cl.atomB ? `${sB ? sB.displayAuthorYear : ""} [p. ${cl.atomB.pageLabel || "?"}]: "${cl.atomB.verbatimQuote.slice(0, 170)}"` : "";
        const qALines = wrapTextToWidth(qAText, iw - 20, 13, { maxLines: 3 });
        const qBLines = wrapTextToWidth(qBText, iw - 20, 13, { maxLines: 3 });
        const qABlk = measureTextBlock(qALines, 13, 1.3);
        const qBBlk = measureTextBlock(qBLines, 13, 1.3);
        const nLines = wrapTextToWidth(`Methods / Context: ${cl.note}`, iw, 12.5, { maxLines: 2 });
        const nBlk = measureTextBlock(nLines, 12.5, 1.3);
        const cH = pad + tBlk.height + 10 + (qABlk.height + 14) + 10 + (qBBlk.height + 14) + 10 + nBlk.height + pad;

        b.addRect({ x: leftX, y: z3LeftY, width: halfW, height: cH, strokeColor: "#F19837", backgroundColor: T.cardBg, strokeWidth: 2 });
        regBox(boxGroups.zone3Cards, `clash_${cl.id}`, leftX, z3LeftY, halfW, cH);

        let iy = z3LeftY + pad;
        b.addText({ x: leftX + pad, y: iy, width: iw, height: tBlk.height, text: tLines.join("\n"), fontSize: 16, lineHeight: 1.26, strokeColor: T.titleText, customData: { tptFontWeight: "bold" } });
        iy += tBlk.height + 10;

        const slA = cl.atomA ? (slotByNum.get(String(cl.atomA.slotNum)) || slots[3]) : slots[3];
        b.addRect({ x: leftX + pad, y: iy, width: iw, height: qABlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: cl.atomA?.backlinks?.zoteroPdfUri || cl.atomA?.backlinks?.obsidianWiki || null });
        b.addText({ x: leftX + pad + 10, y: iy + 7, width: iw - 20, height: qABlk.height, text: qALines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: cl.atomA?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slA.hex, tptSwatchRing: slA.hex } });
        iy += qABlk.height + 24;

        const slB = cl.atomB ? (slotByNum.get(String(cl.atomB.slotNum)) || slots[3]) : slots[3];
        b.addRect({ x: leftX + pad, y: iy, width: iw, height: qBBlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: cl.atomB?.backlinks?.zoteroPdfUri || cl.atomB?.backlinks?.obsidianWiki || null });
        b.addText({ x: leftX + pad + 10, y: iy + 7, width: iw - 20, height: qBBlk.height, text: qBLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: cl.atomB?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slB.hex, tptSwatchRing: slB.hex } });
        iy += qBBlk.height + 24;

        b.addText({ x: leftX + pad, y: iy, width: iw, height: nBlk.height, text: nLines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.amberNote });
        z3LeftY += cH + 22;
      }
    }

    const bridgesToDraw =
      trackB && Array.isArray(trackB.emergentBridgeHypotheses) && trackB.emergentBridgeHypotheses.length
        ? trackB.emergentBridgeHypotheses.slice(0, 4).map((br) => ({
            id: br.id,
            title: br.title,
            triad: `${br.constructA}  <->  [${br.pivotMechanismB}]  <->  ${br.constructC}`,
            atomA: atomById.get(br.clusterAAtomIds[0]),
            atomC: atomById.get(br.clusterCAtomIds[0]),
            summary: br.hypothesis,
            jingleWarning: false,
          }))
        : (graph.swansonBridges || []).slice(0, 4).map((br) => ({
            id: br.bridgeId,
            title: `Uncited Structural Hole Bridge (Score ${br.score.toFixed(2)})`,
            triad: `${br.constructA}  <->  [${br.pivotB}]  <->  ${br.constructC}`,
            atomA: atomById.get(br.atomIdA),
            atomC: atomById.get(br.atomIdC),
            summary: `Bridges ${br.clusterA} and ${br.clusterC} with 0 direct citations via shared pivot "${br.pivotB}".`,
            jingleWarning: br.jingleWarning,
          }));

    if (!bridgesToDraw.length) {
      b.addRect({ x: rightX, y: z3RightY, width: halfW, height: 84, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: rightX + 20, y: z3RightY + 28, width: halfW - 40, height: 28,
        text: "No uncited cross-cluster Swanson A-B-C bridges exceeded threshold in this scope.",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone3Cards, "bridge_empty", rightX, z3RightY, halfW, 84);
      z3RightY += 104;
    } else {
      for (const br of bridgesToDraw) {
        const pad = 18;
        const iw = halfW - pad * 2;
        const sA = br.atomA ? srcById.get(br.atomA.sourceId) : null;
        const sC = br.atomC ? srcById.get(br.atomC.sourceId) : null;
        const tLines = wrapTextToWidth(`${br.title}${br.jingleWarning ? " [Polysemy Check]" : ""}`, iw, 16, { maxLines: 2 });
        const tBlk = measureTextBlock(tLines, 16, 1.26);
        const triLines = wrapTextToWidth(br.triad, iw - 16, 13.5, { maxLines: 2 });
        const triBlk = measureTextBlock(triLines, 13.5, 1.28);
        const qAText = br.atomA ? `${sA ? sA.displayAuthorYear : ""} [p. ${br.atomA.pageLabel || "?"}]: "${br.atomA.verbatimQuote.slice(0, 165)}"` : "";
        const qCText = br.atomC ? `${sC ? sC.displayAuthorYear : ""} [p. ${br.atomC.pageLabel || "?"}]: "${br.atomC.verbatimQuote.slice(0, 165)}"` : "";
        const qALines = wrapTextToWidth(qAText, iw - 20, 13, { maxLines: 2 });
        const qCLines = wrapTextToWidth(qCText, iw - 20, 13, { maxLines: 2 });
        const qABlk = measureTextBlock(qALines, 13, 1.3);
        const qCBlk = measureTextBlock(qCLines, 13, 1.3);
        const sumLines = wrapTextToWidth(br.summary, iw, 12.5, { maxLines: 2 });
        const sumBlk = measureTextBlock(sumLines, 12.5, 1.3);
        const cH = pad + tBlk.height + 8 + (triBlk.height + 12) + 10 + (qABlk.height + 14) + 8 + (qCBlk.height + 14) + 10 + sumBlk.height + pad;

        b.addRect({ x: rightX, y: z3RightY, width: halfW, height: cH, strokeColor: T.goldAccent, backgroundColor: T.cardBg, strokeWidth: 2, strokeStyle: "dashed" });
        regBox(boxGroups.zone3Cards, `bridge_${br.id}`, rightX, z3RightY, halfW, cH);

        let iy = z3RightY + pad;
        b.addText({ x: rightX + pad, y: iy, width: iw, height: tBlk.height, text: tLines.join("\n"), fontSize: 16, lineHeight: 1.26, strokeColor: T.titleText, customData: { tptFontWeight: "bold" } });
        iy += tBlk.height + 8;

        b.addRect({ x: rightX + pad, y: iy, width: iw, height: triBlk.height + 12, strokeColor: T.goldAccent, backgroundColor: mixHex(T.goldAccent, T.cardBg, 0.14), strokeWidth: 1 });
        b.addText({ x: rightX + pad + 8, y: iy + 6, width: iw - 16, height: triBlk.height, text: triLines.join("\n"), fontSize: 13.5, lineHeight: 1.28, strokeColor: T.titleText, textAlign: "center", customData: { tptFontWeight: "bold" } });
        iy += triBlk.height + 22;

        const slA = br.atomA ? (slotByNum.get(String(br.atomA.slotNum)) || slots[0]) : slots[0];
        b.addRect({ x: rightX + pad, y: iy, width: iw, height: qABlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: br.atomA?.backlinks?.zoteroPdfUri || null });
        b.addText({ x: rightX + pad + 10, y: iy + 7, width: iw - 20, height: qABlk.height, text: qALines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: br.atomA?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slA.hex, tptSwatchRing: slA.hex } });
        iy += qABlk.height + 22;

        const slC = br.atomC ? (slotByNum.get(String(br.atomC.slotNum)) || slots[0]) : slots[0];
        b.addRect({ x: rightX + pad, y: iy, width: iw, height: qCBlk.height + 14, strokeColor: T.subCardBorder, backgroundColor: T.subCardBg, strokeWidth: 1, link: br.atomC?.backlinks?.zoteroPdfUri || null });
        b.addText({ x: rightX + pad + 10, y: iy + 7, width: iw - 20, height: qCBlk.height, text: qCLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText, link: br.atomC?.backlinks?.zoteroPdfUri || null, customData: { tptSwatchColor: slC.hex, tptSwatchRing: slC.hex } });
        iy += qCBlk.height + 22;

        b.addText({ x: rightX + pad, y: iy, width: iw, height: sumBlk.height, text: sumLines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText });
        z3RightY += cH + 22;
      }
    }

    const zone3BottomY = Math.max(z3LeftY, z3RightY);
    regBox(boxGroups.zones, "zone3_atrium", marginX, zone3StartY, innerW, zone3BottomY - zone3StartY);

    // ── ZONE 4: CHRONOLOGICAL GAP-CLOSURE RIVER & PERSISTENT OPEN FRONTIER ──
    const zone4StartY = zone3BottomY + zoneChannel;
    b.addText({
      x: marginX, y: zone4StartY, width: innerW, height: 28,
      text: "ZONE 4  |  CHRONOLOGICAL GAP-CLOSURE RIVER (SLOT 7 KNOWLEDGE GAPS -> SLOT 4 FINDINGS & OPEN FRONTIER)",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.gapAccent, customData: { tptFontWeight: "bold" },
    });

    let z4Y = zone4StartY + 38;
    const riverCardW = Math.floor(innerW * 0.41);
    const riverMidW = innerW - riverCardW * 2;
    const riverRightX = marginX + riverCardW + riverMidW;
    const riverRows = (graph.gapMatches || []).slice(0, 5);

    if (!riverRows.length) {
      b.addRect({ x: marginX, y: z4Y, width: innerW, height: 74, strokeColor: T.cardBorder, backgroundColor: T.cardBg, strokeWidth: 1.5 });
      b.addText({
        x: marginX + 20, y: z4Y + 24, width: innerW - 40, height: 26,
        text: "No Slot 7 Knowledge Gap atoms coded in this corpus yet.",
        fontSize: 14, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone4Cards, "river_empty", marginX, z4Y, innerW, 74);
      z4Y += 94;
    } else {
      for (const gm of riverRows) {
        const gAtom = atomById.get(gm.gapAtomId);
        const fAtom = gm.findingAtomId ? atomById.get(gm.findingAtomId) : null;
        const gSrc = srcById.get(gm.gapSourceId);
        const fSrc = gm.findingSourceId ? srcById.get(gm.findingSourceId) : null;
        const pad = 14;
        const iw = riverCardW - pad * 2;

        const gHeader = `${gSrc ? gSrc.displayAuthorYear : "Gap Source"}  [Slot 7 Gap${gAtom?.pageLabel ? `, p. ${gAtom.pageLabel}` : ""}]`;
        const gLines = wrapTextToWidth(`"${(gAtom?.verbatimQuote || "").slice(0, 175)}"`, iw - 18, 13, { maxLines: 3 });
        const gBlk = measureTextBlock(gLines, 13, 1.3);

        const isOpen = gm.status === "persistent-open-frontier" || !fAtom;
        const rHeader = isOpen
          ? "PERSISTENT OPEN RESEARCH FRONTIER (0 EMPIRICAL ANSWERS)"
          : `${fSrc ? fSrc.displayAuthorYear : "Finding Source"}  [Slot 4 Finding${fAtom?.pageLabel ? `, p. ${fAtom.pageLabel}` : ""}]`;
        const rBody = isOpen
          ? "Unanswered across all newer Slot 4 findings in this corpus — high-value gap for dissertation framing or future empirical design."
          : `"${(fAtom.verbatimQuote || "").slice(0, 175)}"`;
        const rLines = wrapTextToWidth(rBody, iw - 18, 13, { maxLines: 3 });
        const rBlk = measureTextBlock(rLines, 13, 1.3);

        const rowH = Math.max(gBlk.height, rBlk.height) + 22 + pad * 2 + 12;

        // Left: Slot 7 Gap Card
        b.addRect({
          x: marginX, y: z4Y, width: riverCardW, height: rowH,
          strokeColor: "#E56EEE", backgroundColor: T.cardBg, strokeWidth: 2,
          link: gAtom?.backlinks?.zoteroPdfUri || gAtom?.backlinks?.obsidianWiki || null,
        });
        b.addText({
          x: marginX + pad, y: z4Y + pad, width: iw, height: 20,
          text: gHeader, fontSize: 13.5, lineHeight: 1.25, strokeColor: "#E56EEE",
          customData: { tptFontWeight: "bold", tptSwatchColor: "#E56EEE", tptSwatchRing: "#E56EEE" },
        });
        b.addText({
          x: marginX + pad, y: z4Y + pad + 26, width: iw, height: gBlk.height,
          text: gLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
          link: gAtom?.backlinks?.zoteroPdfUri || null,
        });
        regBox(boxGroups.zone4Cards, `gap_L_${gm.matchId}`, marginX, z4Y, riverCardW, rowH);

        // Middle: Status Arrow
        const arrowColor = gm.status === "resolved" ? "#5FB236" : gm.status === "partially-resolved" ? "#F59E0B" : "#E56EEE";
        const arrowLabel =
          gm.status === "resolved"
            ? `RESOLVED (${gm.score.toFixed(2)})`
            : gm.status === "partially-resolved"
            ? `PARTIAL (${gm.score.toFixed(2)})`
            : "OPEN FRONTIER";
        b.addArrow({
          startX: marginX + riverCardW + 10,
          startY: z4Y + rowH / 2,
          endX: riverRightX - 10,
          endY: z4Y + rowH / 2,
          strokeColor: arrowColor,
          strokeWidth: 2.6,
          strokeStyle: gm.status === "resolved" ? "solid" : "dashed",
          label: arrowLabel,
        });

        // Right: Slot 4 Finding or Open Frontier Card
        b.addRect({
          x: riverRightX, y: z4Y, width: riverCardW, height: rowH,
          strokeColor: isOpen ? "#E56EEE" : "#5FB236",
          backgroundColor: isOpen ? mixHex("#E56EEE", T.cardBg, 0.1) : T.cardBg,
          strokeWidth: 2,
          strokeStyle: isOpen ? "dashed" : "solid",
          link: fAtom?.backlinks?.zoteroPdfUri || fAtom?.backlinks?.obsidianWiki || null,
        });
        b.addText({
          x: riverRightX + pad, y: z4Y + pad, width: iw, height: 20,
          text: rHeader, fontSize: 13.5, lineHeight: 1.25,
          strokeColor: isOpen ? "#E56EEE" : "#5FB236",
          customData: {
            tptFontWeight: "bold",
            tptSwatchColor: isOpen ? "#E56EEE" : "#5FB236",
            tptSwatchRing: isOpen ? "#E56EEE" : "#5FB236",
          },
        });
        b.addText({
          x: riverRightX + pad, y: z4Y + pad + 26, width: iw, height: rBlk.height,
          text: rLines.join("\n"), fontSize: 13, lineHeight: 1.3, strokeColor: T.bodyText,
          link: fAtom?.backlinks?.zoteroPdfUri || null,
        });
        regBox(boxGroups.zone4Cards, `gap_R_${gm.matchId}`, riverRightX, z4Y, riverCardW, rowH);

        z4Y += rowH + 20;
      }
    }

    regBox(boxGroups.zones, "zone4_river", marginX, zone4StartY, innerW, z4Y - zone4StartY);

    // ── ZONE 5: LENS SATURATION / REVIEWER #2 HEALTH STRIP + FOOTER ─────────
    const zone5StartY = z4Y + 44;
    const rev2 = graph.reviewer2 || runReviewer2DeterministicAudit(safeCorpus, graph);
    const satRows =
      (trackA && Array.isArray(trackA.lensSaturation) && trackA.lensSaturation.length
        ? trackA.lensSaturation
        : computeLensSaturationScorecard(safeCorpus, activeProfiles, [])) || [];

    b.addText({
      x: marginX, y: zone5StartY, width: innerW, height: 28,
      text: satRows.length
        ? "ZONE 5  |  OBJECTIVE LENS SATURATION SCORECARD & REVIEWER #2 METHODOLOGICAL STRESS TEST"
        : "ZONE 5  |  REVIEWER #2 DETERMINISTIC 6-METRIC CORPUS HEALTH STRIP",
      fontSize: 16, lineHeight: 1.3, strokeColor: T.mutedText, customData: { tptFontWeight: "bold" },
    });

    let z5Y = zone5StartY + 38;
    const gap5 = 20;

    // Optional Lens Saturation Grid (Track A)
    if (satRows.length) {
      const satCols = Math.min(4, Math.max(2, satRows.length));
      const satW = Math.floor((innerW - gap5 * (satCols - 1)) / satCols);
      const satH = 104;
      for (let i = 0; i < satRows.length; i++) {
        const sr = satRows[i];
        const r = Math.floor(i / satCols);
        const c = i % satCols;
        const sx = marginX + c * (satW + gap5);
        const sy = z5Y + r * (satH + gap5);
        const statusCol = sr.status === "saturated-balanced" ? "#5FB236" : sr.status === "starved" ? "#FF6666" : "#F59E0B";
        b.addRect({ x: sx, y: sy, width: satW, height: satH, strokeColor: statusCol, backgroundColor: T.cardBg, strokeWidth: 1.8 });
        b.addText({
          x: sx + 14, y: sy + 12, width: satW - 28, height: 22,
          text: `${sr.lensName} (${sr.distinctWorkCount} works)`,
          fontSize: 14, lineHeight: 1.25, strokeColor: T.titleText,
          customData: { tptFontWeight: "bold", tptSwatchColor: sr.profileColor, tptSwatchRing: sr.profileColor },
        });
        b.addText({
          x: sx + 14, y: sy + 40, width: satW - 28, height: 20,
          text: `Status: ${sr.status}  |  Theory ${sr.slotBreakdown.blueTheory} · Empirical ${sr.slotBreakdown.greenEmpirical} · Methods ${sr.slotBreakdown.violetMethods}`,
          fontSize: 12, lineHeight: 1.25, strokeColor: T.mutedText,
        });
        // Saturation progress bar
        const pct = Math.min(1, sr.distinctWorkCount / Math.max(3, safeCorpus.sources.length * 0.5));
        b.addRect({ x: sx + 14, y: sy + 72, width: satW - 28, height: 10, strokeColor: "transparent", backgroundColor: T.subCardBg, strokeWidth: 0 });
        if (pct > 0) {
          b.addRect({ x: sx + 14, y: sy + 72, width: Math.max(10, Math.round((satW - 28) * pct)), height: 10, strokeColor: "transparent", backgroundColor: statusCol, strokeWidth: 0 });
        }
        regBox(boxGroups.zone5Cards, `sat_${i}`, sx, sy, satW, satH);
      }
      const satRowCount = Math.ceil(satRows.length / satCols);
      z5Y += satRowCount * (satH + gap5) + 12;
    }

    // 6-Metric Reviewer #2 Health Grid (3 columns x 2 rows)
    const r2Cols = 3;
    const r2W = Math.floor((innerW - gap5 * (r2Cols - 1)) / r2Cols);
    const r2RowHeights = [0, 0];
    const r2Prepared = (rev2.metrics || []).slice(0, 6).map((m, idx) => {
      const lines = wrapTextToWidth(m.commentary, r2W - 28, 12.5, { maxLines: 3 });
      const blk = measureTextBlock(lines, 12.5, 1.3);
      const h = blk.height + 54;
      const row = Math.floor(idx / r2Cols);
      if (h > r2RowHeights[row]) r2RowHeights[row] = h;
      return { m, lines, blk, row, col: idx % r2Cols };
    });

    for (const item of r2Prepared) {
      const sx = marginX + item.col * (r2W + gap5);
      const sy = z5Y + (item.row === 0 ? 0 : r2RowHeights[0] + gap5);
      const h = r2RowHeights[item.row];
      const sevCol = item.m.severity === "fatal" ? "#FF6666" : item.m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      b.addRect({ x: sx, y: sy, width: r2W, height: h, strokeColor: sevCol, backgroundColor: T.cardBg, strokeWidth: 1.6 });
      b.addText({
        x: sx + 14, y: sy + 12, width: r2W - 28, height: 22,
        text: `${item.m.name}  [${item.m.severity.toUpperCase()}: ${item.m.value}]`,
        fontSize: 13.5, lineHeight: 1.25, strokeColor: T.titleText,
        customData: { tptFontWeight: "bold", tptSwatchColor: sevCol, tptSwatchRing: sevCol },
      });
      b.addText({
        x: sx + 14, y: sy + 40, width: r2W - 28, height: item.blk.height,
        text: item.lines.join("\n"), fontSize: 12.5, lineHeight: 1.3, strokeColor: T.mutedText,
      });
      regBox(boxGroups.zone5Cards, `r2_${item.m.id}`, sx, sy, r2W, h);
    }

    z5Y += r2RowHeights[0] + (r2RowHeights[1] > 0 ? gap5 + r2RowHeights[1] : 0) + 28;

    // Provenance Footer Bar
    const footerH = 54;
    b.addRect({ x: marginX, y: z5Y, width: innerW, height: footerH, strokeColor: T.zoneBorder, backgroundColor: T.footerBg, strokeWidth: 1.2 });
    b.addText({
      x: marginX + 20, y: z5Y + 17, width: innerW - 40, height: 22,
      text: `Taxonomy Constellation v1.1.0  ·  100% Verbatim-Grounded Cross-Corpus Synthesis Mural  ·  Click any [p. X] or portal pill to jump straight to source PDF/Note  ·  Generated ${dateISO}`,
      fontSize: 13, lineHeight: 1.3, strokeColor: T.mutedText,
    });
    regBox(boxGroups.zone5Cards, "zone5_footer", marginX, z5Y, innerW, footerH);

    const totalH = z5Y + footerH + 48;
    regBox(boxGroups.zones, "zone5_health_footer", marginX, zone5StartY, innerW, z5Y + footerH - zone5StartY);

    if (T.isAtelier) {
      prependAtelierMuralBackdrop(b, totalW, totalH);
    }

    return {
      builder: b,
      bounds: { width: totalW, height: totalH },
      themeName,
      mode,
      dateISO,
      scopeLabel: safeCorpus.scopeLabel || "Corpus",
      boxGroups,
      stats: {
        sources: safeCorpus.sources.length,
        atoms: safeCorpus.atoms.length,
        clusters: communities.length,
        clashes: clashesToDraw.length,
        bridges: bridgesToDraw.length,
        gapRows: riverRows.length,
      },
    };
  }

  function boxesIntersect(a, b) {
    const xOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const yOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
    return xOverlap > 0 && yOverlap > 0 ? xOverlap * yOverlap : 0;
  }

  function assertZeroMuralOverlaps(muralLayout) {
    const groups = (muralLayout && muralLayout.boxGroups) || {};
    const overlaps = [];
    let checkedPairs = 0;

    const checkList = (groupName, list) => {
      const arr = Array.isArray(list) ? list : [];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          checkedPairs++;
          const area = boxesIntersect(arr[i], arr[j]);
          if (area > 0) {
            overlaps.push({ group: groupName, a: arr[i].id, b: arr[j].id, area, rectA: arr[i], rectB: arr[j] });
          }
        }
      }
    };

    checkList("zones", groups.zones);
    checkList("zone2Clusters", groups.zone2Clusters);
    for (const [cid, cards] of Object.entries(groups.zone2PaperCardsByCluster || {})) {
      checkList(`cluster:${cid}`, cards);
    }
    checkList("zone3Cards", groups.zone3Cards);
    checkList("zone4Cards", groups.zone4Cards);
    checkList("zone5Cards", groups.zone5Cards);

    return {
      ok: overlaps.length === 0,
      overlapCount: overlaps.length,
      checkedPairs,
      overlaps,
    };
  }

  // ── Mural Excalidraw (.excalidraw.md) Renderer w/ tpt_generated_hash ──────

  function renderConstellationMuralExcalidraw(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds, themeName, mode, dateISO, scopeLabel } = layout;

    const appState = {
      theme: builder.theme.excalidrawTheme || (builder.theme.theme === "light" ? "light" : "dark"),
      viewBackgroundColor: builder.theme.canvasBg,
      currentItemFontFamily: 2,
      gridSize: null,
    };
    const drawingJson = {
      type: "excalidraw",
      version: 2,
      source: "https://github.com/zsviczian/obsidian-excalidraw-plugin",
      elements: builder.elements,
      appState,
      files: {},
    };

    const textEntries = [];
    const linkEntries = [];
    for (const el of builder.elements) {
      if (el.type === "text" && el.text) textEntries.push(`${el.text} ^${el.id}`);
      if (el.link) linkEntries.push(`${el.id}: ${el.link}`);
    }

    const bodyParts = [
      "# Excalidraw Data",
      "",
      "## Text Elements",
      textEntries.join("\n\n"),
      "",
    ];
    if (linkEntries.length) bodyParts.push("## Element Links", linkEntries.join("\n\n"), "");
    bodyParts.push("%%", "## Drawing", "```json", JSON.stringify(drawingJson, null, 2), "```", "%%");
    const excalidrawBody = bodyParts.join("\n");
    const hash = computeContentHash(excalidrawBody);

    const yamlEsc = (v) => `"${String(v || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
    const fm = [
      "---",
      "excalidraw-plugin: parsed",
      "tags:",
      "  - excalidraw",
      "  - taxonomy-constellation",
      "  - panoramic-mural",
      "tct_mural: true",
      `tct_scope: ${yamlEsc(scopeLabel)}`,
      `tct_mode: ${yamlEsc(mode)}`,
      `tpt_theme: ${yamlEsc(themeName)}`,
      `tpt_generated_hash: ${yamlEsc(hash)}`,
      `generated: ${yamlEsc(dateISO)}`,
      "---",
    ].join("\n");

    const markdown = [
      fm,
      "==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==",
      "",
      excalidrawBody,
      "",
    ].join("\n");

    return {
      markdown,
      hash,
      bounds,
      elementCount: builder.elements.length,
      linkCount: linkEntries.length,
      layout,
    };
  }

  // ── Mural Pure-Vector SVG & Pure-JS PDF 1.4 Renderers ─────────────────────

  const VECTOR_EMOJI_STRIP_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE0E}\u{FE0F}\u{200D}]+/gu;

  function cleanVectorLine(line, { isFirstLine = false, hasSwatch = false } = {}) {
    let s = String(line || "");
    s = s.replace(/<span[^>]*>\s*[\u25CF\u25CB\u25AA\u25AB\u2022]?\s*<\/span>/gi, "");
    s = s.replace(/[\u25CF\u25CB\u25AA\u25AB]\s*/g, "");
    s = s.replace(VECTOR_EMOJI_STRIP_RE, "");
    if (isFirstLine && hasSwatch) s = s.replace(/^\s+/, "");
    return s;
  }

  function escapeXml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function resolveExternalUri(rawLink, opts = {}) {
    const s = String(rawLink || "").trim();
    if (!s) return null;
    if (/^(?:https?:|zotero:|obsidian:)/i.test(s)) return s;
    const wiki = /^\[\[([^\]|]+)(?:\|[^\]]*)?\]\]$/.exec(s);
    if (wiki && opts.obsidianVaultName) {
      const target = wiki[1].split("#")[0].trim();
      if (target) {
        return `obsidian://open?vault=${encodeURIComponent(String(opts.obsidianVaultName))}&file=${encodeURIComponent(target)}`;
      }
    }
    return null;
  }

  function computeArrowGeom(el) {
    const pts = Array.isArray(el.points) && el.points.length >= 2 ? el.points : [[0, 0], [1, 0]];
    const p0 = [el.x + pts[0][0], el.y + pts[0][1]];
    const ctrl = pts.length >= 3 ? [el.x + pts[1][0], el.y + pts[1][1]] : null;
    const last = pts[pts.length - 1];
    const p2 = [el.x + last[0], el.y + last[1]];
    const ref = ctrl || p0;
    let dx = p2[0] - ref[0];
    let dy = p2[1] - ref[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const headLen = 11;
    const headHalfW = 5;
    return {
      p0,
      ctrl,
      p2,
      lineEnd: [p2[0] - ux * (headLen * 0.65), p2[1] - uy * (headLen * 0.65)],
      leftWing: [p2[0] - ux * headLen - uy * headHalfW, p2[1] - uy * headLen + ux * headHalfW],
      rightWing: [p2[0] - ux * headLen + uy * headHalfW, p2[1] - uy * headLen - ux * headHalfW],
    };
  }

  function renderConstellationMuralSVG(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds } = layout;
    const T = builder.theme;
    const W = Math.ceil(bounds.width);
    const H = Math.ceil(bounds.height);
    const byId = new Map(builder.elements.map((e) => [e.id, e]));
    const fontStack = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

    const parts = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${escapeXml(T.canvasBg)}"/>`,
    ];

    const wrapLink = (uri, inner) =>
      uri ? `<a href="${escapeXml(uri)}" xlink:href="${escapeXml(uri)}" target="_blank">${inner}</a>` : inner;

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);
      if (el.type === "rectangle") {
        const fill = el.backgroundColor && el.backgroundColor !== "transparent" ? el.backgroundColor : "none";
        const stroke = el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0 ? el.strokeColor : "none";
        const rx = el.roundness ? Math.min(10, Math.floor(Math.min(el.width, el.height) * 0.22)) : 0;
        const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="6 4"' : "";
        const rectTag = `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}"${rx ? ` rx="${rx}" ry="${rx}"` : ""} fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}"${stroke !== "none" ? ` stroke-width="${el.strokeWidth}"${dash}` : ""}/>`;
        parts.push(wrapLink(uri, rectTag));
      } else if (el.type === "arrow") {
        const g = computeArrowGeom(el);
        const dash = el.strokeStyle === "dashed" ? ' stroke-dasharray="7 4"' : "";
        const d = g.ctrl
          ? `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} Q ${g.ctrl[0].toFixed(1)} ${g.ctrl[1].toFixed(1)} ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`
          : `M ${g.p0[0].toFixed(1)} ${g.p0[1].toFixed(1)} L ${g.lineEnd[0].toFixed(1)} ${g.lineEnd[1].toFixed(1)}`;
        const poly = `${g.p2[0].toFixed(1)},${g.p2[1].toFixed(1)} ${g.leftWing[0].toFixed(1)},${g.leftWing[1].toFixed(1)} ${g.rightWing[0].toFixed(1)},${g.rightWing[1].toFixed(1)}`;
        parts.push(`<g><path d="${d}" fill="none" stroke="${escapeXml(el.strokeColor)}" stroke-width="${el.strokeWidth || 2.4}" stroke-linecap="round"${dash}/><polygon points="${poly}" fill="${escapeXml(el.strokeColor)}"/></g>`);
      } else if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fs = Number(el.fontSize) || 15;
        const lh = Number(el.lineHeight) || 1.32;
        const step = fs * lh;
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBold = cd.tptFontWeight === "bold";
        const swatch = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const ring = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatch) : swatch;
        const dotR = fs >= 17 ? 5.5 : 4.5;
        const dotAdv = dotR * 2 + 7;
        const cleanLines = rawLines.map((ln, idx) => cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatch) }));

        const grp = [];
        if (cd.tptEdgeLabel) {
          grp.push(`<rect x="${el.x - 5}" y="${el.y - 3}" width="${el.width + 10}" height="${el.height + 6}" rx="5" fill="${escapeXml(T.edgeLabelBg)}" stroke="${escapeXml(el.strokeColor)}" stroke-width="0.8"/>`);
        }
        const blockH = cleanLines.length * step;
        const topY = container && el.verticalAlign === "middle" ? container.y + (container.height - blockH) / 2 : el.y;
        const midX = container ? container.x + container.width / 2 : el.x + el.width / 2;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const line = cleanLines[idx];
          const by = topY + idx * step + fs * 0.85;
          const wt = isBold ? ' font-weight="700"' : ' font-weight="400"';
          const drawDot = idx === 0 && Boolean(swatch);
          if (isCentered) {
            if (drawDot) {
              const estW = measureLineWidth(line, fs) * 0.92;
              const startX = midX - (dotAdv + estW) / 2;
              grp.push(`<circle cx="${(startX + dotR).toFixed(1)}" cy="${(by - fs * 0.32).toFixed(1)}" r="${dotR}" fill="${escapeXml(swatch)}" stroke="${escapeXml(ring)}" stroke-width="0.8"/>`);
              grp.push(`<text x="${(startX + dotAdv).toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="start">${escapeXml(line)}</text>`);
            } else {
              grp.push(`<text x="${midX.toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="middle">${escapeXml(line)}</text>`);
            }
          } else {
            let tx = el.x;
            if (drawDot) {
              grp.push(`<circle cx="${(el.x + dotR + 1).toFixed(1)}" cy="${(by - fs * 0.34).toFixed(1)}" r="${dotR}" fill="${escapeXml(swatch)}" stroke="${escapeXml(ring)}" stroke-width="0.9"/>`);
              tx = el.x + dotAdv + 1;
            }
            grp.push(`<text x="${tx.toFixed(1)}" y="${by.toFixed(1)}" font-family="${fontStack}" font-size="${fs}"${wt} fill="${escapeXml(el.strokeColor)}" text-anchor="start">${escapeXml(line)}</text>`);
          }
        }
        const inner = grp.length > 1 ? `<g>${grp.join("")}</g>` : (grp[0] || "");
        if (inner) parts.push(wrapLink(uri, inner));
      }
    }

    parts.push("</svg>");
    return { svg: parts.join("\n"), width: W, height: H, bounds, layout };
  }

  // Pure-JS PDF 1.4 Renderer (Zero External Deps, Bezier True-Color Dots & /URI Link Hotspots)
  const PDF_HELV_WIDTHS = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ];
  const PDF_WINANSI = { 0x2013: 0x96, 0x2014: 0x97, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2026: 0x85 };
  const PDF_TRANSLIT = { "\u2192": "->", "\u2190": "<-", "\u2194": "<->", "\u00B7": " - ", "\u2265": ">=", "\u2264": "<=" };

  function toPdfWinAnsi(text) {
    const out = [];
    for (const ch of Array.from(String(text || ""))) {
      const tr = PDF_TRANSLIT[ch];
      if (tr !== undefined) {
        for (const c of tr) out.push(c.charCodeAt(0));
        continue;
      }
      const cp = ch.codePointAt(0);
      if ((cp >= 0x20 && cp <= 0x7E) || (cp >= 0xA0 && cp <= 0xFF)) out.push(cp);
      else if (PDF_WINANSI[cp] !== undefined) out.push(PDF_WINANSI[cp]);
      else {
        const asc = ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
        for (const c of asc) {
          const p = c.codePointAt(0);
          if (p >= 0x20 && p <= 0x7E) out.push(p);
        }
      }
    }
    return out;
  }

  function pdfStrLit(bytes) {
    let s = "(";
    for (const b of bytes) {
      if (b === 0x28) s += "\\(";
      else if (b === 0x29) s += "\\)";
      else if (b === 0x5C) s += "\\\\";
      else if (b >= 0x20 && b <= 0x7E) s += String.fromCharCode(b);
      else s += "\\" + b.toString(8).padStart(3, "0");
    }
    return s + ")";
  }

  function pdfUriLit(uri) {
    let enc;
    try { enc = encodeURI(String(uri || "").trim()); } catch (_) { enc = String(uri || "").trim(); }
    let s = "(";
    for (let i = 0; i < enc.length; i++) {
      const c = enc.charCodeAt(i);
      if (c === 0x28) s += "\\(";
      else if (c === 0x29) s += "\\)";
      else if (c === 0x5C) s += "\\\\";
      else if (c >= 0x20 && c <= 0x7E) s += enc[i];
      else s += "%" + (c & 0xff).toString(16).toUpperCase().padStart(2, "0");
    }
    return s + ")";
  }

  function pdfNum(n) {
    const v = Math.round(Number(n) * 100) / 100;
    return Object.is(v, -0) ? "0" : String(v);
  }

  function pdfRgb(hex) {
    const [r, g, b] = hexToRgb(hex);
    return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
  }

  function pdfCirclePath(cx, cy, r) {
    const k = r * 0.55228475;
    return [
      `${pdfNum(cx + r)} ${pdfNum(cy)} m`,
      `${pdfNum(cx + r)} ${pdfNum(cy + k)} ${pdfNum(cx + k)} ${pdfNum(cy + r)} ${pdfNum(cx)} ${pdfNum(cy + r)} c`,
      `${pdfNum(cx - k)} ${pdfNum(cy + r)} ${pdfNum(cx - r)} ${pdfNum(cy + k)} ${pdfNum(cx - r)} ${pdfNum(cy)} c`,
      `${pdfNum(cx - r)} ${pdfNum(cy - k)} ${pdfNum(cx - k)} ${pdfNum(cy - r)} ${pdfNum(cx)} ${pdfNum(cy - r)} c`,
      `${pdfNum(cx + k)} ${pdfNum(cy - r)} ${pdfNum(cx + r)} ${pdfNum(cy - k)} ${pdfNum(cx + r)} ${pdfNum(cy)} c h`,
    ].join(" ");
  }

  function pdfRoundedRectPath(x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    if (rad <= 0.1) return `${pdfNum(x)} ${pdfNum(y)} ${pdfNum(w)} ${pdfNum(h)} re`;
    const k = rad * 0.55228475;
    const x1 = x + w;
    const y1 = y + h;
    return [
      `${pdfNum(x + rad)} ${pdfNum(y)} m`,
      `${pdfNum(x1 - rad)} ${pdfNum(y)} l`,
      `${pdfNum(x1 - rad + k)} ${pdfNum(y)} ${pdfNum(x1)} ${pdfNum(y + rad - k)} ${pdfNum(x1)} ${pdfNum(y + rad)} c`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad)} l`,
      `${pdfNum(x1)} ${pdfNum(y1 - rad + k)} ${pdfNum(x1 - rad + k)} ${pdfNum(y1)} ${pdfNum(x1 - rad)} ${pdfNum(y1)} c`,
      `${pdfNum(x + rad)} ${pdfNum(y1)} l`,
      `${pdfNum(x + rad - k)} ${pdfNum(y1)} ${pdfNum(x)} ${pdfNum(y1 - rad + k)} ${pdfNum(x)} ${pdfNum(y1 - rad)} c`,
      `${pdfNum(x)} ${pdfNum(y + rad)} l`,
      `${pdfNum(x)} ${pdfNum(y + rad - k)} ${pdfNum(x + rad - k)} ${pdfNum(y)} ${pdfNum(x + rad)} ${pdfNum(y)} c h`,
    ].join(" ");
  }

  function measurePdfHelvW(bytes, fsPt, bold) {
    let u = 0;
    for (const b of bytes) u += b >= 32 && b <= 126 ? PDF_HELV_WIDTHS[b - 32] : 556;
    return (u / 1000) * fsPt * (bold ? 1.055 : 1.0);
  }

  function renderConstellationMuralPDF(input, opts = {}) {
    const layout = input && input.builder && input.boxGroups ? input : buildConstellationMuralLayout(input, opts);
    const { builder, bounds, scopeLabel } = layout;
    const T = builder.theme;
    const scale = Math.min(0.75, 14000 / Math.max(bounds.width, bounds.height, 1));
    const pageW = Math.round(bounds.width * scale * 100) / 100;
    const pageH = Math.round(bounds.height * scale * 100) / 100;
    const px = (cx) => cx * scale;
    const py = (cy) => pageH - cy * scale;
    const ps = (l) => l * scale;

    const byId = new Map(builder.elements.map((e) => [e.id, e]));
    const ops = [`${pdfRgb(T.canvasBg)} rg 0 0 ${pdfNum(pageW)} ${pdfNum(pageH)} re f`];
    const linkAnnots = [];
    const addLink = (uri, rect) => {
      if (!uri || rect[2] <= rect[0] || rect[3] <= rect[1]) return;
      linkAnnots.push({ uri, rect });
    };

    for (const el of builder.elements) {
      const uri = resolveExternalUri(el.link, opts);
      if (el.type === "rectangle") {
        const hasFill = el.backgroundColor && el.backgroundColor !== "transparent";
        const hasStroke = el.strokeColor && el.strokeColor !== "transparent" && el.strokeWidth > 0;
        if (!hasFill && !hasStroke) continue;
        const rx = px(el.x);
        const ry = py(el.y + el.height);
        const rw = ps(el.width);
        const rh = ps(el.height);
        const rad = el.roundness ? ps(Math.min(10, Math.floor(Math.min(el.width, el.height) * 0.22))) : 0;
        ops.push("q");
        if (el.strokeStyle === "dashed") ops.push(`[${pdfNum(ps(6))} ${pdfNum(ps(4))}] 0 d`);
        if (hasFill) ops.push(`${pdfRgb(el.backgroundColor)} rg`);
        if (hasStroke) ops.push(`${pdfRgb(el.strokeColor)} RG ${pdfNum(Math.max(0.5, ps(el.strokeWidth)))} w`);
        const op = hasFill && hasStroke ? "B" : hasFill ? "f" : "S";
        ops.push(`${pdfRoundedRectPath(rx, ry, rw, rh, rad)} ${op} Q`);
        if (uri) addLink(uri, [rx, ry, rx + rw, ry + rh]);
      } else if (el.type === "arrow") {
        const g = computeArrowGeom(el);
        const p0x = px(g.p0[0]);
        const p0y = py(g.p0[1]);
        const e1x = px(g.lineEnd[0]);
        const e1y = py(g.lineEnd[1]);
        ops.push(`q ${pdfRgb(el.strokeColor)} RG ${pdfRgb(el.strokeColor)} rg ${pdfNum(Math.max(0.75, ps(el.strokeWidth || 2.4)))} w 1 J`);
        if (el.strokeStyle === "dashed") ops.push(`[${pdfNum(ps(7))} ${pdfNum(ps(4))}] 0 d`);
        if (g.ctrl) {
          const qx = px(g.ctrl[0]);
          const qy = py(g.ctrl[1]);
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(p0x + (2 / 3) * (qx - p0x))} ${pdfNum(p0y + (2 / 3) * (qy - p0y))} ${pdfNum(e1x + (2 / 3) * (qx - e1x))} ${pdfNum(e1y + (2 / 3) * (qy - e1y))} ${pdfNum(e1x)} ${pdfNum(e1y)} c S`);
        } else {
          ops.push(`${pdfNum(p0x)} ${pdfNum(p0y)} m ${pdfNum(e1x)} ${pdfNum(e1y)} l S`);
        }
        ops.push(`[] 0 d ${pdfNum(px(g.p2[0]))} ${pdfNum(py(g.p2[1]))} m ${pdfNum(px(g.leftWing[0]))} ${pdfNum(py(g.leftWing[1]))} l ${pdfNum(px(g.rightWing[0]))} ${pdfNum(py(g.rightWing[1]))} l h f Q`);
      } else if (el.type === "text") {
        const cd = el.customData || {};
        const rawLines = String(el.text || "").split("\n");
        const fsC = Number(el.fontSize) || 15;
        const fsPt = ps(fsC);
        const stepC = fsC * (Number(el.lineHeight) || 1.32);
        const container = el.containerId ? byId.get(el.containerId) : null;
        const isCentered = el.textAlign === "center";
        const isBold = cd.tptFontWeight === "bold";
        const swatch = cd.tptSwatchColor ? validHex(cd.tptSwatchColor, "") : "";
        const ring = cd.tptSwatchRing ? validHex(cd.tptSwatchRing, swatch) : swatch;
        const dotRC = fsC >= 17 ? 5.5 : 4.5;
        const dotAdvC = dotRC * 2 + 7;
        const cleanLines = rawLines.map((ln, idx) => cleanVectorLine(ln, { isFirstLine: idx === 0, hasSwatch: Boolean(swatch) }));

        if (cd.tptEdgeLabel) {
          ops.push(`${pdfRgb(T.edgeLabelBg)} rg ${pdfRgb(el.strokeColor)} RG 0.6 w ${pdfRoundedRectPath(px(el.x - 5), py(el.y + el.height + 3), ps(el.width + 10), ps(el.height + 6), ps(4))} B`);
        }
        const blockHC = cleanLines.length * stepC;
        const topYC = container && el.verticalAlign === "middle" ? container.y + (container.height - blockHC) / 2 : el.y;
        const midXC = container ? container.x + container.width / 2 : el.x + el.width / 2;

        for (let idx = 0; idx < cleanLines.length; idx++) {
          const bytes = toPdfWinAnsi(cleanLines[idx]);
          const drawDot = idx === 0 && Boolean(swatch);
          if (!bytes.length && !drawDot) continue;
          const baseYC = topYC + idx * stepC + fsC * 0.85;
          const fontTag = isBold ? "/F2" : "/F1";
          const twPt = measurePdfHelvW(bytes, fsPt, isBold);
          const maxWPt = ps(Math.max(24, container ? container.width - 14 : el.width + 8));

          let txPt;
          if (isCentered) {
            if (drawDot) {
              const totW = Math.min(maxWPt, ps(dotAdvC) + twPt);
              const sx = px(midXC) - totW / 2;
              ops.push(`${pdfRgb(swatch)} rg ${pdfRgb(ring)} RG ${pdfNum(Math.max(0.4, ps(0.8)))} w ${pdfCirclePath(sx + ps(dotRC), py(baseYC - fsC * 0.32), ps(dotRC))} B`);
              txPt = sx + ps(dotAdvC);
            } else {
              txPt = px(midXC) - Math.min(maxWPt, twPt) / 2;
            }
          } else {
            let sxC = el.x;
            if (drawDot) {
              ops.push(`${pdfRgb(swatch)} rg ${pdfRgb(ring)} RG ${pdfNum(Math.max(0.4, ps(0.9)))} w ${pdfCirclePath(px(el.x + dotRC + 1), py(baseYC - fsC * 0.34), ps(dotRC))} B`);
              sxC = el.x + dotAdvC + 1;
            }
            txPt = px(sxC);
          }

          if (bytes.length) {
            const avail = Math.max(20, maxWPt - (drawDot ? ps(dotAdvC) : 0));
            const tz = twPt > avail && twPt > 0 ? Math.max(75, Math.floor((avail / twPt) * 100)) : 100;
            ops.push(`BT ${fontTag} ${pdfNum(fsPt)} Tf ${pdfRgb(el.strokeColor)} rg ${tz < 100 ? `${tz} Tz ` : ""}1 0 0 1 ${pdfNum(txPt)} ${pdfNum(py(baseYC))} Tm ${pdfStrLit(bytes)} Tj${tz < 100 ? " 100 Tz" : ""} ET`);
          }
        }
        if (uri) addLink(uri, [px(el.x), py(el.y + el.height), px(el.x + el.width), py(el.y)]);
      }
    }

    const stream = ops.join("\n") + "\n";
    const objects = [
      "<< /Type /Catalog /Pages 3 0 R >>",
      `<< /Title (${toPdfWinAnsi(scopeLabel).map((b) => String.fromCharCode(b)).join("").replace(/[()\\]/g, "")}) /Creator (Taxonomy Constellation) /Producer (TaxonomyConstellationCore PDF 1.4) >>`,
      "<< /Type /Pages /Kids [7 0 R] /Count 1 >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    ];

    const annotRefs = linkAnnots.map((_, i) => `${8 + i} 0 R`).join(" ");
    objects.push(
      `<< /Type /Page /Parent 3 0 R /MediaBox [0 0 ${pdfNum(pageW)} ${pdfNum(pageH)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R${annotRefs ? ` /Annots [${annotRefs}]` : ""} >>`
    );
    for (const a of linkAnnots) {
      objects.push(`<< /Type /Annot /Subtype /Link /Rect [${a.rect.map(pdfNum).join(" ")}] /Border [0 0 0] /A << /S /URI /URI ${pdfUriLit(a.uri)} >> >>`);
    }

    const chunks = [];
    let byteOffset = 0;
    const pushStr = (s) => { chunks.push(s); byteOffset += s.length; };
    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(byteOffset);
      pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
    }
    const xrefOffset = byteOffset;
    pushStr(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
    for (let i = 1; i < offsets.length; i++) pushStr(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
    pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 2 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const bytes = new Uint8Array(byteOffset);
    let pos = 0;
    for (const ch of chunks) for (let i = 0; i < ch.length; i++) bytes[pos++] = ch.charCodeAt(i) & 0xff;

    return { bytes, widthPt: pageW, heightPt: pageH, pageCount: 1, linkCount: linkAnnots.length, bounds, layout };
  }

  // ── Document & Matrix Exporters (Markdown, CSV, .base, Standalone HTML) ───

  function formatAtomDualLinksMD(atom, source) {
    const parts = [];
    const pg = atom && atom.pageLabel ? `p. ${atom.pageLabel}` : "PDF";
    if (atom && atom.backlinks && atom.backlinks.zoteroPdfUri) {
      parts.push(`[📄 ${pg}](${atom.backlinks.zoteroPdfUri})`);
    }
    if (atom && atom.backlinks && atom.backlinks.obsidianWiki) {
      parts.push(atom.backlinks.obsidianWiki);
    } else if (source && source.obsidian && source.obsidian.primaryNotePath) {
      parts.push(`[[${source.obsidian.primaryNotePath.replace(/\.md$/i, "")}]]`);
    }
    return parts.join(" · ");
  }

  function formatDialecticalPairCalloutMD(edge, corpus) {
    const srcById = new Map((corpus?.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((corpus?.atoms || []).map((a) => [a.atomId, a]));
    const atomA = edge && edge.atomIdA ? atomById.get(edge.atomIdA) : null;
    const atomB = edge && edge.atomIdB ? atomById.get(edge.atomIdB) : null;
    const srcA = (atomA && srcById.get(atomA.sourceId)) || srcById.get(edge?.sourceA);
    const srcB = (atomB && srcById.get(atomB.sourceId)) || srcById.get(edge?.sourceB);

    const kindMeta = EDGE_VISUAL_GRAMMAR[edge?.kind] || { label: "Epistemic Connection" };
    const lines = [
      `> [!quote] ${kindMeta.label} — ${edge?.title || `${srcA?.displayAuthorYear || "Source A"} ↔ ${srcB?.displayAuthorYear || "Source B"}`}`,
    ];
    if (edge?.summary) lines.push(`> *${edge.summary}*`);
    if (atomA) {
      lines.push(
        `> - ${renderSlotDotHtml(atomA.slotHex)} **${srcA ? srcA.displayAuthorYear : atomA.citekey}** (${atomA.slotName}): "${atomA.verbatimQuote}" — ${formatAtomDualLinksMD(atomA, srcA)}`
      );
    }
    if (atomB) {
      lines.push(
        `> - ${renderSlotDotHtml(atomB.slotHex)} **${srcB ? srcB.displayAuthorYear : atomB.citekey}** (${atomB.slotName}): "${atomB.verbatimQuote}" — ${formatAtomDualLinksMD(atomB, srcB)}`
      );
    }
    if (srcA?.methodProfile && srcB?.methodProfile) {
      lines.push(
        `> - ${renderSlotDotHtml("#9956BE")} **Slot 6 Methods Comparison:** ${srcA.displayAuthorYear} (${srcA.methodProfile.designClass}${srcA.methodProfile.sampleN ? `, N=${srcA.methodProfile.sampleN}` : ""}) vs. ${srcB.displayAuthorYear} (${srcB.methodProfile.designClass}${srcB.methodProfile.sampleN ? `, N=${srcB.methodProfile.sampleN}` : ""}).`
      );
    }
    return lines.join("\n") + "\n";
  }

  function formatLiteratureScaffoldMD(trackA, corpus) {
    const srcById = new Map((corpus?.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((corpus?.atoms || []).map((a) => [a.atomId, a]));
    const scaffolds = (trackA && Array.isArray(trackA.thematicScaffolds) ? trackA.thematicScaffolds : []);
    const lines = ["# Thematic Literature-Review Scaffold (Verbatim-Anchored)", ""];

    if (!scaffolds.length) {
      lines.push("*(Run optional Track A Objective-Guided LLM Synthesis to generate thematic section scaffolds anchored to verified atoms.)*");
      return lines.join("\n");
    }

    for (const sc of scaffolds) {
      lines.push(`## Profile: \`${sc.profileId}\``, "");
      for (const sec of sc.sections || []) {
        lines.push(`### ${sec.heading}`, "", `> ${sec.coreArgument}`, "");
        for (const cl of sec.claims || []) {
          const cites = (cl.atomIds || [])
            .map((id) => {
              const a = atomById.get(id);
              if (!a) return "";
              const s = srcById.get(a.sourceId);
              const auth = s ? s.displayAuthorYear : a.citekey || a.sourceId;
              const zot = a.backlinks?.zoteroPdfUri ? `[${auth}, p. ${a.pageLabel || "?"}](${a.backlinks.zoteroPdfUri})` : `${auth}, p. ${a.pageLabel || "?"}`;
              return a.backlinks?.obsidianWiki ? `${zot} (${a.backlinks.obsidianWiki})` : zot;
            })
            .filter(Boolean);
          lines.push(`- **[${cl.discourseRole || "claim"}]** ${cl.statement} — ${cites.join("; ")}`);
        }
        lines.push("");
      }
    }
    return lines.join("\n");
  }

  function formatSynthesisReportMD({ corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [], mode = "objective", dateISO = "" } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const atomById = new Map((safeCorpus.atoms || []).map((a) => [a.atomId, a]));
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const dateStr = dateISO || new Date().toISOString().slice(0, 10);

    const lines = [
      "---",
      'tct_schema: "tct-synthesis-report-v1"',
      `scope: "${String(safeCorpus.scopeLabel || "Corpus").replace(/"/g, '\\"')}"`,
      `mode: "${mode}"`,
      `sources: ${safeCorpus.sources.length}`,
      `atoms: ${safeCorpus.atoms.length}`,
      `generated: "${dateStr}"`,
      "tags:",
      "  - taxonomy-constellation",
      "  - synthesis-report",
      "---",
      "",
      `# 🌌 Cross-Corpus Convergence & Contradiction Synthesis — ${safeCorpus.scopeLabel || "Corpus"}`,
      "",
      `> **Generated:** ${dateStr} · **Mode:** ${mode === "objective" ? "🎯 Objective-Guided" : "🔭 Epoché Blind-Spot"} · **Sources:** ${safeCorpus.sources.length} · **Verified Atoms:** ${safeCorpus.atoms.length} · **Louvain Communities:** ${graph.communities.length} (Q=${graph.modularity})`,
      "",
      "## 1. Taxonomy Distribution Key",
      "",
      "| Slot | Color & Role | Atoms |",
      "| :---: | :--- | :---: |",
    ];
    for (const sl of slots) {
      const cnt = safeCorpus.atoms.filter((a) => String(a.slotNum) === sl.num).length;
      lines.push(`| \`${sl.num}\` | ${renderSlotDotHtml(sl)} **${sl.name}** — ${sl.label} | ${cnt} |`);
    }

    lines.push("", "## 2. Epistemic Communities & Key Brokers", "");
    for (const c of graph.communities) {
      const members = c.memberSourceIds.map((id) => {
        const s = srcById.get(id);
        const sm = graph.sourceMetrics[id] || {};
        return `${s ? s.displayAuthorYear : id}${sm.isBroker ? " ★" : ""}${sm.isMaverick ? " [Maverick]" : ""}`;
      });
      lines.push(`- **${c.clusterId}: ${c.label}** (${c.size} works${c.medianYear ? `, median ${c.medianYear}` : ""}): ${members.join(", ")}`);
    }

    if (trackA && trackA.lensSaturation && trackA.lensSaturation.length) {
      lines.push("", "## 3. Objective Lens Saturation Scorecard (Track A)", "", "| Profile | Lens | Distinct Works | Theory | Empirical | Methods | Status |", "| :--- | :--- | :---: | :---: | :---: | :---: | :--- |");
      for (const sr of trackA.lensSaturation) {
        lines.push(`| ${renderSlotDotHtml(sr.profileColor)} ${sr.profileName} | ${sr.lensName} | ${sr.distinctWorkCount} | ${sr.slotBreakdown.blueTheory} | ${sr.slotBreakdown.greenEmpirical} | ${sr.slotBreakdown.violetMethods} | \`${sr.status}\` |`);
      }
    }

    lines.push("", "## 4. Contradiction & Cross-Silo Friction Ledger", "");
    const frictions = (trackA && trackA.contradictions && trackA.contradictions.length) ? trackA.contradictions : graph.frictionCandidates;
    if (!frictions.length) {
      lines.push("*(No direct contradictions or cross-silo tensions detected in this scope.)*");
    } else {
      for (const fr of frictions) {
        const isAi = Boolean(fr.tensionTitle);
        const aA = atomById.get(isAi ? fr.sideAAtomIds[0] : fr.atomIdA);
        const aB = atomById.get(isAi ? fr.sideBAtomIds[0] : fr.atomIdB);
        const sA = aA && srcById.get(aA.sourceId);
        const sB = aB && srcById.get(aB.sourceId);
        lines.push(`### ⚡ ${isAi ? fr.tensionTitle : `${sA?.displayAuthorYear || "A"} vs. ${sB?.displayAuthorYear || "B"} (${fr.kind})`}`);
        if (aA) lines.push(`- ${renderSlotDotHtml(aA.slotHex)} **${sA?.displayAuthorYear || ""}:** "${aA.verbatimQuote}" — ${formatAtomDualLinksMD(aA, sA)}`);
        if (aB) lines.push(`- ${renderSlotDotHtml(aB.slotHex)} **${sB?.displayAuthorYear || ""}:** "${aB.verbatimQuote}" — ${formatAtomDualLinksMD(aB, sB)}`);
        if (isAi && fr.methodologicalExplanation) lines.push(`- ${renderSlotDotHtml("#9956BE")} **Slot 6 Methodological Account:** ${fr.methodologicalExplanation}`);
        if (fr.parity && fr.parity.badge) lines.push(`- **Guard Check:** ${fr.parity.badge}`);
        if (fr.temporal && fr.temporal.badge) lines.push(`- **Temporal Check:** ${fr.temporal.badge}`);
        lines.push("");
      }
    }

    lines.push("## 5. Gap-to-Finding Resolution & Persistent Open Frontier", "");
    if (!graph.gapMatches.length) {
      lines.push("*(No Slot 7 Knowledge Gaps coded in this scope.)*");
    } else {
      for (const gm of graph.gapMatches) {
        const gA = atomById.get(gm.gapAtomId);
        const fA = gm.findingAtomId ? atomById.get(gm.findingAtomId) : null;
        const gS = srcById.get(gm.gapSourceId);
        const fS = gm.findingSourceId ? srcById.get(gm.findingSourceId) : null;
        lines.push(`- ${renderSlotDotHtml("#E56EEE")} **[${gm.status.toUpperCase()}]** ${gS?.displayAuthorYear || ""}: "${gA?.verbatimQuote || ""}" (${formatAtomDualLinksMD(gA, gS)})`);
        if (fA) {
          lines.push(`  - → ${renderSlotDotHtml("#5FB236")} **Matched by ${fS?.displayAuthorYear || ""}** (score=${gm.score}): "${fA.verbatimQuote}" (${formatAtomDualLinksMD(fA, fS)})`);
        }
      }
    }

    lines.push("", "## 6. Swanson A-B-C Structural Hole Bridges (Uncited Invisible Lines)", "");
    if (!graph.swansonBridges.length) {
      lines.push("*(No uncited cross-cluster Swanson A-B-C bridges above threshold.)*");
    } else {
      for (const br of graph.swansonBridges.slice(0, 8)) {
        const aA = atomById.get(br.atomIdA);
        const aC = atomById.get(br.atomIdC);
        const sA = srcById.get(br.sourceA);
        const sC = srcById.get(br.sourceC);
        lines.push(`- ${renderSlotDotHtml("#FFD400")} **${br.constructA} ↔ [${br.pivotB}] ↔ ${br.constructC}** (score=${br.score}${br.jingleWarning ? ", ⚠️ Term Polysemy Check" : ""})`);
        if (aA) lines.push(`  - **${sA?.displayAuthorYear || ""}:** "${aA.verbatimQuote}" (${formatAtomDualLinksMD(aA, sA)})`);
        if (aC) lines.push(`  - **${sC?.displayAuthorYear || ""}:** "${aC.verbatimQuote}" (${formatAtomDualLinksMD(aC, sC)})`);
      }
    }

    lines.push("", "## 7. 🦉 Reviewer #2 Methodological Stress-Test Scorecard", "");
    const rev2 = graph.reviewer2 || runReviewer2DeterministicAudit(safeCorpus, graph);
    for (const m of rev2.metrics || []) {
      const dotHex = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      lines.push(`- ${renderSlotDotHtml(dotHex)} **${m.name} (\`${m.severity}\`, ${m.value}):** ${m.commentary}`);
    }

    if (trackA && trackA.thematicScaffolds && trackA.thematicScaffolds.length) {
      lines.push("", "---", "", formatLiteratureScaffoldMD(trackA, safeCorpus));
    }

    return lines.join("\n") + "\n";
  }

  function csvEscape(val) {
    const s = String(val == null ? "" : val).replace(/\r\n?/g, " ").replace(/\n/g, " ");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function slugifyLens(name) {
    return "lens_" + String(name || "lens").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  }

  function exportCorpusMatrixCSV({ corpus, offlineGraph, trackA = null, activeProfiles = [] } = {}) {
    const safeCorpus = corpus || { sources: [], atoms: [] };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));

    const lensCols = [];
    const seenLens = new Set();
    for (const p of Array.isArray(activeProfiles) ? activeProfiles : []) {
      if (!p || p.enabled === false || p.archived) continue;
      const list = Array.isArray(p.lensEntries) && p.lensEntries.length ? p.lensEntries.map((l) => l.name) : p.lenses || [];
      for (const ln of list) {
        const slug = slugifyLens(ln);
        if (!seenLens.has(slug)) {
          seenLens.add(slug);
          lensCols.push({ profileId: p.id, lensName: ln, slug });
        }
      }
    }

    const headers = [
      "citekey", "authors", "year", "title", "doi", "cluster", "paradigm", "study_design", "sample_n",
      "total_atoms", "findings_slot4", "frameworks_slot5", "methods_slot6", "open_gaps_slot7", "ethics_slot2",
      "betweenness_centrality", "maverick_score", "is_maverick", "contradiction_peers", "gap_resolutions",
      "swanson_bridges", ...lensCols.map((l) => l.slug), "zotero_uri", "obsidian_note",
    ];

    const rows = [headers.map(csvEscape).join(",")];
    const commLabelById = new Map((graph.communities || []).map((c) => [c.clusterId, c.label]));

    for (const s of safeCorpus.sources || []) {
      const sm = (graph.sourceMetrics && graph.sourceMetrics[s.sourceId]) || {};
      const mp = s.methodProfile || {};
      const clashPeers = (graph.frictionCandidates || [])
        .filter((f) => f.sourceA === s.sourceId || f.sourceB === s.sourceId)
        .map((f) => srcById.get(f.sourceA === s.sourceId ? f.sourceB : f.sourceA)?.displayAuthorYear || "")
        .filter(Boolean);
      const gapRes = (graph.gapMatches || [])
        .filter((g) => g.gapSourceId === s.sourceId || g.findingSourceId === s.sourceId)
        .map((g) => `${g.status}:${g.gapSourceId === s.sourceId ? (srcById.get(g.findingSourceId)?.citekey || "open") : (srcById.get(g.gapSourceId)?.citekey || "")}`);
      const bridges = (graph.swansonBridges || [])
        .filter((br) => br.sourceA === s.sourceId || br.sourceC === s.sourceId)
        .map((br) => `${br.pivotB} (${srcById.get(br.sourceA === s.sourceId ? br.sourceC : br.sourceA)?.citekey || ""})`);

      const lensVals = lensCols.map((lc) => {
        const aiCell = (trackA?.evidenceMatrix || []).find(
          (c) => c.sourceId === s.sourceId && c.profileId === lc.profileId && String(c.lensName).toLowerCase() === lc.lensName.toLowerCase()
        );
        if (aiCell) return `${aiCell.stance}: ${aiCell.claim}`;
        const atomsHit = (safeCorpus.atoms || []).filter(
          (a) => a.sourceId === s.sourceId && (a.objectiveLinks || []).some((ol) => String(ol.lensName).toLowerCase() === lc.lensName.toLowerCase())
        );
        return atomsHit.map((a) => `${a.objectiveLinks[0]?.synthesisClaim || a.verbatimQuote.slice(0, 80)} [p. ${a.pageLabel || "?"}]`).join(" ; ");
      });

      const zotUri = s.zotero && s.zotero.parentKey ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}` : "";
      const row = [
        s.citekey || "",
        (s.authors || []).map((a) => `${a.family}${a.given ? `, ${a.given}` : ""}`).join("; "),
        s.year || "",
        s.title || "",
        s.doi || "",
        commLabelById.get(sm.clusterId) || sm.clusterId || "",
        mp.paradigm || "",
        mp.designClass || "",
        mp.sampleN != null ? mp.sampleN : "",
        s.totalAtoms || 0,
        s.slotCounts?.["4"] || 0,
        s.slotCounts?.["5"] || 0,
        s.slotCounts?.["6"] || 0,
        s.slotCounts?.["7"] || 0,
        s.slotCounts?.["2"] || 0,
        sm.betweenness || 0,
        sm.maverickScore || 0,
        sm.isMaverick ? "true" : "false",
        clashPeers.join("; "),
        gapRes.join("; "),
        bridges.join("; "),
        ...lensVals,
        zotUri,
        s.obsidian?.primaryNotePath || "",
      ];
      rows.push(row.map(csvEscape).join(","));
    }

    return "\uFEFF" + rows.join("\r\n") + "\r\n";
  }

  /** Build per-note YAML property map matching exportObsidianBaseYAML() columns. */
  function buildFrontmatterHydrationMap(corpus, offlineGraph) {
    const out = {};
    const sources = (corpus && Array.isArray(corpus.sources)) ? corpus.sources : [];
    const graph = offlineGraph || {};
    const clusterById = new Map();
    for (const c of graph.communities || []) {
      const label = c.label || c.id || "";
      for (const sid of c.memberSourceIds || c.sourceIds || []) clusterById.set(sid, label);
    }
    const maverickSet = new Set(
      (graph.mavericks || []).map((m) => (typeof m === "string" ? m : m && m.sourceId)).filter(Boolean)
    );
    const openGapCount = new Map();
    for (const g of graph.openFrontiers || []) {
      const sid = g && (g.sourceId || g.gapSourceId);
      if (sid) openGapCount.set(sid, (openGapCount.get(sid) || 0) + 1);
    }
    for (const g of graph.gapMatches || []) {
      if (g && g.status === "persistent-open-frontier" && g.gapSourceId) {
        if (!openGapCount.has(g.gapSourceId)) openGapCount.set(g.gapSourceId, 1);
      }
    }
    for (const s of sources) {
      const notePath = s && s.obsidian && s.obsidian.primaryNotePath;
      if (!notePath) continue;
      const sampleN = s.methodProfile && s.methodProfile.sampleN != null && s.methodProfile.sampleN !== "" ? s.methodProfile.sampleN : "";
      out[notePath] = {
        tct_cluster: clusterById.get(s.sourceId) || "",
        tct_design: (s.methodProfile && s.methodProfile.designClass) || "unknown",
        tct_sample_n: sampleN,
        tct_maverick: maverickSet.has(s.sourceId),
        tct_open_gaps: openGapCount.get(s.sourceId) || 0,
        tct_audit: String(s.auditHealth || "healthy"),
      };
    }
    return out;
  }

  function exportObsidianBaseYAML({ scopeFolder = "_Literature_Notes", scopeName = "Corpus" } = {}) {
    const cleanFolder = String(scopeFolder || "").replace(/^\/+|\/+$/g, "").replace(/"/g, '\\"');
    const filterLine = cleanFolder ? `  - file.inFolder("${cleanFolder}")` : '  - file.ext == "md"';
    return [
      `# Living Obsidian Base — Taxonomy Constellation (${scopeName})`,
      "filters:",
      "  and:",
      filterLine,
      "properties:",
      "  tct_cluster:",
      '    displayName: "Cluster"',
      "  tct_design:",
      '    displayName: "Study Design"',
      "  tct_sample_n:",
      '    displayName: "Sample N"',
      "  tct_maverick:",
      '    displayName: "Maverick"',
      "  tct_open_gaps:",
      '    displayName: "Open Gaps"',
      "  tct_audit:",
      '    displayName: "Audit"',
      "views:",
      "  - type: table",
      '    name: "All Corpus Sources"',
      "    order:",
      "      - file.name",
      "      - year",
      "      - tct_cluster",
      "      - tct_design",
      "      - tct_sample_n",
      "      - tct_open_gaps",
      "      - tct_maverick",
      "      - tct_audit",
      "  - type: table",
      '    name: "Open Knowledge Gaps & Mavericks"',
      "    filters:",
      "      or:",
      "        - tct_maverick == true",
      "        - tct_open_gaps > 0",
      "    order:",
      "      - file.name",
      "      - year",
      "      - tct_open_gaps",
      "      - tct_maverick",
      "      - tct_cluster",
      "  - type: table",
      '    name: "Methodological Breakdown"',
      "    order:",
      "      - tct_design",
      "      - tct_sample_n",
      "      - year",
      "      - file.name",
      "      - tct_cluster",
      "",
    ].join("\n");
  }

  // Standalone Self-Contained Interactive .html Advisor Brief (0 External CDNs, Dark/Light/Print)
  function renderStandaloneAdvisorBriefHTML(
    { corpus, offlineGraph, trackA = null, trackB = null, activeProfiles = [], mode = "objective", title = "" } = {}
  ) {
    const safeCorpus = corpus || { sources: [], atoms: [], taxonomy: { slots: DEFAULT_SLOTS } };
    const graph = offlineGraph || analyzeCorpusOffline(safeCorpus);
    const slots = resolveSlotsList(safeCorpus.taxonomy);
    const briefTitle = title || `Taxonomy Constellation Advisor Brief — ${safeCorpus.scopeLabel || "Corpus"}`;
    const layout = computeConstellationLayout(safeCorpus, graph, { width: 860, height: 420 });
    const srcById = new Map((safeCorpus.sources || []).map((s) => [s.sourceId, s]));
    const nodeById = new Map(layout.nodes.map((n) => [n.sourceId, n]));
    const dateStr = new Date().toISOString().slice(0, 10);

    // Inline vector SVG of the Constellation
    const svgEdges = (graph.discoveryEdges || []).slice(0, 40).map((e) => {
      const a = nodeById.get(e.sourceA);
      const bNode = nodeById.get(e.sourceB);
      if (!a || !bNode) return "";
      const g = EDGE_VISUAL_GRAMMAR[e.kind] || EDGE_VISUAL_GRAMMAR.converges;
      const dash = g.dash && g.dash.length ? ` stroke-dasharray="${g.dash.join(" ")}"` : "";
      const mx = (a.x + bNode.x) / 2;
      const my = (a.y + bNode.y) / 2 - (e.isInvisible ? 18 : 6);
      return `<path d="M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${bNode.x} ${bNode.y}" fill="none" stroke="${g.color}" stroke-width="${g.width}" opacity="${g.alpha}"${dash}/>`;
    });

    const svgNodes = layout.nodes.map((n) => {
      const s = srcById.get(n.sourceId);
      const tot = Math.max(1, s?.totalAtoms || 1);
      const arcs = [];
      let ang = -Math.PI / 2;
      const rRing = n.rIn + 5;
      for (const sl of slots) {
        const cnt = (s && s.slotCounts && s.slotCounts[sl.num]) || 0;
        if (!cnt) continue;
        const sweep = (cnt / tot) * Math.PI * 2;
        const x1 = n.x + Math.cos(ang) * rRing;
        const y1 = n.y + Math.sin(ang) * rRing;
        const x2 = n.x + Math.cos(ang + sweep - 0.04) * rRing;
        const y2 = n.y + Math.sin(ang + sweep - 0.04) * rRing;
        const large = sweep > Math.PI ? 1 : 0;
        arcs.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rRing} ${rRing} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${sl.hex}" stroke-width="5"/>`);
        ang += sweep;
      }
      const mavRing = n.isMaverick ? `<circle cx="${n.x}" cy="${n.y}" r="${n.rIn + 11}" fill="none" stroke="#A855F7" stroke-width="1.5" stroke-dasharray="3 3"/>` : "";
      return `<g>${mavRing}<circle cx="${n.x}" cy="${n.y}" r="${n.rIn}" fill="#182032" stroke="#475569" stroke-width="1.5"/>${arcs.join("")}<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#F8FAFC">${s?.totalAtoms || 0}</text><text x="${n.x}" y="${n.y + n.rIn + 22}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor">${escapeXml(n.label)}</text></g>`;
    });

    const inlineSvg = `<svg viewBox="0 0 ${layout.width} ${layout.height}" class="tct-svg-map" role="img" aria-label="Constellation Graph">${svgEdges.join("")}${svgNodes.join("")}</svg>`;

    const embeddedData = JSON.stringify({
      mode,
      slots,
      communities: graph.communities,
      sources: safeCorpus.sources.map((s) => ({
        sourceId: s.sourceId,
        label: s.displayAuthorYear,
        title: s.title,
        year: s.year,
        doi: s.doi,
        citekey: s.citekey,
        clusterId: graph.nodeToCluster[s.sourceId] || "cluster_1",
        design: s.methodProfile?.designClass || "unknown",
        sampleN: s.methodProfile?.sampleN || null,
        isMaverick: Boolean(graph.sourceMetrics[s.sourceId]?.isMaverick),
        zoteroUri: s.zotero?.parentKey ? `zotero://select/${s.zotero.libPath || "library"}/items/${s.zotero.parentKey}` : "",
        doiUrl: s.doi ? `https://doi.org/${s.doi}` : "",
      })),
      atoms: safeCorpus.atoms.map((a) => ({
        atomId: a.atomId,
        sourceId: a.sourceId,
        slotNum: a.slotNum,
        slotHex: a.slotHex,
        slotName: a.slotName,
        quote: a.verbatimQuote,
        page: a.pageLabel,
        zoteroPdfUri: a.backlinks?.zoteroPdfUri || "",
      })),
      edges: graph.discoveryEdges || [],
      reviewer2: graph.reviewer2 || null,
      saturation: (trackA && trackA.lensSaturation) || computeLensSaturationScorecard(safeCorpus, activeProfiles, []),
    }).replace(/<\/script>/gi, "<\\/script>");

    return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(briefTitle)}</title>
<style>
:root, [data-theme="dark"] { color-scheme:dark; --bg:#05070a; --surface:#0c1018; --card:#111724; --border:#243047; --fg:#d6dce6; --muted:#8c98ad; --accent:#2ea8e5; }
[data-theme="light"] { color-scheme:light; --bg:#f7f6f1; --surface:#ffffff; --card:#ffffff; --border:#cbd5e1; --fg:#0f172a; --muted:#475569; --accent:#2563eb; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--fg); font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; font-size:14px; line-height:1.55; }
.wrap { max-width:1180px; margin:0 auto; padding:22px 18px 48px; display:flex; flex-direction:column; gap:16px; }
.card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:16px 18px; }
.head { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; }
h1 { margin:0; font-size:20px; } h2 { margin:0 0 10px; font-size:15px; }
.muted { color:var(--muted); font-size:12.5px; }
.controls { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
button, select, input { font-family:inherit; font-size:12.5px; color:var(--fg); background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 11px; }
button { cursor:pointer; font-weight:600; }
button.is-on { border-color:var(--accent); background:rgba(46,168,229,0.18); }
.tct-svg-map { width:100%; height:auto; display:block; background:var(--surface); border:1px solid var(--border); border-radius:10px; color:var(--fg); }
.grid2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(310px, 1fr)); gap:12px; }
.item { background:var(--surface); border:1px solid var(--border); border-radius:9px; padding:12px; display:flex; flex-direction:column; gap:6px; }
.quote { border-left:3px solid var(--accent); padding:6px 10px; background:rgba(128,128,128,0.06); border-radius:6px; font-size:13px; }
a { color:var(--accent); border-bottom:1px solid rgba(46,168,229,0.4); }
.pill { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; border:1px solid var(--border); font-size:11.5px; }
.tct-dot-white { -webkit-text-stroke:0.6px #64748B; }
@media print { :root, [data-theme="dark"] { --bg:#ffffff; --surface:#ffffff; --card:#ffffff; --border:#cbd5e1; --fg:#0f172a; --muted:#475569; } .no-print { display:none; } }
</style>
</head>
<body>
<div class="wrap">
  <header class="card head">
    <div>
      <h1>${escapeHtml(briefTitle)}</h1>
      <div class="muted">${safeCorpus.sources.length} Sources · ${safeCorpus.atoms.length} Verbatim Atoms · ${graph.communities.length} Communities · Generated ${dateStr} · 100% Offline Standalone Brief</div>
    </div>
    <div class="controls no-print">
      <button id="btn-theme" type="button">Light / Dark</button>
      <button id="btn-print" type="button">Print / Save PDF</button>
    </div>
  </header>

  <section class="card">
    <h2>Constellation Topology</h2>
    ${inlineSvg}
  </section>

  <section class="card no-print">
    <div class="controls">
      <button id="trk-all" class="is-on" type="button">All Tracks</button>
      <button id="trk-obj" type="button">Objective-Guided</button>
      <button id="trk-epo" type="button">Epoche Blind-Spot</button>
      <select id="sel-cluster"><option value="">All Clusters</option></select>
      <input id="inp-search" type="search" placeholder="Filter quotes, authors, constructs..." />
    </div>
    <div id="slot-pills" class="controls" style="margin-top:10px;"></div>
  </section>

  <section class="card">
    <h2>Key Cross-Corpus Discoveries &amp; Provenance</h2>
    <div id="edges-grid" class="grid2"></div>
  </section>

  <section class="card">
    <h2>Verified Source Evidence Cards</h2>
    <div id="sources-grid" class="grid2"></div>
  </section>

  <section class="card">
    <h2>Reviewer #2 Methodological Health Scorecard</h2>
    <div id="rev2-grid" class="grid2"></div>
  </section>
</div>
<script>
(function(){
  const DATA = ${embeddedData};
  let track = "all", cluster = "", slotFilter = "", q = "";
  const byId = new Map(DATA.sources.map(s => [s.sourceId, s]));
  const atomById = new Map(DATA.atoms.map(a => [a.atomId, a]));

  const sel = document.getElementById("sel-cluster");
  DATA.communities.forEach(c => { const o = document.createElement("option"); o.value = c.clusterId; o.textContent = c.label; sel.appendChild(o); });

  const pills = document.getElementById("slot-pills");
  const mkSlotBtn = (num, label, hex) => {
    const b = document.createElement("button");
    b.type = "button";
    if (hex) { const sp = document.createElement("span"); sp.style.color = hex; sp.textContent = "● "; if (hex === "#FFFFFF") sp.className = "tct-dot-white"; b.appendChild(sp); }
    b.appendChild(document.createTextNode(label));
    b.onclick = () => { slotFilter = slotFilter === num ? "" : num; render(); };
    b.dataset.slot = num;
    pills.appendChild(b);
  };
  mkSlotBtn("", "All Slots", "");
  DATA.slots.forEach(sl => mkSlotBtn(sl.num, sl.name, sl.hex));

  document.getElementById("btn-theme").onclick = () => {
    const el = document.documentElement;
    el.setAttribute("data-theme", el.getAttribute("data-theme") === "dark" ? "light" : "dark");
  };
  document.getElementById("btn-print").onclick = () => window.print();
  ["all","obj","epo"].forEach(k => {
    const id = "trk-" + k;
    document.getElementById(id).onclick = () => {
      track = k === "obj" ? "objective" : k === "epo" ? "epoche" : "all";
      ["trk-all","trk-obj","trk-epo"].forEach(x => document.getElementById(x).classList.toggle("is-on", x === id));
      render();
    };
  });
  sel.onchange = () => { cluster = sel.value; render(); };
  document.getElementById("inp-search").oninput = (ev) => { q = ev.target.value.trim().toLowerCase(); render(); };

  function render() {
    Array.from(pills.children).forEach(b => b.classList.toggle("is-on", b.dataset.slot === slotFilter));
    const eg = document.getElementById("edges-grid");
    eg.textContent = "";
    DATA.edges.filter(e => {
      if (track !== "all" && Array.isArray(e.tracks) && !e.tracks.includes(track)) return false;
      if (cluster) {
        const sA = byId.get(e.sourceA), sB = byId.get(e.sourceB);
        if ((!sA || sA.clusterId !== cluster) && (!sB || sB.clusterId !== cluster)) return false;
      }
      if (q && !(e.title + " " + e.summary).toLowerCase().includes(q)) return false;
      return e.kind !== "direct-citation";
    }).slice(0, 12).forEach(e => {
      const box = document.createElement("div"); box.className = "item";
      const h = document.createElement("strong"); h.textContent = e.title; box.appendChild(h);
      const p = document.createElement("div"); p.className = "muted"; p.textContent = e.summary; box.appendChild(p);
      [e.atomIdA, e.atomIdB].forEach(aid => {
        const a = atomById.get(aid); if (!a) return;
        const s = byId.get(a.sourceId);
        const qb = document.createElement("div"); qb.className = "quote"; qb.style.borderLeftColor = a.slotHex;
        const dot = document.createElement("span"); dot.style.color = a.slotHex; dot.textContent = "● ";
        qb.appendChild(dot);
        qb.appendChild(document.createTextNode((s ? s.label : "") + ' (p. ' + (a.page || "?") + '): "' + a.quote + '"'));
        box.appendChild(qb);
      });
      eg.appendChild(box);
    });

    const sg = document.getElementById("sources-grid");
    sg.textContent = "";
    DATA.sources.filter(s => {
      if (cluster && s.clusterId !== cluster) return false;
      const myAtoms = DATA.atoms.filter(a => a.sourceId === s.sourceId && (!slotFilter || a.slotNum === slotFilter));
      if (slotFilter && !myAtoms.length) return false;
      if (q && !(s.label + " " + s.title + " " + myAtoms.map(a => a.quote).join(" ")).toLowerCase().includes(q)) return false;
      return true;
    }).forEach(s => {
      const box = document.createElement("div"); box.className = "item";
      const head = document.createElement("div");
      const st = document.createElement("strong"); st.textContent = s.label + " — " + s.title; head.appendChild(st);
      box.appendChild(head);
      const meta = document.createElement("div"); meta.className = "muted";
      meta.textContent = s.design + (s.sampleN ? " (N=" + s.sampleN + ")" : "") + (s.isMaverick ? " · MAVERICK OUTLIER" : "");
      box.appendChild(meta);
      const links = document.createElement("div"); links.className = "controls";
      if (s.doiUrl) { const a = document.createElement("a"); a.href = s.doiUrl; a.target = "_blank"; a.textContent = "DOI"; links.appendChild(a); }
      if (s.zoteroUri) { const a = document.createElement("a"); a.href = s.zoteroUri; a.textContent = "Open in Zotero"; links.appendChild(a); }
      if (links.childNodes.length) box.appendChild(links);
      const det = document.createElement("details");
      const sum = document.createElement("summary");
      const myAtoms = DATA.atoms.filter(a => a.sourceId === s.sourceId && (!slotFilter || a.slotNum === slotFilter));
      sum.textContent = myAtoms.length + " verbatim coded passage(s)";
      det.appendChild(sum);
      myAtoms.forEach(a => {
        const qb = document.createElement("div"); qb.className = "quote"; qb.style.borderLeftColor = a.slotHex; qb.style.marginTop = "6px";
        const dot = document.createElement("span"); dot.style.color = a.slotHex; dot.textContent = "● ";
        qb.appendChild(dot);
        qb.appendChild(document.createTextNode("[" + a.slotName + ", p. " + (a.page || "?") + '] "' + a.quote + '" '));
        if (a.zoteroPdfUri) { const lk = document.createElement("a"); lk.href = a.zoteroPdfUri; lk.textContent = "[PDF]"; qb.appendChild(lk); }
        det.appendChild(qb);
      });
      box.appendChild(det);
      sg.appendChild(box);
    });

    const rg = document.getElementById("rev2-grid");
    rg.textContent = "";
    ((DATA.reviewer2 && DATA.reviewer2.metrics) || []).forEach(m => {
      const box = document.createElement("div"); box.className = "item";
      const h = document.createElement("strong");
      const dot = document.createElement("span");
      dot.style.color = m.severity === "fatal" ? "#FF6666" : m.severity === "vulnerable" ? "#F59E0B" : "#5FB236";
      dot.textContent = "● ";
      h.appendChild(dot);
      h.appendChild(document.createTextNode(m.name + " [" + m.severity.toUpperCase() + ": " + m.value + "]"));
      box.appendChild(h);
      const p = document.createElement("div"); p.className = "muted"; p.textContent = m.commentary; box.appendChild(p);
      rg.appendChild(box);
    });
  }
  render();
})();
</script>
</body>
</html>`;
  }

  const SWANSON_MILESTONE_APHORISMS = [
    "First Swanson A-B-C bridge discovered: two non-citing literatures just connected across an unshared concept.",
    "Swanson A-B-C bridge mapped: Don Swanson linked dietary fish oil and Raynaud syndrome this way in 1986.",
    "Undiscovered public knowledge surfaced: Literature A and Literature C share a bridge neither cited.",
  ];

  const BUILTIN_DISCIPLINE_PACKS = [
    {
      id: "experimental-cognitive-psychology",
      icon: "🧠",
      name: "Experimental & Cognitive Psychology",
      discipline: "Psychology & Behavioral Sciences",
      summary: "9-slot experimental coding palette + 2 pre-primed objectives for cognitive mechanisms, internal validity, power, and replication boundaries.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Core Hypothesis", label: "Primary directional predictions, preregistered aims, and central claims" },
        { num: "2", hex: "#F19837", name: "Confounds & Moderators", label: "Boundary conditions, demand characteristics, and alternative explanations" },
        { num: "3", hex: "#FF6666", name: "Nulls & Replication Risk", label: "Failed replications, underpowered cells, and reversal warnings" },
        { num: "4", hex: "#5FB236", name: "Empirical Effects", label: "Observed effect sizes, confidence intervals, manipulation checks, and outcomes" },
        { num: "5", hex: "#2EA8E5", name: "Cognitive Mechanism", label: "Latent constructs, process models, mediators, and theoretical architecture" },
        { num: "6", hex: "#9956BE", name: "Design & Stimuli", label: "Sample size, randomization, task paradigm, stimuli, and exclusion rules" },
        { num: "7", hex: "#E56EEE", name: "Ecological & Open Gaps", label: "Unresolved mechanism questions, cross-cultural transfer, and longitudinal gaps" },
        { num: "8", hex: "#7E8386", name: "Prior Paradigm Context", label: "Classic benchmark tasks, meta-analytic baselines, and historical lineage" },
        { num: "9", hex: "#FFFFFF", name: "Operational Definition", label: "Exact measurement scale, response-time cutoffs, and scoring formulas" },
      ],
      profiles: [
        {
          id: "preset_psych_mechanism",
          name: "Cognitive Mechanism & Internal Validity",
          enabled: true,
          color: "#2EA8E5",
          objective: "Evaluate how experimental manipulations isolate the target cognitive process from task artifacts and competing explanations.",
          contextBrief: "Prioritizes clear causal chain evidence: whether manipulation checks confirm construct activation, whether process-tracing or mediation distinguishes competing cognitive models, and whether stimulus controls rule out perceptual or response-bias confounds.",
          lensEntries: [
            { name: "Construct & Manipulation Fidelity", description: "How cleanly the experimental task operationalizes the target cognitive construct" },
            { name: "Process & Mediator Evidence", description: "Behavioral, computational, or physiological evidence isolating the underlying mechanism" },
            { name: "Competing Explanations", description: "Rival accounts such as speed-accuracy trade-offs, demand effects, or stimulus familiarity" },
          ],
        },
        {
          id: "preset_psych_replication",
          name: "Statistical Power & Generalizability",
          enabled: true,
          color: "#5FB236",
          objective: "Assess effect stability, sample adequacy, and boundary conditions across populations and ecological settings.",
          contextBrief: "Examines statistical precision (sample power, effect-size intervals, multiple-comparison discipline) alongside external validity constraints across participant demographics, task modalities, and naturalistic decision environments.",
          lensEntries: [
            { name: "Power & Effect Precision", description: "Sample adequacy, effect magnitude, variance, and sensitivity analyses" },
            { name: "Boundary Moderators", description: "Task parameters or individual differences where the effect attenuates or reverses" },
            { name: "Ecological Transfer", description: "Extent to which laboratory task performance generalizes to real-world settings" },
          ],
        },
      ],
    },
    {
      id: "qualitative-phenomenology-rta",
      icon: "🪶",
      name: "Qualitative Phenomenology & Reflexive Thematic Analysis",
      discipline: "Qualitative Inquiry & Interpretive Social Science",
      summary: "Interpretive 9-slot palette + 2 pre-primed objectives for lived-experience meaning-making, positionality, thick description, and negative cases.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Salient Lived Anchor", label: "Core experiential turning points and central interpretive insights" },
        { num: "2", hex: "#F19837", name: "Tensions & Reflexivity", label: "Ambivalence, researcher positionality, contradiction, and interpretive doubt" },
        { num: "3", hex: "#FF6666", name: "Rupture & Divergent Case", label: "Disconfirming accounts, negative cases, and structural breakdowns" },
        { num: "4", hex: "#5FB236", name: "Emergent Themes", label: "Developed thematic patterns, situated meanings, and cross-participant resonances" },
        { num: "5", hex: "#2EA8E5", name: "Sensitizing Concepts", label: "Phenomenological, hermeneutic, or sociocultural theoretical lenses" },
        { num: "6", hex: "#9956BE", name: "Elicitation & Analytic Craft", label: "Interview/ethnographic design, purposive sampling, coding, and bracketing" },
        { num: "7", hex: "#E56EEE", name: "Silences & Unasked Openings", label: "Unvoiced populations, temporal blind spots, and directions for deeper inquiry" },
        { num: "8", hex: "#7E8386", name: "Lifeworld & Archive Context", label: "Institutional setting, historical milieu, and situated background" },
        { num: "9", hex: "#FFFFFF", name: "Verbatim Voice Standout", label: "Vivid participant idioms, metaphors, and direct experiential expressions" },
      ],
      profiles: [
        {
          id: "preset_qual_lifeworld",
          name: "Lived Experience & Situated Meaning-Making",
          enabled: true,
          color: "#E56EEE",
          objective: "Explore how participants construct, negotiate, and narrate meaning within their concrete social and material lifeworlds.",
          contextBrief: "Focuses on rich experiential texture rather than variable reduction: how embodied routines, institutional encounters, and intersubjective norms shape participants' lived sense-making, identity work, and moments of aporia or transition.",
          lensEntries: [
            { name: "Embodied Lifeworld Texture", description: "Concrete sensory, temporal, and relational dimensions of participants' accounts" },
            { name: "Identity & Meaning Negotiation", description: "How participants interpret tensions between personal agency and social expectations" },
            { name: "Divergent & Negative Voices", description: "Accounts that complicate or resist the dominant thematic narrative" },
          ],
        },
        {
          id: "preset_qual_trustworthiness",
          name: "Methodological Integrity & Reflexive Depth",
          enabled: true,
          color: "#F19837",
          objective: "Examine analytic transparency, researcher reflexivity, and contextual transferability across qualitative interpretations.",
          contextBrief: "Evaluates qualitative rigor on constructivist terms: reflexive accounting of researcher positionality, clarity of theme development beyond topic summaries, and thick contextual grounding supporting reader transferability.",
          lensEntries: [
            { name: "Reflexivity & Bracketing", description: "Explicit reflection on how researcher standpoint and elicitation shaped data co-construction" },
            { name: "Analytic Depth vs. Topic Summary", description: "Whether themes capture shared latent meaning rather than surface interview questions" },
            { name: "Thick Contextual Grounding", description: "Sufficiency of setting and participant context to judge transferability" },
          ],
        },
      ],
    },
    {
      id: "legal-governance-policy",
      icon: "⚖️",
      name: "Legal, Governance & Policy Analysis",
      discipline: "Law, Regulation & Public Policy",
      summary: "Doctrinal & regulatory 9-slot palette + 2 pre-primed objectives for statutory rules, jurisdictional splits, enforcement, and distributional equity.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Holding & Mandate", label: "Controlling legal holding, statutory command, or primary policy directive" },
        { num: "2", hex: "#F19837", name: "Doctrinal Friction", label: "Circuit splits, constitutional tensions, ambiguity, and competing canons" },
        { num: "3", hex: "#FF6666", name: "Prohibitions & Remedies", label: "Mandatory exclusions, sanctions, injunctive relief, and liability thresholds" },
        { num: "4", hex: "#5FB236", name: "Compliance & Policy Effects", label: "Empirical regulatory outcomes, institutional behavior, and enforcement yield" },
        { num: "5", hex: "#2EA8E5", name: "Doctrinal Test & Standard", label: "Multi-prong legal tests, standards of review, and statutory definitions" },
        { num: "6", hex: "#9956BE", name: "Jurisdiction & Posture", label: "Forum, standing, procedural posture, agency mandate, and evidentiary record" },
        { num: "7", hex: "#E56EEE", name: "Regulatory Gaps & Reform", label: "Statutory loopholes, emerging technology gaps, and de lege ferenda proposals" },
        { num: "8", hex: "#7E8386", name: "Precedent & Legislative History", label: "Foundational cases, treaty lineage, committee reports, and prior rulemaking" },
        { num: "9", hex: "#FFFFFF", name: "Operative Clause", label: "Exact statutory text, treaty article, or contractual provision" },
      ],
      profiles: [
        {
          id: "preset_law_doctrine",
          name: "Doctrinal Architecture & Institutional Authority",
          enabled: true,
          color: "#FFD400",
          objective: "Analyze the controlling legal standard, allocation of institutional competence, and remedial scope across authorities.",
          contextBrief: "Maps how courts, legislatures, and administrative agencies allocate interpretive authority, define multi-factor doctrinal tests, resolve jurisdictional overlaps, and structure enforceable remedies.",
          lensEntries: [
            { name: "Controlling Standard & Elements", description: "Exact legal test, burden allocation, and threshold definitions" },
            { name: "Institutional Competence", description: "Allocation of authority among courts, agencies, states, and private actors" },
            { name: "Enforcement & Remedies", description: "Sanctions, safe harbors, private rights of action, and compliance mechanisms" },
          ],
        },
        {
          id: "preset_law_equity",
          name: "Regulatory Implementation & Distributional Impact",
          enabled: true,
          color: "#FF6666",
          objective: "Examine administrative feasibility, compliance evasion risks, and distributional consequences across affected stakeholders.",
          contextBrief: "Bridges black-letter rules with real-world governance: administrative capacity bottlenecks, strategic regulatory arbitrage, and asymmetric compliance burdens on smaller or marginalized constituencies.",
          lensEntries: [
            { name: "Administrative Feasibility", description: "Agency monitoring capacity, evidentiary burdens, and implementation costs" },
            { name: "Arbitrage & Loophole Risk", description: "Where statutory drafting leaves room for formal compliance that defeats substantive intent" },
            { name: "Distributional & Civic Equity", description: "Differential effects across stakeholders, market entrants, and vulnerable groups" },
          ],
        },
      ],
    },
    {
      id: "cs-ai-hci",
      icon: "💻",
      name: "Computer Science, AI & Human-Computer Interaction (HCI)",
      discipline: "Computing, Machine Learning & Interactive Systems",
      summary: "Systems & HCI 9-slot palette + 2 pre-primed objectives for architectural novelty, ablation rigor, compute trade-offs, and human-AI calibration.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Core Contribution", label: "Primary algorithmic, architectural, or interaction design breakthrough" },
        { num: "2", hex: "#F19837", name: "Failure Modes & Risks", label: "Hallucinations, adversarial fragility, overreliance, and socio-technical trade-offs" },
        { num: "3", hex: "#FF6666", name: "Hard Bounds & Safety", label: "Complexity lower bounds, threat models, privacy invariants, and critical constraints" },
        { num: "4", hex: "#5FB236", name: "Benchmarks & User Outcomes", label: "Quantitative metrics, ablation deltas, latency/throughput, and user study findings" },
        { num: "5", hex: "#2EA8E5", name: "Architecture & Formalism", label: "Model components, objective functions, data structures, and interaction abstractions" },
        { num: "6", hex: "#9956BE", name: "Evaluation & Baselines", label: "Datasets, baseline configurations, hyperparameters, and user-study protocols" },
        { num: "7", hex: "#E56EEE", name: "Scaling & Open Bottlenecks", label: "Out-of-distribution limits, deployment bottlenecks, and open research problems" },
        { num: "8", hex: "#7E8386", name: "Prior Systems & Baselines", label: "Comparative systems, prior SOTA benchmarks, and design lineage" },
        { num: "9", hex: "#FFFFFF", name: "Reproducibility Spec", label: "Exact loss terms, hardware budget, prompt/interface specs, and open-source artifacts" },
      ],
      profiles: [
        {
          id: "preset_cs_architecture",
          name: "Algorithmic Novelty & Ablation Rigor",
          enabled: true,
          color: "#2EA8E5",
          objective: "Separate genuine architectural or algorithmic gains from compute scaling, data leakage, or weak baseline tuning.",
          contextBrief: "Scrutinizes technical attribution: which specific component drives the ablation delta, whether baselines received matched tuning and compute budgets, and how memory, latency, and tail-case behavior scale under realistic workloads.",
          lensEntries: [
            { name: "Component Attribution (Ablations)", description: "Evidence isolating which module or design choice produces the observed gain" },
            { name: "Baseline Parity & Leakage Guards", description: "Fairness of baseline tuning, dataset contamination checks, and variance reporting" },
            { name: "Systems Efficiency & Scaling", description: "Compute, memory, latency, and cost trade-offs as input size or traffic grows" },
          ],
        },
        {
          id: "preset_cs_hci",
          name: "Human-Centered Interaction, Agency & Robustness",
          enabled: true,
          color: "#9956BE",
          objective: "Evaluate how interactive systems shape user mental models, error recovery, calibrated trust, and real-world workflow fit.",
          contextBrief: "Examines human-in-the-loop dynamics: how interface affordances communicate uncertainty, preserve user agency and inspectability, mitigate automation bias, and hold up outside short laboratory sessions.",
          lensEntries: [
            { name: "Mental Models & Inspectability", description: "How clearly users can inspect provenance, system state, and failure boundaries" },
            { name: "Calibrated Reliance & Recovery", description: "Support for detecting system errors and recovering gracefully without workflow lock-in" },
            { name: "Longitudinal Workflow Ecological Fit", description: "Evidence beyond novelty effects in realistic domain tasks" },
          ],
        },
      ],
    },
    {
      id: "biomedical-clinical-evidence",
      icon: "🩺",
      name: "Biomedical & Clinical Evidence Synthesis",
      discipline: "Medicine, Public Health & Translational Science",
      summary: "PICO & GRADE-aligned 9-slot palette + 2 pre-primed objectives for primary clinical endpoints, mechanistic biomarkers, risk of bias, and safety.",
      slots: [
        { num: "1", hex: "#FFD400", name: "Clinical Takeaway", label: "Practice-changing conclusion, guideline implication, or primary trial verdict" },
        { num: "2", hex: "#F19837", name: "Adverse Events & Bias", label: "Toxicity signals, attrition, unblinding, confounding, and risk-of-bias flags" },
        { num: "3", hex: "#FF6666", name: "Contraindications & Safety", label: "Severe adverse events, stopping rules, black-box warnings, and exclusion hazards" },
        { num: "4", hex: "#5FB236", name: "Clinical Endpoints", label: "Primary/secondary efficacy outcomes, hazard/odds ratios, CIs, and NNT/NNH" },
        { num: "5", hex: "#2EA8E5", name: "Mechanism & Biomarkers", label: "Pathophysiology, molecular target engagement, pharmacokinetics, and surrogates" },
        { num: "6", hex: "#9956BE", name: "PICO & Trial Design", label: "Cohort inclusion criteria, randomization, dosing regimen, comparator, and follow-up" },
        { num: "7", hex: "#E56EEE", name: "Translational & Follow-Up Gaps", label: "Long-term durability unknowns, underrepresented cohorts, and next-phase trial needs" },
        { num: "8", hex: "#7E8386", name: "Prior Trials & Standard of Care", label: "Historical standard-of-care benchmarks, prior phase results, and systematic reviews" },
        { num: "9", hex: "#FFFFFF", name: "Protocol & Dosing Threshold", label: "Exact assay cutoff, dosing schedule, staging criteria, or diagnostic threshold" },
      ],
      profiles: [
        {
          id: "preset_biomed_pico",
          name: "PICO Efficacy & Clinical Magnitude",
          enabled: true,
          color: "#5FB236",
          objective: "Evaluate clinical versus statistical significance across PICO elements, comparator fidelity, and prespecified subgroups.",
          contextBrief: "Distinguishes surrogate shifts from patient-centered clinical benefit: whether comparator arms reflect current standard of care, whether absolute risk reductions and confidence intervals cross minimal clinically important differences, and whether subgroup claims are prespecified.",
          lensEntries: [
            { name: "Cohort & Comparator Fidelity", description: "Representativeness of enrolled patients and appropriateness of the control arm" },
            { name: "Clinical Effect Magnitude", description: "Absolute risk difference, confidence interval precision, and patient-relevant endpoints" },
            { name: "Subgroup & Biomarker Stratification", description: "Credibility of responder heterogeneity and target-engagement biomarkers" },
          ],
        },
        {
          id: "preset_biomed_safety",
          name: "Risk of Bias, Safety & Translational Readiness",
          enabled: true,
          color: "#F19837",
          objective: "Assess internal risk of bias (randomization, attrition, selective reporting), adverse-event profile, and real-world care feasibility.",
          contextBrief: "Applies structured critical appraisal: completeness of follow-up, intention-to-treat vs. per-protocol divergence, grade 3+ or delayed adverse events, and practical monitoring requirements in routine clinical settings.",
          lensEntries: [
            { name: "Internal Risk of Bias", description: "Allocation concealment, blinding integrity, missing-data handling, and outcome switching" },
            { name: "Safety & Tolerability Profile", description: "Adverse-event incidence, treatment discontinuation, and dose-limiting toxicities" },
            { name: "Clinical Implementation Feasibility", description: "Diagnostic prerequisites, monitoring burden, and generalizability to routine care" },
          ],
        },
      ],
    },
  ];

  function getBuiltinDisciplinePacks() {
    return BUILTIN_DISCIPLINE_PACKS.map((p) => {
      const slots = p.slots.map((s) => ({
        num: String(s.num),
        id: `slot-${s.num}`,
        enabled: true,
        hex: validHex(s.hex, "#FFD400"),
        name: s.name,
        label: s.label,
      }));
      const profiles = p.profiles.map((pr) => ({
        id: pr.id,
        name: pr.name,
        enabled: true,
        archived: false,
        color: validHex(pr.color, "#FFD400"),
        objective: pr.objective,
        contextBrief: pr.contextBrief,
        lensEntries: pr.lensEntries.map((l) => ({ name: l.name, description: l.description })),
        lenses: pr.lensEntries.map((l) => l.name),
        sources: [],
      }));
      return {
        id: p.id,
        icon: p.icon,
        name: p.name,
        title: p.name,
        discipline: p.discipline,
        summary: p.summary,
        slots,
        taxonomy: {
          source: "preset",
          slots,
        },
        profiles,
        objectives: profiles,
      };
    });
  }

  function getDisciplinePackById(packId) {
    const id = String(packId || "").trim().toLowerCase();
    return getBuiltinDisciplinePacks().find((p) => p.id === id) || null;
  }

  function renderConstellationBentoBannerSVG({ theme = "dark" } = {}) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const cell = isLight ? "#ffffff" : "#111827";
    const cell2 = isLight ? "#f1f5f9" : "#162033";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const acc = "#8b5cf6";
    const dots = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#A28AE5", "#E56EEE", "#7E8386", "#E2E8F0"];
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 56" width="144" height="56" role="img" aria-label="Taxonomy Constellation graphic">`,
      `<rect x="0.5" y="0.5" width="143" height="55" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="6" y="6" width="66" height="44" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.6"/>`,
      `<circle cx="24" cy="24" r="10" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="2.5 2" opacity="0.55"/>`,
      `<circle cx="54" cy="34" r="10" fill="none" stroke="#34d399" stroke-width="1" stroke-dasharray="2.5 2" opacity="0.55"/>`,
      `<path d="M 24 24 Q 40 10 54 34" fill="none" stroke="#FFD400" stroke-width="1.6" stroke-dasharray="3 2"/>`,
      `<path d="M 24 24 Q 36 42 54 34" fill="none" stroke="#E56EEE" stroke-width="1.2" opacity="0.8"/>`,
      `<circle cx="24" cy="24" r="4.5" fill="${cell2}" stroke="#38bdf8" stroke-width="2"/>`,
      `<circle cx="54" cy="34" r="4.5" fill="${cell2}" stroke="#34d399" stroke-width="2"/>`,
      `<circle cx="38" cy="14" r="2.8" fill="#FFD400"/>`,
      `<circle cx="20" cy="40" r="3.2" fill="${cell2}" stroke="#a855f7" stroke-width="1.6"/>`,
      `<rect x="78" y="6" width="60" height="20" rx="5" fill="${cell2}" stroke="${stroke}"/>`,
      `<rect x="84" y="11" width="22" height="4" rx="2" fill="${acc}"/><rect x="110" y="11" width="22" height="4" rx="2" fill="#38bdf8" opacity="0.7"/>`,
      `<rect x="84" y="18" width="38" height="3.5" rx="1.75" fill="${muted}" opacity="0.6"/>`,
      `<rect x="78" y="30" width="60" height="20" rx="5" fill="${cell}" stroke="${stroke}"/>`,
    ];
    dots.forEach((c, i) => {
      parts.push(`<circle cx="${85 + i * 5.8}" cy="40" r="2.2" fill="${c}"/>`);
    });
    parts.push(`</svg>`);
    return parts.join("");
  }

  // ── ZotFlow Monolithic Multi-Note Detection & Individual .md Extraction ───

  function sanitizeNoteFileSegment(str, maxLen = 58) {
    const cleaned = String(str || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/[“”"'‘’`]/g, "")
      .replace(/[\\/:*?"<>|#^\[\]]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\.+|\.+$/g, "")
      .trim();
    const out = cleaned.slice(0, maxLen).trim().replace(/[.,;:\-–—(\[]+$/, "").trim();
    return out || "Note";
  }

  function decodeHtmlEntitiesFull(str) {
    return unescapeHtml(String(str || ""))
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const cp = parseInt(hex, 16);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const cp = parseInt(dec, 10);
        return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
      })
      .replace(/\u00A0/g, " ");
  }

  function buildZoteroPdfUriFromParts({ pdfAttachmentKey = "", pageLabel = "", annotationKey = "", libPath = "library" } = {}) {
    const att = String(pdfAttachmentKey || "").trim().toUpperCase();
    if (!att) return "";
    const params = [];
    const pg = String(pageLabel || "").trim();
    if (pg) params.push(`page=${encodeURIComponent(pg)}`);
    const ann = String(annotationKey || "").trim().toUpperCase();
    if (ann) params.push(`annotation=${encodeURIComponent(ann)}`);
    return `zotero://open-pdf/${libPath || "library"}/items/${encodeURIComponent(att)}${params.length ? `?${params.join("&")}` : ""}`;
  }

  function scrubZotFlowHtmlToCleanMarkdown(rawBody, { pdfAttachmentKey = "", zoteroParentKey = "", libPath = "library", preferZotFlow = false } = {}) {
    let text = String(rawBody || "").replace(/\r\n?/g, "\n");

    // 1. Remove ZotFlow marker & giant percent-encoded metadata HTML comments completely
    text = text.replace(/<!--\s*ZF_(?:NOTE|ANNO)_(?:BEG|END)_[A-Za-z0-9_-]+\s*-->/gi, "");
    text = text.replace(/<!--\s*ZF_NOTE_META[\s\S]*?-->/gi, "");

    // 2. Drop DarkReader inline-citation superscript chips from NotebookLM pastes (e.g. "2930", "1...", "89")
    text = text.replace(
      /\*{0,2}<span\b[^>]*style=["'][^"']*var\(\s*--darkreader-bg--v3-inline-citation[^"']*["'][^>]*>[\s\S]*?<\/span>\*{0,2}/gi,
      ""
    );

    // 3. Replace Zotero/ZotFlow citation spans with clean compact citation links
    text = text.replace(
      /<span\b[^>]*class=["'][^"']*\bcitation\b[^"']*["'][^>]*>([\s\S]*?)<\/span>(?=\s|$|[.,;:\n<])/gi,
      (full, inner) => {
        const label = decodeHtmlEntitiesFull(stripTags(inner)).replace(/\s+/g, " ").trim();
        if (!label) return "";
        const pgM = /\bp(?:age|\.)?\s*([0-9ivxlcdm]+)/i.exec(label);
        const pg = pgM ? pgM[1] : "";
        const pdfUri = buildZoteroPdfUriFromParts({ pdfAttachmentKey, pageLabel: pg, libPath });
        if (pdfUri && !preferZotFlow) return `[${label}](${pdfUri})`;
        const hrefM = /href=["']([^"']+)["']/i.exec(inner);
        if (preferZotFlow && hrefM) return `[${label}](${decodeHtmlEntitiesFull(hrefM[1])})`;
        if (zoteroParentKey) return `[${label}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(zoteroParentKey)})`;
        return label;
      }
    );

    // 4. Unwrap giant <span class="highlight|underline" data-annotation="..."> wrappers
    text = text.replace(
      /<span\b[^>]*class=["'][^"']*\b(?:highlight|underline)\b[^"']*["'][^>]*data-annotation=["']([^"']+)["'][^>]*>([\s\S]*?)<\/span>/gi,
      (_, rawMeta, inner) => {
        let annKey = "";
        let pg = "";
        try {
          const parsed = JSON.parse(decodeURIComponent(rawMeta));
          if (parsed && parsed.annotationKey) annKey = String(parsed.annotationKey);
          if (parsed && parsed.pageLabel) pg = String(parsed.pageLabel);
          else if (parsed?.citationItem?.locator) pg = String(parsed.citationItem.locator);
        } catch (_) {}
        let cleanedInner = inner.replace(
          /<a\b[^>]*class=["'][^"']*\bzotflow-span-link\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi,
          "$1"
        );
        const pdfUri = buildZoteroPdfUriFromParts({ pdfAttachmentKey, pageLabel: pg, annotationKey: annKey, libPath });
        const suffix = pdfUri && pg && !/\(p\.\s*\d+\)/i.test(cleanedInner) ? ` [(p. ${pg})](${pdfUri})` : "";
        return `${cleanedInner}${suffix}`;
      }
    );

    // 5. Rewrite any remaining zotflow-span-link anchors cleanly
    text = text.replace(
      /<a\b[^>]*class=["'][^"']*\bzotflow-span-link\b[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_, href, inner) => {
        const plain = decodeHtmlEntitiesFull(stripTags(inner)).trim();
        if (plain.length > 140) return inner; // Never turn an entire multi-sentence passage into a single giant link
        const decHref = decodeHtmlEntitiesFull(href);
        if (!preferZotFlow && /^obsidian:\/\/zotflow\b/i.test(decHref)) {
          const pgM = /\bp(?:age|\.)?\s*([0-9ivxlcdm]+)/i.exec(plain);
          const annM = /annotationID%22%3A%22([A-Za-z0-9]+)/i.exec(decHref) || /[?&]key=([A-Za-z0-9]+)/i.exec(decHref);
          const isOpenNote = /[?&]type=open-note\b/i.test(decHref);
          if (isOpenNote && zoteroParentKey) {
            return `[${plain}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(zoteroParentKey)})`;
          }
          const pdfUri = buildZoteroPdfUriFromParts({
            pdfAttachmentKey,
            pageLabel: pgM ? pgM[1] : "",
            annotationKey: annM ? annM[1] : "",
            libPath,
          });
          if (pdfUri) return `[${plain}](${pdfUri})`;
          return plain;
        }
        return `[${plain}](${decHref})`;
      }
    );

    // 6. Strip DarkReader / Zotero dark-mode body-text neutral span wrappers (iterate for nested spans)
    for (let pass = 0; pass < 6; pass++) {
      const before = text;
      // Unwrap neutral gray text (#7e8386 / rgb(126,131,134)) & dark-mode/none/DarkReader background spans
      text = text.replace(
        /<span\b[^>]*style=["']\s*(?:color:\s*(?:#7e8386|rgb\(\s*126\s*,\s*131\s*,\s*134\s*\))|background-color:\s*(?:none|transparent|rgb\(\s*29\s*,\s*31\s*,\s*33\s*\)|#1d1f21|#181a1b|var\(\s*--darkreader[^;"']*))\s*;?\s*["'][^>]*>([\s\S]*?)<\/span>/gi,
        "$1"
      );
      text = text.replace(/<span\b[^>]*class=["']citation-item["'][^>]*>([\s\S]*?)<\/span>/gi, "$1");
      if (text === before) break;
    }

    // 7. Convert basic HTML inline formatting tags & line breaks into crisp Markdown
    text = text.replace(/<br\s*\/?>/gi, "\n");
    text = text.replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, "**$1**");
    text = text.replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, "*$1*");
    // Remove empty bold/italic wrappers left behind after stripping DarkReader citation chips
    text = text.replace(/\*{4,}/g, "").replace(/\*\*\s*\*\*/g, "");

    // 8. Rewrite inline markdown links pointing to obsidian://zotflow when ZotFlow isn't preferred
    if (!preferZotFlow) {
      text = text.replace(/\[([^\]]+)\]\((obsidian:\/\/zotflow\?[^)]+)\)/gi, (full, label, uri) => {
        const keyM = /[?&]key=([A-Za-z0-9]+)/i.exec(uri);
        const typeM = /[?&]type=([a-z-]+)/i.exec(uri);
        const type = typeM ? typeM[1].toLowerCase() : "";
        if (type === "open-annotation" && keyM && pdfAttachmentKey) {
          const pgM = /\bp(?:age|\.)?\s*([0-9ivxlcdm]+)/i.exec(label);
          return `[${label}](${buildZoteroPdfUriFromParts({
            pdfAttachmentKey,
            pageLabel: pgM ? pgM[1] : "",
            annotationKey: keyM[1],
            libPath,
          })})`;
        }
        if (type === "open-attachment" && keyM) {
          return `[${label}](${buildZoteroPdfUriFromParts({ pdfAttachmentKey: keyM[1], libPath })})`;
        }
        if (type === "open-note" && keyM) {
          return `[${label}](zotero://select/${libPath || "library"}/items/${encodeURIComponent(keyM[1])})`;
        }
        return full;
      });
    }

    // 9. Unescape ZotFlow's backslash-escaped headings/blockquotes (\### -> ###, \> -> >) & HTML entities
    text = decodeHtmlEntitiesFull(text);
    text = text.replace(/^\\(#{1,6}\s+)/gm, "$1");
    text = text.replace(/^\\(>\s*)/gm, "$1");

    // 10. Clean whitespace without stripping intentional markdown indentation
    text = text
      .split("\n")
      .map((ln) => ln.replace(/[ \t]+$/g, ""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return text;
  }

  function deriveBlockTitleFromMarkdown(cleanMd, fallback = "Child Note") {
    const lines = String(cleanMd || "").split("\n");
    for (const raw of lines) {
      const stripped = stripTags(raw)
        .replace(/^#+\s*/, "")
        .replace(/^>+\s*/, "")
        .replace(/\[\(p\.?\s*[0-9ivxlcdm]+\)\]\([^)]+\)/gi, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`~]+/g, "")
        .replace(/^[“"'\u201C\s]+|[”"'\u201D\s]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!stripped || stripped.length < 3) continue;
      if (/^source\s*:/i.test(stripped)) continue;
      if (/^https?:\/\//i.test(stripped)) continue;
      const seg = sanitizeNoteFileSegment(stripped, 56);
      if (seg && seg.length >= 2) return seg;
    }
    return fallback;
  }

  function parseZotFlowIndividualBlocks(rawMarkdown, opts = {}) {
    const src = String(rawMarkdown || "").replace(/\r\n?/g, "\n");
    const { fm } = parseYamlFrontmatter(src);
    const lines = src.split("\n");
    const title = String(fm.title || opts.title || "Untitled").trim();
    const citekey = String(fm.citekey || fm.citationKey || fm.citation_key || opts.citekey || "")
      .replace(/^@/, "")
      .trim();
    const authors = parseAuthorsList(fm.authors || fm.author || fm.creators || fm.creator || opts.authors);
    const year = parseYearLoose(fm.year || fm.date || opts.year || citekey || title);
    const displayAuthorYear = formatDisplayAuthorYear(authors, year, title);
    const zoteroParentKey = String(fm.zotero_key || fm["zotero-key"] || fm.zoteroKey || opts.zoteroParentKey || "")
      .trim()
      .toUpperCase();
    const zotGroupId = String(fm.zotero_group_id || opts.zoteroGroupId || "").trim();
    const libPath = zotGroupId ? `groups/${zotGroupId}` : "library";

    let pdfAttachmentKey = String(fm.pdf_key || opts.pdfAttachmentKey || "").trim().toUpperCase();
    if (!pdfAttachmentKey) {
      const attM = /\[[^\]]*\.pdf[^\]]*\]\(obsidian:\/\/zotflow\?(?:[^)]*&)?type=open-attachment[^)]*&key=([A-Za-z0-9]{8})/i.exec(src);
      if (attM) pdfAttachmentKey = attM[1].toUpperCase();
      else {
        const zotM = /zotero:\/\/open-pdf\/(?:library|groups\/\d+)\/items\/([A-Za-z0-9]{8})/i.exec(src);
        if (zotM) pdfAttachmentKey = zotM[1].toUpperCase();
      }
    }

    const preferZotFlow = Boolean(opts.preferZotFlow);
    const childNotes = [];
    const annotations = [];

    // 1. Parse <!-- ZF_NOTE_BEG_<KEY> --> ... <!-- ZF_NOTE_END_<KEY> --> child notes
    for (let i = 0; i < lines.length; i++) {
      const begM = /^\s*<!--\s*ZF_NOTE_BEG_([A-Za-z0-9_-]+)\s*-->\s*$/i.exec(lines[i]);
      if (!begM) continue;
      const key = begM[1].toUpperCase();
      const startLine = i + 1;
      let endIdx = i + 1;
      const bodyLines = [];
      while (endIdx < lines.length) {
        if (new RegExp(`^\\s*<!--\\s*ZF_NOTE_END_${key}\\s*-->\\s*$`, "i").test(lines[endIdx])) break;
        bodyLines.push(lines[endIdx]);
        endIdx++;
      }
      const rawBody = bodyLines.join("\n");
      const cleanMarkdown = scrubZotFlowHtmlToCleanMarkdown(rawBody, {
        pdfAttachmentKey,
        zoteroParentKey,
        libPath,
        preferZotFlow,
      });
      const noteTitle = deriveBlockTitleFromMarkdown(cleanMarkdown, `Child Note ${childNotes.length + 1}`);
      const words = cleanMarkdown.replace(/[#*_`>\[\]()]/g, " ").split(/\s+/).filter(Boolean).length;
      childNotes.push({
        kind: "child-note",
        key,
        title: noteTitle,
        lineStart: startLine,
        lineEnd: Math.min(lines.length, endIdx + 1),
        wordCount: words,
        cleanMarkdown,
        pageLabel: "",
        zoteroSelectUri: `zotero://select/${libPath}/items/${encodeURIComponent(key)}`,
      });
      i = endIdx;
    }

    // 2. Parse > [!zotflow-(highlight|underline|note)-#hex] ... ^<KEY> annotation callouts
    for (let i = 0; i < lines.length; i++) {
      const hdrM = /^>\s*\[!zotflow-(highlight|underline|note)-(#?[0-9a-f]{6})\][+-]?\s*(.*)$/i.exec(lines[i]);
      if (!hdrM) continue;
      const annoKind = hdrM[1].toLowerCase();
      const hex = validHex(hdrM[2], "#FFD400");
      const hdrRest = hdrM[3] || "";
      const loc = extractInlineLocators(hdrRest);
      let annoKey = String(loc.zoteroAnnotationKey || "").toUpperCase();
      const qLines = [];
      const cLines = [];
      const tagsFound = [];
      let j = i + 1;
      while (j < lines.length && (/^>/.test(lines[j]) || /^\^[A-Za-z0-9_-]+\s*$/.test(lines[j]))) {
        const blockIdM = /^\^([A-Za-z0-9_-]+)\s*$/.exec(lines[j]);
        if (blockIdM) {
          if (!annoKey) annoKey = blockIdM[1].toUpperCase();
          j++;
          break;
        }
        if (/^>\s*\[!/.test(lines[j])) break;
        const body = lines[j].replace(/^>\s?/, "");
        if (/^\s*<!--\s*ZF_ANNO_/.test(body)) {
          j++;
          continue;
        }
        if (/^>\s*/.test(body)) {
          const q = body.replace(/^>\s?/, "").trim();
          if (q) qLines.push(q);
        } else if (/^\s*(?:#[A-Za-z0-9_/-]+\s*)+$/.test(body)) {
          tagsFound.push(...body.trim().split(/\s+/));
        } else if (body.trim()) {
          cLines.push(body.trim());
        }
        j++;
      }
      if (!annoKey) annoKey = `A${i + 1}`;
      const quote = decodeHtmlEntitiesFull(qLines.join("\n")).trim();
      const comment = decodeHtmlEntitiesFull(cLines.join("\n")).trim();
      const pageLabel = loc.pageLabel || "";
      const firstTag = tagsFound.length ? tagsFound[0].replace(/^#/, "").replace(/_/g, " ") : "";
      const leadWords = stripTags(quote)
        .replace(/[*_`~#>\[\]()]+/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6)
        .join(" ");
      const baseTitle = firstTag || leadWords || `Annotation ${annotations.length + 1}`;
      const annoTitle = sanitizeNoteFileSegment(pageLabel ? `p. ${pageLabel} — ${baseTitle}` : baseTitle, 56);
      const zoteroPdfUri =
        loc.zoteroPdfUri ||
        buildZoteroPdfUriFromParts({
          pdfAttachmentKey: loc.zoteroAttachmentKey || pdfAttachmentKey,
          pageLabel,
          annotationKey: annoKey,
          libPath,
        });

      annotations.push({
        kind: "annotation",
        annoKind,
        key: annoKey,
        title: annoTitle,
        hex,
        pageLabel,
        lineStart: i + 1,
        lineEnd: j,
        quote,
        comment,
        tags: tagsFound,
        zotflowUri: loc.zotflowUri || "",
        zoteroPdfUri,
      });
      i = j - 1;
    }

    const isMonolithic = childNotes.length >= 1 || annotations.length >= 4;
    return {
      isMonolithic,
      title,
      citekey,
      authors,
      year,
      displayAuthorYear,
      zoteroParentKey,
      libPath,
      pdfAttachmentKey,
      childNotes,
      annotations,
      allBlocks: [...childNotes, ...annotations],
    };
  }

  function isMonolithicMultiNote(rawMarkdown) {
    const s = String(rawMarkdown || "");
    if (/<!--\s*ZF_NOTE_BEG_[A-Za-z0-9_-]+\s*-->/i.test(s)) return true;
    const annoMatches = s.match(/^>\s*\[!zotflow-(?:highlight|underline|note)-/gim);
    return Array.isArray(annoMatches) && annoMatches.length >= 4;
  }

  function buildExtractedIndividualNote({
    rawMarkdown,
    sourcePath,
    atom = null,
    source = null,
    blockKey = "",
    blockKind = "",
    preferZotFlow = false,
    individualNotesFolder = "_Constellation_Exports/Individual_Notes",
  } = {}) {
    const parsed = parseZotFlowIndividualBlocks(rawMarkdown, {
      title: source?.title,
      citekey: source?.citekey,
      authors: source?.authors,
      year: source?.year,
      zoteroParentKey: source?.zotero?.parentKey,
      pdfAttachmentKey: source?.zotero?.attachmentKey || source?.zotero?.pdfAttachmentKeys?.[0] || "",
      preferZotFlow,
    });
    if (!parsed.isMonolithic || !parsed.allBlocks.length) {
      return { matched: false, parsed };
    }

    let target = null;
    const wantKey = String(blockKey || "").trim().toUpperCase();
    if (wantKey) {
      target = parsed.allBlocks.find(
        (b) => b.key === wantKey && (!blockKind || b.kind === blockKind)
      );
    }
    if (!target && atom?.locator?.lineStart) {
      const ln = Number(atom.locator.lineStart);
      target =
        parsed.childNotes.find((b) => ln >= b.lineStart && ln <= b.lineEnd) ||
        parsed.annotations.find((b) => ln >= b.lineStart && ln <= b.lineEnd) ||
        null;
    }
    if (!target && atom?.locator?.zoteroAnnotationKey) {
      const ak = String(atom.locator.zoteroAnnotationKey).trim().toUpperCase();
      target = parsed.annotations.find((b) => b.key === ak) || null;
    }
    if (!target && atom?.verbatimQuote) {
      const needle = String(atom.verbatimQuote).replace(/\s+/g, " ").trim().slice(0, 42).toLowerCase();
      if (needle.length >= 10) {
        target =
          parsed.childNotes.find((b) => b.cleanMarkdown.replace(/\s+/g, " ").toLowerCase().includes(needle)) ||
          parsed.annotations.find((b) => b.quote.replace(/\s+/g, " ").toLowerCase().includes(needle)) ||
          null;
      }
    }
    if (!target) return { matched: false, parsed };

    const cleanBaseFolder = String(individualNotesFolder || "_Constellation_Exports/Individual_Notes")
      .replace(/^\/+|\/+$/g, "")
      .trim() || "_Constellation_Exports/Individual_Notes";
    const sourceNoExt = String(sourcePath || "").replace(/\.md$/i, "");
    const paperFolder = sanitizeNoteFileSegment(
      parsed.displayAuthorYear || parsed.citekey || sourceNoExt.split("/").pop() || "Paper",
      52
    );
    const fileTitle = sanitizeNoteFileSegment(target.title, 54);
    const fileName = `${fileTitle} [${target.key}].md`;
    const folderPath = `${cleanBaseFolder}/${paperFolder}`;
    const filePath = `${folderPath}/${fileName}`;

    const yamlEscape = (v) => JSON.stringify(String(v || ""));
    const fmLines = [
      "---",
      `title: ${yamlEscape(`${parsed.displayAuthorYear} — ${target.title}`)}`,
      `source_title: ${yamlEscape(parsed.title)}`,
      `citekey: ${yamlEscape(parsed.citekey)}`,
      `year: ${parsed.year ? parsed.year : '""'}`,
      `parent_note: ${yamlEscape(`[[${sourceNoExt}|${parsed.displayAuthorYear}]]`)}`,
      `zotero_key: ${yamlEscape(parsed.zoteroParentKey)}`,
      `zotero_child_key: ${yamlEscape(target.key)}`,
      `note_kind: ${yamlEscape(target.kind === "child-note" ? "zotflow-child-note" : "zotflow-annotation")}`,
      `page: ${yamlEscape(target.pageLabel || atom?.pageLabel || "")}`,
      "constellation_extracted_child: true",
      "---",
    ];

    const navParts = [`[[${sourceNoExt}|Full Source Note]]`];
    if (target.kind === "child-note" && target.zoteroSelectUri) {
      navParts.push(`[📚 Open Note in Zotero](${target.zoteroSelectUri})`);
    } else if (parsed.zoteroParentKey) {
      navParts.push(`[📚 Open in Zotero](zotero://select/${parsed.libPath}/items/${encodeURIComponent(parsed.zoteroParentKey)})`);
    }
    const pdfJump =
      target.zoteroPdfUri ||
      buildZoteroPdfUriFromParts({
        pdfAttachmentKey: parsed.pdfAttachmentKey,
        pageLabel: target.pageLabel || atom?.pageLabel || "",
        annotationKey: target.kind === "annotation" ? target.key : "",
        libPath: parsed.libPath,
      });
    if (pdfJump) {
      navParts.push(`[📄 Open PDF${target.pageLabel || atom?.pageLabel ? ` (p. ${target.pageLabel || atom?.pageLabel})` : ""}](${pdfJump})`);
    }

    const headerCallout = [
      `> [!info] Individual Note — ${parsed.displayAuthorYear}`,
      `> **${parsed.title}**`,
      `> ${navParts.join(" · ")}`,
    ].join("\n");

    let bodyMd = "";
    if (target.kind === "child-note") {
      bodyMd = target.cleanMarkdown || "_Empty child note._";
    } else {
      const slotHex = target.hex || atom?.slotHex || "#FFD400";
      const quoteBlock = target.quote
        .split("\n")
        .map((ln) => `> ${ln}`)
        .join("\n");
      const parts = [
        `# ${target.title}`,
        "",
        `> [!quote] ${target.pageLabel ? `Page ${target.pageLabel} Highlight` : "PDF Highlight"} (${slotHex})`,
        quoteBlock,
      ];
      if (target.comment) {
        parts.push("", "## Annotation Note", "", target.comment);
      }
      if (target.tags && target.tags.length) {
        parts.push("", `**Tags:** ${target.tags.join(" ")}`);
      }
      parts.push("", "## Notes & Synthesis", "");
      bodyMd = parts.join("\n");
    }

    const markdownContent = `${fmLines.join("\n")}\n\n${headerCallout}\n\n${bodyMd}\n`;

    return {
      matched: true,
      parsed,
      block: target,
      folderPath,
      filePath,
      fileName,
      blockKey: target.key,
      blockKind: target.kind,
      blockTitle: target.title,
      markdownContent,
      targetQuote: String(atom?.verbatimQuote || target.quote || "").trim(),
    };
  }

  function buildExtractedAnnotationsDigestNote({
    rawMarkdown,
    sourcePath,
    source = null,
    preferZotFlow = false,
    individualNotesFolder = "_Constellation_Exports/Individual_Notes",
  } = {}) {
    const parsed = parseZotFlowIndividualBlocks(rawMarkdown, {
      title: source?.title,
      citekey: source?.citekey,
      authors: source?.authors,
      year: source?.year,
      zoteroParentKey: source?.zotero?.parentKey,
      pdfAttachmentKey: source?.zotero?.attachmentKey || source?.zotero?.pdfAttachmentKeys?.[0] || "",
      preferZotFlow,
    });
    if (!parsed.annotations.length) return { matched: false, parsed };

    const cleanBaseFolder = String(individualNotesFolder || "_Constellation_Exports/Individual_Notes")
      .replace(/^\/+|\/+$/g, "")
      .trim() || "_Constellation_Exports/Individual_Notes";
    const sourceNoExt = String(sourcePath || "").replace(/\.md$/i, "");
    const paperFolder = sanitizeNoteFileSegment(
      parsed.displayAuthorYear || parsed.citekey || sourceNoExt.split("/").pop() || "Paper",
      52
    );
    const fileName = `PDF Annotations (${parsed.annotations.length}) [ANNOTATIONS].md`;
    const folderPath = `${cleanBaseFolder}/${paperFolder}`;
    const filePath = `${folderPath}/${fileName}`;
    const yamlEscape = (v) => JSON.stringify(String(v || ""));

    const lines = [
      "---",
      `title: ${yamlEscape(`${parsed.displayAuthorYear} — PDF Annotations`)}`,
      `source_title: ${yamlEscape(parsed.title)}`,
      `citekey: ${yamlEscape(parsed.citekey)}`,
      `parent_note: ${yamlEscape(`[[${sourceNoExt}|${parsed.displayAuthorYear}]]`)}`,
      `zotero_key: ${yamlEscape(parsed.zoteroParentKey)}`,
      `note_kind: "zotflow-annotations-digest"`,
      "constellation_extracted_child: true",
      "---",
      "",
      `> [!info] Clean PDF Annotations Digest — ${parsed.displayAuthorYear}`,
      `> **${parsed.title}** · ${parsed.annotations.length} highlights · [[${sourceNoExt}|Full Source Note]]`,
      "",
    ];

    for (const a of parsed.annotations) {
      const link = a.zoteroPdfUri ? ` — [Open PDF${a.pageLabel ? ` p. ${a.pageLabel}` : ""}](${a.zoteroPdfUri})` : "";
      lines.push(`### ${a.title}${link}`);
      lines.push("");
      for (const ql of a.quote.split("\n")) lines.push(`> ${ql}`);
      if (a.comment) lines.push("", `**Note:** ${a.comment}`);
      if (a.tags.length) lines.push("", a.tags.join(" "));
      lines.push("");
    }

    return {
      matched: true,
      parsed,
      folderPath,
      filePath,
      fileName,
      markdownContent: lines.join("\n").trimEnd() + "\n",
    };
  }

  // ── Exported API (Complete Spec §7 Contract) ──────────────────────────────

  return {
    // Constants & Visual Dot Helpers (Zero U+1F338 anywhere)
    SCHEMA_VERSION,
    ZOTERO_LOCAL_API_BASE,
    DEFAULT_SLOTS,
    MURAL_THEMES,
    ATELIER_THEME_IDS,
    SWANSON_MILESTONE_APHORISMS,
    BUILTIN_DISCIPLINE_PACKS,
    getBuiltinDisciplinePacks,
    getDisciplinePackById,
    normalizeMuralThemeName,
    getMuralTheme,
    ACADEMIC_STOPWORDS,
    EDGE_VISUAL_GRAMMAR,
    validHex,
    hexToRgb,
    rgbToHex,
    relativeLuminance,
    normalizeKey,
    fnv1a32,
    computeContentHash,
    extractGeneratedHash,
    isUntouchedAutoGenerated,
    renderSlotDotHtml,
    stripLegacySlotGlyphs,

    // Universal Ingestion & 2-Tier Deduplication (§1)
    harvestObsidianMarkdownNote,
    harvestTriageReportMeta,
    harvestVisualBookHeader,
    harvestZotFlowRecords,
    harvestZoteroApiRecords,
    resolveCanonicalSources,
    collapseWorkLineages,
    mergeDuplicateAtoms,
    classifyAtomAttribution,
    bindIntraPaperCaveats,
    classifyMethodologicalProfile,
    hydrateNoteBlockAnchors,
    harvestCorpus,

    // 100% Offline Pure-JS Graph Discovery Engine (§2 & §6)
    extractEpistemicConcepts,
    guardJingleJangleSemantics,
    buildCorpusGraphs,
    detectCommunitiesLouvain,
    computeBrandesBetweenness,
    detectSwansonBridges,
    matchGapsToFindings,
    detectOfflineFrictionCandidates,
    computeChronologicalDrift,
    computeMaverickOutliers,
    evaluateMethodologicalParity,
    enforceTemporalCoherenceGuard,
    countIndependentAuthorGroups,
    rollSerendipityCollision,
    runReviewer2DeterministicAudit,
    analyzeCorpusOffline,

    // Optional Dual-Track LLM Synthesis & Anti-Hallucination Verifiers (§3)
    isLocalLLM,
    callLLM,
    parseConstellationJson,
    selectGroundingPacket,
    buildTrackASynthesisPrompt,
    verifyTrackAResponse,
    computeLensSaturationScorecard,
    stripObjectivesForEpoche,
    buildTrackBEpochePrompt,
    verifyTrackBResponse,
    buildReviewer2Prompt,
    verifyReviewer2Response,

    // Bundled 60-Sec CC-BY Starter Demo & Deterministic Layout & Multi-Format Exporters (§4)
    buildStarterDemoCorpus,
    computeConstellationLayout,
    buildConstellationMuralLayout,
    assertZeroMuralOverlaps,
    renderConstellationMuralExcalidraw,
    renderConstellationMuralSVG,
    renderConstellationMuralPDF,
    formatDialecticalPairCalloutMD,
    formatLiteratureScaffoldMD,
    formatSynthesisReportMD,
    exportCorpusMatrixCSV,
    buildFrontmatterHydrationMap,
    exportObsidianBaseYAML,
    renderStandaloneAdvisorBriefHTML,
    renderConstellationBentoBannerSVG,
    sanitizeNoteFileSegment,
    scrubZotFlowHtmlToCleanMarkdown,
    parseZotFlowIndividualBlocks,
    isMonolithicMultiNote,
    buildExtractedIndividualNote,
    buildExtractedAnnotationsDigestNote,
  };
});

  return module.exports;
})();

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
