// Yeongdae and Samcheongjeon of the Jeungsanbeopjonggyo headquarters, Gimje, 1949: two small painted halls in two tiers that face each
// other across a slope. The upper storey of the Yeongdae stands over the two middle bays of four, over the founder's grave.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { finish, turnedBlock } from '../industry/parts-site.mjs';
import { DANCHEONG } from '../halls-chungcheong/parts-hall.mjs';
import { signboard, strokes } from '../halls-chungcheong/parts-doors.mjs';
import { block, flight, shrub, stoneFace } from '../halls-chungcheong/parts-yard.mjs';
import { flowerBoard } from '../halls-yeongnam/parts-brackets.mjs';
import { notice } from '../industry/parts-fence.mjs';
import { cloudPine, paving } from '../modern-east/parts-yard.mjs';
import { groundGrid, range, shifted } from '../works/parts-site.mjs';
import { barred, blinds, twoTier } from './parts-tiers.mjs';

// Origin half way between the official point and the mapped hall to the north, x east, z south.
const { PI, max, min } = Math, ry = -.0982, { lat, lon } = shifted(35.718013, 127.020188, 9.2, -22), G = groundGrid(lat, lon, ry, [-18, 18, -32, 32], 4);
const k = new Kit({ seed: 185, rough: .86 });
const p = { ...DANCHEONG, column: '#93332a', beam: '#8b2f27', lintel: '#2d6e58', infill: '#24584a', plaster: '#d9d5c8', panel: '#3c7f66', door: '#93332a', rafter: '#2f6b57', tip: '#d8d3c4', soffit: '#4b6a58', gable: '#7d2f28', tongue: ['#2d6e58', '#3f8a6f', '#2c5f74'], arms: ['#47907a', '#93332a', '#37705f'] };
const SET = { steps: 1, out: .32, h: .3, tongues: ['up', 'blunt'], half: .36 }, PITCH = .95, STONE = '#bcb7ab', WALL = { t: 'wall', rails: [.36, .7], posts: [0] };

/** Level terrace x half wide from the rear zb to the front zf of a hall's own frame f, its rear left plain. */
function podium(f, x, zf, zb, ground, hex, stone) {
  const P = block(x, zf, zb); f.poly(P.map(([a, c]) => [a, -.012, c]), hex); f.box(-x, x, -4, -.02, zb, zb + .3, '#8f897c', { skip: 'sbt' });
  for (const i of [0, 1, 3]) stoneFace(f, P[i], P[(i + 1) % 4], 0, ground, stone);
}
/** Cloud boards between the columns under the front eave. */
const boards = (f, h, bx, z, y) => { let x = -h; for (const w of bx) { flowerBoard(f, x + w / 2, z + .02, y, .5, { hex: '#3f8a6f', core: '#c98a5a', w: .95 }); x += w; } };

