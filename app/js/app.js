/* Router, global actions and startup. */
'use strict';

const App = {
  route: { name: 'dash', args: [] },
  parse() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean).map(decodeURIComponent);
    const [name = 'dash', ...args] = parts;
    return { name: { library: 'library', game: 'game', runs: 'runs', run: 'run', settings: 'settings' }[name] || 'dash', args };
  },
  render(nav = false) {
    const view = $('#view');
    const prev = this.route;
    this.route = this.parse();
    const { name, args } = this.route;
    const top = view.scrollTop;
    let html = '';
    if (name === 'library') html = viewLibrary();
    else if (name === 'game') html = viewGame(args[0], args[1]);
    else if (name === 'runs') html = viewRuns();
    else if (name === 'run') html = viewRun(args[0], args[1] || 'overview');
    else if (name === 'settings') html = viewSettings();
    else html = viewDashboard();
    view.innerHTML = html;
    if (!nav && view.firstElementChild) view.firstElementChild.classList.remove('page-enter');
    // mount hooks
    if (name === 'game' && GAME[args[0]]) mountGame(GAME[args[0]], args[1]);
    if (name === 'runs') mountRuns();
    if (name === 'run' && runById(args[0])) mountRun(runById(args[0]), args[1] || 'overview');
    // nav highlight
    const navKey = { dash: 'dash', library: 'library', game: 'library', runs: 'runs', run: 'runs', settings: 'settings' }[name];
    $$('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === navKey));
    this.updateBg();
    if (nav) { const samePage = prev.name === name && prev.args[0] === args[0]; view.scrollTop = samePage ? Math.min(top, view.scrollHeight) : 0; if (!samePage) view.focus({ preventScroll: true }); }
    else view.scrollTop = top;
    document.title = { dash: 'Dashboard', library: 'Library', game: (GAME[args[0]] || {}).title, runs: 'Playthroughs', run: ((runById(args[0]) || {}).title) || 'Playthrough', settings: 'Settings' }[name] + ' · Campaign Companion';
  },
  updateBg() {
    const { name, args } = this.route;
    let g = null;
    if (name === 'game') g = GAME[args[0]];
    if (name === 'run') { const r = runById(args[0]); g = r && GAME[r.game]; }
    const el = $('#bgArt');
    if (g && S().settings.gameArt) { const url = `url('${g.heroImg}')`; if (el.style.backgroundImage !== url) el.style.backgroundImage = url; el.classList.add('on'); }
    else el.classList.remove('on');
  },
  /* called after an achievement's or mission's state changes anywhere */
  afterChange({ gid, aid, mid, fromDrawer } = {}) {
    const { name, args } = this.route;
    if (gid && aid) refreshAchRows(gid, aid);
    if (gid && mid) refreshMisRows(gid, mid);
    if (name === 'game' && args[0] === gid && args[1] !== 'notes') liveGame(GAME[gid], args[1]);
    else this.render();
    if (!fromDrawer && drawerCtx) {
      const sc = $('.drawer-body') ? $('.drawer-body').scrollTop : 0;
      if (aid && drawerCtx.kind !== 'm' && drawerCtx.gid === gid && drawerCtx.aid === aid) openAch(gid, aid);
      else if (mid && drawerCtx.kind === 'm' && drawerCtx.gid === gid && drawerCtx.mid === mid) openMis(gid, mid);
      else return;
      if ($('.drawer-body')) $('.drawer-body').scrollTop = sc;
    }
  },
  go(hash) { if (location.hash === hash) this.render(true); else location.hash = hash; },
};

