// Yangjindang, Sangju: a house of 9 by 7 bays closed round a court, with floors raised a good metre on posts.
// Documented: 1626, square plan, rooms two deep in the main house at the back, six front columns there that are square below the floor
// and round above it, double eaves with squared rafters only over that veranda, paired windows with a middle post.
// From photographs: hip and gable ends that face south over both wings and east and west over the main house, white plaster between dark posts,
// lattice windows, a floored recess at the east end of the front, boards below the sills, a ditch with a slab bridge, a tiled wall under the hill.
// Mapped: outline 28.5 by 21.5 m, front to the south south east.
import { roof, wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, floor, keep, lines, quad, start } from './parts-site.mjs';
import { hall, hipBed, ridgeBed } from './parts-hall.mjs';
import { panel } from './parts-doors.mjs';
import { steps, terrace } from './parts-yard.mjs';

const at = { lat: 36.364112, lon: 128.229059, ry: 0.4909 };
const { k, ground } = start({ ...at, seed: 1568, wood: 'dark', tint: { timber: '#5e4531', board: '#6a4e38' } });
const WHITE = '#e9e6de', Y = 0.75, r = 0.16;
const BX = Array(9).fill(2.85), X = 12.825, FD = 2.8, ZF = 9.4, WB = [2.3, 2.3], WZ = Array(4).fill(2.425), MB = [2.35, 2.35, 1.6];

const win = { t: 'window', n: 2, kind: 'straight', foot: 0, sill: 0.3, side: 0.5, top: 0.8, paper: '#8d7f68', leaf: '#5a412d', fill: WHITE };
const high = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.44, side: 0.6, top: 0.82, paper: '#93866e', leaf: '#5a412d', fill: WHITE, below: '#5d4633' };
const white = { t: 'wall', fill: WHITE, rails: [0.42] }, split = { ...white, posts: 1 };
const plank = { t: 'plank', n: 2, sill: 0.14, side: 0.35, top: 0.72, leaf: '#6b4f39', fill: WHITE };
const store = { parts: [{ w: 1, ...plank, side: 0.1 }, { w: 0.6, ...white }] };
const open = { t: 'open' };

// ---- front range: columns, beams and nine bays; the roofs follow below ----------------------------------------------
const fk = k.at(0, ZF - FD / 2), H = 2.75;
const front = hall(fk, { bx: BX, bz: [FD], y: Y, H, B: 0.22, r, zone: WHITE, over: 1.25, foot: 0.12, roofing: null, square: true, fill: {
  s: [plank, store, win, white, open, win, win, open, open], n: [split, split, white, white, open, white, white, split, split], e: [plank], w: [split],
} });
// Middle gate: posts, board leaves folded back into the passage.
for (const s of [1, -1]) { const g = fk.at(s * 1.2, 0, s * -Math.PI / 2); panel(g, -1.3, 1.3, Y, front.top, { t: 'wall', fill: WHITE, rails: [0.4] }); g.at(0.4, 0.12).box(-0.55, 0.55, Y + 0.1, Y + 2.1, 0, 0.06, '#6b4f39', { skip: 'nb' }); }
// Floored recess at the east end: floor on short posts, wall set back 1.3 m with one double and one single door.
{
  const x0 = X - 5.7 + 0.08, z = ZF - 1.3, FL = Y + 0.45, f = k.at(0, z);
  k.box(x0, X + 0.05, FL - 0.14, FL, z, ZF + 0.35, '#7c6247', { skip: 'n', low: 0.5 }); quad(k, x0, X, Y, FL - 0.14, ZF - 0.5, '#221b16');
  for (let i = 1; i < 12; i++) floor(k, x0 + 5.6 * i / 12 - 0.012, x0 + 5.6 * i / 12 + 0.012, z, ZF + 0.35, FL + 0.006, '#4f3d2c');
  for (const [a, b, n] of [[x0, X - 2.9, 2], [X - 2.8, X, 2]]) panel(f, a, b, FL, front.top, { t: 'door', n, kind: 'straight', foot: 0.55, side: 0.55, top: 0.82, leaf: '#6b4f39', paper: '#8d7f68', fill: WHITE });
  for (const x of [x0 + 0.2, X - 2.85, X - 0.2]) k.box(x - 0.1, x + 0.1, Y, FL - 0.14, ZF + 0.1, ZF + 0.3, C.timberDark, { skip: 'nbt' });
  k.box(x0 - 5.7, x0 - 0.1, FL - 0.12, FL - 0.02, ZF, ZF + 0.35, '#7c6247', { skip: 'n', low: 0.5 }); // narrow step board under the two windows
}

