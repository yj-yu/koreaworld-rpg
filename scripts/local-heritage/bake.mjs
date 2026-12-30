import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = join(root, 'public/data/local-heritage');
const snapshot = JSON.parse(readFileSync(join(root, 'data/places/local-heritage.json'), 'utf8'));
const check = process.argv.includes('--check');
const outputs = new Map();
const index = [];
const encode = groups => JSON.stringify({ v: 1, groups }) + '\n';
const budget = 24 * 1024;

function emit(groups) {
  const text = encode(groups);
  if (Buffer.byteLength(text) > budget) throw new Error('District exceeds mobile budget');
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 16);
  outputs.set(hash + '.json', text);
  for (const [name, rows] of Object.entries(groups)) index.push([name, hash, rows.length]);
}

if (snapshot.version !== 1) throw new Error('Unexpected registry version');
let pack = {};
for (const [name, rows] of Object.entries(snapshot.groups)) {
  if (Object.keys(pack).length && Buffer.byteLength(encode({ ...pack, [name]: rows })) > budget) {
    emit(pack);
    pack = {};
  }
  pack[name] = rows;
}
if (Object.keys(pack).length) emit(pack);
if (!index.length) throw new Error('Empty register');
outputs.set('index.json', JSON.stringify({ v: 1, index }) + '\n');
if (!check) mkdirSync(dir, { recursive: true });
for (const [file, text] of outputs) {
  const path = join(dir, file);
  if (!check) writeFileSync(path, text);
  else if (readFileSync(path, 'utf8') !== text) throw new Error('Rebuild ' + file);
}
for (const file of readdirSync(dir)) {
  if (!outputs.has(file)) throw new Error('Stale local heritage asset ' + file);
}
console.log(index.length, 'districts in', outputs.size - 1, 'packs');
