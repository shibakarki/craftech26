/* Materials tool (chest builder + material list). */
(function () {
  'use strict';
  const {$, el, REPO, CDN, CATALOG_COMMIT, assets, byKey, SHAPES, centerShift, texUrl, loadImage, getComposite, makeIcon, isFlat, flatLayers} = window.MC;

  const LS_STATE = 'mc-material-list:v1';
  const MAX_QTY = 9999999;
  const RESULT_PAGE = 60;
  const MAX_ROWS = 60;
  const MIN_ROWS = 3;
  const LEGACY_IDS = { chain: 'iron_chain', scute: 'armadillo_scute', turtle_scute: 'armadillo_scute' };
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };
  let selected = null, cat = 'all', shown = RESULT_PAGE, currentResults = [];
  const state = { title: '', entries: [], realStacks: true };
  const stackSize = (asset) => window.MC.stackSize(asset, state.realStacks);

  // ---------- Amount parsing ----------
  function parseQty(raw, stack) {
    const s = String(raw).trim().toLowerCase().replace(/,/g, '');
    let m, n = NaN;
    if ((m = s.match(/^(\d+)$/))) n = +m[1];
    else if ((m = s.match(/^(\d+)\s*s(?:tacks?)?(?:\s*\+\s*(\d+))?$/))) n = +m[1] * stack + (m[2] ? +m[2] : 0);
    else if ((m = s.match(/^(\d+)\s*[x*×]\s*(\d+)$/))) n = +m[1] * +m[2];
    if (!Number.isFinite(n) || n <= 0) return NaN;
    return Math.min(n, MAX_QTY);
  }

  function stackText(qty, stack) {
    if (stack <= 1 || qty <= stack) return '';
    const full = Math.floor(qty / stack), rem = qty % stack;
    const parts = [`${full} stack${full > 1 ? 's' : ''}`];
    if (rem) parts.push(String(rem));
    return parts.join(' + ');
  }

  // ---------- Persistence ----------
  function persist() {
    store.set(LS_STATE, { title: state.title, entries: state.entries, realStacks: state.realStacks });
  }
  function loadSaved() {
    const s = store.get(LS_STATE);
    if (!s || typeof s !== 'object') return;
    if (typeof s.title === 'string') state.title = s.title;
    if (Array.isArray(s.entries)) {
      state.entries = s.entries
        .filter(e => e && typeof e.key === 'string' && e.qty > 0)
        .map(e => {
          const id = e.key.replace(/^(item|block):/, '');
          return { key: LEGACY_IDS[id] || id, qty: Math.min(+e.qty, MAX_QTY), flat: typeof e.flat === 'boolean' ? e.flat : undefined };
        });
    }
    if (s.realStacks === false) state.realStacks = false;
  }

  // ---------- Search + results ----------
  function matchesCat(a) {
    if (cat === 'all') return true;
    if (cat === 'missing') return a.status === 'missing';
    return a.type === cat && a.status !== 'missing';
  }

  function runSearch() {
    const q = $('#ml-search').value.trim().toLowerCase();
    const toks = q.split(/[\s_]+/).filter(Boolean);
    const list = assets.filter(a => !a.vo && matchesCat(a) && toks.every(t => a.search.includes(t)));
    if (toks.length) {
      const joined = toks.join(' ');
      const score = (a) => {
        const n = a.name.toLowerCase();
        if (n === joined) return -1;
        if (n.startsWith(joined)) return 0;
        if (n.split(' ').some(w => w.startsWith(toks[0]))) return 1;
        return 2;
      };
      list.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
    }
    currentResults = list;
  }

  function renderResults() {
    runSearch();
    const box = $('#ml-results');
    box.replaceChildren();
    $('#ml-resultCount').textContent = '';
    if (!assets.length) return;
    if (!currentResults.length) {
      box.appendChild(el('div', 'msg', cat === 'missing' ? 'Every item has a texture.' : 'No items match that search.'));
      return;
    }
    const slice = currentResults.slice(0, shown);
    slice.forEach(a => {
      const b = el('button', 'tile' + (a.status === 'missing' ? ' missing' : ''));
      b.type = 'button';
      b.dataset.key = a.key;
      b.dataset.tip = a.name;
      if (a.status === 'missing') b.dataset.tip2 = 'No texture in the library';
      b.setAttribute('aria-label', `${a.name}${a.status === 'missing' ? ' (no texture)' : ''}`);
      b.setAttribute('aria-pressed', selected && selected.asset.key === a.key ? 'true' : 'false');
      b.appendChild(makeIcon(a));
      b.appendChild(el('span', 'tile-name', a.name));
      if (a.status === 'missing') b.appendChild(el('span', 'tile-tag', 'no texture'));
      box.appendChild(b);
    });
    if (currentResults.length > slice.length) {
      const more = el('button', 'btn small', `Show more (${currentResults.length - slice.length})`);
      more.type = 'button';
      more.style.gridColumn = '1 / -1';
      more.addEventListener('click', () => { shown += RESULT_PAGE; renderResults(); });
      box.appendChild(more);
    }
    $('#ml-resultCount').textContent = `${slice.length} of ${currentResults.length} shown`;
  }

  // ---------- Selection ----------
  function setStatus(text, isErr) {
    const s = $('#ml-status');
    s.textContent = text || '';
    s.classList.toggle('err', !!isErr);
  }

  function renderPick() {
    const a = selected && selected.asset;
    const icon = $('#ml-pickIcon');
    icon.replaceChildren();
    const qty = $('#ml-qty'), add = $('#ml-addBtn'), flatBtn = $('#ml-flatBtn'), chips = $('#ml-chips'), meta = $('#ml-pickMeta');
    chips.replaceChildren();
    meta.classList.remove('bad');
    if (!a) {
      $('#ml-pickName').textContent = 'Nothing selected';
      meta.textContent = 'Pick an item below, or press Enter to take the first result.';
      qty.disabled = true; add.disabled = true; flatBtn.hidden = true; $('#ml-viewBtn').hidden = true;
      return;
    }
    icon.appendChild(makeIcon(a, selected.flat));
    $('#ml-pickName').textContent = a.name;
    const st = stackSize(a);
    let text = `${a.type === 'block' ? 'Block' : 'Item'} · ${st === 1 ? 'does not stack' : 'stacks of ' + st}${a.creative ? ' · creative only' : ''}`;
    if (a.status === 'missing') { text = 'No texture in the library · it still goes in the list. ' + text; meta.classList.add('bad'); }
    meta.textContent = text;
    qty.disabled = false; add.disabled = false; $('#ml-viewBtn').hidden = false;
    if (a.t === 'c' || a.t === 's') {
      flatBtn.hidden = false;
      flatBtn.textContent = selected.flat === true ? 'Icon: flat' : 'Icon: 3D';
    } else flatBtn.hidden = true;
    const vals = [...new Set([1, 16, st, st * 2])].filter(v => v >= 1).sort((x, y) => x - y);
    chips.appendChild(el('span', 'lbl', 'Quick'));
    vals.forEach(v => {
      const c = el('button', 'btn small', String(v));
      c.type = 'button';
      c.addEventListener('click', () => { qty.value = String(v); qty.focus(); qty.select(); });
      chips.appendChild(c);
    });
  }

  function select(asset) {
    selected = { asset, flat: undefined };
    $('#ml-qty').value = '1';
    setStatus('');
    renderPick();
    document.querySelectorAll('#v-materials .tile').forEach(t => t.setAttribute('aria-pressed', t.dataset.key === asset.key ? 'true' : 'false'));
    const q = $('#ml-qty');
    q.focus(); q.select();
  }

  function addSelected() {
    if (!selected) return;
    const a = selected.asset;
    const n = parseQty($('#ml-qty').value, stackSize(a));
    if (!(n > 0)) { setStatus('Enter an amount like 64, 2s for two stacks, or 3x16.', true); return; }
    const ex = state.entries.find(e => e.key === a.key);
    let total;
    if (ex) {
      ex.qty = Math.min(ex.qty + n, MAX_QTY);
      if (selected.flat !== undefined) ex.flat = selected.flat;
      total = ex.qty;
    } else {
      state.entries.push({ key: a.key, qty: n, flat: selected.flat });
      total = n;
    }
    setStatus(`Added ${n} × ${a.name}` + (ex ? ` (${total} total)` : ''));
    selected = null;
    renderPick();
    const s = $('#ml-search');
    s.value = '';
    shown = RESULT_PAGE;
    renderResults();
    renderAll();
    s.focus();
  }

  // ---------- Item list (chest GUI) + material list ----------
  function entryAsset(e) { return byKey.get(e.key); }
  function entryName(e) { const a = entryAsset(e); return a ? a.name : e.key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '); }
  function entryMissing(e) { const a = entryAsset(e); return !a || a.status === 'missing'; }

  function computeSlots() {
    const cols = 9;
    const limit = MAX_ROWS * cols;
    const slots = [];
    let total = 0;
    state.entries.forEach(e => {
      const st = stackSize(entryAsset(e));
      total += Math.ceil(e.qty / st);
      let left = e.qty;
      while (left > 0 && slots.length < limit) {
        const take = Math.min(st, left);
        slots.push({ e, count: take });
        left -= take;
      }
    });
    const rows = Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.ceil(total / cols)));
    return { slots, total, rows };
  }

  function renderChests() {
    const { slots, total, rows } = computeSlots();
    const wrap = $('#ml-chests');
    wrap.replaceChildren();
    const gui = el('div', 'gui');
    gui.appendChild(el('h2', 'gui-title', 'Item List'));
    const grid = el('div', 'slots');
    for (let i = 0; i < rows * 9; i++) {
      const s = slots[i];
      const slot = el('div', 'slot');
      if (s) {
        slot.classList.add('filled');
        slot.dataset.tip = entryName(s.e);
        slot.dataset.tip2 = entryMissing(s.e) ? 'No texture in the library' : `Total needed: ${s.e.qty}`;
        slot.appendChild(makeIcon(entryAsset(s.e), s.e.flat));
        if (s.count > 1) slot.appendChild(el('span', 'count', String(s.count)));
      }
      grid.appendChild(slot);
    }
    gui.appendChild(grid);
    wrap.appendChild(gui);
    $('#ml-overflow').textContent = total > MAX_ROWS * 9 ? `Showing the first ${MAX_ROWS * 9} of ${total} slots.` : '';
  }

  function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= state.entries.length) return;
    const t = state.entries[i]; state.entries[i] = state.entries[j]; state.entries[j] = t;
    renderAll();
  }

  function renderList() {
    const ul = $('#ml-rows');
    ul.replaceChildren();
    if (!state.entries.length) {
      ul.appendChild(el('li', 'empty', 'Nothing here yet. Search for an item, set the amount, and press Add.'));
    }
    state.entries.forEach((e, i) => {
      const a = entryAsset(e);
      const st = stackSize(a);
      const li = el('li', 'row');
      const box = el('div', 'slot-sm');
      box.appendChild(makeIcon(a, e.flat));
      const info = el('div', 'row-info');
      info.appendChild(el('div', 'row-name', entryName(e)));
      const stxt = stackText(e.qty, st);
      if (stxt) info.appendChild(el('div', 'row-stack', stxt));
      if (entryMissing(e)) info.appendChild(el('div', 'row-stack bad', 'No texture in the library'));
      li.append(box, info, el('span', 'times', '×'));

      const q = el('input', 'field row-qty');
      q.type = 'text'; q.inputMode = 'numeric'; q.value = String(e.qty);
      q.setAttribute('aria-label', `Amount of ${entryName(e)}`);
      q.addEventListener('change', () => {
        const n = parseQty(q.value, st);
        if (n > 0) e.qty = n;
        renderAll();
      });
      li.appendChild(q);

      const ctl = el('div', 'row-controls');
      const mk = (label, aria, fn) => { const b = el('button', 'btn', label); b.type = 'button'; b.setAttribute('aria-label', aria); b.addEventListener('click', fn); return b; };
      ctl.append(
        mk('↑', `Move ${entryName(e)} up`, () => move(i, -1)),
        mk('↓', `Move ${entryName(e)} down`, () => move(i, 1)),
        mk('×', `Remove ${entryName(e)}`, () => { state.entries.splice(i, 1); renderAll(); })
      );
      li.appendChild(ctl);
      ul.appendChild(li);
    });

    const items = state.entries.reduce((n, e) => n + e.qty, 0);
    const slots = state.entries.reduce((n, e) => n + Math.ceil(e.qty / stackSize(entryAsset(e))), 0);
    $('#ml-totals').textContent = state.entries.length
      ? `${state.entries.length} types · ${items} items · ${slots} slots`
      : '';
    $('#ml-copyBtn').disabled = !state.entries.length;
    $('#ml-clearBtn').disabled = !state.entries.length;
    $('#ml-saveListImg').disabled = !state.entries.length;
    $('#ml-saveItemImg').disabled = !state.entries.length;
  }

  function renderAll() {
    renderChests();
    renderList();
    persist();
  }

  // ---------- Copy ----------
  function listText() {
    const lines = state.entries.map(e => `${e.qty}x ${entryName(e)}`);
    return (state.title.trim() ? state.title.trim() + '\n' : '') + lines.join('\n');
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  }

  // ---------- Library check ----------
  function libGroups() {
    const miss = assets.filter(a => a.status === 'missing');
    return {
      drawn: assets.filter(a => a.drawn && !a.vo),
      game: miss.filter(a => a.why === 'game'),
      file: miss.filter(a => a.why === 'file'),
      none: miss.filter(a => a.why !== 'game' && a.why !== 'file')
    };
  }

  function missingText() {
    const g = libGroups();
    const out = [`Texture report for ${REPO} (commit ${CATALOG_COMMIT.slice(0, 7)})`, `Catalog size: ${assets.length} items`, ''];
    const block = (title, list, fmt) => {
      out.push(`== ${title} (${list.length}) ==`);
      list.forEach(a => out.push(fmt ? fmt(a) : a.id));
      out.push('');
    };
    block('Icons rendered from the game\'s entity model sheets (approximate, the repo has no flat icon)', g.drawn);
    block('Drawn by the game itself, no icon PNG in the repo', g.game);
    block('Model points to a texture file that is not in the repo', g.file, a => a.id + (a.need ? '  needs ' + a.need : ''));
    block('Model has no textures', g.none);
    return out.join('\n');
  }

  function renderLib() {
    const btn = $('#ml-libBtn');
    const g = libGroups();
    const nMissing = g.game.length + g.file.length + g.none.length;
    btn.textContent = nMissing ? `Library check (${nMissing} missing)` : 'Library check (all found)';
    const creative = assets.filter(a => a.creative).length;
    $('#ml-libSum').textContent =
      `${assets.length} items in the catalog (repo commit ${CATALOG_COMMIT.slice(0, 7)}) · ${assets.length - nMissing} have a texture · ${nMissing} do not · ${g.drawn.length} icons are rendered from entity sheets · ${creative} are creative-only.`;
    $('#ml-libHint').textContent =
      'The catalog is built from item_definitions, models and lang in the repo. After you add or change assets, run: python3 build_catalog.py <path to mc-assets> <this file>';

    const body = $('#ml-libBody');
    body.replaceChildren();
    const group = (title, note, list, fmt, open) => {
      if (!list.length) return;
      const d = el('details');
      d.open = !!open;
      d.appendChild(el('summary', '', `${title} (${list.length})`));
      if (note) d.appendChild(el('p', 'hint', note));
      const ul = el('ul', 'chip-list');
      list.forEach(a => { const li = el('li', 'chip'); fmt(li, a); ul.appendChild(li); });
      d.appendChild(ul);
      body.appendChild(d);
    };
    const idChip = (li, a) => { li.textContent = a.name; li.title = a.id; };
    group('Rendered from entity sheets', 'Chests, banners, heads, the shield, copper golem statues and the decorated pot are drawn by the game from 3D models, so the repo has no flat icon for them. The page builds an isometric icon from textures/entity. These are close to the game but not pixel-exact.', g.drawn, idChip, false);
    group('Drawn by the game itself', 'No texture found for these, even in textures/entity.', g.game, idChip, true);
    group('Texture file missing', 'The model references a texture that is not in items/ or blocks/.', g.file, (li, a) => { li.append(document.createTextNode(a.id + ' '), el('em', '', a.need)); }, true);
    group('No textures in the model', '', g.none, idChip, true);
    if (!nMissing) body.appendChild(el('p', 'hint', 'Every item in the catalog has a texture or a rendered icon.'));
  }

  // ---------- Image export (drawn on a canvas, 2x resolution PNG) ----------
  async function ensureFonts() {
    try { await Promise.all([document.fonts.load('24px "VT323"'), document.fonts.load('16px "Barlow"')]); } catch (e) { /* use fallback fonts */ }
  }
  function projectPt(px, py, pz, cx, cy, e) {
    return [cx + ((px - .5) + (pz - .5)) * .866 * e, cy + ((pz - .5) - (px - .5)) * .5 * e - (py - .5) * e];
  }
  // O, Au, Av are 3D (unit cube); src = [u0, uw, v0, vh] is the texture region in 0..1
  function drawFace(ctx, img, shade, O, Au, Av, src, cx, cy, e) {
    const o = projectPt(O[0], O[1], O[2], cx, cy, e);
    const pu = projectPt(O[0] + Au[0], O[1] + Au[1], O[2] + Au[2], cx, cy, e);
    const pv = projectPt(O[0] + Av[0], O[1] + Av[1], O[2] + Av[2], cx, cy, e);
    ctx.save();
    ctx.transform(pu[0] - o[0], pu[1] - o[1], pv[0] - o[0], pv[1] - o[1], o[0], o[1]);
    if (img) {
      const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
      ctx.drawImage(img, src[0] * sw, src[2] * sh, src[1] * sw, src[3] * sh, -.015, -.015, 1.03, 1.03);
    }
    if (shade) { ctx.fillStyle = `rgba(0,0,0,${shade})`; ctx.fillRect(-.015, -.015, 1.03, 1.03); }
    ctx.restore();
  }
  async function texImage(layers) {
    const u = await getComposite(layers);
    return u ? loadImage(u) : null;
  }
  async function drawIcon(ctx, asset, flatOverride, x, y, S) {
    ctx.imageSmoothingEnabled = false;
    if (!asset || asset.status === 'missing') {
      ctx.save();
      ctx.strokeStyle = '#6f737e'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + S * .1, y + S * .1, S * .8, S * .8);
      ctx.setLineDash([]);
      ctx.fillStyle = '#a9adb8'; ctx.font = `${Math.round(S * .5)}px "VT323", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x + S / 2, y + S / 2);
      ctx.restore();
      return;
    }
    if (isFlat(asset, flatOverride)) {
      const layers = flatLayers(asset);
      const img = await texImage(layers);
      ctx.imageSmoothingEnabled = layers[0][0].charAt(0) === 'd';  // pre-rendered icons are larger than the slot
      if (img) ctx.drawImage(img, x, y, S, S);
      ctx.imageSmoothingEnabled = false;
      return;
    }
    const imgs = { top: await texImage(asset.top), left: await texImage(asset.left), right: await texImage(asset.right) };
    const shaped = asset.t === 's' && asset.sh && SHAPES[asset.sh];
    const boxes = shaped ? SHAPES[asset.sh].slice() : [[0, 0, 0, 1, 1, 1]];
    const dy = shaped ? centerShift(asset.sh) : 0;
    boxes.sort((a, b) => a[5] - b[5]);
    const e = S * .46, cx = x + S / 2, cy = y + S / 2;
    boxes.forEach(b => {
      const x0 = b[0], y0 = b[1], z0 = b[2], x1 = b[3], y1 = b[4], z1 = b[5];
      const w = x1 - x0, h = y1 - y0, d = z1 - z0, gy1 = y1 + dy;
      drawFace(ctx, imgs.top, 0, [x0, gy1, z0], [w, 0, 0], [0, 0, d], [x0, w, z0, d], cx, cy, e);
      drawFace(ctx, imgs.left, .15, [x0, gy1, z0], [0, 0, d], [0, -h, 0], [z0, d, 1 - y1, h], cx, cy, e);
      drawFace(ctx, imgs.right, .35, [x0, gy1, z1], [w, 0, 0], [0, -h, 0], [x0, w, 1 - y1, h], cx, cy, e);
    });
  }
  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function slugify(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function newCanvas(W, H, sc) {
    const c = document.createElement('canvas');
    c.width = Math.round(W * sc); c.height = Math.round(H * sc);
    const ctx = c.getContext('2d');
    ctx.scale(sc, sc);
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }
  function saveCanvas(canvas, filename) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob(blob => {
          if (!blob) { reject(new Error('empty image')); return; }
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = filename;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          resolve();
        }, 'image/png');
      } catch (err) { reject(err); }
    });
  }
  function slotBevel(ctx, sx, sy, W, H) {
    ctx.fillStyle = '#8b8b8b'; ctx.fillRect(sx, sy, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(sx, sy + H - 2, W, 2); ctx.fillRect(sx + W - 2, sy, 2, H);
    ctx.fillStyle = '#373737'; ctx.fillRect(sx, sy, W, 2); ctx.fillRect(sx, sy, 2, H);
  }

  async function exportItemList() {
    const { slots, rows } = computeSlots();
    await ensureFonts();
    const cols = 9, S = 64, pad = 20, titleH = 34, bd = 3;
    const Wi = cols * S + pad * 2, Hi = pad + titleH + rows * S + pad;
    const W = Wi + bd * 2, H = Hi + bd * 2;
    const { c, ctx } = newCanvas(W, H, 2);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c6c6c6'; ctx.fillRect(bd, bd, Wi, Hi);
    ctx.fillStyle = '#555'; ctx.fillRect(bd, bd + Hi - 4, Wi, 4); ctx.fillRect(bd + Wi - 4, bd, 4, Hi);
    ctx.fillStyle = '#fff'; ctx.fillRect(bd, bd, Wi, 4); ctx.fillRect(bd, bd, 4, Hi);
    ctx.fillStyle = '#404040'; ctx.font = '26px "VT323", monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Item List', bd + pad + 2, bd + pad + 22);
    const gx = bd + pad, gy = bd + pad + titleH;
    for (let i = 0; i < rows * cols; i++) slotBevel(ctx, gx + (i % cols) * S, gy + Math.floor(i / cols) * S, S, S);
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const sx = gx + (i % cols) * S, sy = gy + Math.floor(i / cols) * S;
      await drawIcon(ctx, entryAsset(s.e), s.e.flat, sx + S * .11, sy + S * .11, S * .78);
      if (s.count > 1) {
        ctx.font = `${Math.round(S * .42)}px "VT323", monospace`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
        const tx = sx + S - 5, ty = sy + S - 4;
        ctx.fillStyle = '#3f3f3f'; ctx.fillText(String(s.count), tx + 2, ty + 2);
        ctx.fillStyle = '#fff'; ctx.fillText(String(s.count), tx, ty);
      }
    }
    await saveCanvas(c, (slugify(state.title) || 'item-list') + '-item-list.png');
  }

  async function exportMaterialList() {
    await ensureFonts();
    const entries = state.entries;
    const W = 760, pad = 28, rowH = 64, gap = 8, titleH = 56, footH = 34;
    const rowsH = entries.length ? entries.length * (rowH + gap) - gap : 0;
    const H = pad + titleH + rowsH + 18 + footH + pad;
    const { c, ctx } = newCanvas(W, H, 2);
    ctx.fillStyle = '#1f2125'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#363a42'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '46px "VT323", monospace'; ctx.fillStyle = '#e9eaed';
    ctx.fillText(fitText(ctx, state.title.trim() || 'Material List', W - pad * 2), pad, pad + 38);
    ctx.fillStyle = '#363a42'; ctx.fillRect(pad, pad + titleH - 8, W - pad * 2, 2);

    let y = pad + titleH;
    for (const e of entries) {
      const a = entryAsset(e);
      const st = stackSize(a);
      ctx.fillStyle = '#272a30'; ctx.fillRect(pad, y, W - pad * 2, rowH);
      const sx = pad + 6, sy = y + 6;
      slotBevel(ctx, sx, sy, 52, 52);
      await drawIcon(ctx, a, e.flat, sx + 5, sy + 5, 42);
      const right = W - pad - 14;
      ctx.font = '38px "VT323", monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#e9eaed';
      const qtyText = '×' + e.qty;
      ctx.fillText(qtyText, right, y + 42);
      const qtyW = ctx.measureText(qtyText).width;
      const nameX = sx + 52 + 14;
      const sub = stackText(e.qty, st) || (entryMissing(e) ? 'No texture in the library' : '');
      ctx.textAlign = 'left'; ctx.font = '30px "VT323", monospace'; ctx.fillStyle = '#e9eaed';
      ctx.fillText(fitText(ctx, entryName(e), right - qtyW - nameX - 14), nameX, sub ? y + 30 : y + 40);
      if (sub) {
        ctx.font = '15px "Barlow", "Segoe UI", sans-serif';
        ctx.fillStyle = entryMissing(e) && !stackText(e.qty, st) ? '#ef6b5e' : '#8e93a0';
        ctx.fillText(sub, nameX, y + 52);
      }
      y += rowH + gap;
    }
    if (!entries.length) {
      ctx.font = '17px "Barlow", "Segoe UI", sans-serif'; ctx.fillStyle = '#8e93a0';
      ctx.fillText('Nothing here yet.', pad, pad + titleH + 24);
    }
    const items = entries.reduce((n, e) => n + e.qty, 0);
    const slotCount = entries.reduce((n, e) => n + Math.ceil(e.qty / stackSize(entryAsset(e))), 0);
    ctx.font = '17px "Barlow", "Segoe UI", sans-serif'; ctx.fillStyle = '#8e93a0'; ctx.textAlign = 'left';
    ctx.fillText(`${entries.length} types · ${items} items · ${slotCount} slots`, pad, H - pad - 4);
    await saveCanvas(c, (slugify(state.title) || 'material-list') + '-material-list.png');
  }

  async function runExport(btn, label, fn) {
    btn.disabled = true;
    btn.textContent = 'Saving...';
    try { await fn(); btn.textContent = 'Saved'; }
    catch (err) { btn.textContent = 'Export failed'; if (window.console) console.error(err); }
    setTimeout(() => { btn.textContent = label; btn.disabled = !state.entries.length; }, 1600);
  }

  // ---------- Tooltip ----------
  const tip = $('#ml-tip');
  function updateTip(e) {
    const t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t) { tip.style.display = 'none'; return; }
    tip.replaceChildren(document.createTextNode(t.dataset.tip));
    if (t.dataset.tip2) tip.appendChild(el('small', '', t.dataset.tip2));
    tip.style.display = 'block';
    const pad = 14;
    let x = e.clientX + pad, y = e.clientY - 8;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > window.innerWidth - 4) x = e.clientX - w - pad;
    if (y + h > window.innerHeight - 4) y = window.innerHeight - h - 4;
    tip.style.left = Math.max(4, x) + 'px';
    tip.style.top = Math.max(4, y) + 'px';
  }
  document.addEventListener('pointermove', updateTip);
  document.addEventListener('pointerdown', updateTip);
  document.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
  window.addEventListener('scroll', () => { tip.style.display = 'none'; }, true);

  // ---------- Wiring ----------
  $('#ml-search').addEventListener('input', () => { shown = RESULT_PAGE; renderResults(); });
  $('#ml-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (currentResults[0]) select(currentResults[0]);
    } else if (e.key === 'Escape') {
      e.target.value = ''; shown = RESULT_PAGE; renderResults();
    }
  });
  $('#ml-results').addEventListener('click', (e) => {
    const t = e.target.closest('.tile');
    if (!t) return;
    const a = byKey.get(t.dataset.key);
    if (a) select(a);
  });
  $('#ml-qty').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addSelected(); }
  });
  $('#ml-addBtn').addEventListener('click', addSelected);
  $('#ml-viewBtn').addEventListener('click', () => { if (selected) Hub.show('items', selected.asset.key); });
  $('#ml-flatBtn').addEventListener('click', () => {
    if (!selected) return;
    selected.flat = selected.flat === true ? undefined : true;
    renderPick();
  });
  document.querySelectorAll('#v-materials [data-cat]').forEach(b => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    document.querySelectorAll('#v-materials [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    shown = RESULT_PAGE;
    renderResults();
  }));
  $('#ml-realStacks').addEventListener('change', (e) => {
    state.realStacks = e.target.checked;
    renderPick();
    renderAll();
  });
  $('#ml-listTitle').addEventListener('input', (e) => { state.title = e.target.value; persist(); });
  $('#ml-saveItemImg').addEventListener('click', (e) => runExport(e.currentTarget, 'Save image', exportItemList));
  $('#ml-saveListImg').addEventListener('click', (e) => runExport(e.currentTarget, 'Save image', exportMaterialList));
  $('#ml-copyBtn').addEventListener('click', async () => {
    const btn = $('#ml-copyBtn');
    const ok = await copyText(listText());
    btn.textContent = ok ? 'Copied' : 'Copy failed';
    setTimeout(() => { btn.textContent = 'Copy text'; }, 1500);
  });
  $('#ml-clearBtn').addEventListener('click', () => {
    const btn = $('#ml-clearBtn');
    if (btn.dataset.armed === '1') {
      state.entries = [];
      btn.dataset.armed = '';
      btn.textContent = 'Clear all';
      renderAll();
    } else {
      btn.dataset.armed = '1';
      btn.textContent = 'Click again to clear';
      setTimeout(() => { btn.dataset.armed = ''; btn.textContent = 'Clear all'; }, 2500);
    }
  });

  function setLib(on) {
    $('#ml-libPanel').hidden = !on;
    $('#ml-libBtn').setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  $('#ml-libBtn').addEventListener('click', () => setLib($('#ml-libPanel').hidden));
  $('#ml-libClose').addEventListener('click', () => setLib(false));
  $('#ml-libCopy').addEventListener('click', async () => {
    const btn = $('#ml-libCopy');
    const ok = await copyText(missingText());
    btn.textContent = ok ? 'Copied' : 'Copy failed';
    setTimeout(() => { btn.textContent = 'Copy missing list'; }, 1500);
  });
  $('#ml-libDl').addEventListener('click', () => {
    const blob = new Blob([missingText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'missing-textures.txt';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function setClean(on) {
    document.body.classList.toggle('clean', on);
    $('#ml-exitClean').hidden = !on;
    tip.style.display = 'none';
  }
  $('#ml-cleanBtn').addEventListener('click', () => setClean(true));
  $('#ml-exitClean').addEventListener('click', () => setClean(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('clean')) setClean(false);
  });

  // ---------- Boot + hub ----------
  loadSaved();
  let inited = false;
  function init() {
    inited = true;
    $('#ml-listTitle').value = state.title;
    $('#ml-realStacks').checked = state.realStacks;
    renderPick(); renderResults(); renderAll(); renderLib();
  }
  Hub.register('materials', {
    init,
    show() {},
    api: {
      hasEntries: () => state.entries.length > 0,
      say: (t) => setStatus(t),
      replace(entries, title) {
        state.entries = entries.map((e) => ({ key: e.key, qty: Math.max(1, Math.min(Math.round(e.qty), MAX_QTY)) }));
        if (title) state.title = title;
        persist();
        if (inited) { $('#ml-listTitle').value = state.title; renderAll(); }
      }
    }
  });
})();
