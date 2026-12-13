/* Game catalogue (baked-in data) + the user's saved progress. */
'use strict';

/* ------------------------------------------------------------------ catalogue */
const DATA = window.PC_DATA || { games: [] };
const GAMES = DATA.games;
const GAME = {};
const FAMILY_L = { paradox: 'Paradox Interactive', totalwar: 'Total War', wargame: 'Wargames', strategy: 'Strategy', sandbox: 'Sandbox' };
const FAMILY_IC = { paradox: 'crown', totalwar: 'shield', wargame: 'target', strategy: 'globe', sandbox: 'castle' };
const SERIES_L = { eugen: 'Eugen Systems', cm: 'Combat Mission', goh: 'Gates of Hell', graviteam: 'Graviteam Tactics', sc: 'Strategic Command', ultimate: 'Ultimate General & Admiral', naval: 'Naval wargames', civ: 'Civilization', hist: 'Historical strategy', mb: 'Mount & Blade', colony: 'Colony & city builders', space: 'Space sandbox' };
const MKIND_L = { campaign: 'Campaign', mission: 'Mission', battle: 'Battle', skirmish: 'Skirmish', conquest: 'Conquest', tutorial: 'Tutorial', custom: 'Custom' };
for (const g of GAMES) {
  g.official = g.official !== false;
  g.list = g.ach.map((r) => ({ id: r[0], name: r[1], desc: r[2], pct: r[3], icon: r[4], group: r[5], hidden: !!r[6] }));
  g.byId = Object.fromEntries(g.list.map((a) => [a.id, a]));
  g.groupName = Object.fromEntries((g.groups || []).map((x) => [x.id, x.name]));
  g.cover = `assets/covers/${g.appid}_capsule.jpg`;
  g.heroImg = `assets/covers/${g.appid}_hero.jpg`;
  g.family_l = g.series === 'more' ? g.dev : SERIES_L[g.series] || FAMILY_L[g.family];
  g.mgroups = g.mgroups || [];
  g.mGroup = Object.fromEntries(g.mgroups.map((x) => [x.id, x]));
  g.mlist = (g.mis || []).map((r) => ({ id: r[0], name: r[1], desc: r[2], group: r[3], side: r[4] || null, c: r[5] || null, dlc: r[6] || null }));
  g.mById = Object.fromEntries(g.mlist.map((m) => [m.id, m]));
  g.hasMis = g.mlist.length > 0;
  GAME[g.id] = g;
}
const achIcon = (g, a) => (a && a.icon ? `assets/ach/${g.appid}/${a.icon}` : null);
function achThumb(g, a, cls = '') {
  const src = achIcon(g, a);
  if (src) return `<img class="${cls}" src="${src}" alt="" loading="lazy" decoding="async">`;
  const ic = a && a.custom ? 'pen' : a && a.mis ? 'target' : g.family === 'totalwar' ? 'swords' : FAMILY_IC[g.family] || 'swords';
  return `<div class="ph ${cls}" style="--h:${g.hue}">${icon(ic)}</div>`;
}

const RUN_STATUS = [
  { k: 'idea', l: 'Idea', c: '#a5b4fc' },
  { k: 'planned', l: 'Planned', c: '#7dd3fc' },
  { k: 'active', l: 'In progress', c: '#d08bff' },
  { k: 'paused', l: 'On hold', c: '#fbbf24' },
  { k: 'done', l: 'Finished', c: '#4ade80' },
  { k: 'dropped', l: 'Abandoned', c: '#fb7185' },
];
const RUN_S = Object.fromEntries(RUN_STATUS.map((s) => [s.k, s]));
const EP_STATUS = [
  { k: 'planned', l: 'Planned', c: '#a5b4fc' },
  { k: 'recorded', l: 'Recorded', c: '#7dd3fc' },
  { k: 'edited', l: 'Edited', c: '#d08bff' },
  { k: 'scheduled', l: 'Scheduled', c: '#fbbf24' },
  { k: 'published', l: 'Published', c: '#4ade80' },
];
const EP_S = Object.fromEntries(EP_STATUS.map((s) => [s.k, s]));
const J_KINDS = [
  { k: 'note', l: 'Note', c: '#a5b4fc' },
  { k: 'milestone', l: 'Milestone', c: '#4ade80' },
  { k: 'war', l: 'War', c: '#fb7185' },
  { k: 'setback', l: 'Setback', c: '#fbbf24' },
  { k: 'idea', l: 'Content idea', c: '#f0abfc' },
];
const J_K = Object.fromEntries(J_KINDS.map((s) => [s.k, s]));
const statusPill = (s) => (s ? `<span class="status" style="--c:${s.c}">${esc(s.l)}</span>` : '');

