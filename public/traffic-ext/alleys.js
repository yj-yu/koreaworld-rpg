// 서울 골목 (번들 밖, src/traffic/index.js가 부른다). 서울의 교통 그래프는 manifest.mapRoads, 곧 큰길(등급 0~2)만으로 만든다. 그려진 골목(등급 3, 4)은
// 그 안에 없어서 승용차도 구급차도 순찰차도 골목에 들어갈 수 없었다(논현동 37.512362, 127.034603: 둘레 골목 40 km가 통째로 빠져 있었다).
// 여기서는 플레이어 둘레 R m의 골목을 청크 도로에서 읽어 길로 만들고 큰길과 잇는다. 큰길 그래프(edges, nodes)는 건드리지 않는다: 간선 번호와 순서를 믿는
// 다른 기능이 많다. 골목 간선은 번호가 음수이고 e.ly가 있다.
//   e.ly.k 0 골목 한 방향
//          1 들머리: 큰길 간선 of의 처음부터 골목 어귀까지를 베낀 길. 이 길로 옮겨 탄 차는 of의 끝이 아니라 어귀에서 꺾는다
//          2 날머리: 어귀부터 of의 끝까지. 골목에서 나온 차가 꺾고 나면 of로 옮겨 탄다
//   e.ly.svc 진입로와 보행 거리(등급 5, 6): 구급차, 소방차, 순찰차만 다닌다. 이런 길로만 이어진 골목이 있다(북촌 계동)
//   e.ly.out 막다른 골목이 아니라 큰길로 나갈 수 있다,  e.ly.free 세워 둔 차 옆으로 남는 폭(m),  e.ly.rev 같은 골목의 반대 방향
// 추정과 단순화: 세워 둔 차의 자리(data/parking)는 추정 자료다. 좁은 골목은 한 번에 한 방향으로만 들어간다. 그래도 마주 서면 덜 물러나도 되는 쪽이 후진해 비켜 준다(giveWay). 골목 제한속도는 시속 20, 넓으면 30 km로 본다.
//
// Seoul's traffic graph holds the big roads only. This module adds the alleys round the player, joined to those roads at their mouths, without
// touching the big graph. Of two cars that meet in a narrow alley, the one with less far to go backs up to where they can pass (giveWay). api.next, turn, step and speed drive the cars there, near() and list() are for route searches (dispatch.js, pursuit.js).
const { min, max, abs, hypot, floor, ceil, round, sqrt } = Math;
export const R = 650, MOVE = 200;   // 골목을 읽는 거리, 이만큼 움직이면 다시 읽는다 (m)
const END = 10;                     // 큰길 간선의 끝에서 이 안에 있는 어귀는 그 끝의 교차로에 잇는다 (m)
const SHORT = 5;                    // 이보다 짧은 토막은 갈림길 하나로 합친다 (m)
const TILE = 2000;                  // data/parking 한 칸 (m)
const CAR = [4.7, 1.9];             // 세워 둔 차 (m)
const SLIP = 2.9;                   // 이보다 좁게 남은 골목으로는 다니지 않는다 (m). 소방차 2.5 m
const PASS = 5.8;                   // 이보다 좁으면 마주 오는 차와 비켜 갈 수 없다 (m)
const PATIENT = 8;                  // 좁은 골목 앞에서 이만큼(초) 기다려도 길이 안 나면 돌아 나온다
const SHARE = .12, HERE = .2;       // 달리는 차 가운데 골목에 있는 몫의 한도 (추정): 보통, 플레이어가 골목에 있을 때
const IN = 5;                       // 갈림길 안: 가운데에서 이만큼(m)
const TURN = 12, SIDE = 10.5;        // 폭이 SIDE m보다 좁은 골목에서 꺾는 차는 맞은편까지 휩쓴다. 마주 오는 차는 갈림길에서 TURN m 앞에 선다
const YIELD = 4, HOLD = 25;         // 마주 선 지 YIELD초면 한 대가 물러나고, 비켜 준 자리에서 길어도 HOLD초 기다린다 (추정)
const CLEAR = 3;                      // 물러나도 갈림길 가운데에서 이만큼(m)은 비워 둔다: 꺾는 차가 뒤를 스치지 않게 (추정)
const LOOK = [38, 62];              // 어귀 앞 이 거리에서 들어갈지 정한다 (m)
const seg = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, l = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / l)); return [t, hypot(a + dx * t - x, b + dz * t - z), sqrt(l)]; };
const cell = (i, j) => i * 100003 + j;

