// Pohang intercity bus terminal, Sangdo-dong. Published (kbmaeil.com 2017-06-23): finished in
// 1985, narrow and worn, timber boards on the ceiling of the boarding area. Plan, angle, position
// and the 7.5 m height: OpenStreetMap (ODbL), an L of a long shop wing and a wide hall wing round
// the bus yard (the map gives no name; it is the only building of that size on the block).
// Estimated: storeys, windows, shop fronts, tile colours, canopies, bays, roof plant, blank signs,
// and the lower floor of the west wing, which follows the terrain model.
// Local frame: x along the front (south-east), z toward the street (south-west).
import { GLASS, GLOW, addBox, slab, edge, tube, ribbon, addTaperedBox } from '../leveled-kit.mjs';
import { createLeveled } from './common.mjs';
import { place, steps, rewind } from '../andong/hanok.mjs';
import { ringWall, parapet } from '../ulsan/shared.mjs';

export const RY = Math.atan2(-.569, .822);
const TILE = 0xcbc3b2, TILE2 = 0xb3aa98, TRIM = 0x6d8291, PALE = 0xd2cfc6, PANE = 0x4b626d, LIT = 0x5b707a, BASE = 0x8d877c, DARK = 0x4b5054, STEEL = 0xa4abad, BOARD = 0xa07a52, SHUT = 0xa2a7a6, LAMP = 0xe8dcc0;
const T = 7.5, W = -3.4;
const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const WEST = box(-57, -16, 16, 26.5), MID = box(-16, 22, 16, 26.5), HALL = [[8, -64.5], [35.5, -64.5], [35.5, 16], [31, 16], [31, 22], [22, 22], [22, 26.5], [8, 26.5]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .05 }, emissive: [1, .92, .76], seed: 5 }), { b, d } = L;
  place(L, { ry: RY }, () => {
    // One wall run: shop fronts or plain wall below, a ribbon of windows above.
    const run = (p, q, out, f, { shops = 0, upper = true, bay = 4, top = T, k0 = 0, doors = [] } = {}) => {
      const e = edge(p, q, out), n = Math.max(1, Math.round(e.len / bay)), w = e.len / n, y1 = f + 3.5, y2 = f + 4.5, y3 = f + 6.3;
      e.quad(b, 0, e.len, -7, f, .12, BASE); e.quad(b, 0, e.len, y1, y2, 0, TILE); e.quad(b, 0, e.len, upper ? y3 : y2, top, 0, TILE);
      e.bar(b, 0, e.len, y1 + .1, y1 + .38, 0, .1, TRIM);
      for (let i = 0; i < n; i++) {
        const s = i * w, j = i + k0, on = (j * 5 + shops) % 4 === 1, door = doors.includes(i);
        e.quad(b, s, s + .35, f, y1, 0, TILE2); e.quad(b, s + w - .35, s + w, f, y1, 0, TILE2);
        if (door || shops) {
          const shut = !door && j % 5 === 3;
          e.quad(b, s + .15, s + w - .15, f + (door ? 0 : .35), f + 2.8, -.2, shut ? SHUT : door || on ? LIT : PANE, shut ? 0 : door || on ? GLOW : GLASS);
          if (!door) e.quad(b, s + .35, s + w - .35, f, f + .45, -.1, TILE2);
          e.quad(b, s + .35, s + w - .35, f + 2.7, y1, .05, [0x647b86, 0xb0a48c, 0x8f5f4e, 0x7f8c74, 0xbcb6a6][j % 5]);
          if (shut) for (let k = 1; k < 8; k++) e.quad(d, s + .35, s + w - .35, f + .45 + k * .28, f + .49 + k * .28, -.185, 0x7e8483);
          else for (let k = 0; k <= 3; k++) e.quad(d, s + .35 + (w - .7) * k / 3 - .04, s + .35 + (w - .7) * k / 3 + .04, f + .05, f + 2.7, -.15, door ? DARK : PALE);
          if (door) for (const k of [.45, .55]) e.quad(d, s + w * k - .02, s + w * k + .02, f + .9, f + 1.5, -.1, PALE);
          if (!shut && !door && j % 2) for (let k = 0; k < 6; k++) { const a = s + .4 + (w - .8) * k / 6, c = s + .4 + (w - .8) * (k + 1) / 6; d.pushQuad(0, e.p(a, f + 2.75, .06), e.p(c, f + 2.75, .06), e.p(c, f + 2.35, .95), e.p(a, f + 2.35, .95), k % 2 ? 0xc8c2b4 : 0x5f7c86, [0, 1, 0]); }
        } else { e.quad(b, s + .35, s + w - .35, f, f + 1.1, 0, TILE2); e.quad(b, s + .15, s + w - .15, f + 1, f + 2.9, -.15, on ? LIT : PANE, on ? GLOW : GLASS); e.quad(b, s + .35, s + w - .35, f + 2.8, y1, 0, TILE2); e.quad(d, s + w / 2 - .04, s + w / 2 + .04, f + 1.1, f + 2.8, -.1, PALE); }
        if (upper) {
          const lit = (j * 7) % 9 === 2; e.quad(b, s + .12, s + w - .12, y2 - .1, y3 + .1, -.15, lit ? LIT : PANE, lit ? GLOW : GLASS); e.quad(b, s - (i ? .3 : 0), s + .3, y2, y3, 0, TILE);
          for (const k of [.25, .5, .75]) e.quad(d, s + w * k - .035, s + w * k + .035, y2, y3, -.1, PALE); e.quad(d, s + .3, s + w - .3, y2 + .55, y2 + .61, -.1, PALE);
          if (j % 4 === 2) { e.bar(d, s + w * .6, s + w * .6 + .85, y2 - .85, y2 - .2, 0, .34, 0xc9cac6); e.quad(d, s + w * .6 + .1, s + w * .6 + .6, y2 - .75, y2 - .3, .35, 0x7f8584); }
        }
      }
      if (upper) e.quad(b, e.len - .3, e.len, y2, y3, 0, TILE);
      e.bar(b, 0, e.len, y2 - .12, y2, 0, .12, PALE); for (let y = f + 3.7; y < top; y += .9) if (y < y2 - .15 || y > y3) e.quad(d, 0, e.len, y, y + .02, .012, 0xa39b89);
    };
    // Street side: west shops a level lower, middle shops, then the hall corner.
    run([-57, 26.5], [-16, 26.5], -1, W, { shops: 1, top: 4.4 }); run([-16, 26.5], [8, 26.5], -1, 0, { shops: 2, k0: 3 });
    run([8, 26.5], [22, 26.5], -1, 0, { shops: 0, doors: [0, 1, 2], bay: 4.6 }); run([22, 26.5], [22, 22], -1, 0, { bay: 4.5 }); run([22, 22], [31, 22], -1, 0, { shops: 1, bay: 4.5 }); run([31, 22], [31, 16], -1, 0, { bay: 6 }); run([31, 16], [35.5, 16], -1, 0, { bay: 4.5 });
    run([35.5, 16], [35.5, -64.5], -1, 0, { shops: 1, bay: 5, k0: 2, doors: [5, 6] }); run([35.5, -64.5], [8, -64.5], -1, 0, { bay: 4.6 });
    // Yard side.
    run([8, -64.5], [8, 16], -1, 0, { bay: 5, doors: [2, 5, 8, 11, 14], k0: 1 }); run([-16, 16], [-57, 16], -1, W, { bay: 4.6, top: 4.4, doors: [2, 6] }); run([8, 16], [-16, 16], -1, 0, { bay: 4.8, doors: [2] });
    run([-57, 16], [-57, 26.5], -1, W, { bay: 5.2, top: 4.4 }); { const e = edge([-16, 26.5], [-16, 16], 1); e.quad(b, 0, e.len, 4.4, T, 0, TILE); }
    // Roofs with parapets.
    parapet(b, WEST, 4.4, .8, .3, PALE, 0x8e9189); parapet(b, box(-16, 8, 16, 26.5), T, .7, .3, PALE, 0x8e9189); parapet(b, HALL, T, .7, .3, PALE, 0x7f8f84);
    // Raised hall roof with a clerestory, water tank, stair house and coolers.
    ringWall(b, box(13, 30, -44, 6), T, T + .7, TILE); ringWall(b, box(13, 30, -44, 6), T + .7, T + 1.7, PANE, GLASS); for (let z = -44; z <= 6; z += 5) for (const x of [13, 30]) addBox(b, x - .1, x + .1, T + .7, T + 1.7, z - .1, z + .1, PALE);
    { const R = box(12.4, 30.6, -44.6, 6.6); ringWall(b, R, T + 1.7, T + 2, PALE); slab(b, R, T + 1.7, PALE, { down: true }); for (const s of [-1, 1]) b.pushQuad(0, [21.5 + s * 9.1, T + 2, -44.6], [21.5 + s * 9.1, T + 2, 6.6], [21.5, T + 2.8, 6.6], [21.5, T + 2.8, -44.6], 0x86989b, [s * .1, 1, 0]); for (const z of [-44.6, 6.6]) b.pushTri(0, [12.4, T + 2, z], [30.6, T + 2, z], [21.5, T + 2.8, z], PALE, [0, 0, Math.sign(z)]); for (let z = -43; z < 6; z += 1.6) for (const s of [-1, 1]) d.pushQuad(0, [21.5 + s * 9.1, T + 2.02, z], [21.5 + s * 9.1, T + 2.08, z + .1], [21.5, T + 2.88, z + .1], [21.5, T + 2.82, z], 0x6f8184, [0, 1, 0]); }
    addBox(b, -12, -7, T, T + 2.7, 18, 23, TILE2); addBox(b, -12.3, -6.7, T + 2.7, T + 2.95, 17.7, 23.3, PALE); addBox(d, -10.2, -9.2, T + .05, T + 2.1, 23, 23.04, DARK);
    tube(b, [[-2, T, 20], [-2, T + 2.2, 20]], 1.3, 0xb9bd9f, { sides: 10 }); tube(b, [[-2, T + 2.2, 20], [-2, T + 2.5, 20]], t => 1.3 - t, 0xa9ad90, { sides: 10 });
    for (const [x, z, y] of [[18, -55, T], [22, -55, T], [26, -55, T], [-45, 21, 4.4], [-41, 21, 4.4], [-28, 21, 4.4]]) { addBox(b, x - 1.1, x + 1.1, y + .2, y + 1.5, z - .6, z + .6, 0xbfc2bf); addBox(d, x - .9, x + .9, y + .4, y + 1.35, z + .6, z + .63, 0x757c7c); }

    // Blank name panel on a steel frame above the street corner, and a flat one over the doors.
    for (const x of [9.5, 13, 17, 20.5]) { tube(b, [[x, T, 24.4], [x, T + 4.2, 24.4]], .08, STEEL, { sides: 4 }); tube(d, [[x, T + .1, 22.4], [x, T + 3.2, 24.3]], .06, STEEL, { sides: 4 }); }
    addBox(b, 8.4, 21.6, T + 1.5, T + 4.2, 24.4, 24.75, 0x4f6f86); b.pushQuad(GLOW, [8.8, T + 1.62, 24.77], [21.2, T + 1.62, 24.77], [21.2, T + 1.74, 24.77], [8.8, T + 1.74, 24.77], LAMP, [0, 0, 1]); b.pushQuad(GLOW, [8.8, T + 3.96, 24.77], [21.2, T + 3.96, 24.77], [21.2, T + 4.08, 24.77], [8.8, T + 4.08, 24.77], LAMP, [0, 0, 1]);
    // Entrance canopy and side canopy.
    addBox(b, 7, 22.6, 3.6, 4.05, 26.5, 30.4, PALE, 0, { bottom: true }); for (const x of [8.2, 14.6, 21]) addBox(b, x - .22, x + .22, -4, 3.6, 29.4, 29.84, TILE2); for (const x of [10.5, 14.8, 19]) b.pushQuad(GLOW, [x - .9, 3.58, 28], [x + .9, 3.58, 28], [x + .9, 3.58, 28.35], [x - .9, 3.58, 28.35], LAMP, [0, -1, 0]);
    addBox(b, 8, 22, -4, .02, 26.6, 30.6, 0xaba69a); steps(b, 8, 22, 30.6, 31.6, -1, -.13, 3, 0xaba69a);
    addBox(b, 35.6, 38.4, 3.6, 3.95, -51, -36, PALE, 0, { bottom: true }); for (const z of [-50, -37]) addBox(b, 37.7, 38, -5, 3.6, z - .15, z + .15, STEEL);
    addBox(b, 35.6, 39, -5, .02, -51.5, -35.5, 0xaba69a);
    // West shops stand on a raised walk with stairs at both ends.
    addBox(b, -57, -16, -8, W + .02, 26.6, 28.8, 0xa7a295); steps(b, -40, -34, 28.8, 29.8, W - 1, W - .1, 3, 0xaba69a); for (let i = 0; i < 9; i++) ribbon(d, [[-57 + i * 4.5, W + .03, 26.7], [-57 + i * 4.5, W + .03, 28.8]], .04, 0x7e796e, { across: [1, 0, 0] });

    // Boarding platforms round the yard: slab, steel posts, sheet roof, timber board ceiling.
    const platform = (x0, x1, z0, z1, f, alongX, n) => {
      addBox(b, x0, x1, -8, f + .02, z0, z1, 0xaba79c); const y = f + 3.45, O = alongX ? [x0, x1] : [z0, z1];
      if (alongX) { b.pushQuad(0, [x0, y + .2, z0 - 1.4], [x1, y + .2, z0 - 1.4], [x1, y + .75, z1], [x0, y + .75, z1], 0x8b9ba0, [0, 1, -.1]); b.pushQuad(0, [x0, y, z0 - 1.4], [x1, y, z0 - 1.4], [x1, y, z1], [x0, y, z1], BOARD, [0, -1, 0]); b.pushQuad(0, [x0, y - .15, z0 - 1.4], [x1, y - .15, z0 - 1.4], [x1, y + .25, z0 - 1.4], [x0, y + .25, z0 - 1.4], TRIM, [0, 0, -1]); }
      else { b.pushQuad(0, [x0 - 1.4, y + .2, z0], [x0 - 1.4, y + .2, z1], [x1, y + .75, z1], [x1, y + .75, z0], 0x8b9ba0, [-.1, 1, 0]); b.pushQuad(0, [x0 - 1.4, y, z0], [x0 - 1.4, y, z1], [x1, y, z1], [x1, y, z0], BOARD, [0, -1, 0]); b.pushQuad(0, [x0 - 1.4, y - .15, z0], [x0 - 1.4, y - .15, z1], [x0 - 1.4, y + .25, z1], [x0 - 1.4, y + .25, z0], TRIM, [-1, 0, 0]); }
      for (const k of O) { const P = alongX ? [[k, y - .15, z0 - 1.4], [k, y - .15, z1], [k, y + .75, z1], [k, y + .2, z0 - 1.4]] : [[x0 - 1.4, y - .15, k], [x1, y - .15, k], [x1, y + .75, k], [x0 - 1.4, y + .2, k]]; b.pushQuad(0, ...P, TRIM); }
      const at = (s, o) => alongX ? [O[0] + (O[1] - O[0]) * s, z0 + o] : [x0 + o, O[0] + (O[1] - O[0]) * s], len = O[1] - O[0];
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(Math.min(.995, Math.max(.005, i / n)), .7); addBox(b, x - .13, x + .13, f, y, z - .13, z + .13, STEEL); addBox(d, x - .3, x + .3, f, f + .5, z - .3, z + .3, 0xb9a84f);
        if (i === n) continue; const [u, v] = at((i + .5) / n, -.6);
        addBox(b, u - (alongX ? .9 : .05), u + (alongX ? .9 : .05), y - .75, y - .2, v - (alongX ? .05 : .9), v + (alongX ? .05 : .9), 0x4f6f86, 0, { bottom: true });
        const [p, q] = at((i + .5) / n, 2.6); if (i % 2 === 0) addBox(b, p - (alongX ? .7 : .08), p + (alongX ? .7 : .08), y - .1, y - .02, q - (alongX ? .08 : .7), q + (alongX ? .08 : .7), LAMP, GLOW, { bottom: true });
        const [m, o] = at((i + .5) / n, 3.4), a = alongX ? 1.1 : .22, c = alongX ? .22 : 1.1; addBox(d, m - a, m + a, f + .4, f + .47, o - c, o + c, 0x6f8c99, 0, { bottom: true }); for (const s of [-1, 1]) addBox(d, m + (alongX ? s * .8 : 0) - .04, m + (alongX ? s * .8 : 0) + .04, f, f + .4, o + (alongX ? 0 : s * .8) - .04, o + (alongX ? 0 : s * .8) + .04, DARK);
      }
      // Board joints and the yellow edge line.
      for (let k = 0; k < len; k += 1.1) { const s = k / len, [x, z] = at(s, -1.3), [u, v] = at(s, alongX ? z1 - z0 - .1 : x1 - x0 - .1); ribbon(d, [[x, y - .012, z], [u, y - .012, v]], .035, 0x6d5138, { across: alongX ? [1, 0, 0] : [0, 0, 1] }); }
      const [g, h] = [at(0, .16), at(1, .16)]; ribbon(b, [[g[0], f + .035, g[1]], [h[0], f + .035, h[1]]], .2, 0xc9b24e, { across: alongX ? [0, 0, 1] : [1, 0, 0] });
    };
    platform(3, 7.9, -62, 9.5, 0, false, 13); platform(-55, -17, 11, 15.9, W, true, 7);
  });
  return rewind(L);
}
