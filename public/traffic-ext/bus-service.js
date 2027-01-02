// 실제 노선으로 다니는 시내버스 (번들 밖, src/traffic/index.js가 부른다). 자료는 bus-net.js의 타일(public/bus/<지역>/).
// 1) 플레이어 둘레의 노선을 실제 정류장 차례대로 게임 길 위에 잇는다(plan). 노선이 둘레를 한 번 지나가는 몫이 '지나감'(pass) 하나다.
// 2) 첫차, 막차, 하루 횟수로 정한 출발마다 버스가 지금 노선 어디쯤인지 셈해(표정 속도는 추정), 둘레에 들어온 버스만 실제 차로 내보낸다(start).
//    그래서 정류장에서 기다리는 시간이 배차간격과 같다. 실제 시간표는 설정에서 켜고, 기본은 노선마다 1분에 한 대인 촘촘한 배차다(leaves. 심야버스와 새벽버스는 그때도 운행 시간에만 다닌다). 다음 버스까지 건너뛰기(skip)는 버스 시계만 앞으로 돌리는 편의 기능이다.
// Real city buses: routes are laid over the road graph in their real stop order, and every departure of the day has a place on its route at
// this minute, so buses appear where and when the timetable says. Waiting at a stop takes the real interval; skip() moves the bus clock on.
import { COACH, coachImport, createBusTiles, dayOf, countOf, minuteAt, joinCoach, joinTiles } from './bus-net.js';
import { regionsNear } from './bases.js';
import { busPath, snapStop } from './regional.js';
import { atCoachPoint, coachCallScale, remainingCoachCalls, replaceRideRoute } from './bus-net.js';
import { createHampyeongMarketDay } from './hampyeong-market-day.js';

const { abs, ceil, floor, hypot, max, min, round } = Math;
const NEAR = 2600, FAR = 9000;   // 이 안에 걸치는 타일을 받는다(m). FAR: 버스에 타 있을 때
const RING = [70, 660];          // 버스를 내보내는 거리(m). 700 m를 넘으면 교통이 거둬 간다
const LEAD = 750;                // 첫 정류장 앞, 마지막 정류장 뒤로 잇는 길(m)
const SIDE = 7;                  // 골목은 이만큼(m) 더 먼 것으로 본다. 시내버스는 대개 옆의 큰길에 선다(추정)
const YARD = 110;                // 터미널과 종점은 길에서 떨어져 있어 이 안의 큰길에 세운다(m, 단순화: 실제로는 마당 안에 선다)
const DAY = 1440;
const LINE = 2;                  // 촘촘한 배차에서 한 정류장이 1분에 받는 버스 수. 이보다 많은 노선이 서는 정류장에서는 노선마다 돌아가며 온다
const ROOM = [4, 4, 12];         // 촘촘한 배차에서 한꺼번에 내보내는 버스 수: 기다리는 정류장으로 오는 버스, 그 밖의 버스, 정류장에 서 있지 않을 때 모두
const ROOM_COACH = [3, 2, 5];      // 고속버스 차량(여섯 대)의 같은 수
const ROOM_BAY = [5, 1];         // 터미널 둘레에 있을 때 고속버스: 승차장으로 들어올 차, 지나가거나 떠난 차
const BAY = 3;                   // 이만큼의 고속버스 노선이 서면 터미널 승차장으로 본다(추정)
const ALIKE = 3;                 // 서지 않고 같은 길로 지나가기만 하는 고속버스 노선은 이만큼만 놓는다(경부고속도로에는 수백 노선이 지난다)
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 2 ** 32; };
const cellKey = (i, j) => i * 100003 + j; // src/traffic/index.js edgeBuckets의 열쇠와 같다
/** 정차와 신호까지 넣은 표정 속도(m/s, 추정: 서울 시내버스 약 20 km/h, 농어촌은 신호가 적어 빠르다) */
export const SPEED = { city: 5.5, express: 7, metro: 8.5, village: 5, rural: 8, night: 6.5, airport: 11, loop: 5.5, highway: 20, intercity: 16 };
// 자정 앞뒤: 전날 막차가 아직 길에 있을 수 있고, 막차 뒤에는 다음 날 첫차를 기다린다. 사흘치 출발 시각(분)을 빠른 차례로
const plans = new WeakMap();
export function trips(r, days) { // days: 어제, 오늘, 내일의 요일. 공휴일은 0이라 이웃 날의 요일로 셈할 수 없다
  const q = plans.get(r);
  if (q?.days === days) return q.A;
  // Build the cached timeline directly. Most days are already ordered,
  // but a late service may overlap the next day's first departures.
  let total = 0;
  for (const wd of days) total += countOf(dayOf(r, wd));
  const A = new Array(total);
  let at = 0, sorted = true;
  for (let i = 0; i < days.length; i++) {
    const d = dayOf(r, days[i]), n = countOf(d), shift = (i - 1) * DAY;
    for (let j = 0; j < n; j++) {
      const minute = minuteAt(d, j) + shift;
      if (at && A[at - 1] > minute) sorted = false;
      A[at++] = minute;
    }
  }
  if (!sorted) A.sort((a, b) => a - b);
  plans.set(r, { days, A });
  return A;
}
/** 차례로 놓인 A에서 v 이상인 첫 자리 */
const from = (A, v, b = A.length) => { let a = 0; while (a < b) { const m = a + b >> 1; A[m] < v ? a = m + 1 : b = m; } return a; };
// 심야버스와 새벽버스: 어느 요일에도 낮(05:30 ~ 21:30)에 떠나는 차가 없는 노선. 이름이 아니라 시간표로 가른다(새벽A160, N6701, 막차만 다니는 갈래도 있다)
// Night and dawn lines: no departure between 05:30 and 21:30 on any day. Read from the timetable, not from the name
const darkness = new WeakMap(), DAWN = 330, DUSK = 1290, SHIFT = 120; // SHIFT: 이 안에(분) 이어지는 출발은 한 운행 시간대로 본다
export function dark(r) {
  let v = darkness.get(r);
  if (v !== undefined) return v;
  v = false;
  for (const d of [r.wd, r.sat, r.sun]) for (let i = 0, n = countOf(d); i < n; i++) {
    const m = minuteAt(d, i) % DAY;
    if (m >= DAWN && m < DUSK) { darkness.set(r, false); return false; }
    v = true;
  }
  darkness.set(r, v);
  return v;
}
/** 시각 v에 떠나는 차가 운행 시간대 안에 있나: 첫차부터 막차까지. 한 번만 떠나는 노선도 간격 H 안에 한 대는 떠난다 */
const within = (A, v, H) => { const i = from(A, v + 1e-6); return i > 0 && (v - A[i - 1] < H || i < A.length && A[i] - A[i - 1] <= SHIFT); };

function interval(d, n, minute) {
  if (n < 2) return n ? DAY : 0;
  if (d.length === 3) return max(1, round((d[1] - d[0]) / (n - 1)));
  const i = max(1, min(n - 1, from(d, minute, n)));
  return max(1, round(d[i] - d[i - 1]));
}

