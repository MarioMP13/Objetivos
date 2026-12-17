'use strict';

/* ==================== Constantes ==================== */
const STORAGE_KEY = 'objetivos.v1';
const NOTIF_KEY = 'objetivos.notified';

const COLORS = ['#a78bfa', '#4ade80', '#60a5fa', '#f472b6', '#facc15', '#fb923c', '#2dd4bf', '#f87171'];
const DEFAULT_CATS = [
  { id: 'salud', name: 'Salud', icon: '❤️', color: '#4ade80' },
  { id: 'deporte', name: 'Deporte', icon: '🏃', color: '#60a5fa' },
  { id: 'mente', name: 'Mente', icon: '🧠', color: '#a78bfa' },
  { id: 'hogar', name: 'Hogar', icon: '🏠', color: '#facc15' },
  { id: 'trabajo', name: 'Trabajo y estudio', icon: '💼', color: '#fb923c' },
  { id: 'finanzas', name: 'Finanzas', icon: '💰', color: '#2dd4bf' },
  { id: 'social', name: 'Social', icon: '👥', color: '#f472b6' },
];
const TYPES = {
  check: { label: 'Sí / No', icon: '✅', help: 'Lo marcas como hecho cuando lo cumplas.' },
  count: { label: 'Cantidad', icon: '🔢', help: 'Tienes que llegar a una cantidad (vasos, páginas, km…).' },
  time: { label: 'Tiempo', icon: '⏱️', help: 'Vas sumando minutos hasta llegar al objetivo.' },
  avoid: { label: 'Evitar', icon: '🚫', help: 'Cuenta como cumplido salvo que marques que has fallado.' },
};
const FREQS = { daily: 'Cada día', weekdays: 'Días concretos', perWeek: 'X veces por semana', perMonth: 'X veces al mes' };
const WD = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const PRIZE_COST = { small: 25, big: 50 };
const EMOJIS = ['🎯', '💧', '📚', '🏃', '🧘', '💪', '🥗', '😴', '🚭', '🍷', '📵', '✍️', '🎸', '🧹', '💰', '🦷', '🚶', '🚴', '🏊', '🧠', '❤️', '🌱', '☀️', '💊', '🗣️', '🎨', '🍎', '🏁'];
const TEMPLATES = [
  { name: 'Beber agua', icon: '💧', category: 'salud', type: 'count', target: 8, unit: 'vasos', freq: { type: 'daily' } },
  { name: 'Leer', icon: '📚', category: 'mente', type: 'count', target: 20, unit: 'páginas', freq: { type: 'daily' } },
  { name: 'Hacer ejercicio', icon: '🏃', category: 'deporte', type: 'time', target: 30, freq: { type: 'perWeek', times: 3 } },
  { name: 'Meditar', icon: '🧘', category: 'mente', type: 'time', target: 10, freq: { type: 'daily' } },
  { name: 'No fumar', icon: '🚭', category: 'salud', type: 'avoid', freq: { type: 'daily' } },
  { name: 'Nada de móvil en la cama', icon: '📵', category: 'salud', type: 'avoid', freq: { type: 'daily' } },
  { name: 'Dormir 8 horas', icon: '😴', category: 'salud', type: 'check', freq: { type: 'daily' } },
  { name: 'Limpiar la casa', icon: '🧹', category: 'hogar', type: 'check', freq: { type: 'perWeek', times: 1 } },
  { name: 'Llamar a la familia', icon: '🗣️', category: 'social', type: 'check', freq: { type: 'perWeek', times: 2 } },
];
const TITLES = { today: 'Hoy', goals: 'Objetivos', stats: 'Progreso', profile: 'Perfil' };

/* ==================== Utilidades ==================== */
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => toKey(new Date());
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const wd = (k) => (fromKey(k).getDay() + 6) % 7; // lunes = 0
const weekStart = (k) => addDays(k, -wd(k));
const monthFirst = (k) => k.slice(0, 8) + '01';
const monthLast = (k) => { const d = fromKey(k); return toKey(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const isNum = (v) => typeof v === 'number' && isFinite(v);
const parseNum = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };
const fmtNum = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const fmtMin = (m) => { m = Math.round(m); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const fmtDate = (k, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('es-ES', opts);
const longDate = (k) => fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long' });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const bonus = (n) => (n >= 21 ? 3 : n >= 7 ? 2 : 1);
const signed = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));

/* ==================== Datos ==================== */
function defaults() {
  return {
    v: 1, since: '', lastClosed: '',
    categories: DEFAULT_CATS.map((c) => Object.assign({}, c)),
    goals: [], log: {}, days: {}, metas: [],
    prizes: [
      { id: uid(), name: 'Un capricho dulce', size: 'small' },
      { id: uid(), name: 'Peli con palomitas', size: 'small' },
      { id: uid(), name: 'Cena en mi restaurante favorito', size: 'big' },
      { id: uid(), name: 'Comprarme algo que quiero', size: 'big' },
    ],
    redeemed: [],
  };
}

function normalize(d) {
  const arr = (x) => (Array.isArray(x) ? x : []);
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const s = Object.assign(defaults(), obj(d));
  s.since = typeof s.since === 'string' ? s.since : '';
  s.lastClosed = typeof s.lastClosed === 'string' ? s.lastClosed : '';
  s.categories = arr(s.categories).filter((c) => c && c.name).map((c) => Object.assign({ id: uid(), icon: '📌', color: COLORS[0] }, c));
  s.goals = arr(s.goals).filter((g) => g && g.name).map((g) => {
    const o = Object.assign({ id: uid(), icon: '🎯', category: '', type: 'check', target: 1, unit: '', reminder: '', note: '', paused: false, start: todayKey() }, g);
    if (!TYPES[o.type]) o.type = 'check';
    o.freq = Object.assign({ type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 1 }, obj(g.freq));
    if (!FREQS[o.freq.type]) o.freq.type = 'daily';
    o.freq.days = arr(o.freq.days).map(Number).filter((n) => n >= 0 && n <= 6);
    o.freq.times = Math.max(1, Number(o.freq.times) || 1);
    o.target = Number(o.target) > 0 ? Number(o.target) : 1;
    return o;
  });
  s.log = obj(s.log);
  s.days = obj(s.days);
  s.metas = arr(s.metas).filter((m) => m && m.name).map((m) => Object.assign(
    { id: uid(), icon: '🏁', target: 1, unit: '', deadline: '', start: todayKey() }, m,
    { entries: arr(m.entries).filter((e) => e && isNum(e.amount)) }
  ));
  s.prizes = arr(s.prizes).filter((p) => p && p.name).map((p) => Object.assign({ id: uid() }, p, { size: p.size === 'big' ? 'big' : 'small' }));
  s.redeemed = arr(s.redeemed).filter((r) => r && isNum(r.cost) && r.date);
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) { console.warn(e); }
  return normalize(defaults());
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (e) { toast('⚠️ No se pudo guardar'); }
}

let state = load();
const ui = { tab: 'today', month: monthStart(new Date()), sheets: [], day: todayKey() };

/* ==================== Consultas de objetivos ==================== */
const getGoal = (id) => state.goals.find((g) => g.id === id);
const getCat = (id) => state.categories.find((c) => c.id === id);
const getMeta = (id) => state.metas.find((m) => m.id === id);
const catColor = (g) => (getCat(g.category) || {}).color || '#64748b';
const isPeriod = (g) => g.freq.type === 'perWeek' || g.freq.type === 'perMonth';
const val = (k, id) => (state.log[k] || {})[id] || 0;
const isFree = (k) => state.days[k] === 'free';
const countStep = (g) => (g.target >= 50 ? 10 : g.target >= 20 ? 5 : 1);

function doneOn(g, k) {
  const v = val(k, g.id);
  if (g.type === 'check') return v >= 1;
  if (g.type === 'avoid') return v !== 1; // 1 = he fallado
  return v >= g.target;
}

const activeOn = (g, k) => !g.paused && k >= g.start;

// Aparece en la lista de ese día
function scheduledOn(g, k) {
  if (!activeOn(g, k)) return false;
  return g.freq.type !== 'weekdays' || g.freq.days.includes(wd(k));
}

