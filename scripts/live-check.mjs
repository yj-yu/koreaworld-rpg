// After a deploy: does the published page start, on a desktop and on a phone? If not, publish the last build that did.
//   node scripts/live-check.mjs BUILD_ID   (pages.yml, needs GH_TOKEN with actions: write)
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const site = 'https://yj-yu.github.io/koreaworld-rpg/', repo = 'repos/yj-yu/koreaworld-rpg/actions/';
const wait = ms => new Promise(r => setTimeout(r, ms));
const api = (path, ...args) => { const out = execFileSync('gh', ['api', repo + path, ...args], { encoding: 'utf8', maxBuffer: 32 << 20 }); return out ? JSON.parse(out) : null; };

// The newest older run that was deployed and started. A run without a start check is not known to work.
export const lastGood = (runs, current) => runs.filter(r => r.id < current && r.conclusion === 'success').sort((a, b) => b.id - a.id)[0] || null;

// A 5xx answer comes from the server, not from the build. Putting an older build on the same server would not help.
export const serverFault = output => /status of 5\d\d/.test(output);

// Start the page until it is judged: two failures of its own mean broken. Server faults are waited out, for about ten minutes.
export async function judge(start, pause = wait) {
  for (let broken = 0, faults = 0; ;) {
    const { ok, output } = start();
    if (ok) return 'starts';
    if (serverFault(output)) { if (++faults === 5) return 'server'; await pause(60e3); }
    else { if (++broken === 2) return 'broken'; await pause(10e3); }
  }
}

async function published(id) {
  for (let i = 0; i < 20; i++) {
    const now = await fetch(site + 'index.html.id?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').catch(() => '');
    if (now.trim() === id) return true;
    await wait(15e3);
  }
  return false;
}

async function main(id) {
  if (!id) throw new Error('No build id');
  if (!await published(id)) throw new Error('The site still shows another build after 5 minutes. Nothing was rolled back.');
  const verdict = await judge(() => {
    const { status, stdout, stderr } = spawnSync(process.execPath, ['scripts/boot-smoke.mjs'], { encoding: 'utf8', maxBuffer: 32 << 20, env: { ...process.env, SMOKE_URL: site + '?gl=1' } });
    console.log(stdout + stderr);
    return { ok: status === 0, output: stdout + stderr };
  });
  if (verdict === 'starts') return console.log('[PASS] The published page starts: ' + id);
  if (verdict === 'server') throw new Error('The server of the site keeps answering with errors (5xx), so the page could not be judged. Nothing was rolled back.');
  // A build that was put back is not replaced by an even older one.
  if (+process.env.GITHUB_RUN_ATTEMPT > 1) throw new Error('The page does not start, and this build was itself put back. A person has to look.');
  const good = lastGood(api('workflows/pages.yml/runs?branch=main&status=success&per_page=20').workflow_runs, +process.env.GITHUB_RUN_ID);
  if (!good) throw new Error('The page does not start and there is no earlier build to put back.');
  const job = api(`runs/${good.id}/jobs?per_page=50`).jobs.find(j => j.name === 'deploy');
  api(`jobs/${job.id}/rerun`, '-X', 'POST');
  throw new Error('The page does not start. Putting back ' + good.head_sha.slice(0, 10) + ': ' + good.html_url);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]).catch(e => { console.error('[FAIL] ' + e.message); process.exitCode = 1; });
