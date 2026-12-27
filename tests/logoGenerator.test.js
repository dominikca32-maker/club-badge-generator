import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  badgeCacheStats,
  badgeVariations,
  clearBadgeCache,
  generateLogoDataUrl,
  generateLogoSvg,
  normalizeBadgeConfig,
  randomizeBadgeConfig,
  resolveBadgeForSize,
  sanitizeBadgeYear,
  SIMPLE_BADGE_PATTERNS,
} from "../src/logoGenerator.js";

describe("logoGenerator", () => {
  it("embeds the club colours in the SVG", () => {
    const svg = generateLogoSvg(
      { shape: "heater", pattern: "pale", symbol: "star" },
      { primary: "#DC052D", secondary: "#FFFFFF" },
    );
    assert.match(svg, /<svg /);
    assert.match(svg, /#DC052D/);
    assert.match(svg, /#FFFFFF/);
  });

  it("still returns SVG when config is missing", () => {
    const svg = generateLogoSvg(undefined, undefined);
    assert.match(svg, /<svg /);
    assert.match(svg, /#52525B|#52525b/i);
    const dataUrl = generateLogoDataUrl();
    assert.match(dataUrl, /^data:image\/svg\+xml/);
  });

  it("falls back to allowed badge values and remaps check", () => {
    const badge = normalizeBadgeConfig({ shape: "triangle", pattern: "dots", symbol: "dragon" });
    assert.equal(badge.shape, "heater");
    assert.equal(badge.pattern, "solid");
    assert.equal(badge.symbol, "none");
    assert.equal(badge.motif, "none");
    assert.equal(badge.border, "thin");
    const checked = normalizeBadgeConfig({ pattern: "check" });
    assert.equal(checked.pattern, "pale");
  });

  it("drops motif when symbol is set (one mark)", () => {
    const badge = normalizeBadgeConfig({
      shape: "round",
      pattern: "pale",
      symbol: "circle",
      initials: "MUN",
      motif: "mountain",
      border: "double",
    });
    assert.equal(badge.initials, "MUN");
    assert.equal(badge.symbol, "circle");
    assert.equal(badge.motif, "none");
    assert.equal(badge.border, "double");
  });

  it("simple mode omits motif and symbol", () => {
    const svg = generateLogoSvg(
      { shape: "shield", pattern: "saltire", symbol: "anchor", initials: "SAN", motif: "port", border: "thick" },
      { primary: "#111827", secondary: "#F59E0B" },
      { size: 13 },
    );
    assert.match(svg, />SAN</);
    assert.match(svg, /-none-none-/); // clip id: motif-symbol both none
    assert.doesNotMatch(svg, /M64 53 L64 82/); // anchor stem
    assert.doesNotMatch(svg, /Q32 88/); // river/port motif stroke
    const resolved = resolveBadgeForSize(
      { pattern: "stripes", symbol: "star", motif: "sun", initials: "XYZ" },
      22,
    );
    assert.equal(resolved.symbol, "none");
    assert.equal(resolved.motif, "none");
    assert.ok(SIMPLE_BADGE_PATTERNS.includes(resolved.pattern));
  });

  it("full size keeps one mark and uses UI font stack", () => {
    const svg = generateLogoSvg(
      { shape: "shield", pattern: "saltire", symbol: "anchor", initials: "FC", motif: "port", border: "thick" },
      { primary: "#111827", secondary: "#F59E0B" },
      { size: 48 },
    );
    assert.match(svg, /L128 128/); // saltire geometry
    assert.match(svg, />FC</);
    assert.match(svg, /M64 53 L64 82/); // anchor kept
    assert.match(svg, /-none-anchor-/); // motif dropped, symbol kept
    // No webfont: inside <img src="data:…"> @font-face never loads, so both paths must agree.
    assert.doesNotMatch(svg, /Outfit/);
    assert.match(svg, /font-family="system-ui/);
    assert.match(svg, /textLength=/);
  });


  it("seats the mark on a plate where the field would swallow it", () => {
    const split = generateLogoSvg(
      { shape: "shield", pattern: "pale", symbol: "star" },
      { primary: "#0B1F3A", secondary: "#F5C518" },
      { size: 64 },
    );
    // Roundel in the primary colour, under the mark, inside the mark's transform.
    assert.match(split, /<circle cx="64" cy="64" r="30" fill="#0B1F3A" opacity="0.94"\/>/);
    const solid = generateLogoSvg(
      { shape: "shield", pattern: "solid", symbol: "star" },
      { primary: "#0B1F3A", secondary: "#F5C518" },
      { size: 64 },
    );
    assert.doesNotMatch(solid, /r="30" fill="#0B1F3A"/);
    // A mark on a striped field is a split field too.
    const striped = generateLogoSvg(
      { shape: "heater", pattern: "stripes", symbol: "anchor" },
      { primary: "#D2122E", secondary: "#FFFFFF" },
      { size: 42 },
    );
    assert.match(striped, /r="30" fill="#D2122E"/);
  });

  it("keeps the new axes and drops a year without a ribbon", () => {
    const badge = normalizeBadgeConfig({
      markPlacement: "chief", ornament: "ribbon", year: "1899",
    });
    assert.equal(badge.markPlacement, "chief");
    assert.equal(badge.ornament, "ribbon");
    assert.equal(badge.year, "1899");
    assert.equal(normalizeBadgeConfig({ ornament: "stars", year: "1899" }).year, "");
    assert.equal(normalizeBadgeConfig({ markPlacement: "sky", ornament: "wreath" }).markPlacement, "center");
    assert.equal(sanitizeBadgeYear("18 99"), "1899");
    assert.equal(sanitizeBadgeYear("99"), "");
    assert.equal(sanitizeBadgeYear("2400"), "");
  });

  it("shows the ribbon year only where it fits", () => {
    const config = { shape: "shield", pattern: "solid", ornament: "ribbon", year: "1904", initials: "FC" };
    const big = generateLogoSvg(config, { primary: "#0B1F3A", secondary: "#FFFFFF" }, { size: 128 });
    assert.match(big, />1904</);
    const small = generateLogoSvg(config, { primary: "#0B1F3A", secondary: "#FFFFFF" }, { size: 32 });
    assert.doesNotMatch(small, />1904</);
    assert.equal(resolveBadgeForSize(config, 32).ornament, "none");
    // Club cards sit at 40–48: the year has to survive there.
    assert.match(generateLogoSvg(config, { primary: "#0B1F3A", secondary: "#FFFFFF" }, { size: 42 }), />1904</);
    // base placement would sit under the ribbon
    assert.equal(resolveBadgeForSize({ ...config, symbol: "star", markPlacement: "base" }, 128).markPlacement, "center");
  });

  it("serves repeated badges from the cache", () => {
    clearBadgeCache();
    const config = { shape: "hex", pattern: "hoops", symbol: "crown", initials: "NEX" };
    const colors = { primary: "#166534", secondary: "#F5C518" };
    const first = generateLogoDataUrl(config, colors, { size: 48, clipKey: "cache" });
    const misses = badgeCacheStats().misses;
    const second = generateLogoDataUrl(config, colors, { size: 48, clipKey: "cache" });
    assert.equal(first, second);
    assert.equal(badgeCacheStats().misses, misses);
    // 48 and 96 are the same render class
    generateLogoDataUrl(config, colors, { size: 96, clipKey: "cache" });
    assert.equal(badgeCacheStats().misses, misses);
  });

  it("randomizes deterministically and keeps locked axes", () => {
    const a = randomizeBadgeConfig({ initials: "NEX" }, { seed: "seed-1" });
    const b = randomizeBadgeConfig({ initials: "NEX" }, { seed: "seed-1" });
    assert.deepEqual(a, b);
    const locked = randomizeBadgeConfig({ shape: "tudor", initials: "NEX" }, { seed: "seed-2", lock: ["shape"] });
    assert.equal(locked.shape, "tudor");
    const variations = badgeVariations({ shape: "heater", pattern: "solid" }, { seed: "v" });
    assert.equal(variations.length, 6);
    for (const variation of variations) {
      const diff = ["shape", "pattern", "symbol", "motif", "border", "markPlacement", "ornament"]
        .filter((axis) => variation[axis] !== normalizeBadgeConfig({ shape: "heater", pattern: "solid" })[axis]);
      assert.ok(diff.length >= 1, JSON.stringify(variation));
    }
  });

});
