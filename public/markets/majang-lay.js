// What stands where in Majang meat market: every front of majang-plan.js turned into cases, tables, signs and clutter, and the asphalt between them.
//   Forms, colours and how often each occurs were read by eye from Kakao Map road view of July 2026; the boards over them (majang-boards.js) are the real ones.
//   A real front of four metres has the case it had in the pictures; what lies in it, and its odds and ends are estimates (추정).
import { FRONTS } from './majang-plan.js';
import { M } from './majang-kit.js';
import { boards, typing, UP } from './majang-boards.js';
import { LANES, joints } from '../props-ext/market-lanes.js';
const { sin, cos, PI, hypot, max, min, abs, atan2, round } = Math;
export const LINES = LANES.filter(l => /^majang/.test(l.id));
export const CASE = { deep: .92, front: 1.95, high: 1.32 };      // front: metres from the middle of the lane to the glass
export const POSTS = LINES.flatMap(l => { const J = joints(l.line, 8), out = []; for (let i = 1; i < J.length; i += 2) { const a = J[i - 1], b = J[min(i + 1, J.length - 1)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; for (const s of [-1, 1]) out.push({ x: J[i][0] - (b[1] - a[1]) / L * s * l.w / 2, z: J[i][1] + (b[0] - a[0]) / L * s * l.w / 2, yaw: atan2((b[1] - a[1]) / L * s, -(b[0] - a[0]) / L * s) }); } return out; });
const rnd = seed => { let s = (seed * 7919 + 13) % 2147483647 || 1; const r = (a = 1, b = 0) => b + (a - b) * ((s = s * 48271 % 2147483647) / 2147483647); r.of = l => l[Math.floor(r(l.length))]; r.is = p => r() < p; return r; };
const STEEL = 0xa4aaae, WHITE = 0xe9e9e4, CRATE = [0xe39a12, 0xe39a12, 0xe39a12, 0xd8860c, 0x1c4f9c, 0x1f7a48, 0xb5262a];
// ---- pieces. x: to the right, z: distance from the wall
function tall(H, r, x, zf, w, { full = 1, pink = true } = {}) {      // the tall case with a slanted glass front
  const d = CASE.deep, z = zf - d / 2, back = zf - d, body = r.of([WHITE, STEEL, STEEL, 0xd9a9b4, 0xb98a5a, 0x3c3f44]), steel = { kind: M.steel }, grass = r.is(.55), hue = pink ? 0xffd2d8 : 0xffffff;
  H.box(0x24262a, x, 0, z - .03, w - .06, .1, d - .1); H.box(body, x, .1, z, w, .36, d, body === STEEL ? steel : {}); H.box(STEEL, x, .44, z, w, .035, d + .015, steel);
  H.box(0xdadada, x, .46, back + .03, w - .04, .82, .04, { kind: full && pink ? M.lit : M.plain }); if (full && pink) for (const s of [-1, 1]) H.box(0xdadada, x + s * (w / 2 - .036), .48, z, .012, .78, d - .06, { top: .5, kind: M.lit });
  for (const s of [-1, 1]) H.box(0xc9ced1, x + s * (w / 2 - .015), .46, z, .03, .84, d, { top: .5, ...steel });
  const m = Math.max(1, round(w / .9)); for (let i = 1; i < m; i++) H.box(STEEL, x - w / 2 + w * i / m, .47, zf - .012, .022, .93, .02, { tilt: -.5, ...steel });
  for (const [i, [y, deep]] of [[.585, .8], [.8, .62], [1.05, .46]].entries()) {
    const pic = full ? (i === 0 && r.is(.45) ? 'loose' : r.of(['beef', 'beef', 'pork'])) : 'none', zc = back + .06 + deep / 2;
    if (i) H.box(STEEL, x, y - .016, zc, w - .06, .015, deep, { tilt: .12, ...steel });
    if (full) { H.box(hue, x, y, zc, w - .07, .022, deep, { kind: M.meat, pic, m: pic === 'loose' ? 1.5 : 1.45, mh: deep > .7 && pic !== 'loose' ? .4 : deep, tilt: .12 }); if (i || grass) H.box(grass ? 0x1d8a3d : 0xe6e6e6, x, y - deep * .12 - .03, zc + deep / 2 + .005, w - .07, .05, .02, { kind: grass ? M.grass : M.plain }); if (r.is(.6)) H.box(0xf4f4f0, x + r(.3, -.3) * w, y - deep * .12 - .025, zc + deep / 2 + .02, .16, .06, .006, { kind: M.plain, turn: 0 }); } else H.box(i ? 0x1c2522 : 0x1b3d28, x, y, zc, w - .07, .012, deep, { tilt: .12 });
    if (full) H.box(pink ? 0xff9fb4 : 0xfff2e2, x, y + .21, back + .1, w - .1, .022, .03, { kind: M.lamp });
  }
  H.box(STEEL, x, 1.29, back + .24, w, .045, .5, steel); if (full) H.box(pink ? 0xff8fa8 : 0xfff2e2, x, 1.27, back + .42, w - .08, .02, .04, { kind: M.lamp });
  H.pane(x, .47, zf - .005, w - .03, .97, { tilt: -.5, a: full ? .13 : .3 });
  H.shade(x, zf - d / 2 + .06, w + .3, d + .36, .7);
  return { y: 1.335, z: back + .24 };
}
function low(H, r, x, zf, w, { full = 1 } = {}) {      // the low case with a rounded glass
  const d = .86, z = zf - d / 2, back = zf - d, body = r.of([WHITE, WHITE, STEEL, 0xcfd6da]), steel = { kind: M.steel };
  H.box(0x1d1f22, x, 0, z - .03, w - .06, .09, d - .1); H.box(body, x, .09, z, w, .5, d, body === STEEL ? steel : {}); H.box(r.of([0x2b2d31, STEEL, 0x1f4aa0]), x, .5, zf + .006, w, .07, .012); H.box(STEEL, x, .58, z, w, .03, d, steel);
  for (const s of [-1, 1]) H.box(0xd5dadb, x + s * (w / 2 - .02), .6, z, .035, .52, d, { top: .6, ...steel });
  if (full) { const pic = r.of(['loose', 'beef', 'pork', 'loose']); H.box(0xffdcd8, x, .66, z - .02, w - .08, .03, d - .1, { kind: M.meat, pic, m: 1.45, mh: pic === 'loose' ? .7 : .38, tilt: .06 }); H.box(0xdfe4e6, x, .9, back + .2, w - .1, .012, .3, steel); H.box(0xffdcd8, x, .912, back + .2, w - .12, .02, .28, { kind: M.meat, pic: r.of(['beef', 'pork']), m: 1.45, mh: .28 }); H.box(0xffc4cc, x, 1.09, back + .28, w - .08, .022, .04, { kind: M.lamp }); }
  else H.box(0x2f3633, x, .61, z - .02, w - .08, .012, d - .1);
  H.box(STEEL, x, 1.12, back + .26, w, .04, .54, steel);
  H.pane(x, .6, zf - .01, w - .04, .36, { tilt: -.18, a: full ? .13 : .26 }); H.pane(x, .95, zf - .075, w - .04, .33, { tilt: -1.0, a: full ? .16 : .3 });
  H.shade(x, z + .05, w + .3, d + .34, .7);
  return { y: 1.16, z: back + .26 };
}
function table(H, r, x, z, w, { d = .8, meat = 1, y = .84 } = {}) {      // the steel table with its white board
  for (const a of [-1, 1]) for (const b of [-1, 1]) H.box(STEEL, x + a * (w / 2 - .05), 0, z + b * (d / 2 - .05), .038, y - .03, .038, { kind: M.steel });
  H.box(STEEL, x, .22, z, w - .06, .02, d - .06, { kind: M.steel }); H.box(STEEL, x, y - .05, z, w, .045, d, { kind: M.steel }); H.box(0xeeeee8, x + .06 * r(1, -1), y - .005, z + .04, w * .78, .03, d * .72);
  if (meat) { const pic = r.is(.72) ? 'heap' : 'offal', n = round(w * 11), cx = x + r(.15, -.15), tint = pic === 'offal' ? 0xf6e6da : 0xffffff; for (let i = 0; i < n; i++) { const a = r(6.28), k = r() ** .6; H.box(tint, cx + cos(a) * k * w * .3, y + .02 + max(0, .1 * (1 - k * 1.25)) + r(.02), z + .04 + sin(a) * k * d * .26, r(.27, .15), r(.06, .035), r(.17, .1), { kind: M.lump, pic, top: r(.72, .5), turn: r(3), round: 1, m: .5, mh: .4, tilt: r(.25, -.25), far: 40 }); } }
  H.shade(x, z, w + .2, d + .2, .55);
}
function scale(H, r, x, y, z) { H.box(0x2f3135, x, y, z, .3, .07, .3); H.box(STEEL, x, y + .07, z, .33, .018, .27, { kind: M.steel }); H.box(0xdedfda, x, y + .02, z - .16, .05, .42, .03); H.box(0x2b2d30, x, y + .4, z - .15, .26, .13, .05); H.box(0x9be36a, x, y + .435, z - .122, .18, .05, .006, { kind: M.lamp }); }
function crates(H, r, x, z, n, turn = 0, c = r.of(CRATE)) { for (let i = 0; i < n; i++) H.box(r.is(.82) ? c : r.of(CRATE), x + r(.015, -.015), i * .2 + .005, z + r(.015, -.015), .55, .195, .37, { kind: M.crate, turn: turn + r(.05, -.05) }); H.shade(x, z, .72, .56, .6); }
function foam(H, r, x, y, z, n) { for (let i = 0; i < n; i++) H.box(0xf0f2f0, x + r(.03, -.03), y + i * .27, z + r(.02, -.02), .58, .265, .4, { kind: M.foam, turn: r(.06, -.06) }); if (y < .1) H.shade(x, z, .74, .56, .5); }
// flat cartons with a taped lid and a printed label, and a plastic bag now and then
function carton(H, r, x, y, z, n) { const c = r.of([0xb98c58, 0xc59a63, 0xd8a536, 0xe6e2d8]); for (let i = 0; i < n; i++) { const t = r(.08, -.08), a = x + r(.03, -.03); H.box(c, a, y + i * .15, z, .5, .147, .34, { turn: t }); H.box(0xd9c7a2, a, y + i * .15 + .147, z, .05, .003, .34, { turn: t, far: 25 }); H.box(r.of([0xcf1f24, 0x1f3fa8, 0x1d7a45]), a + .1, y + i * .15 + .04, z + .171, .16, .07, .003, { turn: t, far: 25 }); } if (r.is(.4)) H.box(0xe9eef0, x + .42, y, z, .22, .17, .2, { round: 1, top: .5 }); }
function basin(H, r, x, z, c = r.of([0x7a2f22, 0x7a2f22, 0x1d57a8, 0xc7c9c6])) { const s = r(.56, .42); H.box(c, x, .01, z, s * .78, s * .5, s * .78, { round: 1, top: 1.28 }); H.box(0x1a1412, x, s * .5 - .035, z, s * .9, .047, s * .9, { round: 1 }); H.shade(x, z, s * 1.3, s * 1.3, .5); }
function stool(H, r, x, z) { const c = r.of([0x1d4fa5, 0xb3242a, 0x1d4fa5, 0x37593f]); H.box(c, x, 0, z, .34, .4, .34, { round: 1, top: .82 }); H.box(c, x, .4, z, .31, .03, .31, { round: 1 }); H.shade(x, z, .46, .46, .5); }
function truck(H, r, x, z, turn) { const a = turn, at = (u, v) => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)], c = 0x1c4d9a; for (const s of [-1, 1]) { const [p, q] = at(s * .2, 0); H.box(c, p, .12, q, .035, 1.15, .035, { turn: a, tilt: -.12 }); const [w, e] = at(s * .27, -.05); H.box(0x17181a, w, 0, e, .24, .06, .24, { round: 2, turn: a }); } for (const y of [.35, .7, 1.05, 1.24]) { const [p, q] = at(0, -y * .12); H.box(c, p, y, q, .42, .035, .035, { turn: a }); } const [p, q] = at(0, .16); H.box(c, p, .05, q, .46, .02, .3, { turn: a }); H.shade(x, z, .7, .6, .45); }
function scooter(H, r, x, z, turn) { // a delivery scooter with a rack behind
  const a = turn, at = (u, v) => [x + u * cos(a) + v * sin(a), z - u * sin(a) + v * cos(a)], c = r.of([0xa8242a, 0x1f2226, 0xd9dbd8, 0x20407c]), B = (col, u, y, v, w, h, d, o = {}) => { const [p, q] = at(u, v); H.box(col, p, y, q, w, h, d, { turn: a, ...o }); };
  for (const v of [-.62, .62]) { B(0x141516, 0, 0, v, .46, .1, .46, { round: 2 }); B(0x9a9ea1, 0, .12, v, .22, .115, .22, { round: 2, kind: M.steel }); }
  B(c, 0, .28, .02, .26, .09, .62); B(c, 0, .3, -.42, .3, .34, .5, { top: .72 }); B(0x17181a, 0, .66, -.3, .27, .09, .66, { top: .9 }); B(c, 0, .3, .42, .34, .62, .09, { tilt: -.25 }); B(c, 0, .46, .62, .17, .06, .4); B(0x2a2c30, 0, .9, .3, .6, .04, .05); B(c, 0, .86, .34, .24, .17, .16, { top: .7 }); B(0xf4f1dc, 0, .9, .435, .13, .1, .03); for (const s of [-1, 1]) { B(0x9a9ea1, s * .32, .94, .32, .02, .16, .02); B(0x222427, s * .34, 1.08, .32, .11, .08, .02); }
  B(STEEL, 0, .76, -.72, .4, .02, .44, { kind: M.steel }); if (r.is(.7)) B(r.of(CRATE), 0, .785, -.72, .5, .3, .38, { kind: M.crate }); H.shade(x, z, abs(cos(a)) * .6 + abs(sin(a)) * 1.7, abs(sin(a)) * .6 + abs(cos(a)) * 1.7, .6);
}
// what hangs out over the lane: the shop's own name, twelve centimetres thick, to be read by those who walk along
const HANG = [[0xf0efe9, 0x1a2d6e], [0xf0efe9, 0xcf1f24], [0xf3c514, 0x15161b], [0xb0182c, 0xf4f4ef], [0x1a2d6e, 0xf4f4ef], [0xf0efe9, 0x15161b], [0x1c7f78, 0xf4f4ef]];
function hanging(H, r, write, trade, name, x, y, z, down) {
  const [bg, ink] = r.of(HANG), w = down ? .34 : .56, h = down ? .2 + name.length * .23 : .5; H.box(bg, x, y - h, z + w / 2, .12, h, w, { kind: M.plate, far: 110 }); H.box(0x3f4245, x, y - h - .012, z + w / 2, .13, .02, w + .01); H.box(0x3f4245, x, y - .008, z + w / 2, .13, .02, w + .01);
  for (const s of [-1, 1]) { const at = { turn: s * PI / 2, far: 45 }; if (down) write(name, 'H', ink, x + s * .063, y - h / 2, z + w / 2, .2, { ...at, flags: 8, wide: h * .94 }); else { write(r.of(trade), 'H', bg === 0xf0efe9 ? 0xcf1f24 : ink, x + s * .063, y - h * .24, z + w / 2, .12, at); write(name, 'H', ink, x + s * .063, y - h * .64, z + w / 2, .17, { ...at, wide: w * .88 }); } }
}

