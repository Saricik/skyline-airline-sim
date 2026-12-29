## Summary

<!-- Describe what this PR changes and why. Link related issues if any (e.g., Fixes #12). -->

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Economic / simulation / data balance
- [ ] WebGL Map / 3D Globe / Mobile PWA
- [ ] UI / theme update
- [ ] Localization (`EN | TR`)
- [ ] Accessibility improvement
- [ ] Documentation / CI / maintenance

## Verification Checklist

- [ ] Strict TypeScript passes cleanly: `npm run typecheck` (`0` errors)
- [ ] All unit & parity tests pass: `npm test`
- [ ] Production + PWA build succeeds cleanly: `npm run build`
- [ ] Tested locally via `npm run dev` or `npm run preview` with `0` uncaught console errors
- [ ] Verified in both **Light Atlas** and **Dark Slate** themes, on desktop (`1280×800`) and mobile (`390×844`) viewports (for UI/map changes)
- [ ] Updated both `en` and `tr` strings in `src/i18n/i18n.ts` (for new/changed UI text)
- [ ] Preserved Hard Architectural Invariants (zero React/DOM in `src/sim/*` & `src/worker/*`, no 60 Hz React state loops, zero backend/API keys required)

## Screenshots (if applicable)

<!-- Attach before/after screenshots for UI, map, or mobile visual changes. -->
