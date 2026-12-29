// A search for the municipality itself should survive the 14-row shortlist.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { firstPlaces } from '../public/app-ext/search-rows.js';

registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  },
});
const { rankSearchMatch } = await import('../src/search/index.js');
const { rows } = JSON.parse(readFileSync(new URL('../data/gov/korea-sigungu-2025.json', import.meta.url)));
// Mirror map.js indexNames: the province is in both the title and subtitle.
const atlas = (province, name) => [province + ' ' + name, province, 'a'];
for (const [name, province, kind] of rows) {
  const region = atlas(province, name);
  const queries = [name];
  if (kind === '군' || kind.endsWith('시')) queries.push(name.slice(0, -1));
  for (const q of queries) {
    const score = rankSearchMatch(region, q, 500);
    assert.ok(score < rankSearchMatch([name + '청', province, 'p'], q, 1), region[0] + ' / ' + q);
    assert.ok(score > rankSearchMatch([q, '', 'l'], q, 600), 'literal match: ' + q);
  }
}

const gangwon = atlas('강원특별자치도', '고성군');
const gyeongnam = atlas('경상남도', '고성군');
for (const q of ['고성', '고성군']) {
  assert.ok(rankSearchMatch(gangwon, q, 190) > rankSearchMatch(gyeongnam, q, 12));
}
for (const q of ['강원 고성', '강원  고성군', '강원특별자치도 고성']) {
  assert.ok(rankSearchMatch(gangwon, q, 190) < rankSearchMatch(['강원고성축제', '', 'p'], q, 1));
  assert.ok(rankSearchMatch(gangwon, q, 190) < rankSearchMatch(gyeongnam, q, 12));
}
// Neither a single syllable nor a similarly named non-administrative row
// gets the municipality boost. Keep the station prefix above those results.
for (const [row, q] of [[atlas('부산광역시', '중구'), '중'], [gangwon, '고'], [[...gangwon.slice(0, 2), 'l'], '고성']]) {
  assert.ok(rankSearchMatch(row, q) > rankSearchMatch([q + '역', '', 's'], q, 50));
}

const county = atlas('경상북도', '청송군');
const shortlist = firstPlaces(add => {
  for (let i = 1; i <= 35; i++) {
    const facility = ['청송길 ' + i, '', 'b'];
    add(facility, rankSearchMatch(facility, '청송', i));
  }
  add(county, rankSearchMatch(county, '청송', 250));
}, (results, row) => results.push(row));
assert.equal(shortlist[0], county);
assert.equal(shortlist.length, 14);
console.log('Regional administrative search passed for', rows.length, 'municipalities');
