// Merge train: every ready PR is joined onto main, checked once as one result, and lands together.
// If tests fail on the combined result, a short job reruns only those tests and halves the group until the PRs that break
// them are named. Any other failure is narrowed down by halving the group.
//   node scripts/merge-train.mjs add 123 [124 ...]   join (the same as adding the label)
//   node scripts/merge-train.mjs remove 123          leave
//   node scripts/merge-train.mjs list                who is waiting and why
//   node scripts/merge-train.mjs run                 drive it (only the Merge train workflow does this)
//   node scripts/merge-train.mjs blame               name the PRs that break given tests (merge-train-blame.yml)
// `run` reads PR branches as git objects only. Their code runs in checks.yml, with a read-only token.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as join_ } from 'node:path';
import { pathToFileURL } from 'node:url';
import { overlap, plan, readsBuild } from './ci-tests.mjs';
import { alignShaderKeys, DICTIONARY, sayOnce, groupOf, isSharedList, keepParts, mergeShared, recountRegistry, REGISTRY } from './lib/json-merge.mjs';

export const label = 'ready to merge';
// Works on branches that are older than the script too.
const MERGE_MAIN = '```\ngit fetch origin main && mkdir -p /tmp/koop && git archive origin/main scripts/merge-main.mjs scripts/lib/json-merge.mjs | tar -x -C /tmp/koop && node /tmp/koop/scripts/merge-main.mjs\n```';
const OWN_CHECK = 'its own full check is not finished';
const urgent = 'urgent'; // Published as soon as it lands.
const repo = 'repos/yj-yu/koreaworld-rpg/';
const lanes = 2; // Combined results checked side by side. Each one takes up to eight of about twenty runners.
const groupSize = 15; // The most PRs in one combined result. See nextTrials.
const few = 3; // So many latecomers are worth a check of their own.
const options = { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] };
const git = (...args) => execFileSync('git', args, options).trim();
const wait = ms => new Promise(r => setTimeout(r, ms));

function api(path, ...args) {
  for (let i = 0; ; i++) {
    try {
      const out = execFileSync('gh', ['api', repo + path, ...args], options);
      return out ? JSON.parse(out) : null;
    } catch (e) {
      // Reads are repeated after a short outage. Writes are not, because they may have gone through.
      if (i === 3 || args.includes('-X') || !/HTTP 5\d\d|timeout|connection/i.test(String(e.stderr))) throw e;
      execFileSync('sleep', [String(5 << i)]);
    }
  }
}

// A push and a label in the same second start two runs, and one cancels the other. The one that goes on decides.
function deciding(runs) {
  const full = runs.filter(r => r.conclusion !== 'skipped' && !/^Quick, /.test(r.display_title));
  return full.find(r => r.conclusion === 'success') || full.find(r => r.status !== 'completed') || full.find(r => r.conclusion !== 'cancelled') || full[0];
}

// The runs of a PR, with the one that only waits for a runner to sum up its jobs already answered (see settled below).
export function answered(runs, jobsOf) {
  const run = deciding(runs), early = run && run.status !== 'completed' && settled(jobsOf(run.id));
  return early ? runs.map(r => r === run ? { ...r, status: 'completed', conclusion: early } : r) : runs;
}

// May this PR board now? { go }, { wait: reason } or { out: reason }. `runs` are its CI runs on this commit, newest first.
export function admit(pr, runs, labelled) {
  if (pr.draft) return { wait: 'draft' };
  if (pr.base.ref !== 'main') return { out: 'The PR does not target main.' };
  const run = deciding(runs);
  // GitHub starts no checks for a PR that conflicts with main, so waiting for them would never end.
  if (!run && pr.mergeable === false) return { out: 'It conflicts with `main`, so its checks cannot start. Run `node scripts/merge-main.mjs` on the branch and push.' };
  if (!run || run.status !== 'completed') return { wait: OWN_CHECK };
  if (run.conclusion !== 'success') return { out: (run.conclusion === 'cancelled' ? 'Its own check was cancelled or ran out of time: ' : 'Its own checks failed: ') + run.html_url };
  // Someone outside could push after a maintainer has read and labelled the PR. The label starts a run too, so the first one counts.
  if (pr.head.repo?.full_name !== pr.base.repo.full_name && !(Date.parse(labelled) >= Date.parse(runs.at(-1).created_at)))
    return { out: 'New commits arrived after the label. Read them and add the label again.' };
  return { go: true };
}

