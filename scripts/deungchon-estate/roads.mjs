// Lanes on the ground of Deungchon 1 (힐스테이트 등촌역) -> public/chunks. The alleys between the old houses went with them; the redevelopment laid one
// public lane round the east and south side, from Deungchon-ro 51-gil (the wide street in the north) past the east gate to the lane before the school.
// OLD: what the map still has inside the outline, with the part that stays ([] = none). LANES: the new one, 6 m of carriageway.
// The line is read by eye from the aerial picture and the road view of Kakao Map (July 2026, no picture is stored): an ESTIMATE of about a metre.
// Running it again changes nothing. Then: node scripts/close-road-gaps.mjs, node scripts/sync-chunk-index.mjs --write
//   node scripts/deungchon-estate/roads.mjs [--check]
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';

const AVENUE = [-10291, 1916.3]; // where the new lane meets the wide street
// tile, class, first point and last point of the line in the map (whole metres), what is left of it: [from, to] as points kept, new points in front or behind
export const OLD = [
  ['-22,3', 5, [-10566, 1854], [-10498, 1904]], ['-22,3', 4, [-10498, 1904], [-10503, 1923]], ['-22,3', 5, [-10569, 1906], [-10503, 1923]],
  ['-21,3', 5, [-10466, 1932], [-10368, 2002]], ['-21,3', 4, [-10489, 1868], [-10498, 1904]], ['-21,3', 4, [-10343, 1904], [-10368, 2002]], ['-21,3', 5, [-10290, 2004], [-10282, 1978]],
  ['-21,4', 5, [-10377, 2035], [-10417, 2017]], ['-21,4', 4, [-10368, 2002], [-10377, 2035]], ['-21,4', 5, [-10365, 2044], [-10290, 2004]], ['-21,4', 5, [-10309, 2015], [-10368, 2002]],
  // the path from the wood now ends at the corner of the estate, the two lanes from the east at the new lane, the footway by the school where the new lane bends
  ['-22,3', 7, [-10701, 1938], [-10503, 1923], p => p.slice(0, -4)],
  ['-21,3', 5, [-10498, 1904], [-10260, 1964], p => [-10295, 1955.3, ...p.slice(-2)]], ['-21,3', 5, [-10503, 1923], [-10186, 2002], p => [-10300.5, 1974.5, ...p.slice(-6)]],
  ['-21,4', 5, [-10377, 2035], [-10340, 2083], p => p.slice(2)],
];
export const LANES = [
  { tile: '-21,3', c: 4, w: 6, pts: [...AVENUE, -10292.5, 1940, -10295, 1955.3, -10300.5, 1974.5, -10306, 1994, -10309, 2005, -10315, 2014.5, -10330, 2024.5, -10349, 2037] },
  { tile: '-21,4', c: 4, w: 6, pts: [-10349, 2037, -10357, 2041.7, -10365, 2044.5, -10377, 2035.3] },
];

const at = p => new URL('../../public/' + p, import.meta.url), check = process.argv.includes('--check');
const text = readFileSync(at('chunks/manifest.json'), 'utf8'), manifest = JSON.parse(text), arch = JSON.parse(readFileSync(at('data/arch-map/index.json')));
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.1;
let changed = 0;
for (const tile of ['-22,3', '-21,3', '-21,4']) {
  const meta = manifest.chunks[tile], file = 'chunks/' + meta.file, { tx, tz, buildings, roads } = decodeChunk(Uint8Array.from(readFileSync(at(file))).buffer), before = changed;
  const kept = roads.flatMap(r => {
    const p = [...r.pts], old = OLD.find(([t, c, a, b]) => t === tile && c === r.c && near(p, a) && near(p.slice(-2), b));
    if (!old) return [r];
    changed++;
    return old[4] ? [{ ...r, pts: Float32Array.from(old[4](p)) }] : [];
  });
  if (tile === '-21,3') {
    // a corner of its own on the wide street for the new lane
    for (const r of kept) if (r.c === 3) for (let i = 0; i + 3 < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i, i + 4), [x, z] = AVENUE, l = Math.hypot(bx - ax, bz - az), t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l;
      if (t * l < 2 || (1 - t) * l < 2 || Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l > 1) continue;
      r.pts = Float32Array.from([...r.pts.slice(0, i + 2), x, z, ...r.pts.slice(i + 2)]); changed++; break;
    }
  }
  for (const { c, w, pts } of LANES.filter(l => l.tile === tile)) if (!kept.some(r => r.c === c && near(r.pts, pts) && near(r.pts.slice(-2), pts.slice(-2)))) { kept.push({ c, w, flags: 0, pts: Float32Array.from(pts) }); changed++; }
  if (changed === before || check) continue;
  const raw = Buffer.from(encodeChunk(tx, tz, buildings, kept)), sha = createHash('sha256').update(raw).digest(), inst = at(`data/arch-inst/${tx}_${tz}.bin`);
  writeFileSync(at(file), raw);
  if (existsSync(inst)) { const b = readFileSync(inst); sha.copy(b, 16, 0, 32); writeFileSync(inst, b); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = sha.toString('hex');
  manifest.stats.roads += kept.length - roads.length; manifest.stats.totalChunkBytes += raw.length - meta.bytes;
  meta.r = kept.length; meta.bytes = raw.length;
}
if (check) { console.log(`[deungchon-estate] ${changed} lanes differ`); process.exit(changed ? 1 : 0); }
if (changed) { writeFileSync(at('chunks/manifest.json'), JSON.stringify(manifest)); writeFileSync(at('data/arch-map/index.json'), JSON.stringify(arch)); }
console.log(`[deungchon-estate] ${changed} lanes changed`);
