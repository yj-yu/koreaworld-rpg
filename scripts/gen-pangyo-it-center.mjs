// Pangyo IT Center, 30 Changeop-ro 40beon-gil, Seongnam. The head office of maum.ai is on its 4th floor.
// node scripts/gen-pangyo-it-center.mjs
// Address, storeys (4 below ground, 6 above) and 38,323 m2 floor area are published. The map has no outline yet:
// the plan follows the bend of the mapped road (OpenStreetMap, ODbL) and the bright roof in Sentinel-2 images of 2026.
// The curved front, open terrace, roof frame and roof garden follow published renderings, looked at but not copied.
// Storey heights, bays, rear walls, plant and lights are estimated. Details: audit/regional-landmarks/pangyo-it-center.md
import fs from 'node:fs';
import { NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { PNG } from 'pngjs';
import { createLeveled, exportLeveled, edge, slab, railing, addBox, addBlob, addStrut, mulberry32, GLASS, GLOW } from './lib/leveled-kit.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { curtain, fin, panels } from './lib/changwon/modern.mjs';

const id = 'pangyo-it-center', name = '판교IT센터 (마음에이아이)', title = 'Pangyo IT Center (maum.ai)';
const X = 10143, Z = 17166, R = 70;            // origin: pavement in front of the middle of the building
const F1 = 9.6, F3 = 18.4, NORTH = 31.6, SOUTH = 36, FRAME = 39.4, S = -26, J = 4, N = 42, BACK = 105;
const WHITE = 0xdfe1e0, PANEL = 0xd2d5d5, GREY = 0x878d90, INK = 0x333b41, GLAZE = 0x4d6c80, DECK = 0xa7a397, GREEN = 0x5d7440, LAMP = 0x8b9aa0, WARM = 0x8a8069;
const L = createLeveled({ emissive: [1, .84, .6], glass: { rough: .14, metal: .4 } }), { b, d } = L;
const rnd = mulberry32(4030);
const rad = a => a * Math.PI / 180;
/** Point at radius r round the centre of the road bend. Degrees grow toward the north. */
const at = (r, a) => [R - r * Math.cos(rad(a)), -r * Math.sin(rad(a))];
const steps = (a0, a1, w = 4.3) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / w)); return Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n); };
/** Facets of an arc, seen from the road (front) or from the hill. */
const arc = (r, a0, a1, front = true) => { const t = front ? steps(a1, a0) : steps(a0, a1); return t.slice(1).map((a, i) => edge(at(r, t[i]), at(r, a), 1)); };
const side = (a, r0, r1, north) => north ? edge(at(r1, a), at(r0, a), 1) : edge(at(r0, a), at(r1, a), 1);
const ring = (r0, r1, a0, a1) => [...steps(a1, a0).map(a => at(r0, a)), ...steps(a0, a1).map(a => at(r1, a))];
const band = (r, a0, a1, y0, y1, out, hex = WHITE) => { for (const e of arc(r, a0, a1)) fin(b, e, 0, e.len, y0, y1, 0, out, hex); };
const lit = p => () => rnd() < p;

