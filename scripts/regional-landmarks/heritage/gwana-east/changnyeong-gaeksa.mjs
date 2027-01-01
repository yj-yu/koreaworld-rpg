// Guesthouse of Changnyeong in the Manokjeong park: one hall of 3 by 3 bays under a gable roof, without walls or floor, moved twice (1924 as
// a market hall, 1988 to the park). Mapped: 13.5 by 11.5 m, taken as the eaves; the front looks down the slope to the west.
import { roof } from '../../gangwon/wonju-hanok.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { column, ridgeBed, sides } from '../halls-south/parts-hall.mjs';
import { terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { purlins, rafterCeiling, truss, underside } from '../halls2-south/parts-truss.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { fence } from './parts-fence.mjs';
import { lines, posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 35.541068, lon: 128.501649, ry: -1.7794 };
const RED = '#8d3a2c', GREEN = '#2f7a5c', LEAF = '#4f9c79', WHITE = '#e9e6dd';
const { k } = start({ ...at, seed: 231, wood: 'painted', tint: { timber: RED, red: '#3b7d62', redDark: '#6f2c22', green: GREEN, greenHi: '#c9793f', soffit: '#c9c3a8', stoneHi: '#c4bfb3' } });
const Y = 0.22, B = 3.6, D = 2.7, X = 1.5 * B, Z = 1.5 * D, H = 2.85, zone = 0.5, over = 1.7, end = 1.35;
const S = sides(k, [B, B, B], [D, D, D]), xs = lines([B, B, B]), zs = lines([D, D, D]), top = Y + H, plate = top + zone, eave = plate + 0.2;
const cap = { EX: X + end, EZ: Z + over, eave, rise: 3.05, lift: 0.36, GX: X + end };
const pal = { seat: '#7d3427', wing: LEAF, wing2: '#b5603a', arm: GREEN, block: '#c08a45', beam: '#3a8265' };

// ---- roof with bare gables ----------------------------------------------------------------------------------------------------------
roof(k, { ...cap, kind: 'matbae', pitch: cap.EX / 17, rows: 3, rafters: 0.44, plate: plate - 0.1, wallX: X, wallZ: Z, rafterCol: '#3b7d62', tip: '#d8a05a', double: 'all', buried: true });
ridgeBed(k, cap.EX, eave + cap.rise, cap.lift); eaveTiles(k, cap, { sides: 'sn', hex: '#a2a5a4' }); ridgeEnds(k, cap, { size: 0.5 });
const under = underside(cap, 0.32);
rafterCeiling(k, { x0: -cap.EX + 0.15, x1: cap.EX - 0.15, Z, top: under, plaster: '#d9d5c4', wood: '#3f8266', pitch: 0.45 });
purlins(k, { x0: -cap.EX + 0.3, x1: cap.EX - 0.3, Z: Z - 0.05, top: under, wood: '#357558', size: 0.25 });

// ---- fourteen stout posts: twelve round the edge, two inside; beams, heads on the long sides ---------------------------------------------
const inner = [[xs[1], zs[1]], [xs[2], zs[1]]], ring = xs.flatMap((x, i) => zs.filter((_, j) => i % 3 === 0 || j % 3 === 0).map(z => [x, z]));
for (const [x, z] of [...ring, ...inner]) column(k, x, z, Y, H + (Math.abs(z) < Z - 0.1 ? 0.9 : 0), { r: 0.24, c: RED, n: 10, stone: '#b9b3a6', foot: 0.1 });
for (const s of 'sn') {
  const f = S[s].f; f.beam([-X - 0.45, top - 0.16, Z], [X + 0.45, top - 0.16, Z], 0.22, 0.32, GREEN, { ends: 'both', endCol: '#c9793f' });
  for (const x of S[s].P.slice(1)) for (const [u, c] of [[0.3, '#b5503a'], [0.42, '#e0d9bf'], [0.5, '#2c5f8a']]) for (const m of [x - B + u, x - u - 0.1]) quad(f, m, m + 0.09, top - 0.3, top - 0.02, Z + 0.116, c); // painted bands at the ends of the lintel
  f.beam([-X - 0.6, plate + 0.08, Z], [X + 0.6, plate + 0.08, Z], 0.24, 0.26, '#357558', { ends: 'both', endCol: '#c9793f' });
}
headRow(k, { S, X, Z, top, plate }, { pal, sides: 'sn', between: 2, board: { hex: LEAF, heart: '#c9793f', w: 0.3 }, corners: [], reach: 0.55 });
for (const x of xs) truss(k, x, { Z: Z - 0.05, H: top - 0.35, top: under, wood: '#357558', carved: '#5a9a78', beam: [0.3, 0.38] });

// ---- gables: white plaster beside the middle bay, which stays open up to the ridge ---------------------------------------------------------
for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const face of [-1, 1]) {
  const x = sx * X + face * 0.05, a = D / 2 + 0.2, m = (a + Z) / 2, P = [[x, top, sz * a], [x, top, sz * Z], [x, under(Z), sz * Z], [x, under(m), sz * m], [x, under(a), sz * a]];
  k.poly(sz * face > 0 ? P.reverse() : P, face * sx > 0 ? WHITE : k.v(WHITE).map(v => v * 0.8));
}
for (const s of [-1, 1]) for (const z of [-1, 1]) k.beam([s * X, top + 0.02, z * D / 2], [s * X, top + 0.02, z * Z], 0.24, 0.26, GREEN, { ends: '' });