export function createAlleys(c) {
  const { edges, nodes, edgeBuckets, streamer, mkEdge, sample, laneCount, laneOffset, hash, agents, st } = c;
  let list = [], stems = new Map(), outs = new Map(), mouths = new Map(), buckets = new Map(), byKey = new Map(), ver = 0, nextId = -2e6, nextNode = 1e7;
  let job = null, stalls = [], taken = [], stallsVer = 0, bx = NaN, bz = NaN, commits = -1, dirty = false, wait = 0, count = 0, moving = 0, inside = false, px = 0, pz = 0, chaser = null;
  const me = { slot: -1, len: 4.8, motion: [0, 0, 0] }, nodeId = new Map(), tiles = new Map(), busy = new Map(), soon = new Map(), cross = new Map(), around = [], waits = new WeakMap(), gives = new WeakMap(), still = new WeakMap(), pinned = new Map(), giving = new WeakMap(), asked = new WeakMap(), backs = [], _p = [0, 0, 0, 0], stats = { builds: 0, ms: 0, in: 0, km: 0 };
  const at = (e, s) => { _p[0] = s; sample(e, _p, _p); return _p; };
  const push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

  // ---- 길 만들기. 여러 프레임에 나눈다 ----
  // The first scan can precede the regional roads. Each Seoul parking file covers one occupied
  // group of 4 by 4 chunks. Without the index use the bounds from props-ext/alley-life.js.
  function inSurvey(X, Z) {
    const chunks = globalThis.__game?.manifest?.chunks;
    if (!chunks) return abs(X) <= 10 && abs(Z) <= 8;
    for (let x = X * 4; x < X * 4 + 4; x++)
      for (let z = Z * 4; z < Z * 4 + 4; z++)
        if (chunks[x + ',' + z]) return true;
    return false;
  }
  function parked(X, Z) {
    const k = X + '_' + Z, t = tiles.get(k);
    if (t !== undefined) return t;
    if (!inSurvey(X, Z)) return null;
    tiles.set(k, null);
    fetch(c.asset(`data/parking/p_${k}.bin`)).then(r => r.ok ? r.arrayBuffer() : null).then(b => {
      if (b?.byteLength >= 8 && new DataView(b).getUint32(0, true) === 0x4b504c41) { tiles.set(k, new DataView(b)); dirty = true; }
    }).catch(() => {});
    return null;
  }
  /** 큰길 간선 e의 a m부터 b m까지를 베낀 길 */
  function part(e, a, b, u, v, k, key) {
    const old = byKey.get(key); if (old && !old.dead) return old;
    const P = [], C = e.cumLen, A = at(e, a); P.push(A[0], A[1]);
    for (let i = 0; i < C.length; i++) if (C[i] > a + .3 && C[i] < b - .3) P.push(e.pts[i * 2], e.pts[i * 2 + 1]);
    const B = at(e, b); P.push(B[0], B[1]);
    const o = mkEdge(--nextId, u, v, e.c, e.w, Float32Array.from(P)); if (!o) return null;
    o.b = false; o.sep = e.sep; o.ow = e.ow; o.nl = e.nl; o.vl = e.vl; o.vc = e.vc; if (e.sh) o.sh = e.sh;
    o.ly = { k, of: e, s0: a, out: true, free: 99, rev: null, key };
    if (k === 2 && e.el >= 0) { o.el = e.el; o.ea = e.ea; o.sr = c.stopRem(e); }
    if (k === 1 && e.el >= 0 && e.L - b < c.stopRem(e)) { o.el = e.el; o.ea = e.ea; o.sr = c.stopRem(e) - (e.L - b); } // 정지선을 지나서야 나오는 어귀
    return o;
  }
  function* build(x0, z0) {
    // 1. 큰길의 선분 격자
    const G = new Map(), S = 40, seen = new Set(), n0 = ceil((R + 700) / 250);
    for (let i = -n0; i <= n0; i++) { for (let j = -n0; j <= n0; j++) for (const id of edgeBuckets.get(cell(floor(x0 / 250) + i, floor(z0 / 250) + j)) || []) {
      const e = edges[id]; if (!e || seen.has(id) || e.dead || e.kr || e.ys || e.bridge || e.ring || e.cf || e.fitted || !e.c) continue; seen.add(id);
      for (let q = 0; q + 3 < e.pts.length; q += 2) {
        const [a, b, d, f] = e.pts.subarray(q, q + 4); if (min(a, d) > x0 + R + 520 || max(a, d) < x0 - R - 520 || min(b, f) > z0 + R + 520 || max(b, f) < z0 - R - 520) continue;
        const m = max(1, ceil(hypot(d - a, f - b) / S)), done = new Set();
        for (let t = 0; t <= m; t++) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = cell(floor((a + (d - a) * t / m) / S) + u, floor((b + (f - b) * t / m) / S) + v); if (!done.has(k)) { done.add(k); push(G, k, [e, q]); } }
      }
    } yield; }
    const roadsAt = (x, z) => { const best = new Map(); for (const [e, q] of G.get(cell(floor(x / S), floor(z / S))) || []) { const P = e.pts, [t, d, l] = seg(x, z, P[q], P[q + 1], P[q + 2], P[q + 3]), b = best.get(e); if (!b || d < b.d) best.set(e, { e, d, s: e.cumLen[q >> 1] + t * l, dx: (P[q + 2] - P[q]) / l, dz: (P[q + 3] - P[q + 1]) / l }); } return [...best.values()]; };
    // 2. 골목의 꼭짓점: 두 길이 함께 쓰는 점과 끝점이 갈림길이다
    const ways = [], V = new Map(), pts = [];
    const vertex = (x, z) => {
      const i = floor(x / 2), j = floor(z / 2); let b = -1, bd = 1.2;
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const n of V.get(cell(i + u, j + v)) || []) { const d = hypot(pts[n].x - x, pts[n].z - z); if (d < bd) { bd = d; b = n; } }
      if (b < 0) { b = pts.length; pts.push({ x, z, n: 0, end: false, link: -1, M: null, id: 0 }); push(V, cell(i, j), b); }
      return b;
    };
    for (const s of streamer.roadWaysAround(x0, z0, R)) {
      if (s.c < 3 || s.c > 6 || s.c > 4 && s.f & 1 || s.ys || s.bridge || s.f & 128 || s.pts.length < 2 || s.w < 3 || !s.pts.some(p => abs(p[0] - x0) < R && abs(p[1] - z0) < R)) continue;
      const I = s.pts.map(p => vertex(p[0], p[1])); new Set(I).forEach(i => pts[i].n++); pts[I[0]].end = pts[I.at(-1)].end = true;
      ways.push([s, I]); if (!(ways.length & 31)) yield;
    }
    // 3. 큰길에 닿는 점: 간선 끝 가까이면 그 교차로에, 가운데면 어귀로 잇는다
    for (let i = 0; i < pts.length; i++) {
      if (!(i & 63)) yield; const p = pts[i], near = roadsAt(p.x, p.z).filter(q => q.d < (p.end && p.n < 2 ? q.e.w / 2 + 4.5 : 2.5)); if (!near.length) continue;
      const d = min(...near.map(q => q.d)), L = near.filter(q => q.d < d + 1), tip = L.find(q => q.s < END || q.e.L - q.s < END);
      if (tip) p.link = tip.s < END ? tip.e.u : tip.e.v; else p.M = L;
      p.half = max(...L.map(q => q.e.w)) / 2; p.on = at(L[0].e, L[0].s).slice(0, 2); p.near = L;
    }
    yield;
    const idOf = p => { if (p.link >= 0) return p.link; if (p.id) return p.id; const k = round(p.x) + ',' + round(p.z); let n = nodeId.get(k); if (!n) nodeId.set(k, n = ++nextNode); return p.id = n; };
    // 4. 갈림길 사이마다 한 길. 양방향이면 두 간선
    const node = p => p.n > 1 || p.end || p.near, root = p => { while (p.to) p = p.to; return p; };
    for (const [s, I] of ways) for (let i = 1, a = 0, l = 0; i < I.length; i++) { // 한 갈림길이 몇 m 떨어진 두 점으로 그려진 곳은 하나로 본다
      l += hypot(pts[I[i]].x - pts[I[i - 1]].x, pts[I[i]].z - pts[I[i - 1]].z); if (i < I.length - 1 && !node(pts[I[i]])) continue;
      const p = root(pts[I[a]]), q = root(pts[I[i]]); if (l < SHORT && p !== q && !(p.near && q.near)) { if (q.near) p.to = q; else q.to = p; } a = i; l = 0;
    }
    const L = [], keep = new Set(), M = new Map(), half = new Map(), pieces = new Map();
    function piece(s, I) {
      const a = root(pts[I[0]]), b = root(pts[I.at(-1)]), u = idOf(a), v = idOf(b); if (u === v) return;
      const P = I.map(i => [pts[i].x, pts[i].z]);
      const A = a.on || [a.x, a.z], Z = b.on || [b.x, b.z]; if (hypot(A[0] - P[0][0], A[1] - P[0][1]) > .6) P.unshift(A); if (hypot(Z[0] - P.at(-1)[0], Z[1] - P.at(-1)[1]) > .6) P.push(Z);
      // 큰길 그래프에 이미 있는 길(side-roads)은 겹쳐 놓지 않는다
      const q = P.length >> 1, mx = (P[q - 1][0] + P[q][0]) / 2, mz = (P[q - 1][1] + P[q][1]) / 2, l = hypot(P[q][0] - P[q - 1][0], P[q][1] - P[q - 1][1]) || 1, dx = (P[q][0] - P[q - 1][0]) / l, dz = (P[q][1] - P[q - 1][1]) / l;
      if (roadsAt(mx, mz).some(r => r.d < max(2.5, r.e.w / 2 - 1) && abs(r.dx * dx + r.dz * dz) > .9)) return;
      // 큰길 가운데를 조금 지나쳐 그려진 골목은 끝점을 큰길로 옮기면 마지막 1 m가 되돌아간다. 차가 거기서 한 번에 돌아섰다: 접힌 점을 뺀다
      const fold = (a, b, c) => (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0;
      while (P.length > 2 && hypot(P.at(-1)[0] - P.at(-2)[0], P.at(-1)[1] - P.at(-2)[1]) < 6 && fold(P.at(-3), P.at(-2), P.at(-1))) P.splice(-2, 1);
      while (P.length > 2 && hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) < 6 && fold(P[0], P[1], P[2])) P.splice(1, 1);
      const pair = [];
      for (let rev = 0; rev < (s.o ? 1 : 2); rev++) {
        const [f, g, F] = rev ? [v, u, P.slice().reverse()] : [u, v, P], key = `${f}>${g}:${round(mx)},${round(mz)}:${round(s.w * 10)}${s.o ? 'o' : ''}${s.c > 4 ? 's' : ''}`;
        let e = byKey.get(key);
        if (!e || e.dead) {
          e = mkEdge(--nextId, f, g, min(4, s.c), s.w, Float32Array.from(F.flat()), null, 1); if (!e) continue; e.ring = 0; // ring: 6 m보다 짧은 토막도 잇는다
          e.b = false; e.ow = s.o ? 1 : 0; e.vl = (s.w < 6.5 ? 20 : 30) / 3.6; e.nl = 1; e.cr = e.cl = s.w / 2; e.ly = { k: 0, of: null, s0: 0, out: false, free: s.w, rev: null, key, tile: -1, svc: s.c > 4 };
          const j = nodes[g]?.[4]; if (j >= 0 && c.lights[j]) signal(e, j);
        }
        pair.push(e); L.push(e); keep.add(e);
      }
      if (!pair.length) return;
      if (pair[1]) { pair[0].ly.rev = pair[1]; pair[1].ly.rev = pair[0]; }
      for (const p of [a, b]) { if (p.M) M.set(idOf(p), p.M); if (p.half) half.set(idOf(p), p.half); }
      for (let i = 0; i + 1 < P.length; i++) { const m = max(1, ceil(hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 12)), done = new Set(); for (let t = 0; t <= m; t++) for (let g = -1; g <= 1; g++) for (let h = -1; h <= 1; h++) { const k = cell(floor((P[i][0] + (P[i + 1][0] - P[i][0]) * t / m) / 12) + g, floor((P[i][1] + (P[i + 1][1] - P[i][1]) * t / m) / 12) + h); if (!done.has(k)) { done.add(k); push(pieces, k, [pair[0], i * 2]); } } }
    }
    for (let w = 0; w < ways.length; w++) {
      if (!(w & 15)) yield; const [s, I] = ways[w];
      for (let i = 1, a = 0; i < I.length; i++) { const p = pts[I[i]]; if (i === I.length - 1 || node(p)) { piece(s, I.slice(a, i + 1)); a = i; } }
    }
    // 5. 세워 둔 차가 차지한 옆 자리
    const took = new Map(), F = R + 300, T0 = []; for (let X = floor((x0 - F) / TILE); X <= floor((x0 + F) / TILE); X++) for (let Z = floor((z0 - F) / TILE); Z <= floor((z0 + F) / TILE); Z++) { const t = parked(X, Z); if (t) T0.push([X, Z, t]); }
    let have = stallsVer * 1000; for (const t of tiles.values()) if (t) have++;
    // 길가에 선 노점(props-ext/stall-field.js)도 세워 둔 차처럼 옆 자리를 차지한다
    const take = (x, z, yaw) => {
      const hx = Math.sin(yaw), hz = Math.cos(yaw); let b = null, bd = Infinity; for (const [e, q] of pieces.get(cell(floor(x / 12), floor(z / 12))) || []) { const P = e.pts, [u, d, l] = seg(x, z, P[q], P[q + 1], P[q + 2], P[q + 3]); if (d < bd && d < e.w / 2 + .6 && abs((P[q + 2] - P[q]) * hx + (P[q + 3] - P[q + 1]) * hz) > .9 * l) { bd = d; b = [e, e.cumLen[q >> 1] + u * l, ((z - P[q + 1]) * (P[q + 2] - P[q]) - (x - P[q]) * (P[q + 3] - P[q + 1])) / l]; } }
      if (b) push(took, b[0], b);
    };
    for (const q of stalls) if (abs(q.x - x0) < F && abs(q.z - z0) < F) take(q.x, q.z, q.yaw);
    for (const [X, Z, t] of T0) {
      for (let i = 0, n = t.getUint32(4, true); i < n; i++) {
        if (!(i & 255)) yield; const o = 8 + i * 6, x = X * TILE + t.getUint16(o, true) * .05, z = Z * TILE + t.getUint16(o + 2, true) * .05; if (abs(x - x0) > F || abs(z - z0) > F) continue;
        take(x, z, t.getUint8(o + 4) / 256 * 6.2832);
      }
    }
    for (const e of L) if (e.ly.k === 0 && e.ly.tile !== have) { e.ly.tile = have; const own = took.get(e), other = !own && e.ly.rev && took.get(e.ly.rev); room(e, own || (other || []).map(([, s, o]) => [e, e.L - s, -o])); }
    yield;
    // 6. 어귀마다 들머리와 날머리
    const T = new Map(), O = new Map(), add = e => { L.push(e); keep.add(e); }, from = new Map(), into = new Map();
    for (const e of L) { push(from, e.u, e); push(into, e.v, e); }
    let k = 0;
    for (const [v, P] of M) {
      if (!(++k & 15)) yield;
      for (const { e, s } of P) {
        const i = from.get(v)?.some(a => !sharp(e, s, a, 1) && open(a)), o = into.get(v)?.some(a => !sharp(e, s, a, -1) && open(a)), q = `${e.id}:${round(s)}`;
        if (i) { const a = part(e, 0, s, e.u, v, 1, 'i' + q); if (a) { add(a); push(T, e, a); } }
        if (o) { const a = part(e, s, e.L, v, e.v, 2, 'o' + q); if (a) add(a); }
      }
    }
    // 7. 달리고 있는 차가 쓰는 길은 멀어져도 남긴다
    for (const a of [...agents, ...(c.aid || [])]) if (a.active || a.em) for (const e of [a.edge, a.nx, a.n2]) if (e?.ly && !e.dead && !keep.has(e)) add(e);
    for (const r of c.runs?.() || []) for (const e of [r.plan?.e, ...(r.plan?.tree?.keys() || [])]) if (e?.ly && !e.dead && !keep.has(e)) add(e);
    const B = new Map(), K = new Map(), back = new Map(), Q = [];
    for (const e of L) { push(O, e.u, e); push(back, e.v, e); K.set(e.ly.key, e); push(B, cell(floor(e.mx / 250), floor(e.mz / 250)), e); }
    yield;
    // 8. 큰길로 나갈 수 있는 골목: 날머리와 큰길 교차로에서 거꾸로
    for (const e of L) if (!e.ly.k) e.ly.out = false;
    for (const e of L) if (!e.ly.k && !e.ly.out && !e.ly.svc && open(e) && (nodes[e.v]?.[3].some(id => fine(e, edges[id])) || O.get(e.v)?.some(o => o.ly.k === 2 && fine(e, o)))) { e.ly.out = true; Q.push(e); }
    while (Q.length) { const e = Q.pop(); for (const a of back.get(e.u) || []) if (!a.ly.k && !a.ly.out && !a.ly.svc && a !== e.ly.rev && open(a) && fine(a, e)) { a.ly.out = true; Q.push(a); } }
    for (const e of list) if (!keep.has(e)) e.dead = 1;
    list = L; stems = T; outs = O; mouths = half; buckets = B; byKey = K; ver++; stats.builds++; stats.km = L.reduce((s, e) => s + (e.ly.k ? 0 : e.L / (e.ow ? 1 : 2)), 0) / 1000;
  }
  /** 큰길 e의 s 자리에서 골목 a로(1), 골목 a에서 큰길로(-1) 꺾는 각이 너무 날카로운가. 중앙분리대 건너편 골목도 잇지 않는다 */
  function sharp(e, s, a, dir) {
    const p = at(e, s), x = dir > 0 ? a.dx0 : a.dx1, z = dir > 0 ? a.dz0 : a.dz1; if (p[2] * x + p[3] * z < -.5) return true;
    const right = (z * p[2] - x * p[3]) * dir; return !!e.sep && right < 0;
  }
  const open = e => !e.ly || e.ly.free >= SLIP;
  function signal(e, j) { const l = c.lights[j]; e.el = j; e.ea = abs(e.dx1 * l[2] + e.dz1 * l[3]) >= .65 ? 0 : 1; }
  /** 세워 둔 차 [길, s, 옆으로 o m(오른쪽이 +)] 옆으로 남는 자리를 2.5 m마다 */
  function room(e, C) {
    const n = max(2, ceil(e.L / 2.5) + 1), r = new Float32Array(n).fill(e.w / 2), l = new Float32Array(n).fill(e.w / 2); let free = e.w;
    for (const [, s, o] of C) for (let i = 0; i < n; i++) if (abs(e.L * i / (n - 1) - s) < CAR[0] / 2 + 2) { if (o > 0) r[i] = min(r[i], o - CAR[1] / 2); else l[i] = min(l[i], -o - CAR[1] / 2); }
    for (let i = 0; i < n; i++) free = min(free, r[i] + l[i]);
    e.crA = r; e.clA = l; e.ly.free = free;
  }

  // ---- 갈 길 고르기 ----
  const dot = (a, b) => a.dx1 * b.dx0 + a.dz1 * b.dz0, turnR = (a, b) => a.dx1 * b.dz0 - a.dz1 * b.dx0; // + 오른쪽
  const wide = e => e.sep || e.ow && e.w > 8 || laneCount(e) > 1;
  /** 길이 이어지고 꺾을 수 있나: 누구든 */
  function joins(a, b) {
    if (!b || b.dead || b.cf || b.ys || !open(b) || a.ly?.k === 1 && b.ly?.k) return false;
    if (b.ly && b.ly.rev === a) return true;
    return dot(a, b) > -.5;
  }
  /** 신호 없이 큰길을 가로지르거나 왼쪽으로 꺾지 않는다: 보통 차 */
  function fine(a, b) {
    if (!joins(a, b) || b.ly?.svc || b.ly?.rev === a || b.v === a.u) return false;
    const road = b.ly?.k === 2 || !b.ly ? b : a.ly?.k === 1 || !a.ly ? a : null;
    if (!road) return !(mouths.get(a.v) > 5.5); // 골목에서 큰길 건너 골목으로
    return a.el >= 0 && !a.ly?.k || turnR(a, b) > .25 || abs(turnR(a, b)) <= .25 && dot(a, b) > .5 && !wide(road) || !wide(road);
  }
  const fits = a => !a.isBus && !a.hw && !a.fz && a.kind !== 'garbage' && a.len < 5.7 && a.wid < 2.2;
  const free = a => a.active && !a.em && !a.home && !a.sr && !a.pursuit && !a.sch && !a.ns && !a.way && !a.hl && !a._ps, plain = a => free(a) && fits(a);
  /** 비켜 줄 수 있는 차: 골목에 든 작은 쓰레기차도 물러난다. 안 그러면 돌아서던 차와 마주 선 채 둘 다 못 나왔다 */
  const yields = a => free(a) && (fits(a) || a.kind === 'garbage' && a.len < 5.7 && a.wid < 2.2);
  /** 같은 골목에서 바로 뒤에 사이렌을 켠 차가 있나: 앞 골목이 빌 때까지 어귀에서 기다리지 않고 앞차 뒤로 바짝 당겨 길을 낸다. 예전에는 한 골목 뒤에 서서 소방차를 막았다 */
  const pushed = ag => !!ag?.edge?.ly && !!busy.get(ag.edge)?.some(a => a !== ag && a.em && a.sr && a.motion[0] < ag.motion[0]);
  /** 좁은 골목 e에 마주 오는 차나 서 있는 긴급차가 있나 */
  function facing(e, me) {
    if (e.ly?.k !== 0) return false;
    for (const a of busy.get(e) || []) if (a !== me && (a.motion[2] > 5 || a.em)) return true;
    const r = e.ly.rev; if (e.ly.free >= PASS && !(e.w < SIDE && e.L < TURN + 6)) return false; // 양 끝에서 꺾는 짧은 골목은 넓어도 한쪽씩
    if (!pushed(me)) for (const a of busy.get(e) || []) if (a !== me && (a.motion[1] < .1 || e.L < 60)) return true; // 앞에 멈춘 차가 있는 좁은 골목에 줄지어 들어가면 서로 못 나온다. 짧으면(60 m, 추정) 한 대씩 지난다: 뒤에 차가 없어야 막혔을 때 돌아 나온다
    if (!r) return false;
    for (const a of busy.get(r) || []) if (a !== me && !(giving.get(a)?.ready && a.edge === r)) return true; // 물러나 자리를 내준 차 옆으로는 지나간다
    if (!me?.cv) for (const a of soon.get(r) || []) if (a !== me && (a.cv || a.motion[1] > .3 && a.order < me?.order)) return true; // 다른 끝에서 지금 들어서는 차. 둘이 함께 들어가면 가운데서 마주 선 채 못 나온다
    return false;
  }
  const outOf = n => { const o = outs.get(n) || [], r = nodes[n]?.[3]; return r ? o.concat(r.map(id => edges[id])) : o; };
  /** 골목(과 들머리)의 끝에서 다음 길 */
  function next(ag, cur, ok) {
    const { k, of } = cur.ly; if (k === 2) return c.next(ag, of, ok);
    const assigned = ag.em || ag.home || ag.pursuit;
    let best = null, bs = -Infinity; const calm = !ag.pursuit && !ag.sr && !ag.em;
    for (const b of outOf(cur.v)) {
      // Stems duplicate the start of a main road. Normal traffic joins one
      // from that road in step() only after finding a usable exit. A siren
      // alone is not a dispatch, and does not open a service lane.
      if (!joins(cur, b)) continue;
      if (!assigned && b.ly && (b.ly.svc || b.ly.k === 1 || cur.ly.out && !b.ly.out)) continue;
      if (ok && !ok(b)) continue;
      let q = dot(cur, b) * .5 + hash(b.id, ag.slot + floor(c.now())) * .9;
      if (b.ly?.rev === cur) q -= 8;
      if (ag.pursuit) { const l = b.pts.length, X = px - b.pts[0], Z = pz - b.pts[1]; q += 2.6 * ((b.pts[l - 2] - b.pts[0]) * X + (b.pts[l - 1] - b.pts[1]) * Z) / (b.L * (hypot(X, Z) || 1)); }
      if (calm) { if (b.ly?.svc) q -= 20; if (!fine(cur, b)) q -= 6; if (b.ly && !b.ly.out) q -= 5; if (facing(b, ag)) q -= 3; if (!b.ly || b.ly.k) q += count > moving * SHARE ? 1 : .2; }
      if (q > bs) { bs = q; best = b; }
    }
    return best;
  }
  const most = () => max(4, moving * (inside ? HERE : SHARE));
  const likes = (ag, a) => count < most() && hash(a.id, ag.slot * 7 + (ag.spawnN || 0)) < (count < most() / 2 ? .45 : .2) && (a.mx - px) ** 2 + (a.mz - pz) ** 2 < 350 ** 2;
  /** 큰길 간선 cur의 끝 교차로에 닿은 골목으로 꺾을까 */
  function turn(ag, cur, ok) {
    const O = outs.get(cur.v); if (!O || !plain(ag) || ag.lane < laneCount(cur) - 1) return null;
    for (const b of O) if (!b.ly.k && b.ly.out && fine(cur, b) && turnR(cur, b) > .25 && (!ok || ok(b)) && !facing(b, ag) && likes(ag, b)) return b;
    return null;
  }
  /** 다른 간선의 s m 자리로 옮겨 탄다. 몸은 그대로 있다 */
  function move(ag, e, s) {
    let b = 0, bd = Infinity; for (let i = 0, n = laneCount(e); i < n; i++) { const d = abs(laneOffset(e, i, ag.wid, s) - ag.lo); if (d < bd) { bd = d; b = i; } }
    ag.edge = ag._le = e; ag.motion[0] = s; ag.lane = b; ag.nf = ag.n2e = ag.nx = null; ag.turn = 0; return e;
  }
  /** 매 걸음 처음에: 들머리로 옮겨 타거나 날머리에서 큰길로 돌아온다 */
  function step(ag, e) {
    const m = ag.motion, s = m[0];
    if (e.ly) {
      const { k, of, s0 } = e.ly;
      if (k === 2 && !ag.cv && s > 3) return ag.way?.get(e) && !ag.way.get(of) ? e : move(ag, of, s + s0);
      if (k === 1 && plain(ag) && e.L - s > 16 && e.L - s < 24 && !outs.get(e.v)?.some(b => !b.ly.k && b.ly.out && fine(e, b) && !facing(b, ag))) return move(ag, of, s); // 그새 골목에서 차가 나온다
      const x = ag.nx; if (k === 1 && plain(ag) && x?.ly?.k === 0 && !ag.cv && ag.nf === e && e.L - s > 14 && e.L - s < 24 && facing(x, ag)) { ag.nf = ag.nx = ag.n2 = ag.n2e = null; ag.turn = 0; } // 고른 골목만 막혔으면 어귀의 다른 골목을 고른다
      return e;
    }
    const x = ag.nx; if (x?.ly?.k === 0 && !ag.cv && ag.nf === e && plain(ag) && e.L - s < 30 && facing(x, ag)) { ag.nf = ag.nx = ag.n2 = ag.n2e = null; ag.turn = 0; } // 골목으로 꺾으려던 사이 마주 나오는 차가 생겼다
    const S = stems.get(e); if (!S) return e;
    const way = ag.pursuit ? chaser?.(e) : ag.way;
    if (way) {
      if (way.get(e) || (ag.em || ag.home)?.plan?.e === e) return e;
      for (const q of S) if (s < q.L - 5 && way.get(q)) return move(ag, q, s);
      return e;
    }
    if (ag.cv || ag.lane < laneCount(e) - 1 || !plain(ag)) return e;
    for (const q of S) if (q.L - s > LOOK[0] && q.L - s < LOOK[1] && outs.get(q.v)?.some(b => !b.ly.k && b.ly.out && fine(q, b) && !facing(b, ag) && likes(ag, b))) { move(ag, q, s); ag.lane = laneCount(q) - 1; return q; }
    return e;
  }
  /** 같은 골목의 앞차와 곧 들어갈 골목의 차 뒤에 선다. 길을 따라 잰다: 짧은 골목의 모퉁이에서는 앞차가 차 앞쪽 시야에 들지 않는다 */
  function follow(ag, e, sp) {
    const s = ag.motion[0], n = ag.nf === e ? ag.nx : null; let g = Infinity;
    if (!e.ly.k) for (const a of busy.get(e) || []) if (a !== ag && a !== me && a.edge === e && a.motion[0] > s) g = min(g, a.motion[0] - s - (a.len + ag.len) / 2);
    // 되꺾이는 짧은 골목: 앞차가 아직 모퉁이를 도는 중이면 길을 따라 잰 틈보다 차체가 가깝다. 다 돌아 나갈 때까지 선다
    for (const E of n?.ly?.k === 0 && e.L - s < 8 ? [e, n] : [e]) if (!E.ly?.k) for (const a of busy.get(E) || []) { const p = ag.motion, q = a.motion; if (a !== ag && a !== me && a.edge === E && (E !== e || q[0] > s) && p[7] * q[7] + p[8] * q[8] < -.2 && hypot(p[4] - q[4], p[6] - q[6]) < (a.len + ag.len) / 2 + 1.5) g = 0; }
    if (n?.ly?.k === 0 && e.L - s < 25) for (const a of busy.get(n) || []) if (a !== ag && a !== me && a.edge === n) g = min(g, e.L - s + a.motion[0] - (a.len + ag.len) / 2);
    return g < 25 ? min(sp, max(0, g - 1.2) * 1.15) : sp;
  }
  /** 비켜 갈 만하지만 넓지 않은 골목의 모퉁이: 꺾는 차와 마주 오는 차가 한 자리에서 만나지 않는다. 먼저 갈림길에 든 쪽이 지나간다 */
  function corner(ag, e, sp) {
    const rem = e.L - ag.motion[0], r = e.ly.rev, n = ag.nf === e ? ag.nx : null, near = q => q.ly?.k === 0 && q.w < SIDE; let stop = 0;
    if (rem > 30) return sp;
    if (near(e) && r && rem > TURN - 1.5 && e.L > TURN + 6 && cross.get(e.v)?.some(a => a !== ag && a.cv && (a.edge === r || a.nx === r))) stop = TURN;
    const b = n && near(n) && !ag.cv ? n.ly.rev : null, h = max(IN + .3, ag.len / 2 + 4.2, mouths.get(e.v) ? mouths.get(e.v) + ag.len / 2 + 1 : 0);
    if (b && b !== e && rem > h - .5 && busy.get(b)?.some(a => a !== ag && a !== me && a.edge === b && b.L - a.motion[0] < TURN - 1)) stop = max(stop, h);
    if (!stop) { gives.delete(ag); return sp; }
    if (ag.motion[1] > .3) gives.delete(ag); else if (!gives.has(ag)) gives.set(ag, c.now());
    return c.now() - (gives.get(ag) ?? c.now()) > PATIENT ? sp : min(sp, sqrt(4 * max(0, rem - stop)));
  }
  // ---- 마주 선 차: 한 대가 비켜 갈 만큼 넓은 데까지 물러난다 ----
  // 세워 둔 차 사이에서 만난 두 차는 실제로 뒤가 빈 쪽이 물러나 비켜 준다. 예전에는 30초를 마주 서 있다가 서로 스쳐 지나갔고, 모퉁이에서는 1분 넘게 풀리지 않았다
  /** 지금 자리 뒤에서 차 b와 비켜 갈 수 있는 가장 가까운 자리(m). 없으면 -1 */
  function spot(ag, e, b, from) {
    const r = e.ly.rev, h = ag.len / 2 + 1, need = (ag.wid + b.wid) / 2 + .2, s0 = ag.motion[0]; let ok = 0, tight = -1;
    for (let u = from + h; u > CLEAR - 1; u--) { // 앞쪽 3 m는 상대가 옆으로 벌어질 자리다
      ok = laneOffset(e, 0, ag.wid, u) + laneOffset(r, 0, b.wid, e.L - u) >= need ? ok + 1 : 0;
      const s = u + h;
      if (s < s0 - 1 && !behind(ag, e, s)) return tight;
      if (ok > h * 2 + 3 && s < s0 - 1) return s;
      if (ok > h * 2 && tight < 0 && s < s0 - 1) tight = s; // 좀 빠듯한 자리: 더 나은 데가 없을 때만
    }
    return tight;
  }
  const behind = (ag, e, s) => !busy.get(e)?.some(a => a !== ag && a.edge === e && a.motion[0] < ag.motion[0] && a.motion[0] > s - (a.len + ag.len) / 2 - 1.5);
  const stands = a => a.motion[1] < .1;
  /** ag와 서로 막고 선 차 */
  function rival(ag, e) {
    const r = e.ly.rev, n = ag.nf === e ? ag.nx : null, rem = e.L - ag.motion[0];
    if (!r || giving.has(ag)) return null;
    for (const b of busy.get(r) || []) if (b !== me && b.edge === r && stands(b) && !giving.has(b)) { const g = rem - b.motion[0]; if (g > 0 && g < (ag.len + b.len) / 2 + 5) return b; }
    if (n?.ly?.k === 0 && n.ly.rev && rem < TURN + 2) for (const b of busy.get(n.ly.rev) || []) if (b !== me && b.edge === n.ly.rev && stands(b) && b.nx === r && b.edge.L - b.motion[0] < TURN + 2) return b;
    return null;
  }
  /** 그런 자리가 없는 짧은 골목: 들어온 갈림길 뒤로 나간다. 뒤로 이어진 빈 골목 */
  function backOut(ag, e, b) {
    const L = TURN + ag.len / 2; if (ag.motion[0] > 70 || !behind(ag, e, 0) || cross.get(e.u)?.some(a => a !== ag && a !== b)) return null;
    for (const o of outs.get(e.u) || []) {
      const q = o.ly.rev; if (!q || q === e || o === e || o.ly.k || o.ly.svc || !open(q) || q.L < L + ag.len || b.nx === o || q.dx1 * e.dx0 + q.dz1 * e.dz0 < -.2) continue;
      if (!busy.get(q)?.length && !busy.get(o)?.length && !soon.get(q)?.length) return q;
    }
    return null;
  }
  /** b를 비켜 주려면 어디까지: { e 서는 길, s 그 위의 자리, d 물러날 거리 } */
  function plan(ag, e, b) {
    if (!yields(ag)) return null;
    const m0 = ag.motion[0], s = spot(ag, e, b, min(m0 - 1, e.L - TURN - ag.len / 2)); if (s > 0) return { e, s, d: m0 - s };
    const q = backOut(ag, e, b), l = TURN + ag.len / 2; return q && { e: q, s: q.L - l, d: m0 + l };
  }
  function giveWay(ag, e, by) {
    const m = ag.motion, T = c.turns?.(); if (!T || !yields(ag)) return;
    let b = by || pinned.get(ag), to = null;
    if (b && !by) { const s = max(ag.len / 2 + CLEAR, m[0] - 7); if (m[0] - s > 2 && behind(ag, e, s)) to = { e, s, d: m[0] - s }; } // 돌아서는 차의 자리를 막고 섰다
    if (!to && (b = by || rival(ag, e))) {
      to = plan(ag, e, b); const q = !by && plan(b, b.edge, ag);
      if (!to && q) return giveWay(b, b.edge, ag); // 양 끝이 막힌 짧은 골목에 갇힌 차: 들어오려고 기다리는 차가 물러난다
      if (q && (q.d < to.d || q.d === to.d && b.order < ag.order)) return; // 상대가 덜 물러나도 된다
    }
    if (!to) return;
    const P = [], p0 = at(e, m[0]), dx = m[4] - p0[0], dz = m[6] - p0[1], h0 = Math.atan2(m[8], m[7]), n = max(2, ceil(to.d / .25)), wrap = a => a - round(a / 6.283185307) * 6.283185307;
    for (let i = 0, s = 0; i <= n; i++) {
      const d = to.d * i / n, on = d <= m[0] || to.e === e ? e : to.e, u = on === e ? m[0] - d : on.L - (d - m[0]), p = at(on, u), o = laneOffset(on, 0, ag.wid, u), k = max(0, 1 - d / min(6, to.d)), w = k * k * (3 - 2 * k), h = Math.atan2(p[3], p[2]);
      const x = p[0] + dx * w - p[3] * o * (1 - w), z = p[1] + dz * w + p[2] * o * (1 - w), l = P.at(-1); if (l) s += hypot(x - l.x, z - l.z);
      P.push({ x, z, h: h + wrap(h0 - h) * w, d: -1, k: 0, s, e: on, u });
    }
    if (to.e !== e) { // 갈림길의 꺾인 점을 앞뒤 3 m로 고르게 펴고, 차는 그 길을 따라 뒤로 돈다
      const X = P.map(p => p.x), Z = P.map(p => p.z);
      for (let i = 1; i < n; i++) { const w = min(12, i, n - i); let x = 0, z = 0; for (let j = i - w; j <= i + w; j++) { x += X[j]; z += Z[j]; } P[i].x = x / (w * 2 + 1); P[i].z = z / (w * 2 + 1); }
      for (let i = 1; i <= n; i++) { const a = P[i - 1], b = P[min(n, i + 1)], h = Math.atan2(a.z - b.z, a.x - b.x), k = max(0, 1 - i / 24); P[i].h = h + wrap(h0 - h) * k * k; P[i].s = a.s + hypot(P[i].x - a.x, P[i].z - a.z); }
    }
    P.s = to.s; P.stop = true;
    const G = { e: to.e, r: e.ly.rev, b, n: ag.spawnN, bn: b.spawnN, t: c.now(), ready: false }; giving.set(ag, G); stats.gave = (stats.gave || 0) + 1;
    T.follow(ag, P, to.e, ok => { G.ready = ok; G.cut = P.length <= n; G.e = ag.edge; G.t = c.now(); if (ok) { ag.nf = ag.nx = ag.n2 = ag.n2e = null; ag.turn = 0; } else giving.delete(ag); }).mute = 1; ag.sig = 0;
  }
  /** 비켜 준 차가 아직 기다려야 하나 */
  function waiting(ag, e) {
    const G = giving.get(ag); if (!G) return false;
    const { b } = G, t = c.now() - G.t, r = e.ly.rev, s = e.L - ag.motion[0], gone = !b.active || b.spawnN !== G.bn;
    const H = giving.get(b); // 둘 다 물러났으면 먼저 자리를 잡은 쪽이 간다
    if (G.ready && G.e === e && !(H?.ready && H.bn === ag.spawnN && H.b === ag && H.t > G.t) && G.n === ag.spawnN && t < (G.cut ? YIELD * 2 : HOLD) && !(t > YIELD && !gone && !b.yard && b._wr === ag && b._who === 0 && c.now() - (still.get(b) ?? c.now()) > YIELD)) { // 자리가 모자라 상대가 못 지나가면 더 물러난다
      if (r && busy.get(r)?.some(a => a !== me && a.edge === r && a.motion[0] < s + (a.len + ag.len) / 2)) return true;
      if (!gone && (b.edge === G.r && G.r !== r || b.yard ? b._wr !== ag || t < 3 : b.nx === r && b.nf === b.edge && b.edge !== r)) return true;
      if (t < 1) return true;
    }
    giving.delete(ag); still.delete(ag); return false;
  }
  /** 한 차가 1초에 한 번만 */
  const tick = ag => { const t = c.now(), q = asked.get(ag); if (t - (q ?? -99) < 1 && t >= q) return false; asked.set(ag, t); return true; };
  /** 어귀에서 큰길 차에 양보하고, 마주 오는 차가 있는 좁은 골목에는 들어가지 않는다 */
  function speed(ag, e, sp) {
    if (ag.sr || ag.pursuit) return sp;
    sp = corner(ag, e, follow(ag, e, sp)); if (e.ly.k) return sp;
    sp = min(sp, e.vl * 1.1);
    if (ag.motion[1] > .3) still.delete(ag); else if (!still.has(ag)) still.set(ag, c.now()); else if (c.now() - still.get(ag) > 25 && plain(ag)) ag.respawn = 1; // 오래 굳은 차는 보이지 않을 때 다른 데로 간다
    if (waiting(ag, e)) return 0;
    const stood = c.now() - (still.get(ag) ?? c.now());
    const think = stood > YIELD && ag.motion[1] < .1 && tick(ag);
    if (think) backs.push([ag, e]); // 몸을 그리는 걸음 밖(frame)에서 물러나기 시작한다
    const n = ag.nx, m = ag.motion, rem = e.L - m[0] - ag.len / 2; if (ag.nf !== e || !n || rem > 25) return sp;
    if (!n.ly || n.ly.k === 2) {
      if (e.el >= 0) return sp;
      const d = rem - max(mouths.get(e.v) || n.w / 2, n.ly ? c.laneRight(n.ly.of, n.ly.s0) : c.laneRight(n, 0)) - 1.2; if (d < -1.6) return sp;
      // 넓은 길을 가로질러 왼쪽으로 나가려다 20초(추정)를 서 있었으면 오른쪽으로 나간다
      if (stood > 20 && turnR(e, n) <= .25 && think && plain(ag)) {
        const o = outOf(e.v).find(b => (!b.ly || b.ly.k === 2) && turnR(e, b) > .25 && fine(e, b));
        if (o && !ag.cv) { ag.nx = o; ag.n2 = ag.n2e = null; ag.turn = c.turnOf(e, o); } else if (o) { around.push([ag, e, o]); return 0; }
      }
      return min(sp, clear(ag, e, n) ? max(2.5, sqrt(9 + 4 * max(0, d))) : sqrt(4 * max(0, d)));
    }
    // 갈림길 안에 다른 차가 있으면 그 차가 빠질 때까지 앞에서 기다린다
    if (e.L - m[0] > IN && !(c.now() - (still.get(ag) ?? c.now()) > PATIENT * 2) && cross.get(e.v)?.some(a => a !== ag)) sp = min(sp, sqrt(4 * max(0, e.L - m[0] - max(IN + .3, ag.len / 2 + 4.2))));
    if (rem < 12 && facing(n, ag)) {
      const o = next(ag, e), ok = o && o !== n && !o.ly?.svc && !facing(o, ag);
      if (ok && !ag.cv) { ag.nx = o; ag.n2 = ag.n2e = null; ag.turn = c.turnOf(e, o); }
      else if (ok && m[1] < .3) { around.push([ag, e, o]); return 0; } // 꺾기 시작한 차: 가던 곡선을 둔 채 길만 바꾸면 한순간에 뒤집혔다. 선 자리에서 새 길로 들어서는 곡선을 만든다
      else {
        if (m[1] > .3) waits.delete(ag); else if (!waits.has(ag)) waits.set(ag, c.now());
        const back = e.ly.rev, t = c.now() - (waits.get(ag) ?? c.now());
        if (t > PATIENT * 2) ag.respawn = 1;
        if (t > PATIENT && back && !(busy.get(e)?.length > 1)) { waits.delete(ag); around.push([ag, e, back]); return 0; }
        return min(sp, sqrt(4 * max(0, rem - 3.5)));
      }
    }
    return sp;
  }
  /** 큰길로 나가도 되나: 오는 차가 3초 넘게 떨어져 있다. 큰길이 기어가면 그런 틈은 끝내 없다: 6초 기다렸으면 천천히 오는 차 앞으로 한 대씩 끼어든다(추정) */
  function clear(ag, e, n) {
    const of = n.ly?.of, s0 = n.ly?.s0, right = turnR(e, n) > .25, p = at(e, e.L), x = p[0], z = p[1], zip = c.now() - (still.get(ag) ?? c.now()) > 6;
    for (const a of agents) {
      const q = a.edge, m = a.motion; if (a === ag || !a.active || !q || abs(m[4] - x) > 60 || abs(m[6] - z) > 60) continue;
      let gap;
      if (of) { if (q === of || q.ly?.of === of) gap = s0 - m[0] - (q.ly?.k === 2 ? s0 : 0); else if (!right && !q.ly && (m[4] - x) * m[7] + (m[6] - z) * m[8] < 0 && hypot(m[4] - x, m[6] - z) < 45) gap = hypot(m[4] - x, m[6] - z); else continue; if (right && q === of && a.lane < laneCount(of) - 1) continue; }
      else if (q.v === e.v && q !== e && !q.ly) {
        // 우회전은 들어설 길의 끝 차로로만 나간다: 맞은편 차로와 옆 차로의 차는 막지 않는다. 예전에는 왕복 모든 차로가 한꺼번에 비기를 기다려 1분 넘게 섰다
        if (right && (q.dx1 * n.dx0 + q.dz1 * n.dz0 < .5 ? !(a.nf === q && a.nx === n) : a.lane < laneCount(q) - 1)) continue;
        gap = q.L - m[0];
      } else continue;
      gap -= a.len / 2; if (gap < -8 || m[1] < .4 && (gap > 3 || a._who === 3 || a._wr === ag)) continue; // 플레이어 차(3)나 바로 나 때문에 선 차. 그 차를 기다리면 셋이 서로 기다린다
      if (gap < (zip && m[1] < 4 ? 1 + m[1] : 4 + m[1] * 3)) return false;
    }
    const v = st?.mode === 'drive' && st.car; if (v && abs(v.speed) > .5) { const d = hypot(v.pos.x - x, v.pos.z - z), f = (x - v.pos.x) * -Math.sin(v.yaw) + (z - v.pos.z) * -Math.cos(v.yaw); if (f > -3 && d < 6 + abs(v.speed) * 2.5) return false; }
    return true;
  }
  /** 꺾는 곡선이 시작하고 끝나는 거리(m): 큰길과 만나는 데서는 차도 폭만큼, 골목끼리는 안쪽 모퉁이 건물을 스치지 않게 */
  function bend(e, n, ag) {
    const h = mouths.get(e.v); if (h && (!e.ly || !n.ly || e.ly.k || n.ly.k)) return h + 4.5;
    return max(3.2, min(9, (.7 * min(e.w, n.w) - ag.wid / 2 - .2) / .354));
  }
  /** 보통 차가 나타날 골목. ok(e)는 보이지 않고 알맞은 거리인가 */
  function spawn(salt, ok) {
    if (count >= most() || hash(salt, 71) > (inside ? .3 : .16)) return null;
    const C = []; near(px, pz, e => { if (!e.ly.k && e.ly.out && open(e) && e.L > 22 && !busy.get(e) && !(e.ly.rev && busy.get(e.ly.rev)) && ok(e)) C.push(e); }, 2);
    return C.length ? C[floor(hash(salt, 73) * C.length)] : null;
  }
  function near(x, z, fn, r = 1) { const i = floor(x / 250), j = floor(z / 250); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const e of buckets.get(cell(i + a, j + b)) || []) fn(e); }

  function clearAll() { if (!list.length && !job) return; for (const e of list) e.dead = 1; list = []; stems = new Map(); outs = new Map(); mouths = new Map(); buckets = new Map(); byKey = new Map(); busy.clear(); job = null; bx = NaN; count = 0; ver++; }
  /** 자동 주행이 곧 지날 골목: 앞으로 80 m. 맞은편 차가 깜빡이를 보고 기다리는 것과 같다 */
  let tripAt = 0, trip = [], mine = null, look = 0;
  function ahead() {
    const A = c.trip?.(); if (!A?.path) { trip = []; return; }
    if (c.now() - tripAt < .5 && c.now() >= tripAt) return; tripAt = c.now(); trip = []; let d = -A.s;
    for (let i = A.k; i < A.path.length && d < 80; i++) {
      const e = A.path[i]; if (!e) break;
      if (e.al) for (let s = i === A.k ? A.s : A.off?.[i] || 0; s < e.L && d + s < 80; s += 10) {
        const p = at(e, s), x = p[0], z = p[1], hx = p[2], hz = p[3]; let b = null, bd = Infinity;
        near(x, z, a => { if (!a.ly.k) for (let q = 0; q + 3 < a.pts.length; q += 2) { const P = a.pts, [, w, l] = seg(x, z, P[q], P[q + 1], P[q + 2], P[q + 3]); if (w < bd && w < a.w / 2 && ((P[q + 2] - P[q]) * hx + (P[q + 3] - P[q + 1]) * hz) / l > .7) { bd = w; b = a; } } }, 1);
        if (b && !trip.includes(b)) trip.push(b);
      }
      d += e.L;
    }
  }
  function frame(dt, x, z) {
    px = x; pz = z; const t0 = performance.now(), cc = streamer.committedCount;
    // stalls on the kerb (props-ext/stall-field.js) and heaps of a flea market on the asphalt (markets/dongmyo-site.js)
    const U = globalThis.__game?.scene?.userData, a = U?.streetStalls?.inRoad, b = U?.marketInRoad; if (a && a !== taken[0] || b && b !== taken[1]) { taken = [a, b]; stalls = [...a || [], ...b || []]; stallsVer++; dirty = true; }
    if (!job && (wait -= dt) <= 0 && (dirty || cc !== commits || !(hypot(x - bx, z - bz) < MOVE))) { wait = 1; dirty = false; commits = cc; bx = x; bz = z; job = build(x, z); }
    if (job) { do if (job.next().done) job = null; while (job && performance.now() - t0 < 1); stats.ms += performance.now() - t0; }
    // 길이 안 나 돌아서는 차. 꺾던 곡선 위에 서 있었을 수 있어 지금 자세에서 돌아서는 길을 만든다 (예전에는 한순간에 뒤집혔다)
    for (const [a, e, b] of around.splice(0)) if (a.active && a.edge === e && !b.dead && !c.turns?.()?.back(a, e, b) && !a.cv && b === e.ly?.rev) { a.nf = e; a.nx = b; a.n2 = a.n2e = null; a.turn = 1; }
    for (const [a, e] of backs.splice(0)) if (a.active && a.edge === e && !e.dead && !a.yard && !a.respawn) giveWay(a, e);
    busy.clear(); soon.clear(); cross.clear(); pinned.clear(); count = moving = 0;
    for (const a of agents) { // 갈림길을 막 돈 차가 꺾으려고 코를 내민 차에 걸려 섰다: 내민 차가 물러난다
      const w = a._wr; if (a.active && a.edge?.ly && a._who === 0 && w?.cv && w.edge?.ly && w.edge.v === a.edge.u && a.motion[0] < 10 && stands(a) && stands(w) && c.now() - (still.get(a) ?? c.now()) > YIELD) pinned.set(w, a);
    }
    for (const a of agents) { if (!a.active || !a.edge) continue; moving++; const l = a.edge.ly, b = a.nx; if (a.yard?.by === 'turn' && a.yard.hold > 3 && a._who === 0 && a._wr?.edge?.ly) pinned.set(a._wr, a); if (b?.ly?.k === 0 && a.nf === a.edge && (!l || l.k) && a.edge.L - a.motion[0] < 20) push(busy, b, a); if (!l) continue; if (l.k === 1 && a.cv) push(cross, a.edge.v, a); // 곧 들어갈 골목도 차지한 것으로 본다
      // 아직 꺾는 중인 차(a.cv)는 갈림길을 벗어나도 뒤가 남아 있다
      if (!l.k && b?.ly?.k === 0 && a.nf === a.edge && a.edge.L - a.motion[0] < 14) push(soon, b, a);
      if (!l.k) { push(busy, a.edge, a); count++; if (a.edge.L - a.motion[0] < IN) push(cross, a.edge.v, a); else if (a.motion[0] < IN || a.cv && a.motion[0] < IN * 2) push(cross, a.edge.u, a); } }
    // 플레이어의 차도 골목에 있는 차다: 좁은 골목으로 마주 들어오지 않는다
    const v = st?.mode === 'drive' && st.car; if (mine?.dead) mine = null;
    if ((look -= dt) <= 0) { look = .1; let near0 = false, md = Infinity; mine = null; const hx = v ? -Math.sin(v.yaw) : 0, hz = v ? -Math.cos(v.yaw) : 0;
    near(x, z, e => { if (!e.ly.k) for (let q = 0; q + 3 < e.pts.length; q += 2) { const P = e.pts, [t, d, l] = seg(x, z, P[q], P[q + 1], P[q + 2], P[q + 3]); if (d < e.w / 2 + 6) near0 = true; if (v && d < md && d < e.w / 2 + 1 && ((P[q + 2] - P[q]) * hx + (P[q + 3] - P[q + 1]) * hz) / l > .5) { md = d; mine = e; me.motion[0] = e.cumLen[q >> 1] + t * l; } } });
    inside = near0; }
    if (mine) { me.edge = mine; me.motion[1] = max(1, abs(v.speed)); push(busy, mine, me); if (mine.L - me.motion[0] < 25) for (const b of outs.get(mine.v) || []) if (!b.ly.k && b !== mine.ly.rev && dot(mine, b) > .5) push(busy, b, me); }
    ahead(); for (const e of trip) if (e !== mine && !e.dead) { if (!mine) me.motion[1] = 1; push(busy, e, me); }
    stats.in = count;
  }
  return {
    frame, clear: clearAll, next, turn, step, speed, bend, spawn, fits, near, joins, move, stats, facing,
    get list() { return list; }, get ver() { return ver; }, get busy() { return !!job; },
    /** 큰길 간선 e에서 골목으로 갈라지는 들머리들 */
    stems: e => stems.get(e),
    out: outOf,
    /** 쫓는 순찰차의 길: 간선 -> { get } | null (pursuit.js) */
    set chase(f) { chaser = f; },
  };
}
