/* Item viewer (3D items/blocks). */
(function () {
  'use strict';
  const {$, el, REPO, CDN, CATALOG_COMMIT, assets, byKey, SHAPES, centerShift, texUrl, loadImage, getComposite, makeIcon, isFlat, flatLayers} = window.MC;
  const WORLD = window.MC_WORLD;
  // liquids, fire and the portal as simple blocks (texture strips animate through their .mcmeta)
  (() => {
    const add = (id, tex, box, tint, uv) => {
      let ti = WORLD.tex.indexOf(tex); if (ti < 0) { WORLD.tex.push(tex); ti = WORLD.tex.length - 1; }
      const f = [ti, uv || [0, 0, 16, 16], 0, tint ? 0 : -1];
      WORLD.models['x_' + id] = [[box[0], box[1], [f, f, f, f, f, f]]];
      WORLD.items[id] = { p: [['x_' + id, 0, 0, 0, 0, 0]], t: tint ? [tint] : [] };
    };
    add('water', 'b:water_still', [[0, 0, 0], [16, 16, 16]], '#3f76e4');
    add('lava', 'b:lava_still', [[0, 0, 0], [16, 16, 16]]);
    add('nether_portal', 'b:nether_portal', [[0, 0, 6], [16, 16, 10]]);
    // flowing liquids: the flow texture is two blocks wide, the sides show its first half, the top its middle
    [['flowing_water', 'b:water_flow', '#3f76e4'], ['flowing_lava', 'b:lava_flow', null]].forEach(([id, tex, tint]) => {
      let ti = WORLD.tex.indexOf(tex); if (ti < 0) { WORLD.tex.push(tex); ti = WORLD.tex.length - 1; }
      const tn = tint ? 0 : -1, side = [ti, [0, 0.8, 8, 8.8], 0, tn], top = [ti, [4, 4, 12, 12], 0, tn];
      WORLD.models['x_' + id] = [[[0, 0, 0], [16, 14.22, 16], [side, side, side, side, top, side]]];
      WORLD.items[id] = { p: [['x_' + id, 0, 0, 0, 0, 0]], t: tint ? [tint] : [] };
    });
    // a source block on flat ground and the liquid spreading out from it (water: 7 blocks, lava: 3; each step lowers the surface by 1/9 or 2/9 of a block)
    const flow = (id, still, flowTex, R, step, tint) => {
      const T = (k) => { let i = WORLD.tex.indexOf(k); if (i < 0) { WORLD.tex.push(k); i = WORLD.tex.length - 1; } return i; };
      const tS = T(still), tF = T(flowTex), tG = T('b:stone'), tn = tint ? 0 : -1;
      const lvl = (i, j) => Math.abs(i) + Math.abs(j);
      const H = (i, j) => lvl(i, j) > R ? 0 : (8 - step * lvl(i, j)) / 9 * 16;
      // the game's corner height: weighted mean of the four cells around a corner (a source counts ten times, air counts as zero)
      const C = (ci, cj) => { let s = 0, w = 0; [[ci - 1, cj - 1], [ci, cj - 1], [ci - 1, cj], [ci, cj]].forEach(([a, b]) => { const wt = lvl(a, b) === 0 ? 10 : 1; s += H(a, b) * wt; w += wt; }); return s / w; };
      const p = [], q = [], pad = R + 1;
      for (let i = -pad; i <= pad; i++) for (let j = -pad; j <= pad; j++) {
        const g = [tG, [0, 0, 16, 16], 0, -1];
        WORLD.models['g_' + id + i + '_' + j] = [[[0, -16, 0], [16, 0, 16], [j === -pad ? g : 0, i === pad ? g : 0, j === pad ? g : 0, i === -pad ? g : 0, g, 0]]];
        p.push(['g_' + id + i + '_' + j, 0, 0, i, 0, j]);
        if (lvl(i, j) > R) continue;
        const x0 = i * 16, x1 = x0 + 16, z0 = j * 16, z1 = z0 + 16;
        const hNW = C(i, j), hNE = C(i + 1, j), hSE = C(i + 1, j + 1), hSW = C(i, j + 1);
        const d = lvl(i, j);
        const rot = Math.abs(i) >= Math.abs(j) ? (i > 0 ? 270 : 90) : (j > 0 ? 0 : 180);
        q.push([[[x0, hNW, z0], [x1, hNE, z0], [x1, hSE, z1], [x0, hSW, z1]], d === 0 ? tS : tF, d === 0 ? [0, 0, 16, 16] : [4, 4, 12, 12], d === 0 ? 0 : rot, tn]);
        // walls only towards cells without liquid
        const out = (a, b) => lvl(a, b) > R, hm = (u, v) => (u + v) / 32;
        if (out(i, j - 1)) q.push([[[x1, hNE, z0], [x0, hNW, z0], [x0, 0, z0], [x1, 0, z0]], tF, [0, 0, 8, hm(hNE, hNW)], 0, tn]);
        if (out(i + 1, j)) q.push([[[x1, hSE, z1], [x1, hNE, z0], [x1, 0, z0], [x1, 0, z1]], tF, [0, 0, 8, hm(hSE, hNE)], 0, tn]);
        if (out(i, j + 1)) q.push([[[x0, hSW, z1], [x1, hSE, z1], [x1, 0, z1], [x0, 0, z1]], tF, [0, 0, 8, hm(hSW, hSE)], 0, tn]);
        if (out(i - 1, j)) q.push([[[x0, hNW, z0], [x0, hSW, z1], [x0, 0, z1], [x0, 0, z0]], tF, [0, 0, 8, hm(hNW, hSW)], 0, tn]);
      }
      WORLD.items[id] = { p, q, t: tint ? [tint] : [] };
    };
    flow('flowing_water_flat', 'b:water_still', 'b:water_flow', 7, 1, '#3f76e4');
    flow('flowing_lava_flat', 'b:lava_still', 'b:lava_flow', 3, 2, null);
    // fire: two crossed planes
    ['fire', 'soul_fire'].forEach(id => {
      let ti = WORLD.tex.indexOf('b:' + id + '_0'); if (ti < 0) { WORLD.tex.push('b:' + id + '_0'); ti = WORLD.tex.length - 1; }
      const f = [ti, [0, 0, 16, 16], 0, -1];
      WORLD.models['x_' + id] = [[[0, 0, 8], [16, 16, 8], [f, 0, f, 0, 0, 0]], [[8, 0, 0], [8, 16, 16], [0, f, 0, f, 0, 0]]];
      WORLD.items[id] = { p: [['x_' + id, 0, 0, 0, 0, 0]], t: [] };
    });
  })();
  const LS = 'mc-item-viewer:v1';
  let st = 0;
  // ---------- Settings ----------
  const prefs = { bg: 'dark', orbit: true, speed: 2, biome: 'Default' };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) {}
  const savePrefs = () => { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (e) {} };
  const BGS = [['dark', 'Dark'], ['light', 'Light'], ['green', 'Green screen']];

  // ---------- Browser list ----------
  const PAGE = 120;
  let cat = 'all', shown = PAGE, results = [], current = null;
  const has3d = (a) => !!WORLD.items[a.id];

  function runSearch() {
    const q = $('#iv-search').value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    results = assets.filter(a => {
      if (cat === 'world' && !has3d(a)) return false;
      if (cat === 'block' && a.type !== 'block') return false;
      if (cat === 'item' && a.type !== 'item') return false;
      return words.every(w => a.search.includes(w));
    });
    if (words.length) {
      const rank = (a) => a.name.toLowerCase() === q ? 0 : a.name.toLowerCase().startsWith(q) ? 1 : 2;
      results.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    }
    shown = PAGE;
    renderResults();
  }
  function renderResults() {
    const box = $('#iv-results');
    box.textContent = '';
    results.slice(0, shown).forEach(a => {
      const b = el('button', 'tile');
      b.type = 'button';
      b.setAttribute('aria-pressed', current === a ? 'true' : 'false');
      b.dataset.key = a.key;
      b.title = a.name;
      b.appendChild(makeIcon(a));
      b.appendChild(el('span', 'tile-name', a.name));
      if (has3d(a)) b.appendChild(el('span', 'tag3d', '3D'));
      b.addEventListener('click', () => select(a));
      box.appendChild(b);
    });
    if (!results.length) box.appendChild(el('div', 'msg', 'Nothing matches.'));
    $('#iv-resultCount').textContent = `${results.length} ${results.length === 1 ? 'item' : 'items'}`;
    $('#iv-moreBtn').hidden = shown >= results.length;
  }
  function markTile() {
    document.querySelectorAll('#iv-results .tile').forEach(t => t.setAttribute('aria-pressed', current && t.dataset.key === current.key ? 'true' : 'false'));
  }

  // ---------- Selection ----------
  function select(a, noHash) {
    current = a;
    markTile();
    $('#iv-showName').textContent = a.name;
    $('#iv-showId').textContent = 'minecraft:' + a.id;
    const w = WORLD.items[a.id];
    const bd = $('#iv-badges');
    bd.textContent = '';
    bd.appendChild(el('span', 'badge' + (w ? ' on' : ''), w ? 'Appears in world (3D)' : 'Inventory item only'));
    bd.appendChild(el('span', 'badge', a.type === 'block' ? 'Block' : 'Item'));
    if (a.creative) bd.appendChild(el('span', 'badge', 'Creative only'));
    // inventory slot
    const slot = $('#iv-bigSlot');
    slot.textContent = '';
    slot.appendChild(makeIcon(a));
    const tb = $('#iv-tipbox');
    tb.textContent = a.name;
    tb.appendChild(el('small', '', 'minecraft:' + a.id));
    $('#iv-invNote').textContent = a.drawn ? 'Icon is rebuilt from the entity textures (the game draws this one itself).' : '';
    if (!noHash && Hub.current() === 'items') { try { history.replaceState(null, '', '#items/' + a.id); } catch (e) {} }
    show3d(a, w);
  }
  function step(d) {
    if (!results.length) return;
    let i = results.indexOf(current);
    i = i < 0 ? 0 : (i + d + results.length) % results.length;
    if (i >= shown) { shown = i + PAGE; renderResults(); }
    select(results[i]);
    const t = document.querySelector(`#iv-results .tile[data-key="${CSS.escape(results[i].key)}"]`);
    if (t) t.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Three.js ----------
  const stage = $('#iv-stage');
  const canvas = $('#iv-cv');
  let flatMode = false, renderer = null, scene, camera, controls, group = null, token = 0, home = null, haveGL = true;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
  } catch (e) { haveGL = false; }

  function resize() {
    if (!renderer) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);

  const texCache = new Map();
  function texUrl3d(k) {
    const kind = k.charAt(0), n = k.slice(2);
    if (kind === 'e') return `${CDN}/textures/entity/${n.split('/').map(encodeURIComponent).join('/')}.png`;
    return `${CDN}/${kind === 'b' ? 'blocks' : 'items'}/${encodeURIComponent(n)}.png`;
  }
  function loadTex(k) {
    if (!texCache.has(k)) {
      texCache.set(k, new Promise(resolve => {
        new THREE.TextureLoader().setCrossOrigin('anonymous').load(texUrl3d(k), (t) => {
          t.magFilter = THREE.NearestFilter;
          t.minFilter = THREE.NearestFilter;
          t.generateMipmaps = false;
          const im = t.image;
          if (k.charAt(0) !== 'e' && im.height > im.width && im.height % im.width === 0) {  // animated strip: one frame at a time
            const r = im.width / im.height, n = im.height / im.width;
            t.repeat.set(1, r);
            t.offset.set(0, 1 - r);
            // frame order and timing come from the .mcmeta next to the texture (default: every frame, 1 tick each)
            fetch(texUrl3d(k) + '.mcmeta').then(x => x.ok ? x.json() : null).catch(() => null).then(meta => {
              const an = (meta && meta.animation) || {}, ft = (an.frametime || 1) * 50;
              const seq = (an.frames || Array.from({ length: n }, (_, i) => i)).map(f => typeof f === 'number' ? { i: f, ms: ft } : { i: f.index, ms: (f.time || an.frametime || 1) * 50 }).filter(f => f.i < n);
              if (seq.length > 1) t.mcAnim = { r, seq, total: seq.reduce((a, f) => a + f.ms, 0) };
              resolve(t);
            });
            return;
          }
          resolve(t);
        }, undefined, () => resolve(null));
      }));
    }
    return texCache.get(k);
  }

  const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const D2R = Math.PI / 180;
  function corners(F, T) {
    return {
      north: [[T[0], T[1], F[2]], [F[0], T[1], F[2]], [F[0], F[1], F[2]], [T[0], F[1], F[2]]],
      east: [[T[0], T[1], T[2]], [T[0], T[1], F[2]], [T[0], F[1], F[2]], [T[0], F[1], T[2]]],
      south: [[F[0], T[1], T[2]], [T[0], T[1], T[2]], [T[0], F[1], T[2]], [F[0], F[1], T[2]]],
      west: [[F[0], T[1], F[2]], [F[0], T[1], T[2]], [F[0], F[1], T[2]], [F[0], F[1], F[2]]],
      up: [[F[0], T[1], F[2]], [T[0], T[1], F[2]], [T[0], T[1], T[2]], [F[0], T[1], T[2]]],
      down: [[F[0], F[1], T[2]], [T[0], F[1], T[2]], [T[0], F[1], F[2]], [F[0], F[1], F[2]]]
    };
  }
  function autoUV(face, F, T) {
    switch (face) {
      case 'north': return [16 - T[0], 16 - T[1], 16 - F[0], 16 - F[1]];
      case 'south': return [F[0], 16 - T[1], T[0], 16 - F[1]];
      case 'east': return [16 - T[2], 16 - T[1], 16 - F[2], 16 - F[1]];
      case 'west': return [F[2], 16 - T[1], T[2], 16 - F[1]];
      case 'up': return [F[0], F[2], T[0], T[2]];
      default: return [F[0], 16 - T[2], T[0], 16 - F[2]];
    }
  }
  const FACE_N = { north: [0, 0, -1], east: [1, 0, 0], south: [0, 0, 1], west: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] };
  const FACE_NAMES = ['north', 'east', 'south', 'west', 'up', 'down'];
  const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  const hexRGB = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

  // block entities the game draws from entity models (the block model alone misses these parts); boxes are read from the game's model layers
  // ---------- Biome tint: grass and foliage colours read from the game's colormaps ----------
  const BIOMES = [['Default', null], ['Plains', .8, .4], ['Forest', .7, .8], ['Birch forest', .6, .6], ['Dark forest', .7, .8, { dark: 1 }], ['Taiga', .25, .8, { w: '#3d57d6' }], ['Snowy plains', 0, .5, { w: '#3d57d6' }],
    ['Jungle', .95, .9, { w: '#14a2c5' }], ['Swamp', .8, .9, { g: '#6a7039', f: '#6a7039', w: '#617b64' }], ['Mangrove swamp', .8, .9, { g: '#6a7039', f: '#8db127', w: '#3a7a6a' }], ['Desert', 2, 0], ['Savanna', 1.2, 0],
    ['Badlands', 2, 0, { g: '#90814d', f: '#9e814d' }], ['Meadow', .5, .8, { w: '#0e4ecf' }], ['Cherry grove', .5, .8, { g: '#b6db61', f: '#b6db61', w: '#5db7ef' }], ['Windswept hills', .2, .3], ['Mushroom fields', .9, 1], ['Ocean', .5, .5], ['Warm ocean', .5, .5, { w: '#43d5ee' }], ['Cold ocean', .5, .5, { w: '#3d57d6' }], ['Frozen ocean', .5, .5, { w: '#3938c9' }]];
  const cmaps = {};
  const loadCmap = (n) => cmaps[n] || (cmaps[n] = new Promise(res => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); res(x.getImageData(0, 0, im.width, im.height)); } catch (e) { res(null); } };
    im.onerror = () => res(null); im.src = `${CDN}/textures/colormap/${n}.png`;
  }));
  const hx = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
  function biomeTint(hex, kind, bi, maps) {          // kind: 'g' grass or 'f' foliage
    const B = BIOMES.find(b => b[0] === bi); if (!B || !B[1] && B[1] !== 0) return hex;
    const o = B[3] || {};
    if (kind === 'w') return o.w || hex;
    if (o[kind]) return o[kind];
    const m = maps[kind]; if (!m) return hex;
    const t = Math.min(1, Math.max(0, B[1])), d = Math.min(1, Math.max(0, B[2])) * t;
    const px = Math.min(255, Math.floor((1 - t) * 255)), py = Math.min(255, Math.floor((1 - d) * 255)), i = (py * m.width + px) * 4;
    let r = m.data[i], g = m.data[i + 1], b = m.data[i + 2];
    if (kind === 'g' && o.dark) { const c = (((r << 16 | g << 8 | b) & 0xFEFEFE) + 0x28340A) >> 1; r = c >> 16 & 255; g = c >> 8 & 255; b = c & 255; }
    return hx(r, g, b);
  }
  const tintKind = (item) => { const h = item.t && item.t[0]; return h === '#7cbd6b' ? 'g' : h === '#48b518' ? 'f' : h === '#3f76e4' ? 'w' : null; };
  const BE_EXTRA = {
    bell: [{ tex: 'e:bell/bell_body', tsz: [32, 32], upright: 1, parts: [{ p: [8, 12, 8], boxes: [{ uv: [0, 0], o: [-3, -6, -3], s: [6, 7, 6] }] }, { p: [0, 0, 0], boxes: [{ uv: [0, 13], o: [4, 4, 4], s: [8, 2, 8] }] }] }],
    conduit: [{ tex: 'e:conduit/base', tsz: [32, 16], parts: [{ p: [8, 8, 8], boxes: [{ uv: [0, 0], o: [-3, -3, -3], s: [6, 6, 6] }] }] }],
  };
  const BE_ONLY = new Set(['conduit']);        // these replace the block model completely
  // lids that open: model elements that belong to the lid, hinge point and kind
  const LIDS = (id) => /(^|_)chest$/.test(id) ? { el: [1, 2], hinge: [8, 9, 1], kind: 'chest' } : /shulker_box$/.test(id) ? { el: [1], hinge: [8, 0, 8], kind: 'shulker' } : null;
  const boxPoly = (b, tw, th) => {       // same unwrap as the mob viewer's boxes (model space, y down)
    const g = b.g || 0, [ox, oy, oz] = b.o, [W, H, D] = b.s, [u, v] = b.uv;
    const x0 = ox - g, y0 = oy - g, z0 = oz - g, x1 = ox + W + g, y1 = oy + H + g, z1 = oz + D + g;
    return [
      [[x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0], [u + D, v + D, u + D + W, v + D + H], [0, 0, -1]],
      [[x1, y0, z1], [x0 - x1, 0, 0], [0, y1 - y0, 0], [u + 2 * D + W, v + D, u + 2 * D + 2 * W, v + D + H], [0, 0, 1]],
      [[x0, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], [u, v + D, u + D, v + D + H], [-1, 0, 0]],
      [[x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], [u + D + W, v + D, u + 2 * D + W, v + D + H], [1, 0, 0]],
      [[x0, y0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + D, v, u + D + W, v + D], [0, -1, 0]],
      [[x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + D + W, v, u + D + 2 * W, v + D], [0, 1, 0]],
    ];
  };
  function addEntityBuckets(buckets, box, layer) {
    const [tw, th] = layer.tsz;
    let b = buckets.get(layer.tex); if (!b) { b = { pos: [], uv: [], col: [], idx: [] }; buckets.set(layer.tex, b); }
    layer.parts.forEach((pt) => pt.boxes.forEach((bx) => boxPoly(bx, tw, th).forEach(([O, U, V, r, n]) => {
      const c = [O, [O[0] + U[0], O[1] + U[1], O[2] + U[2]], [O[0] + U[0] + V[0], O[1] + U[1] + V[1], O[2] + U[2] + V[2]], [O[0] + V[0], O[1] + V[1], O[2] + V[2]]];
      const t = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
      // block space: x stays, y and z are mirrored (entity models are drawn upside down), then pixels -> blocks
      const pts = c.map((p) => layer.upright ? new THREE.Vector3(p[0] + pt.p[0], p[1] + pt.p[1], p[2] + pt.p[2]).multiplyScalar(1 / 16) : new THREE.Vector3(p[0] + pt.p[0], 16 - (p[1] + pt.p[1]), 16 - (p[2] + pt.p[2])).multiplyScalar(1 / 16));
      const nn = layer.upright ? n : [n[0], -n[1], -n[2]];
      const sh = nn[0] * nn[0] * 0.6 + nn[1] * nn[1] * (nn[1] > 0 ? 1 : 0.5) + nn[2] * nn[2] * 0.8;
      const a = pts[1].clone().sub(pts[0]), bb = pts[2].clone().sub(pts[0]), cr = a.clone().cross(bb);
      if (cr.lengthSq() < 1e-12) return;
      const flip = cr.x * nn[0] + cr.y * nn[1] + cr.z * nn[2] < 0, base = b.pos.length / 3;
      pts.forEach((p, i) => { b.pos.push(p.x, p.y, p.z); b.uv.push(t[i][0] / tw, 1 - t[i][1] / th); b.col.push(sh, sh, sh); box.expandByPoint(p); });
      if (flip) b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    })));
  }
  function buildBuckets(item, id, maps) {
    const buckets = new Map();
    const lid = LIDS(id), lidBuckets = new Map();
    let lidPivot = null, lidDir = 1;
    const kind = tintKind(item), tints = (item.t || []).map(h => hexRGB(kind && maps ? biomeTint(h, kind, prefs.biome, maps) : h));
    const box = new THREE.Box3();
    const xf = (p, rx, ry, dx, dy, dz) => { const v = new THREE.Vector3(p[0], p[1], p[2]).subScalar(8); if (rx) v.applyAxisAngle(AX.x, -rx * D2R); if (ry) v.applyAxisAngle(AX.y, -ry * D2R); v.addScalar(8); v.x += dx * 16; v.y += dy * 16; v.z += dz * 16; return v.multiplyScalar(1 / 16); };
    if (!BE_ONLY.has(id)) item.p.forEach(([mid, rx, ry, dx, dy, dz]) => {
      if (lid && !lidPivot) { lidPivot = xf(lid.hinge, rx, ry, dx, dy, dz); lidDir = lid.kind === 'chest' ? (xf([8, 10, 15], rx, ry, dx, dy, dz).z - lidPivot.z < 0 ? 1 : -1) : 1; }
      WORLD.models[mid].forEach((e, ei) => {
        const isLid = !!lid && lid.el.indexOf(ei) >= 0, BK = isLid ? lidBuckets : buckets;
        const F = e[0], T = e[1];
        const rot = e[3] || null;
        const noShade = !!e[4];
        const cs = corners(F, T);
        FACE_NAMES.forEach((fn, fi) => {
          const f = e[2][fi];
          if (!f) return;
          const uvIn = f[1] || autoUV(fn, F, T);
          const rotUV = (f[2] || 0) / 90;
          const ti = f[3] === undefined ? -1 : f[3];
          const uvc = [[uvIn[0], uvIn[1]], [uvIn[2], uvIn[1]], [uvIn[2], uvIn[3]], [uvIn[0], uvIn[3]]];
          const off = ei * 0.002, nrm = FACE_N[fn];
          const pts = cs[fn].map(c => {
            const v = new THREE.Vector3(c[0] + nrm[0] * off, c[1] + nrm[1] * off, c[2] + nrm[2] * off);
            if (rot) {
              const o = V(rot[0]);
              v.sub(o).applyAxisAngle(AX[rot[1]], rot[2] * D2R);
              if (rot[3]) {
                const s = 1 / Math.cos(rot[2] * D2R);
                if (rot[1] !== 'x') v.x *= s;
                if (rot[1] !== 'y') v.y *= s;
                if (rot[1] !== 'z') v.z *= s;
              }
              v.add(o);
            }
            v.subScalar(8);
            if (rx) v.applyAxisAngle(AX.x, -rx * D2R);
            if (ry) v.applyAxisAngle(AX.y, -ry * D2R);
            v.addScalar(8);
            v.x += dx * 16; v.y += dy * 16; v.z += dz * 16;
            return v.multiplyScalar(1 / 16);
          });
          const n = new THREE.Vector3().subVectors(pts[3], pts[0]).cross(new THREE.Vector3().subVectors(pts[1], pts[0]));
          if (n.lengthSq() < 1e-12) return;
          n.normalize();
          const sh = noShade ? 1 : n.x * n.x * 0.6 + n.y * n.y * (n.y > 0 ? 1 : 0.5) + n.z * n.z * 0.8;
          const tc = ti >= 0 && tints[ti] ? tints[ti] : [1, 1, 1];
          let b = BK.get(f[0]);
          if (!b) { b = { pos: [], uv: [], col: [], idx: [] }; BK.set(f[0], b); }
          const base = b.pos.length / 3;
          pts.forEach((p, i) => {
            b.pos.push(p.x, p.y, p.z);
            const u = uvc[(i - rotUV + 8) % 4];
            b.uv.push(u[0] / 16, 1 - u[1] / 16);
            b.col.push(sh * tc[0], sh * tc[1], sh * tc[2]);
            box.expandByPoint(p);
          });
          b.idx.push(base, base + 3, base + 2, base, base + 2, base + 1);
        });
      });
    });
    // free-form quads (sloped liquid surfaces): [4 points in pixels, texture index, uv rect, uv rotation, tint index]
    (item.q || []).forEach(([P, ti, uvIn, rot, tn]) => {
      const pts = P.map(c => new THREE.Vector3(c[0], c[1], c[2]).multiplyScalar(1 / 16));
      const n = new THREE.Vector3().subVectors(pts[3], pts[0]).cross(new THREE.Vector3().subVectors(pts[1], pts[0]));
      if (n.lengthSq() < 1e-12) return;
      n.normalize();
      const sh = n.x * n.x * 0.6 + n.y * n.y * (n.y > 0 ? 1 : 0.5) + n.z * n.z * 0.8, tc = tn >= 0 && tints[tn] ? tints[tn] : [1, 1, 1];
      const uvc = [[uvIn[0], uvIn[1]], [uvIn[2], uvIn[1]], [uvIn[2], uvIn[3]], [uvIn[0], uvIn[3]]], rr = (rot || 0) / 90;
      let b = buckets.get(ti); if (!b) { b = { pos: [], uv: [], col: [], idx: [] }; buckets.set(ti, b); }
      const base = b.pos.length / 3;
      pts.forEach((p, i) => { b.pos.push(p.x, p.y, p.z); const u = uvc[(i - rr + 8) % 4]; b.uv.push(u[0] / 16, 1 - u[1] / 16); b.col.push(sh * tc[0], sh * tc[1], sh * tc[2]); box.expandByPoint(p); });
      b.idx.push(base, base + 3, base + 2, base, base + 2, base + 1);
    });
    (BE_EXTRA[id] || []).forEach((l) => addEntityBuckets(buckets, box, l));
    return { buckets, box, lid: lid && lidBuckets.size ? { buckets: lidBuckets, pivot: lidPivot, dir: lidDir, kind: lid.kind } : null };
  }

  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  let lidGroup = null, animTex = [];
  const biomeWrap = $('#iv-biomeWrap'), biomeSel = $('#iv-biome');
  BIOMES.forEach(b => { const o = document.createElement('option'); o.value = b[0]; o.textContent = b[0]; biomeSel.appendChild(o); });
  biomeSel.addEventListener('change', () => { prefs.biome = biomeSel.value; savePrefs(); if (current) show3d(current, WORLD.items[current.id]); });
  const openWrap = $('#iv-openWrap'), openInp = $('#iv-open');
  openInp.addEventListener('input', applyOpen);
  function disposeGroup() {
    if (!group) return;
    scene.remove(group);
    group.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); if (o.material && !o.userData.keep) o.material.dispose(); });
    group = null;
  }

  async function show3d(a, w) {
    const my = ++token;
    const flat = $('#iv-flat');
    const vbar = $('#iv-vbar');
    flat.hidden = true;
    flat.textContent = '';
    if (!w || !haveGL) {
      disposeGroup(); lidGroup = null; openWrap.hidden = true; biomeWrap.hidden = true;
      canvas.style.visibility = 'hidden';
      ['#iv-orbitBtn', '#iv-resetBtn'].forEach(s => { $(s).hidden = true; });
      $('#iv-pngBtn').hidden = false;
      flatMode = true;
      document.querySelector('.spd').hidden = true;
      $('#iv-hintline').hidden = true;
      flat.hidden = false;
      const big = makeIcon(a);
      flat.appendChild(big);
      flat.appendChild(el('p', '', haveGL ? 'This one is only an item. It never shows up as a 3D object placed in the world, so there is nothing to orbit.' : 'Your browser could not start WebGL, so the 3D view is unavailable.'));
      return;
    }
    flatMode = false;
    ['#iv-orbitBtn', '#iv-resetBtn', '#iv-pngBtn'].forEach(s => { $(s).hidden = false; });
    document.querySelector('.spd').hidden = false;
    $('#iv-hintline').hidden = false;
    $('#iv-spin').hidden = false;
    const bkind = tintKind(w);
    biomeWrap.hidden = !bkind;
    const maps = bkind ? { g: await loadCmap('grass'), f: await loadCmap('foliage') } : null;
    if (my !== token) return;
    const { buckets, box, lid } = buildBuckets(w, a.id, maps);
    const tk = (k) => typeof k === 'string' ? k : WORLD.tex[k];
    const keys = [...buckets.keys()];
    const lidKeys = lid ? [...lid.buckets.keys()] : [];
    const texs = await Promise.all(keys.map(k => loadTex(tk(k))));
    const lidTexs = await Promise.all(lidKeys.map(k => loadTex(tk(k))));
    if (my !== token) return;
    $('#iv-spin').hidden = true;
    disposeGroup();
    group = new THREE.Group();
    keys.forEach((k, i) => {
      const t = texs[i];
      if (!t) return;
      const b = buckets.get(k);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setIndex(b.idx);
      const m = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, alphaTest: 0.05, side: THREE.FrontSide });
      const mesh = new THREE.Mesh(g, m);
      mesh.userData.keep = false;
      group.add(mesh);
    });
    animTex = [...texs, ...lidTexs].filter(t => t && t.mcAnim);
    lidGroup = null;
    if (lid) {
      lidGroup = new THREE.Group(); lidGroup.position.copy(lid.pivot); lidGroup.userData.lid = lid;
      lidKeys.forEach((k, i) => {
        const t = lidTexs[i], b = lid.buckets.get(k); if (!t) return;
        const pos = b.pos.slice(); for (let j = 0; j < pos.length; j += 3) { pos[j] -= lid.pivot.x; pos[j + 1] -= lid.pivot.y; pos[j + 2] -= lid.pivot.z; }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setIndex(b.idx);
        lidGroup.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, alphaTest: 0.05, side: THREE.FrontSide })));
      });
      group.add(lidGroup);
    }
    openWrap.hidden = !lid; applyOpen();
    // textures are cached, so keep them alive when materials are disposed
    const size = new THREE.Vector3(), centre = new THREE.Vector3();
    box.getSize(size); box.getCenter(centre);
    const radius = Math.max(size.length() / 2, 0.3);
    // ground shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.6, radius * 2.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(centre.x, box.min.y - 0.01, centre.z);
    sh.name = 'shadow';
    sh.visible = prefs.bg !== 'green';
    sh.renderOrder = -1;
    group.add(sh);
    scene.add(group);
    const dist = radius / Math.sin((camera.fov * D2R) / 2) * 1.08;
    home = { target: centre.clone(), dist, dir: new THREE.Vector3(1, 0.75, -1).normalize() };
    controls.minDistance = radius * 0.8;
    controls.maxDistance = dist * 3;
    resetView();
    canvas.style.visibility = 'visible';
    resize();
  }
  function applyOpen() {
    if (!lidGroup) return;
    const l = lidGroup.userData.lid, o = parseFloat(openInp.value) || 0;
    lidGroup.position.copy(l.pivot);
    if (l.kind === 'chest') lidGroup.rotation.set(l.dir * o * Math.PI / 2, 0, 0); else { lidGroup.position.y += o * 8 / 16; lidGroup.rotation.set(0, o * 270 * D2R, 0); }
  }
  function resetView() {
    if (!home) return;
    controls.target.copy(home.target);
    camera.position.copy(home.target).addScaledVector(home.dir, home.dist);
    camera.lookAt(home.target);
    controls.update();
  }

  function loop() {
    requestAnimationFrame(loop);
    if (!renderer || Hub.current() !== 'items') return;
    controls.autoRotate = prefs.orbit;
    controls.autoRotateSpeed = prefs.speed;
    controls.update();
    const now = performance.now();
    animTex.forEach(t => {            // animated block textures (water, lava, fire, portals ...)
      const a = t.mcAnim; let m = now % a.total, f = a.seq[0];
      for (let i = 0; i < a.seq.length; i++) { if (m < a.seq[i].ms) { f = a.seq[i]; break; } m -= a.seq[i].ms; }
      t.offset.y = 1 - a.r * (f.i + 1);
    });
    renderer.render(scene, camera);
  }

  // ---------- Controls ----------
  function applyPrefs() {
    biomeSel.value = BIOMES.some(b => b[0] === prefs.biome) ? prefs.biome : 'Default';
    $('#iv-orbitBtn').setAttribute('aria-pressed', prefs.orbit ? 'true' : 'false');
    $('#iv-speed').value = prefs.speed;
    stage.dataset.bg = prefs.bg;
    const nm = (BGS.find(b => b[0] === prefs.bg) || BGS[0])[1];
    $('#iv-bgBtn').textContent = 'Background: ' + nm;
    if (group) { const s = group.getObjectByName('shadow'); if (s) s.visible = prefs.bg !== 'green'; }
  }
  $('#iv-orbitBtn').addEventListener('click', () => { prefs.orbit = !prefs.orbit; applyPrefs(); savePrefs(); });
  $('#iv-speed').addEventListener('input', (e) => { prefs.speed = parseFloat(e.target.value); savePrefs(); });
  $('#iv-resetBtn').addEventListener('click', resetView);
  $('#iv-bgBtn').addEventListener('click', () => {
    const i = BGS.findIndex(b => b[0] === prefs.bg);
    prefs.bg = BGS[(i + 1) % BGS.length][0];
    applyPrefs(); savePrefs();
  });
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // Flat (2D) items: the sprite alone, scaled up with hard pixels, transparent background
  async function exportFlat(asset) {
    const layers = asset.t === 'f' ? asset.L : (asset.right || asset.top);
    const url = await getComposite(layers);
    const img = url && await loadImage(url);
    if (!img) return;
    const smooth = layers[0][0].charAt(0) === 'd';
    const side = Math.max(img.naturalWidth, img.naturalHeight);
    const scale = smooth ? 1 : Math.max(1, Math.round(1024 / side));
    const c = document.createElement('canvas');
    c.width = img.naturalWidth * scale; c.height = img.naturalHeight * scale;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = smooth;
    x.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => b && download(b, asset.id + '.png'));
  }
  $('#iv-pngBtn').addEventListener('click', () => {
    if (!current) return;
    if (flatMode || !renderer || !group) { exportFlat(current); return; }
    const shadow = group.getObjectByName('shadow');
    if (shadow) shadow.visible = false;      // the PNG is just the item: no shadow, no background
    renderer.render(scene, camera);
    canvas.toBlob((blob) => {
      if (shadow) shadow.visible = prefs.bg !== 'green';
      if (blob) download(blob, current.id + '-3d.png');
    });
  });
  $('#iv-prevBtn').addEventListener('click', () => step(-1));
  $('#iv-nextBtn').addEventListener('click', () => step(1));
  $('#iv-moreBtn').addEventListener('click', () => { shown += PAGE; renderResults(); });
  $('#iv-search').addEventListener('input', () => { clearTimeout(st); st = setTimeout(runSearch, 120); });
  $('#iv-search').addEventListener('keydown', (e) => { if (e.key === 'Enter' && results[0]) { select(results[0]); } });
  document.querySelectorAll('#v-items [data-cat]').forEach(b => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    document.querySelectorAll('#v-items [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    runSearch();
  }));
  function setZen(on) {
    document.body.classList.toggle('zen', on);
    $('#iv-zenExit').hidden = !on;
    resize();
  }
  $('#iv-zenBtn').addEventListener('click', () => setZen(true));
  $('#iv-zenExit').addEventListener('click', () => setZen(false));
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA)$/.test((e.target.tagName || ''));
    if (e.key === 'Escape' && document.body.classList.contains('zen')) setZen(false);
    if (typing || Hub.current() !== 'items') return;
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === ' ') { e.preventDefault(); prefs.orbit = !prefs.orbit; applyPrefs(); savePrefs(); }
  });

  // ---------- Boot + hub ----------
  function open(id) { const a = byKey.get(id); if (a && a !== current) select(a); }
  Hub.register('items', {
    init(id) {
      applyPrefs();
      runSearch();
      resize();
      if (renderer) loop();
      const start = byKey.get(id) || byKey.get('grass_block') || results[0];
      if (start) select(start, true);
    },
    show(id) { resize(); if (id) open(id); },
    hash: () => 'items' + (current ? '/' + current.id : ''),
  });
})();
