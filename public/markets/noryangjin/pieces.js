// Shapes of the fish market as plain numbers: 16 bit places, 8 bit colours, 16 bit picture places. A piece is drawn round its own
// middle and is copied into the one mesh of hall.js where it stands. The fourth byte of a colour says what a face is:
//   255 plain or a picture, 240 lamp (does not get darker), 230 wet floor, 220 water, 210 moving stair, 200 lit tank, 190 ceiling with light
//   panels, below 128: glass of that opacity, 150 and up: letters cut out sharp from the map of their edges (WORD, WORDS)
import { F1 } from './plan.js';
import { RELIEF } from './atlas.js';
import { NAMES, TALL, WIDE, HANG, EAT, FRONT } from '../noryangjin-signs.js';
const { abs, sin, cos, PI, hypot, max, min, round } = Math;
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const LAMP = 240, LED = 243, WET = 230, WATER = 220, STEP = 210, TANK = 200, ROOF = 190;
/** kinds of letters: unlit without an edge, then lit without an edge and with the edges of the trades; one more is the darker one on the narrow sides of a box */
export const WORD = 150, WORDS = { bare: 152, live: 154, fresh: 156, shell: 158, frozen: 160, white: 162 }, rgb = s => parseInt(s.slice(1), 16);
export const BOARDS = { fee: [0xf6eeda, 0xa81f22], menu0: [0xf4f1ea, 0x23262b], menu1: [0xa81f22, 0xf7f1e2] };
export function piece(cells) {
  const pos = [], col = [], uv = [], idx = [], late = [], plain = cells.plain, P = [(plain[0] + plain[2]) / 2, (plain[1] + plain[3]) / 2];
  const T = {
    pos, col, uv, idx, late,
    /** p, q, r, s counterclockwise from the front. shade: one number or four. pic: name of a cell */
    quad(p, q, r, s, hex, shade = 1, pic = null, kind = 255) {
      const i = pos.length / 3, c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(lin), u = pic ? cells[pic] : null; if (pic && !u) throw new Error('no picture ' + pic);
      [p, q, r, s].forEach((v, k) => { pos.push(...v); const f = shade.length ? shade[k] : shade; for (const w of c) col.push(min(255, round(Math.sqrt(w * f) * 255))); col.push(kind); });
      if (u) uv.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]); else uv.push(...P, ...P, ...P, ...P);
      (kind < 128 ? late : idx).push(i, i + 1, i + 2, i, i + 2, i + 3); return T;
    },
    /** box standing on y. pic on the top or on the front (+z) */
    box(hex, x, y, z, w, h, d, { skip = '', shade = 1, top = null, front = null, kind = 255, wrap = null } = {}) {
      if (wrap) { front = wrap; }
      const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h, k = kind === LAMP ? 1 : shade, dn = kind === LAMP ? 1 : .8;
      if (!skip.includes('f')) T.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], front ? 0xffffff : hex, [.92 * k * dn, .92 * k * dn, .92 * k, .92 * k], front, kind);
      if (!skip.includes('k')) T.quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], wrap ? 0xffffff : hex, [.8 * k * dn, .8 * k * dn, .8 * k, .8 * k], wrap, kind);
      if (!skip.includes('l')) T.quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], wrap ? 0xffffff : hex, [.72 * k * dn, .72 * k * dn, .72 * k, .72 * k], wrap, kind);
      if (!skip.includes('r')) T.quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], wrap ? 0xffffff : hex, [.76 * k * dn, .76 * k * dn, .76 * k, .76 * k], wrap, kind);
      if (!skip.includes('t')) T.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c], top ? 0xffffff : hex, k, top, kind);
      if (!skip.includes('b') && y > .5) T.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], hex, .5 * k, null, kind); return T;
    },
    /** round tub, basket, post: r0 below, r1 above, n sides; lid: picture or colour at height lid */
    tub(hex, x, y, z, r0, r1, h, n = 8, { pic = null, lid = null, full = .8, kind = 255, shade = 1, wrap = null, bump = 0 } = {}) {
      const at = (i, r, q) => [x + sin(i * 2 * PI / n) * r, q, z + cos(i * 2 * PI / n) * r];
      for (let i = 0; i < n; i++) { const m = shade * (.78 + .2 * cos((i + .5) * 2 * PI / n)); T.quad(at(i, r0, y), at(i + 1, r0, y), at(i + 1, r1, y + h), at(i, r1, y + h), hex, [m * .75, m * .75, m, m], wrap); if (pic || lid != null) T.quad(at(i + 1, r1 * .97, y + h), at(i, r1 * .97, y + h), at(i, r0 + (r1 - r0) * full, y + h * full), at(i + 1, r0 + (r1 - r0) * full, y + h * full), hex, m * .6); }
      if (pic || lid != null) { const u = pic && cells[pic], q = y + h * full, R = r0 + (r1 - r0) * full, i0 = pos.length / 3, c = [lid ?? 0xffffff].flatMap(v => [v >> 16 & 255, v >> 8 & 255, v & 255].map(lin)); const put = (p, a, b) => { pos.push(...p); for (const w of c) col.push(round(Math.sqrt(w) * 255)); col.push(kind); if (u) uv.push(u[0] + (u[2] - u[0]) * (.5 + .5 * a), u[1] + (u[3] - u[1]) * (.5 - .5 * b)); else uv.push(...P); };
        for (let i = 0; i < n; i++) put(at(i, R, q), sin(i * 2 * PI / n), cos(i * 2 * PI / n)); if (bump) { for (let i = 0; i < n; i++) put(at(i, R * .55, q + bump), sin(i * 2 * PI / n) * .55, cos(i * 2 * PI / n) * .55); for (let i = 0; i < n; i++) { const o = (i + 1) % n; idx.push(i0 + i, i0 + o, i0 + n + o, i0 + i, i0 + n + o, i0 + n + i); } } const j0 = bump ? i0 + n : i0; for (let i = 2; i < n; i++) idx.push(j0, j0 + i - 1, j0 + i); }
      return T;
    },
    /** flat picture lying (tilt 0), leaning towards +z, or upright (tilt PI / 2), its middle at x, y, z */
    pic(name, x, y, z, w, d, { tilt = 0, hex = 0xffffff, shade = 1, back = false, kind = 255 } = {}) {
      const c = cos(tilt) * d / 2, s = sin(tilt) * d / 2, q = [[x - w / 2, y - s, z + c], [x + w / 2, y - s, z + c], [x + w / 2, y + s, z - c], [x - w / 2, y + s, z - c]];
      T.quad(...q, hex, shade, name, kind); if (back) T.quad(q[1], q[0], q[3], q[2], hex, shade, name, kind); return T;
    },
    /** soft shadow on the floor: dark at p and q, gone at r and s */
    dusk(p, q, r, s, k = 120) { T.quad(p, q, r, s, 0x120d08, 1, null, 1); const n = col.length; col[n - 13] = col[n - 9] = k; return T; },
    /** goods with relief: the picture as a grid lifted by its heights. n: steps across. The goods keep their real size, so a small box shows a part */
    heap(name, x, y, z, w, d, { n = 8, tilt = 0, lift = 1, seed = 0, shade = 1, yaw = 0 } = {}) {
      const r = RELIEF[name], u = cells[name], m = max(2, round(n * .75)), a = min(1, w / r.w), b = min(1, d / r.d), a0 = (1 - a) * (seed * .37 % 1), b0 = (1 - b) * (seed * .61 % 1), i0 = pos.length / 3, c = cos(yaw), s = sin(yaw);
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const p = i / n, q = j / m, gx = (a0 + a * p) * 16, gz = (b0 + b * q) * 12, k = min(15, gx | 0), l = min(11, gz | 0), f = gx - k, g = gz - l, H = (o, e) => r.h[e * 17 + o] / 255, h = ((H(k, l) * (1 - f) + H(k + 1, l) * f) * (1 - g) + (H(k, l + 1) * (1 - f) + H(k + 1, l + 1) * f) * g) * r.up * lift * (i && j && i < n && j < m ? 1 : .45), X = (p - .5) * w, Z = (q - .5) * d;
        pos.push(x + X * c + Z * s, y + h - Z * sin(tilt), z - X * s + Z * c); const e = round(Math.sqrt(shade * (i && j && i < n && j < m ? 1 : .55)) * 255); col.push(e, e, e, 255); uv.push(u[0] + (u[2] - u[0]) * (a0 + a * p), u[3] + (u[1] - u[3]) * (b0 + b * q));
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = i0 + j * (n + 1) + i, e = o + n + 1; idx.push(e, e + 1, o + 1, e, o + 1, o); } return T;
    },
    /** a word out of single letters between a and b, u and v, each letter in its own room as on the real boxes. at(x, y): place in the piece. across false: from top to foot */
    word(s, at, a, b, u, v, hex, kind = WORD, { fill = .93, across = true } = {}) {
      const n = s.length, room = (across ? b - a : v - u) / n; [...s].forEach((c, i) => {
        const g = cells['g-' + c]; if (!g) throw new Error('no letter ' + c); const wide = (g[2] - g[0]) * 1024 + 2, h = across ? v - u : room * .97, w = min((across ? room : b - a) * fill * (/\d/.test(c) ? .72 : 1), (wide - 10) / 36 * h * 1.05), x = across ? a + room * (i + .5) : (a + b) / 2, y = across ? (u + v) / 2 : v - room * (i + .5), W = w / 2 * wide / (wide - 10), H = h / 2 * 46 / 36;
        T.quad(at(x - W, y - H), at(x + W, y - H), at(x + W, y + H), at(x - W, y + H), hex, 1, 'g-' + c, kind); }); return T;
    },
    /** small board with a line of letters: k names its colours in BOARDS and its line in the sheet */
    board(k, x, y, z, w, h, s = 1) { const [g, i] = BOARDS[k]; return T.pic('foam2', x, y, z, w * s, h, { tilt: PI / 2, hex: g }).pic('m-' + k, x, y, z + s * .014, w * .97 * s, h * .97, { tilt: PI / 2, hex: i, kind: WORD }); },
    /** digits: '14' as pictures upright towards +z */
    digits(s, x, y, z, w, h, hex, back = false, kind = 255) { const n = s.length; [...s].forEach((q, i) => { const k = /\d/.test(q) ? 'd' + q : 'L' + q; T.pic(k, x + (i - (n - 1) / 2) * w * (back ? -1 : 1), y, z, w * (back ? -1 : 1) * 1, h, { tilt: PI / 2, hex, kind }); }); return T; },
  };
  return T;
}
const WHITE = 0xf2f4f3, BLUE = 0x1f55a6, STEEL = 0xb3babd, RED = 0xb5301f, YEL = 0xe0b01c, WOOD = 0xb98a56, DARK = 0x1c1f22, GLASS = 0xcfe8f2;
/** colour of a trade: digits and line on the black strip, sheet of the lit panel */
export const TONE = { live: [0x5cc4ff, 0x1c17d6], fresh: [0x86f03c, 0x5cc21c], shell: [0xff8a22, 0xf0790c], frozen: [0xc65cf0, 0xb514b4] };

