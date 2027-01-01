// Decode the distributed model. The forecourt is a public walking route.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const read = path => readFileSync('public/' + path);
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
const id = 'sejong-center', entry = meta.find(m => m.id === id);
const { h } = heroLandmarks.find(m => m.id === id);
assert.ok(entry.approxDims && entry.approxFacade && entry.far && entry.coll.length === 4);
const bytes = read(entry.glb);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const root = (await io.readBinary(bytes)).getRoot();
const maps = root.listTextures();
assert.equal(maps.length, 4);
assert.ok(maps.reduce((n, t) => { const [w, h] = t.getSize(); return n+w*h; }, 0) <= 200000);

// Sample the delivered UVs after mesh compression and scene transforms.
// Use relative luminance before the camera exposure and tone mapping.
const images = new Map(maps.map(t => [t, PNG.sync.read(Buffer.from(t.getImage()))]));
const steps = Array.from({length: 5}, () => []), eave = [], doors = [];
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
// Project probes into the actual compressed triangles. Check the baked light
// and daytime glass separately, including the primary colour multiplication.
function brightness(p, ids, day = false, weights = [1/3, 1/3, 1/3]) {
  const mat = p.getMaterial(), atlas = images.get(day ? mat.getBaseColorTexture() : mat.getEmissiveTexture());
  if (!atlas) return 0;
  const info = day ? mat.getBaseColorTextureInfo() : mat.getEmissiveTextureInfo();
  const sample = (attr, i) => ids.reduce((s, id, k) => s + weights[k] * attr.getElement(id, [])[i], 0);
  const slot = p.getAttribute('TEXCOORD_' + info.getTexCoord());
  const wrap = v => v - Math.floor(v);
  const x = Math.floor(atlas.width * wrap(sample(slot, 0)));
  const y = Math.floor(atlas.height * wrap(sample(slot, 1)));
  const offset = 4*(y*atlas.width + x);
  const intensity = day ? mat.getBaseColorFactor() : mat.getEmissiveFactor();
  const strength = day ? 1 : mat.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
  return [.2126, .7152, .0722].reduce((sum, w, i) => {
    const v = atlas.data[offset+i] / 255;
    const linear = v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    return sum + w * intensity[i] * strength * linear * (day ? sample(p.getAttribute('COLOR_0'), i) : 1);
  }, 0);
}

const bays = Array.from({length: 7}, () => []), floor = [], frontage = [];
const shafts = [], returns = [];
let tris = 0, calls = 0, glow = 0, top = -Infinity, tread = -Infinity, front = -Infinity;
root.getDefaultScene().traverse(node => {
  const matrix = node.getWorldMatrix();
  for (const p of node.getMesh()?.listPrimitives() ?? []) {
    calls++;
    const mat = p.getMaterial(), positions = p.getAttribute('POSITION'), points = [];
    if (mat.getEmissiveFactor().some(x => x > 0)) {
      glow++;
      const uv = mat.getEmissiveTextureInfo()?.getTexCoord();
      assert.equal(uv, mat.getName() === 'Sejong_Fret_glow' ? 0 : 1);
      assert.equal(p.getAttribute('TEXCOORD_' + uv).getCount(), positions.getCount());
    }
    for (let i = 0; i < positions.getCount(); i++) {
      const [u, v, w] = positions.getElement(i, []);
      const q = [0, 1, 2].map(k => matrix[k] * u + matrix[k+4] * v + matrix[k+8] * w + matrix[k+12]);
      const [x, y, z] = q;
      points.push(q);
      top = Math.max(top, y);
      assert.ok(x >= -59.01 && x < 61.21 && z >= -38.96 && z <= 39.5, 'roof limits');
      assert.ok(x > 33 || z < 35.2 || y > 22.45, 'south return clears the 21.8 m annex');
      assert.ok(x <= 54 || y > 19, 'east forecourt remains open up to the soffit');
      if (y < 19) {
        assert.ok(entry.coll.some(([a, b, c, d]) => x >= a-.01 && x <= b+.01 && z >= c-.01 && z <= d+.01),
          'a wall or step extends beyond its collider');
        front = Math.max(front, x);
        if (x > 52.25 && Math.abs(z) < 25 && y < 6) tread = Math.max(tread, y);
      }
    }
    const indices = p.getIndices();
    tris += indices.getCount() / 3;
    for (let i = 0; i < indices.getCount(); i += 3) {
      const ids = [0, 1, 2].map(j => indices.getScalar(i + j)), tri = ids.map(j => points[j]);
      const center = k => (tri[0][k] + tri[1][k] + tri[2][k])/3;
      const cx = center(0), cy = center(1), cz = center(2);
      const stair = cx > 51.97 && cy > 0 && cy < .8 && Math.abs(cz) < 15 &&
        Math.max(...tri.map(p=>p[0])) - Math.min(...tri.map(p=>p[0])) > .38 &&
        tri.every(p => Math.abs(p[1]-cy) < .01);
      const rim = cx > 60 && cy > 23.22 && cy < 25.3 && Math.abs(cz) < 25;
      if (rim) eave.push(brightness(p, ids));
      if (stair) {
        const row = Math.floor((cx - 51.97) / .404);
        assert.ok(Math.abs(cy - (.79 - row*.173)) < .005, 'five shallow treads');
        steps[row].push(brightness(p, ids));
      }
      if (cx > 42.59 && cx < 42.615 && cy > 1 && cy < 3 && Math.abs(cz) < 23) {
        doors.push(brightness(p, ids));
        const bay = Math.floor((cz - .22 + 23.08) * 7 / 46.16);
        bays[bay].push(brightness(p, ids, true));
      }
      if (tri.some(q => q[0] > 42) && tri.some(q => q[0] < 52) &&
          tri.every(q => Math.abs(q[1]-.79) < .005))
        floor.push({ p, ids, tri });
      if (cx > 42.5 && cx < 54 && cy < 5 && Math.abs(cz) < 23)
        frontage.push({ p, ids, tri });
      // Horizontal section through the colonnade, well above doors and plinths.
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = tri[j], [u, v, w] = tri[(j + 1) % 3];
        if (y >= 10 || v < 10) continue;
        const t = (10-y) / (v-y), a = x + t*(u-x), b = z + t*(w-z);
        if (a > 49.9 && a < 52.2 && Math.abs(b) < 23) shafts.push(b);
        if (b < -29 && b > -32 && a > 20 && a < 38) returns.push(a);
      }
    }
  }
});
const groups = points => points.sort((a, b) => a - b).filter((x, i) => !i || x - points[i-1] > 2).length;
assert.equal(groups(shafts), 6, 'east front');
assert.equal(groups(returns), 3, 'north return');
assert.ok(front > 53.99 && front <= 54 && Math.abs(tread - .79) < .005);
assert.ok(Math.abs(top-h) < 1 && Math.abs(top - Math.max(...farShapes[id].map(box => box[2]+box[box[0] === 'f' ? 8 : 5]))) < 1);
assert.ok(glow === 2 && calls <= 4 && tris < 15000 && bytes.length < 300000);
assert.ok(mean(eave) > .015 && mean(eave) < .12, 'dimly lit upper eave');
assert.ok(steps.every(row=>row.length === 2));
const spill = steps.map(mean);
assert.ok(spill.every((v, i) => v > .008 && (!i || v < spill[i-1])) && spill[4] < spill[0]*.5,
  'lobby light fades across every tread');
