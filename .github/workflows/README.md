# SEO & Lighthouse Quality Gate

Runs on pull requests and pushes to `main`, or manually from Actions. Configure branch protection to require the **quality-gate** status; a workflow alone does not block merges.

## SEO checks

`scripts/seo-lint.ts` validates the production document, actual public routes in `App.tsx` (including detail pages), and sitemap coverage. It recognizes both shared `<Seo>` and direct `<Helmet>` metadata. Private, account and test pages are not required to appear in the sitemap. Route-owned canonicals must not also appear in the static document.

## Lighthouse checks

Three desktop lab runs per URL: home, builds, assets and Litematica guide. Lighthouse CI uses its default median-run aggregation, not an average.

Required scores: performance 85, accessibility 95, SEO 95, best practices 90. LCP must be at most 2.5 seconds and CLS at most 0.1. Total blocking time above 300 ms is a warning. Contrast, titles, descriptions, canonicals, language, image alternatives and link names are required audits.

Reports stay in GitHub Actions artifacts for 14 days, including on failure; they are not sent to public temporary storage. Scores are lab signals, not a claim about real-visitor performance or Google rankings. Mobile and 3D-tool audits are not part of this desktop gate.

## Setup

Provide `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as repository Actions secrets so production builds and data-backed pages work. These are public client configuration, not service-role credentials. Without them, data-backed audits cannot verify real content.

## Local checks

```sh
bun run scripts/seo-lint.ts --source
# After a production build exists:
bun run scripts/seo-lint.ts
bunx @lhci/cli@0.14.0 autorun --config=./lighthouserc.json
```

Adjust thresholds in `lighthouserc.json` deliberately; do not silently weaken a required check to make a failing run green.
