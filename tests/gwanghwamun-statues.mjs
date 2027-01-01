// Decode the shipped, quantized model to check each casting independently.
// Both statues live in one GLB, so a single whole-model bounding box misses drift.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Ray, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';

const id = 'gwanghwamun-statues';
const { meta, farShapes } = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const entry = meta.find(e => e.id === id);
assert.ok(entry.far && entry.approxDims && entry.coll.length === 5 && farShapes[id].length === 2);
assert.deepEqual(entry.coll[1], [-8, 8, 99.6, 117.6, 17.4], 'Admiral Yi footprint changed');
assert.equal(entry.ry, .029);
const bytes = readFileSync('public/' + entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listAnimations().length, 0);
const [ramp] = root.listTextures();
assert.equal(root.listTextures().length, 1);
assert.deepEqual(ramp.getSize(), [32, 3]);
assert.equal(ramp.getURI(), '', 'Uplight ramp must be embedded');
const { data: lut } = PNG.sync.read(Buffer.from(ramp.getImage()));
const metals = [[], []];
// Quantized ramp texels, decoded the way the material samples emissive sRGB.
// This is a relative lighting check in model space, not a lux measurement.
const linear = c => c <= 10 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4;
for (const row of [1, 2]) {
  const channel = (x, i) => lut[4 * (32 * row + x) + i];
  const blueRed = x => channel(x, 2) / channel(x, 0);
  assert.ok(blueRed(29) - blueRed(4) > .13, 'lost the cooler glint on a raised edge');
  assert.ok(channel(4,0) > channel(4,1) && channel(4,1) > channel(4,2), 'lost the warm recesses');
}
const draws = root.listNodes().flatMap(node =>
  (node.getMesh()?.listPrimitives() || []).map(prim => ({ matrix: node.getWorldMatrix(), prim })));
assert.equal(draws.length, 6);
const triangles = draws.reduce((n, { prim }) => n + prim.getIndices().getCount() / 3, 0);
assert.ok(triangles <= 30000 && bytes.length <= 240 * 1024, 'Twin monuments exceed local geometry budget');

