/* Playthroughs: content board, run detail (targets, episodes, journal), editors. */
'use strict';

const runsUI = { game: 'all', q: '' };

function runCard(r) {
  const g = GAME[r.game]; if (!g) return '';
  const p = runProgress(r);
  const pub = r.episodes.filter((e) => e.status === 'published').length;
  return `<div class="run-card" draggable="true" data-run="${r.id}" data-action="open-run">
    <div class="strip" style="background-image:url('${g.heroImg}')"><span class="chip">${esc(g.short)}</span></div>
    <div class="body">
      <div class="t ellipsis">${esc(r.title || 'Untitled run')}</div>
      <div class="s ellipsis">${esc(r.nation || '—')}${r.ending ? ` · ${esc(r.ending)}` : ''}${r.series ? ` · ${esc(r.series)}` : ''}</div>
      ${p.total ? `<div class="row small" style="margin-top:10px"><span class="dim">Targets</span><span class="spacer"></span><b class="num">${p.done}/${p.total}</b></div><div style="margin-top:5px">${progressBar(p.pct, 'thin')}</div>` : ''}
      <div class="foot"><span>${icon('video')} ${r.episodes.length}${pub ? ` · ${pub} live` : ''}</span><span>${icon('scroll')} ${r.journal.length}</span><span class="spacer"></span><span>${r.status === 'done' ? `${icon('check', 'sm')} ${r.finished ? fmtDate(r.finished) : 'Finished'}` : ago(runLastActivity(r))}</span></div>
    </div></div>`;
}

