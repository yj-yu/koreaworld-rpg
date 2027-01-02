// The PR checkout is a synthetic merge. HEAD^1 is its base, even for a
// multi-commit PR. Disable rename detection to include both old and new owners.
import { isDeepStrictEqual } from 'node:util';
import { availableParallelism } from 'node:os';
import { createInterface } from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, posix, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const standalone = new Set(['asset-audit.mjs', 'perf-budget.mjs']);
const suite = readdirSync('tests').filter(f => f.endsWith('.mjs') && !standalone.has(f)).sort();
// These three tables are build inputs for the digital twin.
const twinTables = /^docs\/research\/(?:RESULTS|DEMOGRAPHY|ECONOMY)\.md$/;
const docs = /^(?:docs\/|design-principle\/changes\/|\.github\/(?:ISSUE_TEMPLATE\/|PULL_REQUEST_TEMPLATE\.md$))|\.md$/i;

// Run each affected probe once on the shared build. The flight starts in
// Seoul and cannot validate a regional bus stop or distant map data.
// A changed workflow runs every job once. ci-tests.mjs has its own test.
const engine = /^(?:\.github\/(?:actions\/verify\/action\.yml|workflows\/ci\.yml)|src\/(?:main|startup|seoul-boot|lazy-entry|world|three-ns)\.js|tests\/perf-budget\.mjs|package(?:-lock)?\.json|vite\.config\.[^/]+)$/;
const rendering = /^src\/(?:render|camera|shad|environment|pbr-|sky-|night-window|surface-highlights|street-surfaces|tree-wind|tree-distance|tree-species|tree-shadows|weather|arch-instancing|glb-|gltf-|fleet\/models)/;
const streaming = /^(?:src\/(?:streamer|streaming|zero-hitch|gpu-upload|chunk-|worker-|korea-stream|tile-presentation|shell-pool|horizon|clusters|tree-species|tree-shadows|facade-grid|autofly|dem-patches)|public\/(?:chunks\/|lib\/(?:clusters|facade-grid|tile-ready)|data\/worker-tables|app-ext\/korea-stream\.js)|scripts\/(?:pack-chunks|build-chunks))/;

export function browserChecks(files) {
  let render = false, flight = false;
  for (const f of files) {
    if (engine.test(f)) return { render: true, flight: true };
    if (f === 'scripts/vite-glsl-minify.mjs' || rendering.test(f) || /^public\/app-ext\/(?:flight-fx|flight-feel|suit-view|vehicle-fx|flight-lights|night-buildings|street-ao|skyline-light|temporal-light|cinematic-glow|meadow)\.js$/.test(f) || /\.(?:glsl|vert|frag)$/.test(f)) render = true;
    if (streaming.test(f)) flight = true;
  }
  return { render, flight };
}

// Checks that read dist or the temple table refreshed by npm run build need that checkout.
// A parallel tests job has the raw landmark list but no newly baked names or coordinates.
const needsBuild = new Set(['temple-bell.mjs', 'bake-temple-bell.mjs', 'public-loading.mjs', 'public-module-minification.mjs', 'module-versions.mjs', 'people-fallback.mjs', 'scene-cost.mjs', 'memory-growth.mjs', 'flight-waste.mjs']);
export const readsBuild = file => needsBuild.has(basename(file));

// What a PR leaves to the combined check of the merge train, which nothing on the train can land without. Each of these takes
// minutes and nearly never stops a single PR (2026-12-22 to 24): the memory test found 1 fault in 750 runs, the screens 0 in 301
// that no other check found, rendering 1 in 118, and the flight 1 in 283 beside 7 that were a slow runner. A PR keeps one of them
// when it changes that check itself, and all of them when it is merged by hand (.github/) or has the label "full check".
const slow = {
  'memory-growth.mjs': /^tests\/memory-growth\.mjs$/,
  'flight-waste.mjs': /^tests\/flight-waste\.mjs$/,
  render: /^tests\/perf-budget\.mjs$/,
  flight: /^tests\/perf-budget\.mjs$/,
  ui: /^scripts\/ui-/,
};
export const leftToTrain = (files, checks) => files.some(f => f.startsWith('.github/')) ? []
  : Object.keys(slow).filter(k => (checks[k] || checks.selected.has(k)) && !files.some(f => slow[k].test(f)));

// Is this the own check of a PR that may ride? The train and the nightly run start without a pull request.
export const rides = event => !!event.pull_request && !event.pull_request.labels.some(l => l.name === 'full check');

// Median seconds on a hosted runner for tests of 8 s or more. Only the split
// between runners uses them, so a stale number costs time, never coverage.
const seconds = {
  'north-map': 134, 'metro-stations': 80, 'autopilot-drive': 61, 'korea-evening-home': 51,
  'regional-late-taxis': 42, 'traffic-drive': 41, 'heap-audit': 38, 'road-paint': 36, 'citizen-drawer': 35,
  'regional-lamp-density': 33, 'north-tiers': 31, 'north-forecourt': 30, 'regional-hwaseong-walls': 27,
  'korea-bus-shelters': 25, 'regional-bus-stop-fit': 24, 'korea-rush-hours': 23, 'regional-taehwa-garden': 23,
  'traffic-long-jump': 22, 'korea-regional-ped-crossings': 22, 'regional-beach-walkers': 21, 'city-discovery': 21,
  'lane-discipline': 21, 'regress-playgrounds': 20, 'regional-jeju': 19, 'regional-weekday-evening': 19,
  'korea-bus-day': 19, 'traffic-smooth': 18, 'bus-stops': 18, 'regional-emergency-livery': 17, 'webgpu-tree-shadow': 1,
  'hd-zebra-clearance': 16, 'korea-rush-congestion': 16, 'traffic-natural': 16, 'korea-roadworks': 15,
  'regional-expressway-ramps': 15, 'regional-daejeon-eunhaeng': 15, 'road-continuity': 14, 'traffic-snu': 13, 'webgpu-cloud-shade': 1,
  'seoul-school-runs': 13, 'regional-open-lamps': 13, 'wanted-pursuit': 13, 'police-chase': 40, 'traffic-stop': 10, 'station-strength': 20, 'mass-dispatch': 45, 'emergency-rush': 20, 'bullet-taxi': 60, 'emergency-bypass': 26, 'emergency-kerb': 34, 'make-way': 24, 'korea-night-services': 12,
  'korea-rush-queue-depth': 12, 'regional-signals-drive': 105, 'traffic-fork-clearance': 12, 'sidewalk-props': 12, 'regional-beach-nights': 12, 'webgpu-depth-picture': 1,
  'webgpu-people': 14, 'alleys': 40, 'alley-giveway': 40, 'webgpu-palace': 300,
  'fuel-stations': 11, 'korea-rush-queues': 11, 'webgpu-parity': 190, 'webgpu-cull': 140, 'webgpu-pipeline': 300, 'webgpu-guard': 11, 'webgpu-hooks': 130, 'webgpu-lamps': 64, 'webgpu-pictures': 1, 'webgpu-shader-room': 1, 'webgpu-varying-functions': 1, 'webgpu-vertex-forms': 3, 'webgpu-shelf': 1, 'webgpu-webkit': 1, 'webgpu-memory': 55, 'webgpu-pace': 1, 'webgpu-air': 1, 'korea-crowd-time': 11,
  'regional-gwangju-chungjang': 10, 'regional-props-rail': 9, 'seoul-bus-dwell': 9, 'metro-interchange': 9,
  'korea-nightlife': 9, 'seoul-cyclists': 9, 'webgpu-street-glass': 1, 'korea-arterial-rush': 8, 'night-flash': 8, 'regional-ped-streets': 8,
  'baked-ground': 40, 'glued-fronts': 15, 'webgpu-weather': 98, 'real-shops': 30, 'station-facades': 26, 'scene-cost': 60, 'memory-growth': 240, 'grounds-barriers-yards': 50, 'grounds-barriers-data': 27, 'grounds-golf': 35, 'grounds-golf-ground': 25, 'grounds-orchards-ground': 55, 'grounds-orchards-bake': 20, 'grounds-pitches-ground': 27, 'grounds-motion-world': 32, 'countryside-grounds-people': 25, 'grounds-dams-data': 24, 'grounds-rides-data': 10, 'grounds-shore-bake': 26, 'grounds-points-data': 26, 'grounds-construction-bake': 75, 'grounds-construction-data': 16, 'grounds-construction-ground': 20, 'grounds-standing-data': 31, 'grounds-masts': 16, 'grounds-pits-bake': 30, 'grounds-training-bake': 49, 'grounds-plots-bake': 30, 'grounds-plots-data': 12, 'grounds-playgrounds': 17, 'grounds-playgrounds-bake': 36, 'flight-waste': 110, 'grounds-farms-bake': 45, 'grounds-factories-data': 22, 'grounds-factories-bake': 40, 'grounds-factories': 8, 'grounds-campuses-data': 40, 'grounds-campuses-bake': 25,
};
// The pipeline test runs once for each backend and part, about 95 s each on a runner. Each run is a unit of its own,
// named by the file and its options, so that the runs are shared between the runners like any other test.
const pipelineParts = ['high', 'still', 'top', 'first', 'cold'].flatMap(part => ['webgpu', 'webgl2'].map(mode => `webgpu-pipeline.mjs --${mode} --${part}`));
// Train 53209609601 reached the nine minute limit before the point test.
// Keep two processes per backend. Move hooks, late uploads and glass to the first one.
const hookParts = ['frames', 'models'].flatMap(part => ['target', 'gl'].map(mode => `webgpu-hooks.mjs --${mode} --${part}`));
const units = names => [...names].flatMap(n => n === 'webgpu-pipeline.mjs' ? pipelineParts : n === 'webgpu-hooks.mjs' ? hookParts : [n]);
// Busy train 52301988805: first frames took 209-247 s, top views 58-84 s.
const partSeconds = { '--frames': 310, '--models': 275, '--high': 200, '--still': 115, '--top': 70, '--first': 230, '--cold': 155 };
const cost = name => name.includes(' ') ? partSeconds[name.split(' ').at(-1)] ?? 95 : seconds[name.replace(/\.mjs$/, '')] ?? 1;

// Share the selected tests between runners. Frame budgets need an idle CPU and
// stay together on the first one. The two taxi checks share one process.
const runnerSeconds = 150;
// Large combined changes exhausted all three 15-minute runners with
// over 4,300 estimated worker-seconds. Keep ordinary plans intact. Past
// three six-minute shares, leave room for setup and slower hosted CPUs.
const combinedWorkerSeconds = 2 * 360;
const maxTestJobs = 8;
const pairs = new Map([['regional-taxi-stands.mjs', 'regional-ktx-taxi-queue.mjs'],
  ['regional-ktx-taxi-queue.mjs', 'regional-taxi-stands.mjs']]);
export function shards(selected) {
  const names = units([...selected].filter(n => !needsBuild.has(n)));
  const isolated = names.filter(n => phaseFor(n) === 'isolated');
  const rest = names.filter(n => phaseFor(n) !== 'isolated').sort((a, b) => cost(b) - cost(a) || a.localeCompare(b));
  // Two workers halve the remaining tests. Isolated ones run alone.
  const total = isolated.reduce((s, n) => s + cost(n) * 2, 0) + rest.reduce((s, n) => s + cost(n), 0);
  const ordinary = Math.min(3, Math.ceil(total / (runnerSeconds * 2)));
  const count = Math.min(maxTestJobs, Math.max(ordinary, Math.ceil(total / combinedWorkerSeconds)));
  const groups = Array.from({ length: count }, () => ({ names: [], load: 0 }));
  // Serial frame samples cannot overlap. On broad runs reserve the
  // observed setup time for each, including ones without a cost entry.
  if (count) for (const n of isolated) {
    groups[0].names.push(n);
    groups[0].load += (count > 3 ? Math.max(35, cost(n)) : cost(n)) * 2;
  }
  for (const n of rest) {
    const twin = pairs.get(n);
    const g = groups.find(x => x.names.includes(twin)) || groups.reduce((a, b) => b.load < a.load ? b : a);
    g.names.push(n);
    g.load += cost(n);
  }
  return groups.map(g => g.names);
}

// The merge train repeats only shared checks when main moved after a pass
// (scripts/merge-train.mjs). It names them in the message of the commit it
// starts the workflow on, which nobody without write access can do.
export function narrow(checks, message) {
  const line = /^Only: (.+)$/m.exec(message);
  if (!line) return checks;
  const { phases, tests, build } = JSON.parse(line[1]);
  // The game was booted from the same sources before. Its sizes are still measured.
  return { ...checks, testsOnly: checks.testsOnly || build === false, ...Object.fromEntries(['render', 'flight', 'ui'].map(k => [k, checks[k] && phases.includes(k)])),
    selected: new Map([...checks.selected].filter(([n]) => tests.includes(n))) };
}

// Every job starts at once and makes its own build when it needs one. Waiting
// for a shared build cost more than building again. A few quick tests are not
// worth a runner of their own, so the build job takes them.
const quickSeconds = 35;
export function splitChecks({ render, flight, ui, selected }) {
  const jobs = [];
  if (render) jobs.push('render');
  if (flight) jobs.push('flight');
  if (ui) jobs.push('ui');
  const names = [...selected.keys()].filter(n => !needsBuild.has(n));
  if (names.some(n => phaseFor(n) === 'isolated') || names.reduce((s, n) => s + cost(n), 0) > quickSeconds) {
    shards(names).forEach((_, i) => jobs.push('tests-' + (i + 1)));
  }
  return jobs;
}

// Reuse a build that already exists. Run the timed flight alone after
// rendering or the short home route. A full UI check needs all 15 minutes.
export function testsFor(job, checks) {
  const names = [...checks.selected.keys()];
  const heavy = checks.selected.has('scene-cost.mjs') && checks.selected.has('memory-growth.mjs');
  const onRender = name => heavy && checks.render && (name === 'flight-waste.mjs' || name === 'people-fallback.mjs');
  // In run 53204673474 the build hit 15 min. The home job took 7.5 min.
  const onHome = name => heavy && !checks.render && checks.ui && checks.areas === 'home' &&
    checks.selected.has('people-fallback.mjs') && name === 'flight-waste.mjs';
  if (job === 'render') return names.filter(onRender);
  if (job === 'ui') return names.filter(onHome);
  if (job === 'build') {
    const sharded = splitChecks(checks).some(j => j.startsWith('tests-'));
    return names.filter(n => !onRender(n) && !onHome(n) && (!sharded || needsBuild.has(n)));
  }
  const group = shards(names)[Number(/^tests-([1-9]\d*)$/.exec(job)?.[1]) - 1];
  if (!group) throw new Error('Unknown test job ' + job);
  return group;
}

// Can a green result survive newer commits on main? Compare what the PR and
// main changed since the tested merge. Whatever both sides can affect is
// repeated on the combined tree (tools/review/fresh.mjs --run): shared tests,
// bundle size and boot, and the browser budgets in phases. Only new
// dependencies need a whole new run.
const additive = new Set(['public/i18n/en.json']);
const bundled = /^(?:src\/|index\.html$)/;
const buildTools = /^(?:package\.json|vite\.config\.[^/]+|scripts\/(?:vite-|shaders\.mjs|bake-temple-bell|build-bank-heights|lib\/bank-heights-fresh|pack-chunks|meshopt-lite|gzip-lite|asset-mark|content-keys))/;
const built = /^(?:src|public|data)\/|^index\.html$/;
const dependencies = /^(?:package-lock\.json|\.node-version|\.github\/(?:actions\/verify\/|workflows\/ci\.yml))/;
// A local repeat beyond this many seconds of tests is slower than CI.
const repeatSeconds = 600;
export function overlap(ours, theirs) {
  const rerun = [];
  if (ours.checks.docsOnly || theirs.checks.docsOnly) return { rerun, tests: [], build: false, phases: [] };
  const other = new Set(theirs.files);
  const touches = pattern => [ours, theirs].map(x => x.files.some(f => pattern.test(f)));
  const same = ours.files.filter(f => other.has(f) && /^(?:src|public|data\/shaders)\/|^index\.html$/.test(f) && !additive.has(f));
  // A build tool changed by one side was tested with everything the build reads, unless the other side changed some of that.
  const tools = touches(buildTools).some(Boolean) && [ours, theirs].every(x => x.files.some(f => buildTools.test(f) || built.test(f)));
  if (touches(dependencies).some(Boolean)) rerun.push('new dependencies or workflow');
  const tests = [...ours.checks.selected.keys()].filter(n => theirs.checks.selected.has(n)).sort();
  if (tests.reduce((s, n) => s + cost(n), 0) > repeatSeconds) rerun.push(tests.length + ' shared tests');
  const strings = [ours, theirs].every(x => x.files.some(f => additive.has(f)));
  const phases = ['render', 'flight'].filter(k => ours.checks[k] && theirs.checks[k]);
  // The HUD route only sees a combination when both sides edit the same file or the build changes under it.
  if ((same.length || tools) && ours.checks.ui && theirs.checks.ui) phases.push('ui');
  return { rerun, tests, phases, build: tools || !!same.length || phases.length > 0 || touches(bundled).every(Boolean) || strings || tests.some(n => needsBuild.has(n)) };
}

// Include lazy-loaded screens, HUD entry points and the checks themselves.
const uiPaths = [
  /^(?:index\.html|package(?:-lock)?\.json|(?:src|public)\/.*\.css)$/,
  /^src\/(?:main|startup|seoul-boot|lazy-entry|map|minimap|search|mobile|ui\/|subway|metro|traffic\/wanted-hud)/,
  /^public\/app-ext\/search\.js$/,
  /^public\/(?:ui|mobile|phone|economy|life|home|interact|racing|news|quests|god|npc|journey|social|i18n)\//,
  /^public\/data\/(?:phone|npc\/spawn-pool|ui|racing|quests)/,
  /^(?:scripts\/ui-|design-principle\/indoor-entry\.mjs|\.github\/(?:actions\/verify\/|workflows\/ci\.yml))/,
];

