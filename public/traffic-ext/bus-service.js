// 실제 노선으로 다니는 시내버스 (번들 밖, src/traffic/index.js가 부른다). 자료는 bus-net.js의 타일(public/bus/<지역>/).
// 1) 플레이어 둘레의 노선을 실제 정류장 차례대로 게임 길 위에 잇는다(plan). 노선이 둘레를 한 번 지나가는 몫이 '지나감'(pass) 하나다.
// 2) 첫차, 막차, 하루 횟수로 정한 출발마다 버스가 지금 노선 어디쯤인지 셈해(표정 속도는 추정), 둘레에 들어온 버스만 실제 차로 내보낸다(start).
//    그래서 정류장에서 기다리는 시간이 배차간격과 같다. 실제 시간표는 설정에서 켜고, 기본은 노선마다 1분에 한 대인 촘촘한 배차다(leaves). 다음 버스까지 건너뛰기(skip)는 버스 시계만 앞으로 돌리는 편의 기능이다.
// Real city buses: routes are laid over the road graph in their real stop order, and every departure of the day has a place on its route at
// this minute, so buses appear where and when the timetable says. Waiting at a stop takes the real interval; skip() moves the bus clock on.
import { TILE, dayOf, departures, joinTiles } from './bus-net.js';
import { regionsNear } from './bases.js';
import { busPath, snapStop } from './regional.js';

const { abs, ceil, floor, hypot, max, min, round } = Math;
const NEAR = 2600, FAR = 9000;   // 이 안에 걸치는 타일을 받는다(m). FAR: 버스에 타 있을 때
const RING = [70, 660];          // 버스를 내보내는 거리(m). 700 m를 넘으면 교통이 거둬 간다
const LEAD = 750;                // 첫 정류장 앞, 마지막 정류장 뒤로 잇는 길(m)
const SIDE = 7;                  // 골목은 이만큼(m) 더 먼 것으로 본다. 시내버스는 대개 옆의 큰길에 선다(추정)
const YARD = 110;                // 터미널과 종점은 길에서 떨어져 있어 이 안의 큰길에 세운다(m, 단순화: 실제로는 마당 안에 선다)
const DAY = 1440;
const LINE = 2;                  // 촘촘한 배차에서 한 정류장이 1분에 받는 버스 수. 이보다 많은 노선이 서는 정류장에서는 노선마다 돌아가며 온다
const ROOM = [4, 4, 12];         // 촘촘한 배차에서 한꺼번에 내보내는 버스 수: 기다리는 정류장으로 오는 버스, 그 밖의 버스, 정류장에 서 있지 않을 때 모두
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 2 ** 32; };
const cellKey = (i, j) => i * 100003 + j; // src/traffic/index.js edgeBuckets의 열쇠와 같다
/** 정차와 신호까지 넣은 표정 속도(m/s, 추정: 서울 시내버스 약 20 km/h, 농어촌은 신호가 적어 빠르다) */
export const SPEED = { city: 5.5, express: 7, metro: 8.5, village: 5, rural: 8, night: 6.5, airport: 11, loop: 5.5 };
// 자정 앞뒤: 전날 막차가 아직 길에 있을 수 있고, 막차 뒤에는 다음 날 첫차를 기다린다. 사흘치 출발 시각(분)을 빠른 차례로
const plans = new WeakMap();
function trips(r, wd) {
  let q = plans.get(r);
  if (q?.wd !== wd) plans.set(r, q = { wd, A: [-1, 0, 1].flatMap(d => departures(dayOf(r, (wd + d + 7) % 7)).map(m => m + d * DAY)).sort((a, b) => a - b) });
  return q.A;
}
/** 차례로 놓인 A에서 v 이상인 첫 자리 */
const from = (A, v) => { let a = 0, b = A.length; while (a < b) { const m = a + b >> 1; A[m] < v ? a = m + 1 : b = m; } return a; };

