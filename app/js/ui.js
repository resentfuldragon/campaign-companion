/* Shared UI pieces: achievement rows, detail drawer, modals, palette, toasts, menus. */
'use strict';

/* ------------------------------------------------------------------ toast */
function toast(html, { action, actionLabel = 'Undo', ms = 4200 } = {}) {
  const root = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = html + (action ? `<button class="btn sm">${esc(actionLabel)}</button>` : '');
  root.appendChild(t);
  const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 260); };
  if (action) t.querySelector('.btn').onclick = () => { action(); kill(); };
  setTimeout(kill, ms);
  while (root.children.length > 3) root.firstChild.remove();
}

/* ------------------------------------------------------- achievement row */
function achRow(g, a) {
  const s = aState(g.id, a.id) || {};
  const r = rarityOf(a.pct);
  const w = g.wiki && g.wiki[a.id];
  const grp = a.group !== 'custom' && g.groups && g.groups.length > 1 && a.group !== 0 ? g.groupName[a.group] : null;
  return `<div class="ach ${s.u ? 'u' : ''}" data-g="${g.id}" data-a="${esc(a.id)}" data-action="open-ach" style="--h:${g.hue}">
    <div class="ach-ic">${achThumb(g, a)}</div>
    <div class="ach-body">
      <div class="ach-name"><span class="ellipsis">${esc(a.name)}</span></div>
      <div class="ach-desc clamp2">${esc(a.desc) || '<span class="dim">Hidden achievement</span>'}</div>
      <div class="ach-tags">
        ${r ? `<span class="chip r-${r.k}" title="${a.pct}% of Steam players have this"><span class="dot"></span>${r.l} · ${a.pct}%</span>` : ''}
        ${w && w.di ? `<span class="chip di di-${w.di}" title="Wiki difficulty: ${DI_LABEL[w.di] || w.di}">${w.di}</span>` : ''}
        ${grp ? `<span class="chip">${esc(grp)}</span>` : ''}
        ${a.custom ? `<span class="chip">${icon('pen', 'sm')} Custom goal</span>` : ''}
        ${!g.official && !a.custom ? '<span class="chip">Unofficial</span>' : ''}
        ${s.u ? `<span class="chip good">${icon('check', 'sm')} ${s.d ? fmtDate(s.d) : 'Unlocked'}</span>` : ''}
        ${s.n ? `<span class="chip" title="Has a note">${icon('edit', 'sm')}</span>` : ''}
      </div>
    </div>
    <div class="ach-acts">
      <button class="tog ${s.u ? 'on' : ''}" data-action="toggle-ach" title="${s.u ? 'Mark as locked' : 'Mark as unlocked'}" aria-pressed="${!!s.u}">${icon('check')}</button>
      <button class="tog star ${s.p ? 'on' : ''}" data-action="toggle-plan" title="${s.p ? 'Remove from planned' : 'Plan this one'}" aria-pressed="${!!s.p}">${icon('star')}</button>
    </div>
  </div>`;
}
function refreshAchRows(gid, aid) {
  const g = GAME[gid]; const a = findAch(g, aid); if (!a) return;
  for (const el of $$(`.ach[data-g="${gid}"]`)) if (el.dataset.a === aid) el.outerHTML = achRow(g, a);
}

function toggleAch(gid, aid, runId = null) {
  const g = GAME[gid]; const a = findAch(g, aid); if (!a) return;
  const before = Object.assign({}, aState(gid, aid) || {});
  const on = !before.u;
  setUnlocked(gid, aid, on, today(), runId);
  App.afterChange({ gid, aid });
  if (on) {
    toast(`${achIcon(g, a) ? `<img src="${achIcon(g, a)}" alt="">` : icon('trophy', 'lg')}<div><b>Unlocked</b><div class="small muted">${esc(a.name)}</div></div>`,
      { action: () => { S().ach[gid] = S().ach[gid] || {}; if (Object.keys(before).length) S().ach[gid][aid] = before; else delete S().ach[gid][aid]; Store.touch(); App.afterChange({ gid, aid }); } });
  }
  requestAnimationFrame(() => { for (const el of $$(`.ach[data-g="${gid}"] .tog:not(.star), .target[data-a] .tog`)) if (el.closest('[data-a]').dataset.a === aid) el.classList.add('pop'); });
}
function togglePlan(gid, aid) {
  patchA(gid, aid, { p: isPlanned(gid, aid) ? 0 : 1 });
  App.afterChange({ gid, aid });
}

