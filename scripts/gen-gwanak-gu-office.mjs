// Gwanak-gu Office, 145 Gwanak-ro, Seoul (2007, 10 storeys above ground).
// node scripts/gen-gwanak-gu-office.mjs --write | --check
//
// The outline is the mapped one (OpenStreetMap, ODbL). Photographs were looked at for the shape, never copied:
// the front from Gwanak-ro (Wikimedia Commons, "Gwanak-gu office.JPG", 2014), the forecourt (Seoul Shinmun, 2026-12),
// the entrance (Seoul Shinmun, 2014 and 2016) and the north ends (Seoul Mediahub 2014073, 2025).
// Storey heights, the west and south fronts, plant and lights are estimates. Details: scripts/snu-station/office.md
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';
import { createLeveled, exportLeveled, edge, slab, railing, addBox, addBlob, addStrut, addPolyFrustum, mulberry32, GLASS, GLOW } from './lib/leveled-kit.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { curtain, fin, bands, plant } from './lib/changwon/modern.mjs';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels } from './lib/slab-site.mjs';

const id = 'gwanak-gu-office', name = '관악구청 청사', english = 'Gwanak-gu Office';
const X = -2312, Z = 9793;                    // on the forecourt, in front of the main wing
const GLAZE = 0x76aa9d, PALE = 0x9cc6ba, DEEP = 0x52877b, LINE = 0xc3cfca, STEEL = 0x9aa5a3, GRATE = 0x4d5a57, WHITE = 0xdcdeda;
const STONE = 0xb5ada0, WOOD = 0x4a342c, SEAM = 0x2f211d, ROOF = 0x8f938f, LAMP = 0x80b0a3, WARM = 0xb09a70, GRANITE = 0xc4c2bb, SLATE = 0x8a8c8e;

// The elevation grid has a 2 m mound where the building and its level forecourt stand. Take it off between the streets.
const cell = 10, node = new Map(), levels = [];
const r2 = v => +v.toFixed(2);
for (let z = 9760; z <= 9830; z += cell) for (let x = -2350; x <= -2310; x += cell) {
  const t = (x + 2360) / 60, level = Math.round((heightAt(-2360, z) * (1 - t) + heightAt(-2300, z) * t) * 10) / 10;
  node.set(x + ',' + z, level);
}
// Heights on record, so that a second run still knows what it replaced.
const RAW = { 9760: [49.5, 48.9, 49, 49.1, 49.2], 9770: [50, 50.4, 50, 50, 49.8], 9780: [50.6, 51.4, 51.5, 51.6, 50.9], 9790: [51.7, 52.7, 52.7, 52.7, 51.5], 9800: [52, 53.2, 53, 53, 51.5], 9810: [52, 52.1, 53, 53, 51.9], 9820: [52, 52.1, 53, 52.9, 52], 9830: [52, 52.1, 52.6, 52.2, 52] };
for (const [z, row] of Object.entries(RAW)) row.forEach((h, i) => { const x = -2350 + i * cell, level = node.get(x + ',' + z); if (Math.abs(level - h) > .15) levels.push([x, +z, h, level]); else node.delete(x + ',' + z); });
/** Ground after the correction, on the same triangles as the game. */
export function ground(x, z) {
  const i = Math.floor(x / cell), j = Math.floor(z / cell), u = x / cell - i, v = z / cell - j;
  const at = (a, b) => node.get((i + a) * cell + ',' + (j + b) * cell) ?? heightAt((i + a) * cell, (j + b) * cell);
  return u + v <= 1 ? at(0, 0) + (at(1, 0) - at(0, 0)) * u + (at(0, 1) - at(0, 0)) * v : at(1, 1) + (at(0, 1) - at(1, 1)) * (1 - u) + (at(1, 0) - at(1, 1)) * (1 - v);
}
const dem = ground(X, Z), G = (x, z) => ground(X + x, Z + z) - dem, w = ([x, z]) => [x - X, z - Z];

const L = createLeveled({ matte: { rough: .7 }, emissive: [1, .9, .7], glass: { rough: .12, metal: .3 } }), { b, d } = L;
const rnd = mulberry32(1450), lit = p => () => rnd() < p;
const F = 4.1, LOW = 3, TOP = 10 * F, DECK = 9 * F, BASE = -3;   // 10 storeys; the south third stops one storey lower
let seen = [0, 0]; const mark = label => { const now = [b, d].map(k => k.buckets.reduce((s, v) => s + v.idx.length / 3, 0)); if (process.argv.includes('--count')) console.log(label, now.map((v, i) => v - seen[i])); seen = now; };

mark('main wing, east bar: the green');
// ---- main wing, east bar: the green glass front along the forecourt -------------------------------------------------
const key = [[-2313.1, 9757.4], [-2317.6, 9774], [-2321.3, 9790], [-2323.6, 9800], [-2324.8, 9811.3]].map(w);
const curve = [];                                             // the front bends inward a little: a smooth line through the mapped corners
for (let i = 0; i + 1 < key.length; i++) for (let k = 0; k < 3; k++) {
  const p = [key[Math.max(0, i - 1)], key[i], key[i + 1], key[Math.min(key.length - 1, i + 2)]], t = k / 3;
  curve.push([0, 1].map(a => .5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3)));
}
curve.push(key.at(-1));
const SPLIT = 7;                                              // front corner where the ninth-floor roof terrace begins
const [nw, notch, spine, west0, south0, south1] = [[-2324.8, 9757.6], [-2330.4, 9775.8], [-2334, 9775.5], [-2337.7, 9775.1], [-2338.9, 9826.7], [-2327.5, 9830.4]].map(w);
const seam = w([-2325.2, 9830.2]), cut = [spine[0] + (south0[0] - spine[0]) * .3, spine[1] + (south0[1] - spine[1]) * .3];
const run = (a, c, out = 1) => edge(a, c, out);
const front = curve.slice(1).map((p, i) => run(curve[i], p));   // north to south
const lengths = front.map(e => e.len);

