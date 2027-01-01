import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { createRailCore,STAMP_R } from '../public/journey/rail-core.js';
import { planTransfer } from '../public/journey/rail-transfer-core.js';
import { readPlan,savePlan,nextTarget,replanIndex,KEY } from '../public/journey/rail-transfer-pin.js';
import { stationPicker,displayStation } from '../public/journey/rail-transfer-picker.js';
import { xz } from '../scripts/lib/korea-cells.mjs';

const project = (a,b)=>xz(b,a);
const saved = {rail:{'강릉':125}}, before = JSON.stringify(saved);
const rail = createRailCore(RAIL_DATA,project,saved);
const find = n=>rail.stations.find(s=>s.name===n);
const from = find('문경'), to = find('벌교');
const dict = JSON.parse(readFileSync(new URL('../public/i18n/en.json',import.meta.url)));
const lang = {on:true,en:s=>dict[s]};
const picker = stationPicker(rail.stations,from,lang);
assert.equal(picker.nearest,from);
assert.equal(picker.find(' 문경역 ')[0].station,from);
assert.equal(picker.find('MUNGYEONG Station')[0].station,from);
assert.equal(picker.find('Cheonan Asan')[0].station,find('천안아산'));
assert.equal(picker.find('KTX 경부선').length,rail.lines.find(l=>l.id==='ktx-gyeongbu').st.length);
assert.equal(picker.find('SRT Honam Line').length,rail.lines.find(l=>l.id==='srt-honam').st.length);
assert.equal(picker.find('not-a-station').length,0);
// A rail journey can move the player while the same directory stays open.
// Only new lookups and the explicit nearest-station action should resample.
{
  const pos = {x:from.x,z:from.z};
  const live = stationPicker(rail.stations,pos,lang);
  const first = live.find('');
  assert.equal(first[0].station,from);
  const destination = live.find(displayStation(to,lang))[0];
  assert.equal(destination.station,to);
  assert.ok(destination.distance>0);
  Object.assign(pos,{x:to.x,z:to.z});
  assert.equal(first[0].station,from);
  assert.equal(live.nearest,to);
  assert.equal(live.find('')[0].distance,0);
  assert.equal(live.find(displayStation(to,lang))[0],destination,'reuse the translated entry');
  const change = find('충주');
  Object.assign(pos,{x:change.x+3,z:change.z+4});
  const matches = live.find('충북선');
  assert.equal(matches[0].station,change);
  assert.equal(matches[0].distance,5);
  assert.equal(live.nearest,change);
}
for (const s of rail.stations) {
  const name = displayStation(s,lang);
  assert.ok(name && !/[가-힣]/.test(name));
  assert.ok(picker.find(name).some(row=>row.station===s),name);
  assert.ok(picker.find(displayStation(s,{on:false})).some(row=>row.station===s),s.name);
}
for (const l of rail.lines) assert.ok(dict[l.name],l.name);
for (const file of ['directory','picker']) {
  const js = readFileSync(new URL('../public/journey/rail-transfer-'+file+'.js',import.meta.url),'utf8');
  for (const [,key] of js.matchAll(/'([가-힣][^']+)'/g)) assert.ok(dict[key],key);
}

