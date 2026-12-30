// Geungnakjeon of Bongamsa in Mungyeong: one tall square room ringed by an open aisle of twelve columns, two square roofs above each other with a stone finial, like a small wooden pagoda.
// Run: node scripts/regional-landmarks/heritage/halls3/mungyeong-bongamsa-geungnakjeon.mjs
import { DANCHEONG } from '../halls-chungcheong/parts-hall.mjs';
import { STONES, block, flight, shrub, terrace } from '../halls-chungcheong/parts-yard.mjs';
import { doors, plaster } from '../halls-yeongnam/parts-doors.mjs';
import { setRows } from '../halls2-east/parts-eaves.mjs';
import { framedBase } from '../halls2-east/parts-base.mjs';
import { column, sides } from '../halls-south/parts-hall.mjs';
import { loft } from '../halls-south/parts-brackets.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { LIT } from '../../../lib/modern-kit.mjs';
import { board } from './parts-names.mjs';
import { squareRoof } from './parts-squareroof.mjs';
import { EVEN, lines, open, publish, quad, spread, treads } from './parts-site.mjs';

const at = { lat: 36.700224, lon: 128.006467, ry: -0.2332 }, { k, sea, ground } = await open({ ...at, seed: 1574, wood: 'painted', tint: { green: '#3f7564', soffit: '#7a4a38', red: '#8a3b2c', greenHi: '#7fb09a' } });
const T1 = 1.1, T2 = 2.2, Y = 3.05, f = k.at(0, 0, 0, Y), RED = '#8c4436', B = 1.75, H = 2.05, bays = [2.1, 2.2, 2.1], X = 3.2;
const p = { ...DANCHEONG, column: RED, beam: '#7c3528', lintel: '#4a7866', tongue: ['#54806c', '#9a7a58'], arms: ['#4f7d6b', '#80513f'], lip: '#cdb98c', block: '#a8623f', infill: '#3f4f45', under: '#5a3428' };

// ---- aisle: twelve low columns, a pale lotus carved round each head, painted tie beams ------------------------------------
const S = sides(f, bays, bays), P = lines(bays);
P.forEach((x, i) => P.forEach((z, j) => { if (i % 3 && j % 3) return; column(f, x, z, 0, H, { r: 0.17, c: RED, n: 9, stone: '#a98f78', foot: 0.12 }); f.cyl(x, z, H - 0.5, H - 0.42, 0.175, 0.175, 9, '#d8d2c2'); f.cyl(x, z, H - 0.42, H - 0.2, 0.17, 0.27, 8, '#d9b3a2'); f.cyl(x, z, H - 0.2, H - 0.06, 0.27, 0.2, 8, '#c78f7c', { cap: true }); }));
for (const { f: g, d, P: cols } of Object.values(S)) {
  g.beam([-X - 0.3, H - 0.22, d], [X + 0.3, H - 0.22, d], 0.16, 0.28, p.lintel, { ends: 'both' }); g.beam([-X - 0.38, H + 0.22, d], [X + 0.38, H + 0.22, d], 0.22, 0.2, '#6d3226', { ends: 'both' });
  quad(g, -X, X, H - 0.08, H + 0.14, d - 0.02, '#5f7462');
  cols.forEach((x, i) => {
    loft(g, x, [[d + 0.05, H + 0.02, 0.13, 0.24], [d + 0.34, H + 0.06, 0.12, 0.16], [d + 0.52, H + 0.17, 0.08, 0.06]], '#5b8a76'); g.box(x - 0.42, x + 0.42, H - 0.04, H + 0.12, d - 0.05, d + 0.08, '#4f7d6b', { skip: 'nt', low: 0.6 });
    if (i) { const m = (x + cols[i - 1]) / 2, w = x - cols[i - 1]; for (const [u, c] of [[-0.38, '#c96a3c'], [-0.31, '#e4d3a4'], [0.31, '#e4d3a4'], [0.38, '#c96a3c']]) quad(g, m + u * w - 0.05, m + u * w + 0.05, H - 0.35, H - 0.1, d + 0.085, c); g.box(m - 0.16, m + 0.16, H - 0.08, H + 0.12, d - 0.03, d + 0.06, '#c08a5a', { skip: 'nt' }); }
  });
}
const lower = squareRoof(f, { A: 4.55, a: X, top: B, eave: H + 0.34, rise: 1.02, plate: H + 0.16, lift: 0.42, pitch: 0.5, rows: 2, rafters: 0.5, rafterCol: '#6f6a5e', tip: '#d9835a' });

