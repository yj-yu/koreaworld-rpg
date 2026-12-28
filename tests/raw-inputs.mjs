import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
  assert.equal(sourceDirectory(root, root, 'raw'), true);
  writeFileSync(join(root, '.gitignore'), 'raw/\n');
  assert.equal(sourceDirectory(root, root, 'raw'), false);
  assert.equal(sourceDirectory(root, join(root, 'public'), 'raw'), true);
  assert.equal(sourceDirectory(root, root, 'public'), true);
  git('add', '-f', '--', 'raw/source.json');
  assert.equal(sourceDirectory(root, root, 'raw'), true);
} finally {
  rmSync(root, { recursive: true, force: true });
}
console.log('PASS ignored input isolation, tracked override, nested directories and exported sources');
