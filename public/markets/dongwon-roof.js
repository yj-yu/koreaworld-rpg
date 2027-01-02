// The roof of Dongwon traditional market and its four mouths, one mesh. Seen on an aerial picture, in road view at the mouths (June and July 2026) and under the east part (April 2013), and in the
//   city magazine of September 2026: blue-green steel, a milky barrel vault on two walls of white framed windows over the shop boards, tall hipped roofs over the crossings, black asphalt with a yellow
//   line along the counters, an olive gate with a pink awning on 겸재로 and on the road to the east, orange arches over the two lanes from the north. Heights and spacings by eye (추정).
import { DOMES, END, MOUTHS, house, shops } from './dongwon-plan.js';
import { frame } from './mangwon-plan.js';
import { KIND } from './mangwon-roof.js';
import { GATE } from './dongwon-signs.js';
const { PI, sin, cos, abs, max, min, ceil, round, hypot } = Math;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const TEAL = lin(0x5b7f84), TEAL_D = lin(0x46636a), WHITE = lin(0xdfe1dc), PANE = lin(0x9fb2b4), SHEET = lin(0xd2d6c8), GREY = lin(0xa9aca8), DARK = lin(0x26282a), ASPHALT = lin(0x47494a), LINE = lin(0xb99a3c), OLIVE = lin(0x7d7b55), OLIVE_D = lin(0x5f5e42), CRIMSON = lin(0xb93a50), PINK = lin(0xe08ab8), PINK_D = lin(0xc06a98), GREEN = lin(0x3f7f3a), STONE = lin(0xb9b7ae), ORANGE = lin(0xd9742a), SKY = lin(0x6c9cc0);
export const HW = 3.1, SILL = 3.62, SPRING = 6.6, TOP = 8.35, BAY = 2.5;
const arc = q => { const t = PI * (.09 + .82 * q), c = cos(PI * .09), s0 = sin(PI * .09); return [-cos(t) / c * HW, SPRING + (sin(t) - s0) / (1 - s0) * (TOP - SPRING)]; }, N = 8;

