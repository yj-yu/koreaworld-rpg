import { createNightlife, NIGHT_TAXI, NIGHT_RANK, weekday } from './nightlife.js';
import { lunarPhase } from '../lib/kr-holidays.js';
import { createTaxiDemand } from './taxi-demand.js';
// Regional (non-Seoul) street graph helpers for src/traffic/index.js, outside the main bundle (totalJS budget): the traffic manager loads this
// module next to seoul-signals.bin (readySignals waits for both) and regional graphs wait for it. Self-contained (no imports from src).
// [BLDG-B] 2026-12-11: noderizeWays (regional ways joined at crossings and T junctions), planRegionalBuses (estimated routes through stops).
// busDwell, busDoors: regional bus stop dwell and kerb-side doors.
const { abs: Mabs, floor: Mfloor, round: Mround, min: Mmin, max: Mmax, hypot: Mhypot, sqrt: Msqrt } = Math;
// same cell key and segment projection as src/props/streetlight-placement.js key and src/streamer.js segProj
const cellKey = (i, j) => i * 100003 + j;
const eachNear = (m, gx, gz, fn, r = 1) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (const v of m.get(cellKey(gx + dx, gz + dz)) || []) fn(v); };
// [t, x, z, d2, L2] of (x, z) projected on segment a-b
const segProj = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, px = ax + dx * t, pz = az + dz * t; return [t, px, pz, (x - px) ** 2 + (z - pz) ** 2, L]; };

// [BLDG-B] Regional near-chunk ways ([c, w, x0, z0, x1, z1, ...] + OSM one-way flag) arrive once per chunk they touch, and Juso/OSM lines
// cross without a shared vertex, while buildRoadGraph joins roads only at shared vertices: the Seomyeon graph fell into 785 strongly
// connected pieces (largest 63 nodes), so cars and buses circled tiny pockets. Drop duplicate ways, put a shared vertex where two ways cross
// at grade (not with class 0 expressways), and snap a way end that stops within 4 m of another way onto it (T junction).
export function noderizeWays(R, OW) {
  const seen = new Set(), A = [], O = [];
  R.forEach((r, i) => { const n = r.length, k = Mround(r[2]) + ',' + Mround(r[3]) + ',' + Mround(r[n - 2]) + ',' + Mround(r[n - 1]) + ',' + n; if (!seen.has(k)) { seen.add(k); A.push(r.slice()); O.push(OW[i]); } });
  const G = new Map(), ins = A.map(() => []);
  let bd2 = null, rj = 0;
  A.forEach((r, a) => { for (let j = 2; j + 3 < r.length; j += 2) for (let gx = Mfloor(Mmin(r[j], r[j + 2]) / 50); gx <= Mfloor(Mmax(r[j], r[j + 2]) / 50); gx++) for (let gz = Mfloor(Mmin(r[j + 1], r[j + 3]) / 50); gz <= Mfloor(Mmax(r[j + 1], r[j + 3]) / 50); gz++) { const k = cellKey(gx, gz); (G.get(k) || G.set(k, []).get(k)).push(a, j); } });
  // T junctions first (moves an end), then crossings
  A.forEach((r, a) => { for (const e of [2, r.length - 2]) {
    const x = r[e], z = r[e + 1]; let best = null, bd = 16;
    for (const [b, j] of pairs(G.get(cellKey(Mfloor(x / 50), Mfloor(z / 50))))) {
      if (b === a) continue;
      const q = A[b], p = segProj(x, z, q[j], q[j + 1], q[j + 2], q[j + 3]), L = Msqrt(p[4]);
      if (p[3] < bd && p[0] * L > 3 && (1 - p[0]) * L > 3) { bd = p[3]; best = [b, j, p[0], p[1], p[2]]; }
    }
    if (best) { r[e] = best[3]; r[e + 1] = best[4]; ins[best[0]].push([best[1], best[2], best[3], best[4]]); }
    // [BLDG-B] ramp joins: the Juso data has no interchange ramps, and city roads that feed an expressway (c 0, one centreline for both
    // directions) end at its edge, 10 to 25 m from the line, so the expressway was an island in the regional graph (Gumi: 0 joins). A city
    // line end within the expressway half width + 14 m of it, running within 45 deg of it, joins the expressway line there (graph only).
    if (!best && r[0] > 0) {
      const o = e === 2 ? 4 : r.length - 4, ux = x - r[o], uz = z - r[o + 1], ul = Mhypot(ux, uz) || 1;
      for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const [b, j] of pairs(G.get(cellKey(Mfloor(x / 50) + gx, Mfloor(z / 50) + gz)))) {
        const q = A[b]; if (q[0] !== 0 || b === a) continue;
        const p = segProj(x, z, q[j], q[j + 1], q[j + 2], q[j + 3]), L = Msqrt(p[4]), dx = q[j + 2] - q[j], dz = q[j + 3] - q[j + 1];
        if (p[3] < Mmin(bd2 ?? 1e9, (q[1] / 2 + 14) ** 2) && p[0] * L > 3 && (1 - p[0]) * L > 3 && Mabs(ux * dx + uz * dz) / ul / (L || 1) > 0.7) { bd2 = p[3]; best = [b, j, p[0], p[1], p[2]]; }
      }
      bd2 = null;
      if (best) { rj++; r[e] = best[3]; r[e + 1] = best[4]; ins[best[0]].push([best[1], best[2], best[3], best[4]]); }
    }
  } });
  // a segment pair shares every cell both cover: count the crossing only in the cell holding the crossing point
  for (const [ck, L] of G) for (let i = 0; i < L.length; i += 2) {
    const a = L[i], j = L[i + 1], P = A[a], px = P[j], pz = P[j + 1], rx = P[j + 2] - px, rz = P[j + 3] - pz;
    if (!P[0]) continue;
    for (let k = i + 2; k < L.length; k += 2) {
      const b = L[k], m = L[k + 1], Q = A[b];
      if (a === b || !Q[0]) continue;
      const sx = Q[m + 2] - Q[m], sz = Q[m + 3] - Q[m + 1], d = rx * sz - rz * sx;
      if (d * d < 1e-9) continue;
      const qx = Q[m] - px, qz = Q[m + 1] - pz, t = (qx * sz - qz * sx) / d, u = (qx * rz - qz * rx) / d;
      if (t <= 0 || t >= 1 || u <= 0 || u >= 1) continue;
      const x = px + rx * t, z = pz + rz * t;
      if (cellKey(Mfloor(x / 50), Mfloor(z / 50)) !== ck) continue;
      ins[a].push([j, t, x, z]); ins[b].push([m, u, x, z]);
    }
  }
  noderizeWays.rampJoins = rj;
  return [A.map((r, a) => { if (!ins[a].length) return r; ins[a].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const o = [r[0], r[1], r[2], r[3]]; let n = 0; for (let j = 2; j + 3 < r.length; j += 2) { for (; n < ins[a].length && ins[a][n][0] === j; n++) o.push(ins[a][n][2], ins[a][n][3]); o.push(r[j + 2], r[j + 3]); } return o; }), O];
}
function* pairs(L) { if (L) for (let i = 0; i < L.length; i += 2) yield [L[i], L[i + 1]]; }

