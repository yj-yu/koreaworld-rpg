// Run node scripts/bake-fishing-banks.mjs after updating regional-fishing.json.
// National fishing site standard data, data.go.kr 15021144 (2017-2020).
// Keep one copy of each metre location, no names or business information.
import { readFileSync, writeFileSync } from 'node:fs';
import { outdoorRows } from './regional-services/outdoors.mjs';
import { BANK_RADIUS } from '../public/journey/fish-core.js';

const read = file => readFileSync(file, 'utf8');
const source = new URL('../data/places/regional-fishing.json', import.meta.url);
const core = new URL('../public/journey/fish-core.js', import.meta.url);
const asset = new URL('../public/journey/fishing-banks.bin', import.meta.url);
const points = new Map();
for (const row of outdoorRows('fishery', JSON.parse(read(source)))) {
  const x = Math.round(row.x), z = Math.round(row.z);
  points.set(x + ',' + z, { x, z });
}
const sorted = [...points.values()].sort((a, b) => a.x - b.x || a.z - b.z);
const out = Buffer.alloc(8 + 8 * sorted.length);
out.write('FB01');
out.writeUInt32LE(sorted.length, 4);
const bits = new Uint8Array(80 * 108 / 6);
const cell = v => Math.floor(v / 4000) + 20;
for (const [n, { x, z }] of sorted.entries()) {
  out.writeInt32LE(x, 8 + 8 * n);
  out.writeInt32LE(z, 12 + 8 * n);
  // Include both sides of cell boundaries, also for negative coordinates.
  for (let i = cell(x - BANK_RADIUS); i <= cell(x + BANK_RADIUS); i++) {
    for (let j = cell(z - BANK_RADIUS); j <= cell(z + BANK_RADIUS); j++) {
      if (i < 0 || i >= 80 || j < 0 || j >= 108) throw Error('Extend fishing bank mask');
      const k = j * 80 + i;
      bits[Math.floor(k / 6)] |= 1 << (k % 6);
    }
  }
}
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const mask = Array.from(bits, b => alphabet[b]).join('');
const code = read(core), declaration = /^const BANK_MASK = '[A-Za-z0-9+/]*';/m;
if (!declaration.test(code)) throw Error('Missing fishing bank mask');
const next = code.replace(declaration, "const BANK_MASK = '" + mask + "';");
if (process.argv.includes('--check')) {
  if (next !== code || !out.equals(readFileSync(asset))) throw Error('Rebuild fishing banks');
} else {
  writeFileSync(core, next);
  writeFileSync(asset, out);
}
console.log(sorted.length, 'historical outdoor locations,', out.length, 'bytes on approach');