// Charge the upper end of a range. A hyphen between numbers cannot earn
// a saving or priority in the queue.
function amounts(line) {
  const found = [];
  line = line.replace(/(?<=\d),(?=\d{3}(?!\d))/g, '').replace(/[ \t]+/g, ' ');
  const number = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
  const range = String.raw`${number}(?: *(?:([km]) *)?(?:-|~|to) *${number})?`;
  const amount = new RegExp(String.raw`(?<![\d.])([+-] *)?${range} *(?:([km]) *)?(draws?|triangles?|tris?|ms|MB)\b`, 'gi');
  const value = (s, scale) => +s * (scale?.toLowerCase() === 'k' ? 1e3 : scale ? 1e6 : 1);
  for (const match of line.matchAll(amount)) {
    const [, sign, first, firstScale, last, scale, name] = match;
    const unit = /^d/i.test(name) ? 'draws' : /^t/i.test(name) ? 'triangles' : /^ms$/i.test(name) ? 'ms' : 'MB';
    const end = match.index + match[0].length, prev = found.at(-1);
    let n = value(first, firstScale || scale);
    if (last) {
      const other = value(last, scale), lo = Math.min(n, other), hi = Math.max(n, other);
      // PR 915 quoted measurements across tiers in a credit for PR 785.
      // Accept that evidence only inside the attached citation, in the same
      // unit, when the range covers the credit. Signed amounts always count.
      if (!sign && prev?.unit === unit && prev.n < 0 && lo <= -prev.n && -prev.n <= hi &&
          /^\s*\(\s*(?:PR\s*#?|#)\s*[1-9]\d*\b[^()]*$/i.test(line.slice(prev.end, match.index)) &&
          /^[^()]*\)/.test(line.slice(end))) continue;
      n = hi;
    } else if (prev?.unit === unit && prev.n >= 0) {
      // Allow repeated units (16 MB - 64 MB) and explicit sums (+3 MB -2 MB).
      const gap = line.slice(prev.end, match.index);
      if (/^(?:-|~|to)$/i.test((gap + (sign || '')).trim()) && !(prev.signed && gap && sign === '-')) {
        prev.n = Math.max(prev.n, n);
        prev.end = end;
        continue;
      }
    }
    if (!last && sign?.startsWith('-')) n = -n;
    found.push({ unit, n, end, signed: !!sign });
  }
  return found;
}

// Until the game holds an even 60 fps, a change to what players run says what it adds, and may add only a little.
// Triangles are reported for review, but tested on the rendered scene in tests/scene-cost.mjs.
const most = { draws: 2, ms: 0.1, MB: 2 };
const costLine = body => /^[\s>*_-]*(?:cost|비용)[*_]*[ \t]*:[*_]*[ \t]*(\S.*)$/im.exec((body || '').replace(/<!--.*?-->/gs, ''))?.[1];
export function tooCostly(body, files) {
  if (!files.some(f => /^(?:src|public|data\/shaders)\//.test(f) && !f.startsWith('public/i18n/'))) return null;
  const line = costLine(body);
  if (!line) return 'Its description has no `Cost:` line. Write `Cost: none`, or what you measured, such as `Cost: +1 draw, +5k triangles, +0.05 ms, +1 MB`.';
  const found = amounts(line);
  if (found.some(t => !Number.isFinite(t.n))) return 'Write a finite amount on the `Cost:` line.';
  if (!found.length) return /^(?:none|no |negligible|less|lower|없음|줄어)/i.test(line) ? null : 'Its `Cost:` line has neither `none` nor a number with draws, triangles, ms or MB.';
  // What is saved here, or in a merged PR that the line names, counts against what is added.
  const sum = {};
  for (const { unit, n } of found) if (unit !== 'triangles') sum[unit] = (sum[unit] || 0) + n;
  const over = Object.entries(sum).filter(([unit, n]) => n > most[unit] + 1e-9);
  return over.length ? `It adds ${over.map(([unit, n]) => +n.toFixed(3) + ' ' + unit).join(', ')}. Until the game runs at an even 60 fps the limit is ${Object.entries(most).map(e => e[1] + ' ' + e[0]).join(', ')}. Save as much here or name a merged PR that did, such as \`Cost: +5 draws, -6 draws (PR 749)\`.` : null;
}

// Urgent fixes join first, then what saves cost, so that a conflict sends back the others.
export function rank(pr) {
  if (pr.labels.some(l => l.name === urgent)) return 0;
  const line = costLine(pr.body) || '';
  return amounts(line).some(t => t.n < 0) || /(?:^|[\s,])-\d+(?:\.\d+)?\s*%/.test(line) ? 1 : 2;
}

// Suspects are groups known to fail together. Urgent PRs ride in a group of their own, so that no other PR
// can hold them up. Everyone else rides in groups of at most `most`, in the order they queued: one PR in about fifteen
// fails with the others, so a group of 185 never passed and was halved for hours while nothing landed.
export function nextTrials(ready, suspects, max = lanes, first = [], most = groupSize) {
  const cut = g => Array.from({ length: Math.ceil(g.length / most) }, (_, k) => g.slice(k * most, (k + 1) * most));
  const groups = suspects.map(g => g.filter(n => ready.includes(n))).filter(g => g.length).flatMap(cut);
  const held = new Set(groups.flat()), free = ready.filter(n => !held.has(n));
  const front = free.filter(n => first.includes(n)), rest = cut(free.filter(n => !first.includes(n)));
  const all = (front.length ? [front, ...groups, ...rest] : [...rest.slice(0, 1), ...groups, ...rest.slice(1)]).filter(g => g.length);
  return { trials: all.slice(0, max), later: all.slice(max).filter(g => !rest.includes(g)) };
}

// A failed group becomes two halves. A single failed PR leaves the train.
export function split(group) {
  if (group.length === 1) return { drop: group[0], suspects: [] };
  const half = Math.ceil(group.length / 2);
  return { suspects: [group.slice(0, half), group.slice(half)] };
}

function changes(from, to) {
  const files = git('diff', '--name-only', '--no-renames', '-z', from, to, '--').split('\0').filter(Boolean);
  const json = rev => JSON.parse(git('show', rev + ':package.json'));
  const manifests = files.includes('package.json') ? { before: json(from), after: json(to) } : undefined;
  return { files, checks: plan(files, undefined, undefined, manifests) };
}

// What a pass on the old main still needs on the new one: null for everything, `done` for nothing.
export function missing(ours, theirs) {
  const { rerun, tests, phases, build } = overlap(ours, theirs);
  if (rerun.length) return null;
  return { done: !tests.length && !phases.length && !build, tests, phases, build };
}

const ownFile = e => /not our ref/.test(e.stderr);

function join(base, head, message) {
  let tree;
  try { tree = git('-c', 'merge.renames=false', 'merge-tree', '--write-tree', '--no-messages', '-z', base, head).split('\0')[0]; }
  catch (e) {
    // With two merge bases git first joins those. The clone of the train is partial, and git then asked GitHub for the file it
    // had just made itself. That stopped the train four times on 2026-12-28. A merge of `main` into the PR leaves one base.
    if (ownFile(e)) { console.error(`Could not join ${head} onto ${base}: git looks on GitHub for a file it made itself`); return null; }
    if (e.status !== 1) throw e;
    // One PR that cannot be settled waits like any conflict. It must not stop the train for the others.
    try { tree = settle(base, e.stdout.split('\0')); }
    catch (error) { console.error(`Could not settle ${head} onto ${base}: ${error.message}`); return null; }
    if (!tree) return null;
  }
  const said = tidy(base, head, tree);
  if (said.clash !== undefined) {
    console.log(`Two English texts for ${JSON.stringify(said.clash)} with ${head}`);
    return null;
  }
  return git('commit-tree', said.tree, '-p', base, '-p', head, '-m', message);
}

// Conflicts that need no decision, settled as scripts/merge-main.mjs does: shared lists keep the entries of both sides,
// and a made group that both sides changed stays as `base` has it (see GENERATED). Anything else: null.
function settle(base, [tree, ...rows]) {
  const open = new Map(), put = new Map(), groups = new Set(), keyed = [];
  for (const row of rows) {
    const found = /^(\d+) ([0-9a-f]+) ([123])\t(.+)$/s.exec(row);
    if (!found) break;
    const [, mode, oid, stage, file] = found;
    if (mode !== '100644') return null;
    open.set(file, Object.assign(open.get(file) || [], { [stage]: oid }));
  }
  const bytes = oid => execFileSync('git', ['cat-file', 'blob', oid], { ...options, encoding: 'buffer' }), blob = oid => bytes(oid).toString();
  const save = text => execFileSync('git', ['hash-object', '-w', '--stdin'], { ...options, stdio: ['pipe', 'pipe', 'pipe'], input: text }).trim();
  const all = stages => stages[1] && stages[2] && stages[3];
  for (const [file, stages] of open) {
    const group = groupOf(file);
    if (group) groups.add(group);
    else if (isSharedList(file) && all(stages)) {
      const { conflicts, data } = mergeShared(file, ...[1, 2, 3].map(stage => bytes(stages[stage])));
      if (conflicts.length) return null;
      put.set(file, save(data));
    } else if (all(stages) && /\.m?js$/.test(file)) keyed.push(file);
    else return null;
  }
  const dir = mkdtempSync(join_(tmpdir(), 'koop-settle-'));
  try {
    // Both sides counted up the name of a shader (see SHADER_KEY): with main's name on all sides the rest has to merge by itself.
    for (const file of keyed) {
      const stages = open.get(file), sides = alignShaderKeys(blob(stages[2]), blob(stages[1]), blob(stages[3]));
      if (!sides) return null;
      sides.forEach((side, i) => writeFileSync(join_(dir, String(i)), side));
      const merged = spawnSync('git', ['merge-file', '-p', '0', '1', '2'], { ...options, cwd: dir });
      if (merged.status !== 0) return null;
      put.set(file, save(merged.stdout));
    }
    for (const group of groups) {
      for (const file of group.whole) put.set(file, git('rev-parse', `${base}:${file}`));
      for (const [file, patterns] of Object.entries(group.parts)) {
        const stages = open.get(file), mine = blob(git('rev-parse', `${base}:${file}`));
        let text;
        if (!stages) text = keepParts(blob(git('rev-parse', `${tree}:${file}`)), mine, patterns);
        else if (all(stages)) {
          // With the made parts alike on all three sides, what is left to merge was written by hand.
          const sides = [mine, keepParts(blob(stages[1]), mine, patterns), keepParts(blob(stages[3]), mine, patterns)];
          if (sides.includes(null)) return null;
          sides.forEach((side, i) => writeFileSync(join_(dir, String(i)), side));
          const merged = spawnSync('git', ['merge-file', '-p', '0', '1', '2'], { ...options, cwd: dir });
          if (merged.status !== 0) return null;
          text = merged.stdout;
        }
        if (text == null) return null;
        put.set(file, save(text));
      }
    }
    const env = { ...process.env, GIT_INDEX_FILE: join_(dir, 'index') }, index = (...args) => execFileSync('git', args, { ...options, env }).trim();
    index('read-tree', tree);
    for (const [file, oid] of put) index('update-index', '--add', '--cacheinfo', `100644,${oid},${file}`);
    // The clone of the train holds no file contents, and none are needed to write a tree.
    return index('write-tree', '--missing-ok');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export function within(commit, base) {
  try { git('merge-base', '--is-ancestor', commit, base); return true; } catch (e) { if (e.status === 1) return false; throw e; }
}

// A clean merge can silently undo a range of main (#2920, #2978). The
// branch began by merging a newer topic onto an old main, but the result
// used the old tree for paths that neither side needed to resolve.
// Check only this ancestry shape. A normal topic merge or a separate
// revert on top of a correct merge is not evidence of a lost update.
export function lostUpdates(base, head) {
  const first = git('rev-list', '--first-parent', '--parents', '--merges', head, '^' + base).split('\n').at(-1);
  const [merge, old, topic, extra] = first.split(' ');
  if (!topic || extra || !within(old, base) || !within(old, topic)) return;
  const shared = git('merge-base', '--all', base, topic);
  if (shared === old || shared.includes('\n') || !within(old, shared)) return;
  const paths = (a, b) => git('diff', '--name-only', '--no-renames', '-z', a, b, '--').split('\0').filter(Boolean);
  const lost = new Set(paths(old, shared));
  // The topic kept the new version. Both the merge and today's PR still
  // have the old version, and main has not changed this path since.
  for (const file of paths(shared, topic)) lost.delete(file);
  for (const file of paths(old, merge)) lost.delete(file);
  if (merge !== head) for (const file of paths(old, head)) lost.delete(file);
  if (shared !== base) for (const file of paths(shared, base)) lost.delete(file);
  if (lost.size) return { merge, old, shared, count: lost.size };
}

export { sayOnce };
// Count shared entries even if Git joined the lines cleanly. Read no new
// registry blob when the result is already the file of one side.
function tidy(base, head, tree) {
  const changed = git('diff', '--name-only', '--diff-filter=AM', base, tree, '--', DICTIONARY, REGISTRY).split('\n');
  const read = file => execFileSync('git', ['show', `${tree}:${file}`], options);
  const edits = new Map();
  let clash;
  if (changed.includes(DICTIONARY)) {
    const text = read(DICTIONARY), once = sayOnce(text);
    clash = once.clash;
    if (once.text !== text) edits.set(DICTIONARY, once.text);
  }
  if (changed.includes(REGISTRY) && git('diff', '--name-only', head, tree, '--', REGISTRY) &&
      git('ls-tree', tree, '--', REGISTRY).startsWith('100644 ')) {
    const text = read(REGISTRY), counted = recountRegistry(text);
    if (text !== counted) edits.set(REGISTRY, counted);
  }
  if (!edits.size) return { tree, clash };
  const dir = mkdtempSync(join_(tmpdir(), 'koop-tidy-'));
  try {
    const run = (input, ...args) => execFileSync('git', args, { ...options, input, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, GIT_INDEX_FILE: join_(dir, 'index') } }).trim();
    run('', 'read-tree', tree);
    for (const [file, data] of edits) {
      const oid = run(data, 'hash-object', '-w', '--stdin');
      run('', 'update-index', '--cacheinfo', `100644,${oid},${file}`);
    }
    return { tree: run('', 'write-tree', '--missing-ok'), clash };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Merge commits in order, exactly as they will land. A PR that conflicts with an earlier one waits for the next train.
export function assemble(base, prs) {
  const aboard = [], alone = [], later = [];
  let tip = base;
  for (const pr of prs) {
    const next = join(tip, pr.head.sha, `Merge pull request #${pr.number} from ${pr.head.label.replace(':', '/')}\n\n${pr.title}`);
    if (next) { tip = next; aboard.push(pr); }
    else if (tip === base || !join(base, pr.head.sha, 'try')) alone.push(pr);
    else later.push(pr);
  }
  return { tip, aboard, alone, later };
}

// Who came first goes first. An older PR that merges by itself and only waits for its own check would be sent back if a younger one
// that conflicts with it landed meanwhile, and again after the next merge of `main` (2026-12-24: PR 1434 six times). So the younger
// one waits, for at most 45 minutes after the last commit of the older one, and never when it is urgent.
// `waits`: PRs whose own check is still running, `clash(a, b)`: whether b no longer joins once a is in.
export function reserve(ready, waits, clash, now = Date.now(), patience = 45 * 60e3) {
  const held = new Map();
  for (const pr of ready) {
    if (pr.labels.some(l => l.name === urgent)) continue;
    const first = waits.find(w => w.pr.number < pr.number && now - w.since < patience && clash(w.pr, pr));
    if (first) held.set(pr.number, first.pr.number);
  }
  return held;
}
// Trees of pairs that were already joined, so that the train asks once for each state of the two and of `main`.
const pairs = new Map();
export function clashes(base, a, b) {
  const key = [base, a.head.sha, b.head.sha].join();
  if (!pairs.has(key)) {
    const files = pr => new Set(git('diff', '--name-only', base + '...' + pr.head.sha).split('\n')), mine = files(a);
    const first = [...files(b)].some(f => mine.has(f)) && join(base, a.head.sha, 'try');
    pairs.set(key, !!first && !!join(base, b.head.sha, 'try') && !join(first, b.head.sha, 'try'));
  }
  return pairs.get(key);
}

function say(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n\n');
}

const unlabel = n => { try { api(`issues/${n}/labels/${encodeURIComponent(label)}`, '-X', 'DELETE'); } catch { /* already gone */ } };

function sendBack(pr, why, ko) {
  say(`#${pr.number} out: ${why}`);
  unlabel(pr.number);
  api(`issues/${pr.number}/comments`, '-X', 'POST', '-f', `body=The merge train sent this PR back. ${why}\n\nFix it and join again with \`node scripts/merge-train.mjs add ${pr.number}\`.\n\n병합 열차에서 내렸습니다. ${ko} 고친 뒤 \`node scripts/merge-train.mjs add ${pr.number}\`로 다시 탑니다.`);
}

function labelled() {
  const found = [];
  for (let page = 1; ; page++) {
    const list = api(`issues?state=open&labels=${encodeURIComponent(label)}&sort=created&direction=asc&per_page=100&page=${page}`);
    found.push(...list.filter(i => i.pull_request));
    if (list.length < 100) return found;
  }
}

// One request lists up to 100 PRs, and one the newest runs of all of them. The token may make 1,000 requests an hour, and a commit
// that passed stays passed.
const passedOnce = new Set();
function waiting() {
  const found = [];
  for (let page = 1; ; page++) {
    const list = api(`pulls?state=open&sort=created&direction=asc&per_page=100&page=${page}`);
    found.push(...list.filter(pr => pr.labels.some(l => l.name === label)));
    if (list.length < 100) break;
  }
  const newest = api('actions/workflows/ci.yml/runs?event=pull_request&per_page=100').workflow_runs;
  return found.map(pr => {
    const { number, head } = pr, fork = head.repo?.full_name !== pr.base.repo.full_name;
    if (!fork && passedOnce.has(head.sha) && !pr.draft && pr.base.ref === 'main') return { pr, go: true };
    // Older runs of this commit matter only when none is on the way.
    const going = deciding(newest.filter(r => r.head_sha === head.sha));
    let runs = !fork && going && going.status !== 'completed' ? [going] :
      api(`actions/workflows/ci.yml/runs?event=pull_request&head_sha=${head.sha}&per_page=30`).workflow_runs;
    runs = answered(runs, id => api(`actions/runs/${id}/jobs?per_page=100`).jobs);
    const since = fork && api(`issues/${number}/events?per_page=100`).filter(e => e.event === 'labeled' && e.label.name === label).pop()?.created_at;
    // Only a single PR's answer says whether it conflicts.
    if (!runs.length) pr.mergeable = api('pulls/' + number).mergeable;
    const answer = admit(pr, runs, since);
    if (answer.go) passedOnce.add(head.sha);
    return { pr, ...answer };
  });
}

// The tests that failed in a run. A job may fail without naming one (a browser budget, the bundle size). Then the PRs that break
// a named test still leave, and the others ride again: on 2026-12-23 two such PRs came back round after round beside a slow flight.
export function failedTests(jobs, log) {
  const names = new Set();
  for (const j of jobs.filter(j => j.conclusion !== 'success' && j.conclusion !== 'skipped' && j.name !== 'verify')) {
    const found = [...log(j.id).matchAll(/Failed tests: (.+)/g)].flatMap(m => m[1].trim().split(/,\s*/));
    found.forEach(f => names.add(f));
  }
  return names.size && [...names].every(f => /^tests\/[\w-]+\.mjs(?: --[\w-]+)?$/.test(f)) ? [...names] : null;
}

// All together first. Tests that pass now name nobody: the runner was slow, or the culprit has left the train.
// Otherwise halve the group until the first PR that breaks something is known, leave it out and go on, so that later
// ones are judged without it. A test that fails on main itself says nothing about them.
export function blame(numbers, tests, failing) {
  const first = failing(numbers, tests);
  if (!first.length) return { main: [], bad: [] };
  const main = failing([], first), rest = tests.filter(t => !main.includes(t));
  const good = [], bad = [];
  let left = numbers, failed = first.filter(t => !main.includes(t));
  while (failed.length) {
    let from = 0, to = left.length; // left up to `from` is fine, up to `to` is not
    while (to - from > 1) {
      const middle = (from + to) >> 1, now = failing([...good, ...left.slice(0, middle)], rest);
      if (now.length) { to = middle; failed = now; } else from = middle;
    }
    good.push(...left.slice(0, from));
    bad.push({ number: left[from], tests: failed, beside: [...good] });
    left = left.slice(to);
    failed = left.length ? failing([...good, ...left], rest) : [];
  }
  return { main, bad };
}

// Test output has colour codes. Newer versions of gh refuse to print them without the flag, older ones do not know it.
function jobLog(id) {
  const args = ['api', repo + 'actions/jobs/' + id + '/logs'];
  try { return execFileSync('gh', [...args, '--allow-escape-sequences'], options); } catch { return execFileSync('gh', args, options); }
}

async function findBad(lane, base, aboard, runId) {
  const jobs = api(`actions/runs/${runId}/jobs?per_page=100`).jobs, tests = failedTests(jobs, jobLog);
  if (!tests) return {};
  const commit = git('commit-tree', base + '^{tree}', '-p', base, '-m', 'Merge train blame\n\nBlame: ' + JSON.stringify({ tests, prs: aboard.map(p => [p.number, p.head.sha]) }));
  const done = await dispatch('merge-train-blame.yml', 'merge-train/blame-' + lane, commit, aboard);
  if (done.gone) return { cancelled: true, gone: done.gone };
  // A failed preparation or a timeout gives no evidence against a PR. Keep its place.
  if (done.conclusion !== 'success') return { cancelled: true };
  const answer = /BLAME (\{.*\})/.exec(jobLog(api(`actions/runs/${done.id}/jobs`).jobs[0].id));
  if (!answer) return {};
  const { main, bad } = JSON.parse(answer[1]);
  return { main, bad: bad.filter(b => aboard.some(p => p.number === b.number)) };
}

// Every checkout has its own inputs, even if the preceding comparison left a dist folder.
// Run this only in the read-only job. Child output must never supply the BLAME result.
export function repeatTests(tests, run = spawnSync, exists = existsSync) {
  const here = tests.filter(t => exists(t.split(' ')[0]));
  if (!here.length) return []; // A PR can bring a new test.
  const options = { timeout: 9 * 60e3, stdio: 'ignore' };
  if (run('node', ['scripts/shaders.mjs'], options).status !== 0) throw new Error('Could not prepare shader tables');
  if (here.some(t => readsBuild(t.split(' ')[0]))) {
    if (run('npm', ['run', 'build'], options).status !== 0 || !exists('dist/index.html'))
      throw new Error('Could not build this checkout for comparison');
  }
  // Twice, so that one slow moment on the runner blames nobody.
  return here.filter(t => [0, 1].every(() => {
    const { status } = run('node', t.split(' '), options);
    if (status === null) throw new Error('Could not finish ' + t);
    return status !== 0;
  }));
}

// Runs in the read-only blame job, on a checkout of main, because it executes code from the PRs.
function blameHere() {
  const { tests, prs } = JSON.parse(/^Blame: (.+)$/m.exec(git('log', '-1', '--format=%B'))[1]);
  const base = git('rev-parse', 'HEAD^1'), sha = new Map(prs);
  git('fetch', '--quiet', 'origin', ...prs.map(([n]) => `pull/${n}/head`));
  const found = blame(prs.map(([n]) => n), tests, (numbers, tests) => {
    // Joined the way they land. When some only conflict now, without a PR left out before them, the next train judges them.
    const tip = numbers.reduce((at, n) => at && join(at, sha.get(n), 'blame'), base);
    if (!tip) return [];
    git('checkout', '--quiet', '--force', '--detach', tip);
    const failed = repeatTests(tests);
    console.log(numbers.map(n => '#' + n).join(' + ') || 'main', failed.length ? 'breaks ' + failed.join(', ') : 'ok');
    return failed;
  });
  console.log('BLAME ' + JSON.stringify(found));
}

// Who left while the checks run: closed, or the label is gone.
export const left = (aboard, open) => aboard.filter(p => !open.some(i => i.number === p.number)).map(p => p.number);

// GitHub lists `verify` only once the jobs it needs have ended, and it only reads their results. On a busy day it
// waited ten minutes for a runner to do that (2026-12-23), so the same rule is applied here meanwhile.
export function settled(jobs) {
  const verify = jobs.find(j => j.name === 'verify'), others = jobs.filter(j => j !== verify);
  if (!verify || verify.status === 'completed' || others.some(j => j.status !== 'completed')) return;
  const passed = name => others.some(j => j.name === name && j.conclusion === 'success');
  // `checks` is skipped when the plan selected no more jobs.
  return passed('plan') && passed('build') && others.every(j => j.conclusion === 'success' || j.name === 'checks' && j.conclusion === 'skipped') ? 'success' : 'failure';
}

// A runner can spend its whole 15-minute budget in checkout (job 161975169422).
// Only retry a single stranded worker. Never retry a test failure or a cancelled workflow.
export function stalledCheckout(run, jobs) {
  if (run.run_attempt !== 1 || !['failure', 'timed_out', null].includes(run.conclusion)) return;
  if (!jobs.some(j => j.name === 'plan' && j.conclusion === 'success') || !jobs.some(j => j.name === 'verify')) return;
  const rest = jobs.filter(j => j.name !== 'verify' && j.conclusion !== 'success' && !(j.name === 'checks' && j.conclusion === 'skipped'));
  if (rest.length !== 1) return;
  const [j] = rest;
  if (!/^(build|checks \(.+\))$/.test(j.name) || !['cancelled', 'timed_out'].includes(j.conclusion)) return;
  if (!(Date.parse(j.completed_at) - Date.parse(j.started_at) >= 15 * 60e3)) return;
  if (j.steps?.some(s => /^Run actions\/checkout@/.test(s.name) && ['cancelled', 'timed_out'].includes(s.conclusion)) &&
      j.steps.some(s => s.name === 'Run ./.github/actions/verify' && s.conclusion === 'skipped')) return j.id;
}

// Start a workflow on one commit and wait for its result. When somebody aboard leaves, nothing can land from it any more,
// so it is stopped and the others ride again at once.
async function dispatch(workflow, branch, commit, aboard, lost = () => false) {
  git('push', '--quiet', '--force', 'origin', commit + ':refs/heads/' + branch);
  api(`actions/workflows/${workflow}/dispatches`, '-X', 'POST', '-f', 'ref=' + branch);
  // Only the time in which its jobs run counts. On a busy day they wait an hour for a runner, and giving up then lost the group.
  const end = Date.now() + 3 * 3600e3;
  let jobs = [], ran = 0, retry;
  for (let i = 1; ran < 40 * 60e3 && Date.now() < end; i++) {
    await wait(15e3);
    if (jobs.some(j => j.status === 'in_progress')) ran += 15e3;
    publish(false);
    const run = retry ? api(`actions/runs/${retry.id}`) :
      api(`actions/workflows/${workflow}/runs?event=workflow_dispatch&head_sha=${commit}&per_page=5`).workflow_runs[0];
    // GitHub can still return the old attempt just after accepting the rerun.
    if (retry && !(run.run_attempt >= 2)) {
      if (i % 4 === 0 && (lost() || left(aboard, labelled()).length)) return { ...retry, conclusion: 'cancelled' };
      continue;
    }
    const done = run?.status === 'completed';
    const candidate = workflow === 'checks.yml' && !retry && run?.run_attempt === 1;
    if (done && (!candidate || !['failure', 'timed_out'].includes(run.conclusion))) return run;
    if (run && (done || i % 2 === 0)) jobs = api(`actions/runs/${run.id}/jobs?per_page=100`).jobs;
    const early = !retry && run && i % 2 === 0 && settled(jobs);
    const worker = candidate && (done || early === 'failure') && stalledCheckout(run, jobs);
    if (done) {
      if (!worker || lost() || left(aboard, labelled()).length) return run;
      try {
        api(`actions/jobs/${worker}/rerun`, '-X', 'POST');
      } catch { return run; }
      say(`Retrying checkout on job ${worker} and its dependent verify job: ${run.html_url}`);
      retry = run;
      jobs = [];
      continue;
    }
    if (early && !worker) return { ...run, conclusion: early };
    const gone = run && i % 4 === 0 ? left(aboard, labelled()) : []; // once a minute, the hourly number of requests is limited
    if (gone.length || lost()) {
      say(gone.length ? gone.map(n => '#' + n).join(', ') + ' left during the checks. The others ride again.' : 'The group ahead did not land. Everyone rides again: ' + aboard.map(p => '#' + p.number).join(', '));
      try { api(`actions/runs/${run.id}/cancel`, '-X', 'POST'); } catch { /* it just ended */ }
      return { ...run, conclusion: 'cancelled', gone };
    }
  }
  throw new Error('The checks ran for 40 minutes or waited for 3 hours: ' + branch);
}

// Did this group fail to land, or will it?
const doomed = t => !!(t.failed || t.over && !t.over.landed);

// Check one combined result. The commit has one parent, main or the group ahead, so the plan sees the files of every PR aboard.
// `only` limits it to the checks that a pass on an earlier main does not cover. The build always runs, the boot only when something that is shipped can differ.
async function check(lane, { base, tip, aboard, only, lead }) {
  const message = 'Merge train check' + (only ? '\n\nOnly: ' + JSON.stringify({ phases: only.phases, tests: only.tests, build: only.build }) : '');
  const commit = git('commit-tree', tip + '^{tree}', '-p', base, '-m', message);
  const run = await dispatch('checks.yml', 'merge-train/' + lane, commit, aboard, () => lead && doomed(lead));
  return { ok: run.conclusion === 'success', cancelled: run.conclusion === 'cancelled', gone: run.gone, url: run.html_url, id: run.id };
}

const mainNow = () => { git('fetch', '--quiet', 'origin', 'main'); return git('rev-parse', 'FETCH_HEAD'); };

// Every deploy can meet players who are loading or playing, so the site changes at most every 20 minutes. An urgent fix does not wait.
// 'done': main is out or on its way, 'now': start it, 'later': wait.
export function publishing(runs, main, now, hurry) {
  const last = runs.find(r => r.conclusion !== 'cancelled');
  if (last?.head_sha === main && (last.status !== 'completed' || last.conclusion === 'success')) return 'done';
  // Twice in a row the same build failed or did not start on the site: it waits for a repair.
  if (runs.filter(r => r.head_sha === main && r.conclusion === 'failure').length > 1) return 'done';
  return !last || hurry || now - Date.parse(last.created_at) >= 20 * 60e3 ? 'now' : 'later';
}

let looked = 0, state;
function publish(hurry) {
  if (!hurry && Date.now() - looked < 60e3) return state;
  looked = Date.now();
  try {
    const main = api('git/ref/heads/main').object.sha;
    state = publishing(api('actions/workflows/pages.yml/runs?branch=main&per_page=10').workflow_runs, main, Date.now(), hurry);
    if (state !== 'now') return state;
    api('actions/workflows/pages.yml/dispatches', '-X', 'POST', '-f', 'ref=main');
    say('Publishing ' + main.slice(0, 10));
  } catch (e) { say('Not published, tried again later: ' + String(e.stderr || e).slice(-300)); state = 'later'; }
  return state;
}

// The checks take minutes. Who was closed, lost the label or states a larger cost meanwhile does not land.
// A PR with a newer commit lands as checked, because it asked to, and keeps its label for the rest.
export function withdrawn(aboard, fresh, files) {
  return aboard.filter((p, i) => {
    const { state, labels, body } = fresh[i], has = name => labels.some(l => l.name === name);
    return state !== 'open' || !has(label) || !has(urgent) && !!tooCostly(body, files[i]);
  }).map(p => p.number);
}

// A group that passed on an earlier main, joined with the new one, and what is left to check. Nothing when main did not move
// (somebody was withdrawn), when a PR conflicts now, or when everything has to be checked again.
export function onward({ aboard, base, tip }, now) {
  if (now === base) return;
  const joined = assemble(now, aboard);
  const only = joined.aboard.length === aboard.length && missing(changes(base, tip), changes(base, now));
  return only ? { ...joined, base: now, only } : undefined;
}

// Land a passed result. Returns false when main moved in a way that needs more checks, or when somebody aboard was withdrawn.
function land(base, tip, aboard) {
  for (let i = 0; i < 4; i++) {
    const fresh = aboard.map(p => api('pulls/' + p.number));
    const gone = withdrawn(aboard, fresh, aboard.map(p => git('diff', '--name-only', base + '...' + p.head.sha).split('\n')));
    if (gone.length) { say('Withdrawn during the checks: ' + gone.map(n => '#' + n).join(', ') + '. The others ride again.'); return false; }
    const now = mainNow();
    let out = tip;
    if (now !== base) {
      if (!missing(changes(base, tip), changes(base, now))?.done) return false;
      const again = assemble(now, aboard);
      if (again.aboard.length !== aboard.length) return false;
      out = again.tip;
    }
    // Never forced: git refuses if main moved in between.
    try { git('push', '--quiet', 'origin', out + ':refs/heads/main'); } catch (e) { say('Push refused: ' + String(e.stderr).slice(-300)); continue; }
    say('Landed ' + aboard.map(p => '#' + p.number).join(', ') + ' at ' + out.slice(0, 10));
    aboard.forEach((p, k) => { if (fresh[k].head.sha === p.head.sha) unlabel(p.number); });
    publish(aboard.some(p => p.labels?.some(l => l.name === urgent)));
    return true;
  }
  return false;
}

// Keep up to two groups on the way. They never wait for each other to start: while one is checked, those who became ready
// meanwhile follow as the next group. It is joined onto the one ahead, not onto main, so when that lands nothing has to be
// checked again. If the one ahead does not land, the result of the follower means nothing and its PRs ride again, blamed for nothing.
// `io` does everything outside, so that tests can drive this with pretend PRs.
export async function shuttle(io) {
  const riding = new Map(); // lane -> { aboard, base, tip, only, lead, suspect, done, failed, over }
  let suspects = [], lost = 0, stop;
  let passed = []; // Groups that passed on an earlier main: { aboard, base, tip }
  const names = aboard => aboard.map(p => '#' + p.number).join(', ');

  async function ride(lane, t) {
    for (let round = 0; ; round++) {
      const result = t.only?.done ? { ok: true } : await io.check(lane, t);
      if (t.lead && (t.lead.failed || !(await t.lead.done).landed)) return { void: true };
      if (result.cancelled) return result;
      if (!result.ok) {
        t.failed = true; // Known before the job that names the PRs has ended.
        return { ...result, ...await io.blame(lane, t, result) };
      }
      if (io.land(t)) return { ...result, landed: true };
      // Main moved in a way that needs more checks. They start at once.
      const next = round < 3 && io.onward(t);
      if (!next) return result;
      io.say('Passed, but main moved. Repeating the shared checks: ' + names(t.aboard));
      Object.assign(t, next);
    }
  }
  function start(t) {
    let lane = 1;
    while (riding.has(lane)) lane++;
    riding.set(lane, t);
    io.say('On ' + (t.lead ? 'the group ahead' : String(t.base).slice(0, 10)) + ': ' + names(t.aboard));
    t.done = ride(lane, t).then(result => { t.over = result; return result; });
    t.done.catch(() => {}); // The loop below meets the error too.
  }
  function finish(t) {
    const { ok, landed, cancelled, gone, url, main, bad } = t.over, numbers = t.aboard.map(p => p.number);
    if (t.over.void) return;
    lost = cancelled && !gone ? lost + 1 : 0;
    if (lost === 3) stop = new Error('The checks were cancelled three times');
    if (landed) return;
    if (cancelled) return io.say('Cancelled, will be repeated: ' + url);
    if (ok) {
      passed.push(t);
      return io.say('Passed, but not landed. If main moved, only the shared checks are repeated: ' + names(t.aboard));
    }
    io.say('Failed ' + names(t.aboard) + ': ' + url);
    // Nobody aboard broke these. The PRs keep their places until a repair of main joins them.
    if (main?.length) stop = new Error(`main itself fails ${main.join(', ')}. Add a PR that repairs it with "node scripts/merge-train.mjs add". The others keep their places.`);
    // Name them all at once if the tests tell. The others ride again together.
    if (bad?.length) {
      for (const { number, tests, beside } of bad) {
        const at = tests.join(', '), others = beside.map(n => '#' + n).join(', ');
        io.sendBack(t.aboard.find(p => p.number === number), `It breaks ${at} on the current \`main\`${others && ' joined with ' + others}. Run: ${url}`,
          `지금 \`main\`${others && '에 ' + others + '를 합친 결과'}에서 ${at} 시험이 실패합니다.`);
      }
      return;
    }
    if (main?.length) return;
    const s = split(numbers);
    suspects.push(...s.suspects);
    if (s.drop) io.sendBack(t.aboard[0], 'It fails together with the current `main`: ' + url, '지금 `main`과 합치면 검사에 실패합니다.');
  }

  for (;;) {
    // The next run of the train is already queued and starts with the current script. It would not know about a group that passed
    // and only has to land, so that comes first.
    const leaving = stop || io.leaving();
    if (leaving && !riding.size && !passed.length || stop && !riding.size) {
      if (stop) throw stop;
      return io.say(leaving);
    }
    if (!stop && riding.size < lanes) {
      const ready = io.ready(), base = io.base(), aboard = [...riding.values()].flatMap(t => t.aboard.map(p => p.number));
      // GitHub can list a PR as open for a moment after it landed.
      for (const [n, pr] of ready) if (aboard.includes(n) || io.within(pr, base)) ready.delete(n);
      // A group that already passed keeps its members, so that only what main added since is checked.
      for (const p of passed.splice(0)) {
        if (!p.aboard.every(q => ready.get(q.number)?.head.sha === q.head.sha)) continue;
        const next = io.onward({ aboard: p.aboard, base: p.base, tip: p.tip });
        if (!next) continue;
        if (riding.size === lanes) { passed.push(p); continue; }
        start(next);
      }
      for (const p of passed) for (const q of p.aboard) ready.delete(q.number);
      for (const t of riding.values()) for (const p of t.aboard) ready.delete(p.number);
      if (!leaving && riding.size < lanes) {
        const hurry = n => ready.get(n).labels.some(l => l.name === urgent), isSuspect = n => suspects.some(g => g.includes(n));
        // A few latecomers wait for the next group, because every check takes up to eight runners.
        const late = [...ready.keys()].filter(n => !hurry(n) && !isSuspect(n));
        if (riding.size && late.length < few) for (const n of late) ready.delete(n);
        const next = nextTrials([...ready.keys()], suspects, lanes - riding.size, [...ready.keys()].filter(hurry));
        const now = next.trials.map(group => ({ group, suspect: isSuspect(group[0]) }));
        suspects = next.later;
        for (const { group, suspect } of now) {
          // Nobody rides behind a group that failed once, or behind one that is not certain of its own place yet.
          const ahead = [...riding.values()].find(t => !t.suspect && !doomed(t) && (!t.lead || t.lead.over?.landed));
          const lead = suspect || hurry(group[0]) ? undefined : ahead;
          const t = io.assemble(lead ? lead.tip : base, group.map(n => ready.get(n)));
          // Behind another group this may only be a conflict with that one.
          if (!lead) for (const pr of t.alone) io.sendBack(pr, 'It conflicts with `main`. This merges `main` into the branch and settles the shared lists:\n' + MERGE_MAIN,
            '`main`과 충돌합니다. 브랜치에서 위 명령을 실행하면 `main`을 병합하고 함께 쓰는 목록을 정리합니다.');
          if (t.aboard.length) start({ aboard: t.aboard, base: lead ? lead.tip : base, tip: t.tip, lead, suspect });
        }
      }
      if (!riding.size && !ready.size && io.idle()) return io.say('Nobody else is ready.');
    }
    // Look again when a group ends, and every minute while there is room for another.
    await Promise.race([...[...riding.values()].map(t => t.done), ...riding.size < lanes ? [io.wait()] : []]);
    for (const [lane, t] of riding) if (t.over) { riding.delete(lane); finish(t); }
  }
}

function run() {
  const told = new Map(), started = Date.now();
  const at = commit => git('rev-parse', ...['merge-train.mjs', 'lib/json-merge.mjs'].map(file => `${commit}:scripts/${file}`)), script = () => at(mainNow()), mine = at('HEAD');
  return shuttle({
    say, sendBack, assemble,
    base: mainNow,
    wait: () => wait(60e3),
    // Stay until what landed is published. Whoever becomes ready meanwhile rides.
    idle: () => publish(false) !== 'later',
    // GitHub ends a job after six hours.
    leaving: () => script() !== mine ? 'The train script changed on main. The next run takes over.' : Date.now() - started > 290 * 60e3 && 'Five hours are over. The next run takes over.',
    within: (pr, base) => within(pr.head.sha, base) && (unlabel(pr.number), true),
    onward: t => onward(t, mainNow()),
    land: t => land(t.base, t.tip, t.aboard),
    check,
    blame: async (lane, t, { id }) => {
      // Without names the group is halved instead.
      try { return await findBad(lane, t.base, t.aboard, id); } catch (e) { say('No names: ' + String(e.stderr || e).slice(-300)); return {}; }
    },
    ready() {
      const ready = new Map(), checking = [];
      for (const w of waiting().sort((a, b) => rank(a.pr) - rank(b.pr))) {
        if (w.out) sendBack(w.pr, w.out, '자세한 이유는 위 영어 문장에 있습니다.');
        else if (w.go) ready.set(w.pr.number, w.pr);
        else {
          if (w.wait === OWN_CHECK) checking.push(w.pr);
          if (told.get(w.pr.number) !== w.wait) { told.set(w.pr.number, w.wait); say(`#${w.pr.number} waits: ${w.wait}`); }
        }
      }
      if (!ready.size) return ready;
      const base = mainNow();
      git('fetch', '--quiet', 'origin', ...[...ready.keys(), ...checking.map(pr => pr.number)].map(n => `pull/${n}/head`));
      for (const [n, pr] of ready) {
        // The workflow token may not change workflows, and a change to the checks deserves a person.
        const files = git('diff', '--name-only', base + '...' + pr.head.sha).split('\n');
        const lost = lostUpdates(base, pr.head.sha);
        if (lost) {
          ready.delete(n);
          const range = lost.old.slice(0, 12) + '..' + lost.shared.slice(0, 12);
          sendBack(pr, `Merge ${lost.merge.slice(0, 12)} restored the old version of ${lost.count} paths from main. Compare \`git diff --stat ${range}\` with the PR. Restore the missing changes and join again.`,
            `병합 과정에서 메인의 파일 ${lost.count}개가 이전 상태로 돌아갔습니다. \`git diff --stat ${range}\`와 PR을 대조해 빠진 변경을 되살린 뒤 다시 합류하세요.`);
          continue;
        }
        const cost = !pr.labels.some(l => l.name === urgent) && tooCostly(pr.body, files);
        if (cost) { ready.delete(n); sendBack(pr, cost, '설명에 `Cost:` 줄이 없거나 더하는 비용이 큽니다. 고른 60 fps가 될 때까지는 `Cost: none` 또는 잰 값이 작은 변경만 태웁니다.'); continue; }
        if (!files.some(f => f.startsWith('.github/'))) continue;
        ready.delete(n);
        sendBack(pr, 'It changes `.github/`, so it is merged by hand with `npm run ci:fresh`.', '`.github/`를 바꾸는 PR은 `npm run ci:fresh`로 직접 병합합니다.');
      }
      const waits = checking.map(pr => ({ pr, since: +git('log', '-1', '--format=%ct', pr.head.sha) * 1000 }));
      for (const [n, first] of reserve(ready.values(), waits, (a, b) => clashes(base, a, b))) {
        ready.delete(n);
        const why = `#${first} came first and changes the same lines`;
        if (told.get(n) !== why) { told.set(n, why); say(`#${n} waits: ${why}`); }
      }
      return ready;
    },
  });
}

async function main([mode, ...rest]) {
  const numbers = rest.map(Number);
  if (mode === 'run') return run();
  if (mode === 'blame') return blameHere();
  if (mode === 'list') {
    for (const w of waiting()) console.log('#' + w.pr.number, w.go ? 'ready' : w.wait || w.out, '|', w.pr.title);
    return;
  }
  if (!['add', 'remove'].includes(mode) || !numbers.length || numbers.some(n => !(n > 0))) throw new Error('Usage: node scripts/merge-train.mjs add PR_NUMBER...');
  for (const n of numbers) {
    if (mode === 'remove') { unlabel(n); console.log(`#${n} left the merge train`); continue; }
    const pr = api('pulls/' + n);
    if (pr.state !== 'open' || pr.draft) throw new Error(`#${n} is not an open PR that is ready for review`);
    api(`issues/${n}/labels`, '-X', 'POST', '-f', 'labels[]=' + label);
    console.log(`#${n} 병합 열차에 탔습니다. 통과하면 저절로 병합되고, 문제가 있으면 PR에 댓글이 달립니다. / joined the merge train. It lands by itself or gets a comment.`);
  }
  // Start it now. Without the right to do so, the next finished check or the timer does.
  if (mode === 'add') try { api('actions/workflows/merge-train.yml/dispatches', '-X', 'POST', '-f', 'ref=main'); } catch { /* the timer */ }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).catch(e => { console.error(e.stderr ? String(e.stderr) : e); process.exitCode = 1; });
