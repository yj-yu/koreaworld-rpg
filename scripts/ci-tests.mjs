// The PR checkout is a synthetic merge. HEAD^1 is its base, even for a
// multi-commit PR. Disable rename detection to include both old and new owners.
import { createInterface } from 'node:readline';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, posix, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const standalone = new Set(['asset-audit.mjs', 'perf-budget.mjs']);
const suite = readdirSync('tests').filter(f => f.endsWith('.mjs') && !standalone.has(f)).sort();
const docs = /^(?:docs\/|design-principle\/changes\/|\.github\/(?:ISSUE_TEMPLATE\/|PULL_REQUEST_TEMPLATE\.md$))|\.md$/i;

// These files are fixtures for hundreds of unrelated world simulations.
// Exercise their own contracts on PRs, and all consumers overnight.
const shared = new Map(Object.entries({
  'public/npc/npc.js': ['npc-sim', 'npc-daily-life', 'npc-spawn-identity', 'npc-seoul-crossing', 'citizen-drawer'],
  'tests/helpers/real-chunks.mjs': ['real-chunks-cache', 'station-artium', 'traffic-fork-clearance'],
  'src/streamer.js': ['stream-collision-grid', 'stream-shell-prepare', 'zero-hitch-skip'],
  'src/chunk-worker.js': ['worker-geometry-check', 'worker-commercial-trim'],
  'src/worker-tables.js': ['worker-geometry-check', 'worker-commercial-trim'],
  'src/chunk-format.js': ['data-contracts', 'worker-geometry-check'],
  'src/chunk-decode.js': ['data-contracts', 'worker-geometry-check'],
  'src/traffic/index.js': ['traffic-drive', 'traffic-signals', 'night-flash'],
  'src/fleet/models.js': ['fleet-lamps', 'fleet-wheels', 'traffic-vehicle-lod'],
  'src/props/streetlights.js': ['traffic-signals', 'korea-c3-lamps'],
  'src/korea-stream.js': ['korea-stream', 'terrain-mesh-reuse'],
  'src/street-props.js': ['sidewalk-props'],
  'src/districts.js': ['landmark-anchors', 'i18n-place-names'],
  'public/data/korea-atlas.json': ['korea-stream'],
  'public/data/korea-overview.bin': ['korea-stream'],
  'public/data/traffic-meta.json': ['traffic-signals', 'traffic-smooth'],
  'public/data/world-static.json': ['data-contracts', 'landmark-anchors'],
  'public/data/landmarks-meta.json': ['landmark-anchors', 'landmark-skyline'],
  'public/chunks/manifest.json': ['data-contracts', 'terrain-overview-mask'],
  'public/i18n/en.json': ['i18n-names-en', 'i18n-no-romanised-ui'],
  'public/i18n/i18n.js': ['i18n-names-en', 'i18n-place-names'],
  'public/journey/city-discovery.js': ['city-discovery'],
  'public/contribute/asset-checks.mjs': ['validate-assets'],
  'scripts/lib/han-river.mjs': ['han-bridges', 'han-bank-clearance'],
  'scripts/lib/world-static.mjs': ['data-contracts', 'landmark-anchors'],
}));

