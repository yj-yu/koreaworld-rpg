// Gwanak-gu Office, 145 Gwanak-ro, Seoul (2007, 10 storeys above ground), as a finely detailed model.
// node scripts/gen-gwanak-gu-office.mjs --write | --check
//
// The outline is the mapped one (OpenStreetMap, ODbL). Photographs were looked at for the shape, never copied:
// the front and the north ends (Wikimedia Commons, 2014), the overhang and the library under it (Wikimedia Commons,
// 2015), the forecourt (Seoul Shinmun, 2026-12) and the entrance (Seoul Shinmun, 2014 and 2016).
// Storey heights, the west and south fronts, plant and lights are estimates. Details: scripts/snu-station/office.md
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { hash, pack } from './lib/namsan-hotels.mjs';
import { mix, pair, width } from './lib/severance-towers.mjs';
import { civicKit } from './lib/civic-detail.mjs';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels } from './lib/slab-site.mjs';

const { floor, round, max, min, hypot, PI, sin, cos } = Math;
const id = 'gwanak-gu-office', name = '관악구청 청사', english = 'Gwanak-gu Office';
const X = -2312, Z = 9793;                    // on the forecourt, in front of the main wing

// The elevation grid has a 2 m mound where the building and its level forecourt stand. Take it off between the streets.
const grid = 10, node = new Map(), levels = [];
const r2 = v => +v.toFixed(2);
for (let z = 9760; z <= 9830; z += grid) for (let x = -2350; x <= -2310; x += grid) {
  const t = (x + 2360) / 60, level = Math.round((heightAt(-2360, z) * (1 - t) + heightAt(-2300, z) * t) * 10) / 10;
  node.set(x + ',' + z, level);
}
// Heights on record, so that a second run still knows what it replaced.
const RAW = { 9760: [49.5, 48.9, 49, 49.1, 49.2], 9770: [50, 50.4, 50, 50, 49.8], 9780: [50.6, 51.4, 51.5, 51.6, 50.9], 9790: [51.7, 52.7, 52.7, 52.7, 51.5], 9800: [52, 53.2, 53, 53, 51.5], 9810: [52, 52.1, 53, 53, 51.9], 9820: [52, 52.1, 53, 52.9, 52], 9830: [52, 52.1, 52.6, 52.2, 52] };
for (const [z, row] of Object.entries(RAW)) row.forEach((h, i) => { const x = -2350 + i * grid, level = node.get(x + ',' + z); if (Math.abs(level - h) > .15) levels.push([x, +z, h, level]); else node.delete(x + ',' + z); });
/** Ground after the correction, on the same triangles as the game. */
export function ground(x, z) {
  const i = Math.floor(x / grid), j = Math.floor(z / grid), u = x / grid - i, v = z / grid - j;
  const at = (a, b) => node.get((i + a) * grid + ',' + (j + b) * grid) ?? heightAt((i + a) * grid, (j + b) * grid);
  return u + v <= 1 ? at(0, 0) + (at(1, 0) - at(0, 0)) * u + (at(0, 1) - at(0, 0)) * v : at(1, 1) + (at(0, 1) - at(1, 1)) * (1 - u) + (at(1, 0) - at(1, 1)) * (1 - v);
}
const dem = ground(X, Z), G = (x, z) => ground(x, z) - dem;
const F = 4.1, LOW = 3, UNDER = LOW * F, TOP = 10 * F, DECK = 9 * F, BASE = -3.4, SKIN = 1.25, S = 6 * F;   // the south third stops one storey lower

const k = civicKit({ id, x: X, z: Z }, [
  ['trim', [214, 216, 212]], ['frame', [150, 160, 158]], ['slat', [186, 178, 166]], ['steel', [150, 152, 148]], ['dim', [82, 116, 104]],
  ['white', [230, 230, 224]], ['red', [178, 38, 32]], ['gold', [206, 186, 142], [120, 104, 70]], ['black', [26, 28, 30]], ['sign', [240, 238, 228], [230, 222, 200]], ['green', [62, 112, 70]], ['solar', [30, 40, 56]],
]);
const { cell, uv, png, strip, roof, face, put, tiled, write, detail, pane, beam, box, office, glassy, hedge, drum } = k;
// Notice screen on the chamber: evening over a granite ridge. Own drawing.
const ridge = (u, a, b, c) => a + b * sin(u * 5 + c) + b * .5 * sin(u * 13 + c * 2) + b * .22 * sin(u * 31 + c * 5);
const scene = (u, v) => {
  if (v > ridge(u, .78, .05, 2)) return mix([44, 74, 40], [70, 100, 52], hash(floor(u * 90), floor(v * 60)));
  if (v > ridge(u, .6, .09, .6)) return mix([72, 104, 92], [54, 84, 66], (v - .5) * 3);
  if (v > ridge(u, .44, .12, 3.4)) return mix([126, 152, 164], [98, 128, 134], (v - .35) * 3);
  return mix([88, 146, 196], [214, 226, 224], v * 2);
};
cell('screen', 0, 608, 248, 124, (u, v, i, j) => { const c = i < 3 || j < 3 || i > 240 || j > 116 ? [18, 20, 22] : scene(u, v); return pair(c.map(q => q * .86), c.map(q => q * .8)); });
cell('board', 252, 516, 248, 124, (u, v, i, j) => { const h = ridge(u, .82, .06, 1.2), c = i < 3 || j < 3 || i > 240 || j > 116 ? [190, 194, 192] : v > h ? mix([120, 160, 132], [70, 116, 84], (v - h) * 4) : [234, 236, 230]; return pair(c, c.map(q => q * .34)); });
cell('clock', 252, 644, 90, 90, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, r = hypot(x, y), a = Math.atan2(y, x), dot = Math.abs(r - .74) < .1 && Math.abs(((a / (PI / 6)) % 1 + 1.5) % 1 - .5) < .2; const hand = r < .62 && (Math.abs(x) < .05 && y < 0 || Math.abs(y - x * .4) < .05 && x > 0); return pair(dot ? [232, 200, 70] : hand ? [206, 60, 40] : [24, 26, 28], dot ? [240, 206, 80] : hand ? [220, 70, 46] : [5, 5, 6]); });
// Shop front of the small library: shelves, people sized doors, warm light.
cell('library', 0, 736, 248, 88, (u, v, i, j) => {
  const door = i > 104 && i < 146, bar = i % 41 < 2 || (door && (i % 21 < 2)), shelf = !door && v > .22 && v < .86 && i % 41 > 6, lamp = j > 6 && j < 10 && i % 20 < 12;
  let day = mix([92, 82, 66], [48, 44, 38], v); if (shelf) day = mix(day, [[150, 60, 48], [70, 96, 120], [190, 170, 120], [84, 110, 70]][floor(hash(i >> 1, floor(j / 12)) * 4)], j % 12 < 2 ? .1 : .5); if (lamp) day = [246, 236, 206]; if (bar) day = [60, 62, 60];
  return pair(day, bar ? [12, 11, 10] : lamp ? [255, 240, 200] : day.map(c => min(230, c * 1.25)));
});
cell('lit', 252, 738, 120, 24, () => pair([236, 232, 214], [240, 226, 188]));

