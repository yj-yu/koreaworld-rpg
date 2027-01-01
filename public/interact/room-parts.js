// Furniture and equipment shared by the rooms of public places (bank, clinic, laundry): seats, desks, screens, doors, plants.
// Everything is built in its own frame: a to the right, y up, b forward, so one part serves any wall.
import { words } from './room-goods.js';
import { F, ramp } from './room-kit.js';
const { PI, sin, cos, abs, min, max, round, floor } = Math;
export const CHROME = '#c9ced3', DARK = '#24262a', WHITE = '#f1f2f0';

// A corner of the room with its own axes. yaw: where the front of the thing looks. up: height of its zero.
export function local(K, x, z, yaw = 0, up = 0) {
  const cs = cos(yaw), sn = sin(yaw), P = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs], turn = abs(sn) > .7;
  const L = {
    K, yaw, P,
    box(a, y, b, w, h, d, col, tag, o = {}) { const [p, q] = P(a, b); K.box(p, y + up, q, w, h, d, col, tag, { ...o, ry: yaw + (o.ry || 0) }); },
    cyl(a, y, b, r, h, col, tag, o = {}) { const [p, q] = P(a, b); K.cyl(p, y + up, q, r, h, col, tag, { ...o, ry: yaw + (o.ry || 0) }); },
    lathe(a, y, b, prof, col, tag, o = {}) { const [p, q] = P(a, b); K.lathe(p, y + up, q, prof, col, tag, { ...o, ry: yaw + (o.ry || 0) }); },
    tube(pts, r, col, tag, seg) { K.tube(pts.map(([a, y, b]) => { const [p, q] = P(a, b); return [p, y + up, q]; }), r, col, tag, seg); },
    sheet(f, nu, nv, col, tag, o) { K.sheet((u, v) => { const [a, y, b] = f(u, v), [p, q] = P(a, b); return [p, y + up, q]; }, nu, nv, col, tag, o); },
    mesh(m, a, y, b, o = {}) { const [p, q] = P(a, b); K.mesh(m, p, y + up, q, { ...o, ry: yaw + (o.ry || 0) }); },
    print(a, y, b, w, h, cell, o = {}) { const [p, q] = P(a, b); K.print(p, y + up, q, w, h, yaw + (o.yaw || 0), cell, o); },
    wheel(a, y, b, size, cell, way, speed) { const [p, q] = P(a, b); K.wheel(p, y + up, q, size, yaw, cell, way, speed); },
    glow(a, y, b, w, h, d, col, power = 0, o) { const [p, q] = P(a, b); K.glow(p, y + up, q, turn ? d : w, h, turn ? w : d, col, power, o); },
    glass(a, y, b, w, h, o = {}) { const [p, q] = P(a, b); K.glass(p, y + up, q, w, h, yaw + (o.yaw || 0), o.rx || 0); },
    milky(a, y, b, w, h, ry = 0) { for (const f of [0, PI]) L.print(a + sin(ry + f) * .002, y, b + cos(ry + f) * .002, w, h, [0, 0, 1, 1], { yaw: ry + f, tag: 'gloss', col: '#dbe7ea' }); },   // frosted, so nothing shows through
    area(a0, b0, a1, b1) { const [p, q] = P(a0, b0), [r, s] = P(a1, b1); return [min(p, r), min(q, s), max(p, r), max(q, s)]; },
  };
  return L;
}

