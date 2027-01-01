// Jeju World Cup Stadium, Seogwipo. A round bowl after the map outline and the
// satellite picture: a covered crescent of stands on the west, open stands with a
// broad pale terrace on the east. Published: 48.5 m high, six masts, a boat-net
// sail roof over one side and a pitch 14 m below grade. Terrain cannot be cut
// here, so the pitch lies just above the uphill ground. The west front follows a
// photograph on visitkorea.or.kr: louvred back of the stand between raking
// concrete frames under a thick curved rim, an open tube truss, solid white masts,
// a glass stair tower, a raised concrete walk and the name in gold over the gate.
// Levels, the number of frames, seat colours and everything inside are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addPolyFrustum, addQuad, addStrut, finishModel, jitter, mulberry32, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(2002, [.8, .74, .6]), id = 'jeju-worldcup-stadium', rng = mulberry32(46);
const G = 7, P = 11.6, TOP = 55.5;          // pivot ground, pitch, mast tips (model y)
const CX = -4, A = 43, B = 61, RX = 109, RZ = 107.5;   // pitch centre (metres east of the pivot), inner and outer half axes
const mix = (a, c, t) => a + (c - a) * t, clamp = t => Math.min(1, Math.max(0, t));
const ease = (a, c, t) => { t = clamp((t - a) / (c - a)); return t * t * (3 - 2 * t); };
// East, up, south to model axes: the west facade is the front (+Z).
const W = (x, y, z) => [z, y, -x];
const sub = (p, q) => p.map((v, i) => v - q[i]);
// Quad in map axes, turned to face `to` (a direction in map axes).
function face(pts, to, hex, bucket = 0) {
  const q = pts.map(p => W(...p)), u = sub(q[2], q[0]), v = sub(q[3], q[1]), d = W(...to);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  addQuad(b, ...(n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? q.reverse() : q), hex, bucket);
}
const rod = (p, q, r, hex) => addStrut(b, W(...p), W(...q), r, hex);
const block = (x0, x1, y0, y1, z0, z1, hex, bucket = 0) => {
  const m = [(x0 + x1) / 2, 0, (z0 + z1) / 2], c = (x, y, z) => [x, y, z];
  for (const x of [x0, x1]) face([c(x, y0, z0), c(x, y0, z1), c(x, y1, z1), c(x, y1, z0)], [x - m[0], 0, 0], hex, bucket);
  for (const z of [z0, z1]) face([c(x0, y0, z), c(x1, y0, z), c(x1, y1, z), c(x0, y1, z)], [0, 0, z - m[2]], hex, bucket);
  face([c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)], [0, 1, 0], hex, bucket);
};
const concrete = 0xaea798, steel = 0xc3c6c5, white = 0xd3d4cf;

