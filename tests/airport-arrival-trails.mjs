import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrivalTrail } from '../public/airports/arrival-trails.js';
import { showArrivalGuide } from '../public/airports/arrival-guide.js';
import { arrivalRows } from '../public/airports/search.js';
import { sites } from '../public/airports/sites.js';
import { xz } from '../scripts/lib/korea-cells.mjs';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path, import.meta.url), 'utf8'));
const byId = rows => new Map(rows.map(row => [row.id, row]));
const landmarks = byId(read('data/world-static.json').heroLandmarks);
const models = byId(read('data/landmarks-meta.json').meta);
const english = read('i18n/en.json');
const hubs = new Set(['ICN', 'GMP']);
const visited = new Set();

for (const [code, name, en, , lat, lon] of sites) {
  const trail = arrivalTrail(code);
  if (hubs.has(code)) {
    assert.deepEqual(trail, [], code);
    assert.equal(arrivalRows(name + ' 여행', 'a'), undefined);
    assert.equal(arrivalRows(en + ' Airport trip', 'a'), undefined);
    continue;
  }
  assert.equal(trail.length, 3, code);
  const rows = arrivalRows(code + ' 여행', 'a');
  assert.deepEqual(rows, arrivalRows(code.toLowerCase() + ' trip', 'l'));
  assert.deepEqual(rows.map(r => [r[0], r[3], r[4]]), trail.map(p => [p.name, p.x, p.z]));
  for (const q of [name+' 여행',name.replace('국제','')+'여행',name.replace('공항',' 공항  여행'),
    en+' Airport Trip',en.toUpperCase()+(name.includes('국제')?' INTERNATIONAL':'')+' AIRPORT TRIP',en.replace('-', ' ')+' airport 여행']) {
    assert.deepEqual(arrivalRows(q, 'a'),rows,q);
    assert.deepEqual(arrivalRows(q, 's'),[],q);
  }
  for (const q of [name, en+' airport',en+' trip',name+' 여행사', '서울 '+name+' 여행',name+' 근처 여행']) {
    assert.equal(arrivalRows(q, 'a'), undefined, q+' stays in normal search');
  }
  assert.equal(arrivalRows(code, 'a'), undefined, 'plain codes still find terminals');
  assert.deepEqual(arrivalRows(code + ' trip', 's'), [], 'respect the station filter offline');
  assert.equal(arrivalRows('ZZZ trip', 's'), undefined, 'unknown codes use normal search');
  const messages = [];
  showArrivalGuide(code, text => messages.push(text));
  assert.ok(messages[0].includes(code + ' 여행'));
  try {
    globalThis.__i18n = {on:true, tr:key => english[key]};
    showArrivalGuide(code, text => messages.push(text));
    assert.ok(messages[1].includes(code + ' trip'));
    assert.ok(messages[1].includes(trail[0].en));
  } finally {
    delete globalThis.__i18n;
  }
  const [ax, az] = xz(lon, lat);
  let px = ax, pz = az;
  for (const { id, name, en, x, z } of trail) {
    const label = code + ' / ' + id;
    assert.ok(!visited.has(id), 'Repeated destination ' + label);
    visited.add(id);
    const site = landmarks.get(id), model = models.get(id);
    assert.ok(site?.kr && model?.glb && model.coll?.length, 'Missing world model ' + label);
    assert.equal(name, site.name, label);
    assert.match(name, /[가-힣]/, label);
    assert.equal(en, english[name], label);
    assert.match(en, /[A-Za-z]/, label);
    assert.doesNotMatch(en, /[가-힣]/, label);
    assert.deepEqual([x, z], xz(site.lon, site.lat).map(Math.round), label);
    assert.ok(Math.hypot(x - ax, z - az) <= 30000, 'Outside airport region ' + label);
    assert.ok(Math.hypot(x - px, z - pz) <= 20000, 'Long leg to ' + label);
    px = x;
    pz = z;
  }
  // A UI may consume stops or annotate them without changing the next flight.
  const first = trail.shift();
  first.x = NaN;
  const next = arrivalTrail(code);
  assert.equal(next.length, 3);
  assert.ok(Number.isFinite(next[0].x));
}

for (const code of ['ZZZ', 'constructor', '__proto__', undefined, null, ['CJU']]) {
  assert.deepEqual(arrivalTrail(code), []);
}
// A WebView without Object.hasOwn must still let passengers leave the hall.
const hasOwn = Object.hasOwn;
try {
  Object.hasOwn = undefined;
  const messages = [];
  showArrivalGuide('MWX', text => messages.push(text));
  assert.match(messages[0], /MWX 여행/);
  assert.equal(arrivalRows('MWX trip', 'a').length, 3);
  assert.deepEqual(arrivalTrail('constructor'), []);
} finally {
  Object.hasOwn = hasOwn;
}

console.log('Airport arrivals verified:', visited.size, 'regional landmarks');
