#!/usr/bin/env node
// The streets beside Seongbukcheon (성북천) in the 10 m terrain. Where main streets cross the stream the terrain stands at the surveyed
// height, between them it was 3 to 5 m too high (roofs and trees in the surface model), so the banks rose and fell from bridge to bridge.
// The strip of the stream and its streets now runs straight from crossing to crossing (data/seongbukcheon-line.json, street), and the
// ground beyond it eases back into the old terrain at 15 % or less. Above 1000 m from the upper end the terrain keeps its own level.
// Usage: node scripts/grade-seongbukcheon.mjs --write | --check
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

const write = process.argv.includes('--write'); assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const DIR = new URL('../public/chunks/', import.meta.url), M = JSON.parse(fs.readFileSync(new URL('../data/seongbukcheon-line.json', import.meta.url), 'utf8'));
const FLAT = 38, SLOPE = .15, REACH = 90, { hypot, min, max, round, abs } = Math, L = M.line, A = M.street.at;
const street = s => { if (s >= A.at(-1)[0]) return A.at(-1)[1]; const i = max(1, A.findIndex(a => a[0] >= s)), [a, u] = A[i - 1], [b, v] = A[i]; return u + (v - u) * min(1, max(0, (s - a) / (b - a))); };
const box = [0, 1].flatMap(k => [min(...L.map(p => p[k])) - REACH, max(...L.map(p => p[k])) + REACH]);
const near = (x, z) => { let best = [Infinity, 0], s = 0; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], u = L[i][0] - a, v = L[i][1] - b, l = hypot(u, v), t = max(0, min(1, ((x - a) * u + (z - b) * v) / (l * l))), d = hypot(x - a - u * t, z - b - v * t); if (d < best[0]) best = [d, s + l * t]; s += l; } return best; };
// the channel of the Cheonggyecheon and what lies beyond it stay
const CG = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url), 'utf8')).s, beyond = (x, z) => { let b = null, d = 200; for (let i = 1; i < CG.length; i++) { const e = hypot(CG[i][0] - x, CG[i][1] - z); if (e < d) { d = e; b = i; } } if (!b) return false; const [ax, az] = CG[b - 1], [bx, bz, , r] = CG[b]; return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / hypot(bx - ax, bz - az) > -r - 1; };
const memo = new Map();
function target(x, z, old) {
  if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return old;
  const k = x + ',' + z; if (!memo.has(k)) { const [d, s] = near(x, z); memo.set(k, d < REACH && s > 1000 && !(s > 3400 && beyond(x, z)) ? [d, street(s), min(1, (s - 1000) / 120)] : null); }
  const m = memo.get(k); if (!m) return old; const [d, y, f] = m, give = max(0, d - FLAT) * SLOPE + (1 - f) * 6;
  return round(max(y - give, min(old, y + give)) * 10) / 10;
}
let n = 0, files = 0, down = 0, up = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
  const [tx, tz] = f.match(/-?\d+/g).map(Number); if (tx < 2 || tx > 4 || tz < -3 || tz > -1) continue;
  const t = decodeTerrainTile(fs.readFileSync(new URL(f, DIR))); let c = 0;
  for (let j = 0; j < t.n; j++) for (let i = 0; i < t.n; i++) { const q = j * t.n + i, old = round(t.heights[q] * 10) / 10, y = target(t.x0 + i * t.cell, t.z0 + j * t.cell, old); if (abs(y - old) > .05) { t.heights[q] = y; c++; down = max(down, old - y); up = max(up, y - old); } }
  if (!c) continue; n += c; files++; if (write) fs.writeFileSync(new URL(f, DIR), Buffer.from(encodeTerrainTile(t)));
}
console.log(`[seongbukcheon-streets] ${n} terrain points in ${files} tiles, down by up to ${down.toFixed(1)} m, up by up to ${up.toFixed(1)} m`);
if (!write && n) { console.error('Run node scripts/grade-seongbukcheon.mjs --write'); process.exit(1); }
