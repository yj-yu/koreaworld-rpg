// After gen_streets.py and meshopt, before watermarking. Keep the cut-outs
// and x/z coordinates. Rebuild the walking surface against the current
// terrain and raise or lower the furniture standing on it by the same step. The four Blender exports use the same plaza_kit PNG.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Format, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRTextureTransform } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { heightAt } from '../bake-props.mjs';
import { buildGlbBuffer } from '../lib/glb-watermark.mjs';

const root = path.resolve(import.meta.dirname, '../../public');
const read = file => JSON.parse(fs.readFileSync(path.join(root, file)));
const { origin } = read('chunks/manifest.json');
const { heroLandmarks } = read('data/world-static.json');
const dir = path.join(root, 'models/heroes');
const uri = 'tex/plaza-granite.png', atlas = path.join(dir, uri);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

// glTF has one binary chunk. Keep EXT_meshopt_compression's fallback virtual.
async function encode(doc) {
  const { json, resources } = await io.writeJSON(doc, { format: Format.GLTF });
  const main = json.buffers.findIndex(b => resources[b.uri]);
  assert.equal(json.images[0].uri, uri);
  assert.equal(json.buffers.length, 2);
  assert.ok(main >= 0);
  const bin = resources[json.buffers[main].uri];
  delete json.buffers[main].uri;
  if (main === 1) {
    json.buffers.reverse();
    for (const view of json.bufferViews) {
      view.buffer = 1 - view.buffer;
      const ext = view.extensions?.EXT_meshopt_compression;
      if (ext) ext.buffer = 1 - ext.buffer;
    }
  }
  return buildGlbBuffer(json, bin);
}

// A 4 m paving triangle can bridge a crease in the 10 m terrain grid
// even with all three corners exactly on grade. Subdivide only where needed.
function fitDeck(prim, m, ox, oy, oz) {
  const pos = prim.getAttribute('POSITION'), norm = prim.getAttribute('NORMAL');
  const color = prim.getAttribute('COLOR_0'), idx = prim.getIndices();
  assert.ok(pos.getArray() instanceof Uint16Array && !pos.getNormalized());
  const points = [], indices = [];
  function vertex(u, v) {
    const x = ox + m[12] + m[0] * u, z = oz + m[14] + m[10] * v;
    const h = heightAt(x, z), y = Math.round((h + .09 - oy - m[13]) / m[5]);
    assert.ok(y >= 0 && y <= 65535, 'paving outside quantized height range');
    return { u, v, x, z, h, y };
  }
  for (let i = 0; i < pos.getCount(); i++) {
    const [u, , v] = pos.getElement(i, []);
    points.push(vertex(u, v));
  }
  // Weld coincident endpoints before subdividing. Blender can emit
  // duplicate vertices along material seams.
  const grid = new Map(points.map((p, i) => [p.u * 65536 + p.v, i]));
  const canonical = points.map(p => grid.get(p.u * 65536 + p.v));
  let faces = Array.from(idx.getArray(), i => canonical[i]);
  const edge = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b);
  const midpoint = (a, b) => vertex(Math.round((points[a].u + points[b].u) / 2),
    Math.round((points[a].v + points[b].v) / 2));
  const steep = (a, b) => Math.abs(midpoint(a, b).h - (points[a].h + points[b].h) / 2) > .025;
  // Mark the edges that bridge a crease, splitting all three when two
  // need cuts to avoid long slivers. Then split *both*
  // incident faces, including the flat neighbour. Independent cuts left
  // open T junctions visible as bright lines when moving across a plaza.
  for (let level = 0; level < 4; level++) {
    const cuts = new Map();
    function mark(a, b) {
      const m = midpoint(a, b), key = m.u * 65536 + m.v;
      if (!grid.has(key)) grid.set(key, points.push(m) - 1);
      const i = grid.get(key);
      if (i !== a && i !== b) cuts.set(edge(a, b), i);
    }
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i], b = faces[i + 1], c = faces[i + 2];
      const ab = steep(a, b), bc = steep(b, c), ca = steep(c, a);
      if (ab || (bc && ca)) mark(a, b);
      if (bc || (ca && ab)) mark(b, c);
      if (ca || (ab && bc)) mark(c, a);
    }
    if (!cuts.size) break;
    const next = [];
    function refine(a, b, c) {
      const ab = cuts.get(edge(a, b)), bc = cuts.get(edge(b, c)), ca = cuts.get(edge(c, a));
      if (ab == null && bc == null && ca == null) return next.push(a, b, c);
      if (ab != null && bc != null && ca != null) return next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      if (ab == null || ca != null) return refine(b, c, a);
      next.push(a, ab, c);
      if (bc == null) next.push(ab, b, c);
      else next.push(ab, b, bc, ab, bc, c);
    }
    for (let i = 0; i < faces.length; i += 3) refine(faces[i], faces[i + 1], faces[i + 2]);
    faces = next;
  }
  // Some narrow strips collapse or reverse at the original 14-bit
  // precision. Only emit upward facing triangles and referenced vertices.
  const compact = new Map();
  function emit(i) {
    if (!compact.has(i)) compact.set(i, compact.size);
    indices.push(compact.get(i));
  }
  for (let j = 0; j < faces.length; j += 3) {
    const i = faces[j], k = faces[j + 1], l = faces[j + 2];
    const a = points[i], b = points[k], c = points[l];
    const area = (c.u - a.u) * (b.v - a.v) - (c.v - a.v) * (b.u - a.u);
    if (!area) continue;
    emit(i);
    emit(area > 0 ? k : l);
    emit(area > 0 ? l : k);
  }
  const used = Array.from(compact.keys(), i => points[i]);
  points.length = 0;
  for (const p of used) points.push(p);
  assert.ok(points.length < 65536, 'paving subdivision budget');
  idx.setArray(new Uint16Array(indices));
  // The Blender recipe uses one granite tint per deck. Keep the tint
  // and derive normals from the new terrain, including at shared edges.
  const tint = color.getElement(0, []);
  for (let i = 1; i < color.getCount(); i++) assert.deepEqual(color.getElement(i, []), tint);
  for (const attr of [pos, norm, color]) {
    const ArrayType = attr.getArray().constructor;
    attr.setArray(new ArrayType(points.length * attr.getElementSize()));
  }
  const coords = new Float64Array(points.length * 2);
  points.forEach(({ u, v, x, z, y }, i) => {
    const nx = heightAt(x - .5, z) - heightAt(x + .5, z);
    const nz = heightAt(x, z - .5) - heightAt(x, z + .5);
    const len = Math.hypot(nx, 1, nz);
    norm.setElement(i, [nx / len, 1 / len, nz / len]);
    color.setElement(i, tint);
    pos.setElement(i, [u, y, v]);
    coords[2 * i] = x / 4.8;
    coords[2 * i + 1] = z / 4.8;
  });
  return coords;
}

