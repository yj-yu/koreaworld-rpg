import { createNightlife, NIGHT_TAXI, NIGHT_RANK, perDay, weekday } from './nightlife.js';
import { lunarPhase, suneungNow, summerPeak, holidayOf, tableWeekday } from '../lib/kr-holidays.js';
import { createTaxiDemand } from './taxi-demand.js';
import { connectRamps, trafficDeck } from './ramp-traffic.js';
import { formOf, gateZ, oneDoor, GATES } from './bus-doors.js';
export { ringTurn, ringTime } from './roundabout-drive.js';
import { ringRadius } from '../structs/roundabouts/ring.js';
import { lanesAt } from '../structs/roundabouts/index.js';
import { fitSignals } from './signal-survey/fit.js';
import { createSignalPacks } from './signal-survey/packs.js';
import { createTurnRules } from './turn-rules/packs.js';
// Regional (non-Seoul) street graph helpers for src/traffic/index.js, outside the main bundle (totalJS budget): the traffic manager loads this
// module next to seoul-signals.bin (readySignals waits for both) and regional graphs wait for it. Self-contained (no imports from src).
// [BLDG-B] 2026-12-11: noderizeWays (regional ways joined at crossings and T junctions), planRegionalBuses (estimated routes through stops).
// busDwell, busDoors: regional bus stop dwell and kerb-side doors.
const { abs: Mabs, floor: Mfloor, round: Mround, min: Mmin, max: Mmax, hypot: Mhypot, sqrt: Msqrt } = Math;
// same cell key and segment projection as src/props/streetlight-placement.js key and src/streamer.js segProj
const cellKey = (i, j) => i * 100003 + j;
const eachNear = (m, gx, gz, fn, r = 1) => { for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const a = m.get(cellKey(gx + dx, gz + dz)); if (a) for (const v of a) fn(v); } };
// [t, x, z, d2, L2] of (x, z) projected on segment a-b
function segProj(x, z, ax, az, bx, bz, out = []) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
  const px = ax + dx * t, pz = az + dz * t;
  out[0] = t; out[1] = px; out[2] = pz;
  out[3] = (x - px) ** 2 + (z - pz) ** 2;
  out[4] = L;
  return out;
}

// A two-way side street must point at a vertex within 2 m. The target
// must continue across the gap, nearly perpendicular to the approaching car.
function bendTarget(q, j, x, z, ux, uz, ul, locked) {
  const dx = q[j] - x, dz = q[j + 1] - z, d2 = dx * dx + dz * dz;
  if (d2 > 4 || dx * ux + dz * uz < .8 * ul * Msqrt(d2)) return false;
  // The driving graph already splits when both vertices share its 4 m cell.
  if (Mround(x / 4) === Mround(q[j] / 4) && Mround(z / 4) === Mround(q[j + 1] / 4)) return false;
  const ax = q[j] - q[j - 2], az = q[j + 1] - q[j - 1];
  const bx = q[j + 2] - q[j], bz = q[j + 3] - q[j + 1];
  const al = Mhypot(ax, az), bl = Mhypot(bx, bz);
  return al >= 4 && bl >= 4 && ax * bx + az * bz >= .9 * al * bl &&
    Mabs(ax * ux + az * uz) <= .65 * al * ul && Mabs(bx * ux + bz * uz) <= .65 * bl * ul &&
    !locked?.(q[j], q[j + 1]);
}

// [BLDG-B] Regional near-chunk ways ([c, w, x0, z0, x1, z1, ...] + OSM one-way flag) arrive once per chunk they touch, and Juso/OSM lines
// cross without a shared vertex, while buildRoadGraph joins roads only at shared vertices: the Seomyeon graph fell into 785 strongly
// connected pieces (largest 63 nodes), so cars and buses circled tiny pockets. Drop duplicate ways, put a shared vertex where two ways cross
// at grade (not with class 0 expressways), and snap a way end that stops within 4 m of another way onto it (T junction).
export function noderizeWays(R, OW, locked, owned = false) {
  // Only scalar coordinates escape each segment test. Keep the scratch
  // local so a ramp lock callback can safely build another street graph.
  const projection = [0, 0, 0, 0, 0];
  const seen = new Map(), siblings = new Map(), A = [], O = [], rings = [];
  // Two arms around a block can share both endpoints and the vertex count.
  // Compare the interiors only on key collisions, before any T snaps. A shift
  // along the same polyline is still a duplicate, not a new carriageway.
  function diverges(p,q) {
    for (let i=4;i<p.length-2;i+=2) {
      const x=p[i], z=p[i+1];
      if ((x-q[i])**2+(z-q[i+1])**2<=16) continue;
      let j=2;
      for (;j<q.length-2;j+=2) if (segProj(x,z,q[j],q[j+1],q[j+2],q[j+3], projection)[3]<=16) break;
      if (j===q.length-2) return true;
    }
    return false;
  }
  R.forEach((r, i) => {
    const n=r.length;
    // Most starting metres are unique. Allocate a collision chain only
    // when multiple roads leave the same point. Check both rounded ends
    // before comparing geometry, including any packed-key collisions.
    const x = Mround(r[2]), z = Mround(r[3]), k = x * 16777216 + z;
    const first = seen.get(k);
    if (!first) seen.set(k, r);
    else {
      const ex = Mround(r[n-2]), ez = Mround(r[n-1]);
      let other = first;
      for (;;) {
        if (other.length === n && Mround(other[2]) === x && Mround(other[3]) === z &&
            Mround(other[n-2]) === ex && Mround(other[n-1]) === ez &&
            !diverges(r,other) && !diverges(other,r)) return;
        if (!siblings.has(other)) break;
        other = siblings.get(other);
      }
      siblings.set(other, r);
    }
    // regionalWays already made private copies of the streamed polylines.
    const line = owned ? r : r.slice();
    if (line[0] && OW[i] === '1') {
      const radius = ringRadius(line, 2);
      if (radius) {
        // Recover the centre before the approach vertices bias the mean.
        let x = 0, z = 0;
        for (let i = 2; i < n-2; i += 2) { x += line[i]; z += line[i+1]; }
        const count = n/2 - 2;
        line.circle = { x: x/count, z: z/count, inner: radius-line[1]*.5 };
        line.ring = radius; rings.push(A.length);
      }
    }
    A.push(line); O.push(OW[i]);
  });
  const G = new Map(), ins = new Array(A.length);
  let bd2 = null, rj = 0, xr = 0;
  A.forEach((r, a) => { for (let j = 2; j + 3 < r.length; j += 2) for (let gx = Mfloor(Mmin(r[j], r[j + 2]) / 50); gx <= Mfloor(Mmax(r[j], r[j + 2]) / 50); gx++) for (let gz = Mfloor(Mmin(r[j + 1], r[j + 3]) / 50); gz <= Mfloor(Mmax(r[j + 1], r[j + 3]) / 50); gz++) { const k = cellKey(gx, gz); (G.get(k) || G.set(k, []).get(k)).push(a, j); } });
  // T junctions first (moves an end), then crossings
  // The start of a roundabout is no loose end.
  A.forEach((r, a) => { if (!ringRadius(r, 2)) for (let end = 0; end < 2; end++) {
    const e = end ? r.length - 2 : 2;
    const x = r[e], z = r[e + 1]; let best = null, bd = 16;
    if(locked?.(x,z))continue;
    // The 3 m margins for a normal T do not fit on short ring chords. Project
    // ends within the same 1.5 m the graph already snaps to a ring node.
    if (r[0] && rings.length) {
      let near = 1.5 ** 2;
      for (const b of rings) {
        const q = A[b];
        if (Mhypot(x - q[2], z - q[3]) > 2 * q.ring + 1.8) continue;
        for (let j = 2; j + 3 < q.length; j += 2) {
          const p = segProj(x, z, q[j], q[j + 1], q[j + 2], q[j + 3], projection);
          if (p[3] < near) { near = p[3]; best = [b, j, p[0], p[1], p[2]]; }
        }
      }
      if (best) {
        r[e] = best[3]; r[e + 1] = best[4];
        (ins[best[0]] ||= []).push(best.slice(1));
        continue;
      }
    }
    const cx = Mfloor(x / 50), cz = Mfloor(z / 50);
    // The 4 m search disk can straddle up to four cells. Keep existing joins
    // first and leave endpoints on the 500 m tile seam for their continuation.
    const edge = r[0] > 0 && x % 500 !== 0 && z % 500 !== 0 &&
      (Mabs(x - cx * 50 - 25) > 21 || Mabs(z - cz * 50 - 25) > 21);
    const o = e === 2 ? 4 : r.length - 4, ux = x - r[o], uz = z - r[o+1], ul = Mhypot(ux, uz);
    let joined = false, bend = -1;
    // Each 50 m bucket already stores consecutive road and vertex indices.
    // Keep insertion order for ties without constructing a pair for every test.
    const own = G.get(cellKey(cx, cz));
    for (let k = 0; own && k < own.length; k += 2) {
      const b = own[k], j = own[k + 1];
      if (b === a) continue;
      const q = A[b], p = segProj(x, z, q[j], q[j + 1], q[j + 2], q[j + 3], projection), L = Msqrt(p[4]);
      // 고속도로(c 0)는 평면 교차가 없다: 그 중앙선 위에서 비스듬히 끊긴 시내 길(고가, 지하 통로가 그 자리에서 나뉜 것)은 고속도로에 잇지 않는다.
      // 진출입로처럼 45도 안으로 나란히 닿는 끝만 잇는다 (아래 ramp joins과 같은 기준)
      if (!q[0] && r[0] > 0 && Mabs(ux * (q[j + 2] - q[j]) + uz * (q[j + 3] - q[j + 1])) / (ul || 1) / (L || 1) <= 0.7) { xr++; continue; }
      if (p[3] < .01) joined = true;
      else if (p[3] <= 4 && j > 2 && !joined && !best && bend !== -2 && ul > 4 &&
          r[0] >= 3 && r[0] <= 4 && q[0] >= 3 && q[0] <= 4 && !O[a] && !O[b] && !q.ring &&
          bendTarget(q, j, x, z, ux, uz, ul, locked)) {
        bend = bend < 0 ? k : -2; // two plausible target roads: leave the original tip alone
      }
      if ((!r[0] || !q[0]) && p[3]>=.01) continue;
      if (p[3] < bd && p[0] * L > 3 && (1 - p[0]) * L > 3) {
        // The centre of a divided road and the two carriageways can all be
        // present. A sideways snap to a parallel trace displaces only one
        // half of a tile seam. Keep genuine crossings and existing nodes.
        if (r[0] && q[0] && p[3] >= .01 && Mmax(r[1],q[1]) >= 12 &&
            Mabs(ux*(q[j+2]-q[j])+uz*(q[j+3]-q[j+1])) > .985*ul*L) continue;
        bd = p[3]; best = [b, j, p[0], p[1], p[2]];
      }
    }
    if (edge && !best && !joined) {
      for (let gx = Mfloor((x-4)/50); gx <= Mfloor((x+4)/50); gx++) for (let gz = Mfloor((z-4)/50); gz <= Mfloor((z+4)/50); gz++) {
        if (gx === cx && gz === cz) continue;
        const near = G.get(cellKey(gx, gz));
        for (let k = 0; near && k < near.length; k += 2) {
          const b = near[k], j = near[k + 1];
          const q = A[b];
          if (b === a || !q[0]) continue;
          const p = segProj(x, z, q[j], q[j+1], q[j+2], q[j+3], projection), L = Msqrt(p[4]);
          // Only extend a road aimed at the target. Parallel roads and a
          // segment that already crosses the target do not gain a shortcut.
          if (p[3] < bd && p[0]*L > 3 && (1-p[0])*L > 3 &&
              (p[1]-x)*ux + (p[2]-z)*uz > .7*ul*Msqrt(p[3])) {
            bd = p[3]; best = [b, j, p[0], p[1], p[2]];
          }
        }
      }
    }
    // The ordinary 3 m end margins exclude bends, including existing
    // vertices in the middle of a road. Only repair a unique missing T.
    if (!best && !joined && bend >= 0 && x % 500 && z % 500) {
      const q = A[own[bend]], j = own[bend + 1];
      r[e] = q[j]; r[e + 1] = q[j + 1];
    }
    if (best) { r[e] = best[3]; r[e + 1] = best[4]; (ins[best[0]] ||= []).push([best[1], best[2], best[3], best[4]]); }
    // Older centreline data can still stop at a motorway shoulder.
    // Keep this fallback for arterials only. An alley beside a motorway
    // is never a ramp. Routed exits already carry explicit shared nodes.
    if (!best && !joined && r[0] > 0 && r[0] <= 2 && r[1] >= 5) {
      for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) {
        const near = G.get(cellKey(gx, gz));
        for (let k = 0; near && k < near.length; k += 2) {
          const b = near[k], j = near[k + 1];
          const q = A[b]; if (q[0] !== 0 || b === a) continue;
          const p = segProj(x, z, q[j], q[j + 1], q[j + 2], q[j + 3], projection), L = Msqrt(p[4]), dx = q[j + 2] - q[j], dz = q[j + 3] - q[j + 1];
          if (p[3] < Mmin(bd2 ?? 1e9, (q[1] / 2 + 14) ** 2) && p[0] * L > 3 && (1 - p[0]) * L > 3 && Mabs(ux * dx + uz * dz) > 0.7*ul*L) { bd2 = p[3]; best = [b, j, p[0], p[1], p[2]]; }
        }
      }
      bd2 = null;
      if (best) { rj++; r[e] = best[3]; r[e + 1] = best[4]; (ins[best[0]] ||= []).push([best[1], best[2], best[3], best[4]]); }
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
      // A projected arm may differ by one rounding bit from the same
      // intersection. The ring already has that stop. A second copy
      // leaves the arm's first or last tangent at (0, 0) in Float32.
      const arm = P.ring ? Q : Q.ring ? P : null;
      if (arm && (Mhypot(arm[2] - x, arm[3] - z) < .2 ||
          Mhypot(arm.at(-2) - x, arm.at(-1) - z) < .2)) continue;
      (ins[a] ||= []).push([j, t, x, z]); (ins[b] ||= []).push([m, u, x, z]);
    }
  }
  noderizeWays.rampJoins = rj; noderizeWays.crossSkips = xr;
  return [A.map((r, a) => {
    const hits = ins[a];
    if (!hits) return r;
    hits.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const o = r.slice(0, 4);
    if (r.ring) { o.ring = r.ring; o.ringStops = new Set(); }
    let n = 0;
    for (let j = 2; j + 3 < r.length; j += 2) {
      for (; n < hits.length && hits[n][0] === j; n++) {
        const x = hits[n][2], z = hits[n][3];
        if (r.ring) {
          // Join at existing vertices too, without a zero-length direction.
          if (Mhypot(x - o.at(-2), z - o.at(-1)) < .2) { o.ringStops.add(o.length - 2); continue; }
          o.ringStops.add(o.length);
          if (Mhypot(x - r[j + 2], z - r[j + 3]) < .2) continue;
        }
        o.push(x,z);
      }
      o.push(r[j + 2], r[j + 3]);
    }
    if (!o.ring || !o.ringStops.size) return o;
    // Cut a circle at an actual arm. Keep every point of the loop,
    // including pieces between two arms that share one graph node.
    const end = o.length - 2;
    const first = o.ringStops.has(end) ? 2 : o.ringStops.values().next().value;
    const loop = first === 2 ? o : [o[0], o[1], ...o.slice(first, -2), ...o.slice(2, first + 2)];
    loop.ring = o.ring; loop.circle = r.circle;
    const stops = new Set([2]);
    let last = first;
    for (const i of o.ringStops) {
      if (Mhypot(o[i]-o[first],o[i+1]-o[first+1]) < 1.5 || Mhypot(o[i]-o[last],o[i+1]-o[last+1]) < 1.5) continue;
      stops.add(i-first+2); last = i;
    }
    loop.ringStops = stops;
    return loop;
  }), O];
}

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

// [BLDG-B] Estimated stops on main roads with no stop data (lead request: city buses in the mid-size cities; the stop tiles public/korea/bs_*
// come from OSM via Overture and are thin in some cities: within 1.5 km of the centre Andong 8 stops (one 8-stop route, 5 % of the main
// road length on a route), Gimhae 26, Jeonju 36, against Jinju 128 and Suwon 116). On regional main roads (c1, c2, EST_MIN_W m or wider,
// edges of EST_MIN_L m or more) a stop at the middle of an edge on its right kerb (half width + EST_KERB m out, facing along the edge) where
// no stop in the data stands within EST_GAP m and no estimated stop within EST_SPACE m (Korean city stops are commonly 400 to 500 m apart;
// ESTIMATED). Both directions of a two-way road get their own (right-hand traffic), so they come in pairs as real stops do. No names (the
// route planner calls them 정류소), not in any data set: est 1. Returns stops in the shape of scene.userData.xs ({ name, x, z, tx, tz, est, k };
// k 2: public/props/rural-stops.js fits a slim shelter, else a sign pole; eid: the edge it stands by). After planRegionalBuses keep only
// estRouted(graph, stops): those whose edge got a stop point on a planned route (a stop with no neighbour within 700 m is on no route).
// Only where the data is thin: fewer than EST_THIN data stops in the set (stops within 1.5 km of the player, korea-stops.js); with more
// the data routes stand as they are (everywhere it reshaped the routes of well covered cities: Gwangju Geumnam-ro, Ilsan, Seomyeon).
export const EST_MIN_W = 12, EST_MIN_L = 60, EST_KERB = 1.8, EST_GAP = 300, EST_SPACE = 450, EST_THIN = 45;
export function estArterialStops(graph, e0, xs) {
  if (!xs || xs.length >= EST_THIN) return [];
  const { edges } = graph, out = [], G = new Map(), C = 500, key = (x, z) => Mfloor(x / C) * 100003 + Mfloor(z / C);
  const add = (L, s) => { const k = key(s.x, s.z); let l = L.get(k); if (!l) L.set(k, l = []); l.push(s); };
  const near = (L, x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of L.get(key(x + i * C, z + j * C)) || []) if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return true; return false; };
  for (const s of xs || []) add(G, s);
  const E = new Map();
  for (let i = e0; i < edges.length; i++) {
    const e = edges[i];
    if (e.dead || !e.kr || !(e.c >= 1 && e.c <= 2) || e.w < EST_MIN_W || e.L < EST_MIN_L || e.bridge || e.jr) continue;
    // the point at half length along the polyline, and the direction there
    const P = e.pts, h = e.L / 2;
    let j = 0; while (j + 1 < e.cumLen.length - 1 && e.cumLen[j + 1] < h) j++;
    const ax = P[j * 2], az = P[j * 2 + 1], bx = P[j * 2 + 2], bz = P[j * 2 + 3], sl = Mhypot(bx - ax, bz - az) || 1, t = (h - e.cumLen[j]) / sl;
    const ux = (bx - ax) / sl, uz = (bz - az) / sl, o = e.w / 2 + EST_KERB;
    // right of the direction of travel: (-uz, ux) as the planner's side test ((x - P) . (-dz, dx) > 0)
    const x = ax + (bx - ax) * t - uz * o, z = az + (bz - az) * t + ux * o;
    if (near(G, x, z, EST_GAP) || near(E, x, z, EST_SPACE)) continue;
    const s = { name: '', x, z, tx: ux, tz: uz, est: 1, k: 2, eid: i };
    add(E, s); out.push(s);
  }
  return out;
}
export const estRouted = (graph, stops) => stops.filter(s => { const e = graph.edges[s.eid]; return !!e && e.b && e.stopS > 0; });

