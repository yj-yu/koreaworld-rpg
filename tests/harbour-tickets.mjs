import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { createSolids, SHAPES } from '../public/traffic-ext/moving-solids.js';
import { lines, poseAt, STAY, OUT, IN } from '../public/harbours/service.js';

// A paid passenger may leave a counter to visit another port before sailing.
// Check actual purse debits, including opposite trips and neighbouring lines.
async function roundTrip(line, end, interrupt = '') {
  const pos = new THREE.Vector3(), debits = [];
  const loads = [], advances = [];
  const game = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    ensureQuests: async () => ({
      stats: () => ({ won: 1000000 }),
      addWon(n) { debits.push(n); return true; },
    }),
    npc: { advClock: minutes => advances.push(minutes) },
    teleport(x,z) { loads.push([x,z]); pos.set(x,0,z); },
    streamer: { hasTerrainAt: () => true },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  const seek = (l,u,cycle = 5) => { api.clock.now = () => (l.shift + cycle * l.P + u) * 1000; };
  const tick = (dt = .016) => api.update(dt,pos,12);
  const from = api.ports.find(p => p.l === line && p.e === end);
  const to = api.ports.find(p => p.l === line && p.e !== end);
  async function buy(p) {
    seek(p.l,OUT + 10);
    await api.buy(p);
  }
  try {
    for (const p of api.ports) await buy(p);
    const n = api.ports.length;
    assert.equal(debits.length,n);
    await buy(from);
    await buy(to);
    assert.equal(debits.length,n,'buying a return ticket discarded another paid fare');

    seek(line,OUT + 10);
    const p = poseAt(line,end,api.now(line));
    pos.set(p.x,3,p.z);
    tick();
    assert.equal(api.ride?.P,from);
    seek(line,STAY + line.T + 5);
    tick();
    assert.equal(api.jump?.to,to);
    if (interrupt) {
      const ticket = from.ticket;
      const loading = interrupt === 'loading';
      if (loading) tick(.7);
      if (interrupt === 'drive') game.st.mode = 'drive';
      else if (interrupt === 'session') globalThis.__game = { ...game };
      else if (interrupt === 'dispose') api.dispose();
      else game.st = { ...game.st, pos: new THREE.Vector3(100,3,100) };
      const rider = globalThis.__game.st, before = rider.pos.clone();
      await Promise.resolve();
      await Promise.resolve();
      api.update(.7,rider.pos,12);
      api.update(21,rider.pos,12);
      assert.equal(api.jump == null,true,interrupt + ': stale transfer');
      assert.equal(api.ride == null,true,interrupt + ': inherited passenger');
      assert.deepEqual(rider.pos,before,interrupt);
      assert.equal(loads.length,Number(loading));
      assert.deepEqual(advances,loading ? [line.min] : []);
      assert.ok(ticket && from.ticket === ticket,'interrupted ticket lost');
      assert.equal(debits.length,n);
      return;
    }
    tick(.7);
    await Promise.resolve();
    await Promise.resolve();
    tick(1.3);
    assert.equal(api.ride?.P,to);

    // Resume after the arrival gangway closes. This local landing is
    // still part of our outbound trip, not the paid return crossing.
    seek(line,STAY - IN + 2,6);
    tick();
    assert.equal(api.jump?.local,true);
    tick(.7);
    tick(21);
    assert.equal(api.jump,null);
    assert.equal(api.ride,null);
    for (const q of api.ports) if (q !== from) await buy(q);
    assert.equal(debits.length,n,'landing consumed an unused fare');
    await buy(from);
    assert.equal(debits.length,n + 1,'only a new outbound trip needs another fare');
    assert.equal(debits[n],debits[api.ports.indexOf(from)]);
  } finally { if (interrupt !== 'dispose') api.dispose(); }
}

// The harbour update runs before the moving hull. A hitch must move the
// passenger exactly once, including when the two deck footprints overlap.
async function resumeOnDeck(id, start, elapsed, ahead, jump) {
  const pos = new THREE.Vector3();
  const st = { pos, mode:'walk', yaw:0, camYaw:0 };
  globalThis.__game = { st, hour:12 };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene:new THREE.Scene(), boats });
  const port = api.ports.find(p => p.id === id), line = port.l;
  const solids = createSolids(), hull = solids.add(SHAPES.coastalFerry);
  const seek = u => {
    api.clock.now = () => (line.shift + 5 * line.P + u) * 1000;
    return poseAt(line, port.e, api.now(line));
  };
  const move = p => solids.move(hull, Math.fround(p.x), 0, Math.fround(p.z),
    Math.sin(p.yaw), Math.cos(p.yaw));
  try {
    seek(OUT + 10);
    await api.buy(port);
    const a = seek(start);
    move(a);
    pos.set(a.x + ahead * Math.sin(a.yaw), 3, a.z + ahead * Math.cos(a.yaw));
    api.update(.016,pos,12);
    assert.equal(api.ride?.P.id,id);
    assert.equal(solids.topOf(hull,pos.x,pos.z,3.3),3);

    const b = seek(start + elapsed);
    api.update(.016,pos,12);
    move(b);
    const offset = Math.hypot(pos.x - b.x - ahead * Math.sin(b.yaw),
      pos.z - b.z - ahead * Math.cos(b.yaw));
    assert.ok(offset < .04, id + ' moved passenger off their deck position by ' + offset);
    assert.equal(solids.topOf(hull,pos.x,pos.z,3.3),3);
    assert.equal(api.ride?.P.id,id);
    assert.ok(Math.abs(api.ride.at[2] - ahead) < .04, id + ' lost the deck offset');
    assert.equal(!!st.carried,!jump, id + ' ordinary carry is owned by the hull');
    assert.ok(Math.abs(st.yaw - (b.yaw - a.yaw)) < 1e-6);
    assert.equal(st.camYaw,st.yaw);
  } finally { api.dispose(); }
}

const previous = globalThis.__game;
try {
  await resumeOnDeck('mokpo',208.25,1.9,-18,true); // diagonal 14.31 m, hull skips carry
  await resumeOnDeck('baengnyeong',231.75,1.5,-18,false); // nearly straight 16.05 m
  await resumeOnDeck('mokpo',208.25,.016,0,false);
  for (const line of lines) for (const end of [0,1]) await roundTrip(line,end);
  for (const interrupt of ['replace','drive','session','loading','dispose'])
    await roundTrip(lines[0],0,interrupt);
  console.log('harbour ticket continuity:',lines.length * 2,'directions');
} finally { globalThis.__game = previous; }
