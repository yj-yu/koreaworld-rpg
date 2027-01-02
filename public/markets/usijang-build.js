// What stands before the walls of Doksan Usijang (독산동 우시장): butchers' white booths with pink lamps, steel tables, the round canopies, awnings, the glass front of 유창상가,
//   the planted edge of its car park, the golden ox, and the brick bands of 그린푸줏간. Where and what: usijang-signs.js. Sizes are estimates from road view (추정).
//   One mesh with the shared sheets (kit/build.js); the ox and the shrubs are packed into the same one.
import { maker, geometryOf } from './kit/build.js';
import { Kit, shrubby, rng, toGeometry } from '../props/shop-alley-kit.js';
import { BULL } from './usijang-bull.js';
import { CARTS, EDGE, OX, SHOPS, STONE, T, WALLS, WORDS, wide } from './usijang-signs.js';
export const SHEETS = ['meat', 'shop', 'backs', 'jungang-inside'];
const { sin, cos, PI, max, round, floor, hypot } = Math;
export const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const mul = (c, k) => c.map(v => v * k), STEEL = lin('#aeb3b6'), WHITE = lin('#eceeed'), DARK = lin('#1b1a19'), BRICK = lin('#b9573c'), GREEN = lin('#4f9a4a'), PALE = lin('#d6d8d4'), PINK = [1, .42, .58], GREY = lin('#777a79');
/** A wall as a frame: at(r, u, f) in world metres */
export const frame = (w, y) => { const s = sin(w.yaw), c = cos(w.yaw); return { ...w, y, at: (r, u, f) => [w.x + c * r + s * f, y + u, w.z - s * r + c * f] }; };

