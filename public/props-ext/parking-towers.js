// Mechanical parking towers (기계식 주차타워) beside office and commercial buildings of about 6 to 15 storeys: a windowless shaft clad in
//   ribbed sheet steel, as high as the building or a little higher, with one car door at its foot. Seoul had none.
//   Who: buildings of trade and offices (kinds 3 and 6, and 2 with a shop front), 18 to 50 m high, with ordinary drawn walls (no landmark, model
//   or glass tower), and SHARE of those with room for one. Which buildings really have one is not in any public data: share, place,
//   colours and sizes are estimates (추정).
//   Where: on a free strip of ground against a side or rear wall without a shop front, 6 m or more deep. The door looks along open ground to a
//   street within REACH metres. Never on a road or pavement, in a building, before a shop front, on a parked car, tree, lamp, pole, bus stop
//   or another solid thing, never across a passage people walk through, and never where a shop sign hangs on the wall behind. Its edges stand on the lines between the windows of that wall where they can.
//   Drawing: the shared street box pool (box-pool.js): no draw call. The ribbed skin is the ribbed steel leaf of box-surface.js, hung upside
//   down, which is its smooth paint with grey rain runs. About 95 boxes within CLOSE metres, 30 to 40 beyond MID. The shaft is solid.
//   Out of the main bundle (public/props-ext, loaded by wall-parts.js).
import { boxPool } from './box-pool.js';
import { hash, isBldg, parkedIn, segGridSteps, swapExtra } from './alley-life.js';
import { wallReader } from './house-gates.js';
import { signsRev, wallSigns } from './wall-signs.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

export const SHARE = .5, REACH = 15, LOW = 18, HIGH = 50, DEEP = [5.9, 6.9];
const lerp = (a, b, t) => a + (b - a) * t;

// Does the ground round a tower stay in one piece? A shaft in a gap between two houses must not close the way through it: every open spot at
//   its walls that could be reached from the door before must still be reached past it within AWAY metres, on a grid of STEP metres.
const AWAY = 18, STEP = .9;
export function* keepsWay({ x, z, ux, uz, nx, nz, w, d }, free) {
  const R = Math.ceil(AWAY / STEP), N = 2 * R + 1, map = new Uint8Array(N * N); // 0 closed, 1 open, 2 the shaft
  for (let i = 0; i < N * N; i++) {
    const u = (i % N - R) * STEP, v = (Math.floor(i / N) - R) * STEP;
    if (free(x + ux * u + nx * v, z + uz * u + nz * v)) map[i] = Math.abs(u) < w / 2 + .4 && Math.abs(v) < d / 2 + .4 ? 2 : 1;
    if (i % 200 === 199) yield;
  }
  const walk = shut => {
    const seen = new Uint8Array(N * N), todo = [];
    for (let v = 0; v < R && !todo.length; v++) { const i = (R + v) * N + R; if (map[i] === 1) { todo.push(i); seen[i] = 1; } }
    while (todo.length) {
      const i = todo.pop(), a = i % N;
      for (const j of [a ? i - 1 : -1, a < N - 1 ? i + 1 : -1, i - N, i + N]) if (map[j] && !seen[j] && !(shut && map[j] === 2)) { seen[j] = 1; todo.push(j); }
    }
    return seen;
  };
  const before = walk(false);
  yield;
  const after = walk(true);
  let lost = 0; // a corner of one or two cells behind the shaft is no way
  for (let i = 0; i < N * N; i++) lost += map[i] === 1 && before[i] && !after[i];
  return lost * STEP * STEP < 6;
}

