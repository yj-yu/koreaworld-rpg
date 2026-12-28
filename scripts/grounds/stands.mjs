// Seats and tracks in the model of a ground, read from the heights of all its faces on a grid.
import { rowFit } from './row-fit.mjs';
import { hash } from '../../public/nature/kit.js';

const { PI, abs, cos, floor, hypot, round, sin } = Math;
const MOST = 260; // seats kept for one ground: a sample, the real stands hold thousands
const HEAD = 2; // metres free above a seat

const at = ({ n, cell, half, up }, x, z) => {
  const [i, j] = [floor((x + half) / cell), floor((z + half) / cell)];
  return i < 0 || j < 0 || i >= n || j >= n ? [] : up[j * n + i];
};
const near = (levels, y, reach) => levels.find(h => abs(h - y) <= reach);

/** [[x, y, z], ...] of places in the stands: the floor rises away from the field on both sides of the place, like rows do, with room for a head above */
function candidates(grid, { at: [cx, cy, cz], kind, dir }, stride) {
  const ahead = kind === 'baseball' ? 45 : 0; // the stands look at the infield and the grass behind it
  const [mx, mz] = [cx + cos(dir * PI / 180 || 0) * ahead, cz + sin(dir * PI / 180 || 0) * ahead];
  const found = [];
  // Shallow tiers outside a cycling bank can span several survey cells.
  const step = kind === 'velodrome' && stride < 4 ? 6 : 4;
  for (let x = -166; x < 166; x += stride) {
    for (let z = -166; z < 166; z += stride) {
      const [px, pz] = [x + stride / 2 * hash(x, z, 1), z + stride / 2 * hash(x, z, 2)];
      const far = hypot(px - mx, pz - mz);
      if (far < 30 || far > 150) continue;
      const [ox, oz] = [(px - mx) / far * step, (pz - mz) / far * step];
      const here = at(grid, px, pz);
      for (const y of here) {
        if (y < cy + .8 || y > cy + 32 || here.some(h => h > y + .3 && h < y + HEAD)) continue;
        const [front, back] = [at(grid, px - ox, pz - oz), at(grid, px + ox, pz + oz)];
        const rises = front.some(h => y - h > .8 && y - h < 3.8) && back.some(h => h - y > .8 && h - y < 3.8);
        if (rises && near(at(grid, px, pz), y, .1) !== undefined) { found.push([px, y, pz]); break; }
      }
    }
  }
  return found.map((p, i) => [hash(i, 7), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p.map(v => round(v * 10) / 10));
}

// Keep the original order and count where possible. Fill any gaps from
// finer candidates with exactly the same support and headroom checks.
export function seatsOf(grid, row, model, meta) {
  const found = [], fits = rowFit(model, row, meta);
  let target = MOST;
  for (const stride of [4, 2, 1, .5, .25]) {
    const choices = candidates(grid, row, stride);
    if (stride === 4) target = Math.min(MOST, choices.length);
    if (!target) break;
    for (const seat of choices) {
      if (fits(seat, found)) found.push(seat);
      if (found.length === target) return found;
    }
  }
  return found;
}

/** The racing line of a banked track: 48 points round it, a little up the banking. { centre: [x, y, z], line } */
export function trackLine(grid) {
  let [x, z] = [0, 0];
  const base = Math.min(...at(grid, 0, 0));
  const edge = (a, rise) => {
    let last = null;
    for (let d = 20; d < 125; d += .5) {
      const [h] = at(grid, x + cos(a) * d, z + sin(a) * d);
      if (h === undefined) continue;
      // two steps that both climb: the banking, not a hut on the infield
      if (h > base + rise && h < base + rise + 1.2 && last !== null && h >= last && at(grid, x + cos(a) * (d + 3), z + sin(a) * (d + 3))[0] > h) return d;
      last = h;
    }
    throw new Error('no banking found');
  };
  for (let k = 0; k < 6; k++) {
    x += (edge(0, .7) - edge(PI, .7)) / 2;
    z += (edge(PI / 2, .7) - edge(-PI / 2, .7)) / 2;
  }
  const reach = Array.from({ length: 48 }, (_, i) => edge(i / 48 * 2 * PI, .7));
  const even = reach.map((d, i) => (reach.at(i - 1) + 2 * d + reach[(i + 1) % 48]) / 4);
  return { centre: [x, base, z], line: even.map((d, i) => { const a = i / 48 * 2 * PI; const p = [x + cos(a) * d, z + sin(a) * d]; return [p[0], at(grid, ...p)[0], p[1]]; }) };
}
