// Mid-block crossings (public/korea/xw_*.bin) lie on the middle line of a road and carry its width. They go with it.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { decodeCrossingSlot, encodeCrossingMacros } from '../korea-crossings.mjs';
import { placeAt } from './chains.mjs';
import { shiftAt } from './nodes.mjs';

const { abs, floor, round } = Math;

export function widthAt({ S, W }, s) { let k = 0; while (k < S.length - 1 && abs(S[k + 1] - s) <= abs(S[k] - s)) k++; return W[k]; }

// The fitted road under a point: its new place there and its new width, or null.
export function carried(x, z, ux, uz, plans, index) {
  let best = Infinity, out = null;
  for (const e of index.near(x, z, 16)) {
    const plan = plans.get(e.ch); if (!plan || abs(e.ux * ux + e.uz * uz) < .9) continue;
    const dx = x - e.ax, dz = z - e.az, t = dx * e.ux + dz * e.uz, d = abs(dz * e.ux - dx * e.uz);
    if (t < -1 || t > e.l + 1 || d > 1.5 || d >= best) continue;
    const s = e.s + t, [, , vx, vz] = placeAt(e.ch, s), c = shiftAt(plan, s);
    best = d; out = { x: x - vz * c, z: z + vx * c, width: widthAt(plan, s) };
  }
  return out;
}

// files: names of the packs. Writes into dest and gives [crossings, how many moved].
export function carryCrossings(dir, dest, files, plans, index, write) {
  const rows = []; let moved = 0;
  for (const f of files) {
    const raw = inflateRawSync(readFileSync(join(dir, f))), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), [gx, gz] = f.slice(3, -4).split('_').map(Number);
    for (let k = 0; k < 1024; k++) for (const r of rowsOf(ab, gx * 32 + (k & 31), gz * 32 + (k >> 5))) {
      const c = carried(r.px, r.pz, r.ux, r.uz, plans, index);
      if (c && (abs(c.x - r.px) + abs(c.z - r.pz) > .05 || abs(c.width - r.width) > .2)) { moved++; Object.assign(r, { px: round(c.x * 10) / 10, pz: round(c.z * 10) / 10, width: c.width }); }
      rows.push(r);
    }
  }
  if (moved) rows.sort((a, b) => floor(a.px / 500) - floor(b.px / 500) || floor(a.pz / 500) - floor(b.pz / 500) || a.px - b.px || a.pz - b.pz);
  let changed = 0;
  for (const [name, body] of encodeCrossingMacros(rows)) {
    if (!files.includes(name)) throw Error('A crossing left the tiles: ' + name);
    if (inflateRawSync(readFileSync(join(dir, name))).equals(inflateRawSync(body))) continue;
    changed++; if (write) writeFileSync(join(dest, name), body);
  }
  return { crossings: rows.length, moved, changed };
}

// One cell as the builder of the packs has it. The game reads the near edge of a crossing, 1.8 m before its middle, and half the width.
function rowsOf(raw, tx, tz) {
  const v = decodeCrossingSlot(raw, tx, tz), out = [], dm = q => round(q * 10) / 10;
  for (let i = 0; i < v.length; i += 6) out.push({ px: dm(v[i] + v[i + 2] * 1.8), pz: dm(v[i + 1] + v[i + 3] * 1.8), ux: v[i + 2], uz: v[i + 3], width: v[i + 4] * 2, roadClass: v[i + 5] });
  return out;
}