for (const [i, e] of front.entries()) {
  const terrace = i >= SPLIT, top = terrace ? DECK : TOP;
  e.quad(b, 0, e.len, BASE, 0, 0, STONE);
  // Three lower storeys: glass with close white rails.
  e.quad(b, 0, e.len, 0, LOW * F, 0, GLAZE, GLASS);
  for (let k = 0; k <= LOW * 3; k++) { const y = k * F / 3; k % 3 ? e.quad(d, 0, e.len, y - .05, y + .05, .06, LINE) : fin(b, e, 0, e.len, y - .05, y + .05, 0, .12, LINE); if (k % 3 === 0 && k < LOW * 3) e.quad(b, 0, e.len, y + .06, y + .9, .02, DEEP, GLASS); }
  // Upper storeys: a second skin a metre in front, open at a dark walkway on every floor.
  for (let y = LOW * F; y < top - .1; y += F) {
    e.quad(b, 0, e.len, y, y + F, .1, DEEP, GLASS);
    e.quad(b, 0, e.len, y + .35, y + 1.35, 1, PALE, GLASS); e.quad(b, 0, e.len, y + 1.35, y + F - .1, 1, GLAZE, GLASS);
    fin(b, e, 0, e.len, y - .12, y + .12, .1, 1.45, GRATE); e.quad(d, 0, e.len, y + .02, y + .12, 1.47, LINE);
    e.quad(d, 0, e.len, y + 1.32, y + 1.38, 1.03, LINE);
    const n = Math.round(e.len / 2.2);
    for (let c = 0; c < n; c++) if (rnd() < .16) e.quad(b, e.len * c / n + .1, e.len * (c + 1) / n - .1, y + 1.4, y + F - .2, 1.02, LAMP, GLOW);
  }
  const n = Math.max(1, Math.round(e.len / 1.35));
  for (let c = 0; c < n; c++) { const s = e.len * c / n; e.quad(d, s - .025, s + .025, LOW * F, top, 1.03, LINE); e.quad(d, s - .03, s + .03, 0, LOW * F, .04, LINE); }
  fin(b, e, 0, e.len, top - .15, top + .25, 0, 1.2, LINE);
}
// The skin runs 3.4 m past the north corner and rises above the roof: glass on a steel frame.
{
  const e = front[0], tip = e.p(-3.4, 0, 1), root = e.p(0, 0, 1), side = run([tip[0], tip[2]], [root[0], root[2]]);
  side.quad(b, 0, side.len, 6, TOP + 4.6, 0, 0xa3cabf, GLASS); run([root[0], root[2]], [tip[0], tip[2]]).quad(b, 0, side.len, 6, TOP + 4.6, 0, 0xa3cabf, GLASS);
  for (let y = 6; y < TOP + 4; y += F / 2) side.quad(d, 0, side.len, y - .04, y + .04, .03, LINE);
  for (let y = 2 * F; y <= TOP + .1; y += F) {
    const p = e.p(0, y, 0), q = e.p(0, y, 1), r = [tip[0], y, tip[2]];
    addStrut(b, p, r, .09, STEEL); addStrut(d, q, r, .07, STEEL);
  }
  addStrut(b, [tip[0], 5.8, tip[2]], [tip[0], TOP + 4.8, tip[2]], .13, STEEL);
}
// Crown: a pale glass screen, highest at the north corner, that falls away to the terrace.
{
  const total = lengths.reduce((s, v) => s + v, 0), crown = t => TOP + 4.6 - 3.2 * t;
  let s = 0;
  for (const [i, e] of front.entries()) {
    const y0 = crown(s / total), y1 = crown((s + e.len) / total), base = i >= SPLIT ? DECK : TOP, clear = i >= SPLIT ? 1.3 : 9;
    for (const k of [1, -1]) b.pushQuad(GLASS, e.p(0, base, 1), e.p(0, Math.min(y0, base + clear), 1), e.p(e.len, Math.min(y1, base + clear), 1), e.p(e.len, base, 1), 0x9fcabd, [e.dz * k, 0, -e.dx * k]);
    addStrut(b, e.p(0, y0, 1), e.p(e.len, y1, 1), .1, LINE);
    addStrut(b, e.p(0, base, 1), e.p(0, y0 + .9, 1.35), .09, STEEL);
    if (i >= SPLIT) addStrut(b, e.p(0, base + 2.6, 1), e.p(e.len, base + 2.6, 1), .08, STEEL);
    addStrut(d, e.p(e.len / 2, base, 1), e.p(e.len / 2, (y0 + y1) / 2 + .9, 1.35), .06, STEEL);
    addStrut(d, e.p(0, base, -2.4), e.p(0, y0 - .6, 1), .07, STEEL);
    s += e.len;
  }
}
// Remaining walls: stone bands and ribbons of green glass, as on the north ends.
const banded = (p, q, floors, more = {}) => bands(L, run(p, q), { y0: 0, floors, h: F, bay: 4.4, band: 1.75, wall: STONE, glass: 0x6f9f9d, frame: LINE, piers: false, bandOut: .06, low: BASE, lit: lit(.12), mull: 1, ...more });
banded(nw, curve[0], 10); banded(notch, nw, 10); banded(spine, notch, 10);
banded(seam, south1, 9); banded(south1, south0, 9);
const eastRoof = [...curve.slice(0, SPLIT + 1), cut, spine, notch, nw], terraceRoof = [...curve.slice(SPLIT), seam, south1, south0, cut];
slab(b, eastRoof, TOP, ROOF); slab(b, terraceRoof, DECK, 0xa9a08e);
{ const e = run(curve[SPLIT], cut); curtain(L, e, 0, e.len, DECK, TOP, { step: 1.6, rows: 2, glass: GLAZE, depth: 0, lit: lit(.4), glow: WARM, frame: LINE }); }
for (const [p, q, y] of [[nw, curve[0], TOP], [notch, nw, TOP], [spine, notch, TOP], [cut, spine, TOP], [seam, south1, DECK], [south1, south0, DECK], [south0, cut, DECK]]) { const e = run(p, q); fin(b, e, 0, e.len, y - .1, y + 1.1, -.25, .1, STONE); e.quad(b, 0, e.len, y, y + 1.1, -.25, STONE); }
{ const [x, z] = w([-2324, 9774]); plant(L, x, z, TOP, 5, 7, 2.6, 0xb9bbb5); }
for (const p of [[-2331, 9803], [-2329, 9812], [-2333, 9820]].map(w)) { addBox(d, p[0] - 1.6, p[0] + 1.6, DECK, DECK + .5, p[1] - 1, p[1] + 1, 0x7b6a55); addBlob(b, { x: p[0], y: DECK + 1.5, z: p[1], rx: 1.4, ry: 1.3, rz: 1.1, hex: 0x3f6238 }); }

