// Mallipo beach: the walk on the sea wall, the square with the song stone, the western end stone and the water screen, and
// the red light on the mole.
//   Lines: OpenStreetMap contributors (ODbL), via Overture Maps 2026-11-18.
//   Documented: a square water screen 13 m high at the entrance and a red lighthouse at the harbour on the left (segye.com, 25 July 2020).
//   Estimates: the place of each piece on the square, shape and size of the stones, the light, the wall, paving, lamps.
import { frames, freeOf, housesIn, lamp, off, seatWall, strip, world } from './kit.js';

const BACK = [[126.14679, 36.79389], [126.14704, 36.79337], [126.14695, 36.79265], [126.14673, 36.7919], [126.14641, 36.7911], [126.14601, 36.79032], [126.1452, 36.78891], [126.14386, 36.78698], [126.14329, 36.78638], [126.14277, 36.7859], [126.14079, 36.78429], [126.13951, 36.78354]];
const SQUARE = [126.14265, 36.78597];
const LIGHT = [126.1341, 36.78636];
const STONE = 0x8c877d;

function songStone(K) {
  K.box(0, -.2, 0, 5.2, .55, 3, 0xa9a59b);
  K.rock(0, .9, 0, 1.55, STONE, { h: 1.05, n: 9, m: 5, seed: 4 });
  K.box(0, .55, 1.32, 1.9, 1.15, .14, 0x2c2e30, { top: .96 });
  // lines of the engraved verse
  K.near(() => { for (let i = 0; i < 6; i++) K.box(0, .7 + i * .15, 1.4, 1.3 - (i % 3) * .2, .035, .02, 0xcfc9b8, { skip: 'b' }); });
  K.block(0, 0, 5, 2.8, 2.4);
}
function endStone(K) {
  K.lathe(0, 0, [[1.9, -.2], [1.9, .25], [1.5, .25], [1.5, .55]], 0xa9a59b, { n: 12, cap: true });
  K.box(0, .5, 0, 1.15, 3.6, .55, 0x77736b, { top: .82 });
  K.box(0, 1.1, .28, .5, 2.4, .05, 0xd9d3c4, { skip: 'b' });
  K.block(0, 0, 2.6, 2.6, 4);
}
function waterScreen(K) {
  const s = 13;
  for (const x of [-1, 1]) K.box(x * (s / 2 - .4), -.3, 0, .8, s + .3, .9, 0xdadedd);
  K.box(0, s - .9, 0, s, .9, .9, 0xdadedd, { skip: '' });
  // threads of falling water in the open frame
  K.near(() => { for (let i = 0; i < 24; i++) K.box((i - 11.5) * .48, .3, 0, .05, s - 1.2, .02, 0xc3dbe2, { g: .3, skip: 'bt' }); });
  K.box(0, -.2, 0, s + 1, .5, 3.4, 0x8f979a);
  K.block(0, 0, s, 1.4, s);
}
function light(K) {
  K.lathe(0, 0, [[2.2, -1.5], [2.2, .6], [1.25, .6], [.95, 6.4], [1.45, 6.6], [1.45, 6.85]], 0xc23a30, { n: 12, cap: true });
  K.lathe(0, 0, [[.75, 6.85], [.75, 8.2]], 0xd8ecf0, { n: 10, g: .8 });
  K.lathe(0, 0, [[1, 8.2], [.05, 9.2]], 0xc23a30, { n: 10 });
  K.block(0, 0, 2.6, 2.6, 8);
}

export const site = {
  id: 'beach-mallipo', x: world([[126.1415, 36.7875]])[0][0], z: world([[126.1415, 36.7875]])[0][1], show: 1500, near: 1100,
  probes: world([BACK[1], BACK[5], BACK[9], BACK[11]]),
  sign: housesIn,
  *build(K, { ground, streamer }) {
    const F = frames(BACK, 4);
    const free = freeOf(streamer, F.filter((_, i) => i % 12 === 0).map(f => [f.x, f.z]));
    yield;
    yield* strip(K, ground, F, free, { a: -1.6, b: 2, tones: [0xa19c92, 0x98938a, 0x857f75], edge: 0xaaa59b });
    yield* seatWall(K, ground, F, free, { d: 2.2, h: .5, gate: 10, col: 0xb0aba0 });
    for (let i = 4; i < F.length; i += 9) {
      const [x, z] = off(F[i], -1.2);
      if (free(x, z)) K.at(x, ground(x, z), z, F[i].yaw, () => { lamp(K, 4.2, 0x4c5a63); K.block(0, 0, .3, .3, 4); });
    }
    yield;
    // the square: the pieces stand along the frame nearest to it
    const [qx, qz] = world([SQUARE])[0];
    const q = F.reduce((m, f) => Math.hypot(f.x - qx, f.z - qz) < Math.hypot(m.x - qx, m.z - qz) ? f : m);
    const along = (s, d) => [q.x + q.nz * s + q.nx * d, q.z - q.nx * s + q.nz * d];
    const put = (s, d, turn, r, f) => { const [x, z] = along(s, d); if (free(x, z, r)) K.at(x, ground(x, z), z, q.yaw + turn, () => f(K)); };
    put(-14, 5.5, Math.PI, 3, songStone);
    put(0, 6, Math.PI, 3, endStone);
    put(20, 8, Math.PI, 6, waterScreen);
    const [[lx, lz]] = world([LIGHT]);
    K.at(lx, Math.max(ground(lx, lz), 1.2), lz, 0, () => light(K));
  },
};
