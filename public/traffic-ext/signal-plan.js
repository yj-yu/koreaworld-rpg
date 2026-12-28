// 신호 계획: 실제 신호 위치 자료(서울)에도, 자리까지 추정인 서울 밖 신호에도 주기, 현시, 연동 값이 없어 길 모양에서 추정한다(estimate).
//  1) 배분: 네 방향 모두 큰길이면 반반. 삼거리의 갈라져 나온 길과, 큰길이 골목이나 횡단보도만 만나는 곳은 건너는 데 필요한 시간만 쓰고
//     나머지는 큰길 직진에 준다. 삼거리의 갈라져 나온 길은 마주 오는 차가 없어 직진과 좌회전을 나누지 않는다.
//     왼쪽으로 나갈 길이 없는 축은 좌회전 화살표 없이 직진 녹색이 그만큼 길다.
//  2) 연동: 앞 신호를 녹색에 떠난 차가 다음 신호도 녹색에 지나도록 시작 시각(L[4])을 큰길을 따라 맞춘다.
//  3) 서울 밖은 플레이어가 움직이면 길 그래프를 다시 만든다. 한 번 정한 신호는 자리로 기억해 그대로 두고 새로 생긴 신호만 거기에 맞춘다(createRegionPlan).
//  4) 서울 밖 실측 신호(signal-survey)는 자리와 좌회전 화살표 유무만 측량값이고 주기, 배분, 연동은 똑같이 추정이다.
// 쓰는 곳: src/traffic/index.js(fuseSignals 다음과 refreshRegional), 값을 읽는 곳: src/traffic/signals.js. 시험: tests/signal-plan.mjs, tests/signal-plan-regional.mjs
const CYCLE = 42, HALF = CYCLE / 2;
// 건너는 쪽의 몫(s): 보행 녹색 10.5초 + 황색과 전적색 4초. 삼거리의 갈라져 나온 길은 차도 빠져야 해서 조금 더 준다.
export const CROSS_S = 14.5, STEM_S = 16;
// 연동 속도(m/s): 도심 제한속도 50 km/h에서 가감속을 뺀 값. 이보다 먼 신호끼리는 차 무리가 흩어져 맞추지 않는다.
export const WAVE_V = 12, WAVE_MAX = 900;
// 서울 밖(m, 추정): NARROW보다 좁으면 한 방향 한 차로. PERMISSIVE보다 좁으면(한 방향 두 차로까지) 따로 둔 좌회전 신호 없이 직진 녹색에 맞은편을 보고 돈다(비보호)
const PERMISSIVE = 16, NARROW = 12;
const BOX_LINK = 45; // 교차로 안 연결로로 볼 길이(m, 추정)
const STEP = 1.5, SWEEPS = 2; // 두 바퀴면 더 나아지지 않는다
const mod = (a, n) => ((a % n) + n) % n;

// 한 축의 직진 녹색: [시작, 길이] (주기 안의 초)
export function throughGreen(L, ax) {
  const s = L.s1 || HALF, arrow = (L[6] & 1) && !((L.na || 0) >> ax & 1);
  return [ax ? s : 0, (ax ? CYCLE - s : s) - (arrow ? 10.5 : 4)];
}
// 길이 a와 b인 두 구간이 원(주기) 위에서 겹치는 초. d: a의 시작에서 b의 시작까지
function overlap(a, b, d) {
  // Preserve rounding at tied offsets. Replacing the double remainder
  // by a floor subtraction can pick a different phase for an entire road.
  d = mod(d, CYCLE);
  return Math.max(0, Math.min(a, d + b) - d) + Math.max(0, Math.min(a, d - CYCLE + b));
}

