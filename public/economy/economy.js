// In-game Seoul and national economy (out of the Vite bundle, loaded a few seconds after start).
// Macro: district by industry weekly loop (econ-core.js) started from the baked base (research/seoulsim/economy.mjs),
// advanced by the real calendar week so every player sees the same economy. Micro: revenue of each real storefront
// from the baked chunk table, busy-ness by hour, day and weather. All shop figures are simulation estimates.
import { createRecovery } from './recovery.js';
import * as C from './econ-core.js';
import { earns } from '../lib/kr-occupation.js';
import { bokOf, isRestDay, lunarPhase } from '../lib/kr-holidays.js';
import { dayType } from '../lib/shop-hours.js';
import * as JR from './job-rules.js';
import * as SH from './job-shift.js';
import { loadShopRules, shopRules, shopKind } from '../npc/leisure-places.js';
import { mealBoard } from '../lib/meal-options.js';

const D = document, U = p => new URL(p, D.baseURI).href;
const EPOCH = Date.parse('2026-11-30T00:00:00+09:00'), KEY = 'seoulworld-rpg.econ.v1';
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } }, svJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const R = Math.round, won = n => R(n).toLocaleString('ko-KR') + '원';
const man = n => (n >= 1e8 ? (n / 1e8).toFixed(n >= 1e9 ? 0 : 1) + '억' : R(n / 1e4).toLocaleString('ko-KR') + '만') + '원';
const pct = (v, d = 1) => (v > 0 ? '+' : '') + v.toFixed(d) + '%';
// rest: 토, 일, 공휴일 (lib/kr-holidays.js), 주말 매출 배율은 공휴일에도
const kstNow = () => { const d = new Date(Date.now() + 9 * 36e5); return { h: d.getUTCHours() + d.getUTCMinutes() / 60, dow: d.getUTCDay(), rest: isRestDay(), day: Math.floor((Date.now() + 9 * 36e5) / 864e5) }; };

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
// 설날, 추석 당일(lunarPhase 2): 동네 식당, 가게, 의원 대부분이 쉬어 붐빔이 크게 줆(lib/shop-hours openDay.lunar와 같은 흐름, 추정); 연휴 앞뒤 날(1)은 쉬는 날 배율만
export const LUNAR_DAY = { FOOD: .35, TRADE: .45, HEALTH: .05, EDU: .1, ARTS: .8, PERS: .15, RE: .05 };
// 철 배율(가게 안 손님 city-interact.json crowd.bok, crowd.yearEnd와 같은 값, 추정): 복날 음식 1.15, 12월 송년회 철 저녁(17시부터, 일요일과 공휴일 빼고) 음식 1.1, 노래방 같은 여가 1.1
export const BOK_BUSY = { FOOD: 1.15 }, YEAR_END_BUSY = { FOOD: 1.1, ARTS: 1.1 };
export const seasonBusy = (id, h, rest, t = Date.now(), fixed = Number.isInteger(globalThis.__game?.weekday)) => {
  if (fixed) return 1;
  const m = new Date(t + 9 * 36e5).getUTCMonth() + 1;
  return (bokOf(t) ? BOK_BUSY[id] ?? 1 : 1) * (m === 12 && !rest && h >= 17 ? YEAR_END_BUSY[id] ?? 1 : 1);
};
// 토요일(dayType 'sat'): 일요일, 공휴일(WEEKEND)과 따로. 의원은 토요일 오전만 여는 곳이 많아 13시 뒤 SAT_PM(추정), 다른 업종은 주말 배율에 가깝게(추정)
export const SAT = { FOOD: 1.1, TRADE: 1.2, HEALTH: 1.1, EDU: .8, ARTS: 1.3, PERS: 1.2, RE: .7 }, SAT_PM = { HEALTH: .15 };
const RAIN = { FOOD: .86, TRADE: .9, HEALTH: .95, EDU: 1, ARTS: 1.08, PERS: .9, RE: .85 };
// 행사(news.js 소식의 경기, 축제) 가까이: 그 자리 행사 인파 배율 v(도시 전체 배율 빼고)의 (v - 1)에 업종 몫을 곱해 더함(음식, 편의점 같은 소매가 붐빔, 추정)
export const EVENT_BUSY = { FOOD: .5, TRADE: .3, ARTS: .2 };
export const eventBusy = (id, v) => Number.isFinite(v) && v > 1 && EVENT_BUSY[id] ? 1 + (v - 1) * EVENT_BUSY[id] : 1;
const ICON = { FOOD: '🍜', TRADE: '🛍️', HEALTH: '💊', EDU: '📚', ARTS: '🎳', PERS: '💇', RE: '🏠', FIN: '🏦', PRO: '💼', CON: '🔨', BIZ: '🧹', ICT: '💻', TRANS: '🚚', MFG: '🏭', PUB: '🏛️', UTIL: '⚡' };

// Read a complete bake before publishing it to shop and regional callers.
async function readBase(response, seoul) {
  if (!response.ok) throw Error('Economy response ' + response.status);
  const b = await response.json();
  const g = b?.gus?.length, s = b?.sectors?.length;
  const numbers = (a, length) => Array.isArray(a) && a.length === length && a.every(Number.isFinite);
  if (b?.v !== C.CORE_VERSION || !g || !s || !Array.isArray(b.gus) || !Array.isArray(b.sectors) ||
      b.gu?.length !== g || b.guNames?.length !== g || b.ratio?.length !== s ||
      ![b.E0, b.D0, b.O0].every(a => numbers(a, g * s)) || !numbers(b.w0, s))
    throw Error('Invalid economy base');
  if (seoul && (b.bakedAt !== seoul.bakedAt || s !== seoul.sectors.length ||
      !b.sectors.every((name, i) => name === seoul.sectors[i]) ||
      ![b.trade, b.commute, b.tradeFlowsEok].every(a => numbers(a, g * g))))
    throw Error('Incompatible national economy');
  return b;
}