// [BLDG-B] Estimated regional bus routes. Regional stops (public/korea/bs_*.json via props-ext/korea-stops.js scene.userData.xs: name, x, z,
// routes "r1;r2", no stop order) are snapped to the regional edge they stand right of (right-hand traffic, as fuseRealBusStops). Stops that
// share a route number make one numbered route; the rest (about 96 % carry no number) are chained to their nearest stop (< 700 m, up to
// 10 stops, at least 2). Each route runs as a loop: the shortest directed path from stop to stop, then back to the first, so buses never
// dead-end. Path cost prefers collectors and arterials (class 4 costs 1.6x). At most 12 routes (the bus pool), the most-stopped numbered
// routes first. Everything here is estimated (no real route order or operator).
// Returns { routes: [{ no, name, est, n, seq, loop }], stops, edges } and sets e.b, e.stopS, e.sn, e.rt, e.nbs on the regional edges (ids >= e0).
// [BLDG-A] V40 place name of a stop for route names (gpu-a shots-1212-v 2: '정류소 ~ NC서면점'; the generic word romanised 'Jung Ryuso', a store
// branch in a route name). Route names come from places only: stations, dong/eup/myeon/ri, villages, markets, parks, squares, junctions,
// bridges, terminals, public offices, schools, ports, beaches, mountains, temples. A stop name splits at '.', '(', ')', ',', '/'; each part
// loses its position words (앞, 건너, 입구, 방면, ...) and is kept only if it is Hangul (a ri number allowed), ends in a place word, and
// carries no housing, shop, bank, brand or company word (a short dong/eup/myeon/ri name is kept as it is). 'X동행정복지센터' gives 'X동'.
// Null when no part qualifies.
const POS_W = /(?:앞|건너편|건너|맞은편|입구|어귀|후문|정문|동문|서문|남문|북문|방면|방향|하행|상행|종점|기점|회차지|\d*번?출구|사거리앞)$/;
const PLACE_W = /(?:역|동|읍|면|[가-힣]\d*리|마을|시장|공원|광장|교차로|사거리|삼거리|오거리|육거리|로터리|고개|다리|대교|교|터미널|시청|구청|군청|도청|청사|행정복지센터|주민센터|보건소|우체국|도서관|박물관|미술관|경찰서|소방서|법원|초등학교|중학교|고등학교|대학교|여고|여중|공고|상고|초교|대학|항|포구|선착장|해수욕장|해변|산|사|암|공단|산단|휴게소|체육관|운동장|종합운동장|문화회관|복지관|마을회관|성|폭포|계곡|저수지|호수|섬|봉)$/;
const BAD_W = /부동산|회사|아파트|빌라|빌리지|빌|타운|단지|상가|마트|백화점|호텔|모텔|은행|농협|축협|수협|신협|금고|지점|예식장|주유소|충전소|교회|요양|프라자|플라자|오피스텔|자이|푸르지오|래미안|아이파크|힐스테이트|편한세상|더샵|롯데|현대|삼성|대우|우방|부영|한화|금호|대림|쌍용|코오롱|두산|효성|포스코|휴먼시아|주공|캐슬|팰리스|센트럴|스퀘어|시티|파크|산업|공업|기업|물산|건설|제약|자동차|철강|통운|유통|식품|전자|의원|병원|약국|상회|식당|가든|회관앞/;
export function placeName(raw) {
  for (const part of String(raw || '').split(/[.()\[\],/\u00b7]+/)) {
    let t = part.replace(/\s+/g, '');
    for (let k = 0; k < 3 && POS_W.test(t); k++) t = t.replace(POS_W, '');
    const dong = /^([가-힣]+[동읍면])(?:행정복지센터|주민센터)$/.exec(t);
    if (dong) return dong[1];
    // an administrative unit name (up to 4 syllables + 동/읍/면/리) is a place even with a brand-like syllable (삼성동, 현대리)
    if (/^[가-힣]{1,4}[동읍면리]$/.test(t)) return t;
    if (t.length >= 2 && /^[가-힣]+(?:\d+리[가-힣]*)?$/.test(t) && PLACE_W.test(t) && !BAD_W.test(t)) return t;
  }
  return null;
}