// How far the ground has moved under the deck, at any point on it.
function groundStep(prim, m, ox, oy, oz) {
  const pos = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray(), cells = new Map();
  const P = Array.from({ length: pos.getCount() }, (_, i) => {
    const [u, v, w] = pos.getElement(i, []);
    return [ox + m[12] + m[0] * u, oy + m[13] + m[5] * v, oz + m[14] + m[10] * w];
  });
  for (let i = 0; i < idx.length; i += 3) {
    const t = [P[idx[i]], P[idx[i + 1]], P[idx[i + 2]]], xs = t.map(p => p[0] / 8), zs = t.map(p => p[2] / 8);
    for (let a = Math.floor(Math.min(...xs)); a <= Math.max(...xs); a++)
      for (let b = Math.floor(Math.min(...zs)); b <= Math.max(...zs); b++) {
        const key = a + ',' + b;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(t);
      }
  }
  return (x, z) => {
    for (const [a, b, c] of cells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {
      const det = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / det;
      const t = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / det;
      if (s > -.01 && t > -.01 && s + t < 1.01) return heightAt(x, z) + .09 - (s * a[1] + t * b[1] + (1 - s - t) * c[1]);
    }
    // Planters and kerbs can stand in a cut-out. Take the nearest corner.
    let best = Infinity, at;
    for (const p of P) { const d = (p[0] - x) ** 2 + (p[2] - z) ** 2; if (d < best) { best = d; at = p; } }
    return heightAt(at[0], at[2]) + .09 - at[1];
  };
}

// Move lamps, benches and kerbs up or down with the ground below them.
// The terrain grid is 10 m wide, so a bench keeps its shape.
function settle(doc, deck, step, ox, oz) {
  let least = Infinity, most = -Infinity;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
    if (prim === deck) continue;
    const m = node.getWorldMatrix(), pos = prim.getAttribute('POSITION'), n = pos.getCount();
    assert.ok([1, 2, 4, 6, 8, 9].every(i => m[i] === 0) && node.getMesh().listPrimitives().length === 1);
    const at = Array.from({ length: n }, (_, i) => pos.getElement(i, []));
    const ys = at.map(([u, v, w]) => {
      const d = step(ox + m[12] + m[0] * u, oz + m[14] + m[10] * w);
      least = Math.min(least, d); most = Math.max(most, d);
      return m[13] + m[5] * v + d;
    });
    // The pieces can now reach past the old quantized range. Fit a new one.
    const lo = ys.reduce((a, b) => Math.min(a, b)), hi = ys.reduce((a, b) => Math.max(a, b));
    const unit = (hi - lo) / at.reduce((a, p) => Math.max(a, p[1]), 0);
    const [sx, sy, sz] = node.getScale(), [tx, ty, tz] = node.getTranslation();
    const outer = m[5] / sy, base = m[13] - outer * ty, whole = !pos.getNormalized();
    at.forEach(([u, , w], i) => { const y = (ys[i] - lo) / unit; pos.setElement(i, [u, whole ? Math.round(y) : y, w]); });
    node.setScale([sx, unit / outer, sz]).setTranslation([tx, (lo - base) / outer, tz]);
  }
  console.log('  furniture moved by', least.toFixed(2), 'to', most.toFixed(2), 'm');
}