mark('main wing, west bar');
// ---- main wing, west bar -------------------------------------------------------------------------------------------
const wring = [[-2338.9, 9826.7], [-2344, 9826.2], [-2344.9, 9830.5], [-2356.1, 9829.3], [-2348.3, 9761.8], [-2336.6, 9762.7], [-2337.7, 9775.1], [-2334, 9775.5]].map(w);
for (let i = 0; i + 1 < wring.length; i++) banded(wring[i], wring[i + 1], 9);
slab(b, wring, DECK, ROOF);
wring.forEach((p, i) => { const e = run(p, wring[(i + 1) % wring.length]); if (i === wring.length - 1) return; fin(b, e, 0, e.len, DECK - .1, DECK + 1.1, -.25, .1, STONE); e.quad(b, 0, e.len, DECK, DECK + 1.1, -.25, STONE); });
// Solar roof on an open steel frame over the north end, tilted to the south.
{
  const at = (s, t) => { const o = w([-2347.4 - .117 * t, 9763.4 + t]); return [o[0] + s, o[1]]; };
  const y = t => DECK + 6.4 - t * .2, W = 10.4, D = 17;
  const p = [[0, 0], [W, 0], [W, D], [0, D]].map(([s, t]) => { const [x, z] = at(s, t); return [x, y(t), z]; });
  b.pushQuad(GLASS, p[0], p[3], p[2], p[1], 0x1c2838, [0, 1, .2]);
  b.pushQuad(0, ...p.map(([x, h, z]) => [x, h - .12, z]), 0x5b6469, [0, -1, 0]);
  for (let i = 0; i < 4; i++) addStrut(b, p[i], p[(i + 1) % 4], .12, STEEL);
  for (const t of [.4, 8.5, D - .4]) for (const s of [.3, W - .3]) { const [x, z] = at(s, t); addStrut(b, [x, DECK, z], [x, y(t), z], .1, STEEL); }
  for (const t of [.4, D - .4]) { const [x, z] = at(.3, t), [u, v] = at(W - .3, t); addStrut(d, [x, DECK, z], [u, y(t), v], .06, STEEL); addStrut(d, [u, DECK, v], [x, y(t), z], .06, STEEL); }
  for (let i = 1; i < 8; i++) { const [x, z] = at(0, D * i / 8), [u, v] = at(W, D * i / 8); addStrut(d, [x, y(D * i / 8) + .03, z], [u, y(D * i / 8) + .03, v], .04, 0x7d8a92); }
}
{ const [x, z] = w([-2349, 9800]); plant(L, x, z, DECK, 6, 12, 3, 0xb9bbb5); }

