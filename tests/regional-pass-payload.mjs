import assert from 'node:assert/strict';
import {closure,localImports,payload,summarize} from '../scripts/regional-pass/payload.mjs';

const example = [
  "import {catalog} from './reader.js';",
  "export {load} from './load.js';",
  "import './init.js';",
  "import {setPin} from '../map-pins.js';",
  "const next = () => import('./detail.js');",
  "const retry = () => import('./detail.js');"
].join('\n');
assert.deepEqual(localImports(example),{
  statics:['reader.js','load.js','init.js','../map-pins.js'],
  deferred:['detail.js']
});
const graph = new Map([
  ['a',{statics:['b','c'],deferred:['d'],raw:12,gzip:10}],
  ['b',{statics:['a'],deferred:[],raw:9,gzip:8}],
  ['c',{statics:['b'],deferred:[],raw:21,gzip:17}],
  ['d',{statics:['c'],deferred:[],raw:103,gzip:49}]
]);
assert.deepEqual(closure(graph,['a']),['a','b','c']);
assert.deepEqual(closure(graph,['a'],{dynamic:true}),['a','b','c','d']);
assert.deepEqual(closure(graph,['b','b']),['a','b','c']);
assert.deepEqual(summarize(graph,['a','b','a']),{raw:21,gzip:18});
assert.throws(()=>closure(graph,['missing']),/Missing/);
assert.throws(()=>summarize(graph,['missing']),/Unknown/);

const {dormant,views,data,code} = payload();
assert.deepEqual(dormant,[]);
assert.ok(views['bus-more'].js.includes('rail-relay.js'));
assert.ok(!views['bus-restore'].js.includes('rail-relay.js'));
assert.ok(views['bus-relay-restore'].gzip<=22000);
assert.deepEqual(views['bus-relay-restore'].files,['transit-bus.json']);
assert.deepEqual(views.open.files,[]);
assert.deepEqual(views.open.js,['../map-pins.js','catalog.js','index.js','planner.js','progress.js']);
assert.equal(views.open.requests,5);
// Restoring a saved checkpoint with a plan must not wait on route search.
assert.ok(!code['index.js'].deferred.includes('circuit.js'));
assert.ok(!code['index.js'].deferred.includes('itinerary-search.js'));
assert.ok(code['../map-pins.js'].gzip>0);
assert.ok(views.open.gzip<=10000);
assert.deepEqual(views.directory.files,['atlas.json']);
assert.ok(views.directory.gzip<=15000);
assert.deepEqual(views.directions.files,[]);
assert.ok(views.directions.gzip<=4000);
assert.equal(views.directory.js.includes('market-itinerary.js'),false);

const themes = new Map([
  ['bus','transit-bus.json'],
  ['delivery','market-circuits.json'],
  ['tourism','heritage-tourism.json'],
  ['trails','heritage-trails.json'],
  ['ferry','port-yeosu.json']
]);
assert.deepEqual(new Set(Object.keys(data)),new Set(['atlas.json','summits.json',...themes.values()]));
assert.ok(data['summits.json'].gzip<=8500);
assert.deepEqual(views['summit-detail'].files,['summits.json']);
assert.ok(views['summit-detail'].gzip<=8500);
assert.ok(views['summit-detail'].js.includes('summits.js'));
assert.ok(!views['trails-more'].js.includes('summits.js'));
assert.deepEqual(views['scenic-full'].files,['heritage-trails.json','summits.json']);
assert.ok(views['scenic-full'].gzip<=18000);
assert.deepEqual(views['summit-restore'].files,['summits.json']);
assert.ok(views['summit-restore'].gzip<=22000);
for (const [category,file] of themes) {
  const base = views[category];
  const extra = views[category+'-more'];
  const plan = views[category+'-plan'];
  const resume = views[category+'-restore'];
  assert.deepEqual(base.js,[category+'.js']);
  assert.equal(base.requests,1);
  assert.ok(base.gzip<=4000);
  assert.ok(extra.js.includes('browse.js'));
  assert.deepEqual(extra.files,[file]);
  assert.deepEqual(resume.files,[file]);
  assert.ok(!resume.js.includes('browse.js'));
  assert.ok(!resume.js.includes('atlas-sheet.js'));
  assert.ok(!resume.js.includes('plan-sheet.js'));
  assert.ok(!resume.js.includes(category+'.js'));
  if (category === 'delivery') {
    for (const name of ['market-calendar.js', 'market-rank.js']) {
      assert.ok(!resume.js.includes(name), 'an existing route has no need for ' + name);
      assert.ok(extra.js.includes(name), 'charge the listing for ' + name);
    }
    assert.ok(resume.js.includes('market-records.js'), 'validate the saved route against the full pack');
  }
  assert.deepEqual(plan.files,[]);
  assert.ok(plan.js.includes('plan-sheet.js'));
  assert.equal(plan.js.includes('market-itinerary.js'),category==='delivery');
  assert.ok(data[file].gzip<=8500);
  assert.ok(extra.gzip<=18000);
  assert.ok(resume.gzip<=22000);
  assert.ok(plan.gzip<=9000);
  for (const chunk of plan.js) {
    assert.ok(!extra.js.includes(chunk));
    assert.ok(!base.js.includes(chunk));
    assert.ok(!views.open.js.includes(chunk));
    assert.ok(code[chunk]);
  }
}
console.log('Optional module graph, data isolation and per-view transfer budgets passed');
