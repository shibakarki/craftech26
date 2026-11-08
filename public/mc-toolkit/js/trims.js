(() => {
'use strict';
/* TRIMS — armor trim visualizer: 3D mannequin + inventory icons. Pattern textures are grayscale; the game maps each gray
   level to one of 8 colors of the material's palette (textures/palettes/trim/<material>.png, key: trim_base.png). */
const { $, el, CDN } = window.MC;
const url = (p) => `${CDN}/${p.split('/').map(encodeURIComponent).join('/')}`;

const PATTERNS = [
  ['sentry', 'Sentry', 'Pillager outpost'], ['dune', 'Dune', 'Desert pyramid'], ['coast', 'Coast', 'Shipwreck'], ['wild', 'Wild', 'Jungle temple'],
  ['tide', 'Tide', 'Ocean monument'], ['ward', 'Ward', 'Ancient city'], ['vex', 'Vex', 'Woodland mansion'], ['rib', 'Rib', 'Nether fortress'],
  ['snout', 'Snout', 'Bastion remnant'], ['eye', 'Eye', 'Stronghold'], ['spire', 'Spire', 'End city'], ['silence', 'Silence', 'Ancient city'],
  ['raiser', 'Raiser', 'Trail ruins'], ['shaper', 'Shaper', 'Trail ruins'], ['host', 'Host', 'Trail ruins'], ['wayfinder', 'Wayfinder', 'Trail ruins'],
  ['flow', 'Flow', 'Trial chambers'], ['bolt', 'Bolt', 'Trial chambers'],
].map(([id, name, where]) => ({ id, name, where }));
const MATS = [
  ['quartz', 'Quartz', 'quartz'], ['iron', 'Iron', 'iron_ingot'], ['netherite', 'Netherite', 'netherite_ingot'], ['redstone', 'Redstone', 'redstone'],
  ['copper', 'Copper', 'copper_ingot'], ['gold', 'Gold', 'gold_ingot'], ['emerald', 'Emerald', 'emerald'], ['diamond', 'Diamond', 'diamond'],
  ['lapis', 'Lapis', 'lapis_lazuli'], ['amethyst', 'Amethyst', 'amethyst_shard'], ['resin', 'Resin', 'resin_brick'],
].map(([id, name, item]) => ({ id, name, item }));
const ARMORS = [
  { id: 'leather', name: 'Leather', item: 'leather', eq: 'leather' }, { id: 'copper', name: 'Copper', item: 'copper', eq: 'copper' },
  { id: 'chainmail', name: 'Chainmail', item: 'chainmail', eq: 'chainmail' }, { id: 'iron', name: 'Iron', item: 'iron', eq: 'iron' },
  { id: 'gold', name: 'Gold', item: 'golden', eq: 'gold' }, { id: 'diamond', name: 'Diamond', item: 'diamond', eq: 'diamond' },
  { id: 'netherite', name: 'Netherite', item: 'netherite', eq: 'netherite' }, { id: 'turtle', name: 'Turtle (helmet)', item: 'turtle', eq: 'turtle_scute', only: 'helmet' },
];
const PIECES = [['helmet', 'Helmet'], ['chestplate', 'Chestplate'], ['leggings', 'Leggings'], ['boots', 'Boots']];
const DARKER = new Set(['iron', 'gold', 'diamond', 'netherite', 'copper']);   // trim in the same metal as the armor uses the darker palette
const LEATHER = [160, 101, 64];

const mkPiece = () => ({ on: true, armor: 'diamond', pattern: 'sentry', mat: 'quartz', trim: true });
const st = { pieces: { helmet: mkPiece(), chestplate: mkPiece(), leggings: mkPiece(), boots: mkPiece() }, edit: 'all', orbit: true, walk: false, bg: 'dark' };
const PCS = ['helmet', 'chestplate', 'leggings', 'boots'];
const targets = () => (st.edit === 'all' ? PCS : [st.edit]);
const galPiece = () => (st.edit !== 'all' ? st.edit : 'chestplate');
// value of a setting for the current edit target (null when the pieces differ)
const val = (k) => { const v = targets().map((t) => st.pieces[t][k]); return v.every((x) => x === v[0]) ? v[0] : null; };
function setVal(k, v) {
  targets().forEach((t) => { if (k === 'armor' && v === 'turtle' && t !== 'helmet') return; if (k === 'armor' && t === 'helmet' && false) return; st.pieces[t][k] = v; });
}
const BGS = [['dark', 'Dark'], ['light', 'Light'], ['green', 'Green screen']];
let q = '';

// ---------- image helpers ----------
const imgCache = new Map();
function loadImg(p) {
  if (!imgCache.has(p)) imgCache.set(p, new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = url(p); }));
  return imgCache.get(p);
}
function pixels(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return { c, x, d: x.getImageData(0, 0, c.width, c.height) }; }
const palCache = new Map();
async function palette(mat, darker) {
  const key = mat + (darker ? '_darker' : '');
  if (!palCache.has(key)) palCache.set(key, (async () => {
    const i = await loadImg(`textures/palettes/trim/${key}.png`); if (!i) return null;
    const d = pixels(i).d.data; const out = []; for (let k = 0; k < 8; k++) out.push([d[k * 4], d[k * 4 + 1], d[k * 4 + 2]]); return out;
  })());
  return palCache.get(key);
}
function recolor(img, pal) {
  const { c, x, d } = pixels(img), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const idx = Math.max(0, Math.min(7, Math.round((224 - a[i]) / 32)));   // gray level -> key index (224,192,...,0)
    const p = pal[idx]; a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2];
  }
  x.putImageData(d, 0, 0); return c;
}
const useDarker = (armor, mat) => armor === mat && DARKER.has(mat);
const trimCanvas = new Map();
async function trimLayer(path, mat, armor) {
  const dk = useDarker(armor, mat), key = path + '|' + mat + dk;
  if (!trimCanvas.has(key)) trimCanvas.set(key, (async () => {
    const [img, pal] = await Promise.all([loadImg(path), palette(mat, dk)]); return img && pal ? recolor(img, pal) : null;
  })());
  return trimCanvas.get(key);
}