// ---- main wing, east bar -------------------------------------------------------------------------------------------
const key = [[-2313.1, 9757.4], [-2317.6, 9774], [-2321.3, 9790], [-2323.6, 9800], [-2324.8, 9811.3]], curve = [];
for (let i = 0; i + 1 < key.length; i++) for (let q = 0; q < 3; q++) {       // a smooth line through the mapped corners
  const p = [key[max(0, i - 1)], key[i], key[i + 1], key[min(key.length - 1, i + 2)]], t = q / 3;
  curve.push([0, 1].map(a => .5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3)));
}
curve.push(key.at(-1));
const SPLIT = 7;                              // front corner where the ninth-floor roof terrace begins
const [nw, notch, spine, , south0, south1, seam] = [[-2324.8, 9757.6], [-2330.4, 9775.8], [-2334, 9775.5], [-2337.7, 9775.1], [-2338.9, 9826.7], [-2327.5, 9830.4], [-2325.2, 9830.2]];
const cut = [0, 1].map(a => spine[a] + (south0[a] - spine[a]) * .3), flat = p => [p[0], p[2]];
const front = curve.slice(1).map((p, i) => strip(curve[i], p)), total = front.reduce((s, e) => s + e.length, 0);
const crown = t => TOP + 4.6 - 3.2 * t;
let run = 0;
front.forEach((e, i) => {
  const l = e.length, terrace = i >= SPLIT, top = terrace ? DECK : TOP, s0 = run; run += l;
  // Lower storeys: clear glass and white rails. The first two bays are cut away under the overhang.
  if (i > 1) { e.surface(0, l, BASE, 0, 0, uv('concrete')); for (let j = 0; j < LOW; j++) glassy(e, 0, l, j * F, F, { seed: i * 5 + j, rails: 4 }); }
  // Upper storeys: rooms, their own windows, then a walkway, then a second skin of large sheets.
  for (let j = LOW, y = UNDER; y < top - .1; j++, y += F) {
    put(e, 0, l, y, y + F, -.55, 'room' + floor(hash(i * 3 + 1, j) * 8), 0, l / 12);
    e.cap(0, l, y, -.55, 0, uv('grey')); pane([e.p(0, y, 0), e.p(0, y + F, 0), e.p(l, y + F, 0), e.p(l, y, 0)], 'glass');
    e.surface(0, l, y - .3, y + .32, .02, uv('frame'));
    tiled(e, 0, l, y - .1, y + .02, SKIN + .04, 'grate', 6, 1); e.cap(0, l, y + .02, .02, SKIN + .04, uv('grate', 0, 1)); e.cap(0, l, y - .1, SKIN + .04, .02, uv('grate', 0, 1));
    pane([e.p(0, y + .3, SKIN), e.p(0, y + F - .12, SKIN), e.p(l, y + F - .12, SKIN), e.p(l, y + .3, SKIN)], 'skin');
    detail(() => {
      const n = round(l / 1.45);
      for (let q = 0; q < n; q++) {
        const a = l * (q + .5) / n;
        e.surface(a - .03, a + .03, y + .3, y + F - .3, .04, uv('trim'));                 // window bars
        e.surface(a - .014, a + .014, y + .3, y + F - .12, SKIN + .02, uv('trim'));        // joint of the sheets
        for (const h of [y + .42, y + F - .24]) e.surface(a - .1, a + .1, h - .05, h + .05, SKIN + .04, uv('steel'));
        e.surface(a - .02, a + .02, y + .02, y + F - .1, SKIN - .22, uv('steel'));         // rods that carry the skin
        if (q % 2 === 0) { e.end(a, y - .42, y - .1, .02, SKIN, uv('steel')); e.end(a + .07, y - .42, y - .1, SKIN, .02, uv('steel')); e.cap(a, a + .07, y - .42, SKIN, .02, uv('black')); }
      }
      for (const h of [1.1, 2.75]) e.surface(0, l, y + h, y + h + .06, .06, uv('trim'));
      for (const h of [.75, 1.15]) e.surface(0, l, y + h, y + h + .035, SKIN - .2, uv('steel'));
    });
  }
  // Crown: clear sheets on bent steel arms, highest at the north corner.
  const y0 = crown(s0 / total), y1 = crown(run / total), foot = terrace ? DECK : TOP;
  e.extrusion(0, l, foot - .18, foot + .22, 0, SKIN + .06, uv('trim')); if (!terrace) { e.surface(0, l, foot + .22, foot + 1.5, .1, uv('frame')); }
  for (const side of [0, 1]) { const q = [e.p(0, foot + .25, SKIN), e.p(0, y0, SKIN), e.p(l, y1, SKIN), e.p(l, foot + .25, SKIN)]; pane(side ? q.reverse() : q, 'skin'); }
  beam(e.p(0, y0, SKIN), e.p(l, y1, SKIN), .09, 'steel');
  for (const [a, h] of [[0, y0], [l / 2, (y0 + y1) / 2]]) { beam(e.p(a, foot, .5), e.p(a, h - .7, .5), .16, 'steel'); beam(e.p(a, h - .7, .5), e.p(a, h + .55, SKIN + 1), .12, 'steel'); }
  detail(() => { for (const f of [.33, .66]) beam(e.p(0, foot + (y0 - foot) * f, SKIN - .06), e.p(l, foot + (y1 - foot) * f, SKIN - .06), .04, 'steel'); for (let q = 1; q < 4; q++) e.surface(l * q / 4 - .015, l * q / 4 + .015, foot + .25, min(y0, y1), SKIN + .02, uv('trim')); });
});
// The skin runs on past the north corner on a mast with a bracket at every floor.
{
  const e = front[0], a = -3.3;
  for (const side of [0, 1]) for (let y = UNDER - 1.2; y < TOP + 4; y += F) { const q = [e.p(a, y + .1, SKIN), e.p(a, min(TOP + 4.6, y + F), SKIN), e.p(0, min(TOP + 4.6, y + F), SKIN), e.p(0, y + .1, SKIN)]; pane(side ? q.reverse() : q, 'skin'); }
  beam(e.p(-1.9, UNDER - 1.4, .75), e.p(-1.9, TOP + 4.8, .75), .3, 'steel');
  for (let y = UNDER + .7; y < TOP + 4; y += F) {
    beam(e.p(.1, y, .1), e.p(-1.9, y, .75), .2, 'steel'); beam(e.p(.1, y, -2.6), e.p(-1.9, y, .75), .2, 'steel'); beam(e.p(-1.9, y, .75), e.p(a, y, SKIN), .12, 'steel');
    detail(() => { beam(e.p(.1, y, -1.4), e.p(-1, y, .4), .1, 'steel'); for (const q of [0, 1]) { const s = strip(flat(e.p(a, 0, SKIN - .1)), flat(e.p(0, 0, SKIN - .1))); s.cap(0, s.length, y + F - .9, q ? 0 : -.7, q ? -.7 : 0, uv('grate')); } });
  }
}
// North end: seven storeys hang over the street corner on a ceiling of cedar.
const bar = (p, q, y0, n, more) => { const s = strip(p, q); for (let j = 0; j < n; j++) office(s, 0, s.length, y0 + j * F, F, { seed: round(p[0] + p[1]) + j, ...more }); return s; };
bar(nw, curve[0], UNDER, 7); bar(notch, nw, UNDER, 7);
{ const s = strip(spine, notch); for (let j = 0; j < 10; j++) glassy(s, 0, s.length, j * F, F, { seed: j, rails: 2, sash: 1.2, deep: .05 }); s.surface(0, s.length, BASE, 0, 0, uv('concrete')); }
const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), west = strip(notch, nw), wl = west.length;
const yb = G(-2320, 9768) + .15, lobby = yb + 4.4;
{
  const f1 = flat(front[1].p(2.3, 0)), f0 = curve[2], w1 = flat(west.p(wl - 8, 0)), w0 = flat(west.p(wl - 11.4, 0)), soffit = UNDER - .02;
  // Ceiling, with a pale edge round it.
  const mid = curve[1];
  const board = p => uv('cedar', (p[0] - w0[0]) / 15, 0, 0, (p[1] - nw[1] + 1) / 21)[0], ceiling = (...q) => face(q.map(p => [p[0], soffit, p[1]]), q.map(p => { const [u] = board(p), v = uv('cedar', 0, 0, (p[1] - nw[1] + .8) / 13)[0][1]; return [u, v]; }));
  ceiling(nw, curve[0], mid, f1); ceiling(nw, f1, w1);
  for (const [p, q] of [[nw, curve[0]], [curve[0], mid], [mid, curve[2]], [notch, nw]]) { const s = strip(p, q); s.extrusion(0, s.length, UNDER - .3, UNDER + .04, -.12, .14, uv('trim')); }
  // The wall below leans out towards the top. Q(u, t): along the wall, up the wall.
  const Q = (u, t, d = 0) => { const p = lerp(lerp(f0, w0, u), lerp(f1, w1, u), t), y = yb + (soffit - yb) * t; return [p[0], y, p[1] - d]; };
  const tb = (lobby - yb) / (soffit - yb), n = 8, rows = [tb, tb + (1 - tb) * .3, tb + (1 - tb) * .42, tb + (1 - tb) * .86, 1];
  for (let j = 0; j < 4; j++) {
    const [t, T] = [rows[j], rows[j + 1]], tall = j % 2 === 0;
    face([Q(1, t), Q(1, T), Q(0, T), Q(0, t)], uv(tall ? 'room1' : 'room3', 1, 0, .7, .02));
    pane([Q(1, t, .18), Q(1, T, .18), Q(0, T, .18), Q(0, t, .18)], 'glass');
    beam(Q(0, t, .2), Q(1, t, .2), .13, 'steel');
  }
  for (let q = 0; q <= n; q++) { const w = q % n ? .06 : .42; beam(Q(q / n, tb - (q % n ? 0 : tb), .16), Q(q / n, 1, .16), w, q % n ? 'frame' : 'trim'); }
  // Side walls that close the wedge.
  for (const flip of [false, true]) {
    const P = (p, y) => [p[0], y, p[1]];
    if (!flip) { const tri = [P(f0, yb), P(f1, soffit), P(curve[2], soffit)]; face(tri, [uv('room3', 0, 1, .95, .3)[0], uv('room3', 0, .6)[1], uv('room3', 0, 1)[2]]); pane(tri.map(([x, y, z]) => [x + .06, y, z]), 'glass'); }
    else { const w = strip(notch, w0); w.surface(0, w.length, BASE, yb, 0, uv('concrete')); for (let j = 0, y = yb; y < soffit - .1; j++) { const h = min(F, soffit - y); if (h > 1) glassy(w, 0, w.length, y, h, { seed: j + 40, rails: 2 }); y += h; } face([P(w0, yb), P(w0, soffit), P(w1, soffit)], [uv('dim')[0], uv('dim')[1], uv('dim')[2]]); }
  }
  // Small library: a cedar portal with a glass front, a deck and planters before it.
  const p = lerp(f0, w0, .02), q = lerp(f0, w0, .98), s = strip(q, p), l = s.length;
  put(s, .7, l - .7, yb, lobby - .5, .3, 'library'); pane([s.p(.7, yb, .75), s.p(.7, lobby - .5, .75), s.p(l - .7, lobby - .5, .75), s.p(l - .7, yb, .75)], 'dim');
  for (const [a, b, y, Y] of [[0, .7, yb - 1, lobby], [l - .7, l, yb - 1, lobby], [.7, l - .7, lobby - .5, lobby]]) { put(s, a, b, y, Y, 1.3, 'cedar', 0, .3, 0, (Y - y) / 8); s.end(a, y, Y, .2, 1.3, uv('cedar', 0, .1)); s.end(b, y, Y, 1.3, .2, uv('cedar', 0, .1)); s.cap(a, b, y, 1.3, .2, uv('cedar', 0, .1)); s.cap(a, b, Y, .2, 1.3, uv('cedar', 0, .1)); }
  detail(() => { for (let i = 1; i < 8; i++) { const a = .7 + (l - 1.4) * i / 8; s.extrusion(a - .04, a + .04, yb, lobby - .5, .7, .82, uv('black')); } s.extrusion(.7, l - .7, yb + 2.5, yb + 2.6, .7, .82, uv('black')); });
  { const t = '작은도서관', K = .068, w = width(t, K); s.extrusion(l / 2 + .4, l / 2 + w + 1.4, lobby - .7, lobby + .32, 1.3, 1.45, uv('cedar', 0, .3, .3, 0)); write((m, y) => s.p(l / 2 + w + .9 - m, y, 1.49), t, K, lobby - .72, 'sign'); }
  const D = 6.2, dk = [[0, 1.3], [l, 1.3], [l, D], [0, D]].map(([a, d]) => flat(s.p(a, 0, d))), y = yb + .02;
  face([dk[0], dk[1], dk[2], dk[3]].map(v => [v[0], y, v[1]]), uv('cedar', 0, 1, .55, .02)); for (const [a, b] of [[1, 2], [2, 3], [3, 0]]) { const w = strip(dk[b], dk[a]); w.surface(0, w.length, yb - 2.2, y, 0, uv('cedar', 0, 1, .3, 0)); }
  detail(() => { for (const [a, b] of [[1, 2], [2, 3]]) { const w = strip(dk[b], dk[a]), m = w.length; for (const h of [.35, .65, 1.05]) w.extrusion(0, m, y + h, y + h + .05, -.1, -.05, uv('black')); for (let i = 0; i <= 5; i++) w.extrusion(max(0, m * i / 5 - .03), min(m, m * i / 5 + .03), y, y + 1.05, -.1, -.04, uv('black')); } });
  for (const a of [1, 3.6]) { const c = [[a, D - 1.5], [a + 1.9, D - 1.5], [a + 1.9, D - .5], [a, D - .5]].map(([m, d]) => flat(s.p(m, 0, d))).reverse(); box(c, y, y + .55, 'cedar', 'leaves'); hedge(c, y + .55, .45, a * 7); }
}
// Gallery entrance between the two bars: a deep canopy, a landing and a stair of steel.
{
  const s = strip([-2338.2, 9775.1], [-2330.2, 9775.8]), l = s.length, y = G(-2334, 9771), L = y + 4.6;
  s.extrusion(-.2, l, L + 3.6, L + 4.6, 0, 4.2, uv('trim'), uv('deck'), uv('concrete')); s.extrusion(0, l, L - .9, L, 0, 3.4, uv('trim'), uv('deck'), uv('concrete'));
  const t = 'GALLERY', K = .05; write((m, h) => s.p(l / 2 + width(t, K) / 2 - m, h, 4.25), t, K, L + 3.75, 'grey');
  detail(() => { for (const h of [.4, .7, 1.05]) s.extrusion(0, l, L + h, L + h + .05, 3.25, 3.32, uv('trim')); for (let i = 0; i < 14; i++) s.extrusion(-.9, .8, L - (i + 1) * .32, L - (i + 1) * .32 + .07, 3.5 + i * .3, 3.85 + i * .3, uv('steel')); });
  for (const a of [-.95, .8]) { beam(s.p(a, L - .1, 3.4), s.p(a, y, 7.9), .16, 'steel'); beam(s.p(a, L + 1, 3.4), s.p(a, y + 1.05, 7.9), .07, 'trim'); }
}
bar(seam, south1, 0, 9); bar(south1, south0, 0, 9);
for (const [p, q] of [[seam, south1], [south1, south0]]) { const s = strip(p, q); s.surface(0, s.length, BASE, 0, 0, uv('concrete')); }
const eastRoof = [...curve.slice(0, SPLIT + 1), cut, spine, notch, nw], terraceRoof = [...curve.slice(SPLIT), seam, south1, south0, cut], tops = uv('deck').slice(0, 3);
roof(eastRoof, TOP, tops); roof(terraceRoof, DECK, tops);
{ const s = strip(curve[SPLIT], cut); glassy(s, 0, s.length, DECK, F, { seed: 71, rails: 2 }); }
const coping = (p, q, y, h = 1.1) => { const s = strip(p, q); s.extrusion(0, s.length, y - .1, y + h, -.25, .06, uv('trim')); strip(q, p).surface(0, s.length, y, y + h, -.25, uv('trim')); };
for (const [p, q, y] of [[nw, curve[0], TOP], [notch, nw, TOP], [spine, notch, TOP], [cut, spine, TOP], [seam, south1, DECK], [south1, south0, DECK], [south0, cut, DECK]]) coping(p, q, y);
bar(curve.at(-1), seam, S, 3);               // above the low wing
// Glass rail over the north end, as over the front.
for (const [p, q] of [[nw, curve[0]], [notch, nw]]) { const s = strip(p, q), l = s.length; for (const side of [0, 1]) { const w = [s.p(0, TOP + 1.1, 0), s.p(0, TOP + 3.7, 0), s.p(l, TOP + 3.7, 0), s.p(l, TOP + 1.1, 0)]; pane(side ? w.reverse() : w, 'skin'); } for (let i = 0; i <= 6; i++) beam(s.p(l * i / 6, TOP + 1, -.05), s.p(l * i / 6, TOP + 3.7, -.05), .13, 'trim'); beam(s.p(0, TOP + 3.7, 0), s.p(l, TOP + 3.7, 0), .13, 'trim'); }
// Plant room, with slats all round.
const around = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
const hut = (x, z, w, d, y, h) => { const q = around(x, z, w, d); q.forEach((p, i) => { const s = strip(p, q[(i + 1) % 4]); tiled(s, 0, s.length, y, y + h, 0, 'slats', 12, 2); }); roof(q, y + h, tops); };
hut(-2324, 9774, 5, 7, TOP, 2.6);
[[-2330.5, 9803], [-2328.5, 9811], [-2332, 9819]].forEach(([x, z], i) => { const q = around(x, z, 3.6, 2); box(q, DECK, DECK + .6, 'cedar', 'leaves'); hedge(q, DECK + .6, 1.1, i + 3); });

