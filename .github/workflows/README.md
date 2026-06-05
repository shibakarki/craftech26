# CI Quality Gates

## SEO & Lighthouse (`seo-lighthouse.yml`)

Runs on every PR to `main` and blocks merges when:

- **SEO lint** (`scripts/seo-lint.ts`) — title/description length, canonical & og:* presence in `index.html`, and per-route `<Helmet>` with title/description/canonical on every page under `src/pages` (except auth/admin/utility pages listed as `EXEMPT`).
- **Lighthouse CI** (`lighthouserc.json`) — fails the job when:
  - Performance score < 0.85
  - Accessibility score < 0.95 (includes `color-contrast` audit set to `error`)
  - SEO score < 0.95 (includes `document-title`, `meta-description`, `canonical`, `html-has-lang`, `image-alt`, `link-name`)
  - **LCP > 2500 ms** or **CLS > 0.1**

Three runs are averaged. Reports upload to LHCI temporary public storage; link appears in the action log.

### Tuning thresholds

Edit `lighthouserc.json` → `ci.assert.assertions`. Lower a score from `error` to `warn` to allow merges while still surfacing the regression.

### Running locally

```bash
bun run build
bun run scripts/seo-lint.ts
npx @lhci/cli@0.14.x autorun --config=./lighthouserc.json
```