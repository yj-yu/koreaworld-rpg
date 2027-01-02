// 자동 주행(Z, 번들 밖 모듈, src/traffic/index.js가 처음 운전할 때 불러온다).
// 구조는 실제 자율주행 차의 계층을 작게 옮겼다.
//  1) 경로: 간선 단위 A*(도로 등급, 회전 각도, 좌회전,유턴 벌점, OSM 회전 금지 제외). 지도 도로선에는 T자 교차로 노드가 빠진 곳이 많아
//     (막다른 간선이 그래프를 작은 조각으로 끊는다) 간선 끝이 다른 도로선 위(차도 폭 안)에 닿으면 그 지점에서 이어지는 길로 본다.
//     목적지에 닿지 못하면 가장 가까이 가는 길.
//  2) 차로 계획: 다음 회전에 맞는 차로(좌회전 1차로, 우회전 끝 차로, 직진은 현재 차로, 도착 전 끝 차로)로 옆 차로에 빈틈이 있을 때만 옮긴다.
//     비상등 켜고 선 차나 오래 멈춘 차가 길을 막으면 옆 차로로 비켜 간다.
//  3) 기준 경로: 차로 중심선, 교차로는 진입,진출 차로를 잇는 2차 베지어 곡선, 지금 차 위치에서 목표 차로로 부드럽게 붙는 횡 이동.
//  4) 속도 계획: 제한속도(앞 구간 제한이 낮으면 미리 감속), 곡률 x 속도² <= 편안한 횡가속, 신호(황색 딜레마 구간,
//     좌회전 화살표, 적색 우회전 일시정지), 도착점.
//  5) 차 따라가기: IDM(Intelligent Driver Model, Treiber, Hennecke, Helbing 2000). 기준 경로 띠 안의 차,보행자와 1,2초 뒤 예측 위치까지 본다.
//  6) 제어: pure pursuit 조향(곡률을 이 게임 차량 모델의 조향각으로 바꿈), 가속도 요구를 가속,제동 페달로 바꾸고 저크를 제한한다.
// 수치(편안한 가속 1.6 m/s², 감속 2.2 m/s², 횡가속 2.4 m/s², 차간 시간 1.3초)는 도심 운전 연구에서 흔한 범위로 고른 추정값이다.
import { dayType } from '../lib/shop-hours.js';
import { wetSpeed, bridgeSpeed } from './regional.js';
import { humpsOf, humpAhead, HUMP_SPEED, HUMP_SPEED_BIG } from './humps.js';
import { createRoadClosureController } from './road-closures.js';

// 앞으로 움직이는 차가 끼어들면 차간 시간만으로는 과하게 제동할 수 있다.
// 앞차가 즉시 8 m/s²로 제동하면 정지까지 v²/16 m 이동한다고 추정한다.
// 범퍼 간격 0.75 m를 남기며 설 수 있는 범위에서만 급제동 요구를 줄인다.
// 어린이보호구역 제한속도(도로교통법 12조) m/s: 자동 운전도 지킴(traffic-ext/school-cam.js 단속과 같은 구역 e.szR, e.sz)
export const SZ_LIM = 30 / 3.6;
// 기준 경로 점(rx, rz, STEP 간격)에서 아직 검사 안 한 검문 경찰관(zn.ox, oz)과 CHK_NEAR m 안에 드는 첫 점까지 거리(차 중심 기준), 없으면 null
export const CHK_NEAR = 4;
export function chkStop(zones, rx, rz, ns, step) {
  if (!zones) return null;
  let best = null;
  for (const zn of zones.values()) {
    if (!zn.chk || zn.empty || zn.told || zn.ox == null) continue;
    for (let k = 0; k < ns; k++) if (Math.hypot(rx[k] - zn.ox, rz[k] - zn.oz) < CHK_NEAR) { const d = k * step; if (best == null || d < best) best = d; break; }
  }
  return best;
}
// 동시 신호에서 좌회전 전용으로 바뀔 때는 직진 황색이 없다.
// 지금 속도로 직진 가능 시간 안에 정지선에 닿는다면 진행한다.
// 미리 보는 시간은 좌회전 전용 구간(2.5초)보다 짧게 둔다.
// 같은 신호에 제동 중이라면 속도가 3 m/s 아래로 내려가도 도착 시각을 계속 확인한다.
export function throughClosing(X, light, axis, d, speed, held = false) {
  return (speed > 3 || held) && d > 0 && d < 80 &&
    X.sig(light, axis, Math.min(2.25, d / Math.max(.01, speed))) === .75;
}
export function followingBrake(a, speed, ahead, gap) {
  if (a >= -4.5 || ahead <= 0) return a;
  const distance = Math.max(.05, gap - .75 + ahead * ahead / 16);
  return Math.max(a, Math.min(-4.5, -speed * speed / (2 * distance)));
}

// 골목에서 방향을 바꾸기 전, 한 프레임의 이동과 제동 거리를 미리 남긴다.
// 후진은 구동력으로 멈춘다. 앞으로 갈 때만 브레이크가 작동한다.
export function alleyStop(v, dt, brake, hazard) {
  const full = 1.4 * (brake || 16);
  const decel = Math.min(3.6, full);
  return {
    distance: v * v / (2 * decel) + Math.abs(v) * dt,
    pedal: v > .3 ? (hazard ? 1 : decel / full) : 0,
  };
}

// 짧은 연결로에서 조향 목표가 급변할 때 차량 회전식을 역산해 횡가속 요구를 제한한다(약 0.7 g 추정).
export function steeringLimit(speed, wheelbase, lock) {
  return Math.min(lock, 6.8 * wheelbase * (1 + speed / 30) / Math.max(1, speed * speed));
}

// 짧은 연결로에서 차체가 회전하기 전에는 기준 곡선의 투영 간격이
// 실제 간격보다 작아진다. 외접원 사이만큼은 어느 방향으로 틀어도
// 비어 있으므로 정지한 차 앞에서 천천히 진행한다. 여유 0.5m는 추정.
export function turnClearance(gap, spacing, dx, dz, hl, hw, otherHL, otherHW) {
  const free = Math.hypot(dx, dz) - Math.hypot(hl, hw) - Math.hypot(otherHL, otherHW);
  return Math.max(gap, Math.min(spacing + .5, free));
}

// 차로 횡 위치 tOff(지금 내 위치 기준) 띠의 바로 앞차와 뒤차: [간격, 속도, 차]
export function laneNeighbors(X, tOff, x, z, fx, fz, sp) {
  const { abs } = Math;
  let f = null, b = null;
  X.obs(x, z, 70, o => {
    if (o.kind !== 0) return;
    const om = o.ref.motion; if (om[7] * fx + om[8] * fz < 0.6) return;
    const dx = o.x - x, dz = o.z - z, a = dx * fx + dz * fz, l = dx * -fz + dz * fx;
    // 한 차로를 다 옮기기 전에 다음 차로로 또 옮길 때(목표가 한 차로 폭보다 멀다)는 그 사이 차로의 차도 본다.
    // 강남역 합류에서 사이 차로에 나란히 선 차를 지나쳐 옮기다 차체가 겹쳤다 (차 152대 시험).
    const hw = (sp.width + o.ref.wid) * 0.5 + 0.2;
    if (abs(l - tOff) > hw && !(abs(tOff) > 3.8 && l * tOff > 0 && abs(l) > hw - 0.4 && abs(l) < abs(tOff))) return;
    const g = abs(a) - (sp.length + o.ref.len) * 0.5;
    if (a >= 0 ? !f || g < f[0] : !b || g < b[0]) (a >= 0 ? (f = [g, om[1], o.ref]) : (b = [g, om[1], o.ref]));
  });
  return [f, b];
}

// A pass holds the adjacent lane for 45 m. Leave room for the return
// before turning, including when a short link splits the junction in two.
const PASS_HOLD = 45;
export function passBeforeTurn(turn, direction, remaining, speed) {
  if (!turn || (turn === 1 ? direction < 0 : direction > 0)) return true;
  return remaining > PASS_HOLD + Math.max(18, 3.5 * speed + 3);
}

// Distance needed to match the target lane's speed without crossing
// the standstill gap. Even a mandatory move must clear the queue ahead.
const B_SAFE = 3;
export function mergeFrontGap(speed, ahead) {
  const closing = Math.max(0, speed - ahead);
  return 1.5 + closing * closing / (2 * B_SAFE);
}

// At a blocked intersection a crossing street can be closer than the
// continuation of this lane. Its tangent must point more forward than
// sideways at the car, even if the street starts on a different bearing.
export function canRejoinRoad(width, distance2, yaw, [dx, dz]) {
  const forward = -Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  return distance2 <= (width * .5 + 4) ** 2 && forward >= Math.SQRT1_2;
}

// Which road segments touch each square of the city. One array per square took 47 MB for Seoul,
// so the squares are sorted into flat columns: find(i, j) gives the first entry, `end` the one after the last.
export function segmentCells(edges, size) {
  const { min, max, floor } = Math;
  const each = f => {
    for (const e of edges) {
      if (e.dead || e.ys) continue;
      const P = e.pts;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const u = floor(max(P[i], P[i + 2]) / size), z = floor(min(P[i + 1], P[i + 3]) / size), v = floor(max(P[i + 1], P[i + 3]) / size);
        for (let x = floor(min(P[i], P[i + 2]) / size); x <= u; x++) f(x, z, v, e.id, i);
      }
    }
  };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, n = 0;
  each((x, z, v) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); n += v - z + 1; });
  const columns = n ? x1 - x0 + 1 : 0, first = new Uint32Array(columns + 1);
  each((x, z, v) => { first[x - x0] += v - z + 1; });
  for (let c = 0, sum = 0; c <= columns; c++) { sum += first[c]; first[c] = sum; }
  const ids = new Uint32Array(n), points = new Uint16Array(n), order = new Float64Array(n);
  // Entries of a square keep the order of the edges, as ties between two roads depend on it.
  let k = 0;
  const at = first.slice();
  each((x, z, v, id, i) => { for (; z <= v; z++) { ids[k] = id; points[k] = i; order[--at[x - x0]] = (z - z0) * n + k++; } });
  const edge = new Uint32Array(n), point = new Uint16Array(n);
  let cells = 0;
  const start = new Uint32Array(columns + 1);
  for (let c = 0; c < columns; c++) {
    order.subarray(at[c], at[c + 1] ?? n).sort();
    for (let q = at[c], last = -1; q < (at[c + 1] ?? n); q++) { const z = floor(order[q] / n); if (z !== last) { last = z; cells++; } }
    start[c + 1] = cells;
  }
  const row = new Int32Array(cells), from = new Uint32Array(cells + 1);
  for (let c = 0, m = 0; c < columns; c++) for (let q = at[c], last = -1; q < (at[c + 1] ?? n); q++) {
    const z = floor(order[q] / n), o = order[q] - z * n;
    if (z !== last) { last = z; row[m] = z + z0; from[m++] = q; }
    edge[q] = ids[o]; point[q] = points[o];
  }
  from[cells] = n;
  return roadSquares(x0, columns, start, row, from, edge, point);
}

// Keep lookup outside the builder. Its callbacks close over the temporary
// sorting arrays and the road graph, which are no longer needed by find.
function roadSquares(x0, columns, start, row, from, edge, point) {
  return {
    edge, point, end: 0,
    find(i, j) {
      const c = i - x0;
      if (!(c >= 0 && c < columns)) return this.end = 0;
      let a = start[c], b = start[c + 1];
      const stop = b;
      while (a < b) { const m = (a + b) >> 1; if (row[m] < j) a = m + 1; else b = m; }
      if (a === stop || row[a] !== j) return this.end = 0;
      this.end = from[a + 1];
      return from[a];
    },
  };
}

// Do two car bodies (half length, half width) overlap, the second one ahead of the first? dx, dz from the first to the second.
const NOSE = .5; // m, how far ahead of the bumper to look
export function bodiesTouch(dx, dz, ax, az, al, aw, bx, bz, bl, bw) {
  const c = Math.abs(ax * bx + az * bz), s = Math.abs(ax * bz - az * bx), ahead = dx * ax + dz * az;
  return ahead > 0 && ahead < al + bl * c + bw * s && Math.abs(dz * ax - dx * az) < aw + bl * s + bw * c &&
    Math.abs(dx * bx + dz * bz) < bl + al * c + aw * s && Math.abs(dz * bx - dx * bz) < bw + al * s + aw * c;
}

