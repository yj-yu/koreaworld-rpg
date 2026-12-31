import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { extend, restore } from '../public/journey/regional-pass/catalog.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { createPlanner } from '../public/journey/regional-pass/browse.js';
import { legs, removePlanItem } from '../public/journey/regional-pass/planner.js';
import { readExpeditions } from '../public/journey/regional-pass/summits.js';
import { journeyRows } from '../public/journey/regional-pass/access/packs.js';
import { REGIONS } from '../public/journey/regional-pass/relay/directory.js';

const read = path => JSON.parse(readFileSync(new URL('../public/'+path+'.json', import.meta.url)));
const pack = name => read('data/regional-pass/'+name);
const data = pack('summits');
const routes = readExpeditions(data);
const index = read('journey/regional-pass/access/journeys/index');
const districts = new Set(REGIONS.flatMap(region=>region.districts.map(d=>d.id)));
const locations = new Map(), peaks = new Set(), visited = new Set();
const key = p => JSON.stringify(p.slice(0,4));
for (const [name,type,lat,lon] of VIEW_DATA.views) {
  if (type === 'peak') peaks.add(JSON.stringify([name,lat,lon]));
}
function record(points,id) {
  points.forEach((p,i)=>locations.set(key(p),index.routes[id][i]));
}
for (const r of pack('market-circuits').routes) record(r.slice(5),'cargo-extra-'+r[0]);
for (const category of ['trails','tourism']) {
  for (const row of pack('heritage-'+category).rows) record(row[5],'heritage-'+category+'-'+row[0]);
}
const sections = new Map([['trails',[]]]);
const toXZ = (lat,lon)=>[lon*88000,-lat*111000];
const byId = new Map(routes.map(r=>[r.id,r]));
assert.equal(byId.size,51);
const fetchOriginal = globalThis.fetch;
try {
  globalThis.fetch = async url=>Response.json(JSON.parse(readFileSync(url)));
  const expanded = await extend('trails');
  assert.equal(expanded.length,pack('heritage-trails').rows.length+routes.length);
  for (const route of routes) {
    const {id,stops,awards} = route;
    assert.ok(legs(route).slice(1).every(km=>km>2*reach/1000 && km<50),id);
    assert.equal(new Set(stops.map(key)).size,stops.length);
    assert.ok(!/[가-힣]/.test([route.en,route.areaEn,route.themeEn,...stops.map(p=>p[1])].join('')));
    stops.forEach(([name,en,lat,lon],i)=>{
      const district = route.summitDistricts[i];
      assert.ok(district===null || districts.has(district));
      const summit = JSON.stringify([name,lat,lon]);
      if (peaks.has(summit)) visited.add(summit);
      else assert.equal(locations.get(key(stops[i])),district,name);
    });
    const rows = await journeyRows(route,undefined,async url=>
      url.pathname.endsWith('/index.json') ? index : {version:1,rows:[]});
    assert.equal(rows.length,stops.length);
    let start = 0;
    for (const [end,stage] of awards ?? []) {
      assert.deepEqual(stops.slice(start,end+1),byId.get(stage).stops);
      start = end;
    }
    if (awards) assert.equal(start,stops.length-1);
    for (const english of [false,true]) {
      const original = {label:'home'};
      const m = {dest:original};
      const saved = {passPlan:{category:'trails',ids:[...awards?.values()??[],id]}};
      const ctx = {saved,save(){},toXZ,map:()=>m,english:()=>english};
      const make = ()=>createPass(ctx,(category,key)=>removePlanItem(saved,category,key));
      let pass = make();
      assert.ok(pass.start('trails',route));
      const expected = [];
      for (const [i,p] of stops.entries()) {
        assert.equal(m.dest.label,p[+english]);
        assert.equal(pass.step(m.dest.x+reach+1,m.dest.z),false);
        if (i===1 || awards?.has(i-1)) {
          const trip = JSON.parse(JSON.stringify(saved.passTrip));
          pass.stop({dispose:true});
          pass = make();
          assert.ok(await restore(pass,trip,sections));
          assert.equal(pass.active.index,i);
          assert.equal(pass.active.route.id,id);
          pass.point(true);
        }
        assert.ok(pass.step(...toXZ(p[2],p[3])));
        if (awards?.has(i)) expected.push(awards.get(i));
        if (i===stops.length-1) expected.push(id);
        assert.deepEqual(saved.passStamps??[],expected);
      }
      assert.equal(saved.passTrip,undefined);
      assert.equal(saved.passPlan,undefined);
      assert.equal(m.dest,original);
      pass.start('trails',route);
      for (const p of stops) pass.step(...toXZ(p[2],p[3]));
      assert.deepEqual(saved.passStamps,expected);
    }
  }
  const planner = createPlanner(routes,{done:new Set(),favorites:new Set(),toXZ});
  for (const query of ['산마루 원정','summit expedition','ㅅㅁㄹ']) {
    assert.equal(planner.select({query}).count,routes.length);
  }
  assert.equal(planner.select({query:'종주'}).count,14);
  assert.equal(planner.select({query:'백록담'}).count,2);
  assert.deepEqual(await extend('trails',undefined,'heritage-trails-summit-retired'),[]);
  const aborted = AbortSignal.abort();
  await assert.rejects(extend('trails',aborted,'heritage-trails-summit-inje'),{name:'AbortError'});
  for (const mutate of [
    d=>d.series.pop(),
    d=>d.series[0][3][1][3].splice(1),
    d=>d.series[1][0]=d.series[0][0],
    d=>d.series[1][3][0][3][1][3]=null
  ]) {
    const broken = structuredClone(data);
    mutate(broken);
    assert.throws(()=>readExpeditions(broken));
  }
} finally {
  globalThis.fetch = fetchOriginal;
}
console.log(routes.length,'routes in both languages,',visited.size,'summits');
