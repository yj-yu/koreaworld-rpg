// Pier of Jisimdo, Geoje: round waiting building with a red cone roof and a small gabled shelter on the concrete yard.
// The round plan about 12 m across comes from OpenStreetMap (ODbL); the round red roof, the shelter, their places and the
// pale yard follow public aerial imagery (viewed only). No light tower stands here in that imagery or in the list of
// lights that was read. Heights, facade, colours of the walls and fittings are estimated. y = 0 is the floor of the round building.
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, stairs, rail, lampPost, TAU } from './parts.mjs';

const WHITE = 0xd8d6cf, SHADE = 0xc2c0b8, STONE = 0x9f998c, PAVE = 0xb9b3a6, STEEL = 0xa7aeb1, DARK = 0x4a5257, RED = 0xc0605a, WOOD = 0x8f7458;

export function jisimdo() {
  const L = createLeveled({ seed: 41, flat: true, emissive: [1, .9, .66] }), { b, d } = L, N = 18, P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  // Base wall that takes up the slope, floor ring and deck on the sea side.
  lathe(b, 0, 0, [[6.5, -8], [6.4, 0]], STONE, { sides: 32 }); lathe(b, 0, 0, [[6.55, -.25], [6.55, .05], [5, .05]], SHADE, { sides: 32 });
  for (let r = 0; r < 9; r++) ribbon(d, Array.from({ length: 21 }, (_, i) => P(6.5, i / 20 * TAU, -7 + r * .75)), .05, 0x7d776b);
  // Two storeys: ticket and waiting room below, glazed lookout above. The hill side stays plain.
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, e = (i + 1) / N * TAU, m = (a + e) / 2, sea = Math.cos(m - 3.9) > -.1, n = P(1, m, 0);
    for (const [y0, y1, r, f] of [[.05, 3.1, 5.35, 0], [3.35, 6.1, 5.0, 1]]) {
      const lo = y0 + (sea ? f ? .8 : .95 : 1.3), hi = y1 - .45, door = !f && i === 9, c = (t, y, o = 0) => { const p = P(r + o, a, y), q = P(r + o, e, y); return p.map((v, j) => v + (q[j] - v) * t); }, z = (t, u, h, g, o, hex, B = b, k = 0) => B.pushQuad(k, c(t, h, o), c(u, h, o), c(u, g, o), c(t, g, o), hex, n);
      if (!sea && (i + f) % 3) { z(0, 1, y0, y1, 0, WHITE); continue; }
      const L0 = door ? y0 : lo; if (!door) z(0, 1, y0, lo, 0, WHITE); z(0, 1, hi, y1, 0, WHITE); z(0, .1, L0, hi, 0, WHITE); z(.9, 1, L0, hi, 0, WHITE);
      const lit = (i * 3 + f * 4) % 7 === 2; z(.1, .9, L0, hi, -.12, lit ? 0xffdda6 : 0x4f6b76, b, lit ? GLOW : GLASS); z(.48, .52, L0, hi, -.07, 0xc9ccca, d); if (!door) { z(.06, .94, lo - .08, lo, .05, SHADE, d); z(.1, .9, hi - .6, hi - .54, -.07, 0xc9ccca, d); } else z(.36, .39, .95, 1.5, -.05, STEEL, d);
    }
  }
  lathe(b, 0, 0, [[5.3, 3.1], [6.3, 3.12], [6.3, 3.36], [4.9, 3.38]], WHITE, { sides: 32 });
  const arc = Array.from({ length: 17 }, (_, i) => P(6.15, 2.2 + i / 16 * 3.4, 3.37)); rail(L, arc, { hex: 0xcfd2cf, bars: 3, gap: 1.6 });
  for (let i = 0; i < 6; i++) addStrut(b, P(6.1, 2.2 + i / 5 * 3.4, .05), P(6.1, 2.2 + i / 5 * 3.4, 3.12), .09, WHITE);
  // Cone roof with a flared eave, seams and a finial.
  lathe(b, 0, 0, [[4.9, 6.1], [6.4, 6.05]], 0xcac7be, { sides: 32 }); lathe(b, 0, 0, [[6.4, 6.05], [6.45, 6.22]], WHITE, { sides: 32 }); lathe(b, 0, 0, [[6.45, 6.22], [4.6, 6.95], [.35, 8.75], [.35, 8.95], [0, 9.2]], RED, { sides: 32 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ribbon(d, [P(6.44, a, 6.25), P(4.6, a, 6.98), P(.4, a, 8.76)], .07, 0xa44f4a); } addStrut(b, [0, 9.1, 0], [0, 10, 0], .03, STEEL);
  // Steps and a sloped walk from the round building down to the yard on the west.
  { const S = placedL(L, { ry: -Math.PI / 2 - .175 }); addBox(S.b, -1.1, 1.1, -7, .03, 5.4, 7.6, PAVE); stairs(S.b, { x: 0, y: -5.1, z: 7.6 + 17 * .3, n: 17, rise: .3, run: .3, w: 2, hex: PAVE, foot: -8 }); for (const x of [-1, 1]) { rail(S, [[x, 0, 6.3], [x, 0, 7.6], [x, -5.1, 12.7]], { hex: STEEL, gap: 1.7, bars: 1 }); } }
  // Shelter: open sided timber frame under a red gable, benches, on its own slab.
  { const S = placedL(L, { x: -23.4, y: -6.7, z: -5.3, ry: -.45 }), X = 4.3, Z = 1.7; addBox(S.b, -5, 5, -4, .12, -2.5, 2.5, PAVE);
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const x = -X + i * X * 2 / 3; addBox(S.b, x - .09, x + .09, .12, 2.6, s * Z - .09, s * Z + .09, WOOD); addStrut(S.d, [x, 2.05, s * Z], [x, 2.55, s * (Z - .5)], .04, WOOD); }
    for (const s of [1, -1]) { addBox(S.b, -X - .3, X + .3, 2.55, 2.72, s * Z - .08, s * Z + .08, WOOD); facet(S.b, [[-X - .55, 2.62, s * 2.3], [X + .55, 2.62, s * 2.3], [X + .55, 3.75, 0], [-X - .55, 3.75, 0]], [0, 0, 0], RED); facet(S.b, [[-X - .55, 2.55, s * 2.3], [X + .55, 2.55, s * 2.3], [X + .55, 3.68, 0], [-X - .55, 3.68, 0]], [0, 9, 0], 0xb9a184); facet(S.b, [[s * X, 2.7, -Z], [s * X, 2.7, Z], [s * X, 3.6, 0]], [0, 3, 0], 0xb59a77);
      for (let k = 0; k <= 12; k++) { const x = -X - .5 + k * (X * 2 + 1) / 12; ribbon(S.d, [[x, 2.65, s * 2.3], [x, 3.78, 0]], .06, 0xa44f4a); } }
    ribbon(S.b, [[-X - .57, 3.78, 0], [X + .57, 3.78, 0]], .28, 0xa44f4a); addBox(S.b, -X + .3, X - .3, .5, .58, -Z + .1, -Z + .5, WOOD, 0, { bottom: true }); for (const x of [-3.4, -1.1, 1.1, 3.4]) addBox(S.b, x - .06, x + .06, .12, .5, -Z + .15, -Z + .45, DARK); addBox(S.b, -X, X, .12, 1.1, -Z - .05, -Z + .05, 0xb59a77); addBox(S.b, -.6, .6, 2.42, 2.5, -.1, .1, 0xfff0c4, GLOW, { bottom: true }); }
  // Plain notice board without lettering, bollards and lamps on the yard.
  { const B = placedL(L, { x: -15, y: -4.9, z: -1.5, ry: -.9 }); for (const x of [-1.1, 1.1]) addBox(B.b, x - .06, x + .06, -2, 2.1, -.06, .06, WOOD); addBox(B.b, -1.2, 1.2, .9, 2.1, -.05, .05, 0x6f8f96); addBox(B.d, -1.1, 1.1, 1, 2, .05, .07, WHITE); }
  lampPost(L, -12.5, -8, 4, -4); lampPost(L, -28.5, -2, 4, -7.6); tube(b, [[-5.2, 6.2, -2.4], [-5.2, .1, -2.4]], .05, SHADE, { sides: 5 });
  return L;
}