// ---- room: four thick columns that rise through the lower roof, board walls and lattice, a wooden step round it -------------------
const up = lower + 0.32;
deck(f, [-B - 0.42, B + 0.42], [-B - 0.42, B + 0.42], 0.34, { hex: '#7a4a38', gap: 0.5, t: 0.34, under: false });
for (const x of [-B, B]) for (const z of [-B, B]) f.cyl(x, z, 0.3, up, 0.27, 0.24, 10, RED);
const slats = doors({ leaves: 2, lattice: 'comb', wood: '#6d5a48', paper: '#d3c8b0', frame: RED, foot: 0.32, jamb: 0.35, sill: 0.12, head: 0.3 }), closed = plaster({ posts: [0.5], rails: [0.45], wood: RED, tone: '#c9b591' }), wide = 2 * B - 0.5;
for (const [turn, fill] of [[Math.PI / 2, slats], [Math.PI, closed], [-Math.PI / 2, slats]]) fill(f.at(0, 0, turn).at(0, B), wide, 0.34, lower - 0.2);
{ // front: middle leaves folded open to both sides, slatted panes beside them, the altar in the dark behind
  const g = f.at(0, B), t = 2.35; quad(g, -wide / 2, wide / 2, 0.34, lower, -0.03, '#1b1511'); quad(g, -0.34, 0.34, 0.75, 1.5, -0.02, '#8a6830', LIT);
  g.box(-wide / 2, wide / 2, 0.34, 0.5, -0.03, 0.1, RED, { skip: 'nb' }); g.box(-wide / 2, wide / 2, t, t + 0.14, -0.03, 0.1, RED, { skip: 'n' }); quad(g, -wide / 2, wide / 2, t + 0.14, lower, 0, '#8d5a44');
  for (const s of [-1, 1]) {
    const r = (a, b, c, d, z, hex) => quad(g, Math.min(s * a, s * b), Math.max(s * a, s * b), c, d, z, hex);
    r(0.46, 0.92, 0.5, t, 0.09, '#7c4a38'); r(0.5, 0.88, 0.86, t - 0.05, 0.1, '#ebe7dc'); r(0.98, wide / 2, 0.5, t, 0.02, '#b9ad94'); for (let i = 0; i < 6; i++) r(1.02 + i * 0.085, 1.045 + i * 0.085, 0.9, t, 0.04, '#5b4a3c'); r(0.98, wide / 2, 0.5, 0.9, 0.05, '#8d5a44'); for (const y of [1.2, 1.6, 2]) r(0.98, wide / 2, y, y + 0.03, 0.045, '#5b4a3c'); g.box(s * 0.95 - 0.04, s * 0.95 + 0.04, 0.5, t, 0, 0.1, RED, { skip: 'nb' });
  }
}
// ---- upper storey: lintel, two step sets on the corners and two more on every side, the pyramid roof on four thin props -------------
const y1 = up + 0.1, set = { steps: 2, out: 0.27, h: 0.215, half: 0.32, tongues: ['up', 'up', 'blunt'] }, plate = y1 + 0.16 + 3 * 0.215, h = { X: B, Z: B, y1, plate }, spots = spread([2 * B], [2]);
for (let i = 0; i < 4; i++) { const g = f.at(0, 0, i * Math.PI / 2); quad(g, -B, B, lower - 0.1, up, B - 0.02, '#7a5240'); g.beam([-B - 0.3, up - 0.13, B], [B + 0.3, up - 0.13, B], 0.2, 0.26, p.lintel, { ends: 'both' }); g.beam([-B - 0.36, up + 0.05, B], [B + 0.36, up + 0.05, B], 0.4, 0.12, p.beam, { ends: 'both' }); quad(g, -B, B, plate + 0.2, plate + 0.5, B - 0.03, p.infill); }
setRows(f, h, p, set, { s: spots, e: spots, n: spots, w: spots }, { fine: 's' });
const A = 4.0, eave = plate - 0.08, peak = squareRoof(f, { A, a: B + 0.5, eave, rise: 2.25, plate: plate - 0.08, lift: 0.55, pitch: 0.5, rows: 3, rafters: 0.55, double: true, rafterCol: '#6f4a3a', tip: '#7fb09a' });
for (const x of [-1, 1]) for (const z of [-1, 1]) f.cyl(x * 2.95, z * 2.95, H + 0.95, eave + 0.02, 0.065, 0.06, 7, '#a8432f');
board(f, '極樂殿', { y: up - 0.05, z: B + 0.5, size: 0.36, ground: '#2c2a29', ink: '#e6e2d6', rim: '#3d4a44', edge: 0.06, lean: 0.24 });
for (const [a, b, r, q] of [[-0.1, 0.16, 0.46, 0.42], [0.16, 0.3, 0.3, 0.36], [0.3, 0.52, 0.36, 0.2], [0.52, 0.64, 0.16, 0.27], [0.64, 0.8, 0.27, 0.14], [0.8, 1.05, 0.13, 0.17], [1.05, 1.32, 0.17, 0.02]]) f.cyl(0, 0, peak + a, peak + b, r, q, 10, '#d5d1c6', { cap: true });

