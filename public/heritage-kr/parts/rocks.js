// What nature or war cut into a slope: a shelf of bedded rock with footprints of dinosaurs, and the mouth of a tunnel dug in wartime.
import { hash, tint } from '../../nature/kit.js';
import { worn } from '../stone.js';
import { mound } from './mound.js';
import { home, put } from './lay.js';
const { PI, cos, sin } = Math;

const SHALE = [.5, .48, .45], DARK = [.1, .09, .08];

/** Three flat beds of shale, one on the other, with a line of three toed prints across the uppermost. */
export function fossilBed(far, near, at, seed) {
  const plan = (k, i, n) => {
    const a = i / n * 2 * PI, q = k * (.85 + .3 * hash(seed, i, 31));
    return [sin(a) * q * 1.35, cos(a) * q];
  };
  const top = Math.max(at.ground(0, 0), at.ground(0, -2), at.ground(0, 2)) + .3;
  home(far, at); home(near, at);
  for (const [k, r] of [3.6, 2.9, 2.3].entries()) {
    const outline = Array.from({ length: 11 }, (_, i) => plan(r, i + k * 3, 11)), y = top - .24 + k * .12;
    const low = Math.min(...outline.map(p => at.ground(...p))) - .35;
    far.slab(outline, low, y, worn(SHALE, seed, k), { top: tint(SHALE, 1.02 + k * .06) });
  }
  for (let i = 0; i < 6; i++) print(near, -2.3 + i * .85, (i % 2 ? .28 : -.28) + (hash(seed, i, 32) - .5) * .2, top + .012, PI / 2);
}

function print(S, u, v, y, yaw) {
  const p = (side, ahead) => [u + cos(yaw) * side + sin(yaw) * ahead, y, v - sin(yaw) * side + cos(yaw) * ahead];
  for (const a of [-.65, 0, .65]) S.tri(p(.09, 0), p(-.09, 0), p(sin(a) * .4, cos(a) * .4), tint(SHALE, .5));
  S.tri(p(-.09, 0), p(.09, 0), p(0, -.14), tint(SHALE, .5));
}

/** A grown over bank with a rough black opening, as the tunnels of the last war on Jeju show today. */
export function tunnel(far, at, seed, turf, stone) {
  home(far, at);
  mound(far, at, { cz: -1.6, rx: 4.2, rz: 3, h: 2.9, col: turf, sides: 16, full: .6 });
  put(far, at, 0, 1.15);
  const edge = Array.from({ length: 8 }, (_, i) => {
    const a = i / 7 * PI;
    return [-cos(a) * .85, i % 7 ? .7 + sin(a) * 1.05 : -.4];
  });
  for (let i = 1; i < 7; i++) far.tri([edge[0][0], edge[0][1], .3], [edge[i + 1][0], edge[i + 1][1], .3], [edge[i][0], edge[i][1], .3], DARK);
  for (let i = 0; i < 8; i++) far.rock(edge[i][0] * 1.25, i % 7 ? edge[i][1] : .1, -.15, .42, .36, .95, worn(stone, seed, i), { seed: seed % 89 + i, sides: 6, rows: 2, sunk: .5 });
}
