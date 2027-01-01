// Taegojeong, Dalseong: guest hall of 4 by 2 bays, floored hall in the east half, heated rooms and a kitchen in the west half.
// Documented: bays and rooms, one leaf front open with a low railing, plank doors at the side and back of the floored hall, simple winged
// brackets, a base of long dressed stones on a fieldstone terrace, hip and gable at the hall end, a lean-to skirt under the gable at the rooms.
// From photographs: dark bare timber, white plaster, paired board shutters, flight of steps with sloped side stones, two signboards.
// Mapped: the outline next to the official point is 14 m long, which fits four bays and eaves. It is drawn only 5 m deep.
import { roof, wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, keep, quad, start } from './parts-site.mjs';
import { loft, tongue } from './parts-brackets.mjs';
import { balustrade, hall, hipBed, ridgeBed, signboard } from './parts-hall.mjs';
import { steps, terrace } from './parts-yard.mjs';

const at = { lat: 35.911149, lon: 128.416749, ry: -0.3068 };
const { k, ground } = start({ ...at, seed: 554, wood: 'dark', tint: { timber: '#76563c', board: '#6d4e36' } });
const WHITE = '#e4dfd3', SHUTTER = '#8e6643', Y = 1.0, H = 2.85, B = 0.42, r = 0.19;
const bx = [2.6, 2.6, 2.75, 2.75], bz = [2.55, 2.55];

const room = { t: 'window', n: 2, kind: 'none', foot: 0.5, sill: 0.3, side: 0.35, top: 0.86, paper: SHUTTER, leaf: SHUTTER, fill: WHITE };
const white = { t: 'wall', fill: WHITE, rails: [0.4], posts: 1 };
const board = { t: 'plank', n: 2, top: 0.8, sill: 0.42, side: 0.25, leaf: '#7b5a3e', over: WHITE, fill: '#8a6a4b', rails: [0.2, 0.8] };
const rise = 2.75, over = 1.6, lift = 0.5;
const h = hall(k, {
  bx, bz, y: Y, H, B, r, zone: WHITE, over, rise, foot: 0.14, roofing: null, inner: [[2, 1]], skipCol: (i, j) => i === 3 && j === 1,
  fill: { s: [room, room, null, null], e: [board, board], n: [board, board, white, { t: 'plank', n: 2, top: 0.72, leaf: '#6d4e36', side: 0.5, fill: WHITE }], w: [white, room] },
});

// ---- roof: hip and gable to the east, gable with a lean-to skirt to the west ----------------------------------------
const base = { EZ: h.EZ, eave: h.eave, rise, plate: h.plate, wallX: h.X, wallZ: h.Z, lift, rows: 4, double: true, rafters: 0.5, gable: WHITE }, pitch = ex => ex / Math.round(ex / 0.42); // a whole number of courses in each half, so that the halves meet
keep(k, x => x > 0, () => roof(k, { ...base, EX: h.EX, pitch: pitch(h.EX), kind: 'paljak', split: 0.42 }));
const EW = h.X + 0.5; // the west verge stands just outside the wall, the skirt runs on below it
keep(k, x => x < 0, () => roof(k, { ...base, EX: EW, pitch: pitch(EW), kind: 'matbae' }));
hipBed(k, { ...base, EX: h.EX }, [1]);
ridgeBed(k, h.EX - 0.42 * h.EZ, h.eave + rise, lift, { from: 0 });
ridgeBed(k, EW, h.eave + rise, lift, { to: 0 });
{
  const f = k.at(-h.X, 0, -Math.PI / 2), a = h.EZ - 0.05, top = h.eave + 0.72, low = h.eave - 0.02, z0 = 0.25, z1 = over - 0.05, n = 16;
  for (let i = 0; i < n; i++) { // tile courses of the skirt, mitred at both corners
    const u = -a + 2 * a * i / n, v = -a + 2 * a * (i + 1) / n, s = a - (z1 - z0) * 0.9, U = Math.max(-s, Math.min(s, u)), V = Math.max(-s, Math.min(s, v)), c = f.v(C.tile, 0.12), g = f.v(C.tileHi, 0.12), up = q => low + 0.3 * (Math.abs(q) / a) ** 5, m = (u + v) / 2, M = (U + V) / 2;
    f.poly([[u, up(u), z1], [m, up(m) + 0.07, z1], [M, top + 0.07, z0], [U, top, z0]], [c, g, g, c]); f.poly([[m, up(m) + 0.07, z1], [v, up(v), z1], [V, top, z0], [M, top + 0.07, z0]], [g, c, c, g]);
    f.poly([[u, up(u) - 0.14, z1], [v, up(v) - 0.14, z1], [v, up(v), z1], [m, up(m) + 0.07, z1], [u, up(u), z1]], c.map(q => q * 0.7));
    f.poly([[U, h.plate + 0.24, 0], [V, h.plate + 0.24, 0], [v, up(v) - 0.12, z1], [u, up(u) - 0.12, z1]], C.soffit);
    if (i % 2) f.spar([M, h.plate + 0.16, 0.05], [m, up(m) - 0.2, z1 - 0.1], 0.12, 0.13, C.timber, C.timberDark);
  }
  for (const s of [1, -1]) f.beam([s * (a - 1.25), top + 0.1, z0 - 0.05], [s * a, low + 0.42, z1], 0.24, 0.24, C.ridge, { under: false, endCol: C.mortar });
  f.beam([-a + 1.2, top + 0.09, z0], [a - 1.2, top + 0.09, z0], 0.24, 0.2, C.ridge, { ends: 'both', under: false });
}

