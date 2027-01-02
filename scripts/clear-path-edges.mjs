#!/usr/bin/env node
/**
 * clear-path-edges.mjs: no zigzag kerbs beside the paths of the Hangang parks (terrain data only, runtime JS 0 B).
 *
 * Problem: the 1 m survey patches (HBM1, src/survey-surface.js) hold the paving of the surveyed paths, one code a metre. The path itself is drawn as a road of the
 *   map over it. Where the two lie a metre apart, the strip of survey paving beside the path showed as a row of triangles with a kerb (Gwangnaru, 37.5479, 127.1206).
 *   A paved post within REACH metres of the edge of a path becomes plain ground, unless the paving goes on OUT metres from the edge: a yard or a wide way stays as it is.
 *   Under the path itself the paving stays.
 * Order: after add-river-paths.mjs and ease-cycle-climbs.mjs. Idempotent. Usage: node scripts/clear-path-edges.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';

const DIR = path.resolve(import.meta.dirname, '../public/chunks'), CHECK = process.argv.includes('--check'), REACH = 2.5, OUT = 4.5, { floor, hypot, min, max, ceil } = Math;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), patches = new Map(), tiles = [];
for (const key of man.terrain.tiles) {
  const file = path.join(DIR, `height_${key.replace(',', '_')}.bin`), b = fs.readFileSync(file), n = b.readUInt16LE(12); let o = 16 + n * n * 3;
  if (b.toString('latin1', o, o + 4) === 'YDM1') o += 6 + b.readUInt16LE(o + 4) * 5206;
  if (b.toString('latin1', o, o + 4) !== 'HBM1') continue;
  const t = { file, b, dirty: false }; tiles.push(t); let k = b.readUInt16LE(o + 4); o += 6;
  for (; k--; o += 5858) patches.set(b.readInt16LE(o) + ',' + b.readInt16LE(o + 2), { t, at: o + 5206 });
}
// Every patch that holds the post: patches beside each other share their edges.
const posts = (x, z) => { const o = []; for (const a of x % 50 ? [0] : [0, 1]) for (const c of z % 50 ? [0] : [0, 1]) { const i = floor(x / 50) - a, j = floor(z / 50) - c, p = patches.get(i + ',' + j); if (p) o.push([p, (z - j * 50) * 51 + x - i * 50]); } return o; };
const code = (x, z) => { const [s] = posts(Math.round(x), Math.round(z)); return s ? s[0].t.b.readUInt16LE(s[0].at + (s[1] >> 3) * 2) >> (s[1] & 7) * 2 & 3 : 0; };
// A cleared strip can open the next one where paths run side by side, so the step runs until nothing is left.
let all = 0;
for (let more = true; more;) {
const gone = new Map();
for (const { file, tx, tz } of Object.values(man.chunks)) {
  let any = false; for (let i = tx * 10 - 1; i < tx * 10 + 11 && !any; i++) for (let j = tz * 10 - 1; j < tz * 10 + 11; j++) if (patches.has(i + ',' + j)) { any = true; break; } if (!any) continue;
  for (const r of decodeChunk(Uint8Array.from(fs.readFileSync(path.join(DIR, file))).buffer).roads) { if (r.c !== 7 || r.flags & RFLAG_BRIDGE || r.w < 2.55 && r.w > 2.15) continue;
    for (let k = 2, p = r.pts; k < p.length; k += 2) { const [a, b, c, d] = p.slice(k - 2, k + 2), u = c - a, v = d - b, L = hypot(u, v), R = r.w / 2 + REACH; if (L < .5) continue;
      for (let x = ceil(min(a, c) - R); x <= max(a, c) + R; x++) for (let z = ceil(min(b, d) - R); z <= max(b, d) + R; z++) { const t = ((x - a) * u + (z - b) * v) / (L * L), s = ((x - a) * v - (z - b) * u) / L; if (t < 0 || t > 1 || Math.abs(s) > R || Math.abs(s) < r.w / 2 - .6 || !code(x, z)) continue;
        const e = Math.sign(s) * (r.w / 2 + OUT); if (!code(a + u * t + v / L * e, b + v * t - u / L * e)) gone.set(x + ',' + z, [x, z]); } } }
}
all += gone.size; more = gone.size > 0;
for (const [x, z] of gone.values()) for (const [{ t, at }, q] of posts(x, z)) { const w = at + (q >> 3) * 2; t.b.writeUInt16LE(t.b.readUInt16LE(w) & ~(3 << (q & 7) * 2) & 65535, w); t.dirty = true; }
}
console.log(`[path-edges] ${all} posts of survey paving beside paths, in ${patches.size} patches, become plain ground${CHECK ? ' (check)' : ''}`);
if (CHECK) process.exit(all ? 1 : 0);
for (const t of tiles) if (t.dirty) fs.writeFileSync(t.file, t.b);