// ---- main wing, west bar -------------------------------------------------------------------------------------------
const wring = [[-2338.9, 9826.7], [-2344, 9826.2], [-2344.9, 9830.5], [-2356.1, 9829.3], [-2348.3, 9761.8], [-2336.6, 9762.7], [-2337.7, 9775.1], [-2334, 9775.5]];
for (let i = 0; i + 1 < wring.length; i++) { const s = bar(wring[i], wring[i + 1], 0, 9); s.surface(0, s.length, BASE, 0, 0, uv('concrete')); if (i < wring.length - 2) coping(wring[i], wring[i + 1], DECK); }
roof(wring, DECK, tops);
hut(-2349, 9800, 6, 12, DECK, 3);
{ // Solar roof on an open steel frame over the north end, tilted to the south.
  const W = 10.4, D = 17, at = (s, t) => [-2347.4 - .117 * t + s, 9763.4 + t], y = t => DECK + 6.4 - t * .2, P = (s, t, d = 0) => { const [x, z] = at(s, t); return [x, y(t) + d, z]; }, foot = (s, t) => { const [x, z] = at(s, t); return [x, DECK, z]; };
  face([P(0, 0), P(0, D), P(W, D), P(W, 0)], uv('solar')); face([P(0, 0, -.12), P(W, 0, -.12), P(W, D, -.12), P(0, D, -.12)], uv('dark'));
  for (const [a, b] of [[[0, 0], [W, 0]], [[W, 0], [W, D]], [[W, D], [0, D]], [[0, D], [0, 0]]]) beam(P(...a), P(...b), .2, 'steel');
  for (const t of [.4, 8.5, D - .4]) for (const s of [.3, W / 2, W - .3]) beam(foot(s, t), P(s, t), .17, 'steel');
  detail(() => { for (const t of [.4, D - .4]) { beam(foot(.3, t), P(W / 2, t), .09, 'steel'); beam(foot(W - .3, t), P(W / 2, t), .09, 'steel'); } for (let i = 1; i < 9; i++) beam(P(0, D * i / 9, .03), P(W, D * i / 9, .03), .05, 'frame'); for (let i = 1; i < 6; i++) beam(P(W * i / 6, 0, .03), P(W * i / 6, D, .03), .05, 'frame'); for (const h of [1.1, 2.4]) for (const s of [.3, W - .3]) beam(foot(s, .4).map((v, i) => i === 1 ? v + h : v), foot(s, D - .4).map((v, i) => i === 1 ? v + h : v), .07, 'steel'); });
}

