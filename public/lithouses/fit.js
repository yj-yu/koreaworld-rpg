// Fits out a literature house: floors, walls with their doorways, lamps, the desk, the reading corner, the case of letters, the books on their stands, the scene on
// its table and the writer's room. ESTIMATED: colours, lamps and furniture.
import { createForms, dice } from '../museums/forms.js';
import { cells, hood, lampHeads, wallFace } from '../museums/fit.js';
import { DOOR } from '../museums/plan.js';
import { LEAN, bookSize, panels } from './labels.js';
import { HIGH, LOBBY, ROOM, STAND, W } from './plan.js';
import { lattice, wallsOf, writersRoom } from './study.js';
import { bookcase, chair, ink, lowDesk, notebooks, papers, row, spectacles, threadBooks, vase } from './things.js';
import { WORKS } from './works/index.js';
const { PI } = Math;
const TONES = [[.86, .83, .76], [.56, .6, .56], [.8, .75, .66]], CEIL = [.8, .78, .72], OAK = [.56, .42, .28], STEEL = [.42, .4, .37], CASE = [.24, .2, .17];
const WARM = [1, .85, .64], CLEAR = [1, .95, .87], COVERS = { cloth: [.25, .32, .29], paper: [.78, .72, .58], thread: [.62, .46, .24], set: [.36, .17, .14] };
const T = .15, ROOM_HALL = 3;

export function lampsOf(P) {
  const lamps = [], s = P.side, y = HIGH - .22, base = [[.52, .5, .46], [.36, .35, .33], [.36, .35, .33], [.4, .37, .31]];
  const spot = (hall, x, z, at, power, edge, colour = WARM) => { const d = [at[0] - x, at[1] - y, at[2] - z], l = Math.hypot(...d); lamps.push({ hall, x, y, z, power, colour, aim: d.map(v => v / l), edge }); };
  for (const x of [-4.2, 0, 4.2]) lamps.push({ hall: 0, x, y: HIGH - .04, z: -2.8, power: 3, colour: CLEAR, aim: [0, -1, 0], edge: -.25, panel: true });
  const n = Math.round((P.life.z0 - P.life.z1) / 1.7);
  for (let i = 0; i < n; i++) { const z = P.life.z0 + (P.life.z1 - P.life.z0) * (i + .5) / n; spot(1, P.life.x + s * 1.3, z, [P.life.x, 1.45, z], 6, .72, CLEAR); }
  spot(1, P.keep.x - s * 1.2, P.keep.z, [P.keep.x, .9, P.keep.z], 7, .78);
  for (const b of P.books) spot(2, b.x - s * 1.25, b.z, [b.x, 1.05, b.z], 7, .84);
  for (const [a, c] of [[-1.1, 1], [1.1, .9]]) spot(2, P.scene.x + a, P.scene.z + c, [P.scene.x, 1, P.scene.z], 8, .82, a < 0 ? WARM : CLEAR);
  spot(ROOM_HALL, -.6, P.end - .7, [0, .6, P.end - 1.7], 8, .55); spot(ROOM_HALL, 1.7, P.end - .8, [1.8, .8, P.end - 3], 6, .55, CLEAR); spot(ROOM_HALL, -1.9, P.end - .8, [-2.1, .8, P.end - 2.8], 6, .55, CLEAR);
  lamps.push({ hall: ROOM_HALL, x: -.3, y: 1.15, z: P.end - 1.55, power: .5, colour: [1, .74, .42] });
  return { lamps, base };
}

