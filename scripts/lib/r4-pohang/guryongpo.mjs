// Guryongpo harbour: open auction hall, the tall ice and cold store building
// and a squid boat on the hard. Local frame: x along the pier (south east),
// z toward the basin (south west).
import { createLeveled, addBox, addStrut, addPolyFrustum, edge, slab, ribbon, surface, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place } from './hanok.mjs';

export const PIER = { ry: -.839 };
const STEEL = 0x8f9a9e, ROOF = 0x4f7f9c, ROOF2 = 0x477390, CONC = 0xb4b1a8, WHITE = 0xd3d2cb, DARK = 0x53595c, BLUE = 0x2f6795;

export function guryongpo() {
  const L = createLeveled({ seed: 11, flat: true, emissive: [1, .9, .7] });
  // Site origin is x 55, z -42 from the map point; frame offsets follow from it.
  place(L, { ...PIER }, () => { auction(L); store(L); });
  place(L, { ry: PIER.ry, ...toWorld(9, 32) }, () => boat(L));
  return L;
}
const toWorld = (u, v) => ({ x: u * Math.cos(PIER.ry) + v * Math.sin(PIER.ry), z: -u * Math.sin(PIER.ry) + v * Math.cos(PIER.ry) });

// The road side eave steps back here, as in aerial imagery.
const NOTCH = 15.4, HALL = 0x3f7cc4, HALL2 = 0x3872b8;
function auction(L) {
  const { b, d } = L, x0 = -22.4, x1 = 22, z0 = 11.4, z1 = 24.6, eave = 4.3, top = 6.1, zc = (z0 + z1) / 2, n = 8, rng = mulberry32(5);
  addBox(b, x0 - .4, x1 + .4, -3, .16, z0 - .4, z1 + .4, 0xa19f97);
  // Drain grooves across the wet floor.
  for (const z of [z0 + 3.2, zc, z1 - 3.2]) addBox(d, x0, x1, .16, .17, z - .12, z + .12, 0x6c6e6c);
  const at = i => x0 + .4 + (x1 - x0 - .8) * i / n;
  for (let i = 0; i <= n; i++) {
    const x = at(i);
    const cutIn = x > -17.2 && x < -11.2, zs = cutIn ? NOTCH + .3 : z0 + .3;
    for (const z of [zs, z1 - .3]) {
      addBox(b, x - .16, x + .16, .1, eave, z - .16, z + .16, STEEL);
      addBox(b, x - .3, x + .3, .1, 1.05, z - .3, z + .3, i % 2 ? 0xd0a93a : 0xc8c5bb);
      const s = z < zc ? 1 : -1;
      addStrut(d, [x, eave - .9, z + s * .1], [x, eave + .15, z + s * 1.3], .06, STEEL);
    }
    // Rafter pair with a tie bar.
    for (const s of [-1, 1]) addStrut(b, [x, eave - .05 + (s < 0 ? (zs - z0 - .3) / (zc - z0) * (top - eave) : 0), s < 0 ? zs : z1 - .3], [x, top - .15, zc], .1, STEEL);
    addStrut(d, [x, eave + .1, zs + .2], [x, eave + .1, z1 - .5], .04, STEEL);
    if (i < n) addStrut(d, [x, top - .3, zc], [x, eave + .1, zc], .04, STEEL);
  }
  // Ribbed sheet roof with a few clear strips, seen from both sides.
  const cols = 18, w = (x1 - x0 + 2) / cols;
  for (const s of [-1, 1]) for (let i = 0; i < cols; i++) {
    const a = x0 - 1 + i * w, full = zc + s * (z1 - zc + 1.3), e = s < 0 && a + w / 2 > -17 && a + w / 2 < -11 ? NOTCH : full, ye = eave - .1 + (full - e) * s / (z1 - zc + 1.3) * (top - eave + .1), hex = i % 2 ? HALL : HALL2;
    b.pushQuad(0, [a, ye, e], [a + w, ye, e], [a + w, top, zc], [a, top, zc], hex, [0, 1, s * .3]);
    for (let k = 0; k < 4; k++) { const x = a + w * (k + .5) / 4; d.pushQuad(0, [x - .04, ye + .06, e], [x + .04, ye + .06, e], [x + .04, top + .06, zc], [x - .04, top + .06, zc], 0x2c62a3, [0, 1, s * .3]); }
  }
  for (const s of [-1, 1]) { const e = zc + s * (z1 - zc + 1.3); for (const [p, q, z] of s < 0 ? [[x0 - 1, -17.3, e], [-10.8, x1 + 1, e], [-17.3, -10.8, NOTCH]] : [[x0 - 1, x1 + 1, e]]) { const y = z === e ? 0 : (NOTCH - e) / (zc - e) * (top - eave); addBox(b, p, q, eave - .32 + y, eave - .1 + y, z - .09, z + .09, WHITE); } for (let i = 0; i <= n; i += 4) addBox(d, at(i) - .06, at(i) + .06, .2, eave - .2, e - s * .95 - .06, e - s * .95 + .06, WHITE); }
  addBox(b, x0 - 1, x1 + 1, top - .02, top + .16, zc - .3, zc + .3, 0x2c62a3);
  // Gable sheets, blank name board at the road end.
  for (const [x, s] of [[x0 - .1, -1], [x1 + .1, 1]]) { b.pushTri(0, [x, eave, z0], [x, eave, z1], [x, top - .05, zc], 0xc5cac7, [s, 0, 0]); addBox(b, x - .08, x + .08, eave - .45, eave + .02, z0, z1, WHITE); }
  addBox(b, x0 - .42, x0 - .2, eave - 1.1, eave + .5, zc - 5, zc + 5, BLUE); addBox(d, x0 - .46, x0 - .4, eave - .75, eave + .15, zc - 4.4, zc + 4.4, WHITE);
  // Small office at the road end corner (the notch in the plan).
  addBox(b, x0 + .5, x0 + 7.5, .1, 3.2, z1 - 5.5, z1 - .5, WHITE);
  addBox(b, x0 + 3, x0 + 7, 1.1, 2.4, z1 - .5, z1 - .44, 0x4b6272); addBox(b, x0 + 1.1, x0 + 2.1, .16, 2.3, z1 - .5, z1 - .42, 0x6d7a80);
  for (const x of [3, 5, 7]) addBox(d, x0 + x - .04, x0 + x + .04, 1.1, 2.4, z1 - .44, z1 - .38, 0xd8d8d4);
  // Strip lamps under the ridge.
  for (let i = 0; i < n; i += 2) { const x = (at(i) + at(i + 1)) / 2; for (const z of [zc - 4, zc + 4]) { addBox(b, x - 1.1, x + 1.1, 4.02, 4.1, z - .1, z + .1, 0xe8e6dc, GLOW, { bottom: true }); addStrut(d, [x, 4.1, z], [x, 5.3, z], .02, DARK); } }
  // Fish boxes in rows on the auction floor, and pallets of empty ones.
  const tint = [0x3b78a6, 0x3b78a6, 0xc9a53a, 0xb8c0be, 0x3f8b72];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
    if (rng() < .16) continue;
    const x = -12 + i * 3.6 + rng() * .3, z = z0 + 1.6 + r * 2.7 + (r > 1 ? 1.4 : 0), h = 1 + Math.floor(rng() * 4), c = tint[Math.floor(rng() * 5)];
    if (z > z1 - 1 || x < -10 && z < NOTCH + 1) continue;
    addBox(b, x - .55, x + .55, .28, .28 + h * .27, z - .38, z + .38, c); addBox(d, x - .6, x + .6, .16, .28, z - .42, z + .42, 0x8b7452);
    for (let k = 1; k < h; k++) for (const s of [-1, 1]) d.pushQuad(0, [x - .55, .28 + k * .27 - .02, z + s * .385], [x + .55, .28 + k * .27 - .02, z + s * .385], [x + .55, .28 + k * .27 + .02, z + s * .385], [x - .55, .28 + k * .27 + .02, z + s * .385], 0x2c3a42, [0, 0, s]);
  }
  // Two platform scales.
  annex(L);
  for (const x of [-6, 12]) { addBox(d, x - .5, x + .5, .16, .3, zc - .4, zc + .4, 0x8b9296); addBox(d, x - .05, x + .05, .3, 1.3, zc - .42, zc - .34, STEEL); addBox(d, x - .22, x + .22, 1.2, 1.5, zc - .48, zc - .32, 0x40494e); }
  // Quay side: bollards with rope marks and tyre fenders on the hall apron.
  for (let i = 0; i < 6; i++) { const x = -22 + i * 9.5; addPolyFrustum(b, { cx: x, cz: z1 + 1.6, y0: -.6, y1: .55, r0: .24, r1: .2, sides: 6, hex: 0xc7a03a }); addPolyFrustum(b, { cx: x, cz: z1 + 1.6, y0: .55, y1: .72, r0: .34, r1: .3, sides: 6, hex: 0x3f4345 }); }
}

