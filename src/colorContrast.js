/** Shared luminance / ink helpers for kits, badges, and club-accent UI. */

const HEX6 = /^#[0-9A-Fa-f]{6}$/;

/**
 * @param {unknown} hex
 * @returns {number} 0–255 perceptual luminance (Rec. 601)
 */
export function hexLuminance(hex) {
  const raw = String(hex || "").replace("#", "").trim();
  const normalized = raw.length === 3 ? raw.split("").map((part) => part + part).join("") : raw;
  if (normalized.length !== 6 || Number.isNaN(Number.parseInt(normalized, 16))) return 0;
  const value = Number.parseInt(normalized, 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return (red * 299 + green * 587 + blue * 114) / 1000;
}

/**
 * @param {unknown} hex
 * @returns {number} 0–1 relative luminance (WCAG 2.x); unreadable colours count as black
 */
export function relativeLuminance(hex) {
  const raw = String(hex || "").replace("#", "").trim();
  const normalized = raw.length === 3 ? raw.split("").map((part) => part + part).join("") : raw;
  if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) return 0;
  const value = Number.parseInt(normalized, 16);
  const channel = (shift) => {
    const c = ((value >> shift) & 255) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
}

/**
 * @param {unknown} a
 * @param {unknown} b
 * @returns {number} WCAG contrast ratio, 1–21
 */
export function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Pick the light or dark ink with the higher WCAG contrast on a background.
 * Mid-bright colours (lifted club accents, bright reds) take dark ink, which reads better there than white.
 * @param {unknown} background
 * @param {string} [light]
 * @param {string} [dark]
 */
export function contrastInk(background, light = "#FFFFFF", dark = "#111111") {
  return contrastRatio(dark, background) > contrastRatio(light, background) ? dark : light;
}

/**
 * If secondary is too close to primary, force black/white.
 * @param {string} primary
 * @param {string} secondary
 * @param {number} [minDelta]
 */
export function ensureDistinctPair(primary, secondary, minDelta = 55) {
  if (Math.abs(hexLuminance(primary) - hexLuminance(secondary)) >= minDelta) {
    return secondary;
  }
  return contrastInk(primary);
}

/**
 * Soften dark club accents so they stay readable on dark app panels.
 * @param {unknown} accent
 * @param {number} [minLum]
 */
export function readableOnDark(accent, minLum = 130) {
  const hex = String(accent || "").trim().toUpperCase();
  if (!HEX6.test(hex)) return "#A1A1AA";
  const lum = hexLuminance(hex);
  if (lum >= minLum) return hex;
  const value = Number.parseInt(hex.slice(1), 16);
  let red = (value >> 16) & 255;
  let green = (value >> 8) & 255;
  let blue = value & 255;
  // Mix toward white until luminance clears the floor.
  let t = 0.35;
  for (let i = 0; i < 6; i += 1) {
    const r = Math.round(red + (255 - red) * t);
    const g = Math.round(green + (255 - green) * t);
    const b = Math.round(blue + (255 - blue) * t);
    const mixed = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0").toUpperCase()}`;
    if (hexLuminance(mixed) >= minLum) return mixed;
    t += 0.1;
  }
  return "#E4E4E7";
}
