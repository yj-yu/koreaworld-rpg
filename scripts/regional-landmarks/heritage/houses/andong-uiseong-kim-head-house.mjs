// Head house of the Uiseong Kim clan at Naeap, Andong, rebuilt after 1592: women's quarters round a court, guest house and gate range joined.
// Documented: guest house of 4 by 2 bays north west of the gate with a hip and gable roof, square posts and a rubble base; women's quarters to
// the east on a square plan; both on bases about 1.6 m high; rooms of the gate range from west to east (hall, room, kitchen, gate, stable, hall,
// hearth, room, hall); no gate from it into the court; a two storey link, library over store; a hall with a large roof added at the west end;
// a separate gate for guests; a small gate with steps between both quarters; railed outer floor before the main room.
// From photographs: ochre plaster, dark boards, struts under the upper floor, high fieldstone terraces, a low garden wall before the front.
// The map has no outline. The mapped lane runs straight at the gate, which gives the axis; the ground is levelled at the height of the yard.
import { wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, finish, quad, start, KHS } from './parts-site.mjs';
import { column, hall } from '../halls-south/parts-hall.mjs';
import { steps, stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { struts } from '../civic-west/parts-timber.mjs';
import { gableTimbers, range } from './parts-range.mjs';
import { deck, hollow, railing } from './parts-floor.mjs';
import { postGate } from './parts-garden-wall.mjs';
import { bays, boardBay, panelBay, windowBay } from './parts-glazed.mjs';
import { bush } from './parts-yard.mjs';

const at = { lat: 36.535921, lon: 128.856332, ry: -0.189 };
const { k } = start({ ...at, seed: 450, wood: 'dark', tint: { timber: '#6b4c36', timberDark: '#45301f', board: '#5f4634', red: '#68503b', green: '#604733', soffit: '#a58d68' } });
const OCHRE = '#cda263', B = 2.45, r = 0.12, hp = Math.PI / 2, HIGH = 1.6;
const frame = { r, B: 0.18, zone: OCHRE, over: 1.05, square: true, roofing: null, ext: 0.1, foot: 0, stone: null }, look = { rows: 2, course: 0.72, lod: 1, rafters: 1.4, gable: OCHRE, lift: 0.28, plain: { side: -1 } };
// Fillings between floor y and head t of a range.
const kit = (y, t) => ({ board: o => (f, a, b) => boardBay(f, a, b, y, t, o), plain: o => (f, a, b) => panelBay(f, a, b, y, t, { wood: C.timber, white: OCHRE, split: 2, ...o }), bare: () => (f, a, b) => panelBay(f, a, b, y, t, { wood: C.timber, white: OCHRE, split: 1, rails: [] }), window: o => (f, a, b) => windowBay(f, a, b, y, t, { wood: C.timber, white: OCHRE, ...o }) });

// ---- gate range along the front, the hall with the large roof at its west end ---------------------------------------
const x0 = -13.1, zf = 9.6, D = 2.7, zr = zf - D, xh = x0 + 2 * B, n = 9, q = k.at(xh + n * B / 2, zf - D / 2), Q = hall(q, { ...frame, y: 0.1, H: 2.62, bx: Array(n).fill(B), bz: [D], skipCol: (i, j) => !j && i > 3 && i < 8 }), R = kit(0.12, 2.38);
bays(Q.S.s, r, [R.window({ lit: true }), R.board({ vent: 0.3, over: OCHRE }), null, R.board({ vent: 0.42 }), R.board({ door: true, over: OCHRE }), R.board({ over: OCHRE }), R.window({}), R.window({ lit: true }), R.board({ door: true, over: OCHRE })]);
bays(Q.S.n, r, [R.bare(), R.bare(), R.bare(), R.bare(), R.bare(), R.bare(), null, R.board({ door: true, over: OCHRE }), R.bare()]); bays(Q.S.e, r, [R.plain({ split: 2 })]);
const L = n * B / 2, inCourt = x => x > 5 - xh - L && x < 11.2 - xh - L;
range(q, { ...look, lod: 2, a: -L - 0.5, b: L + 0.75, ends: ['joint', 'gable'], end: 0.75, Z: D / 2, over: 1.05, plate: Q.plate, rise: 1.5, clip: (x, y, z) => y > 2.95 || !(inCourt(x) && z < 0) });
{ // gate bay: threshold, lintel, leaves folded back, side walls of the passage
  const gx = q.at(-L + 2.5 * B, 0), h = 2.38;
  for (const s of [1, -1]) { const w = gx.at(s * (B / 2 - 0.1), 0, -s * hp); panelBay(w, -D / 2, D / 2, 0.1, h, { wood: C.timber, white: OCHRE, split: 2 }); boardBay(w.at(s * 0.55, 0.1), -0.55, 0.55, 0.2, 2.15, { wood: '#54402f' }); }
  gx.box(-B / 2, B / 2, -0.5, 0.16, D / 2 - 0.2, D / 2 + 0.05, C.stoneDark, { skip: 'nb' }); gx.box(-B / 2 + 0.1, B / 2 - 0.1, h - 0.1, h + 0.1, D / 2 - 0.1, D / 2 + 0.1, C.timber, { skip: 'n' });
}
const w = k.at(x0 + B, zf - 2.6), W = hall(w, { ...frame, r: 0.15, y: 0.55, H: 3, B: 0.26, bx: [B, B], bz: [2.6, 2.6] }), V = kit(0.95, 3.2);
bays(W.S.s, 0.15, [V.board({ door: true, over: OCHRE }), V.board({ door: true, over: OCHRE })]); bays(W.S.w, 0.15, [V.board({ door: true, over: OCHRE }), V.board({ door: true, over: OCHRE })]); bays(W.S.e, 0.15, [null, V.plain({})]);
for (const x of [-B, 0]) w.beam([x, 3.15, -2.6], [x + B, 3.15, -2.6], 0.12, 0.12, C.timber, { ends: '' });
range(w, { ...look, course: 0.62, rafters: 1.2, a: -B - 1.3, b: B + 1.3, Z: 2.6, over: 1.3, plate: W.plate, rise: 2.35, split: 0.5, lift: 0.42 });
deck(w, [-B, B], [-2.6, 2.6], 0.95, { hex: '#84674b', gap: 0.75 }); deck(w, [-B, B], [2.72, 3.25], 0.95, { t: 0.12, along: 'x', gap: 0.27, hex: '#7a5f46' });
railing(w, [[-B, 3.2], [B, 3.2]], 0.95, { h: 0.45, gap: 1.6, c: C.timber, board: C.board });
terrace(w, -B - 0.8, B + 0.3, -3.3, 3.6, 0.5, { bottom: -0.1, faces: 'swn', size: 0.85, row: 0.3, hex: '#a39272', top: '#b09a72' });

// ---- guest house on its terrace -------------------------------------------------------------------------------------
const s4 = 2.6, gx = -7.4, gz = -6, g = k.at(gx, gz), G = hall(g, { ...frame, r: 0.15, y: HIGH + 0.1, H: 2.9, B: 0.26, bx: Array(4).fill(s4), bz: [s4, s4], stone: C.stoneHi }), U = kit(HIGH + 0.55, HIGH + 2.66);
const tall = o => U.window({ w: 1.5, h: 1.55, sill: 0.22, rows: 5, rails: [], ...o });
bays(G.S.s, 0.15, [null, null, tall({ lit: true }), tall({})]); bays(G.S.e, 0.15, [U.plain({ rails: [0.4] }), U.window({})]); bays(G.S.w, 0.15, [U.bare(), U.board({ door: true, over: OCHRE })]); bays(G.S.n, 0.15, [U.bare(), U.board({ over: OCHRE })]);
range(g, { ...look, course: 0.62, rafters: 1.2, a: -2 * s4 - 1.35, b: 2 * s4 + 1.35, Z: s4, over: 1.35, plate: G.plate, rise: 2.45, lift: 0.42 });
deck(g, [-2 * s4, 0], [-s4, s4], HIGH + 0.55, { hex: '#8a6b4d', gap: 0.75 }); hollow(g, -2 * s4, 2 * s4, HIGH, HIGH + 0.55, s4 - 0.15); quad(g.at(0, 0, -hp), -s4, s4, HIGH + 0.55, HIGH + 2.7, 0, OCHRE);
deck(g, [0.05, 2 * s4], [s4 + 0.12, s4 + 0.68], HIGH + 0.52, { t: 0.1, along: 'x', gap: 0.28, hex: '#7a5f46' });
const field = { size: 1, row: 0.44, hex: '#9c8f78', joint: '#7d705b', amt: 0.26, top: '#b09a72' };
terrace(k, gx - 2 * s4 - 1, -2.05, gz - s4 - 1, gz + s4 + 1.55, HIGH, { bottom: s => (s === 's' ? 0 : 0.9), faces: 'sw', ...field });
steps(k.at(gx - 2.4, gz + s4 + 1.55), 1.5, HIGH, 0, { cheek: '', tread: 0.38, rise: 0.23, hex: '#a89c86' });

// ---- small gate with steps between the two quarters -----------------------------------------------------------------
steps(k.at(-0.85, -2.55), 1.7, HIGH, 0, { cheek: '', tread: 0.36, rise: 0.23, hex: '#a89c86' }); k.box(-2.1, 0.4, -2, HIGH, -9.4, -2.55, '#b09a72', { skip: 'bsewn' });
postGate(k.at(-0.85, -3.4, 0, HIGH), { w: 1.45, h: 2.05, open: 1.3, rise: 0.6, over: 0.5, end: 0.5, light: true });

// ---- women's quarters: main house at the back of the court ----------------------------------------------------------
const wx = 0.35, xe = 13.85, mb = (xe - wx) / 5, m = k.at((wx + xe) / 2, gz), M = hall(m, { ...frame, r: 0.15, y: HIGH, H: 2.8, B: 0.24, bx: Array(5).fill(mb), bz: [s4, s4] }), A = kit(HIGH + 0.5, HIGH + 2.46);
bays(M.S.s, 0.15, [A.window({ w: 1.3, h: 1.4, sill: 0.3, lit: true }), A.bare(), null, null, A.bare()]); bays(M.S.n, 0.15, [A.bare(), A.bare()]); bays(M.S.e, 0.15, [A.window({}), A.bare()]); bays(M.S.w, 0.15, [A.bare()]);
const E = 5 * mb / 2, main = range(m, { ...look, lod: 2, rafters: 0, a: -E - 1.1, b: E + 1.1, Z: s4, over: 1.1, plate: M.plate, rise: 2.4, clip: (x, y, z) => y > M.eave - 0.1 || z < 0 || Math.abs(x) > 4 });
deck(m, [-E + 2 * mb, -E + 4 * mb], [-s4, s4 + 0.1], HIGH + 0.5, { hex: '#8a6b4d', gap: 0.75 }); hollow(m, -E, E, HIGH - 0.1, HIGH + 0.5, s4 - 0.1);
deck(m, [-E + 0.2, -E + 2 * mb], [s4 + 0.1, s4 + 0.95], HIGH + 0.5, { hex: '#7a5f46' }); railing(m, [[-E + 0.25, s4 + 0.9], [-E + 2 * mb, s4 + 0.9]], HIGH + 0.5, { h: 0.5, gap: 1, c: C.timber, board: C.board });
stoneFace(m, -E, E, 0, HIGH, s4 + 0.25, { ...field, size: 1.3, row: 0.53 }); quad(m, -E, E, HIGH - 0.02, HIGH, s4 + 0.26, C.stoneHi); m.poly([[-E, HIGH, s4 + 0.25], [E, HIGH, s4 + 0.25], [E, HIGH, -s4 - 0.6], [-E, HIGH, -s4 - 0.6]], '#b09a72'); stoneFace(k.at(xe, gz, hp), -s4 - 0.6, s4 + 0.25, 0.4, HIGH, 0.12, field);

// ---- west side of the court: two storeys next to the gate range, a lower part up to the main house -------------------
const zs = gz + s4, wing = (zr - zs) / 2, c = wx + B / 2, T = 4.5;
{
  const f = k.at(c, zr - wing / 2, hp), S = hall(f, { ...frame, y: 0.1, H: T, bx: [wing / 2, wing / 2], bz: [B] }), lo = kit(0.12, 2.05), hi = kit(2.3, T - 0.24); // side n looks at the yard of the guests
  bays(S.S.n, r, [lo.board({ door: true }), lo.board({ vent: 0.3 })]); bays(S.S.n, r, [hi.window({ w: 1.2, sill: 0.55, lit: true }), hi.board({ vent: 0.35 })]); bays(S.S.s, r, [lo.bare()]); bays(S.S.s, r, [hi.bare()]); bays(S.S.w, r, [hi.plain({})]); bays(S.S.e, r, [hi.bare()]);
  for (const s of ['n', 's']) { const o = S.S[s]; o.f.beam([-wing / 2 - 0.2, 2.18, o.d], [wing / 2 + 0.2, 2.18, o.d], 0.2, 0.26, C.timber, { ends: 'both' }); for (let i = 0; i < (s === 'n' ? 5 : 0); i++) { const x = -wing / 2 + wing * (i + 0.5) / 5; o.f.beam([x, 2.18, o.d], [x, 2.18, o.d + 0.32], 0.12, 0.14, C.timber); } if (s === 'n') struts(o.f.at(0, o.d), o.P, 3.7, T + 0.02, 0.75, C.timber, 0.1); }
  const e = range(f, { ...look, lod: 2, a: -wing / 2 - 0.7, b: wing / 2 + 0.7, ends: ['gable', 'gable'], end: 0.7, Z: B / 2, over: 1, plain: { side: 1 }, plate: S.plate, rise: 1.4 });
  gableTimbers(f.at(-wing / 2 - 0.37, 0, -hp), { Z: B / 2, plate: S.plate, ridge: e.ridge, out: 0.3, hex: C.timber, size: 0.15 });
}
const low = (x, y, h, west) => { // one storey range from the main house down to z 1.75 or to the gate range
  const len = west ? wing : 2 * wing, f = k.at(x, zs + len / 2, hp), S = hall(f, { ...frame, y, H: h, bx: Array(west ? 2 : 4).fill(len / (west ? 2 : 4)), bz: [B] }), F = kit(y + 0.05, y + h - 0.24);
  const out = [F.window({ lit: west }), F.board({ vent: 0.3, over: OCHRE }), F.plain({}), F.bare()], court = [F.bare()]; bays(S.S.n, r, west ? out : court); bays(S.S.s, r, west ? court : out);
  range(f, { ...look, lod: 2, course: 0.85, plain: { side: west ? 1 : -1 }, a: -len / 2 - (west ? 0.4 : 1.4), b: len / 2 + 1.9, ends: ['joint', 'joint'], Z: B / 2, over: 0.95, plate: S.plate, rise: 1.35, clip: (u, v, z) => (u < len / 2 - 0.6 || v > main.at(s4 + len / 2 - u) - 0.05) && (v > S.eave - 0.1 || (west ? z < 0 : z > 0)) });
  terrace(f, -len / 2, len / 2, -B / 2 - 0.45, B / 2 + 0.45, y, { bottom: 0, faces: west ? 'n' : 's', ...field });
};
low(c, 0.95, 2.5, true); low(xe - B / 2, 0.5, 2.6, false);
column(k, xe, zs, HIGH, 2.6, { r: 0.12, square: true, stone: null });

// ---- garden walls, gate for guests, shrubs --------------------------------------------------------------------------
const body = '#a98f64', p = (x, z, y = -0.1) => [x, z, y], zw = 13.6;
tiledWall(k, [p(-14.6, zw), p(-4.4, zw)], { h: 1.25, seg: 5.2, body }); tiledWall(k, [p(0.2, zw), p(14.6, zw)], { h: 1.25, seg: 4.8, body });
const xw = -14.6; tiledWall(k, [p(xw, 3.2, 0), p(xw, 1.35, 0)], { h: 1.7, seg: 2, body }); tiledWall(k, [p(xw, -0.75, 0), p(xw, -3.6, 0.1)], { h: 1.7, seg: 3, body }); postGate(k.at(xw, 0.3, -hp), { w: 1.6, open: null, light: true });
for (const [x, z, s] of [[-12.6, -0.6, 0.85]]) bush(k, x, z, 0, s, { seed: 3 + s * 8, sub: 1 });

await finish(k, {
  id: 'andong-uiseong-kim-head-house', name: '안동 의성김씨 종택', en: 'Head House of the Uiseong Kim Clan, Andong', gu: '안동', enGu: 'Andong', ...at,
  yard: { level: 112.95, outline: [[-15, -7], [14.6, -7], [14.6, 13.9], [-15, 13.9]], edge: 3, reach: 16 },
  footprint: [[-15.2, -10], [15.2, -10], [15.2, 14], [-15.2, 14]],
  coll: [[xh, xh + 2 * B, zr, zf, 2.7], [xh + 3 * B, xe, zr, zf, 2.7], [x0, xh, zf - 5.2, zf, 3.6], [gx - 6.2, -2.05, gz - 3.6, gz + s4 + 1.5, HIGH + 2.9], [wx, xe, gz - s4, gz + s4, HIGH + 2.8], [wx, wx + B, zs, zr, 4.5], [xe - B, xe, zs, zr, 3.1], [-14.6, -4.4, zw - 0.3, zw + 0.3, 1.3], [0.2, 14.6, zw - 0.3, zw + 0.3, 1.3], [xw - 0.3, xw + 0.3, -3.6, 3.2, 1.8]],
  notes: `House modelled from the ${KHS('Treasure 450, 12-0004500000000-37')}: rebuilt after 1592, guest house of 4 by 2 bays, women's quarters on a square plan, gate range joined to both, no gate from it into the court, link of two storeys with the library above a store, hall with a large roof added at the west end, separate gate for guests. The order of the rooms in the gate range, the place of both quarters and the railed outer floor follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0034655), the bases of about 1.6 m and the small gate with steps between the quarters the heritage wiki (dh.aks.ac.kr). Ochre plaster, boards, terraces and garden wall are read from the official photographs. The map has no outline: axis and gate follow the mapped lane that ends in front of the house. Estimated: all bay widths and heights, division of the court side and rear, roofs over the court, line of the walls. The shrine on the slope behind is left out.`,
});
