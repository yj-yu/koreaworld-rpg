#!/usr/bin/env node
// Reapply ARCH-1b style after rebuilding the source chunks and ARCH instance files.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BFLAG_FILL, CHUNK_VERSION, HLOD_FLAG_YAW, decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { minAreaRect } from '../src/footprint-metrics.js';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file));
const json = file => JSON.parse(read(file));
const buffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const sha256 = bytes => createHash('sha256').update(bytes).digest();
const check = process.argv.includes('--check');
assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Usage: node scripts/style-hlod.mjs [--check]');

const manifest = json('chunks/manifest.json');
const catalog = json('data/building-archetypes.json');
const archive = json('data/arch-map/index.json');
const assignments = read('data/arch-map/assignments.bin');
assert.equal(sha256(assignments).toString('hex'), archive.sha256);
const roofs = {
  flat: [166, 166, 162],
  gable: [111, 87, 74],
  rooftopPenthouse: [153, 153, 150],
};
const styles = new Map(catalog.archetypes.filter(archetype => archetype.status !== 'proposed').map(archetype => {
  const { roofType, facadePaletteSrgb } = archetype.style;
  const swatch = facadePaletteSrgb[0];
  assert.ok(/^#[a-f\d]{6}$/i.test(swatch) && roofs[roofType], `Invalid style for archetype ${archetype.id}`);
  const model = read(`models/arch/${archetype.id}.glb`);
  assert.equal(model.toString('ascii', 0, 4), 'glTF');
  assert.equal(model.readUInt32LE(16), 0x4e4f534a, 'Expected GLB JSON chunk');
  const { nodes } = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)));
  const roof = nodes.find(node => node.name === 'roof');
  assert.ok(roof?.translation?.[1] === 1 && roof.extras?.scaleY === false &&
    Number.isFinite(roof.extras.roofH) && roof.extras.roofH >= 0, `Invalid roof contract for ${archetype.id}`);
  return [archetype.id, { kind: archetype.kind, compound: archetype.modelSpec?.body === 'compound',
    residual: archetype.status === 'ready' && archetype.activatedAdditional > 0,
    facade: Buffer.from(swatch.slice(1), 'hex'), roof: roofs[roofType], height: roof.extras.roofH }];
}));

const source = read(manifest.hlod.file);
const headerBytes = 12, stride = 24;
assert.equal(source.readUInt16LE(4), CHUNK_VERSION);
const count = source.readUInt32LE(8);
assert.equal(source.length, headerBytes + stride * count);
assert.equal(count, manifest.hlod.blocks);
assert.equal(source.length, manifest.hlod.bytes);
const hasYaw = Boolean(source.readUInt16LE(6) & HLOD_FLAG_YAW);
const blocks = decodeHLOD(buffer(source));
const grid = new Map(), cell = (x, z) => `${x},${z}`;
for (const [i, block] of blocks.entries()) {
  const key = cell(Math.floor(block.cx), Math.floor(block.cz));
  let entries = grid.get(key);
  if (!entries) grid.set(key, entries = []);
  entries.push(i);
}

function candidates(chunk, bytes, file) {
  const data = read(`data/arch-inst/${chunk.tx}_${chunk.tz}.bin`);
  const sourceHash = sha256(bytes);
  const index = archive.chunks[file];
  assert.ok(index?.chunkSha256 === sourceHash.toString('hex') && index.count === chunk.buildings.length, `Stale archetype index: ${file}`);
  assert.ok(data.toString('ascii', 0, 4) === 'ARCH' && data.readUInt16LE(4) === 2 &&
    data.readUInt16LE(6) === 48 && data.readInt16LE(8) === chunk.tx && data.readInt16LE(10) === chunk.tz &&
    data.readUInt16LE(14) === chunk.buildings.length && data.subarray(16, 48).equals(sourceHash), `Stale instance file: ${file}`);
  assert.equal(data.length, 48 + 28 * data.readUInt16LE(12), file);
  const ids = new Uint8Array(chunk.buildings.length);
  let previous = -1;
  for (let offset = 48; offset < data.length; offset += 28) {
    const id = data.readUInt16LE(offset + 24), i = data.readUInt16LE(offset + 26);
    const style = styles.get(id), primary = assignments[index.offset + i];
    assert.ok(i > previous && i < ids.length && style &&
      (style.compound ? styles.get(primary)?.kind === chunk.buildings[i].k : style.kind === chunk.buildings[i].k) &&
      (primary === id || (style.residual && (style.compound || styles.get(primary)?.kind === style.kind))), `Invalid instance record: ${file}:${i}`);
    ids[i] = id;
    previous = i;
  }
  return ids;
}

