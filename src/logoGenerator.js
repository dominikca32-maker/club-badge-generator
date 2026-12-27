/** Procedural club badges — abstract heraldic geometry only, no licensed crests. */

import { contrastInk, ensureDistinctPair, hexLuminance } from "./colorContrast.js";

export const BADGE_SHAPES = Object.freeze([
  "heater", "circle", "round", "shield", "rectangle", "pennant", "hex", "tudor",
]);
/** "check" retired — remapped to pale in normalizeBadgeConfig. */
export const BADGE_PATTERNS = Object.freeze([
  "solid", "none", "pale", "perPale", "fess", "chevron",
  "saltire", "bend", "quarterly", "stripes",
  "hoops", "bendSinister", "bordure", "roundel",
]);
export const BADGE_SYMBOLS = Object.freeze([
  "star", "ball", "eagle", "crown", "none", "circle",
  "cross", "diamond", "anchor", "flame", "compass", "tower",
]);
export const BADGE_MOTIFS = Object.freeze([
  "none", "river", "port", "mountain", "sun", "tower", "bridge", "forest",
]);
export const BADGE_BORDERS = Object.freeze(["none", "thin", "thick", "double"]);
/** Where the single mark sits in the field. */
export const BADGE_PLACEMENTS = Object.freeze(["center", "chief", "base"]);
/** Decoration around the mark. "ribbon" is the only one that can carry a year. */
export const BADGE_ORNAMENTS = Object.freeze(["none", "stars", "laurel", "ribbon"]);

/** Patterns that still read at small UI sizes (< 28px). */
export const SIMPLE_BADGE_PATTERNS = Object.freeze([
  "solid", "pale", "fess", "bend", "quarterly", "chevron",
]);

/**
 * Ornaments and the year need room — below this they are dropped. 40px is the
 * lower bound where the four digits still read; the club cards sit at 40–48.
 */
export const ORNAMENT_MIN_SIZE = 40;
export const BADGE_YEAR_MIN = 1800;
export const BADGE_YEAR_MAX = 2200;

export const DEFAULT_BADGE_CONFIG = Object.freeze({
  shape: "heater",
  pattern: "solid",
  symbol: "none",
  initials: "",
  motif: "none",
  border: "thin",
  markPlacement: "center",
  ornament: "none",
  year: "",
});

export const DEFAULT_COLORS = Object.freeze({
  primary: "#52525b",
  secondary: "#FFFFFF",
});

/** Kit secondaries that read as a real second colour (not only W/K). */
export const KIT_SECONDARIES = Object.freeze([
  "#F5C518", // gold
  "#0B1F3A", // navy
  "#38BDF8", // sky
  "#166534", // forest
  "#EA580C", // orange
  "#0F766E", // teal
  "#B45309", // bronze
  "#1E3A5F", // deep blue
  "#BE123C", // rose
  "#CA8A04", // mustard
]);

/** Editor axes in one place so both editors and the randomiser stay in sync. */
export const BADGE_AXIS_OPTIONS = Object.freeze({
  shape: BADGE_SHAPES,
  pattern: BADGE_PATTERNS,
  symbol: BADGE_SYMBOLS,
  motif: BADGE_MOTIFS,
  border: BADGE_BORDERS,
  markPlacement: BADGE_PLACEMENTS,
  ornament: BADGE_ORNAMENTS,
});

const HEX = /^#[0-9A-Fa-f]{6}$/;
/** No webfont: the badge also renders inside <img src="data:…">, where @font-face never loads. */
const UI_FONT = "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";

/** Fields where the mark can land on the secondary colour, so it needs its own edge. */
const SPLIT_PATTERNS = new Set([
  "pale", "perPale", "fess", "chevron", "saltire", "bend", "bendSinister",
  "quarterly", "stripes", "hoops", "roundel",
]);

/**
 * @param {unknown} value
 * @param {string} fallback
 */
export function sanitizeHexColor(value, fallback = DEFAULT_COLORS.primary) {
  const text = String(value || "").trim();
  return HEX.test(text) ? text.toUpperCase() : fallback;
}

/**
 * @param {unknown} value
 * @param {readonly string[]} allowed
 * @param {string} fallback
 */
