import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkoutPaths } from '../tools/review/fresh.mjs';
import { extraQueue, shards, narrow, testsFor, splitChecks, browserChecks, executionPlan, leftToTrain, rides, overnight, plan as buildPlan, phaseFor, regressionGroups, flightGroups, webgpuScenes } from '../scripts/ci-tests.mjs';
import { representativeStations, sampled, spread } from './helpers/coverage.mjs';

const pool = executionPlan(['traffic-drive.mjs', 'unknown.mjs', 'regional-late-taxis.mjs', 'fixture-writer.mjs']);
assert.deepEqual(extraQueue(pool, 2), [pool, []]);
assert.deepEqual(extraQueue(pool.slice(0, 2), 4), [pool.slice(0, 2), []]);
const [regular, spare] = extraQueue(pool, 4);
assert.deepEqual(regular.map(e => e.name).sort(), ['fixture-writer.mjs', 'unknown.mjs']);
assert.deepEqual(spare.map(e => e.name).sort(), ['regional-late-taxis.mjs', 'traffic-drive.mjs']);
assert.equal(new Set([...regular, ...spare]).size, pool.length);

// The suite on disk stays the same across all these change sets. Read it
// once per test process. Synthetic fixtures still pass their own reader.
const suiteText = new Map();
function readTest(name) {
  if (!suiteText.has(name)) suiteText.set(name, readFileSync('tests/' + name, 'utf8'));
  return suiteText.get(name);
}
const plan = (files, tests, read = readTest, manifests) => buildPlan(files, tests, read, manifests);

// A new journey may need a district supplement even when the mail packs stay unchanged.
for (const path of [
  'public/journey/regional-pass/outings/gb.json',
  'public/journey/regional-pass/access/journeys/index.json',
  'public/journey/regional-pass/access/packs/q42089.json',
  'public/journey/regional-pass/tourism.js',
  'public/data/regional-pass/heritage-tourism.json',
  'scripts/regional-pass/atlas-build.mjs',
  'scripts/regional-access/journeys.mjs',
]) {
  assert.ok(plan([path], undefined, () => '').selected.has('access-journeys.mjs'), path);
}

for (const path of ['public/data/connection-rail/gyeongbuk.json', 'public/data/connection-local/gyeongbuk.json',
  'scripts/journey/rail-connection-packs.mjs']) {
  const selected = plan([path], undefined, () => '').selected;
  assert.ok(selected.has('connection-onward.mjs') && selected.has('data-contracts.mjs'), path);
}

for (const path of ['public/bus/gyeonggi-south/t_-1_0.json', 'public/data/connection-local/gangwon.json',
  'public/journey/connection-index.js']) {
  const selected = plan([path], undefined, () => '').selected;
  assert.ok(selected.has('connection-routes.mjs') && selected.has('connection-tours.mjs'), path);
  assert.ok(selected.has('rural-ride-data.mjs'), path);
}
assert.ok(plan(['public/journey/islands/piers.js'], undefined, () => '').selected.has('connection-routes.mjs'));
const tourPage = plan(['public/data/connection-tours/gyeonggi.json'], undefined, () => '').selected;
assert.ok(tourPage.has('connection-tours.mjs') && tourPage.has('data-contracts.mjs'));

// The generated school stop catalog uses dynamic URLs. Even one district
// update needs both the deployment inventory and the ordered stop proof.
const schoolPage = plan(['public/data/school-buses/209.json'], undefined, () => '').selected;
assert.ok(schoolPage.has('data-contracts.mjs'));
assert.ok(schoolPage.has('connection-school-stops.test.mjs'));
for (const path of ['public/journey/regional-pass/market-calendar.js', 'public/journey/map-pins.js',
  'public/data/regional-pass/market-circuits.json']) {
  assert.ok(plan([path], undefined, () => '').selected.has('regional-pass-payload.mjs'), path);
}
assert.ok(!plan(['public/journey/regional-pass/relay/areas.js'], undefined, () => '')
  .selected.has('regional-pass-payload.mjs'));

// The school album loads its district files by content hash, without static imports.
for (const path of ['public/journey/school-years/10a69ddbce6759a71ca4.json',
  'public/journey/school-years/index.json', 'public/journey/city-data.js',
  'scripts/regional-services/school_album.py', 'scripts/regional-services/school_source.py',
  'scripts/regional-services/portal_source.py']) {
  assert.ok(plan([path], undefined, () => '').selected.has('school-years.mjs'), path);
}

for (const path of ['public/journey/rural/index.js', 'public/journey/rural/villages/view.js',
  'public/data/village-programs/gw.json', 'data/places/village-programs.json', 'data/places/portal-regions.json',
  'scripts/regional-services/village-programs.py', 'scripts/regional-services/village-pages.mjs']) {
  const { selected } = plan([path], undefined, () => '');
  assert.ok(selected.has('village-programs.mjs') && selected.has('village-guide.mjs'), path);
}
for (const path of ['public/journey/culture-calendar.js', 'public/journey/culture-calendar-core.js',
  'public/journey/culture-calendar.css', 'public/journey/culture-months.json', 'public/journey/city-data.js',
  'data/places/culture-dates.json', 'data/places/regional-areas.json.gz', 'scripts/journey/culture-months.mjs',
  'scripts/regional-services/culture-dates.py', 'scripts/regional-services/import-festival-venues.py']) {
  const { selected } = plan([path], undefined, () => '');
  assert.ok(selected.has('culture-calendar.mjs'), path);
}

for (const path of ['data/sea/fishing-shores.json', 'public/countryside/compact.js', 'scripts/import_fishing_shores.py',
  'scripts/lib/country/fishing-shores.mjs', 'tests/fishing-shores.py']) {
  assert.ok(plan([path], undefined, () => '').selected.has('countryside-harbour.mjs'), path);
}
assert.ok(plan(['public/coast/sihwa.js'], ['coast-live.mjs'], () => '').selected.has('coast-live.mjs'));

// The page URLs live in generated catalogs. A data-only change has no direct importer.
for (const path of ['public/data/township-buses/busan-0123456789ab.json', 'public/data/regional-sports/gw.json', 'public/data/daily-markets/gw.json']) {
  assert.ok(plan([path], undefined, () => '').selected.has('data-contracts.mjs'), path);
}

for (const path of ['public/journey/metro-data.js', 'public/props-ext/regional-metro.json']) {
  const name = 'metro-exit-doors.mjs';
  // Keep the real suite, including the scene cost check for props-ext. Hide direct imports only.
  assert.ok(plan([path], undefined, () => '').selected.has(name), path);
}