// first: 이 번호부터의 간선만 본다. kept(L): 이미 정해 둔 신호면 그 값을 L에 넣고 true
export function* planSignals({ edges, nodes, lights }, inBox, first = 0, kept = null) {
  const ours = L => L.real || L.est;
  // 신호마다 들어오는 길을 축별로 모은다: through 곧게 나갈 길이 있음, stem 막다른 쪽(삼거리에서 갈라져 나온 길)
  const arms = new Map(), at = lid => { let a = arms.get(lid); if (!a) arms.set(lid, a = [0, 0, 0, 0, 0, 0, 0, 0]); return a; };
  const straight = e => {
    let best = null, bd = .7;
    for (const id of nodes[e.v]?.[3] || []) { const c = edges[id], d = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (!c.dead && c.v !== e.u && d > bd) { bd = d; best = c; } }
    return best;
  };
  const exits = e => {
    // 큰 교차로는 안쪽에 짧은 간선이 있어 몇 걸음 더 나가 본다
    let q = [e];
    for (let k = 0; k < 3; k++) {
      let next;
      for (const f of q) for (const id of nodes[f.v]?.[3] || []) {
        const c = edges[id];
        if (c.dead || c.v === f.u) continue;
        if (c.el === e.el && inBox(c)) (next ||= []).push(c); else if (e.dx1 * c.dx0 + e.dz1 * c.dz0 > .6) return true;
      }
      if (!next) return false;
      q = next;
    }
    return false;
  };
  // 왼쪽으로 나갈 길이 있나. 넓은 교차로는 안쪽의 짧은 연결로를 몇 개 지나서 돈다
  const left = (e, c) => e.dx1 * c.dz0 - e.dz1 * c.dx0 < -.5 || e.dx1 * c.dz1 - e.dz1 * c.dx1 < -.5;
  const lefts = e => {
    let q = [e];
    for (let k = 0; k < 4 && q.length; k++) {
      const next = [];
      for (const f of q) for (const id of nodes[f.v]?.[3] || []) {
        const c = edges[id];
        if (c.dead || c.v === f.u) continue;
        if (left(e, c)) return true;
        if (c.L < BOX_LINK) next.push(c);
      }
      q = next;
    }
    return false;
  };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = first; i < edges.length; i++) {
    if (!(i & 2047)) yield;
    const e = edges[i];
    if (!e || e.dead) continue;
    if (e.el >= 0 && ours(lights[e.el]) && !inBox(e)) {
      const a = at(e.el), L = lights[e.el];
      a[e.ea * 2 + (exits(e) ? 0 : 1)]++;
      a[4 + e.ea] = Math.max(a[4 + e.ea], e.w);
      if (!(a[7] >> e.ea & 1) && lefts(e)) a[7] |= 1 << e.ea;
      // Two staggered side streets can both end here without a straight
      // exit. They are not a single T stem. Track both approach signs
      // per axis, so parallel inbound lanes still count as one side.
      if (L.est) {
        if (L[0] < x0) x0 = L[0];
        if (L[0] > x1) x1 = L[0];
        if (L[1] < z0) z0 = L[1];
        if (L[1] > z1) z1 = L[1];
        const sign = e.ea ? e.dz1 * L[2] - e.dx1 * L[3] : e.dx1 * L[2] + e.dz1 * L[3];
        a[6] |= (sign < 0 ? 1 : 2) << (2 * e.ea);
      }
    }
    if (e.ms) for (const q of e.ms) if (ours(lights[q[1]])) at(q[1])[q[2] * 2]++;
  }
  const fixed = new Set();
  for (const [lid, a] of arms) {
    // 다른 축에 차가 다니는 큰길이 없으면(골목, 횡단보도) 이쪽이 큰길이다
    const L = lights[lid];
    if (L.fx) continue; // 점멸등에는 주기가 없다
    const opposed = ((a[6] & 3) === 3 ? 1 : 0) | ((a[6] & 12) === 12 ? 2 : 0);
    if (kept?.(L)) {
      // The other approach may only now have entered the streamed graph.
      // Keep phase, duration and walk lights, but withdraw the shared arrow.
      L.stem &= ~opposed;
      fixed.add(lid);
      continue;
    }
    // 서울 밖은 자리도 추정이라 큰길과 한 차로 길의 사거리가 많다. 이때는 큰길에 더 준다
    const thin = L.est ? [a[4] < NARROW, a[5] < NARROW] : [false, false];
    const main = !(a[2] || a[3]) ? 0 : !(a[0] || a[1]) ? 1 : a[0] ? (a[2] ? thin[0] === thin[1] ? -1 : thin[0] ? 1 : 0 : 0) : a[2] ? 1 : -1;
    // 실측 신호는 좌회전 화살표 등이 있는 축을 안다(L.sk: 측량한 축, L.sna: 그 가운데 화살표가 없는 축). 게임 길이 한 방향 한 차로면 좌회전을 기다릴 자리가 없어 비보호로 둔다
    const open = ax => L.sk >> ax & 1 ? NARROW : PERMISSIVE;
    L.s1 = HALF; L.na = L.est ? (a[4] < open(0)) + (a[5] < open(1)) * 2 | L.sna : 0;
    // 왼쪽으로 나갈 길이 없는 축(길 중간 횡단보도, 갈라진 차도의 한쪽)에는 좌회전 신호를 켜지 않는다. 예전에는 아무도 돌지 않는 화살표가
    // 큰길 직진 녹색을 주기마다 6.5초씩 줄였다
    L.na |= 3 & ~a[7];
    if (main < 0) continue;
    const stem = a[(1 - main) * 2 + 1] && !a[(1 - main) * 2], side = stem || a[(1 - main) * 2] ? STEM_S : CROSS_S;
    // 건너는 축에도 화살표 등이 있으면 직진과 좌회전을 나눌 시간이 있어야 해서 반반으로 둔다
    if (L.sk >> 1 - main & 1 && !stem && !(L.na >> 1 - main & 1)) continue;
    L.s1 = main ? side : CYCLE - side;
    L.na |= 2 - main; // 건너는 축에는 따로 둔 좌회전 신호가 없다
    // Near a streamed boundary an apparent T can gain the missing
    // approach on the next load. Start with plain green at that rim.
    const rim = kept && x1 - x0 > 200 && z1 - z0 > 200 &&
      (L[0] - x0 < 100 || x1 - L[0] < 100 || L[1] - z0 < 100 || z1 - L[1] < 100);
    L.stem = stem && !rim ? (2 - main) & ~opposed : 0;
  }
  yield;
  // 길을 따라 이웃한 신호 쌍: [앞 신호, 축, 다음 신호, 축, 가는 시간, 무게]
  const links = [], of = new Map();
  const link = (a, ax, b, bx, d, e) => {
    if (a === b || d < 25 || d > WAVE_MAX || lights[a][6] & 2 || lights[b][6] & 2 || !arms.has(a) || !arms.has(b)) return;
    const k = links.push([a, ax, b, bx, d / WAVE_V, e.w * (e.ow ? 2 : 1) * (d < 450 ? 1 : .5)]) - 1;
    for (const l of [a, b]) of.get(l)?.push(k) || of.set(l, [k]);
  };
  for (let i = first; i < edges.length; i++) {
    if (!(i & 1023)) yield;
    const e = edges[i];
    if (!e || e.dead) continue;
    let from = -1, ax = 0, d = 0;
    if (e.ms) for (const [s, lid, x] of [...e.ms].sort((p, q) => p[0] - q[0])) { if (from >= 0) link(from, ax, lid, x, s - d, e); from = lid; ax = x; d = s; }
    if (e.el >= 0 && !inBox(e)) { if (from >= 0) link(from, ax, e.el, e.ea, e.L - d, e); from = e.el; ax = e.ea; d = e.L; }
    if (from < 0) continue;
    // 다음 신호까지 곧게 따라간다
    let run = e.L - d;
    for (let f = straight(e), k = 0; f && run < WAVE_MAX && k < 24; f = straight(f), k++) {
      const m = f.ms?.length ? f.ms.reduce((p, q) => q[0] < p[0] ? q : p) : null;
      if (m) { link(from, ax, m[1], m[2], run + m[0], e); break; }
      run += f.L;
      if (f.el >= 0 && f.el !== from && !inBox(f)) { link(from, ax, f.el, f.ea, run, e); break; }
    }
  }
  // 한 신호씩 돌아가며 이웃과 가장 많이 겹치는 시작 시각을 고른다. 넓은 길부터 정해서 큰길이 먼저 맞는다.
  const span = new Map();
  for (const [l, ks] of of) span.set(l, ks.reduce((s, k) => s + links[k][5], 0));
  const order = [...of.keys()].sort((a, b) => span.get(b) - span.get(a) || a - b), set = new Set();
  const G = new Map(order.map(l => [l, [throughGreen(lights[l], 0), throughGreen(lights[l], 1)]]));
  // The first candidate keeps the current offset and wins a near tie.
  // Read each link once per light. Accumulate every candidate in the same
  // link order and preserve the original subtraction order at both ends.
  const offsets = [0];
  for (let off = 0; off < CYCLE; off += STEP) offsets.push(off);
  const scores = new Float64Array(offsets.length);
  const pick = (l, all) => {
    if (fixed.has(l)) return;
    const L = lights[l];
    offsets[0] = L[4] % CYCLE;
    scores.fill(0);
    for (const k of of.get(l)) {
      const [a, ax, b, bx, t, w] = links[k], from = a === l;
      if (!all && !set.has(from ? b : a)) continue;
      const [s0, g0] = G.get(a)[ax], [s1, g1] = G.get(b)[bx], green = Math.min(g0, g1);
      const other = from ? s1 - lights[b][4] : s0 - lights[a][4];
      for (let i = 0; i < offsets.length; i++) {
        const delta = from ? other - (s0 - offsets[i]) : s1 - offsets[i] - other;
        scores[i] += w * overlap(g0, g1, delta - t) / green;
      }
    }
    let best = offsets[0], bv = scores[0] + 1e-6;
    for (let i = 1; i < offsets.length; i++) if (scores[i] > bv) { bv = scores[i]; best = offsets[i]; }
    L[4] = best;
  };
  // 첫 바퀴는 이미 정한 이웃에서 번져 나간다
  let n = 0;
  // 서울 밖을 다시 만들 때는 기억해 둔 신호에서 먼저 번진다
  const known = order.filter(l => fixed.has(l)); for (const l of known) set.add(l);
  for (const q of [known, ...order.map(l => [l])]) {
    if (q !== known) { if (set.has(q[0])) continue; set.add(q[0]); }
    for (let i = 0; i < q.length; i++) {
      if (!(++n & 127)) yield;
      const near = of.get(q[i]).map(k => links[k]).sort((a, b) => b[5] - a[5]);
      for (const [a, , b] of near) { const o = a === q[i] ? b : a; if (!set.has(o)) { pick(o, false); set.add(o); q.push(o); } }
    }
  }
  // 서울 밖은 달리는 중에 한 번에 계산하므로 첫 바퀴만 돈다 (적색에 걸리는 비율 차이 0 ~ 3 %p)
  for (let k = 0; k < (kept ? 0 : SWEEPS); k++) for (const l of order) { if (!(++n & 127)) yield; pick(l, true); }
  return { planned: arms.size, links: links.length, kept: fixed.size, lights: arms };
}

