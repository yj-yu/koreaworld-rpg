// The covered part of Namdaemun's main street as rebuilt in 2025, the white gate pillars of 2026, the map boards and the wall of the import
//   arcade beside Sungnyemun. They go into the one mesh of namdaemun-market.js.
// Seen on Kakao road view of June 2026 and on pictures of the city of Seoul of July and November 2026 (looked at 2026-12-30, nothing stored):
//   white portals that lean in, a beam with the market's name, white trusses under folded membrane that glows warm at night, white panels over
//   the shops, one light grey band with wooden name boards in a row, round white posts, small red signs, bright lamps, pale paving below.
// Estimates (추정): every size, how high the roof is, which board hangs where, gates 1 and 3, the exact place of the boards and of the wall.
import { AXIS } from '../markets/namdaemun-line.js';
import { EDGE, LOW, HIGH, SPAN, BANDS, POSTS, along } from './namdaemun-fronts.js';
import { BOARDS as WORDS, PLATES, GUIDES, NAMES } from './namdaemun-words.js';
const { hypot, min, max, abs, floor: down, atan2, PI, cos, sin } = Math;
const WHITE = 0xf3f4f2, STEEL = 0xe6e4d8;
/** gate pillars: [number, x, z]. 2, 5, 6, 7 and 8 measured on road view; 1 and 3 from the city's drawing of February 2026 (추정) */
export const GATE = [['2', -57.3, 644.7], ['5', -63.5, 944], ['6', 27.6, 859.6], ['7', -161.3, 879.6], ['8', -176.3, 833.5], ['1', -177.5, 733], ['3', 128, 655.5]];
/** map boards: [x, z, yaw] beside the ways in */
export const BOARDS = [[-53.4, 646.2, 3.1], [-66.6, 941.5, 0], [-171.5, 729.5, -1.4], [24.4, 862.6, 1.5]];

