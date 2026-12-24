// One open issue for the nightly check. A failed night opens it or adds a comment, a green night closes it.
//   node scripts/nightly-issue.mjs            what it would write for the run in GITHUB_RUN_ID
//   node scripts/nightly-issue.mjs --post     writes it
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const marker = '<!-- nightly-regression -->';
const bot = 'github-actions[bot]', title = 'Nightly check failed on main / main 야간 검사 실패';

// Log text can come from anyone's code. It must not notify people, link to other issues or leave its block.
const plain = s => s.replace(/`/g, "'").replace(/@/g, '(at)').slice(0, 240);

// What a job log says: the named tests, or else the lines before each error, as browser budgets name no test.
export function readLog(log) {
  const lines = log.replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/).map(l => l.replace(/^\uFEFF?\d{4}-\d\d-\d\dT[\d:.]+Z /, ''));
  const tests = [...new Set(lines.flatMap(l => /^Failed tests: (.+)$/.exec(l)?.[1].trim().split(/,\s*/) ?? []))]
    .filter(t => /^tests\/[\w-]+\.mjs(?: --[\w-]+)?$/.test(t));
  const tail = lines.flatMap((l, i) => l.startsWith('##[error]') ? [lines.slice(Math.max(0, i - 40), i + 1).filter(x => x.trim()).slice(-18).map(plain)] : []);
  return { tests, tail };
}

// jobs: [{ name, conclusion, html_url, steps, log }]
export function report(run, jobs) {
  const bad = jobs.filter(j => !['success', 'skipped'].includes(j.conclusion));
  if (!bad.length) return null;
  const parts = bad.map(j => {
    const { tests, tail } = readLog(j.log ?? ''), steps = (j.steps ?? []).filter(s => !['success', 'skipped', null].includes(s.conclusion)).map(s => s.name);
    const out = [`### [${j.name}](${j.html_url}): ${j.conclusion}`, ...steps.map(s => `- Step / 단계: ${s}`), ...tests.map(t => `- \`node ${t}\``)];
    // Every failed step that named no test shows its last lines.
    for (const t of tail) if (!t.some(l => l.startsWith('Failed tests: '))) out.push('', '```text', ...t, '```');
    return out.join('\n');
  });
  return [marker, `The [nightly run](${run.html_url}) failed on \`main\` at ${run.head_sha.slice(0, 9)}. / \`main\` ${run.head_sha.slice(0, 9)}의 [야간 검사](${run.html_url})가 실패했습니다.`,
    ...parts, 'The next failed night adds a comment here and a green night closes this issue. / 다음에도 실패하면 여기에 댓글을 달고, 통과하면 이 이슈를 닫습니다.'].join('\n\n').slice(0, 60000);
}

// Someone else can copy the marker, so the author counts too.
export const openIssue = issues => issues.find(i => !i.pull_request && i.user.login === bot && i.body?.includes(marker));

export function decide(body, issue, run) {
  if (body) return issue ? [['comment', issue.number, body]] : [['open', body]];
  if (!issue) return [];
  return [['comment', issue.number, `The [nightly run](${run.html_url}) passed at ${run.head_sha.slice(0, 9)}. / 야간 검사가 통과해 이슈를 닫습니다.`], ['close', issue.number]];
}

function main(post) {
  const repo = `repos/${process.env.GITHUB_REPOSITORY}/`, options = { encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'pipe'] };
  const gh = (...args) => execFileSync('gh', ['api', ...args], options), api = (path, ...args) => JSON.parse(gh(repo + path, ...args));
  const log = id => {
    const path = `${repo}actions/jobs/${id}/logs`;
    try { return gh(path, '--allow-escape-sequences'); } catch { /* an older gh does not know the flag */ }
    try { return gh(path); } catch { return ''; } // The issue still names the job.
  };
  const run = api('actions/runs/' + process.env.GITHUB_RUN_ID);
  const jobs = api(`actions/runs/${run.id}/jobs?per_page=100`).jobs.filter(j => j.status === 'completed');
  for (const j of jobs) if (!['success', 'skipped'].includes(j.conclusion)) j.log = log(j.id);
  const issue = openIssue(api('issues?state=open&labels=bug&per_page=100'));
  for (const [what, ...rest] of decide(report(run, jobs), issue, run)) {
    console.log(what, ...rest);
    if (!post) continue;
    if (what === 'open') console.log(api('issues', '-X', 'POST', '-f', 'title=' + title, '-f', 'body=' + rest[0], '-f', 'labels[]=bug').html_url);
    if (what === 'comment') api(`issues/${rest[0]}/comments`, '-X', 'POST', '-f', 'body=' + rest[1]);
    if (what === 'close') api(`issues/${rest[0]}`, '-X', 'PATCH', '-f', 'state=closed');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.includes('--post'));
