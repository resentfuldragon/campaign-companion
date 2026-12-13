/* Playthrough ideas: three random picks from the whole library, reshuffled whenever you like.
   The right-hand card is always a Paradox game. The bank holds the hand-written ideas
   (data/weekly.js for the Paradox games, data/picks.js for everything else) plus one idea for
   every campaign and historical battle the app tracks as a mission.
   A game is drawn first and then an idea for it, so games with long campaign lists don't crowd out the rest. */
'use strict';

const WEEKLY = window.PC_WEEKLY || {};
const PICKS_EXTRA = window.PC_PICKS || [];
const PICK_GOALS = {
  campaign: ['Win the campaign', 'Lose no more than one major battle along the way', 'Write a journal entry for every turning point'],
  battle: ['Win the battle', 'Do better than the historical result', 'Keep your losses below the enemy\'s'],
  conquest: ['Conquer the whole map', 'Never lose ground you have taken'],
  mission: (n) => [`Finish all ${n} missions in order`, 'Get the best rating you can in each', 'No restarts after a defeat'],
};
const PICK_RULES = ['No reloading after a defeat'];
const HISTORICAL_FAMILIES = new Set(['paradox', 'totalwar']);
/* words that match too many achievements to be useful when looking for related ones */
const KW_STOP = new Set(['battle', 'battles', 'campaign', 'campaigns', 'operation', 'operations', 'the', 'of', 'and', 'base', 'game', 'mission', 'missions', 'scenario', 'scenarios', 'war', 'wars', 'front', 'historical', 'grand', 'army', 'general', 'st', 'nd', 'rd', 'th']);
const pickKw = (s) => norm(s || '').split(/[^a-z0-9']+/).filter((w) => w.length >= 3 && !KW_STOP.has(w) && !/^\d+$/.test(w)).join(' ');

let pickBankCache = null, pickMapCache = null;
function pickBank() {
  if (pickBankCache) return pickBankCache;
  const out = [];
  const keyOf = (p) => ['h', p.g, norm(p.n || ''), norm(p.t || '')].join('|');
  for (const cat of Object.keys(WEEKLY)) for (const p of WEEKLY[cat]) if (GAME[p.g]) out.push(Object.assign({ key: keyOf(p) }, p));
  for (const p of PICKS_EXTRA) if (GAME[p.g]) out.push(Object.assign({ key: keyOf(p) }, p));
  for (const g of GAMES) for (const grp of g.mgroups) {
    if (grp.nr) continue;
    const items = g.mlist.filter((m) => m.group === grp.id && !m.c);
    if (!items.length) continue;
    if (grp.k === 'mission') {
      out.push({ key: `m|${g.id}|${grp.id}`, g: g.id, n: grp.n, kw: pickKw(grp.n), t: g.title, p: grp.d || '', goals: PICK_GOALS.mission(items.length), rules: PICK_RULES, gen: 1 });
      continue;
    }
    if (!PICK_GOALS[grp.k]) continue;
    for (const m of items) {
      const sub = [grp.n !== m.name ? grp.n : null, m.side ? `as ${m.side}` : null].filter(Boolean).join(' · ');
      out.push({ key: `m|${g.id}|${m.id}`, g: g.id, n: m.name, kw: pickKw(m.name), t: sub || g.title, p: m.desc || grp.d || '', goals: PICK_GOALS[grp.k], rules: PICK_RULES, gen: 1, mid: m.id, side: m.side });
    }
  }
  pickMapCache = Object.fromEntries(out.map((p) => [p.key, p]));
  return (pickBankCache = out);
}
const pickByKey = (k) => (pickBank(), pickMapCache[k] || null);
const isPdxPick = (p) => GAME[p.g].family === 'paradox';
const slotWantsPdx = (i) => i === 2;

/* draw an idea for a slot: a random game first (avoiding games already on screen), then a random idea for it */
function drawPick(slot, avoidKeys, avoidGames) {
  const cands = pickBank().filter((p) => !isHidden(p.g) && isPdxPick(p) === slotWantsPdx(slot));
  if (!cands.length) return null;
  const games = [...new Set(cands.map((p) => p.g))];
  let pool = games.filter((g) => !avoidGames.has(g)); if (!pool.length) pool = games;
  const g = pool[Math.floor(Math.random() * pool.length)];
  let ideas = cands.filter((p) => p.g === g && !avoidKeys.has(p.key)); if (!ideas.length) ideas = cands.filter((p) => p.g === g);
  return ideas[Math.floor(Math.random() * ideas.length)];
}
function currentPicks() {
  const st = S().settings;
  const keys = Array.isArray(st.picks) ? st.picks.slice(0, 3) : [];
  let changed = keys.length !== 3;
  const out = [];
  for (let i = 0; i < 3; i++) {
    let p = keys[i] ? pickByKey(keys[i]) : null;
    if (!p || isHidden(p.g) || isPdxPick(p) !== slotWantsPdx(i)) {
      p = drawPick(i, new Set(keys), new Set(out.filter(Boolean).map((x) => x.g)));
      changed = true;
    }
    out.push(p);
  }
  if (changed) { st.picks = out.map((p) => p && p.key); Store.touch(); }
  return out;
}
/* new ideas for every slot (or one slot), never repeating what you've just seen */
function shufflePicks(slot = null) {
  const st = S().settings;
  const cur = currentPicks();
  const seen = new Set(Array.isArray(st.pickSeen) ? st.pickSeen : []);
  cur.forEach((p) => p && seen.add(p.key));
  const next = cur.slice();
  for (const i of (slot === null ? [0, 1, 2] : [slot])) {
    const avoidGames = new Set(next.filter((p, j) => p && j !== i).map((p) => p.g));
    if (cur[i]) avoidGames.add(cur[i].g);
    next[i] = drawPick(i, seen, avoidGames) || next[i];
  }
  st.picks = next.map((p) => p && p.key);
  st.pickSeen = [...seen].slice(-80);
  Store.touch();
}
function pickRun(p) { return S().runs.find((r) => r.pick === p.key) || null; }

function pickCard(p, slot, compact = false) {
  const g = GAME[p.g];
  const combo = p.gen && !p.kw ? [] : comboFor(g, p.kw || p.n);
  const left = combo.filter((a) => !isUnlocked(g.id, a.id));
  const run = pickRun(p);
  const fam = `${icon(FAMILY_IC[g.family] || 'shield', 'sm')} ${esc(g.family === 'paradox' ? 'Paradox' : FAMILY_L[g.family])}`;
  const reroll = `<button class="icon-btn sm" data-action="picks-shuffle" data-slot="${slot}" title="Another idea for this card">${icon('shuffle', 'sm')}</button>`;
  const btn = run
    ? `<a class="btn sm" href="#/run/${run.id}">${icon('film', 'sm')} Open playthrough</a>${statusPill(RUN_S[run.status])}`
    : `<button class="btn primary sm" data-action="pick-start" data-key="${esc(p.key)}">${icon('plus', 'sm')} Start this playthrough</button>`;
  if (compact) {
    return `<div class="panel weekly-card compact" style="--h:${g.hue}" data-action="pick-open" data-key="${esc(p.key)}" tabindex="0">
      <div class="wk-art" style="background-image:url('${g.heroImg}')"></div>
      <div class="wk-in"><div class="wk-k">${icon(FAMILY_IC[g.family] || 'shield', 'sm')} ${esc(g.short)}</div><div class="wk-n ellipsis">${esc(p.n)}</div><div class="small dim ellipsis">${esc(p.t)}</div></div>
      ${run ? statusPill(RUN_S[run.status]) : `<span class="chip">${icon('right', 'sm')}</span>`}
    </div>`;
  }
  const heading = p.gl || (p.gen || !HISTORICAL_FAMILIES.has(g.family) ? 'Goals' : 'Historical goals');
  return `<div class="panel weekly-card" style="--h:${g.hue}">
    <div class="wk-art" style="background-image:url('${g.heroImg}')"></div>
    <div class="wk-in">
      <div class="row" style="gap:8px"><span class="chip">${fam}</span><a class="chip" href="#/game/${g.id}${p.gen ? '/missions' : ''}">${esc(g.short)}</a><span class="spacer"></span>${p.start ? `<span class="small dim">${icon('calendar', 'sm')} ${esc(p.start)}</span>` : ''}${slot !== null ? reroll : ''}</div>
      <h3 class="wk-n">${esc(p.n)}</h3>
      <div class="wk-t">${esc(p.t)}</div>
      ${p.p ? `<p class="muted small" style="margin:8px 0 12px">${esc(p.p)}</p>` : '<div style="height:10px"></div>'}
      <div class="wk-h">${esc(heading)}</div>
      <ul class="wk-list">${(p.goals || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${(p.rules || []).length ? `<div class="wk-h">House rules</div><ul class="wk-list rules">${p.rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${combo.length ? `<div class="suggest small" style="margin:10px 0 0">${icon('sparkle', 'sm')} ${plural(combo.length, 'achievement')} ${combo.length === 1 ? 'mentions' : 'mention'} ${esc(p.n)}${left.length !== combo.length ? ` · ${left.length} still locked` : ''}</div>` : ''}
      <div class="row wrap" style="gap:8px;margin-top:14px">${btn}</div>
    </div>
  </div>`;
}

function picksSection() {
  const picks = currentPicks();
  if (!picks.some(Boolean)) return '';
  const n = pickBank().filter((p) => !isHidden(p.g)).length;
  return `<div class="section-t">${icon('sparkle', 'sm')} Playthrough ideas</div>
    <div class="row wrap weekly-nav" style="gap:8px;margin:-4px 2px 12px">
      <button class="btn sm" data-action="picks-shuffle">${icon('shuffle', 'sm')} Shuffle</button>
      <span class="dim small">${fmtNum(n)} ideas from your whole library. The right-hand card is always a Paradox game.</span>
    </div>
    <div class="weekly-grid">${picks.map((p, i) => (p ? pickCard(p, i) : '')).join('')}</div>`;
}
function picksStrip() {
  const picks = currentPicks().filter(Boolean);
  if (!picks.length) return '';
  return `<div class="row" style="margin:0 2px 10px;gap:8px"><b class="small">${icon('sparkle', 'sm')} Playthrough ideas</b><button class="btn ghost sm" data-action="picks-shuffle">${icon('shuffle', 'sm')} Shuffle</button></div>
    <div class="weekly-grid compact" style="margin-bottom:18px">${picks.map((p) => pickCard(p, null, true)).join('')}</div>`;
}
function pickStart(key) {
  const p = pickByKey(key); if (!p) return;
  const notes = [p.p, p.p ? '' : null, 'Goals:', ...(p.goals || []).map((x) => `- ${x}`)].filter((x) => x !== null).join('\n');
  runModal(null, {
    game: p.g, status: 'planned', title: p.gen ? p.n : p.t, nation: p.gen ? (p.side || '') : p.n, ingameStart: p.start || '',
    rules: (p.rules || []).join('; '), tags: ['idea'], notes, pick: key, targets: p.mid ? ['m:' + p.mid] : [], mission: p.mid || null,
  });
}
function pickModal(key) {
  const p = pickByKey(key); if (!p) return;
  openModal({ title: esc(GAME[p.g].title), body: pickCard(p, null), cls: 'weekly-modal' });
}
Object.assign(ACTIONS_EXTRA, {
  'picks-shuffle': (el) => { shufflePicks(el.dataset.slot !== undefined ? +el.dataset.slot : null); App.render(); },
  'pick-start': (el) => { closeModal(); pickStart(el.dataset.key); },
  'pick-open': (el) => pickModal(el.dataset.key),
});