function pickAllowed(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function sanitizeInitials(value) {
  return String(value || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase();
}

/**
 * Four digits inside a plausible window, or "" — never a partial year.
 * @param {unknown} value
 */
export function sanitizeBadgeYear(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length !== 4) return "";
  const year = Number(digits);
  return year >= BADGE_YEAR_MIN && year <= BADGE_YEAR_MAX ? digits : "";
}

/**
 * @param {unknown} badgeConfig
 */
export function normalizeBadgeConfig(badgeConfig = {}) {
  const raw = badgeConfig && typeof badgeConfig === "object" ? badgeConfig : {};
  let pattern = raw.pattern === "check" ? "pale" : raw.pattern;
  pattern = pickAllowed(pattern, BADGE_PATTERNS, DEFAULT_BADGE_CONFIG.pattern);
  let symbol = pickAllowed(raw.symbol, BADGE_SYMBOLS, DEFAULT_BADGE_CONFIG.symbol);
  let motif = pickAllowed(raw.motif, BADGE_MOTIFS, DEFAULT_BADGE_CONFIG.motif);
  // One mark: prefer symbol, drop motif when both set.
  if (symbol !== "none" && motif !== "none") motif = "none";
  const ornament = pickAllowed(raw.ornament, BADGE_ORNAMENTS, DEFAULT_BADGE_CONFIG.ornament);
  return {
    shape: pickAllowed(raw.shape, BADGE_SHAPES, DEFAULT_BADGE_CONFIG.shape),
    pattern,
    symbol,
    initials: sanitizeInitials(raw.initials),
    motif,
    border: pickAllowed(raw.border, BADGE_BORDERS, DEFAULT_BADGE_CONFIG.border),
    markPlacement: pickAllowed(raw.markPlacement, BADGE_PLACEMENTS, DEFAULT_BADGE_CONFIG.markPlacement),
    ornament,
    // A year without a ribbon has nowhere to sit.
    year: ornament === "ribbon" ? sanitizeBadgeYear(raw.year) : "",
  };
}

/**
 * @param {unknown} colors
 */
export function normalizeColors(colors = {}) {
  const raw = colors && typeof colors === "object" ? colors : {};
  const primary = sanitizeHexColor(raw.primary, DEFAULT_COLORS.primary);
  const secondary = ensureDistinctPair(
    primary,
    sanitizeHexColor(raw.secondary, DEFAULT_COLORS.secondary),
  );
  return { primary, secondary };
}

/**
 * Pick a kit secondary that contrasts with primary.
 * Never falls back to pure white/black — always a palette swatch.
 * @param {string} primary
 * @param {number} [seed]
 */
export function pickKitSecondary(primary, seed = 0) {
  const base = sanitizeHexColor(primary, DEFAULT_COLORS.primary);
  const start = Math.abs(Number(seed) || 0) % KIT_SECONDARIES.length;
  let best = KIT_SECONDARIES[start];
  let bestDelta = -1;
  for (let i = 0; i < KIT_SECONDARIES.length; i += 1) {
    const candidate = KIT_SECONDARIES[(start + i) % KIT_SECONDARIES.length];
    const delta = Math.abs(hexLuminance(base) - hexLuminance(candidate));
    if (delta >= 55 && candidate.toUpperCase() !== base) return candidate;
    if (delta > bestDelta && candidate.toUpperCase() !== base) {
      bestDelta = delta;
      best = candidate;
    }
  }
  return best;
}

/** Stable 0..n-1 from a short seed string. */
function seedInt(seed, salt = 0) {
  let hash = 2166136261 ^ salt;
  const input = String(seed || "");
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Micro-layout knobs so identical catalog tokens still look less cloned.
 * @param {string} initials
 * @param {string} primary
 * @param {boolean} allowRotate
 */
function layoutSeed(initials, primary, allowRotate) {
  const n = seedInt(`${initials}|${primary}`);
  return {
    scale: 0.88 + ((n >>> 0) % 5) * 0.06,
    lift: -6 + ((n >>> 4) % 5) * 3,
    rotate: allowRotate ? ((n >>> 8) % 7) * 6 - 18 : 0,
    ring: (n >>> 12) % 3,
    starBurst: 5 + ((n >>> 16) % 3) * 2,
    stars: 1 + ((n >>> 20) % 3),
  };
}

/**
 * Render classes, not pixels: only the thresholds matter, so badges of the same
 * class share one cache entry.
 * @param {unknown} size
 */
export function badgeSizeClass(size) {
  const px = Number(size);
  const safe = Number.isFinite(px) && px > 0 ? px : 48;
  if (safe < 28) return 16;
  if (safe < 32) return 28;
  if (safe < ORNAMENT_MIN_SIZE) return 32;
  return 128;
}

/**
 * Resolve catalog config for a render size.
 * @param {unknown} badgeConfig
 * @param {number} [size]
 */
export function resolveBadgeForSize(badgeConfig, size = 48) {
  const badge = normalizeBadgeConfig(badgeConfig);
  const safeSize = badgeSizeClass(size);
  const simple = safeSize < 28;
  let { pattern, symbol, motif, markPlacement, ornament, year } = badge;

  if (simple) {
    if (!SIMPLE_BADGE_PATTERNS.includes(pattern)) {
      pattern = SIMPLE_BADGE_PATTERNS[seedInt(badge.initials || badge.shape, 3) % SIMPLE_BADGE_PATTERNS.length];
    }
    symbol = "none";
    motif = "none";
  } else if (symbol !== "none" && motif !== "none") {
    motif = "none";
  }

  if (safeSize < ORNAMENT_MIN_SIZE) {
    ornament = "none";
    year = "";
  }
  // Ornament and mark must not fight over the same slot.
  if (ornament === "ribbon" && markPlacement === "base") markPlacement = "center";
  if (ornament === "stars" && markPlacement === "chief") markPlacement = "center";
  if (ornament !== "ribbon") year = "";

  return {
    ...badge,
    pattern,
    symbol,
    motif,
    markPlacement,
    ornament,
    year,
    size: safeSize,
    allowRotate: safeSize >= 32,
  };
}

function shapeClipPath(shape) {
  if (shape === "circle") {
    return `<circle cx="64" cy="64" r="56"/>`;
  }
  if (shape === "round") {
    return `<circle cx="64" cy="64" r="52"/>`;
  }
  if (shape === "rectangle") {
    return `<rect x="14" y="18" width="100" height="92" rx="10"/>`;
  }
  if (shape === "shield") {
    return `<path d="M64 8 L116 22 L116 68 C116 98 88 116 64 122 C40 116 12 98 12 68 L12 22 Z"/>`;
  }
  if (shape === "pennant") {
    return `<path d="M14 12 L114 12 L114 104 L64 80 L14 104 Z"/>`;
  }
  if (shape === "hex") {
    return `<path d="M64 6 L114 34 L114 94 L64 122 L14 94 L14 34 Z"/>`;
  }
  if (shape === "tudor") {
    return `<path d="M14 14 L114 14 L114 74 C114 100 92 116 64 122 C36 116 14 100 14 74 Z"/>`;
  }
  return `<path d="M64 6 L118 24 L118 70 C118 98 92 116 64 122 C36 116 10 98 10 70 L10 24 Z"/>`;
}

function patternLayer(pattern, primary, secondary, shape) {
  if (pattern === "pale" || pattern === "perPale") {
    return `<rect x="0" y="0" width="64" height="128" fill="${primary}"/><rect x="64" y="0" width="64" height="128" fill="${secondary}"/>`;
  }
  if (pattern === "fess") {
    return `<rect x="0" y="0" width="128" height="64" fill="${primary}"/><rect x="0" y="64" width="128" height="64" fill="${secondary}"/>`;
  }
  if (pattern === "chevron") {
    return `<rect x="0" y="0" width="128" height="128" fill="${primary}"/><path d="M8 96 L64 36 L120 96 L120 128 L8 128 Z" fill="${secondary}"/>`;
  }
  if (pattern === "saltire") {
    return [
      `<rect x="0" y="0" width="128" height="128" fill="${primary}"/>`,
      `<path d="M0 0 L128 128 L96 128 L0 32 Z" fill="${secondary}"/>`,
      `<path d="M128 0 L0 128 L32 128 L128 32 Z" fill="${secondary}"/>`,
    ].join("");
  }
  if (pattern === "bend") {
    return [
      `<rect x="0" y="0" width="128" height="128" fill="${primary}"/>`,
      `<path d="M0 72 L128 0 L128 56 L0 128 Z" fill="${secondary}"/>`,
    ].join("");
  }
  if (pattern === "bendSinister") {
    return [
      `<rect x="0" y="0" width="128" height="128" fill="${primary}"/>`,
      `<path d="M0 0 L128 72 L128 128 L0 56 Z" fill="${secondary}"/>`,
    ].join("");
  }
  if (pattern === "quarterly") {
    return [
      `<rect x="0" y="0" width="64" height="64" fill="${primary}"/>`,
      `<rect x="64" y="0" width="64" height="64" fill="${secondary}"/>`,
      `<rect x="0" y="64" width="64" height="64" fill="${secondary}"/>`,
      `<rect x="64" y="64" width="64" height="64" fill="${primary}"/>`,
    ].join("");
  }
  if (pattern === "stripes") {
    const stripes = [];
    for (let i = 0; i < 7; i += 1) {
      const fill = i % 2 === 0 ? primary : secondary;
      stripes.push(`<rect x="${i * 18 + 1}" y="0" width="18" height="128" fill="${fill}"/>`);
    }
    return stripes.join("");
  }
  if (pattern === "hoops") {
    const hoops = [];
    for (let i = 0; i < 7; i += 1) {
      const fill = i % 2 === 0 ? primary : secondary;
      hoops.push(`<rect x="0" y="${i * 18 + 1}" width="128" height="18" fill="${fill}"/>`);
    }
    return hoops.join("");
  }
  if (pattern === "bordure") {
    return [
      `<rect x="0" y="0" width="128" height="128" fill="${primary}"/>`,
      `<g fill="none" stroke="${secondary}" stroke-width="16">${shapeClipPath(shape)}</g>`,
    ].join("");
  }
  if (pattern === "roundel") {
    return `<rect x="0" y="0" width="128" height="128" fill="${primary}"/><circle cx="64" cy="64" r="42" fill="${secondary}"/>`;
  }
  return `<rect x="0" y="0" width="128" height="128" fill="${primary}"/>`;
}

function motifLayer(motif, primary, ink) {
  const faint = `${ink}33`;
  const mid = `${ink}55`;
  if (motif === "river") {
    return `<path d="M8 98 Q32 88 64 94 T120 90" fill="none" stroke="${mid}" stroke-width="3"/><path d="M12 108 Q40 100 64 106 T116 104" fill="none" stroke="${faint}" stroke-width="2.5"/>`;
  }
  if (motif === "port") {
    return `<path d="M8 104 Q64 92 120 104" fill="none" stroke="${mid}" stroke-width="2.5"/><circle cx="64" cy="108" r="4" fill="${ink}" opacity="0.45"/>`;
  }
  if (motif === "mountain") {
    return `<path d="M20 108 L44 72 L64 92 L88 66 L108 108 Z" fill="${mid}" stroke="${primary}" stroke-width="1"/>`;
  }
  if (motif === "sun") {
    return `<circle cx="98" cy="30" r="10" fill="${ink}" opacity="0.35"/><g stroke="${ink}" stroke-width="1.5" opacity="0.35">${[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x2 = 98 + Math.cos(rad) * 16;
      const y2 = 30 + Math.sin(rad) * 16;
      return `<line x1="98" y1="30" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }).join("")}</g>`;
  }
  if (motif === "tower") {
    return `<rect x="56" y="78" width="16" height="30" fill="${mid}" stroke="${primary}" stroke-width="1"/><rect x="52" y="72" width="24" height="8" fill="${ink}" opacity="0.4"/>`;
  }
  if (motif === "bridge") {
    return `<path d="M24 104 Q64 84 104 104" fill="none" stroke="${mid}" stroke-width="3"/><line x1="34" y1="104" x2="34" y2="92" stroke="${faint}" stroke-width="2"/><line x1="64" y1="104" x2="64" y2="88" stroke="${faint}" stroke-width="2"/><line x1="94" y1="104" x2="94" y2="92" stroke="${faint}" stroke-width="2"/>`;
  }
  if (motif === "forest") {
    return `<path d="M28 108 L36 84 L44 108 Z M54 108 L64 76 L74 108 Z M84 108 L92 86 L100 108 Z" fill="${mid}"/>`;
  }
  return "";
}

function starPoints(cx, cy, spikes, outer, inner) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / spikes) * i - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`);
  }
  return pts.join(" ");
}

