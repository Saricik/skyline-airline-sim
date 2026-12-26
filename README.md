<p align="center">
  <img src="assets/logo.svg" alt="SkyLine Logo" width="84" />
</p>

<h1 align="center">SkyLine</h1>

<p align="center">
  <strong>Airline Operations Simulator</strong><br />
  A zero-build, browser-based airline management and operations simulator powered by real-world airport geography and aviation economics.
</p>

<p align="center">
  <a href="https://saricik.github.io/skyline-airline-sim/"><img src="https://img.shields.io/badge/Play%20Live-GitHub%20Pages-1d4f91?style=flat-square" alt="Play Live" /></a>
  <img src="https://img.shields.io/badge/Stack-HTML%20%C2%B7%20CSS%20%C2%B7%20Vanilla%20JS-334155?style=flat-square" alt="Stack" />
  <img src="https://img.shields.io/badge/Airports-5%2C233%20Real--World-0f766e?style=flat-square" alt="Airports" />
  <img src="https://img.shields.io/badge/Languages-EN%20%7C%20TR-475569?style=flat-square" alt="Languages" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1c7c54?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="https://saricik.github.io/skyline-airline-sim/">Play Live</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#aircraft-fleet">Aircraft Fleet</a> ·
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

### World & Route Network
- **5,233 real-world airports** classified into three traffic tiers (`High` / `Medium` / `Low`) informed by real passenger statistics (including DHMİ 2024 Türkiye data and major ACI global hubs).
- **Interactive route drawing & Opportunity Scanner:** draw routes directly on the map with **Draw Route** or `Shift + Drag`, or scan top profitable unserved passenger and cargo corridors in one click.
- **Detailed profitability waterfall:** tracks economy, business, and first-class fares, belly and main-deck cargo, ancillary revenue, climb and cruise fuel burn, airport and slot fees, ATC overflight charges, and cold-weather de-icing.
- **Hub infrastructure & wave banking:** manages station entry fees, contact gates (jet bridges) vs. remote stands, 4-bank **Hub Wave Banking** (`Morning` / `Midday` / `Evening` / `Night`) for synchronized connecting feed, and night curfew penalties on restricted hubs.

### Fleet, Cabins & Acquisition
- **50 aircraft types** (`39` passenger + `11` dedicated freighters; `23` Airbus, `24` Boeing, `3` regional) featuring custom vector side-profiles (including sharklets, split scimitars, and raked wingtips), windowless freighter liveries, dual-deck A380 & 747-8I seating, manufacturer filter & live search, and top-down cabin / main-deck ULD cargo layouts.
- **Cabin & service configuration:** balance `paxPerLav` lavatory/galley ratios alongside seat pitch, Wi-Fi, IFE, in-seat power, catering, and baggage tiers using distance-based auto-templates, saved custom templates, and full refit costs.
- **24 aircraft-compatible engine packages:** `8` propulsion groups (`turboprop`, `regional_jet`, `narrow_airbus`, `narrow_boeing`, `wide_airbus`, `wide_boeing`, `cargo_narrow`, `cargo_wide`) with `3` options each trading off fuel burn, maintenance, noise, and acquisition price.
- **Flexible acquisition & financing:** purchase through the **OEM Orderbook** (15% deposits, bulk discounts, and delivery backlogs), pick up airframes on the used market, dry-lease, wet-lease, or unlock instant liquidity via **Sale-Leaseback**.

### Operations, Rivals & Finance
- **Up to 100 AI competitors** spanning regional operators to global mega-carriers (`4–95` routes each), with dynamic pricing, price wars, airport congestion, and rival bankruptcies that liquidate distressed aircraft onto the used market.
- **Operations Center & C-Suite Directors:** EASA FTL crew rest and relief-crew swap planning, scheduled A-Check / C-Check maintenance, station ground handling tiers, Interline / Codeshare agreements, and 4 hireable directors (`VP Pricing`, `VP Maintenance`, `VP Operations`, `VP Fuel`).
- **Strategy, telemetry & progression:** 4-tier **Frequent Flyer Program (FFP)**, bulk maintenance/refit/fare tools, fleet-wide Gantt timeline, live FIDS departure board and flight telemetry card, fuel hedging, 12 FX currencies, 5 crisis cards and 6 regional events, 7 career milestones, and day-by-day `Skip Weeks` simulation (`1–24` weeks).

### Interface & Accessibility
- **Themes & localization:** switch instantly between **Light Atlas** and **Dark Slate** themes and between **English** and **Turkish** (`EN | TR`).
- **Online tiles with offline fallback:** optional zero-API-key Esri basemap layers backed by built-in Natural Earth 1:50m vector coastlines so the map renders even offline.
- **Zero backend persistence:** saves your airline automatically in browser `localStorage`.

