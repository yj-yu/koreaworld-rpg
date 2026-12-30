// Pieces of the two markets, made from the pictures of jungbu-art.js: cartons, packs in rows, baskets, strings of dried fish, hanging boards, shop fronts.
// Shapes follow Kakao Map road view (inside Jungbu market 2013-04, Bangsan and the gates 2026-06), looked at only; kinds and amounts are estimates (추정).
import { CARDB, LAMP, PIC, pic, ratio, ROOM, SIGN, WARM } from './jungbu-art.js';
const { min, max, floor, PI } = Math;
export const dice = seed => { let s = (Math.imul(floor(seed * 1e4) + 77, 2654435761) >>> 0) || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; r(); r(); r.of = a => a[floor(r() * a.length)]; return r; };
const CARD = '#c39a66', PALE = '#e9e6dc', side = n => ({ c1: PALE, c3: '#2f6fb0', c4: '#e0bd3e' })[n] || CARD;
const EDGE_OF = { bagpollack: '#cdb789', baganchovy: '#a5a392', bagshrimp: '#b98468', bagsquid: '#b08a6c', bagred: '#8b2f22', bagjwipo: '#c2844f', bagmushroom: '#7d6650', bagkelp: '#3a4032', laver: '#26292a' };
/** one kind of shop: what lies in packs, loose, on strings; its boards and cartons */
export const KINDS = [
  { packs: ['baganchovy', 'bagpollack', 'bagshrimp'], loose: ['anchovy', 'anchovybig', 'shrimps'], hang: null, board: ['j0', 'j1'], sign: ['h0', 'h6'], card: ['p0', 'p2'], carton: ['c0', 'c0', 'c2'], buy: 'anchovy' },
  { packs: ['bagpollack', 'bagpollack', 'bagred'], loose: ['pollackshred', 'squidshred'], hang: 'hwangtae', board: ['j2', 'j6'], sign: ['h1', 'h3'], card: ['p1'], carton: ['c1', 'c2'], buy: 'pollack' },
  { packs: ['bagsquid', 'bagjwipo', 'bagred'], loose: ['squidshred', 'shrimps'], hang: null, board: ['j4', 'j0'], sign: ['h2', 'h3'], card: ['p3', 'p5'], carton: ['c3', 'c3', 'c2'], buy: 'squid' },
  { packs: ['laver', 'laver', 'bagkelp'], loose: ['kelp', 'anchovybig'], hang: null, board: ['j3'], sign: ['h4'], card: ['p4'], carton: ['c4', 'c2'], buy: 'laver' },
  { packs: ['bagmushroom', 'bagred', 'bagpollack'], loose: ['walnut', 'almond', 'jujube', 'pinenut', 'peanut', 'shiitake', 'chillies'], hang: null, board: ['j5', 'j8', 'j9'], sign: ['h5'], card: ['p2', 'p0'], carton: ['c2'], buy: 'shrimp' },
  { packs: ['bagpollack', 'bagjwipo'], loose: ['pollackshred', 'jujube'], hang: 'gulbi', board: ['j7', 'j6'], sign: ['h7'], card: ['p1', 'p4'], carton: ['c1', 'c0'], buy: 'gulbi' },
];

