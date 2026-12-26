// Puts the things of the dry fields on the ground: beehives, the fence against boar, manure, the lookout over its melons.
import { hash } from '../../nature/kit.js';
import { honey, latitude, melons, vines, wrapped } from './calendar.js';
import { MELONS } from './kinds.js';
import { bed, besideRoad, clear, frame, run } from './ground.js';
import { ridge } from './parts.js';
import { LOOKOUT, lookout as tower } from './shapes-buildings.js';
import { POST, energiser, fencePost, fenceWires, heap, hive, keeperTent, melon, sackPallet, vine, warning } from './shapes-upland.js';

export function* hives(site, env, out) {
  const { far, near } = out;
  const travelling = honey(env.day, latitude(site.z));
  const cold = wrapped(env.day);
  const f = frame(site.x, site.z, site.yaw);
  const rows = travelling ? 2 : 1 + Math.floor(hash(site.seed, 1) * 2);
  const n = travelling ? 8 : 4 + Math.floor(hash(site.seed, 2) * 4);
  const pitch = 1.15;
  const left = travelling ? -6.3 : -(n - 1) * pitch / 2;
  for (let q = 0; q < rows; q++) {
    for (let k = 0; k < n; k++) {
      const u = left + k * pitch;
      const v = q * 1.9 - .5;
      const [x, z] = f.at(u, v);
      if (!env.free(x, z, .4)) continue;
      const y = env.H(x, z);
      const turn = f.yaw + .1 * (hash(site.seed + q, k, 3) - .5);
      // bodies are put on top while the honey comes in
      const supers = env.day > 100 && env.day < 215 && hash(site.seed + q, k, 4) < (travelling ? .75 : .4) ? 1 : 0;
      hive(far.at(x, y, z, turn), near.at(x, y, z, turn), site.seed + q * 31 + k, supers, cold);
      if (k % 2 === 0) out.solid(...f.at(u + pitch / 2, v), .5, y + .75);
    }
    yield;
  }
  if (travelling && clear(env, f, 2.4, 3.2, 4.6, .3)) {
    const [x, z] = f.at(4.6, .3);
    const { lo } = bed(env, f, 2.3, 3.2, 4.6, .3);
    keeperTent(far.at(x, lo, z, f.yaw), near.at(x, lo, z, f.yaw));
    out.solid(x, z, .9, lo + 1.3);
  }
}

export function* fence(site, env, out) {
  const { far, near } = out;
  const f = frame(site.x, site.z, site.yaw);
  const reach = run(env, f, { step: POST, most: 21, half: .3 });
  yield;
  if (!reach || reach[1] - reach[0] < 3 * POST) return;
  let last = null;
  for (let u = reach[0]; u <= reach[1] + .01; u += POST) {
    const [x, z] = f.at(u, 0);
    const y = env.H(x, z);
    fencePost(far.at(x, y, z, f.yaw), near.at(x, y, z, f.yaw));
    if (last) {
      near.at(last.x, last.y, last.z, f.yaw);
      fenceWires(near, [POST, y - last.y, 0]);
      for (let k = 0; k < 3; k++) out.solid(...f.at(u - POST * (k + .5) / 3, 0), .3, y + .7);
    }
    last = { x, y, z };
    yield;
  }
  // the box stands at one end, behind the wires; its panel looks south (+z of the world)
  const [ex, ez] = f.at(reach[0], -.8);
  if (env.free(ex, ez, .3)) {
    const y = env.H(ex, ez);
    energiser(far.at(ex, y, ez, 0), near.at(ex, y, ez, 0));
    out.solid(ex, ez, .2, y + 1.6);
  }
  const u = reach[0] + POST * 1.5;
  const [x, z] = f.at(u, 0);
  const y = (env.H(...f.at(u - POST / 2, 0)) + env.H(...f.at(u + POST / 2, 0))) / 2 + .36;
  warning(near.at(x, y, z, f.yaw));
  for (const e of [-1, 1]) {
    const [nx, nz] = [e * Math.sin(f.yaw), e * Math.cos(f.yaw)];
    out.text('감전위험', x + nx * .055, z + nz * .055, nx, nz, .19, y + .08, .12, [.72, .1, .07]);
  }
}

