// Juheulgwan, first gate of Mungyeong Saejae: arch 3.4 m wide, 3.6 m high and
// 5.4 m long, three by two bay pavilion, side doors, walls stepping up the valley sides.
import { createLeveled, addBox, addPolyFrustum, mulberry32, edge, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, tone, masonry, balustrade, strip, steps } from './hanok.mjs';

export const SPEC = { ry: .43 }, TOP = 5;
// x0, x1, wall-walk height, face foot. Heights follow the terrain samples.
export const WALLS = [[-46, -37, 2, -5], [-37, -27, 2.2, -5], [-27, -18, 2.9, -4.5], [-18, -11, 3.7, -4], [-11, -7.4, 4.4, -3], [7.4, 13, 5, -2], [13, 20, 5.9, -1], [20, 28, 7, 0], [28, 36, 8, 1], [36, 44, 9.4, 1.5]];
const GRAN = 0x979083;

/** Stone face at z with an arched opening. face = 1 south, -1 north. */
function archFace(b, x0, x1, y0, y1, z, face, { cx, w, h, course = .55, seed = 1, len = 1.1 }) {
  const rng = mulberry32(seed), rows = Math.round((y1 - y0) / course), k = (y1 - y0) / rows, spring = h - w;
  const half = y => y <= spring ? w : y >= h ? 0 : Math.sqrt(w * w - (y - spring) ** 2);
  const q = (a, e, a1, e1, u, v, o, c) => b.pushQuad(0, [a, u, z + o * face], [e, u, z + o * face], [e1, v, z + o * face], [a1, v, z + o * face], c, [0, 0, face]);
  for (let r = 0; r < rows; r++) {
    const u = y0 + r * k, v = u + k, g = half(u), t = half(v), m = Math.max(g, t) + (g || t ? .22 : 0);
    if (g || t) { q(x0, cx - g, x0, cx - t, u, v, 0, C.joint); q(cx + g, x1, cx + t, x1, u, v, 0, C.joint); } else q(x0, x1, x0, x1, u, v, 0, C.joint);
    for (const [a, e] of m ? [[x0, cx - m], [cx + m, x1]] : [[x0, x1]]) for (let s = a; s < e - .02;) { let n = Math.min(e, s + len * (.65 + rng() * .8)); if (e - n < len * .4) n = e;
      q(s + .025, n - .025, s + .025, n - .025, u + .025, v - .025, .02 + rng() * .03, tone(GRAN, .87 + rng() * .26)); s = n; }
  }
  // Voussoirs.
  const n = 13, D = .55, cap = (r, a) => [cx + Math.cos(a) * r, spring + Math.sin(a) * r];
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n + .012, e = Math.PI * (i + 1) / n - .012, o = z + .1 * face, P = ([x, y]) => [x, y, o]; b.pushQuad(0, P(cap(w - .02, a)), P(cap(w - .02, e)), P(cap(w + D, e)), P(cap(w + D, a)), tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.pushQuad(0, [cx + s * (w - .02), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * i / 3 + .02, z + .1 * face], [cx + s * (w + D + (i % 2) * .3), spring * (i + 1) / 3 - .02, z + .1 * face], [cx + s * (w - .02), spring * (i + 1) / 3 - .02, z + .1 * face], tone(0xb1aa9d, .94 + rng() * .12), [0, 0, face]);
}
function tunnel(b, cx, w, h, z0, z1, foot = 0) {
  const sp = h - w, pts = [[cx - w, foot], [cx - w, sp]]; for (let i = 1; i < 10; i++) { const a = Math.PI * (1 - i / 10); pts.push([cx + Math.cos(a) * w, sp + Math.sin(a) * w]); } pts.push([cx + w, sp], [cx + w, foot]);
  const n = 6; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const [p, q] = [pts[i], pts[i + 1]], a = z0 + (z1 - z0) * k / n, e = z0 + (z1 - z0) * (k + 1) / n; b.pushQuad(0, [...p, a], [...p, e], [...q, e], [...q, a], tone(0x8f887c, .9 + ((i * 5 + k * 3) % 7) * .03)); }
}

