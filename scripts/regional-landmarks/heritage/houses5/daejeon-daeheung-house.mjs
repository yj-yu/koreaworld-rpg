// Railway residence at Daeheung-dong, Daejeon (about 1929), called the pointed house: a steep red gable with timber laid on its plaster, a round
// living room of two storeys under a cone at its corner, and a low entrance wing with hipped red tiles behind.
import { eavePipe, slatLight } from '../civic-east/parts-fittings.mjs';
import { box, pierce, sides } from '../churches-east/parts-walls.mjs';
import { leaves } from '../churches-east/parts-openings.mjs';
import { clipped, shrub } from '../churches-east/parts-yard.mjs';
import { COVER, hip } from '../modern-east/parts-roofs.mjs';
import { arborvitae } from '../modern-east/parts-yard.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { sash, weatherboards } from '../works/parts-timber.mjs';
import { bentRoof, heightAt, under } from './parts-roofs.mjs';
import { roundBay } from './parts-round-bay.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(377), b = k.b, FLOOR = .7, UP = 3.75, SILL = UP + .72, coll = [], X = 4, z0 = -3.4, z1 = 3.6, zc = (z0 + z1) / 2, D = z1 - z0;
const CREAM = '#dfcf9f', OAK = '#6b4234', RED = '#8e3b36', TRIM = '#cfcbc0', PIPE = 0x7d949b, STONE = '#a29d94';
const SHINGLE = { hex: '#7f3a36', seam: '#6f302d', pitch: 1.1, rise: .015, t: .12, soffit: '#6e5a4a', fascia: '#6f8289', cross: 9 };
const P = [[-4.75, 5.38], [-.62, 9.15], [0, 9.42], [.62, 9.15], [4.75, 5.38]];

// ---- main block: plaster walls that reach into the gable, windows with fan lights and white guards upstairs ----
const [front, right, back, left] = sides(k, X, D / 2, 0, zc).map(([f]) => f), pipe = f => (u, y, d) => f.w([u, y, d]);
/** Window of sliding sashes under a row of fan lights, with a white guard of bars when rail is set. */
function window_(f, u, y, w, h, { lit = false, rail = false, n = 3 } = {}) {
  sash(f, u - w / 2, u + w / 2, y, y + h * .74, { leaves: n, grid: [2, 3], bar: '#e2dfd5', frame: OAK, lit, deep: .07 }); sash(f, u - w / 2, u + w / 2, y + h * .78, y + h, { leaves: n, grid: [2, 1], bar: '#e2dfd5', frame: OAK, deep: .07 });
  if (rail) { for (const v of [.06, .66]) f.box(u - w / 2 - .05, u + w / 2 + .05, y + v, y + v + .05, .16, .21, '#e4e1d8', { skip: 'n' }); for (let i = 0, m = Math.round(w / .16); i <= m; i++) { const x = u - w / 2 + w * i / m; f.box(x - .017, x + .017, y - .02, y + .7, .17, .2, '#e4e1d8', { skip: 'nbt' }); } }
}
for (const [f, h] of [[front, X], [back, X]]) { const W = under(P, -h, h, -.4); f.poly(W.map(([x, y]) => [x, y, 0]), CREAM); }
for (const f of [right, left]) f.poly([[-D / 2, -.4, 0], [D / 2, -.4, 0], [D / 2, 5.88, 0], [-D / 2, 5.88, 0]], CREAM);
for (const [f, h] of [[front, X], [right, D / 2], [back, X], [left, D / 2]]) { f.box(-h - .05, h + .05, -3, FLOOR, -.1, .06, STONE, { skip: 'nb' }); for (let i = 1; i < 7; i++) f.box(-h + 2 * h * i / 7 - .01, -h + 2 * h * i / 7 + .01, 0, FLOOR, .06, .068, '#7f7a72', { skip: 'nbt' }); f.box(-h - .06, h + .06, FLOOR / 2, FLOOR / 2 + .02, .06, .068, '#7f7a72', { skip: 'nbew' }); }
window_(front, -2.05, SILL, 1.9, 1.5, { rail: true, lit: true }); window_(front, -2.1, FLOOR + .8, 1.7, 1.6);
window_(left, -1.6, SILL - .1, 1.1, 1.35, { rail: true, n: 2 }); window_(left, 1.6, SILL - .1, 1.1, 1.35, { rail: true, n: 2, lit: true }); window_(left, 0, FLOOR + .8, 2.2, 1.55);
window_(right, 1.3, SILL - .1, 2, 1.35, { rail: true }); window_(right, 1.2, FLOOR + .8, 1.9, 1.55, { lit: true }); window_(back, -2.6, SILL - .1, 1, 1.3, { n: 2 });
// Timbers of the front gable: a beam at the foot of it, uprights in uneven steps, a louvred opening between the middle ones.
front.box(-X, .05, 6.18, 6.34, 0, .07, OAK, { skip: 'n' });
for (const x of [-3.45, -2.6, -1.72, -.82, -.02, .78, 1.55]) { const y = heightAt(P, x) - .2, foot = x > .1 ? 7 + (x - .1) * .1 : 6; front.box(x - .075, x + .075, foot, y, 0, .06, OAK, { skip: 'nb' }); }
slatLight(b, pipe(front), .1, .66, 7.35, 8.4, { frame: 0x6b4234, slat: 0x5b3a30 }); front.box(-.02, .78, 8.45, 8.57, 0, .06, OAK, { skip: 'n' }); front.beam([.1, 6.95, .04], [2.2, 7.65, .04], .08, .14, OAK, { ends: '' });
// The gable over the entrance wing is clad with dark lapped boards.
weatherboards(back, -X, X, 6.1, 9.2, { row: .2, board: 1.8, tones: ['#4d3b32', '#57443a', '#43332b'], span: y => { const w = Math.max(.02, Math.min(X, (9.05 - y) / .913 + .64)); return [-w, w]; } }); slatLight(b, pipe(back), -.3, .3, 7.3, 8.1, { frame: 0xd9d5c9, slat: 0xb9b5a9 });
bentRoof(k, P, z0 - .55, z1 + .5, { skin: SHINGLE, board: TRIM, h: .3, cap: '#7a312e' });
for (const [f, u] of [[left, -3.2], [left, 3.3], [right, -3.3]]) { eavePipe(b, pipe(f), u, 5.25, .7, .1, PIPE); } for (const s of [-1, 1]) k.box(s * 4.75 - .06, s * 4.75 + .06, 5.2, 5.33, z0 - .5, z1 + .5, '#7d949b', { skip: '' });