/* ---------------------------------------------------------------- state */
const STORAGE_KEY = 'campaign-companion/v1';
function defaultState() {
  return {
    v: 1, created: today(),
    profile: { name: 'Commander', handle: '@yourchannel', avatar: '🎖️' },
    settings: { theme: 'nebula', blur: 26, motion: true, flat: false, hidden: [], rotation: [], showExtraDlc: false, gameArt: true, runView: 'board' },
    ach: {}, custom: {}, dlcOwned: {}, notes: {}, runs: [], misFold: {},
    mis: {}, customMis: {},
  };
}
function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const out = Object.assign(d, s);
  out.profile = Object.assign(defaultState().profile, s.profile || {});
  out.settings = Object.assign(defaultState().settings, s.settings || {});
  for (const k of ['ach', 'custom', 'dlcOwned', 'notes', 'mis', 'customMis', 'misFold']) if (!out[k] || typeof out[k] !== 'object') out[k] = {};
  if (!Array.isArray(out.settings.rotation)) out.settings.rotation = [];
  if (!Array.isArray(out.runs)) out.runs = [];
  for (const r of out.runs) { r.targets = r.targets || []; r.episodes = r.episodes || []; r.journal = r.journal || []; r.tags = r.tags || []; }
  return out;
}

const Store = {
  state: defaultState(),
  backend: 'browser',
  info: null,
  listeners: [],
  async init() {
    let raw = null;
    try {
      if (window.companion && window.companion.load) {
        this.backend = 'desktop';
        raw = await window.companion.load();
        this.info = await window.companion.info();
      } else {
        raw = localStorage.getItem(STORAGE_KEY);
      }
    } catch (e) { console.error(e); this.loadError = String(e); }
    try { this.state = migrate(raw ? JSON.parse(raw) : null); }
    catch (e) { console.error('bad save', e); this.state = defaultState(); this.loadError = 'Your save file could not be read, so a fresh one was started. A backup copy was kept.'; }
  },
  serialize() { return JSON.stringify(this.state, null, 1); },
  _dirty: false,
  touch() {
    this._dirty = true;
    const dot = document.getElementById('saveDot');
    if (dot) { dot.className = 'save-dot pending'; dot.title = 'Saving…'; }
    this._flush();
  },
  _flush: debounce(async function () { await Store.flushNow(); }, 450),
  async flushNow() {
    if (!this._dirty) return;
    this._dirty = false;
    const dot = document.getElementById('saveDot');
    try {
      const json = this.serialize();
      if (this.backend === 'desktop') await window.companion.save(json);
      else localStorage.setItem(STORAGE_KEY, json);
      if (dot) { dot.className = 'save-dot'; dot.title = 'All changes saved'; }
    } catch (e) {
      console.error(e);
      if (dot) { dot.className = 'save-dot err'; dot.title = 'Could not save: ' + e; }
      toast(`${icon('info')} Couldn't save your changes. Export a backup from Settings.`);
    }
  },
  replace(newState) { this.state = migrate(newState); this.touch(); },
};
window.addEventListener('beforeunload', () => { if (Store._dirty && Store.backend === 'browser') { try { localStorage.setItem(STORAGE_KEY, Store.serialize()); } catch (e) {} } });

/* ------------------------------------------------------- achievement state */
const S = () => Store.state;
function aState(gid, aid) { const m = S().ach[gid]; return (m && m[aid]) || null; }
function isUnlocked(gid, aid) { const s = aState(gid, aid); return !!(s && s.u); }
function isPlanned(gid, aid) { const s = aState(gid, aid); return !!(s && s.p); }
function patchA(gid, aid, patch) {
  const m = (S().ach[gid] = S().ach[gid] || {});
  const cur = Object.assign({}, m[aid] || {}, patch);
  for (const k of Object.keys(cur)) if (cur[k] === null || cur[k] === undefined || cur[k] === '' || cur[k] === false || cur[k] === 0) delete cur[k];
  if (Object.keys(cur).length) m[aid] = cur; else delete m[aid];
  Store.touch();
}
function setUnlocked(gid, aid, on, date = today(), run = null) {
  if (on) patchA(gid, aid, { u: 1, d: date, pt: run || (aState(gid, aid) || {}).pt });
  else patchA(gid, aid, { u: 0, d: null });
}