export function planRegionalBuses(graph, e0, xs) {
  const { edges, nodes, edgeBuckets } = graph, routes = [], snap = new Map(), out = { routes, stops: 0, edges: 0 };
  for (let i = e0; i < edges.length; i++) { const e = edges[i]; e.b = false; e.stopS = -1; e.sn = ''; e.rt = -1; e.nbs = null; }
  if (!xs?.length) return out;
  const S = [];
  for (const st of xs) {
    let be = null, bd = 400, bs = 0;
    eachNear(edgeBuckets, Mfloor(st.x / 250), Mfloor(st.z / 250), eid => {
      const e = edges[eid], P = e.pts;
      // edges from 25 m (was 30 m): the stop point needs 18 m before it and 7 m after it
      if (eid < e0 || e.dead || e.L < 25) return;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const p = segProj(st.x, st.z, P[j], P[j + 1], P[j + 2], P[j + 3]), dx = P[j + 2] - P[j], dz = P[j + 3] - P[j + 1];
        if (p[3] < bd && p[3] < (e.w / 2 + 9) ** 2 && (st.x - P[j]) * -dz + (st.z - P[j + 1]) * dx > 0) { bd = p[3]; be = e; bs = e.cumLen[j >> 1] + p[0] * Msqrt(p[4]); }
      }
    });
    if (!be || snap.has(be.id)) continue;
    snap.set(be.id, 1);
    // stop point: the stop's own place along the edge, kept 18 m from the edge start (the bus fits behind it, slowing in) and 7 m from its
    // end (its front short of the junction ahead). It was clamped to 30 m from either end, so on 50 to 110 m edges the bus stood 19 to 42 m
    // off the shelter (tests/korea-bus-shelters.mjs).
    be.stopS = Mmax(18, Mmin(be.L - 7, bs)); be.sn = st.name || '정류소';
    S.push({ e: be, x: st.x, z: st.z, name: be.sn, r: st.routes ? String(st.routes).split(';').filter(Boolean) : [] });
  }
  out.stops = S.length;
  for (const st of S) st.pn = placeName(st.name);
  const routeEnd = (L, not) => {
    for (const st of L) if (st.pn && st.pn !== not) return st.pn;
    let b = null, bd = 1500 ** 2;
    for (const st of S) { const d = (st.x - L[0].x) ** 2 + (st.z - L[0].z) ** 2; if (st.pn && st.pn !== not && d < bd) { bd = d; b = st.pn; } }
    return b || (not === '시내' ? '도심' : '시내');
  };
  // shortest directed path a.v -> b.u (binary heap Dijkstra, capped at 4 km: at 2 km Seomyeon left 8 central arterial stops off every route)
  const dist = new Map(), prev = new Map();
  const path = (a, b) => {
    if (a === b) return [];
    dist.clear(); prev.clear(); dist.set(a.v, 0);
    const H = [[0, a.v]];
    while (H.length) {
      let [d, u] = H[0]; const last = H.pop();
      if (H.length) { H[0] = last; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } }
      if (d > dist.get(u) || d > 4000) continue;
      if (u === b.u) { const o = []; for (let n = u; n !== a.v; ) { const e = prev.get(n); o.push(e); n = e.u; } return o.reverse(); }
      for (const id of nodes[u]?.[3] || []) {
        const e = edges[id]; if (!e || e.dead || id < e0) continue;
        const nd = d + e.L * (e.c >= 4 ? 1.6 : 1);
        if (nd < (dist.get(e.v) ?? Infinity)) { dist.set(e.v, nd); prev.set(e.v, e); H.push([nd, e.v]); for (let i = H.length - 1; i > 0; ) { const q = (i - 1) >> 1; if (H[q][0] <= H[i][0]) break; [H[i], H[q]] = [H[q], H[i]]; i = q; } }
      }
    }
    return null;
  };
  // a stop with no directed path from the previous kept stop (one-way pairs, a stop on a dead-end spur, the path cap) is skipped
  // instead of dropping the whole route
  const addRoute = (no, list, est) => {
    const k = routes.length, keep = [list[0]], legs = [];
    for (let i = 1; i < list.length; i++) { const p = path(keep.at(-1).e, list[i].e); if (p) { legs.push(p); keep.push(list[i]); } }
    if (keep.length < 2) return false;
    // close the loop on the first kept stop the last one reaches (a lasso when the first stops lie on a one-way lead-in: Jeonju lost 6
    // stops when the loop had to close on stop 1)
    let back = null;
    let j = 0;
    for (; j < keep.length - 1 && !(back = path(keep.at(-1).e, keep[j].e)); j++);
    if (!back) return false;
    const seq = [], at = [];
    for (let i = 0; i < keep.length; i++) { at.push(seq.length); seq.push(keep[i].e, ...(i < legs.length ? legs[i] : back)); }
    list = keep;
    // e.nbs[k]: the next edge of route k after e, so a bus keeps to its route's order (chooseNextEdge) instead of wandering on bus edges
    seq.forEach((e, i) => { if (!e.b) out.edges++; e.b = true; if (e.rt < 0) e.rt = k; (e.nbs ||= {})[k] ??= seq[(i + 1) % seq.length]; });
    // seq / loop: the whole route in order and where it goes on after its last edge (0, or the stop the lasso closes on). e.nbs keeps one
    // next edge per route, so an edge the route runs twice toward different places kept only the first, and a bus went round a sub-loop
    // for good, past none of the stops beyond it (Ulsan route 9, 22 edges, never back at 시청앞). The traffic manager follows seq.
    // [BLDG-A] V40 ends named from places (placeName): the first place name from each end of the kept stops, the two different; an end
    // with none takes the nearest named place among all snapped stops (within 1.5 km, different from the other end), else the district
    // word 시내 (downtown)
    const A = routeEnd(list, null), B = routeEnd([...list].reverse(), A);
    routes.push({ no, name: `${A} ~ ${B} (추정)`, est, n: list.length, headwayMin: 15, seq, loop: at[j] });
    for (const st of list) st.on = 1;
    return true;
  };
  // nearest-neighbour order from the stop farthest from the group centre (no route order in the data)
  const chain = L => { let cx = 0, cz = 0; for (const s of L) { cx += s.x; cz += s.z; } cx /= L.length; cz /= L.length; let cur = L.reduce((m, s) => Mhypot(s.x - cx, s.z - cz) > Mhypot(m.x - cx, m.z - cz) ? s : m); const o = [cur], left = new Set(L); left.delete(cur); while (left.size) { let nb = null, nd = Infinity; for (const s of left) { const d = Mhypot(s.x - cur.x, s.z - cur.z); if (d < nd) { nd = d; nb = s; } } o.push(cur = nb); left.delete(nb); } return o; };
  const byNo = new Map();
  for (const s of S) for (const r of s.r) (byNo.get(r) || byNo.set(r, []).get(r)).push(s);
  const used = new Set();
  for (const [no, L] of [...byNo].sort((a, b) => b[1].length - a[1].length)) if (L.length >= 2 && routes.length < 12) { addRoute(no, chain(L).slice(0, 10), 1); L.forEach(s => s.on && used.add(s)); }
  const free = S.filter(s => !used.has(s)).sort((a, b) => a.x + a.z - b.x - b.z), left = new Set(free);
  for (const s0 of free) {
    if (!left.has(s0) || routes.length >= 12) continue;
    const L = [s0]; left.delete(s0);
    for (let cur = s0; L.length < 10; ) { let nb = null, nd = 700; for (const s of left) { const d = Mhypot(s.x - cur.x, s.z - cur.z); if (d < nd) { nd = d; nb = s; } } if (!nb) break; L.push(cur = nb); left.delete(nb); }
    // two stops make a route too (a pair across the street, or the last two near stops after the chains took the rest): out and back
    if (L.length >= 2) addRoute(`추정 ${routes.length + 1}`, L, 2);
  }
  // [BLDG-A] V38 labels players see (showNo, showName): no '추정' / '(추정)' (gpu-a shots-1212-t C: ride toasts read 'Night estimated 2').
  // no / name / est keep the estimate in the data. A chain (est 2) shows the lowest whole number no stop here carries as a route number
  // (so it never shows a real line's number); a numbered route (est 1) shows its stop-data number.
  let k = 1;
  for (const r of routes) {
    if (r.est === 1) r.showNo = r.no; else { while (byNo.has(String(k))) k++; r.showNo = String(k++); }
    r.showName = r.name.replace(/ \(추정\)$/, '');
  }
  return out;
}

// [BLDG-A] V38 player-facing label of a route (day) or its night run: { no, name } without the estimate words (routes from older plans fall back
// to stripping them); nightLine above stays the data label
export const routeShow = r => (r ? { no: r.showNo ?? String(r.no ?? '').replace(/^추정 ?/, ''), name: r.showName ?? String(r.name ?? '').replace(/ ?\(추정\)$/, '') } : { no: '', name: '' });
export const nightShow = r => { const s = routeShow(r); return r ? { no: 'N' + s.no, name: '심야 ' + s.name } : s; };

// [BLDG-B] Regional bus stops: dwell and doors (estimated, no real dwell data). A regional bus calling at a stop stands 8 to 14 s
// (Seoul buses keep 3 s); busDoors draws the two kerb-side doorways (front and middle, right side in Korea's right-hand traffic) of
// buses standing at a regional stop as dark openings that open over 0.7 s and close over the last 0.7 s. One instanced mesh, made on
// first use; the traffic manager calls it every frame (agents null outside regional cities hides it).
// a coach (ag.hw) at its terminal stands 20 to 30 s
// [BLDG-A] V36: on night service (nightBus below) a city bus stands 5 to 7 s: few riders (the street crowd is about 4 % of its peak after 23:00,
// regional-crowd.js PED_SHARE), and the driver still waits for anyone walking up (regional-crowd.js WAIT_HOLDBUS)
export const busDwell = (ag, e) => (ag._dw = ag.hw ? 20 + ((e.id * 13 + ag.slot * 7) % 11) : NB ? 5 + ((e.id * 31 + ag.slot * 17) % 3) : 8 + ((e.id * 31 + ag.slot * 17) % 7));