// District files are resolved at runtime. A single data page or a change
// to the library classification join must still replay the transit proof.
const readingPage = plan(['public/data/library-local/cb.json'], undefined, () => '').selected;
assert.ok(readingPage.has('reading-catalog.mjs'));
assert.ok(readingPage.has('data-contracts.mjs'));
const libraryPage = 'public/data/library-buses/119.json';
for (const path of [libraryPage, 'data/places/public-libraries.json',
  'scripts/regional-services/import-public-libraries.py', 'scripts/journey/library-bake.mjs']) {
  const selected = plan([path], undefined, () => '').selected;
  assert.ok(selected.has('connection-libraries.mjs'), path);
  if (path===libraryPage) assert.ok(selected.has('data-contracts.mjs'), path);
}

for (const path of ['src/environment.js', 'src/tree-distance.js', 'src/camera.js', 'src/renderer.js', 'scripts/vite-glsl-minify.mjs', 'src/shaders/fog.frag', 'public/app-ext/street-ao.js', 'public/app-ext/skyline-light.js']) {
  assert.deepEqual(browserChecks([path]), { render: true, flight: false }, path);
}
for (const path of ['src/streamer.js', 'src/facade-grid.js', 'src/zero-hitch.js', 'src/gpu-upload.js', 'src/chunk-worker.js', 'public/chunks/c_1_2.bin']) {
  assert.deepEqual(browserChecks([path]), { render: false, flight: true }, path);
}
for (const paths of [['src/main.js'], ['src/tree-shadows.js'], ['src/tree-species.js'], ['tests/perf-budget.mjs'], ['src/streamer.js', 'src/environment.js']]) {
  assert.deepEqual(browserChecks(paths), { render: true, flight: true });
}
for (const path of ['README.md', 'public/npc/npc.js', 'public/phone/phone.js', 'public/i18n/en.json', 'public/korea/bs_1_2.json', 'src/ui/menu.css']) {
  assert.deepEqual(browserChecks([path]), { render: false, flight: false }, path);
}
assert.deepEqual(splitChecks(plan(['README.md'])), []);
assert.deepEqual(splitChecks(plan(['public/app-ext/street-ao.js'])), ['render']);
assert.equal(plan(['scripts/ci-tests.mjs']).ui, false, 'a new mapping line needs no screen check');
for (const workflow of ['.github/workflows/ci.yml', '.github/actions/verify/action.yml']) {
  const checks = plan([workflow]);
  assert.ok(['render', 'flight', 'ui'].every(k => checks[k]), workflow);
}
assert.deepEqual(browserChecks(['.github/actions/verify/fonts.sh']), { render: false, flight: false });
const main = plan(['src/main.js']);
assert.deepEqual(main, buildPlan(['src/main.js']), 'same selection as the default file reader');
// The tests that read src/main.js grow as features land. Exercise the
// 35-second boundary with default one-second checks, independent of that list.
{
  const jobs = ['render', 'flight', 'ui'];
  assert.deepEqual(splitChecks(main).filter(job => !job.startsWith('tests-')), jobs);
  const selected = new Map(Array.from({ length: 35 }, (_, i) => ['quick-fixture-' + i + '.mjs', 1]));
  const checks = { render: true, flight: true, ui: true, selected };
  assert.deepEqual(splitChecks(checks), jobs, 'quick tests join the build up to 35 seconds');
  assert.deepEqual(testsFor('build', checks), [...selected.keys()]);
  selected.set('one-more.mjs', 1);
  assert.deepEqual(splitChecks(checks), [...jobs, 'tests-1'], '36 seconds gets a separate runner');
  assert.deepEqual(testsFor('build', checks), []);
  assert.deepEqual(testsFor('tests-1', checks).sort(), [...selected.keys()].sort());
}
assert.deepEqual(splitChecks(plan(['src/traffic/index.js'])), ['tests-1']);
const pick = (...names) => new Map(names.map(n => [n + '.mjs', 1]));
assert.deepEqual(splitChecks({ render: true, flight: true, selected: pick('phone') }), ['render', 'flight']);
assert.deepEqual(splitChecks({ selected: pick('phone', 'autopilot-drive') }), ['tests-1']);
assert.deepEqual(splitChecks({ selected: pick('regional-beach-nights') }), ['tests-1'], 'a frame budget never shares a runner with the build');
// A heavy test splits the train into independent checkouts. Both temple tests need the generated table.
{
  const checks = { selected: pick('temple-bell', 'autopilot-drive', 'bake-temple-bell') };
  assert.deepEqual(splitChecks(checks), ['tests-1']);
  assert.deepEqual(testsFor('build', checks).sort(), ['bake-temple-bell.mjs', 'temple-bell.mjs']);
  assert.deepEqual(testsFor('tests-1', checks), ['autopilot-drive.mjs']);
}
// The actual main.js selection also has build-only tests. They stay
// on build and do not reduce the allowance for the movable tests.
{
  const fixed = pick('public-loading', 'public-module-minification', 'people-fallback');
  const movable = Array.from({ length: 36 }, (_, i) => 'movable-' + i + '.mjs');
  const selected = new Map([...fixed, ...movable.slice(0, 35).map(n => [n, 1])]);
  assert.deepEqual(splitChecks({ selected }), []);
  assert.deepEqual(testsFor('build', { selected }), [...selected.keys()]);
  selected.set(movable[35], 1);
  assert.deepEqual(splitChecks({ selected }), ['tests-1']);
  assert.deepEqual(testsFor('build', { selected }), [...fixed.keys()]);
  assert.deepEqual(testsFor('tests-1', { selected }).sort(), movable.sort());
}
// A combined build can hit its deadline when a flight, scene and
// memory checks and two people starts all wait for the same runner.
{
  const action = readFileSync('.github/actions/verify/action.yml', 'utf8');
  const renderStep = action.split(/^ +- name: /m).find(step => step.includes("if: inputs.job == 'render'"));
  assert.ok(renderStep?.includes('node scripts/ci-tests.mjs related HEAD^1 render'), 'run the shared checks on the render build');
  const homeStep = action.split(/^ +- name: /m).find(step => step.includes("inputs.job == 'ui' && inputs.areas == 'home'"));
  assert.ok(homeStep?.includes('node scripts/ci-tests.mjs related HEAD^1 ui'), 'run the sample on the home build');
  const heavy = ['scene-cost', 'memory-growth', 'flight-waste', 'people-fallback'];
  for (const areas of ['', 'home', 'home,screens', 'all']) for (const render of [false, true])
  for (let bits = 0; bits < 16; bits++) for (const sharded of [false, true]) {
    const selected = pick(...heavy.filter((_, i) => bits & (1 << i)), 'temple-bell', ...(sharded ? ['autopilot-drive'] : []));
    const checks = { render, ui: !!areas, areas, selected };
    const jobs = splitChecks(checks);
    assert.deepEqual(jobs, [...(render ? ['render'] : []), ...(areas ? ['ui'] : []), ...(sharded ? ['tests-1'] : [])]);
    const moved = render && (bits & 3) === 3
      ? ['flight-waste.mjs', 'people-fallback.mjs'].filter(name => selected.has(name)) : [];
    assert.deepEqual(testsFor('render', checks), moved);
    const home = !render && areas === 'home' && bits === 15;
    assert.deepEqual(testsFor('ui', checks), home ? ['flight-waste.mjs'] : []);
    if (home && !sharded) {
      const again = narrow(checks, 'Only: ' + JSON.stringify({ phases: [], tests: [...selected.keys()], build: true }));
      assert.ok(testsFor('build', again).includes('flight-waste.mjs'), 'a narrowed run has no UI job');
    }
    const ran = ['build', ...jobs].flatMap(job => testsFor(job, checks));
    assert.deepEqual(ran.sort(), [...selected.keys()].sort(), 'each selected check exactly once');
  }
}
// Every selected test runs in exactly one job. Frame budgets stay on one runner.
const everything = readdirSync('tests').filter(f => f.endsWith('.mjs') && !['asset-audit.mjs', 'perf-budget.mjs'].includes(f));
for (const selected of [new Map(), pick('phone'), pick('public-loading', 'phone'), main.selected, new Map(everything.map(n => [n, 1]))]) {
  const jobs = ['build', ...splitChecks({ selected })];
  const ran = jobs.flatMap(job => testsFor(job, { selected }));
  assert.equal(new Set(ran).size, ran.length, 'no run twice');
  assert.deepEqual([...new Set(ran.map(n => n.split(' ')[0]))].sort(), [...selected.keys()].sort());
}
{
  // The ten runs of the pipeline test took 12 minutes on one runner of a merge train. They are shared between all three, none left out.
  const selected = new Map([...main.selected, ...pick('webgpu-pipeline', 'webgpu-parity', 'webgpu-cull')]), jobs = splitChecks({ selected }).filter(j => j.startsWith('tests-'));
  const runs = jobs.map(job => executionPlan(testsFor(job, { selected })).filter(e => e.name === 'webgpu-pipeline.mjs').map(e => e.args.join(' ')));
  assert.equal(jobs.length, 3);
  assert.ok(runs.every(r => r.length >= 2 && r.length <= 4), 'pipeline runs on each runner: ' + runs.map(r => r.length));
  assert.deepEqual(runs.flat().sort(), ['webgl2', 'webgpu'].flatMap(m => ['cold', 'first', 'high', 'still', 'top'].map(p => `--${m} --${p}`)));
}
// The two graphics suites alone took over 2,600 worker-seconds in train 52301988805.
{
  const graphics = ['webgpu-hooks.mjs', 'webgpu-pipeline.mjs'];
  const batches = shards(graphics);
  assert.equal(batches.length, 4);
  for (const flag of ['--first', '--frames', '--models']) {
    assert.equal(batches.filter(group => group.some(unit => unit.endsWith(flag))).length, 2, flag);
  }
  const expected = executionPlan(graphics).map(e => [e.name, ...e.args].join(' '));
  assert.deepEqual(batches.flat().sort(), expected.sort());
}
const groups = shards(everything);
assert.equal(groups.length, 8);
// Above the ordinary three-runner plan, the matrix still dispatches
// every invocation exactly once, including split graphics cases.
{
  const selected = new Map(everything.map(name => [name, 1]));
  const jobs = splitChecks({ selected });
  assert.deepEqual(jobs, groups.map((_, i) => 'tests-' + (i + 1)));
  for (const [i, job] of jobs.entries()) {
    assert.ok(groups[i].length);
    assert.deepEqual(testsFor(job, { selected }), groups[i]);
  }
  for (const job of ['tests-0', 'tests-01', 'tests-9', 'tests-10', 'tests-2-extra']) {
    assert.throws(() => testsFor(job, { selected }), /Unknown/);
  }
  const cases = groups.flat();
  assert.equal(cases.filter(n => n.startsWith('webgpu-pipeline.mjs ')).length, 10);
  assert.equal(cases.filter(n => n.startsWith('webgpu-hooks.mjs ')).length, 4);
  assert.deepEqual(shards(everything), groups, 'the planner and every job need identical assignments');
}
assert.ok(groups.slice(1).flat().every(n => phaseFor(n) !== 'isolated'));
assert.ok(groups.some(g => ['regional-taxi-stands.mjs', 'regional-ktx-taxi-queue.mjs'].every(n => g.includes(n))));
for (const name of ['public-loading.mjs', 'public-module-minification.mjs', 'people-fallback.mjs']) assert.ok(!groups.flat().includes(name), name);
assert.throws(() => testsFor('tests-9', { selected: new Map() }), /Unknown/);
// Repeating shared checks uses the same folders as CI.
for (const file of ['ci', 'pages']) assert.ok(readFileSync('.github/workflows/' + file + '.yml', 'utf8').includes(checkoutPaths.map(p => ' '.repeat(12) + p + '\n').join('')));
for (const file of ['public/nationsim/tiles/nsim_h8.bin', 'public/nationsim/tiles-busan/manifest.json',
  'research/seoulsim/data/economy-kr.json', 'research/seoulsim/data/korea-targets.json',
  'research/nationsim/roadgraph.py', 'research/nationsim/data/kosis_calib.json']) {
  // Isolate the dynamic rule from the separate literal-path scan.
  assert.ok(plan([file], ['nationsim-tiles.mjs'], () => '').selected.has('nationsim-tiles.mjs'), file);
}
for (const path of ['public/app-ext/kr-dongs.js', 'scripts/lib/power-plants-province.mjs',
  'public/data/kr-dong-points.json', 'public/data/gov/korea-gov.json']) {
  const { selected } = plan([path], undefined, () => '');
  for (const test of ['regional-speed.mjs', 'power-plants.mjs']) assert.ok(selected.has(test), path + ' needs ' + test);
}
// A shared world file or a single source document can invalidate the baked result.
for (const [file, checks] of [
  ['public/data/social/korea-social.json', ['nationsim-tiles']],
  ['public/journey/rail-data.js', ['city-discovery', 'rail-atlas', 'rail-forecourts']],
  ['public/data/small-stations.json', ['small-stations', 'rail-forecourts']],
  ['public/props-ext/small-stations/mesh.js', ['rail-forecourts']],
  ['public/props-ext/small-stations/data.js', ['rail-forecourts']],
  ['public/journey/metro-services/lookup.js', ['metro-services', 'metro-services-ui', 'metro-collector']],
  ['public/journey/rail-points.js', ['rail-atlas', 'rail-journey-exits', 'rail-forecourts']],
  ['data/transit/rail-fronts.json', ['rail-travel', 'rail-atlas', 'rail-forecourts']],
  ['scripts/regional-trains/pack-forecourts.mjs', ['rail-travel', 'rail-forecourts']],
  ['public/metro/rail-hubs.js', ['rail-travel', 'rail-journey-exits', 'city-discovery', 'rail-atlas']],
  ['scripts/lib/rail-services.mjs', ['rail-travel']],
  ['scripts/lib/rail-services-regional.mjs', ['rail-travel']],
  ['scripts/lib/rail-stations-regional.mjs', ['rail-travel']],
  ['research/nationsim/data/regional_rail.json', ['rail-travel']],
  ['public/data/korea-atlas.json', ['bespoke-terraces', 'nationsim-tiles']],
  ['public/data/world-static.json', ['leveled-landmarks', 'nationsim-tiles']],
  ['scripts/regional-landmarks/bespoke/sangju-okdong-seowon.json', ['bespoke-terraces']],
  ['scripts/regional-landmarks/register-bespoke.mjs', ['bespoke-terraces']],
  ['public/models/heroes/beach-busan-gwangalli.glb', ['leveled-landmarks']],
  ['contributions/assets/beach-busan-gwangalli.json', ['community-oss']],
]) {
  const { selected } = plan([file]);
  for (const name of checks) assert.ok(selected.has(name + '.mjs'), file + ' needs ' + name);
}
// Each source can move a discovery marker without touching the marker file.
for (const source of ['data/port-boats.bin', 'traffic-ext/bike-paths.json', 'props/market-arcades.js',
  'journey/night-market.js', 'props/ports.json', 'journey/metro-data.js']) {
  assert.ok(plan(['public/' + source]).selected.has('local-legends.mjs'), source);
}
// The regional module graph includes lazy transfers under access/ as well as top-level entries.
for (const file of ['public/app-ext/search.js', 'public/app-ext/regional/access/local-hubs.js',
  'public/app-ext/regional/district/guide.js', 'public/app-ext/regional-transit/planner.js',
  'public/app-ext/regional-transit/transfer-walks.js']) {
  assert.ok(plan([file], undefined, () => '').selected.has('app-ext-modules.mjs'), file);
}
const searchBody = plan(['public/app-ext/search.js']);
assert.equal(searchBody.areas, 'screens');
assert.ok(searchBody.ui && searchBody.selected.has('search.mjs') && searchBody.selected.has('search-teleport.mjs'));
const mixed = plan(['src/streamer.js', 'public/phone/phone.js']);
assert.ok(mixed.flight && !mixed.render && mixed.areas === 'phone');
const sites = ['서울역', '강남', '성수', '여의도', '시청'].map(name => ({ name }));
assert.equal(representativeStations(sites).length, sampled ? 4 : 5);
assert.deepEqual(spread([0, 1, 2, 3, 4], 3), sampled ? [0, 2, 4] : [0, 1, 2, 3, 4]);
const probes = executionPlan(['autopilot-drive.mjs', 'regional-beach-nights.mjs', 'new-test.mjs']);
assert.deepEqual(regressionGroups(probes, true), [probes.slice(0, 1), probes.slice(1)]);
assert.deepEqual(regressionGroups(probes, false), [[], probes]);
// An ordinary build overlaps other tests, even on a runner with two cores.
// The flight keeps its exact place in a serial run and its own slot otherwise.
{
  const cost = { name: 'scene-cost.mjs', args: [] }, flight = { name: 'flight-waste.mjs', args: [] };
  const memory = { name: 'memory-growth.mjs', args: [] }, mixed = [cost, flight, memory];
  assert.deepEqual(flightGroups(mixed, 1), [[], [cost, flight, memory]]);
  assert.deepEqual(flightGroups(mixed, 2), [[flight], [cost, memory]]);
  assert.deepEqual(flightGroups([flight], 2), [[flight], []]);
  assert.deepEqual(flightGroups([cost, memory], 2), [[], [cost, memory]]);
  const road = { name: 'road-ramps.mjs', args: [] };
  assert.deepEqual(flightGroups([...mixed, road], 2, true), [mixed, [road]]);
  assert.deepEqual(flightGroups([memory, road, cost], 1, true), [[], [memory, road, cost]]);
}
// No omissions, duplicates or new concurrent tests across the two nightly runners.
const entries = executionPlan(readdirSync('tests').filter(f => f.endsWith('.mjs') &&
  !['asset-audit.mjs', 'perf-budget.mjs'].includes(f)), true);
