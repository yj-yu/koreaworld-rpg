// Independent check of direction and eligibility at every journey exit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {areas} from '../public/journey/connection-index.js';
import {version,filterConnections,targets} from '../public/journey/connection-core.js';
import {fromExit,railSources} from '../public/journey/connection-onward-core.js';
import {busAreas} from '../public/journey/rail-transfer-stations.js';
import {createRailCore} from '../public/journey/rail-core.js';
import {RAIL_DATA} from '../public/journey/rail-data.js';

const root = new URL('../public/',import.meta.url);
const read = p=>JSON.parse(readFileSync(p));
const {origin:o} = read(new URL('chunks/manifest.json',root));
const rail = createRailCore(RAIL_DATA,(a,b)=>[(b-o.lon)*o.kx,(o.lat-a)*o.kz],{});
const exits = new Map(rail.stations.map(s=>[s.name.replace(/역?$/,'역'),s]));
const hubs = {}, destinations = new Map();
const key = p=>JSON.stringify([p.name,p.x,p.z,p.type]);
let routes=0, pairs=0, returns=0, adjusted=0, rejected=0, available=0;

const subsets = new Map(railSources.map(([area,,url]) => [area,url]));
assert.equal(subsets.size, railSources.length);
let fullBytes = 0, subsetBytes = 0;
for (const [area,,url] of areas) {
  const data = read(url), original = JSON.stringify(data);
  const packed = subsets.get(area);
  assert.equal(!!packed,data.terms.some(t=>t[4]===1),area);
  const subset = packed && read(packed);
  if (packed) {
    subsets.delete(area);
    const full = gzipSync(readFileSync(url)).length, small = gzipSync(readFileSync(packed)).length;
    assert.ok(small < full,area);
    fullBytes += full;
    subsetBytes += small;
    // Compare source IDs as well as the visible route. Unreferenced
    // terminals cannot leak into a station guide through a remapped ID.
    const expand = p => p.rows.map(([t,s,back,l,a,b,first,last,start,count,next]) =>
      [p.terms[t],p.sites[s],back,p.lines[l],p.stops[a],p.stops[b],first,last,start,count,p.stops[next]]);
    assert.deepEqual(expand(subset),expand(data).filter(([term])=>term[4]===1),area);
  }
  for (const [i,[name,,,,station]] of data.terms.entries()) {
    if (!station) continue;
    const exit = exits.get(name);
    assert.ok(exit,name);
    const expected = new Set();
    for (const [t,s,back,l,a,b,first,last] of data.rows) {
      if (t!==i) continue;
      const [,x,z] = data.stops[back?b:a];
      const gap = Math.hypot(x-exit.x,z-exit.z);
      if (gap>500) { rejected++; continue; }
      if (Math.round(gap)!==(back?last:first)) adjusted++;
      if (!back) expected.add(JSON.stringify(data.sites[s]));
    }
    const choice = fromExit(data,area,exit);
    assert.deepEqual(fromExit(subset,area,exit),choice,name);
    if (!expected.size) {
      assert.equal(choice,null);
      continue;
    }
    hubs[exit.name] = area;
    assert.equal(choice.terms.length,1);
    const [hub] = choice.terms;
    assert.deepEqual([hub.name,hub.x,hub.z],[name,exit.x,exit.z]);
    for (const pair of choice.pairs) {
      if (pair.legs[0].length) {
        pairs++;
        assert.ok(expected.delete(key(pair.site)));
        destinations.set(key(pair.site),pair.site.type);
        routes+=pair.legs[0].length;
        if (pair.legs[1].length) returns++;
      }
      for (const back of [0,1]) {
        let prev = -1;
        for (const leg of pair.legs[back]) {
          const point = back ? leg.alight : leg.board;
          const metres = Math.hypot(point.x-exit.x,point.z-exit.z);
          assert.ok(metres<=500);
          assert.equal(back?leg.last:leg.first,Math.round(metres));
          assert.ok(leg.first+leg.last>=prev);
          prev = leg.first+leg.last;
          assert.ok(targets(pair,leg,back).every(([,p])=>p.type!=='ferry'));
        }
        for (const day of [1,2,4]) for (const exact of [false,true]) {
          const valid = l=>(l.line.days&day) && !(exact && l.line.est&1);
          const both = filterConnections([pair],{day,back,exact,both:true});
          assert.equal(both.length,Number(pair.legs.every(group=>group.some(valid))));
          if (both.length && !back && !exact && day===1) available++;
        }
      }
    }
    assert.equal(expected.size,0);
  }
  assert.equal(JSON.stringify(data),original,'province cache was mutated');
}
assert.equal(subsets.size,0);
assert.ok(subsetBytes < fullBytes/3, 'rail-only guides save at least two thirds of the transfer');
console.log('Onward guide gzip bytes', {fullBytes,subsetBytes});
assert.deepEqual(hubs,busAreas);
const total = Object.keys(hubs).length;
assert.ok(total>=120 && destinations.size>=500 && pairs>=730 && returns>=650 && routes>=1400);
assert.ok(adjusted>0 && available>600);
assert.equal(rejected,0,'no published boarding stop should exceed the exit walking limit');
// Cached v2 packs can still contain the old Pyeongtaek centre. It must
// not make the AK Plaza stop a valid connection at Pyeongtaek Jije.
const legacy = {v:2,area:'gyeonggi',terms:[['평택지제역',9706,63741,'경기',1]],
  sites:[['이충무공사적비',2329,87152,'heritage']],
  stops:[['평택역.AKPLAZA',9620,63646],['온양온천역',2321,87018],['평택역AK',9532,63664]],
  lines:[['500',7,7,'chungcheong/asan:osm11202734']],rows:[[0,0,0,0,0,1,128,134,94,78,2]]};
assert.equal(fromExit(legacy,'gyeonggi',exits.get('평택지제역')),null);
const bytes = gzipSync(readFileSync(new URL('journey/rail-transfer-stations.js',root))).length;
assert.ok(bytes<1200,'index limited to candidate station names and area IDs');

// A terminal with an identical label is not a station. Test a 500 m boundary
// before rounding and the two sides of a road with separate positions.
const exit = {name:'A',x:0,z:0};
const example = {v:version,area:'area',terms:[['A역',30,40,'X',0],['A역',30,40,'X',1]],
  sites:[['C',1000,1000,'market']],stops:[['a',500,0],['b',500,1],['c',1000,900]],
  lines:[['10',1,0]],rows:[[1,0,0,0,0,2,412,100,1,1,2],[1,0,1,0,2,1,100,412,1,1,1]]};
const resolve = (patch={},point=exit)=>fromExit({...example,...patch},'area',point);
const [out] = filterConnections(resolve().pairs);
assert.equal(out.reverse,false);
assert.equal(out.routes[0].first,500);
assert.equal(resolve({terms:example.terms.slice(0,1)}),null);
assert.equal(resolve({}, {...exit,x:-0.1}),null);
assert.equal(resolve({}, {...exit,name:'AB'}),null);
assert.throws(()=>resolve({v:version+1}));
assert.throws(()=>resolve({area:'elsewhere'}));
assert.throws(()=>resolve({terms:example.terms.concat([example.terms[1]])}));
assert.throws(()=>resolve({stops:[]}));
assert.throws(()=>resolve({}, {...exit,x:Infinity}));
console.log('[PASS] rail to bus',{total,sites:destinations.size,pairs,routes,returns,weekdayReturns:available,adjusted,rejected,bytes});
