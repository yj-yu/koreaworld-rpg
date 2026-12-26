// Kiln sites (yoji). Documented: name and place. Typical, by the name:
//   celadon, buncheong and white ware kilns: the excavated floor of a long climbing kiln, its low clay walls in chambers up the slope, under
//   an open protective shed, with a heap of sherds beside it; onggi kilns that still stand (gama): one long clay vault with a fire mouth
//   below, stoke holes along the side and a chimney above; tile kilns (wayo): a short vault half in the ground and grey tile sherds.
// The kiln runs up the slope, fire mouth at the lower end. Whether a site has a shed, and all sizes, are estimates.
// The wartime tunnels of Gama Oreum on Jeju carry "gama" in their name only: they get the mouth of a tunnel.
import { hash, mix, tint } from '../../nature/kit.js';
import { DARK, GRANITE, worn, BASALT } from '../stone.js';
import { grass, mound, skin, soil } from '../parts/mound.js';
import { rubble } from '../parts/masonry.js';
import { tunnel } from '../parts/rocks.js';
import { block, home } from '../parts/lay.js';
const { PI, cos, sin, max, min } = Math;

const CLAY = [.6, .42, .3], BURNT = [.42, .27, .2], SOOT = [.1, .08, .07], WOOD = [.4, .29, .2], TILE = [.4, .41, .42];
const WARES = [[.62, .7, .62], [.72, .71, .66], [.85, .85, .82], [.4, .26, .18]]; // celadon, buncheong, white ware, onggi

/** 'shed' (excavated, roofed), 'vault' (whole), 'tile' (short, half in the ground), 'open' (excavated, no roof) or 'tunnel'. */
export function formOf(name = '', seed = 0) {
  if (/동굴진지/.test(name)) return 'tunnel';
  if (/가마$|옹기/.test(name)) return 'vault';
  if (/와요|기와/.test(name)) return 'tile';
  return hash(seed, 1) < .68 ? 'shed' : 'open';
}

export const foot = ({ name, seed }) => ({ tunnel: [9, 7], tile: [5.5, 7] })[formOf(name, seed)] || [5.6, 11];

// Long vault from the fire mouth at z0 (front) up to z1, half width w, height h over the ground, swelling a little at every chamber.
function vault(S, at, z0, z1, w, h, chambers, col) {
  const n = chambers * 3, lines = [];
  for (let k = 0; k <= 8; k++) {
    const a = k / 8 * PI, side = cos(a); // from the right side over the top to the left
    lines.push(Array.from({ length: n + 1 }, (_, i) => {
      const z = z0 + (z1 - z0) * i / n, swell = .9 + .1 * sin(i % 3 / 3 * PI) * 1.4, g = at.ground(0, z), u = side * w * swell;
      return [u, k % 8 ? g + sin(a) ** .8 * h * swell : at.ground(u, z) - .4, z];
    }));
  }
  return skin(S, lines, [tint(col, .8), tint(col, .92), col, tint(col, 1.05), tint(col, 1.05), col, tint(col, .92), tint(col, .8)]);
}

// End wall of the vault with its mouth; facing 1 looks to the front, -1 up the slope.
function endWall(S, at, z, w, h, col, facing, mouth) {
  const g = at.ground(0, z), arch = (k, q) => Array.from({ length: 9 }, (_, i) => [cos(i / 8 * PI) * w * .9 * k, i % 8 ? g + sin(i / 8 * PI) ** .8 * h * .9 * k : g - .4, z + facing * q]);
  const fan = (P, c) => { for (let i = 1; i < 8; i++) facing > 0 ? S.tri(P[0], P[i], P[i + 1], c) : S.tri(P[0], P[i + 1], P[i], c); };
  fan(arch(1, 0), col);
  if (mouth) fan(arch(.52, .03), SOOT);
}

