// Houses of the map that stand in the lane of a market where satellite pictures and road view show open ground: [tile, x, z, height]. Their footprint folds to a
// point, so numbers of other houses stay. A second run changes nothing.   node scripts/clear-market-houses.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-format.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
const HOUSES = [
  ['10,-3', 5191.2, -1320.9, 7], // before the entrance of the herb street of Gyeongdong
  ['-2,-4', -785.6, -1580.5, 7], // in the west part of Tongin market
];
const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks');
for (const [ck, x, z, h] of HOUSES) {
  const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt), meta = manifest.chunks[ck], buf = fs.readFileSync(path.join(DIR, meta.file)), dec = decodeChunk(new Uint8Array(buf).buffer);
  const mid = P => [0, 1].map(o => { let s = 0; for (let i = o; i < P.length; i += 2) s += P[i]; return s * 2 / P.length; }), wide = P => { let m = 0; for (let i = 2; i < P.length; i += 2) m = Math.max(m, Math.hypot(P[i] - P[0], P[i + 1] - P[1])); return m; };
  const targets = dec.buildings.flatMap((b, bi) => { const [cx, cz] = mid(b.pts); return Math.hypot(cx - x, cz - z) < 1 && b.h === h && wide(b.pts) > 1 ? [{ ck, bi, h, P: b.pts, cx, cz }] : []; });
  if (targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks: new Map([[ck, { ck, meta, buf, dec }]]), targets, tag: 'market-houses', keepSigns: true }); else console.log('[market-houses]', ck, 'nothing to do');
}
