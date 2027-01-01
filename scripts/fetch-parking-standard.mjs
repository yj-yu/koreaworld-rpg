#!/usr/bin/env node
// 전국주차장정보표준데이터(행정안전부, 공공누리 제1유형)를 시도별 JSON으로 나눈 iseohyun/transit의 고정 커밋에서 받아 raw/parking-standard/에 둔다.
// raw/는 저장소에 넣지 않는다. 원본 그대로 gzip으로 둔다(문장부호 교정 scripts/strip-middle-dot.mjs가 원본을 고치지 않게). 받은 파일마다 그 커밋의 manifest.json에 적힌 SHA-256 앞 16자리와 맞는지 본다(다르면 실패).
// 다음 단계: node scripts/bake-parking-standard.mjs
// 사용: node scripts/fetch-parking-standard.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { BASE, SHA, RAW, PROVINCES } from './parking-standard/upstream.mjs';

const get = async file => {
  const r = await fetch(`${BASE}/${file}`, { headers: { 'User-Agent': 'parking-standard-fetch' } });
  if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};
const manifest = JSON.parse(await get('manifest.json'));
const want = new Map(manifest.files.filter(f => f.source === 'kr-parking-standard').map(f => [f.file, f.hash]));
fs.mkdirSync(RAW, { recursive: true });
const files = {};
let index;
for (const name of ['index', ...PROVINCES]) {
  const file = `parking/${name}.json`, buf = await get(file), hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
  if (want.get(file) !== hash) throw new Error(`${file}: hash ${hash}, the manifest of ${SHA.slice(0, 7)} says ${want.get(file)}`);
  fs.writeFileSync(path.join(RAW, `${name}.json.gz`), zlib.gzipSync(buf, { level: 9 }));
  if (name === 'index') index = JSON.parse(buf);
  files[name] = hash;
}
fs.writeFileSync(path.join(RAW, 'pin.json'), JSON.stringify({ sha: SHA, dataDate: index.dataDate, builtAt: index.builtAt, files }, null, 1) + '\n');
console.log(`[fetch-parking-standard] ${PROVINCES.length} provinces, ${index.totalCount} lots (data ${index.dataDate}) at ${SHA.slice(0, 7)} -> raw/parking-standard/`);
