# Block rendering
- [x] Review mc-model-src for model and texture relevance.
- [x] Restrict full profile access while preserving author names and community member totals.
- [x] Separate actual full cubes from special block models in the test page. Superseded: the MC Toolkit viewer is now the source of truth for 3D rendering, and the old in-house shape/cube code was removed.
- [x] Correct cube UVs, texture layering, transparency and color fidelity; verify visually. Superseded by the toolkit viewer.
- [x] Continue the next unfinished shape batch and verify it. Superseded by the toolkit viewer.

# Cleanup
- [x] Remove dead code: unused components, unused shadcn UI parts, unused libraries, unused demo images, redundant lockfiles.

# Loading and controls
- [x] Finish consistent skeleton loading across public pages, admin lists, and tool views.
- [x] Replace binary on/off buttons with accessible sliding switches; preserve multi-choice selectors and heart-shaped favorites.
- [x] Verify public loading transitions and viewer switches on desktop and phone screens, both themes, and a real schematic.
- [ ] Verify authenticated admin lists and visibility switches end-to-end. Blocked: external Supabase has no managed browser session; source material-tool switch verified separately.

# Asset browsing finishing touches
- [x] Complete theme-aware transparent thumbnails with image loading and failure states.
- [x] Add enlarged asset galleries and share links.
- [x] Check public asset browsing on desktop and phone in both themes.

# Smooth navigation and search
- [x] Add restrained page, section, and control motion with reduced-motion support.
- [x] Improve keyboard/mobile menus, active links, scroll restoration, and missing-page navigation.
- [x] Repair search titles and sitemap coverage; verify public navigation on phone and desktop.

# SEO and Lighthouse quality gate
- [x] Repair SEO checks to recognize shared metadata and actual public routes.
- [x] Audit key public pages, preserve thresholds, and retain reports privately on failures.
- [ ] Verify a production Lighthouse run and require the CI status for merges. Blocked: no local production bundle; repository Actions secrets and branch protection require repository-owner setup.

# Security and website-quality guide
- [x] Patch production dependency advisories and verify public storage-list restrictions.
- [x] Deliver a downloadable, visually checked guide covering security, SEO, metadata, Lighthouse, routing and UX.
- [x] Complete deep security review and load its findings.
- [ ] Enable leaked-password protection. Blocked: external Supabase authentication setting requires owner access; no supported setting tool is available here.

# Selected security findings
- [x] Restrict role lookups and direct download-counter changes.
- [x] Replace admin-generated private bearer links with authenticated file reads.
- [x] Render schematic metadata as plain text.
- [ ] Require a different admin to approve an admin's submission. Blocked: awaiting confirmation of this moderation policy change.
- [x] Verify regressions, hostile metadata, public downloads, repeat counting denial and private-link denial (20 tests pass).
- [ ] Verify authenticated admin revocation and verified-user receipts end-to-end. Blocked: this external Supabase project cannot supply a managed sign-in session.

# Viewer loading follow-up
- [x] Make empty or cancelled file selections harmless and add regression tests.
- [x] Verify real file loading and material display on desktop and phone without the test harness invoking an empty file call.

# Community screenshot suggestions
- [x] Add authenticated screenshot analysis with AI Gateway and editable styles, tags, and description.
- [x] Save chosen metadata with pending submissions without changing moderation rules.
- [x] Verify the real model on a published build screenshot, signed-out denial, validation tests, and isolated suggestion controls on phone/desktop (21 tests pass).
- [ ] Verify signed-in screenshot analysis and submission persistence end-to-end. Blocked: external Supabase cannot provide a managed browser session; isolated UI checks and direct model analysis do not verify this flow.
