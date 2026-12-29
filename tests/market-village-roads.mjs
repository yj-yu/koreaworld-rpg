// node tests/market-village-roads.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkEdge } from '../src/traffic/road-graph.js';
import { dryRoad, walkingRoads } from '../scripts/journey/fair-roads.mjs';
import { villages } from '../scripts/regional-services/hamlets.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';
import { createErrands } from '../public/journey/errand-core.js';

function graph() {
  const nodes = [[],[],[],[],[]];
  const edges = [
    mkEdge(0,0,1,3,8,[0,0,100,0,100,100]),
    mkEdge(1,1,2,3,8,[100,100,300,100]),
    mkEdge(2,2,3,3,8,[300,100,600,100]),
    mkEdge(3,4,3,3,8,[600,220,600,100])
  ];
  return { nodes,edges };
}
const site = { x:600,z:115 };
const start = { x:20,z:5 };
const walk = g => walkingRoads(g,()=>true)(site);
assert.equal(walk(graph())(start),700);
assert.equal(walk(graph())({x:600,z:205}),90);
assert.equal(walk(graph())({x:20,z:16}),Infinity);
assert(!walkingRoads(graph(),()=>true)({x:600,z:250}));
for (const prop of ['bridge','dead','tun','ys']) {
  const g = graph();
  g.edges[1][prop] = true;
  assert.equal(walk(g)(start),Infinity);
}
for (const c of [0,1,5]) {
  const g = graph();
  g.edges[1].c = c;
  assert.equal(walk(g)(start),Infinity);
}
// Even a crossing or a coincident point is not a junction without a shared node.
const split = graph();
split.edges[1].u = split.nodes.push([])-1;
assert.equal(walk(split)(start),Infinity);
for (const code of [13,255]) {
  const shore = x => Array(4).fill(x > 180 && x < 220 ? code : 0);
  const walk = walkingRoads(graph(), e => dryRoad(e, shore));
  assert.equal(walk(site)(start),Infinity);
}

const read = key => JSON.parse(readFileSync('public/data/country/'+key+'.json'));
const targets = Object.assign({}, ...['fair-errands','fair-errands-east','fair-errands-south'].map(read));
const locate = boundaryTowns();
const gates = new Map();
for (const v of villages()) if (v.gate && v.houses >= 10 && v.yards.length >= 3) {
  const x = Math.round(v.gate.x), z = Math.round(v.gate.z);
  if (locate(x,z) === v.area && locate(v.x,v.z) === v.area) gates.set(x+','+z,v.area);
}
let n = 0;
const areas = new Set();
for (const [name,location,,x,z] of read('fivedays').markets) {
  const [sido,county,town] = location.split('|'), city = sido + ' ' + county.split(' ')[0];
  const key = ['fair',city,town,name].join('/');
  const row = targets[key];
  if (!row?.[3].endsWith(' village entrance')) continue;
  n++;
  areas.add(city);
  assert.equal(gates.get(row[0]+','+row[1]),location);
  assert.equal(row[2],town+' 마을 입구');
  assert.match(row[3],/^[A-Z][A-Za-z]+-(eup|myeon) village entrance$/);
  assert(Math.hypot(row[0]-x,row[1]-z) <= 1600);
  // A live transfer cannot reuse a prior stop after leaving this fair.
  let reads = 0;
  const task = createErrands({}, {}, ()=>0, async k => {
    reads++;
    assert.equal(k,key);
    return row.slice(0,3);
  });
  const offer = () => task.offer(null,x,z,'today',{sido,county,town,name},[{id:city,spots:[]}]);
  assert.equal(offer(),null);
  assert.equal(offer(),null);
  await Promise.resolve();
  const parcel = offer();
  assert.equal(parcel.to,row[2]);
  assert.equal(reads,1);
  task.cancel();
  assert.equal(task.accept(parcel,0,'today'),null);
}
assert(n >= 48 && areas.size >= 35);
console.log(n,'gate deliveries in',areas.size,'districts. Disconnected roads and water excluded.');