// ---- round living room at the right corner of the front, two storeys, red and cream stripes between them ----
roundBay(k, 1.75, z1 - .1, 2.2, { floor: FLOOR, y1: FLOOR + .4, up: UP - .42, sill: UP + 1.2, top: UP + 2.62, roof: 8.95, apex: [1.35, z1 - .55], cream: CREAM, red: RED, wood: OAK, tile: SHINGLE.hex }); coll.push({ pts: Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [1.75 + 2.2 * Math.cos(a), z1 - .1 + 2.2 * Math.sin(a)]; }), h: 7 });

// ---- entrance wing: one storey, hipped tiles, a stone foot, double doors that stand half open, a glazed bay beside them ----
{
  const Q = { x0: -4.05, x1: 4, z0: -7.4, z1: z0 }, m = [(Q.x0 + Q.x1) / 2, (Q.z0 + Q.z1) / 2], half = [(Q.x1 - Q.x0) / 2, (Q.z1 - Q.z0) / 2], y1 = 3.45, F = sides(k, half[0], half[1], m[0], m[1]).map(([f]) => f), tile = { ...COVER.tile, step: .3, rows: 3, lo: '#853b38', hi: '#a5524b', ridge: '#7a302e', under: '#5b4035', edge: '#71868e', rw: .26, rh: .22 };
  const door = box(2.1, .42, 1.7, 2.75); // opening in the north-east side, seen from outside
  pierce(F[2], box(0, -.4, half[0] * 2, y1 + .4), [door], CREAM, { t: .9 }); for (const i of [1, 3]) F[i].poly([[-half[1], -.4, 0], [half[1], -.4, 0], [half[1], y1, 0], [-half[1], y1, 0]], CREAM);
  for (const [f, h, cut] of [[F[1], half[1]], [F[3], half[1]], [F[2], half[0], [1.25, 2.95]]]) for (const [a, c] of cut ? [[-h - .05, cut[0]], [cut[1], h + .05]] : [[-h - .05, h + .05]]) { f.box(a, c, -3, 1.35, -.1, .07, '#99958e', { skip: 'nb' }); for (const y of [.45, .9]) f.box(a, c, y, y + .02, .07, .078, '#77736b', { skip: 'nbew' }); for (let i = 0, n = Math.ceil((c - a) / .7); i < n; i++) for (let j = 0; j < 3; j++) { const u = a + (i + (j % 2 ? .5 : 1)) * (c - a) / n; if (u < c - .05) f.box(u - .01, u + .01, j * .45, j * .45 + .45, .07, .078, '#77736b', { skip: 'nbt' }); } }
  const g = F[2]; g.poly([[1.25, .42, -.9], [2.95, .42, -.9], [2.95, 3.2, -.9], [1.25, 3.2, -.9]], '#5a3029'); g.box(1.2, 3, -.5, .42, -.95, .5, STONE, { skip: 'nb' }); g.box(1, 3.2, -.6, .2, .5, .85, '#969188', { skip: 'nb' }); coll.push([-3, -1.2, Q.z0 - .5, Q.z0, .42], [-3.2, -1, Q.z0 - .85, Q.z0 - .5, .2]);
  g.box(1.25, 2.95, 2.6, 3.17, -.12, -.06, OAK, { skip: 'n' }); for (let i = 0; i < 5; i++) g.poly([[1.34 + i * .31, 2.68, -.05], [1.6 + i * .31, 2.68, -.05], [1.6 + i * .31, 3.08, -.05], [1.34 + i * .31, 3.08, -.05]], '#c9bd96', 2);
  for (const [a, c, y0, e] of [[1.13, 1.25, .42, 3.17], [2.95, 3.07, .42, 3.17], [1.13, 3.07, 3.17, 3.29]]) g.box(a, c, y0, e, 0, .08, OAK, { skip: 'n' }); const leaf = { n: 1, hex: '#7b2f25', d: 0, panels: [[.05, .33, 'panel'], [.4, .92, 'glass']], glass: '#6d7776' };
  leaves(g.at(2.95, -.05), -.42, .42, .84, 2.15, leaf); g.at(1.29, .02, -1.95 + Math.PI).box(0, .84, .45, 2.57, -.025, .025, '#7b2f25'); { const f = g.at(1.29, .02, -1.95 + Math.PI); for (const t of [f.at(0, .03), f.at(.84, -.03, Math.PI)]) t.poly([[.12, 1.3, 0], [.72, 1.3, 0], [.72, 2.4, 0], [.12, 2.4, 0]], '#6d7776', 1); }
  g.box(1.95, 2.15, 3.32, 3.4, 0, .22, '#4a5a5c'); g.cyl(2.05, .2, 3.05, 3.3, .1, .07, 8, '#f3e6bd', { bucket: 2 });
  window_(g, -1.7, 1.45, 1.9, 1.75, { n: 2, lit: true }); window_(F[1], 0, 1.45, 1.7, 1.6, { n: 2 }); window_(F[3], 0, 1.45, 1.7, 1.6, { n: 2 });
  hip(k.at(m[0], m[1] + .55), { X: half[0], Z: half[1] + .55, top: y1, pitch: .38, over: .8, cover: tile }); for (const x of [-1.95, -2.75]) k.box(x - .3, x + .3, y1 + .1, y1 + .75, Q.z0 - .25, Q.z0 - .1, '#6f2c2a', { skip: '' }); // two dark ridge end tiles over the door
  coll.push([Q.x0, Q.x1, Q.z0, Q.z1, 4.4]);
}