// ---- low south-east wing with a driveway through it, and the brown council chamber hung on its front ----------------
const GATE = 7.2, lo = [[-2324.8, 9811.3], [-2300.2, 9813.6], [-2291.6, 9815.3], [-2290.9, 9836.2], [-2318.9, 9832.2], [-2325.2, 9830.2]];
const clear = (s, a, b, from = 0) => { if (from) { const y = 2 * F - from; if (y > .4) glassy(s, a, b, from, y, { seed: 3, rails: 1 }); } for (let j = from ? 2 : 0; j < 6; j++) glassy(s, a, b, j * F, F, { seed: round(a) + j * 3, rails: 3 }); if (!from) s.surface(a, b, BASE, 0, 0, uv('concrete')); };
let gate;
{
  const e = strip(lo[0], lo[1]), g0 = 11.4, g1 = 20.4, back = strip(lo[3], lo[4]), q0 = back.length - 15.4, q1 = back.length - 6.4;
  clear(e, 0, g0); clear(e, g1, e.length); clear(e, g0, g1, GATE); { const s = strip(lo[1], lo[2]); clear(s, 0, s.length); } { const s = strip(lo[2], lo[3]); clear(s, 0, s.length); }
  for (let j = 0; j < 6; j++) { office(back, 0, q0, j * F, F, { seed: j }); office(back, q1, back.length, j * F, F, { seed: j + 9 }); if (j > 1) office(back, q0, q1, j * F, F, { seed: j + 5 }); }
  back.surface(0, q0, BASE, 0, 0, uv('concrete')); back.surface(q1, back.length, BASE, 0, 0, uv('concrete')); back.surface(q0, q1, GATE, 2 * F, 0, uv('trim'));
  { const s = strip(lo[4], lo[5]); s.surface(0, s.length, BASE, 0, 0, uv('concrete')); for (let j = 0; j < 6; j++) office(s, 0, s.length, j * F, F, { seed: j + 2 }); }
  // Driveway: two walls and a ceiling. The ground is the terrain.
  gate = { n: [flat(e.p(g0, 0)), flat(e.p(g1, 0))], s: [flat(back.p(q0, 0)), flat(back.p(q1, 0))] };
  const [a, c, u, v] = [...gate.n, ...gate.s], up = (p, y) => [p[0], y, p[1]], wall = uv('concrete', 0, 1);
  face([up(a, BASE), up(a, GATE), up(v, GATE), up(v, BASE)], wall); face([up(u, BASE), up(u, GATE), up(c, GATE), up(c, BASE)], wall);
  face([up(a, GATE), up(c, GATE), up(u, GATE), up(v, GATE)], uv('trim'));
  for (let i = 1; i < 6; i++) { const t = i / 6, m = [0, 1].map(j => (a[j] + c[j]) / 2 * (1 - t) + (u[j] + v[j]) / 2 * t); face([[m[0] - 1.6, GATE - .04, m[1] - .15], [m[0] + 1.6, GATE - .04, m[1] - .15], [m[0] + 1.6, GATE - .04, m[1] + .15], [m[0] - 1.6, GATE - .04, m[1] + .15]], uv('lit')); }
  roof(lo, S, tops); for (const [p, q] of [[lo[0], lo[1]], [lo[1], lo[2]], [lo[2], lo[3]], [lo[3], lo[4]], [lo[4], lo[5]]]) coping(p, q, S, 1);
  hut(-2308, 9824, 9, 6, S, 2.4);
  // Entrance canopy with a tall white slab at its corner.
  const y = G(-2296, 9811), p = [[-2300, 9809.6], [-2289.4, 9811.6], [-2289, 9816], [-2300, 9814]];
  roof(p, y + 4.5, tops); face(p.map(([x, z]) => [x, y + 4.1, z]), uv('soffit')); p.forEach((q, i) => { const s = strip(q, p[(i + 1) % 4]); s.surface(0, s.length, y + 4.1, y + 4.5, 0, uv('trim')); });
  box([[-2300.9, 9809.1], [-2299.9, 9809.1], [-2299.9, 9809.7], [-2300.9, 9809.7]], y - 1, y + 6, 'white'); drum(-2289.9, 9812.2, y - .5, y + 4.1, .16, .16, 'white', '', 8);
}
{ // Council chamber: dark upright battens that lean out over the forecourt, and a glazed storey under a thin roof.
  const y0 = 2 * F + .3, y1 = S + .5, y2 = y1 + 2.9, foot = [[-2321.1, 9808.4], [-2299.9, 9810.6]], head = [[-2320.5, 9805.6], [-2299.2, 9808]], rear = [[-2321.6, 9812.4], [-2300, 9814.6]];
  const P = (i, t, out = 0) => { const m = lerp(foot[i], head[i], t); return [m[0], y0 + (y1 - y0) * t, m[1] - out]; }, R = (i, t) => [rear[i][0], y0 + (y1 - y0) * t, rear[i][1]];
  const at = (u, t, out = 0) => { const a = P(0, t, out), b = P(1, t, out); return a.map((v, j) => v + (b[j] - v) * u); }, patch = (u, U, t, T, out, c, fn = face) => fn([at(u, t, out), at(u, T, out), at(U, T, out), at(U, t, out)], c);
  for (const [u, U] of [[0, .5], [.5, 1]]) for (const t of [0, .5]) patch(u, U, t, t + .5, 0, uv('batten', 0, .88, 1, 0).map(v => v));
  face([P(1, 0), P(1, 1), R(1, 1), R(1, 0)], uv('batten', 0, .35)); face([R(0, 0), R(0, 1), P(0, 1), P(0, 0)], uv('batten', 0, .35));
  face([R(0, 0), P(0, 0), P(1, 0), R(1, 0)], uv('dark'));
  detail(() => {
    for (let i = 0; i < 43; i++) { const u = (i + .5) / 43, w = .0016; const [a, b, c, d] = [at(u - w, .005, .07), at(u - w, .995, .07), at(u + w, .995, .07), at(u + w, .005, .07)]; face([a, b, c, d], uv('batten', .02, .04)); face([at(u - w, .005), at(u - w, .995), b, a], uv('dark')); face([d, c, at(u + w, .995), at(u + w, .005)], uv('batten', 0, .01)); }
    for (let i = 1; i < 7; i++) patch(0, 1, i / 7 - .006, i / 7 + .006, .09, uv('black'));
  });
  for (const t of [.002, .985]) patch(0, 1, t, t + .013, .1, uv('frame'));
  // Screen in a black case, the slot window over it and three upright ones beside it.
  const case0 = [.14, .8, .16, .8]; { const [u, U, t, T] = case0, q = [at(u, t, .35), at(u, T, .35), at(U, T, .35), at(U, t, .35)], r = [at(u, t), at(u, T), at(U, T), at(U, t)]; face(q, uv('screen', 1, 0)); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; face([r[i], r[n], q[n], q[i]], uv('black')); } }
  const hole = (u, U, t, T) => { patch(u, U, t, T, .02, uv('room2', 0, .4, .7, .1)); patch(u, U, t, T, .1, 'glass', pane); for (const [a, b, c, d] of [[u - .003, U + .003, t - .008, t], [u - .003, U + .003, T, T + .008], [u - .003, u, t, T], [U, U + .003, t, T]]) patch(a, b, c, d, .14, uv('trim')); };
  hole(.09, .55, .87, .93); for (const u of [.03, .06, .09]) hole(u, u + .012, .2, .42);
  const ring = [head[0], head[1], rear[1], rear[0]]; ring.forEach((p, i) => { const s = strip(p, ring[(i + 1) % 4]); glassy(s, 0, s.length, y1, y2 - y1, { seed: 90 + i, rails: 1, sash: 1.8, back: .7 }); });
  const top = [[head[0][0] - 1.1, head[0][1] - 1.5], [head[1][0] + 1.1, head[1][1] - 1.5], [rear[1][0] + 1.1, rear[1][1] + 1], [rear[0][0] - .6, rear[0][1] + 1]];
  roof(top, y2 + .45, tops); face(top.map(([x, z]) => [x, y2, z]), uv('soffit')); top.forEach((p, i) => { const s = strip(p, top[(i + 1) % 4]); s.surface(0, s.length, y2, y2 + .45, 0, uv('trim')); });
  for (const [x, z] of [[-2320, 9810.3], [-2301, 9811.4]]) drum(x, z, G(x, z) - .5, y0, .3, .3, 'white', '', 12);
}

