#!/usr/bin/env node
// Turn restrictions of South Korea (relations type=restriction) and the ways that meet at their junctions, from OpenStreetMap
// (ODbL), through an Overpass mirror. Out: raw/osm/turns/<south>_<west>.json, one cached reply per one degree box (git-ignored).
// A box already there is not asked again, so an interrupted run resumes. One request at a time, 10 s apart. After a refusal the
// script waits five minutes, and it gives the box up after the second one.
// Next: node scripts/parse-osm-turns.mjs
// Use: node scripts/fetch-osm-turns.mjs [--endpoint=https://overpass.kumi.systems/api/interpreter]
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { BOXES, boxFile } from './lib/regional-turns/boxes.mjs';

const ENDPOINT = process.argv.find(a => a.startsWith('--endpoint='))?.slice(11) ?? 'https://overpass.kumi.systems/api/interpreter';
const PAUSE = 10e3, REFUSED = 300e3, OUT = new URL('../raw/osm/turns/', import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const query = box => `[out:json][timeout:240][bbox:${box}];relation["type"="restriction"]["restriction"]->.r;.r out body geom qt;` +
  'node(r.r:"via")->.v;way(bn.v)["highway"];out tags geom qt;';

async function ask(box) {
  const r = await fetch(ENDPOINT, {
    method: 'POST', body: 'data=' + encodeURIComponent(query(box)),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-turn-restriction-bake/1.0 (cached, one request per degree box)' },
  }).catch(e => ({ ok: false, status: String(e.cause?.code || e.message) }));
  const text = r.ok ? await r.text() : '';
  // a busy server answers 200 with an error remark: that is not a result to keep
  if (r.ok && text.trimStart().startsWith('{') && !/"remark"\s*:\s*"runtime error/.test(text)) return text;
  console.log(`${boxFile(box)}: ${r.ok ? 'server busy' : r.status}`);
  return null;
}

mkdirSync(OUT, { recursive: true });
const missed = [];
let asked = 0;
for (const box of BOXES) {
  const file = new URL(boxFile(box), OUT);
  if (existsSync(file)) continue;
  if (asked++) await sleep(PAUSE);
  let text = await ask(box);
  if (!text) { await sleep(REFUSED); text = await ask(box); }
  if (!text) { missed.push(boxFile(box)); await sleep(REFUSED); continue; }
  const part = new URL(boxFile(box) + '.part', OUT);
  writeFileSync(part, text); renameSync(part, file);
  console.log(`${boxFile(box)}: ${JSON.parse(text).elements.length} elements`);
}
console.log(`[fetch-osm-turns] ${asked} of ${BOXES.length} boxes asked` + (missed.length ? ', not had: ' + missed.join(' ') : ''));
if (missed.length) process.exitCode = 1;