// Shared HUD, locale and runner changes need the entire route. For a
// feature-only change still boot both languages/devices and exercise the HUD.
const uiFeatures = [
  [/^public\/(?:(?:phone|economy)\/|data\/phone)/, ['phone']],
  [/^public\/(?:home|interact)\//, ['home']],
  [/^public\/(?:racing\/|data\/racing)|^src\/(?:subway|metro|traffic\/wanted-hud)/, ['drive']],
  [/^src\/(?:map|minimap)/, ['map']],
  [/^src\/search\/|^public\/(?:app-ext\/search\.js|quests\/|data\/quests|social\/)/, ['screens']],
  [/^public\/life\//, ['screens', 'home']],
];
// These modules only draw bodies, clothing, movement and contact shadows.
// Unknown NPC files still get the full route. Evaluate mixed changes per path.
const npcAppearance = /^public\/npc\/(?:north-wardrobe|citizen-avatar|walk-style|foot-shade)\.js$/;
function uiScope(files) {
  const areas = new Set();
  for (const f of files) {
    if (npcAppearance.test(f) || !uiPaths.some(p => p.test(f))) continue;
    const feature = uiFeatures.find(([p]) => p.test(f));
    if (!feature) return 'all';
    for (const area of feature[1]) areas.add(area);
  }
  return [...areas].sort().join(',');
}

// These files are fixtures for hundreds of unrelated world simulations.
// Exercise their own contracts on PRs, and all consumers overnight.
const shared = new Map(Object.entries({
  'public/npc/anybody.js': ['anybody', 'room-reacts', 'crew-bodies', 'first-files'],
  'public/npc/street-reacts.js': ['street-reacts', 'room-reacts', 'street-events', 'witness'],
  'public/life/witness.js': ['witness'], 'public/life/callers.js': ['witness'],
  'public/npc/npc.js': ['street-reacts', 'model-module', 'npc-sim', 'npc-daily-life', 'npc-spawn-identity', 'npc-seoul-crossing', 'citizen-drawer'],
  'tests/helpers/real-chunks.mjs': ['real-chunks-cache', 'station-artium', 'traffic-fork-clearance'],
  'src/tree-species.js': ['tree-distance', 'worker-tree-clearance', 'pc-compat', 'pc-world'],
  'src/road-near.js': ['surface-lookup', 'sidewalk-cell', 'stream-collision-grid'],
  'src/props/streetlight-placement.js': ['surface-lookup', 'streetlights', 'curb-layout', 'korea-c3-lamps'],
  'src/streamer.js': ['tree-distance', 'surface-lookup', 'stream-collision-grid', 'stream-job-stages', 'stream-shell-prepare', 'zero-hitch-skip', 'seoul-stream-water', 'korea-crossings', 'dusk-blend'],
  'src/shell-pool.js': ['heap-audit', 'stream-shell-prepare'],
  'public/lib/tile-ready.js': ['stream-shell-prepare', 'flight-streaming'],
  'public/lib/clusters.js': ['stream-shell-prepare', 'webgpu-cull', 'flight-streaming'],
  'public/lib/facade-grid.js': ['skyline-light', 'flight-streaming'],
  'src/chunk-worker.js': ['worker-geometry-check', 'phone-memory', 'worker-tree-clearance', 'worker-commercial-trim', 'hd-paint', 'seoul-station',
    // Shop fronts and signs beside modelled buildings.
    'real-shops', 'sowol', 'seoul-city-tower', 'seoul-station-plaza', 'station-facades', 'west-facade-clearance'],
  'src/worker-tables.js': ['worker-geometry-check', 'worker-tree-clearance', 'worker-commercial-trim', 'pc-region-sources'],
  'src/chunk-format.js': ['data-contracts', 'worker-geometry-check'],
  'src/chunk-decode.js': ['data-contracts', 'worker-geometry-check'],
  'src/traffic/shadow-hulls.js': ['traffic-shadow-hulls', 'traffic-signals'],
  'src/traffic/index.js': ['parked-cars-lowspec', 'traffic-drive', 'traffic-signals', 'night-flash', 'traffic-snu', 'traffic-fork-clearance', 'traffic-box-yield', 'uturn-divided-road-end'],
  'src/fleet/models.js': ['fleet-lamps', 'car-exterior', 'fleet-wheels', 'fleet-light', 'traffic-vehicle-lod'],
  'src/props/streetlights.js': ['traffic-signals', 'korea-c3-lamps'],
  'src/meter-mesh.js': ['terrain-steps', 'meter-mesh', 'terrain-mesh-reuse'],
  'src/survey-surface.js': ['terrain-steps', 'meter-mesh', 'han-bank-survey'],
  'src/korea-stream.js': ['korea-stream', 'terrain-mesh-reuse', 'fast-terrain-sea', 'korea-crossings'],
  'public/app-ext/korea-stream.js': ['korea-stream', 'terrain-mesh-reuse', 'fast-terrain-sea', 'korea-crossings'],
  'src/street-props.js': ['sidewalk-props', 'street-prop-stream', 'ground-index'],
  'src/instance-prefix.js': ['street-prop-stream', 'traffic-signals', 'traffic-drive'],
  // The bundled wrapper imports the public placement engine by URL.
  'public/app-ext/rooftops.js': ['prop-levels','street-prop-recovery','street-furniture','regress-push-props','regress-bldg-paths','station-guide-sign','street-kerb-props'],
  'public/app-ext/kerb-line.js': ['street-kerb-props','prop-levels'],
  'public/app-ext/prop-wear.js': ['prop-wear','webgpu-parity','prop-levels','street-furniture'],
  'public/app-ext/precip.js': ['precip','webgpu-parity'],
  'public/traffic-ext/manners.js': ['traffic-manners','driving'],
  'public/traffic-ext/driving.js': ['traffic-manners','driving'],
  'public/traffic-ext/headlamps.js': ['traffic-led','wet-lamp-streaks','regional-night-lights','webgpu-parity'],
  'public/traffic-ext/sign-wheel.js': ['traffic-led','vehicle-cabin'],
  'public/traffic-ext/far-lamps.js': ['traffic-led','webgpu-parity'],
  'public/app-ext/prop-levels.js': ['prop-levels','station-street-details','street-furniture','street-prop-recovery'],
  'src/props/rooftop-props.js': ['street-prop-recovery','street-furniture','regress-push-props'],
  'src/districts.js': ['landmark-anchors', 'i18n-place-names'],
  'public/data/korea-atlas.json': ['korea-stream', 'sejong-grade', 'bespoke-terraces', 'nationsim-tiles'],
  'scripts/bake-sejong-grade.py': ['sejong-grade'],
  'public/data/korea-overview.bin': ['korea-stream'],
  'public/data/traffic-meta.json': ['traffic-signals', 'traffic-smooth', 'regional-night-lights'],
  'public/data/world-static.json': ['data-contracts', 'landmark-anchors', 'leveled-landmarks', 'nationsim-tiles', 'regional-station-halls-v77', 'project-atlas', 'han-reflections', 'regional-night-lights'],
  'public/data/landmarks-meta.json': ['landmark-anchors', 'hanyang-gate-walk', 'landmark-skyline', 'project-atlas', 'han-reflections'],
  'scripts/paint-palace-grounds.mjs': ['palace-earth', 'palace-woods', 'palace-ponds', 'palace-grounds', 'landmark-anchors'],
  'public/palaces/survey.js': ['survey-models', 'palace-earth'],
  'src/landmarks/palace-detail.js': ['survey-models'],
  'data/palaces/hall-floors.json': ['palace-earth', 'palace-woods', 'palace-ponds'],
  'public/chunks/manifest.json': ['data-contracts', 'terrain-overview-mask', 'regress-playgrounds', 'twin', 'han-reflections', 'tower-driveways'],
  'public/i18n/en.json': ['i18n-names-en', 'i18n-joined-sentences', 'i18n-no-romanised-ui', 'project-atlas', 'who-deck'],
  'public/i18n/keep-ko.json': ['who-deck'], // place names in public/who come from the romaniser (build-who-deck.mjs)
  'public/i18n/i18n.js': ['i18n-names-en', 'i18n-place-names', 'who-deck'],
  'public/journey/city-discovery.js': ['city-discovery', 'journey-visit', 'city-tour', 'regional-pass', 'metro-collector', 'metro-services-ui'],
  'public/journey/regional-pass/relay/rounds.js': ['relay-rounds', 'relay-transfer', 'relay-province-order'],
  'public/journey/regional-pass/relay/round-pairs.js': ['relay-rounds', 'relay-transfer', 'relay-province-order'],
  'scripts/regional-relay/rounds.mjs': ['relay-rounds'],
  'public/journey/regional-pass/relay/sheet.js': ['relay-runtime', 'relay-areas', 'relay-transfer'],
  'public/journey/regional-pass/relay/packs.js': ['relay-runtime', 'relay-data', 'relay-transfer'],
  'public/journey/regional-pass/relay/directory.js': ['relay-data', 'relay-data-rules', 'relay-runtime'],
  'public/journey/regional-pass/relay/areas.js': ['relay-areas'],
  'public/journey/regional-pass/relay/dispatch.js': ['relay-dispatch', 'relay-dispatch-scale'],
  'public/journey/regional-pass/desks/view.js': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'public/journey/regional-pass/desks/register.js': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'public/journey/regional-pass/desks/search.js': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'public/journey/regional-pass/desks/services.js': ['desk-services','desk-services-ui'],
  'public/data/desk-services.json': ['desk-services','desk-services-ui','data-contracts'],
  'scripts/journey/desk-services.mjs': ['desk-services','desk-services-ui'],
  'data/places/desk-services.json': ['desk-services','desk-services-ui'],
  'scripts/regional-services/desk_support.py': ['desk-services','desk-services-ui'],
  'public/data/regional-desks.json': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'scripts/journey/desk-register.mjs': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'data/places/tourism-desks.json': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'scripts/regional-services/desk_services.py': ['regional-desks','regional-desks-ui','desk-services','desk-services-ui'],
  'public/journey/regional-pass/access/sheet.js': ['access-detour','access-near','relay-culture-ui','regional-desks','regional-desks-ui'],
  'public/journey/regional-pass/access/culture.js': ['relay-culture','relay-culture-ui'],
  'public/journey/regional-pass/access/near.js': ['access-near','access-data'],
  'public/journey/regional-pass/access/packs.js': ['access-detour','access-data','access-data-rules'],
  'public/journey/regional-pass/index.js': ['regional-pass', 'city-tour', 'regional-pass-circuit'],
  'public/journey/regional-pass/plan-sheet.js': ['regional-pass-circuit', 'regional-pass-market-itinerary'],
  'public/journey/regional-pass/browse.js': ['regional-pass-planner'],
  'public/journey/regional-pass/catalog.js': ['regional-pass-planner'],
  'public/journey/regional-pass/directions-sheet.js': ['regional-pass-wayfinding'],
  'public/journey/regional-pass/atlas-sheet.js': ['regional-pass-atlas'],
  'public/data/regional-pass/atlas.json': ['regional-pass-atlas'],
  'public/data/regional-pass/market-circuits.json': ['regional-pass-market-routes', 'regional-pass-market-itinerary'],
  'public/data/regional-pass/heritage-trails.json': ['regional-pass-heritage-play', 'regional-pass-heritage-geography'],
  'public/data/regional-pass/heritage-tourism.json': ['regional-pass-heritage-play', 'regional-pass-heritage-geography'],
  'public/data/regional-pass/transit-bus.json': ['regional-pass-transit-routes'],
  'public/data/regional-pass/port-yeosu.json': ['regional-pass-port-islands'],
  'public/journey/regional-pass/bus.js': ['regional-pass', 'regional-pass-bus'],
  'public/journey/regional-pass/ferry.js': ['regional-pass', 'regional-pass-ferry'],
  'public/journey/regional-pass/trails.js': ['regional-pass', 'regional-pass-heritage'],
  'public/journey/regional-pass/tourism.js': ['regional-pass', 'regional-pass-heritage'],
  // 31차: the game date is read by the holiday calendar, so every calendar test imports it. Its own contract and the day consumers.
  'public/lib/game-day.js': ['game-day', 'skip-away', 'market-days', 'korea-nightlife', 'npc-daily-life'],
  'public/contribute/asset-checks.mjs': ['validate-assets'],
  'data/roads/approach-sections.json': ['sadang-overpass','han-bank-clearance','noryang-rail-crossing'],
  // These commands are passed by basename to a child Node process.
  'scripts/lib/near-builder.mjs': ['station-geometry-audits','road-terrain','road-ramps'],
  'scripts/lib/road-tiles.mjs': ['station-geometry-audits','road-terrain','road-ramps'],
  'scripts/grade-road-terrain.mjs': ['road-terrain', 'grade-surface'],
  'scripts/audit-road-terrain.mjs': ['road-terrain'],
  'scripts/audit-ramp-grades.mjs': ['road-ramps'],
  'scripts/audit-expressways.mjs': ['road-ramps'],
  'scripts/fit-seoul-shores.mjs': ['wolyeongji', 'stream-levels', 'road-banks', 'road-terrain'],
  'scripts/audit-road-barriers.mjs': ['road-ramps'],
  'scripts/lib/approach-grade.mjs': ['han-levee','han-bank-clearance','noryang-rail-crossing','road-paint'],
  'scripts/lib/yeouido-floor.mjs': ['river-paths','han-bank-edges','han-levee','yeouido-slopes'],
  'scripts/lib/deck-forks.mjs': ['road-continuity','han-bank-clearance'],
  'scripts/fit-tower-driveways.mjs': ['tower-driveways'],
  'scripts/fit-approach-lanes.mjs': ['sadang-overpass','hd-zebra-clearance','han-bank-clearance','noryang-rail-crossing','han-levee'],
  'scripts/grade-river-lanes.mjs': ['road-paint'],
  'scripts/fit-jongmyo-street.mjs': ['road-paint','hd-traffic','hd-zebra-clearance','traffic-smooth','namdaemun-links'],
  'scripts/fit-crossing-arms.mjs': ['road-paint','hd-zebra-clearance','traffic-smooth'],
  'scripts/fit-median-routes.mjs': ['road-paint','hd-traffic','hd-zebra-clearance','traffic-smooth'],
  'scripts/lib/teheran.mjs': ['road-paint','hd-traffic','hd-zebra-clearance','traffic-smooth'],
  'scripts/lib/yeouinaru.mjs': ['road-paint','hd-traffic','hd-zebra-clearance','traffic-smooth'],
  'data/roads/yeouinaru-lines.json': ['road-paint','hd-traffic','hd-zebra-clearance'],
  'data/roads/teheran-lines.json': ['road-paint','hd-traffic','hd-zebra-clearance'],
  'tests/helpers/teheran.mjs': ['road-paint'],
  'scripts/fit-station-crossings.mjs': ['road-paint','parking-crossings','npc-seoul-crossing'],
  'scripts/build-seoul-crossings.mjs': ['road-paint','parking-crossings','npc-seoul-crossing'],
  'scripts/lib/street-sections.mjs': ['road-paint','hd-traffic','hd-zebra-clearance'],
  'scripts/lib/sajik-sections.mjs': ['road-paint','hd-traffic','hd-zebra-clearance','traffic-smooth'],
  'scripts/lib/guide-revisions.mjs': ['data-contracts','hd-roads','road-paint'],
  'scripts/lib/samgakji-platform.mjs': ['hd-roads','road-paint'],
  'scripts/lib/crossing-outlines.mjs': ['data-contracts','hd-roads','hd-zebra-clearance'],
  'data/roads/donhwamun-lines.json': ['road-paint','hd-traffic','hd-zebra-clearance'],
  'data/roads/saetgang-lines.json': ['road-paint','hd-traffic','hd-zebra-clearance'],
  'scripts/nature/han-arrows.mjs': ['nature-details', 'han-bridges'],
  'scripts/nature/han-bridge.mjs': ['nature-details', 'han-bridges'],
  'scripts/lib/han-river.mjs': ['han-bridges', 'han-bank-clearance'],
  'scripts/lib/world-static.mjs': ['data-contracts', 'landmark-anchors'],
}));

// A few independent packs have a dedicated generator/decoder round trip.
// Unknown packs, shared loaders and atlas changes still need the full map.
const northPacks = new Map(Object.entries({
  'fair-stall': 'north-fair',
  'hamhung-pair': 'north-forecourt',
  'okryu-signal': 'north-signals',
  'park-portrait': 'north-park',
  'shore-fishing': 'north-pier',
  'stop-passengers': 'north-waiting',
  cycles: 'north-cycles',
}));

// Runtime-loaded scripts, baked output and shared entry points have no
// reliable import edge. List the feature's integration tests explicitly.
const owners = [
  [/^(?:public\/winter\/grip\.js|public\/people\/levels\.js)$/, ['frost-grip']],
  [/^(?:public\/winter\/waiting\.js|public\/npc\/regional-crowd\.js)$/, ['frost-waiting']],
  [/^(?:public\/winter\/budget\.js|public\/winter\/field\.js)$/, ['frost-budget']],
  [/^(?:public\/winter\/silt\.js|data\/shaders\/streamer-shaders\/road\.1\.1\.glsl)$/, ['frost-silt']],
  [/^(?:public\/winter\/albedo\.js|src\/main\.js)$/, ['frost-albedo']],
  [/^(?:public\/winter\/quiet\.js|public\/sfx\/street\.js)$/, ['frost-quiet']],
  [/^(?:public\/winter\/corners\.js|public\/winter\/drift\.js)$/, ['frost-corners']],
  [/^(?:public\/winter\/squall\.js|public\/app-ext\/weather\.js)$/, ['frost-squall']],
  [/^(?:public\/winter\/beams\.js|public\/app-ext\/precip\.js)$/, ['frost-beams']],
  [/^(?:public\/winter\/flakes\.js|public\/app-ext\/precip\.js)$/, ['frost-flakes']],
  [/^(?:public\/winter\/taxi\.js|public\/traffic-ext\/regional\.js)$/, ['frost-taxi']],
  [/^(?:public\/winter\/chill\.js|public\/people\/gestures\.js)$/, ['frost-chill']],
  [/^(?:public\/winter\/goods\.js|public\/interact\/city-interact\.js)$/, ['frost-goods']],
  [/^(?:public\/winter\/families\.js|public\/winter\/field\.js)$/, ['frost-families']],
  [/^(?:public\/winter\/help\.js|public\/winter\/field\.js)$/, ['frost-help']],
  [/^(?:public\/winter\/phone\.js|public\/winter\/slips\.js)$/, ['frost-phone']],
  [/^(?:public\/winter\/threshold\.js|public\/interact\/city-interact\.js)$/, ['frost-threshold']],
  [/^(?:public\/winter\/coat\.js|public\/winter\/field\.js)$/, ['frost-coat']],
  [/^(?:public\/winter\/awning\.js|public\/winter\/field\.js)$/, ['frost-awning']],
  [/^(?:public\/winter\/pipes\.js|public\/winter\/field\.js)$/, ['frost-pipes']],
  [/^(?:public\/winter\/fabric\.js|public\/app-ext\/snow-cover\.js)$/, ['frost-fabric']],
  [/^(?:public\/winter\/heated\.js|public\/winter\/field\.js)$/, ['frost-heated']],
  [/^(?:public\/winter\/inlets\.js|data\/shaders\/streamer-shaders\/road\.1\.1\.glsl)$/, ['frost-inlets']],
  [/^(?:public\/winter\/verge\.js|data\/shaders\/streamer-shaders\/road\.1\.1\.glsl)$/, ['frost-verge']],
  [/^(?:public\/winter\/eaves\.js|public\/winter\/icicles\.js)$/, ['frost-eaves']],
  [/^(?:public\/winter\/mats\.js|public\/winter\/field\.js)$/, ['frost-mats']],
  [/^(?:public\/winter\/stops\.js|public\/winter\/field\.js)$/, ['frost-stops']],
  [/^(?:public\/winter\/estates\.js|public\/props-ext\/estate-gates\.js)$/, ['frost-estates']],
  [/^(?:public\/winter\/shops\.js|public\/winter\/field\.js)$/, ['frost-shops']],
  [/^(?:public\/winter\/ev-heat\.js|public\/app-ext\/fleet\.js)$/, ['frost-ev-heat']],
  [/^(?:public\/winter\/wash\.js|public\/winter\/field\.js)$/, ['frost-wash']],
  [/^(?:public\/winter\/demister\.js|public\/winter\/field\.js)$/, ['frost-demister']],
  [/^(?:public\/winter\/vapour\.js|public\/traffic-ext\/exhaust\.js)$/, ['frost-vapour']],
  [/^(?:public\/winter\/splash\.js|public\/winter\/field\.js)$/, ['frost-splash']],
  [/^(?:public\/winter\/arches\.js|public\/winter\/field\.js)$/, ['frost-arches']],
  [/^(?:public\/winter\/ice-abs\.js|public\/app-ext\/fleet-drive\.js)$/, ['frost-ice-abs']],
  [/^(?:public\/winter\/chains\.js|public\/winter\/field\.js)$/, ['frost-chains']],
  [/^(?:public\/winter\/tyres\.js|public\/winter\/field\.js)$/, ['frost-tyres']],
  [/^(?:public\/winter\/pavement\.js|src\/streamer\.js)$/, ['frost-pavement']],
  [/^(?:public\/winter\/touch\.js|public\/mobile\/mobile\.js)$/, ['frost-touch']],
  [/^(?:public\/winter\/rut-cache\.js|public\/winter\/compression\.js)$/, ['frost-rut-cache']],
  [/^(?:public\/winter\/shelter\.js|public\/winter\/field\.js)$/, ['frost-shelter']],
  [/^(?:public\/winter\/warning\.js|public\/app-ext\/fleet\.js)$/, ['frost-warning']],
  [/^(?:public\/winter\/freeze\.js|public\/winter\/thaw\.js)$/, ['frost-freeze']],
  [/^(?:public\/winter\/clock\.js|public\/winter\/thaw\.js)$/, ['frost-clock']],
  [/^(?:public\/winter\/snow-rescue\.js|public\/winter\/field\.js)$/, ['winter-snow-rescue']],
  [/^(?:public\/winter\/bus-delays\.js|public\/winter\/field\.js)$/, ['winter-bus-delays']],
  [/^(?:public\/winter\/snowballs\.js|public\/winter\/field\.js)$/, ['winter-snowballs']],
  [/^(?:public\/winter\/salt\.js|public\/winter\/field\.js)$/, ['winter-salt']],
  [/^(?:public\/winter\/brush\.js|public\/winter\/field\.js)$/, ['winter-brush']],
  [/^(?:public\/winter\/roof-slide\.js|public\/winter\/field\.js)$/, ['winter-roof-slide']],
  [/^(?:public\/winter\/doorsteps\.js|public\/winter\/field\.js)$/, ['winter-doorsteps']],
  [/^(?:public\/winter\/icicles\.js|public\/winter\/field\.js)$/, ['winter-icicles']],
  [/^(?:public\/winter\/branches\.js|public\/winter\/field\.js)$/, ['winter-branches']],
  [/^(?:public\/winter\/drift\.js|public\/winter\/field\.js)$/, ['winter-drift']],
  [/^(?:public\/winter\/banks\.js|public\/winter\/field\.js)$/, ['winter-banks']],
  [/^(?:public\/winter\/slips\.js|public\/winter\/field\.js)$/, ['winter-slips']],
  [/^(?:public\/winter\/defrost\.js|public\/winter\/field\.js)$/, ['winter-defrost']],
  [/^(?:public\/winter\/wipers\.js|public\/winter\/field\.js)$/, ['winter-wipers']],
  [/^(?:public\/winter\/depth\.js|public\/winter\/field\.js)$/, ['winter-depth']],
  [/^(?:public\/winter\/thaw\.js|public\/winter\/field\.js)$/, ['winter-thaw']],
  [/^(?:public\/winter\/compression\.js|public\/winter\/field\.js)$/, ['winter-compression']],
  [/^(?:public\/winter\/surface\.js|public\/(?:winter\/field|app-ext\/(?:vehicle-fx|snow-tracks)|sfx\/(?:street|sfx))\.js)$/, ['winter-contact']],
  [/^public\/(?:god\/(?:miracle(?:-view)?|prayer|after-wish|god)\.js|life\/life(?:-ui)?\.js|home\/home\.js|interact\/city-interact\.js|data\/god\/prayers\.json)$/, ['citizen-miracles']],
  [/^scripts\/atlas-poi(?:-quality)?\/|^public\/data\/kr-dong-points\.json$/, ['atlas-poi-quality']],
  [/^public\/data\/atlas-poi\/|^public\/ui\/atlas-sheets\.js$/, ['atlas-poi-data']],
  [/^scripts\/atlas-poi\//, ['atlas-poi-source', 'atlas-poi-data']],
  [/^public\/ui\/(?:atlas-local|regional-labels)\.js$/, ['atlas-local', 'atlas-poi-data']],
  [/^public\/app-ext\/regional-atlas\.js$|^src\/regional-worker\.js$/, ['atlas-runtime', 'atlas-runtime-worker', 'regional-atlas']],
  [/^scripts\/atlas-audit(?:\/|\.mjs$)/, ['atlas-audit', 'atlas-poi-data']],
  // The coast worker loads the models through assemble.js, beyond the direct imports of coast-live.
  [/^public\/(?:props-ext\/(?:site-kit|busan-places|east-places|east-beaches)|nature\/lake-woods)\.js$/, ['east-beaches']],
  [/^public\/app-ext\/(?:coast-pines|shore-edits|korea-stream)\.js$/, ['coast-pines']],
  [/^public\/coast\/[^/]+\.js$/, ['coast-live']],
  // side-roads.json and turn-links.json are built from the roads in the chunks. PR 744 moved a road and left them old.
  [/^public\/(?:chunks\/(?:c_[-\d_]+\.bin|manifest\.json)$|data\/(?:road-links|side-roads|turn-links|tunnel-roads)\.json$)/, ['traffic-smooth', 'traffic-glide']],
  // Alleys as roads for cars, ambulances and patrol cars.
  [/^public\/traffic-ext\/(?:alleys|dispatch|pursuit)\.js$|^tests\/helpers\/real-traffic\.mjs$/, ['alleys']],
  // 어귀에서 적색에 우회전하는 차의 오류 하나가 교통 전체를 멈추지 않는다
  [/^(?:public\/traffic-ext\/alleys|src\/traffic\/index)\.js$|^tests\/helpers\/real-traffic\.mjs$/, ['alley-red-turn']],
  // 실려 가는 동안 몸과 카메라가 헬기보다 한 프레임 늦지 않다
  [/^public\/life\/carried\.js$/, ['carried-smooth']],
  [/^public\/traffic-ext\/alleys\.js$/, ['autopilot-drive']],
  // The baked station paint keeps a signature of the roads in each chunk.
  [/^public\/(?:chunks\/c_[-\d_]+\.bin|structs\/station-paint\.js)$/, ['road-paint']],
  // Counts the road mesh of these two chunks. A house at the edge of an alley changes it.
  [/^public\/chunks\/c_-[12]_2\.bin$/, ['seoul-station']],
  // JSON.stringify turns -0 into 0, and these three count the -0 values.
  [/^public\/data\/landmarks-meta\.json$/, ['seoul-unesco-changdeokgung', 'seoul-unesco-jongmyo', 'seoul-unesco-royal-tombs']],
  [/^(?:data\/shaders\/traffic-meta\/|public\/data\/traffic-meta\.json$)/, ['regional-share-cars', 'share-stripe-sides']],
  // The module test lists every import between these files, so a new one must run it.
  [/^public\/app-ext\/(?:[^/]+|regional(?:-transit)?\/.+)\.js$/, ['app-ext-modules']],
  [/^public\/(?:app-ext\/search|i18n\/i18n)\.js$/, ['regional-close-release.test']],
  [/^public\/data\/nature-search\/[^/]+\.json$/, ['nature-district-terms']],
  // Which houses open as shops decides whether a modelled building gets a second front.
  // The list is made from every chunk and its shops. PR 1092 pruned shops without it, and main failed for an hour.
  [/^(?:public\/chunks\/(?:[cs]_|manifest\.json$)|public\/data\/(?:landmarks-meta|world-static)\.json$|src\/station-spans\.js$)/, ['real-shops']],
  [/^(?:public\/chunks\/(?:c_|manifest\.json$)|public\/structs\/annexes\.js$|(?:data|scripts)\/(?:bake-)?(?:annexes|real-shops)\.(?:json|mjs)$)/, ['annexes']],
  [/^(?:data\/real-shops\.json|scripts\/bake-real-shops\.mjs)$/, ['real-shops', 'seoullo-walks', 'sowol', 'seoul-city-tower', 'west-facade-clearance']],
  [/^(?:(?:data|scripts)\/myeongdong\/|scripts\/jongno\/heights\.mjs$|public\/chunks\/c_[01]_[01]\.bin$|public\/data\/(?:building-colors|storefronts\/myeongdong)\.json$)/, ['myeongdong-walls', 'storefronts']],
  // Walls of real buildings: the registry, the pattern code in the worker data, the shader and the relief share one table.
  [/^(?:data\/real-walls\.json|scripts\/add-real-walls\.mjs|public\/data\/building-colors\.json|public\/props-ext\/facade-relief\.js|src\/worker-init-data\.js|data\/shaders\/streamer-shaders\/)/, ['real-walls', 'facade-relief']],
  // Redevelopment zones of Seoul under construction: their list, what was cleared there and what the bake puts there.
  [/^(?:data\/seoul-sites\/|scripts\/(?:(?:clear-building-sites|bake-seoul-sites|paint-yards-seoul|bake-grounds-construction)|lib\/(?:seoul-sites|clear-houses))\.mjs|scripts\/lib\/seoul-new-estates\.json|public\/(?:grounds\/construction\/|data\/grounds\/seoulsites_|lib\/park-range\.js|chunks\/(?:c_|height_)))/, ['seoul-sites']],
  // New apartment estates: their registry, the columns in shader and relief, their roofs, and the towers they stand for.
  [/^(?:data\/new-estate-walls\.json|scripts\/add-estate-walls\.mjs|scripts\/lib\/regional-new-estates\.json|public\/chunks\/c_|public\/data\/building-colors\.json|public\/props-ext\/facade-relief\.js|public\/structs\/roof-gear\.js|src\/worker-init-data\.js|data\/shaders\/streamer-shaders\/)/, ['estate-walls']],
  [/^(?:public\/(?:structs\/house-types|props-ext\/facade-relief)\.js|src\/chunk-worker\.js|data\/shaders\/streamer-shaders\/wall\.[01]\.1\.glsl)$/, ['house-types', 'facade-relief', 'estate-walls']],
  [/^(?:data\/(?:new-estate-walls|estate-gate-looks)\.json|scripts\/add-estate-gates\.mjs|scripts\/lib\/regional-new-estates\.json|public\/chunks\/(?:c_|manifest)|public\/data\/(?:estate-gates|building-colors)\.json|public\/props-ext\/(?:estate-gates|sign-extras)\.js)/, ['estate-gates']],
  // 한강공원 나들목 통로: 지도 선, 도로 구조물, 땅 높이, 입구를 막던 작은 지붕
  [/^(?:scripts\/(?:(?:add|pick)-park-passages|hide-passage-buildings|refit-underpasses|lib\/han-ground)\.mjs|data\/(?:hangang\/park-passages|roads\/park-passage-links)\.json|public\/data\/road-structures\.bin|public\/structs\/road-structs\.js)$/, ['park-passages', 'road-structures', 'river-paths']],
  [/^(?:scripts\/(?:(?:add|fetch)-river-paths|clear-path-edges|ease-cycle-climbs|level-false-mounds|mark-korea-river-paths|paint-stream-terraces|lib\/(?:river-water|survey-patches))\.mjs|data\/roads\/(?:river-paths|river-paths-more|park-cycleways)\.json|data\/hangang\/han-path-ground\.json|public\/korea\/r_(?:-[1-3]|[0-2])_(?:-[12]|[01])\.bin|public\/chunks\/(?:c_|height_|manifest)|public\/structs\/road-paint\.js|src\/streamer\.js)/, ['river-paths']],
  [/^(?:scripts\/add-estate-(?:paths|gates)\.mjs|public\/chunks\/(?:c_|manifest)|public\/data\/(?:estate-gates|building-colors)\.json|public\/props-ext\/estate-gates\.js|public\/structs\/road-(?:paint|structs)\.js)/, ['estate-paths']],
  // How long a graphics driver on Windows builds the largest shaders.
  [/^(?:data\/shaders\/|scripts\/patches\/car-cabin\.mjs|public\/props-ext\/(?:hardware-shops|laundries|workshop-fronts)\.js)/, ['shader-build-size']],
  [/^(?:(?:data|scripts)\/sanbon\/|public\/data\/storefronts\/sanbon-rodeo\.json$)/, ['sanbon-fronts', 'regional-streets', 'storefronts']],
  // Ordinary buildings round Pangyo Station: the building tile, their walls and the lots without stalls.
  [/^(?:data\/pangyo-lots\.json|scripts\/pangyo-lots\.mjs|scripts\/patch-korea-buildings-overture\.mjs|public\/korea\/m_0_1\.bin|public\/data\/building-colors\.json|public\/props\/(?:pangyo-lots-data|block-yards)\.js)$/, ['pangyo-lots']],
  [/^(?:(?:data|scripts)\/streets\/|public\/data\/(?:street-walls|storefronts)\/|public\/props-ext\/(?:street-areas(?:-list)?|storefronts)\.js$|src\/worker-init-data\.js$)/, ['streets', 'storefronts', 'storefront-hours', 'data-contracts']],
  [/^(?:(?:data|scripts)\/moran\/|public\/data\/storefronts\/moran-food\.json$)/, ['moran-fronts', 'regional-streets', 'storefronts']],
  [/^(?:(?:data|scripts)\/pyeongchon\/|public\/data\/storefronts\/pyeongchon-hagwon\.json$)/, ['pyeongchon-fronts', 'regional-streets', 'storefronts']],
  [/^(?:data\/dongseongno\/|scripts\/(?:dongseongno|regional-streets)\/|scripts\/patch-korea-buildings-overture\.mjs|public\/korea\/m_8_11\.bin)/, ['dongseongno-heights', 'regional-streets', 'storefronts']],
  [/^scripts\/(?:merge-main|generated-files|lib\/json-merge)\.mjs$/, ['json-merge', 'merge-train', 'project-atlas', 'phone-ai-oracle']],
  // The outside terrain cuts lakes with islands with a copy of three's own file.
  [/^(?:public\/app-ext\/earcut\.js|src\/korea-stream-deps\.js|package-lock\.json)$/, ['earcut-copy', 'korea-stream', 'app-ext-modules']],
  [/^(?:index\.html|scripts\/vite-public-modules\.mjs)$/, ['module-versions', 'server-faults']],
  // Copies on the player's device and the content keys they are checked against.
  [/^(?:public\/(?:sw|lib\/keep-files)\.js|scripts\/(?:content-keys|vite-public-modules|pack-chunks-v2)\.mjs|src\/chunk-format\.js)$/, ['keep-files', 'module-versions']],
  [/^(?:public\/models\/[^/]+\.glb|public\/data\/(?:prop-levels|rooftop-props-meta)\.json|scripts\/prop-levels\.mjs)$/, ['prop-levels']],
  [/^(?:scripts\/shaders\.mjs|public\/data\/(?:streamer-shaders|traffic-meta)\.json)$/, ['shader-sources']],
  [/^(?:src\/road-snow\.js|public\/traffic-ext\/(?:snow-truck|night-services)\.js|data\/shaders\/streamer-shaders\/road\.[01]\.1\.glsl)$/, ['snow-plough', 'snow-view', 'road-grip', 'seoul-road-services']],
  [/^data\/shaders\/streamer-shaders\/road\.[\d.]+\.glsl$/, ['kerb-line', 'wet-day-road']],
  [/^(?:src\/snow-(?:crew|banks)\.js|public\/people\/snow-worker\.js|data\/shaders\/streamer-shaders\/road\.[01]\.1\.glsl)$/, ['snow-crew']],
  [/^data\/shaders\/streamer-shaders\/(?:terrain\.[01]|road\.[01]\.1)\.glsl$/, ['trodden-snow']],
  [/^(?:public\/data\/(?:seoul-community-props|rooftop-props-meta)\.json|scripts\/(?:(?:gen|place)-small-fittings|bake-props|lib\/(?:small-fittings|fittings-mesh|near-world))\.mjs)$/, ['small-fittings']],
  [/^public\/(?:online\/(?:univ-online|seated|aircrew)|airports\/(?:seats|service|flight-view))\.js$/, ['online-avatar']],
  [/^public\/airports\//, ['domestic-airports', 'airport-hubs', 'aircraft-models', 'search']],
  [/^public\/props-ext\/station-halls\.(?:js|json)$/, ['station-hall-recovery', 'regional-station-halls-ground', 'regional-station-halls']],
  [/^public\/props\/(?:block-yards|hanok-lanes|ktx-forecourts|open-lamps|sea-walls|shop-fronts|station-plazas|station-skins|town-fronts)\.js$/, ['street-prop-stream']],
  [/^public\/(?:props\/(?:gyeongju-sites(?:-data)?|hanok-signs|tumuli-look|heritage-sites|heritage-data)|props-ext\/plaza-season)\.js$/, ['gyeongju-sites', 'regional-gyeongju-heritage']],
  [/^scripts\/(?:gen-bulguksa-court|lib\/bulguksa-terrace)\.mjs$/, ['bulguksa-court']],
  [/^public\/props-ext\/(?:jeonju-streets|sharosu-gil|red-road)\.js$/, ['jeonju-streets']],
  [/^public\/(?:npc\/hanok-wardrobe\.js|people\/walkers\.js)$/, ['hanok-wardrobe']],
  [/^(?:scripts\/bukchon\/|data\/palaces\/jeonju\/|public\/models\/heroes\/(?:palace-kr-hanok-jeonju-\d+\.glb|tex\/jeonju-))/, ['jeonju-hanok-houses', 'regional-hanok-hero-ridges', 'regional-hanok-lanes-jeonju']],
  [/^(?:public\/props\/hanok-lanes\.js|src\/(?:landmarks\/index|street-props-bundle)\.js|tests\/helpers\/packed-hanok\.mjs|scripts\/pack-chunks-v2\.mjs)$/, ['regional-hanok-lanes-jeonju', 'regional-gyeongju-heritage']],
  [/^(?:(?:src\/props|public\/app-ext)\/guide-signs|public\/props-ext\/(?:station-halls|sign-extras))\.js$/, ['regional-station-halls-v77', 'props-ext-three-ns']],
  [/^(?:src\/(?:autofly|streamer|han-geo)\.js|public\/data\/han-river\.json)$/, ['flight-contacts']],
  [/^(?:src\/autofly|public\/(?:app-ext\/(?:flight-feel|flight-fx|suit-view|rush-blur|vehicle-fx)|sfx\/sfx-core))\.js$/, ['flight-feel', 'kr-flight-space-stability']],
  [/^(?:src\/webgpu\/[\w-]+\.js|tests\/webgpu\/palace\.html|public\/lib\/picture-stream\.js)$/, ['webgpu-palace']],
  [/^(?:src\/webgpu\/|tests\/webgpu\/people\.html$|public\/people\/(?:materials|batch|ground|art|pictures|squeeze|levels|switch|crowd)\.js$)/, ['webgpu-people']],
  [/^src\/streamer\.js$/, ['webgpu-far-city']],
  [/^(?:src\/webgpu\/ports\/facade-glsl(?:-parse)?|public\/countryside\/paddy\/plants)\.js$/, ['webgpu-varying-functions']],
  [/^(?:src\/han-geo\.js|public\/data\/han-river\.json)$/, ['han-bridges','han-rail-continuity']],
  [/^(?:scripts\/fit-hajung\.mjs|public\/(?:structs\/(?:road-structs|seogang-walk)\.js|chunks\/(?:c_(?:-10_[567]|-9_[45])|height_-5_[23])\.bin)|src\/(?:han-geo|chunk-worker)\.js)$/, ['seogang-deck']],
  [/^public\/people\/(?:materials|batch|ground)\.js$/, ['webgpu-parity']],
  [/^(?:src\/webgpu\/|tests\/webgpu\/|scripts\/(?:vite-webgpu|webgpu-page)\.mjs$|vite\.webgpu\.config\.js$)/, ['webgpu-parity', 'webgpu-cull', 'webgpu-pipeline', 'webgpu-guard', 'webgpu-street-glass', 'webgpu-hooks', 'webgpu-pictures', 'webgpu-shader-room', 'webgpu-shelf', 'webgpu-webkit', 'webgpu-memory', 'webgpu-pace', 'webgpu-air', 'webgpu-far-city']],
  [/^(?:src\/(?:sign-glyphs|window-interior)|public\/(?:people\/dogs|props-ext\/(?:facade-relief|office-rooms)|lib\/(?:fresh-sheet|strip-upload)))\.js$/, ['webgpu-hooks']],
  [/^public\/(?:lib\/come-back|app-ext\/speed-card)\.js$/, ['webgpu-guard']],
  [/^(?:src\/webgpu\/(?:ports|renderer)|public\/props-ext\/street-trees)\.js$/, ['webgpu-tree-shadow']],
  // Nothing may load the page again in play. The list of places is checked on every PR (test:oss), the browser part here.
  [/^(?:index\.html|src\/webgpu\/guard\.js|public\/(?:lib\/(?:lite|graphics-choice)|app-ext\/speed-card)\.js)$/, ['no-reload']],
  [/^(?:src\/webgpu\/(?:effects\/weather|light\/motion|pipeline|renderer|three)\.js|public\/app-ext\/precip\.js|tests\/webgpu\/pipeline\.html)$/, ['webgpu-weather']],
  [/^(?:src\/webgpu\/(?:light\/|pipeline\.js|renderer\.js|three\.js)|tests\/webgpu\/lamps\.html$|scripts\/vite-webgpu\.mjs$)/, ['webgpu-lamps']],
  [/^(?:src\/webgpu\/(?:light\/(?:cloud-shade|city-lights)|pipeline)|public\/app-ext\/(?:cloud-shade|far-shadow))\.js$/, ['webgpu-cloud-shade', 'cloud-shade']],
  [/^public\/app-ext\/(?:deck-shade|far-shadow|still-shadow|street-glow)\.js$/, ['far-shadow', 'street-glow', 'still-shadow']],
  [/^public\/app-ext\/(?:street-glow|far-shadow|still-shadow)\.js$/, ['street-glow', 'far-shadow', 'still-shadow']],
  // The hills of Seoul are raised once. A lot that is lowered or moved on their slopes must leave the step done.
  [/^(?:scripts\/restore-hills\.mjs|data\/hills\/[\w-]+\.json|public\/chunks\/(?:(?:height|c)_-?\d+_-?\d+|terrain_overview)\.bin)$/, ['restore-hills']],
  // Any terrain tile can lift a stream bank above a road. The table is made again before the tests (lib/bank-heights-fresh.mjs).
  [/^(?:scripts\/(?:build-bank-heights|lib\/(?:bank-heights-fresh|displayed-ground))\.mjs|public\/(?:structs\/(?:pavement|bank-heights)\.js|chunks\/height_-?\d+_-?\d+\.bin|data\/han-river\.json))$/, ['road-banks', 'bank-heights']],
  [/^(?:src\/chunk-worker\.js|public\/structs\/(?:pavement|bank-paths|road-structs)\.js|public\/data\/han-river\.json)$/, ['bank-paths']],
  [/^(?:scripts\/resnap-street-props\.mjs|public\/models\/heroes\/[\w-]+-street\.glb)$/, ['street-props-ground']],
  [/^public\/structs\/road-structs\.js$/, ['worker-tree-clearance']],
  [/^(?:src\/(?:streamer|chunk-worker|worker-init-data)\.js|public\/data\/landmark-tree-clear\.json)$/, ['worker-tree-clear']],
  [/^(?:src\/chunk-worker|public\/structs\/(?:road-structs|roof-gear))\.js$/, ['hoehyeon-entrances', 'roof-life', 'regional-hanok-ridge']],
  [/^(?:src\/chunk-worker|public\/structs\/(?:road-structs|sidewalk-corners|pavement))\.js$/, ['stream-bank-walks']],
  [/^(?:src\/chunk-worker|public\/structs\/sidewalk-corners)\.js$/, ['street-mouth-tone']],
  [/^(?:src\/chunk-worker\.js|public\/(?:structs\/(?:road-structs|sidewalk-corners|zebra-apart)\.js|traffic-ext\/hd-paint\.js|chunks\/c_(?:0_19|16_-21)\.bin))$/, ['zebra-apart']],
  [/^(?:src\/chunk-worker\.js|public\/(?:structs\/(?:road-structs|sidewalk-corners)\.js|props-ext\/market-lanes\.js|chunks\/c_(?:-13_2|-2_-4|-3_-1)\.bin)|scripts\/pave-market-lanes\.mjs)$/, ['market-floors']],
  [/^public\/(?:economy\/(?:econ-core|economy|recovery)\.js|data\/economy\/national\.json)$/, ['economy-recovery']],
  [/^(?:src\/chunk-worker\.js|public\/(?:structs\/(?:road-structs|aewoljeong|wolyeongji)\.js|chunks\/(?:c_11_-13|height_5_-7)\.bin))$/, ['aewoljeong']],
  [/^public\/npc\/(?:notice-player|npc)\.js$/, ['notice-player']],
  [/^public\/npc\/ambient-crowd\.js$/, ['korea-crowd-time', 'far-crowd-height', 'far-crowd-apart']],
  [/^public\/npc\/(?:npc|ambient-crowd)\.js$/, ['far-crowd-plaza-ground']],
  [/^public\/npc\/(?:ambient-crowd|ambient-events|street-events)\.js$/, ['ambient-events']],
  [/^public\/npc\/ambient-events\.js$/, ['ambient-crowd']],
  [/^public\/people\/walkers\.js$/, ['rain-umbrella-walks']],
  [/^public\/(?:app-ext\/block-(?:draw|parts)|lib\/(?:tex-pack|picture-release))\.js$|^src\/(?:surface-highlights|street-surfaces)\.js$/, ['block-draw', 'block-draw-work', 'block-parts']],
  [/^(?:public\/app-ext\/campus-draw\.js|src\/horizon\.js|scripts\/gen-kaist-campus\.mjs|public\/data\/(?:landmarks-meta|world-static|korea-atlas)\.json)$|kaist-campus/, ['kaist-campus']],
  [/^(?:public\/app-ext\/campus-draw\.js|src\/landmarks\/night\.js|scripts\/gen-(?:kaist-campus|daejeon-districts)\.mjs|public\/data\/(?:landmarks-meta|world-static)\.json)$|daejeon-district/, ['daejeon-districts']],
  [/campus-ground|^src\/(?:lot-grid|landmarks\/groves)\.js$|^public\/app-ext\/lot-lay\.js$|^public\/data\/korea-atlas\.json$/, ['campus-ground', 'lot-grid']],
  [/^public\/app-ext\/(?:beach-ground|korea-stream)\.js$/, ['beach-ground']],
  [/^src\/landmarks\/(?:groves|index)\.js$/, ['grove-ground']],
  [/^public\/campus\/|gen-kaist-(?:rooms|campus)|^src\/(?:walking|hall)\.js$|kaist-(?:rooms|campus)/, ['kaist-rooms']],
  [/^public\/campus\/yard|gen-kaist-yard|kaist-yard|^src\/walking\.js$|campus-draw/, ['kaist-yard']],
  [/^(?:public\/(?:app-ext\/(?:campus-ground|korea-stream)\.js|data\/campus-ground-)|src\/landmarks\/groves\.js|tools\/pc\/(?:tile|world\/terrain)\.mjs)/, ['pc-campus']],
  [/^public\/(?:app-ext\/(?:snow-tracks|weather|fleet)|people\/street|traffic-ext\/sign-wheel)\.js$/, ['snow-tracks']],
  [/^(?:public\/(?:app-ext\/(?:car|block)-draw|traffic-ext\/(?:sign-wheel|car-cabin))\.js|src\/fleet\/exterior\.js)$/, ['car-draw']],
  // Game code and models that change what gets drawn in the sampled scenes.
  [/^(?:src\/(?!webgpu\/|.*(?:audio|sound|i18n))|public\/(?:app-ext|props|props-ext|npc|people|lib)\/(?!north-|pyongyang)|public\/(?:landmarks|palaces|models)\/|public\/data\/(?:landmarks-meta|world-static)\.json$|tests\/helpers\/scene-triangles\.mjs$|data\/shaders\/|scripts\/vite-three-lean\.mjs$)/, ['scene-cost']],
  // Whatever may keep numbers, shapes or canvases after the player has left a place.
  [/^(?:src\/(?!webgpu\/|.*(?:audio|sound|i18n))|public\/(?:app-ext|props|props-ext|traffic-ext|npc|people|lib|nav|metro)\/(?!north-|pyongyang).*\.js$|scripts\/vite-three-lean\.mjs$)/, ['memory-growth']],
  // Whatever may leave buffers for the browser's clean up while tiles stream past in a flight, the north included.
  [/^(?:src\/(?!webgpu\/|.*(?:audio|sound|i18n))|public\/(?:app-ext|props|props-ext|traffic-ext|nature|lib)\/.*\.js$|scripts\/vite-three-lean\.mjs$)/, ['flight-waste']],
  [/^(?:public\/traffic-ext\/autopilot|src\/traffic\/road-names)\.js$/, ['flat-index']],
  [/^public\/npc\/(?:npc|npc-places|instance-uploads|ambient-crowd)\.js$/, ['npc-seoul-crossing', 'crowd-idle', 'crowd-grip', 'ambient-crowd']],
  [/^public\/interact\/(?:street-cleaners|loose|city-interact)\.js$/, ['street-cleaners']],
  [/^public\/interact\/bins\.js$/, ['loose-things', 'street-scenes', 'street-bins']],
  [/^(?:public\/data\/seoul-street-bins\.json|scripts\/build-seoul-street-bins\.py)$/, ['street-bins']],
  [/^public\/npc\/purchase\.js$/, ['purchase', 'street-scenes']],
  [/^public\/npc\/(?:street-scenes|npc|gait)\.js$|^public\/people\/(?:habits|gestures)\.js$/, ['street-scenes']],
  [/^tests\/helpers\/crowd-budget\.mjs$/, ['crowd-budget-gate']],
  [/^public\/data\/parking\/p_-?\d+_-?\d+\.bin$/, ['parking-crossings']],
  // Inputs read indirectly by generators, or assembled from tile coordinates.
  [twinTables, ['twin']],
  [/^research\/kit\/baselines\/rule\/results\.json$/, ['twin']],
  [/^(?:scripts\/patch-landmark-podiums\.mjs|public\/(?:chunks\/(?:hlod\.bin|manifest\.json)|data\/(?:tower-names|quests-catalog|arch-map\/index)\.json))$/, ['landmark-podiums']],
  // Terrain, road and building steps move the ground under props that were baked before them.
  [/^(?:public\/(?:chunks\/(?:(?:height|c)_-?\d+_-?\d+\.bin|terrain_overview\.bin|bake(?:_-?\d+_-?\d+)?\.json)|props\/seoul-churches\.js)|scripts\/(?:resnap-baked-ground|lib\/(?:baked-feet|bay-fittings|prop-surface))\.mjs)$/, ['baked-ground']],
  [/^(?:public\/chunks\/(?:c_-?\d+_-?\d+\.bin|bake(?:_-?\d+_-?\d+)?\.json)|scripts\/(?:trim-glued-fronts|lib\/front-fit)\.mjs)$/, ['glued-fronts']],
  // Promoted props read roads, buildings and ground under each footprint via the manifest.
  [/^(?:public\/(?:traffic-ext|props|props-ext|interact|sites|sights)\/.+\.js|src\/three-ns\.js)$/, ['lazy-three-ns-symbols']],
  [/^public\/chunks\/c_-?\d+_-?\d+\.bin$/, ['regress-playgrounds', 'twin', 'promote-local-assets', 'tower-driveways', 'alley-parking', 'guide-masts']],
  [/^public\/chunks\/height_-?\d+_-?\d+\.bin$/, ['regress-playgrounds', 'han-reflections', 'promote-local-assets']],
  // Both forecourt packs sit on the edge of the regional road polygons.
  // Moving a road or building can bury a pump without touching a fuel file.
  [/^(?:public\/korea\/[rm]_-?\d+_-?\d+\.bin|scripts\/bake-fuel-stations\.mjs)$/, ['fuel-stations', 'regional-osm-fuel-ev', 'regional-fuel-rail']],
  [/^scripts\/bake-regional-osm-fuel\.mjs$/, ['regional-osm-fuel-ev', 'regional-fuel-rail']],
  [/^public\/korea\/rw_-?\d+_-?\d+\.json$/, ['regional-fuel-rail']],
  // Surveyed arrows and lines outside Seoul, and the yellow kerb bits they put on a road.
  [/^(?:public\/(?:data\/road-marks\/.+|traffic-ext\/(?:road-marks\/.+|hd-roads|lane-arrows)\.js)|scripts\/(?:build-regional-marks|lib\/regional-marks\/.+)\.mjs)$/, ['regional-road-marks', 'regional-marks-bake']],
  [/^(?:public\/(?:traffic-ext\/(?:road-marks\/.+|hd-paint)|structs\/(?:road-structs|pavement))\.js|data\/shaders\/streamer-shaders\/(?:misc\.gl\.5|road\.1\.1)\.glsl)$/, ['regional-marks-paint', 'kerb-line']],
  // The roads outside Seoul themselves, on the lanes of the survey.
  [/^(?:public\/korea\/(?:r|xw)_-?\d+_-?\d+\.bin|scripts\/(?:fit-regional-lanes|lib\/road-fit\/.+)\.mjs)$/, ['regional-road-fit']],
  // Surveyed decks outside Seoul follow the same roads.
  [/^(?:public\/(?:data\/regional-decks\/.+|structs\/(?:deck-survey\/.+|road-structs)\.js|korea\/r_-?\d+_-?\d+\.bin)|scripts\/(?:build-regional-decks|lib\/regional-decks\/.+)\.mjs)$/, ['regional-decks', 'deck-level']],
  // Railway tunnels outside Seoul join the ends of these tracks. Trees keep off both.
  [/^(?:public\/(?:data\/rail-tunnels\.bin|structs\/(?:rail-bores\/.+|tunnels)\.js|props-ext\/(?:railways|trains)\.js|korea\/rw_-?\d+_-?\d+\.json)|scripts\/(?:build-rail-tunnels|lib\/(?:bore-axis|rail-tunnels\/.+))\.mjs|data\/ngii\/tunnels-n3a-a0110020\.geojson\.gz|data\/transit\/korea-rail-tracks\.json)$/, ['rail-tunnels', 'rail-bores', 'rail-bore-long', 'rail-bore-trains', 'trackside']],
  [/^public\/structs\/trackside\/.+\.js$/, ['trackside']],
  [/^(?:public\/(?:props-ext\/(?:galwol|railways|rail-viaduct|station-house)\.js|props\/street-poles\.js|structs\/rail-bank\/layer\.js|chunks\/c_-2_[45]\.bin|rail\/s_-1_0\.json)|scripts\/fit-galwol\.mjs)$/, ['galwol']],
  [/^(?:public\/(?:rail\/s_-[12]_(?:-1|[0-3])\.json|korea\/rw_-1_(?:-1|0)\.json|data\/railways\.json)|scripts\/(?:build-(?:korea-)?railways|lib\/rail-proposal|omit-planned-rail)\.mjs)$/, ['rail-proposal']],
  // Banks under these tracks stay down where a road meets them.
  [/^(?:public\/(?:data\/rail-crossings\.bin|structs\/(?:rail-bank|rail-bores)\/.+\.js|props-ext\/railways\.js)|scripts\/(?:build-rail-crossings|lib\/rail-bank\/.+)\.mjs)$/, ['rail-bank', 'regional-trains', 'regional-track-bed']],
  // Surveyed roundabouts and safety zones outside Seoul follow them too.
  [/^(?:public\/(?:data\/regional-roundabouts\.bin|structs\/roundabouts\/.+\.js|korea\/r_-?\d+_-?\d+\.bin)|scripts\/(?:build-regional-roundabouts|lib\/roundabouts\/.+)\.mjs)$/, ['regional-roundabouts']],
  [/^(?:public\/(?:data\/safety-zones\/.+|structs\/safety-zones\/.+\.js)|scripts\/(?:build-safety-zones|lib\/(?:safety-zones|roundabouts)\/.+)\.mjs)$/, ['safety-zones']],
  // Mapped stop signs, height bars, parking entrances and humps outside Seoul, on the shapes of the Seoul signs.
  [/^(?:(?:public\/)?data\/road-furniture\/.+|public\/props-ext\/(?:road-furniture.*|stop-signs|height-bars|parking-entrances|sign-plates|speed-humps)\.js|scripts\/(?:bake-road-furniture|road-furniture\/.+)\.mjs|tests\/helpers\/furniture-world\.mjs)$/, ['road-furniture', 'road-furniture-live', 'road-furniture-seoul']],
  // Surveyed signals outside Seoul: the survey reading, the fit to the street graph, cars at the lights.
  [/^(?:public\/(?:data\/road-signs\/.+|props-ext\/(?:road-signs\/.+|route-shields|sign-plates)\.js)|scripts\/(?:bake-road-signs|lib\/road-signs\/.+)\.mjs)$/, ['road-signs-bake', 'road-signs-live', 'road-signs-packed']],
  [/^(?:public\/(?:data\/(?:guide-boards|road-signs)\/.+|app-ext\/guide-signs\.js|props-ext\/(?:road-signs\/.+|route-shields|sign-plates)\.js)|scripts\/(?:bake-guide-boards|lib\/(?:guide-boards|road-signs)\/.+)\.mjs)$/, ['guide-boards-bake', 'guide-boards-live']],
  // Apartment block numbers and tower names outside Seoul stand on the regional building tiles.
  [/^(?:public\/(?:data\/building-names\/.+|props-ext\/(?:building-names\/.+|sign-extras)\.js|korea\/m_-?\d+_-?\d+\.bin)|src\/(?:apt-numbers|apt-end-walls)\.js|scripts\/(?:bake-regional-names|lib\/building-names\/.+)\.mjs)$/, ['building-names-bake', 'building-names-live']],
  [/^(?:public\/(?:data\/junction-names\/.+|traffic-ext\/junction-names\/.+\.js)|scripts\/(?:bake-junction-names|build-intersections|lib\/(?:junction-names\/.+|junction-roman|bessel-tm|tm5186))\.mjs)$/, ['junction-names-bake', 'junction-names-live']],
  [/^(?:public\/(?:data\/regional-signals\/.+|traffic-ext\/(?:signal-survey\/.+|signal-plan|regional)\.js)|scripts\/(?:build-regional-signals|audit-regional-signals|lib\/regional-signals\/.+)\.mjs|tests\/helpers\/regional-city\.mjs|src\/traffic\/signals\.js)$/, ['regional-signals-bake', 'regional-signals-fit', 'regional-signals-drive']],
  // Turn restrictions outside Seoul: matched to the street graph these roads make, obeyed by its cars and the autopilot.
  [/^(?:public\/(?:data\/regional-turns\/.+|traffic-ext\/(?:turn-rules\/.+|regional|autopilot)\.js|korea\/r_-?\d+_-?\d+\.bin)|scripts\/(?:bake-regional-turns|parse-osm-turns|lib\/(?:regional-turns\/.+|paint-regions))\.mjs|data\/roads\/(?:osm-turns-kr|regional-turns-coverage)\..+|tests\/helpers\/regional-city\.mjs|src\/traffic\/road-graph\.js)$/, ['regional-turns', 'regional-turns-core', 'regional-turns-drive']],
  // Real enforcement cameras stand on these roads.
  [/^(?:public\/(?:data\/enforcement\/.+|traffic-ext\/(?:enforcement\/.+|(?:school|speed|red-light|section)-cam)\.js|korea\/r_-?\d+_-?\d+\.bin)|data\/enforcement-cameras\/.+|scripts\/(?:(?:parse|bake)-enforcement-cameras|enforcement\/.+)\.mjs)$/, ['enforcement-cameras-bake', 'enforcement-cameras-snap', 'enforcement-cameras-drive', 'enforcement-cameras-graph']],
  // Posted speed limits outside Seoul: sampled along these roads, put on the street graph, shown by the sign renderer.
  // Both reports assign provinces via the nearest administrative point.
  [/^(?:public\/(?:app-ext\/kr-dongs\.js|data\/(?:kr-dong-points|gov\/korea-gov)\.json)|scripts\/lib\/power-plants-province\.mjs)$/, ['regional-speed', 'power-plants']],
  [/^(?:public\/(?:data\/regional-speed\/.+|traffic-ext\/(?:speed-survey\/.+|regional)\.js|props-ext\/speed-signs(?:-regional)?\.js|korea\/r_-?\d+_-?\d+\.bin)|scripts\/(?:bake-regional-speed|parse-osm-maxspeed|lib\/regional-speed\/.+)\.mjs|data\/roads\/(?:osm-maxspeed-kr|regional-speed-coverage)\..+|tests\/helpers\/regional-city\.mjs)$/, ['regional-speed', 'regional-speed-match', 'regional-speed-core', 'regional-speed-drive']],
  // Measured pavements outside Seoul: tied to the bytes of these roads, laid by the worker, read by people and props.
  [/^(?:public\/(?:data\/regional-footways\/.+|structs\/(?:footways\/.+|road-structs|sidewalk-corners|pavement)\.js|korea\/r_-?\d+_-?\d+\.bin)|src\/(?:chunk-worker|track-index)\.js|scripts\/(?:build-regional-footways|lib\/regional-footways\/.+)\.mjs)$/, ['regional-footways', 'footway-layer']],
  // Tunnels outside Seoul: their table is cut from these roads.
  [/^(?:public\/(?:data\/korea-tunnels\.bin|structs\/(?:korea-tunnels|tunnels|tunnel-detail|road-structs)\.js|korea\/r_-?\d+_-?\d+\.bin)|scripts\/(?:build-korea-tunnels|lib\/bore-axis)\.mjs|data\/ngii\/tunnels-n3a-a0110020\.geojson\.gz)$/, ['korea-tunnels']],
  // Ground under a portal or beside the old city wall: cars jumped and the wall's bank stood free (PR 1425).
  [/^(?:public\/(?:chunks\/height_-?\d+_-?\d+\.bin|structs\/tunnels\.js|data\/road-structures\.bin)|scripts\/(?:smooth-road-ground|lib\/ground-pins)\.mjs)$/, ['tunnel-drive', 'tunnel-detail', 'hanyang-wall-ground']],
  // Naksan shares the Han metre grid. A terrace can meet its tile
  // exactly but leave a steep step a few metres before that seam.
  [/^(?:scripts\/naksan\/(?:ground|paths|plan)\.mjs|public\/(?:visit\/naksan(?:-build|-line|-signs)?\.js|chunks\/(?:c_5_-[34]|height_2_-2)\.bin))$/, ['naksan', 'naksan-steps']],
  [/^(?:scripts\/naksan\/(?:ground|line)\.mjs|data\/naksan\/wall\.json|public\/chunks\/height_2_-[12]\.bin)$/, ['naksan', 'han-bank-edges', 'han-bank-survey']],
  [/^(?:scripts\/haengdang-estate\/(?:level|cover)\.mjs|public\/chunks\/height_5_[01]\.bin)$/, ['han-bank-edges', 'han-bank-survey']],
  // Campus paving is a model cut to this ground.
  [/^public\/(?:chunks\/height_-[23]_1[0-3]\.bin|zones\/snu(?:-roads\.glb|\.json))$/, ['snu-roads']],
  [/^(?:scripts\/paint-yards-seoul\.mjs|data\/overture-yards\.json|public\/chunks\/height_7_[56]\.bin)$/, ['station-gbc']],
  [/^src\/wall-map\.js$/, ['wall-map', 'local-anchor-textures']],
  [/^public\/(?:nature\/sea\.js|korea\/lc_-?\d+_-?\d+\.bin)$/, ['sea-map']],
  [/^(?:scripts\/(?:settle-fronts|settle-lots|lib\/street-pins)\.mjs|public\/chunks\/height_-(?:5_6|6_2)\.bin)$/, ['settle-fronts', 'han-levee', 'road-terrain', 'restore-hills', 'landmark-anchors', 'street-props-ground', 'station-underpasses']],
  [/^(?:scripts\/close-road-gaps\.mjs|data\/roads\/road-end-links\.json|public\/chunks\/c_[-\d]+_[-\d]+\.bin)$/, ['road-ends']],
  [/^(?:scripts\/(?:build-station-exits|lib\/(?:station-entrances|drawn-asphalt))\.mjs|public\/data\/subway-(?:stations|meta)\.json|public\/chunks\/c_[-\d]+_[-\d]+\.bin)$/, ['metro-exits-pavement']],
  [/^scripts\/(?:level-rail-yards|lib\/track-points)\.mjs$/, ['rail-yards', 'han-levee', 'road-terrain', 'seoul-railways', 'seoul-station', 'seoul-station-apron', 'station-frontages', 'station-underpasses']],
  [/^(?:scripts\/(?:paint-yards-seoul|grade-river-lanes|level-han-water)\.mjs|data\/overture-yards\.json|public\/chunks\/height_(?:-4_3|12_2)\.bin)$/, ['han-levee', 'korea-school-grounds', 'park-planting']],
  [/^public\/props\/hill-cover\.js$/, ['villa-windows']],
  [/^(?:scripts\/(?:paint-squares-seoul|paint-lake-shores|paint-park-lawn|paint-han-revetment|lib\/squares-mask|lib\/still-water|lib\/seoul-road-cells)\.mjs|scripts\/paint-path-green-seoul\.py|data\/overture-squares\.json)$/, ['korea-school-grounds', 'park-planting', 'lake-water', 'station-artium-plaza']],
  // The tree surrounds of the COEX north plaza need their trees, which grow where this tile says wood. PR 1207 paved one of them.
  [/^public\/chunks\/height_7_6\.bin$/, ['station-artium-plaza']],
  [/^(?:scripts\/fix-dem-seams\.mjs|public\/chunks\/(?:height_4_1|terrain_overview)\.bin)$/, ['urban-spikes']],
  [/^(?:public\/chunks\/terrain_overview\.bin|data\/osm-school-fields\.json)$/, ['regress-playgrounds']],
  // Everything scripts/build-repo-context.mjs reads.
  [/^public\/data\/(?:social\/(?:korea|seoul)-social|korea-demography|gov\/(?:korea|seoul)-gov|economy\/national|twin\/(?:validation|sources)|landmarks-meta)\.json$/, ['phone-ai-oracle']],
  [/^public\/lib\/sun-times\.js$/, ['pc-unreal']],
  [/^scripts\/patches\/(?:han-banks|rain-rings)\.mjs$/, ['han-reflections']],
  [/^(?:scripts\/(?:patches\/han-towers\.mjs|blender\/station_jamsil\.py)|public\/models\/heroes\/lotte-tower\.glb)$/, ['landmark-skyline', 'station-jamsil']],
  [/^(?:scripts\/project-atlas\/(?:bodies|podiums)\.mjs|scripts\/fit-gangnam-crossing\.mjs|public\/project\/(?:model-parts\.js|geometry\/buildings\.bin)|public\/models\/heroes\/gangnam-(?:crossing|pagoda)\.glb)$/, ['project-atlas-buildings']],
  [/^(?:scripts\/project-atlas\/|public\/project\/(?:img\/landmarks(?:-(?:full|\d+))?\.webp|(?:index|tour)\.html)$)/, ['project-atlas']],
  [/^(?:scripts\/(?:lib\/fleet-bake\/|bake-fleet-models\.mjs$)|public\/models\/traffic-pack\.fmb$)/, ['regional-night-lights', 'tow-beacon-bar', 'share-stripe-sides', 'regional-share-cars']],
  [/^(?:tools\/pc\/(?:life(?:-state)?\.mjs|runtime-files\.json)|public\/(?:god\/body|npc\/life-pay|lib\/spend-log|share\/share)\.js)$/, ['pc-life']],
  // 시작 화면의 시민 묶음은 인구 자료와 이름 있는 시민에서 만든다
  [/^(?:public\/(?:who\/|population-v1\/|npc\/(?:who-deck|population-clock|npc-sim|census-return|psyche)\.js$|data\/npc\/(?:spawn-pool|who-pick|seoul-citizens)\.json$)|data\/who-jobs-en\.json$|scripts\/build-who-deck\.mjs$)/, ['who-deck']],
  [/^(?:public\/korea\/bs_.+\.json|scripts\/build-(?:citizen-areas|korea-bus-stops)\.mjs)$/, ['national-citizens', 'regional-rest-areas']],          // people arrive at mapped stops, rest areas are found by their stops
  [/^public\/data\/npc\/(?:citizen-areas|ko-personas-tables|routines|seoul-citizens|spawn-pool)\.json$/, ['pc-offline']],
  [/^(?:tools\/pc\/(?:(?:runtime(?:-index)?|browser-check|life-state)\.mjs|runtime-files\.json|archive\.py)|public\/(?:god\/body|lib\/(?:tenure|kr-paycheck|kr-life-economy)|npc\/life-pay)\.js)$/, ['pc-offline']],
  [/^scripts\/(?:build-korea-crossings\.mjs|lib\/korea-crossings\.mjs|extract-korea-crossings\.py)$/, ['korea-crossings']],
  [/^public\/korea\/xw_-?\d+_-?\d+\.bin$/, ['korea-crossings']],
  [/^(?:public\/korea\/sn_-?\d+_-?\d+\.json|scripts\/(?:build-regional-shops\.mjs|fetch-shop-register\.py|lib\/register-shops\.mjs))$/, ['regional-shop-names', 'regional-shop-cache']],
  [/^public\/data\/korea-atlas\.json$/, ['korea-stream', 'korea-crossings', 'regional-thatched-lanes', 'korea-dem-bumps']],
  [/^(?:scripts\/(?:lib\/fleet-bake\/|bake-fleet-models\.mjs$)|public\/models\/fleet-(?:pack\.fmb$|light\/))/, ['fleet-lamps', 'car-exterior', 'fleet-light']],
  [/^public\/app-ext\/fleet\.js$/, ['online-taxi-live']],
  [/^public\/(?:app-ext\/(?:fleet|fleet-(?:aircraft|boarding|contacts|damage)|craft-pack)|traffic-ext\/(?:impacts|moving-solids))\.js$/, ['aircraft-contacts', 'aircraft-models']],
  [/^public\/(?:app-ext\/fleet(?:-aircraft|-contacts)?|interact\/air-service|airports\/layout)\.js$/, ['aircraft-fuel']],
  [/^public\/(?:app-ext\/fleet(?:-boat|-damage)?|interact\/air-service|hanriver\/port-boats)\.js$|^public\/data\/sea-rocks\.bin$/, ['fishing-boat']],
  [/^public\/(?:traffic-ext\/(?:fires|fire-crew|emergency-crew|dispatch|vehicle-wear)|app-ext\/fleet-damage|news\/news|people\/(?:gestures|costume-props|wardrobe))\.js$/, ['fire-engine']],
  [/^public\/(?:traffic-ext\/(?:stranded|emergency-crew|fires|fire-crew|ambulance|scooter-people)|carjack\/(?:carjack|driver-wear)|jobs\/wear|npc\/citizen-double)\.js$/, ['stranded']],
  [/^public\/(?:app-ext\/(?:fleet(?:-contacts|-damage)?|damage-fx)|traffic-ext\/(?:vehicle-wear|impacts|moving-solids))\.js$/, ['vehicle-wear', 'vehicle-impacts', 'damage-fx']],
  // 추격전과 정지 단속
  [/^public\/(?:traffic-ext\/(?:chase|pursuit|traffic-stop|impacts|emergency-crew|car-door)|app-ext\/fleet-drive)\.js$|^data\/shaders\/traffic-meta\//, ['police-chase', 'traffic-stop']],
  // 막힌 자리를 중앙선이나 보도로 돌아 지나가기
  [/^public\/traffic-ext\/(?:past-scene|wrecks)\.js$/, ['past-scene']],
  // 막아 둔 차로의 신호수, 경찰관, 순찰차
  [/^public\/(?:traffic-ext\/(?:road-crew|roadworks|dispatch|emergency-crew|past-scene)|npc\/role-people)\.js$/, ['road-crew']],
  // 보복 운전
  [/^public\/traffic-ext\/road-rage\.js$/, ['accident']],
  [/^public\/(?:traffic-ext\/(?:wrecks|tow-kit|tow-link)|jobs\/tow)\.js$/, ['winter-snow-rescue', 'tow-garage-handoff', 'player-duty', 'crash-tow']],
  [/^public\/(?:traffic-ext\/(?:wrecks|tow-kit|dispatch|emergency-crew|ambulance-kit|vehicle-wear)\.js|npc\/citizen-double\.js|models\/traffic-pack\.fmb)$/, ['crash-tow']],
  [/^public\/(?:carjack\/(?:door-spot|carjack|occupants)|traffic-ext\/bus-(?:doors|forms))\.js$|^public\/data\/traffic-parts\.json$|^public\/models\/traffic-pack\.fmb$/, ['door-spot', 'carjack', 'carjack-paint', 'stranded']],          // standing at the real door
  [/^public\/(?:traffic-ext\/(?:after-crash|street-dents|impacts|street-contact)|carjack\/(?:carjack|street-traffic)|npc\/(?:street-events|citizen-double))\.js$/, ['after-crash']],
  [/^(?:public\/(?:traffic-ext\/base-(?:buildings|shapes|rows)\.js|data\/(?:(?:bases|base-buildings)\/.*|seoul-bases)\.json)|data\/base-buildings\/.*|scripts\/(?:fit-base-buildings|lib\/base-sites)\.mjs)$/, ['base-buildings']],
  [/^(?:public\/(?:traffic-ext\/(?:dispatch|strength|pursuit|bases)\.js|data\/(?:bases\/.*|seoul-bases)\.json)|data\/bases\/strength\/.*|scripts\/lib\/base-strength\.mjs)$/, ['station-strength']],
  [/^public\/traffic-ext\/(?:rush|dispatch|wrecks)\.js$/, ['emergency-rush']],
  [/^(?:public\/traffic-ext\/(?:rush|dispatch|called-taxi)\.js|tests\/helpers\/real-traffic\.mjs)$/, ['bullet-taxi']],
  [/^public\/traffic-ext\/(?:bypass|rush|dispatch)\.js$/, ['emergency-bypass']],
  [/^public\/traffic-ext\/(?:make-way|rush|dispatch)\.js$/, ['make-way']],
  // 서기 직전에 길가로 붙기
  [/^(?:public\/traffic-ext\/(?:kerb|bypass|rush|dispatch)\.js|tests\/helpers\/real-traffic\.mjs)$/, ['emergency-kerb']],
  [/^public\/traffic-ext\/kerb\.js$/, ['ambulance-dispatch', 'fire-engine']],
  [/^public\/traffic-ext\/make-way\.js$/, ['emergency-rush', 'emergency-bypass', 'police-chase']],
  // 도착한 순찰차와 구급차가 경내로 들어가 문 가까이 서기
  [/^public\/traffic-ext\/(?:drive-in|dispatch|emergency-crew)\.js$/, ['drive-in']],
  [/^public\/(?:traffic-ext\/(?:dispatch|emergency-crew|ambulance(?:-kit)?)\.js|life\/(?:casualties|carried|building-door)\.js|traffic-ext\/drive-in\.js|models\/traffic-pack\.fmb)$/, ['ambulance-dispatch']],
  [/^(?:public\/(?:traffic-ext\/(?:dispatch|ambulance|bypass|fires|strength|air-(?:rules|ambulance))\.js|life\/casualties\.js)|data\/shaders\/traffic-meta\/index\.json)$/, ['mass-dispatch']],
  [/^public\/(?:carjack\/(?:van-doors|carjack)|app-ext\/fleet|traffic-ext\/ambulance-kit)\.js$|^public\/models\/(?:fleet|traffic)-pack\.fmb$|^public\/data\/world-static\.json$/, ['player-ambulance']],
  // 응급헬기: 병원 목록, 언제 뜨고 어디에 내리나, 태워서 병원까지
  // 구급대원과 경찰의 몸을 늦게 받을 때: 인형을 세우지 않는다
  [/^public\/(?:traffic-ext\/(?:emergency-crew|police-foot)|npc\/citizen-double|people\/(?:stage|street))\.js$/, ['crew-bodies']],
  [/^(?:public\/(?:traffic-ext\/(?:air-(?:rules|ambulance|craft)|ambulance|emergency-crew|dispatch)\.js|craft\/heli-(?:medic|119)\.bin|data\/bases\/heli\.json)$|data\/bases\/heli\/)/, ['air-ambulance']],
  // 쓰러진 플레이어는 반드시 구조된다: 헬기, 섬 구급차, 걸어오는 구조대, 정신을 잃고 병원으로
  [/^public\/(?:traffic-ext\/(?:air-(?:rules|ambulance)|ambulance(?:-kit)?|rescue-team|emergency-crew|dispatch)|life\/(?:casualties|blackout|carried|er-room))\.js$/, ['rescue-always']],
  // 접촉사고 처리와 뺑소니 신고
  [/^public\/(?:traffic-ext\/(?:accident|car-door|emergency-crew|dispatch|impacts)\.js|god\/visit\.js|npc\/citizen-double\.js|data\/traffic-parts\.json)$/, ['accident']],
  [/^public\/(?:traffic-ext\/(?:dispatch|emergency-crew|custody(?:-ambulance)?|patrol-cabin|pursuit|police-foot|drive-in)|life\/(?:carried|stay-room|custody-room|building-door))\.js$/, ['police-custody']],
  // 쓰러진 채 체포: 한 팀이 남고, 구급차가 순찰차를 따라 경찰서로
  [/^public\/(?:traffic-ext\/(?:custody(?:-ambulance)?|ambulance|dispatch|emergency-crew)|life\/(?:casualties|carried))\.js$/, ['custody-ambulance']],
  // 시민의 답인사, 사이렌, 다치게 한 사람 피하기
  [/^public\/(?:npc\/(?:sirens|dread|greet-back)|life\/greet)\.js$/, ['citizen-answers']],
  // 플레이어의 근무: 직업표와 메뉴, 신고, 체포, 노선, 활주로 접근
  [/^public\/(?:jobs\/.*|quests\/(?:shift|quests)|traffic-ext\/(?:emergency-crew|subdue|dispatch)|life\/carried|airports\/(?:layout|service|sites)|metro\/metro-rail|data\/(?:phone|world-static))\.js(?:on)?$/, ['player-duty']],
  [/^public\/(?:jobs\/(?:athlete|football|career|exam|pay|roles)|quests\/(?:quests|shift)|sites\/jamsil-football\/[^/]+)\.js$/, ['football-job', 'job-career', 'job-pay']],
  [/^public\/(?:jobs\/(?:athlete|baseball|career|exam|pay|roles)|quests\/(?:quests|shift)|grounds\/kbo\/.*)\.js$/, ['baseball-job', 'job-career']],
  // 근무마다의 보수: 실제 임금, 걸리는 시간, 경력 순서
  [/^public\/(?:jobs\/.*|quests\/shift|life\/own-rules|lib\/kr-(?:paycheck|life-economy)|carjack\/carjack)\.js$/, ['job-pay']],
  // 예비군 훈련장: 접수장과 심폐소생술 실습
  [/^public\/visit\/reserve\/(?:index|day|sites)\.js$/, ['reserve-day']],
  [/^public\/(?:visit\/reserve\/(?:regions\/[\w-]+|grounds\/[a-z]+|miles-(?:rules|squad)|sites)\.js|data\/korea-atlas\.json)$/, ['reserve-regions']],
  [/^public\/(?:visit\/reserve\/(?:miles[\w-]*|grounds\/plan)|people\/costume-props)\.js$/, ['reserve-miles']],
  [/^public\/visit\/reserve\/(?:grounds\/[a-z]+|sites)\.js$/, ['reserve-grounds']],
  [/^public\/(?:visit\/reserve\/(?:reception|hall-build|uniform)|life\/(?:stay-room|er-build))\.js$/, ['reserve-reception']],
  [/^public\/(?:visit\/reserve\/(?:range[\w-]*|shoot-core|hall-build)|life\/(?:stay-room|er-build))\.js$/, ['reserve-range']],
  [/^public\/visit\/(?:reserve\/(?:screen[\w-]*|hall-build)|rig)\.js$/, ['reserve-screen']],
  [/^public\/visit\/(?:reserve\/(?:drone[\w-]*|aim|shoot-core)|rig)\.js$/, ['reserve-drone']],
  [/^public\/(?:visit\/reserve\/(?:cpr|cpr-core|hall-build|uniform)|life\/(?:stay-room|er-build|carried))\.js$/, ['reserve-cpr']],
  // 체포 전의 제압: 따르기, 몸싸움, 바닥
  [/^public\/(?:traffic-ext\/(?:subdue|custody|police-foot)|life\/carried)\.js$/, ['arrest-subdue']],
  [/^public\/(?:life\/(?:fight|rights)|people\/fight-moves|traffic-ext\/(?:police-standoff|police-foot)|npc\/street-reacts)\.js$/, ['fist-fight']],
  // 이름 없는 행인과 그 밖의 거리 사람들도 주먹에 맞는다
  [/^public\/(?:life\/blow|people\/fight-moves|npc\/(?:ambient-(?:fight|crowd|events|voice|callers)|step-in|dread|greet-back|street-(?:reacts|events))|life\/callers)\.js$/, ['ambient-fight']],
  [/^public\/(?:npc\/(?:incident-scenes|street-scenes|street-reacts|npc)|traffic-ext\/(?:incidents|impacts|after-crash|dispatch)|life\/(?:callers|casualties))\.js$/, ['street-incidents']],
  [/^public\/npc\/step-in\.js$/, ['street-reacts']],
  // 가게, 역, 열차, 버스 안으로 들어오는 구급대와 경찰
  [/^public\/(?:npc\/room-(?:help|sites|reacts)|metro\/metro-passengers|traffic-ext\/(?:emergency-crew|police-standoff|subdue|pursuit|bus-interior)|life\/casualties)\.js$/, ['room-help']],
  // 장소마다 다른 경찰과 보안요원: 공항, 지하철, 기차, 백화점, 응급실
  [/^public\/(?:npc\/(?:place-police|room-(?:help|sites))|traffic-ext\/subdue|metro\/metro-walk|airports\/(?:hub-(?:walk|scene)|boarding|render)|places\/hall|sights\/hyundai-seoul|life\/er-room)\.js$/, ['place-police']],
  // 셰이더를 고치는 코드가 빌드한 게임에서도 맞는지
  [/^public\/airports\/hub-build\.js$/, ['vite-glsl-minify']],
  [/^public\/life\/blow\.js$/, ['crew-bodies', 'room-reacts', 'role-people', 'encounters', 'after-crash', 'fist-fight']],
  [/^public\/(?:hanriver\/port-boats|traffic-ext\/(?:boat-(?:cabin|details|geometry|models)|coastal-ferry-(?:cabin|worker)|moving-solids))\.js$/, ['ferry-cabin']],
  [/^public\/traffic-ext\/(?:cruise-(?:plan|hull|fittings|details|rooms|worker|ship|material)|boat-(?:cabin|geometry)|coastal-ferry-cabin|moving-solids)\.js$/, ['cruise-ship', 'cruise-aboard']],
  [/^public\/(?:hanriver\/(?:han-water|port-boats)|traffic-ext\/(?:boat-models|ferries|ferry-cars|moving-solids|police-heli))\.js$/, ['moving-solids', 'ferry-deck']],
  [/^(?:public\/(?:models\/(?:fleet-pack\.fmb|seoul-bus-fine\.glb)$|craft\/|ui\/(?:turntable\.js$|job-|vehicles\/))|scripts\/(?:render-vehicle-stills\.mjs|lib\/vehicle-stills\.json)$)/, ['vehicle-stills']],
  [/^(?:public\/(?:hanriver\/(?:boat-routes|cruiser-aboard|han-water)\.js|traffic-ext\/(?:boat-\w+|river-cruiser-\w+|moving-solids)\.js|data\/hangang-(?:lanes|water)\.json)|scripts\/(?:build-hangang-lanes|lib\/han-obstacles)\.mjs)$/, ['boat-models', 'boat-routes', 'river-cruiser']],
  // The boat lanes thread between the bridge piers and the banks. PR 1094 moved piers into a lane that nobody baked again,
  // and only the nightly run saw it. The test takes two seconds.
  [/^(?:public\/(?:app-ext\/han-(?:river|parts)\.js|data\/han-river\.json|chunks\/height_-?\d+_-?\d+\.bin)|src\/(?:hanriver|han-geo|han-river-(?:build|deps))\.js)$/, ['boat-routes']],
  [/^(?:public\/(?:models\/bus-forms\/|traffic-ext\/(?:bus-(?:forms|form-rooms|interior|cabin|doors)|coach-interior|boat-geometry)\.js$)|data\/bus\/routes\/|scripts\/bake-bus-forms\.mjs$|scripts\/lib\/fleet-bake\/(?:buses|double-deck)\.js$)/, ['bus-forms']],
  [/^public\/(?:traffic-ext\/(?:bus-(?:interior|cabin)|boat-geometry)|journey\/bus-ride-core)\.js$/, ['bus-cabin']],
  // The discovery marker bake reads these four inputs indirectly.
  [/^public\/(?:data\/port-boats\.bin|traffic-ext\/bike-paths\.json|props\/market-arcades\.js|journey\/night-market\.js)$/, ['local-legends']],
  [/^(?:public\/(?:harbours\/|hanriver\/port-boats\.js$|traffic-ext\/(?:boat-geometry|cruise-ship|moving-solids)\.js$|data\/(?:hangang-water\.json|port-boats\.bin)$)|scripts\/bake-harbours\.mjs$)/, ['harbours']],
  [/^public\/dmz\/(?:heron|border)\.js$/, ['dmz-heron']],
  [/^(?:public\/(?:app-ext\/north-(?:tiers|skaters|masik-course)\.js|north\/people-far\.bin|lib\/tier-set\.js)|scripts\/north\/people-far\.mjs)/, ['north-tiers']],
  [/^public\/app-ext\/north-(?:guide|(?:[a-z]+-)?study)\.js$/, ['north-studies']],
  [/^public\/app-ext\/north-(?:world|trains)\.js$/, ['north-map']],
  [/^(?:tools\/pc\/world\/transport-paint\.mjs|public\/(?:app-ext\/(?:north-(?:trains|transit|trolley)|pyongyang)|npc\/instance-uploads|props-ext\/view-cull)\.js)$/, ['pc-transport-paint']],
  [/^public\/(?:app-ext\/pyongyang\.js|north\/skyline\.bin|props-ext\/view-cull\.js)$/, ['pyongyang-skyline']],
  [/^(?:public\/(?:data\/streamer-shaders\.json|traffic-ext\/(?:junction-paint|traffic-islands)\.js)|tools\/pc\/(?:world\/road-surface\.mjs|native\/road\.gdshader)|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-road-paint']],
  // One set of rules for the browser and the PC version, replayed in both.
  [/^(?:tools\/pc\/(?:tile|unreal|sync|world\/(?:north-seat(?:s|-art)|ground|park-seats|transport-paint))\.mjs|public\/(?:app-ext\/north-(?:world|seats)\.js|north\/park-seats\.bin)|apps\/unreal\/(?:BuildTools\/prepare\.py|Source\/KOOPWorld\/(?:KoopLive\.cpp|Public\/KoopSurfaces\.h)))$/, ['pc-north-seats']],
  [/^(?:tools\/pc\/world\/(?:person|wear|portrait|expressive-outfit)\.mjs|public\/(?:avatar\/(?:collection|look|motion-clips)\.js|people\/(?:people|faces|parts|pose|wardrobe)\.js|avatar-assets\/motion\.bin)|apps\/unreal\/Source\/KOOPWorld\/(?:KoopDress\.h|Public\/Koop(?:EyeSections|PortraitBasis)\.h)|tests\/pc-portrait-stream\.cpp)$/, ['pc-portrait-stream']],
  [/^(?:tools\/pc\/(?:browser-check|bridge|life-state|stone)\.mjs|public\/(?:economy\/[\w-]+|npc\/(?:citizen-sim|leisure-places|life-pay)|god\/body|journey\/(?:skip-core|save-[\w-]+)|lib\/(?:kr-holidays|kr-occupation|shop-hours|meal-options|spend-log|sun-times))\.js|src\/sun-pos\.js|public\/data\/economy\/.+)$/, ['pc-browser']],
  [/^(?:public\/(?:traffic-ext\/(?:cycle-rider|bicycle)|app-ext\/north-cycles|npc\/citizen-double|people\/(?:stage|actor|parts|wardrobe))\.js|tools\/pc\/world\/(?:riders?|rider-worker|person|activities|activity-source|transport|transport-source|test-cyclists)\.mjs)$/, ['pc-cyclists']],
  [/^(?:public\/app-ext\/(?:weather|precip)\.js|src\/weather\.js|tools\/pc\/world\/(?:frame|layers|protocol|test-weather)\.mjs|apps\/unreal\/(?:BuildTools\/weather\.cpp|Source\/KOOPWorld\/Public\/Koop(?:Weather|Layers)\.h))$/, ['pc-weather']],
  [/^(?:tools\/pc|apps\/unreal)\//, ['pc-compat']],
  [/^(?:tools\/pc\/(?:(?:import-landmark-art|catalog|gltf|world\/landmark-(?:fit-inputs|rows))\.mjs|variants\.json)|public\/data\/(?:landmarks-meta|world-static)\.json)$/, ['pc-web-art']],
  [/^(?:tools\/pc\/(?:pc_finish\.py|variants\.json|(?:catalog|unreal|world\/landmark-light)\.mjs)|public\/models\/(?:villa-stair-entry|seoul-stream-path-light-illustrative-aperture-hood)\.glb)$/, ['pc-finish-emission']],
  [/^(?:tools\/pc\/(?:tile|unreal|world\/(?:wall-unit(?:s|-art)|site-geometry|wear-art))\.mjs|public\/(?:props\/(?:wall-units|shop-alley-kit|shop-alley-shapes)\.js|props-ext\/wall-signs\.js|models\/wall-ac-unit(?:-hi)?\.glb)|src\/(?:wall-units|street-props)\.js|apps\/unreal\/Source\/KOOPWorld\/(?:KoopLive\.cpp|Public\/KoopSurfaces\.h))$/, ['pc-wall-units']],
  [/^(?:apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:Blocks|Frame)\.h|KoopLive\.cpp)|tests\/pc-blocks\.cpp)$/, ['pc-blocks']],
  [/^(?:tools\/pc\/world\/(?:scene-source|scenes|test-scenes|match-source|stand-fans|test-match|layers|frame)\.mjs|apps\/unreal\/(?:BuildTools\/(?:scenes|matches)\.cpp|Source\/KOOPWorld\/Public\/Koop(?:Scene|Match|Supporters|Layers)\.h))$/, ['pc-scenes']],
  [/^(?:tools\/pc\/world\/(?:gyeongju-base|landmark-fit-inputs)\.mjs|public\/models\/heroes\/gyeongju-tower(?:-hi)?\.glb)$/, ['pc-gyeongju-base']],
  [/^(?:src\/(?:props\/(?:bus-stops|streetlights)|sign-glyphs)\.js|public\/(?:props-ext\/bus-boards|app-ext\/guide-signs)\.js|tools\/pc\/world\/(?:check-street|street(?:-source)?|lamps|shelter(?:-paint)?|stop-letters|test-stops|scene-source|scenes|layers|frame|link)\.mjs|apps\/unreal\/(?:BuildTools\/stops\.cpp|Source\/KOOPWorld\/(?:Public\/Koop(?:Street|Layers|Scene)\.h|KoopLive\.cpp)))$/, ['pc-stops']],
  [/^public\/app-ext\/north-skaters\.js$/, ['pc-world']],
  [/^public\/interact\/(?:rooms\/.+|room-(?:kit|goods|fabric|parts)|gym-parts|interiors)\.js$/, ['hair-salons', 'cloth-photo-rooms', 'clinic-kinds', 'clinic-layouts', 'gym-layouts', 'pc-bangs', 'karaoke-rooms', 'pharmacies', 'bookshops']],
  [/^public\/props-ext\/(?:west-coast\/\w+|site-kit|busan-places)\.js$/, ['west-coast-places', 'busan-places']],
  [/^public\/(?:props-ext\/(?:site-kit|busan-places|gamcheon|yonggungsa|blueline|jagalchi|seaside|south-coast)|structs\/hill-paint)\.js$/, ['busan-places']],
  [/^public\/props-ext\/(?:site-kit|south-coast)\.js$/, ['south-coast']],
  [/^(?:public\/app-ext\/shore-edits\.js|data\/osm-beaches\.json|scripts\/lib\/bathing-beaches\.mjs)$/, ['beach-ground', 'port-boats', 'countryside-harbour']],
  [/^public\/(?:props-ext\/town-signs|app-ext\/region-shops|props\/(?:town-fronts|corner-stores))\.js$/, ['town-signs', 'regional-town-fronts', 'regional-strip-fronts']],          // shop fronts and boards outside Seoul
  [/^(?:src\/signs|public\/props-ext\/(?:glass-words|floor-signs|window-words|facade-relief|myeongdong-s(?:igns|treet)))\.js$/, ['glass-words', 'window-words', 'floor-signs', 'regional-sign-letters']],
  [/^public\/interact\/(?:market-stock|rooms\/market)\.js$/, ['shop-till', 'cafe-counter', 'rooms-ahead']],
  [/^public\/interact\/(?:rooms\/.+|rooms?-\w+|interiors)\.js$/, ['rooms-ahead']],          // made in small pieces, and the same room as in one go
  [/^public\/interact\/(?:rooms\/.+|room-kit|room-goods|interiors|till|shop-(?:crew|floor|people)|doorway|street-(?:view|live)|city-interact)\.js$/, ['shop-people', 'shop-till', 'shop-doorway', 'shop-outlook', 'indoor-seats', 'indoor-furnishings', 'room-goods']],
  [/^public\/(?:interact\/(?:rooms\/.+|room-kit|interiors|salon|shop-people)\.js|people\/mirror\.js|data\/city-interact\.json)$/, ['shop-mirrors']],       // mirrors and the hairdresser's chair
  // What the PC version makes of the realistic people. The packs and the modules that build a body can change its shape.
  [/^(?:public\/(?:people\/(?:parts|people|pack|pose|faces|props|shape|hands|materials|wardrobe|parts-layout)\.js|people-packs\/|avatar\/(?:motion-clips|look)\.js|models\/citizens\/|avatar-assets\/motion\.bin)|tools\/pc\/world\/(?:person|passer|models|wear|palette|portrait|dresser|dress-worker|nearby|expressive-outfit)\.mjs$)/, ['pc-people']],
  [/^public\/props-ext\/busan-beach-[a-z]+\.js$/, ['busan-places']],
  [/^public\/(?:interact\/(?:vault|city-interact)|people\/contact-moves)\.js$/, ['vault']],          // climbing over fences and low walls
  [/^public\/(?:interact\/(?:loose|hands|city-interact)|people\/contact-moves)\.js$/, ['loose-things']],
  [/^public\/(?:props-ext\/(?:bag-setout|night-trash|house-goods)|carjack\/street-traffic)\.js$/, ['bag-setout', 'night-trash', 'house-goods']],
  [/^public\/(?:interact\/(?:knock|city-interact)|props-ext\/(?:street-clutter|house-goods))\.js$/, ['knock']],          // boards, crates, bags and scooters fall over
  [/^public\/interact\/shop-door\.js$/, ['street-scenes', 'shop-doorway']],          // customers and the player have it in hand too
  [/^public\/(?:interact\/shop-door|app-ext\/prop-levels|props\/shop-(?:fronts|alley-shapes))\.js$/, ['shop-door']],          // the door it swings, and where its hinge and handle are
  [/^public\/(?:interact\/(?:knock|shopkeeper|shop-door|city-interact)|npc\/(?:speech-bubble|citizen-double)|traffic-ext\/street-contact|props-ext\/shop-frames)\.js$/, ['shopkeeper']],          // somebody comes out to put them up
  [/^public\/npc\/speech-bubble\.js$/, ['after-crash']],
  [/^public\/(?:interact\/(?:hands|contact|city-interact)|people\/contact-moves)\.js$|^public\/data\/city-interact\.json$/, ['hands-contact', 'indoor-seats']],
  [/^public\/(?:npc\/(?:bridge-walks|crosswalk|regional-crowd|npc-sim)|carjack\/street-traffic|lib\/road-structures)\.js$|^public\/data\/road-structures\.bin$/, ['bridge-walks']],          // citizens over footbridges
  [/^(?:public\/traffic-ext\/(?:signal-plan|signal-split|regional)|src\/traffic\/(?:signals|index|road-graph))\.js$/, ['signal-plan', 'signal-split', 'signal-plan-regional', 'signal-countdown', 'traffic-signals']],
  [/^(?:public\/(?:jobs\/snow|traffic-ext\/night-services)|src\/snow-crew)\.js$/, ['snow-job']],
  [/^public\/(?:jobs\/(?:sanitation|sanitation-crew|sanitation-rider|refuse-depot)|home\/home|interact\/(?:player-trash|loose)|props-ext\/night-trash|traffic-ext\/collection)\.js$/, ['player-trash']],
  [/^public\/(?:traffic-ext\/(?:collection|refuse-trip|night-services)|jobs\/refuse-depot|carjack\/street-traffic|props-ext\/night-trash)\.js$/, ['curbside-collection', 'night-trash']],
  [/^public\/carjack\/street-traffic\.js$/, ['traffic-uturn-standoff', 'turn-round']],
  [/^(?:public\/traffic-ext\/lane-choice\.js|scripts\/(?:build-turn-links|lib\/open-ends)\.mjs|public\/data\/turn-links\.json|src\/traffic\/index\.js)$/, ['traffic-flow-lanes']],
  [/^public\/traffic-ext\/lane-choice\.js$/, ['lane-discipline', 'autopilot-drive', 'traffic-cost']],
  [/^public\/traffic-ext\/turn-round\.js$/, ['traffic-uturn-standoff', 'turn-round', 'alleys', 'traffic-box-yield', 'emergency-rush', 'autopilot-drive']],
  [/^public\/traffic-ext\/(alleys|dispatch)\.js$/, ['turn-round']],
  [/^(?:public\/traffic-ext\/(?:alleys|turn-round)|src\/traffic\/index)\.js$|^tests\/helpers\/real-traffic\.mjs$/, ['alley-giveway']],
  [/^public\/(?:people\/(?:treads|feet)|lib\/road-structures|nature\/hill-walks)\.js$|^public\/data\/road-structures\.bin$/, ['loose-things']],          // where the feet find the steps of stairs
  [/^(?:public\/(?:places\/(?:express-terminal(?:-\w+)?|sites|shapes)|traffic-ext\/moving-solids)\.js|scripts\/fit-express-terminal\.mjs|data\/express-terminal\/.+|public\/chunks\/(?:c_[45]_13|height_2_[67])\.bin)$/, ['express-terminal']],
  [/^public\/nature\/(?:jeju(?:-[a-z]+)?|canola-field|kit|surfaces|index)\.js$/, ['jeju-rocks', 'nature-details', 'gardens-shapes']],
  [/^public\/(?:app-ext\/crags\.js|data\/nature\/crags-\w+\.json)$/, ['regional-crags', 'app-ext-modules']],
  [/^public\/(?:app-ext\/(?:korea-stream|crags)\.js|nature\/(?:halla|ulsan)-ground\.js|data\/nature\/(?:crags-\w+|(?:halla|ulsan)-ground)\.json)$/, ['regional-mountain-grids']],
  [/^(?:public\/nature\/museom-ground\.js|scripts\/lib\/north-gyeongbuk\/museom\.mjs|public\/models\/heroes\/folk-yeongju-museom-village\.glb)$/, ['regional-museom', 'nature-details']],
  [/^public\/(?:app-ext\/korea-stream\.js|nature\/(?:museom|sosu)-ground\.js|data\/yeongju-[a-z]+\.bin)$/, ['regional-yeongju-ground']],
  [/^(?:public\/(?:app-ext\/korea-stream\.js|nature\/jeju-ground\.js|data\/slopes-[a-z]+\.bin)|scripts\/bake-dem-patches\.mjs|src\/(?:dem-patches|landmarks\/index|walking)\.js)$/, ['landmark-slopes']],
  [/^(?:scripts\/gen-seogwipo-altteureu-hangars\.mjs|public\/models\/heroes\/seogwipo-altteureu-hangars\.glb)$/, ['landmark-slopes']],
  [/^(?:scripts\/(?:gen-lit-pyeongchang-leehyoseok\.mjs|regional-landmarks\/gangwon\/(?:pyeongchang\.json|hyoseok-walk\.mjs))|public\/models\/heroes\/lit-pyeongchang-leehyoseok\.glb)$/, ['landmark-slopes']],
  [/^public\/app-ext\/korea-stream\.js$/, ['regional-ground-mask', 'regional-ped-ways']],
  [/^public\/(?:app-ext\/korea-stream|nature\/uiam-lake)\.js$/, ['korea-uiam', 'uiam-bridge-joins']],
  [/^public\/(?:structs\/road-paint\.js|paint\/4_-3\.bin)$/, ['uiam-bridge-joins']],
  [/^scripts\/bake-dem-patches\.mjs$/, ['regional-yeongju-ground', 'chogang', 'korea-dem-patches']],
  [/^(?:scripts\/lib\/r4-north\/yeongju-link\.mjs|public\/models\/heroes\/yeongju-station-link\.glb)$/, ['regional-yeongju-link', 'yeongju-lift']],
  [/^(?:public\/(?:lib\/paint-turns|sites\/(?:shape|myeongdong-(?:stalls|alley)(?:-art)?)|places\/hongdae-play(?:-art)?|props-ext\/(?:red-road(?:-plaza)?|myeongdong-s(?:igns|treet)))|src\/signs)\.js$/, ['paint-turns']],
  [/^public\/places\/(?:dcc(?:-2|-inside)?|forum-[\w-]+)\.js$/, ['dcc-halls']],
  [/^public\/places\/(?:yeongju-station|sites|shapes)\.js$/, ['yeongju-lift', 'places']],
  [/^(?:scripts\/yeongju-tree-clear\.mjs|scripts\/lib\/(?:yeongju-houses\.mjs|yeongju-ground\.json|r4-north\/(?:seonbichon-outer|okgye|buseoksa|sosu-yard|sosu-museum|museom-houses)\.mjs)|public\/nature\/sosu-ground\.js|public\/models\/heroes\/(?:yeongju-(?:seonbichon-outer|seonbichon-okgye|buseoksa-halls|sosuseowon-yard|sosu-museum)|folk-yeongju-museom-houses)\.glb)$/, ['regional-yeongju-houses', 'nature-details']],
  [/^public\/places\/(?:ueco(?:-2|-inside)?|forum-[\w-]+)\.js$/, ['ueco-halls']],
  [/^public\/nature\/mudeung-(?:ground|columns)\.js$/, ['regional-mudeung', 'nature-details']],
  [/^public\/(?:(?:app-ext\/hyeongje-ground|nature\/(?:maisan-ground|sanbang-ground|rock-domes|index))\.js|data\/nature\/(?:maisan|sanbangsan)\.json)$/, ['regional-maisan', 'regional-sanbangsan', 'regional-hallasan', 'regional-ulsanbawi', 'regional-hyeongjeseom', 'nature-details']],
  [/^public\/(?:nature\/halla-ground\.js|data\/nature\/(?:halla-ground|hallasan-rock)\.json)$/, ['regional-hallasan', 'nature-details']],
  [/^public\/(?:nature\/ulsan-ground\.js|data\/nature\/(?:ulsan-ground|ulsanbawi-rock)\.json)$/, ['regional-ulsanbawi', 'nature-details']],
  [/^(?:public\/people\/|scripts\/people\/cast\.py$|tests\/fixtures\/people-rigs\.json$)/, ['people-faces', 'people-mirror', 'people-feet', 'people-levels', 'people-pictures-grow', 'people-worker-memory', 'people-wardrobe', 'people-winter-extras', 'people-street-fit', 'people-gestures', 'people-street', 'people-lap', 'people-places', 'people-swing', 'people-switch', 'people-roles', 'people-fallback', 'people-loading', 'people-winter-legs']],
  [/^(?:public\/people\/(?:campus|street|walkers|wardrobe)\.js|scripts\/people\/campus-jackets\.mjs|public\/people-packs\/.*)$/, ['campus-students']],
  [/^public\/places\/(?:bexco(?:-2|-inside)?|forum-[\w-]+)\.js$/, ['bexco-halls']],
  [/^public\/traffic-ext\/(?:scooter-people|cycle-rider)\.js$/, ['people-places']],
  [/^(?:public\/places\/[\w-]+\.js|public\/models\/heroes\/bongeunsa\.glb|scripts\/move-bongeunsa-maitreya\.mjs)$/, ['places']],
  [/^public\/places\/(?:places|express-terminal-hall|starfield-library|haebangchon-(?:market|games))\.js$/, ['places-hall']],
  [/^public\/places\/(?:expo-[\w-]+|kintex(?:-2)?|coex-hall(?:-fair)?|gocheok-mesh)\.js$/, ['expo-halls']],
  [/^public\/places\/gocheok(?:-\w+)?\.js$/, ['gocheok-interior']],
  [/^public\/(?:(?:sights|nature)\/banpo(?:-\w+)?\.js|data\/(?:sights|nature)\/banpo\.json)$/, ['sights-banpo']],
  [/^public\/(?:(?:sights|nature)\/hyundai-seoul(?:-\w+)?\.js|data\/(?:sights|nature)\/hyundai-seoul\.json)$/, ['sights-hyundai-seoul']],
  [/^public\/(?:(?:sights|nature)\/mulbit(?:-\w+)?\.js|data\/(?:sights|nature)\/mulbit\.json)$/, ['sights-mulbit']],
  [/^public\/(?:(?:sights|nature)\/pedalo(?:-\w+)?\.js|data\/(?:sights|nature)\/pedalo\.json)$/, ['sights-pedalo']],
  [/^public\/(?:(?:sights|nature)\/picnic(?:-\w+)?\.js|data\/(?:sights|nature)\/picnic\.json)$/, ['sights-picnic']],
  [/^public\/sights\/seoulham(?:-ships)?\.js$/, ['sights-seoulham']],
  // 한강에 뜬 건물: 모양, 자리, 부잔교, 지도에서 뺀 블록
  [/^(?:public\/(?:hanriver\/(?:float-(?:houses|shapes)|river-pack|fleet-mesh|pier-houses|han-water)|nature\/river-floats|traffic-ext\/(?:boat-geometry|moving-solids))\.js|public\/data\/nature\/river-floats\.json|data\/hangang\/float-houses\.json|scripts\/(?:hide-float-buildings|nature\/river-floats|lib\/han-ground)\.mjs)$/, ['float-houses']],
  [/^(?:public\/(?:hanriver\/(?:park-(?:houses|shapes)|float-shapes|river-pack|pier-houses)|traffic-ext\/(?:boat-geometry|moving-solids))\.js|public\/data\/hangang-park-houses\.json|data\/hangang\/park-houses\.json|scripts\/(?:hide-float-buildings|nature\/park-houses|lib\/(?:han-ground|park-houses))\.mjs)$/, ['park-houses']],
  [/^public\/(?:(?:sights|nature)\/seonyudo(?:-\w+)?\.js|data\/(?:sights|nature)\/seonyudo\.json)$/, ['sights-seonyudo']],
  [/^public\/(?:(?:sights|nature)\/seouldal(?:-\w+)?\.js|data\/(?:sights|nature)\/seouldal\.json)$/, ['sights-seouldal']],
  [/^public\/(?:(?:sights|nature)\/seoulsup(?:-\w+)?\.js|data\/(?:sights|nature)\/seoulsup\.json)$/, ['sights-seoulsup']],
  [/^public\/(?:sights|nature)\/insecthouse(?:-room)?\.js$/, ['sights-insecthouse']],
  [/^public\/nature\/seoulsup-halls\.js$/, ['seoul-forest']],
  [/^public\/(?:sights|nature)\/windhill\.js$/, ['nature-windhill']],
  [/^(?:public\/nature\/(?:mountain-courses|hill-walks)\.js|public\/data\/nature\/mountain-courses\.json|scripts\/nature\/mountain-courses\.py)$/, ['nature-mountain-courses']],
  [/^(?:public\/mountains\/[\w-]+\.js|public\/nature\/hill-(?:tops|trails)\.js|data\/mountains\/[\w-]+\.json|scripts\/lib\/mountain-map\.mjs)$/, ['mountain-peaks']],
  [/^public\/(?:journey\/clam-\w+|nature\/dig-pits)\.js$/, ['clam-digging']],  [/^public\/nature\/(?:winter-birds(?:-plan)?|bird-flocks?(?:-shader)?|field-birds?(?:-shape)?)\.js$/, ['nature-winter-birds']],
  [/^public\/nature\/(?:lake-ice|ice-map|ice-plan)\.js$|^data\/shaders\/streamer-shaders\/terrain\.1\.glsl$/, ['nature-lake-ice']],
  [/^public\/nature\/(?:work-boats(?:-\w+)?|sea-farms(?:-plan)?)\.js$/, ['nature-work-boats']],
  [/^public\/nature\/(?:ice-fishing(?:-\w+)?|near|lake-ice|ice-plan)\.js$/, ['nature-ice-fishing']],
  [/^public\/nature\/(?:mud-life(?:-\w+)?|flat-ground)\.js$/, ['nature-mud-life']],
  [/^(?:public\/nature\/(?:flat-(?:ground|walk)|mud-prints|sea|tidal-flats)\.js|public\/swim\/swim\.js|src\/walking\.js|data\/shaders\/streamer-shaders\/terrain\.[01]\.glsl)$/, ['nature-flat-walk', 'nature-mud-prints']],
  [/^public\/nature\/(?:squid-(?:fleet|boats)|tidal-flats)\.js$/, ['nature-squid-boats']],
  [/^(?:public\/nature\/(?:falls-\w+|mainland-falls)\.js|scripts\/nature\/find-fall-lips\.mjs|public\/data\/landmark-tree-clear\.json)$/, ['nature-mainland-falls']],
  [/^public\/nature\/(?:drying-\w+|farmland(?:-\w+)?|hanging(?:-\w+)?|yard-crew(?:-\w+)?)\.js$/, ['nature-drying-racks', 'nature-drying-sheds', 'nature-hanging', 'nature-yard-crew']],
  [/^(?:public\/nature\/sea-farms(?:-\w+)?\.js|public\/data\/nature\/sea-farms\.json)$/, ['nature-sea-farms', 'data-contracts']],
  [/^(?:public\/nature\/(?:tides|tidal-flats|sea)\.js|public\/data\/nature\/tides\.json|scripts\/fit-tides\.mjs|data\/sea\/tide-tables\.json|data\/shaders\/streamer-shaders\/terrain\.[01]\.glsl)$/, ['nature-tides', 'nature-tidal-flats', 'sea-map', 'data-contracts']],
  [/^(?:data\/shaders\/streamer-shaders\/terrain\.1\.glsl|src\/chunk-format\.js)$/, ['farmland-soil']],
  [/^(?:public\/(?:grounds\/|online\/univ-online\.js|places\/gocheok|visit\/places\.js)|src\/landmarks\/(?:ballpark-|parks\/))/, ['kbo-match', 'kbo-room']],
  [/^(?:public\/(?:raceways\/|data\/raceways\/)|data\/raceways\/|scripts\/(?:lib\/raceways\/|(?:bake|fetch)-raceways|clear-raceway-blocks))/, ['raceways-data']],
  [/^(?:public\/(?:grounds\/|data\/grounds\/|waterworks\/sound\.js|visit\/(?:kit|places|rig)\.js|data\/landmarks-meta\.json)|data\/grounds\.json|scripts\/(?:bake-grounds\.mjs|grounds\/)|public\/models\/heroes\/[\w-]*(?:stadium|baseball|ballpark|football|velodrome|suwon-sports-complex)[\w-]*\.glb)/, ['grounds-data', 'grounds-rules', 'grounds-site']],
  [/^(?:public\/(?:skywatch\/|data\/(?:skywatch\/|stars-bsc5\.json|landmarks-meta\.json)|lib\/(?:star-sky|kr-holidays)\.js|models\/heroes\/astro-|visit\/(?:places|kit|rig)\.js)|tests\/lib\/observatory-model\.mjs|src\/sun-pos\.js)/, ['skywatch-almanac', 'skywatch-hours', 'skywatch-site']],
  [/^(?:public\/(?:waterworks\/|data\/waterworks\/|industry\/(?:kit|pool)\.js|nature\/(?:kit|tides)\.js|visit\/(?:places|kit)\.js|traffic-ext\/moving-solids\.js)|scripts\/(?:lib\/)?waterworks(?:-list)?\.mjs|tests\/lib\/waterworks-valley\.mjs|public\/data\/energy\/power-plants\.json|public\/data\/landmark-tree-clear\.json)/, ['waterworks-data', 'waterworks-build', 'waterworks-rules', 'waterworks-site']],
  [/^(?:public\/industry\/[\w-]+\.js|public\/data\/industry\/[\w-]+\.json|data\/industry\/sites\.json|scripts\/(?:bake-industry|industry\/[\w-]+)\.mjs|public\/nature\/kit\.js)$/, ['industry-plants']],
  [/^(?:public\/(?:powersites|industry|energy)\/[\w-]+\.js|public\/data\/powersites\/[\w-]+\.json|public\/data\/(?:energy\/power-plants|nature\/(?:tides|wind-farms))\.json|data\/power\/stations\.json|scripts\/(?:bake-powersites|(?:powersites|industry)\/[\w-]+)\.mjs|public\/nature\/(?:kit|tides)\.js|public\/waterworks\/tide\.js)$/, ['powersites']],
  [/^(?:public\/nature\/wind-farms\.js|public\/data\/nature\/wind-farms\.json|scripts\/bake-wind-farms\.mjs|data\/energy\/turbines-\w+\.csv|src\/tree-wind\.js)$/, ['nature-wind-farms']],
  [/^(?:public\/props-ext\/power-(?:lines|tiles|yards)\.js|public\/data\/power(?:-grid\.json|\/[\w-]+\.bin)|scripts\/bake-power-grid\.mjs|data\/energy\/power-metro\.json)$/, ['power-lines', 'data-contracts']],
  [/^(?:public\/countryside\/(?:index|substation\/[\w-]+)\.js|public\/props-ext\/power-(?:lines|tiles|yards)\.js|public\/nature\/kit\.js|public\/industry\/kit\.js|public\/data\/(?:country\/substations|power-grid)\.json|public\/data\/power\/[\w-]+\.bin|scripts\/(?:(?:bake|reduce)-substations|substations\/[\w-]+)\.mjs|data\/energy\/(?:substations-osm\.json|power-plants-wri\.csv))$/, ['substations', 'data-contracts']],
  [/^(?:public\/props-ext\/(?:trains|timetable\/[\w-]+)\.js|public\/(?:data\/regional-trains|korea\/tt_[-\d_]+)\.json|scripts\/(?:(?:bake|import)-regional-trains|regional-trains\/[\w-]+)\.mjs|data\/transit\/(?:regional-trains|korea-rail-tracks)\.json)$/, ['regional-timetable', 'regional-timetable-data', 'regional-timetable-trains', 'data-contracts']],
  [/^(?:public\/props-ext\/(?:small-stations\/[\w-]+|timetable\/(?:name-board|departure-board|board-sites))\.js|public\/data\/(?:small-stations|regional-trains)\.json|public\/korea\/m_[-\d_]+\.bin|scripts\/(?:bake-small-stations|small-stations\/[\w-]+)\.mjs|data\/transit\/regional-trains\.json)$/, ['small-stations', 'data-contracts']],
  [/^(?:public\/(?:props-ext\/(?:station-level|railways)\.js|korea\/rw_[-\d_]+\.json)|scripts\/(?:bake-regional-platforms|regional-platforms\/[\w-]+)\.mjs)$/, ['regional-platforms', 'regional-trains', 'data-contracts']],
  [/^(?:public\/korea\/m_[-\d_]+\.bin|data\/transit\/station-buildings\.json|scripts\/(?:bake-station-buildings|station-buildings\/[\w-]+)\.mjs)$/, ['station-buildings', 'small-stations']],
  [/^public\/props-ext\/(?:trains|timetable\/[\w-]+|platform-people\/[\w-]+)\.js$/, ['platform-people', 'platform-people-parts']],
  [/^public\/props-ext\/train-models(?:-itx)?\.js$/, ['train-models']],
  [/^public\/nature\/sea-lights\.js$|^public\/data\/world-static\.json$/, ['nature-sea-lights']],
  [/^(?:public\/nature\/solar-parks\.js|public\/data\/solar\/[\w-]+\.bin|public\/data\/nature\/solar-parks\.json|public\/korea\/sg_[\d_-]+\.bin|scripts\/(?:bake-solar-parks|paint-solar-ground)\.mjs|data\/energy\/solar-parks\.json)$/, ['nature-solar-parks', 'data-contracts']],
  [/^(?:public\/props\/(?:tanks|industry|block-yards|metal-roofs)\.js|public\/structs\/storage-tank\.js|public\/korea\/m_[\d_-]+\.bin|scripts\/mark-korea-tanks\.py)$/, ['korea-tanks']],
  [/^(?:public\/props\/(?:greenhouses|metal-roofs)\.js|public\/korea\/m_[\d_-]+\.bin|scripts\/(?:mark-korea-greenhouses|estimate-korea-heights)\.py|data\/places\/korea-large-blocks\.json)$/, ['korea-greenhouses', 'regional-metal-roofs', 'korea-heights-scope', 'korea-overture-buildings', 'korea-overture-nationwide']],
  [/^(?:public\/nature\/(?:farm-districts|farmland(?:-plan)?)\.js|public\/data\/nature\/(?:farmland\.json|farm-districts\.bin)|scripts\/(?:bake-farm-(?:regions|districts)|regional-services\/areas)\.mjs|data\/(?:gov\/korea-sigungu-2025\.json|places\/regional-areas\.json\.gz))$/, ['farm-districts', 'farm-district-loading']],
  [/^(?:public\/nature\/farmland(?:-\w+)?\.js|public\/nature\/salt-pans\.js|public\/data\/nature\/(?:farmland|salt-pans)\.json|scripts\/bake-(?:farm-regions|salt-pans)\.mjs|data\/sea\/salterns\.json|data\/farm\/.+|data\/gov\/korea-sigungu-2025\.json)$/, ['nature-farmland', 'nature-salt-pans', 'data-contracts']],
  [/^public\/(?:nature|sights)\/jamsu\.js$/, ['nature-jamsu', 'seoul-cyclists']],
  [/^public\/(?:(?:sights|nature)\/sixtythree(?:-\w+)?\.js|data\/(?:sights|nature)\/sixtythree\.json)$/, ['sights-sixtythree']],
  [/^public\/(?:(?:sights|nature)\/ttukseom(?:-\w+)?\.js|data\/(?:sights|nature)\/ttukseom\.json)$/, ['sights-ttukseom']],
  [/^(?:public\/sights\/index\.js|public\/props-ext\/sign-extras\.js)$/, ['sights-banpo', 'sights-hyundai-seoul', 'sights-insecthouse', 'sights-mulbit', 'sights-pedalo', 'sights-picnic', 'sights-seonyudo', 'sights-seoulham', 'sights-seouldal', 'sights-seoulsup', 'sights-sixtythree', 'sights-ttukseom']],
  [/^public\/nature\/(?:kit|index)\.js$/, ['nature-far-south', 'countryside-village']],
  [/^(?:public\/countryside\/[\w-]+\.js|public\/data\/country\/(?:v_[\d_-]+\.bin|index\.json)|scripts\/(?:bake-villages\.mjs|lib\/country\/)|tests\/lib\/countryside\.mjs)/, ['countryside-villages', 'countryside-village', 'countryside-yard']],
  // Open grounds outside Seoul: pitches, playgrounds, golf courses, walls and fences.
  [/^(?:public\/grounds\/[\w-]+\.js|public\/data\/grounds\/index\.json|data\/grounds\/.+|scripts\/(?:fetch-overture-grounds\.py|lib\/grounds\/[\w-]+\.mjs)|public\/countryside\/hill\/frame\.js)$/, ['grounds-shared']],
  [/^(?:public\/grounds\/golf\/|public\/data\/grounds\/golf_|scripts\/(?:bake-grounds-golf\.mjs|lib\/grounds\/)|data\/grounds\/golf\.|public\/app-ext\/earcut\.js|public\/countryside\/hill\/(?:frame|seasons)\.js)/, ['grounds-golf']],
  [/^(?:public\/korea\/sg_|scripts\/(?:paint-golf-ground\.mjs|lib\/grounds\/(?:golf\/|ground-paint|clear))|data\/grounds\/golf\.)/, ['grounds-golf-ground']],
  [/^(?:public\/korea\/(?:sg|lc)_|public\/data\/grounds\/(?:pitches|playgrounds)_|scripts\/(?:paint-pitch-ground\.mjs|lib\/(?:korea-landcover|grounds\/ground-paint|grounds\/clear)\.mjs))/, ['grounds-pitches-ground']],
  [/^(?:public\/grounds\/pitches\/|public\/data\/grounds\/pitches_|scripts\/(?:bake-grounds-pitches\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|pitches\/))|data\/grounds\/(?:pitches|tracks)\.)/, ['grounds-pitches', 'grounds-pitches-data', 'grounds-pitches-bake', 'grounds-pitches-yards', 'grounds-barriers-drawn']],
  [/^public\/(?:props\/(?:school|block)-yards|traffic-ext\/school-runs)\.js$/, ['grounds-pitches-yards']],
  [/^(?:public\/grounds\/campuses\/|public\/data\/grounds\/campuses_|scripts\/(?:bake-grounds-campuses\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|campuses\/|points\/place\.mjs))|data\/grounds\/campuses\.|public\/grounds\/(?:stand|drape)\.js|public\/lib\/kr-holidays\.js)/, ['grounds-campuses', 'grounds-campuses-data', 'grounds-campuses-bake']],
  [/^public\/grounds\/(?:campuses|pits)\/(?:real|format|rows)\.js$/, ['grounds-pitches-yards', 'regional-school-yards']],
  [/^(?:public\/grounds\/playgrounds\/|public\/data\/grounds\/playgrounds_|scripts\/(?:bake-grounds-playgrounds\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|playgrounds\/))|data\/grounds\/playgrounds\.|public\/nature\/play-parks\.js)/, ['grounds-playgrounds', 'grounds-playgrounds-bake', 'grounds-barriers-drawn']],
  [/^public\/(?:grounds\/playgrounds\/|props\/(?:apt-grounds|apt-lots|small-parks|block-yards|open-lamps)\.js)/, ['grounds-playgrounds-guess']],
  [/^(?:public\/grounds\/(?:plots|golf|playgrounds)\/|public\/data\/grounds\/(?:plots|pitches|playgrounds)_|scripts\/(?:bake-grounds-(?:plots|playgrounds)\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|plots\/|barriers\/))|data\/grounds\/plots\.|public\/countryside\/(?:dryfield\/|field\/|hill\/|yard\/garden\.js)|public\/nature\/play-parks\.js)/, ['grounds-plots', 'grounds-plots-data', 'grounds-plots-bake']],
  [/^public\/(?:grounds\/plots\/|props\/block-yards\.js)/, ['grounds-plots-guess']],
  [/^(?:public\/grounds\/(?:factories|pits|barriers|motion)\/|public\/grounds\/(?:format|store|drape)\.js|public\/data\/grounds\/factories_|public\/countryside\/(?:workshops\/(?:gate|metal|round)|works\/(?:ground|parts)|town\/(?:forms|goods|calendar)|substation\/transformer|field\/(?:ground|parts))\.js)/, ['grounds-factories']],
  [/^(?:public\/grounds\/(?:factories\/(?:format|real)|pits\/rows)\.js|public\/data\/grounds\/(?:factories|barriers|plots|points|standing|construction|pits)_|scripts\/(?:bake-grounds-factories\.mjs|lib\/(?:korea-(?:cells|landcover)\.mjs|grounds\/(?:[\w-]+\.mjs|factories\/|pits\/(?:plot|taken)\.mjs)))|data\/grounds\/factories\.)/, ['grounds-factories-data', 'grounds-factories-bake']],
  [/^public\/(?:grounds\/factories\/(?:format|real)|props\/block-yards)\.js/, ['grounds-factories-guess']],
  [/^(?:public\/grounds\/pits\/|public\/data\/grounds\/pits_|scripts\/(?:bake-grounds-pits\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|pits\/))|data\/grounds\/(?:pits|relief)\.)/, ['grounds-pits', 'grounds-pits-bake']],
  [/^(?:public\/grounds\/training\/|public\/data\/grounds\/training_|scripts\/(?:bake-grounds-training\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|training\/))|data\/grounds\/(?:yards|relief)\.)/, ['grounds-training', 'grounds-training-bake']],
  [/^(?:public\/grounds\/masts\/|public\/data\/grounds\/masts_|scripts\/(?:bake-grounds-masts\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|masts\/))|data\/grounds\/masts\.|public\/grounds\/stand\.js)/, ['grounds-masts']],
  [/^(?:public\/grounds\/standing\/|public\/data\/grounds\/standing_|scripts\/(?:bake-grounds-standing\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|standing\/))|data\/grounds\/standing|public\/grounds\/stand\.js)/, ['grounds-standing', 'grounds-standing-data']],
  [/^public\/(?:grounds\/standing\/|props\/(?:apt-grounds|apt-lots|block-yards)\.js)/, ['grounds-standing-guess']],
  [/^(?:public\/grounds\/construction\/|public\/data\/grounds\/construction_|scripts\/(?:bake-grounds-construction\.mjs|lib\/(?:korea-landcover\.mjs|grounds\/(?:[\w-]+\.mjs|construction\/)))|data\/grounds\/construction)/, ['grounds-construction', 'grounds-construction-data', 'grounds-construction-bake']],
  [/^(?:public\/korea\/sg_|public\/data\/grounds\/construction_|scripts\/(?:paint-construction-ground\.mjs|lib\/grounds\/ground-paint\.mjs)|data\/grounds\/construction)/, ['grounds-construction-ground']],
  [/^public\/(?:data\/grounds\/|grounds\/[\w-]+\/(?:format|rows|real|taken|sizes)\.js)/, ['grounds-together']],
  [/^(?:public\/grounds\/(?:shore\/|stand\.js)|public\/data\/grounds\/(?:shore|masts|standing|construction|pitches|playgrounds)_|scripts\/(?:bake-grounds-shore\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|shore\/))|data\/grounds\/(?:shore|piers|marinas)\.|public\/(?:countryside\/harbour\/index|props\/sea-walls|hanriver\/port-boats)\.js)/, ['grounds-shore', 'grounds-shore-bake']],
  [/^(?:public\/grounds\/points\/|public\/data\/grounds\/points_|scripts\/(?:bake-grounds-points\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|points\/))|data\/grounds\/points)/, ['grounds-points', 'grounds-points-data', 'grounds-points-guess']],
  // A landmark can reserve a place that already holds a street fixture.
  [/^scripts\/(?:lib\/grounds\/barriers\/elsewhere\.mjs|regional-landmarks\/bespoke\/haeundae-(?:westin-josun|grand-josun|paradise-busan|pale-de-cz)\.json)$/, ['grounds-points-data']],
  [/^public\/props\/(?:open-lamps|small-parks|promenades|river-parks|downtown-lamps|block-yards)\.js/, ['grounds-points-guess']],
  [/^(?:public\/grounds\/dams\/|public\/data\/grounds\/dams_|scripts\/(?:bake-grounds-dams\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|dams\/))|data\/grounds\/dam|tests\/lib\/dam-valley\.mjs)/, ['grounds-dams', 'grounds-dams-data']],
  [/^(?:public\/grounds\/rides\/|public\/data\/grounds\/rides_|scripts\/(?:bake-grounds-rides\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|rides\/))|data\/grounds\/(?:parks|courses|coasters|ride))/, ['grounds-rides', 'grounds-rides-coasters', 'grounds-rides-data', 'grounds-rides-bake']],
  [/^(?:public\/korea\/sg_|public\/data\/grounds\/rides_|scripts\/(?:paint-rides-ground\.mjs|lib\/grounds\/ground-paint\.mjs))/, ['grounds-rides-ground']],
  [/^(?:public\/grounds\/(?:orchards\/|plots\/(?:vines|gear)\.js|pits\/rows\.js|stand\.js)|public\/data\/grounds\/orchards_|scripts\/(?:bake-grounds-orchards\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|orchards\/|pits\/|plots\/room))|data\/grounds\/orchards\.|public\/(?:nature\/farmland-plan\.js|data\/nature\/farm))/, ['grounds-orchards', 'grounds-orchards-data', 'grounds-orchards-bake']],
  [/^public\/(?:grounds\/(?:orchards\/|(?:store|format|square-index)\.js$|pits\/rows\.js$)|data\/grounds\/(?:orchards_|index\.json$)|nature\/farmland-plan\.js$)/, ['grounds-orchards-index']],
  [/^public\/(?:grounds\/(?:(?:barriers|campuses|factories|plots)\/|(?:store|format|square-index|pits\/rows)\.js$)|data\/grounds\/(?:(?:barriers|campuses|factories|plots)_|index\.json$))/, ['grounds-square-index']],
  [/^(?:public\/korea\/sg_|public\/nature\/farmland\.js|public\/data\/grounds\/orchards_|scripts\/(?:paint-orchards-ground|bake-grounds-orchards|lib\/grounds\/ground-paint)\.mjs|data\/grounds\/orchards\.)/, ['grounds-orchards-ground']],
  [/^public\/(?:countryside\/people\/|grounds\/orchards\/)/, ['countryside-orchard-pickers']],
  [/^public\/countryside\/people\//, ['countryside-people', 'countryside-players', 'countryside-players-games', 'countryside-grounds-hours', 'countryside-grounds-people', 'countryside-grounds-work']],
  [/^public\/(?:grounds\/(?:pitches|golf)\/|data\/grounds\/(?:pitches|golf)_)/, ['countryside-players', 'countryside-players-games', 'uses-play']],
  [/^public\/(?:grounds\/(?:playgrounds|plots|training|points|standing|shore|construction|pits|rides)\/|data\/grounds\/)/, ['countryside-grounds-people', 'countryside-grounds-work']],
  [/^public\/(?:uses\/|grounds\/(?:rides|training|playgrounds|points|standing)\/|nature\/play-parks\.js)/, ['uses-rules', 'uses-play', 'uses-rides', 'uses-school', 'uses-moves']],
  [/^public\/(?:grounds\/(?:motion|construction|rides|training|pits|standing|shore|farms)\/|nature\/(?:kit|index)\.js|data\/grounds\/)/, ['grounds-motion', 'grounds-motion-ways', 'grounds-motion-world']],
  [/^(?:public\/grounds\/(?:farms\/|pits\/rows|golf\/surface|barriers\/lay)|public\/data\/grounds\/farms_|scripts\/(?:bake-grounds-farms\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|farms\/|pits\/))|data\/grounds\/farms|public\/countryside\/(?:animals\/(?:farmyards|sheds)|works\/(?:ground|parts)|town\/forms|field\/parts)\.js|tests\/lib\/grounds-farms\.mjs)/, ['grounds-farms', 'grounds-farms-data', 'grounds-farms-bake']],
  [/^(?:public\/korea\/sg_|scripts\/paint-farms-ground\.mjs|scripts\/lib\/grounds\/ground-paint\.mjs)/, ['grounds-farms-bake']],
  [/^(?:public\/grounds\/barriers\/|public\/data\/grounds\/barriers_|scripts\/(?:bake-grounds-barriers\.mjs|lib\/grounds\/(?:[\w-]+\.mjs|barriers\/))|data\/grounds\/barrier)/, ['grounds-barriers', 'grounds-barriers-data', 'grounds-barriers-yards', 'grounds-barriers-drawn']],
  [/^public\/countryside\/village\//, ['countryside-village']],
  [/^public\/countryside\/yard\//, ['countryside-yard']],
  [/^public\/countryside\/field\//, ['countryside-field']],
  [/^public\/countryside\/hill\//, ['countryside-hill']],
  [/^public\/countryside\/roadside\//, ['countryside-roadside']],
  [/^(?:public\/(?:fivedays\/|data\/country\/fivedays(?:-pitches)?\.json)|data\/fivedays\/|scripts\/(?:bake-fivedays\.mjs|lib\/fivedays\/))/, ['fivedays-places', 'fivedays-plan', 'fivedays-stalls', 'fivedays-stream']],
  [/^(?:public\/countryside\/(?:harbour\/|compact\.js)|public\/data\/country\/harbours\.json|data\/sea\/fishing-shores\.json|scripts\/(?:bake-country-harbours\.mjs|lib\/country\/fishing-shores\.mjs|import_fishing_shores\.py)|tests\/fishing-shores\.py)/, ['countryside-harbour']],
  [/^public\/countryside\/(?:stream|field|hill|roadside|village|harbour)\//, ['countryside-stream']],
  [/^(?:public\/countryside\/town\/(?:index\.js|postal)|public\/data\/(?:country\/towns\.json|parcel-codes\/)|scripts\/postal-game\/)/,
    ['postal-game', 'postal-game-ui', 'data-contracts']],
  [/^(?:public\/countryside\/(?:town|village)\/|public\/data\/country\/towns\.json|scripts\/(?:bake-country-towns\.mjs|lib\/country\/town-))/, ['countryside-town', 'town-board']],
  [/^(?:public\/(?:countryside\/town\/|data\/country\/(?:towns|yard-records)\.json)|scripts\/regional-services\/(?:import-machinery\.py|yard-)|data\/places\/(?:machinery-stock|official-machinery|regional-town-parts|regional-areas)\.)/,
    ['yard-records', 'yard-guide']],
  [/^(?:public\/countryside\/(?:cemetery\/|hill\/(?:frame|seasons)\.js|compact\.js)|public\/data\/country\/cemeteries\.json|public\/korea\/sg_[\d_-]+\.bin|scripts\/(?:bake-country-cemeteries\.mjs|paint-cemetery-ground\.mjs|lib\/country-stops\/))/, ['countryside-cemetery']],
  [/^(?:public\/countryside\/(?:springs\/|compact\.js|village\/(?:forms|roofs)\.js)|public\/industry\/(?:air|rules)\.js|public\/data\/country\/springs\.json|scripts\/(?:bake-country-springs\.mjs|lib\/country-stops\/))/, ['countryside-springs']],
  [/^(?:scripts\/lib\/country-stops\/|scripts\/build-korea-bus-stops\.mjs)/, ['country-stop-names']],
  [/^(?:public\/countryside\/paddy\/|public\/nature\/farmland(?:-\w+)?\.js|data\/shaders\/streamer-shaders\/terrain\.[01]\.glsl)/, ['countryside-paddy']],
  [/^(?:public\/countryside\/(?:animals|yard)\/|public\/data\/country\/ranches\.json|data\/country-animals\/|scripts\/bake-country-ranches\.mjs|public\/nature\/farmland(?:-\w+)?\.js|tests\/lib\/country-animals\.mjs)/, ['countryside-animals']],
  [/^(?:public\/beaches\/|public\/beach\/(?:sites\/|season\.js)|public\/data\/country\/beaches\.json|data\/beaches\/|scripts\/(?:bake-beach-shores\.mjs|lib\/beaches\/))/, ['beach-shores', 'beach-sea', 'beach-pieces', 'beach-life', 'data-contracts']],
  [/^(?:public\/workshops-kr\/|public\/data\/country\/crafts\.json|data\/workshops\/|scripts\/(?:bake-workshops-kr\.mjs|lib\/(?:workshops-kr|retreats)\/)|public\/countryside\/people\/(?:body|dress|figures|motion|poses|skeleton)\.js|public\/retreats\/)/, ['workshops-kr-rules', 'workshops-kr-places']],
  [/^(?:public\/gardens\/|public\/retreats\/(?:places|calendar|stand|wood|forest\/gate)\.js|public\/data\/(?:country\/gardens|landmark-tree-clear)\.json|data\/gardens\/|scripts\/(?:(?:bake-gardens|fetch-garden-maps)\.mjs|lib\/(?:gardens|retreats)\/)|public\/countryside\/(?:animals|people)\/|public\/lib\/tree-season\.js)/, ['gardens-places', 'gardens-bloom', 'gardens-shapes', 'gardens-zoo', 'countryside-animals', 'countryside-people']],
  [/^src\/(?:streamer|chunk-decode|meter-mesh|survey-surface)\.js$/, ['terrain-steps']],
  [/^(?:public\/temples\/|public\/data\/country\/temples\.json|data\/temples\/|scripts\/(?:bake-temples\.mjs|lib\/temples\/)|public\/journey\/bell-core\.js|public\/lib\/kr-holidays\.js)/, ['temples-day', 'temples-places', 'temples-shapes', 'temples-live', 'temples-cost']],
  [/^(?:public\/retreats\/|public\/data\/country\/retreats\.json|data\/retreats\/|scripts\/(?:bake-retreats\.mjs|lib\/retreats\/)|public\/countryside\/stream\/(?:calendar|parts)\.js|public\/industry\/air\.js)/, ['retreats-calendar', 'retreats-places', 'retreats-shapes']],
  [/^(?:public\/countryside\/(?:works|field)\/|public\/countryside\/town\/(?:forms|goods|truck)\.js|public\/props\/block-yards\.js|public\/data\/(?:country\/works\.json|works-veh\/)|scripts\/(?:bake-rural-works\.mjs|rural-works\/|small-stations\/(?:tiles|pick-building)\.mjs|lib\/country\/(?:town-)?ground\.mjs))/, ['countryside-works']],
  [/^scripts\/lib\/country-stops\/clear\.mjs$/, ['countryside-termini', 'countryside-relics']],
  [/^(?:public\/countryside\/(?:termini|works|field)\/|public\/countryside\/(?:village\/stones|roadside\/mirror)\.js|public\/traffic-ext\/parked-spots\.js|public\/data\/(?:country\/(?:termini|works)\.json|turn-veh\/|depot-veh(?:-[23])?\/)|scripts\/(?:bake-bus-termini\.mjs|bus-termini\/|rural-works\/(?:land|satellite)\.mjs|lib\/country-stops\/))/, ['countryside-termini']],
  [/^(?:public\/countryside\/(?:relics\/|works\/yards\.js|field\/ground\.js|village\/forms\.js)|public\/heritage-kr\/(?:place\.js|stone\.js|parts\/|kinds\/(?:beacon|dolmen|gate|stele)\.js)|public\/data\/country\/relics\.json|scripts\/(?:bake-country-relics\.mjs|relics\/|rural-works\/land\.mjs|lib\/country-stops\/))/, ['countryside-relics']],
  [/^(?:public\/countryside\/(?:freight|works)\/|public\/countryside\/workshops\/(?:stacks|metal|station)\.js|public\/countryside\/animals\/(?:beasts|loft)\.js|public\/countryside\/town\/(?:goods|truck|calendar)\.js|public\/fivedays\/calendar\.js|public\/data\/country\/(?:freight|works|workshops)\.json|scripts\/(?:bake-freight\.mjs|freight\/|rural-works\/|lib\/country-stops\/|lib\/grounds\/pits\/taken\.mjs))/, ['countryside-freight']],
  [/^(?:public\/countryside\/birds\/|public\/data\/country\/birds\.json|data\/country-birds\/|scripts\/bake-country-birds\.mjs)/, ['countryside-birds']],
  [/^(?:public\/countryside\/(?:dryfield|paddy)\/|public\/nature\/farmland(?:-\w+)?\.js|data\/shaders\/streamer-shaders\/terrain\.[01]\.glsl)/, ['countryside-dryfield']],
  [/^(?:public\/countryside\/(?:workshops|town)\/|public\/data\/country\/workshops\.json|scripts\/(?:bake-country-works\.mjs|lib\/country\/works-))/, ['countryside-workshops', 'data-contracts']],
  [/^public\/countryside\/(?:between\.js|(?:people|animals)\/index\.js)$/, ['countryside-between', 'countryside-people', 'countryside-animals']],
  [/^(?:public\/countryside\/(?:people|village|yard|field|paddy|hill|harbour|stream|animals)\/|public\/nature\/farmland-plan\.js|tests\/lib\/country-people\.mjs)/, ['countryside-people']],
  [/^(?:public\/countryside\/(?:irrigation|field|paddy)\/|public\/data\/country\/irrigation\.json|scripts\/(?:bake-country-irrigation\.mjs|lib\/country\/irrigation-))/, ['countryside-irrigation', 'data-contracts']],
  [/^(?:public\/countryside\/ponds\/|public\/data\/country\/ponds\.json|scripts\/(?:bake-country-ponds\.mjs|lib\/country\/(?:ponds-|open-country)))/, ['countryside-ponds', 'data-contracts']],
  [/^(?:public\/countryside\/houses\/|public\/data\/country\/houses\.json|scripts\/(?:bake-country-houses\.mjs|lib\/country\/(?:houses-|open-country)))/, ['countryside-houses', 'data-contracts']],
  [/^(?:public\/countryside\/(?:sound|paddy|animals|birds|village|hill|field)\/|public\/sfx\/|public\/heritage-kr\/tiles\.js)/, ['countryside-sound']],
  // Falls and lighthouses: water, ice and beams share modules of the nature system, places are checked against the map.
  [/^public\/(?:waterfalls\/|nature\/(?:jeju-falls|ice-plan)\.js|waterworks\/sound\.js|data\/world-static\.json)/, ['waterfalls']],
  [/^public\/(?:lighthouses\/|nature\/(?:sea-lights|kit)\.js|visit\/places\.js)/, ['lighthouses', 'nature-sea-lights']],
  // Ships, aircraft and engines to walk round: shapes on the nature kit, decks on the solids of boats, places checked against the map.
  [/^public\/(?:exhibits\/|nature\/kit\.js|traffic-ext\/moving-solids\.js|museums\/(?:rules|text)\.js|skywalks\/walkers\.js)/, ['exhibits']],
  // Footbridges: the tests read the baked table and the land cover, and build on the kit and the walked strips of the nature system.
  // Folk performances: the yards share crowd, rig and calendar of the eastern sights.
  [/^public\/(?:stages\/|visit\/(?:rig|places|east\/(?:site|crowd|when|sound|people))\.js|lib\/kr-holidays\.js$|data\/world-static\.json$)/, ['stages']],
  [/^(?:public\/(?:walkin|lithouses|data\/lithouses)\/|data\/lithouses\/|scripts\/bake-lithouses\.mjs$)/, ['literature-house']],
  [/^(?:public\/(?:walkin|museums|data\/museums)\/|data\/museums\/|scripts\/bake-museums\.mjs|public\/nature\/kit\.js$|public\/lib\/kr-holidays\.js$|public\/traffic-ext\/moving-solids\.js$|public\/interact\/indoor-ui\.js$|public\/visit\/(?:kit|east\/when)\.js$)/, ['museums', 'museums-build']],
  [/^(?:public\/(?:walkin|caves|data\/caves)\/|data\/caves\/|scripts\/bake-caves\.mjs|public\/nature\/kit\.js$|public\/lib\/kr-holidays\.js$|public\/waterworks\/sound\.js$|public\/interact\/indoor-ui\.js$|public\/visit\/(?:kit|east\/when)\.js$)/, ['caves', 'caves-build']],
  [/^(?:public\/(?:skywalks|data\/skywalks)\/|data\/skywalks\/|scripts\/bake-footbridges\.mjs|public\/nature\/kit\.js$|public\/traffic-ext\/moving-solids\.js$|public\/visit\/(?:rig|kit|east\/(?:when|glow))\.js$)/, ['skywalks', 'skywalks-build']],
  // Local facilities for independent district circuits and unlocked walks.
  [/^(?:public\/journey\/(?:district-(?:tour|walk|sites)|city-data\.js|regional-pass\/access\/ranking\.js)|public\/data\/(?:walk-local|parking-std)\/|scripts\/regional-access\/(?:district-sites|district-tours|sources|points|designated)\.mjs$)/,
    ['district-sites','district-sites-ui']],
  [/^(?:data\/(?:gov\/korea-sigungu-2025\.json|parking-standard\/meta\.json|places\/(?:portal-regions|regional-restrooms|relay-designated|regional-areas)\.json(?:\.gz)?)|scripts\/regional-relay\/(?:districts|geography)\.mjs|public\/traffic-ext\/parking-lots-tile\.js)$/,
    ['district-sites','district-sites-ui']],
  // Heritage sites and old trees outside Seoul, drawn by the nature system.
  [/^(?:data\/heritage\/(?:protected-trees|tree-coordinate-repairs)\.csv|scripts\/journey\/tree-(?:directory|register)\.mjs|public\/data\/(?:tree-local\/|heritage-kr\/t_))/,
    ['tree-coordinate-repairs', 'tree-directory', 'district-walk-data']],
  [/^(?:public\/(?:heritage-kr|data\/heritage-kr)\/|scripts\/heritage-kr\/|data\/heritage\/|public\/nature\/(?:index|kit)\.js$)/, ['heritage-kr', 'heritage-kr-temple', 'heritage-kr-figures', 'heritage-kr-timber', 'heritage-kr-earth', 'heritage-kr-trees', 'data-contracts']],
  // The same ground modules serve Seongdong Xi Riverview in Yongdap-dong.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|yongdap-[a-z]+|kit)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/yongdap-ground\.bin|scripts\/(?:imun-estates|yongdap-estate)\/|scripts\/lib\/seoul-new-estates\.json|public\/chunks\/c_12_(?:-1|0)\.bin|public\/data\/site-(?:veh|big)\/p_1_(?:-1|0)\.bin)/, ['yongdap-estate', 'park-range']],
  // Ground, planting and furniture of the new estates of Imun and Hwigyeong.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|kit|surfaces|play-parks|forestpath-shapes)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/imun-ground\.bin|scripts\/imun-estates\/)/, ['imun-estates', 'park-range']],
  // The same for Daejo 1, which uses their modules and their build step.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|daejo-[a-z]+|kit)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/daejo-ground\.bin|scripts\/(?:imun|daejo)-estates?\/|scripts\/lib\/seoul-new-estates\.json|public\/chunks\/c_-10_-1[01]\.bin)/, ['daejo-estate', 'park-range']],
  // The same for Deungchon 1, with the outer walls of its blocks.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|deungchon-[a-z]+|kit)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/deungchon-ground\.bin|scripts\/(?:imun-estates|deungchon-estate)\/|scripts\/lib\/seoul-new-estates\.json|public\/chunks\/c_-2(?:1_[34]|2_3)\.bin)/, ['deungchon-estate', 'park-range']],
  // Haengdang 7, on a platform of its own, uses their modules and their build step.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|haengdang-[a-z]+|kit)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/haengdang-ground\.bin|scripts\/(?:imun-estates|haengdang-estate)\/|scripts\/lib\/seoul-new-estates\.json|public\/chunks\/(?:c_10_[12]|height_5_[01])\.bin)/, ['haengdang-estate', 'park-range']],
  // And for Trinione in Banpo, which also takes two pieces from Daejo 1.
  [/^(?:public\/(?:nature\/(?:imun-[a-z]+|daejo-shapes|trinione-[a-z]+|kit)|lib\/(?:imun-range|park-range)|props-ext\/park-planting|props\/underground-areas)\.js|public\/data\/nature\/trinione-ground\.bin|scripts\/(?:imun-estates|banpo-estate)\/|scripts\/lib\/seoul-new-estates\.json|data\/seoul-sites\/|public\/chunks\/c_[12]_14\.bin)/, ['trinione-estate', 'park-range']],
  [/^public\/(?:nature|data\/nature)\//, ['nature-details']],
  [/^public\/app-ext\/han-river\.js$/, ['banpo-fountain-season', 'sights-banpo']],
  [/^public\/(?:hanriver\/(?:pool-season|han-water)\.js|data\/hangang-pools\.json)$/, ['hangang-pool-season']],
  [/^(?:public\/(?:nature\/river-rows\.js|structs\/(?:river-path-colours|road-structs)\.js|lib\/park-range\.js|data\/nature\/river-rows\.json|chunks\/(?:c_(?:2[45]_[1-5]|-[12]_1[01]|[01]_1[13])|height_(?:12_[12]|-1_5|0_[56]))\.bin)|scripts\/nature\/river-rows\.mjs)$/, ['river-rows']],
  [/^public\/lib\/aside(?:-worker)?\.js$/, ['aside', 'nature-details', 'hero-signs']],
  [/^public\/props-ext\/(?:alley-life|shop-ac)\.js$/, ['street-layout-slices']],
  [/^public\/props\/shop-fronts\.js$/, ['car-free-near']],
  [/^src\/(?:signs|sign-glyphs|sign-view)\.js$/, ['sign-letters', 'sign-parts']],
  [/^src\/landmarks\/(?:index|skyline)\.js$/, ['landmark-far-sleep']],
  [/^src\/landmarks\/(?:index|skyline|glass-paint)\.js$/, ['landmark-far-residency', 'landmark-skyline']],
  [/^public\/lib\/corner-rows\.js$/, ['landmark-far-residency']],
  [/^src\/surface-highlights\.js$/, ['landmark-skyline']],
  [/^src\/(?:landmarks\/index|surface-highlights)\.js$/, ['dmc-mbc']],
  [/^public\/traffic-ext\/(?:nightlife|regional|school-runs)\.js$/, ['traffic-calendar']],
  [/^public\/lib\/(?:canvas-(?:rest|encode)|strip-upload)\.js$/, ['canvas-rest', 'metro-sign-rest', 'strip-upload']],
  [/^public\/lib\/(?:fresh-sheet|strip-upload)\.js$|^public\/app-ext\/subway\.js$/, ['fresh-sheet']],
  // Front doors set the on-foot journey targets. The travel bake keeps track distances separate.
  [/^public\/journey\/rail-data\.js$/, ['city-discovery', 'journey-coverage']],
  [/^(?:public\/journey\/rail-(?:ledger|data\.|core\.|transfer-picker\.)|scripts\/journey\/rail(?:-ledger|_(?:history|ledger|sources)\.py))/, ['rail-ledger']],
  [/^public\/journey\/rail-(?:expedition|ledger|data\.|core\.|transfer-core\.)/, ['rail-expedition-play', 'rail-expedition-quiz', 'rail-expedition-routes', 'rail-expedition-state']],
  [/^(?:public\/journey\/(?:metro-services\/|metro-(?:core|data)\.js)|scripts\/metro-services\/|data\/amenities\/metro-services\.json)/, ['metro-services', 'metro-services-ui', 'metro-collector']],
  [/^(?:public\/journey\/rail-(?:data|points)\.js|scripts\/(?:bake-rail-travel|regional-trains\/(?:bake-|pack-)?forecourts)\.mjs|data\/transit\/rail-fronts\.json)$/, ['rail-atlas', 'rail-travel', 'rail-journey-exits', 'rail-forecourts']],
  [/^public\/(?:data\/small-stations\.json|props-ext\/small-stations\/(?:data|mesh)\.js)$/, ['rail-forecourts']],
  [/^public\/metro\/rail-hubs\.js$/, ['rail-travel', 'rail-journey-exits', 'city-discovery', 'rail-atlas']],
  [/^(?:scripts\/lib\/rail-(?:services(?:-regional)?|stations-regional)\.mjs|research\/nationsim\/data\/regional_rail\.json)$/, ['rail-travel']],
  [/^public\/metro\/metro-(?:hall|path)\.js$/, ['metro-entrance-turns']],
  [/^public\/nav\/nav\.js$/, ['nav', 'nav-routes', 'nav-crosswalk', 'module-versions']],
  [/^public\/metro\/metro-signs\.js$/, ['metro-sign-rest']],
  [/^(?:src\/(?:frame-block|main)\.js|scripts\/vite-(?:three-lean|glsl-minify)\.mjs)$/, ['frame-block', 'shader-shelf']],
  [/^public\/ui\/read-target\.js$/, ['read-target', 'stripped-three-calls']],          // stills read a frame later on WebGL2
  [/^(?:public\/lib\/geometry-rest\.js|src\/spent\.js|scripts\/vite-three-lean\.mjs)$/, ['geometry-rest', 'webgpu-memory']],
  [/^scripts\/(?:three-plain-rows|vite-three-lean|vite-webgpu)\.mjs$/, ['three-plain-rows', 'geometry-rest', 'webgpu-memory']],
  [/^public\/mobile\/mobile\.js$/, ['phone-quality']],
  [/^(?:public\/app-ext\/first-files\.js|src\/(?:glb-lite|steady-fetch|props\/rooftop-props)\.js)$/, ['first-files']],
  [/^(?:public\/(?:app-ext\/crossing\.js|data\/frontier\.bin)|src\/(?:region-travel|streamer)\.js)$/, ['region-no-answer']],
  [/^src\/(?:startup|region-travel)\.js$/, ['first-street']],
  [/^(?:src\/fleet\/(?:packed-shape|models)\.js|public\/traffic-ext\/sign-wheel\.js|public\/models\/traffic-pack\.fmb)$/, ['packed-shapes', 'car-draw']],
  [/^public\/lib\/(?:ground-scans|picture-strips)\.js$/, ['ground-scans']],
  [/^public\/textures\/scan_|^src\/pbr-textures\.js$/, ['pbr-textures', 'ground-scans', 'surface-scans']],
  [/^(?:scripts\/pack-chunks-v2\.mjs|public\/i18n\/i18n\.js|src\/districts\.js|index\.html)$/, ['start-pack']],
  [/^public\/models\/heroes\/palace-gate-/, ['daehanmun', 'palace-gates']],
  [/^public\/palaces\/(?:wall|entrances|frontages|sites)\.js$|^public\/models\/khs\/fence\.glb$/, ['palace-wall']],
  [/^(?:public\/palaces\/delivery|src\/palace-guide|public\/lib\/picture-release)\.js$/, ['palace-delivery', 'picture-release']],
  [/^public\/(?:lib\/(?:tex-pack|picture-stream)|palaces\/(?:delivery|frontages))\.js$|^src\/palace-guide\.js$/, ['picture-stream', 'palace-delivery', 'webgpu-memory']],
  [/^(?:src\/builder-rest\.js|public\/props-ext\/street-tree-work\.js|public\/lib\/tex-pack\.js|scripts\/vite-three-lean\.mjs)$/, ['phone-memory', 'geometry-rest', 'tex-fixed-storage']],
  [/^public\/lib\/tex-pack\.js$/, ['packer-direct3d']],
  [/^(?:public\/sfx\/(?:reacts\/|street-reacts\.js|street\.js|manifest\.json)|scripts\/sfx\/build_reaction_sounds\.py)/, ['street-reacts-sound', 'street-sound', 'sfx']],
  [/^public\/npc\/(?:npc-places|motion-pick|walk-style)\.js$/, ['people-street', 'people-winter-extras']],
  [/^(?:scripts\/motion\/|public\/(?:avatar\/motion-clips\.js|npc\/motion-pick\.js|avatar-assets\/motion\.bin)$|tests\/fixtures\/motion-rigs\.json$)/, ['motion-pipeline', 'motion-clips']],
  [/^(?:src\/(?:chunk-worker|streamer|station-spans|korea-stream)\.js|public\/app-ext\/korea-stream\.js|tools\/pc\/(?:tile|world\/(?:terrain|local-worker))\.mjs)$/, ['pc-chunk-inputs', 'pc-ground-retry']],
  [/^tools\/pc\/(?:sync\.mjs|runtime-files\.json)$/, ['pc-sync']],
  [/^(?:tools\/pc\/world\/(?:terrain|region-cache|map-tiles|prepare-map|visits|survey-live)\.mjs|public\/app-ext\/korea-stream\.js)$/, ['pc-map-tiles']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:rail-(?:sites|geometry|source)|site-surfaces))\.mjs|public\/(?:props-ext\/(?:railways|trains)|app-ext\/north-world)\.js|tests\/pc-rail-fixture\.mjs)$/, ['pc-rail-sites']],
  [/^(?:tools\/pc\/(?:tile|world\/rail-(?:sites|geometry|source|platforms))\.mjs|public\/props-ext\/railways\.js|tests\/pc-rail-fixture\.mjs)$/, ['pc-rail-platforms']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:ped-(?:streets|surface)|site-surfaces))\.mjs|public\/props\/(?:ped-streets[^/]*|shop-alley-(?:kit|shapes))\.js|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-ped-streets']],
  [/^(?:tools\/pc\/world\/(?:handsets|wear|dresser|person|passer|models|walk-clips|dress-worker|survey-people|city)\.mjs|public\/people\/(?:props|poser)\.js|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:Handsets|Facewear|CrowdLook|Faces)\.h|Koop(?:Handset|Crowd|Facewear)Layer\.h|KoopLive\.cpp))$/, ['pc-handsets']],
  [/^(?:tools\/pc\/world\/(?:building-(?:source|overlap|service|surfaces)|shop-rooms|tile-geometry)\.mjs|src\/(?:streamer|chunk-format)\.js)$/, ['pc-building-overlap']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:water-(?:sources|walks|fittings)|terrain|local-worker|road-surface))\.mjs|public\/(?:app-ext\/korea-stream|props\/skywalks-data)\.js|src\/track-index\.js)$/, ['pc-water-walks']],
  [/^(?:tools\/pc\/(?:tile|world\/road-(?:surface|covers|insets))\.mjs|public\/props-ext\/road-covers\.js|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-road-covers']],
  [/^(?:scripts\/lib\/(?:park-props\/(?:kit|structures|furniture)|fittings-mesh)\.mjs|tools\/pc\/(?:tile|world\/(?:park-(?:sites|fixtures|seats|clearance|clearings|ground|paving|bank|craft|ship)|site-geometry|ped-surface))\.mjs|public\/props\/(?:small-parks(?:-data)?|plaza-sites)\.js|src\/street-props\.js)$/, ['pc-park-sites','pc-yard-sites']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:road-(?:edges|surface)|water-walks|bridge-paint))\.mjs|src\/(?:streamer|chunk-worker|chunk-format)\.js|apps\/unreal\/Source\/KOOPWorld\/Public\/KoopRoad\.h)$/, ['pc-road-edges']],
  [/^(?:tools\/pc\/world\/(?:yard-(?:sites|fittings)|block-yards)\.mjs|public\/props\/(?:apt-lots|block-yards)\.js|src\/districts\.js)$/, ['pc-yard-sites']],
  [/^(?:tools\/pc\/(?:unreal|world\/(?:landmark-pines|tree-art|tree-cards|heritage-art))\.mjs|public\/(?:props-ext\/street-trees\.js|textures\/street_twigs\.webp))$/, ['pc-landmark-pines']],
  [/^(?:apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:StreetLight|SiteLamps)\.h|KoopLive\.cpp)|tools\/pc\/world\/(?:park-sites|park-fixtures|yard-sites|block-yards|site-geometry|lane-lamps)\.mjs|tests\/pc-site-lamps\.cpp)$/, ['pc-site-lamps']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:lane-lamps|lamps|site-surfaces))\.mjs|public\/props\/(?:downtown|open)-lamps\.js)$/, ['pc-lane-lamps']],
  [/^(?:tools\/pc\/(?:tile|world\/path-lights)\.mjs|public\/(?:app-ext\/rooftops\.js|data\/seoul-community-props\.json))$/, ['pc-path-lights']],
  [/^(?:apps\/unreal\/Source\/KOOPWorld(?:\/(?:Public\/Koop(?:CanopyOcclusion|Surfaces)\.h|KoopCanopyLayer\.h|KoopLive\.cpp)|Editor\/KoopMaterials\.h)|tests\/pc-canopy-occlusion\.cpp)$/, ['pc-canopy-occlusion']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:bridge-paint|water-walks|road-surface|yard-(?:sites|fittings)))\.mjs|src\/(?:streamer|chunk-format)\.js|data\/shaders\/streamer-shaders\/road\.1\.1\.glsl)$/, ['pc-bridge-paint']],
  [/^(?:tools\/pc\/(?:unreal|ue-mesh|world\/(?:civic-fronts|landmark-pines|surface-library))\.mjs|scripts\/(?:lib\/(?:heritage-park-kit|modern-kit)|gen-gwangju-yangdong-market|regional-landmarks\/chungcheong\/[^/]+)\.mjs|apps\/unreal\/(?:Source\/KOOPWorld(?:Editor\/Koop(?:Materials\.h|BakeCommandlet\.cpp)|\/Public\/KoopSurfaces\.h)|BuildTools\/(?:prepare|shaders)\.py)|public\/textures\/shop_rooms_albedo\.webp)$/, ['pc-civic-fronts']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:sea-lights|region))\.mjs|public\/nature\/sea-lights\.js|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/(?:Public\/KoopSeaLights\.h|KoopSeaLightLayer\.h|KoopLive\.cpp)))$/, ['pc-sea-lights']],
  [/^(?:tools\/pc\/world\/(?:(?:test-)?compact-outfit|native-nearby|layers|survey-people)\.mjs|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:CompactOutfit|Outfit|Layers)\.h|KoopCrowdLayer\.h))$/, ['pc-compact-outfit']],
  [/^(?:tools\/pc\/world\/(?:(?:test-)?walk-clips|walk-table|layers|survey-people|crowd-motion)\.mjs|public\/(?:avatar\/motion-clips|npc\/walk-style)\.js|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:Walks|Layers)\.h|KoopCrowdLayer\.h))$/, ['pc-walk-clips']],
  [/^(?:tools\/pc\/world\/(?:survey-live|physics)\.mjs|public\/structs\/walk-camera\.js|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/KoopWalkSight\.h|KoopWalkLayer\.h|KoopLive\.cpp))$/, ['pc-walk-sight']],
  [/^(?:tools\/pc\/world\/(?:passer(?:-surface)?|walk-(?:clips|table)|layers|art)\.mjs|apps\/unreal\/Source\/KOOPWorld(?:Editor\/Koop(?:PasserMaterial|Materials)\.h|\/(?:Public\/Koop(?:Passers|PosePrefetch|PoseWindow|Walks|Layers)\.h|Koop(?:Passer|Crowd)Layer\.h|KoopLive\.cpp)))$/, ['pc-passers']],
  [/^(?:tools\/pc\/world\/(?:wind-(?:farms|block)|art|layers|survey-live)\.mjs|public\/(?:nature\/wind-farms\.js|data\/nature\/wind-farms\.json)|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/(?:Public\/Koop(?:WindFarms|Layers)\.h|KoopWindFarmLayer\.h|KoopLive\.cpp)))$/, ['pc-wind-farms']],
  [/^(?:tools\/pc\/world\/(?:turf|groundcover|park-lawn|park-ground|park-paving|region|art)\.mjs|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/(?:Public\/KoopTurf\.h|KoopTurfLayer\.h|KoopLive\.cpp)))$/, ['pc-turf']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:power-lines|power-grid|site-surfaces))\.mjs|public\/props-ext\/(?:power-lines|power-tiles)\.js)$/, ['pc-power-lines']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:farmland(?:-shapes)?|site-surfaces|region))\.mjs|public\/nature\/(?:farmland(?:-plan|-shapes)?|salt-pans|drying-racks)\.js)$/, ['pc-farmland']],
  [/^(?:tools\/pc\/world\/(?:boulevard|lamps|street-furniture|groundcover)\.mjs|public\/props\/regional-trees\.js)$/, ['pc-boulevard']],
  [/^(?:tools\/pc\/world\/(?:survey-live|city|frame)\.mjs|public\/npc\/(?:ambient-crowd|regional-crowd)\.js)$/, ['pc-survey-crowd']],
  [/^(?:tools\/pc\/world\/(?:landmark-contacts|landmarks|ground|physics)\.mjs|src\/landmarks\/(?:index|ground-reference|palace-grounds)\.js)$/, ['pc-landmark-contacts']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:street-reach|visits|region|physics))\.mjs|src\/(?:chunk-worker|chunk-format)\.js)$/, ['pc-street-reach']],
  [/^(?:tools\/pc\/(?:unreal|mesh-cache|sync|world\/(?:landmark-fit(?:-inputs)?|heritage-art|furniture-art))\.mjs|public\/props\/landmark-ground\.js)$/, ['pc-landmark-fit','pc-landmark-fit-inputs']],
  [/^(?:tools\/pc\/world\/(?:landcover|landscape|horizon-(?:ring|distant|north)|terrain|tile-geometry)\.mjs|public\/app-ext\/campus-ground\.js|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-landcover']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:coast|terrain|region))\.mjs|public\/nature\/sea\.js|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/(?:Public\/KoopSea\.h|KoopSeaLayer\.h|KoopLive\.cpp))|tests\/pc-sea\.cpp)$/, ['pc-sea']],
  [/^(?:tools\/pc\/world\/(?:shop-rooms|windows|layers)\.mjs|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/KoopShopLight\.h|KoopShopLightLayer\.h|KoopLive\.cpp)|src\/shop-spill\.js)$/, ['pc-shop-lights']],
  [/^(?:tools\/pc\/world\/(?:(?:test-)?crowd-motion|layers|faces)\.mjs|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/KoopCrowdMotion\.h|KoopCrowdLayer\.h))$/, ['pc-crowd-motion']],
  [/^(?:tools\/pc\/world\/(?:(?:test-)?native-nearby|nearby|city|dresser|control|frame|survey-people|survey-live)\.mjs|apps\/unreal\/(?:BuildTools\/visits\.py|Source\/KOOPWorld\/KoopCrowdLayer\.h))$/, ['pc-native-nearby']],
  [/^(?:tools\/pc\/world\/(?:lamps|street-furniture|boulevard|tree-clearance)\.mjs|scripts\/lib\/street-props-place\.mjs|src\/props\/(?:rooftop-props|sidewalk-props-placement)\.js)$/, ['pc-tree-clearance','pc-boulevard','pc-street-furniture']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:site-surfaces|site-geometry|tile-geometry|region))\.mjs|public\/props-ext\/plaza-season\.js|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/KoopLive\.cpp))$/, ['pc-site-surfaces']],
  [/^(?:tools\/pc\/world\/(?:precincts|site-surfaces)\.mjs|public\/props\/(?:gyeongju-sites|heritage-(?:data|sites)|tumuli-look|palace-night|royal-tombs)\.js)$/, ['pc-precincts']],
  [/^(?:tools\/pc\/world\/(?:hanok-street|site-surfaces)\.mjs|public\/props-ext\/jeonju-streets\.js)$/, ['pc-hanok-street']],
  [/^(?:tools\/pc\/world\/(?:maritime|site-geometry|site-surfaces)\.mjs|public\/props\/(?:sea-(?:bridges|walls)|ports|beaches|jeju-(?:harbour|walls))\.js)$/, ['pc-maritime']],
  [/^(?:tools\/pc\/world\/(?:market-sites|site-geometry|site-surfaces)\.mjs|public\/(?:props|props-ext)\/(?:market-(?:arcades|gates|streets)|sokcho-market)\.js)$/, ['pc-market-sites']],
  [/^(?:tools\/pc\/world\/(?:station-sites|site-geometry|site-surfaces|sign-book)\.mjs|public\/props\/(?:ktx-forecourts|terminal-bays|station-fronts)\.js)$/, ['pc-station-sites']],
  [/^(?:tools\/pc\/world\/(?:shopfront-sites|shopfront-canvas|site-geometry|site-surfaces|shop-rooms)\.mjs|src\/projecting-signs\.js|public\/props\/shop-alley-(?:dress|shapes)\.js)$/, ['pc-shopfront-sites']],
  [/^(?:tools\/pc\/world\/(?:meadow|park-clearings|layers|control|link|survey-live)\.mjs|public\/app-ext\/meadow\.js|apps\/unreal\/(?:BuildTools\/visits\.py|Source\/KOOPWorld\/(?:Public\/Koop(?:Meadow|Layers)\.h|KoopMeadowLayer\.h|KoopLive\.cpp)))$/, ['pc-meadow']],
  [/^(?:tools\/pc\/world\/(?:(?:test-)?vehicle-tint|frame|layers|survey-live)\.mjs|apps\/unreal\/Source\/KOOPWorld(?:Editor\/KoopMaterials\.h|\/(?:Public\/Koop(?:VehicleTint|Layers)\.h|KoopLive\.cpp))|src\/traffic\/index\.js)$/, ['pc-vehicle-tint']],
  [/^(?:tools\/pc\/world\/(?:horizon-city|tile-geometry|facade-finish|vista)\.mjs|scripts\/lib\/(?:skyline-lots|hlod-colour)\.mjs|src\/(?:skyline-view|chunk-format)\.js)$/, ['pc-skyline']],
  [/^(?:tools\/pc\/world\/(?:survey-live|tree-art|tree-cards)\.mjs|public\/structs\/walk-camera\.js)$/, ['pc-survey-obstruction']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:groundcover|grass-road|street-furniture|tree-clearance))\.mjs|public\/(?:props\/hill-cover|app-ext\/meadow)\.js)$/, ['pc-groundcover']],
  [/^(?:tools\/pc\/(?:unreal|world\/(?:(?:test-)?(?:heritage|tree-wind|furniture-art)|heritage-art))\.mjs|public\/props-ext\/(?:street-planters|cafe-terraces)\.js)$/, ['pc-authored-art']],
  // The PC version takes its trees and the wear of its street furniture from the browser's files.
  [/^(?:tools\/pc\/(?:unreal|ue-textures|world\/(?:canopy|tree-art|tree-cards|wear-art))\.mjs|public\/(?:app-ext\/(?:prop-wear|rooftops)\.js|props-ext\/(?:tree-grow|street-trees|street-tree-work)\.js|models\/street-trees\.bin|textures\/(?:street_twigs|prop_wear|bark_\w+)\.webp)|src\/season\.js)$/, ['pc-tree-art']],
  [/^(?:tools\/pc\/world\/(?:facade-finish|(?:check-)?shop-rooms|tile-geometry|windows)\.mjs|apps\/unreal\/(?:Source\/KOOPWorldEditor\/KoopMaterials\.h|BuildTools\/shaders\.py)|public\/(?:props-ext\/(?:facade-relief|shop-frames)\.js|data\/streamer-shaders\.json)|data\/shaders\/streamer-shaders\/wall\.0\.1\.glsl)$/, ['pc-facade']],
  // Keep offline render checks tied to source data, packers and native readers.
  [/^(?:tools\/pc\/(?:unreal|ue-textures|world\/surface-library)\.mjs|apps\/unreal\/(?:BuildTools\/prepare\.py|Source\/KOOPWorldEditor\/Koop(?:Materials\.h|BakeCommandlet\.cpp))|public\/textures\/(?:scan_tint|scan_relief|turf|street_(?:grain|pbr|wear)|road_age|shop_rooms_albedo|exterior_finishes)\.webp)$/, ['pc-surface-library']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:riparian|bank-art|region))\.mjs|public\/(?:hanriver\/banks|structs\/footways\/(?:worker|match))\.js)$/, ['pc-riparian']],
  [/^(?:tools\/pc\/world\/(?:horizon-(?:ring|worker|city|north|distant)|region-(?:cache|reach)|visits)\.mjs|src\/(?:districts|night-windows)\.js)$/, ['pc-horizon']],
  [/^(?:tools\/pc\/world\/(?:landscape(?:-worker)?|scenery|terrain|horizon-relief|prepare-horizon)\.mjs|public\/app-ext\/far-hills\.js|src\/dem-patches\.js)$/, ['pc-relief','pc-vista']],
  [/^(?:tools\/pc\/world\/(?:landscape|scenery|terrain)\.mjs|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:Edges|Relief)\.h|KoopLive\.cpp)|tests\/pc-relief-blend\.cpp)$/, ['pc-relief-blend']],
  [/^(?:tools\/pc\/world\/(?:coast|landscape|tile-geometry)\.mjs|public\/nature\/sea\.js|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-coast']],
  [/^(?:tools\/pc\/world\/(?:coast|landscape|water-walks|tile-geometry)\.mjs|src\/korea-stream\.js|public\/nature\/sea\.js|data\/shaders\/streamer-shaders\/terrain\.1\.glsl|apps\/unreal\/Source\/KOOPWorldEditor\/KoopMaterials\.h)$/, ['pc-inland-bank']],
  [/^(?:tools\/pc\/(?:unreal|ue-textures|world\/surface-library)\.mjs|public\/(?:nature\/hill-cover|props\/hill-cover)\.js|public\/textures\/(?:scan_tint|scan_relief|street_grain)\.webp|apps\/unreal\/(?:Source\/KOOPWorldEditor\/KoopMaterials\.h|BuildTools\/shaders\.py))$/, ['pc-forecourt']],
  [/^(?:tools\/pc\/world\/(?:frame|night-sky|layers|survey-live)\.mjs|public\/lib\/star-sky\.js|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:Sky|Layers)|KoopSkyLayer)\.h)$/, ['pc-night-sky']],
  [/^(?:tools\/pc\/world\/(?:frame|parked|link)\.mjs|src\/traffic\/index\.js|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/KoopFrame\.h|KoopLive\.cpp))$/, ['pc-parked']],
  [/^(?:tools\/pc\/world\/(?:survey-(?:live|people|boards)|visits|frame|layers|city)\.mjs|apps\/unreal\/(?:BuildTools\/visits\.py|Source\/KOOPWorld\/(?:Public\/KoopLayers|KoopSurvey)\.h)|tests\/pc-survey-live\.cpp)$/, ['pc-survey-live']],
  [/^(?:tools\/pc\/(?:tile|world\/(?:shop-signs|trade-boards|shopfront-sites|sign-book|region(?:-cache)?|visits))\.mjs|public\/props-ext\/(?:shop-words|shop-frames|floor-signs|motels)\.js|src\/signs\.js|apps\/unreal\/(?:BuildTools\/signs\.cpp|Source\/KOOPWorld\/(?:Public\/KoopSigns|KoopSignLayer)\.h))$/, ['pc-signs']],
  [/^(?:tools\/pc\/(?:pc_finish\.py|variants\.json|world\/path-lights\.mjs)|apps\/unreal\/Source\/KOOPWorld\/(?:Public\/Koop(?:StreetLight|EntryLight)\.h|KoopLive\.cpp))$/, ['pc-entry-light']],
  [/^public\/(?:sites\/jamsil(?:-football\/[^/]+)?|online\/univ-online)\.js$/, ['jamsil-football']],
  [/^(?:src\/landmarks\/jamsil-(?:seats|terraces)\.js|public\/sites\/jamsil(?:-plan|-hall)?\.js|scripts\/(?:blender\/(?:gen_hero_stadiums|jamsil(?:_paint)?)\.py|fit-jamsil-stadium\.mjs)|public\/(?:models\/heroes\/jamsil-stadium\.glb|chunks\/height_8_5\.bin))$/, ['hero-stadiums']],
  [/^tools\/pc\/(?:gltf|hero-images)\.mjs$/, ['pc-source','pc-reuse']],
  [/^public\/models\/heroes\/tex\//, ['pc-source']],
  [/^(?:scripts\/(?:gen-bucheon-richensia|lib\/(?:highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/bucheon-richensia\.glb)$/, ['bucheon-richensia']],
  [/^(?:scripts\/(?:gen-cheongju-biha-outlet|lib\/(?:retail-shell|heritage-park-kit|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/cheongju-biha-outlet\.glb)$/, ['cheongju-biha-outlet']],
  [/^(?:scripts\/(?:asset-mark|gen-cheongju-bokdae-west|lib\/(?:highrise-atlas|heritage-park-kit|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/cheongju-bokdae-west\.glb)$/, ['cheongju-bokdae-west']],
  [/^(?:scripts\/(?:asset-mark|gen-cheongju-bokdae-east|lib\/(?:highrise-atlas|heritage-park-kit|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/cheongju-bokdae-east\.glb)$/, ['cheongju-bokdae-east']],
  [/^(?:scripts\/(?:gen-cheongju-gwell|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/cheongju-gwell-(?:city|cinema)\.glb)$/, ['cheongju-gwell']],
  [/^(?:scripts\/(?:gen-cheongju-bokdae-store|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/cheongju-bokdae-store\.glb)$/, ['cheongju-bokdae-store']],
  [/^(?:scripts\/(?:gen-daejeon-expo-store|regional-landmarks\/chungcheong\/big-buildings|lib\/(?:modern-kit|retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/daejeon-expo-(?:store|tower)\.glb)$/, ['daejeon-expo-store']],
  [/^(?:scripts\/(?:gen-gwangju-mujin-terminal|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/gwangju-mujin-terminal\.glb)$/, ['gwangju-mujin-terminal']],
  [/^(?:scripts\/(?:gen-gwangju-mujin-store|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/gwangju-mujin-store\.glb)$/, ['gwangju-mujin-store']],
  [/^(?:scripts\/(?:gen-daegu-transfer|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/daegu-transfer-(?:store|famille)\.glb)$/, ['daegu-transfer']],
  [/^(?:scripts\/(?:gen-anseong-gongdo-mall|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/anseong-gongdo-mall\.glb)$/, ['anseong-gongdo-mall']],
  [/^(?:scripts\/(?:gen-busan-centum-east|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/busan-centum-east\.glb)$/, ['busan-centum-east']],
  [/^(?:scripts\/(?:gen-busan-seomyeon-hotel|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/busan-seomyeon-hotel\.glb)$/, ['busan-seomyeon-hotel']],
  [/^(?:scripts\/(?:gen-busan-centum|lib\/(?:retail-shell|highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/busan-centum-(?:department|mall)\.glb)$/, ['busan-centum']],
  [/^(?:scripts\/(?:gen-suwon-hwaseo-mall|lib\/(?:highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/suwon-hwaseo-mall\.glb)$/, ['suwon-hwaseo-mall']],
  [/^(?:scripts\/(?:gen-ulsan-exordium|lib\/(?:highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/ulsan-exordium\.glb)$/, ['ulsan-exordium']],
  [/^(?:scripts\/(?:gen-regional-highrises|lib\/(?:regional-tower-sites|unjeong\/[^/]+|regional-highrises\/[^/]+|leveled-glass|leveled-kit|songdo-office|residential-shell))\.mjs|public\/models\/heroes\/(?:[^/]+-rise-[a-z]|paju-unjeong-[a-z0-9-]+|goyang-y-city-10[1236])\.glb)$/, ['regional-highrises']],
  [/^(?:scripts\/(?:gen-baekseok-centre|lib\/baekseok\/[^/]+|lib\/regional-highrises\/[^/]+|lib\/(?:leveled-glass|leveled-kit|songdo-office))\.mjs|public\/models\/heroes\/(?:goyang-(?:bellacitta(?:-annex)?|baekseok-annex|baekseok-rise-[ab]|y-city-10[1236])|cheongju-ochang-rise-[a-g])\.glb)$/, ['ilsan-ochang']],
  [/^(?:scripts\/(?:gen-jeju-(?:dream-tower|city-hotels)|lib\/jeju-city\/[^/]+|lib\/(?:leveled-glass|leveled-kit|modern-kit))\.mjs|scripts\/patches\/honam-overrides\.json|(?:public\/models\/heroes|scripts\/regional-landmarks\/bespoke)\/jeju-(?:dream-tower|lotte-city|maison-glad)\.(?:glb|json))$/, ['jeju-city']],
  [/^(?:scripts\/(?:gen-regional-highrises|lib\/ungcheon\/[^/]+|lib\/regional-highrises\/(?:sites|windows|foyer|build)|lib\/(?:leveled-glass|leveled-kit|songdo-office))\.mjs|public\/models\/heroes\/yeosu-ungcheon-[a-z0-9-]+\.glb)$/, ['ungcheon']],
  [/^(?:scripts\/(?:gen-regional-highrises|lib\/campus-town\/[^/]+|lib\/regional-highrises\/(?:sites|windows|foyer|build)|lib\/(?:leveled-glass|leveled-kit|songdo-office|grounds\/shapes))\.mjs|public\/models\/heroes\/songdo-(?:campustown|american-town)-[a-z0-9-]+\.glb)$/, ['campus-town']],
  [/^(?:scripts\/(?:gen-regional-highrises|lib\/regional-tower-sites|lib\/regional-apartments\/[^/]+|lib\/regional-highrises\/(?:sites|windows|foyer|build)|lib\/(?:leveled-glass|leveled-kit|songdo-office|grounds\/shapes))\.mjs|public\/models\/heroes\/(?:sokcho-dongmyeong|daejeon-seokbong|gwangju-cheomdan|ulsan-taehwa-river)-[a-z0-9-]+\.glb)$/, ['regional-apartments']],
  [/^(?:scripts\/(?:gen-regional-highrises|lib\/unjeong\/[^/]+|lib\/regional-highrises\/(?:sites|windows|foyer|build)|lib\/(?:leveled-glass|leveled-kit|songdo-office|grounds\/shapes))\.mjs|public\/models\/heroes\/paju-unjeong-[a-z0-9-]+\.glb)$/, ['unjeong']],
  [/^tests\/lib\/(?:landmark-(?:block|walk)|packed-surfaces)\.mjs$/, ['regional-apartments', 'campus-town', 'jeju-city', 'ungcheon', 'unjeong', 'ilsan-ochang']],
  [/^(?:scripts\/(?:asset-mark|gen-daegu-gamsam-sky|lib\/(?:highrise-atlas|heritage-park-kit|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/daegu-gamsam-sky\.glb)$/, ['daegu-gamsam-sky']],
  [/^(?:scripts\/(?:gen-cheonan-pentaport|lib\/(?:highrise-atlas|songdo-office|landmark-atlas|residential-shell))\.mjs|public\/models\/heroes\/cheonan-pentaport-10[13]\.glb)$/, ['cheonan-pentaport']],
  [/^(?:scripts\/(?:asset-mark|gen-daegu-gamsam-westend|lib\/(?:highrise-atlas|heritage-park-kit|songdo-office|landmark-atlas|residential-shell))\.mjs|tests\/helpers\/regional-highrise\.mjs|public\/models\/heroes\/daegu-gamsam-westend\.glb)$/, ['daegu-gamsam-westend']],
  [/^(?:scripts\/(?:gen-yongho-w|lib\/(?:residential-shell|songdo-office))\.mjs|public\/models\/heroes\/yongho-w\.glb)$/, ['yongho-w']],
  [/^scripts\/lib\/residential-shell\.mjs$/, ['daegu-zenith', 'beomeo-w', 'opera-w', 'suseong-view']],
  [/^(?:scripts\/gen-suseong-view\.mjs|public\/models\/heroes\/suseong-view-10[1-7]\.glb)$/, ['suseong-view']],
  [/^(?:scripts\/regional-landmarks\/bespoke\/.+\.json|scripts\/regional-landmarks\/build-seoul-kit\.mjs|scripts\/gen-incheon-art-platform\.mjs|scripts\/regional-landmarks\/heritage\/.+\.mjs|scripts\/lib\/(?:modern-kit|heritage-park-kit|level-ground)\.mjs|public\/data\/landmarks-meta\.json)$/, ['bespoke-landmarks']],
  [/^(?:scripts\/regional-landmarks\/(?:floors\/.+\.mjs|bespoke\/.+\.json)|tests\/landmark-floors\.mjs)$/, ['landmark-floors', 'bespoke-landmarks']],
  [/^scripts\/(?:regional-landmarks\/(?:bespoke\/[^/]+\.json|register-bespoke\.mjs)|lib\/(?:bespoke-sites|lawn-nodes)\.mjs)$/, ['bespoke-terraces']],
  [/^(?:scripts\/(?:gen-lct|lib\/haeundae\/lct(?:-[a-z]+)?)\.mjs|public\/models\/heroes\/(?:busan-bifc|haeundae-lct(?:-a|-b|-mall)?)\.glb)$/, ['busan-landmarks', 'haeundae-beach']],
  [/^(?:scripts\/(?:gen-haeundae-hotels|lib\/haeundae\/(?:hotel-glass|westin|grand-josun|paradise|pale-de-cz))\.mjs|(?:public\/models\/heroes|scripts\/regional-landmarks\/bespoke)\/haeundae-(?:westin-josun|grand-josun|paradise-busan|pale-de-cz)\.(?:glb|json))$/, ['haeundae-beach', 'bespoke-landmarks', 'bespoke-terraces']],
  [/^(?:scripts\/(?:gen-marine-city|lib\/marine-city\/[^/]+|lib\/leveled-glass)\.mjs|(?:public\/models\/heroes|scripts\/regional-landmarks\/bespoke)\/busan-(?:ipark-(?:[123]|retail|office)|park-hyatt|zenith-10[123]|marine-city-xi|hanwha-haeundae)\.(?:glb|json))$/, ['marine-city']],
  [/^(?:scripts\/(?:gen-songdo-residences|lib\/songdo-central-park|lib\/songdo\/(?:entrances|residences|windows)|lib\/leveled-glass)\.mjs|public\/models\/heroes\/songdo-(?:artwin|first-world|central-[12])-[a-z]+\.glb)$/, ['songdo-residences', 'songdo-waterfront']],
  [/^(?:scripts\/(?:gen-songdo-hotels|lib\/songdo\/(?:hotel-sites|hotel-kit|sheraton|holiday-inn|central-park-hotel|bridge-hotel))\.mjs|(?:public\/models\/heroes|scripts\/regional-landmarks\/bespoke)\/songdo-(?:sheraton|holiday-inn|central-park-hotel|bridge-hotel)\.(?:glb|json))$/, ['songdo-waterfront']],
  [/^(?:scripts\/(?:gen-dongtan-(?:metapolis|station)|lib\/dongtan\/[^/]+|lib\/(?:leveled-glass|leveled-kit|songdo-office))\.mjs|public\/models\/heroes\/dongtan-(?:metapolis-(?:ab|cd)|station-(?:department-store|lotte-castle))\.glb)$/, ['dongtan-metapolis', 'dongtan-station', 'grounds-points-data']],
  [/^scripts\/regional-landmarks\/bespoke\/songdo-(?:sheraton|holiday-inn|central-park-hotel|bridge-hotel)\.json$/, ['grounds-points-data']],
  [/^tests\/lib\/(?:landmark-(?:block|walk)|packed-surfaces)\.mjs$/, ['dongtan-station', 'songdo-waterfront', 'marine-city', 'haeundae-beach']],
  [/^scripts\/regional-landmarks\/bespoke\/busan-(?:ipark-(?:office|retail)|marine-city-xi|hanwha-haeundae)\.json$/, ['grounds-points-data']],
  [/^(?:public\/models\/heroes\/[^/]+\.glb|scripts\/regional-landmarks\/reusable\/[^/]+\.json)$/, ['leveled-landmarks']],
  // Box yaw is absolute. Compare each corner with its GLB before a rotated
  // terrace reaches a public walk, and try both ends of the suspension bridge.
  [/^(?:scripts\/regional-landmarks\/gangwon\/.+\.(?:json|mjs)|public\/models\/heroes\/(?:cablecar-chuncheon-samaksan|wonju-sogeumsan-bridge)\.glb)$/, ['gangwon-landmarks']],
  [/^(?:scripts\/(?:gen-wonju-sogeumsan-bridge\.mjs|regional-landmarks\/gangwon\/wonju\.json)|public\/models\/heroes\/wonju-sogeumsan-bridge\.glb)$/, ['suncheon-wonju-landmarks']],
  [/^contributions\/assets\/[^/]+\.json$/, ['community-oss']],
  [/^scripts\/regional-landmarks\/(?:everland\/|bespoke\/(?:everland|caribbean-bay)-)/, ['everland-attractions','everland-rides','everland-tours','safari-animals']],
  [/^public\/rides\//, ['everland-rides','everland-tours']],
  [/^(?:public\/journey\/waterways\/|public\/data\/irrigation\/|scripts\/waterways\/)/,
    ['waterways', 'waterways-ui', 'data-contracts']],
  [/^(?:public\/countryside\/harbour\/|public\/data\/country\/(?:harbours|fishing-survey)\.json|scripts\/regional-services\/fishing_)/, ['fishery-notes', 'fishery-sites', 'fishery-notes-ui']],
  [/^public\/countryside\/animals\//, ['safari-animals', 'regional-zoos']],
  [/^(?:public\/zoos\/|data\/regional-zoos\/|public\/data\/country\/zoos\.json|scripts\/(?:bake-regional-zoos\.mjs|lib\/zoos\/)|public\/countryside\/compact\.js)/, ['regional-zoos', 'countryside-animals']],
  [/^src\/landmarks\/ground-reference\.js$/, ['pc-source']],
  [/^tools\/pc\/(?:source-trace|storage-index|asset-index|coverage|impact|runtime-index|world\/(?:check|check-art|visit-art|landmark-rows|check-services|check-tour|work-trip|metro-trip))\.mjs$/, ['pc-source']],
  [/^tools\/pc\/(?:develop|sync|mesh-cache|unreal|stage|world\/(?:region-cache|region-reach|compile-region|build-inputs|visits))\.mjs$/, ['pc-reuse']],
  [/^(?:tools\/pc\/world\/|apps\/unreal\/(?:BuildTools\/world\.cpp|Source\/KOOPWorld\/(?:Public\/Koop(?:Mesh|Frame)\.h|KoopLive\.cpp)))/, ['pc-world']],
  [/^scripts\/lib\/cxx\.mjs$/, ['pc-unreal', 'pc-world', 'pc-scenes', 'pc-stops', 'pc-weather']],
  [/^(?:public\/(?:app-ext\/rooftops|lib\/shader-shelf|props\/block-yards|props-ext\/(?:plaza-season|street-clear)|palaces\/ponds)|src\/landmarks\/night)\.js$/, ['one-piece-jobs', 'street-clear', 'plaza-season', 'shader-shelf', 'landmark-night', 'palace-ponds']],
  [/^(?:apps\/unreal\/|tools\/pc\/(?:unreal|skip-table|stone|ue-textures)\.mjs$|public\/journey\/skip-core\.js$)/, ['pc-unreal']],
  [/^tests\/helpers\/taxi-queue\.mjs$/, ['regional-taxi-stands', 'regional-ktx-taxi-queue']],
  [/^(?:research\/seoulsim\/data\/(?:economy-kr|korea-targets)|public\/data\/social\/korea-social)\.json$/, ['nationsim-tiles']],
  [/^public\/nationsim\/tiles(?:-busan)?\//, ['nationsim-tiles']],
  // Loaded on explicit pairing, outside the main import graph.
  [/^(?:(?:public\/nationsim|research\/nationsim\/client)\/(?:nationsim-feed|community)\.js|research\/nationsim\/(?:(?:shared_world|backbone|server|schedule|engine|macro_bridge|minds_bridge)|tests\/test_(?:shared_world|visit_mix|minds))\.py|research\/seoulsim\/society\/(?:mind-service|shared-plans|social-loop)\.mjs|scripts\/run-rtx5080-server\.sh)$/, ['shared-world']],
  [/^research\/(?:seoulsim\/(?:society\/(?:mind-service|shared-plans|social-loop)|macro-service)\.mjs|nationsim\/minds_bridge\.py)$/, ['mind-shared-plans']],
  [/^research\/(?:seoulsim\/society\/(?:mind-service|shared-(?:circle|plans|ties|voice|work)|social-loop)\.mjs|nationsim\/(?:minds_bridge|meeting_places|plans|population|talk)\.py)$/, ['mind-long-ties', 'mind-work-choices', 'mind-circle']],
  [/^research\/nationsim\/client\/summarize-neighborhood\.mjs$/, ['mind-long-ties']],
  [/^public\/npc\/neighbor-voice\.js$/, ['mind-long-ties', 'mind-work-choices', 'mind-circle', 'street-meetings', 'citizen-drawer']],
  [/^public\/npc\/(?:citizen-ties|npc-sim|population-clock)\.js$/, ['shared-history', 'street-meetings']],
  [/^public\/npc\/bond-greeting\.js$/, ['rain-walk']],
  [/^research\/nationsim\/data\/(?:(?:capacity_1km|roadpath_korea|travel_korea)\.npz|kosis_calib\.json)$/, ['nationsim-tiles']],
  [/^research\/nationsim\/(?:bake_io|bake_static|bake_seoul_tiles|build_kosis|capacity|roadgraph|roadpath|tiles|travel)\.py$/, ['nationsim-tiles']],
  [/^research\/(?:cityjudge|dealt)\//, ['research-judges']],
  [/^public\/swim\//, ['swim-shore', 'kr-news-swim-realism', 'beach-guard']],
  [/^public\/app-ext\/(?:fleet|fleet-drive|drive-view|tyre-marks)\.js$/, ['drive-feel', 'road-handling', 'road-grip', 'car-wreck', 'car-hits-people', 'tunnel-visibility', 'autopilot-drive', 'hd-traffic-near']],
  [/^public\/app-ext\/(?:fleet|fleet-light|fleet-wheels|fleet-damage|car-dents)\.js$/, ['car-dents', 'fleet-light', 'fleet-wheels', 'car-wreck']],
  [/^(?:public\/(?:carjack\/(?:street-tops|car-climb|carjack)\.js|interact\/vault\.js|app-ext\/rooftops\.js|data\/rooftop-props-meta\.json|props-ext\/house-walls\.js)|src\/civic-props\.js|public\/props\/civic-props\.js)$/, ['street-tops']],          // standing on benches, planters, tables, garden walls
  [/^(?:public\/(?:carjack\/car(?:-climb|-tops|jack)\.js|interact\/vault\.js|people\/contact-moves\.js|people\/player\.js|models\/fleet-pack\.fmb)|scripts\/bake-car-tops\.mjs)$/, ['car-climb', 'carjack', 'vault']],          // standing on cars
  [/^public\/(?:traffic-ext\/(?:street-dents|impacts)|app-ext\/car-dents|carjack\/parts)\.js$|^public\/data\/traffic-parts\.json$/, ['street-dents', 'vehicle-impacts', 'carjack']],
  [/^(?:public\/carjack\/parts\.js|src\/fleet\/models\.js|public\/data\/fleet-meta\.json)$/, ['patrol-lettering']],
  [/^(?:public\/(?:phone|data)|tools)\/intermodal\//, [
    'intermodal-access', 'intermodal-alternatives', 'intermodal-app', 'intermodal-board',
    'intermodal-coach', 'intermodal-journal', 'intermodal-pack', 'intermodal-ports', 'intermodal-rail', 'intermodal-route',
  ]],
  [/^public\/traffic-ext\/bus-service\.js$/, ['bus-service-gaps', 'bus-night-hours']],
  [/^(?:scripts\/(?:bake-coach\.mjs|bus\/coach\/|coach-guide\/)|public\/(?:bus\/coach\/|korea\/coach-links\/))/, ['coach-kerbs', 'coach-routes', 'regional-coach-directions.test']],
  [/^public\/bus\/(?!coach\/)/, ['bus-night-hours']],
  [/^(?:scripts\/bus\/(?:daily-[\w-]+|apply-daily|refresh-daily|lib|official|find)\.mjs$|data\/bus\/official\/(?:stops|routes)\.tsv\.gz$)/,
    ['bus-daily-calendar', 'bus-daily-services']],
  [/^(?:(?:data\/bus\/routes|public\/bus)\/(?:chungcheong|gyeongbuk|gyeongnam|jeolla)\/|public\/data\/regional-transit\/kr-(?:chungcheong|gyeongbuk|gyeongnam|jeolla)-|scripts\/bake-bus\.mjs$)/,
    ['bus-daily-services']],
  [/^(?:public\/bus\/jeolla\/|scripts\/bake-bus\.mjs$|data\/bus\/routes\/jeolla\/(?:goheung|yeongam)\.json$|public\/data\/regional-transit\/kr-jeolla-(?:goheung|yeongam)\.json$)/,
    ['regional-holiday-services']],
  [/^public\/(?:traffic-ext\/terminals|npc\/regional-crowd)\.js$/, ['terminal-coach-calls']],
  [/^public\/pad\//, ['gamepad']],
  [/^public\/(?:app-ext\/(?:fleet|car-dents|glass-bits|scooter-scars)|traffic-ext\/street-dents)\.js$/, ['crash-scars', 'car-dents', 'street-dents', 'carjack']],
  [/^public\/(?:app-ext\/(?:fleet|fleet-drive)|traffic-ext\/(?:humps|autopilot)|props-ext\/speed-humps)\.js$/, ['hump-ride', 'speed-humps', 'autopilot-drive']],
  [/^public\/app-ext\/(?:fleet|fleet-drive|fleet-light|fleet-wheels|kerb-ride)\.js$/, ['kerb-ride', 'hump-ride', 'drive-feel']],
  [/^public\/sfx\/(?:engine-voice|street-core)\.js$/, ['street-sound', 'engine-voice']],
  [/^(?:public\/sfx\/(?:engines\/|engine-voice\.js|sfx\.js|sfx-core\.js)|public\/app-ext\/fleet-drive\.js|scripts\/sfx\/build_engine_sounds\.py)/, ['engine-voice', 'sfx']],
  [/^public\/racing\//, ['kr-racing-walking-realism', 'racing-replay', 'race-rivals', 'race-meet']],
  [/^public\/mobile\//, ['citizen-drawer', 'mobile-shop-choice']],
  // 화면 메시지 거르기와 접히는 카드
  [/^public\/(?:ui\/messages|life\/carried|journey\/toast-level)\.js$/, ['screen-messages']],
  [/^(?:index\.html|public\/ui\/(?:arrive|room-transition)\.js)$/, ['arrive-cover', 'loading-quiet']],
  [/^public\/ui\/(?:screens|menus|room-transition)\./, ['citizen-drawer', 'home-indoor-ui']],
  [/^public\/ui\/(?:transport|instruments|vehicles)/, ['citizen-drawer', 'traffic-render-camera']],
  [/^public\/(?:home|interact)\/(?:home|indoor-ui|city-interact)\./, ['home-indoor-ui', 'home-access']],
  [/^public\/home\/meal\.js$/, ['home-access', 'citizen-miracles']],
  // Rooms with a scene of their own wait for their shaders behind the curtain.
  [/^public\/(?:lib\/room-shaders|places\/hall|life\/stay-room|(?:museums|caves)\/room|sights\/(?:hyundai-seoul|insecthouse)|home\/home|people\/stage)\.js$/, ['room-shaders', 'places-hall']],
  [/^(?:src\/(?:map\.js|subway\.css)|public\/(?:ui\/indoor-map|interact\/(?:indoor-ui|interiors|city-interact)|home\/home|metro\/metro-(?:walk|path|concourse|rail|transfer))\.js)$/, ['indoor-map']],
  [/^(\.github\/(?:actions|workflows)\/|scripts\/ci-tests\.mjs)/, ['ci-tests']],
  [/^(?:index\.html|src\/(?:main|startup|seoul-boot)\.js)/, ['startup']],
  [/^(?:src\/(?:ui|npc)\/.*\.css|src\/mobile-touch\.css|public\/(?:npc\/npc-ui|ui\/menu)\.js)/, ['citizen-drawer']],
  [/^(?:data\/places\/library-yearbook\.json|public\/app-ext\/regional-index\.json|scripts\/regional-services\/library-yearbook\.py|public\/data\/library-local\/|(?:public|scripts)\/journey\/reading-)/,
    ['reading-yearbook']],
  [/^data\/places\/library-yearbook\.json$/, ['reading-catalog']],
  [/^(?:public\/data\/library-local\/|public\/journey\/reading-|scripts\/journey\/reading-)/,
    ['reading-catalog','reading-buses','data-contracts']],
  [/^(?:data\/places\/(?:public-libraries|portal-regions)\.json|scripts\/regional-services\/import-public-libraries\.py|scripts\/journey\/library-links\.mjs)$/,
    ['reading-catalog']],
  [/^(?:public\/data\/connection-(?:local|rail)\/|public\/journey\/(?:connection-(?:onward-core|directory)|rail-transfer-directory)\.js$|scripts\/journey\/rail-connection-packs\.mjs$)/,
    ['connection-onward', 'data-contracts']],
  // Direct village pairs are generated from reviewed municipal feeds and actual game stops.
  [/^(?:public\/data\/village-rides\/|public\/app-ext\/regional\/district\/village-|scripts\/journey\/village-)/,
    ['village-ride-data', 'data-contracts']],
  [/^(?:public\/bus\/(?:gangwon|chungcheong|gyeongbuk|gyeongnam|gyeonggi-north|gyeonggi-south|jeju)\/|data\/bus\/(?:routes\/|official\/stops\.tsv\.gz)|data\/places\/(?:regional-areas|regional-town-parts|registered-ri)\.json\.gz)/,
    ['village-ride-data']],
  // Bus service days and meeting points are read dynamically by the connection bakers.
  [/^(?:public\/bus\/(?!coach\/|seoul\/)[^/]+\/(?:index|t_[^/]+)\.json$|public\/data\/connection-local\/|public\/journey\/connection-index\.js$|scripts\/journey\/connection-(?:bake|matches)\.mjs$)/,
    ['connection-routes', 'connection-tours', 'rural-ride-data']],
  [/^public\/journey\/islands\/piers\.js$/, ['connection-routes']],
  [/^(?:public\/data\/connection-tours\/|public\/journey\/tour-index\.js$|scripts\/journey\/(?:tour-(?:links|bake)|connection-pack)\.mjs$)/,
    ['connection-tours', 'data-contracts']],
  [/^public\/data\/library-buses\/.*\.json$/, ['connection-libraries', 'reading-buses', 'data-contracts']],
  [/^(?:data\/places\/public-libraries\.json|scripts\/regional-services\/import-public-libraries\.py|scripts\/journey\/(?:library-(?:links|bake)|district-bake)\.mjs)$/,
    ['connection-libraries']],
  [/^(?:(?:data|public)\/journey\/local-quiz\/|scripts\/local-quiz\/)/, ['local-quiz-places', 'local-quiz-place-review', 'local-quiz-practice', 'local-quiz-replay']],
  [/^public\/(?:journey\/city-sounds|ui\/menu)/, ['city-sounds']],
  [/^public\/(?:journey\/(?:directory-initials\.js|market-directory-core\.js|(?:daily-markets|village-halls)\/(?:core|catalog)\.js)|data\/(?:(?:daily-markets|village-halls)\/|market-directory\.json))/, ['village-hall-market-search']],
  [/^public\/journey\/directory-initials\.js$/, ['village-halls', 'daily-markets', 'market-directory']],
  [/^(?:public\/(?:data\/hall-stops|journey\/village-halls)\/|scripts\/regional-services\/hall-(?:platforms|stop-pages)\.mjs|data\/bus\/official\/stops\.tsv\.gz)/, ['hall-stops', 'village-halls-ui']],
  [/^(?:public\/(?:data|journey)\/community-decades\/|public\/journey\/village-halls\/view\.js|scripts\/regional-services\/(?:community-decades|village-halls|portal_source)\.py|public\/data\/country\/towns\.json)/, ['community-decades', 'community-decades-ui']],
  [/^(?:public\/(?:data|journey)\/village-halls\/|scripts\/regional-services\/village-hall(?:-pages\.mjs|s\.py)|data\/places\/(?:village-halls\.json|regional-town-parts\.json\.gz))/, ['village-halls', 'village-halls-ui']],
  [/^(?:public\/journey\/crops\/|public\/data\/country\/(?:towns|crop-trail)\.json|scripts\/regional-services\/(?:crop-|town-services\.mjs)|data\/places\/(?:crop-|regional-areas|regional-town-parts))/, ['crop-trail', 'crop-trail-ui']],
  [/^(?:public\/journey\/museum-|scripts\/journey\/museum-|data\/places\/(?:museum-facilities|museum-wards|wikidata-culture)\.json$|scripts\/regional-services\/(?:import-museum-facilities|portal_source)\.py$)/,
    ['museum-directory','museum-facilities','museum-pin-review','museum-heritage']],
  [/^(?:public\/journey\/(?:kiln\/|museum-directory\.js$)|tests\/kiln\/|design-principle\/moonware\.mjs$)/, ['kiln-court','kiln-rehearsal','kiln-comebacks','kiln-circuit','kiln-blend','kiln-dig','kiln-rims','kiln-curation','kiln-labels','kiln-shared','kiln-auction','kiln-rally','kiln-depot','kiln-variation','kiln-layout','kiln-league','kiln-draft','kiln-convoy','kiln-trade','kiln-village','kiln-light','kiln-duet','kiln-repair','kiln-gifts','kiln-carriage','kiln-tea','kiln-gallery','kiln-mural','kiln-journal','kiln-relay','kiln-mystery','kiln-festival','kiln-trail','kiln-souvenir','kiln-court-ui','kiln-court-mobile','kiln-court-ui-en','kiln-court-mobile-en']],
  [/^public\/data\/heritage-local\//, ['museum-heritage']],
  [/^(?:public\/journey\/visit\/|scripts\/heritage-kr\/(?:walks|tree-walk[\w-]*)\.mjs|data\/heritage\/(?:protected-trees|khs-sites)\.csv|public\/data\/heritage-kr\/)/, ['heritage-walks']],
  [/^public\/journey\/visit\//, ['journey-visit', 'city-discovery']],
  [/^public\/(?:journey\/regional\/|phone\/phone\.js)/, ['regional-life', 'regional-itinerary', 'regional-progress', 'regional-phone']],
  // Journey facility keys are generated from both district outings and atlas routes.
  [/^public\/journey\/regional-pass\/(?:outings\/|access\/(?:journeys|packs)\/|(?:outings-data|tourism|trails|bus|ferry|delivery|heritage-pack|transit-extra|port-extra|market-records|access\/(?:packs|ranking))\.js$)/, ['access-journeys']],
  [/^public\/data\/regional-pass\/(?:heritage-tourism|heritage-trails|transit-bus|port-yeosu|market-circuits)\.json$/, ['access-journeys']],
  [/^scripts\/(?:regional-access\/(?:journeys|build|sources|points)|regional-pass\/atlas-build)\.mjs$/, ['access-journeys']],
  [/^public\/journey\/regional-pass\/(?:outings(?:-|\/)|(?:index|planner)\.js$)/, ['outing-favorites', 'outings-ui', 'district-outings', 'regional-pass-planner']],
  [/^public\/(?:journey\/(?:regional\/|islands\/network\.js|rural\/places\.js)|data\/trails\/catalog\.json)/, ['regional-outings']],
  [/^(?:public\/journey\/meals\/|public\/data\/local-meals\/|scripts\/local-meals\/)/,
    ['local-meals', 'local-meals-ui', 'data-contracts']],
  [/^public\/data\/(?:township-buses|regional-sports|daily-markets)\/.*\.json$/, ['data-contracts']],
  [/^public\/data\/market-parking\/[^/]+\.json$/, ['data-contracts']],
  [/^public\/data\/(?:daily-markets|market-parking)\/[^/]+\.json$/, ['market-parking']],
  [/^(?:public\/data\/(?:township|village)-buses\/|public\/journey\/(?:township-|connection-(?:core|directory)\.js)|scripts\/journey\/(?:township-|connection-(?:matches|pack)\.mjs))/,
    ['township-buses']],
  [/^(?:public\/data\/(?:township-buses|village-buses|township-arrivals)\/|public\/journey\/(?:township-|connection-core\.js)|scripts\/journey\/arrival-bake\.mjs)/,
    ['township-arrivals']],
  [/^public\/(?:journey\/(?:daily-markets\/|market-directory(?:-core)?\.js|directory-controls\.js|market-directory\.css)|data\/daily-markets\/)/, ['daily-markets', 'daily-markets-ui', 'market-directory', 'market-directory-ui']],
  [/^(?:scripts\/regional-services\/(?:daily-pages\.mjs|daily-markets\.py|portal_source\.py|import-portal\.py|areas\.mjs)|data\/places\/(?:portal-regions\.json|daily-market-goods\.json|regional-areas\.json\.gz)|public\/(?:data\/market-directory\.json|journey\/(?:market-data|rural\/fair-directory)\.js))$/, ['daily-markets', 'daily-markets-ui']],
  [/^(?:public\/journey\/(?:school-years[./-]|city-data\.js$)|scripts\/regional-services\/(?:school_album|school_source|portal_source)\.py$)/, ['school-years']],
  [/^public\/data\/school-buses\/.*\.json$/, ['data-contracts', 'connection-school-stops.test']],
  [/^scripts\/journey\/(?:school-(?:links|bake)|district-bake)\.mjs$/, ['connection-school-stops.test']],
  [/^public\/journey\/(?:rural\/|islands\/piers\.js)/, ['rural-economy', 'rural-week', 'rural-handset', 'rural-depots', 'rural-packing', 'rural-outlook', 'rural-fair-handoff', 'rural-fair-network', 'rural-fair-board']],
  // The rural tab imports the guide only after a tap. Its province sheets
  // and source masks are indirect dependencies of both handset and data tests.
  [/^public\/(?:journey\/(?:rural\/|regional\/session\.js)|data\/village-programs\/)/, ['village-programs', 'village-guide']],
  [/^data\/places\/(?:village-programs\.json|portal-regions\.json|regional-areas\.json\.gz)$/, ['village-programs', 'village-guide']],
  [/^public\/(?:data\/(?:program-rides|village-programs)\/|journey\/rural\/villages\/)/, ['program-rides', 'data-contracts']],
  [/^scripts\/journey\/(?:program-(?:pages|rides)|connection-matches|rural-links)\.mjs$/, ['program-rides']],
  [/^scripts\/regional-services\/(?:village-pages\.mjs|areas\.mjs|(?:village-programs|import-portal|portal_source)\.py)$/, ['village-programs', 'village-guide']],
  [/^(?:public|scripts)\/journey\/culture-spaces\//, ['culture-spaces']],
  [/^public\/journey\/(?:troupe\/|culture-calendar\.js$)|^design-principle\/shadow-troupe\.mjs$/, ['troupe-rig','troupe-season','troupe-circuit','troupe-director','troupe-commissions','troupe-lighting','troupe-gala','troupe-balance','troupe-letters','troupe-beads','troupe-paper','troupe-exhibition','troupe-ensemble','troupe-baton','troupe-residency','troupe-floors','troupe-cloth','troupe-loom','troupe-parade','troupe-film','troupe-preservation','troupe-screenings','troupe-ui']],
  [/^public\/journey\/culture-(?:calendar(?:-core)?\.js|months\.json)$/, ['culture-spaces']],
  [/^public\/journey\/(?:culture-calendar(?:-core)?\.js|culture-calendar\.css|culture-months\.json|city-data\.js)$/, ['culture-calendar']],
  [/^data\/places\/(?:culture-dates\.json|regional-areas\.json\.gz)$/, ['culture-calendar']],
  [/^scripts\/(?:journey\/culture-months\.mjs|regional-services\/(?:areas\.mjs|(?:culture-dates|import-festival-venues|portal_source)\.py))$/, ['culture-calendar']],
  // The regional transfer report enumerates top-level files instead of importing them.
  [/^public\/(?:journey\/(?:regional-pass\/[^/]+|map-pins)\.js|data\/regional-pass\/[^/]+\.json)$/, ['regional-pass-payload']],
  [/^public\/journey\/islands\//, ['island-journey', 'island-connections', 'islands-return-window', 'islands-return-ui', 'southern-ferries', 'regional-island-hubs']],
  [/^(?:(?:public\/(?:journey|data)|scripts)\/trail-transit\/|public\/journey\/trails\/detail\.js)/, ['trail-transit.test', 'trail-transit-ui']],
  [/^(?:public\/(?:journey|data)|scripts)\/trails\//, ['regional-trails', 'trails-days', 'trails-planner']],
  [/^public\/(?:journey\/trails\/(?:storage\/|index\.js)|data\/cycle-storage\/)/, ['cycle-storage', 'sports-handset']],
  [/^scripts\/regional-amenities\/(?:bake-racks|rack-records|rack-transit|cycle-access)\.mjs$|^data\/amenities\/regional-bicycles\.json$/, ['cycle-storage']],
  [/^(?:public\/(?:journey\/trails\/(?:camps\/|index\.js|line\.js)|data\/camp-fields\/)|scripts\/camping\/)/, ['camp-fields', 'camp-day-trips', 'camp-handset']],
  [/^(?:public\/(?:journey\/trails\/(?:cycle-roads\/|index\.js)|data\/cycle-roads\/)|scripts\/cycle-roads\/|data\/amenities\/cycle-endpoints\.json)/, ['cycle-roads', 'cycle-visits', 'cycle-handset']],
  [/^(?:public\/(?:phone\/(?:phone\.js|regional-docks\.js|dock-)|data\/(?:regional-docks\.json|dock-trips\/))|scripts\/journey\/dock-)/,
    ['dock-trips', 'phone-docks']],
  [/^public\/(?:journey\/trails\/(?:sports\/|index\.js|line\.js)|data\/regional-sports\/)/, ['sports-loop', 'sports-handset']],
  [/^(?:(?:scripts|public\/(?:journey|data))\/cycle-atlas\/|data\/places\/cycle-atlas\.json$|public\/journey\/trails\/index\.js$)/, ['cycle-atlas', 'cycle-atlas-ui']],
  [/^scripts\/regional-services\/(?:portal_source\.py|sports\.py|sports-pages\.mjs|areas\.mjs|import-portal\.py)$/, ['sports-loop', 'sports-handset']],
  [/^data\/places\/(?:portal-(?:venues|leisure)\.json|regional-sports\.json|regional-areas\.json\.gz)$/, ['sports-loop', 'sports-handset']],
  [/^public\/visit\/(?:east\/|rig\.js|places\.js)/, ['visit-east', 'visit-east2', 'visit-guards']],
  [/^(?:src\/(?:signs|webgpu\/ports\/glsl-to-tsl)\.js|public\/visit\/rig\.js|scripts\/vite-webgpu\.mjs)$/, ['webgpu-vertex-forms']],
  [/^(?:src\/webgpu\/(?:ports\/glsl-to-tsl|pipeline)|public\/app-ext\/han-river)\.js$/, ['webgpu-depth-picture', 'han-reflections']],
  [/^(?:public\/(?:visit\/east\/|data\/ski\/|people\/gestures\.js)|scripts\/ski\/|tests\/helpers\/east-world\.mjs)/, ['visit-east-ski']],
  [/^public\/(?:interact\/(?:rooms\/ski|room-kit|interiors|shop-(?:crew|floor|people)|till)\.js|visit\/east\/ski\/|people\/(?:goods|street)\.js|data\/(?:ski\/|city-interact\.json))/, ['ski-house']],       // the walk-in ski house of the resorts
  [/^(?:public\/visit\/east\/|tests\/helpers\/east-world\.mjs)/, ['visit-east-para', 'visit-east-dive', 'visit-east-surf', 'visit-east-zip', 'visit-east-horse', 'visit-east-sail']],
  [/^(?:scripts\/bake-east-relief\.mjs|public\/data\/arihills\.bin)$/, ['korea-dem-patches', 'visit-east-zip']],
  [/^(?:scripts\/bake-east-relief\.mjs|public\/data\/yangbangsan\.bin)$/, ['korea-dem-patches', 'visit-east-para']],
  [/^(?:public\/(?:cableways\/|data\/cableways\/|sites\/namsan-cable-rules\.js|visit\/(?:rig\.js|places\.js|east\/(?:site|ride|sound|when)\.js))|scripts\/bake-rail-bikes\.mjs|tests\/helpers\/east-world\.mjs)/, ['cableways', 'rail-bikes']],
  [/^public\/(?:interact\/(?:bowl-(?:core|game)|city-interact)\.js|data\/city-interact\.json|ui\/things-to-do\.js)$/, ['bowl']],
  [/^(?:public\/(?:ui\/(?:things-to-do|activity-arrival|activity-shops|menu)\.js|phone\/phone\.js|data\/phone\.json|quests\/quests\.js|visit\/(?:places|east\/(?:list|ride)|west\/list)\.js)|tests\/things-jump\.mjs)$/, ['things-jump']],
  [/^public\/ui\/(?:things-to-do|activity-arrival)\.js$/, ['activity-pins', 'activity-entrances']],
  [/^public\/(?:ui\/(?:things-to-do|activity-arrival|nearby)|visit\/east\/icefish\/index)\.js$/, ['activity-phone']],
  [/^public\/(?:visit\/(?:index\.js|east\/(?:gaetbae\/|site\.js))|(?:interact\/city-interact|ui\/nearby|carjack\/carjack)\.js)/, ['gaetbae-input']],
  [/^public\/visit\/east\/gaetbae\//, ['gaetbae-fares.test']],
  [/^public\/visit\/east\/(?:hahoe|jinju|homigot)\//, ['visit-east-app-sites']],
  [/^public\/journey\/(?:skip-throw|city-discovery)\.js$/, ['stone-skipping']],
  [/^(?:public\/(?:phone\/|ui\/phone)|src\/phone)/, ['phone']],
  [/^(?:public\/(?:phone\/transit|app-ext\/regional-transit|data\/regional-transit)|tools\/regional-transit)\//,
    ['regional-transit-packs', 'regional-planner', 'regional-planner-worker', 'regional-journey', 'regional-calendar',
      'regional-resume', 'regional-history', 'regional-nearby', 'regional-links', 'regional-cities',
      'regional-city-hubs', 'regional-service-midnight', 'regional-service-transfers',
      'regional-service-weekend', 'regional-hub-navigation']],
  [/^tools\/tago\//, ['regional-tago']],
  [/^scripts\/regional-gtfs\//, ['regional-gtfs']],
  [/^scripts\/lib\/text-files\.mjs$/, ['raw-inputs', 'community-oss']],
  // The music page and its taps, on the frame that ui.css gives the phone.
  [/^public\/(?:phone\/(?:phone\.css|music\.js)|music\/player\.js)$/, ['music-focus']],
  [/^(?:src\/search\/|public\/(?:app-ext|journey)\/search)/, ['search', 'search-teleport', 'search-rank', 'search-regional-near']],
  [/^src\/(?:map-|minimap)/, ['minimap-geometry', 'minimap-landmarks']],
  [/^public\/nav\/street-/, ['street-route', 'regional-roundabouts']],
  [/^(?:public\/(?:data\/regional-roundabouts\.bin|traffic-ext\/(?:regional|roundabout-drive)\.js)|src\/traffic\/(?:index|road-graph)\.js)$/, ['regional-bus-turns']],
  [/^tests\/helpers\/regional-junction\.mjs$/, ['regional-roundabouts']],
  [/^scripts\/(?:bake-metro-halls|lib\/metro-halls)\.mjs$/, ['metro-exit-doors']],
  [/^(?:public\/data\/museum-local\/|data\/places\/portal-leisure\.json$|scripts\/(?:journey\/museum-source|regional-access\/portal-map)\.mjs$)/,
    ['museum-directory','museum-facilities','museum-pin-review','museum-heritage','relay-culture']],
  [/^(?:data\/places\/portal-regions\.json$|public\/data\/heritage-local\/)/, ['relay-culture']],
  [/^(?:scripts\/regional-access\/culture-|public\/journey\/regional-pass\/(?:access\/culture|relay\/packs)\/)/,
    ['relay-culture']],
  // fareHalls reads the regional station order and surveyed exits through its helper.
  [/^public\/(?:journey\/metro-data\.js|props-ext\/regional-metro\.json)$/, ['metro-exit-doors']],
  [/^(?:src\/(?:subway|metro)|public\/(?:app-ext\/subway|metro\/))/, ['metro-view', 'metro-walk', 'metro-stations', 'metro-exit-doors', 'rail-layout', 'soft-shapes', 'metro-escalator', 'metro-interchange', 'transit-transfer', 'online-avatar']],
  [/^(?:src\/avatar\/|public\/avatar\/)/, ['avatar-motion', 'avatar-profile']],
  [/^(?:public\/traffic-ext\/autopilot|src\/traffic\/index)/, ['autopilot-drive']],
  [/^src\/traffic\//, ['traffic-smooth', 'traffic-shapes', 'road-graph-size', 'traffic-glide']],
  [/^(?:src\/traffic\/(?:index|road-graph)\.js|public\/traffic-ext\/regional\.js)$/, ['regional-rush-recovery', 'road-sharp-bends']],
  [/^(?:src\/traffic\/(?:index|road-graph|lanes)\.js|public\/traffic-ext\/(?:ahead|regional)\.js|public\/data\/turn-links\.json)$/, ['traffic-ahead', 'traffic-cost', 'seoul-extra-cars', 'seoul-near-ring', 'regional-extra-cars']],
  [/^(?:public\/traffic-ext\/regional|src\/traffic\/index)\.js$/, ['bus-stops', 'namdaemun-links']],
  [/^public\/traffic-ext\/bus-boarding\.js$/, ['bus-call-turns']],
  [/^public\/traffic-ext\/(?:bus-(?:boarding|terminals(?:-core)?)|coach-picker)\.js$/, ['bus-terminal-lifecycle', 'coach-picker', 'bus-terminals', 'bus-boarding']],
  [/^(?:public\/(?:traffic-ext\/bus-(?:boarding|doors)\.js|npc\/regional-crowd\.js|models\/seoul-bus)|data\/shaders\/traffic-meta\/busLeaf|src\/traffic\/(?:index|bus-call)\.js)/, ['bus-boarding', 'bus-call', 'bus-passenger-trips', 'bus-rider-destinations', 'korea-bus-riders', 'seoul-bus-riders', 'bus-rolls-to-stop', 'bus-behind-bus', 'coach-loop-approach', 'bus-requested-approach']],
  [/^(?:public\/data\/seoul-signals\.bin|data\/ngii\/seoul-crosswalks-|scripts\/(?:build-osm-signal-gaps|build-seoul-signals|lib\/seoul-signals)\.mjs)/, ['seoul-signal-sources', 'traffic-signals', 'namdaemun-links']],
  [/^(?:scripts\/(?:bake-work-vehicles|lib\/fleet-bake\/)|public\/(?:traffic-ext\/(?:work-models|farm-vehicles|harbour-yards)|models\/work-vehicles))/, ['work-models']],
  [/^(?:scripts\/bake-farm-vehicles|public\/(?:traffic-ext\/farm-vehicles|data\/farm\/))/, ['farm-vehicles']],
  [/^(?:scripts\/bake-mall-exits|public\/props-ext\/mall-exits)/, ['regional-daejeon-eunhaeng']],
  [/^(?:src\/(?:chunk-worker|worker-tables)|public\/structs\/|scripts\/(?:build-deck|lib\/deck-))/, ['elevated-roads']],
  // The ramp test runs these tools by basename. Leave general chunk edits to the nightly audit.
  [/^scripts\/(?:build-deck-ends|fix-deck-joints|fix-tunnel-cover|join-seoul-edge-roads)\.mjs$/, ['road-ramps']],
  [/^(?:data\/roads\/deck-joints-osm|public\/data\/deck-ends)\.json$/, ['road-ramps']],
  [/^(?:src\/(?:model-module|glb-lite|gltf-lazy|landmarks\/index|fleet\/models)|public\/lib\/(?:meshopt_decoder|gltf-loader|fmb2))\.js$/, ['model-module']],
  [/^(?:src\/gltf-three\.js|scripts\/build-gltf-ext\.mjs|public\/lib\/(?:gltf-loader|picture-release|picture-stream)\.js)$/, ['gltf-release']],
  [/^(?:src|public)\/landmarks\//, ['landmark-anchors', 'landmark-merge']],
  [/^(?:src\/landmarks\/merge-glb|public\/(?:lib\/(?:corner-rows|nearest-poly)|props\/landmark-ground))\.js$/, ['corner-rows', 'village-steps', 'landmark-merge', 'regional-hanok-ground-fit', 'regional-haenggung-fit', 'regional-street-props-fit']],
  [/^public\/landmarks\//, ['project-atlas']],
  [/^public\/landmarks\/(?:seokjojeon|shapes)\.js$/, ['seokjojeon-facade']],
  [/^public\/app-ext\/fountains\.js$/, ['webgpu-parity']],
  [/^(?:src\/landmarks\/index\.js|public\/(?:app-ext\/fountains\.js|models\/heroes\/(?:gwanghwamun-(?:square|statues)|cheonggye-plaza)\.glb))$/, ['fountains', 'gwanghwamun-square', 'cheonggye-falls']],
  [/^(?:public\/landmarks\/seokjojeon\.js|public\/(?:app-ext\/(?:rooftops|zones)\.js|props\/civic-squares\.js|palaces\/grounds\.js|models\/heroes\/(?:seoul-(?:plaza|arts-center)|shared-kr-cityhall-province)\.glb))$/, ['fountains']],
  [/^public\/app-ext\/fountains\.js$/, ['facility-props', 'regional-gwangju-square', 'palace-grounds']],
  [/^(?:src\/landmarks\/(?:index|palace-detail)\.js|tests\/helpers\/landmark-meshes\.mjs)$/, ['landmark-disposal']],
  [/^(?:scripts\/(?:gen-boramae-park|lib\/(?:boramae-(?:park|north|south|hall|roofs|lobby)|saemunan-glass|dogok-tower|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/boramae-(?:omni|twin-wings|construction-hall|arch|park-square)\.glb)$/, ['boramae-park']],
  [/^(?:scripts\/(?:gen-boramae-east|lib\/(?:boramae-(?:east|east-roofs|oval|roofs|lobby)|saemunan-glass|dogok-tower|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/boramae-(?:academy|oval|terrace)\.glb)$/, ['boramae-east']],
  [/^(?:scripts\/(?:gen-mangu-road|lib\/(?:mangu-(?:road|garden|roofs|towers)|boramae-roofs|saemunan-glass|dogok-tower|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/sangbong-(?:amco-[abc]|duotris)\.glb)$/, ['mangu-road']],
  [/^(?:scripts\/(?:gen-dongja|lib\/(?:dongja(?:-(?:glass|roofs|towers))?|saemunan-glass|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/dongja-(?:life|asterium-[abc]|twins)\.glb)$/, ['dongja']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-1_3|height_-1_1)\.bin)$/, ['dongja']],
  [/^(?:scripts\/(?:gen-sowol|lib\/(?:sowol(?:-(?:glass|roofs|towers))?|boramae-roofs|saemunan-glass|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/sowol-(?:gateway|station|west|east|centre)\.glb)$/, ['sowol']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-1_2|height_-1_1)\.bin)$/, ['sowol']],
  [/^(?:scripts\/(?:gen-brownstone|lib\/(?:brownstone(?:-(?:glass|roofs))?|highrise-site|retail-install|myeong-retail|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/jungnim-brownstone\.glb)$/, ['brownstone']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-2_1|height_-1_0)\.bin|public\/data\/apt-dong-numbers\.json)$/, ['brownstone']],
  [/^(?:scripts\/(?:gen-sunhwa|lib\/(?:sunhwa(?:-(?:glass|fronts|offices|roofs))?|boramae-roofs|highrise-site|retail-install|myeong-retail|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/sunhwa-(?:aia|pacific|office|orange|fn|bank)\.glb)$/, ['sunhwa']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-[12]_1|height_-1_0)\.bin)$/, ['sunhwa']],
  [/^(?:scripts\/(?:gen-yongsan-central|lib\/(?:yongsan-central(?:-(?:glass|garden|walls|roofs))?|boramae-roofs|highrise-site|retail-install|myeong-retail|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/yongsan-central-(?:101|102|103|104|105)\.glb)$/, ['yongsan-central']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-2_[89]|height_-1_4)\.bin)$/, ['yongsan-central']],
  [/^(?:scripts\/(?:gen-raemian-yongsan|lib\/(?:raemian-yongsan(?:-(?:glass|arcade|bridge|shaft))?|highrise-site|retail-install|myeong-retail|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/raemian-yongsan-[ab]\.glb)$/, ['raemian-yongsan']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-2_8|height_-1_4)\.bin)$/, ['raemian-yongsan']],
  [/^(?:scripts\/(?:gen-gongdeok-president|lib\/(?:gongdeok-(?:president|wings|crown|hotel|glass|grade)|sign-strokes|highrise-site|retail-install|myeong-retail|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/gongdeok-president-10[12]\.glb)$/, ['gongdeok-president']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-5_4|height_-3_2)\.bin)$/, ['gongdeok-president']],
  [/^(?:scripts\/(?:gen-mullae-towers|lib\/(?:mullae-(?:towers|glass|leaders|central|court)|tower-lobby|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/door-sills\.mjs|public\/models\/heroes\/mullae-(?:leaders-view|central-prugio)\.glb)$/, ['mullae-towers']],
  [/^(?:src\/(?:streamer|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-14_10|height_-7_5)\.bin)$/, ['mullae-towers']],
  [/^(?:scripts\/(?:gen-seocho-superville|lib\/(?:superville(?:-(?:glass|walls|roofs|court))?|tower-lobby|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/door-sills\.mjs|public\/models\/heroes\/seocho-superville-(?:[abcd]|shops)\.glb)$/, ['seocho-superville']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_6_18|height_3_9)\.bin)$/, ['seocho-superville']],
  [/^(?:scripts\/(?:gen-nambu-terminal-towers|lib\/(?:nambu-(?:terminal-towers|glass|fronts|roofs)|kukje-electronics|tower-lobby|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/door-sills\.mjs|public\/models\/heroes\/seocho-(?:kukje-electronics|univill|platinum|the-sharp-(?:west|north|east))\.glb)$/, ['nambu-terminal-towers']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_[67]_18|height_3_9)\.bin)$/, ['nambu-terminal-towers']],
  [/^(?:scripts\/(?:(?:build|paint|fill)-estate-green\.(?:py|mjs)|lib\/estate-walls\.mjs)|public\/data\/seoul-estate-green\.bin|data\/(?:regional-estate-lawn\.bin|new-estate-walls\.json))$/, ['park-planting']],
  [/^(?:scripts\/(?:(?:clear-old-estates|add-seoul-gap-buildings)\.mjs|lib\/seoul-new-estates\.json)|public\/chunks\/bake\.json)$/, ['new-estates']],
  [/^(?:scripts\/(?:(?:regional-new-estates|repair-korea-heights-scope)\.mjs|lib\/(?:regional-estates\.mjs|regional-new-estates\.json))|public\/korea\/m_-1_0\.bin)$/, ['new-estates', 'korea-heights-scope', 'korea-overture-buildings', 'korea-overture-nationwide']],
  [/^(?:scripts\/(?:hongdae\/(?:build|heights)|snu-station\/build|lib\/raise-rows)\.mjs|data\/hongdae\/.+\.json|public\/data\/building-colors\.json|public\/chunks\/c_-1[01]_[23]\.bin)$/, ['hongdae-walls']],
  [/^(?:scripts\/(?:jongno\/(?:areas|fit-insadong)|lib\/slab-site)\.mjs|data\/(?:shop-street-walls|real-shops|jongno\/insadong)\.json|public\/visit\/insadong-line\.js|public\/chunks\/c_[01]_-2\.bin)$/, ['jongno-insadong']],
  [/^(?:(?:data|scripts)\/seongsu\/|public\/places\/seongsu-popups-street\.js$|scripts\/snu-station\/(?:build|fronts)\.mjs$|public\/chunks\/c_1[34]_[45]\.bin$|public\/data\/(?:building-colors|storefronts\/seongsu-[a-z]+)\.json$)/, ['seongsu-streets', 'storefronts']],
  [/^(?:scripts\/(?:jongno\/(?:fit-insadong|gen-insadong)|lib\/(?:slab-site|leveled-kit|district\/site))\.mjs|public\/models\/heroes\/jongno-insadong-fronts\.glb|public\/chunks\/c_[01]_-2\.bin)$/, ['jongno-insadong-fronts']],
  [/^(?:scripts\/(?:sinchon\/(?:build|gen-yonsei-ro)|snu-station\/(?:build|fronts)|lib\/(?:slab-site|leveled-kit|district\/site))\.mjs|data\/sinchon\/[a-z-]+\.json|public\/models\/heroes\/sinchon-yonsei-ro\.glb|public\/data\/building-colors\.json|public\/chunks\/c_-8_[12]\.bin)$/, ['sinchon']],
  // Subway pole signs stay out of medians and junction boxes: the rule, the placer that follows it and the rows that are baked.
  [/^(?:scripts\/(?:trim-median-totems|lib\/(?:totem-fit|street-props-place))\.mjs|public\/chunks\/bake\.json)$/, ['median-totems']],
  [/^(?:scripts\/(?:raise-low-lots\.mjs|lib\/seoul-lot-heights\.json)|public\/chunks\/hlod\.bin)$/, ['lot-heights']],
  [/^(?:scripts\/(?:hlod-(?:prune-stale|add-tall)|fit-gangnam-crossing|setback-road-buildings|lib\/(?:slab-site|skyline-lots))\.mjs|public\/chunks\/hlod\.bin)$/, ['skyline-centres']],
  [/^(?:scripts\/(?:gen-namsan-hotels|lib\/(?:namsan-hotels|hanok-roof|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|scripts\/lib\/shilla-plan\.json|public\/models\/heroes\/(?:shilla-seoul|grand-hyatt-seoul)\.glb|public\/chunks\/(?:c_(?:4_2|3_6)|height_[12]_[13])\.bin)$/, ['namsan-hotels']],
  [/^(?:scripts\/(?:gen-nakwon-arcade|fit-nakwon-street|lib\/(?:civic-detail|severance-towers|myeong-retail|slab-site|namsan-hotels))\.mjs|public\/models\/heroes\/nakwon-arcade\.glb|public\/chunks\/c_1_-2\.bin)$/, ['nakwon-arcade']],
  [/^(?:scripts\/(?:gen-(?:seocho-prosecution|woori-bank)|lib\/(?:seocho-prosecution|woori-bank|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:prosecution-main-office|seoul-central-prosecution|woori-bank-head-office)\.glb|public\/chunks\/c_(?:4_16|5_15|0_1)\.bin)$/, ['public-offices']],
  [/^(?:scripts\/(?:gen-district-offices|lib\/(?:geumcheon-office|yongsan-office|district-offices|civic-yard|seongbuk-office|seongdong-office|dongjak-office|guro-office|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:geumcheon|yongsan|mapo|dobong|seongbuk|seongdong|dongjak|guro)-gu-office\.glb|public\/chunks\/c_(?:-15_24|2_7|-14_0|-14_-1|12_-23|6_-6|10_0|-7_13|-16_15)\.bin)$/, ['district-offices']],
  [/^(?:scripts\/(?:gen-courts-hospital|lib\/(?:munjeong-courts|mokdong-hospital|district-offices|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:ewha-mokdong-hospital|seoul-eastern-(?:court|prosecution))\.glb|public\/chunks\/c_(?:-17_6|24_18|25_18)\.bin)$/, ['courts-hospital']],
  [/^(?:scripts\/(?:gen-cheonggye-towers|lib\/(?:cheonggye-towers|ring-walls|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/cheonggye-(?:south|north)\.glb|public\/chunks\/c_0_-1\.bin)$/, ['cheonggye-towers']],
  [/^(?:scripts\/(?:gen-hoehyeon-towers|lib\/(?:hoehyeon-towers|cheonggye-towers|ring-walls|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/hoehyeon-towers\.glb|public\/chunks\/c_0_1\.bin)$/, ['hoehyeon-towers']],
  [/^(?:scripts\/(?:gen-dohwa-towers|lib\/(?:dohwa-towers|hoehyeon-towers|cheonggye-towers|ring-walls|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/dohwa-towers\.glb|public\/chunks\/c_-6_[56]\.bin)$/, ['dohwa-towers']],
  [/^(?:scripts\/(?:gen-gongdeok-towers|lib\/(?:gongdeok-towers|hoehyeon-towers|cheonggye-towers|ring-walls|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/gongdeok-towers\.glb|public\/chunks\/c_-5_[45]\.bin)$/, ['gongdeok-towers']],
  [/^(?:scripts\/(?:gen-seoul-plaza-towers|lib\/(?:seoul-plaza-towers|ring-walls|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/seoul-plaza-(?:east|north)\.glb|public\/chunks\/c_(?:0_0|-1_-1|0_-1|-1_0)\.bin)$/, ['seoul-plaza-towers']],
  [/^(?:scripts\/(?:gen-sungnyemun-towers|lib\/(?:sungnyemun-towers|severance-towers|myeong-retail|slab-site|namsan-hotels|sign-strokes|retail-install))\.mjs|public\/models\/heroes\/sungnyemun-towers\.glb|public\/chunks\/c_(?:-1_0|-1_1)\.bin)$/, ['sungnyemun-towers']],
  [/^(?:scripts\/(?:fit-sungnyemun|lib\/(?:sungnyemun-(?:walls|levels)|slab-site))\.(?:mjs|json)|public\/(?:models\/heroes\/sungnyemun(?:-walls)?\.glb|sites\/namdaemun-alleys-(?:gate|plaza)\.js|chunks\/(?:c_-1_1|height_-1_0)\.bin))$/, ['sungnyemun-plaza', 'hanyang-gates', 'site-namdaemun-alleys']],
  [/^(?:scripts\/(?:fit-heunginjimun|lib\/(?:(?:heunginjimun|sungnyemun)-walls|slab-site))\.mjs|public\/(?:models\/heroes\/heunginjimun(?:-walls)?\.glb|chunks\/(?:height_2_-1|terrain_overview)\.bin))$/, ['heunginjimun-walls', 'hanyang-gates', 'landmark-night']],
  [/^(?:scripts\/lower-water-hills\.mjs|public\/chunks\/(?:height_[-\d_]+|terrain_overview)\.bin)$/, ['water-hills']],
  [/^(?:scripts\/(?:gen-hall-hospital|lib\/(?:at-center|kyunghee-hospital|severance-towers|myeong-retail|slab-site|namsan-hotels|retail-install))\.mjs|public\/models\/heroes\/(?:at-center|kyunghee-hospital)\.glb|public\/chunks\/c_(?:10_21|13_-7|12_-7)\.bin)$/, ['hall-hospital']],
  [/^(?:scripts\/(?:gen-office-towers|lib\/(?:castle-gold|gwanak-weverpolis|sigma-tower|hana-tower|ls-yongsan|sk-seorin|civic-detail|civic-yard|severance-towers|myeong-retail|slab-site|namsan-hotels|retail-install))\.mjs|public\/models\/heroes\/(?:gwanak-weverpolis|hana-bank-hq|jamsil-sigma-tower|lotte-castle-gold|ls-yongsan-tower|sk-seorin)\.glb|public\/chunks\/c_(?:-2_8|-5_18|0_-1|0_0|21_11)\.bin)$/, ['office-towers', 'jamsil-station']],
  [/^(?:scripts\/(?:pangyo[12]|lib\/district)\/.+|scripts\/pangyo-towers\/north\.json|public\/models\/heroes\/pangyo[12]-[a-z0-9-]+\.glb)$/, ['pangyo1', 'pangyo2']],
  [/^(?:scripts\/(?:pangyo-towers\/.+|lib\/(?:civic-detail|severance-towers|myeong-retail|namsan-hotels)\.mjs)|public\/(?:props\/pangyo-walks-data\.js|models\/heroes\/(?:bundang-green-factory|bundang-1784|pangyo-(?:agit|alphadom|department-store|gate-office|museum-offices|twin-offices))\.glb))$/, ['pangyo-towers']],
  [/^(?:scripts\/(?:gen-seoul-icons|lib\/(?:seoul-icons\/[a-z-]+|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:council-hall|cheondogyo-temple|jangchung-arena|yoido-gospel-church|jeoldusan|photography-museum|robot-museum|kukkiwon|oil-tank-park|ahn-memorial|palgakdang|kkummaru|hangeul-museum|arko-art-center|arko-theater|national-library|aviation-museum|salvation-army-hall|kimkoo-museum|baekje-museum|soma-museum|blue-square|assembly-library|gyeonggyojang|baejae-hall|buk-seoul-museum|sewoon-plaza|nam-seoul-museum|constitutional-court|gugak-center|dilkusha|jungmyeongjeon|daehan-hospital|seoul-science-center|heojun-museum|beonsachang|yundongju-hall|craft-museum|eunpyeong-hanok-museum|jeongdok-library|folk-flea-market|sohn-memorial|kyungdong-church|youngnak-church)\.glb|public\/chunks\/c_(?:-1_-1|1_-2|5_1|-10_7|-12_4|12_-20|9_14|-15_-2|-16_-2|0_2|18_3|17_3|0_10|4_-4|4_15|-30_2|-4_4|25_11|24_10|24_11|4_5|-11_7|-2_-1|-1_0|15_-17|3_-1|0_20|1_-3|5_19|-3_-2|3_-3|0_-3|17_-17|-23_-1|0_-5|-2_-6|-8_-17|0_-4|8_-2|-3_2|5_0|1_0)\.bin)$/, ['seoul-icons']],
  [/^(?:scripts\/(?:gen-gwanak-gu-office|lib\/(?:civic-detail|mapo-office|dobong-office|severance-towers|myeong-retail|slab-site|namsan-hotels))\.mjs|public\/models\/heroes\/gwanak-gu-office\.glb|public\/chunks\/c_-5_19\.bin)$/, ['gwanak-gu-office','district-offices']],
  [/^(?:scripts\/(?:gen-gangdong-gu-office|lib\/(?:civic-detail|severance-towers|slab-site|namsan-hotels))\.mjs|public\/models\/heroes\/gangdong-gu-office\.glb|public\/chunks\/c_25_8\.bin)$/, ['gangdong-gu-office']],
  [/^(?:scripts\/cartoon-street\/.+|public\/(?:visit\/cartoon-street(?:-line)?\.js|textures\/cartoon-street\.webp|chunks\/(?:bake(?:_13_3)?\.json|c_2[67]_6\.bin)))$/, ['cartoon-street']],
  [/^(?:public\/rides\/(?:neungdong\/|index\.js|regional\/(?:park|parts)\.js)|scripts\/fit-neungdong-rides\.mjs)/, ['neungdong-rides']],
  [/^(?:public\/(?:rides\/|hanriver\/han-water\.js|models\/heroes\/magic-island\.glb)|scripts\/blender\/gen_a79_magic_island\.py)/, ['magic-island','magic-island-rides','magic-island-visitors','magic-island-sound']],
  [/^(?:scripts\/(?:gen-lotte-adventure|lib\/(?:civic-detail|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail))\.mjs|public\/models\/heroes\/lotte-adventure\.glb|public\/chunks\/c_21_12\.bin)$/, ['lotte-adventure','magic-island']],
  [/^(?:scripts\/(?:gen-centerfield-tp-tower|lib\/(?:centerfield-tp-tower|district-offices|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:tp-tower|centerfield)\.glb|public\/chunks\/c_(?:-10_9|11_13|11_14)\.bin)$/, ['centerfield-tp-tower']],
  [/^(?:scripts\/(?:gen-korea-exchange|lib\/(?:korea-exchange|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/korea-exchange\.glb|public\/chunks\/c_-9_9\.bin)$/, ['korea-exchange']],
  [/^(?:scripts\/(?:gen-general-hospitals|lib\/(?:general-hospitals|severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes|hanok-roof))\.mjs|public\/models\/heroes\/(?:seoul-st-marys-hospital|snuh-main-building)\.glb|public\/chunks\/c_(?:4_14|3_-3)\.bin)$/, ['general-hospitals']],
  [/^(?:scripts\/(?:gen-severance-hospital|lib\/(?:severance-towers|namsan-hotels|slab-site|retail-install|myeong-retail|sign-strokes))\.mjs|public\/models\/heroes\/(?:severance-hospital|yonsei-cancer-center)\.glb|public\/chunks\/c_-7_[01]\.bin)$/, ['severance-hospital']],
  [/^(?:scripts\/(?:gen-cheongjin-towers|lib\/(?:cheongjin-towers|d-tower|civic-detail|severance-towers|namsan-hotels|slab-site|hide-buildings|retail-install|myeong-retail))\.mjs|scripts\/lib\/cheongjin-plan\.json|public\/models\/heroes\/(?:d-tower-gwanghwamun|kt-gwanghwamun-east)\.glb|public\/chunks\/c_0_-[12]\.bin)$/, ['cheongjin-towers']],
  [/^(?:scripts\/(?:gen-haengdang-towers|lib\/(?:haengdang-(?:towers|arcade|homes|glass)|tower-lobby|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/door-sills\.mjs|public\/models\/heroes\/seoul-forest-sharp-10[123]\.glb)$/, ['haengdang-towers']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_10_2|height_5_[01])\.bin)$/, ['haengdang-towers']],
  [/^(?:scripts\/(?:gen-yeouido-riverside|lib\/(?:yeouido-riverside-(?:63-ro|doors|glass|richensia)|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/fitted-towers\.mjs|public\/models\/heroes\/yeouido-(?:richensia|river-tower|combi)\.glb)$/, ['yeouido-riverside']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-7_10|height_-4_5)\.bin)$/, ['yeouido-riverside']],
  [/^(?:scripts\/(?:gen-mokdong-hyperion-ii|lib\/(?:hyperion-ii-(?:finishes|glass|homes|lobby|mesh|site|suites)|landmark-row-mesh|highrise-site|retail-install|myeong-retail|glb-watermark))\.mjs|tests\/helpers\/(?:clear-doors|landmark-meshes)\.mjs|public\/models\/heroes\/mokdong-hyperion-ii-(?:west|east)\.glb)$/, ['mokdong-hyperion-ii']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-20_9|c_-19_9|height_-10_4)\.bin)$/, ['mokdong-hyperion-ii']],
  [/^(?:scripts\/(?:gen-yeoksam-offices|lib\/(?:yeoksam-offices(?:-(?:arc|glass|posco))?|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/fitted-towers\.mjs|public\/models\/heroes\/(?:posco-tower-yeoksam|arc-place)\.glb)$/, ['yeoksam-offices']],
  [/^(?:src\/(?:streamer|chunk-format|landmarks\/(?:index|merge-glb))\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_9_14|c_10_14|height_4_7|height_5_7)\.bin)$/, ['yeoksam-offices']],
  [/^(?:scripts\/(?:gen-yeouido-station-offices|lib\/(?:yeouido-station-(?:centinel|glazing|lobby|o2)|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/fitted-towers\.mjs|public\/models\/heroes\/(?:o2-tower|one-centinel)\.glb)$/, ['yeouido-station-offices']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_-10_9\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-10_9|height_-5_4)\.bin)$/, ['yeouido-station-offices']],
  [/^(?:scripts\/(?:gen-lescape-hotel|lib\/(?:lescape-hotel|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/lescape-hotel\.glb)$/, ['lescape-hotel']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_0_1\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_0_1|height_0_0)\.bin)$/, ['lescape-hotel']],
  // The street beside a fitted parcel can come from across its tile boundary.
  [/^public\/chunks\/c_(?:21_10|22_10|22_11)\.bin$/, ['jamsil-sds-east', 'jamsil-offices']],
  [/^public\/chunks\/c_-1_-2\.bin$/, ['gwanghwamun-four-seasons']],
  [/^public\/chunks\/c_1_1\.bin$/, ['state-tower-namsan']],
  [/^public\/chunks\/c_-11_9\.bin$/, ['hana-securities']],
  [/^(?:scripts\/(?:gen-songpa-lakefront|lib\/(?:songpa-(?:lakefront|hotel-glass)|split-palette|yeouido-station-lobby|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/(?:jamsil-sofitel|kt-songpa-tower)\.glb)$/, ['songpa-lakefront']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_22_11\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_22_11|height_11_5)\.bin)$/, ['songpa-lakefront']],
  [/^(?:scripts\/(?:gen-hana-securities|lib\/(?:hana-securities|split-palette|yeouido-station-lobby|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/hana-securities-yeouido\.glb)$/, ['hana-securities']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_-10_9\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-10_9|height_-5_4)\.bin)$/, ['hana-securities']],
  [/^(?:scripts\/(?:gen-state-tower-namsan|lib\/(?:state-tower-namsan|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/state-tower-namsan\.glb)$/, ['state-tower-namsan']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_0_1\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_0_1|height_0_0)\.bin)$/, ['state-tower-namsan']],
  [/^(?:scripts\/(?:gen-gwanghwamun-four-seasons|lib\/(?:gwanghwamun-four-seasons|yeouido-station-lobby|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/four-seasons-seoul\.glb)$/, ['gwanghwamun-four-seasons']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_-1_-1\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-1_-1|height_-1_-1)\.bin)$/, ['gwanghwamun-four-seasons']],
  [/^(?:scripts\/(?:gen-gangnam-landmark-tower|lib\/(?:gangnam-landmark-tower|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades|yeouido-station-lobby))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/gangnam-landmark-tower\.glb)$/, ['gangnam-landmark-tower']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_9_16\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_9_16|height_4_8)\.bin)$/, ['gangnam-landmark-tower']],
  [/^(?:scripts\/(?:gen-gangnam-kb-life-tower|lib\/(?:gangnam-kb-life-tower|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades|yeouido-station-lobby))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/gangnam-kb-life-tower\.glb)$/, ['gangnam-kb-life-tower']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_9_16\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_9_16|height_4_8)\.bin)$/, ['gangnam-kb-life-tower']],
  [/^(?:scripts\/(?:gen-jonggak-sc-bank|lib\/(?:jonggak-sc-bank|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/jonggak-sc-bank\.glb)$/, ['jonggak-sc-bank']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_(?:0_-1|0_-2)\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_(?:0_-1|0_-2)|height_0_-1)\.bin)$/, ['jonggak-sc-bank']],
  [/^(?:scripts\/(?:gen-seosomun-ena-center|lib\/(?:seosomun-ena-center|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/seosomun-ena-center\.glb)$/, ['seosomun-ena-center']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_-1_0\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-1_0|height_-1_0)\.bin)$/, ['seosomun-ena-center']],
  [/^(?:scripts\/(?:gen-lina-tower|lib\/(?:lina-tower|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/lina-tower\.glb)$/, ['lina-tower']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_0_-2\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_0_-2|height_0_-1)\.bin)$/, ['lina-tower']],
  [/^(?:scripts\/(?:gen-taepyeongno-building|lib\/(?:taepyeongno-building|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/taepyeongno-building\.glb)$/, ['taepyeongno-building']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_-1_0\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-1_0|height_-1_0)\.bin)$/, ['taepyeongno-building']],
  [/^(?:scripts\/(?:gen-samil-building|lib\/(?:samil-building|split-palette|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/samil-building\.glb)$/, ['samil-building']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_1_-1\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_1_-1|height_0_-1)\.bin)$/, ['samil-building']],
  [/^(?:scripts\/(?:gen-jamsil-(?:offices|sds-east)|lib\/(?:jamsil-(?:sds-(?:east|west)|tower-730|offices)|yeouido-station-lobby|roof-stairs|highrise-site|retail-install|myeong-retail|roof-terraces|sign-strokes|teheran-(?:office|glass)|yeouido-facades))\.mjs|tests\/helpers\/(?:fitted-towers|roof-stairs)\.mjs|public\/models\/heroes\/jamsil-(?:sds-(?:east|west)|tower-730)\.glb)$/, ['jamsil-offices', 'jamsil-sds-east']],
  [/^(?:src\/(?:streamer|signs|station-spans|chunk-worker|chunk-format|landmarks\/(?:index|merge-glb))\.js|scripts\/(?:hlod-add-tall|hlod-prune-stale|build-tower-names)\.mjs|public\/chunks\/s_21_11\.json|public\/interact\/city-interact\.js|public\/chunks\/(?:c_21_11|height_10_5)\.bin)$/, ['jamsil-offices', 'jamsil-sds-east']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_(?:19|20)_-(?:7|8)|height_(?:9|10)_-4)\.bin)$/, ['mangu-road']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-10_16|height_-5_8)\.bin)$/, ['boramae-park', 'boramae-east']],
  [/^(?:scripts\/(?:gen-saemunan-offices|lib\/(?:saemunan-(?:offices|glass|roofs|lobby|east|west)|dogok-tower|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/saemunan-(?:heungkuk|concordian|s-tower|officia)\.glb)$/, ['saemunan-offices']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-[12]_-1|height_-1_-1)\.bin)$/, ['saemunan-offices']],
  [/^(?:scripts\/(?:gen-jamsil-galleria|lib\/(?:jamsil-galleria|galleria-(?:glass|plans|roofs)|dogok-tower|highrise-site|roof-terraces|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/jamsil-galleria-[abc]\.glb)$/, ['jamsil-galleria']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_20_12|height_10_[56])\.bin)$/, ['jamsil-galleria']],
  [/^(?:scripts\/(?:gen-dogok-west|lib\/(?:dogok-(?:west(?:-glass)?|tower)|acrovill|academy-suite|roof-terraces|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/dogok-(?:academy-suite|acrovill-[ab]|acrotel)\.glb)$/, ['dogok-west']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_1[23]_17|height_6_8)\.bin)$/, ['dogok-west']],
  [/^(?:scripts\/(?:gen-euljiro-t-tower|lib\/(?:euljiro-t-tower|sk-t-(?:glass|lobby|wall)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/euljiro-t-tower\.glb)$/, ['euljiro-t-tower']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_1_0|height_0_(?:0|-1))\.bin)$/, ['euljiro-t-tower']],
  [/^(?:scripts\/(?:gen-mokdong-centres|lib\/(?:mokdong-(?:centres|glass)|sbs-(?:centre|mast)|hyundai-41|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/(?:mokdong-broadcast-center|mokdong-41-tower)\.glb)$/, ['mokdong-centres']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-19_8|height_-10_4)\.bin)$/, ['mokdong-centres']],
  [/^(?:scripts\/(?:gen-mokdong-trapalace|lib\/(?:mokdong-trapalace|trapalace-(?:arcade|bridge|glass|roof)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/mokdong-trapalace-[a-d]\.glb)$/, ['mokdong-trapalace']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-(?:19_[89]|20_9)|height_-10_4)\.bin)$/, ['mokdong-trapalace']],
  [/^tests\/helpers\/fitted-towers\.mjs$/, ['jayang-star-city', 'dogok-towers', 'dogok-west', 'mokdong-trapalace', 'mokdong-centres', 'euljiro-t-tower', 'jamsil-galleria', 'saemunan-offices', 'boramae-park', 'boramae-east', 'mangu-road', 'dongja', 'sowol', 'brownstone', 'sunhwa', 'yongsan-central', 'raemian-yongsan', 'gongdeok-president', 'mullae-towers', 'seocho-superville', 'nambu-terminal-towers', 'haengdang-towers']],
  [/^(?:scripts\/(?:gen-dcube-residences|lib\/(?:dcube-(?:residences|glass|skygym)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/dcube-residences\.glb)$/, ['dcube-residences']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-16_12|height_-8_6)\.bin)$/, ['dcube-residences']],
  [/^(?:scripts\/(?:gen-caelitus|lib\/(?:caelitus-(?:tower|glass|bridge)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/raemian-caelitus-10[123]\.glb)$/, ['caelitus']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_0_1[01]|height_0_5)\.bin)$/, ['caelitus']],
  [/^(?:scripts\/(?:gen-dogok-towers|lib\/(?:dogok-(?:crown|tower|plans|facades|glass)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/tower-palace-[a-f]\.glb)$/, ['dogok-towers']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_13_1[67]|height_6_8)\.bin)$/, ['dogok-towers']],
  [/^scripts\/blender\/gt_tower\.py$/, ['gangnam-gt-tower']],
  [/^(?:scripts\/blender\/gen_a66_lg_twin_towers\.py|public\/models\/heroes\/lg-twin-towers\.glb)$/, ['lg-twin-towers', 'station-facades']],
  [/^(?:scripts\/blender\/west_hyundai\.py|public\/models\/heroes\/sinchon-dept-store\.glb)$/, ['sinchon-station']],
  [/^(?:scripts\/(?:gen-jayang-star-city|lib\/(?:jayang-(?:crown|tower|windows)|highrise-site|teheran-(?:office|glass)|yeouido-facades))\.mjs|public\/models\/heroes\/jayang-star-[a-d]\.glb)$/, ['jayang-star-city']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_16_6|height_8_3)\.bin)$/, ['jayang-star-city']],
  [/^(?:scripts\/(?:gen-(?:yeouido-towers|brighten-yeouido)|lib\/(?:anchor-one|brighten-(?:panels|square|tower)|yeouido-(?:grade|facades|post)|teheran-office|highrise-site))\.mjs|public\/models\/heroes\/(?:yeouido-post-tower|anchor-one|brighten-10[123])\.glb)$/, ['yeouido-towers']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_-(?:9|10)_9|height_-5_4)\.bin)$/, ['yeouido-towers']],
  [/^(?:scripts\/blender\/station_(?:square|severance)\.py|public\/models\/heroes\/(?:seoul-square|yonsei-severance)\.glb)$/, ['seoul-station-plaza']],
  [/^scripts\/lib\/sogong-windows\.mjs$/, ['sogong-lotte']],
  [/^(?:scripts\/(?:gen-(?:konkuk-station|classic-500|lotte-star-city)|lib\/(?:classic-(?:500|skin)|lotte-star-city|star-city-(?:name|skin|frontage)))\.mjs|public\/models\/heroes\/(?:the-classic-500|starcity-youngzone|lotte-star-city)\.glb)$/, ['konkuk-station', 'konkuk-complex']],
  [/^scripts\/lib\/highrise-site\.mjs$/, ['konkuk-station', 'konkuk-complex', 'teheran-towers']],
  [/^(?:(?:data|scripts)\/konkuk\/|scripts\/(?:snu-station\/(?:build|fronts)|lib\/raise-rows)\.mjs$|public\/chunks\/c_1[56]_[456]\.bin$|public\/data\/building-colors\.json$)/, ['konkuk-streets', 'storefronts']],
  [/^(?:src\/landmarks\/index\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_16_6|height_8_3)\.bin)$/, ['konkuk-complex']],
  [/^(?:scripts\/(?:gen-teheran-towers|lib\/(?:yeoksam-(?:grade|facades)|(?:yeoksam|daechi|si|aju)-tower|teheran-(?:glass|office|sites)))\.mjs|public\/models\/heroes\/(?:gs-tower|db-financial-center|seoul-international-tower|aju-building)\.glb)$/, ['teheran-towers']],
  [/^scripts\/lib\/yeoksam-tower\.mjs$/, ['gs-tower']],
  [/^(?:scripts\/blender\/gen_a55_kyobo_tower\.py|public\/models\/heroes\/kyobo-tower\.glb|public\/chunks\/height_4_6\.bin)$/, ['station-kyobo']],
  [/^(?:scripts\/blender\/gen_hero_gfc_tower\.py|public\/models\/heroes\/gfc-tower\.glb)$/, ['gfc-tower', 'station-gangnam-towers']],
  [/^(?:scripts\/blender\/gen_a64_samsung_seocho\.py|public\/models\/heroes\/samsung-seocho\.glb)$/, ['samsung-seocho', 'station-gangnam-towers']],
  [/^(?:src\/(?:streamer|landmarks\/index)\.js|public\/interact\/city-interact\.js|public\/chunks\/(?:c_10_14|c_13_13|height_5_7|height_6_6)\.bin)$/, ['teheran-towers']],
  [/^(?:src\/(?:chunk-|streamer|worker-init)|public\/data\/worker-tables)/, ['data-contracts']],
  // the simulation server's image copies single files: a new import has to be copied too
  [/^(?:docker\/|public\/(?:lib|economy|gov|social)\/[^/]+\.js$|public\/(?:god\/body|npc\/(?:npc-sim|psyche))\.js$|research\/(?:seoulsim|nationsim)\/.*\.m?js$|scripts\/refresh-kr-stats-anchors\.mjs$)/, ['server-image']],
];

// Only narrow browser coverage for known PC helpers or direct test entries.
// Compare the individual commands so a long test:street list adds one test.
// Never evaluate package scripts while planning. Unknown edits stay broad.
function helperTests(before, after, available) {
  if (!before?.scripts || !after?.scripts) return;
  const { scripts: old, ...prev } = before;
  const { scripts: next, ...current } = after;
  if (!isDeepStrictEqual(prev, current)) return;
  const picked = new Set();
  for (const key of new Set([...Object.keys(old), ...Object.keys(next)])) {
    if (old[key] === next[key]) continue;
    if (/^(?:pc:|test:pc-)/.test(key)) {
      picked.add('pc-compat.mjs');
      continue;
    }
    if (!/^test(?::|$)/.test(key)) return;
    const commands = value => new Set(value?.split(/\s*&&\s*/));
    const a = commands(old[key]), b = commands(next[key]);
    for (const cmd of new Set([...a, ...b])) {
      if (a.has(cmd) && b.has(cmd)) continue;
      const name = /^node\s+(?:\.\/)?tests\/([\w.-]+\.mjs)$/.exec(cmd)?.[1];
      if (!available.has(name)) return;
      picked.add(name);
    }
  }
  if (picked.size) return picked;
}

// A test that checks the text of a shared program file breaks when that text changes, whatever the short list above says
// (tree-lamps.mjs reads npc.js). These take seconds. The world simulations below take longer and run overnight.
const readsCode = (source, ref) => /\.m?js$/.test(ref) && new RegExp(`\\b(?:readFileSync|rd|read|src|text|source)\\((?:new URL\\()?['"\x60]${ref.replace(/[.]/g, '\\.')}['"\x60]`).test(source);
const slowReaders = new Set(['regional-hwaseong-walls', 'regional-taxi-stands', 'regional-beach-nights', 'regional-daejeon-eunhaeng', 'regional-jeju', 'regional-taehwa-garden',
  'regional-gwangju-chungjang', 'regional-seongan-ped-street', 'regional-plates-day-walks', 'regional-jeju-harbour', 'regional-hahoe-village', 'regional-street-trees',
  'traffic-long-jump', 'highway-headway', 'post-delivery', 'grand-central', 'rest-vehicles', 'korea-street-life', 'i18n-coverage'].map(n => n + '.mjs'));

// Every file that the WebGPU scenes load, read from the scenes, so that a new one needs no line here.
// The planning jobs check out only a few files, so there the scenes come from git.
let sceneFiles;
export function webgpuScenes(whole = existsSync('tests/webgpu/scenes')) {
  if (sceneFiles) return sceneFiles;
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const names = whole ? readdirSync('tests/webgpu/scenes').map(f => 'tests/webgpu/scenes/' + f) : git('ls-tree', '--name-only', 'HEAD', 'tests/webgpu/scenes/').trim().split('\n');
  return sceneFiles = new Set(['tests/webgpu/scenes.js', ...names].flatMap(f => [...(whole ? readFileSync(f, 'utf8') : git('show', 'HEAD:' + f))
    .matchAll(/['"]\/((?:public|src)\/[\w/-]+\.(?:js|json))['"]/g)].map(m => m[1])));
}

// These convert the whole country, replay the whole game or run every PC tool test. Beside other tests they pass the limit of a merge
// check and hold up everybody aboard, so only the nightly run starts them, even when their own file changes. They get more time there.
export const overnight = new Set(['pc-full-pack.mjs', 'pc-source-replay.mjs', 'pc-tools.mjs']);

export function plan(files, tests = suite, read = name => readFileSync('tests/' + name, 'utf8'), manifests) {
  // A shader source stands for the JSON file built from it (scripts/shaders.mjs).
  const changes = new Set(files.filter(f => !docs.test(f) || twinTables.test(f))
    .map(f => f.replace(/^data\/shaders\/([\w-]+)\/.*/, 'public/data/$1.json')));
  const available = new Set(tests);
  const selected = new Map();
  const add = (name, reason) => {
    if (!available.has(name)) throw new Error('Unknown test in CI mapping: ' + name);
    if (!selected.has(name) && !overnight.has(name)) selected.set(name, reason);
  };
  for (const f of changes) {
    if (/^(?:public|scripts)\/north\//.test(f)) {
      const pack = /^(?:public\/north\/([\w-]+)\.bin|scripts\/north\/([\w-]+)\.(?:py|mjs))$/.exec(f);
      const feature = pack && northPacks.get(pack[1] || pack[2]);
      add((feature || 'north-map') + '.mjs', f);
    }
    for (const name of shared.get(f) || []) add(name + '.mjs', f);
    if (dirname(f) === 'tests' && available.has(basename(f))) add(basename(f), f);
    if (available.has('webgpu-parity.mjs') && webgpuScenes().has(f)) add('webgpu-parity.mjs', f);
    const sibling = basename(f).replace(/\.[^.]+$/, '').replace(/^(?:bake|build|gen)-/, '') + '.mjs';
    if (available.has(sibling) && sibling !== 'index.mjs') add(sibling, f);
    // public/markets/KEY.js and KEY-*.js belong to tests/market-KEY.mjs. The files all markets share run every market test.
    const market = /^public\/markets\/([a-z]+)(?:-[\w-]+)?\.js$/.exec(f)?.[1];
    if (market) {
      const own = `market-${market}.mjs`, every = /^(?:list|merchants|keepers|voices|rows|walls|floor)$/.test(market);
      for (const name of tests) if (name === own || name === 'market-merchants.mjs' || every && name.startsWith('market-')) add(name, f);
    }
    if (/^public\/markets\/(?:kit|sheets)\//.test(f)) for (const name of tests) if (name === 'market-kit.mjs' || name === 'market-merchants.mjs') add(name, f);
    for (const [pattern, names] of owners) {
      if (pattern.test(f)) for (const name of names) add(name + '.mjs', f);
    }
  }
  // Include direct imports (also dynamic import and new URL paths) and
  // literal repository asset paths. Avoid matching generic filenames.
  const shops = [...changes].find(f => /^public\/chunks\/s_/.test(f));
  for (const name of tests) {
    if (!changes.size || selected.has(name) || overnight.has(name) || name === 'ci-tests.mjs') continue;
    const source = read(name);
    // Most tests put the name of a shop file together from the tile. All that read any take two minutes.
    if (shops && /\bs_(?:['"]|\$\{|-?\d+_-?\d+\.json)|\bsFile\b/.test(source)) { add(name, shops); continue; }
    for (const [, ref] of source.matchAll(/['"\x60]((?:\.\.?\/|src\/|public\/|scripts\/|data\/|tests\/)[^'"\x60\n$]+)['"\x60]/g)) {
      const f = ref.startsWith('.') ? posix.join('tests', ref) : ref;
      const match = changes.has(f) ? f : changes.has('public/' + f) ? 'public/' + f : null;
      // north-map imports standalone checks for full runs. Editing one of
      // those checks should run it alone, unless it was removed or renamed.
      if (name === 'north-map.mjs' && match?.startsWith('tests/') &&
          imports[name].includes(match.slice(6)) && available.has(match.slice(6))) continue;
      if (match && (!shared.has(match) || readsCode(source, ref) && !slowReaders.has(name))) { add(name, match); break; }
    }
  }
  const geometry = [...changes].some(f => /^(?:src\/(?:chunk-|worker-|streamer|districts|landmarks)|public\/(?:chunks\/|korea\/|zones\/|snu\/|structs\/|models\/|data\/(?:landmarks|world-static|road))|scripts\/(?:build-|audit-conflicts))/.test(f));
  const browserFiles = new Set(changes);
  const helpers = changes.has('package.json') && helperTests(manifests?.before, manifests?.after, available);
  if (helpers) {
    browserFiles.delete('package.json');
    for (const name of helpers) add(name, 'package.json');
  }
  const areas = uiScope(browserFiles);
  // Test-only edits still run their selected checks, including any which
  // read dist. Skip the game launch when no deployed files changed.
  const testsOnly = changes.size > 0 && [...changes].every(f => f.startsWith('tests/') && !standalone.has(basename(f)));
  return { ...browserChecks(browserFiles), docsOnly: !changes.size, geometry, testsOnly, ui: !!areas, areas, selected };
}

function changedFiles(base) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\0').filter(Boolean);
  const hosted = process.env.GITHUB_ACTIONS === 'true';
  const fork = hosted ? base : git('merge-base', base, 'HEAD')[0].trim();
  const files = git('diff', '--name-only', '--no-renames', '-z', fork, ...(hosted ? ['HEAD'] : []), '--');
  if (!hosted) files.push(...git('ls-files', '--others', '--exclude-standard', '-z'));
  const manifests = files.includes('package.json') ? {
    before: JSON.parse(git('show', fork + ':package.json')[0]),
    after: JSON.parse(hosted ? git('show', 'HEAD:package.json')[0] : readFileSync('package.json', 'utf8')),
  } : undefined;
  return { files, manifests };
}

// Run the near/far pedestrian frame budget on an otherwise idle runner.
export function phaseFor(name) {
  name = name.split(' ')[0];
  // Every test that asserts a citizen budget in ms a frame belongs here: beside a second worker the same code measured 1.2 to 2.2 ms.
  if (['regional-beach-nights.mjs', 'regional-daejeon-eunhaeng.mjs', 'regional-hwaseong-walls.mjs', 'korea-evening-home.mjs',
    'korea-crowd-time.mjs', 'regional-beach-walkers.mjs', 'regional-night-crowd.mjs', 'regional-weekday-evening.mjs'].includes(name)) return 'isolated';
  return 'remaining';
}

// Local full runs include the common checks. The hosted workflow runs them
// once on the built tree and runs the four environment-dependent files separately.
const common = ['validate-assets.mjs', 'i18n-coverage.mjs', 'indoor-furnishings.mjs'];
const terrain = ['korea-bike-paths-water.mjs', 'korea-ferries.mjs', 'port-boats-rendered.mjs'];
const blender = ['asset-watermark.mjs'];
const imports = {
  'north-map.mjs': ['north-homes.mjs', 'north-pages.mjs', 'north-settlements.mjs', 'north-studies.mjs',
    'north-wardrobe.mjs', 'north-cycles.mjs', 'north-park.mjs', 'north-waiting.mjs', 'north-signals.mjs', 'north-pier.mjs', 'north-fair.mjs', 'dmz-border.mjs', 'dmz-cranes.mjs', 'dmz-heron.mjs', 'dmz-goral.mjs'],
  'npc-gait.mjs': ['crowd-grip.mjs'],
};
// Only independent read-only simulations go in the two-worker lane. Timed
// tests and tests that write fixtures stay sequential during full runs.
const independent = new Set([
  'regional-taxi-stands', 'regional-downtown-lamps', 'regional-civic-fronts-look',
  'regional-fuel-rail', 'regional-fuel-arrivals', 'korea-taxi-ranks',
].map(name => name + '.mjs'));

// Only these independent read-only integrations can run concurrently at
// night. Keep fixture writers, frame budgets and unknown tests isolated.
const nightlyParallel = new Set([
  ...independent,
  ...[
    'autopilot-drive', 'regional-civic-fronts', 'seoul-cyclists', 'korea-cyclists',
    'traffic-drive', 'korea-school-runs', 'regional-late-taxis', 'korea-crowd-connected',
    'korea-rush-hours', 'korea-terminals', 'korea-bus-shelters', 'korea-roadworks',
    'regional-emergency', 'regional-bases', 'bus-routes', 'bus-service', 'coach-routes', 'regional-ride', 'regional-lot-gates', 'regional-lot-bay-lines', 'north-map',
    'regional-lamp-density', 'regional-block-yards-rails', 'traffic-fork-clearance',
    'korea-bus-day', 'korea-arterial-rush', 'regional-city-buses', 'regional-roadworks-excavator',
    'regional-fuel-traffic', 'korea-regional-coaches', 'korea-intercity-daejeon',
    'korea-rush-congestion', 'traffic-long-jump', 'korea-intercity-coaches', 'traffic-snu',
    'korea-rush-queues', 'korea-rush-queue-depth', 'korea-night-services', 'seoul-school-runs',
    'regional-emergency-livery', 'regional-props-rail', 'seoul-bus-dwell', 'regional-bare-plazas',
    'regional-meal-delivery', 'regional-block-yards', 'regional-apt-lots', 'regional-school-buses',
    'regional-campus-tracks', 'regional-hanok-ridge', 'regional-apt-lots-ground',
    'regional-yard-stall-clear', 'regional-terminal-bays', 'regional-ktx-forecourts',
    'regional-osm-fuel-ev', 'regional-night-buses', 'regional-station-plazas',
    'regional-seongnam-arcade',
  ].map(name => name + '.mjs'),
]);

// Reuse the idle browser runner after its GPU probes. Partition only after
// deduplication and keep all timing-sensitive tests in a serial queue.
// The WebGPU pictures (28 minutes) go there too: with them the verify runner passed its limit of 150 minutes on 2026-12-26.
const regionalOrTransport = /^(?:regional|korea|seoul|road|traffic|bus|station|lane|freight|webgpu)-/;
export function regressionGroups(entries, nightly, runner = 'all') {
  const safe = nightly ? nightlyParallel : independent;
  const parallel = entries.filter(e => safe.has(e.name));
  const serial = entries.filter(e => !safe.has(e.name));
  if (runner === 'all') return [parallel, serial];
  if (!nightly || !['verify', 'browser'].includes(runner)) throw new Error('Invalid nightly runner: ' + runner);
  const browser = runner === 'browser';
  return [browser ? [] : parallel, serial.filter(e => regionalOrTransport.test(e.name) === browser)];
}

export function executionPlan(names, hosted = false) {
  const files = new Set(names);
  if (hosted) for (const name of [...common, ...terrain, ...blender]) files.delete(name);
  for (const [parent, children] of Object.entries(imports)) {
    if (!files.has(parent)) continue;
    const source = readFileSync('tests/' + parent, 'utf8');
    for (const child of children) {
      if (source.includes("await import('./" + child + "')")) files.delete(child);
    }
  }
  const paired = files.has('regional-taxi-stands.mjs') && files.delete('regional-ktx-taxi-queue.mjs');
  // Each backend and part by itself, the long ones first. One backend as a whole takes longer on a runner than one test may.
  return units(files).map(unit => {
    const [name, ...args] = unit.split(' ');
    return { name, args: paired && name === 'regional-taxi-stands.mjs' ? ['--with-queue'] : args };
  });
}

// Flight uses a fixed 20 s sample. In the same build as scene-cost it got
// just 10 tiles on one runner. Keep the real tile count and the same retry policy.
// On a CPU renderer the scene and memory probes can each time out when
// launched together. Local opt-in keeps the same tests, deadlines and retries.
export function flightGroups(entries, workers, serialWebGL = false) {
  const alone = [], rest = [];
  for (const e of entries) {
    const separate = e.name === 'flight-waste.mjs' ||
      (serialWebGL && (e.name === 'scene-cost.mjs' || e.name === 'memory-growth.mjs'));
    (workers > 1 && separate ? alone : rest).push(e);
  }
  return [alone, rest];
}

// Only let a spare core take work already allowed on three workers at night.
// Keep the normal queue ordered and leave timed samples outside this pool.
export function extraQueue(entries, cores) {
  if (cores < 4 || entries.length < 3) return [entries, []];
  const regular = [], extra = [];
  for (const entry of entries) (nightlyParallel.has(entry.name) ? extra : regular).push(entry);
  return [regular, extra];
}

export async function run(entries, { retry = false, workers = 1, spare = false, strict = false, minutes = process.env.KOOP_TEST_SCOPE === 'pr' ? 9 : 20 } = {}) {
  let passed = 0, retried = 0;
  const failures = [], skips = [];
  async function worker(take) {
    for (let entry; (entry = take());) {
      const { name, args } = entry;
      const file = 'tests/' + name;
      console.log('Running ' + [file, ...args].join(' '));
      const started = performance.now(), most = overnight.has(name) ? Math.max(minutes, 30) : minutes;
      const execute = () => new Promise((done, reject) => {
        let skipped = false;
        const child = spawn(process.execPath, [file, ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
        createInterface({ input: child.stdout }).on('line', line => {
          console.log(line);
          if (line.trimStart().startsWith('[SKIP]')) {
            skips.push(name);
            skipped = true;
          }
        });
        // A test that waits for something that never comes would use up the job's 15 minutes and leave no name.
        const limit = setTimeout(() => { console.error('Stopped after ' + most + ' minutes: ' + file); child.kill('SIGKILL'); }, most * 60e3);
        child.once('error', reject).once('close', code => {
          clearTimeout(limit);
          const elapsed = (performance.now() - started) / 1000;
          if (elapsed >= 2) console.log('[timing] ' + name + ' ' + elapsed.toFixed(1) + 's');
          done(code === 0 && !(strict && skipped));
        });
      });
      if (await execute()) { passed++; continue; }
      const stopped = performance.now() - started >= most * 60e3;
      if (retry && !stopped && await execute()) {
        retried++;
        passed++;
        console.log('::warning file=' + file + '::Passed only on retry');
        continue;
      }
      console.error('Failed ' + file);
      failures.push([file, ...args].join(' '));
    }
  }
  const localWebGL = !process.env.GITHUB_ACTIONS && process.env.KOOP_SERIAL_WEBGL === '1';
  const [alone, rest] = flightGroups(entries, workers, localWebGL);
  let first = 0, next = 0, other = 0;
  await worker(() => alone[first++]);
  const [regular, extra] = extraQueue(rest, spare ? availableParallelism() : 0);
  const takeExtra = () => extra[other++];
  const pool = Array.from({ length: workers }, () => worker(() => regular[next++] ?? takeExtra()));
  if (extra.length) pool.push(worker(takeExtra));
  await Promise.all(pool);
  if (!entries.length) return;
  const summary = 'Node processes: ' + passed + ' succeeded, ' + failures.length + ' failed, ' +
    retried + ' recovered on retry. Skipped checks: ' + skips.length + (skips.length ? ' (' + skips.join(', ') + ')' : '');
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '- ' + summary + '\n');
  if (failures.length) {
    console.error('Failed tests:', failures.join(', '));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, base = 'origin/main', phase] = process.argv.slice(2);
  // Child simulations inherit the scope. Direct file runs remain exhaustive.
  const nightly = mode === 'nightly' || (mode === 'terrain' && base === 'nightly');
  // Tests read the built shader tables. The plan job checks out neither.
  if (mode !== 'plan') {
    (await import('./shaders.mjs')).sync({ log: console.log });
    if (process.env.CI) (await import('./lib/bank-heights-fresh.mjs')).freshBankHeights();
  }
  process.env.KOOP_TEST_SCOPE = mode === 'related' ? 'pr' : nightly ? 'nightly' : 'full';
  if (mode === 'full' || mode === 'nightly') {
    const entries = executionPlan(suite, base === '--hosted');
    const [parallel, serial] = regressionGroups(entries, nightly, base === '--hosted' ? phase : undefined);
    const workers = Math.min(availableParallelism(), nightly ? 3 : 2);
    console.log(mode + ': ' + parallel.length + ' independent (' + workers + ' workers), ' + serial.length + ' isolated');
    await run(parallel, { retry: true, workers });
    await run(serial, { retry: true });
  } else if (mode === 'terrain' || mode === 'blender') {
    const names = mode === 'terrain' ? terrain : blender;
    await run(names.map(name => ({ name, args: ['--require-' + mode] })), { strict: true });
  } else if (mode === 'only') {
    const names = process.argv.slice(3);
    if (!names.length || names.some(n => !suite.includes(n))) throw new Error('Expected test names');
    await run(executionPlan(names.filter(n => phaseFor(n) === 'isolated')), { retry: true });
    if (!process.exitCode) await run(executionPlan(names.filter(n => phaseFor(n) !== 'isolated')), { workers: 2 });
  } else if (mode === 'plan' || mode === 'related') {
    const { files, manifests } = changedFiles(base);
    const message = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' ? execFileSync('git', ['log', '-1', '--format=%B'], { encoding: 'utf8' }) : '';
    const { docsOnly, geometry, testsOnly, ui, areas, render, flight, selected } = narrow(plan(files, suite, undefined, manifests), message);
    if (!phase) {
      console.log(docsOnly ? 'Documentation only' : 'Related tests: ' + selected.size);
      if (render) console.log('Browser: renderer, GPU memory and mobile');
      if (flight) console.log('Browser: flight streaming and GPU uploads');
      if (ui) console.log('UI verification (ko, en): ' + areas);
      if (testsOnly) console.log('Tests only, skip game launch');
      for (const [name, file] of selected) console.log('  ' + name + ' <- ' + JSON.stringify(file));
      if (!docsOnly && !selected.size && !ui && !render && !flight) {
        console.log('No matching feature tests. Review the mapping. The workflow still runs the common checks.');
      }
    }
    const checks = { render, flight, ui, areas, selected };
    const event = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) : {};
    if (rides(event)) for (const name of leftToTrain(files, checks)) {
      if (!selected.delete(name)) checks[name] = false;
      console.log('Left to the combined check of the merge train: ' + name);
    }
    if (mode === 'plan' && process.env.GITHUB_OUTPUT) {
      // Until a PR asks to be merged, only the build job runs. The label starts the rest (ci.yml).
      const quick = process.env.QUICK === 'true';
      if (quick) console.log('Quick check. The label "ready to merge" or "full check" starts: ' + (splitChecks(checks).join(', ') || 'nothing more'));
      const outputs = { docs: docsOnly, geometry, testsOnly, areas, quick, jobs: JSON.stringify(quick ? [] : splitChecks(checks)) };
      appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([k, v]) => k + '=' + v + '\n').join(''));
    }
    if (mode === 'related') {
      const names = phase ? testsFor(phase, checks) : [...selected.keys()];
      await run(executionPlan(names.filter(n => phaseFor(n) === 'isolated')), { retry: true });
      if (!process.exitCode) await run(executionPlan(names.filter(n => phaseFor(n) !== 'isolated')), {
        workers: 2, spare: process.env.GITHUB_ACTIONS === 'true' && /^tests-/.test(phase),
      });
    }
  } else throw new Error('Expected plan, related, only, nightly, full, terrain or blender');
}