// Plan of the bowl. a = 0 east, 90 degrees south, 180 west.
const N = 60, ang = i => i / N * Math.PI * 2, power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const inner = a => [CX + A * power(Math.cos(a), 6), B * power(Math.sin(a), 6)], outer = a => [CX + RX * Math.cos(a), RZ * Math.sin(a)];
const at = (a, t) => { const p = inner(a), q = outer(a); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; };
const west = a => ease(-.1, .28, -Math.cos(a));
const low = a => P + 1.2 + mix(6, 8.4, Math.abs(Math.cos(a))), high = a => Math.max(low(a) + .1, mix(low(a), 29.8, ease(.02, .75, -Math.cos(a))));
const lowT = a => mix(.42, .6, Math.abs(Math.sin(a)) ** 2) - .08 * west(a);
const seat = [0x59616e, 0x656d78, 0x4f5866];
const zero = () => 0, one = () => 1, k = v => () => v;
function tier(i, rows, t0, t1, y0, y1, colour) {
  const a = ang(i), c = ang(i + 1), dir = [CX - at(a, .5)[0], 0, -at(a, .5)[1]];
  const pt = (w, f, g) => { const p = at(a, mix(t0(a), t1(a), f)), q = at(c, mix(t0(c), t1(c), f)); return [mix(p[0], q[0], w), mix(mix(y0(a), y1(a), g), mix(y0(c), y1(c), g), w), mix(p[1], q[1], w)]; };
  face([pt(0, 0, 0), pt(1, 0, 0), pt(1, 1, 1), pt(0, 1, 1)], [dir[0], 60, dir[2]], 0x8b8880);
  for (let j = 0; j < rows; j++) { const f = j / rows, g = (j + 1) / rows, L = .08, R = .92, up = p => [p[0], p[1] + .015, p[2]]; face([pt(L, f, f), pt(R, f, f), pt(R, f, g), pt(L, f, g)], dir, colour(j)); face([up(pt(L, f, g)), up(pt(R, f, g)), up(pt(R, g, g)), up(pt(L, g, g))], [0, 1, 0], shade(0x98958d, .87 + rng() * .14)); }
}
const wall = (i, t0, t1, y0, y1, side, hex, bucket = 0) => {
  const a = ang(i), c = ang(i + 1), p = at(a, t0(a)), q = at(c, t0(c)), r = at(a, t1(a)), s = at(c, t1(c));
  face([[p[0], y0(a), p[1]], [q[0], y0(c), q[1]], [s[0], y1(c), s[1]], [r[0], y1(a), r[1]]], side ? [p[0] - CX, 0, p[1]].map(v => v * side) : [0, 1, 0], hex, bucket);
};
const DECK = 13.6, WALK = 9;   // raised walk on the west side
for (let i = 0; i < N; i++) {
  const a = ang(i + .5), w = west(a), north = Math.sin(a) < -.75;
  wall(i, zero, zero, k(P - .2), k(P + 1.2), -1, 0x55585c);
  const pick = j => shade(north && j < 3 && i % 3 === 0 ? 0x9b5d4a : seat[(i + j + (rng() < .2 ? 1 : 0)) % 3], .88 + rng() * .24);
  tier(i, 5, zero, lowT, k(P + 1.2), low, pick);
  if (w > .02) {
    const y2 = c => mix(low(c), low(c) + 3.4, west(c)), t2 = c => lowT(c) + .05;
    wall(i, lowT, t2, low, low, 0, 0x8a8881); wall(i, t2, t2, low, y2, -1, i % 3 ? 0x36505e : 0x8f8b82, i % 3 === 1 ? GLOW : 0);
    tier(i, 5, t2, k(.95), y2, c => Math.max(y2(c), high(c)), pick); wall(i, k(.95), one, high, high, 0, 0x9b9890);
  } else { wall(i, lowT, c => mix(lowT(c), 1, .72), low, low, 0, i % 2 ? 0xb9b6ad : 0xb3b0a6); wall(i, c => mix(lowT(c), 1, .72), one, low, low, 0, 0x94695a); }
  const rim = c => Math.max(high(c), low(c)), e0 = outer(ang(i)), e1 = outer(ang(i + 1));
  const o = [Math.cos(a) / RX, 0, Math.sin(a) / RZ], ol = Math.hypot(o[0], o[2]); o[0] /= ol; o[2] /= ol;
  // Facade strip along this segment, d metres outwards. Shared radial edges keep neighbours closed.
  const g = (u, d) => { const v = mix(ang(i), ang(i + 1), u), n = [Math.cos(v), Math.sin(v)], e = [mix(e0[0], e1[0], u), mix(e0[1], e1[1], u)]; return [e[0] + n[0] * d, e[1] + n[1] * d]; };
  const strip = (d0, d1, u0, u1, y0, y1, hex, bucket = 0, to = o) => { const h = (v, u) => typeof v === 'number' ? v : mix(v[0], v[1], u), q = (u, d, v) => { const e = g(u, d); return [e[0], h(v, u), e[1]]; }; face([q(u0, d0, y0), q(u1, d0, y0), q(u1, d1, y1), q(u0, d1, y1)], to, hex, bucket); };
  const Y = [rim(ang(i)), rim(ang(i + 1))], up = [0, 1, 0], grade = G - e0[1] * .06;
  if (w > .25) {
    // Under the walk: basalt and dark shop glass; the walk with its plain concrete edge.
    const mid = i === 29 || i === 30;
    strip(0, 0, 0, 1, 0, DECK, mid ? 0x2b3034 : 0x3d3f41);
    if (!mid && DECK - grade > 3) { strip(.06, .06, .06, .94, Math.max(1, grade + .3), DECK - 1.6, i % 3 ? 0x43535a : 0x6f7d7c, i % 3 ? 0 : GLOW); strip(.12, .12, .48, .52, Math.max(1, grade + .3), DECK - 1.6, 0x83898a); strip(.12, .12, .06, .94, DECK - 3.2, DECK - 3, 0x83898a); }
    strip(-9, WALK, 0, 1, DECK, DECK, jitter(b, 0x978f83, .05), 0, up); strip(0, WALK, 0, 1, DECK - 1, DECK - 1, 0x7d776c, 0, [0, -1, 0]);
    strip(WALK, WALK, 0, 1, DECK - 1.1, DECK + .75, jitter(b, 0xb0a99b, .04)); strip(WALK - .3, WALK, 0, 1, DECK + .75, DECK + .75, 0xb8b2a5, 0, up); strip(WALK - .3, WALK - .3, 0, 1, DECK, DECK + .75, 0x9d968a, 0, [-o[0], 0, -o[2]]);
    { const p = g(0, WALK - .15), q = g(1, WALK - .15); rod([p[0], DECK + 1.35, p[1]], [q[0], DECK + 1.35, q[1]], .06, steel); rod([p[0], DECK + .7, p[1]], [p[0], DECK + 1.35, p[1]], .05, steel); }
    if (i % 2 === 0 && DECK - grade > 2.5) { const p = g(0, WALK - 2), c = W(p[0], 0, p[1]); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: 0, y1: DECK - 1, r0: .95, r1: .95, sides: 6, hex: concrete, capTop: false }); }
    // Louvred underside of the upper stand, leaning out to a thick curved rim.
    const lip = Y.map(v => v - 1.8), low2 = DECK + 3.4, S = 4;
    strip(-8.6, -8.6, 0, 1, DECK, low2, 0x4a4b4b); if (i % 2) strip(-8.5, -8.5, .1, .9, DECK, DECK + 2.8, 0x53646b);
    if (lip[0] - low2 > 1 && lip[1] - low2 > 1) {
      const lift = t => lip.map(v => mix(low2, v, t));
      for (let r = 0; r < S; r++) { strip(-8.6 + r * 2.1, -8.6 + (r + .74) * 2.1, 0, 1, lift(r / S), lift((r + .74) / S), jitter(b, 0x9a958b, .04)); strip(-8.6 + (r + .74) * 2.1, -8.6 + (r + 1) * 2.1, 0, 1, lift((r + .74) / S), lift((r + 1) / S), 0x4f4f4d); }
      strip(-4.1, -4.1, 0, 1, lift(.55).map(v => v - .9), lift(.55).map(v => v + .1), concrete);   // inclined ring beam
      { // raking frame with an upright
        const p = [Math.cos(ang(i)), Math.sin(ang(i))], hw = .5, v = (d, y, s) => [e0[0] + p[0] * d - p[1] * hw * s, y, e0[1] + p[1] * d + p[0] * hw * s], n = [p[0], 0, p[1]], col = 0xb2aa9b;
        const y1 = lip[0], up1 = mix(low2, y1, .55);
        face([v(-3.1, DECK, -1), v(-3.1, DECK, 1), v(-3.1, up1, 1), v(-3.1, up1, -1)], n, col); face([v(-7.8, DECK, -1), v(-7.8, DECK, 1), v(.5, y1, 1), v(.5, y1, -1)], [n[0], -.4, n[2]], col);
        for (const s of BOTH) { const d = [-p[1] * s, 0, p[0] * s]; face([v(-3.1, DECK, s), v(-4.3, DECK, s), v(-4.3, up1, s), v(-3.1, up1, s)], d, shade(col, .82)); face([v(-7.8, DECK, s), v(.5, y1, s), v(-.4, y1 + .5, s), v(-8.9, DECK + 1, s)], d, shade(col, .85)); }
      }
    }
    strip(.55, .55, 0, 1, lip, Y.map(v => v + 1), concrete); strip(-.5, .55, 0, 1, Y.map(v => v + 1), Y.map(v => v + 1), 0xb8b2a5, 0, up); strip(-.6, .55, 0, 1, lip, lip, 0x857f74, 0, [0, -1, 0]);
  } else {
    // Open side: parapet, basalt wall and a planted bank.
    const m = low(a) - 3.4; strip(0, 0, 0, 1, m, Y.map(v => v + 1), jitter(b, 0xa9a397, .04)); strip(-.35, 0, 0, 1, Y.map(v => v + 1), Y.map(v => v + 1), 0xb8b2a5, 0, up);
    for (let q = 0; q < 2; q++) strip(.05, .05, q / 2 + .01, (q + 1) / 2 - .01, m, m + 2, jitter(b, HUE.basalt, .2));
    const row = [[0, m], [2.4, m - .1], [7.5, m * .52], [13.5, 0]]; for (let r = 1; r < 4; r++) strip(row[r - 1][0], row[r][0], 0, 1, row[r - 1][1], row[r][1], r === 1 ? 0x94695a : jitter(b, r % 2 ? 0x5e653c : 0x555f36, .12), 0, [o[0], .8, o[2]]);
  }
  // Cheek wall where the bank meets the walk.
  for (const [j, s] of [[i, -1], [i + 1, 1]]) if (w <= .25 && west(ang(i + .5 + s)) > .25) { const e = outer(ang(j)), n = [Math.cos(ang(j)), Math.sin(ang(j))], f = d => [e[0] + n[0] * d, e[1] + n[1] * d], p = f(-.5), q = f(13.5); for (const t of BOTH) face([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 2, q[1]], [p[0], 20, p[1]]], [t, 0, 0], HUE.basalt); }
}