// Two street storeys. They read as basements from the hill side and reach below the sloping pavement.
for (const [i, e] of arc(72, S, N + 1).entries()) {
  e.quad(b, 0, e.len, -3, .3, 0, GREY);
  curtain(L, e, 0, e.len, .3, 4.3, { step: 1.7, rows: 2, glass: 0x4a5a62, depth: 0, lit: lit(.42), glow: WARM, frame: INK });
  curtain(L, e, 0, e.len, 4.8, 8.7, { step: 1.7, rows: 1, glass: 0x52666f, depth: 0, lit: lit(.4), glow: WARM, frame: INK });
  if (i % 2 === 0) { const p = e.p(e.len / 2, 0, 2.6); addBox(b, p[0] - .35, p[0] + .35, -3, 4.3, p[2] - .35, p[2] + .35, WHITE); }
}
band(69.6, S, N + 1, 4.2, 5, .5);
slab(b, ring(69.6, 72.1, S, N + 1), 5, DECK); slab(b, ring(69.6, 72.1, S, N + 1), 4.2, WHITE, { down: true });
band(68.4, S, N + 1, 8.5, 9.75, .5);
slab(b, ring(68.4, 72.1, S, N + 1), 8.5, WHITE, { down: true });
for (const [a, n] of [[S, false], [N + 1, true]]) { const e = side(a, 68.4, BACK, n); panels(L, e, 0, e.len, -3, F1, PANEL, { w: 3.4, h: 1.6 }); }
for (const e of arc(BACK, S, N + 1, false)) e.quad(b, 0, e.len, -3, F1, 0, GREY);
slab(b, ring(68.4, BACK, S, N + 1), F1, DECK);
railing(d, steps(S + 1, N).map(a => { const [x, z] = at(68.8, a); return [x, 9.75, z]; }), { h: 1.05, gap: 5, bars: 2, hex: 0xb9c0c2 });
for (const e of arc(68.8, S + 1, N)) e.quad(b, .1, e.len - .1, 9.75, 10.6, 0, 0x8ea2a9, GLASS);

// Entrance under the terrace, and the car ramp at the south end.
{ const e = arc(71.8, -4, 3)[0]; fin(b, e, 0, e.len, 0, 4.2, 0, .5, INK); e.quad(b, .5, e.len - .5, .1, 3.6, .55, WARM, GLOW); for (let i = 1; i < 6; i++) fin(d, e, i * e.len / 6 - .05, i * e.len / 6 + .05, .1, 3.6, .5, .66, INK); }
{ const e = arc(71.8, S + 1, S + 6)[0]; fin(b, e, 0, e.len, 0, 4.1, 0, .3, 0x22282c); for (let i = 1; i < 9; i++) e.quad(d, .3, e.len - .3, i * .42, i * .42 + .05, .32, 0x59636a); }

