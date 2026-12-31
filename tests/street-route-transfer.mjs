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

// Run the actual polling loop on a manual clock. A slow regional download
// may finish after a new door, a mode switch or a failed worker restart.
{
  const original = { setInterval, clearInterval, performance, Worker };
  let tick, now = 0, changes = 0;
  const tasks = [];
  globalThis.performance = { now: () => now };
  globalThis.setInterval = cb => { tick = cb; return 1; };
  globalThis.clearInterval = () => { tick = null; };
  globalThis.Worker = class {
    constructor() { tasks.push(this); }
    postMessage(data) { if (!data.base) this.request = data; }
    terminate() { this.ended = true; }
    finish() {
      this.onmessage({ data: { way: { pts: [[0, 0], this.request.to], len: 120, end: 0 } } });
    }
  };
  const goal = { x: 120, z: 0, walkTo: { x: 100, z: 0 } };
  const network = { sets: [], key: 1 };
  const map = { phoneGoal: goal, network: () => network, streetChanged: () => ++changes };
  const st = { pos: { x: 0, z: 0 }, mode: 'walk' };
  const world = { map, st };
  function advance(ms) { now += ms; tick(); }
  try {
    follow(world);
    assert.deepEqual(tasks[0].request.to, [100, 0]);
    goal.walkTo.x = 110;
    tasks[0].finish();
    assert.equal(map.street(goal), null);
    assert.equal(changes, 0);
    advance(4000);
    assert.deepEqual(tasks[1].request.to, [110, 0]);
    st.mode = 'drive';
    advance(500);
    assert.ok(tasks[1].ended);
    advance(3500);
    assert.deepEqual(tasks[2].request.to, [120, 0]);
    tasks[1].finish();
    tasks[1].onerror();
    assert.ok(!tasks[2].ended);
    tasks[2].finish();
    assert.equal(map.street(goal).rev, 1);
    network.key++;
    advance(4000);
    assert.equal(map.street(goal), null);
    tasks[3].onmessageerror();
    advance(3500);
    assert.equal(tasks.length, 4);
    advance(500);
    assert.equal(tasks.length, 5);
    advance(30000);
    assert.ok(tasks[4].ended);
    advance(8000);
    tasks[5].finish();
    assert.equal(map.street(goal).rev, 2);
    assert.equal(changes, 3);
    map.phoneGoal = null;
    advance(500);
    assert.equal(tick, null);
    assert.equal(map.street(goal), null);
  } finally {
    map.phoneGoal = null;
    follow(world);
    Object.assign(globalThis, original);
  }
}
console.log('street route transfer ok');
