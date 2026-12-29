<p align="center">
  <img src="assets/logo.svg" alt="SkyLine Logo" width="84" />
</p>

<h1 align="center">SkyLine</h1>

<p align="center">
  <strong>Airline Operations Simulator</strong><br />
  An instant, zero-install browser airline management &amp; operations simulator across <strong>Desktop, Tablet &amp; Mobile</strong> — powered by WebGL 2D/3D Globe rendering, a dedicated simulation Web Worker, real-world aviation economics, and offline-ready PWA support.
</p>

<p align="center">
  <a href="https://saricik.github.io/skyline-airline-sim/"><img src="https://img.shields.io/badge/Play%20Live-GitHub%20Pages-1d4f91?style=flat-square" alt="Play Live" /></a>
  <img src="https://img.shields.io/badge/Stack-TypeScript%20%C2%B7%20React%20%C2%B7%20WebGL%20%C2%B7%20Worker%20%C2%B7%20PWA-334155?style=flat-square" alt="Stack" />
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

### Living Global Ecosystem & 2D/3D WebGL Globe
- **5,233 real-world airports — zero ghost airports:** a **3-tier global ecosystem of 454 airlines and 37,981 scheduled routes** (112 Tier-1 global majors & cargo integrators, 260 Tier-2 country-by-country domestic/regional feeders, and 82 Tier-3 commuter/STOL operators) covers **100% of all 5,233 airports**.
- **Hybrid-LOD Web Worker engine:** runs all economic clearing, scheduling, and live position streaming off the main UI thread via transferable `Float32Array` buffers so the UI stays fluid at 30–60 FPS on desktop and mobile. Uncontested background domestic corridors clear in rolling 7-day batches to keep tick times fast.
- **2D Mercator Atlas ↔ 3D Globe:** built on **MapLibre GL JS v5** + **deck.gl** (`interleaved: true`) with capacity-weighted great-circle route arcs, live player & ambient global Tier-1/2/3 rival traffic, solar terminator, organic weather fronts, HSR corridors, airspace restriction detour arcs, and LOD-tiered airport markers with collision-filtered labels.
- **Per-airport live multi-carrier FIDS:** real Arrivals & Departures boards at any of the 5,233 airports across `Selected Airport`, `My Hubs`, and `My Airline Only`, showing Tier-1/2/3 livery badges, gate/stand occupancy, and live status.

### Demand, Catchment, HSR & Airport Slots
- **Geographic catchment basin self-routing:** pools O&amp;D across metro sibling groups (`IST/SAW`, `LHR/LGW/STN/LTN/LCY`, `JFK/EWR/LGA`, `HND/NRT`, etc.) using generalized door-to-door cost.
- **52 High-Speed Rail (HSR) corridors:** rail competition (`CDG-BRU`, `MAD-BCN`, `IST-ESB`, `HND-NGO`, `PEK-PVG`, and more) diverts short-haul air demand realistically, while island/water crossings remain unaffected.
- **Market Capture & Leakage diagnostics:** exact per-route conservation breakdown showing captured traffic (`Direct`, `Own-Hub Feed`, `Alliance`, `Contract`) vs. leaked traffic (`Non-Stop Rivals`, `1-Stop Rival Hubs`, `Sibling Catchment`, `High-Speed Rail`, `Priced Out / Spilled`).
- **24h hourly slot coordination & continuous MCT:** IATA **Level 1 / 2 / 3** slot classification, **80/20 use-it-or-lose-it** compliance, terminal contact-gate co-investment, and a 24h mirrored Arrivals/Departures Hub Bank histogram with continuous `45–90 min` MCT transfer utility.

