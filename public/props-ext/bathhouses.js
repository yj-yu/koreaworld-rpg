// Neighbourhood bathhouses (동네 목욕탕): the tall chimney over the roofs and the tiled way in. The game had their name boards but nothing else.
//   Chimney: 16 to 28 m high, of painted concrete, of red brick or round, in three lengths that grow thinner, with steel bands, a ladder with
//   a back guard, sooty mouth, a flue from the boiler room and the steam mark over the word 목욕탕 in faded paint on two sides.
//   Where: bathhouses-data.js, written by scripts/build-bathhouses.mjs from the registered bathhouses of the map. That a chimney is still
//   there, its place, height, build and lettering are estimates (추정). Reported chimneys of such baths are 11 to 30 m high.
//   Way in: at the wall bay under the board of a registered bath in a building up to TALL m high: pale tiles, a door for men and one for women with
//   frosted glass, between them the ticket window with its counter and a board of prices without numbers, a small tiled canopy, and
//   a steam mark sign on an arm where no other sign hangs. Everything about it is an estimate (추정). No name is written, the boards show those.
//   Left out where another shop's board hangs over the bay or the ground falls more than SLOPE m along it.
//   Frame: x to the right as seen from the street, y up, z out of the wall. The wall behind a chimney lies on -z.
//   Drawing: the shared street box pool (box-pool.js), +0 draw calls, 12 triangles a box; view-cull.js drops what is out of view.
//   A chimney is seen from FAR metres in 5 to 13 boxes, its letters from LETTERS metres, bands and ladder close by. The shaft is solid.
//   None stands in a tree, lamp, pole, bus stop or street board.
import { boxPool } from './box-pool.js';
import { hash, isBldg, pip, swapExtra } from './alley-life.js';
import { wallSigns, signsRev } from './wall-signs.js';
import { CHIMNEYS } from './bathhouses-data.js';

const { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round } = Math;
export const FAR = 900, LETTERS = 260, MID = 110, NEAR = 32, FRONTS = 110, TALL = 23, SLOPE = .4, MAX = 2600, CHECK = 320, SURE = 120;
const FAR_LOW = 600, KEY = 'bathhouses', BRICKWORK = .2313; // a depth that box-surface.js lays with bricks, or with pale tiles 390 x 190 mm
const STEEL = [.34, .345, .34], RUST = [.2, .13, .09], DARK = [.035, .035, .036], CONCRETE = [.36, .35, .32], WHITE = [.6, .6, .57], ALU = [.5, .51, .51], RED = [.5, .05, .04], BLUE = [.045, .13, .36], LIT = [4.35, .9, .9];
const SKIN = [[.45, .435, .39], [.5, .47, .4], [.4, .42, .42], [.45, .4, .34]], BRICK = [.29, .122, .08], BRICK_FAR = [.178, .102, .08], TILE = [[.7, .74, .72], [.6, .72, .76], [.76, .71, .6], [.62, .73, .64]];
const tint = (c, k) => c.map(v => v * k);

// Letters in a unit cell, y up: strokes x0 y0 x1 y1, ['o', x, y, r] a ring
const M = [[.22, .95, .78, .95], [.22, .67, .78, .67], [.22, .67, .22, .95], [.78, .67, .78, .95]], K = [[.2, .3, .8, .3], [.8, .3, .8, .03]], A = [[.78, .97, .78, .44], [.78, .72, .97, .72]], O = [['o', .5, .19, .15]];
export const GLYPH = {
  목: [...M, [.5, .65, .5, .48], [.06, .47, .94, .47], ...K],
  욕: [['o', .5, .84, .125], [.34, .64, .34, .49], [.66, .64, .66, .49], [.06, .47, .94, .47], ...K],
  탕: [[.1, .94, .6, .94], [.1, .74, .56, .74], [.1, .53, .62, .53], [.1, .53, .1, .94], ...A, ...O],
  남: [[.14, .94, .14, .56], [.14, .56, .6, .56], ...A, [.24, .32, .78, .32], [.24, .05, .78, .05], [.24, .05, .24, .32], [.78, .05, .78, .32]],
  여: [['o', .3, .5, .2], [.84, .03, .84, .97], [.54, .64, .84, .64], [.54, .38, .84, .38]],
};
// The steam mark: a bowl open at the top, three plumes
const BOWL = [[.3, .52, .1, .4], [.1, .4, .1, .24], [.1, .24, .3, .08], [.3, .08, .7, .08], [.7, .08, .9, .24], [.9, .24, .9, .4], [.9, .4, .7, .52]];
const PLUMES = [.3, .5, .7].flatMap((x, i) => { const u = i === 1 ? .12 : 0, y = .26 + u / 2; return [[x, y, x - .06, y + .19], [x - .06, y + .19, x + .05, y + .4], [x + .05, y + .4, x, y + .6]]; });

