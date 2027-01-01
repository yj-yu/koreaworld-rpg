#!/usr/bin/env node
// Provincial urban rail times, step 2: raw/kr-metro-times/ -> public/data/metro-times/<city>.json
// (Busan, Daegu, Daejeon, Gwangju; one small file a city, read by public/journey/metro-times.js when the player
// is at a station of that city).
//   node scripts/fetch-kr-metro-times.mjs && node scripts/bake-kr-metro-times.mjs [--check]
// Source: iseohyun/transit at the commit in scripts/kr-metro-times/upstream.mjs, which reduces the national urban
// rail standard data (도시철도 표준데이터, KOGL Type 1). Layout: scripts/kr-metro-times/schema.mjs.
// --check rebuilds and compares with the files in the repository; it needs the raw download.
import fs from 'node:fs';
import path from 'node:path';
import { UPSTREAM, LINES } from './kr-metro-times/upstream.mjs';
import { cityTable, serialize } from './kr-metro-times/parse.mjs';
import { validate } from './kr-metro-times/schema.mjs';
import { rawFile, sha256 } from './fetch-kr-metro-times.mjs';

export const OUT = path.resolve(import.meta.dirname, '../public/data/metro-times');

/** Every city file as [name, text]. Throws when the download is not the pinned one or its licence changed. */
export function bakeAll(log = () => {}) {
  const raw = fs.readFileSync(rawFile('schedules'));
  if (sha256(raw) !== UPSTREAM.files.schedules[1]) throw new Error('raw schedules.json is not the pinned file, fetch again');
  const src = JSON.parse(fs.readFileSync(rawFile('sources'), 'utf8')).sources[UPSTREAM.sourceId];
  if (!src || !src.license.includes(UPSTREAM.license)) throw new Error(`licence of ${UPSTREAM.sourceId} is not ${UPSTREAM.license}: ${src?.license}`);
  const up = JSON.parse(raw);
  return Object.entries(LINES).map(([city, lines]) => {
    const { table, left } = cityTable(up, city, lines, UPSTREAM), errors = validate(table);
    if (errors.length) throw new Error(`${city}: ${errors.slice(0, 5).join('; ')}`);
    for (const [id, l] of Object.entries(left)) if (l.depot || l.self || l.cut) log(`${id}: left out ${l.self} arrival rows, ${l.depot} depot rows, ${l.cut} links`);
    return [city + '.json', serialize(table)];
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!fs.existsSync(rawFile('schedules'))) { console.error('[bake-kr-metro-times] no raw download: run node scripts/fetch-kr-metro-times.mjs'); process.exit(2); }
  const check = process.argv.includes('--check'), files = bakeAll(m => console.log('[bake-kr-metro-times] ' + m));
  let stale = 0;
  if (!check) fs.mkdirSync(OUT, { recursive: true });
  for (const [name, text] of files) {
    const file = path.join(OUT, name);
    if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { stale++; console.error('[bake-kr-metro-times] stale: ' + name); } }
    else fs.writeFileSync(file, text);
    console.log(`[bake-kr-metro-times] ${name}: ${Object.keys(JSON.parse(text).lines).length} lines, ${Buffer.byteLength(text)} bytes`);
  }
  if (stale) process.exit(1);
}
