/* CrafTech embed: receive site theme colors from the parent page and map them onto toolkit variables. */
(function () {
  if (new URLSearchParams(location.search).get('embed') !== '1') return;
  document.documentElement.classList.add('embed');
  const map = { bg: 'background', panel: 'card', 'panel-2': 'muted', line: 'border', text: 'foreground', muted: 'muted-foreground', accent: 'primary' };
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'mc-toolkit:theme') return;
    const t = e.data.tokens || {}, r = document.documentElement.style;
    for (const k in map) if (t[map[k]]) r.setProperty('--' + k, 'hsl(' + t[map[k]] + ')');
    if (t['primary-foreground']) r.setProperty('--accent-fg', 'hsl(' + t['primary-foreground'] + ')');
    r.setProperty('color-scheme', e.data.dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('embed-light', !e.data.dark);
  });
  try { parent.postMessage({ type: 'mc-toolkit:ready' }, location.origin); } catch (e) { /* standalone */ }
})();
