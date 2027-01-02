import assert from 'node:assert/strict';
import {createFieldworkController, fieldworkSnapshot} from '../public/app-ext/three-path-fieldwork.js';
import {SECTION_COUNT, readThreePath, reviewEntry, threePathJournal} from '../public/journey/local-quiz/expedition/three-path.js';

function storage() {
  let value = null;
  return {
    getItem() { return value; },
    setItem(_, next) { value = next; },
  };
}

function finish(controller, pick) {
  controller.begin();
  const sites = [];
  for (let i = 0; i < SECTION_COUNT; i++) {
    const options = controller.choices();
    assert.equal(options.length, 3);
    assert(options.every(option => option.siteName.length > 0));
    const option = pick(options, i);
    sites.push(option.siteKey);
    const result = controller.observe(option.id, option.siteKey);
    assert.equal(result.ok, true);
    if (i < SECTION_COUNT - 1) assert.equal(result.state.section, i + 1);
    else assert.equal(result.finished.ok, true);
  }
  return sites;
}

const gwStorage = storage();
const gw = createFieldworkController(gwStorage);
const gwSites = finish(gw, options => options[0]);
const gwSnapshot = fieldworkSnapshot(gwStorage);
assert.equal(gwSnapshot.completed, 1);
assert.equal(gwSnapshot.rewards.length, 1);
assert.equal(new Set(gwSites).size, 3);

const persisted = readThreePath(gwStorage);
const review = reviewEntry(persisted.completed[0]);
assert.equal(review.rows.length, SECTION_COUNT);
assert(review.rows.every(row => row.siteName && row.siteName !== row.siteKey));
assert.match(review.rows[0].siteName, /청령포|서부시장|봉래산/);

const revisit = createFieldworkController(gwStorage);
revisit.begin();
const first = revisit.choices()[0];
revisit.observe(first.id, first.siteKey);
assert.equal(revisit.state.section, 1);
assert.equal(revisit.begin().section, 1);
assert.equal(revisit.setRegion('jn'), 'gw');
revisit.cancel();
assert.equal(createFieldworkController(gwStorage).state.section, 1);

const jnStorage = storage();
const jn = createFieldworkController(jnStorage);
assert.equal(jn.setRegion('jn'), 'jn');
jn.begin();
assert(jn.choices().some(option => /상왕산/.test(option.siteName)));
jn.restart();
finish(jn, options => options.at(-1));
const jnReview = reviewEntry(readThreePath(jnStorage).completed[0]);
assert(jnReview.rows.every(row => row.siteName && row.siteName !== row.siteKey));
assert.notEqual(jnReview.signature, review.signature);

const duplicate = threePathJournal(gwStorage);
const active = duplicate.begin({region: 'gw', seed: 'gw/three-path/fieldwork', en: false,
  siteKeys: ['gw/water', 'gw/market', 'gw/ridge'],
  sites: [
    {key: 'gw/water', ko: '청령포 물길', en: 'Cheongnyeongpo waterway'},
    {key: 'gw/market', ko: '서부시장 골목', en: 'Seobu Market lane'},
    {key: 'gw/ridge', ko: '봉래산 전망대', en: 'Bongnaesan lookout'},
  ]});
assert.equal(active.section, 0);
const run = (await import('../public/journey/local-quiz/expedition/three-path.js')).createThreePath(
  {region: 'gw', seed: active.seed, en: false, siteKeys: active.siteKeys, sites: active.sites}, active);
while (!run.complete) {
  const option = run.choices()[0];
  run.observe(option.id, option.siteKey);
}
const duplicateResult = duplicate.finish(run.state);
assert.equal(duplicateResult.duplicate, true);
assert.deepEqual(duplicateResult.rewards, []);
assert.equal(readThreePath(gwStorage).completed.length, 1);
console.log('KW20 closure: regional site labels, saved revisit, review and idempotent reward flow passed');
