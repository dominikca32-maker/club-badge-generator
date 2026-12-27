import { useCallback, useMemo, useRef, useState } from "react";
import { contrastRatio } from "../src/colorContrast.js";
import {
  BADGE_AXIS_OPTIONS,
  KIT_SECONDARIES,
  badgeVariations,
  generateLogoDataUrl,
  generateLogoSvg,
  normalizeBadgeConfig,
  randomizeBadgeConfig,
} from "../src/logoGenerator.js";
import { suggestBadge } from "../src/badgeSuggest.js";

/** Axis order in the studio: silhouette first, then field, then the mark. */
const AXES = [
  ["shape", "Shape"],
  ["pattern", "Pattern"],
  ["symbol", "Symbol"],
  ["motif", "Motif"],
  ["ornament", "Ornament"],
  ["markPlacement", "Mark position"],
  ["border", "Border"],
];

const HISTORY_LIMIT = 10;

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The badge workshop: every option is the badge itself, not a word for it.
 *
 * @param {{
 *   badgeConfig: object,
 *   colors: { primary: string, secondary: string },
 *   onBadgeChange: (config: object) => void,
 *   onColorsChange?: (colors: { primary: string, secondary: string }) => void,
 *   tx?: (text: string) => string,
 *   clubId?: string,
 *   clubName?: string,
 *   country?: string,
 *   knownYear?: string,
 * }} props
 */