---

## Aircraft Fleet

| Category | Models | Capacity | Max Range |
| :--- | :---: | :---: | :---: |
| **Regional** | 5 | 72–145 seats | 6,700 km |
| **Narrowbody** | 16 | 143–228 seats | 8,700 km |
| **Widebody** | 18 | 240–525 seats | 18,000 km |
| **Freighter** | 11 | 21.0–137.7 t cargo | 9,200 km |

<details>
<summary>Full 50-aircraft specification table</summary>

| Model | Category | Max Seats | Cargo | Range | Cabin Layout |
| :--- | :--- | :---: | :---: | :---: | :---: |
| ATR 72-600 | Regional | 72 | 1.2 t | 1,528 km | `2-2` |
| Bombardier CRJ-900 | Regional | 90 | 1.8 t | 2,876 km | `2-2` |
| Embraer E195-E2 | Regional | 132 | 2.5 t | 4,815 km | `2-2` |
| Airbus A220-100 | Regional | 120 | 2.4 t | 6,700 km | `2-3` |
| Airbus A220-300 | Regional | 145 | 3.0 t | 6,297 km | `2-3` |
| Airbus A319ceo | Narrowbody | 144 | 2.8 t | 6,400 km | `3-3` |
| Airbus A319neo | Narrowbody | 144 | 3.0 t | 6,850 km | `3-3` |
| Boeing 737-700 | Narrowbody | 143 | 2.7 t | 5,570 km | `3-3` |
| Boeing 737 MAX 7 | Narrowbody | 153 | 3.1 t | 7,040 km | `3-3` |
| Airbus A320ceo | Narrowbody | 180 | 3.5 t | 5,700 km | `3-3` |
| Boeing 737-800 | Narrowbody | 189 | 3.4 t | 5,436 km | `3-3` |
| Airbus A320neo | Narrowbody | 186 | 3.7 t | 6,300 km | `3-3` |
| Boeing 737 MAX 8 | Narrowbody | 189 | 3.6 t | 6,570 km | `3-3` |
| Boeing 757-200 | Narrowbody | 200 | 4.8 t | 7,222 km | `3-3` |
| Boeing 737-900ER | Narrowbody | 215 | 3.8 t | 5,460 km | `3-3` |
| Boeing 737 MAX 9 | Narrowbody | 210 | 3.9 t | 6,570 km | `3-3` |
| Airbus A321ceo | Narrowbody | 220 | 4.1 t | 5,600 km | `3-3` |
| Airbus A321neo | Narrowbody | 220 | 4.3 t | 6,500 km | `3-3` |
| Airbus A321LR | Narrowbody | 206 | 4.2 t | 7,400 km | `3-3` |
| Boeing 737 MAX 10 | Narrowbody | 228 | 4.2 t | 5,740 km | `3-3` |
| Airbus A321XLR | Narrowbody | 220 | 4.4 t | 8,700 km | `3-3` |
| Boeing 787-8 Dreamliner | Widebody | 248 | 14.0 t | 13,530 km | `3-3-3` |
| Airbus A330-800neo | Widebody | 257 | 13.5 t | 15,094 km | `2-4-2` |
| Airbus A330-200 | Widebody | 260 | 14.5 t | 13,450 km | `2-4-2` |
| Boeing 767-300ER | Widebody | 269 | 13.8 t | 11,070 km | `2-3-2` |
| Airbus A330-300 | Widebody | 300 | 16.0 t | 11,750 km | `2-4-2` |
| Airbus A330-900neo | Widebody | 300 | 15.0 t | 13,334 km | `2-4-2` |
| Boeing 787-9 Dreamliner | Widebody | 296 | 16.0 t | 14,140 km | `3-3-3` |
| Boeing 777-200ER | Widebody | 314 | 18.5 t | 13,080 km | `3-4-3` |
| Boeing 777-200LR | Widebody | 317 | 19.0 t | 15,843 km | `3-4-3` |
| Airbus A350-900ULR | Widebody | 240 | 14.5 t | 18,000 km | `3-3-3` |
| Airbus A350-900 | Widebody | 325 | 18.0 t | 15,000 km | `3-3-3` |
| Boeing 787-10 | Widebody | 336 | 17.5 t | 11,730 km | `3-3-3` |
| Airbus A350-1000 | Widebody | 380 | 21.0 t | 16,100 km | `3-3-3` |
| Boeing 777-300ER | Widebody | 386 | 22.0 t | 13,649 km | `3-4-3` |
| Boeing 777-8 | Widebody | 395 | 22.5 t | 16,190 km | `3-4-3` |
| Boeing 777-9 | Widebody | 426 | 24.0 t | 13,510 km | `3-4-3` |
| Boeing 747-8I | Widebody | 467 | 19.5 t | 14,320 km | `3-4-3 / 2-2` |
| Airbus A380-800 | Widebody | 525 | 15.0 t | 14,800 km | `3-4-3 / 2-4-2` |
| Airbus A320P2F | Freighter | — | 21.0 t | 3,400 km | `CARGO` |
| Boeing 737-800BCF | Freighter | — | 23.9 t | 3,750 km | `CARGO` |
| Airbus A321P2F | Freighter | — | 27.9 t | 3,700 km | `CARGO` |
| Boeing 757-200PCF | Freighter | — | 32.6 t | 5,834 km | `CARGO` |
| Boeing 767-300F | Freighter | — | 52.5 t | 6,025 km | `CARGO` |
| Airbus A330-300P2F | Freighter | — | 61.0 t | 6,600 km | `CARGO` |
| Airbus A330-200F | Freighter | — | 65.0 t | 7,400 km | `CARGO` |
| Boeing 777F | Freighter | — | 102.0 t | 9,200 km | `CARGO` |
| Airbus A350F | Freighter | — | 111.0 t | 8,700 km | `CARGO` |
| Boeing 777-8F | Freighter | — | 118.2 t | 8,167 km | `CARGO` |
| Boeing 747-8F | Freighter | — | 137.7 t | 7,630 km | `CARGO` |

