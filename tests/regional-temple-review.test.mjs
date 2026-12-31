import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { reviewBoseoksa } from '../scripts/regional-services/temple-review.mjs';

const areas = loadAreas();
const original = [42187, 159349];
const destination = [43889, 167728];
const district = areas.at(...destination);

function fixture() {
  const temple = ['보석사', ...original, 'temple', district];
  const site = ['보석사', ...destination, 'attraction', district];
  const tree = ['보석사 은행나무', ...destination, 'attraction', district];
  // Put a homonym first so a name-only match cannot pass accidentally.
  const elsewhere = [53275, 85501];
  const other = ['보석사', ...elsewhere, 'temple', areas.at(...elsewhere)];
  const otherSite = [...other];
  otherSite[3] = 'attraction';
  const groups = new Map([
    ['temple', [other, temple]],
    ['attraction', [otherSite, tree, site]]
  ]);
  return { groups, temple, site, other };
}

test('the two Boseoksa reference points are in Geumsan and match both archived sources', () => {
  const wiki = JSON.parse(readFileSync(new URL('../data/places/wikidata-culture.json', import.meta.url)));
  const portal = JSON.parse(readFileSync(new URL('../data/places/portal-attractions.json', import.meta.url)));
  assert.deepEqual(wiki.items.filter(r => r[0] === 'Q12598374'),
    [['Q12598374', '보석사', 127.456111, 36.130278, 'Q5393308']]);
  const sites = portal.rows.filter(([name]) => name === '보석사');
  assert.deepEqual(sites, [['보석사', 36.054757, 127.475397]]);
  assert.deepEqual(xz(127.456111, 36.130278).map(Math.round), original);
  assert.deepEqual(xz(127.475397, 36.054757).map(Math.round), destination);
  assert.equal(areas.names[district], '충남 금산군');
  assert.equal(areas.at(...original), district);
});

test('move only the reviewed temple and return the exact tourism row for name deduplication', () => {
  const { groups, temple, site, other } = fixture();
  assert.notEqual(other[4], district);
  const expected = structuredClone(groups);
  expected.get('temple')[1].splice(1, 2, ...destination);
  assert.equal(reviewBoseoksa(groups, areas), site);
  assert.equal(groups.get('temple')[1], temple);
  assert.equal(groups.get('attraction')[2], site);
  assert.deepEqual(groups, expected);
});

function rejectUnchanged(groups) {
  const before = structuredClone(groups);
  assert.throws(() => reviewBoseoksa(groups, areas), /Boseoksa/);
  assert.deepEqual(groups, before);
}

for (const kind of ['temple', 'attraction']) {
  test('reject missing or duplicated Boseoksa evidence in ' + kind, () => {
    for (const duplicate of [false, true]) {
      const { groups } = fixture();
      const rows = groups.get(kind);
      if (duplicate) rows.push([...rows.at(-1)]);
      else rows.pop();
      rejectUnchanged(groups);
    }
  });

  test('reject drift in either coordinate or district of the ' + kind + ' row', () => {
    for (const field of [1, 2, 4]) {
      const { groups, other } = fixture();
      const row = groups.get(kind).at(-1);
      row[field] = field === 4 ? other[4] : row[field] + 1;
      rejectUnchanged(groups);
    }
  });
}

test('reject a different temple already occupying the destination', () => {
  const { groups } = fixture();
  groups.get('temple').push(['다른 사찰', ...destination, 'temple', district]);
  rejectUnchanged(groups);
});