export default function BadgeStudio({
  badgeConfig,
  colors,
  onBadgeChange,
  onColorsChange,
  tx = (text) => text,
  clubId = "badge",
  clubName = "",
  country = "",
  knownYear = "",
}) {
  const config = useMemo(() => normalizeBadgeConfig(badgeConfig), [badgeConfig]);
  const [showVariations, setShowVariations] = useState(false);
  const history = useRef([]);
  const initial = useRef(config);

  const apply = useCallback((next) => {
    history.current = [...history.current, config].slice(-HISTORY_LIMIT);
    onBadgeChange(normalizeBadgeConfig(next));
  }, [config, onBadgeChange]);

  const badgeUrl = useCallback(
    (candidate, size) => generateLogoDataUrl(candidate, colors, { size, clipKey: `${clubId}-studio` }),
    [colors, clubId],
  );

  const hero = badgeUrl(config, 128);
  const variations = useMemo(
    () => (showVariations ? badgeVariations(config, { seed: `${clubId}|${config.shape}` }) : []),
    [showVariations, config, clubId],
  );

  const lowContrast = contrastRatio(colors.primary, colors.secondary) < 2;
  const symbolHidesMotif = config.symbol !== "none";
  const yearNeedsRibbon = Boolean(badgeConfig?.year) && config.ornament !== "ribbon";

  const undo = () => {
    const previous = history.current[history.current.length - 1];
    if (!previous) return;
    history.current = history.current.slice(0, -1);
    onBadgeChange(previous);
  };

  const saveSvg = () => {
    const svg = generateLogoSvg(config, colors, { size: 128, clipKey: clubId });
    download(`${clubId || "badge"}.svg`, new Blob([svg], { type: "image/svg+xml" }));
  };

  const savePng = () => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, 512, 512);
      canvas.toBlob((blob) => { if (blob) download(`${clubId || "badge"}.png`, blob); }, "image/png");
    };
    image.src = badgeUrl(config, 128);
  };

  const proposeFromName = () => {
    const suggestion = suggestBadge({ name: clubName, country, colors });
    apply({ ...suggestion.badgeConfig, initials: config.initials || suggestion.badgeConfig.initials });
    if (onColorsChange && !colors.secondary) onColorsChange(suggestion.colors);
  };

  return (
    <div className="badge-studio">
      <div className="badge-studio__stage">
        <div className="badge-studio__sizes">
          <span className="badge-studio__slot badge-studio__slot--light">
            <img src={hero} alt="" aria-hidden="true" width="96" height="96" />
            <img src={badgeUrl(config, 32)} alt="" aria-hidden="true" width="32" height="32" />
            <img src={badgeUrl(config, 16)} alt="" aria-hidden="true" width="16" height="16" />
          </span>
          <span className="badge-studio__slot badge-studio__slot--dark">
            <img src={hero} alt="" aria-hidden="true" width="96" height="96" />
            <img src={badgeUrl(config, 32)} alt="" aria-hidden="true" width="32" height="32" />
            <img src={badgeUrl(config, 16)} alt="" aria-hidden="true" width="16" height="16" />
          </span>
        </div>
        <p className="badge-studio__hint">{tx("Large, list and table size, on a light and a dark panel.")}</p>
      </div>

      <div className="badge-studio__tools">
        <button type="button" className="badge-studio__tool" onClick={() => apply(randomizeBadgeConfig(config, { seed: `${Date.now()}`, lock: ["year"] }))}>
          🎲 {tx("Random badge")}
        </button>
        <button type="button" className="badge-studio__tool" onClick={() => setShowVariations((on) => !on)} aria-pressed={showVariations}>
          {tx("Variations")}
        </button>
        {clubName ? (
          <button type="button" className="badge-studio__tool" onClick={proposeFromName}>
            {tx("Suggest from the name")}
          </button>
        ) : null}
        <button type="button" className="badge-studio__tool" onClick={undo} disabled={!history.current.length}>
          ↶ {tx("Undo")}
        </button>
        <button type="button" className="badge-studio__tool" onClick={() => apply(initial.current)}>
          {tx("Reset badge")}
        </button>
        <button type="button" className="badge-studio__tool" onClick={saveSvg}>{tx("Download SVG")}</button>
        <button type="button" className="badge-studio__tool" onClick={savePng}>{tx("Download PNG")}</button>
      </div>

      {showVariations ? (
        <div className="badge-studio__row" role="group" aria-label={tx("Variations")}>
          {variations.map((variation, index) => (
            <button
              key={`${variation.shape}-${variation.pattern}-${variation.symbol}-${index}`}
              type="button"
              className="badge-studio__tile"
              onClick={() => apply(variation)}
              title={tx("Variations")}
            >
              <img src={badgeUrl(variation, 128)} alt="" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}

      {AXES.map(([axis, label]) => (
        <div key={axis} className={`badge-studio__axis${axis === "motif" && symbolHidesMotif ? " is-muted" : ""}`}>
          <span className="cc-label">{tx(label)}</span>
          <div className="badge-studio__row" role="group" aria-label={tx(label)}>
            {BADGE_AXIS_OPTIONS[axis].map((option) => {
              const active = config[axis] === option;
              return (
                <button
                  key={option}
                  type="button"
                  className={`badge-studio__tile${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  aria-label={`${tx(label)}: ${option}`}
                  title={`${tx(label)}: ${option}`}
                  onClick={() => apply({ ...config, [axis]: option })}
                >
                  <img src={badgeUrl({ ...config, [axis]: option }, 128)} alt="" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {axis === "motif" && symbolHidesMotif ? (
            <p className="badge-studio__note">{tx("One mark only: the symbol replaces the motif.")}</p>
          ) : null}
        </div>
      ))}

      {(knownYear || config.year) ? (
        <div className="badge-studio__axis">
          <span className="cc-label">{tx("Founding year")}</span>
          <div className="badge-studio__row" role="group" aria-label={tx("Founding year")}>
            {[
              ["off", tx("Without the year"), { ...config, ornament: config.ornament === "ribbon" ? "none" : config.ornament, year: "" }],
              ["on", tx("With the year"), { ...config, ornament: "ribbon", year: config.year || knownYear }],
            ].map(([key, label, candidate]) => {
              const active = key === "on" ? Boolean(config.year) : !config.year;
              return (
                <button
                  key={key}
                  type="button"
                  className={`badge-studio__tile${active ? " is-active" : ""}`}
                  aria-pressed={active}
                  aria-label={label}
                  title={label}
                  onClick={() => apply(candidate)}
                >
                  <img src={badgeUrl(candidate, 128)} alt="" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {knownYear && !config.year ? (
            <p className="badge-studio__note">{`${tx("Known founding year")}: ${knownYear}`}</p>
          ) : null}
        </div>
      ) : null}

      <div className="badge-studio__fields">
        <label className="badge-studio__field">
          <span className="cc-label">{tx("Initials")}</span>
          <input
            className="cc-input"
            value={config.initials}
            maxLength={3}
            onChange={(event) => apply({ ...config, initials: event.target.value })}
          />
        </label>
        <label className="badge-studio__field">
          <span className="cc-label">{tx("Founding year")}</span>
          <input
            className="cc-input"
            value={badgeConfig?.year || ""}
            inputMode="numeric"
            maxLength={4}
            placeholder={knownYear || "1904"}
            onChange={(event) => onBadgeChange({ ...config, year: event.target.value.replace(/\D/g, "").slice(0, 4) })}
          />
        </label>
      </div>
      {yearNeedsRibbon ? (
        <p className="badge-studio__note">{tx("The year needs the ribbon ornament to show.")}</p>
      ) : null}

      {onColorsChange ? (
        <div className="badge-studio__colors">
          <span className="cc-label">{tx("Colours")}</span>
          <div className="badge-studio__row">
            <input
              type="color"
              aria-label={tx("Primary colour")}
              className="badge-studio__color"
              value={colors.primary}
              onChange={(event) => onColorsChange({ ...colors, primary: event.target.value.toUpperCase() })}
            />
            <input
              type="color"
              aria-label={tx("Secondary colour")}
              className="badge-studio__color"
              value={colors.secondary}
              onChange={(event) => onColorsChange({ ...colors, secondary: event.target.value.toUpperCase() })}
            />
            <button
              type="button"
              className="badge-studio__tool"
              onClick={() => onColorsChange({ primary: colors.secondary, secondary: colors.primary })}
            >
              ⇄ {tx("Swap colours")}
            </button>
          </div>
          <div className="badge-studio__row">
            {KIT_SECONDARIES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className="badge-studio__swatch"
                style={{ background: swatch }}
                aria-label={`${tx("Secondary colour")} ${swatch}`}
                title={swatch}
                onClick={() => onColorsChange({ ...colors, secondary: swatch })}
              />
            ))}
          </div>
          {lowContrast ? (
            <p className="badge-studio__note badge-studio__note--warn" role="status">
              {tx("These two colours are too close, so the badge will pick a readable second colour.")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