let raw;
const storage = {
  setItem(k,value) { assert.equal(k,KEY); raw=value; },
  getItem(k) { assert.equal(k,KEY); return raw; },
  removeItem(k) { assert.equal(k,KEY); raw=null; }
};
const blocked = { getItem(){throw Error('private');}, setItem(){throw Error('private');} };
for (const fast of [false,true]) {
  const route = planTransfer(rail,from,to,fast);
  assert.ok(route.legs.length>=3);
  const outside = {x:from.x+STAMP_R+1,z:from.z};
  const start = nextTarget(route,0,outside);
  assert.equal(start.stop,from);
  assert.equal(nextTarget(route,0,to).index,0,'cannot skip an interchange');
  assert.equal(savePlan(route,0,blocked),false);
  assert.equal(readPlan(rail,blocked),null);
  let index=0;
  for (const place of [from,...route.legs.map(l=>l.to)]) {
    assert.ok(savePlan(route,index,storage));
    assert.ok(raw.length<512,'short tab bookmark');
    // Reconstruct objects as a page reload would.
    const restored = readPlan(createRailCore(RAIL_DATA,project,saved),storage);
    assert.equal(restored.route.fast,fast);
    assert.equal(restored.index,index);
    assert.equal(nextTarget(restored.route,index,outside).index,index);
    if (index===route.legs.length) {
      const edge = {x:to.x+STAMP_R+1,z:to.z};
      const approaching = nextTarget(restored.route,index,edge);
      assert.equal(approaching.stop.name,to.name);
      assert.equal(approaching.index,index);
      assert.equal(nextTarget(restored.route,index,{...edge,x:to.x+STAMP_R-1}).stop,undefined);
    }
    const next = nextTarget(restored.route,index,place);
    assert.equal(next.index,++index);
    assert.equal(next.stop?.name,route.legs[index-1]?.to.name);
    assert.equal(nextTarget(restored.route,index,place).index,index,'reopen must not advance again');
  }
  assert.ok(savePlan(route,index,storage));
  assert.equal(nextTarget(route,index,to).stop,undefined);
  const changed = JSON.parse(raw);
  changed[4][0][0] = 'retired-service';
  raw = JSON.stringify(changed);
  assert.equal(readPlan(rail,storage).index,0);
  assert.ok(savePlan(null,0,storage));
  assert.equal(readPlan(rail,storage),null);
}
// Platform signs can be separate from the journey exits. A saved plan
// should advance at either point, even if this station was stamped before.
const signs = JSON.parse(readFileSync(new URL('../public/data/small-stations.json',import.meta.url))).s;
let separate = 0;
for (const [name,,x,z] of signs) {
  const station = find(name);
  if (!station) continue;
  const route = planTransfer(rail,station,from===station?to:from);
  assert.equal(nextTarget(route,0,{x,z}).index,1,name+' departure');
  if (Math.hypot(x-station.x,z-station.z)<STAMP_R) continue;
  separate++;
  const boundary = {x:x+Math.sign(x-station.x)*STAMP_R,z};
  assert.equal(nextTarget(route,0,boundary).index,0,name+' radius');
  const shifted = {...route,start:{...station,x:station.x+10}};
  assert.equal(nextTarget(shifted,0,{x,z}).index,0,name+' stale platform');
  const inbound = planTransfer(rail,from,station);
  assert.equal(nextTarget(inbound,inbound.legs.length,{x,z}).stop,undefined,name+' arrival');
}
assert.equal(separate,5);
// Osong now has a one-change option via Yeongju. The fastest route
// still uses both old interchanges. A pre-expansion bookmark in fewest-
// changes mode must not silently skip the new interchange on reload.
const osong = find('오송'), cheoram = find('철암');
const fewer = planTransfer(rail,osong,cheoram,false);
const quicker = planTransfer(rail,osong,cheoram,true);
assert.deepEqual(fewer.legs.map(l=>l.to.name),['영주','철암']);
assert.equal(fewer.legs[0].line.id,'cy');
assert.deepEqual(quicker.legs.map(l=>l.to.name),['제천','동백산','철암']);
assert.ok(quicker.seconds<fewer.seconds);
assert.equal(replanIndex(quicker,2,fewer),0);
assert.ok(savePlan({...quicker,fast:false},2,storage));
const migrated = readPlan(rail,storage);
assert.equal(migrated.index,0);
assert.equal(migrated.route.legs[0].to.name,'영주');
assert.ok(savePlan(quicker,2,storage));
assert.equal(readPlan(rail,storage).index,2);

// Seodaejeon keeps the same two changes under both preferences.
const transfer = planTransfer(rail,find('서대전'),cheoram);
assert.equal(transfer.legs[1].to.name,'동백산');
assert.ok(savePlan(transfer,2,storage));
const resumed = readPlan(rail,storage);
const [,,x,z] = signs.find(s=>s[0]==='동백산');
assert.equal(nextTarget(resumed.route,1,{x,z}).stop.name,'제천','do not skip a change');
assert.equal(nextTarget(resumed.route,resumed.index,{x,z}).stop.name,'철암');

// Re-selecting the same arrival or changing preference at Dongbaeksan
// must not send the traveller back to Seodaejeon. A finished trip can restart.
for (const fast of [false,true]) {
  const replanned = planTransfer(rail,transfer.start,transfer.end,fast);
  const index = replanIndex(resumed.route,resumed.index,replanned);
  assert.equal(index,2);
  assert.equal(nextTarget(replanned,index,{x,z}).stop.name,'철암');
  const done = transfer.legs.length+1;
  assert.equal(replanIndex(transfer,done,replanned),0);
}
assert.equal(replanIndex(null,2,transfer),0);
assert.equal(replanIndex(transfer,2,planTransfer(rail,transfer.end,transfer.start)),0);
assert.equal(replanIndex(transfer,2,planTransfer(rail,transfer.start,find('동백산'))),0);
const slow = planTransfer(rail,find('오송'),find('부산역'));
const other = { ...slow, legs:slow.legs.map(leg=>({...leg,line:rail.lines.find(l=>l!==leg.line && l.st.includes(slow.start) && l.st.includes(slow.end))})) };
assert.equal(replanIndex(slow,1,other),0,'different line resets progress');

for (raw of ['{','null','[1,2,3]',JSON.stringify(['문경','벌교',false,100,[]]),' '.repeat(4097)]) {
  assert.equal(readPlan(rail,storage),null);
}
assert.equal(JSON.stringify(saved),before);
console.log('[PASS] Station and line search, saved directions, reload, denied storage, no stamp side effects');
