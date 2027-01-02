# Contributing to SkyLine

Thank you for your interest in contributing to **SkyLine — Airline Operations Simulator**!

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Bug reports** — Report gameplay issues, UI glitches, economic anomalies, or save/load bugs using the [Bug Report template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=bug_report.yml).
- **Feature requests** — Suggest new aviation mechanics, aircraft models, or workflow improvements using the [Feature Request template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=feature_request.yml).
- **Accessibility improvements** — Report barriers using the [Accessibility Barrier template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=accessibility_report.yml) and review our [Accessibility statement](ACCESSIBILITY.md).
- **Localization (`EN | TR`)** — Improve English or Turkish copy and formatting in `src/i18n/i18n.ts`.
- **Balance, data accuracy & mod packs** — Suggest realistic tweaks to airport metadata, aircraft specs, engine packages, HSR corridors, or community JSON mod packs (`src/mods/modLoader.ts`).
- **Code & documentation PRs** — Fix bugs, improve performance, add tests, or polish documentation.

## Local Development Setup

SkyLine is a **100% static client-side web app** built with **TypeScript, React 19, Vite 6, native MapLibre GL v5, Web Workers, and PWA Service Worker** — no backend server or API keys required.

```bash
git clone https://github.com/Saricik/skyline-airline-sim.git
cd skyline-airline-sim
npm install
npm run dev
```

Open the local URL printed by Vite in your browser. Offline play is supported via the built-in PWA Service Worker in production builds (`npm run build && npm run preview`).

## Architecture Overview

| Path | Responsibility |
| :--- | :--- |
| `src/data/` | Static datasets (5,233 airports, lazy Natural Earth GeoJSON, 209 aircraft, 53 engines, 3-tier ecosystem seeder, HSR/slot metadata, historical eras) |
| `src/sim/` | Pure TypeScript simulation kernels, O(1) `SimIndexes`, economics, 24h timetable engine, slots/station investments/curfews, crisis policies, autonomous subsidiaries, rotations, MRO, accounting, alliances, contracts, cargo, airspace & IndexedDB persistence |
| `src/worker/` | Dedicated module Web Worker (`sim.worker.ts`), strict protocol (`protocol.ts`), and typed client wrapper (`workerClient.ts`) |
| `src/map/` | Native MapLibre GL v5 renderer (2D Atlas ↔ 3D Globe, `nativeLayers.ts`), Mobile Auto-LOD, and two-tap touch route drawing |
| `src/store/` | Zustand store (`useSimStore.ts`) with isolated clock slice and non-reactive flight buffer registries |
| `src/ui/` | React HUD, Command Palette, inspectors, SVG charts, virtualized drawers, and deep modals (`StartupWizard`, `RouteCreationModal`, `AirlineDossierModal`, `AirportFidsModal`, `SkipWeeksModal`, etc.) |
| `src/art/` | Parameterized SVG aircraft profiles, seatmaps (`aircraftArt.ts`) & 20 vector airline emblems (`airlineLogos.tsx`) |
| `src/audio/` | Procedural Web Audio SFX & opt-in ambience engine |
| `src/i18n/` | Full `EN \| TR` localization dictionary (877 keys/lang) & formatters |
| `src/mods/` | Runtime-validated JSON Mod Pack & Cabin Preset loader |
| `tests/` | 12 Vitest suites (84 tests) covering architecture, data/sim parity, telemetry, persistence, timetable, Phase 2–5 mechanics & playtest regressions |

## Contribution Guidelines

1. **Respect hard architectural invariants:**
   - `src/sim/*`, `src/data/*`, and `src/worker/*` must **never** import `react` or `react-dom` or reference legacy `window.FL`.
   - High-frequency aircraft movement (`Float32Array` flight buffers) must stay outside React/Zustand state.
   - Keep zero-backend static GitHub Pages compatibility (`base: './'`, URL-based module Web Workers).
2. **Keep changes focused.** One bug fix, feature, or documentation improvement per pull request makes review faster.
3. **Update both languages.** Whenever you add or modify visible UI text, update both `en` and `tr` entries in `src/i18n/i18n.ts`.
4. **Verify both themes and mobile ergonomics.** Confirm changes look crisp in both **Light Atlas** and **Dark Slate** and work cleanly with touch/mobile viewports (`<= 768px`, `100dvh`, safe-area insets).
5. **Preserve save & offline compatibility.** Keep IndexedDB multi-slot saves, legacy v3 `localStorage` migration, and the offline Natural Earth fallback working without network access.
6. **Run required checks before opening a PR:**

   ```bash
   npm run typecheck   # Must report 0 TypeScript errors
   npm test            # All Vitest suites must pass
   npm run build       # Must produce a clean production dist/ & PWA SW
   ```

7. **Test in a browser.** Check both desktop and mobile viewports and confirm zero uncaught console errors.

## Pull Request Process

1. Fork the repository or create a branch off `main` (e.g., `feat/short-name`, `fix/short-name`, `docs/short-name`).
2. Make your changes and run `npm run typecheck`, `npm test`, and `npm run build`.
3. Open a pull request against `main` and fill out the [Pull Request Template](PULL_REQUEST_TEMPLATE.md).
4. For visual or layout changes, include before/after screenshots covering **Light Atlas** and **Dark Slate**.

## Security & Accessibility

- To report a security vulnerability privately, please follow our [Security Policy](SECURITY.md) — **do not** open a public issue.
- To check supported environments, known limitations, or report an accessibility barrier, see our [Accessibility Statement](ACCESSIBILITY.md).