// Reject short roads and roads too far from any stop before projecting
// polylines. A point on a bent road is at most half the path length from
// the midpoint of its endpoints. Keep the original cell and edge order
// for equally close stops on overlapping carriageways.
// e1: only edges below this id. st.tx, st.tz: the way the road runs at the stop, when known (a stop between two carriageways, or on a
// two-way street, belongs to the edge going that way). extra(e): metres added to the distance of a road less likely to carry buses,
// Infinity for one no bus can use. st.free: take the stop on either side of the line (a median stop, or a wide road), but only on a road
// running within 60 degrees of tx, tz. wide: metres to search, for a terminal set back from the road.
export function snapStop(st, edges, edgeBuckets, e0, e1 = Infinity, extra = null, wide = 20, reaches) {
  const x = st.x, z = st.z, gx = Mfloor(x/250), gz = Mfloor(z/250);
  let be, bd = extra ? Infinity : 400, bs;
  for (let u = gx-1; u <= gx+1; u++) for (let v = gz-1; v <= gz+1; v++) {
    const ids = edgeBuckets.get(cellKey(u,v));
    if (!ids) continue;
    // Each road midpoint lies within 125 m of the bucket centre on both axes.
    // Reuse the longest reach from the first visit to reject the whole bucket.
    // Equality must still visit the edges, in their original order.
    const bound = reaches?.get(ids);
    if (bound !== undefined && (Mabs(x - (u*250+125)) > bound || Mabs(z - (v*250+125)) > bound)) continue;
    let longest = 0;
    for (let i=0; i<ids.length; i++) {
      const id = ids[i];
      if (id < e0 || id >= e1) continue;
      const e = edges[id];
      const reach = e.L*.5+wide;
      if (reaches && bound === undefined && reach > longest) longest = reach;
      if (Mabs(x-e.mx)>reach || Mabs(z-e.mz)>reach || e.L<25 || e.dead) continue;
      const radius = wide>20 ? wide : Mmin(20,e.w*.5+9);
      const P = e.pts;
      for (let j=0; j+3<P.length; j+=2) {
        const ax = P[j], az = P[j+1], dx = P[j+2]-ax, dz = P[j+3]-az;
        if (e1 < Infinity && dx*st.tx + dz*st.tz < 0) continue;
        const sx = x-ax, sz = z-az;
        if (st.free ? !st.any && dx*st.tx + dz*st.tz < .5*Mhypot(dx,dz) : sz*dx <= sx*dz) continue;
        // Only the winning segment needs a distance along the road. Avoid
        // a five-element projection result for every candidate segment.
        const length2 = dx*dx + dz*dz;
        const t = length2 ? Mmax(0, Mmin(1, (sx*dx + sz*dz) / length2)) : 0;
        const d2 = (x - (ax + dx*t)) ** 2 + (z - (az + dz*t)) ** 2;
        if (!(d2 < radius*radius)) continue;
        const far = extra ? (Msqrt(d2) + extra(e))**2 : d2;
        if (far < bd) {
          bd = far; be = e; bs = e.cumLen[j>>1] + t*Msqrt(length2);
        }
      }
    }
    if (reaches && bound === undefined) reaches.set(ids, 125 + longest);
  }
  return be && [be,bs];
}

// A consistent lower bound preserves directed shortest paths. Scheduled
// routes and all-destination searches use plain Dijkstra (scale zero).
function remaining(nodes, id, goal, scale, euclidean) {
  const p = nodes[id], dx = p[0]-goal[0], dz = p[1]-goal[1];
  return (euclidean ? Msqrt(dx*dx + dz*dz) : Mmax(Mabs(dx), Mabs(dz))) * scale;
}

export function busPath(a, b, heap, rejoin = false) {
  const cap = heap.cap || 4000, { seen, dist, prev, costs, ids, base, edges, nodes, e0 } = heap;
  if (a === b) return [];
  const stamp = ++heap.stamp;
  // Older callers supply a bound for the maximum coordinate difference,
  // which may not be safe for the longer Euclidean distance.
  const goal = nodes[b.u], euclidean = !!heap.estimate;
  const scale = goal && (euclidean ? heap.estimate : heap.distanceScale);
  seen[a.v - base] = stamp; dist[a.v - base] = 0;
  let count = 1;
  costs[0] = 0; ids[0] = a.v;
  while (count) {
    const priority = costs[0], u = ids[0], d = dist[u - base];
    if (u === b.u) {
      const o = [];
      for (let n = u; n !== a.v; ) { const e = edges[prev[n - base]]; o.push(e); n = e.u; }
      return o.reverse();
    }
    const last = costs[--count], idLast = ids[count];
    let i = 0;
    while (2 * i + 1 < count) {
      let child = 2 * i + 1;
      if (child + 1 < count && costs[child + 1] < costs[child]) child++;
      if (last <= costs[child]) break;
      costs[i] = costs[child]; ids[i] = ids[child]; i = child;
    }
    costs[i] = last; ids[i] = idLast;
    if (priority > d + (scale ? remaining(nodes, u, goal, scale, euclidean) : 0)) continue;
    const next = nodes[u]?.[3];
    if (!next) continue;
    for (let k = 0; k < next.length; k++) {
      const id = next[k];
      const e = edges[id]; if (!e || e.dead || id < e0) continue;
      if (rejoin && (e.cf || u === a.v && e.v === a.u)) continue;
      const nd = d + e.L * (e.c >= 4 ? 1.6 : 1), v = e.v - base;
      if (nd > cap || seen[v] === stamp && nd >= dist[v]) continue;
      const score = scale ? nd + remaining(nodes, e.v, goal, scale, euclidean) : nd;
      if (score > cap) continue;
      seen[v] = stamp; dist[v] = nd; prev[v] = id;
      let j = count++;
      while (j) {
        const parent = (j - 1) >> 1;
        if (costs[parent] <= score) break;
        costs[j] = costs[parent]; ids[j] = ids[parent]; j = parent;
      }
      costs[j] = score; ids[j] = e.v;
    }
  }
  return null;
}

// Vehicles without an exact match use the usual 5 m, same-heading
// projection onto rebuilt regional roads. Search neighbouring cells
// only. Match first, then update progress once, without a tuple per
// segment on each vehicle's search. any: a bus on its real route finds its way back from any road (bus-service.js back)
export function remapRoad(graph, start, a, any) {
  // A wide outer lane can fall outside the search radius or project onto
  // a parallel road. Reuse the exact directed path and its arc length first.
  const same = a.edge?.dead && sameRoad(a.edge, graph, start);
  if (same && (!a.isBus || same.b || any)) {
    // Stacked roads can share a plan view. Check the height profile too.
    const ys = a.edge.ys, next = same.ys;
    if (ys === next || ys && next && ys.length === next.length && ys.every((y,i) => y === next[i])) return same;
  }
  const { edges, edgeBuckets } = graph;
  const m = a.motion, x = m[4], z = m[6];
  let best, dist = 25, at;
  eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
    if (id < start) return;
    const edge = edges[id], p = edge.pts;
    // Every point lies within half the path length of the midpoint
    // of its two endpoints, including on bends.
    const r = edge.L * .5 + 5;
    if (Mabs(x - edge.mx) > r || Mabs(z - edge.mz) > r) return;
    for (let j = 0; j + 3 < p.length; j += 2) {
      const dx = p[j+2] - p[j], dz = p[j+3] - p[j+1], l2 = dx*dx + dz*dz;
      const dot = dx*m[7] + dz*m[8];
      if (!(dot > 0 && dot > .7 * Msqrt(l2))) continue;
      const t = Mmax(0, Mmin(1, ((x-p[j])*dx + (z-p[j+1])*dz) / l2));
      const d2 = (x - (p[j] + dx*t))**2 + (z - (p[j+1] + dz*t))**2;
      if (!(d2 < dist)) continue;
      dist = d2; best = edge; at = edge.cumLen[j >> 1] + t * Msqrt(l2);
    }
  });
  if (!best || a.isBus && !best.b && !any) return;
  m[0] = at;
  return best;
}

// A bus can miss its turn for lane reasons. A rebuild can then leave
// the rider on a road no new line uses, more than 5 m from its centre.
// Reuse only an identical directed road, never the recycled edge id.
// Geometry, lane, progress and doors stay put. No extra service is spawned.
function sameRoad(old, graph, e0) {
  const ids = graph.edgeBuckets.get(cellKey(Mfloor(old.mx / 250), Mfloor(old.mz / 250)));
  if (ids) for (const id of ids) {
    const e = graph.edges[id];
    if (id >= e0 && !e.dead && e.w === old.w && e.c === old.c && !!e.ow === !!old.ow &&
        e.pts.length === old.pts.length && e.pts.every((x,i) => x === old.pts[i])) return e;
  }
}

function reconnectRide(a, graph, heap, routes) {
  const from = sameRoad(a.edge, graph, heap.e0);
  if (!from) return;
  a.edge = from;
  a.nf = a.nx = a.n2 = a.n2e = a.rc = null;
  a.turn = 0;
  // A service already planned on this edge is handled by rebindBus.
  if (from.b || !a.kro?.seq?.length) return;
  const old = a.kro, loop = old.loop | 0;
  const seq = old.seq.map(e => sameRoad(e, graph, heap.e0));
  const current = seq[a.kri] === from ? a.kri : seq.indexOf(from);
  if (current >= 0 && seq.every((e,i) => e && e.v === (seq[i+1] || seq[loop])?.u)) {
    a.kro = { ...old, seq };
    return;
  }
  // Preserve the uninterrupted part up to the next shared stop. If a
  // turn was missed, make one bounded search to recover that stop.
  let i = current >= 0 ? current : Mmax(-1, a.kri ?? -1);
  let path = current >= 0 ? [from] : null;
  for (let n = 0; n < seq.length; n++) {
    if (++i >= seq.length) i = loop;
    const dest = seq[i];
    if (dest === from) return;
    if (path && path.at(-1).v !== dest?.u) path = null;
    const route = dest?.b && routes[dest.rt];
    if (!route || !(dest.stopS > 0) || dest.sn !== old.seq[i].sn) {
      path?.push(dest);
      continue;
    }
    if (!path) {
      const leg = busPath(from, dest, heap, true);
      if (!leg || (leg[0] || dest).v === from.u) return;
      path = [from, ...leg];
    }
    // The connector is private to this bus. Start the continuing
    // service at the shared call, preserving its loop or one-way lead.
    const j = route.seq.indexOf(dest), start = route.loop | 0;
    if (j < 0) return;
    const tail = route.seq.slice(j);
    if (j > start) tail.push(...route.seq.slice(start,j));
    a.kro = { ...old, seq: path.concat(tail), loop: path.length + Mmax(0, start - j) };
    return;
  }
}

// The bus starts its dwell within 1.8 m of the stop. Compare the two
// legal positions using the front door at the latest dwell. If the
// downstream stop wins here, braking earlier can only improve it.
const doorLead = (GATES[0][0] + GATES[0][1]) / 2;
const splitStop = (18 - 7) / 2 + doorLead;

