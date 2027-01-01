// What always stands in Yeongdeungpo market: film roof on white ribs, posts, lattice beams, louvre walls with pictures, the grey fascia with its boards and
//   cube signs, the rooms of the shops, shutters, floors and the gates. Goods: yeongdeungpo-goods.js. Places, sources and estimates: yeongdeungpo-plan.js.
import { KIND as K, OPEN, SHUT } from './yeongdeungpo-kit.js';
import { ROOM, room } from './yeongdeungpo-house.js';
import { GLASS, ROOFS, LINES, GATES, HOUSE, bays, beside, free, hash, route } from './yeongdeungpo-plan.js';
import { TEXT, HOUSE_NAME, HOUSE_CUBE } from './yeongdeungpo-signs.js';
import { WEST_BAYS, WEST_LANES } from './yeongdeungpo-west.js';
const { sin, cos, PI, hypot, atan2, min, max, abs, round, floor, ceil } = Math;
const WHITE = 0xe9ebe9, STEEL = 0xd4d7d6, GREY = 0x7c848a, GREY2 = 0x868d92, BAR = 0x4a3027, GOLD = 0xd2a05c, CASE = 0xb4b9bc, NAVY = 0x1f3f77;
/** the stretch of the main street without a roof of its own: there the four roofs meet under one tent */
export const CROSS = [110.6, 123.2];

