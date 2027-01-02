<p align="center">
  <img src="assets/logo.png" alt="SkyLine Logo" width="108" />
</p>

<h1 align="center">SkyLine</h1>

<p align="center">
  <strong>Airline Operations Simulator</strong><br />
  An instant, zero-install browser airline management &amp; operations simulator across <strong>Desktop, Tablet &amp; Mobile</strong> — powered by native MapLibre GL v5 2D/3D Globe rendering, a dedicated simulation Web Worker, real-world aviation economics, and offline-ready PWA support.
</p>

<p align="center">
  <a href="https://saricik.github.io/skyline-airline-sim/"><img src="https://img.shields.io/badge/Play%20Live-GitHub%20Pages-0e7490?style=flat-square" alt="Play Live" /></a>
  <img src="https://img.shields.io/badge/Stack-TypeScript%20%C2%B7%20React%20%C2%B7%20MapLibre%20v5%20%C2%B7%20Worker%20%C2%B7%20PWA-0d1627?style=flat-square" alt="Stack" />
  <img src="https://img.shields.io/badge/Airports-5%2C233%20Real--World-0f766e?style=flat-square" alt="Airports" />
  <img src="https://img.shields.io/badge/Ecosystem-454%20Airlines%20%C2%B7%2037%2C981%20Routes-1e40af?style=flat-square" alt="Ecosystem" />
  <img src="https://img.shields.io/badge/Languages-EN%20%7C%20TR-475569?style=flat-square" alt="Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1c7c54?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="https://saricik.github.io/skyline-airline-sim/">Play Live</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#aircraft-fleet--propulsion">Aircraft Fleet</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#project-structure">Architecture</a>
</p>

---

## Screenshots

| Light Atlas | Dark Slate |
| :---: | :---: |
| ![SkyLine Light Atlas — Active Routes & Profitability](assets/screenshot-light.png) | ![SkyLine Dark Slate — Fleet & Rotations](assets/screenshot-dark.png) |
| Interactive route network, profitability & live traffic | Fleet management, custom liveries & dark operations view |

---

## Features

### Airline Identity, Business Models & Autonomous Subsidiaries
- **4 Airline Business Models at startup:** launch as **Full-Service / Premium**, **Low-Cost (ULCC)**, **Regional Feeder**, or **Dedicated Cargo**, each shaping starting capital, cabin layout, cost base, yield elasticity, and initial fleet.
- **20 custom vector Airline Emblems & Livery Studio:** pick from 20 bespoke geometric SVG emblems, primary + secondary livery colors, and 7 livery motifs (`stripe`, `wave`, `chevron`, `minimal`, `belly_paint`, `retro_cheatline`, `ribbon`) reflected across the HUD badge, subsidiaries, and aircraft tail liveries — plus a 1-click **Random Global** starter generator.
- **Autonomous Subsidiary AOCs (5 archetypes):** establish `ULCC`, `Premium`, `Regional Feeder`, `Leisure Charter`, or `Cargo Express` subsidiaries at any hub. You define the routes; the subsidiary AI autonomously leases/buys compatible aircraft, adjusts daily frequencies and fares, pays dividends, and feeds connecting passengers into your parent hubs.

### Living Global Ecosystem & Native 2D/3D WebGL Globe
- **5,233 real-world airports — zero ghost airports:** a **3-tier global ecosystem of 454 airlines and 37,981 scheduled routes** (112 Tier-1 global majors & cargo integrators, 260 Tier-2 country-by-country domestic/regional feeders, and 82 Tier-3 commuter/STOL operators) covers **100% of all 5,233 airports**.
- **454-Carrier Intelligence Dossier:** click any AI airline anywhere in the World, Airport Inspector, or FIDS to inspect its business model, alliance, hubs, active routes, fleet composition, and financial standing.
- **Native MapLibre GL JS v5 (2D Terrain Atlas ↔ 3D Globe):** smooth 2D geographic terrain default and glitch-free 3D Globe projection with capacity-weighted great-circle route arcs, live player & rival aircraft traffic, solar terminator, organic weather fronts, HSR corridors, airspace detour arcs, and LOD-tiered airport markers.
- **Hybrid-LOD Web Worker engine:** runs all economic clearing, scheduling, chunked multi-week fast-forward (`Skip Weeks`), and live position streaming off the main UI thread via transferable `Float32Array` buffers.
- **Per-airport live multi-carrier FIDS:** real Arrivals & Departures boards at any of the 5,233 airports across `Selected Airport`, `My Hubs`, and `My Airline Only`, showing Tier-1/2/3 badges, gate/stand occupancy, and live status.

