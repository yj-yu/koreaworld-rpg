// Offline checks against the checked-in 2026-08-24 Seoul crossing positions.
// No workbook, Overture account or network connection is needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildRoadGrid } from '../scripts/build-seoul-signals.mjs';
import { clusterGaps, fillGaps } from '../scripts/build-osm-signal-gaps.mjs';
import { citySignals, encodeSignals, signalAxis, signalByte } from '../scripts/lib/seoul-signals.mjs';
import { parseSeoulSignals } from '../public/traffic-ext/regional.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url));
const { origin } = JSON.parse(read('public/chunks/manifest.json'));
const source = JSON.parse(gunzipSync(read('data/ngii/seoul-crosswalks-20260824.geojson.gz')));
const bin = read('public/data/seoul-signals.bin');
const { stepMm, total, records } = citySignals(bin);
const table = parseSeoulSignals(bin);
assert.equal(table.count, total);
assert.equal(source.features.length, 21775);

const groups = new Map();
for (const { properties: p, geometry } of source.features) {
  const id = p.교차로관리번호;
  assert.ok(id);
  if (!groups.has(id)) groups.set(id, { x: 0, z: 0, n: 0, flags: 0, id });
  const g = groups.get(id), [lon,lat] = geometry.coordinates;
  g.x += (lon - origin.lon) * origin.kx;
  g.z += (origin.lat - lat) * origin.kz;
  g.n++;
  if (p.보행등유무 === '유') g.flags |= 8;
  if (p.횡단보도종류?.includes('화살표있음')) g.flags |= 1;
  if (p.횡단보도종류?.includes('대각선')) g.flags |= 2;
  if (g.n >= 3) g.flags |= 4;
}

// Group by the municipal ID before rounding. Require a one-to-one match
// even for nearby intersections with the same flags.
const grid = new Map(), unused = new Set();
for (const g of groups.values()) if (g.flags & 8) {
  g.x /= g.n;
  g.z /= g.n;
  unused.add(g);
  const key = Math.floor(g.x) + ',' + Math.floor(g.z);
  if (!grid.has(key)) grid.set(key, []);
  grid.get(key).push(g);
}
assert.equal(unused.size, records.length);
assert.equal(records.length, 6607);
// One half-step in SSIG and half a microdegree in the rounded GeoJSON.
const dx = stepMm / 2000 + .5e-6 * origin.kx;
const dz = stepMm / 2000 + .5e-6 * origin.kz;
let farthest = 0;
for (const [i, { x, z, flags }] of records.entries()) {
  const matches = [];
  for (let a = Math.floor(x-dx); a <= Math.floor(x+dx); a++) {
    for (let b = Math.floor(z-dz); b <= Math.floor(z+dz); b++) {
      for (const g of grid.get(a+','+b) || []) {
        if (Math.abs(x-g.x) <= dx && Math.abs(z-g.z) <= dz && unused.has(g)) matches.push(g);
      }
    }
  }
  assert.equal(matches.length, 1, 'Ambiguous or missing city signal ' + i);
  const g = matches[0];
  assert.equal(flags & 15, g.flags, 'Seoul intersection ' + g.id);
  assert.equal(table.xs[i], Math.fround(x));
  assert.equal(table.zs[i], Math.fround(z));
  assert.equal(table.flags[i], flags);
  unused.delete(g);
  farthest = Math.max(farthest, Math.hypot(x-g.x, z-g.z));
}
assert.equal(unused.size, 0);
console.log('[PASS] Seoul workbook groups', records.length, 'max position difference in metres', farthest.toFixed(3));

const boundary = buildRoadGrid([[1,14,0,54,100,54], [2,12,-180,-57,-120,-57]]);
assert.equal(boundary(10,100).w, 14);
assert.equal(boundary(10,102).w, 14);
assert.equal(boundary(10,102.01), null);
assert.equal(boundary(-154,-101).w, 12);
const parallel = [[1,14,-10,3,20,3], [3,8,30,0,-30,0], [1,20,0,0,0,0]];
assert.equal(buildRoadGrid(parallel).crossing(0,0), false);
assert.equal(buildRoadGrid([...parallel, [4,5,0,-15,0,12]]).crossing(0,0), true);