/** packs laid out in rows over a slope of w x d that rises from y to y1 towards the wall: the picture on top of each, a rounded edge along each row */
export function rows(B, r, names, x, y, z, w, d, y1, far) {
  if (far) { const n = max(1, Math.round(w / 1.5)); for (let i = 0; i < n; i++) B.flat(x - w / 2 + (i + .5) * w / n, y + .06, z, w / n * .97, d, '#ffffff', pic(names[i % names.length], 0, 0, 1, .7), WARM, y1 + .06); return; }
  const nz = max(1, Math.round(d / .27)), nx = max(1, Math.round(w / .37)), a = w / nx, b = d / nz, col = []; let name = r.of(names); for (let i = 0; i < nx; i++) { if (r() < .42) name = r.of(names); col.push(name); }
  for (let j = 0; j < nz; j++) {
    const s = (j + .5) / nz, Y = y1 + (y - y1) * s, k = (y1 - y) / nz / 2, z1 = z - d / 2 + (j + 1) * b, z0 = z1 - b * 1.06;
    for (let i = 0, from = 0; i < nx; i++) {
      const t = .055 + r() * .055, X = x - w / 2 + (i + .5) * a + (r() - .5) * .02, h = a * (.46 + r() * .03), e = r() * .03 - .015, f = r() * .03, u = r() < .5 ? pic(col[i]) : pic(col[i], .02, .04, .98, .98);
      B.quad([X - h, Y - k + t, z1 - .02 - f], [X + h, Y - k + t, z1 - .02 - f], [X + h + e, Y + k + t, z0 - f], [X - h + e, Y + k + t, z0 - f], '#ffffff', u, WARM);
      if (i === nx - 1 || col[i + 1] !== col[i]) { const l = x - w / 2 + from * a + .01, q = x - w / 2 + (i + 1) * a - .01; B.quad([l, Y - k - .01, z1 + .012], [q, Y - k - .01, z1 + .012], [q, Y - k + .075, z1 - .022], [l, Y - k + .075, z1 - .022], EDGE_OF[col[i]], null, WARM); from = i + 1; }
    }
  }
}
/** an open carton tipped to the front and heaped with loose goods */
export function tipped(B, r, name, box, x, y, z, w, d, far) {
  if (far) { B.flat(x, y + .2, z, w, d, '#ffffff', pic(name), WARM, y + .34).face(x, y, z + d / 2, w, .2, side(box)); return; }
  const h = .17, back = .13, edge = side(box), u = pic(box, .02, .1, .98, .98);
  B.face(x, y, z + d / 2, w, h, '#ffffff', u, CARDB); { B.quad([x - w / 2, y, z - d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, y + h, z + d / 2], [x - w / 2, y + h + back, z - d / 2], edge).quad([x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y + h + back, z - d / 2], [x + w / 2, y + h, z + d / 2], edge); }
  B.heap(x, y + h - .03, z, w * .97, d * .97, .10 + r() * .06, pic(name), { p: far ? 3 : 5, y1: y + h + back - .03, round: 0, f: far ? null : () => r() });
}
/** a round basket (white rim or bamboo) with a heap */
export function basket(B, r, name, x, y, z, R, far) { if (far) return B.flat(x, y + .2, z, R * 1.8, R * 1.8, '#ffffff', pic(name), WARM); B.rod(x, y, z, R * .8, .12, far ? 6 : 9, r() < .55 ? '#e6e4dc' : '#c9a25c', { r1: R }).heap(x, y + .11, z, R * 1.93, R * 1.93, .10 + r() * .07, pic(name), { p: far ? 3 : 5, f: far ? null : () => r() }); }
/** a price card on a stick */
export function priced(B, r, n, x, y, z, turn = 0) { const w = .19 + r() * .05, h = w * .73, a = (r() - .5) * .5 + turn, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; B.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s - .05], [x - c, y + h, z + s - .05], '#ffffff', pic(n), WARM | CARDB); }
/** dried pollack or gulbi on a yellow cord, hanging from y */
export function string(B, r, kind, x, y, z, far) {
  const n = far ? 3 : kind === 'gulbi' ? 7 : 9, L = kind === 'gulbi' ? .27 : .40, high = kind === 'gulbi' ? .17 : .17, step = (kind === 'gulbi' ? .105 : .085) * (far ? 2.6 : 1), end = y - .12 - n * step;
  B.line([x - .012, end, z + .012], [x, y, z], .016, '#e0b51e').line([x + .03, end + .06, z - .01], [x, y, z], .012, '#e8c22c');
  for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, Y = y - .14 - k * step, t = (r() - .5) * .12, q = (r() - .5) * .10, l = L * (.92 + r() * .16); B.fish(kind, [x - s * l * .42, Y - .02 + t * .3, z + .03 + q], [x + s * l * .58, Y + t * .3 - .05 * r(), z + .03 - q], [0, 1, 0], high * (far ? 1.7 : 1)); }
}
/** a board that hangs across the aisle, seen from both ends */
export function hung(B, n, x, y, z, w, top, turn = false) { const h = w / ratio(n); if (turn) { for (const s of [1, -1]) B.quad([x - s * w / 2, y, z + s * .025], [x + s * w / 2, y, z + s * .025], [x + s * w / 2, y + h, z + s * .025], [x - s * w / 2, y + h, z + s * .025], '#ffffff', pic(n), SIGN | WARM); for (const s of [-.38, .38]) B.line([x + w * s, y + h, z], [x + w * s, top, z], .012, '#77797a'); } else { B.side(x, y, z, w, h, '#ffffff', pic(n), SIGN | WARM, .05); for (const s of [-.38, .38]) B.line([x - .006, y + h, z + w * s], [x + .006, top, z + w * s], .014, '#77797a'); } }
/** round lit sign that faces both ways along the aisle */
export function round(B, n, x, y, z, R, top) { const [u0, v0, u1, v1] = pic(n), m = 12; for (const s of [1, -1]) for (let k = 0; k < m; k += 2) { const p = q => { const t = q / m * 2 * PI; return [x + s * .05, y + R * Math.cos(t), z - s * R * Math.sin(t)]; }; B.quadUv([x + s * .05, y, z], p(k), p(k + 1), p(k + 2), q => [u0 + (u1 - u0) * (.5 - (q[2] - z) / R / 2 * s * .94), v0 + (v1 - v0) * (.5 + (q[1] - y) / R / 2 * .94)], SIGN | WARM); } B.rod(x, y, z, R, .1, 12, '#c9cccc', { along: 'x' }).line([x, y + R, z], [x, top, z], .016, '#77797a'); }
/** a stack of cartons, n high */
export function cartons(B, r, names, x, y, z, w, d, n, turn = 0) { for (let k = 0; k < n; k++) { const h = w * .62 * (.9 + r() * .15); const X = x + (r() - .5) * .04, Z = z + (r() - .5) * .04, e = w * (.96 + r() * .06) / 2; B.box(X, y, Z, e * 2, h, d, r.of([CARD, '#b98c58', '#c8a273']), { front: pic(r.of(names)), sides: 'flrt' }).quad([X + e, y, Z - d / 2], [X - e, y, Z - d / 2], [X - e, y + h, Z - d / 2], [X + e, y + h, Z - d / 2], '#ffffff', pic(r.of(names))); y += h + .004; } return y; }