// The place for a tower at building b, or null: { x, z (middle), ux, uz (to the right as one looks out of the door), nx, nz (out of the door),
//   w, d (width and depth), cx, cz (middle of the building) }.
//   faceAt, free: wallReader. road(x, z, pad): class of the road there, 9 off the roads. clear(x, z): no other thing stands there.
//   ground(x, z): plain ground, no road surface or pavement
export function* towerSpot(b, faceAt, free, road, clear, ground, seed) {
  const P = b.pts, n = P.length >> 1, open = (x, z) => free(x, z) && road(x, z, .4) > 8 && ground(x, z) && clear(x, z);
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], dx = P[j * 2] - x, dz = P[j * 2 + 1] - z, L = Math.hypot(dx, dz);
    if (L < DEEP[0] || b.tops?.[i] != null) continue; // a shop front
    const f = faceAt(x + dx / 2, z + dz / 2);
    if (!f || f[0][f[1] + 10] > .8) continue; // glass, a model, or a wall over a shop front
    yield;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, bay = L / Math.max(1, Math.round(Math.abs(f[0][f[1] + 7] - f[0][f[1] + 6])));
    // along the wall in whole window bays, from both ends inwards
    let w = Math.ceil(5.95 / bay) * bay;
    if (w > 7.6 || w > L) w = Math.min(L, 6.5);
    const steps = Math.min(6, Math.floor((L - w) / bay + 1e-6));
    const d = lerp(DEEP[0], DEEP[1], hash(seed + i, 5));
    for (let k = 0; k <= steps; k++) for (const end of [0, 1]) {
      yield;
      const t = end ? L - w / 2 - k * bay : w / 2 + k * bay, bx = x + ux * t, bz = z + uz * t;
      let ok = true;
      for (let a = -.5; ok && a <= .501; a += .125) for (let e = .35; ok && e <= d + .6; e += e > d - .4 && e < d ? .3 : .85) ok = open(bx + ux * a * (w + .7) + nx * e, bz + uz * a * (w + .7) + nz * e);
      if (!ok) continue;
      const mx = bx + nx * (d / 2 + .03), mz = bz + nz * (d / 2 + .03);
      // out of the wall, or along it to either side
      for (const [ox, oz, half, wide] of [[nx, nz, d / 2, w], [ux, uz, w / 2, d], [-ux, -uz, w / 2, d]]) {
        let reach = 0;
        for (let e = .7; e <= REACH && !reach; e += .7) {
          const X = mx + ox * (half + e), Z = mz + oz * (half + e);
          if (road(X, Z, 0) < 7) reach = e;
          else if (![-1.35, 0, 1.35].every(a => free(X - oz * a, Z + ox * a) && clear(X - oz * a, Z + ox * a))) break;
        }
        // near the street, but with room for the car to turn off it
        if (!reach || reach < 1.2) continue;
        const score = reach + k * 1.5 + 4 * hash(seed + i * 7 + end, 6);
        if (best && score >= best.score) continue;
        const q = { x: mx, z: mz, ux: oz, uz: -ox, nx: ox, nz: oz, w: wide, d: half * 2, reach, wall: [bx, bz, nx, nz, w], cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, score };
        if (yield* keepsWay(q, free)) best = q;
      }
    }
  }
  return best;
}

// The first question about the ground of a tile builds its table in one go, 10 ms and more downtown. This builds it in steps, for all round building b
export function* warm(coll, b, m = 24) {
  for (const x of [b.x0 - m, b.x1 + m]) for (const z of [b.z0 - m, b.z1 + m]) for (let n = 0; n < 200 && coll.warmAt?.(x, z, .4) === false; n++) yield;
}

// Which buildings may have one, before the share is drawn
export const suits = (b, h) => isBldg(b) && !b.gw && !b.ridge && !b.pil && !b.porch && !b.open && h > LOW && h < HIGH && (b.k === 3 || b.k === 6 || b.k === 2 && !!b.tops);
export const seedOf = b => Math.round((b.x0 + b.x1) * 2) * 7919 + Math.round((b.z0 + b.z1) * 2);
export const wanted = seed => hash(seed, 1) < SHARE;
// the four corners of a tower, grown by m
export const corners = (q, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [q.x + q.ux * a * (q.w / 2 + m) + q.nx * c * (q.d / 2 + m), q.z + q.uz * a * (q.w / 2 + m) + q.nz * c * (q.d / 2 + m)]);
// Shop fronts keep the ground before them: strips [x, z, ux, uz, half length] of the walls with a shop window
export function shopStrips(list) {
  const out = [];
  for (const b of list) if (b.tops) for (const i in b.tops) {
    const n = b.pts.length >> 1, j = (+i + 1) % n, x = b.pts[i * 2], z = b.pts[i * 2 + 1], dx = b.pts[j * 2] - x, dz = b.pts[j * 2 + 1] - z, L = Math.hypot(dx, dz) || 1;
    out.push([x + dx / 2, z + dz / 2, dx / L, dz / L, L / 2]);
  }
  return out;
}
export const FRONT_ROOM = 2.6;
export const beforeShop = (strips, x, z) => strips.some(([a, b, ux, uz, h]) => { const dx = x - a, dz = z - b; return Math.abs(dx * uz - dz * ux) < FRONT_ROOM && Math.abs(dx * ux + dz * uz) < h; });