// 서울 밖: 새로 붙은 간선(first부터)의 신호를 한 번에 계획한다. 그래프를 다시 만들면 교차로가 조금 옮겨지거나 두 축의 순서가 바뀔 수 있어
// 20 m 안에서 가장 가까운 기억을 쓰고, 축이 바뀌었으면 값도 바꿔 넣는다. 그래서 눈앞의 신호가 이동 중에 튀지 않는다.
const CELL = 20;
export function createRegionPlan() {
  const seen = new Map(), key = (i, j) => i * 1e5 + j;
  const kept = L => {
    const i = Math.floor(L[0] / CELL), j = Math.floor(L[1] / CELL);
    let m = null, bd = CELL * CELL;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const bucket = seen.get(key(a, b));
      if (!bucket) continue;
      for (const q of bucket) {
        const d = (q.x - L[0]) ** 2 + (q.z - L[1]) ** 2;
        if (d < bd) { bd = d; m = q; }
      }
    }
    if (!m || (m.flags ^ L[6]) & 3 || m.sv !== (L.sv | 0)) return false;
    const turned = Math.abs(m.ux * L[2] + m.uz * L[3]) < Math.SQRT1_2, swap = v => turned ? v >> 1 | (v & 1) << 1 : v;
    L.s1 = turned ? CYCLE - m.s1 : m.s1; L.na = swap(m.na); L.stem = swap(m.stem);
    L[4] = turned ? mod(m.off - m.s1, CYCLE) : m.off;
    return true;
  };
  return (graph, inBox, first) => {
    const run = planSignals(graph, inBox, first, kept);
    let r;
    do r = run.next(); while (!r.done);
    for (const lid of r.value.lights.keys()) {
      const L = graph.lights[lid], k = key(Math.floor(L[0] / CELL), Math.floor(L[1] / CELL));
      const m = { x: L[0], z: L[1], ux: L[2], uz: L[3], flags: L[6], s1: L.s1, na: L.na, stem: L.stem || 0, off: L[4], sv: L.sv | 0 }, a = seen.get(k);
      if (!a) seen.set(k, [m]); else { const at = a.findIndex(q => (q.x - m.x) ** 2 + (q.z - m.z) ** 2 < 9); if (at < 0) a.push(m); else a[at] = m; }
    }
    return r.value;
  };
}
