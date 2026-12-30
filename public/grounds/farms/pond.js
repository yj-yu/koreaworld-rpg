// Ponds of fish farms on land: water between banks of earth, paddle wheels that bring air into it, a net against herons and cormorants.
//   Shrimps grow in ponds of 1 to 3 ha behind banks (축제식, JAKO201031559289439) from May to October (mt.co.kr, 8 November 2020). The ponds of the map outside the tidal
//   land are smaller, for freshwater fish.
//   MEASURED: the outline. ESTIMATED: height of the banks, how full they are, the wheels (four rotors on floats, 1.5 kW), when they run, the nets.
import { hash, mix, tint } from '../../nature/kit.js';
import { turf } from '../../countryside/hill/seasons.js';
import { strip } from '../barriers/lay.js';
import { band, dense, grow, lay } from '../golf/surface.js';
import { give, moves } from '../motion/claims.js';
import { BANK } from './format.js';

const WATER = [.19, .25, .22];
const ICE = [.6, .66, .68];
const EARTH = [.45, .38, .28];
const LINER = [.13, .14, .14];
const FLOAT = [[.18, .36, .58], [.82, .83, .8]];
const FOAM = [.86, .89, .88];
const POST = [.55, .56, .54];
const FREE = .45;             // metres from the water to the top of the bank
const EVEN = 2.6;             // metres the ground may differ under one pond
const IN = 1.9;               // metres from the outline to the edge of the water
export const RADIUS = .34;    // of a paddle wheel

/** The wheels run while the fish eat much: from May to the end of October, most of the night and in the heat of the day. ESTIMATED */
export const running = (day, hour) => day > 118 && day < 303 && (hour < 7 || hour > 19 || hour > 12 && hour < 16);
export const frozen = (day, z) => (day < 38 || day > 358) && z < 225000; // lakes south of Daejeon hardly freeze

/** Where the wheels float, in the frame of the pond: { u, v, yaw, seed } */
export function wheelsOf({ P, wheels, seed }) {
  const m = [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
  const out = [];
  for (let k = 0; k < wheels; k++) {
    const p = P[Math.floor((k + .5) / wheels * P.length)];
    const d = Math.hypot(p[0] - m[0], p[1] - m[1]);
    const t = Math.max(0, 1 - Math.min(9, d * .45) / (d || 1));
    // they push the water round the pond
    out.push({ u: m[0] + (p[0] - m[0]) * t, v: m[1] + (p[1] - m[1]) * t, yaw: Math.atan2(p[0] - m[0], p[1] - m[1]) + Math.PI / 2, seed: seed + k });
  }
  return out.filter((w, i) => out.every((o, j) => j >= i || Math.hypot(o.u - w.u, o.v - w.v) > 5));
}

/** Two floats with a frame, the motor in the middle. The axle lies along x */
export function raft(far, near, look) {
  const colour = FLOAT[look & 1];
  for (const x of [-.62, .62]) far.box(x, -.1, 0, .26, .26, 1.7, colour);
  for (const z of [-.55, .55]) near.box(0, .15, z, 1.7, .05, .06, POST, { bottom: true });
  far.box(0, .18, 0, .3, .3, .55, [.24, .36, .5]);
  near.bar([0, .5, 0], [0, .56, 0], .1, .05, 6, [.3, .3, .3], 1);
}

/** The rotors on their axle, whose middle is the origin */
export function rotors(far, near) {
  near.bar([-1.25, 0, 0], [1.25, 0, 0], .025, .025, 4, POST);
  for (const x of [-1.15, -.36, .36, 1.15]) {
    for (let k = 0; k < 2; k++) {
      const a = k * Math.PI / 2 + x;
      const [c, s] = [Math.cos(a) * RADIUS, Math.sin(a) * RADIUS];
      const w = .09;
      far.quad([x - w, c, s], [x + w, c, s], [x + w, -c, -s], [x - w, -c, -s], [.86, .8, .3]).quad([x + w, c, s], [x - w, c, s], [x - w, -c, -s], [x + w, -c, -s], [.8, .74, .28]);
    }
  }
}
export const AXLE = .42; // metres over the water

/** The water that is thrown up behind a wheel, along +z */
export function spray(S, seed, n = 14) {
  for (let i = 0; i < n; i++) {
    const [p, q] = [hash(seed, i, 471), hash(seed, i, 472)];
    S.blade(-1.2 + 2.4 * p, 0, .3 + .9 * q, .3 + .25 * (1 - q), .16, 6 * p, .2, tint(FOAM, .9 + .15 * q));
  }
}

/** Threads over the pond from bank to bank */
function* net(site, f, near, top) {
  const us = site.P.map(p => p[0]);
  const [a, b] = [Math.min(...us), Math.max(...us)];
  const n = Math.min(14, Math.max(2, Math.round((b - a) / 5)));
  f.zero(near);
  for (let k = 1; k < n; k++) {
    const u = a + (b - a) * k / n;
    const cuts = [];
    site.P.forEach((p, i) => {
      const q = site.P[(i + 1) % site.P.length];
      if ((p[0] > u) !== (q[0] > u)) cuts.push(p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]));
    });
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const [v, w] = [cuts[i], cuts[i + 1]];
      for (const e of [v, w]) near.bar([u, f.ground(u, e) - .2, e], [u, top + 2, e], .035, .035, 4, POST);
      strip(near, [u, top + 1.95, v], [u, top + 1.6, (v + w) / 2], .012, [0, 1, 0], [.32, .34, .33]);
      strip(near, [u, top + 1.6, (v + w) / 2], [u, top + 1.95, w], .012, [0, 1, 0], [.32, .34, .33]);
    }
    if (k % 4 === 0) yield;
  }
}

export function* pond(site, f, env, out) {
  const { far, near } = out;
  const { P, look, seed } = site;
  const edge = dense(P, 14);
  const heights = [[0, 0], ...edge].map(p => f.ground(...p));
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  if (!(high - low < EVEN)) return;
  yield;
  const top = high + .55;
  const water = top - FREE;
  const grass = mix(EARTH, turf(env.day), .5 + .1 * (look & 3));
  const lined = look & 4;
  band(far, f, P, [[BANK, (u, v) => f.ground(u, v) - .15], [0, () => top], [-.9, () => top], [-IN - .4, () => water - .2]], i => (i === 0 ? grass : i === 1 ? tint(EARTH, 1.12) : lined ? LINER : tint(EARTH, .8)));
  yield;
  const ice = frozen(env.day, site.z);
  lay(far, { ...f, ground: () => water }, grow(P, -IN), 0, ice ? ICE : tint(WATER, .92 + .05 * (look & 3)), 80);
  yield;
  const own = f.world(0, 0);
  const at = wheelsOf(site);
  const run = running(env.day, env.hour);
  for (const w of at) {
    for (const S of [far, near]) S.at(own[0] + w.u, water, own[1] + w.v, w.yaw);
    raft(far, near, look);
    if (!moves(site)) {
      if (run) spray(near, w.seed);
      for (const S of [far, near]) S.at(own[0] + w.u, water + AXLE, own[1] + w.v, w.yaw);
      rotors(far, near);
    }
  }
  if (moves(site)) yield* give(site, out, { x: site.x, y: water, z: site.z, yaw: 0, wheels: at });
  if (look & 8) yield* net(site, f, near, top);
  // nobody walks into the water: round pieces along its edge
  for (const [u, v] of dense(grow(P, -IN - .6), 3)) f.solid(out, u, v, 1.4, top + .4 - f.ground(u, v));
}
