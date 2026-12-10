#!/usr/bin/env node
// 저장소 텍스트 파일의 가운뎃점(U+00B7)을 쉼표로 바꾼다. tests/community-oss.mjs 5번 검사와 같은 범위를 쓴다.
// 사용: node scripts/strip-middle-dot.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEXT_EXTS = new Set(['.html', '.js', '.mjs', '.cjs', '.json', '.md', '.yml', '.yaml', '.css', '.txt']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);
const DOT = String.fromCharCode(0xb7);
const check = process.argv.includes('--check');
const changed = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) { if (!SKIP_DIRS.has(ent.name)) walk(full); continue; }
    if (!ent.isFile()) continue;
    if (!TEXT_EXTS.has(path.extname(ent.name).toLowerCase()) && ent.name !== 'LICENSE') continue;
    const txt = fs.readFileSync(full, 'utf8');
    if (!txt.includes(DOT)) continue;
    changed.push(path.relative(ROOT, full));
    if (!check) fs.writeFileSync(full, txt.replaceAll(` ${DOT} `, ', ').replaceAll(DOT, ','));
  }
}
walk(ROOT);
if (changed.length) console.log(`[strip-middle-dot] ${check ? 'found' : 'fixed'} ${changed.length} file(s): ${changed.slice(0, 10).join(', ')}`);
else console.log('[strip-middle-dot] clean');
process.exit(check && changed.length ? 1 : 0);
