// public/structs/trackside: no tree on a railway outside Seoul, checked on a real tile with a wood planted all over it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHUNK, TILE, besideTrack, trackCells } from '../public/structs/trackside/lines.js';
import { CLEAR, clearTrees } from '../public/structs/trackside/trees.js';
import { createTrackside, mouthTile } from '../public/structs/trackside/page.js';
import { decodeBores } from '../public/structs/rail-bores/codec.js';

const pub = new URL('../public/', import.meta.url), bores = decodeBores(readFileSync(new URL('data/rail-tunnels.bin', pub)));
const wood = (tx, tz, step = 9) => { const a = []; for (let x = 0; x < CHUNK; x += step) for (let z = 0; z < CHUNK; z += step) { const m = new Array(16).fill(0); m[12] = tx * CHUNK + x; m[13] = 1; m[14] = tz * CHUNK + z; a.push(...m); } return Float32Array.from(a); };

const S = Float32Array.from([0, 0, 100, 0]);
assert.ok(besideTrack(S, 50, 6, 6.5) && !besideTrack(S, 50, 7, 6.5) && !besideTrack(S, 110, 0, 6.5));
assert.equal(clearTrees(null, S), null); const few = wood(3, 3, 200); assert.equal(clearTrees(few, S), few, 'untouched list is handed back as it is');

// Goegok tunnel, Daejeon: its cutting is in a wood
const t = bores.find(t => t.nm === '괴곡터널'), [mx, mz] = t.tracks[0].at(-1), tx = Math.floor(mx / CHUNK), tz = Math.floor(mz / CHUNK);
const saved = globalThis.fetch, asked = [];
globalThis.fetch = async p => { asked.push(p); const b = readFileSync(new URL(p, pub)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const files = (_, load) => { const m = new Map(), f = async k => { if (!m.has(k)) m.set(k, await load(k)); return m.get(k); }; f.peek = k => m.get(k); return f; };
const side = createTrackside({ assetUrl: p => p, tileFiles: files });
const built = { tx, tz, trees0Mats: wood(tx, tz), trees1Mats: null };
side.clear(built); const all = built.trees0Mats.length; assert.equal(all, wood(tx, tz).length, 'nothing before the tiles are in');
await side.ready(tx, tz); side.clear(built); globalThis.fetch = saved;
const left = built.trees0Mats, tile = `${Math.floor(tx * CHUNK / TILE)}_${Math.floor(tz * CHUNK / TILE)}`;
assert.ok(asked.includes(`korea/rw_${tile}.json`) && left.length < all && left.length > all * .8);
const lines = trackCells(JSON.parse(readFileSync(new URL(`korea/rw_${tile}.json`, pub))), CLEAR).get(tx + ',' + tz), mouths = trackCells(mouthTile([t]), CLEAR).get(tx + ',' + tz);
for (let i = 0; i < left.length; i += 16) assert.ok(!besideTrack(lines, left[i + 12], left[i + 14], CLEAR) && !besideTrack(mouths, left[i + 12], left[i + 14], CLEAR));
console.log(`trackside ok: ${(all - left.length) / 16} of ${all / 16} trees off the tracks of one chunk`);
