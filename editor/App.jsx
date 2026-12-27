import { useEffect, useMemo, useState } from "react";
import BadgeStudio from "./BadgeStudio.jsx";
import { DEFAULT_COLORS, generateLogoSvg, normalizeBadgeConfig, normalizeColors } from "../src/index.js";

const STORAGE_KEY = "club-badge-generator:v1";
const START = {
  name: "Harbour United",
  country: "England",
  colors: { primary: "#1D4ED8", secondary: "#FFFFFF" },
  badgeConfig: normalizeBadgeConfig({ shape: "heater", pattern: "pale", symbol: "star", initials: "HU" }),
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && saved.badgeConfig && saved.colors) return { ...START, ...saved };
  } catch {
    // A broken save starts fresh.
  }
  return START;
}

const slug = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "badge";

export default function App() {
  const [state, setState] = useState(load);
  const [copied, setCopied] = useState("");
  const [draft, setDraft] = useState(null);
  const [draftError, setDraftError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private mode: the editor still works, it just forgets on reload.
    }
  }, [state]);

  const config = useMemo(() => normalizeBadgeConfig(state.badgeConfig), [state.badgeConfig]);
  const colors = useMemo(() => normalizeColors(state.colors), [state.colors]);
  const json = useMemo(() => JSON.stringify({ badgeConfig: { ...config, year: state.badgeConfig.year || "" }, colors }, null, 2), [config, colors, state.badgeConfig.year]);
  const snippet = `import { generateLogoSvg } from "club-badge-generator";\n\nconst { badgeConfig, colors } = ${json.replace(/\n/g, "\n")};\nconst svg = generateLogoSvg(badgeConfig, colors, { size: 128 });`;

  const copy = async (label, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  };

  const applyDraft = () => {
    try {
      const parsed = JSON.parse(draft);
      const badgeConfig = parsed.badgeConfig || parsed;
      setState((current) => ({
        ...current,
        badgeConfig: { ...normalizeBadgeConfig(badgeConfig), year: badgeConfig.year || "" },
        colors: normalizeColors(parsed.colors || current.colors),
      }));
      setDraft(null);
      setDraftError("");
    } catch {
      setDraftError("This is not valid JSON.");
    }
  };

  return (
    <div className="page">
      <header className="page__head">
        <h1>Club Badge Generator</h1>
        <p>Procedural club badges as SVG. Abstract heraldic geometry, no licensed crests.</p>
      </header>

      <main className="page__grid">
        <section className="panel">
          <div className="panel__fields">
            <label>
              <span className="cc-label">Club name</span>
              <input className="cc-input" value={state.name} onChange={(event) => setState({ ...state, name: event.target.value })} />
            </label>
            <label>
              <span className="cc-label">Country</span>
              <input className="cc-input" value={state.country} onChange={(event) => setState({ ...state, country: event.target.value })} />
            </label>
          </div>
          <BadgeStudio
            badgeConfig={state.badgeConfig}
            colors={colors}
            onBadgeChange={(badgeConfig) => setState((current) => ({ ...current, badgeConfig }))}
            onColorsChange={(next) => setState((current) => ({ ...current, colors: next }))}
            clubId={slug(state.name)}
            clubName={state.name}
            country={state.country}
          />
        </section>

        <aside className="panel panel--side">
          <div className="hero" dangerouslySetInnerHTML={{ __html: generateLogoSvg({ ...config, year: state.badgeConfig.year }, colors, { size: 220, clipKey: "hero" }) }} />
          <div className="panel__tools">
            <button type="button" className="badge-studio__tool" onClick={() => copy("json", json)}>{copied === "json" ? "Copied" : "Copy JSON"}</button>
            <button type="button" className="badge-studio__tool" onClick={() => copy("code", snippet)}>{copied === "code" ? "Copied" : "Copy code"}</button>
            <button type="button" className="badge-studio__tool" onClick={() => { setDraft(json); setDraftError(""); }}>Paste JSON</button>
            <button type="button" className="badge-studio__tool" onClick={() => setState({ ...START, colors: { ...DEFAULT_COLORS, ...START.colors } })}>Start over</button>
          </div>
          {draft === null ? (
            <pre className="code">{json}</pre>
          ) : (
            <div className="draft">
              <textarea className="code" value={draft} spellCheck={false} onChange={(event) => setDraft(event.target.value)} aria-label="Badge JSON" />
              {draftError ? <p className="badge-studio__note badge-studio__note--warn" role="alert">{draftError}</p> : null}
              <div className="panel__tools">
                <button type="button" className="badge-studio__tool" onClick={applyDraft}>Apply</button>
                <button type="button" className="badge-studio__tool" onClick={() => setDraft(null)}>Cancel</button>
              </div>
            </div>
          )}
        </aside>
      </main>

      <footer className="page__foot">MIT licence. The badges you make are yours.</footer>
    </div>
  );
}