/** Low flat roofed ends of the hall: net store with a rounded corner by the quay, office at the road end. */
function annex(L) {
  const { b, d } = L, arc = [0, 1, 2, 3, 4].map(k => { const a = -Math.PI / 2 + k * Math.PI / 8; return [28 + Math.cos(a) * 3.6, 14.6 + Math.sin(a) * 3.6]; });
  for (const [ring, h, hex, open] of [[[[22.2, 11], ...arc, [31.6, 24.4], [22.2, 24.4]], 4, 0xb5a98c, 1], [[[-29.4, 10], [-23.6, 10], [-23.6, 20], [-29.4, 20]], 3.8, 0xb9c4c1, 0]]) {
    slab(b, ring, h, hex);
    ring.forEach((p, i) => {
      const e = edge(p, ring[(i + 1) % ring.length]); e.quad(b, 0, e.len, -2, h, 0, WHITE); e.bar(b, 0, e.len, h - .1, h + .45, -.25, .06, 0xcfc9ba);
      if (e.len > 5) for (let k = 0; k < Math.floor(e.len / 3.2); k++) { const s = .8 + k * 3.2; if (open && k % 2) { e.quad(b, s, s + 2.4, .1, 2.9, .04, 0x8d9ba0); for (let y = .5; y < 2.9; y += .4) e.quad(d, s, s + 2.4, y, y + .05, .06, 0x74838a); } else { e.quad(b, s, s + 1.9, 1.2, 2.5, .04, WHITE); e.quad(b, s + .1, s + 1.8, 1.3, 2.4, .06, 0x4b6272); e.quad(d, s + .92, s + .98, 1.3, 2.4, .08, WHITE); } }
    });
  }
  // Pale sheet strip over the road end door, folded nets on the roof.
  addBox(b, -29.9, -27.4, 3.9, 4.35, 9.4, 20.6, 0xd2dcd8);
  for (const [x, z, r] of [[25, 14, .9], [26.4, 21.5, 1.2]]) addPolyFrustum(b, { cx: x, cz: z, y0: 4, y1: 4.5, r0: r, r1: r * .7, sides: 9, hex: 0x5f7a6a });
}

