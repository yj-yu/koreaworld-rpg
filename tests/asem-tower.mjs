// Check the fitted facade against its source polygon, including the concave
// corners at both ends. Access, ground collision and signs come from the city.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { validateBytes } from 'gltf-validator';
import { decodeChunk } from '../src/chunk-decode.js';
import { heightAt } from '../scripts/bake-props.mjs';

const json = name => JSON.parse(readFileSync(name + '.json'));
const id = 'asem-tower', name = '아셈타워';
const { buildings } = decodeChunk(readFileSync('public/chunks/c_14_11.bin'));
const tower = buildings.filter(b => b.h === 171.3 && b.pts.length === 92);
assert.equal(tower.length, 1, 'Expected original occupied tower');
const { pts, h } = tower[0];
const points = Array.from({ length: pts.length / 2 }, (_, i) => [pts[2*i], pts[2*i+1]]);
const copies = json('public/data/landmarks-meta').meta.filter(m => m.id === id);
assert.equal(copies.length, 1);
const m = copies[0];
assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far && !m.coll.length);
assert.ok(m.near <= 900 && m.h === h && m.name === name);
const { landmarkDemY, heroLandmarks } = json('public/data/world-static');
assert.ok(!heroLandmarks.some(l => l.id === id));
assert.ok(!json('public/data/tower-names').some(row => row.at(-1) === name));
const source = json('contributions/assets/' + id);
assert.equal(source.name, json('public/i18n/en')[name] + ' (' + name + ')');
assert.deepEqual(source.files, [m.glb]);

const { origin } = json('public/chunks/manifest');
const x = (m.lon - origin.lon) * origin.kx, z = (origin.lat - m.lat) * origin.kz;
const average = fn => points.reduce((a, p) => a + fn(...p) / points.length, 0);
assert.ok(Math.hypot(x - average(x => x), z - average((_, z) => z)) < .01);
const foundation = Math.min(heightAt(x, z), average(heightAt));
assert.ok(Math.abs(landmarkDemY[id] + m.yOff - foundation) < .02);

const bytes = readFileSync('public/' + m.glb);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors + issues.numWarnings, 0);
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
const root = (await io.readBinary(bytes)).getRoot();
assert.equal(root.listTextures().length, 0);
assert.equal(root.listMaterials().filter(a => a.getEmissiveFactor()[0] > 0).length, 1);

const edges = points.map(([a, b], i) => {
  const [c, d] = points[(i + 1) % points.length];
  return [a, b, c-a, d-b];
});
const officeLength = Array(38).fill(0), floorHeight = (h - .14 - 4.5 - 8.7)/38;
const blueFloors = new Set();
let warm = 0, cool = 0, slim = 0, lamps = 0;
let tris = 0, draws = 0, extent = 0;
function check(u, v) {
  let nearest = Infinity, inside = false;
  for (const [a, b, dx, dz] of edges) {
    if ((b > v) !== (b + dz > v) && u < a + dx * (v - b) / dz) inside = !inside;
    const t = Math.min(1, Math.max(0, ((u-a)*dx + (v-b)*dz) / (dx*dx + dz*dz)));
    nearest = Math.min(nearest, (u-a-t*dx)**2 + (v-b-t*dz)**2);
  }
  assert.ok(!inside && nearest > .04**2, 'panel cuts through building');
  assert.ok(nearest < .7**2 && Math.hypot(u-x, v-z) < m.r, 'panel detached from facade');
  extent = Math.max(extent, Math.sqrt(nearest));
}

for (const node of root.listNodes()) for (const prim of node.getMesh().listPrimitives()) {
  const pos = prim.getAttribute('POSITION'), matrix = node.getWorldMatrix();
  const point = i => {
    const p = pos.getElement(i, []);
    const at = k => matrix[k] * p[0] + matrix[k+4] * p[1] + matrix[k+8] * p[2] + matrix[k+12];
    return [x + at(0), at(1), z + at(2)];
  };
  const lights = prim.getMaterial().getEmissiveFactor()[0] > 0;
  const rgb = prim.getAttribute('COLOR_0');
  draws++;
  tris += prim.getIndices().getCount()/3;
  // Every quad has two vertical sides. Test the full span at half-metre
  // intervals to catch panels cutting a bend even when their ends fit.
  for (let i = 0; i < pos.getCount(); i += 4) {
    const [u, base, v] = point(i), [u1, top, v1] = point(i+2);
    assert.ok(base >= 4.75 && top > base && top < h, 'panel across entrance or above roof');
    const length = Math.hypot(u1-u, v1-v);
    const [red, , blue] = rgb.getElement(i+1, []);
    const floor = Math.floor((base-8.7) / floorHeight);
    if (lights) {
      lamps++;
      assert.ok(floor >= 0 && floor < officeLength.length, 'lights outside the office storeys');
      officeLength[floor] += length;
      if (top-base < 1.05) slim++;
      if (red > blue*1.5) warm++;
      if (blue > red*1.25) cool++;
    } else if (floor >= 0 && floor < 36 && v < z-45 && red < .3 && blue > .6 && blue > red*3) {
      blueFloors.add(floor);
    }
    const n = Math.ceil(2 * length);
    assert.ok(n > 0);
    for (let j = 0; j <= n; j++) check(u + (u1-u)*j/n, v + (v1-v)*j/n);
  }
}
// The distributed strips create two light bands above Bongeunsa-ro.
const mean = lo => officeLength.slice(lo,lo+4).reduce((a,b)=>a+b)/4;
const middle = mean(11), quiet = mean(19), upper = mean(31);
console.log('[ASEM lighting]', { middle, quiet, upper, warm, cool, slim, blueFloors: blueFloors.size });
assert.ok(middle > 1.35*quiet && upper > 1.35*quiet && quiet > 0, 'missing office clusters');
assert.ok(warm > lamps*.1 && cool > warm && slim > lamps*.8, 'ceiling lights lost size or colour contrast');
assert.ok(blueFloors.size >= 28, 'north corner lost its blue return');
const packed = gzipSync(bytes).length;
assert.ok(draws === 2 && tris < 10000 && bytes.length <= 365 * 1024 && packed < 150 * 1024);
console.log('[PASS] ASEM Tower', { tris, draws, bytes: bytes.length, packed, extent });