const clampSide = n => Math.max(4, Math.min(120, n));
const toLinear = n => {
  const x = n / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const toSrgbByte = x => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
function styledColor(style, block, top) {
  // Approximate the roof's contribution in the single-color HLOD material.
  const area = block.w * block.d;
  const weight = Math.min(0.25, area / (area + (block.w + block.d) * top));
  return Array.from(style.facade, (wall, i) =>
    toSrgbByte(toLinear(wall) * (1 - weight) + toLinear(style.roof[i]) * weight));
}
const matches = new Array(count);
const ambiguous = new Set();
for (const { file } of Object.values(manifest.chunks)) {
  const bytes = read(`chunks/${file}`);
  const chunk = decodeChunk(buffer(bytes));
  const ids = candidates(chunk, bytes, file);
  for (const [index, building] of chunk.buildings.entries()) {
    if (building.h < 10 || building.pts.length < 6 || (building.flags & BFLAG_FILL)) continue;
    let x = 0, z = 0;
    for (let k = 0; k < building.pts.length; k += 2) {
      x += building.pts[k]; z += building.pts[k + 1];
    }
    x /= building.pts.length / 2; z /= building.pts.length / 2;
    let sides;
    const style = styles.get(ids[index]);
    for (let gx = Math.floor(x - 1); gx <= Math.floor(x + 1); gx++) {
      for (let gz = Math.floor(z - 1); gz <= Math.floor(z + 1); gz++) {
        for (const i of grid.get(cell(gx, gz)) || []) {
          const b = blocks[i];
          if (b.kind !== building.k || Math.hypot(b.cx - x, b.cz - z) >= 1) continue;
          const top = Math.fround(building.h + (style?.height ?? 0));
          if (Math.abs(b.h - building.h) > 0.11) {
            // Accept a previously styled height only with its matching color signature.
            if (!style || Math.abs(b.h - top) > 0.001) continue;
            const [r, g, blue] = styledColor(style, b, top);
            if (b.r !== r || b.g !== g || b.b !== blue) continue;
          }
          if (hasYaw) {
            if (!sides) {
              const rect = minAreaRect(building.pts);
              sides = [clampSide(Math.max(rect.w, rect.d)), clampSide(Math.min(rect.w, rect.d))];
            }
            if (Math.abs(Math.max(b.w, b.d) - sides[0]) > 0.6 ||
                Math.abs(Math.min(b.w, b.d) - sides[1]) > 0.6) continue;
          }
          if (matches[i]) ambiguous.add(i);
          else matches[i] = { style, top };
        }
      }
    }
  }
}

const output = Buffer.from(source);
const colorBins = { '0': 0, '(0,25]': 0, '(25,50]': 0, '(50,75]': 0, '(75,+inf)': 0 };
let styled = 0, heightChanged = 0, heightSum = 0, heightMax = 0;
const meanRgbDelta = [0, 0, 0];
for (const [i, original] of blocks.entries()) {
  const match = matches[i];
  if (!match?.style || ambiguous.has(i)) { colorBins['0']++; continue; }
  styled++;
  const { style, top } = match;
  const offset = headerBytes + i * stride;
  const previous = [original.r, original.g, original.b];
  const delta = [];
  for (const [channel, next] of styledColor(style, original, top).entries()) {
    output[offset + 20 + channel] = next;
    delta.push(next - previous[channel]);
    meanRgbDelta[channel] += delta[channel];
  }
  const distance = Math.hypot(...delta);
  colorBins[distance === 0 ? '0' : distance <= 25 ? '(0,25]' : distance <= 50 ? '(25,50]' :
    distance <= 75 ? '(50,75]' : '(75,+inf)']++;
  output.writeFloatLE(top, offset + 16);
  const added = top - original.h;
  if (added !== 0) {
    heightChanged++;
    heightSum += added;
    heightMax = Math.max(heightMax, added);
  }
}
assert.ok(styled > 0, 'No HLOD boxes matched safety-approved instances');
assert.ok(output.subarray(0, headerBytes).equals(source.subarray(0, headerBytes)));
for (let i = headerBytes; i < output.length; i += stride) {
  assert.ok(output.subarray(i, i + 16).equals(source.subarray(i, i + 16)) && output[i + 23] === source[i + 23]);
}
const stats = {
  blocks: count, uniqueSourceMatches: matches.filter(Boolean).length - ambiguous.size,
  ambiguous: ambiguous.size, styled, colorBins, meanRgbDelta: meanRgbDelta.map(n => +(n / styled).toFixed(2)),
  heightChanged, meanHeightDeltaM: heightChanged ? +(heightSum / heightChanged).toFixed(2) : 0,
  maxHeightDeltaM: +heightMax.toFixed(2),
};
console.log(JSON.stringify(stats, null, 2));
if (check) assert.ok(output.equals(source), 'HLOD styling is stale');
else if (!output.equals(source)) fs.writeFileSync(path.join(root, manifest.hlod.file), output);