### Fleet, Rotations, MRO & Cabins
- **209 aircraft variants (`550m` STOL to Super-Jumbos & Concorde):** preserves all 50 core models and adds 159 authentic STOL commuters (`BN-2 Islander`, `DHC-6 Twin Otter`, `Cessna 208B/408`, `ATR 42-600S`), steep-approach regional jets (`A318`, `Avro RJ`, `A220-100`, `E190-E2`), classics, ULCC high-density specs, trijets, quadjets, and freighters/P2F conversions.
- **53 aircraft-compatible engine packages across 16 groups:** strict per-variant `compatibleEngines[]` prevents cross-generation mismatches and models takeoff thrust &amp; hot-and-high elevation performance (`MEX`, `BOG`, `ADD`, `DEN`, `LPB`, `KTM`).
- **Parameterized SVG art & Livery Studio:** dedicated silhouettes for high/low-wing turboprops, T-tails, narrowbodies, twin widebodies, trijets, quadjets, double-deckers (`A380` / `747`), and supersonic deltas (`Concorde`), primary + secondary livery colors, 7 livery motifs (`stripe`, `wave`, `chevron`, `minimal`, `belly_paint`, `retro_cheatline`, `ribbon`), and top-down seatmaps supporting **First**, **Business**, **Euro-Business** (`EB` curtain divider), **Premium Economy** (`PE`), **Economy**, and **Freighter ULD** decks.
- **Multi-leg rotations, CCQ commonality & MRO:** closed `Triangle`, `Tag-On`, and `W-Pattern` rotations, **Fleet Groups** policy templates, **CCQ fleet commonality** (`-12%` to `+18%` maintenance/spares curve), secondary operating bases (`baseCode`), owned MRO hangars (`narrow`/`wide`), heavy `22,000 FH` **D-Checks**, 30-day **P2F freighter conversions**, and `2–5 day` hangar refit downtime.

### Alliances, Contracts, Cargo, Airspace & Finance
- **Full financial accounting:** `Daily P&amp;L`, monthly/quarterly **Income Statement** (`EBITDA`, `EBITDAR`, depreciation, interest, net income), and balanced **Balance Sheet** (`Assets === Liabilities + Equity`), dry lease terms (`6/12/24/48 mo`) with buyout/renewal, `AA`/`AAA` **Corporate Bonds**, fuel hedging, 12 FX currencies, and booking-curve RM policies (`Yield | Balanced | Load` + `0/2/5%` overbooking).
- **3 Dynamic Global Alliances:** `Starline Alliance`, `OneSky Global`, and `AeroTeam` with gateway-specific, OTP/brand-gated partner feed, physical rival fleets, and startup entrants.
- **7-region macro economy & 90-day forecast:** asynchronous regional business cycles, low-fare latent demand stimulation, scheduled mega-events visible 90 days ahead, and unscheduled operational shocks.
- **Contracts, subsidiaries & multi-class cargo:** **PSO/EAS** regional lifeline tenders, seasonal **Tour-Operator Charter Blocks**, **Corporate B2B RFPs**, launch marketing campaigns, regional/ULCC **Subsidiaries**, and multi-class cargo (**General Freight**, **Express/E-Commerce**, **Cold-Chain Pharma** with ULD Kit refits &amp; night-wave hub transshipment).
- **Bilateral air freedoms & airspace detours:** `1st–4th` freedoms, EU Single Aviation Market, **5th-Freedom permits** (plus optional `Open Skies Sandbox`), and active restriction zones with automatic waypoint detour arcs.

### Eras, Modding, Audio & Offline PWA
- **4 Historical Starting Eras:** `1970 · Classic Jet Age`, `1995 · Deregulation & Quadjet Peak`, `2010 · LCC Boom & Superjumbo Era`, and `2026 · Next-Gen Modern` with era-accurate OEM factory availability and used-market pools.
- **Open JSON Mod Pack Loader:** zero-backend, runtime-validated `.json` mod packs persisted in IndexedDB (`skyline_mods`) supporting custom airlines, aircraft, engines, airports, world rules, and `EN | TR` overrides — plus shareable **Cabin Preset JSON** export/import.
- **IndexedDB multi-slot persistence:** 5 career slots + autosave, automatic migration from legacy `localStorage['skyline_airline_sim_v3']`, and 1-click portable `.skyline.gz` gzip export/import.
- **Procedural Web Audio & Ambience:** zero-asset PA chimes, split-flap FIDS flips, OEM delivery chords, crisis chimes, and opt-in terminal/cockpit ambience with independent SFX &amp; ambience volume sliders.
- **Installable PWA & Mobile First:** offline caching via Service Worker, `100dvh` &amp; `env(safe-area-inset-*)` layout, responsive Bottom Tab Bar, 3-snap draggable bottom sheets (`peek` / `half` / `full`), and **Mobile Auto-LOD**.

---

## Aircraft Fleet &amp; Propulsion

