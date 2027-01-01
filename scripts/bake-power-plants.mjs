#!/usr/bin/env node
// Real power plants of South Korea for public/energy/plants-core.js -> public/data/energy/power-plants.json
// In:  data/energy/power-plants-wri.csv, the KOR lines of the Global Power Plant Database v1.3.0 (June 2021), unchanged
//      (World Resources Institute and partners, CC BY 4.0, scripts/fetch-power-plants.mjs pins the commit and the checksum).
//      public/data/kr-dong-points.json and public/data/gov/korea-gov.json, to say which province and city or county a plant stands in.
// Kept: nuclear, coal, gas, oil, hydro (upstream files pumped storage under hydro), tidal, biomass and waste plants.
// Left out: solar parks and wind farms, which the solar and wind layers already hold from newer and far larger surveys.
// ESTIMATED: capacities are those of the 2021 release (units closed or built since are not in it and nothing here corrects them from memory);
//   gwh2017 is the upstream model estimate of generation in 2017, not a meter reading; the province comes from the nearest dong point
//   or county centre, not from a boundary (scripts/lib/power-plants-province.mjs). Some upstream coordinates are themselves wrong.
// Usage: node scripts/bake-power-plants.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { SOURCE, readPlants } from './lib/power-plants-csv.mjs';
import { SIDO, createAssigner } from './lib/power-plants-province.mjs';
import { KEPT_FUELS, LEFT_OUT, sourceProblems, bakedProblems } from './lib/power-plants-schema.mjs';
import { SCHEMA, MERIT_ORDER } from '../public/energy/plants-core.js';

const root = path.resolve(import.meta.dirname, '..'), at = f => path.join(root, f), json = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const IN = 'data/energy/power-plants-wri.csv', OUT = 'public/data/energy/power-plants.json', check = process.argv.includes('--check');

const all = readPlants(fs.readFileSync(at(IN), 'utf8'));
for (const p of all) { const bad = sourceProblems(p); if (bad.length) throw new Error(`${p.id} ${p.name}: ${bad.join(', ')}`); }
const assign = createAssigner(json('public/data/kr-dong-points.json'), json('public/data/gov/korea-gov.json').units);

const kept = all.filter(p => KEPT_FUELS.includes(p.fuel)), leftOut = Object.fromEntries(LEFT_OUT.map(f => [f, all.filter(p => p.fuel === f).length]));
const fuels = MERIT_ORDER.filter(f => kept.some(p => p.fuel === f)), sgg = [];
const plants = kept.map(p => {
  const a = assign(p); let s = sgg.indexOf(a.sgg);
  if (s < 0) s = sgg.push(a.sgg) - 1;
  return [p.id, p.name, fuels.indexOf(p.fuel), p.mw, p.lat, p.lon, a.sido, s, a.by === 'dong' ? 0 : 1, p.year ?? 0, p.gwh2017 == null ? null : Math.round(p.gwh2017)];
}).sort((a, b) => b[3] - a[3] || (a[0] < b[0] ? -1 : 1)); // largest first, so a short list shows the plants a visitor knows

const doc = {
  schema: SCHEMA,
  source: `Global Power Plant Database v${SOURCE.release} (${SOURCE.releaseYear})`,
  license: SOURCE.license,
  attribution: SOURCE.attribution,
  url: `${SOURCE.repo}/blob/${SOURCE.commit}/${SOURCE.file}`,
  release: SOURCE.release,
  vintage: SOURCE.releaseYear,
  asOf: { ko: `${SOURCE.releaseYear}년 자료`, en: `${SOURCE.releaseYear} data` },
  est: true,
  note: 'Plant sizes as published in 2021; later closures, conversions and new units are not included and not verified. gwh2017 is the upstream model estimate for 2017. sido and sgg are estimated from the nearest dong point (by 0) or county centre (by 1). Hydro includes pumped storage. scripts/bake-power-plants.mjs',
  leftOut,
  sido: SIDO,
  fuels,
  sgg,
  cols: ['id', 'name', 'fuel', 'mw', 'lat', 'lon', 'sido', 'sgg', 'by', 'year', 'gwh2017'],
  plants,
};
const bad = bakedProblems(doc);
if (bad.length) throw new Error('baked file is not sound: ' + bad.join('; '));

// One plant a line: a later change of one row is one line in the diff
const { plants: rows, ...head } = doc;
const text = JSON.stringify(head).slice(0, -1) + ',"plants":[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n';
if (check) {
  if (!fs.existsSync(at(OUT)) || fs.readFileSync(at(OUT), 'utf8') !== text) { console.error('[STALE] node scripts/bake-power-plants.mjs'); process.exit(1); }
} else { fs.mkdirSync(path.dirname(at(OUT)), { recursive: true }); fs.writeFileSync(at(OUT), text); }
const mw = rows.reduce((s, r) => s + r[3], 0);
console.log(`${check ? '[OK] ' : ''}${rows.length} plants, ${Math.round(mw)} MW in ${new Set(rows.map(r => r[6])).size} provinces, ${rows.filter(r => r[8]).length} placed by county centre, ${Buffer.byteLength(text)} bytes; left out ${JSON.stringify(leftOut)}`);
