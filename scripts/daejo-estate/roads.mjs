// The two city streets that the redevelopment of Daejo 1 (힐스테이트 메디알레) laid, which the map does not have yet -> public/chunks.
//   middle: 중로2-1, 15 m wide and about 305 m long, from Yeokmal-ro down to the lane on the other side, between the two halves of the estate
//   south:  소로2-2, 8 m wide and about 257 m long, along the south side, between the estate and the children's park
// Numbers, widths and lengths: notice of Eunpyeong-gu on the district plan, October 2026 (urban.seoul.go.kr). The lines are read by eye from
// the aerial picture of Kakao Map (no picture is stored), so their place is an ESTIMATE of about two metres. Widths here are the carriageways.
// Running it again changes nothing. Then: node scripts/build-side-roads.mjs, node scripts/sync-chunk-index.mjs --write
//   node scripts/daejo-estate/roads.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';

export const STREETS = [
  { tile: '-10,-11', c: 3, w: 9, pts: [-4858.1, -5060.5, -4831.5, -5036.2, -4791.9, -5000] },
  { tile: '-10,-10', c: 3, w: 9, pts: [-4791.9, -5000, -4740, -4952.6, -4680, -4897.7, -4622.3, -4845] },
  { tile: '-10,-10', c: 4, w: 6, pts: [-4966.9, -4904.8, -4949, -4897.5, -4930, -4887.4, -4906, -4873.5, -4878, -4853.5, -4838, -4824.3, -4808, -4802.5, -4790, -4792, -4772, -4783, -4750, -4775, -4730, -4768, -4711.6, -4759.4] },
];
const at = p => new URL('../../public/' + p, import.meta.url), check = process.argv.includes('--check');
const text = readFileSync(at('chunks/manifest.json'), 'utf8'), manifest = JSON.parse(text), arch = JSON.parse(readFileSync(at('data/arch-map/index.json')));
let laid = 0;
for (const tile of new Set(STREETS.map(s => s.tile))) {
  const meta = manifest.chunks[tile], file = 'chunks/' + meta.file, { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(readFileSync(at(file))).buffer);
  const there = s => roads.some(r => r.c === s.c && r.pts.length === s.pts.length && s.pts.every((v, i) => Math.abs(v - r.pts[i]) < .1));
  const fresh = STREETS.filter(s => s.tile === tile && !there(s));
  if (!fresh.length) continue;
  laid += fresh.length;
  if (check) continue;
  for (const { c, w, pts } of fresh) roads.push({ c, w, flags: 0, pts: Float32Array.from(pts) });
  const raw = Buffer.from(encodeChunk(tx, tz, buildings, roads)), sha = createHash('sha256').update(raw).digest(), inst = at(`data/arch-inst/${tx}_${tz}.bin`);
  writeFileSync(at(file), raw);
  if (existsSync(inst)) { const b = readFileSync(inst); sha.copy(b, 16, 0, 32); writeFileSync(inst, b); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = sha.toString('hex');
  manifest.stats.roads += fresh.length; manifest.stats.totalChunkBytes += raw.length - meta.bytes;
  meta.r = roads.length; meta.bytes = raw.length;
}
if (check) { console.log(`[daejo-estate] ${laid} streets missing`); process.exit(laid ? 1 : 0); }
if (laid) { writeFileSync(at('chunks/manifest.json'), JSON.stringify(manifest)); writeFileSync(at('data/arch-map/index.json'), JSON.stringify(arch)); }
console.log(`[daejo-estate] ${laid} streets laid`);
