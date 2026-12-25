# Security Policy

## Supported Versions

SkyLine is continuously deployed directly from the `main` branch via GitHub Pages.

| Version / Branch | Supported |
| :--- | :---: |
| `main` ([live GitHub Pages](https://saricik.github.io/skyline-airline-sim/)) | Yes |
| Older commits / forks | No |

## Security Model

SkyLine is a **pure client-side static web application** (HTML, CSS, and vanilla JavaScript):

- There is no backend server, user authentication system, database, or telemetry pipeline.
- Game state and preferences are stored locally in the player's browser via `localStorage`.
- Optional online map tiles load from public, zero-API-key Esri endpoints; the app falls back to embedded Natural Earth vector data when offline.

Areas where security issues could still occur include:

- **DOM XSS / unsafe HTML interpolation** (for example, unescaped airline names, route labels, or imported/tampered `localStorage` values rendered via `innerHTML` in `js/ui.js`).
- **Unsafe `localStorage` deserialization or prototype pollution** during save loading in `js/sim.js`.
- **Insecure external URLs or third-party resource handling** in `index.html`, `js/mapRenderer.js`, or repository automation.

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues or pull requests.**

1. **Preferred — GitHub Private Vulnerability Reporting:** Submit a private report via [Security Advisories](https://github.com/Saricik/skyline-airline-sim/security/advisories/new).
2. **Alternative:** If private reporting is unavailable for any reason, contact the maintainer (`@Saricik`) directly via [GitHub](https://github.com/Saricik) before disclosing details publicly.

### What to Include

- The affected file(s) and line range (if known)
- Clear step-by-step reproduction instructions or a minimal proof of concept
- Potential impact (e.g., script execution in browser context, corrupted state)
- Suggested fix or mitigation (optional)

### Response Expectations

- **Initial acknowledgment:** within **72 hours**
- **Triage & fix timeline:** best-effort, prioritized by severity
- **Coordinated disclosure:** please allow a reasonable window to investigate and publish a fix on `main` before sharing vulnerability details publicly
