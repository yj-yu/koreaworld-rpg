// Daeungjeon of Daegoksa in Uiseong, 1687: bare grey brown timber, white plaster between the brackets, equal bays, and a slate tower in the yard.
// Run: node scripts/regional-landmarks/heritage/halls2-east/uiseong-daegoksa-daeungjeon.mjs
import { bar, quad } from '../halls-chungcheong/parts-doors.mjs';
import { BARE, timberHall } from '../halls-chungcheong/parts-hall.mjs';
import { terrace, block, flight, shrub } from '../halls-chungcheong/parts-yard.mjs';
import { foldedDoor } from '../halls2-south/parts-paint.mjs';
import { eaveTiles, ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { open, close } from '../halls2-south/parts-site.mjs';
import { infoBoard } from '../halls2-south/parts-stone.mjs';
import { fill } from '../halls2-south/parts-walls.mjs';
import { shutEaves } from './parts-eaves.mjs';
import { stack } from './parts-stone.mjs';

const at = { lat: 36.490146, lon: 128.377172, ry: 1.7098, seed: 1831 }, { k, G, up } = open(at);
const Y = .85, B = 3.8, f = up(Y), WHITE = '#e4e2da';
const p = { ...BARE, column: '#816b5a', beam: '#735d4e', plaster: WHITE, transom: '#6f5a4b', door: '#715c4e', lattice: '#665246', paper: '#cfd2cf', panel: '#7c665a', lintel: '#846d5a', bands: ['#8d7660', '#7c685a', '#877664'], tongue: ['#98816b', '#86705c', '#a28b75'], arms: ['#927c6d', '#816c5b', '#8c7764'], lip: '#b49e86', under: '#4c3d33', block: '#a28b75', infill: '#6f5a4b', rafter: '#826d5c', tip: '#ae9a83', gable: '#736052', soffit: '#8d8678', stone: '#a9a59b' };
// Three leaves with a wide board on either side and a high sill, as in the photographs.
const three = fill({ t: 'door', n: 3, kind: 'straight', side: .52, sill: .62, top: .9, foot: .12, wood: p.beam, leaf: p.door, paper: p.paper, fill: '#826c5b', over: '#7c665a', below: WHITE });
// Walls divided by upright studs only, no middle rail: an old way that the record points out.
const studs = { t: 'wall', rails: [], posts: [-.36, .36] };
/** Rear window parted by a post in its middle, two board leaves in each half. */
const twin = { draw(g, w, y0, y1) {
  quad(g, -w / 2, w / 2, y0, y1, 0, WHITE); g.box(-w / 2, w / 2, y0, y0 + .2, -.05, .1, p.beam, { skip: 'new' });
  for (const s of [-1, 1]) for (const i of [0, 1]) { const a = s * .1 + (s > 0 ? 0 : -1.16) + i * .58; quad(g, a, a + .56, 1.05, 2.45, .02, g.v('#826c5b', .12)); }
  for (const x of [-1.3, 0, 1.3]) g.box(x - .08, x + .08, y0 + .2, x ? 2.6 : y1, 0, .1, p.beam, { skip: 'ntb' });
  for (const y of [.92, 2.45]) g.box(-1.38, 1.38, y, y + .15, 0, .11, p.beam, { skip: 'n' });
} };
const slat = { t: 'door', leaves: 2, lattice: 'slat', foot: .28, head: .22 };
const hall = timberHall(f, {
  bx: [B, B, B], bz: [B, B], colH: 3.2, kind: 'paljak', over: [2.95, 2.85], rise: 4.15, r: .27, p, split: .56, lift: .7, pitch: .6, rafters: .6,
  set: { steps: 3, out: .3, h: .29, tongues: ['up', 'up', 'up', 'blunt'], half: .42 }, between: { s: [2, 2, 2], n: [2, 2, 2], e: [2, 2], w: [2, 2] },
  faces: { s: [three, { draw: foldedDoor({ share: .2, white: '#f2f1ec' }) }, three], n: [studs, slat, twin], e: [slat, studs], w: [studs, slat] },
});
eaveTiles(f, hall, { sides: 's', pitch: .6, hex: '#9a9c99' }); shutEaves(f, hall, p.infill);
// White plaster in a point between every two sets, on the front and both sides.
for (const [turn, half, d, n] of [[0, hall.X, hall.Z, 9], [Math.PI / 2, hall.Z, hall.X, 6], [-Math.PI / 2, hall.Z, hall.X, 6]]) for (let i = 0; i < n; i++) {
  const g = f.at(0, 0, turn).at(half * (2 * (i + .5) / n - 1), d); g.poly([[-.4, hall.y1 + .02, .005], [.4, hall.y1 + .02, .005], [.07, hall.y1 + .78, .005], [-.07, hall.y1 + .78, .005]], g.v('#eceae3', .03));
}
// Ridge ends rise in crooked grotesque tiles; the weathered board shows no readable letters any more.
ridgeEnds(f, hall, { size: .5, hex: '#33383c' });
for (const s of [-1, 1]) for (const [x, y, r] of [[.1, .55, .16], [-.12, .72, .13], [.2, .84, .1]]) f.box(s * (hall.GX - .5) + x - r, s * (hall.GX - .5) + x + r, hall.eave + hall.rise + y - .1, hall.eave + hall.rise + y + r, -r, r, '#3a3f43', { skip: '' });
const board = f.at(0, hall.Z + .98, 0, hall.y1 + .5), tilt = Object.create(board); tilt.w = q => board.w([q[0], q[1], q[2] + q[1] * .4]);
tilt.box(-1.05, 1.05, 0, .72, -.06, 0, '#ac947e', { skip: '' }); quad(tilt, -.95, .95, .07, .65, .012, '#947c68');
for (let i = 0; i < 9; i++) { const x = -.8 + i * .2; bar(tilt, x - .07, .2 + k.rng() * .3, x + .1, .2 + k.rng() * .3, .03, .02, '#968472'); }
// Thin natural props under the corners.
for (const x of [-1, 1]) for (const z of [-1, 1]) { const u = x * (hall.EX - .7), v = z * (hall.EZ - .7); f.cyl(u, v, -1.2, .12, .22, .17, 7, '#aaa69b', { cap: true }); f.cyl(u, v, .1, hall.eave + .12, .1, .085, 6, '#75675a'); }

// Base of long stones, broad steps of newer granite, jars with flowers on both sides.
const W = 7.9, zf = 6.1, g0 = G(0, zf + 1.2);
terrace(k, block(W, zf, -5.7), Y, G, { kind: 'ashlar', w: 2.1, h: .4, cap: .32, tone: ['#96918a', '#a5a098', '#87827b'], floorHex: '#b9ad98', skip: [2] });
flight(k, 0, zf, 3.9, Y, g0, { rise: .2, tread: .33, hex: '#c5c4c0' });
for (const s of [-1, 1]) { const x = s * 2.75, z = zf + .75, y = G(x, z); k.cyl(x, z, y - .3, y + .38, .28, .45, 9, '#a58a66'); for (let i = 0; i < 3; i++) shrub(k, x + (i - 1) * .28, z, y + .4, .3, ['#5f8a3c', '#d2a52e', '#6f9546'][i]); }
infoBoard(k, 5.5, zf + .9, G(5.5, zf + .9), { w: 1.4, post: '#55524e' });

// The slate tower on its four granite tiers: 1.8 m in all, 0.55 m of it base, twelve roof slabs and no walls left between them.
const pz = 10.6, SLATE = '#4d4f50', tiers = Array.from({ length: 12 }, (_, i) => .4 - i * .0215);
stack(k, 0, pz, G(0, pz) + .04, [[.95, .93, .1, '#a09a8e'], [.62, .6, .12, '#7d786f'], [.55, .53, .11, '#7d786f'], [.49, .47, .11, '#77736b'], [.43, .42, .11, '#77736b'], ...tiers.flatMap((r, i) => [[r * .72, r * .72, .032, '#393b3c'], [r, r * .94, i === 11 ? .1 : .07, SLATE]])], SLATE, { ragged: .02, turn: .05 });
infoBoard(k, 1.5, pz - .2, G(1.5, pz) - .75, { w: .6, post: '#c9c7c0' });

await close(k, at, {
  id: 'uiseong-daegoksa-daeungjeon', name: '의성 대곡사 대웅전', en: 'Daeungjeon Hall of Daegoksa Temple, Uiseong', gu: '의성', enGu: 'Uiseong', code: '12|0018310000000|37',
  footprint: [[-8.7, 8.4], [8.7, 8.4], [8.7, -6.8], [-8.7, -6.8]], coll: [[-W, W, -5.7, zf, Y], [-hall.X, hall.X, -hall.Z, hall.Z, Y + 6], [-.6, .6, pz - .6, pz + .6, 1.9]],
  notes: 'Documented: rebuilt in 1687, three bays by two with the same column spacing on all sides, three bracket steps with two sets between the columns, plain timber with little ornament, side and rear walls with upright studs and no middle rail, a rear window parted by a post. Also documented (https://encykorea.aks.ac.kr/Article/E0014019): the hall faces east, base of long stones (two courses in the source, more here where the ground falls away in front), tongues that turn up, four leaves in the middle bay and three at the sides, hip and gable roof. The slate tower before it is 1.8 m tall on a base of 0.55 m with twelve roof slabs (https://dh.aks.ac.kr/~heritage/wiki, 의성 대곡사 다층석탑). Place, heading and the bays of 3.8 m follow the mapped outline of 11.5 by 7.5 m, read as the walls. From the photographs by eye: bare timber, pointed white plaster between the sets, middle leaves folded back, weathered board without legible letters, broken figures on the ridge ends, thin props, flower jars, notice boards. Estimated: heights, depth of the eaves, the small doors at the sides and behind.',
});
