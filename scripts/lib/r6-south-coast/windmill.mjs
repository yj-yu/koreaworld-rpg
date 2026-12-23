// Windmill on Windy Hill (Baram-ui Eondeok), Dojangpo, Geoje.
// Facts: a Dutch style windmill about 11 m tall, finished in November 2009, white sails:
//   https://www.telltrip.com/domestic-travel/geoje-windy-hill-windmill-ocean-view/ , https://info.koreacharts.com/tour/129479/contents.html
// Position: tourism coordinate of the second page, set between the OpenStreetMap footpaths (ODbL).
// Estimated: diameters, gallery height, sail length and pitch, facing direction, brown boards over a pale stone base.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, slab, edge, GLOW } from '../leveled-kit.mjs';
import { place, rail, lamp, tone, faces } from './parts.mjs';

const TAU = Math.PI * 2, OFF = TAU / 16;
const WOOD = 0x957052, DARK = 0x5b4534, STONE = 0xc3b9a6, SAIL = 0xd6d2c8, DECK = 0x9b7a59;
const oct = (r, y, k = 0) => Array.from({ length: 8 }, (_, i) => { const a = OFF + (i + k) / 8 * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

export function windmill() {
  const L = createLeveled({ flat: true, emissive: [1, .8, .5], matte: { rough: .82 }, seed: 6 }), { b, d } = L;
  place(L, { ry: Math.PI + .45 }, () => {
    const R = y => y < 3.2 ? 3.05 - .1 * y : 2.62 - (y - 3.2) * .135; // circumradius of the tower
    // Paved ring and stone base with courses.
    addPolyFrustum(b, { y0: -4, y1: .12, r0: 6.6, r1: 6.3, sides: 16, hex: 0xb2a48d });
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, c = Math.cos(a), s = Math.sin(a); ribbon(d, [[c * 3.2, .135, s * 3.2], [c * 6.25, .135, s * 6.25]], .05, 0x8f8370, { across: [-s, 0, c] }); }
    for (const r of [4.2, 5.25]) { const p = Array.from({ length: 17 }, (_, i) => [Math.cos(i / 16 * TAU) * r, .14, Math.sin(i / 16 * TAU) * r]); for (let i = 0; i < 16; i++) ribbon(d, [p[i], p[i + 1]], .05, 0x8f8370, { across: [Math.cos((i + .5) / 16 * TAU), 0, Math.sin((i + .5) / 16 * TAU)] }); }
    addPolyFrustum(b, { y0: 0, y1: .45, r0: 3.3, r1: 3.22, sides: 8, hex: 0x9d9484 });
    addPolyFrustum(b, { y0: .45, y1: 3.2, r0: R(.45), r1: R(3.19), sides: 8, hex: STONE, capTop: false });
    const rng = b.rng;
    // Facets of the tower as edges: i = 1 looks to +z.
    const facet = (i, y, fn) => { const p = oct(R(y), y), a = p[i], c = p[(i + 1) % 8]; return fn(edge([a[0], a[2]], [c[0], c[2]], 1)); };
    for (let i = 0; i < 8; i++) for (let r = 0; r < 7; r++) { // stones of the base
      const y = .5 + r * .385, e0 = facet(i, y, e => e), shift = r % 2 ? .28 : 0;
      for (let s = shift; s < e0.len - .3; s += .62) { if (i === 1 && s > .55 && s < 1.7 && y < 2.5) continue; e0.quad(d, s + .02, Math.min(e0.len, s + .6), y + .02, y + .365, .012, tone(STONE, .86 + rng() * .22)); }
    }
    // Boarded tower: corner posts, belts, board joints.
    const tower = [3.2, 5.2, 7.2, 9.2];
    for (let k = 0; k < 3; k++) { const p = oct(R(tower[k] + .001), tower[k]), q = oct(R(tower[k + 1]), tower[k + 1]);
      for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; b.pushQuad(0, p[i], p[j], q[j], q[i], tone(WOOD, i % 2 ? 1 : .96)); } }
    for (let i = 0; i < 8; i++) { const p = oct(2.64, 3.2)[i], q = oct(R(9.2) + .02, 9.2)[i]; addStrut(b, p, q, .085, DARK); }
    for (const y of [5.7, 9.12]) for (let i = 0; i < 8; i++) { const p = oct(R(y) + .05, y); addStrut(b, p[i], p[(i + 1) % 8], .08, DARK); }
    for (let i = 0; i < 8; i++) for (let y = 3.55; y < 9.1; y += .34) { const p = oct(R(y) + .012, y); ribbon(d, [p[i], p[(i + 1) % 8]], .035, tone(WOOD, .62)); }
    // Door in front with an arched head, small windows with white frames.
    const door = facet(1, .45, e => e), m = door.len / 2;
    door.bar(b, m - .72, m + .72, .12, 2.42, -.2, .1, 0xa79d8b); door.quad(b, m - .54, m + .54, .16, 2.2, .115, 0x6b4a34);
    for (const o of [-.27, 0, .27]) door.bar(d, m + o - .02, m + o + .02, .2, 2.16, .115, .13, 0x4a3324);
    for (const y of [.6, 1.7]) door.bar(d, m - .5, m + .5, y, y + .08, .115, .14, 0x3a3530); door.bar(d, m + .36, m + .42, 1.05, 1.25, .115, .19, 0xb9a36a);
    door.bar(b, m - .95, m + .95, 0, .14, .1, .75, 0x9d9484);
    const win = (i, y, w, h) => { const e = facet(i, y + h * .5, x => x), c = e.len / 2, lit = i === 1 || i === 3;
      e.bar(b, c - w / 2 - .1, c + w / 2 + .1, y - .1, y + h + .1, -.25, .1, 0xd4cec0); e.quad(b, c - w / 2, c + w / 2, y, y + h, .112, lit ? 0xf3d9a4 : 0x47555c, lit ? GLOW : 1);
      e.bar(d, c - .025, c + .025, y, y + h, .112, .14, 0xd4cec0); e.bar(d, c - w / 2, c + w / 2, y + h / 2 - .025, y + h / 2 + .025, .112, .14, 0xd4cec0); e.bar(d, c - w / 2 - .16, c + w / 2 + .16, y - .2, y - .1, .05, .2, DARK); };
    for (const i of [1, 3, 5, 7]) win(i, 3.95, .62, .95); for (const i of [1, 5]) win(i, 6.6, .5, .72);
    for (const i of [3, 7]) win(i, 1.2, .55, .8);
    // Gallery on struts round the tower.
    const G = 4.25, gy = 3.1, inner = oct(2.4, gy), outer = oct(G, gy);
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, up = p => [p[0], p[1] + .16, p[2]];
      b.pushQuad(0, up(inner[i]), up(inner[j]), up(outer[j]), up(outer[i]), DECK, [0, 1, 0]); b.pushQuad(0, inner[i], inner[j], outer[j], outer[i], tone(DECK, .7), [0, -1, 0]);
      b.pushQuad(0, outer[i], outer[j], up(outer[j]), up(outer[i]), DARK);
      const a = oct(2.92, 1.7)[i], c = oct(G - .15, gy - .02)[i]; addStrut(b, a, c, .075, DARK);
      for (let k = 1; k < 5; k++) { const f = k / 5, r0 = oct(2.4 + (G - 2.4) * f, gy + .172); ribbon(d, [r0[i], r0[j]], .03, tone(DECK, .62), { across: [Math.cos(OFF + (i + .5) / 8 * TAU), 0, Math.sin(OFF + (i + .5) / 8 * TAU)] }); }
      const g0 = up(oct(G - .1, gy)[i]), g1 = up(oct(G - .1, gy)[j]);
      ribbon(b, [[g0[0], g0[1] + 1, g0[2]], [g1[0], g1[1] + 1, g1[2]]], .1, SAIL); ribbon(b, [[g0[0], g0[1] + .5, g0[2]], [g1[0], g1[1] + .5, g1[2]]], .06, SAIL);
      addStrut(b, g0, [g0[0], g0[1] + 1.04, g0[2]], .055, SAIL);
      for (let k = 1; k < 8; k++) { const p = g0.map((v, n) => v + (g1[n] - v) * k / 8); ribbon(d, [[p[0], p[1], p[2]], [p[0], p[1] + .98, p[2]]], .045, SAIL, { across: [(g1[0] - g0[0]) / 3.2, 0, (g1[2] - g0[2]) / 3.2] }); }
    }
    // Cap: eight sided bell with a small finial.
    const cap = [[2.25, 9.05], [2.2, 9.3], [2.08, 9.9], [1.72, 10.5], [1.1, 11], [.35, 11.32], [.12, 11.6]];
    addPolyFrustum(b, { y0: 9, y1: 9.05, r0: 1.7, r1: 2.25, sides: 8, hex: DARK, capTop: false });
    for (let k = 0; k + 1 < cap.length; k++) addPolyFrustum(b, { y0: cap[k][1], y1: cap[k + 1][1], r0: cap[k][0], r1: cap[k + 1][0], sides: 8, hex: tone(DARK, 1.02 - k * .02), altHex: tone(DARK, .94), capTop: k === 5 });
    for (let k = 1; k < 5; k++) for (let i = 0; i < 8; i++) { const p = oct(cap[k][0] + .015, cap[k][1]); ribbon(d, [p[i], p[(i + 1) % 8]], .04, 0x3c2d22); }
    // Shaft, hub and four lattice sails, turned a little off the cross.
    const hy = 9.95, hz = 2.55; addStrut(b, [0, hy, 1.2], [0, hy, hz + .25], .2, DARK); addBox(b, -.45, .45, hy - .5, hy + .5, 1.6, 2.12, tone(DARK, 1.1), 0, { bottom: true });
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .5, c = Math.cos(a), s = Math.sin(a), at = (r, w, z = 0) => [c * r - s * w, hy + s * r + c * w, hz + z];
      const tip = 5.05; addStrut(b, at(0, 0), at(tip, 0), .075, SAIL);
      const w0 = .16, w1 = 1.12, r0 = .95, tilt = w => w * .16;
      for (const w of [w1, (w0 + w1) / 2]) ribbon(b, [at(r0, w, tilt(w)), at(tip - .05, w, tilt(w))], .07, SAIL, { across: [-s, c, .16] });
      ribbon(b, [at(r0, -.3, tilt(-.3)), at(tip - .05, -.3, tilt(-.3))], .06, SAIL, { across: [-s, c, .16] });
      const n = 13; for (let i = 0; i <= n; i++) { const r = r0 + (tip - .05 - r0) * i / n, p = [at(r, -.32, tilt(-.32)), at(r, w1, tilt(w1))]; ribbon(b, p, .055, SAIL, { across: [c, s, 0] }); }
      // Canvas half covered, so the blade reads from afar.
      b.pushQuad(0, at(r0, .12, -.03), at(tip - .1, .12, -.03), at(tip - .1, w1 - .04, .12), at(r0, w1 - .04, .12), 0xdad7ce, [0, 0, 1]);
      ribbon(d, [at(tip - .1, .1, .03), at(r0, w1, .2)], .03, tone(SAIL, .7), { across: [-s, c, 0] });
    }
    addBox(b, -.24, .24, hy - .24, hy + .24, hz - .16, hz + .22, DARK, 0, { bottom: true });
    // Low picket rail round the paving with a gap by the door, and lamps that light the tower.
    const ring = (a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return [Math.cos(a) * 6.05, .12, Math.sin(a) * 6.05]; });
    rail(d, ring(Math.PI / 2 + .35, Math.PI * 1.5 - .1), { h: .75, gap: 1.2, hex: DECK, bars: [.55, 1], r: .05 }); rail(d, ring(Math.PI * 1.5 + .1, TAU + Math.PI / 2 - .35), { h: .75, gap: 1.2, hex: DECK, bars: [.55, 1], r: .05 });
    for (const a of [.6, 2.54, 4.2, 5.3]) { const x = Math.cos(a) * 5.3, z = Math.sin(a) * 5.3; addBox(b, x - .16, x + .16, .1, .4, z - .16, z + .16, 0x4c4f50); addBox(b, x - .11, x + .11, .4, .47, z - .11, z + .11, 0xffe0a8, GLOW); }
    // Name stone without lettering beside the door.
    addBox(b, 2.75, 3.95, .1, .4, 4.0, 4.5, 0x8d877c); addBox(b, 2.9, 3.8, .4, 1.35, 4.1, 4.36, 0xa9a398);
  });
  return L;
}