// ---- Samcheongjeon on the mapped outline, front to the south: three wide bays with blinds, terrace of smooth granite, paved court -------------------
const S = { x: 6.9, z: -22.9, bx: [3.1, 3.3, 3.1], bz: [2.95, 2.95] }, sx = S.bx.reduce((a, b) => a + b) / 2, sy = max(G(S.x - 6, S.z + 5), G(S.x, S.z + 5)) + .75, s = k.at(S.x, S.z, 0, sy);
{
  const gy = (x, z) => G(S.x + x, S.z + z) - sy; podium(s, 6.1, 4.5, -4.2, gy, '#b5b0a4', { kind: 'ashlar', w: 2.4, h: .5 });
  const t = twoTier(s, { p, low: { bx: S.bx, bz: S.bz, colH: 2.95, over: [1.75, 1.75], rise: 2.75, set: SET, lod: 0, rows: 1, pitch: PITCH, rafters: 1.5, sides: 6, between: { s: [0, 0, 0], e: [0, 0], w: [0, 0], n: [0, 0, 0] },
    faces: { s: range(3, i => ({ draw: blinds({ glow: i === 1 }) })), e: [WALL, { draw: blinds() }], w: [{ draw: blinds() }, WALL], n: { ...WALL, posts: [], rails: [.5] } } },
  up: { bx: [2, 2, 2], bz: [3.2], colH: 1.45, over: [1.45, 1.45], rise: 1.75, set: SET, lod: 2, rows: 1, pitch: PITCH, rafters: 1, sides: 5, double: false, bracketSides: 'sew', split: .42, lift: .5, r: .16, between: { s: [0, 0, 0], e: [1], w: [1], n: [0, 0, 0] },
    faces: { s: range(3, i => ({ draw: barred({ lit: i === 1, foot: .4, bars: 2 }) })), n: { draw: barred({ bars: 2 }) }, e: { draw: barred({ bars: 2 }) }, w: { draw: barred({ bars: 2 }) } } } });
  boards(s, sx, S.bx, 2.95, 3.08); signboard(s.at(0, 1.6 + .62, 0, t.U.y), .98, 0, 1.7, .62, { n: 3, bg: '#211e1c', ink: '#d8cfae', rim: '#93332a' });
  const court = min(gy(0, 6), -.3) + .1, d = flight(s, 0, 4.5, 6.2, 0, court, { hex: STONE, tread: .36 }); paving(s, -4.6, 4.6, 4.5 + d, 11.2, court, { step: 3.2, hex: '#a9a49a' });
  S.coll = [turnedBlock(s, -6.1, 6.1, -4.2, 4.5, 0), turnedBlock(s, -sx, sx, -2.95, 2.95, 3), turnedBlock(s, -4.6, 4.6, 4.5 + d, 11.2, court), ...range(Math.round(d / .36), i => turnedBlock(s, -3.1, 3.1, 4.5 + i * .36, 4.86 + i * .36, court * i / Math.round(d / .36)))];
}

