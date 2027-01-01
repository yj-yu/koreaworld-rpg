// Bangsan market: the packaging street (Eulji-ro 35-gil) and the lane west of it. Wide boards wall to wall, cloth awnings, and the goods out on the pavement.
//   Read off Kakao Map road view of June 2026 by eye. The boards are the real ones (jungbu-signs.js); goods follow the words on them, where a board says nothing they are an estimate (추정).
import { pic } from './jungbu-art.js';
import { numbered } from './jungbu-lane.js';
import { AWN, SIGNS } from './jungbu-signs.js';
import { awning, cartons, dice, front, plates } from './jungbu-goods.js';
const { atan2, max, min, floor, PI } = Math;
export const SHOPS = [
  { id: 'box', room: 'inbox', goods: 'box', buy: 'box', n: 5 }, { id: 'vinyl', room: 'invinyl', goods: 'vinyl', buy: 'bags', n: 5 },
  { id: 'wrap', room: 'invinyl', goods: 'bubble', buy: 'bubble', n: 3 }, { id: 'paper', room: 'inpaper', goods: 'rolls', buy: 'wall', n: 3 },
  { id: 'bake', room: 'inbake', goods: 'bake', buy: 'mould', n: 2 }, { id: 'print', room: 'inbox', goods: 'print', buy: 'box', n: 3 },
  { id: 'bag', room: 'inbox', goods: 'bag', buy: 'bags', n: 2 }, { id: 'mat', room: 'invinyl', goods: 'grass', buy: 'wall', n: 1 },
];
/** depth of pavement in front of a shop that goods may take. off: metres from the wall to the middle of the road */
export const pave = (lane, off) => max(0, min(1.25, off - ROAD[lane] - .45));
const POOL = SHOPS.flatMap(s => Array(s.n).fill(s)), ROAD = { b35: 3.75, b33: 2 };
const FOOT = 2.95, TRADE = { // what the words on the board say
  b35: { 1: 'paper', 2: 'bag', 3: 'paper', 4: 'box', 5: 'print', 6: 'wrap', 7: 'wrap', 8: 'box', 9: 'paper', 10: 'vinyl', 11: 'wrap', 12: 'box', 13: 'bag', 14: 'vinyl', 15: 'bag', 16: 'bag', 17: 'vinyl', 18: 'paper', 19: 'vinyl', 20: 'vinyl', 21: 'box', 22: 'bake', 23: 'vinyl', 24: 'vinyl', 25: 'bag', 26: 'paper', 27: 'wrap', 28: 'box', 29: 'box', 30: 'bag', 31: 'vinyl', 32: 'wrap' },
  b33: { 0: 'print', 1: 'print', 2: 'box', 3: 'box', 4: 'box', 5: 'box', 7: 'paper', 8: 'bag', 9: 'print', 10: 'print', 11: 'print', 12: 'vinyl' } };
export function plan() {
  const out = []; let last = null, i = 0;
  for (const lane of ['b35', 'b33']) for (const [s, x, z, nx, nz, w, h, sd, off, , n] of numbered(lane)) {
    const seed = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1, r = dice(seed); let k = r.of(POOL); for (let t = 0; k === last && t < 4; t++) k = r.of(POOL); const said = TRADE[lane][n]; if (said) k = SHOPS.find(q => q.id === said); last = k;
    out.push({ lane, s, n, foot: FOOT, inside: false, signs: SIGNS[lane][n] || [], awn: AWN[lane][n], x, z, yaw: atan2(nx, nz), w, h, seed: r(), kind: k, side: sd, i: i++, deep: pave(lane, off) });
  }
  return out;
}
export function solid(q) { const d = q.deep; if (!(d > .3)) return null; const c = Math.cos(q.yaw), n = Math.sin(q.yaw), P = (x, z) => [q.x + c * x + n * z, q.z - n * x + c * z], [a, b] = span(q); return { pts: [P(a, .1), P(b, .1), P(b, d), P(a, d)], top: 1.1 }; }
/** goods stand on one part of the front, the door stays free */
const span = q => q.seed < .5 ? [-q.w / 2 + .1, q.w * .16] : [-q.w * .16, q.w / 2 - .1];
export function keeper(q) { const c = Math.cos(q.yaw), n = Math.sin(q.yaw), [a] = span(q), x = a < -q.w * .3 ? q.w * .33 : -q.w * .33, z = .42; return { x: q.x + c * x + n * z, z: q.z - n * x + c * z, yaw: q.yaw }; }
export function counter(q) { const k = keeper(q); return { x: k.x + Math.sin(q.yaw) * .95, z: k.z + Math.cos(q.yaw) * .95 }; }

