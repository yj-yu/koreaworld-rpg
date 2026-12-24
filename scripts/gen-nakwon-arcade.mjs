// Nakwon Arcade, 428 Samil-daero, Seoul (1968): shops, a cinema and offices on piers over the road, flats on top.
// node scripts/gen-nakwon-arcade.mjs --write | --check      (after scripts/fit-nakwon-street.mjs --write)
//
// Outlines are mapped ones (Overture Maps, OpenStreetMap contributors, ODbL). Photographs were looked at for the
// shape and never copied. What follows a photograph and what is estimated: scripts/nakwon-arcade.md
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from './lib/namsan-hotels.mjs';
import { mix, pair, strokeDistance, width } from './lib/severance-towers.mjs';
import { civicKit } from './lib/civic-detail.mjs';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { NORTHBOUND, SOUTHBOUND, EAST, WEST } from './fit-nakwon-street.mjs';

const { floor, round, max, min, hypot, abs, PI, sin, cos, ceil, atan2 } = Math;
const id = 'nakwon-arcade', name = '낙원악기상가', english = 'Nakwon Arcade';
const X = 866, Z = -690, dem = heightAt(X, Z), G = (x, z) => heightAt(x, z) - dem;
// Heights above the crossing under the building.
const SOFFIT = 5.6, F2 = 6.2, F = 4, COURT = F2 + 2 * F, ROOF = F2 + 3 * F + 1, OFFICE = F2 + 4 * F + 1.2, STAGE = 24.4, CROWN = 26;
const FLAT = 22.4, H = 2.9, TOP = FLAT + 10 * H, FOOT = -1.6;

const k = civicKit({ id, x: X, z: Z }, [
  ['slate', [72, 77, 86]], ['slab', [98, 102, 110]], ['white', [222, 224, 224]], ['steel', [142, 146, 150]], ['black', [28, 30, 34]], ['cream', [206, 202, 190]],
  ['sign', [244, 244, 238], [236, 236, 226]], ['blue', [30, 92, 158], [16, 48, 92]], ['wood', [112, 84, 62]], ['lamp', [246, 246, 236], [255, 250, 232]], ['ac', [212, 212, 206]], ['under', [146, 145, 140], [46, 43, 35]],
], { rows: 1024, units: 300, bare: true, within: 170, opacity: .34 });
const { cell, uv, png, strip, roof, face, put, tiled, write, detail, pane, beam, box, hedge } = k;

