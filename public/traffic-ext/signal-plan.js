// 신호 계획: 실제 신호 위치 자료(서울)에는 주기, 현시, 연동 값이 없어 길 모양에서 추정한다(estimate).
//  1) 배분: 네 방향 모두 큰길이면 반반. 삼거리의 갈라져 나온 길과, 큰길이 골목이나 횡단보도만 만나는 곳은 건너는 데 필요한 시간만 쓰고
//     나머지는 큰길 직진에 준다. 삼거리의 갈라져 나온 길은 마주 오는 차가 없어 직진과 좌회전을 나누지 않는다.
//  2) 연동: 앞 신호를 녹색에 떠난 차가 다음 신호도 녹색에 지나도록 시작 시각(L[4])을 큰길을 따라 맞춘다.
// 쓰는 곳: src/traffic/index.js(fuseSignals 다음), 값을 읽는 곳: src/traffic/signals.js. 시험: tests/signal-plan.mjs
const CYCLE = 42, HALF = CYCLE / 2;
// 건너는 쪽의 몫(s): 보행 녹색 10.5초 + 황색과 전적색 4초. 삼거리의 갈라져 나온 길은 차도 빠져야 해서 조금 더 준다.
export const CROSS_S = 14.5, STEM_S = 16;
// 연동 속도(m/s): 도심 제한속도 50 km/h에서 가감속을 뺀 값. 이보다 먼 신호끼리는 차 무리가 흩어져 맞추지 않는다.
export const WAVE_V = 12, WAVE_MAX = 900;
const STEP = 1.5, SWEEPS = 2; // 두 바퀴면 더 나아지지 않는다
const mod = (a, n) => ((a % n) + n) % n;

// 한 축의 직진 녹색: [시작, 길이] (주기 안의 초)
export function throughGreen(L, ax) {
  const s = L.s1 || HALF, arrow = (L[6] & 1) && !((L.na || 0) >> ax & 1);
  return [ax ? s : 0, (ax ? CYCLE - s : s) - (arrow ? 10.5 : 4)];
}
// 길이 a와 b인 두 구간이 원(주기) 위에서 겹치는 초. d: a의 시작에서 b의 시작까지
function overlap(a, b, d) {
  d = mod(d, CYCLE);
  return Math.max(0, Math.min(a, d + b) - d) + Math.max(0, Math.min(a, d - CYCLE + b));
}

export function* planSignals({ edges, nodes, lights }, inBox) {
  // 신호마다 들어오는 길을 축별로 모은다: through 곧게 나갈 길이 있음, stem 막다른 쪽(삼거리에서 갈라져 나온 길)
  const arms = new Map(), at = lid => { let a = arms.get(lid); if (!a) arms.set(lid, a = [0, 0, 0, 0]); return a; };
  const straight = e => {
    let best = null, bd = .7;
    for (const id of nodes[e.v]?.[3] || []) { const c = edges[id], d = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (!c.dead && c.v !== e.u && d > bd) { bd = d; best = c; } }
    return best;
  };
  const exits = e => {
    // 큰 교차로는 안쪽에 짧은 간선이 있어 몇 걸음 더 나가 본다
    let q = [e];
    for (let k = 0; k < 3; k++) {
      const next = [];
      for (const f of q) for (const id of nodes[f.v]?.[3] || []) {
        const c = edges[id];
        if (c.dead || c.v === f.u) continue;
        if (c.el === e.el && inBox(c)) next.push(c); else if (e.dx1 * c.dx0 + e.dz1 * c.dz0 > .6) return true;
      }
      q = next;
    }
    return false;
  };
  for (let i = 0; i < edges.length; i++) {
    if (!(i & 2047)) yield;
    const e = edges[i];
    if (!e || e.dead) continue;
    if (e.el >= 0 && lights[e.el].real && !inBox(e)) at(e.el)[e.ea * 2 + (exits(e) ? 0 : 1)]++;
    if (e.ms) for (const q of e.ms) if (lights[q[1]].real) at(q[1])[q[2] * 2]++;
  }
  for (const [lid, a] of arms) {
    // 다른 축에 차가 다니는 큰길이 없으면(골목, 횡단보도) 이쪽이 큰길이다
    const L = lights[lid], main = !(a[2] || a[3]) ? 0 : !(a[0] || a[1]) ? 1 : a[0] ? (a[2] ? -1 : 0) : a[2] ? 1 : -1;
    L.s1 = HALF; L.na = 0;
    if (main < 0) continue;
    const side = a[(1 - main) * 2 + 1] ? STEM_S : CROSS_S;
    L.s1 = main ? side : CYCLE - side;
    L.na = 2 - main; // 건너는 축에는 따로 둔 좌회전 신호가 없다
    L.stem = side === STEM_S ? L.na : 0;
  }
  yield;
  // 길을 따라 이웃한 신호 쌍: [앞 신호, 축, 다음 신호, 축, 가는 시간, 무게]
  const links = [], of = new Map();
  const link = (a, ax, b, bx, d, e) => {
    if (a === b || d < 25 || d > WAVE_MAX || lights[a][6] & 2 || lights[b][6] & 2 || !arms.has(a) || !arms.has(b)) return;
    const k = links.push([a, ax, b, bx, d / WAVE_V, e.w * (e.ow ? 2 : 1) * (d < 450 ? 1 : .5)]) - 1;
    for (const l of [a, b]) of.get(l)?.push(k) || of.set(l, [k]);
  };
  for (let i = 0; i < edges.length; i++) {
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
  const gain = (l, off, all) => {
    let v = 0;
    for (const k of of.get(l)) {
      const [a, ax, b, bx, t, w] = links[k], o = a === l ? b : a;
      if (!all && !set.has(o)) continue;
      const [s0, g0] = G.get(a)[ax], [s1, g1] = G.get(b)[bx], oa = a === l ? off : lights[a][4], ob = b === l ? off : lights[b][4];
      v += w * overlap(g0, g1, s1 - ob - (s0 - oa) - t) / Math.min(g0, g1);
    }
    return v;
  };
  const pick = (l, all) => {
    const L = lights[l];
    let best = L[4] % CYCLE, bv = gain(l, best, all) + 1e-6;
    for (let o = 0; o < CYCLE; o += STEP) { const v = gain(l, o, all); if (v > bv) { bv = v; best = o; } }
    L[4] = best;
  };
  // 첫 바퀴는 이미 정한 이웃에서 번져 나간다
  let n = 0;
  for (const r of order) {
    if (set.has(r)) continue;
    const q = [r]; set.add(r);
    for (let i = 0; i < q.length; i++) {
      if (!(++n & 127)) yield;
      const near = of.get(q[i]).map(k => links[k]).sort((a, b) => b[5] - a[5]);
      for (const [a, , b] of near) { const o = a === q[i] ? b : a; if (!set.has(o)) { pick(o, false); set.add(o); q.push(o); } }
    }
  }
  for (let k = 0; k < SWEEPS; k++) for (const l of order) { if (!(++n & 127)) yield; pick(l, true); }
  return { planned: arms.size, links: links.length };
}
