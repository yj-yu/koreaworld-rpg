// Eurwangni beach: the timber walk on the rocks of the south cape, the picture frame on the sand and the boats that wait for riders.
//   Coast line: OpenStreetMap contributors (ODbL), via Overture Maps 2026-11-18.
//   Documented: a timber walk along the rocky shore and a picture spot on the sand (thetravelnews.co.kr, August 2026), banana boats and jet
//   skis for hire (place 12752 of the guide named in contributions/assets/beach-incheon-eurwangni.json).
//   Estimates: line, height and width of the walk on the rocks, shape and place of the frame, number and place of the boats.
import { gameNow } from '../../lib/game-day.js';
import { frames, freeOf, housesIn, off, world } from './kit.js';

const COAST = [[126.3717, 37.4447], [126.37152, 37.44434], [126.37126, 37.44406], [126.37087, 37.44377], [126.37046, 37.44366], [126.3701, 37.44389], [126.36917, 37.44414], [126.36846, 37.444]];
const FRAME = [126.37262, 37.4463];
const BOATS = [126.37034, 37.44838];
const SEASON = ['06-20', '09-06']; // of 2026 (khan.co.kr, 25 May 2026)
const open = () => { const day = new Date(gameNow() + 324e5).toISOString().slice(5, 10); return day >= SEASON[0] && day <= SEASON[1]; };
const WOOD = [0x9a7a56, 0x8f7050];

function* timberWalk(K, ground) {
  const F = frames(COAST, 3);
  // The deck keeps clear of the rocks: over the highest ground beside it, smoothed, never under the spring tide
  const raw = F.map(f => Math.max(...[-5, -3.5, -2].map(d => ground(...off(f, d))), 1.6) + .7);
  const Y = raw.map((_, i) => { const s = raw.slice(Math.max(0, i - 4), i + 5); return Math.max(s.reduce((a, b) => a + b, 0) / s.length, raw[i] - .4); });
  const p3 = (i, d, h) => { const [x, z] = off(F[i], d); return [x, Y[i] + h, z]; };
  for (let i = 1; i < F.length; i++) {
    if (i % 40 === 0) yield;
    K.quad(p3(i - 1, -4.5, 0), p3(i - 1, -2.5, 0), p3(i, -2.5, 0), p3(i, -4.5, 0), WOOD[i & 1], 0, [0, 1, 0]);
    K.quad(p3(i, -4.5, -.2), p3(i, -2.5, -.2), p3(i - 1, -2.5, -.2), p3(i - 1, -4.5, -.2), 0x5f4a36, 0, [0, -1, 0]);
    for (const d of [-4.5, -2.5]) {
      K.quad(p3(i - 1, d, -.2), p3(i, d, -.2), p3(i, d, .02), p3(i - 1, d, .02), 0x7a5f43);
      for (const h of [.45, 1]) K.quad(p3(i - 1, d, h), p3(i, d, h), p3(i, d, h + .08), p3(i - 1, d, h + .08), 0x8a6c4c);
      const [x, y, z] = p3(i, d, 0);
      const g = Math.min(ground(x, z), Y[i] - .3) - .5;
      K.box(x, g, z, .12, y - g + 1.1, .12, 0x6f5840, { skip: 'bt' });
    }
    // the deck carries, one step at a time
    const a = p3(i - 1, -4.5, 0);
    const b = p3(i - 1, -2.5, 0);
    const c = p3(i, -2.5, 0);
    const e = p3(i, -4.5, 0);
    K.solid([[a[0], a[2]], [b[0], b[2]], [c[0], c[2]], [e[0], e[2]]], Math.max(Y[i - 1], Y[i]), true);
  }
}
function pictureFrame(K) {
  K.box(0, -.1, 0, 4.6, .3, 2.2, 0xb9a88c);
  for (const x of [-1.9, 1.9]) K.box(x, .2, 0, .28, 3.1, .28, 0xf2f1ec);
  K.box(0, 3.3, 0, 4.08, .28, .28, 0xf2f1ec, { skip: '' });
  K.box(0, .2, -.2, 2, .45, .5, 0x3a8fb0);
  K.block(0, -.2, 2, .5, .6);
}
function banana(K, col) {
  for (const x of [-.42, .42]) K.tube([[x, .55, -2.6], [x, .32, -1.9], [x, .3, 1.7], [x, .62, 2.7]], t => .27 - Math.abs(t - .5) * .16, 0x3b6fb0, { n: 7 });
  K.tube([[0, .95, -2.5], [0, .62, -1.7], [0, .6, 1.6], [0, 1.05, 2.8]], t => .36 - Math.abs(t - .5) * .3, col, { n: 8 });
}
function jetSki(K, col) {
  K.box(0, .05, 0, 1.05, .4, 2.9, 0xeceeee, { top: .86, skip: '' });
  K.box(0, .45, -.45, .5, .42, 1.5, 0x2b2f33, { top: .8 });
  K.box(0, .45, .85, .8, .5, .9, col, { top: .6 });
  K.box(0, .98, .5, .8, .06, .08, 0x2b2f33, { skip: '' });
}

export const site = {
  id: 'beach-eurwangni', x: world([[126.3714, 37.4463]])[0][0], z: world([[126.3714, 37.4463]])[0][1], show: 900, near: 700,
  probes: world([COAST[1], COAST[4], COAST[6], FRAME, BOATS]),
  sign: ctx => housesIn(ctx) + (open() ? 2 : 0),
  *build(K, { ground, streamer }) {
    const points = world([FRAME, BOATS, ...COAST]);
    const free = freeOf(streamer, points);
    yield;
    yield* timberWalk(K, ground);
    const [[fx, fz], [bx, bz]] = points;
    if (free(fx, fz, 3)) K.at(fx, ground(fx, fz), fz, 1.35, () => pictureFrame(K));
    if (!open()) return;
    [[0, 0, banana, 0xf0c63a], [3.4, .8, banana, 0xef8f35], [8, 0, jetSki, 0xd3493c], [10.4, .5, jetSki, 0x3f9a6b], [12.8, 1, jetSki, 0x3a7fa8]].forEach(([s, d, f, col]) => {
      const x = bx + s;
      const z = bz + d + s * .28 - 16;
      if (ground(x, z) > .3) K.at(x, ground(x, z), z, .35 + Math.PI, () => f(K, col));
    });
  },
};
