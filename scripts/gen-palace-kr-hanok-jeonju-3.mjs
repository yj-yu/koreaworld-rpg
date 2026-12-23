// Jeonju Hanok Village, block 3: the two mapped tile-roofed houses on the wooded slope of Omokdae hill.
// Plans (13.5 x 6 m and 10.5 x 5.5 m), places and bearings are the mapped outlines. The form follows the urban hanok of the
// village, mostly built from the 1930s on: a single row of rooms, half-gabled tile roof, glazed sliding doors before the
// porch floor, lime plaster between dark posts, and a brick and stone fire wall. Bays, heights, yard and jars are estimates.
// y = 0 is the ground at the pivot, as in the sister blocks; the floors lie 1.6 and 9.8 m lower.
import fs from 'node:fs';
import { MeshoptEncoder } from 'meshoptimizer';
import { BOTH, addBox, addPolyFrustum, addQuad, addStrut, bar, column, finishModel, hexToLinear, jitter, latticeDoors, panel, shade, startModel, steps, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const b = startModel(1930), id = 'palace-kr-hanok-jeonju-3', OUT = `${process.env.HERO_OUT || 'public/models/heroes'}/${id}.glb`;
const POST = 0x5d4231, POST2 = 0x6d5039, LIME = 0xc9c2b2, STONE = 0x8f887b, BRICK = 0x84503d, GLASS = 0x5a6f74, FLOOR = 0x7a5636, RIDGE = 0x4a4f55;
const slab = (x0, x1, y0, y1, z0, z1, hex) => addBox(b, x0, x1, y0, y1, z0, z1, hex, 0, { bottom: true });
const field = (f, u0, u1, y0, y1, w, h) => { panel(b, f, u0, u1, y0, y1, .01, shade(STONE, .55)); const m = Math.max(1, Math.round((y1 - y0) / h)), n = Math.max(1, Math.round((u1 - u0) / w)), H = (y1 - y0) / m, W = (u1 - u0) / n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? W * .4 : 0; panel(b, f, u0 + i * W + (i ? o : 0) + .02, u0 + (i + 1) * W + (i < n - 1 ? o : 0) - .02, y0 + j * H + .018, y0 + (j + 1) * H - .018, .035, jitter(b, STONE, .2)); } };

