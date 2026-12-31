// A low entrance on a steep frontage. Join the jambs to the existing
// pavement instead of running a flight across the footway. The shop wall
// and terrain are from the game. Threshold profiles and finishes are estimates.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { S, doorOf } from './storefront-kit.js';

const HALF = .575;
export function threshold(f, i, rects, coll, terrain, edge) {
  const [x, z, rx, rz, nx, nz, y, height, w, first, dir] = f;
  if (!terrain || !coll?.roadAt || !coll.kindAt || w < 2.6 || Math.abs(height - 4.2) > .01) return;
  const [l, r] = doorOf(w, first + i * dir), t = i * w + (l + r) / 2;
  const u = x + rx * t, v = z + rz * t;
  const at = (a, d) => [u + rx * a + nx * d, v + rz * a + nz * d];
  const ground = (p, q) => Math.max(terrain(p, q), coll.roadAt(p, q, y + .8, y));
  // Only fit a door where the 3.2 m shutter housing test really fails.
  // If the grade rises across the shop, groundIndex uses bare terrain.
  const wall = [.3, w / 2, w - .3].map(a => at(a - (l + r) / 2, .2));
  const grade = wall.map(p => ground(...p));
  const foot = Math.min(...(Math.max(...grade) - Math.min(...grade) > .25 ? wall.map(p => terrain(...p)) : grade));
  if (!(y + height - foot > 5.01)) return;
  let high = -Infinity, low = Infinity;
  for (const a of [-HALF, -.22, 0, HALF]) for (const d of [.04, .3, .74, .98, 1.12]) {
    const [p, q] = at(a, d), h = ground(p, q);
    if (coll.kindAt(p, q) === 1 || coll.inTrafficLane?.(p, q, h)) return;
    high = Math.max(high, h); low = Math.min(low, h);
  }
  if (!(high < y - .08 && y - low < 1.5 && high - low < .46)) return;
  for (const a of [-.22, .18]) for (const d of [.4, .74, 1.12, 1.35, 1.8, 2.2]) {
    const [x, z] = at(a, d), h = ground(x, z);
    if (coll.inTrafficLane?.(x, z, h) || coll.push?.({ x, z }, .35, h + .5)) return;
  }
  const sill = high + .018;
  for (let j = 0; rects && j < rects.length; j += 7) {
    const dx = rects[j] - u, dz = rects[j + 1] - v;
    if (Math.abs(rx * dx + rz * dz) < rects[j + 4] + HALF &&
        Math.abs(nx * dx + nz * dz) < 1.2 && nx * rects[j + 5] + nz * rects[j + 6] > .9 &&
        rects[j + 2] < sill + 2.24) return;
  }
  // Where there is a raised pavement, find both ends of its inside edge.
  // The cap ends flush with the inner curb. A missing road tile must not
  // turn a raised walk into a lower threshold on bare terrain.
  const walk = coll.kindAt(...at(0, .74)) === 2;
  if (edge && walk !== (edge === 'walk')) return;
  const ends = [];
  for (const a of [-HALF, HALF]) {
    let d = .24;
    if (walk) {
      const paved = s => coll.kindAt(...at(a, s)) === 2;
      if (paved(.28) || !paved(.66)) return;
      let lo = .28, hi = .66;
      for (let j = 0; j < 14; j++) {
        const mid = (lo + hi) / 2;
        if (paved(mid)) hi = mid; else lo = mid;
      }
      d = hi + .0001;
    }
    const h = ground(...at(a, d)) + .006;
    if (!(h < sill && sill - h < .18)) return;
    ends.push([d, h - sill]);
  }
  const [[p, a], [q, b]] = ends, bottom = low - sill - .055;
  if (Math.abs(p - q) > .12) return;
  // The middle of the threshold must meet the same footway as its ends.
  for (const t of [.25, .5, .75]) {
    const d = p + t * (q - p), s = HALF * (2 * t - 1);
    if (Math.abs(ground(...at(s, d)) - (sill + a + t * (b - a))) > .02) return;
  }
  return { x: u, y: sill, z: v, yaw: Math.atan2(nx, nz), h: 2.16, sill: sill - y,
    p, a, q, b, bottom, rx, rz };
}

export function apron(W, l, r, trim, stone, open, top, { p, a, q, b, bottom, sill, h }) {
  const m = (l + r) / 2, L = m - HALF, R = m + HALF;
  const A = sill + a, B = sill + b, Y = sill + bottom, T = sill + h + .023;
  const face = (pts, n) => W.quad(pts, n, stone, S.stone, pts.map(([x, y, z]) => [x, y + z]));
  const pitch = (A - B) / (R - L), k = Math.hypot(pitch, 1);
  face([[L, A, p], [R, B, q], [R, B, 0], [L, A, 0]], [pitch / k, 1 / k, 0]);
  face([[L, Y, p], [R, Y, q], [R, B, q], [L, A, p]], [0, 0, 1]);
  face([[L, Y, 0], [L, Y, p], [L, A, p], [L, A, 0]], [-1, 0, 0]);
  face([[R, Y, q], [R, Y, 0], [R, B, 0], [R, B, q]], [1, 0, 0]);
  // Level metal channel under the leaf, a deep reveal and a fixed transom.
  W.box(l, r, Math.min(A, B) - .01, sill - .004, 0, .1, trim, S.steel);
  W.box(l, r, sill, .012, 0, .006, trim, S.paint);
  W.box(l, r, T, T + .06, 0, .104, trim, S.steel);
  W.box(m - .017, m + .017, T + .06, top, 0, .059, trim, S.steel);
  if (!open) W.box(l, r, sill, T, 0, .04, trim, S.corrugated);
}

// A horizontal door sill above a sloping apron. Local forward runs along
// the wall so the solid uses the same crossfall as the visible stone.
export function aprons() {
  let owner, active = [], last = [];
  function clear() {
    for (const b of active) owner.remove(b);
    active = []; last = []; owner = null;
  }
  return {
    threshold,
    mount(list, coll) {
      if (owner === coll?.solids && list.length === last.length &&
          list.every((t, i) => Object.keys(t).every(k => last[i][k] === t[k]))) return;
      clear();
      if (!list.length) return;
      last = list; owner = solidsOf(coll);
      for (const { x, y, z, rx, rz, p, a, q, b, bottom } of list) {
        const part = { low: bottom, top: Math.max(a, b), see: true, rise: [-HALF, a, HALF, b],
          pts: [[-p, -HALF], [0, -HALF], [0, HALF], [-q, HALF]] };
        const body = owner.add([part], 'stairs');
        owner.move(body, x, y, z, rx, rz);
        active.push(body);
      }
    },
    dispose: clear,
  };
}
