// Merge only existing 16 km packs. Keep the current XWRK offsets, header,
// road widths and directions for all records from the OSM bake.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { crossingIndex, XW_TABLE_BYTES } from '../../../src/crossing-data.js';
import { encodeCrossingMacros } from '../korea-crossings.mjs';

export const reviewFile = new URL('../../../data/roads/municipal-crossings.json', import.meta.url);
export const fingerprint = raw => createHash('sha256').update(raw).digest('hex');

export function overlay(raw, additions, remove = false) {
  const a = crossingIndex(raw), b = crossingIndex(additions);
  const header = Buffer.from(raw.subarray(0, XW_TABLE_BYTES));
  const body = [header];
  let at = XW_TABLE_BYTES;
  for (let k = 4; k < XW_TABLE_BYTES - 4; k += 4) {
    const p = a.getUint32(k, true), q = a.getUint32(k + 4, true);
    const r = b.getUint32(k, true), s = b.getUint32(k + 4, true);
    if (r === s) {
      if (p !== q) body.push(raw.subarray(p, q));
      at += q - p;
    } else {
      const n = p === q ? 0 : a.getUint16(p, true), m = b.getUint16(r, true);
      const records = raw.subarray(p + 2, q);
      const extra = additions.subarray(r + 2, s);
      if (remove && (n < m || !records.subarray(-extra.length).equals(extra))) {
        throw Error('Changed crossing suffix');
      }
      const size = remove ? n - m : n + m;
      if (size) {
        const count = Buffer.alloc(2);
        count.writeUInt16LE(size);
        body.push(count, remove ? records.subarray(0, -extra.length) : records);
        if (!remove) body.push(extra);
        at += 2 + 10 * size;
      }
    }
    header.writeUInt32LE(at, k + 4);
  }
  const joined = Buffer.concat(body);
  crossingIndex(joined);
  return joined;
}

export function extraRows(points) {
  return encodeCrossingMacros(points.map(([, px, pz, ux, uz, width, roadClass]) => ({
    px: px / 10, pz: pz / 10, ux: ux / 1e4, uz: uz / 1e4, width: width / 5, roadClass,
  })));
}

export function edit(files, review, remove = false) {
  for (const [name, bytes] of extraRows(review.points)) {
    const packed = files.get(name);
    if (!packed) throw Error('Missing crossing pack ' + name);
    const raw = inflateRawSync(packed);
    const [original, modified] = review.packs[name];
    const current = fingerprint(raw);
    if (current === (remove ? original : modified)) continue;
    if (current !== (remove ? modified : original)) throw Error('Reevaluate changed OSM crossings in ' + name);
    const result = overlay(raw, inflateRawSync(bytes), remove);
    if (fingerprint(result) !== (remove ? original : modified)) throw Error('Unexpected result in ' + name);
    files.set(name, deflateRawSync(result, { level: 9 }));
  }
}

export function restoreSurvey(files) {
  edit(files, JSON.parse(readFileSync(reviewFile)));
}