/** 노선 하나를 길 위에 놓는다: 둘레 안에서 잇달아 서는 정류장마다 한 '지나감' */
export function layRoute(r, snap, leg) {
  const out = [], far = r.coach ? 6500 : 3500, skip = r.coach ? 14 : 4, least = r.coach ? 3500 : 700; let p = null; // 고속버스는 터미널에서 큰길로 나가려고 한 바퀴 돌기도 한다
  const shut = () => { if (p) out.push(p); p = null; };
  // 길 한가운데서 돌아서야 닿는 정류장: 길 건너편 정류장이 차례에 섞였거나 방향이 잘못 붙은 것이다. 다음 정류장에 바로 갈 수 있으면 건너뛴다
  const turns = (a, way, b) => [...way, b].some((q, i, W) => { const o = i ? W[i - 1] : a; return q.v === o.u && q.u === o.v; });
  const stray = (last, n) => {
    for (let j = n + 1; j <= n + 2 && j < r.stops.length; j++) {
      if (!r.coach && r.stops[j].i > r.stops[j - 1].i + 1) break;
      const t = r.stops[j], e = snap(t)?.[0]; if (!e || e === last.e) continue;
      const w = leg(last.e, e, max(700, (t.d - last.d) * 2.2));
      if (w && !turns(last.e, w, e)) return true;
    }
    return false;
  };
  for (const [n, s] of r.stops.entries()) {
    // Missing source indices mean a municipal tile is absent. Do not route
    // straight across its stops, even if the last and next bay coincide.
    // A loaded stop that fails snapping still uses the usual skip tolerance.
    if (!r.coach && n && s.i > r.stops[n - 1].i + 1) shut();
    const at = snap(s); if (!at) continue;
    const e = at[0], last = p?.calls.at(-1);
    // 굽기에서 쓴 지도 도로와 게임 길이 달라 먼 고리를 돌아 나오는 노선이 있다: 고속버스는 노선 거리 대신 곧은 거리로 본다
    if (last && (s.i - last.i > skip || (r.coach ? hypot(s.x - last.x, s.z - last.z) : s.d - last.d) > far)) shut();
    const via = s.via || 0; // 서지 않고 지나는 점(고속버스)
    if (!p) { p = { seq: [e], arc: [0], calls: [{ i: s.i, d: s.d, x: s.x, z: s.z, e, a: at[1], at: at[1], k: 0, via }] }; continue; }
    if (last.e === e) { if (last.via && !s.via) Object.assign(last, { i: s.i, d: s.d, x: s.x, z: s.z, a: last.a - last.at + at[1], at: at[1], via: 0 }); continue; }
    const way = leg(last.e, e, max(least, (s.d - last.d) * 2.2));
    if (way && turns(last.e, way, e) && stray(last, n)) continue;
    if (!way && via && s.i - last.i < skip) continue; // 지나는 점이 건너편 차도에 붙었으면 건너뛴다
    if (!way) { shut(); p = { seq: [e], arc: [0], calls: [{ i: s.i, d: s.d, x: s.x, z: s.z, e, a: at[1], at: at[1], k: 0, via }] }; continue; }
    for (const q of [...way, e]) { p.arc.push(p.arc.at(-1) + p.seq.at(-1).L); p.seq.push(q); }
    p.calls.push({ i: s.i, d: s.d, x: s.x, z: s.z, e, a: p.arc.at(-1) + at[1], at: at[1], k: p.seq.length - 1, via });
  }
  shut();
  return out;
}
// One platform can be both the first and last stop. Keep the first visit
// in the public map used by route listings. Link later visits only where
// needed, without allocating a second map or an array for every stop.
function callsByEdge(calls) {
  const stops = new Map();
  for (const c of calls) {
    if (c.via) continue;
    let first = stops.get(c.e);
    if (!first) stops.set(c.e, c);
    else {
      while (first.nextVisit) first = first.nextVisit;
      first.nextVisit = c;
    }
  }
  return stops;
}

// Municipal routes sometimes serve two separate platforms with the same
// village name in succession. Keep calls around a turnaround, duplicate
// survey points and missing fragments under the old name filter.
export function distinctRegionalCalls(route, previous, stop) {
  if (!previous || !stop || previous.name !== stop.name || typeof stop.name !== 'string' ||
      stop.name === '공공시설' || !stop.name.trim() || previous.via || stop.via) return false;
  if (!route || route.coach || COACH.has(route.kind) || typeof route.id !== 'string' ||
      !route.id.includes(':') || route.id.startsWith('seoul:')) return false;
  if (!Number.isInteger(previous.i) || previous.i < 0 || stop.i !== previous.i + 1 || (route.turn > 0 && (previous.i === route.turn || stop.i === route.turn))) return false;
  const dx = stop.x - previous.x, dz = stop.z - previous.z;
  return Number.isFinite(dx) && Number.isFinite(dz) && dx * dx + dz * dz >= 10000;
}

function visit(p, e, k) {
  let c = p?.stop.get(e);
  while (c && c.k < k) c = c.nextVisit;
  return c;
}

// A scheduled bus can traverse the platform road between two calls.
// A route preview asks about a future edge, but a door check must match
// the current occurrence. Keep the fallback during route reassignment.
function onVisit(p, a, e) {
  return a.edge === e && a.kri != null && p.seq[a.kri] === e;
}

/** 노선 거리 d(m)에 있는 버스의 길 위 자리(지나감의 처음부터 m). 둘레 밖이면 NaN */
export function arcAt(p, d) {
  const C = p.calls;
  if (d < C[0].d) { const a = C[0].a - (C[0].d - d); return a >= 0 ? a : NaN; }
  for (let i = 1; i < C.length; i++) if (d < C[i].d) { const f = (d - C[i - 1].d) / max(1, C[i].d - C[i - 1].d); return C[i - 1].a + (C[i].a - C[i - 1].a) * f; }
  const a = C.at(-1).a + d - C.at(-1).d;
  return a < p.arc.at(-1) + p.seq.at(-1).L ? a : NaN;
}