// ---- base of framed slabs, two planted banks of field stone and the long flight that runs through both -----------------------------
framedBase(k, -3.85, 3.85, -3.85, 3.85, Y, { h: Y - T2, slab: 1.5, tone: '#b08f76', floorHex: '#b59f86', deep: 1, gap: [-0.8, 0.8] });
flight(k, 0, 3.9, 1.65, Y, T2, { rise: 0.21, tread: 0.32, hex: '#c0b5a4' });
const ROCK = { tone: STONES.rubble, w: 1.25, h: 0.5, cap: 0.22, deep: 6 }, z1 = 6.3, z2 = 8.6, W = 6.6;
terrace(k, block(W, z1, -5.4), T2, EVEN, { ...ROCK, floorHex: '#a59a72' }); terrace(k, block(W + 0.8, z2, z1 - 0.05), T1, EVEN, { ...ROCK, floorHex: '#75804a' });
flight(k, 0, z1, 2.1, T2, 0, { rise: 0.17, tread: 0.36, hex: '#c9c1b2', cheek: '#b5ad9e' });
for (const [x, z, y, r, c] of [[-1.9, 7.5, T1, 0.6, '#5f7f38'], [-3, 7.3, T1, 0.75, '#4a6a34'], [-5.2, 7.4, T1, 0.9, '#35502b'], [1.9, 7.5, T1, 0.5, '#8a9a40'], [2.9, 7.4, T1, 0.65, '#6f8a3a'], [4.2, 7.7, T1, 0.45, '#5d7a38'], [-4.6, 5.5, T2, 0.5, '#6d8440'], [4.8, 5.4, T2, 0.55, '#587a36'], [2.6, 5.6, T2, 0.35, '#7f9044']]) shrub(k, x, z, y, r, c);
oldTree(k, 6.3, 7.5, T1, { h: 5, r: 1.25, girth: 0.14, seed: 6 }); infoBoard(k, 5.1, 3.6, T2, { w: 1.1, post: '#6a5a4c' });

await publish(k, {
  id: 'mungyeong-bongamsa-geungnakjeon', name: '문경 봉암사 극락전', en: 'Geungnakjeon Hall of Bongamsa Temple, Mungyeong', gu: '문경', enGu: 'Mungyeong', ...at, code: '12-0015740000000-37', level: sea + ground(0, 10),
  footprint: [[-W - 0.9, -5.6], [W + 0.9, -5.6], [W + 0.9, 8.9], [1.4, 8.9], [1.4, 11.2], [-1.4, 11.2], [-1.4, 8.9], [-W - 0.9, 8.9]],
  coll: [[-3.85, 3.85, -3.85, 3.85, Y], [-W, W, -5.4, z1, T2], [-W - 0.8, W + 0.8, z1, z2, T1], [-B - 0.42, B + 0.42, -B - 0.42, B + 0.42, Y + 0.34], [-B, B, -B, B, Y + 5], ...P.flatMap((x, i) => P.filter((z, j) => !(i % 3 && j % 3)).map(z => [x - 0.17, x + 0.17, z - 0.17, z + 0.17, Y + H])), ...treads(0, 3.9, 1.65, Y, T2, { rise: 0.21, tread: 0.32 }), ...treads(0, z1, 2.1, T2, 0, { rise: 0.17, tread: 0.36 })],
  notes: {
    documented: 'a tall single storey room ringed by a lower aisle, so that it looks like two storeys, column lines of the room and of the aisle that do not meet, an old base. The Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0023953) adds one bay by one, twelve outer and four inner columns, base of framed slabs, bracket sets of two steps with two more sets on each side, single eaves with square rafters below (drawn as plain rafters), double eaves above, square pointed roofs, finial.',
    seen: 'lotus carved round the column heads, painted tie beams, thin props under the upper corners, white papered leaves folded open, board under the upper eaves, pale finial of several rings, long flight through two planted banks.',
    estimated: 'all heights, bay widths, doors at the ends, closed rear, height of the banks. Place and heading follow the mapped outline of 8.9 by 8.5 m, the lower eaves are drawn 9.1 m wide. The ground round the banks is levelled to the foot of the flight.',
    left: 'the inner plaque, the altar and the ceiling.',
  },
});