// Match bakeChunks in research/seoulsim/economy.mjs. A failed read must
// discard the whole table, including any rows decoded before a short read.
async function readChunks(response, B) {
  const dv = new DataView(await response.arrayBuffer()), S = B.sectors.length;
  if (dv.byteLength < 12 || dv.getUint32(0, true) !== 0x4e4f4345 ||
      dv.getUint16(4, true) !== 1 || dv.getUint16(6, true) !== S)
    throw Error('Invalid ECON header');
  const n = dv.getUint32(8, true), rows = new Map(), seen = new Uint8Array(S);
  if (!n || n * 11 > dv.byteLength - 12) throw Error('Invalid ECON count');
  let o = 12;
  for (let i = 0; i < n; i++) {
    const key = dv.getInt16(o, true) + ',' + dv.getInt16(o + 2, true);
    const g = dv.getUint8(o + 4), count = dv.getUint8(o + 5);
    o += 6;
    if (g >= B.gus.length || !count || count > S || rows.has(key)) throw Error('Invalid ECON row');
    const u = new Float64Array(S);
    seen.fill(0);
    for (let j = 0; j < count; j++, o += 5) {
      const sector = dv.getUint8(o), unit = dv.getFloat32(o + 1, true);
      if (sector >= S || seen[sector] || !Number.isFinite(unit) || unit < 0) throw Error('Invalid ECON unit');
      seen[sector] = 1;
      u[sector] = unit;
    }
    rows.set(key, { g, u });
  }
  if (o !== dv.byteLength) throw Error('Unexpected ECON data');
  return rows;
}