// [BLDG-A] V36 regional night buses (estimated: no night timetables in the repo). Many Korean cities run a few late-night city bus lines
// (simya beoseu, often numbered N...) after the day lines stop. Here, from NIGHT_BUS_H[0] to NIGHT_BUS_H[1] (23:00 to 05:00 in-game):
//  - only NIGHT_BUS_ROUTES of the planned regional routes (planRegionalBuses) run: numbered routes first (most stops, then longest),
//    then estimated chains, so the night lines are the main corridors;
//  - only NIGHT_BUS_N regional city buses (the first by agent order) are out; the rest are off (they leave when out of sight), and a
//    running bus on a day route moves, out of sight, onto a night route (src/traffic/index.js: off rule, spawn edge, route pick);
//  - their line number reads N<no> (numbered) or 심야 <no> (estimated chains), the name gets '심야 ' in front;
//  - they stand 5 to 7 s at a stop (busDwell above).
// nightBus(h) is called once a frame with the in-game hour and keeps the state busDwell reads.
export const NIGHT_BUS_H = [23, 5], NIGHT_BUS_ROUTES = 3, NIGHT_BUS_N = 4;
// [BLDG-B] Regional city bus service by time of day (estimated: no regional timetables in the repo; shaped like a usual Korean metro city
// bus day: first buses about 05:30, more through 06:00, the full fleet from 07:00 to 20:59 (only 12 city bus agents run near the player,
// so the day stays full: thinner midday service would leave stops and boarding empty), thinning from 21:00 and few after 22:00; 23:00
// to 05:00 the night service above). BUS_SHARE[h]: share of the regional city bus agents out in hour h (the first by agent
// order, as the night service); FIRST_BUS: no day bus before it (05:00 to 05:30 none). The traffic manager switches the rest off (they
// leave when out of sight, as on night service), and the line's shown headway is its planned headway over the share.
export const FIRST_BUS = 5.5;
export const BUS_SHARE = [0, 0, 0, 0, 0, 0.5, 0.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.5, 0];
// Weekend and holiday timetables: Korean city bus companies run fewer buses on Saturdays and fewer still on Sundays and public holidays
// (the usual 'weekend reduced service', 휴일 감차). BUS_WE: the share of the weekday day service, ESTIMATED (no regional timetables
// in the repo): Saturday 0.9, Sunday and holidays 0.8. wd: weekday (0 Sunday .. 6 Saturday, weekdayNow(); holidays come as 0 or 6).
export const BUS_WE = { 6: 0.9, 0: 0.8 };
// share of the day fleet out at hour h (0 on night service hours and before FIRST_BUS); without wd the weekday service, as before
export const busShare = (h, wd) => { const a = ((h % 24) + 24) % 24; return a < FIRST_BUS || a >= NIGHT_BUS_H[0] ? 0 : BUS_SHARE[Math.floor(a)] * (BUS_WE[wd] ?? 1); };
// day buses out of n at hour h (at least 1 while the day service runs)
export const busesOut = (n, h, wd) => { const s = busShare(h, wd); return s > 0 ? Math.max(1, Math.round(n * s)) : 0; };
// shown headway (minutes) of a route with planned headway hw at hour h
export const busHeadway = (hw, h, wd) => { const s = busShare(h, wd); return s > 0 ? Math.round(hw / s) : hw; };
let NB = false;
export const nightBus = h => (NB = h >= NIGHT_BUS_H[0] || h < NIGHT_BUS_H[1]);
export function nightRoutes(routes) {
  const o = routes.map((r, i) => [i, r.est === 1 ? 1 : 0, r.n, r.seq?.length || 0]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3] || a[0] - b[0]);
  return new Set(o.slice(0, NIGHT_BUS_ROUTES).map(r => r[0]));
}
export const nightLine = r => (r ? { no: r.est === 1 ? 'N' + r.no : '심야 ' + r.no, name: '심야 ' + r.name } : { no: '', name: '' });
let doorIM = null;
// doorway from the floor line (0.45 m; the side skirt ends 0.30 to 0.34 m up) to 2.3 m, 1.2 cm thick, its centre 0.8 cm outside the flank of
// the shuttle model both share (|x| 1.25 m bus, 1.22 m coach; gpu-a 1211-f: a 6 cm thick board 3 cm out, down to 0.35 m, read as a plank)
const DOOR_H = 1.85, DOOR_Y = 0.45, DOOR_W = 1.1, DOOR_OPEN = 0.7, DOOR_T = 0.012, FLANK_BUS = 1.25, FLANK_COACH = 1.22;
export function busDoors(T, scene, agents) {
  if (!agents) { if (doorIM) doorIM.count = 0; return; }
  if (!doorIM) {
    doorIM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0x16191d }), 64);
    doorIM.name = 'regional-bus-doors'; doorIM.frustumCulled = false; doorIM.count = 0; scene?.add(doorIM);
  }
  const M = doorIM._m ||= new T.Matrix4(), A = doorIM._a ||= new Array(16);
  let n = 0;
  for (const a of agents) {
    const m = a.motion;
    if (!(a.isBus || a.hw) || !a.active || !a.edge?.kr || !(m[2] > 0) || !a._dw || n + 2 > 64) continue;
    const f = Mmin(1, (a._dw - m[2]) / DOOR_OPEN, m[2] / DOOR_OPEN);
    if (f <= 0.02) continue;
    // forward (m[7], m[8]) = (sin yaw, cos yaw), right of travel (-cos, sin); box: x across the bus, y up, z along it
    const fx = m[7], fz = m[8], rx = -fz, rz = fx, hw = (a.hw ? FLANK_COACH : FLANK_BUS) + 0.008, w = DOOR_W * f;
    // a coach has one door, ahead of the front axle
    for (const o of a.hw ? [a.len * 0.4] : [a.len * 0.36, -a.len * 0.04]) {
      A.splice(0, 16, fz * DOOR_T, 0, -fx * DOOR_T, 0, 0, DOOR_H, 0, 0, fx * w, 0, fz * w, 0, m[4] + fx * o + rx * hw, m[5] + DOOR_Y + DOOR_H / 2, m[6] + fz * o + rz * hw, 1);
      doorIM.setMatrixAt(n++, M.fromArray(A));
    }
  }
  if (n || doorIM.count) { doorIM.count = n; doorIM.instanceMatrix.needsUpdate = true; }
}

