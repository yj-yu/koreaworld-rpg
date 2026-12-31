// Pieces of the two markets, made from the pictures of jungbu-art.js: cartons, packs in rows, baskets, strings of dried fish, shop fronts.
// Shapes follow Kakao Map road view (inside Jungbu market 2013-04, Bangsan and the gates 2026-06), looked at only; kinds and amounts are estimates (추정).
import { CARDB, LAMP, PIC, pic, ROOM, SIGN, WARM } from './jungbu-art.js';
const { min, max, floor, PI } = Math;
export const dice = seed => { let s = (Math.imul(floor(seed * 1e4) + 77, 2654435761) >>> 0) || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; r(); r(); r.of = a => a[floor(r() * a.length)]; return r; };
const CARD = '#c39a66', PALE = '#e9e6dc', side = n => ({ c1: PALE, c3: '#2f6fb0', c4: '#e0bd3e' })[n] || CARD;
const EDGE_OF = { bagpollack: '#cdb789', baganchovy: '#a5a392', bagshrimp: '#b98468', bagsquid: '#b08a6c', bagred: '#8b2f22', bagjwipo: '#c2844f', bagmushroom: '#7d6650', bagkelp: '#3a4032', laver: '#26292a' };
/** one kind of shop: what lies in packs, loose, on strings; its cartons */
export const KINDS = [
  { packs: ['baganchovy', 'bagpollack', 'bagshrimp'], loose: ['anchovy', 'anchovybig', 'shrimps'], hang: null, card: ['p0', 'p2'], carton: ['c0', 'c2', 'c2'], buy: 'anchovy' },
  { packs: ['bagpollack', 'bagpollack', 'bagred'], loose: ['pollackshred', 'squidshred'], hang: 'hwangtae', card: ['p1'], carton: ['c1', 'c2'], buy: 'pollack' },
  { packs: ['bagsquid', 'bagjwipo', 'bagred'], loose: ['squidshred', 'shrimps'], hang: null, card: ['p3', 'p5'], carton: ['c3', 'c2', 'c2'], buy: 'squid' },
  { packs: ['laver', 'laver', 'bagkelp'], loose: ['kelp', 'anchovybig'], hang: null, card: ['p4'], carton: ['c4', 'c2'], buy: 'laver' },
  { packs: ['bagmushroom', 'bagred', 'bagpollack'], loose: ['walnut', 'almond', 'jujube', 'pinenut', 'peanut', 'shiitake', 'chillies'], hang: null, card: ['p2', 'p0'], carton: ['c2'], buy: 'shrimp' },
  { packs: ['bagpollack', 'bagjwipo'], loose: ['pollackshred', 'jujube'], hang: 'gulbi', card: ['p1', 'p4'], carton: ['c1', 'c0'], buy: 'gulbi' },
  // salted seafood in steel pans: only in the middle row, where it is most of what is sold (Kyunghyang weekly, June 2022)
  { pans: ['roe', 'changnan', 'saeujeot', 'myeolchijeot'], card: ['p6', 'p7'], carton: ['c2'], hang: null, buy: 'roe' },
];
export const DRY = KINDS.length - 1; // the kinds of the shops

