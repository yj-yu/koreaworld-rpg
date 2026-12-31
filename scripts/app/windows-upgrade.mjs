// Manual Store apps check only. The two Windows builds are supplied by
// the operator, each pinned by the SHA-256 of the actual NSIS installer.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { download, sha256 } from '../../apps/desktop/download.js';
import { newer, prepare } from '../../apps/desktop/update-source.js';

const env = process.env;
assert.equal(process.platform, 'win32');
assert.equal(env.GITHUB_ACTIONS, 'true');
assert.equal(env.RUNNER_ENVIRONMENT, 'github-hosted');
const signal = AbortSignal.timeout(4 * 60 * 1000);

async function setup(directory, expected) {
  assert.match(expected, /^[a-fA-F0-9]{64}$/);
  const files = (await fs.readdir(directory)).filter(name => name.endsWith('.exe'));
  assert.equal(files.length, 1);
  const [,version] = /^KO-OP-([0-9.]+)-win-x64\.exe$/.exec(files[0]);
  const file = path.resolve(directory, files[0]), stat = await fs.lstat(file);
  assert.ok(stat.isFile());
  const hash = await sha256(file, signal);
  assert.equal(hash, expected.toLowerCase());
  console.log('Verified', version, hash);
  return { file, version, name:files[0], hash, size:stat.size };
}

const before = await setup('previous', env.BEFORE_SHA256);
const after = await setup('next', env.AFTER_SHA256);
assert.ok(newer(after.version, before.version));
const bytes = await fs.readFile(after.file + '.blocks.json');
const release = {
  setup:after,
  index:{ url:'index', size:bytes.length, hash:createHash('sha256').update(bytes).digest('hex') },
};
const dir = await fs.mkdtemp(path.join(env.RUNNER_TEMP, 'desktop-update-'));
const options = { dir, current:before.version, downloads:path.dirname(before.file), platform:'win32', arch:'x64' };
let received = 0;
const request = (url, init) => {
  if (url === 'index') return new Response(bytes);
  const [,a,b] = /^bytes=(\d+)-(\d+)$/.exec(init.headers.Range);
  received += +b - +a + 1;
  return new Response(createReadStream(after.file, { start:+a, end:+b }), {
    status:206, headers:{ 'Content-Range':'bytes ' + a + '-' + b + '/' + after.size },
  });
};

const roots = ['KO-OP', 'koop-desktop'].map(name => path.join(env.LOCALAPPDATA, 'Programs', name, 'KO-OP.exe'));
const exists = file => fs.access(file).then(() => true, () => false);
for (const file of roots) assert.ok(!await exists(file), 'Expected a fresh runner');
async function install(file, version) {
  execFileSync(file, ['/S'], { timeout:120000 });
  const exe = (await Promise.all(roots.map(exists))).findIndex(Boolean);
  assert.ok(exe >= 0, 'No per-user installation');
  const product = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    '[System.Diagnostics.FileVersionInfo]::GetVersionInfo($env:CHECK_EXE).ProductVersion'],
    { env:{...env, CHECK_EXE:roots[exe]}, encoding:'utf8' }).trim();
  assert.ok(product === version || product === version + '.0', 'Unexpected installed version ' + product);
  console.log('Installed', product);
  return roots[exe];
}

const exe = await install(before.file, before.version);
const profile = path.join(env.APPDATA, 'KO-OP');
const markers = ['game/store/test.bin', 'pc-options.json', 'ai/test.bin', 'Local Storage/test.bin'];
for (const name of markers) {
  const file = path.join(profile, name);
  await fs.mkdir(path.dirname(file), { recursive:true });
  await fs.writeFile(file, '{}', { flag:'wx' });
}
const plan = await prepare(request, options, release, signal);
const pause = new AbortController();
await assert.rejects(download(request, plan.file, after, pause.signal, n => {
  if (n >= after.size / 4) pause.abort();
}, plan), { name:'AbortError' });
assert.ok(!await exists(plan.file), 'A partial must never be installable');
const resumed = await prepare(request, options, release, signal);
assert.ok(resumed.offset >= after.size / 4);
await download(request, resumed.file, after, signal, () => {}, resumed);
assert.equal(await sha256(resumed.file, signal), after.hash);
console.log('Resumed at', resumed.offset, 'of', after.size, 'bytes. Installer ranges requested', received);
assert.equal(await install(resumed.file, after.version), exe);
for (const name of markers) assert.equal(await fs.readFile(path.join(profile, name), 'utf8'), '{}');
console.log('[PASS] Upgraded in place with game, settings, model and browser storage markers intact');
