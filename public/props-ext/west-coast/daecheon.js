// Daecheon beach: the walk behind the sand, the sky bike over the shore and the tower of the zip line at the north end.
//   Lines of the walk, the rail and the cable: OpenStreetMap contributors (ODbL), via Overture Maps 2026-11-18.
//   Documented: the ride is 2.3 km there and back between beach and harbour, the platform of the zip line is 52 m up on the 19th of 20 floors.
//   Estimates: kerbs and seat wall of the walk, height, piers and colours of the rail, plan and front of the tower, lamps.
import { frames, freeOf, housesIn, lamp, off, seatWall, strip, world } from './kit.js';

const WALK = [[126.50667, 36.32029], [126.5069, 36.31996], [126.5075, 36.31874], [126.50852, 36.31699], [126.50905, 36.31614], [126.50965, 36.31546], [126.51113, 36.31395], [126.51177, 36.31318], [126.51249, 36.31216], [126.51317, 36.31109], [126.51423, 36.30933], [126.51482, 36.30829], [126.51528, 36.30736], [126.51687, 36.30385], [126.51769, 36.30238], [126.51813, 36.30152], [126.51825, 36.30102], [126.51827, 36.30084], [126.51824, 36.30058], [126.51808, 36.30018], [126.51784, 36.29993]];
const RAIL = [[126.50624, 36.32072], [126.50599, 36.32103], [126.50503, 36.32218], [126.50487, 36.32232], [126.50452, 36.32248], [126.50435, 36.32261], [126.50389, 36.32299], [126.50374, 36.32307], [126.50345, 36.32317], [126.50287, 36.32327], [126.5027, 36.32334], [126.5024, 36.32354], [126.50231, 36.32358], [126.50219, 36.32362], [126.50197, 36.32364], [126.50181, 36.32371], [126.50169, 36.3238], [126.50081, 36.3246], [126.50075, 36.3247], [126.50074, 36.32483], [126.50076, 36.32487], [126.50086, 36.325], [126.50096, 36.32506], [126.50113, 36.32509], [126.50132, 36.32507], [126.50159, 36.32501], [126.5019, 36.32485], [126.50207, 36.3248], [126.50243, 36.3248], [126.50292, 36.32463], [126.50311, 36.32462], [126.5033, 36.32471], [126.50361, 36.32502], [126.50373, 36.32521], [126.50379, 36.32542]];
const ZIP = [[126.50594, 36.32091], [126.50149, 36.32379]];
const DECK = 5.2; // metres of the rail above the shore
const STEEL = 0xdfe4e6;
const BLUE = 0x3a7fa8;

function cart(K, col) {
  K.box(0, .3, 0, 1.5, .16, 2.3, 0x4a4f54, { skip: '' });
  for (const x of [-.38, .38]) {
    for (const z of [-.45, .6]) {
      K.box(x, .46, z, .55, .12, .5, col, { skip: 'b' });
      K.box(x, .58, z - .24, .55, .6, .08, col, { skip: 'b' });
    }
  }
  for (const x of [-.7, .7]) for (const z of [-.9, .9]) K.box(x, .4, z, .05, 1.5, .05, STEEL, { skip: 'bt' });
  K.box(0, 1.9, 0, 1.7, .08, 2.3, col, { skip: '' });
}

function* rail(K, ground) {
  const F = frames(RAIL, 7);
  const level = F.map(f => Math.max(ground(f.x, f.z), 0) + DECK);
  // no bumps: the highest ground of the neighbourhood, then smoothed
  const high = level.map((_, i) => Math.max(...level.slice(Math.max(0, i - 5), i + 6)));
  const Y = high.map((_, i) => { const s = high.slice(Math.max(0, i - 6), i + 7); return s.reduce((a, b) => a + b, 0) / s.length; });
  const p3 = (i, d, h) => { const [x, z] = off(F[i], d); return [x, Y[i] + h, z]; };
  for (let i = 1; i < F.length; i++) {
    if (i % 40 === 0) yield;
    const strip = (a, b, h, col) => K.quad(p3(i - 1, a, h), p3(i - 1, b, h), p3(i, b, h), p3(i, a, h), col, 0, [0, 1, 0]);
    const side = (d, lo, hi, col) => K.quad(p3(i - 1, d, lo), p3(i, d, lo), p3(i, d, hi), p3(i - 1, d, hi), col);
    strip(-2.1, 2.1, 0, 0x8f989c);
    K.quad(p3(i, -2.1, -.4), p3(i, 2.1, -.4), p3(i - 1, 2.1, -.4), p3(i - 1, -2.1, -.4), 0x7b8488, 0, [0, -1, 0]);
    for (const d of [-2.1, 2.1]) {
      side(d, -.4, .02, BLUE);
      side(d, .95, 1.02, STEEL);
      side(d, .5, .54, STEEL);
    }
    for (const d of [-1.55, -.55, .55, 1.55]) strip(d - .05, d + .05, .12, 0x5d5148);
    K.near(() => {
      for (const d of [-2.1, 2.1]) { const [x, y, z] = p3(i, d, 0); K.box(x, y, z, .06, 1, .06, STEEL, { skip: 'bt' }); }
    });
    if (i % 2 !== 1) continue;
    const g = Math.min(ground(F[i].x, F[i].z), 0) - 1.2;
    K.at(F[i].x, 0, F[i].z, F[i].yaw, () => {
      K.cyl(0, g, 0, .42, Y[i] - .75 - g, 0xc4c6c3, { n: 7, cap: false });
      K.box(0, Y[i] - .8, 0, .7, .42, 3.6, 0xc4c6c3, { skip: 't' });
      K.block(0, 0, .8, .8, Y[i] - .4);
    });
  }
  const cols = [0xd65a3a, 0xe3b23a, 0x3f9a6b, 0x3a7fa8];
  for (let k = 0; k < 7; k++) {
    const i = k < 4 ? 1 + k : 20 + k * 17;
    if (!F[i]) continue;
    const [x, z] = off(F[i], k & 1 ? 1.05 : -1.05);
    K.at(x, Y[i], z, F[i].yaw + (k & 1 ? 1 : -1) * Math.PI / 2, () => cart(K, cols[k % 4]));
  }
  // the station: a roof over the first carts and a stair down to the walk
  const f = F[2];
  K.at(f.x, Y[2], f.z, f.yaw, () => {
    for (const x of [-9, 0, 9]) for (const z of [-3.4, 3.4]) K.box(x, -5.6, z, .25, 8.8, .25, STEEL, { skip: 'bt' });
    K.box(0, 3.2, 0, 21, .28, 8.4, 0xeef0ee, { skip: '' });
    for (const z of [-2.9, 2.9]) K.box(0, -.3, z, 20, .3, 1.6, 0xa9a59b, { skip: '' });
  });
}

