// Hamokjeong, Dalseong: an open floored hall of 3 by 2 bays whose east end runs into a row of rooms 1 bay wide and 4 bays deep, a T plan.
// Documented: the T plan and its bays, about 1604, double eaves granted by the king, eave corners of the hall cut round.
// From photographs: rooms under a higher gable roof with exposed rafters, warm plaster with white paper shutters thrown open,
// a floor on posts over fieldstones, uneven flagstones in front, shrubs, a tiled wall to the east.
// Mapped: an outline of 23.5 by 19 m, 19 m south of the official point. House and yard are fitted into it.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { roof, wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, keep, lines, quad, roundCorners, start, warp } from './parts-site.mjs';
import { column, hall, hipBed, ridgeBed, signboard } from './parts-hall.mjs';
import { panel } from './parts-doors.mjs';
import { path, steps, terrace } from './parts-yard.mjs';
import { tongue } from './parts-brackets.mjs';

const at = { lat: 35.881461, lon: 128.397441, ry: 0.0491 };
const { k, ground } = start({ ...at, seed: 2053, wood: 'dark', tint: { timber: '#6a4c35' } });
const WARM = '#e2cbb0', PINK = '#dfc3b2', PAPER = '#ece9e0', Y = 0.8, HX = -1.5, WX = 4.05;
const hall3 = [2.7, 2.7, 2.7], hallD = [2.6, 2.6], wingW = 2.9, wingD = [2.35, 2.35, 2.35, 2.35];

// ---- floored hall, open to the south and west -----------------------------------------------------------------------
const hk = k.at(HX, 0), rise = 2.15, lift = 0.5;
const opening = { parts: [{ w: 0.7, t: 'wall', fill: '#6f543b', rails: [0.5] }, { w: 1.1, t: 'open' }, { w: 0.7, t: 'wall', fill: '#6f543b', rails: [0.5] }] };
const h = hall(hk, { bx: hall3, bz: hallD, y: Y, H: 2.9, B: 0.35, r: 0.18, zone: '#7a5f45', over: 1.6, rise, foot: 0.24, roofing: null, fill: { n: [opening, opening, opening] } });
const pitch = ex => ex / Math.round(ex / 0.4), base = { EZ: h.EZ, eave: h.eave, rise, plate: h.plate, wallX: h.X, wallZ: h.Z, lift, rows: 3, double: true, rafters: 0.46, gable: '#6d5139' };
warp(hk, roundCorners(h.EX, h.EZ, 1.5), () => {
  keep(hk, x => x < 0, () => roof(hk, { ...base, EX: h.EX, pitch: pitch(h.EX), kind: 'paljak', split: 0.45 }));
  hipBed(hk, { ...base, EX: h.EX, split: 0.45 }, [-1]);
});
const reach = WX - HX + 0.2; // the ridge runs into the roof of the rooms
keep(hk, x => x > 0 && x < reach - 0.7, () => roof(hk, { ...base, EX: reach, pitch: pitch(reach), kind: 'matbae', buried: true }));
ridgeBed(hk, h.EX - 0.45 * h.EZ, h.eave + rise, lift, { to: 0 });
for (const n of ['s', 'w', 'n']) h.S[n].P.forEach(x => tongue(h.S[n].f, x, h.top + 0.08, h.S[n].d, 0.5, 0.05, { h: 0.24, c: C.timber }));

const FL = Y + 0.62, L = HX - h.X, R = HX + h.X;
k.box(L, R, FL - 0.18, FL, -h.Z, h.Z + 0.15, '#8f7350', { skip: 'n', low: 0.5 });
for (let i = 1; i < 14; i++) floor(k, L + (R - L) * i / 14 - 0.012, L + (R - L) * i / 14 + 0.012, -h.Z, h.Z + 0.1, FL + 0.006, '#5f4a34');
for (const x of lines([1.35, 1.35, 1.35, 1.35, 1.35, 1.35])) k.box(HX + x - 0.1, HX + x + 0.1, Y, FL - 0.18, h.Z - 0.3, h.Z - 0.1, x % 2 ? C.stone : C.timberDark, { skip: 'nbt' });
quad(k, L, R, Y, FL - 0.18, -0.2, '#2c241d');
k.beam([L, h.top - 0.12, -0.12], [R, h.top - 0.12, -0.12], 0.2, 0.28, C.timber, { ends: '' });
for (const x of h.S.s.P.slice(1, 3)) hk.beam([x, h.top + 0.1, -h.Z], [x, h.top + 0.1, h.Z], 0.28, 0.36, C.timber, { ends: '' });
signboard(k, HX, h.top - 0.12, h.Z - 0.5, { w: 2, h: 0.8, n: 3, tilt: 0.18, ground: '#2a2724' });

