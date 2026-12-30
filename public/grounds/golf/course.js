// What stands and lies on a golf course besides the turf painted into the ground: greens with their pin, tees, bunkers, still water, distance stakes.
// MEASURED (OpenStreetMap through Overture, ODbL): the outlines, the number of a hole where the map has it.
// Rules of Golf (R&A, USGA): a hole is 108 mm wide; the Committee Procedures advise flagsticks of 7 feet (2.13 m) at least.
// ESTIMATED: where the hole is cut, height of tees and lips, distance and colours of tee markers, the stakes at 100 and 150 m and their colours, water that lies level with its banks.
import { mix, tint } from '../../nature/kit.js';
import { straw, turf } from '../../countryside/hill/seasons.js';
import { LIFT, arc } from '../drape.js';
import { EDGE } from './format.js';
import { band, dense, grow, lay, soften } from './surface.js';

const BENT = [.37, .49, .26];       // bent grass of the greens: it keeps its green in winter, duller than in summer
const DORMANT = [.46, .5, .33];
const COLLAR = .9;                  // metres of longer grass round a green
const SAND = [.86, .81, .68];
const WATER = [.16, .26, .27];
const EARTH = [.45, .4, .28];
const WHITE = [.95, .95, .93];
const INK = [.1, .16, .12];
const RED = [.82, .12, .1];
const YELLOW = [.92, .76, .12];
const MARKERS = [[.12, .27, .68], WHITE, RED]; // back, middle and front tees
const STAKES = { 100: RED, 150: YELLOW };

export const HOLE = .054;  // metres, half its width
export const STICK = 2.2;
export const TEE = .22;    // metres a tee is raised
const LIP = .24;
const LEVEL = .5;          // metres the ground under still water may differ

const over = (f, lift) => (u, v) => f.ground(u, v) + lift;

export function* green(site, f, env, { far, near }) {
  const edge = soften(site.P);
  const grass = mix(BENT, DORMANT, straw(env.day));
  lay(far, f, edge, LIFT, grass, 180);
  yield;
  band(far, f, dense(edge, 12), [[COLLAR, over(f, -.02)], [0, over(f, LIFT)]], mix(grass, turf(env.day), .55));
  const [u, v] = site.pin;
  f.put(near, u, v, 0, LIFT).mark(1).slab(arc(0, 0, HOLE, 0, undefined, 8), 0, .012, [.05, .05, .05]).mark();
  f.put(far, u, v, 0, LIFT).bar([0, -.1, 0], [0, STICK, 0], .02, .016, 4, WHITE, 1);
  const cloth = [[0, STICK - .04, 0], [0, STICK - .42, 0], [.5, STICK - .23, .08]];
  far.mark(0, 0, p => p[0] * 1.2).tri(...cloth, RED).tri(cloth[0], cloth[2], cloth[1], RED).mark();
}

function board(site, f, out, across) {
  const [u, v] = site.P.reduce((a, b) => (b[0] * across[0] + b[1] * across[1] > a[0] * across[0] + a[1] * across[1] ? b : a));
  const at = [u - across[0] * .5, v - across[1] * .5];
  const face = site.dir + Math.PI; // read by who comes from behind
  f.put(out.far, ...at, face, TEE).box(0, 0, 0, .7, .75, .08, [.16, .32, .22]);
  const [x, z] = f.world(...at);
  const [nx, nz] = [Math.sin(face), Math.cos(face)];
  out.text(String(site.hole), x + nx * .045, z + nz * .045, nx, nz, .25, f.ground(...at) + TEE + .2, .4, WHITE);
  f.solid(out, ...at, .35, 1);
}

export function* tee(site, f, env, out) {
  const grass = tint(turf(env.day), 1.06);
  const step = lay(out.far, f, site.P, TEE, grass, 80);
  band(out.far, f, dense(site.P, Math.max(step, 8)), [[0, over(f, TEE)], [EDGE.tee, over(f, -.03)]], tint(grass, .86));
  yield;
  if (!site.half) return;
  const across = [Math.cos(site.dir), -Math.sin(site.dir)];
  for (const s of [-1, 1]) {
    f.put(out.near, across[0] * site.half * s, across[1] * site.half * s, 0, TEE).rock(0, .07, 0, .09, .09, .09, MARKERS[site.colour], { rough: 0, sunk: 0, sides: 6, rows: 2, smooth: true });
  }
  if (site.hole) board(site, f, out, across);
}

export function* bunker(site, f, env, { far }) {
  const outline = soften(site.P);
  const edge = dense(outline, 10);
  band(far, f, edge, [[EDGE.bunker, over(f, -.03)], [.15, over(f, LIP)], [-.25, over(f, .04)]], tint(turf(env.day), .97));
  yield;
  lay(far, f, grow(outline, -.15), LIFT, SAND, 50);
}

/** Only where the game has no water of its own and the ground is level: the map tiles bring most ponds */
export function* water(site, f, env, { far }) {
  const all = [[0, 0], ...dense(site.P, 10)];
  const heights = all.map(p => f.ground(...p));
  const top = Math.max(...heights);
  if (top - Math.min(...heights) > LEVEL || all.some(p => env.cover(...f.world(...p)) === 3)) return;
  const still = { ...f, ground: () => top };
  lay(far, still, site.P, .06, WATER, 120);
  yield;
  band(far, f, dense(site.P, 10), [[0, () => top + .06], [EDGE.water, over(f, -.05)]], mix(EARTH, turf(env.day), .5));
}

/** A post at the edge of the fairway with its distance to the middle of the green */
export function* stake(site, f, env, out) {
  const colour = STAKES[site.metres];
  f.put(out.far, 0, 0, site.dir).box(0, -.2, 0, .14, .95, .1, WHITE).box(0, .75, 0, .145, .16, .105, colour);
  const [nx, nz] = [Math.sin(site.dir), Math.cos(site.dir)];
  out.text(String(site.metres), site.x + nx * .055, site.z + nz * .055, nx, nz, .06, f.ground(0, 0) + .5, .12, INK);
  f.solid(out, 0, 0, .1, .9);
}
