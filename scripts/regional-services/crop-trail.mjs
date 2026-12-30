import { readFileSync, writeFileSync } from 'node:fs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { townServices } from './town-services.mjs';
import { validate } from '../../public/journey/crops/trail.js';
import { createPlaces } from '../../public/countryside/town/places.js';

const root = new URL('../../', import.meta.url);
const source = JSON.parse(readFileSync(new URL('data/places/crop-register.json', root)));
if (source.version !== 1 || source.release !== '2026-09-14' ||
    source.licence !== '이용허락범위 제한 없음' || source.inputRows !== 623371)
  throw Error('Review new crop source');

const locate = boundaryTowns();
const candidates = new Map();
const towns = JSON.parse(readFileSync(new URL('public/data/country/towns.json', root))).towns;
const pins = new Map();
// A pin is an existing in-game board in the district, never a farm address.
// Pick one station deterministically, giving preference to the larger eup.
for (const { kind, x, z } of townServices(towns, locate)) {
  if (kind !== 'board') continue;
  const [province, district, town] = locate(x,z).split('|');
  const label = province + ' ' + district.split(' ')[0];
  pins.set(x + ',' + z, [label, town]);
  if (!candidates.has(label)) candidates.set(label,[]);
  candidates.get(label).push([town,x,z]);
}
const order = ([t,x,z],[u,a,b]) => Number(u.endsWith('읍'))-Number(t.endsWith('읍')) ||
  (t === u ? x-a || z-b : t < u ? -1 : 1);
const groups = new Map(), crops = new Set();
for (const [district, crop, count] of source.records) {
  if (!candidates.has(district)) continue;
  if (!groups.has(district)) groups.set(district, []);
  groups.get(district).push([crop, count]);
  crops.add(crop);
}
const labels = [...crops].sort();
const rows = [...groups].map(([district, records]) => {
  const [town,x,z] = candidates.get(district).sort(order)[0];
  return [district, town, x, z, records.flatMap(([crop,n]) => [labels.indexOf(crop),n])];
});
const names = JSON.parse(readFileSync(new URL('data/places/crop-labels.json', root)));
const english = labels.map(name => names[name]);
// The scene already has every sign. Ship only differences from the SGIS
// survey: renamed towns and pins that failed the town-boundary check.
const corrections = [];
createPlaces(towns, 32).boards((name, x, z) => {
  const pin = pins.get(x + ',' + z);
  const [sido, county, town] = name.split('|');
  if (!pin || pin[0] !== sido + ' ' + county.split(' ')[0]) corrections.push([x,z,null]);
  else if (pin[1] !== town) corrections.push([x,z,pin[1]]);
});
const data = { version:1, date:source.release, labels, english, rows, corrections };
validate(data);
const path = new URL('public/data/country/crop-trail.json', root);
const text = JSON.stringify(data) + '\n';
if (process.argv.includes('--check')) {
  if (text !== readFileSync(path, 'utf8')) throw Error('Refresh crop trail');
} else writeFileSync(path, text);
console.log(rows.length, 'districts,', rows.filter(row => row[0].endsWith('군')).length, 'counties,',
  labels.length, 'products,', rows.reduce((n,row) => n + row[4].length/2,0), 'combinations');
