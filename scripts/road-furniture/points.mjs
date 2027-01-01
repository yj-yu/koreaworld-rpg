#!/usr/bin/env node
// raw/road-furniture (scripts/road-furniture/fetch.mjs) -> data/road-furniture/points.json: the points outside the Seoul tables
// that stand on a street of the game, in world metres, with counts per kind and province. Provinces are looked up like the game
// does (scripts/lib/power-plants-province.mjs), an estimate near borders.
// Next: node scripts/bake-road-furniture.mjs
// Use: node scripts/road-furniture/points.mjs
import fs from 'node:fs';
import path from 'node:path';
import { KINDS, inSeoul } from '../../public/props-ext/road-furniture-core.js';
import { korea, xz } from '../lib/korea-cells.mjs';
import { SIDO, createAssigner } from '../lib/power-plants-province.mjs';
import { boxes } from './fetch.mjs';
import { parse } from './parse.mjs';
import { snap } from './snap.mjs';
import { waysNear } from './ways.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..'), RAW = path.join(ROOT, 'raw/road-furniture'), OUT = path.join(ROOT, 'data/road-furniture/points.json');
const json = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const raw = boxes().map(b => JSON.parse(fs.readFileSync(path.join(RAW, `box_${b.join('_')}.json`), 'utf8')));

const all = parse(raw.flatMap(b => b.elements)).filter(p => korea(p.lon, p.lat)).map(p => { const [x, z] = xz(p.lon, p.lat); return { ...p, x, z }; }).filter(p => !inSeoul(p.x, p.z));
const { kept, lost } = snap(all, waysNear);
const at = createAssigner(json('public/data/kr-dong-points.json'), json('public/data/gov/korea-gov.json').units), sido = {};
for (const p of kept) (sido[SIDO[at(p).sido]] ||= KINDS.map(() => 0))[KINDS.indexOf(p.kind)]++;
const count = L => KINDS.map(k => L.filter(p => p.kind === k).length);

const head = {
  source: 'OpenStreetMap contributors, through the Overpass API (scripts/road-furniture/fetch.mjs)', license: 'ODbL-1.0',
  osmBase: raw.map(b => b.osmBase).filter(Boolean).sort()[0], fetched: raw.map(b => b.fetched).sort()[0],
  tags: { stop: 'highway=stop (0), highway=give_way (1)', bar: 'barrier=height_restrictor with maxheight (0.1 m)', entrance: 'amenity=parking_entrance (0 both or unknown, 1 in, 2 out, from the name)', hump: 'traffic_calming=hump or bump' },
  kinds: KINDS, mapped: count(all), kept: count(kept), lost, sido: Object.fromEntries(SIDO.filter(s => sido[s]).map(s => [s, sido[s]])),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const rows = k => kept.filter(p => p.kind === k).map(p => JSON.stringify([p.x, p.z, p.value])).join(',');
fs.writeFileSync(OUT, JSON.stringify(head, null, 1).replace(/\n}$/, ',\n "points": {\n') + KINDS.map(k => `  "${k}": [${rows(k)}]`).join(',\n') + '\n }\n}\n');
console.log(`[road-furniture] mapped ${head.mapped}, kept ${head.kept} (${KINDS})`, JSON.stringify(lost), JSON.stringify(head.sido));