// [BLDG-B] Intercity coaches at regional bus terminals (estimated: no real coach timetable or terminal bay data). Terminals are the
// regional stops whose name says 시외, 고속, 종합, 공용 or 버스 터미널 (not 화물, 여객, 사거리, 공항, 구터미널), grouped within 300 m, the
// same rule scripts/bake-rest-vehicles.mjs uses for its taxi ranks. Each terminal gets one coach loop on the regional graph:
// in-route: from an expressway edge (c 0) upstream of the nearest join, or failing that from an arterial (c <= 2) entering the graph from
// beyond 900 m, along the cheapest path to the terminal's stop edge; the coach stands at the stop (e.ts, 20 to 30 s); out-route: the
// cheapest path to an expressway edge (or an arterial leaving the graph), then on along the expressway. e.hn = next edge (chooseNextEdge
// follows it for coaches), e.ts / e.tn = terminal stop distance / name. Returns { terminals, routes, viaX, spawn, names }: spawn lists
// the loop edges, the stop edge weighted to a third of the list, the traffic manager starts coaches on those within its spawn ring.
const TERM_RE = /(시외|고속|종합|공용|버스)\s*터미널/, TERM_NOT = /화물|여객|사거리|공항|구터미널/;
export function planRegionalCoaches(graph, e0, xs, px, pz) {
  const { edges, nodes, edgeBuckets } = graph, out = { terminals: 0, routes: 0, viaX: 0, spawn: [], names: [], miss: [] };
  for (let i = e0; i < edges.length; i++) { const e = edges[i]; e.hn = null; e.ts = -1; e.tn = ''; }
  const G = [];
  for (const st of xs || []) if (TERM_RE.test(st.name || '') && !TERM_NOT.test(st.name)) { const g = G.find(g => Mhypot(g.x - st.x, g.z - st.z) < 300); if (g) g.s.push(st); else G.push({ x: st.x, z: st.z, s: [st] }); }
  out.terminals = G.length;
  if (!G.length) return out;
  const live = id => id >= e0 && !edges[id].dead, inc = new Map();
  for (let i = e0; i < edges.length; i++) if (!edges[i].dead) (inc.get(edges[i].v) || inc.set(edges[i].v, []).get(edges[i].v)).push(i);
  // far: a graph edge end beyond 900 m of the graph centre (an arterial entering or leaving the graph). With fewer chunks loaded the
  // graph can end short of that (browser, Dongdaegu: every terminal 'no way out'), so 900 m or three quarters of its reach if less
  let reach = 0; for (let i = e0; i < edges.length; i++) if (!edges[i].dead) { const P = edges[i].pts; reach = Mmax(reach, Mhypot(P[0] - px, P[1] - pz), Mhypot(P[P.length - 2] - px, P[P.length - 1] - pz)); }
  const farR = Mmin(900, reach * 0.75), far = (x, z) => Mhypot(x - px, z - pz) > farR;
  // multi-target Dijkstra over edges: from node n0, forward (out) or backward (in); goal(e) marks a target edge; cost prefers c <= 2
  const search = (n0, fwd, goal, cap = 4000) => {
    const dist = new Map([[n0, 0]]), prev = new Map(), H = [[0, n0]];
    while (H.length) {
      let [d, u] = H[0]; const last = H.pop();
      if (H.length) { H[0] = last; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } }
      if (d > dist.get(u) || d > cap) continue;
      for (const id of fwd ? nodes[u]?.[3] || [] : inc.get(u) || []) {
        if (!live(id)) continue;
        const e = edges[id], w = fwd ? e.v : e.u;
        if (goal(e)) { const o = [e]; for (let n = u; n !== n0; ) { const pe = prev.get(n); o.push(pe); n = fwd ? pe.u : pe.v; } return fwd ? o.reverse() : o; }
        const nd = d + e.L * (e.c >= 3 ? 1.5 : 1);
        if (nd < (dist.get(w) ?? Infinity)) { dist.set(w, nd); prev.set(w, e); H.push([nd, w]); for (let i = H.length - 1; i > 0; ) { const q = (i - 1) >> 1; if (H[q][0] <= H[i][0]) break; [H[i], H[q]] = [H[q], H[i]]; i = q; } }
      }
    }
    return null;
  };
  // follow the expressway on from an edge (forward) or back from it (backward), straightest c 0 edge each time, up to 1.5 km
  const along = (e, fwd) => {
    const o = []; let L = 0, cur = e;
    while (L < 1500 && o.length < 40) {
      let best = null, bs = 0.3;
      for (const id of fwd ? nodes[cur.v]?.[3] || [] : inc.get(cur.u) || []) { const c = edges[id]; if (!live(id) || c.c !== 0 || c === cur || o.includes(c)) continue; const dot = fwd ? cur.dx1 * c.dx0 + cur.dz1 * c.dz0 : c.dx1 * cur.dx0 + c.dz1 * cur.dz0; if (dot > bs) { bs = dot; best = c; } }
      if (!best) break; o.push(cur = best); L += best.L;
    }
    return fwd ? o : o.reverse();
  };
  for (const g of G) {
    if (out.routes >= 4) break;
    // terminal stop edge: the stop snapped like a bus stop (nearest edge it stands right of, within half width + 9 m). st.r (an approximate
    // terminal place, traffic-ext/terminals.js, 120 m): the edges within reach in distance order, the first with a way in and out
    const wide = g.s.some(st => st.r), C = [];
    for (const st of g.s) eachNear(edgeBuckets, Mfloor(st.x / 250), Mfloor(st.z / 250), eid => {
      const e = edges[eid], P = e.pts; if (!live(eid) || e.L < 30 || e.c === 0) return;
      let best = null;
      for (let j = 0; j + 3 < P.length; j += 2) { const p = segProj(st.x, st.z, P[j], P[j + 1], P[j + 2], P[j + 3]), dx = P[j + 2] - P[j], dz = P[j + 3] - P[j + 1]; if (p[3] < (best?.[0] ?? (st.r ? st.r ** 2 : 400)) && p[3] < (e.w / 2 + (st.r || 9)) ** 2 && (st.x - P[j]) * -dz + (st.z - P[j + 1]) * dx > 0) best = [p[3], e, e.cumLen[j >> 1] + p[0] * Msqrt(p[4])]; }
      if (best) C.push(best);
    });
    C.sort((p, q) => p[0] - q[0]);
    const isX = e => e.c === 0, outB = e => e.c <= 2 && far(e.pts[e.pts.length - 2], e.pts[e.pts.length - 1]), inB = e => e.c <= 2 && far(e.pts[0], e.pts[1]);
    let T = null, ts = 0, o1 = null, i1 = null, via = false, why = 'no stop edge';
    for (const [, e, s] of wide ? C.slice(0, 6) : C.slice(0, 1)) {
      // miss: why a terminal got no loop (no stop edge within reach, or no way in / out)
      if (e.ts > 0) { why = 'shared'; continue; }
      let a = search(e.v, 1, isX), b = search(e.u, 0, isX); const v = !!(a && b);
      if (!a) a = search(e.v, 1, outB);
      if (!b) b = search(e.u, 0, inB);
      // a terminal deep in a small loaded graph (browser, near chunks only): out along a road (c <= 3) to where the graph ends (no way on
      // but back), 300 m on; in from such an end
      if (!a && wide) a = search(e.v, 1, f => f.c <= 3 && !(nodes[f.v]?.[3] || []).some(id => live(id) && edges[id].v !== f.u) && Mhypot(f.pts[f.pts.length - 2] - e.pts[0], f.pts[f.pts.length - 1] - e.pts[1]) > 300);
      if (!b && wide) b = search(e.u, 0, f => f.c <= 3 && !(inc.get(f.u) || []).some(id => edges[id].u !== f.v) && Mhypot(f.pts[0] - e.pts[0], f.pts[1] - e.pts[1]) > 300);
      if (!a || !b) { why = !a ? 'no way out' : 'no way in'; continue; }
      T = e; ts = s; o1 = a; i1 = b; via = v; break;
    }
    if (!T) { out.miss.push([g.s[0].name, why]); continue; }
    const seq = [...(isX(i1[0]) ? along(i1[0], 0) : []), ...i1, T, ...o1, ...(isX(o1.at(-1)) ? along(o1.at(-1), 1) : [])];
    for (let i = 0; i + 1 < seq.length; i++) if (!seq[i].hn && seq[i + 1] !== seq[i]) seq[i].hn = seq[i + 1];
    T.ts = Mmax(18, Mmin(T.L - 20, ts)); T.tn = g.s[0].name;
    out.routes++; out.viaX += via ? 1 : 0; const U = new Set(seq); for (const e of U) out.spawn.push(e); for (let i = U.size >> 1; i > 0; i--) out.spawn.push(T); out.names.push(T.tn + (via ? ' (고속도로)' : ''));
  }
  return out;
}