// ---- pictures ------------------------------------------------------------------------------------------------------
const TEAL = [70, 100, 112], SLATE = [72, 77, 86], WHITE = [224, 225, 224];
const r2 = v => +v.toFixed(2);
const dark = c => c.map(v => v * .04 + 2), grain = (i, j, s = 0) => .955 + .09 * hash(i * 7 + s, j * 13 + 5);
const rib = (i, j) => (i % 8 < 1 ? .74 : i % 8 < 2 ? 1.08 : 1) * grain(i >> 3, j >> 4);
// One storey of shops, 12 m by 4 m: ribbed sheets and a band of windows, as on the south front.
for (let n = 0; n < 4; n++) cell('mall' + n, n % 2 * 252, (n >> 1) * 88, 248, 84, (u, v, i, j) => {
  const a = i % 41, room = floor(i / 41) + n * 9;
  if (j < 3) return pair(SLATE.map(c => c * .8), dark(SLATE));
  if (v > .2 && v < .5) {
    if (a < 2 || j < 20 || j > 38) return pair([44, 50, 60], [6, 6, 7]);
    const lit = hash(room, 3) > .55, glass = mix([118, 146, 156], [54, 72, 82], (v - .2) * 3), drawn = hash(room, 7) > .6;
    return pair(drawn ? mix(glass, [176, 180, 174], .55) : glass, lit ? mix([232, 216, 176], [120, 104, 78], (v - .2) * 3) : [9, 11, 14]);
  }
  const c = TEAL.map(q => q * rib(i, j) * (v > .5 && v < .54 ? .8 : 1)); return pair(c, dark(c));
});
cell('rib', 0, 176, 248, 60, (u, v, i, j) => { const c = TEAL.map(q => q * rib(i, j) * (j % 30 < 1 ? .84 : 1)); return pair(c, dark(c)); });
// Flats, 12 m by 2.9 m: white wall, a wide window and one or two small ones, green tinted glass.
const pane2 = (seed, v) => { const lit = hash(seed, 5) > .58, blind = hash(seed, 9) > .62; return [mix(blind ? [170, 178, 170] : [92, 130, 124], blind ? [150, 156, 150] : [48, 72, 74], v), lit ? mix([244, 214, 160], [150, 118, 78], v) : [8, 10, 12]]; };
const flat = (n, wall, plan) => (u, v, i, j) => {
  for (const [q, [l, w, t, h]] of plan.entries()) for (const o of [0, 124]) {
    const x = i - o - l, y = j - t;
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const mid = w > 20 ? abs(x - (w >> 1)) < 1 || w > 34 && abs(x - (w >> 2)) < 1 : false;
    if (x < 1 || y < 1 || x > w - 2 || y > h - 2 || mid) return pair([236, 236, 232], [12, 12, 12]);
    return pair(...pane2(n * 31 + q * 7 + (o ? 3 : 0) + (x > w >> 1 && w > 20 ? 50 : 0), y / h));
  }
  const c = wall.map(q => q * grain(i >> 4, j >> 4, n) * (j < 1 ? .86 : 1)); return pair(c, dark(c));
};
for (let n = 0; n < 4; n++) cell('flat' + n, n % 2 * 252, 240 + (n >> 1) * 64, 248, 60, flat(n, WHITE, [[10 + n % 2 * 4, 36, 16, 26], [62, 15, 18, 20], [92, 22, 17, 24]]));
for (let n = 0; n < 2; n++) cell('end' + n, n * 252, 368, 248, 60, flat(n + 7, WHITE, [[8, 42, 15, 27], [66, 16, 18, 22], [94, 24, 16, 26]]));
cell('bay', 0, 432, 120, 60, (u, v, i, j) => { if (v > .28 && v < .72 && i > 5 && i < 111) { const a = (i - 6) % 26; if (a < 2 || j < 18 || j > 38) return pair([232, 232, 228], [12, 12, 12]); return pair(...pane2(floor((i - 6) / 26) * 5 + 71, (v - .28) * 2)); } const c = SLATE.map(q => q * grain(i >> 4, j >> 3) * (j < 2 ? 1.25 : 1)); return pair(c, dark(c)); });
// Steel mesh under the slab over the carriageway, 10.8 m square, with its lamps.
cell('mesh', 124, 432, 124, 124, (u, v, i, j) => {
  const a = i % 30, b = j % 30, d = hypot(i % 60 - 45, j % 60 - 15), lamp = d < 2.6;
  if (lamp) return pair([252, 252, 246], [255, 252, 238]);
  const glow = 96 * max(0, 1 - d / 26);
  if (a < 1 || b < 1) return pair([212, 212, 210], [34 + glow, 33 + glow, 30 + glow]);
  const c = (i + j) % 2 ? 128 : 156; return pair([c, c, c + 2], [c * .24 + glow * .7, c * .23 + glow * .68, c * .2 + glow * .6]);
});
// Pier, 1 m by 5.6 m: pale concrete over a dark grey foot.
cell('pier', 252, 432, 40, 124, (u, v, i, j) => { const c = (v > .73 ? [74, 78, 84] : [190, 184, 168]).map(q => q * grain(i >> 2, j >> 3) * (abs(v - .73) < .006 ? .8 : 1)); return pair(c, c.map((q, n) => q * (.62 - .2 * v) * [1, .96, .84][n])); });
cell('concrete', 296, 432, 100, 60, (u, v, i, j) => { const c = [168, 166, 158].map(q => q * (i % 25 < 1 || j % 30 < 1 ? .86 : grain(i >> 2, j >> 2))); return pair(c, c.map(q => q * .12)); });
cell('deck', 400, 432, 100, 60, (u, v, i, j) => { const c = [120, 132, 122].map(q => q * (i % 25 < 1 || j % 20 < 1 ? .88 : grain(i >> 2, j >> 2, 3))); return pair(c, dark(c)); });
cell('lawn', 296, 496, 100, 60, (u, v, i, j) => { const c = mix([60, 104, 48], [84, 132, 62], hash(i, j)); return pair(c, dark(c)); });
cell('leaves', 400, 496, 100, 60, (u, v, i, j) => { const c = mix([34, 62, 34], [84, 122, 66], .5 * hash(i, j) + .5 * hash(i >> 2, j >> 2)); return pair(c, dark(c)); });
cell('steps', 0, 496, 120, 60, (u, v, i, j) => { const c = [160, 158, 150].map(q => q * (j % 6 < 1 ? 1.12 : j % 6 < 3 ? .72 : 1) * grain(i >> 3, j)); return pair(c, dark(c)); });
// Ground floor, 12 m by 4.4 m: glazed shops and plain walls between the piers.
const guitar = (x, y) => { const b = hypot(x, (y - .62) * 1.15) < .17 || hypot(x, (y - .4) * 1.25) < .125, hole = hypot(x, y - .5) < .05, neck = abs(x) < .025 && y < .34 && y > .02, head = abs(x) < .045 && y > -.06 && y < .06; return hole ? 2 : neck || head ? 3 : b ? 1 : 0; };
const wares = [[164, 92, 44], [196, 150, 84], [118, 40, 34], [40, 42, 48], [212, 184, 128]];
cell('shop', 0, 890, 504, 100, (u, v, i, j) => {
  i *= 248 / 504; j *= 88 / 100;   // drawn at twice the size, since people walk past it
  const bay = floor(i / 62), a = i % 62;
  if (j < 16) { const c = [[36, 60, 86], [70, 74, 82], [92, 48, 40], [44, 84, 78]][bay]; return pair(c, c.map(q => q * 1.1)); }
  if (a < 3 || j > 82) return pair([84, 88, 94], [18, 18, 17]);
  const door = a > 42, row = j < 53 ? 27 : 55, x = (a % 13 - 6.5) * .042, y = (j - row) / 23, g = !door && y < 1 ? guitar(x, y) : 0, w = wares[floor(hash(floor(a / 13) + bay * 7, row) * 5)];
  let c = mix([176, 164, 144], [112, 104, 94], v); if (g) c = g === 1 ? w : g === 2 ? [24, 20, 18] : [92, 66, 44]; if (door) c = (a - 42) % 10 < 1 ? [150, 154, 156] : [70, 84, 90]; if (j < 20) c = [250, 244, 222];
  return pair(c, j < 20 ? [255, 244, 210] : c.map(q => q * 1.05));
});
cell('plain', 252, 560, 248, 88, (u, v, i, j) => { const bay = floor(i / 62), a = i % 62, shut = bay % 2 === 0 && a > 8 && a < 54 && j > 26; const c = shut ? [128, 134, 138].map(q => q * (j % 4 < 1 ? .74 : 1)) : (v > .73 ? [74, 78, 84] : [182, 176, 160]).map(q => q * grain(i >> 3, j >> 3)); return pair(c, c.map(q => q * .14)); });
// Second floor behind the entrance: a long shop window full of guitars.
cell('hall', 0, 652, 248, 60, (u, v, i, j) => { const a = i % 62, x = (i % 13 - 6.5) * .042, g = j > 12 && j < 40 ? guitar(x, (j - 15) / 23) : 0, w = wares[floor(hash(floor(i / 13), 8) * 5)]; let c = mix([214, 204, 182], [150, 138, 120], v); if (g) c = g === 1 ? w : [70, 48, 34]; if (j < 6) c = [255, 248, 226]; if (a < 2) c = [40, 44, 52]; return pair(c, c.map(q => q * .92)); });
// Boards: letters by strokeDistance, own drawings.
const board = (w, h, rows) => (i, j) => { let best = 9; for (const [text, y, s] of rows) { const l = width(text, 1); best = min(best, strokeDistance(text, (i - w / 2) / s + l / 2, (j - y) / s) - .05); } return best; };
const big = board(248, 60, [['낙 원 악 기 상 가', 8, 1.85], ['지 하 시 장', 38, 1.1]]);
cell('blue-board', 252, 652, 248, 60, (u, v, i, j) => { const d = big(i, j), on = d < .95, edge = i < 2 || j < 2 || i > 241 || j > 53, halo = max(0, 1 - d / 3.4); const c = [34, 104, 172].map(q => q * (i % 27 < 1 ? .85 : 1)); return pair(on ? [240, 242, 240] : edge ? [206, 210, 212] : c, on ? [214, 226, 238] : mix([12, 40, 74], [120, 184, 236], halo * .8)); });
// Three film posters without a title or a face.
cell('poster0', 0, 716, 80, 108, (u, v, i, j) => { const x = u - .5, y = v - .42, r = hypot(x, y * 1.35), a = atan2(y, x); let c = mix([150, 32, 40], [84, 16, 30], v); if (r < .34) c = r < .06 || abs(r - .2) < .075 && abs(((a / (PI / 3)) % 1 + 1.5) % 1 - .5) < .3 ? [150, 32, 40] : [232, 212, 160]; if (v > .78) c = [232, 212, 160].map(q => q * (j % 9 < 4 && u > .14 && u < .86 ? .4 : 1)); if (i < 3 || j < 3 || i > 72 || j > 100) c = [214, 176, 90]; return pair(c, c.map(q => q * .85)); });
cell('poster1', 84, 716, 80, 108, (u, v, i, j) => { let c = mix([244, 196, 84], [222, 104, 52], v); const moon = hypot(u - .68, (v - .22) * 1.35) < .15; if (moon) c = [252, 240, 208]; const roofline = .62 + .1 * abs(((u * 4) % 1) - .5) - .08 * (floor(u * 4) % 2); if (v > roofline) c = [58, 40, 56]; if (v > roofline + .06 && v < .86 && floor(u * 16) % 2 && floor(v * 22) % 2) c = [250, 214, 120]; if (i < 3 || j < 3 || i > 72 || j > 100) c = [40, 92, 96]; return pair(c, c.map(q => q * .85)); });
cell('poster2', 168, 716, 80, 108, (u, v, i, j) => { let c = mix([42, 64, 110], [18, 26, 52], v); const beamed = abs(u - .5) < .04 + (v - .1) * .42; if (beamed && v > .1) c = mix([236, 226, 180], [96, 112, 146], v); if (v > .72) { const s = floor(u * 7), y = .78 + .03 * hash(s, 4); if (hypot((u * 7) % 1 - .5, (v - y) * 9) < .36 || v > y + .04) c = [14, 18, 34]; } if (i < 3 || j < 3 || i > 72 || j > 100) c = [196, 200, 204]; return pair(c, c.map(q => q * .85)); });
// The hanging over the east mouth: guitars in a burst of rays, and the name.
const east = board(248, 150, [['낙원', 14, 4.1], ['악기상가', 100, 1.85]]);
cell('banner', 252, 716, 248, 150, (u, v, i, j) => {
  const cx = 66, cy = 74, dx = i - cx, dy = j - cy, r = hypot(dx, dy), a = atan2(dy, dx), burst = r < 58 + 13 * abs(((a / PI * 11) % 1 + 1) % 1 - .5) * 2;
  let c = burst ? [238, 238, 244] : floor((a / PI + 1) * 22) % 2 ? [122, 126, 214] : [98, 102, 196];
  const q = .62, gx = (dx * cos(q) + dy * sin(q)) / 118, gy = (-dx * sin(q) + dy * cos(q)) / 118 + .5, g = guitar(gx, gy); if (g) c = g === 1 ? [40, 42, 64] : g === 2 ? [238, 238, 244] : [40, 42, 64];
  const d = east(i - 62, j); if (d < 2.1) c = [238, 238, 244]; if (d < 1.05) c = [30, 32, 48]; if (i < 2 || j < 2 || i > 241 || j > 143) c = [40, 44, 62];
  return pair(c, c.map(z => z * .5));
});
cell('sky', 0, 828, 120, 60, (u, v, i, j) => { const c = i % 20 < 1 || j % 28 < 1 ? [170, 176, 176] : mix([176, 196, 196], [206, 218, 214], hash(i >> 4, j >> 4)); return pair(c, [66, 60, 44]); });

