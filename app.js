'use strict';
/* CUTTA — personal cut companion. Offline PWA, all data stays in this browser (localStorage). */

const KEY = 'cutta.v1';
const VERSION = 1;

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const dkey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => dkey(new Date());
const r5 = (x) => Math.round(x / 5) * 5;
const r10 = (x) => Math.round(x / 10) * 10;
const fmt1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = (o) => JSON.parse(JSON.stringify(o));
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const LONGDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SLOT = {
  b: { label: 'Breakfast', when: 'After alarm' },
  pg: { label: 'Post-gym', when: 'Leaving the gym' },
  l: { label: 'Lunch', when: 'At work' },
  d: { label: 'Dinner', when: 'Arriving home' },
  s: { label: 'Studio snack', when: "Kid's asleep" }
};
const DAY_SLOTS = { gym: ['b', 'pg', 'l', 'd', 's'], rest: ['b', 'l', 'd', 's'] };
const WEIGHT = { b: 0.8, l: 1, d: 1, pg: 0, s: 0 };

/* ---------- defaults ---------- */
function defaults() {
  const I = {
    thigh: ['Chicken thigh fillet', 125, 19], breast: ['Chicken breast', 110, 23], mince: ['Chicken mince', 140, 17],
    rice: ['Rice, dry', 350, 7], pasta: ['Pasta, dry', 355, 12], potato: ['Potatoes', 77, 2],
    broc: ['Broccoli, frozen', 34, 2.8], carrot: ['Carrots + peppers', 35, 1], veg: ['Frozen veg mix', 40, 2], cuc: ['Cucumber + tomato', 18, 0.8],
    teri: ['Teriyaki sauce', 120, 3], chili: ['Sweet chili sauce', 200, 0.5], mayo: ['Light mayo', 270, 1], ketchup: ['Ketchup, no sugar', 40, 1],
    passata: ['Passata', 30, 1.5], coco: ['Light coconut milk', 120, 1], oil: ['Oil', 900, 0], tuna: ['Tuna in water, drained', 110, 25],
    skyr: ['Skyr', 63, 11], oats: ['Oats', 370, 13], apple: ['Apple', 52, 0.3], egg: ['Eggs', 143, 13], bread: ['Rye bread', 230, 8],
    varske: ['Cottage cheese 0.5%', 80, 17], honey: ['Honey', 300, 0], whey: ['Whey protein', 400, 75], pudding: ['Protein pudding', 75, 10],
    chips: ['Chips', 540, 6]
  };
  const ingredients = {};
  Object.entries(I).forEach(([id, [n, k, p]]) => { ingredients[id] = { n, unit: 'g', k, p }; });
  ingredients.beer0 = { n: '0% beer', unit: 'ml', k: 14, p: 0.3 };
  ingredients.kib = { n: 'Chicken kibinas', unit: 'pc', k: 650, p: 20 };
  ingredients.coffee = { n: 'Coffee, sugar + cream', unit: 'pc', k: 50, p: 0.5, noShop: true };
  const it = (i, q, fixed) => ({ i, q, fixed: !!fixed });
  const recipes = [
    { id: 'kib', slot: 'b', name: 'Kibinas + coffee', tag: 'Gym mornings · fuel before training', items: [it('kib', 1, 1), it('coffee', 2, 1)] },
    { id: 'skyr', slot: 'b', name: 'Skyr bowl', tag: '5 min · high protein', items: [it('skyr', 300), it('oats', 40), it('apple', 150, 1)] },
    { id: 'eggs', slot: 'b', name: 'Eggs, cottage cheese + rye', tag: '10 min · savoury', items: [it('egg', 165), it('varske', 100), it('bread', 60), it('cuc', 150, 1)] },
    { id: 'shake', slot: 'pg', name: 'Whey shake + creatine', tag: 'Straight after training', items: [it('whey', 60, 1)] },
    { id: 'teri', slot: 'l', name: 'Teriyaki chicken + rice', tag: 'Meal prep · box A', items: [it('thigh', 200), it('rice', 70), it('broc', 150, 1), it('teri', 20, 1)] },
    { id: 'breast', slot: 'l', name: 'Chicken breast + roast potatoes', tag: 'Meal prep · box B', items: [it('breast', 200), it('potato', 300), it('carrot', 150, 1), it('oil', 5, 1), it('mayo', 20, 1)] },
    { id: 'tuna', slot: 'l', name: 'Tuna rice bowl', tag: 'No cooking · 5 min', items: [it('tuna', 200), it('rice', 70), it('cuc', 100, 1), it('chili', 20, 1), it('mayo', 15, 1)] },
    { id: 'bolo', slot: 'd', name: 'Chicken bolognese', tag: 'Family dinner · weigh your plate', items: [it('mince', 170), it('pasta', 80), it('passata', 150, 1), it('carrot', 50, 1)] },
    { id: 'thighs', slot: 'd', name: 'Oven thighs + potatoes', tag: 'Family dinner · one tray', items: [it('thigh', 180), it('potato', 300), it('broc', 150, 1), it('oil', 5, 1), it('ketchup', 20, 1)] },
    { id: 'curry', slot: 'd', name: 'Chicken curry + rice', tag: 'Family dinner · 25 min', items: [it('breast', 180), it('rice', 70), it('veg', 150, 1), it('coco', 50, 1)] },
    { id: 'pud', slot: 's', name: 'Protein pudding', tag: 'Studio snack · sweet', items: [it('pudding', 200, 1)] },
    { id: 'vars', slot: 's', name: 'Cottage cheese + honey', tag: 'Studio snack · most protein', items: [it('varske', 200, 1), it('honey', 10, 1)] },
    { id: 'studio', slot: 's', name: '25 g chips + 0% beer', tag: 'Studio snack · the ritual', items: [it('chips', 25, 1), it('beer0', 500, 1)] }
  ];
  const ex = (n, w, sets, reps, step = 2.5) => ({ id: uid(), n, w, sets, reps, step });
  return {
    v: VERSION,
    profile: { w: 96.5, h: 174, a: 35, sex: 'm', act: 1.45, pace: 0.75, protPerKg: 1.7 },
    ingredients, recipes,
    plan: { gym: { b: 'kib', pg: 'shake', l: 'teri', d: 'bolo', s: 'pud' }, rest: { b: 'skyr', l: 'breast', d: 'thighs', s: 'vars' } },
    slotTimes: { b: '07:30', pg: '09:30', l: '12:30', d: '18:30', s: '21:30' },
    gymDays: [2, 4, 6],
    program: {
      2: { name: 'Chest + triceps', ex: [ex('Bench press', 40, 4, 8), ex('Incline dumbbell press', 16, 3, 10, 2), ex('Cable fly', 15, 3, 12), ex('Triceps pushdown', 20, 3, 12), ex('Overhead triceps extension', 15, 3, 12)] },
      4: { name: 'Back + biceps', ex: [ex('Lat pulldown', 40, 4, 10), ex('Seated cable row', 40, 3, 10), ex('Assisted pull-ups (assist kg)', 30, 3, 6, -2.5), ex('Barbell curl', 20, 3, 10), ex('Hammer curl', 10, 3, 12, 2)] },
      6: { name: 'Legs + abs', ex: [ex('Squat machine', 30, 4, 8), ex('Romanian deadlift', 40, 3, 10), ex('Leg press', 80, 3, 12, 5), ex('Leg curl', 30, 3, 12), ex('Cable crunch', 25, 3, 15)] }
    },
    logs: { meals: {}, extras: {}, override: {}, steps: {}, studio: {}, sets: {}, due: {} },
    weights: [{ d: today(), kg: 96.5 }],
    gymHistory: [],
    prep: { week: '', shop: {}, steps: {} },
    settings: { shortcuts: true, remindName: 'CUTTA Remind', stepsName: 'CUTTA Steps', gapMin: 240, kitchenMin: 60, stepGoal: 10000, weighDay: 4 }
  };
}

/* ---------- store ---------- */
let S;
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const base = defaults();
      S = { ...base, ...d, logs: { ...base.logs, ...(d.logs || {}) }, settings: { ...base.settings, ...(d.settings || {}) }, profile: { ...base.profile, ...(d.profile || {}) } };
      return;
    }
  } catch (e) { /* fall through to defaults */ }
  S = defaults();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save — storage full?'); } }

