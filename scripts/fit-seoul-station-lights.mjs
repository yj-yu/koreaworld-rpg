// Fit both station forecourts after gwanghwamun/fit-plaza-paving.mjs.
// Keep the original meshopt coordinate grid, atlas and three materials.
// See blender/station_seoul.md for reference images and assumptions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { stationApron } from './lib/station-apron.mjs';
import { heightAt } from './bake-props.mjs';
import { encodeStreet } from './lib/street-glb.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

const id = 'models/heroes/seoul-station-street.glb', file = 'public/' + id;
const { heroLandmarks } = JSON.parse(fs.readFileSync('public/data/world-static.json'));
function anchor(id) {
  const { lat, lon } = heroLandmarks.find(lm => lm.id === id);
  const x = (lon - origin.lon) * origin.kx, z = (origin.lat - lat) * origin.kz;
  return [x, heightAt(x, z), z];
}
const hub = anchor('seoul-station'), plaza = anchor('seoul-station-street');
const column = 49.18, row = [-32.5, -21.8, -7.8, 7.8, 21.8];
// Four modern grid lights in front of the historic station and one now inside it.
const remove = [[31.18, -16.12], ...[-34.11, -16.12, 1.88, 19.89].map(z => [column, z])];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const doc = await io.read(file);

// Linear RGB bytes. Join the branches to the stem, then seat each opal
// shade between a metal socket and a rain cap. No individual point lights.
function lantern(add, glass) {
  const iron = [6, 11, 16], rim = [21, 26, 29], brass = [66, 46, 24];
  if (!glass) {
    add(6, [[-.09, .235, iron], [.10, .235, rim], [.17, .155, iron],
      [.80, .134, iron], [.87, .154, brass], [1.03, .083, iron],
      [2.91, .056, rim], [3.02, .092, brass], [3.14, .071, iron], [3.78, .054, iron]]);
  }
  for (const side of [-1, 0, 1]) {
    const z = side * .55, y = side ? 3.32 : 3.78;
    if (glass) {
      add(6, [[y, .103, [225, 149, 73], z], [y + .36, .205, [255, 232, 187], z]]);
    } else {
      if (side) add(4, [[2.96, .065, iron], [3.10, .061, rim, z * .74], [3.23, .055, iron, z]]);
      add(6, [[y - .105, .062, iron, z], [y, .126, brass, z]]);
      add(6, [[y + .36, .226, iron, z], [y + .415, .225, rim, z], [y + .53, 0, iron, z]]);
    }
  }
}

function fit(prim, matrix, glass) {
  const historic = prim.getExtras().stationLamps === 1;
  const replace = historic ? row.map(z => [column, z]) : remove;
  assert.ok([1, 2, 4, 6, 8, 9].every(i => matrix[i] === 0));
  const base = hub.map((v, i) => plaza[i] + matrix[i + 12] - v);
  const step = hub.map((_, i) => matrix[5 * i]);
  const attrs = ['POSITION', 'NORMAL', 'COLOR_0'].map(k => prim.getAttribute(k));
  const [pos, normal, color] = attrs, idx = prim.getIndices();
  assert.deepEqual(prim.listSemantics().sort(), ['COLOR_0', 'NORMAL', 'POSITION']);
  assert.ok(pos.getArray() instanceof Uint16Array && !pos.getNormalized());
  assert.ok(normal.getArray() instanceof Int8Array && normal.getNormalized());
  assert.ok(color.getArray() instanceof Uint8Array && color.getNormalized());
  assert.ok(idx.getArray() instanceof Uint16Array);
  const newPos = [], newNorm = [], newCol = [], newIdx = [], map = [];
  const arrays = [newPos, newNorm, newCol, newIdx];
  const cut = replace.map(() => 0);
  for (let k = 0; k < pos.getCount(); k++) {
    const [x, , z] = pos.getElement(k, []).map((v, i) => v * step[i] + base[i]);
    const j = replace.findIndex(([a, b]) => Math.abs(x - a) < .82 && Math.abs(z - b) < (historic ? .82 : .3));
    if (j >= 0) { cut[j]++; map.push(-1); continue; }
    map.push(newPos.length / 3);
    attrs.forEach((attr, i) => {
      const n = attr.getElementSize();
      arrays[i].push(...attr.getArray().subarray(k * n, (k + 1) * n));
    });
  }
  // Fail on a changed source rather than trimming the wrong objects.
  const expected = historic ? (glass ? 36 : 159) : (glass ? 20 : 92);
  assert.deepEqual(cut, replace.map(() => expected), 'Unexpected lamp geometry');
  const index = idx.getArray();
  for (let i = 0; i < index.length; i += 3) {
    const tri = [map[index[i]], map[index[i + 1]], map[index[i + 2]]];
    if (tri.every(v => v < 0)) continue;
    assert.ok(tri.every(v => v >= 0));
    newIdx.push(...tri);
  }
  for (const z of row) {
    const y = heightAt(hub[0] + column, hub[2] + z) - hub[1] + .09;
    function sweep(sides, profile) {
      let prev;
      for (const [h, radius, tint, dz = 0] of profile) {
        const start = newPos.length / 3;
        for (let i = 0; i < (radius ? sides : 1); i++) {
          const t = i * Math.PI * 2 / sides, c = Math.cos(t), s = Math.sin(t);
          [column + radius * c, y + h, z + dz + radius * s].forEach((v, k) => {
            const raw = Math.round((v - base[k]) / step[k]);
            assert.ok(raw >= 0 && raw <= 65535);
            newPos.push(raw);
          });
          newNorm.push(...(radius ? [Math.round(127 * c), 0, Math.round(127 * s)] : [0, 127, 0]));
          newCol.push(...tint, 255);
        }
        if (prev !== undefined) {
          for (let i = 0; i < sides; i++) {
            const j = (i + 1) % sides;
            if (radius) newIdx.push(prev + i, start + i, start + j, prev + i, start + j, prev + j);
            else newIdx.push(prev + i, start, prev + j);
          }
        }
        prev = start;
      }
    }
    lantern(sweep, glass);
  }
  assert.ok(newPos.length / 3 <= 65535);
  [...attrs, idx].forEach((a, i) => a.setArray(a.getArray().constructor.from(arrays[i])));
  if (glass) prim.getMaterial().setEmissiveFactor([1, .59, .23]);
}