// Colours in linear light: skin, bands and corners, door
const SKINS = [[[.5, .51, .5], [.3, .32, .33], [.6, .6, .57]], [[.4, .42, .43], [.2, .22, .24], [.62, .63, .62]], [[.33, .4, .46], [.62, .64, .64], [.6, .61, .6]], [[.5, .475, .41], [.24, .25, .25], [.5, .5, .47]], [[.6, .64, .67], [.09, .17, .32], [.62, .64, .65]]];
const DARK = [.03, .032, .035], STEEL = [.33, .34, .34], CONCRETE = [.36, .35, .32], YELLOW = [.72, .43, .03], BLUE = [.02, .1, .4], PAPER = [.8, .81, .8];
export const DOOR = [2.7, 2.45]; // the car opening; 2.3 m is a common least width for middle sized cars (추정)
const SHEET = .099, RIB = .302; // door leaf, and the thickness of the ribbed leaf in box-surface.js

// Boxes [x, y, z, sx, sy, sz, colour, level, turn, about] of a tower, middle on the ground, door toward +z, h metres high.
//   level: 0 always, .5 within MID, 1 within NEAR, 2 within CLOSE. turn: radians about y, or about z where about is 1. flat: ground without a slope before the door.
export function towerBoxes(w, d, h, seed, flat = false) {
  const B = [], r = k => hash(seed, 20 + k), [skin, band, door] = SKINS[Math.floor(r(0) * SKINS.length)];
  const put = (x, y, z, sx, sy, sz, c, level = 0, turn = 0, about = 0) => B.push([x, y, z, sx, sy, sz, c, level, turn, about]);
  const W = w - .1, D = d - .1, half = RIB / 2 + .05, [dw, dh] = DOOR, sill = dh + .5;
  // ribbed sheets in lengths of up to 9 m, a flashing round the shaft over each joint
  const n = Math.max(2, Math.ceil(h / 9)), step = h / n, top = r(1) < .35 ? band : skin;
  for (let i = 0; i < n; i++) {
    const a = i ? i * step - .02 : -.6, b = (i + 1) * step, y = (a + b) / 2, s = b - a, c = i === n - 1 ? top : skin;
    for (const e of [-1, 1]) put(e * (w / 2 - half), y, 0, D, s, RIB, c, 0, e * Math.PI / 2);
    put(0, y, -d / 2 + half, W, s, RIB, c, 0, Math.PI);
    if (i) { put(0, y, d / 2 - half, W, s, RIB, c); put(0, a + .16, 0, w - .06, .34, d - .06, band); }
  }
  put(0, (sill + step) / 2, d / 2 - half, W, step - sill, RIB, skin);
  put(0, sill + .16, 0, w - .06, .34, d - .06, skin);
  const side = (W - dw) / 2;
  for (const e of [-1, 1]) put(e * (dw + side) / 2, sill / 2 - .3, d / 2 - half, side, sill + .6, RIB, skin);
  for (const e of [-1, 1]) for (const g of [-1, 1]) put(e * (w / 2 - .09), h / 2 - .3, g * (d / 2 - .09), .18, h + .6, .19, band, 1);
  put(0, h + .08, 0, w + .16, .34, d + .16, band);
  put(0, -.24, 0, w + .1, .7, d + .1, CONCRETE);
  // the door: four sheets that slide up, in a steel frame, with a narrow window at eye height
  put(0, dh / 2 + .08, d / 2 - .19, dw, dh + .1, SHEET, door);
  for (let i = 1; i < 4; i++) put(0, .1 + dh / 4 * i, d / 2 - .137, dw, .035, .012, DARK, 1);
  put(-dw * .24, 1.55, d / 2 - .137, .5, .22, .013, DARK, 1);
  for (const e of [-1, 1]) put(e * (dw / 2 + .08), dh / 2, d / 2 - .02, .16, dh + .3, .16, STEEL, 1);
  put(0, dh + .33, d / 2 - .01, dw + .32, .36, .22, STEEL);
  for (const e of [-1, 1]) put(e * (dw / 2 + .09), .62, d / 2 + .055, .2, 1.1, .1007, YELLOW, 1);
  // lamps: a tube light under the hood, a red and a green one beside the door
  put(0, dh + .12, d / 2 + .08, .9, .05, .08, [4.55, .9, .85], 1);
  const hand = r(2) < .5 ? -1 : 1, at = hand * (dw / 2 + .52);
  put(at, 2.32, d / 2 + .04, .2, .42, .12, DARK, 1);
  put(at, 2.42, d / 2 + .105, .12, .12, .02, [.55, .02, .015], 2); put(at, 2.22, d / 2 + .105, .12, .12, .02, [.03, .3, .08], 2);
  // control box with its screen and buttons
  put(at, 1.28, d / 2 + .06, .4, .56, .16, PAPER, 1);
  put(at, 1.4, d / 2 + .143, .26, .16, .012, DARK, 2); put(at, 1.16, d / 2 + .143, .2, .14, .012, STEEL, 2);
  // louvres under the roof, on the front and both sides
  const lw = Math.min(2.1, w * .32);
  for (const [x, z, t] of [[-w * .22, d / 2, 0], [w * .22, d / 2, 0], [w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]]) {
    const c = Math.cos(t), s = Math.sin(t), out = (o, dy, sx, sy, sz, col, level) => put(x + s * o, h - 1.55 + dy, z + c * o, sx, sy, sz, col, level, t);
    out(0, 0, lw, .95, .06, DARK, 0);
    for (let i = -2; i <= 2; i++) out(.03, i * .19, lw, .1, .07, STEEL, 1);
  }
  // the sign over the door: a white P and the word for parking on a blue board
  const y = Math.min(step - .75, dh + 1.35), z = d / 2 + .06, s = .62, lit = [4.5, .9, .9]; // a red over 4 shines after dark (box-surface.js)
  put(0, y, z - .03, 2.5, .95, .12, BLUE);
  const ink = (x, v, sx, sy, turn = 0) => put(x, y + v, z + .036, sx * s, sy * s, .02 + (turn ? .003 : 0), lit, x < 0 && !turn && sx < .6 && sy > .13 ? 0 : .5, turn, 1);
  for (const [a, b, sx, sy] of [[-1.28, 0, .17, 1.1], [-1.02, .47, .5, .16], [-1.02, -.02, .5, .16], [-.76, .225, .17, .6]]) ink(a * .7, b * .62, sx, sy);
  const c = .12;
  ink(.05, .3, .7, c); ink(-.045, .17, .5, c, .85); ink(.145, .17, .5, c, -.85); // ㅈ
  ink(.05, -.1, .82, c); ink(.05, -.21, c, .32); // ㅜ
  ink(.68, .33, .22, c); ink(.68, .21, .62, c); ink(.6, .03, .6, c, .95); ink(.77, .03, .6, c, -.95); // ㅊ
  ink(.98, .02, c, 1.2); ink(1.05, .03, .24, c); // ㅏ
  // striped posts at the corners of the shaft
  for (const e of [-1, 1]) put(e * (w / 2 - .25), .36, d / 2 + .45, .1007, 1.22, .1007, YELLOW, 1);
  // turntable: a steel disc of twelve sides, flush with the ground, in a dark ring
  if (flat) for (const [R, up, col] of [[2.05, .008, DARK], [1.95, .016, [.2, .205, .205]]]) for (let i = 0; i < 6; i++)
    put(0, up - .05, d / 2 + 2.75, 2 * R * Math.cos(Math.PI / 12), .1, 2 * R * Math.sin(Math.PI / 12), col, 1, i * Math.PI / 6);
  return B;
}