const [parallel, serial] = regressionGroups(entries, true);
const [verifyParallel, verifySerial] = regressionGroups(entries, true, 'verify');
const [browserParallel, browserSerial] = regressionGroups(entries, true, 'browser');
assert.deepEqual(verifyParallel, parallel);
assert.deepEqual(browserParallel, []);
assert.deepEqual([...verifySerial, ...browserSerial].map(e => e.name).sort(), serial.map(e => e.name).sort());
assert.ok(browserSerial.some(e => e.name === 'korea-evening-home.mjs'));
assert.ok(verifySerial.some(e => e.name === 'citizen-drawer.mjs'));
assert.throws(() => regressionGroups(entries, true, 'typo'), /Invalid nightly runner/);
assert.throws(() => regressionGroups(entries, false, 'browser'), /Invalid nightly runner/);
assert.equal(phaseFor('korea-evening-home.mjs'), 'isolated');
assert.equal(phaseFor('regional-daejeon-eunhaeng.mjs'), 'isolated');
for (const t of ['korea-crowd-time', 'regional-beach-walkers', 'regional-night-crowd', 'regional-weekday-evening']) assert.equal(phaseFor(t + '.mjs'), 'isolated', t + ' has a ms a frame budget');
assert.equal(phaseFor('autopilot-drive.mjs'), 'remaining');
assert.equal(phaseFor('regional-fuel-traffic.mjs'), 'remaining');
assert.equal(phaseFor('citizen-drawer.mjs'), 'remaining');

