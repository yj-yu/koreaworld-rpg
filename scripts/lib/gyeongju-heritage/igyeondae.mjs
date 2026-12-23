// Igyeondae above the sea tomb of King Munmu: open timber pavilion rebuilt in 1979 on the
// excavated site. Plan and angle from the map footprint (13.5 by 9.5 m, eave to eave), front to
// the sea rock. Three by two bays, floor, railing, heights, colours and the small viewing yard
// with its fence, marker stone and telescopes are estimated.
import { addBox, addPolyFrustum, ribbon, slab, tube, GLOW } from '../leveled-kit.mjs';
import { ball, block, both, groundOf, kit, place, rough, shades, skin } from './parts.mjs';
import { frame, tiledRoof } from './hall.mjs';

export const RY = .444;
export const YARD = [[6.6, -6.4], [6.6, 9], [4, 11], [-6, 11], [-9.4, 8.4], [-9.4, -6.4]];
export const turn = (x, z) => [x * Math.cos(RY) + z * Math.sin(RY), -x * Math.sin(RY) + z * Math.cos(RY)];
export const ground = groundOf({ x0: -16, z0: -16, step: 4, lift: 1.7, rows: [
  [7.2, 6.3, 5.5, 4.6, 3.5, 2.4, 1.3, .1, -1.3], [6.4, 5.6, 4.7, 3.8, 2.7, 1.5, .4, -.8, -2.1], [5.6, 4.8, 3.9, 2.9, 1.8, .6, -.6, -1.8, -3],
  [4.8, 4, 3.1, 2.1, .9, -.3, -1.6, -2.7, -3.9], [4, 3.2, 2.3, 1.3, 0, -1.2, -2.5, -3.6, -4.7], [3.2, 2.4, 1.5, .5, -.7, -2, -3.1, -4.3, -5.4],
  [2.3, 1.6, .7, -.3, -1.5, -2.6, -3.8, -4.9, -6], [1.4, .8, -.1, -1, -2.1, -3.3, -4.3, -5.4, -6.5], [.5, -.1, -.9, -1.7, -2.8, -3.9, -4.9, -6, -7]] });