/** packs laid out in rows over a slope of w x d that rises from y to y1 towards the wall: the picture on top of each, a rounded edge along each row */
export function rows(B, r, names, x, y, z, w, d, y1, far) {
  if (far) { const n = max(1, Math.round(w / 1.5)); for (let i = 0; i < n; i++) B.flat(x - w / 2 + (i + .5) * w / n, y + .06, z, w / n * .97, d, '#ffffff', pic(names[i % names.length], 0, 0, 1, .7), WARM, y1 + .06); return; }
  const nz = max(1, Math.round(d / .27)), nx = max(1, Math.round(w / .37)), a = w / nx, b = d / nz, col = []; let name = r.of(names); for (let i = 0; i < nx; i++) { if (r() < .42) name = r.of(names); col.push(name); }
  for (let j = 0; j < nz; j++) {
    const s = (j + .5) / nz, Y = y1 + (y - y1) * s, k = (y1 - y) / nz / 2, z1 = z - d / 2 + (j + 1) * b, z0 = z1 - b * 1.06;
    for (let i = 0, from = 0; i < nx; i++) {
      const t = .055 + r() * .055, X = x - w / 2 + (i + .5) * a + (r() - .5) * .02, h = a * (.46 + r() * .03), e = r() * .03 - .015, f = r() * .03, u = r() < .25 || col[i] === 'laver' ? pic(col[i]) : r() < .5 ? pic(col[i], .02, .02, .98, .62) : pic(col[i], .98, .02, .02, .62); // most bags carry no label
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
/** an open sack standing on the ground, its mouth rolled down round the heap */
export function sack(B, r, name, x, y, z, R, h, far) {
  const c = r.of(['#e9e4d2', '#dfe6e2', '#4f8f63', '#e4d6b4', '#ece9df', '#3f78a8']), m = far ? 5 : 7; B.rod(x, y, z, R * .93, h, m, c, { r1: R * 1.02 }).rod(x, y + h - .05, z, R * 1.12, .06, m, c, { r1: R * 1.04 }); B.heap(x, y + h - .015, z, R * 2, R * 2, .07 + r() * .07, pic(name), { p: far ? 3 : 5, f: far ? null : () => r() });
}
/** a round basket (white rim or bamboo) with a heap */
export function basket(B, r, name, x, y, z, R, far) { if (far) return B.flat(x, y + .2, z, R * 1.8, R * 1.8, '#ffffff', pic(name), WARM); B.rod(x, y, z, R * .8, .12, far ? 6 : 9, r() < .55 ? '#e6e4dc' : '#c9a25c', { r1: R }).heap(x, y + .11, z, R * 1.93, R * 1.93, .10 + r() * .07, pic(name), { p: far ? 3 : 5, f: far ? null : () => r() }); }
/** a price card on a stick */
export function priced(B, r, n, x, y, z, turn = 0) { const w = .19 + r() * .05, h = w * .73, a = (r() - .5) * .5 + turn, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2; B.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s - .05], [x - c, y + h, z + s - .05], '#ffffff', pic(n), WARM | CARDB); }
/** dried pollack on a yellow cord, hanging from y */
export function string(B, r, kind, x, y, z, far) {
  const n = far ? 3 : 9, step = .085 * (far ? 2.6 : 1), end = y - .12 - n * step;
  B.line([x - .012, end, z + .012], [x, y, z], .016, '#e0b51e').line([x + .03, end + .06, z - .01], [x, y, z], .012, '#e8c22c');
  for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, Y = y - .14 - k * step, t = (r() - .5) * .12, q = (r() - .5) * .10, l = .4 * (.92 + r() * .16); B.fish(kind, [x - s * l * .42, Y - .02 + t * .3, z + .03 + q], [x + s * l * .58, Y + t * .3 - .05 * r(), z + .03 - q], [0, 1, 0], .17 * (far ? 1.7 : 1)); }
}
/** a row of net bags with five gulbi each, tied to a bar at y over w metres, seen from both sides */
export function nets(B, r, x, y, z, w, far) {
  const n = max(2, floor(w / .25)); for (let i = 0; i < n; i++) { if (far && i % 2) continue; const X = x - w / 2 + (i + .5) * w / n, l = .70 + r() * .06, e = (r() - .5) * .05, t = (r() - .5) * .10; B.fish('gulbi', [X, y + .01, z], [X + e, y - l, z + t], [1, 0, t], .25 * (far ? 1.6 : 1)); }
}
/** steel pans of salted seafood in rows over a slope of w x d that rises from y to y1 */
export function pans(B, r, names, x, y, z, w, d, y1, far) {
  const m = far ? 1 : 2, n = far ? 3 : max(2, Math.round(w / .42)), a = w / n, b = d / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const s0 = j / m, s1 = (j + 1) / m, X = x - w / 2 + (i + .5) * a, Z = z - d / 2 + (j + .5) * b, h1 = y1 + (y - y1) * s1, h0 = y1 + (y - y1) * s0, t = pic(names[(i + j * 2 + floor(r() * 1.3)) % names.length]); if (far) { B.flat(X, h1 + .05, Z, a * .96, b, '#ffffff', t, WARM, h0 + .05); continue; }
    B.flat(X, h1 + .045, Z, a * .97, b * .97, '#b3b9bb', null, WARM, h0 + .045).flat(X, h1 + .052, Z, a * .89, b * .87, '#e6e6e6', t, WARM, h0 + .052).face(X, h1 - .03, Z + b * .485, a * .97, .075, '#b4babc', null, WARM).heap(X, h1 + .05, Z, a * .86, b * .84, .035 + r() * .035, t, { p: 4, y1: h0 + .05, round: 0, f: () => r() });
  }
}
export function cartons(B, r, names, x, y, z, w, d, n, turn = 0) { for (let k = 0; k < n; k++) { const h = w * .62 * (.9 + r() * .15); const X = x + (r() - .5) * .04, Z = z + (r() - .5) * .04, e = w * (.96 + r() * .06) / 2; B.box(X, y, Z, e * 2, h, d, r.of([CARD, '#b98c58', '#c8a273']), { front: pic(r.of(names)), sides: 'flrt' }).quad([X + e, y, Z - d / 2], [X - e, y, Z - d / 2], [X - e, y + h, Z - d / 2], [X + e, y + h, Z - d / 2], '#ffffff', pic(r.of(names))); y += h + .004; } return y; }