// ---- winged brackets on the columns, rests between them -------------------------------------------------------------
for (const F of Object.values(h.S)) F.P.forEach((x, i) => {
  tongue(F.f, x, h.top + 0.1, F.d, 0.62, 0.16, { w: 0.13, h: 0.26, c: C.timber, n: 3 });
  F.f.box(x - 0.42, x + 0.42, h.top + 0.05, h.top + 0.22, F.d - 0.05, F.d + 0.1, C.timber, { skip: 'nt' });
  if (i) loft(F.f, (x + F.P[i - 1]) / 2, [[F.d - 0.02, h.top + 0.2, 0.42, 0.3], [F.d + 0.09, h.top + 0.24, 0.3, 0.22]], C.board);
});

// ---- floored hall ---------------------------------------------------------------------------------------------------
const FL = Y + 0.5, xm = h.S.s.P[2];
k.box(xm, h.X, FL - 0.2, FL, -h.Z, h.Z, '#86643f', { skip: '', low: 0.5 });
for (let i = 0; i < 7; i++) quad(k.at(0, 0, 0), xm + 0.1 + (h.X - xm) * i / 7, xm + 0.13 + (h.X - xm) * i / 7, FL - 0.2, FL, h.Z + 0.005, C.timberDark);
for (const s of [1, -1]) balustrade(k, s > 0 ? [h.S.s.P[3] + 0.2, h.Z + 0.02] : [xm + 0.2, h.Z + 0.02], s > 0 ? [h.X - 0.2, h.Z + 0.02] : [h.S.s.P[3] - 0.9, h.Z + 0.02], FL, { h: 0.62, c: '#9a7347', board: '#93693f' });
const inner = k.at(xm, 0, Math.PI / 2); // plastered wall of the rooms, seen across the floor
for (const s of [1, -1]) { quad(inner, s > 0 ? 0.15 : -h.Z, s > 0 ? h.Z : -0.15, FL, h.top + 0.2, 0.02, WHITE); quad(inner, s * 1.25 - 0.55, s * 1.25 + 0.55, FL + 0.1, FL + 1.75, 0.05, '#d8c79f', s > 0 ? 2 : 0); for (const u of [-0.58, 0, 0.58]) inner.box(s * 1.25 + u - 0.04, s * 1.25 + u + 0.04, FL + 0.05, FL + 1.8, 0.02, 0.09, C.timber, { skip: 'nb' }); }
k.beam([xm, h.top - 0.2, 0], [h.X, h.top - 0.2, 0], 0.2, 0.3, C.timber, { ends: '' });
k.beam([(xm + h.X) / 2, h.top + 0.05, -h.Z], [(xm + h.X) / 2, h.top + 0.05, h.Z], 0.3, 0.36, C.timber, { ends: '' });
signboard(k, h.S.s.P[2] + 1.35, h.top - 0.05, h.Z + 0.5, { w: 1.5, h: 0.62, n: 3, tilt: 0.2 });
signboard(k, h.S.s.P[1] + 0.1, h.top - 0.05, h.Z + 0.5, { w: 1.5, h: 0.55, n: 4, tilt: 0.2, ground: '#d9d2c0', ink: '#2c2925' });

// ---- base, terrace, steps, wall -------------------------------------------------------------------------------------
const X = h.X + 1.2, Z = h.Z + 1.15, low = ground(0, 6) + 0.05;
terrace(k, -X, X, -Z, Z, Y, { bottom: s => (s === 's' ? 0.0 : -0.4), faces: 'sew', cope: 0.24, size: 1.7, row: 0.4, dressed: true, amt: 0.1, top: '#b3a78f' });
terrace(k, -X - 1.2, X + 1.2, Z - 0.1, Z + 0.9, 0.02, { bottom: low, faces: 'sew', size: 0.6, row: 0.38, hex: '#958b7c', top: '#8d8a66' });
steps(k.at(1.2, Z), 1.7, Y, 0.02, { cheek: 'slab', tread: 0.3 });
steps(k.at(1.2, Z + 0.9), 1.9, 0.02, low, { cheek: 'slab', tread: 0.3 });
const g = (x, z) => [x, z, ground(x, z)];
tiledWall(k, [g(X + 1.7, -5), g(X + 1.7, -1), g(X + 1.7, 1.4), g(X + 1.7, 4.2)], { h: 1.7, seg: 2, body: '#9b7c5c' });

await finish(k, {
  id: 'dalseong-taegojeong', name: '달성 태고정', en: 'Taegojeong House, Dalseong', gu: '달성', enGu: 'Dalseong', ...at,
  footprint: [[-8.2, -5.2], [8.9, -5.2], [8.9, 4.5], [2.9, 4.8], [2.9, 7.4], [-8.2, 7.4]], coll: [[-X, X, -Z, Z, Y + H], [X + 1.4, X + 2, -5, 4.2, 2.2]],
  notes: `House modelled from the ${KHS('Treasure 554, 1122205540000')}: 4 by 2 bays, rebuilt in 1614, floored hall in the two east bays, rooms and kitchen in the two west bays, railing at the hall front, plank doors assumed by the record at its side and back. Base stones, winged brackets and the lean-to skirt on the room side follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0058876). Timber colours, shutters, steps and signboards are read from the official photographs. Placed on the mapped outline nearest to the official point (19 m away, 14 m long, drawn only 5 m deep), which is an inference. Estimated: bay widths, heights, terrace levels, garden wall and the strokes on the signboards.`,
});
