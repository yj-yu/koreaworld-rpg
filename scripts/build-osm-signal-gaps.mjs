// 서울시 교차로 자료에 빠진 신호를 Overture의 OpenStreetMap 점으로 보완한다.
// Overture Maps Foundation, OpenStreetMap contributors, ODbL.
// Run with --xlsx <path> to rebuild both sources in memory before publishing.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { buildCity, buildRoadGrid, normPi } from './build-seoul-signals.mjs';
import { laneSurvey } from './lib/approach-links.mjs';
import { DEFAULT_BIN, citySignals, encodeSignals, publishSignals, signalByte } from './lib/seoul-signals.mjs';

const cell = x => Math.floor(x / 60);
const key = (i,j) => i + ',' + j;
function put(grid, k, item) {
  if (!grid.has(k)) grid.set(k, new Set());
  grid.get(k).add(item);
}

function* nearby(grid, x, z) {
  const i = cell(x), j = cell(z);
  for (let a = i-1; a <= i+1; a++) for (let b = j-1; b <= j+1; b++) {
    const entries = grid.get(key(a,b));
    if (entries) yield* entries;
  }
}

// Retain source order. When a point fits two moving centroids the first
// eligible cluster wins, even if it moved across a grid line.
export function clusterGaps(points, city) {
  const fixed = new Map(), moving = new Map(), clusters = [];
  for (const r of city) put(fixed, key(cell(r.x),cell(r.z)), r);
  next: for (const { x, z, sig } of points) {
    for (const r of nearby(fixed,x,z)) if (Math.hypot(r.x-x, r.z-z) < 60) continue next;
    let first;
    for (const c of nearby(moving,x,z)) {
      if ((!first || c.i < first.i) && Math.hypot(c.sx/c.n-x, c.sz/c.n-z) < 40) first = c;
    }
    if (first) {
      first.sx += x;
      first.sz += z;
      first.n++;
      first.sig += sig;
    } else {
      first = { sx: x, sz: z, sig, n: 1, i: clusters.length };
      clusters.push(first);
    }
    const k = key(cell(first.sx/first.n),cell(first.sz/first.n));
    if (first.key !== k) {
      if (first.key) moving.get(first.key).delete(first);
      put(moving, k, first);
      first.key = k;
    }
  }
  return clusters.map(c => ({ x: c.sx/c.n, z: c.sz/c.n, sig: c.sig }));
}

function positions(source, origin, limit) {
  if (!Array.isArray(source.rows) || !source.rows.length ||
      source.cols?.join(',') !== 'isSignalNode,lat,lon') throw Error('Invalid Overture signal table');
  const { lat, lon, kx, kz } = origin;
  const points = [];
  for (const row of source.rows) {
    if (!Array.isArray(row) || row.length !== 3 || !row.every(Number.isFinite) ||
        ![0, 1].includes(row[0]) || Math.abs(row[1]) > 90 || Math.abs(row[2]) > 180)
      throw Error('Invalid Overture signal row');
    const x = (row[2]-lon)*kx, z = (lat-row[1])*kz;
    if (Math.abs(x) <= limit && Math.abs(z) <= limit) points.push({ x, z, sig: row[0] });
  }
  if (!points.length) throw Error('No Overture signals in range');
  return points;
}

export function fillGaps(input, source, manifest, survey) {
  const { records, stepMm } = citySignals(input);
  const points = positions(source, manifest.origin, 32767 * (stepMm / 1000) - 50);
  const clusters = clusterGaps(points, records);
  if (!clusters.length) throw Error('No OSM gaps found. Check both input sources.');
  const road = buildRoadGrid(manifest.mapRoads);
  const extra = clusters.map(({ x, z, sig }) => {
    const r = road(x,z);
    // OSM supplies a position. The arrow, four-way flag and span are estimates.
    const major = sig >= 3 || (sig >= 2 && r?.w >= 14) || (sig >= 1 && road.crossing(x,z));
    const span = Math.max(8, Math.min(36, r ? r.w * 0.55 + 4 : 10));
    const flags = 8 | (major ? 5 : 0) | (Math.round((span - 6) / 2) << 4);
    const yawByte = signalByte(survey, x, z, normPi(r?.ang ?? 0), manifest.oneWayLinks);
    return { x, z, flags, yawByte };
  });
  extra.sort((a,b) => Math.floor(a.x / 500) - Math.floor(b.x / 500) ||
    Math.floor(a.z / 500) - Math.floor(b.z / 500) || a.x - b.x);
  return encodeSignals(records.concat(extra), stepMm, records.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    xlsx: { type: 'string' }, input: { type: 'string' }, check: { type: 'boolean' },
    source: { type: 'string', default: 'raw/overture/signals.json' },
    out: { type: 'string', default: DEFAULT_BIN },
  } });
  if (values.xlsx && values.input) throw Error('Choose either --xlsx or --input');
  const survey = laneSurvey({ withStops: true });
  const city = values.xlsx ? buildCity(values.xlsx, survey) : fs.readFileSync(values.input ?? DEFAULT_BIN);
  const source = JSON.parse(fs.readFileSync(values.source, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8'));
  const buf = fillGaps(city, source, manifest, survey);
  publishSignals(values.out, buf, values.check);
  const n = buf.readUInt32LE(8), m = buf.readUInt32LE(12);
  console.log(`[osm-signal-gaps] ${values.check ? 'Checked' : 'Wrote'} ${values.out} (${m} city + ${n-m} OSM, ` +
    `${source.rows.length} Overture points, ${gzipSync(buf, {level:9}).length} bytes gzip)`);
}
