#!/usr/bin/env node
// 고속, 시외버스 실제 시각표 원본 받기: iseohyun/transit의 고정한 커밋에서 raw/tago-coach/<커밋>/ 으로(저장소에 넣지 않음).
// 받은 파일의 SHA-256 앞 16자리를 원본 manifest와 견주고, 노선 파일의 원본과 조건이 허용 목록과 같은지 본다.
//   node scripts/fetch-tago-coach.mjs      다음: node scripts/import-tago-coach.mjs
// Fetch the upstream coach timetable file at a pinned commit, verify its hash and its licence statements.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PIN, TERMS, rawUrl } from './tago-coach/upstream.mjs';

export const RAW = path.resolve(import.meta.dirname, '../raw/tago-coach', PIN.sha);
export const readRaw = f => fs.readFileSync(path.join(RAW, f.replaceAll('/', '__')));
const hashOf = bytes => crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);

/** manifest와 sources.json이 노선 파일과 터미널 파일에 대해 말하는 것을 확인한다. 다르면 던진다 */
export function verify(routeBytes, terminalBytes, manifest, sources) {
  const entry = manifest.files.find(f => f.file === 'bus/intercity.json'), places = manifest.files.find(f => f.file === 'bus/terminals.json');
  if (!entry || !places) throw new Error('manifest has no bus/intercity.json or bus/terminals.json');
  const hash = hashOf(routeBytes);
  if (hash !== entry.hash) throw new Error(`intercity.json hash ${hash}, manifest says ${entry.hash}`);
  if (hashOf(terminalBytes) !== places.hash) throw new Error('terminals.json hash differs from the manifest');
  const ids = [...entry.sources].sort(), want = Object.keys(TERMS).sort();
  if (ids.join() !== want.join()) throw new Error('route sources changed upstream: ' + ids.join(', '));
  for (const id of ids) {
    const a = sources.sources[id]?.license, b = manifest.sources.find(s => s.id === id)?.license;
    if (a !== TERMS[id] || b !== TERMS[id]) throw new Error(`licence of ${id} is "${a}" / "${b}", expected "${TERMS[id]}"`);
  }
  return { hash, count: entry.count };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(RAW, { recursive: true });
  for (const f of PIN.files) {
    const out = path.join(RAW, f.replaceAll('/', '__'));
    if (fs.existsSync(out)) continue;
    const r = await fetch(rawUrl(f));
    if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
    fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  }
  const { hash, count } = verify(readRaw(PIN.routes), readRaw(PIN.terminals), JSON.parse(readRaw(PIN.files[2])), JSON.parse(readRaw(PIN.files[3])));
  console.log(`[fetch-tago-coach] ${PIN.repo}@${PIN.sha.slice(0, 12)}: ${count} routes, hash ${hash}, licences as expected`);
}