export function planRegionalBuses(graph, e0, xs, ride) {
  const { edges, nodes, edgeBuckets } = graph, routes = [], out = { routes, stops: 0, edges: 0 };
  let base = nodes.length, estimate = 1;
  for (let i = e0; i < edges.length; i++) {
    const e = edges[i], to = e.v;
    base = Mmin(base, e.u, to);
    // Even without a split stop, bound the distance on the initial pass.
    // A moved junction may make a segment shorter than its endpoint span.
    if (!e.dead && xs?.length && estimate) {
      const u = nodes[e.u], v = nodes[to];
      const dx = u[0]-v[0], dz = u[1]-v[1], d2 = dx*dx + dz*dz;
      if (!Number.isFinite(d2)) estimate = 0;
      else if (d2 > 0) estimate = Mmin(estimate, e.L*e.L/d2);
    }
    // Only routed edges need next-stop tables. Avoid extending the other
    // thousands of street objects on every near-chunk graph rebuild.
    if (e.b || e.nbs) { e.b = false; e.rt = -1; e.nbs = null; }
    if (e.stopS !== -1) { e.stopS = -1; e.sn = ''; }
  }
  if (!xs?.length) return out;
  const size = nodes.length - base, dist = new Float64Array(size), prev = new Int32Array(size);
  const seen = new Uint32Array(size), costs = new Float64Array(edges.length-e0+1), ids = new Int32Array(costs.length);
  // Bound each visited bucket for this plan only. Rebuilds can replace its roads.
  const reaches = new Map();
  // Before routing, reuse the empty predecessor and heap buffers for
  // incoming roads. Index the regional slice at most once, only if a
  // platform lies near a segment start. Later searches read only entries
  // written under their own visit stamp or within the current heap size.
  let indexed = false;
  function approach(edge) {
    if (!indexed) {
      for (let i = e0; i < edges.length; i++) {
        const q = edges[i];
        if (q.dead) continue;
        const slot = q.v - base, link = i - e0 + 1;
        ids[link] = prev[slot];
        prev[slot] = link;
      }
      indexed = true;
    }
    let only = null;
    for (let link = prev[edge.u - base]; link; link = ids[link]) {
      const q = edges[e0 + link - 1];
      if (q.u === edge.v) continue;
      if (only) return null;
      only = q;
    }
    return only;
  }
  const S = [];
  // Reuse the duplicate-stop check as the boarding lookup. Only this plan
  // knows which approach road owns a surveyed platform. Never retain edges
  // or invent a fare district for synthetic arterial stops.
  const snap = out.fareStops = new WeakMap();
  for (const st of xs) {
    const match = snapStop(st, edges, edgeBuckets, e0, Infinity, null, 20, reaches);
    if (!match || snap.has(match[0])) continue;
    let [be,bs] = match;
    // A 1.4 m offset in Busan Seomyeon fits the road behind. At 17 m
    // moving back would put the door over 19 m short of the shelter.
    if (bs < splitStop) {
      const out = nodes[be.u]?.[3] || [];
      const p = approach(be);
      if (p && p.L >= 25 && !snap.has(p) && out.every(id => id === be.id || edges[id].v === p.u) && p.dx1*be.dx0 + p.dz1*be.dz0 > .9) { bs = p.L; be = p; }
    }
    snap.set(be, st.est ? null : st.regionalStop ?? st);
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
  // Shortest directed path a.v -> b.u (binary heap, capped at 4 km: at 2 km Seomyeon left 8 central arterial stops off every route)
  // Reuse the regional slice across legs. Stamps avoid clearing maps per search, and the
  // heap stores numbers in parallel so relaxing a road does not allocate a pair.
  const heap = { seen, dist, prev, costs, ids, base, edges, nodes, e0, stamp: 0, estimate: Msqrt(estimate) * .999999 };
  const path = (a,b) => busPath(a,b,heap);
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
    seq.forEach((e, i) => { if (!e.b) { out.edges++; e.b = true; e.rt = k; } (e.nbs ||= {})[k] ??= seq[(i + 1) % seq.length]; });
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
  if (ride?.edge?.dead && ride.edge.kr && !ride.hw) reconnectRide(ride, graph, heap, routes);
  return out;
}

// [BLDG-A] V38 player-facing label of a route (day) or its night run: { no, name } without the estimate words (routes from older plans fall back
// to stripping them); nightLine above stays the data label
export const routeShow = r => (r ? { no: r.showNo ?? String(r.no ?? '').replace(/^추정 ?/, ''), name: r.showName ?? String(r.name ?? '').replace(/ ?\(추정\)$/, '') } : { no: '', name: '' });
export const nightShow = r => { const s = routeShow(r); return r ? { no: 'N' + s.no, name: '심야 ' + s.name } : s; };

// [BLDG-B] Regional bus stops: dwell and doors (estimated, no real dwell data). A regional bus calling at a stop stands 8 to 14 s
// (Seoul buses too: a 3 s call is too short for anyone to get on; boarding about 2.6 s and alighting 1.4 s a
// person, 성명언 외 2014 대한교통학회지 32(2), 106 boarding and 73 alighting groups); busDoors draws the two kerb-side doorways (front and middle, right side in Korea's right-hand traffic) of
// buses standing at a stop as dark openings that open over 0.7 s and close over the last 0.7 s. One instanced mesh, made on
// first use; the traffic manager calls it every frame (agents null hides it).
// a coach (ag.hw) at its terminal stands 20 to 30 s
// [BLDG-A] V36: on night service (nightBus below) a city bus stands 5 to 7 s: few riders (the street crowd is about 4 % of its peak after 23:00,
// regional-crowd.js PED_SHARE), and the driver still waits for anyone walking up (regional-crowd.js WAIT_HOLDBUS)
export const busDwell = (ag, e) => (ag._dw = ag.hw ? 20 + (((e.krSeed ?? e.id) * 13 + ag.slot * 7) % 11) : NB ? 5 + (((e.krSeed ?? e.id) * 31 + ag.slot * 17) % 3) : 8 + (((e.krSeed ?? e.id) * 31 + ag.slot * 17) % 7));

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
// to 05:00 the night service above). BUS_SHARE[h]: share of the regional city bus agents out in hour h.
// FIRST_BUS: no day bus before it (05:00 to 05:30 none). The traffic manager switches the rest off (they
// leave when out of sight, as on night service), and the line's shown headway is its planned headway over the share.
export const FIRST_BUS = 5.5;
export const BUS_SHARE = [0, 0, 0, 0, 0, 0.5, 0.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.5, 0];
// Choose which trips to finish only when the quota changes. A bus in view
// or carrying the player keeps its trip in preference to a distant one.
// Leave rendering indices, routes and the order of the agent pool intact.
export function setDayRoster(fleet, count, rider, nearby) {
  const priority = a => a === rider ? 3 : !a.active ? 0 : nearby(a) ? 2 : 1;
  const order = count && count < fleet.length
    ? fleet.slice().sort((a,b) => priority(b) - priority(a) || a.bi - b.bi)
    : fleet;
  for (let i=0; i<order.length; i++) order[i].dayOff = i >= count;
}

// Weekend and holiday timetables: Korean city bus companies run fewer buses on Saturdays and fewer still on Sundays and public holidays
// (the usual 'weekend reduced service', 휴일 감차). BUS_WE: the share of the weekday day service, ESTIMATED (no regional timetables
// in the repo): Saturday 0.9, Sunday and holidays 0.8. wd: weekday (0 Sunday .. 6 Saturday, weekdayNow(); holidays come as 0 or 6).
export const BUS_WE = { 6: 0.9, 0: 0.8 };
// share of the day fleet out at hour h (0 on night service hours and before FIRST_BUS); without wd the weekday service, as before
export const busShare = (h, wd) => { const a = ((h % 24) + 24) % 24; return a < FIRST_BUS || a >= NIGHT_BUS_H[0] ? 0 : BUS_SHARE[Math.floor(a)] * (BUS_WE[wd] ?? 1); };
// day buses out of n at hour h (at least 1 while the day service runs). k: 자리 몫(placeK, 시골일수록 작다): 농어촌 버스는 도시 버스보다
//   훨씬 드물게 온다(군 지역 노선은 한두 시간에 한 대도 흔함). 같은 몫으로 줄이고 보이는 배차도 늘린다(HW_MAX 분까지, 추정)
export const HW_MAX = 180;
export const busesOut = (n, h, wd, k = 1) => { const s = busShare(h, wd); return s > 0 ? Math.max(1, Math.round(n * s * k)) : 0; };
// shown headway (minutes) of a route with planned headway hw at hour h
export const busHeadway = (hw, h, wd, k = 1) => { const s = busShare(h, wd) * k; return s > 0 ? Math.min(Math.max(hw, HW_MAX), Math.round(hw / s)) : hw; };
let NB = false;
export const nightBus = h => (NB = h >= NIGHT_BUS_H[0] || h < NIGHT_BUS_H[1]);
// Night lines are the trunk lines through the centre the routes were planned around (x, z, the player then): a line running within
// NIGHT_NEAR m of it comes first. Without this the three longest lines of Daegu all ran 770 m or more from Dongseong-ro once the
// regional carriageways became one-way, beyond where a bus may start (BUS_RK), and no night bus came at 02:00 (estimate).
export const NIGHT_NEAR = 600;
export function nightRoutes(routes, x, z) {
  const near = r => x == null || !r.seq ? 0 : r.seq.some(e => Math.hypot(e.mx - x, e.mz - z) < NIGHT_NEAR) ? 1 : 0;
  const o = routes.map((r, i) => [i, r.est === 1 ? 1 : 0, r.n, r.seq?.length || 0, near(r)]).sort((a, b) => b[4] - a[4] || b[1] - a[1] || b[2] - a[2] || b[3] - a[3] || a[0] - b[0]);
  return new Set(o.slice(0, NIGHT_BUS_ROUTES).map(r => r[0]));
}
export const nightLine = r => (r ? { no: r.est === 1 ? 'N' + r.no : '심야 ' + r.no, name: '심야 ' + r.name } : { no: '', name: '' });
let doorIM = null;
// doorway from the floor line (0.45 m; the side skirt ends 0.30 to 0.34 m up) to 2.3 m, 1.2 cm thick, its centre 0.8 cm outside the flank of
// the shuttle model both share (|x| 1.25 m bus, 1.24 m coach; gpu-a 1211-f: a 6 cm thick board 3 cm out, down to 0.35 m, read as a plank)
const DOOR_H = 1.85, DOOR_Y = 0.45, DOOR_W = 1.1, DOOR_OPEN = 0.7, DOOR_T = 0.012, FLANK_BUS = 1.25, FLANK_COACH = 1.24;
export function busDoors(T, scene, agents, now = Infinity, inside = null) { // inside: the bus the player is in, drawn by ./bus-cabin.js
  if (!agents) { if (doorIM) doorIM.count = 0; return; }
  if (!doorIM) {
    doorIM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0x16191d }), 64);
    doorIM.name = 'regional-bus-doors'; doorIM.frustumCulled = false; doorIM.count = 0; scene?.add(doorIM);
  }
  const M = doorIM._m ||= new T.Matrix4(), A = doorIM._a ||= new Array(16);
  let n = 0;
  for (const a of agents) {
    const m = a.motion;
    if (!(a.isBus || a.hw) || a === inside || !a.active || !(m[2] > 0) || !a._dw || a._leaf || n + 2 > 64) continue; // _leaf: 가까운 버스는 bus-doors.js가 문짝을 접는다
    // A passenger can flag a bus as the doors are closing. The driver
    // keeps them open without restarting the scheduled boarding clock.
    const left = a.waitUntil > now ? Mmax(m[2], a.waitUntil - now) : m[2];
    const f = Mmin(1, (a._dw - m[2]) / DOOR_OPEN, left / DOOR_OPEN);
    if (f <= 0.02) continue;
    // forward (m[7], m[8]) = (sin yaw, cos yaw), right of travel (-cos, sin); box: x across the bus, y up, z along it
    const fx = m[7], fz = m[8], rx = -fz, rz = fx, hw = (a.kind === 'coach' ? FLANK_COACH : FLANK_BUS) + 0.008, F = formOf(a), H = F ? F.top - DOOR_Y : DOOR_H;
    // a coach has one door, ahead of the front axle
    for (const g of oneDoor(a) ? [0] : [0, 1]) {
      const o = gateZ(a, g), w = (F ? F.gates[g][1] - F.gates[g][0] : DOOR_W) * f;
      A.splice(0, 16, fz * DOOR_T, 0, -fx * DOOR_T, 0, 0, H, 0, 0, fx * w, 0, fz * w, 0, m[4] + fx * o + rx * hw, m[5] + DOOR_Y + H / 2, m[6] + fz * o + rz * hw, 1);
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
  const search = (n0, fwd, goal, cap = 4000, coachRoad = false) => {
    const dist = new Map([[n0, 0]]), prev = new Map(), H = [[0, n0]];
    while (H.length) {
      let [d, u] = H[0]; const last = H.pop();
      if (H.length) { H[0] = last; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } }
      if (d > dist.get(u) || d > cap) continue;
      for (const id of fwd ? nodes[u]?.[3] || [] : inc.get(u) || []) {
        if (!live(id)) continue;
        const e = edges[id], w = fwd ? e.v : e.u;
        // A two-way lane only wide enough for one car can be the
        // shortest route on foot. Keep coaches on the wider approaches.
        if (coachRoad && (e.c >= 4 || e.w < (e.ow ? 3 : 5.5))) continue;
        if (goal(e,prev.get(u),fwd)) { const o = [e]; for (let n = u; n !== n0; ) { const pe = prev.get(n); o.push(pe); n = fwd ? pe.u : pe.v; } return fwd ? o.reverse() : o; }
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
    // A short service street beside the motorway is not an interchange.
    // Prefer an arterial connection in the direction the coach can take.
    const viaRamp=(e,r,fwd)=>!e.c && r && r.c>0 && r.c<=2 &&
      (fwd?r.dx1*e.dx0+r.dz1*e.dz0:e.dx1*r.dx0+e.dz1*r.dz0)>.45;
    let T = null, ts = 0, o1 = null, i1 = null, via = false, why = 'no stop edge';
    for (const [, e, s] of wide ? C.slice(0, 6) : C.slice(0, 1)) {
      // miss: why a terminal got no loop (no stop edge within reach, or no way in / out)
      if (e.ts > 0) { why = 'shared'; continue; }
      let a = search(e.v, 1, viaRamp, 4000, true) || search(e.v, 1, viaRamp) || search(e.v, 1, isX);
      let b = search(e.u, 0, viaRamp, 4000, true) || search(e.u, 0, viaRamp) || search(e.u, 0, isX);
      const v = !!(a && b);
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
// 날씨와 택시: 서울 택시 리포트(서울시, 2021) 비 오는 날 택시 이용 평일 -6.2%, 주말 -8.6%, 운행 택시 평일 -2.1%, 주말 -4.1%;
// 폭염 이용 평일 +0.3%, 주말 +4.3%. 서울 수치를 지방에 그대로 씀(추정). d: 승차장 손님 배율(손님 사이 간격을 나눔), s: 다니는 택시 몫
// 폭염은 실황 6~9월 그날 최고 33도 이상(metroWx와 같은 어림)
export const TAXI_WX = { rain: { d: [0.938, 0.914], s: [0.979, 0.959] }, heat: { d: [1.003, 1.043] } };
export function taxiWx(wd = weekday(), W = globalThis.__game?.weather, h = 12, mon = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1) { // 달은 한국 시각(브라우저 시간대 아님)
  const i = wd === 0 || wd === 6 ? 1 : 0, o = { d: 1, s: 1 }, L = W?.liveData;
  if (W?.mode === 'rain') { o.d = TAXI_WX.rain.d[i]; o.s = TAXI_WX.rain.s[i]; }
  if ((W?.liveOn || W?.climOn) && mon >= 6 && mon <= 9 && Number.isFinite(L?.tempC) && L.tempC + 4.2 - 4.2 * Math.cos(((h - 15) / 24) * 2 * Math.PI) >= 33) o.d *= TAXI_WX.heat.d[i];
  return o;
}
// 연말 심야 택시: 서울 심야(22~02시) 택시 영업 건수 2024년 11월 46,160건 -> 12월 50,838건(+10.1%, 서울시 연말 심야 교통대책 2025-12).
//   운행 대수는 거의 같아서(23,105 -> 23,423대) 승차장 손님만 늘림. 지방도 같은 비(추정). 요일을 고정한 점검(__game.weekday)에서는 __game.month가 12일 때만
export const DEC_TAXI = 1.101;
export const decTaxi = (h, g = globalThis.__game, t = Date.now()) => (g?.weekday != null ? g.month === 12 : new Date(t + 9 * 36e5).getUTCMonth() === 11) && (h >= 22 || h < 2) ? DEC_TAXI : 1;
// gap to the next fare: 40 to 90 s, with boost b (0 to 1) down to 6 to 14 s; d: the weather's fare factor (taxiWx)
const rankGap = (b, u, d = 1) => ((40 + u * 50) * (1 - b) + (4 + u * 6) * b) / d;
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
    const dW = taxiWx(undefined, undefined, nightH === nightH ? nightH : 12).d * decTaxi(nightH === nightH ? nightH : 12);
    for (const r of ranks) {
      const S = state.get(r.key), H = slots[r.mem[0]], T0 = slots[r.mem.at(-1)], B = Math.max(kxS?.length ? rankBoost(H.x, H.z, kxS, pn) : 0, NIGHT_RANK * (nightAt(H.x, H.z).wn || 0), demandAt(H.x, H.z).rank);
      if (!S.next) S.next = now + 20 + rh(H.x, H.z) * 50;
      // a train just came in: a long wait for the next fare is cut short
      if (B > 0 && S.ph === 0 && S.next > now + rankGap(B, 1, dW)) S.next = now + rankGap(B, rh(H.x + now, H.z), dW);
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
        if (parked || now > S.t + 40 * (1 - B * .8) && !c && ctx.unseen(T0.x, T0.z)) { S.cap = null; S.ph = 0; S.next = now + rankGap(B, rh(H.x + now, H.z), dW); stats.joins++; dirty = true; }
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
// 서울 시내버스 밤 운행 몫(서울 교통 지도의 버스 차들, 지방은 busesOut이 따로 맡음): 일반 노선은 첫차 4시대, 막차가 0시~1시 무렵 끝나고,
// 1시~4시에는 심야버스(올빼미, 14개 노선 140대: 서울시 교통 누리집)만 다님. 서울 시내버스 약 7,400대에 견주면 약 2%. 막차, 첫차 무렵의
// 비탈(23시 0.6, 0시 0.35, 5시 0.7, 6시 1)은 추정
export const SEOUL_BUS_NIGHT = [[0, 0.35], [1, 0.02], [4, 0.02], [5, 0.7], [6, 1], [23, 1], [23.5, 0.6], [24, 0.35]];
// 연말 막차 연장(서울시 연말 심야 교통대책, 2025-12-15~31 월~토, 공휴일 빼고): 홍대입구, 강남역 등 11곳을 지나는 87개 노선 1,931대가
//   새벽 1시까지 -> 0~1시에 버스 YE_SHARE(1,931 / 7,400 = 0.26)는 다님. 해마다 비슷한 날짜로 봄(추정). 요일을 고정한 점검은 __game.yearEnd만
export const YE_BUS = ['1215', '1231'], YE_SHARE = 0.26;
const yearEnd = perDay(t => { const d = t - 2 * 36e5, md = new Date(d + 9 * 36e5).toISOString().slice(5, 10).replace('-', ''); return md >= YE_BUS[0] && md <= YE_BUS[1] && new Date(d + 9 * 36e5).getUTCDay() !== 0 && !holidayOf(d); }, 2 * 36e5); /* 0~2시는 전날 밤 운행 */
export const busYearEnd = (t = Date.now(), g = globalThis.__game) => (g?.weekday != null ? !!g.yearEnd : yearEnd(t));
export const seoulBusShare = (h, ye = busYearEnd()) => {
  if (!Number.isFinite(h)) return 1;
  const x = ((h % 24) + 24) % 24, P = SEOUL_BUS_NIGHT;
  for (let i = 1; i < P.length; i++) if (x < P[i][0]) { const [a, A] = P[i - 1], [b, B] = P[i]; const v = A + (B - A) * (x - a) / (b - a); return ye && x < 1 ? Math.max(v, YE_SHARE) : v; }
  return P[P.length - 1][1];
};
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
// 버스 시간표의 어제, 오늘, 내일 (0 일요일과 공휴일 .. 6 토요일). 자정 앞뒤의 버스는 이웃 날의 시간표를 따른다
const tableDays = perDay(t => [-1, 0, 1].map(d => tableWeekday(t + d * 864e5)));
export const busDays = () => { const w = globalThis.__game?.weekday; return Number.isInteger(w) ? [(w + 6) % 7, w, (w + 1) % 7] : tableDays(); };
export const suneungDay = () => suneungCached();
// [BLDG-B] Seollal and Chuseok (lib/kr-holidays.js lunarPhase: 2 the day itself, 1 the days around it): people leave the big cities for
// their home towns, so city roads are much emptier, Seoul most of all (the capital region empties, the regions gain visitors and lose
// commuters). Multiplier on the road density by [none, around, the day]; ESTIMATED from the usual reports of near empty Seoul roads on
// the holiday (no count data in the repo). Expressway coaches are not scaled.
// [BLDG-B] Wet and snowy roads (Road Traffic Act enforcement rule, article 19): on a road wet from rain, or with snow under 20 mm, the
// speed limit drops by 20/100; heavy rain, snow of 20 mm or more, ice or fog under 100 m visibility make it 50/100. The weather has no
// rainfall or snow depth here, so rain and snow take the 20/100 rule (game weather modes; haze and wind keep the limit). Drivers follow it
// as a cap on the cruising speed; police and pursuits are not scaled.
export const WET_SPEED = { rain: 0.8, snow: 0.8 };
// 같은 조항의 50/100 감속: 폭우, 폭설, 안개 등으로 가시거리 100 m 이내, 눈이 20 mm 이상 쌓인 경우. 실황(app-ext/weather.js liveData
// visM, snowDepthM)이 있고 지금 날씨가 실황 그대로일 때만(live).
// 비 그친 뒤: 실황의 마지막 비(liveData.dryH, 0.2 mm 넘은 시각부터 지난 시간)가 WET_AFTER_H 안이면 길이 아직 젖어 20/100(추정: 노면이
// 마르는 데 걸리는 시간 자료 없음). 노면 결빙: 그 비가 ICE_AFTER_H 안에 내렸고 지금 실제 기온(tempLive)이 0도 이하면 젖은 길이 언다고 보고
// 50/100(추정: 노면 온도 자료 없음, 기온으로 대신). 쌓인 눈은 내리는 중일 때만(도로는 제설하므로 맑은 날 들판 적설은 안 씀)
export const HARD_SPEED = { k: 0.5, visM: 100, snowM: 0.02 }, WET_AFTER_H = 1, ICE_AFTER_H = 3;
// 안개: 법정 50/100(가시거리 100 m 이내) 밖에서도 운전자는 스스로 줄임. 자유로 안개일 측정(김솔람, 임성한 2017, 한국ITS학회논문지
//   16권 4호): 가시거리 500~1,000 m 약 4%, 100~200 m 5~15% 감속. FOG_SPEED [가시거리 m, 배율]; 가시거리를 모르는 짙은 안개(평년 날씨 새벽 안개,
//   실황 코드 45, 48에 가시거리 없음)는 100~200 m 값(추정)
export const FOG_SPEED = [[200, .9], [1000, .96]], FOG_UNKNOWN = .9;
export const fogSpeed = (visM, foggy = false) => { if (visM != null) { for (const [v, k] of FOG_SPEED) if (visM < v) return k; return 1; } return foggy ? FOG_UNKNOWN : 1; };
export const wetSpeed = (mode, live = null, foggy = false) => {
  if (live && (live.visM != null && live.visM < HARD_SPEED.visM || mode === 'snow' && live.snowDepthM >= HARD_SPEED.snowM)) return HARD_SPEED.k;
  const dh = live?.dryH, rained = dh != null && dh >= 0;
  if (rained && dh < ICE_AFTER_H && live.tempLive != null && live.tempLive <= 0) return HARD_SPEED.k;
  return Math.min(WET_SPEED[mode] ?? (rained && dh < WET_AFTER_H ? WET_SPEED.rain : 1), fogSpeed(live?.visM ?? null, foggy));
};
// 다리 위: 아래로 바람이 지나고 땅 열을 못 받아 노면이 먼저 식어, 비 뒤(ICE_AFTER_H 안) 기온이 BRIDGE_ICE_C도 이하면 다리(edge.bridge)만 얼음 길로 50/100
//   (추정: 교량과 토공 노면 온도 차 수치를 못 찾음, 영상 기온에서도 교량 살얼음이 생긴다는 도로 안전 안내를 따름). 다른 길은 wetSpeed 그대로
export const BRIDGE_ICE_C = 2;
export const bridgeSpeed = (mode, live = null, foggy = false) => { const k = wetSpeed(mode, live, foggy), dh = live?.dryH; return dh != null && dh >= 0 && dh < ICE_AFTER_H && live.tempLive != null && live.tempLive <= BRIDGE_ICE_C ? Math.min(k, HARD_SPEED.k) : k; };
// 야간 점멸 신호: 교통량이 적은 밤에는 교차로 신호를 점멸로 돌린다. 경찰청 기준(2019 강화): 0~5시(전에는 23~6시), 4차로 이하,
//   시간당 400대 이하 교차로(경인일보 2024-10: 경기 남부 2,317곳, 북부 450곳). 주도로는 황색 점멸(주의하며 진행), 부도로는 적색 점멸
//   (정지선 앞에서 일시정지한 뒤 진행, 도로교통법 시행규칙 별표 2). 보행 신호등은 꺼짐.
//   flashOn(h): 게임 시각 h가 FLASH_H 안. h가 없으면(시각 모르는 점검) 끔
//   flashLights(edges, lights): 교차로마다 L.fl = 0 점멸 안 함, 1 축 0이 주도로, 2 축 1이 주도로. 닿는 간선 가운데 가장 넓은 폭(일방통행은
//   두 배로 양방향 폭 어림)이 FLASH_W m 이하면 점멸(지방 길 타일 4차로 14.4 m + 여유, 추정; 교차로별 밤 교통량 자료는 없어 폭으로만 고름).
//   대각선 횡단 교차로(SIGNAL_FLAG.DIAGONAL 2, 번화가)는 늘 정상 신호. 주도로는 등급(c)이 낮은(큰 길) 축, 같으면 넓은 축
export const FLASH_H = [0, 5], FLASH_W = 15;
export const flashOn = h => { if (h == null || !Number.isFinite(+h)) return false; const x = ((+h % 24) + 24) % 24; return x >= FLASH_H[0] && x < FLASH_H[1]; };
export function flashLights(edges, lights) {
  const A = new Map();
  for (const e of edges) {
    const L = !e || e.dead || !(e.el >= 0) ? null : lights[e.el];
    if (!L) continue;
    let a = A.get(L); if (!a) A.set(L, a = [9, 9, 0, 0, 0]);
    const w = (e.w || 0) * (e.ow ? 2 : 1), x = e.ea ? 1 : 0;
    a[x] = Math.min(a[x], e.c ?? 9); a[2 + x] = Math.max(a[2 + x], w); a[4] = Math.max(a[4], w);
  }
  // 길 중간 횡단보도 신호(e.ms [s, 신호, 길 축]): 차는 황색 점멸로 지나고 보행등은 꺼짐. 그 길 폭이 FLASH_W 이하일 때(가장 넓은 간선 기준)
  const M = new Map();
  for (const e of edges) if (e && !e.dead && e.ms) for (const q of e.ms) { const L = lights[q[1]]; if (!L || A.has(L)) continue; const m = M.get(L), w = (e.w || 0) * (e.ow ? 2 : 1); M.set(L, m ? [m[0], Math.max(m[1], w)] : [q[2], w]); }
  let n = 0;
  for (const L of lights) {
    const a = A.get(L), m = M.get(L);
    if (L.fx) { n++; continue; } // 실측 점멸등: 밤낮으로 점멸 (signal-survey/fit.js가 축을 정함)
    L.fl = (L[6] ?? 0) & 2 ? 0 : a ? (a[4] > FLASH_W ? 0 : a[0] < a[1] || (a[0] === a[1] && a[2] >= a[3]) ? 1 : 2) : m && m[1] <= FLASH_W ? m[0] + 1 : 0;
    n += L.fl ? 1 : 0;
  }
  return n;
}
// 눈 오는 날 통행량: 고속도로 TCS 1999~2008 겨울 강설일과 비강설일 비교(백승걸 외 2010, 한국ITS학회논문지 9권 4호) 평일 -5.8%,
// 주말 -11.3%. 시내 도로도 같은 비로 씀(추정). 눈 모드(실황 또는 고른 눈)일 때 교통 밀도와 휴게소 방문에 곱함
export const SNOW_ROADS = { wd: 0.942, we: 0.887 };
export const snowRoads = (wd = weekday(), mode = globalThis.__game?.weather?.mode) => mode !== 'snow' ? 1 : wd === 0 || wd === 6 ? SNOW_ROADS.we : SNOW_ROADS.wd;
// 여름 휴가 절정(kr-holidays summerPeak 7/25~8/10) 시내 교통량: 서울시 2018 주간 교통량(만 대) 6월 평균 307에서 8월 1주 286, 2주 292로
//   줄어든 비의 평균 약 0.94(내손안에서울 2019-07-25). 지방 도시도 같은 비(단순화). __game.weekday로 요일을 정한 점검에서는 __game.summer가 있을 때만
export const SUMMER_ROADS = 0.94;
const summerDay = perDay(summerPeak);
export const summerRoads = (now = Date.now(), g = globalThis.__game) => (g?.weekday != null ? !!g.summer : summerDay(now)) ? SUMMER_ROADS : 1;
// 미세먼지 비상저감조치 날 교통량: 서울시 2019-03-02~08 발령 주와 평상 주 비교(104 지점, 내손안에서울 2019-04-03) 평일 -0.8%, 주말 -4.4%.
//   발령 날은 weather liveData.planDay(한국 날짜, 실황 예보나 평년 모형). 지방 도시도 같은 비(단순화). __game.weekday로 고정한 점검은 __game.dustPlan만
export const PLAN_ROADS = { wd: 0.992, we: 0.956 };
const isoDay = perDay(t => new Date(t + 9 * 36e5).toISOString().slice(0, 10));
export const planDay = (now = Date.now(), g = globalThis.__game) => g?.weekday != null ? !!g.dustPlan : g?.weather?.liveData?.planDay === isoDay(now);
export const planRoads = (wd = weekday(), now = Date.now(), g = globalThis.__game) => planDay(now, g) ? (wd === 0 || wd === 6 ? PLAN_ROADS.we : PLAN_ROADS.wd) : 1;
export const LUNAR_ROADS = { seoul: [1, 0.75, 0.55], kr: [1, 0.95, 0.8] };
let lpT = -1e9, lpV = 0;
export const lunarRoads = (kr, now = Date.now()) => { if (Math.abs(now - lpT) > 5e3) { lpT = now; lpV = lunarPhase(now); } return LUNAR_ROADS[kr ? 'kr' : 'seoul'][lpV]; };
// [BLDG-B] Friday and Saturday nights in the regional downtowns (nightlife.js): every taxi agent runs there (the traffic's taxi
// share is max(rushDensity, NIGHT_TAXI x night weight) at the player), and taxi ranks there take fares faster (as after a KTX train,
// boost NIGHT_RANK x weight; [BLDG-B] the Friday and Saturday night weight only, not the weekday evening lift). nightTaxi(x, z, h,
// origin) is called each frame by src/traffic/index.js and keeps the hour for the ranks.
// [BLDG-B] Any night, and round the first and last trains (taxi-demand.js): downtowns 23:00 to 02:00 and stations at 05:00 to 07:00 and
// 23:30 to 01:00 draw taxis too; nightTaxi returns the larger share, ranks take the larger boost (demandAt). The station lists are fetched
// on the first call in a page.
let NL = null, NO = null, nightH = NaN, TD = null;
// [BLDG-B] wn 0 too before the nightlife module is in: the rank boost reads it (NaN there took every rank fare away, korea-ktx-stations)
export const nightAt = (x, z) => (NL ? NL.at(x, z, nightH) : { w: 0, wn: 0, name: null });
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
  // [BLDG-B] evening rush on the big arterials of Ulsan, Changwon and Daejeon (lead request after gpu-a shots-1213-s/t): crossings of
  // the widest roads (22 to 26 m, c1/c2 in the r_ tiles) at Gongeoptap rotary and Samsan (Ulsan), between Changwon Square and
  // Sangnam-dong (Changwon) and Seodaejeon (Daejeon)
  ['Gongeoptap', 35.53274, 129.30948, 350],
  ['Samsan', 35.53929, 129.33938, 350],
  ['Changwon', 35.22636, 128.68223, 350],
  ['Seodaejeon', 36.32247, 127.41252, 350],
];
// [BLDG-B] Arterial congestion in whole cities: in the ARTS city areas the big regional roads (class c1/c2, 14 m or wider) carry the
// weight ART_JW wherever they run (e.jw is the larger of this and the junction zone weight), so at the peaks the traffic on them is
// slower and denser everywhere, not only at the named junctions. Their signal approaches (stop line on the edge, 30 m or longer, e.ja)
// take ART_SPAWN x jamL of the respawns near the player as queue starts, as the junction core approaches do (JAM_SPAWN): standing at
// the tail of the queue in their lane, brake lights on. City centres and radii and both weights are ESTIMATED.
export const ARTS = [
  // [name, lat, lon, radius m]
  ['Ulsan', 35.5450, 129.3250, 6000],
  ['Changwon', 35.2350, 128.6650, 6000],
  ['Daejeon', 36.3450, 127.3950, 7000],
];
// ART_JW 0.7 (was 0.5): with the regional arterials taking more of the daytime respawns (src/traffic/index.js scan, 06:00 to 21:00) the
// noon traffic on them was slower too, and Taehwa-ro at 18:00 was no longer clearly slower (3.5 against 4.3 m/s)
export const ART_JW = 0.7, ART_SPAWN = 0.4, ART_MIN_W = 14;
let AZ = null, AO = null;
// weight of a regional edge of class c and width w with its middle at (x, z): ART_JW in an ARTS city for c1/c2 of ART_MIN_W m or more
export function jamArterial(x, z, c, w, O) {
  if (!(c >= 1 && c <= 2) || !(w >= ART_MIN_W)) return 0;
  if (AO !== O) { AO = O; AZ = ARTS.map(([name, la, lo, r]) => ({ name, x: (lo - O.lon) * O.kx, z: (O.lat - la) * O.kz, r })); }
  for (const A of AZ) if (Mhypot(A.x - x, A.z - z) < A.r) return ART_JW;
  return 0;
}
// the ARTS city the point is in (its number + 1), 0 outside
export function artCity(x, z, O) {
  jamArterial(0, 0, 1, ART_MIN_W, O);
  for (let i = 0; i < AZ.length; i++) if (Mhypot(AZ[i].x - x, AZ[i].z - z) < AZ[i].r) return i + 1;
  return 0;
}
// [BLDG-B] Urban expressway rush (lead request: the Busan urban expressway and Daegu Sincheon-daero at the peaks, any city): the urban
// expressways are wide c1 carriageways (18 m or more in the r_ tiles: Sincheon-daero 26 m) fed by narrow c1 slip roads (10 m or less;
// Sincheon-daero 8 m) that end on them running the same way (isOnRamp). At the peaks (jamLevel over 0.3)
// - an on-ramp lets one car onto the expressway every rampHead(L) s, the head car holding RAMP_STOP m before the merge (the merge
//   squeeze, as a ramp meter does it): the cars behind stand in a queue up the ramp (a ramp with a signal at its end: the signal);
// - RAMP_SPAWN x jamL of the respawns near on-ramps (within RAMP_NEAR m of the player) start at the tail of an on-ramp queue;
// - the on-ramp and the expressway edges into and out of the merge node carry the congestion weight RAMP_JW (slower, tighter gaps,
//   start-up wave as in the junction zones).
// All values ESTIMATED.
export const RAMP_W = 10, RAMP_MAIN_W = 18, RAMP_DOT = 0.5, RAMP_MIN_L = 25, RAMP_STOP = 2, RAMP_HEAD = 4, RAMP_SPAWN = 0.35, RAMP_JW = 1, RAMP_NEAR = 1200;
// e (regional graph edge) ends where the expressway carriageway f leaves, running the same way
// the heading of a slip road's last RAMP_TAN m: the rebuilt carriageway tiles join many ramp ends to the expressway with a short stub at a
// sharper angle than the ramp runs, so the last segment alone reads as a side road meeting at a right angle
export const RAMP_TAN = 30;
export const rampEnd = e => {
  const P = e.pts; if (!P || P.length < 6) return e;
  const n = P.length, ex = P[n - 2], ez = P[n - 1]; let k = n - 4;
  while (k > 0 && Math.hypot(P[k] - ex, P[k + 1] - ez) < RAMP_TAN) k -= 2;
  const dx = ex - P[k], dz = ez - P[k + 1], l = Math.hypot(dx, dz);
  return l > 1 ? Object.assign(Object.create(Object.getPrototypeOf(e)), e, { dx1: dx / l, dz1: dz / l }) : e;
};
export const isOnRamp = (e, f) => e.c === 1 && e.w <= RAMP_W && e.L >= RAMP_MIN_L && f.c === 1 && f.w >= RAMP_MAIN_W && f.u === e.v && f.v !== e.u && e.dx1 * f.dx0 + e.dz1 * f.dz0 > RAMP_DOT;
// seconds between two cars let onto the expressway from one on-ramp at congestion level L (0: no hold)
export const rampHead = L => (L > 0.3 ? RAMP_HEAD * L : 0);
// [BLDG-B] Airport approach traffic (lead request 2026-12-13: Jeju airport arrival roads and the rental-car flow). The approach roads are
// the routes cars take to and from the terminal: on the regional graph (class 3 or lower), the shortest-path tree into the nodes within
// AIR_T m of the terminal (e.ap 1, arrivals coming in) and the tree out of them (e.ap 2, leaving), out to AIR_R m of driving (airRoutes;
// the terminal's own curb roads are service ways, not in the graph). While the player is within the airport's radius + AIR_NEAR m,
// AIR_SPAWN x the hour's flight level (AIR_HOUR: first flights about 06:30, last arrivals about 22:30, peaks mid-morning and early
// evening) of the respawns start on an approach edge (src/traffic/index.js pickSpawnEdge), so the roads into and out of the airport
// carry the flow. [name, terminal lat, lon (OSM way 75615560, ODbL), radius m, rental-car house lat, lon (OSM way 289858854, the shuttle
// hub by the terminal)]. Shape, levels and shares ESTIMATED (no traffic counts)
export const AIRPORTS = [['Jeju airport', 33.50657, 126.49233, 1800, 33.50468, 126.49197]];
export const AIR_HOUR = [0, 0, 0, 0, 0, 0, 0.3, 0.7, 1, 1, 1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.9, 1, 1, 0.9, 0.8, 0.6, 0.4, 0.1];
export const AIR_SPAWN = 0.35, AIR_T = 400, AIR_R = 1800, AIR_NEAR = 600;
let AP = null, APO = null;
const airPts = O => { if (APO !== O) { APO = O; AP = AIRPORTS.map(([name, la, lo, r, hla, hlo]) => ({ name, x: (lo - O.lon) * O.kx, z: (O.lat - la) * O.kz, r, hx: (hlo - O.lon) * O.kx, hz: (O.lat - hla) * O.kz })); } return AP; };
// the flight level of hour h (0..1, linear between the hour values)
export const airLevel = h => { if (!Number.isFinite(h)) return 0; const t = ((h % 24) + 24) % 24, i = Math.floor(t), f = t - i; return AIR_HOUR[i] * (1 - f) + AIR_HOUR[(i + 1) % 24] * f; };
// the player is near an airport (its radius + AIR_NEAR)
export const airportNear = (x, z, O) => airPts(O).some(A => Mhypot(A.x - x, A.z - z) < A.r + AIR_NEAR);
// marks e.ap on the edges [e0..] of a graph (edges { u, v, c, L, pts, dead }): 1 on the shortest-path tree into the terminal nodes,
// 2 on the tree out of them (class 3 or lower, AIR_R m of driving); returns the marked edges
export function airRoutes(edges, e0, O) {
  const out = [];
  for (const A of airPts(O)) {
    const E = [];
    for (let i = e0; i < edges.length; i++) { const e = edges[i]; if (!e.dead && e.c <= 3 && e.L > 0 && Mhypot(e.mx - A.x, e.mz - A.z) < A.r + AIR_R) E.push(e); }
    const end = (e, b) => { const n = e.pts.length; return b ? [e.pts[n - 2], e.pts[n - 1]] : [e.pts[0], e.pts[1]]; };
    const T = new Set(); for (const e of E) { for (const b of [0, 1]) { const [x, z] = end(e, b); if (Mhypot(x - A.x, z - A.z) < AIR_T) T.add(b ? e.v : e.u); } }
    if (!T.size) continue;
    const mk = new Map();
    for (const [way, mark] of [[1, 1], [0, 2]]) {
      // way 1: into the terminal (search edges backwards from v to u); 0: out of it. Each node keeps the edge of its shortest route.
      const adj = new Map(); for (const e of E) { const k = way ? e.v : e.u; (adj.get(k) || adj.set(k, []).get(k)).push(e); }
      const dist = new Map(), par = new Map(), Q = [...T].map(n => [0, n]); for (const n of T) dist.set(n, 0);
      while (Q.length) {
        let bi = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[bi][0]) bi = i;
        const [d, n] = Q[bi]; Q[bi] = Q[Q.length - 1]; Q.pop();
        if (d > dist.get(n)) continue;
        for (const e of adj.get(n) || []) { const m = way ? e.u : e.v, nd = d + e.L; if (nd <= AIR_R && nd < (dist.get(m) ?? Infinity)) { dist.set(m, nd); par.set(m, e); Q.push([nd, m]); } }
      }
      for (const e of par.values()) if (!mk.has(e)) mk.set(e, mark);
    }
    for (const [e, m] of mk) { e.ap = m; out.push(e); }
  }
  return out;
}
// [BLDG-B] Rental cars: on Jeju most visitors drive a rental car from the airport (rental-car house, the company lots along the airport's
// south side). A private car (sedan, hatchback, SUV) that respawns at (x, z) takes a rental body colour (RENT_COLS: the white, pearl and
// silver of the big rental fleets; no marks, no company names) with the share rentalShare(x, z): RENT_HUB within RENT_HUB_R m of the
// rental-car house, fading to RENT_CITY by RENT_HUB_R + RENT_FADE m, RENT_CITY inside the RENT_ZONES circle, none outside. ESTIMATED shares
// (rental cars are often quoted at about a third of the cars on the island's roads)
export const RENT_ZONES = [['Jeju city', 33.4990, 126.5150, 7000]];
export const RENT_COLS = [0xf4f5f4, 0xeeefe9, 0xf7f6f0, 0xc8cbcf, 0xb4b8bd, 0xdfe1e2];
export const RENT_HUB = 0.6, RENT_CITY = 0.3, RENT_HUB_R = 1500, RENT_FADE = 1500;
let RZ = null, RZO = null;
export function rentalShare(x, z, O) {
  if (RZO !== O) { RZO = O; RZ = RENT_ZONES.map(([name, la, lo, r]) => ({ name, x: (lo - O.lon) * O.kx, z: (O.lat - la) * O.kz, r })); }
  if (!RZ.some(Z => Mhypot(Z.x - x, Z.z - z) < Z.r)) return 0;
  let s = RENT_CITY;
  for (const A of airPts(O)) { const d = Mhypot(A.hx - x, A.hz - z); s = Mmax(s, d <= RENT_HUB_R ? RENT_HUB : RENT_HUB - (RENT_HUB - RENT_CITY) * Mmin(1, (d - RENT_HUB_R) / RENT_FADE)); }
  return s;
}
export const JAM_FADE = 300, JAM_V = 4.5;
// [BLDG-B] Visible queues (gpu-a shots-1212-x: slower at 08 but the cars were spread out): at the congestion level k = e.jw x jamL,
// - JAM_SPAWN x jamL of the respawns near a zone start on a signal approach that ends within JAM_CORE of its centre (e.jc), standing
//   at the tail of the queue in their lane (out of view as every respawn), so the approaches fill;
// - the standing gap behind the car ahead shrinks from 1.6 m by up to JAM_GAP (bumper to bumper about a metre, as in a jam);
// - a car standing behind another waits up to JAM_START s more before it moves off (a start-up wave: the queue leaves one car after
//   another and stops again, stop and go, and drains slower at green).
// ESTIMATED values.
// - with the player near a zone, cars 150 m away and out of view are sent back about once in JAM_RECYCLE s (at full level), so the
//   respawns (and the queue starts) keep coming while the slow traffic would hardly leave the spawn ring.
// Longer queues (gpu-a shots-1213-a 1: queues 1 or 2 cars deep a lane): per junction the JAM_BUSY busiest core approaches (lowest class,
// then widest, then longest; e.jb) take the queue starts first; a queue start joins the outermost lane on its approach,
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
// Late evening taxis: most of the day fleet keeps running from 21 h to 1 h while private cars thin out (Seoul city, Dec 2022 to
//   Jan 2023: about 19.5 k taxis on the road 23 h to 2 h, estimated at about .7 of the daytime running fleet). Curve over dn
//   (21 h .49, 23 h .34, 1 h .17, 3 h .10): .15 + 1.9 dn, blended back to dn above .6. Estimate.
export const nightTaxiRun = dn => { const g = Mmax(0, Mmin(1, (0.6 - dn) / 0.2)); return Mmin(1, dn + g * Mmax(0, 0.15 + 1.9 * dn - dn)); };
// seoul: the Seoul count above; the regional cities keep NIGHT_MIX (their Friday night lift comes from the demand curve)
export const nightShare = (kind, dn, seoul) => { const f = Mmax(0, Mmin(1, (0.3 - dn) / 0.15)), v = Mmin(1, dn * (1 + f * ((NIGHT_MIX[kind] ?? 0.6) - 1))); return kind === 'taxi' && seoul ? Mmax(v, nightTaxiRun(dn)) : v; };
// wd: weekday 0 Sunday .. 6 Saturday (weekdayNow()); without it the weekday curve, as before
// 수능일(kr-holidays suneungNow, 평일): 출근 10시라 아침 곡선을 늦춤. 5.5~9.5시를 5.5~8.5시 곡선으로 늘여 봉우리가 8시에서 9시로,
// 9.5~11시는 8.5~11시로 (이어짐, 추정: 수능일 시간대별 교통량 자료 없음)
export const SUNEUNG_H = [5.5, 9.5, 8.5, 11];
export const suneungH = h => { const [a, b, c, d] = SUNEUNG_H; return h <= a || h >= d ? h : h < b ? a + (h - a) * (c - a) / (b - a) : c + (h - b) * (d - c) / (d - b); };
let snT = -1e9, snV = false;
const suneungCached = () => { const t = Date.now(); if (Math.abs(t - snT) > 5e3 || typeof globalThis.__game?.suneung === 'boolean') { snT = t; snV = suneungNow(t); } return snV; };
// 자리에 따른 차 몫(0..1): 지방 차 무리는 수가 정해져 있어 길이 적은 시골에서는 몇 km 안 되는 길에 도시만큼 차가 몰렸다
//   (점검: 반경 500 m 안 서면 41.9 km에 1.46대/km, 보성 시골 3.3 km에 17대/km). 반경 ROADK_R m 안 길이를 등급 무게(ROADK_W: 고속도로와
//   큰길은 차가 더 많다)로 더한 값이 ROADK_FULL km면 1, 그 아래는 1.5제곱으로 줄인다(시골 길은 길도 적고 길마다 차도 적다: 도시 간선과 시골
//   국도의 하루 교통량은 열 배 넘게 차이). ROADK_MIN 아래로는 안 내린다. 모양과 값은 추정(길 등급별 교통량 자료 없음)
export const ROADK_R = 500, ROADK_W = [6, 1.5, 1, 1, 0.6], ROADK_FULL = 25, ROADK_MIN = 0.03;
// 길 양만 보면 큰 아파트 단지(지도에 단지 안 길이 적다)가 시골처럼 낮게 나온다(점검: 일산 0.31). 시군구 인구 밀도(public/data/gov/korea-gov.json,
//   통계청 인구와 면적)로 바닥을 둔다: POPK_FULL 명/km²면 1, 그 아래는 비례(추정). 군(보성 55명/km²)은 거의 0이라 길 양 그대로, 고양 3,969면 0.5.
//   시군구는 age-fare.js sggOf처럼 중심점 거리를 면적 제곱근으로 나눈 값이 가장 작은 곳. O(manifest.origin)를 줄 때만 쓰고, 1 km 칸 캐시.
export const POPK_FULL = 8000;
export const popK = dens => Math.max(0, Math.min(1, dens / POPK_FULL));
let govU = null, govAsk = 0;
const pkC = new Map();
function popAt(px, pz, O) {
  if (!govAsk) { govAsk = 1; Promise.resolve().then(() => fetch(new URL('../data/gov/korea-gov.json', import.meta.url).href)).then(r => (r.ok ? r.json() : null)).then(j => { govU = j?.units?.filter(u => u.pop > 0 && u.area > 0) || null; }).catch(() => {}); }
  if (!govU) return 0;
  const k = Mfloor(px / 1000) + ',' + Mfloor(pz / 1000); let v = pkC.get(k);
  if (v === undefined) {
    const la = O.lat - pz / O.kz, lo = O.lon + px / O.kx; let b = null, bd = Infinity;
    for (const u of govU) { const q = Mhypot(u.lat - la, (u.lon - lo) * 0.81) / Msqrt(u.area); if (q < bd) { bd = q; b = u; } }
    v = b ? popK(b.pop / b.area) : 0; if (pkC.size > 4096) pkC.clear(); pkC.set(k, v);
  }
  return v;
}
export const popKAt = popAt; // 시군구 인구 밀도 / POPK_FULL (0..1, freight.js 우편 집배가 씀)
// 고속도로 몫(0..1): 고속도로는 동네와 상관없이 지나가는 차가 다닌다(경부 천안 부근 낮 한 방향 약 20대/km). 보이는 거리 ROADK_HW_R 안 고속도로
//   길이를 ROADK_W[0] 무게로 placeK처럼 센 값. placeK보다 큰 만큼의 차는 고속도로에서만 나고 고속도로를 따라간다(src/traffic xo). 동네 몫은
//   그대로라 고속도로 옆 시골(보성) 길에는 차가 늘지 않는다. 천안 경부에서 2.2대/km가 약 4대/km(추정, 실제보다는 여전히 적다).
export const ROADK_HW_R = 1500;
export function hwK(edges, px, pz) {
  let hw = 0;
  for (const e of edges) if (e && e.kr && !e.dead && !e.c && Math.abs(e.mx - px) < ROADK_HW_R && Math.abs(e.mz - pz) < ROADK_HW_R && Math.hypot(e.mx - px, e.mz - pz) < ROADK_HW_R) hw += e.L / 1000 * ROADK_W[0];
  return Math.min(1, (hw / ROADK_FULL) ** 1.5);
}
export function placeK(edges, px, pz, O) {
  let km = 0;
  for (const e of edges) if (e && e.kr && !e.dead && Math.abs(e.mx - px) < ROADK_R && Math.abs(e.mz - pz) < ROADK_R && Math.hypot(e.mx - px, e.mz - pz) < ROADK_R) km += e.L / 1000 * (ROADK_W[e.c] ?? 0.6);
  return Math.max(ROADK_MIN, Math.min(1, Math.max((km / ROADK_FULL) ** 1.5, O ? popAt(px, pz, O) : 0)));
}
// 추가 차(src/traffic/index.js TR_X)의 자리 몫(0..1). 길이 많은 곳(placeK가 EXTRA_AT 위)이면서 사람이 많이 사는 시군구일수록 크다: 서면, 수성구는 1,
//   전주 약 0.7, 군청이 있는 읍(보성)은 0.1 아래. 길 양만 보면 읍내도 광역시와 같아져 보성읍이 59대에서 243대가 됐다. 제곱근과 값은 추정.
//   인구를 아직 못 읽었으면 0이다. 예전에는 지방에 추가 차가 없어 서면역 반경 420 m에 평일 한낮 52대뿐이었다.
//   jam: 출퇴근 정체(jamLevel). 줄 세우기(rush.js)가 이미 시속 10 km 안팎으로 만들어, 다 넣으면 서면이 7 km로 떨어지고 90초 넘게 선 차가 생겼다.
//   EXTRA_MAX: 다 넣으면(1) 의정부역, 부천시청, 구월동의 신호 없는 교차로에서 평균 2~18대가 90초 넘게 섰다. 0.75면 최대 5대, 0.55면 1대 아래.
export const EXTRA_AT = 0.35, EXTRA_JAM = 0.7, EXTRA_MAX = 0.55;
export const extraK = (pl, pop, jam = 0) => EXTRA_MAX * (1 - EXTRA_JAM * jam) * Math.max(0, Math.min(1, (pl - EXTRA_AT) / (1 - EXTRA_AT))) * Math.min(1, 1.1 * Math.sqrt(pop || 0));
// 길 등급별 법정 속도(도로교통법 시행규칙 제19조): 지방 길에는 제한속도 자료가 없어 차가 등급별 자유 속도(carjack/street-traffic.js FREE)로
//   달렸다: 읍내 큰길도 68 km/h, 고속도로는 80 km/h 근처. 고속도로(c 0) 100, 시가지 밖 국도, 지방도(c 1, 2) 편도 2차로 이상 80, 1차로 60,
//   시가지(주거, 상업, 공업지역: 안전속도 5030의 50). 시가지는 길 칸(250 m)과 둘레 8칸의 c 1~4 길이를 ROADK_W로 더해 LIMIT_TOWN km 넘는 곳
//   (추정: 용도지역 자료 없음). 편도 2차로는 너비로 가름(양방향 LIMIT_W2 m, 일방 6.5 m 이상, 추정). 이면도로(c 3, 4)는 그대로 FREE.
//   서울처럼 e.vl(m/s), e.vo false(추정)를 붙이면 flow가 그 언저리로 달리게 하고, 운전 중 제한속도 표시, 자율주행(autopilot lim)도 같이 쓴다.
export const LEGAL_KMH = { hw: 100, open2: 80, open: 60, town: 50 }, LIMIT_TOWN = 6, LIMIT_CELL = 250, LIMIT_W2 = 13;
export const legalKmh = (c, w, ow, town) => c === 0 ? LEGAL_KMH.hw : c > 2 ? 0 : town ? LEGAL_KMH.town : (ow ? w >= 6.5 : w >= LIMIT_W2) ? LEGAL_KMH.open2 : LEGAL_KMH.open;
// 굽은 길: 도로의 구조, 시설 기준에 관한 규칙 최소 곡선반경 식 R = V^2 / (127 (i + f))에 편경사 i 0.06, 횡방향 마찰 f 0.14를 넣으면
//   V = 5.04 sqrt(R) km/h(CURVE_KMH_K, 추정: 길마다 편경사 자료 없음). 산길 국도, 나들목 램프(반경 50 m면 36 km/h)가 법정 속도로 달리지 않게
//   간선에서 가장 급한 곳(EDGE_CHORD m 현 둘의 방향 차, 반경 CURVE_MIN_R 아래는 자름)으로 그 간선의 곡선 속도 e.vc(m/s, 법정 제한보다 낮을 때만;
//   제한속도 표시는 e.vl 그대로). 서울 간선도 carjack/street-traffic.js loadLimits가 같은 식으로 붙인다.
export const CURVE_KMH_K = 5.04, EDGE_CHORD = 25, CURVE_MIN_R = 30;
export const curveKmh = R => CURVE_KMH_K * Math.sqrt(Math.max(CURVE_MIN_R, R));
export function edgeRadius(p) {
  if (!p || p.length < 6) return Infinity;
  const q = [[p[0], p[1]]]; let acc = 0;
  for (let i = 2; i + 1 < p.length; i += 2) { acc += Mhypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (acc >= EDGE_CHORD) { q.push([p[i], p[i + 1]]); acc = 0; } }
  let R = Infinity;
  for (let k = 2; k < q.length; k++) {
    const ax = q[k - 1][0] - q[k - 2][0], az = q[k - 1][1] - q[k - 2][1], bx = q[k][0] - q[k - 1][0], bz = q[k][1] - q[k - 1][1];
    let d = Math.abs(Math.atan2(bz, bx) - Math.atan2(az, ax)); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > 1e-4) R = Math.min(R, (Mhypot(ax, az) + Mhypot(bx, bz)) / 2 / d);
  }
  return R;
}
export function edgeLimits(edges, from = 0) {
  const g = new Map(), key = (i, j) => (i + 32768) * 65536 + j + 32768, C = LIMIT_CELL;
  for (let i = from; i < edges.length; i++) { const e = edges[i]; if (!e || e.dead || !e.c) continue; const k = key(Mfloor(e.mx / C), Mfloor(e.mz / C)); g.set(k, (g.get(k) || 0) + e.L / 1000 * (ROADK_W[e.c] ?? 0.6)); }
  let n = 0;
  for (let i = from; i < edges.length; i++) {
    const e = edges[i]; if (!e || e.dead || e.c > 2) continue;
    const ci = Mfloor(e.mx / C), cj = Mfloor(e.mz / C); let km = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) km += g.get(key(ci + a, cj + b)) || 0;
    e.vl = legalKmh(e.c, e.w || 0, e.ow, km >= LIMIT_TOWN) / 3.6; e.vo = false; n++;
    const vc = curveKmh(edgeRadius(e.pts)) / 3.6; e.vc = vc < e.vl ? vc : 0;
  }
  return n;
}
// 지방 고속도로 차: 새 차는 간선마다 두 번(큰길)씩 뽑혀 길이와 무관해, 간선이 긴(평균 500 m) 고속도로는 km당 뽑힘이 짧은 길보다 훨씬 적었다
//   (점검: 경부 천안 근처 고속도로 0.87대/km, 고속버스가 고속도로 차의 34 %). 하루 교통량(국토교통부 도로교통량 통계 2025): 고속국도 52,888,
//   지방도 5,910대/일, 전국 차종은 승용 73 %, 화물 25 %, 버스 1.8 %. 고속도로 간선은 km당 HW_SPAWN번 후보에 넣는다(추정, 천안에서 맞춤: 경부고속도로 2015 차종 승용 69, 버스 4.7, 화물 26 %에 가깝게. 2026-12-19 한 방향 차로로 구운 뒤 다시 맞춤:
//   120에서 고속도로 2.2대/km, 고속버스 7 %, 화물 21 %; 60은 화물 39 %).
export const HW_SPAWN = 120;
// 고속도로 앞차 간격: 도로용량편람(국토교통부) 고속도로 기본구간 용량 2,200 승용차/시/차로면 차두시간 3600/2200 = 1.64 s이고,
// 차 길이 약 5 m를 100 km/h에서 빼면 앞차 꽁무니까지 약 1.45 s. 따라오는 차는 간격 1 m마다 HW_GAP_K m/s까지만 낸다(1 / 1.45, 추정 단순화).
// 시내 길은 그대로(index.js 1.15).
export const HW_GAP_K = 0.69;
export function rushDensity(h, wd, sn = suneungCached()) {
  if (!Number.isFinite(h)) return 1;
  const T = wd === 0 || wd === 6 ? RUSH_SHARE_WE : RUSH_SHARE;
  if (sn && T === RUSH_SHARE) h = suneungH(h);
  const t = (((h - 0.5) % 24) + 24) % 24, i = Mfloor(t), f = t - i;
  return (T[i] * (1 - f) + T[(i + 1) % 24] * f) / RUSH_MAX;
}

// [BLDG-B] Regional riverside cyclists (public/traffic-ext/cyclists.js + public/traffic-ext/bike-paths.json), both loaded on first use.
// ctx: { THREE, scene, heightAt, unseen, lowSpec }. update(dt, px, pz, hour, now) until loaded does nothing.
// [BLDG-B] and a second pool (traffic-ext/cyclists-city.js) on the river park cycle paths (public/props/river-parks.json) and on city
// streets in Sejong, Daejeon and Changwon, by daytime; ctx also carries graph and origin for it. stats.city is that pool's.
// 지방 좌표의 시도(korea-atlas 짧은 이름): 게임의 국토 스트리머 detectRegion(가장 가까운 시군구 중심), 없으면 null
const sidoOf = ctx => (x, z) => { const O = ctx.origin; return O ? globalThis.__game?.streamer?.korea?.detectRegion?.(O.lat - z / O.kz, O.lon + x / O.kx)?.sido ?? null : null; };
// 시도별 다니는 택시 몫(서울 1, src/traffic dnT에 곱): 택시 면허 대수(택시감차보상재원관리기관 시군별 면허대수 2025-12-31 시군 총계, 울산시 2025,
// 서울시 2026-01 71,615대, 대구 15,703대 2025 제5차 총량 산정 보도) / 주민등록 인구(korea-gov.json, 2025-10-31)를 서울(천 명당 7.69대)에 견줌. 경기 2.76, 충남 3.10, 강원 4.84, 제주 8.03.
// 세종은 같은 표의 충남 아래 세종시 행(2025-12-31 법인 170, 개인 336, 합 506대) / 392,230명 = 천 명당 1.29대(.17).
// 표를 못 구한 광역시(부산 인천 광주 대전)는 1(추정). 도시와 군을 가리지 않는 시도 평균(단순화).
export const TAXI_SIDO = { 대구: .87, 경기: .36, 강원: .63, 충북: .53, 충남: .40, 전북: .60, 전남: .46, 경북: .48, 경남: .48, 울산: .67, 제주: 1, 세종: .17 };
let tsC = '', tsV = 1;
export function taxiSido(x, z, O) {
  const c = Math.round(x / 1000) + ',' + Math.round(z / 1000);
  if (c !== tsC) { const s = sidoOf({ origin: O })(x, z); if (s) tsC = c; tsV = TAXI_SIDO[s] ?? 1; }
  return tsV;
}
// 학원 교습 끝 시각(고등학생, 시도 조례): 서울 22시, 부산, 인천, 전북 23시, 전남 23시 50분, 강원, 경남, 경북, 대전, 울산, 제주, 충남, 충북 자정
//   (세계일보 2025-11-02 서울시의회 조례 개정안 보도). 경기, 대구, 광주, 세종은 기사에 없어 22시로 둠(추정). city-interact.json acadEnd와 같은 표
//   (tests/acad-hours.mjs가 맞춰 봄). 지방 학원 승합차(src/traffic V48 저녁)가 이 시각까지 서 있음
export const ACAD_END = { 서울: 22, 경기: 22, 대구: 22, 광주: 22, 세종: 22, 부산: 23, 인천: 23, 전북: 23, 전남: 23.83, 강원: 24, 경남: 24, 경북: 24, 대전: 24, 울산: 24, 제주: 24, 충남: 24, 충북: 24 };
let aeC = '', aeV = 22;
export function acadEnd(x, z, O) {
  const c = Math.round(x / 1000) + ',' + Math.round(z / 1000);
  if (c !== aeC) { const s = sidoOf({ origin: O })(x, z); if (s) aeC = c; aeV = ACAD_END[s] ?? 22; }
  return aeV;
}
export function cyclists(ctx) {
  let C = null, CC = null;
  const dataUrl = new URL('./bike-paths.json', import.meta.url).href, parkUrl = new URL('../props/river-parks.json', import.meta.url).href;
  const ready = Promise.all([import('./cyclists.js'), fetch(dataUrl).then(r => (r.ok ? r.json() : null))])
    .then(([m, d]) => { if (d) C = m.createCyclists(d, ctx); return C; }).catch(() => null);
  const readyCity = Promise.all([import('./cyclists-city.js'), fetch(parkUrl).then(r => (r.ok ? r.json() : null)).catch(() => null)])
    .then(([m, d]) => (CC = m.createCityCyclists(d, { ...ctx, sido: ctx.sido ?? sidoOf(ctx) }))).catch(() => null);
  return {
    ready, readyCity,
    update: (dt, px, pz, h, now) => { C?.update(dt, px, pz, h, now); CC?.update(dt, px, pz, h, now); },
    get stats() { return C || CC ? { ...(C?.stats || {}), city: CC?.stats || null } : null; }, get inner() { return C; }, get city() { return CC; },
    dispose: () => { C?.dispose(); CC?.dispose(); },
  };
}

// Rejoin tile cuts before exposing portals and abutments to the surface
// graph. Never make a turn onto a crossing road on a different level.
export function regionalWays(ways) {
  const ground=[],direction=[],separate=[],tips=new Map();
  const id=(x,z)=>Mround(x*10)*16777216+Mround(z*10);
  const end=(p,i)=>i?id(p.at(-2),p.at(-1)):id(p[2],p[3]);
  for(const s of ways) {
    const r = new Array(2 + 2 * s.pts.length);
    r[0] = s.c; r[1] = s.w;
    for (let i = 0; i < s.pts.length; i++) {
      r[2 + 2 * i] = s.pts[i][0];
      r[3 + 2 * i] = s.pts[i][1];
    }
    const routed=(s.f&176)===48;
    if(!routed && s.f!==64 && !s.bridge) {
      ground.push(r);
      direction.push(s.o?'1':0);
      continue;
    }
    r.routed=routed;
    r.taper=s.pts.taper;
    r.level=s.bridge?1:s.f&64?-1:2;
    r.ow=s.o;
    r.ys=s.ys;
    separate.push(r);
    for(const e of [0,1]) {
      const k=end(r,e);
      if(!tips.has(k))tips.set(k,[]);
      tips.get(k).push([r,e]);
    }
  }
  // An inserted access point can be inside a long arterial. Do not
  // collapse it into the next ramp or move it while fitting T junctions.
  const pins=new Set(),groundPins=new Set();
  for(const [k,arms] of tips)if(arms.some(([r])=>r.routed))pins.add(k);
  if(pins.size)for(const r of ground)for(let i=2;i<r.length;i+=2) {
    const k=id(r[i],r[i+1]);
    if(pins.has(k))groundPins.add(k);
  }
  const locked=pins.size?(x,z)=>pins.has(id(x,z)):undefined;
  // A bridge or underpass piece that ends on a ground road's line without a shared vertex (the rebuilt Busan urban expressway
  // slip roads stop 0.1 to 0.3 m off the carriageway line) touches down there: the ground road gets a vertex at that point, or the
  // end moves onto a vertex within 0.5 m. Ends that continue in another piece, routed ways and class 0 ground are left alone.
  if(separate.length) {
    // Only loose bridge and tunnel ends consult this grid. Each end moves
    // at most once and snapping can add tips but never remove one.
    const cell = new Map();
    for (const r of separate) if (!r.routed) for (const e of [0, 1]) {
      const i = e ? r.length - 2 : 2, x = r[i], z = r[i + 1];
      if (x % 500 && z % 500 && tips.get(end(r, e)).length === 1)
        cell.set(cellKey(Mfloor(x / 50), Mfloor(z / 50)), []);
    }
    if (cell.size) ground.forEach((g, a) => {
      if (!g[0]) return;
      for (let j = 2; j + 3 < g.length; j += 2) {
        const right = Mfloor(Mmax(g[j], g[j+2]) / 50), bottom = Mfloor(Mmax(g[j+1], g[j+3]) / 50);
        for (let gx = Mfloor(Mmin(g[j], g[j+2]) / 50); gx <= right; gx++)
          for (let gz = Mfloor(Mmin(g[j+1], g[j+3]) / 50); gz <= bottom; gz++) {
            const bucket = cell.get(cellKey(gx, gz));
            if (bucket && bucket[bucket.length-1] !== a) bucket.push(a);
          }
      }
    });
    for(const r of separate) {
      if(r.routed)continue;
      for(const e of [0,1]) {
        if(tips.get(end(r,e)).length!==1)continue;
        const i=e?r.length-2:2,x=r[i],z=r[i+1];
        if(x%500===0 || z%500===0)continue;
        let best=null,bd=.25;
        for(const a of cell.get(cellKey(Mfloor(x/50),Mfloor(z/50)))) {
          const g=ground[a];
          for(let j=2;j+3<g.length;j+=2) { const q=segProj(x,z,g[j],g[j+1],g[j+2],g[j+3]); if(q[3]<bd){ bd=q[3]; best=[g,j,q]; } }
        }
        if(!best)continue;
        const [g,j,q]=best,L=Msqrt(q[4]),at=q[0]*L;
        if(at<.5){ r[i]=g[j]; r[i+1]=g[j+1]; }
        else if(L-at<.5){ r[i]=g[j+2]; r[i+1]=g[j+3]; }
        else { r[i]=Mround(q[1]*10)/10; r[i+1]=Mround(q[2]*10)/10; g.splice(j+2,0,r[i],r[i+1]); }
        const k=end(r,e);
        if(!tips.has(k))tips.set(k,[]);
        tips.get(k).push([r,e]);
      }
    }
  }
  const [roads,ow]=noderizeWays(ground,direction,locked,true);
  if(locked)roads.ports={locked,connectRamps};
  const used=new Set();
  for(const p of separate) {
    if(used.has(p))continue;
    used.add(p);
    const line=p.slice();
    line.level=p.level;
    line.routed=p.routed;
    line.taper=p.taper;
    if(p.ys)line.ys=Array.from(p.ys);
    for(const e of [0,1]) {
      for(;;) {
        const k=end(line,e),arms=tips.get(k);
        if(arms.length!==2 || groundPins.has(k) || p.taper)break;
        const next=arms.find(([r,a])=>!used.has(r) && a!==e && r[0]===line[0] && r[1]===line[1] &&
          r.routed===p.routed && r.level===p.level && r.ow===p.ow && !!r.ys===!!p.ys);
        if(!next)break;
        const r=next[0];
        // A transition needs its own distance origin. Keep long curves
        // in the spatial index near the cars that actually drive them.
        if(r.taper || p.routed && Mhypot(line.at(-2)-line[2],line.at(-1)-line[3])>420 &&
            Mhypot(r.at(-2)-r[2],r.at(-1)-r[3])>24)break;
        if(r.ys) {
          const dy=e?line.ys.at(-1)-r.ys[0]:line.ys[0]-r.ys.at(-1);
          if(Mabs(dy)>.25)break;
          if(e)line.ys.push(...r.ys.slice(1));
          else line.ys.unshift(...r.ys.slice(0,-1));
        }
        used.add(r);
        if(e)line.push(...r.slice(4));
        else line.splice(2,0,...r.slice(2,-2));
      }
    }
    roads.push(line);
    ow.push(p.ow?'1':p.level>0?'0':0);
  }
  return [roads,ow];
}

// A city's queues are built with its street graph. Reuse the manager's driver,
// lane and signal rules and keep a private scratch object for phase readings.
export function createQueues({ graph, arm, pickLane, buildRoadGraph, hashSeed, agents, laneCount, laneOffset, stopRem, turnOf, usesKerbLane, laneFits, chooseNextEdge, signalPhaseState, throughEnd, unseen, corridorOffset, getData }) {
  const { nodes, edges, lights, edgeBuckets } = graph, _sigOut = {}, survey = getData ? createSignalPacks((f, signal) => getData('data/regional-signals/' + f, signal)) : null;
  const turns = getData && createTurnRules(graph, f => getData('data/regional-turns/' + f), agents); // 회전 금지 (OSM), graph.tb에 넣는다
  let signals = null; // what the last street graph took from the survey
  // Posted speed limits outside Seoul (speed-survey/packs.js): the module and its tiles are asked for with the first regional graph,
  // which waits for them a second at most. After that the estimate serves and a later arrival rebuilds the graph (late).
  let limits = null, limitsNew = false, limitsAsked = null, limitsT = 0;
  const askLimits = () => getData && (limitsAsked ||= import('./speed-survey/packs.js').then(m => { limits = m.createLimitPacks((f, signal) => getData('data/regional-speed/' + f, signal)); limitsNew = true; }, () => {}));
  function attach(W, origin, CF, KB, krJC, krJA, krJR, krJB) {
    const [WR, WO] = regionalWays(W), g = buildRoadGraph(WR, null, null, WO, undefined, { arms: 1 }), E1 = edges.length, N1 = nodes.length, by = g.lights.map(() => []), map = [];
    // 실측 신호(signal-survey)가 있는 교차로는 그대로 세우고, 측량했는데 등이 없는 곳은 비운다. 측량하지 않은 곳은 추정:
    // 서울 규칙(간선이 닿는 3갈래 이상)은 실제 신호와 합쳐 군더더기를 지우지만 여기는 자료가 없어, 간선(c 1, 2)과 집산로(c 3 이하)가 엇갈리는 곳만 둔다
    for (const e of g.edges) if (e.el >= 0) by[e.el].push(e);
    const usual = i => by[i].some(a => a.c <= 2 && by[i].some(b => b.c <= 3 && Mabs(a.dx1 * b.dx1 + a.dz1 * b.dz1) < 0.72));
    if (survey) {
      const fit = fitSignals(g, survey, usual, corridorOffset, e => !!WR[e.ri]?.ys), L1 = lights.length;
      for (const L of fit.lights) lights.push(L);
      for (const e of g.edges) if (e.ms) for (const q of e.ms) q[1] += L1;
      fit.lights.forEach((_, i) => { map[i] = L1 + i; }); signals = fit.stats;
    } else g.lights.forEach((L, i) => { if (usual(i)) map[i] = lights.push(Object.assign(L, { est: 1 })) - 1; });
    for (const d of g.nodes) { d[3] = d[3].map(i => i + E1); d[4] = map[d[4]] ?? -1; d[5] += N1; nodes.push(d); }
    for (const e of g.edges) {
      const profile=WR[e.ri];
      if(profile?.ys && profile.ys.length*2===e.pts.length) {
        e.ys=Float32Array.from(profile.ys);
        // Compare in the graph's Float32 precision after snapping a junction to tenths of a metre.
        if(e.pts[0]!==Math.fround(profile[2]) || e.pts[1]!==Math.fround(profile[3]))e.ys.reverse();
        e.bridge=true;
        e.cl=e.cr=e.w/2;
      }
      if (e.ring && profile?.circle) {
        e.circle = profile.circle;
        e.nl = e.circle.lanes ||= lanesAt(e.circle.x, e.circle.z) || 1;
      }
      else if(e.ow && e.c===1 && e.w<=6)e.nl=1;
      // Preserve the local key for driver choices before appending this region
      // to Seoul. Global edge IDs are for lookups, never a regional RNG seed.
      e.krSeed = (hashSeed(Mround(e.pts[0]), Mround(e.pts[1])) * 4294967296 ^
        hashSeed(Mround(e.mx), Mround(e.mz)) * 4294967296) >>> 0;
      e.id += E1; e.u += N1; e.v += N1; e.b = false; e.kr = 1; e.el = map[e.el] ?? -1; e.cf = CF ? CF.edgeCarFree(e.pts, e.c) : 0;
      // [BLDG-B] rush hour congestion zone weight of this edge (traffic-ext/regional.js jamZone)
      e.jw = jamZone(e.mx, e.mz, origin);
      e.jc = e.jw && e.el >= 0 && e.L >= 30 ? jamCore(e.pts[e.pts.length - 2], e.pts[e.pts.length - 1], origin) : 0;
      if (e.jc) krJC.push(e);
      // [BLDG-B] big arterials in the ARTS cities (regional.js jamArterial): slower at the peaks wherever they run; their signal
      // approaches (e.ja 1) take arterial queue starts (ART_SPAWN)
      const aw = jamArterial(e.mx, e.mz, e.c, e.w, origin);
      if (aw > e.jw) e.jw = aw;
      e.ja = aw && !e.jc && e.el >= 0 && e.L >= 30 ? 1 : 0;
      if (e.ja) krJA.push(e);
      const k = cellKey(Mfloor(e.mx / 250), Mfloor(e.mz / 250)); (edgeBuckets.get(k) || edgeBuckets.set(k, []).get(k)).push(e.id); KB.add(k); edges.push(e);
    }
    outlets(g.edges);
    edgeLimits(edges, E1); /* 지방 길 법정 속도 e.vl(carjack/street-traffic.js flow가 씀) */
    limits?.apply(graph, E1, e => curveKmh(edgeRadius(e.pts)) / 3.6); // 표지 제한속도가 있는 길은 그 값(e.vo true), 나머지는 위 추정 그대로
    // [BLDG-B] urban expressway on-ramps (regional.js isOnRamp): e.jr marks them (queue starts, the merge hold in advanceAgentSpeed);
    // they and the expressway edges into and out of their merge node take the congestion weight RAMP_JW
    {
      const mn = new Set();
      for (const e of g.edges) if (e.c === 1 && e.w <= RAMP_W) for (const id of nodes[e.v][3]) { const f = edges[id]; if (f && isOnRamp(rampEnd(e), f)) { e.jr = 1; e.jrT = 0; e.jw = Mmax(e.jw, RAMP_JW); krJR.push(e); mn.add(e.v); break; } }
      if (mn.size) for (const f of g.edges) if (f.c === 1 && f.w >= RAMP_MAIN_W && (mn.has(f.u) || mn.has(f.v))) f.jw = Mmax(f.jw, RAMP_JW);
    }
    feeders(E1, krJC, krJB);
    turns?.enter(E1, N1);
  }
  function outlets(added) {
    for (const e of added) if (e.el >= 0 && e.c <= 2 && !e.ow && nodes[e.v][3].length >= 4) {
      let main, best = .8;
      for (const id of nodes[e.v][3]) {
        const c = edges[id], dot = e.dx1*c.dx0 + e.dz1*c.dz0;
        if (dot > best) { main = c; best = dot; }
      }
      if (main && e.w === main.w && e.c === main.c && !main.ow) e.krMain = main;
      // A narrowing or class change can still be the straight receiving arm.
      // Keep krMain's stricter geometry for driving and turn classification.
      if (e.jc && main && !main.cf && !main.dead && !turnOf(e,main)) e.outlet=main;
    }
  }
  function feeders(E1, krJC, krJB) {
    // [BLDG-B] busiest core approaches per junction (regional.js JAM_BUSY) and the edge a full approach spills back onto (e.jup)
    if (krJC.length && JAM_BUSY) {
      const byJ = new Map(), approaches = new Map();
      for (const e of krJC) {
        (byJ.get(e.jc) || byJ.set(e.jc, []).get(e.jc)).push(e);
        (approaches.get(e.u) || approaches.set(e.u, []).get(e.u)).push(e);
      }
      for (let i = E1; i < edges.length; i++) {
        const f = edges[i], dest = approaches.get(f.v);
        if (!dest || f.L < 30 || f.c > 4) continue;
        for (const e of dest) if (f.u !== e.v) {
          const u = e.jup;
          if (f.dx1 * e.dx0 + f.dz1 * e.dz0 > (u ? u.dx1 * e.dx0 + u.dz1 * e.dz0 : .5)) e.jup = f;
        }
      }
      const feeder = e => +(e.jup?.el < 0);
      for (const A of byJ.values()) {
        A.sort((a,b) => a.c-b.c || b.w-a.w || feeder(b)-feeder(a) || nodes[b.v][3].length-nodes[a.v][3].length || b.L-a.L);
        for (const e of A.slice(0, JAM_BUSY)) { e.jb = 1; krJB.push(e); if (e.jup) { e.jup.ju = 1; e.jup.jdest = e; } }
      }
    }
  }
  function approaches(simTime, krJB, krJC, ok, out) {
    let minQ=Infinity;
    for (const e of krJB) if (!e.dead && e.refused!==simTime && ok(e) && e.jup?.el < 0 && (e.queued===simTime || signalPhaseState(lights[e.el], simTime, e.ea, _sigOut).veh >= .45)) {
      const room = e.jup.L-(lights[nodes[e.jup.u][4]]?.[7]||0);
      // Count at most a green phase of movement, excluding both junction pads.
      const d=e.outlet, n=laneCount(e), green=throughEnd(lights[e.el], e.ea);
      const roomOut=d?.el>=0 ? d.L-stopRem(d)-lights[e.el][7] : d?.L||e.L;
      const outlet=Mmax(1,Mmin(JAM_V*green,roomOut)) * (d ? Mmin(n,laneCount(d))/n : 1);
      const q = ((e.flowT===simTime ? e.flow : 0)-n) * outlet/(n*Mmax(1,room));
      if (q<minQ) { out.length=0; minQ=q; }
      if (q===minQ) out.push(e);
    }
    for (const e of krJB) if (!e.dead && e.refused!==simTime && ok(e) && e.jup?.el>=0 && (e.flowT!==simTime || e.flow < laneCount(e)-1 || !out.length) && signalPhaseState(lights[e.el], simTime, e.ea, _sigOut).veh >= 0.45) out.push(e);
    if (!out.length) for (const e of krJC) if (!e.dead && ok(e) && signalPhaseState(lights[e.el], simTime, e.ea, _sigOut).veh >= 0.45) out.push(e);
  }
  const ok2 = (f, px, pz) => {
    const n = f.pts.length, x = f.pts[n - 2], z = f.pts[n - 1];
    return Mhypot(x - px, z - pz) > 60 && unseen(x, z, px, pz);
  };
  function join(ag, e, px, pz) {
    const m = ag.motion;
    let qe = e;
    // A cruising taxi ready to accept a street hail needs the kerb lane. Retain it through an unlit seam.
    const kerb = usesKerbLane(ag) || ag.kind === 'taxi' && !(ag.hc>0) && e.jb && (e.stopS>0 || e.nbs);
    const tailOf = (E, ln) => { let t = (E.el >= 0 ? Mmax(0, E.L - stopRem(E) - ag.len * 0.5 - 0.5) : E.jr ? E.L - RAMP_STOP - ag.len * 0.5 : E.L - 1) + ag.len * 0.5 + 1.6 - JAM_GAP; for (const o of agents) if (o !== ag && o.active && o.edge === E && o.lane === ln) t = Mmin(t, o.motion[0] - o.len * 0.5); return t - 1.6 + JAM_GAP - ag.len * 0.5; };
    // Fix a changing cross-section's intended branch before entering dense queues.
    const leftRoute = e.jb && !e.krMain && e.jup?.el<0 && (lights[e.el][6]&1) && !kerb && !ag.sr && !ag.pursuit
      ? chooseNextEdge(ag,e) : null;
    const left = leftRoute && leftRoute.v!==e.u && turnOf(e,leftRoute)===1;
    if (left) ag.lane=0;
    else if (e.jb) {
      const n=laneCount(e);
      ag.lane = e.krMain && e.jup?.el >= 0 && n > 2 && !kerb ? Mmax(1,Mmin(n-2,ag.lane)) : n - 1;
    }
    let s0 = tailOf(e, ag.lane);
    const up = e.jup;
    const rear = up?.el < 0 ? 0 : ag.len * .5 + (lights[nodes[e.u][4]]?.[7] || 0);
    if (s0 < rear) s0 = -1;
    if (e.krMain && up?.el<0 && !kerb && !left && s0>=0) {
      const n=laneCount(e);
      for (let ln=n-2;ln>=1;ln--) {
        const t=tailOf(e,ln);
        if (t>s0 && !agents.some(o=>o!==ag && o.active && o.edge===up && o.lane===ln)) {
          s0=t; ag.lane=ln;
        }
      }
    }
    if (up?.el<0 && s0 >= 0 && agents.some(o=>o!==ag && o.active && o.edge===up && o.lane===ag.lane)) s0=-1;
    if (s0 < 0 && up && !up.dead && !up.rw && !e.rw && ok2(up, px, pz)) {
      const outer = Mmin(ag.lane, laneCount(up) - 1);
      const distribute = up.el<0 && !kerb && !left && e.krMain;
      const skip = outer>1 && (lights[e.el][6]&1) && nodes[e.v][3].some(k=>edges[k].v!==e.u && turnOf(e,edges[k])===1);
      if (up.el<0 && !kerb) for(let ln=outer-1; ln>=+skip;ln--) {
        if (!agents.some(o=>o!==ag && o.active && o.edge===up && o.lane===ln)) {
          const avail = tailOf(e,ln);
          if (avail>=0 && avail>s0) { s0=avail; ag.lane=ln; if(!distribute)break; }
        }
      }
      for (let ln = outer; (s0<0 || distribute && qe===up) && ln >= 0; ln--) {
        let t = tailOf(up, ln);
        if (up.el < 0) {
          // Project the trailing bumper through the bend, using this lane's actual offset.
          const sn = up.dx1 * e.dz0 - up.dz1 * e.dx0, dot = up.dx1 * e.dx0 + up.dz1 * e.dz0;
          t = Mmin(t, up.L + (Mmin(tailOf(e,ln),0) - Mmax(0,sn) * laneOffset(up,ln,ag.wid,up.L)) / dot);
        }
        const L=lights[nodes[up.u][4]];
        // The estimated crossing pad ends at widest half-width + 2 + 3.6 m
        // (chunk-worker). Keep a standing bumper gap beyond it, not a pole radius.
        const end = L?.est ? Mmax(6,(L[7]-4)/1.3+2)+3.6+1.6-JAM_GAP : L?.[7]||0;
        if (t > ag.len * .5 + end && t>s0) {
          qe = up; s0 = t; ag.lane = ln; ag.edge = up; ag.lo = NaN;
          ag.nf = up; ag.nx = e; ag.n2 = null; ag.turn = turnOf(up, e);
          if (!distribute) break;
        }
        if (kerb || ln===1 && skip) break;
      }
    }
    if (s0 >= 0) {
      m[0] = s0; m[1] = 0;
      // Commit to the actual exit before waiting in a dense lane. A loaded van
      // must not sweep across three occupied lanes to take a late protected left.
      if (e.jb && e.jup?.el<0 && !ag.sr && !ag.pursuit) {
        const nx = left ? leftRoute : chooseNextEdge(ag,e,c=>c.v!==e.u &&
          !graph.tb?.has(e.id*1048576+c.id) && laneFits(e,turnOf(e,c),ag.lane,laneCount(e)));
        if (nx) {
          if(qe===e){ag.nf=e;ag.nx=nx;ag.turn=turnOf(e,nx);}
          else{ag.n2e=e;ag.n2=nx;}
        }
      }
      return qe;
    }
    return null;
  }
  function opposite(qe, ag, o) {
    const m = ag.motion;
    // The 10 m neighbourhood includes several lanes. On the other carriageway of this
    // two-way segment, project the entire opposing body onto the queue's lateral axis.
    if (!qe.ow && o.edge.u===qe.v && o.edge.v===qe.u) {
      const p=o.motion, cos=m[7]*p[7]+m[8]*p[8], sin=m[7]*p[8]-m[8]*p[7];
      if (cos<-.97 && Mabs((p[4]-m[4])*m[8]-(p[6]-m[6])*m[7]) > (ag.wid-o.wid*cos+o.len*Mabs(sin))*.5+.5) return true;
    }
    return false;
  }
  function speed(ag, e, sp, jamP, jamK) {
    const m = ag.motion;
    // An unlit two-lane collector outside the signal core also recovers on
    // clear straights, subject to its posted speed and normal obstacle checks.
    const free = jamP && e.c && (e.c<=2 || e.c===3 && e.w>=5.5 && !e.ow && e.el<0 && !e.ring) &&
      !e.jb && !e.ju && !e.jr && !ag.isBus &&
      m[0] > (lights[nodes[e.u][4]]?.[7] || e.w) + ag.len * .5;
    // Clear exits recover gradually. The normal signal, braking, turning and gap limits still apply.
    const crawl = jamSpeed(sp, jamK);
    sp = free && crawl < 30 / 3.6 ? Mmin(sp, e.vc || e.vl || 14, 30 / 3.6, Msqrt(crawl*crawl + 5*Mmax(0,e.L-m[0]-(e.el>=0?stopRem(e)+ag.len+10:0)))) : crawl;
    return sp;
  }
  function note(ag, simTime, jamP) {
    const dest = ag.nx;
    if (ag.edge.jc && ag.bx === ag.edge.el && dest?.el >= 0 && dest.el !== ag.bx &&
        (dest.L - stopRem(dest) - lights[ag.bx][7] < ag.len * 3 || dest.w < ag.edge.w && ag.motion[1] < 2)) {
      dest.tail = (dest.t === simTime ? dest.tail : 0) | 1 << pickLane(ag,dest,1);
      dest.t = simTime;
    }
    const route = ag.edge.jb ? ag.edge : ag.edge.jdest;
    if (route) {
      route.flow = route.flowT===simTime ? route.flow+1 : 1; route.flowT=simTime;
      if (ag.motion[1]<.5 && (ag.edge!==route || ag.motion[0]<route.L-stopRem(route))) route.queued=simTime;
    }
    const out = ag.edge.kr && lights[nodes[ag.edge.u][4]]?.[7];
    if (out && ag.motion[0] < out + ag.len * 2 && (ag.motion[1] < 2 ||
        jamP && ag.edge.el >= 0 && ag.edge.L - stopRem(ag.edge) - out < 3*ag.len && ag.motion[0] < out + ag.len*.5)) {
      const q = ag.edge, slot = 1 << ag.lane;
      q.tail = (q.t === simTime ? q.tail : 0) | slot;
      q.t = simTime;
    }
    if (ag.edge.kr && ag.turn === 1 && ag.edge.el >= 0 && ag.edge.L - ag.motion[0] < 50) {
      const L = lights[ag.edge.el];
      L.wait = (L.left === simTime ? L.wait : 0) | 1 << (arm(L,ag.edge)^1);
      L.left = simTime;
    }
  }
  // If both cars can stand beyond the crossing, the leader can clear at
  // normal speed without metering the pair for the next green. A single
  // decision at entry, based on their real lengths and a free receiving lane.
  function fitsPair(ag, e, jamK) {
    const n = ag.nx;
    if (!n || n !== e.krMain || n.el < 0 || e.dx1*n.dx0 + e.dz1*n.dz0 < .97) return false;
    const end = n.L - stopRem(n);
    let follower, front = end - .5;
    for (const b of agents) if (b !== ag && b.active && b.lane === ag.lane) {
      if (b.edge === n) front = Mmin(front, b.motion[0] - b.len*.5 - 1.6 + jamK*JAM_GAP);
      else if (b.edge === e && b.motion[0] < ag.motion[0] &&
               (!follower || b.motion[0] > follower.motion[0])) follower = b;
    }
    return follower && follower.nx === n && !follower.turn &&
      front - lights[e.el][7] >= ag.len + follower.len + 1.6 - jamK*JAM_GAP;
  }
  // ready: the surveyed signals around a place are in (or not to be had). The street graph is built after that.
  return { attach, retire: () => turns?.leave(), turns, approaches, join, opposite, speed, note, fitsPair, ready: (x, z, t) => { if (!limitsAsked) limitsT = t; askLimits(); limitsNew = false; const posted = limits ? limits.ready(x, z, t) : !getData || t - limitsT >= 1; return (!survey || survey.ready(x, z, t)) && posted; }, late: () => !!survey?.late() || limitsNew || !!limits?.late(), get signals() { return signals; } };
}

// [번들 밖] 서울 실제 신호(data/seoul-signals.bin)와 버스정류장(seoul-transit-points.bin)을 도로 그래프에 합치는 일. src/traffic/index.js
// createTrafficManager 가 이 모듈과 자료를 함께 받은 뒤 부른다 (2026-12-18 번들 예산 때문에 옮김, 동작은 그대로)
export function parseSeoulSignals(buf) {
  if (!buf || buf.byteLength < 16) return null;
  const dv = new DataView(buf instanceof ArrayBuffer ? buf : buf.buffer, buf.byteOffset || 0, buf.byteLength);
  if (dv.getUint8(0) !== 83 || dv.getUint8(1) !== 83 || dv.getUint8(2) !== 73 || dv.getUint8(3) !== 71) return null;
  if (dv.getUint16(4, true) !== 1) return null;
  const stepM = dv.getUint16(6, true) / 1000, count = dv.getUint32(8, true);
  if (!stepM || !count || dv.getUint32(12, true) > count || dv.byteLength !== 16 + count * 6) return null;
  const offX = 16, offZ = offX + count * 2, offF = offZ + count * 2, offY = offF + count;
  const xs = new Float32Array(count), zs = new Float32Array(count), flags = new Uint8Array(count), yaws = new Float32Array(count);
  const kAng = Math.PI / 256;
  for (let i = 0; i < count; i++) {
    xs[i] = dv.getInt16(offX + i * 2, true) * stepM;
    zs[i] = dv.getInt16(offZ + i * 2, true) * stepM;
    flags[i] = dv.getUint8(offF + i);
    yaws[i] = dv.getUint8(offY + i) * kAng;
  }
  return { count, xs, zs, flags, yaws };
}

// Midpoint buckets miss long streets. Put the observed points in cells
// and visit the full bounds of each road, for both stops and crossings.
const SURVEY_CELL = 150;
function addSurvey(grid, x, z, id) {
  const key = cellKey(Mfloor(x / SURVEY_CELL), Mfloor(z / SURVEY_CELL));
  const list = grid.get(key);
  if (list) list.push(x,z,id); else grid.set(key, [x,z,id]);
}

function visitSurvey(e, grid, visit) {
  const P = e.pts, reach = e.w * .5 + 9;
  let x0 = P[0], z0 = P[1], x1 = x0, z1 = z0;
  for (let i = 2; i + 1 < P.length; i += 2) {
    const x = P[i], z = P[i+1];
    if (x < x0) x0 = x; else if (x > x1) x1 = x;
    if (z < z0) z0 = z; else if (z > z1) z1 = z;
  }
  const u1 = Mfloor((x1 + reach) / SURVEY_CELL), v1 = Mfloor((z1 + reach) / SURVEY_CELL);
  for (let u = Mfloor((x0 - reach) / SURVEY_CELL); u <= u1; u++) {
    for (let v = Mfloor((z0 - reach) / SURVEY_CELL); v <= v1; v++) {
      const points = grid.get(cellKey(u, v));
      if (!points) continue;
      for (let j = 0; j < points.length; j += 3) {
        const x = points[j], z = points[j+1];
        if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) continue;
        visit(e, points[j+2], x, z, reach);
      }
    }
  }
}

// The graph stores outgoing edges. A one-way side street can also end
// at this node. Include both sets of tangents before shortening a setback.
function* stopMargins({ edges, nodes }) {
  const incoming = new Int32Array(nodes?.length || 0), prevIn = new Int32Array(edges.length);
  for (let i = 0; i < prevIn.length; i++) {
    if (i && !(i & 255)) yield;
    const e = edges[i];
    if (!e || e.kr || e.dead || trafficDeck(e)) { prevIn[i] = -1; continue; }
    prevIn[i] = incoming[e.v];
    incoming[e.v] = i + 1; // 0 ends a list, including at node 0
  }
  function margin(e, start) {
    const id = start ? e.u : e.v, node = nodes?.[id];
    if (!node || node[4] >= 0) return 30;
    const dx = start ? e.dx0 : e.dx1, dz = start ? e.dz0 : e.dz1;
    // A change from a divided road to a one-way approach can start a
    // taper even where the centreline itself is straight.
    const junction = (q, x, z) => !!q.sep !== !!e.sep || !!q.ow !== !!e.ow || Mabs(dx*x + dz*z) < .94;
    for (const i of node[3]) {
      const q = edges[i];
      if (q !== e && prevIn[i] >= 0 && junction(q, q.dx0, q.dz0)) return 30;
    }
    for (let i = incoming[id] - 1; i >= 0; i = prevIn[i] - 1) {
      const q = edges[i];
      if (q !== e && junction(q, q.dx1, q.dz1)) return 30;
    }
    return 18;
  }
  return { margin, prevIn };
}

// Match the nearest part of the road first. On a bend the next segment
// can put a stop on the wrong side even when it lies inside the radius.
function curbStop(margin, e, x, z, reach) {
  const P = e.pts, C = e.cumLen;
  let best = Infinity, s = -1, right = false;
  for (let j = 0; j + 3 < P.length; j += 2) {
    const ax = P[j], az = P[j+1], dx = P[j+2] - ax, dz = P[j+3] - az;
    const len2 = dx * dx + dz * dz;
    if (!len2) continue;
    const t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const d2 = (x - ax - dx*t) ** 2 + (z - az - dz*t) ** 2;
    if (d2 >= best) continue;
    best = d2;
    s = C[j >> 1] + t * Msqrt(len2);
    right = (z - az) * dx > (x - ax) * dz;
  }
  if (!right || best > reach * reach) return;
  // Use the same station and tangent as the shelter. A junction setback
  // can move the bus around a corner, or beyond the original 30 m margin.
  const lo = s < 30 || e.L < 60 ? margin(e, true) : 18;
  const hi = s > e.L - 30 || e.L < 60 ? margin(e, false) : 18;
  // A straight seam only needs the driver's 18 m stopping distance.
  // If two 30 m junction buffers overlap, share the space evenly.
  // With only one junction, give it everything beyond the far 18 m.
  if (e.L < lo + hi) s = lo === hi ? e.L * .5 : lo > hi ? e.L - 18 : 18;
  else s = Mmin(e.L - hi, Mmax(lo, s));
  let i = 1;
  while (i < C.length - 1 && C[i] < s) i++;
  const j = 2*i - 2, len = C[i] - C[i-1];
  if (len <= 0) return;
  const dx = (P[j+2] - P[j]) / len, dz = (P[j+3] - P[j+1]) / len;
  const px = x - P[j] - dx * (s - C[i-1]), pz = z - P[j+1] - dz * (s - C[i-1]);
  const side = pz * dx - px * dz;
  if (side <= 0 || side > reach || Mabs(px * dx + pz * dz) > 30 + 1e-5) return;
  return { e, s, road: best, d2: px * px + pz * pz };
}

// Seoul stops from the Overture survey (ODbL). One directed approach per
// observation, one served stop per approach.
// Keep source order for ties and preserve the raw coordinates for queries.
function* surveyBusStops(graph, pts, BUS) {
  if (!graph || !pts?.count) return 0;
  const { edges, busStops, busStopsVersion } = graph;
  const grid = new Map(), nearest = new Array(pts.count);
  for (let i = 0; i < pts.count; i++) {
    if (i && !(i & 255)) yield;
    if (pts.kinds[i] === BUS) addSurvey(grid, pts.xs[i], pts.zs[i], i);
  }
  if (!grid.size) return 0;
  const { margin, prevIn } = yield* stopMargins(graph);
  function match(e, i, x, z, reach) {
    const stop = curbStop(margin, e, x, z, reach);
    if (stop && (!nearest[i] || stop.road < nearest[i].road)) nearest[i] = stop;
  }
  for (let i = 0; i < prevIn.length; i++) {
    if (i && !(i & 127)) yield;
    const e = edges[i];
    if (prevIn[i] >= 0 && e?.b && e.L >= 36) visitSurvey(e, grid, match);
  }
  // Pick the nearest street first, then the best actual boarding
  // position if several survey records compete for the same street.
  const chosen = new Array(edges.length), order = [];
  for (let i = 0; i < nearest.length; i++) {
    if (i && !(i & 511)) yield;
    const stop = nearest[i];
    if (!stop) continue;
    const id = stop.e.id, prev = chosen[id];
    if (!prev) order.push(id);
    if (!prev || stop.d2 < prev.d2) { stop.i = i; chosen[id] = stop; }
  }
  if (!order.length) return 0;
  // Stage even the station names before touching the working graph.
  // A malformed record or an interrupted load keeps the previous service.
  const staged = [];
  for (const edgeId of order) {
    const { i } = chosen[edgeId];
    staged.push({ name: pts.nameOf(i) || '정류소', edgeId, x: pts.xs[i], z: pts.zs[i], real: 1 });
    if (!(staged.length & 255)) yield;
  }
  yield;
  if (graph.edges !== edges || graph.busStops !== busStops || graph.busStopsVersion !== busStopsVersion) return 0;
  for (const id of order) if (edges[id] !== chosen[id].e || edges[id].dead) return 0;
  // Publish once, preserving any regional routes that arrived meanwhile.
  let kept = 0;
  for (const stop of busStops) {
    const e = edges[stop.edgeId];
    if (e?.kr) busStops[kept++] = stop;
    else if (e) { e.stopS = -1; e.sn = ''; }
  }
  busStops.length = kept;
  for (const stop of staged) {
    const e = edges[stop.edgeId];
    e.stopS = chosen[stop.edgeId].s;
    e.sn = stop.name;
    busStops.push(stop);
  }
  graph.busStopsVersion = (busStopsVersion || 0) + 1;
  return staged.length;
}

export function fuseBusStops(graph, pts, BUS) {
  const job = surveyBusStops(graph, pts, BUS);
  let step;
  do step = job.next(); while (!step.done);
  return step.value;
}

// Yield to the browser between small groups of observations and roads.
// Do not keep a disposed traffic manager alive until the next animation frame.
export async function fuseBusStopsAsync(graph, pts, BUS, disposed) {
  const job = surveyBusStops(graph, pts, BUS);
  let until = performance.now() + 2;
  while (!disposed()) {
    const step = job.next();
    if (step.done) return step.value;
    if (performance.now() >= until) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(resolve => setTimeout(resolve, 0));
      until = performance.now() + 2;
    }
  }
  return 0;
}

