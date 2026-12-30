// Jungbu market under its roofs: shop fronts with their tables on both sides, and the row of stalls down the middle of the main street.
//   The middle row is real (Jung-gu office, 2019: the stalls in the middle of the arcade were given names) and seen in road view of 2013-04.
import { BAYS } from './jungbu/bays.js';
import { pic, ratio } from './jungbu-art.js';
import { basket, cartons, cartonSide, dice, front, hung, KINDS, priced, round, rows, string, tipped, WARM } from './jungbu-goods.js';
const { atan2, hypot, min, max, floor } = Math;
export const LINE = [[1965.7, -15.9], [1968.6, 35], [1972.6, 100], [1976.7, 170], [1979, 208]];
const CROSS = [46, 94, 138, 184.6], FREE = 5.4; // metres along the street where another one comes in
export const at = (line, s) => { for (let i = 1; ; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], l = hypot(bx - ax, bz - az); if (s <= l || i === line.length - 1) { const t = s / l; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, ux: (bx - ax) / l, uz: (bz - az) / l }; } s -= l; } };
const ROOFTOP = 5.4; // where boards and bulbs hang from

/** every stall and front: { x, z, yaw, w, s, lane, kind, seed, draw(B, far), solid, folk } in the frame of its foot */
export function plan() {
  const out = [];
  for (const lane of ['main', 'side', 'curve']) for (const [s, x, z, nx, nz, w, h, sd, off, booth] of BAYS[lane]) {
    const seed = (x * 7.31 + z * 3.17) % 97 / 97, r = dice(seed < 0 ? seed + 1 : seed), kind = KINDS[floor(r() * KINDS.length)], q = { lane, s, x, z, yaw: atan2(nx, nz), w, h, seed: r(), kind, side: sd, booth };
    // how far the table may come out: 3.4 m from the middle of the main street, 1.75 in the narrow ones
    const room = lane === 'main' ? off - 3.35 : off - 1.75, mouth = lane === 'main' && CROSS.some(c => Math.abs(c - s) < 3.2);
    q.out = mouth ? 0 : min(2.5, room); if (q.out < .55) q.out = 0; out.push(q);
  }
  for (let s = 21, i = 0; s < 216; s += 4.3, i++) { if (CROSS.some(c => Math.abs(c - s) < FREE)) continue; const m = at(LINE, s); out.push({ lane: 'mid', s, i, x: m.x, z: m.z, yaw: atan2(m.uz, -m.ux), w: 3.3, seed: (i * .61803) % 1, kind: KINDS[(i * 5 + 1) % KINDS.length] }); }
  return out;
}
/** collision of a stall: corners x, z in the world and its height */
export function solid(q) {
  const c = Math.cos(q.yaw), n = Math.sin(q.yaw), P = (x, z) => [q.x + c * x + n * z, q.z - n * x + c * z], b = (x0, x1, z0, z1) => [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)];
  if (q.lane === 'mid') return { pts: b(-1.65, 1.65, -.62, .62), top: .9 }; if (!q.out) return null; const [z0, z1] = table(q); return { pts: b(-q.w / 2 + .3, q.w / 2 - .3, z0, z1), top: .8 };
}
const table = q => [max(.12, q.out - (q.out > 1.5 ? 1.35 : .8)), q.out];
/** where its merchant stands: behind the table, or in the gap beside a stall of the middle row */
export function keeper(q) {
  const c = Math.cos(q.yaw), n = Math.sin(q.yaw), P = (x, z) => ({ x: q.x + c * x + n * z, z: q.z - n * x + c * z }); if (q.lane === 'mid') { const back = q.i % 2; return { ...P(2.13, 0), yaw: q.yaw + (back ? Math.PI : 0) }; }
  if (!q.out) return null; const [z0] = table(q); return z0 > .75 ? { ...P((q.seed - .5) * q.w * .5, z0 - .34), yaw: q.yaw } : { ...P(q.w / 2 - .12, q.out - .1), yaw: q.yaw };
}
/** the spot from which a customer buys */
export function counter(q) { const c = Math.cos(q.yaw), n = Math.sin(q.yaw), z = q.lane === 'mid' ? (q.i % 2 ? -1 : 1) * 1.05 : q.out + .45, x = q.lane === 'mid' ? 1.6 : 0; return { x: q.x + c * x + n * z, z: q.z - n * x + c * z }; }

