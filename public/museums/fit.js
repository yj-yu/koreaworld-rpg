// Fits out the halls of a plan: floors, walls with their doorways, ceilings with lamp rails, glass cases, plinths, benches, the desk, and in them the pieces.
// ESTIMATED: colours, lamps and furniture. Dim halls with the light on the pieces are how the halls of these museums are shown in general.
import { createForms } from './forms.js';
import { DOOR, HIGH, LOBBY } from './plan.js';
import { glazed, pot } from './shapes/clay.js';
import { SHAPES } from './shapes/index.js';
const { ceil, cos, max, min, sin } = Math;
const TONES = [[.8, .79, .75], [.33, .35, .38], [.42, .33, .27], [.27, .34, .33], [.36, .31, .36]], CEIL = [.1, .1, .11], OAK = [.5, .38, .26], STONE = [.62, .6, .56], CASE = [.2, .2, .21], WHITE = [.86, .85, .82], STEEL = [.5, .5, .52];
const WARM = [1, .86, .66], CLEAR = [1, .95, .86];
export const cells = (from, to, size, f) => { const n = max(1, ceil((to - from) / size)); for (let i = 0; i < n; i++) f(from + (to - from) * i / n, from + (to - from) * (i + 1) / n); };

/** Lamps of the halls and the light that is everywhere. The lobby is bright, halls keep to their pieces */
export function lampsOf(P) {
  const lamps = [], base = P.halls.map(h => (h.lobby ? [.5, .49, .46] : [.25, .245, .235])), spot = (hall, x, z, at, power, edge, colour = WARM) => { const y = HIGH - .35, d = [at[0] - x, at[1] - y, at[2] - z], l = Math.hypot(...d); lamps.push({ hall, x, y, z, power, colour, aim: d.map(v => v / l), edge }); };
  for (const s of P.shows) {
    const y = s.st.base + s.st.h * .5, dir = cos(s.yaw), big = max(s.st.w, s.st.h, s.st.d), edge = big > 1.2 ? .72 : .9;
    for (const e of [-1, 1]) spot(s.hall, s.x + e * 1.1, s.z + dir * 1.5, [s.x, y, s.z], big > 1.2 ? 13 : 11, edge, e < 0 ? WARM : CLEAR);
    spot(s.hall, s.x, s.z - dir * 1.3, [s.x, y, s.z], 5, edge);
  }
  for (const t of P.islands) for (const e of [-1, 1]) spot(t.hall, t.x + 1.2 * e, t.z + e * t.d * .3, [t.x, 1.1, t.z + e * t.d * .25], 10, .86, CLEAR);
  for (const p of P.panels) spot(p.hall, p.x + sin(p.yaw) * 1.5, p.z + cos(p.yaw) * 1.5, [p.x, 1.6, p.z], 8, .8, CLEAR);
  for (const c of P.cases) cells(c.z0, c.z1, 1.6, (a, b) => lamps.push({ hall: c.hall, x: c.x - c.side * .2, y: c.high - .16, z: (a + b) / 2, power: .62, colour: CLEAR }));
  for (const x of [-7, 0, 7]) for (const z of [-2.6, -6.8]) lamps.push({ hall: 0, x, y: HIGH - .04, z, power: 4.6, colour: CLEAR, aim: [0, -1, 0], edge: -.25, panel: true });
  return { lamps, base };
}

/** A wall face in a hall: from a to b along x (z fixed) or along z (x fixed), looking along `out`, open where doors are. gaps: middle of a door, or [middle, half its width] */
export function wallFace(F, axis, fixed, a, b, out, gaps, colour, high = HIGH) {
  const p = (t, y) => (axis === 'x' ? [t, y, fixed] : [fixed, y, t]), flip = axis === 'x' ? out > 0 : out < 0;
  const patch = (t0, t1, y0, y1, c = colour) => { const Q = [p(t0, y0), p(t1, y0), p(t1, y1), p(t0, y1)]; F.quad(...(flip ? Q : [Q[1], Q[0], Q[3], Q[2]]), c); };
  const run = (t0, t1, low) => cells(t0, t1, .9, (u, v) => cells(low, high, .75, (y0, y1) => patch(u, v, y0, y1)));
  let at = a;
  for (const [g, half] of gaps.map(q => (Array.isArray(q) ? q : [q, DOOR.half])).sort((x, y) => x[0] - y[0])) {
    run(at, g - half, 0); at = g + half;
    cells(g - half, g + half, .9, (u, v) => cells(DOOR.high, high, .75, (y0, y1) => patch(u, v, y0, y1)));
    for (const e of [-1, 1]) { const t = g + e * half, d = -out * .15; F.quad(...(((axis === 'x') === (e * out > 0)) ? [0, 1, 2, 3] : [1, 0, 3, 2]).map(k => { const y = k > 1 ? DOOR.high : 0, z = k === 0 || k === 3 ? 0 : d; return axis === 'x' ? [t, y, fixed + z] : [fixed + z, y, t]; }), STEEL); }
  }
  run(at, b, 0);
}

