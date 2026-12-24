#!/usr/bin/env node
// Patch the food carts of models/heroes/myeongdong-street.glb in place, without Blender. Runs once: a patched model is left alone.
//   The paving that people see lies .104 m over the terrain, the carts were fitted to the terrain: the wheels were sunk to the axle and an
//   11 cm slit (more on a slope) stayed open below the body, so a cart seemed to float on four black blocks.
//   1. Wheels stand on the paving. 2. The dark skirt round the body follows the slope and ends 6 cm over the paving, between the wheels
//   and the eye. 3. The fork plates, now behind the skirt, are gone. 4. Their triangles pay for an LPG cylinder on the work side.
//   Closed bodies on small castors with a skirt near the ground are an estimate from general knowledge: no photograph was compared. Korean LPG cylinders are
//   painted grey. The 10 kg size (0.3 m wide, about 0.7 m tall), its place and which carts show one are estimates.
//   scripts/blender/myeongdong_street.py has the same shapes for the next full export (cart, rubber, cylinder).
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { EXTMeshoptCompression, ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { heightAt } from '../bake-props.mjs';
import { watermarkFile } from '../watermark-assets.mjs';

export const PAVE = .104, GAP = .06, WHEEL = .093;
const FILE = 'public/models/heroes/myeongdong-street.glb';
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const layout = json('scripts/blender/myeongdong-layout.json'), { origin: O } = json('public/chunks/manifest.json');
const site = json('public/data/world-static.json').heroLandmarks.find(a => a.id === 'myeongdong-street');
const X = (site.lon - O.lon) * O.kx, Z = (O.lat - site.lat) * O.kz, Y = heightAt(X, Z);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(FILE), root = doc.getRoot();
const node = root.listNodes().find(n => n.getMesh()?.listPrimitives()[0].getMaterial().getName() === 'Night market');
const prim = node.getMesh().listPrimitives()[0], T = node.getTranslation(), S = node.getScale();
const attr = s => prim.getAttribute(s), P = attr('POSITION'), pos = Array.from(P.getArray()), nor = Array.from(attr('NORMAL').getArray());
const uvs = ['TEXCOORD_0', 'TEXCOORD_1'].map(s => Array.from(attr(s).getArray()));
let index = Array.from(prim.getIndices().getArray());
const world = i => [0, 1, 2].map(k => pos[i * 3 + k] * S[k] + T[k]);

const carts = layout.stalls.map(([x, z, yaw], id) => ({ id, x, z, c: Math.cos(yaw), s: Math.sin(yaw), y: heightAt(x, z) - Y }));
const cells = new Map();
for (const q of carts) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = [Math.round((q.x - X) / 3) + i, Math.round((q.z - Z) / 3) + j] + ''; cells.set(k, [...cells.get(k) || [], q]); }
// u along the counter, v toward the customer, h over the terrain in the middle of the cart
const local = p => {
  for (const q of cells.get([Math.round(p[0] / 3), Math.round(p[2] / 3)] + '') || []) {
    const dx = p[0] + X - q.x, dz = p[2] + Z - q.z, u = q.c * dx - q.s * dz, v = q.s * dx + q.c * dz;
    if (Math.abs(u) < 1.03 && Math.abs(v) < .53) return { q, u, v, h: p[1] - q.y };
  }
};
const slope = (q, u, v) => heightAt(q.x + q.c * u + q.s * v, q.z - q.s * u + q.c * v) - Y - q.y;
const near = (a, b, e = .012) => Math.abs(a - b) < e;
const lift = (i, y) => { pos[i * 3 + 1] = Math.round((y - T[1]) / S[1]); };