/* ------------------------------------------------------------ actions */
const host = (el) => el.closest('[data-a]');
const ACTIONS = {
  palette: () => openPalette(),
  'close-drawer': () => closeDrawer(),
  'close-drawer-nav': () => closeDrawer(),
  'close-modal': () => closeModal(),
  'open-ach': (el) => openAch(el.dataset.g, el.dataset.a),
  'toggle-ach': (el) => { const h = host(el); toggleAch(h.dataset.g, h.dataset.a, h.dataset.run || null); },
  'toggle-plan': (el) => { const h = host(el); togglePlan(h.dataset.g, h.dataset.a); },
  'ach-bulk': (el) => {
    const g = GAME[App.route.args[0]];
    openMenu(el, [
      { label: 'Mark all shown as unlocked', icon: 'check', run: () => bulkMark(g, true) },
      { label: 'Mark all shown as locked', icon: 'lock', run: () => bulkMark(g, false) },
      { label: 'Add a custom goal', icon: 'pen', run: () => customGoalModal(g.id) },
    ]);
  },
  'add-custom': (el) => customGoalModal(el.dataset.game),
  'open-mis': (el) => openMis(el.dataset.g, el.dataset.m),
  'toggle-mis': (el) => { const h = el.closest('[data-m]'); toggleMis(h.dataset.g, h.dataset.m, h.dataset.run || null); },
  'toggle-mis-plan': (el) => { const h = el.closest('[data-m]'); toggleMisPlan(h.dataset.g, h.dataset.m); },
  'mis-inc': (el) => { const h = el.closest('[data-m]'); bumpMis(h.dataset.g, h.dataset.m, 1); },
  'toggle-rot': (el, e) => {
    if (e) e.preventDefault();
    const gid = el.dataset.g; const g = GAME[gid]; if (!g) return;
    const wasOn = rotationOn(); const on = !inRotation(gid);
    setRotation(gid, on);
    toast(`${icon(on ? 'check' : 'x')} ${esc(g.short)} ${on ? 'added to' : 'removed from'} your rotation`);
    const inPlace = App.route.name === 'library' && libUI.family !== 'installed' && wasOn === rotationOn();
    if (!inPlace) { App.render(); return; }
    for (const b of document.querySelectorAll(`[data-action="toggle-rot"][data-g="${gid}"]`)) {
      b.classList.toggle('on', on);
      b.title = on ? 'In your rotation (click to remove)' : 'Add to your rotation';
      b.innerHTML = icon(on ? 'check' : 'plus', 'sm');
      const c = b.closest('.game-card'); if (c) c.classList.toggle('rot', on);
    }
    const n = document.getElementById('libRotN'); if (n) n.textContent = S().settings.rotation.filter((x) => GAME[x]).length;
  },
  'start-mis-run': () => {
    const { gid, mid } = drawerCtx; const run = startMissionRun(gid, mid); if (!run) return;
    App.afterChange({ gid, mid, fromDrawer: true }); openMis(gid, mid);
    toast(`${icon('film')} <span><b>${esc(run.title)}</b> added to your current playthroughs</span>`, { action: () => { location.hash = `#/run/${run.id}`; }, actionLabel: 'Open' });
  },
  'mis-fold': (el) => {
    const g = GAME[App.route.args[0]]; const x = g.mgroups.find((y) => y.id === el.dataset.grp) || { id: el.dataset.grp };
    setMisFold(g, [x.id], !misFolded(g, x)); renderMisList(g);
  },
  'mis-dec': (el) => { const h = el.closest('[data-m]'); bumpMis(h.dataset.g, h.dataset.m, -1); },
  'mis-bulk': (el) => {
    const g = GAME[App.route.args[0]];
    openMenu(el, [
      { label: 'Mark all shown as done', icon: 'check', run: () => bulkMarkMis(g, true) },
      { label: 'Mark all shown as not done', icon: 'undo', run: () => bulkMarkMis(g, false) },
      { label: 'Expand all sections', icon: 'down', run: () => { setMisFold(g, g.mgroups.map((x) => x.id).concat('custom'), false); renderMisList(g); } },
      { label: 'Collapse all sections', icon: 'right', run: () => { setMisFold(g, g.mgroups.map((x) => x.id).concat('custom'), true); renderMisList(g); } },
      { label: 'Add a mission', icon: 'plus', run: () => customMissionModal(g.id) },
      { label: 'Paste a list of missions', icon: 'list', run: () => pasteMissionsModal(g.id) },
    ]);
  },
  'add-mis': (el) => customMissionModal(el.dataset.game),
  'edit-mis': () => { const { gid, mid } = drawerCtx; const c = (S().customMis[gid] || []).find((x) => x.id === mid); closeDrawer(); customMissionModal(gid, c); },
  'delete-mis': async () => {
    const { gid, mid } = drawerCtx; const c = (S().customMis[gid] || []).find((x) => x.id === mid);
    if (!(await confirmBox(`Delete the mission "${esc(c.name)}"?`, { ok: 'Delete', danger: true }))) return;
    S().customMis[gid] = S().customMis[gid].filter((x) => x.id !== mid);
    if (S().mis[gid]) delete S().mis[gid][mid];
    for (const r of S().runs) r.targets = r.targets.filter((t) => t !== 'm:' + mid);
    Store.touch(); closeDrawer(); App.render();
  },
  'edit-custom': () => { const { gid, aid } = drawerCtx; const c = (S().custom[gid] || []).find((x) => x.id === aid); closeDrawer(); customGoalModal(gid, c); },
  'delete-custom': async () => {
    const { gid, aid } = drawerCtx; const c = (S().custom[gid] || []).find((x) => x.id === aid);
    if (!(await confirmBox(`Delete the custom goal "${esc(c.name)}"?`, { ok: 'Delete', danger: true }))) return;
    S().custom[gid] = S().custom[gid].filter((x) => x.id !== aid);
    if (S().ach[gid]) delete S().ach[gid][aid];
    for (const r of S().runs) r.targets = r.targets.filter((t) => t !== aid);
    Store.touch(); closeDrawer(); App.render();
  },
  'new-run': (el) => runModal(null, { game: el.dataset.game, status: el.dataset.status }),
  'open-run': (el) => { location.hash = `#/run/${el.closest('[data-run]').dataset.run}`; },
  'edit-run': (el) => runModal(runById(el.dataset.run)),
  'run-menu': (el) => {
    const r = runById(el.dataset.run);
    openMenu(el, [
      { label: 'Duplicate', icon: 'copy', run: () => { const c = JSON.parse(JSON.stringify(r)); c.id = uid(); c.title = `${r.title} (copy)`; c.created = today(); c.episodes = []; c.journal = []; c.status = 'planned'; c.started = null; c.finished = null; S().runs.unshift(c); Store.touch(); location.hash = `#/run/${c.id}`; } },
      { label: 'Open game page', icon: 'library', run: () => { location.hash = `#/game/${r.game}`; } },
      { label: 'Delete playthrough', icon: 'trash', danger: true, run: async () => { if (await confirmBox(`Delete <b>${esc(r.title || 'this run')}</b> with its ${plural(r.episodes.length, 'episode')} and ${plural(r.journal.length, 'journal entry', 'journal entries')}? Unlocked achievements stay unlocked.`, { ok: 'Delete', danger: true })) { S().runs = S().runs.filter((x) => x !== r); Store.touch(); location.hash = '#/runs'; } } },
    ]);
  },
  'pick-targets': (el) => pickTargetsModal(runById(el.dataset.run)),
  'add-target': (el) => { const r = runById(el.dataset.run); if (!r.targets.includes(el.dataset.a)) r.targets.push(el.dataset.a); Store.touch(); App.render(); },
  untarget: (el) => { const h = el.closest('[data-run]'); const r = runById(h.dataset.run); const t = h.dataset.m ? 'm:' + h.dataset.m : h.dataset.a; r.targets = r.targets.filter((x) => x !== t); Store.touch(); App.render(); },
  'new-ep': (el) => episodeModal(runById(el.dataset.run)),
  'edit-ep': (el) => { const r = runById(el.dataset.run); episodeModal(r, r.episodes.find((e) => e.id === el.dataset.ep)); },
  'open-url': (el) => {
    const url = el.dataset.url;
    if (!/^https?:\/\//i.test(url)) { toast(`${icon('info')} Only http(s) links can be opened`); return; }
    if (window.companion && window.companion.openExternal) window.companion.openExternal(url); else window.open(url, '_blank', 'noopener');
  },
  'add-journal': (el) => {
    const r = runById(el.dataset.run); const text = $('#jText').value.trim();
    if (!text) { $('#jText').focus(); return; }
    const ingame = $('#jIngame').value.trim();
    r.journal.push({ id: uid(), ts: Date.now(), d: $('#jDate').value || today(), ingame, kind: $('#jKind').value, text });
    if (ingame && $('#jUpdate').checked) r.ingameNow = ingame;
    Store.touch(); App.render(); setTimeout(() => $('#jText') && $('#jText').focus(), 30);
  },
  'del-journal': async (el) => { const r = runById(el.dataset.run); if (!(await confirmBox('Delete this journal entry?', { ok: 'Delete', danger: true }))) return; r.journal = r.journal.filter((j) => j.id !== el.dataset.j); Store.touch(); App.render(); },
  export: () => exportBackup(),
  import: () => importBackup(),
  reset: () => resetAll(),
  'open-folder': () => window.companion && window.companion.openFolder(),
};
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-action]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.action] || ACTIONS_EXTRA[el.dataset.action]; if (!fn) return;
  if (el.tagName === 'A' && el.dataset.action !== 'close-drawer-nav') e.preventDefault();
  e.stopPropagation();
  fn(el, e);
});