// ---- wings ----------------------------------------------------------------------------------------------------------
// In the frame of a wing local x runs north (-z of the site) and local z east. The outer wall is s for the east wing, n for the west one.
const rise = 2.35, lift = 0.35, zN = ZF - FD - 9.7, mid = (ZF - FD + zN) / 2, ex = X - 2.3, pitch = a => a / Math.round(a / 0.48);
for (const s of [1, -1]) {
  const f = k.at(s * ex, mid, Math.PI / 2), outer = s > 0 ? [split, win, plank, high] : [high, split, split, plank], inner = [split, split, plank, split];
  const w = hall(f, { bx: WZ, bz: WB, y: Y, H, B: 0.22, r, zone: WHITE, over: 1.25, foot: 0.12, roofing: null, square: true, fill: s > 0 ? { s: outer, n: inner } : { n: outer, s: inner } });
  // Roof from the front eave to the main house, hip and gable to the south, running into the main roof in the north.
  const zS = ZF + 1.25, zE = zN - 1.9, g = k.at(s * ex, (zS + zE) / 2, Math.PI / 2), L = (zS - zE) / 2, o = { EX: L, EZ: w.EZ, eave: w.eave, rise, lift, plate: w.plate, wallX: L - 1.25, wallZ: w.Z, rows: 2, lod: 1, rafters: 0.85, pitch: pitch(L), gable: WHITE };
  const seen = (y, z) => y > w.eave - 0.02 || z * s > -0.6; // rafters over the court are left out, nobody walks there
  keep(g, (x, y, z) => x < 0 && seen(y, z), () => roof(g, { ...o, kind: 'paljak', split: 0.45 })); hipBed(g, { ...o, split: 0.45 }, [-1]);
  keep(g, (x, y, z) => x > 0 && seen(y, z), () => roof(g, { ...o, kind: 'matbae', buried: true }));
  ridgeBed(g, L - 0.45 * o.EZ, w.eave + rise, lift, { to: 0 }); ridgeBed(g, L, w.eave + rise, lift, { from: 0 });
  const q = g.at(-L + 0.45 * o.EZ + 0.42, 0, -Math.PI / 2), y = w.eave + rise * 0.72; // vent and rail in the south gable
  quad(q, -0.12, 0.12, y, y + 0.24, 0.05, '#2a211a'); q.box(-1.7, 1.7, y - 0.5, y - 0.38, 0, 0.06, C.timber, { skip: 'newb' });
}
// Roof of the front range between the wings, eaves in one line with theirs.
const M = ex + 0.2, fr = { EX: M, EZ: FD / 2 + 1.25, eave: front.eave, rise: 1.75, lift: 0.05, plate: front.plate, wallX: M, wallZ: FD / 2, rows: 2, lod: 1, rafters: 0.85, pitch: pitch(M), kind: 'matbae', buried: true };
keep(fk, (x, y, z) => Math.abs(x) < M - 0.5 && (y > fr.eave - 0.02 || z > -0.3), () => roof(fk, fr)); ridgeBed(fk, M, fr.eave + fr.rise, 0.05);

// ---- main house: raised floor, veranda to the court -----------------------------------------------------------------
const ZM = zN - 3.15, mk = k.at(0, ZM), HM = 3.95, room = { t: 'wall', fill: WHITE, rails: [0.3, 0.7], posts: 1 };
const pair = { ...high, side: 0.45, kind: 'grid' };
const main = hall(mk, { bx: BX, bz: MB, y: Y, H: HM, B: 0.3, r: 0.19, zone: WHITE, over: 1.4, end: 1.5, rise: 2.95, foot: 0.12, square: true,
  fill: { n: [split, high, split, pair, pair, pair, high, split, high], e: [open, high, high], w: [high, high, open] },
  skipCol: (i, j) => j === 3,
  roofing: { lift: 0.45, split: 0.42, rows: 3, lod: 1, double: true, rafters: 0.85, pitch: 0.5, gable: WHITE } });
