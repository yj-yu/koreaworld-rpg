// One read-only check, run from a trusted copy of this repository. Never run
// a command from a PR to decide whether to accept that same PR.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkout, linesOf, oid } from './checkout.mjs';
import { freshness, fetchPair, requireCost } from './fresh.mjs';

export { checkout };

const repo = 'repos/yj-yu/koreaworld-rpg/';
const query = `query Review($number: Int!) {
  repository(owner: "yj-yu", name: "koreaworld-rpg") {
    ref(qualifiedName: "refs/heads/main") { target { oid } }
    pullRequest(number: $number) {
      number state isDraft baseRefName headRefOid mergeable mergeStateStatus reviewDecision
      body changedFiles labels(first: 100) { nodes { name } }
      potentialMergeCommit { oid parents(first: 3) { nodes { oid } } }
      reviews(last: 100) { pageInfo { hasPreviousPage } nodes { author { login } state commit { oid } } }
      reviewThreads(first: 100) { pageInfo { hasNextPage } nodes { isResolved } }
    }
  }
}`;
function requireCheck(ok, reason) {
  if (!ok) throw new Error(reason);
}

// A regular comment does not clear an earlier request for changes.
function reviewState(pr) {
  const { reviews, reviewThreads, reviewDecision } = pr;
  requireCheck(reviews.pageInfo.hasPreviousPage === false && reviewThreads.pageInfo.hasNextPage === false,
    'More review pages require inspection');
  const changes = new Map();
  for (const { state, author, commit } of reviews.nodes) {
    if (state === 'CHANGES_REQUESTED') {
      requireCheck(author?.login, 'Change request has no visible author');
      changes.set(author.login, commit?.oid);
    }
    if (state === 'APPROVED') changes.delete(author?.login);
  }
  // Report a new revision without treating a push as an approval.
  for (const reviewed of changes.values()) {
    if (oid(reviewed) && oid(pr.headRefOid) && reviewed !== pr.headRefOid) {
      throw new Error('수정 요청 후 커밋 변경 / Recheck requested changes ' +
        reviewed.slice(0, 10) + ' -> ' + pr.headRefOid.slice(0, 10));
    }
  }
  requireCheck(!changes.size && reviewDecision !== 'CHANGES_REQUESTED', 'Changes requested');
  requireCheck(reviewThreads.nodes.every(t => t.isResolved), 'Unresolved discussion');
  requireCheck(reviewDecision === null || reviewDecision === 'APPROVED', 'Review pending');
}

function snapshot(data, number) {
  const pr = data.pullRequest, base = data.ref.target.oid;
  requireCheck(pr.number === number && pr.state === 'OPEN' && pr.baseRefName === 'main', 'Not an open PR to main');
  requireCheck(pr.isDraft === false, 'Draft');
  reviewState(pr);
  const merge = pr.potentialMergeCommit, head = pr.headRefOid;
  requireCheck(pr.mergeable === 'MERGEABLE' && oid(base) && oid(head) && oid(merge?.oid), 'Merge conflict or missing result');
  const parents = merge.parents.nodes.map(n => n.oid);
  requireCheck(parents.length === 2 && parents[0] === base && parents[1] === head, 'Merge is out of date');
  requireCheck(pr.mergeStateStatus === 'CLEAN', 'GitHub has pending or blocking checks');
  return { base, head, merge: merge.oid };
}

const success = job => job?.status === 'completed' && job.conclusion === 'success';
const gateStep = s => s.name === 'Require every selected check' && success(s);

// verify runs separately and records the matrix from the build output.
// The jobs endpoint alone cannot tell us which checks should have run.
function matrix(log) {
  const rows = linesOf(log).filter(l => l.startsWith('JOBS:'));
  requireCheck(rows.length === 1, 'Missing or ambiguous verify job list');
  let list;
  try { list = JSON.parse(rows[0].slice(5)); } catch { throw new Error('Malformed verify job list'); }
  requireCheck(Array.isArray(list) && list.every(k => typeof k === 'string' && /^(?:flight|render|ui|tests-[1-8])$/.test(k)) &&
    new Set(list).size === list.length, 'Unexpected verify job list');
  const groups = list.filter(k => k.startsWith('tests-'));
  requireCheck(groups.every((k, i) => k === 'tests-' + (i + 1)), 'Missing or out-of-order test job');
  return list.map(k => 'checks (' + k + ')');
}

function validateJobs({ total_count, jobs }, readLog) {
  requireCheck(jobs.length === total_count && new Set(jobs.map(j => j.name)).size === jobs.length,
    'Missing or duplicate job');
  requireCheck(jobs.every(j => Number.isSafeInteger(j.id) && j.id > 0) && new Set(jobs.map(j => j.id)).size === jobs.length,
    'Invalid or duplicate job ID');
  const verify = jobs.find(j => j.name === 'verify');
  requireCheck(success(verify) && verify.steps.some(gateStep), 'Missing verify gate');
  requireCheck(success(jobs.find(j => j.name === 'build')), 'Missing build');
  const planned = jobs.find(j => j.name === 'plan');
  requireCheck(success(planned), 'Missing plan');
  const expected = matrix(readLog(verify.id));
  const skipped = jobs.find(j => j.name === 'checks');
  if (expected.length) {
    requireCheck(jobs.length === 3 + expected.length && expected.every(name => jobs.some(j => j.name === name)),
      'Selected jobs differ from the verify list');
  } else {
    requireCheck(jobs.length === 4 && skipped?.status === 'completed' && skipped.conclusion === 'skipped',
      'Expected skipped checks for an empty verify list');
  }
  // The plan reads only the file list, but it must read the same merge.
  const merge = checkout(readLog(planned.id));
  requireCheck(merge, 'Missing checkout in the plan');
  for (const job of jobs) {
    if (job === verify || job === skipped || job === planned) continue;
    requireCheck(success(job), 'A selected job did not pass');
    const steps = job.steps.filter(success);
    const clone = steps.findIndex(s => /^Run actions\/checkout@\S+$/.test(s.name));
    const run = steps.findIndex(s => s.name === 'Run ./.github/actions/verify');
    requireCheck(clone >= 0 && run > clone, 'Missing checkout or verification step in job ' + job.id);
    requireCheck(checkout(readLog(job.id)) === merge, 'Different or missing checkout in job ' + job.id);
  }
  return merge;
}

