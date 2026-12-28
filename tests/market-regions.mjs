// Real news, discovery and walking crowd consumers must agree, including the 31st.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKET_DATA } from '../public/journey/market-data.js';
import { createMarketCore, TOAST_R } from '../public/journey/market-core.js';
import { createRegionalCrowd, MKT_R } from '../public/npc/regional-crowd.js';
import { dayEvents } from '../public/news/news.js';

const json = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const kr = json('data/news/korea');
const events = json('data/news/events');
const pulse = json('data/news/pulse');
const { origin } = json('chunks/manifest');
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const core = createMarketCore(MARKET_DATA, toXZ);
const crowd = createRegionalCrowd(MARKET_DATA, toXZ);
const names = new Set(core.markets.map(m => m.name));
assert.equal(names.size, kr.o5.length);
for (const name of ['청천전통시장', '남창옹기종기시장', '진보시장', '세화오일시장', '동복전통시장', '군위전통시장', '조종시장', '상하전통시장'])
  assert.ok(names.has(name), name);

for (let day = 1; day <= 31; day++) {
  const now = Date.UTC(2026, 11, day, 2);
  const open = core.markets.filter(m => m.ds.includes(day % 10));
  assert.deepEqual(core.today(now), open);
  const news = dayEvents(now, events, pulse, [], toXZ, kr).filter(e => e.id.startsWith('o5:'));
  assert.equal(news.length, open.length);
  for (const market of open) {
    const entry = news.find(e => e.id.startsWith('o5:' + market.name + ':'));
    assert.equal(entry?.sd, market.sd, market.name);
    assert.equal(entry.x, market.x);
    assert.equal(entry.z, market.z);
  }
  for (const { x, z, name, ds } of core.markets) {
    assert.equal(crowd.at(x, z, 11, day).market, ds.includes(day % 10) ? name : null);
    // Independent reference scan retains the first equal-distance candidate.
    let nearest = null, radius = TOAST_R;
    for (const candidate of open) {
      const d = Math.hypot(candidate.x - x - 350, candidate.z - z + 400);
      if (d < radius) { nearest = candidate; radius = d; }
    }
    assert.equal(core.nearToday(x + 350, z - 400, now), nearest);
  }
}

const sample = { hours: [8, 16], markets: [
  ['a', '제주', -3, -4, [1, 6]], ['b', '제주', 3, 4, [1, 6]], ['c', '제주', 0, 0, [5, 0]],
] };
const boundary = createMarketCore(sample, (x, z) => [x, z]);
const midnight = Date.UTC(2026, 11, 30, 15);
assert.equal(boundary.nearToday(0, 0, midnight - 1).name, 'c');
assert.equal(boundary.nearToday(0, 0, midnight, 5), null);
assert.equal(boundary.nearToday(0, 0, midnight, 6).name, 'a');
assert.equal(boundary.nearToday(0, 0, midnight, 0), null);
const isolated = createRegionalCrowd({ ...sample, markets: [sample.markets[2]] }, (x, z) => [x, z]);
assert.equal(isolated.at(0, MKT_R, 11, 30).market, null);
assert.equal(isolated.at(MKT_R - 1, 0, 11, 30).market, 'c');
assert.equal(isolated.at(MKT_R - 1, MKT_R - 1, 11, 30).market, null);
console.log('Market news, discovery and pedestrian demand agree over 31 KST days');
