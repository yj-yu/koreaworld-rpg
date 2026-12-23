// Convention centre: long exhibition hall, taller meeting block, one glazed lobby front under a rising wing roof.
import { addBox, addStrut, slab, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtain, panels, fin, sheet, plant, parapet, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WALL = 0xc7c8c5, GREY = 0x9aa0a3, WHITE = 0xd3d3ce, FRAME = 0xc3c8ca;

export function ceco(L) {
  const { b, d } = L, W = -93, E = 20.5, F = -44, B = 50;
  // Exhibition hall: blank panelled walls on a dark base, docks at the back.
  const hall = 15.5;
  for (const [p, q, k] of [[[E, B], [W, B], 0], [[W, B], [W, F], 1]]) {
    const e = edge(p, q, 1); e.quad(b, 0, e.len, -7, 1.2, .02, 0x7f8383); panels(L, e, 0, e.len, 1.2, hall, k ? WALL : 0xbfc1bf, { w: 6, h: 1.8 });
    const n = k ? 4 : 8, w = e.len / n;
    for (let i = 0; i < n; i++) { const s = (i + .5) * w; if (k && i === 1) continue; fin(b, e, s - 2.6, s + 2.6, 0, 4.7, 0, .06, 0x7d8a92); fin(b, e, s - 3, s + 3, 4.8, 5.1, 0, 1.6, GREY); for (let j = 1; j < 9; j++) e.quad(d, s - 2.5, s + 2.5, j * .5, j * .5 + .04, .08, 0x67737a); for (const o of [-3.2, 3.2]) fin(b, e, s + o - .15, s + o + .15, 0, hall, 0, .35, GREY); }
    for (let i = 0; i < n * 2; i++) { const s = (i + .5) * w / 2; e.quad(b, s - 2, s + 2, hall - 3.2, hall - 1.4, .05, 0x5b717d, GLASS); fin(d, e, s - .05, s + .05, hall - 3.2, hall - 1.4, 0, .12, FRAME); }
  }
  // Barrel roof over the hall with raised seams and roof lights.
  const ry = z => hall + 4.6 * Math.max(0, Math.sin(Math.PI * (z - F) / (B - F))) ** .8, roof = (u, v) => { const x = W - .8 + u * (E - W + .8), z = B + .8 - v * (B - F + .8); return [x, ry(Math.min(B, z)) + .3, z]; };
  sheet(b, roof, 1, 12, .5, 0xb4b9bb, 0x8b8f90, GREY);
  for (let i = 1; i < 38; i++) for (let j = 0; j < 8; j++) { const x = W + i * 3, p = roof(0, j / 8), q = roof(0, (j + 1) / 8); for (const m of [-1, 1]) d.pushQuad(0, [x + m * .08, p[1], p[2]], [x + m * .08, q[1], q[2]], [x, q[1] + .14, q[2]], [x, p[1] + .14, p[2]], 0x9da3a6, [m, .7, 0]); }
  for (let i = 0; i < 6; i++) { const x = W + 12 + i * 17.5; addBox(b, x - 1.2, x + 1.2, 18, 20.75, -14, 20, 0x71848e, GLASS); addBox(b, x - 1.35, x + 1.35, 18, 20.4, -14.2, 20.2, GREY); }
  for (let j = 0; j < 12; j++) { const z0 = B - j * 94 / 12, z1 = B - (j + 1) * 94 / 12; b.pushQuad(0, [W, hall, z0], [W, ry(z0), z0], [W, ry(z1), z1], [W, hall, z1], WALL, [-1, 0, 0]); }

  // Meeting block with ribbon windows and a cut back east corner.
  const top = 24, ring = [[E, B], [E, F], [38.4, F], [38.4, -56], [74, -56], [74.8, -45.3], [107.7, -25.6], [110.6, 33.5], [97.1, 37], [97, 43.8]];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], e = edge(p, q, 1); if (i === 0) { e.quad(b, 0, e.len, hall, top, 0, WALL); return; } if (i < 4) return;
    e.quad(b, 0, e.len, -7, .8, .03, 0x7f8383); e.quad(b, 0, e.len, .8, top, 0, WALL);
    const n = Math.max(1, Math.round(e.len / 8)), w = e.len / n;
    for (let f = 0; f < 4; f++) { const y = 1.4 + f * 5.6; for (let c = 0; c < n; c++) { const s = c * w; e.quad(b, s + .7, s + w - .7, y, y + 3, .03, 0x587180, GLASS); if ((c * 3 + f * 5 + i) % 6 === 0) e.quad(b, s + .8, s + w / 2, y + .1, y + 2.9, .05, 0x97a09e, GLOW); for (let m = 1; m < 5; m++) { const t = s + .7 + (w - 1.4) * m / 5; fin(d, e, t - .04, t + .04, y, y + 3, .03, .12, FRAME); } }
      fin(b, e, 0, e.len, y + 3, y + 3.35, 0, .6, WHITE); fin(b, e, 0, e.len, y - .35, y, 0, .18, GREY); }
    for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .3, Math.max(.3, c * w)); fin(b, e, s - .3, s + .3, .8, top, 0, .3, WHITE); }
  });
  slab(b, [ring[0], ring[1], ...ring.slice(5)], top, 0x9c9e9b);
  // Glazed lobby along the whole street front.
  const G = -49, lobby = edge([W + 4, G], [38.4, G], 1), hall2 = edge([38.4, -57.5], [76, -57.5], 1), h = x => 15.5 + (x - W) / 170 * 9;
  curtain(L, lobby, 0, lobby.len, .4, 14.6, { step: 2, rows: 6, glass: 0x7e959f, depth: 0, major: 4, lit: (c, r) => r < 4 && (c * 7 + r * 3) % 9 < 2 + (r === 1 ? 1 : 0), frame: FRAME }); lobby.quad(b, 0, lobby.len, -7, .4, .02, 0x7f8383);
  for (let i = 0; i < 8; i++) { const x0 = W + 4 + i * (38.4 - W - 4) / 8, x1 = W + 4 + (i + 1) * (38.4 - W - 4) / 8, y = x => h(x) - .9; b.pushQuad(GLASS, [x0, 14.6, G], [x0, y(x0), G], [x1, y(x1), G], [x1, 14.6, G], 0x7e959f, [0, 0, -1]); addBox(b, x0 - .1, x0 + .1, 14.6, y(x0) + .2, G - .06, G, FRAME); for (let k = 1; k < 8; k++) { const x = x0 + (x1 - x0) * k / 8; addBox(d, x - .045, x + .045, 14.6, y(x), G - .1, G, FRAME); } b.pushQuad(0, [x0, 14.5, G - .08], [x0, 14.8, G - .08], [x1, 14.8, G - .08], [x1, 14.5, G - .08], FRAME, [0, 0, -1]); }
  // Walls that close the step between the lobby roof, the hall and the meeting block.
  for (let i = 0; i < 6; i++) { const x0 = W + i * (E - W) / 6, x1 = W + (i + 1) * (E - W) / 6; b.pushQuad(0, [x0, hall - .5, F + 2.6], [x0, h(x0) + 1.2, F + 2.6], [x1, h(x1) + 1.2, F + 2.6], [x1, hall - .5, F + 2.6], 0xb4b9bb, [0, 0, 1]); }
  b.pushQuad(0, [E, 14, F], [E, top, F], [76, top, F], [76, 14, F], WALL, [0, 0, -1]); b.pushQuad(0, [E, 14, B - 1], [E, top, B], [E, top, F], [E, 14, F], WALL, [-1, 0, 0]);
  curtain(L, hall2, 0, hall2.len, .4, 21, { step: 1.9, rows: 8, glass: 0x7e959f, depth: 0, major: 5, lit: (c, r) => (c * 7 + r * 3) % 9 < 2, frame: FRAME }); hall2.quad(b, 0, hall2.len, -7, .4, .02, 0x7f8383);
  for (const [x, z0, z1, k] of [[W + 4, G, F, -1], [76, -57.5, F, 1], [38.4, -57.5, G, -1]]) { b.pushQuad(GLASS, [x, -7, z0], [x, h(x) - .8, z0], [x, h(x) - .8, z1], [x, -7, z1], 0x587180, [k, 0, 0]); for (let j = 1; j < 6; j++) addBox(d, x - .06, x + .06, j * 2.6, j * 2.6 + .1, z0, z1, FRAME); }
  // Wing roof rising from west to east over the lobby, thin edge, round columns outside the glass.
  const wing = (u, v) => { const x = W - 3 + u * 176, front = -56 - 8 * Math.sin(Math.min(1, u * 1.15) * Math.PI / 2) ** 2, z = front + v * (F + 3 - front); return [x, h(x) + 1.1 * Math.sin(u * Math.PI) + .5 - (v < .5 ? (.5 - v) ** 2 * 2 : 0), z]; };
  sheet(b, (u, v) => { const p = wing(1 - u, v); return p; }, 14, 4, .75, 0xc6cacb, 0xb7babb, WHITE);
  for (let i = 0; i < 12; i++) { const u = .03 + i * .085, p = wing(u, .22); if (p[0] > 38 && p[0] < 76) p[2] = -60.5; column(b, p[0], p[2], -7, p[1] - .4, .42, WHITE, 10); addStrut(b, [p[0], p[1] - 4, p[2]], [p[0] + 3, p[1] - .6, p[2] + 4], .14, WHITE); addStrut(b, [p[0], p[1] - 4, p[2]], [p[0] - 3, p[1] - .9, p[2] + 4], .14, WHITE); }
  for (let i = 0; i < 24; i++) { const p = wing(.03 + i * .04, .5); addBox(b, p[0] - .25, p[0] + .25, p[1] - .86, p[1] - .8, p[2] - .25, p[2] + .25, 0xffe6bd, GLOW, { bottom: true, top: false }); }
  // Entrances: two portals with doors and a low canopy.
  for (const [x, z] of [[-30, G], [20, G], [57, -57.5]]) {
    addBox(b, x - 6, x + 6, 3.6, 4.1, z - 5, z, WHITE, 0, { bottom: true }); addBox(b, x - 5.7, x + 5.7, 3.52, 3.58, z - 4.7, z - .4, 0xffe6bd, GLOW, { bottom: true, top: false });
    for (const o of [-5.6, 5.6]) addBox(b, x + o - .2, x + o + .2, -7, 3.6, z - 4.8, z - 4.4, GREY);
    addBox(b, x - 5, x + 5, 0, 3.2, z - .5, z - .1, 0x4a606d, GLASS, { top: true }); for (let i = -4; i <= 4; i++) addBox(d, x + i * 1.2 - .05, x + i * 1.2 + .05, 0, 3.2, z - .58, z - .5, FRAME);
  }
  // Blank sign band, stair cores and roof plant.
  addBox(b, -78, -52, 12.6, 14.2, G - .35, G - .1, 0x45606f, 0, { bottom: true });
  parapet(b, rect(44, 92, -30, 24), top + 3.2, .8, WALL); for (const [p, q] of [[[44, -30], [92, -30]], [[92, -30], [92, 24]], [[92, 24], [44, 24]], [[44, 24], [44, -30]]]) { const e = edge(p, q, 1); panels(L, e, 0, e.len, top, top + 3.2, GREY, { w: 4, h: .5 }); }
  for (const [x, z] of [[56, -14], [70, -14], [84, -14], [56, 8], [70, 8]]) plant(L, x, z, top + 3.2, 6, 8, 2.6); plant(L, 30, 28, top, 9, 7, 3);
  turn(L, 28.2);
}