/* Full list for a game = official/curated list + the user's custom goals */
function gameList(g) {
  const custom = (S().custom[g.id] || []).map((c) => ({ id: c.id, name: c.name, desc: c.desc || '', pct: null, icon: null, group: 'custom', custom: true }));
  return custom.length ? g.list.concat(custom) : g.list;
}
function findAch(g, aid) { return g.byId[aid] || gameList(g).find((a) => a.id === aid); }

function gameStats(g) {
  const m = S().ach[g.id] || {};
  let unlocked = 0, planned = 0, rarest = null;
  for (const a of g.list) {
    const s = m[a.id];
    if (s && s.u) { unlocked++; if (a.pct != null && (!rarest || a.pct < rarest.pct)) rarest = a; }
    if (s && s.p && !(s && s.u)) planned++;
  }
  const custom = S().custom[g.id] || [];
  const customDone = custom.filter((c) => m[c.id] && m[c.id].u).length;
  return { total: g.list.length, unlocked, planned, pct: pct(unlocked, g.list.length), rarest, customTotal: custom.length, customDone };
}
function totals() {
  let unlocked = 0, total = 0, games = 0;
  for (const g of GAMES) {
    if (!g.official || isHidden(g.id)) continue;
    const s = gameStats(g); unlocked += s.unlocked; total += s.total; games++;
  }
  return { unlocked, total, games, pct: total ? (unlocked / total) * 100 : 0 };
}
/* every dated unlock, newest first */
function unlockEvents() {
  const out = [];
  for (const g of GAMES) {
    const m = S().ach[g.id]; if (!m) continue;
    for (const [aid, s] of Object.entries(m)) if (s.u) { const a = findAch(g, aid); if (a) out.push({ g, a, d: s.d || null }); }
  }
  return out.sort((x, y) => (y.d || '').localeCompare(x.d || ''));
}
const isHidden = (gid) => S().settings.hidden.includes(gid);
/* rotation: the games the user currently has installed. Empty means "no rotation set", so everything counts. */
const rotationOn = () => (S().settings.rotation || []).some((gid) => GAME[gid]);
const inRotation = (gid) => (S().settings.rotation || []).includes(gid);
function setRotation(gid, on) {
  const set = new Set(S().settings.rotation || []);
  if (on) set.add(gid); else set.delete(gid);
  S().settings.rotation = [...set]; Store.touch();
}

/* --------------------------------------------------------------- missions
   Kept apart from achievements: S().mis[gid][mid] = { u done, d date, p planned,
   pt playthrough, n notes, r result, df difficulty, c count (counter missions) } */
const M_RESULTS = ['', 'Decisive victory', 'Major victory', 'Minor victory', 'Draw', 'Minor defeat', 'Major defeat', 'Decisive defeat'];
function mState(gid, mid) { const m = S().mis[gid]; return (m && m[mid]) || null; }
function missionList(g) {
  const custom = (S().customMis[g.id] || []).map((c) => ({ id: c.id, name: c.name, desc: c.desc || '', group: 'custom', side: c.side || null, c: c.c || null, custom: true }));
  return custom.length ? g.mlist.concat(custom) : g.mlist;
}
function findMis(g, mid) { return g.mById[mid] || missionList(g).find((m) => m.id === mid); }
function misCount(gid, m) { const s = mState(gid, m.id) || {}; return m.c ? clamp(s.c || 0, 0, 99999) : (s.u ? 1 : 0); }
function isMDone(gid, mid) {
  const s = mState(gid, mid); if (!s) return false;
  const g = GAME[gid]; const m = g && findMis(g, mid);
  if (m && m.c) return (s.c || 0) >= m.c;
  return !!s.u;
}
function isMPlanned(gid, mid) { const s = mState(gid, mid); return !!(s && s.p); }
function patchM(gid, mid, patch) {
  const m = (S().mis[gid] = S().mis[gid] || {});
  const cur = Object.assign({}, m[mid] || {}, patch);
  for (const k of Object.keys(cur)) if (cur[k] === null || cur[k] === undefined || cur[k] === '' || cur[k] === false || cur[k] === 0) delete cur[k];
  if (Object.keys(cur).length) m[mid] = cur; else delete m[mid];
  syncMissionRun(gid, mid);
  Store.touch();
}