for (const path of ['index.html', 'public/ui/menu.js', 'src/mobile-touch.css', 'public/npc/npc-ui.js',
  'public/phone/phone.js', 'public/i18n/en.json', 'public/racing/race.js', 'scripts/ui-design-check.mjs']) {
  assert.equal(plan([path]).ui, true, path);
}
assert.equal(plan(['README.md', 'design-principle/changes/hud/mobile.png'], []).ui, false);
assert.equal(plan(['src/streamer.js', 'public/chunks/manifest.json']).ui, false);

assert.equal(plan(['public/phone/phone.js']).areas, 'phone');
assert.equal(plan(['public/phone/phone.js', 'public/racing/racing.css']).areas, 'drive,phone');
assert.equal(plan(['public/phone/phone.js', 'public/i18n/en.json']).areas, 'all');
assert.equal(plan(['src/ui/exploration.css']).areas, 'all');
assert.equal(plan(['tests/phone.mjs']).testsOnly, true);
assert.equal(plan(['tests/phone.mjs', 'src/main.js']).testsOnly, false);
assert.equal(plan(['tests/perf-budget.mjs']).testsOnly, false);

const names = files => [...plan(files).selected.keys()];
for (const file of ['data/bus/official/routes.tsv.gz', 'scripts/bus/official.mjs', 'scripts/bus/daily-calendar.mjs']) {
  const selected = names([file]);
  assert.ok(selected.includes('bus-daily-calendar.mjs') && selected.includes('bus-daily-services.mjs'), file);
}
for (const file of ['data/bus/routes/jeolla/haenam.json', 'public/bus/chungcheong/t_6_7.json',
  'public/data/regional-transit/kr-gyeongbuk-uiseong.json']) {
  assert.ok(names([file]).includes('bus-daily-services.mjs'), file);
}
assert.ok(names(['src/chunk-worker.js']).includes('seoul-station.mjs'));
assert.ok(names(['src/streamer.js']).includes('tree-distance.mjs'));
for (const file of ['tree-distance', 'worker-tree-clearance', 'pc-compat', 'pc-world']) {
  assert.ok(names(['src/tree-species.js']).includes(file + '.mjs'), file);
}
for (const path of ['src/chunk-worker.js', 'src/worker-tables.js', 'public/structs/road-structs.js']) {
  assert.ok(names([path]).includes('worker-tree-clearance.mjs'), path);
}
for (const path of ['src/chunk-worker.js', 'public/structs/road-structs.js', 'public/structs/aewoljeong.js', 'public/structs/wolyeongji.js',
  'public/chunks/c_11_-13.bin', 'public/chunks/height_5_-7.bin']) assert.ok(names([path]).includes('aewoljeong.mjs'), path);
