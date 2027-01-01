#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { archStorefrontReasons, loadArchSigns, updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const chunkDir = path.join(root, 'public/chunks');
const dataDir = path.join(root, 'public/data');
const instDir = path.join(dataDir, 'arch-inst');
const catalogPath = path.join(dataDir, 'building-archetypes.json');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const { origin } = readJson(path.join(chunkDir, 'manifest.json'));
const signs = loadArchSigns(chunkDir, origin, readJson(path.join(dataDir, 'community.json')).signs);
const catalogText = fs.readFileSync(catalogPath, 'utf8');
const catalog = JSON.parse(catalogText);
const check = process.argv.includes('--check');
const header = 48, record = 28;
const counts = new Map(), removed = {};
let files = 0, records = 0, bytes = 0, changed = 0, stale = 0;
for (const name of fs.readdirSync(instDir).filter(name => /^-?\d+_-?\d+\.bin$/.test(name)).sort()) {
  const file = path.join(instDir, name), bin = fs.readFileSync(file);
  const n = bin.readUInt16LE(12);
  assert.equal(bin.toString('ascii', 0, 4), 'ARCH', name);
  assert.equal(bin.readUInt16LE(4), 2, name);
  assert.equal(bin.length, header + n * record, name);
  let reasons;
  if (n) {
    const raw = fs.readFileSync(path.join(chunkDir, 'c_' + name));
    if (createHash('sha256').update(raw).digest().equals(bin.subarray(16, 48))) {
      const chunk = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
      assert.equal(chunk.buildings.length, bin.readUInt16LE(14), name);
      reasons = archStorefrontReasons(chunk, signs);
    } else stale++; // The runtime rejects mismatched source hashes.
  }
  const keep = [];
  for (let o = header; o < bin.length; o += record) {
    const id = bin.readUInt16LE(o + 24), bi = bin.readUInt16LE(o + 26);
    const reason = reasons?.[bi];
    if (reason) removed[reason] = (removed[reason] ?? 0) + 1;
    else {
      keep.push(bin.subarray(o, o + record));
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  if (keep.length !== n) {
    changed++;
    if (!check) {
      const out = Buffer.concat([bin.subarray(0, header), ...keep]);
      out.writeUInt16LE(keep.length, 12);
      fs.writeFileSync(file, out); // Keep a valid ARCH header even if every record was excluded.
    }
  }
  files++; records += keep.length; bytes += header + keep.length * record;
}
updateArchStorefrontCoverage(catalog, counts, removed, records, files, bytes);
const text = JSON.stringify(catalog, null, 2) + '\n';
if (check) {
  assert.equal(changed, 0, 'Unfiltered storefront archives');
  assert.equal(catalogText.replaceAll('\r\n', '\n'), text, 'Stale storefront coverage');
} else if (catalogText.replaceAll('\r\n', '\n') !== text) fs.writeFileSync(catalogPath, text);
console.log(JSON.stringify({ changed, removed, stale, records, coverage: catalog.activation.combinedPercent, protected: catalog.storefrontProtection }));