// ---- outlines, clockwise on the map ----------------------------------------------------------------------------------
const flatten = p => [p[0], p[2]], lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const on = z => [845.7 + (z + 652) * -.1159, z];                                  // the straight part of the west wall
const [S0, S1, S2, S3, S4, S5, SE, SW] = [[871.8, -612.8], [864.4, -613.6], [863.9, -612.2], [848.8, -614], [848.2, -615.6], [841.1, -616.4], [876.5, -650], [845.7, -652]];
const [M1, M2, M3, M4, M5, M6, M7, M8, M9, M10, M11, M12, M13] = [[847.6, -668.4], [849.7, -696.8], [853, -723], [854.8, -722.7], [855.4, -735.8], [893.1, -732.2], [903.6, -717.6], [925.8, -687.4], [924.6, -672.5], [893.4, -679.7], [893.3, -673.6], [884.6, -668.9], [878.2, -667.6]];
const [N0, N1, N2] = [[841.8, -768.4], [868.9, -780.6], [883.5, -748.2]];
const kz = 110950 / 111320, A = [[855.8, -723.6], [870, -721.2], [900.1, -718], [896.9, -689.4], [868.3, -692.8], [851.5, -695.4]].map(([x, z]) => [x, z * kz]);
const stage = [SE, S0, S1, S2, S3, S4, S5, SW], office = [M5, N0, N1, N2, M6];
const C0 = [852, -684], C1 = [874.5, -684], C2 = [874.5, -656], C3 = [852, -656], W0 = [848.75, -684], E0 = [874.5, -650.1], I0 = [852, -651.6];
const deckNorth = [W0, M2, M3, M4, M5, M6, M7, M8, M9, M10, C1], deckEast = [C1, M10, M11, M12, M13, SE, E0], deckWest = [SW, M1, W0, C0, I0], deckSouth = [C3, C2, E0, I0];
const inside = ([x, z], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [u, v] = P[j]; if (b > z !== v > z && x < (u - a) * (z - b) / (v - b) + a) c = !c; } return c; };
const outline = [S0, S1, S2, S3, S4, S5, SW, M1, M2, M3, M4, M5, N0, N1, N2, M6, M7, M8, M9, M10, M11, M12, M13, SE];
const tops = uv('deck').slice(0, 3), quad = (pts, c, up) => { const [a, b, d] = pts, n = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), m = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), o = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); face(n * up[0] + m * up[1] + o * up[2] < 0 ? pts.slice().reverse() : pts, c); };

