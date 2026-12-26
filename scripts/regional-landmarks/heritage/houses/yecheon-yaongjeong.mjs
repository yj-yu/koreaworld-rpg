// Yaongjeong, Yecheon: pavilion of 1566 with a floored hall of three bays and a row of rooms across its right end, a T plan of 4 by 4 bays.
// Documented: hall on the left, heated room on the right with a raised floor in front and a second room behind it, half bays before and
// behind the hall, six posts under the front one, brackets with one step out on the posts and carved rests between them, double eaves,
// old eave end tiles, faint paint, windows of two leaves with a post between, a square garden wall with a four post gate at the front left.
// From photographs: grey brown timber, white plaster, lattice doors to the front, railing, props under the eaves, gables closed with boards.
// Mapped: an outline of 13.5 by 11.5 m, which fits bays of 2.6 by 2.2 m (57.2 square metres, the record gives 57.76).
import { wall as tiledWall } from '../../gangwon/wonju-hanok.mjs';
import { C, KHS, finish, start } from './parts-site.mjs';
import { hall, signboard } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { arm, loft, tongue } from '../halls-south/parts-brackets.mjs';
import { steps, stoneFace, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { gableTimbers, range } from './parts-range.mjs';
import { deck, hollow, railing, stilts } from './parts-floor.mjs';
import { postGate } from './parts-garden-wall.mjs';
import { bush, prop } from './parts-yard.mjs';

const at = { lat: 36.705347, lon: 128.438729, ry: 0.4435 };
const { k, ground } = start({ ...at, seed: 1917, wood: 'dark', tint: { timber: '#6b5644', timberDark: '#46382c', board: '#66523f', red: '#6b5341', green: '#5d5a45', soffit: '#c2b28f' } });
const WHITE = '#e8e4da', LEAF = '#6d5a48', FADED = '#7d6a52', BX = 2.6, BZ = 2.2, X = 2 * BX, Z = BZ, Y = 0.75, F = 1.4, r = 0.17, over = 2, rise = 2.75, lift = 0.5;

// ---- hall: columns, windows with a middle post, doors ---------------------------------------------------------------
const twin = { parts: [{ w: 0.5, t: 'wall', fill: WHITE, rails: [0.3, 0.8] }, { w: 0.62, t: 'plank', n: 1, sill: 0.62, top: 0.8, leaf: LEAF, fill: WHITE }, { w: 0.62, t: 'plank', n: 1, sill: 0.62, top: 0.8, leaf: LEAF, fill: WHITE }, { w: 0.5, t: 'wall', fill: WHITE, rails: [0.3, 0.8] }] };
const four = { t: 'door', n: 4, kind: 'grid', foot: 0.24, sill: 0.1, top: 0.86, side: 0.1, paper: '#9c9280', leaf: LEAF, fill: WHITE };
const ajar = { parts: [{ w: 1, ...four, n: 2, side: 0.02 }, { w: 0.55, t: 'dark' }, { w: 0.5, ...four, n: 1, side: 0.02 }] };
const h = hall(k, { bx: [BX, BX, BX, BX], bz: [BZ, BZ], y: F - 0.06, H: 2.5, B: 0.46, r, zone: WHITE, over, foot: 0.07, stone: null, roofing: null, fill: { s: [four, ajar, four, null], w: [twin, twin], n: [null, twin, twin, twin] } });
const main = range(k, { a: -X - 1.55, b: X + 0.75, ends: ['hip', 'gable'], Z, over, end: 1.55, plate: h.plate, eave: h.eave, rise, lift, split: 0.38, rows: 3, double: true, rafters: 0.62, gable: C.board });
eaveTiles(k, { EX: X + 0.9, EZ: main.EZ, eave: main.eave, lift: 0.2 }, { sides: 's', pitch: 0.42, r: 0.1, hex: '#9b9d99' });
eaveTiles(k.at(-0.4, 0), { EX: X + 1.15, EZ: main.EZ, eave: main.eave, lift, split: 0.38 }, { sides: 'w', pitch: 0.42, r: 0.1, hex: '#9b9d99' });
for (const [n, F1] of Object.entries(h.S)) F1.P.forEach((x, i) => {
  const { f, d } = F1, y = h.top;
  if (n !== 'e') { // one step out: arm on the wall line, arm under the outer purlin, short straight tongue
    f.box(x - 0.2, x + 0.2, y + 0.02, y + 0.16, d - 0.05, d + 0.2, C.timber, { skip: 'nt', low: 0.6 });
    arm(f, x, y + 0.16, d + 0.06, 0.42, FADED, C.timber, { blocks: 'front' }); arm(f, x, y + 0.27, d + 0.38, 0.4, FADED, C.timber, { blocks: 'front' });
    tongue(f, x, y + 0.2, d, 0.62, 0.05, { w: 0.13, h: 0.22, c: C.timber, n: 3 });
  }
  if (i && n !== 'e') loft(f, (x + F1.P[i - 1]) / 2, [[d - 0.02, y + 0.2, 0.55, 0.26], [d + 0.07, y + 0.22, 0.42, 0.2], [d + 0.11, y + 0.24, 0.16, 0.1]], FADED);
});
for (const s of [1, -1]) k.beam([-X - 0.5, h.plate + 0.1, s * (Z + 0.4)], [s > 0 ? BX : BX, h.plate + 0.1, s * (Z + 0.4)], 0.17, 0.2, C.timber, { ends: 'both' }); // outer purlin
signboard(k, -BX / 2, h.top - 0.18, Z + 0.5, { w: 1.5, h: 0.56, n: 3, tilt: 0.14, ground: '#2c2823' });

// ---- rooms across the right end: raised floor in front, heated room behind, each under its own gable ----------------
const wx = X - BX / 2, HW = 2.3, W = BX / 2;
const lattice = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.28, side: 0.42, top: 0.78, paper: '#a59a86', leaf: LEAF, fill: WHITE };
const small = { ...lattice, side: 0.68, sill: 0.34, top: 0.72, paper: '#ddd4bf', lit: true }, plain = { t: 'wall', fill: WHITE, rails: [0.34, 0.72], posts: 1 };
for (const s of [1, -1]) {
  const w = k.at(wx, s * (Z + BZ / 2), s * Math.PI / 2); // local x runs back to the hall, local z to the right of the site in front, to the left behind
  const right = s > 0 ? 's' : 'n', left = s > 0 ? 'n' : 's', front = s > 0 ? twin : plain;
  const g = hall(w, { bx: [BZ], bz: [BX], y: F - 0.06, H: HW, B: 0.2, r: 0.15, zone: WHITE, over: 1.15, foot: 0.07, stone: null, roofing: null, skipCol: i => i === 1, ext: 0.1, fill: { [right]: [s > 0 ? lattice : small], [left]: [s > 0 ? lattice : plain], w: [front] } });
  range(w, { a: -BZ / 2 - 0.95, b: BZ / 2 + 1.7, ends: ['gable', 'joint'], Z: W, over: 1.15, end: 0.95, plate: g.plate, rise: 1.55, lift: 0.25, rows: 3, rafters: 0.62, gable: C.board, clip: (x, y) => x < BZ / 2 - 0.9 || y > main.at(Z + BZ / 2 - x) - 0.06 });
  gableTimbers(w.at(-BZ / 2 - 0.66, 0, -Math.PI / 2), { Z: W, plate: g.plate + 0.08, ridge: g.plate + 0.26 + 1.55, out: 0.3, hex: C.timber, size: 0.17 });
}
// Boarded right end of the hall roof stands over the room in the middle.
panel(k.at(X, 0, Math.PI / 2), -Z + 0.15, Z - 0.15, F, h.top, { ...small, side: 1.35, lit: false });