const rope = (B, w, pts) => { for (const x of [-.3, .02, .31]) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], e = .007; B.quad([x * w - e, a[0], a[1]], [x * w + e, a[0], a[1]], [x * w + e, b[0], b[1]], [x * w - e, b[0], b[1]], '#d9d2b8'); } };
const LEGS = ['#2f7d62', '#2f7d62', '#3b6fa3', '#7a6a55'], TARP = ['#3f74b8', '#4f8a5e', '#4a7ec0', '#a8a294'];
function under(B, r, k, w, z, far, deep = .4) { // cartons pushed under the table, their printed sides out
  if (far) return B.face(0, .01, z, w, .42, cartonSide(k.carton[0]), null, WARM); const n = max(2, Math.round(w / .62));
  for (let i = 0; i < n; i++) { const c = r.of(k.carton), h = .36 + r() * .06, x = -w / 2 + (i + .5) * w / n, e = i === 0 ? 'fl' : i === n - 1 ? 'fr' : 'f', q = r() * .05; B.box(x, .01, z - q - deep / 2, w / n * .97, h, deep, cartonSide(c), { front: pic(c), sides: e, light: WARM }); }
}
/** the table of a shop: w wide from z0 to z1, goods in rows behind, tipped cartons and baskets in front */
function bench(B, r, k, w, z0, z1, far) {
  const d = z1 - z0, y = .5, leg = r.of(LEGS), deep = d > 1, zf = deep ? z1 - .46 : z1, back = .5 + d * .28;
  B.part('both').box(0, y - .06, (z0 + z1) / 2, w, .05, d, leg, { sides: far ? 'f' : 'flrt', topHex: '#a3937a' }); if (!far) for (const x of [-w / 2 + .03, w / 2 - .03]) B.box(x, 0, z1 - .04, .045, y, .045, leg, { sides: 'flr' });
  B.part('open'); under(B, r, k, w, z1 - .05, far);
  rows(B, r, k.packs, 0, y + (deep ? .16 : .02), (z0 + zf) / 2, w, zf - z0, back + .12, far);
  if (deep) { const n = Math.round(w / .52); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n, g = r.of(k.loose); if (far && i % 2) continue; if (r() < .62 || far) tipped(B, r, g, r.of(k.carton), x, y, z1 - .22, w / n * (far ? 1.9 : .95), .44, far); else basket(B, r, g, x, y + .03, z1 - .2, .25, far); if (!far && r() < .55) priced(B, r, r.of(k.card), x + .06, y + .3, z1 - .28); } }
  else if (!far) for (let i = 0; i < 3; i++) priced(B, r, r.of(k.card), (i - 1 + (r() - .5) * .5) * w * .3, y + .14, z1 - .12 - r() * d * .4);
  // in the night a cloth lies over what stays out
  const c = r.of(TARP), h = back + .12; B.part('shut').quad([-w / 2, .1, z1 + .03], [w / 2, .1, z1 + .03], [w / 2, y + .16, z1], [-w / 2, y + .16, z1], c, pic('cloth')).quad([-w / 2, y + .16, z1], [w / 2, y + .16, z1], [w / 2, h, z0], [-w / 2, h, z0], c, pic('cloth')).quad([-w / 2, .1, z0], [-w / 2, .1, z1 + .03], [-w / 2, y + .16, z1], [-w / 2, h, z0], c, pic('cloth', 0, 0, .3, 1)).quad([w / 2, .1, z1 + .03], [w / 2, .1, z0], [w / 2, h, z0], [w / 2, y + .16, z1], c, pic('cloth', 0, 0, .3, 1)); if (!far) rope(B, w, [[.1, z1 + .045], [y + .17, z1 + .014], [h + .012, z0]]); B.part('both');
}
export function draw(B, q, y, far) {
  const r = dice(q.seed), k = q.kind; B.at(q.x, y, q.z, q.yaw);
  if (q.lane !== 'mid') {
    front(B, q.w, { board: r.of(k.board), room: 'indried', seed: q.seed, top: 3.08, h: min(1, max(.8, q.w / 4.1)), booth: q.booth, dim: '#a39c90' }, far); if (!q.out) return;
    const [z0, z1] = table(q), w = q.w - .5; bench(B, r, k, w, z0, z1, far); B.part('open'); if (q.seed > .55 && !far) cartons(B, r, k.carton, q.w / 2 - .02, 0, z1 - .35 - r() * .3, .44, .36, 2 + floor(r() * 3));
    if (k.hang) for (let i = 0; i < (far ? 1 : 3); i++) string(B, r, k.hang, -w * .36 + i * .42, 2.2, z1 - .5 - r() * .1, far); B.part('both');
    if (!far) { B.box(0, 2.24, z1 - .55, w, .03, .03, '#8b9092', { sides: 'flrtbu' }); for (const s of [-1, 1]) B.line([s * w * .48, 2.25, z1 - .55], [s * w * .48, 3.1, .3], .02, '#8b9092'); }
    for (const s of far ? [0] : [-.3, .28]) B.bulb(s * w, 1.86 + r() * .12, z1 - .42, 2.25, .042, far);
    if (r() < .5 && q.lane === 'main') hung(B, r.of(k.sign), w * .3, 2.5, z1 - .15, .82, ROOFTOP); else if (r() < .35 && !far) round(B, r.of(['o0', 'o1', 'o2']), -w * .2, 2.75, z1 - .2, .27, ROOFTOP); return;
  }
  // the middle row: goods slope down to both aisles from a ridge, a steel frame with a bar over it
  const w = 3.3, leg = r.of(LEGS), d = .62; B.part('both').box(0, .4, 0, w, .05, d * 2, leg, { sides: 'flrbt', topHex: '#a3937a' }); for (const x of [-w / 2 + .03, w / 2 - .03]) { B.box(x, .45, 0, .05, 1.95, .05, '#8b9092', { sides: 'flrb' }); } B.box(0, 2.36, 0, w, .045, .045, '#8b9092', { sides: 'flrbu' });
  for (const s of [0, 1]) {
    B.at(q.x, y, q.z, q.yaw + s * Math.PI).part('open'); const e = s ? KINDS[(KINDS.indexOf(k) + (q.i % 3 ? 0 : 2)) % KINDS.length] : k; under(B, r, e, w - .1, d - .03, far, d - .06);
    const half = w * (.45 + r() * .15), x0 = -w / 2 + half / 2, rest = w - half, x1 = w / 2 - rest / 2; rows(B, r, e.packs, x0, .46, .32, half - .03, .6, .78, far);
    const n = max(1, Math.round(rest / .5)); for (let i = 0; i < n; i++) { const x = x1 - rest / 2 + (i + .5) * rest / n, g = r.of(e.loose); if (far && i % 2) continue; if (r() < .5) tipped(B, r, g, r.of(e.carton), x, .46, .36, rest / n * (far ? 1.9 : .95), .5, far); else basket(B, r, g, x, .48, .36, .245, far); if (!far && r() < .6) priced(B, r, r.of(e.card), x, .8, .22); }
    if (!far) for (let i = 0; i < 2; i++) priced(B, r, r.of(e.card), x0 + (i - .5 + (r() - .5) * .4) * half * .5, .62, .28 + r() * .2);
    const c = TARP[q.i % 4]; B.part('shut').quad([-w / 2, .08, d + .03], [w / 2, .08, d + .03], [w / 2, .6, d], [-w / 2, .6, d], c, pic('cloth')).quad([-w / 2, .6, d], [w / 2, .6, d], [w / 2, .95, 0], [-w / 2, .95, 0], c, pic('cloth')).quad([-w / 2, .08, -d], [-w / 2, .08, d], [-w / 2, .6, d], [-w / 2, .6, -d], c, pic('cloth', 0, 0, .4, 1)).quad([-w / 2, .6, -d], [-w / 2, .6, d], [-w / 2, .95, .01], [-w / 2, .95, -.01], c, pic('cloth', 0, .5, .4, 1)); if (!far) rope(B, w, [[.08, d + .045], [.61, d + .014], [.962, 0]]);
  }
  B.at(q.x, y, q.z, q.yaw).part('open'); if (q.i % 4 === 3 && !far) { cartons(B, r, k.carton, 2.0, 0, .2, .5, .4, 4); cartons(B, r, [...k.carton, 'c2'], 2.05, 0, -.28, .46, .4, 2); } if (k.hang) for (let i = 0; i < (far ? 2 : 5); i++) string(B, r, k.hang, -w * .34 + i * (far ? 1.2 : .46), 2.35, 0, far); B.part('both');
  for (const s of far ? [0] : [-.34, .02, .36]) B.bulb(s * w, 1.80 + r() * .16, r() * .3 - .15, 2.36, .042, far);
  hung(B, r.of(k.sign), -w * .42, 2.52, 0, .9, ROOFTOP); if (q.i % 3 === 0) round(B, r.of(['o0', 'o1', 'o2']), w * .3, 2.95, 0, .3, ROOFTOP);
}