### 24h Timetable Studio, Slots, Station Investments & Curfews
- **24h Visual Route & Timetable Studio:** inspect every eligible aircraft in your fleet on a single screen, schedule exact `HH:MM` departures (including night/red-eye operations) with strict zero-overlap circular 24h validation, preview net profit deltas across routes, and configure **Seasonal Demand Profiles** (`Flat`, `Summer Peak`, `Winter Peak`).
- **IATA Level-3 Slot Scarcity & Secondary Market:** realistic peak-hour slot scarcity at congested Level-3 hubs, high-cost Secondary Slot Market trades, 4-week **80/20 use-it-or-lose-it** slot reclamation, **Contact Gate vs. Remote Stand** turnaround/satisfaction physics, and a 24h mirrored Hub Bank histogram with continuous `45–90 min` MCT transfer utility.
- **5 Airport Station Investments:** invest in `Self Check-In`, `Fast GSE / De-Icing`, `Cargo & Cold-Chain`, `Dedicated Contact Gates`, and `VIP Lounge` at any served airport for realistic turnaround, OTP, pax satisfaction, and cargo yield gains.
- **Airport Night Noise Curfews:** 12 major curfew-regulated hubs (`23:00–05:30` local) enforce night noise surcharges and curfew notices directly in the Timetable Studio and daily P&amp;L.
- **Catchment basins, 52 HSR corridors & Leakage diagnostics:** metro sibling catchment pooling (`IST/SAW`, `LHR/LGW/STN/LTN/LCY`, `JFK/EWR/LGA`, `HND/NRT`, etc.), realistic `<750 km` rail competition (`CDG-BRU`, `MAD-BCN`, `IST-ESB`, `HND-NGO`, `PEK-PVG`, etc.), and per-route Market Capture vs. Leakage breakdowns.

### Fleet, Rotations, MRO, Crisis Playbook & Finance
- **209 aircraft variants (`550m` STOL to Super-Jumbos & Concorde) & 53 engine packages:** strict per-variant `compatibleEngines[]`, takeoff thrust &amp; hot-and-high performance (`MEX`, `BOG`, `ADD`, `DEN`, `LPB`, `KTM`), and a **3-Aircraft Side-by-Side Comparison** table in the Market drawer.
- **Parameterized SVG art & Cabin Configurator:** silhouettes for high/low-wing turboprops, T-tails, narrowbodies, twin widebodies, trijets, quadjets, double-deckers (`A380` / `747`), and supersonic deltas (`Concorde`), plus top-down seatmaps supporting **First**, **Business**, **Euro-Business** (`EB`), **Premium Economy** (`PE`), **Economy**, and **Freighter ULD** decks.
- **Multi-leg rotations, CCQ commonality & MRO:** closed `Triangle`, `Tag-On`, and `W-Pattern` rotations, **Fleet Groups** policy templates, **CCQ fleet commonality**, secondary operating bases, owned MRO hangars, `22,000 FH` **D-Checks**, and 30-day **P2F freighter conversions**.
- **Background Crisis Management Playbook:** non-blocking operational crises resolved automatically in the background according to your customizable policy presets (`Ops → Crisis Management`, defaulting to Balanced) with a full resolution history log.
- **Full financial accounting, alliances & contracts:** `Daily P&amp;L`, Income Statement (`EBITDA`, `EBITDAR`), balanced **Balance Sheet** (`Assets === Liabilities + Equity`), dry leases (`6/12/24/48 mo`), `AA`/`AAA` **Corporate Bonds**, fuel hedging, 12 FX currencies, 3 Global Alliances (`Starline Alliance`, `OneSky Global`, `AeroTeam`), **PSO/EAS** tenders, **Tour-Operator Charter Blocks**, **Corporate B2B RFPs**, multi-class cargo, and bilateral air freedoms / airspace detours.

