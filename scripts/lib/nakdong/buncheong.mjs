// Gimhae Buncheong ceramics museum, Jillye. Published (idomin.com 948949): exhibition rooms on
// two floors, separate kiln annex; the city's page gives the opening year 2009. Height 11 m:
// OpenStreetMap (ODbL). Plan, angle, the green roof edge, the sunk dark roof field and the low
// grey roofed east wing follow public aerial imagery (viewed only). No published description of
// the facade could be read, so the front side, facade, colours of the walls and yard are
// estimated and follow buncheong ware: grey clay, white slip lines, stamped rows.
import { addBox, addStrut, lathe, slab, ribbon, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, place, block } from './parts.mjs';

export const RY = .149, X = 15, Z0 = -12.1, Z1 = 4.9, Z2 = 12.3, W0 = -13.6, W1 = 13.4;
const CLAY = 0x9b9a90, SLIP = 0xd6d2c6, DARK = 0x6a6a63, GL = 0x475a63, LIT = 0xb5af98, BRICK = 0x8b8478, GREEN = 0x7fae8c, FIELD = 0x4f9a78;

/** Local +x looks north and +z east, where the low wing stands; the caller turns nothing. */
export function build() {
  const L = kit({ matte: { rough: .82, metal: .02 }, emissive: [1, .84, .58], seed: 31 });
  place(L, { ry: RY + Math.PI / 2 }, L => { const { b, d } = L, H = 10.6, R = 9.2;
    addBox(b, -X, X, -3, .45, Z0, Z1, 0x7c776d); addBox(b, W0, W1, -3, .45, Z1, Z2, 0x7c776d);
    // Outer walls of the tall block and of the wing, one bay pattern for both.
    const walls = [[[-X, Z1], [X, Z1], 5.3, H], [[X, Z1], [X, Z0], .45, H], [[X, Z0], [-X, Z0], .45, H], [[-X, Z0], [-X, Z1], .45, H], [[W0, Z2], [W1, Z2], .45, 5.4], [[W1, Z2], [W1, Z1], .45, 5.4], [[W0, Z1], [W0, Z2], .45, 5.4]];
    walls.forEach(([p, q, y0, y1], f) => { const e = edge(p, q, -1), wing = f > 3;
      e.quad(b, 0, e.len, y0, y1, 0, CLAY); e.bar(b, 0, e.len, y1 - .85, y1, 0, .14, wing ? SLIP : GREEN);
      if (y0 < 1) { e.quad(b, 0, e.len, .45, 1.35, .03, BRICK); e.bar(b, 0, e.len, 1.35, 1.47, 0, .1, SLIP); for (let k = 1; k < 6; k++) e.quad(d, 0, e.len, .45 + k * .15, .463 + k * .15, .042, 0x6d685e); }
      if (!wing && y0 < 1) { e.bar(b, 0, e.len, 4.75, 5.75, 0, .07, 0x83837a); for (const y of [4.75, 5.68]) e.bar(b, 0, e.len, y, y + .1, .07, .14, SLIP);
        const m = Math.round(e.len / .75), n = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]); for (let i = 0; i < m; i++) for (let r = 0; r < 2; r++) { const s = (i + .5 + r * .5) * e.len / m, y = 5.06 + r * .36; if (s < e.len - .2) (r || i % 2 ? d : b).pushQuad(0, ...[[-.14, 0], [0, -.14], [.14, 0], [0, .14]].map(([u, v]) => e.p(s + u, y + v, .078)), SLIP, n); } }
      const n = Math.round(e.len / 2.4), w = e.len / n;
      for (let i = 1; i < n; i++) for (const [a, c] of wing ? [[1.47, 4.55]] : y0 > 1 ? [[5.5, 9.75]] : [[1.47, 4.75], [5.78, 9.75]]) e.quad(d, i * w - .02, i * w + .02, a, c, .012, DARK);
      for (let i = 0; i < n; i++) { const door = f === 4 && i > 3 && i < 7, lit = (i + f) % 4 === 1; for (const [a, c, on] of wing ? [[1.75, 4.1, f === 4 || i % 2]] : y0 > 1 ? [[6.6, 9, i % 2]] : [[1.9, 4.2, i % 3 !== 1], [6.5, 9, i % 2]]) { if (!on) continue; const g = door ? .12 : .5, u = i * w + g, v = (i + 1) * w - g, lo = door ? .5 : a;
        e.quad(b, u, v, lo, c, .035, lit || door && i === 5 ? LIT : GL, lit || door && i === 5 ? GLOW : GLASS); for (const [s0, s1, h0, h1] of [[u - .1, v + .1, lo - .12, lo], [u - .1, v + .1, c, c + .1]]) e.bar(b, s0, s1, h0, h1, 0, .16, DARK); for (const s of [u - .1, v]) e.bar(d, s, s + .1, lo, c, 0, .16, DARK); e.bar(d, (u + v) / 2 - .03, (u + v) / 2 + .03, lo, c, .035, .09, DARK); e.bar(d, u, v, c - .7, c - .64, .035, .09, DARK); } } });
    // Tall block roof: broad flat green edge, sunk field with dark ribbed sheet to the north and green paint to the south.
    const o = [[-X - .15, Z0 - .15], [X + .15, Z0 - .15], [X + .15, Z1 + .15], [-X - .15, Z1 + .15]], h = [[-X + 1.7, Z0 + 1.7], [X - 4.2, Z0 + 1.7], [X - 4.2, Z1 - 1.5], [-X + 1.7, Z1 - 1.5]];
    slab(b, o, H, 0x9cc7a6, { holes: [h] }); h.forEach((p, i) => { const e = edge(p, h[(i + 1) % 4], -1); e.quad(b, 0, e.len, R, H, 0, GREEN); });
    const mid = -2.6; slab(b, [[-X + 1.7, Z0 + 1.7], [mid, Z0 + 1.7], [mid, Z1 - 1.5], [-X + 1.7, Z1 - 1.5]], R, FIELD); slab(b, [[mid, Z0 + 1.7], [X - 4.2, Z0 + 1.7], [X - 4.2, Z1 - 1.5], [mid, Z1 - 1.5]], R + .02, 0x47605c);
    addBox(b, mid - .1, mid + .1, R, R + .3, Z0 + 1.7, Z1 - 1.5, GREEN);
    for (let k = 0; k < 6; k++) addBox(k % 2 ? d : b, mid + 1.1 + k * 2.1, mid + 1.7 + k * 2.1, R, R + .55, Z0 + 2.3, Z1 - 2.1, 0x5d7672); for (let k = 0; k < 4; k++) { addBox(b, -9.6 + k * 1.5, -8.8 + k * 1.5, R, R + .8, -4.2, -3.3, 0x6f7f78); lathe(d, -9.2 + k * 1.5, -3.75, [[.3, R + .8], [.26, R + .92], [0, R + .95]], DARK, { sides: 10 }); }
    // Wing roof: grey sheet with seams, pale end bay, thin kerb.
    slab(b, [[W0, Z1], [W1 - 3.4, Z1], [W1 - 3.4, Z2], [W0, Z2]], 5.42, 0x7e8684); slab(b, [[W1 - 3.4, Z1], [W1 + .1, Z1], [W1 + .1, Z2 + .1], [W1 - 3.4, Z2 + .1]], 5.46, 0xd9dbd6); for (let k = 1; k < 18; k++) ribbon(k % 3 ? d : b, [[W0 + k * 1.3, 5.44, Z1], [W0 + k * 1.3, 5.44, Z2]], .07, 0x6a7270, { across: [1, 0, 0] });
    // Glazed way in under a thin steel hood, steps and two large jars.
    const x0 = W0 + 4 * 27 / 11, x1 = W0 + 7 * 27 / 11, xm = (x0 + x1) / 2; addBox(b, x0 - .6, x1 + .6, 4.3, 4.5, Z2, Z2 + 2.6, 0x5c5f5a, 0, { bottom: true }); for (const x of [x0 - .3, x1 + .3]) addStrut(b, [x, -1, Z2 + 2.3], [x, 4.3, Z2 + 2.3], .08, 0x50534f);
    for (let i = 0; i < 3; i++) addBox(b, x0 - .4 - i * .3, x1 + .4 + i * .3, -1.5, .45 - i * .15, Z2, Z2 + 2.4 + i * .36, 0x9f998e); for (const x of [xm - .12, xm + .12]) addBox(d, x - .02, x + .02, 1.1, 2, Z2 + .09, Z2 + .15, 0xb9bcb8);
    const jar = (x, z, k, y, p, col, band) => { block(b, x, -1.5, z, 1.3 * k, 1.5 + y, 1.3 * k, 0x8b867b); const P = p.map(([r, h]) => [r * k, y + h * k]); P.slice(1).forEach((v, i) => lathe(b, x, z, [P[i], v], band.includes(i) ? SLIP : col, { sides: 16 })); };
    jar(x0 - 3, Z2 + 1.9, 1.15, .5, [[.36, 0], [.42, .1], [.72, .7], [.8, 1.1], [.7, 1.5], [.36, 1.85], [.28, 2.05], [.42, 2.2], [.34, 2.2]], 0x8e8f86, [2, 3]);
    jar(x1 + 3, Z2 + 1.9, 1.1, .5, [[.3, 0], [.34, .1], [.5, .35], [.86, .8], [1, 1.15], [.94, 1.15], [.4, .5]], 0x9a978b, [3, 4]);
  });
  return L;
}
