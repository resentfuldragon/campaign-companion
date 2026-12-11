/* Weekly historical playthrough picks for the Paradox games (data/weekly.js).
   One pick per pool (Europa Universalis, Victoria, Hearts of Iron) changes every Monday.
   Each pool is shuffled once per cycle with a fixed seed, so everyone sees the same pick
   in a given week and a nation doesn't come back until the whole pool has been used. */
'use strict';

const WEEKLY = window.PC_WEEKLY || { eu: [], vic: [], hoi: [] };
const WEEKLY_CATS = [
  { k: 'eu', l: 'Europa Universalis', ic: 'crown' },
  { k: 'vic', l: 'Victoria', ic: 'flag' },
  { k: 'hoi', l: 'Hearts of Iron', ic: 'shield' },
];
const WEEK_EPOCH = Date.UTC(2024, 0, 1); // a Monday
const weeklyUI = { off: 0 };

function weekIndex(d = new Date()) {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - WEEK_EPOCH) / 864e5 / 7);
}
function weekStart(week) { const d = new Date(WEEK_EPOCH + week * 7 * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
function seededRand(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function strHash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function weeklyPool(cat) {
  const all = (WEEKLY[cat] || []).filter((p) => GAME[p.g]);
  const vis = all.filter((p) => !isHidden(p.g));
  return vis.length ? vis : all;
}
const pickLabel = (p, cat) => (p.g === 'imperator' ? 'Imperator' : cat.l);
const natKey = (p) => norm(p.n).replace(/^the /, '');
/* shuffled pool order for one cycle; the same nation (e.g. France in EU4 and EU5)
   never comes up two weeks running, inside a cycle or across the boundary */
function cycleOrder(pool, cat, cycle, prevTail = [null, null]) {
  const n = pool.length;
  const rnd = seededRand(strHash(cat) ^ Math.imul(cycle + 1, 2654435761));
  const idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  // keep the same nation at least 3 weeks apart (prevTail = last two picks of the previous cycle)
  const recent = (i) => [i >= 1 ? natKey(pool[idx[i - 1]]) : prevTail[1], i >= 2 ? natKey(pool[idx[i - 2]]) : prevTail[i === 1 ? 1 : 0]].filter((x) => x != null);
  for (let i = 0; i < n; i++) {
    const bad = recent(i);
    if (!bad.includes(natKey(pool[idx[i]]))) continue;
    const j = idx.findIndex((x, k) => k > i && !bad.includes(natKey(pool[x])));
    if (j > 0) [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}
const orderCache = {};
function cycleOrderAt(pool, cat, cycle) {
  const key = `${cat}|${cycle}|${pool.length}|${pool.map((p) => p.g).join('')}`;
  if (orderCache[key]) return orderCache[key];
  // only the previous cycle's last two picks matter, so walk back a single step
  let tail = [null, null];
  if (cycle > 0 && pool.length > 1) { const prev = cycleOrder(pool, cat, cycle - 1); tail = [natKey(pool[prev[pool.length - 2]]), natKey(pool[prev[pool.length - 1]])]; }
  return (orderCache[key] = cycleOrder(pool, cat, cycle, tail));
}
function weeklyPick(cat, week = weekIndex()) {
  const pool = weeklyPool(cat); const n = pool.length; if (!n) return null;
  const cycle = Math.floor(week / n), pos = ((week % n) + n) % n;
  const order = cycleOrderAt(pool, cat, cycle);
  return Object.assign({ cat, week, key: `${cat}:${week}` }, pool[order[pos]]);
}
function weeklyRun(p) { return S().runs.find((r) => r.weekly === p.key) || null; }
function weekLabel(week) {
  const d = weekStart(week); const e = addDays(d, 6);
  return `${fmtDate(dayKey(d), false)} – ${fmtDate(dayKey(e))}`;
}

function weeklyCard(p, compact = false) {
  const g = GAME[p.g]; const cat = WEEKLY_CATS.find((c) => c.k === p.cat);
  const combo = comboFor(g, p.kw || p.n);
  const left = combo.filter((a) => !isUnlocked(g.id, a.id));
  const run = weeklyRun(p);
  const btn = run
    ? `<a class="btn sm" href="#/run/${run.id}">${icon('film', 'sm')} Open playthrough</a>${statusPill(RUN_S[run.status])}`
    : `<button class="btn primary sm" data-action="weekly-start" data-cat="${p.cat}" data-week="${p.week}">${icon('plus', 'sm')} Start this playthrough</button>`;
  if (compact) {
    return `<div class="panel weekly-card compact" style="--h:${g.hue}" data-action="weekly-open" data-cat="${p.cat}" data-week="${p.week}" tabindex="0">
      <div class="wk-art" style="background-image:url('${g.heroImg}')"></div>
      <div class="wk-in"><div class="wk-k">${icon(cat.ic, 'sm')} ${esc(g.short)}</div><div class="wk-n ellipsis">${esc(p.n)}</div><div class="small dim ellipsis">${esc(p.t)}</div></div>
      ${run ? statusPill(RUN_S[run.status]) : `<span class="chip">${icon('right', 'sm')}</span>`}
    </div>`;
  }
  return `<div class="panel weekly-card" style="--h:${g.hue}">
    <div class="wk-art" style="background-image:url('${g.heroImg}')"></div>
    <div class="wk-in">
      <div class="row" style="gap:8px"><span class="chip">${icon(cat.ic, 'sm')} ${esc(pickLabel(p, cat))}</span><a class="chip" href="#/game/${g.id}">${esc(g.short)}</a><span class="spacer"></span><span class="small dim">${icon('calendar', 'sm')} ${esc(p.start)}</span></div>
      <h3 class="wk-n">${esc(p.n)}</h3>
      <div class="wk-t">${esc(p.t)}</div>
      <p class="muted small" style="margin:8px 0 12px">${esc(p.p)}</p>
      <div class="wk-h">Historical goals</div>
      <ul class="wk-list">${(p.goals || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${(p.rules || []).length ? `<div class="wk-h">House rules</div><ul class="wk-list rules">${p.rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${combo.length ? `<div class="suggest small" style="margin:10px 0 0">${icon('sparkle', 'sm')} ${plural(combo.length, 'achievement')} ${combo.length === 1 ? 'mentions' : 'mention'} ${esc(p.n)}${left.length !== combo.length ? ` · ${left.length} still locked` : ''}</div>` : ''}
      <div class="row wrap" style="gap:8px;margin-top:14px">${btn}</div>
    </div>
  </div>`;
}

function weeklySection() {
  const week = weekIndex() + weeklyUI.off;
  const picks = WEEKLY_CATS.map((c) => weeklyPick(c.k, week)).filter(Boolean);
  if (!picks.length) return '';
  const when = weeklyUI.off === 0 ? 'This week' : weeklyUI.off === 1 ? 'Next week' : weeklyUI.off === -1 ? 'Last week' : weeklyUI.off > 0 ? `In ${weeklyUI.off} weeks` : `${-weeklyUI.off} weeks ago`;
  return `<div class="section-t">${icon('sparkle', 'sm')} Weekly historical playthroughs</div>
    <div class="row wrap weekly-nav" style="gap:8px;margin:-4px 2px 12px">
      <button class="icon-btn sm" data-action="weekly-nav" data-d="-1" title="Previous week">${icon('left', 'sm')}</button>
      <b>${when}</b><span class="dim small">${weekLabel(week)}</span>
      <button class="icon-btn sm" data-action="weekly-nav" data-d="1" title="Next week">${icon('right', 'sm')}</button>
      ${weeklyUI.off ? `<button class="btn ghost sm" data-action="weekly-nav" data-d="0">Back to this week</button>` : ''}
      <span class="spacer"></span><span class="tiny dim">A new nation for each series every Monday. No backwaters.</span>
    </div>
    <div class="weekly-grid">${picks.map((p) => weeklyCard(p)).join('')}</div>`;
}
function weeklyStrip() {
  const picks = WEEKLY_CATS.map((c) => weeklyPick(c.k)).filter(Boolean);
  if (!picks.length) return '';
  return `<div class="row" style="margin:0 2px 10px;gap:8px"><b class="small">${icon('sparkle', 'sm')} This week's historical picks</b><span class="dim small">${weekLabel(weekIndex())}</span></div>
    <div class="weekly-grid compact" style="margin-bottom:18px">${picks.map((p) => weeklyCard(p, true)).join('')}</div>`;
}
function weeklyStart(cat, week) {
  const p = weeklyPick(cat, week); if (!p) return;
  const notes = [`Weekly pick for the week of ${weekLabel(week)}.`, '', p.p, '', 'Historical goals:', ...(p.goals || []).map((x) => `- ${x}`)].join('\n');
  runModal(null, { game: p.g, status: 'planned', title: p.t, nation: p.n, ingameStart: p.start, rules: (p.rules || []).join('; '), tags: ['weekly-pick'], notes, weekly: p.key });
}
function weeklyModal(cat, week) {
  const p = weeklyPick(cat, week); if (!p) return;
  openModal({ title: `${esc(pickLabel(weeklyPick(cat, week) || {}, WEEKLY_CATS.find((c) => c.k === cat)))} · ${weekLabel(week)}`, body: weeklyCard(p), cls: 'weekly-modal' });
}
Object.assign(ACTIONS_EXTRA, {
  'weekly-nav': (el) => { const d = +el.dataset.d; weeklyUI.off = d === 0 ? 0 : weeklyUI.off + d; App.render(); },
  'weekly-start': (el) => { closeModal(); weeklyStart(el.dataset.cat, +el.dataset.week); },
  'weekly-open': (el) => weeklyModal(el.dataset.cat, +el.dataset.week),
});
