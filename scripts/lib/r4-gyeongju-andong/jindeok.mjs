// Tomb of Queen Jindeok, Hyeongok. Published (encykorea E0032856): round mound 14.4 m across and
// 4 m high, slab wall held by struts with the twelve animal guards, long cap stones, paving round
// it, stone railing almost all lost, front terrace and steps rebuilt recently. Estimated: slab
// count, size of the terrace, steps, table and marker stone. Ground heights: terrain model.
import { altar, block, both, groundOf, guardStones, kit, postRing, ring, shades, turfMound } from './stone.mjs';
import { addBox } from '../leveled-kit.mjs';

const BASE = 86; // terrain height of y = 0
export const ground = groundOf({ x0: -24, z0: -24, step: 6, lift: BASE, rows: [[85.1, 85.9, 86.6, 86.9, 86.9, 86.6, 86.2, 85.7, 85], [84.6, 85.5, 86.3, 86.6, 86.6, 86.3, 85.9, 85.5, 84.8], [84.2, 85, 85.7, 86.1, 86.1, 85.8, 85.5, 85.2, 84.6], [83.7, 84.6, 85.1, 85.4, 85.4, 85.4, 85.1, 84.8, 84.2], [83.1, 83.9, 84.5, 84.8, 85, 85, 84.8, 84.4, 83.9], [82.4, 83.3, 84, 84.4, 84.6, 84.6, 84.4, 84, 83.5], [81.8, 82.6, 83.4, 83.9, 84.1, 84.1, 83.9, 83.6, 83.1], [81.3, 82.1, 82.8, 83.3, 83.4, 83.4, 83.3, 83, 82.6], [80.9, 81.7, 82.2, 82.5, 82.7, 82.7, 82.6, 82.5, 82.1]] });
export const T = { x: 7.6, z: 13.2, step: 1.5 }; // half width and front line of the terrace

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 11 }), S = shades(47), { b, d } = L, R = 7;
  const top = guardStones(L, { r: R, h: .92, bays: 24, zodiacEvery: 2, seed: 15 });
  turfMound(b, R - .1, top - .04, 4 - top, { nu: 40, nv: 8, pow: 2.1, seed: 8 });
  ring(b, R + .3, 8.8, -.6, .1, 32, () => S.vary(S.pick([0xa39c8d, 0x99917f, 0xaca595]), .03), { inner: false });
  // Joints of the paving.
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), w = .012; d.pushQuad(0, [c * 7.45 - s * w, .106, s * 7.45 + c * w], [c * 8.8 - s * w, .106, s * 8.8 + c * w], [c * 8.8 + s * w, .106, s * 8.8 - c * w], [c * 7.45 + s * w, .106, s * 7.45 - c * w], 0x756e60, [0, 1, 0]); }
  // Three posts are all that is left of the railing.
  postRing(L, { r: 9.3, n: 15, h: 1.05, y: 0, gap: i => ![6, 9, 12].includes(i), seed: 4, w: .24 });
  // Grass bank round the paving, kept inside the walls where the terrace is.
  const rim = a => { const c = Math.cos(a), s = Math.sin(a); let r = 14; if (s > 0) { r = Math.min(r, (T.z - .5) / s); const q = (T.x - .4) / Math.abs(c); if (q * s > 5) r = Math.min(r, q); } const x = c * r, z = s * r; return [x, z > 5 && Math.abs(x) < T.x - .3 ? -.2 : ground(x, z) - .35, z]; };
  for (let i = 0; i < 48; i++) { const [a, e] = [i, i + 1].map(v => v / 48 * Math.PI * 2), P = t => [Math.cos(t) * 8.7, .03, Math.sin(t) * 8.7]; b.pushQuad(0, P(a), P(e), rim(e), rim(a), S.vary(0x85845b, .012), [0, 1, 0]); }
  // Level front terrace behind a dry stone wall.
  const G = 0x87865d; b.pushQuad(0, [-T.x, -.02, 3], [T.x, -.02, 3], [T.x, -.02, T.z], [-T.x, -.02, T.z], G, [0, 1, 0]);
  const run = (x0, z0, x1, z1, ry) => {
    const len = Math.hypot(x1 - x0, z1 - z0), P = q => both(L, { x: x0, z: z0, ry }), W = P().b, D = P().d, u = [(x1 - x0) / len, (z1 - z0) / len];
    for (let r = 0, y = -.44; r < 6; r++, y -= .42) for (let s = 0; s < len - .05;) {
      const w = Math.min(len - s, .75 + S.r() * .55), e = len - s - w < .35 ? len - s : w, m = s + e / 2, g = ground(x0 + u[0] * m, z0 + u[1] * m);
      if (y + .42 > g - .25) (r % 2 ? W : W).pushQuad(0, [s, y, .02], [s + e, y, .02], [s + e, y + .42, .02 + 0], [s, y + .42, .02], S.vary(S.pick([0x9a9384, 0x8b8475, 0xa59e8e, 0x938b7a]), .05), [0, 0, 1]);
      if (y + .42 > g) D.pushQuad(0, [s - .015, y, .03], [s + .015, y, .03], [s + .015, y + .42, .03], [s - .015, y + .42, .03], 0x5f594d, [0, 0, 1]);
      s += e;
    }
    for (let r = 1, y = -.44; r < 6; r++, y -= .42) D.pushQuad(0, [0, y - .015, .03], [len, y - .015, .03], [len, y + .015, .03], [0, y + .015, .03], 0x5f594d, [0, 0, 1]);
    for (let i = 0, n = Math.round(len / 1.3); i < n; i++) addBox(W, len * i / n + .01, len * (i + 1) / n - .01, -.05, .12, -.42, .1, S.stone());
  };
  run(-T.x, T.z, -T.step, T.z, 0); run(T.step, T.z, T.x, T.z, 0);
  run(T.x, T.z, T.x, 5.4, Math.PI / 2); run(-T.x, 5.4, -T.x, T.z, -Math.PI / 2);
  // Granite steps between low side stones.
  const low = ground(0, 17) - .1, n = 13, run1 = .34;
  for (let i = 0; i < n; i++) { const y = .04 + (low - .04) * (i + 1) / n; addBox(b, -T.step + .3, T.step - .3, y - .7, y, T.z - .25 + i * run1, T.z - .25 + (i + 1) * run1 + .04, i % 2 ? 0xb1ab9d : 0xa9a394); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = T.z - .3 + i * 1.15, y = .3 + (low - .04) * i / 4; addBox(b, s * T.step - .16, s * T.step + .16, y - 1.6, y, a, a + 1.17, S.stone()); }
  altar(both(L, { y: -.02 }), 0, 9.7, 0, S);
  block(b, 0, -.4, 11.25, .5, .72, .46, S.stone());
  // Marker stone and the low information board.
  const M = both(L, { x: 4.4, y: 0, z: 10.4 });
  block(M.b, 0, -.5, 0, 1, .72, .6, S.stone()); block(M.b, 0, .22, 0, .5, 1.3, .22, 0xa9a292);
  for (let i = 0; i < 6; i++) M.d.pushQuad(0, [-.07, 1.38 - i * .19, .116], [.07, 1.38 - i * .19, .116], [.07, 1.26 - i * .19, .116], [-.07, 1.26 - i * .19, .116], 0x6c675d, [0, 0, 1]);
  const y = ground(-4.6, 17.5), N = both(L, { x: -4.6, y, z: 17.5 });
  for (const s of [-1, 1]) addBox(N.b, s * .8 - .05, s * .8 + .05, -.6, 1.05, -.05, .05, 0x5d5348);
  N.b.pushQuad(0, [-.95, .82, .3], [.95, .82, .3], [.95, 1.25, -.2], [-.95, 1.25, -.2], 0x4c4a45, [0, .76, .65]);
  N.d.pushQuad(0, [-.86, .86, .28], [.86, .86, .28], [.86, 1.23, -.15], [-.86, 1.23, -.15], 0xc9c5b8, [0, .76, .65]);
  for (let i = 0; i < 5; i++) { const t = .15 + i * .15; N.d.pushQuad(0, [-.75, .86 + .37 * t + .008, .29 - .43 * t], [.1 + (i % 3) * .2, .86 + .37 * t + .008, .29 - .43 * t], [.1 + (i % 3) * .2, .88 + .37 * t + .008, .27 - .43 * t], [-.75, .88 + .37 * t + .008, .27 - .43 * t], 0x6e6a60, [0, .76, .65]); }
  return L;
}