assert.ok(names(['public/npc/ambient-crowd.js']).includes('korea-crowd-time.mjs'));
for (const path of ['public/npc/npc.js','public/npc/npc-places.js','public/npc/instance-uploads.js','public/npc/ambient-crowd.js']) {
  const selected = names([path]);
  assert.ok(['npc-seoul-crossing','crowd-idle','crowd-grip','ambient-crowd'].every(key => selected.includes(key + '.mjs')), path);
}
assert.ok(names(['src/traffic/index.js']).includes('traffic-snu.mjs'));
assert.ok(names(['src/traffic/index.js']).includes('traffic-fork-clearance.mjs'));
for (const path of ['src/street-props.js', 'src/instance-prefix.js', 'public/props/ktx-forecourts.js', 'public/props/shop-fronts.js']) {
  assert.ok(names([path]).includes('street-prop-stream.mjs'), path);
}
assert.ok(names(['src/instance-prefix.js']).includes('traffic-signals.mjs'));
for (const file of ['public/chunks/manifest.json', 'public/chunks/c_-19_8.bin', 'scripts/fit-tower-driveways.mjs']) {
  assert.ok(names([file]).includes('tower-driveways.mjs'), file);
}
assert.ok(names(['public/data/parking/p_-1_-1.bin']).includes('parking-crossings.mjs'));
// The ramp audit launches its tools by basename. Check each change in isolation.
for (const file of ['scripts/build-deck-ends.mjs', 'data/roads/deck-joints-osm.json', 'public/data/deck-ends.json',
  'scripts/fix-deck-joints.mjs', 'scripts/fix-tunnel-cover.mjs', 'scripts/join-seoul-edge-roads.mjs']) {
  const picked = names([file]);
  assert.ok(picked.includes('road-ramps.mjs'), file);
  if (file === 'scripts/build-deck-ends.mjs') assert.ok(picked.includes('elevated-roads.mjs'), file);
  if (file === 'scripts/fix-tunnel-cover.mjs') assert.ok(picked.includes('road-structures.mjs'), file);
}
assert.ok(!names(['public/chunks/c_5_-3.bin']).includes('road-ramps.mjs'), 'ordinary tile edits wait for the nightly ramp audit');
// The forecourts are fixed in world coordinates. The roads and buildings
// around them can move even when neither fuel pack changes.
const forecourts = ['fuel-stations', 'regional-osm-fuel-ev', 'regional-fuel-rail'];
for (const [file, expected] of [
  ['public/korea/r_-2_3.bin', forecourts],
  ['public/korea/m_17_-2.bin', forecourts],
  ['public/korea/rw_0_19.json', ['regional-fuel-rail']],
  ['scripts/bake-fuel-stations.mjs', forecourts],
  ['scripts/bake-regional-osm-fuel.mjs', ['regional-osm-fuel-ev', 'regional-fuel-rail']],
  ['public/korea/bs_-2_3.json', []],
  ['public/korea/xw_0_2.bin', []],
]) {
  const selected = plan([file]).selected;
  assert.deepEqual(forecourts.filter(t => selected.has(t + '.mjs')), expected, file);
}
const derived = ['han-reflections', 'project-atlas', 'promote-local-assets', 'regional-night-lights', 'regress-playgrounds', 'twin'];
for (const [file, expected] of [
  ['public/chunks/manifest.json', ['han-reflections', 'regress-playgrounds', 'twin']],
  ['public/chunks/c_-3_2.bin', ['promote-local-assets', 'regress-playgrounds', 'twin']],
  ['public/chunks/height_4_-3.bin', ['han-reflections', 'promote-local-assets', 'regress-playgrounds']],
  ['public/chunks/terrain_overview.bin', ['regress-playgrounds']],
  ['public/data/landmarks-meta.json', ['han-reflections', 'project-atlas']],
  ['public/project/img/landmarks-full.webp', ['project-atlas']],
  ['public/project/img/landmarks-24.webp', ['project-atlas']],
  ['public/data/traffic-meta.json', ['regional-night-lights']],
  ['public/models/traffic-pack.fmb', ['regional-night-lights']],
  ['scripts/lib/fleet-bake/models.js', ['regional-night-lights']],
  ['public/models/fleet-pack.fmb', []],
  ['docs/research/RESULTS.md', ['twin']],
  ['docs/research/README.md', []],
]) {
  const picked = plan([file]).selected;
  assert.deepEqual(derived.filter(name => picked.has(name + '.mjs')), expected, file);
}
assert.ok(names(['public/data/world-static.json']).includes('regional-station-halls-v77.mjs'));
for (const file of ['scripts/build-bank-heights.mjs', 'scripts/lib/bank-heights-fresh.mjs', 'public/structs/bank-heights.js', 'public/structs/pavement.js',
  'public/chunks/height_2_-3.bin', 'public/chunks/height_-12_38.bin', 'public/data/han-river.json', 'scripts/lib/displayed-ground.mjs']) {
  const selected = names([file]);
  assert.ok(selected.includes('road-banks.mjs'), file);
  assert.ok(selected.includes('bank-heights.mjs'), file);
}
assert(!names(['public/chunks/height_notes.txt']).includes('bank-heights.mjs'));
for (const module of ['index', 'skyline', 'glass-paint']) {
  const checks = names(['src/landmarks/' + module + '.js']);
  for (const test of ['landmark-far-residency', 'landmark-skyline'])
    assert.ok(checks.includes(test + '.mjs'), module + ' ' + test);
  if (module !== 'glass-paint') assert.ok(checks.includes('landmark-far-sleep.mjs'));
  if (module === 'index') assert.ok(checks.includes('dmc-mbc.mjs'));
}
assert.ok(names(['public/lib/corner-rows.js']).includes('landmark-far-residency.mjs'));
const highlights = names(['src/surface-highlights.js']);
assert.ok(highlights.includes('landmark-skyline.mjs') && highlights.includes('evening-walls.mjs'));
assert.ok(highlights.includes('dmc-mbc.mjs'));
for (const file of ['src/region-travel.js', 'src/streamer.js', 'public/app-ext/crossing.js', 'public/data/frontier.bin'])
  assert.ok(names([file]).includes('region-no-answer.mjs'), file);
