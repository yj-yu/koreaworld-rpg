import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, poseAt, STAY, OUT } from '../public/harbours/service.js';

// Resume after the last quay frames went missing, before any fare was collected.
async function resume(line, end, outcome) {
  const pos = new THREE.Vector3(), charges = [], advances = [], loads = [];
  let time = OUT + 4, requests = 0, provider, release;
  const purse = new Promise(resolve => { release = resolve; });
  globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12,
    cruise: { pose() {}, hide() {} },
    interact: { register(p) { provider ??= p; } },
    ensureQuests() { requests++; return purse; },
    npc: { advClock(n) { advances.push(n); } },
    teleport(x,z) { loads.push([x,z]); pos.set(x,0,z); },
    streamer: { hasTerrainAt: () => true },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  api.clock.now = () => 1000 * (line.shift + line.P * 5 + time);
  const tick = (dt = .016) => api.update(dt,pos,12);
  const actions = () => {
    const out = [];
    provider.near(pos.x,pos.z,out);
    return out.filter(a => a.kind === 'deck');
  };
  try {
    const p = poseAt(line,end,api.now(line));
    pos.set(p.x,4,p.z);
    tick();
    const from = api.ride.P, to = api.ports.find(q => q.l === line && q.e !== end);
    assert.equal(from.e,end);
    assert.equal(requests,0);
    const crossing = STAY + line.T + 1;
    time = outcome === 'missed' ? crossing : STAY + 1;
    tick();
    if (outcome !== 'missed') {
      tick();
      assert.equal(requests,1);
      assert.deepEqual(actions(),[]);
      if (outcome === 'late') {
        time = crossing;
        tick();
        assert.deepEqual(actions(),[]);
      }
      assert.equal(api.jump,null);
      assert.deepEqual(advances,[]);
      release({
        stats: () => ({ won: outcome === 'broke' ? 0 : 2e6 }),
        addWon(n) { charges.push(n); return outcome !== 'declined'; },
      });
      await new Promise(setImmediate);
      tick();
    }
    const paid = outcome === 'paid' || outcome === 'late';
    if (outcome === 'paid') {
      const [skip] = actions();
      assert.equal(await skip.run(),true);
      assert.equal(await skip.run(),false);
    }
    assert.equal(api.jump?.to,paid ? to : from);
    if (!paid) assert.equal(api.jump.local,true);
    tick(.7);
    await new Promise(setImmediate);
    tick(21);
    assert.equal(requests,Number(outcome !== 'missed'));
    assert.equal(charges.length,Number(paid || outcome === 'declined'));
    if (charges.length) assert.ok(charges[0] < 0);
    assert.deepEqual(advances,paid ? [line.min] : []);
    assert.equal(loads.length,1);
    if (!paid) assert.deepEqual(loads[0],from.at);
    assert.equal(api.ticket,null);
  } finally { api.dispose(); }
}

const previous = globalThis.__game;
try {
  for (const line of lines) for (const end of [0,1]) {
    for (const outcome of ['paid','late','broke','declined','missed']) await resume(line,end,outcome);
  }
} finally {
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
console.log('[PASS] missed ferry fare checks at',lines.length * 2,'berths');
