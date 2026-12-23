// Andong Seokbinggo: grassed ice house, long axis north to south, door at the
// north end turned to the side, three capped vents along the crest.
import { createLeveled, addBox, addPolyFrustum, surface, edge, mulberry32 } from '../leveled-kit.mjs';
import { C, place, masonry, tone, steps, strip } from './hanok.mjs';

export const SPEC = { a: 6.9, c: 10.4, h: 4.9 };
export function seokbinggo() {
  const L = createLeveled({ matte: { rough: .92, metal: 0 }, seed: 5 }), { b, d } = L, { a: A, c: B, h: H } = SPEC, rng = mulberry32(21);
  const G = 0x7f8d58, GR = 0x9f988b;
  // Mound: long rounded ridge, fuller on the shoulders than a plain dome.
  const y = (x, z) => { const r = (Math.abs(x / A / .985) ** 2.4 + Math.abs(z / B / .985) ** 2.4) ** (1 / 2.4); return H * Math.max(0, 1 - r ** 2.5) ** .66; };
  const hue = (x, z) => tone(G, .9 + .09 * Math.sin(x * 1.7 + z * .9) + .07 * Math.sin(z * 2.3 - x) + .05 * Math.sin(x * 5 + z * 4));
  const pt = (u, v) => { const t = -u * Math.PI * 2, r = Math.sin(v * Math.PI / 2) , x = Math.cos(t), z = Math.sin(t), k = 1 / (Math.abs(x) ** 2.4 + Math.abs(z) ** 2.4) ** (1 / 2.4); return [x * k * r * A * .985, z * k * r * B * .985]; };
  surface(b, (u, v) => { const [x, z] = pt(u, 1 - v); return [x, .55 + y(x, z), z]; }, 40, 11, (u, v) => hue(...pt(u, 1 - v)));
  // Kerb of field stones; earth skirt below for the slope.
  const N = 40, ring = k => { const [x, z] = pt(k / N, 1); return [x * 1.02, z * 1.02]; };
  for (let k = 0; k < N; k++) { const p = ring(k), q = ring(k + 1), e = edge(p, q, -1);
    b.pushQuad(0, [p[0] * 1.1, -6, p[1] * 1.08], [q[0] * 1.1, -6, q[1] * 1.08], [q[0], 0, q[1]], [p[0], 0, p[1]], tone(G, .82));
    masonry(b, e, { y0: -.35, y1: .62, course: .48, len: .7, hex: GR, seed: 60 + k, o: .04, vary: .18 });
    b.pushQuad(0, [p[0], .62, p[1]], [q[0], .62, q[1]], [q[0] * .93, .6, q[1] * .93], [p[0] * .93, .6, p[1] * .93], tone(GR, .95)); }
  // Short grass in clumps, close range.
  for (let i = 0; i < 150; i++) { const [x, z] = pt(rng(), Math.sqrt(rng()) * .95), v = .55 + y(x, z), c = tone(G, .82 + rng() * .3);
    for (let k = 0; k < 5; k++) { const a = rng() * 6.28, r = .1 + rng() * .12, h = .05 + rng() * .06; d.pushTri(0, [x + Math.cos(a) * r, v - .06, z + Math.sin(a) * r], [x + Math.cos(a + .5) * r, v - .06, z + Math.sin(a + .5) * r], [x + Math.cos(a + .2) * r * 1.5, v + h, z + Math.sin(a + .2) * r * 1.5], c, [0, 1, 0]); } }
  // Vents: squared stone shafts with a flat cap.
  for (const z of [-4.6, .1, 4.8]) { const t = .55 + y(0, z); addBox(b, -.95, .95, t - .6, t + .1, z - .85, z + .85, tone(GR, .92));
    for (const s of [-1, 1]) { addBox(b, s * .56 - .16, s * .56 + .16, t + .1, t + .78, z - .6, z + .6, GR); addBox(b, -.4, .4, t + .1, t + .78, z + s * .5 - .1, z + s * .5 + .1, tone(GR, s > 0 ? .5 : 1.02)); }
    addBox(b, -1.05, 1.05, t + .78, t + 1.02, z - .92, z + .92, tone(GR, 1.06), 0, { bottom: true }); for (const s of [-1, 1]) d.pushQuad(0, [-.3, t + .28, z + s * .605], [.3, t + .28, z + s * .605], [.3, t + .66, z + s * .605], [-.3, t + .66, z + s * .605], 0x2e2c29, [0, 0, s]); }
  // Door porch on the west side of the north end.
  place(L, { x: -5.6, z: -7, ry: -Math.PI / 2 }, L => {
    const { b, d } = L, f = -1.1, w = 1.0, t = 1.15, front = 2.2;
    for (const s of [-1, 1]) {
      const e = edge([s * w, front], [s * w, -.6], s), o = edge([s * 3.1, front + .5], [s * w, front], s);
      masonry(b, e, { y0: f - .4, y1: t + .5, course: .42, len: .8, hex: GR, seed: 80 + s });
      const wing = edge([s * w, front], [s * 3.6, front - .35], -s); masonry(b, wing, { y0: f - 2, y1: t + .45, course: .42, len: .85, hex: GR, seed: 84 + s, vary: .16 }); wing.bar(b, -.1, wing.len, t + .45, t + .66, -.7, .1, tone(GR, 1.04));
      addBox(b, s * w - .22, s * w + .22, f - .4, t, front - .1, front + .3, tone(GR, 1.05));
    }
    addBox(b, -1.75, 1.75, t, t + .48, front - .35, front + .42, tone(GR, 1.08), 0, { bottom: true });
    for (const s of [-1, 1]) addBox(b, s * 1.1, s * 3.5, f - 2, t + .5, -2, front - .5, tone(G, .85));
    addBox(b, -3.5, 3.5, t + .48, t + .6, -2.4, front - .5, tone(G, .95));
    addBox(b, -w, w, f - .4, f, -1, front + 1, tone(GR, .85));
    b.pushQuad(0, [-w, f, -.2], [w, f, -.2], [w, t, -.2], [-w, t, -.2], 0x23221f, [0, 0, 1]);
    // Iron grille and gate frame.
    for (const y0 of [f + .06, .05, t - .1]) addBox(b, -w + .2, w - .2, y0, y0 + .07, front - .02, front + .06, 0x45433f);
    for (let i = 0; i <= 10; i++) { const x = -w + .22 + i * (2 * w - .44) / 10; addBox(i % 5 ? d : b, x - .02, x + .02, f, t, front, front + .04, 0x45433f); }
    steps(b, -1.3, 1.3, front + .45, front + 2.1, f - .9, f, 4, tone(GR, .96));
  });
  // Low stone sign base with a blank panel by the path.
  addBox(b, -9.6, -9.2, -4, .7, -3.4, -1.9, GR); b.pushQuad(0, [-9.75, .72, -3.45], [-9.75, .72, -1.85], [-9.15, 1.15, -1.85], [-9.15, 1.15, -3.45], 0x5c4a3a); d.pushQuad(0, [-9.7, .765, -3.38], [-9.7, .765, -1.92], [-9.2, 1.12, -1.92], [-9.2, 1.12, -3.38], 0xd2cdc0);
  return { L };
}
