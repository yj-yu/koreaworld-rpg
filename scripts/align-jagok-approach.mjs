// Run after fix-jagok-approach.mjs. Node 22, no network. --write applies all four sidecars.
// The crossing and path are mapped (OpenStreetMap contributors, ODbL, ways 969131797,
// 1509569954, 1469004671). No surveyed elevations. Preserve road indices, flags, width,
// every connection and the path geometry. Reconcile the approach axes with the four
// installed HD through lanes, then restore headroom under the game's 1.38 m deck.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, decodeTerrainTile, encodeChunk, QUANT } from '../src/chunk-format.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const root = path.resolve(import.meta.dirname, '..'), pub = f => path.join(root, 'public', f);
const file = 'c_20_22.bin', route = pub('chunks/' + file), height = pub('chunks/height_10_11.bin');
const arch = pub('data/arch-map/index.json'), instances = pub('data/arch-inst/20_22.bin');
const sha = data => createHash('sha256').update(data).digest('hex');
const chunk = fs.readFileSync(route), dem = fs.readFileSync(height), inst = fs.readFileSync(instances);
const text = fs.readFileSync(arch, 'utf8'), record = JSON.parse(text).chunks[file], oldSha = sha(chunk);
assert.equal(record.chunkSha256, oldSha);
assert.equal(inst.subarray(16, 48).toString('hex'), oldSha);
const nextSha = '9e0338445094ac17edc30a3da4d3209d026daa2cb9ba336bdf4885fec5988299';
const tiles = { before: 'f09b4b76018c6a4a9decef79139f66b5576068b538c2437d58d151b5fce46754',
  after: '7a9fceac5c5dbdae258ef61176473f500541b359a4b97eb258a35cb7d6510e33' };
if (oldSha === nextSha) {
  assert.equal(sha(dem), tiles.after);
  console.log('Jagok-ro already aligned');
} else {
  assert.equal(oldSha, '4358611910393e8aabe3daa585a19fa4dc7333cb20e77844bdd28f14383ed99b', 'check approach footprints and crossings first');
  assert.equal(sha(dem), tiles.before, 'review height changes before grading');
  const saved = globalThis.fetch;
  let links;
  try {
    globalThis.fetch = async uri => {
      assert.equal(uri.protocol, 'file:');
      return new Response(fs.readFileSync(uri));
    };
    ({ links } = await hdNear(10314, 11148, 190));
  } finally { globalThis.fetch = saved; }
  const { tx, tz, buildings, roads } = decodeChunk(chunk);
  for (const [id, nodes, side] of [[21, [4, 5], 1], [22, [1, 2], -1]]) {
    const { pts, w } = roads[id];
    for (const i of nodes) {
      const z = pts[2 * i + 1], x = pts[2 * i];
      const band = links.filter(([a,b,u,v,l]) => l >= 1 && l <= 2 && Math.abs(a - x) < 35 && (b - z) * (v - z) < 0);
      assert.deepEqual(band.map(([,b,,v,l]) => Math.sign(v-b)*l).sort((a,b) => a-b), [-2,-1,1,2]);
      const mean = f => band.reduce((s, p) => s + f(...p), 0) / band.length;
      const slope = mean((a,b,u,v) => (u-a)/(v-b));
      const axis = mean((a,b,u,v) => a + (u-a)*(z-b)/(v-b));
      // Convert the perpendicular offset to easting at fixed z. Half a quantization
      // unit on each side keeps independent rounding from opening the median.
      const hw = (w - 1 / QUANT) / 2;
      pts[2 * i] = Math.round((axis + side * hw * Math.hypot(1, slope)) * QUANT) / QUANT;
      assert.ok(Math.abs(pts[2*i] - x) < 4.4);
    }
  }
  const out = Buffer.from(encodeChunk(tx, tz, buildings, roads));
  assert.equal(sha(out), nextSha, 'HD lane data changed');
  const protect = propTerrainVertices(root);
  const { n, x0, z0, heights, cover } = decodeTerrainTile(dem, 1);
  // Only two inland grid vertices. A flat 34.4 m pair keeps the usable 4.5 m
  // walk strip above 2 m clear without moving any deck endpoint or quantized road z.
  for (const [x,z,y] of [[10330,11220,35.4], [10340,11220,35.3]]) {
    const k = (x - x0)/10 + n * (z - z0)/10;
    assert.ok(cover[k] === 0 && Math.abs(heights[k] - y) < .005);
    assert.ok(!protect.some((px,i) => !(i%2) && px === x && protect[i+1] === z));
    const offset = 16 + k * 2;
    assert.equal(dem.readInt16LE(offset), Math.round(y*QUANT));
    dem.writeInt16LE(344, offset);
  }
  assert.equal(sha(dem), tiles.after);
  Buffer.from(nextSha, 'hex').copy(inst, 16);
  assert.equal(text.split(oldSha).length, 2);
  const changes = [[route,out], [height,dem], [instances,inst], [arch,text.replace(oldSha,nextSha)]];
  if (process.argv.includes('--write')) {
    for (const [f] of changes) assert.ok(fs.lstatSync(f).isFile() && fs.realpathSync(f) === f, 'stage a regular copy of ' + f);
    for (const [f,b] of changes) fs.writeFileSync(f,b);
  }
  console.log('Jagok-ro, four eastings and two ground heights', nextSha.slice(0, 10));
}