function bindMidStop(e, lid, L, lim) {
  const x = L[0], z = L[1], P = e.pts;
  // Test the end guards at the closest point on the entire road.
  // Stopping at the first segment in range depends on vertex spacing.
  let best = lim, s = -1, axis;
  for (let j = 0; j + 3 < P.length; j += 2) {
    const ax = P[j], az = P[j+1], dx = P[j+2] - ax, dz = P[j+3] - az;
    const len2 = dx * dx + dz * dz;
    if (!len2) continue;
    const t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const dist = (x - (ax + dx * t)) ** 2 + (z - (az + dz * t)) ** 2;
    if (dist >= best) continue;
    best = dist;
    const len = Msqrt(len2);
    s = e.cumLen[j >> 1] + t * len;
    axis = Mabs(dx * L[2] + dz * L[3]) >= .65 * len ? 0 : 1;
  }
  if (s > 12 && s < e.L - 4 && !e.ms?.some(q => q[1] === lid)) (e.ms ||= []).push([s, lid, axis]);
}

// Looks up the deck of every edge a piece at a time, so that fuseSignals finds the answers ready.
export function* deckSteps(edges) {
  for (let i = 0; i < edges.length; i++) { trafficDeck(edges[i]); if (i % 2048 === 2047) yield; }
}

