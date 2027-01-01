// A full client restart is not being simulated here. Only the shared clock
// advances while a paid traveller's tab is suspended on a real game route.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, poseAt, STAY, OUT, IN } from '../public/harbours/service.js';

async function board(line, end) {
  const pos = new THREE.Vector3(), debits = [], advances = [], loads = [];
  const g = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    npc: { advClock(n) { advances.push(n); } },
    ensureQuests: async () => ({
      stats: () => ({ won: 1000000 }),
      addWon(n) { debits.push(n); return true; },
    }),
    teleport(x,z,prepared) { loads.push([x,z,prepared]); pos.set(x,0,z); },
    streamer: { hasTerrainAt: () => true },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  let time;
  api.clock.now = () => time * 1000;
  const seek = (u, cycles = 0) => { time = line.shift + (5 + cycles) * line.P + u; };
  const tick = (dt = .016) => api.update(dt,pos,12);
  const port = e => api.ports.find(q => q.l === line && q.e === e);
  const from = port(end), to = port(1-end);
  seek(OUT + 10);
  await api.buy(from);
  const p = poseAt(line,end,api.now(line));
  pos.set(p.x + Math.cos(p.yaw),3,p.z - Math.sin(p.yaw));
  tick();
  assert.equal(api.ride?.P.id,from.id);
  assert.equal(api.ticket?.e,end);
  assert.equal(debits.length,1);
  assert.ok(debits[0] < 0);
  return {api,pos,seek,tick,to,from,debits,advances,loads};
}

async function transfer(line,end) {
  const {api,seek,tick,to,pos,loads,debits,advances} = await board(line,end);
  try {
    // Departure and the sea transfer both happened in the background.
    seek(STAY + line.T + 5);
    tick();
    assert.equal(api.jump?.to.id,to.id);
    tick(.7);
    const p = poseAt(line,to.e,api.now(line));
    assert.deepEqual(loads,[[p.x,p.z,true]]);
    await Promise.resolve();
    await Promise.resolve();
    tick(1.3);
    assert.equal(api.jump,null);
    assert.equal(api.ride.P.id,to.id);
    assert.equal(api.ticket,null);
    assert.ok(Math.hypot(pos.x-p.x-Math.cos(p.yaw),pos.z-p.z+Math.sin(p.yaw)) < .0001);
    // Background again on the first rendered frame after the cut.
    // The arrival gangway has already closed. Don't leave on a return trip.
    seek(STAY - IN + 2,1);
    tick();
    assert.equal(api.jump?.to.id,to.id);
    assert.equal(api.jump?.ashore,true);
    tick(.7);
    assert.deepEqual(loads[1],[...to.at,true]);
    assert.deepEqual(advances,[line.min]);
    assert.equal(debits.length,1);
  } finally { api.dispose(); }
}

async function wholeSailing(line,end) {
  const {api,seek,tick,to,loads,debits,advances} = await board(line,end);
  try {
    // The next ship is at exactly the same berth, but the traveller is due
    // on the opposite shore. Further cycles must not multiply the fare.
    seek(OUT + 10,2);
    tick();
    assert.equal(api.jump?.to.id,to.id);
    assert.equal(api.jump?.ashore,true);
    tick(.7);
    tick(.2);
    assert.deepEqual(loads,[[...to.at,true]]);
    assert.deepEqual(advances,[line.min]);
    assert.equal(debits.length,1);
  } finally { api.dispose(); }
}

const previous = globalThis.__game;
try {
  for (const line of lines) for (const e of [0,1]) {
    await transfer(line,e);
    await wholeSailing(line,e);
  }
  // If the fade also spans a cycle, the incoming ship can be in the
  // identical pose again. The old ticket takes us to shore, not that ship.
  {
    const line = lines.find(l => l.id === 'cruise');
    const {api,seek,tick,to,loads,advances} = await board(line,0);
    try {
      seek(STAY + line.T + 5);
      tick();
      assert.equal(api.jump?.ashore,false);
      seek(STAY + line.T + 5,1);
      tick(.7);
      assert.deepEqual(loads,[[...to.at,true]]);
      assert.deepEqual(advances,[line.min]);
    } finally { api.dispose(); }
  }
  // A ticket is still valid after stepping off. A player on the quay
  // should stay there, even within the old long-hitch recovery radius.
  const line = lines.find(l => l.id === 'yeondo');
  const {api,pos,from,tick,seek,loads,advances} = await board(line,1);
  try {
    pos.x += 35;
    const saved = pos.clone();
    seek(STAY + line.T + 2);
    tick();
    assert.equal(api.ride,null);
    assert.equal(api.jump,null);
    assert.equal(api.ticket.e,from.e);
    assert.deepEqual(pos,saved);
    assert.deepEqual(loads,[]);
    assert.deepEqual(advances,[]);
  } finally { api.dispose(); }
} finally {
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
console.log('[PASS]',lines.length*2,'coastal departures after missed sailing, transfer and disembarkation');
