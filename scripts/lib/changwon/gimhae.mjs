// Gimhae National Museum: a broken ring of charcoal brick round a square hall. Plan and roof colours follow aerial views, heights are estimated.
import { addBox, addStrut, slab, edge, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { fin, curtain, parapet, plant, poles } from './modern.mjs';

const BRICK = [0x575350, 0x4f4b49, 0x5e5956, 0x534f4b], JOINT = 0x716c67, RUST = [0x7f5744, 0x754d3c, 0x886049, 0x7a5140];
const STONE = 0xa7a298, DARK = 0x3d3a38, GREEN = 0x6b9581, GREEN2 = 0x638c79, TILE = 0x9c7d69, PAVE = 0xc2bbad, LOW = -8;
const K = .1182, m = (x, y, h = 0) => [(x - 550) * K, (y - 550) * K + h * .25]; // aerial pixels to metres, less the lean of the picture
const CX = 3.4, CZ = 9.4, R = 49.7, W = 4.8, TOP = 12, HALL = 17.5;

export function gimhae(L) {
  const { b, d } = L;
  const brick = (e, s0, s1, y0, y1, k = 0, o = 0) => {
    e.quad(b, s0, s1, y0, y1, o, BRICK[k & 3]);
    for (let y = Math.max(.4, Math.ceil(y0 / 1.6) * 1.6); y < y1 - .1; y += 1.6) e.quad(d, s0, s1, y, y + .045, o + .015, JOINT);
  };
  // Ring: from the west side of the gap round by south to its east side.
  const a0 = -44 * Math.PI / 180, a1 = 275 * Math.PI / 180, N = 54, ang = i => a0 + (a1 - a0) * i / N, at = (a, r) => [CX + Math.cos(a) * r, CZ + Math.sin(a) * r];
  const door = i => i >= 36 && i < 39; // facing the west forecourt
  for (let i = 0; i < N; i++) {
    const A = ang(i), B = ang(i + 1), e = edge(at(A, R), at(B, R), 1), n = edge(at(A, R - W), at(B, R - W), -1), len = e.len;
    if (door(i)) {
      e.quad(b, 0, len, LOW, 0, 0, DARK); e.quad(b, 0, len, 6.2, TOP, 0, RUST[i & 3]); for (const y of [7.6, 9, 10.4]) e.quad(d, 0, len, y, y + .05, .02, 0x5f3d2f);
      curtain(L, e, 0, len, 0, 6.2, { step: 1.8, rows: 2, depth: 1.2, major: 3, frame: 0x4a4542, lit: (c, r) => r === 0 && c % 2 === 0 });
    } else {
      brick(e, 0, len, LOW, 4.4, i); brick(e, 0, len, 9.2, TOP, i + 1);
      // Middle band: slim windows between steel fins, blank brick in every third bay.
      if (i % 3 === 2) brick(e, 0, len, 4.4, 9.2, i + 2);
      else {
        const g = [[.7, len / 2 - .35], [len / 2 + .35, len - .7]];
        brick(e, 0, .7, 4.4, 9.2, i); brick(e, len / 2 - .35, len / 2 + .35, 4.4, 9.2, i); brick(e, len - .7, len, 4.4, 9.2, i);
        for (const [k, [s, t]] of g.entries()) { const on = (i * 2 + k) % 7 === 2; e.quad(b, s, t, 4.4, 9.2, -.35, on ? 0x9a978a : 0x54656c, on ? GLOW : GLASS); b.pushQuad(0, e.p(s, 4.4, 0), e.p(s, 4.4, -.35), e.p(t, 4.4, -.35), e.p(t, 4.4, 0), STONE, [0, 1, 0]); fin(d, e, (s + t) / 2 - .04, (s + t) / 2 + .04, 4.4, 9.2, -.35, -.25, 0x34383a); for (const y of [6, 7.6]) e.quad(d, s, t, y, y + .06, -.31, 0x34383a); }
      }
      fin(b, e, 0, len, 9.2, 9.5, 0, .18, RUST[i & 3]); fin(b, e, 0, len, 4.15, 4.4, 0, .12, RUST[(i + 1) & 3]);
      if (i % 3 === 0) fin(b, e, -.2, .2, .6, TOP, 0, .5, RUST[i & 3]);
    }
    n.quad(b, 0, n.len, -3, 1, 0, BRICK[i & 3]); n.quad(b, 0, n.len, 4, TOP, 0, BRICK[(i + 2) & 3]); n.quad(b, 0, n.len, 1, 4, 0, 0x54656c, GLASS); fin(d, n, n.len / 2 - .06, n.len / 2 + .06, 1, 4, 0, .1, 0x4a4542);
    // Green coated gutter roof between two brick upstands.
    const p = (a, r, y) => { const q = at(a, r); return [q[0], y, q[1]]; };
    b.pushQuad(0, p(A, R - W, TOP - .5), p(A, R, TOP - .5), p(B, R, TOP - .5), p(B, R - W, TOP - .5), i & 1 ? GREEN : GREEN2, [0, 1, 0]);
    for (const [r0, r1] of [[R - .45, R], [R - W, R - W + .35]]) b.pushQuad(0, p(A, r0, TOP), p(A, r1, TOP), p(B, r1, TOP), p(B, r0, TOP), 0x7da08e, [0, 1, 0]);
    e.quad(b, 0, len, TOP - .5, TOP, -.45, 0x86ab99); n.quad(b, 0, n.len, TOP - .5, TOP, -.35, 0x86ab99);
  }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const p = at(a, R - W), q = at(a, R), e = edge(p, q, s < 0 ? 1 : -1); brick(e, 0, e.len, LOW, TOP, 1); fin(b, e, W / 2 - .6, W / 2 + .6, 1, TOP - 1.2, 0, .1, RUST[2]); }

  // Square hall, a raised core on its roof under brown pavers.
  const c = [-4.7, 4], u = [.531, .847], v = [-.847, .531], H = 20.8, sq = (r, o = [0, 0]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + u[0] * (r * i + o[0]) + v[0] * (r * j + o[1]), c[1] + u[1] * (r * i + o[0]) + v[1] * (r * j + o[1])]);
  const hall = sq(H);
  walls(hall, (e, f) => {
    const n = 8, w = e.len / n;
    for (let k = 0; k < n; k++) {
      brick(e, k * w, (k + 1) * w, LOW, 11.2, k + f); brick(e, k * w, (k + 1) * w, 14.4, HALL, k + f + 1);
      if (k === 0 || k === n - 1) brick(e, k * w, (k + 1) * w, 11.2, 14.4, k);
      else { const on = (k + f) % 5 === 1; e.quad(b, k * w + .35, (k + 1) * w - .35, 11.2, 14.4, -.4, on ? 0x9a978a : 0x54656c, on ? GLOW : GLASS); for (const s of [k * w, (k + 1) * w - .35]) brick(e, s, s + .35, 11.2, 14.4, k); b.pushQuad(0, e.p(k * w + .35, 11.2, 0), e.p(k * w + .35, 11.2, -.4), e.p((k + 1) * w - .35, 11.2, -.4), e.p((k + 1) * w - .35, 11.2, 0), STONE, [0, 1, 0]); for (const g of [.36, .64]) fin(d, e, (k + g) * w - .05, (k + g) * w + .05, 11.2, 14.4, -.4, -.25, 0x34383a); }
      fin(b, e, k * w - .18, k * w + .18, .4, HALL - .6, 0, .32, RUST[(k + f) & 3]);
    }
    fin(b, e, 0, e.len, 14.4, 14.75, 0, .4, RUST[f]); fin(b, e, 0, e.len, 10.9, 11.2, 0, .3, RUST[(f + 1) & 3]);
  });
  parapet(b, hall, HALL - .9, .9, 0x6a6561, GREEN, .5);
  const core = sq(11.6, [.6, -.6]), CT = 21.6;
  walls(core, (e, f) => { brick(e, 0, e.len, HALL - .9, 18.4, f); curtain(L, e, 0, e.len, 18.4, 20.4, { step: 2.3, rows: 1, depth: .15, major: 2, frame: 0x55504c, lit: k => k % 4 === 1 }); fin(b, e, 0, e.len, 20.4, CT, -.15, .5, RUST[f]); });
  slab(b, core, CT, TILE); for (let k = -5; k <= 5; k++) { const s = k * 2, p = (i, j) => [c[0] + u[0] * (i + .6) + v[0] * (j - .6), CT + .02, c[1] + u[1] * (i + .6) + v[1] * (j - .6)]; for (const q of [[p(s - .04, -11), p(s + .04, -11), p(s + .04, 11), p(s - .04, 11)], [p(-11, s - .04), p(-11, s + .04), p(11, s + .04), p(11, s - .04)]]) d.pushQuad(0, ...q, 0x80644f, [0, 1, 0]); }
  addBox(b, c[0] + .5, c[0] + 5, CT, CT + 1.1, c[1] - 10, c[1] - 7, 0x6a6561);

  // Blocks between the hall and the ring.
  const block = (px, h, k) => { const r = px.map(([x, y]) => m(x, y, h)); walls(r, (e, f) => { const n = Math.max(1, Math.round(e.len / 4)); for (let i = 0; i < n; i++) brick(e, i * e.len / n, (i + 1) * e.len / n, -3, h - .5, i + f + k); }); parapet(b, r, h - .5, .5, 0x7da08e, k & 1 ? GREEN : GREEN2, .4); return r; };
  block([[262, 482], [305, 572], [190, 640], [172, 590], [172, 520]], 11.4, 1); // west wing over the lobby
  const sw = block([[305, 572], [350, 655], [222, 735], [190, 640]], 8.6, 2);
  for (let i = 0; i < 12; i++) { const t = (i + .5) / 12, p = sw[1], q = sw[2], x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; addStrut(b, [x, 8.75, z - 1], [x + 1.4, 8.75, z + 2.6], .13, 0xb9b4a9); }
  const chord = [[352, 915], [820, 915]]; for (let i = 0; i <= 12; i++) { const a = .62 + (2.52 - .62) * i / 12, q = at(a, R - W); if (q[1] > 47) chord.push([q[0] / K + 550, (q[1] - 2.5) / K + 550]); }
  const south = chord.map(([x, y]) => m(x, y, 10)); { const e = edge(south[0], south[1], 1); brick(e, 0, e.len, -3, 1, 0); curtain(L, e, 0, e.len, 1, 4.4, { step: 2.4, rows: 2, depth: .25, major: 2, frame: 0x5a5550, lit: k => k % 5 === 2 }); brick(e, 0, e.len, 4.4, 5.8, 1); curtain(L, e, 0, e.len, 5.8, 8.8, { step: 2.4, rows: 2, depth: .25, major: 2, frame: 0x5a5550, lit: k => k % 6 === 3 }); brick(e, 0, e.len, 8.8, 10.3, 2); }
  slab(b, south, 10, GREEN); for (const x of [2, 24]) plant(L, x, 51.5, 10, 3, 2.4, 1.5, 0x8c8a84);
  block([[690, 462], [862, 345], [892, 382], [718, 497]], 8.4, 3); // glazed walk to the east arm
  { const p = m(690, 497, 0), q = m(862, 372, 0); addStrut(d, [p[0], 6, p[1]], [q[0], 6, q[1]], .1, RUST[0]); }
  block([[480, 792], [505, 792], [508, 915], [482, 915]], 6.4, 0);

  // Paved court and garden, just above the ground inside the ring.
  slab(b, [[640, 625], [745, 590], [850, 700], [850, 745], [790, 820], [590, 820], [560, 765]].map(([x, y]) => m(x, y)).map(([x, z]) => [x, z]), 1.9, PAVE);
  walls([[745, 590], [850, 700], [850, 745], [790, 820], [590, 820], [560, 765]].map(([x, y]) => m(x, y)), (e, i) => i < 5 && e.quad(b, 0, e.len, -4, 1.9, 0, STONE));
  slab(b, [[240, 750], [345, 665], [440, 800], [340, 825], [300, 820]].map(([x, y]) => m(x, y)), .9, 0xa58a78);

  // Way in from the west: steel portal, canopy, broad steps, lamps and a blank stone.
  const i0 = 36, i1 = 39, P = edge(at(ang(i0), R), at(ang(i1), R), 1), t = P.len;
  P.bar(b, -.6, t + .6, 6.2, 6.7, -.6, 4.2, 0x6f4634); for (const s of [0, t]) P.bar(b, s - .3, s + .3, LOW, 10.5, 0, 1, RUST[s ? 2 : 0]); for (const s of [1, t - 1]) P.bar(b, s - .14, s + .14, -4, 6.2, 3.6, 3.9, 0x55453d);
  P.quad(b, 1, t - 1, 6.17, 6.2, 2, 0xeee3c8, GLOW); for (let i = 0; i < 15; i++) P.bar(b, .3, t - .3, -6, -i * .22, 5 + i * .4, 5.4 + i * .4, STONE); P.bar(b, .3, t - .3, -5, 0, 0, 5, 0xaba69b);
  for (const s of [t * .34, t * .66]) { const p = P.p(s, .9, 5.1), q = P.p(s, -1.1, 8.6); addStrut(b, p, q, .04, 0xb9bcbb); for (const k of [0, .5, 1]) { const x = p.map((a, j) => a + (q[j] - a) * k); addStrut(d, [x[0], x[1] - .95, x[2]], x, .03, 0xb9bcbb); } }
  for (const s of [-5, t + 5]) { const p = P.p(s, 0, 8); addBox(b, p[0] - .09, p[0] + .09, -5, 1.6, p[2] - .09, p[2] + .09, 0x3f3d3b); addBox(b, p[0] - .22, p[0] + .22, 1.6, 2.1, p[2] - .22, p[2] + .22, 0xeee3c8, GLOW); }
  const s = P.p(t + 9, 0, 8); addBox(b, s[0] - .3, s[0] + .3, -5, .6, s[2] - 2.4, s[2] + 2.4, RUST[1]); poles(L, [s[0] - 1], s[2] + 6, 7);
}
