/* Library: every supported game as a frosted cover card. */
'use strict';

const libUI = { family: 'all', sort: 'progress', showHidden: false, rotOnly: false };
function rotBtn(g) {
  const on = inRotation(g.id);
  return `<button class="rot-btn ${on ? 'on' : ''}" data-action="toggle-rot" data-g="${g.id}" title="${on ? 'In your rotation (click to remove)' : 'Add to your rotation'}">${icon(on ? 'check' : 'plus', 'sm')}</button>`;
}

/* the headline percentage used for sorting: missions only for wargames without achievements,
   the average of both slots for wargames that have both, achievements for everything else */
function cardPct(g) {
  if (!g.hasMis) return gameStats(g).pct;
  const m = missionStats(g).pct;
  return g.official ? (gameStats(g).pct + m) / 2 : m;
}
function gameCard(g) {
  const s = gameStats(g);
  const ms = g.hasMis ? missionStats(g) : null;
  const hidden = isHidden(g.id);
  const showAch = !ms || g.official || s.total;
  const complete = (!showAch || (s.total && s.unlocked === s.total)) && (!ms || (ms.total && ms.done === ms.total));
  const badge = !g.official ? (g.hasMis && !gameList(g).length ? `<span class="chip badge" style="background:rgba(10,12,40,.6);color:#fff">${icon('target', 'sm')} Missions</span>` : '<span class="chip badge" style="background:rgba(10,12,40,.6);color:#fff">Unofficial goals</span>') : '';
  return `<a class="game-card ${hidden ? 'dimmed' : ''} ${inRotation(g.id) ? 'rot' : ''}" href="#/game/${g.id}" style="--h:${g.hue}" title="${esc(g.title)}">
    <img src="${g.cover}" alt="" loading="lazy" decoding="async">
    ${badge}
    ${rotBtn(g)}
    ${complete ? `<span class="done" title="100% complete">${icon('trophy', 'sm')}</span>` : ''}
    <div class="glass-foot">
      <div class="gt ellipsis">${esc(g.title)}</div>
      ${showAch ? `<div class="gs"><span class="num">${ms ? icon('trophy', 'sm') + ' ' : ''}${s.unlocked} / ${s.total}</span><span class="num">${s.pct}%</span></div>
      ${progressBar(s.pct, 'thin')}` : ''}
      ${ms ? `<div class="gs"><span class="num">${icon('target', 'sm')} ${ms.itemsDone} / ${ms.items}</span><span class="num">${ms.pct}%</span></div>
      ${progressBar(ms.pct, 'thin blue')}` : ''}
    </div>
  </a>`;
}