// ---------- icons ----------
async function iconCanvas(armor, piece, mat, withTrim, pattern) {
  const A = ARMORS.find((a) => a.id === armor), id = A.id === 'turtle' ? 'turtle_helmet' : `${A.item}_${piece}`;
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const base = await loadImg(`items/${id}.png`); if (!base) return c;
  if (A.id === 'leather') {
    const t = pixels(base); for (let i = 0; i < t.d.data.length; i += 4) { t.d.data[i] = t.d.data[i] * LEATHER[0] / 255; t.d.data[i + 1] = t.d.data[i + 1] * LEATHER[1] / 255; t.d.data[i + 2] = t.d.data[i + 2] * LEATHER[2] / 255; }
    t.x.putImageData(t.d, 0, 0); x.drawImage(t.c, 0, 0);
    const ov = await loadImg(`items/${id}_overlay.png`); if (ov) x.drawImage(ov, 0, 0);
  } else x.drawImage(base, 0, 0);
  if (withTrim && pattern) {
    // the pattern's own trim (front view of the worn trim) fitted onto the item's silhouette, so the icon changes with the pattern
    const tr = await wornCanvas(armor, piece, pattern, mat, true, true); const d = x.getImageData(0, 0, 16, 16).data;
    let x0 = 16, y0 = 16, x1 = -1, y1 = -1;
    for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) if (d[(yy * 16 + xx) * 4 + 3]) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
    if (x1 >= 0) { x.globalCompositeOperation = 'source-atop'; x.drawImage(tr, 1, 1, 14, 14, x0, y0, x1 - x0 + 1, y1 - y0 + 1); x.globalCompositeOperation = 'source-over'; }
  } else if (withTrim) { const t = await trimLayer(`textures/trims/items/${piece}_trim.png`, mat, armor); if (t) x.drawImage(t, 0, 0); }
  return c;
}