// ---- half bays in front and behind, railing, posts, props -----------------------------------------------------------
const zf = Z + 1.15, xw = X + 0.62, low = (x, z) => ground(x, z);
deck(k, [-X, X], [-Z, 2 * Z], F, { hex: '#8d7862', edges: '' });
deck(k, [-X - 0.62, BX], [Z, zf], F, { hex: '#85705a' }); deck(k, [BX, xw], [2 * Z, 2 * Z + 0.62], F, { hex: '#85705a' });
deck(k, [-X - 0.62, -X], [-Z, Z], F, { along: 'x', hex: '#85705a', edges: 'w' }); deck(k, [-X, BX], [-zf, -Z], F, { hex: '#85705a' });
railing(k, [[-X - 0.56, -Z], [-X - 0.56, zf - 0.06], [BX - 0.12, zf - 0.06]], F, { h: 0.5, gap: 0.65, c: '#75614d', board: '#66533f' });
railing(k, [[BX, 2 * Z + 0.56], [xw - 0.06, 2 * Z + 0.56], [xw - 0.06, 2 * Z]], F, { h: 0.5, gap: 0.65, c: '#75614d', board: '#66533f' });
stilts(k, [-X, -BX, 0, BX].map(x => [x, zf - 0.14]).concat([[BX + 0.15, 2 * Z + 0.42], [X, 2 * Z + 0.42]]), F - 0.16, low, { r: 0.14 });
stilts(k, [-X, -BX, 0].map(x => [x, -zf + 0.14]), F - 0.16, () => Y, { r: 0.1 });
prop(k, [-X - 1, zf + 0.35], [-X - 1.05, h.eave + 0.1, zf + 0.6], low(-X - 1, zf + 0.35)); prop(k, [-X - 1, -Z - 1.3], [-X - 1.05, h.eave + 0.1, -Z - 1.45], Y);

