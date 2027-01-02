// Local comparison, never a timing gate. Run the same script with each revision.
// node --expose-gc scripts/north/profile-tiers.mjs
import { createHash } from 'node:crypto';
import * as THREE from '../../src/three-ns.js';
import { figureTier } from '../../public/app-ext/north-tiers.js';
import { northFigures } from './people-far.mjs';

if (!global.gc) throw new Error('Use node --expose-gc scripts/north/profile-tiers.mjs');
const T = { ...THREE }, figures = Object.entries(northFigures(T));
const builds = [], times = [], growth = [];
function build() {
  const batch = figures.map(([, { g }]) => new T.Mesh(g.clone()));
  builds.push(batch);
  const start = performance.now();
  for (const [i, [name, { far, k }]] of figures.entries())
    figureTier(T, batch[i], 3, far ? name : null, k, false);
  return performance.now() - start;
}
function fingerprint(batch) {
  const hash = createHash('sha256');
  let arrays = 0, bytes = 0;
  function record(key, a) {
    hash.update(JSON.stringify([key, a.array.constructor.name, a.itemSize, a.normalized, a.array.length]));
    hash.update(a.array);
    bytes += a.array.byteLength;
    arrays++;
  }
  for (const [i, { geometry: g }] of batch.entries()) {
    record(figures[i][0] + '/index', g.index);
    for (const [key, a] of Object.entries(g.attributes)) record(key, a);
    for (const [key, poses] of Object.entries(g.morphAttributes))
      poses.forEach((a, j) => record(key + '/' + j, a));
  }
  return { arrays, bytes, sha256: hash.digest('hex') };
}
async function retained() {
  global.gc();
  await new Promise(setImmediate);
  global.gc();
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  return heapUsed + arrayBuffers;
}
build();
console.log({ node: process.version, figures: figures.length, ...fingerprint(builds[0]) });
let last = await retained();
for (let round = 0; round < 7; round++) {
  times.push(build());
  const now = await retained();
  growth.push(now - last);
  last = now;
}
function samples(values) {
  const sorted = values.toSorted((a, b) => a - b);
  return { min: sorted[0], median: sorted[sorted.length >> 1], max: sorted.at(-1) };
}
console.log({ rounds: times.length, buildMs: samples(times.map(Math.round)), retainedBytesPerBatch: samples(growth) });
for (const batch of builds) for (const m of batch) {
  m.geometry.dispose();
  m.material.dispose();
}
