// Insadong: the lowered block of Anyoung Insadong, the shops on Insadong-gil and the lane without wires.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { INSADONG_GIL } from '../scripts/jongno/areas.mjs';
import { PODIUM } from '../scripts/jongno/fit-insadong.mjs';
import { LINE, onInsadongGil } from '../public/visit/insadong-line.js';

execFileSync(process.execPath, ['scripts/jongno/fit-insadong.mjs', '--check'], { stdio: 'pipe' });
const read = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(read(p));

const chunk = key => decodeChunk(Uint8Array.from(read(`public/chunks/c_${key}.bin`)).buffer).buildings, tiles = { '0,-2': chunk('0_-2'), '1,-2': chunk('1_-2') };
assert.ok(Math.abs(tiles['1,-2'][623].h - PODIUM) < .1, 'Anyoung Insadong: the map keeps the podium only');

// Walls named by hand (those of Insadong face Insadong-gil) are in the table of the worker.
const toLine = (x, z) => Math.min(...INSADONG_GIL.slice(1).map(([bx, bz], i) => { const [ax, az] = INSADONG_GIL[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z); }));
const real = json('data/real-shops.json'), { walls } = json('data/shop-street-walls.json');
for (const [key, edges] of Object.entries(walls)) {
  const [tile, i] = key.split('/'), jongno = tile in tiles, p = (jongno ? tiles[tile] : chunk(tile.replace(',', '_')))[+i]?.pts, open = new Set(); let at = -1;
  assert.ok(p, key + ': no such building');
  for (const step of real[tile]) if (step < 0) open.add(at + '/' + ~step); else at += step;
  for (const e of edges) {
    const k = (2 * e + 2) % p.length;
    if (jongno) assert.ok(toLine((p[2 * e] + p[k]) / 2, (p[2 * e + 1] + p[k + 1]) / 2) < 14, `${key}: wall ${e} is not on Insadong-gil`);
    assert.ok(open.has(i + '/' + e), `${key}: run node scripts/bake-real-shops.mjs and node scripts/gen-worker-tables.mjs`);
  }
}
for (let i = 1; i < LINE.length; i++) assert.ok(onInsadongGil((LINE[i][0] + LINE[i - 1][0]) / 2, (LINE[i][1] + LINE[i - 1][1]) / 2));
assert.ok(!onInsadongGil(600, -700) && !onInsadongGil(866, -690), 'other streets keep their poles');
console.log(`jongno insadong: ok, ${Object.keys(walls).length} buildings with shops named by hand`);