/* ---------- UI state (not persisted) ---------- */
const U = { tab: 'today', rSlot: 'l', gymDay: null, draft: null, restEnd: 0, sheet: null };

/* ---------- nutrition engine ---------- */
function nut(i, q) {
  const ing = S.ingredients[i];
  if (!ing) return [0, 0];
  return ing.unit === 'pc' ? [ing.k * q, ing.p * q] : [ing.k * q / 100, ing.p * q / 100];
}
function targets() {
  const P = S.profile;
  const bmr = 10 * P.w + 6.25 * P.h - 5 * P.a + (P.sex === 'm' ? 5 : -161);
  const tdee = r10(bmr * P.act);
  const base = r10(tdee * P.pace);
  return { bmr, tdee, base, gym: r10(base * 1.05), rest: r10(base * 0.95), prot: r5(P.protPerKg * P.w), lossWk: (tdee - base) * 7 / 7700 };
}
function recipeById(id) { return S.recipes.find((r) => r.id === id); }
function dayTypeFor(date) {
  const k = dkey(date);
  if (S.logs.override[k]) return S.logs.override[k];
  return S.gymDays.includes(date.getDay()) ? 'gym' : 'rest';
}
function planFor(type, choice) {
  const T = targets();
  const target = type === 'gym' ? T.gym : T.rest;
  const rows = DAY_SLOTS[type].map((slot) => {
    const r = recipeById(choice[slot]) || S.recipes.find((x) => x.slot === slot);
    let fk = 0, sk = 0;
    (r ? r.items : []).forEach((x) => { const k = nut(x.i, x.q)[0]; if (x.fixed || S.ingredients[x.i]?.unit === 'pc') fk += k; else sk += k; });
    return { slot, r, fk, sk };
  });
  const fixedAll = rows.reduce((a, x) => a + x.fk, 0);
  const wSum = rows.reduce((a, x) => a + (x.sk > 0 ? WEIGHT[x.slot] : 0), 0) || 1;
  const budget = Math.max(0, target - fixedAll);
  return rows.map((x) => {
    if (!x.r) return { ...x, items: [], k: 0, p: 0 };
    const f = x.sk > 0 ? Math.min(1.8, Math.max(0.5, (budget * WEIGHT[x.slot] / wSum) / x.sk)) : 1;
    let k = 0, p = 0;
    const items = x.r.items.map((it) => {
      const ing = S.ingredients[it.i] || { n: '?', unit: 'g' };
      const scaled = !it.fixed && ing.unit !== 'pc';
      const q = scaled ? Math.max(5, r5(it.q * f)) : it.q;
      const [kk, pp] = nut(it.i, q); k += kk; p += pp;
      return { i: it.i, n: ing.n, q, unit: ing.unit, scaled };
    });
    return { ...x, items, k: r5(k), p: Math.round(p) };
  });
}
const qtxt = (q, unit) => unit === 'pc' ? `${q} pc` : unit === 'ml' ? `${q} ml` : `${q} g`;

/* ---------- today state ---------- */
function todayInfo() {
  const now = new Date();
  const k = today();
  const type = dayTypeFor(now);
  const T = targets();
  const rows = planFor(type, S.plan[type]);
  const done = S.logs.meals[k] || {};
  const extras = S.logs.extras[k] || [];
  let kE = 0, pE = 0;
  rows.forEach((x) => { if (done[x.slot]) { kE += x.k; pE += x.p; } });
  extras.forEach((e) => { kE += e.k; pE += e.p; });
  const target = type === 'gym' ? T.gym : T.rest;
  const next = rows.find((x) => !done[x.slot]);
  return { now, k, type, T, rows, done, extras, kE, pE, target, next };
}
function dueFor(slot) {
  const k = today();
  const d = S.logs.due[k]?.[slot];
  if (d) return d;
  const [h, m] = (S.slotTimes[slot] || '12:00').split(':').map(Number);
  const t = new Date(); t.setHours(h, m, 0, 0);
  return t.getTime();
}
function countdownTxt(next) {
  if (!next) return { main: 'Done', sub: 'All meals logged today', pct: 100 };
  const ms = dueFor(next.slot) - Date.now();
  const lab = SLOT[next.slot].label;
  if (ms <= 0) {
    const over = Math.round(-ms / 60000);
    return { main: 'Now', sub: over > 1 ? `${lab} · ${over} min overdue` : `${lab} · time to eat`, pct: 100 };
  }
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  return { main: `${h}:${pad2(m)}:${pad2(ss)}`, sub: `${lab} · ${SLOT[next.slot].when.toLowerCase()}`, pct: Math.max(0, Math.min(100, 100 - ms / 144000)) };
}

