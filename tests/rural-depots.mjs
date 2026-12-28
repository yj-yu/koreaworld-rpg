// Cross-check new game areas against shipped source data. Do not ship or
// decode the national centroid file just to open the player's market.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cropsOf, shortName } from '../public/countryside/roadside/crops.js';
import { leg } from '../public/journey/islands/network.js';
import { piers } from '../public/journey/islands/piers.js';
import { depots } from '../public/journey/rural/depots.js';
import { regions, buyers, distance, nearest, route, islandRuns, crossings } from '../public/journey/rural/places.js';
import { goods } from '../public/journey/rural/products.js';
import { blank, radius, execute, valid } from '../public/journey/rural/ledger.js';
import { daily, clock } from '../public/journey/rural/daily.js';

const archive = JSON.parse(readFileSync('public/data/kr-dong-points.json', 'utf8'));
const data = Buffer.from(archive.p, 'base64');
const first = new Map();
for (let i = 0; i < data.length; i += 6) {
  const [code, county, town] = archive.names[data.readUInt16LE(i + 4)].split('|');
  const locality = county + ' ' + town;
  if (!first.has(locality)) first.set(locality, {
    lat: 33 + data.readUInt16LE(i) / 10000, lon: 124 + data.readUInt16LE(i + 2) / 8000,
    // Crop rules apply to the city, even for 읍 under a city subdivision.
    sido: archive.sido[Number(code)], county: county.split(' ')[0],
  });
}
const buyerSites = {
  andong: '안동시 풍산읍', chungju: '충주시 교현.안림동', chuncheon: '춘천시 신북읍',
  suncheon: '순천시 해룡면', pohang: '포항시 북구 죽도동', gangneung: '강릉시 교1동',
};
for (const [key, site] of Object.entries(buyerSites)) {
  assert(distance(buyers[key], first.get(site)) < .1, key);
}
const regionsSeen = new Set(), catches = new Set();
for (const [id, site] of Object.entries(depots)) {
  assert.equal(regions[id], site);
  assert.equal(nearest(site), id, site.locality);
  const anchor = first.get(site.locality);
  assert(anchor && distance(anchor, site) < .1, site.locality);
  assert.notEqual(anchor.sido, '서울');
  regionsSeen.add(anchor.sido);
  assert(Object.hasOwn(buyers, site.buyer));
  assert(site.crops.length && new Set(site.crops).size === site.crops.length);
  for (const key of site.crops) {
    const item = goods[key];
    assert(item?.name && item.reserve && item.kg >= 1, key);
    if (item.sector === 'sea') catches.add(key);
    else assert(cropsOf(anchor).includes(key === 'nut' ? 'chestnut' : key), id + '/' + key);
    for (const month of [item.start, item.end]) {
      const inSeason = clock(new Date(2027, month - 1, 12)).day;
      assert.equal(daily(id, key, inSeason).name, item.name);
    }
    const stored = clock(new Date(2027, item.end, 12)).day;
    assert.equal(daily(id, key, stored).name, item.reserve);
  }
  for (const channel of ['wholesale', 'fair', 'island']) {
    let prior = site;
    const stops = route(id, channel);
    if (channel !== 'island') assert(stops.length, id + '/' + channel);
    for (const stop of stops) {
      const d = distance(prior, stop);
      assert(Number.isFinite(d) && d > 2 * radius, id + '/' + channel);
      prior = stop;
    }
  }
}
assert(regionsSeen.size >= 9);
assert(catches.size >= 8);
assert(Object.keys(depots).length >= 40);

// Every mainland provincial municipality with an 읍 and a tradable
// roadside crop needs a producer. Jeju uses its own APC pickup network.
const provinces = new Set(['경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남']);
const covered = new Set(Object.values(regions).map(site =>
  site.locality ? shortName(first.get(site.locality)) : site.name));
for (const [locality, anchor] of first) {
  if (!provinces.has(anchor.sido) || !locality.endsWith('읍')) continue;
  if (!cropsOf(anchor).some(crop => Object.hasOwn(goods, crop))) continue;
  assert(covered.has(shortName(anchor)), anchor.sido + ' ' + locality);
}

// The bare key 화성 denotes the planet. 고성 also exists in Gangwon.
const english = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));
assert.match(english[regions.hwaseong.name], /Hwaseong/);
assert.match(english[regions.goseonggn.name], /Goseong.*Gyeongnam/);

const keyOf = pier => Object.keys(piers).find(k => piers[k] === pier);
const now = { ...clock(new Date(2027, 0, 18, 10)), actor: 'a', mode: 'cycle' };
const issue = (state, type, position, options) => execute(state,
  { ...options, actor: now.actor, type, day: now.day, rev: state.rev }, { ...now, position });
for (const [region, pair] of Object.entries({ ...islandRuns, ...crossings })) {
  assert(leg(...pair.map(keyOf)), region);
  const channel = Object.hasOwn(crossings, region) ? 'wholesale' : 'island';
  const stops = route(region, channel);
  assert.deepEqual(stops.slice(0, 2), pair);
  if (channel === 'wholesale') {
    assert.deepEqual(route(region, 'fair').slice(0, 2), pair);
    assert.equal(stops.length, 3);
    assert.equal(pair.length, 2);
  }
  for (const crop of regions[region].crops) {
    let state = issue(blank(), 'take', regions[region], {
      region, channel, crop, centre: region === 'jeju' ? 21 : 0, quantity: 1,
    }).state;
    assert(valid(state), region + '/' + crop);
    for (const [index, stop] of stops.entries()) {
      if (index < stops.length - 1) {
        assert.equal(issue(state, 'handoff', stops.at(-1)).error, 'away');
      }
      assert.equal(state.points, 0);
      const outcome = issue(state, 'handoff', stop);
      state = JSON.parse(JSON.stringify(outcome.state));
      assert(valid(state));
    }
    assert.equal(state.lot, null);
    assert.equal(state.receipts.length, 1);
    assert.equal(state.receipts[0].region, region);
    assert.equal(issue(state, 'handoff', stops.at(-1)).error, 'empty');
  }
}
console.log('Rural producer districts, crop evidence and direct ferry handoffs passed.');