// ---- shop storeys ----------------------------------------------------------------------------------------------------
// Coping, the slab over the road and a slate line at each floor.
const lines = (s, ys, a = 0, b = s.length) => { s.extrusion(a, b, SOFFIT, F2 + .15, -.1, .22, uv('slab')); detail(() => ys.forEach(y => s.extrusion(a, b, y - .12, y + .12, 0, .14, uv('slate')))); };
const coping = (s, y, a = 0, b = s.length, h = .9) => { s.extrusion(a, b, y - .1, y + h, -.3, .12, uv('slate')); };
const storeys = (s, n, a = 0, b = s.length, y0 = F2, seed = 0) => { for (let j = 0; j < n; j++) for (let l = a, i = 0; l < b - .02; l += 12, i++) put(s, l, min(b, l + 12), y0 + j * F, y0 + (j + 1) * F, 0, 'mall' + floor(hash(seed + i * 3, j) * 4), 0, (min(b, l + 12) - l) / 12); };
const sheet = (s, a, b, y, Y, d = 0) => tiled(s, a, b, y, Y, d, 'rib', 12, 3);
const wall = (p, q, n, top, seed) => { const s = strip(p, q), l = s.length; if (l < 1.7) s.surface(0, l, F2, top, 0, uv('slate')); else { storeys(s, n, 0, l, F2, seed); if (top > F2 + n * F + .05) sheet(s, 0, l, F2 + n * F, top); } lines(s, l < 1.7 ? [] : Array.from({ length: n }, (_, j) => F2 + (j + 1) * F)); coping(s, top); return s; };

// South block with the cinema: a blind upper box over three window bands, and the centre bay in front of it.
for (const [p, q] of [[S0, S1], [S4, S5]]) {
  const s = strip(p, q), l = s.length; storeys(s, 3, 0, l, F2, round(p[0])); lines(s, [F2 + F, F2 + 2 * F]);
  s.extrusion(0, l, F2 + 3 * F, STAGE, -.2, .5, uv('rib', 0, .6)); coping(s, STAGE, 0, l, .5);
}
for (const [p, q] of [[S1, S2], [S3, S4]]) { const s = strip(p, q); s.surface(0, s.length, F2, CROWN, 0, uv('rib', 0, .1)); s.surface(0, s.length, SOFFIT, F2, 0, uv('slab')); }
{
  const s = strip(S2, S3), l = s.length; lines(s, []); sheet(s, 0, l, F2, CROWN); coping(s, CROWN, 0, l, .4);
  s.extrusion(-.3, l + .3, F2 - .1, F2 + 3.6, 0, .5, uv('black')); put(s, -.25, l + .25, F2 - .05, F2 + 3.55, .53, 'blue-board');
  s.extrusion(0, l, F2 + 3.7, F2 + 4.5, 0, .35, uv('slate'));
  for (let i = 0; i < 3; i++) { const a = .5 + i * (l - .9) / 3, b = a + (l - .9) / 3 - .25; s.extrusion(a, b, 11, 17.2, 0, .28, uv('black')); put(s, a + .1, b - .1, 11.1, 17.1, .31, 'poster' + (2 - i)); detail(() => { beam(s.p((a + b) / 2, 17.9, 0), s.p((a + b) / 2, 18.3, 1.1), .07, 'black'); box([[-.18, .1], [.18, .1], [.18, -.1], [-.18, -.1]].map(([m, o]) => flatten(s.p((a + b) / 2 - m, 0, 1.1 + o))), 18.15, 18.35, 'black', 'lamp'); }); }
  const t = '허리우드클래식', K = .068, w = width(t, K); write((m, y) => s.p(l - .8 - m, y, .06), t, K, 21.4, 'sign');
  assert.ok(w < l - 1);
}
for (const [p, q, at] of [[S5, SW, 1], [SE, S0, 2]]) { const s = strip(p, q), l = s.length; storeys(s, 3, 0, l, F2, at * 5); sheet(s, 0, l, F2 + 3 * F, STAGE); lines(s, [F2 + F, F2 + 2 * F, F2 + 3 * F]); coping(s, STAGE, 0, l, .5); }
{ const s = strip(SW, SE); sheet(s, 0, s.length, ROOF, STAGE); coping(s, STAGE, 0, s.length, .5); }
roof(stage, STAGE, tops);
{ const q = [[850, -633], [866, -634], [865, -618], [849, -617]].reverse(); const p = [[850, -634], [866, -635.5], [864.4, -618], [848.6, -617]]; box(p, STAGE, CROWN + .4, 'slate', 'deck'); }