/** ground: height of the terrain, top: of what lies on it (kerbs and a hump at the north entrance) */
export function* build(S, T, ground, top = ground) {
  const y = {};          // height of the floor along each line: level across the street, so that beams and boards run straight
  for (const k in ROOFS) { const n = Math.ceil(LINES[k].length / 4), h = []; for (let i = 0; i <= n; i++) { const [x, z] = LINES[k].at(LINES[k].length * i / n); h.push(ground(x, z)); } y[k] = s => { const q = max(0, min(n - 1e-6, s / LINES[k].length * n)), i = floor(q); return h[i] + (h[i + 1] - h[i]) * (q - i); }; }
  const P = (k, s, o, h) => { const [x, z] = beside(k, s, 1, o); return [x, y[k](s) + h, z]; }, seat = (x, yy, z, yaw = 0) => S.at(x, yy, z, yaw), O = () => S.at(0, 0, 0);
  const all = bays(), inCross = (k, s) => k === 'main' && s > CROSS[0] && s < CROSS[1], bend = (r, o) => r.eave + r.rise * (1 - (o / r.half) ** 2);
  const spans = k => k === 'main' ? [[0, CROSS[0]], [CROSS[1], LINES.main.length - 1.5]] : [[0, LINES[k].length]];

  // ---- the roof. One sheet of film between two ribs hangs in a little; ribs are round pipes, three more run along
  for (const k in ROOFS) {
    const r = ROOFS[k], A = 8, film = k === 'd' ? 0xdfe6ea : 0xf1f1ec; O();
    for (const [a, b] of spans(k)) {
      const n = round((b - a) / 2.3), w = (b - a) / n;
      for (let i = 0; i <= n; i++) {
        const s = a + i * w, big = i % 2 === 0; S.tube(Array.from({ length: 7 }, (_, j) => { const o = -r.half + r.half * 2 * j / 6; return P(k, s, o, bend(r, o) - .08); }), big ? .06 : .035, big ? 4 : 3, WHITE, K.matte);
        if (big) { S.tube([P(k, s, -r.half, r.eave - .05), P(k, s, r.half, r.eave - .05)], .045, 5, STEEL, K.matte); S.tube([P(k, s, 0, r.eave - .05), P(k, s, 0, r.eave + r.rise - .08)], .025, 4, STEEL, K.matte); }
        if (i === n) break;
        const base = S.verts; for (const [q, sag] of [[s, 0], [s + w / 2, .13], [s + w, 0]]) for (let j = 0; j <= A; j++) { const o = -r.half + r.half * 2 * j / A, p = P(k, q, o, bend(r, o) - sag * (1 - (o / r.half) ** 4)), t = -2 * r.rise * o / r.half ** 2, [, , ux, uz] = LINES[k].at(q); S.v(...p, uz * t, 1, -ux * t, film, K.film, (q - a) % 27, o); }
        for (let h = 0; h < 2; h++) for (let j = 0; j < A; j++) { const a0 = base + h * (A + 1) + j, b0 = a0 + A + 1; S.tri(a0, a0 + 1, b0 + 1).tri(a0, b0 + 1, b0); }
      }
      for (const o of [-r.half * .62, 0, r.half * .62]) { const m = Math.ceil((b - a) / 16); S.tube(Array.from({ length: m + 1 }, (_, i) => P(k, a + (b - a) * i / m, o, bend(r, o) - .09)), .03, 3, WHITE, K.matte); }
      yield;
    }
  }
  // ---- both sides of each roof, in the steps of the shops and of the side streets between them
  for (const k in ROOFS) for (const side of [1, -1]) {
    const r = ROOFS[k], mine = all.filter(b => b.k === k && b.side === side), cuts = [0, ...mine.flatMap(b => [b.s0, b.s1]), LINES[k].length].sort((a, b) => a - b), turn = (a, b) => side > 0 ? [a, b] : [b, a];
    let last = -9, n = 0;
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i]; if (b - a < .05) continue; const shop = mine.find(q => q.s0 === a && q.s1 === b), L = b - a, m = max(1, round(L / 5)); O();
      for (let j = 0; j < m; j++) {
        let s0 = a + L * j / m, s1 = a + L * (j + 1) / m; if (inCross(k, (s0 + s1) / 2)) continue; if (k === 'main') { if (s0 < CROSS[0] && s1 > CROSS[0]) s1 = CROSS[0]; if (s0 < CROSS[1] && s1 > CROSS[1]) s0 = CROSS[1]; }
        const f = shop ? shop.f : free(k, side, s0) ? min(r.half, free(k, side, s0) - .42) : r.half, [q0, q1] = turn(s1, s0), at = (s, h, o = f) => P(k, s, side * o, h), len = s1 - s0, low = shop ? r.g[1] : r.g[1] + (k === 'd' ? .3 : .55);
        // louvres, with a picture on every other field (houses, hills, trees and dishes, in flat colours)
        const pic = k === 'd' ? 0 : hash(n * 7 + side + s0 | 0), wall = k === 'd' ? 0xc3c6c4 : k === 'xe' || (k === 'x' && s0 < 34) ? 0xb9aea2 : pic < .3 ? 0x587ea6 : pic < .8 ? 0x8fb2c8 : 0xa6bfcc; n++;
        S.quad(at(q0, low), at(q1, low), at(q1, r.eave), at(q0, r.eave), wall, K.louvre, [[0, low], [len, low], [len, r.eave], [0, r.eave]]);
        if (k !== 'd' && len > 3) mural(k, side, s0, s1, f, low, r.eave, wall, floor(hash(s0 * 3 + side) * 7), at);
        // lattice of the walkway under the eave, seen from below, and the edge beam
        S.quad(P(k, q0, side * f, r.eave - .02), P(k, q1, side * f, r.eave - .02), P(k, q1, side * (f - 1.1), r.eave - .02), P(k, q0, side * (f - 1.1), r.eave - .02), 0x8b9092, K.lattice, [[0, 0], [len, 0], [len, 1.1], [0, 1.1]]);
        for (const [o, h] of [[f - .02, r.eave], [f - 1.1, r.eave]]) S.tube([P(k, s0, side * o, h), P(k, s1, side * o, h)], .055, 3, STEEL, K.matte);
        if (r.half - f > .1) S.quad(at(q0, r.eave + .02), at(q1, r.eave + .02), at(q1, r.eave + .02, r.half + .1), at(q0, r.eave + .02, r.half + .1), WHITE, K.matte);
        // fascia: a grey steel band that leans out a little, with a drip edge; a side street gets a plain beam
        if (shop) { const [g0, g1] = r.g; S.quad(at(q0, g0, f - .09), at(q1, g0, f - .09), at(q1, g1, f), at(q0, g1, f), GREY, K.metal).quad(at(q0, g1, f), at(q1, g1, f), at(q1, g1 + .1, f - .1), at(q0, g1 + .1, f - .1), GREY2, K.metal).quad(at(q0, g0 - .05, f - .06), at(q1, g0 - .05, f - .06), at(q1, g0, f - .09), at(q0, g0, f - .09), 0x3c4246, K.metal); if (k !== 'd') S.quad(at(q0, g0 - .02, f - .1), at(q1, g0 - .02, f - .1), at(q1, g0 + .13, f - .105), at(q0, g0 + .13, f - .105), 0xc3ccd4, K.metal);
          const back = f + (shop.deep || .3); S.quad(at(q1, g0 - .02, f - .08), at(q0, g0 - .02, f - .08), at(q0, g0 + .02, back), at(q1, g0 + .02, back), k === 'd' ? 0x9a6a3c : 0x9a9288, k === 'd' ? K.slats : K.matte); }
        else S.quad(at(q0, low - .3), at(q1, low - .3), at(q1, low), at(q0, low), GREY2, K.metal);
      }
      // posts at the ends of the shops, not closer than 3.6 m, each with its foot plate; now and then a fire extinguisher
      for (const s of [a, b]) if (shop && s - last > 3.6 && !inCross(k, s)) { last = s; const o = shop.f - (k === 'd' ? .16 : .28), [x, , z] = P(k, s, side * o, 0), R = k === 'd' ? .085 : .19, h = shop.f < r.half - .3 ? r.g[1] : r.eave, by = y[k](s); seat(x, by, z); S.lathe([[R * 1.5, -.1], [R, .05], [R, h]], k === 'd' ? 7 : 9, 0, 0, 0, [0xa9acaa, 0xdfe1df, 0xdfe1df], K.matte); }
      if (shop) shop.ends = [[-1, 0], [1, 1]].filter(([, j]) => !mine.some(q => q !== shop && abs((side > 0) === (j === 0) ? q.s0 - shop.s1 : q.s1 - shop.s0) < .3)).map(q => q[0]), front(shop, y[k]((a + b) / 2), ROOFS[k]);
    }
    yield;
  }

  function mural(k, side, s0, s1, f, low, top, wall, what, at) {
    const L = s1 - s0, H = top - low, dark = wall === 0xb9aea2, mix = c => [16, 8, 0].map(h => ((c >> h & 255) * .42 + (wall >> h & 255) * .58) | 0), X = u => side > 0 ? s1 - u * L : s0 + u * L, p = (u, v, d) => at(X(u), low + v * H * (dark ? 1 : .72), f - .012 - d), quad = (u0, v0, u1, v1, col, d = 0) => S.quad(p(u0, v0, d), p(u1, v0, d), p(u1, v1, d), p(u0, v1, d), mix(col), K.louvre, [[u0 * L, v0 * H + low], [u1 * L, v0 * H + low], [u1 * L, v1 * H + low], [u0 * L, v1 * H + low]]), poly = (q, col) => S.fan(q.map(a => p(...a)), q.map(([u, v]) => [u * L, v * H + low]), mix(col), K.louvre), blob = (u, v, ru, rv, col, d = 0, a0 = 0, a1 = 2 * PI, n = 10) => { const q = [], uv = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, U = min(1, max(0, u + cos(a) * ru)), V = min(1, max(0, v + sin(a) * rv)); q.push(p(U, V, d)); uv.push([U * L, V * H + low]); } S.fan(q, uv, mix(col), K.louvre); };
    if (what > 3) return;
    if (dark) { // dishes drawn on the pale brown louvres
      for (let i = 0; i < 2; i++) { const u = .28 + i * .44, v = .4 + (what + i) % 2 * .1, c = [[0x8a3b22, 0xd9a03a], [0x3f6b34, 0xc84a2a], [0x6b4326, 0xe3d3a4], [0xb5542a, 0xf0e2b6]][(what + i * 3) % 4]; blob(u, v, .15, .1, 0x6f6257, 0, PI, 2 * PI); blob(u, v, .15, .035, 0xe8e0d0, .004); for (let j = 0; j < 5; j++) blob(u - .1 + j * .05, v + .03 + (j % 2) * .035, .034, .05, c[j % 2], .008, 0, 2 * PI, 8); } return;
    }
    blob(.2, 0, .5, .3, 0x4f7f4a, 0, 0, PI); blob(.78, 0, .42, .22, 0x6b9a57, .003, 0, PI);
    if (what === 0) { quad(.3, .12, .72, .34, 0x9a5b41, .006); for (let i = 0; i < 3; i++) quad(.35 + i * .13, .12, .42 + i * .13, .27, 0x4a2f28, .009); for (const [v, w] of [[.34, .27], [.5, .18]]) poly([[.51 - w, v, .012], [.51 + w, v, .012], [.51 + w * .72, v + .1, .012], [.51 - w * .72, v + .1, .012]], 0x3d4a55); quad(.41, .44, .61, .5, 0x9a5b41, .009); }
    else if (what === 1) for (let i = 0; i < 6; i++) quad(.06 + i * .15, .1, .17 + i * .15, .28 + hash(i + s0) * .42, [0x5d748c, 0x7e93a6, 0x49617c][i % 3], .006 + i * .001);
    else if (what === 2) for (let i = 0; i < 4; i++) { const u = .14 + i * .24, v = .34 + (i % 2) * .08; quad(u - .012, .12, u + .012, v, 0x6a4a30, .006); blob(u, v + .1, .075, .15, [0x3f7a3f, 0x5b9a4b][i % 2], .009); }
    else { blob(.72, .72, .075, .11, 0xf0c04a, .004); for (let i = 0; i < 3; i++) { quad(.12 + i * .22, .14, .28 + i * .22, .36, [0xd9d2bf, 0xc98a5a, 0xe0c9a0][i], .006); poly([[.1 + i * .22, .36, .009], [.3 + i * .22, .36, .009], [.25 + i * .22, .47, .009], [.15 + i * .22, .47, .009]], 0x8a3f32); } }
  }
  // ---- one shop: a thin brown bar on the grey fascia, the name in lit letters that stand off over it, a cube sign with the name in two lines, room, shutter
  function board(name, w, g0, g1, z, seed) {
    const gh = g1 - g0, bw = min(w - .5, 4.1), h = gh * .78, y0 = g0 + gh * .27, bh = gh * .29, text = name.replaceAll('/', ''), room = bw - bh * 2.1 - .5, big = min(h, room / T.width('s', text)), wide = T.width('s', text) * big, x = max(-bw / 2 + bh * 1.9 + wide / 2, -bw * .06 - (seed - .5) * .12);
    S.box(0, y0, z + .035, bw, bh, .07, BAR, K.matte, 'b'); S.box(bw / 2 - .05, y0, z + .037, .1, bh, .076, GOLD, K.metal, 'bdlr'); T.write(S, 'm', seed < .5 ? '*' : '~', -bw / 2 + bh * .95, y0 + bh * .56, z + .074, bh * 1.35, GOLD);
    T.write(S, 's', text, x, y0 + bh * .78, z + .075, big, 0xf2f6ff, { lit: true, deep: .085, side: 0xaab2ba });
  }
  /** cube sign on an arm, its written faces up and down the street: rounded corners, grey casing, pale lit face that ends in a yellow or blue haze */
  function cube(x, y, z, a, name, dark = false) {
    const t = .07, r = a * .11, half = a / 2 - r, ring = []; for (const [i, j, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let n = 0; n < 3; n++) { const v = (q + n / 2) * PI / 2; ring.push([i * half + cos(v) * r, j * half + sin(v) * r]); }
    S.box(x, y - .03, z / 2 + .05, .05, .06, z, 0x50565a, K.metal, 'fb');
    for (const e of [1, -1]) {
      S.push(x, y, z, e * PI / 2); const face = dark ? 0xb9b8b2 : 0xc6d9f4, k = dark ? K.matte : K.lamp, f = ring.map(([u, v]) => [u * .94, v * .94]); S.fan(ring.map(([u, v]) => [u, v, t]), ring, dark ? 0x8f9292 : CASE, K.matte); S.fan(f.map(([u, v]) => [u, v, t + .004]), f.map(([u, v]) => [u + a, v + a]), face, k);
      const w = a * .8, h0 = -a * .45, h1 = -a * .2; if (!dark) S.quad([-w / 2, h0, t + .007], [w / 2, h0, t + .007], [w / 2, h1, t + .007], [-w / 2, h1, t + .007], hash(x + name.length * 3.1 + y) < .6 ? [0xf0d98c, 0xf0d98c, face, face] .map(c => [c >> 16, c >> 8 & 255, c & 255]) : [0x9dbce4, 0xaac6ea, face, face].map(c => [c >> 16, c >> 8 & 255, c & 255]), k, [[a, a], [a + w, a], [a + w, a + .2], [a, a + .2]]);
      const two = name.split('/'), size = min(a * .34, ...two.map(q => a * .84 / T.width('s', q))); two.forEach((q, i) => T.write(S, 's', q, 0, a * .1 + (two.length > 1 ? (i ? -.5 : .5) * a * .34 : 0), t + .012, size, dark ? 0x3d3835 : 0x6a4f58)); S.pop();
    }
    S.push(x, y, z, PI / 2); ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; S.quad([u, v, t], [u, v, -t], [p, q, -t], [p, q, t], dark ? 0x8f9292 : CASE, K.matte); }); S.pop();
  }
  /** a printed board of the older part, each of its own kind, and what hangs over the lane beside it */
  function printed(q, w, g0, g1) {
    const h = g1 - g0, m = (g0 + g1) / 2, lit = !!q.lit; 
    if (q.name) { S.quad([-w / 2, g0, .02], [w / 2, g0, .02], [w / 2, g1, .02], [-w / 2, g1, .02], 0x8d918f, K.metal);
      const W = w - .16, low = q.foot ? h * .2 : 0, room = W * (q.ends ? .56 : .9), v = m + low / 2 + (q.sub ? h * .13 : 0), H = h * (q.sub ? .5 : q.foot ? .58 : .66), gap = (q.gap || 0) * H, n = [...q.name].length, k = min(1, room / (T.width(q.face, q.name) * H + gap * (n - 1)));
      S.box(0, g0 + .02, .07, W, h - .04, .11, q.bg, K.gloss, 'b'); S.box(0, g0 + .012, .07, W + .03, .02, .13, 0x9ea3a2, K.metal, 'b').box(0, g1 - .032, .07, W + .03, .02, .13, 0x9ea3a2, K.metal, 'b');
      if (q.foot) S.box(0, g0 + .03, .07, W - .02, low, .116, q.foot[0], K.gloss, 'budlr'); if (q.ends) for (const e of [-1, 1]) S.box(e * W * .4, g0 + .03, .07, W * .19, h - .06, .116, q.ends, K.gloss, 'budlr');
      let x = -(T.width(q.face, q.name) * H + gap * (n - 1)) * k / 2; for (const c of q.name) { const p = T.width(q.face, c) * H * k; T.write(S, q.face, c, x + p / 2, v, .134, H * k, q.ink, { lit }); x += p + gap * k; }
      if (q.sub) T.write(S, 'b', q.sub[0], 0, g0 + h * .2, .134, h * .22, q.sub[1], { max: room });
      // rain has run down from its upper edge
      for (let i = 0; i < 4; i++) { const X = (hash(w * 7 + i * 3.1) - .5) * W * .94; S.quad([X - .02, m - h * .2 * hash(i + w), .129], [X + .02, m - h * .2 * hash(i + w), .129], [X + .035, g1 - .03, .129], [X - .035, g1 - .03, .129], [q.bg >> 16, q.bg >> 8 & 255, q.bg & 255].map(c => c * .93), K.matte); }
    }
    if (q.round) { const [bg, ink, lines] = q.round, X = w / 2 - .45, Y = g1 + .34, Z = .78, r = .44, ring = Array.from({ length: 20 }, (_, i) => [cos(i / 10 * PI) * r, sin(i / 10 * PI) * r]); S.tube([[X, Y, .05], [X, Y, Z - r]], .022, 4, 0x6a6f72, K.metal).tube([[X, g1 - .1, .05], [X, Y, .35]], .014, 4, 0x6a6f72, K.metal);
      S.push(X, Y, Z, PI / 2); ring.forEach(([u, v], i) => { const [a, c] = ring[(i + 1) % 20]; S.quad([u, v, .06], [u, v, -.06], [a, c, -.06], [a, c, .06], 0xc9ccca, K.matte); }); for (const e of [0, PI]) { S.push(0, 0, 0, e); S.fan(ring.map(([u, v]) => [u, v, .06]), ring, 0xe9ebe9, K.gloss); S.fan(ring.map(([u, v]) => [u * .92, v * .92, .064]), ring, bg, K.gloss); lines.forEach((t, i) => { const n = lines.length, y = n > 2 ? [.21, -.01, -.23][i] : n > 1 ? [.09, -.13][i] : 0, c = [ink[i]].flat(), h = min(n > 2 ? [.2, .2, .14][i] : n > 1 && i ? (t.length < 4 ? .2 : .15) : .23, r * (n > 2 && i !== 1 ? 1.3 : 1.62) / T.width('b', t)), m = t.length / c.length; let x = -T.width('b', t) * h / 2; c.forEach((q, k) => { const u = t.slice(k * m, (k + 1) * m), v = T.width('b', u) * h; T.write(S, 'b', u, x + v / 2, y, .068, h, q); x += v; }); }); S.pop(); } S.pop(); }
    if (q.big) { const [bg, ink, lines] = q.big, W = 1.7, H = lines.length > 1 ? .92 : .66, X = -w / 2 + .35, Y = g1 + .12, Z = 1.05; for (const z of [Z - W * .38, Z + W * .38]) S.tube([[X, Y + H, z], [X, Y + H + .9, z * .75]], .012, 3, 0x3c4246); S.box(X, Y, Z, .07, H, W, 0x6b4a30, K.slats, '');
      for (const e of [-1, 1]) { S.push(X + e * .037, Y, Z, e * PI / 2); S.face(0, .04, 0, W - .08, H - .08, bg, K.gloss); lines.forEach((t, i) => { const top = lines.length > 1 && !i; T.write(S, top ? 'b' : 's', t, 0, top ? H - .19 : lines.length > 1 ? .36 : H / 2, .004, top ? .19 : .46, ink[i], { max: W - .2 }); }); S.pop(); } }
    if (q.hang) { const [bg, ink, t, more] = q.hang, X = -w / 2 + .3, Z = .62, H = .27 * [...t].length + .12 + (more ? .42 : 0), Y = more ? .15 : g1 - H + .5; S.box(X, Y, Z, .1, H, .42, bg, K.gloss, ''); S.tube([[X, Y + H - .1, .05], [X, Y + H - .1, Z]], .016, 4, 0x6a6f72, K.metal); for (const e of [-1, 1]) { S.push(X + e * .054, Y, Z, e * PI / 2); [...t].forEach((c, i) => T.write(S, 'b', c, 0, H - .2 - i * .27, .003, .27, ink)); if (more) more.split(' ').forEach((l, i) => T.write(S, 'b', l, 0, .36 - i * .12, .003, .1, 0xb3282c, { max: .38 })); S.pop(); } }
  }
  function plate(x, y, z, w, h, c, lines, ink, f = 'b') { S.box(x, y, z, w, h, .03, c, K.gloss, 'b'); const n = lines.length; lines.forEach((t, i) => T.write(S, f, t, x, y + h * (n - i - .5) / n, z + .019, h / n * .86, Array.isArray(ink) ? ink[i % ink.length] : ink, { max: w * .86 })); }
  function front(b, by, r) {
    const [g0, g1] = r.g, w = b.w, alley = b.k === 'd'; seat(b.x, by, b.z, b.yaw); const a = alley ? .54 : .7, cy = g0 + (alley ? .02 : .06), cx = -w / 2 + .48;
    if (b.name) { board(b.name, w, g0, g1, .0, b.seed); cube(cx, cy, .52, a, b.name); }
    if (b.more === 'inn') TEXT.inn.forEach((t, i) => cube(-w / 2 + .5 + i * 1.5, cy, .5, .56, t, true));
    if (b.more === 'pollack') plate(-w / 2 + .42, 1.55, .3, .62, .66, 0x1d3f9a, TEXT.pollack, 0xf4f6fa);
    if (b.more === 'chicken') { S.push(-w / 2 + 1.5, g0 - .42, .3); const q = Array.from({ length: 16 }, (_, i) => [cos(i / 8 * PI) * .33, sin(i / 8 * PI) * .24]); S.fan(q.map(([u, v]) => [u, v, .05]), q, 0xf2f2ee, K.gloss); S.fan(q.map(([u, v]) => [u * .9, v * .88, .055]), q, 0xc02a22, K.gloss); T.write(S, 'b', TEXT.chicken[0], 0, 0, .06, .34, 0xffffff); S.tube([[0, .24, .03], [0, .42, .03]], .012, 3, 0x50565a); S.pop(); S.when(OPEN); S.box(.7, g0 - .62, -.25, min(2.2, w * .5), .5, .02, 0xe2b92c, K.cloth, 'b'); T.write(S, 'b', TEXT.chicken[1], .7, g0 - .37, -.235, .27, 0x2a2320, { max: 1.95 }); S.when(0); }
    if (b.more === 'obok') { S.when(OPEN); const X = w / 2 - .3, Z = .95; S.box(X, .1, Z, .72, 1.75, .025, 0xf1ede2, K.cloth, 'd'); S.box(X, 1.32, Z, .73, .53, .03, 0xb3242a, K.cloth, 'd'); S.box(X, .1, Z, .73, .3, .03, 0xb3242a, K.cloth, 'd'); for (const [t, y, h, c] of [[TEXT.obok[0], 1.68, .26, 0xffffff], [TEXT.obok[1], 1.43, .17, 0xffffff], [TEXT.obok[3], .25, .11, 0xf4e04a]]) T.write(S, 'b', t, X, y, Z + .02, h, c, { max: .64 }); [...TEXT.obok[2]].forEach((t, i) => T.write(S, 'b', t, X, 1.19 - i * .215, Z + .02, .23, 0x1f2f6e)); S.box(X, 0, Z, .6, .1, .3, 0x3c4246, K.matte, 'd'); S.when(0); }
    if (!b.trade) { shut(b, w, g0, 0); const q = hash(b.seed * 53);
      if (b.more === 'inn') { S.box(-w / 4, 0, .02, 1.7, 2.3, .06, 0x6b4a30, K.slats, 'bd'); S.box(-w / 4, 0, .06, .92, 2.05, .05, 0xaab0b1, K.metal, 'bd'); S.face(-w / 4, .1, .09, .78, 1.86, 0x2b3438, K.gloss); S.box(-w / 4 + .3, .95, .1, .03, .3, .04, 0xd5d9da, K.metal, 'b'); S.box(-w / 4, 0, .3, 1.5, .14, .5, 0x8f8c84, K.matte, 'd'); }
      else if (q < .62) { // a stall under its cover, tied down, as shops leave it when they are closed
        const W = w - 1, h = .72, z = .55, c = q < .3 ? 0x2f5f93 : 0x5c6b52, d = .55, up = [-W / 2, -W / 6, W / 5, W / 2].map((x, n) => [x, h + .1 * hash(q * 9 + n)]); for (let n = 0; n < 3; n++) { const [a0, h0] = up[n], [a1, h1] = up[n + 1]; S.quad([a0, .01, z + d + .06], [a1, .01, z + d + .08], [a1, h1, z + d], [a0, h0, z + d], c, K.cloth).quad([a0, h0, z + d], [a1, h1, z + d], [a1, h1 + .1, z - d], [a0, h0 + .1, z - d], c, K.cloth); } for (const e of [-1, 1]) { const y = up[e < 0 ? 0 : 3][1], f = [e * W / 2, .01, z + d + .07], g = [e * W / 2, .01, z - d], t = [e * W / 2, y + .1, z - d], r = [e * W / 2, y, z + d]; e > 0 ? S.quad(f, g, t, r, c, K.cloth) : S.quad(g, f, r, t, c, K.cloth); S.tube([[e * W * .3, .02, z + d + .1], [e * W * .3, h + .06, z + d + .02], [e * W * .3, h + .2, z - d]], .008, 3, 0xd8c84a); } S.box(W * .2, h + .12, z, .34, .2, .26, 0xb08a5c, K.matte, 'd'); }
      return; }
    inside(b, w, g0, -(b.deep || .02) - .02);
  }
  /** the room: back wall of shelves or tiles, both sides, the shutter for the night */
  function inside(b, w, top, back) {
    const deep = b.deep || .02, alley = b.k === 'd';
    const eats = b.trade === 'meal' || b.trade === 'sundae' || GLASS.includes(b.trade), cold = b.trade === 'meat' || b.trade === 'chicken' || b.trade === 'fish'; S.when(OPEN); if (alley || eats) pane(b, w, top, -min(deep, alley ? 9 : .7) + .02);
    else if (cold) { S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, top, back], [-w / 2, top, back], b.trade === 'fish' ? 0xc6cfd1 : 0xdfe2df, K.brick); const n = 2 + (b.seed * 9 | 0) % 2, d = w * .62 / n; for (let i = 0; i < n; i++) { const x = (b.seed < .5 ? -w / 2 + .15 : w / 2 - .15 - d * n) + (i + .5) * d; S.box(x, .1, back + .12, d - .02, 1.95, .2, 0xa9b0b2, K.brush, 'bd'); S.box(x + d * .36, .95, back + .235, .03, .35, .03, 0x3c4246, K.matte, 'b'); S.box(x, 1.82, back + .225, d * .7, .1, .01, [0x2a62b8, 0xb3242a, 0x3c4246][(b.seed * 31 + i | 0) % 3], K.gloss, 'b'); }
      cheeks(b, w, back, top); }
    else { S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, top, back], [-w / 2, top, back], goodsWall(b), K.shelves, [[0, 0], [w, 0], [w, top], [0, top]]);
      cheeks(b, w, back, top); }
    shut(b, w, top, SHUT);
    if (deep > .6) for (const e of b.ends) flank(b, e, w, back, top);
  }
  function goodsWall(b) { return [40 + b.seed * 80, b.trade === 'cloth' ? 220 : b.trade === 'kitchen' ? 20 : 130, 50]; }
  /** both sides inside a shop: its goods hang and stand there too, tiles with a price list and a calendar where food is wet */
  function cheeks(b, w, back, top) {
    if (back > -.6) return; const wet = ['meat', 'chicken', 'fish'].includes(b.trade), d = -back;
    for (const e of [-1, 1]) { const x = e * w / 2, q = (z0, y0, z1, y1, c, kind, o = 0, uv = null) => { const X = x - e * o, [a, r] = e > 0 ? [z1, z0] : [z0, z1]; S.quad([X, y0, r], [X, y0, a], [X, y1, a], [X, y1, r], c, kind, uv); };
      if (wet) { q(back, 0, 0, top, 0xd3d8d6, K.brick); const t = back * (.35 + hash(b.seed * 7 + e) * .3); q(t - .26, 1.35, t + .26, 1.98, hash(b.seed + e) < .5 ? 0xf4f0dc : 0xf0d24a, K.matte, .012); for (let i = 0; i < 4; i++) q(t - .2, 1.44 + i * .13, t + .08 + hash(i + b.seed) * .12, 1.5 + i * .13, i > 2 ? 0xb3242a : 0x3a4048, K.matte, .016); }
      else q(back, 0, 0, top, goodsWall({ ...b, seed: hash(b.seed * 3 + e) }), K.shelves, 0, [[0, 0], [d, 0], [d, top], [0, top]]);
      S.box(x - e * .03, 0, -.03, .06, top, .06, [0x6f7678, 0x8a8f86, 0x4d5a66, 0x7a6a58][floor(hash(b.seed * 11 + e) * 4)], K.metal, 'bdu'); }
  }
  /** the outer wall of the last shop before a side street: old bricks or paint over them, a barred window, an outdoor unit, pipes, a meter box, bills */
  function flank(b, e, w, back, top) {
    const X = e * (w / 2 + .03), d = -back, old = b.seed < .55, q = (z0, y0, z1, y1, c, kind, o = 0) => { const x = X + e * o, [a, r] = e > 0 ? [z1, z0] : [z0, z1]; S.quad([x, y0, a], [x, y0, r], [x, y1, r], [x, y1, a], c, kind); }, at = z => back * z;
    q(back, 0, 0, top, old ? 0x8a5a48 : 0xa79f8e, old ? K.brick : K.matte); if (!old) q(back, 0, 0, 1.15, 0x4f6a72, K.matte, .008);
    if (d > 1.1) { const z = at(.62), l = min(.42, d * .24); q(z - l, 1.25, z + l, 2.0, 0x2a3136, K.gloss, .014); for (let i = 0; i <= 4; i++) S.tube([[X + e * .05, 1.2, z - l + i * l / 2], [X + e * .05, 2.05, z - l + i * l / 2]], .009, 3, 0xb9bdbe, K.metal); for (const y of [1.22, 2.03]) S.box(X + e * .04, y - .02, z, .05, .04, l * 2 + .1, 0xb9bdbe, K.metal, ''); }
    S.box(X + e * .17, 2.14, at(.5), .3, .5, min(.74, d * .6), 0xd3d4ce, K.matte, ''); { S.push(X + e * .325, 2.39, at(.5), e * PI / 2); S.disc(0, 0, 0, .001, 3, 0x2a2e30); const r = Array.from({ length: 12 }, (_, i) => [cos(i / 6 * PI) * .2, sin(i / 6 * PI) * .2]); S.fan(r.map(([u, v]) => [u, v, .002]), r, 0x34393c, K.metal); S.pop(); }
    S.box(X + e * .07, 1.4, at(.2), .12, .34, .24, 0xc9ccca, K.matte, ''); S.tube([[X + e * .05, 1.74, at(.2)], [X + e * .05, top, at(.2)]], .018, 4, 0xb4b6b2, K.matte); S.tube([[X + e * .05, 0, at(.93)], [X + e * .05, top, at(.93)]], .04, 6, 0x9ea3a4, K.metal);
    for (let i = 0; i < 3; i++) { const z = at(.3 + i * .17), y = 1.02 + hash(b.seed * 5 + i) * .1; q(z - .1, y - .26, z + .1, y, [0xf0ead8, 0xe8d24a, 0xd9e3ea, 0xe9b6a8][floor(hash(b.seed * 9 + i) * 4)], K.matte, .018 + i * .002); q(z - .08, y - .08, z + .06, y - .03, i % 2 ? 0x1d3f9a : 0xb3242a, K.matte, .024); }
    for (let i = 0; i < 3; i++) { const z = at(.24 + i * .26), r = .14 + hash(i + b.seed) * .04, x = X + e * .3; S.lathe([[r * .75, 0], [r, .26], [r * 1.06, .28]], 8, x, 0, z, [0x7a3a28, 0x4a4f52, 0x9a5a3c][i], K.matte); S.egg(x, .4, z, r * 1.25, .2, r * 1.25, 3, 7, [0x3f6b34, 0x56803a, 0x2f5b38][i], K.grain, 0x24401f); }
  }
  function shut(b, w, top, flag) { S.when(flag); for (const e of [-1, 1]) S.quad([e * w / 4 - w / 4 + .04, 0, -.03], [e * w / 4 + w / 4 - .04, 0, -.03], [e * w / 4 + w / 4 - .04, top, -.03], [e * w / 4 - w / 4 + .04, top, -.03], b.seed < .5 ? 0x9da2a0 : 0x8d979c, K.shutter); S.face(0, 0, .0, .07, top, 0x7d8284, K.metal); S.when(0); }
  // glass front of an eating house: door frames, writing on the panes
  function pane(b, w, top, z) {
    S.quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, top, z], [-w / 2, top, z], 0x3a332c, K.pane); const n = max(3, round(w / .95)); S.box(0, 0, z + .03, w, .32, .05, 0xb9bcbb, K.metal, 'dblr').box(0, 2.12, z + .03, w, .07, .06, 0xc6c9c8, K.metal, 'dblr');
    for (let i = 0; i <= n; i++) S.box(-w / 2 + i * w / n, 0, z + .03, .055, top, .06, 0xc6c9c8, K.metal, 'dbu');
  }

  // ---- the older west part: every front has another height, board and cover; where no sign is known there is an awning, a house wall or a door, never an empty board
  /** cloth or sheet metal from the wall out over the goods */
  function canopy(w, y0, z0, y1, z1, a, b = null, kind = K.cloth) {
    const n = b ? max(4, round(w / .42)) : 2, X = i => -w / 2 + w * i / n, sag = i => i % n && !b ? .05 : 0; for (let i = 0; i < n; i++) { const c = i % 2 && b ? b : a, u0 = X(i), u1 = X(i + 1), m = [(z0 + z1) / 2, (y0 + y1) / 2];
      S.quad([u0, y1 - sag(i), z1], [u1, y1 - sag(i + 1), z1], [u1, m[1] - .03 - sag(i + 1), m[0]], [u0, m[1] - .03 - sag(i), m[0]], c, kind).quad([u0, m[1] - .03 - sag(i), m[0]], [u1, m[1] - .03 - sag(i + 1), m[0]], [u1, y0, z0], [u0, y0, z0], c, kind).quad([u0, y1 - .17 - sag(i), z1 + .02], [u1, y1 - .17 - sag(i + 1), z1 + .02], [u1, y1 - sag(i + 1), z1], [u0, y1 - sag(i), z1], c, kind); }
    for (const e of [-1, 1]) { S.tube([[e * (w / 2 - .05), y0 - .5, z0], [e * (w / 2 - .05), y1 - .02, z1 - .02]], .016, 4, 0x8d9294, K.metal); S.quad([e * w / 2, y1 - .02, z1], [e * w / 2, y1 - .02, z0], [e * w / 2, y0, z0], [e * w / 2, y0, z0], a, kind); } S.tube([[-w / 2, y1 - .02, z1], [w / 2, y1 - .02, z1]], .018, 4, 0x8d9294, K.metal);
  }
  const TIN = [0x5f6e78, 0x6f4a3e, 0x4c6457, 0x7c7f7c];
  function west(b, by) {
    const w = b.w, q = b.sign, L = b.look, h = b.seed, back = -b.deep - .02, base = 2.62 + (q?.up || 0), band = [base, base + .74 * (q?.h || 1)], top = q?.name ? band[1] : 3.3; seat(b.x, by, b.z, b.yaw);
    // roof of sheet metal from the board back to the house, rusty at the edge
    S.quad([-w / 2 - .02, top - .02, .02], [w / 2 + .02, top - .02, .02], [w / 2 + .02, top + .3, back], [-w / 2 - .02, top + .3, back], TIN[floor(h * 4)], K.shutter); for (const e of b.ends) S.quad([e * w / 2, 2.5, e > 0 ? 0 : back], [e * w / 2, 2.5, e > 0 ? back : 0], [e * w / 2, top + (e > 0 ? .3 : 0), e > 0 ? back : 0], [e * w / 2, top + (e > 0 ? 0 : .3), e > 0 ? 0 : back], TIN[floor(h * 4)], K.shutter);
    if (q) printed(q, w, ...band);
    if (L.awning) { const out = min(1.25, b.f - 1.3); canopy(w - .04, 3.26, .0, 2.5, out, ...L.awning); }
    else if (q?.name && !GLASS.includes(b.trade) && b.trade !== 'sundae' && h > .3) canopy(w - .1, base - .02, .14, base - .22, .8, [0x3a5f8a, 0x7a3a34, 0x4a6b52, 0xc9c4b4][floor(h * 97 % 4)], null, h > .65 ? K.shutter : K.cloth);
    if (L.passage) passage(b, w, back); else if (L.wall) wall(b, w, back, top); else if (L.door) { wall(b, w, back, top); door(-w / 6); }
    else if (L.shut) { shut({ ...b, seed: h }, w, 2.75, 0); S.box(0, 2.72, .06, w, .34, .3, 0x7f8587, K.metal, 'b'); if (h < .5) for (let i = 0; i < 3; i++) S.face(-w * .3 + i * .3, 1.2 + i * .06, -.02, .21, .29, [0xf0ead8, 0xe8d24a, 0xe9b6a8][i], K.matte); }
    else inside(b, w, 2.62, back);
    if (L.pole) pole(-w / 2 + (L.passage ? .1 : .16), L.passage ? 1.0 : 1.1, .42);
  }
  /** a wall without a shop: bricks, a small window, meters, pipes, a pile of folded cartons and brooms */
  function wall(b, w, back, top) {
    const z = -.25, h = b.seed; S.quad([-w / 2, 0, z], [w / 2, 0, z], [w / 2, top + .1, z], [-w / 2, top + .1, z], h < .5 ? 0x8a5a48 : 0x9a8f7e, K.brick); S.box(0, 0, z + .03, w, .28, .06, 0x77756e, K.matte, 'bd');
    const X = w * (h < .5 ? .28 : -.28); S.box(X, 1.35, z + .03, 1.0, .8, .06, 0x8f9496, K.metal, 'b'); S.face(X, 1.41, z + .065, .88, .68, 0x27323a, K.gloss); for (let i = 0; i < 6; i++) S.tube([[X - .4 + i * .16, 1.36, z + .1], [X - .4 + i * .16, 2.14, z + .1]], .009, 3, 0xc4c8c8, K.metal);
    for (let i = 0; i < 3; i++) { const x = -X * .7 + i * .3; S.box(x, 1.55, z + .08, .22, .32, .14, 0xc6c9c4, K.matte, 'b'); S.lathe([[.001, .02], [.07, .02], [.07, 0]], 9, x, 1.7, z + .16, 0x3a4048, K.gloss); S.tube([[x, 1.87, z + .06], [x, top, z + .06]], .016, 4, 0xb4b6b2, K.matte); } S.tube([[-w / 2 + .15, 0, z + .08], [-w / 2 + .15, top, z + .08]], .045, 6, 0xa4a8a6, K.metal);
    for (let i = 0; i < 7; i++) { S.push(-X * .8, 0, z + .16 + i * .035, 0, -.12); S.box((i % 3 - 1) * .05, 0, 0, .8 - i % 2 * .12, 1 - i * .06, .02, [0xb08a5c, 0xa27a4c, 0xbd9a6a][i % 3], K.matte, 'bd'); S.pop(); }
    for (let i = 0; i < 2; i++) { S.push(X + .75 + i * .12, 0, z + .14, 0, -.12, .05 * i); S.tube([[0, .3, 0], [0, 1.35, 0]], .012, 4, 0xb98a56, K.matte); S.lathe([[.13, 0], [.09, .2], [.02, .36]], 7, 0, 0, 0, i ? 0x2f7d57 : 0xc9a24a, K.cloth); S.pop(); }
  }
  function door(x) { S.box(x, 0, -.2, 1.25, 2.35, .14, 0xc4c6c0, K.matte, 'bd'); S.face(x, .06, -.125, 1.0, 2.1, 0x20262a, K.gloss); for (let i = 0; i < 5; i++) S.box(x, .06 + i * .3, -.11 + i * .001, .96, .05, .012, 0x8f8c84, K.matte, 'b'); S.box(x, 2.2, .1, 1.5, .06, .7, 0x4c6457, K.metal, ''); S.box(x, 2.02, .1, .3, .08, .1, 0xf4f0dc, K.lamp, 'b'); S.box(x + .5, .06, .2, .05, 2.05, .8, 0x9aa4a6, K.metal, 'd'); }
  /** barber's pole: red, white and blue run round it */
  function pole(x, y, z) { const r = .13, n = 12, m = 14, H = 1.05; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = (i, j) => { const a = i / n * 2 * PI; return [x + cos(a) * r, y + j / m * H, z + sin(a) * r]; }; S.quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1), [0xc2242c, 0xc2242c, 0xf2f2ee, 0x2446a0, 0x2446a0, 0xf2f2ee][(i + j) % 6], K.gloss); } for (const [a, k] of [[y - .1, 1], [y + H, 1]]) S.lathe([[.001, 0], [.15, 0], [.16, .06], [.1, .12], [.001, .12]], 10, x, a, z, 0xb9bdbe, K.brush); S.box(x, y + .1, z / 2 - .02, .05, .05, z, 0x7a7f82, K.metal, ''); }
  /** the way into the arcade: directory board over it, rolls of cloth on both sides, stairs with a rail, yellow boards over them */
  function passage(b, w, back) {
    const g = 2.62, H = 1.12, bw = w - .1; S.box(0, g, .1, bw, H, .12, 0xd9d6bf, K.gloss, 'b'); S.face(0, g + .03, .163, bw - .08, H - .28, 0x9cc6d6, K.gloss); T.write(S, 's', TEXT.arcade[0], 0, g + H - .13, .164, .2, 0x4a4632, { max: bw * .5 });
    TEXT.floors.forEach(([f, t], i) => { const h = (H - .28) / 5, y = g + .03 + h * (4.5 - i); S.box(-bw / 2 + .42, y - h * .42, .165, .56, h * .84, .012, 0x22285e, K.gloss, 'bd'); T.write(S, 'b', f, -bw / 2 + .42, y, .175, h * .72, 0xf4f4f0); const k = h * .78, W = min(bw - 1, T.width('b', t) * k); T.write(S, 'b', t, -bw / 2 + .82 + W / 2, y, .168, k, 0x1f3a5a, { max: bw - 1 }); });
    S.quad([-w / 2, 0, back], [w / 2, 0, back], [w / 2, g, back], [-w / 2, g, back], 0x2b2723, K.matte); for (const e of [-1, 1]) { const x = e * w / 2; S.quad([x, 0, e > 0 ? 0 : back], [x, 0, e > 0 ? back : 0], [x, g, e > 0 ? back : 0], [x, g, e > 0 ? 0 : back], 0xc9c3b2, K.matte); }
    for (let i = 0; i < 6; i++) S.box(0, 0, back + .1 + i * .15, 1.7, .9 - i * .15, .16, 0x8f8c84, K.matte, 'bd'); for (const e of [-1, 1]) { S.tube([[e * .92, .95, .1], [e * .92, 1.75, back + .1]], .025, 5, 0xc4c8c8, K.metal); for (let i = 0; i < 4; i++) S.tube([[e * .92, 0, .1 - i * .33], [e * .92, .95 + i * .22, .1 - i * .33]], .016, 4, 0xc4c8c8, K.metal);
      const c = [0xd9cdb8, 0x8a5a6a, 0xefece4, 0x4a5a78, 0xcdb84a, 0x6a6e70, 0xb08a92, 0x2f3a3c, 0xe0c9b0, 0x7a3a34]; for (let r = 0; r < 9; r++) for (let i = 0; i < 6; i++) { const x = e * (1.2 + i * .235 + (r % 2) * .1), k = hash(r * 7 + i + e * 3); if (abs(x) > w / 2 - .12) continue; const R = .09 + k * .025; S.push(x, .13 + r * .205, back + .02, 0, PI / 2); S.lathe([[R, .02], [R, b.deep - .35 + k * .3], [.02, b.deep - .345 + k * .3]], 8, 0, 0, 0, c[floor(k * 10)], K.cloth); S.pop(); } }
    [[-1.02, .62, 0xd9b81c, 0x2a2a6a, 0], [0, .54, 0xe2c21e, 0x7a1f5a, 1], [1.02, .62, 0xd9b81c, 0x2a2a6a, 2]].forEach(([x, W, bg, ink, i]) => { const t = TEXT.down[i], n = [...t].length > 4 ? 3 : 2; S.box(x, 1.98, -.14, W, .6, .06, bg, K.gloss, 'b'); const l = n > 2 ? [t.slice(0, 2), t.slice(2, 3), t.slice(3)] : [t.slice(0, 2), t.slice(2)]; l.forEach((u, j) => T.write(S, 'b', u, x, 2.58 - (j + .5) * .6 / n - .01, -.107, .54 / n, ink, { max: W - .08 })); });
    [[3, 0xb3242a, 0xfff2cf], [4, 0xeceae2, 0xb3242a], [5, 0xf4f4f0, 0x22347a]].forEach(([i, bg, ink], j) => plate(0, 1.8 - j * .19, -.14, 1.5, .175, bg, [TEXT.down[i]], ink));
    // at its left the standing cloth of the ginseng dealers and the sign of the baduk club
    { const X = -w / 2 - .32, Z = .75; S.push(X, 0, Z, .25, -.05); S.face(0, .12, 0, .74, 1.75, 0xefe9da, K.cloth); T.write(S, 's', TEXT.ginseng[0], -.12, 1.66, .006, .24, 0x8a3a2a); [...TEXT.ginseng[1]].forEach((c, i) => T.write(S, 's', c, .04, 1.4 - i * .26, .006, .28, 0x2a2622)); S.box(-.1, .3, .004, .42, .035, .004, 0xb3242a, K.matte, 'bd'); T.write(S, 'b', TEXT.ginseng[2], 0, .19, .006, .11, 0x2a2622, { max: .66 }); for (const e of [-1, 1]) S.tube([[e * .37, 0, -.02], [e * .37, 1.95, -.02]], .012, 4, 0x8d9294, K.metal); S.pop(); }
    S.box(-w / 2 + .24, 1.2, .1, .3, 1.02, .05, 0xf2f3f1, K.gloss, 'b'); [...TEXT.baduk].forEach((c, i) => T.write(S, 'b', c, -w / 2 + .24, 2.09 - i * .245, .127, .23, 0x1f4fa0));
  }
  for (const b of WEST_BAYS) { west(b, ground(b.x + sin(b.yaw) * .5, b.z + cos(b.yaw) * .5)); if (b.id.endsWith('5')) yield; } yield;
  { // over the lane: red tubes on wires down the middle, one blue banner across
    const l = route(WEST_LANES[0].line); for (let s = 50; s < 108; s += 5.5) { const [x, z] = l.at(s), y = ground(x, z); seat(x, y, z); S.tube([[0, 4.5, 0], [0, 5.9, 0]], .006, 3, 0x2a2a2a); S.box(0, 3.95, 0, .05, .55, .05, 0xd8281f, K.lamp, ''); S.lathe([[.17, 0], [.12, .06], [.04, .12]], 8, 0, 3.8, 0, 0xc9ccca, K.gloss); S.egg(0, 3.8, 0, .05, .05, .05, 3, 6, 0xfff0c8, K.bulb); }
    const [x, z, ux, uz] = l.at(67); seat(x, ground(x, z) + 3.85, z, atan2(ux, uz)); S.box(0, 0, 0, 3.7, .74, .015, 0x1d6f9c, K.cloth, 'du'); for (const e of [0, PI]) { S.push(0, 0, 0, e); TEXT.across.forEach((t, i) => T.write(S, 'b', t, 0, i ? .2 : .54, .012, i ? .3 : .25, i ? 0xf4f4f0 : 0xf0d24a, { max: 3.4 })); S.pop(); } for (const e of [-1, 1]) for (const y of [0, .74]) S.tube([[e * 1.85, y, 0], [e * 2.7, y ? 1.1 : -.1, 0]], .007, 3, 0x9a9c9c);
  } yield;
  // ---- the crossing: a tent over the four ends, and the corners between them
  {
    const m = ROOFS.main, sm = (CROSS[0] + CROSS[1]) / 2, [cx, cz] = LINES.main.at(sm), cy = y.main(sm), apex = [cx, cy + 12, cz], mouth = (k, s, flip) => Array.from({ length: 9 }, (_, j) => { const r = ROOFS[k], o = (-r.half + r.half * 2 * j / 8) * flip; return P(k, s, o, bend(r, o)); });
    const M = [mouth('main', CROSS[0], 1), mouth('main', CROSS[1], 1), mouth('x', LINES.x.length, 1), mouth('xe', 0, 1)], ends = []; O();
    const film = q => { const [a, b] = q, v = [(a[0] + b[0] + apex[0]) / 3 - cx, 0, (a[2] + b[2] + apex[2]) / 3 - cz], l = hypot(v[0], v[2]) || 1, n = [v[0] / l * .35, 1, v[2] / l * .35], i = [a, b, apex].map((p, j) => S.v(...p, ...n, 0xf1f1ec, K.film, j * .6, j)); S.tri(i[0], i[1], i[2]); };
    for (const q of M) { for (let j = 0; j < 8; j++) film([q[j], q[j + 1]]); S.tube([q[4], apex], .06, 5, WHITE); S.tube(q, .08, 5, WHITE); ends.push(q[0], q[8]); }
    ends.sort((a, b) => atan2(a[2] - cz, a[0] - cx) - atan2(b[2] - cz, b[0] - cx));
    for (let i = 0; i < 8; i++) { const a = ends[i], b = ends[(i + 1) % 8], own = M.some(q => q.includes(a) && q.includes(b)); if (own) continue; film([a, b]); S.tube([a, apex], .06, 5, WHITE); S.tube([a, b], .07, 5, STEEL);
      // corner wall: a blue panel with the name of the market, grey band below, posts at both ends
      const L = hypot(b[0] - a[0], b[2] - a[2]), yaw = atan2(cx - (a[0] + b[0]) / 2, cz - (a[2] + b[2]) / 2), g = [m.g[1], m.eave]; seat((a[0] + b[0]) / 2, cy, (a[2] + b[2]) / 2, atan2(-(b[2] - a[2]), b[0] - a[0])); { const t = atan2(-(b[2] - a[2]), b[0] - a[0]); if (cos(t - yaw) < 0) { seat((a[0] + b[0]) / 2, cy, (a[2] + b[2]) / 2, t + PI); } }
      S.quad([-L / 2, g[0], 0], [L / 2, g[0], 0], [L / 2, g[1], 0], [-L / 2, g[1], 0], NAVY, K.louvre); S.quad([-L / 2, m.g[0], .09], [L / 2, m.g[0], .09], [L / 2, m.g[1], 0], [-L / 2, m.g[1], 0], GREY, K.metal);
      if (L > 2.4) { logo(0, g[0] + 2.05, .03, min(1, L / 5.2), true); T.write(S, 'b', TEXT.way, .1, g[0] + .72, .03, .3, 0xd8b04a, { max: L * .7 }); }
      for (const e of [-1, 1]) S.lathe([[.24, -.2], [.24, .02], [.15, .05], [.15, m.eave]], 10, e * L / 2, 0, .02, 0xdfe1df, K.matte); O(); }
    yield;
  }
  /** the name as it hangs over the gates: white name, golden year, red seal (set in the letters of this game, not the real drawing) */
  function logo(x, yy, z, k, flat = false) {
    const d = flat ? 0 : .06; T.write(S, 'r', TEXT.name, x - .5 * k, yy - .1 * k, z, 1.05 * k, 0xf4f4f0, { deep: d, lit: !flat, side: 0x6a6d70 }); T.write(S, 'b', TEXT.year, x + 1.62 * k, yy + .48 * k, z, .5 * k, 0xe7bd3c, { deep: d, lit: !flat, side: 0x7a6430 });
    S.box(x + 1.62 * k, yy - .52 * k, z + .01, .78 * k, .66 * k, .03 + d, 0xb3262b, K.matte, 'b'); TEXT.kind.forEach((t, i) => T.write(S, 'b', t, x + 1.62 * k, yy - (.03 + i * .3) * k - .02 * k, z + .05 + d, .29 * k, 0xffffff));
  }

  // ---- gates
  for (const G of GATES) {
    const by = ground(G.x, G.z), w = G.w; seat(G.x, by, G.z, G.yaw);
    if (G.kind === 'south' || G.kind === 'east') {
      const big = G.kind === 'south', h0 = big ? 5.3 : 4.7, h = big ? 3.7 : 1.7, d = big ? .7 : .4; S.box(0, h0, 0, w, h, d, 0x8597a3, K.tiles, ''); for (let i = 0; i < w / .34 - 1; i++) S.box(-w / 2 + .17 + i * .34, h0 - .1, d / 2 - .02, .3, .12, .05, 0x7b8d99, K.matte, 'bulrd'); S.box(0, h0 + h, 0, w + .3, .16, d + .2, 0x3b4148, K.metal, '');
      const pw = big ? 4.9 : 2.3, ph = h * .8; S.box(w * .07, h0 + h * .1, d / 2 + .05, pw, ph, .12, 0x2c2f33, K.matte, 'b'); logo(w * .07 - .3 * (big ? 1 : .44), h0 + h * .53, d / 2 + .12, big ? 1.18 : .47); if (big) T.write(S, 'b', TEXT.latin, w * .07, h0 + h * .2, d / 2 + .12, .25, 0xe4e6e6, { lit: true }); T.write(S, 'b', G.kind === 'south' ? TEXT.south : TEXT.east, -w / 2 + (big ? .8 : .55), h0 + h - (big ? .5 : .4), d / 2 + .01, big ? .42 : .27, 0x20262c, { deep: .02 });
      if (big) for (const e of [-1, 1]) { const rows = [], col = []; for (const [a, b, c] of [[-.3, 1.25, 0x3f8fc0], [1.25, 1.6, 0x69c3c9], [1.6, 1.95, 0xf0dc7a], [1.95, 2.3, 0xf0a9b0], [2.3, h0, 0x4a4e53]]) { rows.push([.38, a], [.38, b]); col.push([c >> 16, c >> 8 & 255, c & 255], [c >> 16, c >> 8 & 255, c & 255]); } S.lathe(rows, 14, e * (w / 2 - .55), 0, 0, col, K.matte); }
      else for (const e of [-1, 1]) S.box(e * (w / 2 - .1), 0, 0, .16, h0, .16, 0xdadcda, K.matte);
    } else if (G.kind === 'white') {
      const up = G.n === 3 ? 1.55 : 0, h0 = 3.9 + up, e0 = 4.95 + up, top = 5.75 + up, d = .5; for (const s of [d / 2, -d / 2]) { const a = s > 0 ? 1 : -1; S.quad([-w / 2 * a, h0, s], [w / 2 * a, h0, s], [w / 2 * a, e0, s], [-w / 2 * a, e0, s], 0xe9e6dd, K.matte); S.quad([-w / 2 * a, e0, s], [w / 2 * a, e0, s], [0, top, s], [0, top, s], 0xe9e6dd, K.matte); } S.quad([-w / 2, h0, -d / 2], [w / 2, h0, -d / 2], [w / 2, h0, d / 2], [-w / 2, h0, d / 2], 0xb9b6ae);
      // coping of clay tiles on both slopes
      for (const e of [-1, 1]) { const L = hypot(w / 2 + .2, top - e0), t = atan2(top - e0, w / 2) * -e; S.push(e * w / 4, (e0 + top) / 2 + .09, 0, 0, 0, t); S.box(0, 0, 0, L, .1, d + .34, 0x8b98a4, K.tiles, ''); for (let i = 0; i < L / .26; i++) S.tube([[-L / 2 + .13 + i * .26, .11, -d / 2 - .19], [-L / 2 + .13 + i * .26, .11, d / 2 + .19]], .05, 5, 0x9aa7b2); S.pop(); } S.tube([[0, top + .19, -.45], [0, top + .19, .45]], .1, 7, 0x8b98a4); 
      S.box(0, 4.05 + up, d / 2 + .05, 2.5, 1.12, .1, 0x2c2f33, K.matte, 'b'); logo(-.13, 4.64 + up, d / 2 + .1, .5); for (const e of [-1, 1]) { S.box(e * (w / 2 - 1), 4.2 + up, d / 2 + .03, 1.1, .36, .06, 0x5d452f, K.slats, 'b'); if (G.n === 1) T.write(S, 'b', TEXT.arcade[e < 0 ? 0 : 1], e * (w / 2 - 1), 4.38 + up, d / 2 + .065, .24, 0xf0ead8, { max: .98 }); }
      T.write(S, 'b', String(G.n), 0, 5.4 + up, d / 2 + .01, .26, 0x4a4e53); for (const e of [-1, 1]) S.box(e * (w / 2 - .2), 0, 0, .34, h0, d - .06, 0x8d9296, K.metal);
    } else arch(w);
    yield;
  }
  // orange gate of the sundae alley with a pig on top
  function arch(w) {
    const o = 0xdf6a1c, h = 3.35; for (const e of [-1, 1]) { S.push(e * w / 2, 0, 0, 0, 0, e * .035); S.box(0, 0, 0, .5, h, .42, o, K.gloss, 'd'); S.box(0, .75, .22, .32, 2.2, .03, 0xf2efe6, K.matte, 'b'); [...(e < 0 ? TEXT.poleL : TEXT.poleR), ...TEXT.pole2, ...TEXT.pole3].forEach((c, i) => T.write(S, 'b', c, 0, 2.8 - i * .235, .245, .23, i < 4 ? 0xc9342a : i < 7 ? 0x1f4fa0 : 0x26262a)); for (const [a, b] of [[-.1, .5], [.1, .5], [0, .62], [0, .38]]) S.box(a, b, .22, .09, .07, .02, 0xf2efe6, K.matte, 'b'); S.pop(); }
    S.box(0, h - .05, 0, w + .36, .95, .46, o, K.gloss, ''); T.write(S, 'b', TEXT.alley, 0, h + .42, .235, .68, 0xf3e6c6, { deep: .13, side: 0xb59f74, lit: true }); S.box(-w / 2 + .75, h + .9, .1, 1.3, .3, .12, 0x3a2f2a, K.matte, ''); T.write(S, 'b', TEXT.name + ' ' + TEXT.kind.join(''), -w / 2 + .75, h + 1.05, .165, .2, 0xf4f4f0);
    const p = 0xe79aa0, q = 0xd97f88; S.push(.35, h + .9, .05); S.egg(0, .34, 0, .3, .33, .24, 7, 10, p, K.gloss).egg(0, .82, .04, .27, .25, .24, 7, 10, p, K.gloss).egg(0, .78, .27, .11, .085, .07, 5, 8, q, K.gloss); for (const e of [-1, 1]) { S.egg(e * .045, .785, .335, .018, .026, .01, 3, 5, 0x7c3b44).egg(e * .1, .9, .245, .022, .028, .015, 3, 5, 0x1c1c1c, K.gloss); S.push(e * .19, 1.02, 0, 0, 0, -e * .5); S.lathe([[.085, 0], [.05, .1], [.001, .17]], 6, 0, 0, 0, p, K.gloss); S.pop(); S.egg(e * .3, .42, .1, .08, .16, .08, 4, 6, p, K.gloss).egg(e * .14, .05, .14, .1, .08, .13, 4, 6, q, K.gloss); } S.pop();
  }

  // ---- floors, laid on the paving of the city: asphalt in the main street and the alley, red blocks at the east gate
  O(); const floors = [['main', K.asphalt, 0x6b6c6c, 1], ['d', K.asphalt, 0x606160, 1], ['xe', K.brick, 0x9c7062, 1], ['x', K.brick, 0x8b8a88, 1]];
  for (const [k, kind, col] of floors) { const cut = [], len = LINES[k].length; for (let s = 0; s < len - .3; s += k === 'main' && s < 12 ? .6 : 2.2) cut.push(s); cut.push(len); for (let i = 0; i + 1 < cut.length; i++) { const s0 = cut[i], s1 = cut[i + 1], A = k === 'main' && s0 < 12 ? 9 : 3; if (k !== 'main' && s0 < 0) continue; const wide = (side, s) => { const w = free(k, side, min(LINES[k].length - .01, s)); return w ? min(w - .1, ROOFS[k].half + (w > 6 ? 1.4 : 0)) : ROOFS[k].half; }, mid = (s0 + s1) / 2, a = -wide(-1, mid), b = wide(1, mid), g = (s, o) => { const [x, z] = beside(k, s, 1, o); return [x, k === 'main' ? max(...[0, .4, .8].flatMap(q => (s < 12 ? [top, ground] : [ground]).flatMap(f => [f(x + q, z), f(x - q, z), f(x, z + q), f(x, z - q)]))) + .03 : ground(x, z) + .022, z]; }; for (let j = 0; j < A; j++) { const o0 = a + (b - a) * j / A, o1 = a + (b - a) * (j + 1) / A; S.quad(g(s1, o0), g(s0, o0), g(s0, o1), g(s1, o1), col, kind, [[s1 % 30, o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o0], [s0 % 30 + (s1 % 30 < s0 % 30 ? -30 : 0), o1], [s1 % 30, o1]]); } } yield; }

  for (const { line, half } of WEST_LANES) { const l = route(line), o = half - (half > 3 ? 1.2 : .4); O(); for (let s = 0, n = ceil(l.length / 2.4), d = l.length / n; s < n; s++) { const g = (q, o) => { const [x, z, ux, uz] = l.at(q); return [x - uz * o, ground(x - uz * o, z + ux * o) + .022, z + ux * o]; }; for (let j = 0; j < 3; j++) { const a = -o + o * 2 * j / 3, b = a + o * 2 / 3, u = s * d % 28, q = [[u + d, a + 12], [u, a + 12], [u, b + 12], [u + d, b + 12]]; S.quad(g((s + 1) * d, a), g(s * d, a), g(s * d, b), g((s + 1) * d, b), 0x67676a, K.asphalt, q); } } yield; }
  { const h = y.d((HOUSE.s0 + HOUSE.s1) / 2); room(S, T, h); seat(ROOM.x, h, ROOM.z, ROOM.yaw); board(HOUSE_NAME, ROOM.w, ...ROOFS.d.g, .15, .6); cube(-ROOM.w / 2 + .3, ROOFS.d.g[0], .62, .54, HOUSE_CUBE); } yield;
  // ---- the black banner across the main street, two lines (its picture codes and marks are left out)
  { const at = 17, [x, z, ux, uz] = LINES.main.at(at), h = y.main(at) + 4.75, W = 6.2; seat(x, h, z, atan2(ux, uz)); S.box(0, 0, 0, W, .95, .02, 0x2b2730, K.cloth, 'du'); for (const e of [0, PI]) { S.push(0, .47, 0, e); TEXT.banner.forEach((t, i) => T.write(S, 'b', t, -.35, i ? -.2 : .2, .014, .4, i ? 0xf2f0f2 : 0xe0506e, { max: 5 })); S.pop(); } for (const e of [-1, 1]) for (const q of [0, .95]) S.tube([[e * W / 2, q, 0], [e * 4.9, q ? 1.6 : 0, 0]], .008, 3, 0x9a9c9c); }
  return { y };
}