// West gate: a straight beam with the name in gold, a dark hall behind, stairs up on both sides.
{
  const Z = 122.4, f = wallFrame('front', Z);
  const bx = (u0, u1, y0, y1, z0, z1, hex, bucket = 0) => block(-z1, -z0, y0, y1, u0, u1, hex, bucket);
  bx(-17, 17, DECK - 1.7, DECK + .9, 119.6, Z, 0xb3ac9e); bx(-17, 17, DECK - 1.75, DECK, 111, 119.7, 0x979084);
  signText(b, f, '제주월드컵경기장', 0, DECK - 1.15, 1.55, { d: .1, hex: 0xb98f43, bucket: 0, gap: .22 });
  for (const s of BOTH) {
    bx(s * 9.4 - .9, s * 9.4 + .9, 0, DECK - 1.7, 119.8, 122, 0xa9a294);
    for (let j = 0; j < 3; j++) { const u = s * (11.8 + j * 2.1); bx(Math.min(u, u + s * 1.95), Math.max(u, u + s * 1.95), G - .5, DECK - 2.4, 117.6, 118, j % 2 ? 0x44555c : 0x6c7a79, j % 2 ? 0 : GLOW); }
    const n = 11, run = 13; for (let j = 0; j < n; j++) { const u0 = s * (17 + run * j / n), u1 = s * (17 + run * (j + 1) / n), y = DECK - (DECK - G) * (j + 1) / (n + 1); bx(Math.min(u0, u1), Math.max(u0, u1), y - 1.3, y, 119.6, 121.9, j % 2 ? 0xa9a294 : 0xb3ac9e); }
    const v = [[17, DECK - 1.7], [30, G - 1.2], [30, G + .9], [17, DECK + .9]].map(([u, y]) => [-122.05, y, s * u]); face(v, [-1, 0, 0], 0xb3ac9e); face(v.map(p => [-121.9, p[1], p[2]]), [1, 0, 0], 0x9d968a);
    rod([-121.95, DECK + 1.6, s * 17], [-121.95, G + 1.6, s * 30], .06, steel);
  }
  rod([-122.2, DECK + 1.6, -17], [-122.2, DECK + 1.6, 17], .06, steel);
  // Stairs from the walk to the upper stand, and the glass stair tower beside them.
  for (let j = 0; j < 8; j++) bx(-5.5, 5.5, DECK, DECK + 4 - j * .5, 104.5 + j * .75, 105.25 + j * .75, j % 2 ? 0xa39c8f : 0xada699);
  for (const u of [-10.5, 13]) {
    bx(u - 2.6, u + 2.6, DECK, 32.4, 108.5, 114.6, 0x7f979f); bx(u - 3, u + 3, 32.4, 33.1, 108.2, 115, white);
    for (let j = 0; j <= 9; j++) bx(u - 2.7, u + 2.7, DECK + j * 2.05, DECK + j * 2.05 + .16, 114.5, 114.72, white); for (const e of [-2.6, -.05, 2.5]) bx(u + e, u + e + .14, DECK, 32.4, 114.6, 114.78, white);
  }
}

