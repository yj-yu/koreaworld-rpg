import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { districts } from '../public/journey/village-halls/catalog.js';
import { project, find } from '../public/journey/village-halls/core.js';
import { stopPages } from '../public/journey/village-halls/stop-pages.js';
import { linkStops, loadStops, platformLabel } from '../public/journey/village-halls/stops.js';
import { platforms } from '../scripts/regional-services/hall-platforms.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const generator = new URL('../scripts/regional-services/hall-stop-pages.mjs', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(generator), '--check'], { stdio:'inherit' });

const district = '충남 홍성군', town = '홍성읍';
const row = ['가상마을회관', town, 36500000, 126600000];
const area = () => '충남|홍성군|홍성읍', land = () => [0,0,0,0];
const stop = (id, lon) => ({ id, name:'마을입구', city:'충청남도 홍성군', lat:36.5, lon });
const a = stop('A',126.6001), b = stop('B',126.6003);
const compare = stops => platforms(stops, area, land)(district, row);
assert.deepEqual(compare([a,b]),compare([b,a]));
assert.equal(compare([b,a,stop('C',126.600102)]).length,2);
assert.equal(compare([a,a,b]).length,1);
assert.deepEqual(compare([stop('D',126.604),{...a, city:'충청남도 태안군'},{...b,name:'폐지'}]),[]);
assert.deepEqual(platforms([a], area, () => [0,0,13,0])(district, row),[]);
const border = x => x > xz(126.6,36.5)[0]+2 ? '충남|홍성군|광천읍' : area();
assert.deepEqual(platforms([a], border, land)(district, row),[]);

const hall = { lat:row[2], lon:row[3] }, pin = [a.name,hall.lat,hall.lon+100];
const page = {version:1, label:district, matches:[[hall.lat,hall.lon,pin]]};
assert.equal(linkStops(page,district,[hall]).get(hall)[0].distance,9);
for (const bad of [null, {...page,version:2}, {...page,label:'다른 군'},
  ...[[],[pin,pin],[['<b>',hall.lat,hall.lon]],[[a.name,hall.lat,hall.lon+5000]],
    [[a.name,hall.lat,hall.lon+200],pin]].map(values =>
      ({ ...page, matches:[[hall.lat,hall.lon,...values]] }))]) {
  assert.throws(() => linkStops(bad,district,[hall]));
}
assert.throws(() => linkStops(page,district,[{...hall,lat:hall.lat+1}]));
const controller = new AbortController();
assert.equal((await loadStops('unknown',[],controller.signal,assert.fail)).size,0);
await assert.rejects(loadStops(district,[hall],controller.signal,async () => ({ok:false})));
await assert.rejects(loadStops(district,[hall],controller.signal,async () => ({
  ok:true, json:async () => { controller.abort(); return page; },
})),{name:'AbortError'});

let joined = 0, platformsShown = 0;
for (const choice of districts) {
  const [label,,url] = choice;
  const bytes = readFileSync(url);
  let translated = 0;
  const halls = project(JSON.parse(bytes),choice,(lat,lon)=>xz(lon,lat),text=>{
    translated++;
    return 'English ' + text;
  });
  assert.equal(translated,new Set(halls.map(h=>h.town)).size);
  const origin = {x:0,z:0};
  const all = find(halls,origin,{});
  assert.equal(translated,new Set(halls.map(h=>h.town)).size);
  assert.equal(find(halls,origin,{query:'VILLAGE HALL'}).length,halls.length);
  if (!stopPages.has(label)) continue;
  const raw = readFileSync(stopPages.get(label));
  assert(gzipSync(raw).length <= 13000);
  const links = linkStops(JSON.parse(raw),label,halls);
  const filtered = find(halls,origin,{links});
  assert.deepEqual(filtered,all.filter(({row})=>links.has(row)));
  assert.equal(find(halls,filtered[0].row,{links}).length,links.size-1);
  joined += links.size;
  for (const [h,stops] of links) {
    for (const translate of [s => s, () => 'Same label']) {
      const labels = stops.map((_,i) => platformLabel(stops,i,translate));
      assert.equal(new Set(labels).size,stops.length);
    }
    for (const s of stops) {
      const [x,z] = xz(s.lon/1e6,s.lat/1e6);
      assert.equal(Math.round(Math.hypot(x-h.x,z-h.z)),s.distance);
      platformsShown++;
    }
  }
}
assert.equal(stopPages.size,31);
assert.equal(joined,2241);
assert.equal(platformsShown,4028);