export function fuseSignals(parsed, { lights, edges, nodes, corridorOffset, SIGNAL_FLAG }) {
    if (!parsed?.count) return 0;
    const CELL = 50, grid = new Map();
    function put(x, z, lid) {
      const k = cellKey(Mfloor(x / CELL), Mfloor(z / CELL));
      const list = grid.get(k);
      if (list) list.push(lid); else grid.set(k, [lid]);
    }
    for (let i = 0; i < lights.length; i++) put(lights[i][0], lights[i][1], i);
    const { count, xs, zs, flags, yaws } = parsed;
    for (let i = 0; i < count; i++) {
      const rx = xs[i], rz = zs[i], fl = flags[i], yaw = yaws[i], spanM = 6 + (fl >> 4) * 2;
      let match = -1, bestD2 = 1024;
      eachNear(grid, Mfloor(rx / CELL), Mfloor(rz / CELL), lid => {
        const L = lights[lid], d2 = (L[0] - rx) ** 2 + (L[1] - rz) ** 2;
        if (d2 < bestD2) { bestD2 = d2; match = lid; }
      });
      if (match >= 0) {
        const L = lights[match];
        // Replace estimated movements once. Two records can then share
        // this controller, including separate diagonal and arrow surveys.
        const observed = L.real ? L[6] : L[6] & ~(SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.DIAGONAL);
        L[6] = observed | (fl & 15);
        L[4] = corridorOffset(L[0], L[1], L[6]);
        L[7] = Mmax(L[7] || 10, spanM);
        L[8] = -2; L.real = 1;
      } else {
        const lid = lights.length;
        const f = fl & 15;
        lights.push(Object.assign([rx, rz, Math.sin(yaw), Math.cos(yaw), corridorOffset(rx, rz, f), null, f, spanM, -2], { real: 1 }));
        put(rx, rz, lid);
      }
    }
    // 실데이터와 짝이 없는 추정 신호(큰 교차로의 군더더기)는 80m 안 실제 신호로 합친다.
    for (const L of lights) if (!L.real) {
      let best = 80 * 80;
      eachNear(grid, Mfloor(L[0] / CELL), Mfloor(L[1] / CELL), lid => {
        const R = lights[lid];
        if (!R.real) return;
        const d2 = (R[0] - L[0]) ** 2 + (R[1] - L[1]) ** 2;
        if (d2 < best) { best = d2; L.dup = lid; }
      }, 2);
    }
    // A survey can confirm an existing light without adding a new one.
    if (edges.length) {
      const bound = new Uint8Array(lights.length);
      // Classify every directed edge once. A deck can end at a surface
      // intersection, so keep both incoming and outgoing ground links.
      const deck = new Uint8Array(edges.length), ground = new Uint8Array(nodes.length);
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (trafficDeck(e)) deck[i] = 1;
        else ground[e.u] = ground[e.v] = 1;
      }
      for (const e of edges) {
        if (e.el >= 0 && !(lights[e.el].dup >= 0)) { bound[e.el] = 1; continue; }
        const v = nodes[e.v];
        if (!v) continue;
        // A through connection between decks cannot acquire the signal
        // underneath it. Keep existing controls and ramp terminals.
        if (e.el < 0 && !ground[e.v] && v[3]?.some(id => edges[id].v !== e.u)) continue;
        let match = e.el >= 0 ? lights[e.el].dup : -1, bestD2 = 784;
        eachNear(grid, Mfloor(v[0] / CELL), Mfloor(v[1] / CELL), lid => {
          const L = lights[lid], d2 = (L[0] - v[0]) ** 2 + (L[1] - v[1]) ** 2;
          if (d2 < bestD2) { bestD2 = d2; match = L.dup >= 0 ? L.dup : lid; }
        });
        if (match >= 0) { const L = lights[match]; e.el = match; e.ea = Mabs(e.dx1 * L[2] + e.dz1 * L[3]) >= 0.65 ? 0 : 1; bound[match] = 1; }
      }
      grid.clear();
      for (let lid = 0; lid < lights.length; lid++) {
        const L = lights[lid];
        if (L.real && !bound[lid]) addSurvey(grid, L[0], L[1], lid);
      }
      const mid = (e, lid, x, z, reach) => bindMidStop(e, lid, lights[lid], reach * reach);
      for (let i = 0; i < edges.length; i++) if (!deck[i]) visitSurvey(edges[i], grid, mid);
    }
    return count;
}


