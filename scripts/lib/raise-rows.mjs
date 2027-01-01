// Give buildings that stand too low in the city tiles the height of a list: { rows: [{ id, n, was, to, est, source }] }.
// Only the height changes, in place, so building numbers stay as they are. A row that is already applied is skipped.
// A row with gone: 1 instead of to is a building that no longer stands: its outline shrinks to a point and its signs move to the next wall.
// Returns how many rows were still to apply. With check nothing is written.
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-decode.js';
import { hideBuildings } from './hide-buildings.mjs';
import { isHiddenFootprint } from './carriageway-buildings.mjs';

export function raiseRows({ file, tag, check = false }) {
  const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'public/chunks');
  const manTxt = fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'), manifest = JSON.parse(manTxt);
  const { rows } = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const chunks = new Map(), targets = [];
  for (const r of rows) {
    const [tile, i] = r.id.split('/'), ck = tile.replace('_', ',');
    if (!chunks.has(ck)) {
      const meta = manifest.chunks[ck], buf = fs.readFileSync(path.join(DIR, meta.file));
      chunks.set(ck, { ck, meta, buf, dec: decodeChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
    }
    const b = chunks.get(ck).dec.buildings[+i];
    if (r.gone ? isHiddenFootprint(b.pts) : Math.abs(b.h - r.to) < .06) continue;
    if (Math.abs(b.h - r.was) > .06) throw new Error(`${r.id} ${r.n}: ${b.h} m on the map, expected ${r.was} m. Have the building numbers moved?`);
    let cx = 0, cz = 0; const n = b.pts.length / 2;
    for (let k = 0; k < b.pts.length; k += 2) { cx += b.pts[k] / n; cz += b.pts[k + 1] / n; }
    targets.push({ ck, bi: +i, h: b.h, P: b.pts, cx, cz, to: r.gone ? 0 : r.to, est: r.est });
  }
  console.log(`[${tag}] ${rows.length} rows, ${targets.length} still to apply`);
  if (!check && targets.length) hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag, keepSigns: true });
  return targets.length;
}