// South wing: six glazed storeys behind a white frame that runs up to the roof ring.
for (const e of arc(72, S + 1.2, J)) curtain(L, e, 0, e.len, F1, SOUTH, { step: 1.5, rows: 6, glass: GLAZE, depth: 0, lit: lit(.2), glow: LAMP, frame: 0xaab6bb, major: 3 });
for (const [i, a] of [-8, -20, -13, -20, -14].entries()) { const y = F1 + 4.4 * (i + 1); band(71.4, a, J, y - .35, y + .45, .5); slab(b, ring(70.9, 72.1, a, J), y + .45, WHITE); slab(b, ring(70.9, 72.1, a, J), y - .35, WHITE, { down: true }); }
band(71.3, S, S + 1.4, F1, FRAME, .8);
{ // The blank south wall has one tall window.
  const e = side(S, 70.6, BACK, false);
  panels(L, e, 0, e.len, F1, SOUTH, WHITE, { w: 2.6, h: 1.5 });
  e.quad(b, 5, 6.8, 11, 35, .04, GLAZE, GLASS);
  for (let f = 0; f < 6; f++) { const y = 11.2 + f * 4; if (f % 2) e.quad(b, 5.1, 6.7, y, y + 3.4, .07, LAMP, GLOW); fin(d, e, 5, 6.8, y - .2, y - .05, .04, .14, INK); }
}
{ const e = side(J, 72, BACK, true); curtain(L, e, 0, e.len, NORTH, SOUTH, { step: 2.4, rows: 1, glass: GLAZE, depth: 0, lit: lit(.3), glow: LAMP }); e.quad(b, 0, e.len, F1, F3, 0, PANEL); e.quad(b, e.len - 11, e.len - 1, F1 + .2, F3 - 1, .06, 0x5b7480, GLASS); }
// Rear walls toward the hill.
const rear = (a0, a1, floors) => { for (const e of arc(BACK, a0, a1, false)) for (let f = 0; f < floors.length; f++) { const y = floors[f]; e.quad(b, 0, e.len, y, y + 1.2, 0, PANEL); curtain(L, e, 0, e.len, y + 1.2, y + 3.7, { step: 1.9, rows: 1, glass: 0x546a77, depth: 0, lit: lit(.2), glow: LAMP }); e.quad(b, 0, e.len, y + 3.7, y + 4.4, 0, PANEL); } };
rear(S, J, [0, 1, 2, 3, 4, 5].map(f => F1 + 4.4 * f));
// Roof garden inside an open ring.
slab(b, ring(72, BACK, S, J), SOUTH, 0x9a998f);
slab(b, ring(76, 80, S + 5, J - 3), SOUTH + .12, GREEN); slab(b, ring(97, 102, S + 4, J - 3), SOUTH + .12, GREEN);
band(71.4, S, J, SOUTH - .4, SOUTH + .8, .6);
const top = (r0, r1, a0, a1) => { slab(b, ring(r0, r1, a0, a1), FRAME, WHITE); slab(b, ring(r0, r1, a0, a1), FRAME - 1.4, WHITE, { down: true }); };
top(70.7, 73.2, S, J); top(BACK - 2.5, BACK, S, J); top(73.2, BACK - 2.5, S, S + 1.7); top(73.2, BACK - 2.5, J - 1.7, J);
for (const e of [...arc(70.7, S, J), ...arc(BACK, S, J, false), side(S, 70.7, BACK, false), side(J, 70.7, BACK, true)]) e.quad(b, 0, e.len, FRAME - 1.4, FRAME, 0, WHITE);
for (const e of [...arc(73.2, S, J, false), ...arc(BACK - 2.5, S, J)]) e.quad(b, 0, e.len, FRAME - 1.4, FRAME, 0, WHITE);
for (const a of [S + 1.7, J - 1.7]) { const e = side(a, 73.2, BACK - 2.5, a < 0); e.quad(b, 0, e.len, FRAME - 1.4, FRAME, 0, WHITE); }
{ const e = side(S, 70.7, BACK, false); e.quad(b, 0, e.len, SOUTH, FRAME - 1.4, 0, WHITE); }
for (const a of [-16, -6, J - .8]) for (const r of [72, BACK - 1.2]) { const [x, z] = at(r, a); addBox(b, x - .25, x + .25, SOUTH, FRAME - 1.4, z - .25, z + .25, WHITE); }

/** Rooftop block turned to the arc. */
function block(r0, r1, a0, a1, y0, y1, hex, joint = true) {
  const es = [...arc(r0, a0, a1), side(a0, r0, r1, false), ...arc(r1, a0, a1, false), side(a1, r0, r1, true)];
  for (const e of es) joint ? panels(L, e, 0, e.len, y0, y1, hex, { w: 2, h: 1.6 }) : e.quad(b, 0, e.len, y0, y1, 0, hex);
  slab(b, ring(r0, r1, a0, a1), y1, hex);
}
block(84, 95, -20, -13, SOUTH, 39, 0xb8bdbe); block(84, 90, -8, -4.5, SOUTH, 38.6, 0xb8bdbe);

// North wing: three storeys carried over an open terrace with a glass box at its far end.
for (const e of arc(71, J, N)) {
  curtain(L, e, 0, e.len, F3 + .6, F3 + 4.4, { step: .75, rows: 1, glass: 0x5d7888, depth: 0, lit: lit(.12), glow: LAMP, frame: WHITE, major: 2 });
  for (const y of [F3 + 4.4, F3 + 8.8]) curtain(L, e, 0, e.len, y + .5, y + 4.4, { step: 1.5, rows: 2, glass: GLAZE, depth: 0, lit: lit(.22), glow: LAMP, frame: 0xaab6bb, major: 4 });
}
for (const [y0, y1] of [[F3 - .7, F3 + .6], [F3 + 4, F3 + 4.9], [F3 + 8.4, F3 + 9.3], [NORTH - .4, NORTH + 1.2]]) band(70.9, J - 1, N, y0, y1, .9);
slab(b, ring(70, BACK, J, N), F3 - .7, WHITE, { down: true });
{ const e = side(N, 70, BACK, true); panels(L, e, 0, e.len, F3 - .7, NORTH + 1.2, WHITE, { w: 3, h: 1.5 });
  for (const y of [F3 + 5.4, F3 + 9.8]) curtain(L, e, 2, e.len - 1.2, y, y + 2.6, { step: 1.8, rows: 1, glass: 0x546a77, depth: -.05, lit: lit(.2), glow: LAMP }); }
