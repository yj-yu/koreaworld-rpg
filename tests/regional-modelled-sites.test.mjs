import test from 'node:test';
import assert from 'node:assert/strict';
import { modelledSites } from '../scripts/regional-services/modelled-sites.mjs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';

const sample = {
  class: '국보', name: '부여 정림사지 오층석탑', province: '충남', county: '부여군',
  lat: '36.279297', lon: '126.913363', kind_code: '11', number: '0000090000000', province_code: '34',
};
const candidates = (rows, covers = () => true) => [...modelledSites(rows, { covers })];

test('KHS points near hand-built landmarks retain registered coordinates', () => {
  const sites = [...modelledSites()], areas = loadAreas(), districts = new Set();
  for (const { name, x, z, kind, source } of sites) {
    assert.equal(kind, 'monument');
    assert.equal(source, 'khs');
    assert.ok(Number.isFinite(x) && Number.isFinite(z));
    assert.doesNotMatch(name, /[<>\p{Cc}\p{Cf}]/u);
    const district = areas.at(Math.round(x), Math.round(z));
    if (district) districts.add(district);
  }
  assert.ok(districts.size >= 150, 'broad coverage across the regional districts');
  for (const [name, lat, lon] of [
    [sample.name, +sample.lat, +sample.lon],
    ['경주 첨성대', 35.834696, 129.218994],
    ['합천 해인사 장경판전', 35.801602, 128.09872],
  ]) {
    const [x, z] = toWorld(lat, lon);
    assert.deepEqual(sites.filter(p => p.name === name), [{ name, x, z, kind: 'monument', source: 'khs' }]);
  }
});

test('skip ordinary geometry, movable works, trees, living traditions and Seoul', () => {
  assert.deepEqual(candidates([sample], () => false), []);
  for (const patch of [
    { name: '정림사지 석탑 탱화' }, { name: '부여 은행나무', class: '천연기념물' },
    { class: '국가무형유산' }, { province: '서울특별시' }, { province_code: '11' },
  ]) assert.deepEqual(candidates([{ ...sample, ...patch }]), []);
});

test('ordinary neighbours count towards crowding, distant homonyms survive', () => {
  const rows = ['석탑', '석등', '탑비', '당간', '산성'].map((form, i) => ({
    ...sample, name: '시험 ' + form, number: String(i + 1).padStart(13, '0'),
  }));
  assert.equal(candidates(rows).length, 4);
  assert.deepEqual(candidates(rows, (x, z, name) => name === '시험 산성'), []);
  const sites = candidates([sample, { ...sample, lat: '36.2799' }, { ...sample, lat: '36.289' }]);
  assert.equal(sites.length, 2);
});

test('reject missing or malformed data and unsafe labels', () => {
  assert.throws(() => candidates([]), /Missing KHS/);
  for (const patch of [
    { lat: '' }, { lon: 'Infinity' }, { lat: '126.9' }, { number: undefined },
    { name: '시험\n석탑' }, { name: '시험<석탑' }, { class: 'unknown' },
  ]) assert.throws(() => candidates([{ ...sample, ...patch }]), /Invalid/);
});
