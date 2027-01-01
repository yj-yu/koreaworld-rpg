import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CITY_DATA } from '../public/journey/city-data.js';
import { loadWalks } from '../public/journey/district-walk-core.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { readWalkSite, SCENE_BASE, signature, walkId } from '../public/journey/district-walk-sites.js';
import { provinces } from '../public/journey/heritage-directory-core.js';
import { regionalPhotoRows } from '../public/journey/photo-data.js';
import { loopLen } from '../public/journey/tour-core.js';
import { treeProvinces } from '../public/journey/tree-directory-core.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';

const root = new URL('../public/data/walk-local/', import.meta.url);
const rows = walkRows(), cities = CITY_DATA.cities, photos = regionalPhotoRows();
const files = provinces.map(([, , url]) => url.pathname.split('/').at(-1));
assert.deepEqual(readdirSync(root).sort(), files.sort());

// Use the untrimmed registers to reproduce the original route, independent of
// the new pack builder and its lookup. Compare metadata and distances too.
function original([district, expected, ...refs], packs) {
  const stops = refs.map(ref => {
    const site = readWalkSite(district, ref, packs);
    assert.ok(site, district + ' / ' + ref);
    const [x, z] = toWorld(site.lat, site.lon);
    return { ...site, x, z };
  });
  assert.equal(signature(stops), expected, district);
  const city = cities.find(c => c.id === district).name;
  return { id: walkId(district), district, city, stops, len: loopLen(stops) };
}

// Count a cold visit to each province once, separately from single-route
// restores. The album is shipped in JS already, so it costs no old request.
const before = { requests: 0, gzip: 0, bytes: 0 };
const after = { requests: 0, gzip: 0, bytes: 0 };
function charge(total, bytes) {
  total.requests++;
  total.bytes += bytes.length;
  total.gzip += gzipSync(bytes).length;
}

let largest = 0, checked = 0, localOnly = 0, mixed = 0, sample;
for (const [province, , heritageUrl] of provinces) {
  const treeUrl = treeProvinces.find(([key]) => key === province)[2];
  const url = new URL(heritageUrl.pathname.split('/').at(-1), root);
  const region = rows.filter(([id]) => id.startsWith(province + ' '));
  assert.ok(region.length, province);
  const refs = new Set(region.flatMap(row => row.slice(2)));
  const registers = [treeUrl, heritageUrl].map((src, kind) => {
    const bytes = readFileSync(src);
    if ([...refs].some(ref => ref % 3 === kind)) charge(before, bytes);
    const source = JSON.parse(bytes);
    assert.equal(source.province, province);
    return source.rows;
  });
  registers.push(photos);
  const expected = region.map(row => original(row, { trees: registers[0], heritage: registers[1], photos }));
  const bytes = readFileSync(url);
  const pack = JSON.parse(bytes);
  assert.equal(pack.v, 1);
  assert.equal(pack.province, province);
  const needed = new Set([...refs].filter(ref => !(ref % 3 === 2 && Math.floor(ref / 3) >= SCENE_BASE)));
  for (const entry of pack.rows) {
    assert.equal(entry.length, 2);
    const [ref, row] = entry;
    assert.ok(needed.delete(ref), province + ' duplicate or unused reference ' + ref);
    assert.deepEqual(row, registers[ref % 3][Math.floor(ref / 3)], province + ' / ' + ref);
  }
  assert.equal(needed.size, 0, province + ' missing references');
  const size = gzipSync(bytes).length;
  assert.ok(size <= 4096, province + ' pack exceeds 4 KiB gzip');
  largest = Math.max(largest, size);

  async function load(selection, cold) {
    const signal = new AbortController().signal;
    let requests = 0;
    const fetchData = async (input, options) => {
      assert.equal(options.signal, signal);
      assert.equal(new URL(input).pathname, url.pathname);
      requests++;
      if (cold) charge(after, bytes);
      return { ok: true, json: async () => JSON.parse(bytes) };
    };
    const walks = await loadWalks(selection, cities, toWorld, { signal, fetchData });
    const kinds = new Set(selection.flatMap(row => row.slice(2)).map(ref => ref % 3));
    kinds.delete(2);
    assert.equal(requests, Number(kinds.size > 0), selection[0][0]);
    if (!cold && kinds.size === 0) localOnly++;
    if (!cold && kinds.size === 2) mixed++;
    return walks;
  }
  assert.deepEqual(await load(region, true), expected);
  for (const [i, row] of region.entries()) {
    assert.deepEqual(await load([row], false), [expected[i]]);
    checked++;
  }
  sample ??= { region, pack };
}
assert.equal(checked, rows.length);
assert.ok(localOnly && mixed, 'exercise both zero-request and mixed-source restores');
assert.equal(after.requests, provinces.length);
assert.ok(after.requests < before.requests);
assert.ok(after.gzip * 5 < before.gzip && after.bytes * 5 < before.bytes);

// The shipped no-request walks currently use scene IDs. A restored pair of
// ordinary album IDs should also resolve locally, even without a scene.
const district = photos.find(([id], i) => photos.some(([other], j) => i !== j && id === other))[0];
const albumRefs = photos.flatMap(([id], i) => id === district ? [3 * i + 2] : []).slice(0, 2);
const sites = albumRefs.map(ref => readWalkSite(district, ref, { photos }));
const album = [district, signature(sites), ...albumRefs];
assert.deepEqual(await loadWalks([album], cities, toWorld, { fetchData: assert.fail }), [original(album, { photos })]);

// A catalogue mismatch must never silently move an active walk. Use fresh
// copies so that one bad response cannot hide a failure in another case.
const { region, pack } = sample;
async function rejects(change) {
  const broken = structuredClone(pack);
  change(broken);
  const fetchData = async () => ({ ok: true, json: async () => broken });
  await assert.rejects(loadWalks(region, cities, toWorld, { fetchData }), /catalogue/);
}
await rejects(p => { p.v++; });
await rejects(p => { p.province = 'wrong'; });
await rejects(p => { p.rows = []; });
await rejects(p => { p.rows.pop(); });
await rejects(p => { p.rows.push(p.rows[0]); });
await rejects(p => { p.rows[0] = null; });
await rejects(p => { p.rows[0].push(null); });
await rejects(p => { p.rows.push([-1, []]); });
await rejects(p => { p.rows.push([Number.MAX_SAFE_INTEGER + 1, []]); });
await rejects(p => { p.rows.push([9000, null]); });
await rejects(p => { while (p.rows.length < 129) p.rows.push([9000 + p.rows.length, []]); });
await rejects(p => { p.rows[0][0] = String(p.rows[0][0]); });
await rejects(p => { p.rows[0][1] = []; });
await rejects(p => {
  const [, tree] = p.rows.find(([ref]) => ref % 3 === 0);
  tree[7] += 0.001;
});
assert.deepEqual(await loadWalks([], cities, toWorld, { fetchData: assert.fail }), []);
console.log('[PASS] district walk packs', { checked, localOnly, mixed, before, after, largest });
