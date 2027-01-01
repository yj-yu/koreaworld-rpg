// Sinjeong Market: vaulted arcade over the market street beside the two storey market hall.
import { slab, ribbon, tube, walls, addStrut, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, parapet } from './shared.mjs';

const STEEL = 0xb7bdbf, STEEL2 = 0x8d979c, SKIN = 0xc3cfd3, SKIN2 = 0xb4c2c8, WHITE = 0xd4d2cb, WALL = 0xc6bdab, WALL2 = 0xa89f8e, STONE = 0x8b867c, GL = 0x55707f, FRAME = 0x9aa2a5, ROOF = 0x7f9183, DARK = 0x3d4449, LIT = 0xe9dfc2, GREEN = 0x3e6f5c;
const AWN = [0x5e7f6c, 0xa35a4c, 0x4f7291, 0xb89a5a, 0x74808a], SIGN = [0xc9c4b6, 0x4f7291, 0xb8a05e, 0x8f4f45, 0x4d7a63, 0xd0cdc5], GOODS = [0xb5533c, 0xc89a3e, 0x6f8f4a, 0xb7b09c, 0x8c5a3c, 0xc7753a];
// Ground along the street, metres from the origin, read from the elevation tiles.
const G = [[-46, -1.4], [-20, 0], [0, .4], [14, -.3], [34, -1.2], [44, -1.4]];
const g = s => { for (let i = 0; i + 1 < G.length; i++) if (s <= G[i + 1][0] || i === G.length - 2) { const [a, x] = G[i], [c, y] = G[i + 1]; return x + (y - x) * Math.max(0, Math.min(1, (s - a) / (c - a))); } };
// The street bends slightly at the side road.
const P = (s, y, o) => { const [x, z] = s < 0 ? [.293, .956] : [.32, .947]; return [x * s + z * o, y, z * s - x * o]; };
const D = s => s < 0 ? [.293, 0, .956] : [.32, 0, .947], X = s => { const [x, , z] = D(s); return [z, 0, -x]; };

// Letters as strokes in a unit box, joined into the four syllables of the name.
const ring = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI * 2; return [.5 + Math.cos(a) * .24, .2 + Math.sin(a) * .18]; });
const S0 = [[.33, .95], [.08, .5]], S1 = [[.3, .8], [.56, .5]], J = [[.08, .93], [.56, .93]], NAME = [[S0, S1, [[.8, 1], [.8, .42]], [[.18, .36], [.18, .06], [.86, .06]]], [J, [[.33, .93], [.08, .5]], [[.32, .78], [.56, .5]], [[.82, 1], [.82, .42]], [[.62, .72], [.82, .72]], ring], [[[.36, .95], [.06, .1]], [[.3, .7], [.6, .1]], [[.84, 1], [.84, 0]]], [J, [[.33, .93], [.08, .5]], [[.32, .78], [.56, .5]], [[.74, 1], [.74, .42]], [[.74, .72], [.94, .72]], ring]];