function tower(K) {
  const H = 52;
  K.box(0, -1, 0, 11, H + 1, 9, 0xe8e9e6);
  // lift shaft and stair in a second colour, bands of windows on the sea side
  K.box(-4.2, -1, 0, 3.4, H + 8, 9.6, BLUE);
  K.near(() => {
    for (let i = 1; i < 18; i++) {
      K.box(1.4, i * 2.75, 4.55, 7, 1.3, .08, 0x4d6a7a, { g: i % 3 ? .25 : .5, skip: 'b' });
      K.box(1.4, i * 2.75, -4.55, 7, 1.3, .08, 0x4d6a7a, { g: i % 4 ? .15 : .45, skip: 'b' });
    }
  });
  // platform of the zip line, the floor with the sky walk above it
  K.box(1, H, 1.5, 13, .35, 12, 0xa7adaf, { skip: '' });
  for (const [x, z, w, d] of [[1, 7.4, 13, .06], [-5.4, 1.5, .06, 12], [7.4, 1.5, .06, 12]]) K.box(x, H + .35, z, w, 1.15, d, 0xbcd6dd, { skip: '' });
  K.box(1.4, H + 3.4, 0, 9, .4, 9.6, 0xe8e9e6, { skip: '' });
  for (const x of [-2, 5]) for (const z of [-3.8, 3.8]) K.box(x, H + .3, z, .3, 3.2, .3, STEEL, { skip: 'bt' });
  K.block(0, 0, 11, 9.6, H + 8);
}

export const site = {
  id: 'beach-daecheon', x: world([[126.5112, 36.3133]])[0][0], z: world([[126.5112, 36.3133]])[0][1], show: 2300, near: 1700,
  probes: world([WALK[0], WALK[5], WALK[10], WALK[14], RAIL[12], RAIL[24]]),
  sign: housesIn,
  *build(K, { ground, streamer }) {
    const F = frames(WALK, 8);
    const free = freeOf(streamer, F.filter((_, i) => i % 6 === 0).map(f => [f.x, f.z]));
    yield;
    // The walk itself is a path of the map and drawn by the game: a granite kerb on the land side, a wall to sit on towards the sand
    const granite = { lift: .2, band: 4, tones: [0xb3aea3, 0xaaa59a, 0x9d988d], edge: 0xa29d92 };
    yield* strip(K, ground, F, free, { a: -3.3, b: -2.5, ...granite });
    yield* seatWall(K, ground, F, free, { d: 2.75, h: .5, gate: 5, col: 0xb5b0a5 });
    for (let i = 2; i < F.length; i += 5) {
      const [x, z] = off(F[i], -3.6);
      if (free(x, z)) K.at(x, ground(x, z), z, F[i].yaw, () => { lamp(K); K.block(0, 0, .3, .3, 4); });
    }
    yield;
    yield* rail(K, ground);
    const [[ax, az], [bx, bz]] = world(ZIP);
    const ay = ground(ax, az);
    const by = Math.max(ground(bx, bz), 0) + 6;
    const yaw = Math.atan2(bx - ax, bz - az);
    // The map has the low wing of the same building here and no height for the tower: it rises out of that roof
    K.at(ax, ay, az, yaw, () => tower(K));
    const n = Math.hypot(bx - ax, bz - az);
    for (const d of [-1.8, -.6, .6, 1.8]) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const sag = 14 * t * (1 - t);
        pts.push([ax + (bx - ax) * t + (bz - az) / n * d, ay + 54 + (by + 3 - ay - 54) * t - sag, az + (bz - az) * t - (bx - ax) / n * d]);
      }
      K.tube(pts, .035, 0x40464a, { n: 3 });
    }
    K.at(bx, by, bz, yaw, () => {
      K.box(0, -.3, 0, 9, .3, 8, 0xa58a66, { skip: '' });
      for (const x of [-4, 4]) for (const z of [-3.4, 3.4]) K.box(x, -8, z, .3, 11.4, .3, STEEL, { skip: 'bt' });
      K.box(0, 3.4, 0, 9.4, .22, 8.4, BLUE, { skip: '' });
    });
  },
};