/** What stands for the boards of a front (jungbu-signs.js, drawn sharp by boards() near the player): plain plates in their colours, and the arms of those that hang. foot: height of the boards */
export function plates(B, w, list, foot, far) {
  for (const s of list) {
    const c = Array.isArray(s.bg) ? s.bg[1] : s.bg; if (s.hang) { const x = s.u || 0, z = s.o ?? 1.1, y = s.v ?? 2.75; if (!s.round) B.side(x, y + .01, z, s.w - .02, s.h - .02, c, null, 0, .06); if (!far) for (const e of z < .75 ? [.2, .8] : [1.02]) B.box(x, y + s.h * e, z / 2 + s.w * .3, .035, .035, z + s.w * .6, '#6f7478', { sides: 'lrtu' }); }
    else if (!s.bare) { const W = min(s.w, w - .08), r = (w - W) / 2, d = (s.d || .1) - .02; B.box(max(-r, min(r, s.u || 0)), foot + (s.v || 0) + .01, WALL + d / 2, W - .03, s.h - .02, d, c, { sides: 'f' }); }
  }
}
export const WALL = .2; // the plane of the plastered strip over the shops, metres out from the house
const FRAME = ['#a9adae', '#8b9094', '#c9cdcd', '#6a5a4a'], PLASTER = ['#cfc6b0', '#d8d2c2', '#b9b4a6', '#c4b795', '#d6d3cb', '#a8a294'];
const SHUT = [['#d8d5cc'], ['#cfd6dc'], ['#ddcfc4', '#b8566a', '#2f3d6a'], ['#d8d2b8', '#c98a3a'], ['#b9c4b8']];
/** One shop front on a house wall, in the frame of the wall: x along it, z out, foot at 0. w: width.
 *  o: { room, how: 'open' | 'glass' | 'half' | 'shut' | 'cloth', seed, top: height of the opening, up: height of the strip over it, dim } */
