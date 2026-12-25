# Accessibility Statement

## Accessibility Commitment

We want **SkyLine — Airline Operations Simulator** to be clear, readable, and usable by as many players as possible. Accessibility is an ongoing effort: this document records what SkyLine supports today, its current limitations, and how to report barriers you encounter.

> Note: SkyLine has not undergone a formal third-party WCAG audit, so this page does not claim full WCAG conformance.

## Current Accessibility Support

- **Dual themes:** switch anytime between **Light Atlas** and **Dark Slate** themes powered by CSS custom properties in `styles.css`.
- **Bilingual localization:** full **English** and **Turkish** (`EN | TR`) interface with monospace numeric formatting for financial and operational metrics.
- **Semantic page landmarks:** uses native `<header>`, `<main>`, `<nav>`, `<aside>`, and `<footer>` landmarks in `index.html`.
- **Decorative icons hidden from assistive tech:** UI SVG icons rendered via `js/ui.js` carry `aria-hidden="true"`.
- **No audio-only cues:** Web Audio sound effects in `js/audio.js` are optional, paired with visual feedback, and include a persistent mute toggle saved in `localStorage`.
- **Offline resilience:** built-in Natural Earth 1:50m vector map rendering works without external tile services.

## Supported Environments

SkyLine is designed primarily for modern desktop browsers at viewports of **`1280×720` and above**:

- Google Chrome / Chromium (latest)
- Mozilla Firefox (latest)
- Microsoft Edge (latest)
- Apple Safari (latest)

## Known Limitations

We are aware of the following barriers in the current version:

- **Interactive map canvas:** the world map (`<canvas id="world-map">`) relies on pointer interactions (drag to pan, scroll to zoom, click markers/flights, `Shift + Drag` to draw routes) and does not yet provide complete keyboard-only equivalents.
- **Screen-reader announcements & focus management:** dynamic drawers, modals, and live simulation updates do not yet include full ARIA live regions, modal focus trapping, or consistent `:focus-visible` outlines across every control.
- **Reduced motion:** the `prefers-reduced-motion` media query is not yet wired to pause or slow continuous map/aircraft animations.
- **Mobile & narrow viewports:** the layout is desktop-first; compact mobile screens have limited usability.

## Contributor Expectations

When contributing UI changes or pull requests, please:

- Maintain legible contrast in both **Light Atlas** and **Dark Slate** themes.
- Prefer semantic native controls (`<button>`, `<input>`, `<label>`) over clickable `<div>` elements.
- Mark purely decorative SVGs with `aria-hidden="true"` and provide clear text or `title`/`aria-label` names for icon-only buttons.
- Do not communicate status or warnings through color alone — pair color indicators with text labels or symbols.

## Reporting Barriers

If you encounter an accessibility barrier while playing SkyLine or reading this repository:

- Open an issue using the [Accessibility Barrier template](https://github.com/Saricik/skyline-airline-sim/issues/new?template=accessibility_report.yml) (automatically tagged `accessibility`).
- Include your browser, operating system, any assistive technology used, and a brief description of the barrier so we can prioritize improvements.
