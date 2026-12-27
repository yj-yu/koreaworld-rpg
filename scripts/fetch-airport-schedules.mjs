#!/usr/bin/env node
// Download the pinned upstream flight schedule and keep its domestic rows.
//   network: raw.githubusercontent.com at one commit (scripts/airport-schedules/source.mjs)
//   writes:  raw/transit/kr-air-schedules-<commit>.json (git-ignored copy of the upstream file)
//            data/transit/domestic-flights.json and international-flights.json (the rows scripts/bake-airport-schedules.mjs reads)
// Usage: node scripts/fetch-airport-schedules.mjs [--offline]   (--offline reuses the raw copy)
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { SOURCE, RAW, ROWS, INTL_ROWS, sourceUrl } from './airport-schedules/source.mjs';
import { parseDomestic } from './airport-schedules/parse.mjs';
import { parseInternational } from './airport-schedules/international.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), raw = path.join(ROOT, RAW);

async function upstreamBytes() {
  if (process.argv.includes('--offline')) return fs.readFileSync(raw);
  const res = await fetch(sourceUrl());
  if (!res.ok) throw Error(`${sourceUrl()} answered ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(raw), { recursive: true });
  fs.writeFileSync(raw, bytes);
  return bytes;
}

const bytes = await upstreamBytes(), hash = createHash('sha256').update(bytes).digest('hex');
if (hash !== SOURCE.sha256) throw Error(`upstream file changed: sha256 ${hash}, pinned ${SOURCE.sha256}`);
const upstream = JSON.parse(bytes), { release, sampled, flights } = parseDomestic(upstream, SOURCE.dataset);
// One flight a line, so a new upstream release reads as a short diff.
function save(file, head, list) {
  const text = '{\n' + Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')
    + ' "flights": [\n' + list.map(f => '  ' + JSON.stringify(f)).join(',\n') + '\n ]\n}\n';
  fs.writeFileSync(path.join(ROOT, file), text);
  console.log(`[fetch-airport-schedules] ${list.length} flights of ${release} -> ${file}`);
}
save(ROWS, {
  source: `${SOURCE.repo}@${SOURCE.commit} ${SOURCE.path} (${SOURCE.dataset}, ${SOURCE.home})`,
  license: SOURCE.license, release, sampled,
  fields: ['number', 'from', 'to', 'depart min KST', 'arrive min KST', 'days: 1 sampled weekday, 2 sampled Saturday'],
}, flights);
save(INTL_ROWS, {
  source: `${SOURCE.repo}@${SOURCE.commit} ${SOURCE.path} (iiac-schedule, kac-schedule)`,
  license: SOURCE.license, release,
  fields: ['number', 'from', 'to', 'depart min KST', 'days: 1 Monday to 64 Sunday', 'terminal at Incheon, by airline'],
}, parseInternational(upstream, sampled.at(-1)));