rear(J, N, [F3, F3 + 4.4, F3 + 8.8]);
for (const e of arc(76, 24, N - 1)) curtain(L, e, 0, e.len, F1, F3 - .7, { step: 1.6, rows: 2, glass: 0x5a7079, depth: 0, lit: lit(.45), glow: WARM, frame: INK, major: 4 });
for (const [a, n] of [[24, false], [N - 1, true]]) { const e = side(a, 76, BACK, n); curtain(L, e, 0, e.len, F1, F3 - .7, { step: 2, rows: 2, glass: 0x5a7079, depth: 0, lit: lit(.35), glow: WARM, frame: INK }); }
for (const e of arc(BACK, 24, N - 1, false)) e.quad(b, 0, e.len, F1, F3 - .7, 0, PANEL);
for (const a of [9, 15, 21]) for (const r of [74, 88]) { const [x, z] = at(r, a); addStrut(b, [x, F1, z], [x, F3 - .7, z], .55, WHITE); }
block(69.4, 72.4, 38.5, 41.5, F1, 14.4, WHITE, false);
// The hill shows through the opening. A planted bank covers the cut behind the terrace.
{ const t = steps(J, 24), y = r => F1 + .05 + Math.max(0, r - 90) * .4;
  for (let i = 1; i < t.length; i++) for (const [r0, r1] of [[90, 97], [97, 107]]) {
    const q = (r, a) => { const [x, z] = at(r, a); return [x, y(r), z]; };
    b.pushQuad(0, q(r0, t[i - 1]), q(r1, t[i - 1]), q(r1, t[i]), q(r0, t[i]), GREEN, [.3, .95, 0]);
  }
  slab(b, ring(80, 84, 11, 19), F1 + .4, 0x6e6a60); slab(b, ring(80.4, 83.6, 11.5, 18.5), F1 + .45, GREEN);
  for (const e of arc(80, 11, 19)) e.quad(b, 0, e.len, F1, F1 + .4, 0, 0x6e6a60); }