function periodRange(g, k) {
  if (g.freq.type === 'perWeek') { const a = weekStart(k); return [a, addDays(a, 6)]; }
  return [monthFirst(k), monthLast(k)];
}

function periodCount(g, k) {
  const [a, b] = periodRange(g, k);
  let n = 0;
  for (let d = a; d <= b; d = addDays(d, 1)) if (d >= g.start && doneOn(g, d)) n++;
  return n;
}

// Cuenta para el resultado (y los puntos) de ese día.
// Los semanales/mensuales se evalúan el último día de la semana/mes.
function evaluatedOn(g, k) {
  if (!activeOn(g, k)) return false;
  const f = g.freq.type;
  if (f === 'daily') return true;
  if (f === 'weekdays') return g.freq.days.includes(wd(k));
  const [a, b] = periodRange(g, k);
  return k === b && g.start <= a;
}

const metOn = (g, k) => (isPeriod(g) ? periodCount(g, k) >= g.freq.times : doneOn(g, k));

function evalDay(k) {
  const ev = state.goals.filter((g) => evaluatedOn(g, k));
  if (!ev.length) return 'none';
  return ev.every((g) => metOn(g, k)) ? 'ok' : 'fail';
}

const dayResult = (k) => (isFree(k) ? 'free' : evalDay(k));

function freqText(g) {
  const f = g.freq;
  if (f.type === 'daily') return 'Cada día';
  if (f.type === 'perWeek') return `${f.times} ${f.times === 1 ? 'vez' : 'veces'}/semana`;
  if (f.type === 'perMonth') return `${f.times} ${f.times === 1 ? 'vez' : 'veces'}/mes`;
  const d = f.days.slice().sort().join('');
  if (d === '0123456') return 'Cada día';
  if (d === '01234') return 'Entre semana';
  if (d === '56') return 'Fines de semana';
  return f.days.slice().sort().map((i) => WD[i]).join(' ');
}

function targetText(g) {
  if (g.type === 'count') return `${fmtNum(g.target)} ${g.unit}`.trim();
  if (g.type === 'time') return fmtMin(g.target);
  return TYPES[g.type].label;
}

const streakUnit = (g, n) => (g.freq.type === 'perWeek' ? (n === 1 ? 'semana' : 'semanas') : g.freq.type === 'perMonth' ? (n === 1 ? 'mes' : 'meses') : (n === 1 ? 'día' : 'días'));

function goalStreak(g) {
  const t = todayKey();
  let n = 0;
  if (isPeriod(g)) { if (activeOn(g, t) && metOn(g, t)) n = 1; }
  else if (evaluatedOn(g, t) && !isFree(t) && doneOn(g, t)) n = 1;
  let k = addDays(t, -1), guard = 0;
  while (k >= g.start && guard++ < 2000) {
    if (!isFree(k) && evaluatedOn(g, k)) { if (metOn(g, k)) n++; else break; }
    k = addDays(k, -1);
  }
  return n;
}

function bestStreak(g) {
  const t = todayKey();
  let cur = 0, best = 0, guard = 0;
  for (let k = g.start; k <= t && guard++ < 4000; k = addDays(k, 1)) {
    if (isFree(k) || !evaluatedOn(g, k)) continue;
    if (metOn(g, k)) cur++;
    else if (k < t) cur = 0;
    best = Math.max(best, cur);
  }
  return Math.max(best, goalStreak(g));
}

function completion(g) {
  const t = todayKey();
  const span = g.freq.type === 'perWeek' ? 84 : g.freq.type === 'perMonth' ? 186 : 30;
  let tot = 0, ok = 0;
  for (let i = span - 1; i >= 0; i--) {
    const k = addDays(t, -i);
    if (k < g.start || isFree(k) || !evaluatedOn(g, k)) continue;
    const m = metOn(g, k);
    if (k === t && !m) continue;
    tot++;
    if (m) ok++;
  }
  return tot ? Math.round((ok / tot) * 100) : null;
}

function sortGoals(goals) {
  const idx = (g) => { const i = state.categories.findIndex((c) => c.id === g.category); return i < 0 ? 999 : i; };
  return goals.slice().sort((a, b) => (idx(a) - idx(b)) || a.name.localeCompare(b.name, 'es'));
}

/* ==================== Cierre de días y puntos ==================== */
// Los días pasados se "congelan" para que editar objetivos no cambie el historial.
function closeDays() {
  if (!state.since) return false;
  const t = todayKey();
  let k = state.lastClosed ? addDays(state.lastClosed, 1) : state.since;
  if (k < state.since) k = state.since;
  let changed = false, guard = 0;
  while (k < t && guard++ < 5000) {
    if (!state.days[k]) state.days[k] = evalDay(k);
    state.lastClosed = k;
    changed = true;
    k = addDays(k, 1);
  }
  return changed;
}

function reEval(k) {
  if (!state.since || k < state.since || k >= todayKey() || isFree(k)) return;
  state.days[k] = evalDay(k);
}

function afterLogChange(k) {
  reEval(k);
  reEval(addDays(weekStart(k), 6));
  reEval(monthLast(k));
}

let scoreCache = null;
function score() {
  const t = todayKey();
  if (scoreCache && scoreCache.t === t) return scoreCache;
  const s = { t, bal: 0, win: 0, lose: 0, prevWin: 0, prevLose: 0, best: 0, perfect: 0, failed: 0, earned: 0, map: {} };
  const reds = {};
  let first = state.since;
  for (const r of state.redeemed) {
    (reds[r.date] = reds[r.date] || []).push(r);
    if (!first || r.date < first) first = r.date;
  }
  let k = first, guard = 0;
  while (k && k <= t && guard++ < 20000) {
    let r;
    if (k === t) {
      s.prevWin = s.win;
      s.prevLose = s.lose;
      r = state.since ? dayResult(t) : 'none';
      if (r === 'fail') r = 'pending';
    } else {
      r = (state.since && k >= state.since && state.days[k]) || 'none';
    }
    let delta = 0;
    if (r === 'ok') { s.win++; s.lose = 0; delta = bonus(s.win); s.perfect++; }
    else if (r === 'fail') { s.lose++; s.win = 0; delta = -bonus(s.lose); s.failed++; }
    s.bal = Math.max(0, s.bal + delta);
    if (delta > 0) s.earned += delta;
    s.best = Math.max(s.best, s.win);
    for (const x of reds[k] || []) s.bal = Math.max(0, s.bal - x.cost);
    s.map[k] = { r, delta, bal: s.bal };
    k = addDays(k, 1);
  }
  scoreCache = s;
  return s;
}

/* ==================== Metas a largo plazo ==================== */
const metaTotal = (m) => m.entries.reduce((a, e) => a + e.amount, 0);

function metaPace(m) {
  const total = metaTotal(m);
  const t = todayKey();
  if (total >= m.target) return '🏆 ¡Meta conseguida!';
  if (!m.deadline) return `Te faltan ${fmtNum(m.target - total)} ${esc(m.unit)}`;
  if (t > m.deadline) return '⌛ Plazo vencido';
  const totalDays = Math.max(1, daysBetween(m.start, m.deadline) + 1);
  const elapsed = Math.min(totalDays, Math.max(1, daysBetween(m.start, t) + 1));
  const expected = (m.target * elapsed) / totalDays;
  const left = daysBetween(t, m.deadline) + 1;
  const perDay = (m.target - total) / left;
  const rate = perDay >= 1 || !m.unit ? `${fmtNum(perDay)} ${esc(m.unit)}/día` : `${fmtNum(perDay * 7)} ${esc(m.unit)}/semana`;
  const status = total >= expected ? '✅ Vas bien' : `⚠️ Vas por detrás (deberías llevar ${fmtNum(expected)})`;
  return `${status} · ${plural(left, 'día', 'días')} · necesitas ${rate}`;
}

