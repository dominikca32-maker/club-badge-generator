import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  contrastInk,
  contrastRatio,
  ensureDistinctPair,
  hexLuminance,
  readableOnDark,
  relativeLuminance,
} from "../src/colorContrast.js";
import { generateLogoSvg } from "../src/logoGenerator.js";

describe("colorContrast", () => {
  it("picks dark ink on light backgrounds and light ink on dark ones", () => {
    assert.equal(contrastInk("#FFDD00"), "#111111");
    assert.equal(contrastInk("#FFFFFF"), "#111111");
    assert.equal(contrastInk("#111111"), "#FFFFFF");
    assert.equal(contrastInk("#DC052D"), "#FFFFFF");
  });

  it("measures WCAG relative luminance and contrast", () => {
    assert.equal(relativeLuminance("#000000"), 0);
    assert.equal(relativeLuminance("#FFFFFF"), 1);
    assert.equal(relativeLuminance("#fff"), 1);
    assert.equal(relativeLuminance("not a colour"), 0);
    assert.equal(contrastRatio("#FFFFFF", "#000000"), 21);
    assert.equal(contrastRatio("#000000", "#FFFFFF"), 21);
  });

  it("takes whichever ink has the higher contrast on pure white and black", () => {
    assert.equal(contrastInk("#FFFFFF"), "#111111");
    assert.equal(contrastInk("#000000"), "#FFFFFF");
  });

  it("gives lifted club accents dark ink, readable at WCAG AA", () => {
    // Club-theme accents: readableOnDark lifts dark club colours into a band where white ink reads at only ~3:1.
    for (const club of ["#c8102e", "#001c58", "#006a4e"]) {
      const accent = readableOnDark(club);
      const ink = contrastInk(accent);
      assert.equal(ink, "#111111", `${club} → ${accent}`);
      assert.ok(contrastRatio(ink, accent) >= 4.5, `${accent}: ${contrastRatio(ink, accent).toFixed(2)}:1`);
      assert.ok(contrastRatio(ink, accent) > contrastRatio("#FFFFFF", accent));
    }
    assert.equal(readableOnDark("#c8102e"), "#DB6477");
  });

  it("weighs custom inks by their own luminance", () => {
    // A weak grey "dark" ink loses to white even where #111111 would win.
    assert.equal(contrastInk("#DB6477", "#FFFFFF", "#666666"), "#FFFFFF");
    assert.equal(contrastInk("#FDE100", "#F0F0F0", "#000000"), "#000000");
  });

  it("forces a distinct secondary when colours are too close", () => {
    assert.equal(ensureDistinctPair("#112233", "#112244"), "#FFFFFF");
    assert.equal(ensureDistinctPair("#DC052D", "#FFFFFF"), "#FFFFFF");
  });

  it("lightens dark accents for dark UI panels", () => {
    const soft = readableOnDark("#0A0A0A");
    assert.ok(hexLuminance(soft) >= 130);
    assert.equal(readableOnDark("#66BB6A"), "#66BB6A");
  });
});

describe("logoGenerator contrast", () => {
  it("keeps initials readable on split pale fields", () => {
    const svg = generateLogoSvg(
      { shape: "heater", pattern: "pale", symbol: "none", initials: "DOR" },
      { primary: "#FDE100", secondary: "#FFFFFF" },
    );
    assert.match(svg, /fill="#111111"/);
    assert.match(svg, /rx="4"/);
  });

  it("keeps the dark halo edge for pale primaries only", () => {
    const badge = (primary) => generateLogoSvg(
      { shape: "heater", pattern: "pale", symbol: "none", initials: "AB", border: "none" },
      { primary, secondary: "#FFFFFF" },
    );
    const halo = /stroke="rgba\(0,0,0,\.45\)"/;
    assert.match(badge("#FDE100"), halo);
    // Mid-bright red now takes dark initials, but it is no pale badge: no halo.
    assert.doesNotMatch(badge("#DB6477"), halo);
    assert.match(badge("#DB6477"), /fill="#111111"/);
  });
});