// Pitch: mown bands, lines and goals.
const X0 = CX - A + .2, X1 = CX + A - .2;
face([[X0, P - .02, -B], [X1, P - .02, -B], [X1, P - .02, B], [X0, P - .02, B]], [0, 1, 0], 0x8d5747);
for (let i = 0; i < 12; i++) { const z = -56 + i * 112 / 12; face([[CX - 38, P, z], [CX + 38, P, z], [CX + 38, P, z + 112 / 12], [CX - 38, P, z + 112 / 12]], [0, 1, 0], i % 2 ? 0x4d7a36 : 0x588741); }
const line = (x0, x1, z0, z1) => face([[x0, P + .03, z0], [x1, P + .03, z0], [x1, P + .03, z1], [x0, P + .03, z1]], [0, 1, 0], 0xd2d4c8);
const rect = (x0, x1, z0, z1, t = .16) => { line(x0, x1, z0, z0 + t); line(x0, x1, z1 - t, z1); line(x0, x0 + t, z0, z1); line(x1 - t, x1, z0, z1); };
rect(CX - 34, CX + 34, -52.5, 52.5); line(CX - 34, CX + 34, -.08, .08);
for (const s of BOTH) {
  const z = s * 52.5, span = d => [Math.min(z, z - s * d), Math.max(z, z - s * d)];
  rect(CX - 20.16, CX + 20.16, ...span(16.5)); rect(CX - 9.16, CX + 9.16, ...span(5.5));
  for (const x of [CX - 3.66, CX + 3.66]) rod([x, P, z], [x, P + 2.44, z], .08, 0xd9d9d4); rod([CX - 3.66, P + 2.44, z], [CX + 3.66, P + 2.44, z], .08, 0xd9d9d4);
}
for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, c = (i + 1) / 8 * Math.PI, q = (v, r) => [CX + Math.cos(v) * r, P + .035, Math.sin(v) * r]; face([q(a, 9.07), q(c, 9.07), q(c, 9.23), q(a, 9.23)], [0, 1, 0], 0xd2d4c8); }
// Board above the north end, two lamp masts in the open corners, orange gates at the tips of the roof.
for (const x of [CX + 12, CX + 26]) rod([x, 12, -91], [x, 31, -91], .5, 0x8b8f91);
block(CX + 7, CX + 31, 24, 33, -92.2, -90.4, 0x34383c); face([[CX + 8, 25, -90.35], [CX + 30, 25, -90.35], [CX + 30, 32, -90.35], [CX + 8, 32, -90.35]], [0, 0, 1], 0x2f4654, GLOW);
for (const s of BOTH) { block(CX + 8, CX + 20, 18.6, 24.4, Math.min(s * 101, s * 105), Math.max(s * 101, s * 105), 0xb9683c); const p = [62, s * 74]; rod([p[0], 18, p[1]], [p[0], 45, p[1]], .5, steel); block(p[0] - .4, p[0] + .4, 41, 47, p[1] - 3.4, p[1] + 3.4, 0xd8d6cb, GLOW); }

