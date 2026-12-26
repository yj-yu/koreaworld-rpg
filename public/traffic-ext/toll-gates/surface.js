// The ground of a surveyed plaza: asphalt under all of its lanes, which fan out wider than the road the game draws, and the blue
// lines that lead into the Hi-Pass lanes. One vertex coloured geometry in world height, flat on the ground it is given.
// The lines follow the surveyed lane centres. Where the survey has no blue line of its own (lane.blue false) they are the usual ones.
import { SECTIONS } from './codec.js';

const ASPHALT = [.105, .108, .112], BLUE = [.03, .13, .36], WHITE = [.72, .72, .7], HALF = 1.85, SPLIT = 7, STEP = 5, ACROSS = 4;

// Offset of a lane at v, null where the survey does not have it.
export function laneAt(lane, v) {
  const i = Math.floor((v - SECTIONS[0]) / 10), a = lane.path[i], b = lane.path[i + 1] ?? (v === SECTIONS[i] ? a : null);
  return a == null || b == null ? null : a + (b - a) * (v - SECTIONS[i]) / 10;
}
// Paved stretches across the road at v: [[from, to], ...], lanes less than SPLIT metres apart share one.
export function pavedAt(lanes, v) {
  const o = lanes.map(l => laneAt(l, v)).filter(q => q !== null).sort((a, b) => a - b), out = [];
  for (const q of o) if (out.length && q - HALF - out.at(-1)[1] < SPLIT - 2 * HALF) out.at(-1)[1] = q + HALF; else out.push([q - HALF, q + HALF]);
  return out;
}

// under(x, z): height of the asphalt here, over(x, z): height of paint. from(v, o) gives the place in the world.
export function plazaSurface(gate, from, under, over) {
  const pos = [], col = [], idx = [];
  const point = (v, o, h, c) => { const [x, z] = from(v, o); pos.push(x, h(x, z), z); col.push(...c); return pos.length / 3 - 1; };
  const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
  if (!gate.bridge) for (let v = SECTIONS[0]; v < SECTIONS.at(-1); v += STEP) {
    const A = pavedAt(gate.lanes, v), B = pavedAt(gate.lanes, v + STEP);
    // Stretches that split or join between two cross sections: each goes to the one it overlaps most.
    for (const s of A.length >= B.length ? A : B) {
      const t = (A.length >= B.length ? B : A).map(q => [Math.min(q[1], s[1]) - Math.max(q[0], s[0]), q]).filter(q => q[0] > 0).sort((p, q) => q[0] - p[0])[0]?.[1];
      if (!t) continue;
      const cut = [Math.max(t[0], s[0] - 3), Math.min(t[1], s[1] + 3)], [p, q] = A.length >= B.length ? [s, cut] : [cut, s], n = Math.max(1, Math.ceil((s[1] - s[0]) / ACROSS)); let last;
      for (let k = 0; k <= n; k++) { const row = [point(v, p[0] + (p[1] - p[0]) * k / n, under, ASPHALT), point(v + STEP, q[0] + (q[1] - q[0]) * k / n, under, ASPHALT)]; if (last) quad(last[0], row[0], last[1], row[1]); last = row; }
    }
  }
  const stripe = (lane, side, w, c, v0, v1) => {
    let last;
    for (let v = v0; v <= v1; v += STEP) { const o = laneAt(lane, v); if (o === null) { last = null; continue; } const row = [point(v, o + side - w / 2, over, c), point(v, o + side + w / 2, over, c)]; if (last) quad(last[0], last[1], row[0], row[1]); last = row; }
  };
  for (const l of gate.lanes) if (l.hipass) for (const s of [-1.35, 1.35]) { const ahead = l.dir > 0; stripe(l, s, .2, BLUE, ahead ? -60 : -10, ahead ? 10 : 60); }
  for (const s of gate.islands) if (s.measured && s.b - s.a > 1) for (const [e, o] of [[-1, s.a], [1, s.b]]) {
    // The kerb line of the survey, where it runs straight beside the concrete.
    const v0 = Math.max(-s.back, -13), v1 = Math.min(s.front, 13); if (v1 - v0 < 4) continue;
    let last; for (const v of [v0, (v0 + v1) / 2, v1]) { const row = [point(v, o + e * .02 - .07, over, WHITE), point(v, o + e * .02 + .07, over, WHITE)]; if (last) quad(last[0], last[1], row[0], row[1]); last = row; }
  }
  return { pos, col, idx };
}
