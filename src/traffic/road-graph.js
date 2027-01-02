import { Mmin, Mmax, Mabs, Mfloor, Mround, Mceil, Msin, Mcos, Matan2, Msqrt } from './math.js';
import { bridgeSurfaceAt, inHanBridgeWaterCorridor, HAN_BRIDGE_PROFILES } from '../han-geo.js';
import { hypot as Mhypot } from '../hyp.js';
import { key as cellKey } from '../props/streetlight-placement.js';
import { getTrafficMeta } from '../props/streetlights.js';
import { pointInPoly, segProj } from '../streamer.js';
import { runAll } from '../frame-work.js';
import { Edge } from './edge.js';
import { CYCLE_STD, CYCLE_DIAG, SIGNAL_FLAG, placeIntersectionHeads } from './signals.js';

// The browser gets the full set of arcs in the existing traffic request.
// Node can also build a graph directly, before a scene has loaded a pack.
let localArcs;
if (!import.meta.env?.PROD && globalThis.process?.getBuiltinModule && import.meta.url.startsWith('file:')) {
  const file = new URL(import.meta.url.replace(/\/src\/traffic\/road-graph\.js.*$/, '/public/data/traffic-meta.json'));
  localArcs = JSON.parse(process.getBuiltinModule('node:fs').readFileSync(file, 'utf8')).roundabouts;
}

const BRIDGE_LAT_TOL = 1.5;

function classifyHanEdge(pts) {
  // [BLDG-B] every Han bridge corridor lies within about 30 km of the origin: regional edges far from Seoul skip the 10 m sampling
  if (Mabs(pts[0]) > 45e3 || Mabs(pts[1]) > 45e3) return 0;
  let cr = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, m = Mmax(1, Mceil(Mhypot(dx, dz) / 10));
    for (let k = 0; k <= m; k++) {
      const x = ax + dx * k / m, z = az + dz * k / m;
      if (!inHanBridgeWaterCorridor(x, z)) continue;
      cr = 1;
      if (bridgeSurfaceAt(x, z, BRIDGE_LAT_TOL, Infinity, true) === null) return 2;
    }
  }
  return cr;
}

export function hashSeed(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

// Smooth avenue green-wave phase offset so driving down major Seoul corridors feels alive
export function corridorOffset(cx, cz, flags) {
  const cyc = (flags & SIGNAL_FLAG.DIAGONAL) ? CYCLE_DIAG : CYCLE_STD;
  const wave = Mfloor(cx / 180) * 5.5 + Mfloor(cz / 180) * 7.0 + hashSeed(Mround(cx), Mround(cz)) * 2.5;
  return ((wave % cyc) + cyc) % cyc;
}

export function eachNear(m, gx, gz, fn, r = 1) {
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++)
    for (const v of m.get(cellKey(gx + dx, gz + dz)) || []) fn(v);
}

// 짧은 Float32Array 수만 개(간선 점, 역방향 점, 누적 길이)는 배열마다 버퍼를 따로 잡으면 개당 약 200 B가 붙는다.
// 큰 풀의 subarray 보기로 나눠 주면 그래프 힙이 약 4 MB 준다 (값과 길이는 같다).
let fPool = null, fAt = 0;
const fArr = n => {
  if (!fPool || fAt + n > fPool.length) { fPool = new Float32Array(Math.max(65536, n)); fAt = 0; }
  return fPool.subarray(fAt, fAt += n);
};
// 청크의 일방통행 방향은 점 순서다. 양방향 상판만 역방향 경로를 만든다.
export function viaductEdges(s, id = -1, sections, routed) {
  const out = [], n = s.pts.length;
  for (let rev = 0; rev < (s.o ? 1 : 2); rev++) {
    const pts = new Float32Array(n * 2), ys = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = rev ? n - 1 - i : i;
      pts[i * 2] = s.pts[k][0]; pts[i * 2 + 1] = s.pts[k][1]; ys[i] = s.ys[k];
    }
    const e = mkEdge(id - out.length, -1, -1, s.c, s.w, pts, ys);
    if (e) {
      e.ow = +!!s.o;
      if (sections && e.ow && s.c <= 1) {
        const key = [Mround(pts[0]),Mround(pts[1]),Mround(pts.at(-2)),Mround(pts.at(-1))];
        // A map edge already follows this deck. A second, tile-local
        // edge would duplicate the cars and end before the real junction.
        if (routed?.[key]) continue;
        e.deckLanes = sections[key];
      }
      out.push(e);
    }
  }
  return out;
}

// A narrowing fork has moving lane centres even along a straight arm.
export const forkLane = e => e.taperEnd || e.forkEnd || e.forkStart;
// 횡가속도 2 m/s²를 가정한 추정 속도, 최대 30 km/h.
export const ringSpeed = e => Mmin(8.33, Msqrt(2 * e.ring));
// A side street can almost double back without leading to the previous
// node. For a near reversal confirm the turn on both polylines: a short
// kink at a snapped endpoint alone must not force a lane change.
function backTurn(e, n) {
  if (!e.kr || !n.kr || e.v !== n.u || !(e.c > 0 && n.c > 0 && e.L >= 10 && n.L >= 10) || n.ring) return 0;
  const a = e.pts, b = n.pts, last = a.length - 2;
  let i = last - 2, j = 2;
  while (i > 0 && e.L - e.cumLen[i >> 1] < 10) i -= 2;
  while (j < b.length - 2 && n.cumLen[j >> 1] < 10) j += 2;
  const x = a[last] - a[i], z = a[last + 1] - a[i + 1];
  const u = b[j] - b[0], v = b[j + 1] - b[1];
  const dot = x * u + z * v, cross = x * v - z * u;
  // More than 143 degrees (cos < -.8). An almost exact reversal is
  // treated like the ordinary return edge, never as a right on red.
  if (dot >= 0 || Mabs(cross) > -.75 * dot) return 0;
  return cross > -.1 * dot ? 2 : 1;
}

