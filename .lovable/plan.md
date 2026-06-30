## Goal

Walk every block in the 1.21 vanilla registry and make sure both the **2D list icon** (`IsometricBlockIcon`) and the **3D mesh** (`resolveBlockShape` + `resolveFaces`) render with the correct structure. Currently many blocks fall back to "full cube with one texture" in 3D and "iso cube" in lists, even when their real shape is different.

I'll ship fixes in groups. After each group you check `/block-render-test` and tell me what still looks wrong; I move to the next group.

## Batch order (each batch = one round trip)

1. **Rails & wires** — `rail`, `powered_rail`, `detector_rail`, `activator_rail`, `redstone_wire`, `tripwire`, `repeater`, `comparator`, `lever`, `tripwire_hook`, `string`
2. **Torches, rods, chains, lanterns** — `torch`, `wall_torch`, `soul_torch`, `redstone_torch`, `end_rod`, `lightning_rod`, `chain`, `lantern`, `soul_lantern`
3. **Panes, bars, fences, walls, gates** — `iron_bars`, `glass_pane`, all `*_stained_glass_pane`, all `*_fence`, all `*_fence_gate`, all `*_wall`
4. **Doors, trapdoors, signs, banners, buttons, pressure plates** — full set, with correct flat-icon mapping (`*_door` → item sprite, `*_sign` → item sprite, `*_banner` → item sprite, etc.)
5. **Slabs & stairs** — every variant; verify item-sprite fallback works for new 1.21 sets (tuff, resin, pale oak, copper)
6. **Plants — cross billboards** — flowers, saplings, ferns, grass, dead bush, azalea, propagule, dry grass, wildflowers, eyeblossom, torchflower, pitcher plant, hanging roots, spore blossom, weeping/twisting/cave vines
7. **Crops & stems** — `wheat`, `carrots`, `potatoes`, `beetroots`, `nether_wart`, `sweet_berry_bush`, `cocoa`, `pumpkin_stem`, `melon_stem`, attached stems, `pitcher_crop`, `torchflower_crop`, `sugar_cane`, `bamboo`, `bamboo_sapling`, `kelp`, `seagrass`, `tall_seagrass`, `lily_pad`
8. **Carpets, snow, moss carpet, leaf litter, pale moss carpet** — thin slab geometry + correct wool/moss tint
9. **Beds, candles, candle cakes, cake, sea pickle, turtle/sniffer/dragon eggs, decorated pot, flower pot** — multi-part shapes, item-sprite icons in lists
10. **Heads / skulls / wall-skulls** — flat item sprite icon, small box in 3D
11. **Utility blocks with custom shape** — `hopper`, `cauldron` + variants, `composter`, `brewing_stand`, `enchanting_table`, `daylight_detector`, `end_portal_frame`, `lectern`, `stonecutter`, `grindstone`, `chiseled_bookshelf`, `bell`
12. **Directional machines / face textures** — `furnace`/`blast_furnace`/`smoker` lit state, `loom`, `smithing_table`, `fletching_table`, `cartography_table`, `crafter`, `vault`, `trial_spawner`, `jukebox`, `note_block`, `beacon`, `conduit`, `sculk_sensor`, `sculk_shrieker`, `sculk_catalyst`, `creaking_heart`
13. **Amethyst & dripstone** — `small/medium/large_amethyst_bud`, `amethyst_cluster`, `pointed_dripstone` (cross billboard + size by stage)
14. **Vines & lichen attached to walls** — `vine`, `glow_lichen`, `sculk_vein`, `cave_vines`, `cave_vines_plant`, `pale_hanging_moss`, `resin_clump`, `hanging_roots`
15. **Anvils, shulker boxes, chests** — multi-part shapes, correct top/side textures, shulker color tint
16. **Copper family** — `copper_bulb` (lit/unlit), `copper_grate`, `chiseled_copper`, oxidation stages
17. **Fluids & liquid-like** — `water`, `lava`, `bubble_column`, `water/lava/powder_snow_cauldron` levels
18. **Air / invisible / debug** — `air`, `cave_air`, `void_air`, `light`, `barrier`, `structure_void`, `jigsaw`, `structure_block`, `command_block` family
19. **New 1.21 additions** — `pale_oak_*`, `resin_*`, `firefly_bush`, `cactus_flower`, `leaf_litter`, `wildflowers`, `short_dry_grass`, `tall_dry_grass`, `closed/open_eyeblossom`, `blue_egg`, `brown_egg`, `dried_ghast`

## Per-batch workflow

For each batch I will:
1. Read the affected lines of `IsometricBlockIcon.tsx` / `blockShapes.ts` / `textures.ts` (only the parts that change).
2. Add missing entries to `FLAT_EXACT` / `FLAT_SUFFIXES` for list icons, with item-sprite overrides where the inventory sprite is the only correct render.
3. Add missing branches to `resolveBlockShape` (multi-part boxes, cross billboards, thin slabs, rod shapes) and `resolveFaces` (per-face textures, lit/oxidized variants, tints).
4. Make sure the block exists in `src/pages/BlockRenderTest.tsx` so you can verify it.
5. Hand back to you with a one-line summary of "what's in this batch" and the test URL.

## Technical notes

- **List icon rule** (`IsometricBlockIcon`): if a block isn't a full cube, prefer its inventory `item/<id>.png` sprite (already implemented via `loadBlockFlat` → `ITEM_BASE`). Only fall back to an isometric render when no inventory sprite exists.
- **3D shape rule** (`blockShapes.ts`): default = single full cube. Add a branch only when the real Minecraft model differs in bounding box or face texture; otherwise the existing fallback is correct.
- **Textures rule** (`textures.ts`): add per-face overrides for any block whose top/side/bottom textures differ (most utility blocks, machines, copper variants, sculk family). Use `tint`/`tintFaces` for biome-tinted faces (leaves, redstone wire, grass-top blocks).
- **Block-state awareness**: where the schematic includes `[facing=...]` / `[half=top]` / `[axis=y]` / `[lit=true]` / `[waterlogged=true]`, the existing `parseBlockState` already exposes it — use it for slab top/bottom halves, stair orientation, log axis, lit furnaces, observer/piston/dispenser facing.
- **No backend changes**, no schema changes, all frontend.

## Starting now

I'll begin with **Batch 1 (rails & wires)**. After you confirm those look right on `/block-render-test`, I'll move to Batch 2.
