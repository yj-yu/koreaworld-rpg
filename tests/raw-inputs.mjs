import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sourceDirectory } from '../scripts/lib/text-files.mjs';

const root = mkdtempSync(join(tmpdir(), 'koop-inputs-'));
const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true });
try {
  mkdirSync(join(root, 'raw'));
  writeFileSync(join(root, 'raw/source.json'), '{}');
  assert.equal(sourceDirectory(root, root, 'raw'), true);
  git('init', '--quiet');
  git('config', 'core.autocrlf', 'false');
  assert.equal(sourceDirectory(root, root, 'raw'), true);
  writeFileSync(join(root, '.gitignore'), 'raw/\n');
  assert.equal(sourceDirectory(root, root, 'raw'), false);
  assert.equal(sourceDirectory(root, join(root, 'public'), 'raw'), true);
  assert.equal(sourceDirectory(root, root, 'public'), true);
  git('add', '-f', '--', 'raw/source.json');
  assert.equal(sourceDirectory(root, root, 'raw'), true);

  // A docs-only change can otherwise break a later, unrelated community check.
  mkdirSync(join(root, 'scripts/lib'), { recursive: true });
  for (const name of ['strip-middle-dot.mjs', 'lib/ai-punct.mjs', 'lib/text-files.mjs'])
    copyFileSync(new URL('../scripts/' + name, import.meta.url), join(root, 'scripts', name));
  const commit = () => {
    git('add', '-A');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'fixture');
  };
  const check = () => execFileSync(process.execPath, ['scripts/strip-middle-dot.mjs', '--check-changed'],
    { cwd: root, encoding: 'utf8', stdio: 'pipe' });
  const bad = '2023\u20132026';
  writeFileSync(join(root, 'unchanged.md'), bad);
  writeFileSync(join(root, 'removed.md'), bad);
  commit();
  rmSync(join(root, 'removed.md'));
  writeFileSync(join(root, 'tile.bin'), bad);
  writeFileSync(join(root, '행사 안내.md'), '2023 to 2026');
  commit();
  check();
  writeFileSync(join(root, '행사 안내.md'), bad);
  writeFileSync(join(root, 'source.py'), 'x = "a\u00b7b"');
  writeFileSync(join(root, 'NOTICE'), '\u2014');
  commit();
  assert.throws(check, e => e.status === 1 && ['행사 안내.md', 'source.py', 'NOTICE'].every(name => e.stdout.includes(name)));
  assert.equal(readFileSync(join(root, '행사 안내.md'), 'utf8'), bad);
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log('PASS ignored input isolation, tracked override, nested directories, exported sources and changed text');