// ---------- 3D ----------
const stage = $('#tr-stage'), canvas = $('#tr-cv');
let renderer = null, scene, camera, controls, rig = null, parts = {}, innerFaces = [], token = 0, clock = 0, lastT = 0;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  controls = new THREE.OrbitControls(camera, canvas); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.minDistance = 1.5; controls.maxDistance = 10;
  scene.add(camera); scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 0.45); key.position.set(0.4, 1, 0.8); camera.add(key);
} catch (e) { renderer = null; $('#tr-hint').textContent = 'WebGL is not available in this browser.'; }
function resize() { if (!renderer) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
function resetView() { if (!renderer) return; camera.position.set(2.8, 0.45, 4.9); controls.target.set(0, -0.2, 0); controls.update(); }

// boxes in game model space (y down, front = -z); uv rect layout is the standard cuboid unwrap
function boxGeo(o, s, uv, g, m, tw, th, skip) {
  const [ox, oy, oz] = o, [W, H, D] = s, [u, v] = uv;
  const x0 = ox - g, y0 = oy - g, z0 = oz - g, x1 = ox + W + g, y1 = oy + H + g, z1 = oz + D + g, w = W, h = H, d = D;
  const faces = [
    [[x0, y0, z0], [x1 - x0, 0, 0], [0, y1 - y0, 0], [u + d, v + d, u + d + w, v + d + h], [0, 0, -1]],
    [[x1, y0, z1], [x0 - x1, 0, 0], [0, y1 - y0, 0], [u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h], [0, 0, 1]],
    [[x0, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], m ? [u + d + w, v + d, u + 2 * d + w, v + d + h] : [u, v + d, u + d, v + d + h], [-1, 0, 0]],
    [[x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], m ? [u, v + d, u + d, v + d + h] : [u + d + w, v + d, u + 2 * d + w, v + d + h], [1, 0, 0]],
    [[x0, y0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + d, v, u + d + w, v + d], [0, -1, 0]],
    [[x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [u + d + w, v, u + d + 2 * w, v + d], [0, 1, 0]],
  ];
  const pos = [], uvs = [], nor = [], idx = [];
  faces.forEach(([O, U, V, r, n], fi) => {
    if (skip && skip.includes(fi)) return;
    let oo = O.slice(), uu = U.slice();
    if (m) { oo = [O[0] + U[0], O[1] + U[1], O[2] + U[2]]; uu = [-U[0], -U[1], -U[2]]; }
    const c = [oo, [oo[0] + uu[0], oo[1] + uu[1], oo[2] + uu[2]], [oo[0] + uu[0] + V[0], oo[1] + uu[1] + V[1], oo[2] + uu[2] + V[2]], [oo[0] + V[0], oo[1] + V[1], oo[2] + V[2]]];
    const t = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    const a = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], b = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]];
    const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const flip = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0, base = pos.length / 3;
    c.forEach((p, i) => { pos.push(p[0], p[1], p[2]); uvs.push(t[i][0] / tw, 1 - t[i][1] / th); nor.push(n[0], n[1], n[2]); });
    if (flip) idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return geo;
}
// body parts: pivot, box origin, size, mirrored?, armor uv (64x32 armor sheet), skin uv (64x64 skin)
const BODY = {
  head: { p: [0, 0, 0], o: [-4, -8, -4], s: [8, 8, 8], m: 0, au: [0, 0], su: [0, 0] },
  body: { p: [0, 0, 0], o: [-4, 0, -2], s: [8, 12, 4], m: 0, au: [16, 16], su: [16, 16] },
  armR: { p: [-5, 2, 0], o: [-3, -2, -2], s: [4, 12, 4], m: 0, au: [40, 16], su: [40, 16] },
  armL: { p: [5, 2, 0], o: [-1, -2, -2], s: [4, 12, 4], m: 1, au: [40, 16], su: [32, 48] },
  legR: { p: [-1.9, 12, 0], o: [-2, 0, -2], s: [4, 12, 4], m: 0, au: [0, 16], su: [0, 16] },
  legL: { p: [1.9, 12, 0], o: [-2, 0, -2], s: [4, 12, 4], m: 1, au: [0, 16], su: [16, 48] },
};
// which body parts a piece covers, with the sheet (1 = outer, 2 = leggings) and the inflation
const COVER = { helmet: [['head', 1, 1]], chestplate: [['body', 1, 1], ['armR', 1, 1], ['armL', 1, 1]], leggings: [['body', 2, 0.5], ['legR', 2, 0.5], ['legL', 2, 0.5]], boots: [['legR', 1, 1], ['legL', 1, 1]] };
const SHEET = { 1: ['humanoid', 'textures/trims/entity/humanoid'], 2: ['humanoid_leggings', 'textures/trims/entity/humanoid_leggings'] };

function nearest(tex) { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; return tex; }
async function texFromImg(p) { const i = await loadImg(p); if (!i) return null; const t = new THREE.Texture(i); t.needsUpdate = true; return nearest(t); }
function disposeRig() { if (!rig) return; scene.remove(rig); rig.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); rig = null; parts = {}; }