// Roof garden: lawn, paving, pergola, plant room and solar panels.
slab(b, ring(71, BACK, J, N), NORTH, 0x9a998f);
slab(b, ring(73, 88, J + 2, 27), NORTH + .12, GREEN); slab(b, ring(90, 102, J + 3, 24), NORTH + .12, GREEN);
slab(b, ring(76, 82, 14, 20), NORTH + .16, 0xb9b2a2);
block(73.5, 83, 32.5, 40, NORTH, 36.6, 0xc6cacb);
block(88, 93, J + .5, J + 8, NORTH + 2.8, NORTH + 3.2, INK, false);
for (const a of [J + 1, J + 7.5]) for (const r of [88.4, 92.6]) { const [x, z] = at(r, a); addBox(b, x - .12, x + .12, NORTH, NORTH + 2.8, z - .12, z + .12, INK); }
for (let i = 0; i < 6; i++) for (const [a0, a1] of [[27, 33.3], [33.7, 40]]) {
  const r = 86.5 + i * 2.7, q = (r, a, y) => { const [x, z] = at(r, a); return [x, NORTH + y, z]; };
  b.pushQuad(GLASS, q(r, a0, 2.5), q(r + 2.4, a0, 3), q(r + 2.4, a1, 3), q(r, a1, 2.5), 0x1d2b45, [.2, .97, 0]);
  b.pushQuad(0, q(r, a0, 2.42), q(r, a1, 2.42), q(r + 2.4, a1, 2.92), q(r + 2.4, a0, 2.92), GREY, [-.2, -.97, 0]);
  for (const a of [a0 + .3, a1 - .3]) { const [x, z] = at(r + 1.2, a); addBox(d, x - .06, x + .06, NORTH, NORTH + 2.7, z - .06, z + .06, GREY); }
}
for (const e of [...arc(BACK, J, N, false), side(N, 70, BACK, true)]) e.quad(b, 0, e.len, NORTH, NORTH + 1.2, 0, WHITE);
for (const [r, a, s] of [[75, 9, .9], [86, 13, 1.1], [75, 25, 1], [94, 12, 1.2], [99, 20, 1.1], [96, 7, 1]]) { const [x, z] = at(r, a); addBlob(d, { x, y: NORTH + s * .6, z, rx: s, ry: s * .8, rz: s, hex: 0x4f6b35 }); }
for (const [r, a] of [[78, -18], [78, -9], [99, -14], [99, -3]]) { const [x, z] = at(r, a); addBlob(d, { x, y: SOUTH + .8, z, rx: 1.1, ry: .9, rz: 1.1, hex: 0x4f6b35 }); }

// Building name on the terrace edge, drawn stroke by stroke. It runs north, left to right from the road.
const GLYPHS = [
  [[0, .95, .56, .95], [0, .5, .56, .5], [.16, .5, .16, .95], [.4, .5, .4, .95], [.78, .38, .78, 1], [.78, .7, .98, .7], [.2, .05, .2, .32], [.2, .05, .92, .05]],
  [[.12, .95, .86, .95], [.86, .5, .86, .95], [.34, .1, .34, .42], [.62, .1, .62, .42], [0, .1, 1, .1]],
  [[.5, 0, .5, 1]],
  [[.06, .95, .94, .95], [.5, 0, .5, .95]],
  [[.25, .97, 0, .45], [.25, .97, .5, .45], [.45, .72, .68, .72], [.68, .38, .68, 1], [.92, .34, .92, 1], [.2, .05, .2, .3], [.2, .05, .96, .05]],
  [[.06, .08, .06, .94], [.06, .94, .52, .94], [.06, .51, .52, .51], [.06, .08, .52, .08], [.58, .51, .85, .51], [.85, 0, .85, 1]],
];
const TALL = .95, widths = [1, 1, .45, .85, 1, 1].map(w => w * TALL), gap = .22;
let cursor = -(widths.reduce((s, w) => s + w + gap, -gap)) / 2;
GLYPHS.forEach((strokes, i) => {
  const a = -.5 + (cursor + widths[i] / 2) / 67.8 * 180 / Math.PI, [x, z] = at(67.8, a), c = Math.cos(rad(a)), s = Math.sin(rad(a));
  const p = (u, v) => [x + s * u, 8.65 + v, z - c * u];
  for (const [u0, v0, u1, v1] of strokes) {
    const [p0, q0, p1, q1] = [(u0 - .5) * widths[i], v0 * TALL, (u1 - .5) * widths[i], v1 * TALL], len = Math.hypot(p1 - p0, q1 - q0), k = .055 / len, nx = -(q1 - q0) * k, ny = (p1 - p0) * k;
    b.pushQuad(GLOW, p(p0 + nx, q0 + ny), p(p0 - nx, q0 - ny), p(p1 - nx, q1 - ny), p(p1 + nx, q1 + ny), 0x26333c, [c, 0, s]);
  }
  cursor += widths[i] + gap;
});

const stats = await exportLeveled(L, id);
stats.drawCalls = await joinLights();
stats.bytes = fs.statSync(`public/models/heroes/${id}.glb`).size;
console.log(JSON.stringify(stats));

