/* Small helpers shared by every view. Plain browser JS: no modules, no network. */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const ACTIONS_EXTRA = {}; // actions registered by view files that load before app.js
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
const icon = (name, cls = '') => `<svg class="i ${cls}"><use href="#i-${name}"/></svg>`;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = (a, b) => (b ? (a > 0 && a < b ? clamp(Math.round((a / b) * 100), 1, 99) : Math.round((a / b) * 100)) : 0);
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');

/* ---- dates (local calendar days stored as YYYY-MM-DD) ---- */
function today() { return dayKey(new Date()); }
function dayKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
function parseDay(s) { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDate(s, withYear = true) {
  const d = parseDay(s); if (!d || isNaN(d)) return s || '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`;
}
function ago(s) {
  const d = parseDay(s); if (!d) return '';
  const days = Math.round((parseDay(today()) - d) / 864e5);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 31) return `${Math.round(days / 7)} wk ago`;
  return fmtDate(s, days > 300);
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

/* ---- rarity tiers from Steam's global unlock percentage ---- */
const RARITY = [
  { k: 'legend', l: 'Legendary', max: 1 },
  { k: 'epic', l: 'Epic', max: 4 },
  { k: 'rare', l: 'Rare', max: 10 },
  { k: 'uncommon', l: 'Uncommon', max: 25 },
  { k: 'common', l: 'Common', max: 101 },
];
function rarityOf(p) {
  if (p == null) return null;
  return RARITY.find((r) => p < r.max);
}
const DI_LABEL = { VE: 'Very easy', E: 'Easy', M: 'Medium', H: 'Hard', VH: 'Very hard' };

/* ---- SVG progress ring ---- */
function ring(value, size = 64, stroke = 6, label = null, sub = null) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(value, 0, 100) / 100);
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle class="ring-bg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
    <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" ${value <= 0 ? 'stroke-opacity="0"' : ''}/></svg>
    <div class="ring-t"><b>${label == null ? value + '%' : label}</b>${sub ? `<span>${sub}</span>` : ''}</div></div>`;
}
function progressBar(v, cls = '') { return `<div class="bar ${cls}"><i style="width:${clamp(v, 0, 100)}%"></i></div>`; }

/* ---- smooth area chart (monotone cubic) rendered into a responsive SVG ---- */
function smoothPath(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  const n = pts.length, dx = [], dy = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; dy[i] = pts[i + 1][1] - pts[i][1]; m[i] = dy[i] / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const s = 3 / Math.sqrt(h); t[i] = s * a * m[i]; t[i + 1] = s * b * m[i]; }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}
let chartSeq = 0;
function areaChart(series, opts = {}) {
  const id = 'c' + (++chartSeq);
  const W = 600, H = 200;
  const vals = series.map((s) => s.v);
  const maxV = Math.max(opts.minMax || 4, ...vals);
  const top = Math.ceil(maxV / 2) * 2 || 2;
  const steps = top <= 6 ? top : 4;
  const color = opts.color || 'var(--a2)';
  const n = series.length;
  const pts = series.map((s, i) => [n === 1 ? W / 2 : (i / (n - 1)) * W, H - (s.v / top) * H]);
  const line = smoothPath(pts);
  const area = line ? `${line} L${W},${H} L0,${H} Z` : '';
  let grid = '', ylabels = '';
  for (let i = 0; i <= steps; i++) {
    const y = H - (i / steps) * H;
    grid += `<line class="gl" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`;
    ylabels += `<span class="y" style="top:calc((100% - 20px) * ${(1 - i / steps).toFixed(4)})">${Math.round((top / steps) * i)}</span>`;
  }
  const labelEvery = Math.max(1, Math.ceil(n / (opts.maxLabels || 7)));
  let xl = '';
  series.forEach((s, i) => {
    if (i % labelEvery === 0 || i === n - 1) {
      const left = n === 1 ? 50 : (i / (n - 1)) * 100;
      xl += `<span class="x" style="left:calc(24px + (100% - 24px) * ${left / 100})">${esc(s.l)}</span>`;
    }
  });
  const total = vals.reduce((a, b) => a + b, 0);
  return `<div class="chart" data-chart='${esc(JSON.stringify(series.map((s) => [s.l, s.v, s.tip || ''])))}' data-unit="${esc(opts.unit || '')}">
    ${ylabels}
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs>
        <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.42"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></linearGradient>
        <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" style="stop-color:${opts.color2 || 'var(--a1)'}"/><stop offset="1" style="stop-color:${color}"/></linearGradient>
      </defs>
      ${grid}
      ${total ? `<path d="${area}" fill="url(#${id}f)"/><path class="ln" d="${line}" stroke="url(#${id}l)" style="filter:drop-shadow(0 0 6px ${color})"/>` : ''}
    </svg>
    ${xl}
    ${total ? '<div class="dotm"></div><div class="tip"></div>' : `<div class="chart-empty">${esc(opts.empty || 'No data yet')}</div>`}
  </div>`;
}
/* hover readout for every chart on the page */
document.addEventListener('mousemove', (e) => {
  const c = e.target.closest && e.target.closest('.chart');
  if (!c || !c.dataset.chart) return;
  const data = JSON.parse(c.dataset.chart);
  const svg = c.querySelector('svg'); const tip = c.querySelector('.tip'); const dot = c.querySelector('.dotm');
  if (!svg || !tip) return;
  const r = svg.getBoundingClientRect(); const n = data.length;
  const i = clamp(Math.round(((e.clientX - r.left) / r.width) * (n - 1)), 0, n - 1);
  const maxV = Math.max(...data.map((d) => d[1]), 4); const top = Math.ceil(maxV / 2) * 2 || 2;
  const x = r.left - c.getBoundingClientRect().left + (n === 1 ? r.width / 2 : (i / (n - 1)) * r.width);
  const y = r.top - c.getBoundingClientRect().top + r.height - (data[i][1] / top) * r.height;
  dot.style.left = x + 'px'; dot.style.top = y + 'px';
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
  tip.innerHTML = `<b>${data[i][1]}</b> ${esc(c.dataset.unit)} <span class="dim">· ${esc(data[i][2] || data[i][0])}</span>`;
});

/* ---- debounce ---- */
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

/* ---- text matching for search ---- */
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function matches(hay, q) { if (!q) return true; const h = norm(hay); return norm(q).split(/\s+/).filter(Boolean).every((w) => h.includes(w)); }
