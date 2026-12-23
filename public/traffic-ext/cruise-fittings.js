// Fittings on the outside of the large cruise ship: lifeboats and davits, funnel, mast, bow and stern gear, lettering, plant on the roofs.
// Every part draws itself for the level of the kit it gets: G.lod far (outline only), normal, G.fine detailed. Measures are estimates taken from the usual size
// of such equipment; no part copies a maker or a shipping company.
import { poly, grid, block, tube, lathe, sweep, rail, radar, dome, lamp, plan, bollard, PAINT, DECK, STEEL, RUBBER, CABIN, LAMP } from './boat-geometry.js';
import { Y, HL, HB, TOP, CORES, HUT, halfAt, stern } from './cruise-plan.js';
const { min, max, abs, hypot, round, sin, cos, sign, PI } = Math;

const W = [0.93, 0.94, 0.95], SOFT = [0.8, 0.83, 0.86], BLUE = [0.03, 0.1, 0.3], GR = [0.45, 0.48, 0.5], DARK = [0.16, 0.18, 0.2], K = [0.05, 0.055, 0.065], ORANGE = [0.9, 0.3, 0.05], PANE = [0.05, 0.085, 0.12], RED = [0.7, 0.08, 0.05], GREEN = [0.03, 0.5, 0.2], ROPE = [0.72, 0.66, 0.5];
const both = f => { f(1); f(-1); };