// ---- fieldstone under the building, terrace behind, wall and gate ---------------------------------------------------
const rubble = { size: 0.64, row: 0.32, hex: '#a28d6a', joint: '#9a8058', amt: 0.24 }, gy = Math.min(low(-X, Z), low(X, 2 * Z)) - 0.1;
stoneFace(k.at(0, 0), -X, BX, gy, F - 0.17, Z - 0.02, rubble); stoneFace(k.at(wx, 0), -W, W, gy, F - 0.17, 2 * Z - 0.02, rubble);
stoneFace(k.at(X, 0, Math.PI / 2), -2 * Z, 2 * Z, gy, F - 0.08, -0.02, rubble); stoneFace(k.at(BX, 1.5 * Z, -Math.PI / 2), -Z / 2, Z / 2, gy, F - 0.17, -0.02, rubble);
stoneFace(k.at(-X, 0, -Math.PI / 2), -Z, Z, Y - 0.3, F - 0.17, -0.02, rubble); hollow(k.at(0, -Z, Math.PI), -BX, X, Y, F, -0.02); hollow(k.at(wx, -2 * Z, Math.PI), -W, W, Y - 0.6, F, -0.02);
terrace(k, -X - 1.5, X + 1.3, -2 * Z - 0.9, Z - 0.3, Y, { bottom: 0.1, faces: 'we', ...rubble, top: '#ab9a78' });
steps(k.at(-X - 0.95, -0.9, -Math.PI / 2), 1, F, Y, { cheek: '', tread: 0.28, rise: 0.22 });
const p = (x, z) => [x, z, low(x, z)], gx = -5.4, zs = 8.6, body = '#a89066', o = { h: 1.7, seg: 3.1, body };
for (const line of [[p(gx - 1.05, zs), p(-9.2, zs), p(-9.2, 4), p(-9.2, -1), p(-9.2, -7.4), p(0, -7.4), p(8.6, -7.4)], [p(8.6, -7.4), p(8.6, -1), p(8.6, 4), p(8.6, zs), p(4.4, zs), p(0, zs), p(gx + 1.05, zs)]]) tiledWall(k, line, o);
postGate(k.at(gx, zs, 0, low(gx, zs) + 0.12), { w: 1.6, open: 1.25 });
for (const [x, z, s] of [[5.6, 6.9, 0.5], [7.3, 5.6, 0.62], [-7.6, 6.6, 0.55]]) bush(k, x, z, low(x, z), s, { seed: 5 + s * 10, sub: 1 });

await finish(k, {
  id: 'yecheon-yaongjeong', name: '예천 야옹정', en: 'Yaongjeong Pavilion, Yecheon', gu: '예천', enGu: 'Yecheon', ...at,
  footprint: [[-9.7, -7.6], [9.1, -7.6], [9.1, 9.8], [-9.7, 9.8]],
  coll: [[-X - 0.6, BX, -Z - 1.1, zf, F + 2.5], [BX, X + 0.3, -2 * Z, 2 * Z + 0.6, F + 2.5], [-9.5, -8.9, -7.4, zs, 2], [8.3, 8.9, -7.4, zs, 2], [-9.2, 8.6, -7.7, -7.1, 2], [-9.2, gx - 1, zs - 0.3, zs + 0.3, 2], [gx + 1, 8.6, zs - 0.3, zs + 0.3, 2]],
  notes: `Pavilion modelled from the ${KHS('Treasure 1917, 12-0019170000000-37')}: 1566, T plan of 4 by 4 bays, 57.76 square metres, hall of three bays, heated room with a raised floor in front and another room behind, half bays before and behind the hall with six posts under the front, brackets with one step out, carved rests between the posts, double eaves, old eave end tiles (plain discs here), paired windows with a middle post, garden wall with a four post gate at the left of the front. Timber colours, lattice doors, railing, props, board gables and the stone below the floor are read from the official photographs. Position, heading and size follow the mapped outline of 13.5 by 11.5 m. Estimated: heights, how the three roofs meet, side and rear windows of the rooms, size of the walled yard and the strokes on the signboard.`,
});