assert.ok(names(['src/startup.js']).includes('first-street.mjs'));
for (const file of ['scripts/vite-glsl-minify.mjs', 'src/surface-highlights.js', 'src/street-surfaces.js']) {
  assert.ok(names([file]).includes('vite-glsl-minify.mjs'), file);
}
for (const file of ['scripts/lib/fleet-bake/models.js', 'scripts/bake-fleet-models.mjs', 'public/models/fleet-pack.fmb', 'src/fleet/models.js']) {
  const picked = names([file]);
  for (const test of ['fleet-lamps.mjs', 'car-exterior.mjs']) assert.ok(picked.includes(test), file + ' needs ' + test);
}
// A shader edit that WebGPU could not read reached main because it never ran that test: every file its scenes load must.
for (const [, file] of readFileSync('scripts/build-repo-context.mjs', 'utf8').matchAll(/readJson\('(public\/[^']+)'\)/g)) assert.ok(names([file]).includes('phone-ai-oracle.mjs'), file + ' needs phone-ai-oracle');
assert.ok(names(['public/lib/sun-times.js']).includes('pc-unreal.mjs'));
assert.ok(webgpuScenes().size > 20, 'the scenes load files');
for (const file of ['src/environment.js', 'public/app-ext/prop-wear.js', 'data/shaders/traffic-meta/veh.2.glsl', 'data/shaders/streamer-shaders/index.json']) assert.ok(names([file]).includes('webgpu-parity.mjs'), file + ' needs webgpu-parity');
assert.ok(names(['public/app-ext/fleet.js']).includes('online-taxi-live.mjs'));
assert.ok(names(['src/korea-stream.js']).includes('fast-terrain-sea.mjs'));

for (const [file, test] of [
  ['north-wardrobe', 'north-wardrobe'], ['citizen-avatar', 'citizen-avatar'],
  ['walk-style', 'walk-style'], ['foot-shade', 'foot-shade'],
]) {
  const appearance = plan(['public/npc/' + file + '.js']);
  assert.ok(!appearance.ui && appearance.selected.has(test + '.mjs'), file);
}
assert.equal(plan(['public/npc/north-wardrobe.js', 'public/npc/npc-ui.js']).areas, 'all');
assert.equal(plan(['public/npc/foot-shade.js', 'public/phone/phone.js']).areas, 'phone');
assert.equal(plan(['public/npc/new-feature.js']).areas, 'all');

assert.deepEqual(names(['scripts/share-ngii-layer.mjs']), ['ngii-hdmap-importer.mjs']);
assert.deepEqual(names(['scripts/export-hd-tiles-geojson.mjs']), ['export-hd-tiles-geojson.mjs']);

const before = { scripts: { build: 'vite build', 'test:street': 'node scripts/roads.mjs --check && node tests/phone.mjs' } };
const pc = { scripts: { ...before.scripts, 'pc:play': 'node tools/pc/play.mjs', 'test:pc-native': 'node tools/pc/play.mjs --verify' } };
const withPackage = (after, ...paths) => plan(['package.json', ...paths], undefined, undefined, { before, after });
const helpers = withPackage(pc);
assert.ok(helpers.selected.has('pc-compat.mjs') && !helpers.docsOnly && !helpers.testsOnly);
assert.ok(!helpers.render && !helpers.flight && !helpers.ui);
const street = { scripts: { ...before.scripts, 'test:street': before.scripts['test:street'] + ' && node tests/walk-together-hidden.mjs' } };
const justTest = withPackage(street);
assert.deepEqual([...justTest.selected.keys()], ['walk-together-hidden.mjs']);
assert.ok(!justTest.ui && !justTest.render && !justTest.flight);
const removed = plan(['package.json'], undefined, undefined, { before: street, after: before });
assert.deepEqual([...removed.selected.keys()], [...justTest.selected.keys()]);
const together = withPackage(street, 'public/npc/npc.js', 'tests/walk-together-hidden.mjs');
assert.ok(together.ui && !together.render && !together.flight);
assert.deepEqual(splitChecks(together), ['ui', 'tests-1']);
assert.ok(together.selected.has('npc-sim.mjs') && together.selected.has('walk-together-hidden.mjs'));
const combined = withPackage(pc, 'src/streamer.js', 'public/phone/phone.js');
assert.ok(combined.flight && !combined.render && combined.areas === 'phone');
for (const check of [plan(['package.json']), withPackage(pc, 'package-lock.json'),
  withPackage({ scripts: { ...before.scripts, 'test:street': 'node scripts/custom.mjs' } }),
  withPackage({ scripts: { ...street.scripts, postinstall: 'changed' } }),
  withPackage({ ...pc, dependencies: { three: 'changed' } }),
  withPackage({ scripts: { ...pc.scripts, build: 'changed' } })]) {
  assert.ok(check.render && check.flight && check.areas === 'all');
}
assert.equal(plan(['README.md', 'docs/guide.md']).docsOnly, true);
assert.equal(plan(['public/new.js']).docsOnly, false);
assert.ok(names(['public/npc/npc.js']).includes('npc-sim.mjs'));
assert.ok(names(['public/chunks/c_-1_1.bin']).includes('traffic-smooth.mjs'), 'road tables follow the roads in the chunks');
// A test that checks the text of a shared file runs with it. tree-lamps.mjs reads people/materials.js.
assert.ok(names(['public/people/materials.js']).includes('tree-lamps.mjs'));
assert.ok(names(['src/streamer.js']).includes('app-ext-diet2.mjs'), 'also when the test reads it through a short helper (PR 817)');
assert.ok(!names(['public/npc/npc.js']).includes('regional-hwaseong-walls.mjs'), 'a minute of simulation stays with the nightly run');
// The long PC checks stopped a group of twenty PRs (PR 1267). Nothing but the nightly run may start them.
for (const name of overnight) {
  assert.deepEqual(names(['tests/' + name]), [], name);
  assert.ok(verifySerial.some(e => e.name === name), name + ' runs every night');
}
assert.ok(names(['public/racing/racing.css']).includes('kr-racing-walking-realism.mjs'));
assert.deepEqual(names(['tests/phone.mjs', 'AGENTS.md']), ['phone.mjs']);
assert.ok(names(['public/npc/npc-ui.js']).includes('citizen-drawer.mjs'));
assert.ok(names(['public/data/farm/f_11_14.bin']).includes('farm-vehicles.mjs'));
assert.ok(names(['.github/workflows/full.yml']).includes('ci-tests.mjs'));
assert.ok(!names(['src/startup.js']).includes('autopilot-drive.mjs'));

assert.equal(plan(['src/streamer.js']).geometry, true);
assert.equal(plan(['public/ui/screens.js']).geometry, false);
assert.ok(names(['src/streamer.js']).includes('stream-collision-grid.mjs'));
for (const path of ['src/autofly.js', 'src/streamer.js', 'src/han-geo.js', 'public/data/han-river.json']) {
  assert.ok(names([path]).includes('flight-contacts.mjs'), path);
}
for (const path of ['src/han-geo.js', 'public/data/han-river.json']) {
  assert.ok(names([path]).includes('han-rail-continuity.mjs'), path);
  assert.ok(names([path]).includes('han-bridges.mjs'), path);
}
assert.ok(names(['src/streamer.js']).includes('seoul-stream-water.mjs'));
for (const path of ['public/props/hanok-lanes.js', 'src/landmarks/index.js', 'src/street-props-bundle.js', 'tests/helpers/packed-hanok.mjs', 'scripts/pack-chunks-v2.mjs']) {
  const selected = names([path]);
  assert.ok(selected.includes('regional-hanok-lanes-jeonju.mjs') && selected.includes('regional-gyeongju-heritage.mjs'), path);
}
for (const path of ['scripts/blender/station_severance.py', 'scripts/blender/station_square.py',
                    'public/models/heroes/seoul-square.glb', 'public/models/heroes/yonsei-severance.glb'])
  assert.ok(names([path]).includes('seoul-station-plaza.mjs'), path);
assert.ok(names(['scripts/lib/sogong-windows.mjs']).includes('sogong-lotte.mjs'));
for (const path of ['public/props-ext/station-halls.js', 'public/props-ext/station-halls.json'])
  assert.ok(names([path]).includes('station-hall-recovery.mjs'), path);
for (const path of ['src/props/guide-signs.js', 'public/app-ext/guide-signs.js', 'public/props-ext/station-halls.js', 'public/props-ext/sign-extras.js']) {
  assert.ok(names([path]).includes('regional-station-halls-v77.mjs'), path);
}
for (const path of ['src/model-module.js','src/glb-lite.js','src/gltf-lazy.js','src/landmarks/index.js',
  'src/fleet/models.js','public/lib/meshopt_decoder.js','public/lib/gltf-loader.js','public/lib/fmb2.js','public/npc/npc.js']) {
  assert.ok(names([path]).includes('model-module.mjs'), path);
}
assert.ok(names(['apps/unreal/KOOPWorld.uproject']).includes('pc-compat.mjs'));
assert.ok(names(['apps/unreal/Source/KOOPWorld/KoopOverlay.h']).includes('pc-unreal.mjs'));
assert.ok(names(['public/journey/skip-core.js']).includes('pc-unreal.mjs'));
assert.ok(!names(['src/sky-clouds.js']).includes('pc-unreal.mjs'));
assert.ok(names(['tools/pc/life.mjs']).includes('pc-life.mjs'));
assert.ok(names(['public/god/body.js']).includes('pc-life.mjs'));
assert.ok(names(['public/god/body.js']).includes('pc-offline.mjs'));
assert.ok(names(['tools/pc/runtime-index.mjs']).includes('pc-offline.mjs'));
assert.ok(names(['public/share/share.js']).includes('pc-life.mjs'));
assert.ok(names(['tools/pc/variants.json']).includes('pc-compat.mjs'));
assert.ok(!names(['src/streamer.js']).includes('aloft-footway.mjs'));
// who-deck (1 s): the start screen's English place names come from en.json and the romaniser, so a dictionary change can leave public/who stale
assert.deepEqual(names(['public/i18n/en.json']).sort(), ['i18n-joined-sentences.mjs', 'i18n-names-en.mjs', 'i18n-no-romanised-ui.mjs', 'project-atlas.mjs', 'who-deck.mjs']);
assert.ok(names(['tests/helpers/real-chunks.mjs']).includes('real-chunks-cache.mjs'));
// Shop files and chunks feed the list of real shops, and tests name shop files by tile.
for (const name of ['real-shops.mjs', 'pharmacies.mjs', 'facade-signs.mjs', 'station-facades.mjs', 'will.mjs', 'data-contracts.mjs'])
  assert.ok(names(['public/chunks/s_0_-1.json']).includes(name), name);
assert.ok(names(['public/chunks/c_0_-1.bin']).includes('real-shops.mjs'));
assert.ok(names(['data/real-shops.json']).includes('seoullo-walks.mjs')); // a new entry gives the shelter by the station a front
const taxi = 'regional-taxi-stands.mjs', queue = 'regional-ktx-taxi-queue.mjs';
assert.equal(phaseFor(queue), phaseFor(taxi));
assert.deepEqual(executionPlan([taxi, queue]), [{ name: taxi, args: ['--with-queue'] }]);
assert.deepEqual(executionPlan(['webgpu-pipeline.mjs']).map(e => e.args.join(' ')).sort(), ['webgl2', 'webgpu'].flatMap(m => ['cold', 'first', 'high', 'still', 'top'].map(p => `--${m} --${p}`)), 'every part runs on both backends, each with its own time limit');
assert.deepEqual(executionPlan(['webgpu-hooks.mjs']).map(e => e.args.join(' ')).sort(), ['--gl --frames', '--gl --models', '--target --frames', '--target --models']);
{
  // No part may be named in one file only.
  const known = /\^--\(([\w|]+)\)\$/.exec(readFileSync('tests/webgpu-pipeline.mjs', 'utf8'))[1].split('|');
  assert.deepEqual(known.sort(), ['cold', 'first', 'high', 'still', 'top']);
}
for (const name of [taxi, queue, 'crowd-grip.mjs', 'north-pages.mjs']) {
  assert.deepEqual(executionPlan([name]), [{ name, args: [] }]);
}
assert(plan(['public/north/dmz-pines.bin']).selected.has('north-map.mjs'));
for(const path of ['public/dmz/heron.js','public/dmz/border.js'])assert(plan([path]).selected.has('dmz-heron.mjs'));
const northRuns = (...files) => executionPlan(names(files)).map(entry => entry.name);
assert.deepEqual(northRuns('public/npc/north-wardrobe.js', 'tests/north-wardrobe.mjs'), ['north-wardrobe.mjs']);
assert.deepEqual(northRuns('public/north/fair-stall.bin', 'scripts/north/fair-stall.mjs', 'public/app-ext/north-fair.js'), ['north-fair.mjs', 'app-ext-modules.mjs', 'flight-waste.mjs']);
assert.deepEqual(northRuns('public/north/cycles.bin', 'tests/north-cycles.mjs'), ['north-cycles.mjs']);
assert.deepEqual(northRuns('tests/dmz-goral.mjs'), ['dmz-goral.mjs']);
assert.deepEqual(northRuns('public/app-ext/north-study.js').sort(), ['app-ext-modules.mjs', 'flight-waste.mjs', 'north-studies.mjs']);
// A module nobody has listed yet still runs the test that lists every import (0.2 s).
assert.ok(names(['public/app-ext/brand-new.js']).includes('app-ext-modules.mjs'));
const atlas = northRuns('public/north/atlas.bin', 'tests/north-wardrobe.mjs');
assert.ok(atlas.includes('north-map.mjs') && !atlas.includes('north-wardrobe.mjs'));
assert.ok(northRuns('public/app-ext/north-world.js').includes('north-map.mjs'));
assert.ok(northRuns('scripts/north/verify.mjs').includes('north-map.mjs'));
const imported = ['north-homes.mjs', 'north-studies.mjs', 'north-pages.mjs', 'crowd-grip.mjs',
  'north-wardrobe.mjs', 'north-cycles.mjs', 'north-park.mjs', 'north-waiting.mjs', 'north-signals.mjs', 'north-pier.mjs', 'north-fair.mjs', 'dmz-border.mjs', 'dmz-cranes.mjs', 'dmz-heron.mjs', 'dmz-goral.mjs'];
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
  'scene-cost.mjs': '', // any game source can change what the street costs to draw
  'memory-growth.mjs': '', // and what stays in memory after a trip
  'flight-waste.mjs': '', // and what a flight leaves for the browser's clean up
};
const selected = plan(['src/old.js', 'src/new.js', 'public/data/place.json', 'tests/asset.mjs'],
  Object.keys(sources), name => sources[name]).selected;
