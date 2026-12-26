// Which lane a marking belongs to. Ids of links repeat between the regions of the survey, so the lane is looked for on the
// ground: the closest link at the height of the marking, and the one it names wins over a neighbour as close.
const { abs, floor, hypot, max, min } = Math;
const SIZE = 12, STEP = 6;
export const LEVEL = 1.2; // metres between a lane and the paint on it

export function linkMatcher() {
  const cells = new Map(), key = (i, j) => i * 4194304 + j;
  // names: link ids the marking refers to. reach: how far its lane may be, up to 9 m. The answer appears in probe.link.
  function probe(x, z, h, reach, names = []) {
    const p = { x, z, h, reach, names: names.filter(Boolean), link: null };
    const i = floor(x / SIZE), j = floor(z / SIZE);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const k = key(a, b);
      cells.has(k) ? cells.get(k).push(p) : cells.set(k, [p]);
    }
    return p;
  }
  function segment(a, b, id, type) {
    const list = cells.get(key(floor((a[0] + b[0]) / 2 / SIZE), floor((a[1] + b[1]) / 2 / SIZE)));
    if (!list) return;
    const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz);
    if (!(l > .05)) return;
    for (const p of list) {
      const t = max(0, min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (l * l)));
      const d = hypot(a[0] + t * dx - p.x, a[1] + t * dz - p.z);
      if (d > p.reach || abs(a[2] + t * (b[2] - a[2]) - p.h) > LEVEL) continue;
      const score = d - (p.names.includes(id) ? 2 : 0);
      if (!p.link || score < p.link.score) p.link = { score, d, u: dx / l, v: dz / l, type };
    }
  }
  // One lane link. Source points are about a metre apart, which is finer than needed here.
  function add(P, id, type) {
    let from = P[0];
    for (let i = 1; i < P.length; i++) {
      const l = hypot(P[i][0] - from[0], P[i][1] - from[1]);
      if (i < P.length - 1 && hypot(P[i + 1][0] - from[0], P[i + 1][1] - from[1]) <= STEP) continue;
      for (let k = 0, n = max(1, Math.ceil(l / STEP)); k < n; k++) segment(mix(from, P[i], k / n), mix(from, P[i], (k + 1) / n), id, type);
      from = P[i];
    }
  }
  return { probe, add };
}
const mix = (a, b, t) => [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t);
