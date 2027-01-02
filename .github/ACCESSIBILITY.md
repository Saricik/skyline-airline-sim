# Accessibility Statement

## Accessibility Commitment

We want **SkyLine — Airline Operations Simulator** to be clear, readable, and usable across desktop, tablet, and mobile devices by as many players as possible. Accessibility is an ongoing effort: this document records what SkyLine supports today, its current limitations, and how to report barriers you encounter.

> Note: SkyLine has not undergone a formal third-party WCAG audit, so this page does not claim full WCAG conformance.

## Current Accessibility Support

- **Dual high-contrast themes:** switch anytime between **Light Atlas** and **Dark Slate** themes powered by CSS design tokens in `src/styles/tokens.css` and `src/styles/app.css`.
- **Full bilingual localization:** **English** and **Turkish** (`EN | TR`, 877 keys per language in `src/i18n/i18n.ts`) with tabular monospace numeric formatting for financial and operational metrics.
- **Desktop & mobile touch ergonomics:** responsive layout supporting desktop (`1280×720+`) and mobile phones (`390×844+`) with `100dvh` safe-area insets, an 8-tab bottom navigation bar, 3-snap swipeable bottom sheets, **Two-Tap Touch Route Drawing** (no `Shift + Drag` or hover required), and enlarged coarse-pointer touch targets (`@media (pointer: coarse)`).
- **Keyboard shortcuts & Command Palette:** desktop hotkeys (`Space` pause, `1–4` speed, `G` 2D/3D Globe, `D` draw route, `F` FIDS, `/` or `Ctrl+K` global airport/route/command search, `Esc` close modal/palette).
- **Semantic landmarks & non-blocking workflows:** uses native `<header>`, `<main>`, `<nav>`, `<aside>`, `<footer>`, `role="dialog"` + `aria-modal="true"` modals, and a background **Crisis Management Playbook** (`Ops → Crisis Management`) that resolves operational shocks without blocking active dialogs.
- **No audio-only cues:** procedural Web Audio sound effects and opt-in (default off) terminal/cockpit ambience in `src/audio/soundEngine.ts` have independent volume/mute controls and are always paired with visual feedback.
- **Offline & no-WebGL resilience:** installable offline PWA Service Worker with automatic 2D Natural Earth Canvas fallback (`src/map/MapViewport.tsx`) when WebGL is disabled or unavailable.

## Supported Environments

SkyLine is tested on modern desktop and mobile browsers:

- Google Chrome / Chromium (Desktop & Android)
- Mozilla Firefox (Desktop)
- Microsoft Edge (Desktop)
- Apple Safari (macOS & iOS / iPadOS)

## Known Limitations

We are aware of the following barriers in the current version:

- **Interactive WebGL map & 3D Globe:** the MapLibre GL v5 WebGL canvas still relies primarily on pointer/touch gestures for map exploration and does not yet offer full screen-reader spatial navigation (though airports, routes, airlines, and actions can be searched and opened via the `Ctrl+K` Command Palette and data grids).
- **Screen-reader live regions & modal focus trapping:** dynamic simulation notifications, virtualized tables (`@tanstack/react-virtual`), and modals do not yet implement full `aria-live` politeness regions or strict focus trapping across every dialog.
- **Reduced motion:** `prefers-reduced-motion` is not yet wired to automatically disable live aircraft movement or globe camera transitions (players can pause the clock with `Space` or switch LOD to `Low`).

## Contributor Expectations

When contributing UI changes or pull requests, please:

- Maintain legible contrast in both **Light Atlas** and **Dark Slate** themes.
- Test both desktop (`1280×800`) and mobile (`390×844`) viewports so no controls clip or require hover/keyboard modifiers.
- Prefer semantic native controls (`<button>`, `<input>`, `<label>`) over clickable `<div>` elements.
- Mark purely decorative SVGs with `aria-hidden="true"` and provide clear text or `title`/`aria-label` names for icon-only buttons.
- Do not communicate status or warnings through color alone — pair color indicators with text labels or symbols.

## Reporting Barriers

If you encounter an accessibility barrier while playing SkyLine or reading this repository:

- Open an issue using the [Accessibility Barrier template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=accessibility_report.yml) (automatically tagged `accessibility`).
- Include your browser, operating system, device/viewport size, any assistive technology used, and a brief description of the barrier so we can prioritize improvements.