/** straight box girder from a to b, w wide (level) and h high */
export function beam(G, a, b, w, h, col = W, m = PAINT) {
  const d = [0, 1, 2].map(k => b[k] - a[k]), l = hypot(...d) || 1, t = d.map(v => v / l), up = abs(t[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const q = hypot(...u); u = u.map(v => v / q); const v = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
  const c = (p, i, j) => [0, 1, 2].map(k => p[k] + u[k] * i * w / 2 + v[k] * j * h / 2);
  for (const e of [-1, 1]) { poly(G, [c(a, e, -1), c(b, e, -1), c(b, e, 1), c(a, e, 1)], col, m, u.map(x => x * e)); poly(G, [c(a, -1, e), c(b, -1, e), c(b, 1, e), c(a, 1, e)], col, m, v.map(x => x * e)); const p = e < 0 ? a : b; poly(G, [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], col, m, t.map(x => x * e)); }
}

/** partly enclosed lifeboat of 14 m hanging in its davits; s = side, z = its middle */
export function lifeboat(G, s, z) {
  const x = s * 19.2, y = 15.65, l = 7;
  if (G.lod) { block(G, x, y, z, 4, 1.4, 13, W); block(G, x, y + 1.4, z, 3.6, 1.4, 12, ORANGE); return; }
  const nt = G.fine ? 18 : 10, T = Array.from({ length: nt + 1 }, (_, i) => -cos(i / nt * PI)), f = t => max(0, 1 - abs(t) ** 3) ** 0.62, sheer = t => 0.28 * t * t;
  // rows of half width and height from keel to roof; the cover is a little shorter than the hull
  const HULL = [[0.05, -0.12], [0.5, 0], [1.3, 0.2], [1.75, 0.55], [1.98, 1.02], [2.05, 1.3]], COVER = [[1.97, 1.34], [1.93, 1.72], [1.82, 2.1], [1.5, 2.46], [0.9, 2.7], [0, 2.78]];
  const at = (t, [w, h], q, cover) => { const k = cover ? 0.95 : 1, lift = h < 0.6 ? 0.55 * abs(t) ** 5 * (1 - h) : 0; return [x + q * w * f(t), y + h + sheer(t) * (h > 1 ? 1 : max(0, h)) + lift - (cover && h > 1.5 ? 0.5 * abs(t) ** 4 * (h - 1.5) : 0), z + t * l * k]; };
  for (const q of [1, -1]) {
    grid(G, HULL.map(r => T.map(t => at(t, r, q))), [W, PAINT], [x, y + 1.2, z]);
    grid(G, COVER.map(r => T.map(t => at(t, r, q, true))), [ORANGE, PAINT], [x, y + 1.3, z]);
    // rubbing strake and the step between hull and cover
    grid(G, [[2.05, 1.3], [2.12, 1.22], [2.12, 1.38], [1.96, 1.4]].map(r => T.map(t => at(t, r, q))), [DARK, RUBBER], [x, y + 1.3, z]);
    // windows: one sheet each, on the slope of the cover
    const n = 8; for (let k = 0; k < n; k++) { const a = -0.62 + k * 0.155, b = a + 0.115, p = (t, h) => { const w = 1.93 + (1.82 - 1.93) * (h - 1.72) / 0.38, o = at(t, [w + 0.025, h], q, true); return o; }; if (k === 3) { // side hatch
        poly(G, [p(a, 1.42), p(b, 1.42), p(b, 2.16), p(a, 2.16)], ORANGE.map(v => v * 0.8), PAINT, [q, 0.2, 0]); if (G.fine) block(G, x + q * 1.98 * f(a), y + 1.75, z + (a + 0.02) * l, 0.05, 0.2, 0.05, DARK, STEEL); continue; }
      poly(G, [p(a, 1.68), p(b, 1.68), p(b, 2.04), p(a, 2.04)], PANE, [0.07, 0], [q, 0.3, 0]); }
    if (G.fine) { // reflecting tape, grab line in loops
      for (const t of [-0.7, -0.35, 0.05, 0.4, 0.68]) { const p = (u, h) => { const o = at(u, [2.0, h], q); o[0] += q * 0.012; return o; }; poly(G, [p(t, 1.06), p(t + 0.045, 1.06), p(t + 0.045, 1.14), p(t, 1.14)], [0.75, 0.78, 0.8], STEEL, [q, 0, 0]); }
      const L = []; for (let i = 0; i <= 48; i++) { const t = -0.78 + 1.56 * i / 48, o = at(t, [2.1, 1.2 - 0.3 * abs(sin(i / 6 * PI))], q); L.push(o); } tube(G, L, 0.018, ROPE, DECK, 3);
    }
  }
  // steering cabin aft, hooks, rudder and propeller
  block(G, x, y + 2.6, z - 3.3, 1.35, 0.62, 1.5, ORANGE); for (const q of [1, -1]) poly(G, [[x + q * 0.69, y + 2.78, z - 3.9], [x + q * 0.69, y + 2.78, z - 2.7], [x + q * 0.69, y + 3.1, z - 2.7], [x + q * 0.69, y + 3.1, z - 3.9]], PANE, [0.07, 0], [q, 0, 0]);
  poly(G, [[x - 0.55, y + 2.8, z - 2.54], [x + 0.55, y + 2.8, z - 2.54], [x + 0.55, y + 3.1, z - 2.54], [x - 0.55, y + 3.1, z - 2.54]], PANE, [0.07, 0], [0, 0, 1]);
  if (G.fine) { block(G, x, y - 0.05, z - 6.75, 0.07, 0.8, 0.5, DARK, STEEL); lathe(G, [x, y + 0.2, z - 6.3], [[0.08, -0.12], [0.34, -0.04], [0.34, 0.04], [0.08, 0.12]], [0.5, 0.38, 0.16], STEEL, { axis: 'z', n: 8 }); for (const q of [1, -1]) tube(G, [[x + q * 0.9, y + 2.72, z - 2], [x + q * 0.9, y + 2.95, z - 1.8], [x + q * 0.9, y + 2.9, z + 3.6], [x + q * 0.9, y + 2.62, z + 3.8]], 0.022, W, STEEL, 4); }
  // davit: a post on the promenade, a beam under the cabins, a telescopic arm and two wires each
  for (const e of [-5, 5]) {
    const zz = z + e; block(G, s * 16.5, 13, zz, 0.5, 5.9, 0.4, W); block(G, s * 18.55, 18.45, zz, 4.3, 0.46, 0.42, W); beam(G, [s * 16.7, 15.7, zz], [s * 18.1, 18.4, zz], 0.24, 0.3); block(G, x, y + 2.6, zz, 0.34, 0.2, 0.34, DARK, STEEL);
    if (!G.fine) { block(G, x, y + 2.75, zz, 0.1, 0.3, 0.1, DARK, STEEL); continue; }
    beam(G, [s * 16.8, 14.6, zz + 0.32], [s * 17.7, 17.6, zz + 0.32], 0.1, 0.1, GR, STEEL); lathe(G, [x, 18.36, zz], [[0.3, -0.1], [0.24, -0.06], [0.24, 0.06], [0.3, 0.1]], DARK, STEEL, { axis: 'z', n: 10 }); for (const q of [-0.1, 0.1]) tube(G, [[x + q, y + 2.75, zz], [x + q, 18.36, zz]], 0.02, GR, STEEL, 3);
    lathe(G, [s * 16.45, 14.1, zz + 0.62], [[0.34, -0.28], [0.34, -0.24], [0.2, -0.24], [0.2, 0.24], [0.34, 0.24], [0.34, 0.28]], BLUE, STEEL, { axis: 'z', n: 10 }); block(G, s * 16.45, 13, zz + 0.62, 0.3, 1, 0.5, W); // winch
  }
}

/** funnel: raked casing with louvres, exhaust pipes, platform and rail */
export function funnel(G) {
  const [f0, f1, fw] = TOP.funnel, y = Y[15], nose = G.lod ? 1 : 0, R = (v, d, w) => plan({ lod: nose }, w, f0 - d, f1 - d * 1.35, 1.6, 2.6).map(([a, b]) => [a, v, b]);
  const S = [[Y[14], 0, fw], [y + 2.9, 0.6, fw], [y + 7, 1.6, fw * 0.96], [y + 11, 2.7, fw * 0.92], [y + 12.9, 3.3, fw * 0.89], [y + 13.05, 3.3, fw * 0.96], [y + 13.5, 3.45, fw * 0.96], [y + 13.65, 3.45, fw * 0.88], [y + 14.2, 3.9, fw * 0.86]], C = [W, W, W, W, W, BLUE, W, W];
  grid(G, S.map(q => R(...q)), j => [C[j], PAINT], q => [0, q[1], (f0 + f1) / 2 - 2], { loop: true }); poly(G, R(y + 13.5, 3.6, fw * 0.8), K, DECK, [0, 1, 0]);
  if (G.lod) { block(G, 0, y + 13.3, -60, 5, 2.8, 5, GR); return; }
  const TIP = [0.06, 0.06, 0.065];
  for (const [x, z, r, h] of [[-2.3, -62.6, 0.62, 3.4], [0, -62.9, 0.72, 3.8], [2.3, -62.6, 0.62, 3.4], [-2.3, -59, 0.62, 3.1], [0, -59.2, 0.72, 3.5], [2.3, -59, 0.62, 3.1], [-1.2, -56.4, 0.34, 2.4], [1.2, -56.4, 0.34, 2.4]]) {
    const n = G.fine ? 12 : 9; lathe(G, [x, y + 13.4, z], [[r, 0], [r, h - 0.9]], [0.6, 0.62, 0.64], STEEL, { n, ends: false }); lathe(G, [x, y + 13.4 + h - 0.9, z], [[r * 1.04, 0], [r * 1.04, 0.9], [r * 0.86, 0.9], [r * 0.84, 0.4]], TIP, [0.7, 0], { n, ends: false }); lathe(G, [x, y + 13.4 + h - 0.55, z], [[0.001, 0], [r * 0.85, 0.02]], [0.01, 0.01, 0.01], DECK, { n, ends: false });
    if (G.fine) for (const v of [0.5, 1.3]) lathe(G, [x, y + 13.4 + v, z], [[r * 1.1, 0], [r * 1.1, 0.09]], GR, STEEL, { n });
  }
  // louvred air intakes in the sides: a dark recess with slats, and doors of the engine casing below
  both(s => { const at = v => fw * (1 - 0.0055 * (v - y)); for (const [z, w] of [[-60.6, 5], [-54.4, 5]]) { const lo = y + 3.5, hi = y + 6.9, X = v => s * (at(v) + 0.03); poly(G, [[X(lo), lo, z - w / 2], [X(lo), lo, z + w / 2], [X(hi), hi, z + w / 2], [X(hi), hi, z - w / 2]], DARK, DECK, [s, 0, 0]); const n = G.fine ? 11 : 6; for (let k = 0; k < n; k++) { const v = lo + (hi - lo) * (k + 0.3) / n; block(G, s * (at(v) + 0.07), v, z, 0.16, (hi - lo) / n * 0.42, w - 0.1, SOFT); } for (const e of [-1, 1]) block(G, s * (at(lo) + 0.06), lo - 0.08, z + e * w / 2, 0.2, hi - lo + 0.2, 0.14, W); }
    if (G.fine) { tube(G, [[s * 1.1, y, f1 + 0.05], [s * 1.1, y + 13.3, f1 - 4.4]].map(([a, b, c]) => [a, b, c + 0.18]), 0.035, SOFT, STEEL, 4); } });
  if (G.fine) { for (let k = 0; k < 32; k++) { const t = (k + 0.5) / 32; tube(G, [[-1.1, y + 13.3 * t, f1 + 0.23 - 4.45 * t], [1.1, y + 13.3 * t, f1 + 0.23 - 4.45 * t]], 0.02, SOFT, STEEL, 3); } const P = R(y + 14.2, 3.9, fw * 0.84); rail(G, [...P, P[0]], 1.05, SOFT, { step: 1.6 }); both(s => { for (const z of [-63, -56, -51.5]) { block(G, s * 6, y + 13.1, z, 1, 0.12, 0.12, GR, STEEL); block(G, s * 6.4, y + 13.1, z, 0.35, 0.3, 0.5, DARK, STEEL); } }); }
}

/** mast over the front of deck 15: three legs, two platforms, radars, signal yard, whip aerials; satellite domes on their pedestals */
export function mast(G) {
  const y = Y[15];
  if (G.lod) { tube(G, [[0, y, 63], [0, y + 9, 61.5], [0, y + 14, 61]], 0.7, W, PAINT); block(G, 0, y + 7, 61.8, 7.5, 0.4, 1.6, W); }
  else {
    beam(G, [0, y, 63.2], [0, y + 11, 61.6], 0.9, 1.1); both(s => beam(G, [s * 0.45, y, 61.9], [s * 0.3, y + 11, 61.2], 0.28, 0.3)); lathe(G, [0, y + 11, 61.4], [[0.3, 0], [0.2, 2.6], [0.12, 4.2]], W, PAINT, { n: 8, sharp: false });
    for (const [h, w, l] of [[4.6, 5, 2.2], [7.2, 8, 1.9], [10.6, 5, 1.5]]) { block(G, 0, y + h, 61.9, w, 0.16, l, W); block(G, 0, y + h - 0.3, 61.9, w * 0.8, 0.3, 0.3, SOFT); if (G.fine) rail(G, [[-w / 2, y + h + 0.16, 61.9 - l / 2], [w / 2, y + h + 0.16, 61.9 - l / 2], [w / 2, y + h + 0.16, 61.9 + l / 2], [-w / 2, y + h + 0.16, 61.9 + l / 2], [-w / 2, y + h + 0.16, 61.9 - l / 2]], 0.95, W, { step: 1.2, bars: 2, r: 0.018 }); }
    radar(G, -2.8, y + 7.36, 62.1, 3.7); radar(G, 2.8, y + 7.36, 62.1, 2.6); radar(G, 0, y + 10.76, 62.4, 2); both(s => { dome(G, s * 1.9, y + 4.76, 62.2, 0.42); dome(G, s * 2.1, y + 10.76, 61.9, 0.3); tube(G, [[s * 3.7, y + 7.3, 61.4], [s * 3.7, y + 13.4, 61.2]], 0.03, W, STEEL, 3); tube(G, [[s * 2.3, y + 10.7, 61.6], [s * 2.3, y + 16.2, 61.4]], 0.028, W, STEEL, 3); lamp(G, s * 3.4, y + 7.3, 62.7, s > 0 ? RED : GREEN, 0.1); });
    tube(G, [[-3.2, y + 12.6, 61.4], [3.2, y + 12.6, 61.4]], 0.06, W, STEEL, 4); for (const h of [3.4, 9.2, 13.6, 15]) block(G, 0, y + h, 62.55 - h * 0.1, 0.34, 0.3, 0.34, [0.95, 0.95, 0.9], LAMP);
    if (G.fine) { for (let k = 0; k < 9; k++) both(s => tube(G, [[s * 3 * (1 - k * 0.09), y + 12.5, 61.4], [s * 3 * (1 - k * 0.09), y + 11.9 - 0.1 * k, 61.4]], 0.012, ROPE, DECK, 3)); for (let k = 0; k < 20; k++) block(G, 0, y + 0.4 + k * 0.5, 63.84 - k * 0.0727, 0.5, 0.05, 0.12, GR, STEEL); for (let k = 0; k < 6; k++) { const c = [[1, 0.1, 0.1], [0.95, 0.8, 0.1], [0.1, 0.25, 0.7], [0.95, 0.95, 0.95], [0.1, 0.5, 0.25], [0.9, 0.4, 0.1]][k]; poly(G, [[-2.4, y + 12.2 - k * 0.42, 61.4], [-2.4, y + 11.85 - k * 0.42, 61.4], [-2.4, y + 11.85 - k * 0.42, 60.9], [-2.4, y + 12.2 - k * 0.42, 60.9]], c, DECK, [1, 0, 0]); poly(G, [[-2.41, y + 12.2 - k * 0.42, 61.4], [-2.41, y + 11.85 - k * 0.42, 61.4], [-2.41, y + 11.85 - k * 0.42, 60.9], [-2.41, y + 12.2 - k * 0.42, 60.9]], c, DECK, [-1, 0, 0]); } }
  }
  for (const [x, z, r] of [[-13, 60, 1.7], [13, 60, 1.7], [-9.5, -70, 1.5], [9.5, -70, 1.5]]) { lathe(G, [x, y, z], [[r * 0.62, 0], [r * 0.62, 0.12], [r * 0.45, 0.16], [r * 0.45, r * 0.5]], SOFT, PAINT, { n: 12 }); lathe(G, [x, y, z], [[r * 0.45, r * 0.48], [r * 0.82, r * 0.7], [r, r * 1.05], [r, r * 1.5], [r * 0.86, r * 1.95], [r * 0.5, r * 2.3], [0.001, r * 2.45]], W, PAINT, { sharp: false, n: 14, ends: false }); if (G.fine) lathe(G, [x, y + r * 1.24, z], [[r * 1.008, 0], [r * 1.008, 0.05]], SOFT, PAINT, { n: 14, ends: false }); }
}

const hullAt = (s, y, z, d = 0.05) => [s * (halfAt(y, z) + d), y, z];
/** flat patch on the side of the hull: corners given as [ahead, up] */
const patch = (G, s, Q, col, m = PAINT, d = 0.05) => poly(G, Q.map(([z, y]) => hullAt(s, y, z, d)), col, m, [s, 0, 0.2]);
const circle = (G, s, z, y, r0, r1, col, d = 0.05, n = 16) => { for (let i = 0; i < n; i++) { const p = (r, k) => [z + r * cos(k / n * 2 * PI), y + r * sin(k / n * 2 * PI)]; patch(G, s, [p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)].filter((q, k) => r0 > 0 || k !== 3), col, PAINT, d); } };
// letters from strokes: [[u, v, u, v], ...] in a box 1 wide and 1 high
const STROKES = { K: [[0.12, 0, 0.12, 1], [0.88, 1, 0.2, 0.42], [0.36, 0.56, 0.9, 0]], O: null, '-': [[0.2, 0.48, 0.8, 0.48]], P: [[0.12, 0, 0.12, 1]] };
/** the name of the project's own ship on a surface; put(u, v) gives the place of a point `u` along and `v` up in metres */
export function lettering(G, text, size, put, col, out, m = PAINT) {
  const t = size * 0.17, w = size * 0.8; let u0 = 0;
  const bar = (a, b, c, d) => { const l = hypot(c - a, d - b) || 1, p = -(d - b) / l * t / 2, q = (c - a) / l * t / 2; poly(G, [put(a + p, b + q), put(c + p, d + q), put(c - p, d - q), put(a - p, b - q)], col, m, out); };
  const arc = (cx, cy, rx, ry, a0, a1, n) => { for (let i = 0; i < n; i++) { const e = (k, f) => { const a = a0 + (a1 - a0) * k / n; return put(cx + (rx + f) * cos(a), cy + (ry + f) * sin(a)); }; poly(G, [e(i, -t / 2), e(i, t / 2), e(i + 1, t / 2), e(i + 1, -t / 2)], col, m, out); } };
  for (const c of text) {
    if (c === 'O') arc(u0 + w * 0.5, size / 2, w * 0.4, size * 0.415, 0, 2 * PI, G.fine ? 24 : 14); else for (const [a, b, e, d] of STROKES[c]) bar(u0 + a * w, b * size, u0 + e * w, d * size);
    if (c === 'P') { bar(u0 + 0.12 * w, size * 0.915, u0 + 0.55 * w, size * 0.915); bar(u0 + 0.12 * w, size * 0.42, u0 + 0.55 * w, size * 0.42); arc(u0 + 0.55 * w, size * 0.6675, w * 0.28, size * 0.2475, -PI / 2, PI / 2, G.fine ? 12 : 7); }
    u0 += (c === '-' ? 0.95 : 1.12) * w;
  }
  return u0;
}
/** marks on the hull: name, thrusters, draught scales, anchors, belts, mooring ports */
export function hullMarks(G) {
  const NAVY = [0.03, 0.1, 0.3];
  both(s => {
    // name above the thruster signs, reading from left to right on both sides
    const size = 2.7, long = 2.16 * (4 * 1.12 + 0.95), z0 = 133; lettering(G, 'KO-OP', size, (u, v) => hullAt(s, 9.4 + v, s > 0 ? z0 - u : z0 - long + u, 0.06), NAVY, [s, 0, 0.4]);
    // belts of half-round steel along the straight side
    if (!G.lod) for (const [y, h] of [[2.2, 0.16], [6.25, 0.22]]) { const Z = [-150, -100, -50, 0, 60, 72, 84, 96]; grid(G, [[0, 0], [0.13, h * 0.25], [0.13, h * 0.75], [0, h]].map(([d, v]) => Z.map(z => hullAt(s, y + v, z, d + 0.005))), [y > 3 ? SOFT : NAVY, PAINT], q => [0, q[1], min(q[2], 60)]); }
    if (G.lod) return;
    // thruster signs at the bow and stern, bulb sign
    for (const z of [128, 122.4, 116.8]) { circle(G, s, z, 3.4, 0.62, 0.78, NAVY, 0.06, G.fine ? 20 : 12); for (const a of [0.785, 2.356]) { const c = cos(a) * 0.62, d = sin(a) * 0.62, p = 0.07 * sin(a), q = 0.07 * cos(a); patch(G, s, [[z - c - p, 3.4 - d + q], [z + c - p, 3.4 + d + q], [z + c + p, 3.4 + d - q], [z - c + p, 3.4 - d - q]], NAVY, PAINT, 0.06); } }
    // anchor in its pocket: a dark plate with a raised rim, shank, crown and flukes
    { const z = 151, y = 7.2, c = [0.13, 0.14, 0.15]; circle(G, s, z, y, 0, 1.75, [0.2, 0.22, 0.24], 0.03, 18); circle(G, s, z, y, 1.62, 1.86, SOFT, 0.1, 18); const P = (dz, dy, d) => hullAt(s, y + dy, z + dz, d);
      beam(G, P(0, 1.2, 0.2), P(0, -0.9, 0.3), 0.34, 0.34, c, STEEL); beam(G, P(-1.05, -0.85, 0.3), P(1.05, -0.85, 0.3), 0.5, 0.5, c, STEEL); for (const e of [-1, 1]) { beam(G, P(e * 0.95, -0.85, 0.32), P(e * 0.72, 0.62, 0.5), 0.16, 0.5, c, STEEL); } lathe(G, P(0, 1.35, 0.1), [[0.34, 0], [0.34, s * 0.2]], c, STEEL, { axis: 'x', n: 8 }); }
    // mooring ports of deck 4 at the bow and the stern: a dark opening with a rounded frame and rollers
    for (const [z, w, y] of [[137.5, 2.2, 10.6], [143.5, 2.2, 10.6], [-153.5, 2.6, 10.4], [-158.5, 2.6, 10.4], [-164, 2.6, 10.4]]) { const h = 1.3; patch(G, s, [[z - w / 2, y], [z + w / 2, y], [z + w / 2, y + h], [z - w / 2, y + h]], K, DECK, 0.04); for (const [a, b, c, d] of [[-w / 2 - 0.12, w / 2 + 0.12, -0.12, 0.06], [-w / 2 - 0.12, w / 2 + 0.12, h - 0.06, h + 0.12], [-w / 2 - 0.12, -w / 2 + 0.06, 0, h], [w / 2 - 0.06, w / 2 + 0.12, 0, h]]) patch(G, s, [[z + a, y + c], [z + b, y + c], [z + b, y + d], [z + a, y + d]], SOFT, PAINT, 0.1);
      if (G.fine) for (const e of [-0.6, 0, 0.6]) { const p = hullAt(s, y + 0.06, z + e * w * 0.5, 0.02); lathe(G, p, [[0.13, 0], [0.09, 0.08], [0.09, 0.55], [0.13, 0.62]], GR, STEEL, { n: 8 }); } }
    // shell doors for stores and fuel: outline of the closed plate and hinges
    for (const z of [18, -28, -112, -132]) { const w = 3.4, y = 3, h = 2.7, t = 0.05; for (const [a, b, c, d] of [[-w / 2, w / 2, 0, t], [-w / 2, w / 2, h - t, h], [-w / 2, -w / 2 + t, 0, h], [w / 2 - t, w / 2, 0, h]]) patch(G, s, [[z + a, y + c], [z + b, y + c], [z + b, y + d], [z + a, y + d]], GR, PAINT, 0.03); if (G.fine) for (const e of [-1.2, 1.2]) block(G, s * (HB + 0.05), y + h - 0.05, z + e, 0.12, 0.3, 0.34, SOFT); }
    if (G.fine) { // draught scales and scuppers
      for (const z of [146, 0, -146]) for (let k = 0; k < 16; k++) { const y = 0.2 + k * 0.2; patch(G, s, [[z, y], [z + (k % 5 ? 0.22 : 0.5), y], [z + (k % 5 ? 0.22 : 0.5), y + 0.08], [z, y + 0.08]], y < 2.2 ? W : NAVY, PAINT, 0.03); }
      for (let z = -140; z < 60; z += 14) { const p = hullAt(s, 12.3, z, 0); lathe(G, p, [[0.13, 0], [0.13, s * 0.16], [0.09, s * 0.16]], GR, STEEL, { axis: 'x', n: 6 }); }
    }
  });
  // stern: name, two mooring openings and the fuel hatch on the transom
  const zt = stern(8) - 0.05; lettering(G, 'KO-OP', 2.2, (u, v) => [4.77 - u, 8.6 + v, zt], NAVY, [0, 0, -1]);
  if (G.lod) return;
  both(s => { for (const x of [9.5, 14.5]) { const f = (a, b, c, d, col, m, e) => poly(G, [[s * x + a, c, zt - e], [s * x + b, c, zt - e], [s * x + b, d, zt - e], [s * x + a, d, zt - e]], col, m, [0, 0, -1]); f(-1.5, 1.5, 9.6, 11.1, K, DECK, 0); f(-1.62, 1.62, 9.48, 9.64, SOFT, PAINT, 0.05); f(-1.62, 1.62, 11.06, 11.22, SOFT, PAINT, 0.05); f(-1.62, -1.46, 9.48, 11.22, SOFT, PAINT, 0.05); f(1.46, 1.62, 9.48, 11.22, SOFT, PAINT, 0.05); if (G.fine) for (const e of [-0.7, 0.7]) lathe(G, [s * x + e, 9.64, zt], [[0.13, 0], [0.09, 0.08], [0.09, 0.55], [0.13, 0.62]], GR, STEEL, { n: 8 }); } });
  block(G, 0, 6.2, zt - 0.06, 39.6, 0.22, 0.24, SOFT);
}

/** foredeck: helicopter deck, windlasses with their chains, bollards, vents, bell mast */
export function foredeck(G) {
  const y = Y[5], n = G.fine ? 24 : 24;
  lathe(G, [0, y, 143], [[9.4, 0], [9.4, 0.75]], [0.14, 0.33, 0.27], DECK, { n: G.lod ? 8 : n }); if (G.lod) return;
  const disc = (r0, r1, h, col, k = 32) => { for (let i = 0; i < k; i++) { const p = (r, j) => [r * cos(j / k * 2 * PI), y + h, 143 + r * sin(j / k * 2 * PI)]; poly(G, [p(r0, i), p(r1, i), p(r1, i + 1), p(r0, i + 1)], col, DECK, [0, 1, 0]); } };
  disc(9.05, 9.25, 0.765, W); disc(5.1, 5.5, 0.765, [0.95, 0.75, 0.08]); for (const [x, z, w, l] of [[-1.3, 143, 0.6, 3.6], [1.3, 143, 0.6, 3.6], [0, 143, 2.1, 0.6]]) poly(G, [[x - w / 2, y + 0.768, z - l / 2], [x + w / 2, y + 0.768, z - l / 2], [x + w / 2, y + 0.768, z + l / 2], [x - w / 2, y + 0.768, z + l / 2]], W, DECK, [0, 1, 0]);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; block(G, 9.28 * cos(a), y + 0.75, 143 + 9.28 * sin(a), 0.14, 0.08, 0.14, [0.3, 0.9, 0.45], LAMP); if (G.fine) { const e = a + PI / 16, u = [cos(e), sin(e)]; beam(G, [9.4 * u[0], y + 0.68, 143 + 9.4 * u[1]], [10.5 * u[0], y + 0.86, 143 + 10.5 * u[1]], 0.07, 0.07, GR, STEEL); } }
  both(s => {
    const x = s * 3.2; block(G, x, y, 158, 3, 0.35, 1.7, GR); lathe(G, [x, y + 0.95, 158], [[0.95, -1.05], [0.95, -0.9], [0.5, -0.86], [0.5, 0.86], [0.95, 0.9], [0.95, 1.05]], BLUE, STEEL, { axis: 'x', n: 14 }); block(G, x - s * 1.4, y + 0.35, 158, 0.5, 1.15, 1.2, BLUE, STEEL); block(G, x + s * 1.35, y + 0.35, 158, 0.25, 1, 0.7, BLUE, STEEL);
    lathe(G, [x, y + 0.95, 158], [[0.62, -0.8], [0.62, 0.8]], ROPE, DECK, { axis: 'x', n: 12, ends: false }); lathe(G, [s * 1.1, y + 0.95, 158], [[0.42, -0.3], [0.3, -0.1], [0.3, 0.1], [0.42, 0.3]], GR, STEEL, { axis: 'x', n: 10 });
    if (G.fine) for (let k = 0; k < 14; k++) { const z = 158.8 + k * 0.42; lathe(G, [s * 3.6, y + 0.07, z], [[0.11, -0.16], [0.11, 0.16]], DARK, STEEL, { axis: k % 2 ? 'z' : 'x', n: 5 }); } lathe(G, [s * 3.6, y, 164.9], [[0.6, 0], [0.5, 0.3], [0.32, 0.3]], GR, STEEL, { n: 10 });
    bollard(G, s * 7.5, y, 154, 2.2); bollard(G, s * 5, y, 164, 2.2);
    for (const [a, z] of [[6.1, 156.6], [9.2, 150.8]]) { lathe(G, [s * a, y, z], [[0.22, 0], [0.22, 0.8], [0.42, 0.86], [0.42, 1.1], [0.2, 1.24]], W, PAINT, { n: 10 }); } // mushroom vents
  });
  tube(G, [[0, y, 168], [0, y + 7.4, 167.6]], 0.12, W, STEEL, 6); block(G, 0, y + 7.2, 167.6, 0.3, 0.36, 0.3, [0.95, 0.95, 0.9], LAMP); if (G.fine) { tube(G, [[-0.9, y + 5, 167.72], [0.9, y + 5, 167.72]], 0.04, W, STEEL, 4); lathe(G, [0, y + 3.2, 167.2], [[0.26, 0], [0.2, 0.14], [0.16, 0.3], [0.05, 0.38]], [0.72, 0.52, 0.18], STEEL, { n: 10 }); for (let k = 0; k < 14; k++) block(G, 0, y + 0.5 + k * 0.32, 168.14 - k * 0.017, 0.36, 0.04, 0.06, GR, STEEL); }
}

