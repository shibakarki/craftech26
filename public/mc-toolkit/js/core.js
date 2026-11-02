/* Core: catalog -> assets, texture/icon helpers. Exposes window.MC for every tool. */
(function () {
  'use strict';
  const { CATALOG_COMMIT, ICONS, CATALOG } = window.MC_CATALOG;
  const REPO = 'shibakarki/mc-assets';
  const CDN = `https://cdn.jsdelivr.net/gh/${REPO}@${CATALOG_COMMIT}`;
  const $ = (s) => document.querySelector(s);
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const assets = [];
  const byKey = new Map();
  // ---------- Stack sizes ----------
  const UNSTACKABLE = /(_sword|_pickaxe|_axe|_shovel|_hoe|_spear|_helmet|_chestplate|_leggings|_boots|_horse_armor|_wolf_armor|_nautilus_armor|_boat|_raft|_chest_boat|_chest_raft|minecart|_bed|_stew|_soup|_bucket|_shulker_box|_banner_pattern|_potion)$|^(music_disc_.+|shulker_box|bow|crossbow|shield|trident|mace|fishing_rod|carrot_on_a_stick|warped_fungus_on_a_stick|shears|flint_and_steel|elytra|saddle|totem_of_undying|spyglass|brush|compass|clock|recovery_compass|enchanted_book|written_book|writable_book|knowledge_book|potion|bundle|goat_horn|cake|bed|.+_bundle|wolf_armor|debug_stick|splash_potion|lingering_potion)$/;
  const STACK_16 = /(_sign|_banner|_hanging_sign)$|^(bucket|ender_pearl|egg|blue_egg|brown_egg|snowball|honey_bottle)$/;

  function stackSize(asset, real) {
    if (!asset || real === false) return 64;
    if (UNSTACKABLE.test(asset.id)) return 1;
    if (STACK_16.test(asset.id)) return 16;
    return 64;
  }

  // ---------- Shapes (non-cube blocks) ----------
  // Boxes are [x0, y0, z0, x1, y1, z1] in a unit cube (y is up, z is toward the viewer).
  const SHAPES = {
    slab: [[0, 0, 0, 1, .5, 1]],
    stairs: [[0, 0, 0, 1, 1, .5], [0, 0, .5, 1, .5, 1]],
    wall: [[.25, 0, .25, .75, 1, .75], [0, 0, .3125, 1, .875, .6875]],
    fence: [[.375, 0, .375, .625, 1, .625], [0, .375, .4375, 1, .5625, .5625], [0, .75, .4375, 1, .9375, .5625]],
    gate: [[0, .3125, .4375, .125, 1, .5625], [.875, .3125, .4375, 1, 1, .5625], [.125, .375, .4375, .875, .5625, .5625], [.125, .75, .4375, .875, .9375, .5625]],
    plate: [[.0625, 0, .0625, .9375, .0625, .9375]],
    button: [[.3125, 0, .4375, .6875, .25, .5625]],
    carpet: [[0, 0, 0, 1, .0625, 1]],
    trapdoor: [[0, 0, 0, 1, .1875, 1]],
    layer: [[0, 0, 0, 1, .125, 1]],
    h6: [[0, 0, 0, 1, .375, 1]],
    h12: [[0, 0, 0, 1, .75, 1]],
    h13: [[0, 0, 0, 1, .8125, 1]],
    h9: [[0, 0, 0, 1, .5625, 1]]
  };
  function centerShift(shape) {
    const boxes = SHAPES[shape];
    const minY = Math.min(...boxes.map(b => b[1]));
    const maxY = Math.max(...boxes.map(b => b[4]));
    return .5 - (minY + maxY) / 2;
  }
  const PLATE_SHAPES = new Set(Object.keys(SHAPES));

  // ---------- Building assets from the catalog ----------
  function buildAssets() {
    assets.length = 0;
    byKey.clear();
    CATALOG.forEach(c => {
      const a = {
        key: c.id, id: c.id, name: c.n, t: c.t,
        type: c.b ? 'block' : 'item',
        creative: !!c.cr,
        drawn: !!c.dr,
        vo: !!c.vo,                    // viewer-only variants (large chests): not real items, hidden from the material list
        status: c.t === 'm' ? 'missing' : 'ok',
        why: c.why || '', need: c.need || '',
        L: c.L, top: c.top, left: c.left, right: c.right, sh: PLATE_SHAPES.has(c.sh) ? c.sh : null
      };
      a.search = (a.name + ' ' + a.id).toLowerCase();
      assets.push(a);
      byKey.set(a.key, a);
    });
    // fluids, fire and portals are not items, but they are blocks worth looking at in 3D (models: items.js)
    [['water', 'Water', 'water_still'], ['lava', 'Lava', 'lava_still'], ['nether_portal', 'Nether Portal', 'nether_portal'], ['fire', 'Fire', 'fire_0'], ['soul_fire', 'Soul Fire', 'soul_fire_0'], ['flowing_water', 'Flowing Water', 'water_flow'], ['flowing_lava', 'Flowing Lava', 'lava_flow'], ['flowing_water_flat', 'Flowing Water (on flat land)', 'water_flow'], ['flowing_lava_flat', 'Flowing Lava (on flat land)', 'lava_flow']].forEach(([id, n, tx]) => {
      if (byKey.has(id)) return;
      const a = { key: id, id, name: n, t: 'f', type: 'block', creative: false, drawn: false, vo: true, status: 'ok', why: '', need: '', L: [['b:' + tx]], top: null, left: null, right: null, sh: null };
      a.search = (a.name + ' ' + a.id).toLowerCase();
      assets.push(a); byKey.set(id, a);
    });
    assets.sort((a, b) => a.name.localeCompare(b.name));
  }

  // ---------- Textures: composite layers, first frame of animated strips, tints ----------
  const texUrl = (ref) => ref.charAt(0) === 'd'
    ? (ICONS[ref.slice(2)] || '')
    : `${CDN}/${ref.charAt(0) === 'b' ? 'blocks' : 'items'}/${encodeURIComponent(ref.slice(2))}.png`;

  function loadImage(url) {
    return new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }
  function tintCanvas(src, color) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(src, 0, 0);
    return c;
  }
  // layers: [[ref, tint?], ...]. Returns a URL (or data URL) of the combined first frame, or null if nothing loads.
  async function composeLayers(layers) {
    const imgs = await Promise.all(layers.map(l => loadImage(texUrl(l[0]))));
    const ok = imgs.filter(Boolean);
    if (!ok.length) return null;
    const isStrip = (im) => im.naturalHeight > im.naturalWidth && im.naturalHeight % im.naturalWidth === 0;
    if (layers.length === 1 && !layers[0][1] && imgs[0] && !isStrip(imgs[0])) return texUrl(layers[0][0]);
    try {
      const size = Math.max(...ok.map(im => im.naturalWidth));
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      layers.forEach((l, i) => {
        const im = imgs[i];
        if (!im) return;
        const w = im.naturalWidth, h = isStrip(im) ? w : im.naturalHeight;
        let part = document.createElement('canvas');
        part.width = w; part.height = h;
        const px = part.getContext('2d');
        px.imageSmoothingEnabled = false;
        px.drawImage(im, 0, 0, w, h, 0, 0, w, h);
        if (l[1]) part = tintCanvas(part, l[1]);
        ctx.drawImage(part, 0, 0, w, h, 0, 0, size, size);
      });
      return c.toDataURL();
    } catch (e) { return texUrl(layers[0][0]); }
  }
  const compCache = new Map();
  function getComposite(layers) {
    if (!layers || !layers.length) return Promise.resolve(null);
    const key = layers.map(l => l[0] + '|' + (l[1] || '')).join('+');
    if (!compCache.has(key)) compCache.set(key, composeLayers(layers));
    return compCache.get(key);
  }
  function setBg(node, layers) {
    if (!layers || !layers.length) return;
    getComposite(layers).then(u => { if (u) node.style.backgroundImage = `url('${u}')`; });
  }

  // ---------- Icons ----------
  function isFlat(asset, flatOverride) { return asset.t === 'f' || flatOverride === true; }
  function flatLayers(asset) { return asset.t === 'f' ? asset.L : (asset.right || asset.top); }

  function addBox(cube, b, r, dy) {
    const x0 = b[0], y0 = b[1], z0 = b[2], x1 = b[3], y1 = b[4], z1 = b[5];
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const gy0 = y0 + dy, gy1 = y1 + dy;
    const defs = [
      ['top', r.top, w, d, (x0 + x1) / 2 - .5, .5 - gy1, (z0 + z1) / 2 - .5, ' rotateX(90deg)', x0, w, z0, d],
      ['left', r.left, d, h, x0 - .5, .5 - (gy0 + gy1) / 2, (z0 + z1) / 2 - .5, ' rotateY(-90deg)', z0, d, 1 - y1, h],
      ['right', r.right, w, h, (x0 + x1) / 2 - .5, .5 - (gy0 + gy1) / 2, z1 - .5, '', x0, w, 1 - y1, h]
    ];
    defs.forEach(([name, layers, wu, hu, tx, ty, tz, rot, u0, uw, v0, vh]) => {
      const f = el('div', 'face ' + name);
      f.style.left = '50%';
      f.style.top = '50%';
      f.style.width = `calc(var(--c) * ${wu} + 1px)`;
      f.style.height = `calc(var(--c) * ${hu} + 1px)`;
      f.style.marginLeft = `calc(var(--c) * ${-wu / 2} - .5px)`;
      f.style.marginTop = `calc(var(--c) * ${-hu / 2} - .5px)`;
      f.style.transform = `translate3d(calc(var(--c) * ${tx}), calc(var(--c) * ${ty}), calc(var(--c) * ${tz}))${rot}`;
      f.style.backgroundSize = `${100 / uw}% ${100 / vh}%`;
      f.style.backgroundPosition = `${uw >= .999 ? 0 : u0 / (1 - uw) * 100}% ${vh >= .999 ? 0 : v0 / (1 - vh) * 100}%`;
      setBg(f, layers);
      cube.appendChild(f);
    });
  }

  function makeIcon(asset, flatOverride) {
    const ico = el('div', 'ico');
    if (!asset || asset.status === 'missing') {
      ico.appendChild(el('div', 'q', '?'));
      return ico;
    }
    if (isFlat(asset, flatOverride)) {
      const layers = flatLayers(asset);
      const img = new Image();
      img.alt = ''; img.draggable = false;
      if (layers[0][0].charAt(0) === 'd') img.className = 'smooth';  // pre-rendered icons are larger than the slot
      if (layers.length === 1 && !layers[0][1]) img.src = texUrl(layers[0][0]);
      getComposite(layers).then(u => { if (u) img.src = u; });
      ico.appendChild(img);
      return ico;
    }
    const r = { top: asset.top, left: asset.left, right: asset.right };
    const wrap = el('div', 'cube-wrap');
    const cube = el('div', 'cube');
    if (asset.t === 's' && asset.sh) {
      const dy = centerShift(asset.sh);
      SHAPES[asset.sh].forEach(b => addBox(cube, b, r, dy));
    } else {
      [['top', r.top], ['left', r.left], ['right', r.right]].forEach(([name, layers]) => {
        const f = el('div', 'face ' + name);
        setBg(f, layers);
        cube.appendChild(f);
      });
    }
    wrap.appendChild(cube);
    ico.appendChild(wrap);
    return ico;
  }

  buildAssets();
  window.MC = { $, el, REPO, CDN, CATALOG_COMMIT, assets, byKey, stackSize, SHAPES, centerShift, texUrl, loadImage, getComposite, makeIcon, isFlat, flatLayers };
})();
