# Contributing to SkyLine

Thank you for your interest in contributing to **SkyLine — Airline Operations Simulator**!

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Bug reports** — Report gameplay issues, UI glitches, economic anomalies, or save/load bugs using the [Bug Report template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=bug_report.yml).
- **Feature requests** — Suggest new aviation mechanics, aircraft models, or workflow improvements using the [Feature Request template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=feature_request.yml).
- **Accessibility improvements** — Report barriers using the [Accessibility Barrier template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=accessibility_report.yml) and review our [Accessibility statement](ACCESSIBILITY.md).
- **Localization (`EN | TR`)** — Improve English or Turkish copy and formatting in `js/i18n.js`.
- **Balance & data accuracy** — Suggest realistic tweaks to airport metadata, aircraft specs, engine options, or airline economics.
- **Code & documentation PRs** — Fix bugs, improve performance, or polish documentation.

## Local Development Setup

SkyLine is a **zero-build static web app** with no package manager, bundler, backend, or required API keys.

```bash
git clone https://github.com/Saricik/skyline-airline-sim.git
cd skyline-airline-sim
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser. Opening `index.html` directly via `file://` also works offline.

## Codebase Overview

All runtime modules attach to the shared `window.FL` namespace and load as deferred scripts from `index.html`:

| File | Responsibility |
| :--- | :--- |
| `index.html` | App shell, overlays, modals, and deferred script loader |
| `styles.css` | Light Atlas & Dark Slate CSS variables and responsive layout |
| `js/main.js` | Application bootstrap, map callbacks, and `requestAnimationFrame` loop |
| `js/sim.js` | Core aviation economics, scheduling, AI rivals, events, milestones, and `localStorage` saves |
| `js/ui.js` | Startup wizard, HUD, drawers, modals, FIDS board, and planners |
| `js/mapRenderer.js` | HTML5 Canvas map renderer, great-circle arcs, live flights, and optional raster tiles |
| `js/data.js` | Aircraft types, engine packages, directors, wave banks, FFP tiers, currencies, crises, and rivals |
| `js/airportsData.js` | 5,233 OurAirports records and traffic metadata |
| `js/worldGeo.js` | Embedded Natural Earth 1:50m country polygons for offline rendering |
| `js/aircraftArt.js` | Procedural SVG side-profiles for passenger airliners and freighters |
| `js/geo.js` | Spherical distance, projection, and great-circle interpolation helpers |
| `js/i18n.js` | Full `EN \| TR` localization strings and value formatters |
| `js/audio.js` | Optional Web Audio sound effects with mute toggle |

## Contribution Guidelines

1. **Stay zero-build & dependency-free.** Do not introduce bundlers, build steps, frameworks, or required external API keys.
2. **Keep changes focused.** One bug fix, feature, or documentation improvement per pull request makes review faster.
3. **Update both languages.** Whenever you add or modify visible UI text, update both `en` and `tr` entries in `js/i18n.js`.
4. **Verify both themes.** Confirm UI changes look crisp and maintain readable contrast in both **Light Atlas** and **Dark Slate** (`styles.css` custom properties).
5. **Preserve offline & save compatibility.** Keep the embedded Natural Earth vector fallback (`js/worldGeo.js`) working without network access, and avoid breaking existing `localStorage` saves when editing `js/sim.js`.
6. **Syntax-check all scripts before pushing:**

   ```bash
   for f in js/*.js; do node --check "$f"; done
   ```

7. **Test in a browser.** Reload the app over your local server, exercise your change, and check that the browser console shows zero uncaught errors.

## Pull Request Process

1. Fork the repository or create a branch off `main` (e.g., `feat/short-name`, `fix/short-name`, `docs/short-name`).
2. Make your changes and run the verification checks above.
3. Open a pull request against `main` and fill out the [Pull Request Template](PULL_REQUEST_TEMPLATE.md).
4. For visual or layout changes, include before/after screenshots covering **Light Atlas** and **Dark Slate**.

## Security & Accessibility

- To report a security vulnerability privately, please follow our [Security Policy](SECURITY.md) — **do not** open a public issue.
- To check supported environments, known limitations, or report an accessibility barrier, see our [Accessibility Statement](ACCESSIBILITY.md).