// Boxes [x, y, z, sx, sy, sz, colour, from, to, turn, roll, face]: drawn at the levels from .. to. Levels: 0 far, 1 letters, 2 MID, 3 NEAR.
//   face: the side `turn` a letter looks to, or undefined. Letters on the far side of the eye are not drawn.
export function maker(B = []) {
  // box-surface.js reads a depth that ends in .27 cm on these boxes as window glass: only on purpose
  const plain = d => { const f = d * 100 - floor(d * 100); return f > .22 && f < .32 ? d + .0012 : d; };
  // and these heights as food on a stall
  const high = h => [.0451, .0401, .0261, .0127, .0137].some(v => abs(h - v) < .0004) ? h + .0012 : h;
  const m = {
    B,
    box(x, y, z, sx, sy, sz, c, from = 0, to = 3, turn = 0, roll = 0, face) { B.push([x, y, z, sx, high(sy), plain(sz), c, from, to, turn, roll, face]); },
    glass(x, y, z, sx, sy, c, from = 0) { B.push([x, y, z, sx, sy, .0827, c, from, 3, 0, 0]); },
    // Strokes on the face at distance z on the side `turn` looks to. x, y: lower left corner in that face, h: size of the cell
    ink(list, x, y, h, z, c, turn = 0, from = 1, to = 3, T = h * .12) {
      const put = (a, b, w, t, roll) => m.box(a * cos(turn) + z * sin(turn), b, z * cos(turn) - a * sin(turn), w, t, .024, c, from, to, turn, roll, turn);
      for (const g of list) {
        if (g[0] === 'o') { const n = h > .6 ? 8 : 6, r = g[3] * h, l = 2 * (r + T / 2) * Math.tan(PI / n); for (let k = 0; k < n; k++) { const a = k * PI * 2 / n; put(x + g[1] * h + r * cos(a), y + g[2] * h + r * sin(a), T, l, a); } continue; }
        const dx = (g[2] - g[0]) * h, dy = (g[3] - g[1]) * h; put(x + (g[0] + g[2]) / 2 * h, y + (g[1] + g[3]) / 2 * h, hypot(dx, dy) + T * .9, T, atan2(dy, dx));
      }
    },
  };
  return m;
}