/** plant on the roofs nobody walks on, and searchlights and aerials over the bridge */
export function roofs(G) {
  if (G.lod) return; const y = Y[15] + 3;
  const unit = (x, z, w = 2, l = 1.6, h = 1.1, yy = y) => { block(G, x, yy, z, w, 0.12, l, GR, STEEL); block(G, x, yy + 0.12, z, w * 0.96, h, l * 0.94, [0.74, 0.77, 0.79]); lathe(G, [x, yy + 0.12 + h, z], [[0.52, 0], [0.52, 0.12], [0.44, 0.12]], DARK, STEEL, { n: 10 }); if (G.fine) { for (let k = 0; k < 5; k++) both(s => block(G, x, yy + 0.3 + k * h * 0.16, z + s * l * 0.475, w * 0.8, 0.05, 0.05, DARK, STEEL)); lathe(G, [x, yy + 0.13 + h, z], [[0.001, 0], [0.42, 0.02]], [0.05, 0.05, 0.05], DECK, { n: 10, ends: false }); } };
  for (const c of CORES) { both(s => { unit(s * 5.4, c + 1.2); unit(s * 5.4, c + 3.4); lathe(G, [s * 2.6, y, c + 5.6], [[0.25, 0], [0.25, 0.7], [0.5, 0.76], [0.5, 1.02], [0.24, 1.15]], W, PAINT, { n: 10 }); }); block(G, 0, y, c - 1.6, 5.4, 1.5, 3.4, W); if (G.fine) for (const e of [-1.6, 0, 1.6]) block(G, e, y + 0.4, c + 0.13, 1.2, 0.8, 0.06, DARK, DECK); }
  const [c0, c1] = TOP.court; for (let z = c0 + 5; z < c1 - 2; z += 6) { block(G, 0, Y[15] + 8.72, z, 1.7, 0.6, 2.6, [0.74, 0.77, 0.79]); if (G.fine) both(s => block(G, s * 0.88, Y[15] + 8.9, z, 0.05, 0.3, 2.2, DARK, DECK)); }
  if (G.fine) both(s => { for (let z = c0; z <= c1; z += 5) beam(G, [s * TOP.court[2], Y[15] + 7.78, z], [0, Y[15] + 8.98, z], 0.16, 0.14, SOFT); });
}