function* shell(F, S, P) {
  for (const h of P.halls) {
    const tone = h.lobby ? TONES[0] : TONES[1 + (h.i - 1) % 4], gap = side => h.openings.filter(o => o[0] === side).map(o => o[1]);
    S.in(h.i); F.as(h.lobby ? 'tile' : 'wood');
    cells(h.x0, h.x1, .6, (x0, x1) => cells(h.z0, h.z1, .6, (z0, z1) => F.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], h.lobby ? STONE : OAK)));
    F.as('plain'); cells(h.x0, h.x1, 2.4, (x0, x1) => cells(h.z0, h.z1, 2.4, (z0, z1) => F.quad([x0, HIGH, z0], [x1, HIGH, z0], [x1, HIGH, z1], [x0, HIGH, z1], h.lobby ? WHITE : CEIL)));
    yield;
    wallFace(F, 'x', h.z0, h.x0, h.x1, 1, gap('back'), tone); wallFace(F, 'x', h.z1, h.x0, h.x1, -1, gap('front'), tone);
    wallFace(F, 'z', h.x0, h.z0, h.z1, 1, gap('left'), tone); wallFace(F, 'z', h.x1, h.z0, h.z1, -1, gap('right'), tone);
    for (const [side, t] of h.openings) { // thresholds and the head of a doorway
      const z = side === 'front' ? h.z1 : side === 'back' ? h.z0 : null, x = side === 'left' ? h.x0 : side === 'right' ? h.x1 : null, d = side === 'front' || side === 'right' ? .15 : -.15;
      const flat = y => (z !== null ? [[t - DOOR.half, y, max(z, z + d)], [t + DOOR.half, y, max(z, z + d)], [t + DOOR.half, y, min(z, z + d)], [t - DOOR.half, y, min(z, z + d)]] : [[min(x, x + d), y, t + DOOR.half], [max(x, x + d), y, t + DOOR.half], [max(x, x + d), y, t - DOOR.half], [min(x, x + d), y, t - DOOR.half]]);
      F.quad(...flat(0), STEEL).quad(...flat(DOOR.high).reverse(), STEEL);
    }
    if (!h.lobby) for (const x of [-2.2, 2.2]) F.box((h.x0 + h.x1) / 2 + x, HIGH - .22, (h.z0 + h.z1) / 2, .05, .05, h.z1 - h.z0 - 1, STEEL); // lamp rails
    yield;
  }
}

