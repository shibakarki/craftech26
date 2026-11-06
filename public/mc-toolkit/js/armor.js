(() => {
'use strict';
/* ARMOR — every armor piece and the enchantments it can receive. Data: js/data/armor-data.js */
const { $, el, CDN } = window.MC;
const DATA = window.MC_ARMOR.map((a) => ({
  id: a.id, name: a.name, slot: a.slot, mat: a.mat, dur: a.dur, ench: a.ench, rep: a.rep, def: a.def_, tou: a.tou, kb: a.kb,
  e: a.e.map((x) => ({ id: x[0], name: x[1], max: x[2], weight: x[3], anvil: x[4], min: x[5], maxc: x[6], excl: x[7], curse: !!x[8], table: !!x[9], trade: !!x[10], treasure: !!x[11], loot: !!x[12] })),
}));
const SLOTS = { head: 'Helmet', chest: 'Chestplate', legs: 'Leggings', feet: 'Boots' };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
const EXNAME = { 'exclusive_set/armor': 'Protection types', 'exclusive_set/boots': 'Boots movement' };
const icon = (id, cls) => { const i = el('img', cls); i.alt = ''; i.loading = 'lazy'; i.src = `${CDN}/items/${id}.png`; return i; };
const MORD = ['leather', 'copper', 'chainmail', 'iron', 'gold', 'diamond', 'netherite', 'turtle_scute', 'elytra'], SORD = ['head', 'chest', 'legs', 'feet'];
DATA.sort((a, b) => SORD.indexOf(a.slot) - SORD.indexOf(b.slot) || MORD.indexOf(a.mat) - MORD.indexOf(b.mat));
let slot = 'all', current = null, q = '';

function conflicts(a, e) {
  if (!e.excl) return [];
  return a.e.filter((o) => o !== e && o.excl === e.excl).map((o) => o.name);
}
function tags(e) {
  const t = [];
  if (e.curse) t.push('<span class="tg c">Curse</span>');
  if (e.table) t.push('<span class="tg t">Enchanting table</span>');
  if (e.trade) t.push('<span class="tg v">Villager</span>');
  if (e.loot) t.push('<span class="tg r">Loot chests</span>');
  if (e.treasure) t.push('<span class="tg s">Treasure</span>');
  if (!t.length) t.push('<span class="tg">Anvil / book</span>');
  return t.join('');
}
function bestBuild(a) {
  const main = [], alt = [], seen = new Set();
  a.e.filter((e) => !e.curse).forEach((e) => {
    const lv = e.max > 1 ? ' ' + ROMAN[e.max] : '';
    if (e.excl) {
      if (seen.has(e.excl)) { alt.push(e.name + lv); return; }
      seen.add(e.excl);
    }
    main.push(e.name + lv);
  });
  return { main, alt };
}
function renderOne(a) {
  const root = $('#ar-show');
  root.textContent = '';
  const head = el('div', 'show-head');
  const h = el('div'); h.append(el('h2', 'show-name', a.name), el('div', 'show-id', 'minecraft:' + a.id));
  const b = el('div', 'badges');
  b.append(el('span', 'badge on', a.slot === 'head' ? 'Head slot' : a.slot === 'chest' ? 'Chest slot' : a.slot === 'legs' ? 'Legs slot' : 'Feet slot'));
  b.append(el('span', 'badge', a.e.length + ' enchantments'));
  head.append(h, b);
  const hero = el('div', 'panel ar-hero');
  hero.append(icon(a.id, 'ar-big'));
  const st = el('div', 'ar-stats');
  const add = (k, v) => { const d = el('div', 'ar-st'); d.append(el('b', '', k), el('span', '', v)); st.append(d); };
  if (a.id !== 'elytra') { add('Defense', a.def); add('Toughness', a.tou); if (a.kb) add('Knockback res.', Math.round(a.kb * 100) + '%'); }
  add('Durability', a.dur); add('Enchantability', a.ench || 'None'); if (a.rep) add('Repair with', a.rep);
  hero.append(st);
  root.append(head, hero);
  // enchantments table
  const h3 = el('h3', 'ar-h', 'All possible enchantments'); root.append(h3);
  const wrap = el('div', 'panel ar-scroll');
  let rows = '';
  a.e.forEach((e) => {
    const c = conflicts(a, e);
    const lv = e.max > 1 ? 'I – ' + ROMAN[e.max] : 'I';
    const cost = e.table ? `Table level ${e.min[e.max - 1]}–${e.maxc[e.max - 1]} for ${ROMAN[e.max]}` : '';
    rows += `<tr><td class="n">${e.name}<small>${cost}</small></td><td><span class="lv">${lv}</span><div class="cf">max ${ROMAN[e.max]}</div></td><td>${tags(e)}</td><td class="cf">${c.length ? 'Conflicts: ' + c.join(', ') : '—'}</td><td class="cf">Weight ${e.weight} · anvil ×${e.anvil}</td></tr>`;
  });
  wrap.innerHTML = `<table class="ar-t"><tr><th>Enchantment</th><th>Levels</th><th>Obtained from</th><th>Incompatible with</th><th>Rarity</th></tr>${rows}</table>`;
  root.append(wrap);
  // exclusive groups
  const groups = {};
  a.e.forEach((e) => { if (e.excl) (groups[e.excl] = groups[e.excl] || []).push(e.name); });
  const gk = Object.keys(groups);
  if (gk.length) {
    root.append(el('h3', 'ar-h', 'Pick only one from each group'));
    gk.forEach((k) => { const g = el('div', 'ar-grp'); g.innerHTML = `<b>${EXNAME[k] || 'Group'}:</b> ${groups[k].join(' / ')}`; root.append(g); });
  }
  // build
  const bb = bestBuild(a);
  root.append(el('h3', 'ar-h', 'Best build'));
  const bd = el('div', 'ar-build');
  bb.main.forEach((t) => bd.append(el('span', '', t)));
  bb.alt.forEach((t) => bd.append(el('span', 'alt', 'or ' + t)));
  root.append(bd);
  root.append(el('p', 'ar-note', 'Green = a full set you can combine on one piece. Orange = swap-ins from the same group. Curses are left out on purpose. The enchanting table cannot give treasure enchantments such as Mending, Soul Speed or Frost Walker; use villagers, loot chests or fishing.'));
}
function renderMatrix() {
  const root = $('#ar-show');
  root.textContent = '';
  const head = el('div', 'show-head'); const h = el('div'); h.append(el('h2', 'show-name', 'Enchantment matrix'), el('div', 'show-id', 'Which slot can take which enchantment')); head.append(h);
  root.append(head);
  const cols = [['Helmet', 'iron_helmet'], ['Turtle helmet', 'turtle_helmet'], ['Chestplate', 'iron_chestplate'], ['Leggings', 'iron_leggings'], ['Boots', 'iron_boots'], ['Elytra', 'elytra']].map(([n, id]) => [n, DATA.find((a) => a.id === id)]);
  const all = new Map(); DATA.forEach((a) => a.e.forEach((e) => all.set(e.id, e)));
  let rows = '';
  [...all.values()].sort((x, y) => x.name.localeCompare(y.name)).forEach((e) => {
    rows += `<tr><td class="n">${e.name}<small>${e.max > 1 ? 'max ' + ROMAN[e.max] : 'single level'}</small></td>${cols.map(([, a]) => { const f = a.e.find((x) => x.id === e.id); return f ? `<td><span class="yes">${f.max > 1 ? ROMAN[f.max] : '✓'}</span></td>` : '<td><span class="no">–</span></td>'; }).join('')}</tr>`;
  });
  const wrap = el('div', 'panel ar-scroll');
  wrap.innerHTML = `<table class="ar-t mx"><tr><th>Enchantment</th>${cols.map(([n]) => `<th>${n}</th>`).join('')}</tr>${rows}</table>`;
  root.append(wrap, el('p', 'ar-note', 'The numbers are the maximum level. All materials of the same slot take the same enchantments; only the material changes how easily the table enchants them.'));
}
function renderList() {
  const box = $('#ar-results'); box.textContent = '';
  if (slot === 'matrix') { $('#ar-count').textContent = ''; return; }
  const L = DATA.filter((a) => (slot === 'all' || a.slot === slot || (slot === 'chest' && a.id === 'elytra')) && (!q || (a.name + ' ' + a.id).toLowerCase().includes(q)));
  $('#ar-count').textContent = L.length + ' pieces';
  L.forEach((a) => { const b = el('button', 'btn small ar-item'); b.type = 'button'; b.setAttribute('aria-pressed', a === current ? 'true' : 'false'); b.append(icon(a.id, 'ar-ico'), el('span', '', a.name)); b.addEventListener('click', () => select(a)); box.append(b); });
}
function select(a, noHash) {
  current = a; renderOne(a); renderList();
  if (!noHash && !window.MCT_SITE && Hub.current() === 'armor') { try { history.replaceState(null, '', '#armor/' + a.id); } catch (e) { /* sandboxed */ } }
}
document.querySelectorAll('#ar-tabs [data-slot]').forEach((b) => b.addEventListener('click', () => {
  slot = b.dataset.slot;
  document.querySelectorAll('#ar-tabs [data-slot]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
  if (slot === 'matrix') { renderMatrix(); renderList(); } else { renderList(); if (current) renderOne(current); }
}));
$('#ar-search').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); renderList(); });
Hub.register('armor', {
  init(id) { renderList(); select(DATA.find((a) => a.id === id) || DATA.find((a) => a.id === 'netherite_helmet') || DATA[0], true); },
  show(id) { if (id) { const a = DATA.find((x) => x.id === id); if (a && a !== current) select(a, true); } },
  hash: () => 'armor' + (current ? '/' + current.id : ''),
});
})();