const FL = Y + 1.15, vz = ZM + main.Z;
for (const x of lines(BX).slice(2, 8)) { // the six columns: squared under the floor, round above
  k.box(x - 0.2, x + 0.2, Y, FL, vz - 0.2, vz + 0.2, C.timber, { skip: 'tb', low: 0.7 }); k.cyl(x, vz, FL, main.top, 0.19, 0.17, 8, C.timber, { low: 0.8 }); k.box(x - 0.3, x + 0.3, Y - 0.05, Y + 0.08, vz - 0.3, vz + 0.3, C.stoneHi);
}
k.box(-8.6, 8.6, FL - 0.18, FL, vz - 1.6, vz + 0.2, '#7c6247', { skip: '', low: 0.5 }); quad(k, -8.6, 8.6, Y, FL - 0.18, vz - 1.55, '#2a211b');
const inn = k.at(0, vz - 1.6); // three heated rooms with paired windows, three bays of open hall
lines(BX).slice(2, 8).forEach((x, i, a) => { if (i < 5) panel(inn, x, a[i + 1], FL, main.top - 0.1, i < 3 ? { ...pair, sill: 0.18, foot: 0, below: WHITE } : room); });
steps(k.at(-1.4, vz + 0.2), 1.3, FL, Y, { cheek: '', tread: 0.26, rise: 0.23, hex: '#7c6247' });

// ---- court, base, ditch, wall ---------------------------------------------------------------------------------------
terrace(k, -X - 0.75, X + 0.75, zN - 7.2, ZF + 0.95, Y, { bottom: s => (s === 's' ? -0.5 : s === 'n' ? 0.45 : -0.2), faces: 'sew', size: 0.9, row: 0.4, hex: '#a39b8d', dressed: true, top: '#b7a585' });
steps(k.at(0, ZF + 0.95), 1.9, Y, ground(0, 11) + 0.05, { cheek: '', tread: 0.38 });
const g = (x, z) => [x, z, ground(x, z)];
tiledWall(k, [g(-15.6, -13.4), g(-8, -13.4), g(0, -13.4), g(8, -13.4), g(14.6, -13.4)], { h: 1.9, seg: 3.8, body: '#b08f68' });
{ // stone lined ditch along the east side, slab bridge
  const x = 15.2, y = z => ground(x, z) + 0.1;
  for (let z = -8; z < 11; z += 2.4) for (const s of [1, -1]) k.box(x + s * 0.45 - 0.14, x + s * 0.45 + 0.14, y(z) - 0.8, y(z), z, z + 2.36, C.stone, { skip: 'b', amt: 0.15 });
  for (let z = -8; z < 11; z += 4.8) floor(k, x - 0.32, x + 0.32, z, z + 4.8, y(z) - 0.07, '#4b4a3c');
  k.box(x - 0.9, x + 0.9, y(8) + 0.0, y(8) + 0.14, 6.2, 8.4, '#8f8a80', { skip: '' });
}

await finish(k, {
  id: 'sangju-yangjindang', name: '상주 양진당', en: 'Yangjindang House, Sangju', gu: '상주', enGu: 'Sangju', ...at,
  footprint: [[-16, -13.9], [16, -13.9], [16, 11.6], [-16, 11.6]],
  coll: [[-X, X, ZF - FD, ZF, Y + H], [-X, -X + 4.6, zN, ZF, Y + H], [X - 4.6, X, zN, ZF, Y + H], [-X, X, zN - 6.3, zN, Y + HM], [-15.6, 14.6, -13.7, -13.1, 2.3]],
  notes: `House modelled from the ${KHS('Treasure 1568, 1123715680000')}: 1626, repaired in 1807, 9 by 7 bays round a court, raised floors, rooms two deep, six veranda columns square below and round above, double eaves over the veranda only, paired windows with a middle post. The front range is a reconstruction made after excavations of 2004 and 2010 (heritage wiki, dh.aks.ac.kr). Gable ends, plaster, windows, floored recess, ditch and wall are read from the official photographs. Position, heading and size follow the mapped outline (28.5 by 21.5 m). Estimated: bay widths, heights, order of the doors and windows, the court side and the west side.`,
});
