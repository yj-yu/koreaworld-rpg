#!/usr/bin/env node
// National standard dataset of fixed enforcement cameras (data.go.kr 15028200) -> raw/enforcement-cameras/ (git-ignored, gzip).
// Makes the requests of the CSV button on the dataset page: the column list, then pages of rows. No key, no login.
// The portal drops connections when asked too often, so requests are far apart and a page that is already there is not asked for again.
// Next: node scripts/bake-enforcement-cameras.mjs
// Use: node scripts/fetch-enforcement-cameras.mjs [--fresh]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { HOME, ID, PAGE, RAW } from './enforcement/source.mjs';

const GAP = 20e3, BACKOFF = 90e3, TRIES = 4;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let last = 0;
async function getJson(url) {
  for (let k = 1; ; k++) {
    await sleep(Math.max(0, last + GAP - Date.now()));
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(180e3), headers: { 'User-Agent': 'koreaworld-rpg data fetch', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', Referer: HOME } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (error) {
      if (k === TRIES) throw error;
      console.log(`  ${error.cause?.code || error.message}, waiting`);
      await sleep(BACKOFF);
    } finally { last = Date.now(); }
  }
}

if (process.argv.includes('--fresh')) fs.rmSync(RAW, { recursive: true, force: true });
fs.mkdirSync(RAW, { recursive: true });
const headFile = path.join(RAW, 'columns.json');
if (!fs.existsSync(headFile)) {
  const h = await getJson(`https://www.data.go.kr/download/columList.json?pk=${ID}&ext=CSV`);
  fs.writeFileSync(headFile, JSON.stringify({ fetched: new Date().toISOString().slice(0, 10), total: h.totalCount, table: h.tableVO.svcTableNm, names: h.tableVO.colNmList, columns: h.columList }, null, 1) + '\n');
}
const head = JSON.parse(fs.readFileSync(headFile, 'utf8')), pages = Math.ceil(head.total / PAGE);
if (!(pages > 0)) throw new Error('The portal gave no row count');
let rows = 0;
for (let page = 1; page <= pages; page++) {
  const file = path.join(RAW, `page-${page}.json.gz`);
  if (!fs.existsSync(file)) {
    const q = new URLSearchParams([['publicDataPk', ID], ...head.names.map(n => ['colNmList', n]), ['totalCount', head.total], ['svcTableNm', head.table], ['perPage', PAGE], ['page', page]]);
    const got = await getJson(`https://www.data.go.kr/download/standard.json?${q}`);
    if (!Array.isArray(got) || !got.length) throw new Error(`Page ${page} holds no rows`);
    fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(got), { level: 9 }));
  }
  rows += JSON.parse(zlib.gunzipSync(fs.readFileSync(file))).length;
  console.log(`[fetch-enforcement-cameras] page ${page}/${pages}`);
}
if (rows !== head.total) throw new Error(`${rows} rows, the portal says ${head.total}: run again with --fresh`);
console.log(`[fetch-enforcement-cameras] ${rows} rows, fetched ${head.fetched} -> raw/enforcement-cameras/`);
