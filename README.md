# Club Badge Generator

Procedural football club badges as SVG. The badges are built from abstract heraldic geometry
(shapes, field patterns, symbols, landscape motifs, ornaments), so no licensed crest is copied.
One small config object and two colours give one badge, the same one every time.

- No runtime dependencies, runs in the browser and in Node.
- Readable from 16 px to poster size: small sizes drop detail on their own.
- A flat colour pair gets a readable second colour.
- Comes with a browser editor (React) that you can start locally or embed.

## Start the editor

```bash
npm install
```

```bash
npm run dev
```

Open the address that Vite prints. The editor shows the badge in three sizes on a light and a dark
panel, offers every option as a picture, and exports SVG, PNG and the config as JSON.

`npm run build` writes a static site to `dist/` that runs from any folder.

## Use the generator

```js
import { generateLogoSvg, generateLogoDataUrl, randomizeBadgeConfig, suggestBadge } from "club-badge-generator";

const colors = { primary: "#1D4ED8", secondary: "#FFFFFF" };

// A badge from a config
const svg = generateLogoSvg({ shape: "heater", pattern: "pale", symbol: "star", initials: "HU" }, colors, { size: 128 });

// As a data URL for an <img>
img.src = generateLogoDataUrl({ shape: "round", pattern: "hoops" }, colors, { size: 48 });

// A random badge, the same for the same seed
const config = randomizeBadgeConfig({}, { seed: "club-42" });

// A proposal from the club's name, country and colours
const { badgeConfig, colors: kit } = suggestBadge({ name: "Harbour United", country: "England" });
```

### Config

| Field | Values |
| --- | --- |
| `shape` | `BADGE_SHAPES` |
| `pattern` | `BADGE_PATTERNS` |
| `symbol` | `BADGE_SYMBOLS` |
| `motif` | `BADGE_MOTIFS` (shown when `symbol` is `none`) |
| `border` | `BADGE_BORDERS` |
| `markPlacement` | `BADGE_PLACEMENTS` |
| `ornament` | `BADGE_ORNAMENTS` |
| `initials` | up to three letters |
| `year` | founding year, shown on the `ribbon` ornament |

All lists are exported, `BADGE_AXIS_OPTIONS` holds them by field. Unknown values fall back to the
default, so a config from user input never throws.

### Functions

| Function | What it does |
| --- | --- |
| `generateLogoSvg(config, colors, { size, clipKey })` | SVG markup. Give each badge on a page its own `clipKey` when you inline several. |
| `generateLogoDataUrl(config, colors, { size, clipKey })` | The same as a data URL, cached. |
| `normalizeBadgeConfig(config)` / `normalizeColors(colors)` | Clean input. |
| `randomizeBadgeConfig(base, { seed, lock })` | Random badge, `lock` keeps fields. |
| `badgeVariations(base, { seed, count })` | Neighbours of a badge. |
| `suggestBadge({ name, country, colors })` | A stable proposal from the club's data. |
| `initialsFromName(name)` | Up to three letters from the name. |
| `contrastRatio(a, b)`, `contrastInk(background)` | Colour helpers. |

## Embed the editor

```jsx
import BadgeStudio from "club-badge-generator/editor";
import "club-badge-generator/editor.css";

<BadgeStudio
  badgeConfig={badgeConfig}
  colors={colors}
  onBadgeChange={setBadgeConfig}
  onColorsChange={setColors}
  clubName="Harbour United"
  country="England"
  tx={(text) => text}
/>
```

`tx` translates the English labels. The styles read a few CSS variables (`--app-border`, `--app-card`,
`--app-muted`, `--app-accent`, `--type-ui`, `--radius-pill`); `editor/app.css` shows a set for light and
dark. The studio labels use the classes `cc-label` and `cc-input` from the same file.

## Tests

```bash
npm test
```

## Licence

MIT, see [LICENSE](LICENSE). The badges you make are yours.

The generator comes from the football career game NEXTICON FC.
