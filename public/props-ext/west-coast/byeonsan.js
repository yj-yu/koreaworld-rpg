// Byeonsan beach: the straw shades all over the sand, the children's water garden, the open air stage and the sunset park on the north cape.
//   Coast line: OpenStreetMap contributors (ODbL), via Overture Maps 2026-11-18.
//   Documented: straw shades set up all over the beach (Seoul Shinmun, 23 July 2024), a water garden with slides and jets (ktriptips.com,
//   place 126287), an open air stage (thetravelnews.co.kr, July 2026), an eight sided pavilion and a half heart for sunset pictures in the park at
//   the north end (jjan.kr, 12 August 2016).
//   Estimates: number, size and place of the shades, plan and place of garden and stage, shapes in the park.
import { rnd } from '../site-kit.js';
import { frames, freeOf, housesIn, off, world } from './kit.js';

const LINE = [[126.53086, 35.68188], [126.53069, 35.68141], [126.53037, 35.68083], [126.52928, 35.67853], [126.52874, 35.67783], [126.52784, 35.67694]];
const PARK = [126.53131, 35.68298];
const DECK = [126.53035, 35.67866]; // the sunset deck, a model of its own with shades round it
const STRAW = [0xb59a62, 0xa88c56, 0xc2a76e];

export function strawShade(K, seed) {
  const h = 2.3 + rnd(seed, 2) * .25;
  K.cyl(0, -.4, 0, .07, h + .9, 0x7c6245, { n: 6, cap: false });
  // two skirts of straw, the lower one ragged
  K.lathe(0, 0, [[1.62, h - .28], [1.5, h - .05], [.55, h + .55]], STRAW[seed % 3], { n: 11 });
  K.lathe(0, 0, [[.72, h + .36], [.06, h + .95]], STRAW[(seed + 1) % 3], { n: 9 });
  K.near(() => {
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2;
      const b = a + .5;
      const m = (a + b) / 2;
      K.tri([Math.cos(a) * 1.62, h - .27, Math.sin(a) * 1.62], [Math.cos(b) * 1.62, h - .27, Math.sin(b) * 1.62], [Math.cos(m) * 1.7, h - .5 - rnd(seed, i) * .12, Math.sin(m) * 1.7], STRAW[(seed + 2) % 3]);
    }
    K.box(1, -.05, .5, .5, .42, 1.5, 0x9a7a56);
  });
  K.block(0, 0, .3, .3, 2.2);
}
function waterGarden(K) {
  K.box(0, -1.5, 0, 26, 1.62, 17, 0xbdb6a8);
  K.box(1, .1, 0, 19, .04, 12, 0x58b4c9, { g: .05 });
  for (const [x, z, w, d] of [[1, 6.2, 19.6, .4], [1, -6.2, 19.6, .4], [-8.6, 0, .4, 12], [10.6, 0, .4, 12]]) K.box(x, .1, z, w, .32, d, 0xe9e4d8);
  // tower with two slides
  for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) K.box(x, .1, z, .2, 4.6, .2, 0xe3b23a, { skip: 'bt' });
  K.box(0, 2.2, 0, 3.2, .15, 3.2, 0x3a8fb0, { skip: '' });
  K.lathe(0, 0, [[2.5, 4.5], [.1, 6]], 0xd9574a, { n: 6 });
  for (const s of [-1, 1]) {
    K.quad([s * 1.6, 2.35, -.7], [s * 1.6, 2.35, .7], [s * 6.6, .25, .7], [s * 6.6, .25, -.7], s > 0 ? 0xef8f35 : 0x4fae7c);
    for (const z of [-.7, .7]) K.quad([s * 1.6, 2.35, z], [s * 6.6, .25, z], [s * 6.6, .6, z], [s * 1.6, 2.75, z], 0xf2efe6);
  }
  // hoops that spray
  for (const x of [4.5, 7.5]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([x, .1 + Math.sin(a) * 2.4, Math.cos(a) * 3.4]); }
    K.tube(pts, .09, x > 5 ? 0xd9574a : 0x3a8fb0, { n: 5 });
  }
  for (const [x, z] of [[-11.2, -5], [-11.2, 0], [-11.2, 5]]) {
    K.box(x, .1, z, .1, 2.5, .1, 0xdfe4e6, { skip: 'bt' });
    K.box(x, 2.6, z, 3, .08, 3.6, 0xf0ede2, { skip: '' });
  }
  K.block(0, 0, 3, 3, 4.6);
}
function stage(K) {
  K.box(0, -1.4, 0, 14, 2.3, 8, 0xb0aa9e);
  for (const i of [0, 1, 2]) K.box(0, -1, 4.2 + i * .35, 6, 1.55 - i * .28, .36, 0xa39d91);
  const n = 8;
  const arc = (t, z) => [-7 + 14 * t, .9 + Math.sin(t * Math.PI) * 5.2 + .6, z];
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    K.quad(arc(a, 4), arc(b, 4), arc(b, -4), arc(a, -4), 0xf1f2ef);
    K.quad([arc(a, -4)[0], .9, -4], [arc(b, -4)[0], .9, -4], arc(b, -4), arc(a, -4), 0xd7dbda);
  }
  K.block(0, 0, 14, 8, .9);
}
function pavilion(K) {
  K.lathe(0, 0, [[3.6, -.6], [3.6, .5]], 0xaaa498, { n: 8, cap: true });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; K.cyl(Math.cos(a) * 2.8, .5, Math.sin(a) * 2.8, .15, 2.7, 0x8a3f30, { n: 6, cap: false }); }
  K.lathe(0, 0, [[4.3, 3.35], [2.9, 3.75], [1.3, 4.7], [.1, 5.6]], 0x3d4247, { n: 8, from: Math.PI / 8 });
  K.lathe(0, 0, [[4.3, 3.35], [2.7, 3.15]], 0x3f6f5c, { n: 8, from: Math.PI / 8 });
  K.block(0, 0, 6.2, 6.2, .5);
}
// Half of a heart: whoever stands beside it makes the other half with an arm
function halfHeart(K) {
  K.box(0, -.3, 0, 2.6, .55, 1.4, 0xb9b3a6);
  const pts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; pts.push([1.35 * Math.sin(t) ** 3 * 1.05, 1.75 + (1.3 * Math.cos(t) - .5 * Math.cos(2 * t) - .2 * Math.cos(3 * t) - .1 * Math.cos(4 * t)), 0]); }
  K.tube(pts, .13, 0xd8433c, { n: 7 });
  K.block(0, 0, 1.6, .5, 3);
}