/* ------------------------------------------------------------------ drawer */
let drawerCtx = null;
const refreshRowSoon = debounce((gid, aid) => refreshAchRows(gid, aid), 600);
function openAch(gid, aid) {
  const g = GAME[gid]; const a = findAch(g, aid); if (!a) return;
  drawerCtx = { gid, aid };
  const s = aState(gid, aid) || {};
  const r = rarityOf(a.pct);
  const w = (g.wiki && g.wiki[a.id]) || null;
  const runs = S().runs.filter((x) => x.game === gid);
  const targetedBy = S().runs.filter((x) => x.game === gid && x.targets.includes(aid));
  const src = achIcon(g, a);
  $('#drawer').innerHTML = `
    <div class="drawer-head">
      <button class="icon-btn sm close" data-action="close-drawer" title="Close (Esc)">${icon('x')}</button>
      <div class="row top" style="gap:16px">
        ${src ? `<img class="big-ic ${s.u ? '' : 'locked'}" src="${src}" alt="">` : `<div class="big-ic ph" style="--h:${g.hue};display:grid;place-items:center;background:linear-gradient(140deg,hsl(${g.hue} 50% 35%),hsl(${g.hue} 50% 18%))">${icon(a.custom ? 'pen' : 'trophy', 'lg')}</div>`}
        <div style="min-width:0;padding-right:30px">
          <div class="small dim" style="margin-bottom:4px">${esc(g.title)}${a.group !== 'custom' && g.groups && g.groups.length > 1 ? ' · ' + esc(g.groupName[a.group] || '') : ''}</div>
          <h2>${esc(a.name)}</h2>
          <div class="row wrap" style="gap:6px;margin-top:10px">
            ${r ? `<span class="chip r-${r.k}"><span class="dot"></span>${r.l}</span>` : ''}
            ${w && w.di ? `<span class="chip di di-${w.di}">${DI_LABEL[w.di] || w.di}</span>` : ''}
            ${a.custom ? '<span class="chip">Custom goal</span>' : !g.official ? '<span class="chip">Unofficial challenge</span>' : '<span class="chip">Steam achievement</span>'}
          </div>
        </div>
      </div>
      <div class="desc">${esc(a.desc) || '<span class="dim">No description: this is a hidden achievement.</span>'}</div>
    </div>
    <div class="drawer-body">
      <div class="panel pad" style="padding:14px 16px">
        <div class="row">
          <label class="check" style="font-weight:650;color:var(--text)"><span class="switch"><input type="checkbox" data-dfield="u" ${s.u ? 'checked' : ''}></span> Unlocked</label>
          <span class="spacer"></span>
          <label class="check"><span class="switch"><input type="checkbox" data-dfield="p" ${s.p ? 'checked' : ''}></span> Planned</label>
        </div>
        <div class="form-grid" style="margin-top:14px">
          <label class="field">Unlock date <input class="input" type="date" data-dfield="d" value="${esc(s.d || '')}" ${s.u ? '' : 'disabled'}></label>
          <label class="field">Earned in playthrough
            <select class="select" data-dfield="pt"><option value="">None</option>${runs.map((x) => `<option value="${x.id}" ${s.pt === x.id ? 'selected' : ''}>${esc(x.title || x.nation || 'Untitled')}</option>`).join('')}</select></label>
          <label class="field full">Your notes <textarea class="textarea" data-dfield="n" placeholder="Strategy, the date you got it, what went wrong…">${esc(s.n || '')}</textarea></label>
        </div>
      </div>
      ${a.pct != null ? `<div class="rarity-meter"><div class="row small"><span class="muted">Global unlock rate on Steam</span><span class="spacer"></span><b class="num">${a.pct}%</b></div>${progressBar(Math.max(a.pct, 1.5), '')}<div class="tiny dim" style="margin-top:6px">Snapshot from ${fmtDate(DATA.generated)}. A lower rate usually means a harder or more niche achievement.</div></div>` : ''}
      ${w ? ['start:Starting conditions', 'req:Requirements', 'notes:Community notes'].map((x) => { const [k, l] = x.split(':'); return w[k] ? `<div class="wiki-block"><h4>${l}</h4><div class="txt">${esc(w[k])}</div></div>` : ''; }).join('') + `<div class="tiny dim" style="margin-top:8px">Wiki details from the Europa Universalis 5 Wiki (CC BY-SA 3.0).</div>` : ''}
      ${targetedBy.length ? `<div class="wiki-block"><h4>Targeted by</h4>${targetedBy.map((x) => `<a class="mini-ach" href="#/run/${x.id}" data-action="close-drawer-nav"><span class="t">${esc(x.title || 'Untitled')}</span><span class="p">${statusPill(RUN_S[x.status])}</span></a>`).join('')}</div>` : ''}
      ${a.custom ? `<div class="sep"></div><div class="row"><button class="btn sm" data-action="edit-custom">${icon('edit', 'sm')} Edit goal</button><button class="btn sm danger" data-action="delete-custom">${icon('trash', 'sm')} Delete goal</button></div>` : ''}
    </div>`;
  $('#drawer').classList.add('on'); $('#drawer').setAttribute('aria-hidden', 'false');
  $('#drawerScrim').classList.add('on');
}
function closeDrawer() {
  $('#drawer').classList.remove('on'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#drawerScrim').classList.remove('on'); drawerCtx = null;
}
document.addEventListener('input', (e) => {
  const f = e.target.dataset && e.target.dataset.dfield; if (!f || !drawerCtx) return;
  if (drawerCtx.kind === 'm') { misDrawerInput(f, e.target); return; }
  const { gid, aid } = drawerCtx;
  if (f === 'n') { patchA(gid, aid, { n: e.target.value }); refreshRowSoon(gid, aid); return; }
});
document.addEventListener('change', (e) => {
  const f = e.target.dataset && e.target.dataset.dfield; if (!f || !drawerCtx) return;
  if (drawerCtx.kind === 'm') { misDrawerChange(f, e.target); return; }
  const { gid, aid } = drawerCtx;
  if (f === 'u') { setUnlocked(gid, aid, e.target.checked); $('[data-dfield="d"]').disabled = !e.target.checked; $('[data-dfield="d"]').value = e.target.checked ? today() : ''; $('.big-ic') && $('.big-ic').classList.toggle('locked', !e.target.checked); }
  if (f === 'p') patchA(gid, aid, { p: e.target.checked ? 1 : 0 });
  if (f === 'd') patchA(gid, aid, { d: e.target.value || null });
  if (f === 'pt') patchA(gid, aid, { pt: e.target.value || null });
  App.afterChange({ gid, aid, fromDrawer: true });
});

/* ------------------------------------------------------------------ modal */
let modalOnClose = null;
function openModal({ title, body, foot = '', wide = false, cls = '', onMount, onClose }) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-h"><h3>${title}</h3><span class="spacer"></span><button class="icon-btn sm" data-action="close-modal" title="Close">${icon('x')}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  root.classList.add('on');
  modalOnClose = onClose || null;
  if (onMount) onMount(root.firstElementChild);
  const first = root.querySelector('input:not([type=hidden]):not([type=checkbox]), textarea, select');
  if (first) setTimeout(() => first.focus(), 60);
  return root.firstElementChild;
}
function closeModal() {
  const root = $('#modalRoot'); if (!root.classList.contains('on')) return;
  root.classList.remove('on'); setTimeout(() => { if (!root.classList.contains('on')) root.innerHTML = ''; }, 220);
  if (modalOnClose) { const f = modalOnClose; modalOnClose = null; f(); }
}
$('#modalRoot').addEventListener('mousedown', (e) => { if (e.target.id === 'modalRoot') closeModal(); });
function confirmBox(text, { ok = 'Confirm', danger = false, title = 'Are you sure?' } = {}) {
  return new Promise((res) => {
    let answered = false;
    openModal({
      title: esc(title), body: `<p class="muted" style="margin:0">${text}</p>`,
      foot: `<button class="btn ghost" data-x="no">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-x="yes">${esc(ok)}</button>`,
      onMount: (m) => { m.querySelector('[data-x=yes]').onclick = () => { answered = true; closeModal(); res(true); }; m.querySelector('[data-x=no]').onclick = () => { closeModal(); }; setTimeout(() => m.querySelector('[data-x=yes]').focus(), 70); },
      onClose: () => { if (!answered) res(false); },
    });
  });
}
function formData(root) {
  const o = {};
  for (const el of $$('[name]', root)) {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else o[el.name] = el.value.trim();
  }
  return o;
}

