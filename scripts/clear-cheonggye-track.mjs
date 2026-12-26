#!/usr/bin/env node
// Take the baked street furniture (public/chunks/bake.json rows [slot, x, y, z, ...]) off the Cheonggyecheon cycle tracks and out of the
// channel, which moved to its surveyed place. A second run changes nothing.
// Usage: node scripts/clear-cheonggye-track.mjs [--check]   (after build-cheonggyecheon.mjs or any bake of street props)
import fs from 'node:fs';
import { setCheonggyeData, inCgcBand, onCgcLane } from '../src/cheonggyecheon.js';

const D = new URL('../public/chunks/', import.meta.url), CHECK = process.argv.includes('--check'), read = f => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8'));
setCheonggyeData(JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url))));
// the pavement between wall and track belongs to walkers; benches there may stay
const E = 5440, track = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggye-track.json', import.meta.url)));
const S = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url))).s;
const strips = track.track.flatMap((runs, q) => runs.flatMap(r => Array.from({ length: r.p.length / 4 }, (_, i) => { const k = r.s / track.step + i, a = S[k - 1] || S[k], b = S[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), sg = q ? -1 : 1, m = sg * (r.p[i * 4] + r.p[i * 4 + 1]) / 2; return [S[k][0] - (b[1] - a[1]) / l * m, S[k][1] + (b[0] - a[0]) / l * m, (r.p[i * 4 + 1] - r.p[i * 4]) / 2, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; })));
const onTrack = (x, z) => onCgcLane(x, z, .35) && strips.some(([a, b, h, u, v]) => Math.abs((x - a) * u + (z - b) * v) < 2.6 && Math.abs((x - a) * -v + (z - b) * u) < h + .35);
const gone = r => typeof r[1] === 'number' && r[1] > -100 && r[1] < E + 1300 && r[3] > -900 && r[3] < 1500 && (inCgcBand(r[1], r[3], .1) && r[1] < E || onTrack(r[1], r[3]));
const bake = read('bake.json'), keep = bake.filter(r => !gone(r)), out = bake.length - keep.length, by = {};
for (const r of bake) if (gone(r)) by[r[0]] = (by[r[0]] || 0) + 1;
console.log(`[cheonggye-track] ${out} baked props ${CHECK ? 'on' : 'taken off'} the cycle tracks and the channel`, JSON.stringify(by));
if (CHECK) process.exit(out ? 1 : 0);
if (out) {
  fs.writeFileSync(new URL('bake.json', D), JSON.stringify(keep));
  for (const f of fs.readdirSync(D).filter(f => /^bake_-?\d+_-?\d+\.json$/.test(f))) { const rows = read(f), left = rows.filter(r => !gone(r)); if (left.length !== rows.length) fs.writeFileSync(new URL(f, D), JSON.stringify(left)); }
}
