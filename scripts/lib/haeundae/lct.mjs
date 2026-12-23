// Haeundae LCT Landmark Tower. Same metal, glass and crown language as scripts/gen-lct.mjs uses for its neighbours.
import { createLeveled, slab, walls, tube, addBox, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';

// Outline of the tower part in the map (ODbL), the same ring as in gen-lct.mjs.
export const LCT_PLAN = [[-23.9, -34.7], [-6.3, -42.3], [3.3, -31.5], [7.7, -14.8], [34.5, -23.4], [44.9, -7.3], [16.6, 10.9], [8.3, 39.8], [-5.6, 40.8], [-7.2, 32.7], [-16.8, 33.5], [-26.3, 24.8], [-13.5, -5.8], [-15.6, -20.9]];
const METAL = 0xb4c3ca, DARK = 0x293d50, LINE = 0x8fa4b0, TOP = 411.6, BASE = 9, PEAK = 399.6, FLOORS = 98;

export function lct() {
  const L = createLeveled({ emissive: [1, .8, .52], matte: { rough: .5, metal: .2 }, glass: { rough: .24, metal: .3 }, seed: 101 }), { b, d } = L;
  const rand = mulberry32(267112), plan = LCT_PLAN, span = (PEAK - BASE) / FLOORS;
  const cap = plan.map(([x, z]) => TOP - Math.max(0, 34 - Math.hypot(x, z)) * .3);
  const top = Math.max(...cap);
  walls(plan, (e, i) => {
    const { len } = e, bays = Math.max(1, Math.round(len / 2.6)), w = len / bays, j = (i + 1) % plan.length;
    const face = (s0, s1, y0, y1, o, hex, m = 0, k = b) => e.quad(k, s0, s1, y0, y1, o, hex, m);
    face(0, len, -6, BASE, 0, DARK);
    // Glass in tall strips, each a little different in tint.
    const steps = 7;
    for (let c = 0; c < bays; c++) for (let r = 0; r < steps; r++) {
      const t = Math.floor(rand() * 22), hex = ((0x3e + t) << 16) | ((0x60 + t) << 8) | (0x76 + t);
      face(c * w, (c + 1) * w, BASE + (PEAK - BASE) * r / steps, BASE + (PEAK - BASE) * (r + 1) / steps, 0, hex, GLASS);
    }
    // One slab edge per floor. Refuge and plant floors read as dark belts.
    for (let f = 0; f < FLOORS; f++) {
      const y = BASE + f * span;
      if ([20, 45, 70].includes(f)) { face(0, len, y, y + span * 1.1, .14, DARK); e.bar(b, 0, len, y + span * 1.1, y + span * 1.1 + .5, 0, .24, METAL); }
      else face(0, len, y, y + .62, .08, LINE);
    }
    for (let c = 0; c <= bays; c++) face(Math.max(0, c * w - .06), Math.min(len, c * w + .06), BASE, PEAK, .13, METAL);
    if (len > 14) for (const f of [.07, .93]) e.bar(b, len * f - .22, len * f + .22, BASE, PEAK, 0, .34, METAL);
    // Rooms lit at night (estimated).
    const n = Math.round(bays * 4.6);
    for (let k = 0; k < n; k++) {
      const c = Math.floor(rand() * bays), f = Math.floor(rand() * (FLOORS - 6)), y = BASE + f * span;
      if ([20, 45, 70].includes(f)) continue;
      face(c * w + .14, (c + 1) * w - .14, y + .75, y + span - .5, .05, rand() < .8 ? 0x8d8b7c : 0x768791, GLOW);
    }
    // Observation floors 98 to 100.
    for (const [y0, y1] of [[PEAK - 11.6, PEAK - 11.2], [PEAK - 7.6, PEAK - 7.2], [PEAK - 3.6, PEAK - 3.2]]) face(.4, len - .4, y0, y1, .17, 0xe9d5ab, GLOW);
    // Slanted crown.
    const rim = (t, h, o) => { const p = e.p(len * t, 0, o); return [p[0], cap[i] * (1 - t) + cap[j] * t + h, p[2]]; };
    const at = (t, y, o = 0) => e.p(len * t, y, o);
    b.pushQuad(0, at(0, PEAK), rim(0, 0, 0), rim(1, 0, 0), at(1, PEAK), 0x4a6276);
    b.pushQuad(GLOW, rim(0, -1.6, .2), rim(0, -.35, .2), rim(1, -.35, .2), rim(1, -1.6, .2), 0x9fc3e6);
    tube(b, [rim(0, 0, .08), rim(1, 0, .08)], .24, METAL, { sides: 4 });
    for (let c = 0; c < bays; c++) tube(d, [at(c / bays, PEAK, .1), rim(c / bays, 0, .1)], .1, METAL, { sides: 3 });
    // Lower floors up close: transoms, tall lobby glass, entrance canopies.
    for (let f = 0; f < 14; f++) { const y = BASE + f * span; e.bar(d, 0, len, y + 1.55, y + 1.64, 0, .1, METAL); }
    for (let c = 0; c < bays; c++) {
      const on = (c * 3 + i) % 4 === 0;
      face(c * w + .12, (c + 1) * w - .12, .5, 6.6, .06, on ? 0xb8a686 : 0x4d6d7f, on ? GLOW : GLASS);
      e.bar(b, c * w - .1, c * w + .1, 0, 7.4, 0, .3, METAL);
      e.bar(d, c * w + .1, (c + 1) * w - .1, 3.3, 3.42, 0, .16, METAL);
      e.bar(d, c * w + w / 2 - .04, c * w + w / 2 + .04, .5, 6.6, 0, .12, METAL);
    }
    e.bar(b, 0, len, -.4, .5, 0, .2, 0x6f7a80);
    e.bar(b, 0, len, 7.4, BASE, 0, .42, METAL);
    if ([0, 4, 7].includes(i)) { e.bar(b, 2, len - 2, 4.6, 5, 0, 4.2, 0xc8cdcf); for (const s of [2.5, len - 2.5]) e.bar(d, s - .12, s + .12, 0, 4.6, 3.6, 3.84, METAL); }
  });
  // Roof deck between the three wing tips, with plant and a maintenance crane.
  slab(b, plan, PEAK, 0x56636c);
  addBox(b, -6, 7, PEAK, PEAK + 5.2, -8, 6, 0x5d6b75);
  for (let k = 0; k < 4; k++) addBox(d, -5 + k * 3, -3 + k * 3, PEAK + 5.2, PEAK + 6.3, -4, 2, 0x4b565e);
  tube(b, [[-1, PEAK + 5.2, -6], [-1, PEAK + 7.4, -6]], .5, METAL, { sides: 6 });
  tube(b, [[-1, PEAK + 7.4, -6], [12, PEAK + 9.2, -9]], .3, METAL, { sides: 4 });
  for (const k of [1, 5, 7]) addBox(b, plan[k][0] * .97 - .25, plan[k][0] * .97 + .25, cap[k] - .4, top, plan[k][1] * .97 - .25, plan[k][1] * .97 + .25, 0xd96a5a, GLOW);
  return { L, coll: [{ pts: plan, h: TOP }] };
}