// ---- main entrance -------------------------------------------------------------------------------------------------
{
  const e = front.at(-2), q = e.p(1, 0, 1), y = G(q[0], q[2]) + .1, S0 = -4.6, S1 = e.length + .2, m = (S0 + S1) / 2, H = 3.7;
  put(e, S0, S1, y, y + H, .18, 'lobby', 0, .9); pane([e.p(S0, y, .75), e.p(S0, y + H, .75), e.p(S1, y + H, .75), e.p(S1, y, .75)], 'dim');
  for (let i = 0; i <= 8; i++) { const s = S0 + (S1 - S0) * i / 8; e.extrusion(s - .05, s + .05, y, y + H, .18, .86, uv('steel')); }
  e.extrusion(S0, S1, y + 2.7, y + 2.82, .6, .88, uv('steel'));
  // Revolving door in a drum of glass, with a steel cap.
  const c = e.p(m, 0, 1.5); drum(c[0], c[2], y, y + 2.55, 1.5, 1.5, 'lobby', '', 14); drum(c[0], c[2], y + 2.55, y + 3, 1.6, 1.6, 'steel', 'steel', 14);
  detail(() => { for (let i = 0; i < 14; i++) { const a = 2 * PI * i / 14; beam([c[0] + 1.53 * cos(a), y, c[2] + 1.53 * sin(a)], [c[0] + 1.53 * cos(a), y + 2.55, c[2] + 1.53 * sin(a)], .05, 'steel'); } });
  for (const s of [S0 - .6, S1 + .6]) { const p = e.p(s, 0, 3); drum(p[0], p[2], y - 1, y + 4.4, .4, .4, 'steel', '', 14); }
  const B0 = S0 - 1.4, B1 = S1 + 1.4, Y = y + 4.4, T = 5.2;
  e.extrusion(B0, B1, Y, Y + T, .3, 3.4, uv('white'), uv('white'), uv('soffit')); put(e, B0 + .1, B1 - .1, Y + .1, Y + T - .1, 3.43, 'board');
  const t = '관악구청', K = .13, w = width(t, K); write((a, h) => e.p((B0 + B1) / 2 + w / 2 - a, h, 3.47), t, K, Y + .75, 'ink');
}

