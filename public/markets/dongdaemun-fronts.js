// Shop fronts of the fabric market and the shoe arcade, as they stand in the road view of June and July 2026: what is behind the glass, shutters, awnings, pillars and the real signs over them.
import { shade } from './dongdaemun-art.js';
import { awning, cartons, bolt, pick, CLOTHS } from './dongdaemun-things.js';
const { round, max, min, floor } = Math;
/** the open front of a shop between x - w/2 and x + w/2, '' for a part behind a dark shutter: goods to the ceiling, a table with trays or folded cloth, bolts that lean on it */
export function front(B, r, x, w, h, kinds, z = .06, steel = '#6b7180') {
  B.face(x, 0, z, w, h, '#171513'); const n = max(1, round(w / 1.7)), e = w / n; for (let k = 0; k < n; k++) { const t = kinds[k % kinds.length], hang = t === 'swatch' || t === 'drapes'; if (!t) { B.face(x - w / 2 + e * (k + .5), 0, z + .02, e - .05, h, steel, B.pic('shutter')); continue; } B.wall(t, x - w / 2 + e * (k + .5), hang ? .62 : .08, z + .02, e - .05, min(h - .1 - (hang ? .54 : 0), 2.5), r(), '#d2cdc4'); if (hang) B.wall('bolts', x - w / 2 + e * (k + .5), .04, z + .03, e - .05, .56, r()); }
  for (const s of [-1, 1]) B.box(x + s * w / 2, 0, z + .04, .08, h, .1, '#9ba0a3', { sides: 'flr' }); B.box(x, h - .06, z + .04, w, .08, .1, '#9ba0a3', { sides: 'fu' });
  for (let k = -1; k < 2; k += 2) B.box(x + k * w * .22, h - .12, z + .3, min(.9, w * .4), .04, .1, '#fffdf4', { sides: 'flrbu', glow: true });
}
export function table(B, r, x, w, z0, z1, h, beads) {
  B.box(x, 0, (z0 + z1) / 2, w, h, z1 - z0, '#e9e5da', { sides: 'lr' }).wall('cartons', x, 0, z1, w, h - .08, r(), '#cfc6b8').box(x, h - .08, (z0 + z1) / 2, w + .04, .08, z1 - z0 + .04, '#d9d3c4'); if (beads) B.heap('beads', x, w, z0, h + .12, z1, h + .01, r());
  else for (let k = 0, n = max(1, round(w / .55)); k < n; k++) { let y = h; const m = 3 + floor(r() * 5), c = pick(r, CLOTHS); for (let e = 0; e < m; e++) { const t = .045 + r() * .03; B.box(x - w / 2 + w * (k + .5) / n + (r() - .5) * .03, y, (z0 + z1) / 2, w / n - .05, t - .006, z1 - z0 - .06, shade(r() < .5 ? c : pick(r, CLOTHS), .9 + r() * .2)); y += t; } }
}
/** A front of glass in frames, goods dim behind it, a door with a handle, sheets of paper on the panes. door: share of the width where it is, null for none */
export function glass(B, r, x, w, h, goods, { frame = '#9aa0a3', door = .5, paper = .5, back = '#8d887f' } = {}) {
  const bare = !goods.some(Boolean); B.face(x, 0, .05, w, h, bare ? '#46525a' : '#16181a'); if (bare) { B.face(x, .16, .055, w, .5, '#2f3a40').box(x + w * .12, .16, .07, w * .4, .95, .03, '#b9a88c', { sides: 'ft' }).face(x - w * .2, 1, .057, w * .3, 1.1, '#6f7d84').face(x + w * .28, 1.5, .057, w * .22, .7, '#c9d2d4'); } const n = max(1, round(w / 1.8)); for (let k = 0; k < n; k++) { const t = goods[k % goods.length]; if (t) B.wall(t, x - w / 2 + w * (k + .5) / n, .3, .065, w / n - .04, min(h - .75, 2.1), r(), back); }
  B.box(x, h - .34, .2, w * .84, .035, .08, '#fffdf4', { sides: 'fu', glow: true }); const m = max(2, round(w / 1.05)), e = w / m, d = door === null ? -1 : min(m - 1, floor(door * m));
  for (let k = 0; k <= m; k++) B.box(x - w / 2 + e * k, 0, .13, .055, h, .1, frame, { sides: 'flr' }); for (const y of [0, h - .56, h - .05]) B.box(x, y, .13, w, y ? .05 : .16, .1, frame, { sides: 'ftu' });
  for (let k = 0; k < m; k++) {
    const c = x - w / 2 + e * (k + .5); B.quad([c - e / 2 + .03, h - .5, .1], [c + e / 2 - .03, h - .5, .1], [c + e / 2 - .03, h - .06, .1], [c - e / 2 + .03, h - .06, .1], '#3c4a54');
    if (k === d) { for (const s of [-1, 1]) B.box(c + s * (e / 2 - .09), .1, .17, .05, h - .68, .05, '#c3c7c9', { sides: 'flr' }); B.box(c + e / 2 - .2, .95, .2, .03, .42, .03, '#d9dcdd', { sides: 'flr' }); B.box(c, .02, .75, e * .9, .02, .7, '#4a4d4c', { sides: 'flrt' }); }
    else if (r() < paper) { const q = .22 + r() * .2, y = .9 + r() * .7, a = (r() - .5) * (e - q - .1); B.face(c + a, y, .108, q, q * 1.35, pick(r, ['#f3f1ea', '#e8e4d8', '#f0e2a0', '#e9eef2'])); B.face(c + a, y + q * 1.02, .11, q * .72, q * .14, pick(r, ['#c23b34', '#2f5f9a', '#2a2a2e'])); B.face(c + a, y + q * .6, .11, q * .6, q * .06, '#6a6a6e'); B.face(c + a, y + q * .4, .11, q * .6, q * .06, '#6a6a6e'); }
  }
}
/** steel shutters side by side, one of them half up now and then */
export function shutters(B, r, x, w, h, hex = '#e3e6e6', half = false) { const n = max(1, round(w / 2.5)); for (let k = 0; k < n; k++) { const c = x - w / 2 + w * (k + .5) / n, up = half && k === 0 ? 1.5 : 0; if (up) B.face(c, 0, .05, w / n, up, '#17181a').wall('cartons', c, .04, .056, w / n - .2, 1.1, r(), '#a59a88'); B.face(c, up, .07, w / n - .05, h - up, hex, B.pic('shutter', 0, up / h, 1, 1)); B.box(c + w / n / 2, 0, .09, .07, h, .1, '#b9bdbe', { sides: 'flr' }); } B.box(x, h - .28, .16, w, .28, .24, shade(hex, .9), { sides: 'flrtu' }); }
/** the grey stone pillar between two shops of the south side, with a round lamp on top */
export function pillar(B, x, w = .74, lamp = true) { B.box(x, 0, .22, w, 3.72, .44, '#8f9593').box(x, 3.72, .24, w + .2, .14, .56, '#a3a8a5', { sides: 'flrtu' }); for (const y of [1.2, 2.5]) B.box(x, y, .225, w + .01, .012, .445, '#6f7573', { sides: 'flr' }); if (lamp) { B.box(x, 3.86, .24, .16, .28, .16, '#24262a').rod([x, 4.14, .24], [x, 4.42, .3], .014, .014, 4, '#24262a').rod([x, 4.42, .32], [x, 4.6, .34], .1, .16, 8, '#f4f1e2', null, null, true).rod([x, 4.6, .34], [x, 4.72, .35], .16, .06, 8, '#f4f1e2', '#f4f1e2', null, true); } }
const SIDE = { mg: '#8fa4bd', dental: '#77756a', sena: '#8a6a6a', yeongchang: '#6a7f72', hibest: '#4f7f6a', tk: '#a5a392', money: '#6a6a70' };
/** a real sign in its real size (k: pressed a little when the wall is shorter), on a box that covers what the map has there */
export function hangSign(B, n, x, y, k = 1, out = .34, deep = .09) {
  const [w, h] = B.size(n).map(v => v * k); if (!B.flat1(n)) return B.cut(n, x - w / 2, y, out, h, .06, SIDE[n] || '#5d5c58');
  B.box(x, y - .02, out / 2, w - .02, h + .04, out, '#6f7476', { sides: 'lrtu' }); B.board(n, x, y, out, w, { deep, h, hex: '#b4b7b6' }); for (const e of [-.4, .4]) B.box(x + e * w, y + h + .02, out - .02, .05, .05, .14, '#5f5a54', { sides: 'flrt' });
}
/** cages of small birds, one on another, and tanks */
export function cages(B, r, x, w, z = .5) { const n = max(2, round(w / .52)); for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) { if (r() < .16) continue; const c = x - w / 2 + w * (k + .5) / n, y = .3 + j * .5, e = .21, s = '#c9ced0'; B.box(c, y, z, e * 2, .04, .36, '#3f6fa8', { sides: 'flrt' }); for (let a = -3; a <= 3; a++) B.box(c + a * e / 3, y + .04, z + .18, .008, .38, .008, s, { sides: 'f' }); B.box(c, y + .42, z, e * 2, .02, .36, s, { sides: 'flrt' }); for (let b = 0; b < 2; b++) { const h = pick(r, ['#e8c92c', '#5fae4a', '#4a8fc8', '#f0efe8', '#d8643a']), bx = c + (r() - .5) * .22, by = y + .13 + b * .13; B.rod([bx, by, z], [bx + .015, by + .1, z + .01], .035, .02, 5, h, h).box(bx + .02, by + .09, z + .035, .035, .035, .035, h, { sides: 'flrt' }); } } B.box(x, 0, z, w, .28, .4, '#8f7a5c'); }
/** One shop of a row: { s sign, y its lower edge, k size, f kind of front, g goods, aw [cloth, top, reach, fall], hh height of the front, more [[sign, dx, y]] } round the last at(), w metres wide */
export function shop(B, r, w, q) {
  const h = q.hh || 2.8, g = q.g || ['cartons']; B.part('both');
  if (q.f === 'glass') { B.part('open'); glass(B, r, 0, w - .06, h, g, q); B.part('shut'); shutters(B, r, 0, w - .06, h, q.steel || '#d5d8d6'); }
  else if (q.f === 'pane') glass(B, r, 0, w - .06, h, g, q);
  else if (q.f === 'open') { B.part('open'); front(B, r, 0, w - .1, h, g); B.part('shut'); shutters(B, r, 0, w - .06, h, q.steel || '#c3d0da'); }
  else if (q.f === 'shut') shutters(B, r, 0, w - .06, h, q.steel, q.half);
  else if (q.f === 'wall') { B.box(0, 0, .1, w, q.top || h, .2, q.hex || '#d9dcdc', { sides: 'flrt' }); for (let k = 1; k * 1.6 < w; k++) B.box(-w / 2 + k * 1.6, 0, .203, .012, q.top || h, .004, shade(q.hex || '#d9dcdc', .82), { sides: 'f' }); }
  B.part('both'); if (q.box) B.box(0, h - .02, .24, w - .1, q.box, .46, '#26272a', { sides: 'flrtu' }); // a dark roller box over the glass
  if (q.s) hangSign(B, q.s, q.dx || 0, q.y, q.k || min(1.12, (w - .03) / B.size(q.s)[0]), q.out); for (const [n, dx, y, k = 1, out] of q.more || []) hangSign(B, n, dx, y, k, out);
  if (q.aw) awning(B, 0, w - .06, q.aw[1], q.aw[2], q.aw[0], q.aw[3] ?? .4, q.aw[4] ?? .22);
}
