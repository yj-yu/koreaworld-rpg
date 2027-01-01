// Exercise the shipped meshopt assets, not just the Blender UVs. A previous
// export sampled a single texel and sat below the revised DEM at Seoul Station.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { heightAt } from '../scripts/bake-props.mjs';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const { heroLandmarks, landmarkDemY } = JSON.parse(fs.readFileSync('public/data/world-static.json'));
const dir = 'public/models/heroes/';
const shared = 'tex/plaza-granite.png';
let bytes = fs.statSync(dir + shared).size;
for (const [name, area, outline] of [
  ['ddp', 19304, 3193], ['lotte-mall', 26010, 4614],
  ['seoul-station', 4920, 607], ['coex', 8831, 376],
]) {
  const id = name + '-street';
  const { lat, lon } = heroLandmarks.find(item => item.id === id);
  const ox = (lon - origin.lon) * origin.kx, oz = (origin.lat - lat) * origin.kz;
  const oy = heightAt(ox, oz);
  assert.ok(Math.abs(landmarkDemY[id] - oy) < .01, id);
  const file = dir + id + '.glb', doc = await io.read(file);
  bytes += fs.statSync(file).size;
  const faces = doc.getRoot().listNodes().flatMap(n =>
    (n.getMesh()?.listPrimitives() || []).map(p => [n.getWorldMatrix(), p]));
  assert.ok(faces.length <= 3, id + ' draw budget');
  if (name === 'seoul-station') stationLights(faces, ox, oy, oz);
  const [m, p] = faces.find(([, p]) => p.getMaterial().getName() === 'Street_Pave');
  const mat = p.getMaterial(), info = mat.getBaseColorTextureInfo();
  assert.equal(mat.getBaseColorTexture().getURI(), shared);
  const xf = info.getExtension('KHR_texture_transform');
  const offset = xf?.getOffset() ?? [0, 0], scale = xf?.getScale() ?? [1, 1];
  const uv = p.getAttribute('TEXCOORD_0'), pos = p.getAttribute('POSITION');
  assert.equal(uv?.getCount(), pos.getCount());
  const pts = [];
  function grade(x, y, z) {
    const delta = y - heightAt(x, z);
    assert.ok(delta > .035 && delta < .15, id + ' paving clearance ' + delta);
  }
  let phase;
  for (let i = 0; i < pos.getCount(); i++) {
    const [u, v, w] = pos.getElement(i, []);
    const x = ox + m[12] + m[0] * u, y = oy + m[13] + m[5] * v, z = oz + m[14] + m[10] * w;
    pts.push([x, y, z]);
    grade(x, y, z);
    const repeats = uv.getElement(i, []).map((c, k) => c * scale[k] + offset[k] - [x, z][k] / 4.8);
    phase ??= repeats.map(Math.round);
    assert.ok(repeats.every((c, k) => Math.abs(c - phase[k]) < .012), id + ' UV discontinuity');
  }
  const index = p.getIndices().getArray();
  // In the shipped mesh, a disconnected interior edge counts as exposed
  // boundary on both faces. Compare to the original Blender footprints
  // including the cutouts for buildings. Allow for quantized slivers.
  const edges = new Map();
  function edge(i, j) {
    const key = Math.min(i, j) * 65536 + Math.max(i, j);
    if (edges.has(key)) edges.set(key, 0);
    else edges.set(key, Math.hypot(pts[i][0] - pts[j][0], pts[i][2] - pts[j][2]));
  }
  let projected = 0;
  for (let j = 0; j < index.length; j += 3) {
    const a = pts[index[j]], b = pts[index[j + 1]], c = pts[index[j + 2]];
    grade(...a.map((v, k) => (v + b[k] + c[k]) / 3));
    edge(index[j], index[j + 1]);
    edge(index[j + 1], index[j + 2]);
    edge(index[j + 2], index[j]);
    const areaXZ = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
    assert.ok(areaXZ > 0, id + ' inverted or degenerate paving');
    projected += areaXZ;
  }
  if (name === 'seoul-station') {
    stationBounce(p, pts, edges);
    checkStationGrade(pts, index, grade);
  }
  const exposed = Array.from(edges.values()).reduce((sum, x) => sum + x, 0);
  assert.ok(Math.abs(exposed - outline) < outline * .015, id + ' open edge length ' + exposed);
  assert.ok(Math.abs(projected - area) < area * .001, id + ' projected area ' + projected);
  console.log(id, Math.round(projected), 'm2,', index.length / 3, 'triangles');
}
assert.ok(bytes < 800000, 'shared plazas over budget');
console.log('Plaza paving and shared granite', bytes, 'bytes');

