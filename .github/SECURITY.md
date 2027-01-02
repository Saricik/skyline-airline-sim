# Security Policy

## Supported Versions

SkyLine is built and deployed continuously from the `main` branch via GitHub Actions to GitHub Pages.

| Version / Branch | Supported |
| :--- | :---: |
| `main` ([live GitHub Pages](https://saricik.github.io/skyline-airline-sim/)) | Yes |
| Older commits / forks | No |

## Security Model

SkyLine is a **100% client-side static web application and offline PWA** (compiled TypeScript, React 19, Web Worker simulation core, native MapLibre GL JS v5):

- There is **no backend server**, user authentication system, remote database, or telemetry/analytics pipeline.
- Career saves, multi-year financial ledgers, and user-imported mod packs are stored locally in the player's browser via **IndexedDB** (`skyline_idb`, `skyline_mods`) with one-time migration from legacy `localStorage` (`skyline_airline_sim_v3`).
- Optional online map tiles load from public, zero-API-key raster/tile endpoints; when offline or when WebGL is unavailable, SkyLine falls back to bundled Natural Earth vector/GeoJSON data cached by the PWA Service Worker (`dist/sw.js`).

Areas where security issues could still occur include:

- **Unsafe deserialization, prototype pollution, or malformed payload handling** when importing portable `.skyline.gz` saves (`src/sim/persistence.ts`), migrating legacy `localStorage` saves, or validating user-supplied JSON Mod Packs and Cabin Presets (`src/mods/modLoader.ts`).
- **SVG / HTML injection (DOM XSS)** via untrusted airline names, custom mod strings, or livery labels rendered in procedural SVG generators (`src/art/aircraftArt.ts`, `src/art/airlineLogos.tsx`) or React UI components (`src/ui/`).
- **Third-party dependency vulnerabilities** in `package.json` / `package-lock.json` or **CI/CD supply-chain risks** in `.github/workflows/deploy-pages.yml`.
- **Insecure external URLs or Service Worker cache handling** in `index.html`, `src/map/mapStyles.ts`, or `vite.config.ts`.

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues or pull requests.**

1. **Preferred — GitHub Private Vulnerability Reporting:** Submit a private report via [Security Advisories](https://github.com/Saricik/skyline-airline-sim/security/advisories/new).
2. **Alternative:** If private reporting is unavailable for any reason, contact the maintainer (`@Saricik`) directly via [GitHub](https://github.com/Saricik) before disclosing details publicly.

### What to Include

- The affected file(s) and line range (if known)
- Clear step-by-step reproduction instructions or a minimal proof of concept (including sample `.skyline.gz` or mod JSON if applicable)
- Potential impact (e.g., script execution in browser context, prototype pollution, corrupted IndexedDB state)
- Suggested fix or mitigation (optional)

### Response Expectations

- **Initial acknowledgment:** within **72 hours**
- **Triage & fix timeline:** best-effort, prioritized by severity
- **Coordinated disclosure:** please allow a reasonable window to investigate and publish a fix on `main` before sharing vulnerability details publicly
