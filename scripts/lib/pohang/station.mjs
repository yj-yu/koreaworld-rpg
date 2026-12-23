// Pohang station (opened April 2015), main building beside the tracks. Published: ground
// station, three floors in the map data, 18 m. Estimated: the plan (110 m by 27 m, set parallel to
// the tracks from the simplified map outline), wave roof, glazing, canopy, doors, lettering.
import { surface, windowGrid, edge, tube, lathe, addBox, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { createLeveled, fence, letters, turnModel, lerp, rbox } from './common.mjs';

export function build() {
  const L = createLeveled({ matte: { rough: .6, metal: .12 }, emissive: [1, .87, .64] }), { b, d } = L;
  const PANEL = 0xc9ccca, DARK = 0x6d777d, STONE = 0xbdb8ad, FRAME = 0xd3d6d6, GLASSC = 0x4d6b7b, ROOF = 0xb4bbbf;
  // Local frame: x along the building, +z the front. Turned to the real heading at the end.
  const X = 55, zf = 13.5, zb = -13.5;
  // Wave roof: low at the north end, a long swell over the hall, a lifted south tip.
  const top = x => { const t = (x + X) / (2 * X); return 12.2 + 5.2 * Math.exp(-(((t - .56) / .24) ** 2)) + 3 * Math.max(0, t - .86) * 7 * Math.max(0, t - .86); };
  const roofY = (x, z) => top(x) + .5 - .9 * ((z + 1) / 16) ** 2 + .03 * (z - 2);
  const nx = 44, RX = X + 3, zF = zf + 4.4, zB = zb - 2.2;
  surface(b, (u, v) => { const x = lerp(-RX, RX, u), z = lerp(zF, zB, v); return [x, roofY(x, z) + .55, z]; }, nx, 7, ROOF);
  surface(b, (u, v) => { const x = lerp(-RX, RX, u), z = lerp(zB, zF, v); return [x, roofY(x, z), z]; }, nx, 5, 0xd3d1ca);
  for (let i = 0; i < nx; i++) for (const z of [zF, zB]) { const x0 = lerp(-RX, RX, i / nx), x1 = lerp(-RX, RX, (i + 1) / nx); b.pushQuad(0, [x0, roofY(x0, z), z], [x0, roofY(x0, z) + .55, z], [x1, roofY(x1, z) + .55, z], [x1, roofY(x1, z), z], 0xdadbd7); }
  for (const x of [-RX, RX]) for (let j = 0; j < 6; j++) { const z0 = lerp(zB, zF, j / 6), z1 = lerp(zB, zF, (j + 1) / 6); b.pushQuad(0, [x, roofY(x, z0), z0], [x, roofY(x, z0) + .55, z0], [x, roofY(x, z1) + .55, z1], [x, roofY(x, z1), z1], 0xdadbd7); }
  // Standing seams.
  for (let i = 1; i < 58; i++) { const x = lerp(-RX, RX, i / 58); for (let j = 0; j < 4; j++) { const z0 = lerp(zF, zB, j / 4), z1 = lerp(zF, zB, (j + 1) / 4); d.pushQuad(0, [x, roofY(x, z0) + .55, z0], [x, roofY(x, z0) + .64, z0], [x, roofY(x, z1) + .64, z1], [x, roofY(x, z1) + .55, z1], 0x9aa2a6); } }
  // Plinth and floor.
  addBox(b, -X - .3, X + .3, -5, .45, zb - .3, zf + .3, STONE);
  // Front: glazed hall in the middle, clad office ends.
  const H0 = -27, H1 = 34, bay = 3.05, lit = (i, k) => (i * 7 + k * 5) % 9 < (k ? 2 : 5);
  const levels = [.45, 4.6, 8.6, 12.6];
  for (const [z, s] of [[zf, 1], [zb, -1]]) {
    const n = Math.round((H1 - H0) / bay);
    for (let i = 0; i < n; i++) {
      const x0 = H0 + i * bay, x1 = x0 + bay;
      for (let k = 0; k < levels.length; k++) {
        const y0 = levels[k], t0 = roofY(x0, z) + .05, t1 = roofY(x1, z) + .05, a = k < 3 ? Math.min(levels[k + 1], t0) : t0, c = k < 3 ? Math.min(levels[k + 1], t1) : t1;
        if (Math.max(a, c) - y0 < .05) continue;
        const on = lit(i, k + (s < 0 ? 3 : 0));
        b.pushQuad(on ? GLOW : GLASS, [x0, y0, z - s * .1], [x0, a, z - s * .1], [x1, c, z - s * .1], [x1, y0, z - s * .1], on ? 0x5b7584 : GLASSC);
        // Transoms, plus one finer line per storey up close.
        if (k) addBox(b, x0, x1, y0 - .14, y0 + .14, z - s * .12, z + s * .1, FRAME);
        if (k < 3) addBox(d, x0, x1, (y0 + a) / 2 - .03, (y0 + a) / 2 + .03, z - s * .1, z + s * .02, FRAME);
        addBox(d, (x0 + x1) / 2 - .03, (x0 + x1) / 2 + .03, y0, Math.min(a, c), z - s * .1, z + s * .02, FRAME);
      }
      // Deep vertical fins catch the light like ribs of a wave.
      addBox(b, x0 - .09, x0 + .09, .45, roofY(x0, z) + .05, z - s * .1, z + s * (s > 0 ? .55 : .25), 0xdcdedb);
    }
    addBox(b, H1 - .09, H1 + .09, .45, roofY(H1, z) + .05, z - s * .1, z + s * .3, 0xdcdedb);
    // Clad ends: panel wall with window bands on two floors.
    for (const [x0, x1] of [[-X, H0], [H1, X]]) {
      const e = s > 0 ? edge([x0, z], [x1, z], 1) : edge([x1, z], [x0, z], 1), o = Math.sign(e.p(0, 0, 1)[2] - z) * s, q = o > 0 ? e : edge(s > 0 ? [x1, z] : [x0, z], s > 0 ? [x0, z] : [x1, z], -1);
      const E = o > 0 ? e : edge(s > 0 ? [x0, z] : [x1, z], s > 0 ? [x1, z] : [x0, z], -1);
      windowGrid(L, E, { y0: .45, y1: 11, rows: 3, cols: 7, wall: PANEL, glass: 0x48606e, frame: FRAME, pierW: .18, spandrel: .36, depth: .22, lit: (c, r) => (c * 5 + r * 3 + (x0 > 0)) % 7 === 0 && s > 0, glow: 0x5b7584 });
      for (let i = 0; i < 8; i++) { const a = lerp(x0, x1, i / 8), c = lerp(x0, x1, (i + 1) / 8); b.pushQuad(0, [a, 11, z], [a, roofY(a, z) + .05, z], [c, roofY(c, z) + .05, z], [c, 11, z], PANEL); }
      for (let i = 1; i < 7; i++) { const x = lerp(x0, x1, i / 7); addBox(d, x - .025, x + .025, 11, roofY(x, z), z, z + s * .02, 0x9da2a2); }
      for (const y of [.45, 4, 7.5, 11]) addBox(d, x0, x1, y - .025, y + .025, z, z + s * .025, 0x9da2a2);
    }
  }
  // Gable ends with a glazed slot.
  for (const s of [-1, 1]) {
    const x = s * X, c = 6;
    for (let j = 0; j < c; j++) {
      const z0 = lerp(zb, zf, j / c), z1 = lerp(zb, zf, (j + 1) / c), mid = j === 2 || j === 3;
      b.pushQuad(0, [x, .45, z0], [x, roofY(x, z0) + .05, z0], [x, roofY(x, z1) + .05, z1], [x, .45, z1], mid ? DARK : PANEL);
      if (mid) for (const y of [1.3, 5, 8.6]) { b.pushQuad(GLASS, [x + s * .04, y, z0 + .3], [x + s * .04, y + 2.8, z0 + .3], [x + s * .04, y + 2.8, z1 - .3], [x + s * .04, y, z1 - .3], 0x48606e); addBox(d, x, x + s * .09, y + 1.4 - .03, y + 1.4 + .03, z0 + .3, z1 - .3, FRAME); }
    }
    for (const y of [4, 7.5]) addBox(d, x, x + s * .025, y - .025, y + .025, zb, zf, 0x9da2a2);
  }
  // Long entrance canopy on slim columns with the station name standing on it.
  const cz0 = zf + .6, cz1 = zf + 7.4, cy = 4.75;
  addBox(b, -30, 38, cy, cy + .55, cz0, cz1, 0xd6d8d4, 0, { bottom: true });
  addBox(b, -30.04, 38.04, cy + .16, cy + .4, cz1 - .1, cz1 + .05, DARK);
  for (let x = -28; x <= 37; x += 6.5) { lathe(b, x, cz1 - .9, [[.34, .02], [.34, .3], [.2, .32], [.2, cy]], 0xcfd2d0, { sides: 12 }); addBox(b, x - 1.1, x + 1.1, cy - .04, cy - .02, cz0 + 2.4, cz0 + 2.65, 0xfff0cf, GLOW, { bottom: true }); addBox(d, x - .05, x + .05, cy - .3, cy, cz0, cz1 - .9, 0xb9bdbc); }
  addBox(b, -2.6, 10, cy + .55, cy + .7, cz1 - 1.5, cz1 - 1, DARK);
  letters(b, '포항역', 3.7, cy + .85, cz1 - .95, 3.1, 0xf2f1ea, GLOW, { gap: 1.14, w: .13 });
  for (const x of [-1.4, 1, 3.4, 5.9, 8.6]) { addBox(d, x - .04, x + .04, cy + .7, cy + 3.6, cz1 - 1.35, cz1 - 1.27, DARK); }
  for (const y of [1.3, 2.9]) addBox(d, -1.9, 9.3, cy + y - .04, cy + y + .04, cz1 - 1.3, cz1 - 1.22, DARK);
  // Automatic doors with vestibules, on the plinth.
  for (const x of [-14.7, 3.7, 22]) {
    addBox(b, x - 3.4, x + 3.4, .45, 3.5, zf - .05, zf + 1.6, 0x9aa3a6);
    for (let k = -2; k < 2; k++) { b.pushQuad(k === -1 || k === 0 ? GLOW : GLASS, [x + k * 1.6 + .08, .5, zf + 1.63], [x + k * 1.6 + .08, 3, zf + 1.63], [x + k * 1.6 + 1.52, 3, zf + 1.63], [x + k * 1.6 + 1.52, .5, zf + 1.63], k === -1 || k === 0 ? 0x5b7584 : GLASSC); addBox(d, x + k * 1.6 + .02, x + k * 1.6 + .1, .45, 3.05, zf + 1.6, zf + 1.68, FRAME); addBox(d, x + k * 1.6 + 1.3, x + k * 1.6 + 1.36, 1.2, 2, zf + 1.64, zf + 1.7, DARK); }
  }
  // Steps and ramp up from the forecourt.
  for (let k = 0; k < 3; k++) addBox(b, -31 - k * .35, 39 + k * .35, -3, .3 - k * .15 + .001, zf + .2, zf + 7.9 + k * .35, k % 2 ? 0xb3aea3 : 0xbbb6ab);
  for (let x = -29; x < 39; x += 2) d.pushQuad(0, [x - .015, .306, zf + .4], [x + .015, .306, zf + .4], [x + .015, .306, zf + 7.8], [x - .015, .306, zf + 7.8], 0x8f8b82, [0, 1, 0]);
  for (let z = 1.8; z < 8; z += 2) d.pushQuad(0, [-30.5, .307, zf + z - .015], [38.5, .307, zf + z - .015], [38.5, .307, zf + z + .015], [-30.5, .307, zf + z + .015], 0x8f8b82, [0, 1, 0]);
  // Yellow guide paving to the middle door, clear signs left blank.
  d.pushQuad(0, [3.55, .312, zf + 1.7], [3.85, .312, zf + 1.7], [3.85, .312, zf + 7.8], [3.55, .312, zf + 7.8], 0xc9a63c, [0, 1, 0]);
  for (const x of [-24, 31]) { addBox(b, x - 1.1, x + 1.1, 1.1, 3, zf + 1.1, zf + 1.3, 0x3d5a72); for (const k of [-1, 1]) addBox(d, x + k * .9 - .05, x + k * .9 + .05, .3, 1.1, zf + 1.15, zf + 1.25, DARK); }
  // Rail side: platform door canopy and wall lamps.
  addBox(b, -20, 28, 4.3, 4.6, zb - 2.6, zb - .3, 0xd6d8d4, 0, { bottom: true });
  // Roof plant behind the north crest.
  for (const [x, w] of [[-43, 5], [-35.5, 3.6]]) { const y = roofY(x, -4); addBox(b, x - w / 2, x + w / 2, y, y + 2, -6.5, -2.5, 0xa9afb1); for (let i = 0; i < 6; i++) addBox(d, x - w / 2 + .3, x + w / 2 - .3, y + .8 + i * .19, y + .86 + i * .19, -2.5, -2.44, DARK); }
  return turnModel(L, -.908, -.419);
}