// 기기 성능에 맞춘 교통량(단순화, 실제 교통량이 아님): 평균 프레임 시간이 길게 이어지면 도로의 일반 차를 10%씩 줄이고(최대 50%),
//   여유가 오래 이어지면 10%씩 되돌린다. 끄는 차는 멀리 있을 때만 사라진다(traffic off 판정에 곱함). 버스, 경찰, 구급차는 그대로.
//   저사양(휴대폰)은 30 fps, 나머지는 45 fps 아래를 느리다고 본다. 자동화 브라우저(시험)는 늘 100% (node 시험도 100%, globalThis.__koopDevTraffic = 1 이면 켬, 0과 1 사이 값이면 그 몫으로 고정)
// Extra car slots (src/traffic/index.js TR_X, ag.xtra): busy Seoul roads carry far more cars than the base fleet (Gangnam-daero
//   about 160k vehicles a day, MOLIT/KOTI 2017 estimate; the base fleet showed about a tenth of that within 150 m). They cost frame
//   time, so they start off and come on a tenth a second only while both the whole frame interval (emaF, ms) is under 17 ms and the
//   traffic update itself (ms, EMA) is under 2.5 ms; over 18 ms or 3.5 ms they step down a fifth a second, then 15 s without growth.
//   (A traffic-only gate that started full, 2026-12-22, took the reference Mac from 16 to 33 ms a frame: traffic 2.4 -> 4.3 ms
//   update plus the render and pose cost of 242 agents.) Low spec (phones) has the same frame limits, so one that holds 30 frames a
//   second keeps the base fleet, and lower ones for the update: 1.8 and 2.5 ms. A device slow-down (devK < 1), automated browsers and
//   node tests without a document keep the base fleet; globalThis.__koopTrafficX (0 to 1) sets the share. Off agents leave only out of view.
export function extraShare() {
  let k = 0, t = 0, hold = 0;
  return (dt, ms, devK, low, emaF) => {
    const F = globalThis.__koopTrafficX;
    if (F >= 0) return (k = Math.min(1, F));
    if (devK < 1 || !globalThis.document || globalThis.navigator?.webdriver) return (k = 0);
    if ((t += dt) < 1) return k;
    t = 0;
    const e = emaF ? emaF() : 0;
    if (ms > (low ? 2.5 : 3.5) || e > 18) { hold = 15; return (k = Math.max(0, Math.round(k * 10 - 2) / 10)); }
    if (hold > 0) { hold--; return k; }
    return (k = e > 0 && e < 17 && ms < (low ? 1.8 : 2.5) ? Math.min(1, Math.round(k * 10 + 1) / 10) : k);
  };
}