// ---- building
// A wall inside the room, 10 cm thick. along 'x': at z, from x a to b; along 'z': at x. y0 above a door.
export function partition(K, solid, along, at, a, b, { y0 = 0, y1 = K.H, col, t = .1, cap = col } = {}) {
  const h = t / 2; if (along === 'x') { K.wall(a, b, y0, y1, at + h, 0, 'wall', col); K.wall(-b, -a, y0, y1, -(at - h), PI, 'wall', col); } else { K.wall(-b, -a, y0, y1, at + h, PI / 2, 'wall', col); K.wall(a, b, y0, y1, -(at - h), -PI / 2, 'wall', col); }
  const box = along === 'x' ? [a, at - h, b, at + h] : [at - h, a, at + h, b]; K.shadow(box[0], y0, box[1], box[2], y1, box[3]);
  for (const e of [a, b]) along === 'x' ? K.box(e, (y0 + y1) / 2, at, .012, y1 - y0, t, cap, '', { cast: false, bevel: 0 }) : K.box(at, (y0 + y1) / 2, e, t, y1 - y0, .012, cap, '', { cast: false, bevel: 0 });
  if (y0 > 0) { K.box(...(along === 'x' ? [(a + b) / 2, y0, at, b - a, .012, t] : [at, y0, (a + b) / 2, t, .012, b - a]), cap, '', { cast: false, bevel: 0 }); return; }
  for (const s of [-1, 1]) K.box(...(along === 'x' ? [(a + b) / 2, .05, at + s * (h + .006), b - a, .1, .012] : [at + s * (h + .006), .05, (a + b) / 2, .012, .1, b - a]), '#8d8a84', 'plastic', { cast: false, bevel: 0 });
  solid?.push(box);
}
export function skirting(K, col = '#8d8a84', h = .1) { const { W, D } = K; K.box(0, h / 2, -D / 2 + .007, W, h, .014, col, 'plastic', { cast: false, bevel: 0 }); for (const s of [-1, 1]) K.box(s * (W / 2 - .007), h / 2, 0, .014, h, D, col, 'plastic', { cast: false, bevel: 0 }); }
export function panelLight(K, x, z, w, d, col = '#ffffff', power = 1) { K.glow(x, K.H - .012, z, w, .02, d, col, power); K.box(x, K.H - .006, z, w + .06, .02, d + .06, '#f4f4f2', '', { bevel: 0, cast: false }); }
export function downlight(K, x, z, col = '#fff1d8', power = 3, r = .055) { K.glow(x, K.H - .012, z, r * 2, .014, r * 2, col, power, { round: true }); K.cyl(x, K.H - .004, z, r + .018, .012, '#eceae5', 'plastic'); }
export function cooler(K, x, z) { const y = K.H; K.box(x, y - .02, z, .95, .05, .95, '#f2f2ef', 'plastic', { cast: false }); for (const s of [-1, 1]) { K.box(x + s * .37, y - .05, z, .04, .012, .66, '#74787b', '', { cast: false }); K.box(x, y - .05, z + s * .37, .66, .012, .04, '#74787b', '', { cast: false }); } K.box(x, y - .047, z, .5, .008, .5, '#d5d6d3', 'mesh', { cast: false, bevel: 0 }); }
export function ceilingBits(K, list) { for (const [x, z] of list) { K.lathe(x, K.H - .045, z, [[.02, 0], [.05, .02], [.055, .045]], '#f0f0ec', 'plastic', { seg: 10 }); } }
// A closed or open door leaf with frame, lever and a sign beside it. L stands on the wall face.
export function door(L, { w = .9, h = 2.08, col = '#c8a878', tag = 'wood2', frame = '#6d6a64', open = 0, hinge = 1, sign, glass = false, sideSign } = {}) {
  for (const s of [-1, 1]) L.box(s * (w / 2 + .03), h / 2, .01, .06, h + .06, .14, frame, 'plastic', { cast: false }); L.box(0, h + .03, .01, w + .12, .06, .14, frame, 'plastic', { cast: false });
  const c = cos(open), s = sin(open), at = (a, b) => [hinge * (-w / 2 + a * c + b * s), a * -s + b * c], put = (a, y, b, ww, hh, d, cc, tt, o) => { const [p, q] = at(a, b); L.box(p, y, q + .02, ww, hh, d, cc, tt, { ...o, ry: open * hinge, cast: false }); };
  if (glass) { put(w / 2, .35, 0, w, .7, .04, col, tag); put(w / 2, h - .06, 0, w, .12, .04, col, tag); for (const e of [.06, w - .06]) put(e, h / 2 + .3, 0, .12, h - .7, .04, col, tag); const [p, q] = at(w / 2, 0); L.milky(p, h / 2 + .28, q + .02, w - .24, h - .82, open * hinge); } else put(w / 2, h / 2, 0, w, h, .04, col, tag);
  for (const f of [-1, 1]) { put(w - .08, 1.0, f * .028, .035, .16, .012, CHROME, 'chrome'); put(w - .13, 1.03, f * .06, .13, .018, .018, CHROME, 'chrome'); }
  if (sign) L.print(0, h + .2, .03, .62, .2, sign, { lit: true, col: '#dedede' }); if (sideSign) { L.box(w / 2 + .24, 1.55, .015, .26, .16, .015, '#e8e8e4', 'plastic', { cast: false }); L.print(w / 2 + .24, 1.55, .025, .24, .14, sideSign); }
}
// Panes between posts. frost: strips of milky film up to that height, thinner towards the top.
export function glassWall(L, w, h, { frame = '#8b9196', n = max(1, round(w / 1.2)), frost = 0, y = 0, t = .05 } = {}) {
  L.box(0, y + .03, 0, w, .06, t, frame, 'plastic', { cast: false }); L.box(0, y + h, 0, w, .05, t, frame, 'plastic', { cast: false }); for (let i = 0; i <= n; i++) L.box(-w / 2 + w * i / n, y + h / 2, 0, .035, h, t, frame, 'plastic', { cast: false });
  L.glass(0, y + h / 2, 0, w, h); for (let i = 0, q = y + .1; q < frost; i++) { const band = .15 - i * .013; L.milky(0, q + band / 2, 0, w, band); q += band + .02 + i * .008; }
}
export function framed(L, a, y, w, h, cell, { b = .012, col = '#3a3c3f', edge = .022, lit = false, tint } = {}) { L.box(a, y, b, w + edge * 2, h + edge * 2, .02, col, 'plastic', { cast: false }); L.print(a, y, b + .012, w, h, cell, { lit, col: tint || (lit ? '#dcdcdc' : '#ffffff') }); }