const out = new Map();
let png = fs.existsSync(atlas) ? fs.readFileSync(atlas) : null;
for (const site of ['coex', 'ddp', 'lotte-mall', 'seoul-station']) {
  const id = site + '-street', file = path.join(dir, id + '.glb');
  const { lon, lat } = heroLandmarks.find(e => e.id === id);
  const ox = (lon - origin.lon) * origin.kx, oz = (origin.lat - lat) * origin.kz;
  const oy = heightAt(ox, oz);
  const doc = await io.read(file);
  const nodes = doc.getRoot().listNodes().filter(n =>
    n.getMesh()?.listPrimitives().some(p => p.getMaterial().getName() === 'Street_Pave'));
  assert.equal(nodes.length, 1);
  const [node] = nodes, [prim] = node.getMesh().listPrimitives();
  assert.equal(node.getMesh().listPrimitives().length, 1);
  const mat = prim.getMaterial(), tex = mat.getBaseColorTexture();
  const m = node.getWorldMatrix();
  assert.ok([1, 2, 4, 6, 8, 9].every(i => m[i] === 0));
  // Already fitted and watermarked meshes must survive repeated builds
  // byte for byte. Allow for 14-bit positions and the geometry watermark.
  if (tex.getURI() === uri && prim.getAttribute('TEXCOORD_0')) {
    const pos = prim.getAttribute('POSITION');
    let current = true;
    for (let i = 0; i < pos.getCount(); i++) {
      const [u, v, w] = pos.getElement(i, []);
      const y = heightAt(ox + m[12] + m[0] * u, oz + m[14] + m[10] * w);
      if (Math.abs(oy + m[13] + m[5] * v - y - .09) > .032) { current = false; break; }
    }
    if (current) continue;
  }
  const image = Buffer.from(tex.getImage());
  png ??= image;
  assert.ok(image.equals(png), id + ': unexpected paving texture');
  tex.setURI(uri);

  // These meshes have unrotated, nested quantization transforms. Evaluate the
  // full transform first. glTF's V is flipped from Blender's -z / 4.8.
  settle(doc, prim, groundStep(prim, m, ox, oy, oz), ox, oz);
  const coords = fitDeck(prim, m, ox, oy, oz);
  // Subtract an integer number of repeats so the joints keep their world phase.
  const start = [Infinity, Infinity];
  coords.forEach((c, i) => { start[i % 2] = Math.min(start[i % 2], Math.floor(c)); });
  const uv = Uint16Array.from(coords, (c, i) => {
    const t = (c - start[i % 2]) / 128;
    assert.ok(t >= 0 && t <= 1);
    return Math.round(t * 65535);
  });
  const attr = prim.getAttribute('TEXCOORD_0') ?? doc.createAccessor().setBuffer(prim.getAttribute('POSITION').getBuffer());
  prim.setAttribute('TEXCOORD_0', attr.setType('VEC2').setArray(uv).setNormalized(true));
  const transform = doc.createExtension(KHRTextureTransform).createTransform().setScale([128, 128]);
  mat.getBaseColorTextureInfo().setExtension('KHR_texture_transform', transform);
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  out.set(file, await encode(doc));
}
if (out.size && process.argv.includes('--write')) {
  fs.writeFileSync(atlas, png);
  for (const [file, bytes] of out) fs.writeFileSync(file, bytes);
}
for (const [file, bytes] of out) console.log(path.basename(file), bytes.length);
