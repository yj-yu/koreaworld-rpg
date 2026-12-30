#!/usr/bin/env node
// 전국 공공시설 배정 검증. Writes only to stdout. No fetch, git or bake required.
// node research/seoulsim/audit-service-districts.mjs [--json] [--baseline old-korea-gov.json]
// --json includes every district and every facility that crossed a province,
// needed a proxy, or changed district under a five metre offset.
import { readFileSync } from 'node:fs';
import { deepStrictEqual, ok, strictEqual } from 'node:assert';
import { loadAreas } from '../../scripts/regional-services/areas.mjs';
import { xz } from '../../scripts/lib/korea-cells.mjs';
import { setSeoulDistricts, setSeoulDistrictBoundaries, detectSeoulDistrictStrict } from '../../src/districts.js';
import { directoryCounts, serviceFloor } from './service-floors.mjs';
import { jurisdiction, kinds } from './service-districts.mjs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)));
const model = read('public/data/gov/korea-gov.json');
const source = read('data/gov/overture-korea-services.json');
const nameOf = unit => unit.short + ' ' + unit.name;
const province = label => label.split(' ')[0];
const empty = () => Object.fromEntries(kinds.map(kind => [kind, 0]));
const districts = new Map(model.units.map(unit => [nameOf(unit), {
  unit, before: empty(), after: empty(), incoming: 0, outgoing: 0, restored: 0,
}]));
strictEqual(districts.size, model.units.length, 'Duplicate published district');

// The published centres already include the atlas adjustments. Reconstruct
// the original search order because the first equal-distance anchor won.
const anchors = model.units.map(unit => [unit.lat, unit.lon, nameOf(unit)]);
for (const [short, name, lat, lon] of read('public/data/korea-atlas.json').regions) {
  const region = short === '광주' || short === '전남' ? '전남광주' : short;
  const label = region + ' ' + name.split(' ')[0];
  if (districts.has(label)) anchors.push([lat, lon, label]);
}

function closest(lat, lon, restrict) {
  let label = '', distance = Infinity;
  const scale = Math.cos(lat * Math.PI / 180);
  for (const [y, x, key] of anchors) {
    if (restrict && province(key) !== restrict) continue;
    const d = (y - lat) ** 2 + ((x - lon) * scale) ** 2;
    if (d < distance) { distance = d; label = key; }
  }
  return Math.sqrt(distance) * 111 <= 40 ? label : '';
}

// Inspect both polygon sources separately, before any fallback. A conflict
// between vintages is distinct from a point with neither source available.
const areas = loadAreas();
const regional = areas.names.map(name => name && jurisdiction(name));
const rings = read('public/data/seoul-district-boundaries.json');
strictEqual(Object.keys(rings).length, 25);
setSeoulDistricts(Object.keys(rings).map(name => ({ name })));
setSeoulDistrictBoundaries(rings);
const labels = new Set([...regional.slice(1), ...Object.keys(rings).map(name => '서울 ' + name)]);
deepStrictEqual(labels, new Set([...districts.keys(), ...model.noPop]), 'Unmatched polygon and model labels');

function polygon(lat, lon) {
  const area = regional[areas.at(...xz(lon, lat))];
  const seoul = detectSeoulDistrictStrict(lat, lon);
  if (area && seoul) return 'overlap';
  return area || (seoul ? '서울 ' + seoul.name : '');
}

// Sensitivity screen, not a distance-to-border measurement. Sample the
// four cardinal directions with the same local approximation as the bake.
function sensitive(lat, lon, label) {
  const dy = 5 / 111000, dx = dy / Math.cos(lat * Math.PI / 180);
  return polygon(lat + dy, lon) !== label || polygon(lat - dy, lon) !== label ||
    polygon(lat, lon + dx) !== label || polygon(lat, lon - dx) !== label;
}

const totals = { rows: source.rows.length, direct: 0, proxy: 0, overlap: 0, unmatched: 0,
  moved: 0, movedMedical: 0, crossedProvince: 0, proxyCrossedProvince: 0,
  restored: 0, dropped: 0, sensitive: 0, sensitiveMoves: 0 };
