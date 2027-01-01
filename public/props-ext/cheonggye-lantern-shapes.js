// Shapes of the Cheonggyecheon lantern festival: painted hanji over wire frames, sculpted as smooth patches (no THREE, no download).
//   Every patch is a grid of (nu + 1) x (nv + 1) points, so one set of points serves every distance: near the viewer all of them
//   are joined, further off every second or fourth. Local axes: a along the stream, y above the water, b across it (left +), in metres.
//   All motifs are our own drawings of traditional ones and of a year-end tree. They copy no work, character or brand of any year's festival.
const { PI, sin, cos, abs, min, max, hypot, sqrt, round, floor } = Math, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export const INK = { hanji: rgb(0xf6e9c8), white: rgb(0xf4f2ea), gold: rgb(0xf2b430), amber: rgb(0xf59a2a), red: rgb(0xd2281e), blue: rgb(0x2454b8), sky: rgb(0x8cc4e6), pink: rgb(0xf08aae), rose: rgb(0xe0457c), violet: rgb(0xa884dc),
  leaf: rgb(0x3f9a4c), pine: rgb(0x237a40), fir: rgb(0x175c33), teal: rgb(0x2b7a78), tile: rgb(0x4a6a86), stone: rgb(0xd8cdb8), black: rgb(0x1c1c22), dusk: rgb(0x34364a), steel: rgb(0x3a3c40), wood: rgb(0x4c3a2c), door: rgb(0x9c2f1c) };
// What the shader paints on a patch (PAINT in cheonggye-lanterns.js).
export const P = { solid: 0, paper: 1, scale: 2, petal: 3, feather: 4, tile: 5, beam: 6, moon: 7, lattice: 8, pine: 9, stone: 10, wave: 11 };

