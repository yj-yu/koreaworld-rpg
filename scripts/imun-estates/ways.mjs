// Buildings and ways of the map round the three new estates of Imun and Hwigyeong, as JSON for build.py: { b: [outline, ...], r: [{ c, w, p }, ...] }
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
const at = p => new URL('../../public/chunks/' + p, import.meta.url), { chunks } = JSON.parse(readFileSync(at('manifest.json'))), out = { b: [], r: [] };
for (let i = 14; i <= 15; i++) for (let j = -9; j <= -6; j++) {
  const c = decodeChunk(Uint8Array.from(readFileSync(at(chunks[i + ',' + j].file))).buffer);
  for (const b of c.buildings) out.b.push([...b.pts].map(v => +v.toFixed(2)));
  for (const r of c.roads) out.r.push({ c: r.c, w: +r.w.toFixed(2), p: [...r.pts].map(v => +v.toFixed(2)) });
}
console.log(JSON.stringify(out));