// Preserve all edges, granite phase, baked spill and detail. Only move the
// vertical coordinates, then match the normals used in fit-plaza-paving.
function reseat(prim, m) {
  const pos = prim.getAttribute('POSITION'), norm = prim.getAttribute('NORMAL');
  assert.ok(pos.getArray() instanceof Uint16Array && !pos.getNormalized());
  let changed = false;
  for (let i = 0; i < pos.getCount(); i++) {
    const [u, v, w] = pos.getElement(i, []);
    const x = plaza[0] + m[12] + m[0] * u, z = plaza[2] + m[14] + m[10] * w;
    if (x < -560.5 || x > -509.5 || z < 1129.5 || z > 1200.5) continue;
    const y = Math.round((heightAt(x, z) + .09 - plaza[1] - m[13]) / m[5]);
    // Mesh quantisation may move a signed vertex by one step.
    if (Math.abs(v - y) <= 1) continue;
    assert.ok(y >= 0 && y < 65536);
    pos.setElement(i, [u, y, w]);
    const dx = heightAt(x - .5, z) - heightAt(x + .5, z);
    const dz = heightAt(x, z - .5) - heightAt(x, z + .5);
    const n = Math.hypot(dx, 1, dz);
    norm.setElement(i, [dx / n, 1 / n, dz / n]);
    changed = true;
  }
  return changed;
}

