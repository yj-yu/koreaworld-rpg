// How a signboard of Jungbu or Bangsan is written down (jungbu-signs.js) and turned into pieces for the shop sign maker (kit/signs.js).
//   bd(width m, height m, ground colour, [pieces], how): a board on the wall. how: u, v: moved from the middle of the front (m), d: thickness, age, lit
//   rd(diameter, ground, rim, [pieces]), sq(width, height, ground, [pieces]): hang over the lane, read from both sides. how: u along the wall, o out from it, v up
//   Pieces take room from the board in the order written: top, foot, left, right strips, then nm: the name fills what is left. pan, txt, num, dot, up are set at shares
//   of the board from its upper left corner. '|' in words stands for the raised dot. Telephone numbers are never copied: num writes figures of the exchange 000, which does not exist.
const { min, max } = Math, raised = s => s.replaceAll('|', '\u00b7'), adv = c => (c === ' ' ? .3 : /[0-9.,|()#]/.test(c) ? .5 : /[A-Za-z]/.test(c) ? .62 : .93);
export const long = s => [...s].reduce((a, c) => a + adv(c), 0);
export const top = (t, ink, bg, h = .2, f = 9) => ({ k: 'top', t, ink, bg, h, f }), foot = (t, ink, bg, h = .2, f = 9) => ({ k: 'foot', t, ink, bg, h, f });
export const left = (t, ink, bg, w = .2, f = 9) => ({ k: 'left', t, ink, bg, w, f }), right = (t, ink, bg, w = .2, f = 9) => ({ k: 'right', t, ink, bg, w, f });
/** name: words, or [[words, ink]...]; o: h share of the room, w share of the room, r: colour of the sides of raised letters, d: how thick, edge: colour round the letters */
export const nm = (t, ink, f = 9, o = {}) => ({ k: 'nm', t, ink, f, ...o });
export const pan = (x0, y0, x1, y1, col) => ({ k: 'pan', x0, y0, x1, y1, col }), txt = (t, x, y, w, h, ink, f = 9) => ({ k: 'txt', t, x, y, w, h, ink, f }), up = (t, x, y0, y1, w, ink, f = 9) => ({ k: 'up', t, x, y0, y1, w, ink, f });
export const num = (x, y, h, ink, n = 0) => ({ k: 'num', x, y, h, ink, n }), dot = (x, y, r, col) => ({ k: 'dot', x, y, r, col });
export const bd = (w, h, bg, e, o = {}) => ({ w, h, bg, e, ...o }), rd = (w, bg, rim, e, o = {}) => ({ round: rim, hang: 1, w, h: w, bg, e, ...o }), sq = (w, h, bg, e, o = {}) => ({ hang: 1, w, h, bg, e, ...o });

const seedOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 9973; return h; };
const figures = (n, s) => { s = s * 31 % 9973; const a = 1000 + s * 7 % 9000, b = 1000 + s * 13 % 9000; return n === 2 ? `010-0000-${a}` : n === 3 ? `T.000-${a}  000-${b}` : n === 1 ? `T.000-${a}` : `000-${a}`; };
/** the pieces of one side. lit: how bright by itself */
function parts(s, lit, depth) {
  const { w: W, h: H } = s, out = [], D = depth + .004, X = x => (x - .5) * W, Y = y => (.5 - y) * H, seed = seedOf(JSON.stringify(s.e)); let x0 = .02, x1 = .98, y0 = .05, y1 = .95, lay = 0, call = 0;
  const words = (t, cx, cy, w, h, ink, f, d = D + .005) => { if (t) { const T = t === '#' ? figures(0, seed + ++call * 7) : t === '##' ? figures(3, seed + ++call * 7) : raised(t), n = [...T].length, l = long(T), hh = min(h * H, w * W / l), gap = n > 1 ? max(0, min(.7, (w * W * .94 / hh - l) / (n - 1))) : 0; out.push(['print', T, X(cx), Y(cy), w * W, hh, d, ink, f, gap, lit]); } };
  const tall = (t, cx, a, b, w, ink, f) => { const c = [...raised(t)].filter(q => q !== ' '), e = (b - a) / c.length, h = min(e * H * .9, w * W / .93); c.forEach((q, i) => out.push(['print', q, X(cx), Y(a + e * (i + .5)), h * 1.2, h, D + .005, ink, f, 0, lit])); };
  const band = (a, b, c, d, col) => { out.push(['band', X((a + c) / 2), Y((b + d) / 2), (c - a) * W, (d - b) * H, D + (lay += .0002), col, lit]); };
  if (Array.isArray(s.bg)) { const n = 8, C = s.bg.map(q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16))); for (let i = 0; i < n; i++) band(.004, i / n, .996, (i + 1) / n, '#' + C[0].map((a, j) => Math.round(a + (C[1][j] - a) * i / (n - 1)).toString(16).padStart(2, '0')).join('')); }
  for (const p of s.e) {
    if (p.k === 'top') { if (p.bg) band(.004, .01, .996, p.h + .02, p.bg); words(p.t, .5, .015 + p.h / 2 + (p.bg ? 0 : .03), .93, p.h * .68, p.ink, p.f); y0 = p.h + .05; }
    else if (p.k === 'foot') { if (p.bg) band(.004, .98 - p.h, .996, .99, p.bg); words(p.t, .5, .985 - p.h / 2 - (p.bg ? 0 : .03), .9, p.h * .66, p.ink, p.f); y1 = .95 - p.h; }
    else if (p.k === 'left' || p.k === 'right') { const a = p.k === 'left' ? x0 - .015 : x1 - p.w, b = a + p.w + .015; if (p.bg) band(a, y0 - .03, b, y1 + .03, p.bg); const L = [].concat(p.t), tallOne = p.v || (p.w * W < .34 && L.length < 3); L.forEach((t, i) => { if (tallOne) tall(t, a + (b - a) * (i + .5) / L.length, y0 + .02, y1 - .02, (b - a) / L.length * .8, p.ink, p.f); else { const e = (y1 - y0) / L.length; words(t, (a + b) / 2, y0 + e * (i + .5), (b - a) * .9, e * .76, p.ink, p.f); } }); if (p.k === 'left') x0 = b + .01; else x1 = a - .01; }
    else if (p.k === 'pan') band(p.x0, p.y0, p.x1, p.y1, p.col);
    else if (p.k === 'txt') words(p.t, p.x, p.y, p.w, p.h, p.ink, p.f);
    else if (p.k === 'up') tall(p.t, p.x, p.y0, p.y1, p.w, p.ink, p.f);
    else if (p.k === 'num') { const t = figures(p.n, seed + ++call * 7), h = p.h * H; out.push(['print', t, X(p.x), Y(p.y), h * t.length * .7, h, D + .005, p.ink, 9, .03, lit]); }
    else if (p.k === 'dot') out.push(['disc', X(p.x), Y(p.y), p.r * H, D + (lay += .0004), p.col, lit]);
    else if (p.k === 'nm') {
      const run = typeof p.t === 'string' ? [[p.t, p.ink]] : p.t, all = raised(run.map(q => q[0]).join('')), n = [...all].length, w = (x1 - x0) * (p.w || .94) * W, h = min((y1 - y0) * (p.h || .82) * H, w / long(all)), gap = n > 1 ? max(0, min(s.tight ? .2 : .75, (w / h - long(all)) / (n - 1))) : 0, tot = (long(all) + gap * (n - 1)) * h, cy = (y0 + y1) / 2; let u = X((x0 + x1) / 2) - tot / 2;
      for (const [t, ink] of run) { const m = [...t].length, l = (long(t) + gap * (m - 1)) * h, T = raised(t), at = [T, u + l / 2, Y(cy), l * 1.04, h]; if (p.edge) for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) out.push(['print', T, at[1] + a * h * .035, at[2] + b * h * .035, l * 1.04, h, D + .004, p.edge, p.f, gap, lit]); if (p.r) out.push(['raise', ...at, depth, depth + (p.d || .05), ink, p.r, lit, p.f, gap]); else out.push(['print', ...at, D + .006, ink, p.f, gap, lit]); u += l + gap * h; }
    }
  }
  return out;
}
/** boards for kit/signs.js. q: a front { x, z, yaw, w }, y: its ground, foot: how high the wall boards hang, wall: how far from the wall line they are fixed, inside: under the roof with its lamps, dark: the market is closed and its lamps are off */
export function hangUp(q, y, list, foot, wall, inside, dark = false) {
  const c = Math.cos(q.yaw), n = Math.sin(q.yaw), P = (u, o) => ({ x: q.x + c * u + n * o, z: q.z - n * u + c * o }), out = [];
  for (const s of list) {
    if (s.hang) {
      const o = s.o ?? 1.1, at = P(s.u || 0, o), th = s.d || .06, lit = dark ? .06 : s.lit ? 2.95 : inside ? 2.6 : .35, C = Array.isArray(s.bg) ? s.bg[0] : s.bg, body = s.round ? [['disc', 0, 0, s.w / 2, th, s.round, lit], ['disc', 0, 0, s.w / 2 * .9, th + .002, C, lit]] : [['box', 0, 0, s.w, s.h, th, C, lit, '#8c9092']], p = [...body, ...parts(s, lit, th + .001)], Y = y + (s.v ?? 2.75) + s.h / 2;
      for (const e of [0, Math.PI]) out.push({ ...at, y: Y, yaw: q.yaw + Math.PI / 2 + e, w: s.w, h: s.h, age: s.age ?? 9, parts: p });
    } else {
      const w = min(s.w, q.w - .08), b = { ...s, w, tight: !inside }, th = s.d || .1, lit = dark ? .06 : s.lit ? 2.95 : inside ? 2.6 : .3, room = (q.w - w) / 2; out.push({ ...P(max(-room, min(room, s.u || 0)), wall), y: y + foot + (s.v || 0) + s.h / 2, yaw: q.yaw, w, h: s.h, age: s.age ?? 12, parts: [...(s.bare ? [] : [['box', 0, 0, w, s.h, th, Array.isArray(s.bg) ? s.bg[1] : s.bg, lit, s.edge || '#8b8f90']]), ...(s.ribs ? [...Array(s.ribs)].map((_, i) => ['band', 0, (i / s.ribs - .5) * s.h, w, .012, th + .001, s.rib || '#9a9d9c', lit]) : []), ...parts(b, lit, s.bare ? .02 : th)] });
    }
  }
  return out;
}