const peaks = [-Infinity, -Infinity];
const bases = [Infinity, Infinity];
let gaugeTop = -Infinity;
const instruments = entry.coll.slice(2).map(() => ({ bottom: Infinity, top: -Infinity }));
const king = [];
// glTF stores the V coordinate from the top, opposite to Blender's UV editor.
const rampRows = new Map([
  ['Night_Glow_Warm_Uplights', 1 / 6],
  ['Gold_Gilt_Relief', 1 / 2],
  ['Bronze_Statues_Sculptures', 5 / 6],
]);
const glow = { low: [], top: [], admiral: 0 };
for (const { matrix: m, prim } of draws) {
  assert.ok(prim.getAttribute('NORMAL') && prim.getAttribute('COLOR_0'));
  const pos = prim.getAttribute('POSITION');
  const name = prim.getMaterial().getName();
  const wash = name === 'Night_Glow_Warm_Uplights';
  const material = prim.getMaterial();
  const power = material.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
  const [red, green, blue] = material.getEmissiveFactor();
  const uv = prim.getAttribute('TEXCOORD_0');
  if (rampRows.has(name)) {
    assert.equal(prim.getMaterial().getEmissiveTexture(), ramp);
    const [max, vMax] = uv.getMaxNormalized([]);
    const [min, vMin] = uv.getMinNormalized([]);
    const row = rampRows.get(name);
    const high = wash ? row + .86 / 3 : row;
    assert.ok(Math.abs(vMax - high) < 0.001 && Math.abs(vMin - row) < 0.001, 'Incorrect ramp for ' + name);
    assert.ok(max - min > 0.2, 'Baked uplight lost its contrast on ' + name);
    rampRows.delete(name);
  }
  const point = [], vertices = [];
  for (let i = 0; i < pos.getCount(); i++) {
    const [a, b, c] = pos.getElement(i, point);
    const x = m[0]*a + m[4]*b + m[8]*c + m[12];
    const y = m[1]*a + m[5]*b + m[9]*c + m[13];
    const z = m[2]*a + m[6]*b + m[10]*c + m[14];
    assert.ok(Number.isFinite(x + y + z));
    const site = z < 0 ? 0 : 1;
    if (wash) {
      const [u, v] = uv.getElement(i, []);
      // Only the plinth borrows warmth from the adjacent amber row.
      const plinth = !site && y > .30 && y < 3.51;
      const height = Math.max(0, (y - .47) / 3.03);
      const tint = plinth ? .86 - .64 * height : 0;
      assert.ok(Math.abs(v - (1/6 + tint/3)) < .002, 'Warm wash escaped the stone base');
      if (site) glow.admiral++;
      if (plinth && y > .45 && y < .49) glow.low.push(u);
      if (plinth && y > 3.48) glow.top.push(u);
    }
    if (!site) {
      vertices[i] = new Vector3(x, y, z);
      if (z > -101.4) {
        const j = x < -2 ? 0 : x > 2 ? 2 : 1;
        const [x0, x1, z0, z1, h] = entry.coll[j+2];
        assert.ok(x >= x0 && x <= x1 && z >= z0 && z <= z1 && y <= h, 'Display outside its footprint');
        instruments[j].top = Math.max(instruments[j].top, y);
        instruments[j].bottom = Math.min(instruments[j].bottom, y);
      }
    }
    if (z > -101 && z < -99 && Math.abs(x) < 0.6) gaugeTop = Math.max(gaugeTop, y);
    if (y < 4 || name !== (site ? 'Bronze_Statues_Sculptures' : 'Gold_Gilt_Relief')) continue;
    const [u, v] = uv.getElement(i, []);
    const off = 4 * (Math.floor(v * 3) * 32 + Math.floor(u * 32));
    metals[site].push(power * (.2126*red*linear(lut[off]) + .7152*green*linear(lut[off+1]) + .0722*blue*linear(lut[off+2])));
    const [left, right, near, far] = entry.coll[site];
    assert.ok(left <= x && x <= right && near <= z && z <= far, 'Casting outside its collision footprint');
    peaks[site] = Math.max(peaks[site], y);
    bases[site] = Math.min(bases[site], y);
  }
  const indices = prim.getIndices().getArray();
  for (let i = 0; i < indices.length; i += 3) {
    const a = vertices[indices[i]];
    if (a) king.push([a, vertices[indices[i+1]], vertices[indices[i+2]]]);
  }
}
assert.ok(glow.admiral > 0 && glow.low.length > 40 && glow.top.length > 20);
assert.ok(Math.max(...glow.low) > .85 && Math.min(...glow.low) > .60, 'Lost diffuse footlights');
assert.ok(Math.max(...glow.top) < .40, 'Base has no vertical falloff');
assert.equal(rampRows.size, 0, 'Missing illumination material');
for (const [i, samples] of metals.entries()) {
  samples.sort((a,b) => a - b);
  const q = p => samples[Math.floor(samples.length * p)];
  // Keep deep recesses, a readable midtone and localized crests. A flat
  // brightness increase and a missing KHR strength both fail this check.
  assert.ok(q(.25) < .04 && q(.5) > .041 && q(.5) < .15, 'missing cast-metal relief');
  assert.ok(q(.95) > (i ? .21 : .40) && q(.95) < .74 && q(.99) > q(.95) * 1.35, 'lost the narrow highlights');
}
// World-local metres, including the original DEM adjustment at each plaza.
for (const [site, start, height] of [[0, 4.38, 6.2], [1, 10.96, 6.5]]) {
  assert.ok(Math.abs(bases[site] - start) < 0.015, 'Floating or sunken casting');
  assert.ok(Math.abs(peaks[site] - start - height) < 0.015, 'Incorrect statue height');
}
assert.ok(gaugeTop > 1 && gaugeTop < 1.75, 'Rain gauge should leave the inscription visible at eye level');
assert.ok(instruments.every(m => m.bottom < .10 && m.top > 1), 'Display floating above grade');
assert.ok(instruments[0].top < 1.25 && instruments[2].top > 2, 'Dial must be west of the armillary');
const ray = new Ray(), hit = new Vector3();
function first(x, y, z, dy, dz) {
  ray.origin.set(x, y, z);
  ray.direction.set(0, dy, dz);
  let best = Infinity;
  for (const [a,b,c] of king) if (ray.intersectTriangle(a,b,c,false,hit)) {
    best = Math.min(best, ray.origin.distanceTo(hit));
  }
  return best;
}
// The central inscription sits behind the shoulder stones. Probe a vowel
// dot on each block and a gap in each of the three hollow letterforms.
const depth = (x,y) => first(x, y, -102, 0, -1);
assert.ok(depth(0, 2.45) - depth(4, 2.45) > .35, 'Missing splayed recess');
for (const [x,y] of [[-1.634,2.467],[-.565,2.544],[.803,2.45],[1.974,2.603]]) {
  const wall = 2.72 + .06*(y-2.45);
  assert.ok(wall-depth(x,y) > .007 && wall-depth(x,y) < .026, 'Missing early Hangul dot');
}
for (const [x,y] of [[-.565,2.17],[1.464,2.705],[1.694,2.153]]) {
  assert.ok(Math.abs(2.72 + .06*(y-2.45) - depth(x,y)) < .007, 'Filled ㅇ');
}

// All five rectangles use the same rotation. Check the walk in that local
// frame using the production radius and collider, and raycast the actual GLB.
const collider = new ChunkCollider();
collider.addExtra(entry.coll.map(([x0,x1,z0,z1,top]) =>
  ({ x0,x1,z0,z1,top, pts: [x0,z0,x1,z0,x1,z1,x0,z1] })));
const blocked = (x,z) => collider.push({ x,z }, .35, .75);
for (const [x,z] of [[-3.7,-100.4],[0,-100],[3.7,-100.4],[0,-104]]) {
  assert.ok(blocked(x,z), 'Can walk through a display or the pedestal');
}
for (let i = -70; i <= 70; i++) assert.ok(!blocked(i/10,-102.23), 'Blocked cross aisle');
for (const x of [-1.8,1.8]) {
  for (let i = 0; i <= 47; i++) assert.ok(!blocked(x,-97.5-i/10), 'Blocked approach');
  assert.ok(first(x, 2, -102.23, -1, 0) > 1.70, 'Raised slab in the aisle');
}
console.log('[PASS] Gwanghwamun monuments', { draws: draws.length, triangles, bytes: bytes.length });
