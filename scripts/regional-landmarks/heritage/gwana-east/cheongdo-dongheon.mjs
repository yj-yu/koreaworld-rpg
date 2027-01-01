// Magistrate's hall of Cheongdo, about 1737, moved here about 1956 and used as a school: 7 by 3 bays closed with red brick between the
// old posts, barred windows, a tiled porch before the green door. Nothing is mapped at the official point: the front looks west as
// the record says, turned to the rows of the school beside it.
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { loft } from '../halls-south/parts-brackets.mjs';
import { ridgeBed } from '../halls-south/parts-hall.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { barredWindow, brick } from './parts-brick.mjs';
import { floor, publish, quad, start } from './parts-site.mjs';

const at = { lat: 35.64732, lon: 128.70735, ry: -1.25 };
const WOOD = '#5a3a30', DARK = '#45302a', GREEN = '#5f8a5e';
const { k } = start({ ...at, seed: 403, wood: 'dark', tint: { timber: WOOD, red: '#5b4335', redDark: '#3d2a22', greenHi: '#d9d2c0', green: '#4d3b2f', soffit: '#8d8069', board: '#6a5140', tile: '#4d4a43', tileHi: '#7d776a', ridge: '#3a3832' } });
const Y = 0.46, B = 2.5, X = 3.5 * B, bz = [1.8, 2.7, 1.8], Z = 3.15;

// ---- posts and beams with blunt beam ends -----------------------------------------------------------------------------------------
const h = rangeHall(k, { bx: Array(7).fill(B), bz, y: Y, H: 2.85, B: 0.28, r: 0.17, col: WOOD, beam: DARK, plateCol: '#4c372d', zone: '#4f5a4c', foot: 0.1, colN: 8 },
  { over: 1.3, rise: 2.55, lift: 0.36, split: 0.44, gable: '#6a5140', tiles: 'sew', tileHex: '#9b978c', rafters: 0.5 });
for (const s of 'sn') for (const x of h.S[s].P) loft(h.S[s].f, x, [[Z + 0.1, h.top + 0.03, 0.18, 0.28], [Z + 0.42, h.top + 0.03, 0.17, 0.22], [Z + 0.52, h.top + 0.08, 0.15, 0.1]], '#5f4538');

// ---- brick between the posts, one barred window a bay; the short sides have a window in the middle bay only -----------------------------
for (const [s, F] of Object.entries(h.S)) F.P.slice(1).forEach((x1, i) => {
  if (s === 's' && i === 3) return;
  const f = F.f.at(0, F.d - 0.04), a = F.P[i] + 0.15, b = x1 - 0.15, m = (a + b) / 2, w = s === 's' || s === 'n' || i === 1, top = h.top - 0.34, hole = w ? [m - 0.68, m + 0.68, Y + 0.72, Y + 2.02] : null;
  brick(f, a, b, Y - 0.02, top, { hole, hex: '#a34f3d', row: 0.2, len: 0.5, fine: s === 's' });
  if (w) barredWindow(f, ...hole, { lit: s === 's' && i === 5 });
});

// ---- door bay: posts, one green leaf closed, the other swung in, the dark corridor behind ---------------------------------------------------
const D = k.at(0, Z - 0.04), top = Y + 2.12;
brick(D, -B / 2 + 0.15, -0.95, Y, h.top - 0.34, { hex: '#a34f3d', row: 0.2, fine: false }); brick(D, 0.95, B / 2 - 0.15, Y, h.top - 0.34, { hex: '#a34f3d', row: 0.2, fine: false });
quad(D, -0.95, 0.95, top, h.top - 0.34, 0, '#6b4a3b'); quad(D, -0.95, 0.95, Y, top, -1.4, '#231f1b'); floor(D, -0.95, 0.95, -1.4, 0.02, Y + 0.02, '#8a7f70');
for (const s of [-1, 1]) { quad(D.at(s * 0.95, 0, -s * Math.PI / 2), s > 0 ? -1.4 : 0, s > 0 ? 0 : 1.4, Y, top, 0, '#4a3b32'); D.box(s * 0.95 - 0.05, s * 0.95 + 0.05, Y, top, -0.06, 0.06, GREEN, { skip: 'b' }); }
D.box(-1, 1, top, top + 0.1, -0.06, 0.07, GREEN, { skip: '' });
const leaf = f => { // framed door with six panes over a panel
  f.box(0, 0.88, Y + 0.04, top, -0.025, 0.025, GREEN, { skip: 'b' });
  for (const q of [1, -1]) { const g = q > 0 ? f : f.at(0.88, 0, Math.PI); quad(g, 0.1, 0.78, Y + 0.2, Y + 0.95, 0.03, '#527a52'); for (const u of [0.1, 0.45]) for (const v of [1.1, 1.42, 1.74]) quad(g, u, u + 0.32, Y + v, Y + v + 0.28, 0.03, '#aeb8b4'); }
};
leaf(D.at(-0.9, 0)); leaf(D.at(0.9, -0.03, Math.PI + 1.35 + Math.PI));