/* Campaigns and playthroughs stay in step. Finishing a campaign files it under Playthroughs as a finished
   playthrough with its completion date; starting one creates a current playthrough; finishing that playthrough
   ticks the campaign. Only whole campaigns do this, not single battles or missions. */
const misMakesRun = (g, m) => { const grp = g && m && g.mGroup[m.group]; return !!grp && grp.k === 'campaign' && !grp.nr && !m.c && !m.custom; };
function linkedRun(gid, mid) {
  const s = mState(gid, mid) || {};
  const r = s.pt ? runById(s.pt) : null;
  return r && r.game === gid ? r : null;
}
function syncMissionRun(gid, mid) {
  const g = GAME[gid]; const m = g && findMis(g, mid);
  if (!misMakesRun(g, m)) return;
  const s = mState(gid, mid) || {};
  const r = linkedRun(gid, mid);
  const own = r && r.mission === mid;
  if (isMDone(gid, mid)) {
    if (!r) {
      const run = newRun({ game: gid, title: m.name, nation: m.side || '', status: 'done', finished: s.d || null, mission: mid, auto: true,
        targets: ['m:' + mid], tags: ['campaign'], ironman: false });
      S().mis[gid][mid].pt = run.id;
    } else if (own && r.status !== 'done') { r.status = 'done'; r.finished = s.d || today(); }
    else if (own && r.auto && (s.d || null) !== r.finished) r.finished = s.d || null;
  } else if (own && r.status === 'done') {
    if (r.auto && !r.episodes.length && !r.journal.length && !r.notes) {
      S().runs = S().runs.filter((x) => x !== r);
      if (S().mis[gid] && S().mis[gid][mid]) { delete S().mis[gid][mid].pt; if (!Object.keys(S().mis[gid][mid]).length) delete S().mis[gid][mid]; }
    } else { r.status = r.started ? 'active' : 'planned'; r.finished = null; }
  }
}
/* a playthrough of a campaign was moved to Finished (or back out of it) */
function syncRunToMission(r) {
  if (!r || !r.mission || !GAME[r.game] || !findMis(GAME[r.game], r.mission)) return;
  const done = isMDone(r.game, r.mission);
  if (r.status === 'done' && !done) setMDone(r.game, r.mission, true, r.finished || today(), r.id);
  else if (r.status !== 'done' && done && (mState(r.game, r.mission) || {}).pt === r.id) setMDone(r.game, r.mission, false);
}
function startMissionRun(gid, mid) {
  const g = GAME[gid]; const m = findMis(g, mid); if (!m) return null;
  const cur = linkedRun(gid, mid);
  if (cur && cur.mission === mid && cur.status !== 'done') return cur;
  const run = newRun({ game: gid, title: m.name, nation: m.side || '', status: 'active', started: today(), mission: mid,
    targets: ['m:' + mid], tags: ['campaign'], ironman: false });
  patchM(gid, mid, { pt: run.id });
  return run;
}
/* one-off: campaigns ticked before this feature existed get their finished playthroughs too */
function migrateCampaignRuns() {
  if (S().settings.campaignRunsV1) return;
  const before = S().runs.length;
  for (const g of GAMES) for (const mid of Object.keys(S().mis[g.id] || {})) if (isMDone(g.id, mid)) syncMissionRun(g.id, mid);
  S().settings.campaignRunsV1 = true;
  if (S().runs.length !== before) Store.touch();
}
function setMDone(gid, mid, on, date = today(), run = null) {
  const m = findMis(GAME[gid], mid); const s = mState(gid, mid) || {};
  if (on) patchM(gid, mid, Object.assign({ u: 1, d: date, pt: run || s.pt }, m && m.c ? { c: Math.max(s.c || 0, m.c) } : {}));
  else patchM(gid, mid, { u: 0, d: null, c: m && m.c ? 0 : s.c });
}
/* counter missions ("21 scenarios"): done once the count reaches the target */
function setMCount(gid, mid, n) {
  const m = findMis(GAME[gid], mid); if (!m || !m.c) return;
  const s = mState(gid, mid) || {};
  n = clamp(Math.round(n) || 0, 0, 9999);
  const done = n >= m.c;
  patchM(gid, mid, { c: n, u: done ? 1 : 0, d: done ? (s.d || today()) : null });
}
function missionStats(g) {
  const list = missionList(g); const m = S().mis[g.id] || {};
  let done = 0, total = 0, planned = 0, items = 0, itemsDone = 0;
  for (const x of list) {
    const w = x.c || 1; total += w; items++;
    const s = m[x.id];
    if (!s) continue;
    done += x.c ? Math.min(s.c || 0, x.c) : (s.u ? 1 : 0);
    if (isMDone(g.id, x.id)) itemsDone++;
    else if (s.p) planned++;
  }
  return { done, total, planned, items, itemsDone, pct: pct(done, total), customTotal: (S().customMis[g.id] || []).length };
}
function missionTotals() {
  let done = 0, total = 0, games = 0;
  for (const g of GAMES) {
    if (!g.hasMis || isHidden(g.id)) continue;
    const s = missionStats(g); done += s.done; total += s.total; games++;
  }
  return { done, total, games, pct: total ? (done / total) * 100 : 0 };
}
function missionEvents() {
  const out = [];
  for (const g of GAMES) {
    const m = S().mis[g.id]; if (!m) continue;
    for (const [mid, s] of Object.entries(m)) if (s.u) { const x = findMis(g, mid); if (x) out.push({ g, m: x, d: s.d || null }); }
  }
  return out.sort((x, y) => (y.d || '').localeCompare(x.d || ''));
}
/* "Name · NATO" */
const misLabel = (m) => m.name + (m.side ? ` · ${m.side}` : '');
/* games whose achievement tab is worth showing */
const hasAchTab = (g) => g.official || gameList(g).length > 0;
const gameDefaultTab = (g) => (g.hasMis && !g.official ? 'missions' : g.hasMis && g.family === 'wargame' ? 'missions' : 'achievements');

