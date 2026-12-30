#!/usr/bin/env node
/**
 * respan-han-rails.mjs: lay the tracks on the shared road and rail bridges along the current deck line.
 *
 * public/data/han-river.json holds tracks that were computed from the bends in src/han-geo.js. Changing a bend moves the
 * deck at once, but the tracks only move when they are computed again. scripts/build-han-bridges.mjs does that too, and
 * also refits every landing to today's ground. This step touches the tracks and their supports only.
 * Usage: node scripts/respan-han-rails.mjs [--dry-run] [--check] [--out=DIR]
 */
import fs from 'node:fs';
import path from 'node:path';
import { bends, offsetAt } from '../src/han-geo.js';
import { surveyed } from '../src/han-survey.js';
import { spans } from '../public/props-ext/han-tracks.js';
import { hangangSupports } from './lib/hangang-rail.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), FILE = 'public/data/han-river.json', argv = process.argv.slice(2);
const OUT = argv.find(a => a.startsWith('--out='))?.slice(6);
const copy = OUT && path.join(path.resolve(OUT), FILE);
const text = fs.readFileSync(copy && fs.existsSync(copy) ? copy : path.join(ROOT, FILE), 'utf8'), data = JSON.parse(text);
const count = r => Object.values(r).flat().reduce((n, line) => n + line.length, 0), was = count(data.rail);
data.rail = spans(data.packed, bends, offsetAt, surveyed);
data.hangang = hangangSupports(data.packed, data.rail);
const next = JSON.stringify(data) + '\n', stale = next !== text;
console.log(`[respan-han-rails] track points ${was} -> ${count(data.rail)}, ${stale ? 'changed' : 'up to date'}`);
if (argv.includes('--check')) process.exit(stale ? 1 : 0);
if (stale && !argv.includes('--dry-run')) {
  const to = copy || path.join(ROOT, FILE);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, next);
}
