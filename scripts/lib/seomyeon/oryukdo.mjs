// Oryukdo Skywalk, Yongho-dong (2013): horseshoe glass deck over the sea cliff.
// Facts: U shaped glass floor reaching about 9 m out from a cliff of about 30 m, glass on both sides, opened October 2013
//   https://www.busan.go.kr/eng/bsnews01/798767
// From general knowledge, not checked against a source: about 15 m of glass deck in 24 panels.
// Position: headland edge chosen from the terrain model (no footprint in OpenStreetMap), facing the islets to the south-east.
// Estimated: exact spot, deck width, beam and rail sections, rock shape, entrance frame. The game terrain is about 24 m here.
import { createLeveled, GLASS, GLOW, addBox, addStrut, slab, tube, walls } from '../leveled-kit.mjs';
import { blend, hash, mix, turn } from './common.mjs';

const STEEL = 0xc2c8ca, BEAM = 0x8ea3ae, PAVE = 0xada79a, ROCK = 0x8f877b;
export function build() {
  const L = createLeveled({ glass: { rough: .1, metal: .2 }, emissive: [.78, .92, 1] }), { b, d } = L;
  // Local z points out to sea (south-east), x along the cliff.
  const T = turn(-Math.PI / 4), P = (x, y, z) => { const [u, v] = T(x, z); return [u, y, v]; }, EDGE = 20;
  // Rock shoulder that carries the approach and drops as the cliff face.
  const rough = (u, v) => .9 * Math.sin(u * 23 + v * 5) + .7 * Math.sin(u * 47 - v * 9) + 1.3 * Math.sin(v * 7 + u * 11);
  const rim = u => { const a = Math.PI * (1 - u), x = Math.cos(a), z = Math.sin(a); return [x * 8.6, -2 + 23.4 * Math.abs(z) ** .55]; };
  const NU = 34, NV = 10, rock = (i, j) => { const u = i / NU, v = j / NV, [x, z] = rim(u), a = Math.PI * (1 - u), n = j ? rough(u, v) * .3 + (hash(i, j) - .5) * 1.5 + (j % 3 === 1 ? .55 : 0) : 0, o = 3.1 * v + n;
    return P(x + Math.cos(a) * o, -.12 - 17 * v + (j && j < NV ? (hash(j, i, 3) - .5) * .9 : 0), z + Math.sin(a) * o * .8); };
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const p = [rock(i, j), rock(i + 1, j), rock(i + 1, j + 1), rock(i, j + 1)], c = k => j === 0 ? blend(0x7d8562, ROCK, .25 + .4 * hash(i, k)) : blend(blend(0x9a9184, 0x7c7468, hash(i, j, k)), 0x6c5f52, j % 3 === 2 ? .35 : 0);
    if (hash(i, j, 9) < .5) { b.pushTri(0, p[0], p[1], p[2], c(1)); b.pushTri(0, p[0], p[2], p[3], c(2)); } else { b.pushTri(0, p[0], p[1], p[3], c(1)); b.pushTri(0, p[1], p[2], p[3], c(2)); } }
  slab(b, Array.from({ length: NU + 1 }, (_, k) => T(...rim(k / NU))), -.12, 0x7f8763);
  // Approach paving and entrance.
  const pad = (x0, x1, z0, z1, y, hex, B = b) => { const r = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => T(...p)); slab(B, r, y, hex); walls(r, e => e.quad(B, 0, e.len, y - .5, y, 0, blend(hex, 0x5c5850, .35))); };
  pad(-5.6, 5.6, 3, EDGE + .3, .1, PAVE); pad(-2.6, 2.6, -14, 3, .06, 0xa49d8f);
  for (let z = 4; z < EDGE; z += 1.5) d.pushQuad(0, P(-5.5, .115, z), P(5.5, .115, z), P(5.5, .115, z + .04), P(-5.5, .115, z + .04), 0x878175, [0, 1, 0]);
  for (let x = -4.5; x < 5; x += 1.5) d.pushQuad(0, P(x, .115, 3.1), P(x + .04, .115, 3.1), P(x + .04, .115, EDGE), P(x, .115, EDGE), 0x878175, [0, 1, 0]);
  const box = (B, x0, x1, y0, y1, z0, z1, hex, bucket = 0) => { const r = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => T(...p)); walls(r, e => e.quad(B, 0, e.len, y0, y1, 0, hex, bucket)); slab(B, r, y1, hex, { bucket }); slab(B, r, y0, hex, { bucket, down: true }); };
  // Deck path: a U whose bend hangs over the water.
  const R = 3.7, SL = 10.2, W = .95, path = t => { const arc = Math.PI * R, tot = 2 * SL + arc, s = t * tot; if (s < SL) return [-R, EDGE + s, 0, 1]; if (s > SL + arc) return [R, EDGE + tot - s, 0, -1]; const a = (s - SL) / R; return [-R * Math.cos(a), EDGE + SL + R * Math.sin(a), Math.sin(a), Math.cos(a)]; };
  const at = (t, o, y) => { const [x, z, dx, dz] = path(t); return P(x - dz * o, y, z + dx * o); };  // o > 0 is the outer side
  const N = 24, DY = .32;
  for (let k = 0; k < N; k++) { const a = k / N, c = (k + 1) / N, bend = k > 6 && k < 17, m = bend ? 2 : 1;
    for (let j = 0; j < m; j++) { const p = mix(a, c, j / m), q = mix(a, c, (j + 1) / m), tint = blend(0x86b0b6, 0xa9c8ca, hash(k, 6));
      b.pushQuad(GLASS, at(p, -W, DY), at(p, W, DY), at(q, W, DY), at(q, -W, DY), tint, [0, 1, 0]); b.pushQuad(GLASS, at(p, -W, DY - .06), at(p, W, DY - .06), at(q, W, DY - .06), at(q, -W, DY - .06), 0x6f979d, [0, -1, 0]);
      for (const s of [-1, 1]) { b.pushQuad(0, at(p, s * W, DY - .55), at(p, s * W, DY + .06), at(q, s * W, DY + .06), at(q, s * W, DY - .55), BEAM); b.pushQuad(0, at(p, s * (W + .28), DY - .55), at(p, s * (W + .28), DY + .06), at(q, s * (W + .28), DY + .06), at(q, s * (W + .28), DY - .55), BEAM); for (const y of [DY + .06, DY - .55]) b.pushQuad(0, at(p, s * W, y), at(p, s * (W + .28), y), at(q, s * (W + .28), y), at(q, s * W, y), BEAM);
        const g = s * (W + .14); b.pushQuad(GLASS, at(p, g, DY + .2), at(p, g, .86), at(q, g, .86), at(q, g, DY + .2), 0xa4c0c4); } }
    // Joints, clamps, posts and cross beams of each panel.
    d.pushQuad(0, at(a, -W, DY + .012), at(a, W, DY + .012), at(a + .0016, W, DY + .012), at(a + .0016, -W, DY + .012), 0x5e6a6e, [0, 1, 0]);
    addStrut(k % 2 ? d : b, at(a, -W - .1, DY - .3), at(a, W + .1, DY - .3), .12, BEAM); addStrut(d, at((a + c) / 2, -W, DY - .2), at((a + c) / 2, W, DY - .2), .05, BEAM); addStrut(d, at(a, -W, DY - .4), at(c, W, DY - .4), .04, BEAM);
    for (const s of [-1, 1]) { addStrut(b, at(a, s * (W + .14), DY), at(a, s * (W + .06), 1.6), .038, STEEL); for (const y of [.75, 1.25]) { const p = at(a, s * (W + .08), y); addBox(d, p[0] - .05, p[0] + .05, y - .03, y + .03, p[2] - .05, p[2] + .05, 0x7a8386); }
      const l = at((a + c) / 2, s * (W + .02), DY + .1); if (k % 2) addBox(d, l[0] - .05, l[0] + .05, DY + .07, DY + .13, l[2] - .05, l[2] + .05, 0xd9e6ea, GLOW); } }
  const line = (o, y, n = 26) => Array.from({ length: n + 1 }, (_, k) => at(k / n, o, y));
  for (const s of [-1, 1]) { tube(b, line(s * (W + .06), 1.62), .05, STEEL, { sides: 5 }); tube(d, line(s * (W + .1), .72), .02, STEEL, { sides: 4 }); tube(d, line(s * (W + .1), 1.15), .02, STEEL, { sides: 4 }); tube(b, line(s * (W + .3), DY - .42, 26), .05, 0xd2e4ea, { sides: 3, bucket: GLOW }); }
  // Carrying trusses: tapered girders and raking props down to the rock.
  for (const s of [-1, 1]) { for (const o of [-.75, .75]) { const x = s * R + o; b.pushQuad(0, P(x, DY - .56, EDGE - 2), P(x, -2.7, EDGE - 2), P(x, -2.3, EDGE + 1.5), P(x, DY - .56, EDGE + SL + 1.2), BEAM); b.pushQuad(0, P(x - .13, -2.31, EDGE + 1.5), P(x + .13, -2.31, EDGE + 1.5), P(x + .13, DY - .58, EDGE + SL + 1.2), P(x - .13, DY - .58, EDGE + SL + 1.2), 0x7b909b); 
      for (let k = 1; k < 6; k++) { const z = EDGE + 1.2 + k * 1.6, y = mix(-2.3, DY - .6, (z - EDGE - 1.5) / (SL - .3)); addStrut(d, P(x - .1, DY - .6, z), P(x - .1, y, z), .05, 0x7b909b); addStrut(d, P(x + .1, DY - .6, z), P(x + .1, y, z), .05, 0x7b909b); } }
    addStrut(b, P(s * R, DY - .7, EDGE + 7.4), P(s * R * .95, -8.6, EDGE + .6), .17, BEAM); addStrut(d, P(s * R - .8, -2, EDGE + 2), P(s * R + .8, -2, EDGE + 2), .1, BEAM); box(b, s * R * .95 - .8, s * R * .95 + .8, -9.6, -8, EDGE - 1.4, EDGE + 1.4, 0xa39c90); }
  addStrut(b, P(-R, DY - .75, EDGE + SL), P(R, DY - .75, EDGE + SL), .15, BEAM); addStrut(b, P(-R, DY - .75, EDGE + 4.8), P(R, DY - .75, EDGE + 4.8), .13, BEAM); addStrut(d, P(-R, DY - .75, EDGE + 4.8), P(R, DY - .75, EDGE + SL), .08, BEAM); addStrut(d, P(R, DY - .75, EDGE + 4.8), P(-R, DY - .75, EDGE + SL), .08, BEAM);
  // Concrete abutment, steps up to the glass, cliff edge rails.
  box(b, -5.5, 5.5, -3.2, .3, EDGE - 1.6, EDGE + .02, 0xb7b1a5); for (const s of [-1, 1]) box(b, s * R - 1.3, s * R + 1.3, .05, .2, EDGE - 2.1, EDGE - 1.55, 0xc0baae);
  const rail = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6)); for (const y of [.45, .8, 1.35]) addStrut(y > 1 ? b : d, P(x0, y, z0), P(x1, y, z1), y > 1 ? .045 : .02, STEEL); for (let k = 0; k <= n; k++) addStrut(k % 2 ? d : b, P(mix(x0, x1, k / n), -.1, mix(z0, z1, k / n)), P(mix(x0, x1, k / n), 1.35, mix(z0, z1, k / n)), .04, STEEL); };
  rail(-R + W + .1, EDGE - .1, R - W - .1, EDGE - .1); rail(-R - W - .1, EDGE - .1, -5.5, EDGE - .1); rail(R + W + .1, EDGE - .1, 5.5, EDGE - .1); for (const s of [-1, 1]) { rail(s * 5.5, EDGE - .1, s * 5.5, 3.2); rail(s * 5.5, 3.2, s * 2.7, 3.2); rail(s * 2.7, 3.2, s * 2.7, -13.5); }
  // Entrance frame with a blank panel, notice boards, telescopes, benches for shoe covers.
  for (const s of [-1, 1]) { addStrut(b, P(s * 2.45, 0, 4.4), P(s * 2.2, 3.5, 4.4), .15, 0xd2d4d1); } tube(b, Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return P(-2.2 * Math.cos(a), 3.4 + .7 * Math.sin(a), 4.4); }), .16, 0xd2d4d1, { sides: 6 }); box(b, -1.7, 1.7, 3.1, 3.75, 4.33, 4.47, 0x3f6f8e);
  for (const s of [-1, 1]) { box(b, s * 4.6 - .7, s * 4.6 + .7, .9, 1.9, 7, 7.08, 0xb9c3c4); for (const q of [-.55, .55]) box(d, s * 4.6 + q - .04, s * 4.6 + q + .04, 0, 1.9, 7.08, 7.14, 0x6d7578); box(b, s * 4.7 - .25, s * 4.7 + .25, .42, .5, 9.5, 12, 0x9a7c5c); for (const z of [9.8, 11.7]) box(d, s * 4.7 - .2, s * 4.7 + .2, .1, .42, z - .06, z + .06, 0x7a7f80); }
  for (const x of [-1.3, 1.3]) { addStrut(b, P(x, .1, EDGE - 1), P(x, 1.35, EDGE - 1), .07, 0x5f7480); addStrut(b, P(x, 1.45, EDGE - 1.35), P(x, 1.55, EDGE - .6), .13, 0x5f7480); addStrut(d, P(x, 1.35, EDGE - 1), P(x, 1.5, EDGE - 1), .1, 0x4b5a63); }
  for (const z of [-12, -5]) for (const s of [-1, 1]) { const p = P(s * 2.35, 0, z); addBox(b, p[0] - .08, p[0] + .08, 0, .85, p[2] - .08, p[2] + .08, 0x596468); addBox(b, p[0] - .085, p[0] + .085, .72, .82, p[2] - .085, p[2] + .085, 0xe0e8e8, GLOW); }
  return L;
}