export async function createEconomy({ G, toast = () => {}, toLL, gu: guAt, region: regionAt }) {
  const B = await readBase(await fetch(U('data/economy/base.json')));
  const tables = new Map(), controller = new AbortController();
  // Both synchronous readers (shops) and asynchronous callers (korea)
  // share an in-flight request. Retry failures on demand after a short pause.
  function table(path, decode, fallback, optional = false) {
    const previous = tables.get(path);
    if (previous && (!previous.retryAt || performance.now() < previous.retryAt)) return previous;
    if (controller.signal.aborted) return { value: fallback, promise: Promise.resolve(fallback) };
    const entry = { value: null };
    tables.set(path, entry);
    entry.promise = fetch(U(path), { signal: controller.signal }).then(r => {
      if (optional && r.status === 404) return fallback;
      if (!r.ok) throw Error('Economy response ' + r.status);
      return decode(r);
    }).then(data => entry.value = data, () => {
      entry.retryAt = performance.now() + 5000;
      return entry.value = fallback;
    });
    return entry;
  }
  const S = B.sectors.length, SX = Object.fromEntries(B.sectors.map((k, i) => [k, i])), gIx = new Map(B.gus.map((c, i) => [c, i]));
  const sv = ldJ(KEY, {}); sv.tl ||= []; sv.seen ||= {}; sv.work ||= { n: 0, won: 0 }; sv.toast ??= 1;
  const save = () => svJ(KEY, sv);
  const listeners = new Set(), evs = [];
  const emit = e => { if (evs.some(x => x.id === e.id)) return; evs.unshift(e); evs.length = Math.min(evs.length, 60); for (const f of listeners) try { f(e); } catch {} };
  const weekNow = () => Math.max(0, Math.min(1040, Math.floor((Date.now() - EPOCH) / C.WEEK_MS)));
  let wk = -1, st = null, hist = [];
  function sync() {
    const w = weekNow(); if (w === wk) return;
    const r = C.runTo(B, w, sv.tl, 6, 'seoul', EPOCH, 26);
    wk = w; st = r.st; hist = r.hist;
    r.events.sort((a, b) => a.t - b.t).forEach(emit);
  }
  sync();

  // National economy (17 provinces, lazy): same weekly loop on the province base, shared national policy timeline
  let NB = null, nst = null, nwk = -1, nhist = [], nSel = -1;
  const loadNat = () => table('data/economy/national.json', async response => {
    const b = await readBase(response, B);
    if (controller.signal.aborted) return null;
    syncNat(b);
    refreshUi();
    return b;
  }, null).promise;
  function syncNat(b = NB) {
    if (!b || nwk === wk) return;
    const r = C.runTo(b, wk, sv.tl, 0, 'korea', EPOCH, 26);
    if (!Object.values(r.hist.at(-1)).every(Number.isFinite)) throw Error('Invalid national indicators');
    NB = b; nst = r.st; nhist = r.hist; nwk = wk;
  }
  const rIx = id => (NB ? NB.gus.indexOf(id) : -1);
  function regionView(r) {
    syncNat(); if (!NB || r < 0) return null;
    const S2 = NB.sectors.length, o = r * S2, g0 = NB.gu[r], Gn = NB.gus.length;
    let e = 0, e0 = 0, d = 0, d0 = 0; for (let s = 0; s < S2; s++) { e += nst.E[o + s]; e0 += NB.E0[o + s]; d += nst.D[o + s]; d0 += NB.D0[o + s]; }
    const v = C.guView(NB, nst, r), w = C.indicators(NB, nst);
    const partners = (arr, out) => NB.gus.map((id, h) => [id, out ? arr[r * Gn + h] : arr[h * Gn + r], out ? NB.commuteMeasured?.[r * Gn + h] : NB.commuteMeasured?.[h * Gn + r]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    return { ...v, id: NB.gus[r], fullName: NB.fullNames[r], jobsIdx: e / e0, outputIdx: d / d0 / w.cpi, pcIncomeMonth: g0.pcIncomeMonth * v.meanWageMonth / Math.max(1, g0.meanWageMonth), pcConsMonth: g0.pcConsMonth, pcGrdp: g0.pcGrdp, top: g0.topSectors.map(s => NB.short[s]),
      commuteIn: g0.commuteIn, commuteOut: g0.commuteOut, inFrom: partners(NB.commute, false).slice(0, 3), outTo: partners(NB.commute, true).slice(0, 3), tradeTo: partners(NB.tradeFlowsEok, true).slice(0, 3) };
  }
  const regionOf = (x, z) => { const s = regionAt?.(x, z); return s && s !== '서울' ? s : null; };

  // Daily storefront mood per district and sector (shared by date), plus a daily news item
  const dayF = (day, g, id) => 1 + 0.07 * C.gauss('day', day, g, id) + 0.03 * C.gauss('day', day, id);
  function dailyNews() {
    const { day } = kstNow(); if (sv.newsDay === day) return; sv.newsDay = day; save();
    const dt = dayType(), lp = lunarPhase() === 2, dm = id => (dt === 'rest' ? WEEKEND[id] : dt === 'sat' ? SAT[id] : 1) * (lp ? LUNAR_DAY[id] : 1); /* 가게 붐빔(busy)과 같은 요일, 명절 배율 */
    let best = null;
    for (let g = 0; g < B.gus.length; g++) for (const id of ['FOOD', 'TRADE', 'ARTS', 'PERS']) { const f = dayF(day, g, id) * dm(id); if (!best || Math.abs(f - 1) > Math.abs(best[2] - 1)) best = [g, id, f]; }
    if (!best) return;
    const [g, id, f] = best, v = (f - 1) * 100;
    emit({ id: `d${day}-${g}-${id}`, week: wk, t: Date.now(), type: 'crowd', gu: B.gus[g], guName: B.guNames[g], sector: B.short[SX[id]], value: R(v * 10) / 10, text: `오늘 ${B.guNames[g]} ${B.short[SX[id]]} 상권 손님이 평소보다 ${Math.abs(v).toFixed(0)}% ${v > 0 ? '많습니다' : '적습니다'}.` });
  }

  // Chunk table (lazy): revenue per unit of shop pull for each storefront sector
  const emptyChunks = new Map(), decodeChunks = response => readChunks(response, B);
  const ready = () => table('data/economy/chunks.bin', decodeChunks, emptyChunks).value;

  const wx = () => { const m = G.weather?.mode || ''; return /rain|storm|snow/.test(m) ? 'rain' : ''; };
  function busy(id, g, px, pz) {
    // 시각은 게임 시계(__game.clockH, 가게 문 여닫음, 시민과 같은 시계), 없으면 실제 KST. 쉬는 날은 __game.weekday 고정도 따름
    const k = kstNow(), gh = G.clockH?.(), h = gh >= 0 ? gh % 24 : k.h, dt = dayType(), rest = dt === 'rest', sat = dt === 'sat', day = k.day, prof = HOURS[id] || HOURS.TRADE;
    const a = prof[Math.floor(h) % 24], b = prof[(Math.floor(h) + 1) % 24], x = a + (b - a) * (h % 1);
    return x * (rest ? WEEKEND[id] || 1 : sat ? (SAT[id] || 1) * (h >= 13 ? SAT_PM[id] ?? 1 : 1) : 1) * (wx() ? RAIN[id] || 1 : 1) * (lunarPhase() === 2 ? LUNAR_DAY[id] ?? 1 : 1) * seasonBusy(id, h, rest) * dayF(day, g, id) * (Number.isFinite(px) ? eventBusy(id, G.news?.crowd?.(px, pz, 1)) : 1);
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
    const profit = rev * (1 - Rt.varRatio) - fixed, bz = HOURS[id] ? busy(id, g, c.x, c.z) : null;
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
  let job = null;
  const noShops = [];
  async function readShops(response) {
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.every(r => Array.isArray(r) && Number.isFinite(r[0]) &&
        Number.isFinite(r[1]) && Number.isInteger(r[3]) && typeof r[4] === 'string'))
      throw Error('Invalid shop tile');
    return rows;
  }
  const loadShops = (tx, tz) => table(`chunks/s_${tx}_${tz}.json`, readShops, noShops, true).value;
  function offers() {
    const P = G.st.pos, tx = Math.floor(P.x / 500), tz = Math.floor(P.z / 500), rows = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = loadShops(tx + dx, tz + dz); if (a) rows.push(...a); }
    const g = guOf(P.x, P.z), pol = now().policy, out = [];
    for (const r of rows) {
      const s = C.shopSector(r[4], r[3]), id = B.sectors[s]; if (!HOURS[id] || id === 'HEALTH') continue;
      const i = (g < 0 ? 0 : g) * S + s, tight = st.V[i] / Math.max(1, st.E[i]);
      const rc = SH.recall(sv.work.rep?.[r[4]], kstNow().day); // 13차: 일해 본 가게는 그 사람을 기억한다
      if (rc === 'no' || (rc !== 'again' && C.u01('job', r[4], wk) > 0.04 + tight * 4)) continue; // posts scale with the sector's open posts in this district
      const base = B.shopWage[s] * st.w[s] / (209 * 12) * (B.guWage[g] || 1) * (0.95 + 0.3 * C.u01('pay', r[4]));
      const exp = sv.work.exp?.[id] || 0; // 15차: 이 업종에서 마친 근무 수 (옛 저장에는 없다)
      const hourly = SH.expWage(Math.max(pol.minWage, R(base / 10) * 10), exp, pol.minWage), d = Math.hypot(r[0] - P.x, r[1] - P.z);
      if (JR.barred(lifeNow()?.n?.age, r[4], 12, 4) === 'venue' || JR.barred(lifeNow()?.n?.age, r[4], 12, 4) === 'child') continue; // 그 나이에 일할 수 없는 곳은 공고에서 뺀다
      out.push({ name: r[4], x: r[0], z: r[1], cat: r[3], id, sector: B.short[s], icon: ICON[id], hourly, hours: 4, d, again: rc === 'again', exp });
    }
    return out.sort((a, b) => b.again - a.again || a.d - b.d).slice(0, 8);
  }
  // 9차: 알바 4시간이면 깃든 시민의 시계도 4시간 흐른다 (가게 앞 1분 동안 이미 흐른 몫은 빼고). 한 사람이 하루 한 번,
  //   가게 문을 연 시간(위 손님 곡선이 시작과 끝 시각 모두 0.1 이상)에만. 하루는 깃든 시민의 하루(life.done, 자정에 바뀜), 아니면 한국 날짜
  const jobKey = 'seoulworld-rpg.parttime.v1', jobDays = new WeakSet();
  const lifeNow = () => (typeof G.npc === 'function' ? G.npc() : G.npc)?.life;
  const clk = () => { const h = G.clockH?.(); return h >= 0 ? h % 24 : kstNow().h; };
  // 새로고침하거나 다른 몸에 다녀오면 life.done이 새로 생긴다. 일한 날과 시각을 몸의 생활 저장(life.v1 pt)에도 적어 같은 날 두 번 일하지 않게 한다
  const jobSeen = new WeakSet(), jobToday = l => {
    const s = G.life?.state; if (!s) return;
    if (!jobSeen.has(l)) { jobSeen.add(l); if (s.pt?.day === kstNow().day && clk() >= s.pt.h) jobDays.add(l.done); }
    if (s.pt && !jobDays.has(l.done)) { delete s.pt; G.life.save?.(); }
  };
  const workedToday = () => { const l = lifeNow(); if (l?.done) { jobToday(l); return jobDays.has(l.done); } try { return +localStorage.getItem(jobKey) === kstNow().day; } catch { return false; } };
  const markWorked = () => { const l = lifeNow(); if (l?.done) { jobSeen.add(l); jobDays.add(l.done); if (G.life?.state) { G.life.state.pt = { day: kstNow().day, h: clk() }; G.life.save?.(); } } else try { localStorage.setItem(jobKey, String(kstNow().day)); } catch {} };
  const shopOpen = o => { const p = HOURS[o.id] || HOURS.TRADE, h = Math.floor(clk()); return p[h % 24] >= .1 && p[Math.floor(clk() + JR.span(o.hours) - .01) % 24] >= .1; };
  // 10차 비평: 일하는 사람이 근무 시간(지금부터 4시간 안에 일이나 출근길)에 알바를 잡지 않는다. 무직, 학생, 은퇴, 구직중은 된다
  const freeJob = n => !n || !earns(n) || n.age < 19;
  const dutyEnd = (n, h, hours) => {
    const rs = (n?.plan || []).filter(r => r[2] === 'work_focus' || (r[2] === 'commute_transit' && r[3] !== 'home' && !n.plan.some(q => q[2] === 'work_focus' && q[1] <= r[0])));
    const hit = rs.filter(r => [h, h + 24, h - 24].some(x => r[0] < x + hours && r[1] > x));
    return hit.length ? Math.max(...n.plan.filter(r => r[2] === 'work_focus' && r[0] >= Math.min(...hit.map(q => q[0]))).map(r => r[1]).concat(hit.map(r => r[1]))) : 0;
  };
  // 12차: 알바도 실제 노동 규칙대로 (public/economy/job-rules.js). 15세 미만은 일할 수 없고, 18세 미만은 밤 10시부터 아침 6시까지 일할 수 없고,
  //   19세 미만은 청소년 고용금지업소(술집, 노래방, PC방, 숙박 등)에서 일할 수 없다. 4시간 일하면 쉬는 시간 30분(무급)이 붙고, 고용보험료 0.9%를 뗀다
  const jobBar = (o, n) => JR.barred(n?.age, o.name, clk(), o.hours);
  const hm = x => String(Math.floor(x % 24)).padStart(2, '0') + ':' + String(Math.round(x % 1 * 60) % 60).padStart(2, '0');
  function takeJob(o) {
    const me = lifeNow()?.n, de = !freeJob(me) && dutyEnd(me, clk(), o.hours);
    const bar = jobBar(o, me);
    if (bar) return toast({ child: '🧒 15세가 안 되면 알바를 할 수 없어요 (근로기준법)', night: '🌙 18세가 안 되면 밤 10시부터 아침 6시 사이에는 일할 수 없어요. 낮에 끝나는 근무를 찾아 주세요', venue: `🚫 ${o.name}은(는) 19세가 안 된 사람을 고용할 수 없는 업소예요` }[bar]), false;
    if (de) return toast(`💼 ${hm(de)}까지 일할 시간이라 지금은 알바를 할 수 없어요. 일이 끝난 뒤나 쉬는 날에 지원해 주세요`), false;
    if (workedToday()) return toast('오늘은 이미 알바를 했어요. 하루에 한 번만 일할 수 있어요'), false;
    if (!shopOpen(o)) return toast(`${o.name}은(는) 지금 문을 닫았거나 근무가 끝나기 전에 닫아요. 영업 시간에 지원해 주세요`), false;
    job = { ...o, t0: 0, left: 60 }; loadShopRules();
    G.phone?.().then(p => p.setNav?.({ name: o.name, x: o.x, z: o.z, quiet: 1 })).catch(() => {});
    toast(`${o.icon} ${o.name} 알바 지원: 가게에 가면 근무가 시작됩니다 (시급 ${won(o.hourly)})`);
  }
  // 지원한 알바와 하던 근무는 그 몸의 것이다. 몸이 바뀌면 다음 몸의 지갑으로 들어가지 않게 그 자리에서 끝낸다
  const leaveBody = () => { if (!job) return; if (job.t0 && job.rt) return endShift((Date.now() - job.t0) / 1e3); job.close?.(); if (job.t0) toast('가게를 떠나서 근무가 취소됐어요'); job = null; };
  globalThis.addEventListener?.('koop:body-save', leaveBody);
  const busyWord = j => { const g = guOf(j.x, j.z), p = HOURS[j.id] || HOURS.TRADE, h = (j.h0 + JR.span(j.hours) * (1 - Math.max(0, j.left) / j.total)) % 24, v = p[Math.floor(h)] * dayF(kstNow().day, Math.max(0, g), j.id); return v < 0.25 ? '한산' : v < 0.6 ? '보통' : v < 0.9 ? '붐빔' : '아주 붐빔'; };
  // 13차: 근무 1분 동안 그 가게 손님 곡선만큼 손님이 오고, 가게 메뉴판에서 주문한다 (job-shift.js). 시급은 그대로
  const menuOf = j => { const J = shopRules(), k = J ? shopKind(j.name, j.cat) : ''; return (J && (mealBoard(J, k, j.name) || J.menu?.[k] || (j.id === 'FOOD' ? J.board?.food : null))) || []; }; // 종류를 모르는 음식점은 흔한 밥집 메뉴판 (추정)
  function startShift(j) {
    const g = Math.max(0, guOf(j.x, j.z)), p = HOURS[j.id] || HOURS.TRADE, day = kstNow().day;
    j.cu = SH.planShift({ seed: j.name + ':' + day, h0: j.h0, hours: j.hours, breakMin: JR.breakMin(j.hours), secs: j.total, perHour: j.rt ? SH.LIVE_PER_HOUR : SH.PER_HOUR, busyAt: h => p[Math.floor(h) % 24] * dayF(day, g, j.id), menu: menuOf(j) });
    j.ci = 0; j.served = 0; j.sales = 0; j.close = null; j.open = -1;
    j.wait = SH.waitS(sv.work.exp?.[j.id]); // 15차: 그 업종에서 일해 본 만큼 주문 받을 여유가 는다 (8 ~ 12초, 추정)
  }
  function stepShift(j, el) {
    if (!j.cu) return;
    if (j.open >= 0 && el > j.cu[j.open].t + j.wait) { j.close?.(); j.close = null; j.open = -1; toast('🚶 손님이 기다리다 갔어요'); }
    const c = j.cu[j.ci];
    if (j.open < 0 && c && el >= c.t) {
      const i = j.ci++; j.open = i;
      j.close = SH.orderCard(D, {
        head: `손님 ${i + 1}/${j.cu.length}`, time: hm(c.h), ms: Math.max(0, c.t + j.wait - el) * 1000,
        item: c.item || '계산해 주세요', price: c.price ? won(c.price) : '', verb: c.item ? '주문 받기' : '계산하기',
      }, () => { j.served++; j.sales += c.price; j.open = -1; j.close = null; });
    }
  }
  // 14차: 멀티플레이(접속 중)는 시계가 현실 시각이라 근무도 실제 시간으로 흐른다. 4시간 근무는 실제 4시간 30분이고,
  //   가게를 떠나면 그때까지 일한 분만큼 받고 끝난다 (1분 미만은 없던 일). 혼자 할 때는 이제까지처럼 1분에 한 근무.
  const liveNow = () => G.online?.hour != null;
  // Only compare completed shifts at the same shop. Keep no customer data.
  let lastShift;
  function streetChange(x,z) {
    const id = regionOf(x,z);
    if (!id) return;
    const sales = lastShift?.id === id && lastShift.day === kstNow().day ? lastShift.delta : 0;
    if (!NB) {
      loadNat().catch(() => {});
      return { sales };
    }
    const r = rIx(id);
    if (r < 0) return { sales };
    // Use the last published national snapshot, without recomputing trade
    // and commuting tables or advancing the economy on the render thread.
    let jobs = 0;
    for (let i = 0; i < NB.sectors.length; i++) {
      const j = r * NB.sectors.length + i;
      jobs += nst.E[j] - NB.E0[j];
    }
    return { price: nhist.at(-1)?.cpiYoY, jobs, sales };
  }
  function endShift(el) {
    const full = !job.rt || el >= job.total - .5, ph = full ? job.hours : SH.paidHours(el, job.hours, JR.breakMin(job.hours)), mins = Math.floor(ph * 60 + 1e-6);
    job.close?.();
    if (!full && mins < 1) { toast('가게를 떠나서 근무가 취소됐어요'); job = null; return; }
    const gross = full ? job.hourly * job.hours : Math.floor(job.hourly * mins / 60 / 10) * 10, ins = JR.insurance(gross, lifeNow()?.n?.age), pay = gross - ins; G.quests?.addWon?.(pay);
    const cn = full ? job.cu?.length || 0 : job.ci || 0, gr = SH.grade(job.served || 0, cn); (sv.work.rep ||= {})[job.name] = { d: kstNow().day, g: gr }; { const ks = Object.keys(sv.work.rep); if (ks.length > 40) delete sv.work.rep[ks[0]]; }
    // 15차: 마친 근무는 그 업종 경험으로 남고 (다음 근무의 여유와 시급), 깃든 몸의 생활 능력(요리, 매력, 지식)도 조금 는다 (job-shift.js, 추정)
    const nth = Math.floor(sv.work.exp?.[job.id] || 0) + 1;
    if (job.id) (sv.work.exp ||= {})[job.id] = SH.addExp(sv.work.exp?.[job.id], ph, job.hours);
    { const [sk, xp] = SH.shiftSkill(job.id, gr); if (full && xp) G.life?.apply?.(['알바', {}, null, sk, xp], `${job.name}에서 알바 근무를 마쳤어요`); }
    if (full && cn && Number.isFinite(job.sales)) {
      const id = regionOf(job.x,job.z);
      const same = id && lastShift?.id === id && lastShift.x === job.x && lastShift.z === job.z;
      lastShift = { id, x: job.x, z: job.z, day: kstNow().day, sales: job.sales,
        delta: same ? job.sales - lastShift.sales : 0 };
    }
    sv.work.n++; sv.work.won += pay; save(); markWorked(); { const l = lifeNow(); if (l?.done && freeJob(l.n)) l.ptDay = l.done; }
    if (!job.rt) { const done = ((clk() - job.h0 + 24) % 24) * 60; (typeof G.npc === 'function' ? G.npc() : G.npc)?.advClock?.(Math.max(0, Math.round(JR.span(job.hours) * 60 - done))); }
    if (cn) { const sv2 = job.served || 0, sl = won(job.sales || 0); toast(gr === 'good' ? `🧾 손님 ${cn}명 가운데 ${sv2}명을 맞았어요 (판 금액 ${sl}). 사장님이 다음에도 와 달래요` : gr === 'bad' ? `🧾 손님 ${cn}명 가운데 ${sv2}명을 맞았어요 (판 금액 ${sl}). 놓친 손님이 많아 한동안 이 가게 공고는 안 보여요` : `🧾 손님 ${cn}명 가운데 ${sv2}명을 맞았어요 (판 금액 ${sl}). 사장님이 수고했대요`); }
    if (full) toast(ins ? `💵 이 업종 ${nth}번째 근무 끝: ${won(pay)} 입금 (시급 ${won(job.hourly)} x ${job.hours}시간, 고용보험료 ${won(ins)} 뺌)` : `💵 이 업종 ${nth}번째 근무 끝: ${won(pay)} 입금 (시급 ${won(job.hourly)} x ${job.hours}시간)`);
    else toast(`💵 근무 끝: ${won(pay)} 입금 (시급 ${won(job.hourly)}, ${mins}분 일함, 고용보험료 ${won(ins)} 뺌)`);
    job = null;
  }
  function tickJob(dt) {
    { const l = lifeNow(); if (l?.done) jobToday(l); }
    if (!job) return;
    const P = G.st.pos, d = Math.hypot(job.x - P.x, job.z - P.z);
    if (!job.t0) { if (d < 25) { const me = lifeNow()?.n; if (workedToday() || !shopOpen(job) || jobBar(job, me) || (!freeJob(me) && dutyEnd(me, clk(), job.hours))) { toast('지금은 근무를 시작할 수 없어요 (오늘 이미 일했거나, 가게가 닫았거나, 본업 시간이거나, 나이 제한에 걸려요)'); job = null; return; } job.t0 = Date.now(); job.h0 = clk(); job.rt = liveNow(); job.total = job.rt ? JR.span(job.hours) * 3600 : 60; startShift(job); toast(job.rt ? `⏱️ ${job.name}에서 근무 시작: ${job.hours}시간과 쉬는 시간 ${R(JR.breakMin(job.hours))}분. 함께하는 세상이라 실제 시간으로 흘러요. 가게를 떠나면 일한 만큼 받고 끝나요` : `⏱️ ${job.name}에서 근무 시작: ${job.hours}시간과 쉬는 시간 ${R(JR.breakMin(job.hours))}분 (1분 동안 가게 근처에 있어 주세요)`); } return; }
    const el = (Date.now() - job.t0) / 1e3; // 벽시계로 (느린 화면에서 타이머가 띄엄띄엄 돌아도 늘어지지 않게)
    if (d > 60) { if (job.rt) return endShift(el); toast('가게를 떠나서 근무가 취소됐어요'); job.close?.(); job = null; return; }
    stepShift(job, el);
    job.left = job.total - el;
    if (job.left <= 0) endShift(el);
  }

  // 구, 도 경계를 넘을 때의 소득, 월세 통계는 알림 줄에 올리지 않는다 (누른 일의 답과 도착 알림을 막았음, 4차 비평).
  // 같은 숫자는 경제 앱과 메뉴 경제 시뮬레이션이 지금 있는 구, 도를 먼저 열어 보여 준다.
  const topSectors = (v, n) => v.jobs.slice().sort((a, b) => b.jobs - a.jobs).slice(0, n);

  // Phone app (registered into the shared phone app registry when available) ----------------------------------------
  let tab = 'seoul', ui = null, opened = 0;
  const refreshUi = () => ui?.refresh?.();
  const spark = (arr, w = 120, h = 28, col = '#7c3aed') => {
    if (arr.length < 2) return '';
    const lo = Math.min(...arr), hi = Math.max(...arr), sp = hi - lo || 1;
    const pts = arr.map((v, i) => `${(i / (arr.length - 1) * w).toFixed(1)},${(h - 2 - (v - lo) / sp * (h - 4)).toFixed(1)}`).join(' ');
    return `<svg width=${w} height=${h} viewBox="0 0 ${w} ${h}" style="vertical-align:middle"><polyline fill=none stroke="${col}" stroke-width=2 points="${pts}"/></svg>`;
  };
  const bar = (v, max, col) => `<span style="display:inline-block;height:8px;border-radius:4px;background:${col};width:${Math.max(2, R(v / max * 100))}%"></span>`;
  const kpi = (l, v, sub = '') => `<div class=ec-metric style="flex:1;min-width:46%;background:rgba(127,127,127,.12);border-radius:12px;padding:8px 10px"><small style="opacity:.75">${l}</small><div style="font-size:18px;font-weight:800">${v}</div>${sub ? `<small style="opacity:.7">${sub}</small>` : ''}</div>`;
  const grid = items => `<div style="display:flex;flex-wrap:wrap;gap:6px">${items.join('')}</div>`;
  function render(u) {
    ui = u; sync(); const A = u.A || (f => f), tabs = [['korea', '전국'], ['seoul', '서울'], ['gu', '우리 동네'], ['shop', '주변 가게'], ['job', '알바']];
    if (!opened) { opened = 1; if (guOf(G.st.pos.x, G.st.pos.z) < 0) tab = 'korea'; }
    const chips = `<div class=chips>${tabs.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-k=${A(() => { tab = k; u.refresh(); })}>${l}</button>`).join('')}</div>`;
    const note = tab === 'korea' ? '가상 경제 시뮬레이션입니다. 시도별 일자리는 2023 전국사업체조사, 1인당 소득은 2022 지역소득, 인구는 2026년 11월 주민등록, 수도권 통근은 2020 인구총조사 값이고, 지역간 교역과 그 밖의 통근은 거리 기반 추정치예요.' : '가상 경제 시뮬레이션입니다. 통계청 사업체조사, 서비스업조사, 가계동향조사, 최저임금, 기준금리로 보정했고 가게 숫자는 추정치예요.';
    return chips + ({ korea: viewKorea, seoul: viewSeoul, gu: viewGu, shop: viewShop, job: viewJob }[tab])(u) + (u.note ? u.note(note) : '');
  }
  // Label positions on the small map where province centroids crowd each other (display only)
  const MAPXY = { 서울: [37.62, 126.98], 인천: [37.42, 126.45], 경기: [37.2, 127.45], 세종: [36.66, 127.12], 대전: [36.28, 127.5], 광주: [35.2, 126.75], 전남: [34.8, 127.05] };
  function koreaMap(u, A, sel) {
    // 17 provinces as dots at their centroids: size by output, colour by job change since the bake week
    const ll = NB.latlon, W = 260, H = 300, x = lo => (lo - 124.9) / (130.1 - 124.9) * (W - 20) + 10, y = la => (38.7 - la) / (38.7 - 33.0) * (H - 20) + 10;
    const mx = Math.max(...NB.gu.map(o => o.pcGrdp * o.residents));
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:300px;background:rgba(14,116,144,.08);border-radius:12px">` + NB.gus.map((id, r) => {
      const v = regionView(r), ch = (v.jobsIdx - 1) * 100, col = ch > 0.1 ? '#16a34a' : ch < -0.1 ? '#dc2626' : '#64748b', rad = 6 + 16 * Math.sqrt(NB.gu[r].pcGrdp * NB.gu[r].residents / mx);
      const [la, lo] = MAPXY[id] || ll[r];
      return `<g data-k=${A(() => { nSel = r; u.refresh(); })} style="cursor:pointer"><circle cx=${x(lo).toFixed(1)} cy=${y(la).toFixed(1)} r=${rad.toFixed(1)} fill="${col}" fill-opacity=${r === sel ? .95 : .7} stroke="${r === sel ? '#facc15' : 'none'}" stroke-width=2.5 /><text x=${x(lo).toFixed(1)} y=${(y(la) + 4).toFixed(1)} text-anchor=middle font-size=11 font-weight=800 fill="#f8fafc" stroke="#0f172a" stroke-width=2.5 paint-order=stroke>${id}</text></g>`;
    }).join('') + '</svg>';
  }
  function regionCard(u, r) {
    const v = regionView(r), card = u.card || ((h, b) => `<div class=card><h4>${h}</h4>${b}</div>`);
    if (!v) return '';
    const top = v.jobs.slice().sort((a, b) => b.jobs - a.jobs).slice(0, 5), mx = top[0].jobs;
    const fl = (a, unit) => a.map(([id, n, m]) => `${id} ${unit(n)}${m ? '' : ' (추정)'}`).join(', ') || '없음';
    return grid([kpi('1인당 개인소득', '월 ' + man(v.pcIncomeMonth), '전국 ' + man(NB.gu.reduce((a, o) => a + o.pcIncomeMonth * o.residents, 0) / NB.gu.reduce((a, o) => a + o.residents, 0))), kpi('일자리', (v.jobs.reduce((a, j) => a + j.jobs, 0) / 1e4).toFixed(0) + '만개', pct((v.jobsIdx - 1) * 100) + ' (기준 주 대비)'), kpi('특화 산업', v.top.slice(0, 2).join(', '), '전국 비중보다 높은 업종'), kpi('지역 생산', pct((v.outputIdx - 1) * 100), '실질, 기준 주 대비')])
      + card(`💼 ${esc(v.fullName)} 일자리`, top.map(j => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:70px">${esc(j.name)}</span><span style="flex:1">${bar(j.jobs, mx, '#22c55e')}</span><small style="width:86px;text-align:right">${(j.jobs / 1e4).toFixed(1)}만명, ${man(j.wageMonth)}</small></div>`).join(''))
      + card('🚇 통근', `<small>들어오는 통근 ${(v.commuteIn / 1e4).toFixed(1)}만명: ${fl(v.inFrom, n => (n / 1e4).toFixed(1) + '만')}<br>나가는 통근 ${(v.commuteOut / 1e4).toFixed(1)}만명: ${fl(v.outTo, n => (n / 1e4).toFixed(1) + '만')}</small>`)
      + card('🚚 교역 (제조, 에너지, IT, 금융, 전문서비스)', `<small>주요 판매 지역: ${v.tradeTo.map(([id, n]) => `${id} 연 ${(n / 1e4).toFixed(1)}조원`).join(', ')} (거리 기반 추정)</small>`);
  }
  const recovery = createRecovery(controller.signal);
  function viewKorea(u) {
    if (!NB) { loadNat(); return '<div class=card><small>전국 경제 자료를 불러오는 중...</small></div>'; }
    syncNat(); const A = u.A || (f => f), n = C.indicators(NB, nst), H = nhist, P = G.st.pos;
    if (nSel < 0) { const id = regionOf(P.x, P.z) || (guOf(P.x, P.z) >= 0 ? '서울' : null); nSel = id ? rIx(id) : 0; }
    const { panel, entry = '' } = u.A ? recovery(u, NB, nst, sv.tl) : {};
    if (panel) return panel;
    const rows = NB.gus.map((id, r) => [id, regionView(r)]).sort((a, b) => b[1].pcIncomeMonth - a[1].pcIncomeMonth), mx = rows[0][1].pcIncomeMonth;
    return entry + grid([
      kpi('전국 소비자물가', pct(n.cpiYoY), spark(H.map(x => x.cpiYoY), 110, 22, '#ef4444')),
      kpi('전국 실업률', n.unemployment.toFixed(1) + '%', spark(H.map(x => x.unemployment), 110, 22, '#0ea5e9')),
      kpi('일자리', (n.employment / 1e4).toFixed(0) + '만개', '사업체 종사자 기준'),
      kpi('기준금리', n.rate.toFixed(2) + '%', '최저임금 ' + won(n.minWage)),
    ]) + koreaMap(u, A, nSel) + `<small style="opacity:.7">원 크기는 지역 생산, 초록은 일자리 증가, 빨강은 감소. 원을 누르면 그 지역을 봅니다.</small>` + regionCard(u, nSel)
      + (u.card || ((h, b) => `<div class=card><h4>${h}</h4>${b}</div>`))('💰 시도별 1인당 소득 (월)', rows.map(([id, v]) => `<div data-k=${A(() => { nSel = rIx(id); u.refresh(); })} style="display:flex;align-items:center;gap:6px;margin:3px 0;cursor:pointer"><span style="width:34px">${id}</span><span style="flex:1">${bar(v.pcIncomeMonth, mx, rIx(id) === nSel ? '#0f766e' : '#94a3b8')}</span><small style="width:64px;text-align:right">${man(v.pcIncomeMonth)}</small></div>`).join(''));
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
    if (g < 0) { const id = regionOf(P.x, P.z); if (!id) return card('우리 동네', '<small>바다 위나 지도 밖이에요.</small>'); if (!NB) { loadNat(); return card('우리 동네', '<small>전국 경제 자료를 불러오는 중...</small>'); } return regionCard(u, rIx(id)); }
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
    const head = job ? card(`⏱️ ${esc(job.name)}`, job.t0 ? (job.rt ? `<small>근무 중, ${Math.max(0, Math.ceil(job.left / 60))}분 남음</small>` : `<small>근무 중, ${Math.max(0, R(job.left))}초 남음</small>`) + `<br><small>${hm(job.h0 + JR.span(job.hours) * (1 - Math.max(0, job.left) / job.total))} <span>가게 손님</span>: <span>${busyWord(job)}</span></small>` : `<small>가게로 가면 근무가 시작돼요 (${R(Math.hypot(job.x - G.st.pos.x, job.z - G.st.pos.z))}m)</small>`) : '';
    const o = offers(), pol = now().policy;
    const row = u.row || ((e, t, s, r) => `<div>${e} ${t} ${s} ${r}</div>`);
    return head + (o.map(x => row(x.again ? '⭐' : x.icon, x.name, x.exp >= 1 ? `시급 ${won(x.hourly)}, ${x.hours}시간 ${man(x.hourly * x.hours)}, 경력 ${Math.floor(x.exp)}번` : `시급 ${won(x.hourly)}, ${x.hours}시간 ${man(x.hourly * x.hours)}`, job ? R(x.d) + 'm' : '지원', () => { if (!job) { takeJob(x); u.refresh(); } })).join('') || card('구인 공고', '<small>지금 이 근처에는 공고가 없어요. 번화가로 가 보세요.</small>'))
      + `<small style="opacity:.7">⭐는 잘 일해서 다시 와 달라는 가게예요. 최저임금 ${won(pol.minWage)}. 4시간 근무에는 쉬는 시간 30분이 붙고 고용보험료 0.9%를 떼요. 공고 수는 이 구의 업종별 빈 일자리에 따라 바뀝니다. 지금까지 ${sv.work.n}번, ${won(sv.work.won)} 벌었어요.</small>`;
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
  let t = 0;
  const iv = setInterval(() => { t += 1; if (t % 30 === 0) { sync(); dailyNews(); } tickJob(1); if (t % 5 === 0) govHook(); }, 1000);
  const newsTimer = setTimeout(dailyNews, 3000);
  ready();

  const api = {
    B, now, streetChange, gu: code => { const g = gIx.get(String(code)); return g == null ? null : guView(g); }, guAt: (x, z) => { const g = guOf(x, z); return g < 0 ? null : guView(g); },
    shop, shopLine, px, offers, takeJob, setPolicy, policy: () => now().policy, project,
    korea: () => loadNat().then(() => (NB ? { B: NB, now: () => (syncNat(), { ...C.indicators(NB, nst), week: wk, hist: nhist }), region: id => regionView(rIx(id)), regionAt: (x, z) => { const id = regionOf(x, z) || (guOf(x, z) >= 0 ? '서울' : null); return id ? regionView(rIx(id)) : null; } } : null)),
    on: (k, f) => { if (k === 'event') listeners.add(f); return () => listeners.delete(f); }, events: () => evs.slice(), render, app,
    setToast: on => { sv.toast = on ? 1 : 0; save(); },
    dispose() { globalThis.removeEventListener?.('koop:body-save', leaveBody); clearInterval(iv); clearTimeout(newsTimer); controller.abort(); tables.clear(); },
  };
  G.econ = api;
  return api;
}