// ---- two rails between the posts on three sides ------------------------------------------------------------------------------------------------
for (const s of 'enw') S[s].P.slice(1).forEach((x, i) => { for (const y of [Y + 0.32, Y + 1.42]) S[s].f.beam([S[s].P[i] + 0.2, y, S[s].d], [x - 0.2, y, S[s].d], 0.12, 0.18, RED, { ends: '' }); });

// ---- paved floor, iron lattice round it, clipped shrubs, low brick walls with pale caps, cherry trees ----------------------------------------------------
const EX = X + 1, EZ = Z + 1.05, FX = EX + 0.75, FZ = EZ + 0.8;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sewn', size: 1.7, row: 0.3, dressed: true, hex: '#bcb6a8', top: '#d3cbb9', amt: 0.08 });
fence(k, [[-FX, FZ], [FX, FZ], [FX, -FZ], [-FX, -FZ], [-FX, FZ]], 0, { h: 0.42, foot: 0.07, hex: '#2d2b2a', field: 0.92, bar: 0.032 });
for (const [x, r, s] of [[-5.6, 0.62, 3], [-4.1, 0.85, 4], [1.9, 0.6, 5], [3.4, 0.7, 6], [6.6, 0.75, 7]]) bush(k, x, FZ + 1.5 + (s % 2) * 0.5, 0, r, { h: r * 0.62, seed: s });
for (const s of [-1, 1]) {
  const f = k.at(s * 6.6, FZ + 3.6, -s * 0.16);
  f.box(-2.3, 2.3, -0.8, 0.5, -0.2, 0.2, '#9a7460', { low: 0.8 }); for (const y of [0.1, 0.2, 0.3, 0.4]) quad(f, -2.3, 2.3, y - 0.006, y + 0.006, 0.204, '#c9b8a6'); f.box(-2.4, 2.4, 0.5, 0.6, -0.28, 0.28, '#d2cdc1', { skip: '' });
}
oldTree(k, FX + 1.6, FZ - 2.2, 0, { h: 7.6, r: 2.5, girth: 0.32, seed: 4 }); oldTree(k, -FX - 1.9, -FZ + 1, 0, { h: 7, r: 2.4, girth: 0.3, seed: 9 });

await publish(k, {
  id: 'changnyeong-gaeksa', name: '창녕 객사', en: 'Changnyeong Guesthouse', gu: '창녕', enGu: 'Changnyeong', ...at, code: '21-0002310000000-38', level: 97.6,
  footprint: [[-FX - 0.2, -FZ - 0.2], [FX + 0.2, -FZ - 0.2], [FX + 0.2, FZ + 0.2], [-FX - 0.2, FZ + 0.2]],
  coll: [[-EX, EX, -EZ, EZ, Y], ...posts([...ring, ...inner], top, 0.26), ...['e', 'w'].map(s => (s === 'e' ? [X - 0.08, X + 0.08, -Z, Z, Y + 1.5] : [-X - 0.08, -X + 0.08, -Z, Z, Y + 1.5])), [-X, X, -Z - 0.08, -Z + 0.08, Y + 1.5],
    [-FX, FX, FZ - 0.04, FZ + 0.04, 0.42], [-FX, FX, -FZ - 0.04, -FZ + 0.04, 0.42], ...[-1, 1].map(s => [s * FX - 0.04, s * FX + 0.04, -FZ, FZ, 0.42]), ...[-1, 1].map(s => [s * 6.6 - 2.3, s * 6.6 + 2.3, FZ + 3.2, FZ + 4, 0.6])],
  notes: {
    documented: 'one storey of 3 by 3 bays under a gable roof, no floor and no walls, two rails between the posts on all sides but the front, moved in 1924 for a market and in 1988 to this park. Posts 2.85 m high and 1.5 m round, fourteen of them: Encyclopedia of Korean Culture, https://encykorea.aks.ac.kr/Article/E0055345 .',
    seen: 'white plaster in the gables beside an open middle bay, red posts and green painted beams (one of the photographs shows the same hall unpainted), a flat paved base, a low iron lattice round it, shrubs, low brick walls and trees.',
    estimated: 'the front side (downhill), bay widths from the mapped outline read as the eaves, the place of the two inner posts, the painted pattern (only bands and plain colours here), the garden.',
    left: 'the other monuments of the park.',
  },
});
