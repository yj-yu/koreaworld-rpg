#!/usr/bin/env node
// The footbridges over the Cheonggyecheon lie at street level. build-road-structures.mjs took every footway bridge that crosses a road
// for an overpass, 5.7 m over the ground with stairs at both ends, and the streets beside the stream made it do so for Gwangtonggyo,
// Supyogyo and the pavements beside the car bridges. This replaces them in public/data/road-structures.bin by decks from coping to
// coping (scripts/lib/cheonggye-decks.mjs) at the height of the pavement on either bank. A second run changes nothing.
// Order: build-cheonggyecheon, this, trim-cheonggyecheon-paths, build-cheonggyecheon. Rerun after build-road-structures.
// Usage: node scripts/lower-cheonggye-footbridges.mjs [--check]
import fs from 'node:fs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { getWorkerBridges } from '../src/han-geo.js';
import { ChunkCollider } from '../src/streamer.js';
import { beside, span, FOOTBRIDGES, BROOK_BRIDGES } from './lib/cheonggye-decks.mjs';
import { roadTiles } from './lib/road-tiles.mjs';
import { manifest, terrainY } from './lib/seoul-road-worker.mjs';

const CHECK = process.argv.includes('--check'), pub = f => new URL('../public/' + f, import.meta.url), OUT = pub('data/road-structures.bin');
// what the banks look like must not depend on the decks laid by an earlier run: the pavement is read past their ends
const rowsOf = n => JSON.parse(fs.readFileSync(pub(`data/${n}.json`))).s, step = 5; let rows;
// Cheonggyecheon and Seongbukcheon: samples, footbridges, and the reach of the stream whose overpasses are replaced
const STREAMS = [[rowsOf('cheonggyecheon'), FOOTBRIDGES, 90, 5440], [rowsOf('seongbukcheon'), BROOK_BRIDGES, 0, 3620]];
const read = f => Uint8Array.from(fs.readFileSync(pub(f))).buffer, { floor, max, abs, hypot, round } = Math;
const tile = await roadTiles(manifest, decodeTerrainOverview(read(manifest.terrain.overview)), getWorkerBridges()), coll = new ChunkCollider(), done = new Set();
const need = async (x, z) => { for (const a of [-20, 20]) for (const b of [-20, 20]) { const k = [floor((x + a) / 500), floor((z + b) / 500)]; if (done.has(k.join())) continue; done.add(k.join()); const t = await tile(...k); if (t) coll.setRoad(k.join(), t.road, t.roadSegs); } };
// pavement a step behind the coping
async function bank(P, end) {
  const [a, b] = end ? [P.at(-1), P.at(-2)] : [P[0], P[1]], l = hypot(a[0] - b[0], a[1] - b[1]), u = (a[0] - b[0]) / l, v = (a[1] - b[1]) / l; await need(...a);
  const q = beside(rows, step, ...a), lid = rows[q.i][4] + 2.5; let y = -1e9; for (const d of [.9, 1.3, 1.8]) for (const e of [-1.2, 0, 1.2]) { const x = a[0] + u * d - v * e, z = a[1] + v * d + u * e; y = max(y, coll.roadAt(x, z, lid), terrainY(x, z)); } return y + .03;
}
const decks = []; for (const [on, bridges] of STREAMS) for (const b of bridges) { rows = on; const P = span(rows, step, b.line), y0 = await bank(P, 0), y1 = await bank(P, 1), at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); decks.push({ ...b, on, P: P.map((p, i) => [...p, y0 + (y1 - y0) * at[i] / at.at(-1)]) }); }