// ---- Yeongdae at the official point, front to the north where the ground falls: steps between inscribed posts, iron gate, planted bank --------------
const Y = { x: -7, z: 22.8, bx: [2.15, 2.35, 2.35, 2.15], bz: [2.75, 2.75] }, yx = 4.5, yy = max(G(Y.x - 5, Y.z), G(Y.x + 5, Y.z), G(Y.x, Y.z - 4)) + .55, y = k.at(Y.x, Y.z, PI, yy);
{
  const gy = (x, z) => G(Y.x - x, Y.z - z) - yy; podium(y, 5.7, 6.4, -4, gy, '#b3ada0', { w: 1.6, h: .62 });
  const door = { t: 'door', leaves: 4, lattice: 'grid', step: .24, lit: [1, 2] }, t = twoTier(y, { p, low: { bx: Y.bx, bz: Y.bz, colH: 2.7, over: [1.7, 1.7], rise: 2.6, set: SET, lod: 0, rows: 1, pitch: PITCH, rafters: 1.5, sides: 6, between: { s: [0, 0, 0, 0], e: [0, 0], w: [0, 0], n: [0, 0, 0, 0] },
    faces: { s: [{ ...WALL, posts: [] }, door, door, { ...WALL, posts: [] }], e: WALL, w: WALL, n: { ...WALL, posts: [], rails: [.5] } } },
  up: { bx: [2.35, 2.35], bz: [3], colH: 1.35, over: [1.4, 1.4], rise: 1.65, set: SET, lod: 2, rows: 1, pitch: PITCH, rafters: 1, sides: 5, double: false, bracketSides: 'sew', split: .42, lift: .5, r: .16, between: { s: [1, 1], e: [1], w: [1], n: [0, 0] },
    faces: { s: { draw: barred({ foot: .62, bars: 6, board: '#2d7a5d' }) }, n: { draw: barred({ bars: 2 }) }, e: { draw: barred({ bars: 2 }) }, w: { draw: barred({ bars: 2 }) } } } });
  boards(y, yx, Y.bx, 2.75, 2.83); signboard(y.at(0, 1.5 + .62, 0, t.U.y), .88, 0, 1.25, .6, { n: 2, bg: '#1f1c1a', ink: '#e3ddce', rim: '#2d6e58' });
  const foot = gy(0, 9) + .05, d = flight(y, 0, 6.4, 3, 0, foot, { hex: STONE, tread: .36, rise: .17 });
  for (const e of [-1, 1]) { // white stone posts with a column of characters, low iron gate leaves, clipped bushes on the bank
    y.box(e * 1.78 - .2, e * 1.78 + .2, -1.5, 1.6, 6.05, 6.45, '#dcd9d1', { skip: 'b' }); y.box(e * 1.78 - .15, e * 1.78 + .15, 1.6, 1.68, 6.1, 6.4, '#cfccc3'); if (e > 0) strokes(y, 6, 1.78, 1.36, 6.465, .19, '#2b2a28', { down: true, weight: .16 });
    for (const v of [.15, .55, .95]) y.box(e > 0 ? .04 : -1.56, e > 0 ? 1.56 : -.04, v, v + .04, 6.22, 6.26, '#b9b4a6'); range(5, i => y.box(e * (.1 + i * .33) - .013, e * (.1 + i * .33) + .013, .06, 1.05 + (i % 2) * .08, 6.225, 6.255, '#b9b4a6', { skip: 'b' }));
    for (const [x, z, r] of [[2.7, 7.3, .75], [4, 7.7, .95], [5.1, 7, .8]]) shrub(y, e * x, z, gy(e * x, z) - .05, r * 1.05, e > 0 ? '#54713a' : '#4b6b38');
  }
  cloudPine(k, Y.x - 6.9, Y.z - 7.2, 4.6, { seed: 3, y: G(Y.x - 6.9, Y.z - 7.2) }); notice(y, -6.4, 8.6, gy(-6.4, 8.6), { w: 1.3, h: .8, foot: .7, hex: '#b59a45', face: '#d8c98a', lines: 5 });
  const n = Math.round(d / .36); Y.coll = [turnedBlock(y, -5.7, 5.7, -4, 6.4, 0), turnedBlock(y, -yx, yx, -2.75, 2.75, 3), ...range(n, i => turnedBlock(y, -1.5, 1.5, 6.4 + i * .36, 6.76 + i * .36, foot * i / n))];
}

await finish(k, { id: 'gimje-jeungsan-headquarters', name: '김제 증산법종교 본부영대와 삼청전', en: 'Yeongdae and Samcheongjeon Halls of the Jeungsanbeopjonggyo Headquarters, Gimje', gu: '김제', enGu: 'Gimje', lat, lon, ry, town: false, code: '79-185, Gimje', near: 1500,
  footprint: [[S.x - 7.2, S.z - 5.6], [S.x + 7.2, S.z - 5.6], [S.x + 7.2, S.z + 11.4], [Y.x + 7.4, Y.z - 10], [Y.x + 6.6, Y.z + 5], [Y.x - 6.6, Y.z + 5], [Y.x - 7.4, Y.z - 10], [S.x - 7.2, S.z + 8]], coll: [...S.coll, ...Y.coll],
  known: 'two halls of 1949, each of two storeys with 71.4 and 80.65 m2 of floor. The Yeongdae shelters the grave of the founder and his wife, and its upper storey stands over the two middle bays of the front. The Samcheongjeon holds a gilded Maitreya lit through the barred openings of the upper storey. Two tiers of tiled roofs with raised corners, green and red paint, white blinds, the granite terrace, steps between white posts and the clipped bank follow the photographs.',
  guess: 'the Samcheongjeon stands on a mapped outline (140 m2 with eaves), the Yeongdae on the official point without an outline; which hall is which, their headings, bay widths, heights, side and rear walls are estimates. Lettering is only suggested, the interiors and the statue are not modelled.' });
