import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { districts } from '../public/journey/township-arrivals/districts.js';
import { checkDistrict, choices, detail, reference, search } from '../public/journey/township-arrivals/core.js';
import { mergeRoutes } from '../scripts/journey/arrival-bake.mjs';

const display = s=>s;
const pos = {x:0,z:0};
const read = file=>JSON.parse(readFileSync(file));
const filters = {query:'',day:1,back:0,both:false};

test('a different return hub or a different day does not establish a round trip',()=>{
  const site = ['마을',0,0,'hamlet',[0,1,1,8,2,17,3,9]];
  assert.deepEqual(choices(site,filters),[0,2,3]);
  assert.deepEqual(choices(site,{...filters,back:1}),[1,3]);
  assert.deepEqual(choices(site,{...filters,both:true}),[3]);
  assert.deepEqual(choices(site,{...filters,back:1,day:2}),[2]);
  assert.deepEqual(choices(site,{...filters,day:4}),[]);
});

test('invalid day masks, repeated hub ids and estimated sequences are rejected',()=>{
  const pack = {sites:[[]],lines:[['88',3,0]],rows:[[0,0,0,0],[0,0,1,0]]};
  assert.equal(mergeRoutes(pack).get(0),27);
  pack.lines[0][2] = 1;
  assert.throws(()=>mergeRoutes(pack));
  const [name,id,url] = districts[0];
  const data = read(url);
  assert.throws(()=>checkDistrict(data,name,id+1));
  for (const links of [[0,64],[0,0],[0,1,0,2],[1],[-1,1]]) {
    data.sites[0][4] = links;
    assert.throws(()=>checkDistrict(data,name,id));
  }
});

test('search by initials, literal name and English from the destination district',async()=>{
  const [name,id,url] = districts.find(([n])=>n.endsWith('함평군'));
  const data = checkDistrict(read(url),name,id);
  const [hit] = search(data,{...filters,query:'학교면 ㅎㅇㄸㅂㅇㄱ'},display);
  assert.match(hit.site[0],/호암떡방앗간/);
  assert.equal(hit.hubs.length,2);
  const translate = s=>s.includes('호암')?'Hoam Mill':s;
  assert.deepEqual(search(data,{...filters,query:'hoam mill'},translate),[hit]);
  const hub = data.hubs[hit.hubs[0]];
  const source = read(await reference(hit.site,hub));
  assert.equal(detail(source,hub,hit.site,filters,pos,display).pair.site.name,hit.site[0]);
  const moved = [...hit.site];
  moved[1]++;
  assert.throws(()=>detail(source,hub,moved,filters,pos,display));
});

test('older WebViews can find a destination without accepting inherited kinds', async () => {
  const [name,id,url] = districts.find(([n])=>n.endsWith('함평군'));
  const data = read(url);
  const own = Object.hasOwn, at = Array.prototype.at;
  let source;
  try {
    Object.hasOwn = Array.prototype.at = undefined;
    const [hit] = search(checkDistrict(data,name,id),{...filters,query:'호암떡방앗간'},display);
    source = await reference(hit.site,data.hubs[hit.hubs[0]]);
  } finally {
    Object.hasOwn = own;
    Array.prototype.at = at;
  }
  assert(source instanceof URL);
  data.sites[0][3] = 'constructor';
  assert.throws(()=>checkDistrict(data,name,id),/Invalid arrival/);
});

test('every indexed connection exactly matches the original pack and direction',async()=>{
  const cache = new Map();
  let count=0, links=0, multi=0, rural=0;
  for (const [name,id,url] of districts) {
    const bytes = readFileSync(url);
    assert(bytes.length<=32000 && gzipSync(bytes).length<=10000);
    const data = checkDistrict(JSON.parse(bytes),name,id);
    for (const site of data.sites) {
      count++;
      if (name.endsWith('군')) rural++;
      if (site[4].length>2) multi++;
      for (let i=0;i<site[4].length;i+=2) {
        const hub = data.hubs[site[4][i]];
        const file = await reference(site,hub);
        if (!cache.has(file.href)) cache.set(file.href,read(file));
        const pack = cache.get(file.href);
        const at = pack.sites.findIndex(row=>row.every((v,k)=>v===site[k]));
        assert.notEqual(at,-1);
        let days = 0;
        for (const row of pack.rows) if (row[1]===at) {
          const line = pack.lines[row[3]];
          days |= row[2] ? line[1]*8 : line[1];
        }
        assert.equal(days,site[4][i+1]);
        const back = days & 7 ? 0 : 1;
        const day = [1,2,4].find(d=>days & (d<<(back*3)));
        const item = detail(pack,hub,site,{day,back},pos,display);
        assert(item.routes.length && item.routes.every(leg=>leg.line.days & day));
        links++;
      }
    }
  }
  assert.equal(links,[...cache.values()].reduce((sum,pack)=>sum+pack.sites.length,0));
  assert(multi>0 && rural>0);
  console.log({count,links,multi,rural,hubs:cache.size});
});