function* shell(F, S, P, h) {
  const old = h.room.k === 'sarang' || h.room.k === 'ondol';
  for (const q of P.halls) {
    const own = q.i === ROOM_HALL, tone = own ? wallsOf(h.room.k) : TONES[q.i], gaps = side => q.openings.filter(o => o[0] === side).map(o => o[1]);
    S.in(q.i); F.as('wood');
    cells(q.x0, q.x1, .7, (x0, x1) => cells(q.z0, q.z1, .7, (z0, z1) => F.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], OAK)));
    F.as('plain'); cells(q.x0, q.x1, 2.2, (x0, x1) => cells(q.z0, q.z1, 2.2, (z0, z1) => F.quad([x0, HIGH, z0], [x1, HIGH, z0], [x1, HIGH, z1], [x0, HIGH, z1], CEIL)));
    yield;
    wallFace(F, 'x', q.z0, q.x0, q.x1, 1, gaps('back'), tone, HIGH); wallFace(F, 'x', q.z1, q.x0, q.x1, -1, gaps('front'), tone, HIGH);
    wallFace(F, 'z', q.x0, q.z0, q.z1, 1, gaps('left'), tone, HIGH); wallFace(F, 'z', q.x1, q.z0, q.z1, -1, gaps('right'), tone, HIGH);
    if (old && !own) for (let z = q.z1 - .5; z > q.z0; z -= .62) F.as('wood').tube([[q.x0, HIGH - .06, z], [q.x1, HIGH - .06, z]], .055, [.46, .33, .22], { seg: 7, caps: false }); // rafters under the ceiling
    yield;
  }
  const strip = (hall, x0, x1, z0, z1) => { S.in(hall); F.as('wood').quad([x0, .001, z1], [x1, .001, z1], [x1, .001, z0], [x0, .001, z0], OAK).as('plain').quad([x0, DOOR.high, z0], [x1, DOOR.high, z0], [x1, DOOR.high, z1], [x0, DOOR.high, z1], STEEL); };
  for (const x of [-3.3, 3.3]) strip(1, x - DOOR.half, x + DOOR.half, -LOBBY - T, -LOBBY + T);
  strip(2, -T, T, P.end + T, P.end + 2.55); strip(ROOM_HALL, -ROOM.gap + T, ROOM.gap - T, P.end - T, P.end + T);
}

