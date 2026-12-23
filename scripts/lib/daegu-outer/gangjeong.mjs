// Stamp stop of the national bike path at the Gangjeong end of the Gangjeong Goryeong weir: a red stamp booth and a
// white round-cornered kiosk on the river side edge of the embankment road, map board, air pump and a short rack.
// Places and sizes of booth and kiosk from an aerial view; the small furniture is estimated.
// Frame: +z faces the embankment road, x along it.
import { createLeveled, addBox, addStrut, ribbon, edge, slab, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, tone } from './hanok.mjs';
import { write, textWidth } from './letters.mjs';

export const F = { ry: 2.67 };
const RED = 0xb23a30, WHITE = 0xd6d5d0, STEEL = 0x8d9598, DARK = 0x3f464a, PAVE = 0xa9a599, GL = 0x62808a, BLUE = 0x2f6fae;

/** Four faces of a box as outward edges: front, right, back, left. */
const faces = (x0, x1, z0, z1) => [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].map(([p, q], i) => { const e = edge(p, q, 1), n = [[0, 1], [1, 0], [0, -1], [-1, 0]][i], a = e.p(0, 0), b = e.p(0, 0, 1); return (b[0] - a[0]) * n[0] + (b[2] - a[2]) * n[1] > 0 ? e : edge(p, q, -1); });

function bike({ b, d }, x, z, hex) { // Standing across the rack, about 1.7 m long.
  for (const zz of [-.52, .52]) { const n = 12, r = .34, P = (a, q) => [x, .36 + Math.sin(a) * q, z + zz + Math.cos(a) * q]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; (i % 1 ? d : b).pushQuad(0, P(a, r), P(c, r), P(c, r - .045), P(a, r - .045), 0x2d3032, [1, 0, 0]); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ribbon(d, [P(a, r), P(a + Math.PI, r)], .012, 0x9a9fa1, { across: [0, Math.cos(a), -Math.sin(a)] }); } }
  const S = [x, .82, z - .16], C = [x, .34, z - .06], H = [x, .84, z + .36], R = [x, .36, z - .52], W = [x, .36, z + .52];
  for (const [p, q] of [[S, C], [S, H], [C, H], [R, C], [R, S], [H, W]]) addStrut(b, p, q, .022, hex);
  addStrut(d, S, [x, .98, z - .2], .015, DARK); addBox(d, x - .07, x + .07, .97, 1.02, z - .32, z - .08, 0x26282a); addStrut(d, H, [x, 1, z + .32], .016, DARK); addStrut(d, [x - .24, 1.02, z + .34], [x + .24, 1.02, z + .34], .016, 0x26282a); addBox(d, x - .1, x + .1, .3, .36, z - .1, z - .02, STEEL);
}

