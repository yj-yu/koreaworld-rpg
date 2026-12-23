// Chilbulam, seven rock Buddhas on Namsan: a 4.26 m high rock face with a seated Buddha
// (2.6 m, earth-touching hand) between two standing attendants (2.1 m), and in front a stone
// pillar 2.23 to 2.42 m high with a seated Buddha on each side. The hermitage hall follows the
// map footprint. Terrace wall, rock widths, small rebuilt pagoda, hall front are estimated.
import { addTaperedBox, addPolyFrustum, slab, GLOW } from '../leveled-kit.mjs';
import { block, both, groundOf, kit, place, rough, shades, skin } from './parts.mjs';
import { form, halo, lotus, seated, standing } from './figures.mjs';
import { frame, panel, tiledRoof } from './hall.mjs';

export const RY = 1.13, HALL = [-13.4, 4.35];
// Terrace outline in the turned frame: +z looks down the valley, +x is the north side.
export const TERRACE = [[8.5, -5.5], [8.8, 3.5], [6.2, 5.6], [-4.5, 5.9], [-7.4, 8.4], [-19.6, 8.6], [-20.2, 1], [-19, -.5], [-8.5, -1.5], [-7, -5.5]];
export const ground = groundOf({ x0: -16, z0: -16, step: 8, lift: 2.2, rows: [[7.8, 3.2, -1.1, -5.3, -9.5], [8.4, 3.8, -0.4, -4.7, -9.5], [8.8, 4.1, 0, -4.3, -9.6], [8.9, 4.2, 0, -4.6, -10.4], [8.6, 3.8, -0.9, -6.2, -12.3], [8, 3, -2.5, -8.6, -15]] });
export const turn = (x, z) => [x * Math.cos(RY) + z * Math.sin(RY), -x * Math.sin(RY) + z * Math.cos(RY)];