// FAR: the boards of the shops are laid out up to 260 m away (src/sidewalk-boards.js)
const FAR = 255, FAR_LOW = 180, WAIT = 5000, MID = 130, NEAR = 50, CLOSE = 30, MAX = 420, KEY = 'parking-towers';
export function createParkingTowers({ THREE }, scene, relief) {
  const G = () => globalThis.__game, tiles = new Map(), PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3(), stats = scene.userData.parkingTowers = { list: [], boxes: 0, ms: 0 };
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  let pool = null, key = '', owner = null, solid = [], again = 0, dead = false, waiting = false;

  function* compute(t) {
    const { tx, tz, F, own, parked } = t, g = G(), st = g.streamer, H = g.heightAt, coll = st.collider, out = [];
    const { faceAt, free } = yield* wallReader(F, coll, tx, tz), road = yield* segGridSteps((a, b) => st.roadsOfChunk(a, b), tx, tz, [tx * 500 - 40, tz * 500 - 40, tx * 500 + 540, tz * 500 + 540]);
    const strips = [];
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { yield; strips.push(...shopStrips(coll.byChunk.get(tx + a + ',' + (tz + b)) || [])); }
    yield;
    for (const b of own) {
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, seed = seedOf(b);
      if (!isBldg(b) || !suits(b, b.top - H(cx, cz)) || !wanted(seed)) continue;
      yield* warm(coll, b);
      const R = Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 24, near = strips.filter(q => Math.hypot(q[0] - cx, q[1] - cz) < R + q[4]), cars = parked.filter(q => Math.abs(q[0] - cx) < R && Math.abs(q[1] - cz) < R);
      const clear = (x, z) => !cars.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.4) && g.coverAt?.(x, z) !== 3;
      const q = yield* towerSpot(b, faceAt, free, road, clear, (x, z) => !beforeShop(near, x, z) && coll.kindAt(x, z) === 0, seed);
      if (!q || out.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 11)) continue;
      // level enough to build on, and the door at the height of the ground before it
      const y = H(q.x + q.nx * (q.d / 2 + .4), q.z + q.nz * (q.d / 2 + .4)), ys = corners(q, .1).map(c => H(...c)), e = q.d / 2;
      if (Math.max(...ys) - y > .9 || y - Math.min(...ys) > .55) continue;
      const flat = q.reach > 4.9 && [-2, 0, 2].every(a => [.7, 2.7, 4.8].every(o => Math.abs(H(q.x + q.nx * (e + o) + q.ux * a, q.z + q.nz * (e + o) + q.uz * a) - y) < .05));
      const h = b.top - y + 1.4 + hash(seed, 7) * 1.7, P = corners(q), xs = P.map(p => p[0]), zs = P.map(p => p[1]);
      Object.assign(q, { y, h, id: seed, roof: b.top, B: towerBoxes(q.w, q.d, h, seed, flat), top: Math.max(...ys) });
      q.solid = { pts: new Float32Array(P.flat()), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top: y + h, ptower: 1 };
      out.push(q);
      yield;
    }
    return out;
  }

  // What came later than the walls: signs, trees, lamps, poles, boards before the shops and other solid things. Asked once, before the
  //   tower is first shown, so none vanishes in front of the player.
  function blocked(q, g, signs) {
    const [bx, bz, nx, nz, w] = q.wall, coll = g.streamer.collider, P = [], lane = q.reach;
    if (signs.hit(bx, bz, nx, nz, q.y, q.roof, w / 2 + .1)) return true;
    // in the shaft, or in the way of a car before the door
    const inside = (x, z, m) => { const dx = x - q.x, dz = z - q.z, a = Math.abs(dx * q.ux + dz * q.uz), o = dx * q.nx + dz * q.nz; return Math.abs(o) < q.d / 2 + m && a < q.w / 2 + m || o > 0 && o < q.d / 2 + lane && a < DOOR[0] / 2 + m; };
    for (const [list, m] of [[g.streamer.boulevardTrees, 1], [g.streetlights?.lamps, .5], [g.streetPoles?.items, .5], [g.busStops?.stops, 3], [g.boards?.items, .5], [g.boards?.life?.items, .3], [g.alleyPots?.items, .7]]) for (const p of list || []) if (inside(p.x, p.z, m)) return true;
    for (let a = -1; a <= 1; a += .5) for (let c = -.8; c <= 1; c += .45) P.push([a * q.w * .47, c * q.d * .47]);
    for (let c = .5; c < lane; c += .8) for (const a of [-1.2, 0, 1.2]) P.push([a, q.d / 2 + c]);
    return P.some(([a, c]) => coll.hits?.({ x: q.x + q.ux * a + q.nx * c, z: q.z + q.uz * a + q.nz * c }, .15));
  }
  function draw(px, pz) {
    const g = G(), R = low || g.mobile?.lowSpecActive ? FAR_LOW : FAR, near = [], signs = wallSigns(g.streamer);
    waiting = false;
    for (const t of tiles.values()) for (const q of t.list) {
      const d = Math.hypot(q.x - px, q.z - pz);
      if (d > R) { q.on = q.on && d < R + 40; q.at = 0; continue; }
      // give the boards and trees round it time to come in
      if (!q.on && performance.now() - (q.at ||= performance.now()) < WAIT) { waiting = true; continue; }
      if (q.on || !blocked(q, g, signs)) near.push([d, q]);
    }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    const shown = [], now = [];
    for (const [d, q] of near) {
      if (shown.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 11)) continue; // two buildings, one yard
      const level = d < CLOSE ? 2 : d < NEAR ? 1 : d < MID ? .5 : 0, B = q.B.filter(b => b[7] <= level);
      if (n + B.length > MAX) break;
      T.makeRotationY(Math.atan2(q.nx, q.nz)).setPosition(q.x, q.y, q.z);
      for (const [x, y, z, sx, sy, sz, c, , turn, about] of B) {
        // skin and door hang upside down: smooth paint without rust (box-surface.js)
        if (about) M.makeRotationZ(turn); else { M.makeRotationY(turn); if (sz === RIB || sz === SHEET) M.multiply(FLIP); }
        M.setPosition(x, y, z).premultiply(T).scale(S.set(sx, sy, sz)).toArray(PM, n * 16); PC.set(c, n * 3); n++;
      }
      q.on = true; shown.push(q); now.push(q.solid);
    }
    if (owner !== g.streamer.collider) { owner?.removeExtra(solid); solid = []; owner = g.streamer.collider; }
    swapExtra(owner, solid, now); solid = now;
    stats.list = shown; stats.boxes = n;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set(KEY, PM, PC, n);
  }
  const FLIP = new THREE.Matrix4().makeRotationZ(Math.PI);

  // At most 1 ms at a time
  function pump() {
    again = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !st.roadsOfChunk || !g.heightAt) return;
    const t0 = performance.now(), at = v => Math.floor(v / 500);
    let changed = false;
    for (const [k, t] of tiles) if (relief.faces(k) !== t.F || st.collider.byChunk.get(k) !== t.own || Math.abs(at(P.x) - t.tx) > 1 || Math.abs(at(P.z) - t.tz) > 1) { tiles.delete(k); changed = true; }
    for (let tx = at(P.x - FAR); tx <= at(P.x + FAR); tx++) for (let tz = at(P.z - FAR); tz <= at(P.z + FAR); tz++) {
      const k = tx + ',' + tz, F = relief.faces(k), own = st.collider.byChunk.get(k);
      if (!F || !own || tiles.has(k)) continue;
      const t = { tx, tz, F, own, job: null, list: [] };
      tiles.set(k, t);
      parkedIn(tx, tz).then(parked => { if (tiles.get(k) === t) { t.parked = parked; t.job = compute(t); } });
    }
    work: for (const t of tiles.values()) while (t.job) {
      const r = t.job.next();
      if (r.done) { t.job = null; t.list = r.value; changed = true; }
      if (performance.now() - t0 > 1) { if (t.job) again = nextTurn(pump); break work; }
    }
    const next = Math.round(P.x / 12) + ',' + Math.round(P.z / 12) + ',' + signsRev(st);
    if (changed || waiting || next !== key) { key = next; draw(P.x, P.z); }
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!again) pump(); }, 700);
  return { dispose() { dead = true; clearInterval(timer); dropTurn(again); tiles.clear(); owner?.removeExtra(solid); if (pool) { pool.clear(KEY); pool.release(); pool = null; } delete scene.userData.parkingTowers; } };
}