function lobby(F, G, P, h) {
  const { desk: d, read, side: s } = P;
  for (const e of [-1, 1]) F.on({ x: e * 4.6, y: .85, z: -T - .04, ry: PI }, () => lattice(F, 1.7, 1.35));
  F.as('iron'); for (const e of [-1, 1]) F.box(e * DOOR.half, 0, -.1, .07, DOOR.high, .07, STEEL); F.box(0, DOOR.high - .07, -.1, DOOR.half * 2, .07, .07, STEEL);
  G.quad([-DOOR.half, 0, -.1], [DOOR.half, 0, -.1], [DOOR.half, DOOR.high, -.1], [-DOOR.half, DOOR.high, -.1], [1, 1, 1]);
  F.as('wood').box(d.x, 0, d.z, d.w, .98, d.d, OAK.map(v => v * .85)).box(d.x, .98, d.z, d.w + .1, .035, d.d + .1, OAK.map(v => v * 1.15));
  for (let i = 0; i < 4; i++) F.as('cloth').box(d.x - .75 + i * .24, 1.015, d.z + .12, .1, .008 + .01 * dice(i, 1), .21, [[.62, .3, .22], [.3, .4, .38], [.76, .66, .42], [.44, .4, .5]][i]);
  F.on({ x: .72, y: 1.015, z: d.z - .06 }, () => vase(F));
  // the reading corner: shelves for everybody, a low table and two chairs
  for (const e of [-1, 0, 1]) F.on({ x: read.shelf.x, z: read.shelf.z + e * 1.1, ry: -s * PI / 2 }, () => bookcase(F, { seed: 200 + e * 17, n: 4, h: 1.5, w: 1.08 }));
  F.on({ x: read.x, z: read.z }, () => { lowDesk(F, { w: .92, d: .92, h: .62, col: OAK }); F.on({ y: .62, x: .1, z: -.05, ry: .4 }, () => { F.as('cloth'); for (const e of [-1, 1]) F.on({ x: e * .075, rz: e * .06 }, () => F.box(0, 0, 0, .15, .012, .21, [.93, .9, .82])); }); F.on({ y: .62, x: -.25, z: .2 }, () => notebooks(F)); });
  for (const e of [-1, 1]) F.on({ x: read.x, z: read.z + e * .85, ry: e < 0 ? 0 : PI }, () => chair(F));
  if (h.line) F.as('wood').box(s * (W - T - .02), 2.16, -2.5, .03, .31, 2.5, OAK);
}
function lifeHall(F, G, P) {
  const { life, keep, side: s } = P, { wide, gap } = panels(P), high = wide * .75, mid = (life.z0 + life.z1) / 2, long = life.z0 - life.z1;
  F.as('wood').box(life.x - s * .026, 1.09 + high + .05, mid, .05, .035, long, OAK).box(life.x - s * .026, 1.02, mid, .05, .05, long, OAK); // two rails on which the panels hang
  for (let i = 0; i < P.count; i++) F.as('gilt').ball(life.x + s * .03, 1.045, life.z0 - (long - wide * P.count - gap * (P.count - 1)) / 2 - wide / 2 - i * (wide + gap), .022, [.72, .56, .28], { seg: 8, rows: 5 });
  const { x, z, w, d } = keep;
  F.as('wood'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.box(x + a * (w / 2 - .04), 0, z + b * (d / 2 - .04), .05, .8, .05, CASE);
  F.box(x, .78, z, w, .06, d, CASE).as('cloth').box(x, .84, z, w - .04, .004, d - .04, [.74, .7, .6]);
  hood(G, x, .84, z, w, .26, d);
  F.on({ x, y: .846, z, ry: s * -PI / 2 }, () => {
    F.on({ x: -.78, ry: .1 }, () => papers(F)).on({ x: -.42 }, () => ink(F)).on({ x: -.22, z: .06, ry: -.2 }, () => spectacles(F)).on({ x: .12 }, () => notebooks(F)).on({ x: .78, ry: -.1 }, () => threadBooks(F, 3, 2));
    for (let i = 0; i < 5; i++) F.as('cloth').box(.4 + .035 * i, .0022 * i, .03 * (i % 3 - 1), .2, .002, .095, [.88, .8, .64].map(v => v * (.88 + .12 * dice(i, 2))), { yaw: .3 * (dice(i, 1) - .5) }); // envelopes
  });
}
function* works(F, G, P, h) {
  for (const b of P.books) {
    const [w, d] = bookSize(b.q), c = COVERS[b.q.bind];
    F.as('wood').box(b.x, 0, b.z, STAND.d - .08, STAND.h - .04, STAND.w - .08, CASE.map(v => v * 1.5)).box(b.x, STAND.h - .04, b.z, STAND.d, .04, STAND.w, OAK);
    F.on({ x: b.x, y: STAND.h, z: b.z, ry: b.yaw }, () => {
      F.as('cloth').box(0, 0, .02, .34, .035, .12, [.5, .47, .42]); // a small rest under the foot of the book
      F.on({ y: .035, z: .03, rx: -LEAN }, () => { F.as('cloth').box(0, 0, 0, w, d, .024, c).box(.004, .003, 0, w, d - .006, .019, [.9, .86, .74]); F.as('wood').box(0, .02, -.03, .05, d * .8, .012, CASE); });
      if (b.q.bind === 'set') F.on({ y: 0, z: -.13 }, () => row(F, .5, 5, .2)); // the other volumes stand behind it
    });
    hood(G, b.x, STAND.h, b.z, STAND.d, .42, STAND.w);
    yield;
  }
  const { x, z, half, high } = P.scene, [make, span] = WORKS[h.scene.k], k = half * 1.86 / span;
  F.as('wood').box(x, .06, z, half * 2 - .1, high - .1, half * 2 - .1, CASE.map(v => v * 1.35)).box(x, 0, z, half * 2 - .2, .06, half * 2 - .2, CASE).box(x, high - .04, z, half * 2, .04, half * 2, OAK);
  const soil = h.scene.k === 'flower' ? [.42, .4, .36] : [.47, .46, .31];
  F.as('cloth').box(x, high, z, half * 2 - .06, .012, half * 2 - .06, soil);
  F.on({ x, y: high + .012, z, s: k }, () => make(F, {}));
  hood(G, x, high, z, half * 2, .95, half * 2);
}

/** The whole house as two meshes' worth of triangles, in small steps -> { solid, glass, triangles } */
export function* fitHouse(h, P, createSink) {
  const S = createSink(), Q = createSink(), F = createForms(S), G = createForms(Q), { lamps, base } = lampsOf(P);
  yield* shell(F, S, P, h);
  S.in(0); lobby(F, G, P, h); yield;
  S.in(1); lifeHall(F, G, P); yield;
  S.in(2); yield* works(F, G, P, h); yield;
  S.in(ROOM_HALL); F.on({ z: P.end }, () => G.on({ z: P.end }, () => writersRoom(F, G, h.room, { half: P.room.half, deep: ROOM.deep - T })));
  F.as('wood'); for (let i = 0; i < 9; i++) F.box((i / 8 - .5) * (ROOM.gap * 2 - .34), 0, P.end + .05, .05, .56, .05, CASE); F.box(0, .56, P.end + .05, ROOM.gap * 2 - .3, .05, .09, CASE);
  yield;
  lampHeads(F, S, lamps.filter(l => l.aim));
  return { solid: yield* S.done(lamps, base), glass: yield* Q.done([], base), triangles: S.triangles };
}