/* ------------------------------------------------------------- playthroughs */
const ENDING_DEFAULTS = {
  paradox: ['Historical outcome', 'Alternative history', 'World conquest'],
  totalwar: ['Short campaign victory', 'Long campaign victory'],
  wargame: ['Decisive victory', 'Historical result', 'Alternative history'],
  strategy: ['Historical outcome', 'Alternative history'],
  sandbox: ['Found my own realm', 'Story ending'],
};
const endingOptions = (g) => (g && (g.endings || ENDING_DEFAULTS[g.family])) || [];
function runById(id) { return S().runs.find((r) => r.id === id); }
function runProgress(r) {
  const g = GAME[r.game]; if (!g || !r.targets.length) return { done: 0, total: 0, pct: 0 };
  const done = r.targets.filter((t) => targetDone(g.id, t)).length;
  return { done, total: r.targets.length, pct: pct(done, r.targets.length) };
}
/* run targets: achievement ids, or 'm:<mission id>' for missions */
const isMisTarget = (t) => t.startsWith('m:');
function targetDone(gid, t) { return isMisTarget(t) ? isMDone(gid, t.slice(2)) : isUnlocked(gid, t); }
function newRun(fields) {
  const r = Object.assign({ id: uid(), created: today(), started: null, finished: null, status: 'planned', title: '', nation: '', game: GAMES[0].id,
    ingameStart: '', ingameNow: '', difficulty: '', ironman: true, rules: '', series: '', platform: '', tags: [], targets: [], notes: '', episodes: [], journal: [] }, fields);
  S().runs.unshift(r); Store.touch(); return r;
}
function runLastActivity(r) {
  let d = r.created;
  for (const e of r.episodes) for (const k of ['recorded', 'published']) if (e[k] && e[k] > d) d = e[k];
  for (const j of r.journal) if (j.d > d) d = j.d;
  return d;
}

/* Achievements whose text mentions a nation/faction, for building runs that earn several at once */
function comboFor(g, text) {
  const q = norm(text).trim();
  if (q.length < 3) return [];
  const words = q.split(/[\s,/]+/).filter((w) => w.length >= 3);
  return gameList(g).filter((a) => {
    const w = (g.wiki && g.wiki[a.id]) || {};
    const hay = norm(`${a.name} ${a.desc} ${w.start || ''}`);
    return words.some((x) => new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(hay));
  });
}