/** All pieces, each at five levels: [far, middle, near, at hand, furthest], built when first looked at. In the frame of a stall: x along the counter,
 *  front edge at z = 0, back at -2.3. The seller stands at -1.3, so a stall is a low front part, a gap and a high back part */
export function stock(cells) {
  const make = f => { const o = [], P = []; for (let l = 0; l < 5; l++) Object.defineProperty(P, l, { get: () => { if (!o[l]) { const T = piece(cells); T.tiny = l > 3; f(T, l % 4); T.n = T.pos.length / 3; o[l] = T; } return o[l]; } }); return P; }, S = {};
  const W = 2.2, seedOf = s => { let h = 7; for (const c of String(s)) h = h * 31 + c.charCodeAt(0) & 65535; return h; };
  // ---- parts
  const steps = l => l > 2 ? 11 : l > 1 ? 5 : 3;
  const heap = (T, l, name, x, y, z, w, d, o = {}) => { if (l < 2) T.pic(name, x, y + .04, z, w, d); else T.heap(name, x, y, z, w, d, { n: max(2, round(steps(l) * min(1, w / .5))), seed: seedOf(name + x + z), ...o }); };
  /** part of the picture of six stacked boxes, n of them from the foot */
  const stack = (T, n, from = 0, k = 0) => { const u = cells[k ? 'stack2' : 'stack'], f = v => u[1] + (u[3] - u[1]) * v; cells['~s'] = [u[0], f(from / 6), u[2], f(min(6, from + n) / 6)]; return '~s'; };
  const foam = (T, l, x, y, z, n, w = .6, d = .42, h = .21, v = 0) => {
    if (l < 3) { const q = (round(abs(x) * 9) + v) % 4; for (let i = 0; i < n; i += 6 - (i ? 0 : q)) { const m = min(n - i, 6 - (i ? 0 : q)); T.box(WHITE, x + (i ? .025 : 0), y + i * h, z, w, m * h, d, { skip: z < -1.5 ? i + m < n ? 'btk' : 'bk' : i + m < n ? 'bt' : 'b', wrap: stack(T, m, i ? 0 : q, v % 2), top: 'foam2', shade: .78 + .22 * ((round(abs(x) * 7) + v) % 3) / 2 }); } return; }
    for (let i = 0; i < n; i++) { const o = ((i * 7 + round(abs(x) * 9) + v * 3) % 5 - 2) * .024; T.box(WHITE, x + o, y + i * h, z + o * .7, w, h - .008, d, { skip: 'b', wrap: ['foam', 'foamA', 'foamC', 'foamB', 'foam', 'foamD', 'foam2', 'foamA', 'foam', 'foamC', 'foam2'][(i * (v % 3 + 3) + round(abs(x) * 17) + v) % 11], shade: .74 + .26 * ((i * 3 + round(abs(x) * 23) + v) % 5) / 4 }); }
  };
  const tray = (T, l, name, x, y, z, w = .5, d = .42, h = .13, wrap = 'foam2') => { // an open box full of goods
    const t = .02; if (l < 2) T.box(WHITE, x, y, z, w, h, d, { wrap, skip: 'tbk' }); else { T.box(WHITE, x, y, z, w, h, d, { wrap, skip: 'tb' }); for (const s of [-1, 1]) { T.box(0xffffff, x + s * (w - t) / 2, y + h - .005, z, t, .008, d, { skip: 'b' }); T.box(0xffffff, x, y + h - .005, z + s * (d - t) / 2, w, .008, t, { skip: 'b' }); } }
    heap(T, l, name, x, y + h - .05, z, w - .03, d - .03, { lift: .9 });
  };
  const basin = (T, l, name, x, y, z, r = .27, hex = 0xb3202a, h = .15) => { const n = l > 2 ? 16 : l > 1 ? 10 : 6; T.tub(hex, x, y, z, r * .8, r, h, n, { pic: name, full: .8, bump: l > 1 ? .035 : 0 }); if (l > 2) T.tub(hex, x, y + h - .012, z, r + .012, r + .014, .016, n); };
  const crate = (T, l, name, x, y, z, w = .5, d = .36, h = .16, wrap = 'basket-red') => { T.box(WHITE, x, y, z, w, h, d, { wrap: l ? wrap : null, skip: 'tb' }); if (name) heap(T, l, name, x, y + h * .55, z, w - .02, d - .02, { lift: .8 }); };
  const tag = (T, l, k, x, y, z, w = .11) => { if (l > 1) { T.pic('tag' + k % 14, x, y, z, w, w * .67, { tilt: 1.25, back: false }); if (l > 2) T.box(0xdfe3e4, x, y - w * .5, z + .003, .006, .06, .006, { skip: 'tb' }); } };
  const hand = (T, l, k, x, y, z, w = .44) => { if (!l) return; T.pic('hand' + k % 10, x, y, z, w, w * .47, { tilt: 1.28 }); if (l > 1) T.box(0xe8ebe9, x, y - w * .235, z - .022, w, w * .46, .018, { skip: 'fb', shade: .8 }); };
  const flag = (T, l, k, x, y, z, w = .9) => { T.pic('red' + k % 8, x, y, z, w, w * .31, { tilt: PI / 2 }); };
  /** upright board, both sides: the words from top to foot */
  const banner = (T, s, [ground, ink], x, y, z, w, h) => { for (const e of [1, -1]) { T.pic('foam2', x, y, z + e * .008, w * e, h, { tilt: PI / 2, hex: rgb(ground) }); T.word(s, (a, b) => [x + a * e, y + b, z + e * .014], -w * .42, w * .42, -h * .47, h * .47, rgb(ink), WORD, { across: false, fill: 1 }); } };
  const tall = (T, l, k, x, y, z, h = 1.5) => banner(T, HANG[k % 4][0], HANG[k % 4].slice(1), x, y, z, h * .227, h);
  /** glass tank on its foot. top: seen from above, side: seen through the glass. frame: colour of the rails */
  const tank = (T, l, x, y, z, w, h, d, side, top, { frame = 0xe9edee, open = 'k', part = [0, 1] } = {}) => {
    const u = cells[side], q = (a, b) => [u[0] + (u[2] - u[0]) * a, u[1], u[0] + (u[2] - u[0]) * b, u[3]], lvl = y + h * .86, e = .02, face = (p, r, s, t, a, b, f) => { cells['~'] = q(a, b); T.quad(p, r, s, t, 0xffffff, f, '~', TANK); };
    const X = x - w / 2 + e, Y = x + w / 2 - e, F = z + d / 2 - e, B = z - d / 2 + e; face([X, y, F], [Y, y, F], [Y, lvl, F], [X, lvl, F], part[0], part[1], [.7, .7, 1.1, 1.1]);
    const k = min(1, d / w) * (part[1] - part[0]); if (l || w < 1.3) { face([X, y, B], [X, y, F], [X, lvl, F], [X, lvl, B], .5, .5 + k * .5, [.55, .55, .9, .9]); face([Y, y, F], [Y, y, B], [Y, lvl, B], [Y, lvl, F], .2, .2 + k * .5, [.55, .55, .9, .9]); } if (!open.includes('k')) face([Y, y, B], [X, y, B], [X, lvl, B], [Y, lvl, B], .1, .9, [.6, .6, 1, 1]);
    if (top) { const n = l ? max(1, round(w / .62)) : 1; for (let i = 0; i < n; i++) T.quad([X + (Y - X) * i / n, lvl, F], [X + (Y - X) * (i + 1) / n, lvl, F], [X + (Y - X) * (i + 1) / n, lvl, B], [X + (Y - X) * i / n, lvl, B], 0xffffff, .95, top, WATER); } else T.quad([X, lvl, F], [Y, lvl, F], [Y, lvl, B], [X, lvl, B], 0x24576e, 1, null, WATER);
    T.box(BLUE, x, y - .05, z, w, .055, d, { skip: 'b', shade: .9 }); if (!l) return; T.box(GLASS, x, y, z, w, h, d, { kind: 34, skip: 'tbk' });
    const r = l > 1 ? .03 : .04; for (const s of [-1, 1]) { T.box(frame, x, y + h - .012, z + s * (d / 2 - r / 2), w + .01, .03, r, { skip: l > 1 ? '' : 'b' }); if (l > 1) { T.box(frame, x + s * (w / 2 - r / 2), y + h - .012, z, r, .03, d); for (const o of [-1, 1]) T.box(frame, x + s * (w / 2 - .008), y, z + o * (d / 2 - .008), .018, h, .018, { skip: 'tb' }); } }
  };
  const pipe = (T, x, y, z, h, reach = .4, s = 1) => { T.box(0xf0f2f0, x, y, z, .045, h, .045, { skip: 'b' }); T.box(0xf0f2f0, x, y + h - .02, z + s * reach / 2, .045, .045, reach + .045); T.box(0xf0f2f0, x, y + h - .2, z + s * reach, .045, .2, .045); T.box(0xdadfdd, x, y + h - .035, z, .066, .07, .066); T.box(0x2563b5, x, y + h * .5, z, .06, .06, .06).box(RED, x, y + h * .5 + .02, z + .045, .02, .02, .07); };
  const lamp = (T, l, x, y, z, w) => { if (!l) return; T.box(0xf6fbff, x, y, z, w, .035, .05, { kind: LAMP, skip: 't' }); if (l > 1) { T.box(0xc7cdd0, x, y + .035, z, w + .06, .03, .12, { skip: '' }); for (const s of [-1, 1]) T.box(0x2a2d30, x + s * w * .4, y + .06, z, .008, .8, .008, { skip: 'tb' }); } };
  const scale = (T, l, x, y, z) => { // round dial on a green foot with a basket on it
    T.box(0x1f7a48, x, y, z, .24, .05, .24).box(0x1f7a48, x, y + .05, z - .02, .15, .1, .16); T.quad([x - .11, y + .06, z + .09], [x + .11, y + .06, z + .09], [x + .11, y + .27, z + .05], [x - .11, y + .27, z + .05], 0xf4f6f4, 1); if (l > 1) { T.box(0x1f7a48, x, y + .06, z - .02, .25, .22, .13, { skip: 'b' }); const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, R = .105, q = (t, r) => [x + cos(t) * r, y + .17 + sin(t) * r, z + .066 + .004]; T.quad([x, y + .17, z + .071], q(a, R), q(b, R), [x, y + .17, z + .071], 0xfafbf9, 1); T.quad(q(a, R * .8), q(a, R * .93), q(a + .05, R * .93), q(a + .05, R * .8), 0x1b1d20, 1); } T.quad([x - .004, y + .17, z + .073], [x + .004, y + .17, z + .073], [x + .055, y + .235, z + .073], [x + .048, y + .238, z + .073], 0xc4252b, 1); }
    crate(T, l, null, x, y + .3, z - .02, .42, .32, .1); if (l > 1) T.quad([x - .2, y + .32, z + .13], [x + .2, y + .32, z + .13], [x + .2, y + .32, z - .17], [x - .2, y + .32, z - .17], 0xa82226, .7);
  };
  const bench = (T, l, x, z = -1.45, y = 0) => { // cutting board, knives, towels, roll of bags
    T.box(0x8d9599, x, y, z, .72, .8, .5, { skip: 'b', wrap: l > 1 ? 'steel' : null }); T.box(0xf1efe6, x, y + .8, z, .7, .05, .46); if (l < 2) return; T.box(0xc7ced2, x + .1, y + .85, z + .05, .26, .006, .045).box(0x15161a, x - .08, y + .85, z + .05, .12, .022, .03); heap(T, l, 'bream', x + .02, y + .845, z - .1, .4, .17, { lift: .7 }); T.box(0xdfe8ea, x - .27, y + .85, z - .12, .12, .1, .16).box(0x3b8dd0, x + .28, y + .85, z + .1, .12, .05, .16);
  };
  const base = (T, l, z0, z1, h, hex = BLUE) => { const m = (z0 + z1) / 2, d = z0 - z1; if (l < 2) { T.box(hex, 0, .02, m, W - .04, h, d, { skip: 'bk' }); return; } T.box(hex, 0, h - .06, m, W - .04, .07, d); for (const x of [-1.02, 0, 1.02]) for (const z of [z0 - .05, z1 + .05]) T.box(hex, x, 0, z, .06, h - .05, .06, { skip: 'tb', shade: .85 }); T.box(hex, 0, .1, z0 - .05, W - .1, .05, .04, { shade: .8 }); T.box(0x14243c, 0, .02, m - .06, W - .16, h - .1, d - .16, { skip: 'tb', shade: .5 }); };
  const wall = (T, l, y, k, z = -2.02) => { for (let i = 0; i < 4; i++) foam(T, l, -.81 + i * .54, y, z, max(1, round((2.45 - y) / .21) - [0, 4, 2, 6, 1, 5, 3][(i * 3 + k * 2) % 7]), .52 - .06 * ((i + k) % 2), .44, .21, k); };
  // ---- what stands behind the counter of fresh fish and shellfish, another for every stall: no two piles alike, some bays nearly empty so that one looks through to the next aisle
  //   piles: middle, width, how many, height of one box; more: what else is there
  const WALLS = [
    { piles: [[-.8, .52, 10, .21], [-.22, .6, 7, .21], [.42, .5, 11, .2], [.9, .36, 4, .28]] },
    { piles: [[-.74, .62, 6, .28], [-.1, .54, 9, .21], [.5, .6, 3, .21]], more: 'rack' },
    { piles: [[-.86, .44, 12, .17], [-.36, .5, 8, .21], [.72, .6, 9, .21]], more: 'gap' },
    { piles: [[-.6, .6, 4, .21], [.1, .52, 11, .21], [.74, .66, 6, .28]] },
    { piles: [[-.84, .46, 8, .21], [.3, .54, 5, .28], [.86, .46, 12, .17]], more: 'gap' },
    { piles: [[-.76, .6, 9, .21], [-.16, .5, 10, .2], [.36, .46, 6, .21], [.86, .44, 9, .21]] },
    { piles: [[-.9, .36, 5, .21], [.62, .6, 7, .28]], more: 'cold' },
    { piles: [[-.82, .5, 3, .21], [.8, .54, 2, .28]], more: 'low' }, { piles: [[-.5, .6, 2, .21], [.12, .54, 4, .21]], more: 'low' }, { piles: [[.84, .5, 5, .21]], more: 'low' },
  ];
  WALLS.forEach((q, k) => { for (const [n, y0] of [['wall', .02], ['back', 1.1]]) S[n + k] = make((T, l) => {
    const z = y0 > 1 ? -2.05 : -2.0; if (T.tiny && q.more !== 'low') { T.quad([-1.08, y0 > 1 ? .4 : 0, -1.78], [1.08, y0 > 1 ? .4 : 0, -1.78], [1.08, 1.8 + k % 3 * .15, -1.78], [-1.08, 1.8 + k % 3 * .15, -1.78], 0xffffff, .8, stack(T, 6, 0, k % 2)); return; }
    if (!l && y0 < 1) { for (const [i, [x, w, n, h]] of q.piles.entries()) { const X = w / 2 - .01, t = .02 + n * h, Z = -1.78 - .05 * ((i + k) % 3); T.quad([x - X, 0, Z], [x + X, 0, Z], [x + X, t, Z], [x - X, t, Z], 0xffffff, .72 + .1 * ((i + k) % 3), stack(T, min(6, n), 0, (k + i) % 2)).quad([x - X, t, Z], [x + X, t, Z], [x + X, t, Z - .4], [x - X, t, Z - .4], WHITE, .8); } }
    else for (const [i, [x, w, n, h]] of q.piles.entries()) { const m = max(1, n - round((y0 - .02) / h)); if (y0 > 1 && q.more === 'low' && i) continue; foam(T, l, x, y0, z - .05 * ((i + k) % 3), m, w, .44 - .04 * ((i * 2 + k) % 3), h, k + i); }
    if (y0 > 1 || T.tiny) return;
    if (q.more === 'rack') { for (const y of [.5, 1.0, 1.5]) { T.box(0x9aa3a8, .82, y, z, .56, .03, .44, { skip: 'k' }); if (l) T.box([0x2358a8, 0xb48a58, 0xc22a2c][y * 2 - 1], .76, y + .03, z, .34, .2, .32, { skip: 'bk', wrap: y > 1 ? 'crate-blue' : y > .6 ? 'carton' : 'basket-red' }); } for (const x of [.55, 1.09]) T.box(0x9aa3a8, x, 0, z + .2, .03, 1.85, .03, { skip: 'tb' }); }
    if (q.more === 'gap') { T.box(0x1f7a48, k > 2 ? -.3 : .16, 0, z, .46, .34, .4, { skip: 'bk', wrap: l ? 'crate-blue' : null }); if (l) { T.box(0xb48a58, k > 2 ? -.28 : .18, .34, z, .4, .26, .34, { skip: 'bk', wrap: 'carton' }); T.box(0x8d9599, k > 2 ? -.5 : -.06, 0, z + .18, .03, 1.5, .03, { skip: 'tb' }); T.box(0xd8dadb, k > 2 ? -.5 : -.06, .0, z + .2, .26, .06, .1, { skip: 'b' }); } }
    if (q.more === 'cold') { T.box(0xe6e9ea, -.24, 0, z, .8, 1.9, .5, { skip: 'bk' }); if (l) { T.box(0x2a63a8, -.24, 1.68, z + .255, .74, .14, .01, { skip: 'kb' }); T.box(0x8d9599, -.2, .7, z + .27, .03, .34, .03); T.box(0x7d878b, -.24, .02, z + .255, .74, .1, .01, { skip: 'kb' }); } }
    if (q.more === 'low') { T.box(0xb3babd, k === 9 ? -.3 : .5 - (k - 7) * 1.2, 0, z, .7, .8, .46, { skip: 'bk', wrap: l ? 'steel' : null }); if (l) { const x = k === 9 ? -.3 : .5 - (k - 7) * 1.2; T.tub(0x2358a8, x - .16, .8, z, .13, .17, .2, 8, { lid: 0x9ac6d8, full: .8 }); T.box(0xf4f6f6, x + .16, .8, z, .24, .12, .3, { skip: 'b' }); T.tub(0x33383c, x + .62, 0, z + .05, .15, .19, .4, 8, { lid: 0x15181a, full: .9 }); } }
  }); });
  // ---- hoses on the wet floor in front of the counters
  [0x2f6fb8, 0x2e8a50, 0xc9a51f].forEach((hex, k) => { S['hose' + k] = make((T, l) => { const n = l > 1 ? 20 : l ? 14 : 9, at = i => { const t = i / n; return [-1.7 + 3.3 * t + .25 * sin(t * 9 + k), .13 + .16 * sin(t * 7 + k * 2) + (t > .8 ? (t - .8) * 1.1 : 0)]; }; for (let i = 0; i < n; i++) { const [x, z] = at(i), [X, Z] = at(i + 1), L = hypot(X - x, Z - z), a = (Z - z) / L * .016, b = (X - x) / L * .016; T.quad([x + a, .004, z + b], [X + a, .004, Z + b], [X, .03, Z], [x, .03, z], hex, .75); if (l) T.quad([x, .03, z], [X, .03, Z], [X - a, .004, Z - b], [x - a, .004, z - b], hex, 1.05); } }); });
  // ---- people further off than the crowd of the street reaches: a plain figure with the same clothes and place, never nearer than a few metres
  const COAT = [0x2b2f36, 0x3a3f4a, 0x6a2f3c, 0x2c4a63, 0x5a5348, 0x7a2f2c, 0x3d5a49, 0x8a8478], HAIR = [0x15120f, 0x1d1814, 0x8a2a34, 0x23407a, 0x2a2622, 0x6d6a66];
  /** round shape through rings [x, y, z, half width, half depth, colour, colour of the front half], with soft shading */
  const lathe = (T, rings, n) => { const i0 = T.pos.length / 3; rings.forEach(([x, y, z, w, d, hex, front]) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * PI, c = front != null && cos(a) > .3 ? front : hex, m = .76 + .22 * cos(a) + .04 * sin(a * 2); T.pos.push(x + sin(a) * w, y, z + cos(a) * d); for (const v of [c >> 16 & 255, c >> 8 & 255, c & 255]) T.col.push(min(255, round(Math.sqrt(lin(v) * m) * 255))); T.col.push(255); const u = cells.plain; T.uv.push((u[0] + u[2]) / 2, (u[1] + u[3]) / 2); } }); for (let r = 1; r < rings.length; r++) for (let i = 0; i < n; i++) { const a = i0 + (r - 1) * n + i, b = i0 + (r - 1) * n + (i + 1) % n; T.idx.push(a, b, b + n, a, b + n, a + n); } };
  const SKIN = [0xc99a7c, 0xb98566, 0xd3a588];
  for (let k = 0; k < 12; k++) S['far' + k] = make((T, l) => {
    const sell = k < 6, coat = COAT[(k * 5 + 1) % 8], legs = sell ? 0x1b2026 : [0x20242c, 0x2f3542, 0x4a4338][k % 3], front = sell ? [0x9a2f6a, 0x24386f, 0x26292d, 0xb23a7c, 0x1f6a4a, 0x2a4c8c][k % 6] : null, n = l ? 10 : 6, m = l ? 7 : 4, few = q => l ? q : q.filter((_, i) => i !== 1), s = .95 + .03 * (k % 4), skin = SKIN[k % 3], hair = HAIR[k % 6], big = 1 + .12 * (k % 3), y = v => v * s;
    for (const e of [1, -1]) { lathe(T, few([[.1 * e, 0, .04, .05, .11, 0x15171a], [.1 * e, .1, 0, .06, .07, legs], [.1 * e, y(.48), .01, .075, .08, legs], [.09 * e, y(.86), 0, .1, .11, legs]]), m);
      const h = sell ? [.13 * e, 1.02, .4] : k % 2 ? [.24 * e, .8, .05] : [.1 * e, 1.0, .27], c = [.27 * e, y(1.06), .03]; lathe(T, few([[.19 * e, y(1.36), 0, .055, .06, coat], [.235 * e, y(1.26), 0, .06, .065, coat], [...c, .05, .055, coat], [(c[0] + h[0] * 2) / 3, (c[1] + h[1] * 2) / 3 + (h[1] > c[1] - .1 ? .045 : 0), (c[2] + h[2] * 2) / 3, .045, .045, sell ? 0xd9b01c : coat], [...h, .035, .035, sell ? 0xd9b01c : skin]].filter((_, i) => l || i !== 3)), m); }
    lathe(T, [...(sell ? [[0, .34, .02, .17 * big, .13, front, front]] : []), [0, y(.8), 0, .165 * big, .125, coat, front], [0, y(1.0), 0, .16 * big, .125, coat, front], [0, y(1.2), 0, .19 * big, .135, coat, front], [0, y(1.34), 0, .17, .105, coat], [0, y(1.4), 0, .075, .07, coat]], n);
    lathe(T, few([[0, y(1.38), .01, .055, .055, skin], [0, y(1.44), .02, .06, .065, skin], [0, y(1.49), .02, .078, .092, hair, skin], [0, y(1.57), .015, .083, .1, hair, skin], [0, y(1.6), .01, .09, .105, hair], [0, y(1.66), 0, .075, .085, hair], [0, y(1.69), 0, .02, .02, hair]].filter((_, i) => l || i !== 4)), n);
    if (k % 3 === 1) lathe(T, [[0, y(1.6), .1, .075, .07, hair], [0, y(1.62), .08, .075, .07, hair]], m); else if (k % 3 === 2) lathe(T, [[0, y(1.38), -.05, .095, .055, hair], [0, y(1.6), -.03, .095, .08, hair]], m);
  });
  const litter = (T, l, k) => { if (l) T.dusk([-1.1, .012, -.04], [1.1, .012, -.04], [1.1, .012, .34], [-1.1, .012, .34], 74).dusk([1.1, .012, -1.0], [-1.1, .012, -1.0], [-1.1, .012, -1.7], [1.1, .012, -1.7], 70); if (l < 2) return; const s = k % 2 ? 1 : -1; T.tub(0x22262a, s * .92, 0, -1.2, .13, .16, .32, 9, { lid: 0x3a3f44, full: .9 }); T.box(0x2f7fd0, s * .6, 0, -1.55, .3, .28, .3, { skip: 'b' }); T.tub(0x1f8a4a, -s * .5, 0, -1.5, .1, .13, .22, 9, { lid: 0x9ac6d8, full: .8 }); for (let i = 0; i < 5; i++) T.box(0x15171a, s * (.2 + i * .13), .005, -1.12 - .05 * sin(i * 1.7), .14, .022, .022, { skip: 'b' }); if (l > 2) T.box(0xd9dde0, s * .3, .85, -1.72, .2, .14, .12); };
  const net = (T, x, y, z, s = 1) => { T.quad([x - .012, y, z], [x + .012, y, z], [x + s * .5 + .012, y + .5, z - .16], [x + s * .5 - .012, y + .5, z - .16], 0xa9733a, .9); T.tub(0xb9c0c2, x - s * .08, y - .06, z, .05, .13, .09, 9, { lid: 0x8b9496, full: .6 }); };

  // from further off: the pictures on the front, the goods from above, the tanks and the wall of boxes behind, a board or two
  const far = (T, front, tops, backs, y0, foamY, board, own = true) => {
    if (T.tiny) { T.pic(front[0], 0, .2 + y0 / 2, -.03, 2.1, y0 + .3, { tilt: PI / 2, kind: front[2] || 255, shade: .85 }).pic(tops[0], -.54, .3 + y0, -.52, 1.05, .98, { tilt: .12 }).pic(tops[1], .54, .3 + y0, -.52, 1.05, .98, { tilt: .12 }); if (own) T.quad([-1.08, y0, -1.78], [1.08, y0, -1.78], [1.08, 2.1, -1.78], [-1.08, 2.1, -1.78], 0xffffff, .8, stack(T, 6)); return; }
    const up = a => ({ tilt: PI / 2, ...a }), n = tops.length, w = W / n; T.pic(front[0], -.54, .2 + y0 / 2, -.03, 1.08, y0, up({ kind: front[2] || 255, shade: .9 })).pic(front[1] || front[0], .54, .2 + y0 / 2, -.03, 1.08, y0, up({ kind: front[2] || 255, shade: .9 })); T.quad([-1.09, .01, -.05], [1.09, .01, -.05], [1.09, .2, -.03], [-1.09, .2, -.03], BLUE, .6);
    tops.forEach((k, i) => T.pic(k, -W / 2 + (i + .5) * w, .2 + y0 + .1, -.52, w - .03, .98, { tilt: .12 })); backs.forEach((k, i) => T.pic(k, (i - (backs.length - 1) / 2) * W / backs.length, (.5 + foamY) / 2 + .1, -1.73, W / backs.length - .03, foamY - .5, up({ kind: TANK, shade: .9 })));
    if (own) for (const [x, h] of [[-.55, 2.25], [.55, 1.95]]) for (const o of [-1, 1]) T.quad([x + o * .275 - .275, foamY + .1, -1.78], [x + o * .275 + .275, foamY + .1, -1.78], [x + o * .275 + .275, h + o * .1, -1.78], [x + o * .275 - .275, h + o * .1, -1.78], 0xffffff, .85, stack(T, min(6, round((h - foamY) / .21)), o + 1 >> 1)); if (board) T.pic(board, .1, .98, -.98, .9, .28, up({}));
  };
  // ---- live fish
  const live = [
    (T, l) => { base(T, l, -.02, -1.0, .36); tank(T, l, -.54, .36, -.5, 1.06, .4, .96, 'sideflat', 'flattop', { part: [0, .9] }); tank(T, l, .54, .36, -.5, 1.06, .4, .96, 'sidemix', 'rocktop', { part: [.1, 1], frame: 0x2f74c8 }); base(T, l, -1.72, -2.28, .5); tank(T, l, 0, .52, -2.0, 2.1, .6, .54, 'sidebig', null); tank(T, l, -.5, 1.24, -2.0, 1.1, .62, .54, 'sidemix', null, { frame: 0xf0c012 }); foam(T, l, .36, 1.18, -2.0, 6, .54, .44); foam(T, l, .86, 1.18, -2.0, 4, .44, .44); if (l) foam(T, l, -.5, 1.9, -2.0, 2, .6, .44); hand(T, l, 0, -.5, .92, -.94); if (l > 1) { pipe(T, .06, .3, -1.02, 1.1, .3); net(T, .7, .86, -.3, 1); } bench(T, l, .66); lamp(T, l, 0, 2.1, -1.1, 1.5); flag(T, l, 5, -.4, .16, .006, .66); },
    (T, l) => { base(T, l, -.02, -1.0, .3); tank(T, l, -.5, .3, -.5, 1.14, .74, .94, 'sidemix', 'rocktop'); if (l > 1) T.box(0xb27c46, .6, .3, -.5, .98, .3, .94, { skip: 'b' }); else T.box(0xb27c46, .6, .02, -.5, .98, .58, .94, { skip: 'bk' }); tray(T, l, 'salmon', .36, .6, -.27, .48, .44); tray(T, l, 'bream', .86, .6, -.27, .46, .44); tray(T, l, 'octopus', .36, .72, -.75, .48, .4); tray(T, l, 'squirt', .86, .72, -.75, .46, .4); hand(T, l, 3, .62, .98, -.94); tag(T, l, 0, .3, .8, -.12); tag(T, l, 6, .86, .8, -.12); base(T, l, -1.72, -2.28, .4); tank(T, l, 0, .42, -2.0, 2.1, .66, .54, 'sideflat', null, { frame: 0x2f74c8 }); tank(T, l, .5, 1.2, -2.0, 1.1, .66, .54, 'sidebig', null, { part: [0, .7] }); foam(T, l, -.76, 1.14, -2.0, 5, .5, .44); foam(T, l, -.24, 1.14, -2.0, 6, .5, .44); scale(T, l, -.6, .02, -1.32); if (l > 1) { pipe(T, -1.0, .3, -1.02, 1.2, .3); tray(T, l, 'ice', .7, 1.92, -2.0, .5, .4); } lamp(T, l, 0, 2.15, -1.0, 1.6); flag(T, l, 2, .6, .17, .006, .72); },
    (T, l) => { base(T, l, -.02, -1.0, .36); tank(T, l, 0, .36, -.5, 2.12, .56, .94, 'sidecrab', 'kingcrab'); base(T, l, -1.72, -2.28, .5); tank(T, l, 0, .52, -2.0, 2.1, .62, .54, 'sidecrab', null); wall(T, l, 1.18, 1); hand(T, l, 4, .56, 1.08, -.94, .5); tall(T, l, 0, -.98, 1.86, -1.7); if (l > 1) { pipe(T, .1, .3, -1.02, 1.2, .3); basin(T, l, 'bluecrab', -.74, .93, -.72, .24); } bench(T, l, .62); lamp(T, l, 0, 2.1, -.9, 1.7); flag(T, l, 1, .4, .16, .006, .7); },
    (T, l) => { base(T, l, -.02, -.5, .22); for (const [i, n] of [[0, 'conch'], [1, 'abalone'], [2, 'squirt']]) crate(T, l, n, -.72 + i * .72, .22, -.26, .62, .42, .17, ['basket-red', 'crate-blue', 'basket-red'][i]); tank(T, l, 0, .46, -.76, 2.12, .46, .5, 'sideflat', 'flattop', { frame: 0x2f74c8 }); if (l < 2) T.box(BLUE, 0, .02, -.76, 2.1, .4, .5, { skip: 'bk' }); else base(T, l, -.52, -1.0, .44); base(T, l, -1.72, -2.28, .4); tank(T, l, -.52, .42, -2.0, 1.06, .8, .54, 'sidebig', null, { frame: 0xf0c012, part: [.1, .8] }); tank(T, l, .54, .42, -2.0, 1.06, .8, .54, 'sidemix', null, { part: [0, .7] }); foam(T, l, -.7, 1.26, -2.0, 4, .56, .44); foam(T, l, -.1, 1.26, -2.0, 5, .56, .44); if (l) T.box(0xd9dde0, .66, 1.26, -2.0, .7, .5, .42, { wrap: 'carton' }); hand(T, l, 2, 0, .66, -.46, .4); hand(T, l, 9, .7, 1.06, -.9, .5); tag(T, l, 9, -.72, .46, -.1); tag(T, l, 2, .72, .46, -.1); scale(T, l, -.62, .02, -1.32); if (l > 1) { pipe(T, .98, .3, -1.04, 1.1, .3); net(T, -.3, .98, -.7, -1); } lamp(T, l, 0, 2.1, -1.0, 1.5); },
    (T, l) => { base(T, l, -.02, -1.0, .5, 0xdfe3e3); tank(T, l, -.36, .5, -.5, 1.38, .5, .94, 'sidebig', 'rocktop', { frame: 0xf4f6f6 }); if (l) { foam(T, l, .7, .5, -.72, 2, .62, .44); } tray(T, l, 'octopus', .7, .5, -.24, .62, .44, .16); base(T, l, -1.72, -2.28, .3); for (const y of [.32, 1.04]) tank(T, l, 0, y, -2.0, 2.1, .6, .54, y > 1 ? 'sidemix' : 'sideflat', null, { frame: 0x2f74c8 }); foam(T, l, -.6, 1.72, -2.0, 3, .6, .44); foam(T, l, .1, 1.72, -2.0, 4, .6, .44); foam(T, l, .74, 1.72, -2.0, 2, .5, .44); tall(T, l, 2, .99, 1.7, -1.7); hand(T, l, 1, .7, .84, -.42, .42); bench(T, l, -.5); if (l > 1) pipe(T, .36, .4, -1.02, 1.0, .3); lamp(T, l, 0, 2.05, -.8, 1.4); flag(T, l, 3, -.3, .24, .006, .6); },
  ];
  const LF = [[['sideflat', 'sidemix', TANK], ['flattop', 'rocktop'], ['sidebig', 'sidemix'], .4, 1.7, 'hand0'], [['sidemix', 'foam', TANK], ['rocktop', 'salmon', 'bream'], ['sideflat', 'sidebig'], .5, 1.3, 'hand3'], [['sidecrab', '', TANK], ['kingcrab', 'kingcrab'], ['sidecrab'], .55, 1.2, 'red1'], [['basket-red', 'crate-blue'], ['conch', 'flattop', 'squirt'], ['sidebig', 'sidemix'], .3, 1.3, 'hand9'], [['sidebig', '', TANK], ['rocktop', 'octopus'], ['sidemix'], .6, 1.7, 'red3']];
  live.forEach((f, k) => { S['live' + k] = make((T, l) => { if (!l) return far(T, ...LF[k]); f(T, l); litter(T, l, k); }); });
  // ---- fresh fish on ice, in steps of foam boxes
  [['mackerel', 'hairtail', 'croaker', 'bream', 'squid', 'shrimp', 'mackerel', 'hairtail'], ['salmon', 'salmon', 'bream', 'mackerel', 'octopus', 'croaker', 'salmon', 'squid'], ['croaker', 'croaker', 'hairtail', 'squid', 'bream', 'mackerel', 'shrimp', 'salmon'], ['squid', 'shrimp', 'octopus', 'bluecrab', 'mackerel', 'hairtail', 'croaker', 'ice']].forEach((q, k) => { S['fresh' + k] = make((T, l) => { if (!l) return far(T, ['foam', ''], q.slice(0, 4), [], .28, .1, 'hand' + (6 + k % 3), false);
    base(T, l, -.02, -.52, .38); if (l < 2) T.box(BLUE, 0, .02, -.76, W - .04, .56, .48, { skip: 'bk' }); else base(T, l, -.52, -1.0, .58);
    for (let i = 0; i < 8; i++) { const x = -.8 + i % 4 * .533, b = i > 3; tray(T, l, q[i], x, b ? .58 : .38, b ? -.76 : -.27, .515, .44, .13); tag(T, l, i * 3 + k, x + .1, (b ? .58 : .38) + .2, (b ? -.76 : -.27) + .16); }
    hand(T, l, 6 + k % 3, -.3, .98, -.96, .5); if (k % 2) hand(T, l, 8, .55, .98, -.96, .42); bench(T, l, .66); scale(T, l, -.7, .02, -1.36); if (k === 1) tall(T, l, 3, -.99, 1.7, -1.72); lamp(T, l, 0, 2.05, -.75, 1.7); if (k < 2) flag(T, l, [6, 7, 7, 6][k], [-.4, .4, 0, .3][k], .2, .006, .62); if (l > 1) { tray(T, l, 'ice', -.7, .0, .24, .5, .4, .2); }
    litter(T, l, k);
  }); });
  // ---- shellfish: baskets in two steps, sacks and a tank behind
  [['conch', 'abalone', 'clam', 'oyster', 'scallop', 'razor'], ['clam', 'razor', 'octopus', 'conch', 'squirt', 'abalone'], ['oyster', 'scallop', 'squirt', 'clam', 'shrimp', 'conch'], ['abalone', 'conch', 'octopus', 'scallop', 'clam', 'bluecrab']].forEach((q, k) => { S['shell' + k] = make((T, l) => { if (!l) return far(T, ['basket-red', 'crate-blue'], q.slice(0, 3), [k % 2 ? 'sideflat' : 'sidemix'], .28, 1.1, 'hand' + [2, 1, 9, 2][k], false);
    base(T, l, -.02, -.52, .3); if (l < 2) T.box(BLUE, 0, .02, -.76, W - .04, .52, .48, { skip: 'bk' }); else base(T, l, -.52, -1.0, .54);
    for (let i = 0; i < 6; i++) { const b = i > 2, x = -.72 + i % 3 * .72, y = b ? .54 : .3, z = b ? -.76 : -.27; if ((i + k) % 3 === 1) basin(T, l, q[i], x, y, z, .245, 0xb3202a); else crate(T, l, q[i], x, y, z, .62, .42, .16, ['basket-red', 'basket-brown', 'crate-blue'][(i * 2 + k) % 3]); tag(T, l, i * 5 + k, x + .12, y + .24, z + .14, .12); }
    for (let i = 0; i < 5; i++) { const n = l > 1 ? 8 : 5; T.tub(0xffffff, -.84 + i * .42, 0, -1.62 - i % 2 * .05, .17, .09, .44, n, { wrap: l ? 'sack' : null, lid: 0x5a2420, full: 1 }); }
    base(T, l, -1.86, -2.3, .5); tank(T, l, 0, .52, -2.06, 2.1, .5, .46, k % 2 ? 'sideflat' : 'sidemix', null, { frame: 0x2f74c8 }); hand(T, l, [2, 1, 9, 2][k], .1, .94, -.98, .5); tall(T, l, [3, 1, 3, 0][k], k % 2 ? .99 : -.99, 1.76, -1.8); lamp(T, l, 0, 2.05, -.75, 1.7); if (k % 2 < 1) flag(T, l, [4, 3, 4, 3][k], .2, .16, .006, .66); if (l > 1) { basin(T, l, q[4], -.8, 0, .26, .25); if (k % 2) basin(T, l, q[0], .8, 0, .26, .25, 0x2a5aa8); } litter(T, l, k);
  }); });
  // ---- frozen: chest freezers with glass lids, cartons behind
  [0, 1, 2].forEach(k => { S['frozen' + k] = make((T, l) => {
    const q = [['shrimp', 'squid', 'bluecrab', 'mackerel'], ['hairtail', 'octopus', 'shrimp', 'croaker'], ['kingcrab', 'shrimp', 'salmon', 'squid']][k]; if (!l) return far(T, ['foam2', ''], q, [], .6, .1, 'red' + [6, 0, 1][k]);
    for (const s of [-1, 1]) { const x = s * .54; T.box(0xf1f3f3, x, .06, -.52, 1.04, .74, .88, { skip: 'tb' }); for (const o of [0, 1]) heap(T, l, q[(s + 1) + o], x - .25 + o * .5, .62, -.52, .47, .8, { shade: .95 }); if (l) T.quad([x - .5, .8, -.1], [x + .5, .8, -.1], [x + .5, .8, -.94], [x - .5, .8, -.94], GLASS, 1, null, 40); if (l > 1) { T.box(0x33383c, x, .09, -.078, .92, .13, .012, { skip: 'kb' }); T.box(0xaeb6ba, x, .79, -.52, .035, .03, .88); T.box(0xaeb6ba, x, .78, -.095, 1.04, .035, .03).box(0xaeb6ba, x, .78, -.945, 1.04, .035, .03); T.box(0x2a63b5, x, .62, -.078, 1.03, .1, .008, { skip: 'kb' }); } tag(T, l, 3 + k + s, x + .2, .88, -.2, .13); }
    for (let i = 0; i < 4; i++) { const n = 5 + (i * 3 + k) % 3; if (l < 2) { T.box(WOOD, -.81 + i * .54, .02, -2.0, .52, n * .3, .46, { skip: l ? 'bfk' : 'bk' }); if (l) for (let j = 0; j < n; j++) T.pic((i + j + k) % 4 ? 'carton' : 'foam', -.81 + i * .54, .17 + j * .3, -1.77, .52, .29, { tilt: PI / 2, shade: .8 + .07 * ((i + j * 2) % 3) }); } else for (let j = 0; j < n; j++) T.box(WOOD, -.81 + i * .54 + .01 * ((j * 3 + i) % 3), .02 + j * .3, -2.0, .52, .292, .46, { skip: 'b', wrap: (i + j + k) % 4 ? 'carton' : 'foam', shade: .85 + .07 * ((i + j * 2) % 3) }); }
    bench(T, l, .66); scale(T, l, -.6, .02, -1.36); lamp(T, l, 0, 2.05, -.7, 1.7); hand(T, l, 8, -.4, 1.0, -.98, .5); flag(T, l, [6, 0, 1][k], .5, 1.0, -.96, .7); litter(T, l, k); if (l > 1) foam(T, l, -.84, 0, .24, 2, .46, .34);
  }); });

  // ---- lit boxes over the stalls, black metal on a post from a steel frame: the trade and the number in thin lit letters above a line of the same colour, below
  // them the lit panel with the name and a row of digits. The narrow sides say the same, darker. Boxes of the numbers 2-1 and up have a lit blue strip above
  const sign = (T, l, trade, name, second) => {
    const x = 0, y = 2.4, z = -.3, w = .9, h = .84, d = .42, head = .25, E = LAMP, p = h - head - .07, k = seedOf(name + trade), [led, sheet] = TONE[trade], cell = name ? 'n-' + trade + '-' + name : 'tubes', digits = 'p-' + k % 5, [ink, edge] = trade === 'live' ? [k % 7 === 3 ? 0xfbfbd0 : 0xffee3c, 'live'] : trade === 'fresh' ? [k % 3 === 1 ? 0x7a3fe0 : 0xc04be0, 'fresh'] : trade === 'shell' ? k % 4 === 2 ? [0x4a30d8, 'white'] : [0xffffff, 'shell'] : [0xfbeffc, 'frozen'], off = k % 23 === 5 ? 0x8a8a8a : 0xffffff; // a few are switched off
    if (l) { T.box(DARK, x, y, z, w, h, d, { shade: .5 }); T.box(DARK, x, y + h, z, .045, 1.2, .045, { skip: 'tb', shade: .8 }); T.box(0x9aa3a8, x, y + 1.2, z, W, .045, .045, { skip: 'lrb' }); if (l > 1) { T.box(0x9aa3a8, W / 2 - .02, y + 1.2, z - .55, .045, .045, 1.1, { skip: 'b' }); if (k % 3) T.quad([x + w * .3, y + h, z], [x + w * .3 + .012, y + h, z], [x + w * .5 + .012, y + 1.2, z - .1], [x + w * .5, y + 1.2, z - .1], 0x16181a, 1); } }
    const face = (o, s, width, dark, t) => { const Q = (c, a, b, u, v, hex, kind, lift = 0) => { const P = r => t ? [x + s * (w / 2 + .006 + lift), 0, z - s * r] : [x + s * r, 0, o + s * lift]; const q = [P(a), P(b), P(b), P(a)]; q[0][1] = q[1][1] = y + u; q[2][1] = q[3][1] = y + v; T.quad(...q, hex, 1, c, kind); }, m = width / 2 - (l ? .04 : 0), mix = dark ? (off & 0x7f7f7f) : off;
      if (!name) Q('tubes', -m, m, .035, .035 + p, 0xffffff, E); else if (T.tiny || !l && t) { Q(cell, -m, m, .035 + p * .29, .035 + p, mix, E); Q('bg-' + trade, -m, m, .035, .035 + p * .29, mix, E); }
      else { const at = r => t ? (a, b) => [x + s * (w / 2 + .012), y + b, z - s * a] : (a, b) => [x + s * a, y + b, o + s * .006], dim = c => dark || off !== 0xffffff ? c >> 1 & 0x7f7f7f : c, low = dark || off !== 0xffffff ? 1 : 0;
        Q('bg-' + trade, -m, m, .035, .035 + p, mix, E); T.word(name, at(), -m * .93, m * .93, .035 + p * .37, .035 + p * .93, dim(ink), WORDS[edge] + low); Q(digits, -m * .96, m * .96, .037, .035 + p * .30, dim({ live: 0xf4f6ff, fresh: 0x16204a, shell: 0x3222b0, frozen: 0xffe98a }[trade]), WORDS.bare, .006); if (l) Q('plain', -m * .9, m * .9, .035 + p * .315, .035 + p * .33, dim(trade === 'fresh' ? 0xf2fff0 : 0xdfe6ff), E, .012); }
      if (!l) { Q('plain', -width / 2, width / 2, .035 + p, h, second && !dark ? sheet : 0x0b0c0e, second && !dark ? E : 255); return; }
      if (second) Q('plain', -m, m, h - head + .035, h - .035, dark ? 0x0e0b6a : sheet, E); else if (!dark || l > 1) Q('plain', -m + .02, m - .02, h - head + .012, h - head + .028, dark ? led >> 1 & 0x7f7f7f : led, E);
      if (!t && l) Q('h-' + trade, -.35, -.03, h - head + .035, h - .03, second ? sheet : led, second ? LAMP + 1 : LED, .006); };
    const deep = T.tiny ? .02 : d / 2 + .006; face(z + deep, 1, w, false); face(z - deep, -1, w, false); if (!T.tiny) for (const s of [1, -1]) face(0, s, d, true, true);
    if (!l) { if (!T.tiny) T.quad([-w / 2, y + .03, z - d / 2], [w / 2, y + .03, z - d / 2], [w / 2, y + .03, z + d / 2], [-w / 2, y + .03, z + d / 2], 0x17191b, .7); return; }
    // what hangs at this stall with the name of the shop, or the pictures of plates that many counters have
    if (TALL[name]) banner(T, name, TALL[name], -.96, 1.66, -.98, .3, 1.4);
    if (WIDE[name]) { const q = WIDE[name], at = (a, b) => [.16 + a, 2.02 + b, -1.642]; T.pic('foam2', .16, 2.02, -1.66, 1.35, .5, { tilt: PI / 2, hex: rgb(q[0]) }); T.word(name, at, -.6, .6, -.06, .2, rgb(q[1])); T.pic(q[2] ? 'w-' + name : 'p-' + k % 5, .16, 1.88, -1.642, q[2] ? 1.1 : .9, .15, { tilt: PI / 2, hex: rgb(q[3] && q[2] ? q[3] : q[1]), kind: WORD }); if (l > 1) T.box(0x8d9599, .16, 2.27, -1.67, 1.45, .02, .02); }
    // every shop keeps something else over its boxes: a shelf with baskets and bags, more boxes, a cold store, work clothes
    const at = (k >> 3) % 3 - 1; if (k % 4 === 0) { T.box(0xdfe2e2, at * .5, .02, -1.98, .66, 1.86, .52, { skip: 'bk' }); if (l > 1) { T.box(0x2a63a8, at * .5, 1.66, -1.715, .6, .12, .01, { skip: 'kb' }); T.box(0x8d9599, at * .5 + .02, .1, -1.715, .015, 1.5, .012, { skip: 'kb' }); T.box(0x9aa3a8, at * .5 + .1, .8, -1.69, .03, .3, .03); } }
    else if (k % 4 === 1) { T.box(0xb9b2a2, at * .4, 1.72, -1.86, 1.2, .03, .4); for (let i = 0; i < 4; i++) T.box([0xc22a2c, 0x2358a8, 0xe0b01c, 0x2f7d46, 0xb48a58, 0xf0f0ea][(k + i * 5) % 6], at * .4 - .45 + i * .3, 1.75, -1.86, .2 + .02 * ((k + i) % 4), .1 + .05 * ((k >> i) % 4), .28, { skip: 'b', wrap: l > 1 && (k + i) % 3 === 0 ? 'carton' : null }); }
    else if (k % 4 === 2 && l > 1) { T.box(0xb9bfc2, -.95, 1.92, -1.55, .02, .02, .62); for (const [i, c] of [[0x24386f, 0x9a2f5e, 0x26292d], [0xd9661f, 0x3a3f45, 0x1f6a4a], [0xb23a7c, 0x26292d], [0x2a4c8c, 0xc9b23a, 0x55402f]][(k >> 4) % 4].entries()) { // rubber coats and aprons on hooks, in folds
      const z = -1.34 - i * .2, h = .58 + .13 * ((k + i * 2) % 3), n = 4; for (let j = 0; j < n; j++) { const A = (j / n - .5), B = ((j + 1) / n - .5), f = j % 2 ? .035 : 0, g = .035 - f; T.quad([-.93 + f, 1.9 - h, z - A * .15], [-.93 + g, 1.9 - h, z - B * .15], [-.94 + g * .3, 1.9, z - B * .1], [-.94 + f * .3, 1.9, z - A * .1], c, j % 2 ? [.6, .75, .9, .8] : [.95, .7, .85, 1]); } } }
    if (l > 1 && k % 3 < 2) { const X = (k >> 2) % 2 ? .55 : -.5; T.box(0x16181a, X, 2.1, -.62, .01, 1.5, .01, { skip: 'tb' }); T.box(0xd5dadb, X, 1.98, -.62, .3, .05, .2, { skip: 'b' }); T.quad([X - .13, 1.975, -.7], [X + .13, 1.975, -.7], [X + .13, 1.975, -.54], [X - .13, 1.975, -.54], 0xe4fbff, 1, null, E); }
    if (trade === 'live' && k % 5 < 2) { T.pic('plates' + k % 5 * 2, .8, 1.2, -.92, .56, .75, { tilt: 1.4 }); if (l > 1) T.quad([1.08, .83, -.875], [.52, .83, -.875], [.52, 1.57, -1.0], [1.08, 1.57, -1.0], 0x2a63a8, .6); } else if (trade === 'live' && k % 5 === 3) T.pic('plates1', .05, .3, .014, 1.3, .52, { tilt: PI / 2 });
  };
  for (const [t, name] of [...NAMES, ...Object.keys(TONE).map(t => [t, ''])]) for (const second of t === 'live' ? [0, 1] : [0]) S['s-' + t + second + name] = make((T, l) => sign(T, l, t, name, second));

  // ---- auction hall
  const LOTPIC = { common: 'mackerel', shell: 'conch', choice: 'bream', live: 'flattop' }, PAIR = { common: ['mackerel', 'hairtail'], shell: ['conch', 'clam'], choice: ['bream', 'croaker'], live: ['flattop', 'rocktop'] };
  for (const [k, p] of Object.entries(LOTPIC)) S['lot-' + k] = make((T, l) => { // a run of boxes, two deep
    if (!l) { T.box(WHITE, 0, 0, 0, 3.6, .16, 1.0, { skip: 'btlr', wrap: k === 'shell' ? 'basket-brown' : 'foam2' }); for (const x of [-1.2, 0, 1.2]) for (const z of [-.24, .24]) T.pic(p, x, .16, z, 1.18, .44); return; }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = -1.5 + i * .6, z = -.24 + j * .48, h = k === 'live' ? .34 : .16; const n = PAIR[k][(i + j) % 5 > 3 ? 1 : 0]; if (k === 'live') { T.box(0x2b6fae, x, 0, z, .56, h, .44, { skip: 'tb', wrap: 'crate-blue' }); T.pic(n, x, h - .04, z, .53, .41, { kind: WATER }); } else if (k === 'shell') crate(T, l, n, x, 0, z, .56, .44, .18, 'basket-brown'); else { const u = (i * 5 + j * 3 + i % 2) % 3 * .17; if (u) T.box(WHITE, x, 0, z, .57, u, .45, { skip: 'tb', wrap: 'foam', shade: .9 }); tray(T, l, n, x, u, z, .57, .45, h); } if (l > 1 && i % 2 === j && k === 'live') T.box(0xfdfdf8, x, h - .015, z + .1, .16, .004, .1, { skip: 'b' }); }
  });
  S.pallets = make((T, l) => { for (const [x, c, n] of [[-.65, 0x7d2a22, 9], [.65, 0x2f6636, 7]]) for (let i = 0; i < (l ? n : 1); i++) T.box(c, x, .01 + i * .15, 0, 1.1, l ? .12 : n * .15, 1.1, { skip: 'b', shade: .85 + .15 * (i % 2) }); });
  S.crates = make((T, l) => { for (let x = 0; x < 3; x++) for (let i = 0; i < (l ? 6 - x : 1); i++) T.box(x === 1 ? 0x2d6fa8 : YEL, -.62 + x * .62, .01 + i * .27, 0, .58, l ? .25 : (6 - x) * .27, .42, { skip: 'b', shade: .84 + .16 * (i % 2), wrap: x === 1 && l ? 'crate-blue' : null }); });
  S.foams = make((T, l) => { for (let x = 0; x < 4; x++) foam(T, l, -1 + x * .66, 0, 0, 7 + x * 5 % 4, .62, .44); });
  S.fork = make((T, l) => { T.box(0xc8351f, 0, .22, -.2, 1.0, .62, 1.5).box(DARK, 0, .84, -.62, .8, .3, .6); for (const x of [-.44, .44]) { T.box(DARK, x, .84, .42, .06, 1.3, .06).box(DARK, x, .84, -.86, .06, 1.3, .06).box(0x3a3f43, x * .6, .06, .62, .08, 1.9, .08).box(0x55595c, x * .6, .05, 1.15, .1, .05, 1.05); if (l) T.box(0x111111, x * 1.1, 0, .32, .16, .46, .46).box(0x111111, x * 1.1, 0, -.68, .14, .38, .38); } T.box(0x2b2e31, 0, 2.12, -.22, 1.0, .05, 1.36); });
  S.cart = make((T, l) => { T.box(0x2b6fae, 0, .22, 0, .7, .07, 1.2, { skip: '' }); T.box(STEEL, 0, .28, -.58, .6, .72, .04); if (l) for (const x of [-.27, .27]) for (const z of [-.42, .42]) T.box(0x1b1b1b, x, 0, z, .07, .2, .2, { skip: 'b' }); foam(T, l, 0, .29, .1, 3, .6, .42); });
  S.stand = make((T, l) => { // the raised stand on wheels of the auctioneer
    T.box(0x6b7378, 0, .3, 0, 2.2, .5, 1.3); T.box(0x3d5f8f, 0, .8, .58, 2.2, .62, .06); for (const x of [-1.07, 1.07]) T.box(STEEL, x, .8, 0, .05, .9, 1.2); T.box(STEEL, 0, .12, -.9, 1.0, .22, .4); if (l) for (const x of [-.8, .8]) for (const z of [-.45, .45]) T.box(0x151515, x, 0, z, .16, .34, .34, { skip: 'b' }); T.box(0xdfe5e8, .5, 1.42, .5, .5, .03, .3); });
  S.board = make((T, l) => { T.box(0x15181b, 0, 0, 0, 5.2, 1.7, .22); for (const x of [-2, 2]) T.box(DARK, x, 1.7, 0, .06, .8, .06, { skip: 'tb' }); });

  // ---- second floor
  S.table = make((T, l) => { // dark stone top on a steel foot, wooden chairs with black seats, a warm lamp above
    T.box(0x4b4846, 0, .705, 0, .84, .04, 1.44); if (!l) { T.box(0x6b4a30, 0, 0, 0, 1.6, .46, 1.3, { skip: 'b' }); T.box(0xffe2b0, 0, 1.95, 0, .3, .12, .3, { kind: LAMP }); return; } T.box(0x8a5f38, 0, .69, 0, .87, .03, 1.47); T.box(0x26282a, 0, 0, 0, .1, .7, .8, { skip: 'tb' }).box(0x26282a, 0, 0, 0, .5, .03, 1.1);
    for (const s of [-1, 1]) for (const z of [-.36, .36]) { const x = s * .74; T.box(0x232323, x, .43, z, .4, .05, .4); T.box(0xa06c3c, x, .395, z, .42, .035, .42); if (l < 2) { T.box(0xa06c3c, s * .93, .6, z, .03, .34, .4, { skip: 'b' }); for (const [a, b] of [[.56, -.17], [.56, .17], [.92, -.17], [.92, .17]]) T.quad([s * a - .02, 0, z + b], [s * a + .02, 0, z + b], [s * a + .02, .42, z + b], [s * a - .02, .42, z + b], 0x8f5e33, .9).quad([s * a, 0, z + b + .02], [s * a, 0, z + b - .02], [s * a, .42, z + b - .02], [s * a, .42, z + b + .02], 0x8f5e33, .8); continue; } for (const b of [-.18, .18]) { T.box(0x8f5e33, s * .93, 0, z + b, .035, .92, .035, { skip: 'b' }); T.box(0x8f5e33, s * .56, 0, z + b, .035, .4, .035, { skip: 'tb' }); } for (const y of [.58, .72, .85]) T.box(0xa8733f, s * .935, y, z, .022, .075, .36); }
    T.box(0x1d1d1d, 0, 2.05, 0, .012, 1.1, .012, { skip: 'tb' }); T.tub(0x2b2622, 0, 1.86, 0, .2, .05, .2, l > 1 ? 14 : 8); T.tub(0xffe0a8, 0, 1.875, 0, .15, .15, .02, 8, { lid: 0xffe0a8, full: 0, kind: LAMP });
    if (l > 1) { T.box(0xc9cdcb, .3, .745, .5, .16, .09, .1).box(0x6e4a2c, .3, .745, .62, .22, .05, .07).tub(0x8a2218, .35, .745, .4, .03, .03, .13, 9, { lid: 0x2a2a2a, full: 1 }).tub(0x26180f, .27, .745, .4, .025, .02, .12, 9, { lid: 0xb3202a, full: 1 }); T.tub(0xdce9ee, .32, .745, .27, .055, .05, .22, 12, { lid: 0xf2f6f8, full: .9 }); }
  });
  S.feast = make((T, l) => { // sliced fish on a plate shaped like a fish, side dishes and soup between two people
    const y = .75, z = -.36; if (!l) return; T.pic('sides', 0, y, z - .02, .66, .33); T.pic('sashimi', 0, y + .012, z + .03, .56, .28); T.tub(0x9aa0a4, 0, y, z + .37, .15, .17, .07, l > 1 ? 14 : 8, { pic: 'soup', full: .9 });
    if (l > 1) { T.box(0xeef0ee, -.3, y, z + .3, .012, .008, .2).box(0xc7ccce, .3, y, z + .3, .03, .006, .18); T.tub(0x2f7d46, .26, y, z + .52, .03, .03, .15, 9).tub(0x2f7d46, .26, y + .15, z + .52, .03, .012, .07, 9, { lid: 0xc9ced0, full: 1 }); for (const x of [-.24, .16]) T.tub(0xdfeaee, x, y, z + .54, .02, .025, .05, 8, { lid: 0xf4f8fa, full: .7 }); }
  });
  const shop = (k, a, b, hex) => { S[k] = make((T, l) => {
    T.box(hex, 0, .04, -.5, 2.64, .7, .95, { skip: 'b', top: l ? null : a }); if (!l) { T.box(0x6b5a48, 0, .1, -2, 2.6, 1.7, .4, { skip: 'kb' }); return; }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -.96 + i * .64, z = -.28 - j * .46; T.box(k === 'salted' ? 0xe8e8e4 : 0xd9c08a, x, .74 + j * .1, z, .58, .12, .42, { skip: 'tb' }); T.pic((i + j) % 2 ? a : b, x, .84 + j * .1, z, .54, .38, { tilt: .1 }); }
    for (let j = 0; j < 3; j++) { T.box(0x8a6f50, 0, .5 + j * .55, -2.0, 2.6, .03, .36); if (l > 1) for (let i = 0; i < 5; i++) T.box([0xc9a56a, 0xb8341c, 0xe0d2b0][(i + j) % 3], -1.05 + i * .52, .53 + j * .55, -2.0, .4, .3, .26, { skip: 'b', wrap: (i + j) % 3 ? null : 'carton' }); } T.box(0x5a4634, 0, .02, -2.2, 2.66, 2.3, .04);
    T.box(0x24405f, 0, 2.32, -.3, 2.6, .46, .1, { kind: LAMP }); T.pic('t-' + k, 0, 2.55, -.245, .8, .4, { tilt: PI / 2, hex: 0x24405f, kind: LAMP + 1 }); T.box(0xfff6dc, 0, 2.25, -1.0, 2.0, .05, .07, { kind: LAMP, skip: 't' });
  }); };
  shop('dried', 'dry', 'squid', 0x6d4a30); shop('salted', 'jar', 'jar', 0xb9bec1); shop('knife', 'blade', 'blade', 0x3a2f28); shop('fried', 'fry', 'fry', 0xb9bec1);
  // boards over the fronts of the restaurants: ground, name, number plate
  for (const n of new Set(EAT)) S['eat-' + n] = make(T => { const [g, i, , no, end] = FRONT[n], w = no ? 1.74 : end ? 1.84 : 2.1; T.pic('foam2', 0, 0, 0, 2.2, .62, { tilt: PI / 2, hex: rgb(g) }); T.pic('e-' + n, no ? .2 : end ? -.16 : 0, 0, .018, w, w * .24, { tilt: PI / 2, hex: rgb(i), kind: WORD }); if (end) T.pic('plain', .93, 0, .012, .34, .62, { tilt: PI / 2, hex: rgb(end) }); if (no) { T.pic('plain', -.88, 0, .012, .3, .34, { tilt: PI / 2, hex: 0xb59a55 }); T.word(String(no), (a, b) => [-.88 + a, b, .026], -.12, .12, -.12, .12, 0x1c1710); } });
  S.kitchen = make((T, l) => { // serving hatch at the back of a restaurant, 9 m wide
    T.box(0xd9d4c8, 0, 0, 0, 8.6, 1.02, .5, { skip: 'b' }); T.box(0x8a5f38, 0, 1.02, 0, 8.7, .05, .62); if (!l) return; T.box(STEEL, 0, 0, -1.72, 8.4, .9, .6, { skip: 'b' }); T.box(STEEL, -1.5, 1.9, -1.6, 4.4, .5, .9); for (let i = 0; i < 6; i++) T.tub(0xa8adb0, -3.4 + i * .8, .9, -1.72, .19, .2, .26, 8, { lid: i % 2 ? 0x9a2a14 : 0xb9bec0, full: .9 }); for (let i = 0; i < 5; i++) T.box(WHITE, 1.4 + i * .5, 1.07, 0, .24, .06 + .05 * (i % 3), .24, { skip: 'b' }); T.board('fee', -2.6, 1.24, .1, 1.2, .3); T.box(0xdfe4e6, 3.4, 0, -1.7, .8, 1.9, .7, { skip: 'b' });
  });
  return S;
}
export { F1 };
