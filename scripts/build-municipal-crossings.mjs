// Refit the supplementary points in memory, keeping the original survey
// packs reversible even on a checkout without the full OSM extract.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { plainStripes } from './lib/municipal-crossings/surface.mjs';
import { supplemental } from './lib/municipal-crossings/select.mjs';
import { edit, extraRows, fingerprint, overlay, reviewFile } from './lib/municipal-crossings/packs.mjs';

const root = new URL('../', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, root)));
const pathOf = key => new URL('public/korea/' + key, root);
const source = new URL('data/roads/survey-crosswalks.json.gz', root);

async function build() {
  const survey = JSON.parse(gunzipSync(readFileSync(source)));
  if (survey.source !== 'https://www.data.go.kr/data/15028201/standard.do' ||
      survey.points.length > survey.rows) throw Error('Invalid crosswalk release');
  const { xwTiles } = json('public/data/korea-atlas.json'), files = new Map();
  for (let i = 0; i < xwTiles.length; i += 2) {
    const name = 'xw_' + xwTiles[i] + '_' + xwTiles[i + 1] + '.bin';
    files.set(name, readFileSync(pathOf(name)));
  }
  const old = existsSync(reviewFile) ? JSON.parse(readFileSync(reviewFile)) : { packs: {}, points: [] };
  edit(files, old, true);
  const points = await plainStripes(files, supplemental(survey, files)), packs = {};
  if (!points.length) throw Error('No surveyed crossings matched');
  for (const [name, bytes] of extraRows(points)) {
    const raw = inflateRawSync(files.get(name));
    const changed = overlay(raw, inflateRawSync(bytes));
    if (changed.length - raw.length > 1440) throw Error('Over budget in ' + name);
    packs[name] = [fingerprint(raw), fingerprint(changed)];
  }
  const next = { packs, points };
  edit(files, next);
  const outputs = new Map([[reviewFile, Buffer.from(JSON.stringify(next) + '\n')]]);
  for (const key of new Set([...Object.keys(old.packs), ...Object.keys(packs)])) {
    outputs.set(pathOf(key), files.get(key));
  }
  return { outputs, districts: new Set(points.map(p => survey.points[p[0]][2])).size, matches: points.length };
}

const { outputs, districts, matches } = await build();
for (const [url, bytes] of outputs) {
  if (existsSync(url) && readFileSync(url).equals(bytes)) continue;
  if (process.argv.includes('--check')) throw Error('Outdated survey file ' + url.pathname);
  writeFileSync(url, bytes);
}
console.log({ matches, districts, packs: outputs.size - 1 });