// Sail roof: a crescent of ridge and valley bays, higher at the front edge.
const H = Math.PI / 2, back = s => [CX - 111 * Math.cos(s * H), 108.5 * Math.sin(s * H)], front = s => [CX - 53 * Math.cos(s * H), 100 * Math.sin(s * H)];
const RIDGE = 16, yB = s => 21.5 + 12 * Math.cos(s * H) ** .8, yF = s => 26 + 20 * Math.cos(s * H) ** .8;
const roof = (s, v, up = 0) => { const p = back(s), q = front(s), bay = Math.abs(Math.sin((s + 1) / 2 * RIDGE * Math.PI));
  return [mix(p[0], q[0], v), mix(yB(s), yF(s), v) + 4.2 * Math.sin(v * Math.PI * .86) * Math.cos(s * H * .85) + (bay - .5) * 1.7 * (.45 + .55 * Math.sin(v * Math.PI)) + up, mix(p[1], q[1], v)]; };
const S = RIDGE * 2, V = 4;
for (let i = 0; i < S; i++) for (let j = 0; j < V; j++) { const s0 = -1 + 2 * i / S, s1 = -1 + 2 * (i + 1) / S, v0 = j / V, v1 = (j + 1) / V; face([roof(s0, v0), roof(s1, v0), roof(s1, v1), roof(s0, v1)], [0, 1, 0], shade(0xd2d1ca, i % 2 ? .96 : 1)); }
// Arched trusses under the skin, and the open tube truss between the rim and the back edge.
for (let i = 1; i < 10; i++) { const s = -1 + 2 * i / 10, F = 4, deep = v => 2.1 * (.35 + .65 * Math.sin(Math.PI * (.12 + .76 * v))); for (let j = 0; j < F; j++) { const p = roof(s, j / F, -.6), q = roof(s, (j + 1) / F, -.6), d = [q[0], q[1] - deep((j + 1) / F), q[2]]; rod([p[0], p[1] - deep(j / F), p[2]], d, .19, steel); rod(p, d, .1, steel); } }
const T = 24; for (let i = 0; i < T; i++) {
  const s = -.96 + 1.92 * i / T, e = -.96 + 1.92 * (i + 1) / T, up = (q, d, y) => { const p = back(q), n = [-Math.cos(q * H), Math.sin(q * H)]; return [p[0] + n[0] * d, yB(q) + y, p[1] + n[1] * d]; };
  rod(up(s, 0, -.9), up(e, 0, -.9), .3, steel); rod(up(s, 1.6, -3.3), up(e, 1.6, -3.3), .3, steel); rod(up(s, 0, -.9), up(e, 1.6, -3.3), .14, steel); rod(up(e, 1.6, -3.3), up(e, 0, -.9), .14, steel); rod(up(s, 1.6, -3.3), up(s, -2.4, -4.6), .16, steel);
  const p = roof(s, 1, 0), q = roof(e, 1, 0); rod([p[0], yF(s) - .8, p[2]], [q[0], yF(e) - .8, q[2]], .3, steel); if (i % 2) block(p[0] - .25, p[0] + .25, yF(s) - 1.8, yF(s) - 1.1, p[2] - 1.1, p[2] + 1.1, 0xd8d6cb, GLOW);
}

