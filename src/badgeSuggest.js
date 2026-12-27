/**
 * A badge proposal from what the club already tells us: its name, its country
 * and its kit colours. Deterministic — the same club always gets the
 * same suggestion, so the button is a shortcut, not a slot machine.
 */

import {
  BADGE_BORDERS,
  BADGE_PATTERNS,
  BADGE_SHAPES,
  BADGE_SYMBOLS,
  normalizeBadgeConfig,
  pickKitSecondary,
} from "./logoGenerator.js";

/**
 * Motifs that fit a country's landscape. A design hint, not a claim about the
 * club: harbour towns get water, alpine countries get peaks.
 */
const COUNTRY_MOTIFS = Object.freeze({
  Netherlands: ["port", "bridge", "river"],
  Belgium: ["bridge", "tower"],
  Denmark: ["port", "river"],
  Norway: ["mountain", "port"],
  Sweden: ["forest", "river"],
  Switzerland: ["mountain", "tower"],
  Austria: ["mountain", "forest"],
  Germany: ["river", "tower", "forest"],
  England: ["tower", "bridge"],
  Scotland: ["mountain", "tower"],
  Ireland: ["forest", "port"],
  France: ["river", "tower"],
  Spain: ["sun", "port"],
  Portugal: ["port", "sun"],
  Italy: ["sun", "tower"],
  Greece: ["sun", "port"],
  Croatia: ["port", "sun"],
  Turkey: ["sun", "tower"],
  Poland: ["forest", "tower"],
  Czechia: ["forest", "bridge"],
  Hungary: ["river", "tower"],
  Romania: ["mountain", "forest"],
  Bulgaria: ["mountain", "sun"],
  Serbia: ["river", "tower"],
  Ukraine: ["river", "sun"],
  Brazil: ["sun", "forest"],
  Argentina: ["sun", "river"],
  Uruguay: ["port", "sun"],
  Chile: ["mountain", "port"],
  Peru: ["mountain", "sun"],
  Ecuador: ["mountain", "sun"],
  Bolivia: ["mountain", "sun"],
  Colombia: ["mountain", "forest"],
  Venezuela: ["sun", "river"],
  Paraguay: ["river", "sun"],
  Mexico: ["sun", "mountain"],
  "United States": ["bridge", "mountain"],
  "Costa Rica": ["forest", "sun"],
  Japan: ["sun", "mountain"],
  "South Korea": ["mountain", "sun"],
  China: ["river", "mountain"],
  Australia: ["port", "sun"],
  Egypt: ["sun", "river"],
  Morocco: ["sun", "port"],
  Tunisia: ["sun", "port"],
  Algeria: ["sun", "mountain"],
  Nigeria: ["sun", "river"],
  Ghana: ["sun", "forest"],
  Senegal: ["port", "sun"],
  "South Africa": ["mountain", "sun"],
  "Saudi Arabia": ["sun", "tower"],
  "United Arab Emirates": ["sun", "tower"],
  Qatar: ["sun", "port"],
});

function hash(text, salt = 0) {
  let value = 2166136261 ^ salt;
  const input = String(text || "");
  for (let i = 0; i < input.length; i += 1) {
    value ^= input.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

const pick = (list, seed, salt) => list[hash(seed, salt) % list.length];

/** Up to three letters from the club's own words. */
export function initialsFromName(name) {
  const words = String(name || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .filter((word) => !/^(fc|sc|ac|sv|cf|afc|club|de|do|da|the|of)$/i.test(word));
  if (!words.length) return "";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((word) => word[0]).join("").toUpperCase();
}

/**
 * @param {{ name?: string, league?: string, country?: string, colors?: { primary?: string, secondary?: string } }} input
 * @returns {{ badgeConfig: object, colors: { primary: string, secondary: string } }}
 */
export function suggestBadge({ name = "", league = "", country = "", colors = {} } = {}) {
  const land = country || "";
  const seed = `${land}|${league}|${name}`;
  const motifs = COUNTRY_MOTIFS[land] || ["tower", "river", "sun"];
  // Half the clubs carry a symbol, the other half the landscape motif — one mark either way.
  const useSymbol = hash(seed, 2) % 2 === 0;
  const symbols = BADGE_SYMBOLS.filter((symbol) => symbol !== "none");
  const badgeConfig = normalizeBadgeConfig({
    shape: pick(BADGE_SHAPES, seed, 0),
    pattern: pick(BADGE_PATTERNS.filter((p) => p !== "none"), seed, 4),
    symbol: useSymbol ? pick(symbols, seed, 8) : "none",
    motif: useSymbol ? "none" : pick(motifs, seed, 12),
    border: pick(BADGE_BORDERS, seed, 16),
    markPlacement: "center",
    ornament: "none",
    initials: initialsFromName(name),
  });
  const primary = colors.primary || "#1D4ED8";
  return {
    badgeConfig,
    colors: {
      primary,
      secondary: colors.secondary || pickKitSecondary(primary, hash(seed, 20)),
    },
  };
}