function viewRuns() {
  const view = S().settings.runView;
  const runs = S().runs.filter((r) => GAME[r.game] && (runsUI.game === 'all' || r.game === runsUI.game) && (!runsUI.q || matches(`${r.title} ${r.nation} ${r.series} ${r.tags.join(' ')} ${GAME[r.game].title}`, runsUI.q)));
  const gameOpts = GAMES.filter((g) => S().runs.some((r) => r.game === g.id));
  let body;
  if (!S().runs.length) {
    body = `<div class="panel empty" style="padding:60px 20px">${icon('film')}<h4>Plan your first series</h4><p>A playthrough holds your nation or faction, the achievements you're going for, every episode from recording to publishing, and a journal of what happened in-game.</p><button class="btn primary" data-action="new-run">${icon('plus', 'sm')} New playthrough</button></div>`;
  } else if (view === 'list') {
    body = `<table class="run-table"><thead><tr><th>Playthrough</th><th>Game</th><th>Status</th><th>Targets</th><th>Episodes</th><th>Last activity</th></tr></thead><tbody>
      ${runs.map((r) => { const g = GAME[r.game]; const p = runProgress(r); return `<tr class="click" data-action="open-run" data-run="${r.id}">
        <td><div class="row"><div class="run-ic" style="background-image:url('${g.cover}');width:34px;height:34px"></div><div style="min-width:0"><b>${esc(r.title || 'Untitled')}</b><div class="small dim">${esc(r.nation)}</div></div></div></td>
        <td>${esc(g.short)}</td><td>${statusPill(RUN_S[r.status])}</td>
        <td style="min-width:120px">${p.total ? `<div class="small num">${p.done}/${p.total}</div>${progressBar(p.pct, 'thin')}` : '<span class="dim">—</span>'}</td>
        <td class="num">${r.episodes.length}</td><td class="dim">${ago(runLastActivity(r))}</td></tr>`; }).join('')}
    </tbody></table>${!runs.length ? `<div class="empty">${icon('search')}<h4>No matches</h4></div>` : ''}`;
  } else {
    body = `<div class="board scroll-x">${RUN_STATUS.map((s) => { const lane = runs.filter((r) => r.status === s.k); return `<div class="lane" data-lane="${s.k}">
      <div class="lane-h"><span class="dot" style="background:${s.c};box-shadow:0 0 10px ${s.c}"></span>${s.l}<span class="n">${lane.length}</span><span class="spacer"></span>${s.k === 'idea' || s.k === 'planned' ? `<button class="icon-btn sm" style="width:26px;height:26px" data-action="new-run" data-status="${s.k}" title="Add">${icon('plus', 'sm')}</button>` : ''}</div>
      ${lane.map(runCard).join('')}</div>`; }).join('')}</div>`;
  }
  return `<div class="page-enter">
    <div class="page-head">
      <div><h1>Playthroughs</h1><p>Your content pipeline: from idea, to recording, to the finished series.</p></div>
      <div class="tools">
        <div class="search-in" style="width:220px">${icon('search', 'sm')}<input class="input pill" id="runsQ" placeholder="Filter runs…" value="${esc(runsUI.q)}"></div>
        <select class="select pill" id="runsGame"><option value="all">All games</option>${gameOpts.map((g) => `<option value="${g.id}" ${runsUI.game === g.id ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}</select>
        <div class="seg"><button data-runview="board" class="${view === 'board' ? 'on' : ''}" title="Board">${icon('board', 'sm')}</button><button data-runview="list" class="${view === 'list' ? 'on' : ''}" title="List">${icon('list', 'sm')}</button></div>
        <button class="btn primary" data-action="new-run">${icon('plus', 'sm')} New playthrough</button>
      </div>
    </div>
    ${S().runs.length ? picksStrip() : ''}
    ${body}
  </div>`;
}
function mountRuns() {
  const q = $('#runsQ');
  if (q) q.addEventListener('input', debounce(() => { runsUI.q = q.value; const pos = q.selectionStart; App.render(); const n = $('#runsQ'); n.focus(); n.setSelectionRange(pos, pos); }, 200));
  const sel = $('#runsGame'); if (sel) sel.addEventListener('change', () => { runsUI.game = sel.value; App.render(); });
  $$('[data-runview]').forEach((b) => b.addEventListener('click', () => { S().settings.runView = b.dataset.runview; Store.touch(); App.render(); }));
  // drag & drop between lanes
  let dragId = null;
  $$('.run-card[draggable]').forEach((c) => {
    c.addEventListener('dragstart', (e) => { dragId = c.dataset.run; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
    c.addEventListener('dragend', () => { c.classList.remove('dragging'); $$('.lane').forEach((l) => l.classList.remove('over')); });
  });
  $$('.lane').forEach((l) => {
    l.addEventListener('dragover', (e) => { if (!dragId) return; e.preventDefault(); l.classList.add('over'); });
    l.addEventListener('dragleave', (e) => { if (!l.contains(e.relatedTarget)) l.classList.remove('over'); });
    l.addEventListener('drop', (e) => { e.preventDefault(); const r = runById(dragId); dragId = null; if (!r) return; setRunStatus(r, l.dataset.lane); App.render(); });
  });
}
function setRunStatus(r, status) {
  if (r.status === status) return;
  r.status = status;
  if (status === 'active' && !r.started) r.started = today();
  if ((status === 'done' || status === 'dropped') && !r.finished) r.finished = today();
  if (status !== 'done' && status !== 'dropped') r.finished = null;
  syncRunToMission(r);
  Store.touch();
  toast(`${icon('flag')} <span><b>${esc(r.title || 'Run')}</b> moved to ${esc(RUN_S[status].l)}</span>`);
}

/* ------------------------------------------------------------ run detail */
function viewRun(id, tab = 'overview') {
  const r = runById(id);
  if (!r || !GAME[r.game]) return `<div class="empty">${icon('info')}<h4>Playthrough not found</h4><a class="btn sm" href="#/runs">Back to playthroughs</a></div>`;
  const g = GAME[r.game]; const p = runProgress(r);
  const pub = r.episodes.filter((e) => e.status === 'published').length;
  const tabs = [['overview', 'Overview', null], ['episodes', 'Episodes', r.episodes.length], ['journal', 'Journal', r.journal.length]];
  let body = tab === 'episodes' ? runEpisodesTab(r) : tab === 'journal' ? runJournalTab(r) : runOverviewTab(r, g);
  return `<div class="page-enter">
    <a class="back" href="#/runs">${icon('back', 'sm')} Playthroughs</a>
    <div class="hero run-hero">
      <div class="hero-bg" style="background-image:url('${g.heroImg}')"></div>
      <div class="hero-in">
        <img class="hero-cover" src="${g.cover}" alt="" style="width:96px">
        <div style="min-width:0;flex:1 1 300px">
          <div class="row wrap" style="gap:6px;margin-bottom:10px">${statusPill(RUN_S[r.status])}<a class="chip" href="#/game/${g.id}">${esc(g.title)}</a>${r.ironman ? '<span class="chip">Ironman</span>' : ''}${r.difficulty ? `<span class="chip">${esc(r.difficulty)}</span>` : ''}${r.tags.map((t) => `<span class="chip">#${esc(t)}</span>`).join('')}</div>
          <h1>${esc(r.title || 'Untitled run')}</h1>
          <div class="meta"><span>${icon('flag', 'sm')} ${esc(r.nation || 'No nation set')}</span>${r.ending ? `<span>${icon('target', 'sm')} ${esc(r.ending)}</span>` : ''}${r.series ? `<span>${icon('video', 'sm')} ${esc(r.series)}${r.platform ? ' · ' + esc(r.platform) : ''}</span>` : ''}${r.ingameNow || r.ingameStart ? `<span>${icon('clock', 'sm')} ${esc(r.ingameStart || '?')} → ${esc(r.ingameNow || 'now')}</span>` : ''}</div>
          <div class="row" style="margin-top:14px;gap:8px">
            <select class="select pill" id="runStatus">${RUN_STATUS.map((s) => `<option value="${s.k}" ${r.status === s.k ? 'selected' : ''}>${s.l}</option>`).join('')}</select>
            <button class="btn sm" data-action="edit-run" data-run="${r.id}">${icon('edit', 'sm')} Edit</button>
            <button class="icon-btn sm" data-action="run-menu" data-run="${r.id}" title="More">${icon('more')}</button>
          </div>
        </div>
        <div class="hero-stats">${ring(p.pct, 84, 7, p.total ? p.pct + '%' : '—', 'targets')}
          <div class="hs-list"><span class="k">Targets</span><span class="v">${p.done} / ${p.total}</span><span class="k">Episodes</span><span class="v">${r.episodes.length}</span><span class="k">Published</span><span class="v">${pub}</span><span class="k">Started</span><span class="v">${r.started ? fmtDate(r.started) : '—'}</span></div></div>
      </div>
    </div>
    <nav class="tabs">${tabs.map(([k, l, n]) => `<a href="#/run/${r.id}/${k}" class="${tab === k ? 'on' : ''}">${l}${n != null ? ` <span class="n">${n}</span>` : ''}</a>`).join('')}</nav>
    ${body}
  </div>`;
}
function targetRow(g, a, r) {
  const s = aState(g.id, a.id) || {}; const rr = rarityOf(a.pct);
  return `<div class="target ${s.u ? 'u' : ''}" data-g="${g.id}" data-a="${esc(a.id)}" data-run="${r.id}">
    ${achThumb(g, a)}
    <div style="min-width:0;flex:1;cursor:pointer" data-action="open-ach" data-g="${g.id}" data-a="${esc(a.id)}"><div class="t">${esc(a.name)}</div><div class="d clamp2">${esc(a.desc)}</div></div>
    ${rr ? `<span class="chip r-${rr.k}">${a.pct}%</span>` : ''}
    <button class="icon-btn sm" data-action="untarget" title="Remove from this run" style="width:28px;height:28px">${icon('x', 'sm')}</button>
    <button class="tog ${s.u ? 'on' : ''}" data-action="toggle-ach" title="${s.u ? 'Mark as locked' : 'Mark as unlocked'}">${icon('check')}</button>
  </div>`;
}
function misTargetRow(g, m, r) {
  const s = mState(g.id, m.id) || {}; const done = isMDone(g.id, m.id);
  return `<div class="target ${done ? 'u' : ''}" data-g="${g.id}" data-m="${esc(m.id)}" data-run="${r.id}">
    ${misThumb(g, m)}
    <div style="min-width:0;flex:1;cursor:pointer" data-action="open-mis" data-g="${g.id}" data-m="${esc(m.id)}"><div class="t">${esc(misLabel(m))}</div><div class="d clamp2">${esc((g.mGroup[m.group] || {}).n || 'Custom mission')}${m.desc ? ' · ' + esc(m.desc) : ''}</div></div>
    ${m.c ? `<span class="chip num">${clamp(s.c || 0, 0, 99999)} / ${m.c}</span>` : '<span class="chip acc">Mission</span>'}
    <button class="icon-btn sm" data-action="untarget" title="Remove from this run" style="width:28px;height:28px">${icon('x', 'sm')}</button>
    ${m.c ? `<button class="tog" data-action="mis-inc" title="Finished one more">${icon('plus')}</button>` : `<button class="tog ${done ? 'on' : ''}" data-action="toggle-mis" title="${done ? 'Mark as not done' : 'Mark as done'}">${icon('check')}</button>`}
  </div>`;
}
function runOverviewTab(r, g) {
  const misTargets = r.targets.filter(isMisTarget).map((t) => findMis(g, t.slice(2))).filter(Boolean);
  const targets = r.targets.filter((t) => !isMisTarget(t)).map((t) => findAch(g, t)).filter(Boolean);
  const suggest = comboFor(g, r.nation).filter((a) => !r.targets.includes(a.id)).slice(0, 6);
  return `<div class="run-layout">
    <div class="col" style="gap:16px">
      <div class="panel pad">
        <div class="panel-h"><h3>${g.hasMis ? 'Targets' : 'Target achievements'}</h3><span class="spacer"></span><button class="btn sm" data-action="pick-targets" data-run="${r.id}">${icon('plus', 'sm')} Add targets</button></div>
        ${misTargets.length ? `<div class="small dim" style="margin:0 0 6px">${icon('target', 'sm')} Missions</div>${misTargets.map((m) => misTargetRow(g, m, r)).join('')}${targets.length ? `<div class="small dim" style="margin:12px 0 6px">${icon('trophy', 'sm')} ${g.official ? 'Achievements' : 'Challenges'}</div>` : ''}` : ''}
        ${targets.map((a) => targetRow(g, a, r)).join('')}
        ${!targets.length && !misTargets.length ? `<div class="empty" style="padding:22px">${icon('target')}<h4>No targets yet</h4><p>Pick the ${g.hasMis ? 'missions and achievements' : 'achievements'} this run is going for. Ticking one here also ticks it in your library.</p></div>` : ''}
      </div>
      ${suggest.length ? `<div class="panel pad">
        <div class="panel-h"><h3>${icon('sparkle', 'sm')} Could also earn</h3><span class="spacer"></span><span class="sub">These mention "${esc(r.nation)}"</span></div>
        ${suggest.map((a) => `<div class="pick" style="border-radius:12px">${achThumb(g, a)}<div style="min-width:0;flex:1"><div><b>${esc(a.name)}</b></div><div class="d clamp2">${esc(a.desc)}</div></div><button class="btn sm" data-action="add-target" data-run="${r.id}" data-a="${esc(a.id)}">${icon('plus', 'sm')} Target</button></div>`).join('')}
      </div>` : ''}
    </div>
    <div class="col" style="gap:16px">
      <div class="panel pad">
        <div class="panel-h"><h3>Details</h3><span class="spacer"></span><button class="btn ghost sm" data-action="edit-run" data-run="${r.id}">${icon('edit', 'sm')} Edit</button></div>
        <div class="kv">
          <span class="k">Game</span><span><a href="#/game/${g.id}">${esc(g.title)}</a></span>
          <span class="k">Side / nation</span><span>${esc(r.nation || '—')}</span>
          <span class="k">Ending or goal</span><span>${esc(r.ending || '—')}</span>
          <span class="k">In-game start</span><span>${esc(r.ingameStart || '—')}</span>
          <span class="k">In-game now</span><span>${esc(r.ingameNow || '—')}</span>
          <span class="k">Difficulty</span><span>${esc(r.difficulty || '—')}</span>
          <span class="k">Ironman</span><span>${r.ironman ? 'Yes' : 'No'}</span>
          <span class="k">Rules / mods</span><span>${esc(r.rules || '—')}</span>
          <span class="k">Series</span><span>${esc(r.series || '—')}${r.platform ? ` <span class="dim">(${esc(r.platform)})</span>` : ''}</span>
          <span class="k">Created</span><span>${fmtDate(r.created)}</span>
          ${r.finished ? `<span class="k">Finished</span><span>${fmtDate(r.finished)}</span>` : ''}
        </div>
      </div>
      <div class="panel pad">
        <div class="panel-h"><h3>Notes</h3><span class="spacer"></span><span class="sub">Saved automatically</span></div>
        <textarea class="textarea" id="runNotes" style="min-height:180px" placeholder="Strategy, the series hook, thumbnail ideas…">${esc(r.notes)}</textarea>
      </div>
    </div>
  </div>`;
}
function runEpisodesTab(r) {
  const eps = r.episodes.slice().sort((a, b) => (b.no || 0) - (a.no || 0));
  return `<div class="row" style="margin-bottom:14px"><div class="row wrap small" style="gap:6px">${EP_STATUS.map((s) => { const n = r.episodes.filter((e) => e.status === s.k).length; return n ? `<span class="status" style="--c:${s.c}">${s.l} · ${n}</span>` : ''; }).join('')}</div><span class="spacer"></span><button class="btn primary sm" data-action="new-ep" data-run="${r.id}">${icon('plus', 'sm')} Add episode</button></div>
    ${eps.length ? eps.map((e) => `<div class="ep" data-action="edit-ep" data-run="${r.id}" data-ep="${e.id}">
      <div class="no">${e.no || '?'}</div>
      <div style="min-width:0"><div class="t ellipsis">${esc(e.title || `Episode ${e.no}`)}</div>
        <div class="m">${e.ingame ? `<span>${icon('clock', 'sm')} ${esc(e.ingame)}</span>` : ''}${e.recorded ? `<span>Recorded ${fmtDate(e.recorded)}</span>` : ''}${e.published ? `<span>Published ${fmtDate(e.published)}</span>` : ''}${e.duration ? `<span>${esc(e.duration)}</span>` : ''}</div></div>
      ${statusPill(EP_S[e.status])}
      ${e.url ? `<button class="icon-btn sm" data-action="open-url" data-url="${esc(e.url)}" title="${esc(e.url)}">${icon('ext', 'sm')}</button>` : '<span></span>'}
    </div>`).join('') : `<div class="panel empty">${icon('video')}<h4>No episodes logged</h4><p>Add each part as you plan, record, edit and publish it, and the dashboard will chart your output.</p></div>`}`;
}
function runJournalTab(r) {
  const entries = r.journal.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '') || (b.ts || 0) - (a.ts || 0));
  return `<div class="composer">
      <div class="row wrap" style="gap:10px;margin-bottom:10px">
        <input class="input" type="date" id="jDate" value="${today()}" style="width:160px">
        <input class="input" id="jIngame" placeholder="In-game date, e.g. 1502 or Turn 87" style="width:240px" value="${esc(r.ingameNow || '')}">
        <select class="select" id="jKind" style="width:160px">${J_KINDS.map((k) => `<option value="${k.k}">${k.l}</option>`).join('')}</select>
      </div>
      <textarea class="textarea" id="jText" placeholder="What happened this session? (Ctrl+Enter to add)"></textarea>
      <div class="row" style="margin-top:10px"><label class="check small"><input type="checkbox" id="jUpdate" checked> Update the run's in-game date</label><span class="spacer"></span><button class="btn primary sm" data-action="add-journal" data-run="${r.id}">${icon('plus', 'sm')} Add entry</button></div>
    </div>
    ${entries.length ? `<div class="journal">${entries.map((j) => `<div class="j-entry" style="--c:${(J_K[j.kind] || J_K.note).c}"><div class="h"><b style="color:${(J_K[j.kind] || J_K.note).c}">${esc((J_K[j.kind] || J_K.note).l)}</b><span>${fmtDate(j.d)}</span>${j.ingame ? `<span>· ${icon('clock', 'sm')} ${esc(j.ingame)}</span>` : ''}<button class="icon-btn sm del" style="width:26px;height:26px" data-action="del-journal" data-run="${r.id}" data-j="${j.id}" title="Delete">${icon('trash', 'sm')}</button></div><div class="x">${esc(j.text)}</div></div>`).join('')}</div>`
      : `<div class="empty">${icon('scroll')}<h4>The journal is empty</h4><p>Log wars, alliances, disasters and funny moments. It's great raw material for scripts, titles and recaps.</p></div>`}`;
}
function mountRun(r, tab) {
  const st = $('#runStatus'); if (st) st.addEventListener('change', () => { setRunStatus(r, st.value); App.render(); });
  const notes = $('#runNotes'); if (notes) notes.addEventListener('input', () => { r.notes = notes.value; Store.touch(); });
  const jt = $('#jText'); if (jt) jt.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ACTIONS['add-journal']($('[data-action="add-journal"]')); } });
}

/* ----------------------------------------------------------- run editor */
function runModal(existing = null, preset = {}) {
  const r = existing || { game: preset.game || (location.hash.match(/#\/game\/([^/]+)/) || [])[1] || 'eu4', status: preset.status || 'planned', ironman: preset.ironman !== false, targets: preset.targets || [], tags: preset.tags || [], title: preset.title || '', nation: preset.nation || '',
    ingameStart: preset.ingameStart || '', rules: preset.rules || '', difficulty: preset.difficulty || '', series: preset.series || '' };
  let targets = new Set(r.targets);
  const rotFirst = rotationOn();
  const opt = (g) => `<option value="${g.id}" ${r.game === g.id ? 'selected' : ''}>${esc(g.title)}</option>`;
  const famOpts = (f) => GAMES.filter((g) => g.family === f && !(rotFirst && inRotation(g.id))).map((g) => `<option value="${g.id}" ${r.game === g.id ? 'selected' : ''}>${esc(g.title)}</option>`).join('');
  const m = openModal({
    title: existing ? 'Edit playthrough' : 'New playthrough', wide: true,
    body: `<div class="form-grid">
      <label class="field">Game <select class="select" name="game">${rotFirst ? `<optgroup label="In your rotation">${GAMES.filter((g) => inRotation(g.id)).map(opt).join('')}</optgroup>` : ''}<optgroup label="Paradox Interactive">${famOpts('paradox')}</optgroup><optgroup label="Total War">${famOpts('totalwar')}</optgroup><optgroup label="Wargames">${famOpts('wargame')}</optgroup><optgroup label="Strategy">${famOpts('strategy')}</optgroup><optgroup label="Sandbox">${famOpts('sandbox')}</optgroup></select></label>
      <label class="field">Status <select class="select" name="status">${RUN_STATUS.map((s) => `<option value="${s.k}" ${r.status === s.k ? 'selected' : ''}>${s.l}</option>`).join('')}</select></label>
      <label class="field">Title <input class="input" name="title" maxlength="120" value="${esc(r.title)}" placeholder="e.g. Byzantium Restored"></label>
      <label class="field">Side, nation or faction <input class="input" name="nation" maxlength="80" value="${esc(r.nation)}" placeholder="e.g. Axis, Byzantium, Oda"></label>
      <label class="field">Ending or goal <input class="input" name="ending" list="runEndings" maxlength="120" value="${esc(r.ending || '')}" placeholder="Pick a suggestion or type your own"><datalist id="runEndings"></datalist></label>
      <label class="field">Series / playlist <input class="input" name="series" maxlength="120" value="${esc(r.series || '')}" placeholder="Optional"></label>
      <label class="field">Platform <select class="select" name="platform">${['', 'YouTube', 'Twitch', 'YouTube + Twitch', 'TikTok', 'Kick', 'Podcast', 'Blog / AAR', 'Other'].map((p) => `<option value="${esc(p)}" ${(r.platform || '') === p ? 'selected' : ''}>${p || 'None / personal'}</option>`).join('')}</select></label>
      <label class="field">In-game start <input class="input" name="ingameStart" maxlength="40" value="${esc(r.ingameStart || '')}" placeholder="e.g. 11 Nov 1444"></label>
      <label class="field">Difficulty <input class="input" name="difficulty" maxlength="40" value="${esc(r.difficulty || '')}" placeholder="e.g. Very Hard, Legendary"></label>
      <label class="field">Rules / mods <input class="input" name="rules" maxlength="400" value="${esc(r.rules || '')}" placeholder="e.g. Historical lucky nations, no mods"></label>
      <label class="field"><span class="lbl-row">Tags <span class="hint">comma separated</span></span><input class="input" name="tags" maxlength="160" value="${esc((r.tags || []).join(', '))}" placeholder="e.g. one-tag, wc"></label>
      <label class="check full"><span class="switch"><input type="checkbox" name="ironman" ${r.ironman ? 'checked' : ''}></span> Ironman / achievement-eligible run</label>
      <div class="full">
        <div class="row" style="margin-bottom:8px"><b style="font-size:13px" id="tLabel">Targets</b><span class="chip acc" id="tCount">${targets.size} selected</span><span class="spacer"></span><div class="search-in" style="width:260px">${icon('search', 'sm')}<input class="input pill" id="tQ" placeholder="Search this game…"></div></div>
        <div id="tSuggest"></div>
        <div class="pick-list" id="tList"></div>
      </div>
    </div>`,
    foot: `<button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="runSave">${icon('check', 'sm')} ${existing ? 'Save changes' : 'Create playthrough'}</button>`,
  });
  const gameSel = m.querySelector('[name=game]'), nation = m.querySelector('[name=nation]'), tQ = m.querySelector('#tQ');
  const draw = () => {
    const g = GAME[gameSel.value];
    m.querySelector('#runEndings').innerHTML = endingOptions(g).map((x) => `<option value="${esc(x)}"></option>`).join('');
    // missions first for wargames, as 'm:<id>' so they never collide with achievement ids
    const mis = missionList(g).map((x) => ({ id: 'm:' + x.id, name: misLabel(x), desc: [(g.mGroup[x.group] || {}).n || 'Custom mission', x.desc].filter(Boolean).join(' · '), mis: x, done: isMDone(g.id, x.id) }));
    const ach = gameList(g).map((a) => ({ id: a.id, name: a.name, desc: a.desc, a, pct: a.pct, done: isUnlocked(g.id, a.id) }));
    const list = (gameDefaultTab(g) === 'missions' ? mis.concat(ach) : ach.concat(mis)).filter((x) => matches(`${x.name} ${x.desc}`, tQ.value));
    const sel = list.filter((a) => targets.has(a.id)), rest = list.filter((a) => !targets.has(a.id));
    m.querySelector('#tLabel').textContent = g.hasMis ? 'Target missions & achievements' : 'Target achievements';
    m.querySelector('#tList').innerHTML = sel.concat(rest).slice(0, 400).map((x) => `<label class="pick"><input type="checkbox" class="tchk" data-a="${esc(x.id)}" ${targets.has(x.id) ? 'checked' : ''} style="display:none">${x.mis ? misThumb(g, x.mis) : achThumb(g, x.a)}<div style="min-width:0;flex:1"><div><b>${esc(x.name)}</b> ${x.mis ? '<span class="chip acc" style="height:18px">Mission</span>' : ''} ${x.done ? `<span class="chip good" style="height:18px">${icon('check', 'sm')}</span>` : ''}</div><div class="d ellipsis">${esc(x.desc)}</div></div><span class="p">${x.pct != null ? x.pct + '%' : ''}</span><span class="tog ${targets.has(x.id) ? 'on' : ''}" style="width:28px;height:28px">${icon(targets.has(x.id) ? 'check' : 'plus', 'sm')}</span></label>`).join('') || '<div class="empty small">No matches</div>';
    m.querySelector('#tCount').textContent = `${targets.size} selected`;
    const combo = comboFor(g, nation.value).filter((a) => !targets.has(a.id));
    m.querySelector('#tSuggest').innerHTML = combo.length ? `<div class="suggest row" style="margin:0 0 10px">${icon('sparkle', 'sm')}<span><b>${combo.length}</b> ${combo.length === 1 ? 'achievement mentions' : 'achievements mention'} "${esc(nation.value.trim())}"</span><span class="spacer"></span><button class="btn sm" id="tAddCombo">Add all</button><button class="btn sm ghost" id="tShowCombo">Show</button></div>` : '';
    const add = m.querySelector('#tAddCombo'); if (add) add.onclick = () => { combo.forEach((a) => targets.add(a.id)); draw(); };
    const show = m.querySelector('#tShowCombo'); if (show) show.onclick = () => { tQ.value = nation.value.trim(); draw(); };
  };
  m.querySelector('#tList').addEventListener('change', (e) => { const c = e.target.closest('.tchk'); if (!c) return; c.checked ? targets.add(c.dataset.a) : targets.delete(c.dataset.a); draw(); });
  gameSel.addEventListener('change', () => { targets = new Set(); draw(); });
  nation.addEventListener('input', debounce(draw, 200));
  tQ.addEventListener('input', debounce(draw, 120));
  draw();
  m.querySelector('#runSave').onclick = () => {
    const f = formData(m);
    if (!f.title && !f.nation) { m.querySelector('[name=title]').focus(); toast(`${icon('info')} Give the run a title or a nation`); return; }
    const fields = { game: f.game, status: f.status, title: f.title || f.nation, nation: f.nation, ending: f.ending, series: f.series, platform: f.platform, ingameStart: f.ingameStart, difficulty: f.difficulty, rules: f.rules, ironman: f.ironman,
      tags: f.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean), targets: [...targets] };
    let run;
    if (existing) { Object.assign(existing, fields); run = existing; run.auto = false; if (fields.status === 'active' && !run.started) run.started = today(); if (run.status === 'done' && !run.finished) run.finished = today(); syncRunToMission(run); Store.touch(); }
    else {
      run = newRun(Object.assign(fields, { started: fields.status === 'active' ? today() : null }, preset.notes ? { notes: preset.notes } : {}, preset.weekly ? { weekly: preset.weekly } : {}, preset.pick ? { pick: preset.pick } : {}, preset.mission && fields.game === preset.game ? { mission: preset.mission } : {}));
      if (run.mission && findMis(GAME[run.game], run.mission) && !linkedRun(run.game, run.mission)) patchM(run.game, run.mission, { pt: run.id });
    }
    closeModal();
    if (!existing) location.hash = `#/run/${run.id}`; else App.render();
    toast(`${icon('check')} ${existing ? 'Saved' : 'Playthrough created'}`);
  };
}
function pickTargetsModal(r) { runModal(r); setTimeout(() => { const t = $('#tQ'); if (t) t.focus(); const l = $('#tList'); if (l) l.scrollIntoView({ block: 'nearest' }); }, 120); }

