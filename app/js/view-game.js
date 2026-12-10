/* Game page: hero, achievement tracker, playthroughs, codex (wiki facts), notes. */
'use strict';

const gameUI = {}; // per-game filter state, kept for the session
function gUI(gid) { return (gameUI[gid] = gameUI[gid] || { q: '', status: 'all', rarity: 'all', group: 'all', di: 'all', sort: 'default' }); }
const misUI = {}; // per-game mission filters
function mUI(gid) { return (misUI[gid] = misUI[gid] || { q: '', status: 'all', group: 'all', side: 'all', owned: false }); }

function viewGame(gid, tab) {
  const g = GAME[gid];
  if (!g) return `<div class="empty">${icon('info')}<h4>Game not found</h4><a class="btn sm" href="#/library">Back to library</a></div>`;
  tab = tab || gameDefaultTab(g);
  if (tab === 'missions' && !g.hasMis && !(S().customMis[gid] || []).length) tab = 'achievements';
  const runs = S().runs.filter((r) => r.game === gid);
  const misTab = g.hasMis ? [['missions', 'Missions', missionList(g).length]] : [];
  const achTab = hasAchTab(g) || tab === 'achievements' ? [['achievements', g.official ? 'Achievements' : 'Challenges', gameList(g).length]] : [];
  const tabs = [...(gameDefaultTab(g) === 'missions' ? misTab.concat(achTab) : achTab.concat(misTab)), ['runs', 'Playthroughs', runs.length], ['codex', 'Codex', null], ['notes', 'Notes & goals', null]];
  let body = '';
  if (tab === 'missions') body = gameMisTab(g);
  else if (tab === 'runs') body = gameRunsTab(g, runs);
  else if (tab === 'codex') body = gameCodexTab(g);
  else if (tab === 'notes') body = gameNotesTab(g);
  else body = gameAchTab(g);
  return `<div class="page-enter">
    <a class="back" href="#/library">${icon('back', 'sm')} Library</a>
    <div class="hero">
      <div class="hero-bg" style="background-image:url('${g.heroImg}')"></div>
      <div class="hero-in">
        <img class="hero-cover" src="${g.cover}" alt="">
        <div style="min-width:0;flex:1 1 280px">
          <div class="row wrap" style="gap:6px;margin-bottom:10px"><span class="chip">${icon(FAMILY_IC[g.family] || 'shield', 'sm')} ${g.family_l}</span>${g.official ? '<span class="chip">Steam achievements</span>' : g.hasMis && !gameList(g).length ? '<span class="chip">No Steam achievements</span>' : '<span class="chip acc">Unofficial challenges</span>'}${g.hasMis ? `<span class="chip acc">${icon('target', 'sm')} ${plural(g.mlist.length, 'mission')}</span>` : ''}</div>
          <h1>${esc(g.title)}</h1>
          <div class="meta"><span>${icon('calendar', 'sm')} ${g.year}</span><span>${icon('clock', 'sm')} ${esc(g.era)}</span><span>${icon('user', 'sm')} ${esc(g.dev)}</span></div>
        </div>
        <div class="hero-stats" id="gameLive">${gameLiveStats(g)}</div>
      </div>
    </div>
    <nav class="tabs">${tabs.map(([k, l, n]) => `<a href="#/game/${gid}/${k}" class="${tab === k ? 'on' : ''}">${l}${n != null ? ` <span class="n">${n}</span>` : ''}</a>`).join('')}</nav>
    ${body}
  </div>`;
}
function gameLiveStats(g) {
  const s = gameStats(g);
  if (g.hasMis) {
    const ms = missionStats(g);
    const showAch = g.official || s.total || s.customTotal;
    return `${showAch ? `<div class="ring-pair">${ring(s.pct, 74, 6, s.pct + '%', g.official ? 'achiev.' : 'goals')}</div>` : ''}<div class="ring-pair mring">${ring(ms.pct, showAch ? 74 : 84, showAch ? 6 : 7, ms.pct + '%', 'missions')}</div>
    <div class="hs-list">
      ${showAch ? `<span class="k">${g.official ? 'Achievements' : 'Challenges'}</span><span class="v">${s.unlocked} / ${s.total}</span>` : ''}
      <span class="k">Missions</span><span class="v">${ms.itemsDone} / ${ms.items}</span>
      ${ms.total !== ms.items ? `<span class="k">Incl. packs</span><span class="v">${ms.done} / ${ms.total}</span>` : ''}
      <span class="k">Planned</span><span class="v">${s.planned + ms.planned}</span>
      ${s.rarest ? `<span class="k">Rarest</span><span class="v ellipsis" style="max-width:150px" title="${esc(s.rarest.name)}">${s.rarest.pct}%</span>` : ''}
    </div>`;
  }
  return `${ring(s.pct, 84, 7, s.pct + '%', 'done')}
    <div class="hs-list">
      <span class="k">Unlocked</span><span class="v">${s.unlocked} / ${s.total}</span>
      <span class="k">Planned</span><span class="v">${s.planned}</span>
      ${s.customTotal ? `<span class="k">Custom goals</span><span class="v">${s.customDone} / ${s.customTotal}</span>` : ''}
      ${s.rarest ? `<span class="k">Rarest</span><span class="v ellipsis" style="max-width:150px" title="${esc(s.rarest.name)}">${s.rarest.pct}%</span>` : ''}
    </div>`;
}

