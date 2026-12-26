#!/usr/bin/env node
// 받아 둔 원본을 저장소에 넣을 줄임 파일로 바꾼다: data/bus/terminals/upstream.tsv. 원본 자체는 넣지 않는다.
//   node scripts/fetch-bus-terminals.mjs && node scripts/import-bus-terminals.mjs      다음: node scripts/bake-bus-terminals.mjs
// 남기는 칸: 이름, 자리, 원본의 종류, OSM 객체 번호, TAGO 고속과 시외 터미널 번호와 이름. 운영사 이름과 영어 이름은 넣지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import { RAW, verify } from './fetch-bus-terminals.mjs';
import { PIN, parseUpstream, toTsv } from './bus-terminals/upstream.mjs';

const OUT = path.resolve(import.meta.dirname, '../data/bus/terminals/upstream.tsv');
const read = f => fs.readFileSync(path.join(RAW, f.replaceAll('/', '__')));
const bytes = read(PIN.terminals), { hash } = verify(bytes, JSON.parse(read(PIN.files[1])), JSON.parse(read(PIN.files[2])));
const { rows, skipped, osmTime, builtAt } = parseUpstream(JSON.parse(bytes));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, toTsv(rows, [
  `source: https://github.com/${PIN.repo}/blob/${PIN.sha}/${PIN.terminals}`,
  `commit: ${PIN.sha}`,
  `hash: ${hash}`,
  `osm: ${osmTime}`,
  `built: ${builtAt}`,
  'license: name, lat, lon, type, osm are (c) OpenStreetMap contributors, ODbL-1.0. exp, sub, tago are MOLIT TAGO express and intercity bus terminal ids, KOGL Type 1',
]));
console.log(`[import-bus-terminals] ${rows.length} rows kept, skipped: ${[...skipped].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