/** 노선 하나를 길 위에 놓는다: 둘레 안에서 잇달아 서는 정류장마다 한 '지나감' */
export function layRoute(r, snap, leg) {
  const out = []; let p = null;
  const shut = () => { if (p) out.push(p); p = null; };
  // 길 한가운데서 돌아서야 닿는 정류장: 길 건너편 정류장이 차례에 섞였거나 방향이 잘못 붙은 것이다. 다음 정류장에 바로 갈 수 있으면 건너뛴다
  const turns = (a, way, b) => [...way, b].some((q, i, W) => { const o = i ? W[i - 1] : a; return q.v === o.u && q.u === o.v; });
  const stray = (last, n) => {
    for (let j = n + 1; j <= n + 2 && j < r.stops.length; j++) {
      const t = r.stops[j], e = snap(t)?.[0]; if (!e || e === last.e) continue;
      const w = leg(last.e, e, max(700, (t.d - last.d) * 2.2));
      if (w && !turns(last.e, w, e)) return true;
    }
    return false;
  };
  for (const [n, s] of r.stops.entries()) {
    const at = snap(s); if (!at) continue;
    const e = at[0], last = p?.calls.at(-1);
    if (last && (s.i - last.i > 4 || s.d - last.d > 3500)) shut();
    if (!p) { p = { seq: [e], arc: [0], calls: [{ i: s.i, d: s.d, e, a: at[1], at: at[1], k: 0 }] }; continue; }
    if (last.e === e) continue;
    const way = leg(last.e, e, max(700, (s.d - last.d) * 2.2));
    if (way && turns(last.e, way, e) && stray(last, n)) continue;
    if (!way) { shut(); p = { seq: [e], arc: [0], calls: [{ i: s.i, d: s.d, e, a: at[1], at: at[1], k: 0 }] }; continue; }
    for (const q of [...way, e]) { p.arc.push(p.arc.at(-1) + p.seq.at(-1).L); p.seq.push(q); }
    p.calls.push({ i: s.i, d: s.d, e, a: p.arc.at(-1) + at[1], at: at[1], k: p.seq.length - 1 });
  }
  shut();
  return out;
}
/** 노선 거리 d(m)에 있는 버스의 길 위 자리(지나감의 처음부터 m). 둘레 밖이면 NaN */
export function arcAt(p, d) {
  const C = p.calls;
  if (d < C[0].d) { const a = C[0].a - (C[0].d - d); return a >= 0 ? a : NaN; }
  for (let i = 1; i < C.length; i++) if (d < C[i].d) { const f = (d - C[i - 1].d) / max(1, C[i].d - C[i - 1].d); return C[i - 1].a + (C[i].a - C[i - 1].a) * f; }
  const a = C.at(-1).a + d - C.at(-1).d;
  return a < p.arc.at(-1) + p.seq.at(-1).L ? a : NaN;
}