// One house in its own frame: floor at y = 0, front +Z. bays: g glazed porch, d papered doors, w plaster with a window.
function house({ X, Z, deep, bays, hip, wall = 2.55, rise = 2.35, stairAt }) {
  const n = bays.length, w = 2 * (X - .75) / n, U = n * w / 2, D = Z - .75, top = .42 + wall, F = wallFrame('front', D), B = wallFrame('back', D), L = wallFrame('left', U), R = wallFrame('right', U);
  // Terrace wall down the slope, capping stones and the raised floor.
  addBox(b, -X, X, -deep, 0, -Z, Z, shade(STONE, .7)); for (const [f, l] of [[wallFrame('front', Z), X], [wallFrame('left', X), Z], [wallFrame('right', X), Z]]) field(f, -l, l, -deep, -.16, .85, .42); slab(-X - .06, X + .06, -.16, .02, -Z - .06, Z + .06, 0x9d968a); addBox(b, -U, U, 0, top, -D + .02, D - .02, LIME);
  // Posts on footstones, beams and head rail.
  for (let i = 0; i <= n; i++) for (const s of BOTH) { const x = -U + i * w; addPolyFrustum(b, { cx: x, cz: s * D, y0: 0, y1: .2, r0: .25, r1: .19, sides: 6, hex: STONE }); addBox(b, x - .1, x + .1, .18, top + .1, s * D - .1, s * D + .1, i % 2 ? POST : POST2); }
  for (const [f, l] of [[F, U], [B, U], [L, D], [R, D]]) { bar(b, f, -l, l, top - .2, top + .1, 0, .13, POST); bar(b, f, -l, l, .3, .46, 0, .12, POST); panel(b, f, -l, l, .02, .3, .02, shade(STONE, .5)); }
  bays.forEach((k, i) => { const u0 = -U + i * w + .1, u1 = u0 + w - .2, m = (u0 + u1) / 2;
    if (k === 'g') { const c = 4, q = (u1 - u0) / c; bar(b, F, u0, u1, .46, .8, .02, .06, POST2); for (let j = 0; j < c; j++) { panel(b, F, u0 + j * q + .03, u0 + (j + 1) * q - .03, .84, 2.3, .03 + j % 2 * .02, jitter(b, GLASS, .14)); for (const u of [u0 + j * q, u0 + (j + 1) * q - .05]) bar(b, F, u, u + .05, .8, 2.34, .03, .085, POST); bar(b, F, u0 + j * q, u0 + (j + 1) * q, 1.5, 1.55, .05, .08, POST); } bar(b, F, u0, u1, 2.3, 2.38, .02, .1, POST); for (let j = 0; j < 6; j++) panel(b, F, u0 + j * (u1 - u0) / 6 + .02, u0 + (j + 1) * (u1 - u0) / 6 - .02, 2.4, top - .22, .03, 0xb3a98f); }
    if (k === 'd') { latticeDoors(b, F, u0 + .12, u1 - .12, .5, 2.3, { leaves: 2, solid: .25, vert: 4, horiz: 6, frame: POST2, lat: POST, lit: false, d: .02 }); bar(b, F, u0 + .02, u1 - .02, 2.3, 2.4, .02, .1, POST); }
    if (k === 'w') { bar(b, F, m - .62, m + .62, 1.12, 2.02, .01, .07, POST); latticeDoors(b, F, m - .55, m + .55, 1.18, 1.96, { leaves: 2, solid: 0, vert: 3, horiz: 4, frame: POST2, lat: POST, lit: false, d: .07 }); field(F, u0, u1, .46, 1, .42, .27); }
    // Back: fire wall of stone courses below brick, with a high window.
    field(B, -u1, -u0, .46, 1.12, .5, .33); for (let j = 0; j < 4; j++) panel(b, B, -u1, -u0, 1.14 + j * .1, 1.225 + j * .1, .03, jitter(b, BRICK, .14)); bar(b, B, -u1, -u0, 1.64, 1.72, .01, .06, 0xa39c8f); if (i % 2 === 0) { bar(b, B, -m - .5, -m + .5, 1.84, 2.5, .01, .07, POST); for (const v of BOTH) panel(b, B, -m + v * .24 - .2, -m + v * .24 + .2, 1.9, 2.44, .075, GLASS); } });
  for (const f of [L, R]) { bar(b, f, -.08, .08, .4, top, .01, .12, POST2); for (const s of BOTH) { field(f, s > 0 ? .1 : -D + .1, s > 0 ? D - .1 : -.1, .46, 1.12, .5, .33); for (let j = 0; j < 4; j++) panel(b, f, s > 0 ? .1 : -D + .1, s > 0 ? D - .1 : -.1, 1.14 + j * .1, 1.225 + j * .1, .03, jitter(b, BRICK, .14)); } bar(b, f, -D, D, 1.56, 1.64, .01, .06, 0xa39c8f); }
  // Timber porch floor along the front, set on short posts, with shoe stones.
  slab(-U + .15, U - .15, .3, .4, D + .02, Z - .12, FLOOR); for (let i = 0; i <= 2 * n; i++) { const x = -U + .3 + i * (2 * U - .6) / (2 * n); addBox(b, x - .05, x + .05, 0, .3, Z - .26, Z - .16, POST); }
  // Roof: the kit's tile rolls with dark stacked ridges, as the village houses have.
  tiledRoof(b, { X: X + .35, Z: Z + .35, eave: top + .12, ridge: top + rise, gx: X - Z * hip, zg: Z * .42, lift: .3, sag: .3, pitch: .78, seg: 3, thick: .12, rollR: .085, ridgeH: .34, ridgeW: .3, lime: false, gable: LIME, ends: true, rafters: { step: 1.5, r: .055, hex: POST2, tip: 0xa89c84, flying: false, inset: 1 } });
  { const y = top + rise + .1; for (const s of BOTH) bar(b, wallFrame(s > 0 ? 'front' : 'back', .15), -(X - Z * hip), X - Z * hip, y, y + .16, 0, .025, hexToLinear(RIDGE)); }
  // Chimney, gas lamp and stair to the terrace.
  addBox(b, U - 1.3, U - .75, 0, 2.2, -Z + .06, -Z + .56, BRICK); for (let j = 0; j < 7; j++) slab(U - 1.32, U - .73, .3 + j * .28, .33 + j * .28, -Z + .04, -Z + .58, 0xa39c8f); slab(U - 1.4, U - .65, 2.2, 2.3, -Z - .02, -Z + .64, 0x4a4f55);
  if (stairAt) steps(b, { w: 1.5, n: 5, tread: .3, hex: STONE, cheek: true, ...stairAt });
}
const jar = (x, z, r) => { addPolyFrustum(b, { cx: x, cz: z, y0: .02, y1: r * 1.1, r0: r * .6, r1: r, sides: 10, hex: 0x4d3a2f, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: r * 1.1, y1: r * 2, r0: r, r1: r * .72, sides: 10, hex: 0x57432f, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: r * 2, y1: r * 2.25, r0: r * .85, r1: r * .2, sides: 10, hex: 0x42332b }); };