export function market(L) {
  const { b, d } = L, N = 18, s0 = -45, s1 = 44, step = (s1 - s0) / N, W = 3.4, base = s => 5.1 + g(s);
  // Vault section: two curved sides with a raised ridge that lets the air out.
  const arc = [[3.75, 0], [3.35, 1.15], [2.5, 2.05], [1.35, 2.6]], cap = [[1.75, 2.95], [.9, 3.35], [0, 3.48]];
  for (let k = 0; k < N; k++) {
    const a = s0 + k * step, c = a + step, ya = base(a), yc = base(c);
    for (const m of [-1, 1]) {
      for (let i = 0; i < 3; i++) b.pushQuad(0, P(a, ya + arc[i][1], m * arc[i][0]), P(c, yc + arc[i][1], m * arc[i][0]), P(c, yc + arc[i + 1][1], m * arc[i + 1][0]), P(a, ya + arc[i + 1][1], m * arc[i + 1][0]), (k + i) % 2 ? SKIN : SKIN2);
      for (let i = 0; i < 2; i++) b.pushQuad(0, P(a, ya + cap[i][1], m * cap[i][0]), P(c, yc + cap[i][1], m * cap[i][0]), P(c, yc + cap[i + 1][1], m * cap[i + 1][0]), P(a, ya + cap[i + 1][1], m * cap[i + 1][0]), SKIN);
      for (const i of [1, 2]) ribbon(d, [P(a, ya + arc[i][1] + .04, m * arc[i][0]), P(c, yc + arc[i][1] + .04, m * arc[i][0])], .1, STEEL2);
      ribbon(b, [P(a, ya - .08, m * 3.72), P(c, yc - .08, m * 3.72)], .34, STEEL); ribbon(b, [P(a, ya + 2.62, m * 1.35), P(c, yc + 2.62, m * 1.35)], .14, STEEL2);
      ribbon(d, [P((a + c) / 2, (ya + yc) / 2 + .03, m * 3.75), ...arc.slice(1).map(q => P((a + c) / 2, (ya + yc) / 2 + q[1] + .03, m * q[0]))], .07, STEEL2, { across: D(a) });
    }
    // Lamp under the ridge and small fabric banners.
    const m = (a + c) / 2, y = (ya + yc) / 2; b.pushQuad(GLOW, P(m - .7, y + 1.05, -.12), P(m - .7, y + 1.05, .12), P(m + .7, y + 1.05, .12), P(m + .7, y + 1.05, -.12), LIT, [0, -1, 0]); for (const o of [-.6, .6]) ribbon(d, [P(m + o, y + 1.05, 0), P(m + o, y + 3.3, 0)], .03, STEEL2, { across: D(m) });
    if (k % 3 === 1) ribbon(d, [P(c, yc - .1, -1.5), P(c, yc - .1, 1.5)], .7, [GREEN, 0xb08d4c][k % 2]);
  }
  for (let k = 0; k <= N; k++) {
    const s = s0 + k * step, y = base(s), end = k === 0 || k === N;
    for (const m of [-1, 1]) {
      if (!(m < 0 && k === 9)) { tube(b, [P(s, g(s) - 3, m * W), P(s, y + .05, m * W)], end ? .16 : .1, STEEL, { sides: 6 }); prism(d, [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].map(([p, q]) => { const r = P(s + p, 0, m * W + q); return [r[0], r[2]]; }), g(s) - .3, g(s) + .5, k % 2 ? 0xb89b45 : DARK); }
      ribbon(b, [P(s, y, m * 3.7), ...arc.slice(1).map(q => P(s, y + q[1] - .1, m * q[0])), P(s, y + 3.3, 0)], .16, STEEL2, { across: D(s) });
      addStrut(d, P(s, y - .9, m * W), P(s, y + 1.05, m * 2.7), .045, STEEL2);
    }
    ribbon(k % 2 ? d : b, [P(s, y + 1.15, -3.3), P(s, y + 1.15, 3.3)], .12, STEEL2);
    for (const o of [-1.5, 1.5]) ribbon(d, [P(s, y + 1.15, o), P(s, y + 2.5, o)], .06, STEEL2, { across: X(s) });
  }
  // Gate at each end: twin posts, curved crown and the market name.
  for (const [s, m] of [[s0 - .5, -1], [s1 + .5, 1]]) {
    const y = base(s); for (const o of [-3.75, 3.75]) { const bx = [[-.32, -.32], [.32, -.32], [.32, .32], [-.32, .32]].map(([p, q]) => { const r = P(s + p, 0, o + q); return [r[0], r[2]]; }); prism(b, bx, g(s) - 3, y + 1.9, WHITE); prism(b, bx.map(p => p), y + 1.9, y + 2.15, GREEN); prism(d, bx.map((p, i) => { const r = P(s + [-.4, .4, .4, -.4][i], 0, o + [-.4, -.4, .4, .4][i]); return [r[0], r[2]]; }), g(s) - .4, g(s) + .7, STONE); }
    const f = o => y + 2 + 1.9 * Math.cos(o / 3.75 * 1.25), n = 10, zf = s + .3 * m, zb = s - .3 * m;
    for (let i = 0; i < n; i++) { const a = -3.75 + 7.5 * i / n, c = -3.75 + 7.5 * (i + 1) / n; for (const [z, w] of [[zf, m], [zb, -m]]) b.pushQuad(0, P(z, y - .05, a), P(z, f(a), a), P(z, f(c), c), P(z, y - .05, c), GREEN, D(s).map(v => v * w)); b.pushQuad(0, P(zf, f(a), a), P(zf, f(c), c), P(zb, f(c), c), P(zb, f(a), a), WHITE, [0, 1, 0]); ribbon(b, [P(zf + .03 * m, f(a) - .12, a), P(zf + .03 * m, f(c) - .12, c)], .16, 0xc9ae62); }
    b.pushQuad(0, P(zf, y - .05, -3.75), P(zf, y - .05, 3.75), P(zb, y - .05, 3.75), P(zb, y - .05, -3.75), WHITE, [0, -1, 0]); ribbon(b, [P(zf + .04 * m, y + .08, -3.4), P(zf + .04 * m, y + .08, 3.4)], .1, LIT, { bucket: GLOW });
    const h = 1.35, w = 1.25, gap = 1.42; NAME.forEach((syl, i) => { for (const line of syl) for (let j = 0; j + 1 < line.length; j++) { const at = ([u, v]) => { const across = (i - 2) * gap + .08 + u * w; return [across, y + .55 + v * h]; }, p = at(line[j]), q = at(line[j + 1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * .085, ny = (q[0] - p[0]) / l * .085, ex = (q[0] - p[0]) / l * .06, ey = (q[1] - p[1]) / l * .06, T = (o, v) => P(zf + .06 * m, v, o * m); b.pushQuad(GLOW, T(p[0] - ex + nx, p[1] - ey + ny), T(q[0] + ex + nx, q[1] + ey + ny), T(q[0] + ex - nx, q[1] + ey - ny), T(p[0] - ex - nx, p[1] - ey - ny), 0xe4dfcf, D(s).map(v => v * m)); } });
  }
  // Market hall from the mapped outline, shops below and a plain upper floor.
  const hall = [[-17.9, -46.5], [-5.6, -3.3], [-31.3, 4.2], [-43.8, -39]], y0 = -.4, H = 7.3;
  ringWall(b, hall, -4, y0 + .2, STONE); parapet(b, hall, H, .9, .3, WALL2, ROOF);
  let q = 0;
  walls(hall, (e, side) => {
    const n = Math.round(e.len / 3.75), w = e.len / n, arcade = side === 0, shops = side < 2; e.quad(b, 0, e.len, y0 + .2, H, 0, WALL); e.bar(b, 0, e.len, H - .35, H, 0, .16, WHITE);
    for (let k = 0; k < n; k++, q++) {
      const a = k * w + .25, c = (k + 1) * w - .25, open = shops ? q % 5 !== 3 : q % 4 === 1; e.bar(b, k * w - .2 * !!k, k * w + .2, y0 + .2, 3.5, 0, .12, WALL2);
      if (open) { e.quad(b, a, c, y0 + .2, 2.7, .03, DARK); e.quad(b, a + .1, c - .1, 2.3, 2.48, .06, LIT, GLOW); for (const t of [.33, .67]) ribbon(d, [e.p(a + (c - a) * t, y0 + .2, .06), e.p(a + (c - a) * t, 2.7, .06)], .07, FRAME, { across: [e.dx, 0, e.dz] }); }
      else { e.quad(b, a, c, y0 + .2, 2.7, .03, 0x98a0a2); for (let y = .2; y < 2.6; y += .4) ribbon(d, [e.p(a, y, .05), e.p(c, y, .05)], .05, 0x7d8689); }
      if (shops || open) { // awning and sign board
        const o = arcade ? .75 : 1.3; b.pushQuad(0, e.p(a, 3, .05), e.p(c, 3, .05), e.p(c, 2.62, o), e.p(a, 2.62, o), AWN[(q * 3) % 5], [0, 1, 0]); b.pushQuad(0, e.p(a, 2.62, o), e.p(c, 2.62, o), e.p(c, 2.4, o), e.p(a, 2.4, o), AWN[(q * 3) % 5]);
        e.bar(b, a, c, 3.1, 3.95, 0, .18, SIGN[(q * 5 + side) % 6]); if (q % 3 === 0) e.quad(d, a + .3, c - .3, 3.35, 3.7, .2, SIGN[(q * 5 + side) % 6] === 0xc9c4b6 ? 0x7e4a40 : 0xd8d4c8);
        if (open) for (let j = 0; j < 3; j++) { const u = a + (c - a) * (j + .08) / 3, v = a + (c - a) * (j + .92) / 3, z = arcade ? .62 : 1.1; e.bar(b, u, v, y0 + .1, y0 + .95, .04, z, GOODS[(q + j * 2) % 6]); e.bar(d, u + .06, v - .06, y0 + .95, y0 + 1.1, .1, z - .06, GOODS[(q * 2 + j + 1) % 6]); }
      }
      const m = (a + c) / 2, lit = (q * 7) % 9 === 2; e.quad(b, m - 1.15, m + 1.15, 4.7, 6.3, .04, lit ? 0x6f8088 : GL, lit ? GLOW : 0); e.bar(b, m - 1.3, m + 1.3, 4.55, 4.7, 0, .2, WHITE); for (const t of [0, -.58, .58]) ribbon(d, [e.p(m + t, 4.7, .07), e.p(m + t, 6.3, .07)], .06, FRAME, { across: [e.dx, 0, e.dz] }); ribbon(d, [e.p(m - 1.15, 6.32, .06), e.p(m + 1.15, 6.32, .06)], .1, WHITE);
      if (!arcade && q % 3 === 0) { e.bar(b, m + 1.2, m + 1.75, 4.75, 5.4, 0, .4, 0xb9bbb7); }
    }
  });
  // Roof: stair heads, water tanks, ducts.
  const at = (u, v) => { const [x, z] = [.278, .961]; return [-24.6 + x * u - z * v, -21.1 + z * u + x * v]; }, bx = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  prism(b, bx(-19, -14, -4, 1), H, H + 2.7, WALL, { top: ROOF }); prism(b, bx(14, 19, 4, 9), H, H + 2.7, WALL, { top: ROOF });
  for (const [u, v] of [[-6, 7], [-2, 7]]) { const [x, z] = at(u, v); prism(b, bx(u - 1.5, u + 1.5, v - 1.5, v + 1.5), H, H + .5, STONE); tube(b, [[x, H + .5, z], [x, H + 2.2, z]], 1.25, 0x6d8aa0, { sides: 10 }); tube(b, [[x, H + 2.2, z], [x, H + 2.55, z]], t => 1.25 - t * 1.1, 0x5f7b90, { sides: 10 }); }
  for (const [u, v] of [[4, -6], [7, -6], [10, -6], [-10, -7]]) { prism(b, bx(u - .9, u + .9, v - .6, v + .6), H, H + 1.3, 0xb3b6b2); prism(d, bx(u - .5, u + .5, v - .45, v + .45), H + 1.3, H + 1.4, DARK); }
  prism(b, bx(-8, 12, 1.2, 2), H + .2, H + .9, 0xa3a9a9);
}