/** Draw the lit panes together with the glass: one draw less. A 2 pixel texture says which panes light up. */
async function joinLights() {
  const file = `public/models/heroes/${id}.glb`, io = new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  const doc = await io.read(file), root = doc.getRoot(), node = key => root.listNodes().find(n => n.getName() === `${id}_${key}`);
  const glass = node('water'), glow = node('glow'), p = glass.getMesh().listPrimitives()[0], q = glow.getMesh().listPrimitives()[0], n = p.getAttribute('POSITION').getCount();
  const join = (a, c) => { const out = new a.constructor(a.length + c.length); out.set(a); out.set(c, a.length); return out; };
  for (const key of ['POSITION', 'NORMAL', 'COLOR_0']) p.getAttribute(key).setArray(join(p.getAttribute(key).getArray(), q.getAttribute(key).getArray()));
  // Glass, then lights, then the close-up glass, so that the far part still ends at standardCount.
  const a = [...p.getIndices().getArray()], c = [...q.getIndices().getArray()].map(i => i + n), k = glass.getExtras().standardCount ?? a.length;
  p.getIndices().setArray(new Uint16Array([...a.slice(0, k), ...c, ...a.slice(k)]));
  if (k < a.length) glass.setExtras({ ...glass.getExtras(), standardCount: k + c.length });
  const count = p.getAttribute('POSITION').getCount(), uv = new Float32Array(count * 2).map((_, i) => i % 2 ? .5 : i / 2 < n ? .25 : .75);
  p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
  const image = new PNG({ width: 2, height: 1 });
  image.data.set([0, 0, 0, 255, 255, 255, 255, 255]);
  const mat = p.getMaterial().setEmissiveFactor(q.getMaterial().getEmissiveFactor())
    .setEmissiveTexture(doc.createTexture('lights').setMimeType('image/png').setImage(PNG.sync.write(image, { colorType: 2 })));
  mat.getEmissiveTextureInfo().setMagFilter(9728).setMinFilter(9728);
  const old = [glow.getMesh(), q.getMaterial(), q, ...q.listAttributes(), q.getIndices()];
  glow.dispose(); for (const o of old) o.dispose();
  fs.writeFileSync(file, (await watermarkGlbBuffer(await io.writeBinary(doc), `models/heroes/${id}.glb`)).buffer);
  return root.listMeshes().length;
}

// Collision and the distant shape share sectors of the same rings.
const coll = [], far = [], walls = [], round = v => +v.toFixed(2);
function mass(r0, r1, a0, a1, low, h, hex, wall) {
  const t = steps(a0, a1, 12);
  for (let i = 1; i < t.length; i++) {
    const [a, c] = [t[i - 1], t[i]], mid = (a + c) / 2, pts = [at(r0, c), at(r0, a), at(r1, a), at(r1, c)].map(p => p.map(round));
    coll.push({ pts, h, ...(low > 0 ? { low } : {}) });
    const y = Math.max(low, -3), r = (r0 + r1) / 2, [x, z] = at(r, mid);
    far.push(['b', round(x), y, round(z), round(r1 - r0), round(h - y), round(2 * r * Math.tan(rad((c - a) / 2))), round(-rad(mid)), hex]); walls.push(wall);
  }
}
mass(70.8, BACK, S, N + 1, -3, F1, 0x8f979a, 10);
mass(71.4, BACK, S, J, F1, SOUTH, 0x8fa3ae, 2);
mass(70.4, BACK, J, N, F3 - .7, NORTH + 1.2, 0x9babb3, 2);
mass(76, BACK, 24, N - 1, F1, F3 - .7, 0x71828a, 2);

