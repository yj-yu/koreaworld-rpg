// The parts of a garden: grass, clipped shrubs, paths, and the benches and pergolas that the playgrounds have too.
// ESTIMATED: all of them; the map only has the outline of the garden and sometimes its type.
import { TIMB, frame as stand, seat } from '../../nature/play-parks.js';
import { hash, mix, tint } from '../../nature/kit.js';
import { turf } from '../../countryside/hill/seasons.js';
import { seasonOf } from '../barriers/earth.js';
import { LIFT, rectangle } from '../drape.js';
import { lay } from '../golf/surface.js';
import { pergola as shelter } from '../playgrounds/shapes.js';

const BOX = [[.33, .37, .22], [.32, .45, .2], [.24, .37, .18], [.28, .36, .19]];        // box (회양목) by season, see seasonOf()
const AZALEA = [[.36, .3, .21], [.33, .44, .22], [.25, .38, .18], [.42, .3, .18]];      // azalea (영산홍): it keeps some brown leaves in winter
const PINKS = [[.76, .3, .48], [.74, .24, .24], [.85, .78, .8]];
const PAVING = [[.6, .57, .53], [.56, .47, .41], [.64, .62, .57]];

export function* lawn(site, f, env, { far }) {
  lay(far, f, site.P, LIFT - .02, tint(turf(env.day), .9 + .03 * (site.look % 4) + .04 * hash(site.seed, 1, 121)), 70);
}

/** Rounded shrubs shoulder to shoulder. Azaleas flower from late April to the middle of May */
export function* shrubs(site, f, env, { far, near, solid }) {
  const { long, look, seed } = site;
  const azalea = look % 2 === 1;
  const leaf = (azalea ? AZALEA : BOX)[seasonOf(env.day)];
  const bloom = azalea && env.day > 110 && env.day < 138 ? PINKS[(look >> 1) % PINKS.length] : null;
  const n = Math.max(1, Math.round(long / .95));
  f.zero(far);
  f.zero(near);
  for (let i = 0; i < n; i++) {
    const q = hash(seed, i, 122);
    const u = ((i + .5) / n - .5) * (long - .1);
    const y = f.ground(u, 0);
    const high = .62 + .22 * q;
    const colour = tint(bloom ? mix(leaf, bloom, .6) : leaf, .9 + .2 * q);
    far.rock(u, y - .04, 0, .52, high / 2, .48, colour, { seed: seed + i, sides: 7, rows: 2, rough: .1, sunk: .06, smooth: true, top: tint(colour, 1.12) });
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + q * 6;
      near.blade(u + .3 * Math.sin(a), y + high * .72, .28 * Math.cos(a), .16, .1, a, .06, bloom && k % 3 ? tint(bloom, 1.1) : tint(leaf, 1 + .4 * hash(k, i, 123)));
    }
    if (i % 2 === 0) {
      const [x, z] = f.world(u, 0);
      solid(x, z, .45, y + high * .8);
    }
    if (i % 3 === 2) yield;
  }
}

export function* path(site, f, env, { far, near }) {
  const colour = PAVING[site.look % PAVING.length];
  const { long, wide } = site;
  const n = Math.ceil(long / 1.6);
  rectangle(far, f, { long, wide }, i => tint(colour, .96 + .06 * hash(site.seed, i, 124)));
  yield;
  f.zero(near).mark(1);
  for (let i = 1; i < n; i++) {
    const u = (i / n - .5) * long;
    const at = (du, v) => [u + du, f.ground(u + du, v) + LIFT + .015, v];
    near.quad(at(-.015, -wide / 2), at(-.015, wide / 2), at(.015, wide / 2), at(.015, -wide / 2), tint(colour, .7));
  }
  near.mark();
}

const world = (site, env, out) => ({
  f: out.far, n: out.near, x: site.x, z: site.z, yaw: site.yaw, ground: (x, z) => env.H(x, z) + LIFT - .02, solid: (x, z, r, top) => out.solid(x, z, r, top),
});

export function* bench(site, f, env, out) {
  seat(stand(world(site, env, out), 0, 0, 0), 0, 0, 0, TIMB[site.look % TIMB.length]);
}

export function* pergola(site, f, env, out) {
  shelter(stand(world(site, env, out), 0, 0, 0), TIMB[site.look % TIMB.length]);
}

/** A tree of the pools of the streets, so it has their leaves and seasons and costs no draw call */
export function* tree(site, f, env, out) {
  if (!env.free(site.x, site.z, 1)) return;
  const wide = .8 + .3 * hash(site.seed, 1, 125);
  out.crown(site.look % 3 ? 'zelk' : 'pine', site.x, env.H(site.x, site.z), site.z, site.high, wide, 6 * hash(site.seed, 2, 125), 0, 0);
}
