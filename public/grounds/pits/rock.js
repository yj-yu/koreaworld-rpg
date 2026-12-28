// A square of a quarry's rock face: the slope of the ground cut into benches. The squares lie on one grid and their benches on one set of levels, so that those
// side by side join without a seam.
//   MEASURED: where the ground is steep and bare. ESTIMATED: the benches. The rules allow up to 15 m from one to the next with a level strip of 5 m or more
//   (산지관리법 시행규칙 별표 6, for slopes to be restored); the heights of the ground are too coarse to show which it is, 10 m is taken.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { CELL, ROUND } from './format.js';

export const BENCH = 10;  // metres from bench to bench
const RISE = .3;          // share of the slope on which a bench rises, the rest of it is level
const CUTS = 6;           // pieces of a side
const LEAST = .15;        // metres of rock over the ground at least
const ROUGH = .7;         // metres its points stand out or back
const ROCK = [[.6, .58, .54], [.56, .53, .49], [.62, .57, .5], [.53, .53, .53]];
const DUST = [.66, .62, .55];

/** Height of the rock over a place where the ground is h: never below it, up to (1 - RISE) of a bench above */
export function benched(h) {
  const q = h / BENCH;
  const n = Math.floor(q);
  return (n + Math.min(1, (q - n) / RISE)) * BENCH;
}

/** Whether a point (i, j) of the grid of a square lies on its rim beside a square without a face */
export function atRim(i, j, open) {
  const [a, b] = [i, j].map(v => (v === 0 ? -1 : v === CUTS ? 1 : 0));
  const bit = (x, y) => open >> ROUND.findIndex(p => p[0] === x && p[1] === y) & 1;
  return !!((a && bit(a, 0)) || (b && bit(0, b)) || (a && b && bit(a, b)));
}

export function* face(site, f, env, out) {
  const { look, open } = site;
  const S = out.far;
  let most = 0;
  const rows = [];
  for (let j = 0; j <= CUTS; j++) {
    rows.push(Array.from({ length: CUTS + 1 }, (_, i) => {
      const [u, v] = [(i / CUTS - .5) * CELL, (j / CUTS - .5) * CELL];
      const [x, z] = [site.x + u, site.z + v];
      const h = env.H(x, z);
      if (atRim(i, j, open)) return [u, h - .3, v];
      const jut = hash(Math.round(x), Math.round(z), 21) * ROUGH;
      const up = Math.max(LEAST, benched(h) - h);
      most = Math.max(most, up);
      return [u, h + up + jut, v];
    }));
    if (j % 3 === 2) yield;
  }
  const bare = ROCK[look % ROCK.length];
  S.at(site.x, 0, site.z, 0);
  sheet(S, rows, (j, i) => {
    const y = [rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]].map(p => p[1]);
    const steep = Math.min(1, (Math.max(...y) - Math.min(...y)) / (CELL / CUTS) / 1.4);
    return tint(mix(DUST, bare, steep), .84 + .24 * hash(Math.round(site.x) + i, Math.round(site.z) + j, 22));
  }, { flat: true });
  yield;
  // stones that have come down lie on the level parts
  for (let k = 0; k < 7; k++) {
    const [i, j] = [23, 24].map(q => Math.floor(hash(site.seed, k, q) * CUTS));
    const y = [rows[j][i], rows[j + 1][i], rows[j][i + 1], rows[j + 1][i + 1]].map(p => p[1]);
    if (Math.max(...y) - Math.min(...y) > 1.4) continue;
    const s = .25 + .45 * hash(site.seed, k, 25);
    out.near.at(site.x, 0, site.z, 0).rock(rows[j][i][0] + CELL / CUTS / 2, y.reduce((a, b) => a + b) / 4, rows[j][i][2] + CELL / CUTS / 2, s, s * .7, s * .85, tint(bare, .95), { seed: k + site.look, sides: 6, rows: 2, rough: .4 });
  }
  if (most > .8) for (const a of [-1, 1]) for (const b of [-1, 1]) out.solid(site.x + a * CELL / 4, site.z + b * CELL / 4, CELL / 4 - .4, env.H(site.x + a * CELL / 4, site.z + b * CELL / 4) + most);
}