export function* manure(site, env, out) {
  const { far, near } = out;
  const f = frame(site.x, site.z, site.yaw);
  const heaped = hash(site.seed, 1) < .35;
  if (heaped && clear(env, f, 3.8, 3.2, -2)) {
    const [x, z] = f.at(-2, 0);
    const y = bed(env, f, 2.6, 2.2, -2).lo;
    heap(far.at(x, y, z, f.yaw), near.at(x, y, z, f.yaw), site.seed);
    out.solid(x, z, 1.2, y + 1.1);
  }
  yield;
  const count = heaped ? 2 : 3 + Math.floor(hash(site.seed, 2) * 4);
  for (let k = 0; k < count; k++) {
    const u = (heaped ? 1.4 : -2.2) + (k >> 1) * 1.4;
    const v = (k % 2) * 1.35 - .65;
    const under = bed(env, f, 1.1, 1.1, u, v);
    const [x, z] = f.at(u, v);
    if (under.fall > .35 || !env.free(x, z, .7)) continue;
    const y = under.lo;
    const layers = 5 + Math.floor(hash(site.seed, k, 3) * 5);
    const turn = f.yaw + .1 * (hash(site.seed, k, 4) - .5);
    sackPallet(far.at(x, y, z, turn), near.at(x, y, z, turn), site.seed + (k > 3 ? 1 : 0), layers); // one delivery, one kind
    out.solid(x, z, .55, y + .13 + layers * .12);
    yield;
  }
}

/** Three beds of melons beside the lookout, bare in spring, gone in winter */
function* beds(site, env, out, f) {
  const { far, near } = out;
  const leafy = vines(env.day);
  const ripe = melons(env.day);
  const yellow = !MELONS.has(env.county(site.x, site.z)?.name) && hash(site.seed, 5) < .5;
  for (let q = 0; q < 3; q++) {
    const v = -2.9 - q * 1.55;
    const nodes = [-4.6, -1.5, 1.5, 4.6].map(t => ({ t, y: env.H(...f.at(t, v)) }));
    if (!nodes.every(n => env.free(...f.at(n.t, v), .5))) continue;
    far.at(...level(f, 0, v), f.yaw);
    ridge(far, nodes, 0, .55, .4, .16, leafy ? [.16, .16, .15] : [.4, .3, .2]); // black film keeps the weeds down
    if (!leafy) continue;
    for (let k = 0; k < 6; k++) {
      const u = -3.9 + k * 1.55 + .5 * (hash(site.seed + q, k, 6) - .5);
      const [x, z] = f.at(u, v);
      vine(far.at(x, env.H(x, z) + .14, z, k * 1.3), site.seed + q * 9 + k);
      if (!ripe || hash(site.seed + q, k, 7) < .45) continue;
      const [mx, mz] = f.at(u + .75, v + .62 * (hash(site.seed + q, k, 8) < .5 ? 1 : -1));
      melon(near.at(mx, env.H(mx, mz) - .01, mz, k), site.seed + k, yellow);
    }
    yield;
  }
}
const level = (f, u, v) => { const [x, z] = f.at(u, v); return [x, 0, z]; };

export function* lookout(site, env, out) {
  const road = besideRoad(env, site.x, site.z, 40);
  const yaw = road ? Math.atan2(road.x - site.x, road.z - site.z) : site.yaw;
  const f = frame(site.x, site.z, yaw);
  const { w, eaves } = LOOKOUT;
  const v = 1.4;
  if (!clear(env, f, w, w, 0, v)) return;
  const e = w / 2 - .1;
  const corners = [[-e, e], [e, e], [e, -e], [-e, -e]].map(([a, b]) => [a, v + b]);
  const heights = corners.map(([a, b]) => env.H(...f.at(a, b)));
  const y = Math.max(...heights);
  if (y - Math.min(...heights) > .9) return;
  const [x, z] = f.at(0, v);
  tower(out.far.at(x, y, z, yaw), out.near.at(x, y, z, yaw), site.seed, hash(site.seed, 9) < .55, heights.map(h => h - y));
  for (const [a, b] of corners) out.solid(...f.at(a, b), .12, y + eaves);
  yield;
  if (env.day > 95 && env.day < 270) yield* beds(site, env, out, f);
}