assert.deepEqual([...selected.keys()].sort(), ['asset.mjs', 'direct.mjs', 'dynamic.mjs', 'flight-waste.mjs', 'memory-growth.mjs', 'scene-cost.mjs']);
assert.throws(() => plan(['src/startup.js'], []), /Unknown test/);
// The scene cost reads the build, so it stays in the build job and calls for no runner of its own.
assert.ok(plan(['public/app-ext/block-draw.js']).selected.has('scene-cost.mjs'));
for (const file of ['public/models/khs/geunjeongjeon.glb', 'public/models/props/sign.glb', 'public/palaces/stream.js', 'tests/helpers/scene-triangles.mjs'])
  assert.ok(plan([file]).selected.has('scene-cost.mjs'), file);
assert.ok(!plan(['public/i18n/en.json']).selected.has('scene-cost.mjs'));
assert.ok(testsFor('build', plan(['public/nav/nav.js'])).includes('memory-growth.mjs'));
assert.ok(!plan(['public/i18n/en.json']).selected.has('memory-growth.mjs'));
assert.ok(testsFor('build', plan(['public/app-ext/block-draw.js'])).includes('scene-cost.mjs'));
// Nothing lands without the slow checks: the train's combined check runs them, and what the train does not carry keeps them.
for (const [files, left] of [[['public/nav/nav.js'], ['memory-growth.mjs']], [['public/nav/nav.js', '.github/workflows/ci.yml'], []],
  [['public/nav/nav.js', 'tests/memory-growth.mjs'], []], [['public/i18n/en.json'], ['ui']],
  [['src/main.js'], ['memory-growth.mjs', 'flight-waste.mjs', 'render', 'flight', 'ui']], [['src/main.js', 'tests/perf-budget.mjs'], ['memory-growth.mjs', 'flight-waste.mjs', 'ui']],
  [['src/streamer.js'], ['memory-growth.mjs', 'flight-waste.mjs', 'flight']], [['public/app-ext/pyongyang.js'], ['flight-waste.mjs']], [['public/phone/phone.js', 'scripts/ui-overlap-check.mjs'], []]])
  assert.deepEqual(leftToTrain(files, plan(files)), left, files.join());