const segment = (x,z,X,Z,stop=false) => {
  const d = Math.hypot(X-x,Z-z);
  return { x,z,X,Z,d,ux:(X-x)/d,uz:(Z-z)/d,stop };
};
// Mock two touching HDR1 tiles with one segment in several 24 m buckets.
function axis(pieces, reference = 0) {
  const grid = new Map();
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) grid.set(a*131072+b, pieces);
  return signalAxis((x,z) => x === -2000 && z === 0 ? grid : undefined, 0,0,reference);
}
const straight = segment(-6,-18,6,18), theta = Math.atan2(1,3);
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, `${a} versus ${b}`);
near(axis([straight]), theta);
near(axis([segment(6,18,1,3), segment(1,3,-6,-18)]), theta);
near(axis([straight,segment(-18,6,18,-6,true)], Math.PI/2), theta + Math.PI/2);
near(axis([segment(0,-12,0,12),segment(-10,-10,10,10)],.17),.17);
near(axis([segment(0,-2,0,2)],.37),.37);
// Three turning links must not drown out an unambiguous stop bar.
const turns = [0,1,2].map(() => segment(-15,-15,15,15));
near(axis([...turns, segment(-2,0,2,0,true)],.09),0);
near(axis([segment(-3,0,3,0,true),segment(-2.12,-2.12,2.12,2.12,true)],.21),.21);
near(axis([segment(-25,-8,-25,13)],.42),.42);

// A diagonal map segment can put a restored through road on the opposite
// phase. Keep the measured axis and use the closest incoming end to label it.
{
  const grid = new Map([[0, [segment(0,-16,0,16)]]]);
  const bearing = links => signalByte(() => grid, 0, 0, .6, links);
  const through = [2,16, -20,12, 0,12], other = [2,12, 0,35, 0,18];
  assert.equal(bearing([]), 0);
  assert.equal(bearing([other, through]), 128);
  assert.equal(bearing([through, other]), 128);
  assert.equal(bearing([[2,16, 0,0, 28,0]]), 0, 'the outgoing end starts here');
  assert.equal(bearing([[2,16, 1,1, 1,1]]), 0, 'zero length has no bearing');
}

// Check the grid against the original first-match rule. A centroid may
// cross a cell edge, then qualify before a closer, newer cluster.
function brute(points, city) {
  const groups = [];
  for (const { x, z, sig } of points) {
    if (city.some(c => Math.hypot(c.x-x,c.z-z) < 60)) continue;
    const g = groups.find(c => Math.hypot(c.x/c.n-x,c.z/c.n-z) < 40);
    if (g) { g.x += x; g.z += z; g.n++; g.sig += sig; }
    else groups.push({ x, z, sig, n: 1 });
  }
  return groups.map(g => ({ x: g.x/g.n, z: g.z/g.n, sig: g.sig }));
}
const series = xs => xs.map(x => ({ x, z: 0, sig: 1 }));
assert.deepEqual(clusterGaps(series([59,61,100,84]), []),
  [{ x: 68, z: 0, sig: 3 }, { x: 100, z: 0, sig: 1 }]);
assert.deepEqual(clusterGaps(series([-100,-60,-59.999,59.999,60]), series([0])), series([-100,-60,60]));
let seed = 23;
const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2**32;
const points = Array.from({length: 1800}, () => ({
  x: Math.floor(random()*1400)-700, z: Math.floor(random()*1400)-700, sig: +(random() < .6),
}));
assert.deepEqual(clusterGaps(points, points.slice(0,27)), brute(points, points.slice(0,27)));

