// Andong Seokbinggo: grassed ice house, long axis north to south, door at the
// north end turned to the side, three capped vents along the crest.
import { createLeveled, addBox, surface, edge, mulberry32 } from '../leveled-kit.mjs';
import { place, masonry, tone } from './hanok.mjs';
import { boulders, face } from '../r8-andong/parts.mjs';

export const SPEC = { a: 6.9, c: 10.4, h: 4.9 };
// Turned so that the long axis leans a little east of north, as in the aerial view.
export const RY = -0.21;
export function seokbinggo() {
  const L = createLeveled({ matte: { rough: .92, metal: 0 }, seed: 5 }), { b, d } = L, { a: A, c: B, h: H } = SPEC, rng = mulberry32(21);
  const G = 0x8c885a, GR = 0x9f988b;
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
  // Door porch on the west side of the north end, after a visitor photo: a passage that opens outward
  // between walls of fitted boulders, one huge rough lintel stone and a plank door with upper bars.
  place(L, { x: -6.95, z: -7, ry: -Math.PI / 2 }, L => {
    const { b, d } = L, f = -1.1, ST = 0xb8ab97, DOOR = 0x5b3c2f, GY = 0x958a5c;
    for (const s of [-1, 1]) {
      const facing = (p, q, x, z) => { const e = edge(p, q, 1), n = e.p(0, 0, 1); return (n[0] - p[0]) * x + (n[2] - p[1]) * z > 0 ? e : edge(p, q, -1); };
      const hall = facing([s * 1.02, -.8], [s * 1.62, 2.3], -s, 0), wing = facing([s * 1.6, 2.32], [s * 4.7, 1.5], 0, 1), wTop = t => 1.72 - (t / 3.2) ** 1.5 * (s < 0 ? 1.7 : 1.1);
      boulders(b, hall, { y0: f - .3, top: t => .95 + t * .22, size: .62, hex: tone(ST, .84), seed: 1, depth: .1, rng, tone }); boulders(b, wing, { y0: f - .9, top: wTop, size: .66, hex: ST, depth: .17, rng, tone });
      b.pushQuad(0, wing.p(0, -4, 0), wing.p(wing.len, -4, 0), wing.p(wing.len, f - .9, 0), wing.p(0, f - .9, 0), tone(ST, .7), [0, 0, 1]);
      // Grass bank behind the wall, rising to the mound.
      const back = [[s * 1.3, 2.25, -.6], [s * 3, 2, -1.4], [s * 5, 1, -2]]; for (let i = 0; i < 2; i++) { const [u, v] = [i, i + 1].map(k => wing.p(wing.len * k / 2, wTop(wing.len * k / 2) + .05, -.02)), [p, q] = [back[i], back[i + 1]]; b.pushQuad(0, u, v, q, p, tone(GY, .95 + i * .06), [0, 1, .3]); }
      const o = wing.p(wing.len, 0, 0); b.pushQuad(0, [o[0], -4, o[2]], [o[0], wTop(wing.len) + .05, o[2]], [s * 5, 1, -2], [s * 5, -4, -2], tone(GY, .85), [s, 0, 0]);
    }
    // Lintel: an unworked slab over the mouth, with turf on its back.
    const front = [[-2.65, 1.72], [-2.35, 1.5], [-.6, 1.58], [1.2, 1.46], [2.2, 1.62], [2.55, 1.98], [2.3, 2.38], [.8, 2.5], [-.9, 2.44], [-2.1, 2.16]], N = front.length, inner = front.map(([x, y]) => [x * .9, 1.98 + (y - 1.98) * .72]);
    face(b, inner, (x, y) => [x, y, 2.78], [0, 0, 1], tone(ST, 1)); const F2 = (x, y) => [x * .97, y + .02, 1.1];
    front.forEach((p, i) => { const q = front[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 1.98]; b.pushQuad(0, [...p, 2.5], [...q, 2.5], [...inner[(i + 1) % N], 2.78], [...inner[i], 2.78], tone(ST, m[1] > 0 ? 1.08 : .82), [m[0] * .2, m[1], .8]); b.pushQuad(0, [...p, 2.5], [...q, 2.5], F2(...q), F2(...p), tone(ST, m[1] > 0 ? 1.02 : .72), [m[0] * .2, m[1], 0]); });
    face(d, [[-1.5, 1.7], [-.3, 1.72], [-.5, 2.15], [-1.3, 2.1]], (x, y) => [x, y, 2.79], [0, 0, 1], tone(ST, .78)); face(d, [[.5, 1.85], [1.7, 1.8], [1.5, 2.2], [.8, 2.28]], (x, y) => [x, y, 2.79], [0, 0, 1], 0x9c9a74);
    b.pushQuad(0, [-2.2, 2.3, 2.1], [2.35, 2.45, 2.1], [2.2, 2.6, -.8], [-2, 2.55, -.8], GY, [0, 1, .1]); for (const s of [-1, 1]) b.pushQuad(0, [s * 2.25, 2.35, 2.1], [s * 2.1, 2.57, -.8], [s * 3.2, 1.9, -1.2], [s * 2.7, 1.5, 1.9], tone(GY, .97), [s, 1.5, 0]);
    // Ceiling slabs dip toward the door.
    for (let k = 0; k < 3; k++) { const z0 = 2.45 - k * 1.07, z1 = z0 - 1.07, y = 1.62 - k * .2; b.pushQuad(0, [-1.7, y, z0], [1.7, y, z0], [1.7, y - .05, z1], [-1.7, y - .05, z1], tone(ST, .62 - k * .06), [0, -1, 0]); b.pushQuad(0, [-1.7, y - .25, z1], [1.7, y - .25, z1], [1.7, y - .04, z1], [-1.7, y - .04, z1], tone(ST, .55), [0, 0, 1]); }
    // Door: frame, two leaves, bars above and panels below.
    const z = -.72, t = 1.0; b.pushQuad(0, [-1.05, f, z], [1.05, f, z], [1.05, t + .2, z], [-1.05, t + .2, z], 0x1f1b18, [0, 0, 1]);
    for (const [x0, x1, y0, y1] of [[-1.02, -.88, f, t], [.88, 1.02, f, t], [-1.02, 1.02, t - .14, t + .1], [-.88, .88, f, f + .12], [-.04, .04, f, t - .14]]) addBox(b, x0, x1, y0, y1, z, z + .16, DOOR, 0, { bottom: true });
    for (const s of [-1, 1]) { const x0 = s * .46 - .4, x1 = s * .46 + .4; addBox(b, x0, x1, f + .12, .08, z, z + .07, tone(DOOR, .92)); addBox(b, x0, x1, .1, .2, z, z + .1, DOOR, 0, { bottom: true }); for (const v of [f + .16, -.42, -.02]) addBox(d, x0, x1, v, v + .09, z, z + .1, tone(DOOR, 1.12)); for (const x of [x0, x1 - .09]) addBox(d, x, x + .09, f + .12, t - .14, z, z + .1, tone(DOOR, 1.12)); for (let i = 1; i < 6; i++) addBox(i % 2 ? b : d, x0 + i * .133 - .018, x0 + i * .133 + .018, .2, t - .14, z + .02, z + .06, tone(DOOR, .8)); }
    addBox(d, -.03, .03, -.05, .08, z + .1, z + .15, 0xaaa79e);
    // Stone threshold and the trodden earth path running down.
    addBox(b, -1.3, 1.3, f - .5, f + .03, .1, .5, tone(ST, 1.05)); b.pushQuad(0, [-1.7, f, 2.4], [1.7, f, 2.4], [1.2, f, -.8], [-1.1, f, -.8], 0x9b8462, [0, 1, 0]); b.pushQuad(0, [-1.7, f, 2.4], [1.7, f, 2.4], [2, f - 1.5, 5.4], [-2, f - 1.5, 5.4], 0x9f8a68, [0, 1, .3]); b.pushQuad(0, [-2, f - 3, 5.4], [2, f - 3, 5.4], [2, f - 1.5, 5.4], [-2, f - 1.5, 5.4], 0x8a7658, [0, 0, 1]); for (const s of [-1, 1]) b.pushQuad(0, [s * 1.7, f, 2.4], [s * 2, f - 1.5, 5.4], [s * 2, f - 3, 5.4], [s * 1.7, f - 2.5, 2.4], 0x8a7658, [s, 0, 0]);
  });
  // Low stone sign base with a blank panel by the path.
  addBox(b, -9.6, -9.2, -4, -.2, -1.2, .3, GR); b.pushQuad(0, [-9.75, -.18, -1.25], [-9.75, -.18, .35], [-9.15, .25, .35], [-9.15, .25, -1.25], 0x5c4a3a); d.pushQuad(0, [-9.7, -.135, -1.18], [-9.7, -.135, .28], [-9.2, .22, .28], [-9.2, .22, -1.18], 0xd2cdc0);
  return { L: turn(L, RY) };
}
/** Turn everything built so far about the origin. */
function turn(L, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const k of [L.b, L.d]) for (const m of k.buckets) for (const a of [m.pos, m.norm]) for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = z * c - x * s; }
  return L;
}