// Paving stops at the lip of the historic canopy. Fade contact shadow across
// the existing edge vertices rather than placing another plane over the steps.
// A small UV1 map adds warm light in the evening. UV0 keeps its granite phase.
function bounce(p, matrix) {
  const mat = p.getMaterial(), pos = p.getAttribute('POSITION'), color = p.getAttribute('COLOR_0');
  assert.equal(mat.getBaseColorTexture()?.getURI(), 'tex/plaza-granite.png');
  assert.ok(!mat.getEmissiveTexture() && !p.getAttribute('TEXCOORD_1'));
  const clamp = v => Math.max(0, Math.min(1, v));
  const width = 64, height = 128, x0 = 30, z0 = -41, meter = .5625;
  const uv = new Uint16Array(2 * pos.getCount());
  for (let i = 0; i < pos.getCount(); i++) {
    const [u, , w] = pos.getElement(i, []);
    const x = plaza[0] + matrix[12] + matrix[0] * u - hub[0];
    const z = plaza[2] + matrix[14] + matrix[10] * w - hub[2];
    const dx = Math.max(0, x - 41.9), dz = Math.max(0, Math.abs(z) - 7);
    const shade = .47 * Math.exp(-(dx * dx + dz * dz) / 3.2);
    const tint = color.getElement(i, []);
    for (let k = 0; k < 3; k++) tint[k] *= 1 - shade;
    color.setElement(i, tint);
    uv[i * 2] = Math.round(65535 * clamp((x - x0) / (width * meter)));
    uv[i * 2 + 1] = Math.round(65535 * clamp((z - z0) / (height * meter)));
  }
  p.setAttribute('TEXCOORD_1', doc.createAccessor().setType('VEC2')
    .setArray(uv).setNormalized(true).setBuffer(pos.getBuffer()));

  // Falloff and brightness are estimates. Keep the pole bases dark, and
  // the three doorway lights separate. Fade before the edge of the tile.
  const data = Buffer.alloc(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = x0 + (i + .5) * meter, z = z0 + (j + .5) * meter;
    let light = 0;
    for (const w of row) {
      const r2 = (column - x) ** 2 + (z - w) ** 2;
      const radius = Math.sqrt(r2);
      // The lower side lanterns sit .55 m along the row. Accumulate their
      // overlapping footprints before applying the small contact shadow.
      let sum = 0;
      for (const side of [-1, 0, 1]) {
        const d2 = (x - column) ** 2 + (z - w - side * .55) ** 2;
        sum += 1 / (1 + d2 / (side ? 8.5 : 11)) ** 2;
      }
      const fade = clamp((5.3 - radius) / 2);
      const base = 1 - .57 * Math.exp(-4 * r2);
      light = Math.max(light, 77 * Math.sqrt(sum / 3) * base * fade * fade * (3 - 2 * fade));
    }
    // The granite begins at x=42, leaving the stairs on the terrain.
    // Reserve half a texel so bilinear filtering cannot brighten that seam.
    const edge = clamp((x - 42.36) / 1.6);
    const fade = edge * edge * (3 - 2 * edge);
    for (const w of [-5.2, 0, 5.2]) {
      const r2 = ((x - 40.23) / 3.8) ** 2 + ((z - w) / 2.25) ** 2;
      light = Math.max(light, 76 * fade * Math.exp(-.69 * r2));
    }
    data[j * width + i] = Math.round(light);
  }
  const png = PNG.sync.write({ width, height, data }, { inputColorType: 0, colorType: 0 });
  const tex = doc.createTexture('Forecourt').setMimeType('image/png').setImage(png);
  mat.setEmissiveTexture(tex).setEmissiveFactor([1, .52, .17])
    .setExtras({ ...mat.getExtras(), receiveShadow: true });
  mat.getEmissiveTextureInfo().setTexCoord(1).setWrapS(33071).setWrapT(33071);
}

const nodes = doc.getRoot().listNodes().flatMap(n =>
  (n.getMesh()?.listPrimitives() ?? []).map(p => [p, n.getWorldMatrix()]));
const selected = nodes.filter(([p]) => ['Street_Stone', 'Street_Glow_Emissive'].includes(p.getMaterial().getName()));
assert.equal(selected.length, 2);
const [paving, transform] = nodes.find(([p]) => p.getMaterial().getName() === 'Street_Pave');
const moved = reseat(paving, transform);
const replaceLights = moved || !selected.every(([p]) => p.getExtras().stationLamps === 1);
const stone = doc.getRoot().listNodes().find(n =>
  n.getMesh()?.listPrimitives().some(p => p.getMaterial().getName() === 'Street_Stone'));
const apron = stationApron(doc, stone, hub, plaza, heightAt);
const replaceApron = replaceLights || !apron.current || process.argv.includes('--rebake');
if (replaceApron) apron.detach();
if (replaceApron) console.log('run node scripts/fit-station-forecourts.mjs --write next');
if (replaceLights) {
  for (const [p, matrix] of selected) {
    fit(p, matrix, p.getMaterial().getName() === 'Street_Glow_Emissive');
    p.setExtras({ ...p.getExtras(), stationLamps: 1 });
  }
}
const forecourt = paving.getMaterial().getEmissiveTexture();
if (forecourt) {
  assert.equal(forecourt.getName(), 'Forecourt');
  assert.ok(paving.getAttribute('TEXCOORD_1') && selected.every(([p]) => p.getExtras().stationLamps === 1));
} else {
  bounce(paving, transform);
}
if (replaceApron) await apron.bake();
const meta = 'public/data/landmarks-meta.json';
const source = fs.readFileSync(meta, 'utf8'), next = apron.meta(source);
function save(path, data) {
  const tmp = path + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, data, { flag: 'wx' });
  fs.renameSync(tmp,path);
}
if (replaceApron || !forecourt) {
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const marked = watermarkGlbBuffer(await encodeStreet(io, doc), id);
  console.log(id, marked.bytes, 'bytes', marked.tris, 'tris', marked.matchedBits, 'mark bits');
  assert.ok(marked.tris < 13000);
  if (process.argv.includes('--write')) save(file,marked.buffer);
}
if (source !== next) {
  assert.ok(process.argv.includes('--write'), 'run with --write to fit the three planter footprints');
  save(meta,next);
}