mark('low south-east wing with a dri');
// ---- low south-east wing with a driveway through it, and the brown council chamber hung on its front ----------------
const S = 6 * F, GATE = 7.2, lo = [[-2324.8, 9811.3], [-2300.2, 9813.6], [-2291.6, 9815.3], [-2290.9, 9836.2], [-2318.9, 9832.2], [-2325.2, 9830.2]].map(w);
/** Green glass between white rails, one rail every third of a storey. */
function ribbed(e, s0, s1, y0, y1) {
  e.quad(b, s0, s1, y0, y1, 0, GLAZE, GLASS);
  for (let k = Math.ceil(y0 / F * 3 - .01); k * F / 3 <= y1 + .01; k++) {
    const y = k * F / 3, major = k % 3 === 0;
    if (major) fin(b, e, s0, s1, y - .09, y + .09, 0, .18, LINE); else e.quad(d, s0, s1, y - .05, y + .05, .08, LINE);
    if (major && y + 1 < y1) e.quad(b, s0, s1, y + .09, y + 1, .02, DEEP, GLASS);
  }
  const n = Math.max(1, Math.round((s1 - s0) / 1.45));
  for (let c = 0; c <= n; c++) { const s = s0 + (s1 - s0) * c / n; e.quad(d, Math.max(s0, s - .03), Math.min(s1, s + .03), y0, y1, .05, LINE); }
  for (let y = Math.max(F, Math.ceil(y0 / F) * F); y < y1 - 1; y += F) for (let c = 0; c < n; c += 2) if (rnd() < .16) e.quad(b, s0 + (s1 - s0) * c / n + .1, s0 + (s1 - s0) * Math.min(n, c + 2) / n - .1, y + 1.05, y + F - .15, .03, LAMP, GLOW);
}
const gate = { n: [], s: [] };
{
  const e = run(lo[0], lo[1]), g0 = 11.4, g1 = 20.4;
  ribbed(e, 0, g0, BASE, S); ribbed(e, g1, e.len, BASE, S); ribbed(e, g0, g1, GATE, S);
  gate.n = [e.p(g0, 0), e.p(g1, 0)];
  const f = run(lo[1], lo[2]); ribbed(f, 0, f.len, BASE, S);
  const h = run(lo[2], lo[3]); ribbed(h, 0, h.len, BASE, S);
  const k = run(lo[3], lo[4]), q0 = k.len - 15.4, q1 = k.len - 6.4;
  banded(k.p(0, 0).filter((_, i) => i !== 1), k.p(q0, 0).filter((_, i) => i !== 1), 6); banded(k.p(q1, 0).filter((_, i) => i !== 1), lo[4], 6);
  bands(L, k, { s0: q0, s1: q1, y0: 2 * F, floors: 4, h: F, bay: 4.5, band: 1.75, wall: STONE, glass: 0x6f9f9d, frame: LINE, piers: false, bandOut: .06, low: GATE + .8, lit: lit(.12) });
  gate.s = [k.p(q0, 0), k.p(q1, 0)];
  banded(lo[4], lo[5], 6);
  // Driveway: two walls and a ceiling. The ground is the terrain.
  const [a, c, u, v] = [gate.n[0], gate.n[1], gate.s[0], gate.s[1]];
  const up = (p, y) => [p[0], y, p[2]];
  b.pushQuad(0, up(a, BASE), up(a, GATE + .8), up(v, GATE + .8), up(v, BASE), 0x8d8b84, [1, 0, 0]);
  b.pushQuad(0, up(c, BASE), up(c, GATE + .8), up(u, GATE + .8), up(u, BASE), 0x8d8b84, [-1, 0, 0]);
  b.pushQuad(0, up(a, GATE), up(c, GATE), up(u, GATE), up(v, GATE), 0xb9b7ae, [0, -1, 0]);
  for (let i = 1; i < 5; i++) { const t = i / 5, m = [0, 1, 2].map(j => (a[j] + c[j]) / 2 * (1 - t) + (u[j] + v[j]) / 2 * t); addBox(b, m[0] - 1.6, m[0] + 1.6, GATE - .08, GATE - .02, m[2] - .15, m[2] + .15, WARM, GLOW); }
  slab(b, lo, S, ROOF);
  for (const [p, q] of [[lo[0], lo[1]], [lo[1], lo[2]], [lo[2], lo[3]], [lo[3], lo[4]], [lo[4], lo[5]]]) { const t = run(p, q); fin(b, t, 0, t.len, S - .1, S + 1, -.25, .25, WHITE); t.quad(b, 0, t.len, S, S + 1, -.25, WHITE); }
  { const [x, z] = w([-2308, 9824]); plant(L, x, z, S, 9, 6, 2.4, 0xb9bbb5); }
  // Entrance canopy with a tall white slab at its corner.
  const y = G(-2296 - X, 9811 - Z);
  { const p = [[-2300, 9809.6], [-2289.4, 9811.6], [-2289, 9816], [-2300, 9814]].map(w); slab(b, p, y + 4.5, WHITE); slab(b, p, y + 4.1, WHITE, { down: true }); p.forEach((q, i) => { const t = run(q, p[(i + 1) % 4]); t.quad(b, 0, t.len, y + 4.1, y + 4.5, 0, WHITE); }); }
  { const [x, z] = w([-2300.4, 9809.4]); addBox(b, x - .5, x + .5, y - 1, y + 6, z - .3, z + .3, 0xe6e5df); }
}
{ // Council chamber: dark timber-coloured panels that lean out over the forecourt, with a glazed storey under a thin roof.
  const y0 = 2 * F + .3, y1 = S + .5, y2 = y1 + 2.9;
  const foot = [[-2321.1, 9808.4], [-2299.9, 9810.6]].map(w), head = [[-2320.5, 9805.6], [-2299.2, 9808]].map(w), rear = [[-2321.6, 9812.4], [-2300, 9814.6]].map(w);
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), P = (i, t, y) => { const m = mix(foot[i], head[i], t); return [m[0], y, m[1]]; }, R = (i, y) => [rear[i][0], y, rear[i][1]];
  b.pushQuad(0, P(0, 0, y0), P(0, 1, y1), P(1, 1, y1), P(1, 0, y0), WOOD, [0, -.1, -1]);
  for (const [i, k] of [[0, -1], [1, 1]]) b.pushQuad(0, R(i, y0), R(i, y1), P(i, 1, y1), P(i, 0, y0), WOOD, [k, 0, 0]);
  b.pushQuad(0, R(0, y0), P(0, 0, y0), P(1, 0, y0), R(1, y0), 0x2b221f, [0, -1, 0]);
  const strip = (k, t, h, out, hex) => { const y = y0 + (y1 - y0) * t, dy = h / 2, A = P(0, t, y), C = P(1, t, y);
    k.pushQuad(0, [A[0], y - dy, A[2] - out], [A[0], y + dy, A[2] - out], [C[0], y + dy, C[2] - out], [C[0], y - dy, C[2] - out], hex, [0, 0, -1]);
    for (const [i, s] of [[0, -1], [1, 1]]) { const p = P(i, t, y), q = R(i, y); k.pushQuad(0, [q[0] + s * out, y - dy, q[2]], [q[0] + s * out, y + dy, q[2]], [p[0] + s * out, y + dy, p[2] - out], [p[0] + s * out, y - dy, p[2] - out], hex, [s, 0, 0]); } };
  for (let i = 1; i < 7; i++) strip(b, i / 7, .16, .05, SEAM);
  for (let i = 1; i < 35; i++) if (i % 5) strip(d, i / 35, .07, .035, 0x3b2923);
  // Notice screen, a blank gradient, and the slot window over it.
  const e = run([P(1, 0, 0)[0], P(1, 0, 0)[2]], [P(0, 0, 0)[0], P(0, 0, 0)[2]], -1);
  const face = (s0, s1, t0, t1, o, hex, bucket) => { const q = (s, t) => { const A = P(0, t, 0), C = P(1, t, 0), u = s / e.len; return [A[0] + (C[0] - A[0]) * u, y0 + (y1 - y0) * t, A[2] + (C[2] - A[2]) * u - o]; }; b.pushQuad(bucket, q(s0, t0), q(s0, t1), q(s1, t1), q(s1, t0), hex, [0, 0, -1]); };
  face(3.6, 18, .14, .78, .1, 0x20252b, 0);
  for (let i = 0; i < 4; i++) face(3.8, 17.8, .15 + i * .155, .15 + (i + 1) * .155, .13, [0x3f7fae, 0x336a9c, 0x295787, 0x204672][i], GLOW);
  face(2, 12, .86, .92, .06, GLAZE, GLASS); face(1.6, 2.1, .2, .42, .06, 0xb9c6c0, 0);
  // Glazed storey and thin roof.
  const ring = [head[0], head[1], rear[1], rear[0]];
  for (const [p, q] of [[ring[0], ring[1]], [ring[1], ring[2]], [ring[2], ring[3]], [ring[3], ring[0]]]) { const t = run(p, q); t.quad(b, 0, t.len, y1, y2, -.3, GLAZE, GLASS); const n = Math.round(t.len / 1.8); for (let c = 1; c < n; c++) t.quad(d, t.len * c / n - .04, t.len * c / n + .04, y1, y2, -.27, LINE); }
  slab(b, ring, y1, 0x5b4a42);
  const roof = [[head[0][0] - 1.1, head[0][1] - 1.5], [head[1][0] + 1.1, head[1][1] - 1.5], [rear[1][0] + 1.1, rear[1][1] + 1], [rear[0][0] - .6, rear[0][1] + 1]];
  slab(b, roof, y2 + .45, 0xb7bab6); slab(b, roof, y2, WHITE, { down: true }); roof.forEach((p, i) => { const t = run(p, roof[(i + 1) % 4]); t.quad(b, 0, t.len, y2, y2 + .45, 0, 0xc9cbc7); });
  for (const q of [[-2320, 9810.3], [-2301, 9811.4]].map(w)) addStrut(b, [q[0], G(...q) - .5, q[1]], [q[0], y0, q[1]], .42, WHITE);
}

