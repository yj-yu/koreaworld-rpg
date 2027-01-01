// Offline audit only. Neither the boundary index nor the raw village register
// should be imported by the regional pass at runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { areaIndex } from '../scripts/regional-services/areas.mjs';
import { fileURLToPath } from 'node:url';
import { provinces } from '../public/journey/regional-pass/outings-data.js';
import { districts } from '../scripts/regional-relay/districts.mjs';
import { loadBoundaries } from '../scripts/regional-relay/geography.mjs';
import { near, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { groundAt, lcAt } from '../scripts/lib/korea-landcover.mjs';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const areas = districts(json('data/gov/korea-sigungu-2025.json').rows);
const lookup = loadBoundaries(fileURLToPath(root), areas);
const village = json('data/places/portal-regions.json').groups.village;
assert.equal(village.url, 'https://www.data.go.kr/data/15013113/standard.do');
const register = new Set(village.rows.map(row => row.join(':')));

function checkApproach(lat, lon, label) {
  const [x,z] = xz(lon,lat);
  for (const c of [lcAt(x,z), ...groundAt(x,z)]) {
    assert(c !== 13 && c !== 255, label + ': water or unknown terrain');
  }
  const accessible = near(x,z,cell => cell.r.some(([,pts,cls,bridge]) => {
    if (bridge || cls < 2 || cls > 6) return false;
    for (let i = 2; i < pts.length; i += 2) {
      if (segD(x,z,pts[i-2],pts[i-1],pts[i],pts[i+1]) <= 120) return true;
    }
    return false;
  }));
  assert(accessible, label + ': no ordinary road within 120 m');
}

const covered = new Set(), locations = new Set(), regions = new Set();
for (const {id} of provinces) {
  const rows = json('public/journey/regional-pass/outings/' + id + '.json');
  const refs = new Map(json('data/journey/outings/' + id + '.json')
    .map(([key,...sources]) => [key,sources]));
  const older = rows.filter(([key]) => !key.includes('-village-'));
  for (const [key,theme,[[town]],stops] of rows) {
    const records = refs.get(key);
    if (!records.some(([code]) => code === '15013113')) continue;
    // A link can revisit an audited village. Count only its local itinerary
    // here. The link audit checks both towns against those original records.
    if (theme === 'link') {
      assert(key.startsWith(id + '-pair-'));
      continue;
    }
    assert(key.startsWith(id + '-village-'));
    const district = id + ':' + town;
    assert(town.endsWith('군') && id !== 'gg');
    assert(!covered.has(district), district);
    covered.add(district);
    regions.add(id);
    assert(older.some(([,other,[[name]]]) =>
      name === town && other !== 'link' && other !== theme), district);
    for (const [i,[name,,lat,lon]] of stops.entries()) {
      const area = lookup({lat,lon});
      assert.equal(area?.region, id, name);
      assert.equal(area?.name, town, name);
      const [code,ref] = records[i];
      if (code !== '15013113') continue;
      assert.equal(ref, [name,lat,lon].join(':'));
      assert(register.has(ref), ref);
      const point = lat + ',' + lon;
      assert(!locations.has(point), ref);
      locations.add(point);
      checkApproach(lat, lon, name);
    }
  }
}
assert.deepEqual([regions.size, covered.size, locations.size], [7,35,69]);
console.log('Village outings OK', { provinces:regions.size, counties:covered.size, villages:locations.size });

// Three counties gained local routes outside the village set. Check
// their museum, park and market walks against the archived public rows.
const leisure = json('data/places/portal-leisure.json').groups;
const traditional = json('data/places/portal-regions.json').groups.traditional;
const sources = new Map();
for (const group of [leisure.museum, leisure.park, traditional]) {
  assert.equal(group.license, '이용허락범위 제한 없음');
  const code = new URL(group.url).pathname.split('/')[2];
  sources.set(code, new Set(group.rows.map(row => row.join(':'))));
}
const walks = new Set(['gg-yeoncheon-market', 'jn-wando-market', 'jn-sinan-culture']);
for (const id of ['gg', 'jn']) {
  const rows = json('public/journey/regional-pass/outings/' + id + '.json');
  const refs = new Map(json('data/journey/outings/' + id + '.json')
    .map(([key,...items]) => [key,items]));
  for (const [key,,[[town]],stops] of rows) {
    if (!walks.delete(key)) continue;
    for (const [i,[name,,lat,lon]] of stops.entries()) {
      const area = lookup({lat,lon});
      assert.equal(area?.region, id, name);
      assert.equal(area?.name, town, name);
      const [code,ref] = refs.get(key)[i];
      assert.equal(ref, [name,lat,lon].join(':'));
      assert(sources.get(code)?.has(ref), ref);
      checkApproach(lat, lon, name);
    }
  }
}
assert.equal(walks.size, 0);

// A district can contain many islands. Do not add a hidden ferry crossing
// to these outings, even when a neighbouring island is within 10 km.
const boundary = new URL('data/places/regional-areas.json.gz', root);
const shapes = JSON.parse(gunzipSync(readFileSync(boundary))).districts;
const jeonnam = json('public/journey/regional-pass/outings/jn.json');
for (const [town,first,second] of [
  ['완도군','jn-wando-local','jn-wando-market'],
  ['신안군','jn-sinan-history','jn-sinan-culture'],
]) {
  const [,label,parts] = shapes.find(([,name]) => name.endsWith(' ' + town));
  const land = areaIndex(parts.map((part,i) => [String(10000 + i),label,[part]]));
  const stops = [first,second].flatMap(key => jeonnam.find(row => row[0] === key)[3]);
  const islands = new Set(stops.map(([,,lat,lon]) => land.at(...xz(lon,lat))));
  assert(islands.size === 1 && !islands.has(0), town);
}
