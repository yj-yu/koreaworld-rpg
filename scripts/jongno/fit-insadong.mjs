// The map gives Anyoung Insadong (tile 1_-2 #623) one block of 45.5 m over its whole outline. It is a podium of five storeys
// with a hotel tower on part of it. Lower the block here, the tower is in gen-insadong.mjs. Outline, number, shops and use stay.
// The far city takes its colour from scripts/recolor-hlod.mjs.
//   node scripts/jongno/fit-insadong.mjs --write | --check
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
import { lowerParcels } from '../lib/slab-site.mjs';

export const PODIUM = 20;
const KEY = '023d72566635d457b8d2ecf25d9490ca59f3644e1c54f9a0f554546646a4e63d';
export function fit() {
  const file = 'public/chunks/manifest.json', source = readFileSync(file, 'utf8'), manifest = JSON.parse(source), updates = new Map();
  const { pts } = decodeChunk(readFileSync('public/chunks/c_1_-2.bin')).buildings[623];
  const at = [0, 1].map(k => pts.filter((_, i) => i % 2 === k).reduce((s, v) => s + v, 0) / (pts.length / 2));
  lowerParcels({ tile: '1_-2', parcels: [{ index: 623, was: 45.5, key: KEY, h: PODIUM, at }] }, manifest, updates);
  updates.set('chunks/manifest.json', Buffer.from(JSON.stringify(manifest)));
  return [...updates].filter(([f, b]) => !b.equals(readFileSync('public/' + f)));
}
if (process.argv[1]?.endsWith('fit-insadong.mjs')) {
  const changed = fit();
  if (process.argv.includes('--write')) for (const [f, b] of changed) writeFileSync('public/' + f, b);
  else if (changed.length) { console.error('run node scripts/jongno/fit-insadong.mjs --write: ' + changed.map(c => c[0])); process.exitCode = 1; }
  console.log('Anyoung Insadong podium', PODIUM, 'm', changed.map(c => c[0]));
}