/* ==================== Fragmentos HTML ==================== */
function goalRow(g, k, editable) {
  const v = val(k, g.id);
  const per = isPeriod(g);
  const done = doneOn(g, k);
  const pc = per ? periodCount(g, k) : 0;
  const met = per ? pc >= g.freq.times : done;
  const sub = [];
  if (per) sub.push(`${pc}/${g.freq.times} ${g.freq.type === 'perWeek' ? 'esta semana' : 'este mes'}`);
  if (g.type === 'count') sub.push(`${fmtNum(v)}/${fmtNum(g.target)} ${esc(g.unit)}`);
  if (g.type === 'time') sub.push(`${fmtMin(v)} de ${fmtMin(g.target)}`);
  if (g.type === 'avoid') sub.push(done ? 'Vas bien' : 'Has fallado');
  if (g.type === 'check' && !per) sub.push(freqText(g));
  if (k === todayKey()) {
    const st = goalStreak(g);
    if (st >= 2) sub.push(`🔥 ${st} ${streakUnit(g, st)}`);
  }

  const a = `data-id="${g.id}" data-date="${k}"`;
  let ctrl = '';
  if (editable) {
    if (g.type === 'check') ctrl = `<button class="chk ${done ? 'on' : ''}" data-action="log-toggle" ${a} aria-label="Hecho">✓</button>`;
    else if (g.type === 'avoid') ctrl = `<button class="avoid ${done ? 'ok' : 'bad'}" data-action="log-toggle" ${a}>${done ? '✓ Bien' : '✗ Fallé'}</button>`;
    else if (g.type === 'count') {
      ctrl = `<div class="stepper">
          <button data-action="log-add" data-d="-1" ${a} aria-label="Menos">−</button>
          <button class="q" data-action="log-edit" ${a}>${fmtNum(v)}</button>
          <button data-action="log-add" data-d="1" ${a} aria-label="Más">+</button>
        </div>`;
    } else {
      ctrl = `<div class="time-ctrl">
          <button class="q-btn" data-action="log-edit" ${a}>${fmtMin(v)}</button>
          <button class="btn small" data-action="log-add" data-d="5" ${a}>+5</button>
          <button class="btn small" data-action="log-add" data-d="15" ${a}>+15</button>
        </div>`;
    }
  }
  const bar = g.type === 'count' || g.type === 'time'
    ? `<div class="bar"><i style="width:${Math.min(100, (v / g.target) * 100)}%"></i></div>` : '';
  return `<div class="goal ${met && g.type !== 'avoid' ? 'met' : ''} ${g.type === 'avoid' && !done ? 'slip' : ''}" style="--c:${esc(catColor(g))}">
      <span class="g-icon">${esc(g.icon)}</span>
      <button class="grow plain" data-action="edit-goal" data-id="${g.id}">
        <span class="name">${esc(g.name)}</span><span class="sub">${sub.join(' · ')}</span>
      </button>
      ${ctrl}${bar}
    </div>`;
}

