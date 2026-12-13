/* Settings: profile, appearance, library visibility, backups. */
'use strict';

const THEMES = [
  { k: 'nebula', l: 'Nebula', g: 'linear-gradient(135deg,#7c3aed,#d946ef 55%,#2563eb)' },
  { k: 'aurora', l: 'Aurora', g: 'linear-gradient(135deg,#059669,#06b6d4 55%,#4f46e5)' },
  { k: 'ember', l: 'Ember', g: 'linear-gradient(135deg,#ea580c,#e11d48 55%,#9333ea)' },
  { k: 'ocean', l: 'Ocean', g: 'linear-gradient(135deg,#0ea5e9,#2563eb 55%,#14b8a6)' },
  { k: 'dusk', l: 'Dusk', g: 'linear-gradient(135deg,#475569,#6366f1 55%,#a855f7)' },
  { k: 'imperial', l: 'Imperial', g: 'linear-gradient(135deg,#7f1d1d,#b91c1c 55%,#d97706)' },
  { k: 'graphite', l: 'Graphite', g: 'linear-gradient(135deg,#27272a,#52525b 55%,#ca8a04)' },
];
const AVATARS = ['🎖️', '👑', '⚔️', '🛡️', '🏛️', '🗺️', '🦅', '🐉', '🏯', '🌍', '📜', '🎬', '🎮', '⚓', '🐺', '🦁', '🏹', '🔥'];

function applySettings() {
  const s = S().settings, root = document.documentElement;
  root.dataset.theme = s.theme;
  root.style.setProperty('--blur', `${s.blur}px`);
  root.classList.toggle('no-motion', !s.motion);
  root.classList.toggle('flat', !!s.flat);
}