### Eras, Modding, Audio & Offline PWA
- **4 Historical Starting Eras:** `1970 · Classic Jet Age`, `1995 · Deregulation & Quadjet Peak`, `2010 · LCC Boom & Superjumbo Era`, and `2026 · Next-Gen Modern`.
- **Open JSON Mod Pack Loader:** runtime-validated `.json` mod packs persisted in IndexedDB (`skyline_mods`) plus shareable **Cabin Preset JSON** export/import.
- **IndexedDB multi-slot persistence:** 5 career slots + autosave, legacy v3 `localStorage` migration, and 1-click portable `.skyline.gz` gzip export/import.
- **Procedural Web Audio & Installable Offline PWA:** zero-asset PA chimes, FIDS clicks, opt-in ambience, Service Worker offline caching, `100dvh` safe-area layout, draggable 3-snap mobile bottom sheets, and **Mobile Auto-LOD**.

---

## Aircraft Fleet &amp; Propulsion

| Scale Metric | Count | Highlights |
| :--- | :---: | :--- |
| **Total Aircraft Variants** | **209** | 50 core models + 159 regional, STOL (`550m`), ULCC, classic, trijet, quadjet &amp; freighter variants |
| **Engine Packages** | **53** | 16 propulsion groups w/ `thrustMult`, `hotHighRating`, strict `compatibleEngines[]` |
| **Airports Covered** | **5,233** | 100% covered (0 ghost airports), IATA Level 1/2/3 slots &amp; 12 curfew hubs |
| **Global Airlines / Routes** | **454 / 37,981** | 112 Tier-1 (incl. 12 cargo integrators), 260 Tier-2 feeders, 82 Tier-3 STOL |
| **Business Models / Subsidiaries** | **4 / 5** | Full-Service, ULCC, Regional, Cargo + 5 autonomous subsidiary archetypes |
| **Custom Vector Emblems** | **20** | Geometric SVG emblems rendered in HUD, Brand Studio, subsidiaries &amp; tail liveries |
| **HSR Corridors** | **52** | Realistic `<750 km` rail competition in Europe, Turkey, Asia &amp; North America |
| **Historical Eras** | **4** | `1970`, `1995`, `2010`, `2026` |
| **Localization Keys** | **877 / lang** | Full English (`EN`) &amp; Turkish (`TR`) parity |

---

## Quick Start

