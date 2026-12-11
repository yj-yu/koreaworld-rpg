// In-game Seoul economy (out of the Vite bundle, loaded a few seconds after start).
// Macro: district by industry weekly loop (econ-core.js) started from the baked base (research/seoulsim/economy.mjs),
// advanced by the real calendar week so every player sees the same economy. Micro: revenue of each real storefront
// from the baked chunk table, busy-ness by hour, day and weather. All shop figures are simulation estimates.
import * as C from './econ-core.js';

const D = document, U = p => new URL(p, D.baseURI).href;
const EPOCH = Date.parse('2026-11-30T00:00:00+09:00'), KEY = 'seoulworld-rpg.econ.v1';
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } }, svJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const R = Math.round, won = n => R(n).toLocaleString('ko-KR') + '원';
const man = n => (n >= 1e8 ? (n / 1e8).toFixed(n >= 1e9 ? 0 : 1) + '억' : R(n / 1e4).toLocaleString('ko-KR') + '만') + '원';
const pct = (v, d = 1) => (v > 0 ? '+' : '') + v.toFixed(d) + '%';
const kstNow = () => { const d = new Date(Date.now() + 9 * 36e5); return { h: d.getUTCHours() + d.getUTCMinutes() / 60, dow: d.getUTCDay(), day: Math.floor((Date.now() + 9 * 36e5) / 864e5) }; };

// Hourly customer profiles (share of daily peak) by storefront sector, assumptions for display only
const HOURS = {
  FOOD: [.05, .03, .02, .01, .01, .02, .06, .15, .25, .3, .4, .7, 1, .8, .45, .4, .45, .7, .95, .9, .7, .45, .25, .12],
  TRADE: [.12, .08, .05, .04, .04, .06, .12, .25, .45, .6, .75, .85, .9, .85, .8, .8, .85, .95, 1, .95, .8, .55, .35, .2],
  HEALTH: [0, 0, 0, 0, 0, 0, 0, .1, .6, 1, .95, .85, .5, .8, .9, .85, .8, .7, .45, .2, .05, 0, 0, 0],
  EDU: [0, 0, 0, 0, 0, 0, 0, 0, .1, .15, .2, .2, .2, .25, .4, .7, .95, 1, .95, .9, .85, .6, .3, .05],
  ARTS: [.5, .35, .2, .1, .05, .03, .03, .05, .1, .15, .2, .3, .35, .4, .45, .5, .55, .6, .75, .9, 1, .95, .85, .7],
  PERS: [0, 0, 0, 0, 0, 0, .02, .05, .15, .35, .6, .75, .8, .8, .85, .9, .9, .85, .8, .7, .45, .2, .05, 0],
  RE: [0, 0, 0, 0, 0, 0, 0, 0, .1, .5, .8, .9, .7, .9, 1, .95, .85, .7, .3, .1, 0, 0, 0, 0],
};
const WEEKEND = { FOOD: 1.1, TRADE: 1.2, HEALTH: .45, EDU: .7, ARTS: 1.35, PERS: 1.15, RE: .6 };
const RAIN = { FOOD: .86, TRADE: .9, HEALTH: .95, EDU: 1, ARTS: 1.08, PERS: .9, RE: .85 };
const ICON = { FOOD: '🍜', TRADE: '🛍️', HEALTH: '💊', EDU: '📚', ARTS: '🎳', PERS: '💇', RE: '🏠', FIN: '🏦', PRO: '💼', CON: '🔨', BIZ: '🧹', ICT: '💻', TRANS: '🚚', MFG: '🏭', PUB: '🏛️', UTIL: '⚡' };