// The station and forecourt are different meshopt tiles with different anchors.
// Check the lamp heads, not just the centers of the relocated columns.
function stationLights(faces, px, py, pz) {
  const station = heroLandmarks.find(lm => lm.id === 'seoul-station');
  const x = (station.lon - origin.lon) * origin.kx, z = (origin.lat - station.lat) * origin.kz;
  function points(name) {
    const [m, p] = faces.find(([, p]) => p.getMaterial().getName() === name);
    const pos = p.getAttribute('POSITION');
    return Array.from({ length: pos.getCount() }, (_, i) => {
      const [u, v, w] = pos.getElement(i, []);
      return [px + m[12] + u * m[0] - x, py + m[13] + v * m[5], pz + m[14] + w * m[10] - z];
    });
  }
  const stone = points('Street_Stone'), glow = points('Street_Glow_Emissive');
  const near = (a, b, r) => ([u, , w]) => Math.hypot(a - u, b - w) < r;
  assert.ok(![...stone, ...glow].some(near(31.18, -16.12, 1)), 'lamp inside historic wing');
  assert.ok(![...stone, ...glow].some(([u, , w]) => u > 41 && u < 55 && Math.abs(w) < 7),
    'keep the three entrance approaches clear');
  for (const w of [-32.5, -21.8, -7.8, 7.8, 21.8]) {
    const base = heightAt(x + 49.18, z + w);
    const foot = Math.min(...stone.filter(near(49.18, w, .32)).map(p => p[1]));
    assert.ok(Math.abs(foot - base) < .035, 'pole meets paving at ' + w);
    for (const side of [-1, 0, 1]) {
      const head = glow.filter(near(49.18, w + side * .55, .26));
      const h = head.reduce((sum, [, y]) => sum + y, 0) / head.length;
      assert.ok(Math.abs(h - base - (side ? 3.59 : 4.05)) < .05, 'stepped lanterns at ' + w);
    }
  }
  assert.ok(faces.reduce((sum, [, p]) => sum + p.getIndices().getCount() / 3, 0) < 11000);
}

// Sample the second UV set, including the boundary where the granite meets
// unlit terrain. A bright final texel there leaves a hard line at the steps.
function stationBounce(p, points, edges) {
  const mat = p.getMaterial(), info = mat.getEmissiveTextureInfo(), uv = p.getAttribute('TEXCOORD_1');
  assert.ok(mat.getExtras().receiveShadow && info?.getTexCoord() === 1 && uv?.getCount() === points.length);
  const { width, height, data } = PNG.sync.read(Buffer.from(mat.getEmissiveTexture().getImage()));
  assert.ok(width * height <= 8192);
  const { lat, lon } = heroLandmarks.find(lm => lm.id === 'seoul-station');
  const x0 = (lon - origin.lon) * origin.kx, z0 = (origin.lat - lat) * origin.kz;
  const clamp = t => Math.max(0, Math.min(1, t));
  const coord = (x, z) => [clamp((x - 30) / 36), clamp((z + 41) / 72)];
  const texel = (u, v) => data[4 * (Math.min(width - 1, Math.floor(u * width)) +
    width * Math.min(height - 1, Math.floor(v * height)))];
  const tint = p.getAttribute('COLOR_0');
  const samples = points.map(([x, , z], i) => {
    const q = uv.getElement(i, []);
    assert.ok(coord(x - x0, z - z0).every((v, j) => Math.abs(v - q[j]) < .001));
    if (Math.abs(x - x0 - 42) < .04 && Math.abs(z - z0) <= 6)
      assert.ok(tint.getElement(i, [])[0] < .6, 'canopy shade');
    return q;
  });
  for (const w of [-32.5, -21.8, -7.8, 7.8, 21.8]) {
    assert.ok(texel(...coord(50.18, w)) > 46, 'light near the lamp');
    assert.equal(texel(...coord(56, w)), 0, 'no light in the distant paving');
  }
  for (const w of [-5.2, 0, 5.2]) assert.ok(texel(...coord(43.75, w)) > 25, 'entrance light');
  for (const [key, length] of edges) if (length > 0) {
    const [u, v] = samples[Math.floor(key / 65536)], [s, t] = samples[key % 65536];
    const steps = Math.ceil(length * 4);
    for (let i = 0; i <= steps; i++) assert.equal(texel(u + (s - u) * i / steps, v + (t - v) * i / steps), 0,
      'light cut off at the edge of the paving');
  }
}

// A long granite edge can cross a terrain crease even if the two
// endpoints and both triangle centres clear it. In this dry 10 m grid
// the terrain slopes break at X, Z and X+Z multiples of ten.
function checkStationGrade(pts, indices, check) {
  const hub = heroLandmarks.find(lm => lm.id === 'seoul-station');
  const x0 = (hub.lon - origin.lon) * origin.kx, z0 = (origin.lat - hub.lat) * origin.kz;
  let area = 0, steep = 0, sharp = 0;
  for (let j = 0; j < indices.length; j += 3) {
    const a = pts[indices[j]], b = pts[indices[j + 1]], c = pts[indices[j + 2]];
    const x = (a[0] + b[0] + c[0])/3 - x0, z = (a[2] + b[2] + c[2])/3 - z0;
    if (x > 41 && x < 54 && Math.abs(z) < 24) {
      const [u,v,w] = b.map((p, k) => p - a[k]), [s,t,r] = c.map((p, k) => p - a[k]);
      const projected = w*s - u*r;
      area += projected/2;
      const slope = Math.hypot(v*r - w*t, u*t - v*s) / projected;
      if (slope > .14) steep += projected/2;
      if (slope > .16) sharp += projected/2;
    }
    for (const [p,q] of [[a,b],[b,c],[c,a]]) {
      for (const [m,n] of [[p[0],q[0]], [p[2],q[2]], [p[0]+p[2],q[0]+q[2]]]) {
        for (let v = Math.floor(Math.min(m,n)/10)*10 + 10; v < Math.max(m,n); v += 10)
          check(...p.map((u,k) => u + (q[k]-u) * (v-m)/(n-m)));
      }
    }
  }
  // On the historic approach the old mesh exceeded 14% over 345 of 609 m2 and 16% over 136 m2.
  assert.ok(area > 580 && steep < .32 * area && sharp < .04 * area, 'steep paving between doors and lamps');
}
