import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { decode, kerbCell, kerbKey, provincesFor, tagPlaces, terminalOf } from '../public/traffic-ext/bus-terminals-core.js';

const read = path => JSON.parse(readFileSync(new URL('../public/' + path + '.json', import.meta.url)));
const index = read('data/bus-terminals/index');
const pages = new Map(index.p.map(([slug, province]) => [slug, decode(read('data/bus-terminals/' + slug), province)]));
const all = [...pages.values()].flat();
const { s, r } = read('bus/coach/index');
const areas = loadAreas(), covered = new Set(), districts = new Set();
let linked = 0;
for (const [id, [name, x, z]] of s.entries()) {
  // Use only the pages an isolated stop already loads, not the national list.
  const stop = Object.freeze({ name, x, z, km: 48, fare: 5600, across: 1, stops: Object.freeze(['A']) });
  const nearby = provincesFor(index, [stop]).flatMap(slug => pages.get(slug));
  const [result] = tagPlaces([stop], nearby);
  const { terminal, words, ...trip } = result;
  assert.deepEqual(trip, stop);
  assert.equal(terminal, terminalOf(all, stop) ?? undefined);
  if (terminal) { linked++; continue; }
  const area = areas.names[areas.at(x, z)];
  if (!nearby.length || !area) { assert.equal(result, stop); continue; }
  assert.equal(words, area, name);
  covered.add(id);
  districts.add(words);
}
// The two wrongly routed Mungyeong kerbs no longer contribute separate
// links. Keep the existing university and Jeomchon terminal matches.
// The separate Juam bay adds one match without moving Hongseong.
assert.equal(linked, 423);
const gwangcheon = s.filter(([name]) => name === '광천');
assert.deepEqual(gwangcheon.map(([name, x, z]) => terminalOf(all, { name, x, z }).name).sort(),
  ['광천버스터미널', '주암터미널']);
for (const [name, expected] of [['청주대', '청주대정류'], ['점촌', '점촌시외버스터미널']]) {
  const [[, x, z]] = s.filter(([label]) => label === name);
  assert.equal(terminalOf(all, { name, x, z }).name, expected);
}
for (const [name, x, z] of s.filter(([name]) => ['태인', '신태인'].includes(name))) {
  const expected = name === '태인' ? '태인터미널' : '신태인공용버스터미널';
  assert.equal(terminalOf(all, { name, x, z }).name, expected);
}
const [, jx, jz] = s.find(([name]) => name === '진도');
assert.equal(terminalOf(all, { name: '진도', x: jx, z: jz }).name, '진도공용터미널');
assert.equal(covered.size, 186);
const near = { name: '안성', x: 59642, z: 188549 };
assert.match(tagPlaces([near], all)[0].words, /무주군/);
const [name, x, z] = s[[...covered][0]];
const shifted = { name: 'unrelated', x: x + 1, z };
assert.equal(tagPlaces([shifted], all)[0], shifted);
assert.equal(tagPlaces([near], [])[0], near);
for (const [name, district] of [
  ['다목시외버스터미널', '강원 화천군'],
  ['대둔산공용버스터미널', '전북 완주군'],
  ['내포신도시 고속시외버스 정류소', '충남 예산군'],
]) {
  const t = all.find(t => t.name === name);
  assert.equal(t.prov + ' ' + t.county, district);
}
const routes = r.filter(route => route[2].some(i => covered.has(i)));
console.log(`Coach district search: ${covered.size} roadside stops, ${districts.size} districts, ${routes.length} routes, ${linked} existing terminal links`);

assert.equal(kerbKey(0, 500000), null);
assert.equal(kerbKey(1.2, 0), null);
assert.equal(kerbCell({ x: 6, z: 5 }, [1, 1, 6, 5]), 1 << 29);
assert.equal(kerbCell({ x: -1, z: 0 }, [0, 0, 6, 5]), 0);
const full = { p: index.p.map(row => row.slice(0, 8)) };
const coarse = { ...index, p: index.p.map(row => [...row.slice(0, 8), row[8].slice(0, 5)]) };
const size = page => Buffer.byteLength(JSON.stringify(page));
const pageBytes = new Map(index.p.map(([slug]) => [slug, size(read('data/bus-terminals/' + slug))]));
for (const row of index.p) {
  assert.ok([0, 5, 9].includes(row[8].length));
  if (row[8].length === 9) assert.equal(row[8].slice(5).reduce((mask, part) => mask | part, 0), row[8][4]);
}
for (const [name, x, z] of s) {
  const point = { name, x, z };
  const match = ix => {
    const slugs = provincesFor(ix, [point]);
    return tagPlaces([point], slugs.flatMap(slug => pages.get(slug)))[0];
  };
  assert.deepEqual(match(index), match(coarse), name);
}
// Compare identical simulated cold lookups for every possible origin,
// including all stops on a shared itinerary, independent of departure clock.
const adjacent = s.map(() => new Set());
for (const [, , calls] of r) for (const i of calls) for (const j of calls) if (i !== j) adjacent[i].add(j);
let normal = 0, prior = 0, filtered = 0, oldBytes = 0, newBytes = 0;
for (const group of adjacent) {
  const stops = [...group].map(i => {
    const [name, x, z] = s[i];
    return { name, x, z };
  });
  const before = provincesFor(full, stops), after = provincesFor(index, stops);
  const previous = provincesFor(coarse, stops);
  assert.ok(after.every(slug => before.includes(slug) && previous.includes(slug)));
  prior += previous.length;
  oldBytes += previous.reduce((n, slug) => n + pageBytes.get(slug), size(coarse));
  newBytes += after.reduce((n, slug) => n + pageBytes.get(slug), size(index));
  normal += before.length;
  filtered += after.length;
}
assert.ok(filtered < normal * 0.95);
assert.ok(filtered < prior && newBytes < oldBytes);
console.log(`Coarse → fine: ${prior} → ${filtered} pages, ${oldBytes} → ${newBytes} bytes including indexes`);
console.log(`Province requests across ${s.length} origins: ${normal} full bounds, ${filtered} filtered`);