export function turnOf(e, n) {
  if (!n) return 0;
  const routes = e.laneRoutes;
  if (routes) for (let i = 0; i < routes.length; i++) if (routes[i][0] === n) return 0;
  if (e.krExit === n || e.krMerge === n) return 2;
  if (e.slipRight != null && n.id === e.slipRight) return 2;
  if (e.ring) return n.ring ? 0 : 2;
  if (n === e.krMain) return 0;
  // An acute fork can run almost back along the approach without
  // sharing its start node. Never interpret its small sine as straight.
  if (e.ow && (n.ow || n.sep) && !e.ys && !n.ys && e.dx1 * n.dx0 + e.dz1 * n.dz0 < -.9) return 1;
  // A surveyed left turn connector (data/turn-links.json: one lane, one way, inside the junction) can leave almost straight on and bend later.
  // Judged by its first metres alone, cars turned left out of every lane, against oncoming traffic and without the arrow (Gangnam Station).
  if ((n.ow || n.sep) && n.w <= 3.5 && n.L < 80 && !n.ys && !e.ys && !e.kr && n.dx1 * -e.dz1 + n.dz1 * e.dx1 < -.7) return 1;
  const r = n.dx0 * -e.dz1 + n.dz0 * e.dx1;
  if (r > .4) return 2;
  if (r < -.4 || e.u >= 0 && n.v === e.u) return 1;
  return e.dx1 * n.dx0 + e.dz1 * n.dz0 < -.9 ? backTurn(e, n) : 0;
}

// 회전 중인 차의 앞 범퍼가 2초 안에 지날 진입점. 짧은 호 다음도 보되 진출할 차는 거기서 끊는다.
export function markCirculating(ag, occupied) {
  const e = ag.edge, m = ag.motion, reach = ag.len * .5 + 2 * m[1] + 1 - (e.L - m[0]);
  if (reach <= 0) return;
  occupied.add(e.v);
  const n = ag.nx;
  if (ag.nf !== e || !n?.ring || reach <= n.L) return;
  occupied.add(n.v);
  if (ag.n2e === n && ag.n2?.ring && reach > n.L + ag.n2.L) occupied.add(ag.n2.v);
}

let pairCum = null;
export function mkEdge(id, u, v, c, w, pts, ys, ring = 0) {
  const n = pts.length >> 1;
  let L = 0, cumLen;
  if (n === 2) { // the two directions of a straight link share their lengths
    L = Mhypot(pts[2] - pts[0], pts[3] - pts[1]);
    if (!(pairCum?.[1] === Math.fround(L))) { pairCum = fArr(2); pairCum[0] = 0; pairCum[1] = L; }
    cumLen = pairCum;
  } else cumLen = fArr(n);
  if (n > 2) for (let i = 1; i < n; i++) cumLen[i] = (L += Mhypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
  if (L < (ring ? 1 : ys ? 12 : 6)) return null;
  const k = n * 2, l0 = cumLen[1] || 1, l1 = L - cumLen[n - 2] || 1;
  const e = new Edge(id, u, v, c, w, pts, cumLen, L, (pts[0] + pts[k - 2]) * 0.5, (pts[1] + pts[k - 1]) * 0.5,
    (pts[2] - pts[0]) / l0, (pts[3] - pts[1]) / l0, (pts[k - 2] - pts[k - 4]) / l1, (pts[k - 1] - pts[k - 3]) / l1, c <= 2 && (!ys || w >= 6.5));
  if (ys) e.ys = ys;
  if (ring) e.ring = ring;
  return e;
}

// For placing signal heads off the road. Every 100 m cell has a word
// count, then pairs of road number and coordinate offset. Count first and
// fill in the same order, without keeping an array per cell alongside the pack.
export function* signalRoadCells(roads) {
  const cellAt = new Map();
  let words = 0, wide = roads.length > 65535, pack;
  for (let pass = 0; pass < 2; pass++) {
    if (pass) {
      pack = new (wide ? Uint32Array : Uint16Array)(cellAt.size + words);
      // Replace counts with start offsets. Each zeroed header is now a write cursor.
      let pos = 0, n = 0;
      for (const k of cellAt.keys()) {
        if (!(++n & 4095)) yield;
        const size = cellAt.get(k);
        cellAt.set(k, pos);
        pos += size + 1;
      }
    }
    let seen = 0;
    for (let ri = 0; ri < roads.length; ri++) {
      const P = roads[ri];
      for (let i = 2; i + 3 < P.length; i += 2) {
        const x0 = Mfloor((Mmin(P[i], P[i + 2]) - 24) / 100), x1 = Mfloor((Mmax(P[i], P[i + 2]) + 24) / 100);
        const z0 = Mfloor((Mmin(P[i + 1], P[i + 3]) - 24) / 100), z1 = Mfloor((Mmax(P[i + 1], P[i + 3]) + 24) / 100);
        for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
          if (!(++seen & 4095)) yield;
          const k = cellKey(gx, gz), at = cellAt.get(k);
          if (!pass) {
            const size = (at || 0) + 2;
            cellAt.set(k, size);
            words += 2;
            if (size > 65535 || i > 65535) wide = true;
          } else {
            const end = at + pack[at];
            pack[end + 1] = ri;
            pack[end + 2] = i;
            pack[at] += 2;
          }
        }
      }
    }
  }
  return { cellAt, pack };
}

