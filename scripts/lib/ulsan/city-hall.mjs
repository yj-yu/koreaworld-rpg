// Ulsan City Hall, main building: wide slab over a lower south block with an entrance hall.
import { slab, tube, addStrut, walls, railing, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { grow, ringWall, prism, parapet } from './shared.mjs';

const STONE = 0xc3bbac, STONE2 = 0xa79f91, WHITE = 0xd2d1cc, GL = 0x55748a, DARK = 0x464d53, FRAME = 0xaab1b5, ROOF = 0x8f9089;
// Outline axes: u runs along the front, v to the south. Taken from the OSM outline.
const U = [.953, -.3016], V = [.3016, .953], at = ([u, v]) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(at);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Curtain wall: glass, floor bands, piers; panes and thin bars close up. */
function curtain(L, e, y0, y1, floors, bay, { s0 = 0, s1 = e.len, pier = .5, band = .9, lit = .1, out = .3, hex = STONE, fine = 2 } = {}) {
  const { b, d } = L, h = (y1 - y0) / floors, n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(b, s0, s1, y0, y1, 0, GL, GLASS);
  for (let f = 0; f <= floors; f++) { const y = y0 + f * h; e.bar(b, s0, s1, Math.max(y0, y - band / 2), Math.min(y1, y + band / 2), 0, out * .6, hex === STONE ? WHITE : hex); }
  for (let k = 0; k <= n; k++) { const s = Math.min(s1 - pier / 2, Math.max(s0 + pier / 2, s0 + k * w)); e.bar(b, s - pier / 2, s + pier / 2, y0, y1, 0, out, hex); }
  for (let f = 0; f < floors; f++) {
    const a = y0 + f * h + band / 2, c = y0 + (f + 1) * h - band / 2;
    for (let k = 0; k < n; k++) if (rnd() < lit) e.quad(b, s0 + k * w + pier / 2, s0 + (k + 1) * w - pier / 2, a, c, .03, 0xc9c4b2, GLOW);
    e.quad(d, s0, s1, a + (c - a) * .3 - .03, a + (c - a) * .3 + .03, .07, FRAME);
  }
  for (let k = 0; k < n; k++) for (let m = 1; m < fine; m++) { const s = s0 + (k + m / fine) * w; e.quad(d, s - .035, s + .035, y0, y1, .08, FRAME); }
}

export function cityHall(L) {
  const { b, d } = L; seed = 7;
  const C = 11.9, low = box(-25.7, 49.8, -13.4, 21.8), H = 47.5, P = 13.2, T = box(-25.7, 49.8, -13.4, 8.6);
  ringWall(b, grow(low, .35), -4, .6, STONE2); slab(b, grow(low, .35), .6, 0xaaa69b);
  // South block, three floors, with a roof garden.
  walls(low, (e, i) => {
    if (i === 2) { curtain(L, e, .6, P, 3, 4.2, { s1: 24.6, pier: .9 }); curtain(L, e, .6, P, 3, 4.2, { s0: e.len - 24.6, pier: .9 }); e.quad(b, 24.6, e.len - 24.6, .6, P, 0, GL, GLASS); }
    else if (i === 0) curtain(L, e, .6, P, 3, 5, { pier: 1, lit: .05 });
    else { e.quad(b, 0, e.len, .6, P, 0, STONE); for (let k = 0; k < 6; k++) for (const y of [1.9, 5.9, 9.9]) { const s = 3.2 + k * 5.4; e.quad(b, s, s + 2.4, y, y + 2.2, .05, GL, GLASS); e.bar(d, s - .1, s + 2.5, y - .12, y, 0, .14, WHITE); e.bar(d, s + 1.15, s + 1.25, y, y + 2.2, .05, .1, FRAME); } }
  });
  const garden = box(-25.7, 49.8, 8.6, 21.8); parapet(b, garden, P, 1.1, .4, WHITE, 0x8d8a7d);
  for (const [u, v, l] of [[-18, 15, 9], [-4, 15, 6], [27, 15, 6], [40, 15, 9]]) { prism(b, box(u - l / 2, u + l / 2, v - 2, v + 2), P, P + .55, STONE2, { top: 0x64754f }); }
  // Tower slab: twelve floors over the south block, glass centre between stone wings.
  const y0 = P, fl = 9, front = edge(at([-25.7, 8.6]), at([49.8, 8.6]), -1), back = edge(at([-25.7, -13.4]), at([49.8, -13.4]), 1);
  for (const e of [front, back]) {
    curtain(L, e, y0, H - 3.4, fl, 4, { s0: 3.2, s1: 25.6, pier: .75 }); curtain(L, e, y0, H - 3.4, fl, 4, { s0: e.len - 25.6, s1: e.len - 3.2, pier: .75 });
    e.quad(b, 0, 3.2, y0, H - 3.4, .45, STONE); e.quad(b, e.len - 3.2, e.len, y0, H - 3.4, .45, STONE);
    for (const [s, k] of [[3.2, 1], [e.len - 3.2, -1]]) b.pushQuad(0, e.p(s, y0, 0), e.p(s, H - 3.4, 0), e.p(s, H - 3.4, .45), e.p(s, y0, .45), STONE, [e.dx * k, 0, e.dz * k]);
    for (const [s, k] of [[0, -1], [e.len, 1]]) b.pushQuad(0, e.p(s, y0, 0), e.p(s, H - 3.4, 0), e.p(s, H - 3.4, .45), e.p(s, y0, .45), STONE, [e.dx * k, 0, e.dz * k]);
    // Taller centre bay stands proud of the slab.
    for (const s of [25.6, e.len - 25.6]) e.bar(b, s - .6, s + .6, y0, H + 1.6, 0, 2.2, WHITE);
    e.quad(b, 26.2, e.len - 26.2, y0, H - .8, 1.5, 0x4d6d85, GLASS);
    for (let f = 1; f <= fl; f++) { const y = y0 + f * (H - 3.4 - y0) / fl; e.bar(b, 26.2, e.len - 26.2, y - .14, y + .14, 1.5, 1.78, FRAME); }
    for (let k = 1; k < 12; k++) { const s = 26.2 + (e.len - 52.4) * k / 12; e.bar(k % 3 ? d : b, s - .05, s + .05, y0, H - .8, 1.5, 1.72, FRAME); }
    e.bar(b, 25, e.len - 25, y0 - .1, y0 + .7, 0, 2.2, WHITE);
    e.bar(b, 25, e.len - 25, H - .8, H + 1.6, 0, 2.2, WHITE);
    for (const y of Array.from({ length: fl }, (_, i) => y0 + (i + .97) * (H - 3.4 - y0) / fl)) { e.quad(d, 0, 3.2, y - .03, y + .03, .47, STONE2); e.quad(d, e.len - 3.2, e.len, y - .03, y + .03, .47, STONE2); }
  }
  for (const i of [1, 3]) { const e = edge(T[i], T[(i + 1) % 4], 1); e.quad(b, 0, e.len, y0, H - 3.4, 0, STONE); curtain(L, { ...e, quad: e.quad, bar: e.bar }, y0, H - 3.4, fl, 3, { s0: 8.6, s1: 13.4, pier: .4, out: .25 });
    for (let f = 1; f < fl; f++) { const y = y0 + f * (H - 3.4 - y0) / fl; for (const [p, q] of [[0, 8.4], [13.6, e.len]]) e.quad(d, p, q, y - .03, y + .03, .03, STONE2); } }
  // Top floor set back under a thin flying roof.
  slab(b, T, H - 3.4, ROOF); ringWall(b, box(-23.2, 47.3, -11, 6.2), H - 3.4, H - .5, GL, GLASS);
  for (const u of [-23, -16.5, -10, -3.4, 27.2, 33.8, 40.4, 47.1]) for (const v of [-13, 8.2]) { const [x, z] = at([u, v]); tube(b, [[x, H - 3.4, z], [x, H - .5, z]], .2, WHITE, { sides: 6 }); }
  prism(b, box(-26.6, 50.7, -14.4, 9.6), H - .5, H, WHITE, { under: true, top: ROOF });
  // Plant rooms, lift head and antenna on the roof.
  prism(b, box(3, 21, -9, 4.4), H, H + 3.4, 0xb3b0a7, { top: ROOF });
  for (const u of [-16, -9, 32, 39]) { prism(b, box(u - 2.2, u + 2.2, -6, -2), H, H + 1.8, 0x9ba1a3); for (const k of [-1.1, 1.1]) prism(d, box(u + k - .7, u + k + .7, -4.7, -3.3), H + 1.8, H + 2.1, DARK); }
  { const [x, z] = at([C, -2]); tube(b, [[x, H + 3.4, z], [x, H + 11, z]], t => .16 - t * .1, 0xb5b8b8, { sides: 6 }); for (const y of [6, 8]) addStrut(d, [x - .8, H + y, z], [x + .8, H + y, z], .04, 0xb5b8b8); }
  // Entrance hall on the front, columns two floors tall.
  const hall = box(0, 23.8, 21.8, 28.7), py = 9.4; slab(b, box(-1.2, 25, 21.8, 31.4), .6, 0xb1ada2); ringWall(b, box(-1.2, 25, 21.8, 31.4), -4, .6, STONE2);
  for (let k = 0; k < 4; k++) prism(b, box(1, 22.8, 31.4 + k * .4, 31.8 + k * .4), -4, .48 - k * .13, 0xb7b3a8);
  walls(box(.9, 22.9, 21.8, 26.6), (e, i) => { if (i === 0) return; e.quad(b, 0, e.len, .6, py, 0, 0x5f8196, GLASS); const n = Math.round(e.len / 1.9); for (let k = 0; k <= n; k++) e.bar(k % 3 ? d : b, Math.max(0, e.len * k / n - .06), Math.min(e.len, e.len * k / n + .06), .6, py, 0, .14, FRAME); e.bar(b, 0, e.len, 3.3, 3.5, 0, .2, FRAME); e.quad(b, .5, e.len - .5, py - .55, py - .35, .05, 0xe2dcc4, GLOW); });
  prism(b, grow(hall, .9), py, py + 1.5, WHITE, { under: true, top: ROOF });
  for (let k = 0; k < 6; k++) { const [x, z] = at([.9 + 22 * k / 5, 28.6]); tube(b, [[x, .6, z], [x, py, z]], .38, STONE, { sides: 10 }); }
  { const e = edge(at([.9, 26.6]), at([22.9, 26.6]), -1); for (const s of [8, 11, 14]) { e.quad(b, s - 1.2, s + 1.2, .62, 3.1, .08, 0x33434e, GLASS); e.bar(d, s - .04, s + .04, .62, 3.1, .08, .16, WHITE); for (const k of [-.25, .25]) e.bar(d, s + k - .03, s + k + .03, 1.3, 2.2, .12, .2, 0xc7cbcb); } }
  // Blank name panel over the entrance.
  { const e = edge(at([-.9, 29.6]), at([24.7, 29.6]), -1); e.bar(b, 6, 19.6, py + .28, py + 1.22, 0, .12, 0x6e7478); }
  // Stair tower on the north east corner.
  const st = box(36.6, 50.1, -17.1, -12.8); ringWall(b, st, -4, H - 4.2, STONE); slab(b, st, H - 4.2, ROOF);
  { const e = edge(st[0], st[1], 1); for (let f = 0; f < 11; f++) { e.quad(b, 5.4, 8.2, 2.2 + f * 3.75, 4.6 + f * 3.75, .05, GL, GLASS); e.bar(d, 5.3, 8.3, 2.08 + f * 3.75, 2.2 + f * 3.75, 0, .14, WHITE); e.quad(d, 0, e.len, 5.4 + f * 3.4, 5.46 + f * 3.4, .02, STONE2); } }
  railing(d, [[-1.1, 31.2], [-1.1, 22]].map(p => { const [x, z] = at(p); return [x, .6, z]; }), { h: 1, bars: 2 }); railing(d, [[24.9, 31.2], [24.9, 22]].map(p => { const [x, z] = at(p); return [x, .6, z]; }), { h: 1, bars: 2 });
}