mark('main entrance');
// ---- main entrance -------------------------------------------------------------------------------------------------
{
  const e = front.at(-2), y = G(...[e.p(1, 0, 1)].map(p => [p[0], p[2]])[0]) + .1, W = e.len, S0 = -4.6, S1 = W + .2, m = (S0 + S1) / 2;
  e.quad(b, S0, S1, y, y + 3.7, .2, 0x24423d, GLASS); e.quad(b, S0 + .6, S1 - .6, y + .1, y + 2.9, .24, WARM, GLOW);
  for (let i = 0; i <= 6; i++) { const s = S0 + (S1 - S0) * i / 6; fin(b, e, s - .07, s + .07, y, y + 3.7, .2, .36, STEEL); }
  for (const s of [m - 1.7, m + 1.7]) addStrut(b, e.p(s, y, .9), e.p(s, y + 3.1, .9), .1, STEEL);
  fin(b, e, m - 2.4, m + 2.4, y + 2.95, y + 3.7, .2, 2, 0xc8cccb);
  for (const s of [S0 - .6, S1 + .6]) addStrut(b, e.p(s, y - 1, 3), e.p(s, y + 4.4, 3), .55, 0x8d9291);
  // Board over the door: sky, hills and grass, without words.
  const B0 = S0 - 1.4, B1 = S1 + 1.4, Y = y + 4.4, H = 5.2;
  fin(b, e, B0, B1, Y, Y + H, .3, 3.4, 0xe9ebe8); e.quad(b, B0, B1, Y, Y + H, .3, 0xe9ebe8);
  b.pushQuad(0, e.p(B0, Y + H, .3), e.p(B0, Y + H, 3.4), e.p(B1, Y + H, 3.4), e.p(B1, Y + H, .3), 0xe9ebe8, [0, 1, 0]);
  for (let i = 0; i < 4; i++) e.quad(b, B0 + .2, B1 - .2, Y + 1.3 + i * .92, Y + 1.3 + (i + 1) * .92, 3.43, [0xc4e2ee, 0xa3d3ea, 0x83c2e5, 0x6cb3df][i]);
  e.quad(b, B0 + .2, B1 - .2, Y + .2, Y + 1.3, 3.43, 0x8fb364);
  for (const [s, k, h] of [[.2, .45, 1.5], [.42, .5, 2], [.72, .5, 1.2]]) { const u = B0 + (B1 - B0) * s, v = (B1 - B0) * k * .45; b.pushTri(0, e.p(Math.max(B0 + .2, u - v), Y + 1.2, 3.45), e.p(u, Y + 1.2 + h, 3.45), e.p(Math.min(B1 - .2, u + v), Y + 1.2, 3.45), 0x5f8f9f); }
}