function* standing({ far, near, out, at, seed }) {
  const z0 = 4.4, z1 = -4, w = 1.25, h = 1.55, chambers = 5, col = mix(CLAY, BURNT, .4 * hash(seed, 2));
  home(far, at); home(near, at);
  vault(far, at, z0, z1, w, h, chambers, col);
  endWall(far, at, z0, w, h, tint(col, .85), 1, true);
  endWall(far, at, z1, w, h, tint(col, .85), -1, false);
  yield;
  const g = at.ground(0, z1 - .5); // chimney
  far.box(0, g - .4, z1 - .45, 1.15, 2.7, 1, tint(BURNT, 1.1), { taper: .7, top: SOOT });
  for (let i = 0; i < chambers; i++) { // stoke holes, sooty round the edge
    const z = z0 + (z1 - z0) * (i + .5) / chambers, y = at.ground(0, z);
    for (const e of [-1, 1]) near.box(e * w * .96, y + .5, z, .16, .32, .3, SOOT);
    block(out, at, 0, z, 1.05, h);
  }
  yield;
  for (let i = 0; i < 26; i++) { // split fire wood stacked by the mouth
    const row = i % 7, y = at.ground(2.1, 3.4) + .05 + (i / 7 | 0) * .17;
    near.bar([1.75, y, 2.5 + row * .2], [2.75, y, 2.5 + row * .2], .08, .08, 4, tint(WOOD, .9 + .4 * hash(seed, i, 3)), 2);
  }
  jars(near, at, seed);
}

function jars(S, at, seed) {
  for (let i = 0; i < 4; i++) {
    const u = -2 - .75 * (i & 1), v = 3.6 - i * .72, k = .7 + .3 * hash(seed, i, 6), g = at.ground(u, v);
    const profile = [[.18, -.15], [.22, .02], [.36, .4], [.33, .68], [.22, .78], [.27, .84]].map(([r, y]) => [r * k, g + y * k]);
    for (let b = 0; b + 1 < profile.length; b++) ringBand(S, u, v, profile[b], profile[b + 1], tint(WARES[3], b === 4 ? 1.2 : 1));
    ringBand(S, u, v, profile[5], [0, profile[5][1] - .03], SOOT);
  }
}

function ringBand(S, u, v, [r0, y0], [r1, y1], col, n = 7) {
  const p = (r, y, i) => [u + sin(i / n * 2 * PI) * r, y, v + cos(i / n * 2 * PI) * r];
  for (let i = 0; i < n; i++) {
    S.tri(p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), col);
    if (r1) S.tri(p(r0, y0, i), p(r1, y1, i + 1), p(r1, y1, i), col);
  }
}

// What a dig leaves to see: two low burnt walls up the slope, cross walls between the chambers, a red floor.
function* floor({ far, near, at, seed }, z0, z1, w) {
  home(far, at); home(near, at);
  const n = 7, z = i => z0 + (z1 - z0) * i / n;
  for (let i = 0; i < n; i++) {
    const a = z(i), b = z(i + 1), mid = (a + b) / 2, g = u => min(at.ground(u, a), at.ground(u, b)), top = u => at.ground(u, mid);
    for (const e of [-1, 1]) {
      const h = .34 + .4 * hash(seed, i, 3 + e);
      far.box(e * w, g(e * w) - .35, mid, .34, top(e * w) - g(e * w) + .35 + h, a - b + .02, worn(CLAY, seed, i * 3 + e), { taper: .92, top: BURNT });
    }
    far.box(0, g(0) - .35, mid, w * 2 - .3, top(0) - g(0) + .35 + .09, a - b, worn(BURNT, seed, i), {});
    if (i) for (const u of [-.62, 0, .62]) near.box(u * w, at.ground(0, a) - .1, a, .26, .42 + .2 * hash(seed, i, 7), .26, worn(CLAY, seed, i + 40));
  }
  yield;
  const front = z0 + .12;
  for (const e of [-1, 1]) far.box(e * w * .62, at.ground(e * w * .6, front) - .4, front, w * .6, 1.05, .4, worn(DARK, seed, 60 + e), { taper: .9 });
}