</details>

---

## Quick Start

### Play Online
Open **[saricik.github.io/skyline-airline-sim](https://saricik.github.io/skyline-airline-sim/)** in any modern browser. No installation, account, or backend is required — progress saves automatically in `localStorage`.

### Run Locally
```bash
git clone https://github.com/Saricik/skyline-airline-sim.git
cd skyline-airline-sim
python3 -m http.server 8080
```
Then open `http://localhost:8080` in your browser. Because SkyLine uses zero-build static scripts, opening `index.html` directly via `file://` also works offline.

---

## Controls

| Action | Control |
| :--- | :--- |
| Pan / zoom map | `Drag` / `Scroll` |
| Draw route between two airports | `Shift + Drag` or **Draw Route** |
| Inspect airport, live flight, or route | Click marker, aircraft icon, or route arc |
| Cancel active route drawing | `Esc` |

---

## Project Structure

Pure static HTML, CSS, and deferred JavaScript modules under the `window.FL` namespace — no bundler, framework, or external runtime dependencies.

<details>
<summary>View file layout</summary>

| File | Responsibility |
| :--- | :--- |
| `index.html` | App shell, overlays, modals, and deferred script loader |
| `styles.css` | Light Atlas & Dark Slate design tokens and responsive layout |
| `js/main.js` | Bootstrap, map callbacks, and `requestAnimationFrame` simulation loop |
| `js/sim.js` | Core aviation economics, scheduling, rivals AI, events, milestones, and saves |
| `js/ui.js` | Startup wizard, HUD, drawers, modals, FIDS board, and cabin/route planners |
| `js/mapRenderer.js` | HTML5 Canvas map renderer, great-circle arcs, live flights, and raster tiles |
| `js/data.js` | Aircraft types, engines, directors, waves, FFP tiers, currencies, crises, and rivals |
| `js/airportsData.js` | 5,233 OurAirports records with coordinates, runway lengths, and traffic metadata |
| `js/worldGeo.js` | Embedded Natural Earth 1:50m country polygons for offline vector rendering |
| `js/aircraftArt.js` | Procedural SVG side-profiles for passenger airliners and freighters |
| `js/geo.js` | Spherical distance, projection, and great-circle interpolation helpers |
| `js/i18n.js` | Full `EN \| TR` localization strings and money/distance/date formatters |
| `js/audio.js` | Optional Web Audio UI chimes, snaps, and milestone feedback |

</details>

---

## Data & Map Attributions

| Source | Usage | License / Notes |
| :--- | :--- | :--- |
| [OurAirports](https://ourairports.com/) | Airport & runway dataset | Public Domain |
| [Natural Earth](https://www.naturalearthdata.com/) 1:50m | Country coastlines & vector borders | Public Domain |
| DHMİ (2024) & ACI World | Passenger volume & traffic tier baselines | Approximated for simulation balance |
| Esri World Topo & Gray Canvas | Optional online raster basemap tiles | Offline vector fallback built in |

---

## License

Released under the [MIT License](LICENSE).

---

> **AI Development Disclosure:** This project was designed, coded, and iterated with AI assistance (Google DeepMind / Antigravity coding agent). Human direction defined the concept, feature requirements, visual direction, and playtesting feedback.