// [BLDG-B] Regional taxi ranks: the rest-veh rank taxis (scripts/bake-rest-vehicles.mjs: 6 to 8 in a line, 5.6 m apart, all one heading,
// at stations and bus terminals) were parked for good. Now and then (40 to 90 s per rank) a citizen on the pavement within 35 m walks to
// the head taxi's kerb-side door; when the citizen is aboard, the head taxi pulls out as a live traffic taxi (launch), the others move up
// one place over 4 s, and a new taxi joins at the tail 8 to 20 s later: a live taxi coming along the rank's road is called in and
// parks there, or after 40 s more a taxi appears there while that spot is out of view. A rank whose bake heading faces the oncoming
// carriageway (half of them: the heading's sign is random) is turned round. Estimated behaviour (no real rank
// data). set(list) takes the parked taxi slots [d, x, z, yaw] in slot order after each parked refresh; frame(dt, now, ctx) poses them.
const RANK_GAP = 7.5, RANK_SHIFT = 4, RANK_BOARD_MAX = 25;
// [BLDG-B] after a train at a regional KTX station (public/props-ext/ktx-stations.js scene.userData.kxS, arrivals stamped with
// performance.now() s), ranks within RANK_KTX_R of it take fares much faster for RANK_KTX_T s: the gap between fares drops from 40 to 90 s
// to 4 to 10 s at first (growing back as the arrival ages), fares are looked for within 60 m (not 35), and the tail spot a departed taxi
// leaves is filled up to 5 times sooner (a line of taxis waiting behind the rank).
// Estimated (no taxi data).
export const RANK_KTX_R = 600, RANK_KTX_T = 300;
export function rankBoost(x, z, stations, now) {
  let b = 0;
  for (const S of stations || []) { if ((S.x - x) ** 2 + (S.z - z) ** 2 > RANK_KTX_R * RANK_KTX_R) continue; for (const [t] of S.arr) { const a = now - t; if (a >= 0 && a < RANK_KTX_T) b = Mmax(b, 1 - a / RANK_KTX_T); } }
  return b;
}
// gap to the next fare: 40 to 90 s, with boost b (0 to 1) down to 6 to 14 s
const rankGap = (b, u) => (40 + u * 50) * (1 - b) + (4 + u * 6) * b;
const rh = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Mfloor(s); };
export function createTaxiRanks() {
  const state = new Map();
  let ranks = [], slots = [], dirty = true;
  const stats = { departs: 0, boards: 0, joins: 0, driveIns: 0, gaveUp: 0, boosted: 0 };
  // ctx.side(x, z, yaw): +1 when the point stands right of a nearby road running along yaw (kerb side), -1 left, 0 unknown
  function set(list, ctx) {
    slots = list.map(c => ({ x: c[1], z: c[2], yaw: c[3] }));
    ranks = []; const used = new Set();
    // a rank: slots chained head to tail along one heading, neighbours within RANK_GAP
    slots.forEach((s, i) => {
      if (used.has(i)) return;
      const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), mem = [i]; used.add(i);
      for (let grow = true; grow; ) { grow = false; slots.forEach((q, j) => { if (used.has(j) || Mabs(Math.sin(q.yaw - s.yaw)) > 0.2) return; if (mem.some(k => Mhypot(slots[k].x - q.x, slots[k].z - q.z) < RANK_GAP)) { mem.push(j); used.add(j); grow = true; } }); }
      if (mem.length < 3) return;
      // the bake's rank heading has a random sign (half the ranks faced the oncoming carriageway): turn such a rank round
      const flip = ctx?.side(s.x, s.z, s.yaw) < 0;
      if (flip) for (const k of mem) slots[k].yaw += Math.PI;
      addRank(mem, s, flip ? -fx : fx, flip ? -fz : fz);
    });
    dirty = true;
  }
  // members head (most forward) to tail
  function addRank(mem, s, fx, fz) {
    mem.sort((a, b) => (slots[b].x - s.x) * fx + (slots[b].z - s.z) * fz - ((slots[a].x - s.x) * fx + (slots[a].z - s.z) * fz));
    const h = slots[mem[0]], key = Mround(h.x / 4) + ',' + Mround(h.z / 4);
    if (!state.has(key)) state.set(key, { ph: 0, t: 0, next: 0, cit: null });
    ranks.push({ mem, key, fx, fz });
  }
  function frame(dt, now, ctx) {
    // stations and clock: ctx.ktx / ctx.pnow in tests, else the scene's (ktx-stations.js stamps arrivals with performance.now() s)
    const kxS = ctx.ktx ? ctx.ktx() : globalThis.__game?.scene?.userData?.kxS, pn = ctx.pnow ? ctx.pnow() : performance.now() / 1e3;
    for (const r of ranks) {
      const S = state.get(r.key), H = slots[r.mem[0]], T0 = slots[r.mem.at(-1)], B = Math.max(kxS?.length ? rankBoost(H.x, H.z, kxS, pn) : 0, NIGHT_RANK * nightAt(H.x, H.z).w, demandAt(H.x, H.z).rank);
      if (!S.next) S.next = now + 20 + rh(H.x, H.z) * 50;
      // a train just came in: a long wait for the next fare is cut short
      if (B > 0 && S.ph === 0 && S.next > now + rankGap(B, 1)) S.next = now + rankGap(B, rh(H.x + now, H.z));
      if (S.ph === 0 && now > S.next) {
        // a citizen for the head taxi: kerb side = right of its heading
        const dx = H.x - r.fz * 1.6, dz = H.z + r.fx * 1.6, a = ctx.nearCitizen(dx, dz, B > 0 ? 60 : 35);
        // time to reach the door: RANK_BOARD_MAX, longer for a fare from farther (boosted ranks look 60 m out)
        if (a) { const tm = Mmax(RANK_BOARD_MAX, Mhypot(a.x - dx, a.z - dz) / 1.1 + 6); a.st = { x: dx, z: dz, y: a.y, yaw: Math.atan2(H.x - dx, H.z - dz), s: 1, tx: 1 }; a.wt = tm; a.wv = 3; S.cit = a; S.ph = 1; S.t = now; S.tm = tm; }
        else S.next = now + (B > 0 ? 3 : 8);
      } else if (S.ph === 1) {
        const a = S.cit;
        if (a && !a.ab && a.st && Mhypot(a.x - a.st.x, a.z - a.st.z) < 0.6) { a.ab = 1; a.st = 0; a.wt = 0; stats.boards++; }
        if (a?.ab) {
          if (ctx.launch(H.x, H.z, H.yaw)) { S.ph = 2; S.t = now; S.cit = null; stats.departs++; if (B > 0) stats.boosted++; dirty = true; }
        } else if (!a || now - S.t > (S.tm || RANK_BOARD_MAX) || !a.st) { if (a && a.st?.tx) { a.st = 0; a.wt = 0; } S.cit = null; S.ph = 0; S.next = now + (B > 0 ? 6 : 30); stats.gaveUp++; }
      } else if (S.ph === 2) {
        dirty = true;
        if (now - S.t > RANK_SHIFT) { S.ph = 3; S.t = now + (8 + rh(H.z, H.x) * 12) * (1 - B * .8); }
      } else if (S.ph === 3 && now > S.t) {
        // join: a live taxi called in drives up and stops at the tail spot; failing that, after 40 s a taxi appears there out of view
        const c = S.cap;
        if (c && (!c.active || !c.edge)) S.cap = null;
        else if (!c && ctx.capture && !(S.ct > now)) { S.cap = ctx.capture(T0.x, T0.z, T0.yaw); S.ct = now + 3; }
        if (c?.active) ctx.stopIfOn(c);
        const parked = c && Mhypot(c.motion[4] - T0.x, c.motion[6] - T0.z) < 4 && c.motion[1] < 0.3;
        if (parked) { ctx.park(c); stats.driveIns++; }
        if (parked || now > S.t + 40 * (1 - B * .8) && !c && ctx.unseen(T0.x, T0.z)) { S.cap = null; S.ph = 0; S.next = now + rankGap(B, rh(H.x + now, H.z)); stats.joins++; dirty = true; }
      }
    }
    if (!dirty) return;
    dirty = false;
    const shown = new Set();
    for (const r of ranks) {
      const S = state.get(r.key), n = r.mem.length;
      if (S.ph < 2) continue;
      // head gone: member i stands between its place and the one ahead (ease over RANK_SHIFT s), the tail place stays empty until the join
      const f = S.ph === 2 ? Mmin(1, (now - S.t) / RANK_SHIFT) : 1, e = f * f * (3 - 2 * f);
      ctx.setSlot(r.mem[0], 0, 0, 0, false);
      for (let i = 1; i < n; i++) { const A = slots[r.mem[i]], B = slots[r.mem[i - 1]]; ctx.setSlot(r.mem[i], A.x + (B.x - A.x) * e, A.z + (B.z - A.z) * e, A.yaw, true); }
      r.mem.forEach(k => shown.add(k));
    }
    // everything else at its parked place
    slots.forEach((s, k) => { if (!shown.has(k)) ctx.setSlot(k, s.x, s.z, s.yaw, true); });
  }
  return { set, frame, stats, get ranks() { return ranks.map(r => ({ n: r.mem.length, ...state.get(r.key) })); } };
}