// Open gable roof on posts that climbs with the kiln in one plane.
function* shed({ far, at, out, seed }, z0, z1, w) {
  const wide = w + 1.05, y0 = at.ground(0, z0), y1 = at.ground(0, z1), eave = 2.25, ridge = 3.25, tin = hash(seed, 5) < .5 ? [.42, .36, .31] : [.36, .42, .42];
  const lift = max(0, ...[-1, 0, 1].flatMap(i => [-.5, 0, .5].map(t => { const z = (z0 + z1) / 2 + t * (z0 - z1); return at.ground(i * wide, z) - (y0 + (y1 - y0) * (z0 - z) / (z0 - z1)) - .3; })));
  const y = z => y0 + (y1 - y0) * (z0 - z) / (z0 - z1) + lift, a = z0 + .7, b = z1 - .7, r = wide + .45;
  home(far, at);
  for (const e of [-1, 1]) {
    const low = z => [e * r, y(z) + eave - .1, z], high = z => [0, y(z) + ridge, z], q = [low(a), low(b), high(b), high(a)], under = q.map(p => [p[0], p[1] - .1, p[2]]);
    if (e > 0) { far.quad(q[0], q[1], q[2], q[3], tin); far.quad(under[3], under[2], under[1], under[0], WOOD); } else { far.quad(q[3], q[2], q[1], q[0], tin); far.quad(under[0], under[1], under[2], under[3], WOOD); }
    far.bar([e * wide, y(a) + eave - .12, a - .3], [e * wide, y(b) + eave - .12, b + .3], .1, .1, 4, tint(WOOD, .9), 2);
    for (let i = 0; i < 4; i++) {
      const z = z0 + (z1 - z0) * i / 3, g = at.ground(e * wide, z);
      far.bar([e * wide, g - .4, z], [e * wide, y(z) + eave + .02, z], .1, .09, 6, WOOD);
      block(out, at, e * wide, z, .15, 2.2);
    }
  }
  for (const z of [z0, z1]) { // tie beam and king post of the two gables
    far.bar([-wide, y(z) + eave, z], [wide, y(z) + eave, z], .09, .09, 4, WOOD);
    far.bar([0, y(z) + eave, z], [0, y(z) + ridge - .1, z], .08, .08, 4, WOOD);
  }
  yield;
}

// A low heap of sherds beside the kiln, with pieces of the ware that was made there.
function sherds({ far, near, at, env, seed }, u, v, ware) {
  home(far, at); home(near, at);
  mound(far, at, { cx: u, cz: v, rx: .95, rz: 1.5, h: .42, col: soil(env, seed), sides: 10, rings: 3, full: .95 });
  const g = at.ground(u, v);
  for (let i = 0; i < 46; i++) {
    const a = hash(seed, i, 11) * 2 * PI, q = Math.sqrt(hash(seed, i, 12)) * .95, x = u + sin(a) * q * .95, z = v + cos(a) * q * 1.5, y = g + (at.ground(x, z) - g) * q * q + .42 * (1 - q * q) + .03;
    const k = .08 + .1 * hash(seed, i, 13), t = hash(seed, i, 14) * 6, p = b => [x + sin(t + b) * k, y + .03 + cos(t * 3 + b) * k * .35, z + cos(t + b) * k], c = tint(ware, .75 + .4 * hash(seed, i, 15));
    near.tri(p(0), p(2.1), p(4.2), c);
    if (i % 2) near.tri(p(.9), p(3), p(5.1), tint(c, .9));
  }
}

function* tileKiln(site) {
  const { far, near, out, at, env, seed } = site, col = soil(env, seed);
  home(far, at); home(near, at);
  mound(far, at, { cz: -.9, rx: 2.1, rz: 2.7, h: 1.35, col: grass(env, seed), sides: 18, full: .7 });
  yield;
  vault(far, at, 2.3, -.2, 1, 1.25, 2, mix(CLAY, col, .4));
  endWall(far, at, 2.3, 1, 1.25, CLAY, 1, true);
  for (const e of [-1, 1]) far.box(e * 1.25, at.ground(e * 1.25, 2.4) - .4, 2.4, .7, 1.25, .5, worn(GRANITE, seed, e), { taper: .85 });
  block(out, at, 0, .9, 1.1, 1.2); block(out, at, 0, -1, 1.6, 1.2);
  yield;
  sherds(site, 2, 1.9, TILE);
  rubble(near, at, -1.8, 2.6, 5, .8, DARK, seed, .2);
}

export function* make(site) {
  const { seed, name = '', env, far, at, out } = site, form = formOf(name, seed), z0 = 4.1, z1 = -4.1, w = .95;
  if (form === 'tunnel') { tunnel(far, at, seed, grass(env, seed), BASALT); block(out, at, 0, -1.6, 2.6, 2.6); return; }
  if (form === 'vault') { yield* standing(site); return; }
  if (form === 'tile') { yield* tileKiln(site); return; }
  yield* floor(site, z0, z1, w);
  if (form === 'shed') yield* shed(site, z0, z1, w);
  const ware = /강진|유천리|진서리/.test(name) ? WARES[0] : /충효동|학봉리|운대리/.test(name) ? WARES[1] : /법기리|시비산동/.test(name) ? WARES[2] : WARES[Math.floor(hash(seed, 8) * 3)];
  sherds(site, form === 'shed' ? 2.75 : 2.1, 2.4, ware);
  yield;
  if (form === 'open') sherds({ ...site, seed: seed + 1 }, -2.1, .4, ware);
}
