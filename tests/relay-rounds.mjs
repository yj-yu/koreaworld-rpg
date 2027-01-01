import { encode, decode, merge, validate } from '../public/journey/save-code.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build, encodePairs, matchDistrict } from '../scripts/regional-relay/rounds.mjs';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';
import { loadRegion, savedRoute } from '../public/journey/regional-pass/relay/packs.js';
import { deliveryCount, rounds } from '../public/journey/regional-pass/relay/rounds.js';
import { orderPack, packProgress } from '../public/journey/regional-pass/relay/dispatch.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { journeyRows } from '../public/journey/regional-pass/access/packs.js';
import { cultureStops, findCulture } from '../public/journey/regional-pass/access/culture.js';
import { createCityCore } from '../public/journey/city-core.js';
import { openDesk } from '../public/journey/regional-pass/relay/sheet.js';
import { requests, restore } from '../public/journey/regional-pass/catalog.js';

const table = new URL('../public/journey/regional-pass/relay/round-pairs.js',import.meta.url);
assert.equal(await readFile(table,'utf8'),await build());
const toXZ = (lat,lon)=>[lon*88237,-lat*110950];
const pos = s=>toXZ(s[2],s[3]);
const distance = (a,b)=>Math.hypot(...pos(a).map((x,i)=>x-pos(b)[i]));
const coverage = new Set();
const seen = new Set(), districts = new Set(), originals = new Set();
const linked = new Set(), reused = new Set(), towns = new Set(), mail = [];
let checkpoints = 0;
for (const region of REGIONS) {
  const pack = await loadRegion(region);
  const source = new URL('../public/journey/regional-pass/access/culture/'+region.id+'.json',import.meta.url);
  const text = await readFile(source,'utf8');
  const culture = JSON.parse(text);
  const reversed = pack.slice().reverse();
  assert.deepEqual(encodePairs(region,pack),encodePairs(region,reversed));
  const loops = rounds(region,pack);
  assert.deepEqual(loops,rounds(region,reversed));
  assert.equal(deliveryCount(region),pack.length+loops.length);
  const all = [...pack,...loops];
  mail.push(...all.map(r=>r.id));
  assert.ok(loops.some(r=>r.secondDistrict!==r.district));
  assert.equal(new Set(all.map(row=>row.id)).size,all.length);
  for (const town of region.districts) {
    const subset = rounds(region,pack,town);
    assert.deepEqual(subset,loops.filter(row=>row.district===town.id));
    assert.ok(subset.every(row=>row.name.startsWith(town.name) && row.en.startsWith(town.en)));
  }
  const done = new Set(loops.map(row=>row.id));
  assert.equal(packProgress(all,done).completed,loops.length);
  for (const mode of ['near','daily','short']) {
    const order = orderPack(all,{mode,done,origin:[36,127],day:'2026-12-31'});
    assert.equal(order.length,all.length);
    assert.ok(order.slice(0,pack.length).every(r=>!done.has(r.id)));
  }
  for (const row of loops) {
    assert.match(row.id,/^rel-(?:q\d+|jj-jeju|jj-seogwipo)-[a-f0-9]{24}$/);
    assert.ok(!seen.has(row.id));
    seen.add(row.id);
    const cross = row.secondDistrict!==row.district;
    if (cross) {
      const other = region.districts.find(d=>d.id===row.secondDistrict);
      assert.ok(row.name.includes(other.name) && row.en.includes(other.en));
      const pair = [row.district,row.secondDistrict].sort().join('/');
      assert.ok(!linked.has(pair));
      linked.add(pair);
      towns.add(row.district);
      towns.add(row.secondDistrict);
      const requested = [];
      const byStop = await journeyRows(row,undefined,async url=>{
        const id = url.pathname.split('/').pop().split('.')[0];
        requested.push(id);
        const stop = row.stops[id===row.district ? 0 : 3];
        return {version:1,rows:[[id,'info','안내소',stop[2],stop[3]]]};
      });
      assert.deepEqual(requested,[row.district,row.secondDistrict]);
      const [a,b] = requested;
      assert.deepEqual(byStop.map(list=>list[0][0]),[a,a,a,b,b,b,a]);
      assert.equal(byStop[0],byStop[6]);
    } else districts.add(row.district);
    const stops = row.stops;
    assert.equal(stops.length,7);
    assert.equal(stops[6],stops[0]);
    let length = 0;
    for (let i=0; i<6; i++) {
      for (let j=0; j<i; j++) {
        assert.notEqual(stops[i][0],stops[j][0]);
        assert.ok(distance(stops[i],stops[j])>2*reach);
      }
      const gap = distance(stops[i],stops[i+1]);
      length += gap;
      if (i===2 || i===5) assert.ok(gap<=12000);
    }
    assert.ok(length<=40000);
    const expected = [];
    for (const [start,tail] of [[0,row.id.slice(-24,-12)],[3,row.id.slice(-12)]]) {
      const district = start===0 ? row.district : row.secondDistrict;
      const leg = pack.find(r=>r.id==='rel-'+district+'-'+tail);
      assert.deepEqual(stops.slice(start,start+3),leg.stops);
      const used = cross ? reused : originals;
      assert.ok(!used.has(leg.id));
      used.add(leg.id);
      expected.push(cultureStops(culture,region.id,leg));
    }
    const mode = Number(!!expected[0].length)+2*Number(!!expected[1].length);
    coverage.add(mode);
    const groups = cultureStops(culture,region.id,row);
    if (!mode) assert.deepEqual(groups,[]);
    else {
      assert.equal(groups.length,7);
      assert.equal(groups[0],groups[6]);
      for (let i=0; i<2; i++) {
        assert.deepEqual(groups.slice(i*3,i*3+3),expected[i].length ? expected[i] : [[],[],[]]);
      }
    }
    let calls = 0;
    const result = await findCulture(row,new AbortController().signal,ko=>ko,async url=>{
      assert.equal(url.href,source.href);
      calls++;
      return new Response(text);
    });
    assert.equal(calls,1);
    assert.deepEqual(result.groups,groups);

    const prior = {label:'previous'};
    const map = {dest:prior};
    let saved = {passMail:[pack[0].id],passStamps:['other']};
    const ctx = {saved,save(){},map:()=>map,toXZ,english:()=>true};
    let pass = createPass(ctx);
    assert.ok(pass.start('relay',row));
    for (const [index,stop] of stops.entries()) {
      assert.deepEqual(saved.passMail,[pack[0].id]);
      assert.deepEqual(saved.passTrip,{category:'relay',id:row.id,index});
      if (index===3 || index===6) {
        pass.stop({dispose:true});
        assert.equal(map.dest,prior);
        // Mirrors the JSON round trip through koreaCityStamps on a cold launch.
        const city = createCityCore({cities:[]},toXZ,JSON.parse(JSON.stringify(saved)));
        saved = ctx.saved = city.saved;
        pass = createPass(ctx);
        assert.ok(await restore(pass,saved.passTrip,new Map()));
        assert.equal(map.dest,prior);
        pass.point(true);
      }
      assert.equal(map.dest.label,stop[1]);
      assert.ok(pass.step(...pos(stop)));
      assert.equal(pass.step(...pos(stop)),false);
      checkpoints++;
    }
    assert.equal(map.dest,prior);
    assert.equal(saved.passTrip,undefined);
    assert.deepEqual(saved.passMail,[pack[0].id,row.id]);
    assert.deepEqual(saved.passStamps,['other']);
    assert.ok(pass.start('relay',row));
    for (const stop of stops) assert.ok(pass.step(...pos(stop)));
    assert.equal(saved.passMail.length,2);
  }
}
assert.deepEqual(coverage,new Set([0,1,2,3]));
assert.equal(seen.size-linked.size,264);
assert.equal(linked.size,94);
assert.equal(reused.size,188);
assert.equal(mail.length,1084);
const snapshot = {passMail:mail};
assert.deepEqual((await decode(await encode(snapshot))).data,snapshot);
assert.deepEqual(merge({passMail:mail.slice(0,990)},{passMail:mail.slice(970)}),snapshot);
assert.throws(()=>validate({passMail:Array.from({length:1201},(_,i)=>'rel-'+i)}));
console.log(linked.size,'intercity rounds across',towns.size,'towns');
assert.equal(districts.size,138);
assert.equal(originals.size,528);
const region = REGIONS[0];
const pack = await loadRegion(region);
const [round] = rounds(region,pack);
const collision = pack.slice();
collision[0] = collision[1];
assert.throws(()=>encodePairs(region,collision),/Ambiguous/);
assert.throws(()=>rounds(region,collision),/out of date/);
assert.deepEqual(matchDistrict(pack.slice(0,1)),[]);
const unknown = round.id.slice(0,-12)+'000000000000';
assert.equal(await savedRoute(unknown,{read:async()=>pack}),undefined);
const controller = new AbortController();
await assert.rejects(savedRoute(round.id,{signal:controller.signal,read:async()=>{
  controller.abort();
  return pack;
}}),{name:'AbortError'});
console.log(seen.size,'rounds,',checkpoints,'checkpoints, replay and cancellation passed');

