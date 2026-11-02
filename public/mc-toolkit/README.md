# MC Toolkit

Static site, no build step for the app itself: open `index.html` (or serve the folder).

```
index.html            page markup: nav + the four views (schematic, materials, items, mobs)
css/
  base.css            variables, Minecraft-style controls
  materials.css       materials tool layout + item adder
  icons.css           flat / isometric / shaped icons (shared)
  materials-list.css  chest GUI, material list, library check, tooltip, clean view
  items.css           item viewer
  shell.css           app shell (top nav)
  schematic.css       schematic viewer + floating docks
  mobs.css            mobs tab
js/
  data/catalog.js     GENERATED item catalog + inventory icons   (build_catalog.py / build_viewer.py)
  data/world.js       GENERATED 3D block/entity models            (build_viewer.py)
  core.js             catalog -> assets, texture + icon helpers (window.MC)
  hub.js              tabs, hash routing, cross-tool calls (window.Hub)
  materials.js        materials tool
  items.js            item viewer (three.js)
  mobs.js             mob viewer: model definitions + renderer
  schematic.js        schematic viewer
  main.js             boot (Hub.route())
build_viewer.py       builds data/world.js and extends data/catalog.js
```

Script order in `index.html` matters: catalog -> core -> hub -> tools -> main.

## Rebuilding the data
```
py build_catalog.py mc-assets js/data/catalog.js
py build_viewer.py  mc-assets js/data/catalog.js js/data/world.js
```