export function build() {
  const base = kit({ matte: { rough: .92, metal: 0 }, emissive: [1, .8, .5], seed: 7 }), L = both(base, { ry: RY }), { b, d } = L, S = shades(77);
  const ROCK = [0xa1988a, 0x978f81, 0xa9a192, 0x8f8779], pale = 0xaaa191, dark = 0x82796b;

  // Terrace: packed earth on a dry stone wall that grows with the fall of the hill.
  slab(b, TERRACE, .02, 0xa89c84);
  for (let i = 0; i < 6; i++) {
    const [p, q] = [TERRACE[i], TERRACE[i + 1]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / len * -1, nz = -(q[0] - p[0]) / len;
    const low = t => Math.min(-1, ground(...turn(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)) - 1.4);
    skin(b, S, (u, v) => { const x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, o = 1 + (1 - v) * .06; return [x + (x + 6) * (o - 1), low(u) * (1 - v) + .02 * v, z + (z + 2) * (o - 1)]; }, Math.round(len / 1.35), 5, [0x9f9686, 0x938b7b, 0xa79e8d, 0x8c8475], .22, [nx, 0, nz], true);
    for (let s = .6; s < len; s += 1.2 + S.r() * .3) rough(place(d, { x: p[0] + (q[0] - p[0]) * s / len, z: p[1] + (q[1] - p[1]) * s / len, ry: Math.atan2(nx, nz) }), S, 0, -.3, 0, 1.24, .46, .5, S.vary(S.pick(ROCK), .04));
  }

  // Rock face with the three figures. It runs back into the hill.
  const top = u => 4.26 - 1.5 * Math.pow(Math.abs(u - .5) * 2, 2.6) - (u < .3 ? .25 : 0), W = 4.1;
  skin(b, S, (u, v) => { const x = (u * 2 - 1) * W * (1 - v * .1); return [x, -.3 + (top(u) + .3) * v, -3.05 - v * .35 - Math.pow(Math.abs(u * 2 - 1), 4) * .9]; }, 10, 5, ROCK, .14, [0, 0, 1]);
  skin(b, S, (u, v) => { const x = (u * 2 - 1) * W * (.9 + v * .15); return [x, top(u) + v * .5, -3.4 - v * 2.9 - (1 - v) * Math.pow(Math.abs(u * 2 - 1), 4) * .9]; }, 10, 2, ROCK, .14, [0, 1, 0]);
  for (const s of [-1, 1]) skin(b, S, (u, v) => [s * W * (1 - v * .1 + u * v * .15), -.3 + (top(s > 0 ? 1 : 0) + .3 + u * .5) * v, -3.95 - v * .35 - u * 2.9], 2, 5, ROCK, .14, [s, 0, 0]);
  halo(both(L, { z: -3.2 }), 0, .75, 0, 2.7, 3.25, S.vary(0xa89f90, .01), dark);
  halo(both(L, { z: -3.16 }), 0, 2.2, .06, 1.15, 1.35, 0xafa697, dark);
  lotus(L, 0, 0, -2.75, 1.42, .72, .92, pale, dark);
  seated(both(L, { y: .9, z: -2.9 }), 2.6, pale, { dark, touch: true, nu: 14, flat: .85 });
  for (const s of [-1, 1]) {
    halo(both(L, { x: s * 2.55, z: -3.3 }), 0, 2.05, 0, .85, 1.0, 0xa89f90, dark);
    lotus(L, s * 2.5, .45, -3.02, .52, .4, .42, pale, dark, 6);
    standing(both(L, { x: s * 2.5, y: .84, z: -3.12, ry: -s * .18 }), 2.1, pale, { kind: 'attendant', flat: .75, dark });
  }

  // Four-sided pillar in front of the triad.
  const P = both(L, { x: .35, z: .55, ry: .08 });
  addTaperedBox(P.b, -.98, .98, -.92, .92, -.86, .82, -.78, .8, -.3, 2.3, 0x9c9384);
  skin(P.b, S, (u, v) => [-.86 + 1.68 * u, 2.28 + Math.sin(u * 3.1) * .12 * Math.sin(v * 3.1), -.78 + 1.58 * v], 3, 3, ROCK, .08, [0, 1, 0]);
  for (let i = 0; i < 4; i++) {
    const F = both(P, { ry: i * Math.PI / 2 }), hb = [1.38, 1.3, 1.34, 1.26][i], z = .86;
    halo(both(F, { z }), 0, .42, 0, 1.34, 1.75, 0xa39a8b, dark);
    lotus(F, 0, .06, z + .06, .66, .32, .42, pale, dark, 6);
    seated(both(F, { y: .47, z: z + .02 }), hb, pale, { dark, nu: 8, flat: .75 });
  }
  // Offering table, lantern base and the small pagoda put together from found pieces.
  block(b, .35, 0, 2.6, 1.5, .55, .6, S.stone()); block(b, .35, .55, 2.6, 1.8, .14, .8, S.stone(), { bottom: true });
  for (const x of [-.5, 1.2]) { block(d, x, .69, 2.6, .1, .22, .1, 0xc9bfa8); }
  const g = both(L, { x: 5.1, z: 1.6, ry: .2 }); let y = 0;
  for (const [w, h, e] of [[1.25, .5, 0], [.62, .42, 1.12], [.54, .26, .96], [.46, .22, .8]]) {
    block(g.b, 0, y - (y ? 0 : .2), 0, w, h + (y ? 0 : .2), w, S.stone()); y += h;
    if (e) { for (const [k, t] of [[.72, 0], [.84, .06]]) block(g.d, 0, y + t, 0, e * k, .06, e * k, S.stone(), { bottom: true }); addTaperedBox(g.b, -e / 2, e / 2, -e / 2, e / 2, -e / 2, e / 2, -e / 2, e / 2, y + .1, y + .18, S.stone()); addTaperedBox(g.b, -e / 2, e / 2, -e / 2, e / 2, -e / 4, e / 4, -e / 4, e / 4, y + .18, y + .36, S.stone()); y += .36; }
  }
  form(g.b, [[y, .12, .12], [y + .16, .16, .16], [y + .34, .05, .05]], S.stone(), { nu: 6, nv: 2 });
  addPolyFrustum(b, { cx: 3.4, cz: 2.9, y0: -.1, y1: .3, r0: .55, r1: .42, sides: 8, hex: S.stone() });
  for (let i = 0; i < 7; i++) rough(place(d, { x: 6.6 + S.r() * 1.2, z: -3.6 + i * 1.1, ry: S.r() * 3 }), S, 0, -.2, 0, .7, .55 + S.r() * .3, .5, S.stone());

  // Hermitage hall on the mapped footprint (10 by 5.6 m eave to eave).
  const H = both(L, { x: HALL[0], z: HALL[1] }), xs = [-3.9, -1.3, 1.3, 3.9], zs = [-1.75, 1.75];
  block(H.b, 0, -1.6, 0, 9, 2.05, 4.7, 0x9b9485); block(H.b, 0, .45, 0, 9.15, .1, 4.85, S.stone(), { bottom: true });
  for (let i = 0; i < 2; i++) block(H.b, 0, -.3, 2.6 + i * .3, 1.8, .65 - i * .22, .32, S.stone());
  const e = frame(H, xs, zs, { y0: .55, h: 2.45, r: .14 });
  for (let i = 0; i < 3; i++) { panel(H, 0, 1.75, xs[i] + .14, xs[i + 1] - .14, .6, 2.62, 1, { lit: i === 1 }); panel(H, 0, -1.75, xs[i] + .14, xs[i + 1] - .14, .6, 2.62, -1, { door: false }); }
  for (const s of [-1, 1]) panel(H, 1, s * 3.9, -1.6, 1.6, .6, 2.62, s, { door: false });
  tiledRoof(H, { X: 5, Z: 2.8, gx: 3.7, y0: 3.05, y1: 4.75, lift: .32, wall: [3.9, 1.75], top: e });
  block(H.d, 0, 2.28, 2.02, 1.3, .42, .06, 0x3a332c); block(H.d, 0, 2.32, 2.06, 1.16, .34, .03, 0x5b5147);
  return base;
}