// The points of every object, in the bytes that go to the graphics card: colour and paint share four bytes (alpha = paint * 16 + glow * 10).
const byte = v => round(min(1, v) * 255), short = v => max(-32767, min(32767, round(v * 32767 / 64)));
let T = new Float64Array(0);
export class Pile {
  constructor(room = 1 << 16) { this.n = 0; this.items = []; this.room = 0; this.grow(room); }
  grow(room) {
    const old = this.room ? this : null; this.room = room;
    for (const [k, Kind, w] of [['pos', Float32Array, 3], ['nor', Int8Array, 4], ['col', Uint8Array, 4], ['uv', Int16Array, 2]]) { const a = new Kind(room * w); if (old) a.set(old[k]); this[k] = a; }
  }
  /** Start an object at world x, y, z. ux, uz is the unit direction of its a axis. */
  open(x, y, z, ux, uz, kind) { this.at = [x, y, z, ux, uz]; this.items.push(this.item = { x, z, kind, grids: [] }); return this; }
  /** f(u, v) gives [a, y, b]. col and glow are constants or functions of u, v. su, sv: how often the paint repeats. */
  grid(nu, nv, f, { p = P.paper, col = INK.hanji, glow = 1, su = nu, sv = nv } = {}) {
    const [X, Y, Z, ux, uz] = this.at, base = this.n, w = nu + 1, all = w * (nv + 1), moving = typeof col === 'function', dim = typeof glow === 'function';
    while (base + all > this.room) this.grow(this.room * 2);
    if (T.length < all * 6) T = new Float64Array(all * 6);
    const { pos, nor, uv } = this, C = this.col, N = all * 3; let o = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); T[o++] = q[0]; T[o++] = q[1]; T[o++] = q[2]; }
    for (let j = 0, k = 0; j <= nv; j++) {
      const s = j * w * 3, e = s + nu * 3, closed = abs(T[s] - T[e]) + abs(T[s + 1] - T[e + 1]) + abs(T[s + 2] - T[e + 2]) < 1e-5;
      for (let i = 0; i <= nu; i++, k++) {
        const l = (i ? k - 1 : closed ? k + nu - 1 : k) * 3, r = (i < nu ? k + 1 : closed ? k - nu + 1 : k) * 3, d = (j ? k - w : k) * 3, t = (j < nv ? k + w : k) * 3;
        const ex = T[r] - T[l], ey = T[r + 1] - T[l + 1], ez = T[r + 2] - T[l + 2], gx = T[t] - T[d], gy = T[t + 1] - T[d + 1], gz = T[t + 2] - T[d + 2];
        const x = ey * gz - ez * gy, y = ez * gx - ex * gz, z = ex * gy - ey * gx, m = sqrt(x * x + y * y + z * z) || 1; T[N + k * 3] = x / m; T[N + k * 3 + 1] = y / m; T[N + k * 3 + 2] = z / m;
      }
    }
    const flat = k => k < 0 || k >= all || T[N + k * 3] === 0 && T[N + k * 3 + 1] === 0 && T[N + k * 3 + 2] === 0;
    for (let k = 0; k < all; k++) {
      const u = k % w / nu, v = floor(k / w) / nv, q = base + k, a = T[k * 3], b = T[k * 3 + 2], c = moving ? col(u, v) : col, h = flat(k) ? flat(k + w) ? flat(k - w) ? -1 : k - w : k + w : k; // where a patch runs to a point, its neighbour's slope
      pos[q * 3] = X + ux * a - uz * b; pos[q * 3 + 1] = Y + T[k * 3 + 1]; pos[q * 3 + 2] = Z + uz * a + ux * b;
      const nx = h < 0 ? 0 : T[N + h * 3], ny = h < 0 ? 1 : T[N + h * 3 + 1], nz = h < 0 ? 0 : T[N + h * 3 + 2];
      nor[q * 4] = round((ux * nx - uz * nz) * 127); nor[q * 4 + 1] = round(ny * 127); nor[q * 4 + 2] = round((uz * nx + ux * nz) * 127);
      C[q * 4] = byte(c[0]); C[q * 4 + 1] = byte(c[1]); C[q * 4 + 2] = byte(c[2]); C[q * 4 + 3] = p * 16 + round((dim ? glow(u, v) : glow) * 10); uv[q * 2] = short(u * su); uv[q * 2 + 1] = short(v * sv);
    }
    this.item.grids.push([base, nu, nv]); this.n += all;
  }
  ball([a, y, b], [ra, ry, rb], o = {}, nu = 16, nv = 12) { this.grid(nu, nv, (u, v) => { const f = v * PI, t = u * TAU, s = sin(f); return [a + ra * s * cos(t), y - ry * cos(f), b - rb * s * sin(t)]; }, o); }
  /** A round body turned about the vertical: prof(v) gives [radius, y]. */
  turn([a, b], prof, o = {}, nu = 16, nv = 8) { this.grid(nu, nv, (u, v) => { const [r, y] = prof(v), t = u * TAU; return [a + r * cos(t), y, b - r * sin(t)]; }, o); }
  /** A body along a curve: c(t) its middle, r(t) = [half width, half height]. */
  loft(c, r, o = {}, nu = 12, nv = 16) {
    this.grid(nu, nv, (u, v) => {
      const p = c(v), q = c(min(1, v + .01)), m = c(max(0, v - .01)), d = q.map((x, i) => x - m[i]), L = hypot(...d) || 1, t = d.map(x => x / L);
      let s = [-t[2], 0, t[0]]; const sl = hypot(...s); s = sl < .05 ? [0, 0, 1] : s.map(x => x / sl);
      const h = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], [w, k] = r(v), x = cos(u * TAU) * w, y = sin(u * TAU) * k;
      return p.map((e, i) => e + s[i] * x + h[i] * y);
    }, o);
  }
  rod(a, b, r = .02, o = {}) { this.loft(t => a.map((v, i) => mix(v, b[i], t)), () => [r, r], { p: P.solid, col: INK.steel, glow: 0, ...o }, 4, 1); }
  box([a, y, b], [sa, sy, sb], o = {}) {
    const q = { p: P.solid, col: INK.wood, glow: 0, ...o }, [x, h, z] = [sa / 2, sy / 2, sb / 2];
    for (const k of [1, -1]) {
      this.grid(1, 1, (u, v) => [a + k * (2 * u - 1) * x, y + (2 * v - 1) * h, b + k * z], q); this.grid(1, 1, (u, v) => [a + k * x, y + (2 * v - 1) * h, b - k * (2 * u - 1) * z], { ...q, su: q.sb ?? q.su });
      if (k > 0 || q.under) this.grid(1, 1, (u, v) => [a + (2 * u - 1) * x, y + k * h, b - k * (2 * v - 1) * z], { ...q, p: q.top ?? q.p });
    }
  }
  /** A padded flat shape: out(angle) gives its outline in the plane of the directions e and f, n is its thickness direction. */
  pillow(o3, e, f, n, out, thick, o = {}, nu = 32, nv = 8) {
    this.grid(nu, nv, (u, v) => { const k = (v * 2 - 1) * PI / 2, [p, q] = out(u * TAU), c = cos(k) ** .6, t = sin(k) * thick; return o3.map((x, i) => x + (e[i] * p + f[i] * q) * c + n[i] * t); }, o);
  }
}

const A = [1, 0, 0], Y = [0, 1, 0], B = [0, 0, 1];
const cloud = (w, h, n = 7) => t => { const r = .8 + .2 * abs(cos(t * n / 2)); return [cos(t) * w * r, max(-.35, sin(t)) * h * r]; };
const tilt = (from, to, len) => { const n = 12, pts = [[0, 0]]; for (let i = 0; i < n; i++) { const g = mix(from, to, (i + .5) / n), q = pts[i]; pts.push([q[0] + cos(g) * len / n, q[1] + sin(g) * len / n]); } return t => { const f = min(n - 1e-6, max(0, t * n)), i = floor(f); return [mix(pts[i][0], pts[i + 1][0], f - i), mix(pts[i][1], pts[i + 1][1], f - i)]; }; };

