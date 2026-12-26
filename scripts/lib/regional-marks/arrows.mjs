// B3 arrows. The survey stores the box around each painted arrow and the lane link it lies on, not which way it points:
// the box gives the place, the axis and the size, the link the direction of travel.
import { LEAN } from '../../../public/traffic-ext/lane-arrows.js';
const { abs, atan2, hypot, max, min, PI, round } = Math;

// B3 kind to the kinds of public/traffic-ext/lane-arrows.js.
export const KINDS = new Map([
  ['5371', 0], ['5372', 1], ['5373', 2], ['5381', 3], ['5382', 4], ['5391', 5], ['5392', 6], ['5374', 7], ['5379', 8], ['5383', 9],
  ['5431', 12], ['5432', 13],
]);
// Two kinds are also painted as two arrows of 5 m, one behind the other, in one box of 10 m. Which comes first is not recorded:
// the U-turn is put behind the other one (estimate).
const PAIRS = new Map([[6, [1, 5]], [9, [0, 5]]]);
export const DOUBLE = 8;

// Smallest rectangle around a ring: middle, unit vector along its long side, length and width.
export function boxOf(ring) {
  let best;
  for (let i = 1; i < ring.length; i++) {
    const [x, z] = ring[i - 1], dx = ring[i][0] - x, dz = ring[i][1] - z, d = hypot(dx, dz);
    if (d < .1) continue;
    const u = dx / d, v = dz / d;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const [a, b] of ring) {
      const s = (a - x) * u + (b - z) * v, t = (b - z) * u - (a - x) * v;
      s0 = min(s0, s); s1 = max(s1, s); t0 = min(t0, t); t1 = max(t1, t);
    }
    const l = s1 - s0, w = t1 - t0;
    if (best && l * w >= best.area) continue;
    const s = (s0 + s1) / 2, t = (t0 + t1) / 2;
    best = { x: x + s * u - t * v, z: z + s * v + t * u, u: l >= w ? u : -v, v: l >= w ? v : u, length: max(l, w), width: min(l, w), area: l * w };
  }
  return best;
}

// A painted arrow is 5 m long, two in a row are 10 m. Anything far from that is another mark or a faulty outline.
export function readArrow(kind, ring) {
  const box = boxOf(ring);
  if (kind === undefined || !box || box.length < 3 || box.length > 13 || box.width > 3.6) return;
  return { kind, ...box, h: ring.reduce((s, p) => s + p[2], 0) / ring.length };
}

// The arrows to paint for one survey object, or nothing where the link and the box disagree by over 25 degrees.
// The link is the smoother of the two directions, so the paint lies parallel to the lane. Arrows that send drivers into the next
// lane are painted at an angle to their own, half of them within 5 degrees of the shape in lane-arrows.js. They may lean by up
// to 50 degrees, to their own side only.
export function layArrow(arrow, link) {
  const along = arrow.u * link.u + arrow.v * link.v, side = Math.sign(along) * (link.u * arrow.v - link.v * arrow.u);
  const lean = LEAN[arrow.kind];
  if (lean ? abs(along) < .643 || side * Math.sign(lean) < -.174 : abs(along) < .906) return [];
  const turn = (round(atan2(link.v, link.u) * 2048 / PI) + 4096) % 4096;
  const pair = arrow.length > DOUBLE && PAIRS.get(arrow.kind);
  if (!pair) return [{ x: arrow.x, z: arrow.z, turn, kind: arrow.kind }];
  const step = arrow.length / 4;
  return pair.map((kind, i) => { const s = i ? -step : step; return { x: arrow.x + s * link.u, z: arrow.z + s * link.v, turn, kind }; });
}

// Some streets were surveyed twice, and one mark can come under two ids. The first in the list stays.
export function withoutRepeats(arrows, taken = () => false) {
  const cells = new Map(), key = (i, j) => i * 4194304 + j, out = [];
  for (const a of arrows) {
    const i = Math.floor(a.x / 2), j = Math.floor(a.z / 2);
    let repeat = taken(a.x, a.z);
    for (let p = i - 1; p <= i + 1 && !repeat; p++) for (let q = j - 1; q <= j + 1 && !repeat; q++)
      repeat = (cells.get(key(p, q)) || []).some(b => hypot(a.x - b.x, a.z - b.z) < 1.5);
    if (repeat) continue;
    const k = key(i, j);
    cells.has(k) ? cells.get(k).push(a) : cells.set(k, [a]);
    out.push(a);
  }
  return out;
}