export function devTraffic(toast) {
  let last = 0, ema = 0, k = 1, slow = 0, fast = 0, told = 1, tT = -1e9;
  const f = (now, low) => {
    const d = last ? now - last : 0; last = now;
    const F = globalThis.__koopDevTraffic;
    if (F > 0 && F < 1) return (k = F); // 시험용 고정 몫
    if (F !== 1 && (!globalThis.document || globalThis.navigator?.webdriver || F === 0)) return (k = 1);
    if (!(d > 0) || d > 250) return k; // 숨긴 탭, 순간이동 끊김은 빼고 잰다
    ema = ema ? ema + (d - ema) * .03 : d;
    // 60 Hz 화면은 한 프레임이 약 16.7 ms다. 50 fps에서는 현재 교통량을 유지한다.
    const hi = low ? 36 : 23, lo = low ? 27 : 18;
    slow = ema > hi ? slow + d : 0; fast = ema < lo ? fast + d : 0;
    if (slow > 4000 && k > .5) { k = Math.round(k * 10 - 1) / 10; slow = 0; }
    else if (fast > 15000 && k < 1) { k = Math.round(k * 10 + 1) / 10; fast = 0; }
    if (k !== told && now - tT > 60000) {
      tT = now; told = k;
      toast(k < 1 ? '기기 성능에 맞춰 도로의 차를 {0}% 줄였어요.'.replace('{0}', Math.round((1 - k) * 100)) : '기기에 여유가 생겨 도로의 차를 다시 모두 보여 줘요.', 'tip');
    }
    return k;
  };
  f.ema = () => ema; // whole frame interval EMA in ms (0 before the first frames or in tests)
  return f;
}
