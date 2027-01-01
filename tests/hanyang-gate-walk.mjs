// node tests/hanyang-gate-walk.mjs
// Walk through Sungnyemun and Heunginjimun with the walking controller of the game, and into their stone from the side.
// hanyang-gates.mjs checks the model. This checks the walls the player meets, which have to turn with the gate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';

const IDS = ['sungnyemun', 'heunginjimun'];
const catalog = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)));
catalog.meta = catalog.meta.filter(m => [...IDS, 'hyperion'].includes(m.id));
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) }) }) };
const { createLandmarkManager, HANYANG_GATE_SPECS } = await import('../src/landmarks/index.js');
const flat = () => 0, noop = () => {}, lm = createLandmarkManager({ scene: new Scene(), heightAt: flat });

for (const id of IDS) {
  const gate = lm.get(id), { ry, baseW, baseD, passW } = HANYANG_GATE_SPECS[id], c = Math.cos(ry), s = Math.sin(ry);
  assert.ok(gate.footprints.length >= 2, id + ' has its two stone blocks');
  const coll = new ChunkCollider(); coll.addExtra(gate.footprints);
  /** run from (across, along) in the frame of the gate for `metres`, heading along the passage (way 1 or -1) or across it: the place in that frame */
  const run = (u, v, way, across, metres) => {
    const pos = new Vector3(gate.x + c * u + s * v, 0, gate.z - s * u + c * v), person = new Group();
    for (const k of ['la', 'ra', 'll', 'rl']) person.userData[k] = new Group();
    // The camera looks along -z at yaw 0, and at -u after a quarter turn.
    const st = { pos, vy: 0, yaw: 0, walkPhase: 0, onGround: true, mode: 'walk', camYaw: ry + (across ? Math.PI / 2 * way : way > 0 ? 0 : Math.PI) };
    const { updateWalk } = createWalking([coll, st, {}, {}, new Set(['KeyW', 'ShiftLeft']), new Vector3()], [flat, flat, noop, () => person, noop, noop, noop], { t: [], lsK: [] });
    for (let i = 0; i < metres / 5 * 60; i++) updateWalk(1 / 60);
    const x = pos.x - gate.x, z = pos.z - gate.z; return [x * c - z * s, x * s + z * c];
  };
  const far = baseD / 2 + 4;
  for (const way of [1, -1]) {
    for (const u of [0, passW / 2 - .8, .8 - passW / 2]) {
      const [a, b] = run(u, way * far, way, false, 2 * far);
      assert.ok(-way * b > far - 1, `${id}: stopped in the passage at ${a.toFixed(2)}, ${b.toFixed(2)}`);
      assert.ok(Math.abs(a - u) < .05, `${id}: pushed ${(a - u).toFixed(2)} m aside in a straight passage`);
    }
    // the stone beside the passage stays shut, in front and at the end of the base
    const front = run(way * (passW / 2 + 4), way * far, way, false, 2 * far);
    assert.ok(way * front[1] > baseD / 2, `${id}: ran into the stone to ${front.map(n => n.toFixed(2))}`);
    const end = run(way * (baseW / 2 + 4), 0, way, true, 8);
    assert.ok(way * end[0] > baseW / 2, `${id}: ran into the end of the base to ${end.map(n => n.toFixed(2))}`);
  }
  // No wall in the air: just off a corner of the base the ground is free, where a box square to the map reached out.
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const u = a * (baseW / 2 + 1), v = b * (baseD / 2 + 1), [p, q] = run(u, v, b, false, 0.1);
    assert.ok(Math.hypot(p - u, q - v) < .2, `${id}: pushed away from open ground at ${u}, ${v}`);
  }
}

// The three Hyperion towers stand 10 to 11 degrees off the map: their walls keep the width of the towers.
const towers = catalog.specs.HYPERION_TOWERS, prints = lm.get('hyperion').footprints;
assert.equal(prints.length, towers.length);
for (const [i, [, , w, d]] of towers.entries()) {
  const p = prints[i].pts, side = (a, b) => Math.hypot(p[a * 2] - p[b * 2], p[a * 2 + 1] - p[b * 2 + 1]);
  assert.ok(Math.abs(side(0, 1) - w - 5) < .01 && Math.abs(side(1, 2) - d - 5) < .01, 'tower ' + i + ' is wider in the game than on the map');
}
console.log('hanyang-gate-walk ok: both gates open from both sides, stone closed beside the passage');