// ---- seats. They return nothing; seats and solid grow by what stands there
const settle = (L, a, h, seats) => { const [x, z] = L.P(a, 0); seats.push([x, z, atan(L.yaw), h]); };
const atan = y => Math.atan2(sin(y), cos(y));
export function sofa(L, n, { col = '#5b6b7b', seats, solid, pitch = .6, arms = true, back = true, tag = 'leather', legs = CHROME, wood } = {}) {
  const w = n * pitch, h = .44; L.box(0, .21, -.02, w, .14, .56, wood || col, wood ? 'wood2' : tag); for (const s of [-1, 1]) for (const b of [-.24, .2]) L.box(s * (w / 2 - .08), .07, b, .04, .14, .04, legs, 'plastic', { cast: false });
  if (back) L.box(0, .55, -.32, w, .5, .05, wood || col, wood ? 'wood2' : tag, { rx: -.12, cast: false });
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * pitch; L.box(a, .36, .02, pitch - .012, .16, .54, col, tag, { bevel: .028 }); if (back) { L.box(a, .66, -.27, pitch - .012, .46, .14, col, tag, { bevel: .032, rx: -.12 }); } settle(L, a, h, seats); }
  if (arms) for (const s of [-1, 1]) L.box(s * (w / 2 + .05), .4, -.02, .1, .4, .58, wood || col, wood ? 'wood2' : tag, { bevel: .02 });
  const e = w / 2 + (arms ? .1 : 0); solid.push(L.area(-e, -.36, e, .31));
}
// Chairs on one beam, as in halls: padded, or bare perforated steel.
export function beamSeats(L, n, { col = '#4f7f90', seats, solid, pitch = .58, steel = false, arms = true } = {}) {
  const w = n * pitch, h = .45; L.box(0, .3, -.02, w - .1, .06, .06, '#8f969b', 'plastic'); for (const s of n > 3 ? [-1, 0, 1] : [-1, 1]) { const a = s * (w / 2 - .3); L.box(a, .17, -.02, .05, .24, .05, '#8f969b', 'plastic', { cast: false }); L.box(a, .035, -.02, .06, .035, .56, '#b7bcc0', 'chrome', { cast: false }); for (const b of [-.27, .23]) L.cyl(a, .01, b, .03, .02, DARK, 'plastic', { seg: 8 }); }
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * pitch, tag = steel ? 'mesh' : 'leather', c = steel ? '#c3c8cb' : col, q = pitch - .05;
    L.box(a, steel ? .443 : .42, .0, q, steel ? .014 : .06, .46, c, tag, steel ? { bevel: 0 } : { bevel: .02 }); if (!steel) L.box(a, .383, 0, q - .02, .014, .44, '#7d848a', 'plastic', { cast: false, bevel: 0 });
    L.sheet((u, v) => [a + (u - .5) * q, .49 + v * .42, -.225 - v * .11 - sin(u * PI) * .025 + (v > .9 ? -(v - .9) * .3 : 0)], K_(L, 4, 3), 3, c, tag, { both: true }); if (!steel) L.box(a, .69, -.295, q - .04, .36, .012, '#5f666b', 'plastic', { rx: -.26, cast: false, bevel: 0 });
    for (const s of [-1, 1]) L.tube([[a + s * .12, .3, -.05], [a + s * .12, .36, -.24], [a + s * .12, .62, -.29]], .012, '#8f969b', 'plastic', 5); settle(L, a, h, seats); }
  if (arms) for (let i = 0; i <= n; i++) { const a = (i - n / 2) * pitch; L.tube([[a, .3, -.05], [a, .63, -.2], [a, .65, -.16], [a, .65, .14], [a, .62, .18], [a, .34, .06]], .012, '#c3c8cb', 'chrome', 5); L.box(a, .665, -.01, .04, .022, .26, DARK, 'plastic', { cast: false }); }
  solid.push(L.area(-w / 2 - .02, -.36, w / 2 + .02, .27));
}
const K_ = (L, a, b) => L.K.low ? b : a;
export function stool(L, a, b, { h = .45, r = .17, col = '#4a4d52', leg = CHROME, seats, yaw } = {}) {
  L.lathe(a, 0, b, [[r * 1.15, 0], [r * 1.15, .012], [.03, .035], [.022, .06], [.022, h - .06]], leg, 'chrome', { seg: 12 }); L.lathe(a, h - .06, b, [[r * .86, 0], [r, .014], [r, .045], [r * .93, .06]], col, 'leather', { seg: 14 });
  if (seats) { const [x, z] = L.P(a, b); seats.push([x, z, atan(yaw ?? L.yaw), h]); }
}
// Office chair on castors. The seat top is at .46, where a seated clerk rests.
export function taskChair(L, a, b, { ry = 0, col = '#3a4048', h = .46, back = .5 } = {}) {
  const cs = cos(ry), sn = sin(ry), at = (p, q) => [a + p * cs + q * sn, b - p * sn + q * cs], bx = (p, y, q, w, hh, d, c, t, o = {}) => { const [i, j] = at(p, q); L.box(i, y, j, w, hh, d, c, t, { ...o, ry, cast: false }); };
  for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; L.tube([[a, .1, b], [a + sin(t) * .27, .07, b + cos(t) * .27]], .017, '#54595e', 'plastic', 5); L.cyl(a + sin(t) * .27, .028, b + cos(t) * .27, .028, .05, DARK, 'plastic', { seg: 7 }); }
  L.cyl(a, .25, b, .024, .32, CHROME, 'chrome', { seg: 8 }); bx(0, h - .04, .01, .48, .08, .46, col, 'cloth', { bevel: .024 }); bx(0, h + .12 + back / 2, -.25, .44, back, .06, col, 'cloth', { bevel: .022, rx: -.1 }); bx(0, h + .04, -.24, .06, .22, .03, DARK, 'plastic'); for (const s of [-1, 1]) { bx(s * .27, h + .1, -.02, .03, .2, .05, DARK, 'plastic'); bx(s * .27, h + .2, 0, .06, .025, .24, DARK, 'plastic'); }
}

