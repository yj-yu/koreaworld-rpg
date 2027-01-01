#!/usr/bin/env node
// Signals outside Seoul before and after the survey, city by city: how many stand where the survey has a lamp for cars (right), how many
// on surveyed ground without one (wrong), how many where nobody surveyed (unknown), and how many surveyed signals the game lacks (missing).
// --seoul: the same reading of the survey over the Seoul map, held against the 8,445 known signals there. It tells how far "no lamp" can
// be trusted. Nothing of it goes into the game.
// Use: node scripts/audit-regional-signals.mjs [--root=survey-3d] [--seoul] [city ...]
import { readFileSync } from 'node:fs';
import { PLACES, regionalCity } from '../tests/helpers/regional-city.mjs';
import { CELL } from '../public/traffic-ext/signal-survey/codec.js';
import { parseSeoulSignals } from '../public/traffic-ext/regional.js';
import { surveyReader } from './lib/regional-decks/survey-links.mjs';
import { score, surveyTruth } from './lib/regional-signals/audit.mjs';
import { surveySignals } from './lib/regional-signals/survey.mjs';

const args = process.argv.slice(2), root = args.find(a => a.startsWith('--root='))?.slice(7), reader = surveyReader({ root }), R = 1000;
const names = args.filter(a => !a.startsWith('--'));
if (args.includes('--seoul')) seoul(); else await cities(names.length ? names : Object.keys(PLACES));

async function cities(list) {
  const rows = new Map();
  for (const survey of [false, true]) {
    const city = await regionalCity({ survey });
    for (const name of list) {
      const [x, z] = city.place(name), box = [x - R - 400, z - R - 400, x + R + 400, z + R + 400], row = rows.get(name) || rows.set(name, {}).get(name);
      row.truth ||= surveyTruth(reader, box);
      row.surveyed ||= surveySignals(reader, () => true, b => b[2] > box[0] && b[0] < box[2] && b[3] > box[1] && b[1] < box[3]).junctions;
      await city.go(name);
      row[survey ? 'after' : 'before'] = score(city.lights(), row.surveyed, row.truth, [x, z], R);
    }
    city.close();
  }
  const show = s => `${s.right} right, ${s.wrong} wrong, ${s.unknown} unknown, ${s.missing} of ${s.surveyed} missing`, sum = { before: [0, 0, 0, 0], after: [0, 0, 0, 0] };
  for (const [name, row] of rows) {
    console.log(`${name}: before ${show(row.before)}. after ${show(row.after)}${row.after.gaps.length ? ' at ' + row.after.gaps.map(j => `${j.x.toFixed(0)},${j.z.toFixed(0)}`).join(' ') : ''}`);
    for (const k of ['before', 'after']) [row[k].right, row[k].wrong, row[k].unknown, row[k].missing].forEach((v, i) => { sum[k][i] += v; });
  }
  for (const k of ['before', 'after']) console.log(`${k}: ${sum[k][0]} right, ${sum[k][1]} wrong, ${sum[k][2]} unknown, ${sum[k][3]} missing`);
}

function seoul() {
  const { chunks } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
  const inside = (x, z) => !!chunks[`${Math.floor(x / 500)},${Math.floor(z / 500)}`], box = [-3e4, -3e4, 3e4, 3e4];
  const b = readFileSync(new URL('../public/data/seoul-signals.bin', import.meta.url)), known = parseSeoulSignals(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const { junctions, empty } = surveySignals(reader, inside, m => m[2] > box[0] && m[0] < box[2] && m[3] > box[1] && m[1] < box[3]), truth = surveyTruth(reader, box);
  const bare = new Set(empty.map(c => c.join())), full = junctions.filter(j => !j.flash);
  let on = 0, denied = 0, lit = 0;
  for (let i = 0; i < known.count; i++) {
    const x = known.xs[i], z = known.zs[i];
    if (!truth.lane(x, z)) continue;
    on++; if (bare.has(Math.floor(x / CELL) + ',' + Math.floor(z / CELL))) denied++; else if (truth.lamp(x, z)) lit++;
  }
  const d = full.map(j => { let m = Infinity; for (let i = 0; i < known.count; i++) m = Math.min(m, Math.hypot(known.xs[i] - j.x, known.zs[i] - j.z)); return m; }).sort((p, q) => p - q);
  console.log(`Seoul: ${known.count} known signals, ${on} on surveyed ground: ${lit} with a lamp, ${denied} on ground read as lamp-free (${(denied / on * 100).toFixed(1)} %)`);
  console.log(`${full.length} surveyed signals, nearest known one: median ${d[d.length >> 1].toFixed(0)} m, within 45 m ${(d.filter(v => v < 45).length / d.length * 100).toFixed(0)} %`);
}
