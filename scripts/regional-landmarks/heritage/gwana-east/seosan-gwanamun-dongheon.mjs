// Gate and outer hall of the county office of Seosan (1867 by the text, 1871 by the date of the record). The gate Seoryeonggunmun is a hall on stilts of 3 by 2
// bays over three double doors; the hall Seoryeonggwan has 5 by 2 bays with narrow aisles round it. The hall is mapped (16 by 8.5 m, read as the eaves), the gate
// is not: it stands at the official point before the right end of the hall, as the photographs show it.
import { headRow } from '../gwana-west/parts-heads.mjs';
import { openRoof, rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { boulder } from '../halls-south/parts-rock.mjs';
import { ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { deck } from '../houses/parts-floor.mjs';
import { bush } from '../houses/parts-yard.mjs';
import { gyeja } from '../pavilions/parts-railing.mjs';
import { slab } from '../pavilions/parts-site.mjs';
import { stoneBeast } from './parts-beasts.mjs';
import { fence, pier } from './parts-fence.mjs';
import { gateLeaves, tallBase } from './parts-gate.mjs';
import { nameBoard } from './parts-names.mjs';
import { posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 36.784391, lon: 126.450348, ry: 0.3804 };
const RED = '#7c2f27', GREEN = '#2f6f63', TEAL = '#3f8478';
const { k } = start({ ...at, seed: 41, wood: 'painted', tint: { timber: RED, red: '#3a6f62', redDark: '#4b231d', green: GREEN, greenHi: '#c98a4c', soffit: '#7d9a86', stoneHi: '#c6bfae', board: '#6d3028' } });
const pal = { seat: '#7a3a2f', wing: '#3f8a74', wing2: '#b5663c', arm: GREEN, block: '#c9954c', beam: '#35786a' };
const bands = (f, P, y, d, H = 0.26) => P.slice(1).forEach((b, i) => { for (const [u, c] of [[0.24, '#c9693f'], [0.35, '#e3d9b8'], [0.45, '#34567f']]) for (const x of [P[i] + u, b - u - 0.08]) quad(f, x, x + 0.08, y, y + H, d, c); });

// ==== gate: posts on tapered stones, the upper floor open on all sides ==========================================================================
const g = k.at(3.6, 2), GX = 4.1, GZ = 2.15, YS = 1.75, F = 3.62, over = 1.75, bx = [2.5, 3.2, 2.5];
const G = rangeHall(g, { bx, bz: [GZ, GZ], y: YS, H: 3.95, B: 0.6, r: 0.2, col: RED, beam: GREEN, plateCol: '#2d665b', zone: '#7fa08c', foot: 0, stone: null, colN: 7, inner: [[1, 1], [2, 1]] },
  { over, rise: 2.35, lift: 0.62, split: 0.46, gable: '#6d3028', tiles: 'sew', tileHex: '#9ea39f', course: 0.5, rearCourse: 0.9, rafters: 0.6, rows: 2 });
headRow(g, G, { pal, sides: 's', reach: 0.55, fine: false }); headRow(g, G, { pal, sides: 'enw', wings: 1, reach: 0.5, fine: false, corners: [] }); ridgeEnds(g, { EX: G.L, GX: G.L - 0.46 * G.EZ, eave: G.eave, rise: G.rise, lift: 0.62 }, { size: 0.66 });
for (const [s, S] of Object.entries(G.S)) { if (s === 's') bands(S.f, S.P, G.top - 0.3, S.d + 0.106); S.P.slice(1).forEach((b, i) => { S.f.beam([S.P[i] + 0.2, G.top - 0.56, S.d], [b - 0.2, G.top - 0.56, S.d], 0.1, 0.14, TEAL, { ends: '' }); }); }
const gx = G.S.s.P, stones = gx.flatMap(x => [-GZ, 0, GZ].map(z => [x, z]));
for (const [x, z] of stones) tallBase(g, x, z, 0, YS + 0.02, { w0: z === GZ ? 0.82 : 0.7, w1: 0.5, hex: z === GZ ? '#cdbf9f' : '#b9ae98' });
openRoof(g, G, { x0: G.inner[0], x1: G.inner[1], frames: [0], wood: '#3a7466', carved: '#4f9a83', plaster: '#c9cdb6', pitch: 0.85 });

// upper floor on beams, railing with curved posts that stands outside the columns
const RX = GX + 0.42, RZ = GZ + 0.42;
deck(g, [-RX, RX], [-RZ, RZ], F, { t: 0.14, hex: '#6d3b2e', along: 'x', gap: 0.7, edges: 'sewn' });
for (const z of [-GZ, 0, GZ]) g.beam([-RX, F - 0.3, z], [RX, F - 0.3, z], 0.22, 0.32, '#6d2a23', { ends: 'both' }); for (const x of gx) g.beam([x, F - 0.28, -RZ], [x, F - 0.28, RZ], 0.2, 0.28, '#6d2a23', { ends: 'both' });
gyeja(g, [[-RX, RZ], [RX, RZ], [RX, -RZ], [-RX, -RZ], [-RX, RZ]], F, { gap: 1.15, c: '#8a372c', board: '#7a3027', h: 0.6, apron: 0.2 });

// three double doors on the middle line, painted discs towards the street, boards above and beside them
for (const turn of [0, Math.PI]) {
  const f = g.at(0, 0, turn), P = turn ? gx.map(x => -x).reverse() : gx;
  P.slice(1).forEach((b, i) => { const a = P[i] + 0.24, e = b - 0.24; gateLeaves(f, a, e, 0.18, 2.95, { hex: '#87332a', disc: turn ? 0 : i === 1 ? 0.82 : 0.6, boards: i === 1 ? 3 : 2, z: 0.05 }); quad(f, a - 0.1, e + 0.1, 2.95, F - 0.4, 0.04, '#6d2a23'); });
}
g.box(-GX, GX, -0.6, 0.18, -0.16, 0.16, '#a49a86', { low: 0.7 });
nameBoard(g, '瑞寧郡門', { y: G.top - 0.42, z: GZ + 0.62, size: 0.6, lean: 0.24, ground: '#ece8dc', ink: '#26221f', rim: '#3d6b60' });

// thin props under the four corners of the eaves
const props = [-1, 1].flatMap(x => [-1, 1].map(z => [x * (GX + 1.28), z * (GZ + 1.28)]));
for (const [x, z] of props) { g.cyl(x, z, -0.6, 0.75, 0.21, 0.16, 8, '#dcd8cc', { cap: true, low: 0.8 }); g.cyl(x, z, 0.74, G.eave + 0.12, 0.085, 0.075, 7, RED); }
terrace(g, -GX - 0.75, GX + 0.75, -GZ - 0.75, GZ + 0.75, 0.12, { faces: 'sewn', size: 2, row: 0.2, dressed: true, hex: '#b0a896', top: '#b9b09c' });
stoneBeast(g, -GX - 2.3, GZ + 1.9, -0.5, 0, { s: 0.95, seed: 3 }); stoneBeast(g, GX + 0.5, GZ + 3, -2.7, 0, { s: 0.95, seed: 8 });

// ==== hall: teal lattice doors between red posts on every side =======================================================================================
const hx = -5.9, hz = -13, m = k.at(hx, hz), Y = 0.42, HX = 6.65, HZ = 2.85, A = 0.75, B = (2 * HX - 2 * A) / 5, mx = [A, B, B, B, B, B, A];
const h = rangeHall(m, { bx: mx, bz: [A, HZ - A, HZ - A, A], y: Y, H: 2.75, B: 0.36, r: 0.17, col: RED, beam: GREEN, plateCol: '#2d665b', zone: '#86a08a', foot: 0, stone: null, colN: 6, skipCol: (i, j) => i === 7 || (j === 4 && i === 1) || (i === 0 && j % 2 === 1) },
  { over: 1.4, rise: 2.55, lift: 0.5, split: 0.42, gable: '#6d3028', tiles: 's', tileHex: '#9ea39f', course: 0.56, rearCourse: 1.2, rafters: 1.2, rows: 2 });
headRow(m, { ...h, S: { s: { ...h.S.s, P: h.S.s.P.slice(1, 7) } } }, { pal, sides: 's', corners: [], wings: 1, fine: false, reach: 0.38 }); ridgeEnds(m, { EX: h.L, GX: h.L - 0.42 * h.EZ, eave: h.eave, rise: h.rise, lift: 0.5 }, { size: 0.55 });
for (const z of [HZ, HZ - A, 0, -HZ + A, -HZ]) { tallBase(m, HX, z, Y, Y + 1.05, { w0: 0.5, w1: 0.38, hex: '#c4b99f', deep: 0.4 }); m.cyl(HX, z, Y + 1.04, h.top, 0.16, 0.15, 6, RED); } // tall stones at the east end
const lattice = (n, o) => ({ t: 'door', n, kind: 'grid', foot: 0.24, sill: 0.16, side: 0.06, top: 0.86, leaf: '#4d7f74', wood: RED, paper: '#9fb0a6', fill: '#d9d2bd', over: '#5b8577', ...o }), strip = { t: 'wall', fill: '#e2ddcf', wood: RED, rails: [0.3, 0.7], posts: 0 };
for (const [s, S] of Object.entries(h.S)) S.P.slice(1).forEach((b, i) => {
  const w = b - S.P[i], y0 = s === 'e' ? Y + 1.1 : Y + 0.05, f = S.f.at(0, S.d - 0.03);
  if (s === 'e') quad(f, S.P[i] + 0.2, b - 0.2, Y, y0, -0.12, '#3b3029');
  panel(f, S.P[i] + 0.14, b - 0.14, y0, h.top - 0.34, w < 1 ? strip : s === 's' ? lattice(3, { lit: i === 4, paper: i === 4 ? '#d8cda6' : '#9fb0a6' }) : s === 'e' ? { ...lattice(2), foot: 0.1 } : s === 'n' && i % 2 ? lattice(2, { side: 0.55, kind: 'none' }) : strip);
});
nameBoard(m, '瑞寧館', { y: h.top - 0.36, z: HZ + 0.4, size: 0.42, lean: 0.22, ground: '#262220', ink: '#e6dfc9', rim: '#3d6b60' });
const EX = HX + 1, EZ = HZ + 1.05;
terrace(m, -EX, EX, -EZ, EZ, Y, { faces: 'se', size: 1.7, row: 0.42, dressed: true, hex: '#b3ab9a', top: '#bdb4a0' }); steps(m.at(0, EZ), 2.4, Y, 0, { cheek: '', rise: 0.21, hex: '#bdb5a5' });

// ---- garden before the hall: brick piers with white iron bars, rocks and clipped shrubs --------------------------------------------------------------------
const zf = EZ + 2.6, xs = [-9.2, -6.2, -3.2, -0.2, 2.8].map(x => x + 1.2);
xs.forEach((x, i) => { pier(m, x, zf, 0, { w: 0.44, h: 1.05, hex: '#9a5a48', courses: 5 }); if (i) fence(m, [[xs[i - 1] + 0.22, zf], [x - 0.22, zf]], 0, { h: 0.88, kind: 'bars', hex: '#dedfd8', foot: 0.12, field: 1.3, gap: 0.28 }); });
for (let i = 0; i < 4; i++) boulder(m, -7.4 + i * 2.8, 0.12, zf + 1.1 + 0.35 * Math.sin(i * 2.3), 0.68 + 0.16 * (i % 3), 0.32 + 0.07 * (i % 2), 0.42, '#9b968b', 20 + i, { nu: 5, nv: 3 });
for (const [x, r, s] of [[-6.6, 0.75, 2], [-4.2, 0.8, 3], [-2.2, 0.7, 4], [2.4, 0.8, 5]]) bush(m, x, zf - 1.1, 0, r, { h: r * 0.8, seed: s });

const P = (o, a, b, c, d, ...y) => [o[0] + a, o[0] + b, o[1] + c, o[1] + d, ...y], gate = [3.6, 2], hall = [hx, hz];
await publish(k, {
  id: 'seosan-gwanamun-dongheon', name: '서산관아문및외동헌', en: 'County Office Gate and Outer Hall, Seosan', gu: '서산', enGu: 'Seosan', ...at, code: '21-0000410000000-34', level: 42,
  footprint: [[hx - EX - 0.6, hz - EZ - 0.6], [hx + EX + 0.6, hz - EZ - 0.6], [hx + EX + 0.6, 2 - GZ - 2], [3.6 + GX + 2, 2 - GZ - 2], [3.6 + GX + 2, 2 + GZ + 2], [3.6 - GX - 2, 2 + GZ + 2], [3.6 - GX - 2, hz + zf + 1.9], [hx - EX - 0.6, hz + zf + 1.9]],
  coll: [P(hall, -EX, EX, -EZ, EZ, Y), P(hall, -HX - 0.15, HX + 0.15, -HZ - 0.15, HZ + 0.12, h.top), P(hall, -1.2, 1.2, EZ, EZ + 0.32, Y / 2), P(hall, xs[0], xs.at(-1), zf - 0.15, zf + 0.15, 1), P(gate, -GX - 0.75, GX + 0.75, -GZ - 0.75, GZ + 0.75, 0.12),
    P(gate, -GX, GX, -0.16, 0.2, F - 0.4), slab([3.6 - RX, 3.6 + RX], [2 - RZ, 2 + RZ], F, 0.5), ...posts(stones.map(([x, z]) => [3.6 + x, 2 + z]), YS, 0.36), ...posts(props.map(([x, z]) => [3.6 + x, 2 + z]), 3, 0.16)],
  notes: {
    documented: 'two buildings. The gate: a two storey hall of 3 by 2 bays under a hip and gable roof, posts on tall stones, a double door in every bay below, a boarded floor with a railing above, the board Seoryeonggunmun. The hall: 5 by 2 bays with half bays on all four sides, a hip and gable roof, tall stones at the east end, the board Seoryeonggwan in the middle of the front; it was moved in 1978 and 1979.',
    seen: 'red and blue discs on the doors, tapered pale stones, thin props under the corners of the gate roof, a white board with dark characters, two stone animals, green painted beams, lattice doors between the red posts of the hall, brick piers with white bars, rocks and shrubs before it.',
    estimated: 'the place of the gate (at the official point, not mapped) and its distance from the hall, all heights and bay widths, the rear of the gate, the sides and the rear of the hall, the painted patterns (bands only), the shape of the animals.',
    left: 'the stairs to the upper floor of the gate, which no photograph shows, the sign of the city hall and the lamps.',
  },
});
