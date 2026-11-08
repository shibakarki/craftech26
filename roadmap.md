# Block rendering
- [x] Review mc-model-src for model and texture relevance.
- [x] Restrict full profile access while preserving author names and community member totals.
- [x] Separate actual full cubes from special block models in the test page. Superseded: the MC Toolkit viewer is now the source of truth for 3D rendering, and the old in-house shape/cube code was removed.
- [x] Correct cube UVs, texture layering, transparency and color fidelity; verify visually. Superseded by the toolkit viewer.
- [x] Continue the next unfinished shape batch and verify it. Superseded by the toolkit viewer.

# Cleanup
- [x] Remove dead code: unused components, unused shadcn UI parts, unused libraries, unused demo images, redundant lockfiles.

# Loading and controls
- [ ] Finish consistent skeleton loading across public pages, admin lists, and tool views.
- [ ] Replace binary on/off buttons with accessible sliding switches; preserve multi-choice selectors.
- [ ] Verify loading transitions and switches on desktop and phone screens.
