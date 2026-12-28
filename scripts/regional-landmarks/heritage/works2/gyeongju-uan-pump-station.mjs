// Uan pumping station, Gyeongju, 1919: a tarred timber hall at the foot of a hill, built to lift water of the Hyeongsan river to the
// fields. Weatherboards above, upright boards below the sills, glazed sashes, a door with a curved light, a low rusted sheet roof.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { finish } from '../industry/parts-site.mjs';
import { weathered } from '../industry/parts-concrete.mjs';
import { line } from '../industry/parts-gables.mjs';
import { canopy } from '../industry/parts-stores.mjs';
import { COVER } from '../modern-east/parts-roofs.mjs';
import { gableRoof, post } from '../works/parts-roofs.mjs';
import { plane } from '../works/parts-masonry.mjs';
import { groundGrid, range, shifted } from '../works/parts-site.mjs';
import { TARRED, sash, uprightBoards, weatherboards } from '../works/parts-timber.mjs';
import { strut } from '../works/parts-steel.mjs';
import { arborvitae, cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { barrel, pump } from './parts-machines.mjs';

// The front follows the river road; the official point lies on the steep slope behind, so the hall is moved down to the foot of it.
const { PI, max, min } = Math, ry = -2.924, { lat, lon } = shifted(35.994634, 129.301548, 2.2, -9.2), G = groundGrid(lat, lon, ry, [-12, 12, -8, 8], 2);
const k = new Kit({ seed: 292, rough: .92 }), X = 7, Z = 3.49, F = .1, BASE = .75, SILL = BASE + 1.1, TOP = BASE + 4.75, PEAK = TOP + 1.15, YARD = -.55;
const BOARD = ['#37322f', '#403935', '#2e2a28', '#48413c', '#332e2b'], LOW = ['#5a5149', '#4a423c', '#665d54', '#3f3833'], WOOD = '#4d4038', PALE = '#a39e92';
const wall = k.at(0, 0, 0, F), front = wall.at(0, Z), rear = wall.at(0, -Z, PI), east = wall.at(X, 0, PI / 2), west = wall.at(-X, 0, -PI / 2);

// ---- concrete base with a sloping ledge -------------------------------------------------------------------------------------------------------
for (const [f, u] of [[front, X], [rear, X], [east, Z], [west, Z]]) { weathered(f, -u - .14, u + .14, -4, BASE - .1, { hex: PALE, dark: '#4c4a42', cell: [1.1, .8], z: .14, streak: .5 }); f.poly([[-u - .14, BASE - .1, .14], [u + .14, BASE - .1, .14], [u, BASE + .04, 0], [-u, BASE + .04, 0]], '#b1ac9f'); }

// ---- boarded walls ------------------------------------------------------------------------------------------------------------------------------
const windows = [[-6.1, -4.9], [-4.1, -2.4], [-1.5, .45]], door = [1.7, 3.1], HEAD = SILL + 1.85, DOORTOP = BASE + 2.45, ARCH = DOORTOP + .72;
const holes = [...windows.map(([a, b]) => [a, b, SILL, HEAD]), [...door, BASE, ARCH]];
function cladding(f, u, open, top, gable) {
  plane(f, -u, u, BASE, TOP, '#211c19', { holes: open, z: -.02 });
  uprightBoards(f, -u, u, BASE + .02, () => SILL - .1, { width: .26, tones: LOW, holes: open.filter(h => h[2] < SILL - .1), strips: false });
  weatherboards(f, -u, u, SILL, TOP, { row: .235, tones: BOARD, holes: open, board: 3.4 });
  if (gable) weatherboards(f, -u, u, TOP, top - .06, { row: .235, tones: BOARD, board: 3.4, span: y => { const w = max(.02, u * (top - y) / (top - TOP)); return [-w, w]; } });
  let from = -u; for (const [a, b] of [...open.filter(h => h[2] < SILL - .1), [u, u]]) { if (a > from) f.box(from, a, SILL - .12, SILL + .02, 0, .1, WOOD, { skip: 'n' }); from = b; }
  for (const s of [-1, 1]) f.box(s * u - (s > 0 ? .16 : -.0), s * u + (s > 0 ? .02 : .16), BASE, TOP, 0, .09, '#574b42', { skip: 'nb' });
}
cladding(front, X, holes, TOP, false); cladding(rear, X, [], TOP, false); cladding(east, Z, [[-.7, .7, SILL, HEAD]], PEAK, true); cladding(west, Z, [[-.7, .7, SILL, HEAD]], PEAK, true);
windows.forEach(([a, b], i) => sash(front, a, b, SILL, HEAD, { leaves: 2, grid: [i ? 2 : 1, 4], bar: '#8d867a', frame: WOOD, glass: '#5d6d72', deep: .08 }));
for (const f of [east, west]) sash(f, -.7, .7, SILL, HEAD, { leaves: 2, grid: [1, 4], bar: '#8d867a', frame: WOOD, glass: '#5d6d72', deep: .08 });

// ---- door: battened leaves, segment light above, canopy of boards on curved brackets, two concrete steps ---------------------------------------------
{
  const [a, b] = door, m = (a + b) / 2, w = (b - a) / 2; front.box(a - .13, a, BASE, ARCH + .02, -.1, .1, WOOD, { skip: 'nb' }); front.box(b, b + .13, BASE, ARCH + .02, -.1, .1, WOOD, { skip: 'nb' }); front.box(a - .13, b + .13, ARCH, ARCH + .14, -.1, .1, WOOD, { skip: 'n' });
  uprightBoards(front.at(0, -.06), a, b, BASE, () => DOORTOP, { width: .175, tones: ['#4a3f38', '#54473e', '#41372f'], strips: false }); for (const y of [.12, 1.15, 2.2]) front.box(a, b, BASE + y, BASE + y + .13, -.06, -.02, '#3b322c', { skip: 'n' });
  front.box(m - .02, m + .02, BASE, DOORTOP, -.06, -.02, '#241f1b', { skip: 'nbt' }); front.box(m + .1, m + .15, BASE + 1.25, BASE + 1.5, -.05, .02, '#8b8474', { skip: 'n' }); front.box(a, b, DOORTOP, DOORTOP + .1, -.08, .07, WOOD, { skip: 'n' });
  const y0 = DOORTOP + .1, arc = range(9, i => { const t = -1 + i / 4; return [m - t * w, ARCH - .24 * t * t, -.05]; }); front.poly([[a, y0, -.05], [b, y0, -.05], ...arc], '#8a9a9c', 2); // curved light, dark boards above its line
  range(8, i => { const [p, q] = [arc[i + 1], arc[i]]; front.poly([[p[0], p[1], -.04], [q[0], q[1], -.04], [q[0], ARCH, -.04], [p[0], ARCH, -.04]], '#3b322c'); }); for (const u of [.25, .5, .75]) front.box(a + u * 2 * w - .02, a + u * 2 * w + .02, y0, ARCH - .06, -.05, -.02, '#8d867a', { skip: 'nbt' });
  canopy(front, a - .75, b + .55, ARCH + .62, ARCH + .42, .95, { cover: { ...COVER.tin, lo: '#4b423b', hi: '#5a5048', edge: '#3b332d', under: '#4b4038' }, wood: WOOD });
  for (const i of [0, 1, 2]) front.box(m - 1.1 - i * .12, m + 1.1 + i * .12, -2, BASE - i * .37 - .02, .12, .55 + i * .38, '#a7a397', { skip: 'nb' });
}

// ---- roof: rust red corrugated sheets with patches, rafter ends, boarded verge -------------------------------------------------------------------------
const OV = .55, pitch = (PEAK - TOP) / Z, ye = TOP + .1 - pitch * OV;
gableRoof(wall, -X - .45, X + .45, { yr: PEAK + .12, ye, zf: Z + OV, zb: Z + OV, hex: '#7c4336', worn: '#5a3a31', under: '#4c4037', wave: .3, rows: 3, wear: .45, sheet: 3, cap: '#6b3b31' });
for (const f of [front, rear]) { range(17, i => { const x = -X + .1 + i * (2 * X - .2) / 16; strut(f, [x, TOP - .06, -.02], [x, ye - .1, OV - .06], .08, WOOD); }); f.box(-X - .4, X + .4, ye - .1, ye + .0, OV - .05, OV - .01, WOOD, { skip: 'n' }); }
for (const s of [-1, 1]) for (const z of [-1, 1]) wall.beam([s * (X + .42), PEAK - .03, 0], [s * (X + .42), ye - .1, z * (Z + OV)], .05, .2, '#6f665a', { ends: 'q' });
wall.poly([[-4.2, 0, 0], [-3.4, 0, 0], [-3.4, 0, 0], [-4.2, 0, 0]].map(([x], i) => { const z = i < 2 ? 2.2 : 1.1; return [x, PEAK + .15 - pitch * z, z]; }), '#a9a9a2'); // pale patch where a sheet was renewed

// ---- terrace along the front with a retaining wall, machinery on a pad, trees ------------------------------------------------------------------------
const ZT = 5.7, low = min(G(-X, ZT), G(0, ZT), G(X, ZT)), T0 = -X - 1.6, T1 = X + 2.2;
k.poly([[T0, YARD, ZT], [T1, YARD, ZT], [T1, YARD, -1], [T0, YARD, -1]], '#8c805f'); weathered(k.at(0, ZT), T0, T1, low - 2.5, YARD + .12, { hex: '#9f9a8d', dark: '#4e4d43', cell: [1.4, .7], damp: 2.8 });
k.box(T0, T1, YARD - .1, YARD + .12, ZT - .28, ZT, '#aba698', { skip: 'bs' }); for (const [f, z] of [[k.at(T1, 0, PI / 2), 1], [k.at(T0, 0, -PI / 2), -1]]) weathered(f, z > 0 ? -ZT : -1, z > 0 ? 1 : ZT, low - 2.5, YARD, { hex: '#9f9a8d', dark: '#4e4d43', damp: 2.8 });
k.box(X + .35, X + 2.1, -3, YARD + .16, .6, 5, '#a29e92', { skip: 'b' }); pump(k, X + 1.2, 3.9, YARD + .16, .62, .3); barrel(k, X + 1.2, 1.9, YARD + .16, 1.2);
range(3, i => k.box(X + .4 + i * .42, X + .82 + i * .42, YARD, YARD + .62 - i * .2, .65, 1.2, '#b3afa5', { skip: 'b' })); // broken stair block beside the machines
cloudPine(k, -5.4, 4.9, 4.2, { seed: 5, y: YARD }); arborvitae(k, -.2, 5, 3, { seed: 8, y: YARD, r: .55, clear: .4 }); for (const [x, z, r] of [[-7.9, 3.2, .7], [4.6, 5.1, .4], [-2.9, 5.2, .45]]) shrub(k, x, z, r, { y: YARD, seed: x * 9 | 0, hex: '#5f6d43' });
post(k, -X - 1.1, 4.8, YARD - 1, YARD + 5.4, .09, '#6c6357'); strut(k, [-X - 1.45, YARD + 5, 4.8], [-X - .75, YARD + 5, 4.8], .08, '#6c6357');

await finish(k, { id: 'gyeongju-uan-pump-station', name: '경주 우안양수장', en: 'Uan Pumping Station, Gyeongju', gu: '경주', enGu: 'Gyeongju', lat, lon, ry, town: false, code: '79-292, Gyeongju', near: 1300,
  footprint: [[T0 - .3, -Z - 1], [T1 + .3, -Z - 1], [T1 + .3, ZT + .1], [T0 - .3, ZT + .1]], coll: [[-X, X, -Z, Z, F + TOP], [T0, T1, -1, ZT, YARD], [X + .4, X + 2, 1.2, 4.6, YARD + 1.3]],
  known: 'pumping station of 1919 for river water used on the fields, one storey, 97.7 m2, walls of wooden boards. Dark weatherboards over upright boards, the row of glazed sashes, the door with its curved light and canopy, the concrete base, the rust red sheet roof and the old pump and valve kept outside follow the photographs.',
  guess: 'no mapped outline: 14 by 7 m from the listed area, set beside the river road about 9 m downhill of the official point, where the slope is gentler. Heights, end and rear walls, terrace and trees are estimates. The concrete pump room, documented as about 4 m below the entrance floor, is not modelled.' });
console.log('front ground', G(0, ZT).toFixed(1), 'rear', G(0, -Z).toFixed(1));