function metaCard(m) {
  const total = metaTotal(m);
  const pct = Math.min(100, Math.round((total / m.target) * 100));
  return `<button class="card meta-card" data-action="open-meta" data-id="${m.id}">
      <div class="meta-top">
        <span class="g-icon">${esc(m.icon)}</span>
        <span class="grow"><span class="name">${esc(m.name)}</span>
        <span class="sub">${fmtNum(total)} / ${fmtNum(m.target)} ${esc(m.unit)}${m.deadline ? ` · hasta ${fmtDate(m.deadline, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</span></span>
        <b>${pct}%</b>
      </div>
      <div class="progress ${pct >= 100 ? 'ok' : ''}"><i style="width:${pct}%"></i></div>
      <p class="sub" style="margin:6px 0 0">${metaPace(m)}</p>
    </button>`;
}

function byCategory(goals, rowFn) {
  const groups = state.categories.map((c) => ({ c, items: goals.filter((g) => g.category === c.id) }));
  groups.push({ c: { name: 'Sin categoría', icon: '📌' }, items: goals.filter((g) => !getCat(g.category)) });
  return groups.filter((x) => x.items.length)
    .map((x) => `<h3 class="cat">${esc(x.c.icon)} ${esc(x.c.name)}</h3><div class="card rows">${x.items.map(rowFn).join('')}</div>`)
    .join('');
}

function calendarHTML() {
  const y = ui.month.getFullYear(), m = ui.month.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = Math.ceil((offset + dim) / 7) * 7;
  const t = todayKey();
  const s = score();
  let grid = '';
  for (let i = 0; i < cells; i++) {
    const d = new Date(y, m, 1 - offset + i);
    const k = toKey(d);
    const cls = ['day'];
    if (d.getMonth() !== m) cls.push('other');
    if (k === t) cls.push('today');
    if (k > t) cls.push('future');
    const r = k > t ? (isFree(k) ? 'free' : '') : (s.map[k] || {}).r;
    if (r === 'ok' || r === 'fail' || r === 'free') cls.push('r-' + r);
    grid += `<button class="${cls.join(' ')}" data-action="open-day" data-date="${k}">${d.getDate()}</button>`;
  }
  const monthName = cap(ui.month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
  return `<div class="card cal">
      <div class="cal-head">
        <button class="icon-btn" data-action="month" data-d="-1" aria-label="Mes anterior">‹</button>
        <h2>${monthName}</h2>
        <button class="icon-btn" data-action="month" data-d="1" aria-label="Mes siguiente">›</button>
      </div>
      <div class="cal-grid wk">${WD.map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="cal-grid">${grid}</div>
      <div class="legend"><span><i class="lg ok"></i>Perfecto</span><span><i class="lg fail"></i>Incompleto</span><span><i class="lg free"></i>Día libre</span></div>
    </div>`;
}

/* ==================== Vistas ==================== */
function renderView() {
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  $('#title').textContent = TITLES[ui.tab];
  const top = { today: ['Hoy', 'go-today'], goals: ['+ Nuevo', 'new-goal'] }[ui.tab];
  const btn = $('#topAction');
  btn.hidden = !top;
  if (top) { btn.textContent = top[0]; btn.dataset.action = top[1]; }
  ({ today: renderToday, goals: renderGoals, stats: renderStats, profile: renderProfile })[ui.tab]();
}

function renderToday() {
  const t = todayKey();
  const s = score();
  const r = (s.map[t] || { r: 'none' }).r;
  const ev = state.goals.filter((g) => evaluatedOn(g, t));
  const left = ev.filter((g) => !metOn(g, t));

  let msg;
  if (!state.goals.length) msg = 'Crea tu primer objetivo en la pestaña <b>Objetivos</b> 🎯';
  else if (r === 'free') msg = '😴 Hoy es tu día libre: no suma ni resta.';
  else if (r === 'ok') msg = `🎉 ¡Día perfecto! <b>${signed(s.map[t].delta)} ⭐</b>`;
  else if (r === 'pending') {
    msg = `Te ${left.length === 1 ? 'falta' : 'faltan'} <b>${plural(left.length, 'objetivo', 'objetivos')}</b> para ganar <b>+${bonus(s.prevWin + 1)} ⭐</b>`
      + (s.bal > 0 ? ` <span class="muted">(si no, −${bonus(s.prevLose + 1)})</span>` : '');
  } else msg = 'Hoy no tienes objetivos obligatorios.';

  const pct = ev.length ? Math.round(((ev.length - left.length) / ev.length) * 100) : (r === 'ok' ? 100 : 0);
  const streak = s.win > 0
    ? `🔥 <b>${s.win}</b><span>${s.win === 1 ? 'día perfecto' : 'días perfectos seguidos'}</span>`
    : s.lose > 0 ? `💔 <b>${s.lose}</b><span>${s.lose === 1 ? 'día sin completar' : 'días sin completar'}</span>`
      : '🔥 <b>0</b><span>racha</span>';
  const hint = s.win >= 21 ? 'Racha máxima: +3 ⭐ por día 🚀'
    : s.win >= 7 ? `${plural(21 - s.win, 'día', 'días')} más para ganar +3 ⭐ por día`
      : `${plural(7 - s.win, 'día', 'días')} perfectos más para ganar +2 ⭐ por día`;
  const prize = s.bal >= 50 ? '🎁 ¡Puedes canjear un premio grande!'
    : s.bal >= 25 ? `🎁 Puedes canjear un premio pequeño · ${50 - s.bal} ⭐ para uno grande`
      : `🎁 Te faltan ${25 - s.bal} ⭐ para un premio pequeño`;

  const sched = sortGoals(state.goals.filter((g) => scheduledOn(g, t)));
  const avoid = sched.filter((g) => g.type === 'avoid');
  const rest = sched.filter((g) => g.type !== 'avoid');
  const pending = rest.filter((g) => !metOn(g, t));
  const done = rest.filter((g) => metOn(g, t));
  const metas = state.metas.filter((m) => metaTotal(m) < m.target);

  $('#view').innerHTML = `
    <div class="card hero">
      <div class="hero-top">
        <div class="pts"><b>⭐ ${s.bal}</b><span>puntos</span></div>
        <div class="streak">${streak}</div>
      </div>
      ${ev.length ? `<div class="progress ${r === 'ok' ? 'ok' : ''}"><i style="width:${pct}%"></i></div>` : ''}
      <p class="hero-msg">${msg}</p>
      ${state.goals.length ? `<span class="sub">${hint}</span>` : ''}
      <button class="link" data-action="tab" data-tab="profile">${prize}</button>
    </div>
    ${calendarHTML()}
    <div class="section-row"><h3 class="section">${cap(longDate(t))}</h3></div>
    ${!sched.length ? `<p class="empty">${state.goals.length ? 'No tienes objetivos para hoy.' : 'Aún no tienes objetivos.'}</p>
      ${state.goals.length ? '' : '<button class="btn primary block" data-action="new-goal">+ Crear mi primer objetivo</button>'}` : ''}
    ${pending.length ? `<h3 class="cat">⏳ Pendientes</h3>${pending.map((g) => goalRow(g, t, true)).join('')}` : ''}
    ${avoid.length ? `<h3 class="cat">🚫 A evitar</h3>${avoid.map((g) => goalRow(g, t, true)).join('')}` : ''}
    ${done.length ? `<h3 class="cat">✅ Completados</h3>${done.map((g) => goalRow(g, t, true)).join('')}` : ''}
    ${metas.length ? `<h3 class="cat">🏁 Metas a largo plazo</h3>${metas.map(metaCard).join('')}` : ''}`;
}

function renderGoals() {
  const goals = sortGoals(state.goals);
  const row = (g) => {
    const pct = completion(g);
    const st = goalStreak(g);
    return `<button class="row" data-action="edit-goal" data-id="${g.id}">
        <span class="g-icon">${esc(g.icon)}</span>
        <span class="grow"><span class="name">${esc(g.name)}${g.paused ? '<span class="tag">⏸ pausado</span>' : ''}</span>
        <span class="sub">${freqText(g)} · ${esc(targetText(g))}${g.reminder ? ` · ⏰ ${esc(g.reminder)}` : ''}</span></span>
        <span class="g-stat">${pct == null ? '—' : pct + '%'}<small>🔥 ${st}</small></span>
      </button>`;
  };
  $('#view').innerHTML = `
    ${goals.length ? byCategory(goals, row) : `<div class="card pad center">
        <p style="font-size:2rem;margin:4px">🎯</p>
        <p>Aún no tienes objetivos.</p>
        <button class="btn primary block" data-action="new-goal">+ Crear objetivo</button>
      </div>`}
    ${goals.length ? '<p class="sub center">El % es lo que has cumplido en los últimos 30 días (12 semanas o 6 meses en los semanales y mensuales).</p>' : ''}
    <div class="section-row"><h3 class="section">🏁 Metas a largo plazo</h3><button class="btn small" data-action="new-meta">+ Nueva</button></div>
    ${state.metas.length ? state.metas.map(metaCard).join('') : '<p class="sub center">Por ejemplo: «Leer 12 libros en 2027» o «Correr 500 km este año».</p>'}`;
}

function renderStats() {
  const s = score();
  const t = todayKey();
  if (!state.since) {
    $('#view').innerHTML = '<p class="empty">Cuando crees objetivos y empieces a cumplirlos, aquí verás tu progreso. 📈</p>';
    return;
  }
  let ok30 = 0, tot30 = 0;
  for (let i = 0; i < 30; i++) {
    const r = (s.map[addDays(t, -i)] || {}).r;
    if (r === 'ok') { ok30++; tot30++; } else if (r === 'fail') tot30++;
  }

  const startHeat = addDays(weekStart(t), -17 * 7);
  let heat = '';
  for (let i = 0; i < 18 * 7; i++) {
    const k = addDays(startHeat, i);
    const r = k > t ? 'void' : (s.map[k] || {}).r;
    heat += `<i class="hc ${r === 'void' ? 'void' : r ? 'r-' + r : ''}" title="${fmtDate(k)}"></i>`;
  }

  const vals = [];
  for (let i = 59; i >= 0; i--) {
    const k = addDays(t, -i);
    if (s.map[k]) vals.push({ k, v: s.map[k].bal });
  }
  let chart = '<p class="sub center">Necesitas al menos 2 días de historial.</p>';
  if (vals.length >= 2) {
    const max = Math.max(10, ...vals.map((x) => x.v)) * 1.1;
    const y = (v) => (100 - (v / max) * 92 - 4).toFixed(1);
    const pts = vals.map((x, i) => `${((i / (vals.length - 1)) * 300).toFixed(1)},${y(x.v)}`).join(' ');
    const refs = [25, 50].filter((r) => r < max)
      .map((r) => `<line x1="0" x2="300" y1="${y(r)}" y2="${y(r)}" stroke="#facc15" stroke-opacity=".35" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`).join('');
    chart = `<svg class="chart" viewBox="0 0 300 100" preserveAspectRatio="none">${refs}
        <polyline points="0,100 ${pts} 300,100" fill="rgba(167,139,250,.15)" stroke="none"/>
        <polyline points="${pts}" fill="none" stroke="#a78bfa" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      </svg>
      <div class="chart-labels"><span>${fmtDate(vals[0].k, { day: 'numeric', month: 'short' })}</span><span>Línea amarilla: 25 y 50 ⭐</span><span>Hoy</span></div>`;
  }

  const hist = [];
  for (let i = 0; i < 14; i++) {
    const k = addDays(t, -i);
    const m = s.map[k];
    if (!m) break;
    const label = { ok: '✅ Perfecto', fail: '❌ Incompleto', free: '😴 Libre', pending: '⏳ En curso', none: '— Sin objetivos' }[m.r];
    hist.push(`<div class="row"><span class="grow"><span>${cap(fmtDate(k))}</span><span class="sub">${label}</span></span>
      ${m.delta ? `<span class="${m.delta > 0 ? 'delta-pos' : 'delta-neg'}">${signed(m.delta)}</span>` : ''}
      <span class="sub" style="min-width:48px;text-align:right">⭐ ${m.bal}</span></div>`);
  }

  const goals = sortGoals(state.goals.filter((g) => !g.paused));
  $('#view').innerHTML = `
    <div class="stat-grid">
      <div class="card stat"><b>⭐ ${s.bal}</b><span>puntos (${s.earned} ganados en total)</span></div>
      <div class="card stat"><b>🔥 ${s.win}</b><span>racha actual · mejor: ${s.best}</span></div>
      <div class="card stat"><b>✅ ${s.perfect}</b><span>días perfectos</span></div>
      <div class="card stat"><b>📈 ${tot30 ? Math.round((ok30 / tot30) * 100) + '%' : '—'}</b><span>días perfectos (30 días)</span></div>
    </div>
    <h3 class="section">🗓️ Últimas 18 semanas</h3>
    <div class="card heat">${heat}</div>
    <div class="legend"><span><i class="lg ok"></i>Perfecto</span><span><i class="lg fail"></i>Incompleto</span><span><i class="lg free"></i>Día libre</span></div>
    <h3 class="section">⭐ Puntos (últimos 60 días)</h3>
    <div class="card chart-card">${chart}</div>
    <h3 class="section">🎯 Por objetivo</h3>
    ${goals.length ? `<div class="card rows">${goals.map((g) => {
      const pct = completion(g);
      const st = goalStreak(g);
      const best = bestStreak(g);
      return `<div class="goal-stat">
          <div class="top"><span>${esc(g.icon)}</span><span class="name">${esc(g.name)}</span><b>${pct == null ? '—' : pct + '%'}</b></div>
          <div class="progress"><i style="width:${pct || 0}%;background:${esc(catColor(g))}"></i></div>
          <span class="sub">🔥 ${st} ${streakUnit(g, st)} seguidos · mejor racha: ${best} · ${freqText(g)}</span>
        </div>`;
    }).join('')}</div>` : '<p class="empty">No hay objetivos activos.</p>'}
    <h3 class="section">📜 Últimos días</h3>
    <div class="card rows">${hist.join('')}</div>`;
}

function renderProfile() {
  const s = score();
  const notif = !('Notification' in window) ? 'unsupported' : Notification.permission;
  const notifText = {
    granted: '✅ Avisos activados.',
    denied: '🚫 Bloqueados. Actívalos en los ajustes del navegador para esta web.',
    default: 'Desactivados.',
    unsupported: 'Este navegador no permite avisos del sistema; se mostrará un aviso dentro de la app. En iPhone necesitas instalar la app en la pantalla de inicio.',
  }[notif];
  const prizeList = (size) => {
    const cost = PRIZE_COST[size];
    const ps = state.prizes.filter((p) => p.size === size);
    return ps.length ? `<div class="card rows">${ps.map((p) => `<div class="row">
          <span class="grow name">${esc(p.name)}</span>
          <button class="btn small ${s.bal >= cost ? 'primary' : ''}" data-action="redeem" data-id="${p.id}" ${s.bal >= cost ? '' : 'disabled'}>Canjear</button>
          <button class="btn small danger" data-action="del-prize" data-id="${p.id}" aria-label="Eliminar">✕</button>
        </div>`).join('')}</div>` : '<p class="sub">Sin premios. Añade alguno abajo.</p>';
  };
  const reds = state.redeemed.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15);

  $('#view').innerHTML = `
    <div class="card points-card">
      <div class="big">⭐ ${s.bal}</div>
      <div class="sub">puntos disponibles</div>
      <div class="goalbar"><div class="sub"><span>Premio pequeño</span><span>${Math.min(s.bal, 25)}/25</span></div>
        <div class="progress"><i style="width:${Math.min(100, (s.bal / 25) * 100)}%;background:var(--warn)"></i></div></div>
      <div class="goalbar"><div class="sub"><span>Premio grande</span><span>${Math.min(s.bal, 50)}/50</span></div>
        <div class="progress"><i style="width:${Math.min(100, (s.bal / 50) * 100)}%;background:var(--warn)"></i></div></div>
    </div>

    <h3 class="section">🎁 Premios pequeños · 25 ⭐</h3>
    ${prizeList('small')}
    <h3 class="section">🏆 Premios grandes · 50 ⭐</h3>
    ${prizeList('big')}
    <form data-form="prize" class="inline">
      <input name="name" placeholder="Nuevo premio…" required autocomplete="off">
      <select name="size" style="flex:none;width:auto"><option value="small">25 ⭐</option><option value="big">50 ⭐</option></select>
      <button class="btn" type="submit">Añadir</button>
    </form>
    ${reds.length ? `<h3 class="section">🧾 Premios canjeados</h3>
      <div class="card rows">${reds.map((r) => `<div class="row">
          <span class="grow"><span class="name">${esc(r.name)}</span><span class="sub">${cap(fmtDate(r.date))} · −${r.cost} ⭐</span></span>
          <button class="btn small ghost" data-action="undo-redeem" data-id="${r.id}">Deshacer</button>
        </div>`).join('')}</div>` : ''}

    <h3 class="section">📏 Cómo funcionan los puntos</h3>
    <div class="card rules">
      <ul>
        <li><b>Día perfecto</b> (todos los objetivos del día cumplidos): <b>+1 ⭐</b>. Con 7 o más días perfectos seguidos, <b>+2</b>; con 21 o más, <b>+3</b>.</li>
        <li><b>Día incompleto:</b> <b>−1</b>. Con 7 o más seguidos, <b>−2</b>; con 21 o más, <b>−3</b>. Nunca bajas de 0.</li>
        <li>Los objetivos de <b>X veces por semana / al mes</b> se comprueban el último día de la semana (domingo) o del mes.</li>
        <li>Los <b>días libres</b> y los días sin objetivos no suman, no restan y no rompen la racha. Márcalos tocando el día en el calendario.</li>
        <li>Hoy suma en cuanto lo completas; si no, se resta al acabar el día.</li>
      </ul>
    </div>

    <h3 class="section">🏷️ Categorías</h3>
    <div class="card rows">${state.categories.map((c) => `<button class="row" data-action="edit-cat" data-id="${c.id}">
        <span class="dot" style="background:${esc(c.color)}"></span><span>${esc(c.icon)}</span>
        <span class="grow name">${esc(c.name)}</span><span class="muted">›</span>
      </button>`).join('') || '<p class="empty">Sin categorías</p>'}</div>
    <button class="btn ghost block" data-action="new-cat">+ Nueva categoría</button>

    <h3 class="section">⏰ Recordatorios</h3>
    <div class="card pad">
      <p>${notifText}</p>
      ${notif === 'default' ? '<button class="btn primary block" data-action="notif">Activar avisos</button>' : ''}
      <p class="sub">Pon una hora de recordatorio en cada objetivo. Importante: el aviso solo salta si la app está abierta o se abrió hace poco; una app web sin servidor no puede despertar el móvil a una hora concreta.</p>
    </div>

    <h3 class="section">💾 Copia de seguridad</h3>
    <div class="card pad">
      <p class="sub">Los datos se guardan solo en este móvil. Descarga una copia de vez en cuando para no perderlos o para pasarlos a otro móvil.</p>
      <div class="btn-row wrap">
        <button class="btn" data-action="export">⬇️ Descargar</button>
        ${navigator.canShare ? '<button class="btn" data-action="send-backup">📤 Enviar</button>' : ''}
        <label class="btn">⬆️ Importar<input type="file" accept=".json,application/json" data-change="import" hidden></label>
      </div>
    </div>

    <h3 class="section">📱 Instalar como app</h3>
    <div class="card pad sub">
      <p><b>Android (Chrome):</b> menú ⋮ → «Instalar aplicación» o «Añadir a pantalla de inicio».</p>
      <p><b>iPhone (Safari):</b> botón Compartir → «Añadir a pantalla de inicio».</p>
    </div>

    <h3 class="section">⚠️ Zona peligrosa</h3>
    <button class="btn danger block" data-action="reset">Borrar todos los datos</button>
    <p class="footer">Mis objetivos · v1.0</p>`;
}

/* ==================== Hojas inferiores ==================== */
const emojiPicker = () => `<div class="emojis">${EMOJIS.map((e) => `<button type="button" class="emoji" data-action="pick-emoji" data-e="${e}">${e}</button>`).join('')}</div>`;

const SHEETS = {
  day(s) {
    const k = s.date;
    const t = todayKey();
    const sc = score();
    const m = sc.map[k];
    const r = k > t ? (isFree(k) ? 'free' : 'future') : (m ? m.r : 'none');
    const badge = {
      ok: ['ok', '✅ Día perfecto'], fail: ['fail', '❌ Incompleto'], free: ['free', '😴 Día libre'],
      pending: ['', '⏳ En curso'], none: ['', '— Sin objetivos obligatorios'], future: ['', '📅 Próximamente'],
    }[r];
    const goals = sortGoals(state.goals.filter((g) => scheduledOn(g, k)));
    const canFree = k >= (state.since || t);
    return `<h2>${cap(longDate(k))}</h2>
      <span class="badge ${badge[0]}">${badge[1]}${m && m.delta ? ` · ${signed(m.delta)} ⭐` : ''}</span>
      ${goals.length ? goals.map((g) => goalRow(g, k, k <= t)).join('') : '<p class="empty">No hay objetivos este día.</p>'}
      ${k < t && goals.length ? '<p class="sub">Si se te olvidó apuntar algo, corrígelo aquí y los puntos se recalculan.</p>' : ''}
      ${canFree ? `<button class="btn ${isFree(k) ? '' : 'ghost'} block" data-action="free-day" data-date="${k}">${isFree(k) ? 'Quitar día libre' : '😴 Marcar como día libre'}</button>
        <p class="sub center">Un día libre (vacaciones, enfermedad…) no suma ni resta puntos y no rompe la racha.</p>` : ''}`;
  },

  goalForm(s) {
    const tpl = s.tpl != null ? TEMPLATES[s.tpl] : null;
    const base = { name: '', icon: '🎯', category: state.categories[0] ? state.categories[0].id : '', type: 'check', target: 1, unit: '', freq: { type: 'daily', days: [0, 1, 2, 3, 4], times: 3 }, reminder: '', note: '' };
    let g;
    if (s.id) g = getGoal(s.id);
    else if (tpl) g = Object.assign({}, base, tpl, { category: getCat(tpl.category) ? tpl.category : base.category, freq: Object.assign({}, base.freq, tpl.freq) });
    else g = base;
    if (!g) return null;
    const f = g.freq;
    return `<h2>${s.id ? 'Editar objetivo' : 'Nuevo objetivo'}</h2>
      ${s.id ? '' : `<p class="lbl">💡 Ideas rápidas</p><div class="chips">${TEMPLATES.map((x, i) => `<button type="button" class="chip" data-action="tpl" data-i="${i}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>`}
      <form data-form="goal" data-id="${s.id || ''}" class="form">
        <div class="icon-name">
          <input name="icon" class="icon-input" value="${esc(g.icon)}" maxlength="8" aria-label="Icono" autocomplete="off">
          <input name="name" required value="${esc(g.name)}" placeholder="Nombre del objetivo" autocomplete="off">
        </div>
        ${emojiPicker()}
        <label>Categoría<select name="category"><option value="">Sin categoría</option>${state.categories.map((c) => `<option value="${c.id}" ${g.category === c.id ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')}</select></label>
        <div class="field"><span class="lbl">Tipo</span>
          <div class="seg">${Object.entries(TYPES).map(([k, v]) => `<label><input type="radio" name="type" value="${k}" data-change="gform" ${g.type === k ? 'checked' : ''}><span>${v.icon} ${v.label}</span></label>`).join('')}</div>
          <span class="sub" id="typeHelp"></span>
        </div>
        <div class="two" id="fTarget">
          <label><span id="targetLbl">Cantidad</span><input name="target" type="number" min="0" step="any" inputmode="decimal" value="${g.type === 'count' || g.type === 'time' ? g.target : ''}"></label>
          <label id="fUnit">Unidad<input name="unit" value="${esc(g.unit)}" placeholder="vasos, páginas, km…" autocomplete="off"></label>
        </div>
        <label>Frecuencia<select name="freq" data-change="gform">${Object.entries(FREQS).map(([k, v]) => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <div class="field" id="fDays"><span class="lbl">Qué días</span>
          <div class="wd-pick">${WD.map((d, i) => `<label><input type="checkbox" name="days" value="${i}" ${f.days.includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div>
        </div>
        <label id="fTimes"><span id="timesLbl">Veces</span><input name="times" type="number" min="1" max="31" inputmode="numeric" value="${f.times}"></label>
        <label>⏰ Recordatorio (opcional)<input type="time" name="reminder" value="${esc(g.reminder)}"></label>
        <label>Nota<input name="note" value="${esc(g.note)}" placeholder="Por qué es importante para ti…" autocomplete="off"></label>
        <button class="btn primary block" type="submit">Guardar</button>
        ${s.id ? `<div class="btn-row">
            <button class="btn" type="button" data-action="toggle-pause" data-id="${s.id}">${g.paused ? '▶️ Reanudar' : '⏸ Pausar'}</button>
            <button class="btn danger" type="button" data-action="del-goal" data-id="${s.id}">Eliminar</button>
          </div>
          <p class="sub">Pausado: deja de aparecer y no cuenta para los puntos. Los cambios no alteran los días ya cerrados.</p>` : ''}
      </form>`;
  },

  metaForm(s) {
    const m = s.id ? getMeta(s.id) : { name: '', icon: '🏁', target: '', unit: '', deadline: `${new Date().getFullYear()}-12-31` };
    if (!m) return null;
    return `<h2>${s.id ? 'Editar meta' : 'Nueva meta a largo plazo'}</h2>
      <form data-form="meta" data-id="${s.id || ''}" class="form">
        <div class="icon-name">
          <input name="icon" class="icon-input" value="${esc(m.icon)}" maxlength="8" aria-label="Icono" autocomplete="off">
          <input name="name" required value="${esc(m.name)}" placeholder="Leer 12 libros, correr 500 km…" autocomplete="off">
        </div>
        ${emojiPicker()}
        <div class="two">
          <label>Objetivo<input name="target" type="number" min="0" step="any" inputmode="decimal" required value="${m.target}"></label>
          <label>Unidad<input name="unit" value="${esc(m.unit)}" placeholder="libros, km, €…" autocomplete="off"></label>
        </div>
        <label>Fecha límite (opcional)<input type="date" name="deadline" value="${esc(m.deadline)}"></label>
        <button class="btn primary block" type="submit">Guardar</button>
        ${s.id ? `<button class="btn danger block" type="button" data-action="del-meta" data-id="${s.id}">Eliminar meta</button>` : ''}
      </form>`;
  },

  meta(s) {
    const m = getMeta(s.id);
    if (!m) return null;
    const total = metaTotal(m);
    const pct = Math.min(100, Math.round((total / m.target) * 100));
    const entries = m.entries.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
    return `<div class="sheet-title">
        <span class="g-icon big">${esc(m.icon)}</span>
        <h2>${esc(m.name)}</h2>
        <button class="btn small" data-action="edit-meta" data-id="${m.id}">Editar</button>
      </div>
      <div class="meta-big">${fmtNum(total)} <span class="muted">/ ${fmtNum(m.target)} ${esc(m.unit)}</span></div>
      <div class="progress ${pct >= 100 ? 'ok' : ''}"><i style="width:${pct}%"></i></div>
      <p class="sub">${pct}% · ${metaPace(m)}</p>
      <form data-form="meta-add" data-id="${m.id}" class="inline">
        <input name="amount" inputmode="decimal" placeholder="Cantidad (${esc(m.unit) || 'número'})" required autocomplete="off">
        <button class="btn primary" type="submit">Añadir</button>
        <button class="btn" type="button" data-action="meta-quick" data-id="${m.id}">+1</button>
      </form>
      <h3 class="section">Historial</h3>
      ${entries.length ? `<div class="card rows">${entries.map((e) => `<div class="row">
          <span class="grow">${cap(fmtDate(e.date))}</span>
          <b class="${e.amount >= 0 ? 'delta-pos' : 'delta-neg'}">${e.amount >= 0 ? '+' : ''}${fmtNum(e.amount)}</b>
          <button class="btn small danger" data-action="del-meta-entry" data-id="${m.id}" data-e="${e.id}" aria-label="Eliminar">✕</button>
        </div>`).join('')}</div>` : '<p class="empty">Aún no has añadido progreso.</p>'}`;
  },

  catForm(s) {
    const c = s.id ? getCat(s.id) : { name: '', icon: '📌', color: COLORS[state.categories.length % COLORS.length] };
    if (!c) return null;
    const color = COLORS.includes(c.color) ? c.color : COLORS[0];
    return `<h2>${s.id ? 'Editar categoría' : 'Nueva categoría'}</h2>
      <form data-form="cat" data-id="${s.id || ''}" class="form">
        <div class="icon-name">
          <input name="icon" class="icon-input" value="${esc(c.icon)}" maxlength="8" aria-label="Icono" autocomplete="off">
          <input name="name" required value="${esc(c.name)}" placeholder="Nombre" autocomplete="off">
        </div>
        ${emojiPicker()}
        <div class="field"><span class="lbl">Color</span>
          <div class="swatches">${COLORS.map((x) => `<label class="swatch"><input type="radio" name="color" value="${x}" ${x === color ? 'checked' : ''}><span style="background:${x}"></span></label>`).join('')}</div>
        </div>
        <button class="btn primary block" type="submit">Guardar</button>
        ${s.id ? `<button class="btn danger block" type="button" data-action="del-cat" data-id="${s.id}">Eliminar categoría</button>` : ''}
      </form>`;
  },
};

function updateGoalForm(f) {
  const type = (f.querySelector('input[name="type"]:checked') || {}).value || 'check';
  const sel = f.elements.freq;
  for (const o of sel.options) if (o.value === 'perWeek' || o.value === 'perMonth') o.disabled = type === 'avoid';
  if (type === 'avoid' && (sel.value === 'perWeek' || sel.value === 'perMonth')) sel.value = 'daily';
  const fr = sel.value;
  const per = fr === 'perWeek' || fr === 'perMonth';
  $('#fTarget', f).classList.toggle('hidden', type !== 'count' && type !== 'time');
  $('#fUnit', f).classList.toggle('hidden', type !== 'count');
  $('#targetLbl', f).textContent = (type === 'time' ? 'Minutos' : 'Cantidad') + (per ? ' cada vez' : ' al día');
  $('#fDays', f).classList.toggle('hidden', fr !== 'weekdays');
  $('#fTimes', f).classList.toggle('hidden', !per);
  $('#timesLbl', f).textContent = fr === 'perMonth' ? 'Veces al mes' : 'Veces por semana';
  f.elements.times.max = fr === 'perMonth' ? 31 : 7;
  $('#typeHelp', f).textContent = TYPES[type].help + (per ? ' Cada día que lo cumplas cuenta como una vez.' : '');
}

const sheetKey = (s) => `${s.type}:${s.id || s.date || ''}:${s.tpl == null ? '' : s.tpl}`;

function openSheet(s) { ui.sheets.push(s); renderSheet(); }
function closeSheet() { ui.sheets.pop(); renderSheet(); }

function renderSheet() {
  const root = $('#sheet');
  const panel = $('#sheetPanel');
  if (!ui.sheets.length) {
    root.classList.remove('open');
    panel.innerHTML = '';
    panel.dataset.key = '';
    document.body.classList.remove('noscroll');
    return;
  }
  const s = ui.sheets[ui.sheets.length - 1];
  const html = SHEETS[s.type](s);
  if (html == null) { ui.sheets.pop(); renderSheet(); return; }
  const key = sheetKey(s);
  const scroll = panel.dataset.key === key ? panel.scrollTop : 0;
  panel.innerHTML = `<div class="sheet-bar">
      ${ui.sheets.length > 1 ? '<button class="link" data-action="back">‹ Atrás</button>' : '<span></span>'}
      <span class="handle"></span>
      <button class="icon-btn" data-action="close-all" aria-label="Cerrar">✕</button>
    </div>${html}`;
  panel.dataset.key = key;
  panel.scrollTop = scroll;
  const gf = panel.querySelector('form[data-form="goal"]');
  if (gf) updateGoalForm(gf);
  root.classList.add('open');
  document.body.classList.add('noscroll');
}

/* ==================== Registro diario ==================== */
function setVal(k, gid, v) {
  v = Math.round(v * 100) / 100;
  if (!state.log[k]) state.log[k] = {};
  if (v > 0) state.log[k][gid] = v;
  else delete state.log[k][gid];
  if (!Object.keys(state.log[k]).length) delete state.log[k];
}

function changeLog(el, fn) {
  const g = getGoal(el.dataset.id);
  const k = el.dataset.date;
  const t = todayKey();
  if (!g || !k || k > t) return;
  const wasPerfect = k === t && dayResult(t) === 'ok';
  const wasDone = doneOn(g, k);
  const nv = fn(val(k, g.id), g);
  if (nv === null) return;
  setVal(k, g.id, nv);
  afterLogChange(k);
  commit();
  if (!wasDone && doneOn(g, k) && g.type !== 'avoid' && navigator.vibrate) navigator.vibrate(20);
  if (k === t && !wasPerfect && dayResult(t) === 'ok') {
    toast(`🎉 ¡Día perfecto! ${signed(score().map[t].delta)} ⭐`);
    if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
  }
}

/* ==================== Recordatorios ==================== */
async function notify(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) { await reg.showNotification(title, { body, icon: 'icon.svg', badge: 'icon.svg', tag: 'objetivos' }); return; }
      new Notification(title, { body, icon: 'icon.svg' });
      return;
    } catch (e) { /* aviso dentro de la app */ }
  }
  toast(`⏰ ${body}`);
  if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
}

function checkReminders() {
  const t = todayKey();
  if (isFree(t)) return;
  const now = new Date();
  const hm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  let sent;
  try { sent = JSON.parse(localStorage.getItem(NOTIF_KEY) || '{}'); } catch (e) { sent = {}; }
  if (sent.d !== t || !Array.isArray(sent.ids)) sent = { d: t, ids: [] };
  const due = state.goals.filter((g) => g.reminder && g.reminder <= hm && !sent.ids.includes(g.id) && scheduledOn(g, t)
    && (g.type === 'avoid' ? doneOn(g, t) : !metOn(g, t)));
  if (!due.length) return;
  sent.ids.push(...due.map((g) => g.id));
  localStorage.setItem(NOTIF_KEY, JSON.stringify(sent));
  const body = due.length === 1
    ? `${due[0].icon} ${due[0].type === 'avoid' ? '¡Sigue así! ' : ''}${due[0].name}`
    : `Tienes pendiente: ${due.map((g) => g.icon + ' ' + g.name).join(', ')}`;
  notify('Mis objetivos', body);
}

function tick() {
  const t = todayKey();
  if (t !== ui.day) {
    ui.day = t;
    closeDays();
    commit();
  }
  checkReminders();
}

/* ==================== Copias de seguridad ==================== */
function exportData(share) {
  const name = `objetivos-${todayKey()}.json`;
  const file = new File([JSON.stringify(state, null, 2)], name, { type: 'application/json' });
  if (share && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Copia de mis objetivos' }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Copia descargada');
}

function importFile(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.goals)) throw new Error('formato');
      if (!confirm(`La copia tiene ${plural(d.goals.length, 'objetivo', 'objetivos')}. Se sustituirán todos tus datos actuales. ¿Continuar?`)) return;
      state = normalize(d);
      closeDays();
      ui.sheets = [];
      commit();
      toast('Datos importados');
    } catch (e) {
      alert('El archivo no es una copia válida de esta app.');
    }
  };
  r.readAsText(file);
}

/* ==================== Aviso ==================== */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ==================== Ciclo de render ==================== */
function refresh() { renderView(); renderSheet(); }
function commit() { save(); scoreCache = null; refresh(); }

/* ==================== Acciones ==================== */
const actions = {
  tab(el) {
    ui.tab = el.dataset.tab;
    ui.sheets = [];
    renderSheet();
    renderView();
    window.scrollTo(0, 0);
  },
  'go-today': () => { ui.month = monthStart(new Date()); renderView(); },
  month(el) { ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + Number(el.dataset.d), 1); renderView(); },
  back: () => closeSheet(),
  'close-all': () => { ui.sheets = []; renderSheet(); },
  'open-day': (el) => openSheet({ type: 'day', date: el.dataset.date }),

  'new-goal': () => openSheet({ type: 'goalForm' }),
  'edit-goal': (el) => openSheet({ type: 'goalForm', id: el.dataset.id }),
  tpl(el) { ui.sheets[ui.sheets.length - 1] = { type: 'goalForm', tpl: Number(el.dataset.i) }; renderSheet(); },
  'pick-emoji': (el) => {
    const f = el.closest('form');
    const input = f && f.querySelector('input[name="icon"]');
    if (input) input.value = el.dataset.e;
  },
  'toggle-pause': (el) => {
    const g = getGoal(el.dataset.id);
    if (!g) return;
    g.paused = !g.paused;
    ui.sheets.pop();
    commit();
    toast(g.paused ? 'Objetivo pausado' : 'Objetivo reanudado');
  },
  'del-goal': (el) => {
    const g = getGoal(el.dataset.id);
    if (!g || !confirm(`¿Eliminar «${g.name}» y su historial? Los puntos ya ganados se mantienen.`)) return;
    state.goals = state.goals.filter((x) => x !== g);
    for (const k of Object.keys(state.log)) {
      delete state.log[k][g.id];
      if (!Object.keys(state.log[k]).length) delete state.log[k];
    }
    ui.sheets.pop();
    commit();
    toast('Objetivo eliminado');
  },

  'log-toggle': (el) => changeLog(el, (v) => (v ? 0 : 1)),
  'log-add': (el) => changeLog(el, (v, g) => {
    const d = Number(el.dataset.d) * (g.type === 'count' ? countStep(g) : 1);
    return Math.max(0, v + d);
  }),
  'log-edit': (el) => changeLog(el, (v, g) => {
    const label = g.type === 'time' ? `Minutos de «${g.name}»:` : `Cantidad de «${g.name}»${g.unit ? ` (${g.unit})` : ''}:`;
    const p = prompt(label, fmtNum(v));
    if (p === null) return null;
    const n = parseNum(p);
    if (isNaN(n)) { toast('Valor no válido'); return null; }
    return Math.max(0, n);
  }),
  'free-day': (el) => {
    const k = el.dataset.date;
    if (isFree(k)) {
      delete state.days[k];
      reEval(k);
    } else {
      state.days[k] = 'free';
    }
    commit();
  },

  'new-meta': () => openSheet({ type: 'metaForm' }),
  'edit-meta': (el) => openSheet({ type: 'metaForm', id: el.dataset.id }),
  'open-meta': (el) => openSheet({ type: 'meta', id: el.dataset.id }),
  'meta-quick': (el) => {
    const m = getMeta(el.dataset.id);
    if (!m) return;
    const was = metaTotal(m) >= m.target;
    m.entries.push({ id: uid(), date: todayKey(), amount: 1 });
    commit();
    if (!was && metaTotal(m) >= m.target) toast('🏆 ¡Meta conseguida!');
  },
  'del-meta-entry': (el) => {
    const m = getMeta(el.dataset.id);
    if (!m) return;
    m.entries = m.entries.filter((e) => e.id !== el.dataset.e);
    commit();
  },
  'del-meta': (el) => {
    const m = getMeta(el.dataset.id);
    if (!m || !confirm(`¿Eliminar la meta «${m.name}»?`)) return;
    state.metas = state.metas.filter((x) => x !== m);
    ui.sheets = [];
    commit();
  },

  redeem: (el) => {
    const p = state.prizes.find((x) => x.id === el.dataset.id);
    if (!p) return;
    const cost = PRIZE_COST[p.size];
    if (score().bal < cost) { toast(`Necesitas ${cost} ⭐`); return; }
    if (!confirm(`¿Canjear «${p.name}» por ${cost} ⭐?`)) return;
    state.redeemed.push({ id: uid(), date: todayKey(), name: p.name, cost, size: p.size });
    commit();
    toast('🎁 ¡Disfruta tu premio, te lo has ganado!');
    if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 80]);
  },
  'undo-redeem': (el) => {
    const r = state.redeemed.find((x) => x.id === el.dataset.id);
    if (!r || !confirm(`¿Deshacer el canje de «${r.name}»? Recuperarás ${r.cost} ⭐.`)) return;
    state.redeemed = state.redeemed.filter((x) => x !== r);
    commit();
  },
  'del-prize': (el) => {
    const p = state.prizes.find((x) => x.id === el.dataset.id);
    if (!p || !confirm(`¿Eliminar el premio «${p.name}»?`)) return;
    state.prizes = state.prizes.filter((x) => x !== p);
    commit();
  },

  'new-cat': () => openSheet({ type: 'catForm' }),
  'edit-cat': (el) => openSheet({ type: 'catForm', id: el.dataset.id }),
  'del-cat': (el) => {
    const c = getCat(el.dataset.id);
    if (!c || !confirm(`¿Eliminar la categoría «${c.name}»? Sus objetivos pasarán a «Sin categoría».`)) return;
    state.categories = state.categories.filter((x) => x !== c);
    state.goals.forEach((g) => { if (g.category === c.id) g.category = ''; });
    ui.sheets.pop();
    commit();
  },

  notif: async () => {
    try { await Notification.requestPermission(); } catch (e) { /* ignorar */ }
    renderView();
  },
  'export': () => exportData(false),
  'send-backup': () => exportData(true),
  reset: () => {
    if (!confirm('¿Borrar TODOS los datos (objetivos, historial y puntos)? No se puede deshacer.')) return;
    state = normalize(defaults());
    localStorage.removeItem(NOTIF_KEY);
    ui.sheets = [];
    commit();
    toast('Datos borrados');
  },
};

/* ==================== Formularios ==================== */
const forms = {
  goal(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const type = String(fd.get('type') || 'check');
    let ftype = String(fd.get('freq') || 'daily');
    if (type === 'avoid' && (ftype === 'perWeek' || ftype === 'perMonth')) ftype = 'daily';
    const days = fd.getAll('days').map(Number);
    if (ftype === 'weekdays' && !days.length) { alert('Elige al menos un día de la semana.'); return; }
    const times = Math.min(ftype === 'perMonth' ? 31 : 7, Math.max(1, parseInt(fd.get('times'), 10) || 1));
    let target = 1;
    if (type === 'count' || type === 'time') {
      target = parseNum(fd.get('target'));
      if (!(target > 0)) { alert(type === 'time' ? 'Indica cuántos minutos.' : 'Indica la cantidad objetivo.'); return; }
    }
    const data = {
      name,
      icon: String(fd.get('icon') || '').trim() || '🎯',
      category: String(fd.get('category') || ''),
      type,
      target,
      unit: type === 'count' ? String(fd.get('unit') || '').trim() : '',
      freq: { type: ftype, days: ftype === 'weekdays' ? days : [0, 1, 2, 3, 4, 5, 6], times },
      reminder: String(fd.get('reminder') || ''),
      note: String(fd.get('note') || '').trim(),
    };
    const id = f.dataset.id;
    if (id) {
      const g = getGoal(id);
      if (g) Object.assign(g, data);
    } else {
      const t = todayKey();
      state.goals.push(Object.assign({ id: uid(), start: t, paused: false }, data));
      if (!state.since) state.since = t;
    }
    ui.sheets.pop();
    commit();
    toast('Objetivo guardado');
  },

  meta(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    const target = parseNum(fd.get('target'));
    if (!name) return;
    if (!(target > 0)) { alert('Indica un objetivo mayor que 0.'); return; }
    const data = {
      name,
      icon: String(fd.get('icon') || '').trim() || '🏁',
      target,
      unit: String(fd.get('unit') || '').trim(),
      deadline: String(fd.get('deadline') || ''),
    };
    const id = f.dataset.id;
    if (id) {
      const m = getMeta(id);
      if (m) Object.assign(m, data);
      ui.sheets.pop();
    } else {
      const m = Object.assign({ id: uid(), start: todayKey(), entries: [] }, data);
      state.metas.push(m);
      ui.sheets[ui.sheets.length - 1] = { type: 'meta', id: m.id };
    }
    commit();
    toast('Meta guardada');
  },

  'meta-add': (f) => {
    const m = getMeta(f.dataset.id);
    const n = parseNum(new FormData(f).get('amount'));
    if (!m) return;
    if (isNaN(n) || n === 0) { toast('Cantidad no válida'); return; }
    const was = metaTotal(m) >= m.target;
    m.entries.push({ id: uid(), date: todayKey(), amount: n });
    commit();
    toast(!was && metaTotal(m) >= m.target ? '🏆 ¡Meta conseguida!' : 'Progreso añadido');
  },

  prize(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    state.prizes.push({ id: uid(), name, size: fd.get('size') === 'big' ? 'big' : 'small' });
    commit();
    toast('Premio añadido');
  },

  cat(f) {
    const fd = new FormData(f);
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const data = { name, icon: String(fd.get('icon') || '').trim() || '📌', color: String(fd.get('color') || COLORS[0]) };
    const id = f.dataset.id;
    if (id) {
      const c = getCat(id);
      if (c) Object.assign(c, data);
    } else {
      state.categories.push(Object.assign({ id: uid() }, data));
    }
    ui.sheets.pop();
    commit();
    toast('Categoría guardada');
  },
};

const changes = {
  gform: (el) => updateGoalForm(el.form),
  'import': (el) => {
    importFile(el.files && el.files[0]);
    el.value = '';
  },
};

/* ==================== Eventos ==================== */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});

document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  if (fn) fn(f);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = changes[el.dataset.change];
  if (fn) fn(el);
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') tick();
});

/* ==================== Inicio ==================== */
if (closeDays()) save();
renderView();
setInterval(tick, 30000);
setTimeout(checkReminders, 3000);

if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