// flat swatches of the market atlas, pixel centres (scripts/blender/street_food.py)
const [base, glow] = [prim.getMaterial().getBaseColorTextureInfo(), prim.getMaterial().getEmissiveTextureInfo()].map(t => t.getExtension('KHR_texture_transform'));
const texel = (t, x, y) => [x, y].map((v, k) => Math.round((v / 1024 - t.getOffset()[k]) / t.getScale()[k] * 65535));
const swatch = i => { // which flat tile a vertex is painted with
  const [x, y] = [0, 1].map(k => (base.getOffset()[k] + uvs[0][i * 2 + k] / 65535 * base.getScale()[k]) * 1024);
  return y > 111 && y < 171 && x > 887 && x < 937 ? 'caster' : y > 644 && y < 687 && x > 112 && x < 155 ? 'rubber' : '';
};
const wheel = new Set(), plate = new Set();
let skirt = 0;
for (let i = 0; i < pos.length / 3; i++) {
  const p = world(i), at = local(p);
  if (!at || at.h > .5) continue;
  const { q, u, v, h } = at;
  if (near(Math.abs(u), 1.02, .02) && near(Math.abs(v), .51, .02) && near(h, .211, .02)) { lift(i, q.y + slope(q, u, v) + PAVE + GAP); skirt++; continue; }
  const uc = Math.sign(u) * .86, vc = Math.sign(v) * .4, sw = swatch(i);
  if (Math.abs(u - uc) > .14 || Math.abs(v - vc) > .07) continue;
  if (sw === 'caster') plate.add(i);
  else if (sw === 'rubber') { lift(i, p[1] + PAVE + WHEEL - .119); wheel.add(i); }
}
if (!plate.size) { console.log('myeongdong carts: already patched'); process.exit(); }
const kept = [];
for (let t = 0; t < index.length; t += 3) if (![0, 1, 2].every(k => plate.has(index[t + k]))) kept.push(index[t], index[t + 1], index[t + 2]);
const dropped = (index.length - kept.length) / 3;
if (skirt !== carts.length * 8 || dropped !== carts.length * 8) throw new Error('unexpected model ' + [skirt, dropped]);
index = kept;

// the cylinder takes its round shape from the brushed swatch: pale toward one side, dark on the other
const round = a => texel(base, 722, 429 + 63 * (.35 + .15 * (1 - Math.cos(a - .9)))), METAL = texel(base, 663, 665), SOFT = texel(glow, 772, 528);
const vert = (q, u, y, v, n, uv) => {
  const w = [q.x - X + q.c * u + q.s * v, q.y + y, q.z - Z - q.s * u + q.c * v], m = [q.c * n[0] + q.s * n[2], n[1], -q.s * n[0] + q.c * n[2]];
  pos.push(...w.map((a, k) => Math.round((a - T[k]) / S[k]))); nor.push(...m.map(a => Math.round(a * 127)));
  uvs[0].push(...uv); uvs[1].push(...SOFT);
  return pos.length / 3 - 1;
};
// LPG cylinder: 8 sides, a shoulder and the guard ring round the valve, open to the ground
const RINGS = [[.15, 0], [.15, .5], [.075, .6], [.075, .69]];
let bottles = 0;
for (const q of carts) {
  if (!layout.openCounters.includes(q.id) && q.id % 14) continue;
  const side = q.id % 2 ? 1 : -1, cu = side * .82, cv = -.76, y0 = slope(q, cu, cv) + PAVE - .01, N = 8;
  for (let r = 0; r < 3; r++) {
    const [ra, ya] = RINGS[r], [rb, yb] = RINGS[r + 1], ny = r === 1 ? .6 : 0, nh = r === 1 ? .8 : 1, row = [];
    for (let i = 0; i <= N; i++) {
      const a = i / N * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a), n = [s * nh, ny, c * nh], uv = r === 2 ? METAL : round(a);
      row.push([vert(q, cu + ra * s, y0 + ya, cv + ra * c, n, uv), vert(q, cu + rb * s, y0 + yb, cv + rb * c, n, uv)]);
    }
    for (let i = 0; i < N; i++) index.push(row[i][0], row[i + 1][0], row[i + 1][1], row[i][0], row[i + 1][1], row[i][1]);
  }
  bottles++;
}
if (pos.some(v => v < 0 || v > 65535)) throw new Error('outside the grid of the model');

// drop what no triangle uses, first use first (keeps the file small)
const map = new Map(), order = [];
index = index.map(i => { if (!map.has(i)) { map.set(i, order.length); order.push(i); } return map.get(i); });
const take = (a, n) => order.flatMap(i => a.slice(i * n, i * n + n));
P.setArray(new Uint16Array(take(pos, 3)));
attr('NORMAL').setArray(new Int8Array(take(nor, 3)));
uvs.forEach((a, k) => attr('TEXCOORD_' + k).setArray(new Uint16Array(take(a, 2))));
prim.getIndices().setArray(order.length > 65535 ? new Uint32Array(index) : new Uint16Array(index));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = await io.writeBinary(doc);
rmSync(FILE); // other checkouts may share the file by a hard link
writeFileSync(FILE, out);
const mark = watermarkFile(FILE);
console.log('myeongdong carts:', skirt, 'skirt corners,', wheel.size, 'wheel points,', dropped, 'hidden triangles out,', bottles, 'cylinders,', index.length / 3, 'triangles,', out.length, 'bytes, mark', mark.zScore ?? mark.result?.zScore);