/* ---------------------------------------------------------- keyboard */
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if ($('.palette')) closeModal(); else openPalette(); return; }
  if (e.key === 'Escape') {
    if ($('#ctxMenu')) return closeMenu();
    if ($('#modalRoot').classList.contains('on')) return closeModal();
    if ($('#drawer').classList.contains('on')) return closeDrawer();
  }
  if (e.key === '/' && !typing && ($('#achQ') || $('#misQ'))) { e.preventDefault(); ($('#achQ') || $('#misQ')).focus(); }
  if ((e.key === 'Enter' || e.key === ' ') && !typing && document.activeElement && document.activeElement.matches('.ach, .mis, .mini-ach, .feed-item, .run-card, .ep, .weekly-card.compact')) { e.preventDefault(); document.activeElement.click(); }
});


window.addEventListener('hashchange', () => { closeDrawer(); closeMenu(); if ($('#modalRoot').classList.contains('on')) closeModal(); App.render(true); });

/* ------------------------------------------------------------- start */
function welcome() {
  openModal({
    title: 'Welcome to Campaign Companion',
    body: `<div class="col" style="gap:14px">
      <p class="muted" style="margin:0">Your offline tracker for ${GAMES.length} games: ${GAMES.filter((g) => g.family === 'paradox').length} Paradox, ${GAMES.filter((g) => g.family === 'totalwar').length} historical Total War, ${GAMES.filter((g) => g.family === 'wargame').length} wargames, ${GAMES.filter((g) => g.family === 'strategy').length} strategy and ${GAMES.filter((g) => g.family === 'sandbox').length} sandbox games. It holds ${fmtNum(GAMES.reduce((a, g) => a + g.list.length, 0))} achievements and challenges plus ${fmtNum(GAMES.reduce((a, g) => a + g.mlist.length, 0))} missions and campaigns, so it never needs the internet or access to your game files.</p>
      <div class="form-grid">
        <label class="field">What should we call you? <input class="input" name="name" maxlength="60" placeholder="Commander"></label>
        <label class="field"><span class="lbl-row">Channel / handle <span class="hint">optional</span></span><input class="input" name="handle" maxlength="60" placeholder="@yourchannel"></label>
      </div>
      <div class="suggest"><b>Getting started:</b> open a game in the Library and tick off the achievements or missions you already have (the ⋯ menu can mark a whole filtered list at once). Then create a playthrough for the campaign you're recording, or start one of this week's historical picks on the dashboard.</div>
    </div>`,
    foot: `<button class="btn primary" id="welcomeGo">${icon('check', 'sm')} Let's go</button>`,
    onMount: (m) => {
      m.querySelector('#welcomeGo').onclick = () => { const f = formData(m); if (f.name) S().profile.name = f.name; if (f.handle) S().profile.handle = f.handle.startsWith('@') || !f.handle ? f.handle : '@' + f.handle; S().settings.welcomed = true; Store.touch(); closeModal(); App.render(); };
    },
    onClose: () => { if (!S().settings.welcomed) { S().settings.welcomed = true; Store.touch(); } },
  });
}

(async function start() {
  await Store.init();
  migrateCampaignRuns();
  applySettings();
  App.render(true);
  if (Store.loadError) toast(`${icon('info')} ${esc(Store.loadError)}`, { ms: 9000 });
  if (!S().settings.welcomed) welcome();
  if (window.companion && window.companion.onBeforeQuit) window.companion.onBeforeQuit(() => Store.flushNow());
})();