export function build(ground) {
  const O = { x: -7210, y: ground(-7210, 11075), z: 11060 }, M = maker(O, SHEETS), r = rng(1974), boards = [], people = [], stalls = [], solids = [], lamps = [];
  const F = Object.fromEntries(Object.entries(WALLS).map(([k, w]) => [k, frame(w, ground(w.x + sin(w.yaw) * 1.6, w.z + cos(w.yaw) * 1.6))]));
  /** helpers on one wall, its foot at `y` of the place */
  const on = (W, y = W.y) => {
    const Y = y - W.y, at = (a, u, f) => W.at(a, u + Y, f), q = (pts, o) => M.face(...pts.map(p => at(...p)), o);
    return { at, yaw: W.yaw, W, y,
      panel: (a, b, u0, u1, f, o) => q([[a, u0, f], [b, u0, f], [b, u1, f], [a, u1, f]], o), flat: (a, b, u, f0, f1, o) => q([[a, u, f1], [b, u, f1], [b, u, f0], [a, u, f0]], o), under: (a, b, u, f0, f1, o) => q([[a, u, f0], [b, u, f0], [b, u, f1], [a, u, f1]], o), q,
      box: (a, u, f, w, h, d, c, o) => M.box(...at(a, u, f), W.yaw, w, h, d, c, o), tray: (n, a, u, f, o = {}) => M.tray(n, ...at(a, u, f), W.yaw, o), card: (n, a, u, f, o) => M.card(n, ...at(a, u, f), W.yaw, o) };
  };
  const solid = (G, a, f0, f1, w, h) => solids.push({ pts: [[a - w / 2, f0], [a + w / 2, f0], [a + w / 2, f1], [a - w / 2, f1]].map(([x, f]) => { const p = G.at(x, 0, f); return [p[0], p[2]]; }), top: G.y + h });
  const board = (G, a, u, f, w, h, parts, yaw = G.yaw) => { const p = G.at(a, u, f); boards.push({ x: p[0], y: p[1], z: p[2], yaw, w, h, text: '', parts }); };
  // both faces of a thin sheet
  const sheet = (G, pts, o, dark = .55) => { G.q(pts, o); G.q([pts[1], pts[0], pts[3], pts[2]], { ...o, col: mul(o.col, dark), lit: .12 }); };
  function awning(G, a, b, f0, u0, f1, u1, col, stripe) {
    const n = stripe ? max(4, round((b - a) / .32)) : max(2, round((b - a) / 1.3)), c = mul(lin(col), 1.1), e = mul(c, .82);
    for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n, m = (x0 + x1) / 2, k = stripe ? 1 : .88 + r() * .18, C = stripe && i % 2 ? WHITE : mul(c, k), sag = stripe ? 0 : .03;
      if (stripe) sheet(G, [[x0, u1, f1], [x1, u1, f1], [x1, u0, f0], [x0, u0, f0]], { col: C }); else { sheet(G, [[x0, u1, f1], [m, u1 - sag, f1], [m, u0 - sag, f0], [x0, u0, f0]], { col: C }); sheet(G, [[m, u1 - sag, f1], [x1, u1, f1], [x1, u0, f0], [m, u0 - sag, f0]], { col: C }); }
      const w = (x1 - x0) / (stripe ? 1 : 4); for (let k2 = 0; k2 < (stripe ? 1 : 4); k2++) { const p = x0 + w * k2, v = stripe ? .05 : .03; sheet(G, [[p + v, u1 - .25, f1 + .01], [p + w - v, u1 - .25, f1 + .01], [p + w, u1, f1], [p, u1, f1]], { col: stripe && i % 2 ? WHITE : e }); }
    }
    for (const x of [a + .08, b - .08]) { const d = f1 - f0; G.q([[x - .014, u1 - .03, f1 - .03], [x + .014, u1 - .03, f1 - .03], [x + .014, u0 - .75, f0 + .02], [x - .014, u0 - .75, f0 + .02]], { col: STEEL }); void d; }
  }
  /** The long canopy of ribbed sheet, a quarter of a round: from the wall at u1 over to f1 at u0 */
  function canopy(G, a, b, u0, rise, out, col) {
    const C = mul(lin(col), 1), S = 6, P = [...Array(S + 1)].map((_, i) => { const t = i / S * PI / 2; return [u0 + rise * cos(t), .06 + out * sin(t)]; }), n = round((b - a) / 1.02);
    for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n, k = .86 + r() * .22; for (let s = 0; s < S; s++) { const [v0, g0] = P[s], [v1, g1] = P[s + 1], t = (s + .5) / S; sheet(G, [[x0, v1, g1], [x1, v1, g1], [x1, v0, g0], [x0, v0, g0]], { col: mul(C, k * (1.12 - t * .3)) }, .4); sheet(G, [[x0 - .03, v1 + .02, g1 + .02], [x0 + .03, v1 + .02, g1 + .02], [x0 + .03, v0 + .02, g0 + .02], [x0 - .03, v0 + .02, g0 + .02]], { col: mul(C, 1.9) }); } G.box(x0, u0 - .1, out, .05, .1, .05, GREY); }
    G.box((a + b) / 2, u0 - .09, .06 + out, b - a, .12, .07, mul(C, .7)); G.box((a + b) / 2, u0 - .14, .1, b - a, .07, .07, GREY); G.under(a, b, u0 + .03, .06, out, { col: mul(C, .35), lit: .1 });
  }
  const back = (G, a, b, top, f, pink, k) => { const n = max(1, round((b - a) / 3)); for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; G.panel(x0, x1, 0, top, f, { cell: (k + i) % 2 ? 'in_butcher' : 'in_butcher_m', col: pink ? [1, .72, .78] : [1, 1, 1], lit: .55 }); } };
  const tube = (G, a, b, u, f, pink = 1) => { G.box((a + b) / 2, u, f, b - a, .035, .035, pink ? PINK : [1, .96, .9], { lit: 1 }); };
  const MEAT = ['beefsteak', 'porkbelly', 'beefsirloin', 'porkribs', 'beefcubes', 'porkneck', 'beefthin', 'porkshort', 'cutsa', 'cutsb', 'cutsc', 'cutsd'];
  /** White steel booth: a case of glass with trays under pink lamps, a printed panel below, a board on top */
  function booth(G, c, w, f, { name, board: b }, far) {
    const d = .85, a = w / 2, f0 = f - d / 2, f1 = f + d / 2, P = .045;
    G.box(c, .1, f, w, .72, d, WHITE); G.box(c, 0, f, w - .12, .1, d - .12, DARK); G.box(c, .82, f, w + .06, .05, d + .06, STEEL);
    for (const [x, z] of [[-a + .03, f1 - .03], [a - .03, f1 - .03], [-a + .03, f0 + .03], [a - .03, f0 + .03], [0, f1 - .03]]) G.box(c + x, .87, z, P, .82, P, WHITE);
    for (const u of [.87, 1.64]) { G.box(c, u, f1 - .03, w, P, P, WHITE); G.box(c, u, f0 + .03, w, P, P, WHITE); for (const k of [-1, 1]) G.box(c + k * (a - .03), u, f, P, P, d, WHITE); }
    G.box(c, 1.69, f, w + .1, .05, d + .1, WHITE); G.flat(c - a, c + a, .875, f0, f1, { col: lin('#d9dcdc'), lit: .5 });
    tube(G, c - a + .12, c + a - .12, 1.6, f + .1); tube(G, c - a + .12, c + a - .12, 1.6, f - .18);
    // two sloped rows, and a shelf with a third
    const n = floor((w - .16) / .46); for (let i = 0; i < n; i++) { const x = c + (i - (n - 1) / 2) * .46; G.tray(MEAT[floor(r() * 12)], x, .9, f + .16, { tilt: .07, lit: .35, far }); G.tray(MEAT[floor(r() * 12)], x, 1.0, f - .18, { tilt: .07, lit: .35, far }); if (!far && i % 2) { const k = 1 + floor(r() * 4); G.card('card' + k, x + .2, .93, f + .31, { w: .17, h: .12, lean: .03, lit: .3 }); } }
    G.box(c, 1.27, f - .2, w - .1, .02, .36, lin('#cfd6d8')); for (let i = 0; i < n; i++) if (r() < .7) G.tray(MEAT[floor(r() * 12)], c + (i - (n - 1) / 2) * .46, 1.29, f - .2, { d: .28, lit: .35, far });
    const s = b || [name, WORDS.meat, '#f4f1e8', '#b3201c'], [t, sub, bg, ink] = s, H = .4, fit = (x, m, h) => { const q = wide(x, h); return q > m ? h * m / q : h; };
    G.box(c, 1.74, f1 - .1, .05, .12, .05, STEEL); board(G, c, 2.06, f1 - .08, w, .46, [['box', 0, 0, w + .04, .46, .07, bg, .5, '#8d8a84'], ['band', 0, -.175, w, .09, .073, ink, .5], T(t, 0, .05, fit(t, w * .9, .26), ink, { d: .076, face: 1 })]);
    board(G, c, .46, f1 + .005, w - .1, .62, [['box', 0, 0, w - .1, .6, .012, bg, .5, '#8d8a84'], T(t, 0, .13, fit(t, w * .84, .21), ink, { d: .016, face: 1 }), T(sub, 0, -.14, fit(sub, w * .84, .13), ink, { d: .016 })]); void H;
    solid(G, c, f0, f1, w, 1.7); return f1;
  }
  function table(G, c, w, f, far) {
    G.box(c, .76, f, w, .04, .72, STEEL); G.box(c, .2, f, w - .1, .03, .6, mul(STEEL, .7)); for (const x of [-1, 1]) for (const z of [-1, 1]) G.box(c + x * (w / 2 - .05), 0, f + z * .3, .045, .76, .045, STEEL);
    const n = floor(w / .85); for (let i = 0; i < n; i++) { const x = c + (i - (n - 1) / 2) * .85; G.tray(r() < .5 ? 'meatheap' : 'offal', x, .8, f, { w: .78, d: .58, lit: .2, far }); }
    if (!far) { G.box(c - w * .3, .23, f, .56, .26, .4, WHITE, { cell: 'foam', all: true }); G.box(c + w * .2, .23, f, .52, .3, .36, WHITE, { cell: 'crate', tint: lin('#d9b62a'), all: true }); }
    solid(G, c, f - .36, f + .36, w, .8); return f + .36;
  }
  const frameDoor = (G, a, b, top, f, col, n, glass = lin('#2a3438'), lit = .15) => { const s = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + s * i; G.panel(x, x + s, 0, top, f, { col: mul(glass, .8 + r() * .5), lit }); G.box(x + .035, 0, f + .02, .07, top, .05, col); G.box(x + s - .035, 0, f + .02, .07, top, .05, col); G.box(x + s / 2, 0, f + .02, s, .42, .05, col); G.box(x + s / 2, top - .08, f + .02, s, .08, .05, col); } };

  // ---- the shops
  SHOPS.forEach(([wall, a, b, kind, o], i) => {
    const W = F[wall], m = (a + b) / 2, w = b - a, p = W.at(m, 0, 1.6), G = on(W, ground(p[0], p[2])), long = wall === 'hyundai' || wall === 'myeongsun', top = long ? 2.95 : wall === 'yuchang' ? 2.7 : 2.85, far = false, id = 'usi' + i; let reach = 0;
    G.box(a - .05, 0, .1, .12, top, .22, wall === 'yuchang' ? GREEN : GREY); G.box(b + .05, 0, .1, .12, top, .22, wall === 'yuchang' ? GREEN : GREY);
    if (kind === 'case' || kind === 'open') {
      back(G, a, b, top, .05, o.pink, i); tube(G, a + .3, b - .3, top - .12, .5, o.pink);
      if (kind === 'case') { const bw = Math.min(2.1, w * .68), c = a + .15 + bw / 2, e = booth(G, c, bw, 1.3, o, far); reach = e; if (w - bw > .9) { const t = b - (w - bw) / 2 - .05; G.box(t, 0, 1.1, .6, .28, .42, WHITE, { cell: 'foam', all: true }); G.box(t, .28, 1.1, .6, .28, .42, WHITE, { cell: 'foam', all: true }); G.box(t, .56, 1.1, .52, .3, .36, WHITE, { cell: 'crate', tint: lin('#d9b62a'), all: true }); solid(G, t, .9, 1.35, .6, .86); } people.push([G, c, .5, id, o]); stalls.push([G, c, e, id, o, bw]); }
      else { const tw = Math.min(w - .9, 3.5); reach = table(G, a + .2 + tw / 2, tw, 1.3, far); G.card('scale', a + tw - .15, .8, 1.25, { back: true }); if (!far && w - tw > .8) { const t = b - .42; for (let k = 0; k < 3; k++) G.box(t, k * .3, 1.15, .52, .3, .4, WHITE, { cell: 'crate', tint: lin(['#d9b62a', '#d9b62a', '#2f6fb0'][k]), all: true }); solid(G, t, .95, 1.35, .54, .9); } people.push([G, a + .2 + tw * .5, .55, id, o]); stalls.push([G, a + .2 + tw / 2, reach, id, o, tw]); }
      lamps.push([...[G.at(m, 2.4, 1)].map(v => [v[0], v[2], v[1]])[0], '', 0, 0, 0, 1, 2.4, 6.5, 1, 0]);
    } else if (kind === 'diner' || kind === 'pub' || kind === 'glass') {
      const col = kind === 'pub' ? lin('#2a2523') : kind === 'glass' ? STEEL : lin('#3a2c24'), wallC = kind === 'pub' ? lin('#d9782a') : kind === 'glass' ? PALE : lin('#6b4634');
      G.panel(a, b, 0, top, .04, { col: wallC }); G.panel(a + .5, b - .5, .7, top - .25, .07, { cell: kind === 'glass' ? 'back-office' in M.cells ? 'back-office' : 'in_store' : i % 2 ? 'in_diner' : 'in_diner_m', col: [.8, .8, .8], lit: .5 });
      const n = max(3, round((w - 1) / .95)), s = (w - 1) / n; for (let k = 0; k <= n; k++) G.box(a + .5 + s * k, .1, .1, .06, top - .3, .07, col); for (const u of [.68, top - .28, 1.9]) G.box(m, u, .1, w - 1, .06, .07, col); G.box(m, .1, .1, w - 1, .58, .06, mul(wallC, .7));
      const dx = a + .5 + s * (floor(n / 2) + .5); G.box(dx, 0, .12, s, 2.08, .05, col); G.panel(dx - s / 2 + .1, dx + s / 2 - .1, .25, 1.98, .15, { col: lin('#3c474a'), lit: .25 }); G.box(dx + s * .32, .9, .17, .03, .35, .04, STEEL); G.box(dx, 0, .35, s + .3, .06, .6, GREY);
      if (kind === 'diner' && !far) { G.box(a + .25, 0, .45, .5, .36, .4, WHITE, { cell: 'carton', all: true }); G.card('ac', b - .35, .1, .3, { w: .75, h: .58 }); G.box(b - .35, .1, .17, .78, .6, .25, WHITE); }
      lamps.push([...[G.at(m, 2.4, 1)].map(v => [v[0], v[2], v[1]])[0], '', 0, 0, 0, 1, 1.8, 6, 1, 0]);
    } else if (kind === 'doors' || kind === 'yellow') {
      if (kind === 'yellow') { G.panel(a, b, 0, top, .05, { col: lin('#d9a51e') }); G.box(m, 1, .08, 1.7, 1.3, .06, WHITE); for (const k of [-1, 1]) G.panel(m + k * .42 - .36, m + k * .42 + .36, 1.07, 2.22, .12, { col: lin('#27302f'), lit: .15 }); }
      else { G.panel(a, b, 0, top, .04, { col: o.blue ? lin('#d7c069') : PALE }); frameDoor(G, a + .1, b - .1, 2.5, .08, o.blue ? lin('#2f62b0') : WHITE, max(3, round(w / .95))); }
      if (o.let) for (const k of [-1, 1]) board(G, m + k * .42, 1.62, .16, .3, .32, [['box', 0, 0, .3, .32, .005, '#f6f5f0', .5], T(k < 0 ? WORDS.let1 : WORDS.let2, 0, 0, .2, '#2b2b2b', { d: .008 })]);
    } else if (kind === 'shut') G.panel(a, b, 0, top, .06, { cell: 'shutter', col: [.85, .86, .86] });
    else { G.panel(a, b, 0, top, .05, { col: mul(DARK, .8), lit: .2 }); G.panel(a + .2, b - .2, 0, top - .2, .06, { cell: 'in_store', col: [.5, .5, .5], lit: .4 }); tube(G, a + .5, b - .5, top - .25, .3, 0); if (o.stairs) for (let k = 0; k < 4; k++) G.box(m - 1, 0, .2 + k * .28, 2.6, .17 * (4 - k) * .0 + .02, .26, GREY); }
    G.panel(a, b, top, wall === 'yuchang' ? 3.3 : top + .2, .12, { col: DARK });
    if (o.awn) { const f1 = wall === 'west' || wall === 'east' || wall === 'valley' ? 1.9 : 2.35; awning(G, a, b, .14, long ? 2.85 : 2.82, f1, long ? 2.45 : 2.4, o.awn, o.stripe); }
  });

  // ---- 유창상가: the pale band of panels over the shops, green pillars, windows that stand open
  { const G = on(F.yuchang), w = WALLS.yuchang.w, a = w / 2, n = 27; for (let i = 0; i < n; i++) { const x = -a + w * (i + .5) / n, c = mul(PALE, .88 + r() * .2); for (const [u, h] of [[3.3, 1.28], [4.6, 1.3], [5.92, 1.3]]) G.box(x, u, .16, w / n - .03, h, .3, mul(c, .95 + r() * .1), { lit: .16 }); } G.panel(-a, a, 3.3, 7.2, .1, { col: GREY }); G.box(0, 3.24, .2, w, .1, .42, GREY); G.box(0, 7.2, .2, w + .2, .12, .46, STEEL); G.under(-a, a, 3.24, 0, .4, { col: DARK });
    for (let i = 0; i < 9; i++) { const x = -a + .35 + i * (w - .7) / 8; G.box(x, 0, .24, .62, 3.24, .36, GREEN); G.box(x, 2.25, .43, .5, .6, .02, WHITE); }
    // green glass in small panes up to the roof, many of them pushed open, and the grey panels of the stair tower at the east end
    { const g0 = -a + .1, g1 = a - 4, nx = 28, nu = 23, du = 1.43, u0 = 7.3, dx = (g1 - g0) / nx, TINT = ['#558f80', '#63a08e', '#74b09d', '#4a8072', '#86bdaa'].map(lin), holes = new Set(); for (let k = 0; k < 44; k++) { const i = floor(r() * nx), j = floor(r() * nu); if (!(j < 5 && (i > 1 && i < 15 || i > 16))) holes.add(i + ',' + j); }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) { const x = g0 + i * dx, u = u0 + j * du, c = TINT[floor(r() * 5)], open = holes.has(i + ',' + j); G.panel(x, x + dx, u, u + du, .07, { col: open ? DARK : mul(c, j % 3 === 2 ? .7 : 1), lit: open ? .02 : .2 }); if (open) sheet(G, [[x + .05, u + .1, .55], [x + dx - .05, u + .1, .55], [x + dx - .05, u + du - .06, .12], [x + .05, u + du - .06, .12]], { col: mul(c, 1.25), lit: .15 }, .6); }
      for (let i = 0; i <= nx; i++) G.box(g0 + i * dx, u0, .08, i % 4 ? .05 : .1, nu * du, .09, lin('#8fa8a0')); for (let j = 0; j <= nu; j++) G.box((g0 + g1) / 2, u0 + j * du - .03, .08, g1 - g0, j % 3 ? .05 : .12, .1, lin('#8fa8a0'));
      for (let j = 0; j < 16; j++) for (let k = 0; k < 3; k++) G.box(g1 + .68 + k * 1.3, u0 + j * 2.06, .1, 1.27, 2.03, .16, mul(PALE, .86 + r() * .14));
      for (let k = 0; k < 9; k++) { const x = g0 + (1.5 + floor(r() * (nx - 2))) * dx, u = u0 + (6 + floor(r() * 15)) * du; G.box(x, u, .3, .8, .6, .42, WHITE); G.card('ac', x, u, .52, { w: .8, h: .6 }); } }
    const S = F.annexS, E = F.annexE, A = on(S), B = on(E); for (const [H, w2] of [[A, 7.3], [B, 7.2]]) { H.box(0, 2.9, .28, w2 + .5, .5, .5, lin('#6a4a3a')); H.box(0, 2.84, .9, w2 + .8, .08, 1.5, lin('#3d4042')); H.under(-w2 / 2, w2 / 2, 2.83, .1, 1.6, { col: DARK }); } }
  // ---- the long canopies of 현대,협동 and 명선
  { const G = on(F.hyundai); G.box(3.3, 3.95, .1, 19.2, 1.35, .2, lin('#585c59')); canopy(G, -6.25, 12.9, 3, .75, 2.15, '#5b5048'); G.box(-9.6, 2.95, .16, 6.8, .12, .3, lin('#b3661c')); G.box(-9.6, 3.9, .2, 6.9, .1, .5, lin('#6b6a66')); }
  { const G = on(F.myeongsun), P = lin('#4d382b'); for (let i = 0; i < 9; i++) G.box(0, 3.72 + i * .145, .1, 16.5, .13, .17 + (i % 2) * .02, mul(P, .8 + r() * .5)); canopy(G, -8.15, 8.15, 3, .68, 2.15, '#6d6a68'); for (const x of [-5.5, 1, 5]) { G.box(x, 7.4, .08, 2.6, 1.9, .06, lin('#7f8480')); for (const k of [-1, 1]) G.panel(x + k * .62 - .58, x + k * .62 + .58, 7.5, 9.2, .12, { col: lin('#3f7f78'), lit: .1 }); } }
  { const G = on(F.uil); G.box(0, 2.9, .12, 13.9, .95, .2, lin('#d8d5cc')); const C = on(F.corner); C.box(0, 2.9, .12, 6, .95, .2, lin('#d8d5cc')); }
  for (const [k, c] of [['valley', '#3b3e40'], ['east', '#b9ab90'], ['west', '#cfcdc6']]) { const G = on(F[k]); G.box(0, 2.85, .1, WALLS[k].w, .95, .2, lin(c)); }

  // ---- the planted edge of the car park: steel troughs, shrubs, a lattice of brown slats
  const K = new Kit(1), IRON = lin('#2b2c2b'), SOIL = lin('#3a2c20'), BROWN = lin('#5a3b28');
  for (let x = EDGE.x0; x < EDGE.x1 - 1; x += 2.1) {
    if (x + 2.1 > EDGE.gap[0] && x < EDGE.gap[1]) continue; const c = x + 1.05, y = ground(c, EDGE.z), E = on({ x: c, z: EDGE.z, yaw: 0, y, at: (a, u, f) => [c + a, y + u, EDGE.z + f] }), L = -.55;
    E.box(0, -.05, .2, 2.1, .5, .9, IRON, { open: true }); E.flat(-1.02, 1.02, .4, -.2, .6, { col: SOIL }); solid(E, 0, -.65, .65, 2.1, 1.3);
    for (const k of [-1.05, 1.05]) if (k > 0 || x === EDGE.x0) E.box(k, 0, L, .1, 1.5, .1, BROWN); for (const u of [.5, 1.36]) E.box(0, u, L, 2.1, .07, .05, BROWN);
    for (const s of [-1, 1]) for (let i = -3; i < 9; i++) { let a = -1 + i * .26, b = a + .8, u0 = .55, u1 = 1.35; const cut = v => max(-1, Math.min(1, v)), A = cut(a), B = cut(b); if (B - A < .06) continue; const ua = u0 + (A - a), ub = u0 + (B - a), t = .028, P = [[s * A, ua - t], [s * B, ub - t], [s * B, ub + t], [s * A, ua + t]], f = L + s * .012; void u1; const q = s > 0 ? P : [P[1], P[0], P[3], P[2]]; E.q(q.map(([p, u]) => [p, u, f]), { col: BROWN }); E.q([q[1], q[0], q[3], q[2]].map(([p, u]) => [p, u, f]), { col: mul(BROWN, .7) }); }
    for (let i = 0; i < 2; i++) { const h = .55 + r() * .45, p = E.at(-.5 + i * 1 + r() * .2, .38, .22); shrubby(K, p[0] - O.x, p[1] - O.y, p[2] - O.z, .5 + r() * .12, h, .4, 70, .105, [.055 + r() * .03, .085 + r() * .03, .03], floor(r() * 9e5), { n: 6, m: 3 }); }
  }
  // the stone with the name of the market, a notice board, a bench, round stones, and the ox
  { const y = ground(STONE.x, STONE.z), E = on({ ...STONE, y, at: (a, u, f) => [STONE.x + a, y + u, STONE.z + f] }), S = lin('#2f3133'); E.box(0, 0, 0, 2.5, .2, .8, lin('#8b8a86')); E.box(0, .2, 0, 2.2, 1.25, .34, S); E.box(0, 1.45, 0, 2.05, .08, .28, mul(S, 1.2)); board(E, 0, .88, .17, 2, .9, [T(WORDS.name, 0, .1, .27, '#e9e4d2', { d: .006, face: 4 }), T(WORDS.old, 0, -.25, .15, '#cfc8b2', { d: .006, face: 4 })]); solid(E, 0, -.4, .4, 2.5, 1.5);
    const q = [-7174.6, 11083.9], g = ground(...q), N = on({ x: q[0], z: q[1], yaw: 0, y: g, at: (a, u, f) => [q[0] + a, g + u, q[1] + f] }); for (const k of [-.85, .85]) N.box(k, 0, 0, .07, 2.05, .07, lin('#4a4d50')); N.box(0, .8, 0, 1.7, 1.15, .1, lin('#4a4d50')); N.panel(-.78, .78, .87, 1.88, .055, { col: lin('#cfd9da'), lit: .2 }); board(N, 0, 1.66, .056, 1.5, .3, [T(WORDS.board, 0, 0, .15, '#1f3d5c', { d: .006 })]); board(N, 0, 1.2, .056, 1.4, .5, [T(WORDS.halls, 0, .12, .1, '#333333', { d: .006 }), T(WORDS.hours, 0, -.08, .09, '#333333', { d: .006 })]); solid(N, 0, -.06, .06, 1.8, 2);
    for (const x of [-7184.9, -7178.3]) { const h = ground(x, 11084.3); M.box(x, h + .38, 11084.3, 0, 1.5, .06, .42, lin('#8a5d36')); for (const k of [-.6, .6]) M.box(x + k, h, 11084.3, 0, .09, .38, .36, IRON); }
    const oy = ground(OX.x, OX.z); M.box(OX.x + .2, oy - .04, OX.z, 0, 3.3, .04 + OX.up, 1.5, lin('#55585a')); solids.push({ pts: [[-1.05, -.4], [1.5, -.4], [1.5, .4], [-1.05, .4]].map(([a, b]) => [OX.x + a, OX.z + b]), top: oy + OX.up + 1.45 });
    for (let i = 0; i < 5; i++) { const x = -7180.6 + i * 1.45, z = 11081.9, h = ground(x, z); K.at(x - O.x, h - O.y, z - O.z, k => { const C = lin('#9b9a95'), R = .25, P = (a, b) => [R * cos(a) * sin(b), R * .96 + R * cos(b), R * sin(a) * sin(b)]; for (let j = 0; j < 6; j++) for (let t = 0; t < 10; t++) { const a0 = t / 10 * PI * 2, a1 = (t + 1) / 10 * PI * 2, b0 = j / 6 * PI, b1 = (j + 1) / 6 * PI, p = [P(a1, b0), P(a1, b1), P(a0, b1), P(a0, b0)]; k.face(p, C, p.map(v => { const l = hypot(v[0], v[1] - R * .96, v[2]); return [v[0] / l, (v[1] - R * .96) / l, v[2] / l]; })); } }); solids.push({ pts: [[-.24, -.24], [.24, -.24], [.24, .24], [-.24, .24]].map(([a, b]) => [x + a, z + b]), top: h + .48 }); } }
  // food carts under orange roofs by the basement way
  CARTS.forEach(([x, z, yaw, col], i) => { const y = ground(x, z), G = on(frame({ x, z, yaw }, y)); G.box(0, .35, 0, 2.3, .55, 1.05, WHITE); G.box(0, .9, 0, 2.4, .05, 1.15, STEEL); for (const a of [-1.1, 1.1]) for (const f of [-.5, .5]) { G.box(a, .95, f, .04, 1.3, .04, STEEL); G.box(a * .8, 0, f * .8, .12, .36, .2, DARK); } awning(G, -1.35, 1.35, -.75, 2.5, .95, 2.2, col); for (let k = 0; k < 4; k++) G.tray(['offal', 'meatheap', 'cutsc', 'offal'][k], -.8 + k * .54, .95, .1, { w: .5, d: .6, lit: .25 }); board(G, 0, .62, .53, 2.2, .46, [['box', 0, 0, 2.2, .46, .01, '#f4d21f', .5], T(i ? WORDS.head : WORDS.feet, 0, 0, .3, '#b3201c', { d: .014, face: 1 })]); solid(G, 0, -.55, .55, 2.3, 1); people.push([G, 0, -.95, 'usicart' + i, {}]); stalls.push([G, 0, .58, 'usicart' + i, { name: i ? WORDS.head : WORDS.feet, buy: 1 }, 2.3]); });

  // ---- 그린푸줏간: brick bands with round corners round big glass to the east, slits with fins on the car decks, a colonnade
  const pane = (G, a, b, u0, u1, f, nx, nu) => { const gl = lin('#42586a'); for (let i = 0; i < nx; i++) for (let j = 0; j < nu; j++) G.panel(a + (b - a) * i / nx, a + (b - a) * (i + 1) / nx, u0 + (u1 - u0) * j / nu, u0 + (u1 - u0) * (j + 1) / nu, f, { col: mul(gl, .75 + r() * .8), lit: r() < .25 ? .45 : .22 }); for (let i = 0; i <= nx; i++) G.box(a + (b - a) * i / nx, u0, f, .06, u1 - u0, .12, DARK); for (let j = 0; j <= nu; j++) G.box((a + b) / 2, u0 + (u1 - u0) * j / nu - .03, f, b - a, .06, .1, DARK); };
  /** A ribbon of brick round an opening, its corners rounded inside and out */
  const ribbon = (G, a, b, u0, u1, t, R, f0, f1) => { const ring = (A, B, U, V, q) => { const P = []; for (const [cx, cu, s] of [[B - q, V - q, 0], [A + q, V - q, 1], [A + q, U + q, 2], [B - q, U + q, 3]]) for (let k = 0; k <= 5; k++) { const g = (s + k / 5) * PI / 2; P.push([cx + q * cos(g), cu + q * sin(g)]); } return P; }, I = ring(a + t, b - t, u0 + t, u1 - t, R * .55), E = ring(a, b, u0, u1, R), n = I.length, tone = () => mul(BRICK, .93 + r() * .12);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; G.q([[...I[i], f1], [...E[i], f1], [...E[j], f1], [...I[j], f1]], { col: tone(), lit: .16 }); G.q([[...E[i], f1], [...E[i], f0], [...E[j], f0], [...E[j], f1]], { col: mul(BRICK, .8), lit: .12 }); G.q([[...I[j], f1], [...I[j], f0], [...I[i], f0], [...I[i], f1]], { col: mul(BRICK, .62) }); } };
  { const G = on(F.greenE), a = WALLS.greenE.w / 2; pane(G, -a + .6, a - .6, .2, 25.6, .1, 14, 10); ribbon(G, -a, a * .15, 4.4, 26.8, 1.5, 2.6, .05, .95); ribbon(G, -a * .1, a, 9.2, 26.8, 1.5, 2.6, .05, .75); G.box(-a + .8, 0, .5, 1.6, 6, .9, BRICK); G.box(a * .15 - .8, 0, .5, 1.6, 6, .9, BRICK); G.box(a - .8, 0, .4, 1.6, 11, .7, BRICK); G.box(4, 3.5, 1, 5, .9, 1.9, lin('#3c3e40')); for (const k of [2.6, 4, 5.4]) G.panel(k - .65, k + .65, .2, 2.7, .2, { col: lin('#8fa3a8'), lit: .5 }); lamps.push([...[G.at(4, 3.2, 1.6)].map(v => [v[0], v[2], v[1]])[0], '', 0, 0, 0, 1, 2.2, 8, 1, 0]); }
  { const G = on(F.greenS), w = WALLS.greenS.w, a = w / 2, s0 = -a + 9.5, s1 = a - 3; for (let fl = 0; fl < 4; fl++) { const u = 6.1 + fl * 3.7; G.panel(s0, s1, u, u + 1.75, .05, { col: mul(DARK, .9), lit: .08 }); G.box((s0 + s1) / 2, u - .12, .22, s1 - s0, .14, .4, mul(BRICK, .8)); } const n = 54; for (let i = 0; i <= n; i++) G.box(s0 + (s1 - s0) * i / n, 5.9, .2, .1, 14.1, .3, mul(BRICK, .85 + r() * .2)); for (let i = 0; i < 9; i++) G.box(-a + .7 + i * .95, .2, .3, .28, 26.4, .55, mul(BRICK, .9 + r() * .15)); pane(G, s0, s1 - 15, 21.6, 25.4, .08, 12, 2);
    G.panel(s0, a - .4, 0, 4.1, .06, { col: mul(DARK, 1.2), lit: .12 }); for (let i = 0; i < 7; i++) { const x = s0 + .5 + i * (a - s0 - 1.2) / 6; G.box(x, 0, .4, .9, 4.2, .7, BRICK); if (i < 6) G.panel(x + .8, x + (a - s0 - 1.2) / 6 - .8, .1, 3, .1, { cell: i % 2 ? 'in_butcher' : 'in_store', col: [.75, .75, .75], lit: .45 }); G.box(x, 4.2, 1.2, .18, .26, 2.3, lin('#8d9194')); } G.box((s0 + a) / 2, 4.42, 1.2, a - s0, .08, 2.3, lin('#a9adb0')); G.box((s0 + a) / 2, 4.1, 2.32, a - s0, .42, .1, lin('#8d9194')); G.under(s0, a, 4.4, .1, 2.3, { col: lin('#6d7072') }); for (let i = 0; i < 4; i++) lamps.push([...[G.at(s0 + 5 + i * 9, 3.6, 1.6)].map(v => [v[0], v[2], v[1]])[0], '', 0, 0, 0, 1, 1.8, 7, 1, 0]); }
  return { O, M, K, F, boards, people, stalls, solids, lamps, on };
}