/**
 * Symbols as geometry plus a role, so the same shapes can be drawn once as a
 * halo and once in ink. Roles: body (filled), line (stroked), detail (inner).
 * @returns {{ tag: string, geo: string, role: "body"|"line"|"detail", sw?: number, opacity?: number }[]}
 */
function symbolPrimitives(symbol, starBurst) {
  if (symbol === "star") {
    return [{ tag: "polygon", geo: `points="${starPoints(64, 64, starBurst, 28, 12)}"`, role: "body", sw: 1.5 }];
  }
  if (symbol === "ball") {
    return [
      { tag: "circle", geo: `cx="64" cy="64" r="18"`, role: "body", sw: 2 },
      { tag: "path", geo: `d="M64 46 L72 58 L68 74 L60 74 L56 58 Z"`, role: "detail" },
    ];
  }
  if (symbol === "eagle") {
    return [{ tag: "path", geo: `d="M64 40 L78 52 L92 50 L80 62 L86 78 L64 68 L42 78 L48 62 L36 50 L50 52 Z"`, role: "body", sw: 1.5 }];
  }
  if (symbol === "crown") {
    return [{ tag: "path", geo: `d="M40 78 L38 50 L54 64 L64 44 L74 64 L90 50 L88 78 Z"`, role: "body", sw: 1.5 }];
  }
  if (symbol === "circle") {
    return [{ tag: "circle", geo: `cx="64" cy="64" r="18"`, role: "body", sw: 3 }];
  }
  if (symbol === "cross") {
    return [
      { tag: "rect", geo: `x="58" y="42" width="12" height="44"`, role: "body", sw: 1 },
      { tag: "rect", geo: `x="44" y="56" width="40" height="12"`, role: "body", sw: 1 },
    ];
  }
  if (symbol === "diamond") {
    return [{ tag: "polygon", geo: `points="64,38 82,64 64,90 46,64"`, role: "body", sw: 2 }];
  }
  if (symbol === "anchor") {
    return [
      { tag: "circle", geo: `cx="64" cy="48" r="5"`, role: "line", sw: 2 },
      { tag: "path", geo: `d="M64 53 L64 82 M48 72 Q64 92 80 72 M52 62 L76 62"`, role: "line", sw: 2.5 },
    ];
  }
  if (symbol === "flame") {
    return [{ tag: "path", geo: `d="M64 36 C72 48 78 52 78 64 C78 76 70 84 64 86 C58 84 50 76 50 64 C50 52 56 48 64 36 Z"`, role: "body", sw: 1.5 }];
  }
  if (symbol === "compass") {
    return [
      { tag: "circle", geo: `cx="64" cy="64" r="20"`, role: "line", sw: 2 },
      { tag: "polygon", geo: `points="64,48 70,64 64,80 58,64"`, role: "body", sw: 0 },
      { tag: "polygon", geo: `points="64,52 68,64 64,76 60,64"`, role: "detail", opacity: 0.5 },
    ];
  }
  if (symbol === "tower") {
    return [
      { tag: "rect", geo: `x="52" y="48" width="24" height="36"`, role: "body", sw: 1.5 },
      { tag: "rect", geo: `x="48" y="42" width="32" height="8"`, role: "body", sw: 1 },
      { tag: "rect", geo: `x="60" y="56" width="8" height="10"`, role: "detail", opacity: 0.35 },
    ];
  }
  return [];
}