/** One petal that leaves the middle at angle az and rises from slope from to slope to (radians). */
function petal(g, [a, y, b], az, r0, len, wide, from, to, col, tip, o = {}) {
  const line = tilt(from, to, len), ca = cos(az), sa = sin(az), { nu = 4, nv = 8, cup = .22 } = o;
  g.grid(nu, nv, (u, v) => {
    const x = u * 2 - 1, [r, h] = line(v), w = wide * max(0, sin(PI * (.1 + .9 * v ** .85))) ** .7, lift = x * x * w * cup * 2, s = mix(from, to, v), R = r0 + r - sin(s) * lift, S = x * w;
    return [a + ca * R - sa * S, y + h + cos(s) * lift, b + sa * R + ca * S];
  }, { p: P.petal, col: (u, v) => blend(col, tip, step(.15, 1, v)), glow: (u, v) => mix(1, .62, v), su: 1, sv: 1 });
}
function flower(g, at, size, col, tip, layers, o) {
  layers.forEach(([n, len, wide, from, to, r0], k) => { for (let i = 0; i < n; i++) petal(g, [at[0], at[1] + k * .03 * size, at[2]], (i + k * .5) / n * TAU, r0 * size, len * size, wide * size, from, to, col, tip, o); });
}
/** Hipped tile roof with raised corners. ra, rb: half size at the eaves, ta, tb: half size at the top. */
function roof(g, y, ra, rb, ta, tb, h, lift, col = INK.tile, ridge = false) {
  for (const [along, k] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {
    const [E, D, e, d] = along ? [ra, rb, ta, tb] : [rb, ra, tb, ta], put = (t, q, yy) => along ? [t * k, yy, q * k] : [q * k, yy, -t * k];
    g.grid(8, 4, (u, v) => { const t = u * 2 - 1; return put(t * mix(E, e, v), mix(D, d, v) + (1 - v) * .05 * t * t * D, y + h * v ** 1.45 + lift * abs(t) ** 3 * (1 - v) ** 2); }, { p: P.tile, col, glow: .5, su: max(4, round(E * 12)), sv: 5 });
    // rafters under the eaves, painted like the beams
    g.grid(8, 1, (u, v) => { const t = u * 2 - 1; return put(t * mix(E, E * .72, v), mix(D + .05 * t * t * D, D * .72, v), y - .03 - v * .05 + lift * abs(t) ** 3 * (1 - v)); }, { p: P.beam, col: INK.teal, glow: .8, su: max(4, round(E * 9)), sv: 1 });
  }
  if (!ridge) return;
  g.box([0, y + h + .03, 0], [ta * 2 + .1, .1, tb * 2 + .08], { col: INK.tile });
  for (const s of [-1, 1]) if (tb > ta) g.box([0, y + h + .11, s * tb], [.12, .14, .1], { col: INK.white, glow: .4 }); else g.box([s * ta, y + h + .11, 0], [.1, .14, .12], { col: INK.white, glow: .4 });
}
/** Hall with papered lattice doors, red posts and a painted beam. */
function hall(g, y, ha, hb, h) {
  for (const k of [1, -1]) {
    g.grid(1, 1, (u, v) => [k * (2 * u - 1) * ha, y + v * h, k * hb], { p: P.lattice, col: INK.hanji, su: max(4, round(ha * 14)), sv: 5 });
    g.grid(1, 1, (u, v) => [k * ha, y + v * h, -k * (2 * u - 1) * hb], { p: P.lattice, col: INK.hanji, su: max(4, round(hb * 14)), sv: 5 });
  }
  const na = max(1, round(ha * 1.6)), nb = max(1, round(hb * 1.6)), post = (a, b) => g.turn([a, b], v => [.04, y + v * h], { p: P.solid, col: INK.red, glow: .75 }, 8, 1);
  for (let i = 0; i <= na; i++) for (const s of [-1, 1]) post((i / na * 2 - 1) * (ha + .03), s * (hb + .03));
  for (let i = 1; i < nb; i++) for (const s of [-1, 1]) post(s * (ha + .03), (i / nb * 2 - 1) * (hb + .03));
  g.box([0, y + h + .05, 0], [ha * 2 + .16, .13, hb * 2 + .16], { p: P.beam, col: INK.teal, glow: .9, su: round(ha * 7) + 2, sb: round(hb * 7) + 2, sv: 1 });
}
/** Steel frame that stands on the stream bed, with a boarded top and a skirt of paper waves. Its top is DECK above the water. */
export const DECK = .3;
function stand(g, ha, hb) {
  for (const a of [-1, 0, 1]) for (const b of [-1, 1]) g.box([a * (ha - .12), -.04, b * (hb - .12)], [.06, .62, .06], { col: INK.steel });
  g.box([0, DECK - .03, 0], [ha * 2, .05, hb * 2], { col: INK.wood, glow: .3 });
  const sea = (n, f, len) => g.grid(n, 2, (u, v) => { const p = f(u), k = 1 + .05 * sin(v * PI); return [p[0] * k, mix(.02, .27 + .13 * abs(sin(u * n / 4 * PI)), v), p[1] * k]; }, { p: P.wave, col: INK.blue, glow: .55, su: len * 5, sv: 2 });
  for (const k of [1, -1]) { sea(24, u => [k * (2 * u - 1) * (ha + .04), k * (hb + .04)], ha * 2); sea(16, u => [k * (ha + .04), -k * (2 * u - 1) * (hb + .04)], hb * 2); }
}

function rabbit(g, a, b, d) {
  const o = { col: INK.white, su: 8, sv: 6 }, y = DECK;
  g.ball([a, y + .27, b], [.26, .27, .21], o); g.ball([a + d * .2, y + .6, b], [.17, .16, .15], o); g.ball([a - d * .25, y + .2, b], [.08, .08, .08], o, 8, 8);
  for (const s of [-1, 1]) {
    g.loft(t => [a + d * (.17 - t * .12), y + .7 + t * .36, b + s * (.05 + t * .05)], t => { const w = sin(PI * min(1, t * .9 + .1)); return [.055 * w + .004, .03 * w + .004]; }, { col: (u, v) => blend(INK.white, INK.pink, .5 * step(.2, .6, v)), su: 4, sv: 4 }, 8, 8);
    g.ball([a + d * .33, y + .64, b + s * .085], [.022, .026, .022], { p: P.solid, col: INK.black, glow: 0 }, 8, 8);
    g.ball([a + d * .2, y + .08, b + s * .13], [.16, .07, .07], o, 8, 8);
  }
}
function moon(g, w, turn) {
  stand(g, 2.05, w); const y = DECK + 1.5;
  g.ball([0, y, 0], [1.25, 1.25, 1.25], { p: P.moon, col: turn % 2 ? INK.white : blend(INK.hanji, INK.gold, .28), su: 16, sv: 10 }, 32, 20);
  for (const s of [-1, 1]) {
    const c = [INK.sky, INK.white][(turn + (s > 0)) % 2];
    g.pillow([-.35 * s, DECK + .33, s * (w - .32)], A, Y, B, cloud(1.05, .5), .2, { col: c, su: 28, sv: 6 }); g.pillow([.75 * s, DECK + .25, s * (w - .14)], A, Y, B, cloud(.66, .36, 5), .13, { col: INK.white, su: 20, sv: 6 }, 24, 8);
    g.pillow([s * .95, y + .72, s * .55], A, Y, B, cloud(.55, .2, 5), .1, { col: c, su: 18, sv: 4 }, 24, 8);
    rabbit(g, s * 1.62, -s * .25, -s);
  }
}
function gate(g, w, turn) {
  stand(g, 1.15, w); const hb = w - .12, y = DECK, wall = 1.02;
  for (const k of [1, -1]) {
    g.grid(8, 4, (u, v) => [k * (.72 - v * .06), y + v * wall, -k * (2 * u - 1) * (hb - v * .05)], { p: P.stone, col: INK.stone, glow: .8, su: 12, sv: 6 });
    g.grid(4, 4, (u, v) => [k * (2 * u - 1) * (.72 - v * .06), y + v * wall, k * (hb - v * .05)], { p: P.stone, col: INK.stone, glow: .8, su: 6, sv: 6 });
    // the arched passage with its red doors, set in a ring of stones
    const arch = (r, h, x, o) => g.grid(12, 4, (u, v) => { const t = u * PI, c = cos(t), s = sin(t); return [k * (.735 - (y + v * s * h - y) * .06 + x), y + v * (s * r + (h - r) * min(1, s * 4)), -k * c * r]; }, o);
    arch(.42, .8, 0, { p: P.solid, col: INK.white, glow: .55 }); arch(.34, .71, .012, { p: P.lattice, col: INK.door, glow: .8, su: 6, sv: 4 });
    for (let i = 0; i < 7; i++) g.box([k * .62, y + wall + .07, (i / 6 * 2 - 1) * (hb - .16)], [.1, .15, .26], { p: P.stone, col: INK.stone, glow: .6, su: 2, sv: 1 });
  }
  g.box([0, y + wall - .02, 0], [1.3, .04, hb * 2 - .1], { col: INK.stone, glow: .3 });
  const roofs = turn % 2 ? INK.teal : INK.tile, y1 = y + wall, y2 = y1 + 1.0;
  hall(g, y1, .38, hb - .42, .46); roof(g, y1 + .6, .74, hb + .08, .3, hb - .55, .4, .16, roofs);
  hall(g, y2 - .02, .28, hb - .6, .3); roof(g, y2 + .42, .62, hb - .12, .03, hb - .62, .5, .17, roofs, true);
}
function pagoda(g, w, turn) {
  stand(g, w, w); let y = DECK;
  g.box([0, y + .1, 0], [2.1, .2, 2.1], { p: P.stone, col: INK.stone, glow: .7, su: 8, sv: 1 }); y += .2;
  for (let j = 0; j < 5; j++) {
    const q = .66 - j * .095, h = .4 - j * .025; hall(g, y, q, q, h); const e = q + .36 - j * .02, t = j < 4 ? q - .08 : .03;
    roof(g, y + h + .12, e, e, t, t, j < 4 ? .2 : .42, .13, turn % 2 ? INK.teal : INK.tile);
    for (const s of [-1, 1]) for (const c of [-1, 1]) g.ball([s * e, y + h + .16, c * e], [.03, .045, .03], { p: P.solid, col: INK.gold, glow: .9 }, 8, 4);
    y += h + .3;
  }
  y += .16; g.turn([0, 0], v => [(.05 + .1 * abs(sin(v * PI * 5))) * (1 - v * .75), y + v * .62], { p: P.solid, col: INK.gold, glow: .85 }, 12, 20);
}
const DYES = [[INK.white, INK.rose], [INK.hanji, INK.amber], [INK.white, INK.violet], [INK.white, INK.pink]];
function lotus(g, w, turn) {
  stand(g, 1.5, w); const [c, t] = DYES[turn % 4], y = DECK + .12;
  g.turn([0, 0], v => [.42 + .1 * sin(v * PI), DECK + v * .2], { col: INK.leaf, glow: .7 }, 16, 4);
  flower(g, [0, y, 0], 1, c, t, [[10, 1.24, .34, .12, 1.0, .2], [10, 1.2, .33, .5, 1.35, .16], [8, 1.06, .31, .95, 1.62, .12], [6, .8, .26, 1.2, 1.8, .08]]);
  g.turn([0, 0], v => v < .8 ? [.1 + .16 * v / .8, y + .1 + v * .55] : [.26 * (1 - v) / .2, y + .56], { col: INK.gold, glow: 1, su: 10, sv: 5 }, 16, 10);
  for (const s of [-1, 1]) {
    // broad leaves over the ends of the frame, and a bud on its stalk
    const a = s * 1.42, b = s * .5, r = .62; g.grid(24, 4, (u, v) => { const k = u * TAU, q = v * r * (1 + .05 * sin(k * 5)); return [a + cos(k) * q, DECK + .16 + v * v * .16 + .05 * v * sin(k * 4 + s), b - sin(k) * q]; }, { col: (u, v) => blend(INK.leaf, INK.pine, v), glow: (u, v) => .85 - v * .4, su: 14, sv: 1 });
    g.loft(t => [s * (1.3 + .16 * sin(t * PI)), DECK + t * 1.05, -s * .72], () => [.018, .018], { p: P.solid, col: INK.leaf, glow: .2 }, 4, 8);
    for (let i = 0; i < 5; i++) petal(g, [s * 1.3, DECK + 1.0, -s * .72], i / 5 * TAU, .015, .46, .13, 1.05, 2.0, c, t, { nu: 2, nv: 8 });
  }
}
function carpOne(g, a0, b0, y0, d, coat) {
  const L = 2.15, mid = t => [a0 + d * (t - .5) * -L, y0 + .3 * (1 - t) ** 1.5 + .1 * sin(t * 5), b0 + .2 * sin(t * 5.2 + 1)];
  const fat = t => { const k = t < .3 ? mix(.1, .3, sin(t / .3 * PI / 2)) : mix(.3, .065, step(.3, 1, t)); return [k * .82, k]; }, side = (t, s, h) => { const p = mid(t), q = mid(min(1, t + .02)), x = q[0] - p[0], z = q[2] - p[2], l = hypot(x, z), [w, k] = fat(t); return [p[0] - z / l * s * w, p[1] + h * k, p[2] + x / l * s * w]; };
  const spot = (u, v) => sin(v * 9 + 1) + .8 * sin(u * TAU + v * 5) > .55;
  const skin = (u, v) => { const under = step(.1, -.7, sin(u * TAU)), top = coat === 0 ? INK.red : coat === 1 ? INK.gold : spot(u, v) ? INK.red : INK.white; return blend(top, INK.hanji, under * .8); };
  g.loft(mid, fat, { p: P.scale, col: skin, su: 14, sv: 24 }, 20, 32); const nose = fat(0), m = mid(0); g.ball(m, [.07, nose[1], nose[0]], { p: P.solid, col: coat === 1 ? INK.gold : coat ? INK.white : INK.red, glow: .8 }, 12, 8);
  const fin = coat === 1 ? INK.amber : coat ? INK.white : INK.red, fo = { p: P.feather, col: (u, v) => blend(fin, INK.hanji, v * .55), glow: (u, v) => .95 - v * .3, sv: 1 };
  g.grid(12, 4, (u, v) => { const t = .28 + u * .38, p = side(t + v * .06, 0, .92); return [p[0], p[1] + v * .3 * sin(PI * min(1, u * .8 + .16)) ** .7, p[2]]; }, { ...fo, su: 12 });
  const e = mid(1), f = mid(.95), l = hypot(e[0] - f[0], e[2] - f[2]), dx = (e[0] - f[0]) / l, dz = (e[2] - f[2]) / l;
  g.grid(16, 8, (u, v) => { const k = (u * 2 - 1) * .95, r = .62 * v * (.62 + .38 * abs(u * 2 - 1) ** 1.2), x = cos(k) * r, sway = .12 * v * v * sin(u * 4); return [e[0] + dx * x - dz * sway, e[1] + sin(k) * r + (1 - v) * (u * 2 - 1) * .06, e[2] + dz * x + dx * sway]; }, { ...fo, su: 16 });
  for (const s of [-1, 1]) {
    for (const [t, len, h] of [[.24, .42, -.35], [.58, .26, -.6]]) { const p = side(t, s * .9, h); g.grid(8, 4, (u, v) => { const k = u * 1.1 + .15, r = v * len; return [p[0] - d * r * cos(k) * .9, p[1] - r * sin(k) * .45, p[2] + s * (r * sin(k) * .75 + .02)]; }, { ...fo, su: 8 }); }
    const q = side(.1, s * .93, .32); g.ball(q, [.055, .055, .035], { p: P.solid, col: INK.white, glow: .9 }, 12, 8); g.ball([q[0], q[1], q[2] + s * .018], [.03, .03, .026], { p: P.solid, col: INK.black, glow: 0 }, 8, 8);
    const c = side(.02, s * .7, -.4); g.loft(t => [c[0] + d * .16 * sin(t * 2), c[1] - t * .2, c[2] + s * .1 * t], t => [.012 * (1 - t) + .003, .012 * (1 - t) + .003], { p: P.solid, col: fin, glow: .6 }, 4, 8);
  }
  for (const t of [.3, .68]) { const p = side(t, 0, -.8); g.rod([p[0], DECK, p[2]], p, .02); }
}
function carp(g, w, turn) {
  stand(g, 1.75, w); carpOne(g, .22, -.62, DECK + 1.0, 1, turn % 3); carpOne(g, -.25, .55, DECK + .72, -1, (turn + 1) % 3);
  // lotus flowers and leaves under the fish
  for (let i = 0; i < 5; i++) {
    const a = -1.35 + i * .68, b = (i % 2 ? 1 : -1) * (w - .42), [c, t] = DYES[(i + turn) % 4], r = .34;
    g.grid(16, 4, (u, v) => { const k = u * TAU, q = v * r; return [a + cos(k) * q, DECK + .1 + v * v * .06 + .03 * v * sin(k * 3 + i), b - sin(k) * q]; }, { col: (u, v) => blend(INK.leaf, INK.pine, v), glow: .75, su: 12, sv: 1 });
    if (i % 2 === 0) { flower(g, [a, DECK + .13, b], .32, c, t, [[8, 1, .36, .2, 1.1, .2], [6, .85, .34, .8, 1.6, .12]], { nu: 2, nv: 4 }); g.ball([a, DECK + .22, b], [.06, .08, .06], { p: P.solid, col: INK.gold, glow: 1.2 }, 8, 4); }
  }
}
function craneOne(g, a0, b0, d, open) {
  const y = DECK + .95, at = (a, h, b) => [a0 + d * a, y + h, b0 + b], pl = { p: P.feather, col: INK.white, glow: .95, su: 14, sv: 5 };
  g.loft(t => at(.42 - t * .95, .12 - .2 * t, 0), t => { const k = sin(PI * (t * .88 + .08)) ** .7; return [.2 * k, .22 * k]; }, pl, 16, 16);
  // neck: white nape over a black throat, red crown, long bill
  const bow = open ? 0 : .28, N = t => { const s = sin(t * PI); return at(.34 + .3 * s * .8 + t * (.18 + bow), .1 + t * (.95 - bow * 1.4) - .06 * s, 0); };
  g.loft(N, t => { const k = mix(.12, .052, step(0, .55, t)); return [k, k]; }, { p: P.paper, col: (u, v) => v > .12 && v < .86 && sin(u * TAU) < .35 ? INK.dusk : INK.white, glow: .95, su: 6, sv: 12 }, 12, 20);
  const h = N(1); g.ball(h, [.105, .075, .068], { p: P.solid, col: INK.white, glow: .95 }, 12, 8); g.ball([h[0], h[1] + .05, h[2]], [.07, .04, .05], { p: P.solid, col: INK.red, glow: 1 }, 8, 8);
  g.loft(t => [h[0] + d * (.08 + t * .3), h[1] - t * (.05 + bow * .3), h[2]], t => [.024 * (1 - t) + .003, .026 * (1 - t) + .003], { p: P.solid, col: INK.stone, glow: .5 }, 8, 4);
  for (const s of [-1, 1]) {
    g.ball([h[0] + d * .05, h[1] + .012, h[2] + s * .06], [.013, .013, .01], { p: P.solid, col: INK.black, glow: 0 }, 8, 4);
    const dark = (u, v) => blend(INK.white, INK.black, step(.6, .68, v) * step(.62, .45, u)), dim = (u, v) => .95 - .7 * step(.6, .68, v) * step(.62, .45, u);
    if (open) g.grid(20, 6, (u, v) => { const r = u * 1.5, lift = .95 - u * .25, chord = mix(.5, .3, u) * (1 - .1 * abs(((u * 10) % 1) * 2 - 1)) * (1 - u ** 6 * .6); return at(.24 - v * chord - u * u * .3, .18 + sin(lift) * r - v * .1 * (1 - u) + .07 * sin(v * PI), s * (.1 + cos(lift) * r * .78)); }, { ...pl, col: dark, glow: dim, su: 20, sv: 3 });
    else g.grid(12, 6, (u, v) => { const k = v * 1.9 - .5; return at(.3 - u * .95, .1 - u * .16 + cos(k) * .2 * (1 - u * .5), s * (.03 + sin(max(0, k)) * .22 * (1 - u * .45))); }, { ...pl, col: (u, v) => blend(INK.white, INK.black, step(.62, .72, u)), glow: (u, v) => .95 - .7 * step(.62, .72, u), su: 12, sv: 4 });
    const f = open ? 0 : s * .05; g.rod(at(-.02, -.08, s * .07), at(-.06 + f, -.52, s * .07), .016, { col: INK.black }); g.rod(at(-.06 + f, -.52, s * .07), at(0, -.95, s * .08), .013, { col: INK.black }); g.rod(at(0, -.94, s * .08), at(.14, -.94, s * .1), .01, { col: INK.black });
  }
  for (let i = 0; i < 5; i++) { const k = (i - 2) * .22; g.grid(2, 4, (u, v) => at(-.42 - v * .34 * cos(k), -.06 - v * .18, sin(k) * v * .3 + (u - .5) * .11 * sin(PI * min(1, v * .7 + .2))), { ...pl, col: open ? INK.white : INK.black, glow: open ? .9 : .25, su: 2, sv: 2 }); }
}
function crane(g, w, turn) {
  stand(g, 1.8, w); const s = turn % 2 ? -1 : 1; craneOne(g, .62 * s, 0, s, true); craneOne(g, -.95 * s, .5, -s, false);
  // a small pine and rocks, as on old screens of cranes
  g.ball([-.5 * s, DECK + .1, -w + .4], [.42, .2, .28], { p: P.stone, col: INK.stone, glow: .5, su: 6, sv: 4 }, 12, 8);
  g.loft(t => [-.5 * s + .16 * sin(t * 5), DECK + .1 + t * .9, -w + .4], t => [.05 - .025 * t, .05 - .025 * t], { p: P.solid, col: INK.wood, glow: .25 }, 8, 8);
  for (const [a, h, r] of [[.22, .62, .3], [-.24, .8, .3], [.05, 1.06, .36]]) g.pillow([-.5 * s + a, DECK + h, -w + .42], A, B, Y, cloud(r, r * .8, 7), .09, { p: P.pine, col: INK.pine, glow: .75, su: 24, sv: 3 }, 24, 8);
}
function tree(g, w, turn) {
  stand(g, w, w); const y = DECK; g.turn([0, 0], v => [.13, y + v * .5], { p: P.solid, col: INK.wood, glow: .2 }, 8, 1);
  for (let j = 0; j < 5; j++) {
    const lo = y + .34 + j * .55, h = .92 - j * .05, r = 1.22 - j * .225, wave = u => .5 + .5 * cos(u * TAU * (12 - j) + j);
    g.grid(44 - j * 4, 8, (u, v) => { const t = u * TAU + j * .7, k = (1 - v), q = r * (.1 + .9 * v ** .85) * (1 - .1 * v * v * wave(u)); return [cos(t) * q, lo + h * k - .09 * v ** 4 * (1 - wave(u)) + .05 * v * v, -sin(t) * q]; }, { p: P.pine, col: (u, v) => blend(INK.pine, INK.fir, v), glow: (u, v) => 1.1 - .3 * v, su: 30 - j * 5, sv: 4 });
    const dye = [INK.red, INK.gold, INK.blue, INK.white, INK.rose]; for (let i = 0, n = 9 - j; i < n; i++) { const t = (i + j * .4) / n * TAU, q = r * .86, e = .075 - j * .006; g.ball([cos(t) * q, lo + .2, -sin(t) * q], [e, e, e], { p: P.solid, col: dye[(i + j + turn) % 5], glow: 1.35 }, 8, 8); }
  }
  g.pillow([0, y + 3.52, 0], A, Y, B, t => { const k = ((t / TAU * 5 + .75) % 1 + 1) % 1, r = mix(.34, .14, 1 - abs(k * 2 - 1)); return [cos(t) * r, sin(t) * r]; }, .08, { p: P.solid, col: INK.gold, glow: 1.5 }, 40, 4);
  const gifts = [[1.12, .95, .4, INK.red, INK.gold], [-1.1, .98, .34, INK.blue, INK.white], [1.0, -1.05, .32, INK.gold, INK.red], [-1.02, -1.02, .42, INK.leaf, INK.red]];
  for (const [a, b, s, c, t] of gifts) { const k = w / 1.5; g.box([a * k, y + s / 2, b * k], [s, s, s], { p: P.paper, col: c, glow: .85, su: 3, sv: 3 }); for (const [x, z] of [[s + .012, .07], [.07, s + .012]]) g.box([a * k, y + s / 2 + .005, b * k], [x, s + .012, z], { col: t, glow: 1 }); for (const q of [-1, 1]) g.pillow([a * k + q * .07, y + s + .05, b * k], A, Y, B, m => [cos(m) * .08, sin(m) * .05], .03, { p: P.solid, col: t, glow: 1 }, 12, 4); }
}
export const MAKE = { tree, moon, gate, carp, pagoda, lotus, crane };
export const SPAN = { tree: 1.5, moon: 2.05, gate: 1.15, carp: 1.75, pagoda: 1.5, lotus: 2.05, crane: 1.8 }; // half length along the stream
/** What a piece sheds on the water: [height of its light, size of it, colour]. */
export const shed = (kind, turn) => kind === 'lotus' ? [.9, 1, blend(INK.hanji, DYES[turn % 4][1], .5)] : SHED[kind];
const SHED = { tree: [1.9, .95, blend(INK.hanji, INK.leaf, .75)], moon: [1.8, 1.2, INK.hanji], gate: [1.6, 1.05, blend(INK.hanji, INK.amber, .5)], carp: [1.1, .8, INK.amber], pagoda: [1.7, 1, INK.hanji], crane: [1.3, .9, INK.white] };

/** Lotus lamp that floats on the water. */
export function floating(g, k) { const [c, t] = DYES[k % 4]; g.turn([0, 0], v => [.17 + .02 * v, -.03 + v * .05], { p: P.solid, col: INK.leaf, glow: .3 }, 8, 1); flower(g, [0, .01, 0], .24, c, t, [[7, 1, .44, .15, 1.1, .3], [5, .85, .4, .75, 1.6, .15]], { nu: 2, nv: 4 }); g.ball([0, .09, 0], [.05, .07, .05], { p: P.solid, col: INK.gold, glow: 1.5 }, 8, 4); }
/** Cheongsachorong: red over blue silk on a crook, hung towards the water (side: +1 when the water lies at -b). */
export function silk(g, side) {
  const hook = t => t < .7 ? [0, t / .7 * 2.2, 0] : [0, 2.2 + .2 * sin((t - .7) / .3 * PI), -side * .3 * (1 - cos((t - .7) / .3 * PI)) / 2], b = -side * .3, bulge = v => .15 + .035 * sin(v * PI);
  g.loft(hook, () => [.018, .018], { p: P.solid, col: INK.steel, glow: 0 }, 6, 14); g.turn([0, 0], v => [.09 * (1 - v) + .02, v * .04], { p: P.solid, col: INK.steel, glow: 0 }, 8, 1);
  g.rod([0, 2.2, b], [0, 2.08, b], .006); const y = 1.62;
  g.turn([0, b], v => [bulge(v * .5), y + v * .22], { col: INK.blue, su: 12, sv: 2 }, 20, 4); g.turn([0, b], v => [bulge(.5 + v * .5), y + .22 + v * .22], { col: INK.red, su: 12, sv: 2 }, 20, 4);
  for (const [h, r] of [[y - .02, .155], [y + .44, .155]]) g.turn([0, b], v => v < .5 ? [r, h + v * .07] : [r * (2 - v * 2) + .001, h + .035], { p: P.solid, col: INK.gold, glow: .55 }, 12, 2);
  g.loft(t => [0, y - .02 - t * .24, b], t => [.012 + .014 * step(.3, .5, t), .012 + .014 * step(.3, .5, t)], { p: P.solid, col: INK.red, glow: .35 }, 6, 4);
}