/* -------------------------------------------------------- episode editor */
function episodeModal(r, ep = null) {
  const next = Math.max(0, ...r.episodes.map((e) => +e.no || 0)) + 1;
  const e = ep || { no: next, title: '', status: 'planned', ingame: r.ingameNow || '', recorded: '', published: '', url: '', duration: '', notes: '' };
  const m = openModal({
    title: ep ? `Episode ${esc(e.no)}` : 'New episode',
    body: `<div class="form-grid">
      <label class="field">Episode number <input class="input" name="no" type="number" min="0" value="${esc(e.no)}"></label>
      <label class="field">Status <select class="select" name="status">${EP_STATUS.map((s) => `<option value="${s.k}" ${e.status === s.k ? 'selected' : ''}>${s.l}</option>`).join('')}</select></label>
      <label class="field full">Title <input class="input" name="title" maxlength="160" value="${esc(e.title)}" placeholder="e.g. The Fall of Constantinople"></label>
      <label class="field">In-game period <input class="input" name="ingame" maxlength="60" value="${esc(e.ingame)}" placeholder="e.g. 1444–1460"></label>
      <label class="field">Length <input class="input" name="duration" maxlength="20" value="${esc(e.duration)}" placeholder="e.g. 32:10"></label>
      <label class="field">Recorded on <input class="input" type="date" name="recorded" value="${esc(e.recorded)}"></label>
      <label class="field">Published on <input class="input" type="date" name="published" value="${esc(e.published)}"></label>
      <label class="field full">Link <input class="input" name="url" maxlength="400" value="${esc(e.url)}" placeholder="Video or VOD URL (optional)"></label>
      <label class="field full">Notes <textarea class="textarea" name="notes" placeholder="Talking points, timestamps, thumbnail idea…">${esc(e.notes)}</textarea></label>
    </div>`,
    foot: `${ep ? `<button class="btn danger" id="epDel">${icon('trash', 'sm')} Delete</button><span class="spacer"></span>` : ''}<button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="epSave">${icon('check', 'sm')} Save episode</button>`,
  });
  const status = m.querySelector('[name=status]');
  status.addEventListener('change', () => {
    if (status.value === 'published' && !m.querySelector('[name=published]').value) m.querySelector('[name=published]').value = today();
    if (['recorded', 'edited', 'scheduled', 'published'].includes(status.value) && !m.querySelector('[name=recorded]').value) m.querySelector('[name=recorded]').value = today();
  });
  m.querySelector('#epSave').onclick = () => {
    const f = formData(m); f.no = f.no === '' ? next : +f.no;
    if (ep) Object.assign(ep, f); else r.episodes.push(Object.assign({ id: uid() }, f));
    if (f.ingame) { const last = f.ingame.split(/[–-]/).pop().trim(); if (last) r.ingameNow = last; }
    Store.touch(); closeModal(); App.render();
  };
  const del = m.querySelector('#epDel');
  if (del) del.onclick = async () => { closeModal(); if (await confirmBox(`Delete episode ${esc(e.no)}${e.title ? ` "${esc(e.title)}"` : ''}?`, { ok: 'Delete', danger: true })) { r.episodes = r.episodes.filter((x) => x !== ep); Store.touch(); App.render(); } };
}