/**
 * Ink for the single mark. On a split field the mark lands on its own colour for
 * half the field, where an outline alone still leaves it washed out — so it gets
 * a roundel of the primary colour to sit on, the way a charge sits on an
 * escutcheon. The plate is invisible over the primary half and does the work
 * over the secondary one.
 */
function markPaint(pattern, primary, secondary) {
  const split = SPLIT_PATTERNS.has(pattern);
  if (!split) return { ink: secondary, edge: primary, halo: "", plate: false };
  return { ink: secondary, edge: contrastInk(secondary), halo: "", plate: true };
}

function paintPrimitive(prim, { ink, edge }) {
  if (prim.role === "line") {
    return `<${prim.tag} ${prim.geo} fill="none" stroke="${ink}" stroke-width="${prim.sw ?? 2}" stroke-linecap="round"/>`;
  }
  if (prim.role === "detail") {
    const opacity = prim.opacity == null ? "" : ` opacity="${prim.opacity}"`;
    return `<${prim.tag} ${prim.geo} fill="${edge}"${opacity}/>`;
  }
  const stroke = prim.sw ? ` stroke="${edge}" stroke-width="${prim.sw}"` : "";
  return `<${prim.tag} ${prim.geo} fill="${ink}"${stroke}/>`;
}

/** Roundel the mark sits on when the field would swallow it. */
function markPlate(primary, secondary) {
  return `<circle cx="64" cy="64" r="30" fill="${primary}" opacity="0.94"/>`
    + `<circle cx="64" cy="64" r="30" fill="none" stroke="${secondary}" stroke-width="1.5" opacity="0.6"/>`;
}

