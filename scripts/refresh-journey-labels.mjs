import fs from 'node:fs';
import { journeyLabels } from './city-discovery/labels.mjs';

// Refresh the journey prefix without decoding terrain or rereading thousands
// of unchanged bus stops. A full atlas bake calls the same label builder.
const root = new URL('../public/', import.meta.url);
const file = new URL('data/regional-names.json', root);
const atlas = JSON.parse(fs.readFileSync(file));
const { origin } = JSON.parse(fs.readFileSync(new URL('chunks/manifest.json', root)));
const labels = journeyLabels(origin);
const bus = atlas.names.filter(r => r[1] === 'bus');
if (!bus.length || !atlas.bus.length) throw new Error('Run bake-regional-atlas.mjs first');
atlas.names = labels.concat(bus);
const text = JSON.stringify(atlas);
if (process.argv.includes('--check')) {
  if (text !== fs.readFileSync(file, 'utf8')) throw new Error('Run node scripts/refresh-journey-labels.mjs');
} else fs.writeFileSync(file, text);
console.log(labels.length, 'journey labels,', bus.length, 'bus labels');
