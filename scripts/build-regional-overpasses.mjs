// Publish the small crossing list with the existing footway directory.
// No new request per cell. No HD map download is needed to update only
// the overpass list. The full footway bake also calls overpassDirectory.
import { readFileSync, writeFileSync } from 'node:fs';
import { select } from './lib/overpasses/select.mjs';
import { crossings } from '../public/structs/overpasses/directory.js';

const root = new URL('../', import.meta.url);
const input = new URL('data/roads/pedestrian-overpasses.json', root);
const output = new URL('public/data/regional-footways/index.json', root);

export function overpassDirectory() {
  const source = JSON.parse(readFileSync(input));
  if (source.source !== 'https://www.data.go.kr/data/15025444/standard.do' || source.points.length > source.rows) {
    throw Error('Expected the national pedestrian overpass standard');
  }
  const { counts, rows } = select(source.points, root);
  if (!crossings(rows)) throw Error('Invalid crossing rows');
  console.log('[overpasses]', source.rows, 'listed,', source.points.length, 'candidates', counts);
  return { pedestrianSource: source.source, overpasses: rows };
}

if (import.meta.main) {
  const old = readFileSync(output, 'utf8');
  const index = { ...JSON.parse(old), ...overpassDirectory() };
  const text = JSON.stringify(index) + '\n';
  if (process.argv.includes('--check')) {
    if (text !== old) throw Error('Regional overpass list is stale');
  } else writeFileSync(output, text);
}