mark('forecourt: granite paving, pla');
// ---- forecourt: granite paving, planting, flags, clock and benches ---------------------------------------------------
{
  const east = z => -2281.5 - Math.max(0, 9766 - z) * .1, west = z => { const q = curve.map(p => [p[0] + X, p[1] + Z]); for (let i = 0; i + 1 < q.length; i++) if (z >= q[i][1] && z <= q[i + 1][1]) return q[i][0] + (q[i + 1][0] - q[i][0]) * (z - q[i][1]) / (q[i + 1][1] - q[i][1]); return z < q[0][1] ? q[0][0] : q.at(-1)[0]; };
  // Rows and columns follow the 10 m terrain triangles, so the paving lies on the ground without gaps.
  const step = 10 / 3, up = .05, P = (x, z) => [x - X, ground(x, z) - dem + up, z - Z];
  for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) {
    const x0 = -2326.6667 + i * step, z0 = 9762 + (j - .6) * step, zz = Math.round((9760 + j * step) * 1e3) / 1e3, xx = Math.round((-2330 + (i + 1) * step) * 1e3) / 1e3;
    const mx = xx + step / 2, mz = zz + step / 2;
    if (mx < west(mz) - 1 || mx > east(mz) || mz > 9806.5 || mz < 9761) continue;
    const slate = mx - mz > -12096 && mx - mz < -12087 && mz > 9778, hex = slate ? (i + j) % 2 ? SLATE : 0xa9aaa8 : (i * 7 + j * 3) % 5 ? GRANITE : 0xb8b6ae;
    const p = P(xx, zz), q = P(xx + step, zz), r = P(xx, zz + step), s = P(xx + step, zz + step);
    b.pushTri(0, p, r, q, hex); b.pushTri(0, q, r, s, hex);
    if (!slate) for (const [u0, v0, u1, v1] of [[0, 0, step, 0], [0, step / 2, step, step / 2], [step / 2, 0, step / 2, step]]) { const c = .018, a = P(xx + u0, zz + v0), f = P(xx + u1, zz + v1), nx = v1 > v0 ? c : 0, nz = u1 > u0 ? c : 0; for (const t of [a, f]) t[1] += .012; d.pushQuad(0, [a[0] - nx, a[1], a[2] - nz], [a[0] + nx, a[1], a[2] + nz], [f[0] + nx, f[1], f[2] + nz], [f[0] - nx, f[1], f[2] - nz], 0x8b8a84, [0, 1, 0]); }
    if (slate) for (let k = 0; k < 2; k++) { const u = xx + .15 + k * 1.65, v = zz + .25 + k * 1.6, y = .012; const a = P(u, v), c = P(u + 1.3, v), f = P(u, v + .8), g = P(u + 1.3, v + .8); for (const t of [a, c, f, g]) t[1] += y; d.pushTri(0, a, f, c, GRANITE); d.pushTri(0, c, f, g, GRANITE); }
  }
  const put = (x, z) => { const [u, v] = w([x, z]); return [u, G(u, v), v]; };
  // Low planted beds with shrubs.
  for (const [x0, x1, z0, z1] of [[-2303, -2293, 9786, 9790], [-2312, -2304, 9768, 9771], [-2290, -2284.5, 9764, 9772], [-2290, -2284.5, 9793, 9800]]) {
    const y = Math.max(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => put(...p)[1])), [a, c] = w([x0, z0]), [u, v] = w([x1, z1]);
    addBox(b, a, u, y - 1, y + .4, c, v, 0x9a978e); addBox(b, a + .2, u - .2, y + .4, y + .45, c + .2, v - .2, 0x57643a);
    const n = Math.round((x1 - x0) * (z1 - z0) / 2.6);
    for (let i = 0; i < n; i++) addBlob(i % 3 ? d : b, { sub: i % 6 ? 0 : 1, seed: i + 1, x: a + .8 + rnd() * (u - a - 1.6), y: y + .8, z: c + .7 + rnd() * (v - c - 1.4), rx: .45 + rnd() * .3, ry: .35 + rnd() * .4, rz: .45 + rnd() * .3, hex: [0x4d6b34, 0x5b7038, 0x86724a, 0x3f5f33][i % 4] });
  }
  for (let i = 0; i < 4; i++) { const [x, y, z] = put(-2315.5 + i * 2, 9790.6 + i * .7); addStrut(b, [x, y - .3, z], [x, y + 11, z], .07, 0xd0d4d4); if (i < 3) { const h = y + 9.2; for (const k of [1, -1]) b.pushQuad(0, [x, h, z], [x, h + 1.4, z], [x + 1.9, h + 1.15, z + .5], [x + 1.9, h - .2, z + .5], [0xf2f2ee, 0xf2f2ee, 0x3f8a55][i], [-.25 * k, 0, k]); } }
  { const [x, y, z] = put(-2297, 9792.5); addBox(b, x - .7, x + .7, y - .5, y + 5.4, z - .35, z + .35, 0xeceae3); addBox(b, x - .85, x + .85, y + 5.5, y + 7.1, z - .22, z + .22, 0x22282a); addBox(b, x - .68, x + .68, y + 5.67, y + 6.93, z - .25, z + .25, 0xe8d9a0, GLOW); }
  for (let i = 0; i < 3; i++) { const [x, y, z] = put(-2300 - i * 1.7, 9794.4 + i * .5); addBox(b, x - .5, x + .5, y - .5, y + 4.6 - i * .4, z - .15, z + .15, 0xe6e4dd); }
  { // Red open cube, a sculpture beside the drive.
    const [x, y, z] = put(-2291, 9803), a = 1.05, c = Math.cos(.6), s = Math.sin(.6), t = Math.cos(.7), n = Math.sin(.7);
    const v = [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(k => { const p = i * c - j * s, q = i * s + j * c, h = q * t - k * n, g = q * n + k * t; return [x + p * a, y + 1.75 + h * a, z + g * a]; })));
    for (let i = 0; i < 8; i++) for (const k of [1, 2, 4]) if (!(i & k)) addStrut(b, v[i], v[i | k], .2, 0xb8231d);
  }
  for (const [x, z, k] of [[-2306, 9781, 0], [-2297, 9776, 1], [-2309, 9775, 1], [-2292, 9781, 0]]) { const [u, y, v] = put(x, z); addBox(d, u - (k ? .25 : .9), u + (k ? .25 : .9), y + .38, y + .47, v - (k ? .9 : .25), v + (k ? .9 : .25), 0x7c5a3c); for (const s of [-.7, .7]) addBox(d, u + (k ? 0 : s) - .08, u + (k ? 0 : s) + .08, y - .1, y + .38, v + (k ? s : 0) - .08, v + (k ? s : 0) + .08, 0x3c4143); }
  for (const [x, z] of [[-2302, 9778], [-2300.9, 9778.6], [-2294, 9784], [-2293.1, 9783.4]]) { const [u, y, v] = put(x, z); addPolyFrustum(d, { cx: u, cz: v, y0: y - .05, y1: y + .95, r0: .28, r1: .42, sides: 8, hex: 0x5a3f33 }); }
  // Ramp rail along the front, where the ground falls to the north.
  const rail = []; for (let z = 9764; z <= 9786; z += 5.5) { const [u, y, v] = put(west(z) + 4, z); rail.push([u, y, v]); } railing(d, rail, { h: 1.1, gap: 1.8, bars: 2, hex: 0xb9c0c2 });
}