const city = encodeSignals([{ x: -20, z: 3.5, flags: 73, yawByte: 245 }], 500);
const model = { origin: { lat: 37, lon: 127, kx: 80000, kz: 100000 }, mapRoads: [] };
const sourceRows = { cols: ['isSignalNode','lat','lon'], rows: [[1,37,127.003],[0,37.001,127]] };
const none = () => undefined;
const both = fillGaps(city, sourceRows, model, none);
assert.equal(both.readUInt32LE(12), 1);
assert.equal(both.readUInt32LE(8), 3);
assert.deepEqual(citySignals(both).records, citySignals(city).records);
assert.deepEqual(fillGaps(both, sourceRows, model, none), both);
const offset = Buffer.concat([Buffer.of(1),both,Buffer.of(2)]).subarray(1,-1);
assert.equal(parseSeoulSignals(offset).xs[0], -20);
assert.equal(parseSeoulSignals(offset).zs[0], 3.5);
assert.equal(parseSeoulSignals(city).count, 1);
for (const rows of [[], [[3,37,127]], [[1,37,NaN]], [[1,'37',127]], [[0,0,0]], [[1,37,127]]]) {
  assert.throws(() => fillGaps(both, { ...sourceRows, rows }, model, none));
}
const broken = [both.subarray(0,15), both.subarray(0,-1), Buffer.concat([both, Buffer.of(0)])];
for (const [pos, value] of [[0,0],[4,2],[6,0],[8,0],[12,4]]) {
  const b = Buffer.from(both);
  b.writeUInt16LE(value, pos);
  broken.push(b);
}
for (const b of broken) {
  assert.equal(parseSeoulSignals(b), null);
  assert.throws(() => citySignals(b), /SSIG/);
}
assert.throws(() => encodeSignals([]));
for (const x of [NaN, 30000, -30000]) assert.throws(() => encodeSignals([{ x, z: 0, flags: 8, yawByte: 0 }]));
console.log('[PASS] SSIG grouping, measured axes, grid edges, source separation and repeat builds');

// The fit uses lane links and stop bars. B3 rectangles are a separate
// geometric check. The nearest one can be skew or diagonal, and it
// cannot tell us whether an estimated signal phase is correct.
if (process.argv.includes('--fit')) {
  const { hdNear } = await import('../public/traffic-ext/hd-roads.js');
  const baseline = process.argv.slice(2).find(x => x.startsWith('--compare='));
  const old = baseline && parseSeoulSignals(readFileSync(baseline.slice(10)));
  if (baseline) {
    assert.ok(old);
    assert.deepEqual(old.xs,table.xs,'compare the same locations in the same order');
    assert.deepEqual(old.zs,table.zs);
  }
  const cells = new Map();
  for (let i=0;i<total;i++) {
    const x = Math.floor(table.xs[i]/4000)*4000+2000;
    const z = Math.floor(table.zs[i]/4000)*4000+2000;
    const key = x+','+z;
    if (!cells.has(key)) cells.set(key,{ x,z, indices:[] });
    cells.get(key).indices.push(i);
  }
  const errors = [], prior = [];
  // hdNear includes a 40 m margin. One 4 km square per batch covers
  // every candidate within 25 m even on a tile boundary.
  const fetch0 = globalThis.fetch;
  try {
    globalThis.fetch = async url => new Response(readFileSync(url));
    for (const { x,z,indices } of cells.values()) {
      const { crossings } = await hdNear(x,z,2000);
      for (const i of indices) {
        let nearest = Infinity, angle;
        for (const [cx,cz,dx,dz,w] of crossings) {
          if (w<4) continue;
          const d = (table.xs[i]-cx)**2 + (table.zs[i]-cz)**2;
          if (d<=625 && d<nearest) {
            nearest = d;
            angle = Math.atan2(dx,dz);
          }
        }
        if (angle == null) continue;
        const error = yaw => {
          const delta = (yaw-angle)*180/Math.PI;
          return Math.abs(delta - 90*Math.round(delta/90));
        };
        errors.push(error(table.yaws[i]));
        if (old) prior.push(error(old.yaws[i]));
      }
    }
  } finally { globalThis.fetch = fetch0; }
  assert.ok(errors.length,'no matching B3 crossings');
  function report(values) {
    return { locations:values.length,
      meanDegrees:+(values.reduce((a,b)=>a+b,0)/values.length).toFixed(3),
      atLeast30:values.filter(a=>a>=30).length };
  }
  if (old) console.log('Prior B3 alignment', report(prior));
  console.log('B3 alignment',report(errors));
  if (old) console.log('Changed by more than one degree', {
    closer:errors.filter((v,i)=>v+1<prior[i]).length,
    farther:errors.filter((v,i)=>v>prior[i]+1).length,
  });
}