function viewSettings() {
  const st = S(), s = st.settings;
  const unlocks = Object.values(st.ach).reduce((a, m) => a + Object.values(m).filter((x) => x.u).length, 0);
  const misDone = Object.values(st.mis || {}).reduce((a, m) => a + Object.values(m).filter((x) => x.u).length, 0);
  const size = new Blob([Store.serialize()]).size;
  return `<div class="page-enter">
  <div class="page-head"><div><h1>Settings</h1><p>Everything stays on this computer. Nothing is uploaded or synced.</p></div></div>
  <div class="settings">
    <div class="panel pad">
      <div class="panel-h"><h3>${icon('user', 'sm')} Profile</h3></div>
      <div class="col">
        <label class="field">Display name <input class="input" data-set="profile.name" maxlength="60" value="${esc(st.profile.name)}"></label>
        <label class="field">Channel / handle <input class="input" data-set="profile.handle" maxlength="60" value="${esc(st.profile.handle)}" placeholder="@yourchannel"></label>
        <div class="field" style="font-size:12px;font-weight:600;color:var(--text-2)">Avatar
          <div class="emoji-pick">${AVATARS.map((a) => `<button data-avatar="${a}" class="${st.profile.avatar === a ? 'on' : ''}">${a}</button>`).join('')}</div></div>
      </div>
    </div>

    <div class="panel pad">
      <div class="panel-h"><h3>${icon('sparkle', 'sm')} Appearance</h3></div>
      <div class="theme-swatches">${THEMES.map((t) => `<button class="swatch ${s.theme === t.k ? 'on' : ''}" data-theme-pick="${t.k}"><i style="background:${t.g}"></i>${t.l}</button>`).join('')}</div>
      <div class="sep"></div>
      <label class="field"><span class="lbl-row">Glass blur <span class="hint">${s.blur}px</span></span><input type="range" min="0" max="44" step="2" value="${s.blur}" data-set-num="settings.blur"></label>
      <div class="col" style="margin-top:12px">
        <label class="check"><span class="switch"><input type="checkbox" data-set-bool="settings.motion" ${s.motion ? 'checked' : ''}></span> Animated background &amp; transitions</label>
        <label class="check"><span class="switch"><input type="checkbox" data-set-bool="settings.gameArt" ${s.gameArt ? 'checked' : ''}></span> Tint the background with game art</label>
        <label class="check"><span class="switch"><input type="checkbox" data-set-bool="settings.flat" ${s.flat ? 'checked' : ''}></span> Reduce transparency (faster on older GPUs)</label>
      </div>
    </div>

    <div class="panel pad" style="grid-column:1/-1" id="rotationPanel">
      <div class="panel-h"><h3>${icon('check', 'sm')} Your rotation</h3><span class="spacer"></span>
        <span class="sub">${S().settings.rotation.filter((x) => GAME[x]).length} ticked</span>
        ${S().settings.rotation.length ? '<button class="btn ghost sm" id="rotClear">Clear</button>' : ''}</div>
      <p class="small dim" style="margin:0 0 12px">Tick the games you have installed right now. The library can filter to them, and the dashboard and the new-playthrough list show them first. Playthrough ideas still come from your whole library. You can also tick games with the + on each cover in the library.</p>
      ${['paradox', 'totalwar', 'wargame', 'strategy', 'sandbox'].map((f) => `<div class="small muted" style="margin:10px 2px 6px">${esc(FAMILY_L[f])}</div>
      <div class="game-toggle-list">${GAMES.filter((g) => g.family === f).map((g) => `<label class="game-toggle"><img src="${g.cover}" alt=""><span style="flex:1;min-width:0" class="ellipsis">${esc(g.title)}</span><span class="check"><input type="checkbox" data-game-rot="${g.id}" ${inRotation(g.id) ? 'checked' : ''}></span></label>`).join('')}</div>`).join('')}
    </div>

    <div class="panel pad" style="grid-column:1/-1">
      <div class="panel-h"><h3>${icon('library', 'sm')} Games in your library</h3><span class="spacer"></span><span class="sub">Hidden games are left out of the dashboard totals</span></div>
      <div class="game-toggle-list">${GAMES.map((g) => `<label class="game-toggle"><img src="${g.cover}" alt=""><span style="flex:1;min-width:0" class="ellipsis">${esc(g.title)}</span><span class="switch"><input type="checkbox" data-game-vis="${g.id}" ${isHidden(g.id) ? '' : 'checked'}></span></label>`).join('')}</div>
    </div>

    <div class="panel pad">
      <div class="panel-h"><h3>${icon('save', 'sm')} Your data</h3></div>
      <div class="kv" style="margin-bottom:14px">
        <span class="k">Stored</span><span>${Store.backend === 'desktop' ? 'In a file on this computer' : "In this browser's local storage"}</span>
        ${Store.info && Store.info.dataFile ? `<span class="k">File</span><span class="path">${esc(Store.info.dataFile)}</span>` : ''}
        <span class="k">Contents</span><span>${plural(unlocks, 'unlock')}, ${plural(misDone, 'mission')}, ${plural(st.runs.length, 'playthrough')}, ${(size / 1024).toFixed(1)} KB</span>
        ${Store.info && Store.info.backups != null ? `<span class="k">Auto-backups</span><span>${Store.info.backups} kept (one per day, the last 14 days)</span>` : ''}
      </div>
      <div class="row wrap">
        <button class="btn" data-action="export">${icon('download', 'sm')} Export backup</button>
        <button class="btn" data-action="import">${icon('upload', 'sm')} Import backup</button>
        ${Store.backend === 'desktop' ? `<button class="btn ghost" data-action="open-folder">${icon('folder', 'sm')} Open data folder</button>` : ''}
      </div>
      ${Store.backend === 'browser' ? `<p class="small dim" style="margin:12px 0 0">Running in a browser: clearing site data will erase your progress, so export a backup now and then. The desktop app saves to a file instead.</p>` : ''}
      <div class="sep"></div>
      <button class="btn sm danger" data-action="reset">${icon('trash', 'sm')} Erase all progress…</button>
    </div>

    <div class="panel pad">
      <div class="panel-h"><h3>${icon('info', 'sm')} About</h3></div>
      <div class="kv">
        <span class="k">App</span><span>Campaign Companion ${Store.info && Store.info.version ? 'v' + esc(Store.info.version) : ''}</span>
        <span class="k">Data snapshot</span><span>${fmtDate(DATA.generated)}</span>
        <span class="k">Games</span><span>${GAMES.filter((g) => g.family === 'paradox').length} Paradox · ${GAMES.filter((g) => g.family === 'totalwar').length} Total War · ${GAMES.filter((g) => g.family === 'wargame').length} wargames · ${GAMES.filter((g) => g.family === 'strategy').length} strategy · ${GAMES.filter((g) => g.family === 'sandbox').length} sandbox</span>
        <span class="k">Achievements</span><span>${fmtNum(GAMES.filter((g) => g.official).reduce((a, g) => a + g.list.length, 0))} official, plus ${GAMES.filter((g) => !g.official).reduce((a, g) => a + g.list.length, 0)} unofficial challenges</span>
        <span class="k">Missions</span><span>${fmtNum(GAMES.reduce((a, g) => a + g.mlist.length, 0))} campaigns, missions and scenario packs</span>
      </div>
      <p class="small dim" style="margin:14px 0 0">Works fully offline and never reads your game installs or Steam account. Achievement names, icons and global unlock rates come from Steam. Europa Universalis V requirements, notes and difficulty ratings come from the Europa Universalis 5 Wiki (CC BY-SA 3.0). Mission lists come from the games' Steam store pages, Steam news and community guides, and community wikis. Not affiliated with Paradox Interactive, Creative Assembly, SEGA, Firaxis, 2K, TaleWorlds, Ludeon Studios, Slavic Magic, Hooded Horse, Graviteam, Steel Balalaika, Petroglyph, Grand Engineer Corps, Naval Warfare Simulations, Kube Games, Foxy Voxel, Long Jaunt, Eugen Systems, Battlefront, Slitherine/Matrix Games, Fury Software, Barbedwire Studios, Digitalmindsoft, Triassic Games, MicroProse or Valve.</p>
      <p class="small dim" style="margin:8px 0 0">Shortcuts: <kbd>Ctrl K</kbd> search · <kbd>/</kbd> filter achievements or missions · <kbd>Esc</kbd> close</p>
    </div>
  </div></div>`;
}