export function build() {
  const base = kit({ matte: { rough: .82, metal: .02 }, emissive: [1, .82, .55], seed: 11 }), L = both(base, { ry: RY }), { b, d } = L, S = shades(29);
  slab(b, YARD, 0, 0xb3a78f);
  for (let i = 0; i < YARD.length; i++) {
    const p = YARD[i], q = YARD[(i + 1) % YARD.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [-(p[1] - q[1]), 0, -(q[0] - p[0])];
    skin(b, S, (u, v) => { const x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, y = Math.min(-.6, ground(...turn(x, z)) - 1); return [x * (1 + .05 * (1 - v)), y * (1 - v), z * (1 + .05 * (1 - v))]; }, Math.round(len / 1.5), 4, [0x9f9686, 0x938b7b, 0xa79e8d, 0x8c8475], .16, out, true);
  }
  // Pavilion: two-step stone base, raised board floor, open sides with a low railing.
  const X = 4.95, Z = 2.95, xs = [-X, -X / 3, X / 3, X], zs = [-Z, 0, Z];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const w = 12.2 / 8, x = -6.1 + w * (i + .5); block(b, x, -.4, s * 3.85, w - .015, .95, .5, S.stone()); }
    for (let i = 0; i < 5; i++) { const w = 7.2 / 5, z = -3.6 + w * (i + .5); block(b, s * 5.85, -.4, z, .5, .95, w - .015, S.stone()); }
  }
  slab(b, [[-5.7, -3.7], [5.7, -3.7], [5.7, 3.7], [-5.7, 3.7]], .5, 0xaaa08c);
  for (const z of [1, -1]) for (let i = 0; i < 2; i++) block(b, 0, -.1, z * (4.25 + i * .32), 2.2, .47 - i * .2, .32, S.stone());
  const fl = 1.0, top = frame(L, xs, zs, { y0: .55, h: 3.35, r: .19 });
  addBox(b, -X - .25, X + .25, fl - .16, fl, -Z - .25, Z + .25, 0x9a7350, 0, { bottom: true });
  for (let i = 1; i < 34; i++) { const x = -X - .25 + i * .306; d.pushQuad(0, [x - .008, fl + .004, -Z - .25], [x + .008, fl + .004, -Z - .25], [x + .008, fl + .004, Z + .25], [x - .008, fl + .004, Z + .25], 0x6f5138, [0, 1, 0]); }
  for (const x of [-3.3, 0, 3.3]) for (const z of [-Z, 0, Z]) block(d, x, .5, z, .3, .4, .3, S.stone());
  const wood = 0x7d4433, rail = (p, q) => {
    const at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t], n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .8));
    tube(b, [at(0, fl + .52), at(1, fl + .52)], .05, wood, { sides: 4 }); ribbon(b, [at(0, fl + .13), at(1, fl + .13)], .22, 0x4f7466);
    for (let i = 0; i <= n; i++) { const a = at(i / n, 0); block(d, a[0], fl, a[2], .06, .5, .06, wood); }
  };
  const e = .16;
  for (const s of [-1, 1]) { rail([s * X, -Z + e], [s * X, Z - e]); for (const k of [-1, 1]) rail([k * (X / 3 + e), s * Z], [k * (X - e), s * Z]); }
  for (const z of [1, -1]) block(b, 0, .5, z * (Z + .5), 1.6, .28, .42, S.stone());
  tiledRoof(L, { X: 6.75, Z: 4.75, gx: 4.6, y0: 4.2, y1: 7.0, lift: .52, wall: [X, Z], top, step: .38 });
  slab(b, [[-X, -Z], [X, -Z], [X, Z], [-X, Z]], top - .02, 0x7d5a42, { down: true });
  // name boards front and inside, blank panels
  for (const [B, z, w] of [[b, Z + .28, 1.9], [d, .1, 1.5]]) { block(B, 0, 3.28, z, w, .62, .07, 0x33302c); B.pushQuad(0, [-w / 2 + .1, 3.37, z + .04], [w / 2 - .1, 3.37, z + .04], [w / 2 - .1, 3.81, z + .04], [-w / 2 + .1, 3.81, z + .04], 0x24221f, [0, 0, 1]); }
  // lamps under the beams
  for (const x of [-3.3, 0, 3.3]) { block(d, x, top - .3, 0, .06, .28, .06, 0x3a3630); addPolyFrustum(b, { cx: x, cz: 0, y0: top - .62, y1: top - .3, r0: .17, r1: .13, sides: 6, hex: 0xe6d6b2, bucket: GLOW }); }
  // Yard edge on the sea side: posts and rails, two telescopes, marker stone, notice board.
  const line = [[6.35, -4], [6.35, 8.9], [3.9, 10.7], [-5.9, 10.7], [-9.1, 8.2], [-9.1, 1]];
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.9), at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
    for (const y of [.55, 1.02]) tube(b, [at(0, y), at(1, y)], .05, 0x8c6a4c, { sides: 4 });
    for (let k = i ? 1 : 0; k <= n; k++) { const a = at(k / n, 0); block(b, a[0], -.3, a[2], .14, 1.45, .14, 0x7b5b41); block(d, a[0], 1.15, a[2], .18, .05, .18, 0x5f4632); }
  }
  for (const x of [-2.6, 3]) {
    const T = both(L, { x, z: 9.7, ry: .1 * x }); addPolyFrustum(T.b, { y0: 0, y1: 1.15, r0: .13, r1: .07, sides: 6, hex: 0x5d6c74 });
    addPolyFrustum(T.d, { y0: 0, y1: .05, r0: .26, r1: .26, sides: 8, hex: 0x4a555b }); tube(T.b, [[0, 1.33, -.28], [0, 1.3, .3]], .12, 0x7f8d94, { sides: 8 }); ball(T.b, 0, 1.24, 0, .14, .14, .14, 0x5d6c74, 0);
    tube(T.d, [[0, 1.33, -.4], [0, 1.33, -.28]], .06, 0x2e3336, { sides: 6 });
  }
  rough(place(b, { x: 5.1, z: 7.1, ry: -.5 }), S, 0, -.2, 0, 1.25, 1.9, .42, 0xa39b8c, .08); block(b, 5.1, -.2, 7.1, 1.9, .42, 1.2, S.stone());
  const N = both(L, { x: -7.2, z: 5.6, ry: .6 });
  for (const x of [-.75, .75]) block(N.b, x, -.2, 0, .1, 1.75, .1, 0x5a4636);
  block(N.b, 0, .85, 0, 1.4, .85, .07, 0x6d5744); N.b.pushQuad(0, [-.62, .92, .04], [.62, .92, .04], [.62, 1.63, .04], [-.62, 1.63, .04], 0xcfcabc, [0, 0, 1]);
  for (let i = 0; i < 6; i++) N.d.pushQuad(0, [-.52, 1.5 - i * .09, .045], [.1 + (i % 3) * .14, 1.5 - i * .09, .045], [.1 + (i % 3) * .14, 1.53 - i * .09, .045], [-.52, 1.53 - i * .09, .045], 0x6d685c, [0, 0, 1]);
  return base;
}