// ---- rooms: ridge along z, one bay ahead of the hall and one behind it ----------------------------------------------
// In this frame local x runs to the back of the site (-z) and local z to the east.
const rk = k.at(WX, 0, Math.PI / 2), YW = Y + 0.1, HW = 3.45, rise2 = 1.95;
const shut = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.3, side: 0.35, top: 0.76, paper: PAPER, fill: WARM, below: PINK };
const blank = { t: 'wall', fill: WARM, rails: [0.3, 0.76] };
const kitchen = { t: 'plank', n: 2, sill: 0.15, side: 0.45, top: 0.66, leaf: '#6b503a', fill: WARM, over: WARM };
const g = hall(rk, {
  bx: wingD, bz: [wingW], y: YW, H: HW, B: 0.3, r: 0.18, zone: WARM, over: 1.35, rise: rise2, foot: 0.3, roofing: null, ext: 0.9,
  fill: { s: [shut, kitchen, shut, blank], n: [shut, null, null, shut], e: [blank] },
});
const wing = { EX: g.X + 1.15, EZ: g.EZ, eave: g.eave, rise: rise2, kind: 'matbae', plate: g.plate, wallX: g.X, wallZ: g.Z, lift: 0.35, rows: 3, double: 'all', rafters: 0.5, pitch: 0.42, gable: WARM };
ridgeBed(rk, roof(rk, wing).GX, g.eave + rise2, 0.35);
for (const F of [g.S.e, g.S.w]) { // timbers in the gable above the plate
  F.f.box(-0.11, 0.11, g.plate, g.eave + rise2 - 0.35, F.d + 0.86, F.d + 0.94, C.timber, { skip: 'nbt' });
  F.f.beam([-1.5, g.plate + 0.42, F.d + 0.9], [1.5, g.plate + 0.42, F.d + 0.9], 0.12, 0.24, C.timber, { ends: 'both' });
  for (const x of [-g.Z, 0, g.Z]) F.f.beam([x, x ? g.plate + 0.08 : g.eave + rise2 - 0.3, F.d], [x, x ? g.plate + 0.08 : g.eave + rise2 - 0.3, F.d + 1.05], 0.2, 0.22, C.timber, { endCol: '#8a6a4c' });
}
// South face of the rooms: white shutters thrown open beside a dark window, pink plaster up to the sill.
{
  const f = k.at(WX, g.X), y0 = YW + 0.95, y1 = YW + 2.3, W = g.Z - 0.15;
  quad(f, -W, W, Y, y0, 0, PINK); quad(f, -W, W, y1, g.top - 0.3, 0, WARM); quad(f, -W, W, y0, y1, -0.02, WARM);
  quad(f, -0.6, 0.6, y0, y1, 0.0, '#2d241d'); quad(f, -0.55, -0.1, y0 + 0.1, y1 - 0.1, 0.01, '#d9b877', 2);
  for (const y of [y0, y1]) f.box(-W, W, y - 0.08, y + 0.08, 0, 0.12, C.timber, { skip: 'new' });
  for (const s of [1, -1]) {
    f.box(s * 0.6 - 0.05, s * 0.6 + 0.05, y0, y1, 0, 0.1, C.timber, { skip: 'nbt' });
    const o = f.at(s * 0.66, 0.1, -s * 0.35), [a, b] = s > 0 ? [0, 0.62] : [-0.62, 0]; // leaf standing a little off the wall
    o.box(a, b, y0 + 0.04, y1 - 0.06, 0, 0.04, PAPER, { skip: '' });
    for (const y of [0.3, 0.7]) quad(o, a, b, y0 + (y1 - y0) * y - 0.02, y0 + (y1 - y0) * y + 0.02, 0.045, '#c9c2b2');
  }
  quad(f, 0.75, 1.0, Y - 0.35, Y - 0.05, 0.62, '#1c1714'); // flue in the base
}
// Doors of the rooms behind the hall floor.
{ const f = rk.at(0, -g.Z, Math.PI); for (const [a, b] of [[-2.2, -0.15], [0.15, 2.2]]) { quad(f, a, b, FL, g.top - 0.3, 0.02, WARM); panel(f.at(0, 0.04), a + 0.4, b - 0.4, FL, FL + 2, { t: 'door', n: 2, kind: 'straight', foot: 0.2, top: 0.95, paper: PAPER, sill: 0.08 }); } }
for (const s of [1, -1]) column(k, WX - g.Z, s * h.Z, Y, 2.9, { r: 0.18, c: C.timber });

