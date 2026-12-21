// One read-only check, run from a trusted copy of this repository. Never run
// a command from a PR to decide whether to accept that same PR.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const repo = 'repos/yj-yu/koreaworld-rpg/';
const query = `query Review($number: Int!) {
  repository(owner: "yj-yu", name: "koreaworld-rpg") {
    ref(qualifiedName: "refs/heads/main") { target { oid } }
    pullRequest(number: $number) {
      number state isDraft baseRefName headRefOid mergeable mergeStateStatus reviewDecision
      potentialMergeCommit { oid parents(first: 3) { nodes { oid } } }
      reviews(last: 100) { pageInfo { hasPreviousPage } nodes { author { login } state } }
      reviewThreads(first: 100) { pageInfo { hasNextPage } nodes { isResolved } }
    }
  }
}`;
const oid = v => /^[0-9a-f]{40}$/.test(v);
function requireCheck(ok, reason) {
  if (!ok) throw new Error(reason);
}

// A regular comment does not clear an earlier request for changes.
function reviewState(pr) {
  const { reviews, reviewThreads, reviewDecision } = pr;
  requireCheck(reviews.pageInfo.hasPreviousPage === false && reviewThreads.pageInfo.hasNextPage === false,
    'More review pages require inspection');
  const changes = new Set();
  for (const { state, author } of reviews.nodes) {
    if (state === 'CHANGES_REQUESTED') {
      requireCheck(author?.login, 'Change request has no visible author');
      changes.add(author.login);
    }
    if (state === 'APPROVED') changes.delete(author?.login);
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

// Use the first checkout in each selected job. A later echo of a SHA
// or the live base shown on an earlier workflow run is not proof.
export function checkout(log) {
  const lines = log.split(/\r?\n/).map(line => line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /, '').trim());
  const i = lines.findIndex(line => /^\[command\](?:.*\/)?git log -1 --format=%H$/.test(line));
  return i >= 0 && oid(lines[i + 1]) ? lines[i + 1] : null;
}

const success = job => job?.status === 'completed' && job.conclusion === 'success';
const gateStep = s => s.name === 'Require every selected check' && success(s);
function validateJobs({ total_count, jobs }, merge, readLog) {
  requireCheck(jobs.length === total_count && new Set(jobs.map(j => j.name)).size === jobs.length,
    'Missing or duplicate job');
  const verify = jobs.find(j => j.name === 'verify');
  requireCheck(success(verify) && verify.steps.some(gateStep), 'Missing verify gate');
  requireCheck(success(jobs.find(j => j.name === 'build')), 'Missing build');
  const skipped = jobs.filter(j => j.name === 'checks' && j.conclusion === 'skipped');
  const checks = jobs.filter(j => /^checks \(.*\)$/.test(j.name));
  requireCheck((checks.length > 0) !== (skipped.length === 1) && jobs.length === 2 + skipped.length + checks.length,
    'Unexpected check selection');
  for (const job of jobs) {
    if (job === verify || job === skipped[0]) continue;
    requireCheck(success(job) && Number.isSafeInteger(job.id), 'A selected job did not pass');
    requireCheck(checkout(readLog(job.id)) === merge, 'Different or missing checkout in job ' + job.id);
  }
}

export function inspect(number, api) {
  requireCheck(Number.isSafeInteger(number) && number > 0, 'Expected a positive PR number');
  const before = snapshot(api.pr(number), number);
  const latest = () => {
    const run = api.runs(before.head).workflow_runs.find(r =>
      r.event === 'pull_request' && r.path === '.github/workflows/ci.yml' &&
      r.head_sha === before.head && r.pull_requests.some(p => p.number === number));
    requireCheck(success(run) && Number.isSafeInteger(run.id) && Number.isInteger(run.run_attempt),
      'No successful current Quality Gate CI run');
    return run;
  };
  const run = latest();
  validateJobs(api.jobs(run.id), before.merge, api.log);
  const end = latest(), after = snapshot(api.pr(number), number);
  requireCheck(end.id === run.id && end.run_attempt === run.run_attempt &&
    after.merge === before.merge && after.base === before.base && after.head === before.head,
    'Run or revisions changed while checking');
  return { number, ...before, run: run.id, attempt: run.run_attempt };
}

function github(logs) {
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
    jobs: id => get('actions/runs/' + id + '/jobs?filter=latest&per_page=100'),
    log: id => logs ? readFileSync(join(logs, id + '.log'), 'utf8') : gh(repo + 'actions/jobs/' + id + '/logs')
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , id, dir] = process.argv;
    requireCheck((id === '--queue' || /^[1-9]\d*$/.test(id)) && process.argv.length <= 4,
      'node tools/review/check.mjs PR_NUMBER|--queue [LOG_DIRECTORY]');
    const api = github(dir);
    const numbers = id === '--queue' ? api.numbers() : [Number(id)];
    if (!numbers.length) console.log('열린 PR 없음 / No open PRs to main');
    for (const number of numbers) {
      try {
        const { run, head, base, merge } = inspect(number, api);
        console.log('#' + number, '검사 통과 / Check content and approvals', { run, head, base, merge });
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