/* ------------------------------------------------------------------- menu */
function openMenu(anchor, items) {
  closeMenu();
  const m = document.createElement('div'); m.className = 'menu'; m.id = 'ctxMenu';
  m.innerHTML = items.map((it, i) => `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${icon(it.icon || 'right', 'sm')} ${esc(it.label)}</button>`).join('');
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.top = Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 10) + 'px';
  m.style.left = Math.max(10, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 10)) + 'px';
  m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(); items[+b.dataset.i].run(); };
  setTimeout(() => document.addEventListener('mousedown', menuAway), 0);
}
function menuAway(e) { if (!e.target.closest('#ctxMenu')) closeMenu(); }
function closeMenu() { const m = $('#ctxMenu'); if (m) m.remove(); document.removeEventListener('mousedown', menuAway); }

/* ------------------------------------------------------------- palette */
let palIndex = null, palSel = 0, palItems = [];
function buildPalIndex() {
  palIndex = [];
  for (const g of GAMES) for (const a of gameList(g)) palIndex.push({ g, a, hay: norm(`${a.name} ${a.desc} ${g.short}`) });
  palMis = [];
  for (const g of GAMES) for (const m of missionList(g)) palMis.push({ g, m, hay: norm(`${m.name} ${m.side || ''} ${m.desc} ${(g.mGroup[m.group] || {}).n || ''} ${g.short}`) });
}
let palMis = [];
function openPalette(q = '') {
  buildPalIndex();
  const root = $('#modalRoot');
  root.innerHTML = `<div class="palette" role="dialog" aria-label="Search"><div class="pal-in">${icon('search', 'lg')}<input id="palQ" placeholder="Search achievements, missions, games and playthroughs…" autocomplete="off" value="${esc(q)}"><kbd>Esc</kbd></div><div class="pal-results" id="palR"></div></div>`;
  root.classList.add('on');
  const inp = $('#palQ');
  inp.addEventListener('input', () => { palSel = 0; renderPal(inp.value); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { palSel = Math.min(palSel + 1, palItems.length - 1); paintSel(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { palSel = Math.max(palSel - 1, 0); paintSel(); e.preventDefault(); }
    if (e.key === 'Enter' && palItems[palSel]) { palItems[palSel].go(); }
  });
  setTimeout(() => inp.focus(), 30);
  renderPal(q);
}
function renderPal(q) {
  const out = $('#palR'); palItems = [];
  const qn = norm(q).trim();
  const words = qn.split(/\s+/).filter(Boolean);
  const hit = (h) => words.every((w) => h.includes(w));
  let html = '';
  const games = GAMES.filter((g) => !qn || hit(norm(`${g.title} ${g.short} ${g.family_l}`))).slice(0, qn ? 6 : 18);
  if (games.length) {
    html += `<div class="pal-group">Games</div>`;
    for (const g of games) { const st = gameStats(g); const ms = g.hasMis ? missionStats(g) : null; const i = palItems.push({ go: () => { closeModal(); location.hash = `#/game/${g.id}`; } }) - 1;
      const parts = [g.family_l]; if (hasAchTab(g)) parts.push(`${st.unlocked}/${st.total} ${g.official ? 'achievements' : 'challenges'}`); if (ms) parts.push(`${ms.done}/${ms.total} missions`);
      html += `<div class="pal-item" data-i="${i}"><img src="${g.cover}" alt=""><div><div class="t">${esc(g.title)}</div><div class="d">${esc(parts.join(' · '))}</div></div><span class="r">${ms && !g.official ? ms.pct : st.pct}%</span></div>`; }
  }
  if (qn) {
    const runs = S().runs.filter((r) => hit(norm(`${r.title} ${r.nation} ${r.series} ${(GAME[r.game] || {}).title}`))).slice(0, 6);
    if (runs.length) {
      html += `<div class="pal-group">Playthroughs</div>`;
      for (const r of runs) { const g = GAME[r.game]; const i = palItems.push({ go: () => { closeModal(); location.hash = `#/run/${r.id}`; } }) - 1;
        html += `<div class="pal-item" data-i="${i}"><img src="${g.cover}" alt=""><div><div class="t">${esc(r.title || 'Untitled')}</div><div class="d">${esc(g.short)} · ${esc(r.nation)}</div></div><span class="r">${statusPill(RUN_S[r.status])}</span></div>`; }
    }
    const achs = palIndex.filter((x) => hit(x.hay)).slice(0, 40);
    if (achs.length) {
      html += `<div class="pal-group">Achievements</div>`;
      for (const { g, a } of achs) { const u = isUnlocked(g.id, a.id); const i = palItems.push({ go: () => { closeModal(); App.go(`#/game/${g.id}`); setTimeout(() => openAch(g.id, a.id), 80); } }) - 1;
        html += `<div class="pal-item" data-i="${i}">${achThumb(g, a)}<div style="min-width:0"><div class="t">${esc(a.name)} ${u ? `<span class="chip good" style="height:18px">${icon('check', 'sm')}</span>` : ''}</div><div class="d ellipsis">${esc(g.short)} · ${esc(a.desc)}</div></div><span class="r">${a.pct != null ? a.pct + '%' : ''}</span></div>`; }
    }
    const mis = palMis.filter((x) => hit(x.hay)).slice(0, 30);
    if (mis.length) {
      html += `<div class="pal-group">Missions</div>`;
      for (const { g, m } of mis) { const u = isMDone(g.id, m.id); const i = palItems.push({ go: () => { closeModal(); App.go(`#/game/${g.id}/missions`); setTimeout(() => openMis(g.id, m.id), 80); } }) - 1;
        html += `<div class="pal-item" data-i="${i}">${misThumb(g, m)}<div style="min-width:0"><div class="t">${esc(misLabel(m))} ${u ? `<span class="chip good" style="height:18px">${icon('check', 'sm')}</span>` : ''}</div><div class="d ellipsis">${esc(g.short)} · ${esc((g.mGroup[m.group] || {}).n || 'Custom mission')}</div></div><span class="r"></span></div>`; }
    }
  }
  out.innerHTML = html || `<div class="empty"><h4>No matches</h4><p>Try a country, a faction, a battle or part of an achievement name.</p></div>`;
  $$('.pal-item', out).forEach((el) => { el.onmouseenter = () => { palSel = +el.dataset.i; paintSel(); }; el.onclick = () => palItems[+el.dataset.i].go(); });
  paintSel();
}
function paintSel() { $$('.pal-item').forEach((el) => el.classList.toggle('on', +el.dataset.i === palSel)); const on = $('.pal-item.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }

/* --------------------------------------------------------- custom goals */
function customGoalModal(gid, existing = null) {
  const g = GAME[gid];
  openModal({
    title: existing ? 'Edit custom goal' : `New custom goal · ${esc(g.short)}`,
    body: `<div class="col"><label class="field">Name <input class="input" name="name" maxlength="120" value="${esc(existing ? existing.name : '')}" placeholder="e.g. Form Rome without losing a war"></label>
      <label class="field">Description <textarea class="textarea" name="desc" maxlength="600" placeholder="What counts as done?">${esc(existing ? existing.desc : '')}</textarea></label>
      <p class="small dim" style="margin:0">Custom goals sit next to the official list but don't count towards its completion percentage.</p></div>`,
    foot: `<button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="cgSave">${icon('check', 'sm')} Save goal</button>`,
    onMount: (m) => {
      m.querySelector('#cgSave').onclick = () => {
        const f = formData(m); if (!f.name) { m.querySelector('[name=name]').focus(); return; }
        const list = (S().custom[gid] = S().custom[gid] || []);
        if (existing) Object.assign(list.find((c) => c.id === existing.id), f);
        else list.push({ id: 'u_' + uid(), name: f.name, desc: f.desc });
        Store.touch(); closeModal(); App.render();
        if (existing) openAch(gid, existing.id);
        toast(`${icon('check')} Goal saved`);
      };
    },
  });
}

/* ============================================================ missions */
function misThumb(g, m, cls = '') {
  const k = m.custom ? 'pen' : ({ campaign: 'flag', mission: 'scroll', battle: 'swords', skirmish: 'swords', conquest: 'crown', tutorial: 'book' })[(g.mGroup[m.group] || {}).k] || 'target';
  return `<div class="ph mis-ph ${cls}" style="--h:${g.hue}">${icon(k)}</div>`;
}
function misRow(g, m) {
  const s = mState(g.id, m.id) || {};
  const done = isMDone(g.id, m.id);
  const n = m.c ? clamp(s.c || 0, 0, 99999) : 0;
  return `<div class="mis ${done ? 'u' : ''} ${m.c ? 'counter' : ''}" data-g="${g.id}" data-m="${esc(m.id)}" data-action="open-mis" tabindex="0" style="--h:${g.hue}">
    <div class="mis-body">
      <div class="mis-name"><span>${esc(m.name)}</span>${m.side ? `<span class="chip side">${esc(m.side)}</span>` : ''}</div>
      ${m.desc ? `<div class="mis-desc clamp2">${esc(m.desc)}</div>` : ''}
      ${m.c ? `<div class="mis-count">${progressBar((n / m.c) * 100, 'thin blue')}<span class="num small">${n} / ${m.c}</span></div>` : ''}
      ${done || s.r || s.n || (s.pt && runById(s.pt)) || m.custom ? `<div class="ach-tags">
        ${done ? `<span class="chip good">${icon('check', 'sm')} ${s.d ? fmtDate(s.d) : 'Done'}</span>` : ''}
        ${s.r ? `<span class="chip">${esc(s.r)}</span>` : ''}
        ${s.pt && runById(s.pt) ? `<span class="chip ${runById(s.pt).status === 'active' ? 'acc' : ''}">${icon('film', 'sm')} ${runById(s.pt).status === 'active' ? 'Playing now' : esc(runById(s.pt).title || 'Playthrough')}</span>` : ''}
        ${m.custom ? `<span class="chip">${icon('pen', 'sm')} Custom</span>` : ''}
        ${s.n ? `<span class="chip" title="Has a note">${icon('edit', 'sm')}</span>` : ''}
      </div>` : ''}
    </div>
    <div class="ach-acts">
      ${m.c ? `<div class="stepper"><button class="icon-btn sm" data-action="mis-dec" title="One fewer" aria-label="One fewer">−</button><button class="icon-btn sm" data-action="mis-inc" title="Finished one more" aria-label="Finished one more">${icon('plus', 'sm')}</button></div>`
        : `<button class="tog ${done ? 'on' : ''}" data-action="toggle-mis" title="${done ? 'Mark as not done' : 'Mark as done'}" aria-pressed="${done}">${icon('check')}</button>`}
      <button class="tog star ${s.p ? 'on' : ''}" data-action="toggle-mis-plan" title="${s.p ? 'Remove from planned' : 'Plan this one'}" aria-pressed="${!!s.p}">${icon('star')}</button>
    </div>
  </div>`;
}
function refreshMisRows(gid, mid) {
  const g = GAME[gid]; const m = findMis(g, mid); if (!m) return;
  for (const el of $$(`.mis[data-g="${gid}"]`)) if (el.dataset.m === mid) el.outerHTML = misRow(g, m);
}
function toggleMis(gid, mid, runId = null) {
  const g = GAME[gid]; const m = findMis(g, mid); if (!m) return;
  const before = Object.assign({}, mState(gid, mid) || {});
  const on = !isMDone(gid, mid);
  setMDone(gid, mid, on, today(), runId);
  App.afterChange({ gid, mid });
  if (on) toast(`${icon('target', 'lg')}<div><b>Mission complete</b><div class="small muted">${esc(misLabel(m))}</div></div>`,
    { action: () => { setMDone(gid, mid, false); S().mis[gid] = S().mis[gid] || {}; if (Object.keys(before).length) S().mis[gid][mid] = before; else delete S().mis[gid][mid]; Store.touch(); App.afterChange({ gid, mid }); } });
  requestAnimationFrame(() => { for (const el of $$(`.mis[data-g="${gid}"] .tog:not(.star), .target[data-m] .tog`)) if (el.closest('[data-m]').dataset.m === mid) el.classList.add('pop'); });
}
function bumpMis(gid, mid, delta) {
  const m = findMis(GAME[gid], mid); if (!m || !m.c) return;
  const was = isMDone(gid, mid);
  setMCount(gid, mid, ((mState(gid, mid) || {}).c || 0) + delta);
  App.afterChange({ gid, mid });
  if (!was && isMDone(gid, mid)) toast(`${icon('target', 'lg')}<div><b>All ${m.c} done</b><div class="small muted">${esc(misLabel(m))}</div></div>`);
}
function toggleMisPlan(gid, mid) { patchM(gid, mid, { p: isMPlanned(gid, mid) ? 0 : 1 }); App.afterChange({ gid, mid }); }

function openMis(gid, mid) {
  const g = GAME[gid]; const m = findMis(g, mid); if (!m) return;
  drawerCtx = { kind: 'm', gid, mid, aid: null };
  const s = mState(gid, mid) || {};
  const done = isMDone(gid, mid);
  const grp = g.mGroup[m.group];
  const runs = S().runs.filter((x) => x.game === gid);
  const targetedBy = runs.filter((x) => x.targets.includes('m:' + mid));
  const sideMates = m.side ? missionList(g).filter((x) => x.group === m.group && x.name === m.name && x.id !== m.id) : [];
  $('#drawer').innerHTML = `
    <div class="drawer-head">
      <button class="icon-btn sm close" data-action="close-drawer" title="Close (Esc)">${icon('x')}</button>
      <div class="row top" style="gap:16px">
        ${misThumb(g, m, 'big-ic')}
        <div style="min-width:0;padding-right:30px">
          <div class="small dim" style="margin-bottom:4px">${esc(g.title)} · ${esc(grp ? grp.n : 'Custom missions')}</div>
          <h2>${esc(m.name)}</h2>
          <div class="row wrap" style="gap:6px;margin-top:10px">
            <span class="chip acc">${icon('target', 'sm')} Mission</span>
            ${grp ? `<span class="chip">${esc(MKIND_L[grp.k] || grp.k)}</span>` : '<span class="chip">Custom mission</span>'}
            ${m.side ? `<span class="chip side">${esc(m.side)}</span>` : ''}
            ${grp && grp.dlc ? `<span class="chip">${grp.dlc === 'free' ? 'Free update' : 'DLC: ' + esc(grp.dlc)}</span>` : ''}
          </div>
        </div>
      </div>
      ${m.desc ? `<div class="desc">${esc(m.desc)}</div>` : ''}
      ${grp && grp.d ? `<div class="desc small dim" style="margin-top:6px">${esc(grp.d)}</div>` : ''}
    </div>
    <div class="drawer-body">
      <div class="panel pad" style="padding:14px 16px">
        ${m.c ? `<div class="row" style="gap:10px"><b class="small" style="color:var(--text)">Finished</b><div class="stepper big"><button class="icon-btn sm" data-action="mis-dec" data-g="${gid}" data-m="${esc(mid)}" aria-label="One fewer">−</button><input class="input num" type="number" min="0" data-dfield="c" value="${s.c || 0}" style="width:76px;text-align:center"><button class="icon-btn sm" data-action="mis-inc" data-g="${gid}" data-m="${esc(mid)}" aria-label="One more">${icon('plus', 'sm')}</button></div><span class="dim small">of ${m.c}</span><span class="spacer"></span><label class="check"><span class="switch"><input type="checkbox" data-dfield="p" ${s.p ? 'checked' : ''}></span> Planned</label></div>
          <div style="margin-top:10px">${progressBar(((s.c || 0) / m.c) * 100, 'blue')}</div>`
          : `<div class="row">
          <label class="check" style="font-weight:650;color:var(--text)"><span class="switch"><input type="checkbox" data-dfield="u" ${done ? 'checked' : ''}></span> Done</label>
          <span class="spacer"></span>
          <label class="check"><span class="switch"><input type="checkbox" data-dfield="p" ${s.p ? 'checked' : ''}></span> Planned</label>
        </div>`}
        <div class="form-grid" style="margin-top:14px">
          <label class="field">${m.c ? 'Finished all on' : 'Completed on'} <input class="input" type="date" data-dfield="d" value="${esc(s.d || '')}" ${done ? '' : 'disabled'}></label>
          <label class="field">Result <select class="select" data-dfield="r">${M_RESULTS.map((r) => `<option value="${esc(r)}" ${(s.r || '') === r ? 'selected' : ''}>${r || '—'}</option>`).join('')}</select></label>
          <label class="field">Difficulty <input class="input" data-dfield="df" maxlength="40" value="${esc(s.df || '')}" placeholder="e.g. Hard, Iron"></label>
          <label class="field">Played in playthrough
            <select class="select" data-dfield="pt"><option value="">None</option>${runs.map((x) => `<option value="${x.id}" ${s.pt === x.id ? 'selected' : ''}>${esc(x.title || x.nation || 'Untitled')}</option>`).join('')}</select></label>
          <label class="field full">Your notes <textarea class="textarea" data-dfield="n" placeholder="Approach, losses, what to try next time…">${esc(s.n || '')}</textarea></label>
        </div>
      </div>
      ${misMakesRun(g, m) ? (() => { const lr = linkedRun(gid, mid); return lr
        ? `<div class="wiki-block"><h4>Playthrough</h4><a class="mini-ach" href="#/run/${lr.id}" data-action="close-drawer-nav"><span class="t">${esc(lr.title || 'Untitled')}${lr.finished ? ` · ${fmtDate(lr.finished)}` : ''}</span><span class="p">${statusPill(RUN_S[lr.status])}</span></a></div>`
        : (done ? '' : `<div class="row" style="margin-top:12px"><button class="btn sm" data-action="start-mis-run">${icon('film', 'sm')} I've started this campaign</button><span class="small dim">Adds it to your current playthroughs</span></div>`); })() : ''}
      ${sideMates.length ? `<div class="wiki-block"><h4>Other side</h4>${sideMates.map((x) => `<div class="mini-ach" data-action="open-mis" data-g="${gid}" data-m="${esc(x.id)}"><span class="t">${esc(misLabel(x))}</span><span class="p">${isMDone(gid, x.id) ? `<span class="chip good">${icon('check', 'sm')} Done</span>` : '<span class="chip">Not yet</span>'}</span></div>`).join('')}</div>` : ''}
      ${targetedBy.length ? `<div class="wiki-block"><h4>Targeted by</h4>${targetedBy.map((x) => `<a class="mini-ach" href="#/run/${x.id}" data-action="close-drawer-nav"><span class="t">${esc(x.title || 'Untitled')}</span><span class="p">${statusPill(RUN_S[x.status])}</span></a>`).join('')}</div>` : ''}
      ${m.custom ? `<div class="sep"></div><div class="row"><button class="btn sm" data-action="edit-mis">${icon('edit', 'sm')} Edit mission</button><button class="btn sm danger" data-action="delete-mis">${icon('trash', 'sm')} Delete mission</button></div>` : ''}
    </div>`;
  $('#drawer').classList.add('on'); $('#drawer').setAttribute('aria-hidden', 'false');
  $('#drawerScrim').classList.add('on');
}
const refreshMisSoon = debounce((gid, mid) => refreshMisRows(gid, mid), 600);
function misDrawerInput(f, el) {
  const { gid, mid } = drawerCtx;
  if (f === 'n') { patchM(gid, mid, { n: el.value }); refreshMisSoon(gid, mid); }
  if (f === 'df') { patchM(gid, mid, { df: el.value }); }
}
function misDrawerChange(f, el) {
  const { gid, mid } = drawerCtx;
  if (f === 'n' || f === 'df') return;
  if (f === 'u') { setMDone(gid, mid, el.checked); const d = $('[data-dfield="d"]'); d.disabled = !el.checked; d.value = el.checked ? today() : ''; }
  if (f === 'c') { setMCount(gid, mid, +el.value); }
  if (f === 'p') patchM(gid, mid, { p: el.checked ? 1 : 0 });
  if (f === 'd') patchM(gid, mid, { d: el.value || null });
  if (f === 'r') patchM(gid, mid, { r: el.value || null });
  if (f === 'pt') patchM(gid, mid, { pt: el.value || null });
  App.afterChange({ gid, mid, fromDrawer: f !== 'c' });
}

/* custom missions: one at a time, or a pasted list (one per line) */
function customMissionModal(gid, existing = null) {
  const g = GAME[gid];
  openModal({
    title: existing ? 'Edit custom mission' : `New mission · ${esc(g.short)}`,
    body: `<div class="form-grid">
      <label class="field full">Name <input class="input" name="name" maxlength="120" value="${esc(existing ? existing.name : '')}" placeholder="e.g. Kampfgruppe Peiper, mission 3"></label>
      <label class="field">Side / faction <input class="input" name="side" maxlength="40" value="${esc(existing ? existing.side || '' : '')}" placeholder="Optional, e.g. NATO"></label>
      <label class="field"><span class="lbl-row">Counter target <span class="hint">optional</span></span><input class="input" type="number" min="0" max="9999" name="c" value="${esc(existing && existing.c ? existing.c : '')}" placeholder="e.g. 12 for a pack of 12"></label>
      <label class="field full">Description <textarea class="textarea" name="desc" maxlength="600" placeholder="Where it comes from, what counts as done…">${esc(existing ? existing.desc : '')}</textarea></label>
      <p class="small dim full" style="margin:0">Custom missions appear in the Missions tab under "Your missions" and count towards the game's mission progress.</p></div>`,
    foot: `<button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="cmSave">${icon('check', 'sm')} Save mission</button>`,
    onMount: (mo) => {
      mo.querySelector('#cmSave').onclick = () => {
        const f = formData(mo); if (!f.name) { mo.querySelector('[name=name]').focus(); return; }
        const rec = { name: f.name, desc: f.desc, side: f.side || null, c: Math.max(0, Math.round(+f.c || 0)) || null };
        const list = (S().customMis[gid] = S().customMis[gid] || []);
        if (existing) Object.assign(list.find((c) => c.id === existing.id), rec);
        else list.push(Object.assign({ id: 'u_' + uid() }, rec));
        Store.touch(); closeModal(); App.render();
        if (existing) openMis(gid, existing.id);
        toast(`${icon('check')} Mission saved`);
      };
    },
  });
}
function pasteMissionsModal(gid) {
  const g = GAME[gid];
  openModal({
    title: `Paste a mission list · ${esc(g.short)}`,
    body: `<div class="col">
      <label class="field">One mission per line <textarea class="textarea" name="lines" style="min-height:220px" placeholder="Bloody Gulch\nHill 112\nOperation Epsom: day 1\n…"></textarea></label>
      <label class="field"><span class="lbl-row">Add to each description <span class="hint">optional</span></span><input class="input" name="desc" maxlength="200" placeholder="e.g. Battle Pack 1 scenario"></label>
      <p class="small dim" style="margin:0">Handy for scenario packs whose names aren't built in: copy the list from the game's scenario menu or a forum post. Blank lines and duplicates are skipped.</p></div>`,
    foot: `<button class="btn ghost" data-action="close-modal">Cancel</button><button class="btn primary" id="pmSave">${icon('plus', 'sm')} Add missions</button>`,
    onMount: (mo) => {
      mo.querySelector('#pmSave').onclick = () => {
        const f = formData(mo);
        const list = (S().customMis[gid] = S().customMis[gid] || []);
        const have = new Set(missionList(g).map((m) => norm(m.name)));
        let n = 0;
        for (const raw of f.lines.split(/\r?\n/)) {
          const name = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim().slice(0, 120);
          if (!name || have.has(norm(name))) continue;
          have.add(norm(name)); list.push({ id: 'u_' + uid(), name, desc: f.desc || '', side: null, c: null }); n++;
        }
        if (!n) { toast(`${icon('info')} Nothing new to add`); return; }
        Store.touch(); closeModal(); App.render();
        toast(`${icon('check')} Added ${plural(n, 'mission')}`);
      };
    },
  });
}
