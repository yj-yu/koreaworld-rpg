// Inside a tunnel longer than the terrain around the player: floor, lining and trains with neither mouth loaded.
import assert from 'node:assert/strict';
import { createMemory, levelFrom } from '../public/structs/rail-bores/memory.js';
import { beside, carried } from '../public/structs/rail-bores/carry.js';
import { ROUTED, encodeBores } from '../public/structs/rail-bores/codec.js';
import { createRailBores } from '../public/structs/rail-bores/layer.js';
const { abs, hypot } = Math, near = (a, b, e = 1e-6) => assert.ok(abs(a - b) <= e, `${a} is not ${b}`);

near(levelFrom([20, 20, 30, 40], 30), 21.2); // an approach climbs 2 % whatever the hill does
assert.equal(levelFrom([20, 15, 15]), 15);

// Which part the trains get
const line = Array.from({ length: 101 }, (_, i) => [i * 100, 0, 5]);
assert.equal(carried(line, 0, 0, 1700, true, true), line);
assert.equal(carried(line, -500, 0, 1700, true, false).at(-1)[0], 1100); assert.equal(carried(line, 10000, 0, 1700, false, true)[0][0], 8400);
const mid = carried(line, 5030, 0, 1700, false, false); assert.deepEqual([mid[0][0], mid.at(-1)[0]], [3400, 6700]);
assert.equal(carried(line, 5000, 9000, 1700, false, false), null); near(beside(line, 5030, 4), 4);

// A 10 km tunnel, east at 80 m, west at 20 m. Terrain within 2 km of the player only, as in the game.
const L = 10000, T = Array.from({ length: 101 }, (_, i) => [i * L / 100, 0]), bytes = encodeBores([{ kind: ROUTED, nm: '', w: 5.4, tracks: [T], leads: [[0, 0]] }]);
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => bytes.buffer });
const hill = x => (x < 0 ? 20 : x > L ? 80 : 20 + 60 * x / L) + Math.max(0, Math.min(200, Math.min(x + 40, L + 40 - x) * .4));
let px = -200, asked = 0, exact = 1, opened = [], news = 0;
globalThis.__game = {
  streamer: { groundReady: (x, z) => hypot(x - px, z) < 2000, terrainHeightAt: hill, korea: { groundAt: async x => { asked++; return [hill(x), exact]; } } },
  tunnels: { setRailBores: l => { opened = l; } },
};
const layer = createRailBores({ url: 'x', heightAt: hill, onReady: () => news++ });
const piece = (a, b) => { const p = []; for (let x = a; x <= b; x += 20) p.push([x, 0, 0, 0]); return p; }, west = piece(-600, 0), east = piece(L, L + 600);
const step = async x => {
  px = x; const pieces = [west, east].filter(p => p.some(q => abs(q[0] - x) < 1500)); layer.begin(x, 0, 1500, pieces);
  for (const p of pieces) { const S = p.map((q, i) => [q[0], 0, hill(q[0]) + .25, 0, i * 20]); layer.grade(S, p); layer.piece(S); }
  const lines = layer.lay(x, 0, 1500); layer.open(); await new Promise(r => setTimeout(r, 0)); return lines;
};
await step(-200); assert.equal(news, 1, 'the table came in');
exact = 0; await step(-200); assert.equal(layer.laid.length, 1); await step(-200);
// The cutting is not a change of the terrain: no rebuild for it, one when the hill itself moves.
assert.equal(layer.moved(), false); { const s = globalThis.__game.streamer, was = s.terrainHeightAt; s.terrainHeightAt = x => was(x) + 2; assert.ok(layer.moved()); s.terrainHeightAt = was; }
 assert.ok(asked >= 10, 'an overview height is asked for again');
exact = 1; await step(-200); await step(-200);
const first = layer.laid[0], ya = first.y(0), yb = first.y(L); assert.ok(first.cover[0] >= 0 && first.cover[1] === -1);
near(ya, 20 + .25, 3); near(yb, 80 + .25, 3); // the far mouth is right before anyone has seen it

// Ride through: always a tube around the player, always a line for the trains, never a jump of the floor.
let floor = null, quads = 0;
for (let x = -200; x <= L + 200; x += 250) {
  const lines = await step(x), b = layer.laid[0]; assert.ok(b, `a tunnel at ${x} m`);
  const at = Math.max(0, Math.min(L, x)), y = b.y(at);
  if (floor != null) near(y, floor, 250 * .0061 + .8);
  floor = y;
  assert.ok(lines.length === 1 && lines[0].some((p, i, l) => i && l[i - 1][0] <= at && p[0] >= at), 'a train can pass');
  assert.ok(lines[0].at(-1)[0] - lines[0][0][0] < 3700, 'and need not start kilometres away');
  if (at > 100 && at < L - 100) { let n = 0; for (const _ of layer.draw({ quad: (...c) => { if (abs(c[0][0] - x) < 60) n++; }, conc: () => [0, 0] }, x, 0, 1500, false)); assert.ok(n > 100, `walls at ${x} m`); quads = Math.max(quads, n); }
  assert.equal(opened.length, 1);
}
assert.ok(layer.laid[0].cover.every(c => c >= 0), 'both portals known by the end');
px = 5000; assert.equal((await (async () => { layer.begin(5000, 300, 1500, []); return layer.lay(5000, 300, 1500); })()).length, 0, 'nothing for someone on the hill above');

// The memory itself: what was seen beats what was asked
const m = createMemory({ ask: async () => [50, 1], lift: 0 }), t = { id: 1, tracks: [[[0, 0], [100, 0]]] };
m.want(t, 0); m.seen(t, 0, 7, 12); await new Promise(r => setTimeout(r, 0)); assert.deepEqual(m.get(t, 0), { y: 7, cover: 12, seen: true });
console.log('rail-bore-long ok: 10 km ridden, floor from', ya.toFixed(1), 'to', yb.toFixed(1));
