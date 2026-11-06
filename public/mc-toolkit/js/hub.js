/* ---------- Hub: tabs, routing, cross-tool calls ---------- */
window.Hub = (function () {
  'use strict';
  const NAMES = ['schem', 'materials', 'items', 'mobs', 'armor', 'trims'];
  const SLUG = { schem: 'schematic', materials: 'materials', items: 'items', mobs: 'mobs', armor: 'armor', trims: 'trims' };
  const views = {};
  let cur = null;
  function register(name, def) { views[name] = Object.assign({ inited: false }, def); }
  function setHash(h) { if (window.MCT_SITE) return; try { if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h); } catch (e) { /* sandboxed */ } }
  function show(name, arg, opts) {
    const v = views[name];
    if (!v) return;
    opts = opts || {};
    cur = name;
    if (!window.MCT_SITE) NAMES.forEach((n) => { const node = document.getElementById('v-' + n); if (node) node.hidden = n !== name; });
    if (!window.MCT_SITE) document.body.classList.toggle('v-schem', name === 'schem');
    if (!window.MCT_SITE) document.body.classList.toggle('v-trims', name === 'trims');
    document.querySelectorAll('.shell [data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === name ? 'true' : 'false'));
    if (!v.inited) { v.inited = true; if (v.init) v.init(arg); }
    if (v.show) v.show(arg);
    try { localStorage.setItem('mc-toolkit:view', name); } catch (e) { /* storage unavailable */ }
    if (!opts.noHash) setHash(v.hash ? v.hash() : SLUG[name]);
    window.dispatchEvent(new Event('resize'));
  }
  function route() {
    let h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = ''; }
    const [a, b] = h.split('/');
    if (!a && new URLSearchParams(location.search).get('file')) return show('schem', undefined, { noHash: true });
    if (a === 'schematic' || a === 'schem') return show('schem', undefined, { noHash: true });
    if (a === 'materials') return show('materials', undefined, { noHash: true });
    if (a === 'items') return show('items', b, { noHash: true });
    if (a === 'mobs') return show('mobs', b, { noHash: true });
    if (a === 'armor') return show('armor', b, { noHash: true });
    if (a === 'trims') return show('trims', b, { noHash: true });
    if (a && window.MC && window.MC.byKey.has(a)) return show('items', a, { noHash: true });   // old item_viewer.html#id links
    let saved = null;
    try { saved = localStorage.getItem('mc-toolkit:view'); } catch (e) { /* storage unavailable */ }
    show(NAMES.includes(saved) ? saved : 'schem', undefined, { noHash: true });
  }
  document.querySelectorAll('.shell [data-view]').forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
  window.addEventListener('hashchange', route);
  return { register, show, route, current: () => cur, api: (n) => (views[n] && views[n].api) || null };
})();