// [BLDG-B] Regional rush hours: car density by in-game hour. No measured hourly vehicle counts are in the repo (research/seoulsim has
// trip departures by hour but no travel mode), so this is an ESTIMATED relative hourly road traffic volume, shaped like the
// usual Korean urban road counts (two peaks around 08 and 18, a flat working day a little below them, a quiet small hours floor for
// taxis, freight and night shifts). Its peak hours agree with the seoulsim weekday departure histogram (public/data/news/pulse.json dep:
// 07 to 08 and 18), which tests/korea-rush-hours.mjs checks. density(h) = share / peak share, linear between hour centres.
export const RUSH_SHARE = [1.8, 1.2, 0.9, 0.8, 1.0, 1.8, 3.6, 6.0, 7.0, 5.9, 5.3, 5.3, 5.2, 5.4, 5.5, 5.6, 5.9, 6.6, 7.1, 6.0, 4.6, 3.9, 3.3, 2.5];
// the hour each lighting preset stands for (as public/data/npc/life.json th: citizens use the same hours)
export const TOD_HOUR = { morning: 8.3, noon: 12.5, sunset: 18.4, night: 20.2 };
const RUSH_MAX = Math.max(...RUSH_SHARE);
// [BLDG-B] Weekend and public holiday road traffic (Saturday, Sunday, and holidays, which nightlife.js weekday() reports as one of
// them through lib/kr-holidays.js): ESTIMATED like RUSH_SHARE, no commute peaks. Quiet mornings (people sleep in, no school runs),
// rising from 09, a long plateau 11 to 18 for outings, shopping and visits that tops out mid afternoon at about 0.87 of the weekday
// 18:00 peak (the usual Korean urban weekend count: total volume near the weekday one, flatter and later), a slow evening and a
// slightly fuller small hours floor (nights out). The jam level reaches it only in the mid afternoon, about 0.7, never a full jam.
export const RUSH_SHARE_WE = [2.4, 1.7, 1.2, 0.9, 0.9, 1.2, 1.9, 2.8, 3.6, 4.4, 5.1, 5.6, 5.8, 5.9, 6.1, 6.2, 6.1, 5.9, 5.6, 5.0, 4.2, 3.7, 3.2, 2.8];
// the weekday to use: nightlife.js weekday() (real KST weekday with holidays, or __game.weekday for checks)
export const weekdayNow = () => weekday();
// [BLDG-B] Seollal and Chuseok (lib/kr-holidays.js lunarPhase: 2 the day itself, 1 the days around it): people leave the big cities for
// their home towns, so city roads are much emptier, Seoul most of all (the capital region empties, the regions gain visitors and lose
// commuters). Multiplier on the road density by [none, around, the day]; ESTIMATED from the usual reports of near empty Seoul roads on
// the holiday (no count data in the repo). Expressway coaches are not scaled.
// [BLDG-B] Wet and snowy roads (Road Traffic Act enforcement rule, article 19): on a road wet from rain, or with snow under 20 mm, the
// speed limit drops by 20/100; heavy rain, snow of 20 mm or more, ice or fog under 100 m visibility make it 50/100. The weather has no
// rainfall or snow depth here, so rain and snow take the 20/100 rule (game weather modes; haze and wind keep the limit). Drivers follow it
// as a cap on the cruising speed; police and pursuits are not scaled.
export const WET_SPEED = { rain: 0.8, snow: 0.8 };
export const wetSpeed = mode => WET_SPEED[mode] ?? 1;
export const LUNAR_ROADS = { seoul: [1, 0.75, 0.55], kr: [1, 0.95, 0.8] };
let lpT = -1e9, lpV = 0;
export const lunarRoads = (kr, now = Date.now()) => { if (Math.abs(now - lpT) > 5e3) { lpT = now; lpV = lunarPhase(now); } return LUNAR_ROADS[kr ? 'kr' : 'seoul'][lpV]; };
// [BLDG-B] Friday and Saturday nights in the regional downtowns (nightlife.js): every taxi agent runs there (the traffic's taxi
// share is max(rushDensity, NIGHT_TAXI x night weight) at the player), and taxi ranks there take fares faster (as after a KTX train,
// boost NIGHT_RANK x weight). nightTaxi(x, z, h, origin) is called each frame by src/traffic/index.js and keeps the hour for the ranks.
// [BLDG-B] Any night, and round the first and last trains (taxi-demand.js): downtowns 23:00 to 02:00 and stations at 05:00 to 07:00 and
// 23:30 to 01:00 draw taxis too; nightTaxi returns the larger share, ranks take the larger boost (demandAt). The station lists are fetched
// on the first call in a page.
let NL = null, NO = null, nightH = NaN, TD = null;
export const nightAt = (x, z) => (NL ? NL.at(x, z, nightH) : { w: 0, name: null });
export const demandAt = (x, z) => (TD ? TD.at(x, z, nightH) : { taxi: 0, rank: 0, why: null });
export function nightTaxi(x, z, h, O) {
  if (NO !== O) {
    NO = O; const toXZ = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
    NL = createNightlife(toXZ); TD = createTaxiDemand(toXZ);
    if (typeof document !== 'undefined') TD.load(import.meta.url);
  }
  nightH = h;
  return Mmax(NIGHT_TAXI * NL.at(x, z, h).w, TD.at(x, z, h).taxi);
}
// [BLDG-B] Rush hour congestion at the big regional junctions: regional edges whose middle lies within a junction zone carry e.jw (0..1,
// set once when the graph is built, jamZone), and src/traffic/index.js caps an agent's speed on them each frame (jamSpeed) by the
// congestion level of the hour (jamLevel, from rushDensity: full at the 08 and 18 peaks, a little at midday, none at night). Slower cars
// near the junction bunch up behind the signals, so the queues there grow at the peaks. Junction points are road-data crossings of the
// widest regional roads next to the named junctions (Juso road map, public/korea r_ tiles); radii, the jam speed and the curve are
// ESTIMATED (no traffic speed data in the repo).
export const JAMS = [
  // [name, lat, lon, full radius m]
  ['Seomyeon', 35.15773, 129.05911, 350],
  ['Banwoldang', 35.86551, 128.59342, 350],
  ['Dunsan', 36.35130, 127.38454, 350],
];
export const JAM_FADE = 300, JAM_V = 4.5;
// [BLDG-B] Visible queues (gpu-a shots-1212-x: slower at 08 but the cars were spread out): at the congestion level k = e.jw x jamL,
// - JAM_SPAWN x jamL of the respawns near a zone start on a signal approach that ends within JAM_CORE of its centre (e.jc), standing
//   at the tail of the queue in their lane (out of view as every respawn), so the approaches fill;
// - the standing gap behind the car ahead shrinks from 1.6 m by up to JAM_GAP (bumper to bumper about a metre, as in a jam);
// - a car standing behind another waits up to JAM_START s more before it moves off (a start-up wave: the queue leaves one car after
//   another and stops again, stop and go, and drains slower at green).
// ESTIMATED values.
// - with the player near a zone, cars 250 m away and out of view are sent back about once in JAM_RECYCLE s (at full level), so the
//   respawns (and the queue starts) keep coming while the slow traffic would hardly leave the spawn ring.
// Longer queues (gpu-a shots-1213-a 1: queues 1 or 2 cars deep a lane): per junction the JAM_BUSY busiest core approaches (lowest class,
// then widest, then longest; e.jb) take the queue starts first; a queue start joins the lane with the shortest queue on its approach,
// and when the approach is full to its start it spills back one block: onto the straightest regional edge into the approach's start
// node (e.jup), standing at the tail there (its stop line when that edge ends at a signal). The recycle runs twice as often (10 s).
export const JAM_SPAWN = 0.7, JAM_GAP = 0.8, JAM_START = 1.2, JAM_RECYCLE = 10, JAM_BUSY = 3;
let JZ = null, JO = null;
export function jamZone(x, z, O) {
  if (JO !== O) { JO = O; JZ = JAMS.map(([name, la, lo, r]) => ({ name, x: (lo - O.lon) * O.kx, z: (O.lat - la) * O.kz, r })); }
  let w = 0;
  for (const J of JZ) { const d = Mhypot(J.x - x, J.z - z); w = Mmax(w, d <= J.r ? 1 : 1 - (d - J.r) / JAM_FADE); }
  return w > 0 ? w : 0;
}
// [BLDG-B] the approaches whose stop line is within JAM_CORE m of a junction centre take the queue starts (JAM_SPAWN); the value is the
// junction's number + 1 (0 outside)
export const JAM_CORE = 160;
export function jamCore(x, z, O) {
  jamZone(x, z, O);
  for (let i = 0; i < JZ.length; i++) if (Mhypot(JZ[i].x - x, JZ[i].z - z) < JAM_CORE) return i + 1;
  return 0;
}
// 0 below 0.72 of the peak density, 1 from 0.92: 07:00 none, 08:00 and 18:00 nearly full, 12:00 to 13:00 about 0.1, 20:00 0.13, night none
export const jamLevel = (h, wd) => Mmax(0, Mmin(1, (rushDensity(h, wd) - 0.72) / 0.2));
// speed cap on an edge of zone weight w at congestion level L: from free flow down to JAM_V
export const jamSpeed = (sp, k) => (sp > JAM_V ? sp - (sp - JAM_V) * k : sp);
// [BLDG-A] V52 regional night mix: late at night the city traffic is mostly taxis and trucks (night freight, early deliveries),
//   few private cars. The share of a kind that runs is dn x weight, the weight blending in as the density falls from 0.3 of the peak
//   (about 23:30) to 0.15 (about 01:00) and out again in the morning: taxi x2.5, 1 t open truck and box van x2, delivery scooters x1,
//   other kinds (private cars) x0.6. At 02:30 that is about 70 % taxis and trucks against about 35 % by day. Weights estimated
//   (no regional per-kind night counts).
export const NIGHT_MIX = { taxi: 2.5, truck: 2, kcar_box: 2, delivery: 1 };
export const nightShare = (kind, dn) => { const f = Mmax(0, Mmin(1, (0.3 - dn) / 0.15)); return Mmin(1, dn * (1 + f * ((NIGHT_MIX[kind] ?? 0.6) - 1))); };
// wd: weekday 0 Sunday .. 6 Saturday (weekdayNow()); without it the weekday curve, as before
export function rushDensity(h, wd) {
  if (!Number.isFinite(h)) return 1;
  const T = wd === 0 || wd === 6 ? RUSH_SHARE_WE : RUSH_SHARE;
  const t = (((h - 0.5) % 24) + 24) % 24, i = Mfloor(t), f = t - i;
  return (T[i] * (1 - f) + T[(i + 1) % 24] * f) / RUSH_MAX;
}