export function createBusService({ origin, get }) {
  const tiles = new Map(), lists = new Map(), runs = new WeakMap(), done = new Map();
  let ver = 0, passes = [], T = NaN, day = 0, hour0 = NaN, wd = 1, ahead = 0, cand = [], tickT = 0, px = 0, pz = 0, web = null, ride = null;

  // ---- 자료 ----
  // 타일이 여럿이면 다 온 뒤에 한 번만 다시 놓는다(ver)
  let asked = 0, fresh = false;
  const ask = (map, key, url, ok) => {
    if (map.has(key)) return map.get(key);
    map.set(key, null); asked++;
    Promise.resolve().then(() => get(url)).then(j => { map.set(key, ok(j)); fresh ||= map === tiles; }, () => { setTimeout(() => map.delete(key), 15000); }).then(() => { if (!--asked && fresh) { fresh = false; ver++; } });
    return null;
  };
  const inSeoul = (x, z) => abs(x) < 26000 && abs(z) < 26000;
  function load(x, z) {
    const LOAD = ride ? FAR : NEAR; // 타고 있으면 먼 정류장까지 알아야 그쪽으로 간다
    const ids = regionsNear(x, z, origin).map(r => r.id); if (inSeoul(x, z)) ids.push('seoul');
    for (const id of ids) {
      const L = ask(lists, id, `bus/${id}/index.json`, j => new Set(j || []));
      for (let gx = floor((x - LOAD) / TILE); L && gx <= floor((x + LOAD) / TILE); gx++) for (let gz = floor((z - LOAD) / TILE); gz <= floor((z + LOAD) / TILE); gz++) {
        const k = gx + '_' + gz; if (L.has(k)) ask(tiles, id + '/' + k, `bus/${id}/t_${k}.json`, j => j);
      }
    }
    for (const k of tiles.keys()) { const [gx, gz] = k.slice(k.indexOf('/') + 1).split('_').map(Number); if (tiles.get(k) && hypot((gx + .5) * TILE - x, (gz + .5) * TILE - z) > TILE * 2.5) { tiles.delete(k); ver++; } }
  }

  // ---- 길 위에 놓기 ----
  function clear() { for (const p of passes) for (const e of p.seq) if (e.nbs) { e.nbs = null; e.rt = -1; } passes = []; cand = []; }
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
    if (ver !== cityVer || !(hypot(x - cityX, z - cityZ) < 500)) { cityVer = ver; cityX = x; cityZ = z; cityJob = planSteps(graph, 0, end, x, z, 1500); }
    if (!cityJob) return null;
    let q; const t0 = performance.now(); do q = cityJob.next(); while (!q.done && performance.now() - t0 < 1.5);
    if (!q.done) return null;
    cityJob = null; return q.value?.routes || [];
  }
  /** 같은 일을 조금씩: 다 되기 전까지는 앞의 노선이 그대로 다닌다. 서울 도심은 한 번에 하면 40 ms가 넘는다 */
  function* planSteps(graph, lo, hi, x, z, reach, wipe) {
    const { edges, nodes, edgeBuckets } = graph, R = joinTiles([...tiles.values()].filter(Boolean)), near = [];
    for (const r of R.values()) if (r.stops.some(s => abs(s.x - x) < reach && abs(s.z - z) < reach)) near.push(r);
    const mine = ride && runs.get(ride); if (mine) mine.r = R.get(mine.key.slice(0, mine.key.indexOf('|'))) || mine.r;
    if (!near.length && !mine) { clear(); return null; }
    if (wipe) { clear(); wipe(); }
    yield;
    let base = nodes.length, top = 0;
    for (let i = lo; i < hi; i++) { base = min(base, edges[i].u, edges[i].v); top = max(top, edges[i].u, edges[i].v); }
    const size = max(1, top - base + 1), count = 4 * (hi - lo) + 8;
    const heap = { seen: new Uint32Array(size), dist: new Float64Array(size), prev: new Int32Array(size), costs: new Float64Array(count), ids: new Int32Array(count), base, edges, nodes, e0: lo, stamp: 0, cap: 0 };
    web = heap;
    const legs = new Map(), leg = (a, b, cap) => {
      const k = a.id + ',' + b.id; let w = legs.get(k);
      if (w === undefined || w === null && legs.get(k + 'c') < cap) { heap.cap = cap; w = busPath(a, b, heap); legs.set(k, w); legs.set(k + 'c', cap); }
      return w;
    };
    // 많은 노선이 서는 정류장부터 길에 붙인다. 한 길에는 정류장이 하나라 가까운 둘은 하나로 합친다
    const use = new Map(), key = s => round(s.x) + ',' + round(s.z), at = new Map();
    for (const r of near) r.stops.forEach((s, i, S) => { if (abs(s.x - x) < reach && abs(s.z - z) < reach) { const k = key(s), u = use.get(k); u ? u.n++ : use.set(k, { s, n: 1, by: [S[i - 1] || s, S[i + 1] || s] }); } });
    const through = yield* throughRoads(graph, lo, hi), extra = e => through.size && !through.has(e.u) | !through.has(e.v) ? Infinity : e.c >= 4 ? SIDE : 0;
    const ends = new Set(near.flatMap(r => [r.stops[0], r.stops.at(-1)])); let work = 0;
    // 가운데 차로 정류장과 넓은 길의 정류장은 길 어느 쪽인지로는 못 붙인다. 앞뒤 정류장이 놓인 쪽을 가는 방향으로 본다(추정)
    const median = (s, [p, q]) => {
      const X = q.x - p.x, Z = q.z - p.z, l = hypot(X, Z); if (l < 50) return null;
      const m = snapStop({ x: s.x, z: s.z, tx: X / l, tz: Z / l, free: true }, edges, edgeBuckets, lo, hi, extra, 26);
      return m && (!(m[0].stopS > 0) || abs(m[0].stopS - m[1]) < 150) ? m : null;
    };
    for (const [k, { s, by }] of [...use].sort((a, b) => b[1].n - a[1].n)) {
      if (!(++work % 12)) yield;
      const m = snapStop(s, edges, edgeBuckets, lo, hi, extra) || (/터미널|정류소|차고지|환승|역|종점/.test(s.name) || ends.has(s)) && snapStop({ ...s, tx: 0, tz: 0 }, edges, edgeBuckets, lo, hi, extra, YARD) || median(s, by); if (!m) continue;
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
      Object.assign(p, { r, id: r.id, no: r.no, name: back ? `${r.to} ~ ${r.from}` : `${r.from} ~ ${r.to}`, est: 0, real: 1, n: p.calls.length, loop: -1, v: SPEED[r.kind] || 5.5, stop: new Map(p.calls.map(c => [c.e, c])) });
      // 다음 정류장 둘레의 길이 아직 안 왔으면 끝이 아니다. 길이 오면 이어서 놓는다
      const nx = near1(p.calls.at(-1).i + 1) || r.stops.find(s => s.i > p.calls.at(-1).i);
      p.end = !nx ? 1 : abs(nx.x - x) < reach && abs(nx.z - z) < reach && hasRoad(nx) ? 2 : 0;
      // 번호가 없는 농어촌 노선(위안리 방면)은 번호 자리를 비우고 가는 곳을 이름으로 보인다
      const numbered = /\d/.test(p.no); p.showNo = numbered ? p.no : ''; p.showName = numbered ? p.name : p.no;
      Object.defineProperty(p, 'headwayMin', { get: () => headway(p.r) });
      routes.push(p);
    }
    clear();
    routes.forEach((p, k) => p.seq.forEach((e, i) => { if (!e.b) e.b = true; if (!e.nbs) { e.nbs = {}; e.rt = k; } e.nbs[k] ??= p.seq[i + 1] || null; }));
    passes = routes; tickT = 0;
    return { routes, stops: at.size, edges: new Set(routes.flatMap(p => p.seq)).size };
  }

  // ---- 시간표 ----
  const now = () => T + ahead;
  // 촘촘한 배차(기본): 게임에서 오래 기다리지 않도록 모든 노선이 밤낮없이 1분에 한 대씩 다닌다. 실제 배차가 아니다.
  // 실제 시간표는 설정의 '실제 버스 시간표'(st.busReal)를 켜면 쓴다. 노선이 LINE개보다 많은 정류장에서는 합쳐서 1분에 LINE대가 되게 노선마다 간격을 늘린다.
  // 기다리는 정류장(want)에는 고른 간격으로 온다
  // 작은 읍내 터미널에 열두 대가 몰리면 서로 막혀 아무도 못 온다: 정류장으로 오는 버스와 그 밖의 버스를 room대까지만 내보낸다
  let room = [99, 99], real = false, beat = new Map(), beatOf = null, beatAt = null;
  function pace(want) {
    if (beatOf === passes && (!want || want === beatAt)) return;
    beatOf = passes; beatAt = want; beat = new Map();
    const at = new Map(), here = new Map(); // 정류장 길마다 태우는 노선들
    for (const p of passes) for (const c of p.calls) {
      if (p.end && c === p.calls.at(-1)) continue;
      if (!at.has(c.e)) at.set(c.e, new Set()); at.get(c.e).add(p.id);
      if (c.e === want && !here.has(p.id)) here.set(p.id, c.d / p.v / 60);
    }
    const set = (id, H, o) => beat.set(id, { H, o, tag: `${id}|${H.toFixed(2)},${o.toFixed(2)},` });
    [...here.keys()].sort().forEach((id, i) => { const H = max(1, here.size / LINE); set(id, H, H * i / here.size - here.get(id)); });
    const most = new Map();
    for (const S of at.values()) for (const id of S) most.set(id, max(most.get(id) || 1, S.size));
    for (const [id, n] of most) if (!beat.has(id)) { const H = max(1, n / LINE); set(id, H, H * hash(id)); }
  }
  /** 시각 v부터의 출발을 차례로 꺼내는 함수: () => [출발 분, 이름] 또는 null */
  function leaves(p, v) {
    if (real) { const A = trips(p.r, wd); let i = from(A, v); return () => (i < A.length ? [A[i], name(p, A, i++)] : null); }
    const q = beat.get(p.id), z = day * DAY; if (!q) return () => null;
    let m = ceil((v + z - q.o) / q.H);
    return () => [m * q.H + q.o - z, q.tag + m++];
  }
  function headway(r) {
    if (!real) return round(beat.get(r.id)?.H || 1);
    const t = now(), D = departures(dayOf(r, wd)); if (D.length < 2) return D.length ? DAY : 0;
    let i = D.findIndex(d => d >= t); if (i < 1) i = i < 0 ? D.length - 1 : 1;
    return max(1, round(D[i] - D[i - 1]));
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
    const out = [], t = now(), live = new Set();
    for (const a of fleet) {
      const q = runs.get(a); if (!q || !a.active || a.spawnN !== q.n) continue;
      live.add(q.key);
      const p = passes[a.krt], c = p?.stop.get(e); if (!c || p.end && c === p.calls.at(-1) || a.servedStop && a.edge === e) continue;
      const at = p.seq.indexOf(a.edge, max(0, a.kri ?? 0)), s = at < 0 ? NaN : c.a - p.arc[at] - a.motion[0];
      if (s > -1) out.push({ pass: p, k: a.krt, min: s / 5.5 / 60, bus: a });
    }
    passes.forEach((p, k) => {
      const c = p.stop.get(e); if (!c || p.end && c === p.calls.at(-1)) return; // 여기가 끝인 버스에는 타지 않는다
      const ride = c.d / p.v / 60, next = leaves(p, t - ride);
      for (let q, m = 0; m < n && (q = next());) { const min = q[0] + ride - t; if (min > 12 * 60) break; if (min > 0 && !live.has(q[1])) { m++; out.push({ pass: p, k, min, bus: null }); } }
    });
    return out.sort((a, b) => a.min - b.min).slice(0, n);
  }

  // ---- 버스 내보내기 ----
  function place(p, a) { let i = 0; while (i + 1 < p.arc.length && p.arc[i + 1] <= a) i++; return [p.seq[i], a - p.arc[i], i]; }
  function point(e, s) { const C = e.cumLen, P = e.pts; let i = 0; while (i < C.length - 2 && C[i + 1] < s) i++; const f = (s - C[i]) / max(.01, C[i + 1] - C[i]); return [P[2 * i] + (P[2 * i + 2] - P[2 * i]) * f, P[2 * i + 1] + (P[2 * i + 3] - P[2 * i + 1]) * f]; }
  function list(fleet, want) {
    const live = new Set(); cand = [];
    for (const a of fleet) { const q = runs.get(a); if (q && a.active && a.spawnN === q.n) live.add(q.key); }
    passes.forEach((p, k) => eachTrip(p, (key, d) => {
      if (live.has(key) || d < (done.get(key) ?? -Infinity)) return;
      const a = arcAt(p, d); if (!(a >= 0)) return;
      const [e, s, i] = place(p, a); if (e.dead) return;
      const [x, z] = point(e, s), far = hypot(x - px, z - pz); if (far > RING[1]) return;
      const c = want && p.stop.get(want), wait = c && c.a > a ? (c.a - a) / 5.5 : Infinity;
      cand.push({ key, k, e, s, i, x, z, far, wait, d });
    }, p.calls[0].d - p.calls[0].a, p.calls.at(-1).d + LEAD));
    return cand.sort((a, b) => a.wait - b.wait || a.far - b.far);
  }
  const holding = (a, e) => { const q = runs.get(a), p = q && passes[a.krt]; return !!(p && e && p.stop.has(e) && p.seq.indexOf(e) >= (a.kri ?? 0)); };

  /** 0.5초마다: 버스 시계, 노선 밖으로 나간 버스 거두기, 정류장에서 기다리는 사람 앞으로 올 버스의 자리 비우기 */
  function tick(o) {
    const { hour, dt, fleet, rider, want, spare } = o;
    px = o.x; pz = o.z;
    const h = hour * 60, jump = Number.isNaN(T) || abs(((h - hour0 + DAY * 1.5) % DAY) - DAY / 2) > 5 || h !== hour0 && abs(((h - T + DAY * 1.5) % DAY) - DAY / 2) > 45; // 시각을 멈춰 둔 하늘에서는 버스 시계만 간다
    if (jump) { T = h; ahead = 0; done.clear(); } else { T += dt / 60; if (T >= DAY) { T -= DAY; day++; wd = (wd + 1) % 7; } }
    hour0 = h; if (o.wd != null) wd = o.wd;
    if (real !== !!o.real) { real = !real; done.clear(); tickT = 0; }
    if ((tickT -= dt) > 0) return; tickT = .5;
    ride = rider && runs.get(rider)?.n === rider.spawnN ? rider : null;
    load(px, pz);
    if (ride) { // 길에 놓이지 않은 구간: 다음 정류장에 다가간 만큼 나아간 것으로 본다. 끝내 놓이지 않은 정류장은 지나친다
      const q = runs.get(ride), p = passes[ride.krt], k = p ? p.seq.indexOf(ride.edge, max(0, ride.kri ?? 0)) : -1, s = k < 0 || k > p.calls.at(-1).k ? nextOf(q) : null;
      if (s) { const m = hypot(s.x - px, s.z - pz); q.d = m < 120 && !passes.some(p => p.r === q.r && p.calls.some(c => c.i === s.i)) ? s.d + 1 : max(q.d, s.d - m * 1.25); q.idle = q.d > (q.top ?? -1) + 5 ? 0 : (q.idle || 0) + .5; q.top = max(q.top ?? -1, q.d); }
      else q.idle = 0;
    }
    if (!passes.length) return;
    if (!real) pace(want);
    if (done.size > 600) for (const k of [...done.keys()].slice(0, 300)) done.delete(k);
    for (const a of fleet) {
      const q = runs.get(a); if (!a.active || !a.edge) continue;
      const p = passes[a.krt], mine = q && a.spawnN === q.n;
      if (mine && p) { const i = p.seq.indexOf(a.edge, max(0, a.kri ?? 0)); if (i >= 0) { if (a !== ride || i <= p.calls.at(-1).k) q.d = routeAt(p, p.arc[i] + a.motion[0]); done.set(q.key, q.d + 60); continue; } }
      if (mine && (a.edge.dead || q.way?.includes(a.edge)) || a === rider || a.way) continue;
      a.respawn ||= 1; // 노선을 다 지나갔거나 시간표에 없는 버스: 안 보일 때 거둔다
    }
    room = [99, 99];
    if (!real) { // [이 정류장으로 오는 버스, 그 밖의 버스]를 더 내보낼 수 있는 수
      room = want ? [...ROOM] : [ROOM[2], ROOM[2]];
      for (const a of fleet) if (a.active && a !== rider) room[want && holding(a, want) && !(a.edge === want && a.servedStop) ? 0 : 1]--;
    }
    list(fleet, want);
    // 기다리는 정류장에 곧 올 버스인데 남은 차가 없으면, 그 정류장에 서지 않는 안 보이는 버스를 거둔다
    if (cand[0]?.wait < 90 && !fleet.some(a => !a.active)) { const a = fleet.filter(a => a !== rider && !a.way && !holding(a, want) && spare(a)).sort((a, b) => hypot(b.motion[4] - px, b.motion[6] - pz) - hypot(a.motion[4] - px, a.motion[6] - pz))[0]; if (a) a.respawn = 1; }
  }
  const nextOf = q => q.r?.stops.find(s => s.d > q.d + 1);
  /** 길 e 다음부터 (x, z) 쪽으로 가장 가까이 가는 길. 정류장이 아직 안 온 길 너머에 있을 때.
   *  막다른 골짜기에 들어서면 그 둘레를 멀다고 적어 두고(been) 다른 길로 돌아 나온다 */
  function toward(e, x, z, been) {
    web.cap = 3500; busPath(e, { u: -1 }, web, true);
    const more = n => { let m = 0; for (const [a, b, w] of been) if (hypot(n[0] - a, n[1] - b) < 300) m += w; return m; };
    const { seen, dist, prev, base, edges, nodes, stamp } = web, u0 = e.v - base; const at = nodes[e.v]; let best = -1, bs = 1.4 * hypot(at[0] - x, at[1] - z) + more(at) - 5;
    const pick = lim => { for (let i = 0; i < seen.length; i++) if (seen[i] === stamp && i !== u0) { const n = nodes[i + base], v = dist[i] + 1.4 * hypot(n[0] - x, n[1] - z) + more(n); if (v < bs && dist[i] >= lim) { bs = v; best = i; } } };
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
    for (let j = 0; j < cand.length; j++) {
      const c = cand[j];
      if (c.e.dead || !(room[c.wait < Infinity ? 0 : 1] > 0) || !any && (c.far < RING[0] || !hidden(c.x, c.z))) continue;
      cand.splice(j, 1); room[c.wait < Infinity ? 0 : 1]--;
      runs.set(a, { key: c.key, n: (a.spawnN || 0) + 1, d: c.d, r: passes[c.k].r });
      a.krt = c.k; a.kri = c.i;
      return { e: c.e, s: min(c.e.L - 1, max(0, c.s)) };
    }
    return null;
  }
  let seen = {};
  return {
    tick, plan, planSteps, due, start, headway,
    clear() { cityReset(); clear(); },
    load(x, z) { cityReset(); load(x, z); },
    /** 서울 둘레 노선을 한 프레임에 1.5 ms씩 놓는다. 다 놓은 프레임에만 노선 목록을 돌려준다 */
    city,
    /** 버스 시계를 min분 앞으로 */
    skip(m) { ahead += max(0, m); done.clear(); tickT = 0; },
    /** 서울 버스 색: 파랑 간선과 심야, 초록 지선과 마을, 빨강 광역 */
    paint(a, col) { const r = passes[a.krt]?.r; if (!r) return; a.im.setColorAt(a.slot, col.setHex(r.kind === 'metro' || /^(9\d{3}|M\d)/.test(r.no) ? 0xd42930 : r.kind === 'village' || r.kind === 'loop' || /^[1-8]\d{3}/.test(r.no) ? 0x37932b : 0x165cc7)); a.im.instanceColor.needsUpdate = true; },
    /** 노선을 다시 놓은 뒤 이 버스의 자리: 같은 노선에서 지나온 거리에 가장 가까운 지나감의 차례(a.kri도 맞춘다), 없으면 null */
    find(a, e) {
      const q = runs.get(a), id = q && a.spawnN === q.n ? q.key.slice(0, q.key.indexOf('|')) : ''; let best = null, bd = 400, at = -1;
      if (id) passes.forEach((p, k) => { if (p.id === id) p.seq.forEach((o, i) => { const g = o === e ? abs(routeAt(p, p.arc[i]) - q.d) : bd; if (g < bd) { bd = g; best = k; at = i; } }); });
      if (best != null) a.kri = at;
      return best;
    },
    /** 탄 버스가 앞으로 설 정류장 [{ name, d }]. 길이 아직 안 온 먼 정류장은 노선 자료의 거리로. 시간표 버스가 아니면 null */
    ahead(a) {
      const q = runs.get(a); if (!q || a.spawnN !== q.n) return null;
      // 화면 여러 곳이 한 프레임에 스무 번쯤 묻는다: 버스가 그대로면 앞의 답을 다시 준다
      if (seen.a === a && seen.e === a.edge && seen.s === a.motion[0] && seen.p === passes && seen.d === q.d) return seen.out;
      const p = passes[a.krt], k = p ? p.seq.indexOf(a.edge, max(0, a.kri ?? 0)) : -1, S = (p?.r || q.r)?.stops || [], out = [];
      const add = (s, d) => { if (d > 2 && out.at(-1)?.name !== s.name) out.push({ name: s.name, d: round(d) }); };
      let from = null; // [노선 거리, 거기까지 남은 길]
      if (k >= 0) { const here = p.arc[k] + a.motion[0], c = p.calls.at(-1); for (const c of p.calls) add(S.find(s => s.i === c.i) || { name: c.e.sn }, c.a - here); from = [c.d, c.a - here, c.i]; }
      else if (q.to && q.way?.includes(a.edge)) { const w = q.way.slice(q.way.indexOf(a.edge), -1).reduce((m, e) => m + e.L, q.to.at) - a.motion[0]; add(S.find(s => s.i === q.to.i) || {}, w); from = [q.to.d, w, q.to.i]; }
      else from = [q.d, 0, S.findLast(s => s.d <= q.d + 1)?.i ?? -1];
      for (const s of S) if (s.i > from[2]) add(s, from[1] + s.d - from[0]);
      seen = { a, e: a.edge, s: a.motion[0], p: passes, d: q.d, out };
      return out;
    },
    /** 회전 차로에 못 들어갔어도 노선대로 도나: 차로를 옮길 틈이 없는 짧은 길이거나, 이미 한 번 돌아온 버스(예전에는 같은 자리를 끝없이 돌았다) */
    keeps(a, e) { const q = runs.get(a); return !!q && a.spawnN === q.n && (e.L < 60 || !!q.way) && !!(q.way?.includes(e) || passes[a.krt]?.seq.includes(e)); },
    /** 노선을 벗어난 버스가 길 e 다음에 갈 길: 남은 정류장 가운데 가장 가까운 차례로 돌아간다. 노선 위에 있거나 길이 없으면 undefined */
    back(a, e) {
      const q = runs.get(a); if (!q || a.spawnN !== q.n || !web || e.dead) return;
      const p = passes[a.krt], k = p ? p.seq.indexOf(e, max(0, a.kri ?? 0)) : -1; if (k >= 0 ? a !== ride || p.end || k < p.calls.at(-1).k : p?.seq.includes(e)) return;
      const on = q.way ? q.way.indexOf(e) : -1; if (on >= 0 && on + 1 < q.way.length && !q.way[on + 1].dead) return q.way[on + 1];
      if (q.lost === e && q.ver === passes) return;
      q.lost = e; q.ver = passes; q.way = q.to = null;
      // 다음 길을 미리 고르는 때(e가 아직 앞길)에는 지금 길의 정류장에 이미 선 것으로 본다. 안 그러면 터미널 둘레를 돌며 같은 정류장에 거듭 온다
      const i = p && a.edge !== e ? p.seq.indexOf(a.edge, max(0, a.kri ?? 0)) : -1, gone = i < 0 ? q.d : max(q.d, routeAt(p, p.arc[i] + a.edge.L));
      const id = q.key.slice(0, q.key.indexOf('|')), L = [], to = nextOf({ r: q.r, d: gone }); // 한 바퀴 도는 노선의 끝 정류장으로 질러가지 않게, 바로 앞의 몇 곳만 본다
      passes.forEach((p, k) => { if (p.id === id) for (const c of p.calls) if (c.d > gone - 2 && c.i <= (to?.i ?? Infinity) + 4 && !c.e.dead) L.push([c, k]); });
      web.cap = 3000;
      for (const [c, k] of L.sort((x, y) => x[0].d - y[0].d).slice(0, 4)) {
        if (c.e === e) continue;
        const w = busPath(e, c.e, web, true); if (!w) continue;
        q.way = [e, ...w, c.e]; q.to = c; q.d = c.d - 1; a.krt = k; a.kri = c.k;
        return q.way[1];
      }
      const w = a === ride && to ? toward(e, to.x, to.z, q.been ||= []) : [];
      if (w.length) { q.way = [e, ...w]; return w[0]; }
    },
    /** 더 갈 정류장이 없나: 0 있음, 1 종점, 2 노선은 이어지지만 게임 길이 여기서 끊긴다 */
    last(a) { const p = passes[a.krt], c = p?.calls.at(-1); return !c || c.e !== a.edge || (a.kri ?? 0) < c.k ? 0 : p.end; },
    /** 탄 버스가 4분 넘게 다음 정류장에 다가가지 못했나(그쪽으로 가는 길이 게임에 없다) */
    lost: a => a === ride && runs.get(a).idle > 240,
    /** 이 버스가 길 e의 정류장에 서나 */
    calls: (a, e) => { const p = passes[a.krt]; return !p || p.stop.has(e); },
    get on() { return passes.length > 0 || !!ride; }, get ver() { return ver; }, get passes() { return passes; }, get minute() { return now(); }, get waiting() { return cand; },
    run: a => { const q = runs.get(a); return q && a.active && a.spawnN === q.n ? q : null; },
  };
}
