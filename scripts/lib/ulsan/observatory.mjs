// Ulsan Bridge Observatory: leaf shaped base with a roof terrace and a round tower.
import { lathe, slab, tube, walls, railing, addBox, GLASS, GLOW } from '../leveled-kit.mjs';
import { circle, grow, ringWall, ringRail, TAU } from './shared.mjs';

// OSM outline, local metres. The south end is round.
const PLAN = [[-12.4, -24.3], [-4.3, -26.2], [-2.6, -20], [-2.9, -27.8], [4.7, -29.6], [8.4, -5.8], [12.1, 18], [11.7, 20.9], [10.2, 23.2], [7.1, 25.2], [4.2, 25.9], [1.2, 25.2], [-1, 23.6], [-2.6, 21.2], [-6.1, 5.2], [-10.7, -1.3], [-9.1, -9.3]];
const WHITE = 0xd6d6d1, PALE = 0xbfc3c3, STONE = 0x9b968c, GL = 0x5c7c8e, DARK = 0x59636a;

export function observatory(L) {
  const { b, d } = L, H1 = 5.2;
  // Base: stone plinth, glass front between white piers, deep roof edge.
  ringWall(b, grow(PLAN, .25), -7, .25, STONE); slab(b, grow(PLAN, .25), .25, 0xa9a59b);
  walls(PLAN, (e, i) => {
    const n = Math.max(1, Math.round(e.len / 3)), w = e.len / n, solid = [0, 2, 3].includes(i);
    if (solid) { e.quad(b, 0, e.len, .25, H1, -.4, i === 0 ? 0xa39c90 : WHITE); }
    else {
      e.quad(b, 0, e.len, .25, 4.3, -.4, GL, GLASS); e.quad(b, 0, e.len, 4.3, H1, -.4, WHITE);
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len, Math.max(0, k * w)); e.bar(b, s - .12, s + .12, .25, H1, -.4, -.12, WHITE); }
      for (let k = 0; k < n; k++) { e.bar(d, k * w + .12, (k + 1) * w - .12, 2.9, 2.98, -.4, -.3, DARK); e.bar(d, (k + .5) * w - .03, (k + .5) * w + .03, .25, 4.3, -.4, -.3, DARK); }
    }
  });
  // Warm strips inside the cafe, seen through the glass line at night.
  walls(PLAN, (e, i) => { if ([5, 14, 15].includes(i)) e.bar(b, .6, e.len - .6, 4.02, 4.2, -.39, -.3, 0xdfe9ee, GLOW); });
  const eave = grow(PLAN, .5);
  ringWall(b, eave, H1, H1 + .75, WHITE); slab(b, eave, H1, PALE, { down: true });
  slab(b, eave, H1 + .75, 0xa58f73);
  const rail = grow(PLAN, .25), y = H1 + .75;
  railing(d, [...rail, rail[0]].map(([x, z]) => [x, y, z]), { h: 1.15, gap: 2.2, bars: 3, hex: 0xb9c0c2 });
  walls(rail, e => e.quad(b, 0, e.len, y + 1.12, y + 1.2, 0, 0xb9c0c2));
  // Deck boards and seats on the terrace.
  for (const [x, z] of [[2, 14], [5, 19], [0, -14], [5, -13]]) { addBox(d, x - 1.1, x + 1.1, y, y + .42, z - .25, z + .25, 0x7c6148); }
  // Entrance canopy on the east side.
  addBox(b, 7.2, 12.6, 3.3, 3.55, -4, 3, WHITE, 0, { bottom: true });
  for (const z of [-3.4, 2.4]) tube(b, [[12.1, -4, z], [12.1, 3.3, z]], .11, 0x8f989c, { sides: 8 });
  addBox(b, 8.6, 14, -5, .12, -4, 3, 0xa9a59b);

  // Shaft: two white shells with a glass lift slot on the east and west.
  const S = 40, shaft = [[4.3, .25], [3.75, 9], [3.5, 22], [3.55, 34], [3.9, 41]];
  const slot = .3;
  for (const a of [Math.PI / 2, -Math.PI / 2]) lathe(b, 0, 0, shaft, WHITE, { sides: 14, from: a - Math.PI / 2 + slot, to: a + Math.PI / 2 - slot });
  for (const a of [0, Math.PI]) {
    lathe(b, 0, 0, shaft.map(([r, h]) => [r - .3, h]), GL, { sides: 4, bucket: GLASS, from: a - slot, to: a + slot });
    for (const s of [-slot, slot]) tube(b, shaft.map(([r, h]) => [Math.cos(a + s) * r, h, Math.sin(a + s) * r]), .16, PALE, { sides: 5 });
    tube(b, shaft.map(([r, h]) => [Math.cos(a) * (r - .22), h, Math.sin(a) * (r - .22)]), .05, 0xcfe6f5, { sides: 4, bucket: GLOW });
    for (let h = 2.5; h < 40; h += 2.5) { const r = 3.45; tube(d, [-slot, 0, slot].map(s => [Math.cos(a + s) * r, h, Math.sin(a + s) * r]), .06, DARK, { sides: 4 }); }
  }
  // Panel joints on the shells.
  for (const h of [12, 18, 24, 30, 36]) for (const a of [0, Math.PI]) {
    const k = shaft.findIndex(v => v[1] > h), [r0, y0] = shaft[k - 1], [r1, y1] = shaft[k], r = r0 + (r1 - r0) * (h - y0) / (y1 - y0) + .015;
    tube(d, Array.from({ length: 11 }, (_, i) => a + slot + (Math.PI - 2 * slot) * i / 10).map(t => [Math.cos(t) * r, h, Math.sin(t) * r]), .035, 0xa9adac, { sides: 4 });
  }
  // Head: flared soffit, leaning glass ring, open deck and a crown ring.
  lathe(b, 0, 0, [[3.9, S], [4.6, 42.6], [6.2, 45], [8.1, 46.6], [8.7, 47.4]], WHITE, { sides: 32 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, at = (r, h) => [Math.cos(a) * r, h, Math.sin(a) * r]; tube(d, [at(4.0, 40.1), at(4.68, 42.55), at(6.28, 44.95), at(8.16, 46.5)], .09, PALE, { sides: 4 }); }
  lathe(b, 0, 0, [[8.7, 47.4], [8.85, 48.1]], PALE, { sides: 32 });
  lathe(b, 0, 0, [[8.65, 48.1], [9.45, 52.2]], GL, { sides: 32, bucket: GLASS });
  lathe(b, 0, 0, [[8.76, 48.12], [8.84, 48.36]], 0xcfe6f5, { sides: 32, bucket: GLOW });
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, at = (r, h) => [Math.cos(a) * r, h, Math.sin(a) * r]; tube(i % 2 ? d : b, [at(8.7, 48.1), at(9.5, 52.2)], .07, 0xe0e0dc, { sides: 4 }); }
  tube(d, circle(0, 0, 8.9, 32).map(([x, z]) => [x, 49.3, z]), .05, 0xe0e0dc, { sides: 4, closed: true });
  lathe(b, 0, 0, [[9.45, 52.2], [9.9, 52.5], [9.9, 53.2], [9.6, 53.5]], WHITE, { sides: 32 });
  slab(b, circle(0, 0, 9.6, 32), 53.5, 0x9a9a92);
  lathe(b, 0, 0, [[9.35, 53.5], [9.35, 54.75]], 0x86a6b4, { sides: 32, bucket: GLASS });
  ringRail(d, 0, 0, 9.35, 53.5, 1.3, { n: 32, bars: 1, hex: 0xc8cccb, t: .035 });
  lathe(b, 0, 0, [[3.4, 53.5], [3.4, 57.2]], WHITE, { sides: 20 });
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) lathe(b, 0, 0, [[3.45, 53.6], [3.45, 55.9]], 0x465a66, { sides: 3, bucket: GLASS, from: a - .22, to: a + .22 });
  lathe(b, 0, 0, [[3.4, 57.2], [6.6, 57.9], [6.7, 58.25], [0, 59.3]], WHITE, { sides: 32 });
  tube(b, circle(0, 0, 6.72, 32).map(([x, z]) => [x, 58.05, z]), .07, 0xcfe6f5, { sides: 4, closed: true, bucket: GLOW });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, c = Math.cos(a), s = Math.sin(a); tube(b, [[c * 6.1, 53.5, s * 6.1], [c * 6.1, 57.8, s * 6.1]], .1, PALE, { sides: 6 }); }
  tube(b, [[0, 59.2, 0], [0, 61.4, 0], [0, 63, 0]], t => .14 - t * .09, 0xb4b9ba, { sides: 6 });
}
