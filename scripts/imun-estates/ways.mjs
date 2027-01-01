// Buildings and ways of the map round new estates (500 m tiles: x from, to, z from, to), as JSON for build.py: { b: [outline, ...], r: [{ c, w, p }, ...] }
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
const at = p => new URL('../../public/chunks/' + p, import.meta.url), { chunks } = JSON.parse(readFileSync(at('manifest.json'))), out = { b: [], r: [] }, [x0, x1, z0, z1] = process.argv.slice(2).map(Number);
for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
  const c = decodeChunk(Uint8Array.from(readFileSync(at(chunks[i + ',' + j].file))).buffer);
  for (const b of c.buildings) out.b.push([...b.pts].map(v => +v.toFixed(2)));
  for (const r of c.roads) out.r.push({ c: r.c, w: +r.w.toFixed(2), p: [...r.pts].map(v => +v.toFixed(2)) });
}
console.log(JSON.stringify(out));