// ---- garden: maple before the round bay, evergreen balls by the door, box hedge, a persimmon ----
forkedTree(b, -2.4, 0, 10.6, [[.8, .9, 3.6], [2.9, 1, 4.1], [5, .8, 3.5]], { r: .14, crown: 1.05, leaf: 0x9a6a34, seed: 5 }); arborvitae(k, 2.2, 8, 4.2, { seed: 3, r: .6, clear: .4 });
[[-.6, 6.2, .75], [-1.9, 5.2, .7], [-3.2, 5, .75], [3, 6.6, .5], [1.2, 6.9, .6]].forEach(([x, z, r], i) => shrub(k, x, z, -.1, r, { h: r * .9, hex: ['#5a7a35', '#6d8a3c', '#4a6a34'][i % 3], seed: i + 14 }));
for (const [x, h] of [[1.1, 1.3], [3, 1.1]]) shrub(k, x, -8.1, -.1, .55, { h: h * .6, hex: '#3f7a35', seed: Math.round(h * 9) }); clipped(k, -3, 7.4, 0, 2.3, { seed: 8 });

coll.push([-X, X, z0, z1, 8.2]);
await publish(k, {
  id: 'daejeon-daeheung-house', place: 'daejeon', record: '79-0003770000000-25', name: '대전 대흥동 일 양 절충식 가옥', en: 'Japanese and Western Style House, Daeheung-dong, Daejeon',
  ...anchor([36.3232, 127.4302], 0, [2.64, -.23], -1.093),
  footprint: [[-4.5, -7.7], [4.3, -7.7], [4.3, 3.5], [2.6, 5.8], [-4.4, 5.8]], coll,
  documented: 'Built about 1929 of timber in two storeys, 102.3 m2 on the ground, known as the residence of the head of the railway office in Daejeon, later moved to a site close by. The record names the gable roof, the round living room that stands out of the plan and its cone, which gave the house its local name of pointed house. The timbers on the gable, the striped red band, the white window guards, the canopy round the bay, the boarded rear gable and the entrance wing with hipped red tiles follow the photographs of the record.',
  estimated: 'the plan: the mapped outline of 72 m2 at the official point is taken for the main block and gives its place and heading, the entrance wing is added after the recorded ground area. Which end faces which way, heights, the two long sides and the planting are assumptions. The foundation stone with its date and the rooms are not modelled.',
});
