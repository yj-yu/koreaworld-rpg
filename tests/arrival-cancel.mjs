// Use the actual movement boundary. The phone charges at onMove, after the last
// ground load but before the rest of the scenery. An aborted taxi must not move.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const code = main.slice(main.indexOf('let changingWorld ='), main.indexOf('\n// A place that is not on screen'));
const noop = () => {};
async function arrive(wait, action) {
  const ac = new AbortController(), gate = Promise.withResolvers(), entered = Promise.withResolvers();
  const st = { mode: 'walk', flyVel: { set: noop } }, P = { x: 3, z: 8, set(x,y,z) { Object.assign(this, { x, y, z }); } };
  let paid = 0, stops = 0, valid;
  function hold(live) { valid = live; entered.resolve(); return gate.promise; }
  const ctx = {
    st, P, performance, console, R: {}, camera: {}, coll: {}, inCore: () => false,
    border: { needed: () => wait === 'border', travel: () => hold() },
    streamer: { groundReady: () => wait !== 'ground', ensureArrivalGround: () => hold(), update: noop },
    scene: { userData: { prepareCoast: (x,z,live) => wait === 'coast' ? hold(live) : null } },
    trip: { stop: () => stops++ }, autoFly: {}, fleet: { stowParachute: noop }, Mh: Math.hypot,
    settleArrival: noop, surfaceAt: noop, syncP: noop, velVec: { set: noop }, updateHud: noop,
    traffic: { onTeleport: noop }, zones: { update: noop }, quests: null, subway: {},
    ensureZones: () => wait === 'zones' ? hold() : undefined, ensureLandmarks: noop,
    landmarks: { update: noop }, clock: {}, map: { drawMini: noop },
  };
  const [go, next] = runInNewContext(code + '\n[teleport, () => ++travelId]', ctx);
  if (action === 'already') ac.abort();
  const moving = go(20, 40, wait === 'coast', { signal: ac.signal, onMove: () => paid++ });
  if (wait) {
    await entered.promise;
    if (action === 'replace') next();
    else if (action === 'cancel') ac.abort();
    gate.resolve(true);
  }
  const result = await moving;
  const moved = !action || wait === 'zones';
  assert.deepEqual([P.x, P.z, !!st.tpFrom, paid], moved ? [20,40,true,1] : [3,8,false,0], [wait,action].join(' '));
  assert.equal(result === false, !!action);
  if (valid) assert.equal(valid(), !action, 'coast placement still belongs to this ride');
  if (action === 'already' || wait === 'border' && action) assert.equal(stops, 0);
}

await arrive(null, 'already');
for (const wait of ['coast', 'ground', 'border', 'zones'])
  for (const action of ['cancel', 'replace', null]) await arrive(wait, action);
console.log('Taxi cancellation and supersession around ground, coast and movement commit OK');