export function createBusService({ origin, get, loadTimetable = () => import('./coach-real.js') }) {
  const runs = new WeakMap(), done = new Map();
  const marketDay = createHampyeongMarketDay();
  let ver = 0, passes = [], T = NaN, day = 0, hour0 = NaN, days = [0, 1, 2], ahead = 0, cand = [], tickT = 0, px = 0, pz = 0, web = null, ride = null;

  // ---- 자료 ----
  // Batch changes until the planner checks the version. A slow tile on a
  // previous route must not delay usable local routes in the next town.
  let deadline = 0;
  const { tiles, lists, load: nearby, pendingHere, dispose: disposeTiles, fareAreaAt } = createBusTiles(get, () => {
    // Give neighbouring tiles up to half a service tick to arrive together.
    deadline ||= performance.now() + 250;
  });
  function version() {
    if (deadline && (performance.now() >= deadline || !pendingHere())) { deadline = 0; ver++; }
    return ver;
  }
  const inSeoul = (x, z) => abs(x) < 26000 && abs(z) < 26000;
  function load(x, z) {
    const ids = regionsNear(x, z, origin).map(r => r.id); if (inSeoul(x, z)) ids.push('seoul'); ids.push('coach');
    nearby(ids, x, z, ride ? FAR : NEAR);
  }

  // ---- 길 위에 놓기 ----
  // Detours can outlive a plan because fleet agents are pooled. A revision
  // identifies the plan without keeping every other route and stop alive.
  // The same downloaded tiles can be replanned after a road rebuild.
  let revision = 0, seen = null;
  function clear() {
    revision++;
    seen = null;
    for (const p of passes) for (const e of p.seq) if (e.nbs) { e.nbs = null; e.rt = -1; }
    passes = []; cand = [];
    // These caches otherwise keep the retired route array until a rider
    // enables frequent mode or picks another coach destination.
    beatOf = beatAt = wishOf = null;
    bound.clear();
  }
  // 큰길에서 갈 수 있고 큰길로 돌아올 수도 있는 교차점들. 끊긴 골목이나 옆 도로 조각에 정류장을 붙이면 노선이 거기서 끊긴다
  let core = null;
  function* throughRoads({ edges, nodes }, lo, hi) {
    if (core?.first === edges[lo] && core.n === hi - lo) return core.set;
    const into = new Map(), main = [];
    for (let i = lo; i < hi; i++) { const e = edges[i]; if (e.dead) continue; into.has(e.v) ? into.get(e.v).push(e.u) : into.set(e.v, [e.u]); if (e.c <= 2) main.push(e); if (!(i % 4000)) yield; }
    function* walk(a, next) { const seen = new Set([a]), Q = [a]; for (let i = 0; i < Q.length; i++) { for (const v of next(Q[i])) if (!seen.has(v)) { seen.add(v); Q.push(v); } if (!(i % 3000)) yield; } return seen; }
    let set = new Set();
    for (let t = 0; t < 4 && main.length; t++) { // 출발점이 외딴 조각일 수 있어 네 번까지 고른다
      const a = main[floor(main.length * (t + .5) / 4)].v;
      if (set.has(a)) continue;
      const out = yield* walk(a, u => (nodes[u]?.[3] || []).filter(k => k >= lo && k < hi && edges[k] && !edges[k].dead).map(k => edges[k].v)), back = yield* walk(a, u => into.get(u) || []);
      const both = new Set([...out].filter(u => back.has(u))); if (both.size > set.size) set = both;
    }
    core = { first: edges[lo], n: hi - lo, set };
    return set;
  }
  /** graph의 lo..hi 길에 노선을 놓는다. 돌려줌: 이 둘레에 자료가 있으면 노선 목록, 없으면 null */
  function plan(...a) { const g = planSteps(...a); let q; do q = g.next(); while (!q.done); return q.value; }
  // 서울: 길 그래프는 그대로 두고, 500 m 움직이거나 자료가 오면 둘레의 실제 노선만 조금씩 다시 놓는다
  let cityX = NaN, cityZ = NaN, cityVer = 0, cityJob = null;
  const cityReset = () => { cityX = NaN; cityJob = null; };
  function city(graph, end, x, z) {
    if (version() !== cityVer || !(hypot(x - cityX, z - cityZ) < 500)) { cityVer = ver; cityX = x; cityZ = z; cityJob = planSteps(graph, 0, end, x, z, 1500); }
    if (!cityJob) return null;
    let q; const t0 = performance.now(); do q = cityJob.next(); while (!q.done && performance.now() - t0 < 1.5);
    if (!q.done) return null;
    cityJob = null; return q.value?.routes || [];
  }
  /** 같은 일을 조금씩: 다 되기 전까지는 앞의 노선이 그대로 다닌다. 서울 도심은 한 번에 하면 40 ms가 넘는다 */
  const rideId = () => { const q = ride && runs.get(ride); return q ? q.key.slice(0, q.key.indexOf('|')) : ''; };
  let CR = null;
  const timetable = coachImport(loadTimetable, module => {
    CR = module.createCoachReal(undefined, () => ver++);
    ver++;
  });
  function realTimes() {
    if (!CR) timetable.request();
    return CR;
  }
  // A getter created inside planSteps can keep the whole search alive
  // through one displayed route, including the reverse graph and leg cache.
  function passHeadway() { return headway(this.r); }
  function* planSteps(graph, lo, hi, x, z, reach, wipe) {
    const { edges, nodes, edgeBuckets } = graph, T = [...tiles].filter(([, t]) => t), ix = lists.get('coach')?.ix, near = [], alike = new Map(), my = rideId();
    // 탄 고속버스의 노선은 멀리까지 놓는다: 지나는 점이 1.4 km마다 있어 좁게 놓으면 빠르게 달리다 노선 밖으로 나간다
    const span = r => (r.coach && r.id === my ? max(reach, 6000) : reach), inside = (s, r) => abs(s.x - x) < span(r) && abs(s.z - z) < span(r);
    const area = { x, z, reach, ride: my }, local = [], coaches = [];
    for (const [key, t] of T) (key.startsWith('coach/') ? coaches : local).push(t);
    const R = joinTiles(local, area); yield;
    const tago = real && ix ? realTimes() : null; tago?.sweep(); // 실제 버스 시간표를 켰을 때만: 고속, 시외버스의 출발 시각을 TAGO 자료로 바꾼다 (coach-real.js)
    if (ix) for (const [id, r] of joinCoach(ix, coaches, area)) { tago?.times(r); R.set(id, r); } yield;
    if (air) for (const r of R.values()) air.amend(r, SPEED[r.kind] || 5.5); // 공항에 있을 때만: 공항공사가 실은 시각 (airport-bus.js)
    for (const r of R.values()) {
      const S = r.stops.filter(s => inside(s, r)); if (!S.length) continue;
      if (r.coach && S.every(s => s.via) && r.id !== my) { const k = S.map(s => s.x + ',' + s.z).join(), n = alike.get(k) || 0; alike.set(k, n + 1); if (n >= ALIKE) continue; }
      near.push(r);
    }
    const mine = ride && runs.get(ride);
    if (mine) {
      const id = rideId();
      // Boarding may have changed during a yield, outside the original area.
      let route = R.get(id);
      if (!route && id !== my) {
        const only = { ride: id };
        route = id.startsWith('coach:') ? ix && joinCoach(ix, coaches, only).get(id) : joinTiles(local, only).get(id);
      }
      replaceRideRoute(mine, route, ix);
    }
    if (!near.length && !mine) { clear(); return null; }
    if (wipe) { clear(); wipe(); }
    yield;
    let base = nodes.length, top = 0;
    for (let i = lo; i < hi; i++) { base = min(base, edges[i].u, edges[i].v); top = max(top, edges[i].u, edges[i].v); }
    const size = max(1, top - base + 1), count = 4 * (hi - lo) + 8;
    // The search marks what it has seen with a number that goes up at every search (regional.js busPath), so its lists never need to be new.
    // The same lists serve as long as the roads are the same: a new set every 500 m of flight was 15 MB waiting for the collector.
    const kept = web && web.edges === edges && web.nodes === nodes && web.base === base && web.e0 === lo && web.seen.length === size && web.costs.length === count;
    const heap = kept ? web : { seen: new Uint32Array(size), dist: new Float64Array(size), prev: new Int32Array(size), costs: new Float64Array(count), ids: new Int32Array(count), base, edges, nodes, e0: lo, stamp: 0, cap: 0 };
    web = heap;
    const legs = new Map(), leg = (a, b, cap) => {
      const k = a.id + ',' + b.id; let w = legs.get(k);
      if (w === undefined || w === null && legs.get(k + 'c') < cap) { heap.cap = cap; w = busPath(a, b, heap); legs.set(k, w); legs.set(k + 'c', cap); }
      return w;
    };
    // 많은 노선이 서는 정류장부터 길에 붙인다. 한 길에는 정류장이 하나라 가까운 둘은 하나로 합친다
    const use = new Map(), key = s => round(s.x) + ',' + round(s.z), at = new Map();
    for (const r of near) r.stops.forEach((s, i, S) => { if (inside(s, r)) { const k = key(s), u = use.get(k); u ? u.n++ : use.set(k, { s, n: 1, by: [S[i - 1] || s, S[i + 1] || s, r.coach] }); } });
    // 지나는 점은 고속도로에 있다. 놓인 길의 가장자리에서는 고속도로로 돌아올 길이 없어 큰길과 따로 떨어져 보이므로 가리지 않는다
    const through = yield* throughRoads(graph, lo, hi), pass = e => (e.c >= 4 ? SIDE : 0), extra = e => through.size && !through.has(e.u) | !through.has(e.v) ? Infinity : e.c >= 4 ? SIDE : 0;
    const ends = new Set(near.flatMap(r => [r.stops[0], r.stops.at(-1)])); let work = 0;
    // 가운데 차로 정류장과 넓은 길의 정류장은 길 어느 쪽인지로는 못 붙인다. 앞뒤 정류장이 놓인 쪽을 가는 방향으로 본다(추정)
    const median = (s, [p, q]) => {
      const X = q.x - p.x, Z = q.z - p.z, l = hypot(X, Z); if (l < 50) return null;
      const m = snapStop({ x: s.x, z: s.z, tx: X / l, tz: Z / l, free: true }, edges, edgeBuckets, lo, hi, extra, 26);
      return m && (!(m[0].stopS > 0) || abs(m[0].stopS - m[1]) < 150) ? m : null;
    };
    for (const [k, { s, by }] of [...use].sort((a, b) => b[1].n - a[1].n)) {
      if (!(++work % 12)) yield;
      if (s.via) { const m = snapStop({ x: s.x, z: s.z, tx: s.tx, tz: s.tz, free: true }, edges, edgeBuckets, lo, hi, pass, 26); if (m) at.set(k, m); continue; }
      // 고속버스 정류장은 지도 도로의 가운데에서 잰 자리라 길 어느 쪽인지는 보지 않고 방향만 본다. 그 방향으로 가는 길이 없으면(일방통행) 옆의 길에 세우고 돌아 나간다
      const m = by[2] && (snapStop({ x: s.x, z: s.z, tx: s.tx, tz: s.tz, free: true }, edges, edgeBuckets, lo, hi, extra, 26) || snapStop({ x: s.x, z: s.z, tx: 0, tz: 0, free: true, any: true }, edges, edgeBuckets, lo, hi, extra, 45)) || snapStop(s, edges, edgeBuckets, lo, hi, extra) || (/터미널|정류소|차고지|환승|역|종점/.test(s.name) || by[2] || ends.has(s)) && snapStop({ ...s, tx: 0, tz: 0 }, edges, edgeBuckets, lo, hi, extra, YARD) || median(s, by); if (!m) continue;
      const e = m[0];
      if (!(e.stopS > 0)) { e.stopS = max(18, min(e.L - 7, m[1])); e.sn = s.name; }
      at.set(k, [e, e.stopS]);
    }
    yield;
    // 첫 정류장 앞과 마지막 정류장 뒤의 길: 버스가 정류장에서 갑자기 생기지 않고 달려와 서고, 달려 나간다(이웃 정류장 쪽 길, 없으면 곧은 길. 추정)
    const into = new Map(); for (let i = lo; i < hi; i++) { const e = edges[i]; if (!e.dead) into.has(e.v) ? into.get(e.v).push(e) : into.set(e.v, [e]); if (!(i % 4000)) yield; }
    const lead = (e, to, back) => {
      const out = [], seen = new Set([e]); let m = 0;
      while (m < LEAD) {
        let best = null, bs = -.4; const [X, Z] = back ? e.pts : e.pts.slice(-2), D = to && hypot(to.x - X, to.z - Z);
        for (const q of back ? into.get(e.u) || [] : (nodes[e.v]?.[3] || []).map(i => edges[i])) {
          if (!q || q.dead || q.cf || q.id < lo || q.id >= hi || seen.has(q) || (back ? q.u === e.v : q.v === e.u)) continue;
          const [x, z] = back ? q.pts : q.pts.slice(-2);
          let v = back ? q.dx1 * e.dx0 + q.dz1 * e.dz0 : e.dx1 * q.dx0 + e.dz1 * q.dz0;
          if (D > 60) v += 1.5 * (D - hypot(to.x - x, to.z - z)) / max(20, q.L); v -= (q.c || 0) * .1 + (q.c >= 4 ? .8 : 0);
          if (v > bs) { bs = v; best = q; }
        }
        if (!best) break;
        seen.add(best); out.push(best); m += best.L; e = best;
      }
      return back ? out.reverse() : out;
    };
    const hasRoad = s => { let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of edgeBuckets.get(cellKey(floor(s.x / 250) + a, floor(s.z / 250) + b)) || []) { const e = edges[k]; if (k >= lo && k < hi && !e.dead && hypot(e.mx - s.x, e.mz - s.z) < e.L / 2 + 60) n++; } return n > 0; };
    const routes = [];
    for (const r of near) for (const p of (yield, layRoute(r, s => at.get(key(s)), leg))) {
      const near1 = i => r.stops.find(s => s.i === i), pre = lead(p.seq[0], near1(p.calls[0].i - 1), true), m = pre.reduce((s, e) => s + e.L, 0);
      p.seq = [...pre, ...p.seq, ...lead(p.seq.at(-1), near1(p.calls.at(-1).i + 1), false)];
      let a = 0; p.arc = p.seq.map(e => (a += e.L) - e.L);
      for (const c of p.calls) { c.a += m; c.k += pre.length; }
      const back = r.turn > 0 && p.calls[0].i >= r.turn;
      Object.assign(p, { r, id: r.id, no: r.no, name: back ? `${r.to} ~ ${r.from}` : `${r.from} ~ ${r.to}`, est: 0, real: 1, n: p.calls.length, loop: -1, v: SPEED[r.kind] || 5.5, coach: COACH.has(r.kind), stop: callsByEdge(p.calls) });
      // 다음 정류장 둘레의 길이 아직 안 왔으면 끝이 아니다. 길이 오면 이어서 놓는다
      const last = p.calls.at(-1).i, nx = r.stops.find(s => s.i > last);
      // Never call a gap in a loaded route the final destination. The turn
      // also proves an onward section exists when no later tile has arrived.
      const gap = !r.coach && (nx ? nx.i > last + 1 : last < r.turn);
      p.end = gap ? 2 : !nx ? 1 : inside(nx, r) && hasRoad(nx) && !r.coach ? 2 : 0; // 고속버스는 여기서 못 이어도 다음 지나는 점들 쪽으로 가다가 다시 노선에 오른다
      // 번호가 없는 농어촌 노선(위안리 방면)은 번호 자리를 비우고 가는 곳을 이름으로 보인다
      const numbered = /\d/.test(p.no); p.showNo = numbered ? p.no : ''; p.showName = numbered ? p.name : p.no;
      Object.defineProperty(p, 'headwayMin', { get: passHeadway });
      routes.push(p);
    }
    clear();
    routes.forEach((p, k) => p.seq.forEach((e, i) => { if (!e.b) e.b = true; if (!e.nbs) { e.nbs = {}; e.rt = k; } e.nbs[k] ??= p.seq[i + 1] || null; }));
    passes = routes; tickT = 0;
    return { routes, stops: at.size, edges: new Set(routes.flatMap(p => p.seq)).size };
  }

  // ---- 시간표 ----
  const now = () => T + ahead;
  // 촘촘한 배차(기본): 게임에서 오래 기다리지 않도록 노선마다 밤낮없이 1분에 한 대씩 다닌다. 실제 배차가 아니다.
  // 심야버스와 새벽버스(dark)만은 첫차부터 막차까지만 다닌다. 낮에 N버스가 보이면 이상하다
  // 실제 시간표는 설정의 '실제 버스 시간표'(st.busReal)를 켜면 쓴다. 노선이 LINE개보다 많은 정류장에서는 합쳐서 1분에 LINE대가 되게 노선마다 간격을 늘린다.
  // 기다리는 정류장(want)에는 고른 간격으로 온다
  // 작은 읍내 터미널에 열두 대가 몰리면 서로 막혀 아무도 못 온다: 정류장으로 오는 버스와 그 밖의 버스를 room대까지만 내보낸다
  let room = { 0: [99, 99], 1: [99, 99] }, bay = false, real = false, beat = new Map(), beatOf = null, beatAt = null, wish = '', beatFor = '';
  // A real departure ending here cannot collect waiting passengers. Dense
  // mode balances inbound traffic against through traffic instead, including
  // the final drop-offs, so its existing approach quotas must stay intact.
  const takes = (p, c) => !!c && !(p.end && c === p.calls.at(-1));
  let boardingAt = null, resting = '', jumped = false;
  /** 심야, 새벽 노선이 쉬는 때인가: 지금 이 둘레를 지나는 차도, 몇 분 안에 들어올 차도 없다 */
  function idle(p) {
    if (!dark(p.r)) return false;
    const A = trips(p.r, days), u = 60 * p.v, t = now(), lo = t - (p.calls.at(-1).d + LEAD) / u, hi = t - (p.calls[0].d - LEAD) / u + 2, i = from(A, lo);
    return !(A[i] <= hi || i > 0 && A[i] - A[i - 1] <= SHIFT);
  }
  function pace(want) {
    // Lines at rest take no share of a stop, so the spacing changes when one starts or ends its service
    let rest = '';
    const off = new Set();
    passes.forEach((p, k) => { if (idle(p)) { off.add(p); rest += k + ','; } });
    if (beatOf === passes && beatFor === wish && rest === resting && (!want || want === beatAt)) return;
    beatOf = passes; beatAt = want; beatFor = wish; resting = rest; beat = new Map();
    const at = new Map(), here = new Map(); // 정류장 길마다 태우는 노선들
    for (const p of passes) if (!off.has(p)) for (const c of p.calls) {
      if (!takes(p, c)) continue;
      const k = c.e.id * 2 + p.coach; // 시내버스와 고속버스는 따로 센다
      if (!at.has(k)) at.set(k, new Set()); at.get(k).add(p.id);
      if (c.e === want && !c.via && !here.has(p.id)) here.set(p.id, [c.d / p.v / 60, p.coach]);
    }
    const set = (id, H, o) => beat.set(id, { H, o, tag: `${id}|${H.toFixed(2)},${o.toFixed(2)},` });
    // 고른 행선지(wish)로 가는 노선은 그 노선들끼리만 나누어 1분마다 온다
    for (const S of [0, 1].flatMap(c => { const L = [...here.keys()].filter(id => +here.get(id)[1] === c).sort(), W = c ? L.filter(id => goesTo(id)) : []; return W.length ? [W, L.filter(id => !W.includes(id))] : [L]; }))
      S.forEach((id, i) => { const H = max(1, S.length / LINE); set(id, H, H * i / S.length - here.get(id)[0]); });
    const most = new Map();
    for (const S of at.values()) for (const id of S) most.set(id, max(most.get(id) || 1, S.size));
    for (const [id, n] of most) if (!beat.has(id)) { const H = max(1, n / LINE); set(id, H, H * hash(id)); }
    for (const p of off) if (!beat.has(p.id)) set(p.id, 1, hash(p.id));
  }
  /** 탄 고속버스가 앞으로 서는 곳 [{ name, x, z, km }] (먼 곳까지) */
  function line(a) {
    const q = runs.get(a), r = q && a.spawnN === q.n && q.r, ix = lists.get('coach')?.ix; if (!r?.calls || !ix) return null;
    return remainingCoachCalls(q, ix);
  }
  // 고른 행선지로 가나: 기다리는 정류장(want)보다 뒤에 그 이름이 있는 노선
  let wishOf = null; const bound = new Map();
  let target = null;
  function select(name, place) {
    wish = name || '';
    // Do not keep the picker, terminal page, pass or vehicle alive.
    target = wish && Number.isFinite(place?.x) && Number.isFinite(place?.z) ? { x: place.x, z: place.z } : null;
    beatOf = wishOf = null;
    bound.clear();
    tickT = 0;
  }
  const goesTo = (id, at = boardingAt) => {
    if (!wish) return false;
    // One scan per choice, not a scan of all passes per route at the bay.
    // Keep only matching passes, including separate windows of one route.
    if (wishOf !== passes) {
      const ix = lists.get('coach')?.ix;
      if (!ix) return false;
      bound.clear();
      wishOf = passes;
      for (const p of passes) {
        if (!p.coach || !p.r.calls) continue;
        for (let to = p.r.calls.length - 1; to > 0; to--) {
          const s = ix.s[p.r.calls[to]];
          if (s[0] !== wish || !atCoachPoint(target, s[1], s[2])) continue;
          if (!bound.has(p.id)) bound.set(p.id, []);
          bound.get(p.id).push([p, to, stopsOf(p.r)]);
          break;
        }
      }
    }
    const L = bound.get(id);
    if (!L) return false;
    return L.some(([p, to, N]) => {
      if (!at) return to > 0;
      const c = p.stop.get(at);
      if (!takes(p, c)) return false;
      const from = N.indexOf(p.r.stops.find(s => s.i === c.i)?.name);
      return from >= 0 && to > from;
    });
  };
  /** 고속버스 노선이 차례로 서는 곳의 이름(먼 곳까지) */
  const stopsOf = r => { const ix = lists.get('coach')?.ix; return r.calls && ix ? r.calls.map(k => ix.s[k][0]) : []; };
  /** 시각 v부터의 출발을 차례로 꺼내는 함수: () => [출발 분, 이름] 또는 null */
  function leaves(p, v) {
    if (real) { const A = trips(p.r, days); let i = from(A, v); return () => (i < A.length ? [A[i], name(p, A, i++)] : null); }
    const q = beat.get(p.id), z = day * DAY; if (!q) return () => null;
    let m = ceil((v + z - q.o) / q.H);
    if (!dark(p.r)) return () => [m * q.H + q.o - z, q.tag + m++];
    const A = trips(p.r, days); // 심야, 새벽 노선은 첫차와 막차 사이에만 촘촘하다
    return () => {
      for (;;) {
        const t = m * q.H + q.o - z;
        if (within(A, t, q.H)) return [t, q.tag + m++];
        const i = from(A, t);
        if (i === A.length) return null;
        m = max(m + 1, ceil((A[i] + z - q.o) / q.H));
      }
    };
  }
  function headway(r) {
    if (!real) return round(beat.get(r.id)?.H || 1);
    // skip() advances only the bus clock. After midnight use tomorrow's
    // timetable (including holidays) and compare its local minutes.
    const clock = now(), next = clock >= DAY;
    const t = next ? clock - DAY : clock;
    const today = dayOf(r, days[next ? 2 : 1]), n = countOf(today);
    // A 24:55 Friday departure still runs on Friday's headway at 00:10
    // Saturday. Do not replace an already-started Saturday service.
    if (!n || t < today[0]) {
      const prior = dayOf(r, days[next ? 1 : 0]), m = countOf(prior);
      if (m && prior[0] <= DAY + t) {
        const last = prior.length === 3 && m > 1 ? prior[1] : prior[m - 1];
        if (last >= DAY + t) return interval(prior, m, DAY + t);
      }
    }
    return interval(today, n, t);
  }
  // 출발 하나의 이름: 날을 넘겨도 그대로다. 같은 분에 둘이 떠나면 차례로 가른다
  const name = (p, A, i) => { let k = 0; while (A[i - k - 1] === A[i]) k++; return p.id + '|' + (day * DAY + A[i]) + ',' + k; };
  /** 지금 길 위에 있는 출발들: fn(이름, 노선 거리 m). 거리가 lo..hi인 것만 */
  function eachTrip(p, fn, lo, hi) {
    const t = now(), u = 60 * p.v, next = leaves(p, t - hi / u);
    for (let q; (q = next());) { const d = (t - q[0]) * u; if (d < lo) break; fn(q[1], d); }
  }
  /** 정류장 길 e에 올 버스들: [{ pass, k, min, bus }] 빠른 차례. bus는 이미 길에 나온 차 */
  function due(e, fleet = [], n = 4) {
    n = floor(n);
    if (!(n > 0)) return [];
    const out = [], t = now(), live = new Set();
    let later = null;
    // Keep the board bounded even where many routes share a bay. Equal
    // minutes retain the fleet and pass order of the former stable sort.
    function offer(pass, k, min, bus) {
      if (out.length >= n && min >= out[n - 1].min) return false;
      let i = Math.min(out.length, n - 1);
      while (i && out[i - 1].min > min) { out[i] = out[i - 1]; i--; }
      out[i] = { pass, k, min, bus };
      return true;
    }
    for (const a of fleet) {
      const q = runs.get(a); if (!q || !a.active || a.spawnN !== q.n) continue;
      live.add(q.key);
      const p = passes[a.krt];
      if (!p?.stop.has(e) || wish && !goesTo(p.id, e)) continue;
      const at = p.seq.indexOf(a.edge, max(0, a.kri ?? 0));
      if (at < 0) continue;
      const here = p.arc[at] + a.motion[0];
      let c = visit(p, e, at);
      while (c && (c.a <= here - 1 || c.k === at && a.servedStop)) c = c.nextVisit;
      if (c && takes(p, c)) offer(p, a.krt, (c.a - here) / (p.coach ? 8 : 5.5) / 60, a);
    }
    passes.forEach((p, k) => {
      const first = p.stop.get(e);
      if (!first || wish && !goesTo(p.id, e)) return;
      for (let c = first; c && takes(p, c); c = c.nextVisit) {
        const ride = c.d / p.v / 60, next = leaves(p, t - ride), far = !real && dark(p.r) ? 60 : DAY / 2; // 낮에 심야버스를 몇 시간 뒤로 알리고 건너뛰게 하지 않는다
        for (let q, m = 0; m < n && (q = next());) {
          const min = q[0] + ride - t;
          // Keep the normal board first. For a long wait, only include
          // a coach when the rider chose its destination and TAGO supplied
          // the departures. Never extrapolate past the loaded days.
          if (min > far) {
            if (!real || out.length || min > DAY || later && later.min <= min) break;
            if (p.coach && (!wish || !p.r.tago)) break;
            if (live.has(q[1])) continue;
            later = { pass: p, k, min, bus: null };
            break;
          }
          // Departures are ordered for this visit. Once a bus cannot
          // enter the board, neither can any later one from the same list.
          if (min > 0 && !live.has(q[1])) {
            if (!offer(p, k, min, null)) break;
            m++;
          }
        }
      }
    });
    if (!out.length && later) out.push(later);
    return out;
  }

  // ---- 버스 내보내기 ----
  function place(p, a) { let i = 0; while (i + 1 < p.arc.length && p.arc[i + 1] <= a) i++; return [p.seq[i], a - p.arc[i], i]; }
  function point(e, s) { const C = e.cumLen, P = e.pts; let i = 0; while (i < C.length - 2 && C[i + 1] < s) i++; const f = (s - C[i]) / max(.01, C[i + 1] - C[i]); return [P[2 * i] + (P[2 * i + 2] - P[2 * i]) * f, P[2 * i + 1] + (P[2 * i + 3] - P[2 * i + 1]) * f]; }
  // 고속버스가 곧 승차장에 들어와 사람을 태우나. 차가 몇 대뿐이라 이미 떠난 차보다 먼저 내보낸다
  const calling = (p, a) => p.calls.some((q, j) => !q.via && q.a > a - 3 && q.a - a < LEAD && !(p.end && j === p.calls.length - 1));
  const inbound = a => { const q = runs.get(a), p = q && a.spawnN === q.n && passes[a.krt], i = p ? p.seq.indexOf(a.edge, max(0, a.kri ?? 0)) : -1; return i >= 0 && !(a.servedStop && p.stop.has(a.edge)) && calling(p, p.arc[i] + a.motion[0]); };
  function list(fleet, want) {
    const live = new Set(); cand = [];
    for (const a of fleet) { const q = runs.get(a); if (q && a.active && a.spawnN === q.n) live.add(q.key); }
    passes.forEach((p, k) => eachTrip(p, (key, d) => {
      if (live.has(key) || d < (done.get(key) ?? -Infinity)) return;
      const a = arcAt(p, d); if (!(a >= 0)) return;
      const [e, s, i] = place(p, a); if (e.dead) return;
      const [x, z] = point(e, s), far = hypot(x - px, z - pz); if (far > RING[1]) return;
      let c = want && p.stop.get(want);
      while (c && c.a <= a) c = c.nextVisit;
      const wait = c && (!real || takes(p, c)) ? (c.a - a) / 5.5 : Infinity;
      const soon = p.coach && calling(p, a); if (p.coach && !soon && p.end && a > p.calls.at(-1).a) return; // 이미 종점에 닿은 고속버스는 새로 내보내지 않는다
      cand.push({ key, k, e, s, i, x, z, far, wait, d, soon });
    }, p.calls[0].d - p.calls[0].a, p.calls.at(-1).d + LEAD));
    if (wish) for (const c of cand) if (passes[c.k].coach && goesTo(passes[c.k].id)) c.wait -= 1e4; // 고른 행선지의 버스를 먼저 내보낸다
    return cand.sort((a, b) => a.wait - b.wait || b.soon - a.soon || a.far - b.far);
  }
  const holding = (a, e) => {
    const q = runs.get(a), p = q && a.spawnN === q.n && passes[a.krt];
    const at = a.kri ?? 0;
    let c = p && e && visit(p, e, at);
    if (!real) return !!c;
    if (c && c.k === at && a.edge === e && a.servedStop) c = c.nextVisit;
    return takes(p, c);
  };

  /** 0.5초마다: 버스 시계, 노선 밖으로 나간 버스 거두기, 정류장에서 기다리는 사람 앞으로 올 버스의 자리 비우기 */
  function tick(o) {
    const { hour, dt, fleet, rider, want, spare } = o;
    px = o.x; pz = o.z;
    const h = hour * 60;
    marketDay.tick({ day: o.calendarDay ?? o.date, minute: h });
    const jump = Number.isNaN(T) || abs(((h - hour0 + DAY * 1.5) % DAY) - DAY / 2) > 5 || h !== hour0 && abs(((h - T + DAY * 1.5) % DAY) - DAY / 2) > 45; // 시각을 멈춰 둔 하늘에서는 버스 시계만 간다
    if (jump) { T = h; ahead = 0; done.clear(); jumped = true; } else { T += dt / 60; if (T >= DAY) { T -= DAY; day++; days = [days[1], days[2], (days[2] + 1) % 7]; } }
    hour0 = h; if (o.days?.some((d, i) => d !== days[i])) days = o.days;
    if (real !== !!o.real) {
      real = !real;
      if (!real) { timetable.clear(); CR?.release(); }
      done.clear(); tickT = 0; ver++;
    }
    if ((tickT -= dt) > 0) return; tickT = .5;
    ride = rider && runs.get(rider)?.n === rider.spawnN ? rider : null;
    load(px, pz);
    if (ride) { // 길에 놓이지 않은 구간: 다음 정류장에 다가간 만큼 나아간 것으로 본다. 끝내 놓이지 않은 정류장은 지나친다
      const q = runs.get(ride), p = passes[ride.krt], k = p ? p.seq.indexOf(ride.edge, max(0, ride.kri ?? 0)) : -1, s = k < 0 || k > p.calls.at(-1).k ? nextOf(q) : null;
      if (s) { const m = hypot(s.x - px, s.z - pz); q.d = m < 120 && !passes.some(p => p.r === q.r && p.calls.some(c => c.i === s.i)) ? s.d + 1 : max(q.d, s.d - m * 1.25); q.idle = q.d > (q.top ?? -1) + 5 ? 0 : (q.idle || 0) + .5; q.top = max(q.top ?? -1, q.d); }
      else q.idle = 0;
    }
    // The real timetable bypasses pace(), but its destination picker still
    // needs the current boarding stop, including after a road remap.
    boardingAt = want;
    if (!passes.length) return;
    if (!real) pace(want);
    if (done.size > 600) for (const k of [...done.keys()].slice(0, 300)) done.delete(k);
    for (const a of fleet) {
      const q = runs.get(a); if (!a.active || !a.edge) continue;
      const p = passes[a.krt], mine = q && a.spawnN === q.n;
      if (mine && p) { const i = p.seq.indexOf(a.edge, max(0, a.kri ?? 0)); if (i >= 0) { if (a !== ride || i <= p.calls.at(-1).k) q.d = routeAt(p, p.arc[i] + a.motion[0]); done.set(q.key, q.d + 60); if (jumped && !real && a !== rider && idle(p)) a.respawn ||= 1; continue; } } // 시각을 건너뛰었으면 쉬는 심야버스는 안 보일 때 거둔다
      if (mine && (a.edge.dead || q.way?.includes(a.edge)) || a === rider || a.way) continue;
      a.respawn ||= 1; // 노선을 다 지나갔거나 시간표에 없는 버스: 안 보일 때 거둔다
    }
    jumped = false;
    room = { 0: [99, 99], 1: [99, 99] }; bay = false;
    if (!real) { // [이 정류장으로 오는 버스, 그 밖의 버스]를 더 내보낼 수 있는 수
      for (const [k, R] of [[0, ROOM], [1, ROOM_COACH]]) room[k] = want ? R.slice(0, 2) : [R[2], R[2]];
      bay = !want && passes.some(p => p.coach && p.calls.some(c => !c.via && hypot(c.x - px, c.z - pz) < RING[1])); if (bay) room[1] = ROOM_BAY.slice();
      for (const a of fleet) if (a.active && a !== rider) room[a.kind === 'coach' ? 1 : 0][(bay && a.kind === 'coach' ? inbound(a) : want && holding(a, want) && !(a.edge === want && a.servedStop)) ? 0 : 1]--;
    }
    list(fleet, want);
    // 기다리는 정류장에 곧 올 버스인데 남은 차가 없으면, 그 정류장에 서지 않는 안 보이는 버스를 거둔다
    for (const c of [0, 1]) if (cand.some(q => +passes[q.k].coach === c && (q.wait < 90 || bay && c && q.soon)) && !fleet.some(a => !a.active && +(a.kind === 'coach') === c)) { const a = fleet.filter(a => +(a.kind === 'coach') === c && a !== rider && !a.way && !holding(a, want) && !(bay && c && (inbound(a) || a.motion[2] > 0)) && spare(a)).sort((a, b) => hypot(b.motion[4] - px, b.motion[6] - pz) - hypot(a.motion[4] - px, a.motion[6] - pz))[0]; if (a) a.respawn = 1; }
  }
  const nextOf = q => q.r?.stops.find(s => s.d > q.d + 1);
  /** 길 e 다음부터 (x, z) 쪽으로 가장 가까이 가는 길. 정류장이 아직 안 온 길 너머에 있을 때.
   *  big: 큰 차라 골목(c 4)에서 끝나는 길은 고르지 않는다.
   *  막다른 골짜기에 들어서면 그 둘레를 멀다고 적어 두고(been) 다른 길로 돌아 나온다 */
  function toward(e, x, z, been, big) {
    web.cap = big ? 5000 : 3500; busPath(e, { u: -1 }, web, true);
    const more = n => { let m = 0; for (const [a, b, w] of been) if (hypot(n[0] - a, n[1] - b) < 300) m += w; return m; };
    const { seen, dist, prev, base, edges, nodes, stamp } = web, u0 = e.v - base; const at = nodes[e.v]; let best = -1, bs = 1.4 * hypot(at[0] - x, at[1] - z) + more(at) - 5;
    const pick = lim => { for (let i = 0; i < seen.length; i++) if (seen[i] === stamp && i !== u0) { if (big && edges[prev[i]].c >= 4) continue; const n = nodes[i + base], v = dist[i] + 1.4 * hypot(n[0] - x, n[1] - z) + more(n); if (v < bs && dist[i] >= lim) { bs = v; best = i; } } };
    pick(0);
    if (best < 0) { been.push([at[0], at[1], 2500]); bs = Infinity; pick(300); }
    const out = []; for (let i = best; i >= 0 && i !== u0;) { const q = edges[prev[i]]; out.push(q); i = q.u - base; }
    return out.reverse();
  }
  const routeAt = (p, a) => {
    const C = p.calls; let i = C.findIndex(c => c.a > a);
    if (i < 1) { const c = i ? C.at(-1) : C[0]; return c.d + a - c.a; }
    const A = C[i - 1], B = C[i];
    return A.d + (B.d - A.d) * (a - A.a) / max(1, B.a - A.a);
  };
  /** 버스 a를 내보낼 자리 { e, s } 또는 null. any: 막 도착해 눈앞에 놓아도 될 때 */
  function start(a, any, hidden) {
    const car = a.kind === 'coach' ? 1 : 0, left = room[car];
    for (let j = 0; j < cand.length; j++) {
      const c = cand[j], q = (bay && car ? c.soon : c.wait < Infinity) ? 0 : 1;
      if (+passes[c.k].coach !== car || c.e.dead || !(left[q] > 0) || !any && (c.far < RING[0] || !hidden(c.x, c.z))) continue;
      cand.splice(j, 1); left[q]--;
      runs.set(a, { key: c.key, n: (a.spawnN || 0) + 1, d: c.d, r: passes[c.k].r });
      a.krt = c.k; a.kri = c.i;
      return { e: c.e, s: min(c.e.L - 1, max(0, c.s)) };
    }
    return null;
  }
  let air = null;
  return {
    /** 공항 버스 덧자료 { amend(노선, 표정 속도), fare(기점, 행선지) } (airport-bus.js가 공항에 있는 동안 붙였다 뗀다). 바뀌면 노선을 다시 놓는다 */
    get air() { return air; }, set air(v) { if (air !== v) { air = v; cityReset(); ver++; } },
    tick, plan, planSteps, due, start, headway, marketDay,
    marketStops: stops => marketDay.detourStops(stops),
    marketTransfer: (from, to) => marketDay.walkingTransfer(from, to),
    marketWalking: () => marketDay.walkingProgress(),
    marketBeginWalking: id => marketDay.beginWalking(id),
    marketAdvanceWalking: meters => marketDay.advanceWalking(meters),
    marketBoardingDecision: options => marketDay.boardingDecision(options),
    marketRoutePlan: stops => marketDay.routePlan(stops),
    marketLastBus: options => marketDay.lastBusConnection(options),
    saveMarketDay: () => marketDay.save(), restoreMarketDay: data => marketDay.restore(data),
    clear() { cityReset(); clear(); },
    dispose() { disposeTiles(); timetable.clear(); CR?.release(); cityReset(); clear(); },
    load(x, z) { cityReset(); load(x, z); },
    /** 서울 둘레 노선을 한 프레임에 1.5 ms씩 놓는다. 다 놓은 프레임에만 노선 목록을 돌려준다 */
    city,
    /** 버스 시계를 min분 앞으로 */
    skip(m) { ahead += max(0, m); done.clear(); tickT = 0; },
    /** 노선을 다시 놓은 뒤 이 버스의 자리: 같은 노선에서 지나온 거리에 가장 가까운 지나감의 차례(a.kri도 맞춘다), 없으면 null */
    find(a, e) {
      const q = runs.get(a), id = q && a.spawnN === q.n ? q.key.slice(0, q.key.indexOf('|')) : ''; let best = null, bd = q?.r.coach ? 900 : 400, at = -1; const along = e === a.edge ? a.motion[0] : 0; // 고속도로의 길 하나는 2 km 가까이 되기도 한다
      if (id) passes.forEach((p, k) => { if (p.id === id) p.seq.forEach((o, i) => { const g = o === e ? abs(routeAt(p, p.arc[i] + along) - q.d) : bd; if (g < bd) { bd = g; best = k; at = i; } }); });
      if (best != null) a.kri = at;
      return best;
    },
    /** 탄 버스가 앞으로 설 정류장 [{ name, d }]. 길이 아직 안 온 먼 정류장은 노선 자료의 거리로. 시간표 버스가 아니면 null */
    ahead(a) {
      const q = runs.get(a); if (!q || a.spawnN !== q.n) return null;
      // 화면 여러 곳이 한 프레임에 스무 번쯤 묻는다: 버스가 그대로면 앞의 답을 다시 준다
      if (seen?.a === a && seen.n === q.n && seen.e === a.edge && seen.s === a.motion[0] && seen.d === q.d) return seen.out;
      const p = passes[a.krt], k = p ? p.seq.indexOf(a.edge, max(0, a.kri ?? 0)) : -1, route = p?.r || q.r, S = route?.stops || [], out = [];
      // Keep the raw call local. The display cache stores only names and
      // distances, never a reference to a route or a decoded tile.
      let previousCall;
      const add = (s, d) => {
        const distance = round(d);
        // A detour, a stale tile, or a day-boundary handoff must never make
        // the passenger display move backwards or expose NaN/Infinity.
        if (s.via || !Number.isFinite(distance) || distance <= 2) return;
        const previousDistance = out.at(-1)?.d;
        if (previousDistance !== undefined && distance < previousDistance) return;
        // A suppressed duplicate still advances the source index. A later
        // same-name stop can be far away, as on Chuncheon's 조양2리 loop.
        const previous = previousCall;
        previousCall = s;
        if (previous?.name === s.name && !distinctRegionalCalls(route, previous, s)) return;
        out.push({ name: s.name, d: distance });
      };
      let routeDistance, remaining, stopIndex;
      if (k >= 0) {
        const here = p.arc[k] + a.motion[0], last = p.calls.at(-1);
        // joinTiles orders the stop fragments by source index. Walk that
        // list once instead of searching it from the start at every call.
        let cursor = 0;
        for (const c of p.calls) {
          const distance = c.a - here;
          if (c.via || !(distance > 2)) continue;
          if (cursor && S[cursor - 1].i >= c.i) cursor = 0;
          while (cursor < S.length && S[cursor].i < c.i) cursor++;
          const stop = S[cursor];
          add(stop && stop.i === c.i ? stop : { name: c.e.sn }, distance);
        }
        routeDistance = last.d; remaining = last.a - here; stopIndex = last.i;
      } else {
        const start = q.to && q.way ? q.way.indexOf(a.edge) : -1;
        if (start >= 0) {
          // The last edge ends at the stop offset, not at the next junction.
          let w = q.to.at;
          for (let j = start; j < q.way.length - 1; j++) w += q.way[j].L;
          w -= a.motion[0];
          routeDistance = q.to.d; remaining = w; stopIndex = q.to.i;
          let target;
          for (const s of S) if (s.i === stopIndex) { target = s; break; }
          add(target || {}, w);
        } else {
          // Partial routes can have gaps. Keep the source index of the last stop passed.
          let i = -1;
          for (let j = S.length - 1; j >= 0; j--) {
            if (S[j].d <= q.d + 1) { i = S[j].i; break; }
          }
          routeDistance = q.d; remaining = 0; stopIndex = i;
        }
      }
      let previous = stopIndex;
      for (const s of S) if (s.i > stopIndex) {
        if (!q.r.coach && s.i > previous + 1) break;
        add(s, remaining + s.d - routeDistance);
        previous = s.i;
      }
      if (q.r?.calls) for (const t of line(a) || []) if (t.km * 1000 > (out.at(-1)?.d || 0) + 500 && !out.some(o => o.name === t.name)) out.push({ name: t.name, d: t.km * 1000 }); // 타일이 아직 안 온 먼 곳
      seen = { a, n: q.n, e: a.edge, s: a.motion[0], d: q.d, out };
      return out;
    },
    /** 회전 차로에 못 들어갔어도 노선대로 도나: 차로를 옮길 틈이 없는 짧은 길이거나, 이미 한 번 돌아온 버스(예전에는 같은 자리를 끝없이 돌았다) */
    keeps(a, e) { const q = runs.get(a); return !!q && a.spawnN === q.n && (e.L < 60 || !!q.way) && !!(q.way?.includes(e) || passes[a.krt]?.seq.includes(e)); },
    /** 노선을 벗어난 버스가 길 e 다음에 갈 길: 남은 정류장 가운데 가장 가까운 차례로 돌아간다. 노선 위에 있거나 길이 없으면 undefined */
    back(a, e) {
      const q = runs.get(a); if (!q || a.spawnN !== q.n || !web || e.dead) return;
      const p = passes[a.krt], k = p ? p.seq.indexOf(e, max(0, a.kri ?? 0)) : -1; if (k >= 0 ? a !== ride || p.end || k < p.calls.at(-1).k : p?.seq.includes(e)) return;
      const on = q.way ? q.way.indexOf(e) : -1; if (on >= 0 && on + 1 < q.way.length && !q.way[on + 1].dead) return q.way[on + 1];
      if (q.lost === e && q.ver === revision) return;
      q.lost = e; q.ver = revision; q.way = q.to = null;
      // 다음 길을 미리 고르는 때(e가 아직 앞길)에는 지금 길의 정류장에 이미 선 것으로 본다. 안 그러면 터미널 둘레를 돌며 같은 정류장에 거듭 온다
      const i = p && a.edge !== e ? p.seq.indexOf(a.edge, max(0, a.kri ?? 0)) : -1, gone = i < 0 ? q.d : max(q.d, routeAt(p, p.arc[i] + a.edge.L));
      const id = q.key.slice(0, q.key.indexOf('|')), L = [], car = a.kind === 'coach', to = (car && q.r.stops.find(s => s.d > gone && (!s.via || hypot(s.x - e.pts.at(-2), s.z - e.pts.at(-1)) > 3000))) || nextOf({ r: q.r, d: gone }); // 한 바퀴 도는 노선의 끝 정류장으로 질러가지 않게, 바로 앞의 몇 곳만 본다
      passes.forEach((p, k) => { if (p.id === id) for (const c of p.calls) if (c.d > gone - 2 && c.i <= (to?.i ?? Infinity) + 4 && !c.e.dead) L.push([c, k]); });
      web.cap = car ? 6000 : 3000;
      for (const [c, k] of L.sort((x, y) => x[0].d - y[0].d).slice(0, 4)) {
        if (c.e === e) continue;
        const w = busPath(e, c.e, web, true); if (!w) continue;
        q.way = [e, ...w, c.e]; q.to = c; q.d = c.d - 1; a.krt = k; a.kri = c.k;
        return q.way[1];
      }
      const w = a === ride && to ? toward(e, to.x, to.z, q.been ||= [], car) : [];
      if (w.length) { q.way = [e, ...w]; return w[0]; }
    },
    /** 더 갈 정류장이 없나: 0 있음, 1 종점, 2 노선은 이어지지만 게임 길이 여기서 끊긴다 */
    last(a) { const p = passes[a.krt], c = p?.calls.at(-1); return !c || c.e !== a.edge || (a.kri ?? 0) < c.k ? 0 : p.end; },
    /** 탄 버스가 4분 넘게 다음 정류장에 다가가지 못했나(그쪽으로 가는 길이 게임에 없다) */
    lost: a => a === ride && runs.get(a).idle > 240,
    /** 이 버스가 길 e의 정류장에 서나 */
    /** 고속버스 노선 BAY개 이상이 서는 정류장 길: Map(길 → { s, name }). 터미널 승차장으로 쓴다(terminals.js) */
    bays() {
      const n = new Map(); for (const p of passes) if (p.coach) for (const e of p.stop.keys()) n.has(e) ? n.get(e).add(p.id) : n.set(e, new Set([p.id]));
      return new Map([...n].filter(([, S]) => S.size >= BAY).map(([e]) => [e, { s: e.stopS, name: e.sn || '' }]));
    },
    /** 버스 a가 길 e에서 태우나, 내려 주나: 첫 정류장에서는 내릴 사람이 없고 마지막 정류장에서는 타지 않는다 */
    at(a, e) {
      const p = passes[a.krt], c = visit(p, e, a.kri ?? 0);
      if (p && c?.k !== a.kri && onVisit(p, a, e) && (c || p.stop.has(e))) {
        // Null permits unscheduled boarding in bus-boarding.js.
        return { takes: false, drops: false };
      }
      return c ? { takes: takes(p, c), drops: c.i > 0 } : null;
    },
    // Only at card tap. Use the current visit on a loop, not the first
    // stop with this name or the nearest shelter on the opposite side.
    fareAreaAt,
    boardingStop(a) {
      const p = passes[a.krt];
      if (!p || p.coach || p.seq[a.kri] !== a.edge) return;
      const c = visit(p, a.edge, a.kri);
      if (!takes(p, c) || c.k !== a.kri) return;
      const fareArea = fareAreaAt(c);
      if (fareArea) return { x: c.x, z: c.z, fareArea };
    },
    calls(a, e) {
      const p = passes[a.krt];
      if (!p) return true;
      const first = p.stop.get(e);
      if (!first) return false;
      if (first.k === a.kri || !onVisit(p, a, e)) return true;
      return first.k < a.kri && visit(p, e, a.kri)?.k === a.kri;
    },
    /** 정류장 길 e에서 고속버스로 갈 수 있는 곳 [{ name, km, kind, est, stops, across }] 가까운 차례 */
    places(e) {
      const by = new Map(), marks = [], ix = lists.get('coach')?.ix; if (!ix || !e) return [];
      // 큰 터미널은 길 양쪽에 정류장이 있고 떠나는 차가 한쪽에 몰린다. 건너편에서만 타는 곳도 across로 함께 알려 준다
      const [ex, ez] = point(e, e.stopS), side = new Map([[e, 0]]);
      for (const p of passes) if (p.coach) for (const o of p.stop.keys()) if (!side.has(o)) { const [x, z] = point(o, o.stopS); side.set(o, hypot(x - ex, z - ez) < 130 ? 1 : -1); }
      for (const across of [0, 1]) for (const [o, w] of side) if (w === across) for (const p of passes) {
        const c = p.coach && p.r.calls && p.stop.get(o); if (!takes(p, c)) continue;
        const calls = p.r.calls, boarding = p.r.stops.find(s => s.i === c.i)?.name;
        const at = calls.findIndex(id => ix.s[id][0] === boarding);
        if (at < 0) continue;
        const here = ix.s[calls[at]];
        // Both tariff endpoints use the same scale. Subtracting the live
        // road odometer from projected calls can make a later stop 0 km.
        let scale;
        for (let i = at + 1; i < calls.length; i++) {
          const id = calls[i], s = ix.s[id], name = s[0], n = i - at;
          let was = by.get(name), key = name;
          if (was && !atCoachPoint(was, s[1], s[2])) { key = id; was = by.get(id); }
          if (was && (was.across !== across || n >= was.n)) continue;
          const whole = i === calls.length - 1 && at === 0;
          if (!whole && scale === undefined) scale = coachCallScale(p.r, ix, marks);
          const km = whole ? p.r.km : scale * (marks[i] - marks[at]) / 1000;
          const stops = new Array(n - 1);
          for (let j = 0; j < stops.length; j++) stops[j] = ix.s[calls[at + 1 + j]][0];
          by.set(key, { name, from: here[0], origin: p.r.from, across, km: round(km), kind: p.r.kind, est: p.r.est, n, x: s[1], z: s[2], stops });
        }
      }
      return [...by.values()].sort((a, b) => a.km - b.km);
    },
    /** 고른 행선지 이름. 그리로 가는 고속버스가 기다리는 정류장에 1분마다 온다 */
    get wish() { return wish; }, set wish(v) { select(v); },
    get target() { return target; }, select,
    goesTo: p => goesTo(p.id),
    line,
    /** 버스가 맡은 노선 */
    of(a) { const q = runs.get(a); return q && a.spawnN === q.n ? q.r : null; },
    /** 이 둘레에 고속버스 노선이 놓였나 */
    get coach() { return passes.some(p => p.coach) || ride?.kind === 'coach'; },
    get on() { return passes.length > 0 || !!ride; }, get ver() { return version(); }, get passes() { return passes; }, get minute() { return now(); }, get waiting() { return cand; },
    run: a => { const q = runs.get(a); return q && a.active && a.spawnN === q.n ? q : null; },
  };
}