async function build() {
  if (!renderer) return;
  const my = ++token; $('#tr-spin').hidden = false;
  const skin = await texFromImg('textures/entity/player/wide/steve.png');
  const jobs = [];
  for (const pc of PCS) {
    const P = st.pieces[pc]; if (!P.on) continue;
    const A = ARMORS.find((a) => a.id === P.armor); if (A.only && A.only !== pc) continue;
    for (const [part, sheet, g] of COVER[pc]) {
      const sh = SHEET[sheet];
      jobs.push({ pc, part, g, A, P, base: await texFromImg(`textures/entity/equipment/${sh[0]}/${A.eq}.png`),
        over: A.id === 'leather' ? await texFromImg(`textures/entity/equipment/${sh[0]}/leather_overlay.png`) : null,
        trim: P.trim ? await trimLayer(`${sh[1]}/${P.pattern}.png`, P.mat, P.armor) : null });
    }
  }
  if (my !== token) return;
  disposeRig(); innerFaces = [];
  const entity = new THREE.Group(), pivots = {};
  Object.entries(BODY).forEach(([name, b]) => {
    const grp = new THREE.Group(); grp.position.set(b.p[0], b.p[1], b.p[2]); entity.add(grp); pivots[name] = grp;
    if (skin) grp.add(new THREE.Mesh(boxGeo(b.o, b.s, b.su, 0, b.m, 64, 64), new THREE.MeshLambertMaterial({ map: skin, transparent: true, alphaTest: 0.1 })));
  });
  jobs.forEach((j, n) => {
    const b = BODY[j.part];
    // arms and legs sit a hair further out than the body so their overlapping faces never z-fight with it
    const g = j.g + (j.part.startsWith('arm') ? 0.012 : j.part.startsWith('leg') ? (j.pc === 'boots' ? 0.012 : -0.012) : 0) + (j.part.endsWith('L') ? 0.01 : 0) + n * 0.0004;
    const mk = (map, extra, gg, order) => {
      const mat = new THREE.MeshLambertMaterial(Object.assign({ map, transparent: true, alphaTest: 0.08, side: THREE.FrontSide }, extra));
      const inner = j.part === 'legR' ? 3 : j.part === 'legL' ? 2 : -1;     // the face toward the other leg: hidden while standing (it only causes a seam), needed once the legs swing apart
      const mesh = new THREE.Mesh(boxGeo(b.o, b.s, b.au, gg, b.m, 64, 32, inner < 0 ? null : [inner]), mat); mesh.renderOrder = order; pivots[j.part].add(mesh);
      if (inner >= 0) { const im = new THREE.Mesh(boxGeo(b.o, b.s, b.au, gg, b.m, 64, 32, [0, 1, 2, 3, 4, 5].filter((f) => f !== inner)), mat); im.renderOrder = order; im.visible = false; pivots[j.part].add(im); innerFaces.push(im); }
      return mat;
    };
    if (j.base) { const m = mk(j.base, {}, g, 1); if (j.A.id === 'leather') m.color = new THREE.Color(LEATHER[0] / 255, LEATHER[1] / 255, LEATHER[2] / 255); }
    if (j.over) mk(j.over, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, g + 0.006, 2);
    if (j.trim) mk(nearest(new THREE.CanvasTexture(j.trim)), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, g + 0.02, 3);
  });
  const s = 1 / 16; entity.scale.set(s, -s, -s); entity.position.set(0, 0.5, 0);
  rig = new THREE.Group(); rig.add(entity); scene.add(rig); parts = pivots;
  $('#tr-spin').hidden = true;
}
function loop(t) {
  requestAnimationFrame(loop);
  if (!renderer || $('#v-trims').hidden) return;
  const dt = Math.min((t - lastT) / 1000, 0.1); lastT = t; clock += dt;
  if (rig) {
    const sw = st.walk ? Math.sin(clock * 5) * 0.6 : 0, tk = clock * 20;      // idle arm sway, the same maths the game uses (ticks)
    const iz = Math.cos(tk * 0.09) * 0.05 + 0.05, ix = Math.sin(tk * 0.067) * 0.05;
    if (parts.armR) {
      parts.armR.rotation.set(sw + ix, 0, iz); parts.armL.rotation.set(-sw - ix, 0, -iz);
      parts.legR.rotation.x = -sw; parts.legL.rotation.x = sw;
      const spread = Math.abs(sw) > 0.03; innerFaces.forEach((m) => { m.visible = spread; });
    }
  }
  controls.autoRotate = st.orbit; controls.autoRotateSpeed = 2; controls.update(); renderer.render(scene, camera);
}

