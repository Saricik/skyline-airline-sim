## Summary

<!-- Describe what this PR changes and why. Link related issues if any (e.g., Fixes #12). -->

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Economic / data balance
- [ ] UI / theme update
- [ ] Localization (`EN | TR`)
- [ ] Accessibility improvement
- [ ] Documentation / maintenance

## Verification Checklist

- [ ] All scripts pass syntax checks: `for f in js/*.js; do node --check "$f"; done`
- [ ] Tested locally via `python3 -m http.server 8080` with `0` uncaught console errors
- [ ] Verified in both **Light Atlas** and **Dark Slate** themes (for UI changes)
- [ ] Updated both `en` and `tr` strings in `js/i18n.js` (for new/changed UI text)
- [ ] Kept the project zero-build with no added bundlers, external runtime dependencies, or required API keys

## Screenshots (if applicable)

<!-- Attach before/after screenshots for UI, map, or visual changes. -->