function haloPrimitive(prim, halo) {
  if (prim.role === "detail") return "";
  const width = (prim.sw ?? 2) + 4;
  return `<${prim.tag} ${prim.geo} fill="none" stroke="${halo}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

/**
 * Where a silhouette still has room at the bottom. The pennant's swallowtail
 * cuts the middle away at y=80, so its text and ribbon sit higher.
 */
function shapeBottom(shape) {
  if (shape === "pennant") return 74;
  if (shape === "rectangle") return 106;
  return 114;
}

/**
 * One layout for mark, initials and ribbon, so they cannot land on each other.
 * @returns {{ markY: number, markScale: number, initialsY: number, ribbonY: number }}
 */
function badgeLayout(shape, placement, hasSymbol, hasInitials, hasRibbon) {
  const bottom = shapeBottom(shape);
  const ribbonY = bottom - 24;
  let markY = placement === "chief" ? 46 : placement === "base" ? 84 : 64;
  let markScale = 1;
  if (hasRibbon) {
    // Ribbon, initials and mark all want the vertical middle — the mark yields.
    markScale = hasInitials ? 0.72 : 0.84;
    markY = hasInitials ? 42 : placement === "chief" ? 44 : 52;
  } else if (hasSymbol && hasInitials && placement === "center") {
    markY = 58;
  }
  let initialsY;
  if (!hasSymbol) initialsY = hasRibbon ? ribbonY - 24 : 70;
  else if (placement === "base") initialsY = 34;
  else initialsY = hasRibbon ? ribbonY - 6 : Math.min(100, bottom - 8);
  return { markY, markScale, initialsY, ribbonY };
}

function symbolMarkup(symbol, pattern, primary, secondary, layout, place) {
  const prims = symbolPrimitives(symbol, layout.starBurst);
  if (!prims.length) return "";
  const paint = markPaint(pattern, primary, secondary);
  const scale = (layout.scale * place.markScale).toFixed(2);
  const shift = place.markY + (place.markScale === 1 ? layout.lift : 0);
  const plate = paint.plate ? markPlate(primary, secondary) : "";
  const halo = paint.halo ? prims.map((prim) => haloPrimitive(prim, paint.halo)).join("") : "";
  const body = prims.map((prim) => paintPrimitive(prim, paint)).join("");
  // The plate rides inside the mark's transform so it always hugs the mark.
  return `<g transform="translate(64 ${shift}) rotate(${-layout.rotate}) scale(${scale}) translate(-64 -64)">${plate}</g>`
    + `<g transform="translate(64 ${shift}) rotate(${layout.rotate}) scale(${scale}) translate(-64 -64)">${halo}${body}</g>`;
}

/**
 * Initials sit on a small plaque so they stay readable on striped / split fields.
 * textLength pins the run so the <img> and the inline path measure the same.
 */
function initialsMarkup(initials, primary, secondary, hasSymbol, pattern, place, hasRibbon) {
  if (!initials) return "";
  const long = initials.length >= 3;
  const size = hasRibbon && hasSymbol ? (long ? 15 : 18) : (long ? 17 : 21);
  const y = place.initialsY;
  const splitField = SPLIT_PATTERNS.has(pattern) || pattern === "bordure";
  const ink = contrastInk(primary);
  const stroke = ink === "#FFFFFF" ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.35)";
  const runLength = (long ? 38 : initials.length * 14) * (size / (long ? 17 : 21));
  const padW = (long ? 46 : initials.length * 18 + 2) * (size / (long ? 17 : 21));
  const plaqueSvg = splitField || hasSymbol
    ? `<rect x="${64 - padW / 2}" y="${y - size + 2}" width="${padW}" height="${size + 6}" rx="4" fill="${primary}" opacity="0.92"/><rect x="${64 - padW / 2}" y="${y - size + 2}" width="${padW}" height="${size + 6}" rx="4" fill="none" stroke="${secondary}" stroke-width="1" opacity="0.55"/>`
    : "";
  return `${plaqueSvg}<text x="64" y="${y}" text-anchor="middle" font-family="${UI_FONT}" font-weight="900" font-size="${size}" textLength="${runLength}" lengthAdjust="spacingAndGlyphs" fill="${ink}" stroke="${stroke}" stroke-width="0.8" paint-order="stroke">${initials}</text>`;
}

/**
 * Stars, laurel or a ribbon. The ribbon is the only carrier for the year.
 */
function ornamentLayer(ornament, year, primary, secondary, layout, pattern, place, shape) {
  // Same problem as the mark: on a split field the ornament can land on its own
  // colour, so it carries a contrast edge.
  const edge = markPaint(pattern, primary, secondary).halo || contrastInk(secondary);
  if (ornament === "stars") {
    const count = layout.stars;
    const spread = count === 1 ? [64] : count === 2 ? [50, 78] : [40, 64, 88];
    return spread
      .map((cx) => `<polygon points="${starPoints(cx, 24, 5, 9, 4)}" fill="${secondary}" stroke="${edge}" stroke-width="1.5" paint-order="stroke"/>`)
      .join("");
  }
  if (ornament === "laurel") {
    const bottom = shapeBottom(shape);
    const top = bottom - 42;
    const leaf = (cx, cy, rot) => [
      `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="2.6" fill="${secondary}" stroke="${edge}" stroke-width="1.2" paint-order="stroke" transform="rotate(${rot} ${cx} ${cy})"/>`,
    ].join("");
    const branch = (d) => (
      `<path d="${d}" fill="none" stroke="${edge}" stroke-width="5.5" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="${secondary}" stroke-width="3" stroke-linecap="round"/>`
    );
    const mid = (top + bottom) / 2;
    return [
      branch(`M34 ${bottom - 4} Q22 ${mid} 36 ${top}`),
      branch(`M94 ${bottom - 4} Q106 ${mid} 92 ${top}`),
      leaf(27, mid + 8, -30), leaf(28, mid - 4, -18), leaf(33, top + 5, -6),
      leaf(101, mid + 8, 30), leaf(100, mid - 4, 18), leaf(95, top + 5, 6),
    ].join("");
  }
  if (ornament === "ribbon") {
    const ink = contrastInk(secondary);
    const top = place.ribbonY;
    const band = `<path d="M10 ${top} L118 ${top} L118 ${top + 20} L64 ${top + 27} L10 ${top + 20} Z" fill="${secondary}" stroke="${edge}" stroke-width="1.5"/>`;
    if (!year) return band;
    return `${band}<text x="64" y="${top + 16}" text-anchor="middle" font-family="${UI_FONT}" font-weight="800" font-size="17" textLength="46" lengthAdjust="spacingAndGlyphs" fill="${ink}">${year}</text>`;
  }
  return "";
}

function ornamentRing(shape, primary, secondary, ringStyle) {
  if (ringStyle === 0 || shape === "rectangle") return "";
  const r = shape === "circle" ? 48 : shape === "round" ? 44 : 0;
  if (!r) {
    if (ringStyle === 1) {
      return `<g fill="none" stroke="${secondary}" stroke-width="1.5" opacity="0.4" transform="translate(64 64) scale(0.78) translate(-64 -64)">${shapeClipPath(shape)}</g>`;
    }
    return `<g fill="none" stroke="${secondary}" stroke-width="2" opacity="0.35" stroke-dasharray="4 3" transform="translate(64 64) scale(0.72) translate(-64 -64)">${shapeClipPath(shape)}</g>`;
  }
  if (ringStyle === 1) {
    return `<circle cx="64" cy="64" r="${r}" fill="none" stroke="${secondary}" stroke-width="2" opacity="0.55"/>`;
  }
  return `<circle cx="64" cy="64" r="${r}" fill="none" stroke="${secondary}" stroke-width="1.5" opacity="0.45" stroke-dasharray="5 4"/>`;
}

function borderMarkup(shape, border, primary, secondary) {
  const path = shapeClipPath(shape);
  // Light/dark themes: pale primaries always get a visible edge. A paleness test, not an ink choice:
  // mid-bright primaries already stand out on dark panels and keep their plain border.
  const needsHalo = hexLuminance(primary) > 155;
  if (border === "none") {
    if (needsHalo) {
      return `<g fill="none" stroke="rgba(0,0,0,.45)" stroke-width="5">${path}</g><g fill="none" stroke="${secondary}" stroke-width="2" transform="translate(64 64) scale(0.93) translate(-64 -64)">${path}</g>`;
    }
    return shape === "circle"
      ? `<g fill="none" stroke="${secondary}" stroke-width="5">${path}</g><g fill="none" stroke="${primary}" stroke-width="2" transform="translate(64 64) scale(0.93) translate(-64 -64)">${path}</g>`
      : `<g fill="none" stroke="${primary}" stroke-width="3" opacity="0.85">${path}</g>`;
  }
  if (border === "thick") {
    return needsHalo
      ? `<g fill="none" stroke="rgba(0,0,0,.4)" stroke-width="7">${path}</g><g fill="none" stroke="${primary}" stroke-width="5">${path}</g>`
      : `<g fill="none" stroke="${primary}" stroke-width="6">${path}</g>`;
  }
  if (border === "double") {
    return [
      needsHalo ? `<g fill="none" stroke="rgba(0,0,0,.35)" stroke-width="6">${path}</g>` : "",
      `<g fill="none" stroke="${primary}" stroke-width="5">${path}</g>`,
      `<g fill="none" stroke="${secondary}" stroke-width="2" transform="translate(64 64) scale(0.92) translate(-64 -64)">${path}</g>`,
    ].join("");
  }
  return [
    needsHalo ? `<g fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5">${path}</g>` : "",
    `<g fill="none" stroke="${primary}" stroke-width="4">${path}</g>`,
    `<g fill="none" stroke="${secondary}" stroke-width="1.5" opacity="0.55" transform="translate(64 64) scale(0.94) translate(-64 -64)">${path}</g>`,
  ].join("");
}

