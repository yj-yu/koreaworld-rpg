// node scripts/regional-pass/heritage-build.mjs [--check]
// Works from the repository's public registers and precomputed land-cover
// tiles. Nothing is downloaded. Pack output intentionally excludes source
// identifiers and owner details. The route selections retain source IDs.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { selections as towns } from './heritage-towns.mjs';
import { selections as coast } from './heritage-coast.mjs';
import { selections as east } from './heritage-history.mjs';
import { selections as west } from './heritage-history-west.mjs';
import { selections as landscape } from './heritage-trails.mjs';
import { areaEnglish, loadSources, resolveStop, title } from './heritage-register.mjs';
import { inspectLegs, landReader, project } from './heritage-geo.mjs';
import { reach } from '../../public/journey/regional-pass/progress.js';
import { routes as originalTrails } from '../../public/journey/regional-pass/trails.js';
import { routes as originalTours } from '../../public/journey/regional-pass/tourism.js';
import { readPack } from '../../public/journey/regional-pass/heritage-pack.js';

const categories = { tourism: [...east, ...west, ...towns], trails: [...landscape, ...coast] };
const compare = (a, b) => a === b ? 0 : a < b ? -1 : 1;

// Reject both duplicate source rows and two labels on the same map target.
// Old journeys keep priority over new selections, even across categories.
function registry() {
  const ids = new Set();
  const references = new Set();
  const positions = [];
  const names = new Set();
  for (const entry of [...originalTrails, ...originalTours]) {
    ids.add(entry.id);
    for (const [name, , lat, lon] of entry.stops) {
      positions.push({ name, ...project(lat, lon) });
    }
  }
  return {
    route(id) {
      if (ids.has(id)) throw Error('Duplicate route ' + id);
      ids.add(id);
    },
    point(area, p) {
      if (references.has(p.ref)) throw Error('Repeated heritage reference ' + p.ref);
      references.add(p.ref);
      const label = area + '/' + p.name.replace(/\s/g, '');
      if (names.has(label)) throw Error('Duplicate label ' + label);
      names.add(label);
      const near = positions.find(q => Math.hypot(q.x - p.x, q.z - p.z) <= 2 * reach);
      if (near) throw Error('Overlapping visits: ' + p.name + ' / ' + near.name);
      positions.push(p);
    },
  };
}

export function compile(sources = loadSources(), dry = landReader(), input = categories) {
  const seen = registry();
  const files = new Map();
  const measures = [];
  const errors = [];
  for (const [category, records] of Object.entries(input)) {
    const rows = [];
    const ordered = records.slice().sort((a, b) => compare(a.area, b.area) || compare(a.id, b.id));
    for (const r of ordered) {
      try {
        const key = 'heritage-' + category + '-' + r.id;
        seen.route(key);
        const points = r.stops.map(stop => resolveStop(sources, r.area, stop));
        const legs = inspectLegs(points, dry, reach);
        for (const p of points) seen.point(r.area, p);
        const stops = points.map(p => [p.name, p.en, p.lat, p.lon]);
        rows.push([r.id, r.area, areaEnglish(r.area, r.city), title(r.theme), title(r.themeEn, true), stops]);
        measures.push({ key, area: r.area, legs });
      } catch (error) {
        errors.push(r.area + ': ' + error.message);
      }
    }
    if (!rows.length || errors.length) continue;
    const doc = { version: 1, category, rows };
    const result = readPack(doc, category);
    assert.equal(result.length, rows.length);
    const text = JSON.stringify(doc) + '\n';
    const compressed = gzipSync(text).length;
    assert.ok(compressed <= 8192, category + ' pack is too large for the journey menu');
    files.set(category, { text, compressed, routes: result.length });
  }
  if (errors.length) throw Error(errors.join('\n'));
  return { files, measures };
}

export function build(check) {
  const output = new URL('../../public/data/regional-pass/', import.meta.url);
  const { files, measures } = compile();
  if (!check) mkdirSync(output, { recursive: true });
  for (const [category, { text, compressed, routes }] of files) {
    const target = new URL('heritage-' + category + '.json', output);
    if (check) {
      const actual = readFileSync(target, 'utf8').replaceAll('\r\n', '\n');
      if (actual !== text) throw Error('Stale pack. Run node scripts/regional-pass/heritage-build.mjs');
    } else {
      writeFileSync(target, text);
    }
    console.log(category, routes, 'journeys,', compressed, 'gzip bytes');
  }
  const legs = measures.flatMap(m => m.legs);
  const farthest = Math.round(Math.max(...legs.map(l => l.length)));
  const water = Math.round(Math.max(...legs.map(l => l.water)));
  console.log(new Set(measures.map(m => m.area)).size, 'municipalities, longest leg', farthest,
    'm, longest water sample along a chord', water, 'm');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--check')) {
    throw Error('Usage: node scripts/regional-pass/heritage-build.mjs [--check]');
  }
  build(args.includes('--check'));
}
