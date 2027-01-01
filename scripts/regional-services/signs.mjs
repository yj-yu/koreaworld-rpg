// Offline only. Read the same SKRB slots as src/korea-stream.js, one 16 km
// tile at a time. The labels are mapped signs, not verified entrances.
import { readFileSync, readdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { O, korea } from '../lib/korea-cells.mjs';

const tiles = new URL('../../public/korea/', import.meta.url);
const slotCount = 32 * 32;
const headerSize = 4 + (slotCount + 1) * 4;

export function* decodeSigns(tile, gx, gz) {
  if (tile.length < headerSize || tile.readUInt32LE(0) !== 0x42524b53 ||
      tile.readUInt32LE(4) !== headerSize || tile.readUInt32LE(headerSize - 4) !== tile.length) {
    throw new Error(`Invalid SKRB header at ${gx},${gz}`);
  }
  for (let slot = 0; slot < slotCount; slot++) {
    let at = tile.readUInt32LE(4 + slot * 4);
    const end = tile.readUInt32LE(8 + slot * 4);
    if (at === end) continue;
    const check = size => {
      if (at + size > end || end > tile.length) {
        throw new Error(`Invalid SKRB record at ${gx},${gz} slot ${slot}`);
      }
    };
    check(2);
    const count = tile.readUInt16LE(at);
    at += 2;
    for (let i = 0; i < count; i++) {
      check(4);
      const vertices = tile[at] & 15;
      at += 4 + (vertices ? vertices * 4 : 6);
    }
    if (at === end) continue;
    check(1);
    const signs = tile[at++];
    const tx = gx * 32 + (slot & 31);
    const tz = gz * 32 + (slot >> 5);
    for (let i = 0; i < signs; i++) {
      check(6);
      const length = tile[at + 5];
      check(6 + length);
      const x = tx * 500 - 250 + tile.readUInt16LE(at) / 64;
      const z = tz * 500 - 250 + tile.readUInt16LE(at + 2) / 64;
      const name = tile.toString('utf8', at + 6, at + 6 + length).trim();
      const category = tile[at + 4];
      at += 6 + length;
      if (name && !name.includes('\ufffd')) yield { name, x, z, category };
    }
  }
}

export function* regionalSigns() {
  const manifest = new URL('../chunks/manifest.json', tiles);
  const { chunks } = JSON.parse(readFileSync(manifest, 'utf8'));
  for (const file of readdirSync(tiles).sort()) {
    const match = /^m_(-?\d+)_(-?\d+)\.bin$/.exec(file);
    if (!match) continue;
    const tile = inflateRawSync(readFileSync(new URL(file, tiles)));
    const gx = Number(match[1]), gz = Number(match[2]);
    for (const sign of decodeSigns(tile, gx, gz)) {
      const { x, z } = sign;
      if (!korea(O.lon + x / O.kx, O.lat - z / O.kz)) continue;
      const tx = Math.floor(x / 500), tz = Math.floor(z / 500);
      const cell = tx + ',' + tz;
      if (!Object.hasOwn(chunks, cell)) yield sign;
    }
  }
}
