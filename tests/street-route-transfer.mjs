// node tests/street-route-transfer.mjs
// Drive the real sender and worker with structured-clone detachment and an offline SKRR tile.
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { follow } from '../public/nav/street-route.js';

const queue = [];
let current;
globalThis.document = { baseURI: 'https://game.invalid/' };
globalThis.Worker = class {
  constructor() { current = this; }
  postMessage(message, transfer) {
    const fields = message.base ? message.base.flatMap(s => [s.flat, s.ends]) :
      [message.local.flat, message.local.ends, message.local.flags];
    assert.deepEqual(transfer, fields.map(a => a.buffer));
    queue.push(structuredClone(message, { transfer }));
    assert.ok(fields.every(a => !a.byteLength));
  }
  terminate() { this.ended = true; }
};
const reply = [];
globalThis.self = { postMessage: m => reply.push(m) };
await import('../public/nav/street-route-worker.js');

const source = Float32Array.of(3, 6, 0, 0, 30, 10);
const atlas = [[3, 8, 60, 20, 120, 10, 180, 20]];
const net = {
  key: 1, kr: atlas, sets: [{ roads: [source], ow: '2' }, { roads: atlas, reach: 600 }],
  atlas: { rTiles: [12, 10] }, url: f => f,
};
const start = { x: 192250.1, z: 160250.2 }, end = { x: 192300.3, z: 160250.2 };
const walkTo = { x: end.x - 24, z: end.z };
end.walkTo = walkTo;
const map = { phoneGoal: end, network: () => net };
const game = {
  map, st: { mode: 'drive', car: { pos: start, yaw: -Math.PI / 2 } },
  streamer: { roadWaysAround: () => [{ c: 4, w: 6, f: 2, bridge: true, pts: [[20, 0], [80, 20]] }] },
};
try {
  follow(game);
  assert.equal(queue.length, 2);
  assert.equal(source.byteLength, 24, 'never transfer buffers owned by the map');
  assert.deepEqual(queue[0].base[0].flat, source);
  assert.equal(queue[0].base[0].ow, '2');
  assert.deepEqual([...queue[0].base[1].flat], atlas[0]);
  assert.equal(queue[0].base[1].regional, true);
  assert.deepEqual([...queue[0].base[1].ends], [8]);
  const plan = queue[1];
  assert.deepEqual(plan.to, [end.x, end.z], 'drive to the road pin');
  assert.deepEqual([...plan.local.flags], [3]);
  assert.deepEqual([...plan.local.flat], [4, 6, 20, 0, 80, 20]);
  assert.deepEqual(plan.tiles, [[12, 10, 'https://game.invalid/korea/r_12_10.bin']]);
  await self.onmessage({ data: queue[0] });

  // A single eastbound road in the first 500 m cell. At this distance from
  // Seoul a Float32 round trip would change the exact decimetre pins.
  const header = 4104, bytes = Buffer.alloc(header + 16);
  bytes.write('SKRR');
  bytes.writeUInt32LE(header, 4);
  for (let i = 8; i < header; i += 4) bytes.writeUInt32LE(bytes.length, i);
  bytes.writeUInt16LE(1, header);
  bytes[header + 2] = 3;
  bytes[header + 3] = 2;
  bytes.writeUInt16LE(2, header + 6);
  [1, 2, 503, 2].forEach((v, i) => bytes.writeInt16LE(v, header + 8 + 2 * i));
  globalThis.fetch = async url => url === plan.rounds ? new Response(null, { status: 404 }) : new Response(deflateRawSync(bytes));
  await self.onmessage({ data: plan });
  const hit = reply.shift();
  assert.deepEqual(hit.way.pts, [plan.from, plan.to]);
  assert.ok(Math.abs(hit.way.len - 50.2) < 1e-6);
  await self.onmessage({ data: { ...plan, from: plan.to, to: plan.from } });
  assert.equal(reply.shift().way, null, 'regional one-way flags survive decoding');

  // Moving the first cell boundary by two bytes makes the record run into
  // the following slot. A corrupt optional pack must contribute no partial road.
  bytes.writeUInt32LE(bytes.length - 2, 8);
  await self.onmessage({ data: plan });
  assert.equal(reply.shift().way, null);
  current.onmessage({ data: hit });
  assert.ok(current.ended);
  assert.equal(map.street(end).end, 0);

  game.st = { mode: 'walk', pos: start };
  map.phoneGoal = { ...end };
  follow(game);
  const onFoot = queue.at(-1);
  assert.equal(onFoot.options.mode, 'walk');
  assert.deepEqual(onFoot.to, [walkTo.x, walkTo.z], 'walk to the entrance');
  assert.deepEqual([...onFoot.local.flags], [3]);
} finally {
  map.phoneGoal = null;
  follow(game);
}
console.log('street route transfer ok');