// Exercise the real sheet callbacks, including the Korean and English
// labels, without requiring a renderer or a network for every province.
for (const en of [false,true]) {
  const t = (ko,english)=>en ? english : ko;
  const nodes = [];
  const el = (tag,text)=>{
    const n = {tag,text,value:'',setAttribute(k,v){this[k]=v;},replaceChildren(){}};
    nodes.push(n);
    return n;
  };
  const button = (text,go)=>Object.assign(el('button',text),{go});
  const ctx = {saved:{},map:()=>null,save(){},english:()=>en,toXZ};
  const pass = createPass(ctx);
  const d = {open:true,close(){this.open=false;}};
  openDesk({ui:{en,t,el,button,action:button,note:text=>el('p',text),d},
    loads:requests(),ctx,pass,reset(){nodes.length=0;}});
  const search = nodes.find(n=>n.tag==='input');
  search.value = t('강릉시','Gangneung-si');
  search.oninput();
  await nodes.find(n=>n.text===t('강원 - 강릉시','Gangwon - Gangneung-si')).go();
  const next = t('다음 ›','Next ›');
  let entry;
  for (let page=0; page<4; page++) {
    entry = nodes.find(n=>n['data-mail']===round.id);
    if (entry) break;
    nodes.find(n=>n.text===next).go();
  }
  assert.ok(entry);
  entry.go();
  const roles = nodes.filter(n=>n.tag==='li').map(n=>n.text.split(' - ')[0]);
  assert.deepEqual(roles,en ? ['Pickup','Via','Drop-off','Pickup','Via','Drop-off','Return to start'] :
    ['수거','경유','배달','수거','경유','배달','출발지']);
  nodes.find(n=>n.text===t('지도에 표시하고 출발','Start on map')).go();
  assert.equal(d.open,false);
  assert.deepEqual(ctx.saved.passTrip,{category:'relay',id:round.id,index:0});
}