/* --------------------------------------------------------- achievements */
function filteredAch(g) {
  const f = gUI(g.id);
  const m = S().ach[g.id] || {};
  let list = gameList(g).filter((a) => {
    const s = m[a.id] || {};
    if (f.status === 'locked' && s.u) return false;
    if (f.status === 'unlocked' && !s.u) return false;
    if (f.status === 'planned' && !s.p) return false;
    if (f.rarity !== 'all') { const r = rarityOf(a.pct); if (!r || r.k !== f.rarity) return false; }
    if (f.group !== 'all' && String(a.group) !== f.group) return false;
    if (f.di !== 'all') { const w = g.wiki[a.id]; if (!w || w.di !== f.di) return false; }
    if (f.q) { const w = g.wiki[a.id] || {}; if (!matches(`${a.name} ${a.desc} ${w.start || ''} ${s.n || ''}`, f.q)) return false; }
    return true;
  });
  const by = {
    rare: (a, b) => (a.pct ?? 999) - (b.pct ?? 999),
    common: (a, b) => (b.pct ?? -1) - (a.pct ?? -1),
    name: (a, b) => a.name.localeCompare(b.name),
    recent: (a, b) => ((m[b.id] || {}).d || (m[b.id] && m[b.id].u ? '0' : '')).localeCompare((m[a.id] || {}).d || (m[a.id] && m[a.id].u ? '0' : '')),
    locked: (a, b) => (!!(m[a.id] || {}).u - !!(m[b.id] || {}).u),
  }[f.sort];
  if (by) list = list.slice().sort(by);
  return list;
}
function gameAchTab(g) {
  const f = gUI(g.id);
  const all = gameList(g); const m = S().ach[g.id] || {};
  const nU = all.filter((a) => m[a.id] && m[a.id].u).length, nP = all.filter((a) => m[a.id] && m[a.id].p).length;
  const hasCustom = (S().custom[g.id] || []).length;
  const groups = (g.groups || []).length > 1 || hasCustom;
  const hasDi = Object.keys(g.wiki || {}).length > 0;
  const hasPct = g.official;
  return `<div class="toolbar-sentinel" id="achSentinel"></div><div class="toolbar" id="achToolbar">
      <div class="search-in">${icon('search', 'sm')}<input class="input pill" id="achQ" placeholder="Search names, descriptions, countries…" value="${esc(f.q)}" autocomplete="off"></div>
      <div class="seg" id="achStatus">${[['all', 'All', all.length], ['locked', 'Locked', all.length - nU], ['unlocked', 'Unlocked', nU], ['planned', 'Planned', nP]].map(([k, l, n]) => `<button data-st="${k}" class="${f.status === k ? 'on' : ''}">${l} <span class="n">${n}</span></button>`).join('')}</div>
      ${hasPct ? `<select class="select pill" data-gf="rarity"><option value="all">Any rarity</option>${RARITY.slice().reverse().map((r) => `<option value="${r.k}" ${f.rarity === r.k ? 'selected' : ''}>${r.l}</option>`).join('')}</select>` : ''}
      ${hasDi ? `<select class="select pill" data-gf="di"><option value="all">Any difficulty</option>${Object.entries(DI_LABEL).map(([k, l]) => `<option value="${k}" ${f.di === k ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      ${groups ? `<select class="select pill" data-gf="group"><option value="all">All content</option>${(g.groups || []).map((x) => `<option value="${x.id}" ${f.group === String(x.id) ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${hasCustom ? `<option value="custom" ${f.group === 'custom' ? 'selected' : ''}>Custom goals</option>` : ''}</select>` : ''}
      <select class="select pill" data-gf="sort">${[['default', 'Default order'], ...(hasPct ? [['rare', 'Rarest first'], ['common', 'Most common first']] : []), ['name', 'A – Z'], ['locked', 'Locked first'], ['recent', 'Recently unlocked']].map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="count" id="achCount"></span>
      <button class="icon-btn sm" data-action="ach-bulk" title="More actions">${icon('more')}</button>
    </div>
    <div class="ach-grid" id="achList"></div>`;
}
function renderAchList(g) {
  const el = $('#achList'); if (!el) return;
  const list = filteredAch(g);
  el.innerHTML = list.length ? list.map((a) => achRow(g, a)).join('')
    : `<div class="empty" style="grid-column:1/-1">${icon('search')}<h4>No achievements match</h4><p>Clear the search or filters to see everything.</p></div>`;
  const c = $('#achCount'); if (c) c.textContent = `${list.length} shown`;
}

/* ------------------------------------------------------------- missions */
function dlcOwnedName(g, name) {
  if (!name || name === 'free') return true;
  const d = (g.dlc || []).find((x) => x.n === name || x.n.startsWith(name));
  if (!d) return true;
  return (S().dlcOwned[g.id] || []).includes(String(d.id || d.n));
}
function filteredMis(g) {
  const f = mUI(g.id);
  return missionList(g).filter((m) => {
    const s = mState(g.id, m.id) || {};
    const done = isMDone(g.id, m.id);
    if (f.status === 'todo' && done) return false;
    if (f.status === 'done' && !done) return false;
    if (f.status === 'planned' && !s.p) return false;
    if (f.group !== 'all' && m.group !== f.group) return false;
    if (f.side !== 'all' && (m.side || '') !== f.side) return false;
    if (f.owned && m.group !== 'custom' && !dlcOwnedName(g, m.dlc || (g.mGroup[m.group] || {}).dlc)) return false;
    if (f.q && !matches(`${m.name} ${m.side || ''} ${m.desc} ${(g.mGroup[m.group] || {}).n || ''} ${s.n || ''}`, f.q)) return false;
    return true;
  });
}
function misCounts(g) {
  const all = missionList(g); const m = S().mis[g.id] || {};
  const nD = all.filter((x) => isMDone(g.id, x.id)).length, nP = all.filter((x) => m[x.id] && m[x.id].p).length;
  return { all: all.length, todo: all.length - nD, done: nD, planned: nP };
}
function gameMisTab(g) {
  const f = mUI(g.id);
  const c = misCounts(g);
  const sides = [...new Set(missionList(g).map((m) => m.side).filter(Boolean))];
  const groups = g.mgroups.concat((S().customMis[g.id] || []).length ? [{ id: 'custom', n: 'Your missions' }] : []);
  const hasDlc = g.mgroups.some((x) => x.dlc && x.dlc !== 'free') || g.mlist.some((m) => m.dlc);
  return `<div class="toolbar-sentinel" id="achSentinel"></div><div class="toolbar" id="achToolbar">
      <div class="search-in">${icon('search', 'sm')}<input class="input pill" id="misQ" placeholder="Search missions, battles, places…" value="${esc(f.q)}" autocomplete="off"></div>
      <div class="seg" id="misStatus">${[['all', 'All'], ['todo', 'To do'], ['done', 'Done'], ['planned', 'Planned']].map(([k, l]) => `<button data-st="${k}" class="${f.status === k ? 'on' : ''}">${l} <span class="n">${c[k]}</span></button>`).join('')}</div>
      ${groups.length > 1 ? `<select class="select pill" data-mf="group"><option value="all">All content</option>${groups.map((x) => `<option value="${esc(x.id)}" ${f.group === x.id ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select>` : ''}
      ${sides.length > 1 ? `<select class="select pill" data-mf="side"><option value="all">Any side</option>${sides.map((x) => `<option value="${esc(x)}" ${f.side === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}
      ${hasDlc ? `<label class="check small" title="Uses the DLC you ticked in the Codex tab"><input type="checkbox" id="misOwned" ${f.owned ? 'checked' : ''}> Only DLC I own</label>` : ''}
      <span class="count" id="misCount"></span>
      <button class="icon-btn sm" data-action="mis-bulk" title="More actions">${icon('more')}</button>
    </div>
    <div id="misList"></div>`;
}
function renderMisList(g) {
  const el = $('#misList'); if (!el) return;
  const list = filteredMis(g);
  const by = {};
  for (const m of list) (by[m.group] = by[m.group] || []).push(m);
  const groups = g.mgroups.concat([{ id: 'custom', n: 'Your missions', k: 'custom', d: 'Missions you added yourself.' }]);
  el.innerHTML = list.length ? groups.filter((x) => by[x.id]).map((x) => {
    const all = missionList(g).filter((m) => m.group === x.id);
    const done = all.filter((m) => isMDone(g.id, m.id)).length;
    const owned = dlcOwnedName(g, x.dlc);
    return `<section class="mis-group">
      <div class="mis-gh"><div style="min-width:0"><h3>${esc(x.n)}</h3>${x.d ? `<div class="small dim">${esc(x.d)}</div>` : ''}</div><span class="spacer"></span>
        ${x.dlc ? `<span class="chip ${owned ? '' : 'dim'}" title="${owned ? '' : 'Not ticked as owned in the Codex tab'}">${x.dlc === 'free' ? 'Free update' : 'DLC: ' + esc(x.dlc)}</span>` : ''}
        <span class="chip ${done === all.length ? 'good' : ''}">${done} / ${all.length}</span></div>
      <div class="mis-grid">${by[x.id].map((m) => misRow(g, m)).join('')}</div></section>`;
  }).join('') : `<div class="empty">${icon('search')}<h4>No missions match</h4><p>Clear the search or filters to see everything.</p></div>`;
  const c = $('#misCount'); if (c) c.textContent = `${list.length} shown`;
}
async function bulkMarkMis(g, on) {
  const list = filteredMis(g);
  const changing = list.filter((m) => isMDone(g.id, m.id) !== on);
  if (!changing.length) { toast(`${icon('info')} Nothing to change`); return; }
  const ok = await confirmBox(on
    ? `Mark <b>${changing.length}</b> shown mission${changing.length === 1 ? '' : 's'} as done? They'll be recorded without a date so your activity charts stay accurate.`
    : `Mark <b>${changing.length}</b> shown mission${changing.length === 1 ? '' : 's'} as not done? Dates and counters will be cleared.`, { ok: on ? 'Mark done' : 'Mark not done', danger: !on });
  if (!ok) return;
  const snapshot = JSON.parse(JSON.stringify(S().mis[g.id] || {}));
  for (const m of changing) setMDone(g.id, m.id, on, null);
  App.render();
  toast(`${icon('check')} Updated ${plural(changing.length, 'mission')}`, { action: () => { S().mis[g.id] = snapshot; Store.touch(); App.render(); } });
}

/* ------------------------------------------------------------- runs tab */
function gameRunsTab(g, runs) {
  return `<div class="row" style="margin-bottom:14px"><p class="muted" style="margin:0">Every campaign you've logged for ${esc(g.title)}.</p><span class="spacer"></span><button class="btn primary sm" data-action="new-run" data-game="${g.id}">${icon('plus', 'sm')} New playthrough</button></div>
    ${runs.length ? `<div class="lib-grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${runs.map(runCard).join('')}</div>`
      : `<div class="panel empty">${icon('film')}<h4>No playthroughs for this game yet</h4><p>Plan a run, pick the achievements you're going for, and log episodes as you record them.</p></div>`}`;
}

/* ------------------------------------------------------------ codex tab */
function gameCodexTab(g) {
  const s = gameStats(g); const m = S().ach[g.id] || {};
  const tiers = RARITY.slice().reverse().map((r) => {
    const inTier = g.list.filter((a) => { const x = rarityOf(a.pct); return x && x.k === r.k; });
    const got = inTier.filter((a) => m[a.id] && m[a.id].u).length;
    return { r, n: inTier.length, got };
  });
  const maxTier = Math.max(1, ...tiers.map((t) => t.n));
  const locked = g.list.filter((a) => !(m[a.id] && m[a.id].u) && a.pct != null);
  const quick = locked.slice().sort((a, b) => b.pct - a.pct).slice(0, 6);
  const hard = locked.slice().sort((a, b) => a.pct - b.pct).slice(0, 6);
  const owned = new Set(S().dlcOwned[g.id] || []);
  const showX = S().settings.showExtraDlc;
  const dlcs = (g.dlc || []).filter((d) => showX || !d.x);
  const diCounts = {};
  for (const w of Object.values(g.wiki || {})) if (w.di) diCounts[w.di] = (diCounts[w.di] || 0) + 1;
  const mini = (a) => `<div class="mini-ach" data-action="open-ach" data-g="${g.id}" data-a="${esc(a.id)}">${achThumb(g, a)}<div style="min-width:0"><div class="t ellipsis">${esc(a.name)}</div><div class="small dim ellipsis">${esc(a.desc)}</div></div><span class="p">${a.pct}%</span></div>`;
  return `<div class="codex">
    <div class="panel pad">
      <div class="panel-h"><h3>About</h3></div>
      ${g.about ? `<p class="muted" style="margin:0 0 14px">${esc(g.about)}</p>` : ''}
      <div class="kv">
        <span class="k">Developer</span><span>${esc(g.dev)}</span>
        ${g.publisher ? `<span class="k">Publisher</span><span>${esc(g.publisher)}</span>` : ''}
        <span class="k">Released</span><span>${g.year}</span>
        <span class="k">Timeframe</span><span>${esc(g.era)}</span>
        <span class="k">Start dates</span><span>${(g.starts || []).map(esc).join('<br>')}</span>
        ${g.official || g.list.length ? `<span class="k">${g.official ? 'Achievements' : 'Challenges'}</span><span>${g.list.length}${g.official ? ' on Steam' : ' (unofficial)'}</span>` : `<span class="k">Achievements</span><span>None on Steam</span>`}
        ${g.hasMis ? `<span class="k">Missions</span><span>${g.mlist.length} built in, in ${plural(g.mgroups.length, 'group')}</span>` : ''}
        ${g.expansions ? `<span class="k">Expansions</span><span>${g.expansions.map(esc).join('<br>')}</span>` : ''}
      </div>
    </div>
    <div class="panel pad">
      <div class="panel-h"><h3>${g.hasMis ? 'How progress is tracked' : g.official ? 'Keeping achievements enabled' : 'About these challenges'}</h3></div>
      <ul>${(g.rules || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="panel-h" style="margin-top:16px"><h3>Planning tips</h3></div>
      <ul>${(g.tips || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    </div>
    ${g.official ? `<div class="panel pad">
      <div class="panel-h"><h3>Rarity breakdown</h3><span class="spacer"></span><span class="sub">Steam global unlock rates</span></div>
      <div class="rar-bars">${tiers.map((t) => `<div class="rar-row"><span class="chip r-${t.r.k}" style="justify-self:start"><span class="dot"></span>${t.r.l}</span><div class="bar"><b style="width:${(t.n / maxTier) * 100}%"></b><i style="width:${(t.got / maxTier) * 100}%"></i></div><span class="num small" style="text-align:right">${t.got} / ${t.n}</span></div>`).join('')}</div>
      <p class="tiny dim" style="margin:12px 0 0">Under 1% Legendary · 1–4% Epic · 4–10% Rare · 10–25% Uncommon · 25%+ Common.</p>
      ${Object.keys(diCounts).length ? `<div class="sep"></div><div class="small muted" style="margin-bottom:8px">Wiki difficulty ratings</div><div class="row wrap" style="gap:6px">${Object.keys(DI_LABEL).filter((k) => diCounts[k]).map((k) => `<span class="chip di di-${k}">${DI_LABEL[k]} · ${diCounts[k]}</span>`).join('')}</div>` : ''}
    </div>
    <div class="panel pad">
      <div class="panel-h"><h3>Quick wins</h3><span class="spacer"></span><span class="sub">Most-earned achievements you don't have yet</span></div>
      ${quick.length ? quick.map(mini).join('') : `<p class="dim small">Nothing left: you have them all.</p>`}
    </div>
    <div class="panel pad">
      <div class="panel-h"><h3>Hardest remaining</h3><span class="spacer"></span><span class="sub">Good season-long series goals</span></div>
      ${hard.length ? hard.map(mini).join('') : `<p class="dim small">Nothing left: you have them all.</p>`}
    </div>` : ''}
    <div class="panel pad">
      <div class="panel-h"><h3>DLC &amp; expansions</h3><span class="spacer"></span><label class="check small"><input type="checkbox" id="dlcExtra" ${showX ? 'checked' : ''}> Show cosmetic &amp; music</label></div>
      ${dlcs.length ? `<p class="small dim" style="margin:0 0 6px">Tick what you own. It's only a note for planning runs.</p><div class="dlc-list">${dlcs.map((d) => { const key = d.id || d.n; return `<label class="dlc check"><input type="checkbox" data-dlc="${esc(String(key))}" ${owned.has(String(key)) ? 'checked' : ''}><span>${esc(d.n)}${d.soon ? ' <span class="chip" style="height:18px">Upcoming</span>' : ''}</span><span class="d">${/^\d{4}-/.test(d.d) ? fmtDate(d.d) : esc(d.d || '')}</span></label>`; }).join('')}</div>`
        : `<p class="small dim" style="margin:0">${g.family === 'totalwar' && ['empire', 'napoleon', 'med2'].includes(g.id) ? 'The Definitive Edition includes all of this game\'s DLC.' : g.family !== 'paradox' ? 'This game has no DLC on Steam, or its expansions are already included.' : 'No DLC list available for this game.'}</p>`}
      ${g.dlc && g.dlc.length ? `<p class="tiny dim" style="margin:10px 0 0">From the Steam store, ${fmtDate(DATA.generated)}.</p>` : ''}
    </div>
  </div>`;
}

/* ------------------------------------------------------------ notes tab */
function gameNotesTab(g) {
  const custom = S().custom[g.id] || [];
  return `<div class="run-layout">
    <div class="panel pad">
      <div class="panel-h"><h3>Game notebook</h3><span class="spacer"></span><span class="sub">Saved automatically</span></div>
      <textarea class="textarea" id="gameNotes" style="min-height:340px" placeholder="Build orders, nation ideas, video concepts, things to try next time…">${esc(S().notes[g.id] || '')}</textarea>
    </div>
    <div class="panel pad">
      <div class="panel-h"><h3>Custom goals</h3><span class="spacer"></span><button class="btn sm" data-action="add-custom" data-game="${g.id}">${icon('plus', 'sm')} Add</button></div>
      <p class="small dim" style="margin:0 0 10px">Personal challenges such as "One Tag", "No Allies" or a viewer dare. They show up in the ${g.official ? 'achievements' : 'challenges'} tab with their own counter.${g.hasMis ? ' To add a mission or a whole scenario list, use the ⋯ menu in the Missions tab.' : ''}</p>
      ${custom.length ? custom.map((c) => { const u = isUnlocked(g.id, c.id); return `<div class="target ${u ? 'u' : ''}" data-g="${g.id}" data-a="${esc(c.id)}"><div class="ph" style="display:grid;place-items:center;background:linear-gradient(140deg,hsl(${g.hue} 50% 35%),hsl(${g.hue} 50% 18%))">${icon('pen')}</div><div style="min-width:0;flex:1;cursor:pointer" data-action="open-ach" data-g="${g.id}" data-a="${esc(c.id)}"><div class="t">${esc(c.name)}</div><div class="d clamp2">${esc(c.desc)}</div></div><button class="tog ${u ? 'on' : ''}" data-action="toggle-ach">${icon('check')}</button></div>`; }).join('')
        : `<div class="empty" style="padding:18px">${icon('pen')}<p>No custom goals yet.</p></div>`}
    </div>
  </div>`;
}

/* ------------------------------------------------------------- wiring */
function mountGame(g, tab) {
  tab = tab || gameDefaultTab(g);
  if (tab === 'missions' && $('#misList')) {
    renderMisList(g);
    const q = $('#misQ');
    q.addEventListener('input', debounce(() => { mUI(g.id).q = q.value; renderMisList(g); }, 120));
    $('#misStatus').addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (!b) return; mUI(g.id).status = b.dataset.st; $$('#misStatus button').forEach((x) => x.classList.toggle('on', x === b)); renderMisList(g); });
    $$('[data-mf]').forEach((s) => s.addEventListener('change', () => { mUI(g.id)[s.dataset.mf] = s.value; renderMisList(g); }));
    const own = $('#misOwned'); if (own) own.addEventListener('change', () => { mUI(g.id).owned = own.checked; renderMisList(g); });
    const tb = $('#achToolbar');
    new IntersectionObserver(([e]) => tb.classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < e.rootBounds.top + 40), { root: $('#view'), rootMargin: '-12px 0px 0px 0px' }).observe($('#achSentinel'));
  }
  if (tab === 'achievements' && $('#achList')) {
    renderAchList(g);
    const q = $('#achQ');
    q.addEventListener('input', debounce(() => { gUI(g.id).q = q.value; renderAchList(g); }, 120));
    $('#achStatus').addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (!b) return; gUI(g.id).status = b.dataset.st; $$('#achStatus button').forEach((x) => x.classList.toggle('on', x === b)); renderAchList(g); });
    $$('[data-gf]').forEach((s) => s.addEventListener('change', () => { gUI(g.id)[s.dataset.gf] = s.value; renderAchList(g); }));
    const tb = $('#achToolbar');
    new IntersectionObserver(([e]) => tb.classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < e.rootBounds.top + 40), { root: $('#view'), rootMargin: '-12px 0px 0px 0px' }).observe($('#achSentinel'));
  }
  if (tab === 'notes') {
    const t = $('#gameNotes');
    t.addEventListener('input', () => { S().notes[g.id] = t.value; Store.touch(); });
  }
  if (tab === 'codex') {
    $('#dlcExtra').addEventListener('change', (e) => { S().settings.showExtraDlc = e.target.checked; Store.touch(); App.render(); });
    $$('[data-dlc]').forEach((c) => c.addEventListener('change', () => {
      const set = new Set(S().dlcOwned[g.id] || []); c.checked ? set.add(c.dataset.dlc) : set.delete(c.dataset.dlc);
      S().dlcOwned[g.id] = [...set]; Store.touch();
    }));
  }
}
function liveGame(g, tab) {
  tab = tab || gameDefaultTab(g);
  const el = $('#gameLive'); if (el) el.innerHTML = gameLiveStats(g);
  if (tab === 'missions' && $('#misList')) {
    const c = misCounts(g);
    $$('#misStatus button').forEach((b) => { b.querySelector('.n').textContent = c[b.dataset.st]; });
    rerenderMisList(g); // group counters and membership may have changed
  }
  if (tab === 'achievements') {
    const f = gUI(g.id);
    const all = gameList(g); const m = S().ach[g.id] || {};
    const nU = all.filter((a) => m[a.id] && m[a.id].u).length, nP = all.filter((a) => m[a.id] && m[a.id].p).length;
    const counts = { all: all.length, locked: all.length - nU, unlocked: nU, planned: nP };
    $$('#achStatus button').forEach((b) => { b.querySelector('.n').textContent = counts[b.dataset.st]; });
    if (f.status !== 'all' || f.sort === 'recent' || f.sort === 'locked') renderAchList(g); // membership may have changed
  }
}

function rerenderMisList(g) {
  const view = $('#view'); const top = view.scrollTop;
  const focused = document.activeElement && document.activeElement.closest && document.activeElement.closest('.mis');
  const fm = focused && focused.dataset.m;
  renderMisList(g); view.scrollTop = top;
  if (fm) { const el = $$('.mis').find((x) => x.dataset.m === fm); if (el) el.focus({ preventScroll: true }); }
}
async function bulkMark(g, on) {
  const list = filteredAch(g);
  const changing = list.filter((a) => isUnlocked(g.id, a.id) !== on);
  if (!changing.length) { toast(`${icon('info')} Nothing to change`); return; }
  const ok = await confirmBox(on
    ? `Mark <b>${changing.length}</b> shown achievement${changing.length === 1 ? '' : 's'} as unlocked? They'll be recorded without a date so your activity charts stay accurate.`
    : `Mark <b>${changing.length}</b> shown achievement${changing.length === 1 ? '' : 's'} as locked? Their unlock dates will be cleared.`, { ok: on ? 'Mark unlocked' : 'Mark locked', danger: !on });
  if (!ok) return;
  const snapshot = JSON.parse(JSON.stringify(S().ach[g.id] || {}));
  for (const a of changing) setUnlocked(g.id, a.id, on, null);
  App.render();
  toast(`${icon('check')} Updated ${plural(changing.length, 'achievement')}`, { action: () => { S().ach[g.id] = snapshot; Store.touch(); App.render(); } });
}