/** ground(x, z): height of the street. Gives back what stands, who works there and what is solid */
export function* laying(H, ground, signs) {
  const people = [], solids = [], shops = [], lamps = [], write = typing(H, signs), { tops, names, where, hung } = yield* boards(H, signs, LINES, FRONTS, CASE.front, ground, write);
    for (const [i, [X, Z, yaw, D, kind, free, mural]] of FRONTS.entries()) {
    const r = rnd(i + 5), zf = D - CASE.front, wx = (x, z) => X + x * cos(yaw) + z * sin(yaw), wz = (x, z) => Z - x * sin(yaw) + z * cos(yaw), y = max(ground(wx(-1.5, D - 1), wz(-1.5, D - 1)), ground(wx(1.5, D - 1), wz(1.5, D - 1)), ground(wx(0, D - 1), wz(0, D - 1))) + .01, id = 'm' + i;
    const block = (x, z, w, d, top) => { const P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [wx(x + a, z + b), wz(x + a, z + b)]), xs = P.map(p => p[0]), zs = P.map(p => p[1]); solids.push({ pts: new Float32Array(P.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: y + top }); };
    const man = (x, z, o) => { people.push({ id: id + (o.b || ''), try: [0, .35, -.35, .7, -.7, 1.05, -1.05].flatMap(a => [0, -.12].map(b => [wx(x + a, z + b), wz(x + a, z + b)])), yaw: yaw + (o.turn || 0), trade: 'meat', front: i, ...o }); };
    H.at(X, y, Z, yaw);
    // ---- the front itself
    const low0 = kind === 'H' || kind === 'D' || kind === 'B' || kind === 'M' ? '' : kind === 'G' ? 'glazed' : kind === 'P' || kind === 'R' ? 'passage' : kind === 'E' ? 'bright' : r.of(['bright', 'white', 'bright', 'white', 'passage']);
    if (low0) H.box(kind === 'E' ? 0x6a6a68 : r.of([0xffffff, 0xfffaf0, 0xf2faff]), 0, 0, .07, 3.86, 2.66, .02, { kind: M.room, pic: low0, far: 190 });
    const side = r.of([0xd8d9d4, 0x8d9296, 0xbdbfba, 0x6d6a63, 0xd8d9d4]);
    for (const s of [-1, 1]) H.box(side, s * 1.965, -.3, .1, .1, 3.05, .24, { kind: side === 0x8d9296 ? M.steel : M.wall, far: 150 });
    H.box(0x3a3c3f, 0, 2.62, .16, 4, .12, .34); H.box(0x55585a, 0, -.3, .16, 3.9, .33, .3);
    if (free) { H.box(0x8b8d8a, 0, 2.7, -.45, 4, .1, 1.1); for (const s of [-1, 1]) H.box(0xb5b6b0, s * 1.96, -.3, -.5, .08, 3, 1.1, { kind: M.wall }); H.box(0xa8a9a4, 0, -.3, -1.0, 4, 4.4, .08, { kind: M.wall, far: 200 }); H.box(0x777a7a, 0, 3.98, -.5, 4, .1, 1.1); block(0, -.45, 4, 1.05, 4); }
    if (kind === 'H' || kind === 'D' && r.is(.0)) { H.box(r.of([0x9aa0a3, 0x8a9296, 0xa7a59c, 0x5f7f8f]), 0, 0, .12, 3.84, 2.64, .05, { kind: M.slats, far: 190 }); H.box(0x4b4e51, 0, .02, .16, 3.84, .06, .05); }
    if (kind === 'D') { H.box(0xb7bab6, 0, 0, .1, 3.86, 2.64, .05, { kind: M.wall, far: 190 }); H.box(0xd6cfb4, -.6, .05, .17, 1.15, 2.05, .09, { far: 90 }); H.box(0x9ca1a4, -.12, .95, .26, .05, .32, .07, { kind: M.steel }); for (const h of [.35, 1.7]) H.box(0x9ca1a4, -1.14, h, .24, .14, .07, .04, { kind: M.steel }); H.box(0xff4a30, -.6, 2.22, .18, .1, .1, .07, { kind: M.lamp }); H.box(0xdfe2e0, 1.1, .1, .3, .85, .8, .42); }
    if (kind === 'B') { H.box(0x3a2a20, 0, 0, .1, 3.86, 2.64, .06, { kind: M.wood, far: 190 }); H.box(0xffc98a, .75, .75, .17, 1.7, 1.3, .02, { kind: M.room, pic: 'bright' }); H.box(0x1d1612, .75, .7, .19, 1.8, .06, .05); H.box(0x1d1612, .75, 2.05, .19, 1.8, .06, .05); H.box(0x5a4230, -1.05, .05, .18, .95, 2.05, .05, { kind: M.wood }); H.box(0xc9a04a, -.68, .95, .24, .03, .4, .04, { kind: M.steel }); H.pane(.75, .75, .23, 1.7, 1.3, { a: .2 }); }
    if (kind === 'M') { H.box(0x8a4636, 0, 0, .1, 3.86, 2.64, .06, { kind: M.brick, far: 190 }); H.box(0xc9d3d4, -.85, .95, .17, 1.6, 1.4, .03, { kind: M.plain }); for (const u of [-1.66, -.85, -.04]) H.box(0x777c80, u, .92, .2, .05, 1.46, .04, { kind: M.steel }); }
    if (kind === 'G' || kind === 'P' && r.is(.3)) { H.pane(0, .55, .3, 3.8, 2.05, { a: .12, kind: kind === 'P' ? 1 : 0 }); if (names[i] && r.is(.7)) write(names[i][0], 'H', r.of([0x1a2d6e, 0xcf1f24, 0xf4f4ef]), r(.5, -.5), r(1.75, 1.5), .31, r(.3, .2), { wide: 2.6, far: 40 }); }
    // ---- over the front: the dark band behind the boards (majang-boards.js), over them a picture wall, tiles, bricks and air conditioners
    const top = tops[i], hy = max(3.66, top + .04); H.box(0x4a4d50, 0, 2.74, .2, 4, .88, .26); if (top > 3.7) H.box(r.of([0xb8b4aa, 0xa9a59b, 0xc4bfb2, 0x8f8a82]), 0, 3.62, .18, 4, top - 3.62, .2, { kind: r.of([M.wall, M.plain]), far: 150 });
    if (mural) { H.box(0xffffff, 0, hy + .06, .3, 4, 2.0, .1, { kind: M.picture, pic: 'wall', m: 12.8, mh: (i % 3) * .333 + .0001, far: 170 }); H.box(0x55585b, 0, hy + 2.06, .3, 4, .06, .16); }
    else if (hy < 4.7) { if (r.is(.7)) H.box(r.of([0x8c8f8c, 0xa9a59b, 0x6d6f70, 0xb8b4aa, 0x8a5a48]), 0, hy, .1, 4, 1.1, .12, { kind: r.of([M.wall, M.brick, M.plain]), far: 150 });
      for (let k = 0, n = r.of([0, 1, 1, 2, 3]); k < n; k++) { const x = -1.3 + k * 1.2 + r(.3), y = hy + .06; H.box(r.of([0xb9b8ae, 0xa9a89e, 0xc6c5bc]), x, y, .42, .84, .6, .34, { far: 60 }); H.box(0x55585a, x - .12, y + .54, .85, .48, .015, .48, { round: 1, tilt: PI / 2, kind: M.fan, far: 45 }); H.box(0x4a4d50, x, y - .06, .42, .9, .05, .4, { far: 40 }); if (r.is(.5)) H.box(0xd8d6cc, x + .48, y - .9, .3, .05, 1.2, .05, { round: 1 }); } }
    // ---- tubes under the band: they light the goods
    const lit = 'SCWGR'.includes(kind); if (lit) for (const x of [-1, 1]) { H.box(0xd8dada, x, 2.55, .62, 1.3, .05, .09); H.box(0xf4faff, x, 2.52, .62, 1.22, .03, .05, { kind: M.lamp, far: 120 }); } if (lit) lamps.push([wx(0, .9), wz(0, .9), y + 2.4]);
    if (names[i] && names[i][0].length < 7 && r.is(.42)) hanging(H, r, write, signs.say.trade, names[i][0], r.of([-1.7, 1.7]), 2.7, .42, false);
    // ---- lit price lists, notices and plastic sheets under the band
    if ('SC'.includes(kind)) { const x = r(1, -1); if (r.is(.5)) { H.box(0x17181a, x, 2.06, .5, 1.36, .5, .05); H.box(0xffffff, x, 2.08, .53, 1.3, .46, .02, { kind: M.screen, far: 60 }); } for (let k = 0, n = r.of([0, 1, 2, 3]); k < n; k++) { const s = r.of([-1, 1]), y = r(1.75, 1.0), h = r(.5, .3); H.box(r.of([0xf3c514, 0xf0efe9, 0xf0efe9, 0xcf1f24, 0xe88fae]), s * (1.72 - k * .3), y, .2 + k * .012, r(.42, .26), h, .012, { kind: M.plate, far: 45 }); } }
    if ('SCW'.includes(kind) && r.is(.14)) for (let k = 0; k < 7; k++) { const x = -1.5 + k * .5; H.box(0x222426, x, 2.36, .62, .012, .2, .012, { far: 30 }); H.box(0xfff6e4, x, 2.27, .62, .1, .1, .1, { round: 1, kind: M.lamp, far: 60 }); }
    if ('CWP'.includes(kind) && r.is(.3)) H.pane(r.of([-1, 1]), .25, .42, 1.7, 2.3, { kind: 1, a: .3 });
    // ---- what stands before it
    const closed = kind === 'E', things = [];
    if (kind === 'S' || kind === 'E') {
      const plan = r.of([[1.86, 1.86], [2.5], [1.9, -1.5], [1.86, 1.4], [2.9]]); let x = -1.9, gap = 1.9 * 2 - plan.reduce((a, b) => a + abs(b), 0), first = 0; if (plan.length === 1) x += r.of([0, gap]); if (r.is(.5) && plan.length > 1) plan.reverse();
      for (const [k, w] of plan.entries()) { const W = abs(w), cx = x + W / 2; if (w > 0) { const t = tall(H, r, cx, zf, W, { full: closed ? 0 : k && r.is(.25) ? 0 : 1, pink: r.is(.8) }); block(cx, zf - CASE.deep / 2, W, CASE.deep, 1.3); if (!closed) { if (r.is(.62)) H.box(0xe8e8e4, cx - W * .22, t.y + .05, t.z - .02, min(1, W * .5), .29, .05, { kind: M.screen, tilt: -.35 }); else if (r.is(.45)) foam(H, r, cx - W * .24, t.y, t.z - .04, 1); else if (r.is(.7)) carton(H, r, cx - W * .22, t.y, t.z - .03, r.of([1, 2, 3])); if (r.is(.6)) scale(H, r, cx + W * .4, t.y, t.z); } first ||= cx; } else { table(H, r, cx, zf - .45, W, { meat: closed ? 0 : 1 }); block(cx, zf - .45, W, .8, .85); if (!closed) scale(H, r, cx + W * .35, .87, zf - .6); } things.push([cx, W]); x += W + (plan.length > 1 ? .08 : 0); }
      if (!closed) { const mz = zf - CASE.deep - .38; if (mz > .3) man(first + r(.42, .2), mz, { duty: 'stall', col: r.of([0xb3242a, 0xe6e6e2, 0xe6e6e2, 0x2a4f96, 0x25272b]) }); if (r.is(.35) && mz > .3) man(first > 0 ? -1.1 : 1.1, mz, { b: 'b', duty: 'fishmonger', work: ['prep', 'prep', 'wipe'] }); shops.push({ i, id, x: wx(first, zf + .4), z: wz(first, zf + .4), line: 'case' }); }
    }
    if (kind === 'C') { const w = r.of([1.8, 2.2, 1.5]), cx = r.of([-1, 1]) * (1.9 - w / 2), t = low(H, r, cx, zf, w, { full: r.is(.78) ? 1 : 0 }), o = -Math.sign(cx) * (1.9 - .72); block(cx, zf - .43, w, .86, 1.12); if (r.is(.6)) scale(H, r, cx + w * .3, t.y, t.z); if (r.is(.4)) foam(H, r, cx - w * .25, t.y, t.z, r.of([1, 2])); else if (r.is(.6)) carton(H, r, cx - w * .25, t.y, t.z, r.of([1, 2, 3])); if (r.is(.7)) { table(H, r, o, zf - .5, 1.3, { meat: r.is(.7) }); block(o, zf - .5, 1.3, .8, .85); } else { crates(H, r, o, zf - .4, r.of([3, 5, 7])); block(o, zf - .4, .6, .42, 1.2); } if (zf > 1.45) man(cx, zf - 1.28, { duty: 'stall', col: r.of([0xb3242a, 0xe6e6e2, 0x2a4f96, 0x25272b]) }); else man(o, .62, { duty: 'stall', col: 0xb3242a }); shops.push({ i, id, x: wx(cx, zf + .4), z: wz(cx, zf + .4), line: 'case' }); }
    if (kind === 'W') { const w = r.of([2.6, 3, 2.2]), cx = r.of([-1, 1]) * (1.9 - w / 2); table(H, r, cx, zf - .45, w); block(cx, zf - .45, w, .8, .85); scale(H, r, cx + w * .4, .87, zf - .6); basin(H, r, cx - w * .2, zf - .4); const o = -Math.sign(cx) * (1.9 - .32); crates(H, r, o, zf - .42, r.of([2, 4, 6]), PI / 2); block(o, zf - .42, .42, .6, 1); const mz = max(.42, zf - 1.16); man(cx - .3, mz, { duty: 'fishmonger', work: ['prep', 'prep', 'prep', 'wipe'] }); if (r.is(.4)) man(cx + .7, mz, { b: 'b', duty: 'fishmonger', work: ['prep', 'wipe', 'prep'] }); }
    if (kind === 'G' || kind === 'P' || kind === 'D' || kind === 'H' || kind === 'R') { const z = max(.62, min(1.1, zf - .5)); let room = true; for (const s of [-1, 1]) { if (kind === 'R' && s > 0) continue; const k = r(), x = s * r(1.6, 1.25); if (k < .3) { const n = r.of([2, 4, 5, 7]); crates(H, r, x, z, n, r.of([0, PI / 2])); block(x, z, .56, .5, n * .2); } else if (k < .44) { foam(H, r, x, 0, z, r.of([2, 3, 4])); block(x, z, .58, .42, .7); } else if (k < .58) basin(H, r, x, z); else if (k < .68) stool(H, r, x, z); else if (k < .8) truck(H, r, x, z, r(.4, -.4)); else if (k < .9 && kind !== 'G') { scooter(H, r, x, z + .35, PI / 2 + r(.5, -.5)); block(x, z + .35, 1.5, .6, 1); } else if (kind !== 'D' && kind !== 'R') { room = false; low(H, r, s * 1.1, zf + .1, 1.5, { full: 0 }); block(s * 1.1, zf - .33, 1.5, .86, 1.12); } } if (kind === 'G' && room && r.is(.5)) { const x = r(.5, -.5); stool(H, r, x, zf - .3); man(x, zf - .3, { duty: 'stall', seat: .4, col: 0x25272b }); } }
    if (kind === 'M') { for (const [k, x] of [-1.2, -.3, .6].entries()) { scooter(H, r, x, 1.15, r(.25, -.1) + (k % 2 ? PI : 0)); block(x, 1.15, .5, 1.6, 1); } truck(H, r, 1.6, .7, r(.3)); }
    if (i % 4 === 3) yield i;
  }
  // ---- blue posts of the roof carry number plates, extinguishers and a fan
  for (const [i, p] of POSTS.entries()) { const r = rnd(i + 900), y = ground(p.x, p.z); H.at(p.x, y, p.z, p.yaw); let q = 0, d = 1e9; FRONTS.forEach((f, k) => { const e = hypot(f[0] - p.x, f[1] - p.z); if (names[k] && e < d) { d = e; q = k; } });
    const w = where[q]; H.box(0xc9d79a, 0, 2.38, .15, .22, .15, .03, { far: 60 }); H.box(0xb0182c, 0, 2.21, .15, .22, .17, .03, { far: 60 }); write(signs.say.post[w.id !== 'ns' ? 2 : w.t > 187 ? 1 : 0], 'h', 0x15161b, 0, 2.455, .168, .11, { far: 30 }); write(String(1 + round((w.t + (w.id === 'e' ? 165 : 0)) / 8)).padStart(2, '0'), 'h', 0xf4f4ef, 0, 2.295, .168, .12, { far: 30 });
    if (r.is(.6)) { H.box(0xb5161b, .17, .55, .1, .14, .42, .14, { round: 1, top: .9 }); H.box(0x1b1c1e, .17, .97, .1, .05, .08, .05); } if (r.is(.3)) { H.box(0xb9bdc0, 0, 2.75, .46, .5, .09, .5, { round: 1, tilt: PI / 2 - .3, kind: M.fan }); H.box(0x3a3d40, 0, 2.92, .1, .09, .12, .2); } else if (d < 5 && names[q][0].length < 7 && r.is(.62)) hanging(H, r, write, signs.say.trade, names[q][0], 0, 2.14, .17, true); }
  yield -1;
  // ---- the floor: asphalt in cells, five across, of nearly three metres
  for (const l of LINES) { let s0 = 0; for (let k = 1; k < l.line.length; k++) {
    const [a, b] = [l.line[k - 1], l.line[k]], L = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], N = max(1, round(L / 2.8)), yaw = atan2(-u[1], u[0]);
    for (let i = 0; i < N; i++) { const s = (i + .5) * L / N, warm = FRONTS.some(f => 'SC'.includes(f[4]) && hypot(f[0] - a[0] - u[0] * s, f[1] - a[1] - u[1] * s) < 6) ? 1 : 0, len = L / N + (i === 0 || i === N - 1 ? .5 : .0);
      const c0 = i === 0 ? s - .25 : i === N - 1 ? s + .25 : s; for (const [j, W] of [[-3.85, 1.5], [-2.05, 2.1], [0, 2], [2.05, 2.1], [3.85, 1.5]]) { const at = (p, q) => [a[0] + u[0] * p + n[0] * q, a[1] + u[1] * p + n[1] * q], [x, z] = at(c0, j), h = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([p, q]) => ground(...at(c0 + p * len / 2, j + q * W / 2)) + .03 + k * .002); H.floor(x, z, yaw, len, W, h, s0 + c0, j, .3 + .7 * abs(sin(s0 + s)), warm); } if (i % 24 === 23) yield -2; }
    s0 += L; } }
  // ---- everybody a place that is free: clear of cases, tables, posts and of each other
  const inside = (x, z, P, r) => { let k = false, near = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) k = !k; const dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], t = max(0, min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz))); if (hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z) < r) near = true; } return k || near; };
  const stand = []; for (const { try: T, ...p } of people) { const at = T.find(([x, z]) => !solids.some(q => x > q.x0 - .2 && x < q.x1 + .2 && z > q.z0 - .2 && z < q.z1 + .2 && inside(x, z, q.pts, .16)) && !POSTS.some(q => hypot(q.x - x, q.z - z) < .36) && !stand.some(q => hypot(q.x - x, q.z - z) < .6)); if (at) stand.push({ ...p, x: at[0], z: at[1], y: ground(...at) }); }
  return { people: stand, solids, shops: shops.filter(q => stand.some(p => p.id === q.id)), lamps, hung, where };
}