export function inspect(number, api) {
  requireCheck(Number.isSafeInteger(number) && number > 0, 'Expected a positive PR number');
  const first = api.pr(number), before = snapshot(first, number);
  // The files endpoint caps large diffs. Count both sides of a rename for cost, but only one file in the API total.
  const pairs = api.files(number);
  const checkCost = pr => {
    requireCheck(pairs.length === pr.changedFiles && pairs.every(([path]) => typeof path === 'string' && path),
      'Incomplete list of changed files');
    requireCost({ body: pr.body, labels: pr.labels.nodes }, pairs.flat().filter(Boolean));
  };
  checkCost(first.pullRequest);
  const latest = () => {
    const run = api.runs(before.head).workflow_runs.find(r =>
      r.event === 'pull_request' && r.conclusion !== 'skipped' && r.path === '.github/workflows/ci.yml' &&
      r.head_sha === before.head && r.pull_requests.some(p => p.number === number));
    requireCheck(success(run) && Number.isSafeInteger(run.id) && Number.isInteger(run.run_attempt),
      'No successful current Quality Gate CI run');
    return run;
  };
  const run = latest();
  const tested = validateJobs(api.jobs(run.id), api.log);
  if (tested !== before.merge) {
    // main moved after the run. Keep the result only if the changes do not meet.
    const parents = api.parents(tested);
    requireCheck(parents.length === 2 && parents[1] === before.head && oid(parents[0]), 'The run tested another commit');
    const { state, why } = api.fresh({ number, tested: parents[0], base: before.base, head: before.head, finished: run.updated_at });
    requireCheck(state === 'merge', (state === 'repeat' ? 'Repeat the shared checks (fresh.mjs --run): ' : 'Update the branch: ') + why);
  }
  const end = latest(), last = api.pr(number), after = snapshot(last, number);
  requireCheck(end.id === run.id && end.run_attempt === run.run_attempt &&
    after.merge === before.merge && after.base === before.base && after.head === before.head,
    'Run or revisions changed while checking');
  checkCost(last.pullRequest);
  return { number, ...before, tested, run: run.id, attempt: run.run_attempt };
}

function github(logs, fresh) {
  function gh(...args) {
    try {
      return execFileSync('gh', ['api', '--hostname', 'github.com', ...args], {
        maxBuffer: 32 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch {
      // Raw errors may contain a short-lived URL for an Actions log.
      throw new Error('Could not read ' + args[0] + ' with gh');
    }
  }
  const get = path => JSON.parse(gh(repo + path));
  return {
    numbers: () => gh(repo + 'pulls?state=open&base=main&per_page=100', '--paginate', '--jq', '.[].number')
      .split(/\s+/).filter(Boolean).map(Number),
    pr(number) {
      const r = JSON.parse(gh('graphql', '-F', 'number=' + number, '-f', 'query=' + query));
      requireCheck(!r.errors, 'Incomplete GitHub response');
      return r.data.repository;
    },
    runs: head => get('actions/workflows/ci.yml/runs?event=pull_request&head_sha=' + head + '&per_page=100'),
    files: number => gh(repo + 'pulls/' + number + '/files?per_page=100', '--paginate', '--jq',
      '.[] | [.filename,.previous_filename] | @json').split('\n').filter(Boolean).map(line => JSON.parse(line)),
    jobs: id => get('actions/runs/' + id + '/jobs?filter=latest&per_page=100'),
    parents: sha => get('commits/' + sha).parents.map(p => p.sha),
    fresh,
    log: id => logs ? readFileSync(join(logs, id + '.log'), 'utf8') : gh(repo + 'actions/jobs/' + id + '/logs')
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , id, dir] = process.argv;
    requireCheck((id === '--queue' || /^[1-9]\d*$/.test(id)) && process.argv.length <= 4,
      'node tools/review/check.mjs PR_NUMBER|--queue [LOG_DIRECTORY]');
    const api = github(dir, at => { fetchPair(at.number); return freshness(at); });
    const numbers = id === '--queue' ? api.numbers() : [Number(id)];
    if (!numbers.length) console.log('열린 PR 없음 / No open PRs to main');
    for (const number of numbers) {
      try {
        const { run, head, base, merge, tested } = inspect(number, api);
        console.log('#' + number, '검사 통과 / Check content and approvals', { run, head, base, merge, tested });
      } catch (e) {
        console.error('#' + number, '보류 / Hold', e.message);
        process.exitCode = 1;
      }
    }
  } catch (e) {
    console.error('보류 / Hold', e.message);
    process.exitCode = 1;
  }
}