export function gangjeong() {
  const L = createLeveled({ flat: true, matte: { rough: .7, metal: .05 }, emissive: [1, .84, .58], seed: 12 });
  place(L, F, L => {
    const { b, d } = L;
    // Narrow paved strip beside the road.
    addBox(b, -5.4, 7.4, -1.2, .08, -2.9, 1, PAVE); for (let i = -5; i < 7; i += 2) b.pushQuad(0, [i, .09, -2.9], [i + 1, .09, -2.9], [i + 1, .09, 1], [i, .09, 1], tone(PAVE, .93), [0, 1, 0]); for (let k = 0; k < 4; k++) d.pushQuad(0, [-5.4, .1, -2 + k], [7.4, .1, -2 + k], [7.4, .1, -1.97 + k], [-5.4, .1, -1.97 + k], 0x86827a, [0, 1, 0]);
    // White kiosk: rounded corners, flat overhanging roof, a serving window toward the road.
    { const cx = 2, cz = -1.3, oct = (a, c, k) => [[-a + k, -c], [a - k, -c], [a, -c + k], [a, c - k], [a - k, c], [-a + k, c], [-a, c - k], [-a, -c + k]].map(([x, z]) => [cx + x, cz + z]), R = oct(1.4, 1.05, .35), T = oct(1.62, 1.27, .45);
      const band = (g, P, y0, y1, hex) => P.forEach((p, i) => { const q = P[(i + 1) % 8]; g.pushQuad(0, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz]); });
      band(b, R, -.4, 2.5, WHITE); band(b, T, 2.5, 2.75, 0xe2e1dc); slab(b, T, 2.75, 0xe2e1dc); slab(b, T, 2.5, 0xb9b8b2, { down: true }); band(d, oct(1.42, 1.07, .35), .1, .3, STEEL);
      b.pushQuad(GLASS, [cx - .9, 1.05, cz + 1.07], [cx + .9, 1.05, cz + 1.07], [cx + .9, 2.1, cz + 1.07], [cx - .9, 2.1, cz + 1.07], GL, [0, 0, 1]); addBox(b, cx - 1, cx + 1, .96, 1.04, cz + 1.05, cz + 1.35, STEEL); for (const x of [-.9, 0, .9]) addBox(d, cx + x - .025, cx + x + .025, 1.05, 2.1, cz + 1.06, cz + 1.11, DARK);
      b.pushQuad(GLASS, [cx + 1.41, 1.1, cz - .5], [cx + 1.41, 2.1, cz - .5], [cx + 1.41, 2.1, cz + .5], [cx + 1.41, 1.1, cz + .5], GL, [1, 0, 0]); d.pushQuad(0, [cx - .4, .1, cz - 1.07], [cx + .4, .1, cz - 1.07], [cx + .4, 2.1, cz - 1.07], [cx - .4, 2.1, cz - 1.07], 0xb4b8b9, [0, 0, -1]); }
    // Red stamp booth, open to the path.
    { const bx = -3.2, bz = -.6, w = .62; addBox(b, bx - w - .1, bx + w + .1, -.5, .2, bz - w - .1, bz + w + .1, 0x9d998f);
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) addBox(b, bx + i * w - .06, bx + i * w + .06, .2, 2.5, bz + j * w - .06, bz + j * w + .06, RED, 0, { top: false });
      addBox(b, bx - w - .14, bx + w + .14, 2.5, 2.95, bz - w - .14, bz + w + .14, RED, 0, { bottom: true }); addBox(b, bx - w + .05, bx + w - .05, 2.95, 3.06, bz - w + .05, bz + w - .05, tone(RED, .85));
      const F4 = faces(bx - w, bx + w, bz - w, bz + w);
      F4.forEach((e, i) => { if (!i) return; e.quad(b, .06, e.len - .06, .2, .95, 0, tone(RED, .92)); e.quad(b, .06, e.len - .06, .95, 2.5, -.02, i === 2 ? 0xc9c5b8 : GL, i === 2 ? 0 : GLASS); for (const u of [1.45, 1.95]) e.quad(d, .06, e.len - .06, u, u + .04, 0, RED); e.quad(d, e.len / 2 - .02, e.len / 2 + .02, .95, 2.5, 0, RED); });
      addBox(b, bx - .5, bx + .5, 1, 1.06, bz - .55, bz - .1, 0xc7c3b7, 0, { bottom: true }); addBox(d, bx - .3, bx - .12, 1.06, 1.16, bz - .42, bz - .24, 0x2f3437); addBox(d, bx + .08, bx + .34, 1.06, 1.09, bz - .45, bz - .22, BLUE); addBox(d, bx - .32, bx + .32, 1.4, 2.1, bz - .57, bz - .55, 0xe0ddd0);
      b.pushQuad(GLOW, [bx - .3, 2.48, bz - .3], [bx + .3, 2.48, bz - .3], [bx + .3, 2.48, bz + .3], [bx - .3, 2.48, bz + .3], 0xd8d2b8, [0, -1, 0]);
      const size = .26, tw = textWidth('인증센터', size), front = faces(bx - w - .14, bx + w + .14, bz - w - .14, bz + w + .14); for (const i of [0, 1, 3]) { const e = front[i], a = e.p(0, 0), c = e.p(e.len, 0), out = e.p(0, 0, 1), rx = [-(out[2] - a[2]), out[0] - a[0]], flip = (c[0] - a[0]) * -rx[0] + (c[2] - a[2]) * -rx[1] < 0; write(i ? d : b, e, '인증센터', { s: flip ? e.len / 2 + tw / 2 : e.len / 2 - tw / 2, dir: flip ? -1 : 1, y: 2.6, size, o: .015, hex: 0xe6e2d6 }); } }
    // Racks and bikes.
    for (let i = 0; i < 3; i++) { const x = 4.6 + i * 1.1; tube(b, [[x, .08, -1.7], [x, .72, -1.7], [x, .86, -1.55], [x, .86, -.95], [x, .72, -.8], [x, .08, -.8]], .028, 0xaeb4b5, { sides: 4 }); }
    bike(L, 4.78, -1.25, 0x2f6fae); bike(L, 6.98, -1.25, 0xc9c6bd);
    // Route map board and air pump.
    place(L, { x: 0, y: 0, z: -5.2, ry: 0 }, ({ b, d }) => {
    { const x = -.9; for (const q of [-1, 1]) addBox(b, x - 1.3 + (q > 0 ? 2.52 : 0), x - 1.22 + (q > 0 ? 2.52 : 0), 0, 2.3, 4.32, 4.4, DARK); addBox(b, x - 1.22, x + 1.22, .85, 2.15, 4.33, 4.39, 0x35505c, 0, { bottom: true }); for (const [z, n] of [[4.4, 1], [4.32, -1]]) { b.pushQuad(0, [x - 1.12, .95, z], [x + 1.12, .95, z], [x + 1.12, 2.05, z], [x - 1.12, 2.05, z], 0xcfd4c4, [0, 0, n]); const riv = [[-1, 1.9], [-.6, 1.62], [-.35, 1.7], [0, 1.4], [.4, 1.36], [.7, 1.12], [1, 1.05]].map(([a, u]) => [x + a, u, z + n * .008]); ribbon(d, riv, .11, 0x6f9fc0); ribbon(d, riv.map(([a, u, w]) => [a, u + .1, w + n * .004]), .03, RED); } }
    addBox(b, -4.7, -4.46, .08, 1.15, 4.4, 4.64, BLUE); addStrut(d, [-4.46, .95, 4.52], [-4.3, .2, 4.6], .015, 0x26282a); addBox(d, -4.66, -4.5, .8, .98, 4.64, 4.66, 0xd8d6d0);
    });
  });
  return { L, coll: [[.6, 3.4, -2.35, -.25, 2.8], [-3.9, -2.5, -1.3, -.6, 3], [-2.2, .4, -1, -.7, 2.2]].map(([a, c, e, g, h]) => ({ pts: boxPts(F, a, c, e, g), h })), poly: [[-5.6, -3], [7.6, -3], [7.6, 1.2], [-5.6, 1.2]].map(p => at(F, p)) };
}