export function lampHeads(F, S, lamps) {
  for (const l of lamps) {
    S.in(l.hall);
    if (l.panel) F.as('glow').box(l.x, HIGH - .03, l.z, 1.2, .025, 1.2, [1, .96, .88]);
    if (l.panel || !l.aim) continue;
    F.as('iron').tube([[l.x, l.y + .16, l.z], [l.x, l.y + .05, l.z]], .012, CASE, { seg: 5 }).tube([[l.x - l.aim[0] * .1, l.y - l.aim[1] * .1 + .02, l.z - l.aim[2] * .1], [l.x + l.aim[0] * .07, l.y + l.aim[1] * .07 + .02, l.z + l.aim[2] * .07]], .05, CASE, { seg: 8 });
    F.as('glow').ball(l.x + l.aim[0] * .07, l.y + l.aim[1] * .07 + .02, l.z + l.aim[2] * .07, .032, l.colour, { seg: 6, rows: 4 });
  }
}
/** Five panes of a hood over (x, z) */
export function hood(G, x, y, z, w, h, d) {
  const [a, b] = [w / 2, d / 2], C = [[-a, b], [a, b], [a, -b], [-a, -b]].map(([u, v]) => [x + u, z + v]), c = [1, 1, 1];
  for (let i = 0; i < 4; i++) { const [p, q] = [C[i], C[(i + 1) % 4]]; G.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]], c); }
  G.quad(...C.map(p => [p[0], y + h, p[1]]), c);
}
function showCase(F, G, s) {
  const { st, x, z, w, d, yaw } = s, b = st.base;
  if (st.open) {
    F.as('plain').box(x, 0, z, w, b - .04, d, WHITE.map(v => v * .5)).box(x, b - .04, z, w * .985, .04, d * .985, WHITE.map(v => v * .66));
    const [u, v] = [w / 2 + .3, d / 2 + .3];
    F.as('iron');
    for (const [a, c] of [[-u, -v], [u, -v], [u, v], [-u, v]]) F.box(x + a, 0, z + c, .16, .012, .16, CASE).tube([[x + a, .01, z + c], [x + a, .42, z + c]], .012, STEEL, { seg: 7 });
    for (const [a, c, e, f] of [[-u, -v, u, -v], [u, -v, u, v], [u, v, -u, v], [-u, v, -u, -v]]) F.tube([[x + a, .41, z + c], [x + (a + e) / 2, .385, z + (c + f) / 2], [x + e, .41, z + f]], .007, STEEL, { seg: 5, caps: false });
    const f = cos(yaw), lx = x + f * (w / 2 - .1), lz = z + f * (d / 2 + .5); // the stand of the plate (labels.js)
    F.box(lx, 0, lz, .2, .012, .2, CASE).tube([[lx, .01, lz], [lx, .77, lz]], .014, CASE, { seg: 7 });
    return;
  }
  F.as('plain').box(x, .06, z, w - .02, b - .1, d - .02, CASE).box(x, 0, z, w - .1, .06, d - .1, [.08, .08, .08]).as('cloth').box(x, b - .04, z, w, .04, d, [.36, .35, .33]);
  if (s.lift) F.as('plain').box(x, b, z, min(w - .16, st.w + .06), s.lift, min(d - .16, st.d + .06), [.42, .41, .39]);
  G.on({ x, z, ry: yaw }, () => hood(G, 0, b, 0, w, max(.5, st.h + .26), d));
}
function* wallCase(F, G, S, c) {
  const back = c.x + c.side * c.deep / 2, front = c.x - c.side * c.deep / 2, mid = (c.z0 + c.z1) / 2, long = c.z1 - c.z0, tone = [.5, .48, .44];
  F.as('plain').box(c.x, .06, mid, c.deep, c.foot - .06, long, CASE).box(c.x, c.high, mid, c.deep, HIGH - c.high, long, CASE).box(c.x, 0, mid, c.deep - .1, .06, long, [.08, .08, .08]);
  cells(c.z0, c.z1, .6, (a, b) => { cells(c.foot, c.high, .45, (y0, y1) => F.quad(...(c.side > 0 ? [[back - .02, y0, a], [back - .02, y0, b], [back - .02, y1, b], [back - .02, y1, a]] : [[back + .02, y0, b], [back + .02, y0, a], [back + .02, y1, a], [back + .02, y1, b]]), tone)); F.as('cloth').quad([c.x - c.deep / 2, c.foot + .003, b], [c.x + c.deep / 2, c.foot + .003, b], [c.x + c.deep / 2, c.foot + .003, a], [c.x - c.deep / 2, c.foot + .003, a], [.44, .42, .39]).as('plain'); });
  for (const z of [c.z0, c.z1]) F.box(c.x, c.foot, z, c.deep, c.high - c.foot, .05, CASE);
  G.quad(...(c.side > 0 ? [[front, c.foot, c.z0], [front, c.foot, c.z1], [front, c.high, c.z1], [front, c.high, c.z0]] : [[front, c.foot, c.z1], [front, c.foot, c.z0], [front, c.high, c.z0], [front, c.high, c.z1]]), [1, 1, 1]);
  yield;
  let i = 0;
  for (let z = c.z0 + .5; z < c.z1 - .4; z += .72, i++) {
    const lift = [.12, .3, .04][i % 3], x = c.x + c.side * .06;
    F.as('plain').box(x, c.foot, z, .44, lift, .44, [.55, .53, .49]);
    F.on({ x, y: c.foot + lift, z, ry: i }, () => { S.gloss = glazed(c.age); pot(F, c.age, i); S.gloss = false; });
    yield;
  }
}
/** A long case in the middle of a hall without a single famous piece: pots of the age to look at from all sides */
function island(F, G, S, t) {
  const n = 4, age = t.age;
  F.as('plain').box(t.x, .06, t.z, t.w - .02, .76, t.d - .02, CASE).box(t.x, 0, t.z, t.w - .1, .06, t.d - .1, [.08, .08, .08]).as('cloth').box(t.x, .82, t.z, t.w, .04, t.d, [.36, .35, .33]);
  for (let i = 0; i < n; i++) {
    const z = t.z + ((i + .5) / n - .5) * (t.d - .3), up = i % 2 ? .06 : .16;
    F.as('plain').box(t.x, .86, z, .46, up, .46, [.55, .53, .49]);
    F.on({ x: t.x, y: .86 + up, z, ry: i }, () => { S.gloss = glazed(age); pot(F, age, i + 4); S.gloss = false; });
  }
  hood(G, t.x, .86, t.z, t.w, .78, t.d);
}
function furniture(F, S, P) {
  for (const b of P.benches) { S.in(b.hall); F.as('wood').box(b.x, .4, b.z, .44, .05, 1.7, OAK).as('iron'); for (const e of [-1, 1]) F.box(b.x, 0, b.z + e * .65, .36, .4, .04, CASE); }
  const d = P.desk;
  S.in(0);
  for (let i = 0; i < 44; i++) F.as('wood').box(d.x - 3 + i * .14, 0, -LOBBY + .19, .07, 3.5, .06, OAK); // slats behind the desk
  F.as('plain').box(d.x, 0, -LOBBY + .16, 6.2, 3.5, .02, CASE);
  // frosted windows to the street
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const x = e * (2.6 + i * 2.9); F.as('glow').box(x, .5, -.17, 2.5, 3, .02, [.62, .68, .72]).as('iron').box(x, 2.3, -.19, 2.5, .05, .04, STEEL); for (const q of [-1.27, 0, 1.27]) F.box(x + q, .45, -.19, .05, 3.1, .05, STEEL); }
  F.as('wood').box(d.x, 0, d.z, d.w, 1.02, d.d, OAK.map(v => v * 1.15)).as('stone').box(d.x, 1.02, d.z, d.w + .12, .04, d.d + .12, STONE.map(v => v * 1.2));
  for (let i = 0; i < 5; i++) F.as('cloth').box(d.x - 1.2 + i * .28, 1.06, d.z + .18, .1, .012 + .008 * (i % 3), .21, [[.7, .3, .2], [.2, .4, .5], [.8, .7, .4], [.35, .5, .35], [.5, .4, .55]][i]); // leaflets
  F.as('plain').box(d.x + 1, 1.06, d.z - .1, .5, .3, .03, CASE);
  F.as('iron'); for (const e of [-1, 1]) F.box(e * DOOR.half, 0, -.1, .07, DOOR.high, .07, STEEL); F.box(0, DOOR.high - .07, -.1, DOOR.half * 2, .07, .07, STEEL); // the glass doors by which one came
}