/** Ice and cold store, 45 by 20 m with a lower wing. Four storeys by the map height. */
function store(L) {
  const { b, d } = L, H = 15.2, ring = [[-29.7, -28.8], [16, -30.2], [16.6, -3.6], [-2.6, -3.6], [-2.6, -9.4], [-28.6, -9.4]];
  const front = edge([-28.6, -9.4], [-2.6, -9.4], -1), wing = edge([-2.6, -3.6], [16.6, -3.6], -1), road = edge([-29.7, -28.8], [-28.6, -9.4], -1);
  const east = edge([16, -30.2], [16.6, -3.6]), back = edge([-29.7, -28.8], [16, -30.2]), step = edge([-2.6, -9.4], [-2.6, -3.6], -1);
  slab(b, ring, H - .5, 0xb28c6b);
  const wall = 0xcac9c1, band = 0x4d86a8;
  for (const [e, kind] of [[front, 'dock'], [wing, 'dock'], [road, 'office'], [step, ''], [east, ''], [back, '']]) {
    e.quad(b, 0, e.len, -3, .7, 0, 0x8d8c85);
    e.bar(b, 0, e.len, H - .25, H, -.35, .08, WHITE); e.quad(b, 0, e.len, H - .5, H, -.35, wall);
    if (kind === 'dock') {
      // Ground floor: loading doors between piers under a canopy.
      const n = Math.round(e.len / 5.2), w = e.len / n;
      for (let i = 0; i < n; i++) {
        const s = i * w; e.bar(b, s, s + .7, .7, 4.6, 0, .12, CONC); e.quad(b, s + .7, s + w, .7, 4.6, -.25, i % 3 === 1 ? 0x59666b : 0x9fb0b6);
        e.quad(b, s + .7, s + w, 3.9, 4.6, -.1, 0xb9b9b1);
        for (let k = 1; k < 9; k++) e.quad(d, s + .7, s + w, .7 + k * .36, .74 + k * .36, -.23, 0x7f8f95);
        for (const q of [s + .95, s + w - .25]) e.bar(d, q - .12, q + .12, .75, 1.7, -.25, .1, 0xc7a03a);
      }
      e.bar(b, 0, e.len, 4.6, 4.85, 0, 2.6, 0x9aa8ac); e.quad(b, 0, e.len, 4.85, H - .5, 0, wall);
      for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .1, Math.max(.1, i * w + .35)); addStrut(d, e.p(s, 6, .05), e.p(s, 4.85, 2.4), .04, STEEL); }
      e.bar(b, 0, e.len, 10.4, 11.3, 0, .05, band);
      for (let i = 0; i < n; i++) for (const y of [6.3, 8.4]) { const s = (i + .5) * w; e.bar(b, s - 1.05, s + 1.05, y, y + 1.15, 0, .07, WHITE); e.quad(b, s - .95, s + .95, y + .1, y + 1.05, .08, 0x4b6272); e.quad(d, s - .03, s + .03, y + .1, y + 1.05, .1, WHITE); }
    } else {
      e.quad(b, 0, e.len, .7, H - .5, 0, wall); e.bar(b, 0, e.len, 10.4, 11.3, 0, .05, band);
      if (kind === 'office') {
        for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
          if (!r && i === 2) { e.bar(b, 8.3, 11.1, 3.1, 3.4, 0, 1.6, 0x8f9a9e); e.quad(b, 8.5, 10.9, .1, 3, .06, 0x3f5663); e.bar(d, 9.66, 9.74, .1, 3, .06, .12, WHITE); continue; }
          const s = 2.2 + i * 3.75, y = 1.3 + r * 3.35, up = r === 3 ? .1 : 0;
          if (r === 2 && up) continue;
          if (y > 9 && y < 11.5) { e.bar(b, s - 1.1, s + 1.1, 11.6, 12.9, 0, .07, WHITE); e.quad(b, s - 1, s + 1, 11.7, 12.8, .08, 0x4b6272); continue; }
          e.bar(b, s - 1.1, s + 1.1, y, y + 1.6, 0, .07, WHITE); e.quad(b, s - 1, s + 1, y + .1, y + 1.5, .08, (i + r) % 4 ? 0x4b6272 : 0xd8c38c, (i + r) % 4 ? 0 : GLOW); e.quad(d, s - .03, s + .03, y + .1, y + 1.5, .1, WHITE);
        }
      } else for (let i = 1; i < e.len / 5; i++) e.quad(b, i * 5 - .07, i * 5 + .07, .7, H - .5, .02, 0xaeada5);
    }
    // Insulated panel joints.
    for (let y = 5.6; y < H - 1; y += 1.2) if (y < 10.2 || y > 11.4) e.quad(d, 0, e.len, y - .015, y + .015, .02, 0xaeada5);
  }
  // Roof after aerial imagery: tan terrace, a blue grey sheet roof over the middle, a red brown strip on the yard side.
  {
    const y0 = H - .45, y1 = H + 1.3, y2 = H + 2, x0 = -23, x1 = 6, z0 = -23, z1 = -14.6, zc = (z0 + z1) / 2;
    for (const [z, o] of [[z0, -1], [z1, 1]]) { b.pushQuad(0, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], wall, [0, 0, o]); for (let i = 0; i < 12; i++) { const p = x0 - .3 + i * (x1 - x0 + .6) / 12, q = p + (x1 - x0 + .6) / 12; b.pushQuad(0, [p, y1, z + o * .3], [q, y1, z + o * .3], [q, y2, zc], [p, y2, zc], i > 9 ? 0x5f87a8 : i % 2 ? 0x66747f : 0x6f7d87, [0, 1, o * .2]); d.pushQuad(0, [p, y1 + .04, z + o * .3], [p + .07, y1 + .04, z + o * .3], [p + .07, y2 + .04, zc], [p, y2 + .04, zc], 0x55636d, [0, 1, o * .2]); } }
    for (const [x, o] of [[x0, -1], [x1, 1]]) { b.pushQuad(0, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], wall, [o, 0, 0]); b.pushTri(0, [x, y1, z0], [x, y1, z1], [x, y2 - .02, zc], wall, [o, 0, 0]); }
    b.pushQuad(0, [-28.2, y0 + .06, -13.4], [-3, y0 + .06, -13.4], [-3, y0 + .06, -9.8], [-28.2, y0 + .06, -9.8], 0x6f4a40, [0, 1, 0]);
    b.pushQuad(0, [-3, y0 + .06, -13.4], [7, y0 + .06, -13.4], [7, y0 + .06, -4], [-3, y0 + .06, -4], 0x7a5a4c, [0, 1, 0]);
    for (let i = 0; i < 3; i++) { const x = 9 + i * 2.2; addBox(b, x, x + 1.7, H - .4, H + 1, -21, -19.6, 0xa9b0b0); addPolyFrustum(d, { cx: x + .85, cz: -20.3, y0: H + 1, y1: H + 1.12, r0: .5, r1: .5, sides: 8, hex: 0x6c7577 }); }
    addPolyFrustum(b, { cx: 12, cz: -8, y0: H - .4, y1: H + 1.5, r0: 1.2, r1: 1.1, sides: 10, hex: 0xc9ab52 });
  }
  // Ice conveyor across the yard: covered trough from the third floor to the hall eave.
  const p = [-6.4, 9.6, -9.3], q = [-6.4, 6.2, 11.6];
  for (const s of [-1, 1]) b.pushQuad(0, [p[0] + s, p[1], p[2]], [q[0] + s, q[1], q[2]], [q[0] + s, q[1] + 1.5, q[2]], [p[0] + s, p[1] + 1.5, p[2]], 0x8fa3ab, [s, 0, 0]);
  for (const [o, m] of [[0, -1], [1.5, 1]]) b.pushQuad(0, [p[0] - 1, p[1] + o, p[2]], [p[0] + 1, p[1] + o, p[2]], [q[0] + 1, q[1] + o, q[2]], [q[0] - 1, q[1] + o, q[2]], m > 0 ? 0x7d929b : 0x6a7a80, [0, m, 0]);
  b.pushQuad(0, [q[0] - 1, q[1], q[2]], [q[0] + 1, q[1], q[2]], [q[0] + 1, q[1] + 1.5, q[2]], [q[0] - 1, q[1] + 1.5, q[2]], 0x7d929b, [0, 0, 1]);
  for (const s of [-1, 1]) addStrut(b, [-6.4 + s, 0, 9.6], [-6.4 + s, 6.6, 9.6], .13, STEEL);
}