/** One shop front on a house wall, in the frame of the wall: x along it, z out, foot at 0. w: width.
 *  o: { board, room, awning, up, seed, top: height of the board's foot, h: its height, dim } */
export function front(B, w, o, far) {
  const y = o.top ?? 3.1, H = o.h ?? .72, W = w - .06, r = dice(o.seed), frame = r.of(['#7d8386', '#a9adae', '#5c5248', '#8b9094']);
  B.part('both').box(0, y, .27, W, H, .54, '#8f9496', { front: pic(o.board), sides: far ? 'f' : 'flrtu', light: SIGN });
  B.part('open').face(0, .02, .13, W - .12, y - .04, o.dim || '#b9b4aa', pic(o.room, r() * .05, 0, .95 + r() * .05, .97), ROOM);
  B.part('shut').face(0, .02, .13, W - .12, y - .04, r.of(['#ffffff', '#d5dbe2', '#c9d6c9', '#e3dccb']), pic('shut'));
  B.part('both'); for (const s of [-1, 1]) B.box(s * (W / 2 - .05), 0, .1, .1, y, .2, frame, { sides: far ? 'f' : s < 0 ? 'fr' : 'fl' });
  if (o.booth) for (const s of [-1, 1]) B.box(s * (W / 2 + .01), 0, -.22, .05, y + H, .5, '#8b8d8a', { sides: far ? 'lr' : 'lrt' });
  if (!far && o.doors) for (const x of [-.18, .17]) B.part('open').box(x * W, 0, .17, .045, y - .1, .04, frame, { sides: 'flr' });
  B.part('both');
}
export function awning(B, n, w, y, z0, z1, drop, open = true) {
  if (!open) { B.box(0, y - .1, z0 + .1, w, .16, .16, '#9a9c9a', { sides: 'flru' }); return; }
  const v = pic(n, 0, .24, 1, 1), e = pic(n, 0, 0, 1, .24); B.quad([-w / 2, y - drop, z1], [w / 2, y - drop, z1], [w / 2, y, z0], [-w / 2, y, z0], '#ffffff', v).quad([-w / 2, y - drop - .2, z1 + .015], [w / 2, y - drop - .2, z1 + .015], [w / 2, y - drop, z1], [-w / 2, y - drop, z1], '#ffffff', e);
  for (const s of [-1, 1]) B.line([s * w * .47, y - .5, .1], [s * w * .47, y - drop, z1 - .05], .03, '#8d9091');
}
export { side as cartonSide, LAMP, PIC, ROOM, SIGN, WARM };