const transfers = {}, exceptions = [], review = [];
const byKind = Object.fromEntries(kinds.map(kind => [kind, {
  before: 0, after: 0, moved: 0, crossedProvince: 0, restored: 0, dropped: 0,
}]));
for (const [i, [kind, lat, lon]] of source.rows.entries()) {
  ok(kinds.includes(kind) && Number.isFinite(lat) && Number.isFinite(lon), 'Invalid source row ' + i);
  const label = polygon(lat, lon), from = closest(lat, lon);
  const mode = !label ? 'unmatched' : label === 'overlap' ? 'overlap'
    : model.noPop.includes(label) ? 'proxy' : 'direct';
  const to = mode === 'direct' ? label : mode === 'proxy' ? closest(lat, lon, province(label)) : from;
  totals[mode]++;
  const edge = sensitive(lat, lon, label);
  if (edge) totals.sensitive++;
  const record = { i, kind, lat, lon, label, mode, from, to, edge };
  const sector = byKind[kind];
  if (from) { districts.get(from).before[kind]++; sector.before++; }
  if (to) { districts.get(to).after[kind]++; sector.after++; }
  if (mode !== 'direct' || !to) exceptions.push(record);
  if (edge || !from || (to && province(from) !== province(to))) review.push(record);
  if (!to) {
    totals.dropped++;
    sector.dropped++;
    ok(!from, 'Previously counted facility lost at row ' + i);
  } else if (!from) {
    totals.restored++;
    sector.restored++;
    districts.get(to).restored++;
  } else if (from !== to) {
    districts.get(from).outgoing++;
    districts.get(to).incoming++;
    totals.moved++;
    sector.moved++;
    if (edge) totals.sensitiveMoves++;
    if (kind === 'hospital' || kind === 'health_center') totals.movedMedical++;
    if (province(from) !== province(to)) {
      totals.crossedProvince++;
      if (mode === 'proxy') totals.proxyCrossedProvince++;
      sector.crossedProvince++;
      const pair = province(from) + ' -> ' + province(to);
      transfers[pair] = (transfers[pair] || 0) + 1;
    }
  }
}

// Compare raw counts before applying floors. The six capacity columns of
// the model are weighted service units and do not count individual facilities.
function capacity(f, pop) {
  return [4 * Math.max(1, f.police_hq) + f.police, Math.max(1, f.fire, Math.round(pop / 80000)),
    f.hospital + 2 * Math.max(1, f.health_center), f.school,
    f.dong_office + 3 * Math.max(1, f.gu_office), f.library].map(n => n + .5);
}
const services = model.services.map(([id]) => id);
deepStrictEqual(services, ['police', 'fire', 'health', 'school', 'admin', 'library']);
const byService = Object.fromEntries(services.map(id => [id, { increased: 0, decreased: 0, delta: 0 }]));
// Keep map movement totals separate from independent inventory corrections.
const directory = directoryCounts(model.units, polygon);
const additions = { school: 0, library: 0 };
const results = [];
for (const [name, { unit, before, after, incoming, outgoing, restored }] of districts) {
  const floor = directory.counts.get(name);
  const published = serviceFloor(after, floor);
  deepStrictEqual(published, unit.fac, name + ' facility mismatch');
  for (const kind of Object.keys(additions)) additions[kind] += published[kind] - after[kind];
  const delta = Object.fromEntries(kinds.map(kind => [kind, after[kind] - before[kind]]));
  strictEqual(Object.values(delta).reduce((a, b) => a + b, 0), incoming - outgoing + restored, name);
  const oldCap = capacity(before, unit.pop);
  deepStrictEqual(capacity(published, unit.pop), unit.cap, name + ' capacity mismatch');
  const capacityDelta = {};
  for (const [index, id] of services.entries()) {
    const difference = unit.cap[index] - oldCap[index];
    capacityDelta[id] = difference;
    byService[id].delta += difference;
    if (difference) byService[id][difference > 0 ? 'increased' : 'decreased']++;
  }
  results.push({ name, before, after, floor, published, delta, capacityDelta, incoming, outgoing, restored });
}
const changed = results.filter(row => Object.values(row.delta).some(Boolean));
totals.changedDistricts = changed.length;
totals.changedCounties = changed.filter(row => districts.get(row.name).unit.type === '군').length;
for (const [kind, row] of Object.entries(byKind)) {
  row.delta = row.after - row.before;
  strictEqual(row.delta, row.restored, kind);
}

const args = process.argv.slice(2);
const baseline = args.indexOf('--baseline');
if (baseline >= 0) {
  const previous = JSON.parse(readFileSync(args[baseline + 1]));
  deepStrictEqual(previous.units.map(nameOf), [...districts.keys()]);
  for (const unit of previous.units) {
    const name = nameOf(unit);
    deepStrictEqual(districts.get(name).before, unit.fac, name + ' baseline mismatch');
    deepStrictEqual(capacity(unit.fac, unit.pop), unit.cap, name + ' baseline capacity mismatch');
  }
}

if (args.includes('--json')) {
  console.log(JSON.stringify({ release: source.release, baselineVerified: baseline >= 0, totals,
    byKind, byService, directory: directory.stats, additions, transfers, exceptions, review, districts: results }, null, 2));
} else {
  console.log('시설 배정 검증 / Service allocation audit', source.release, totals);
  console.table(byKind);
  console.table(directory.stats);
  console.log('학교와 도서관 보완 / Additional service units', additions);
  console.table(byService);
  console.log('광역 이동 / Province transfers', transfers);
  console.table(exceptions.filter(row => row.mode !== 'proxy' || !row.to));
  console.log('5m 이동 시 경계 판정이 달라지는 지점 / Sensitive to a 5 m offset');
  console.table(review.filter(row => row.edge));
  const volume = row => row.incoming + row.outgoing + row.restored;
  console.log('이동 건수 상위 10곳 / Most facility movements');
  console.table(results.sort((a, b) => volume(b) - volume(a)).slice(0, 10)
    .map(({ name, incoming, outgoing, restored, delta }) => ({ name, incoming, outgoing, restored, ...delta })));
}
