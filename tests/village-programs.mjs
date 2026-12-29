import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { O as origin } from '../scripts/lib/korea-cells.mjs';
import { journeySession } from '../public/journey/regional/session.js';
import { compile, pages } from '../scripts/regional-services/village-pages.mjs';
import { provinces, programs } from '../public/journey/rural/villages/catalog.js';
import { validate, reader, arrived, position, filter, reach } from '../public/journey/rural/villages/directory.js';

// Array positions are safe only while names and coordinates match the
// exact checked source. Reject drift before looking up any district.
const snapshot = file => JSON.parse(readFileSync(new URL('../data/places/' + file, import.meta.url)));
const sourceGroup = snapshot('portal-regions.json').groups.village;
const masks = snapshot('village-programs.json');
assert.throws(() => pages({ ...sourceGroup, rows: [...sourceGroup.rows].reverse() }, masks), /Review village/);
assert.throws(() => pages({ ...sourceGroup, license: '' }, masks), /Review village/);
assert.throws(() => pages(sourceGroup, { ...masks, tags: [...masks.tags].reverse() }), /Review village/);
const { result, outside, unclassified } = compile();
assert.equal(outside, 14);
assert.equal(unclassified, 3);
assert.equal(result.size, 16);
let total = 0, rural = 0, districts = 0, counties = 0, all = 0, max = 0, sample;
// Boarding a real bus leaves the avatar in walk mode with grounded feet.
// The phone reads the live bus trip, not a flag on the avatar.
const G = {
  st: { mode: 'walk', onGround: true, pos: {} },
  manifest: { origin },
  traffic: { busTrip: null },
};
let pin;
const handset = journeySession({ G, setNav: point => { pin = point; }, close() {} }).context();
const seen = new Set();
for (const [province,, url] of provinces) {
  const page = result.get(province);
  const bytes = readFileSync(url);
  max = Math.max(max, gzipSync(bytes).length);
  assert.deepEqual(validate(JSON.parse(bytes), province), page);
  assert.throws(() => validate(page, 'unknown'));
  total += page.rows.length;
  districts += page.towns.length;
  counties += page.towns.filter(town => town.endsWith('군')).length;
  for (const row of page.rows) {
    const key = JSON.stringify(row.slice(0, 1).concat(row.slice(2, 4)));
    assert(!seen.has(key));
    seen.add(key);
    const { lat, lon } = position(row);
    assert(handset.navigate(lat, lon, row[0]));
    G.st.pos = pin;
    G.traffic.busTrip = { bus: {} };
    assert(!arrived(handset, row), row[0] + ' while riding past');
    G.traffic.busTrip = null;
    assert(arrived(handset, row), row[0] + ' after getting off');
    if (page.towns[row[1]].endsWith('군')) rural++;
    all |= row[4];
    if (!sample && (row[4] & (row[4] - 1))) sample = row;
  }
  for (let i = 0; i < programs.length; i++) {
    const rows = filter(page, -1, i, position(page.rows[0]));
    assert.equal(rows.length, page.rows.filter(r => r[4] & (1 << i)).length);
    rows.forEach(({ row, d }, n) => {
      assert(row[4] & (1 << i));
      if (n) assert(d >= rows[n - 1].d);
    });
  }
}
assert.deepEqual([total, rural, districts, counties], [1242, 758, 158, 81]);
assert.equal(all, 2 ** programs.length - 1);
assert(max < 6000);

const current = position(sample);
const ctx = { game: { st: { onGround: true } }, mode: () => 'foot', position: () => current };
assert(arrived(ctx, sample));
ctx.game.interact = { inside: true };
assert(!arrived(ctx, sample));
ctx.game.interact.inside = false;
ctx.game.st.onGround = false;
assert(!arrived(ctx, sample));
ctx.game.st.onGround = true;
for (const mode of ['drive', 'cycle', 'other']) assert(!arrived({ ...ctx, mode: () => mode }, sample));
current.lat += (reach + 1) / 110950;
assert(!arrived(ctx, sample));

const a = provinces[0][0], b = provinces[1][0];
const page = result.get(a);
for (const [i, value] of [[0, '<x>'], [1, -1], [2, 0], [3, 0], [4, 0], [4, 2 ** programs.length]]) {
  const broken = structuredClone(page);
  broken.rows[0][i] = value;
  assert.throws(() => validate(broken, a));
}
const calls = [];
const source = reader((url, { signal }) => new Promise(resolve => calls.push({ url, resolve, signal })));
const first = source.read(0);
const second = source.read(1);
assert.equal(calls[0].url, provinces[0][2]);
assert(calls[0].signal.aborted);
calls[1].resolve({ ok: true, json: async () => result.get(b) });
assert.equal(await second, result.get(b));
calls[0].resolve({ ok: true, json: async () => page });
assert.equal(await first, undefined);
const closing = source.read(0);
source.cancel();
calls[2].resolve({ ok: false });
assert.equal(await closing, undefined);
const failure = source.read(0);
calls[3].resolve({ ok: false });
await assert.rejects(failure);
const retry = source.read(0);
calls[4].resolve({ ok: true, json: async () => page });
assert.equal(await retry, page);
await assert.rejects(source.read(-1));
console.log({ total, rural, districts, counties, max });
