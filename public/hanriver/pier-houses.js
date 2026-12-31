// Buildings on the pontoons of the river bus piers, drawn by ./han-water.js into the one mesh of the piers (no draw call of their own).
// From the city: one storey at Magok and Oksu and at the temporary pier of Seoul Forest (35 x 15 m), three storeys with a lift at the other
// five; 40 x 10 m; a large glass building with horizontal lines, and a roof open to the public.
// ESTIMATES: heights, colours, the grid of the glass, the terraces, the core with stairs and lift, and the place on the pontoon. No sign, logo or tenant.
// Axes: x along the pier, z across it with +z = the river, y metres above the deck.
import { kit, poly, block as solid, PAINT, DECK, STEEL, LAMP, CABIN } from '../traffic-ext/boat-geometry.js';
const { min, max, round } = Math;

const LOW = /마곡|옥수|서울숲/, H1 = 4.2, H2 = 3.7, PLATE = 0.42, OUT = 1.3, CORE = 5.2, HEAD = 2.7;
/** Size and place of the building of a pier p (half width of its pontoon: b), or null */
export function pierHouse(p, b) {
  if (p.kind !== 'bus') return null;
  // the pontoon of Oksu is narrow: a shallower house leaves room for the boarding platform
  const wide = /서울숲/.test(p.name), a = min(wide ? 17.5 : 20, p.hl + 0.5), w = wide ? 7 : b < 8 ? 4 : 5, floors = LOW.test(p.name) ? 1 : 3;
  // a little nearer to the land, with a way of at least 2 m left all round
  return { a, w, z: -max(0, min(3, b - w - 2)), floors, top: H1 + (floors - 1) * H2 };
}
/** What stops people: walls, roof, terraces and core, in the axes of the solids of ../harbours/river.js (ahead = x, side = -z) */
export function houseSolids(h) {
  const box = (x0, x1, z0, z1, low, top) => ({ low, top, pts: [[-z1, x0], [-z0, x0], [-z0, x1], [-z1, x1]] }), { a, w, z } = h, out = [box(-a, a, z - w, z + w, -0.1, h.top)];
  for (let k = 1; k <= h.floors; k++) { const y = H1 + (k - 1) * H2; out.push(box(-a, a, z + w - 0.1, z + w + OUT, y - PLATE, y)); }
  out.push(box(-a + 0.3, -a + CORE, z - w + 0.3, z + 1, h.top, h.top + HEAD)); return out;
}
const WHITE = [0.8, 0.81, 0.8], CONC = [0.55, 0.56, 0.56], FRAME = [0.1, 0.11, 0.12], GLASS = [0.06, 0.1, 0.12], WOOD = [0.33, 0.2, 0.11], RAILING = [0.3, 0.36, 0.38], ALU = [0.62, 0.65, 0.66];
const tint = r => GLASS.map((v, i) => v * (0.7 + 1.3 * r) + [0.02, 0.03, 0.035][i]); // panes differ a little: blinds, light rooms, dark rooms
/** near: a second kit for the thin bars (mullions, rail posts, handles), which only show from near */
export function buildHouse(h, near = null) {
  const block = (G, ...o) => solid(near && (o[3] < 0.15) + (o[4] < 0.15) + (o[5] < 0.15) > 1 ? near : G, ...o);
  const G = kit(0), { a, w, z, floors, top } = h, z0 = z - w, z1 = z + w, x0 = -a + CORE, n = round((a - x0) / 2.1), step = (a - x0) / n, rand = i => { const v = Math.sin(i * 12.9898 + a * 78.233) * 43758.5453; return v - Math.floor(v); };
  const face = (P, col, m, out) => poly(G, P, col, m, out);
  for (let f = 0; f < floors; f++) {
    const y0 = f ? H1 + (f - 1) * H2 : 0, y1 = H1 + f * H2 - PLATE, on = f ? 0.55 : 0.8;
    // glass from floor to floor, lit unevenly at night, one bay each
    for (let k = 0; k < n; k++) for (const s of [1, -1]) { const u = x0 + k * step, v = u + step, zz = s > 0 ? z1 : z0; face([[u, y0, zz], [v, y0, zz], [v, y1, zz], [u, y1, zz]], tint(rand(k * 3 + f * 17 + (s > 0 ? 5 : 61))), [CABIN[0], on * (0.35 + 0.65 * rand(k + f * 31 + (s > 0 ? 0 : 97)))], [0, 0, s]); }
    face([[a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0]], GLASS, [CABIN[0], on * 0.7], [1, 0, 0]);
    for (let k = 0; k <= n; k++) for (const s of [1, -1]) block(G, x0 + k * step, y0, (s > 0 ? z1 : z0) + s * 0.05, 0.08, y1 - y0, 0.14, ALU);
    for (let k = 1; k < 4; k++) block(G, a + 0.05, y0, z0 + (z1 - z0) * k / 4, 0.14, y1 - y0, 0.08, ALU);
    for (const s of [1, -1]) block(G, (x0 + a) / 2, y0 + (f ? 1.05 : 2.55), (s > 0 ? z1 : z0) + s * 0.04, a - x0, 0.07, 0.1, ALU); // transom, over the doors below
    // plate over the storey: a pale band all round, a terrace deck on the river side, light under its edge
    const yp = y1, zf = z1 + OUT, roof = f === floors - 1;
    block(G, 0, yp, (z0 - 0.45 + zf) / 2, 2 * a + 0.9, PLATE, zf - z0 + 0.45, WHITE);
    face([[-a - 0.4, yp + PLATE + 0.004, z0 - 0.4], [a + 0.4, yp + PLATE + 0.004, z0 - 0.4], [a + 0.4, yp + PLATE + 0.004, zf - 0.05], [-a - 0.4, yp + PLATE + 0.004, zf - 0.05]], roof ? WOOD : CONC, DECK, [0, 1, 0]);
    for (const zz of [z1 + 0.35, z0 - 0.25]) face([[-a, yp - 0.005, zz - 0.05], [a, yp - 0.005, zz - 0.05], [a, yp - 0.005, zz + 0.05], [-a, yp - 0.005, zz + 0.05]], WHITE, LAMP, [0, -1, 0]);
    // glass railing along the river side, all round on the roof
    const yr = yp + PLATE, run = (ax, az, bx, bz) => { const lx = Math.abs(bx - ax), lz = Math.abs(bz - az), m = max(1, round(max(lx, lz) / 3.6)); block(G, (ax + bx) / 2, yr + 0.08, (az + bz) / 2, lx + 0.02, 0.9, lz + 0.02, RAILING, [0.12, 0]); block(G, (ax + bx) / 2, yr + 1.05, (az + bz) / 2, lx + 0.07, 0.06, lz + 0.07, WHITE, STEEL); for (let k = 0; k <= m; k++) block(G, ax + (bx - ax) * k / m, yr, az + (bz - az) * k / m, 0.06, 1.06, 0.06, FRAME, STEEL); };
    run(-a - 0.3, zf - 0.12, a + 0.3, zf - 0.12); if (roof) { run(-a - 0.3, z0 - 0.3, a + 0.3, z0 - 0.3); for (const x of [-a - 0.3, a + 0.3]) run(x, z0 - 0.3, x, zf - 0.12); }
  }
  // columns that carry the terraces, and the doors: two sliding leaves with a frame, on both sides
  for (let k = 0; k <= 5; k++) block(G, -a + 0.4 + (2 * a - 0.8) * k / 5, 0, z1 + OUT - 0.35, 0.2, top - PLATE, 0.2, WHITE);
  for (const s of [1, -1]) for (const x of [x0 + step * 2, x0 + step * (n - 3)]) { const zz = (s > 0 ? z1 : z0) + s * 0.13; block(G, x + step, 2.5, zz, step * 2 + 0.1, 0.22, 0.16, WHITE); for (const e of [0, 2]) block(G, x + step * e, 0, zz, 0.1, 2.5, 0.16, WHITE); for (const e of [-0.12, 0.12]) block(G, x + step + e, 0.95, zz + s * 0.06, 0.03, 0.5, 0.05, WHITE, STEEL); }
  // core with stairs and lift at one end: solid walls with horizontal lines, and its head on the roof
  block(G, -a + CORE / 2, 0, z, CORE, top - PLATE, 2 * w, CONC); for (let y = 0.7; y < top - 1; y += 0.7) for (const s of [1, -1]) block(G, -a + CORE / 2, y, z + s * (w + 0.01), CORE - 0.02, 0.05, 0.04, FRAME);
  block(G, -a + (CORE + 0.3) / 2, top, z0 + 0.3 + (w + 0.7) / 2, CORE - 0.3, HEAD - 0.2, w + 0.7, CONC); block(G, -a + (CORE + 0.3) / 2, top + HEAD - 0.2, z0 + 0.3 + (w + 0.7) / 2, CORE + 0.2, 0.2, w + 1.2, WHITE); block(G, -a + CORE + 0.02, top, z - w * 0.35, 0.06, 2.1, 1, FRAME);
  // roof: benches and planting boxes
  for (let k = 0; k < 4; k++) { const x = x0 + 3 + (a - x0 - 6) * k / 3; block(G, x, top, z + w * 0.45, 2.2, 0.45, 0.5, WOOD); block(G, x, top, z0 + 0.6, 3, 0.5, 0.7, WHITE); block(G, x, top + 0.5, z0 + 0.6, 2.8, 0.45, 0.5, [0.06, 0.14, 0.035], DECK); }
  return G;
}
/** A kit H in the axes of the house into the arrays G of han-water.js (world axes): c, u of the pier p, river = +1 or -1, y = deck */
export function addKit(G, p, H, river, y) {
  const [cx, cz] = p.c, ux = p.u[0] * river, uz = p.u[1] * river, o = G.p.length / 3, count = H.p.length / 3; while (G.s.length < 2 * o) G.s.push(0.85, 0);
  for (let i = 0; i < count; i++) { const k = 3 * i, x = H.p[k], z = H.p[k + 2], a = H.n[k], c = H.n[k + 2]; G.p.push(cx + ux * x - uz * z, y + H.p[k + 1], cz + uz * x + ux * z); G.n.push(ux * a - uz * c, H.n[k + 1], uz * a + ux * c); G.c.push(H.c[k], H.c[k + 1], H.c[k + 2]); G.s.push(H.s[2 * i], H.s[2 * i + 1]); }
  for (const i of H.i) G.i.push(o + i);
}
