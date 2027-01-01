// Keep canonical, editable SKSG files and their URLs for existing clients.
// A deployment also ships sparse SKSP rasters from the page's own host.
// See public/app-ext/campus-ground.js for the corresponding 10 m grid reader.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { packedSchoolRaster, copySchoolGround } from '../../public/app-ext/campus-ground.js';

const cells = 1600 * 1600;
const maskBytes = cells / 64 / 8;

export function encodeSchoolGround(source) {
  const raw = inflateRawSync(source, { maxOutputLength: cells + 8 });
  if (raw.length !== cells + 8 || raw.readUInt32LE() !== 0x47534b53 ||
      raw.readUInt16LE(4) !== 1600 || raw.readUInt16LE(6) !== 10) throw Error('Invalid SKSG raster');
  const encoded = Buffer.alloc(8 + maskBytes + cells);
  raw.copy(encoded, 0, 0, 8);
  encoded.write('SKSP');
  const words = new Uint32Array(raw.buffer, raw.byteOffset + 8, cells / 4);
  let end = 8 + maskBytes;
  for (let i = 0; i < words.length; i += 16) {
    let j = i;
    while (j < i + 16 && !words[j]) j++;
    if (j === i + 16) continue;
    const block = i / 16;
    encoded[8 + (block >>> 3)] |= 1 << (block & 7);
    raw.copy(encoded, end, 8 + i * 4, 8 + i * 4 + 64);
    end += 64;
  }
  const packed = encoded.subarray(0, end);
  // Check every source cell through the actual game reader before publication.
  const decoded = Buffer.alloc(cells);
  copySchoolGround(packedSchoolRaster(packed), 0, 0, decoded, 1600);
  if (!decoded.equals(raw.subarray(8))) throw Error('School raster round-trip mismatch');
  return deflateRawSync(packed, { level: 9 });
}

export function packSchoolGround(dist, source = join(import.meta.dirname, '..', '..', 'public')) {
  const page = join(dist, 'index.html'), atlas = join(dist, 'data', 'korea-atlas.json');
  if (!existsSync(page) || !existsSync(atlas)) return;
  const { sgTiles } = JSON.parse(readFileSync(atlas, 'utf8'));
  if (!sgTiles?.length) return;
  if (sgTiles.length % 2 || !sgTiles.every(Number.isSafeInteger)) throw Error('Invalid sgTiles');
  // Read public, not dist: SPLIT_R2_ASSETS removes dist/korea before this step.
  const files = new Map(), hash = createHash('sha256');
  let before = 0, after = 0;
  for (let i = 0; i < sgTiles.length; i += 2) {
    const key = sgTiles[i] + '_' + sgTiles[i + 1];
    const sourceBytes = readFileSync(join(source, 'korea', 'sg_' + key + '.bin'));
    const bytes = encodeSchoolGround(sourceBytes);
    hash.update(key + ':' + bytes.length + ':').update(bytes);
    files.set(key, bytes);
    before += sourceBytes.length;
    after += bytes.length;
  }
  const version = hash.digest('hex').slice(0, 12);
  const html = readFileSync(page, 'utf8').replace(/ data-sg="[a-f0-9]{12}"/, '');
  if (!/<html\b/.test(html)) throw Error('Missing game page root');
  const dir = join(dist, 'korea');
  mkdirSync(dir, { recursive: true });
  for (const [key, bytes] of files) writeFileSync(join(dir, 'sp' + version + '_' + key + '.bin'), bytes);
  writeFileSync(page, html.replace(/<html\b/, '<html data-sg="' + version + '"'));
  return { version, tiles: files.size, before, after };
}