export function createAutopilot(X) {
  const { min, max, abs, sqrt, hypot, sin, cos, atan2, acos, floor, ceil, sign } = Math;
  const FREE = [22, 19, 16, 13.5, 10], A_MAX = 1.6, B_COMF = 2.2, A_LAT = 2.4, T_GAP = 1.3, S0 = 2.2, STEP = 2.5, MIN_LANE_CHANGE_M = 6, FIXED_GAP = 0.4;
  const AP = { on: false, path: [], off: [], ix: [], iz: [], k: 0, s: 0, lat: 0, lane: 0, pl: 0, dest: null, goalS: -1, t: 0, aD: 0, pw: 0, hold: null, rorT: 0, lvT: 0, ov: null, cte: 0, v: 0 };
  const o6 = new Float64Array(6), m1 = [0];
  const spec = () => X.spec(X.st.car.id) || { length: 4.6, width: 1.9, steer: 0.52, accel: 10, brake: 16, maxSpeed: 34 };
  const wid = () => spec().width || 1.9;
  const sm = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  // 간선 e 위 s 지점, 중심선에서 오른쪽으로 lo 떨어진 점: o6 = x, z, tx, tz
  const pt = (e, s, lo) => { m1[0] = s; X.sample(e, m1, o6); o6[0] -= o6[3] * lo; o6[1] += o6[2] * lo; };

  // ---- 이어지는 길: 끝 노드의 나가는 간선 + 끝점이 닿는 다른 도로선(노드 없는 T자 교차로). [간선, 들어서는 위치 s]
  let SG = null, SGn = 0, NB = new Map();
  const CELL = 16, ck = (i, j) => i * 100003 + j;
  function segGrid() {
    const E = X.edges;
    if (SG && SGn === E.length) return SG;
    SG = segmentCells(E, CELL); SGn = E.length; NB = new Map();
    return SG;
  }
  function uPartner(e) {
    if (!e.sep || e.ys || e.c < 1 || e.c > 3 || !(e.el >= 0)) return null;
    const n = e.pts.length, ex = e.pts[n - 2], ez = e.pts[n - 1];
    let best = null, bd = 1e9;
    X.edgesNear(ex, ez, id => {
      const c = X.edges[id];
      if (c === e || c.dead || c.ys || !c.sep || c.L < 30 || e.dx1 * c.dx0 + e.dz1 * c.dz0 > -0.85) return;
      const dx = c.pts[0] - ex, dz = c.pts[1] - ez, al = dx * e.dx1 + dz * e.dz1, lt = dx * e.dz1 - dz * e.dx1;
      if (abs(al) < 12 && lt > 8 && lt < 32 && lt < bd) { bd = lt; best = c; }
    }, 1);
    return best;
  }
  // 유턴 반원: e 끝 1차로에서 p 시작 바깥 차로까지. 최소 회전 반경(5.5 m)보다 좁으면 앞으로 길게 돈다.
  const turnRadius = 5.5;
  function uArc(e, p) {
    pt(e, e.L, LO(e, 0, wid(), e.L)); const ax = o6[0], az = o6[1];
    pt(p, 0, LO(p, X.laneCount(p) - 1, wid(), 0)); const bx = o6[0], bz = o6[1];
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, r = hypot(bx - ax, bz - az) / 2, ux = (bx - ax) / (2 * r || 1), uz = (bz - az) / (2 * r || 1), b = max(r, turnRadius), P = [];
    for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; P.push(cx - ux * r * cos(a) + e.dx1 * b * sin(a), cz - uz * r * cos(a) + e.dz1 * b * sin(a)); }
    const u = X.mkEdge(e.c, 6, P);
    if (u) { u.al = 1; u.ut = 1; u.vl = 4.5; }
    return u;
  }
  function nbrs(e) {
    segGrid();
    let r = NB.get(e.id);
    if (r) return r;
    r = [];
    const out = X.nodes[e.v]?.[3] || [];
    for (const id of out) { const c = X.edges[id]; if (!c.dead && !(c.v === e.u && out.length > 1)) r.push([c, 0]); }
    if (!e.ys) {
      const n = e.pts.length, ex = e.pts[n - 2], ez = e.pts[n - 1], best = new Map();
      for (let gx = floor((ex - 14) / CELL); gx <= floor((ex + 14) / CELL); gx++) for (let gz = floor((ez - 14) / CELL); gz <= floor((ez + 14) / CELL); gz++) {
        for (let q = SG.find(gx, gz), end = SG.end; q < end; q++) {
          const c = X.edges[SG.edge[q]], i = SG.point[q], P = c.pts;
          if (c === e || c.u === e.v && c.v === e.u || c.v === e.u && c.u === e.v) continue;
          const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l2 = dx * dx + dz * dz || 1e-6, l = sqrt(l2), t = max(0, min(1, ((ex - P[i]) * dx + (ez - P[i + 1]) * dz) / l2));
          const d = hypot(ex - P[i] - dx * t, ez - P[i + 1] - dz * t), s = c.cumLen[i >> 1] + t * l;
          if (d > max(5, (c.w || 8) * 0.5 + 2.5) || s > c.L - 12 || (e.dx1 * dx + e.dz1 * dz) / l < -0.3) continue;
          const b = best.get(c); if (!b || d < b[1]) best.set(c, [s < 4 ? 0 : s, d]);
        }
      }
      // 짧은 연결로가 이어지는 곳에서 다음 간선 시작점으로 바로 뛰면
      // 양방향 도로에서도 중간 차로를 놓쳐 맞은편 대기 차량을 향한다.
      // 진행 방향 차이 약 20도까지를 직진으로 추정한다. 중간 합류는 유지한다.
      for (const [c, [s]] of best) {
        if (r.some(([link]) => {
          if (link === c) return true;
          if (s !== 0 || link.v !== c.u || link.dx1 * c.dx0 + link.dz1 * c.dz0 <= .94) return false;
          if (link.sep && c.sep) return true;
          return !link.ow && !link.sep && !c.ow && !c.sep && link.u === e.v &&
            e.dx1 * link.dx0 + e.dz1 * link.dz0 > .94;
        })) continue;
        r.push([c, s]);
      }
    }
    // 유턴: 중앙분리 도로가 신호 교차로에서 끝나면 바로 왼쪽(8~32 m) 반대 방향 차도로 돌아 들어갈 수 있다(내비처럼 가까운 유턴을 경로에 넣는다).
    // 실제 유턴 허용 표시 자료가 없어 AI 유턴(street-traffic.js partnerOf)과 같은 규칙으로 추정한다. 고속,도시고속(c0)은 뺀다.
    const pu = uPartner(e);
    if (pu && !r.some(q => q[0] === pu)) r.push([pu, 0]);
    NB.set(e.id, r);
    return r;
  }
  // 들어서는 방향(간선 c의 s 지점 접선)
  const dirAt = (c, s) => { if (!s) return [c.dx0, c.dz0]; m1[0] = s + 0.5; X.sample(c, m1, o6); return [o6[2], o6[3]]; };
  const turnK = (e, dx, dz) => { const r = dx * -e.dz1 + dz * e.dx1; return r > 0.4 ? 2 : r < -0.4 ? 1 : 0; };
  const push = (c, s) => { const d = dirAt(c, s); AP.path.push(c); AP.off.push(s); AP.ix.push(d[0]); AP.iz.push(d[1]); };
  // 목적지 없이 달릴 때 다음 길: 가장 곧은 길, 막다른 곳이면 아무 길이나
  // A surveyed fork can split or renumber lanes without changing heading.
  // Keep the current lane when it reaches the chosen branch.
  function incoming(e, n, l) {
    const r = e.laneRoutes;
    if (!r || !n) return -1;
    if (r[l]?.[0] === n) return l;
    let k = -1;
    for (let j = 0; j < r.length; j++) if (r[j][0] === n && (k < 0 || abs(j - l) < abs(k - l))) k = j;
    return k;
  }
  function pickNext(e) {
    if (e.laneRoutes) {
      let l = AP.lane;
      for (let j = AP.k; j < AP.path.length - 1; j++) {
        const a = AP.path[j], k = incoming(a, AP.path[j + 1], l);
        if (k >= 0) l = a.laneRoutes[k][1];
      }
      const c = e.laneRoutes[l]?.[0];
      if (c && !c.dead && !banned(c) && !X.tb()?.has(e.id * 1048576 + c.id)) return [c, 0];
    }
    let best = null, bs = -Infinity;
    for (const [c, s] of nbrs(e)) {
      const d = dirAt(c, s), sc = e.dx1 * d[0] + e.dz1 * d[1] + (c.c <= 2 ? 0.3 : 0) + (X.tb()?.has(e.id * 1048576 + c.id) ? -6 : 0) + Math.random() * 0.5;
      if (sc > bs) { bs = sc; best = [c, s]; }
    }
    return best;
  }
  const E = i => {
    const P = AP.path;
    while (i >= P.length && !AP.dest && P.length) { const n = pickNext(P[P.length - 1]); if (!n) break; push(n[0], n[1]); }
    return P[i];
  };
  const OFF = i => AP.off[i] || 0;
  const turnAt = i => { const e = E(i), n = E(i + 1); return n ? (n.ut ? 1 : turnK(e, AP.ix[i + 1], AP.iz[i + 1])) : 0; };
  // 간선 i의 목표 차로: 다음 회전에 맞춘다. 도착 간선(또는 도착 직전 간선)은 끝 차로(길가에 세우기).
  // 그 간선에서 차체가 차도 안에 드는 차로 범위 [lo, hi] (지도 차로 수가 그려진 차도보다 넓은 곳). 주변 청크가 있을 때 한 번 재서 둔다.
  // 골목(al) 간선은 차로가 없다: 그려진 길 가운데로 다닌다(좁은 이면도로에서 실제로 그렇게 다닌다).
  // 차로 중심을 그려진 차도에 맞춘다: 차로 표(정밀도로지도나 지도 폭)가 그려진 차도와 어긋나 차체 한쪽이 차도 밖이면 1.2 m까지 안쪽으로 옮긴다.
  // 5 m 칸마다 한 번 재고(간선에 기억) 칸 사이는 잇는다. 장애물을 비켜 간 바깥 차로나 끝이 좁아지는 차로에서 차도 밖을 달리던 것을 막는다.
  // 차로 범위(laneRange)는 옮기기 전 값으로 잰다. 청크가 아직 없어 어디에도 맞지 않으면 기억하지 않는다.
  const o7 = new Float64Array(6), m2 = [0], RFD = [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2];
  function rfBin(e, b, lo, w) {
    const c = e._rf ||= new Map(), k = b * 8192 + ((lo * 4 + 4096) | 0) * 2 + (w > 2.1 ? 1 : 0);
    let v = c.get(k);
    if (v !== undefined) return v;
    m2[0] = min(e.L, b * 5); X.sample(e, m2, o7);
    // Check both outer edges of the body before caching a lane offset.
    const tx = o7[2], tz = o7[3], hw = w * 0.5;
    const ok = d => { const x = o7[0] - tz * (lo + d), z = o7[1] + tx * (lo + d); return X.road(x - tz * hw, z + tx * hw) && X.road(x + tz * hw, z - tx * hw); };
    if (ok(0)) v = 0; else { v = null; for (const d of RFD) if (ok(d)) { v = d; break; } }
    if (v === null) return 0;
    c.set(k, v); return v;
  }
  const roadFit = (e, s, lo, w) => { if (e.id < 0 || !X.road) return lo; const b = max(0, s / 5), b0 = b | 0, f = b - b0, v0 = rfBin(e, b0, lo, w); return lo + (f > 0.01 ? v0 + (rfBin(e, b0 + 1, lo, w) - v0) * f : v0); };
  const LOr = (e, l, w, s) => e.al ? 0 : l === 0 && AP.pkE === e ? pkOff(e, w, s) : X.laneOff(e, l, w, s);
  const LO = (e, l, w, s) => e.al ? 0 : l === 0 && AP.pkE === e ? pkOff(e, w, s) : roadFit(e, s, X.laneOff(e, l, w, s), w);
  // 좌회전 전용차로(정밀도로지도에서 찾은 포켓, hd-traffic.js pocket): 좌회전할 1차로 차는 포켓이 비었으면 그 테이퍼를 따라 들어간다.
  // 포켓 중심이 그려진 차도 밖이면(중앙 분리대를 넓게 그린 곳) 차체가 차도 안에 드는 데까지만 옮긴다(교통 차의 laneMin과 같은 뜻).
  function pkOff(e, w, s) {
    const pk = e.hd?.ln?.pk, l0 = X.laneOff(e, 0, w, s);
    if (!pk) return l0;
    const c = pk.ap ||= [], k = max(0, floor(s / 5)), sc = k * 5 + 2.5, p0 = pk.at(sc), hw = w * 0.5 + 0.3;
    if (c[k] == null) {
      let o = p0;
      for (; o < X.laneOff(e, 0, w, sc); o += 0.25) { pt(e, sc, o); if (X.road(o6[0] + o6[3] * hw, o6[1] - o6[2] * hw)) break; }
      pt(e, sc, X.laneOff(e, 0, w, sc));
      // 1차로조차 차도 밖으로 나오면 청크가 아직 없다: 저장하지 않고 다음에 다시 잰다.
      if (!X.road(o6[0], o6[1])) return l0;
      c[k] = max(0, o - p0);
    }
    return min(l0, pk.at(s) + c[k] + l0 - e.hd.ln.at(s, 0));
  }
  // 포켓 안 다른 차(교통 차 pk.q, 같은 표를 쓴다)와 나란히 겹치면 들어가지 않는다. 플레이어 차도 그 표에 넣어 교통 차가 옆으로 끼지 않게 한다.
  function pkFree(pk, e, s, len) {
    for (const o of pk.q || []) {
      if (!o.active || o.edge !== e || o.pk !== e) { pk.q.delete(o); continue; }
      if (o === AP.pkO) continue;
      const d = o.motion[0] - s;
      if (d > -(o.len + len) * .5 - 2 && d < (o.len + len) * .5 + 4) return false;
    }
    return true;
  }
  // 주변 정밀 차로와 연석은 주행 중에 도착한다. 예전 차로 수나
  // 다른 차의 폭으로 측정한 범위를 다음 접근에 쓰지 않는다.
  const ranges = new WeakMap();
  function laneRange(e) {
    const n = X.laneCount(e), hw = wid() * 0.5 - 0.3, ln = e.hd?.ln, old = ranges.get(e);
    if (old && old.n === n && old.hw === hw && old.ln === ln &&
        old.left === e.clA && old.right === e.crA) return old.range;
    let lo = -1, hi = -1;
    for (let l = 0; l < n; l++) {
      let ok = true;
      for (const f of [0.3, 0.5, 0.7]) { const s = e.L * f; pt(e, s, LOr(e, l, wid(), s)); const nx = -o6[3], nz = o6[2]; if (!X.road(o6[0] + nx * hw, o6[1] + nz * hw) || !X.road(o6[0] - nx * hw, o6[1] - nz * hw)) { ok = false; break; } }
      if (ok) { if (lo < 0) lo = l; hi = l; }
    }
    if (lo < 0) return [0, n - 1];
    const range = [lo, hi];
    ranges.set(e, { n, hw, ln, left: e.clA, right: e.crA, range });
    return range;
  }
  const fitLane = (e, l) => { const r = laneRange(e); return max(r[0], min(r[1], l)); };
  // 버스전용차로(data/bus-lane-roads.json, scripts/build-bus-lane-roads.mjs, 서울 OA-22396): 중앙 버스차로(맨 왼쪽 차로)는 들어가지 않고,
  // 가로변 버스차로(맨 오른쪽)는 출퇴근 시간(게임 시간대 아침,저녁. 요일,구간별 시간은 자료가 없어 평일 07~10시, 17~21시로 추정)에 우회전,도착 직전에만 쓴다. 토, 일, 공휴일(lib/shop-hours.js dayType)에는 가로변 버스차로 시간제가 쉬어 일반 차로처럼 쓴다.
  let BL = null;
  fetch(new URL('../data/bus-lane-roads.json', import.meta.url))
    .then(r => r.ok ? r.json() : null)
    .then(j => { BL = X.busLanes?.(j) ?? null; }, () => {});
  // Regional graphs reuse local road indices unrelated to Seoul's table.
  const busOf = e => (BL && !e.kr && e.ri >= 0 && e.ri < BL.length ? +BL[e.ri] : 0);
  const busRush = () => { const t = globalThis.__game?.env?.tod; return (t === 'morning' || t === 'sunset') && dayType() === 'wd'; }; // 가로변 버스차로는 평일만 (토, 일, 공휴일은 일반 차로)
  // 차로 l 이 버스차로라 못 쓰면 옆 일반 차로로. turnR: 우회전,도착 직전이라 가로변 버스차로를 써도 된다.
  function busFit(e, l, turnR) {
    const n = X.laneCount(e), b = busOf(e);
    if (n < 2 || !b) return l;
    if (b & 1 && l === 0) l = 1;
    if (b & 2 && l === n - 1 && !turnR && busRush() && n > (b & 1 ? 2 : 1)) l = n - 2;
    return l;
  }
  // 정차한 차를 비켜 갈 때도 일반 차로 변경과 같은 너비와 버스전용 제한을 지킨다.
  const canPass = (e, l) => fitLane(e, l) === l && busFit(e, l, false) === l;
  // 양쪽이 모두 한 차로인 짧은 연결로에서는 차로 번호가 끊길 수 있다.
  // 차로 변경 거리가 없으면 양 끝의 중심에 가장 가깝게 이어지는 선을 따른다.
  function straightLane(i, fallback) {
    const e = E(i);
    if (e.L > 18 || e.hd?.ln || e.ow || e.sep || !i || OFF(i) || X.laneCount(e) < 2) return fallback;
    const a = E(i - 1), b = E(i + 1);
    if (!a || !b || a.v !== e.u || e.v !== b.u || OFF(i + 1) ||
        a.dx1 * e.dx0 + a.dz1 * e.dz0 <= .94 || e.dx1 * b.dx0 + e.dz1 * b.dz0 <= .94 ||
        X.laneCount(a) !== 1 || X.laneCount(b) !== 1) return fallback;
    const w = wid(), from = LOr(a, 0, w, a.L), to = LOr(b, 0, w, 0);
    const n = X.laneCount(e);
    let best = fallback, dist = Infinity;
    for (let l = 0; l < n; l++) {
      if (!canPass(e, l)) continue;
      const d = max(abs(LOr(e, l, w, 0) - from), abs(LOr(e, l, w, e.L) - to));
      if (d < dist || d === dist && l === fallback) { best = l; dist = d; }
    }
    return best;
  }
  // On an undivided road the opposing side can gain our inside lane.
  // Keep the line of the through lanes across the change of numbering.
  function insideDrop(e, n) {
    if (!n || e.v !== n.u || e.ow || e.sep || n.ow || n.sep || e.ys || n.ys ||
        e.laneRoutes || n.laneRoutes || e.dx1 * n.dx0 + e.dz1 * n.dz0 < .985 ||
        !(e.hd?.ln?.facing?.n < n.hd?.ln?.facing?.n) || X.laneCount(e) !== X.laneCount(n) + 1) return false;
    // A kerb-side lane drop keeps the first centre in place.
    const w = wid(), target = X.laneOff(n, 0, w, 0);
    const left = X.laneOff(e, 0, w, e.L), right = X.laneOff(e, 1, w, e.L);
    return right > left + w && abs(right - target) < abs(left - target);
  }
  function wantLane(i) { const t = turnAt(i), n = X.laneCount(E(i)), w = wantLane0(i); return fitLane(E(i), busFit(E(i), w, w === n - 1 && (t === 2 || AP.dest && i >= AP.path.length - 2 || (E(i + 1) && E(i + 1).L - OFF(i + 1) < 70 && turnAt(i + 1) === 2)) && E(i).L - (i === AP.k ? AP.s : OFF(i)) < 60)); }
  function wantLane0(i) {
    const e = E(i), n = X.laneCount(e), t = turnAt(i);
    AP.wm = 1;
    if (n < 2) return 0;
    if (e.laneRoutes) {
      const k = incoming(e, E(i + 1), AP.lane);
      if (k >= 0) return k;
    }
    if (AP.dest && (i === AP.path.length - 1 || i === AP.path.length - 2 && AP.goalS < 120)) return n - 1;
    if (t === 1) return 0;
    if (t === 2) return n - 1;
    const t2 = E(i + 1) && E(i + 1).L - OFF(i + 1) < 70 ? turnAt(i + 1) : 0;
    // Signal at the usual turn-planning distance. The gap check is
    // still required before changing lanes, even with a left turn ahead.
    if (i === AP.k && e.L - AP.s < 70 && (t2 === 1 || AP.lane === 0) &&
        insideDrop(e, E(i + 1)) && canPass(e, 1)) return 1;
    if (t2 === 1) return 0;
    if (t2 === 2) return n - 1;
    AP.wm = 0; // 회전,도착이 없는 직진 구간의 평소 차로(꼭 가야 하는 차로는 아니다)
    // Keep a legal through lane. Look-ahead and temporary passing still
    // need an independent target for the end of the manoeuvre.
    let lane = i === AP.k && !AP.ov ? AP.lane : n > 2 ? 1 : 0;
    // 정차한 앞차 뒤로 바짝 붙기 전에 방향지시등을 켠다.
    // 실제 이동은 평소처럼 옆 차로의 앞뒤 간격을 다시 확인한 뒤에만 한다.
    if (i === AP.k && !AP.ov && AP.lsPass && AP.lsR?.edge === e && AP.lsR.lane === lane) {
      if (lane > 0 && canPass(e, lane - 1)) lane--;
      else if (lane + 1 < n && canPass(e, lane + 1)) lane++;
    }
    return straightLane(i, min(n - 1, lane));
  }
  // 간선 i(i > k)에 들어설 때의 차로: 돈 쪽 가장자리, 직진은 이어 받는다.
  function linkedLane(e, n, l) {
    if (l > 0 && insideDrop(e, n) && canPass(n, l - 1)) return l - 1;
    const k = incoming(e, n, l);
    return k < 0 ? -1 : fitLane(n, busFit(n, e.laneRoutes[k][1], false));
  }
  function entryLane(i) {
    const linked = linkedLane(E(i - 1), E(i), AP.lane);
    if (linked >= 0) return linked;
    const n = X.laneCount(E(i)), t = turnAt(i - 1);
    // 교차로 안 짧은 간선을 끼고 두 번 좌회전(유턴)하면 바깥 차로로 크게 돈다(안쪽 차로끼리는 최소 회전 반경보다 좁다).
    if (t === 1 && i > 1 && turnAt(i - 2) === 1 && E(i - 1).L - OFF(i - 1) < 30) return fitLane(E(i), n - 1);
    return fitLane(E(i), busFit(E(i), t === 1 ? 0 : t === 2 ? n - 1 : straightLane(i, min(n - 1, i - 1 === AP.k ? AP.lane : wantLane(i))), t === 2));
  }
  const laneAt = i => (i === AP.k ? AP.lane : i === AP.k - 1 ? AP.pl : entryLane(i));
  // 둔각 우회전 직후 양방향 차도가 더 오른쪽으로 굽으면 바깥 차로에서
  // 11 m 곡선을 따라가지 못해 맞은편으로 밀린다. 진출로 곡선과 차로 폭을 감안해 먼저 꺾는다.
  const BEND_START = 17.5, BEND_SPEED = 5;
  function bendingRight(i, e, n, dot) {
    if (dot >= 0 || dot <= -.5 || e.v < 0 || e.v !== n.u || OFF(i + 1) || n.ow || n.sep ||
        n.w < 10.5 || e.ys || n.ys || e.laneRoutes || e.dx1 * n.dz0 <= e.dz1 * n.dx0 ||
        min(e.L - OFF(i), n.L) * .45 < BEND_START) return false;
    m2[0] = BEND_START; X.sample(n, m2, o7);
    return n.dx0 * o7[3] - n.dz0 * o7[2] > .2;
  }
  // 교차로 곡선 반경: 간선 i와 i+1이 꺾이는 곳(거의 직진이거나 유턴이면 0)
  function cornerR(i) {
    const e = E(i), n = E(i + 1);
    if (!e || !n || e.ys || n.ys) return 0;
    if (e.laneRoutes && incoming(e, n, AP.lane) >= 0) return min(20, (e.L - OFF(i)) * .45, (n.L - OFF(i + 1)) * .45);
    const dot = e.dx1 * AP.ix[i + 1] + e.dz1 * AP.iz[i + 1];
    if (bendingRight(i, e, n, dot)) return BEND_START;
    return dot < 0.985 && dot > -0.5 ? min(11, (e.L - OFF(i)) * 0.45, (n.L - OFF(i + 1)) * 0.45) : 0;
  }
  // 지금 간선의 횡 위치 계획(AP.lc): 차로를 옮기거나 간선에 들어설 때 그 순간의 횡 위치 l0(s0)에서 목표 차로 중심까지
  // 정해진 길이 len 동안 옮기고, 그 뒤로는 차로 중심을 그대로 따른다. 예전에는 매 프레임 지금 횡 위치에서 다시 곡선을 그려
  // 목표에 다가갈수록 옮기는 속도가 줄어(쫓아가는 꼬리) 차로 변경이 수백 m 늘어지고 그동안 차선을 밟고 달렸다(광화문 15%).
  // 5차 보간으로 차로 안에서는 부드럽게 움직이고 경계에 머무는 시간을 줄인다.
  const latPlan = (e, s, tgt) => {
    const P = AP.lc;
    if (!P || P.e !== e) return tgt;
    const u = min(1, max(0, (s - P.s0) / P.len));
    return P.l0 + (tgt - P.l0) * u ** 3 * (10 + u * (6 * u - 15));
  };
  const LANE_CHANGE_M = 10;
  // 실제 차로 변경 시간은 대개 3~6초(Toledo, Zohar 2007 평균 약 4.6초): 3.5초 거리로 옮기되 옮길 폭이 작으면 줄인다.
  // 저속 굽은 길에서는 뒤 모서리가 연석을 넘지 않게 18 m 이상. 장애물을 비켜 갈 때는 짧게(2초).
  function planLat(e, tgt, rem) {
    const d = abs(tgt - AP.lat), urgent = AP.ov?.st || AP.nud || AP.lc?.e === e && fitLane(e, AP.lc.lane) !== AP.lc.lane, curved = AP.v < 6 && e.dx0 * e.dx1 + e.dz0 * e.dz1 < .99;
    let len = urgent ? max(MIN_LANE_CHANGE_M, AP.v * 2) : max(curved ? 18 : LANE_CHANGE_M, AP.v * 3.5 * min(1, max(0.45, d / 3.2)));
    len = max(MIN_LANE_CHANGE_M, min(len, rem - 3));
    if (AP.k && E(AP.k - 1).laneRoutes && AP.s < cornerR(AP.k - 1)) len = min(len, max(1, cornerR(AP.k - 1) - AP.s));
    AP.lc = { e, s0: AP.s, l0: AP.lat, len, lane: AP.lane, nud: AP.nud };
  }
  // 기준 경로에서 차 위치(AP.s)부터 d 미터 앞 점: o6. W.i, W.s(그 간선 위 위치), W.end(경로 끝)
  const W = { i: 0, s: 0, end: false };
  function ref(d) {
    let i = AP.k, s = AP.s + d, w = 0;
    W.end = false;
    for (;;) {
      const e = E(i);
      if (!e) return null;
      const Rp = i > 0 && i >= AP.k ? cornerR(i - 1) : 0;
      if (Rp > 0 && s < OFF(i) + Rp) return bez(i - 1, (Rp + s - OFF(i)) / (2 * Rp), i, s);
      const n = E(i + 1), R = n ? cornerR(i) : 0;
      if (!n || s <= e.L - R) {
        if (s > e.L) { s = e.L; W.end = true; }
        const tgt = LO(e, laneAt(i), wid(), s) + (i === AP.k && AP.nud && s < AP.nud[1] ? AP.nud[0] : 0);
        // 지금 간선에서는 현재 횡 위치에서 목표 차로까지 부드럽게 옮긴다(차로 변경,복귀 궤적).
        // 다음 간선들은 앞 간선 끝 차로 위치에서 이어 받아 부드럽게 옮긴다(간선마다 폭,차로 수가 달라 차로 중심이 옆으로 뛰는 곳).
        let lo = tgt;
        if (i === AP.k) lo = latPlan(e, s, tgt);
        else if (!(i > 0 && cornerR(i - 1) > 0)) { const pe = E(i - 1), p0 = LO(pe, laneAt(i - 1), wid(), pe.L); lo = p0 + (tgt - p0) * sm((s - OFF(i)) / max(15, AP.v * 3)); }
        pt(e, s, lo); W.i = i; W.s = s;
        return W;
      }
      if (s < e.L) return bez(i, (s - (e.L - R)) / (2 * R), i, s);
      s = s - e.L + OFF(i + 1); i++;
      if (++w > 60) return null;
    }
  }
  // 간선 i 끝 R 앞(차로 오프셋)과 간선 i+1 들어선 곳에서 R 뒤를 잇는 2차 베지어, t는 0..1
  function bez(i, t, wi, ws) {
    const e = E(i), n = E(i + 1), R = cornerR(i), nx = AP.ix[i + 1], nz = AP.iz[i + 1], s1 = OFF(i + 1) + R;
    const linked = e.laneRoutes && incoming(e, n, AP.lane) >= 0;
    const la = !linked && i === AP.k ? (AP.s >= e.L - R ? AP.lat : latPlan(e, e.L - R, LO(e, AP.lane, wid(), e.L - R))) : LO(e, laneAt(i), wid(), e.L - R);
    pt(e, e.L - R, la); const ax = o6[0], az = o6[1], ux = o6[2], uz = o6[3];
    pt(n, s1, LO(n, laneAt(i + 1), wid(), s1)); const qx = o6[0], qz = o6[1];
    // Match both tangents on the same 20 m blend as traffic vehicles.
    if (linked) {
      const h = hypot(qx - ax, qz - az) * .5, k = 1 - t;
      const bx = ax + ux * h, bz = az + uz * h, cx = qx - o6[2] * h, cz = qz - o6[3] * h;
      const gx = k*k*(bx-ax) + 2*k*t*(cx-bx) + t*t*(qx-cx), gz = k*k*(bz-az) + 2*k*t*(cz-bz) + t*t*(qz-cz), gl = hypot(gx, gz) || 1;
      o6[0] = k*k*k*ax + 3*k*t*(k*bx + t*cx) + t*t*t*qx; o6[1] = k*k*k*az + 3*k*t*(k*bz + t*cz) + t*t*t*qz;
      o6[2] = gx/gl; o6[3] = gz/gl;
      W.i = wi; W.s = ws;
      return W;
    }
    const det = e.dx1 * nz - e.dz1 * nx, u = abs(det) > 0.05 ? ((qx - ax) * nz - (qz - az) * nx) / det : -1, ok = u > 0 && u < 3 * R;
    const cx = ok ? ax + e.dx1 * u : (ax + qx) / 2, cz = ok ? az + e.dz1 * u : (az + qz) / 2, k = 1 - t;
    const gx = k * (cx - ax) + t * (qx - cx), gz = k * (cz - az) + t * (qz - cz), gl = hypot(gx, gz) || 1;
    o6[0] = k * k * ax + 2 * t * k * cx + t * t * qx; o6[1] = k * k * az + 2 * t * k * cz + t * t * qz; o6[2] = gx / gl; o6[3] = gz / gl;
    W.i = wi; W.s = ws; W.end = false;
    return W;
  }
  // 간선 위로 투영: [s, 횡거리(오른쪽 +), 거리²]. from 이후 구간만 본다(들어선 위치 앞은 무시).
  function proj(e, x, z, from = 0) {
    const P = e.pts; let bd = Infinity, bs = 0, bl = 0;
    for (let i = 0; i + 3 < P.length; i += 2) {
      if (e.cumLen[(i >> 1) + 1] < from) continue;
      const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, l2 = dx * dx + dz * dz || 1e-6, l = sqrt(l2);
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l2)), qx = ax + dx * t, qz = az + dz * t, d = (x - qx) ** 2 + (z - qz) ** 2;
      if (d < bd) { bd = d; bs = e.cumLen[i >> 1] + t * l; bl = ((z - az) * dx - (x - ax) * dz) / l; }
    }
    return [bs, bl, bd];
  }
  // 고정 장애물로 모든 차로가 막힌 간선: 5분 동안 경로에서 뺀다.
  const NO_MW = new Set(['scooter_125']);
  // 지역 도로망을 다시 짜면 간선 번호가 바뀌므로 양 끝 자리로 기억한다(번호로 두면 금지가 풀리고 엉뚱한 길이 막혔다).
  const BAN = new Map(), banKey = e => [e.pts[0], e.pts[1], e.pts.at(-2), e.pts.at(-1)].map(Math.round).join();
  const CLOSURES = X.roadClosures?.() || createRoadClosureController();
  const closureNow = () => X.closureNow?.() ?? 0;
  const banned = e => {
    if (CLOSURES.isClosed(e, closureNow())) return true;
    if (!BAN.size) return false;
    const t = BAN.get(banKey(e)); return t !== undefined && performance.now() - t < 3e5;
  };
  // Can this vehicle get through a one-lane road at all? Drawn alleys can be half taken by a building (Daejeon: 3.3 m left of 5.2 m).
  // Looked at from the junction before it, once a minute per road, so that the car never turns into one it has to back out of.
  const FIT = new Map(), FITS_AT = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4], FIT_ROOM = 0.1;
  function tooNarrow(e, s0, y, r) {
    if (e.al || e.ys || X.laneCount(e) > 1) return false;
    const k = banKey(e), now = performance.now();
    if (now - FIT.get(k) < 6e4) return false;
    if (FIT.size > 500) FIT.clear();
    FIT.set(k, now);
    for (let s = s0 + 4; s < e.L - 4; s += 2) if (FITS_AT.every(o => { pt(e, s, o); return X.hit(o6[0], o6[1], y, r); })) return true;
    return false;
  }
  function nearestEdge(x, z, fx, fz) {
    let best = null, bd = 1600, bs = 0;
    const consider = id => {
      const e = X.edges[id], P = e.pts;
      if (e.ys || e.dead || banned(e)) return;
      for (let i = 0; i + 3 < P.length; i += 2) {
        const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l2 = dx * dx + dz * dz || 1e-6, l = sqrt(l2), t = max(0, min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / l2));
        const rx = x - P[i] - dx * t, rz = z - P[i + 1] - dz * t;
        let d = rx * rx + rz * rz + (1 - (dx * fx + dz * fz) / l) * 120;
        if (e.laneRoutes && d < 1600) {
          // The outside lane of a wide mainline may be closer to a
          // parallel ramp axis than its own. Compare lane centres.
          const lat = (dx * rz - dz * rx) / l, s = e.cumLen[i >> 1] + t * l;
          let err = Infinity;
          for (let j = 0; j < e.laneRoutes.length; j++) err = min(err, abs(lat - X.laneOff(e, j, wid(), s)));
          d += err * err - lat * lat;
        }
        if (d < bd) { bd = d; best = e; bs = e.cumLen[i >> 1] + t * l; }
      }
    };
    X.edgesNear(x, z, consider);
    // The normal index uses edge midpoints. Long mainlines can be
    // missing from its window even next to a parallel entry ramp.
    if (bd > 4 || best?.deckLanes != null || best?.laneRoutes) {
      const grid = segGrid(), a = floor(x / CELL), b = floor(z / CELL);
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
        for (let k = grid.find(i, j), end = grid.end; k < end; k++) if (X.edges[grid.edge[k]].laneRoutes) consider(grid.edge[k]);
      }
    }
    return best && [best, bs];
  }
  // 1) 경로: 간선 단위 A*. 목표는 목적지에서 가장 가까운 간선들(양방향). 못 닿으면 목적지에 가장 가까이 간 간선까지.
  function route(e0, s0, gx, gz, only, committed) {
    const edges = X.edges, N = edges.length, goals = new Map();
    let gd = Infinity;
    if (only) { gd = 0; for (const h of only) if (!goals.has(h.e.id)) goals.set(h.e.id, [h.s, 0, 0, h]); }
    else X.edgesNear(gx, gz, id => { const e = edges[id]; if (e.ys || e.dead) return; const p = proj(e, gx, gz); if (p[2] < gd) gd = p[2]; goals.set(id, p); }, 2);
    for (const [id, p] of goals) if (sqrt(p[2]) > sqrt(gd) + 20) goals.delete(id);
    AP.gd = sqrt(gd);
    const cost = new Float64Array(N).fill(Infinity), via = new Int32Array(N).fill(-1), offA = new Float64Array(N), H = [];
    const hp = (f, id) => { let i = H.push([f, id]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; [H[i], H[p]] = [H[p], H[i]]; i = p; } };
    const pop = () => { const top = H[0], last = H.pop(); if (H.length) { let i = 0; H[0] = last; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < H.length && H[a][0] < H[m][0]) m = a; if (b < H.length && H[b][0] < H[m][0]) m = b; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return top; };
    const hd = id => { const P = edges[id].pts, n = P.length; return hypot(P[n - 2] - gx, P[n - 1] - gz); };
    cost[e0.id] = 0; offA[e0.id] = s0; hp(hd(e0.id) * 0.75, e0.id);
    let bestId = e0.id, bestH = hd(e0.id), found = -1;
    const tb = X.tb();
    // 이륜차(125cc 스쿠터)는 고속도로(도로 등급 0)에 들어가지 않는다(도로교통법 63조). 이미 고속도로 위에서 시작하면 그 간선만 허용
    const noMw = NO_MW.has(globalThis.__game?.st?.car?.vid);
    for (let it = 0; H.length && it < 300000; it++) {
      const [f, id] = pop(), e = edges[id];
      if (f > cost[id] + hd(id) * 0.75 + 1e-6) continue;
      if (goals.has(id) && goals.get(id)[0] >= offA[id] + (id === e0.id ? 8 : 0)) { found = id; break; }
      const h = hd(id); if (h < bestH) { bestH = h; bestId = id; }
      for (const [c, s] of nbrs(e)) {
        if (e === e0 && committed && c !== committed) continue;
        if (c.dead || banned(c) || CLOSURES.blocksTurn(e, c, closureNow()) || noMw && c.c === 0 && c !== e0 || tb?.has(e.id * 1048576 + c.id)) continue;
        const d = dirAt(c, s), t = turnK(e, d[0], d[1]), dot = e.dx1 * d[0] + e.dz1 * d[1];
        // 도로 등급(큰길 선호), 교차로마다 6(신호 대기 몫), 회전 각도, 좌회전은 더(신호가 길다), 유턴 크게
        // 짧은 간선(교차로 안 연결)을 끼고 두 번 꺾어 되돌아가는 것도 유턴으로 본다(반대 차로로 들어가 마주 오는 차와 맞선다).
        const pv = via[id] >= 0 && e.L < 30 ? edges[via[id]] : null, uu = dot < -0.5 || pv && pv.dx1 * d[0] + pv.dz1 * d[1] < -0.5;
        // 분리도로 사이 짧은 연결로에 회전 지름이 들어가지 않으면 여유 있는 우회를 우선한다.
        const tight = uu && pv?.sep && c.sep && e.sep && e.L < 2 * turnRadius && pv.L < 3 * turnRadius && c.L < 3 * turnRadius;
        const nc = cost[id] + (c.L - s) * (c.c <= 1 ? 0.75 : c.c === 2 ? 0.88 : 1) + 6 + (1 - dot) * 14 + (t === 1 ? 18 : 0) + (tight ? 1200 : uu ? 120 : 0);
        if (nc < cost[c.id]) { cost[c.id] = nc; via[c.id] = id; offA[c.id] = s; hp(nc + hd(c.id) * 0.75, c.id); }
      }
    }
    // Two ribbons that rejoin share their endpoint. Prefer the one
    // actually under the destination pin if both were reachable.
    if (!only && found >= 0 && via[found] >= 0) {
      const parent = edges[via[found]];
      if (parent.laneRoutes) for (const [c] of parent.laneRoutes) {
        const p = goals.get(c.id);
        if (p && c.v === edges[found].v && via[c.id] === parent.id && p[0] >= offA[c.id] && p[2] < goals.get(found)[2]) found = c.id;
      }
    }
    const end = found >= 0 ? found : bestId, ids = [];
    for (let k = end; k >= 0 && ids.length < 5000; k = k === e0.id ? -1 : via[k]) ids.push(k);
    ids.reverse();
    AP.path = []; AP.off = []; AP.ix = []; AP.iz = [];
    for (let i = 0; i < ids.length; i++) {
      const c = edges[ids[i]], pe = i ? edges[ids[i - 1]] : null;
      // 노드로 이어지지 않은 반대 방향 간선(가상 유턴)이면 사이에 반원 간선을 끼운다
      if (pe && c.u !== pe.v && pe.dx1 * c.dx0 + pe.dz1 * c.dz0 < -0.85 && uPartner(pe) === c) { const u = uArc(pe, c); if (u) push(u, 0); }
      push(c, i ? offA[ids[i]] : 0);
    }
    const last = edges[end], nl = AP.path.length - 1;
    AP.reach = found >= 0;
    AP.goalS = found >= 0 ? min(last.L - 2, max(nl > 0 ? OFF(nl) + 6 : s0 + 10, goals.get(end)[0])) : last.L - 2;
  }
  // ---- 골목: 큰길 그래프(지도 c0..2)에 없는 그려진 도로(c3,c4)로 출발지,목적지 근처에 즉석 그래프를 만든다(청크가 있는 곳만).
  // 꼭짓점이 같은 도로는 그 점에서, 끝점이 다른 도로 선분 3.5 m 안이면(T자) 그 선분 양끝과 잇는다. 골목은 양방향.
  const AC = 20;
  function alleyNet(cx, cz, R) {
    const key = new Map(), NX = [], NZ = [], ADJ = [], SEG = [], G = new Map(), R2 = (R + 60) ** 2, ends = [];
    const nid = (x, z) => { const k = Math.round(x * 2) * 4e6 + Math.round(z * 2); let i = key.get(k); if (i === undefined) { i = NX.length; key.set(k, i); NX.push(x); NZ.push(z); ADJ.push([]); } return i; };
    const link = (a, b, d) => { if (a !== b) { ADJ[a].push(b, d); ADJ[b].push(a, d); } };
    for (const w of X.ways(cx, cz, R)) {
      if (w.ys || w.c < 3 || w.c > 4 || !(w.w >= 2.8)) continue;
      let p = -1, first = -1;
      for (const [x, z] of w.pts) {
        if ((x - cx) ** 2 + (z - cz) ** 2 > R2) { p = -1; continue; }
        const i = nid(x, z);
        if (p >= 0 && p !== i) { link(p, i, hypot(NX[i] - NX[p], NZ[i] - NZ[p])); SEG.push(p, i); }
        if (first < 0) first = i;
        p = i;
      }
      if (first >= 0) ends.push(first, p);
    }
    for (let k = 0; k < SEG.length; k += 2) {
      const a = SEG[k], b = SEG[k + 1];
      for (let i = floor(min(NX[a], NX[b]) / AC); i <= floor(max(NX[a], NX[b]) / AC); i++) for (let j = floor(min(NZ[a], NZ[b]) / AC); j <= floor(max(NZ[a], NZ[b]) / AC); j++) { const c = ck(i, j), l = G.get(c); l ? l.push(k) : G.set(c, [k]); }
    }
    const net = { NX, NZ, ADJ, SEG, G };
    for (const i of ends) if (i >= 0 && ADJ[i].length <= 2) {
      const q = nearSeg(net, NX[i], NZ[i], 3.5, i);
      if (q) { const a = SEG[q.k], b = SEG[q.k + 1]; link(i, a, q.d + hypot(q.x - NX[a], q.z - NZ[a])); link(i, b, q.d + hypot(q.x - NX[b], q.z - NZ[b])); }
    }
    return net;
  }
  // 골목 선분 중 (x, z)에 가장 가까운 것: {k, d, x, z, i(가까운 끝 꼭짓점)}. skip 꼭짓점이 끝인 선분은 뺀다.
  function nearSeg(net, x, z, maxD, skip = -1) {
    const { NX, NZ, SEG, G } = net, r = ceil(maxD / AC); let best = null, bd = maxD;
    for (let i = floor(x / AC) - r; i <= floor(x / AC) + r; i++) for (let j = floor(z / AC) - r; j <= floor(z / AC) + r; j++) for (const k of G.get(ck(i, j)) || []) {
      const a = SEG[k], b = SEG[k + 1];
      if (a === skip || b === skip) continue;
      const dx = NX[b] - NX[a], dz = NZ[b] - NZ[a], l2 = dx * dx + dz * dz || 1e-6, t = max(0, min(1, ((x - NX[a]) * dx + (z - NZ[a]) * dz) / l2)), qx = NX[a] + dx * t, qz = NZ[a] + dz * t, d = hypot(x - qx, z - qz);
      if (d < bd) { bd = d; best = { k, d, x: qx, z: qz, i: t < 0.5 ? a : b }; }
    }
    return best;
  }
  function dijk(net, src) {
    const n = net.NX.length, D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1), H = [];
    const hp = (f, id) => { let i = H.push([f, id]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= f) break; [H[i], H[p]] = [H[p], H[i]]; i = p; } };
    const pop = () => { const top = H[0], last = H.pop(); if (H.length) { let i = 0; H[0] = last; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < H.length && H[a][0] < H[m][0]) m = a; if (b < H.length && H[b][0] < H[m][0]) m = b; if (m === i) break; [H[i], H[m]] = [H[m], H[i]]; i = m; } } return top; };
    D[src] = 0; hp(0, src);
    while (H.length) {
      const [d, i] = pop();
      if (d > D[i] || d > 2500) continue;
      const A = net.ADJ[i];
      for (let k = 0; k < A.length; k += 2) { const j = A[k], nd = d + A[k + 1]; if (nd < D[j]) { D[j] = nd; P[j] = i; hp(nd, j); } }
    }
    return { D, P };
  }
  // 큰길과 만나는 골목 꼭짓점: 큰길 간선 선에서 반폭 + 5 m 안. [{i, e, s, lat, d}]
  function handoffs(net, D, cx, cz) {
    const L = [], MG = new Map();
    X.edgesNear(cx, cz, id => {
      const e = X.edges[id]; if (e.ys || e.dead || e.c > 2 || banned(e)) return;
      const P = e.pts;
      for (let i = 0; i + 3 < P.length; i += 2) for (let a = floor(min(P[i], P[i + 2]) / AC); a <= floor(max(P[i], P[i + 2]) / AC); a++) for (let b = floor(min(P[i + 1], P[i + 3]) / AC); b <= floor(max(P[i + 1], P[i + 3]) / AC); b++) { const c = ck(a, b), l = MG.get(c); if (l) { if (l[l.length - 1] !== e) l.push(e); } else MG.set(c, [e]); }
    }, 4); // 간선은 중점 칸에 들어 있어 긴 간선까지 넉넉히(±1 km)
    for (let i = 0; i < D.length; i++) {
      if (!(D[i] < 2500)) continue;
      const x = net.NX[i], z = net.NZ[i], seen = new Set();
      for (let a = floor(x / AC) - 1; a <= floor(x / AC) + 1; a++) for (let b = floor(z / AC) - 1; b <= floor(z / AC) + 1; b++) for (const e of MG.get(ck(a, b)) || []) {
        if (seen.has(e)) continue; seen.add(e);
        const p = proj(e, x, z), d = sqrt(p[2]);
        if (d <= e.w * 0.5 + 5 && p[0] > 0.5 && p[0] < e.L - 0.5) L.push({ i, e, s: p[0], lat: p[1], d });
      }
    }
    return L;
  }
  // 목적지가 골목 안이면(큰길에서 20 m 넘게) 600 m 안에 들어왔을 때 큰길 경로 끝을 골목 입구에서 자르고 골목 길을 잇는다.
  // 골목 꺾이는 점(20도 넘게)은 앞뒤 최대 4 m(선분 반)에서 2차 베지어로 둥글린다: 좁은 골목에서 모서리를 가로질러 길 밖으로 나가지 않게.
  function fillet(a0) {
    const a = [a0[0], a0[1]];
    for (let i = 2; i < a0.length; i += 2) if (hypot(a0[i] - a[a.length - 2], a0[i + 1] - a[a.length - 1]) > 0.3) a.push(a0[i], a0[i + 1]);
    if (a.length < 4) return a;
    const o = [a[0], a[1]], n = a.length / 2;
    for (let i = 1; i < n - 1; i++) {
      const x = a[i * 2], z = a[i * 2 + 1], ax = x - a[i * 2 - 2], az = z - a[i * 2 - 1], bx = a[i * 2 + 2] - x, bz = a[i * 2 + 3] - z, la = hypot(ax, az), lb = hypot(bx, bz);
      if (la < 0.3 || lb < 0.3 || (ax * bx + az * bz) / (la * lb) > 0.94) { o.push(x, z); continue; }
      const d = min(4, la * 0.5, lb * 0.5), px = x - ax / la * d, pz = z - az / la * d, qx = x + bx / lb * d, qz = z + bz / lb * d;
      for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t; o.push(u * u * px + 2 * u * t * x + t * t * qx, u * u * pz + 2 * u * t * z + t * t * qz); }
    }
    o.push(a[a.length - 2], a[a.length - 1]);
    return o;
  }
  function tail() {
    const c = X.st.car, [gx, gz] = AP.dest, net = alleyNet(gx, gz, 450), g = nearSeg(net, gx, gz, 40);
    if (!g) return false;
    const { D, P } = dijk(net, g.i), H = handoffs(net, D, gx, gz);
    // 후보마다 골목 길이 + 차에서 거리 몫으로 점수를 매기고, 큰길 경로는 좋은 후보들 중 실제로 닿는 곳으로 찾는다(조각난 간선은 못 닿는다).
    const sc = h => D[h.i] + 0.25 * hypot(net.NX[h.i] - c.pos.x, net.NZ[h.i] - c.pos.z) + ((h.e.sep || h.e.ow) && h.lat < -2 ? 400 : 0);
    H.sort((a, b) => sc(a) - sc(b));
    if (!H.length || D[H[0].i] < 12) return !!H.length;
    const cand = H.filter(h => sc(h) <= sc(H[0]) + 250).map(h => ({ ...h, s: min(max(h.s, 1), h.e.L - 1) }));
    const old = [AP.path, AP.off, AP.ix, AP.iz, AP.goalS, AP.reach, AP.k], e = E(AP.k);
    route(e, AP.s, gx, gz, cand);
    if (!AP.reach) { [AP.path, AP.off, AP.ix, AP.iz, AP.goalS, AP.reach, AP.k] = old; return false; }
    const best = cand.find(h => h.e === AP.path[AP.path.length - 1]);
    AP.goalS = best.s;
    AP.k = 0;
    // 큰길 마지막 간선을 골목 입구 위치에서 자른다(신호,속도 성질은 그대로)
    const n = AP.path.length - 1, le = AP.path[n], s1 = AP.goalS, pts = [];
    for (let i = 0; i < le.cumLen.length && le.cumLen[i] < s1; i++) pts.push(le.pts[i * 2], le.pts[i * 2 + 1]);
    m1[0] = s1; X.sample(le, m1, o6); pts.push(o6[0], o6[1]);
    const cut = n > 0 || s1 - AP.s > 8 ? X.mkEdge(le.c, le.w, pts) : null;
    if (cut) { Object.assign(cut, { sep: le.sep, ow: le.ow, vl: le.vl, vo: le.vo }); AP.path[n] = cut; } else if (n > 0) { AP.path.pop(); AP.off.pop(); AP.ix.pop(); AP.iz.pop(); }
    const ap = [];
    for (let i = best.i, w = 0; i >= 0 && w < 5000; i = P[i], w++) { ap.push(net.NX[i], net.NZ[i]); if (i === g.i) break; }
    ap.push(g.x, g.z);
    const ae = X.mkEdge(3, 5, fillet(ap));
    if (!ae) return true;
    ae.vl = 6.9; ae.al = 1;
    push(ae, 0); AP.goalS = ae.L - 0.5; AP.reach = true;
    return true;
  }
  // 출발지가 골목이면(큰길 선에서 반폭 + 6 m 넘게) 골목으로 가장 가까운(목적지 쪽) 큰길 입구까지 가는 간선을 앞에 둔다.
  function head(c, gx, gz) {
    const net = alleyNet(c.pos.x, c.pos.z, 500), g = nearSeg(net, c.pos.x, c.pos.z, 25);
    if (!g) return null;
    const { D, P } = dijk(net, g.i), H = handoffs(net, D, c.pos.x, c.pos.z), dest = Number.isFinite(gx);
    let best = null, bs = Infinity;
    for (const h of H) {
      m1[0] = h.s; X.sample(h.e, m1, o6);
      const tg = dest ? hypot(gx - net.NX[h.i], gz - net.NZ[h.i]) || 1 : 1, dot = dest ? (o6[2] * (gx - net.NX[h.i]) + o6[3] * (gz - net.NZ[h.i])) / tg : 0;
      // 차가 보는 쪽으로 나가는 골목 길을 고른다(좁은 골목에서 돌려 나가기는 어렵다): 첫 2 m 넘는 점의 방향
      let ix = g.x, iz = g.z;
      for (let i = h.i, w = 0; i >= 0 && w < 5000; i = P[i], w++) { if (hypot(net.NX[i] - g.x, net.NZ[i] - g.z) > 2) { ix = net.NX[i]; iz = net.NZ[i]; } if (i === g.i) break; }
      const fd = ((ix - c.pos.x) * -sin(c.yaw) + (iz - c.pos.z) * -cos(c.yaw)) / (hypot(ix - c.pos.x, iz - c.pos.z) || 1);
      const sc = D[h.i] + (dest ? 0.5 * tg + 30 * (1 - dot) : 0) + ((h.e.sep || h.e.ow) && h.lat < -2 ? 400 : 0) + (fd < 0 ? 300 : 0);
      if (sc < bs) { bs = sc; best = h; }
    }
    if (!best) return null;
    const ap = [];
    for (let i = best.i, w = 0; i >= 0 && w < 5000; i = P[i], w++) ap.push(net.NZ[i], net.NX[i]);
    ap.push(g.z, g.x); ap.reverse();
    const ae = X.mkEdge(3, 5, fillet(ap));
    return ae ? (ae.vl = 6.9, ae.al = 1, [ae, best]) : null;
  }
  // 막힌 간선을 빼고 다시 짠다. 새 출발 간선이 차가 선 차도가 아니면(분리대 건너 반대 차도 등) 되돌리고 그대로 기다린다.
  function reroute(e) {
    const c = X.st.car, keep = { ...AP, path: AP.path.slice(), off: AP.off.slice(), ix: AP.ix.slice(), iz: AP.iz.slice() }, D = AP.dest;
    BAN.set(banKey(e), performance.now()); set(true, ...D);
    // 지역 도로망 밖 목적지는 처음부터 닿지 않는다(reach 거짓). 새 길이 옛 길만큼 가까이 가면 막힌 간선을 뺀 채로 간다.
    const end = P => { const l = P.at(-1); return l ? hypot(l.pts.at(-2) - D[0], l.pts.at(-1) - D[1]) : Infinity; };
    if (!AP.reach && (keep.reach || end(AP.path) > end(keep.path) + 100)) { BAN.delete(banKey(e)); set(true, ...D); }
    const n = AP.path[0], p = n && proj(n, c.pos.x, c.pos.z);
    if (!AP.on || !p || !canRejoinRoad(n.w, p[2], c.yaw, dirAt(n, p[0]))) {
      BAN.delete(banKey(e));
      Object.assign(AP, keep);
      if (AP.pkE) AP.pkO.active = true;
      c.ai = c.ai || { st: 0, a: 0, b: 0 };
    }
  }
  function set(on = !AP.on, gx, gz) {
    if (AP.pkO) AP.pkO.active = false;
    AP.pkE = null;
    const c = X.st?.car;
    if (!on) AP.pg = null;
    if (!on || !c || X.st.mode !== 'drive') { if (AP.on) X.toast(on ? 'apNo' : 'apOff'); AP.on = false; if (c) c.ai = null; return false; }
    const fx = -sin(c.yaw), fz = -cos(c.yaw);
    let hit = nearestEdge(c.pos.x, c.pos.z, fx, fz);
    AP.dest = Number.isFinite(gx) ? [gx, gz] : null;
    AP.tail = 0; AP.tT = 0; AP.tN = 0;
    // 큰길에서 떨어진 골목에서 켜면 골목 길로 큰길까지 나간다
    const hd = !hit || sqrt(proj(hit[0], c.pos.x, c.pos.z)[2]) > hit[0].w * 0.5 + 6 ? head(c, gx, gz) : null;
    if (hd) {
      const [ae, h] = hd;
      if (AP.dest) route(h.e, h.s, gx, gz); else { AP.path = []; AP.off = []; AP.ix = []; AP.iz = []; push(h.e, 0); }
      AP.off[0] = h.s; AP.ix[0] = (m1[0] = h.s + 0.5, X.sample(h.e, m1, o6), o6[2]); AP.iz[0] = o6[3];
      for (const a of [AP.path, AP.off, AP.ix, AP.iz]) a.unshift(0);
      AP.path[0] = ae; AP.ix[0] = ae.dx0; AP.iz[0] = ae.dz0;
      hit = [ae, 0];
    }
    if (!hit) { X.toast('apNo'); return (AP.on = false); }
    AP.s = hit[1]; AP.k = 0; AP.v = abs(c.speed);
    if (!hd) { if (AP.dest) route(hit[0], hit[1], gx, gz); else { AP.path = []; AP.off = []; AP.ix = []; AP.iz = []; push(hit[0], 0); } }
    if (AP.dest && AP.gd > 20) AP.tail = 1;
    const p = proj(hit[0], c.pos.x, c.pos.z), n = X.laneCount(hit[0]);
    if (hd) AP.s = p[0];
    AP.lat = p[1]; AP.lane = 0; let bd = Infinity;
    for (let l = 0; l < n; l++) { const d = abs(LO(hit[0], l, wid(), AP.s) - p[1]); if (d < bd) { bd = d; AP.lane = l; } }
    AP.pl = AP.lane;
    let len = -AP.s; for (let i = 0; i < AP.path.length; i++) len += AP.path[i].L - OFF(i);
    if (AP.dest) len -= AP.path[AP.path.length - 1].L - AP.goalS;
    Object.assign(AP, { lc: null, pn: null, rv: null, sbT: 0, sb: Infinity, sw: Infinity, on: true, nud: null, goL: null, done: 0, t: 0, aD: 0, pw: 0, hold: null, rorT: 0, rorK: -1, lvT: 0, lsR: null, lsPass: false, lsT: 0, ov: null, kt: null, ktN: 0, t0: 0 });
    c.ai = { st: 0, a: 0, b: 0 }; c.onTakeover = () => { AP.on = false; X.toast('apOff'); };
    X.toast(AP.dest ? 'apGo' : 'apOn', { d: (max(0, len) / 1000).toFixed(1) });
    return true;
  }
  // IDM 가속도: 속도 v, 앞 대상 속도 vl, 간격 gap(없으면 Infinity), 희망 속도 v0
  const idm = (v, vl, gap, v0) => { const ss = S0 + max(0, v * T_GAP + v * (v - vl) / (2 * sqrt(A_MAX * B_COMF))); return A_MAX * (1 - (v / max(0.1, v0)) ** 4 - (gap < 1e8 ? (ss / max(0.1, gap)) ** 2 : 0)); };
  // MOBIL(Kesting, Treiber, Helbing 2007) 차로 변경 판단. 안전: 옮긴 뒤 새 뒤차가 B_SAFE보다 세게 밟지 않고 앞뒤 간격이 남는다.
  // 이득: 내 가속 이득 + 공손함 p x (새 뒤차 손해 + 옛 뒤차 이득) > 문턱. 꼭 가야 하는 차로(회전,도착)는 안전만 본다.
  const POLITE = 0.3, A_TH = 0.25;
  // force: 차도 밖이나 버스전용 차로처럼 있어선 안 될 차로에서 나오는 변경. 실제 끼어들기처럼 뒤차가 조금 더 세게(4.5 m/s2까지) 줄이게 둔다.
  function mobil(tOff, x, z, fx, fz, v, sp, v0, must, cur, force) {
    const [f, b] = laneNeighbors(X, tOff, x, z, fx, fz, sp);
    if (force) AP.mg = b && b[0] < 1.5 && b[0] > -(sp.length || 4.6) ? { v: b[1], s: AP.s } : null;
    if (f && f[0] < mergeFrontGap(v, f[1]) || b && b[0] < 1.5) return false;
    const bNew = b ? idm(b[1], v, b[0], b[2].maxSpeed || v0) : 0;
    if (bNew < -B_SAFE * (force ? 1.5 : 1)) return false;
    if (must) return true;
    const aNew = idm(v, f ? f[1] : v0, f ? f[0] : 1e9, v0), aOld = idm(v, cur ? cur[1] : v0, cur ? cur[0] : 1e9, v0);
    const bOld = b ? idm(b[1], f ? f[1] : b[1], b[0] + (f ? f[0] + sp.length : 1e9), b[2].maxSpeed || v0) : 0;
    return aNew - aOld + POLITE * (bNew - bOld) > A_TH;
  }
  // 택시는 기존 렌즈를 직접 밝힌다. 나머지 차종은 차체 모서리의 보조등을 쓴다.
  let LB = null;
  function lamps(sig, t) {
    const on = sig && (t * 3) % 2 < 1.2;
    if (X.fleetTurn) {
      const taxi = X.st.car.id === 'sedan_mid';
      X.fleetTurn.value = taxi && on ? sig : 0;
      if (taxi) {
        if (LB) LB.g.visible = false;
        return;
      }
    }
    const R = X.fleetRoot?.(), T = X.THREE;
    if (!R || !R.parent || !T) return;
    const m = R.children[R.children.length - 1];
    if (!LB || LB.m !== m) {
      if (LB) LB.g.removeFromParent();
      R.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(R.matrixWorld).invert(), bb = new T.Box3(), tb = new T.Box3(), mm = new T.Matrix4();
      m?.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || /door|mirror|wheel/i.test(o.name)) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(mm.multiplyMatrices(inv, o.matrixWorld)); bb.union(tb); });
      if (bb.isEmpty()) return;
      const g = new T.Group(), geo = new T.BoxGeometry(0.22, 0.12, 0.08), mat = new T.MeshBasicMaterial({ color: 0xffa31a }), y = bb.min.y + (bb.max.y - bb.min.y) * 0.5, cx = (bb.min.x + bb.max.x) / 2, hx = (bb.max.x - bb.min.x) * 0.36, L = [], Rr = [];
      // 차체 귀퉁이는 둥글어 상자 끝에 두면 차 밖에 뜬다: 폭의 72%, 높이 절반, 앞뒤 끝
      for (const [x, z, a] of [[cx - hx, bb.min.z + 0.02, L], [cx - hx, bb.max.z - 0.02, L], [cx + hx, bb.min.z + 0.02, Rr], [cx + hx, bb.max.z - 0.02, Rr]]) { const k = new T.Mesh(geo, mat); k.position.set(x, y, z); g.add(k); a.push(k); }
      g.matrixAutoUpdate = false; R.parent.add(g); LB = { g, m, L, R: Rr };
    }
    LB.g.visible = !!(R.visible && on);
    if (LB.g.visible) { LB.g.matrix.copy(R.matrixWorld); for (const k of LB.L) k.visible = sig !== 2; for (const k of LB.R) k.visible = sig !== 1; }
  }
  // 지금 켤 등: 후진은 비상등(3), 40 m 안(빠르면 더 앞) 회전이나 회전 중은 그쪽, 차로를 옮기는 중(목표까지 0.5 m 넘게 남음)이면 그쪽. 원인이 끝나도 1초 더 켠다.
  function signal(e, rem, spd, dt) {
    let s = 0;
    if (AP.rv || AP.kt) s = 3;
    else {
      const t0 = turnAt(AP.k), tp = AP.k > 0 && AP.s < OFF(AP.k) + cornerR(AP.k - 1) + 3 ? turnAt(AP.k - 1) : 0;
      if (tp) s = tp; else if (AP.pn) s = AP.pn.l > AP.lane ? 2 : 1; else if (t0 && rem < 40 + spd * 2) s = t0;
      else { const d = LO(e, AP.lane, wid(), AP.s) + (AP.nud && AP.s < AP.nud[1] ? AP.nud[0] : 0) - AP.lat; if (abs(d) > 0.5) s = d > 0 ? 2 : 1; }
    }
    if (s) { AP.sig = s; AP.sigT = 1; } else if ((AP.sigT -= dt) <= 0) AP.sig = 0;
    AP.blk = (AP.blk || 0) + dt;
    lamps(AP.sig, AP.blk);
  }
  const HOLD_MAX = 25;
  const rx = new Float64Array(80), rz = new Float64Array(80), rtx = new Float64Array(80), rtz = new Float64Array(80);
  function update(dt) {
    const c = X.st.car, sp = spec(), v = c.speed, fx = -sin(c.yaw), fz = -cos(c.yaw);
    if (!c.ai) { AP.on = false; return; }
    AP.v = abs(v); AP.t0 += dt;
    // --- 위치 추정: 지금 간선과 다음 간선에 투영, 다음 간선이 더 가깝고 그 위에 올라섰으면 넘어간다.
    let e = E(AP.k);
    if (!e) { set(false); return; }
    // A scheduled work zone can activate after planning. Rebuild from the
    // current vehicle position and keep all legal turn restrictions.
    if (CLOSURES.isClosed(e, closureNow())) { reroute(e); return; }
    const nextEdge = E(AP.k + 1);
    if (nextEdge && CLOSURES.blocksTurn(e, nextEdge, closureNow())) { reroute(e); return; }
    let p = proj(e, c.pos.x, c.pos.z, OFF(AP.k));
    // 부딪혀 뒤로 밀리면 앞서 간 간선 번호를 되돌린다(안 그러면 멀리 있는 목표를 향해 꺾다 엉킨다).
    for (let g = 0; g < 3 && AP.k > 0 && p[2] > 4; g++) {
      const b = E(AP.k - 1), q = proj(b, c.pos.x, c.pos.z, OFF(AP.k - 1));
      if (!(q[2] + 4 < p[2] && q[0] < b.L - 1.5)) break;
      AP.k--; e = b; p = q; AP.lane = min(X.laneCount(b) - 1, AP.pl); AP.ov = AP.nud = null;
      if (AP.rorK > AP.k) AP.rorK = -1;
    }
    // Past the lane-change window, stay on the actual branch and
    // route from there. Never steer across the splitter to make the exit.
    const branch = e.laneRoutes?.[AP.lane]?.[0];
    if (branch && p[0] >= e.L - 18 && E(AP.k + 1) && E(AP.k + 1) !== branch &&
        !branch.dead && !banned(branch) && !X.tb()?.has(e.id * 1048576 + branch.id)) {
      if (AP.dest) {
        route(e, p[0], ...AP.dest, null, branch);
        AP.k = 0; AP.pl = AP.lane; AP.tail = AP.gd > 20 ? 1 : 0; AP.tN = AP.tT = 0;
      } else for (const a of [AP.path, AP.off, AP.ix, AP.iz]) a.length = AP.k + 1;
      AP.pn = AP.ov = null;
    }
    for (let g = 0; g < 3; g++) {
      const n = E(AP.k + 1);
      if (!n) break;
      const q = proj(n, c.pos.x, c.pos.z, OFF(AP.k + 1));
      if (p[0] > e.L - 0.6 || q[0] > OFF(AP.k + 1) + 0.5 && q[2] <= p[2] + 0.25 && p[0] > e.L - cornerR(AP.k) - 2) {
        const t = turnAt(AP.k), nl = X.laneCount(n);
        const linked = linkedLane(e, n, AP.lane);
        AP.pl = AP.lane; AP.k++; e = n; p = q;
        AP.lane = linked >= 0 ? linked : fitLane(n, busFit(n, t === 1 ? 0 : t === 2 ? nl - 1 : min(nl - 1, AP.lane), t === 2));
        AP.ov = AP.nud = null;
        if (!t && linked < 0) AP.lane = straightLane(AP.k, AP.lane);
        if (AP.goL && X.lights[E(AP.k - 1).el] === AP.goL) AP.goL = null;
        if (AP.k > 40 && !AP.dest) { for (const a of [AP.path, AP.off, AP.ix, AP.iz]) a.splice(0, 30); AP.k -= 30; if (AP.rorK >= 0) AP.rorK -= 30; }
      } else break;
    }
    AP.s = p[0]; AP.lat = p[1];
    // 골목 안 목적지: 600 m 안에 들어오면(그쪽 청크가 있을 때) 마지막 구간을 골목 길로 바꾼다. 실패하면 8초 뒤 다시(3번까지).
    if (AP.tail === 1 && (AP.tT -= dt) <= 0) {
      if (E(AP.k).id < 0 || hypot(c.pos.x - AP.dest[0], c.pos.z - AP.dest[1]) > 600) AP.tT = 2;
      else if (tail()) { AP.tail = 2; e = E(AP.k); p = proj(e, c.pos.x, c.pos.z, OFF(AP.k)); AP.s = p[0]; AP.lat = p[1]; }
      else { AP.tT = 8; if (++AP.tN > 3) AP.tail = 0; }
    }
    const nL = X.laneCount(e), rem = e.L - AP.s;
    {
      const pk = e.hd?.ln?.pk, L = sp.length || 4.6;
      if (AP.pkE && (AP.pkE !== e || !pk || AP.lane !== 0 || turnAt(AP.k) !== 1)) { AP.pkO.active = false; AP.pkE = null; }
      if (!AP.pkE && pk && !e.al && AP.lane === 0 && turnAt(AP.k) === 1 && AP.s > pk.s0 - 8 && rem > 8 && pkFree(pk, e, AP.s, L)) {
        AP.pkE = e; AP.pkO = { active: true, edge: e, pk: e, motion: [AP.s], len: L };
      }
      if (AP.pkE) { AP.pkO.motion[0] = AP.s; (pk.q ||= new Set()).add(AP.pkO); }
    }
    AP.cte = AP.lat - LO(e, min(AP.lane, nL - 1), wid(), AP.s);
    // 길에서 많이 벗어나면(밀리거나 사고, 길 없는 곳에서 켬) 천천히 길로 돌아가고, 30 m 넘게 3초면 지금 자리에서 다시 경로를 짠다.
    const far = p[2] > 100;
    if (p[2] > 900) { AP.t += dt; if (AP.t > 3) set(true, ...(AP.dest || [])); } else AP.t = far ? AP.t + 1e-9 : 0;
    const spd = AP.v, len = sp.length || 4.6, hl = len * 0.5;
    // 날씨 감속은 다른 차와 같은 법정 값(regional.js wetSpeed: 비, 눈 20/100, 결빙, 짙은 안개, 눈 20 mm 50/100; 다리는 bridgeSpeed로 먼저 얼음)
    const wx = globalThis.__game?.weather, wL = wx?.climRoad || (wx?.liveOn ? wx.liveData : null), wf = wetSpeed(wx?.mode, wL, !!wx?.foggy), bf = bridgeSpeed(wx?.mode, wL, !!wx?.foggy);
    const lim = ed => min(ed.szR || ed.sz ? SZ_LIM : ed.vl || FREE[ed.c] || 12, (sp.maxSpeed || 30) * 0.92) * (ed.bridge ? bf : ed.tun ? 1 : wf); // 어린이보호구역 길은 30 km/h(교통 차 schoolZone, 단속 카메라와 같은 구역)
    // --- 차로 계획
    let want = AP.ov ? AP.ov.l : wantLane(AP.k);
    if (want > nL - 1) want = nL - 1;
    if (AP.lane > nL - 1) AP.lane = nL - 1;
    // 진로를 바꾸기 전에 방향지시등을 먼저 켠다(도로교통법 시행령 별표 2: 일반도로는 바꾸려는 지점 30 m 앞). 켠 뒤 lead초가 지나야 옮긴다.
    // 교차로 60 m 안처럼 남은 길이 짧으면 1초. 장애물을 비켜 가는 차로 변경(ov.st, 막힌 앞차)은 기다리지 않는다.
    if (AP.pn) AP.pn.t += dt;
    const sLead = rem < 60 ? 1 : min(3, max(1.5, 30 / max(spd, 1)));
    if (want !== AP.lane && (rem > 18 || spd < 3 && rem > 7) && (AP.k === 0 || AP.s > OFF(AP.k) + cornerR(AP.k - 1) + 2)) {
      const step = AP.lane + (want > AP.lane ? 1 : -1), tOff = LO(e, step, wid(), AP.s) - AP.lat;
      // 그려진 차도 밖 차로(laneRange 밖)에서 돌아오는 변경도 비켜 가기처럼 기다리지 않는다.
      if (!AP.pn || AP.pn.l !== step || AP.pn.d) AP.pn = { l: step, t: AP.ov || fitLane(e, AP.lane) !== AP.lane ? sLead : 0 };
      if (AP.pn.t >= sLead && mobil(tOff, c.pos.x, c.pos.z, fx, fz, spd, sp, lim(e), true, null, fitLane(e, AP.lane) !== AP.lane || busFit(e, AP.lane, false) !== AP.lane)) { AP.lane = step; AP.pn = null; }
    } else if (AP.pn && !AP.pn.d) AP.pn = null;
    // --- 조향: pure pursuit, 앞을 볼 거리는 속도에 비례
    // 고정 장애물을 피해 여러 차로를 가로지를 때는 저속에서도 조향 여유가 필요하다.
    // 차가 아직 원래 차로에 있으면 옆 차로로 옮길 조향을 일찍 시작한다.
    // 횡 위치 계획: 간선이 바뀌거나, 목표 차로,비켜 가기가 바뀌거나, 밀려서 계획에서 1 m 넘게 벗어나면 지금 자리에서 다시 잡는다.
    {
      const nud = AP.nud && AP.s < AP.nud[1] ? AP.nud[0] : 0, tg = LO(e, AP.lane, wid(), AP.s) + nud, P = AP.lc;
      // 모퉁이를 도는 중(앞뒤 곡선 구간)에는 간선 횡거리가 뜻이 없으므로 벗어남으로 다시 잡지 않는다.
      const bend = AP.s > e.L - cornerR(AP.k) - 1 || AP.k > 0 && AP.s < OFF(AP.k) + cornerR(AP.k - 1);
      if (!P || P.e !== e || P.lane !== AP.lane || P.nud !== AP.nud || !bend && abs(latPlan(e, AP.s, tg) - AP.lat) > 1) planLat(e, tg, rem);
    }
    // 기둥을 지날 때까지 가까운 점을 따라간다. 횡오차가 줄자마자 먼 점을 보면 차가 회피 곡선 안쪽을 잘라 간다.
    const dodge = AP.ov?.st && AP.s < AP.ov.s;
    const Ld = dodge ? max(3.5, min(28, 2 + spd * .72)) : max(e.al ? 4 : 6, min(28, 4.5 + spd * 0.55));
    if (!ref(Ld)) return;
    // 도는 동안 차체는 가는 쪽보다 덜 돌아가 있고(차마다 뒷바퀴까지 거리만큼) 뒷바퀴가 안쪽을 지난다. 가는 쪽으로 조준하고, 그만큼 바깥으로 돈다
    const cut = abs(v) > .5 ? (c.drift || 0) * .58 : 0, turning = !dodge && (AP.s > e.L - cornerR(AP.k) - 1 - Ld || AP.k > 0 && AP.s < OFF(AP.k) + cornerR(AP.k - 1));
    const wide = AP.wide = (AP.wide || 0) + ((turning ? max(-.9, min(.9, cut * len * 2.2)) : 0) - (AP.wide || 0)) * min(1, dt * 10); // 몫은 관악, 강남 모퉁이에서 연석과 중앙선 사이에 들도록 맞춘 추정
    const tx = o6[0] + fz * wide, tz = o6[1] - fx * wide;
    const yt = atan2(c.pos.x - tx, c.pos.z - tz) - c.yaw + cut, al = atan2(sin(yt), cos(yt));
    const wb = max(3, len * 0.85), ms = steeringLimit(spd, wb, sp.steer || 0.52);
    // 목표가 옆,뒤(90도 넘게)면 pure pursuit 식은 거의 안 꺾으므로(바로 뒤면 0) 그쪽으로 끝까지 꺾는다.
    const steer = v >= 0 && spd < 4 && abs(al) > 1.57 ? (al < 0 ? -ms : ms) : max(-ms, min(ms, 2 * sin(al) / Ld * wb * (1 + spd / 30) * (v < 0 ? -1 : 1)));
    // 골목에서 세 번에 나눠 돌 때는 정지 거리만큼 일찍 가감속을 바꾼다. 범퍼 너머 0.8 m도 비워 둔다.
    // (막혀서 경로를 다시 짠 뒤 첫 길이 반대 방향일 때도 같다.)
    if (AP.kt || AP.k === 0 && abs(al) > 2 && spd < 2 && !AP.ktN && AP.t0 < 4) {
      const kt = AP.kt ||= { ph: 0, x: c.pos.x, z: c.pos.z, n: 0, sg: al < 0 ? -1 : 1 };
      const ok = abs(al) < 0.35 || kt.n > 9;
      if (ok && abs(v) < 0.3) { AP.kt = null; AP.ktN = 1; }
      // (이 차 모델은 후진 중 브레이크가 안 들으므로 후진을 멈출 때는 앞으로 살짝 밟는다)
      else if (ok) { c.ai.st = 0; c.ai.a = v < -0.3 ? 0.4 : 0; c.ai.b = alleyStop(v, dt, sp.brake, false).pedal; return; }
      else {
        // A reroute can start a three-point turn next to a red light. Hold the
        // next leg at rest if the bumper could cross the line during the turn.
        const leg = kt.ph ? 3.5 : 4;
        const line = e.el >= 0 && !X.inBox(e) ? rem - hl - X.stopRem(e) : Infinity;
        if (spd < .3 && line >= 0 && line < leg + .8 && X.sig(X.lights[e.el], e.ea) === 1) {
          c.ai.a = 0; c.ai.b = 1; return;
        }
        const fw = !kt.ph, sw = wid() * .5;
        const blocked = d => {
          const k = (fw ? 1 : -1) * (hl + .8 + d);
          const nx = c.pos.x + fx * k, nz = c.pos.z + fz * k;
          return [0, sw, -sw].some(o => !X.road(nx - fz * o, nz + fx * o) || X.hit(nx - fz * o, nz + fx * o, c.pos.y + .6, .9));
        };
        const hazard = blocked(0);
        const { distance: stop, pedal } = alleyStop(v, dt, sp.brake, hazard);
        const end = kt.braking ||= hazard || hypot(c.pos.x - kt.x, c.pos.z - kt.z) + stop >= leg || blocked(stop);
        kt.t = (kt.t || 0) + dt;
        // 4초 넘게 한쪽으로 못 움직이면(뒤가 막힘 등) 방향을 바꾼다
        if (end && abs(v) < 0.3 || kt.t > 4 && abs(v) < 0.3) { kt.ph ^= 1; kt.braking = false; kt.n++; kt.x = c.pos.x; kt.z = c.pos.z; kt.t = 0; }
        signal(e, rem, spd, dt);
        c.ai.st = fw ? kt.sg * ms : -kt.sg * ms; c.ai.a = end ? (v < -0.3 ? 0.4 : 0) : fw ? 0.12 : -0.12; c.ai.b = end ? pedal : 0;
        return;
      }
    }
    // --- 속도 계획: 허용 속도 = min(제한, 곡선, 앞 구간 제한)에서 편안한 감속으로 거꾸로 계산
    let v0 = lim(e), turnA = A_MAX;
    const cap = (d, vc) => { v0 = min(v0, sqrt(vc * vc + 2 * B_COMF * max(0, d))); };
    if (abs(al) > 1.3 || far) v0 = min(v0, far ? 5 : 3);
    const H = min(150, max(45, spd * spd / (2 * B_COMF) + 30));
    // 골목으로 꺾어 들거나 골목에서 큰길로 나가는 곳은 15 km/h(좁은 입구, 보도 턱)
    { let d = rem; for (let i = AP.k + 1, ed = E(i); ed && d < H; ed = E(++i)) {
      // 간선이 꺾이는 각도로도 거른다(짧은 교차로 안 간선을 끼고 연달아 꺾는 곳은 기준 경로 곡률만으로 놓쳤다): 90도면 약 20 km/h
      const pe = E(i - 1), dot = pe.dx1 * ed.dx0 + pe.dz1 * ed.dz0, th = acos(max(-1, min(1, dot)));
      // 굽은 우회전은 꺾기 시작할 때까지 5 m/s로 줄일 감속을 구한다.
      if (spd > BEND_SPEED && bendingRight(i - 1, pe, ed, dot))
        turnA = min(turnA, max(-4.5, (BEND_SPEED * BEND_SPEED - spd * spd) / (2 * max(1, d - BEND_START))));
      cap(d, min(!ed.al !== !pe.al ? 4 : lim(ed), th > 0.5 ? max(4, sqrt(A_LAT * (8 + 10 * (1 - th / Math.PI)))) : 1e9)); d += ed.L - OFF(i); } }
    // 기준 경로 점(STEP 간격): 곡률과 앞차 찾기에 같이 쓴다.
    let ns = 0, endAt = Infinity;
    for (let k = 0; k <= H / STEP && k < 80; k++) {
      if (!ref(k * STEP)) break;
      rx[k] = o6[0]; rz[k] = o6[1]; rtx[k] = o6[2]; rtz[k] = o6[3]; ns = k + 1;
      if (W.end) { endAt = k * STEP; break; }
    }
    // 곡률은 점 위치의 방향 변화로 잰다(차로 중심이 옆으로 옮겨 가는 곳도 잡힌다).
    for (let k = 2; k < ns; k++) {
      const ax = rx[k - 1] - rx[k - 2], az = rz[k - 1] - rz[k - 2], bx = rx[k] - rx[k - 1], bz = rz[k] - rz[k - 1], la = hypot(ax, az) || 1, lb = hypot(bx, bz) || 1;
      const kap = acos(max(-1, min(1, (ax * bx + az * bz) / (la * lb)))) / ((la + lb) * 0.5);
      if (kap > 1e-3) cap((k - 1) * STEP - hl * 0.5, max(3.5, sqrt(A_LAT / kap)));
    }
    // 과속방지턱: 앞바퀴가 닿기 전에 줄이고 뒷바퀴가 넘을 때까지 그대로 간다
    if (X.scene) {
      const rows = humpsOf(X.scene).near(c.pos.x, c.pos.z), d = rows.length ? humpAhead(rows, rx, rz, ns, STEP, c.pos, len * .3) : null;
      if (d != null) {
        const vc = len > 6 ? HUMP_SPEED_BIG : HUMP_SPEED, need = (vc * vc - spd * spd) / (2 * max(1, d - 1));
        cap(d, vc);
        if (need < -1.5) turnA = min(turnA, max(-3.5, need)); // 희망 속도만 낮추면 늦게 따라와 35 km/h로 넘었다
      }
    }
    // --- 정지 대상(IDM 가상 앞차): [앞 범퍼에서 거리, 그 대상 속도, 최소 간격]
    const stops = [];
    if (AP.dest) { let d = -AP.s; for (let i = AP.k; i < AP.path.length - 1; i++) d += AP.path[i].L - (i > AP.k ? OFF(i) : 0); d += AP.goalS - (AP.path.length - 1 > AP.k ? OFF(AP.path.length - 1) : 0) - hl; stops.push([d, 0, 0.3]); AP.goalD = d; }
    else if (endAt < Infinity) stops.push([endAt - hl - 2, 0, 0.5]);
    // 꺾을 차로에 아직 못 들어갔으면(그 차로가 막혀) 모퉁이 5 m 앞에서 기다렸다가 틈이 나면 옮긴다: 안쪽 차로에서 바깥 차로를
    //   가로질러 꺾지 않음(도로교통법 25조, 우회전은 가장자리 차로에서). 서 있는 동안은 모퉁이 가까이서도 차로를 옮길 수 있다(아래 rem 조건)
    //   HOLD_MAX초 서 있어도 못 옮기면(옆 줄이 서로 비켜 주기를 기다리며 멈춘 경우) 예전처럼 그대로 꺾는다(추정)
    { const tk = turnAt(AP.k), wl = min(nL - 1, wantLane(AP.k)); const hold = tk && !AP.ov && rem - hl > 1 && (tk === 2 ? AP.lane < wl : AP.lane > wl); AP.hT = hold ? (AP.hT || 0) + (spd < 0.5 ? dt : 0) : 0; if (hold && AP.hT < HOLD_MAX) stops.push([max(0.3, rem - hl - 5), 0, 0.5]); }
    // 음주단속 검문(traffic-ext/roadworks.js z.chk): 경찰관 옆(CHK_ME 5 m 안)에 서서 감지기 검사가 끝날 때(zn.told)까지 기다린다
    // 나와야 할 차로(차도 밖, 버스전용)에서 옆 차로 차와 나란히 달려 틈이 없으면 그 차보다 조금 느리게 해 뒤로 빠진 다음 들어간다.
    // 같은 속도로 나란히 가면 영영 못 들어간다(종로3가 229에서 100 m 넘게 나란히 감).
    if (AP.mg && AP.s - AP.mg.s < 3 && AP.pn) stops.push([max(4, spd * 0.8), max(0, AP.mg.v - 2.5), 0.5]); else AP.mg = null;
    { const cz = chkStop(globalThis.__game?.traffic?.roadworks?.zones, rx, rz, ns, STEP); if (cz != null) stops.push([max(0, cz - hl), 0, 0.3]); }
    // 신호: 정지선(교차로 끝 노드에서 가장 넓은 팔 반폭 + 7 m 앞), 중간 횡단보도 신호
    let rr = -AP.s - hl, firstStop = Infinity;
    for (let i = AP.k, ed = E(i); ed && rr < 140; ed = E(++i)) {
      if (i > AP.k) rr -= OFF(i);
      const t = turnAt(i), chk = (Lt, ea, d) => {
        if (!Lt || d < -0.5) return;
        const s = X.sig(Lt, ea), arrow = X.arrow ? !!X.arrow(Lt, ea) : ((Lt[6] ?? 1) & 1) === 1;
        let go = s === 0 || s === 0.25;
        if (arrow && t === 1) go = s === 0.25 || s === 0.75;
        else if (s === 0.25 && throughClosing(X, Lt, ea, d, spd, AP.hold === Lt)) go = false;
        if (go) { if (AP.hold === Lt) AP.hold = null; if (AP.goL === Lt) AP.goL = null; return; }
        // 황색: 2.8 m/s²로 못 서면(딜레마 구간) 지나간다. 이미 서기로 했으면 끝까지 선다.
        const need = spd * spd / (2 * max(0.1, d));
        // 황색에 지나가기로 했으면(goL) 적색으로 바뀌어도 그대로 지나간다(딜레마 구간 통과, 실제 신호는 전적색 시간이 있다).
        if (AP.goL === Lt || s === 0.5 && AP.hold !== Lt && need > 2.8) { AP.goL = Lt; return; }
        if (AP.hold !== Lt && d < 1.5 && need > 7) return;
        // 적색 우회전은 2초 일시정지 뒤에도 교차 방향 차량과 횡단보도 신호가 끝날 때까지 기다린다.
        if (t === 2 && s === 1 && AP.rorL === Lt && AP.rorT > 2 && X.crossClear?.(Lt, ea)) { AP.rorK = i; return; }
        // 야간 적색 점멸(traffic-ext/regional.js flashLights): 정지선 앞에서 2초 일시정지한 뒤 진행
        const fl = s === 1 && X.flash?.(Lt);
        if (fl && AP.rorL === Lt && AP.rorT > 2) return;
        AP.hold = Lt; stops.push([d, 0, 0.6]); firstStop = min(firstStop, d);
        if ((t === 2 || fl) && d < 3 && spd < 0.3) { if (AP.rorL !== Lt) AP.rorT = 0; AP.rorL = Lt; AP.rorT += dt; }
      };
      if (ed.el >= 0 && !X.inBox(ed)) chk(X.lights[ed.el], ed.ea, rr + ed.L - X.stopRem(ed));
      if (ed.ms) for (const [s, lid, ea] of ed.ms) if (s > OFF(i)) chk(X.lights[lid], ea, rr + s - 6.2);
      rr += ed.L;
    }
    // --- 앞차,보행자: 기준 경로 띠(내 폭 + 상대 폭) 안, 지금 위치와 1,2초 뒤 예측 위치.
    // 교차로 안(정지선을 넘었거나 곡선 구간)에 들어섰으면 비우고 나가는 게 먼저라 예측 위치로는 서지 않는다(지금 띠 안의 차,사람에는 선다).
    const inJ = AP.k > 0 && AP.s < OFF(AP.k) + cornerR(AP.k - 1) + hl + 2 || (e.el >= 0 && !X.inBox(e) ? rem < X.stopRem(e) - hl : rem < cornerR(AP.k) + hl);
    // 차로가 하나 줄어드는 직선에서 옆 차가 먼저 같은 차로로 들어가면
    // 횡간격이 좁아지기 전부터 예측 제동으로 차간 거리를 만든다.
    const exit = AP.path[AP.k + 1];
    const outer = AP.lane === nL - 1;
    const merge = nL > 1 && (outer || AP.lane === nL - 2) && exit && rem < H && e.v >= 0 && e.v === exit.u &&
      !OFF(AP.k + 1) && e.dx1 * exit.dx0 + e.dz1 * exit.dz0 > .985 &&
      X.laneCount(exit) === nL - 1 && entryLane(AP.k + 1) === nL - 2;
    let lead = null;
    X.obs(c.pos.x, c.pos.z, ns * STEP + 10, o => {
      if (o.kind > 1) return;
      const car = o.kind === 0, om = car ? o.ref.motion : null, ov = car ? om[1] : 0, vx = car ? om[7] * ov : 0, vz = car ? om[8] * ov : 0;
      const ow = car ? o.ref.wid * 0.5 : o.r, olen = car ? o.ref.len * 0.5 : o.r;
      if (abs(o.y - c.pos.y) > 3.5) return;
      // 분기에서 앞차와 다른 길로 가는 자전거도 회전 중인 차의 앞 모서리에 닿을 수 있다.
      // 차간 시간 안에 따라잡으면 현재 조향으로 그릴 원호와 차체를 진행 방향의 법선에 투영한다.
      if (inJ && car && o.ref.kind === 'bicycle') {
        const dx = o.x - c.pos.x, dz = o.z - c.pos.z, along = dx * fx + dz * fz;
        const ahead = vx * fx + vz * fz, closing = v - ahead;
        if (ahead > 0 && along > hl + ow && along < T_GAP * closing) {
          const t = along / closing, angle = -steer * v * t / wb / (1 + v / 30);
          const side = (dz + vz * t) * fx - (dx + vx * t) * fz;
          const sweep = angle ? v * t * (1 - cos(angle)) / angle : 0;
          const half = abs(cos(angle)) * wid() * .5 + abs(sin(angle)) * hl;
          if (side * angle > 0 && abs(side - sweep) < half + ow + .25)
            stops.push([along - hl - olen, ahead, S0, o]);
        }
      }
      // 간선이 바뀌면 차로 변경 표시 없이도 새 중심으로 붙는다. 먼저 진입한 차의
      // 뒤 모서리가 옆에서 다가오는 동안은 범퍼가 나란해도 그 차에 양보한다.
      if (car && ov > 0 && o.ref.edge && o.ref.lv && om[0] < hl + olen) {
        const dx = o.x - c.pos.x, dz = o.z - c.pos.z, along = dx * fx + dz * fz, side = dz * fx - dx * fz;
        const dot = om[7] * fx + om[8] * fz, lateral = vz * fx - vx * fz + dot * o.ref.lv;
        if (dot > .97 && along > hl && side * o.ref.lv < 0 && side * lateral < 0) {
          const ahead = ov * dot + (om[7] * fz - om[8] * fx) * o.ref.lv;
          const gap = along - hl - olen, room = abs(side) - wid() * .5 - ow;
          if (gap >= 0 && o.ref.edge === exit) {
            // A vehicle just entering the next link may still be settling
            // into its lane. Allow for 45 cm of lateral clearance (estimate).
            // Brake gently if we are closing both gaps within one headway.
            const closing = spd - ahead;
            if (closing > .05 && gap < closing * T_GAP && room - .45 < abs(lateral) * T_GAP)
              stops.push([gap, ahead, S0, o, 1]);
          } else if (gap < 0) {
            const i = o.ref.edge === e ? AP.k : o.ref.edge === exit ? AP.k + 1 : -1;
            const t = max(0, room - .25) / abs(lateral);
            if (i >= 0 && t < T_GAP && along + (ahead - spd) * t < hl + olen && o.ref.lane === laneAt(i))
              stops.push([gap, ahead, S0, o]);
          }
        }
      }
      // 예외로 다른 진입로에서 같은 출구로 먼저 들어오는 빠른 차에는 양보한다.
      // 두 차의 상대속도로 최근접 시각을 구한다. 높이가 다른 교량은 위에서 제외했다.
      if (inJ && car && ov > spd + 3 && o.ref.edge !== e && o.ref.nx && o.ref.nx === AP.path[AP.k + 1]) {
        const dx = o.x - c.pos.x, dz = o.z - c.pos.z, ux = vx - fx * spd, uz = vz - fz * spd;
        const t = -(dx * ux + dz * uz) / (ux * ux + uz * uz);
        if (t > 0 && t < 1.2 && dx * fx + dz * fz > 0 && hypot(dx + ux * t, dz + uz * t) < hl + olen)
          stops.push([max(0, spd * t - hl), 0, S0, o, 1]);
      }
      for (let tau = 0; tau <= (car && ov > 1 && !inJ ? 2 : 0); tau++) {
        const qx = o.x + vx * tau, qz = o.z + vz * tau;
        let bk = -1, bd = Infinity;
        for (let k = 0; k < ns; k++) { const d = (rx[k] - qx) ** 2 + (rz[k] - qz) ** 2; if (d < bd) { bd = d; bk = k; } }
        if (bk < 0) continue;
        const ddx = qx - rx[bk], ddz = qz - rz[bk], along = bk * STEP + ddx * rtx[bk] + ddz * rtz[bk], lat = abs(ddx * -rtz[bk] + ddz * rtx[bk]);
        // 교차로에 비스듬히 서거나 서행하는 긴 차량의 앞뒤 끝이 내 차로를 가릴 수 있다.
        // 경로의 접선과 법선에 차체를 각각 투영해 멈출 거리와 점유 폭을 구한다.
        let radius = ow, reach = olen;
        if (car && ov < 1 && olen > 3 && !tau) {
          const cs = abs(om[7] * rtx[bk] + om[8] * rtz[bk]);
          if (cs < .8) {
            const sn = abs(om[7] * rtz[bk] - om[8] * rtx[bk]);
            radius = cs * ow + sn * olen;
            reach = cs * olen + sn * ow;
          }
        }
        // 차로를 바꾸며 멀어지는 경로는 그 차의 중심 옆에서는 비켜 있어도 내 앞머리가 그 차 뒤 끝에 닿는 순간에는 아직 덜 비켰을 수 있다
        // (신호 대기 줄 끝 차의 뒤 모서리를 스침): 선 차는 그 순간의 경로 자리에서도 옆 거리를 재어 가까운 쪽을 쓴다. 곧은 경로에서는 두 값이 같다.
        let latN = lat;
        if (car && !tau && ov < 1) {
          const at = (along - reach - hl) / STEP, kb = max(0, min(bk, Math.round(at)));
          if (kb < bk) {
            let side = (qz - rz[kb]) * rtx[kb] - (qx - rx[kb]) * rtz[kb];
            // 차로를 옮겨 평행한 정차 차량에서 멀어질 때, 범퍼가 닿을 자리를
            // 1.25 m 앞에서 현재 점으로 반올림하면 한 프레임 급제동할 수 있다.
            // 차체가 현재 진행 방향에서도 완전히 비었을 때만 첫 구간 안에서 보간한다.
            if (at > 0 && at < 1 && !ov && !inJ && o.ref.edge === e &&
                Number.isInteger(o.ref.lane) && o.ref.lane !== AP.lane &&
                !o.ref.shiftE && rtx[0] === rtx[1] && rtz[0] === rtz[1] &&
                om[7] * rtx[0] + om[8] * rtz[0] > 1 - 1e-6) {
              const lateral = (qz - c.pos.z) * fx - (qx - c.pos.x) * fz;
              const drift = om[7] * fz - om[8] * fx;
              if (lateral * drift < 0 && abs(lateral) > wid() * .5 + ow + olen * abs(drift) + .25) {
                const now = (qz - rz[0]) * rtx[0] - (qx - rx[0]) * rtz[0];
                const next = (qz - rz[1]) * rtx[1] - (qx - rx[1]) * rtz[1];
                if (lateral * now > 0 && lateral * (next - now) > 0) side = now + (next - now) * at;
              }
            }
            latN = min(lat, abs(side));
          }
        }
        // 차로를 옮기는 중인 차(shiftE: 차로 번호는 이미 새 차로, 차체는 아직 옛 차로)는 옮겨 갈 자리도 차지한 것으로 본다:
        // 깜빡이를 켜고 내 차로로 들어오려는 앞차 옆으로 나란히 올라가 옆구리를 받히던 것 (강남역 평일 신호 대기 줄).
        if (car && !tau && o.ref.shiftE && o.ref.shiftE === o.ref.edge && Number.isInteger(o.ref.lane) && o.ref.lane < X.laneCount(o.ref.edge)) {
          const sh = X.laneOff(o.ref.edge, o.ref.lane, o.ref.wid, om[0]) - o.ref.lo;
          if (abs(sh) > 1.2 && abs(sh) < 4.5) latN = min(latN, abs((qx - om[8] * sh - rx[bk]) * -rtz[bk] + (qz + om[7] * sh - rz[bk]) * rtx[bk]));
        }
        const vl = car ? vx * rtx[bk] + vz * rtz[bk] : 0;
        // A lane change can point the front corner at a bicycle even when
        // the planned path misses it. Project that corner across the lane
        // if the gap can close within one second at the current speeds.
        let halfWidth = wid() * .5;
        if (!tau && car && o.ref.kind === 'bicycle') {
          // A partial lane survey can move the planned centre sideways
          // before the car has moved. Keep following a parallel rider
          // while our actual front bumper still spans their path.
          const ux = om[7], uz = om[8], align = fx * ux + fz * uz;
          if (ov > 0 && align > .8) {
            const dx = qx - c.pos.x - fx * hl, dz = qz - c.pos.z - fz * hl;
            const gap = dx * ux + dz * uz - olen - abs(fz * ux - fx * uz) * halfWidth;
            if (gap >= -1 && gap < S0 + ov * T_GAP &&
                abs(dz * ux - dx * uz) <= align * halfWidth + ow + .25 &&
                (!lead || gap < lead[0])) lead = [gap, ov, S0, o, 0];
          }
          const lateral = ddz * rtx[bk] - ddx * rtz[bk];
          const turn = fz * rtx[bk] - fx * rtz[bk];
          const forward = fx * rtx[bk] + fz * rtz[bk];
          if (turn * lateral > 0 && along - hl - reach < spd * forward - vl) {
            halfWidth = max(halfWidth, abs(forward) * halfWidth + abs(turn) * hl);
          }
        }
        if (merge && !tau && car && ov > 1 && vl > .97 * ov && latN > halfWidth + radius + .25 &&
            along > hl + reach &&
            (o.ref.edge === exit && o.ref.lane === nL - 2 ||
             o.ref.edge === e && o.ref.nx === exit && o.ref.lane === (outer ? nL - 2 : nL - 1) &&
             X.pickLane?.(o.ref, exit, 1) === nL - 2))
          stops.push([along - hl - reach, vl, S0, o, 1]);
        // 옆길에서 머리를 내밀며 천천히 들어오는 차(교차로 옆길, 골목 입구: 다른 간선에서 내 경로를 가로지르는 방향)는 경로 띠에 닿기 전에 미리 본다.
        // 띠에 닿을 때까지의 시간이 내가 그 자리에 닿는 시간과 비슷하면 예측 대상(3.5 m/s² 안에서 감속)으로 둔다.
        // 전에는 띠에 들어온 뒤에야 7 m 앞에서 보고 10 m/s에서 급정거했다(신촌 골목 출발, 2 s).
        if (car && !tau && ov > .3 && ov < 4 && along > hl * .3 && o.ref.edge !== e && abs(om[7] * rtx[bk] + om[8] * rtz[bk]) < .7) {
          const side = ddz * rtx[bk] - ddx * rtz[bk], toward = -Math.sign(side) * (vz * rtx[bk] - vx * rtz[bk]), g0 = along - hl - reach;
          const free = latN - halfWidth - radius - .25;
          if (free > 0 && toward > .2 && g0 > 0 && g0 < 45 && free / toward < g0 / max(spd, 2.5) + 1.5) stops.push([g0, max(0, vl), S0, o, 1]);
        }
        // A car standing across our nose, where the planned path already bends away from it: the bumper would press against it
        // until it breaks down (Gwanghwamun, a taxi that waited for us). Stop, then back off as for any car that waits for us.
        // One that only touches our side is left behind by driving on. Waiting for it kept both cars there for good (Gwanghwamun).
        if (car && !tau && ov < .3 && spd < 1.5) {
          const across = abs(om[7] * fx + om[8] * fz);
          if (across < .7 &&
              (qx - c.pos.x) * fx + (qz - c.pos.z) * fz + olen * across + ow * sqrt(1 - across * across) > hl &&
              bodiesTouch(qx - c.pos.x - fx * NOSE, qz - c.pos.z - fz * NOSE, fx, fz, hl, wid() * .5, om[7], om[8], olen, ow)) {
            if (!lead || lead[0] > 0) lead = [0, 0, S0, o, 0];
            break;
          }
        }
        if (latN > halfWidth + radius + (car ? .25 : .6) || along < hl * .3) continue;
        // 예측: 그 시각에 내가 그 지점 근처(1초 안)에 있을 때만. 같은 방향으로 띠 안에 있는 차는 tau 0이 본다.
        if (tau && (abs(along / max(spd, 2.5) - tau) > 1.1 || vl > ov * 0.8)) continue;
        let gap = along - hl - reach;
        // 긴 차량이 교차로를 비스듬히 가로막으면 접선이 비슷해도 투영 간격이 작아진다.
        // 회전 중에는 두 차체의 외접원 사이가 빈 만큼만 서행을 허용한다.
        if (car && !tau && spd < 2 && ov < .3 && gap < S0 + .5 &&
            (fx * rtx[bk] + fz * rtz[bk] < .7 || inJ && olen > 3)) {
          gap = turnClearance(gap, S0, qx - c.pos.x, qz - c.pos.z, hl, wid() * .5, olen, ow);
        }
        // 옆이나 뒤에 붙은 것(차체가 이미 나란히 겹침)은 서도 소용없다: 앞에 있는 것만 본다.
        if (gap < -1) continue;
        if (!lead || gap < lead[0]) lead = [gap, max(-3, vl), S0, o.pk ? { ...o } : o, tau];
        break;
      }
    });
    let passA = A_MAX;
    if (lead) {
      stops.push(lead);
      // 꼬리 물기 금지: 정지선 너머에 거의 선 차가 있으면 초록이어도 정지선에서 기다린다.
      let sl = Infinity, r2 = -AP.s - hl;
      for (let i = AP.k, ed = E(i); ed && r2 < lead[0] + 5; ed = E(++i)) { if (i > AP.k) r2 -= OFF(i); if (ed.el >= 0 && !X.inBox(ed)) { const d = r2 + ed.L - X.stopRem(ed); if (d > 1) { sl = d; break; } } r2 += ed.L; }
      if (sl < lead[0] && lead[1] < 1.5 && lead[0] - sl < len + 6) stops.push([sl, 0, 0.6]);
      // 비켜 가기: 앞에서 멈춘 차(비상등 정차, 고장)가 5초 넘게 서 있고 신호 대기 줄이 아니면 옆 차로로
      const o = lead[3];
      const om = o.kind === 0 ? o.ref.motion : null, onc = om && om[7] * fx + om[8] * fz < -0.3;
      // 까닭 없이(신호,앞차 없이) 15초 넘게 서 있는 차(손님 기다리는 택시, 막다른 끝에서 멈춘 차)도 비켜 간다.
      if (om && om[1] < 0.3 && o.ref === AP.lsR) AP.lsT += dt; else { AP.lsR = om && om[1] < 0.3 ? o.ref : null; AP.lsT = 0; }
      // 녹색으로 바뀌는 순간에는 firstStop이 이미 다음 신호를 가리킨다.
      // 정지선에 서 있는 앞차가 출발할 때까지 한 주기는 기다린다.
      const atLine = om && !onc && o.ref.edge === e && !o.pk && o.ref.sig !== 3 &&
        e.el >= 0 && !X.inBox(e) && abs(e.L - om[0] - o.ref.len * .5 - X.stopRem(e)) <= 1.6;
      const queue = atLine || firstStop < lead[0] + 40;
      // 앞차도 다른 차나 신호를 기다리는 줄이면 우회하지 않는다.
      AP.lsPass = !queue && !inJ && !onc && !!AP.lsR && o.ref._who < 0;
      // 옆 차로가 빌 때까지 저속 조향 거리를 남긴다. 여유 확보만으로 급제동하지 않고
      // 실제 앞차에 대한 제동은 그대로 적용한다.
      if (AP.lsPass && AP.pn && !AP.pn.d && o.ref.edge === e && o.ref.lane === AP.lane)
        passA = max(-4.5, idm(spd, 0, lead[0] - LANE_CHANGE_M, lim(e)));
      if (om && om[1] < .3 && lead[0] < 25 && (AP.lsT > 150 ||
          !queue && (onc || o.pk || o.ref.sig === 3 || om[2] > 0 || o.ref.blockT > 5 || AP.lsT > 15 && o.ref._who < 0))) AP.lvT += dt;
      else AP.lvT = 0;
      // 신호 대기와 무관하게 40초, 정지선에서는 180초를 넘기면 우회한다.
      if ((AP.lsT > 40 && o.ref._who < 0 && !queue || AP.lsT > 180) && spd < .3 && AP.dest && !AP.rv && !AP.kt) {
        AP.lsT = 0; AP.lsR = null; reroute(e); return;
      }
      // 마주 선 차(중앙선 넘어 비켜 오다 멈춘 차)나 한 차로 길의 정차 차: 내 차로 안에서 오른쪽으로 붙어 지나갈 틈이 있으면 비켜 간다.
      if (AP.lvT > 3 && !AP.nud && (onc || nL < 2)) {
        const dx = o.x - c.pos.x, dz = o.z - c.pos.z, lo = dx * -fz + dz * fx, need = lo + wid() * 0.5 + o.ref.wid * 0.5 + 0.35;
        const room = LO(e, nL - 1, wid(), AP.s) - LO(e, AP.lane, wid(), AP.s) + 0.8;
        if (lo < 0 && need > 0 && need <= room) AP.nud = [need, AP.s + lead[0] + len + 12];
      }
      if (AP.lvT > 4 && !AP.ov && nL > 1) {
        const next = E(AP.k + 1);
        const turn = turnAt(AP.k) || (next && next.L - OFF(AP.k + 1) < 70 && turnAt(AP.k + 1));
        for (const l of [AP.lane - 1, AP.lane + 1]) {
          if (l < 0 || l >= nL || !passBeforeTurn(turn, l - AP.lane, rem, spd) || !canPass(e, l)) continue;
          if (mobil(LO(e, l, wid(), AP.s) - AP.lat, c.pos.x, c.pos.z, fx, fz, spd, sp, lim(e), true)) {
            AP.ov = { l, s: AP.s }; AP.lane = l; break;
          }
        }
      }
      // 서로 기다림: 앞차가 나 때문에(내 차를 보고) 서 있고 나도 그 차 때문에 4초 넘게 서 있으면 내가 뒤로 조금 물러나 길을 내준다.
      if (o.kind === 0 && o.ref._who === 3 && om[1] < 0.3 && spd < 0.3 && !AP.rv) { if ((AP.mwT = (AP.mwT || 0) + dt) > 4) { AP.mwT = 0; AP.rv = { x: c.pos.x, z: c.pos.z, t: 0 }; } } else AP.mwT = 0;
    } else { AP.lvT = AP.lsT = 0; AP.lsR = null; }
    // --- 고정 장애물(고가 기둥, 길 위 구조물, 방호벽): 게임 충돌 원(차 폭 x 0.88)으로 기준 경로를 0.2초마다 훑는다.
    // 막혔으면 1) 그 자리가 비는 옆 차로로(MOBIL 필수 변경, 뒤차 안전 확인) 2) 차도 위에서 비켜 지날 횡 오프셋 3) 그래도 없으면 앞에 선다.
    const cr = max(1.1, min(2.6, (sp.width || 1.85) * 0.88)) + 0.15, cy = c.pos.y + 0.6;
    if ((AP.sT = (AP.sT || 0) + dt) > 0.2) {
      // 여유 0.15 m로 닿으면(sw) 비켜 갈 길을 찾고 천천히, 실제 충돌 원에 닿으면(sb) 그 앞에 선다.
      AP.sT = 0; AP.waitLanes = 0; AP.sb = AP.sw = Infinity;
      if (AP.dest && !AP.kt) for (let i = AP.k + 1, d = rem, ed = E(i); ed && d < 60; d += ed.L - OFF(i), ed = E(++i))
        if (tooNarrow(ed, OFF(i), cy, cr + FIT_ROOM)) { reroute(ed); return; }
      const kn = min(ns - 1, ceil((spd * spd / (2 * B_COMF) + 45) / STEP));
      for (let k = 1; k <= kn; k++) if (X.hit(rx[k], rz[k], cy, cr)) { if (AP.sw === Infinity) AP.sw = k * STEP; if (X.hit(rx[k], rz[k], cy, cr - 0.12)) { AP.sb = k * STEP; break; } }
      if (AP.sw < Infinity && (!AP.ov || !AP.ov.st || AP.ov.l === AP.lane) && !AP.nud && AP.s + AP.sw < e.L - 2) {
        const sb = AP.s + AP.sw, clear = (lo, hw = wid() * 0.5 - 0.15, end = sb + 12) => {
          for (let s = max(AP.s + 3, sb - 9); s <= min(e.L, end); s += 2) { pt(e, s, lo); const x = o6[0], z = o6[1], nx = -o6[3], nz = o6[2]; if (X.hit(x, z, cy, cr) || !X.road(x + nx * hw, z + nz * hw) || !X.road(x - nx * hw, z - nz * hw)) return false; }
          return true;
        };
        let done = false; AP.sp = 0;
        for (let dl = 1; dl < nL && !done; dl++) for (const l of [AP.lane + dl, AP.lane - dl]) {
          // a lane clamped onto the same centre as ours (narrowing road) is no way round (종로 229: drove into the pier, pushed onto the median)
          if (l < 0 || l >= nL || abs(LO(e, l, wid(), sb) - LO(e, AP.lane, wid(), sb)) < wid() * 0.5 || !clear(LO(e, l, wid(), sb))) continue;
          const l1 = AP.lane + sign(l - AP.lane); AP.sp = 1;
          if (mobil(LO(e, l1, wid(), AP.s) - AP.lat, c.pos.x, c.pos.z, fx, fz, spd, sp, lim(e), true)) { AP.ov = { l, s: sb, st: 1 }; AP.lane = l1; }
          else AP.waitLanes = dl;
          done = true; break;
        }
        if (!done) {
          const base = LO(e, AP.lane, wid(), sb);
          // 긴 벽 옆에서는 내 차로가 다시 빌 때까지 비켜 간다. 12 m만 비키면 경로가 벽 속으로 돌아가 그 앞에서 앞뒤로만 움직였다(대전 24 m 건물).
          let end = sb + 12;
          for (let s = sb; s <= min(e.L, end); s += 2) { pt(e, s, LO(e, AP.lane, wid(), s)); if (X.hit(o6[0], o6[1], cy, cr)) end = s + 12; }
          // 차체가 다 차도에 드는 곳 먼저, 없으면 바퀴 한쪽이 길 가장자리에 걸치는 정도까지
          out: for (const hw of [wid() * 0.5 - 0.15, 0]) for (const o of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4]) if (clear(base + o, hw, end)) { AP.nud = [o, end]; AP.sp = 1; break out; }
        }
      }
    }
    // 앞길이 막혔으면 비켜 갈 핸들 여유(6 m)를 두고 선다. 비켜 갈 길이 없이 6초 서 있으면 그 간선을 빼고 경로를 다시 짠다.
    if (AP.sb < Infinity) {
      // MOBIL이 첫 변경을 보류했거나 다음 차로를 기다리는 동안에는
      // 1 m 간격으로 계속 전진하지 않고 변경 한 번마다 planLat의 최소 거리 6 m를 남긴다.
      const wait = AP.waitLanes || (AP.ov?.st ? abs(AP.ov.l - AP.lane) : 0), gap = AP.sb - STEP - hl;
      stops.push([wait ? gap - MIN_LANE_CHANGE_M * wait : max(min(gap, 1), gap - MIN_LANE_CHANGE_M), 0, FIXED_GAP]);
      if (spd < 0.3 && !AP.sp && !AP.nud && !(AP.ov && AP.ov.st) && AP.dest) {
        if ((AP.bT = (AP.bT || 0) + dt) > 6) { AP.bT = 0; reroute(ref(AP.sb) && E(W.i) || e); return; } // 막은 것이 다음 간선에 있으면 그 간선을 뺀다. 지금 간선을 빼면 돌아갈 길이 없어 늘 되돌려졌다(서면)
      } else AP.bT = 0;
    }
    else if (AP.sw < Infinity) cap(AP.sw - hl, 4);
    // 재량 차로 변경(MOBIL): 꼭 가야 할 차로가 없고(직진 구간, 다음 회전까지 150 m 넘게), 교차로 밖이며 0.5초마다. 오른쪽 차로에 약간 더 점수(우측 통행).
    // 이득이 보이면 먼저 방향지시등을 켜고(pn.d), lead초 뒤 다시 따져 그래도 이득이고 안전할 때 옮긴다. 아니면 등을 끈다.
    AP.lcT = AP.lcE === e && AP.lcl !== AP.lane ? 0 : (AP.lcT || 0) + dt; AP.lcE = e; AP.lcl = AP.lane;
    const mOk = !AP.ov && !inJ && nL > 1 && want === AP.lane && rem > 60 && spd > 4 && AP.lcT > 8; // 재량 변경은 마지막 차로 변경 8초 뒤부터
    if (AP.pn?.d && (!mOk || AP.pn.t > sLead + 2)) AP.pn = null;
    if ((AP.mT = (AP.mT || 0) + dt) > 0.5 && mOk) {
      AP.mT = 0;
      const cur = lead && lead[3].kind === 0 && !lead[4] ? [lead[0], lead[1]] : null;
      for (const l of AP.pn?.d ? [AP.pn.l] : [AP.lane + 1, AP.lane - 1]) {
        if (l < 0 || l >= nL || !canPass(e, l)) continue;
        if (mobil(LO(e, l, wid(), AP.s) - AP.lat, c.pos.x, c.pos.z, fx, fz, spd, sp, v0, false, cur)) {
          if (!AP.pn) { AP.pn = { l, t: 0, d: 1 }; break; }
          if (AP.pn.t >= sLead) { AP.ov = { l, s: AP.s - 1e9, s0: AP.s }; AP.lane = l; AP.mobN = (AP.mobN || 0) + 1; AP.pn = null; }
          break;
        } else if (AP.pn?.d) AP.pn = null;
      }
    }
    // 재량으로 옮긴 차로는 다음 간선이나 꼭 가야 할 차로가 생기면 풀린다.
    // 평소 차로(직진 구간 기본값)와 다를 뿐이면 앞지른 뒤 200 m 또는 간선 끝까지 그 차로를 지킨다. 예전에는 옮기자마자 평소 차로로
    // 되돌아가 한 간선에서 차로를 7번 오갔다(광화문 세종대로, 5회/km).
    if (AP.ov && AP.ov.s < -1e8) { const w = wantLane(AP.k); if (w !== AP.ov.l && (AP.wm || AP.s > AP.ov.s0 + 200)) AP.ov = null; }
    // 비켜 간 차로가 그려진 차도 밖(laneRange 밖)이면 장애물을 지나자마자(차 길이와 여유 15 m) 놓고 바로 돌아간다.
    // 예전에는 45 m를 그 차로로 달린 뒤에도 옆 차로 틈을 기다리며 중앙 쪽 차도 밖에 100 m 넘게 머물렀다(종로3가 229).
    if (AP.ov && AP.ov.s > -1e8 && AP.s > AP.ov.s + (AP.ov.st && fitLane(e, AP.ov.l) !== AP.ov.l ? 15 : PASS_HOLD)) AP.ov = null;
    if (AP.nud && AP.s > AP.nud[1]) AP.nud = null;
    // 비켜 가려다 벽과 뒤차 사이에 낀 차는 앞뒤로 몇십 cm씩만 움직여 위의 6초 재기가 돌지 않는다(대전, 서면에서 몇 분).
    // A red light far down the road (AP.hold) does not excuse standing at a wall: only one within 25 m does (Daejeon, a truck at a narrow corner).
    // 고정 장애물 앞이나 차도 밖에서 20초 동안 8 m를 못 나가면 그 간선을 빼고 다시 짜고, 또 20초면 운전을 돌려준다.
    if (!AP.pg || hypot(c.pos.x - AP.pg.x, c.pos.z - AP.pg.z) > 8) AP.pg = { x: c.pos.x, z: c.pos.z, t: 0, n: 0 };
    else if ((AP.sb < 10 || !e.al && !X.road(c.pos.x, c.pos.z)) && !AP.waitLanes && (!AP.hold || firstStop > 25 && AP.why?.[2] === FIXED_GAP) && (AP.pg.t += dt) > 20) {
      AP.pg.t = 0;
      if (AP.pg.n++ || !AP.dest) { set(false); return; }
      const be = AP.sb < Infinity && ref(AP.sb) && E(W.i) || e; AP.nud = AP.ov = AP.rv = null; reroute(be); return;
    }
    // --- IDM: 자유 주행 항 + 앞 대상마다 간격 항, 가장 작은 가속도
    // 희망 속도보다 빠르면 IIDM(Treiber, Kesting 2013)처럼 편안한 감속 B_COMF 안에서 줄인다(원래 IDM의 (v/v0)^4는 급제동이 된다).
    const vv = max(0, v), ab2 = 2 * sqrt(A_MAX * B_COMF), fr = vv > v0 ? 1 + B_COMF / A_MAX * (1 - (max(0.1, v0) / vv) ** (A_MAX * 4 / B_COMF)) : (vv / max(0.1, v0)) ** 4;
    let a = min(turnA, A_MAX * (1 - fr));
    AP.why = v0 < 1 ? 'v0' : '';
    for (const q of stops) {
      // 예측 위치(1,2초 뒤)로 잡은 대상은 불확실하므로 3.5 m/s² 넘게 세우지 않는다(그 사이 지금 위치로 다시 잡히면 그때 제대로 선다).
      const g = max(0.05, q[0]), ss = q[2] + max(0, vv * (q[2] === S0 ? T_GAP : 0.2) + vv * (vv - q[1]) / ab2), aq = max(q[4] ? -3.5 : -1e9, A_MAX * (1 - fr - (ss / g) ** 2));
      const accel = q[3]?.kind === 0 && !q[4] ? followingBrake(aq, vv, q[1], g) : aq;
      if (accel < a) { a = accel; AP.why = q; }
    }
    a = max(-8, min(passA, a));
    // 저크 제한(편안함): 가속은 초당 2.5, 감속은 4 m/s³까지. 급한 상황(요구 감속 3.5 넘음)은 바로, 세게 밟은 브레이크는 빨리(12 m/s³) 뗀다.
    AP.aD = a < -3.5 && a < AP.aD ? a : AP.aD + max(-4 * dt, min((AP.aD < -1.5 ? 12 : 2.5) * dt, a - AP.aD));
    const aD = AP.aD;
    // --- 페달: 이 게임 차량 모델(가속 accel x (1 - .55 (v/vmax)²), 발 떼면 v x 0.25 + 0.35 감속, 제동 brake x 1.4)에 맞춰 바꾼다.
    const drag = vv > 0.3 ? 0.248 * vv + 0.35 : 0, f = (sp.accel || 10) * (1 - 0.55 * min(1, vv / (sp.maxSpeed || 34)) ** 2);
    let acc = 0, brk = 0;
    if (aD >= 0) acc = max(1e-3, aD / f);
    else if (aD > -drag) { AP.pw += -aD / drag; if (AP.pw >= 1) AP.pw -= 1; else acc = 1e-3; }
    else brk = min(1, (-aD - drag) / ((sp.brake || 16) * 1.4));
    if (vv < 0.3 && aD < 0) { acc = 0; brk = 1; }
    // 뒤로 밀리는 중(후진을 끝낸 뒤 등)이면 이 차 모델은 브레이크로 안 서므로 앞으로 살짝 밟아 세운다.
    if (v < -0.3) { acc = 0.4; brk = 0; }
    // 지역 도로망은 차 둘레만 실려 있어 먼 목적지까지의 경로가 중간에서 끝난다. 새 도로망이 실리면 이어 가고, 10초 안에 없으면 도착이라 하지 않고 해제한다.
    if (AP.goalD > 1.5) AP.eT = 0;
    else if (AP.dest && !AP.reach && vv < 0.3) {
      const l = AP.path.at(-1), D = AP.dest;
      if (hypot(l.pts.at(-2) - D[0], l.pts.at(-1) - D[1]) > 300) {
        if (X.edges[l.id] !== l) set(true, ...D); else if ((AP.eT = (AP.eT || 0) + dt) > 10) set(false);
        return;
      }
    }
    if (AP.dest && AP.goalD < 1.5 && vv < 0.3) { c.ai = null; AP.on = false; AP.done = 1; X.toast('apArr'); return; }
    // 고정 장애물 바로 앞에 서서 비켜 갈 길(옆 차로, 횡 오프셋)은 있는데 앞으로는 못 빠져나가면(차로를 바꾸다 기둥에 걸림)
    // 1.5초 뒤 뒤쪽이 비었는지 보고 최대 4 m 천천히 후진한다. 핸들은 반대로 꺾어 앞이 비켜 갈 쪽을 보게 한다.
    if (AP.rv) {
      AP.rv.t += dt;
      const bx = c.pos.x - fx * (hl + 2.5), bz = c.pos.z - fz * (hl + 2.5);
      const room = .15 + v * v / 8; // m left behind when standing cars are close
      let clr = true; X.obs(bx, bz, 30, o => { if (o.kind > 1) return; const m = o.kind === 0 && o.ref.motion;
        if (m && m[1] < .1 && m[7] * fx + m[8] * fz > .7) { // 뒤에 줄지어 선 차: 범퍼 사이 0.8 m까지는 물러난다. 예전에는 3.5 m 안에 있기만 하면 못 물러나 서로 기다리던 차와 20분을 마주 섰다(광화문)
          // A stopped car ahead cannot also be the queue behind us.
          const dx = o.x - c.pos.x, dz = o.z - c.pos.z, behind = -dx * fx - dz * fz;
          if (behind >= 0 && abs(dx * fz - dz * fx) < (wid() + o.ref.wid) / 2 + .2 && behind - hl - o.ref.len / 2 < .8) clr = false;
          return;
        }
        // 교차로 안에서 옆으로 선 차: 조금(멈출 거리와 15 cm) 더 물러난 자리에서 차체가 닿을 때만 막힌 것으로 본다. 중심 사이 4.5 m로 재면 비스듬히 선 차 옆에서 끝내 못 물러났다(광화문)
        if (m && m[1] < .1) { const dx = o.x - c.pos.x, dz = o.z - c.pos.z; if (dx * fx + dz * fz < 0 && bodiesTouch(dx + fx * room, dz + fz * room, -fx, -fz, hl, wid() * .5, m[7], m[8], o.ref.len * .5, o.ref.wid * .5)) clr = false; return; }
        const px = m ? o.x + m[7] * m[1] * 1.5 : o.x, pz = m ? o.z + m[8] * m[1] * 1.5 : o.z; if (hypot(o.x - bx, o.z - bz) < 3.5 || hypot(px - bx, pz - bz) < 4.5) clr = false; }); // 뒤쪽으로 1.5초 안에 들어올 차도 본다(교차로로 물러나다 달려오는 차에 받혔다)
      // 골목 간선(e.al)은 차도 판정(X.road)에 없다. 골목에서는 지나온 길이 남은 만큼 물러난다(골목 입구에서 나를 기다리는 차와 서로 기다리던 것).
      if (hypot(c.pos.x - AP.rv.x, c.pos.z - AP.rv.z) > 4 || AP.rv.t > 6 || !clr || X.hit(bx, bz, cy, 1.2) || X.road(c.pos.x, c.pos.z) && !(X.road(c.pos.x - fx * (hl + 0.5), c.pos.z - fz * (hl + 0.5)) || e.al && AP.s > hl + 1)) AP.rv = null; // 뒤 범퍼 가운데가 차도를 벗어나기 전에 멈춘다(모서리까지 보면 교차로 안에서 물러날 수 없어 서로 기다림이 안 풀렸다)
      else {
        signal(e, rem, spd, dt);
        c.ai.st = v < 0 ? steer : -steer;
        // When backing down an alley to give way, follow the bend behind
        // us. Steering from the forward tangent drifts farther off the road
        // on every repeated reverse manoeuvre.
        if (e.al && AP.s - OFF(AP.k) >= Ld) {
          pt(e, AP.s - Ld, 0);
          const dx = o6[0] - c.pos.x, dz = o6[1] - c.pos.z;
          if (dx * fx + dz * fz < 0) {
            const curvature = 2 * (dx * fz - dz * fx) / max(1, dx * dx + dz * dz);
            c.ai.st = max(-ms, min(ms, wb * curvature));
          }
        }
        c.ai.a = v < -1.5 ? 0 : -0.2; c.ai.b = 0; return;
      }
    }
    // 몸으로 막힘: 가속을 내는데 2초 넘게 못 나가면(옆에 선 차 범퍼나 기둥 모서리에 걸림) 걸린 차 반대쪽으로 비켜 가고, 그래도 안 되면 조금 후진한다.
    if (acc > 0.03 && vv < 0.3 && !AP.rv) AP.jT = (AP.jT || 0) + dt; else AP.jT = 0;
    if (AP.jT > 2) {
      AP.jT = 0;
      let bo = null, bd = 64;
      X.obs(c.pos.x, c.pos.z, 8, o => { if (o.kind !== 0) return; const d = (o.x - c.pos.x) ** 2 + (o.z - c.pos.z) ** 2; if (d < bd) { bd = d; bo = o; } });
      // only toward a side where the body stays on the drawn road (종로 229: nudged 1.2 m at a time onto the median, 3.9 m off lane 0)
      const nd = bo && !AP.nud ? (proj(e, bo.x, bo.z)[1] > AP.lat ? -1 : 1) * 1.2 : 0, hw = wid() * 0.5;
      const onRoad = nd && [0, 4, 8].every(d => { pt(e, min(e.L, AP.s + d), LO(e, AP.lane, wid(), AP.s) + nd); const x = o6[0], z = o6[1], nx = -o6[3], nz = o6[2]; return X.road(x + nx * hw, z + nz * hw) && X.road(x - nx * hw, z - nz * hw); });
      if (onRoad) AP.nud = [nd, AP.s + 15];
      else AP.rv = { x: c.pos.x, z: c.pos.z, t: 0 };
    }
    if (AP.sb < 7.5 && vv < 0.3 && (AP.nud || AP.ov?.st)) { if ((AP.sbT = (AP.sbT || 0) + dt) > 1.5) { AP.sbT = 0; AP.rv = { x: c.pos.x, z: c.pos.z, t: 0 }; } } else AP.sbT = 0;
    signal(e, rem, spd, dt);
    c.ai.st = steer; c.ai.a = min(1, acc); c.ai.b = brk;
  }
  return { set, update, nbrs, X, laneRange, busOf, idle() { if (X.fleetTurn) X.fleetTurn.value = 0; if (LB?.g.visible) LB.g.visible = false; AP.sig = 0; }, get on() { return AP.on; }, status: () => CLOSURES.status(closureNow()), snapshot: () => CLOSURES.snapshot(), restore: state => CLOSURES.restore(state), AP };
}