// A chimney h m high with half width w at the foot. It is let into the ground. turn: see bathhouses-data.js
export function chimneyBoxes(h, w, build, turn, seed) {
  const m = maker(), r = k => hash(seed, 30 + k), side = turn ? PI / 2 : 0, n = 3, foot = -.9, lip = .34, body = h - lip;
  const skin = SKIN[floor(r(1) * SKIN.length)], wide = i => w - i * [.055, .05, .06][build], sooty = 1.1 + r(2) * .5, joints = [foot, h * .36, h * .68, body];
  // one length of the shaft, a0 to a1, half width q
  const length = (a0, a1, q, c, far) => {
    const y = (a0 + a1) / 2, s = a1 - a0;
    if (build === 2) for (let k = 0; k < 4; k++) m.box(0, y, 0, 2 * q * cos(PI / 8), s, 2 * q * sin(PI / 8), c, 0, 3, k * PI / 4);
    else if (build === 0) m.box(0, y, 0, q * 2, s, q * 2, c);
    else {
      m.box(0, y, 0, q * 2, s, q * 2, far, 0, 0);
      for (const e of [0, 1, 2, 3]) { const side = e % 2, d = q - BRICKWORK / 2, a = e * PI / 2; m.box(d * sin(a), y, d * cos(a), side ? 2 * q - 2 * BRICKWORK : q * 2, s, BRICKWORK, c, 1, 3, a); }
    }
  };
  for (let i = 0; i < n; i++) {
    const last = i === n - 1, a = joints[i] - (i ? .04 : 0), b = joints[i + 1] - (last ? sooty : 0), c = build === 1 ? BRICK : tint(skin, 1 - i * .04);
    length(a, b, wide(i), c, BRICK_FAR);
    if (last) length(b, body, wide(i), build === 1 ? tint(BRICK, .5) : tint(skin, .42), tint(BRICK_FAR, .5)); // the sooty mouth
  }
  // rim and the dark hole in it
  const top = wide(n - 1), ring = build === 2 ? 4 : 1;
  for (let k = 0; k < ring; k++) { const R = top + .1; m.box(0, h - lip / 2, 0, ring > 1 ? 2 * R * cos(PI / 8) : R * 2, lip, ring > 1 ? 2 * R * sin(PI / 8) : R * 2, tint(CONCRETE, .55), 0, 3, k * PI / 4); }
  m.box(0, h + .005, 0, top * 1.25, .03, top * 1.25, DARK, 2);
  // steel bands: over the joints and every 2.7 m
  const band = (y, from) => {
    const i = y > joints[2] ? 2 : y > joints[1] ? 1 : 0, q = wide(i) + .018;
    if (build === 2) for (let k = 0; k < 4; k++) m.box(0, y, 0, 2 * q * cos(PI / 8), .075, 2 * q * sin(PI / 8), RUST, from, 3, k * PI / 4);
    else m.box(0, y, 0, q * 2, .075, q * 2, RUST, from);
  };
  for (let y = 1.6; y < body - .5; y += 2.7) band(y, 2);
  // letters from the top down: the mark, then the word
  const face = build === 2 ? top * cos(PI / 8) : top, cell = build === 2 ? top * .765 * .98 : top * 1.42, step = cell * 1.24, red = r(4) < .45, ink = build === 1 ? WHITE : red ? tint(RED, .8) : BLUE, y0 = body - sooty - .35 - cell;
  for (const e of [0, PI]) {
    const z = i => (build === 2 ? wide(i) * cos(PI / 8) : wide(i)) + .008, out = y => z(y > joints[2] - cell ? 2 : 1), mark = build === 1 ? WHITE : tint(RED, .8);
    m.ink([...BOWL, ...PLUMES], -cell / 2, y0, cell, out(y0), mark, side + e, 1, 3, cell * .085);
    [...'목욕탕'].forEach((ch, i) => { const y = y0 - step * (i + 1); m.ink(GLYPH[ch], -cell / 2, y, cell, y < joints[2] - .04 ? z(1) : out(y), ink, side + e, 1, 3, cell * .125); });
  }
  // the ladder on a side without letters, its guard hoops, one stay to the wall at each joint
  const along = side + PI / 2 * (turn ? -1 : r(5) < .5 ? 1 : -1), px = (a, z) => [a * cos(along) + z * sin(along), z * cos(along) - a * sin(along)], q = (build === 2 ? wide(0) * cos(PI / 8) : wide(0)) + .16, l0 = 2.6, l1 = h + .5;
  const bar = (a, y, z, sx, sy, sz, c, from) => { const [x, Z] = px(a, z); m.box(x, y, Z, sx, sy, sz, c, from, 3, along); };
  for (const e of [-.2, .2]) bar(e, (l0 + l1) / 2, q, .045, l1 - l0, .045, STEEL, 2);
  for (let y = l0 + .15; y < h; y += .55) bar(0, y, q, .4, .03, .03, STEEL, 3);
  for (let y = l0 + 2; y < l1; y += 3) { for (const e of [-.34, .34]) bar(e, y, q + .3, .03, .05, .62, STEEL, 3); bar(0, y, q + .6, .7, .05, .03, STEEL, 3); }
  for (const e of [-.3, 0, .3]) bar(e, (l0 + 2 + l1) / 2, q + .62, .032, l1 - l0 - 2.4, .02, STEEL, 3);
  // lightning rod
  m.box(top * .8, h + .8, -top * .8, .035, 1.7, .035, STEEL, 2);
  m.box(0, -.3, 0, w * 2 + .3, 1, w * 2 + .3, CONCRETE, 1);
  // sheet steel flue out of the wall, and flat irons that hold the shaft
  m.box(0, 2.35, -w - .3, .5, .5, .8, tint(STEEL, .9), 2);
  m.box(0, 2.35, -w - .02, .66, .66, .06, RUST, 3);
  for (const y of [3.4, 6.2]) for (const e of [-1, 1]) m.box(e * (w - .08), y, -w - .22, .05, .09, .52, RUST, 2);
  return m.B;
}

