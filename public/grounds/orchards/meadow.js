// What lies on the mapped meadows: round bales in white film after a cut, the tracks of the tractor, a stack of bales by the way in, tufts of grass near by.
// The grass itself is part of the ground (scripts/paint-orchards-ground.mjs). Bales are 1.2 m across and as long, the usual size of a round baler. ESTIMATED: everything else.
import { hash, mix, tint } from '../../nature/kit.js';
import { turf } from '../../countryside/hill/seasons.js';
import { line } from '../drape.js';
import { meadowOn, stackOn } from './haymaking.js';

const R = .6;
const WRAP = [[.86, .87, .85], [.86, .87, .85], [.66, .76, .66]];
const SIDES = 8;
const TUFTS = 110;
const EARTH = [.45, .39, .28];

/** A bale on its side, its axle along u */
function bale(S, x, y, z, turn, colour) {
  const [c, s] = [Math.cos(turn) * R, -Math.sin(turn) * R];
  S.bar([x - c, y + R * .95, z - s], [x + c, y + R * .95, z + s], R, R, SIDES, colour, 2);
}

export function* bales(site, f, env, { far, solid }) {
  const now = meadowOn(env.day, site.z);
  const { seed, count } = site;
  const colour = WRAP[site.look % WRAP.length];
  if (now.tracks > .05) {
    const soil = mix(turf(env.day), EARTH, .35 + .4 * now.tracks);
    const bend = 4 * (hash(seed, 1, 241) - .5);
    for (const e of [-.85, .85]) line(far, f, [[-16.5, e], [0, e + bend], [16.5, e]], .34, soil, { step: 8.5, lift: .05 });
  }
  yield;
  if (!now.bales) return;
  f.zero(far);
  for (let i = 0; i < count; i++) {
    const u = ((i + .2 + .6 * hash(seed, i, 242)) / count - .5) * 30;
    const v = (hash(seed, i, 243) < .5 ? -1 : 1) * (3 + 10 * hash(seed, i, 244));
    const y = f.ground(u, v);
    if (Math.abs(f.ground(u, v + 1) - f.ground(u, v - 1)) > .5) continue; // it would roll away
    bale(far, u, y, v, hash(seed, i, 245) * 3, tint(colour, .95 + .1 * hash(seed, i, 246)));
    solid(...f.world(u, v), .62, y + 2 * R);
  }
}

export function* stack(site, f, env, { far, solid }) {
  const count = Math.round(site.count * stackOn(env.day, site.z));
  const colour = WRAP[site.look % WRAP.length];
  f.zero(far);
  for (let i = 0; i < count; i++) {
    const u = (Math.floor(i / 2) - (Math.ceil(site.count / 2) - 1) / 2) * 1.35;
    const v = i % 2 ? .66 : -.66;
    const y = f.ground(u, v);
    bale(far, u, y, v, Math.PI / 2, tint(colour, .93 + .12 * hash(site.seed, i, 247)));
    solid(...f.world(u, v), .62, y + 2 * R);
    if (i % 4 === 3) yield;
  }
}

export function* sward(site, f, env, { near }) {
  const { high } = meadowOn(env.day, site.z);
  const colour = turf(env.day);
  f.zero(near).mark(1, 0, high);
  for (let i = 0; i < TUFTS; i++) {
    const [p, q, s] = [248, 249, 250].map(k => hash(site.seed, i, k));
    const [u, v] = [(p - .5) * 27, (q - .5) * 27];
    near.blade(u, f.ground(u, v) - .02, v, high * (.7 + .7 * s) + .05, .12 + .2 * s, s * 37, high * .35 * p, tint(colour, .8 + .35 * q));
    if (i % 40 === 39) yield;
  }
  near.mark();
}