mark('write');
// ---- write -----------------------------------------------------------------------------------------------------------
const DIR = '/tmp/gwanak-gu-office/'; rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR + 'models/heroes', { recursive: true });
const stats = await exportLeveled(L, id, { root: DIR });
const asset = await joinLights(DIR + `models/heroes/${id}.glb`);
console.log(JSON.stringify({ ...stats, drawCalls: 1, bytes: asset.buffer.length }));

/** Walls, glass and lit panes in one draw. A 4 pixel texture tells them apart: roughness, metal and the night lights. */
async function joinLights(file) {
  const io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  const doc = await io.read(file), root = doc.getRoot(), parts = ['panel', 'water', 'glow'].map(key => root.listNodes().find(n => n.getName() === `${id}_${key}`));
  const prims = parts.map(n => n.getMesh().listPrimitives()[0]), counts = prims.map(p => p.getAttribute('POSITION').getCount()), start = [0, counts[0], counts[0] + counts[1]];
  const total = counts[0] + counts[1] + counts[2], near = [], far = [], main = prims[0], uv = new Float32Array(total * 2);
  assert.ok(total < 65535);
  for (const k of ['POSITION', 'NORMAL', 'COLOR_0']) {
    const list = prims.map(p => p.getAttribute(k).getArray()), out = new list[0].constructor(total * 3);
    list.forEach((v, i) => out.set(v, start[i] * 3)); main.getAttribute(k).setArray(out);
  }
  const tint = prims[2].getAttribute('COLOR_0').getArray(), blue = v => tint[v * 3 + 2] > tint[v * 3] * 2.5;   // the notice screen
  prims.forEach((p, i) => {
    const idx = [...p.getIndices().getArray()].map(v => v + start[i]), k = parts[i].getExtras().standardCount ?? idx.length;
    near.push(...idx.slice(0, k)); far.push(...idx.slice(k));
    for (let v = 0; v < counts[i]; v++) uv.set([(i === 2 && blue(v) ? 3.5 : i + .5) / 4, .5], (start[i] + v) * 2);
  });
  main.getIndices().setArray(new Uint16Array([...near, ...far]));
  main.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture = (key, rows) => { const image = new PNG({ width: 4, height: 1 }); image.data.set(rows.flatMap(c => [...c, 255])); return doc.createTexture(key).setMimeType('image/png').setImage(PNG.sync.write(image, { colorType: 2 })); };
  const of = (rough, metal) => [255, Math.round(rough * 255), Math.round(metal * 255)], mat = main.getMaterial();
  // One-sided: thin sheets below carry a second face, and level paving does not shade itself.
  mat.setDoubleSided(false).setName(id).setExtras({ receiveShadow: true }).setRoughnessFactor(1).setMetallicFactor(1).setMetallicRoughnessTexture(texture('finish', [of(.72, .04), of(.14, .3), of(.3, .05), of(.3, .05)]))
    .setEmissiveFactor(prims[2].getMaterial().getEmissiveFactor()).setEmissiveTexture(texture('lights', [[0, 0, 0], [0, 0, 0], [255, 255, 255], [34, 78, 150]]));
  for (const info of [mat.getMetallicRoughnessTextureInfo(), mat.getEmissiveTextureInfo()]) info.setMagFilter(9728).setMinFilter(9728);
  parts[0].setExtras({ standardCount: near.length, detailWithin: Math.max(...parts.map(n => n.getExtras().detailWithin || 0)) });
  for (const i of [1, 2]) { const p = prims[i], old = [parts[i].getMesh(), p.getMaterial(), p, ...p.listAttributes(), p.getIndices()]; parts[i].dispose(); for (const o of old) o.dispose(); }
  const out = await watermarkGlbBuffer(await io.writeBinary(doc), `models/heroes/${id}.glb`);
  return { buffer: Buffer.from(out.buffer && !(out instanceof Uint8Array) ? out.buffer : out), tris: stats.full };
}

