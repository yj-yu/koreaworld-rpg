// Ulsan Exhibition and Convention Center: a 210 m hall under one swept white roof.
import { surface, slab, ribbon, tube, edge, walls, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism } from './shared.mjs';

const WHITE = 0xd6d6d2, PANEL = 0xb9bec1, PANEL2 = 0xa3aaae, GL = 0x4c6c80, GL2 = 0x5d7f93, FRAME = 0xb5bcc0, STONE = 0x99958b, DECK = 0xaaa79e, DARK = 0x454c52, ROOF = 0xc3c7c8, SEAM = 0xaeb4b7;
// u runs along the front to the south east, v to the back (south west).
const U = [.8713, .4908], V = [-.4908, .8713], at = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; };
const box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const lerp = (a, b, t) => a + (b - a) * t;
// Roof: low over the hall end, sweeping up to the pointed west end, front lip raised.
const roof = (u, v) => { const t = Math.min(1, Math.max(0, (u + 131) / 212)), a = 17.6 + 8.2 * (1 - t) ** 2.1 + 1.1 * Math.sin(t * 9.4); return a + 2.2 * Math.max(0, (-v - 22) / 40) ** 1.4 - 1.6 * Math.max(0, v / 33); };
const west = v => lerp(-105.1, -130.9, Math.min(1, (v + 54.4) / 79.8));

