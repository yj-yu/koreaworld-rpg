#!/usr/bin/env node
// 저장소 텍스트 파일의 가운뎃점(U+00B7), 줄표(U+2014), 반줄표(U+2013)를 쉼표 등 자연스러운 문장부호로 바꾼다.
// tests/community-oss.mjs 5번 검사와 같은 범위(scripts/lib/text-files.mjs)를 쓴다.
// 사용: node scripts/strip-middle-dot.mjs [--check | --check-changed]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixAiPunct, hasAiPunct } from './lib/ai-punct.mjs';
import { TEXT_EXTS, SKIP_DIRS, sourceDirectory } from './lib/text-files.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const diff = process.argv.includes('--check-changed');
const check = diff || process.argv.includes('--check');
const changed = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { if (sourceDirectory(ROOT, dir, ent.name)) walk(full); continue; }
    if (!ent.isFile()) continue;
    visit(full);
  }
}

function visit(full) {
  const name = path.basename(full);
  if (!TEXT_EXTS.has(path.extname(name).toLowerCase()) && name !== 'LICENSE' && !(check && name === 'NOTICE')) return;
  const txt = fs.readFileSync(full, 'utf8');
  if (!hasAiPunct(txt)) return;
  changed.push(path.relative(ROOT, full));
  if (!check) fs.writeFileSync(full, fixAiPunct(txt));
}

if (diff) {
  // PR and train checkouts use the first parent as the base. Ignore deletions,
  // symlinks and paths outside the sparse checkout, just as the full walk does.
  const names = execFileSync('git', ['diff', '--name-only', '-z', '--no-renames', '--diff-filter=AMT', 'HEAD^1', 'HEAD', '--'],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 << 20 });
  for (const name of names.split('\0')) {
    if (!name || name.split('/').some(part => SKIP_DIRS.has(part))) continue;
    const full = path.join(ROOT, name);
    if (fs.lstatSync(full, { throwIfNoEntry: false })?.isFile()) visit(full);
  }
} else walk(ROOT);
if (changed.length) console.log(`[strip-middle-dot] ${check ? 'found' : 'fixed'} ${changed.length} file(s): ${changed.slice(0, 10).join(', ')}`);
else console.log('[strip-middle-dot] clean');
process.exit(check && changed.length ? 1 : 0);