export function arcade({ s, C, letters, THREE, ground, paved = ground, inside, solids, taken, blocked }) {
  const L = hypot(AXIS.x1 - AXIS.x, AXIS.z1 - AXIS.z), dx = (AXIS.x1 - AXIS.x) / L, dz = (AXIS.z1 - AXIS.z) / L, N = 21, W = L / N, yaw = atan2(dx, dz);
  // t along the street from the north, v to the east, h over the ground of the middle line
  const X = (t, v) => AXIS.x + dx * t + dz * v, Z = (t, v) => AXIS.z + dz * t - dx * v, G = (t, v) => ground(X(t, v), Z(t, v)), mid = []; for (let i = 0; i <= N; i++) mid.push(G(i * W, 0));
  const y0 = t => { const q = max(0, min(N - 1e-6, t / W)), i = down(q); return mid[i] + (mid[i + 1] - mid[i]) * (q - i); }, P = (t, h, v) => [X(t, v), y0(t) + h, Z(t, v)];
  const front = (t, e) => { for (let v = 4; v < 9; v += .2) if (inside(X(t, e * v), Z(t, e * v))) return v; return 0; };
  const bays = []; for (let i = 0; i < N; i++) bays.push([-1, 1].map(e => { const w = [.5, 1.7, 3.2, 4.8, 5.9].map(q => front(i * W + q, e)); return w.filter(q => q).length > 2 ? max(...w) : 0; }));
  const real = t => t > along(SPAN[0]) - .1 && t < along(SPAN[1]) + .1, depth = (e, t) => front(t, e) || 5.6; // the stretch that stands as it is (namdaemun-fronts.js)
  const posts = [], post = (t, v, known) => { const x = X(t, v), z = Z(t, v); if (blocked(x, z)) return; posts.push([t, v, known]); taken.push([x, z, .3]); solids.push({ x, z, w: .3, d: .3, yaw, y0: G(t, v) - .4, y1: y0(t) + 9 }); };
  for (let i = 1; i < N; i++) for (const k of [0, 1]) if (!real(i * W) && (bays[i][k] || bays[i - 1][k])) post(i * W, (k ? 1 : -1) * EDGE); for (const [e, z] of POSTS) post(along(z), e * EDGE, true);
  const feet = []; for (const t of [.35, L - .35]) for (const e of [-1, 1]) { let v = 4.7; while (v > 3.9 && inside(X(t, e * (v + .6)), Z(t, e * (v + .6)))) v -= .1; feet.push([t, e * v]); taken.push([X(t, e * v), Z(t, e * v), .9]); solids.push({ x: X(t, e * v), z: Z(t, e * v), w: 1.15, d: .75, yaw, y0: G(t, e * v) - .5, y1: y0(t) + 9 }); }
  // what the walking camera may not pass: the band over the shops, the panels above it and the roof (structs/walk-camera.js)
  const sight = []; for (let i = 0; i < N; i++) { const m = (i + .5) * W, y = y0(m), add = (v, d, h0, h1) => sight.push({ x: X(m, v), z: Z(m, v), w: abs(d), d: W, yaw, y0: y + h0, y1: y + h1 }); add(0, 8.4, 9, 10.6); for (const k of [0, 1]) { const e = k ? 1 : -1, w = bays[i][k]; if (w) add(e * (EDGE + w + .1) / 2, w + .1 - EDGE, LOW - .15, HIGH + .1); add(e * (EDGE + .15), .12, w ? HIGH : 4.4, 9.3); } }
  const lamps = []; for (let i = 0; i < N; i++) lamps.push({ x: X((i + .5) * W, 0), y: y0((i + .5) * W) + (i & 1 ? 3 : 6), z: Z((i + .5) * W, 0), k: .9, r: 9 });

  const bar = (a, b, r = .05, color = STEEL, sides = 5) => s.bar(a, b, r, { sides, color, cell: C.white });
  // a sheet from t0 to t1 on the wall at v that looks to the middle of the street
  const face = (e, t0, t1, h0, h1, v, o, lean = 0) => { const [a, b] = e > 0 ? [t0, t1] : [t1, t0]; s.quad(P(a, h0, e * v), P(b, h0, e * v), P(b, h1, e * (v + lean)), P(a, h1, e * (v + lean)), { normal: [-e * dz, 0, e * dx], ...o }); };
  // a box of birch plywood on the band with raised letters, lit from behind
  function board(e, t0, t1, [text, look, size = .54], no) {
    const o = { color: 0xc9ab7c }, v0 = EDGE, v1 = EDGE - .17, h0 = LOW + .06, h1 = LOW + .84; face(e, t0, t1, h0, h1, v1, { cell: C.ply, color: [0xffffff, 0xf6ead6, 0xfff6e6][no % 3] }); for (const h of [h0, h1]) s.quad(P(t0, h, e * v1), P(t1, h, e * v1), P(t1, h, e * v0), P(t0, h, e * v0), { ...o, normal: [0, h > h0 ? 1 : -1, 0] }); for (const t of [t0, t1]) s.quad(P(t, h0, e * v1), P(t, h0, e * v0), P(t, h1, e * v0), P(t, h1, e * v1), { ...o, normal: [dx, 0, dz] });
    letters?.word(text, P((t0 + t1) / 2, LOW + .46, e * v1), [e * dx, e * dz], [-e * dz, e * dx], { size: size * [1, .92, 1.08][no % 3], wide: t1 - t0 - .3, face: look, ink: no % 9 === 4 ? '#8c1f1f' : no % 11 === 7 ? '#1f3f7a' : '#1a1714', depth: .045, side: '#cfc3ab', halo: '#ffe3ac' });
  }
  // a sheet across the street at t, from v0 to v1, that looks north (q -1) or south (q 1)
  const across = (t, v0, v1, h0, h1, q, o) => { const [a, b] = q < 0 ? [max(v0, v1), min(v0, v1)] : [min(v0, v1), max(v0, v1)]; s.quad(P(t, h0, a), P(t, h0, b), P(t, h1, b), P(t, h1, a), { normal: [q * dx, 0, q * dz], ...o }); };
  const say = (text, t, h, v, q, o) => letters?.word(text, P(t, h, v), [q * dz, -q * dx], [q * dx, q * dz], o);

  const floor = [];
  /** everything over the heads; stalls: the shops below, so that the boards say what is sold there */
  async function build(stalls, breathe, fronts) {
    fronts.over(depth); fronts.signs();
    const said = [[], []],  kinds = Object.keys(WORDS).filter(k => k !== 'snack'), disc = new THREE.CircleGeometry(.11, 9).rotateX(PI / 2), local = stalls.filter(q => q.arcade).map(q => ({ kind: q.kind, t: (q.x - AXIS.x) * dx + (q.z - AXIS.z) * dz, e: (q.x - AXIS.x) * dz - (q.z - AXIS.z) * dx > 0 ? 1 : -1 }));
    for (let i = 0; i < N; i++) {
      await breathe(); const a = i * W, b = a + W, m = a + W / 2;
      for (const k of [0, 1]) {
        const e = k ? 1 : -1, stands = real(m), w = stands ? BANDS.some(q => q[0] === e && m > along(q[1]) && m < along(q[2])) : bays[i][k], half = [[a + .12, m - .12], [m + .12, b - .12]];
        face(e, a, b, w ? HIGH - .05 : 4.4, 9.3, EDGE + .1, { cell: C.panel }); if (!w) s.quad(P(a, 4.4, e * (EDGE + .1)), P(b, 4.4, e * (EDGE + .1)), P(b, 4.4, e * (EDGE + .5)), P(a, 4.4, e * (EDGE + .5)), { color: STEEL, normal: [0, -1, 0] });
        s.quad(P(a, 9.3, -e * -(EDGE + .1)), P(b, 9.3, e * (EDGE + .1)), P(b, 4, e * (EDGE + .16)), P(a, 4, e * (EDGE + .16)), { cell: C.panel, normal: [e * dz, 0, -e * dx] });
        if (w && !stands) {
          face(e, a, b, LOW, HIGH, EDGE, { cell: C.frill }); s.quad(P(a, LOW + .01, e * EDGE), P(b, LOW + .01, e * EDGE), P(b, LOW + .06, e * (w + .1)), P(a, LOW + .06, e * (w + .1)), { color: 0xe3e5e3, cell: C.white, normal: [0, -1, 0] }); s.quad(P(a, HIGH, e * EDGE), P(b, HIGH, e * EDGE), P(b, HIGH + .08, e * (w + .1)), P(a, HIGH + .08, e * (w + .1)), { color: 0xc9cccb, normal: [0, 1, 0] });
          half.forEach(([p, q], j) => {
            const c = (p + q) / 2, near = local.filter(r => r.e === e && abs(r.t - c) < 2.2).sort((x, y) => abs(x.t - c) - abs(y.t - c))[0], no = i * 4 + j * 2 + k; if (!near && no % 5 === 0) return;
            const list = WORDS[near ? near.kind : kinds[(i * 7 + j * 5 + k * 3) % kinds.length]], w = list.slice(no % list.length).concat(list).find(q => !said[k].includes(q[0])) || list[0], l = min((q - p) / 2, max(1.0, w[0].length * .29 + .34) + (no % 3) * .16), m = c + (no % 2 ? .12 : -.12) * ((q - p) / 2 - l > .15 ? 1 : 0); board(e, m - l, m + l, w, no); said[k].push(w[0]); if (said[k].length > 3) said[k].shift();
          });
          for (const t of [a + .9, a + 2.3, a + 4.1, a + 5.5]) s.add(disc, P(t, LOW + .002, e * (EDGE + .55)), { cell: C.bulb });
        }
      }
      // the roof: a folded sheet with a hipped ridge across every bay, white V trusses below it
      const o = { cell: C.pale, normal: [0, 1, 0], color: 0xdedbd0 }, E = 4.15, r = 2.9; // one sheet: light comes through it
      const roof = [[P(a, 9.45, -E), P(a, 9.45, E), P(m, 10.6, r), P(m, 10.6, -r)], [P(b, 9.45, E), P(b, 9.45, -E), P(m, 10.6, -r), P(m, 10.6, r)], [P(b, 9.45, -E), P(a, 9.45, -E), P(m, 10.6, -r), P(m, 10.6, -r)], [P(a, 9.45, E), P(b, 9.45, E), P(m, 10.6, r), P(m, 10.6, r)]];
      for (const q of roof) s.quad(...q, o);
      for (const [t, r] of [[a, .1], [m, .07]]) { // box trusses of round tube: chords, uprights and slanting webs
        const top = t === a ? 9.42 : 10.05, n = t === a ? 6 : 4; bar(P(t, 8.75, -EDGE), P(t, 8.75, EDGE), r); if (t === a) bar(P(t, top, -EDGE), P(t, top, EDGE), r);
        for (let j = 0; j < n; j++) { const v = -EDGE + j * 2 * EDGE / n, w = v + 2 * EDGE / n; bar(P(t, j & 1 ? top : 8.75, v), P(t, j & 1 ? 8.75 : top, w), r * .6); if (j) bar(P(t, 8.75, v), P(t, top, v), r * .5); }
      }
      for (const e of [-1, 1]) { const v = e * (EDGE - .02); s.quad(P(a, 7.95, v), P(b, 7.95, v), P(b, 8.13, v), P(a, 8.13, v), { color: STEEL, cell: C.white, normal: [-e * dz, 0, e * dx] }); s.quad(P(a, 7.95, v), P(b, 7.95, v), P(b, 7.95, e * (EDGE + .1)), P(a, 7.95, e * (EDGE + .1)), { color: 0xc3c5c1, normal: [0, -1, 0] }); bar(P(a, 8.13, v), P(m, 9.3, v), .06); bar(P(m, 9.3, v), P(b, 8.13, v), .06); for (const q of [1.25, 3.7]) bar(P(a, 9.42, e * q), P(b, 9.42, e * q), .05); bar(P(a, 8.75, e * 1.25), P(b, 8.75, e * 1.25), .05); }
      // granite slabs over the whole width. Their own index: they are drawn a little nearer than the road below, which is pulled forward itself
      const rest = s.i; s.i = floor;
      for (let v = -EDGE - 1.3, st = (2 * EDGE + 2.6) / 5, j = 0; j < 5; j++, v += st) for (let q = 0; q < 3; q++) { const t0 = a + q * W / 3, t1 = t0 + W / 3, p = (t, w) => [X(t, w), paved(X(t, w), Z(t, w)), Z(t, w)]; if ([t0, t1].every(t => [v, v + st].every(w => !inside(X(t, w), Z(t, w))))) for (let k = 0; k < 4; k++) { const f = (k & 1) / 2, g = (k >> 1) / 2, c = C.slab, T = f => t0 + (t1 - t0) * f, V = g => v + st * g, m = f => c[0] + (c[2] - c[0]) * f, n = g => c[1] + (c[3] - c[1]) * g; s.quad(p(T(f), V(g + .5)), p(T(f), V(g)), p(T(f + .5), V(g)), p(T(f + .5), V(g + .5)), { cell: [m(f), n(g + .5), m(f + .5), n(g)], normal: [0, 1, 0], color: 0xc3c7c2 }); } }
      s.i = rest;
    }
    for (const [t, v] of posts) { const x = X(t, v), z = Z(t, v), g = ground(x, z); s.bar([x, g - .1, z], [x, y0(t) + LOW + .05, z], .15, { sides: 7, color: WHITE, cell: C.white }); bar(P(t, HIGH, v * .975), P(t, 9.3, v * .975), .075, WHITE, 7); }
    // orange plates on the posts, two faces that meet in front, and stacks of coloured guides to the halls
    posts.forEach(([t, v, known], i) => {
      const e = Math.sign(v), A = EDGE - .1, B = EDGE - .55, w = .4;
      if (!known && i % 6 === 3) { GUIDES.forEach(([text, color], j) => { const h = 6 - j * .37; for (const q of [-1, 1]) { across(t + q * .05, e * A, e * (A - .58), h, h + .34, q, { color, cell: C.sign }); say(text, t + q * .05, h + .17, e * (A - .29), q, { size: text.length < 2 ? .27 : .15, wide: .5, face: 'black', ink: '#fff', em: .8 }); } }); return; }
      const n = known ? 0 : [1, 2, 1, 3, 2][i % 5]; for (let j = 0; j < n; j++) { const h = HIGH + .3 + j * .56, text = PLATES[(i * 3 + j * 7) % PLATES.length], color = [0xdc5a22, 0xd9531e, 0xd2432a][(i + j) % 3];
        for (const q of [-1, 1]) { const T = [P(t + q * w, h, e * A), P(t, h, e * B), P(t, h + .42, e * B), P(t + q * w, h + .42, e * A)]; s.quad(...(q * e < 0 ? T : [T[1], T[0], T[3], T[2]]), { color, cell: C.sign });
          const l = hypot(w, A - B), f = q * e < 0 ? 1 : -1, r = [(T[1][0] - T[0][0]) / l * f, (T[1][2] - T[0][2]) / l * f]; letters?.word(text, [0, 1, 2].map(k => (T[0][k] + T[2][k]) / 2), r, [-r[1], r[0]], { size: .19, wide: .5, face: i % 2 ? 'black' : 'dohyeon', ink: '#fff', em: .85 }); } }
      if (i % 3 === 1) { bar(P(t, 6.4, e * EDGE), P(t, 6.65, e * (EDGE - .9)), .025, 0x3c3f42, 5); s.quad(P(t - .1, 6.62, e * (EDGE - .85)), P(t + .1, 6.62, e * (EDGE - .85)), P(t + .1, 6.6, e * (EDGE - 1.35)), P(t - .1, 6.6, e * (EDGE - 1.35)), { cell: C.bulb, normal: [0, -1, 0] }); s.box(X(t, e * (EDGE - 1.1)), y0(t) + 6.63, Z(t, e * (EDGE - 1.1)), .5, .07, .2, { yaw: yaw + PI / 2 * 0, color: 0x3c3f42 }); }
    }); disc.dispose();
    portals(); ring();
  }
  // white portals: two broad legs that lean in, a deep beam, the name at the left end as one comes in
  function portals() {
    feet.forEach(([t, v], i) => { const e = Math.sign(v), end = t < 9 ? -1 : 1, lo = G(t, v) - y0(t) - .1, w = .56, d = .36, top = e * (EDGE + .15), H = 9.1; const at = (a, b, h, k) => P(t + b * d, h, (k ? top : v) + a * (k ? .62 : w)), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let j = 0; j < 4; j++) { const p = r[j], q = r[(j + 1) % 4]; s.quad(at(...q, lo, 0), at(...p, lo, 0), at(...p, H, 1), at(...q, H, 1), { cell: C.frill, color: WHITE }); }
      s.quad(P(t + end * (d + .02), .4, v - .05), P(t + end * (d + .02), .4, v + .05), P(t + end * (d + .02), 1.3, v * .97 + .05), P(t + end * (d + .02), 1.3, v * .97 - .05), { cell: C.bulb }); });
    for (const t of [.35, L - .35]) { const end = t < 9 ? -1 : 1, H0 = 8.9, H1 = 10.55, V = 4.55, d = .42, k = end > 0 ? 1 : -1;
      for (const q of [-1, 1]) s.quad(P(t + q * d, H0, -V * q), P(t + q * d, H0, V * q), P(t + q * d, H1, V * q), P(t + q * d, H1, -V * q), { color: WHITE, cell: C.panel, normal: [dx * q, 0, dz * q] });
      for (const h of [H0, H1]) s.quad(P(t - d, h, -V), P(t - d, h, V), P(t + d, h, V), P(t + d, h, -V), { color: WHITE, cell: C.white, normal: [0, h > 9 ? 1 : -1, 0] }); for (const e of [-1, 1]) s.quad(P(t - d, H0, e * V), P(t + d, H0, e * V), P(t + d, H1, e * V), P(t - d, H1, e * V), { color: WHITE, cell: C.white, normal: [e * dz, 0, -e * dx] });
      const f = t + end * (d + .05), l = -k * V + k * .2, r = l + k * 1.58; s.quad(P(f, H0 + .28, l), P(f, H0 + .28, r), P(f, H0 + .28 + 1.125, r), P(f, H0 + .28 + 1.125, l), { cell: C.name, normal: [dx * end, 0, dz * end] });
      const D = { face: 'black', ink: '#5b5f60', side: '#f4f4f0', halo: '#fff1cf', depth: .07 }; say(NAMES[0], f, H0 + 1.0, l + k * 3.45, end, { ...D, size: .74, wide: 3.7 }); say(NAMES[1], f, H0 + .43, l + k * 3.45, end, { ...D, size: .27, wide: 3.7, depth: .04 }); }
  }
  // the black ring of screens in the middle of the covered part (off in every picture we saw, so it stays dark here)
  function ring() { const t = L * .47, n = 16; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = (q, h, r) => P(t + sin(q) * r, h, cos(q) * r); for (const r of [1.75, 2.1]) s.quad(p(a, 7.2, r), p(b, 7.2, r), p(b, 7.75, r), p(a, 7.75, r), { color: r < 2 ? 0x1b1c1f : 0x2b2d31 }); s.quad(p(a, 7.2, 1.75), p(b, 7.2, 1.75), p(b, 7.2, 2.1), p(a, 7.2, 2.1), { color: 0x2b2d31, normal: [0, -1, 0] }); } for (const e of [-1, 1]) for (const q of [-1, 1]) bar(P(t + q, 7.75, e * 1.7), P(t + q, 9, e * 1.7), .02, 0x55595d); }
  return { L, floor, bays, lamps, sight, build, P, y0, covers: (x, z) => { const t = (x - AXIS.x) * dx + (z - AXIS.z) * dz, v = (x - AXIS.x) * dz - (z - AXIS.z) * dx; return t > .6 && t < L - .6 && abs(v) < 9 ? { t, v } : null; } };
}