const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** The finished mesh: goods, fronts, shrubs and the ox */
export function meshOf(THREE, B, material, ground) {
  const P = B.M.packed(), uv = [P.uv[0], P.uv[1]]; for (let i = 0; i < 1; i++) { const q = maker(B.O, SHEETS); q.face([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]); const p = q.packed(); uv[0] = p.uv[0]; uv[1] = p.uv[1]; } // the white spot of the sheets
  const plain = (pos, nor, col, index) => { const n = pos.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), U = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = round(nor[i * 3 + k] * 127); C[i * 4 + k] = round(Math.min(1, col[i * 3 + k]) * 255); } C[i * 4 + 3] = 255; U[i * 2] = uv[0]; U[i * 2 + 1] = uv[1]; } return { n, position: pos, normal: N, color: C, uv: U, aLit: new Uint8Array(n * 4), index }; };
  const s = toGeometry(THREE, B.K), shrubs = plain(s.attributes.position.array, s.attributes.normal.array, s.attributes.color.array, s.index.array);
  const v = new Int16Array(bytes(BULL.v).buffer), nn = new Int8Array(bytes(BULL.n).buffer), ix = new Uint16Array(bytes(BULL.i).buffer), n = v.length / 3, pos = new Float32Array(v.length), nor = new Float32Array(v.length), col = new Float32Array(v.length), y = ground(OX.x, OX.z) + OX.up, HIDE = lin('#b9762c'), HOOF = lin('#4a3019'), HORN = lin('#d9c9a4');
  for (let i = 0; i < n; i++) { const [a, b, c] = [v[i * 3] / 16e3, v[i * 3 + 1] / 16e3, v[i * 3 + 2] / 16e3]; pos[i * 3] = OX.x + a - B.O.x; pos[i * 3 + 1] = y + b - B.O.y; pos[i * 3 + 2] = OX.z + c - B.O.z; for (let k = 0; k < 3; k++) nor[i * 3 + k] = nn[i * 3 + k] / 127; const C = b < .1 || a > 1.46 ? HOOF : b > 1.52 && Math.abs(c) > .1 ? HORN : mul(HIDE, .82 + Math.min(.3, b * .2) + .06 * sin(a * 21 + c * 13)); for (let k = 0; k < 3; k++) col[i * 3 + k] = C[k]; }
  const m = new THREE.Mesh(geometryOf(THREE, [P, shrubs, plain(pos, nor, col, ix)]), material); s.dispose(); m.position.set(B.O.x, B.O.y, B.O.z); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'market-usijang'; return m;
}
