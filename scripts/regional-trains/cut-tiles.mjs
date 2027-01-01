// 열차 한 편의 길을 16 km 타일로 자르고, 타일을 지나는 시각과 서는 역을 적는다.
//   길(way)은 여러 열차가 함께 쓰므로 타일 안에서 같은 모양을 한 번만 둔다. 반대 방향 열차는 같은 길을 거꾸로 쓴다.
export const TILE = 16000, SIMPLE_M = 12;
export const tileOf = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);

/** 다글라스 푸커: 허용 오차 tol m로 점을 줄인다 */
export function simplify(p, tol = SIMPLE_M) {
  if (p.length < 3) return p.slice();
  const keep = new Uint8Array(p.length), work = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1;
  while (work.length) {
    const [a, b] = work.pop(), dx = p[b][0] - p[a][0], dz = p[b][1] - p[a][1], l = Math.hypot(dx, dz); let worst = tol, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = l ? Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]);
      if (d > worst) { worst = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; work.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}

/** 정차역 사이 길들을 한 줄로 잇는다: 점마다 [x, z, 분, 곧은 선인지, 끊긴 구간 직후에만 도착 분]. 역에 서 있는 동안은 같은 자리에 두 시각이 놓인다 */
export function timeline(legs) {
  const out = [];
  for (const { pts, dep, arr, straight } of legs) {
    const prev = out.at(-1), start = out.length;
    const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = D.at(-1) || 1; pts.forEach(([x, z], i) => out.push([x, z, dep + (arr - dep) * D[i] / L, straight ? 1 : 0]));
    // 선로가 끊긴 뒤 첫 역에서도 정차 시간은 남긴다. 이동 시각은 출발 분부터
    // 계산해야 타일 경계를 통과하는 시각과 거리가 달라지지 않는다.
    if (prev?.[3] && !straight && prev[2] < dep) out[start][4] = prev[2];
  }
  return out;
}
/** 타일 경계(TILE의 배수)에 점을 넣어 조각마다 한 타일에만 있게 한다 */
export function splitAtBorders(line) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], cuts = [];
    for (const k of [0, 1]) {
      const lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]);
      for (let v = Math.ceil(lo / TILE) * TILE; v < hi; v += TILE) if (v > lo) cuts.push((v - a[k]) / (b[k] - a[k]));
    }
    for (const f of cuts.sort((p, q) => p - q)) out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, b[3]]);
    out.push(b);
  }
  return out;
}
/** 한 편의 타일별 구간 [{ key, pts, t0, t1 }]. 곧은 선(선로 자료 없음)은 버리고 지난 타일만 gaps로 준다 */
export function cutTrain(legs) {
  const line = splitAtBorders(timeline(legs)), parts = [], gaps = new Set(); let cur = null;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], key = tileOf((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    if (b[3] || a[3] && a[2] !== b[2]) { gaps.add(key); cur = null; continue; }
    if (!cur || cur.key !== key) parts.push(cur = { key, pts: [[a[0], a[1]]], t0: a[4] ?? a[2], t1: b[2] });
    const q = cur.pts.at(-1); if (Math.hypot(q[0] - b[0], q[1] - b[1]) > .5) cur.pts.push([b[0], b[1]]);
    cur.t1 = b[2];
  }
  return { parts: parts.filter(p => p.pts.length > 1), gaps };
}

/** 타일마다 길과 지나는 열차를 모은다 */
export class TileSet {
  constructor() { this.tiles = new Map(); this.gaps = new Set(); }
  tile(key) { let t = this.tiles.get(key); if (!t) this.tiles.set(key, t = { ways: [], index: new Map(), passes: [] }); return t; }
  /** 길 번호와 방향. 거꾸로 같은 길이 이미 있으면 그것을 쓴다 */
  way(t, pts) {
    const P = simplify(pts).map(([x, z]) => [Math.round(x), Math.round(z)]), key = P.join(';'), back = P.slice().reverse().join(';');
    if (t.index.has(key)) return [t.index.get(key), 0];
    if (t.index.has(back)) return [t.index.get(back), 1];
    t.index.set(key, t.ways.length); t.ways.push(P); return [t.ways.length - 1, 0];
  }
  /** stops: [역 번호, 도착 분, 출발 분, x, z] */
  add(train, legs, stops) {
    const { parts, gaps } = cutTrain(legs); for (const g of gaps) this.gaps.add(g);
    const calls = new Map();
    for (const [i, s] of stops.entries()) {
      const [, arr, dep, x, z] = s, key = tileOf(x, z);
      const during = p => arr >= p.t0 - .01 && arr <= p.t1 + .01;
      let part = parts.find(p => p.key === key && during(p));
      // 부산, 김천, 음성처럼 역 중심과 선로가 타일 경계를 사이에 두기도 한다.
      // 정차 시각에 실제로 지난 선로의 끝점이 가까울 때만 이웃 타일로 넘긴다.
      // At Eumseong the incoming way crosses the tile boundary seconds
      // before arrival. Prefer the track that covers the entire dwell.
      if (!part || part.t1 < dep) {
        const leg = i ? legs[i - 1] : legs[0];
        if (leg && !leg.straight) {
          const [ax, az] = i ? leg.pts.at(-1) : leg.pts[0];
          if (Math.hypot(ax - x, az - z) <= 200) {
            const anchor = tileOf(ax, az);
            const candidate = parts.find(p => p.key === anchor && during(p));
            if (candidate && (!part || candidate.t1 >= dep)) part = candidate;
          }
        }
      }
      if (!part) continue;
      if (!calls.has(part)) calls.set(part, []);
      calls.get(part).push(s);
    }
    for (const p of parts) {
      const t = this.tile(p.key), [w, back] = this.way(t, p.pts), at = calls.get(p) || [];
      t.passes.push([w * 2 + back, train, Math.round(p.t0), Math.round(p.t1), ...at.flatMap(s => [s[0], s[1], s[2] - s[1]])]);
    }
    return parts.length;
  }
}
/** 길을 정수 차이값으로: [x, z, dx, dz, ...] */
export const packWay = P => P.flatMap(([x, z], i) => (i ? [x - P[i - 1][0], z - P[i - 1][1]] : [x, z]));
