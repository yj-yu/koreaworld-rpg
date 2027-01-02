// Registered heritage in the open air, Seoul included: stone pagodas, monks' stupas, lanterns, Buddhas, steles, dolmens, beacon mounds, fortress
// walls, tombs, pavilions and shrine gates at their official positions, each with a notice board that carries its official name and class.
// A visitor at the board can read what the class and the form mean (read.js, notes.js).
// One module of public/nature/index.js: everything is part of the one shared mesh there (no draw call of its own, at most 10,000 triangles
// with all other near things, nearest first), built only near the player and dropped again.
// Documented: name, class and position (register of the Korea Heritage Service). Read from the name: the form and the number of storeys.
// Estimated: size, ornament, facing and the exact spot (place.js). A site with a model of its own is left out by scripts/heritage-kr/ground.mjs.
import { catalogue, tileReader } from './tiles.js';
import { KINDS, REACH } from './kinds.js';
import { downhill, frame, lowest, stand, toWay } from './place.js';
import { board } from './board.js';
import { hash } from '../nature/kit.js';
import { bindReader } from './read.js';

export const id = 'heritage-kr', R = REACH, FINE = 60;

export async function load(env) {
  const index = await catalogue(env), makers = new Map();
  const reader = tileReader(index, 's', (row, x, z, key) => {
    const kind = index.kinds[row[0]], K = KINDS[kind];
    return K && { k: key, x, z, r: K.r, kind, name: row[3], rank: index.classes[row[4]], n: row[5] || 0, seed: Math.round(x * 7) ^ Math.round(z * 13) };
  });
  return { reader, makers, list: [] };
}

/** The maker of a kind, or undefined while its file is on the way. */
function maker(D, kind) {
  if (!D.makers.has(kind)) {
    D.makers.set(kind, undefined);
    const K = KINDS[kind];
    if (!K.load) D.makers.set(kind, null);
    else K.load().then(m => D.makers.set(kind, m), () => setTimeout(() => D.makers.delete(kind), 20000));
  }
  return D.makers.get(kind);
}

export function sites(D, x, z, r, env) {
  D.list.length = 0;
  bindReader(env);
  D.reader.near(env, x, z, r, D.list);
  return D.list.filter(s => Math.hypot(s.x - x, s.z - z) < r && maker(D, s.kind) !== undefined).map(s => (s.maker = maker(D, s.kind), s));
}

export function* build(s, env, out) {
  const K = KINDS[s.kind], seed = s.seed;
  let spot = null, yaw, reserved = null;
  if (s.maker) {
    spot = yield* stand(env, s.x, s.z, K.r, K.reach, K.flat);
    if (spot) {
      const [x, z] = spot, size = s.maker.foot?.(s) || [2, 2];
      yaw = s.maker.way ? toWay(env, x, z) : downhill(env, x, z);
      const at = frame(env, x, z, yaw, lowest(env, x, z, ...size, yaw));
      yield; yield* s.maker.make({ far: out.far, near: out.near, out, at, env, seed, name: s.name, n: s.n, rank: s.rank });
      reserved = { x, z, yaw, r: Math.sqrt(size[0] ** 2 + size[1] ** 2) / 2 };
    }
  }
  yield;
  // the board: in front of the thing and a little to its side, else on the nearest open spot by the official point
  const from = spot || [s.x, s.z], side = hash(seed, 1) < .5 ? -1 : 1;
  yaw ??= downhill(env, ...from);
  // Include the eaves of the two-post sign even when it faces another way.
  const radius = (seed & 1023) % 3 === 0 ? 1.04 : .86;
  const offset = (reserved?.r || 0) / Math.SQRT2;
  const u = side * (offset + .9), v = offset + 1.1, c = Math.cos(yaw), d = Math.sin(yaw);
  const post = yield* stand(env, from[0] + c * u + d * v, from[1] - d * u + c * v, radius, 16, 0, reserved);
  if (post) board(out.near, out, frame(env, ...post, toWay(env, ...post, 25), 0), s.name, s.rank, seed & 1023);
  // read.js offers the notice to a visitor who stands before the board
  if (post) out.marker = { heritage: s.name, rank: s.rank, x: post[0], z: post[1], y: env.H(...post) };
}