// Six solid white masts, thickest in the middle, with forestays to the roof and backstays.
for (let m = 0; m < 6; m++) {
  const s = (m - 2.5) * .29, e = back(s), n = [Math.cos(s * H), Math.sin(s * H)], tip = TOP - .4 - Math.abs(m - 2.5) ** 1.6 * 1.25;
  const foot = [e[0] - n[0] * 3.4, DECK, e[1] + n[1] * 3.4], head = [e[0] - n[0] * 9, tip, e[1] + n[1] * 9], axis = t => foot.map((v, j) => mix(v, head[j], t));
  const lv = [[0, .75], [.04, .8], [.3, 1.35], [.6, 1.25], [.85, .8], [1, .4]], ring = ([t, r]) => { const c = axis(t); return Array.from({ length: 8 }, (_, j) => [c[0] + Math.cos(j / 4 * Math.PI) * r, c[1], c[2] + Math.sin(j / 4 * Math.PI) * r]); };
  for (let j = 1; j < lv.length; j++) { const p = ring(lv[j - 1]), q = ring(lv[j]); for (let c = 0; c < 8; c++) { const d = (c + 1) % 8, v = (c + .5) / 4 * Math.PI; face([p[c], p[d], q[d], q[c]], [Math.cos(v), 0, Math.sin(v)], j === 1 ? 0x9aa0a1 : white); } }
  const c = W(...foot); addPolyFrustum(b, { cx: c[0], cz: c[2], y0: 0, y1: DECK + .5, r0: 1.8, r1: 1.4, sides: 8, hex: concrete });
  const cap = W(...head); addPolyFrustum(b, { cx: cap[0], cz: cap[2], y0: tip - .5, y1: tip + .4, r0: .5, r1: .3, sides: 6, hex: white, capBot: true });
  for (const [ds, v] of [[-.1, 1], [0, 1], [.1, 1], [-.05, .5], [.05, .5]]) rod(head, roof(Math.max(-.98, Math.min(.98, s + ds)), v), .1, 0xaeb2b3);
  for (const d of [-.05, .05]) { const q = back(s + d), a = (s + d) * H, end = [q[0] - Math.cos(a) * 6.4, DECK + .75, q[1] + Math.sin(a) * 6.4]; rod(axis(.97), end, .12, 0xaeb2b3); }
}
await finishModel(b, id, { quantum: .004, fine: 2.4 });
