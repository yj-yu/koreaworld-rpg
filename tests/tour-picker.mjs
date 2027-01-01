import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { tourCatalog, nearestUnfinished, label } from '../public/journey/tour-catalog.js';
import { tourPicker } from '../public/journey/tour-picker.js';
import { createTourCore } from '../public/journey/tour-core.js';
import { xz } from '../scripts/lib/korea-cells.mjs';

let projections = 0;
const tours = tourCatalog(CITY_DATA.cities, (lat,lon) => {
  projections++;
  return xz(lon,lat);
});
const saved = {};
const core = createTourCore(tours,saved);
const {done} = core.saved;
const damyang = core.byId('전남 담양군');
let selection;
function card(p = damyang) {
  return tourPicker(tours,done,p.x,p.z,selection,v=>{selection=v;},id=>core.start(id),
    d=>Math.round(d)+'m',core.saved.paused);
}
const find = (view,text) => view.btns.find(([name])=>name.startsWith(text));
assert.equal(card().btns[0][0], '🚌 담양');
assert(projections <= 160+12, 'preview only expands three routes');
done[damyang.id] = 1;
assert(!find(card(),'🚌 담양'));
delete done[damyang.id];
assert.equal(new Set(tours.map(label)).size,160);

assert(core.byId('부산').matches('m'), 'food markets are markets');
assert(core.byId('대전').matches('g'), 'photography at a park');
assert(core.byId('경북 경주시').matches('h'));
assert(!core.byId('경북 경주시').matches('b'));
find(card(),'🔎')[1]();
const filters = card();
assert.equal(filters.btns.length,7);
const expected = [
  t=>t.stops.length===3,
  t=>t.matches('h') || t.matches('tomb'),
  ...['m','a','g','b'].map(k=>t=>t.matches(k)),
];
for (const [index,match] of expected.entries()) {
  filters.btns[index][1]();
  const seen = [];
  for (let i=0;i<27;i++) {
    const page = card();
    assert(page.btns.length<=9);
    for (const [text,,browse] of page.btns) if (!browse) seen.push(text.slice('🚌 '.length));
    const next = find(page,'다음 도시');
    if (!next) break;
    next[1]();
  }
  assert.deepEqual(new Set(seen),new Set(tours.filter(match).map(label)));
  assert.equal(seen.length,new Set(seen).size);
  assert(core.byId('부산').matches('m'), 'food markets are markets');
assert(core.byId('대전').matches('g'), 'photography at a park');
assert(core.byId('경북 경주시').matches('h'));
assert(!core.byId('경북 경주시').matches('b'));
find(card(),'🔎')[1]();
}
find(card(),'🗺️')[1]();

// For every stop, a resumed preview, achievement marker and real map target must agree.
for (const t of tours) {
  for (const stop of t.stops) {
    core.start(t.id);
    const ev = core.step(stop.x,stop.z);
    if (ev.done) break;
    const target = ev.next.stop;
    core.stop();
    const paused = core.saved.paused;
    const p = t.target(paused[t.id]);
    assert.equal(p.x,target.x);
    assert.equal(p.z,target.z);
    assert.equal(nearestUnfinished(tours,done,p.x,p.z,paused),t);
    const home = card(p);
    assert(home.desc.includes('다음 지점까지 0m'));
    find(home,'⏸')[1]();
    const resume = card(p);
    assert(resume.desc.includes('✅'));
    find(resume,'▶ ')[1]();
    assert.equal(core.next().stop.name,target.name);
    assert.equal(core.step(stop.x,stop.z),null);
    selection = null;
  }
}
assert.equal(Object.keys(done).length,160);
assert.equal(card().got,true);
assert.equal(find(card(),'⏸'),undefined);
assert.equal(card().btns[0][0],'🚌 담양');

// A replay can be paused too. Rank from actual stops independently of
// the packed lookup and traverse every page through the real callbacks.
{
  const completed = {}, paused = {}, expected = [];
  for (const [i,t] of tours.entries()) {
    if (i%4 === 0) completed[t.id] = 1;
    if (i%3 !== 0) continue;
    const stops = t.stops;
    paused[t.id] = [stops.at(-1).name,stops[0].name];
    expected.push({ id:t.id, replay:i%4 === 0,
      distance:Math.hypot(stops[1].x-damyang.x,stops[1].z-damyang.z) });
  }
  expected.sort((a,b)=>a.replay-b.replay || a.distance-b.distance);
  const original = JSON.stringify({completed,paused});
  let view = {paused:true};
  const ids = [];
  const show = () => tourPicker(tours,completed,damyang.x,damyang.z,view,
    v=>{view=v;},id=>ids.push(id),Math.round,paused);
  for (let p = 0; p < Math.ceil(expected.length/6); p++) {
    const page = show();
    for (const [,select,browse] of page.btns) if (!browse) select();
    const next = find(page,'다음 도시');
    if (next) next[1]();
    else assert.equal(ids.length,expected.length);
  }
  assert.deepEqual(ids,expected.map(t=>t.id));
  assert.equal(JSON.stringify({completed,paused}),original);
  view = {key:'전남'};
  const first = show().desc;
  for (const page of [-1,1.5,NaN]) {
    view = {key:'전남',page};
    assert.equal(show().desc,first);
  }
}

// Scan the national catalogue at most once for bulk restore. District
// entries are validated later without opening any province packs.
{
  const paused = {};
  for (const t of tours) paused[t.id] = [t.stops[0].name];
  const districts = tours.map(t => 'district:' + t.id);
  for (const id of districts) paused[id] = ['A'];
  let reads = 0;
  const indexed = tours.map(t => ({
    get id() { reads++; return t.id; },
    size: t.size, hasStop: name => t.hasStop(name),
  }));
  const before = projections;
  const game = createTourCore(indexed,{ tour:{ paused } },() => assert.fail('unexpected request'));
  assert(reads <= tours.length);
  assert.equal(projections,before);
  assert.deepEqual(game.saved.paused,paused);
  for (const id of districts) assert.deepEqual(game.progress(id),['A']);
  for (const route of tours) {
    const session = createTourCore(tours,{ tour:{ paused: { [route.id]: paused[route.id] } } });
    session.start(route.id);
    assert.equal(session.next().i,1);
    for (const s of route.stops.slice(1)) assert.ok(session.step(s.x,s.z));
    assert.equal(session.active,null);
    assert.ok(session.saved.done[route.id]);
  }
}
console.log('Tour picker themes, progress markers, distances and replays passed');
