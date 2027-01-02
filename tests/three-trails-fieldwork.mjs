import assert from 'node:assert/strict';
import {
  SECTION_COUNT, createThreePath, endings, routeSignature, threePathJournal,
} from '../public/journey/local-quiz/expedition/three-path.js';
import {trailAccess, trailNext, trailsForRegion} from '../public/journey/local-quiz/expedition/three-trails.js';

const sites = Array.from({length: SECTION_COUNT}, (_, i) => 'trail-site-' + i);
const meta = {region: 'jj', en: false, seed: 'kw20', trailId: 'jeju-olle', siteKeys: sites};
const run = createThreePath(meta);
assert.equal(trailsForRegion('jj')[0].id, 'jeju-olle');
assert.equal(run.state.trailId, 'jeju-olle');
assert.equal(run.choices().length, 3);
const first = run.choices();
assert.notEqual(trailNext('jeju-olle', 0, 'market'), trailNext('generic', 0, 'market'));
assert(run.observe('ridge', first.find(row => row.id === 'ridge').siteKey));
const atRestrictedSection = createThreePath(meta, {
  ...run.state, section: 3, path: [0, 3, 3, 3], observations: [
    {section: 0, sectionId: 0, choice: 'ridge', siteKey: sites[0], tags: ['height', 'view']},
    {section: 1, sectionId: 3, choice: 'dry', siteKey: sites[1], tags: ['height', 'memory']},
    {section: 2, sectionId: 3, choice: 'dry', siteKey: sites[2], tags: ['height', 'memory']},
  ],
});
const bridge = atRestrictedSection.choices().find(row => row.id === 'bridge');
assert.equal(trailAccess('jeju-olle', atRestrictedSection.state, 'bridge').ok, false);
assert.equal(bridge.available, false);
assert.equal(atRestrictedSection.observe('bridge', bridge.siteKey), false);
assert.equal(atRestrictedSection.observe('bank', atRestrictedSection.choices().find(row => row.id === 'bank').siteKey).section, 3);

function store() {
  let value = null;
  return {
    getItem() { return value; },
    setItem(_, next) { value = next; },
    raw() { return value; },
  };
}
const storage = store();
const log = threePathJournal(storage);
const complete = createThreePath({...meta, seed: 'complete'});
while (!complete.complete) {
  const choices = complete.choices().filter(row => row.available);
  assert.ok(choices.length);
  assert(complete.observe(choices[0].id, choices[0].siteKey));
}
const firstFinish = log.finish(complete.state);
assert.equal(firstFinish.ok, true);
assert.equal(firstFinish.duplicate, false);
assert.equal(firstFinish.entry.trailId, 'jeju-olle');
const duplicate = log.finish(complete.state);
assert.equal(duplicate.ok, true);
assert.equal(duplicate.duplicate, true);
assert.deepEqual(duplicate.rewards, []);
assert.equal(log.completed.length, 1);
const loaded = threePathJournal(storage);
assert.equal(loaded.completed[0].trailId, 'jeju-olle');
assert.equal(routeSignature(loaded.completed[0].observations), loaded.completed[0].signature);
console.log('KW20 regional trail fieldwork verified', {
  sections: SECTION_COUNT, ending: complete.ending, duplicate: duplicate.duplicate,
});
