# UI polish: 3D Viewer, Mob Viewer, Material Builder

Goal: light retouch so the embedded toolkit feels like part of the site, better placement of controls, and comfortable phone layouts. The toolkit keeps its rendering; only colors, spacing and positions change.

## 1. Shared look (all three pages)
- Embed mode picks up our site colors (background, card, border, text, accent) and follows light/dark mode — the site tells the viewer which theme is active.
- Toolkit buttons, dropdowns and sliders get rounded pill shapes and our font; panel corners and borders match our cards.
- One shared page header: title, short subtitle, and the page's main actions as pill buttons on the right (stack under the title on phones).
- Viewer box: rounded on desktop, edge-to-edge on phones, height fits the screen minus header so nothing scrolls inside-and-outside at once.

## 2. 3D Viewer page
- Header actions: Open file, Sample build, Fullscreen.
- Inside viewer: left = Animation, right = Layers (vertical). Each panel gets a clear title and a collapse arrow; collapsed by default on phones.
- Phones: a small bottom toolbar inside the viewer with three icons (Animation, Layers, Reset camera) that open each panel as a bottom drawer instead of covering the build.
- Below the viewer: Build details + Materials (Chest/List) side by side on desktop, stacked on phones with Materials first. Chest grid shrinks to fit 9 columns on a 360px screen.
- Short hint chip on first load ("Drag to rotate · scroll to zoom"), dismissible.

## 3. Mob Viewer
- Mob picker becomes a searchable list on the left (desktop) / a dropdown above the viewer (phones).
- Skin, walk cycle and Save PNG move into one control row under the mob name.
- Viewer takes the remaining space; controls never overlap the mob.

## 4. Material Builder (admin)
- Two-column layout on desktop: item search/picker left, current list right; single column with sticky totals bar on phones.
- Group actions (clear, export, copy) into one pill row; destructive action separated and confirmed.
- Larger tap targets for +/- quantity on phones.

## Checks
- Screenshots at 390px, 820px and 1280px, light and dark, for each page.
- Confirm sample build loads, layers/animation still work, mob switching and PNG save work, material list edits still save.

## Technical details
- Theme: add an embed theme block in `public/mc-toolkit/css/shell.css` mapping toolkit CSS variables to values posted from the parent (`mc-toolkit:theme` postMessage with resolved HSL tokens + `dark` flag); parent sends on load and on theme change.
- `ToolkitFrame.tsx` gains an `actions` slot and shared header; `SchematicViewer.tsx` reuses it.
- Phone toolbar/drawers implemented in toolkit embed mode (`schematic.js` + `schematic.css`) under `html.embed` so the standalone toolkit is unaffected.
- Mob/materials layout changes scoped to `html.embed` selectors in their toolkit CSS; no rendering logic touched.