/** Badges repeat all over lists, tables and the map — build each variant once. */
const CACHE_LIMIT = 400;
const svgCache = new Map();
const urlCache = new Map();
let cacheHits = 0;
let cacheMisses = 0;

function cacheRead(store, key) {
  if (!store.has(key)) return undefined;
  const value = store.get(key);
  store.delete(key);
  store.set(key, value);
  cacheHits += 1;
  return value;
}

function cacheWrite(store, key, value) {
  store.set(key, value);
  if (store.size > CACHE_LIMIT) store.delete(store.keys().next().value);
  cacheMisses += 1;
  return value;
}

export function clearBadgeCache() {
  svgCache.clear();
  urlCache.clear();
  cacheHits = 0;
  cacheMisses = 0;
}

export function badgeCacheStats() {
  return { size: svgCache.size + urlCache.size, hits: cacheHits, misses: cacheMisses };
}

/**
 * @param {unknown} [badgeConfig]
 * @param {unknown} [colors]
 * @param {{ size?: number, clipKey?: string }} [options]
 * @returns {string}
 */
export function generateLogoSvg(badgeConfig, colors, options = {}) {
  const resolved = resolveBadgeForSize(badgeConfig, options.size);
  const { primary, secondary } = normalizeColors(colors);
  const clipKey = String(options.clipKey || "")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 48);
  const cacheKey = `${clipKey}|${primary}${secondary}|${resolved.size}|${resolved.shape}${resolved.pattern}${resolved.symbol}${resolved.motif}${resolved.border}${resolved.markPlacement}${resolved.ornament}${resolved.year}|${resolved.initials}`;
  const cached = cacheRead(svgCache, cacheKey);
  if (cached !== undefined) return cached;

  const layout = layoutSeed(resolved.initials || primary, primary, resolved.allowRotate);
  const clipId = `badge-${clipKey || "x"}-${resolved.shape}-${resolved.pattern}-${resolved.motif}-${resolved.symbol}-${primary.slice(1)}-${resolved.initials || "x"}`;
  const hasSymbol = resolved.symbol !== "none";
  const showMotif = resolved.motif !== "none" && !hasSymbol;
  const showRing = resolved.size >= 28 && resolved.ornament === "none";
  const hasRibbon = resolved.ornament === "ribbon";
  const place = badgeLayout(resolved.shape, resolved.markPlacement, hasSymbol, Boolean(resolved.initials), hasRibbon);
  const motifInk = SPLIT_PATTERNS.has(resolved.pattern) ? contrastInk(secondary) : secondary;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" role="img" aria-hidden="true">`,
    `<defs><clipPath id="${clipId}">${shapeClipPath(resolved.shape)}</clipPath></defs>`,
    `<g clip-path="url(#${clipId})">`,
    patternLayer(resolved.pattern, primary, secondary, resolved.shape),
    showMotif ? motifLayer(resolved.motif, primary, motifInk) : "",
    showRing ? ornamentRing(resolved.shape, primary, secondary, layout.ring) : "",
    ornamentLayer(resolved.ornament, resolved.year, primary, secondary, layout, resolved.pattern, place, resolved.shape),
    hasSymbol ? symbolMarkup(resolved.symbol, resolved.pattern, primary, secondary, layout, place) : "",
    initialsMarkup(resolved.initials, primary, secondary, hasSymbol, resolved.pattern, place, hasRibbon),
    `</g>`,
    borderMarkup(resolved.shape, resolved.border, primary, secondary),
    `</svg>`,
  ].join("");
  return cacheWrite(svgCache, cacheKey, svg);
}