export async function createEconomy({ G, toast = () => {}, toLL, gu: guAt }) {
  const B = await fetch(U('data/economy/base.json')).then(r => r.json());
  const S = B.sectors.length, SX = Object.fromEntries(B.sectors.map((k, i) => [k, i])), gIx = new Map(B.gus.map((c, i) => [c, i]));
  const sv = ldJ(KEY, {}); sv.tl ||= []; sv.seen ||= {}; sv.work ||= { n: 0, won: 0 }; sv.toast ??= 1;
  const save = () => svJ(KEY, sv);
  const listeners = new Set(), evs = [];
  const emit = e => { if (evs.some(x => x.id === e.id)) return; evs.unshift(e); evs.length = Math.min(evs.length, 60); for (const f of listeners) try { f(e); } catch {} };
  const weekNow = () => Math.max(0, Math.min(1040, Math.floor((Date.now() - EPOCH) / C.WEEK_MS)));
  let wk = -1, st = null, hist = [];
  function sync() {
    const w = weekNow(); if (w === wk) return;
    wk = w;
    const r = C.runTo(B, w, sv.tl, 6, 'seoul', EPOCH);
    st = r.st; r.events.sort((a, b) => a.t - b.t).forEach(emit);
    // history for sparklines: replay cheaply (same deterministic path) keeping the last 26 weeks of indicators
    const s2 = C.initState(B); hist = [];
    for (let k = 0; k < w; k++) { C.step(B, s2, C.policyAt(B, sv.tl, k)); if (k >= w - 26) hist.push(C.indicators(B, s2)); }
    if (!hist.length) hist.push(C.indicators(B, st));
  }
  sync();

  // Daily storefront mood per district and sector (shared by date), plus a daily news item
  const SHOP = B.sectors.map((id, s) => (B.shopSector[s] ? id : null)).filter(Boolean);
  const dayF = (day, g, id) => 1 + 0.07 * C.gauss('day', day, g, id) + 0.03 * C.gauss('day', day, id);
  function dailyNews() {
    const { day, dow } = kstNow(); if (sv.newsDay === day) return; sv.newsDay = day; save();
    let best = null;
    for (let g = 0; g < B.gus.length; g++) for (const id of ['FOOD', 'TRADE', 'ARTS', 'PERS']) { const f = dayF(day, g, id) * ((dow === 0 || dow === 6) ? WEEKEND[id] : 1); if (!best || Math.abs(f - 1) > Math.abs(best[2] - 1)) best = [g, id, f]; }
    if (!best) return;
    const [g, id, f] = best, v = (f - 1) * 100;
    emit({ id: `d${day}-${g}-${id}`, week: wk, t: Date.now(), type: 'crowd', gu: B.gus[g], guName: B.guNames[g], sector: B.short[SX[id]], value: R(v * 10) / 10, text: `오늘 ${B.guNames[g]} ${B.short[SX[id]]} 상권 손님이 평소보다 ${Math.abs(v).toFixed(0)}% ${v > 0 ? '많습니다' : '적습니다'}.` });
  }

  // Chunk table (lazy): revenue per unit of shop pull for each storefront sector
  let chunks = null;
  const loadChunks = () => chunks ||= fetch(U('data/economy/chunks.bin')).then(r => r.arrayBuffer()).then(ab => {
    const dv = new DataView(ab), n = dv.getUint32(8, true), m = new Map(); let o = 12;
    for (let k = 0; k < n; k++) { const tx = dv.getInt16(o, true), tz = dv.getInt16(o + 2, true), g = dv.getUint8(o + 4), e = dv.getUint8(o + 5); o += 6; const u = new Float64Array(S); for (let j = 0; j < e; j++) { u[dv.getUint8(o)] = dv.getFloat32(o + 1, true); o += 5; } m.set(tx + ',' + tz, { g, u }); }
    return (chunks = m);
  }, () => (chunks = new Map()));
  const ready = () => (chunks instanceof Map ? chunks : (loadChunks(), null));

  const wx = () => { const m = G.weather?.mode || ''; return /rain|storm|snow/.test(m) ? 'rain' : ''; };
  function busy(id, g) {
    const { h, dow, day } = kstNow(), prof = HOURS[id] || HOURS.TRADE;
    const a = prof[Math.floor(h) % 24], b = prof[(Math.floor(h) + 1) % 24], x = a + (b - a) * (h % 1);
    return x * ((dow === 0 || dow === 6) ? WEEKEND[id] || 1 : 1) * (wx() ? RAIN[id] || 1 : 1) * dayF(day, g, id);
  }
  const guOf = (x, z) => { const d = guAt?.(x, z); return d && gIx.has(d.code) ? gIx.get(d.code) : -1; };

  // One real storefront: { name, cat, x, z } -> simulated accounts and current busy-ness
  function shop(c) {
    const m = ready(); if (!m) return null;
    const s = C.shopSector(c.name, c.cat), id = B.sectors[s], e = m.get(Math.floor(c.x / 500) + ',' + Math.floor(c.z / 500));
    if (!e || !e.u[s]) return null;
    const g = e.g, i = g * S + s, pull = C.shopPull(c.name, c.cat);
    const demandIdx = st.D[i] / Math.max(1, B.D0[i]) * (B.shopSector[s] && st.O[i] > 0 ? B.O0[i] / st.O[i] : 1);
    const rev = e.u[s] * pull * demandIdx, Rt = B.ratio[s];
    const base = B.D0[i] / Math.max(1, B.O0[i] || 1);
    const fixed = base * (Rt.rent * st.Rcom[g] + Rt.labor * 0.5 * st.w[s]) * (B.O0[i] ? 1 : 0.5) - (C.policyAt(B, sv.tl, wk).smallBizSubsidy || 0) * 12;
    const profit = rev * (1 - Rt.varRatio) - fixed, bz = HOURS[id] ? busy(id, g) : null;
    return { sector: id, sectorName: B.short[s], icon: ICON[id], gu: B.guNames[g], revMonth: rev / 12, profitMonth: profit / 12, margin: profit / Math.max(1, rev), vsAvg: (pull - 1) * 100, busy: bz, busyLabel: bz == null ? '' : bz < 0.25 ? '한산' : bz < 0.6 ? '보통' : bz < 0.9 ? '붐빔' : '아주 붐빔', est: true };
  }
  const shopLine = c => { const a = shop(c); if (!a) return ''; return `${a.busyLabel ? '지금 ' + a.busyLabel + ', ' : ''}월 매출 추정 ${man(a.revMonth)}`; };

  // Districts
  const guView = g => C.guView(B, st, g);
  const now = () => ({ ...C.indicators(B, st), policy: C.policyAt(B, sv.tl, wk), week: wk, hist });
  const px = id => { const s = SX[id]; if (s == null) return 1; const p = C.policyAt(B, sv.tl, wk); return st.p[s] * (B.shopSector[s] ? (1 + p.vat) / (1 + B.policy0.vat) : 1); };

  // Policy (the government thread drives this): changes apply from next week, saved per player
  function setPolicy(patch) {
    const cur = C.policyAt(B, sv.tl, wk + 1);
    const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k, v]) => k in C.DEFAULT_POLICY && cur[k] !== v));
    if (!Object.keys(clean).length) return now().policy;
    sv.tl.push({ week: wk + 1, patch: clean }); save();
    const p = C.policyAt(B, sv.tl, wk + 1);
    emit({ id: `p${Date.now()}`, week: wk, t: Date.now(), type: 'policy', gu: null, guName: '서울', sector: null, value: 0, text: `경제 정책이 바뀌었습니다: ${policyText(clean)}.` });
    wk = -1; sync(); refreshUi(); return p;
  }
  const policyText = p => Object.entries(p).map(([k, v]) => ({ minWage: `최저임금 시간당 ${won(v)}`, baseRate: `기준금리 연 ${(+v).toFixed(2)}%`, vat: `부가세 ${R(v * 100)}%`, incomeTaxScale: `소득세 부담 ${R(v * 100)}% 수준`, basicPension: `기초연금 월 ${won(v)}`, rentCapPct: v == null ? '월세 상한 해제' : `월세 인상 상한 연 ${v}%`, commRentCapPct: v == null ? '상가 임대료 상한 해제' : `상가 임대료 인상 상한 연 ${v}%`, smallBizSubsidy: `소상공인 지원 월 ${won(v)}`, autoRate: v ? '기준금리 자동 조정' : '기준금리 고정' }[k] || k)).join(', ');
  const project = (patch, weeks = 52) => C.project(B, st, sv.tl, patch, weeks);

  // Part-time jobs at real storefronts near the player
  let job = null, shopsCache = new Map();
  const loadShops = (tx, tz) => { const k = tx + ',' + tz; if (!shopsCache.has(k)) shopsCache.set(k, fetch(U(`chunks/s_${tx}_${tz}.json`)).then(r => (r.ok ? r.json() : []), () => []).then(a => (shopsCache.set(k, a), a))); const v = shopsCache.get(k); return Array.isArray(v) ? v : null; };
  function offers() {
    const P = G.st.pos, tx = Math.floor(P.x / 500), tz = Math.floor(P.z / 500), rows = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = loadShops(tx + dx, tz + dz); if (a) rows.push(...a); }
    const g = guOf(P.x, P.z), pol = now().policy, out = [];
    for (const r of rows) {
      const s = C.shopSector(r[4], r[3]), id = B.sectors[s]; if (!HOURS[id] || id === 'HEALTH') continue;
      const i = (g < 0 ? 0 : g) * S + s, tight = st.V[i] / Math.max(1, st.E[i]);
      if (C.u01('job', r[4], wk) > 0.04 + tight * 4) continue; // posts scale with the sector's open posts in this district
      const base = B.shopWage[s] * st.w[s] / (209 * 12) * (B.guWage[g] || 1) * (0.95 + 0.3 * C.u01('pay', r[4]));
      const hourly = Math.max(pol.minWage, R(base / 10) * 10), d = Math.hypot(r[0] - P.x, r[1] - P.z);
      out.push({ name: r[4], x: r[0], z: r[1], cat: r[3], id, sector: B.short[s], icon: ICON[id], hourly, hours: 4, d });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 8);
  }
  function takeJob(o) {
    job = { ...o, t0: 0, left: 60 };
    G.phone?.().then(p => p.setNav?.({ name: o.name, x: o.x, z: o.z })).catch(() => {});
    toast(`${o.icon} ${o.name} 알바 지원: 가게에 가면 근무가 시작됩니다 (시급 ${won(o.hourly)})`);
  }
  function tickJob(dt) {
    if (!job) return;
    const P = G.st.pos, d = Math.hypot(job.x - P.x, job.z - P.z);
    if (!job.t0) { if (d < 25) { job.t0 = Date.now(); toast(`⏱️ ${job.name}에서 근무 시작: ${job.hours}시간 (1분 동안 가게 근처에 있어 주세요)`); } return; }
    if (d > 60) { toast('가게를 떠나서 근무가 취소됐어요'); job = null; return; }
    job.left -= dt;
    if (job.left <= 0) {
      const pay = job.hourly * job.hours; G.quests?.addWon?.(pay);
      sv.work.n++; sv.work.won += pay; save();
      toast(`💵 근무 끝: ${won(pay)} 입금 (시급 ${won(job.hourly)} x ${job.hours}시간)`); job = null;
    }
  }

  // District entry card: a short toast with the local economy when you cross into another district
  let lastGu = -2;
  function tickGu() {
    const P = G.st.pos, g = guOf(P.x, P.z); if (g === lastGu) return;
    const first = lastGu === -2; lastGu = g; if (first || g < 0 || !sv.toast) return;
    const t = Date.now(); if (t - (sv.seen[g] || 0) < 6e5) return; sv.seen[g] = t; save();
    const v = guView(g), top = topSectors(v, 1)[0];
    toast(`📊 ${v.name}: 가구 월소득 ${man(v.hhIncomeMonth)}, 원룸 월세 ${man(v.oneRoomMonth)}, 일자리 1위 ${top.name}`);
  }
  const topSectors = (v, n) => v.jobs.slice().sort((a, b) => b.jobs - a.jobs).slice(0, n);

  // Phone app (registered into the shared phone app registry when available) ----------------------------------------
  let tab = 'seoul', ui = null;
  const refreshUi = () => ui?.refresh?.();
  const spark = (arr, w = 120, h = 28, col = '#7c3aed') => {
    if (arr.length < 2) return '';
    const lo = Math.min(...arr), hi = Math.max(...arr), sp = hi - lo || 1;
    const pts = arr.map((v, i) => `${(i / (arr.length - 1) * w).toFixed(1)},${(h - 2 - (v - lo) / sp * (h - 4)).toFixed(1)}`).join(' ');
    return `<svg width=${w} height=${h} viewBox="0 0 ${w} ${h}" style="vertical-align:middle"><polyline fill=none stroke="${col}" stroke-width=2 points="${pts}"/></svg>`;
  };
  const bar = (v, max, col) => `<span style="display:inline-block;height:8px;border-radius:4px;background:${col};width:${Math.max(2, R(v / max * 100))}%"></span>`;
  const kpi = (l, v, sub = '') => `<div style="flex:1;min-width:46%;background:rgba(127,127,127,.12);border-radius:12px;padding:8px 10px"><small style="opacity:.75">${l}</small><div style="font-size:18px;font-weight:800">${v}</div>${sub ? `<small style="opacity:.7">${sub}</small>` : ''}</div>`;
  const grid = items => `<div style="display:flex;flex-wrap:wrap;gap:6px">${items.join('')}</div>`;
  function render(u) {
    ui = u; sync(); const A = u.A || (f => f), tabs = [['seoul', '서울'], ['gu', '우리 동네'], ['shop', '주변 가게'], ['job', '알바']];
    const chips = `<div class=chips>${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-k=${A(() => { tab = k; u.refresh(); })}>${l}</button>`).join('')}</div>`;
    return chips + ({ seoul: viewSeoul, gu: viewGu, shop: viewShop, job: viewJob }[tab])(u) + (u.note ? u.note('가상 경제 시뮬레이션입니다. 통계청 사업체조사, 서비스업조사, 가계동향조사, 최저임금, 기준금리로 보정했고 가게 숫자는 추정치예요.') : '');
  }
  function viewSeoul(u) {
    const n = now(), H = n.hist, p = n.policy, first = H[0] || n;
    const card = u.card || ((h, b) => `<div class=card><h4>${h}</h4>${b}</div>`);
    return grid([
      kpi('소비자물가 (1년 전 대비)', pct(n.cpiYoY), spark(H.map(x => x.cpiYoY), 110, 22, '#ef4444')),
      kpi('실업률', n.unemployment.toFixed(1) + '%', spark(H.map(x => x.unemployment), 110, 22, '#0ea5e9')),
      kpi('평균 월급', man(n.meanWageMonth), H.length > 3 ? pct((n.meanWageMonth / first.meanWageMonth - 1) * 100) + ` (${H.length}주)` : '일하는 곳 기준'),
      kpi('기준금리', n.rate.toFixed(2) + '%', '최저임금 ' + won(p.minWage)),
      kpi('상가 공실률', n.vacancy.toFixed(1) + '%', '영업 중 ' + R(n.shops).toLocaleString('ko-KR') + '곳'),
      kpi('월세 지수', (n.rentIdx * 100).toFixed(1), '2026년 12월 = 100'),
    ]) + card('📰 경제 소식', evs.slice(0, 5).map(e => `<div style="padding:4px 0;border-bottom:1px solid rgba(127,127,127,.15)">${esc(e.text)}</div>`).join('') || '<small>아직 소식이 없어요</small>');
  }
  function viewGu(u) {
    const P = G.st.pos, g = guOf(P.x, P.z), card = u.card || ((h, b) => `<div class=card><h4>${h}</h4>${b}</div>`);
    if (g < 0) return card('우리 동네', '<small>서울 밖에서는 구 단위 경제 정보가 없어요.</small>');
    const v = guView(g), top = topSectors(v, 6), mx = top[0].jobs, sp = v.spendShares, cats = ['식료품', '주류담배', '의류', '주거', '가정용품', '보건', '교통', '통신', '오락', '교육', '외식', '기타'];
    const spend = sp.map((x, k) => [cats[k], x]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return grid([kpi('가구 월소득', man(v.hhIncomeMonth), '서울 평균 ' + man(B.hhMonth.income * (v.hhIncomeMonth / B.gu[g].hhIncomeMonth))), kpi('가구 월지출', man(v.hhSpendMonth)), kpi('원룸 월세', man(v.oneRoomMonth), B.gu[g].rentMeasured ? '다방 2026년 6월 기준' : '소득으로 추정'), kpi('상가 월세 (1곳)', man(v.shopRentMonth), '오늘 상권 ' + pct((v.shopRevIdx - 1) * 100))])
      + card(`💼 ${esc(v.name)} 일자리 (일하는 곳 기준)`, top.map(j => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:70px">${esc(j.name)}</span><span style="flex:1">${bar(j.jobs, mx, '#22c55e')}</span><small style="width:86px;text-align:right">${(j.jobs / 1e4).toFixed(1)}만명, ${man(j.wageMonth)}</small></div>`).join(''))
      + card('🧾 가계 지출 상위', spend.map(([l, x]) => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:60px">${l}</span><span style="flex:1">${bar(x, spend[0][1], '#f59e0b')}</span><small>${R(x * 100)}%</small></div>`).join(''));
  }
  function viewShop(u) {
    const m = ready(); if (!m) { setTimeout(() => u.refresh(), 400); return '<div class=card><small>상권 자료를 불러오는 중...</small></div>'; }
    const P = G.st.pos, tx = Math.floor(P.x / 500), tz = Math.floor(P.z / 500), rows = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = loadShops(tx + dx, tz + dz); if (a) rows.push(...a); else setTimeout(() => u.refresh(), 500); }
    const list = rows.map(r => [Math.hypot(r[0] - P.x, r[1] - P.z), r]).sort((a, b) => a[0] - b[0]).slice(0, 10);
    const row = u.row || ((e, t, s, r) => `<div>${e} ${t} ${s} ${r}</div>`);
    return list.map(([d, r]) => { const a = shop({ name: r[4], cat: r[3], x: r[0], z: r[1] }); if (!a) return ''; return row(a.icon, r[4], `월 ${man(a.revMonth).replace('원', '')} ${a.profitMonth >= 0 ? '흑자' : '적자'}${a.busyLabel ? ', ' + a.busyLabel : ''}`, R(d) + 'm', () => u.setNav?.({ name: r[4], x: r[0], z: r[1] })); }).join('') || '<div class=card><small>근처에 가게가 없어요</small></div>';
  }
  function viewJob(u) {
    const card = u.card || ((h, b) => `<div class=card><h4>${h}</h4>${b}</div>`);
    const head = job ? card(`⏱️ ${esc(job.name)}`, job.t0 ? `<small>근무 중, ${Math.max(0, R(job.left))}초 남음</small>` : `<small>가게로 가면 근무가 시작돼요 (${R(Math.hypot(job.x - G.st.pos.x, job.z - G.st.pos.z))}m)</small>`) : '';
    const o = offers(), pol = now().policy;
    const row = u.row || ((e, t, s, r) => `<div>${e} ${t} ${s} ${r}</div>`);
    return head + (o.map(x => row(x.icon, x.name, `시급 ${won(x.hourly)}, ${x.hours}시간 ${man(x.hourly * x.hours)}`, job ? R(x.d) + 'm' : '지원', () => { if (!job) { takeJob(x); u.refresh(); } })).join('') || card('구인 공고', '<small>지금 이 근처에는 공고가 없어요. 번화가로 가 보세요.</small>'))
      + `<small style="opacity:.7">최저임금 ${won(pol.minWage)}. 공고 수는 이 구의 업종별 빈 일자리에 따라 바뀝니다. 지금까지 ${sv.work.n}번, ${won(sv.work.won)} 벌었어요.</small>`;
  }
  const app = { id: 'econ', e: '📊', l: '경제', c: '#0f766e', render };
  (G.phoneApps ||= []).push(app); // the phone picks it up on its next home screen render

  // Government module (public/gov): local tax moves household tax burden, remote work moves lunch and shopping
  let govOn = false;
  function govHook() {
    const gv = G.governance; if (govOn || !gv?.policy) return; govOn = true;
    const apply = () => { const p = gv.policy() || {}, patch = {}; if (typeof p.tax === 'number') patch.incomeTaxScale = +(1 + p.tax).toFixed(3); if (typeof p.wfh === 'number') patch.wfh = +p.wfh.toFixed(3); setPolicy(patch); };
    gv.on?.('event', e => { if (e?.id === 'policy') apply(); }); apply();
  }

  // Loop: week rollover, daily news, district card, part-time job
  let t = 0, tj = 0;
  const iv = setInterval(() => { t += 1; tj += 1; if (t % 30 === 0) { sync(); dailyNews(); } tickGu(); tickJob(1); if (t % 5 === 0) govHook(); }, 1000);
  setTimeout(dailyNews, 3000); loadChunks();

  const api = {
    B, now, gu: code => { const g = gIx.get(String(code)); return g == null ? null : guView(g); }, guAt: (x, z) => { const g = guOf(x, z); return g < 0 ? null : guView(g); },
    shop, shopLine, px, offers, takeJob, setPolicy, policy: () => now().policy, project,
    on: (k, f) => { if (k === 'event') listeners.add(f); return () => listeners.delete(f); }, events: () => evs.slice(), render, app,
    setToast: on => { sv.toast = on ? 1 : 0; save(); }, dispose: () => clearInterval(iv),
  };
  G.econ = api;
  return api;
}