export function ueco(L) {
  const { b, d } = L, S = -19;
  const plan = [[-105.1, -54.4], [80.1, -54.4], [81.7, 33], [-123.4, 33], [-130.9, 25.4]].map(p => at(...p));
  ringWall(b, plan, S, .2, STONE);
  // Front deck above the parking level, which shows where the ground falls away.
  const F = -68, front = edge(at(-112, F), at(84, F), 1);
  slab(b, [[-112, F], [84, F], [84, -54.4], [-105.1, -54.4]].map(p => at(...p)), .2, DECK);
  front.quad(b, 0, front.len, S, .2, 0, STONE); edge(at(84, F), at(84, -54.4), 1).quad(b, 0, 13.6, S, .2, 0, STONE);
  { const e = edge(at(-112, F), at(-105.1, -54.4), -1); e.quad(b, 0, e.len, S, .2, 0, STONE); }
  for (let k = 0; k < 24; k++) { const s = 2 + k * 8.05; if (k < 10 || k > 15) { for (const y of [-4.6, -9.6, -14.6]) if (y > -9 || k < 9) front.quad(b, s, s + 6, y, y + 2.6, .05, DARK); front.bar(b, s + 6.7, s + 7.3, S, .2, 0, .35, DECK); } }
  front.bar(b, 0, front.len, -.5, .28, 0, .4, WHITE);
  // Wide stairs down from the deck at the main entrance.
  for (let k = 0; k < 22; k++) front.bar(b, 82, 128, -.0 - (k + 1) * .17, .2 - k * .17 - .17, 0, .45 + k * .42, k % 2 ? DECK : 0xb6b3aa);
  for (const s of [82, 97.3, 112.6, 128]) ribbon(b, [front.p(s, 1.15, .1), front.p(s, -2.6, 9.4)], .12, FRAME);
  for (const [s0, s1] of [[0, 82], [128, front.len]]) {
    for (const y of [.55, .9, 1.25]) ribbon(y > 1 ? b : d, [front.p(s0, y, -.2), front.p(s1, y, -.2)], y > 1 ? .09 : .05, FRAME);
    const n = Math.round((s1 - s0) / 3); for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n); ribbon(d, [front.p(s, .2, -.2), front.p(s, 1.25, -.2)], .08, FRAME, { across: U.map(v => v).flatMap((v, i) => i ? [0, v] : [v]) }); }
  }
  // Walls: glass front and west end, panelled hall behind.
  const sky = (e, u0, v0, u1, v1, n, wall) => { for (let k = 0; k < n; k++) { const a = k / n, c = (k + 1) / n, ya = roof(lerp(u0, u1, a), lerp(v0, v1, a)) - .7, yc = roof(lerp(u0, u1, c), lerp(v0, v1, c)) - .7; wall(e.len * a, e.len * c, ya, yc, k); } };
  const sheet = (e, s, t, y0, ya, yc, o, hex, to = b) => to.pushQuad(0, e.p(s, y0, o), e.p(s, ya, o), e.p(t, yc, o), e.p(t, y0, o), hex);
  const N = edge(at(-105.1, -54.4), at(80.1, -54.4), 1);
  sky(N, -105.1, -54.4, 80.1, -54.4, 37, (s, t, ya, yc, k) => {
    const hall = k > 24;
    if (hall) { // folded metal panels over a glass ground floor
      sheet(N, s, t, .2, 5.2, 5.2, 0, GL); const m = (s + t) / 2;
      b.pushQuad(0, N.p(s, 5.2, .25), N.p(s, ya, .25), N.p(m, (ya + yc) / 2, 1.05), N.p(m, 5.2, 1.05), PANEL); b.pushQuad(0, N.p(m, 5.2, 1.05), N.p(m, (ya + yc) / 2, 1.05), N.p(t, yc, .25), N.p(t, 5.2, .25), WHITE);
      b.pushTri(0, N.p(s, 5.2, .25), N.p(m, 5.2, 1.05), N.p(t, 5.2, .25), PANEL2);
      N.bar(b, s, s + .35, .2, 5.2, 0, .3, WHITE); ribbon(d, [N.p(s, 3, .05), N.p(t, 3, .05)], .09, FRAME); ribbon(d, [N.p(m, .2, .05), N.p(m, 5.2, .05)], .09, FRAME, { across: [U[0], 0, U[1]] });
      for (const y of [8.6, 12]) { ribbon(d, [N.p(s, y, .28), N.p(m, y, 1.08), N.p(t, y, .28)], .06, PANEL2); }
    } else {
      sheet(N, s, t, .2, ya, yc, 0, k % 2 ? GL : GL2);
      b.pushQuad(0, N.p(s, .2, 0), N.p(s, ya, 0), N.p(s, ya, 1.1), N.p(s, .2, 1.1), WHITE); b.pushQuad(0, N.p(s, .2, 1.1), N.p(s, ya, 1.1), N.p(s + .3, ya, 1.1), N.p(s + .3, .2, 1.1), WHITE);
      for (const y of [3.2, 8.7, 11.7, 14.6, 17.6, 20.6]) if (y < Math.min(ya, yc) - .5) ribbon(d, [N.p(s, y, .06), N.p(t, y, .06)], .08, FRAME);
      for (const q of [1 / 3, 2 / 3]) ribbon(d, [N.p(lerp(s, t, q), .2, .06), N.p(lerp(s, t, q), Math.min(ya, yc), .06)], .08, FRAME, { across: [U[0], 0, U[1]] });
      if (k % 5 === 2 || k % 7 === 1) N.quad(b, s + .5, t - .2, 6.7, 7.05, .04, 0xe9e2cc, GLOW);
      if (k % 6 === 3 || k % 11 === 5) N.quad(b, s + .4, t - .1, 9.2, 11.6, .03, 0xa9a694, GLOW);
    }
  });
  N.bar(b, 0, 125, 5.4, 6.4, 0, .7, WHITE); N.bar(b, 0, 125, 11.9, 12.7, 0, .7, WHITE); N.quad(b, 126, N.len - 1, 4.75, 5, .1, 0xe9e2cc, GLOW);
  const W = edge(at(-105.1, -54.4), at(-130.9, 25.4), -1);
  sky(W, -105.1, -54.4, -130.9, 25.4, 14, (s, t, ya, yc, k) => {
    sheet(W, s, t, .2, ya, yc, 0, k % 2 ? GL : GL2); W.bar(b, s, s + .35, .2, Math.min(ya, yc), 0, .7, WHITE); if (k % 4 === 1) W.quad(b, s + .5, t - .2, 6.7, 7.05, .04, 0xe9e2cc, GLOW);
    for (const y of [3.2, 8.7, 14.6, 17.6, 20.6]) if (y < Math.min(ya, yc) - .5) ribbon(d, [W.p(s, y, .06), W.p(t, y, .06)], .08, FRAME);
  });
  for (let k = 0; k < 9; k++) { const s = 2 + k * 9; W.bar(b, s - 1.2, s - .7, S, .2, 0, .35, DECK); if (k < 7) for (const y of k < 4 ? [-4.6, -9.6] : [-4.6]) W.quad(b, s + .4, s + 6.6, y, y + 2.6, .05, DARK); }
  for (const y of [5.4, 11.9]) W.bar(b, 0, W.len, y, y + .9, 0, .5, WHITE);
  { const e = edge(at(-130.9, 25.4), at(-123.4, 33), -1); sky(e, -130.9, 25.4, -123.4, 33, 1, (s, t, ya, yc) => sheet(e, s, t, .2, ya, yc, 0, PANEL)); }
  // Back and hall end: ribbed metal with loading doors and glazed stairs.
  for (const [p, q, o, n] of [[[-123.4, 33], [81.7, 33], -1, 27], [[80.1, -54.4], [81.7, 33], 1, 12]]) {
    const e = edge(at(...p), at(...q), o), w = e.len / n;
    sky(e, ...p, ...q, n, (s, t, ya, yc, k) => {
      const stair = k % 9 === 4;
      sheet(e, s, t, 1.4, ya, yc, 0, stair ? GL : k % 2 ? PANEL : 0xafb5b9); e.quad(b, s, t, .2, 1.4, .06, STONE); e.bar(b, s - .18 * !!k, s + .18, .2, ya, 0, .32, stair ? WHITE : PANEL2);
      if (stair) for (const y of [4.6, 9.2, 13.8]) e.bar(b, s, t, y, y + .5, 0, .2, WHITE);
      else {
        for (const y of [4.9, 8.4, 11.9]) ribbon(d, [e.p(s, y, .03), e.p(t, y, .03)], .07, PANEL2);
        if (n === 12 ? k > 1 && k < 10 : k > 13) { e.quad(b, s + 1.3, t - 1.3, .2, 4.7, .1, 0x7d868b); e.bar(b, s + .9, t - .9, 4.7, 5, 0, 1.6, WHITE); for (const y of [1.3, 2.4, 3.5]) ribbon(d, [e.p(s + 1.3, y, .13), e.p(t - 1.3, y, .13)], .06, DARK); }
        else if (k < 13) for (const y of [2, 7, 12]) { e.quad(b, s + .8, t - .8, y, y + 1.9, .06, GL); e.bar(d, s + .7, t - .7, y - .14, y, 0, .2, WHITE); ribbon(d, [e.p((s + t) / 2, y, .1), e.p((s + t) / 2, y + 1.9, .1)], .09, FRAME, { across: [e.dx, 0, e.dz] }); }
      }
    });
  }
  // Roof skin, soffit and edge.
  const vv = v => lerp(-63, 35, v), uw = v => west(Math.max(-54.4, v)) - (v < -40 ? 5 + (-40 - v) * .12 : 3.6), ru = (u, v) => lerp(uw(v), 84, u);
  surface(b, (s, t) => { const v = vv(1 - t), u = ru(s, v); return P(u, roof(u, v), v); }, 26, 8, ROOF);
  surface(b, (s, t) => { const v = lerp(-63, -53, t), u = ru(s, v); return P(u, roof(u, v) - .9, v); }, 26, 1, WHITE);
  for (const [n, f] of [[26, t => { const u = ru(t, -63); return [u, -63]; }], [26, t => [ru(t, 35), 35]], [10, t => { const v = vv(t); return [uw(v), v]; }], [8, t => [84, vv(t)]]])
    for (let k = 0; k < n; k++) { const p = f(k / n), q = f((k + 1) / n); b.pushQuad(0, P(p[0], roof(...p) - .95, p[1]), P(p[0], roof(...p) + .25, p[1]), P(q[0], roof(...q) + .25, q[1]), P(q[0], roof(...q) - .95, q[1]), WHITE); }
  for (let k = 0; k < 10; k++) { const v = lerp(-60, 32, k / 10), w = lerp(-60, 32, (k + 1) / 10); b.pushQuad(0, P(uw(v), roof(uw(v), v) - .9, v), P(west(Math.max(v, -54)), roof(west(v), v) - .9, v), P(west(Math.max(w, -54)), roof(west(w), w) - .9, w), P(uw(w), roof(uw(w), w) - .9, w), WHITE); }
  for (let k = 1; k < 42; k++) { const at0 = k / 42, pts = Array.from({ length: 9 }, (_, i) => { const v = vv(i / 8), u = ru(at0, v); return P(u, roof(u, v) + .1, v); }); ribbon(k % 3 ? d : b, pts, .22, SEAM); }
  // Roof lights over the hall and plant screens.
  for (let k = 0; k < 6; k++) { const u = -14 + k * 16; for (const [v0, v1] of [[-30, -4], [2, 26]]) { const y = v => roof(u, v); for (const s of [-1.6, 1.6]) b.pushQuad(0, P(u + s, y(v0), v0), P(u, y(v0) + 1.3, v0), P(u, y(v1) + 1.3, v1), P(u + s, y(v1), v1), s < 0 ? 0x708d9d : WHITE); for (const v of [v0, v1]) b.pushTri(0, P(u - 1.6, y(v), v), P(u, y(v) + 1.3, v), P(u + 1.6, y(v), v), WHITE); } }
  for (const [u0, u1, v0, v1] of [[-92, -66, 2, 22], [-56, -36, 6, 22]]) { const y = roof(u0, 10); ringWall(b, box(u0, u1, v0, v1), 16, y + 1.8, PANEL2); slab(b, box(u0 + .1, u1 - .1, v0 + .1, v1 - .1), y + .7, DARK); for (let k = 0; k < 4; k++) prism(d, box(u0 + 2 + k * 4.6, u0 + 5 + k * 4.6, v0 + 5, v0 + 9), y + .7, y + 1.7, FRAME); }
  // Raking columns under the raised lip.
  for (let k = 0; k <= 12; k++) { const u = -104 + k * 10.4; tube(b, [P(u, .2, -57.6), P(u, roof(u, -61) - .8, -61)], t => .34 - .1 * t, WHITE, { sides: 6 }); }
  // Main entrance: glass box, canopy and doors at the head of the stairs.
  const e0 = -30, e1 = 14, pb = box(e0, e1, -60.6, -54.4), E = edge(at(e0, -60.6), at(e1, -60.6), 1);
  walls(pb, (e, i) => { if (i !== 2) e.quad(b, 0, e.len, .2, 4.8, 0, GL2); }); prism(b, box(e0 - 1.5, e1 + 1.5, -64, -54.5), 4.8, 5.7, WHITE, { under: true });
  for (let k = 0; k <= 11; k++) { const s = Math.min(43.8, Math.max(.2, k * 4)); E.bar(b, s - .1, s + .1, .2, 4.8, 0, .22, FRAME); if (k < 11 && k % 3 === 1) { E.quad(b, k * 4 + .4, k * 4 + 3.6, .22, 2.6, .07, 0x33434e); for (const o of [.4, 2, 3.6]) E.bar(d, k * 4 + o - .04, k * 4 + o + .04, .22, 2.6, .07, .16, WHITE); E.bar(d, k * 4 + .4, k * 4 + 3.6, 2.6, 2.72, .07, .2, WHITE); } }
  E.quad(b, .4, 43.6, 4.35, 4.65, .08, 0xe9e2cc, GLOW); E.bar(b, 13, 31, 6.1, 7.5, 3, 3.25, 0x5b6e7a);
  for (const s of [14, 30]) ribbon(b, [E.p(s, 5.7, 3.1), E.p(s, 6.1, 3.1)], .3, FRAME, { across: [U[0], 0, U[1]] });
}
