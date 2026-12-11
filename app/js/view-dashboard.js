/* Dashboard: profile, headline stats, activity charts, running playthroughs. */
'use strict';

const dashUI = { unlockRange: '30d', epRange: '12m', epKind: 'published', runFilter: 'active', unlockKind: 'ach', feedKind: 'ach' };

function binSeries(dates, range) {
  const now = parseDay(today());
  const out = [];
  if (range === '12m') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, l: MONTHS[d.getMonth()], tip: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, v: 0 });
    }
    const idx = Object.fromEntries(out.map((o, i) => [o.key, i]));
    for (const d of dates) { const i = idx[d.slice(0, 7)]; if (i != null) out[i].v++; }
  } else {
    const n = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    for (let i = n - 1; i >= 0; i--) { const d = addDays(now, -i); const k = dayKey(d); out.push({ key: k, l: fmtDate(k, false), tip: fmtDate(k), v: 0 }); }
    const idx = Object.fromEntries(out.map((o, i) => [o.key, i]));
    for (const d of dates) { const i = idx[d]; if (i != null) out[i].v++; }
  }
  return out;
}
const RANGE_L = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', '12m': 'Last 12 months' };
function rangeSelect(name, val) {
  return `<select class="select pill" data-dash="${name}">${Object.entries(RANGE_L).map(([k, l]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
}
function rangeSpan(series) { return series.length ? `${series[0].tip} – ${series[series.length - 1].tip}` : ''; }

function viewDashboard() {
  const st = S();
  const tot = totals();
  const mtot = missionTotals();
  const events = unlockEvents();
  const mEvents = missionEvents();
  const dated = events.filter((e) => e.d).map((e) => e.d);
  const mDated = mEvents.filter((e) => e.d).map((e) => e.d);
  const weekAgo = dayKey(addDays(parseDay(today()), -6));
  const monthAgo = dayKey(addDays(parseDay(today()), -29));
  const thisWeek = dated.filter((d) => d >= weekAgo).length;
  const mThisWeek = mDated.filter((d) => d >= weekAgo).length;
  const eps = st.runs.flatMap((r) => r.episodes.map((e) => ({ r, e })));
  const published = eps.filter((x) => x.e.status === 'published');
  const pubMonth = published.filter((x) => (x.e.published || '') >= monthAgo).length;
  const active = st.runs.filter((r) => r.status === 'active');

  const isM = dashUI.unlockKind === 'mis';
  const uSeries = binSeries(isM ? mDated : dated, dashUI.unlockRange);
  const uCount = uSeries.reduce((a, b) => a + b.v, 0);
  const epDates = eps.map((x) => (dashUI.epKind === 'published' ? (x.e.status === 'published' ? x.e.published : null) : x.e.recorded)).filter(Boolean);
  const eSeries = binSeries(epDates, dashUI.epRange);
  const eCount = eSeries.reduce((a, b) => a + b.v, 0);

  const runFilters = { active: ['active', 'paused', 'planned'], all: RUN_STATUS.map((s) => s.k), done: ['done'] };
  const order = ['active', 'paused', 'planned', 'idea', 'done', 'dropped'];
  const runs = st.runs.filter((r) => runFilters[dashUI.runFilter].includes(r.status) && GAME[r.game])
    .sort((a, b) => (order.indexOf(a.status) - order.indexOf(b.status)) || runLastActivity(b).localeCompare(runLastActivity(a)));

  const libGames = GAMES.filter((g) => !isHidden(g.id) && hasAchTab(g)).map((g) => ({ g, s: gameStats(g) }))
    .sort((a, b) => inRotation(b.g.id) - inRotation(a.g.id) || (b.s.unlocked > 0) - (a.s.unlocked > 0) || b.s.pct - a.s.pct || a.g.title.localeCompare(b.g.title));
  const misGames = GAMES.filter((g) => !isHidden(g.id) && g.hasMis).map((g) => ({ g, s: missionStats(g) }))
    .sort((a, b) => inRotation(b.g.id) - inRotation(a.g.id) || (b.s.done > 0) - (a.s.done > 0) || b.s.pct - a.s.pct || a.g.title.localeCompare(b.g.title));
  const rotGames = GAMES.filter((g) => inRotation(g.id));
  const planned = [];
  for (const g of GAMES) { const m = st.ach[g.id] || {}; for (const [aid, s] of Object.entries(m)) if (s.p && !s.u) { const a = findAch(g, aid); if (a) planned.push({ g, a }); } }
  planned.sort((x, y) => (y.a.pct ?? -1) - (x.a.pct ?? -1));
  for (const g of GAMES) { const m = st.mis[g.id] || {}; for (const [mid, s] of Object.entries(m)) if (s.p && !isMDone(g.id, mid)) { const x = findMis(g, mid); if (x) planned.push({ g, m: x }); } }
  const feedM = dashUI.feedKind === 'mis';

  return `<div class="page-enter">
  <div class="dash-top">
    <a class="panel profile" href="#/settings">
      <div class="avatar">${esc(st.profile.avatar || '🎖️')}</div>
      <div style="min-width:0"><div class="name ellipsis">${esc(st.profile.name || 'Commander')}</div><div class="handle ellipsis">${esc(st.profile.handle || '')}</div></div>
      <span class="chev">${icon('down', 'sm')}</span>
    </a>
    <div class="panel stats-strip">
      <div class="stat"><div class="stat-ic">${icon('trophy')}</div><div class="stat-b"><div class="lbl">Achievements</div><div class="val num">${fmtNum(tot.unlocked)}</div><small class="delta ${thisWeek ? 'up' : ''}">${thisWeek ? '+' + thisWeek + ' this week' : 'of ' + fmtNum(tot.total) + ' · ' + tot.pct.toFixed(1) + '%'}</small></div></div>
      <div class="stat"><div class="stat-ic c2">${icon('target')}</div><div class="stat-b"><div class="lbl">Missions</div><div class="val num">${fmtNum(mtot.done)}</div><small class="delta ${mThisWeek ? 'up' : ''}">${mThisWeek ? '+' + mThisWeek + ' this week' : 'of ' + fmtNum(mtot.total) + ' · ' + mtot.pct.toFixed(1) + '%'}</small></div></div>
      <div class="stat"><div class="stat-ic c3">${icon('flag')}</div><div class="stat-b"><div class="lbl">Active runs</div><div class="val num">${active.length}</div><small class="delta">${st.runs.length} total</small></div></div>
      <div class="stat"><div class="stat-ic c4">${icon('video')}</div><div class="stat-b"><div class="lbl">Episodes out</div><div class="val num">${published.length}</div><small class="delta ${pubMonth ? 'up' : ''}">${pubMonth ? '+' + pubMonth + ' in 30 days' : eps.length + ' logged'}</small></div></div>
      <button class="cta" data-action="new-run">${icon('plus')} New playthrough</button>
    </div>
  </div>

  <div class="dash-main">
    <div class="col" style="gap:16px">
      <div class="panel chart-card glow">
        <div class="panel-h"><h3>${isM ? 'Missions' : 'Unlocks'}</h3><div class="seg" style="margin-left:6px"><button data-dash-uk="ach" class="${!isM ? 'on' : ''}">Achievements</button><button data-dash-uk="mis" class="${isM ? 'on' : ''}">Missions</button></div><span class="spacer"></span>${rangeSelect('unlockRange', dashUI.unlockRange)}</div>
        <div class="row" style="align-items:flex-end"><div class="big num">${isM ? plural(uCount, 'mission') : plural(uCount, 'achievement')}</div><span class="spacer"></span><div class="range">${rangeSpan(uSeries)}</div></div>
        ${areaChart(uSeries, isM ? { unit: 'completed', color: '#38bdf8', color2: '#5b6cff', empty: mDated.length ? 'No missions completed in this period' : 'Tick off missions in a wargame to chart them here' }
          : { unit: 'unlocked', empty: dated.length ? 'No unlocks in this period' : 'Tick off achievements to see your progress over time' })}
      </div>
      <div class="panel chart-card">
        <div class="panel-h"><h3>Episodes</h3><div class="seg" style="margin-left:6px"><button data-dash-ep="published" class="${dashUI.epKind === 'published' ? 'on' : ''}">Published</button><button data-dash-ep="recorded" class="${dashUI.epKind === 'recorded' ? 'on' : ''}">Recorded</button></div><span class="spacer"></span>${rangeSelect('epRange', dashUI.epRange)}</div>
        <div class="row" style="align-items:flex-end"><div class="big num">${plural(eCount, 'episode')}</div><span class="spacer"></span><div class="range">${rangeSpan(eSeries)}</div></div>
        ${areaChart(eSeries, { unit: 'episodes', color: '#5b6cff', color2: '#6d5dfc', empty: 'Log episodes inside a playthrough to chart your output' })}
      </div>
    </div>

    <div class="panel runs-card">
      <div class="panel-h"><h3>Running playthroughs</h3><span class="spacer"></span>
        <select class="select pill" data-dash="runFilter"><option value="active" ${dashUI.runFilter === 'active' ? 'selected' : ''}>Active &amp; planned</option><option value="done" ${dashUI.runFilter === 'done' ? 'selected' : ''}>Finished</option><option value="all" ${dashUI.runFilter === 'all' ? 'selected' : ''}>All runs</option></select></div>
      ${runs.length ? runs.slice(0, 4).map(dashRunItem).join('') + (runs.length > 4 ? `<a class="btn ghost sm" style="margin-top:10px;align-self:center" href="#/runs">See all ${runs.length} ${icon('right', 'sm')}</a>` : '')
        : `<div class="empty" style="flex:1">${icon('film')}<h4>No playthroughs yet</h4><p>Track a campaign you're recording: its target achievements, episodes and a journal of what happened.</p><button class="btn primary" data-action="new-run">${icon('plus', 'sm')} Start one</button></div>`}
    </div>
  </div>

  ${rotGames.length ? `<div class="section-t">${icon('check', 'sm')} Your rotation <span style="letter-spacing:0;text-transform:none;font-weight:500">· ${plural(rotGames.length, 'game')} installed · <a href="#/settings" style="color:inherit;text-decoration:underline">edit</a></span></div>
  <div class="rot-strip scroll-x">${rotGames.map(gameCard).join('')}</div>` : ''}
  ${weeklySection()}

  <div class="section-t">${icon('trophy', 'sm')} Achievement progress</div>
  <div class="lib-strip scroll-x">
    ${libGames.map(({ g, s }) => `<a class="mini-game" href="#/game/${g.id}/achievements" title="${esc(g.title)}">${ring(s.pct, 66, 5, s.pct + '%', `${s.unlocked}/${s.total}`)}<span class="t">${esc(g.short)}</span></a>`).join('')}
  </div>
  ${misGames.length ? `<div class="section-t">${icon('target', 'sm')} Mission progress</div>
  <div class="lib-strip scroll-x">
    ${misGames.map(({ g, s }) => `<a class="mini-game mis-ring" href="#/game/${g.id}/missions" title="${esc(g.title)}">${ring(s.pct, 66, 5, s.pct + '%', `${s.itemsDone}/${s.items}`)}<span class="t">${esc(g.short)}</span></a>`).join('')}
  </div>` : ''}

  <div class="dash-main">
    <div class="panel pad">
      <div class="panel-h"><h3>Recently ${feedM ? 'completed' : 'unlocked'}</h3><div class="seg" style="margin-left:6px"><button data-dash-fk="ach" class="${!feedM ? 'on' : ''}">Achievements</button><button data-dash-fk="mis" class="${feedM ? 'on' : ''}">Missions</button></div><span class="spacer"></span><span class="sub">${fmtNum(feedM ? mEvents.length : events.length)} total</span></div>
      ${feedM ? (mEvents.length ? mEvents.slice(0, 7).map(({ g, m, d }) => `<div class="feed-item mini-ach" data-action="open-mis" data-g="${g.id}" data-m="${esc(m.id)}" tabindex="0">${misThumb(g, m)}<div style="min-width:0"><div class="t ellipsis">${esc(misLabel(m))}</div><div class="s ellipsis">${esc(g.title)}</div></div><span class="when">${d ? ago(d) : 'earlier'}</span></div>`).join('')
          : `<div class="empty">${icon('target')}<h4>No missions completed yet</h4><p>Open a wargame in your library and tick off the campaigns and battles you've finished.</p><a class="btn sm" href="#/library">${icon('library', 'sm')} Open library</a></div>`)
      : events.length ? events.slice(0, 7).map(({ g, a, d }) => `<div class="feed-item mini-ach" data-action="open-ach" data-g="${g.id}" data-a="${esc(a.id)}">${achThumb(g, a)}<div style="min-width:0"><div class="t ellipsis">${esc(a.name)}</div><div class="s">${esc(g.title)}</div></div><span class="when">${d ? ago(d) : 'earlier'}</span></div>`).join('')
        : `<div class="empty">${icon('trophy')}<h4>Nothing unlocked yet</h4><p>Open a game in your library and tick off the achievements you already have.</p><a class="btn sm" href="#/library">${icon('library', 'sm')} Open library</a></div>`}
    </div>
    <div class="panel pad">
      <div class="panel-h"><h3>Planned next</h3><span class="spacer"></span><span class="sub">${planned.length} starred</span></div>
      ${planned.length ? planned.slice(0, 7).map(({ g, a, m }) => { if (m) return `<div class="feed-item mini-ach" data-action="open-mis" data-g="${g.id}" data-m="${esc(m.id)}" tabindex="0">${misThumb(g, m)}<div style="min-width:0"><div class="t ellipsis">${esc(misLabel(m))}</div><div class="s ellipsis">${esc(g.short)} · ${esc((g.mGroup[m.group] || {}).n || 'Custom mission')}</div></div><span class="when"><span class="chip acc">Mission</span></span></div>`;
          const r = rarityOf(a.pct); return `<div class="feed-item mini-ach" data-action="open-ach" data-g="${g.id}" data-a="${esc(a.id)}">${achThumb(g, a)}<div style="min-width:0"><div class="t ellipsis">${esc(a.name)}</div><div class="s ellipsis">${esc(g.short)} · ${esc(a.desc)}</div></div><span class="when">${r ? `<span class="chip r-${r.k}">${a.pct}%</span>` : ''}</span></div>`; }).join('')
        : `<div class="empty">${icon('star')}<h4>No plans yet</h4><p>Star achievements or missions on any game page to build a to-do list here.</p></div>`}
    </div>
  </div>
  </div>`;
}

function dashRunItem(r) {
  const g = GAME[r.game]; const p = runProgress(r);
  const pub = r.episodes.filter((e) => e.status === 'published').length;
  return `<a class="run-item" href="#/run/${r.id}">
    <div class="top"><div class="run-ic" style="background-image:url('${g.cover}')"></div>
      <div style="min-width:0"><div class="title ellipsis">${esc(r.title || 'Untitled run')}</div><div class="small dim ellipsis">${esc(r.nation || '—')}</div></div>
      <div class="pct">${p.total ? `<small>Targets</small>${p.pct}%` : statusPill(RUN_S[r.status])}</div></div>
    ${progressBar(p.total ? p.pct : 0, p.total ? '' : 'blue')}
    <div class="run-meta">
      <div><div class="k">Game</div><div class="v ellipsis">${esc(g.short)}</div></div>
      <div><div class="k">Episodes</div><div class="v num">${r.episodes.length}</div></div>
      <div><div class="k">Published</div><div class="v num">${pub}</div></div>
      <div><div class="k">Targets</div><div class="v num">${p.done}/${p.total}</div></div>
      <div><div class="k">Started</div><div class="v">${r.started ? fmtDate(r.started, false) : '—'}</div></div>
    </div></a>`;
}

document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.dash; if (!k) return;
  dashUI[k] = e.target.value; App.render();
});
document.addEventListener('click', (e) => {
  if (!e.target.closest) return;
  const b = e.target.closest('[data-dash-ep]'); if (b) { dashUI.epKind = b.dataset.dashEp; App.render(); }
  const u = e.target.closest('[data-dash-uk]'); if (u) { dashUI.unlockKind = u.dataset.dashUk; App.render(); }
  const f = e.target.closest('[data-dash-fk]'); if (f) { dashUI.feedKind = f.dataset.dashFk; App.render(); }
});
