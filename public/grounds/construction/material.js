// What lies about on a site: bars, formwork, piles, pipes and heaps of earth.
// Bars are deformed bars of KS D 3504, sold in lengths of 8 m; high strength concrete piles (PHC, KS F 4306) of 500 mm are up to 15 m long, here 12; drain pipes of
// concrete come 2.5 m long. Rule: material that makes dust is covered when it lies for more than a day (Clean Air Conservation Act, table 14), so most heaps have
// a net over them. ESTIMATED: numbers, colours, how the stacks are laid.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { CONCRETE, DAMP, DARK, EARTH, ORANGE, PLY, RUST, STEEL, block, seat, stand } from './parts.js';

const COVERS = [[.2, .3, .24], [.17, .18, .19], [.26, .33, .36]]; // nets over heaps
const SHEETS = [[.84, .85, .84], [.3, .42, .62]]; // look 16 and 17: woven sheets, white or blue, over the large heaps of Seoul's zones
const SLOPE = 18;     // look of a cut slope under blue sheets: strips side by side, held down by sandbags
const BLUES = [[.13, .33, .6], [.17, .25, .5], [.1, .15, .32]];
const BAR = 8;

/** Two sleepers under a stack */
const sleepers = (S, long, wide, drop) => { for (const e of [-1, 1]) S.box(e * long * .3, -drop, 0, .16, drop + .14, wide, PLY); };

/** Bundles of bars under a tag, some with their ends rusted more than others */
export function* rebar(site, f, env, out) {
  const at = seat(site, f, env, BAR, 2.4, 1);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y);
  sleepers(far, BAR, 2.4, at.drop);
  for (let i = 0; i < 4; i++) {
    const [z, high] = [-.9 + .6 * i, .2 + .18 * hash(site.look, i, 72)];
    const col = mix(RUST, STEEL, .5 * hash(site.look, i, 73));
    far.box(0, .14, z, BAR, high, .42, col, { top: tint(col, 1.1) });
    for (let k = 0; k < 9; k++) near.bar([-BAR / 2 - .15 * hash(i, k, 74), .2 + high * (k % 3) / 3, z - .15 + .15 * Math.floor(k / 3)], [BAR / 2 + .2 * hash(i, k, 75), .2 + high * (k % 3) / 3, z - .15 + .15 * Math.floor(k / 3)], .02, .02, 3, tint(col, .8), 2);
    for (const x of [-2.5, 0, 2.5]) near.box(x, .13, z, .04, high + .03, .45, DARK);
    yield;
  }
  block(out, f, 0, 0, BAR, 2.4, at.y + .5);
}

/** Panels of formwork on edge and flat, props in a cage */
export function* forms(site, f, env, out) {
  const at = seat(site, f, env, 6.2, 2.8, 1);
  if (!at) return;
  const { far, near } = out;
  stand(out, site, at.y);
  for (let i = 0; i < 3; i++) {
    const [x, high] = [-2.3 + 1.7 * i, .7 + .9 * hash(site.look, i, 76)];
    far.box(x, -at.drop, 0, 1.25, at.drop + .12, 2.4, PLY);
    far.box(x, .12, 0, 1.2, high, 2.4, mix(PLY, STEEL, .3 * i), { top: tint(PLY, 1.15) });
    for (let y = .2; y < high; y += .13) near.box(x, y, 0, 1.23, .03, 2.43, tint(PLY, .6));
    yield;
  }
  far.box(2.7, -at.drop, 0, 1, at.drop + .9, 2.4, tint(ORANGE, .8), { top: STEEL });
  for (let i = 0; i < 12; i++) near.bar([2.3 + .16 * (i % 6), .92 + .1 * (i > 5), -1.6], [2.3 + .16 * (i % 6), .92 + .1 * (i > 5), 1.6], .035, .035, 4, tint(ORANGE, .9), 2);
  block(out, f, .2, 0, 6.2, 2.4, at.y + 1.1);
}

/** Round things on their side in layers, along u: long metres, radius r, n in the lowest layer */
function* rolls({ far, near }, long, r, n, layers, col, hollow) {
  for (let j = 0; j < layers; j++) {
    for (let i = 0; i < n - j; i++) {
      const [y, z] = [.14 + r + j * r * 1.73, (i - (n - j - 1) / 2) * 2 * r];
      const shade = tint(col, .9 + .16 * hash(i, j, 77));
      far.bar([-long / 2, y, z], [long / 2, y, z], r, r, 8, shade, 2);
      for (const e of [-1, 1]) near.bar([e * (long / 2 + .005), y, z], [e * (long / 2 + .02), y, z], r * hollow, r * hollow, 8, DARK, 2);
      yield;
    }
  }
}