// ---------- UI ----------
const A_ = (id) => ARMORS.find((a) => a.id === id), M_ = (id) => MATS.find((m) => m.id === id), P_ = (id) => PATTERNS.find((p) => p.id === id);
const NM = { helmet: 'Helmet', chestplate: 'Chestplate', leggings: 'Leggings', boots: 'Boots' };
function chip(txt, pressed, fn, icon) { const b = el('button', 'btn small'); b.type = 'button'; b.setAttribute('aria-pressed', pressed ? 'true' : 'false'); if (icon) { const i = el('img'); i.alt = ''; i.src = url(icon); b.append(i); } b.append(document.createTextNode(txt)); b.addEventListener('click', fn); return b; }
const pxCanvas = (c, cls) => { const cv = el('canvas', cls); cv.width = cv.height = 16; cv.getContext('2d').drawImage(c, 0, 0); return cv; };
const renders = {};   // per-section token: a slow render never overwrites a newer one
const stale = (k, n) => renders[k] !== n;
const next = (k) => (renders[k] = (renders[k] || 0) + 1);

function renderList() {
  const box = $('#tr-results'); box.textContent = '';
  const L = PATTERNS.filter((p) => !q || (p.name + ' ' + p.where).toLowerCase().includes(q));
  $('#tr-count').textContent = L.length + ' patterns';
  const cur = val('pattern');
  L.forEach((p) => { const b = el('button', 'btn small tr-item'); b.type = 'button'; b.setAttribute('aria-pressed', p.id === cur ? 'true' : 'false');
    const i = el('img', 'tr-ico'); i.alt = ''; i.loading = 'lazy'; i.src = url(`items/${p.id}_armor_trim_smithing_template.png`);
    const w = el('span'); w.append(document.createTextNode(p.name)); w.append(el('small', '', p.where)); b.append(i, w); b.addEventListener('click', () => { setVal('pattern', p.id); refresh(); }); box.append(b); });
}
function renderControls() {
  const ed = $('#tr-edit'); ed.textContent = '';
  ed.append(chip('All pieces', st.edit === 'all', () => { st.edit = 'all'; refresh(true); }));
  PCS.forEach((pc) => ed.append(chip(NM[pc], st.edit === pc, () => { st.edit = pc; refresh(true); })));
  const a = $('#tr-armor'); a.textContent = ''; const curA = val('armor');
  ARMORS.forEach((x) => { const dis = x.only && st.edit !== 'all' && st.edit !== x.only; const b = chip(x.name, curA === x.id, () => { setVal('armor', x.id); refresh(); }); if (dis) b.disabled = true; a.append(b); });
  const m = $('#tr-mat'); m.textContent = ''; const curM = val('mat');
  MATS.forEach((x) => m.append(chip(x.name, curM === x.id, () => { setVal('mat', x.id); refresh(); }, `items/${x.item}.png`)));
}
async function renderPieces() {
  const my = next('pieces'), out = [];
  for (const pc of PCS) {
    const P = st.pieces[pc], A = A_(P.armor), ok = !A.only || A.only === pc;
    const card = el('div', 'tr-card'); card.dataset.on = String(P.on && ok); card.dataset.sel = String(st.edit === pc);
    const ic = await iconCanvas(P.armor, pc, P.mat, P.trim, P.pattern);
    const top = el('div', 'tr-top'); top.append(pxCanvas(ic, 'tr-ic'));
    card.append(el('div', 'tr-cn', NM[pc]), top, el('div', 'tr-cs', ok ? `${A.name} · ${P_(P.pattern).name} · ${M_(P.mat).name}` : 'Not available'));
    const row = el('div', 'tr-cb');
    const setting = (text, key) => {
      const label = el('label', 'tool-switch');
      const input = el('input'); input.type = 'checkbox'; input.setAttribute('role', 'switch');
      input.setAttribute('aria-label', `${NM[pc]} ${text.toLowerCase()}`); input.checked = P[key]; input.disabled = !ok;
      label.append(el('span', '', text), input);
      label.addEventListener('click', (e) => e.stopPropagation());
      input.addEventListener('change', () => { P[key] = input.checked; refresh(true); });
      return label;
    };
    const w = setting('Worn', 'on'), t = setting('Trim', 'trim');
    row.append(w, t); card.append(row);
    card.addEventListener('click', () => { st.edit = pc; refresh(true); });
    out.push(card);
  }
  if (stale('pieces', my)) return;
  const box = $('#tr-pieces'); box.textContent = ''; out.forEach((c) => box.append(c));
}
// The piece as worn, seen from the front: every body part the piece covers is drawn from the armor sheet with the trim on top
// (paper-doll layout: head 8x8, body 8x12, arms 4x12, legs 4x12), then cropped to what is actually painted.
const FRONT = { head: [[8, 8, 8, 8], 4, 0, 0], body: [[20, 20, 8, 12], 4, 8, 0], armR: [[44, 20, 4, 12], 0, 8, 0], armL: [[44, 20, 4, 12], 12, 8, 1], legR: [[4, 20, 4, 12], 4, 20, 0], legL: [[4, 20, 4, 12], 8, 20, 1] };
async function wornCanvas(armor, piece, pattern, mat, withTrim, trimOnly) {
  const A = A_(armor);
  const doll = document.createElement('canvas'); doll.width = 16; doll.height = 32; const x = doll.getContext('2d'); x.imageSmoothingEnabled = false;
  const ext = document.createElement('canvas'); ext.width = 16; ext.height = 32; const ex = ext.getContext('2d'); ex.imageSmoothingEnabled = false;   // trim only, same layout
  const put = (img, rect, dx, dy, mir, only) => { const q = only ? ex : x; q.save(); if (mir) { q.translate(dx + rect[2], 0); q.scale(-1, 1); q.drawImage(img, rect[0], rect[1], rect[2], rect[3], 0, dy, rect[2], rect[3]); } else q.drawImage(img, rect[0], rect[1], rect[2], rect[3], dx, dy, rect[2], rect[3]); q.restore(); };
  const tinted = (img) => { const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; const tx = t.getContext('2d'); tx.drawImage(img, 0, 0); tx.globalCompositeOperation = 'multiply'; tx.fillStyle = `rgb(${LEATHER})`; tx.fillRect(0, 0, t.width, t.height); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(img, 0, 0); return t; };
  for (const [part, sheet] of COVER[piece]) {
    const sh = SHEET[sheet], [rect, dx, dy, mir] = FRONT[part];
    const [base, over, trim] = await Promise.all([loadImg(`textures/entity/equipment/${sh[0]}/${A.eq}.png`), A.id === 'leather' ? loadImg(`textures/entity/equipment/${sh[0]}/leather_overlay.png`) : null, withTrim ? trimLayer(`${sh[1]}/${pattern}.png`, mat, armor) : null]);
    if (base) put(A.id === 'leather' ? tinted(base) : base, rect, dx, dy, mir);
    if (over) put(over, rect, dx, dy, mir);
    if (trim) { put(trim, rect, dx, dy, mir); put(trim, rect, dx, dy, mir, true); }
  }
  const d = x.getImageData(0, 0, 16, 32).data; let x0 = 16, y0 = 32, x1 = -1, y1 = -1;
  for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 16; xx++) if (d[(yy * 16 + xx) * 4 + 3]) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
  const c = document.createElement('canvas'); c.width = c.height = 16; if (x1 < 0) return c;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sc = Math.min(14 / bw, 14 / bh), cx = c.getContext('2d'); cx.imageSmoothingEnabled = false;
  cx.drawImage(trimOnly ? ext : doll, x0, y0, bw, bh, (16 - bw * sc) / 2, (16 - bh * sc) / 2, bw * sc, bh * sc);
  return c;
}
function head() {
  const sel = targets(), p0 = st.pieces[sel[0]], pv = val('pattern');
  $('#tr-name').textContent = (pv ? P_(pv).name + ' trim' : 'Mixed trims') + (st.edit === 'all' ? '' : ' · ' + NM[st.edit].toLowerCase());
  $('#tr-where').textContent = pv ? 'Found in: ' + P_(pv).where : 'Each piece has its own pattern';
  const b = $('#tr-badges'); b.textContent = ''; const mv = val('mat'), av = val('armor');
  b.append(el('span', 'badge on', mv ? M_(mv).name : 'Mixed materials'), el('span', 'badge', av ? A_(av).name : 'Mixed armor'));
}
async function renderSmith() {
  const pv = val('pattern'), mv = val('mat');
  $('#tr-smith').textContent = pv && mv ? `Smithing table: ${P_(pv).name} armor trim template + an armor piece + ${mv === 'quartz' ? 'a nether quartz' : 'one ' + M_(mv).name.toLowerCase() + ' item'}.` + (targets().every((t) => useDarker(st.pieces[t].armor, mv)) ? ' Same metal as the armor, so the game uses the darker palette.' : '')
    : 'Pieces use different trims. Pick "All pieces" to give them the same one.';
}
let rt = 0;
function refresh(keepList) { $('#tr-trimOn').checked = PCS.every((p) => st.pieces[p].trim); head(); renderControls(); if (!keepList) renderList(); else renderList(); renderPieces(); renderSmith(); build(); }