// West front: the wall steps back under the letters over the entrance, then the flats come down to the shops.
const west1 = strip(SW, M1), west2 = strip(M1, M2);
{
  storeys(west1, 3, 0, west1.length, F2, 21); lines(west1, [F2 + F, F2 + 2 * F]); coping(west1, F2 + 3 * F - .3, 0, west1.length, .9);
  const s = west2, l = s.length, a = 0, b = 20.5; storeys(s, 3, 0, l, F2, 31); lines(s, [F2 + F, F2 + 2 * F]); sheet(s, 0, l, F2 + 3 * F, ROOF); coping(s, ROOF, 0, l, .5);
  // Entrance: a deep slate frame round a wide shop window.
  s.extrusion(a + .3, b, F2 + 3.1, F2 + 3.9, 0, 1.1, uv('slate')); for (const m of [a + .3, b - .9]) s.extrusion(m, m + .9, F2, F2 + 3.1, 0, 1.1, uv('slate'));
  put(s, a + 1.2, b - .9, F2 + .1, F2 + 3.1, .05, 'hall', 0, 1); pane([s.p(a + 1.2, F2 + .1, .3), s.p(a + 1.2, F2 + 3.1, .3), s.p(b - .9, F2 + 3.1, .3), s.p(b - .9, F2 + .1, .3)], 'dim');
  const t = '낙원악기상가', K = .092, w = width(t, K), e = 'NAKWON MUSIC MALL', Q = .046, v = width(e, Q);
  s.extrusion(6.2, 6.8 + w, F2 + 3 * F - 1.1, ROOF - .1, 0, .06, uv('slate'));
  write((m, y) => s.p(6.5 + w - m, y, .1), t, K, F2 + 3 * F - .1, 'sign'); write((m, y) => s.p(6.5 + w - m, y, .1), e, Q, F2 + 3 * F - .9, 'sign'); assert.ok(v < w + .5, 'letters ' + v + ' ' + w);
}
wall(M2, M3, 3, ROOF, 41); wall(M4, M5, 3, ROOF, 44); wall(M3, M4, 3, ROOF, 43);
// North block of offices: window bands at both ends and a blind centre with four small windows and the second blue board.
{
  const s = strip(M5, N0), n = strip(N0, N1), e = strip(N1, N2), g = strip(N2, M6), l = n.length, a = l * .3, b = l * .7;
  for (const [w, i] of [[s, 51], [e, 53], [g, 54]]) { storeys(w, 4, 0, w.length, F2, i); lines(w, [1, 2, 3, 4].map(j => F2 + j * F)); sheet(w, 0, w.length, F2 + 4 * F, OFFICE); coping(w, OFFICE); }
  storeys(n, 4, 0, a, F2, 61); storeys(n, 4, b, l, F2, 62); sheet(n, 0, a, F2 + 4 * F, OFFICE); sheet(n, b, l, F2 + 4 * F, OFFICE); lines(n, []); coping(n, OFFICE, 0, a); coping(n, OFFICE, b, l);
  sheet(n, a, b, F2 + 3.4, OFFICE + 1.6, .45); for (const m of [a, b]) n.end(m, F2 - .1, OFFICE + 1.6, m === a ? 0 : .45, m === a ? .45 : 0, uv('slate')); n.cap(a, b, OFFICE + 1.6, -.2, .45, uv('slate')); strip(N1, N0).surface(l - b, l - a, OFFICE, OFFICE + 1.6, .2, uv('slate'));
  put(n, a, b, F2 - .1, F2 + 3.4, .5, 'blue-board');
  for (const m of [a + 2.2, b - 4]) for (const y of [11.6, 16.4]) { n.extrusion(m, m + 1.8, y, y + 1.9, .4, .52, uv('white')); put(n, m + .12, m + 1.68, y + .12, y + 1.78, .54, 'flat0', .1, .36, .28, .7); }
  const back = strip(M6, M5); sheet(back, 0, back.length, ROOF, OFFICE); coping(back, OFFICE); roof(office, OFFICE, tops);
}
// East lobe over Donhwamun-ro 11-gil: slab, a hanging as wide as the wall, brackets under the eaves.
wall(M6, M7, 3, ROOF, 71); wall(M7, M8, 3, ROOF, 72); wall(M9, M10, 3, ROOF, 73); wall(M10, M11, 3, ROOF, 74); wall(M11, M12, 3, ROOF, 75); wall(M12, M13, 3, ROOF, 76); wall(M13, SE, 3, ROOF, 77);
{
  const s = strip(M8, M9), l = s.length; lines(s, []); sheet(s, 0, l, F2, ROOF); s.extrusion(-.6, l + .6, ROOF - .5, ROOF + .7, -.3, 1, uv('slate'));
  s.extrusion(.2, l - .2, F2 + .1, ROOF - .9, 0, .2, uv('black')); put(s, .3, l - .3, F2 + .2, ROOF - 1, .23, 'banner');
  for (let i = 0; i < 5; i++) { const a = .3 + i * (l - 1) / 4; s.extrusion(a, a + .45, ROOF - 1.1, ROOF - .5, 0, .8, uv('slab')); s.extrusion(a, a + .45, F2 - .5, F2 + .2, 0, .5, uv('slab')); }
}

