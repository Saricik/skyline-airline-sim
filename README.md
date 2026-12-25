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
- **17 aircraft types** (`14` passenger + `3` dedicated freighters) featuring custom vector side-profiles, windowless freighter liveries, dual-deck A380 seating, and top-down cabin / main-deck ULD cargo layouts.
- **Cabin & service configuration:** balance `paxPerLav` lavatory/galley ratios alongside seat pitch, Wi-Fi, IFE, in-seat power, catering, and baggage tiers using distance-based auto-templates, saved custom templates, and full refit costs.
- **12 category-specific engine packages:** `3` engine options each for regional, narrowbody, widebody, and freighter airframes trading off fuel burn, maintenance, noise, and acquisition price.
- **Flexible acquisition & financing:** purchase through the **OEM Orderbook** (15% deposits, bulk discounts, and delivery backlogs), pick up airframes on the used market, dry-lease, or unlock instant liquidity via **Sale-Leaseback**.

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
| **Regional** | 4 | 72–145 seats | 6,297 km |
| **Narrowbody** | 4 | 186–220 seats | 8,700 km |
| **Widebody** | 6 | 296–525 seats | 15,000 km |
| **Freighter** | 3 | 23.9–102 t cargo | 9,200 km |

<details>
<summary>Full 17-aircraft specification table</summary>

| Model | Category | Max Seats | Cargo | Range | Cabin Layout |
| :--- | :--- | :---: | :---: | :---: | :---: |
| ATR 72-600 | Regional | 72 | 1.2 t | 1,528 km | `2-2` |
| Bombardier CRJ-900 | Regional | 90 | 1.8 t | 2,876 km | `2-2` |
| Embraer E195-E2 | Regional | 132 | 2.5 t | 4,815 km | `2-2` |
| Airbus A220-300 | Regional | 145 | 3.0 t | 6,297 km | `2-3` |
| Boeing 737-800 | Narrowbody | 189 | 3.4 t | 5,436 km | `3-3` |
| Airbus A320neo | Narrowbody | 186 | 3.7 t | 6,300 km | `3-3` |
| Boeing 737 MAX 9 | Narrowbody | 210 | 3.9 t | 6,570 km | `3-3` |
| Airbus A321XLR | Narrowbody | 220 | 4.4 t | 8,700 km | `3-3` |
| Airbus A330-900neo | Widebody | 300 | 15.0 t | 13,334 km | `2-4-2` |
| Boeing 787-9 Dreamliner | Widebody | 296 | 16.0 t | 14,140 km | `3-3-3` |
| Boeing 787-10 | Widebody | 336 | 17.5 t | 11,730 km | `3-3-3` |
| Airbus A350-900 | Widebody | 325 | 18.0 t | 15,000 km | `3-3-3` |
| Boeing 777-300ER | Widebody | 386 | 22.0 t | 13,649 km | `3-4-3` |
| Airbus A380-800 | Widebody | 525 | 15.0 t | 14,800 km | `3-4-3 / 2-4-2` |
| Boeing 737-800BCF | Freighter | — | 23.9 t | 3,750 km | `CARGO` |
| Airbus A330-200F | Freighter | — | 65.0 t | 7,400 km | `CARGO` |
| Boeing 777F | Freighter | — | 102.0 t | 9,200 km | `CARGO` |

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
| Esri / Carto | Optional online raster basemap tiles | Offline vector fallback built in |

---

## License

Released under the [MIT License](LICENSE).

---

> **AI Development Disclosure:** This project was designed, coded, and iterated with AI assistance (Google DeepMind / Antigravity coding agent). Human direction defined the concept, feature requirements, visual direction, and playtesting feedback.