export function front(B, w, o, far) {
  const y = o.top ?? 2.62, W = w - .06, r = dice(o.seed), frame = r.of(FRAME), how = o.how || 'open', up = o.up ?? 1.2, tall = up > .6, wall = r(), sides = far ? 'f' : 'flrtu';
  B.part('both').box(0, y, WALL / 2, w, up, WALL, r.of(PLASTER), wall < .3 && tall && !o.plain ? { front: pic('brick'), sides, light: WARM } : { sides, light: o.plain ? 0 : WARM });
  if (how === 'shut') { const c = r.of(SHUT); B.face(0, .02, .13, W - .12, y - .04, c[0], pic('shut')); c.slice(1).forEach((q, i) => B.face(0, .9 + i * .55, .135, W - .14, .16, q, pic('shut', 0, 0, 1, .09))); }
  else {
    B.part('open').face(0, .02, .12, W - .12, y - .04, o.dim || '#b9b4aa', pic(o.room, r() * .05, 0, .95 + r() * .05, .97), ROOM); const c = r.of(SHUT); B.part('shut').face(0, .02, .13, W - .12, y - .04, c[0], pic('shut'));
    if (!far) c.slice(1).forEach((q, i) => B.face(0, .9 + i * .55, .135, W - .14, .16, q, pic('shut', 0, 0, 1, .09)));
    B.part('open'); const bar = (x, y0, y1, t = .05) => B.box(x, y0, .16, t, y1 - y0, .05, frame, { sides: far ? 'f' : 'flr' }), rail = (y0, t = .05, a = -W / 2, b = W / 2) => B.box((a + b) / 2, y0, .16, b - a, t, .05, frame, { sides: far ? 'f' : 'ftu' });
    if (how !== 'open') { // sliding doors of aluminium with lights over them; one leaf stands open
      const n = max(3, Math.round(W / 1.05)), a = W / n, gap = 1 + Math.floor(r() * (n - 2)); rail(2.02, .06); if (!far) for (let i = 1; i < n; i++) if (i !== gap && i !== gap + 1 || r() < .5) bar(-W / 2 + i * a, .02, y, .055);
      for (let i = 0; i < n; i++) { if (i === gap) continue; const x = -W / 2 + (i + .5) * a; if (how === 'half') B.box(x, .02, .17, a, .78, .07, r() < .5 ? '#c9c4b6' : '#9aa0a2', { sides: 'ft' }); else B.box(x, .02, .16, a - .05, .32, .04, frame, { sides: 'f' }); if (far) continue;
        const k = r(); if (k < .4) { const h = .2 + r() * .22; B.face(x + (r() - .5) * .3, 1.2 + r() * .4, .19, h * .75, h, r.of(['#f3f1e8', '#f0dc58', '#f4f4f2', '#e7e2d2'])); } else if (k < .55) B.face(x, .84, .125, a * .9, .7, '#c9c6bd', pic('cloth')); }
    } else if (!far && r() < .5) { bar(-W * .5 + .3 + r() * .4, .02, y); rail(y - .14, .1); }
  }
  B.part('both'); for (const s of [-1, 1]) B.box(s * (W / 2 - .02), 0, .1, .12, y, .2, r() < .5 ? frame : '#b9b4a6', { sides: far ? 'f' : s < 0 ? 'fr' : 'fl' });
  if (!far) { if (r() < .45) B.box((r() - .5) * W * .7, y - .17, WALL + .1, W * .5, .16, .2, '#a5a8a6', { sides: 'flru' }); const x = (r() - .5) * W * .8; B.line([x, y, WALL + .006], [x + (r() - .5) * .5, y + up, WALL + .006], .018, '#3b3d3f').line([-W / 2, y + up - .1 - r() * .2, WALL + .008], [W / 2, y + up - .1 - r() * .2, WALL + .008], .022, '#4a4c4e'); }
  if (o.booth) for (const s of [-1, 1]) B.box(s * (W / 2 + .01), 0, -.22, .05, y + up, .5, '#8b8d8a', { sides: far ? 'lr' : 'lrt' });
}
export function awning(B, n, w, y, z0, z1, drop, open = true, hex = '#ffffff') {
  if (!open) { B.box(0, y - .1, z0 + .1, w, .16, .16, '#9a9c9a', { sides: 'flru' }); return; }
  const v = pic(n, 0, .24, 1, 1), e = pic(n, 0, 0, 1, .24); B.quad([-w / 2, y - drop, z1], [w / 2, y - drop, z1], [w / 2, y, z0], [-w / 2, y, z0], hex, v).quad([-w / 2, y - drop - .2, z1 + .015], [w / 2, y - drop - .2, z1 + .015], [w / 2, y - drop, z1], [-w / 2, y - drop, z1], hex, e);
  for (const s of [-1, 1]) B.line([s * w * .47, y - .5, .1], [s * w * .47, y - drop, z1 - .05], .03, '#8d9091');
}
export { side as cartonSide, LAMP, PIC, ROOM, SIGN, WARM };
