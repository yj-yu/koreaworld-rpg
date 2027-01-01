#!/usr/bin/env node
// Small roadside monuments and old houses outside Seoul -> public/data/country/relics.json, read by public/countryside/relics
//   Which there are and roughly where: names of the bus stops in public/korea/bs_*.json (national bus stops of the Korea Transportation Safety Authority, and
//   OpenStreetMap via Overture Maps where they have none, ODbL). What counts as a name of such a thing: scripts/relics/names.mjs.
//   Left out: whatever lies within 400 m of registered heritage or a landmark the game has already (scripts/relics/known.mjs).
//   ESTIMATED: that the thing stands where the stop is named after it, the exact ground (scripts/relics/choose.mjs), its size and its form.
//   The file holds plain words only: no names of persons.
// Usage: node scripts/bake-country-relics.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { linked } from './lib/country-stops/clusters.mjs';
import { koreaStops } from './lib/country-stops/stops.mjs';
import { clearGround } from './lib/country-stops/clear.mjs';
import { createTaken } from './lib/country-stops/taken.mjs';
import { createTaken as createDrawn } from './lib/grounds/pits/taken.mjs';
import { choose } from './relics/choose.mjs';
import { nearKnown } from './relics/known.mjs';
import { ABOUT, LINK, relicOf } from './relics/names.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/relics.json');
const cm = v => Math.round(v * 100) / 100;
const turn = a => Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) * 1e3) / 1e3;

/** Stops of one thing: [{ kind, word, stops }] */
export function groups(stops = koreaStops()) {
  const found = stops.map(s => ({ ...s, ...relicOf(s.name) })).filter(s => s.kind);
  return Object.entries(LINK).flatMap(([kind, link]) => linked(found.filter(s => s.kind === kind), link).map(own => ({ kind, word: own[0].word, stops: own })));
}

/** { relics, known, missed }: the places, and the names left out because of what stands there already or for want of ground */
export function bake(stops) {
  const taken = createTaken();
  const drawn = createDrawn();
  const [relics, known, missed] = [[], [], []];
  for (const { kind, word, stops: own } of groups(stops)) {
    const label = `${kind} ${own[0].name}`;
    if (own.some(s => nearKnown(s.x, s.z))) { known.push(label); continue; }
    const p = clearGround(q => choose(kind, own, q, (x, z) => !nearKnown(x, z)), taken.round(own[0].x, own[0].z, 1200), drawn);
    if (!p) { missed.push(label); continue; }
    relics.push({ kind, sign: word, x: cm(p.x), z: cm(p.z), yaw: turn(p.yaw), w: p.w, d: p.d });
    taken.add(p.x, p.z, Math.hypot(p.w, p.d) / 2 + 3);
  }
  return { relics, known, missed };
}

export const encode = relics => `{"src":"Names: national bus stops (Korea Transportation Safety Authority) and OpenStreetMap contributors via Overture Maps (ODbL). Exact ground, size and form: ESTIMATED, scripts/bake-country-relics.mjs","relics":[\n${relics.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { relics, known, missed } = bake();
  const text = encode(relics);
  const count = {};
  for (const r of relics) count[r.kind] = (count[r.kind] || 0) + 1;
  console.log(`[country-relics] ${relics.length} places ${JSON.stringify(count)}, ${known.length} near heritage or landmarks the game has, ${missed.length} without free ground, ${(text.length / 1024).toFixed(1)} KB`);
  if (process.argv.includes('--list')) {
    const other = [...new Set(koreaStops().filter(s => ABOUT.test(s.name) && !relicOf(s.name)).map(s => s.name))];
    console.log(`near known: ${known.join(' | ')}\nno ground: ${missed.join(' | ')}\nonly a name (${other.length}): ${other.join(' | ')}`);
  }
  if (process.argv.includes('--check')) process.exit(fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text ? 0 : 1);
  fs.writeFileSync(OUT, text);
}