// ---- base, flagstones, wall, planting -------------------------------------------------------------------------------
const gy = (x, z) => ground(x, z);
terrace(k, L - 1.1, WX - g.Z - 0.4, -h.Z - 1, h.Z + 1.25, Y, { bottom: -0.35, faces: 'swn', size: 0.75, row: 0.3, top: '#b8a78a' });
terrace(k, WX - g.Z - 0.9, WX + g.Z + 1, -g.X - 0.9, g.X + 0.6, Y + 0.02, { bottom: -0.5, faces: 'sewn', size: 0.8, row: 0.32, top: '#b8a78a' });
steps(k.at(-2.7, h.Z + 1.25), 1.6, Y, gy(-2.7, 5) + 0.05, { cheek: '', tread: 0.36 });
path(k, -1.6, 8.4, g.X + 0.7, g.X + 3.8, (x, z) => gy(x, z) + 0.09, { irregular: true, step: 0.8, cols: 7, hex: '#a9a08e' });
const w = (x, z) => [x, z, gy(x, z)];
tiledWall(k, [w(9.2, 5.5), w(9.2, 1), w(9.2, -4), w(9.2, -8.6), w(3, -8.6), w(-4, -8.6), w(-11, -8.6)], { h: 1.8, seg: 3.4, body: '#a58a6a' });
const leaf = { shadeHex: '#2e4a25', midHex: '#46692f', sunHex: '#6b8b42' };
for (const [x, z, s, i] of [[-7.6, 6.4, 1.1, 1], [-5.4, 7.4, 0.8, 2], [6.9, 7.6, 0.9, 3], [-9.2, 4.6, 1.3, 4]]) addBlob(k.b, { x, z, y: gy(x, z) + s * 0.55, rx: s * 1.15, ry: s * 0.85, rz: s, sub: 1, seed: i, ...leaf });
for (const [x, z, s] of [[7.4, -3, 1], [-9.4, -4.5, 1.15]]) { // crape myrtles
  const y = gy(x, z); for (const a of [0.2, 2.3, 4.4]) k.beam([x, y - 0.3, z], [x + Math.cos(a) * 0.9 * s, y + 2.5 * s, z + Math.sin(a) * 0.9 * s], 0.13, 0.13, '#a88a6d', { ends: '' });
  for (const [i, a] of [0.2, 2.3, 4.4].entries()) addBlob(k.b, { x: x + Math.cos(a) * s, z: z + Math.sin(a) * s, y: y + 3.1 * s, rx: 0.95 * s, ry: 0.75 * s, rz: 0.95 * s, sub: 1, seed: 20 + i, shadeHex: '#4a5c30', midHex: '#8c4a62', sunHex: '#b56d86' });
}

await finish(k, {
  id: 'dalseong-hamokjeong', name: '달성 하목정', en: 'Hamokjeong House, Dalseong', gu: '달성', enGu: 'Dalseong', ...at,
  footprint: [[-11.6, -9.3], [9.8, -9.3], [9.8, 9.4], [-11.6, 9.4]],
  coll: [[L - 1.1, WX - g.Z, -h.Z - 1, h.Z + 1.25, Y + 2.9], [WX - g.Z - 0.9, WX + g.Z + 1, -g.X - 0.9, g.X + 0.6, Y + 3.4], [8.9, 9.5, -8.9, 5.5, 2], [-11, 9.5, -8.9, -8.3, 2.4]],
  notes: `House modelled from the ${KHS('Treasure 2053, 1122220530000')}: about 1604, hall of 3 by 2 bays joined to rooms 1 bay wide and 4 bays deep in a T plan. The round cut eave corners and the second row of rafters follow the heritage wiki of the Academy of Korean Studies (dh.aks.ac.kr). Higher gable roof of the rooms, open white shutters, plaster colours, base stones and flagstones are read from the official photograph. Heading and centre follow the mapped outline of 23.5 by 19 m, 19 m south of the official point, which is taken to be house and yard. Estimated: that the rooms reach one bay beyond the hall on both sides, bay widths, heights, back and east walls, garden wall, planting and the strokes on the signboard.`,
});
