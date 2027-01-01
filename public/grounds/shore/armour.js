// Armour of the slopes from near by: tetrapods, which interlock at random, and stones.
//   Tetrapod: a block of 3 t is 1.98 m wide and 1.83 m high, one of 1.5 t 1.57 m and 1.47 m (moulds of betonblock.com/us/products/tetrapods); larger ones have the same shape.
//   How many: two layers with half of their space empty, layer coefficient 1.04 (Shore Protection Manual, table 7-13); the upper layer is drawn.
//   ESTIMATED: the mass, by the waves that the breakwater was given in the bake: 5 to 32 t are usual on Korean coasts; the size of the stones.
import { hash, tint } from '../../nature/kit.js';
import { UP, crownOf, slopesOf, stoneOf, unitOf } from './body.js';

const MASS = [5, 10, 20, 32];  // tonnes
const DENSITY = 2.3;           // tonnes in a cubic metre of concrete
const UNIT = { mass: 3, reach: 1.2, thick: .33, taper: .72 }; // of the block of 3 t: length of a leg from the middle, radius at its foot, share left at its end
const MOST = { units: 22, stones: 52, beside: 12 }; // on one piece, for the budget of its triangles; beside: stones where there are units too
const STONES = .42;            // on a square metre
const STONE = [.38, .62];      // half sizes as a share of the way from one to the next, so that they lie close

const massOf = site => MASS[site.look >> 8];
const areaFor = mass => 2 / (1.04 * (mass / DENSITY) ** (-2 / 3)); // square metres for each unit of the upper layer

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Places on patches, one on every `each` square metres, a little out of line: calls put(p, out, n, step) */
function scatter(patches, each, most, seed, put) {
  const size = ({ a, b, c, d }) => (gap(a, b) + gap(d, c)) / 2 * gap(mix(a, b, .5), mix(d, c, .5));
  const all = patches.reduce((s, p) => s + size(p), 0);
  const step = Math.sqrt(Math.max(each, all / most));
  let n = 0;
  for (const { a, b, c, d, out } of patches) {
    const down = gap(mix(a, b, .5), mix(d, c, .5));
    const rows = Math.max(1, Math.round(down / step));
    for (let j = 0; j < rows; j++) {
      const t = (j + .5) / rows;
      const [p, q] = [mix(a, d, t), mix(b, c, t)];
      const columns = Math.round(gap(p, q) / step + hash(j, seed, 7) * .4 - .2);
      for (let i = 0; i < columns && n < most * 1.15; i++, n++) {
        const [u, v] = [hash(n, seed, 1) - .5, hash(n, seed, 2) - .5];
        put(mix(mix(a, d, Math.min(.98, t + v * .5 / rows)), mix(b, c, Math.min(.98, t + v * .5 / rows)), Math.max(0, Math.min(1, (i + .5 + (j & 1 ? .25 : -.25) + u * .5) / columns))), out, n, step);
      }
    }
  }
}

const LEGS = [[0, 1, 0], ...[0, 1, 2].map(i => [Math.cos(i * 2 * Math.PI / 3) * .943, -.333, Math.sin(i * 2 * Math.PI / 3) * .943])];

/** One block with its middle at p. up: way out of the slope; a leg that points into it is not built */
function tetrapod(far, near, p, up, scale, turn, colour, low) {
  const [reach, thick] = [UNIT.reach * scale, UNIT.thick * scale];
  const [a, b] = turn.map(t => t * 2 * Math.PI);
  const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
  const legs = LEGS.map(([x, y, z]) => {
    const [y1, z1] = [y * cb - z * sb, y * sb + z * cb];
    return [x * ca + z1 * sa, y1, -x * sa + z1 * ca];
  });
  const shade = y => tint(colour, y < low + .5 ? .62 : 1);
  // from further off only its lump is seen
  const l = Math.hypot(...up);
  const n = up.map(v => v / l);
  const tip = p.map((v, i) => v + n[i] * reach * .62);
  const feet = [0, 1, 2].map(i => {
    const t = a + i * 2 * Math.PI / 3;
    const [x, z] = [Math.cos(t), Math.sin(t)];
    return [p[0] + x * reach * .75, p[1] - reach * .3 - (n[0] * x + n[2] * z) * reach * .75 / Math.max(.4, n[1]), p[2] + z * reach * .75];
  });
  feet.forEach((f, i) => far.tri(tip, feet[(i + 1) % 3], f, tint(shade(p[1]), .8 + .12 * i)));
  for (const [x, y, z] of legs) {
    if (x * n[0] + y * n[1] + z * n[2] < -.55) continue;
    near.bar(p, [p[0] + x * reach, p[1] + y * reach, p[2] + z * reach], thick, thick * UNIT.taper, 3, shade(p[1] + y * reach * .5), 1);
  }
}

