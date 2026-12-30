import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import {sheets} from '../public/ui/atlas-sheets.js';
import {refresh,reconcile} from '../scripts/atlas-poi/markets.mjs';
import {fields} from '../scripts/atlas-poi/normalize.mjs';
import {coverage, projectDistricts} from '../scripts/atlas-audit/coverage.mjs';
import {readDirectory} from '../scripts/atlas-audit/directory.mjs';

const json = file => JSON.parse(readFileSync(file));
const folder = 'public/data/atlas-poi';
// Compare all shipped markets to the attributed source and district polygons.
const marketAudit = refresh(folder, 'public/data/regional-names.json', true);
assert.ok(marketAudit.added > 0);
assert.equal(marketAudit.removed, 0);
assert.ok(marketAudit.schoolCount > 0);
assert.ok(marketAudit.heritageCount > 0);
const site = ['향교', 'heritage', 100, 200];
const distant = ['향교', 'heritage', 1500, 2100];
const adjacent = ['향교 도서관', 'library', 102, 201];
const market = ['읍내시장','market',520,700];
const directory = new Map([['0_0',[site,distant,adjacent]]]);
const labels = [['향 교','l',103,204]];
const overlay = reconcile(directory,labels,[market, ['다른시장','market',101,201]]);
assert.deepEqual(overlay.sheets.get('0_0'),[distant,adjacent,market]);
assert.deepEqual(reconcile(overlay.sheets,labels,[market]).sheets,overlay.sheets);
assert.deepEqual(reconcile(directory,[],[]).sheets,directory);
const files = readdirSync(folder).filter(file => file.endsWith('.json')).sort();
assert.deepEqual(files, [...sheets].map(key => key + '.json').sort(), 'Missing or unreachable atlas shard');
for (const file of files) {
  const rows = json(folder + '/' + file);
  assert.ok(rows.length <= 128, 'Excess labels in ' + file);
  const styles = new Set([...Object.keys(fields),'heritage','market','school']);
  assert.ok(rows.every(row => styles.has(row[1])), 'Unsupported paint style in ' + file);
}
const {issues, nearby, baseline, additions, shards} =
  readDirectory('public/data/regional-names.json', folder, 12 * 1024);
assert.deepEqual(issues, []);
assert.deepEqual(nearby, []);
assert.deepEqual(new Set(additions.map(row => row[1])), new Set([...Object.keys(fields), 'heritage', 'market', 'school', 'monument', 'tree']));
for (const [name, , x, z] of additions) {
  assert.ok(Number.isInteger(x) && Number.isInteger(z), name);
  assert.doesNotMatch(name, /[\u0000-\u001f\ufffd]/);
}

const extra = additions.filter(r => r[1] === 'tree' || r[1] === 'monument');
assert.equal(extra.length, marketAudit.heritageCount);
assert.ok(extra.some(([n,k]) => k === 'monument' && n === '강화 볼음도 은행나무'));
assert.ok(extra.some(([n,k]) => k === 'tree' && n === '소원면 영전리 소나무'));
for (const [name,,x,z] of extra) {
  assert.ok(!additions.some(([n,,u,v]) => n !== name && Math.abs(x-u) < 750 &&
    Math.hypot(x-u,z-v) < 750), name);
}

// A county office can be on the mainland while its township is on an island.
// Check both the chosen sheet and the absence of mainland false positives.
for(const [name,x,z] of [
  ['넙도초등학교서리분교장',-43593,375188],['대정초등학교가파분교장',-62482,487882],
  ['대청도서관',-201396,-29537],['백령도서관',-199267,-44811],
  ['백령 관광 안내소',-199088,-42862],['삼산면 거문도 관광안내소',29199,392657]
]) {
  const matching=additions.filter(row=>row[0]===name && Math.hypot(x-row[2],z-row[3])<150);
  assert.equal(matching.length,1,name);
}
for(const [name,x,z] of [['대마초등학교',-34982,251170],['각리공원',25159,126953],['성재공원',20590,125635]]) {
  assert.ok(!additions.some(([n,,a,b])=>n===name && a===x && b===z),name);
}

// Reference point proximity only. A district boundary can cross this radius.
const points = projectDistricts(json('data/gov/korea-sigungu-2025.json'), json('public/chunks/manifest.json'));
const {destinations} = coverage(points, baseline, additions, 10000);
for (const group of [destinations.nonSeoul, destinations.counties]) {
  assert.ok(group.locations > 0);
  assert.equal(group.after, group.locations, JSON.stringify(destinations.remaining.slice(0, 5)));
}

// As in i18n-names-en.mjs, run the actual client translator with a local dictionary.
const window = {__i18nStrict: false};
const context = vm.createContext({
  window, URL,
  document: {documentElement: {lang: 'en', nodeType: 0}, baseURI: 'http://localhost/'},
  MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
  fetch: async () => ({ok: true, json: async () => json('public/i18n/en.json')})
});
vm.runInContext(readFileSync('public/i18n/i18n.js', 'utf8'), context);
await window.__i18n.enable();
assert.equal(window.__i18n.place('대정초등학교가파분교장'), 'Daejeong Elementary School, Gapa Branch');
assert.equal(window.__i18n.place('금일중학교 생일분교'), 'Geumil Middle School, Saengil Branch');
assert.equal(window.__i18n.place('대정초등학교'), 'Daejeong Elementary School');
assert.equal(window.__i18n.place('용평면 이목정리 돌배나무'), 'Yongpyeong-myeon Imokjeongni Sand Pear');
assert.equal(window.__i18n.place('강정리오층석탑'), 'Five-story Stone Pagoda in Gangjeong-ri');
const bad = [];
for (const [name] of additions) {
  const en = window.__i18n.place(name);
  const outside = en.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '');
  if (!en.trim() || /[가-힣]/.test(outside) || (/[가-힣]/.test(en) && !/[a-z]{2}/i.test(outside)))
    bad.push([name, en]);
}
assert.equal(bad.length, 0, JSON.stringify(bad.map(([name]) => name)));
console.log('[PASS] Regional POIs', additions.length, 'English labels,', shards.files,
  'shards, largest', shards.largest.bytes, 'bytes, county reference points covered', destinations.counties.after);