assert.ok(doors.length >= 40 && mean(doors) > .03, 'lobby behind all seven door bays');
assert.ok(bays.every(samples => samples.length >= 6 && mean(samples) > .09 &&
  Math.max(...samples) - Math.min(...samples) > .07), 'daylight and depth behind all seven door bays');

// Cast down onto the landing (x,z), or west into the door line (y,z).
// Choose the first hit, so a solid wall in front of a good texture fails too.
function hit(faces, axis, u, z) {
  let first;
  for (const { p, ids, tri } of faces) {
    const [a,b,c] = tri, k = 1-axis;
    const x1 = b[k]-a[k], x2 = c[k]-a[k], z1 = b[2]-a[2], z2 = c[2]-a[2];
    const det = x1*z2 - x2*z1;
    if (Math.abs(det) < 1e-6) continue;
    const q = ((u-a[k])*z2 - (z-a[2])*x2)/det;
    const r = ((z-a[2])*x1 - (u-a[k])*z1)/det;
    if (q < 0 || r < 0 || q+r > 1) continue;
    const depth = (1-q-r)*a[axis] + q*b[axis] + r*c[axis];
    if (!first || first.depth < depth)
      first = { depth, light: day => brightness(p, ids, day, [1-q-r, q, r]) };
  }
  assert.ok(first, 'missing surface at ' + [u, z]);
  return first;
}
for (let i = -3; i <= 3; i++) {
  const z = .22 + i*46.16/7 + .51;
  const projected = Math.abs(i) === 1;
  const glass = hit(frontage, 0, 2.1, z);
  assert.ok(Math.abs(glass.depth - (projected ? 45.02 : 42.60)) < .04 &&
    glass.light(true) > .015 && glass.light(false) > .008, 'visible glazed bay ' + i);
  if (projected) assert.ok(hit(frontage, 0, .81, z).depth > 44.99, 'vestibule meets the floor');
}
const landing = (x, z, day) => hit(floor, 1, x, z).light(day);
for (const day of [true, false]) {
  for (let j = 0; j < 6; j++) {
    const z = .22 + (j-2.5)*6.8;
    const shadow = landing(50, z, day), clear = landing(50, z+2.1, day);
    assert.ok(shadow < .9*clear, 'column base shadow at ' + z);
  }
  const center = landing(45.22, .22, day);
  for (const sign of [-1, 1]) {
    const z = .22 + sign*6.59;
    assert.ok(landing(45.22, z, day) < center*.87, 'vestibule contact at ' + z);
  }
  if (!day) assert.ok(center > 1.2*landing(50, .22, day), 'foyer light fades along the landing');
}
console.log('Sejong Grand Theater', { calls, glow, tris, bytes: bytes.length, front, tread, spill, doors: mean(doors), eave: mean(eave) });
