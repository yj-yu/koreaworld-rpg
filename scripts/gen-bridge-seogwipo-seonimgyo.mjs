// Seonimgyo (Bridge of the Seven Nymphs) over the Cheonjeyeon gorge, Jungmun.
// Published: an arched steel footbridge of 1984, 128 m long and 4 m wide, with
// seven large nymphs playing instruments on each side, 100 stone balusters and
// 34 stone lanterns. Rise, member sizes, colours and landings are estimated and
// the nymphs are new, simplified figures, not copies of the sculptures.
// y = 0 is the gorge floor under the middle of the span.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, shade, startModel, steps } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { LAVA, lavaWall } from './lib/jeju-kit.mjs';

const b = startModel(128, [.7, .55, .32]), id = 'bridge-seogwipo-seonimgyo';
const L = 64, V = 2, D0 = 20.6, RISE = 6.4, N = 48, dx = 2 * L / N;
const steel = 0xc6c7c2, steelDark = 0x8f918d, // the arch is white in the satellite picture
   stone = 0xb5afa2, white = 0xcfcdc4;
const mix = (a, c, t) => a + (c - a) * t, deck = x => D0 + RISE * (1 - (Math.min(L, Math.abs(x)) / L) ** 2);
// Faces are wound away from a given inner point, so mirrored parts stay solid.
const face = (q, c, hex, k = 0) => {
  const [p, r, s] = q, u = r.map((v, i) => v - p[i]), w = s.map((v, i) => v - p[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  addQuad(b, ...(n.reduce((a, v, i) => a + v * ((p[i] + s[i]) / 2 - c[i]), 0) < 0 ? [...q].reverse() : q), hex, k);
};
// A straight member of box section between two points in the x-y plane.
const beam = (p, q, z, h, w, hex) => {
  const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z], y = [-h / 2, h / 2], e = [[y[0], -w / 2], [y[0], w / 2], [y[1], w / 2], [y[1], -w / 2]];
  for (let i = 0; i < 4; i++) { const [a, m] = e[i], [g, n] = e[(i + 1) % 4]; face([[p[0], p[1] + a, z + m], [q[0], q[1] + a, z + m], [q[0], q[1] + g, z + n], [p[0], p[1] + g, z + n]], c, hex); }
};
// Deck: slabs with joints, steel edge girders, cross beams.
for (let i = 0; i < N; i++) {
  const x = -L + i * dx, e = x + dx, y = deck(x), t = deck(e);
  for (const [z0, z1] of [[-V, 0], [0, V]]) addQuad(b, [x + .02, y, z1 - .01], [e - .02, t, z1 - .01], [e - .02, t, z0 + .01], [x + .02, y, z0 + .01], jitter(b, i % 3 === 1 ? 0x77906f : 0x87847d, .08)); // green and grey bands as on the visitkorea photo
  addQuad(b, [x, y - .04, V], [e, t - .04, V], [e, t - .04, -V], [x, y - .04, -V], 0x5d584f);
  if (i % 2 === 0) { const m = deck(e + dx); addQuad(b, [x, y - .3, -V], [e + dx, m - .3, -V], [e + dx, m - .3, V], [x, y - .3, V], steelDark); }
  if (i % 2 === 0) for (const s of BOTH) { const e = x + 2 * dx, t = deck(e); beam([x, y - .12], [e, t - .12], s * (V + .08), .5, .3, stone); beam([x, y - .72], [e, t - .72], s * (V - .12), .8, .22, steel); const z = s * (V + .02); face([[x, y - .5, z], [e, t - .5, z], [e, t - .42, z], [x, y - .42, z]], [x, y, 0], 0xb8a27e, GLOW); }
  if (i % 2) addBox(b, x - .08, x + .08, y - .8, y - .28, -V + .2, V - .2, steelDark, 0, { bottom: true });
}
// Two arch ribs, spandrel posts and bracing.
const A = 46, S0 = 10.4, C0 = D0 + RISE - 2.1, rib = x => S0 + (C0 - S0) * (1 - (x / A) ** 2), M = 18;
for (const s of BOTH) for (let i = 0; i < M; i++) { const x = mix(-A, A, i / M), e = mix(-A, A, (i + 1) / M); beam([x, rib(x)], [e, rib(e)], s * 1.45, 1.25, .62, steel); }
for (let i = 1; i < 16; i++) { const x = mix(-A, A, i / 16), lo = rib(x), hi = deck(x) - .9;
  addStrut(b, [x, lo, -1.45], [x, lo, 1.45], .22, steelDark);
  if (hi - lo > 1.4) for (const s of BOTH) addBox(b, x - .16, x + .16, lo, hi, s * 1.45 - .16, s * 1.45 + .16, steel);
  if (i < 15 && i % 2) addStrut(b, [x, lo, -1.45], [mix(-A, A, (i + 1) / 16), rib(mix(-A, A, (i + 1) / 16)), 1.45], .14, steelDark); }
for (const s of BOTH) {
  addBox(b, s * A - 2.6, s * A + 2.6, 0, S0 + .5, -2.6, 2.6, 0x938e84); addBox(b, s * A - 3.4, s * A + 3.4, 0, S0 - 1.6, -3.3, 3.3, 0x858177);
  for (const u of [53, 59]) for (const k of BOTH) addBox(b, s * u - .3, s * u + .3, 8, deck(u) - .9, k * 1.45 - .3, k * 1.45 + .3, 0xa09b90);
}
// Stone balustrade: a baluster every 2.67 m, a lantern on every third.
for (const s of BOTH) for (let i = 0; i <= N; i++) {
  const x = -L + i * dx, y = deck(x) + .12, z = s * (V + .06), lamp = i % 3 === 0;
  addBox(b, x - .15, x + .15, y, y + (lamp ? 1.3 : 1.18), z - .15, z + .15, jitter(b, stone, .07));
  if (lamp) {
    const o = { cx: x, cz: z, sides: 6 }, h = y + 1.3;
    addPolyFrustum(b, { ...o, y0: h, y1: h + .16, r0: .17, r1: .33, hex: stone });
    addPolyFrustum(b, { ...o, y0: h + .16, y1: h + .52, r0: .2, r1: .2, hex: 0xd8cba4, bucket: GLOW, capTop: false });
    
    addPolyFrustum(b, { ...o, y0: h + .5, y1: h + .58, r0: .3, r1: .42, hex: shade(stone, .8), capTop: false });
    addPolyFrustum(b, { ...o, y0: h + .58, y1: h + .84, r0: .42, r1: .1, hex: stone, capTop: false });
    addPolyFrustum(b, { ...o, y0: h + .84, y1: h + 1.04, r0: .1, r1: .02, sides: 4, hex: stone, capTop: false });
  } else { addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.18, y1: y + 1.3, r0: .1, r1: .17, sides: 4, hex: stone, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.3, y1: y + 1.48, r0: .17, r1: 0, sides: 4, hex: stone }); }
  if (i === N) continue;
  const e = x + dx, t = deck(e) + .12;
  beam([x + .15, y + .98], [e - .15, t + .98], z, .17, .22, stone);
  beam([x + .15, y + .13], [e - .15, t + .13], z, .14, .18, shade(stone, .92));
  for (const f of [.33, .67]) { const u = mix(x, e, f), m = mix(y, t, f); addBox(b, u - .2, u + .2, m + .18, m + .9, z - .05, z + .05, shade(stone, .96), 0, { top: false }); }
}
// Flying nymphs. Local frame: u forwards (0..15.5), v up, d out from the bridge.
function nymph(xc, s, dir, tool, seed) {
  const w = (u, v, d) => { const x = xc + dir * (u - 7.75); return [x, deck(x) - 3.35 + v, s * (V + .72 + d)]; };
  const tube = (pts, n, hex) => { const R = pts.map(([u, v, a, c = a, d = 0], i) => {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nu = -(q[1] - p[1]) / l, nv = (q[0] - p[0]) / l;
    return { c: w(u, v, d), r: Array.from({ length: n }, (_, k) => { const g = k / n * Math.PI * 2; return w(u + nu * a * Math.cos(g), v + nv * a * Math.cos(g), d + c * Math.sin(g)); }) }; });
    for (let i = 1; i < R.length; i++) for (let k = 0; k < n; k++) face([R[i - 1].r[k], R[i].r[k], R[i].r[(k + 1) % n], R[i - 1].r[(k + 1) % n]], R[i].c.map((v, j) => (v + R[i - 1].c[j]) / 2), shade(k % 2 ? 0xa6a59e : hex, .96 + b.rng() * .08)); };
  const ribbon = (f, n, hex) => { for (let i = 0; i < n; i++) { const p = f(i / n), q = f((i + 1) / n), c = [w(p[0], p[1] - p[2], p[3]), w(q[0], q[1] - q[2], q[3]), w(q[0], q[1] + q[2], q[3] + .12), w(p[0], p[1] + p[2], p[3] + .12)], k = jitter(b, hex, .06);
    addQuad(b, ...c, k); addQuad(b, ...c.reverse(), k); } };
  const fold = 0xb9b8b1;
  // Billowing skirt streaming back, then waist, chest and neck turned to the viewer.
  tube([[1.6, -.5, .5, .1], [3.2, -.62, .92, .26], [5, -.34, 1.16, .4], [6.8, -.02, 1.12, .5], [8.2, .22, .84, .52], [9.1, .62, .47, .38], [9.7, 1.12, .56, .42], [10.3, 1.74, .74, .44], [10.62, 2.12, .3, .26], [10.82, 2.4, .2, .2]], 8, white);
  ribbon(t => [3 - 3.2 * t, -.1 + .42 * Math.sin(t * 4.6) + .3 * t, .42 - .16 * t, .16], 5, white);
  ribbon(t => [2.6 - 2.9 * t, -1 - .34 * Math.sin(t * 4.2), .4 - .14 * t, .1], 5, fold);
  // Head with swept hair and a double topknot.
  const ball = (u, v, d, rad, hex) => { const p = w(u, v, d); addBlob(b, { x: p[0], y: p[1], z: p[2], rx: rad, ry: rad * 1.14, rz: rad, hex, jit: 0, sub: 0, flattenBottom: 1, seed }); };
  ball(11.05, 2.86, .12, .42, white); ball(10.93, 3.04, -.08, .47, 0x8f8d86); ball(10.62, 3.5, -.05, .24, 0x8f8d86); ball(11.08, 3.62, -.05, .24, 0x8f8d86);
  // Arms bent towards the instrument; sleeves fall back from the wrists.
  const near = tool === 2 ? [[11.5, 1.3], [12.1, 1.2]] : tool ? [[10.9, 1], [10.4, 2.35]] : [[11.9, 2.45], [12.7, 2.4]];
  tube([[9.95, 2.02, .23, .22, .2], [10.5, 1.42, .25, .24, .72], [mix(10.5, near[0][0], .7), mix(1.42, near[0][1], .7), .22, .2, .8], [...near[0], .11, .11, .72]], 5, white);
  tube([[10.85, 1.5, .23, .22, .15], [12, .95, .25, .24, .5], [mix(12, near[1][0], .7), mix(.95, near[1][1], .7), .22, .2, .72], [...near[1], .11, .11, .72]], 5, white);
  ribbon(t => [12 - 1.7 * t, .95 - 1.5 * t + .16 * Math.sin(t * 6), .24 + .2 * t, .5], 4, white);
  ribbon(t => [10.4 - 1.9 * t, 1.35 - 1.3 * t + .16 * Math.sin(t * 6), .22 + .2 * t, .78], 4, fold);
  if (tool === 0) addStrut(b, w(10.9, 2.62, .66), w(13.4, 2.42, .7), .075, 0xc2b999);
  else if (tool === 1) { const p = w(11.3, .95, .86); addBlob(b, { x: p[0], y: p[1], z: p[2], rx: .62, ry: .62, rz: .2, hex: 0xc2b999, jit: 0, sub: 0, flattenBottom: 1, seed }); addStrut(b, w(11.1, 1.2, .9), w(9.9, 2.75, .84), .1, 0xb5ab8c); }
  else tube([[11.1, .72, .02, .02, .85], [11.12, .72, .46, .46, .85], [11.7, .72, .24, .24, .85], [12.3, .72, .46, .46, .85], [12.32, .72, .02, .02, .85]], 7, 0xc2b999);
  // Heavenly scarf: a loop around head and shoulders, then a long streamer.
  ribbon(t => { const a = -.5 + 3.3 * t; return [10.9 + 2.1 * Math.cos(a), 1.95 + 1.75 * Math.sin(a), .17, -.12]; }, 9, white);
  ribbon(t => [8.95 - 7.6 * t, 2.5 - .75 * t + .42 * Math.sin(t * 8.5), .2 + .1 * t, -.12 + .1 * Math.sin(t * 6)], 8, white);
  for (const u of [5, 9.2]) { const p = w(u, 0, 0); addStrut(b, p, [p[0], p[1] + .4, s * 1.5], .12, steelDark); }
}
for (const s of BOTH) for (let i = 0; i < 7; i++) nymph((i - 3) * 17.4, s, i === 3 ? s : i < 3 ? 1 : -1, (i + (s > 0 ? 0 : 1)) % 3, i * 7 + 3);
// Landings: basalt-faced abutments, end pillars, and steps on the lower east rim.
for (const s of BOTH) {
  const x0 = s * L, x1 = s * (L + (s > 0 ? 9 : 4.5)), a = Math.min(x0, x1), c = Math.max(x0, x1), low = s > 0 ? 15.4 : 18.6;
  addBox(b, a, c, 8, D0 - .02, -2.7, 2.7, 0x55534f);
  for (let i = 0, n = Math.round((c - a) / 1.5); i < n; i++) addBox(b, a + i * 1.5 + .015, a + i * 1.5 + 1.485, D0 - .03, D0, -2.6, 2.6, jitter(b, 0x9d978a, .08));
  for (const q of [[[a, 2.75], [c, 2.75]], [[c, -2.75], [a, -2.75]]]) lavaWall(b, q, low, D0 + .85 - low, { size: 1.15, course: .72, t: .5, hex: LAVA });
  for (const k of BOTH) { const z = k * 2.75, x = x0 + s * .5; addBox(b, x - .42, x + .42, D0 - 1, D0 + 2.3, z - .42, z + .42, stone); addBox(b, x - .54, x + .54, D0 + 2.3, D0 + 2.5, z - .54, z + .54, shade(stone, .9)); addPolyFrustum(b, { cx: x, cz: z, y0: D0 + 2.5, y1: D0 + 2.95, r0: .5, r1: .08, sides: 8, hex: stone }); }
}
steps(b, { u: 0, w: 5, edge: L + 9, y0: 18, y1: D0, n: 13, tread: .36, dir: 'x+', hex: 0x9d978a, base: 15.4 });
await finishModel(b, id, { quantum: .004, fine: 1.6 });
