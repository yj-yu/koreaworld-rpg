import assert from 'node:assert/strict';
import { executionPlan, plan, phaseFor } from '../scripts/ci-tests.mjs';

assert.equal(phaseFor('regional-daejeon-eunhaeng.mjs'), 'isolated');
assert.equal(phaseFor('autopilot-drive.mjs'), 'world');
assert.equal(phaseFor('sidewalk-props.mjs'), 'world');
assert.equal(phaseFor('regional-fuel-traffic.mjs'), 'remaining');
assert.equal(phaseFor('citizen-drawer.mjs'), 'remaining');

const names = files => [...plan(files).selected.keys()];
assert.equal(plan(['README.md', 'docs/guide.md']).docsOnly, true);
assert.equal(plan(['public/new.js']).docsOnly, false);
assert.ok(names(['public/npc/npc.js']).includes('npc-sim.mjs'));
assert.ok(names(['public/racing/racing.css']).includes('kr-racing-walking-realism.mjs'));
assert.deepEqual(names(['tests/phone.mjs', 'AGENTS.md']), ['phone.mjs']);
assert.ok(names(['public/npc/npc-ui.js']).includes('citizen-drawer.mjs'));
assert.ok(names(['public/data/farm/f_11_14.bin']).includes('farm-vehicles.mjs'));
assert.ok(names(['.github/workflows/full.yml']).includes('ci-tests.mjs'));
assert.ok(!names(['src/startup.js']).includes('autopilot-drive.mjs'));

assert.equal(plan(['src/streamer.js']).geometry, true);
assert.equal(plan(['public/ui/screens.js']).geometry, false);
assert.ok(names(['src/streamer.js']).includes('stream-collision-grid.mjs'));
assert.ok(!names(['src/streamer.js']).includes('aloft-footway.mjs'));
assert.deepEqual(names(['public/i18n/en.json']).sort(), ['i18n-names-en.mjs', 'i18n-no-romanised-ui.mjs']);
assert.ok(names(['tests/helpers/real-chunks.mjs']).includes('real-chunks-cache.mjs'));
const taxi = 'regional-taxi-stands.mjs', queue = 'regional-ktx-taxi-queue.mjs';
assert.equal(phaseFor(taxi), 'world');
assert.equal(phaseFor(queue), phaseFor(taxi));
assert.deepEqual(executionPlan([taxi, queue]), [{ name: taxi, args: ['--with-queue'] }]);
for (const name of [taxi, queue, 'crowd-grip.mjs', 'north-pages.mjs']) {
  assert.deepEqual(executionPlan([name]), [{ name, args: [] }]);
}
const imported = ['north-homes.mjs', 'north-studies.mjs', 'north-pages.mjs', 'crowd-grip.mjs'];
const parents = ['north-map.mjs', 'npc-gait.mjs'];
assert.deepEqual(executionPlan([...parents, ...imported]).map(t => t.name), parents);
const dedicated = ['validate-assets', 'i18n-coverage', 'indoor-furnishings', 'korea-bike-paths-water',
  'korea-ferries', 'port-boats-rendered', 'asset-watermark'].map(name => name + '.mjs');
assert.equal(executionPlan(dedicated).length, dedicated.length);
assert.deepEqual(executionPlan([...dedicated, 'phone.mjs'], true).map(t => t.name), ['phone.mjs']);

const sources = {
  'direct.mjs': "import { a } from '../src/old.js'",
  'dynamic.mjs': "await import('../src/new.js')",
  'asset.mjs': "read('public/data/place.json')",
  'unrelated.mjs': "import '../src/other.js'",
};
const selected = plan(['src/old.js', 'src/new.js', 'public/data/place.json', 'tests/asset.mjs'],
  Object.keys(sources), name => sources[name]).selected;
assert.deepEqual([...selected.keys()].sort(), ['asset.mjs', 'direct.mjs', 'dynamic.mjs']);
assert.throws(() => plan(['src/startup.js'], []), /Unknown test/);
console.log('[PASS] PR test selection, assets, renamed files, docs, deduplication and stale rules');