const src = fs.readFileSync(OUT), MAGIC = 0x52545352; if (src.readUInt32LE(0) !== MAGIC) throw Error('road-structures.bin: bad magic');
const items = []; let o = 8;
for (let k = 0, n = src.readUInt32LE(4); k < n; k++) { const type = src.readUInt8(o), m = src.readUInt16LE(o + 2), at = o, P = []; o += 4; for (let i = 0; i < m; i++, o += 10) P.push([src.readInt32LE(o) / 10, src.readInt32LE(o + 4) / 10, src.readInt16LE(o + 8) / 10]); items.push({ type, P, bytes: src.subarray(at, o) }); }
// a deck from bank to bank of the channel, and the stairs that start at its ends
const across = it => !it.type && it.P.length > 1 && STREAMS.some(([rows, , from, to]) => { const a = beside(rows, step, ...it.P[0]), b = beside(rows, step, ...it.P.at(-1)); return a.e < 40 && b.e < 40 && a.o * b.o < 0 && a.s < to && b.s < to && a.s > from; });
const old = items.filter(across), ends = old.flatMap(it => [it.P[0], it.P.at(-1)]);
// old lines with a mapped end short of the far wall never reached the other bank
for (const it of items) if (!it.type && !old.includes(it) && [...FOOTBRIDGES, ...BROOK_BRIDGES].some(b => it.P.every(p => b.line.some(q => hypot(p[0] - q[0], p[1] - q[1]) < 1)))) { old.push(it); ends.push(it.P[0], it.P.at(-1)); }
const drop = new Set([...old, ...items.filter(it => it.type === 1 && ends.some(e => hypot(e[0] - it.P[0][0], e[1] - it.P[0][1]) < .6))]);
const pack = d => { const b = Buffer.alloc(4 + d.P.length * 10); b.writeUInt8(0, 0); b.writeUInt8(round(d.w * 10), 1); b.writeUInt16LE(d.P.length, 2); d.P.forEach(([x, z, y], i) => { b.writeInt32LE(round(x * 10), 4 + i * 10); b.writeInt32LE(round(z * 10), 8 + i * 10); b.writeInt16LE(round(y * 10), 12 + i * 10); }); return b; };
const to = [], keep = []; items.forEach((it, k) => { to[k] = drop.has(it) ? -1 : keep.push(it.bytes) - 1; });
const names = []; for (let k = 0, n = src.readUInt16LE(o), p = o + 2; k < n; k++) { const l = src[p + 2], b = Buffer.from(src.subarray(p, p + 3 + l)); p += 3 + l; const i = to[b.readUInt16LE(0)]; if (i >= 0) { b.writeUInt16LE(i, 0); names.push(b); } }
const head = Buffer.alloc(8), tail = Buffer.alloc(2), all = [...keep, ...decks.map(pack)]; head.writeUInt32LE(MAGIC, 0); head.writeUInt32LE(all.length, 4); tail.writeUInt16LE(names.length, 0);
const next = Buffer.concat([head, ...all, tail, ...names]);
console.log(`[cheonggye-footbridges] ${decks.length} decks at street level, ${drop.size} old records replaced; clear height over the walkway ${Math.min(...decks.flatMap(d => d.P.map(p => p[2] - d.on[beside(d.on, step, p[0], p[1]).i][4] + 4.6 - 1))).toFixed(1)} m or more`);
if (process.argv.includes('--list')) for (const d of decks) console.log(d.s, d.name, 'y', d.P[0][2].toFixed(1), d.P.at(-1)[2].toFixed(1), 'length', d.P.reduce((l, p, i) => l + (i && hypot(p[0] - d.P[i - 1][0], p[1] - d.P[i - 1][1])), 0).toFixed(1), 'over the walkway', (Math.min(...d.P.map(p => p[2] - rows[beside(rows, step, p[0], p[1]).i][4] + 4.6)) - 1).toFixed(1));
if (!next.equals(src)) { if (CHECK) { console.error('[cheonggye-footbridges] --check: stale, run node scripts/lower-cheonggye-footbridges.mjs'); process.exit(1); } fs.writeFileSync(OUT, next); } else console.log('[cheonggye-footbridges] clean');
