// Puts the waterworks on the ground: canals beside farm roads, pumping stations on the bank, tube wells.
import { hash, tint } from '../../nature/kit.js';
import { irrigated } from './calendar.js';
import { bed, besideRoad, clear, frame, run } from './ground.js';
import { LEAF, STEEL } from './parts.js';
import {
  FLUME, HOUSE, channel, crossing, headwall, pumpHouse, sluice, stillingBox, suction, tubeWell, turnout,
} from './shapes-water.js';

const STEP = 2;
const SHORTEST = 10; // metres: a shorter stretch of canal looks like a trough

/** The line a canal takes: on the near side of the farm road, or along the edge of the field where there is none */
function canalLine(site, env) {
  const road = besideRoad(env, site.x, site.z, 24);
  const lines = [frame(site.x, site.z, site.yaw)];
  if (road) {
    const f = frame(road.x, road.z, road.yaw);
    lines.unshift(frame(...f.at(0, road.side * (road.half + FLUME.half + .5)), road.yaw));
  }
  const inside = (x, z) => Math.hypot(x - site.x, z - site.z) < site.r - 1.2;
  for (const f of lines) {
    const reach = inside(f.x, f.z) && run(env, f, { step: STEP, most: 26, half: FLUME.half, inside });
    if (reach && reach[1] - reach[0] >= SHORTEST) return { f, from: reach[0], to: reach[1] };
  }
  return null;
}

export function* canal(site, env, out) {
  const line = canalLine(site, env);
  yield;
  if (!line) return;
  const { f, from, to } = line;
  const { far, near } = out;
  const wet = irrigated(env.day);
  const nodes = [];
  const count = Math.ceil((to - from) / 4);
  for (let k = 0; k <= count; k++) {
    const t = from + (to - from) * k / count;
    nodes.push({ t, y: Math.max(env.H(...f.at(t, -.4)), env.H(...f.at(t, .4))) + FLUME.rim });
  }
  far.at(f.x, 0, f.z, f.yaw);
  channel(far, nodes, wet);
  yield;
  const rim = t => {
    const k = Math.min(count - 1, Math.floor((t - from) / (to - from) * count));
    const [a, b] = [nodes[k], nodes[k + 1]];
    return a.y + (b.y - a.y) * (t - a.t) / (b.t - a.t);
  };
  const put = (S, t) => S.at(...at3(f, t, 0, rim(t)), f.yaw);
  for (const t of [from, to]) headwall(put(far, t));
  const span = to - from;
  const gate = from + span * (.25 + .15 * hash(site.seed, 1));
  put(near, gate);
  sluice(put(far, gate), near, wet ? .2 + .8 * hash(site.seed, 2) : 0);
  const [gx, gz] = f.at(gate, 0);
  out.solid(gx, gz, .45, rim(gate) + 1.1);
  yield;
  turnout(put(near, gate - 1.2), hash(site.seed, 3) < .5 ? 1 : -1, wet);
  if (span > 14) crossing(put(far, from + span * .72));
  // weeds along the foot of the wall
  const c = env.winter ? [.56, .49, .32] : LEAF;
  for (let k = 0; k < 16; k++) {
    const t = from + span * hash(site.seed, k, 4);
    const v = (k % 2 ? 1 : -1) * (FLUME.half + .06 + .12 * hash(site.seed, k, 5));
    const [x, z] = f.at(t, v);
    near.at(x, env.H(x, z) - .02, z).mark(0, 0, .5).blade(0, 0, 0, .2 + .22 * hash(site.seed, k, 6), .16, k * 2.4, .08, tint(c, .8 + .4 * hash(site.seed, k, 7)));
  }
  near.mark();
}

const at3 = (f, u, v, y) => { const [x, z] = f.at(u, v); return [x, y, z]; };

export function* pump(site, env, out) {
  const f = frame(site.x, site.z, site.yaw);
  const { w, d, h } = HOUSE;
  const ground = bed(env, f, w + .3, d + .3);
  if (ground.fall > 1.1 || !clear(env, f, w, d)) return;
  yield;
  const { far, near } = out;
  const y = ground.hi + .03;
  far.at(site.x, y, site.z, f.yaw);
  near.at(site.x, y, site.z, f.yaw);
  pumpHouse(far, near, site.seed, y - ground.lo + .15);
  const [nx, nz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  out.text('양수장', ...f.at(.55, d / 2 + .06), nx, nz, .62, y + 2.45, .42, [.16, .24, .32]);
  for (const u of [-1, 1]) for (const v of [-.8, .8]) out.solid(...f.at(u, v), 1.05, y + h);
  yield;
  // the pipe leaves the back wall and follows the bank down to the water, its middle 40 cm over the ground
  const end = -site.reach - 1.5;
  const start = -d / 2 + .1;
  const count = Math.max(2, Math.ceil((start - end) / 3.2));
  const feet = [];
  const nodes = [];
  for (let k = 0; k <= count; k++) {
    const v = start + (end - start) * k / count;
    const g = env.H(...f.at(.6, v)) - y;
    feet.push(g);
    nodes.push([.6, g + (k === count ? .3 : .45), v]);
  }
  nodes[0][1] = Math.max(.4, nodes[1][1] * .5 + .2);
  suction(far, near, nodes, feet);
  yield;
  const running = irrigated(env.day) && env.hour > 5 && env.hour < 20 && hash(site.seed, 8) < .7;
  const side = hash(site.seed, 9) < .5 ? 1 : -1;
  const [bx, bz] = f.at(side * (w / 2 + 1.35), .2);
  if (env.free(bx, bz, 1)) {
    const by = env.H(bx, bz);
    stillingBox(far.at(bx, by, bz, f.yaw), near.at(bx, by, bz, f.yaw), running);
    out.solid(bx, bz, .8, by + .8);
  }
  // rails at the edge of the water
  for (const u of [-.4, 1.6]) {
    const [a, b] = [.2, 2.2].map(v => { const p = f.at(u, v - site.reach); return [p[0], env.H(...p), p[1]]; });
    near.at(...b, f.yaw).bar([0, -.3, 0], [0, 1, 0], .03, .03, 5, STEEL, 1);
    near.at(...a, f.yaw).bar([0, -.3, 0], [0, 1, 0], .03, .03, 5, STEEL, 1).bar([0, .98, 0], [0, b[1] - a[1] + .98, 2], .025, .025, 4, STEEL);
  }
}

export function* well(site, env, out) {
  const road = besideRoad(env, site.x, site.z, 40);
  const f = frame(site.x, site.z, road ? Math.atan2(road.x - site.x, road.z - site.z) : site.yaw);
  const ground = bed(env, f, 1.7, 1.7);
  if (ground.fall > .4 || !clear(env, f, 2.4, 1.8)) return;
  yield;
  const tank = hash(site.seed, 10) < .55 && env.free(...f.at(1.75, -.4), .7);
  const y = ground.hi;
  tubeWell(out.far.at(site.x, y, site.z, f.yaw), out.near.at(site.x, y, site.z, f.yaw), site.seed, tank);
  out.solid(...f.at(0, -.15), .5, y + 1.1);
  if (tank) out.solid(...f.at(1.75, -.4), .6, y + 1.6);
}