// ---- forecourt: granite paving, planting, flags, clock, sign and benches ----------------------------------------------
{
  const east = z => -2281.5 - max(0, 9766 - z) * .1, edge = z => { const q = curve; for (let i = 0; i + 1 < q.length; i++) if (z >= q[i][1] && z <= q[i + 1][1]) return q[i][0] + (q[i + 1][0] - q[i][0]) * (z - q[i][1]) / (q[i + 1][1] - q[i][1]); return z < q[0][1] ? q[0][0] : q.at(-1)[0]; };
  // Rows and columns follow the 10 m terrain triangles, so the paving lies on the ground without gaps.
  const step = 10 / 3, up = .05, P = (x, z) => [x, G(x, z) + up, z];
  for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) {
    const zz = round((9760 + j * step) * 1e3) / 1e3, xx = round((-2330 + (i + 1) * step) * 1e3) / 1e3, mx = xx + step / 2, mz = zz + step / 2;
    if (mx < edge(mz) - 1 || mx > east(mz) || mz > 9806.5 || mz < 9761 || mz < 9775 && mx < -2310) continue;
    const slate = mx - mz > -12096 && mx - mz < -12087 && mz > 9778, c = uv(slate ? 'slate' : 'granite', (i % 2) / 2, (i % 2 + 1) / 2, (j % 2 + 1) / 2, (j % 2) / 2);
    const p = P(xx, zz), q = P(xx + step, zz), r = P(xx, zz + step), s = P(xx + step, zz + step);
    face([p, r, q], [c[1], c[0], c[2]]); face([q, r, s], [c[2], c[0], c[3]]);
  }
  const at = (x, z) => G(x, z);
  [[-2303, -2293, 9786, 9790], [-2312, -2304, 9768, 9771], [-2290, -2284.5, 9764, 9772], [-2290, -2284.5, 9793, 9800]].forEach(([x0, x1, z0, z1], i) => {
    const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y = max(...q.map(p => at(...p))), t = q.map(([x, z]) => [x + (x === x0 ? .3 : -.3), z + (z === z0 ? .3 : -.3)]);
    box(q, y - 1, y + .45, 'granite', 'concrete'); hedge(t, y + .4, .75, i * 11 + 5);
  });
  for (const [x, z] of [[-2302, 9778], [-2300.4, 9778.8], [-2294, 9784], [-2292.6, 9783.2], [-2307, 9797], [-2296.5, 9800.5]]) { const y = at(x, z); drum(x, z, y - .02, y + .55, .4, .85, 'batten', '', 10); drum(x, z, y + .55, y + .95, .8, .35, 'flowers', 'flowers', 10); }
  // Flags, white pillars of falling height and the round clock.
  for (let i = 0; i < 4; i++) { const x = -2315.5 + i * 2, z = 9790.6 + i * .7, y = at(x, z); drum(x, z, y - .2, y + 11, .07, .045, 'trim', '', 6); drum(x, z, y - .2, y + .35, .3, .24, 'steel', 'steel', 8); if (i < 3) { const h = y + 9.2, c = uv(['green', 'white', 'white'][i]); for (let q = 0; q < 3; q++) { const f = [[0, 0], [.55, .16], [1.1, -.04], [1.7, .12]], a = f[q], b = f[q + 1], v = [[x + a[0], h, z + a[1]], [x + a[0], h + 1.2, z + a[1]], [x + b[0], h + 1.15, z + b[1]], [x + b[0], h - .05, z + b[1]]]; face(v, c); face(v.slice().reverse(), c); } } }
  const slab = (x, z, w, d, h) => box(around(x, z, w, d), at(x, z) - .5, at(x, z) + h, 'white');
  { const x = -2297, z = 9792.5, y = at(x, z); slab(x, z, 1.2, .6, 5.3); const n = 16, r = .95, Y = y + 6.3, p = i => [cos(2 * PI * i / n), sin(2 * PI * i / n)]; for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1), f = ([u, v]) => [x + .22 * s, Y + r * v, z - r * u * s], t = ([u, v]) => uv('clock', .5 + u / 2, .5 + u / 2, .5 - v / 2, .5 - v / 2)[0]; face([[x + .22 * s, Y, z], f(a), f(b)], [t([0, 0]), t(a), t(b)]); } for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); face([[x - .22, Y + r * a[1], z - r * a[0]], [x + .22, Y + r * a[1], z - r * a[0]], [x + .22, Y + r * b[1], z - r * b[0]], [x - .22, Y + r * b[1], z - r * b[0]]].reverse(), uv('gold')); } }
  for (let i = 0; i < 3; i++) slab(-2300 - i * 1.7, 9794.4 + i * .5, 1, .35, 4.6 - i * .4);
  // Leaning stone that names the offices, letters on both faces.
  { const x = -2286, z = 9781.5, y = at(x, z), H = 6.4, lean = .9, W = 1.7, q = (a, h, d) => [x + d, y + h, z - a - lean * h / H];
    for (const s of [1, -1]) face(s > 0 ? [q(-W / 2, -.4, .24), q(-W / 2, H, .24), q(W / 2, H + .25, .24), q(W / 2, -.4, .24)] : [q(W / 2, -.4, -.24), q(W / 2, H + .25, -.24), q(-W / 2, H, -.24), q(-W / 2, -.4, -.24)], uv('slate', 0, .4));
    for (const s of [1, -1]) { const a = s * W / 2, h = s > 0 ? H + .25 : H, v = [q(a, -.4, .24), q(a, h, .24), q(a, h, -.24), q(a, -.4, -.24)]; face(s > 0 ? v : v.reverse(), uv('green')); } face([q(-W / 2, H, .24), q(-W / 2, H, -.24), q(W / 2, H + .25, -.24), q(W / 2, H + .25, .24)], uv('green'));
    [...'관악구종합청사'].forEach((c, i) => { const K = .055, h = 5.05 - i * .72; for (const s of [1, -1]) write((m, v) => q(s * (m - width(c, K) / 2), v, s * .27), c, K, h, 'sign'); });
    box(around(x, z - .1, 1.3, 3), y - .4, y + .35, 'granite', 'concrete'); }
  { // Red open cube beside the drive.
    const x = -2291, z = 9803, y = at(x, z), a = 1.05, c = cos(.6), s = sin(.6), t = cos(.7), n = sin(.7), v = [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(w => { const p = i * c - j * s, q = i * s + j * c, h = q * t - w * n, g = q * n + w * t; return [x + p * a, y + 1.75 + h * a, z + g * a]; })));
    for (let i = 0; i < 8; i++) for (const w of [1, 2, 4]) if (!(i & w)) beam(v[i], v[i | w], .26, 'red');
  }
  for (const [x, z, t] of [[-2306, 9781, 0], [-2297, 9776, 1], [-2309, 9775, 1], [-2292, 9781, 0]]) { const y = at(x, z), [w, d] = t ? [.5, 1.9] : [1.9, .5]; box(around(x, z, w, d), y + .36, y + .46, 'cedar'); for (const o of [-.7, .7]) box(around(x + (t ? 0 : o), z + (t ? o : 0), t ? .4 : .1, t ? .1 : .4), y - .1, y + .36, 'black'); }
  detail(() => { for (let z = 9776; z < 9786; z += 2.5) { const a = [edge(z) + 3.2, z], b = [edge(z + 2.5) + 3.2, z + 2.5], y = at(...a), Y = at(...b); beam([a[0], y, a[1]], [a[0], y + 1.1, a[1]], .06, 'steel'); for (const h of [.55, 1.1]) beam([a[0], y + h, a[1]], [b[0], Y + h, b[1]], .05, 'steel'); } });
}

