import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectCulture } from '../scripts/regional-access/culture-places.mjs';
import { compileCulture, closest } from '../scripts/regional-access/culture-build.mjs';
import { metres } from '../scripts/regional-relay/districts.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { dryLeg } from '../scripts/journey/district-tour-loop.mjs';
import { landSampler } from '../scripts/journey/tree-register.mjs';
import { cultureStops, findCulture } from '../public/journey/regional-pass/access/culture.js';

const layers = compileCulture();
const land = landSampler();
const counts = { routes:0, served:0, stops:0, matched:0, rural:0, total:0, maxBytes:0, maxGzip:0 };
const allPlaces = new Set(), allDistricts = new Set(), allCounties = new Set();
const districts = new Set(), counties = new Set(), categories = new Map();
const kindOrder = ['museum','traditional','heritage'];
const local = (lat,lon)=>{
  const [x,z] = toWorld(lat,lon);
  return {lat,lon,x,z};
};
for (const { region, routes, pack, text, gzip } of layers) {
  const file = new URL('../public/journey/regional-pass/access/culture/'+region.id+'.json',import.meta.url);
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),text);
  assert.ok(Buffer.byteLength(text)<=16384 && gzip<=6144 && pack.rows.length<=200);
  counts.maxBytes = Math.max(counts.maxBytes,Buffer.byteLength(text));
  counts.maxGzip = Math.max(counts.maxGzip,gzip);
  // A route may narrow the museum list by distance, never reintroduce
  // ambiguous pins or another province's similarly named gallery.
  const guide = new URL('../public/data/museum-local/'+region.id+'.json',import.meta.url);
  const museums = JSON.parse(readFileSync(guide,'utf8')).rows;
  const registered = new Set(museums.map(r=>JSON.stringify(r)));
  function countPlace(city,lat,lon) {
    allPlaces.add(lat+','+lon);
    allDistricts.add(region.id+city);
    if (city.endsWith('군')) allCounties.add(region.id+city);
  }
  for (const [city,,lat,lon] of museums) countPlace(city,lat,lon);
  const used = new Set();
  const names = new Map(region.districts.map(d=>[d.id,d.name]));
  for (const [district,kind,name,lat,lon] of pack.rows) {
    countPlace(names.get(district),lat,lon);
    if (kind==='museum') assert.ok(registered.has(JSON.stringify([names.get(district),name,lat,lon])),name);
  }
  for (const route of routes) {
    const groups = cultureStops(pack,region.id,route);
    counts.routes++;
    counts.stops += route.stops.length;
    if (!groups.length) continue;
    assert.equal(groups.length,3);
    counts.served++;
    districts.add(route.district);
    if (names.get(route.district).endsWith('군')) {
      counties.add(route.district);
      counts.rural++;
    }
    let served = false;
    for (const [i,sections] of groups.entries()) {
      if (!sections.length) continue;
      counts.matched++;
      served = true;
      const [, , lat,lon] = route.stops[i];
      const stop = local(lat,lon);
      sections.forEach((items,k)=>{
        assert.ok(items.length>0 && items.length<=2);
        let distance = 0;
        for (const {row} of items) {
          const [id,kind,name,y,x] = row;
          assert.equal(id,route.district);
          assert.equal(kind,kindOrder[k]);
          const point = local(y,x), d = metres(stop,point);
          assert.ok(d>=distance && d<=2000 && dryLeg(stop,point,land),name);
          distance = d;
          used.add(row);
        }
      });
    }
    assert.ok(served);
  }
  assert.equal(used.size,pack.rows.length);
  counts.total += used.size;
  for (const [,kind] of used) categories.set(kind,(categories.get(kind)||0)+1);
}
assert.ok(districts.size>=145 && counties.size>=70);
assert.ok(counts.served>=490 && counts.matched>=1200 && counts.rural>=230);
assert.ok(categories.get('museum')>=200 && categories.get('traditional')>=400 && categories.get('heritage')>=500);

// One branch of a circuit can be across water even when another stop
// legitimately reaches the same place. Check each stop independently.
const start = ['', '', 37.5,127];
const list = [0.013,0.001,0.002,0.023,0.004].map((dy,i)=>({
  ...local(start[2]+dy,start[3]),kind:'museum',name:String(i)
}));
const dry = ()=>true;
assert.deepEqual(closest(start,list,dry),[list[1],list[2]]);
assert.deepEqual(closest(start,[list[3]],dry),[]);
const [, barrier] = toWorld(37.502,127);
assert.deepEqual(closest(start,list,(x,z)=>z>barrier+40),[list[1]]);

const {pack,region,routes,text} = layers[0];
const route = routes.find(r=>pack.links[r.id]);
// Isolate duplicate, closure, district and land checks at a verified point.
const [district,kind,name,lat,lon] = pack.rows[0];
const center = region.districts.find(d=>d.id===district);
const lookup = ()=>({...center,region:region.id});
const place = {kind,name,lat,lon,county:center.name,province:region.id};
const only = row=>collectCulture(lookup,land,[row]).size;
assert.equal(only(place),1);
assert.equal(only({...place,name:name+' (휴관)'}),0);
assert.equal(only({...place,county:'다른군'}),0);
assert.equal(only({...place,province:'other'}),0);
assert.equal(collectCulture(lookup,()=>false,[place]).size,0);
assert.equal(collectCulture(lookup,land,[place,{...place,name:name+' 별관'}]).get(district).length,1);

const signal = new AbortController().signal;
const en = (ko,label)=>label;
const calls = [];
const found = await findCulture(route,signal,en,async (url,options)=>{
  calls.push(url);
  assert.equal(options.signal,signal);
  return new Response(text);
});
assert.equal(calls.length,1);
assert.ok(calls[0].pathname.endsWith('/culture/'+region.id+'.json'));
assert.equal(found.labels.museum,'Museums and galleries');
assert.deepEqual(found.groups,cultureStops(pack,region.id,route));
assert.deepEqual(cultureStops(pack,region.id,routes.find(r=>!pack.links[r.id])),[]);

const stop = pack.links[route.id].findIndex(group=>group.length);
const id = pack.links[route.id][stop][0];
const invalid = edit=>{
  const copy = structuredClone(pack);
  edit(copy,copy.rows[id],copy.links[route.id][stop]);
  assert.throws(()=>cultureStops(copy,region.id,route),/Unexpected relay culture/);
};
invalid(p=>p.region='unknown');
invalid(p=>p.version=2);
invalid((p,r)=>r[0]='other');
invalid((p,r)=>r[1]='library');
invalid((p,r)=>r[2]='<img>');
invalid((p,r)=>r[2]=42);
invalid((p,r)=>r[3]=NaN);
invalid((p,r)=>r[4]=124.01);
invalid((p,r,ids)=>ids.push(id));
invalid((p,r,ids)=>ids[0]=p.rows.length);
await assert.rejects(findCulture(route,signal,en,async()=>new Response('',{status:503})),/unavailable/);
await assert.rejects(findCulture(route,signal,en,async()=>new Response(' '.repeat(16385))),/Unexpected/);
const aborted = new AbortController();
aborted.abort();
await assert.rejects(findCulture(route,aborted.signal,en,()=>assert.fail('late request')), {name:'AbortError'});
console.log('Both views',allPlaces.size,'unique coordinates,',allDistricts.size,'municipalities,',allCounties.size,'counties');
console.log('Relay culture',counts,districts.size,'districts',counties.size,'counties',Object.fromEntries(categories));
