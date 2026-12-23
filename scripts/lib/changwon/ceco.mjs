// Convention centre: two exhibition halls side by side, a curved roll along the street front, a west annex with a
// white office block, a third hall to the east and a pale rounded edge building at the corner.
// Plan and roof forms follow public aerial imagery (viewed only). Heights, facades and colours are estimated.
import { addBox, addStrut, slab, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { curtain, panels, fin, sheet, plant, parapet, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WALL = 0xc7c8c5, GREY = 0x9aa0a3, WHITE = 0xd3d3ce, FRAME = 0xc3c8ca, ROOF = 0xbdb8ab, BASE = 0x7f8383, LOW = -7;

export function ceco(L) {
  const { b, d } = L, box = (r, i) => edge(r[i], r[(i + 1) % r.length], 1), door = (e, s) => { fin(b, e, s - 2.6, s + 2.6, 0, 4.7, 0, .06, 0x7d8a92); fin(b, e, s - 3, s + 3, 4.8, 5.1, 0, 1.6, GREY); for (let j = 1; j < 9; j++) e.quad(d, s - 2.5, s + 2.5, j * .52, j * .52 + .04, .08, 0x656f75); };
  const plain = (e, y, hex = WALL) => { e.quad(b, 0, e.len, LOW, 1.2, .02, BASE); panels(L, e, 0, e.len, 1.2, y, hex, { w: 6, h: 2 }); };
  const ribbons = (e, y0, floors, h, bay = 7, seed = 0) => { const n = Math.max(1, Math.round(e.len / bay)), w = e.len / n; for (let f = 0; f < floors; f++) { const y = y0 + f * h; for (let c = 0; c < n; c++) { e.quad(b, c * w + .6, (c + 1) * w - .6, y, y + h * .52, .03, 0x587180, GLASS); if ((c * 3 + f * 5 + seed) % 6 === 0) e.quad(b, c * w + .7, (c + .5) * w, y + .1, y + h * .5, .05, 0x97a29f, GLOW); for (const m of [.33, .67]) e.quad(d, (c + m) * w - .04, (c + m) * w + .04, y, y + h * .52, .06, FRAME); } fin(b, e, 0, e.len, y + h * .52, y + h * .52 + .3, 0, .5, WHITE); fin(d, e, 0, e.len, y - .3, y, 0, .18, GREY); } };

  // Twin halls: low pitched flat roofs that meet at a valley, a lower strip along the south, rows of solar panels.
  const W = -95, E = 45, F = -25.5, S = 48.5, top = 17, V = -23, pitch = z => top + 1.6 * (1 - Math.abs((z - 5) / 31)), H = rect(W, E, F, S);
  plain(box(H, 2), top - 1, 0xbfc1bf); box(H, 1).quad(b, 0, S - F, LOW, top - .4, 0, WALL); { const e = box(H, 2); for (let i = 0; i < 9; i++) { const s = 8 + i * 15.5; door(e, s); e.quad(b, s - 2.4, s + 5, top - 4.4, top - 2.6, .05, 0x5b717d, GLASS); } fin(b, e, 0, e.len, top - 1, top - .4, 0, .3, WHITE); }
  slab(b, rect(W, E, 34, S), top - .4, 0xb2aea3);
  for (const [x0, x1] of [[W, V - 1.5], [V + 1.5, E]]) { for (const [z0, z1] of [[F, 5], [5, 34]]) b.pushQuad(0, [x0, pitch(z0), z0], [x1, pitch(z0), z0], [x1, pitch(z1), z1], [x0, pitch(z1), z1], ROOF, [0, 1, 0]); b.pushQuad(0, [x0, top - .4, 34], [x1, top - .4, 34], [x1, pitch(34), 34], [x0, pitch(34), 34], WALL, [0, 0, 1]);
    const n = Math.round((x1 - x0) / 2.6); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; for (const [z0, z1] of [[F, 5], [5, 34]]) d.pushQuad(0, [x - .06, pitch(z0) + .04, z0], [x + .06, pitch(z0) + .04, z0], [x + .06, pitch(z1) + .04, z1], [x - .06, pitch(z1) + .04, z1], 0xa39f94, [0, 1, 0]); }
    for (let r = 0; r < 8; r++) { const z = -14 + r * 5.6; for (let k = 0, m = Math.floor((x1 - x0 - 12) / 9); k < m; k++) { const x = x0 + 7 + k * 9, y = pitch(z) + .15; (r % 2 ? d : b).pushQuad(0, [x, y, z + .8], [x + 8.3, y, z + .8], [x + 8.3, y + .5, z - .8], [x, y + .5, z - .8], 0x4b5860, [0, .95, .3]); } } }
  addBox(b, V - 1.5, V + 1.5, top - 1, top + 2.3, F, S, 0xc9c5b9); for (const z of [F, S]) addBox(d, V - 1.6, V + 1.6, top + 2.3, top + 2.42, z - .4, z + .4, GREY);

  // Curved roll over the foyer along the whole street front, glazed wall under it.
  const A = -92, C = 70, R0 = -40, roll = (u, v) => { const t = v * Math.PI / 2; return [A + u * (C - A), 7.5 + 11.2 * Math.sin(t) ** .9, F - (F - R0) * Math.cos(t)]; };
  sheet(b, roll, 1, 9, .5, 0x9fa19c, 0x8b8f90, WHITE);
  for (let i = 1; i < 41; i++) for (let j = 0; j < 6; j++) { const u = i / 41, p = roll(u, j / 6), q = roll(u, (j + 1) / 6); d.pushQuad(0, [p[0] - .06, p[1] + .06, p[2] - .04], [p[0] + .06, p[1] + .06, p[2] - .04], [q[0] + .06, q[1] + .06, q[2] - .04], [q[0] - .06, q[1] + .06, q[2] - .04], 0x858883, [0, .7, -.7]); }
  for (const [x, k] of [[A, -1], [C, 1]]) for (let j = 0; j < 9; j++) { const p = roll(0, j / 9), q = roll(0, (j + 1) / 9); b.pushQuad(0, [x, LOW, p[2]], [x, p[1], p[2]], [x, q[1], q[2]], [x, LOW, q[2]], WALL, [k, 0, 0]); }
  const lobby = edge([A, R0], [C, R0], 1); lobby.quad(b, 0, lobby.len, LOW, .4, .02, BASE); curtain(L, lobby, 0, lobby.len, .4, 7.2, { step: 2.4, rows: 3, glass: 0x7e959f, depth: 0, major: 4, frame: FRAME, lit: (c, r) => r < 2 && (c * 7 + r * 3) % 9 < 2 });
  // Long glass canopy in front, on slim posts, with three portals.
  { const z0 = -51, z1 = R0, x0 = -90, x1 = 12; b.pushQuad(GLASS, [x0, 6.3, z0], [x1, 6.3, z0], [x1, 6.9, z1], [x0, 6.9, z1], 0x6f8c8b, [0, 1, 0]); b.pushQuad(0, [x0, 6.2, z0], [x1, 6.2, z0], [x1, 6.8, z1], [x0, 6.8, z1], 0x8fa3a2, [0, -1, 0]); addBox(b, x0, x1, 5.95, 6.45, z0 - .3, z0, WHITE, 0, { bottom: true });
    for (let i = 0; i <= 14; i++) { const x = x0 + .4 + i * (x1 - x0 - .8) / 14; column(b, x, z0 + .4, LOW, 6, .2, WHITE, 8); addStrut(i % 2 ? d : b, [x, 6.1, z0], [x, 6.7, z1], .12, FRAME); }
    for (const x of [-70, -38, -6]) { addBox(b, x - 5, x + 5, 0, 3.4, z1 - 1.6, z1, 0x4a606d, GLASS); addBox(b, x - 5.3, x + 5.3, 3.4, 3.8, z1 - 2, z1, WHITE, 0, { bottom: true }); for (let i = -4; i <= 4; i++) addBox(d, x + i * 1.2 - .05, x + i * 1.2 + .05, 0, 3.4, z1 - 1.68, z1 - 1.6, FRAME); addBox(b, x - 4.6, x + 4.6, 3.34, 3.39, z1 - 1.9, z1 - 1.7, 0xffe6bd, GLOW, { bottom: true, top: false }); } }

  // West annex under a gently rounded white roof, and the white office block at its street end.
  { const X0 = -130, X1 = -96, Z0 = -34, Z1 = 45, y = v => 15.2 + 2.4 * Math.sin(Math.PI * Math.min(1, .15 + v * .85)); const r = rect(X0, X1, Z0, Z1); for (const i of [2, 3]) { const e = box(r, i); plain(e, 15.4); for (let k = 0; k < (i === 2 ? 2 : 4); k++) door(e, 9 + k * 17); }
    sheet(b, (u, v) => { const x = X1 - u * (X1 - X0 + .6); return [x, y(1 - u), Z0 + v * (Z1 + .6 - Z0)]; }, 8, 1, .5, 0xd6d5cd, GREY, WHITE); for (let i = 1; i < 20; i++) addBox(d, X0 + 1, X1, 15.2, 15.24, Z0 + i * 4, Z0 + i * 4 + .1, GREY); for (let i = 0; i < 6; i++) plant(L, X0 + 5 + i * 5, 24, 17, 3, 5, 1.7);
    b.pushQuad(0, [X1, 14, F], [X1, 18, F], [X1, 18, S], [X1, 14, S], WALL, [1, 0, 0]); }
  { const r = rect(-130, -97, -63, -34), h = 22; for (const i of [0, 1, 3]) { const e = box(r, i); plain(e, h, WHITE); ribbons(e, 2.4, 4, 4.9, 6.6, i); } const s = box(r, 2); s.quad(b, 0, s.len, 14, h, 0, WHITE); parapet(b, r, h, 1.1, WHITE, 0xc9ccc6); addBox(b, -118, -100, h, h + 3.4, -46, -37, WHITE); plant(L, -103, -54, h, 7, 10, 2.6); }

  // Rounded corner building: pale edge band that wraps the east end, ribbon windows below.
  { const r = [[70, -42], [84, -43], [97, -39], [106, -33], [110, -25], [111.4, 40.2], [96, 40.2], [96, -10], [70, -10]], h = 19.5; for (let i = 0; i < 6; i++) { const e = box(r, i); e.quad(b, 0, e.len, LOW, .8, .03, BASE); e.quad(b, 0, e.len, .8, h, 0, WALL); if (e.len > 6) ribbons(e, 1.6, 4, 4.4, 7, i); fin(b, e, 0, e.len, h - 1, h + .7, 0, .5, WHITE); }
    slab(b, r, h, 0xc3c4be); slab(b, [[98, -36], [104, -31], [107.4, -24], [108.6, 38], [100, 38], [100, -28]], h + .5, 0xd6d6d0); const e = edge([70, -10], [70, -42], 1); e.quad(b, 0, e.len, 10, h, 0, WALL); plant(L, 86, -20, h, 5, 5, 2.4); }
  // Third hall and the sunk terrace north of it.
  { const r = rect(E + .02, 96, -9.5, 46), h = 20.5; for (const i of [0, 2, 3]) { const e = box(r, i); if (i === 2) { plain(e, h, 0xbfc1bf); for (const s of [8, 24, 40]) door(e, s); ribbons(e, 7, 2, 4.8, 7); } else e.quad(b, 0, e.len, i ? LOW : 8, h, 0, WALL); } box(r, 1).quad(b, 0, 55.5, LOW, h, 0, WALL); parapet(b, r, h, .9, WHITE, 0xcfcfc9); addBox(b, E + 1, 95.6, h + .1, h + .45, 17.8, 18.8, 0xbfc0ba); slab(b, rect(E, 70, F, -9.5), 11, 0x77726a); edge([E, -9.5], [E, F], -1).quad(b, 0, 16, 11, top + .1, 0, WALL); for (let i = 0; i < 4; i++) addBox(d, 49 + i * 5, 52 + i * 5, 11, 11.8, -21, -15, 0x8a8478); }
  // White stepped service blocks on the street side of the corner.
  for (const [r, h] of [[rect(24, 43.2, -53, -39), 16.5], [rect(43, 80, -61, -42), 21.5], [rect(70, 80.5, -48.5, -41), 17]]) { r.forEach((_, i) => { if (i === 2) return; const e = box(r, i); plain(e, h, WHITE); if (e.len > 9) ribbons(e, 2.2, h > 20 ? 4 : 3, 4.7, 6.2, i); }); const e = box(r, 2); e.quad(b, 0, e.len, 9, h, 0, WHITE); parapet(b, r, h, 1, WHITE, 0xb9bbb5); }
  addBox(b, 56, 68, 21.5, 24.3, -58, -48, WHITE); plant(L, 74, -52, 21.5, 6, 7, 2.2); plant(L, 49, -52, 21.5, 5, 8, 2); addBox(d, 57, 67, 24.3, 24.5, -57, -49, GREY);
  turn(L, 25.8);
}
