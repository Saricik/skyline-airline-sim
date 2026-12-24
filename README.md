# SkyLine — Airline Operations Simulator

A zero-build, browser-based airline management and operations simulator powered by real-world airport geography and aviation economics.

## Key Features
- **5,233 real-world airports** with 3-tier traffic density classification (`High` / `Medium` / `Low`) informed by real-world passenger statistics (including DHMİ 2024 Turkey data and major ACI global hubs).
- **Interactive map route drawing** (`Draw Route` or `Shift + Drag`) paired with a detailed route profitability waterfall (economy/business/first fares, belly cargo, ancillary revenue, cruise & climb fuel, airport/slot fees, ATC overflight charges, and cold-weather de-icing).
- **100 realistically scaled competing airlines** spanning global mega-carriers to regional operators (`4` to `95` routes), with dynamic pricing, price wars, and live airport traffic load across the network.
- **Airport infrastructure & operations economics**: route launch / station entry fees, contact gates (jet bridges) vs. remote stands (apron bus boarding with turnaround & weather comfort trade-offs), and night curfew penalties on restricted hubs.
- **14 aircraft types** with side-profile vector illustrations, authentic top-down cabin seat maps (including A380 dual deck), equipment options (pitch, Wi-Fi, IFE, power, catering, baggage), distance-based auto-templates, custom saved templates, and refit costs.
- **Operations Center**: EASA FTL crew rest & relief-crew swap planning, scheduled A-Check / C-Check maintenance, station ground handling tiers, and Interline / Codeshare partnerships.
- **Management tools**: fleet-wide Gantt timeline, live FIDS departure board & flight telemetry card, fuel hedging & FX rates, crisis event cards, career milestones, and deep day-by-day `Skip Weeks` simulation (`1–24` weeks).
- **Themes & Languages**: Light Atlas / Dark Slate UI themes and full English / Turkish (`EN | TR`) localization.

## How to Play
This project consists purely of static HTML, CSS, and JavaScript files with no build step or backend required. Open it directly via **GitHub Pages** in any modern browser. Game progress is saved automatically in your browser's `localStorage`.

## AI Development Disclosure
This project was designed, coded, and iterated with **AI assistance** (Google DeepMind / Antigravity coding agent). Human direction defined the concept, feature requirements, visual direction, and playtesting feedback.

## Data & Map Attributions
- **Airport & runway dataset:** [OurAirports](https://ourairports.com/) (Public Domain)
- **Country coastlines & vector borders:** [Natural Earth](https://www.naturalearthdata.com/) 1:50m (Public Domain)
- **Airport passenger statistics:** Publicly reported figures from DHMİ (2024) and ACI World rankings (approximated for simulation balance)
- **Optional raster basemaps:** Esri / Carto tile layers when online (with offline vector fallback built in)

## License
Released under the [MIT License](LICENSE).