const FILM = ['#ffffff', '#f3f6f4', '#d6e6f2', '#e2efd9', '#f4e3e0'];
function goods(B, r, q, far) {
  const [a, b] = span(q), w = b - a, d = q.deep, m = (a + b) / 2, k = q.kind.goods, sides = far ? 6 : 10;
  if (k === 'box') { let x = a; while (x < b - .3) { const e = .42 + r() * .22; cartons(B, r, ['c5', 'c2', 'c2'], x + e / 2, .1, .12 + d * .42, e, min(.5, d * .8), far ? 2 : 2 + floor(r() * 3)); x += e + .04; } B.box(m, 0, .1 + d * .42, w, .1, min(.7, d), '#9a7b52', { sides: 'flrt' }); }
  else if (k === 'vinyl') { let x = a + .17; while (x < b - .1) { const R = .13 + r() * .05; B.rod(x, 0, .2 + r() * d * .35, R, .9 + r() * .55, sides, r.of(FILM), { skin: pic('filmroll'), turns: 1, cap: '#e8ecec', core: '#8a6a44' }); if (d > .7 && !far) B.rod(x + .06, 0, d - .22, R * .95, .55 + r() * .4, sides, r.of(FILM), { skin: pic('filmroll'), cap: '#e8ecec', core: '#8a6a44' }); x += R * 2 + .02; } }
  else if (k === 'bubble') { let x = a + .34; while (x < b - .2) { const R = .30 + r() * .05, y = B.rod(x, 0, max(.34, d * .5), R, 1.0, sides + 2, '#ffffff', { skin: pic('bubble'), turns: 1, cap: '#dfe8ea', core: '#6e5534' }); if (r() < .5) B.rod(x, 1.01, max(.34, d * .5), R * .94, .5, sides + 2, r.of(['#ffffff', '#cfe6d2', '#f4cfd6']), { skin: pic('bubble'), cap: '#dfe8ea', core: '#6e5534' }); x += R * 2 + .04; } }
  else if (k === 'rolls') { const n = max(1, Math.round(w / 1.5)), e = w / n; for (let i = 0; i < n; i++) { const x = a + (i + .5) * e; B.box(x, .06, .1 + d * .35, e - .05, .34, d * .7, '#7d6142', { sides: 'flrt' }).face(x, .30, .12 + d * .62, e - .1, .92, '#ffffff', pic('rolls'), 0, d * .28); } }
  else if (k === 'bake') { for (let j = 0; j < 3; j++) { B.box(m, .28 + j * .42, .14 + d * .3, w, .03, d * .5, '#d9dcdc', { sides: 'flr' }).face(m, .31 + j * .42, .15 + d * .5, w, .3, '#ffffff', pic('inbake', .17, .55 + (j % 2) * .16, .83, .69 + (j % 2) * .16)); } for (const s of [a, b]) B.box(s, 0, .14 + d * .3, .035, 1.5, d * .5, '#d9dcdc', { sides: 'flr' }); B.box(m, 0, .14 + d * .35, w * .8, .24, d * .6, '#efe7d4', { sides: 'flrt' }); }
  else if (k === 'print') { B.box(m, 0, .15 + d * .3, w, .75, d * .5, '#6b7075', { sides: 'flrt', topHex: '#dcd8cc' }); if (!far) for (let i = 0; i < 5; i++) B.box(a + (i + .5) * w / 5, .75, .15 + d * .3, w / 5 * .8, .06 + r() * .2, d * .36, r.of(['#d23a34', '#2b74b8', '#e8b32c', '#f3f0e6', '#2e9a5a', '#e58aa8']), { sides: 'flrt' }); }
  else if (k === 'bag') { const n = max(1, Math.round(w / 1.1)); for (let i = 0; i < n; i++) { const x = a + (i + .5) * w / n; B.box(x, 0, .12 + d * .4, w / n - .08, 1.62, .26, '#d5d8d9', { front: pic('bagrack'), sides: 'flrt' }); } }
  else { let x = a + .2; while (x < b - .1) { const R = .15 + r() * .04; B.rod(x, 0, .25 + r() * .1, R, 1 + r() * .35, sides, r.of(['#ffffff', '#d9e0c8', '#ffffff', '#8a8f94']), { skin: pic('grass'), turns: 1, cap: '#39613a', core: '#8a6a44' }); x += R * 2 + .02; } }
  if (!far && (k === 'vinyl' || k === 'bag') && d > .5) B.face(m, .02, d - .02, min(1.3, w * .8), .62, '#ffffff', pic('vinyl'), 0, .2);
}
export function draw(B, q, y, far) {
  const r = dice(q.seed), k = q.kind, w = q.w; B.at(q.x, y, q.z, q.yaw);
  front(B, w, { room: k.room, how: r() < .5 ? 'glass' : 'open', seed: q.seed, top: 2.86, up: max(.5, ...q.signs.filter(s => !s.hang && (s.v || 0) < 1).map(s => (s.v || 0) + s.h + .12)), dim: '#b5b0a6', plain: true }, far); plates(B, w, q.signs, FOOT, far);
  if (q.awn) { const [n, hex] = q.awn, out = min(1.45, .75 + q.deep); B.part('open'); awning(B, n, w - .04, 2.93, .2, .2 + out, .16 + out * .30, true, hex); B.part('shut'); awning(B, n, w - .04, 2.9, .3, 1, .3, false); B.part('both'); }
  if (q.deep > .3) { B.part('open'); goods(B, r, q, far); B.part('both'); }
}
/** a hand truck, blue as most here, leaning on nothing: x, z in the world */
export function cart(B, x, y, z, yaw, r, load) {
  B.at(x, y, z, yaw).box(0, .16, 0, .52, .045, .82, '#2f6fb0', { sides: 'flrbt' }); for (const s of [-.24, .24]) { B.line([s, .2, -.38], [s, 1.0, -.46], .035, '#2f6fb0').box(s, .18, -.41, .03, .8, .03, '#2f6fb0', { sides: 'flrb' }); } B.box(0, .96, -.41, .5, .035, .035, '#2f6fb0', { sides: 'flrbt' });
  for (const [a, b] of [[-.2, -.3], [.2, -.3], [-.2, .3], [.2, .3]]) B.rod(a, .08, b, .08, .04, 8, '#26282a', { along: 'x', cap: '#5d6265' }); if (load) cartons(B, r, ['c5', 'c2', 'c0'], 0, .21, .03, .5, .62, load);
}
