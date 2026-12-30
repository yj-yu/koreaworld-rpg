import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { publicLot, connect } from '../scripts/journey/market-parking.mjs';
import { pages } from '../public/journey/daily-markets/parking-files.js';
import { regions } from '../public/journey/daily-markets/catalog.js';
import { project } from '../public/journey/daily-markets/core.js';
import { bindLots } from '../public/journey/daily-markets/parking-data.js';

const toXZ = (lat,lon) => xz(lon,lat);
assert.equal(pages.size, regions.length, 'market parking provinces');
const position = {x:0,z:0};
let count = 0, free = 0, alternatives = 0, rural = 0, max = 0;
const areas = new Set();
for (const [province,url] of regions) {
  if (!pages.has(province)) continue;
  const base = JSON.parse(readFileSync(url));
  const markets = project(base,province,{position,toXZ},s=>s).reverse();
  const text = readFileSync(pages.get(province));
  max = Math.max(max, gzipSync(text).length);
  const page = JSON.parse(text);
  const links = bindLots(page,province,markets,toXZ);
  assert.equal(links.size, page.rows.length);
  for (const [market, match] of links) {
    count++;
    if (market.town.endsWith('군')) rural++;
    areas.add(market.place);
    if (match.free) {
      free++;
      assert.equal(match.free.fee, 0);
      if (match.free !== match.nearest) {
        alternatives++;
        assert.ok(match.free.gap >= match.nearest.gap);
      }
    }
    if (!match.nearest.fee) assert.equal(match.nearest, match.free);
  }
  const bad = structuredClone(page);
  bad.rows[0][1]++;
  assert.throws(() => bindLots(bad,province,markets,toXZ));
  const broken = structuredClone(page);
  broken.rows[0][3][0] = '<invalid>';
  assert.throws(() => bindLots(broken,province,markets,toXZ));
  assert.throws(() => bindLots(page,'unknown',markets,toXZ));
}
assert.ok(count >= 600 && free >= 280 && alternatives >= 100 && rural >= 40 && max < 10000);

// A closer private, approximate, invalid, or cross-boundary lot must not
// replace an eligible lot, even when the latter is on the next tile.
for (const flags of [1,32,24,6,-1,64]) assert.equal(publicLot([1,2,'주차장',flags,2],0,0), undefined);
for (const u of [-1,60000,1.5]) assert.equal(publicLot([u,2,'주차장',0,2],0,0), undefined);
const market = {type:'market',x:-1,z:0,area:1};
const parking = (x,fee) => ({name:'주차장',x,z:0,fee,bays:10});
connect([market],[parking(-3,0),parking(5,0),parking(350,0),parking(80,1),parking(349,0)],
  x => x < -1 ? 2 : 1, x => x !== 5);
assert.equal(market.nearest.d,81);
assert.equal(market.free.d,350);
console.log({count,free,alternatives,rural,max,areas:areas.size});
