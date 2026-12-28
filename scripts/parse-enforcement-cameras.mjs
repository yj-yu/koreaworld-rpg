#!/usr/bin/env node
// raw/enforcement-cameras/ (scripts/fetch-enforcement-cameras.mjs) -> data/enforcement-cameras/cameras.json.gz: the speed and signal
// cameras of the whole country with position, kind, posted limit and protected area. Names, addresses and telephone numbers stay out.
// Use: node scripts/parse-enforcement-cameras.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { FIELDS, reduce } from './enforcement/parse.mjs';
import { HOME, LICENSE, PROVIDER, RAW, SNAPSHOT, TERMS, TITLE } from './enforcement/source.mjs';

const head = JSON.parse(fs.readFileSync(path.join(RAW, 'columns.json'), 'utf8')), raw = [];
for (let p = 1; fs.existsSync(path.join(RAW, `page-${p}.json.gz`)); p++) for (const r of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(RAW, `page-${p}.json.gz`))))) raw.push(r);
if (raw.length !== head.total) throw new Error(`${raw.length} raw rows, ${head.total} expected: fetch again`);
const { rows, dropped, newest } = reduce(raw);
const out = { source: TITLE, publisher: PROVIDER, home: HOME, terms: TERMS, license: LICENSE, fetched: head.fetched, newest, input: raw.length, dropped, fields: FIELDS, rows };
fs.mkdirSync(path.dirname(SNAPSHOT), { recursive: true });
fs.writeFileSync(SNAPSHOT, zlib.gzipSync(JSON.stringify(out), { level: 9 }));
console.log(`[parse-enforcement-cameras] ${raw.length} rows -> ${rows.length} cameras`, dropped);