/* ---------- shortcuts bridge ---------- */
function runShortcut(name, text) {
  if (!S.settings.shortcuts) return;
  let url = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}`;
  if (text != null) url += `&input=text&text=${encodeURIComponent(text)}`;
  window.location.href = url;
}
function scheduleNext(info) {
  const k = today();
  const next = info.rows.find((x) => !(S.logs.meals[k] || {})[x.slot]);
  if (!next) return;
  const now = Date.now();
  let due = dueFor(next.slot);
  if (due < now + 30 * 60000) due = now + S.settings.gapMin * 60000;
  (S.logs.due[k] = S.logs.due[k] || {})[next.slot] = due;
  save();
  const fresh = todayInfo();
  const mins = Math.max(1, Math.round((due - now) / 60000));
  const msg = `${SLOT[next.slot].label}: ${next.r.name} — ${Math.max(0, fresh.target - fresh.kE)} kcal / ${Math.max(0, fresh.T.prot - fresh.pE)} g protein left`;
  runShortcut(S.settings.remindName, `${mins}|${msg}`);
}

/* ---------- icons ---------- */
const IC = {
  today: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  recipes: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  prep: 'M4 9h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 9V6h6v3',
  weight: 'M4 17l5-5 4 3 7-8',
  gym: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12',
  user: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  check: 'M5 12l5 5L20 7',
  plus: 'M12 5v14M5 12h14',
  steps: 'M8 4c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5zM16 10c2 0 3 2 3 5s-1 5-3 5-3-2-3-5 1-5 3-5z',
  clock: 'M12 5a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 9v4l2 2M10 2h4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  sync: 'M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2M20 4v5h-5M4 20v-5h5'
};
const svg = (d, s = 20, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

/* ---------- screens ---------- */
function header() {
  return `<div class="top"><div class="brand d">CUTTA</div><button class="iconbtn" data-a="tab" data-t="profile" aria-label="Profile and settings">${svg(IC.user, 17)}</button></div>`;
}
function title(cap, h) { return `<div style="padding:0 2px"><div class="cap">${esc(cap)}</div><div class="h1 d">${esc(h)}</div></div>`; }

function scrToday() {
  const I = todayInfo();
  const now = I.now;
  const CO = 2 * Math.PI * 86, CI = 2 * Math.PI * 70;
  const kPct = Math.min(1, I.kE / I.target), pPct = Math.min(1, I.pE / I.T.prot);
  const steps = S.logs.steps[I.k] || 0;
  const stepPct = Math.min(100, steps / S.settings.stepGoal * 100);
  const cd = countdownTxt(I.next);
  const studio = !!S.logs.studio[I.k];
  const meals = I.rows.map((x) => {
    const done = !!I.done[x.slot], isNow = I.next && I.next.slot === x.slot;
    const detail = x.items.filter((it) => it.scaled || x.items.length <= 2).slice(0, 3).map((it) => `${esc(it.n)} ${qtxt(it.q, it.unit)}`).join(' · ');
    return `<div class="row ${done ? 'done' : ''}">
      <button class="chk ${done ? 'on' : ''} ${isNow ? 'now' : ''}" data-a="meal" data-s="${x.slot}" aria-label="Mark ${esc(SLOT[x.slot].label)} as eaten">${done ? `<span style="color:#0E0F11">${svg(IC.check, 16, 3)}</span>` : ''}</button>
      <div style="flex:1;min-width:0">
        <div style="display:flex;gap:8px;align-items:center"><span class="tag">${esc(SLOT[x.slot].when.toUpperCase())}</span>${isNow ? '<span class="now">· NEXT</span>' : ''}</div>
        <div style="font-size:15px;font-weight:500;margin-top:3px">${esc(x.r ? x.r.name : 'Pick a recipe')}</div>
        <div class="small mut" style="margin-top:3px;line-height:1.45">${detail}</div>
      </div>
      <div style="text-align:right;flex-shrink:0"><div class="d" style="font-size:15px;font-weight:600">${x.k}</div><div class="d small prot" style="margin-top:2px;font-weight:500">${x.p} g</div></div>
    </div>`;
  }).join('');
  const extras = I.extras.map((e, idx) => `<div class="row"><div style="flex:1"><div class="tag">EXTRA</div><div style="font-size:15px;font-weight:500;margin-top:3px">${esc(e.n || 'Something else')}</div></div><div style="text-align:right"><div class="d" style="font-size:15px;font-weight:600">${e.k}</div><div class="d small prot">${e.p} g</div></div><button class="chk sm" data-a="delExtra" data-i="${idx}" aria-label="Remove extra">×</button></div>`).join('');
  return `${header()}
  ${title(`${LONGDAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`, I.type === 'gym' ? 'Gym day' : 'Rest day')}
  <div class="card" style="padding:24px 20px 20px;display:flex;flex-direction:column;align-items:center;gap:20px">
    <svg width="196" height="196" viewBox="0 0 196 196" role="img" aria-label="${I.kE} of ${I.target} kcal, ${I.pE} of ${I.T.prot} g protein">
      <defs><linearGradient id="silv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F3F5"/><stop offset="0.55" stop-color="#C2C6CB"/><stop offset="1" stop-color="#7F848A"/></linearGradient></defs>
      <circle cx="98" cy="98" r="86" fill="none" stroke="#1F2023" stroke-width="9"/>
      <circle cx="98" cy="98" r="86" fill="none" stroke="url(#silv)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(kPct * CO).toFixed(1)} ${CO.toFixed(1)}" transform="rotate(-90 98 98)"/>
      <circle cx="98" cy="98" r="70" fill="none" stroke="#1F2023" stroke-width="7"/>
      <circle cx="98" cy="98" r="70" fill="none" stroke="#B0384F" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(pPct * CI).toFixed(1)} ${CI.toFixed(1)}" transform="rotate(-90 98 98)"/>
      <text x="98" y="100" text-anchor="middle" fill="#EEF0F2" font-size="40" font-weight="600" font-family="-apple-system,system-ui,sans-serif" letter-spacing="-1">${Math.max(0, I.target - I.kE)}</text>
      <text x="98" y="124" text-anchor="middle" fill="#8B8F95" font-size="12" font-family="-apple-system,system-ui,sans-serif">kcal left</text>
    </svg>
    <div class="grid2" style="width:100%;gap:0">
      <div style="padding:0 6px"><div class="small mut" style="display:flex;align-items:center;gap:7px"><span style="width:6px;height:6px;background:#C9CCD1"></span>Calories</div><div class="d" style="font-size:19px;font-weight:600;margin-top:4px">${I.kE} <span style="color:#62666C;font-weight:500">/ ${I.target}</span></div></div>
      <div style="border-left:1px solid var(--line);padding-left:18px"><div class="small mut" style="display:flex;align-items:center;gap:7px"><span style="width:6px;height:6px;background:#B0384F"></span>Protein</div><div class="d" style="font-size:19px;font-weight:600;margin-top:4px">${I.pE} <span style="color:#62666C;font-weight:500">/ ${I.T.prot} g</span></div></div>
    </div>
  </div>
  <div class="grid2">
    <button class="card pad" data-a="syncSteps" style="text-align:left;display:flex;flex-direction:column;gap:10px">
      <div class="sb small mut" style="width:100%"><span>Steps</span>${svg(IC.sync, 14)}</div>
      <div class="d" style="font-size:24px;font-weight:600;line-height:1">${steps.toLocaleString('en-US').replace(/,/g, ' ')}</div>
      <div class="bar" style="width:100%"><div style="width:${stepPct}%;background:linear-gradient(90deg,#8C9096,#E6E8EB)"></div></div>
      <div class="xs mut">of ${S.settings.stepGoal.toLocaleString('en-US').replace(/,/g, ' ')} · tap to update</div>
    </button>
    <div class="card pad" style="display:flex;flex-direction:column;gap:10px">
      <div class="sb small mut"><span>Next meal</span>${svg(IC.clock, 14)}</div>
      <div class="d" id="cdMain" style="font-size:24px;font-weight:600;line-height:1">${cd.main}</div>
      <div class="bar"><div id="cdBar" style="width:${cd.pct}%;background:#B0384F"></div></div>
      <div class="xs mut" id="cdSub">${esc(cd.sub)}</div>
    </div>
  </div>
  <div class="card seg"><button class="${I.type === 'gym' ? 'on' : ''}" data-a="dayType" data-v="gym">Gym day</button><button class="${I.type === 'rest' ? 'on' : ''}" data-a="dayType" data-v="rest">Rest day</button></div>
  <div>
    <div class="sb" style="padding:0 2px 12px"><div class="h2 d">Plan</div><div class="cap">${Object.values(I.done).filter(Boolean).length} of ${I.rows.length}</div></div>
    <div class="card">${meals}${extras}</div>
    <button class="btn sec" data-a="extra" style="margin-top:10px;height:44px;font-weight:500;font-size:14px">+ Ate something else</button>
  </div>
  <button class="card pad" data-a="studio" style="display:flex;align-items:center;gap:14px;text-align:left;${studio ? 'background:linear-gradient(180deg,#5A1724,#3A0E17);box-shadow:0 0 0 1px rgba(222,122,140,.25)' : ''}">
    <span style="width:40px;height:40px;border-radius:3px;display:flex;align-items:center;justify-content:center;flex-shrink:0;${studio ? 'background:rgba(255,255,255,.14);color:#F3E9EB' : 'background:var(--met);color:#0E0F11'}">${svg(IC.moon, 18)}</span>
    <span style="flex:1"><span style="display:block;font-size:15px;font-weight:500">${studio ? 'Studio mode is on' : "Kid's asleep"}</span><span class="small" style="display:block;margin-top:3px;line-height:1.45;color:${studio ? '#E6CFD3' : 'var(--mut)'}">${studio ? `Snack, then the kitchen closes. Reminder in ${S.settings.kitchenMin} min.` : 'Starts studio mode · snack, then kitchen closes'}</span></span>
  </button>`;
}

function scrRecipes() {
  const type = dayTypeFor(new Date());
  const rType = U.rSlot === 'pg' ? 'gym' : type;
  const chips = Object.entries(SLOT).map(([id, v]) => `<button class="chip ${U.rSlot === id ? 'on' : ''}" data-a="rSlot" data-s="${id}">${id === 's' ? 'Snack' : v.label}</button>`).join('');
  const cards = S.recipes.filter((r) => r.slot === U.rSlot).map((r) => {
    const row = planFor(rType, { ...S.plan[rType], [r.slot]: r.id }).find((x) => x.slot === r.slot);
    const inGym = S.plan.gym[r.slot] === r.id, inRest = S.plan.rest[r.slot] === r.id;
    const lines = row.items.map((it) => `<div class="sb" style="font-size:13px"><span style="color:#A4A8AE">${esc(it.n)}</span><span class="d" style="font-weight:600;color:${it.scaled ? '#F2F3F5' : 'var(--mut)'}">${qtxt(it.q, it.unit)}</span></div>`).join('');
    const btn = (t, on, lbl) => `<button class="btn ${on ? 'sec' : 'pri'}" style="height:42px;font-size:13px;font-weight:500;${on ? 'color:var(--mut)' : ''}" data-a="usePlan" data-r="${r.id}" data-t="${t}">${on ? `✓ ${lbl}` : `Use · ${lbl}`}</button>`;
    return `<div class="card pad" style="display:flex;flex-direction:column;gap:14px">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start">
        <div><div style="font-size:16px;font-weight:600">${esc(r.name)}</div><div class="small mut" style="margin-top:4px">${esc(r.tag || '')}</div></div>
        <div style="text-align:right;flex-shrink:0"><div class="d" style="font-size:17px;font-weight:600">${row.k}<span class="small mut" style="font-weight:500"> kcal</span></div><div class="d small prot" style="margin-top:2px;font-weight:500">${row.p} g protein</div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px;border-top:1px solid var(--line);padding-top:14px">${lines}</div>
      <div style="display:flex;gap:8px">${r.slot === 'pg' ? btn('gym', inGym, 'Gym days') : btn('gym', inGym, 'Gym days') + btn('rest', inRest, 'Rest days')}<button class="iconbtn" style="height:42px;width:46px;flex-shrink:0" data-a="editRecipe" data-r="${r.id}" aria-label="Edit recipe">${svg(IC.edit, 16)}</button></div>
    </div>`;
  }).join('');
  return `${header()}${title(`Scaled to your ${type === 'gym' ? 'gym' : 'rest'} day targets`, 'Recipes')}
  <div class="chips">${chips}</div>
  ${U.rSlot === 'pg' && type === 'rest' ? '<div class="small mut" style="margin-top:-6px">Gym days only</div>' : ''}
  ${cards || '<div class="card pad mut">No recipes here yet.</div>'}
  <div class="grid2"><button class="btn pri" data-a="newRecipe">+ New recipe</button><button class="btn sec" data-a="ingredients">Ingredients</button></div>
  <div class="small" style="color:var(--dim);line-height:1.5">Bright amounts scale with your calorie target. Sauces, veg and fixed items stay the same.</div>`;
}

function weekDates() {
  const d = new Date(); const dow = (d.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(d); mon.setDate(d.getDate() - dow + (d.getDay() === 0 ? 7 : 0));
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return x; });
}
function prepData() {
  const dates = weekDates();
  const wk = dkey(dates[0]);
  if (S.prep.week !== wk) { S.prep = { week: wk, shop: {}, steps: {} }; save(); }
  const agg = {}, boxes = {};
  dates.forEach((dt, idx) => {
    const type = dayTypeFor(dt);
    planFor(type, S.plan[type]).forEach((row) => {
      if (row.slot === 'l' && idx < 5 && row.r) { boxes[row.r.id] = boxes[row.r.id] || { r: row.r, n: 0, days: [], items: {} }; const b = boxes[row.r.id]; b.n++; b.days.push(idx); row.items.forEach((it) => { if (it.scaled) b.items[it.i] = (b.items[it.i] || 0) + it.q; }); }
      row.items.forEach((it) => { if (S.ingredients[it.i]?.noShop) return; agg[it.i] = (agg[it.i] || 0) + it.q; });
    });
  });
  return { wk, agg, boxes };
}
function niceQty(q, unit) {
  if (unit === 'pc') return `${q} pc`;
  if (unit === 'ml') return q >= 1000 ? `${fmt1(q / 1000)} l` : `${q} ml`;
  return q >= 1000 ? `${fmt1(q / 1000)} kg` : `${q} g`;
}
function scrPrep() {
  const P = prepData();
  const boxList = Object.values(P.boxes);
  const totalBoxes = boxList.reduce((a, b) => a + b.n, 0);
  const freezeN = boxList.reduce((a, b) => a + b.days.filter((d) => d >= 3).length, 0);
  const stepsDef = [
    ...boxList.map((b) => ({ id: 'cook-' + b.r.id, t: `Cook ${b.r.name} × ${b.n} — ${Object.entries(b.items).map(([i, q]) => `${S.ingredients[i]?.n.toLowerCase()} ${niceQty(q, S.ingredients[i]?.unit)}`).join(', ')}` })),
    { id: 'portion', t: `Portion ${totalBoxes} boxes — weigh each one` },
    { id: 'freeze', t: `Thu–Fri boxes (${freezeN}) into the freezer` },
    { id: 'snacks', t: 'Pre-portion snacks (chips 25 g bags)' }
  ];
  const portioned = !!S.prep.steps.portion, frozen = !!S.prep.steps.freeze;
  const fridge = portioned ? (frozen ? totalBoxes - freezeN : totalBoxes) : 0, freezer = portioned && frozen ? freezeN : 0;
  const steps = stepsDef.map((s, i) => { const on = !!S.prep.steps[s.id]; return `<button class="row" style="width:100%;text-align:left" data-a="prepStep" data-id="${s.id}"><span class="chk sm ${on ? 'on' : ''}" style="${on ? 'color:#0E0F11' : ''}">${on ? '✓' : i + 1}</span><span style="font-size:14px;line-height:1.45" class="${on ? 'strike' : ''}">${esc(s.t)}</span></button>`; }).join('');
  const shop = Object.entries(P.agg).sort((a, b) => (S.ingredients[a[0]]?.n || '').localeCompare(S.ingredients[b[0]]?.n || '')).map(([i, q]) => { const on = !!S.prep.shop[i]; const ing = S.ingredients[i]; return `<button class="row" style="width:100%;text-align:left" data-a="shop" data-i="${i}"><span class="chk sm ${on ? 'on' : ''}" style="width:22px;height:22px">${on ? '<span style="color:#0E0F11">✓</span>' : ''}</span><span style="flex:1;font-size:14px" class="${on ? 'strike' : ''}">${esc(ing?.n)}</span><span class="d small mut">${niceQty(q, ing?.unit)}</span></button>`; }).join('');
  const done = Object.values(S.prep.steps).filter(Boolean).length;
  return `${header()}${title('Sunday · about 3 hours', 'Weekly prep')}
  <div class="grid2"><div class="card pad"><div class="small mut">Fridge</div><div class="d" style="font-size:38px;font-weight:600">${fridge}</div></div><div class="card pad"><div class="small mut">Freezer</div><div class="d prot" style="font-size:38px;font-weight:600">${freezer}</div></div></div>
  <div class="small" style="color:#A6AAB0;line-height:1.5;padding:0 2px">Wednesday evening — move the freezer boxes to the fridge.</div>
  <div><div class="sb" style="padding:0 2px 12px"><div class="h2 d">Cooking</div><div class="cap d">${done} / ${stepsDef.length}</div></div><div class="card">${steps}</div></div>
  <div><div class="sb" style="padding:0 2px 12px"><div class="h2 d">Shopping · this week</div><div class="cap d">${Object.values(S.prep.shop).filter(Boolean).length} / ${Object.keys(P.agg).length}</div></div><div class="card">${shop}</div>
  <div class="small" style="color:var(--dim);line-height:1.5;margin-top:10px">Your portions only. Family dinners: scale the dinner items up for everyone.</div></div>`;
}

function scrWeight() {
  const T = targets();
  const W = S.weights.slice().sort((a, b) => a.d.localeCompare(b.d));
  const last = W[W.length - 1] || { kg: S.profile.w };
  if (U.draft == null) U.draft = last.kg;
  const n = Math.max(8, W.length);
  const first = W[0] || last;
  const xAt = (i) => Math.round((i / (n - 1)) * 300) + 5;
  const lo = Math.min(...W.map((w) => w.kg), first.kg - T.lossWk * (n - 1)) - 0.5, hi = Math.max(...W.map((w) => w.kg)) + 0.5;
  const yAt = (kg) => Math.round(15 + ((hi - kg) / (hi - lo || 1)) * 110);
  const real = W.map((w, i) => `${xAt(i)},${yAt(w.kg)}`).join(' ') + (W.length === 1 ? ` ${xAt(0) + 1},${yAt(W[0].kg)}` : '');
  const proj = Array.from({ length: n }, (_, i) => `${xAt(i)},${yAt(first.kg - T.lossWk * i)}`).join(' ');
  const delta = last.kg - first.kg;
  const hist = W.slice().reverse().slice(0, 8).map((w, i, arr) => { const prev = arr[i + 1]; const dd = prev ? w.kg - prev.kg : 0; return `<div class="row"><span style="flex:1;font-size:14px">${esc(w.d)}</span><span class="d small ${dd <= 0 ? 'mut' : 'prot'}">${prev ? (dd <= 0 ? '−' : '+') + fmt1(Math.abs(dd)) : ''}</span><span class="d" style="font-weight:600;min-width:64px;text-align:right">${fmt1(w.kg)} kg</span></div>`; }).join('');
  return `${header()}${title(`${LONGDAYS[S.settings.weighDay]} morning · before breakfast`, 'Weight')}
  <div class="card" style="padding:24px 18px 18px;display:flex;flex-direction:column;gap:20px">
    <div class="sb" style="align-items:center"><button class="step" data-a="wStep" data-v="-0.1" aria-label="Minus 0.1 kg"><span class="iconbtn" style="width:50px;height:50px;background:var(--well);font-size:20px;color:var(--tx)">−</span></button>
    <div style="text-align:center"><div class="d" style="font-weight:600;font-size:58px;line-height:1">${fmt1(U.draft)}</div><div class="small mut" style="margin-top:8px">kg</div></div>
    <button class="step" data-a="wStep" data-v="0.1" aria-label="Plus 0.1 kg"><span class="iconbtn" style="width:50px;height:50px;background:var(--well);font-size:20px;color:var(--tx)">+</span></button></div>
    <button class="btn pri" data-a="wSave">Save weigh-in</button>
  </div>
  <div class="card pad" style="display:flex;flex-direction:column;gap:14px">
    <div class="sb"><div class="d" style="font-size:17px;font-weight:600">Trend</div><div class="d" style="font-size:14px;font-weight:600;color:${delta <= 0 ? '#E6E8EB' : 'var(--bordT)'}">${W.length > 1 ? `${delta <= 0 ? '−' : '+'}${fmt1(Math.abs(delta))} kg` : `${fmt1(last.kg)} kg`}</div></div>
    <svg width="100%" height="140" viewBox="0 0 310 140" preserveAspectRatio="none" role="img" aria-label="Weight trend against plan">
      <line x1="0" y1="15" x2="310" y2="15" stroke="#1A1B1E"/><line x1="0" y1="70" x2="310" y2="70" stroke="#1A1B1E"/><line x1="0" y1="125" x2="310" y2="125" stroke="#1A1B1E"/>
      <polyline points="${proj}" fill="none" stroke="#4A4D52" stroke-width="1.5" stroke-dasharray="3 6" stroke-linecap="round"/>
      <polyline points="${real}" fill="none" stroke="#C9CCD1" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${xAt(W.length - 1)}" cy="${yAt(last.kg)}" r="4.5" fill="#070708" stroke="#B0384F" stroke-width="2.5"/>
    </svg>
    <div class="sb xs mut"><span>Start ${fmt1(first.kg)} kg</span><span>Plan −${fmt1(T.lossWk)} kg / week</span></div>
  </div>
  <div class="small" style="color:var(--dim);line-height:1.5;padding:0 2px">Saving a weigh-in also updates your profile, so calorie targets and recipe portions follow you down.</div>
  ${hist ? `<div><div class="h2 d" style="padding:0 2px 12px">History</div><div class="card">${hist}</div></div>` : ''}`;
}

function gymDayKey() {
  if (U.gymDay && S.program[U.gymDay]) return U.gymDay;
  const d = new Date().getDay();
  if (S.program[d]) return String(d);
  const keys = Object.keys(S.program).map(Number).sort((a, b) => a - b);
  return String(keys.find((k) => k > d) ?? keys[0]);
}
function scrGym() {
  const dk = gymDayKey();
  const day = S.program[dk];
  const k = today();
  const log = (S.logs.sets[k] = S.logs.sets[k] || {});
  const chips = Object.keys(S.program).sort().map((x) => `<button class="chip ${x === dk ? 'on' : ''}" data-a="gymDay" data-d="${x}">${DAYS[x]} · ${esc(S.program[x].name)}</button>`).join('');
  const rest = U.restEnd > Date.now();
  const cards = (day?.ex || []).map((e) => {
    const arr = log[e.id] || Array(e.sets).fill(false);
    const sets = Array.from({ length: e.sets }, (_, j) => `<button class="set d ${arr[j] ? 'on' : ''}" data-a="set" data-e="${e.id}" data-j="${j}">${arr[j] ? '✓' : j + 1}</button>`).join('');
    return `<div class="card pad" style="display:flex;flex-direction:column;gap:14px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px"><div><div style="font-size:15px;font-weight:600">${esc(e.n)}</div><div class="small mut" style="margin-top:4px">${e.sets} × ${e.reps} · progress ${e.step > 0 ? '+' : ''}${e.step} kg</div></div>
      <div class="step"><button data-a="exW" data-e="${e.id}" data-v="-1" aria-label="Less weight" style="width:36px;height:36px">−</button><span class="d prot" style="min-width:58px;text-align:center;font-weight:600">${e.w} kg</span><button data-a="exW" data-e="${e.id}" data-v="1" aria-label="More weight" style="width:36px;height:36px">+</button></div></div>
      <div style="display:grid;grid-template-columns:repeat(${Math.min(e.sets, 5)},minmax(0,1fr));gap:8px">${sets}</div></div>`;
  }).join('');
  return `${header()}${title(`${DAYS[dk]} program · tap sets as you go`, day ? day.name : 'Gym')}
  <div class="chips">${chips}</div>
  ${cards}
  <button class="btn sec" data-a="restTimer" id="restBtn" style="height:54px">${rest ? `Rest · <span class="d">${restLeft()}</span>` : 'Rest timer · <span class="d">2:00</span>'}</button>
  <div class="grid2"><button class="btn pri" data-a="finishGym">Finish workout</button><button class="btn sec" data-a="editProgram">Edit program</button></div>
  ${S.gymHistory.length ? `<div><div class="h2 d" style="padding:0 2px 12px">Recent</div><div class="card">${S.gymHistory.slice(-5).reverse().map((h) => `<div class="row"><span style="flex:1;font-size:14px">${esc(h.d)} · ${esc(h.name)}</span><span class="small mut">${h.done}/${h.total} exercises</span></div>`).join('')}</div></div>` : ''}`;
}
function restLeft() { const s = Math.max(0, Math.ceil((U.restEnd - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; }

function scrProfile() {
  const P = S.profile, T = targets();
  const stp = (label, val, key, d) => `<div class="row" style="justify-content:space-between"><span style="font-size:15px;color:#A4A8AE">${label}</span><div class="step"><button data-a="prof" data-k="${key}" data-v="${-d}" aria-label="Decrease ${label}">−</button><span class="v d">${val}</span><button data-a="prof" data-k="${key}" data-v="${d}" aria-label="Increase ${label}">+</button></div></div>`;
  const seg = (label, key, opts) => `<div><div class="cap" style="padding:0 2px 10px">${label}</div><div class="card seg">${opts.map(([v, l]) => `<button class="${P[key] === v ? 'on' : ''}" data-a="profSet" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const gymDays = [1, 2, 3, 4, 5, 6, 0].map((d) => `<button class="chip ${S.gymDays.includes(d) ? 'on' : ''}" data-a="gymDayToggle" data-d="${d}" style="flex:1;padding:0">${DAYS[d].slice(0, 2)}</button>`).join('');
  const times = Object.keys(SLOT).map((s) => `<div class="row" style="justify-content:space-between"><span style="font-size:15px;color:#A4A8AE">${SLOT[s].label}</span><input class="in d" style="width:120px;text-align:center" type="time" value="${S.slotTimes[s]}" data-in="slotTime" data-s="${s}"></div>`).join('');
  return `${header()}${title('Set once · everything adapts', 'Profile')}
  <div class="card">${stp('Weight', `${fmt1(P.w)} kg`, 'w', 0.5)}${stp('Height', `${P.h} cm`, 'h', 1)}${stp('Age', P.a, 'a', 1)}</div>
  ${seg('Sex', 'sex', [['m', 'Male'], ['f', 'Female']])}
  ${seg('Activity', 'act', [[1.35, 'Low'], [1.45, 'Medium'], [1.6, 'High']])}
  ${seg('Pace', 'pace', [[0.75, 'Fast cut'], [0.85, 'Steady'], [1, 'Maintain']])}
  <div class="card" style="padding:22px;display:flex;flex-direction:column;gap:18px">
    <div><div class="cap">Daily target</div><div class="d" style="font-size:46px;font-weight:600">${T.base}<span class="mut" style="font-size:16px;font-weight:500"> kcal</span></div></div>
    <div class="grid2" style="row-gap:16px">
      <div><div class="small mut">Gym day</div><div class="d" style="font-size:17px;font-weight:600;margin-top:3px">${T.gym} kcal</div></div>
      <div><div class="small mut">Rest day</div><div class="d" style="font-size:17px;font-weight:600;margin-top:3px">${T.rest} kcal</div></div>
      <div><div class="small mut">Protein</div><div class="d prot" style="font-size:17px;font-weight:600;margin-top:3px">${T.prot} g</div></div>
      <div><div class="small mut">Maintenance</div><div class="d" style="font-size:17px;font-weight:600;margin-top:3px">${T.tdee} kcal</div></div>
    </div>
    <div style="border-top:1px solid var(--line);padding-top:16px;font-size:13px;color:#A4A8AE;line-height:1.5">${P.pace === 1 ? 'Maintenance — weight should stay stable.' : `Expected about ${fmt1(T.lossWk)} kg per week. The first two weeks drop faster (water).`}</div>
  </div>
  <div><div class="cap" style="padding:0 2px 10px">Gym days</div><div style="display:flex;gap:6px">${gymDays}</div></div>
  <div><div class="cap" style="padding:0 2px 10px">Default meal times (reminders adapt to what you log)</div><div class="card">${times}</div></div>
  <div><div class="cap" style="padding:0 2px 10px">Reminders via Shortcuts</div><div class="card">
    <div class="row" style="justify-content:space-between"><span style="font-size:15px">Send reminders</span><button class="chip ${S.settings.shortcuts ? 'on' : ''}" data-a="toggleShortcuts">${S.settings.shortcuts ? 'On' : 'Off'}</button></div>
    <div class="row" style="justify-content:space-between"><span style="font-size:15px;color:#A4A8AE">Kitchen closes after</span><div class="step"><button data-a="kitchen" data-v="-15" aria-label="Less">−</button><span class="v d">${S.settings.kitchenMin} min</span><button data-a="kitchen" data-v="15" aria-label="More">+</button></div></div>
    <div class="row" style="justify-content:space-between"><span style="font-size:15px;color:#A4A8AE">Step goal</span><div class="step"><button data-a="stepGoal" data-v="-1000" aria-label="Less">−</button><span class="v d">${S.settings.stepGoal}</span><button data-a="stepGoal" data-v="1000" aria-label="More">+</button></div></div>
  </div></div>
  <div><div class="cap" style="padding:0 2px 10px">Data · stays on this phone</div><div class="grid2"><button class="btn sec" data-a="export">Export backup</button><button class="btn sec" data-a="import">Import</button></div>
  <button class="btn sec" data-a="reset" style="margin-top:10px;color:var(--bordT)">Reset everything</button>
  <input type="file" id="importFile" accept="application/json,.json" style="display:none"></div>
  <div class="xs" style="color:var(--dim);text-align:center">CUTTA v${VERSION} · offline · no account</div>`;
}

/* ---------- sheets ---------- */
function openSheet(html) { const el = $('#sheet'); el.innerHTML = `<div class="panel">${html}</div>`; el.classList.remove('hidden'); }
function closeSheet() { const el = $('#sheet'); el.classList.add('hidden'); el.innerHTML = ''; U.sheet = null; }

function ingOptions(sel) {
  return Object.entries(S.ingredients).sort((a, b) => a[1].n.localeCompare(b[1].n)).map(([id, g]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(g.n)}</option>`).join('');
}
function recipeSheet() {
  const d = U.sheet.draft;
  const rows = d.items.map((it, idx) => {
    const unit = S.ingredients[it.i]?.unit || 'g';
    return `<div style="display:grid;grid-template-columns:1fr 78px 44px 36px;gap:6px;align-items:center">
      <select class="in" data-in="rItemI" data-idx="${idx}" style="font-size:14px">${ingOptions(it.i)}</select>
      <input class="in d" type="number" inputmode="decimal" value="${it.q}" data-in="rItemQ" data-idx="${idx}" aria-label="Amount in ${unit}">
      <button class="chip ${it.fixed ? 'on' : ''}" style="padding:0;height:44px" data-a="rItemFix" data-idx="${idx}" aria-label="Fixed amount">${it.fixed ? 'fix' : 'scl'}</button>
      <button class="chip" style="padding:0;height:44px" data-a="rItemDel" data-idx="${idx}" aria-label="Remove">×</button></div>`;
  }).join('');
  const slotOpts = Object.entries(SLOT).map(([id, v]) => `<option value="${id}" ${d.slot === id ? 'selected' : ''}>${v.label}</option>`).join('');
  openSheet(`<div class="sb"><div class="h2 d">${U.sheet.isNew ? 'New recipe' : 'Edit recipe'}</div><button class="chip" data-a="closeSheet">Close</button></div>
    <label class="f">Name<input class="in" value="${esc(d.name)}" data-in="rName"></label>
    <div class="grid2"><label class="f">Meal<select class="in" data-in="rSlot">${slotOpts}</select></label><label class="f">Note<input class="in" value="${esc(d.tag || '')}" data-in="rTag"></label></div>
    <div class="small mut">Amounts for a ~600 kcal portion. “scl” = scales with your target, “fix” = always the same (sauces, veg).</div>
    ${rows}
    <button class="btn sec" data-a="rItemAdd" style="height:44px">+ Add ingredient</button>
    <div class="card pad d" id="rTotal" style="font-weight:600"></div>
    <button class="btn pri" data-a="rSave">Save recipe</button>
    ${U.sheet.isNew ? '' : '<button class="btn sec" data-a="rDelete" style="color:var(--bordT)">Delete recipe</button>'}`);
  updateRecipeTotal();
}
function updateRecipeTotal() {
  const el = $('#rTotal'); if (!el || !U.sheet) return;
  let k = 0, p = 0; U.sheet.draft.items.forEach((it) => { const [a, b] = nut(it.i, Number(it.q) || 0); k += a; p += b; });
  el.innerHTML = `${Math.round(k)} kcal · <span class="prot">${Math.round(p)} g protein</span> <span class="small mut" style="font-weight:400">before scaling</span>`;
}
function ingredientSheet(editId) {
  const list = Object.entries(S.ingredients).sort((a, b) => a[1].n.localeCompare(b[1].n)).map(([id, g]) => `<button class="row" style="width:100%;text-align:left" data-a="ingEdit" data-id="${id}"><span style="flex:1;font-size:14px">${esc(g.n)}</span><span class="d small mut">${g.k} kcal · ${g.p} g / ${g.unit === 'pc' ? 'pc' : '100 ' + g.unit}</span></button>`).join('');
  const e = editId ? S.ingredients[editId] : { n: '', unit: 'g', k: '', p: '' };
  U.sheet = { type: 'ing', id: editId || null };
  openSheet(`<div class="sb"><div class="h2 d">Ingredients</div><button class="chip" data-a="closeSheet">Close</button></div>
    <div class="card pad" style="display:flex;flex-direction:column;gap:10px">
      <div class="small mut">${editId ? 'Edit ingredient' : 'Add your own — from the label'}</div>
      <input class="in" id="ingN" placeholder="Name" value="${esc(e.n)}">
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        <select class="in" id="ingU"><option value="g" ${e.unit === 'g' ? 'selected' : ''}>per 100 g</option><option value="ml" ${e.unit === 'ml' ? 'selected' : ''}>per 100 ml</option><option value="pc" ${e.unit === 'pc' ? 'selected' : ''}>per piece</option></select>
        <input class="in d" id="ingK" type="number" inputmode="decimal" placeholder="kcal" value="${e.k}">
        <input class="in d" id="ingP" type="number" inputmode="decimal" placeholder="protein g" value="${e.p}">
      </div>
      <button class="btn pri" data-a="ingSave">${editId ? 'Save' : 'Add ingredient'}</button>
    </div>
    <div class="card">${list}</div>`);
}
function programSheet() {
  const dk = gymDayKey(); const day = S.program[dk];
  const rows = day.ex.map((e, idx) => `<div class="card pad" style="display:flex;flex-direction:column;gap:8px">
    <input class="in" value="${esc(e.n)}" data-in="exN" data-idx="${idx}">
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 44px;gap:6px;align-items:end">
      <label class="f">Sets<input class="in d" type="number" inputmode="numeric" value="${e.sets}" data-in="exSets" data-idx="${idx}"></label>
      <label class="f">Reps<input class="in d" type="number" inputmode="numeric" value="${e.reps}" data-in="exReps" data-idx="${idx}"></label>
      <label class="f">kg<input class="in d" type="number" inputmode="decimal" value="${e.w}" data-in="exW" data-idx="${idx}"></label>
      <label class="f">+kg<input class="in d" type="number" inputmode="decimal" value="${e.step}" data-in="exStep" data-idx="${idx}"></label>
      <button class="chip" style="height:44px;padding:0" data-a="exDel" data-idx="${idx}" aria-label="Remove exercise">×</button>
    </div></div>`).join('');
  openSheet(`<div class="sb"><div class="h2 d">${DAYS[dk]} program</div><button class="chip" data-a="closeSheetRender">Done</button></div>
    <label class="f">Day name<input class="in" value="${esc(day.name)}" data-in="dayName"></label>
    ${rows}
    <button class="btn sec" data-a="exAdd" style="height:44px">+ Add exercise</button>
    <div class="small mut">“+kg” is the jump after a workout where you finish all sets. Use a negative number for assisted machines.</div>`);
}
function stepsSheet() {
  openSheet(`<div class="sb"><div class="h2 d">Steps today</div><button class="chip" data-a="closeSheet">Close</button></div>
    <input class="in d" id="stIn" type="number" inputmode="numeric" placeholder="e.g. 6240" value="${S.logs.steps[today()] || ''}" style="font-size:24px;height:56px;text-align:center">
    <div class="grid2"><button class="btn sec" data-a="stepsFromHealth">1 · Get from Health</button><button class="btn sec" data-a="stepsPaste">2 · Paste</button></div>
    <div class="small mut" style="line-height:1.5">“Get from Health” runs your <b>${esc(S.settings.stepsName)}</b> shortcut, which copies today’s steps. Come back here and tap Paste. Or just type the number from the Health app.</div>
    <button class="btn pri" data-a="stepsSave">Save</button>`);
}
function extraSheet() {
  openSheet(`<div class="sb"><div class="h2 d">Ate something else</div><button class="chip" data-a="closeSheet">Close</button></div>
    <div class="small mut">Be honest — it keeps the numbers useful.</div>
    <input class="in" id="exN" placeholder="What (optional)">
    <div class="grid2"><input class="in d" id="exK" type="number" inputmode="numeric" placeholder="kcal"><input class="in d" id="exP" type="number" inputmode="numeric" placeholder="protein g"></div>
    <div class="chips" style="margin:0">${[['Beer 0.5 l', 215, 2], ['Kibinas', 650, 20], ['Chocolate bar', 250, 3], ['Pizza slice', 280, 12], ['Burger', 600, 30]].map(([n, k, p]) => `<button class="chip" data-a="extraPreset" data-n="${n}" data-k="${k}" data-p="${p}">${n}</button>`).join('')}</div>
    <button class="btn pri" data-a="extraSave">Add</button>`);
}