export const buildRoadGraph = (...a) => runAll(roadGraphSteps(...a));
// The same work a piece at a time: every yield is a place where a frame may be drawn (src/frame-work.js).
export function* roadGraphSteps(mapRoads, places, zones, mapOW, mapW, opt) {
  const roads = [], rOW = [], rI = [], cellTouch = new Map(), nodes = [], nodeGrid = new Map(), edges = [];
  const pushMap = (m, k, ...v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(...v); };
  const kF = (x, z, s) => cellKey(Mfloor(x / s), Mfloor(z / s)), k4 = (x, z) => cellKey(Mround(x / 4), Mround(z / 4));
  // 청크에 남은 원호를 복원한다. 다른 지역이나 버전의 그래프에는 적용하지 않는다.
  const arcs = new Map(), extra = [], links = [], ringOf = new Map();
  for (const [radius, approaches, ...rows] of getTrafficMeta().roundabouts || localArcs || []) {
    if (!rows.every(([i, , , x, z]) => i < 0 || (mapRoads?.[i] && Mhypot(mapRoads[i][2] - x, mapRoads[i][3] - z) < 1.3))) continue;
    links.push(...approaches);
    for (const [i, ...road] of rows) {
      ringOf.set(road, radius);
      if (i < 0) extra.push(road);
      else arcs.set(i, road);
    }
  }
  const fit = HAN_BRIDGE_PROFILES[12]?.decks[0].fit;
  for (let i = 0; i < (mapRoads?.length || 0); i++) {
    const r = mapRoads[i];
    if (!(i + 1 & 1023)) yield;
    if (!(r[0] <= 4 && r.length >= 6)) continue;
    if (arcs.has(i)) { roads.push(arcs.get(i)); rOW.push('1'); rI.push(i); continue; }
    // 일방 선의 지도 폭이 등급 기본값(18,22m)이라 실제 청크 차도보다 넓은 곳은 청크 폭(manifest.mapW)을 쓴다(고가 램프 등).
    let row = r;
    if (mapW?.[i]) { row = r.slice(); row[1] = mapW[i]; }
    // Dongjak. Shift the endpoints before building the nodes, including
    // the ramp ends shared with the two main carriageways. Work on the
    // width-adjusted copy, never on the map or the navigation data.
    if (fit && row !== r && r[0] <= 1 && mapOW?.[i] === '1') {
      for (let j=2; j<row.length; j+=2) {
        const p = fit[row[j+1]];
        if (p && p[0] === row[j]) {
          row[j] = p[1]; row[j+1] = p[2]; row.onDeck = true;
          if (p[3]) row[1] = p[3];
        }
      }
    }
    roads.push(row); rOW.push(mapOW?.[i]); rI.push(i);
    // An ordinary vertex beside a ring is not a junction. Only its arm tips join.
    if (r.ringStops) continue;
    const seen = new Set();
    for (let i = 2; i + 1 < r.length; i += 2) {
      if(r.level && i>2 && i+2<r.length)continue;
      const k = k4(r[i], r[i + 1]);
      if (!seen.has(k)) { seen.add(k); cellTouch.set(k, (cellTouch.get(k) || 0) + 1); }
    }
  }
  for (const road of extra) { roads.push(road); rOW.push('1'); rI.push(-1); }
  for (const road of links) if (!road.exit) { roads.push(road); rOW.push('1'); rI.push(-2); }
  const nodeAt = (x, z, cls, ring = 0, routed = false) => {
    routed ||= mapRoads?.ports?.locked(x,z);
    const gx = Mround(x / 5), gz = Mround(z / 5);
    let bi = -1, bd = 49;
    eachNear(nodeGrid, gx, gz, id => { const n = nodes[id], d = (n[0] - x) ** 2 + (n[1] - z) ** 2; if (d < bd && (routed || n.routed ? d < .04 : !(ring || n.ring) || d < 2.25)) { bd = d; bi = id; } });
    if (bi >= 0) { nodes[bi][2] = Mmin(nodes[bi][2], cls); if(routed)nodes[bi].routed=true; return bi; }
    const id = nodes.length;
    nodes.push([x, z, cls, [], -1, id]);
    if(routed)nodes[id].routed=true;
    if (ring) nodes[id].ring = ring;
    pushMap(nodeGrid, cellKey(gx, gz), id);
    return id;
  };
  let maskedHanEdges = 0;
  // 분리 차로(중앙분리대 양쪽에 따로 그린 일방 도로): 같은 등급의 나란한 선이 4m~폭 안에 있으면 그 선은 일방이다.
  // 우측 통행이라 짝 선이 왼쪽에 오는 방향만 달리고, 차로는 두 선 사이 중앙선(sep/2)부터 바깥 가장자리까지 나눈다.
  const segG = new Map();
  for (let ri = 0; ri < roads.length; ri++) {
    const r = roads[ri];
    if (!(ri & 1023)) yield;
    if (r[0] <= 3 && r[1] >= 7) for (let i = 2; i + 3 < r.length; i += 2) pushMap(segG, kF((r[i] + r[i + 2]) / 2, (r[i + 1] + r[i + 3]) / 2, 40), ri, i);
  }
  // 청크 도로의 OSM 일방 표시(manifest.mapOW: '1' 선 방향, '2' 반대, '0' 양방향)가 있으면 그것을 따르고, 짝 선 거리는
  // 차로 나눔에만 쓴다(폭의 1.8배까지). 짝이 없는 일방로(ow 1)는 선 중심 폭 w 안에서만 왼쪽 차로를 두어 붙어 그린 반대 차도로 넘어가지 않는다. 표시가 없는 선만 위 추정을 쓴다.
  const oneWayOf = (r, ri) => {
    // 이촌 지하차도 서행 두 차로는 나란한 지상 진출로와 층이 다르다.
    if (r[1]===8.25 && r[2]===-781 && r[3]===5268) return [1,0];
    const f = rOW[ri], k = f === '1' ? 1 : f === '2' ? -1 : 0;
    if (f === '0' || r[0] > 3 || (r[1] < 7 && !k)) return k ? [k, 0] : null;
    let n = 0, hit = 0, left = 0, sep = 0;
    for (let i = 2; i + 3 < r.length; i += 2) {
      const mx = (r[i] + r[i + 2]) / 2, mz = (r[i + 1] + r[i + 3]) / 2, l = Mhypot(r[i + 2] - r[i], r[i + 3] - r[i + 1]) || 1, dx = (r[i + 2] - r[i]) / l, dz = (r[i + 3] - r[i + 1]) / l;
      let bd = Infinity, side = 0;
      n++;
      for (let gx = Mfloor(mx / 40) - 1; gx <= Mfloor(mx / 40) + 1; gx++) for (let gz = Mfloor(mz / 40) - 1; gz <= Mfloor(mz / 40) + 1; gz++) {
        const a = segG.get(cellKey(gx, gz));
        if (a) for (let q = 0; q < a.length; q += 2) {
          const o = roads[a[q]], j = a[q + 1];
          if (a[q] === ri || o[0] !== r[0] || o.level!==r.level) continue;
          if (Mabs((o[j + 2] - o[j]) * dx + (o[j + 3] - o[j + 1]) * dz) < 0.94 * Mhypot(o[j + 2] - o[j], o[j + 3] - o[j + 1])) continue;
          const p = segProj(mx, mz, o[j], o[j + 1], o[j + 2], o[j + 3]), d = Msqrt(p[3]);
          if (p[0] > 0 && p[0] < 1 && d > 4 && d < Mmax(r[1], o[1]) * (k ? 1.8 : 1) && d < bd) { bd = d; side = (p[1] - mx) * -dz + (p[2] - mz) * dx; }
        }
      }
      if (bd < Infinity) { hit++; sep += bd; if (side < 0) left++; }
    }
    return k ? [k, hit >= n * 0.6 ? sep / hit : 0] : hit >= n * 0.6 ? [left * 2 >= hit ? 1 : -1, sep / hit] : null;
  };
  const oneWay = [];
  for (let ri = 0; ri < roads.length; ri++) { if (!(ri & 511)) yield; oneWay.push(oneWayOf(roads[ri], ri)); }
  const pushPair = (u, v, cls, w, arr, ow, ri, ring, onDeck) => {
    if (u === v || arr.length < 4) return;
    // 30m 안에서 되돌아가는(130도 넘게 꺾이는) 꼭짓점이 있는 구간은 지도 선 오류(교차로 고리 등)라 차가 서로 겹쳐 달리므로 뺀다.
    for (let i = 2; i + 3 < arr.length; i += 2) {
      const ax = arr[i] - arr[i - 2], az = arr[i + 1] - arr[i - 1], bx = arr[i + 2] - arr[i], bz = arr[i + 3] - arr[i + 1], la = Mhypot(ax, az), lb = Mhypot(bx, bz);
      if (ax * bx + az * bz < -0.64 * la * lb && Mmin(la, lb) < 30) return;
    }
    const pts = fArr(arr.length), h = classifyHanEdge(pts.set(arr) || pts);
    if (h === 2) { maskedHanEdges += 2; return; }
    // The two one-lane U-turns on Nodeul Island inherit the 18 m
    // carriageway width in mapRoads. Match their start coordinates, not IDs.
    if (h && arr.length>=10 && (arr[0]===-1670 && arr[1]===5366 || arr[0]===-1708 && arr[1]===5491)) w = 3.8;
    if (ri===1338 && arr[0]===-665 && arr[1]===5336) w=12.5;
    // Wonhyo A2 has two lanes per direction. The 11 m generic road
    // width would paint a third lane into the opposite carriageway.
    if (ow && w===11 && (arr[0]===-3374 && arr[1]===4725 || arr[0]===-2390 && arr[1]===4070 ||
        arr[0]===-2383 && arr[1]===4075 || arr[0]===-2307 && arr[1]===4017 ||
        arr[0]===-3761 && arr[1]===5008 || arr[0]===-3373 && arr[1]===4714)) w=6.5;
    const n = arr.length, rev = fArr(n);
    for (let i = 0; i < n; i += 2) { rev[n - 2 - i] = arr[i]; rev[n - 1 - i] = arr[i + 1]; }
    for (const [a, b, P, s] of [[u, v, pts, 1], [v, u, rev, -1]]) {
      if (ow && ow[0] !== s) continue;
      const e = mkEdge(edges.length, a, b, cls, w, P, null, ring);
      if (!e) return;
      // a regional road that turns sharply at one of its own points is driven round the corner (sharpBends below)
      if (opt?.arms && !ring && n > 4 && e.L >= 2 * ROUND && sharp(P, e.cumLen, e.L)) e.rb = 1;
      // A long motorway can bend hundreds of metres away from the
      // chord midpoint. Keep its spatial index on the driven route.
      if (!cls && n>4) {
        const mid=[];
        sampleEdgeAt(e,[e.L*.5],mid);
        e.mx=mid[0]; e.mz=mid[1];
      }
      // 노량진 고가 진출입로. 7.5m 상판 밑의 지상 연석을 표본에 섞지 않는다.
      if (cls === 0 && w === 7.5 && (
          P[0] === -3590 && P[1] === 5608 && P[n-2] === -3348 && P[n-1] === 5636 ||
          P[0] === -3228 && P[1] === 5616 && P[n-2] === -2943 && P[n-1] === 5455)) {
        e.cr = e.cl = w * .5;
      }
      // Where viaducts or ramps overlap ground roads, a top-down collider
      // cannot identify which lane is usable. Prefer a surveyed side fit.
      const sides = opt?.laneBounds?.[ri];
      if (ow && sides) { [e.cl,e.cr] = sides; e.fitted = 1; if (sides[2]) e.fitLanes = sides[2]; }
      e.bridge = h === 1; e.ri = ri; if (ow) ow[1] ? e.sep = ow[1] : e.ow = 1;
      // The metres of deck above dry land include the two forks.
      // They need the deck height before a vehicle reaches the water.
      if (onDeck && (h || bridgeSurfaceAt(P[0],P[1],0) != null || bridgeSurfaceAt(P[n-2],P[n-1],0) != null)) {
        e.bridge = true;
        e.fitted = e.ow = 1; e.sep = 0;
        e.cl = e.cr = Mmin(w*.5,5.15);
        e.deckLanes = Mround(w/3.5);
      }
      // Each restored one-way link owns a unique negative road number.
      // Adding streets elsewhere shifts these edges in the graph. Keep
      // route and stop choices stable, with a nonnegative seed for dwell.
      if (ri <= -5) e.krSeed = ri >>> 0;
      // Fitted one-way decks have no common median with the street below.
      if (opt?.deckLanes?.[ri] != null) {
        e.deckLanes = opt.deckLanes[ri];
        if (ow && e.deckLanes) { e.sep = 0; e.ow = 1; }
      }
      edges.push(e); nodes[e.u][3].push(e.id);
    }
  };
  // 회전부는 7 m보다 짧은 호가 있어 일반 노드 병합 전에 등록한다.
  for (const [p, radius] of ringOf) nodeAt(p[2], p[3], p[0], radius);
  // A regional roundabout is one closed line (r.ring, traffic-ext/regional.js). Its entries come first, for the same reason.
  const joins = (r, i) => r.ringStops ? r.ringStops.has(i) : !r.level && (cellTouch.get(k4(r[i], r[i + 1])) || 0) >= 2;
  for (const r of roads) if (r.ring) for (let i = 2; i < r.length; i += 2) if (joins(r, i)) nodeAt(r[i], r[i + 1], r[0], r.ring);
  const addLink = (P, i, ow = true) => {
    const c = P[0], ring = ringOf.get(P);
    pushPair(nodeAt(P[2], P[3], c, ring), nodeAt(P.at(-2), P.at(-1), c, ring),
      c, P[1], P.slice(2), ow ? [1, 0] : null, i, ring);
  };
  for (let ri = 0; ri < roads.length; ri++) {
    if (!(ri & 255)) yield;
    const P = roads[ri], i = rI[ri];
    if (ringOf.has(P) || i === -2) { addLink(P, i); continue; }
    let run = [P[2], P[3]], u = nodeAt(P[2], P[3], P[0],P.ring,P.routed);
    for (let i = 4; i + 1 < P.length; i += 2) {
      const x = P[i], z = P[i + 1];
      run.push(x, z);
      if (i + 2 >= P.length || joins(P, i)) {
        const v = nodeAt(x, z, P[0],P.ring,P.routed);
        // At Seoul Arts Center the 5.4 m connector (12014) folds into the
        // next northbound node. Include the last bend on both incoming paths.
        if (x === 3088 && z === 9469 && (rI[ri] === 12017 || rI[ri] === 12020) &&
            nodes[v][0] === 3086 && nodes[v][1] === 9464) run.push(3086,9464);
        pushPair(u, v, P[0], P[1], run, oneWay[ri], rI[ri], P.ring,P.onDeck);
        u = v; run = [x, z];
      }
    }
  }
  // 광진교 북단. 강변북로와 입체 교차하는 c_23_4의 본선 두 조각과
  // c_22_4의 지상 연결로를 원래 방향대로 붙인다. 기존 간선 번호는 유지한다.
  if (mapRoads?.[14106]?.[2] === 11729 && mapRoads[14106][3] === 2329 &&
      mapRoads[2941]?.[2] === 11439 && mapRoads[2941][3] === 2219) {
    const main = nodeAt(11729,2329,2), ramp = nodeAt(11542,2258,2);
    const merge = nodeAt(11515,2249,2), bank = nodeAt(11439,2219,2);
    pushPair(main,ramp,2,14,[11729,2329,11685,2311,11568,2267,11542,2258],null,-3);
    pushPair(ramp,merge,2,16.1,[11542,2258,11515,2249],null,-3);
    pushPair(merge,bank,2,16.1,[11515,2249,11439,2219],null,-3);
  }
  const restored = [];
  // c_-2_10에서 c_-3_9까지 이촌동 진출입로. 이촌지하차도와 교차하는
  // 지상로는 청크의 차로 방향대로 이촌로에 이어 급회전을 피한다.
  if (mapRoads?.[1341]?.[2]===-1077 && mapRoads[1342]?.at(-2)===-957) {
    const link=(w,p,ow)=>{
      const road = [3,w,...p];
      restored.push(road);
      addLink(road, -4, ow);
    };
    link(7.9,[-957,5166,-976,5156,-1062,5108,-1077,5100]);
    link(12.6,[-1077,5100,-1088,5088,-1104,5064,-1124,5030,-1138,5007],false);
    link(7.9,[-1138,5007,-1141,5001,-1146,4979,-1145,4962]);
    link(7.9,[-1213,4951,-1187,4972,-1172,4981,-1151,4998,-1138,5007]);
    link(15.8,[-1349,4912,-1213,4951],false);
  }
  // Append cross-tile exits after existing roads to keep their IDs stable.
  for (const {exit} of links) if (exit) { roads.push(exit); addLink(exit, -2); }
  // 청크로 복원한 일방통행 차도. 기존 교차로, 터널과 보정 간선의 순서를 보존한다.
  for (const [i, road] of opt?.oneWayLinks?.entries() || []) {
    roads.push(road); restored.push(road); addLink(road, -5 - i);
  }
  mapRoads?.ports?.connectRamps(mapRoads,nodes,edges,mkEdge);
  // 넓은 일방로와 다른 길이 만나는 갈림길은 지도에서 한 점으로 합쳐진다.
  // 차도 안쪽이 겹치는 쪽은 두 중심선의 수직 거리까지만 왼쪽 차로로 쓴다.
  for (const e of edges) if ((e.ow || e.sep) && !e.ring && e.w >= 8) for (const id of nodes[e.v][3]) {
    const c = edges[id];
    if (c.ring || c.v === e.u || c.w < 8) continue;
    // Keep the approach's lateral speed cap through the first curved,
    // divided exit. Its own curb samples still set the lane positions.
    if (e.fitted && c.sep && c.pts.length > 4 && !c.fitted) c.afterFit = 1;
    const d = e.dx1 * c.dx0 + e.dz1 * c.dz0, sn = e.dx1 * c.dz0 - e.dz1 * c.dx0;
    // 분리도로 안쪽 차로가 양방향 진출로를 침범하는 급각 합류부는
    // 진입 쪽만 좁힌다. 진출로는 이미 중앙선 오른쪽으로 주행한다.
    // 신호 하나를 공유하는 짧은 분기 안에 정차 차량이 나타나면 직진 차로를 막는다.
    if (c.ow && c.L < c.w * 1.5 && sn > .8 && nodes[e.v][3].length > 1) c.forkFrom = e.id;
    if (e.sep) {
      // 서울대입구 동쪽처럼 시작 각도가 작은 우회전 전용 분기다.
      // 본선과 거의 나란해도 출구가 오른쪽으로 휘면 진입 전부터 끝 차로를 쓴다.
      if (e.w >= 14 && c.ow && c.w < e.w && c.L < 90 && d > .91 && sn > .1 && sn <= .4 &&
          e.dx1 * c.dz1 - e.dz1 * c.dx1 > .45 && nodes[e.v][3].length === 2) {
        const ids = nodes[e.v][3], main = edges[ids[0] === id ? ids[1] : ids[0]];
        if (main.sep && e.dx1 * main.dx0 + e.dz1 * main.dz0 > .99) {
          e.slipRight = id;
          // 바로 옆의 진출로까지 하나의 넓은 차도로 측정되는 짧은 본선이다.
          // 분리 폭이 반폭에도 못 미치면 두 도로가 겹치는 쪽에서 진출로 반폭의
          // 절반(추정)을 비워 대기 중인 버스의 뒤쪽이 진출 차로를 가리지 않게 한다.
          if (main.sep < main.w * .5 && main.L < c.L) main.slipLimit = main.w * .5 - c.w * .25;
        }
      }
      // 두 축이 30도 이내로 나란히 붙는 구간에 한정한다(추정).
      // 일반 교차로까지 좁히면 광화문처럼 대기 줄이 교차로를 막는다.
      if (!c.ow && !c.sep && !c.ys && d < -0.866 && sn < -0.18) e.forkEnd = Mmin(e.forkEnd ?? 1, -sn);
      continue;
    }
    if (c.ow && d < -0.75 && sn < -0.18) {
      // 급각으로 갈라지는 두 일방로는 각 이등분선까지만 쓴다 (거리 s에서 폭 s tan(각도/2)).
      // 두 축 사이 거리 전체(sin)를 양쪽이 다 쓰면 왕십리에서 정지선 대기 차와 나가는 차가 겹쳤다.
      const half = -sn / (1 - d);
      e.forkEnd = Mmin(e.forkEnd ?? 1, half);
      c.forkStart = Mmin(c.forkStart ?? 1, half);
    }
    // 강남역 동쪽처럼 일방 진입로와 분리 진출로가 한 점에서 갈라지면
    // 두 안쪽 차로가 같은 공간을 쓴다. 두 도로 축의 각 이등분선까지만
    // 각 차도를 허용한다. 거리 s에서 폭은 s tan(각도/2)이다.
    if (c.sep && !e.ys && !c.ys && d < -0.866 && sn < -0.18) {
      const slope = -sn / (1 - d);
      e.forkEnd = Mmin(e.forkEnd ?? 1, slope);
      c.forkStart = Mmin(c.forkStart ?? 1, slope);
    }
    // 맞은편 진입로가 출구 오른쪽에 붙으면 연석 탐색에 그 차도까지 잡힌다.
    // 분리도로의 바깥 차로는 지도에 있는 반폭을 넘지 않게 한다.
    if (c.sep && d < -0.75 && sn > 0.18) c.forkOuter = true;
    // Where a divided exit opens on the right, end the approach at
    // the angle bisector. The exit keeps its mapped width. If both
    // sides narrow, laneRight keeps the outside open for long turns.
    if (!e.ys && !c.ys && (c.ow || c.sep) && d < -.866 && sn > .18) {
      const slope = sn / (1 - d);
      e.taperEnd = Mmin(e.taperEnd ?? 1, slope);
    }
  }
  const campusBox = new Map((zones || []).filter(z => z.poly).map(({ poly: P }) => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 2) { b[0] = Mmin(b[0], P[i]); b[1] = Mmin(b[1], P[i + 1]); b[2] = Mmax(b[2], P[i]); b[3] = Mmax(b[3], P[i + 1]); }
    return [P, b];
  }));
  const inCampus = (x, z) => (zones || []).some(({ poly: P }) => {
    const b = P && campusBox.get(P);
    if (!b || P.length < 6 || x < b[0] || x > b[2] || z < b[1] || z > b[3] || !pointInPoly(x, z, P)) return false;
    for (let i = 0; i < P.length; i += 2) if (segProj(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])[3] <= 900) return false;
    return true;
  });
  const candNodes = [], candGrid = new Map();
  // [BLDG-B] opt.arms (regional graphs only): count a junction's arms over incoming edges too. OSM dual carriageways come one way
  // (Tangjeong by Cheonan-Asan station, 2026-12-13), so their junction nodes have 2 outgoing edges and never took a light.
  // An incoming edge is an arm pointing back along it; arms within 25 degrees are one arm. Seoul does not set opt.arms.
  // Only nodes with a one-way arm in (no edge back to where it came from) and a two-way side road use this; the others keep the
  // out-edge rule, so junctions of one-way carriageways only (Busan New Port's container roads, tests/regional-port-freight.mjs)
  // get the lights they had before.
  const inL = opt?.arms ? nodes.map(() => []) : null;
  if (inL) for (const e of edges) inL[e.v].push(e);
  const armsCross = n => {
    const A = [];
    for (const id of n[3]) A.push([edges[id].dx0, edges[id].dz0]);
    for (const e of inL[n[5]]) A.push([-e.dx1, -e.dz1]);
    const U = [];
    for (const a of A) if (!U.some(u => u[0] * a[0] + u[1] * a[1] > 0.9)) U.push(a);
    return U.length >= 3 && U.some((u, i) => U.some((v, j) => j > i && Mabs(u[0] * v[0] + u[1] * v[1]) < 0.72));
  };
  for (const n of nodes) {
    if (!(n[5] & 127)) yield;
    if (n.ring || n[2] > 2 || inCampus(n[0], n[1])) continue;
    if (inL && n[3].length && inL[n[5]].some(e => !n[3].some(id => edges[id].v === e.u)) && n[3].some(id => inL[n[5]].some(e => e.u === edges[id].v))) { if (armsCross(n)) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); } continue; }
    if (n[3].length < 3) continue;
    let md = 1, e0 = edges[n[3][0]];
    for (let i = 1; i < n[3].length; i++) md = Mmin(md, Mabs(e0.dx0 * edges[n[3][i]].dx0 + e0.dz0 * edges[n[3][i]].dz0));
    if (md < 0.72) { candNodes.push(n); pushMap(candGrid, kF(n[0], n[1], 40), n); }
  }
  const lights = [], used = new Uint8Array(nodes.length);
  const { cellAt, pack } = yield* signalRoadCells(roads);
  const clearRoad = (px, pz) => {
    const at = cellAt.get(kF(px, pz, 100));
    if (at === undefined) return true;
    for (let q = at + 1, end = q + pack[at]; q < end; q += 2) { const P = roads[pack[q]], i = pack[q + 1]; if (segProj(px, pz, P[i], P[i + 1], P[i + 2], P[i + 3])[3] < (P[1] * 0.5 + 1.25) ** 2) return false; }
    return true;
  };
  let nLook = 0;
  for (const nd of candNodes) {
    if (!(++nLook & 127)) yield;
    if (used[nd[5]]) continue;
    let sx = nd[0], sz = nd[1], cnt = 1, maxW = 8; used[nd[5]] = 1;
    const cl = [nd];
    eachNear(candGrid, Mfloor(nd[0] / 40), Mfloor(nd[1] / 40), o => {
      if (!used[o[5]] && (o[0] - nd[0]) ** 2 + (o[1] - nd[1]) ** 2 < 1444) { used[o[5]] = 1; cl.push(o); sx += o[0]; sz += o[1]; cnt++; }
    });
    const cx = sx / cnt, cz = sz / cnt, e0 = edges[nd[3][0]], lid = lights.length;
    let opposite;
    if (inL && nd[3].length >= 4) for (const id of nd[3]) {
      const e = edges[id];
      if (e.c <= 2 && e.w >= e0.w * .8 && e.dx0*e0.dx0 + e.dz0*e0.dz0 < (opposite ? opposite.dx0*e0.dx0 + opposite.dz0*e0.dz0 : -.8)) opposite=e;
    }
    const ang0 = opposite ? Matan2(e0.dx0-opposite.dx0,e0.dz0-opposite.dz0) : Matan2(e0.dx0,e0.dz0);
    for (const c of cl) { c[4] = lid; for (const eid of c[3]) maxW = Mmax(maxW, edges[eid].w); }
    const flags = SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT;
    const spanM = Mmax(11, maxW * 0.65 + 4);
    const heads = placeIntersectionHeads(cx, cz, ang0, spanM, true, clearRoad);
    lights.push([cx, cz, Msin(ang0), Mcos(ang0), corridorOffset(cx, cz, flags), heads, flags, spanM, -1]);
  }
  const BUCKET = 250, edgeBuckets = new Map(), busStops = [];
  for (const e of edges) {
    if (!(e.id & 2047)) yield;
    // Resolve only directed neighbours of this exact junction. A changed
    // map or a split road cannot create a link across an unrelated level.
    const lanes = opt?.laneRoutes?.[e.ri];
    if (lanes) {
      const paths = lanes.map(([ri, lane]) => [edges[nodes[e.v][3].find(id => edges[id].ri === ri)], lane]);
      if (paths.every(([next]) => next)) e.laneRoutes = paths;
    }
    const lid = nodes[e.v][4];
    if (lid >= 0) { const L = lights[lid]; e.el = lid; e.ea = Mabs(e.dx1 * L[2] + e.dz1 * L[3]) >= (inL ? Math.SQRT1_2 : 0.65) ? 0 : 1; }
    pushMap(edgeBuckets, kF(e.mx, e.mz, BUCKET), e.id);
  }
  for (const st of places || []) if (st.kind === 'station' || st.kind === 'gu') {
    let best = null, bs = 0, bd = 9025;
    eachNear(edgeBuckets, Mfloor(st.x / BUCKET), Mfloor(st.z / BUCKET), eid => {
      const e = edges[eid], P = e.pts;
      if (!e.b || e.L < 35) return;
      for (let i = 0; i + 3 < P.length; i += 2) { const p = segProj(st.x, st.z, P[i], P[i + 1], P[i + 2], P[i + 3]); if (p[3] < bd) { bd = p[3]; best = e; bs = e.cumLen[i >> 1] + p[0] * Msqrt(p[4]); } }
    });
    if (best && best.stopS < 0) {
      best.stopS = Mmin(best.L - 18, Mmax(18, bs));
      best.sn = `${st.name}${st.kind === 'station' ? '역' : ''} 정류소`;
      busStops.push({ name: best.sn, edgeId: best.id, x: st.x, z: st.z });
    }
  }
  yield;
  // 빌드 전용 격자는 반환되는 clearRoad 클로저가 같은 스코프를 붙잡아 남으므로 비운다(약 4MB)
  [cellTouch, nodeGrid, segG, candGrid].map(m => m.clear());
  // 곧게 이어지는 두 간선은 맞닿는 점에서 같은 방향(두 방향의 평균)을 쓴다: 바깥 차로가 꺾인 이음매에서 앞뒤로 건너뛰지 않게 (중앙선에서 6 m 떨어진 차로가 6도 꺾임에서 0.7 m)
  const inE = new Map();
  for (const e of edges) { if (!(e?.id & 4095)) yield; if (e) { let a = inE.get(e.v); if (!a) inE.set(e.v, a = []); a.push(e); } }
  for (const o of edges) {
    if (!(o?.id & 4095)) yield;
    if (!o) continue;
    let b = null, bd = .96;
    for (const i of inE.get(o.u) || []) { const d = i.dx1 * o.dx0 + i.dz1 * o.dz0; if (d > bd && i.u !== o.v) { bd = d; b = i; } }
    if (b && !b.j1) { const x = b.dx1 + o.dx0, z = b.dz1 + o.dz0, l = Mhypot(x, z); o.j0 = b.j1 = [x / l, z / l]; }
  }
  // A list that grew by push keeps room for up to 17 entries it never gets: the finished ones are copied at their real length.
  for (const n of nodes) n[3] = n[3].slice();
  for (const [k, a] of edgeBuckets) edgeBuckets.set(k, a.slice());
  return { nodes, edges, lights, busStops, edgeBuckets, maskedHanEdges, clearRoad, restored };
}