/** Slopes of a piece, and its crown where that has no cap */
function patches(site) {
  const crown = crownOf(site);
  const shut = q => q.stretch >= 0 && site.open[q.stretch] & (q.side + 1);
  const list = slopesOf(site, crown).filter(q => !shut(q));
  if (site.kind === 'detached' || site.kind === 'groyne') {
    for (let i = 1; i < crown.length; i++) list.push({ a: crown[i - 1].left, b: crown[i].left, c: crown[i].right, d: crown[i - 1].right, out: [0, 1, 0], face: site.kind === 'groyne' ? 'stone' : 'units', crown: true });
  }
  return list.map(q => ({ ...q, out: q.crown ? UP : [q.out[0], 1.5, q.out[2]] }));
}

export function* armour(site, env, out) {
  const far = out.far.at(site.x, 0, site.z);
  const near = out.near.at(site.x, 0, site.z);
  const list = patches(site);
  const seed = Math.round(site.x * 7 + site.z * 3);
  // nothing lies where the land of the game is higher than the slope
  const buried = p => env.H(p[0] + site.x, p[2] + site.z) > p[1] + .4;
  const units = list.filter(q => q.face === 'units');
  if (units.length) {
    const mass = massOf(site);
    const scale = (mass / UNIT.mass) ** (1 / 3);
    const colour = unitOf(site);
    scatter(units, areaFor(mass), MOST.units, seed, (p, up, n) => {
      if (buried(p)) return;
      const lift = UNIT.reach * scale * .28;
      tetrapod(far, near, [p[0], p[1] + lift, p[2]], up, scale, [hash(n, seed, 3), hash(n, seed, 4)], tint(colour, .86 + .28 * hash(n, seed, 5)), site.water);
    });
    yield;
  }
  const stones = list.filter(q => q.face === 'stone');
  if (!stones.length) return;
  const colour = stoneOf(site);
  scatter(stones, 1 / STONES, units.length ? MOST.beside : MOST.stones, seed + 1, (p, _, n, step) => {
    if (buried(p)) return;
    const [a, b] = [0, 1].map(k => step * (STONE[0] + (STONE[1] - STONE[0]) * hash(n, seed, 8 + k)));
    near.box(p[0], p[1] - b * .5, p[2], 1.7 * a, b * (.8 + .5 * hash(n, seed, 10)), 1.7 * b, tint(colour, (p[1] < site.water + .4 ? .62 : .85) + .3 * hash(n, seed, 6)), { taper: .72, yaw: 3 * hash(n, seed, 11) });
  });
  yield;
}

/** The board that warns of the gaps between the units, on the parapet or the cap */
export function warning(site, out, p, n) {
  const yaw = Math.atan2(n[0], n[2]);
  const [far, near] = [out.far.at(site.x + p[0], p[1], site.z + p[2], yaw), out.near.at(site.x + p[0], p[1], site.z + p[2], yaw)];
  for (const x of [-.4, .4]) far.bar([x, 0, -.03], [x, 1.75, -.03], .03, .03, 4, [.55, .57, .58], 1);
  far.box(0, .95, .02, 1.1, .72, .04, [.83, .67, .2], { bottom: true });
  near.box(0, 1, .045, 1.02, .3, .01, [.12, .12, .13]);
  const at = d => [site.x + p[0] + n[0] * d, site.z + p[2] + n[2] * d];
  out.text('추락 위험', ...at(.06), n[0], n[2], .4, p[1] + 1.36, .22, [.12, .12, .13]);
  out.text('출입금지', ...at(.065), n[0], n[2], .34, p[1] + 1.05, .2, [.83, .67, .2]);
}
