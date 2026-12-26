// The booth islands of a plaza from the surveyed lines (B2) along their kerbs: where two lines run between neighbouring lanes with
// paving neither lane uses, there is an island. One line or none between them is a plain lane line of a wide Hi-Pass gate.
import { crossings } from './plane.mjs';

const { abs, max, min } = Math;
// Metres. OPEN: lanes farther apart than this have something between them even without surveyed lines.
export const LANE = 3.4, OPEN = 4.5, ISLAND = [.6, 40], USUAL = 1.7, FOOTING = .8, HALF = 8, REACH = 26, HALF_LANE = .8;
const KINDS = new Set(['501', '503', '505', '506', '515', '531']);
export const isKerbLine = p => KINDS.has(p.kind);

// lines: [[x, z], ...] near the plaza. Returns [{ a, b, back, front, measured }]: across from a to b, along from -back to front,
// seen from the common line, with the lane indices [i, i + 1] it stands between.
export function islands(plaza, lines) {
  const { f, lanes } = plaza, cache = new Map(), out = [];
  const cut = v => { if (!cache.has(v)) cache.set(v, lines.flatMap(P => [...crossings(P, f, v)]).sort((a, b) => a - b)); return cache.get(v); };
  for (let i = 0; i + 1 < lanes.length; i++) {
    const [p, q] = [lanes[i], lanes[i + 1]], v0 = Math.round((p.v + q.v) / 2);
    // Edges between the two lane middles at v, following how the gap opens and closes: null without an island there.
    const gap = v => { const o = cut(v).filter(o => o > p.o + HALF_LANE && o < q.o - HALF_LANE); return o.length > 1 && o.at(-1) - o[0] >= ISLAND[0] ? [o[0], o.at(-1)] : null; };
    const at = [0, 2, -2, 5, -5].map(d => gap(v0 + d)).find(Boolean);
    if (at && at[1] - at[0] <= ISLAND[1]) {
      let back = 2, front = 2;
      while (back < REACH && gap(v0 - back - 2)) back += 2;
      while (front < REACH && gap(v0 + front + 2)) front += 2;
      out.push({ i, a: at[0], b: at[1], back: back - v0, front: front + v0, measured: true });
    } else if (q.o - p.o > OPEN) {
      const w = q.o - p.o < 8 ? min(USUAL, q.o - p.o - 3) : q.o - p.o - LANE, m = (p.o + q.o) / 2;
      out.push({ i, a: m - w / 2, b: m + w / 2, back: HALF - v0, front: HALF + v0, measured: false });
    }
  }
  // Outside the first and last lane: a booth island on the driver's left, a narrow footing for the roof on the right.
  for (const [i, l, side] of [[-1, lanes[0], -1], [lanes.length - 1, lanes.at(-1), 1]]) {
    const w = l.dir === -side ? USUAL : FOOTING, m = l.o + side * (LANE / 2 + .15 + w / 2);
    out.push({ i, a: m - w / 2, b: m + w / 2, back: HALF - l.v, front: HALF + l.v, measured: false });
  }
  return out.map(s => ({ ...s, back: max(2, min(REACH, s.back)), front: max(2, min(REACH, s.front)) })).sort((a, b) => a.a - b.a);
}

// Whose booth stands on an island: that of the staffed lane that has the island on the driver's left. dir as in the lanes, 0 for none.
export function boothOf(plaza, island) {
  const left = plaza.lanes[island.i], right = plaza.lanes[island.i + 1], out = [];
  if (right && right.dir > 0 && !right.hipass) out.push(island.i + 1);
  if (left && left.dir < 0 && !left.hipass) out.push(island.i);
  return out;
}

export const blue = p => String(p.type || '')[0] === '3';
export const hasBlue = (lane, plaza, lines) => lines.some(P => [-6, 0, 6].some(v => [...crossings(P, plaza.f, v)].some(o => abs(o - lane.o) < 3)));