// ---- roofs and the garden court before the cinema ----------------------------------------------------------------------
for (const p of [deckNorth, deckEast, deckWest, deckSouth]) roof(p, ROOF, tops);
{
  roof([C0, C1, C2, C3], COURT, uv('concrete').slice(0, 3));
  const lawn = [[855, -681], [871.5, -681], [871.5, -666], [855, -666]]; box(lawn, COURT, COURT + .12, 'lawn');
  for (const [p, q] of [[C1, C0], [C2, C1], [C0, C3]]) { const s = strip(p, q); tiled(s, 0, s.length, COURT, ROOF + .5, 0, 'leaves', 6, 3); s.cap(0, s.length, ROOF + .5, -.3, 0, uv('wood')); }
  // Cinema front: doors under a canopy, posters in the ivy above.
  const s = strip(C3, C2), l = s.length; put(s, 0, l, COURT, COURT + 2.6, 0, 'hall', 0, 1); s.extrusion(0, l, COURT + 2.6, COURT + 2.85, 0, 1.6, uv('wood')); tiled(s, 0, l, COURT + 2.85, ROOF + .5, 0, 'leaves', 6, 3); s.cap(0, l, ROOF + .5, -.3, 0, uv('wood'));
  const up = strip(SW, SE); for (let i = 0; i < 3; i++) put(up, 9 + i * 4.4, 13 + i * 4.4, ROOF + .3, STAGE - .3, .06, 'poster' + i);
  for (const q of [[[853, -664], [855, -664], [855, -660], [853, -660]], [[871, -664], [873.4, -664], [873.4, -660], [871, -660]]]) { box(q, COURT, COURT + .5, 'wood', 'leaves'); hedge(q, COURT + .5, 1, round(q[0][0])); }
}
// Vegetable beds of the residents, plant rooms and rails.
for (const [x, z, w, d] of [[907, -700, 5, 2], [913, -692, 4, 2], [908, -684, 6, 1.6], [886, -680.5, 5, 1.6], [860, -727.6, 6, 1.6], [874, -727, 7, 1.6]]) { const q = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; box(q, ROOF, ROOF + .4, 'concrete', 'leaves'); hedge(q, ROOF + .4, .6, round(x)); }
for (const [x, z, w, d, y, h] of [[916, -683, 7, 6, ROOF, 2.6], [862, -760, 9, 7, OFFICE, 3], [874, -744, 5, 5, OFFICE, 2.4]]) box([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y, y + h, 'slate', 'deck');
detail(() => { for (const [p, q] of [[M7, M8], [M8, M9], [M9, M10]]) { const s = strip(p, q), l = s.length, n = ceil(l / 2.5); for (const h of [1.2, 1.65]) s.extrusion(0, l, ROOF + h, ROOF + h + .05, -.28, -.22, uv('steel')); for (let i = 0; i < n; i++) s.surface(l * i / n, l * i / n + .05, ROOF + .7, ROOF + 1.7, -.2, uv('steel')); } });

// ---- flats, turned a little against the road ------------------------------------------------------------------------------
A.forEach((p, i) => {
  const q = A[(i + 1) % 6], s = strip(p, q), l = s.length, end = i === 2 || i === 5;
  s.surface(0, l, ROOF, FLAT, 0, uv('slate')); s.extrusion(-.5, l + .5, FLAT - .5, FLAT + .05, 0, .75, uv('slab'));
  for (let j = 0; j < 10; j++) {
    const y = FLAT + j * H, bays = end ? [[0, 1.6, 'slate'], [l - 5.4, l, 'bay']] : [], a0 = end ? 1.6 : 0, b0 = end ? l - 5.4 : l;
    for (const [a, b, c] of i === 2 ? bays : bays.map(([a, b, c]) => [l - b, l - a, c])) c === 'slate' ? s.surface(a, b, y, y + H, .03, uv(c)) : put(s, a, b, y, y + H, .03, c);
    const [a1, b1] = i === 5 ? [l - b0, l - a0] : [a0, b0];
    for (let a = a1, n = 0; a < b1 - .02; a += 12, n++) put(s, a, min(b1, a + 12), y, y + H, 0, (end ? 'end' : 'flat') + floor(hash(i * 5 + n, j * 3) * (end ? 2 : 4)), 0, (min(b1, a + 12) - a) / 12);
    detail(() => {
      s.extrusion(a1, b1, y - .06, y + .06, 0, .1, uv('white'));
      for (let a = a1 + 2.4, n = 0; a < b1 - 1.2; a += 3, n++) if (hash(i * 17 + n, j * 5 + 2) > .62) { const h = y + .16; s.extrusion(a, a + .85, h, h + .6, .02, .42, uv('ac')); s.surface(a + .14, a + .6, h + .07, h + .53, .43, uv('slab')); }
    });
  }
  s.extrusion(0, l, TOP, TOP + 1, -.3, .1, uv('white')); strip(q, p).surface(0, l, TOP, TOP + 1, -.3, uv('white'));
});
roof(A, TOP, tops);
{ // Skylight over the inner court, lift tower and tanks.
  const c0 = lerp(A[0], A[5], .5), c1 = lerp(A[2], A[3], .5), mid = lerp(A[1], A[4], .5), P = (o, t, n, y) => { const [p, q] = t < 0 ? [c0, mid] : [mid, c1], w = abs(t), l = hypot(q[0] - p[0], q[1] - p[1]), m = lerp(p, q, t < 0 ? 1 - w : w); return [m[0] - (q[1] - p[1]) / l * n, y, m[1] + (q[0] - p[0]) / l * n]; };
  const s = strip(lerp(mid, c1, .06), lerp(mid, c1, .82)), l = s.length, y = TOP + 1.2, Y = TOP + 3, w = 3.6;
  for (const o of [1, -1]) quad([s.p(0, y, w * o), s.p(l, y, w * o), s.p(l, Y, 0), s.p(0, Y, 0)], uv('sky'), [s.p(0, 0, 0), 0] && [(s.p(0, 0, o)[0] - s.p(0, 0, 0)[0]), 1, (s.p(0, 0, o)[2] - s.p(0, 0, 0)[2])]);
  box([s.p(0, 0, -w), s.p(l, 0, -w), s.p(l, 0, w), s.p(0, 0, w)].map(flatten), TOP, y, 'white', 'white');
  for (const [m, d] of [[0, -1], [l, 1]]) quad([s.p(m, y, -w), s.p(m, Y, 0), s.p(m, y, w)], uv('sky').slice(0, 3), [s.dx * d, 0, s.dz * d]);
  const t = strip(lerp(c0, mid, .2), lerp(c0, mid, .95)); box([t.p(0, 0, -5), t.p(t.length, 0, -5), t.p(t.length, 0, 4), t.p(0, 0, 4)].map(flatten), TOP, TOP + 3.6, 'white', 'deck');
  detail(() => beam(t.p(3, TOP + 3.6), t.p(3, TOP + 9), .14, 'steel'));
}

// ---- under the building ------------------------------------------------------------------------------------------------------
const down = (ring, y, c) => { for (const [a, b, d] of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), [])) face([a, b, d].map(i => [ring[i][0], y, ring[i][1]]), c); };
down(outline, SOFFIT, uv('under').slice(0, 3));
const pairs = p => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]), nb = pairs(NORTHBOUND), sb = pairs(SOUTHBOUND).reverse(), east11 = pairs(EAST), west5 = pairs(WEST);
const along = (line, t) => { for (let i = 0; i + 1 < line.length; i++) { const l = hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]); if (t <= l || i + 2 === line.length) return lerp(line[i], line[i + 1], t / l); t -= l; } };
const total = line => line.slice(1).reduce((v, p, i) => v + hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
const away = (p, line) => { let best = 1e9; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); best = min(best, hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz)); } return best; };
const nearest = (p, line) => { let best = [1e9]; for (let t = 0, n = total(line); t <= n; t += .25) { const q = along(line, t), d = hypot(q[0] - p[0], q[1] - p[1]); if (d < best[0]) best = [d, q]; } return best[1]; };
// The middle of the road, where both carriageways pass a row of piers.
const middle = []; for (let t = 6; t < total(nb) - 3; t += 2) { const p = along(nb, t); middle.push(lerp(p, nearest(p, sb), .5)); }
const length = total(middle), side = t => { const a = along(middle, max(0, t - 2)), b = along(middle, min(length, t + 2)), l = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const at = (t, n) => { const p = along(middle, t), [x, z] = side(t); return [p[0] - z * n, p[1] + x * n]; };   // n > 0 is the east side
// Steel mesh over the carriageways, in lengths of 10.8 m. It stops 0.4 m inside the walls.
{
  const ends = []; for (let t = 0; t <= length; t += .25) if (inside(at(t, 0), outline) && inside(at(t, 7), outline) && inside(at(t, -7), outline)) ends.push(t);
  const n = round((ends.at(-1) - ends[0]) / 10.8), step = (ends.at(-1) - ends[0]) / n;
  for (let i = 0; i < n; i++) for (const [a, b, u, U] of [[-7.6, 0, .3, 1], [0, 7.6, 0, .7]]) { const t = ends[0] + i * step, y = SOFFIT - .12; quad([at(t, a), at(t, b), at(t + step, b), at(t + step, a)].map(([x, z]) => [x, y, z]), uv('mesh', u, U), [0, -1, 0]); }
}
// Rooms at street level, clear of both roads and of the two side streets.
const rooms = [
  { pts: [[842.6, -618.6], [848.4, -618], [851.6, -650], [847, -663], [845.9, -652]], shop: [1] },
  { pts: [[850.4, -695.5], [858.6, -695], [861.9, -722], [855.6, -722.4], [853.4, -721]], shop: [0, 1] },
  { pts: [[856.4, -737], [861.6, -739], [848.4, -769], [843.6, -767.4]], shop: [2, 3] },
  { pts: [[882.2, -726], [881.2, -694], [899, -686.6], [923.8, -681.2], [924.6, -687], [902.8, -717], [893, -730]], shop: [0, 1, 2, 3, 4] },
];
// Rings are given in any order. Walls need them clockwise on the map.
for (const r of rooms) { const area = r.pts.reduce((v, p, i) => { const q = r.pts[(i + 1) % r.pts.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0); if (area < 0) { const n = r.pts.length; r.pts.reverse(); r.shop = r.shop.map(i => (2 * n - 2 - i) % n); } }
for (const [n, { pts, shop }] of rooms.entries()) pts.forEach((p, i) => {
  assert.ok(inside(p, outline), 'room ' + n + ' corner ' + p); assert.ok(min(away(p, nb), away(p, sb)) > 3.6 && away(p, east11) > 4.1 && away(p, west5) > 3, 'room ' + n + ' in the road ' + p);
  const s = strip(p, pts[(i + 1) % pts.length]), l = s.length, open = shop.includes(i), g = max(...[0, .5, 1].map(t => G(...flatten(s.p(l * t, 0))))) + .02, y = g + 4.4;
  for (let a = 0; a < l - .02; a += 12) put(s, a, min(l, a + 12), g, y, 0, open ? 'shop' : 'plain', 0, (min(l, a + 12) - a) / 12);
  s.surface(0, l, y, SOFFIT, 0, uv('under')); s.surface(0, l, FOOT, g, 0, uv('slab'));
  if (open) detail(() => { s.extrusion(0, l, g + 3.55, g + 4.45, 0, .16, uv('slate')); for (let a = 0; a < l - .5; a += 3) s.extrusion(a, a + .1, g, g + 3.6, 0, .1, uv('steel')); });
});
// Piers stand in five rows that follow the road, 8 m apart, wherever they leave the lanes and the crossing free.
const piers = [], free = (p, w) => { const r = w / 2; return inside(p, outline) && [[r, r], [r, -r], [-r, r], [-r, -r]].every(([a, b]) => inside([p[0] + a * 1.2, p[1] + b * 1.2], outline)) && min(away(p, nb), away(p, sb)) > 3.1 + r && away(p, east11) > 4 + r && away(p, west5) > 2.8 + r && !rooms.some(q => inside(p, q.pts)) && piers.every(q => hypot(q.p[0] - p[0], q.p[1] - p[1]) > 4.5); };
const cross = z => z > -699 && z < -672;
for (const n of [0, 7.9, -7.9, 13.6, -13.6]) for (let t = 1; t < length; t += 8) { const w = n ? .95 : .6; for (const d of [0, .4, -.4, .8, 1.2]) { const p = at(t, n + (n ? Math.sign(n) * d : 0)); if (!n && cross(p[1])) break; if (free(p, w)) { piers.push({ p, w, a: side(t) }); break; } } }
for (const p of [[888, -684 + 12], [898, -676.2], [908, -674], [923.6, -674.2], [889.5, -691.5]]) if (inside(p, outline) && !rooms.some(q => inside(p, q.pts)) && away(p, east11) > 4.4) piers.push({ p, w: .8, a: [1, 0] });
for (const v of piers) { const [ux, uz] = v.a, r = v.w / 2, [x, z] = v.p; v.ring = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + ux * a - uz * b, z + uz * a + ux * b]); v.ring.forEach((p, i) => { const s = strip(p, v.ring[(i + 1) % 4]), g = G(x, z); s.surface(0, s.length, g - .4, SOFFIT, 0, uv('pier')); }); }
detail(() => { for (const { p: [x, z], a: [ux, uz], w } of piers) if (w > .9) { const q = (m, y) => [x - uz * m, y, z + ux * m]; const s = 3.2; for (const o of [1, -1]) if (inside([x - uz * s * o, z + ux * s * o], outline) && min(away([x - uz * s * o, z + ux * s * o], nb), away([x - uz * s * o, z + ux * s * o], sb)) > 3.4) beam(q(.45 * o, SOFFIT - .3), q(s * o, SOFFIT - .3), .5, 'slab'); } });

// ---- outside stairs to the second floor ----------------------------------------------------------------------------------------
const stairs = [], landings = [];
// Along a wall s from a (top) to b (foot), between o and O metres off it.
function flight(s, a, b, o = .15, O = 2.9) {
  const foot = s.p(b, 0, (o + O) / 2), g = G(foot[0], foot[2]), n = 19, rise = (F2 - g) / n, run = (b - a) / n, dir = Math.sign(b - a), y = i => F2 - i * rise, t = [s.dx * dir, 0, s.dz * dir], out = [s.dz, 0, -s.dx];
  for (let i = 0; i < n; i++) { const l = a + i * run, r = l + run; quad([s.p(l, y(i + 1), o), s.p(r, y(i + 1), o), s.p(r, y(i + 1), O), s.p(l, y(i + 1), O)], uv('concrete'), [0, 1, 0]); quad([s.p(l, y(i + 1), o), s.p(l, y(i), o), s.p(l, y(i), O), s.p(l, y(i + 1), O)], uv('concrete', 0, .8, .2, 0), t); }
  // Solid parapet outside, as deep as the flight, and a soffit under it.
  const q = (l, h, d) => s.p(l, h, d);
  for (const [d, sign] of [[O + .22, 1], [O, -1]]) quad([q(a, F2 - .9, d), q(a, F2 + 1.05, d), q(b, g + 1.05, d), q(b, g - .2, d)], uv('concrete'), out.map(v => v * sign));
  quad([q(a, F2 + 1.05, O), q(a, F2 + 1.05, O + .22), q(b, g + 1.05, O + .22), q(b, g + 1.05, O)], uv('concrete'), [0, 1, 0]);
  quad([q(a, F2 - .9, o), q(a, F2 - .9, O + .22), q(b, g - .2, O + .22), q(b, g - .2, o)], uv('under'), [0, -1, 0]);
  quad([q(b, g - .2, O), q(b, g + 1.05, O), q(b, g + 1.05, O + .22), q(b, g - .2, O + .22)], uv('concrete'), t);
  stairs.push({ pts: [q(a, 0, o), q(a, 0, O), q(b, 0, O), q(b, 0, o)].map(flatten), h: F2, fall: [r2(F2 - g), r2(abs(b - a))] });
  stairs.push({ pts: [q(a, 0, O), q(a, 0, O + .22), q(b, 0, O + .22), q(b, 0, O)].map(flatten), h: F2 + 1.05, fall: [r2(F2 - g), r2(abs(b - a))] });
}

function landing(s, a, b, closed = 0, O = 2.9) {
  s.extrusion(a, b, F2 - .55, F2, 0, O + .22, uv('concrete')); s.extrusion(a, b, F2, F2 + 1.05, O, O + .22, uv('concrete')); strip(flatten(s.p(b, 0, O)), flatten(s.p(a, 0, O))).surface(0, abs(b - a), F2, F2 + 1.05, 0, uv('concrete'));
  // A landing with one flight has a parapet at its other end.
  if (closed) s.extrusion(closed > 0 ? b - .22 : a, closed > 0 ? b : a + .22, F2, F2 + 1.05, 0, O, uv('concrete'));
  detail(() => { for (let i = 0; i < 3; i++) { const m = a + 1 + i * (b - a - 2) / 2; s.extrusion(m - .15, m + .15, F2 - 1, F2 - .55, 0, O - .2, uv('slab')); } });
  landings.push({ pts: [s.p(a, 0, 0), s.p(b, 0, 0), s.p(b, 0, O), s.p(a, 0, O)].map(flatten).reverse(), h: F2, low: F2 - .55 }, { pts: [s.p(a, 0, O), s.p(b, 0, O), s.p(b, 0, O + .22), s.p(a, 0, O + .22)].map(flatten).reverse(), h: F2 + 1.05, low: F2 - .55 });
}
// Main entrance over Insadong 5-gil, the north one, and the two flights beside the south front.
landing(west2, 1.6, 19.4); flight(west2, 1.6, -8.4); flight(west2, 19.4, 29.4);
const northWest = strip(M5, N0), sideWest = strip(S5, SW), sideEast = strip(SE, S0);
landing(northWest, 14, 21); flight(northWest, 14, 4); flight(northWest, 21, 31);
landing(sideWest, 11, 15, 1); flight(sideWest, 11, 1); landing(sideEast, 22.5, 26.5, -1); flight(sideEast, 26.5, 36.5);
for (const [s, a, b] of [[northWest, 15.5, 19.5], [sideWest, 11.6, 14.4], [sideEast, 23.1, 25.9]]) { put(s, a, b, F2, F2 + 2.7, .16, 'hall', 0, .3); s.extrusion(a - .3, b + .3, F2 + 2.7, F2 + 3, 0, 1.6, uv('slate')); }
// Ways down to the market in the basement: low walls round a dark stair, with a board over the mouth.
for (const [s, a] of [[sideWest, 18], [northWest, 24.4]]) if (s === sideWest) {
  const p = [s.p(a, 0, .2), s.p(a + 6, 0, .2), s.p(a + 6, 0, 2.4), s.p(a, 0, 2.4)].map(flatten).reverse(), g = G(...p[0]); box(p, g - .3, g + 2.5, 'concrete', 'slate');
  s.extrusion(a, a + 6, g + 2.5, g + 3.3, .2, 2.6, uv('blue')); const t = '낙원시장', K = .05, w = width(t, K); write((m, y) => s.p(a + 3 + w / 2 - m, y, 2.64), t, K, g + 2.6, 'sign');
  landings.push({ pts: p, h: g + 3.3 });
}

// ---- write ---------------------------------------------------------------------------------------------------------------------------
const asset = await pack(k, () => png({ colours: 256, dither: .5 }));
console.log(JSON.stringify({ triangles: asset.tris, plain: asset.low, bytes: asset.buffer.length, piers: piers.length }));
const w = ([x, z]) => [x - X, z - Z], above = (pts, h, low = SOFFIT) => ({ pts, h, low });
const coll = [
  ...rooms.map(({ pts }) => ({ pts, h: SOFFIT })), ...piers.map(({ ring }) => ({ pts: ring, h: SOFFIT })),
  above(stage, STAGE), above(deckNorth, ROOF), above(deckEast, ROOF), above(deckWest, ROOF), above(deckSouth, ROOF), above([C0, C1, C2, C3], COURT), above(office, OFFICE), above(A, TOP, ROOF), ...landings, ...stairs,
].map(c => ({ ...c, h: r2(c.h), ...c.low != null && { low: r2(c.low) }, pts: c.pts.map(w) }));
// Distant shape. The road stays open between its feet.
const slab = (p, q, depth, y, h, hex) => { [p, q] = [w(p), w(q)]; const l = hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return [(p[0] + q[0]) / 2 - uz * depth / 2, y, (p[1] + q[1]) / 2 + ux * depth / 2, l, h - y, depth, atan2(-uz, ux), hex]; };
const shapes = [
  slab(SW, SE, 37, SOFFIT, STAGE + .5, 0x4d7a8a), slab([849, -704], [900, -704], 48, SOFFIT, ROOF, 0x4d7a8a), slab(N0, N1, 37, SOFFIT, OFFICE + .9, 0x4d7a8a), slab([896, -722], [925, -688], 18, SOFFIT, ROOF, 0x5a6e88),
  slab(A[0], A[2], 28.4, ROOF, TOP + 1, 0xd8dad8),
  // Rooms beside the road carry the shape down to the ground.
  slab([883, -693], [883, -725], 14, 0, SOFFIT, 0x7a766c), slab([859, -721], [857, -697], 4.5, 0, SOFFIT, 0x7a766c), slab([850.2, -649], [848.6, -620], 4, 0, SOFFIT, 0x7a766c),
];
const site = { id, name, english, gu: '종로구', x: X, z: Z, h: r2(TOP + 1), r: 98, pins: [{ x: X, z: Z, h: r2(TOP + 1), name, english }] };
installSlab(site, asset, coll, shapes, [3, 3, 3, 3, 1, 0, 0, 0]);
if (process.argv.includes('--write')) writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({
  id, kind: 'landmark', name: 'Nakwon Arcade (낙원악기상가)', files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
  author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [+(126.978 + X / 88237.38064104556).toFixed(7), +(37.5665 - Z / 110950).toFixed(7)],
  notes: 'Original procedural model by scripts/gen-nakwon-arcade.mjs on parcel 1_-2 #603, Samil-daero 428, Jongno-gu, Seoul. Outlines of the shops and of the flats follow Overture Maps 2026-11-18.0 (OpenStreetMap contributors, ODbL). Storeys and uses are published (Korean Wikipedia, Seoul Mediahub). Photographs on Seoul Mediahub (2020, 2026), Kyunghyang Shinmun and Seoul Shinmun were looked at for the fronts, the piers and mesh ceiling over the road, the outside stairs, the garden court and the colours after the 2025 repainting. Storey heights, places of piers, street-level rooms, the east and north walls, roof plant and lights are estimates. Posters, the hanging and shop windows are own drawings. Names are place identifiers in neutral strokes. No imagery, emblem or third-party geometry embedded.',
}, null, 2) + '\n');
