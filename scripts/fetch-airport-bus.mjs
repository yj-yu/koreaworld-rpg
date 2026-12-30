#!/usr/bin/env node
// 전국공항 버스노선 원본 받기: iseohyun/transit의 고정한 커밋에서 raw/airport-bus/<커밋>/ 으로(저장소에 넣지 않음).
// 받은 파일의 SHA-256 앞 16자리를 원본 manifest와 견주고, 원본 이름과 조건이 허용한 것(공공누리 제1유형)과 같은지 본다.
//   node scripts/fetch-airport-bus.mjs      다음: node scripts/import-airport-bus.mjs
// Fetch the upstream airport bus file at a pinned commit, verify its hash and its licence statements.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PIN, SOURCE, TERMS, rawUrl } from './airport-bus/source.mjs';

export const RAW = path.resolve(import.meta.dirname, '../raw/airport-bus', PIN.sha);
export const rawFile = f => path.join(RAW, f.replaceAll('/', '__'));

/** manifest와 sources.json이 이 파일에 대해 말하는 것을 확인한다. 다르면 던진다 */
export function verify(bytes, manifest, sources) {
  const entry = manifest.files.find(f => f.file === 'bus/airport.json');
  if (!entry) throw new Error('manifest has no bus/airport.json');
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  if (hash !== entry.hash) throw new Error(`airport.json hash ${hash}, manifest says ${entry.hash}`);
  if (entry.source !== SOURCE) throw new Error('airport bus source changed upstream: ' + entry.source);
  const a = sources.sources[SOURCE]?.license, b = manifest.sources.find(s => s.id === SOURCE)?.license;
  if (a !== TERMS || b !== TERMS) throw new Error(`licence of ${SOURCE} is "${a}" / "${b}", expected "${TERMS}"`);
  return { hash, count: entry.count };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(RAW, { recursive: true });
  for (const f of PIN.files) {
    if (fs.existsSync(rawFile(f))) continue;
    const r = await fetch(rawUrl(f));
    if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
    fs.writeFileSync(rawFile(f), Buffer.from(await r.arrayBuffer()));
  }
  const read = f => fs.readFileSync(rawFile(f));
  const { hash, count } = verify(read(PIN.file), JSON.parse(read(PIN.files[1])), JSON.parse(read(PIN.files[2])));
  console.log(`[fetch-airport-bus] ${PIN.repo}@${PIN.sha.slice(0, 12)}: ${count} routes, hash ${hash}, licence as expected`);
}