// The way in, 2 w wide between the ground and `top`. drop: how far the ground falls along it. only: '여' or '남' for a bath of one kind.
//   slot: -1, 0 or 1, where the ticket window stands (left, middle, right); arm: the side of the sign on an arm, 0 for none
export function frontBoxes(w, top, drop, seed, only = '', arm = 0, slot = 0) {
  const m = maker(), r = k => hash(seed, 60 + k), tile = TILE[floor(r(1) * TILE.length)], trim = [[.04, .145, .24], [.05, .2, .155], [.3, .11, .07]][floor(r(2) * 3)], foot = -drop - .25, z = .205;
  const wall = (x0, x1, y0, y1, c = tile, from = 0) => { if (x1 - x0 > .01) m.box((x0 + x1) / 2, (y0 + y1) / 2, z - BRICKWORK / 2, x1 - x0, y1 - y0, BRICKWORK, c, from); };
  const half = min(.5, w * .24), dh = min(2.12, top - .62), doors = only ? [[0, only]] : [-1, 0, 1].filter(q => q !== slot).map((q, i) => [q * w * .62, i ? '여' : '남']), sill = 1.02, head = 1.78, tx = slot * w * .66, tw = only ? 0 : min(.44, (w * .62 - half) * .8);
  // tiled wall in pieces round the openings, a darker course along the foot and under the canopy
  let x = -w;
  for (const [d] of doors) { wall(x, d - half, foot, dh); x = d + half; }
  wall(x, w, foot, dh);
  wall(-w, w, dh, top);
  let a = -w;
  for (const [d] of [...doors, [w + half]]) { const b = min(w, d - half); if (b > a) m.box((a + b) / 2, (foot + .34) / 2, z + .006, b - a, .34 - foot, .03, trim, 0); a = d + half; }
  m.box(0, dh + .05, z + .004, w * 2, .09, .03, trim, 1);
  for (const [d, ch] of doors) {
    const c = ch === '남' ? BLUE : RED, g = half - .06;
    // aluminium frame, glass above, frosted panel to the waist, kick plate, pull, push plate
    m.box(d, dh / 2, .06, half * 2, dh, .05, [.16, .17, .17]);
    m.glass(d, dh * .66, .075, g * 2 - .1, dh * .58, [.3, .33, .33]);
    m.box(d, dh * .55, .125, g * 2 - .1, dh * .4, .012, [.5, .54, .54], 1);
    m.box(d, .4, .1, g * 2 - .1, .62, .04, tint(ALU, .8), 1);
    for (const e of [-1, 1]) m.box(d + e * (half - .035), dh / 2, .13, .07, dh, .1, ALU, 1);
    m.box(d, dh - .035, .13, half * 2, .07, .1, ALU, 1);
    const pull = d + (d > 0 ? -1 : 1) * (g - .13);
    m.box(pull, 1.08, .165, .03, .42, .03, STEEL, 3);
    m.box(d, .015, .24, half * 2 + .1, .07, .34, CONCRETE, 1);
    // painted sign over the door: a white board, letters in blue for men, red for women
    const s = min(.3, (top - dh - .24)), wide = s * 2.5, y = dh + .14 + s / 2 + .05;
    m.box(d, y, z + .03, wide, s + .14, .05, c); m.box(d, y, z + .05, wide - .05, s + .09, .04, WHITE);
    m.ink(GLYPH[ch], d - s * 1.06, y - s / 2, s, z + .078, c, 0, 1); m.ink(GLYPH.탕, d + s * .06, y - s / 2, s, z + .078, c, 0, 1);
  }
  if (tw > .2) {
    // ticket window: a dark pane with a half round hole for the money, a stone counter, a price board without numbers, a lamp
    m.box(tx, (sill + head) / 2, z + .008, tw * 2 + .1, head - sill + .1, .03, ALU);
    m.glass(tx, (sill + head) / 2, z - .012, tw * 2, head - sill, [.1, .11, .11]);
    m.box(tx, sill + .06, z + .035, .26, .12, .01, DARK, 2); m.box(tx, sill + .14, z + .035, .16, .05, .01, DARK, 2);
    m.box(tx, sill - .06, z + .1, tw * 2 + .24, .055, .26, [.42, .41, .39]);
    m.box(tx, dh + .4, z + .03, tw * 1.7, .4, .035, [.05, .12, .1], 1);
    for (let i = 0; i < 3; i++) { m.box(tx - tw * .35, dh + .52 - i * .11, z + .05, tw * .6, .03, .008, WHITE, 3); m.box(tx + tw * .45, dh + .52 - i * .11, z + .05, tw * .34, .03, .008, WHITE, 3); }
  } else if (only) { const e = r(3) < .5 ? -1 : 1, u = e * (half + (w - half) / 2); if (w - half > .5) { m.box(u, (sill + head) / 2, z + .008, .7, head - sill + .1, .03, ALU); m.glass(u, (sill + head) / 2, z - .012, .62, head - sill, [.1, .11, .11]); m.box(u, sill - .06, z + .1, .84, .055, .26, [.42, .41, .39]); } }
  // canopy: a concrete slab with a steel edge and a tube lamp under it
  m.box(0, top - .02, .36, w * 2 + .1, .1, .72, tint(CONCRETE, 1.05)); m.box(0, top - .02, .725, w * 2 + .14, .15, .03, trim);
  m.box(0, top - .1, .42, 1.1, .05, .07, [4.4, .9, .85], 1);
  // sign on an arm: white box, the mark in red, the word below it, on both faces
  if (arm) {
    const X = arm * (w - .12), y = top + 2.25, s = .5, deep = .62, Z = .3 + deep / 2;
    m.box(X, y, Z, .16, 2.36, deep + .06, tint(RED, .7)); m.box(X, y, Z, .18, 2.26, deep - .02, LIT);
    for (const e of [-.8, .8]) m.box(X, y + e, .15, .05, .05, .32, STEEL, 2);
    for (const e of [-1, 1]) {
      const t = e * PI / 2, from = m.B.length;
      m.ink([...BOWL, ...PLUMES], -s / 2, y + .55, s, .096, RED, t, 1, 3, s * .09);
      [...'목욕탕'].forEach((ch, i) => m.ink(GLYPH[ch], -s / 2 + .02, y - .02 - i * .52, s * .92, .096, BLUE, t, 1));
      for (const b of m.B.slice(from)) { b[0] += X; b[2] += Z; }
    }
  }
  return m.B;
}

