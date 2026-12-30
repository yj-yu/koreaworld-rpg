import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { boardNear, lotCandidates, decodeLots, encodeTile, Q, TILE } from '../public/traffic-ext/parking-lots-tile.js';
import * as parking from '../public/traffic-ext/parking-lots.js';
import { openNow } from '../public/traffic-ext/parking-lots-core.js';

const directory = new URL('../public/data/parking-std/', import.meta.url);
function tile(view, X, Z) {
  return { X, Z, view, ...decodeLots(view, X, Z) };
}

const files = new Set(readdirSync(directory));
function read(X, Z) {
  const f = 'p_' + X + '_' + Z + '.bin';
  if (!files.has(f)) return null;
  const b = readFileSync(new URL(f, directory));
  return tile(new DataView(b.buffer, b.byteOffset, b.byteLength), X, Z);
}

// Only points within 12 m of an edge can reach a different tile.
// Keep adjacent records for the current tile, not a national decoded map.
function candidates(t) {
  const neighbours = new Map();
  return (x, z) => {
    const tiles = [t];
    for (let i = Math.floor((x - 12) / TILE); i <= Math.floor((x + 12) / TILE); i++) {
      for (let j = Math.floor((z - 12) / TILE); j <= Math.floor((z + 12) / TILE); j++) {
        if (i === t.X && j === t.Z) continue;
        const key = i + ',' + j;
        if (!neighbours.has(key)) neighbours.set(key, read(i, j));
        if (neighbours.get(key)) tiles.push(neighbours.get(key));
      }
    }
    return tiles;
  };
}

// Check every actual lot and all the estimated stalls in the published tiles.
// Overlaps with another recorded point keep that point's original priority.
let candidatesSeen = 0, fullScan = 0;
let scheduled = 0, changes = 0, bays = 0, added = 0, lots = 0, publicLots = 0, tiles = 0;
for (const f of files) {
  const match = /^p_(-?\d+)_(-?\d+)\.bin$/.exec(f);
  if (!match) continue;
  const t = read(+match[1], +match[2]), { view } = t, around = candidates(t);
  let improved = false;
  for (const lot of t.lots) {
    if (lot.hours) scheduled++;
    if (openNow(lot, 720, 0) !== openNow(lot, 180, 0)) changes++;
    assert.equal(boardNear([t], lot.x, lot.z).d, 0);
    // In the worst roadside case the player is 170 m from a parked
    // candidate, and the lot another 25 m away. Check all four extremes.
    for (const [dx, dz] of [[195, 0], [-195, 0], [0, 195], [0, -195]]) {
      assert.ok(lotCandidates(t.lots, lot.x + dx, lot.z + dz, 195).includes(lot));
    }
    let found = false;
    for (let i = lot.s0; i < lot.s0 + lot.n; i++) {
      const x = t.X * TILE + view.getUint16(8 + i * 6, true) * Q;
      const z = t.Z * TILE + view.getUint16(10 + i * 6, true) * Q;
      bays++;
      const distance = Math.hypot(lot.x - x, lot.z - z);
      assert.ok(distance <= 160, 'layout search bound: ' + lot.name);
      const local = lotCandidates(t.lots, x, z, 163);
      assert.ok(local.includes(lot));
      candidatesSeen += local.length;
      fullScan += t.lots.length;
      const hit = boardNear(around(x, z), x, z);
      if (distance <= 12) {
        assert.equal(hit.r, 12);
        assert.ok(hit.d <= distance + 1e-6);
      } else if (lot.shared) {
        assert.ok(!hit || hit.r === 12 || hit.lot !== lot);
      } else if (hit?.r === 12) {
        assert.ok(Math.hypot(hit.x - x, hit.z - z) <= 12);
      } else {
        assert.equal(hit?.lot, lot);
        assert.equal(hit.d, 0);
        added++;
        improved = found = true;
      }
    }
    if (found) { lots++; if (lot.div === 'public') publicLots++; }
  }
  if (improved) tiles++;
}
assert.ok(added > 100000 && publicLots > 10000 && tiles > 1000);
assert.ok(candidatesSeen < fullScan / 2, 'avoid scanning whole dense tiles on each poll');
console.log('[PASS] parking candidates', { candidatesSeen, fullScan });
assert.ok(changes > 3000);
console.log('[PASS] parking coverage including seams', { bays, added, lots, publicLots, tiles, scheduled, changes });

// A bay near a negative-coordinate tile seam. The neighbouring recorded
// point wins when loaded, and walking between estimates has no prompt.
const X = -2, Z = 4, x = (X + 1) * TILE, z = Z * TILE + 600;
const row = [59500, 6000, 'test', 0, 1, 1, [480, 1200, 540, 1020, -1, -1], 0];
const make = (stalls, rows) => new DataView(encodeTile(stalls, rows).buffer);
const view = make([[39990, 4000, 0, 0]], [row]);
const left = tile(view, X, Z);
const neighbour = tile(make([], [[100, 6000, 'other', 0, 1, 0, 0, 0]]), X + 1, Z);
assert.equal(boardNear([left], x + 1, z).d, 2.5);
assert.equal(boardNear([left], x + 2, z), null);
assert.equal(boardNear([left], x - 26, z), null);
for (const order of [[left, neighbour], [neighbour, left]]) {
  assert.equal(boardNear(order, x, z).lot.name, 'other');
}
// The same coordinates can be shared by several records. Preserve the
// source order and do not reuse a retired tile's grid for its replacement.
const dense = Array.from({ length: 40 }, (_, i) =>
  ({ name: String(i), x: i < 2 ? -400 : i * 100, z: -800, n: 0 }));
const atEdge = { X: -1, Z: -1, lots: dense };
assert.equal(boardNear([atEdge], -400, -800).lot, dense[0]);
assert.equal(boardNear([{ ...atEdge, lots: dense.slice().reverse() }], -400, -800).lot, dense[1]);
assert.equal(lotCandidates(dense, -400, -800, 1000), dense);
assert.deepEqual(lotCandidates(dense, -5000, -5000, 12), []);
const oldGame = globalThis.__game, realNow = Date.now;
try {
  // A public holiday on the real calendar must not override an explicitly
  // fixed weekday. Use a method as installed by public/ui/menu.js.
  Date.now = () => Date.parse('2026-01-01T03:00:00Z');
  let provider, message;
  const game = globalThis.__game = {
    weekday: 2, hour: 18, sim: 19 + 59 / 60, clockH() { return this.sim; },
    interact: { register(p) { provider = p; } }, toast(text) { message = text; },
  };
  const ctx = { px: x, pz: z, pkT: new Map() };
  parking.tile(view, X, Z);
  parking.begin(ctx);
  const prompts = [];
  provider.near(x, z, prompts);
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].x, x - 1.5);
  assert.equal(prompts[0].r, 3);
  assert.equal(parking.near(x, z), null, 'point-only API unchanged');
  await prompts[0].run();
  assert.match(message, /지금 운영 중/);
  game.sim = 20;
  await prompts[0].run();
  assert.match(message, /지금은 운영 시간이 아님/);
  game.sim = Number.NaN;
  await prompts[0].run();
  assert.match(message, /지금 운영 중/);
  delete game.weekday;
  await prompts[0].run();
  assert.match(message, /오늘은 운영하지 않음/);
  parking.begin({ ...ctx, px: x + 3 * TILE });
  const gone = [];
  provider.near(x, z, gone);
  assert.deepEqual(gone, []);
} finally {
  Date.now = realNow;
  globalThis.__game = oldGame;
}
console.log('[PASS] seam priority, simulated clock, holiday and tile retirement');