/* ---------- render ---------- */
function nav() {
  const tabs = [['today', 'Today'], ['recipes', 'Recipes'], ['prep', 'Prep'], ['weight', 'Weight'], ['gym', 'Gym']];
  return `<nav class="nav">${tabs.map(([id, l]) => `<button class="${U.tab === id ? 'on' : ''}" data-a="tab" data-t="${id}" aria-label="${l}">${svg(IC[id])}${l}</button>`).join('')}</nav>`;
}
function render() {
  const scr = { today: scrToday, recipes: scrRecipes, prep: scrPrep, weight: scrWeight, gym: scrGym, profile: scrProfile }[U.tab] || scrToday;
  $('#app').innerHTML = `<div class="wrap">${scr()}</div>${nav()}`;
}
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2200); }

/* ---------- actions ---------- */
const A = {
  tab: (d) => { U.tab = d.t; U.draft = null; render(); window.scrollTo(0, 0); },
  meal: (d) => {
    const k = today(); const m = (S.logs.meals[k] = S.logs.meals[k] || {});
    m[d.s] = !m[d.s]; save(); const info = todayInfo(); render();
    if (m[d.s]) scheduleNext(info);
  },
  dayType: (d) => { S.logs.override[today()] = d.v; save(); render(); },
  studio: () => {
    const k = today(); S.logs.studio[k] = !S.logs.studio[k];
    if (S.logs.studio[k]) { (S.logs.due[k] = S.logs.due[k] || {}).s = Date.now(); }
    save(); render();
    if (S.logs.studio[k]) runShortcut(S.settings.remindName, `${S.settings.kitchenMin}|Kitchen is closed. Water, tea or 0% beer only — go make music.`);
  },
  syncSteps: () => { U.sheet = { type: 'steps' }; stepsSheet(); },
  stepsFromHealth: () => { S.settings.shortcuts = true; runShortcut(S.settings.stepsName); },
  stepsPaste: () => {
    if (!navigator.clipboard?.readText) { toast('Paste not available — type it in'); return; }
    navigator.clipboard.readText().then((t) => { const n = parseInt(String(t).replace(/\D/g, ''), 10); if (n >= 0) { $('#stIn').value = n; } else toast('No number on the clipboard'); }).catch(() => toast('Paste was blocked'));
  },
  stepsSave: () => { const n = parseInt($('#stIn').value, 10); if (!(n >= 0)) { toast('Enter a number'); return; } S.logs.steps[today()] = n; save(); closeSheet(); render(); },
  extra: () => { U.sheet = { type: 'extra' }; extraSheet(); },
  extraPreset: (d) => { $('#exN').value = d.n; $('#exK').value = d.k; $('#exP').value = d.p; },
  extraSave: () => {
    const k = Number($('#exK').value) || 0, p = Number($('#exP').value) || 0;
    if (!k) { toast('Add the calories'); return; }
    const key = today(); (S.logs.extras[key] = S.logs.extras[key] || []).push({ n: $('#exN').value.trim(), k: Math.round(k), p: Math.round(p) });
    save(); closeSheet(); render();
  },
  delExtra: (d) => { const k = today(); (S.logs.extras[k] || []).splice(Number(d.i), 1); save(); render(); },
  rSlot: (d) => { U.rSlot = d.s; render(); },
  usePlan: (d) => { const r = recipeById(d.r); S.plan[d.t][r.slot] = r.id; save(); render(); toast(`${r.name} → ${d.t === 'gym' ? 'gym' : 'rest'} days`); },
  newRecipe: () => { U.sheet = { type: 'recipe', isNew: true, draft: { id: uid(), slot: U.rSlot, name: '', tag: '', items: [{ i: 'breast', q: 200, fixed: false }] } }; recipeSheet(); },
  editRecipe: (d) => { U.sheet = { type: 'recipe', isNew: false, draft: clone(recipeById(d.r)) }; recipeSheet(); },
  rItemAdd: () => { U.sheet.draft.items.push({ i: 'rice', q: 70, fixed: false }); recipeSheet(); },
  rItemDel: (d) => { U.sheet.draft.items.splice(Number(d.idx), 1); recipeSheet(); },
  rItemFix: (d) => { const it = U.sheet.draft.items[Number(d.idx)]; it.fixed = !it.fixed; recipeSheet(); },
  rSave: () => {
    const r = U.sheet.draft; r.name = r.name.trim();
    if (!r.name) { toast('Give it a name'); return; }
    if (!r.items.length) { toast('Add an ingredient'); return; }
    r.items.forEach((it) => { it.q = Math.max(0, Number(it.q) || 0); });
    const idx = S.recipes.findIndex((x) => x.id === r.id);
    if (idx >= 0) {
      const old = S.recipes[idx];
      if (old.slot !== r.slot) ['gym', 'rest'].forEach((t) => { if (S.plan[t][old.slot] === r.id) S.plan[t][old.slot] = S.recipes.find((x) => x.slot === old.slot && x.id !== r.id)?.id; });
      S.recipes[idx] = r;
    } else S.recipes.push(r);
    U.rSlot = r.slot; save(); closeSheet(); render(); toast('Recipe saved');
  },
  rDelete: () => {
    const r = U.sheet.draft;
    if (S.recipes.filter((x) => x.slot === r.slot).length <= 1) { toast('Keep at least one recipe per meal'); return; }
    if (!confirm(`Delete “${r.name}”?`)) return;
    S.recipes = S.recipes.filter((x) => x.id !== r.id);
    ['gym', 'rest'].forEach((t) => { if (S.plan[t][r.slot] === r.id) S.plan[t][r.slot] = S.recipes.find((x) => x.slot === r.slot)?.id; });
    save(); closeSheet(); render();
  },
  ingredients: () => ingredientSheet(null),
  ingEdit: (d) => ingredientSheet(d.id),
  ingSave: () => {
    const n = $('#ingN').value.trim(), unit = $('#ingU').value, k = Number($('#ingK').value), p = Number($('#ingP').value);
    if (!n || !(k >= 0) || $('#ingK').value === '') { toast('Name and kcal are needed'); return; }
    const id = U.sheet.id || uid();
    S.ingredients[id] = { ...(S.ingredients[id] || {}), n, unit, k, p: p || 0 };
    save(); toast('Saved'); ingredientSheet(null);
  },
  closeSheet: () => closeSheet(),
  closeSheetRender: () => { closeSheet(); render(); },
  prepStep: (d) => { S.prep.steps[d.id] = !S.prep.steps[d.id]; save(); render(); },
  shop: (d) => { S.prep.shop[d.i] = !S.prep.shop[d.i]; save(); render(); },
  wStep: (d) => { U.draft = Math.round((U.draft + Number(d.v)) * 10) / 10; render(); },
  wSave: () => {
    const k = today(); const kg = U.draft;
    S.weights = S.weights.filter((w) => w.d !== k); S.weights.push({ d: k, kg });
    S.profile.w = kg; save(); render(); toast(`${fmt1(kg)} kg saved · targets updated`);
  },
  gymDay: (d) => { U.gymDay = d.d; render(); },
  set: (d) => {
    const k = today(); const log = (S.logs.sets[k] = S.logs.sets[k] || {});
    const e = S.program[gymDayKey()].ex.find((x) => x.id === d.e);
    const arr = log[e.id] = (log[e.id] || Array(e.sets).fill(false)).slice(0, e.sets);
    while (arr.length < e.sets) arr.push(false);
    arr[Number(d.j)] = !arr[Number(d.j)]; save();
    if (arr[Number(d.j)]) { U.restEnd = Date.now() + 120000; }
    render();
  },
  exW: (d) => { const e = S.program[gymDayKey()].ex.find((x) => x.id === d.e); const st = Math.abs(e.step) || 2.5; e.w = Math.max(0, Math.round((e.w + Number(d.v) * st) * 10) / 10); save(); render(); },
  restTimer: () => { U.restEnd = U.restEnd > Date.now() ? 0 : Date.now() + 120000; render(); },
  finishGym: () => {
    const dk = gymDayKey(); const day = S.program[dk]; const log = S.logs.sets[today()] || {};
    const bumped = [];
    let doneEx = 0;
    day.ex.forEach((e) => { const arr = log[e.id] || []; const all = arr.length >= e.sets && arr.slice(0, e.sets).every(Boolean); if (all) { doneEx++; e.w = Math.max(0, Math.round((e.w + e.step) * 10) / 10); bumped.push(`${e.n} ${e.w} kg`); } });
    S.gymHistory.push({ d: today(), name: day.name, done: doneEx, total: day.ex.length });
    S.logs.sets[today()] = {}; save(); render();
    toast(bumped.length ? `Next time: ${bumped[0]}${bumped.length > 1 ? ` +${bumped.length - 1} more` : ''}` : 'Logged. Same weights next time.');
  },
  editProgram: () => { U.sheet = { type: 'program' }; programSheet(); },
  exAdd: () => { S.program[gymDayKey()].ex.push({ id: uid(), n: 'New exercise', w: 20, sets: 3, reps: 10, step: 2.5 }); save(); programSheet(); },
  exDel: (d) => { S.program[gymDayKey()].ex.splice(Number(d.idx), 1); save(); programSheet(); },
  prof: (d) => { const P = S.profile; P[d.k] = Math.round((P[d.k] + Number(d.v)) * 10) / 10; save(); render(); },
  profSet: (d) => { const v = d.k === 'sex' ? d.v : Number(d.v); S.profile[d.k] = v; save(); render(); },
  gymDayToggle: (d) => {
    const n = Number(d.d); const has = S.gymDays.includes(n);
    S.gymDays = has ? S.gymDays.filter((x) => x !== n) : [...S.gymDays, n].sort();
    if (!has && !S.program[n]) S.program[n] = { name: 'New day', ex: [] };
    save(); render();
  },
  toggleShortcuts: () => { S.settings.shortcuts = !S.settings.shortcuts; save(); render(); },
  kitchen: (d) => { S.settings.kitchenMin = Math.max(15, S.settings.kitchenMin + Number(d.v)); save(); render(); },
  stepGoal: (d) => { S.settings.stepGoal = Math.max(2000, S.settings.stepGoal + Number(d.v)); save(); render(); },
  export: () => {
    const json = JSON.stringify(S, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const file = typeof File === 'function' ? new File([blob], `cutta-backup-${today()}.json`, { type: 'application/json' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'CUTTA backup' }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cutta-backup-${today()}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
  import: () => $('#importFile').click(),
  reset: () => { if (confirm('Erase all CUTTA data on this phone?')) { localStorage.removeItem(KEY); load(); render(); } }
};

/* ---------- inputs ---------- */
const IN = {
  rName: (el) => { U.sheet.draft.name = el.value; },
  rTag: (el) => { U.sheet.draft.tag = el.value; },
  rSlot: (el) => { U.sheet.draft.slot = el.value; },
  rItemI: (el) => { U.sheet.draft.items[Number(el.dataset.idx)].i = el.value; updateRecipeTotal(); },
  rItemQ: (el) => { U.sheet.draft.items[Number(el.dataset.idx)].q = el.value; updateRecipeTotal(); },
  slotTime: (el) => { if (el.value) { S.slotTimes[el.dataset.s] = el.value; save(); } },
  dayName: (el) => { S.program[gymDayKey()].name = el.value; save(); },
  exN: (el) => { S.program[gymDayKey()].ex[Number(el.dataset.idx)].n = el.value; save(); },
  exSets: (el) => { const v = Math.max(1, Math.min(8, Number(el.value) || 1)); S.program[gymDayKey()].ex[Number(el.dataset.idx)].sets = v; save(); },
  exReps: (el) => { S.program[gymDayKey()].ex[Number(el.dataset.idx)].reps = Math.max(1, Number(el.value) || 1); save(); },
  exW: (el) => { S.program[gymDayKey()].ex[Number(el.dataset.idx)].w = Math.max(0, Number(el.value) || 0); save(); },
  exStep: (el) => { S.program[gymDayKey()].ex[Number(el.dataset.idx)].step = Number(el.value) || 0; save(); }
};

/* ---------- deep links from Shortcuts:  #steps=6240  #event=wake|gym|home ---------- */
function handleHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return;
  const p = new URLSearchParams(h);
  const k = today();
  if (p.has('steps')) { const n = parseInt(p.get('steps'), 10); if (n >= 0) { S.logs.steps[k] = n; toast(`${n.toLocaleString('en-US')} steps synced`); } }
  if (p.has('event')) {
    const ev = p.get('event'), due = (S.logs.due[k] = S.logs.due[k] || {});
    if (ev === 'wake') due.b = Date.now();
    if (ev === 'gym') due.pg = Date.now() + 10 * 60000;
    if (ev === 'home') due.d = Date.now() + 15 * 60000;
    if (ev === 'kid') { S.logs.studio[k] = true; due.s = Date.now(); }
  }
  save();
  history.replaceState(null, '', location.pathname + location.search);
}

/* ---------- boot ---------- */
function boot() {
  load();
  handleHash();
  render();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (el && A[el.dataset.a]) { e.preventDefault(); A[el.dataset.a](el.dataset, el); return; }
    if (e.target.id === 'sheet') closeSheet();
  });
  document.addEventListener('input', (e) => { const el = e.target; if (el.dataset && IN[el.dataset.in]) IN[el.dataset.in](el); });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'importFile' && el.files[0]) {
      el.files[0].text().then((t) => { const d = JSON.parse(t); if (!d.profile || !d.recipes) throw new Error('bad'); localStorage.setItem(KEY, JSON.stringify(d)); load(); render(); toast('Backup restored'); }).catch(() => toast('That file is not a CUTTA backup'));
    }
  });
  window.addEventListener('hashchange', () => { handleHash(); render(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  setInterval(() => {
    if (U.tab === 'today' && $('#cdMain')) { const c = countdownTxt(todayInfo().next); $('#cdMain').textContent = c.main; $('#cdSub').textContent = c.sub; $('#cdBar').style.width = c.pct + '%'; }
    if (U.tab === 'gym' && $('#restBtn')) { $('#restBtn').innerHTML = U.restEnd > Date.now() ? `Rest · <span class="d">${restLeft()}</span>` : 'Rest timer · <span class="d">2:00</span>'; }
  }, 1000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__CUTTA_TEST__) boot();