export function* piles(site, f, env, out) {
  const at = seat(site, f, env, 12, 3, 1);
  if (!at) return;
  stand(out, site, at.y);
  sleepers(out.far, 12, 3, at.drop);
  yield* rolls(out, 12, .25, 5, 3, CONCRETE, .62);
  block(out, f, 0, 0, 12, 2.6, at.y + 1.4);
}

export function* pipes(site, f, env, out) {
  const at = seat(site, f, env, 6, 3, 1);
  if (!at) return;
  stand(out, site, at.y);
  sleepers(out.far, 5, 3, at.drop);
  yield* rolls(out, 2.5, .5, 3, 2, tint(CONCRETE, .94), .8);
  block(out, f, 0, 0, 2.6, 3, at.y + 1.9);
}

/** A heap of dug earth, two thirds of them under a net held down by bags. It follows the ground */
/** Sheets laid down a cut slope, a little above the ground, so that rain does not wash it out. People walk over them */
function* slope(site, f, { far, near }) {
  const { long, wide, high } = site;
  const [n, m] = [Math.max(2, Math.round(long / 3.6)), Math.max(2, Math.round(wide / 3))];
  const own = Math.round(site.x * 7 + site.z * 3);
  const base = BLUES[Math.floor(hash(own, 1, 84) * 3)];
  const [du, dv] = [long / n / 2, wide / m / 2];
  const lie = (u, v) => Math.max(...[[0, 0], [du, 0], [-du, 0], [0, dv], [0, -dv]].map(([a, b]) => f.ground(u + a, v + b)));
  const rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => {
    const edge = !i || !j || i === n || j === m;
    const [u, v] = [(i / n - .5) * long + (edge && i % n === 0 ? .5 * (hash(own + j, 2, 85) - .5) : 0), (j / m - .5) * wide + (edge && j % m === 0 ? .9 * (hash(own + i, j, 86) - .5) : 0)];
    return [u, edge ? f.ground(u, v) + .04 : lie(u, v) + high * (.7 + .6 * hash(own + i, j, 87)), v];
  }));
  f.zero(far);
  sheet(far, rows, i => tint(base, .86 + .3 * hash(own + i, 3, 88)));
  yield;
  for (let i = 0; i <= n; i++) for (let j = i % 2; j <= m; j += 2) {
    const [u, y, v] = rows[i][j];
    f.put(near, u, v, 6.28 * hash(own + i, j, 89)).rock(0, y - f.ground(u, v) + .06, 0, .3, .13, .2, [.62, .61, .56], { seed: i + j, rough: .1, sides: 6, rows: 2, smooth: true });
  }
}

export function* heap(site, f, env, out) {
  if (env.cover(site.x, site.z) === 3) return;
  if (site.look === SLOPE) return yield* slope(site, f, out);
  const { far, near } = out;
  const { long, wide, high, look } = site;
  const covered = look >= 16 || look % 3 > 0;
  const base = look >= 16 ? SHEETS[look - 16] : covered ? COVERS[look % COVERS.length] : mix(EARTH, DAMP, hash(look, 1, 78));
  const [n, m] = [10, 4];
  const rows = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n }, (_, i) => {
    const [t, k] = [2 * Math.PI * i / n, 1 - j / m];
    const r = k * (1 + .14 * (hash(look + i, 2, 79) - .5));
    const [u, v] = [Math.cos(t) * long / 2 * r, Math.sin(t) * wide / 2 * r];
    const up = j ? high * (1 - k ** 1.4) * (.9 + .2 * hash(look + i, j, 80)) : -.12;
    return j === m ? [0, f.ground(0, 0) + high, 0] : [u, f.ground(u, v) + up, v];
  }));
  f.zero(far);
  sheet(far, rows, (i, j) => tint(base, .93 + .14 * hash(look + i, j, 81)), { closed: true });
  yield;
  for (let i = 0; covered && i < 9; i++) {
    const t = 2 * Math.PI * i / 9;
    const [u, v] = [Math.cos(t) * long * .46, Math.sin(t) * wide * .46];
    f.put(near, u, v, t).rock(0, .1, 0, .28, .14, .2, [.6, .59, .53], { seed: i + look, rough: .1, sides: 6, rows: 2, smooth: true });
  }
  if (!covered) for (let i = 0; i < 8; i++) {
    const [t, r] = [6.28 * hash(look, i, 82), .47 + .05 * hash(look, i, 83)];
    f.put(near, Math.cos(t) * long * r, Math.sin(t) * wide * r).rock(0, .05, 0, .2, .14, .18, tint(base, .9), { seed: i, sides: 5, rows: 2 });
  }
  const around = [[0, 0], [.22, 0], [-.22, 0]];
  for (const [a, b] of around) f.solid(out, a * long, b * wide, wide * .24, high * .8);
}