// ---- write ----------------------------------------------------------------------------------------------------------
const asset = await pack(k, () => png({ colours: 256, dither: .6 }));
console.log(JSON.stringify({ triangles: asset.tris, plain: asset.low, bytes: asset.buffer.length }));
// Collision: the walls people meet, the open corner under the overhang, the driveway, and the chamber above head height.
const w = ([x, z]) => [x - X, z - Z], under = [curve[2], ...curve.slice(3), seam, south1, south0, spine, notch, flat(west.p(wl - 11.4, 0))], eastBar = [...curve, seam, south1, south0, spine, notch, nw];
const coll = [
  { pts: under, h: UNDER }, { pts: eastBar, h: DECK, low: UNDER }, { pts: eastRoof, h: TOP, low: DECK }, { pts: wring, h: DECK },
  { pts: [lo[0], gate.n[0], gate.s[1], lo[4], lo[5]], h: S }, { pts: [gate.n[1], lo[1], lo[2], lo[3], gate.s[0]], h: S },
  { pts: [gate.n[0], gate.n[1], gate.s[0], gate.s[1]], h: S, low: GATE },
  { pts: [[-2320.5, 9805.6], [-2299.2, 9808], [-2300, 9814.6], [-2321.6, 9812.4]], h: S + 3.8, low: 2 * F + .3 },
].map(c => ({ ...c, pts: c.pts.map(w) }));
// Distant shape: boxes over the three wings. The north one reaches the mean height of the glass crown.
const far = (p, q, depth, y, h, hex) => { [p, q] = [w(p), w(q)]; const l = hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return [(p[0] + q[0]) / 2 - uz * depth / 2, y, (p[1] + q[1]) / 2 + ux * depth / 2, l, h - y, depth, Math.atan2(-uz, ux), hex]; };
const shapes = [far(curve[0], curve[SPLIT], 12, BASE, TOP + 3.4, 0x7f9a96), far(curve[SPLIT], curve.at(-1), 13, BASE, DECK, 0x7f9a96), far(wring[3], wring[4], 11.6, BASE, DECK, 0x8f918c), far(lo[0], lo[2], 19, BASE, S, 0x6f8a86)];