const labels = (...names) => ({ pull_request: { labels: names.map(name => ({ name })) } });
assert.ok(rides(labels()) && rides(labels('ready to merge')));
assert.ok(!rides(labels('ready to merge', 'full check')));
assert.ok(!rides({ inputs: null, ref: 'refs/heads/merge-train/1' }) && !rides({}), 'the combined check runs everything');
{ // The real command, as the workflows start it, on a base with another src/main.js.
  const dir = mkdtempSync(join(tmpdir(), 'koop-plan-')), at = name => join(dir, name);
  const env = { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: '', GITHUB_EVENT_PATH: at('event'), GITHUB_OUTPUT: at('out'), QUICK: '', GIT_INDEX_FILE: at('index') };
  const git = (...args) => execFileSync('git', args, { env, encoding: 'utf8' }).trim();
  try {
    git('read-tree', 'HEAD');
    git('update-index', '--cacheinfo', '100644,' + git('rev-parse', 'HEAD:package.json') + ',src/main.js');
    // All entries are from HEAD. Comparing paths needs only their IDs, even in a partial clone.
    const base = git('-c', 'user.name=test', '-c', 'user.email=test@localhost', 'commit-tree', git('write-tree', '--missing-ok'), '-m', 'test');
    const jobs = event => {
      writeFileSync(at('event'), JSON.stringify(event)); writeFileSync(at('out'), '');
      execFileSync('node', ['scripts/ci-tests.mjs', 'plan', base], { env, stdio: ['ignore', 'ignore', 'inherit'] });
      return JSON.parse(/^jobs=(.*)$/m.exec(readFileSync(at('out'), 'utf8'))[1]).filter(j => !j.startsWith('tests-'));
    };
    assert.deepEqual(jobs(labels('ready to merge')), []);
    for (const event of [{}, labels('full check')]) assert.deepEqual(jobs(event), ['render', 'flight', 'ui']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
{
  const tests = ['market-merchants.mjs', 'market-dongmyo.mjs', 'market-garak.mjs'];
  const run = f => [...buildPlan([f], tests, () => '').selected.keys()].sort();
  for (const f of ['dongmyo', 'dongmyo-goods']) assert.deepEqual(run(`public/markets/${f}.js`), ['market-dongmyo.mjs', 'market-merchants.mjs']);
  assert.deepEqual(run('public/markets/mangwon.js'), ['market-merchants.mjs']);
  assert.deepEqual(run('public/markets/merchants.js'), [...tests].sort());
}
console.log('[PASS] PR test selection, assets, renamed files, docs, deduplication and stale rules');