| Scale Metric | Count | Highlights |
| :--- | :---: | :--- |
| **Total Aircraft Variants** | **209** | 50 legacy preserved verbatim + 159 Phase 2 variants (`550m` STOL to `615Y` A380 &amp; Concorde) |
| **Engine Packages** | **53** | 16 propulsion groups w/ `thrustMult`, `hotHighRating`, strict `compatibleEngines[]` |
| **Airports Covered** | **5,233** | 100% covered (0 ghost airports), IATA Level 1/2/3 slot classification |
| **Global Airlines / Routes** | **454 / 37,981** | 112 Tier-1 (incl. 12 cargo integrators), 260 Tier-2 feeders, 82 Tier-3 STOL |
| **HSR Corridors** | **52** | Realistic `<750 km` rail competition in Europe, Turkey, Asia &amp; North America |
| **Historical Eras** | **4** | `1970`, `1995`, `2010`, `2026` |
| **Localization Keys** | **712 / lang** | Full English (`EN`) &amp; Turkish (`TR`) parity |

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
npm test            # Vitest unit, parity, ecosystem & persistence suite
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
| `src/sim/` | Pure TS simulation kernels (zero React/DOM): `geo.ts`, `types.ts`, `indexes.ts` (O(1) `SimIndexes`), `cabin.ts`, `turnaround.ts`, `crew.ts`, `demand.ts`, `telemetry.ts`, `performance.ts`, `itinerary.ts`, `slots.ts`, `rotations.ts`, `mro.ts`, `accounting.ts`, `alliances.ts`, `worldEconomy.ts`, `contracts.ts`, `subsidiaries.ts`, `cargo.ts`, `airspace.ts`, `ecosystem.ts`, `persistence.ts`, `simEngine.ts` |
| `src/worker/` | Dedicated module Web Worker (`sim.worker.ts`), strict discriminated message protocol (`protocol.ts`), typed main-thread wrapper (`workerClient.ts`) streaming transferable `Float32Array` flight buffers |
| `src/map/` | MapLibre GL v5 + deck.gl overlay (`MapViewport.tsx`, `MapControls.tsx`, `mobileLod.ts`, `mapStyles.ts`) and GPU layers (`RouteArcLayer`, `AirportLayer`, `LiveFlightLayer`, `RivalTrafficLayer`, `CatchmentLayer`, `AirspaceLayer`, `OverlayLayers`) |
| `src/store/` | Zustand store (`useSimStore.ts`) with isolated `clock` slice and non-reactive imperative flight buffer registries |
| `src/ui/` | React HUD (`TopCommandBar`, `NavBar`, `CommandPalette`, `NewsTicker`), `CrisisInbox`, inspectors (`AirportInspector`, `FlightInspector`, `MarketLeakagePanel`), charts (`HubBankHistogram`), `WorldFeed`, 8 virtualized drawers (`src/ui/drawers/*`), and deep modals (`src/ui/modals/*`) |
| `src/art/` | Parameterized SVG aircraft silhouettes &amp; multi-class/double-deck/freighter seatmaps (`aircraftArt.ts`) |
| `src/audio/` | Procedural Web Audio SFX &amp; opt-in ambience engine (`soundEngine.ts`) |
| `src/i18n/` | 712-key `EN \| TR` dictionary &amp; value formatters (`i18n.ts`) |
| `src/mods/` | Runtime-validated JSON Mod Pack &amp; Cabin Preset loader (`modLoader.ts`) |
| `tests/` | Vitest architecture, data parity, simulation parity, telemetry, persistence, Phase 2 &amp; Phase 3 test suites |
| `public/` | PWA manifest &amp; icon set (`manifest.webmanifest`, `icons/*`) |

</details>

---

## Data &amp; Open-Source Attributions

| Source | Usage | License / Notes |
| :--- | :--- | :--- |
| [MapLibre GL JS](https://maplibre.org/) | Interactive WebGL 2D Mercator &amp; 3D Globe engine | BSD-3-Clause |
| [deck.gl](https://deck.gl/) | GPU-accelerated arcs, live flights, airports &amp; overlays | MIT |
| [OurAirports](https://ourairports.com/) | 5,233 airport &amp; runway dataset | Public Domain |
| [Natural Earth](https://www.naturalearthdata.com/) 1:50m | Offline vector country coastlines &amp; borders | Public Domain |
| DHMİ (2024) &amp; ACI World | Passenger volume &amp; traffic tier baselines | Approximated for simulation balance |
| Esri World Topo &amp; Gray Canvas | Optional zero-API-key online raster basemap tiles | Offline Natural Earth vector fallback built in |

---

## License

Released under the [MIT License](LICENSE).

---

> **AI Development Disclosure:** This project was designed, coded, and iterated with AI assistance (Google DeepMind / Antigravity coding agent). Human direction defined the concept, feature requirements, visual direction, and playtesting feedback.