function setPath(path, value) {
  const keys = path.split('.'); let o = S();
  while (keys.length > 1) o = o[keys.shift()];
  o[keys[0]] = value; Store.touch();
}
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.set) { setPath(t.dataset.set, t.value); }
  if (t.dataset.setNum) { setPath(t.dataset.setNum, +t.value); applySettings(); const h = t.closest('label').querySelector('.hint'); if (h) h.textContent = t.value + 'px'; }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.setBool) { setPath(t.dataset.setBool, t.checked); applySettings(); App.updateBg(); }
  if (t.dataset.gameRot) {
    setRotation(t.dataset.gameRot, t.checked);
    const sub = document.querySelector('#rotationPanel .sub'); if (sub) sub.textContent = `${S().settings.rotation.filter((x) => GAME[x]).length} ticked`;
  }
  if (t.dataset.gameVis) {
    const set = new Set(S().settings.hidden); t.checked ? set.delete(t.dataset.gameVis) : set.add(t.dataset.gameVis);
    S().settings.hidden = [...set]; Store.touch();
  }
});
document.addEventListener('click', async (e) => {
  if (e.target.closest && e.target.closest('#rotClear')) {
    if (await confirmBox('Clear your rotation? Nothing else changes: your progress and playthroughs stay as they are.')) { S().settings.rotation = []; Store.touch(); App.render(); }
    return;
  }
  const th = e.target.closest && e.target.closest('[data-theme-pick]');
  if (th) { S().settings.theme = th.dataset.themePick; Store.touch(); applySettings(); App.render(); }
  const av = e.target.closest && e.target.closest('[data-avatar]');
  if (av) { S().profile.avatar = av.dataset.avatar; Store.touch(); $$('[data-avatar]').forEach((b) => b.classList.toggle('on', b === av)); }
});

/* ----------------------------------------------------------- backups */
async function exportBackup() {
  await Store.flushNow();
  const json = Store.serialize();
  const name = `campaign-companion-backup-${today()}.json`;
  if (Store.backend === 'desktop') {
    const p = await window.companion.exportBackup(json, name);
    if (p) toast(`${icon('check')} Backup saved to ${esc(p)}`, { ms: 6000 });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`${icon('check')} Backup downloaded`);
}
async function importBackup() {
  let text = null;
  if (Store.backend === 'desktop') text = await window.companion.importBackup();
  else text = await new Promise((res) => {
    const inp = $('#fileInput'); inp.value = '';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return res(null); const rd = new FileReader(); rd.onload = () => res(String(rd.result)); rd.onerror = () => res(null); rd.readAsText(f); };
    inp.click();
  });
  if (!text) return;
  let data;
  try { data = JSON.parse(text); if (!data || typeof data !== 'object' || !('ach' in data || 'runs' in data)) throw new Error('not a backup'); }
  catch (e) { toast(`${icon('info')} That file isn't a Campaign Companion backup`); return; }
  const runs = (data.runs || []).length, unl = Object.values(data.ach || {}).reduce((a, m) => a + Object.values(m).filter((x) => x && x.u).length, 0);
  if (!(await confirmBox(`Replace your current data with this backup? It holds <b>${plural(unl, 'unlock')}</b> and <b>${plural(runs, 'playthrough')}</b>. Your current data will be overwritten.`, { ok: 'Replace my data', danger: true, title: 'Import backup' }))) return;
  Store.replace(data); await Store.flushNow(); applySettings(); App.render();
  toast(`${icon('check')} Backup imported`);
}
async function resetAll() {
  if (!(await confirmBox('This erases every unlock, playthrough, note and setting. Export a backup first if you might want them back.', { ok: 'Erase everything', danger: true, title: 'Erase all progress?' }))) return;
  Store.replace(defaultState()); await Store.flushNow(); applySettings(); App.render();
  toast(`${icon('check')} All progress erased`);
}