// ---- desks and what lies on them
// A screen on its foot. ry turns it against the frame: PI shows its back.
export function monitor(L, a, y, b, cell, { ry = 0, w = .5, h = .3, foot = .12, col = '#1b1d20' } = {}) {
  const cs = cos(ry), sn = sin(ry); L.box(a, y + .006, b, .2, .012, .16, col, 'plastic', { ry, cast: false }); L.box(a - sn * .03, y + foot * .6, b - cs * .03, .04, foot * 1.4, .02, col, 'plastic', { ry, cast: false }); L.box(a, y + foot + h / 2, b, w, h, .026, col, 'plastic', { ry });
  L.print(a + sn * .0145, y + foot + h / 2, b + cs * .0145, w - .022, h - .022, cell, { yaw: ry, lit: true, col: '#d2dae0' });
}
export function keyboard(L, a, y, b, ry = 0, col = '#2a2c30') { L.box(a, y + .011, b, .42, .018, .13, col, 'plastic', { ry, cast: false }); L.box(a, y + .022, b, .4, .006, .11, '#5d6166', 'mesh', { ry, cast: false, bevel: 0 }); L.box(a + .29 * cos(ry), y + .014, b - .29 * sin(ry), .06, .026, .1, col, 'plastic', { ry, bevel: .009, cast: false }); }
export function phone(L, a, y, b, ry = 0, col = '#2c2f34') { L.box(a, y + .03, b, .19, .05, .2, col, 'plastic', { ry, rx: .12, cast: false }); L.box(a - .06 * cos(ry), y + .075, b + .06 * sin(ry), .05, .035, .21, col, 'plastic', { ry, bevel: .012, cast: false }); L.box(a + .045 * cos(ry), y + .058, b - .045 * sin(ry), .07, .006, .09, '#c6cbc9', 'mesh', { ry, rx: .12, bevel: 0, cast: false }); }
export function papers(L, a, y, b, { ry = .1, n = 3, w = .21, d = .297, cell } = {}) { for (let i = 0; i < n; i++) L.box(a + (i % 2) * .008, y + .004 + i * .008, b, w, .008, d, ['#f7f6f0', '#eef1f2', '#f4efe2'][i % 3], 'paper', { ry: ry + i * .05, bevel: 0, cast: false, cell, on: cell ? 'y' : '' }); }
export function pens(L, a, y, b, col = '#3a3f45') { L.lathe(a, y, b, [[.035, 0], [.038, .1]], col, 'mesh', { seg: 9, cap: false }); for (const [t, c] of [[0, '#1f3f8a'], [2, '#b5302a'], [4, '#1d1e20']]) L.tube([[a + sin(t) * .012, y + .02, b + cos(t) * .012], [a + sin(t) * .03, y + .16, b + cos(t) * .03]], .0045, c, 'plastic', 4); }
export function sanitizer(L, a, y, b) { L.lathe(a, y, b, [[.034, 0], [.036, .015], [.036, .13], [.014, .155], [.014, .18]], '#e4f0f2', 'gloss', { seg: 10 }); L.box(a, y + .195, b + .02, .02, .018, .07, '#f5f6f6', 'plastic', { cast: false }); L.lathe(a, y, b, [[.0368, .03], [.0368, .105]], '#3a86b0', 'plastic', { seg: 10, cap: false }); }
export function cardReader(L, a, y, b, ry = 0) { L.box(a, y + .035, b, .08, .05, .16, '#2c2f34', 'plastic', { ry, rx: .2, cast: false }); L.box(a + sin(ry) * -.03, y + .068, b - cos(ry) * .03, .06, .004, .05, '#a9d3df', 'gloss', { ry, rx: .2, bevel: 0, cast: false }); }
export function binders(L, a, y, b, n, { w = .06, h = .3, d = .25, cols = ['#d9dde0', '#2f5f86', '#b8bfc4', '#a8463b', '#51707c'], lean = false } = {}) { for (let i = 0; i < n; i++) { const p = a + (i - (n - 1) / 2) * (w + .003), c = cols[(i * 7 + n) % cols.length]; L.box(p, y + h / 2, b, w, h, d, c, 'plastic', { cast: false, bevel: .003 }); L.box(p, y + h * .66, b + d / 2 + .002, w * .7, h * .3, .002, '#f6f5ef', 'paper', { bevel: 0, cast: false }); } }