// Collision: the walls people meet, the driveway left open, and the chamber above head height.
const up2 = P => P.map(p => [p[0], p[1] ?? 0]), flat = p => [p[0], p[2]];
const eastBar = [...curve, seam, south1, south0, spine, notch, nw];
const coll = [
  { pts: up2(eastBar), h: DECK }, { pts: up2(eastRoof), h: TOP, low: DECK }, { pts: up2(wring), h: DECK },
  { pts: [lo[0], flat(gate.n[0]), flat(gate.s[1]), lo[4], lo[5]], h: S }, { pts: [flat(gate.n[1]), lo[1], lo[2], lo[3], flat(gate.s[0])], h: S },
  { pts: [flat(gate.n[0]), flat(gate.n[1]), flat(gate.s[0]), flat(gate.s[1])], h: S, low: GATE },
  { pts: [[-2320.5, 9805.6], [-2299.2, 9808], [-2300, 9814.6], [-2321.6, 9812.4]].map(w), h: S + 3.8, low: 2 * F + .3 },
];
// Distant shape: boxes over the three wings. The north one reaches the mean height of the glass crown.
const box = (p, q, depth, y, h, hex) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return [(p[0] + q[0]) / 2 - uz * depth / 2, y, (p[1] + q[1]) / 2 + ux * depth / 2, l, h - y, depth, Math.atan2(-uz, ux), hex]; };
const shapes = [box(curve[0], curve[SPLIT], 12, BASE, TOP + 3.4, 0x5d8f86), box(curve[SPLIT], curve.at(-1), 13, BASE, DECK, 0x5d8f86), box(wring[2], wring[3], 0, BASE, DECK, 0x8f9a96), box(lo[0], lo[2], 19, BASE, S, 0x5d8f86)];
shapes[2] = box(wring[3], wring[4], 11.6, BASE, DECK, 0x8f9a96);

hideParcels('-5_19', [{ index: 125, key: 'f9767569a5bacf9a5a870903bfd795e5926d2bedee5025ac5964756e74b2faa7' }]);
assert.ok(levels.length > 20 && levels.length < 40, 'ground corrections ' + levels.length);
const site = { id, name, english, gu: '관악구', x: X, z: Z, h: r2(TOP + 4.8), r: 62, levels, pins: [{ x: X, z: Z, h: 45.8, name, english }] };
installSlab(site, asset, coll, shapes, [2, 2, 2, 2]);
if (process.argv.includes('--write')) writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({
  id, kind: 'landmark', name: 'Gwanak-gu Office (관악구청 청사)', files: [`models/heroes/${id}.glb`], license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
  author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [126.9517979, 37.4782366],
  notes: 'Original procedural model by scripts/gen-gwanak-gu-office.mjs on parcel -5_19 #125, Gwanak-gu, Seoul. The outline follows OpenStreetMap (OpenStreetMap contributors, ODbL); 10 storeys above ground are published (Kyunghyang Shinmun, 2007-10-08). Photographs on Wikimedia Commons, Seoul Shinmun and Seoul Mediahub were looked at for the glass fronts, timber-coloured chamber, roof frames and forecourt. Storey heights, the west and south fronts, roof plant, planting positions and lights are estimates. The notice screen and the board over the door are blank. No imagery, emblem or third-party geometry embedded.',
}, null, 2) + '\n');
