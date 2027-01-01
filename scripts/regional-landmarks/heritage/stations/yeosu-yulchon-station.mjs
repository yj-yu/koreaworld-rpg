// Old Yulchon station (1930) on the former Jeolla line: a tall waiting hall and a low office wing, both under hipped sheet roofs,
// a platform roof on painted posts along the whole front, white walls over a mint dado, two tracks in front of the platform.
//   node scripts/regional-landmarks/heritage/stations/yeosu-yulchon-station.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { gable, hip, pent } from '../modern-east/parts-roofs.mjs';
import { door, sash } from '../modern-east/parts-openings.mjs';
import { pot, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { fanUnit } from '../industry/parts-cladding.mjs';
import { nameBoard, strutPost, track } from './parts-station.mjs';
import { block, publish } from './parts-site.mjs';

const k = new Kit({ seed: 301, rough: .88 }), { PI } = Math, FL = .3, ZF = 1.6;
const HALL = { x: 4.25, X: 4.05, z: -1.3, Z: 2.9, h: 3.75 }, WING = { x: -4.2, X: 4.4, z: -.85, Z: 2.45, h: 2.85 };
const WHITE = '#dddcd2', MINT = '#8fc4bd', POST = '#a9d3cc', FRAME = '#8e8a7e', ALU = '#a08d74';
const SHEET = { step: .42, rows: 3, round: .42, lo: '#4d7f7a', hi: '#639893', ridge: '#477570', under: '#c5c2b4', edge: '#5f8f89', rw: .26, rh: .12 };
const OLD = { ...SHEET, rows: 2, lo: '#8b8272', hi: '#a19a8a', edge: '#8c9a90' };

const PAVED = { deep: 2.6, top: '#98948a', side: '#8c867a', rim: '#c3bdae' };
terrace(k, [[-14, -5], [-14, 2.2], [11.8, 2.2], [11.8, -5]], FL, PAVED); terrace(k, [[-14, 2.2], [-14, 6.9], [14, 6.9], [14, 2.2]], FL, PAVED); // a mapped house stands beside the narrow part
k.box(-14, 14, FL, FL + .02, 6.2, 6.5, '#c9a94a', { skip: 'b' }); // warning strip along the platform edge
// Four faces of a part: mint dado, white wall, thin cover strips of the wall panels.
function body({ x, X, z, Z, h }) {
  k.box(x - X, x + X, FL + .92, h, z - Z, z + Z, WHITE, { skip: 'bt', amt: .02 }); k.box(x - X - .02, x + X + .02, -2.4, FL + .92, z - Z - .02, z + Z + .02, MINT, { amt: .03 });
  k.box(x - X - .05, x + X + .05, -2.4, FL + .16, z - Z - .05, z + Z + .05, '#8f8b80');
  const F = { s: [k.at(x, z + Z), X], e: [k.at(x + X, z, PI / 2), Z], n: [k.at(x, z - Z, PI), X], w: [k.at(x - X, z, -PI / 2), Z] };
  for (const [f, u] of Object.values(F)) { for (const s of [-1, 1]) f.box(s * (u - .07) - .07, s * (u - .07) + .07, FL, h, 0, .06, POST, { skip: 'nbt' }); f.box(-u, u, FL + .88, FL + .95, 0, .026, POST, { skip: 'nb' }); f.box(-u, u, h - .22, h - .1, 0, .06, POST, { skip: 'n' }); }
  return F;
}
const strips = (f, us, h) => { for (const u of us) f.box(u - .04, u + .04, FL + .95, h - .2, 0, .04, '#c3c1b5', { skip: 'nbt' }); };
const win = (f, u, w, o = {}) => sash(f, u, FL + 1.04, w, 1.3, { cols: 2, rows: 2, hex: FRAME, border: .07, rail: 0, sill: '#b9b5a8', ...o });
const gate = (f, u, w) => door(f, u, w, 2.15, { y: FL, hex: ALU, trim: '#8d8574', glaze: .42, rows: 2 });

// ---- waiting hall: door to the platform and to the square, wide windows on the free side ---------------------------------------
{
  const { s, e, n } = body(HALL), h = HALL.h;
  gate(s[0], 1.7, 1.7); gate(s[0], -3, 1.5); strips(s[0], [-1.7, -.6, .5, 3], 3.1); s[0].box(3, 3.9, FL + .15, FL + .95, 0, .09, '#4d4036', { skip: 'n' }); // stacked boards by the door
  gate(n[0], .3, 1.9); strips(n[0], [-2.7, -1.5, 2.2], h); win(n[0], 2.95, 1.2, { lit: true });
  win(e[0], -1.35, 2, { cols: 4, lit: true }); win(e[0], 1.35, 2, { cols: 4 });
  const f = n[0]; f.box(-1.2, 1.8, 2.72, 2.86, 0, 1.25, '#8fbcb5', { skip: 'n' }); for (const u of [-1.05, 1.65]) f.beam([u, 2.05, .04], [u, 2.7, 1.05], .07, .09, POST, { ends: '' }); // canopy to the square
  for (const u of [-3.92, 3.92]) f.box(u - .05, u + .05, FL, h - .15, .06, .16, '#d3d6d2', { skip: 'nb' });
}
// ---- office wing -------------------------------------------------------------------------------------------------------------------------
{
  const { s, n, w } = body(WING);
  gate(s[0], -2.6, 1.4); win(s[0], -.7, 1.1, { lit: true }); win(s[0], .55, 1.1); win(s[0], 1.8, 1.1, { lit: true }); s[0].box(-1.35, 2.45, FL + 2.36, FL + 2.44, 0, .08, POST, { skip: 'n' });
  win(n[0], -2.2, 1.7, { cols: 3, lit: true }); win(n[0], 1.4, 1.2); door(n[0], -.5, .9, 2, { y: FL, n: 1, hex: '#75827c', trim: POST, glaze: .6 }); win(w[0], .3, 1.2);
  pent(n[0].at(-2.2, 0, 0, 0), -1.15, 1.15, 2.62, 2.28, .8, { cover: { ...OLD, lo: '#6b6f66', hi: '#7d8278' } }); // awning over the office window
  fanUnit(k, -1.2, WING.z - WING.Z - .5, { w: .8, h: .7 });
}
// ---- roofs ---------------------------------------------------------------------------------------------------------------------------------
hip(k.at(HALL.x, HALL.z), { X: HALL.X, Z: HALL.Z, top: HALL.h, pitch: .46, over: .5, cover: SHEET }); hip(k.at(WING.x, WING.z), { X: WING.X, Z: WING.Z, top: WING.h, pitch: .42, over: .35, cover: SHEET });
{ // platform roof, lower in front of the wing, on posts with struts
  const f = k.at(0, ZF); pent(f, .15, 8.65, 3.06, 2.62, 2.25, { cover: OLD }); pent(f, -9, .2, 2.78, 2.5, 2.25, { cover: OLD });
  for (const x of [-8.6, -4.4, -.1, 4, 8.2]) strutPost(k, x, 3.6, FL, x > .1 ? 2.6 : 2.48, { w: .15, hex: POST, foot: '#9cc9c2', reach: .6, back: .7 });
  k.beam([-9, 2.42, 3.6], [.2, 2.42, 3.6], .1, .14, POST, { ends: 'both' }); k.beam([.2, 2.54, 3.6], [8.6, 2.54, 3.6], .1, .14, POST, { ends: 'both' });
  k.beam([-9, 2.43, 3.93], [.15, 2.43, 3.93], .13, .12, '#b7cdc7', { ends: 'both' }); k.beam([.15, 2.55, 3.93], [8.65, 2.55, 3.93], .13, .12, '#b7cdc7', { ends: 'both' });
  for (const x of [-8.6, 4, 8.2]) k.box(x + .1, x + .19, FL, 2.45, 3.66, 3.75, '#d8dad4', { skip: 'bt' });
}
nameBoard(k, 5.1, 3.02, 2.75, '율촌역', { faces: [1] }); for (const x of [4.1, 6.1]) k.box(x - .03, x + .03, 2.75, 3.6, 2.6, 2.66, '#8d9290', { skip: 'b' });
nameBoard(k, HALL.x - .4, 2.9, HALL.z - HALL.Z - 1.1, '율촌역', { faces: [-1], w: 2.3, h: .9, size: .37 });
// ---- platform and tracks: two round evergreens, pots, lamp, crossing of sleepers -----------------------------------------------------------------
for (const [x, z, s] of [[-3.4, 5.1, 3], [10.6, 5, 8]]) { k.cyl(x, z, FL - .4, FL + 1.3, .17, .13, 6, '#5a4a3b'); k.box(x - .8, x + .8, FL - .1, FL + .14, z - .8, z + .8, '#8f8a7e', { skip: 'b' }); for (const [a, b, c, r] of [[0, 1.5, 0, 1.45], [.5, 2.3, .3, 1.05], [-.55, 2.1, -.3, 1.1]]) shrub(k, x + a, z + c, FL + b - .35, r, { h: r * .85, seed: s + b * 10, hex: '#3f5c35' }); }
for (const x of [1.5, 2.4, 7.4]) pot(k, x, 4.4, FL, .9, '#6d4b3a');
k.cyl(12.6, 4.6, FL - .5, 5.4, .06, .045, 6, '#d9dbd7'); k.beam([12.6, 5.3, 4.6], [11.6, 5.55, 4.6], .06, .06, '#d9dbd7'); k.box(11.2, 11.75, 5.46, 5.58, 4.5, 4.7, '#c9cbc7', { skip: '' }); k.poly([[11.22, 5.455, 4.52], [11.73, 5.455, 4.52], [11.73, 5.455, 4.68], [11.22, 5.455, 4.68]], '#efe6c4', 2);
{ const f = k.at(0, 0, PI / 2); for (const z of [8.9, 13]) track(f, -z, -14, 14, .08); }
k.box(4.6, 7, 0, .24, 6.9, 14.8, '#8d8271', { skip: 'b', amt: .1 }); for (let i = 0; i < 9; i++) k.poly([[4.62, .245, 7.7 + i * .8], [6.98, .245, 7.7 + i * .8], [6.98, .245, 7.76 + i * .8], [4.62, .245, 7.76 + i * .8]], '#5e5448');
// ---- toilet house on the square, no part of the registered station -----------------------------------------------------------------------------------
{
  const f = k.at(-5.8, -8.4); f.box(-2.7, 2.7, -2.4, 2.9, -2.4, 2.4, '#d8cfae', { skip: 'bt', amt: .02 }); f.poly([[-2.7, 2.9, 2.4], [2.7, 2.9, 2.4], [2.7, 2.9, -2.4], [-2.7, 2.9, -2.4]], '#9a9686');
  gable(f, { X: 2.7, Z: 2.4, top: 2.8, pitch: .22, over: .25, end: .25, cover: { ...SHEET, lo: '#4a6da0', hi: '#5a7db0', ridge: '#3f5f90', edge: '#3b5d95' }, board: '#3b5d95' });
  for (const s of [-1, 1]) f.at(s * 2.7, 0, s * PI / 2).poly([[-2.4, 2.8, 0], [2.4, 2.8, 0], [0, 3.36, 0]], '#d8cfae');
  const n = f.at(0, -2.4, PI); door(n, 0, 1.1, 2.1, { y: .05, n: 1, hex: '#4d463c', trim: '#3b5d95' }); for (const u of [-1.7, 1.7]) sash(n, u, 1.7, .7, .6, { cols: 2, rows: 1, hex: '#c9cac4', border: .05, rail: 0 });
}
const YARD = [[-14, -11], [11.8, -11], [11.8, 2.2], [14, 2.2], [14, 14.8], [-14, 14.8]];
await publish(k, {
  id: 'yeosu-yulchon-station', name: '여수 구 율촌역', en: 'Old Yulchon Station', gu: '여수', enGu: 'Yeosu', lat: 34.883383, lon: 127.5799, ry: 1.6026, near: 1200,
  yard: { level: 5.4, outline: YARD, edge: 4, reach: 16 }, footprint: YARD,
  coll: [block(HALL.X, HALL.Z, 4.5, HALL.x, HALL.z), block(WING.X, WING.Z, 3.5, WING.x, WING.z), block(2.7, 2.4, 3, -5.8, -8.4), [-14, 11.8, -5, 2.2, FL], [-14, 14, 2.2, 6.9, FL], block(.35, .35, 2.5, -3.4, 5.1), block(.35, .35, 2.5, 10.6, 5), [-14, 14, 7.6, 14.3, .1]],
  code: '79/0003010000000/36',
  documented: 'station of the Jeolla line opened on 25 December 1930, one storey, 93.1 m2, hipped roofs with a high waiting hall and lower office rooms, closed in 2010 when the line was moved; the track and platform are registered with it, 150 m to each side. Colours, doors, the platform roof on posts, the name boards and the round evergreens follow the official photographs.',
  estimated: 'plan and heading are fitted to the mapped outline of the L shaped group, the platform side is taken from the photographs, which show the tall hall on the right hand; heights and window spacing are read by eye. Only 28 m of two tracks are built. The small toilet house of the square is not part of the registration.',
});