// ---- things that stand about
export function purifier(L, { col = '#eef0f0', low } = {}) {
  L.box(0, .55, 0, .3, 1.1, .36, col, 'plastic'); L.box(0, 1.03, .183, .27, .2, .006, '#17191c', 'gloss', { cast: false }); L.box(0, .8, .175, .24, .24, .02, '#3a3e42', 'plastic', { cast: false }); L.box(0, .685, .225, .24, .02, .11, '#8b9094', 'plastic', { cast: false }); L.box(0, .69, .23, .2, .024, .08, '#2a2c2f', 'mesh', { cast: false, bevel: 0 });
  for (const [a, c] of [[-.05, '#4b9be0'], [.05, '#e0584b']]) { L.cyl(a, .9, .205, .012, .05, CHROME, 'chrome', { seg: 7 }); L.glow(a, 1.03, .187, .022, .022, .003, c); }
  L.cyl(.19, .92, .06, .037, .36, '#d9e2e6', 'plastic', { seg: 10 }); L.cyl(.19, .72, .06, .033, .06, '#f8f6f0', 'paper', { seg: 10 });
}
export function plant(L, a, b, { h = 1.5, kind = 0, pot = '#e2dfd8', r = .17 } = {}) {
  const low = L.K.low, base = .34; L.lathe(a, 0, b, [[r * .72, 0], [r * .78, .02], [r, base], [r * .9, base], [r * .88, base - .04]], pot, 'gloss', { seg: 14 }); L.cyl(a, base - .05, b, r * .87, .02, '#4a3526', 'cloth');
  const greens = kind ? ['#3f6b35', '#54803f', '#2f5a34'] : ['#2f5f33', '#3f7a3c', '#275030'], stems = kind === 2 ? 1 : 3, n = low ? 12 : 22;
  if (kind === 1) for (let i = 0; i < n * .8; i++) { const t = i * 2.4, lean = .05 + (i % 5) * .035, len = (h - base) * (.55 + (i * 7 % 9) * .05), w = .035; L.sheet((u, v) => { const q = (u - .5) * 2 * w * (.25 + .75 * sin(PI * min(1, .25 + v * .74))), o = r * .35 + lean * v * v * 2.2; return [a + sin(t) * o + cos(t) * q, base - .05 + len * v, b + cos(t) * o - sin(t) * q]; }, 1, 3, greens[i % 3], 'gloss', { both: true }); }
  else { for (let s = 0; s < stems; s++) { const t = s * 2.1; L.tube([[a + sin(t) * .04, base - .06, b + cos(t) * .04], [a + sin(t) * .09, h * .7, b + cos(t) * .09]], .012, '#6b5238', 'wood', 5); }
    for (let i = 0; i < n * 1.6; i++) { const t = i * 2.4, s = i % stems * 2.1, y0 = base + .18 + (h - base - .3) * ((i * 5 % n) / n), len = .2 + (i * 3 % 5) * .028, w = .055 + (i % 3) * .01, ox = a + sin(s) * .08, oz = b + cos(s) * .08; L.sheet((u, v) => { const q = (u - .5) * 2 * w * (.08 + sin(PI * Math.pow(v, .8))), o = .03 + len * v, y = y0 + len * (.62 * v - .75 * v * v) - abs(u - .5) * -.03; return [ox + sin(t) * o + cos(t) * q, y, oz + cos(t) * o - sin(t) * q]; }, 2, 3, greens[(i * 5 + s) % 3 | 0], 'gloss', { both: true }); } }
}
// The number ticket machine of banks and hospitals.
export function ticketMachine(L, screen, col, header) {
  L.box(0, .025, 0, .44, .05, .42, '#54595e', 'plastic'); L.box(0, .5, -.02, .34, .92, .28, '#eceeed', 'plastic'); L.box(0, .5, .124, .2, .5, .01, col, 'plastic', { cast: false }); L.box(0, 1.08, .0, .42, .32, .16, '#e4e7e7', 'plastic', { rx: -.5 }); L.box(0, 1.105, .055, .36, .25, .1, '#16181b', 'gloss', { rx: -.5, cast: false });
  L.print(0, 1.131, .104, .33, .22, screen, { rx: -.5, lit: true, col: '#dfe5e8' }); L.box(0, .915, .15, .16, .03, .08, DARK, 'plastic', { cast: false }); L.box(.01, .9, .195, .07, .002, .09, '#fbfaf5', 'paper', { rx: .5, bevel: 0, cast: false });
  if (header) { L.cyl(0, 1.38, -.1, .014, .44, CHROME, 'chrome', { seg: 7 }); L.box(0, 1.66, -.1, .4, .2, .03, col, 'plastic', { cast: false }); L.print(0, 1.66, -.083, .38, .18, header, { lit: true, col: '#d4d4d4' }); }
}
export function rackStand(L, w, rows, cells, { col = '#d8dcde', y0 = .35, dy = .33, per = 4 } = {}) { // leaflets in tilted pockets
  L.box(0, .03, 0, w, .06, .36, '#54585c', 'plastic'); L.box(0, (y0 + rows * dy) / 2 + .06, -.13, w, y0 + rows * dy, .03, col, 'plastic'); for (const s of [-1, 1]) L.box(s * (w / 2 - .01), (y0 + rows * dy) / 2 + .06, -.05, .02, y0 + rows * dy, .16, col, 'plastic', { cast: false });
  let i = 0; for (let r = 0; r < rows; r++) { L.box(0, y0 + r * dy - .01, -.05, w - .04, .016, .13, col, 'plastic', { cast: false, bevel: 0 }); L.box(0, y0 + r * dy + .035, .015, w - .04, .08, .008, '#eef3f5', 'gloss', { cast: false, bevel: 0 }); for (let q = 0; q < per; q++) { const c = cells[(i++ * 5) % cells.length], a = (q - (per - 1) / 2) * (w - .06) / per; L.box(a, y0 + r * dy + .13, -.055, (w - .1) / per - .012, .26, .02 + (i % 3) * .008, '#ffffff', 'paper', { cell: c, rx: -.12, bevel: 0, cast: false }); } }
}
export function tv(L, a, y, w, cell, { b = .06 } = {}) { const h = w * .57; L.box(a, y, b / 2, w * .4, h * .5, b, '#2a2c2f', 'plastic', { cast: false }); L.box(a, y, b + .015, w, h, .03, '#141518', 'gloss', { cast: false }); L.print(a, y + .004, b + .0315, w - .024, h - .03, cell, { lit: true, col: '#d8dde2' }); }
export function umbrellas(L, a, b) { L.lathe(a, 0, b, [[.13, 0], [.14, .48], [.132, .48], [.12, .03]], '#6d757b', 'plastic', { cap: false, seg: 12 }); for (const [t, c] of [[0, '#24304a'], [2, '#6a2f2f'], [4, '#3a4a44']]) { const x = a + sin(t) * .05, z = b + cos(t) * .05; L.lathe(x, .05, z, [[.01, 0], [.034, .2], [.028, .52], [.008, .6], [.008, .74]], c, 'cloth', { seg: 7 }); } }
export function clock(L, a, y, cell, r = .16) { L.lathe(a, y, .0, [[r, 0], [r, .035], [r * .93, .04]], '#2c2e31', 'plastic', { dir: 'z', seg: 22, cap: false }); L.lathe(a, y, .0, [[r * .96, 0], [r * .96, .034]], '#fbfbf8', '', { dir: 'z', seg: 22 }); L.print(a, y, .036, r * 1.36, r * 1.36, cell, {}); }
export function extinguisher(L, a, b) { L.box(a, .02, b, .22, .04, .2, '#c7ccd0', 'plastic', { cast: false }); L.lathe(a, .04, b, [[.07, 0], [.075, .03], [.075, .34], [.03, .41], [.022, .45]], '#c22f27', 'gloss', { seg: 12 }); L.box(a, .52, b, .05, .05, .11, '#1d1f22', 'plastic', { cast: false }); L.tube([[a, .5, b + .04], [a + .09, .42, b + .05], [a + .09, .2, b + .05]], .011, '#1d1f22', 'plastic', 5); L.lathe(a, .15, b, [[.0765, 0], [.0765, .13]], '#f1efe6', 'paper', { seg: 12, cap: false }); }
// A pleated curtain along a, from y0 up to y1.
export function curtain(L, a0, a1, b, y0, y1, col, { folds = 9, deep = .035, tag = 'cloth' } = {}) { const n = folds * (L.K.low ? 3 : 4); L.sheet((u, v) => [a0 + (a1 - a0) * u, y0 + (y1 - y0) * v, b + sin(u * folds * PI * 2) * deep * (1 - v * .35) + sin(u * 7 + 1) * .01], n, 3, col, tag, { both: true }); L.box((a0 + a1) / 2, y1 + .01, b, abs(a1 - a0) + .02, .02, .03, '#c4c8ca', 'plastic', { cast: false }); }

