import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { portal, portalPlaces } from '../scripts/regional-services/portal.mjs';

const file = new URL('../data/places/portal-regions.json', import.meta.url);
const snapshot = JSON.parse(readFileSync(file, 'utf8'));

test('portal retains public facilities in remote island communities', async () => {
  const rows = await Array.fromAsync(portal());
  assert.equal(rows.length, Object.values(snapshot.groups).reduce((n, g) => n + g.rows.length, 0));
  assert.ok(rows.every(p => p.source === 'dataPortal' && Number.isFinite(p.x + p.z)));
  const groups = Object.groupBy(rows, p => p.kind);
  assert.ok(groups.library.some(r => /울릉도서관/.test(r.name) && r.x > 320000));
  assert.ok(groups.touristinfo.some(r => /저동여행자센터/.test(r.name) && r.x > 320000));
  assert.ok(groups.village.some(r => /사계어촌/.test(r.name) && r.z > 450000));
  assert.ok(groups.forest.some(r => /서귀포자연휴양림/.test(r.name) && r.z > 450000));
  assert.ok(groups.traditional.some(r => /대정오일시장/.test(r.name) && r.z > 450000));
});

test('the offline snapshot contains only labels, coordinates and origin metadata', () => {
  assert.deepEqual(snapshot.fields, ['name', 'lat', 'lon']);
  for (const group of Object.values(snapshot.groups)) {
    assert.match(group.title, /^전국.*표준데이터$/);
    assert.equal(group.license, '이용허락범위 제한 없음');
    assert.equal(group.url.replace('standard.do', 'fileData.do'), group.terms);
    assert.ok(group.inputRows >= group.rows.length);
    for (const [name, lat, lon, ...rest] of group.rows) {
      assert.equal(rest.length, 0);
      assert.doesNotMatch(name, /폐관|미운영|휴관|https?:|(?:\d[\s-]*){9}/);
      assert.ok(Number.isFinite(lat) && Number.isFinite(lon));
    }
  }
});

function modified(changes) {
  return {
    ...snapshot,
    groups: { ...snapshot.groups, library: { ...snapshot.groups.library, ...changes } },
  };
}

test('missing sources and silent schema changes require a review before baking', () => {
  for (const fields of [
    { license: '' },
    { url: snapshot.groups.village.url },
    { terms: '' },
    { dates: ['2026-02-02', '2025-03-01'] },
    { rows: [] },
    { inputRows: 0 },
  ]) assert.throws(() => [...portalPlaces(modified(fields))], /provenance/);
  assert.throws(() => [...portalPlaces({ ...snapshot, version: 2 })], /schema/);
  assert.throws(() => [...portalPlaces({ ...snapshot, fields: ['name', 'lon', 'lat'] })], /schema/);
});

test('reject invalid coordinates, unexpected contact fields and duplicate locations', () => {
  for (const row of [
    ['지역 문고', 127, 34], ['도서관', null, 128], ['관광안내소', 32, 127],
    ['<b>작은도서관</b>', 35, 128], ['이름', 35, 129, 'address']
  ]) assert.throws(() => [...portalPlaces(modified({ rows: [row] }))], /portal/);
  const rows = [['마을문고', 35, 127], ['마을 문고', 35, 127]];
  assert.throws(() => [...portalPlaces(modified({ rows }))], /Duplicate/);
  rows[1][1] = 36;
  assert.equal([...portalPlaces(modified({ rows }))].filter(p => p.kind === 'library').length, 2);
});