// [BLDG-B] Regional riverside cyclists (public/traffic-ext/cyclists.js + public/traffic-ext/bike-paths.json), both loaded on first use.
// ctx: { THREE, scene, heightAt, unseen, lowSpec }. update(dt, px, pz, hour, now) until loaded does nothing.
// [BLDG-B] and a second pool (traffic-ext/cyclists-city.js) on the river park cycle paths (public/props/river-parks.json) and on city
// streets in Sejong, Daejeon and Changwon, by daytime; ctx also carries graph and origin for it. stats.city is that pool's.
export function cyclists(ctx) {
  let C = null, CC = null;
  const dataUrl = new URL('./bike-paths.json', import.meta.url).href, parkUrl = new URL('../props/river-parks.json', import.meta.url).href;
  const ready = Promise.all([import('./cyclists.js'), fetch(dataUrl).then(r => (r.ok ? r.json() : null))])
    .then(([m, d]) => { if (d) C = m.createCyclists(d, ctx); return C; }).catch(() => null);
  const readyCity = Promise.all([import('./cyclists-city.js'), fetch(parkUrl).then(r => (r.ok ? r.json() : null)).catch(() => null)])
    .then(([m, d]) => (CC = m.createCityCyclists(d, ctx))).catch(() => null);
  return {
    ready, readyCity,
    update: (dt, px, pz, h, now) => { C?.update(dt, px, pz, h, now); CC?.update(dt, px, pz, h, now); },
    get stats() { return C || CC ? { ...(C?.stats || {}), city: CC?.stats || null } : null; }, get inner() { return C; }, get city() { return CC; },
    dispose: () => { C?.dispose(); CC?.dispose(); },
  };
}
