import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dockDirectory, readDocks } from '../public/phone/regional-docks.js';
import { rentalPoints, inSeoulRange } from '../scripts/regional-amenities/bake-docks.mjs';
import { bicycles } from '../scripts/regional-amenities/cycle-access.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';

const read = path => JSON.parse(readFileSync(path));
const data = read('public/data/regional-docks.json');
const source = read('data/amenities/regional-dock-names.json');

test('only archived rentals in the matching district are reachable', () => {
  const areas = loadAreas(), rentals = bicycles(O);
  assert.deepEqual(rentalPoints(source, areas, rentals), data);
  const one = { ...source, rows:source.rows.slice(0,1) };
  assert.throws(() => rentalPoints(one, areas, rentals.filter(p => !p.rental)), /register/);
  assert.throws(() => rentalPoints({ ...one, id:15017318 }, areas, rentals), /source/);
  const dry = () => [0,0,0,0];
  const wrong = { names:['','서울 종로구'], at:() => 1 };
  assert.throws(() => rentalPoints(one, wrong, rentals, dry), /directory/);
  assert.throws(() => rentalPoints(one, areas, rentals, () => [0,13,0,0]), /directory/);
});

test('interactions and map pins match exhaustive search at every regional dock', () => {
  const query = dockDirectory(data);
  const all = [];
  for (let i = 0; i < data.points.length; i += 3) {
    const [x,z,name] = data.points.slice(i,i+3);
    assert.ok(!inSeoulRange({x,z},2000));
    all.push({ x,z,name });
  }
  assert.ok(all.length > 800);
  for (const origin of all) {
    const reference = all.map(p => [Math.hypot(p.x-origin.x,p.z-origin.z),p])
      .filter(([d]) => d < 2000).sort((a,b) => a[0]-b[0]).slice(0,16);
    const result = query(origin);
    assert.deepEqual(result,reference);
    assert.deepEqual(result[0],[0,origin]);
  }
});

test('radius and tie handling use unrounded game distances', () => {
  const query = dockDirectory({ version:1, points:[
    0,-2000,'outside north', -29,0,'west', 29,0,'east', 0,30,'boundary', 0,2000,'outside south',
  ] });
  assert.deepEqual(query({x:0,z:0}).map(([d,p]) => [d,p.name]),
    [[29,'west'],[29,'east'],[30,'boundary']]);
  for (const points of [[0,0], [0,0,'<tag>'], [0,3,'A',0,2,'B'], [0,NaN,'x']]) {
    assert.throws(() => dockDirectory({version:1,points}), /Invalid/);
  }
});

test('the loader rejects malformed and oversized decoded responses', async () => {
  await assert.rejects(readDocks(new Response('', { status:503 })), /unavailable/);
  await assert.rejects(readDocks(new Response('x'.repeat(65537))), /Oversize/);
  await assert.rejects(readDocks(new Response('{"version":2}')), /Invalid/);
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.subarray(0, 100));
      controller.enqueue(bytes.subarray(100));
      controller.close();
    }
  });
  const query = await readDocks(new Response(body));
  assert.equal(query({ x:82196, z:208566 })[0][1].name, '거창군청');
});