/**
 * @param {unknown} [badgeConfig]
 * @param {unknown} [colors]
 * @param {{ size?: number, clipKey?: string }} [options]
 * @returns {string}
 */
export function generateLogoDataUrl(badgeConfig, colors, options = {}) {
  const svg = generateLogoSvg(badgeConfig, colors, options);
  const cached = cacheRead(urlCache, svg);
  if (cached !== undefined) return cached;
  return cacheWrite(urlCache, svg, `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
}

/**
 * Deterministic dice for the editor. Locked axes keep their value.
 * @param {unknown} [base]
 * @param {{ seed?: unknown, lock?: string[] }} [options]
 */
export function randomizeBadgeConfig(base = {}, { seed = null, lock = [] } = {}) {
  const current = normalizeBadgeConfig(base);
  const locked = new Set(lock);
  const key = seed == null ? `${Math.random()}` : String(seed);
  const next = { ...current };
  let salt = 0;
  for (const [axis, options] of Object.entries(BADGE_AXIS_OPTIONS)) {
    salt += 7;
    if (locked.has(axis)) continue;
    next[axis] = options[seedInt(key, salt) % options.length];
  }
  if (!locked.has("year") && next.ornament !== "ribbon") next.year = "";
  return normalizeBadgeConfig(next);
}

/**
 * Six neighbours of the current badge, each one axis away — the editor's
 * "Variationen" row.
 * @param {unknown} [base]
 * @param {{ seed?: unknown, count?: number }} [options]
 */
export function badgeVariations(base = {}, { seed = "v", count = 6 } = {}) {
  const current = normalizeBadgeConfig(base);
  const axes = Object.keys(BADGE_AXIS_OPTIONS);
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const axis = axes[i % axes.length];
    const options = BADGE_AXIS_OPTIONS[axis].filter((option) => option !== current[axis]);
    if (!options.length) continue;
    const pick = options[seedInt(`${seed}|${axis}|${i}`, i) % options.length];
    out.push(normalizeBadgeConfig({ ...current, [axis]: pick }));
  }
  return out;
}