/** Squid jigging boat, about 24 m, on keel blocks. Bow toward +x. */
function boat(L) {
  const { b, d } = L, K = .9, n = 14, len = 24, up = v => v;
  // Half breadth and deck height along the hull, u from stern 0 to bow 1.
  const half = u => 2.75 * Math.min(1, .82 + u * .9) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (u - .45) / .55), 2.3)), .9);
  const deck = u => K + 2.7 + 1.5 * Math.pow(Math.max(0, u - .35) / .65, 2) + .25 * Math.pow(Math.max(0, .3 - u) / .3, 2);
  const X = (u, v) => -len / 2 + len * (u * (.93 + .07 * v));
  const keel = u => K + (u > .8 ? Math.pow((u - .8) / .2, 2) * 1.2 : 0);
  for (const s of [-1, 1]) {
    const f = (u, v) => { const y = keel(u) + (deck(u) - keel(u)) * v, w = half(u) * (v < .45 ? .22 + 1.62 * v : .95 + .05 * (v - .45) / .55); return [X(u, v), y, s * w]; };
    for (const [v0, v1, hex, nv] of [[0, .45, 0x8b3f35, 2], [.45, .53, 0x2c3a42, 1], [.53, .9, 0xd3d4cf, 1], [.9, 1, 0x2f6795, 1]]) surface(b, (u, v) => f(up(u), v0 + (v1 - v0) * v), n, nv, hex);
    // Bulwark, rubbing strake.
    surface(b, (u, v) => { const p = f(u, 1); return [p[0], p[1] + v * .85, p[2] * (1 + .03 * v)]; }, n, 1, 0xd3d4cf);
    ribbon(b, Array.from({ length: n + 1 }, (_, i) => { const p = f(i / n, 1); return [p[0], p[1] + .88, p[2] * 1.03]; }), .3, 0x2f6795, { across: [0, 0, 1] });
    for (let i = 1; i < 8; i++) { const p = f(i / 12 + .04, .93); addPolyFrustum(d, { cx: p[0], cz: p[2] + s * .1, y0: p[1] - .3, y1: p[1] + .1, r0: .24, r1: .24, sides: 6, hex: 0x2b2d2e }); }
  }
  // Transom and deck.
  const y0 = deck(0), w0 = half(0);
  b.pushQuad(0, [X(0, 0), K, -w0 * .22], [X(0, 0), K, w0 * .22], [X(0, 1), y0 + .85, w0], [X(0, 1), y0 + .85, -w0], 0xc9cac5, [-1, 0, 0]);
  surface(b, (u, v) => [X(u, .95), deck(u) - .04, (v * 2 - 1) * half(u) * .97], n, 1, 0x6f8a7c);
  // Keel blocks and side shores.
  for (const x of [-9, -5, -1, 3, 7]) addBox(b, x - .3, x + .3, -1.5, K + .05, -.55, .55, 0x7a6a52);
  for (const x of [-7, 0, 5]) for (const s of [-1, 1]) addStrut(b, [x, -.4, s * 3], [x, K + 1.35, s * 2.2], .1, 0x7a6a52);
  // Wheelhouse, two levels, aft of the middle.
  const D = deck(.3) - .1;
  const house = (x0, x1, y, h, w, hex) => {
    addBox(b, x0, x1, y, y + h, -w, w, hex); addBox(b, x0 - .25, x1 + .35, y + h, y + h + .12, -w - .22, w + .22, 0x2f6795);
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor((x1 - x0) / 1.25); i++) { const x = x0 + .45 + i * 1.25; addBox(b, x, x + .8, y + h - 1.15, y + h - .4, s * w - .02, s * w + .02, 0x37505e); }
  };
  house(-8.6, -1.2, D, 2.35, 1.85, 0xd3d4cf); house(-5.2, -1.4, D + 2.47, 2.1, 1.55, 0xd3d4cf);
  for (let i = 0; i < 4; i++) addBox(b, -1.42, -1.36, D + 3.4, D + 4.2, -1.4 + i * .72, -.82 + i * .72, 0x37505e);
  addBox(b, -1.22, -1.16, D + .1, D + 1.9, .3, 1.1, 0x7e8b8f); addPolyFrustum(b, { cx: -7.3, cz: 0, y0: D + 2.4, y1: D + 4.4, r0: .45, r1: .38, sides: 8, hex: 0x2f6795 });
  // Masts, radar, stays and the two lamp rows.
  const mast = (x, y1, r) => { const y = deck((x + 12) / 24); addPolyFrustum(b, { cx: x, cz: 0, y0: y, y1, r0: r, r1: r * .6, sides: 6, hex: 0xd3d4cf }); };
  mast(8.4, 11.6, .17); mast(-10.6, 10.4, .15); mast(-3.4, 12.6, .13);
  addBox(b, -3.6, -3.2, 11, 11.2, -.9, .9, WHITE); addStrut(b, [-3.4, 9.6, -1.3], [-3.4, 9.6, 1.3], .05, WHITE);
  for (const [p, q] of [[[8.4, 11.4, 0], [-3.4, 12.3, 0]], [[-3.4, 12.3, 0], [-10.6, 10.2, 0]], [[8.4, 11.4, 0], [11.6, deck(.97) + .8, 0]], [[-10.6, 10.2, 0], [-11.8, y0 + .8, 0]]]) ribbon(b, [p, q], .05, DARK);
  for (const s of [-1, 1]) {
    addStrut(b, [8.4, 8.4, 0], [8.4, 8.4, s * 1.5], .06, STEEL); addStrut(b, [-10.6, 8.2, 0], [-10.6, 8.2, s * 1.5], .06, STEEL);
    const P = i => { const t = i / 26; return [8.4 - 19 * t, 8.4 - .2 * t - .55 * 4 * t * (1 - t) + .3, s * (1.5 + .25 * Math.sin(Math.PI * t))]; };
    ribbon(b, Array.from({ length: 14 }, (_, i) => P(i * 2)), .07, DARK);
    for (let i = 1; i < 26; i++) { const [x, y, z] = P(i); addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y - .22, r0: .06, r1: .17, sides: 5, hex: 0xe2dfd2, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y - .22, y1: y - .02, r0: .17, r1: .06, sides: 5, hex: i % 2 ? 0xe2dfd2 : 0xd8d8d0, bucket: GLOW, capTop: false }); }
    // Jigging reels along the rail.
    for (let i = 0; i < 9; i++) {
      const x = -9.4 + i * 2.05, u = (x + 12) / 24; if (u > .9) continue;
      const y = deck(u) + .95, z = s * half(u) * 1.02;
      addBox(b, x - .18, x + .18, y, y + .42, z - .12, z + .12, 0x5b7f93); addBox(b, x - .5, x + .5, y + .1, y + .34, z - .06, z + .06, 0xc9a53a);
      ribbon(d, [[x - .4, y + .2, z], [x - .4, y + .15, z + s * .95], [x + .4, y + .15, z + s * .95], [x + .4, y + .2, z]], .05, STEEL);
    }
  }
  addBox(b, 2.4, 4.4, deck(.62) - .1, deck(.62) + .5, -1, 1, 0x8a9a92); addBox(b, 5.4, 6.8, deck(.75) - .1, deck(.75) + .45, -.7, .7, 0x5b7f93);
}
