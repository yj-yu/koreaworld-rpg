// node scripts/regional-services/audit-parking-search.mjs
// Offline comparison of the search reader against the full parked-car decoder.
// The full list and administrative boundaries are never loaded by the phone.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parkingSearch } from '../../public/app-ext/search-parking.js';
import { decodeLots, TILE } from '../../public/traffic-ext/parking-lots-tile.js';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';

const root = new URL('../../public/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root)));
const dir = new URL('data/parking-std/', root);
const towns = json('data/country/towns.json').towns;
const manifest = json('chunks/manifest.json');
const locate = boundaryTowns(), districts = new Set(), counties = new Set(), rural = new Set();
const tiles = new Map(), points = [];
const files = readdirSync(dir).map(file => {
  const [, x, z] = /^p_(-?\d+)_(-?\d+)\.bin$/.exec(file);
  return { file, x: Number(x), z: Number(z) };
}).sort((a, b) => a.x - b.x || a.z - b.z);

let total = 0, shared = 0, privateCount = 0, ruralPoints = 0;
for (const { file, x, z } of files) {
  const bytes = readFileSync(new URL(file, dir));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  tiles.set(x + ',' + z, view);
  for (const lot of decodeLots(view, x, z).lots) {
    total++;
    if (lot.div !== 'public') { privateCount++; continue; }
    if (lot.shared) { shared++; continue; }
    assert.ok(lot.name);
    points.push(lot);
    const label = locate(lot.x, lot.z);
    if (!label) continue;
    const [province, district, town] = label.split('|');
    const key = province + '|' + district;
    districts.add(key);
    if (district.endsWith('군')) counties.add(key);
    if (/[읍면]$/.test(town)) { rural.add(label); ruralPoints++; }
  }
}

const fee = { free: '무료 주차', paid: '유료 주차', mixed: '혼합 요금' };
const max = { probes: 0, bytes: 0 };
const coverage = { all: 0, free: 0 }, ruralAnchors = { total: 0, all: 0, free: 0 };
for (const [name, x, z] of towns) {
  // No spatial index or short-list reuse on the reference side. In a
  // distance tie, keep the original x, z tile order and trailer row order.
  const isRural = /[읍면]$/.test(name);
  if (isRural) ruralAnchors.total++;
  const candidates = [];
  for (const lot of points) {
    const d = (x - lot.x) ** 2 + (z - lot.z) ** 2;
    if (d <= (TILE / 2) ** 2) candidates.push({ d, lot });
  }
  candidates.sort((a, b) => a.d - b.d);
  for (const kind of ['all', 'free']) {
    const query = kind === 'free' ? '무료 공영주차장' : '공영주차장';
    const expected = candidates.filter(c => kind === 'all' || c.lot.fee === kind).slice(0, 14);
    if (expected.length) {
      coverage[kind]++;
      if (isRural) ruralAnchors[kind]++;
    }
    let probes = 0, bytes = 0, fetches = 0;
    const traffic = { parkingTile(i, j) {
      probes++;
      const view = tiles.get(i + ',' + j);
      if (view) bytes += view.byteLength;
      return view ?? false;
    } };
    const rows = await parkingSearch(query, { x, z }, manifest, new AbortController().signal,
      () => { fetches++; throw Error('unexpected request'); }, traffic);
    const where = name + ' ' + query;
    assert.equal(fetches, 0, where);
    assert.ok(probes <= 4, where);
    max.probes = Math.max(max.probes, probes);
    max.bytes = Math.max(max.bytes, bytes);
    assert.equal(rows.length, expected.length, where);
    for (const [i, { lot }] of expected.entries()) {
      const [title, detail, type, px, pz] = rows[i];
      assert.deepEqual([title, type, px, pz], [lot.name.replaceAll('->', '→').replaceAll('<-', '←'), 'p', lot.x, lot.z], where);
      assert.ok(detail.includes(fee[lot.fee]), where);
      assert.ok(detail.includes('등록 주차면 ' + lot.spots + '면'), where);
    }
  }
}
console.log({ tiles: files.length, total, shared, privateCount, publicPins: points.length,
  free: points.filter(p => p.fee === 'free').length, districts: districts.size,
  counties: counties.size, ruralPoints, townships: rural.size, anchors: towns.length, coverage, ruralAnchors, max });