// ---- painters
const fill = (g, w, h, c) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const lines = (g, x, y, w, n, step, col, r) => { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x, y + i * step, w * (r ? .55 + r() * .45 : i % 3 ? .9 : .6), 2); };
export const plate = (text, bg = '#eef0ee', fg = '#2a3238', small) => (g, w, h) => { fill(g, w, h, bg); words(g, text, w / 2, h * (small ? .4 : .52), w * .88, h * (small ? .42 : .54), fg); if (small) words(g, small, w / 2, h * .78, w * .86, h * .22, fg, { weight: 600 }); };
export const led = (text, col = '#ff5a3c', label) => (g, w, h) => { fill(g, w, h, '#0c0d0f'); if (label) { words(g, label, w * .24, h * .5, w * .4, h * .3, '#f1f1ec'); words(g, text, w * .7, h * .53, w * .48, h * .78, col); } else words(g, text, w / 2, h * .53, w * .9, h * .8, col); };
export const clockArt = (g, w, h) => { fill(g, w, h, '#fbfbf8'); g.save(); g.translate(w / 2, h / 2); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); g.fillStyle = '#23262a'; g.fillRect(-1.5, -w * .44, 3, i % 3 ? 6 : 12); g.restore(); } words(g, '12', 0, -w * .28, 30, 17, '#23262a'); words(g, '6', 0, w * .29, 30, 17, '#23262a'); words(g, '3', w * .29, 0, 30, 17, '#23262a'); words(g, '9', -w * .29, 0, 30, 17, '#23262a'); g.strokeStyle = '#17191c'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .05, -w * .22); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .08, w * .34); g.stroke(); g.restore(); };
export const formArt = title => (g, w, h) => { fill(g, w, h, '#fbfaf5'); words(g, title, w / 2, h * .1, w * .8, h * .08, '#22262a'); g.strokeStyle = '#7d848a'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { g.strokeRect(w * .08, h * (.2 + i * .078), w * .84, h * .078); g.fillStyle = '#e6ecef'; g.fillRect(w * .085, h * (.204 + i * .078), w * .2, h * .07); } };
export const deskScreen = (accent = '#2f6f8f', r) => (g, w, h) => { fill(g, w, h, '#eef2f4'); g.fillStyle = accent; g.fillRect(0, 0, w, h * .1); g.fillStyle = '#d5dee3'; g.fillRect(0, h * .1, w * .2, h); lines(g, 5, h * .16, w * .15, 11, h * .07, '#6d7f8a', r); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff' : '#e2eaee'; g.fillRect(w * .23, h * (.16 + i * .065), w * .74, h * .06); g.fillStyle = '#5a6670'; g.fillRect(w * .25, h * (.182 + i * .065), w * (.1 + (i * 5 % 7) * .05), 2.5); g.fillRect(w * .7, h * (.182 + i * .065), w * .12, 2.5); } g.fillStyle = '#fff'; g.fillRect(w * .23, h * .78, w * .48, h * .18); g.fillStyle = accent; g.fillRect(w * .75, h * .84, w * .2, h * .1); };
export const tvArt = (title, line, cols = ['#8ec4ea', '#e8f3fa']) => (g, w, h) => { g.fillStyle = ramp(g, h, ...cols); g.fillRect(0, 0, w, h); g.fillStyle = '#5b8f56'; g.beginPath(); g.moveTo(0, h * .72); g.bezierCurveTo(w * .25, h * .45, w * .45, h * .8, w * .62, h * .58); g.bezierCurveTo(w * .8, h * .42, w * .9, h * .6, w, h * .55); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#467546'; g.beginPath(); g.moveTo(0, h * .84); g.bezierCurveTo(w * .4, h * .66, w * .6, h * .92, w, h * .74); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(w * .8, h * .22, h * .09, 0, 7); g.fill(); g.fillStyle = 'rgba(16,34,64,.88)'; g.fillRect(0, h * .8, w, h * .2); words(g, title, w * .5, h * .9, w * .92, h * .12, '#fff'); if (line) { g.fillStyle = '#c33a30'; g.fillRect(0, 0, w * .3, h * .12); words(g, line, w * .15, h * .065, w * .27, h * .085, '#fff'); } };
export const textPoster = (title, rows, { bg = '#f7f9f8', head = '#2f7a70', fg = '#263238', icon } = {}) => (g, w, h) => { fill(g, w, h, bg); g.fillStyle = head; g.fillRect(0, 0, w, h * .2); words(g, title, w / 2, h * .105, w * .9, h * .1, '#fff'); const top = icon ? .62 : .28; if (icon) icon(g, w, h); rows.forEach((t, i) => { g.fillStyle = head; g.beginPath(); g.arc(w * .1, h * (top + i * .09), h * .018, 0, 7); g.fill(); g.font = `600 ${h * .052}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(t, w * .16, h * (top + i * .09)); }); };
export const spines = (r, cols, n = 26) => (g, w, h) => { fill(g, w, h, '#4b4f52'); for (let i = 0; i < n; i++) { const x = i * w / n; g.fillStyle = cols[floor(r() * cols.length)]; g.fillRect(x + .5, r() * h * .05, w / n - 1, h); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 1.2, h * .2, w / n - 2.4, h * .24); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 1.8, h * .27, w / n - 3.6, 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, .8, h); g.fillStyle = cols[(i * 3) % cols.length]; g.fillRect(x + 1, h * .7, w / n - 2, h * .1); } };
export const nameSign = (text, bg, fg = '#fff', edge) => (g, w, h) => { fill(g, w, h, bg); if (edge) { g.fillStyle = edge; g.fillRect(0, h * .93, w, h * .07); } words(g, text, w / 2, h * .52, w * .9, h * .62, fg); };