### Play Online (Zero Install)
Open **[saricik.github.io/skyline-airline-sim](https://saricik.github.io/skyline-airline-sim/)** in any modern desktop, tablet, or mobile browser — no account or backend required. Use your browser's **Add to Home Screen / Install App** option to play offline via the built-in **PWA Service Worker**.

### Run Locally
```bash
git clone https://github.com/Saricik/skyline-airline-sim.git
cd skyline-airline-sim
npm install
npm run dev
```

### Verification &amp; Production Build
```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm test            # Vitest suite (12 files, 84 tests)
npm run build       # Production Vite bundle + PWA service worker into dist/
npm run preview     # Preview dist/ locally
```

---

## Controls

### Desktop Keyboard &amp; Mouse
| Action | Control |
| :--- | :--- |
| Pan / zoom map | `Drag` / `Scroll` |
| Pause / resume simulation | `Space` |
| Adjust simulation speed (`1x`–`30x`) | `1` – `4` |
| Toggle `2D Atlas ↔ 3D Globe` projection | `G` |
| Toggle Route Draw Mode (`Shift + Drag` also works) | `D` |
| Open Live Multi-Carrier FIDS Board | `F` |
| Open Global Command Palette / Airport Search | `/` or `Ctrl+K` (`Cmd+K`) |
| Inspect airport, live flight, or route | Click marker, aircraft icon, or route arc |
| Cancel draw mode / close active modal | `Esc` |

### Mobile &amp; Tablet Touch Controls
| Action | Gesture |
| :--- | :--- |
| Pan / zoom / rotate 3D globe | Single-finger drag / pinch-zoom |
| Draw route between two airports | Tap **Draw Mode** → tap Origin → confirm preview pill → tap Destination |
| Resize inspector / management drawer | Drag the bottom-sheet handle (`peek 22%` / `half 52%` / `full 88%`) |
| Switch primary tabs | Bottom Tab Bar (`Routes`, `Fleet`, `Ops`, `Gantt`, `Market`, `Finance`, `World`, `Brand`) |

---

## Project Structure

Strict separation between pure simulation/data logic (`src/sim/`, `src/data/`, `src/worker/`) and the React/WebGL presentation layer (`src/ui/`, `src/map/`).

<details>
<summary>View architecture layout</summary>

| Path | Responsibility |
| :--- | :--- |
| `src/data/` | Strict types (`types.ts`), 5,233 airports (`airports.raw.ts`), lazy Natural Earth GeoJSON (`worldGeo.raw.ts`), 209 aircraft (`aircraft.ts`), 53 engines (`engines.ts`), 3-tier ecosystem seeder (`carriers.seed.ts`), HSR/slot/hub metadata (`worldData.ts`), historical eras (`eras/eras.ts`) |
| `src/sim/` | Pure TS simulation kernels (zero React/DOM): `geo.ts`, `types.ts`, `indexes.ts`, `cabin.ts`, `turnaround.ts`, `crew.ts`, `demand.ts`, `telemetry.ts`, `performance.ts`, `itinerary.ts`, `slots.ts`, `stationInvestments.ts`, `curfew.ts`, `timetable.ts`, `crisisPolicy.ts`, `rotations.ts`, `mro.ts`, `accounting.ts`, `alliances.ts`, `worldEconomy.ts`, `contracts.ts`, `subsidiaries.ts`, `cargo.ts`, `airspace.ts`, `ecosystem.ts`, `persistence.ts`, `simEngine.ts` |
| `src/worker/` | Dedicated module Web Worker (`sim.worker.ts`), strict discriminated message protocol (`protocol.ts`), typed main-thread wrapper (`workerClient.ts`) streaming transferable `Float32Array` flight buffers |
| `src/map/` | Native MapLibre GL v5 2D/3D Globe renderer (`MapViewport.tsx`, `nativeLayers.ts`, `MapControls.tsx`, `mobileLod.ts`, `mapStyles.ts`) with automatic offline Canvas fallback |
| `src/store/` | Zustand store (`useSimStore.ts`) with isolated `clock` slice and non-reactive imperative flight buffer registries |
| `src/ui/` | React HUD (`TopCommandBar`, `NavBar`, `CommandPalette`, `NewsTicker`), inspectors (`AirportInspector`, `FlightInspector`, `MarketLeakagePanel`), charts (`HubBankHistogram`), `WorldFeed`, 8 virtualized drawers (`src/ui/drawers/*`), and deep modals (`StartupWizard`, `RouteCreationModal`, `AirlineDossierModal`, `AirportFidsModal`, `SkipWeeksModal`, `CabinModal`, `FareModal`, `RouteAnalysisModal`, `SaveManagerModal`) |
| `src/art/` | Parameterized SVG aircraft silhouettes &amp; seatmaps (`aircraftArt.ts`) and 20 vector airline emblems (`airlineLogos.tsx`) |
| `src/audio/` | Procedural Web Audio SFX &amp; opt-in ambience engine (`soundEngine.ts`) |
| `src/i18n/` | 877-key `EN \| TR` dictionary &amp; value formatters (`i18n.ts`) |
| `src/mods/` | Runtime-validated JSON Mod Pack &amp; Cabin Preset loader (`modLoader.ts`) |
| `tests/` | 12 Vitest suites (84 tests): architecture, data/sim parity, telemetry, persistence, Phase 2–5 mechanics, timetable &amp; playtest regressions |
| `public/` | PWA manifest, favicon &amp; PNG icon set (`manifest.webmanifest`, `favicon.ico`, `icons/*`) |

</details>

---

## Data &amp; Open-Source Attributions

| Source | Usage | License / Notes |
| :--- | :--- | :--- |
| [MapLibre GL JS](https://maplibre.org/) | Native WebGL 2D Mercator &amp; 3D Globe engine | BSD-3-Clause |
| [OurAirports](https://ourairports.com/) | 5,233 airport &amp; runway dataset | Public Domain |
| [Natural Earth](https://www.naturalearthdata.com/) 1:50m | Offline vector country coastlines &amp; borders | Public Domain |
| DHMİ (2024) &amp; ACI World | Passenger volume &amp; traffic tier baselines | Approximated for simulation balance |
| Esri World Topo &amp; Gray Canvas | Optional zero-API-key online raster basemap tiles | Offline Natural Earth vector fallback built in |

---

## Community &amp; Policies

- [Contributing Guide](.github/CONTRIBUTING.md)
- [Code of Conduct](.github/CODE_OF_CONDUCT.md)
- [Security Policy](.github/SECURITY.md)
- [Accessibility Statement](.github/ACCESSIBILITY.md)
- [MIT License](LICENSE)

---

> **AI Development Disclosure:** This project was designed, coded, and iterated with AI assistance (Google DeepMind / Antigravity coding agent). Human direction defined the concept, feature requirements, visual direction, and playtesting feedback.
