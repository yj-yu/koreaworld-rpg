// Nets and hall of a driving range from its outline. ESTIMATED: the tee end is the narrow end where the map has a building, else the one nearer to a road.
import { isFree, onBuilding, onRoad } from '../clear.mjs';
import { inside, placer, smallestRect } from '../shapes.mjs';
import { BAYS_DEEP } from '../../../../public/grounds/golf/format.js';
import { BAY } from '../../../../public/grounds/golf/range.js';
import { simple } from './outline.mjs';

const SPAN = 45;         // metres of net in one site
const HALL = 10 * BAY;   // metres of hall in one site
const LIMIT = 78;        // metres of hall at most

/** Net height by the length of the range */
export const tallOf = long => (long > 150 ? 30 : long > 80 ? 24 : 16);

function teeEnd(rect, at) {
  const across = [-.3, -.15, 0, .15, .3].map(k => k * rect.wide);
  const built = [-1, 1].map(s => across.filter(v => [-6, 0, 6].some(d => onBuilding(...at(s * (rect.long / 2 + d), v), 2))).length);
  if (built[0] !== built[1]) return { side: built[1] > built[0] ? 1 : -1, built: true };
  const road = s => [5, 10, 20, 30].findIndex(gap => onRoad(...at(s * rect.long / 2, 0), gap, 6)) + 1 || 9;
  return { side: road(1) < road(-1) ? 1 : -1, built: built[0] > 0 };
}

/** { nets: [{ x, z, du, dv, tall }], bays: [{ x, z, yaw, long }], blocked: spans left out } */
export function rangeOf(ring) {
  const rect = smallestRect(ring);
  const at = placer(rect);
  const { side, built } = teeEnd(rect, at);
  const [s, c] = [Math.sin(rect.yaw), Math.cos(rect.yaw)];
  const along = ([x, z]) => ((x - rect.x) * c - (z - rect.z) * s) * side;
  const P = simple(ring, 2.5, 16);
  const tall = tallOf(rect.long);
  const nets = [];
  let blocked = 0;
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (Math.min(along(a), along(b)) > rect.long * .36) return; // the open end with the bays
    const n = Math.ceil(long / SPAN);
    for (let k = 0; k < n; k++) {
      const [p, q] = [k, k + 1].map(t => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]);
      const steps = Math.ceil(long / n / 2);
      const free = Array.from({ length: steps + 1 }, (_, t) => isFree(p[0] + (q[0] - p[0]) * t / steps, p[1] + (q[1] - p[1]) * t / steps, .6)).every(Boolean);
      if (!free) blocked++;
      else if (long / n > 4) nets.push({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, du: (q[0] - p[0]) / 2, dv: (q[1] - p[1]) / 2, tall });
    }
  });
  const bays = [];
  if (!built && rect.fill > .7) {
    const whole = Math.min(LIMIT, Math.floor((rect.wide - 6) / HALL) * HALL || Math.floor((rect.wide - 4) / BAY) * BAY);
    const n = Math.ceil(whole / HALL - 1e-6);
    const long = whole / n;
    const yaw = rect.yaw - side * Math.PI / 2; // v runs away from the tee end
    const place = (k, back) => {
      const [x, z] = at(side * (rect.long / 2 - BAYS_DEEP / 2 - 1 - back), ((k + .5) / n - .5) * whole);
      return { x, z, yaw, long };
    };
    const places = (b, wide) => [-.5, -.25, 0, .25, .5].flatMap(u => [-.5, 0, .5].map(v => placer(b)(u * wide, v * BAYS_DEEP)));
    const row = back => Array.from({ length: whole > 4 * BAY ? n : 0 }, (_, k) => place(k, back));
    // an end that runs aslant: step back until the whole hall stands on the range
    const back = [0, 5, 10, 15, 20, 25].find(d => row(d).every(b => places(b, long).every(p => inside(...p, ring))));
    if (back === undefined) blocked++;
    else {
      for (const b of row(back)) {
        if (places(b, long).every(p => isFree(...p, 1))) bays.push(b);
        else blocked++;
      }
    }
  }
  return { nets, bays, blocked };
}