export function juheulgwan() {
  const L = createLeveled({ matte: { rough: .85, metal: 0 }, emissive: [1, .78, .45], seed: 6 });
  const RED = 0x7a4335, GREEN = 0x587467;
  place(L, SPEC, L => {
    const { b, d } = L, Z = 2.7;
    // Gate block with the arch.
    for (const f of [1, -1]) archFace(b, -7.4, 7.4, 0, TOP, f * Z, f, { cx: 0, w: 1.7, h: 3.6, seed: 9 + f });
    for (const s of [-1, 1]) { b.pushQuad(0, [s * 7.4, -4, -Z], [s * 7.4, -4, Z], [s * 7.4, TOP, Z], [s * 7.4, TOP, -Z], tone(GRAN, .8)); for (const f of [-1, 1]) b.pushQuad(0, [s * 1.7, -4, f * Z], [s * 7.4, -4, f * Z], [s * 7.4, 0, f * Z], [s * 1.7, 0, f * Z], tone(GRAN, .85)); }
    tunnel(b, 0, 1.7, 3.6, -Z, Z, -1);
    addBox(b, -1.75, 1.75, -1.5, .06, -Z - 1.6, Z + 1.6, 0x9a9387);
    for (let i = 0; i < 6; i++) d.pushQuad(0, [-1.7, .068, -3.9 + i * 1.4], [-1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.85 + i * 1.4], [1.7, .068, -3.9 + i * 1.4], C.joint);
    // Plank doors, iron studded, folded back against the passage.
    for (const s of [-1, 1]) { const x = s * 1.6; addBox(b, x - .06, x + .06, .08, 2.6, -.4, 1.35, 0x4e4238); for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) { const y = .3 + i * .34, z = -.25 + k * .36; d.pushQuad(0, [x - s * .075, y, z], [x - s * .075, y + .1, z + .05], [x - s * .075, y, z + .1], [x - s * .075, y - .1, z + .05], 0x77716a); } }
    addBox(b, -7.6, 7.6, TOP, TOP + .2, -Z - .12, Z + .12, 0xaaa396);
    // Pavilion.
    const y = TOP + .2, xs = [-4.2, -1.45, 1.45, 4.2], zs = [-2.05, 0, 2.05], wt = y + 2.75;
    body(L, { xs, zs, y0: y, y1: wt, r: .19, wood: RED, round: 8, head: .34, base: .16, sides: { front: 'plank', back: 'plank', left: 'plank', right: 'plank' }, opt: { wood: 0x6a7a6c } });
    // Wing brackets on the columns.
    for (const x of [...xs, -2.85, 0, 2.85]) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) addBox(d, x - .1, x + .1, wt + k * .17, wt + .15 + k * .17, s * 2.05 - .1 - .22 * (k + 1), s * 2.05 + .1 + .22 * (k + 1), k ? 0x9a5a44 : GREEN, 0, { bottom: true });
    addBox(b, -4.35, 4.35, wt, wt + .36, -2.2, 2.2, 0xa88f6c);
    for (const s of [-1, 1]) addBox(b, -4.5, 4.5, wt - .02, wt + .1, s * 2.08 - .13, s * 2.08 + .13, GREEN);
    giwaRoof(L, { X: 6.15, Z: 4.1, y: wt + .1, h: 2.7, g: .46, lift: .5, wx: 4.2, wz: 2.05, nu: 8, gap: .5, rafters: .46, soffit: 0x7d9184, rafter: 0x8a4d3c, gable: 0x8d5243, lime: true, ornament: .35 });
    addBox(b, -1.1, 1.1, wt - .5, wt + .2, 2.28, 2.38, 0x2b2a28); d.pushQuad(0, [-1, wt - .42, 2.39], [1, wt - .42, 2.39], [1, wt + .12, 2.39], [-1, wt + .12, 2.39], 0xc9c0aa);
    addBox(b, -.13, .13, 3.28, 3.58, -.12, .12, 0xf0d7a0, GLOW, { bottom: true });
    // Side doors standing on the wall walk beside the pavilion.
    for (const s of [-1, 1]) {
      const x = s * 6.75, t = TOP + .2;
      for (const z of [-.95, .95]) addBox(b, x - .1, x + .1, t, t + 2.1, z - .1, z + .1, RED);
      addBox(b, x - .05, x + .05, t + .1, t + 1.95, -.85, .85, 0x66766a); addBox(b, x - .12, x + .12, t + 1.95, t + 2.15, -1.2, 1.2, RED);
      place(L, { x, y: t + 2.2, ry: Math.PI / 2 }, L => giwaRoof(L, { X: 1.5, Z: .75, y: 0, h: .62, kind: 'matbae', lift: .08, ridgeLift: .05, wx: 1, wz: .1, nu: 2, gap: .3, rafters: 0, ridgeH: .18, ridgeW: .2, ornament: 0, soffit: 0x6d5540 }));
      for (const f of [-1, 1]) addBox(b, x - .2, x + .2, t, t + 1.35, f * 1.75 - .8, f * 1.75 + .75, tone(GRAN, .95));
    }
    // Walls with parapet.
    const T = 1.7;
    WALLS.forEach(([x0, x1, top, foot], i) => {
      const water = i === 1;
      for (const f of [1, -1]) {
        if (water) archFace(b, x0, x1, -4.9, top, f * T, f, { cx: -32, w: 1.5, h: -.4, seed: 40 + f, course: .6 });
        else masonry(b, edge([x0, f * T], [x1, f * T], -f), { y0: foot, y1: top, course: .62, len: 1.25, hex: GRAN, seed: 50 + i * 2 + f });
      }
      if (water) tunnel(b, -32, 1.5, -.4, -T, T, -5);
      for (const [x, k] of [[x0, i - 1], [x1, i + 1]]) if (!WALLS[k] || WALLS[k][2] < top || WALLS[k][0] > x + 1 || WALLS[k][1] < x - 1) b.pushQuad(0, [x, foot, -T], [x, foot, T], [x, top, T], [x, top, -T], tone(GRAN, .86));
      b.pushQuad(0, [x0, top + .01, -T], [x0, top + .01, T], [x1, top + .01, T], [x1, top + .01, -T], 0x9c9483, [0, 1, 0]);
      const n = Math.max(1, Math.round((x1 - x0) / 2.4)), w = (x1 - x0) / n;
      for (let k = 0; k < n; k++) { const a = x0 + k * w + .1, e = x0 + (k + 1) * w - .1; addBox(b, a, e, top, top + 1.05, T - .5, T - .04, tone(0xaca597, .94 + (k * 3 % 4) * .04)); addBox(b, a - .05, e + .05, top + 1.05, top + 1.2, T - .6, T + .06, 0x857f75, 0, { bottom: true });
        for (const [u, v] of [[.25, .45], [.5, .3], [.75, .45]]) for (const [z, f] of [[T - .025, 1], [T - .515, -1]]) { const x = a + (e - a) * u; d.pushQuad(0, [x - .09, top + v, z], [x + .09, top + v, z], [x + .09, top + v + .22, z], [x - .09, top + v + .22, z], 0x35322e, [0, 0, f]); } }
    });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = s * (4.9 + k * 0), z = Z; if (k) continue; addBox(b, Math.min(a, s * 7.4), Math.max(a, s * 7.4), TOP + .2, TOP + 1.2, z - .45, z, 0xaca597); }
    // Stone stair to the wall walk, inside the west wall.
    const n = 13; for (let i = 0; i < n; i++) addBox(b, -17.5 + i * .5, -11.2, -3.5, -.9 + (i + 1) * (4.4 + .9) / n, -3.5, -1.7, tone(GRAN, i % 2 ? .95 : 1.05));
  });
  return { L };
}