$('#tr-orbit').addEventListener('change', (e) => { st.orbit = e.target.checked; });
$('#tr-walk').addEventListener('change', (e) => { st.walk = e.target.checked; });
$('#tr-trimOn').addEventListener('change', (e) => { PCS.forEach((p) => { st.pieces[p].trim = e.target.checked; }); refresh(true); });
$('#tr-reset').addEventListener('click', resetView);
$('#tr-bg').addEventListener('click', () => { const i = BGS.findIndex((b) => b[0] === st.bg); st.bg = BGS[(i + 1) % BGS.length][0]; stage.dataset.bg = st.bg; $('#tr-bg').textContent = 'Background: ' + BGS.find((b) => b[0] === st.bg)[1]; });
$('#tr-png').addEventListener('click', () => { if (!renderer) return; renderer.render(scene, camera); canvas.toBlob((bl) => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'armor-trims.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }); });
$('#tr-search').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); renderList(); });

Hub.register('trims', {
  init(id) { if (id && PATTERNS.some((p) => p.id === id)) PCS.forEach((p) => { st.pieces[p].pattern = id; }); refresh(); resetView(); resize(); if (renderer) requestAnimationFrame(loop); },
  show(id) { resize(); if (id && PATTERNS.some((p) => p.id === id) && id !== val('pattern')) { PCS.forEach((p) => { st.pieces[p].pattern = id; }); refresh(); } },
  hash: () => 'trims/' + (val('pattern') || st.pieces.helmet.pattern),
});
})();
