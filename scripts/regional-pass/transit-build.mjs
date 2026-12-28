// node scripts/regional-pass/transit-build.mjs [--check] [regional-transit directory]
// Input is the offline regional-transit pack snapshot, never a live API.
// Historical lines are used as game itineraries, not current passenger advice.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sources, verifyPack } from './transit-sources.mjs';
import { trips } from './transit-trips.mjs';
import { inspectLegs, project, landReader } from './heritage-geo.mjs';
import { decodeTransit } from '../../public/journey/regional-pass/transit-extra.js';

const target = new URL('../../public/data/regional-pass/transit-bus.json', import.meta.url);

export function checkpoints(pack, [tripId, slug, number, numberEn, selected], source, dry) {
  const matching = pack.routes.filter(route => route.id === tripId);
  const line = matching[0];
  if (matching.length !== 1 || line.name !== number || line.orderEstimated !== false ||
      !['rural', 'bus', 'village'].includes(line.kind)) {
    throw Error('Unverified bus line: ' + tripId);
  }
  const [south, north, west, east] = source.bounds;
  let previous = -1;
  const points = [];
  const stops = selected.map(([index, ko, en]) => {
    if (!Number.isInteger(index) || index <= previous) throw Error('Invalid sequence: ' + tripId);
    previous = index;
    const position = line.stops[index];
    const stop = pack.stops[position];
    if (!Number.isInteger(position) || !stop?.id || stop.name !== ko) {
      throw Error('Review stop: ' + tripId + ' #' + index + ' ' + ko);
    }
    const {lat, lon} = stop;
    if (lat < south || lat > north || lon < west || lon > east) {
      throw Error('Out of bounds: ' + tripId + ' ' + ko + ' ' + lat + ',' + lon);
    }
    points.push({name: ko, ...project(lat, lon)});
    return [ko, en, lat, lon];
  });
  const legs = inspectLegs(points, dry, 120);
  if (legs.some(leg => leg.length > 4200)) throw Error('Excessive checkpoint gap: ' + tripId);
  return [slug, number, numberEn, stops];
}

export function bake(directory) {
  const dry = landReader();
  const lines = [];
  const areas = {};
  for (const [city, source] of Object.entries(sources)) {
    const pack = JSON.parse(readFileSync(join(directory, source.file + '.json'), 'utf8'));
    verifyPack(pack, source);
    areas[city] = [source.area, source.areaEn, source.files.map(([id]) => id)];
    for (const trip of trips[city]) {
      lines.push(JSON.stringify([city, ...checkpoints(pack, trip, source, dry)]));
    }
  }
  const result = '{"v":1,"areas":' + JSON.stringify(areas) +
    ',"lines":[\n' + lines.join(',\n') + '\n]}\n';
  decodeTransit(JSON.parse(result));
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const directory = args.find(arg => arg !== '--check') || 'public/data/regional-transit';
  const result = bake(directory);
  if (args.includes('--check')) {
    if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== result) throw Error('Stale bus pack');
  } else {
    writeFileSync(target, result);
  }
  console.log('Verified ' + JSON.parse(result).lines.length + ' directional bus courses');
}
