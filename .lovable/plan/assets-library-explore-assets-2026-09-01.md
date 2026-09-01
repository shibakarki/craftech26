# Assets Library (Explore → Assets)

A separate library for small, reusable build components (trees, doors, roofs, statues, farms) uploaded by admins as schematic files — independent from the tutorial/YouTube builds.

## What the user gets

- **/assets** — grid of asset cards: thumbnail, name, category, size (WxHxL), block count, downloads. Search box, category chips (Trees, Roofs, Interiors, Farms, Statues, Redstone, Misc), sort (newest / most downloaded / smallest), pagination.
- **/assets/:id** — detail page with image gallery, description, tags, dimensions, **material list** (same MaterialList component as builds), a **Open in 3D Viewer** button, and an ad-gated download button (1 ad / 10s, same rule as schematics; admins exempt).
- **Admin upload** — new "Assets" tab in the admin dashboard: upload .litematic/.schem/.nbt + thumbnail + gallery, name, description, category, tags, MC version, dimensions. Runs the existing parse-schematic function so the material list and block count fill in automatically. Table view to edit/hide/delete existing assets.
- **Navbar** — "Assets" added under the Explore group (desktop dropdown + mobile menu), with a short description line.

Visual language stays exactly as today: graphite liquid-glass tiles, Space Grotesk/DM Sans, existing accent-bar card headers and pill buttons. Asset cards reuse the BuildCard silhouette (compact variant: thumbnail, one-line description, primary "View in 3D").

## Technical plan

**Database** (new migration)
- `public.assets`: id, name, slug, description, category, tags[], thumbnail_url, schematic_file_url, mc_version, width/height/length, total_blocks, download_count, is_public, created_by, created_at/updated_at.
- `public.asset_images`: id, asset_id, image_url, display_order.
- `public.asset_downloads`: id, asset_id, user_id, created_at (analytics, same shape as build_downloads).
- GRANTs for every new table (anon+authenticated SELECT on public rows, service_role ALL), RLS enabled: public read where `is_public`, full write only via `has_role(auth.uid(),'admin')`.
- Reuse the existing `schematic-files` and `build-thumbnails` storage buckets to avoid new bucket policies.

**Material list reuse**
- `build_materials` is keyed by `build_id`. Add a nullable `asset_id` + a check that exactly one of the two is set, and extend `parse-schematic` to accept `asset_id`. MaterialList gets an optional `assetId` prop and queries accordingly — no duplicate table.

**Frontend**
- `src/pages/Assets.tsx`, `src/pages/AssetDetails.tsx`, `src/components/assets/AssetCard.tsx`, `src/components/admin/AssetManager.tsx`, `src/components/admin/AdminAssetUpload.tsx`.
- Routes added lazily in `App.tsx`; nav entry in `Navigation.tsx`; SEO via react-helmet-async (title/description/JSON-LD per asset) and the asset URLs appended to the sitemap script.
- 3D viewer opened with the asset's file URL through the existing `/3d-view` route.

## Out of scope for this pass
User-submitted assets, ratings/likes, and collections — admin-only uploads first.