// Runtime-loaded scripts, baked output and shared entry points have no
// reliable import edge. List the feature's integration tests explicitly.
const owners = [
  [/^tests\/helpers\/taxi-queue\.mjs$/, ['regional-taxi-stands', 'regional-ktx-taxi-queue']],
  [/^public\/racing\//, ['kr-racing-walking-realism']],
  [/^public\/mobile\//, ['citizen-drawer', 'mobile-shop-choice']],
  [/^public\/ui\/(?:screens|menus|room-transition)\./, ['citizen-drawer', 'home-indoor-ui']],
  [/^public\/ui\/(?:transport|instruments|vehicles)/, ['citizen-drawer', 'traffic-render-camera']],
  [/^public\/(?:home|interact)\/(?:home|indoor-ui|city-interact)\./, ['home-indoor-ui', 'home-access']],
  [/^(\.github\/(?:actions|workflows)\/|scripts\/ci-tests\.mjs)/, ['ci-tests']],
  [/^(?:index\.html|src\/(?:main|startup|seoul-boot)\.js)/, ['startup']],
  [/^(?:src\/(?:ui|npc)\/.*\.css|src\/mobile-touch\.css|public\/(?:npc\/npc-ui|ui\/menu)\.js)/, ['citizen-drawer']],
  [/^public\/(?:journey\/city-sounds|ui\/menu)/, ['city-sounds']],
  [/^(?:public\/(?:phone\/|ui\/phone)|src\/phone)/, ['phone']],
  [/^(?:src\/search\/|public\/journey\/search)/, ['search', 'search-teleport']],
  [/^src\/(?:map-|minimap)/, ['minimap-geometry']],
  [/^src\/(?:subway|metro)/, ['metro-view']],
  [/^(?:src\/avatar\/|public\/avatar)/, ['avatar-motion']],
  [/^(?:public\/traffic-ext\/autopilot|src\/traffic\/index)/, ['autopilot-drive']],
  [/^src\/traffic\//, ['traffic-smooth']],
  [/^(?:scripts\/bake-farm-vehicles|public\/(?:traffic-ext\/farm-vehicles|data\/farm\/))/, ['farm-vehicles']],
  [/^(?:scripts\/bake-mall-exits|public\/props-ext\/mall-exits)/, ['regional-daejeon-eunhaeng']],
  [/^(?:src\/(?:chunk-worker|worker-tables)|public\/structs\/|scripts\/(?:build-deck|lib\/deck-))/, ['elevated-roads']],
  [/^src\/landmarks\//, ['landmark-anchors', 'landmark-merge']],
  [/^(?:src\/(?:chunk-|streamer|worker-init)|public\/data\/worker-tables)/, ['data-contracts']],
];

export function plan(files, tests = suite, read = name => readFileSync('tests/' + name, 'utf8')) {
  const changes = new Set(files.filter(f => !docs.test(f)));
  const available = new Set(tests);
  const selected = new Map();
  const add = (name, reason) => {
    if (!available.has(name)) throw new Error('Unknown test in CI mapping: ' + name);
    if (!selected.has(name)) selected.set(name, reason);
  };
  for (const f of changes) {
    for (const name of shared.get(f) || []) add(name + '.mjs', f);
    if (dirname(f) === 'tests' && available.has(basename(f))) add(basename(f), f);
    const sibling = basename(f).replace(/\.[^.]+$/, '').replace(/^(?:bake|build|gen)-/, '') + '.mjs';
    if (available.has(sibling) && sibling !== 'index.mjs') add(sibling, f);
    for (const [pattern, names] of owners) {
      if (pattern.test(f)) for (const name of names) add(name + '.mjs', f);
    }
  }
  // Include direct imports (also dynamic import and new URL paths) and
  // literal repository asset paths. Avoid matching generic filenames.
  for (const name of tests) {
    if (!changes.size || selected.has(name) || name === 'ci-tests.mjs') continue;
    const source = read(name);
    for (const [, ref] of source.matchAll(/['"\x60]((?:\.\.?\/|src\/|public\/|scripts\/|data\/|tests\/)[^'"\x60\n$]+)['"\x60]/g)) {
      const f = ref.startsWith('.') ? posix.join('tests', ref) : ref;
      const match = changes.has(f) ? f : changes.has('public/' + f) ? 'public/' + f : null;
      if (match && !shared.has(match)) { add(name, match); break; }
    }
  }
  const geometry = [...changes].some(f => /^(?:src\/(?:chunk-|worker-|streamer|districts|landmarks)|public\/(?:chunks\/|korea\/|zones\/|snu\/|structs\/|models\/|data\/(?:landmarks|world-static|road))|scripts\/(?:build-|audit-conflicts))/.test(f));
  return { docsOnly: !changes.size, geometry, selected };
}

function changedFiles(base) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\0').filter(Boolean);
  if (process.env.GITHUB_ACTIONS === 'true') {
    return git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD', '--');
  }
  // Local worktrees may not have integrated the latest target branch yet.
  const fork = git('merge-base', base, 'HEAD')[0].trim();
  return [...git('diff', '--name-only', '--no-renames', '-z', fork, '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z')];
}

// Run the near/far pedestrian frame budget on an otherwise idle runner.
export function phaseFor(name) {
  if (['regional-beach-nights.mjs', 'regional-daejeon-eunhaeng.mjs', 'regional-hwaseong-walls.mjs'].includes(name)) return 'isolated';
  // These read-only simulations can overlap the build once timing is over.
  if (['autopilot-drive.mjs', 'sidewalk-props.mjs', 'regional-taxi-stands.mjs',
    'regional-ktx-taxi-queue.mjs'].includes(name)) return 'world';
  return 'remaining';
}

// Local full runs include the common checks. The hosted workflow runs them
// once on the built tree and runs the four environment-dependent files separately.
const common = ['validate-assets.mjs', 'i18n-coverage.mjs', 'indoor-furnishings.mjs'];
const terrain = ['korea-bike-paths-water.mjs', 'korea-ferries.mjs', 'port-boats-rendered.mjs'];
const blender = ['asset-watermark.mjs'];
const imports = {
  'north-map.mjs': ['north-homes.mjs', 'north-pages.mjs', 'north-studies.mjs'],
  'npc-gait.mjs': ['crowd-grip.mjs'],
};
// Only independent read-only simulations go in the two-worker lane. Timed
// tests and tests that write fixtures stay sequential during full runs.
const independent = new Set([
  'regional-taxi-stands', 'regional-downtown-lamps', 'regional-civic-fronts-look',
  'regional-fuel-rail', 'regional-fuel-arrivals', 'korea-taxi-ranks',
].map(name => name + '.mjs'));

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
  return [...files].map(name => ({
    name, args: paired && name === 'regional-taxi-stands.mjs' ? ['--with-queue'] : [],
  }));
}

async function run(entries, { retry = false, workers = 1, strict = false } = {}) {
  let next = 0, passed = 0, retried = 0;
  const failures = [], skips = [];
  async function worker() {
    while (next < entries.length) {
      const { name, args } = entries[next++];
      const file = 'tests/' + name;
      console.log('Running ' + [file, ...args].join(' '));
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
        child.once('error', reject).once('close', code => done(code === 0 && !(strict && skipped)));
      });
      if (await execute()) { passed++; continue; }
      if (retry && await execute()) {
        retried++;
        passed++;
        console.log('::warning file=' + file + '::Passed only on retry');
        continue;
      }
      console.error('Failed ' + file);
      failures.push(file);
    }
  }
  await Promise.all(Array.from({ length: workers }, worker));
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
  if (mode === 'full') {
    const entries = executionPlan(suite, base === '--hosted');
    await run(entries.filter(e => independent.has(e.name)), { retry: true, workers: 2 });
    await run(entries.filter(e => !independent.has(e.name)), { retry: true });
  } else if (mode === 'terrain' || mode === 'blender') {
    const names = mode === 'terrain' ? terrain : blender;
    await run(names.map(name => ({ name, args: ['--require-' + mode] })), { strict: true });
  } else if (mode === 'plan' || mode === 'related') {
    const { docsOnly, geometry, selected } = plan(changedFiles(base));
    if (!phase) {
      console.log(docsOnly ? 'Documentation only' : 'Related tests: ' + selected.size);
      for (const [name, file] of selected) console.log('  ' + name + ' <- ' + JSON.stringify(file));
      if (!docsOnly && !selected.size) {
        console.log('No matching feature tests. Review the mapping. The workflow still runs the common checks.');
      }
    }
    if (mode === 'plan' && process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, 'docs=' + docsOnly + '\ngeometry=' + geometry + '\n');
    }
    if (mode === 'related') {
      if (phase && !['isolated', 'world', 'remaining'].includes(phase)) throw new Error('Unknown phase ' + phase);
      const names = [...selected.keys()];
      if (!phase || phase === 'isolated') await run(executionPlan(names.filter(n => phaseFor(n) === 'isolated')), { retry: true });
      if (!process.exitCode && phase !== 'isolated') {
        await run(executionPlan(names.filter(n => phase ? phaseFor(n) === phase : phaseFor(n) !== 'isolated')), { workers: 2 });
      }
    }
  } else throw new Error('Expected plan, related, full, terrain or blender');
}
