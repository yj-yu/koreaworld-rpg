// The land cover is too coarse to tell whether a staircase runs into
// a house. Test actual building outlines, swept roof/landing width and
// every rail centreline, including elevated tracks.
import { existsSync, readFileSync } from 'node:fs';
import { cellOf, inPoly } from '../korea-cells.mjs';
import { axis, RUN } from '../../../public/structs/overpasses/axis.js';

export function strip(row, margin) {
  const { a, b, ux, uz, half, w } = axis(row);
  const end = half + RUN + margin, edge = w / 2 + margin;
  const local = (x, z) => [(x - a) * ux + (z - b) * uz, (z - b) * ux - (x - a) * uz];
  function cuts(p, q) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 2; i++) {
      const r = i ? edge : end, delta = q[i] - p[i];
      if (Math.abs(delta) < 1e-8) {
        if (Math.abs(p[i]) > r) return false;
        continue;
      }
      const t = (-r - p[i]) / delta, u = (r - p[i]) / delta;
      lo = Math.max(lo, Math.min(t, u));
      hi = Math.min(hi, Math.max(t, u));
      if (lo > hi) return false;
    }
    return true;
  }
  return (P, closed = false) => {
    if (P.length < 4) return false;
    if (closed && inPoly(a, b, P)) return true;
    let prev = local(P[0], P[1]);
    for (let i = 2; i < P.length; i += 2) {
      const next = local(P[i], P[i + 1]);
      if (cuts(prev, next)) return true;
      prev = next;
    }
    return closed && cuts(prev, local(P[0], P[1]));
  };
}

export function unobstructed(row) {
  const [tx, tz] = row, house = strip(row, 1), rail = strip(row, 4);
  for (let i = tx - 1; i <= tx + 1; i++) for (let j = tz - 1; j <= tz + 1; j++) {
    for (const P of cellOf(i, j).b) if (house(P, true)) return false;
  }
  const track = new URL('../../../public/korea/rw_' + (tx >> 5) + '_' + (tz >> 5) + '.json', import.meta.url);
  if (existsSync(track)) for (const [, q] of JSON.parse(readFileSync(track)).t || []) {
    let x = 0, z = 0;
    const P = [];
    for (let k = 0; k < q.length; k += 3) {
      x += q[k]; z += q[k + 1];
      P.push(x / 10, z / 10);
    }
    if (rail(P)) return false;
  }
  return true;
}