// A road that turns sharply at one of its own points (a lane drawn with a 40 degree corner and no junction there) is driven round,
// not through, the corner: the line is averaged over ROUND metres either way, so the path is one curve and the heading turns along
// it. The corner is cut by ROUND / 2 x sin(half the turn): .7 m at 47 degrees, 1.2 m at 90. ROUND is an estimate, chosen so that a
// car in the inside lane of a two lane road stays on the road. Nothing changes within ROUND metres of either end, where the next
// road and the turn curves take over, nor on rings, fitted roads and decks, which have their own shapes.
export const ROUND = 3.5, SHARP = .94; // SHARP: cosine of the turn (20 degrees) from which a point counts
const at = (P, C, u, o) => { let k = 0; while (k + 2 < C.length && C[k + 1] < u) k++; const g = Mmax(.01, C[k + 1] - C[k]), f = (u - C[k]) / g; o[0] = P[2 * k] + (P[2 * k + 2] - P[2 * k]) * f; o[1] = P[2 * k + 1] + (P[2 * k + 3] - P[2 * k + 1]) * f; return k; };
const _a = [0, 0], _b = [0, 0];
// Found once, when a regional graph is made (opt.arms): rb 1 on the roads that have such a point, one in ten there.
function sharp(P, C, L) {
  for (let i = 1; i + 1 < C.length; i++) {
    const a = Mmax(0, C[i] - ROUND), b = Mmin(L, C[i] + ROUND); if (b - a < 1) continue;
    at(P, C, a, _a); at(P, C, a + .5, _b); const ix = _b[0] - _a[0], iz = _b[1] - _a[1]; at(P, C, b - .5, _a); at(P, C, b, _b);
    const ox = _b[0] - _a[0], oz = _b[1] - _a[1];
    if ((ix * ox + iz * oz) / ((Mhypot(ix, iz) * Mhypot(ox, oz)) || 1) < SHARP) return true;
  }
  return false;
}
// Regional roads only: they are drawn lines with nothing surveyed, and every corner measured so far was on one. Seoul's
// junctions are fitted to surveyed lanes and its tests hold the path there to centimetres (tests/traffic-snu.mjs,
// traffic-fork-clearance.mjs), so Seoul is left as it is. Heights and fitted lanes arrive after the road is made: asked every time.
export const sharpBends = e => e.rb === 1 && !e.ys && !e.fitted && !e.ring ? 1 : 0;
// motion[0..13]: 0:distance 1:speed 2:dwell 3:stopCooldown 4:x 5:y 6:z 7:tx 8:tz 9:yaw 10:pitch 11:pitchRise 12:matrixPitch 13:matrixYaw
export function sampleEdgeAt(e, motion, out) {
  const s = motion[0], P = e.pts, C = e.cumLen, clamped = Mmax(0, Mmin(e.L, s));
  let idx = 0;
  for (let i = 1; i < C.length; i++) { idx = i - 1; if (C[i] >= clamped) break; }
  const s0 = C[idx], seg = Mmax(0.01, C[idx + 1] - s0), t = (clamped - s0) / seg;
  const ax = P[idx * 2], az = P[idx * 2 + 1], bx = P[idx * 2 + 2], bz = P[idx * 2 + 3];
  out[0] = ax + (bx - ax) * t; out[1] = az + (bz - az) * t; out[2] = (bx - ax) / seg; out[3] = (bz - az) / seg;
  // Cutting a circulating lane at an approach leaves short chords. Its
  // tangent must keep turning even near the middle of a short chord.
  if (e.ring && e.circle && !e.ys) {
    const x = out[0] - e.circle.x, z = out[1] - e.circle.z, r = 1 / Msqrt(x*x + z*z);
    out[2] = z * r;
    out[3] = -x * r;
    return;
  }
  // End the mean at the last stored sample. A Float32 length can round just below e.L,
  // leaving a sliver missing from the numerator that shifts distant roads by metres.
  const sb = C.length > 2 && sharpBends(e) === 1, h = sb ? Mmin(ROUND, clamped, C[C.length - 1] - clamped) : 0;
  if (h > .25) {
    // the mean of the line from h behind to h ahead, and the direction between those two ends
    const a = clamped - h, b = clamped + h; let k = idx, x = 0, z = 0; while (k > 0 && C[k] > a) k--;
    for (; k + 1 < C.length && C[k] < b; k++) {
      const lo = Mmax(a, C[k]), hi = Mmin(b, C[k + 1]); if (hi <= lo) continue;
      const g = Mmax(.01, C[k + 1] - C[k]), f = ((lo + hi) * .5 - C[k]) / g, w = hi - lo;
      x += (P[2 * k] + (P[2 * k + 2] - P[2 * k]) * f) * w; z += (P[2 * k + 1] + (P[2 * k + 3] - P[2 * k + 1]) * f) * w;
    }
    at(P, C, a, _a); at(P, C, b, _b); const dx = _b[0] - _a[0], dz = _b[1] - _a[1], l = Mhypot(dx, dz);
    out[0] = x / (2 * h); out[1] = z / (2 * h); if (l > .05) { out[2] = dx / l; out[3] = dz / l; }
  }
  // A lane away from the road's centre would otherwise jump sideways at
  // every polyline vertex (1 m for a lane 3 m out on a 20 degree bend).
  // Interpolate its normals between midpoints on every road.
  else if (C.length > 2 && !sb) {
    const j = idx + (t < .5 ? -1 : 1);
    if (j >= 0 && j + 1 < C.length) {
      // Adjacent arc segments can differ by a factor of twenty.
      const i = 2 * j, len = C[j + 1] - C[j] || 1;
      // Blend only within 15 m of the vertex: over half of a long segment the normal (and the body) turned far off the
      // segment the car actually follows, a 15 deg crab on a 62 m piece with the lane 5 m off the line (Yeouido 13733).
      const f = e.ring ? Mabs(t - .5) * 2 * seg / (seg + len) : Mmax(0, .5 - (t < .5 ? t : 1 - t) * seg / (2 * Mmin(15, seg * .5, len * .5))), r = f / len;
      const x = out[2] * (1-f) + (P[i+2] - P[i]) * r, z = out[3] * (1-f) + (P[i+3] - P[i+1]) * r;
      const l = Mhypot(x, z) || 1;
      out[2] = x / l; out[3] = z / l;
    }
  }
  const J = idx ? null : t < .5 ? e.j0 : null, K = idx + 2 < C.length || t < .5 ? null : e.j1, Q = J || K;
  if (Q) { const f = Mmax(0, 1 - (J ? t : 1 - t) * seg / Mmin(10, seg * .5)), x = out[2] * (1 - f) + Q[0] * f, z = out[3] * (1 - f) + Q[1] * f, l = Mhypot(x, z) || 1; out[2] = x / l; out[3] = z / l; }
  if (e.ys) { out[4] = e.ys[idx] + (e.ys[idx + 1] - e.ys[idx]) * t; out[5] = (e.ys[idx + 1] - e.ys[idx]) / seg; }
}

// Where a road with sharp bends has to be driven slowly: [distance along it, speed, ...], the speed at which the bend pushes
// sideways with 3.5 m/s2 (the figure the turn curves of junctions use; estimate), never under 4 m/s. Found once a road, by walking
// the rounded line a metre at a time.
const _m = [0], _o = [0, 0, 0, 0, 0, 0];
export function bendSpeeds(e) {
  if (!sharpBends(e)) return null;
  const have = e.bv; if (have !== undefined) return have;
  const out = []; let px = 0, pz = 0, best = 0, bestS = 0;
  for (let s = 0; s <= e.L; s += 1) {
    _m[0] = s; sampleEdgeAt(e, _m, _o); const tx = _o[2], tz = _o[3];
    const k = s ? Math.acos(Mmax(-1, Mmin(1, tx * px + tz * pz))) : 0; px = tx; pz = tz;          // radians a metre
    if (k > 1 / 40) { if (k > best) { best = k; bestS = s - .5; } }
    else if (best) { out.push(bestS, Mmax(4, Math.sqrt(3.5 / best))); best = 0; }
  }
  if (best) out.push(bestS, Mmax(4, Math.sqrt(3.5 / best)));
  return e.bv = out.length ? out : null;
}