/** id: one lane, y0(x, z): ground. Returns { posts: [x, z, half width, top], signs, y(s) } */
export function buildRoof(M, id, y0) {
  const F = frame(id), L = END[id], main = id === 'dongwon', posts = [], signs = [];
  const H = s => { let t = 0; for (const k of [-6, -3, 0, 3, 6]) { const q = F.at(max(0, min(L, s + k))); t += y0(q.x, q.z) / 5; } return t; };
  const along = { at: (s, o, y) => { const q = F.at(s, o); return [q.x, H(s) + y, q.z]; }, foot: (s, o, y) => { const q = F.at(s, o); return [q.x, y0(q.x, q.z) + y, q.z]; } };
  // a short lane that comes in from the side: s runs away from the middle of the main lane
  const side = (s0, k) => { const q = F.at(s0), y = H(s0), yaw = F.at(s0).yaw; return { yaw: yaw + (k < 0 ? PI / 2 : -PI / 2), at: (s, o, h) => [q.x + q.nx * k * s + q.ux * o, y + h, q.z + q.nz * k * s + q.uz * o] }; };
  const ribbon = (A, s0, s1, o0, h0, o1, h1, col, k = 0, step = 5) => { const n = max(1, ceil((s1 - s0) / step)), w = hypot(o1 - o0, h1 - h0); for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n; M.quad(A(a, o0, h0), A(b, o0, h0), A(b, o1, h1), A(a, o1, h1), col, k, [a, 0, b, w]); } };
  const beam = (A, s0, s1, o, y, w, h, col) => { ribbon(A, s0, s1, o - w / 2, y, o + w / 2, y, col); ribbon(A, s0, s1, o - w / 2, y + h, o - w / 2, y, col); ribbon(A, s0, s1, o + w / 2, y, o + w / 2, y + h, col); };
  /** the vault and its window walls from a to b */
  function hall(A, a, b, { walls = [1, -1], post = true, foot } = {}) {
    if (b - a < 1) return; const n = max(1, round((b - a) / BAY)), w = (b - a) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < N; k++) { const [o0, h0] = arc(k / N), [o1, h1] = arc((k + 1) / N), s = a + i * w; M.quad(A(s, o0, h0), A(s + w, o0, h0), A(s + w, o1, h1), A(s, o1, h1), SHEET, KIND.glass, [s, k * .9, s + w, k * .9 + .9]); }
    for (let i = 0; i <= n; i++) {
      const s = a + i * w, big = i % 2 === 0; for (let k = 0; k < N; k++) { const [o0, h0] = arc(k / N), [o1, h1] = arc((k + 1) / N); M.bar(A(s, o0, h0 - .07), A(s, o1, h1 - .07), big ? .055 : .032, TEAL); }
      if (big) { M.bar(A(s, -HW, SPRING - .02), A(s, HW, SPRING - .02), .05, TEAL); M.bar(A(s, -HW * .55, SPRING), A(s, -HW * .55, arc(.2)[1] - .1), .025, TEAL); M.bar(A(s, HW * .55, SPRING), A(s, HW * .55, arc(.2)[1] - .1), .025, TEAL); }
      if (post && big) for (const q of walls) M.bar((foot || A)(s, q * HW, foot ? SILL - .2 : 0), A(s, q * HW, SPRING), .085, TEAL);
    }
    for (const k of [.25, .5, .75]) { const [o, h] = arc(k); beam(A, a, b, o, h - .1, .05, .06, TEAL); }
    for (const q of walls) {
      beam(A, a, b, q * HW, SPRING - .12, .16, .22, TEAL); beam(A, a, b, q * HW, SILL - .1, .14, .2, TEAL_D);
      ribbon(A, a, b, q * (HW + .03), SILL + .1, q * (HW + .03), SPRING - .1, PANE, KIND.glass);
      const m = round((b - a) / 1.25); for (let i = 0; i <= m; i++) { const s = a + (b - a) * i / m; M.bar(A(s, q * (HW - .02), SILL + .1), A(s, q * (HW - .02), SPRING - .1), i % 2 ? .022 : .035, WHITE); }
      for (const y of [4.75, 5.9]) beam(A, a, b, q * (HW - .02), y, .05, .06, WHITE);
    }
  }
  /** the open end of a vault, closed with sheets above the beam */
  const gable = (A, s) => { for (let k = 0; k < N; k++) { const [o0, h0] = arc(k / N), [o1, h1] = arc((k + 1) / N); M.quad(A(s, o0, SPRING), A(s, o1, SPRING), A(s, o1, h1), A(s, o0, h0), SHEET, KIND.glass, [o0, 0, o1, 1]); } };

  const put = (p, yaw, o) => signs.push({ x: p[0], y: p[1], z: p[2], yaw, ...o });
  // ---- the mouths. G: right, up, out of the market
  const gate = (P, yaw) => { const f = [sin(yaw), cos(yaw)], r = [cos(yaw), -sin(yaw)], at = (u, v, w = 0) => [P[0] + r[0] * u + f[0] * w, P[1] + v, P[2] + r[1] * u + f[1] * w]; return { at, yaw, box: (u, v, w, W, H_, D, c, k) => { const q = at(u, v, w); M.box(q[0], q[1], q[2], yaw, W, H_, D, c, k); }, say: (u, v, w, o) => put(at(u, v, w), yaw, { kind: 'letters', ...o }) }; };
  const A = along.at, V = along.foot, mouths = MOUTHS[id], domes = DOMES[id], R = d => d === DOMES[id][0] ? 2.6 : 4.1;
  // ---- floor: black asphalt 30 mm over the paving, a yellow line where the counters may reach to
  for (let s = 0; s < L - .5; s += 2) { const e = min(L, s + 2), w = [-4.3, -2.66, -2.56, 0, 2.56, 2.66, 4.3]; for (let i = 0; i < 6; i++) { const yellow = (i === 1 || i === 4) && !mouths[i > 2 ? 0 : 1].some(m => s + 1 > m[0] && s + 1 < m[1]); M.quad(V(s, w[i], .03), V(s, w[i + 1], .03), V(e, w[i + 1], .03), V(e, w[i], .03), yellow ? LINE : ASPHALT, 0, [w[i], s, w[i + 1], e]); } }

  // ---- the vault between the crossings
  const runs = []; { let a = main ? .2 : 2.2; for (const d of domes) { runs.push([a, d - R(d)]); a = d + R(d); } runs.push([a, L - .2]); }
  for (const [a, b] of runs) hall(A, a, b, { foot: V });
  gable(A, L - .2); if (main) gable(A, .2);
  for (const d of domes) {
    const r = R(d), small = r < 3, T = small ? 7.3 : 7.9, P = [[-r, -HW - .5], [-r, HW + .5], [r, HW + .5], [r, -HW - .5]], arms = { 1: mouths[0].some(([a, b]) => d > a && d < b && a < 200), [-1]: mouths[1].some(([a, b]) => d > a && d < b) };
    P.forEach(([s, o], i) => {
      const [s1, o1] = P[(i + 1) % 4], across = s === s1, arm = !across && arms[Math.sign(o)];
      M.tri(A(d + s * 1.06, o * 1.06, T), A(d + s1 * 1.06, o1 * 1.06, T), A(d, 0, T + (small ? 1 : 1.9)), SHEET, KIND.glass, [[0, 0], [hypot(s1 - s, o1 - o), 0], [hypot(s1 - s, o1 - o) / 2, 4]]); M.bar(A(d + s, o, T), A(d, 0, T + (small ? .9 : 1.8)), .07, TEAL);
      for (const h of [SPRING, T]) M.bar(A(d + s, o, h), A(d + s1, o1, h), .09, TEAL);
      M.quad(A(d + s, o, SPRING), A(d + s1, o1, SPRING), A(d + s1, o1, T), A(d + s, o, T), PANE, KIND.glass, [0, 0, hypot(s1 - s, o1 - o), T - SPRING]);
      M.bar(V(d + s, Math.sign(o) * HW, arm && !small ? 0 : SILL - .2), A(d + s, Math.sign(o) * HW, T), .1, TEAL); if (!small && arm) { const q = F.at(d + s, Math.sign(o) * HW); posts.push([q.x, q.z, .11, H(d) + T]); }
      if (!across && !arm) { ribbon(A, d - r, d + r, o, SILL, o, SPRING, PANE, KIND.glass); for (const y of [SILL - .1, 4.75, 5.9]) beam(A, d - r, d + r, o * .98, y, .08, .1, y < 4 ? TEAL_D : WHITE); for (let t = -r; t < r + .1; t += r / 3) M.bar(A(d + t, o * .98, SILL), A(d + t, o * .98, SPRING), .028, WHITE); }
    });
    // the lane from the north under its own piece of vault, with the orange arch at its end
    if (main && arms[-1]) { const len = d < 200 ? 12.5 : 16.5, S = side(d, -1); hall(S.at, HW + .5, len, { post: false }); gable(S.at, len); for (const o of [-HW, HW]) { M.bar(S.at(len, o, 0), S.at(len, o, SPRING), .11, TEAL); const q = S.at(len, o, 0); posts.push([q[0], q[2], .12, q[1] + SPRING]); } arch(S, len); }
  }

  // ---- over the shops: the ceiling between board and wall, and the grey sheets above, out to the houses
  for (const q of shops()) if (q.lane === id) { const a = q.s - q.w / 2 - .02, e = q.s + q.w / 2 + .02, k = q.side, far = min(q.wall, 7.4); ribbon(A, a, e, k * min(HW, q.back - 1.42), SILL - .03, k * (q.back + .1), SILL - .03, WHITE, KIND.corrugated); ribbon(A, a, e, k * HW, SILL + .16, k * (far + .1), SILL + .1, GREY, KIND.corrugated); if (q.back - 1.42 < HW) ribbon(A, a, e, k * (q.back - 1.42), SILL - .1, k * (q.back - 1.42), SILL + .05, TEAL_D); }
  for (const k of [1, -1]) for (const [a, b] of mouths[k > 0 ? 0 : 1]) if (!domes.some(d => d > a && d < b)) { beam(A, a, b, k * HW, SILL - .3, .2, .3, TEAL_D); }

  // ---- lamps: white globes on cords before the shops, coloured spots on arms along the windows
  const ball = (p, r, col) => { M.bar([p[0], p[1] - r, p[2]], [p[0], p[1] - r * .5, p[2]], r * .3, col, KIND.lamp, 11, r * .87); M.bar([p[0], p[1] - r * .5, p[2]], [p[0], p[1] + r * .5, p[2]], r * .87, col, KIND.lamp, 11); M.bar([p[0], p[1] + r * .5, p[2]], [p[0], p[1] + r, p[2]], r * .87, col, KIND.lamp, 11, r * .2); };
  for (const q of shops()) if (q.lane === id) { const o = q.side * (q.back - 1.72), s = q.s + (q.h % 2 ? .3 : -.3) * q.w; M.bar(A(s, o, 2.66), A(s, o, SILL - .05), .01, DARK); ball(A(s, o, 2.5), .15, WHITE); }
  { const C = [0x9a6ae0, 0x3fb8a8, 0xe8e6da, 0xd85a9a].map(lin); let i = 0; for (let s = 8; s < L - 5; s += 9) if (!domes.some(d => abs(s - d) < R(d) + .8)) { const k = i % 2 ? 1 : -1, p = A(s, k * 2.45, 5.2), c = C[i++ % 4]; M.bar(A(s, k * HW, 5.2), p, .02, DARK); M.bar(p, A(s, k * 2.1, 4.95), .09, GREY, 0, 9, .16); M.bar(A(s, k * 2.1, 4.95), A(s, k * 2.07, 4.93), .15, c, KIND.lamp, 9, .02); } }

  // ---- boards over the lane: where things are
  domes.forEach((d, i) => { if (R(d) < 3) return; const s = d - R(d) - .6, y = 5.55; put(A(s, 0, y), F.at(s).yaw, { w: 2.5, h: .46, text: GATE.hang[i % 4], kind: 'hang', bg: i % 2 ? '#1d4f86' : '#202326', ink: '#f2f3ee', face: 9 }); for (const o of [-1, 1]) M.bar(A(s, o, y + .22), A(s, o, SPRING), .014, DARK); });

  /** a board with a bent upper edge, both faces and the edge. top(u) */
  const shield = (G, w, lo, top, d, col) => { const n = 12; for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, b = a + w / n, q = (u, v, z) => G.at(u, v, z); M.quad(q(a, lo, d), q(b, lo, d), q(b, top(b), d), q(a, top(a), d), col, 0, [a, 0, b, 2]); M.quad(q(b, lo, -d), q(a, lo, -d), q(a, top(a), -d), q(b, top(b), -d), col, 0, [a, 0, b, 2]); M.quad(q(a, top(a), d), q(b, top(b), d), q(b, top(b), -d), q(a, top(a), -d), OLIVE_D); } for (const e of [-1, 1]) M.quad(G.at(e * w / 2, lo, -d), G.at(e * w / 2, lo, d), G.at(e * w / 2, top(e * w / 2), d), G.at(e * w / 2, top(e * w / 2), -d), OLIVE_D); };
  /** the pink awning, the mark of the market */
  const awning = (G, y, w, h, z) => { const n = 4, edge = u => y + h * (.72 + .28 * (abs(u) / (w / 2)) ** 2); for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, b = a + w / n, g = .08 * (1 - 2 * i / (n - 1)); M.quad(G.at(a * 1.06 + g, y, z + .16), G.at(b * 1.06 + g, y, z + .16), G.at(b * .94, edge(b), z), G.at(a * .94, edge(a), z), i % 2 ? PINK_D : PINK); } for (let i = 0; i <= n; i++) { const u = -w / 2 + w * i / n; M.bar(G.at(u * 1.06, y - .04, z + .18), G.at(u * .94, edge(u) + .05, z + .03), .035, DARK); if (i < n) { const b = u + w / n; M.bar(G.at(u * .94, edge(u) + .03, z + .02), G.at(b * .94, edge(b) + .03, z + .02), .04, DARK); M.bar(G.at(u * 1.06, y - .03, z + .17), G.at((u + b) / 2 * 1.06, y + .07, z + .17), .03, DARK); M.bar(G.at((u + b) / 2 * 1.06, y + .07, z + .17), G.at(b * 1.06, y - .03, z + .17), .03, DARK); } } for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const t = k * 1.2, c = .15; M.bar(G.at(e * (w / 2 * 1.06 + .12 + cos(t) * c), y + .02 + sin(t) * c, z + .18), G.at(e * (w / 2 * 1.06 + .12 + cos(t + 1.2) * c), y + .02 + sin(t + 1.2) * c, z + .18), .03, DARK); } };
  const solid = (p, r, top) => posts.push([p[0], p[2], r, top]);

  if (!main) { // 정문 on 겸재로: green legs, an olive board that bends up to both sides, a glass half moon behind it
    const P = A(L, 0, 0), G = gate([P[0], y0(P[0], P[2]), P[2]], F.at(L).yaw), top = u => 7.1 + .75 * (abs(u) / 3.9) ** 2;
    for (const e of [-1, 1]) { G.box(e * 3.35, 0, .55, .95, 1.75, .5, STONE); G.box(e * 3.35, 1.75, .55, 1.05, 2.75, .56, GREEN); G.say(e * 3.35, 3.55, .87, { w: .8, h: .34, text: GATE.main[0], ink: '#f4f6ee', face: 9 }); G.say(e * 3.35, 3.12, .87, { w: .92, h: .28, text: GATE.main[1], ink: '#f4f6ee', face: 9 }); solid(G.at(e * 3.35, 0, .55), .48, G.at(0, 4.5)[1]); }
    G.box(0, 4.42, .5, 7.7, .2, .8, GREY, KIND.corrugated); G.box(0, 4.62, .75, 7.2, .5, .2, DARK); G.box(0, 5.14, .72, 7.9, .32, .34, CRIMSON); G.say(0, 5.3, .91, { w: 5.2, h: .17, text: GATE.en, ink: '#f6eef0', face: 2 });
    { const B = gate(G.at(0, 0, .72), G.yaw); shield(B, 7.8, 5.46, top, .14, OLIVE); awning(B, 6.5, 2.9, .95, .2); } G.say(0, 5.95, .9, { w: 6.3, h: .92, text: GATE.name, ink: '#eceade', face: 9 });
    for (let i = 0; i < 10; i++) { const a = PI * i / 10, b = PI * (i + 1) / 10, q = (t, r) => G.at(cos(t) * r, 6.9 + sin(t) * r * .95, .35); M.tri(q(a, 2.7), q(b, 2.7), G.at(0, 6.9, .35), WHITE, KIND.glass, [[a * 2, 2], [b * 2, 2], [a * 2, 0]]); M.bar(q(a, 2.7), q(b, 2.7), .06, GREEN); if (i % 2) M.bar(G.at(0, 6.9, .37), q(a, 2.7), .03, GREEN); }
    for (let i = 0; i < 15; i++) { const u = -2.45 + i * .35, t = 11.1 + .28 * sin(i * .55); M.bar(G.at(u, 6.6, -.4), G.at(u, t, -.4), .05, lin(0xa9b9b4), 0, 6); if (i < 14) M.bar(G.at(u, t, -.38), G.at(u + .35, 11.1 + .28 * sin((i + 1) * .55), -.38), .09, i % 2 ? SKY : lin(0xd9b44a)); }
  } else {
    { // the wide board over the road to the east, on two poles at the kerb
      const P = A(L, 0, 0), G = gate([P[0], y0(P[0], P[2]), P[2]], F.at(L).yaw), B = gate(G.at(0, 0, .9), G.yaw), top = u => 7.75 - .55 * (u / 6.7) ** 2;
      for (const e of [-1, 1]) { G.box(e * 5.3, 0, .9, .85, 2.3, .55, STONE); G.box(e * 5.3, 2.3, .9, .9, 3.3, .58, SKY); G.box(e * 5.3, 2.5, 1.2, .7, 1.5, .02, lin(0x2f5f96)); solid(G.at(e * 5.3, 0, .9), .42, G.at(0, 5.6)[1]); }
      shield(B, 13.4, 5.75, top, .2, OLIVE); G.box(0, 5.5, .92, 13.4, .3, .5, CRIMSON); G.say(0, 5.65, 1.19, { w: 4.6, h: .15, text: GATE.en, ink: '#f6eef0', face: 2 }); G.box(0, 5.0, .9, 6.6, .48, .25, DARK); awning(B, 6.1, 3.2, 1.1, .24);
      [...GATE.name].forEach((c, i, l) => { const u = (i - (l.length - 1) / 2) * 1.12; G.say(u, top(u) + .4, 1.0, { w: .86, h: 1.0, text: c, ink: '#a5a391', face: 9 }); });
      GATE.left.forEach((t, i) => G.say(-4.4 + i * .25, 6.9 - i * .52, 1.14, { w: i ? 3.3 : 2.2, h: .5, text: t, ink: '#f1f0e6', face: 2 })); GATE.right.forEach((t, i) => G.say(4.3 + i * .15, 6.9 - i * .52, 1.14, { w: i ? 3.2 : 3, h: .5, text: t, ink: '#f1f0e6', face: 2 }));
    }
    { // the west mouth: the same mark on a small board over a black awning
      const P = A(0, 0, 0), G = gate([P[0], y0(P[0], P[2]), P[2]], F.at(0).yaw + PI), B = gate(G.at(0, 0, .2), G.yaw);
      for (const e of [-1, 1]) { M.bar(G.at(e * 3.2, 0, .1), G.at(e * 3.2, SPRING, .1), .11, GREY, 0, 8); solid(G.at(e * 3.2, 0, .1), .12, G.at(0, SPRING)[1]); }
      M.quad(G.at(-3.4, 3.15, 1.3), G.at(3.4, 3.15, 1.3), G.at(3.4, 4.2, .12), G.at(-3.4, 4.2, .12), lin(0x3c3d3f)); G.box(0, 4.2, .12, 6.8, .45, .2, WHITE); G.box(0, 4.68, .16, 6.8, .42, .24, DARK); G.box(0, 5.12, .18, 7, .26, .3, CRIMSON); G.say(0, 5.25, .35, { w: 4.4, h: .14, text: GATE.en, ink: '#f6eef0', face: 2 });
      shield(B, 7, 5.38, u => 6.75 + .35 * (abs(u) / 3.5) ** 2, .12, PINK_D); awning(B, 6.3, 2.5, .8, .16); G.say(0, 5.82, .38, { w: 4.9, h: .58, text: GATE.name, ink: '#fbf6f0', face: 8 });
    }
  }
  function arch(S, s) { // 동원골목시장: an orange ring of 130 degrees, white edges, black letters, a blue wave on top
    const P = S.at(s, 0, 0), G = gate(P, S.yaw), C = 4.35, n = 14, a0 = PI * .14, da = PI * .72 / n, q = (t, r, z) => G.at(cos(t) * r, C + sin(t) * r, z);
    for (let i = 0; i < n; i++) { const t = a0 + i * da; M.quad(q(t + da, 2.15, .3), q(t, 2.15, .3), q(t, 2.85, .3), q(t + da, 2.85, .3), ORANGE); M.quad(q(t, 2.15, .14), q(t + da, 2.15, .14), q(t + da, 2.85, .14), q(t, 2.85, .14), ORANGE); for (const r of [2.13, 2.87]) M.bar(q(t, r, .22), q(t + da, r, .22), .075, WHITE); }
    for (const t of [a0, a0 + da * n]) M.bar(q(t, 2.1, .22), q(t, 2.9, .22), .08, WHITE);
    [...GATE.lane].forEach((c, i, l) => { const t = PI / 2 - (i - (l.length - 1) / 2) * (PI * .66 / l.length), u = cos(t) * 2.5, v = C + sin(t) * 2.5; G.say(u, v, .33, { w: .6, h: .7, text: c, ink: '#1d1b18', face: 12 }); });
    for (let i = 0; i < 9; i++) { const t = i / 9 * 2 * PI, b = (i + 1) / 9 * 2 * PI, o = (x, r) => G.at(cos(x) * r, C + 3.2 + sin(x) * r, .3); M.tri(o(t, .36), o(b, .36), G.at(0, C + 3.2, .3), i < 5 ? lin(0xeef1f0) : lin(0x2f74b0), 0); }
    for (const t of [.3, .42, .58, .7]) M.bar(q(PI * t, 2.9, .1), q(PI * t, 3.5, 0), .04, WHITE); G.box(0, 3.5, .1, 2 * HW, .22, .2, TEAL_D);
  }
  return { posts, signs, y: H };
}