// ---- porch: two posts on concrete blocks, a small tiled roof that leans on the front beam ------------------------------------------------------
const zp = Z + 1.15, eave = Y + 2.42;
for (const s of [-1, 1]) {
  k.box(s * 1.28 - 0.42, s * 1.28 + 0.42, -0.4, Y + 0.02, zp - 0.55, zp + 0.3, '#a5a49d', { low: 0.8 });
  k.cyl(s * 1.28, zp, Y, eave + 0.12, 0.1, 0.09, 7, '#6d4b3c', { low: 0.8 }); k.beam([s * 1.28, eave + 0.02, Z - 0.1], [s * 1.28, eave + 0.02, zp + 0.3], 0.12, 0.16, WOOD);
}
k.beam([-1.62, eave + 0.12, zp], [1.62, eave + 0.12, zp], 0.13, 0.16, WOOD, { ends: 'both' });
const p = k.at(0, zp - 0.3), small = { EX: 1.95, EZ: 0.95, eave: eave + 0.16, rise: 0.5, lift: 0.12 };
roof(p, { ...small, kind: 'matbae', pitch: 0.39, rows: 2, plate: eave - 0.1, wallX: 1.4, wallZ: 0.32, rafters: 0.38, lod: 1, gable: '#6a5140' });
ridgeBed(p, 1.95, small.eave + small.rise, 0.12); eaveTiles(p, small, { sides: 's', hex: '#9b978c', pitch: 0.39, r: 0.07 });
k.box(-0.86, 0.86, -0.4, Y / 2, zp - 0.45, zp + 0.25, '#b0aa9d', { low: 0.8 }); floor(k, -0.86, 0.86, Z, zp - 0.45, Y + 0.012, '#b0aa9d'); k.box(-0.86, 0.86, -0.4, Y + 0.01, zp - 0.75, zp - 0.45, '#b0aa9d', { skip: 'nb' });
k.box(1.36, 1.68, Y + 1, Y + 1.24, zp + 0.1, zp + 0.13, '#e9e7de'); // small notice on the right post

// ---- base: stones set on edge in slanting rows under a concrete kerb -----------------------------------------------------------------------------
const EX = X + 0.85, EZ = Z + 0.8, kerb = '#c0b8a8';
floor(k, -EX, EX, -EZ, EZ, Y, '#b3a994');
for (const [turn, half, d] of [[0, EX, EZ], [Math.PI / 2, EZ, EX], [Math.PI, EX, EZ], [-Math.PI / 2, EZ, EX]]) {
  const f = k.at(0, 0, turn), y1 = Y - 0.1; quad(f, -half, half, -3.2, y1, d - 0.04, '#6b6152'); f.box(-half, half, y1, Y, d - 0.3, d + 0.03, kerb, { skip: 'n' });
  if (turn === Math.PI) continue;
  for (let u = -half; u < half - 0.12; u += 0.2) { const w = 0.15 + 0.04 * k.rng(), t = 0.13; f.poly([[u, -0.1, d], [Math.min(half, u + w), -0.1, d], [Math.min(half, u + w + t), y1, d], [u + t, y1, d]], f.v('#a99a80', 0.2)); }
}
oldTree(k, -EX - 2.6, EZ + 2.2, 0, { h: 9.5, r: 2.8, seed: 6, shadeHex: '#6b5a24', midHex: '#a9842f', sunHex: '#c9a544' });

await publish(k, {
  id: 'cheongdo-dongheon', name: '청도동헌', en: 'Magistrate Hall of Cheongdo', gu: '청도', enGu: 'Cheongdo', ...at, code: '31-0004030000000-37', level: 116.1,
  footprint: [[-EX - 0.8, -EZ - 0.8], [EX + 0.8, -EZ - 0.8], [EX + 0.8, EZ + 1.6], [-EX - 0.8, EZ + 1.6]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X - 0.15, X + 0.15, -Z - 0.15, Z + 0.1, h.top], [-0.86, 0.86, EZ, zp - 0.45, Y], [-0.86, 0.86, zp - 0.45, zp + 0.25, Y / 2], ...[-1, 1].map(s => [s * 1.28 - 0.42, s * 1.28 + 0.42, zp - 0.55, zp + 0.3, Y + 0.02]), ...[-1, 1].map(s => [s * 1.28 - 0.12, s * 1.28 + 0.12, zp - 0.12, zp + 0.12, eave])],
  notes: {
    documented: 'a hall of 7 by 3 bays, built about 1737 for the magistrate, moved about 1956 and turned from east to west, later a school.',
    seen: 'red brick between dark posts, one barred window in every bay, the green double door in the middle bay with one leaf open, a small tiled porch on two posts and concrete blocks, a low base of slanting field stones under a kerb, weathered tiles, an autumn yard.',
    estimated: 'place within the school yard and the exact heading (no outline is mapped), bay widths, heights, depth, the hip and gable ends, the brick and the windows of the sides and the rear, the tree.',
    left: 'the dry grass growing on the roof, the plastic sheets of a repair, the interior.',
  },
});
