import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { propBounds } from '../scripts/prop-bounds.mjs';
import { regionalLayers, regionalPreload } from '../src/regional-props.js';
import { MARKETS, MARKETS_BIG } from '../public/props/market-arcades.js';
import { SOKCHO, JUKDO, SEOMUN, SEONGNAM, DONGMUN, CHILSEONG } from '../public/props/sokcho-market.js';
import { ARCADE_STALLS } from '../public/props/market-streets.js';
import { MARKET_STREETS } from '../public/props/market-streets-data.js';
import { GATES as MARKET_GATES } from '../public/props/market-gates.js';
import { CAMPUSES } from '../public/props/campus-data.js';
import { ROYAL_TOMBS } from '../public/props/royal-tombs-data.js';
import { PED_STREETS } from '../public/props/ped-streets-data.js';
import { PED_STREETS_MORE } from '../public/props/ped-streets-more-data.js';
import { PED_STREETS_CHUNCHEON } from '../public/props/ped-streets-chuncheon-data.js';
import { PED_STREETS_INCHEON } from '../public/props/ped-streets-incheon-data.js';

const { origin, chunks } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const xy = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
const layers = ['market-arcades.js', 'market-streets.js', 'market-gates.js',
  'regional-campuses.js', 'ped-streets.js', 'royal-tombs.js'];
for (const name of layers) {
  assert.ok(regionalLayers.has(name));
  assert.ok(propBounds[name]?.length);
}

// Test the actual scheduler on an unrelated rural round trip and then
// directly jump to each destination. Each approach must work in isolation.
const route = [[138959, -7885], [-112305, -10823], [-76460, 275395], [-5907, 457624]];
function reader(started) {
  const pending = new Map(layers.map(name => [name, () => started.push(name)]));
  const visit = regionalPreload(chunks, 500, pending, propBounds);
  return ([x, z]) => visit({ x, z });
}
const started = [], visit = reader(started);
visit(xy(37.4979, 127.0276));
route.forEach(visit);
assert.deepEqual(started, []);
const seen = new Set();
function covers(layer, x, z, approach = 1500) {
  assert.ok(propBounds[layer].some(([left, top, right, bottom]) =>
    left <= x - approach && top <= z - approach && right >= x + approach && bottom >= z + approach),
  layer + ' near ' + x + ',' + z);
  const hits = [], enter = reader(hits);
  enter([x, z]);
  enter(route[0]);
  enter([x, z]);
  assert.equal(hits.filter(f => f === layer).length, 1, layer + ' lazy activation');
  seen.add(layer);
}

for (const [id, lat, lon, radius] of [...MARKETS, ...MARKETS_BIG]) {
  covers('market-arcades.js', ...xy(lat, lon), radius + 1500);
  if (ARCADE_STALLS.includes(id)) covers('market-streets.js', ...xy(lat, lon), radius + 1500);
}
for (const site of [SOKCHO, JUKDO, SEOMUN, SEONGNAM, DONGMUN, CHILSEONG]) {
  // These child layers activate 2 km before the centre of the market.
  covers('market-arcades.js', ...xy(site.lat, site.lon), 2000);
}
for (const [x, z] of MARKET_GATES) covers('market-gates.js', x, z);
for (const [x, z] of MARKET_STREETS.gates) covers('market-streets.js', x, z);
for (const [, kind, a, b, r] of MARKET_STREETS.markets) {
  if (kind === 'circle') covers('market-streets.js', a, b, r + 1500);
  else for (let i = 0; i < a.length; i += 2) covers('market-streets.js', a[i], a[i + 1]);
}
for (const street of [PED_STREETS, PED_STREETS_MORE, PED_STREETS_CHUNCHEON, PED_STREETS_INCHEON]) {
  for (const [x, z] of [...street.p, ...street.e]) covers('ped-streets.js', x, z);
}
for (const { poly, gate, fields } of CAMPUSES) {
  for (let i = 0; i < poly.length; i += 2) covers('regional-campuses.js', poly[i], poly[i + 1]);
  if (gate) covers('regional-campuses.js', gate[0], gate[1]);
  for (const [x, z] of fields) covers('regional-campuses.js', x, z);
}
for (const [, [x, z]] of ROYAL_TOMBS) covers('royal-tombs.js', x, z, 2000);
assert.equal(seen.size, layers.length);
console.log('All six regional layers cover their sites and skip the four rural stops');