/** gate pillars, map boards, the wall of the import arcade. spot(x, z, r) answers a free place near by or null */
export function marks({ s, C, ground, spot, solids, taken, facing, lit }) {
  const gates = [], boards = [];
  for (const [n, x0, z0] of GATE) {
    const p = spot(x0, z0, .75); if (!p) continue; const [x, z] = p, y = ground(x, z), yaw = facing(x, z), f = [sin(yaw), cos(yaw)], r = [f[1], -f[0]], rad = h => .56 - .012 * h, M = 12;
    for (let i = 0; i < M; i++) { const a = i / M * 2 * PI, b = (i + 1) / M * 2 * PI, q = (g, h, k = rad(h)) => [x + sin(g) * k, y + h, z + cos(g) * k], nm = g => [sin(g), 0, cos(g)]; s.quad(q(a, -.15), q(b, -.15), q(b, 6.2), q(a, 6.2), { color: WHITE, cell: C.white, normal: nm((a + b) / 2) }); s.quad(q(a, 0, .78), q(b, 0, .78), q(b, .16, .7), q(a, .16, .7), { color: 0x9c9c98 }); s.quad(q(a, .16, .7), q(b, .16, .7), q(b, .16, .5), q(a, .16, .5), { color: 0xb2b2ae, normal: [0, 1, 0] }); s.quad(q(a, 5.98, .53), q(b, 5.98, .53), q(b, 6.04, .53), q(a, 6.04, .53), { cell: C.bulb }); }
    const F = (u, h, v) => [x + r[0] * u + f[0] * v, y + h, z + r[1] * u + f[1] * v];
    for (const e of [1, -1]) for (const [h0, h1, w, c] of [[5.1, 5.75, .36, C['g' + n]], [1.95, 5.05, .37, C.pillar]]) for (const j of [-1, 0]) { const g = (u, h) => { const R = rad(h) + .012, a = u; return F(e * R * sin(a), h, e * R * cos(a)); }, A = w / .53, m = (c[0] + c[2]) / 2, k = j < 0 ? [c[0], c[1], m, c[3]] : [m, c[1], c[2], c[3]]; s.quad(g(j * A, h0), g((j + 1) * A, h0), g((j + 1) * A, h1), g(j * A, h1), { cell: k }); }
    // the cap: a white outline of Sungnyemun, two eaves over a small storey
    for (const [h, w, t] of [[6.2, .5, .26], [6.62, .4, .2]]) s.box(x, y + h, z, w * 1.5, t, w * 1.1, { yaw, color: WHITE, cell: C.white }); for (const [h, w] of [[6.44, .98], [6.82, .84]]) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, b = a + PI / 2, q = (g, k, u) => F(sin(g) * k * 1.41, h + u, cos(g) * k); s.quad(q(a, w, .1), q(b, w, .1), q(b, w * .5, .3), q(a, w * .5, .3), { color: 0xdfe1df }); s.quad(q(a, w, .1), q(b, w, .1), q(b, w * .55, 0), q(a, w * .55, 0), { cell: C.bulb, normal: [0, -1, 0] }); }
    s.box(x, y + 7.1, z, .75, .1, .2, { yaw, color: WHITE, cell: C.white });
    solids.push({ x, z, w: 1.1, d: 1.1, yaw: 0, y0: y - .5, y1: y + 7 }); taken.push([x, z, 1.4]); gates.push({ n, x, z, y });
  }
  for (const [x0, z0, yaw] of BOARDS) {
    const p = spot(x0, z0, .8); if (!p) continue; const [x, z] = p, y = ground(x, z), c = cos(yaw), q = sin(yaw), F = (u, h, v) => [x + u * c + v * q, y + h, z - u * q + v * c];
    s.box(x, y - .1, z, 1.5, .3, .42, { yaw, color: 0x77797a }); s.box(x, y + .2, z, 1.36, 2.15, .2, { yaw, color: WHITE, cell: C.white, skip: 'b' }); for (const e of [1, -1]) s.quad(F(-.62 * e, .66, .115 * e), F(.62 * e, .66, .115 * e), F(.62 * e, 2.28, .115 * e), F(-.62 * e, 2.28, .115 * e), { cell: C.mapboard });
    solids.push({ x, z, w: 1.5, d: .42, yaw, y0: y - .4, y1: y + 2.4 }); taken.push([x, z, 1.5]); boards.push({ x, z, y, yaw });
  }
  importWall(); return { gates, boards };
  // the low house over the stairs to the import arcade: its long wall, the sign with bars, the gate drawn with light, white benches
  function importWall() {
    const x = -165, z = 742, W = 12, D = 8, H = 3.3; for (const [a, b] of [[-4, -6], [4, -6], [4, 6], [-4, 6], [0, 0], [-6, 0], [-6, 5]]) if (!spot(x + a, z + b, .3) || taken.some(q => hypot(q[0] - x - a, q[1] - z - b) < q[2])) return;
    const y = min(...[[-4, -6], [4, -6], [4, 6], [-4, 6]].map(([a, b]) => ground(x + a, z + b))), F = (u, h, v) => [x - D / 2 - v, y + h, z + u], n = [-1, 0, 0], o = { normal: n }, put = (u0, u1, h0, h1, v, q) => s.quad(F(u0, h0, v), F(u1, h0, v), F(u1, h1, v), F(u0, h1, v), { ...o, ...q });
    s.box(x, y - .3, z, D, H + .3, W, { cell: C.panel, color: 0xc2b59d, tile: 2.6 }); s.box(x, y + H, z, D + .16, .14, W + .16, { color: 0x8d8371 }); put(-5.4, -2.6, .1, 2.3, .02, { color: 0x1d2024 }); for (const u of [-5.3, -3.95]) put(u, u + 1.25, .15, 2.2, .04, { color: 0x3a4650 }); put(-4.02, -3.98, .9, 1.3, .06, { cell: C.bulb });
    s.box(x - D / 2 - .16, y + 2.42, z - 3.8, .24, 2.3, 3.1, { color: 0xb5a893 }); put(-5.3, -2.3, 2.46, 4.68, .3, { cell: C.barcode }); put(-1.1, 4.1, .1, 3.12, .03, { cell: C.neon });
    for (const u of [-1.2, 1.2, 3.8]) { const bx = x - D / 2 - 1, bz = z + u, by = ground(bx, bz); s.box(bx, by, bz, .5, .44, 1.5, { color: 0xecebe6 }); solids.push({ x: bx, z: bz, w: .5, d: 1.5, yaw: 0, y0: by - .3, y1: by + .44, roof: true }); }
    solids.push({ x, z, w: D, d: W, yaw: 0, y0: y - .5, y1: y + H, roof: true }); taken.push([x, z, 9]); lit.push({ x: x - D / 2 - 1.6, y: y + 2.4, z: z + 1.5, k: 1, r: 8 });
  }
}