const BATH = /목욕탕|목욕장|사우나|대중탕|온천탕|찜질방|불가마/, NOT = /식당|매점|스낵|스넥|스넥|이용|이발|미용|컷트|피부|경락|음료|관리|포차|코너|강아지|고양이|멍멍|카페|호텔|루프|내/;
// A bath by its name and trade (4: services), and not a canteen or barber inside one
export const isBath = (name, cat) => !NOT.test(name) && (BATH.test(name) || cat === 4 && /^[가-힣]{1,4}탕$/.test(name));

export function createBathhouses({ THREE }, scene) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const mat = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler();
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  const stats = globalThis.__bathhouses = { chimneys: [], fronts: [], boxes: 0, ms: 0, off: false }; // off: for comparisons
  const all = CHIMNEYS.map(row => ({ row, x: row[0], y: row[2], z: row[1], yaw: atan2(row[5], -row[4]), R: FAR, B: null, solid: null })), fronts = new Map();
  let pool = null, key = '', at = '', since = 0, colls = [], owner = null, dead = false;

  function solidOf([x, z, y, h, ux, uz, w]) {
    const pts = new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [x + (ux * a + uz * b) * w, z + (uz * a - ux * b) * w])), X = [0, 2, 4, 6].map(i => pts[i]), Z = [1, 3, 5, 7].map(i => pts[i]);
    return { pts, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + h, bath: 1 };
  }
  // Trees, lamps, poles and street boards come from other layers and stand first. Asked from CHECK metres to SURE metres, so that no
  //   chimney goes when the player is near, but for the first 15 seconds at a new place.
  function blocked(q, g) {
    const m = q.row[6];
    return [[g.streamer.boulevardTrees, 1.1], [g.streetlights?.lamps, .4], [g.streetPoles?.items, .4], [g.busStops?.stops, 3], [g.boards?.items, .4]].some(([list, r]) => (list || []).some(p => hypot(p.x - q.x, p.z - q.z) < m * 1.2 + r));
  }
  // The bay under the board of a bath: wall edge i of the building, the bay in it
  function layFront([sx, sz, , name, , nx, nz], signs, rects, g) {
    const coll = g.streamer.collider, H = g.heightAt, ix = sx - nx * .8, iz = sz - nz * .8;
    const b = (coll.byChunk.get(floor(ix / 500) + ',' + floor(iz / 500)) || []).find(b => isBldg(b) && ix > b.x0 && ix < b.x1 && iz > b.z0 && iz < b.z1 && pip(ix, iz, b.pts));
    if (!b?.tops || b.gw || b.k === 1 || b.top - H(sx, sz) > TALL) return null;
    const P = b.pts, n = P.length / 2;
    for (const i in b.tops) {
      const j = (+i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], L = hypot(P[j * 2] - x, P[j * 2 + 1] - z), ux = (P[j * 2] - x) / L, uz = (P[j * 2 + 1] - z) / L, t = (sx - x) * ux + (sz - z) * uz;
      if (L < 3 || t < 0 || t > L || abs((sx - x) * uz - (sz - z) * ux) > .6 || abs(ux * nx + uz * nz) > .1) continue;
      const bays = max(1, round(L / 4.5)), bay = L / bays, mine = min(bays - 1, floor(t / bay)), y0 = b.tops[i] - 4.2;
      // the bay under it, else the next one that is not under somebody else's board
      for (const k of [mine, mine + 1, mine - 1]) {
        if (k < 0 || k >= bays) continue;
        const s = (k + .5) * bay, X = x + ux * s, Z = z + uz * s, w = min(2.15, bay / 2 - .16);
        if (w < 1.3) continue;
        const gr = [-1, 0, 1].map(e => H(X + ux * e * w + nx * .6, Z + uz * e * w + nz * .6)), y = max(...gr) + .01, drop = y - min(...gr);
        if (drop > SLOPE || abs(y - y0) > .5) continue;
        let top = y0 + 3.14, taken = false;
        for (const q of rects) if (abs((q[0] - X) * nx + (q[1] - Z) * nz) < .7 && abs((q[0] - X) * ux + (q[1] - Z) * uz) < q[4] + w - .15 && q[2] < y0 + 4.6 && q[3] > y) { if (!q[5]) taken = true; else top = min(top, q[2] - .06); }
        if (taken || top - y < 2.7) continue;
        const yaw = atan2(nx, nz), arm = [1, -1].find(e => { const a = e * (w - .12), px = X + nz * a, pz = Z - nx * a; return b.top > top + 3.6 && !signs.hit(px, pz, nx, nz, top + 1.02, top + 3.5, .5); }) || 0;
        // no board of the street before a door: there the ticket window stands
        const before = [-1, 0, 1].map(e => { const a = e * w * .62, px = X + nz * a + nx * 1.1, pz = Z - nx * a + nz * 1.1; return (g.boards?.items || []).some(p => hypot(p.x - px, p.z - pz) < .95); }), slot = max(0, before.indexOf(true)) - 1;
        const only = /여성/.test(name) ? '여' : /남성/.test(name) ? '남' : '';
        return { x: X, y, z: Z, yaw, R: FRONTS, B: frontBoxes(w, top - y, drop, round(X * 4) * 7919 + round(Z * 4), only, arm, before.includes(true) ? slot : 0), w, only, arm };
      }
    }
    return null;
  }
  function readFronts(px, pz, g) {
    const seen = [], far = FRONTS + 40, near = (x, z) => abs(x - px) < far && abs(z - pz) < far;
    const meshes = (g.streamer.root?.children || []).flatMap(q => q.children).filter(q => q.userData.signInfo && q.userData.rects);
    for (const { userData: u } of meshes) for (const s of u.signInfo) if (near(s[0], s[1]) && isBath(s[3], s[4])) seen.push(s);
    fronts.clear();
    if (!seen.length) return;
    const signs = wallSigns(g.streamer), own = new Set(seen.map(s => s[0] + ',' + s[1] + ',' + s[2])), rects = [];
    for (const { userData: { rects: r } } of meshes) for (let i = 0; i + 6 < r.length; i += 7) if (near(r[i], r[i + 1])) rects.push([r[i], r[i + 1], r[i + 2], r[i + 3], r[i + 4], own.has(r[i] + ',' + r[i + 1] + ',' + r[i + 2])]);
    for (const s of seen) {
      const f = layFront(s, signs, rects, g);
      if (f && ![...fronts.values()].some(q => hypot(q.x - f.x, q.z - f.z) < 9)) fronts.set(s, f);
    }
  }
  function draw(px, pz, lowNow) {
    const near = [], now = [];
    for (const q of stats.off ? [] : [...all, ...fronts.values()]) {
      const d = hypot(q.x - px, q.z - pz);
      if (d > (lowNow ? q.R === FAR ? FAR_LOW : q.R * .7 : q.R)) { if (d > FAR + 200 && q.row) q.B = null; continue; }
      if (q.row && d < CHECK && (d > SURE || performance.now() - (q.seen ||= performance.now()) < 15000)) q.shut = blocked(q, G());
      if (q.shut) continue;
      if (q.row) { const [, , , h, , , w, build, turn] = q.row; q.B ||= chimneyBoxes(h, w, build, turn, round(q.x * 4) * 7919 + round(q.z * 4)); if (d < 300) now.push(q.solid ||= solidOf(q.row)); }
      near.push([d, q]);
    }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, q] of near) {
      const level = d < NEAR ? 3 : d < MID ? 2 : d < LETTERS ? 1 : 0;
      T.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z);
      const ex = px - q.x, ez = pz - q.z;
      for (const [x, y, z, sx, sy, sz, c, from, to, turn, roll, face] of q.B) {
        if (face !== undefined && ex * sin(q.yaw + face) + ez * cos(q.yaw + face) < -4) continue;
        if (level < from || level > to || n >= MAX) continue;
        // turned half round: smooth paint with rain runs, without the chips and rust of street furniture (box-surface.js)
        mat.makeRotationFromEuler(E.set(0, turn, 0)).multiply(Q.makeRotationZ(roll + (cos(roll) > 0 ? PI : 0))).setPosition(x, y, z).premultiply(T).scale(S.set(sx, sy, sz)).toArray(PM, n * 16);
        PC.set(c, n * 3); n++;
      }
    }
    const coll = G().streamer.collider;
    if (owner !== coll) { owner?.removeExtra(colls); colls = []; owner = coll; }
    swapExtra(coll, colls, now); colls = now;
    stats.boxes = n; stats.chimneys = near.filter(q => q[1].row).map(q => q[1]); stats.fronts = [...fronts.values()];
    if (n || pool) (pool ||= boxPool(THREE, scene)).set(KEY, PM, PC, n);
  }
  function tick() {
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt) return;
    const t0 = performance.now(), lowNow = low || !!g.mobile?.lowSpecActive, k = round(P.x / 25) + ',' + round(P.z / 25) + ',' + signsRev(st);
    let changed = false;
    if (k !== at) { at = k; since = t0; readFronts(P.x, P.z, g); changed = true; }
    const next = round(P.x / 8) + ',' + round(P.z / 8) + ',' + stats.off + lowNow + min(4, floor((t0 - since) / 4000));
    if (changed || next !== key || owner !== st.collider) { key = next; draw(P.x, P.z, lowNow); }
    stats.ms = max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(tick, 600);
  return { dispose() { dead = true; clearInterval(timer); owner?.removeExtra(colls); colls = []; if (pool) { pool.clear(KEY); pool.release(); pool = null; } delete globalThis.__bathhouses; } };
}