function viewLibrary() {
  const sorters = {
    progress: (a, b) => cardPct(b) - cardPct(a) || a.title.localeCompare(b.title),
    name: (a, b) => a.title.localeCompare(b.title),
    year: (a, b) => b.year - a.year,
    count: (a, b) => b.list.length + b.mlist.length - a.list.length - a.mlist.length,
  };
  const rotN = S().settings.rotation.filter((x) => GAME[x]).length;
  if (!rotN) libUI.rotOnly = false;
  const list = GAMES.filter((g) => (libUI.family === 'all' || g.family === libUI.family) && (libUI.showHidden || !isHidden(g.id)) && (!libUI.rotOnly || inRotation(g.id))).sort(sorters[libUI.sort]);
  const fam = (f, label, ic, series = null) => {
    const games = list.filter((g) => g.family === f && (!series || g.series === series));
    if (!games.length) return '';
    const done = games.reduce((a, g) => a + gameStats(g).unlocked, 0), tot = games.reduce((a, g) => a + g.list.length, 0);
    const mDone = games.reduce((a, g) => a + (g.hasMis ? missionStats(g).itemsDone : 0), 0), mTot = games.reduce((a, g) => a + (g.hasMis ? missionStats(g).items : 0), 0);
    const parts = [plural(games.length, 'game')];
    if (tot) parts.push(`${fmtNum(done)}/${fmtNum(tot)}${mTot ? ' achievements' : ''}`);
    if (mTot) parts.push(`${fmtNum(mDone)}/${fmtNum(mTot)} missions`);
    return `<div class="section-t">${icon(ic, 'sm')} ${label} <span style="letter-spacing:0;text-transform:none;font-weight:500">· ${parts.join(' · ')}</span></div>
      <div class="lib-grid">${games.map(gameCard).join('')}</div>`;
  };
  const hiddenCount = S().settings.hidden.length;
  return `<div class="page-enter">
    <div class="page-head">
      <div><h1>Library</h1><p>${GAMES.length} games · ${fmtNum(GAMES.reduce((a, g) => a + g.list.length, 0))} achievements and challenges · ${fmtNum(GAMES.reduce((a, g) => a + g.mlist.length, 0))} missions, all stored offline</p></div>
      <div class="tools">
        <div class="seg">${[['all', 'All'], ['paradox', 'Paradox'], ['totalwar', 'Total War'], ['wargame', 'Wargames'], ['strategy', 'Strategy'], ['sandbox', 'Sandbox']].map(([k, l]) => `<button data-lib-fam="${k}" class="${libUI.family === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <select class="select pill" id="libSort">${[['progress', 'Sort: Progress'], ['name', 'Sort: Name'], ['year', 'Sort: Newest'], ['count', 'Sort: Most content']].map(([k, l]) => `<option value="${k}" ${libUI.sort === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn sm ${libUI.rotOnly ? '' : 'ghost'}" id="libRot" title="${rotN ? 'Show only the games in your rotation' : 'Tick games with the + on each cover to build your rotation'}" ${rotN ? '' : 'disabled'}>${icon('check', 'sm')} In rotation · <span id="libRotN">${rotN}</span></button>
        ${hiddenCount ? `<button class="btn sm ${libUI.showHidden ? '' : 'ghost'}" id="libHidden">${icon(libUI.showHidden ? 'eye' : 'eyeoff', 'sm')} ${hiddenCount} hidden</button>` : ''}
      </div>
    </div>
    ${fam('paradox', 'Paradox Interactive', 'crown')}
    ${fam('totalwar', 'Total War · Historical', 'shield')}
    ${fam('wargame', 'Wargames · Eugen Systems', 'target', 'eugen')}
    ${fam('wargame', 'Wargames · Graviteam Tactics', 'target', 'graviteam')}
    ${fam('wargame', 'Wargames · Gates of Hell', 'target', 'goh')}
    ${fam('wargame', 'Wargames · Combat Mission', 'target', 'cm')}
    ${fam('wargame', 'Wargames · Strategic Command', 'target', 'sc')}
    ${fam('wargame', 'Wargames · More', 'target', 'more')}
    ${fam('strategy', 'Strategy · Civilization', 'globe', 'civ')}
    ${fam('strategy', 'Strategy · Historical 4X', 'globe', 'hist')}
    ${fam('sandbox', 'Sandbox · Mount & Blade', 'castle', 'mb')}
    ${fam('sandbox', 'Sandbox · Colony & city builders', 'castle', 'colony')}
    ${!list.length ? `<div class="empty">${icon('library')}<h4>Nothing to show</h4><p>${libUI.rotOnly ? 'None of the games in your rotation are in this filter.' : 'All games in this filter are hidden. Show them again from Settings.'}</p></div>` : ''}
  </div>`;
}

document.addEventListener('click', (e) => {
  const f = e.target.closest && e.target.closest('[data-lib-fam]');
  if (f) { libUI.family = f.dataset.libFam; App.render(); }
  if (e.target.closest && e.target.closest('#libHidden')) { libUI.showHidden = !libUI.showHidden; App.render(); }
  if (e.target.closest && e.target.closest('#libRot')) { libUI.rotOnly = !libUI.rotOnly; App.render(); }
});
document.addEventListener('change', (e) => { if (e.target.id === 'libSort') { libUI.sort = e.target.value; App.render(); } });
