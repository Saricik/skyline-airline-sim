# SkyLine — Airline Operations Simulator

A zero-build, browser-based airline management and operations simulator powered by real-world airport geography and aviation economics.

## Key Features
- **5,233 real-world airports** with 3-tier traffic density classification (`High` / `Medium` / `Low`) informed by real-world passenger statistics (including DHMİ 2024 Turkey data and major ACI global hubs).
- **Interactive map route drawing & Route Opportunity Scanner** (`Draw Route` or `Shift + Drag`, plus 1-click scanning of top profitable unserved passenger and cargo routes) paired with a detailed route profitability waterfall (economy/business/first fares, belly & main-deck cargo, ancillary revenue, cruise & climb fuel, airport/slot fees, ATC overflight charges, and cold-weather de-icing).
- **100 realistically scaled competing airlines** spanning global mega-carriers to regional operators (`4` to `95` routes), featuring dynamic pricing, price wars, live airport traffic load, and **dynamic rival bankruptcies** that liquidate distressed aircraft onto the used market.
- **Airport infrastructure, Hub Wave Banking & operations economics**: route launch / station entry fees, contact gates (jet bridges) vs. remote stands, **Hub Wave Banking** (`Morning` / `Midday` / `Evening` / `Night` departure banks for synchronized connecting feed), and night curfew warnings/penalties on restricted hubs.
- **17 aircraft types (14 passenger + 3 dedicated cargo freighters: B737-800BCF, A330-200F, B777F)** with windowless freighter & passenger side-profile vector illustrations, top-down **Main Deck ULD cargo layouts**, authentic cabin seat maps (including A380 dual deck), **cabin lavatory/galley balance** (`paxPerLav` comfort trade-offs), equipment options (pitch, Wi-Fi, IFE, power, catering, baggage), distance-based auto-templates, custom saved templates, and refit costs.
- **Aircraft acquisition & financing depth**: category-specific **engine choices** (fuel burn, maintenance, noise & price trade-offs), an **OEM Orderbook** with bulk discounts, 15% deposits, and delivery backlogs, plus **Sale-Leaseback** financing to unlock instant liquidity from owned airframes.
- **Operations Center & C-Suite Directors**: EASA FTL crew rest & relief-crew swap planning, scheduled A-Check / C-Check maintenance, station ground handling tiers, Interline / Codeshare partnerships, and hireable **C-Suite Directors** (VP Pricing, VP Maintenance, VP Operations, VP Fuel) with passive bonuses and automation.
- **Brand, Loyalty & Late-Game Management Tools**: customizable **Frequent Flyer Program (FFP)** tiers generating miles-bank revenue and business demand, late-game **Bulk Fleet/Fare Actions** (bulk maintenance, model-wide cabin refit, and bulk fare optimization), fleet-wide Gantt timeline, live FIDS departure board & flight telemetry card, fuel hedging & FX rates, crisis event cards, career milestones, and deep day-by-day `Skip Weeks` simulation (`1–24` weeks).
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
