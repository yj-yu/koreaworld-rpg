#!/usr/bin/env node
// 받아 둔 원본을 저장소에 넣을 줄임 파일로 바꾼다: data/bus/airports/kac.json. 원본 자체는 넣지 않는다.
//   node scripts/fetch-airport-bus.mjs && node scripts/import-airport-bus.mjs      다음: node scripts/bake-airport-bus.mjs
// 남기는 것: 지방 공항 13곳의 줄. 번호, 종류, 타는 곳, 정류장 이름, 요금, 첫차와 막차, 배차 글. 전화번호와 운수회사는 넣지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { RAW, rawFile, verify } from './fetch-airport-bus.mjs';
import { PIN, SOURCE, TERMS, parseUpstream, toFile } from './airport-bus/source.mjs';

export const KAC = path.resolve(import.meta.dirname, '../data/bus/airports/kac.json');

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!fs.existsSync(RAW)) throw new Error('run node scripts/fetch-airport-bus.mjs first');
  const read = f => fs.readFileSync(rawFile(f)), bytes = read(PIN.file);
  const { hash } = verify(bytes, JSON.parse(read(PIN.files[1])), JSON.parse(read(PIN.files[2])));
  const { built, rows, skipped } = parseUpstream(JSON.parse(bytes));
  fs.mkdirSync(path.dirname(KAC), { recursive: true });
  fs.writeFileSync(KAC, toFile({
    source: `https://github.com/${PIN.repo}/blob/${PIN.sha}/${PIN.file}`, commit: PIN.sha, hash, built, id: SOURCE,
    publisher: '한국공항공사 전국공항 버스노선 (Korea Airports Corporation airport bus routes)', license: TERMS,
    note: 'Rows are the corporation\'s own listing text. Stops have names only, no positions. Rows are not dated and some carry notices from 2020.',
  }, rows));
  console.log(`[import-airport-bus] ${rows.length} rows kept, left out: ${[...skipped].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
}