// Turn and lift the parts added since a mark into the mapped place.
const mark = () => b.buckets.map(k => k.pos.length), place = (from, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); b.buckets.forEach((k, j) => { for (let i = from[j]; i < k.pos.length; i += 3) { const [px, py, pz] = [k.pos[i], k.pos[i + 1], k.pos[i + 2]], [nx, ny, nz] = [k.norm[i], k.norm[i + 1], k.norm[i + 2]]; k.pos[i] = x + px * c + pz * s; k.pos[i + 1] = y + py; k.pos[i + 2] = z - px * s + pz * c; k.norm[i] = nx * c + nz * s; k.norm[i + 1] = ny; k.norm[i + 2] = -nx * s + nz * c; } }); };
let m = mark(); house({ X: 6.75, Z: 3, deep: 3.7, bays: ['w', 'g', 'g', 'd', 'd'], hip: .75, stairAt: { u: 1.2, edge: 6.75, y0: -1.25, y1: 0, dir: 'x+', base: -3 } });
for (const [x, z, r] of [[-6.1, -2.35, .34], [-6.2, -1.5, .3], [-6.25, 1.9, .27], [-5.5, -2.55, .26]]) jar(x, z, r); place(m, 15.41, -1.55, 19.99, -.3435);
m = mark(); house({ X: 5.25, Z: 2.75, deep: 3.6, bays: ['g', 'g', 'd', 'w'], hip: .8, wall: 2.45, rise: 2.15, stairAt: { u: -1.2, edge: -5.25, y0: -1.3, y1: 0, dir: 'x-', base: -3 } });
for (const [x, z, r] of [[4.75, -2.1, .3], [4.8, -1.35, .26]]) jar(x, z, r); place(m, 19.91, -9.75, 50.49, -.4903);
const stats = await finishModel(b, id, { fine: .5, quantum: .002 });

// The sister blocks store their buffers with meshopt compression and the village checks read them that way.
// Encode every view as it is: the order of the indices (thin parts last) has to stay.
{ await MeshoptEncoder.ready; const buf = fs.readFileSync(OUT), jl = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jl)), bin = buf.subarray(28 + jl), parts = []; let off = 0; const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, views = [], raw = []; let plain = 0;
  for (const a of json.accessors) { const v = json.bufferViews[a.bufferView], src = v.byteStride ?? size[a.componentType] * comps[a.type], at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), index = a.type === 'SCALAR', tint = !index && a.componentType === 5121;
    let stride = index ? size[a.componentType] : Math.ceil(size[a.componentType] * comps[a.type] / 4) * 4; if (tint) stride = 4; const data = new Uint8Array(a.count * stride); for (let i = 0; i < a.count; i++) { data.set(bin.subarray(at + i * src, at + i * src + size[a.componentType] * comps[a.type]), i * stride); if (tint) data[i * 4 + 3] = 255; }
    if (tint) { a.type = 'VEC4'; delete a.min; delete a.max; } const mode = index ? 'INDICES' : 'ATTRIBUTES', enc = MeshoptEncoder.encodeGltfBuffer(data, a.count, stride, mode); while (off % 4) { parts.push(Buffer.alloc(1)); off++; }
    views.push({ buffer: 1, byteOffset: plain, byteLength: data.length, ...(index ? {} : { byteStride: stride }), ...(v.target ? { target: v.target } : {}), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: off, byteLength: enc.length, byteStride: stride, mode, count: a.count } } }); plain += Math.ceil(data.length / 4) * 4; parts.push(Buffer.from(enc)); off += enc.length; a.bufferView = views.length - 1; a.byteOffset = 0; raw.push(data); }
  while (off % 4) { parts.push(Buffer.alloc(1)); off++; } json.bufferViews = views; json.buffers = [{ byteLength: off }, { byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...new Set([...(json[k] ?? []), 'EXT_meshopt_compression'])]; let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const head = Buffer.alloc(20), mid = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + off, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); mid.writeUInt32LE(off, 0); mid.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(OUT, Buffer.concat([head, js, mid, ...parts])); console.log(id, 'packed', markHeritageGlb(id, OUT), 'bytes', stats.triangles, 'tris'); }
