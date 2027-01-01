// The rock a mainland waterfall drops from, as numbers without three.js: a crag that grows out of the slope, with ledges where the fall has steps, and boulders at its foot. The terrain
// smears a cliff out over tens of metres, so the crag stands in front of it and runs into the ground to both sides.
// ESTIMATED: shape, blocks and colours of the stone.
import { frame, profile } from './falls-site.js';
import { hash } from './kit.js';

const { abs, floor, max, min, PI, cos, sin } = Math;
export const COLS = 26;
const SHELF = 4; // rows on top
const FACE = 18; // rows down the wall

/** Stone by kind: two colours in linear light, metres of a layer or 0 */
export const STONES = {
  granite: [[.30, .285, .255], [.21, .20, .185], 0],
  gneiss: [[.20, .19, .17], [.13, .125, .115], 0],
  lava: [[.115, .10, .085], [.17, .145, .11], 5],
  red: [[.27, .125, .075], [.19, .095, .065], 2.4],
};
const SOIL = [.115, .095, .055];
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/**
 * The surface of the crag. site: locate(), made: build(). H: height of the ground.
 * { at(c, t): [x, y, z] on the wall c metres to the left at a share t of the drop, top(c), foot(c), reach(c) }
 */
export function wall(site, made, fall, H) {
  const place = frame(site);
  const lean = profile(fall.steps, made.height);
  const reach = c => made.wall * (1 - min(1, abs(c) / made.half) ** 1.7);
  // the edge stays level over the water and goes down with the slope to both sides; where the ground is higher it runs into the ground
  const top = c => {
    const level = made.top + (abs(c) < fall.w * .7 ? -.5 : (hash(floor(c / 4 + 60), 3, 61) * .04 + .01) * made.height);
    const far = min(1, abs(c) / made.half);
    const ground = min(level, H(...place(reach(c) * .4, c)) + .4);
    const t = far * far * (3 - 2 * far);
    return level + (ground - level) * t;
  };
  const foot = c => {
    const s = reach(c) + lean(1);
    const y = H(...place(s, c));
    return min(top(c) - .4, y - .8);
  };
  const cache = new Map();
  const line = c => {
    if (!cache.has(c)) cache.set(c, { s: reach(c), hi: top(c), lo: foot(c) });
    return cache.get(c);
  };
  return {
    place, lean, reach, top, foot,
    at(c, t, out = 0) {
      const { s, hi, lo } = line(c);
      const [x, z] = place(s + lean(t) * min(1, s / max(1, made.wall) + .25) + out, c);
      return [x, hi + (lo - hi) * t, z];
    },
  };
}

/** The crag as triangles: { P, C } round the lip. ox, oz: the point all is measured from */
export function crag(site, made, fall, H, ox, oz) {
  const w = wall(site, made, fall, H);
  const [light, dark, layer] = STONES[fall.rock];
  const wide = made.half * 1.12;
  const grid = [];
  const rough = min(1.7, .35 + made.height * .03);
  for (let i = 0; i <= COLS; i++) {
    // columns lie closer together near the water
    const q = i / COLS * 2 - 1;
    const c = wide * Math.sign(q) * abs(q) ** 1.35;
    const wet = max(0, 1 - max(0, abs(c) - fall.w * .6) / (fall.w * 1.6));
    const column = [];
    for (let r = 0; r < SHELF; r++) {
      const s = -8 + (w.reach(c) + 8) * (r / SHELF);
      const [x, z] = w.place(s, c);
      const ground = H(x, z);
      // the top of the crag leaves the slope gently. A bridge overhead is no ground
      const y = r === 0 ? min(ground - 1.5, made.top + 1) : min(w.top(c), max(ground - .6, w.top(c)) - (r < 2 ? .5 : 0));
      column.push([[x, y, z], mix(SOIL, dark, .25 + .5 * hash(i, r, 62))]);
    }
    for (let r = 0; r <= FACE; r++) {
      const t = r / FACE;
      const y = t * made.height;
      const cell = hash(floor(c / 3.1 + 80), floor(y / 3.7), 63);
      const out = r === 0 ? 0 : (cell - .5) * 2 * rough * (1 - .75 * wet);
      const [x, , z] = w.at(c, t, out);
      const [, h] = w.at(c, t);
      let col = mix(light, dark, .65 * cell + .35 * hash(i, r, 64));
      if (layer) col = mix(col, dark, floor((h + 1.3 * hash(i, 1, 65)) / layer) % 2 ? .75 : 0);
      col = mix(col, col.map(v => v * .42), wet); // wet stone is dark
      column.push([[x, h, z], col]);
    }
    grid.push(column);
  }
  const P = [];
  const C = [];
  const put = ([p, c]) => {
    P.push(p[0] - ox, p[1], p[2] - oz);
    C.push(...c);
  };
  for (let i = 0; i < COLS; i++) {
    for (let r = 0; r < grid[0].length - 1; r++) {
      const [a, b, c, d] = [grid[i][r], grid[i][r + 1], grid[i + 1][r + 1], grid[i + 1][r]];
      // the shorter way across a quad follows the blocks better
      for (const e of (i + r) % 2 ? [a, b, d, b, c, d] : [a, b, c, a, c, d]) put(e);
    }
  }
  boulders(w, made, fall, H, put, light, dark);
  return { P, C, wall: w };
}

/** Fallen blocks round the pool, open towards the stream */
function boulders(w, made, fall, H, put, light, dark) {
  const r = pool(made);
  const s = w.reach(0) + w.lean(1) + r * .55;
  for (let k = 0; k < 12; k++) {
    const a = PI * (.12 + .76 * (k % 6) / 5) * (k < 6 ? 1 : -1);
    const size = .5 + 1.3 * hash(k, 2, 66) + made.height * .008;
    const far = r + size * .4 + 2.5 * hash(k, 3, 66) * (k % 2);
    const [x, z] = w.place(s - cos(a) * far * .9, sin(a) * far);
    const y = H(x, z);
    const col = mix(light, dark, hash(k, 4, 66));
    const n = 5;
    const ring = Array.from({ length: n }, (_, i) => {
      const b = i * 2 * PI / n + k;
      const q = size * (.75 + .5 * hash(k, i, 67));
      return [x + cos(b) * q, y - .3, z + sin(b) * q];
    });
    const lid = [x + size * .2, y + size * (.7 + .4 * hash(k, 5, 66)), z];
    ring.forEach((p, i) => {
      const e = ring[(i + 1) % n];
      const up = q => [q[0] * .7 + lid[0] * .3, y + size * .5, q[2] * .7 + lid[2] * .3];
      const shade = col.map(v => v * (.8 + .4 * hash(k, i, 68)));
      for (const tri of [[p, up(p), e], [e, up(p), up(e)], [up(p), lid, up(e)]]) tri.forEach(q => put([q, shade]));
    });
  }
}
/** Radius of the pool */
export const pool = made => min(9, 2.6 + made.height * .10);