hideParcels('-5_19', [{ index: 125, key: 'f9767569a5bacf9a5a870903bfd795e5926d2bedee5025ac5964756e74b2faa7' }]);
assert.ok(levels.length > 20 && levels.length < 40, 'ground corrections ' + levels.length);
const site = { id, name, english, gu: '관악구', x: X, z: Z, h: r2(TOP + 4.8), r: 62, levels, pins: [{ x: X, z: Z, h: 45.8, name, english }] };
installSlab(site, asset, coll, shapes, [2, 2, 2, 2]);
if (process.argv.includes('--write')) writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({
  id, kind: 'landmark', name: 'Gwanak-gu Office (관악구청 청사)', files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
  author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [126.9517979, 37.4782366],
  notes: 'Original procedural model by scripts/gen-gwanak-gu-office.mjs on parcel -5_19 #125, Gwanak-gu, Seoul. The outline follows OpenStreetMap (OpenStreetMap contributors, ODbL); 10 storeys above ground are published (Kyunghyang Shinmun, 2007-10-08). Photographs on Wikimedia Commons, Seoul Shinmun and Seoul Mediahub were looked at for the double glass front, slatted ends, overhang with its cedar ceiling and library, timber-coloured chamber, roof frames, name stone and forecourt. Storey heights, the west and south fronts, roof plant, planting positions and lights are estimates. The notice screen and the board over the door show an original drawing. Names are place identifiers in neutral strokes. No imagery, emblem or third-party geometry embedded.',
}, null, 2) + '\n');