const read = f => JSON.parse(fs.readFileSync('public/' + f + '.json'));
const world = read('data/world-static'), catalog = read('data/landmarks-meta'), trees = read('data/landmark-tree-clear'), { origin } = read('chunks/manifest');
const ll = (x, z) => [+(origin.lat - z / origin.kz).toFixed(7), +(origin.lon + x / origin.kx).toFixed(7)];
const put = (list, value) => { const i = list.findIndex(a => a.id === value.id); list[i < 0 ? list.length : i] = value; };
// Trees of the hill behind and south of the building, where satellite images show woods. The game sets them on the terrain.
const treePts = [];
for (let k = 0; k < 900 && treePts.length < 60; k++) {
  const p = at(116 + rnd() * 50, -42 + rnd() * 84).map(round);
  if ((p[0] < -58 || p[1] > 42) && treePts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 5.5)) treePts.push([...p, round(7 + rnd() * 4), rnd() < .4 ? 'pine' : 'zelk']);
}
const glb = `models/heroes/${id}.glb`, radius = 80, [lat, lon] = ll(X, Z);
put(catalog.meta, { id, r: radius, far: true, near: 2000, pre: 300, ev: 600, approxDims: true, approxFacade: true, approxPosition: 1, emissiveNight: 1, glb, ry: 0, coll, yOff: 0, trees: 'zelk', treePts });
catalog.farShapes[id] = far; catalog.skyline.walls[id] = walls;
put(world.heroLandmarks, { id, name, gu: '경기 성남시', lat, lon, h: FRAME, exclusionRadius: radius, exclusionPoly: ring(65, 107, S - 1, N + 2).map(([x, z]) => ll(X + x, Z + z)), kr: 1, est: 1 });
world.landmarkDemY[id] = 100.3;
// The map has no building here, so the yard layer (public/props/block-yards.js) needs the outline to keep stalls and trees out.
fs.writeFileSync('public/props/landmark-lots-data.js', `// Written by scripts/gen-pangyo-it-center.mjs. World outlines [x, z, x, z, ...] that public/props/block-yards.js leaves empty.
// Pangyo IT Center, estimated from the road bend (OpenStreetMap contributors, ODbL) and Sentinel-2 images.
export const LANDMARK_LOTS = [
  ${JSON.stringify(ring(65, 107, S - 1, N + 2).flatMap(([x, z]) => [+(X + x).toFixed(1), +(Z + z).toFixed(1)])).replaceAll(',', ', ')},
];
`);
const label = '지방 랜드마크 ' + name, i = trees.circles.findIndex(a => a[3] === label);
trees.circles[i < 0 ? trees.circles.length : i] = [...ll(X - 18, Z - 11), 46, label];
fs.writeFileSync(`contributions/assets/${id}.json`, JSON.stringify({ id, kind: 'landmark', name: `${title} (판교IT센터)`, files: [glb],
  license: 'CC-BY-SA-4.0', attribution: 'KO-OP (yj-yu/koreaworld-rpg)', author: 'yj-yu', ownWork: true, noBrands: true, aiAssisted: true, origin: [lon, lat],
  notes: 'Original procedural exterior by scripts/gen-pangyo-it-center.mjs. Published address, storeys and floor area. Position from the bend of the mapped road (OpenStreetMap contributors, ODbL) and Copernicus Sentinel-2 images. Published renderings were viewed for the shape only. Outline, heights, rear walls, plant and lights are estimated.' }, null, 2) + '\n');
if (!read('i18n/en')[name]) { const f = 'public/i18n/en.json'; fs.writeFileSync(f, fs.readFileSync(f, 'utf8').trimEnd().slice(0, -1).trimEnd() + `,\n  ${JSON.stringify(name)}: ${JSON.stringify(title)}\n}\n`); }
for (const [f, data] of [['world-static', world], ['landmark-tree-clear', trees]]) fs.writeFileSync(`public/data/${f}.json`, JSON.stringify(data, null, 2) + '\n');
fs.writeFileSync('public/data/landmarks-meta.json', JSON.stringify(catalog, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v).replaceAll('"__NEG_ZERO__"', '-0'));