// Metres along the line and inland of the water, room, piece: level ground without house or street in the game
const LARGE = [[120, 64, 6, stage], [402, 67, 8, waterGarden]];

export const site = {
  id: 'beach-byeonsan', x: world([[126.5297, 35.6797]])[0][0], z: world([[126.5297, 35.6797]])[0][1], show: 1000, near: 700,
  probes: world([LINE[0], LINE[2], LINE[3], LINE[4], PARK]),
  sign: housesIn,
  *build(K, { ground, streamer }) {
    const F = frames(LINE, 2);
    const free = freeOf(streamer, [...F.filter((_, i) => i % 20 === 0).map(f => off(f, -60)), world([PARK])[0]], 110);
    yield;
    const at = (s, back) => { const f = F[Math.min(F.length - 1, Math.round(s / 2))]; return [...off(f, -back), f.yaw]; };
    const [[dx, dz]] = world([DECK]);
    const clear = (x, z) => LARGE.every(([s, back]) => { const p = at(s, back); return Math.hypot(p[0] - x, p[1] - z) > 19; });
    let n = 0;
    for (let s = 24; s < 600; s += 19) {
      if (n % 10 === 9) yield;
      const [x, z] = at(s + rnd(s, 1) * 8, (n & 1 ? 40 : 54) + rnd(s, 2) * 7);
      n++;
      if (free(x, z, 2) && Math.hypot(x - dx, z - dz) > 36 && clear(x, z) && ground(x, z) > 1.2) K.at(x, ground(x, z), z, rnd(s, 3) * 6, () => strawShade(K, n));
    }
    for (const [s, back, r, f] of LARGE) {
      const [x, z, yaw] = at(s, back);
      if (free(x, z, r)) K.at(x, ground(x, z) + .3, z, yaw, () => f(K));
    }
    const [[px, pz]] = world([PARK]);
    if (free(px, pz, 4)) K.at(px, ground(px, pz), pz, 0, () => pavilion(K));
    // at the end of the sand below the park, clear of its trees
    const [hx, hz, yaw] = at(16, 26);
    if (free(hx, hz, 2)) K.at(hx, ground(hx, hz), hz, yaw, () => halfHeart(K));
  },
};