/** The whole house as two meshes' worth of triangles, in small steps. -> { solid, glass } */
export function* fitOut(P, createSink) {
  const S = createSink(), Q = createSink(), F = createForms({ tri: (...a) => S.tri(...a), as: k => S.as(k === 'clay' && S.gloss ? 'jade' : k) }), G = createForms(Q), { lamps, base } = lampsOf(P);
  yield* shell(F, S, P);
  furniture(F, S, P); lampHeads(F, S, lamps);
  G.quad([-DOOR.half, 0, -.1], [DOOR.half, 0, -.1], [DOOR.half, DOOR.high, -.1], [-DOOR.half, DOOR.high, -.1], [1, 1, 1]);
  yield;
  for (const c of P.cases) { S.in(c.hall); yield* wallCase(F, G, S, c); }
  for (const t of P.islands) { S.in(t.hall); island(F, G, S, t); yield; }
  for (const s of P.shows) {
    S.in(s.hall); s.lift = s.st.open ? 0 : s.q.k === 'crown' ? .16 : .07;
    showCase(F, G, s); yield;
    F.on({ x: s.x, y: s.st.base + s.lift, z: s.z, ry: s.yaw }, () => SHAPES[s.q.k][0](F, s.q.size));
    if (s.q.k === 'crown') F.as('cloth').on({ x: s.x, y: s.st.base + s.lift, z: s.z }, () => F.lathe([[.045, 0], [.05, .12], [.03, .15], [0, .155]], [.16, .15, .15], { seg: 14 })); // the stand inside
    yield;
  }
  return { solid: yield* S.done(lamps, base), glass: yield* Q.done([], base), triangles: S.triangles };
}
