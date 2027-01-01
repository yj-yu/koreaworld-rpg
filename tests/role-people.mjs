// People at a post: police uniforms, and the busker, local heroes, road flagger and checkpoint officer (public/npc/role-people.js). Checks the
// uniform on many officers (no civilian pattern left), what the hands do, and that people come in and leave with the player without leaking.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { personDouble } from './helpers/person-double.mjs';

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const three = await import('../src/three-ns.js'); // the game's own namespace: a class it leaves out must fail here
globalThis.__koopLib = { THREE: { ...three } };
let alive = 0;
const avatar = { makeDouble: async (...a) => { const d = personDouble(a[0], { id: a[1]?.id }), off = d.dispose; alive++; d.opts = a[1]; d.dispose = () => { alive--; off(); }; return d; } };
const scene = new THREE.Scene();
globalThis.__game = { avatar, ensureAvatar: async () => avatar, scene, st: { pos: { x: 0, z: 0 } }, npc: { nearAv: { ownShade: true } } };

// ---- 1. every officer wears the uniform ----
const CD = await import('../public/npc/citizen-double.js'), look = await import('../public/avatar/look.js');
const seen = new Set();
for (let i = 0; i < 400; i++) {
  const uuid = 'patrol-' + i, seed = look.hashOf(uuid), profile = look.archAvatar({ uuid, age: 21 + seed % 42 }, 'kr-office-' + (seed & 256 ? 'f' : 'm'));
  const { gear } = CD.policeWear(profile, look);
  assert.ok(!profile.trim, uuid + ' keeps a civilian pattern');
  assert.equal(profile.colors.top, CD.POLICE_TOP);
  assert.ok(gear.hat[0] === 'duty' && gear.chest.includes('badge') && gear.chest.includes('police'));
  seen.add([profile.body, profile.face, profile.brow, profile.acc.glasses?.[0]].join());
}
assert.ok(seen.size > 60, 'officers keep their own faces: ' + seen.size);

for (const id of ['patrol-1', 'patrol-2', 'patrol-3', 'patrol-5']) {
  const n = { o: new THREE.Group() }; await CD.loadCitizen(n, id, CD.POLICE_TOP); assert.ok(n.d && !n.failed && n.head && n.height > 1.4);
  assert.ok(n.d.opts.gear.hat[0] === 'duty' && n.d.opts.id === id); n.d.step(.1, 0); CD.releaseCitizen(n); CD.releaseCitizen(n);
}
assert.equal(alive, 0);
{ // a bus driver keeps the coloured jacket without the civilian pattern, a pulled-out driver keeps their own clothes
  const n = { o: new THREE.Group() }; await CD.loadCitizen(n, 'driver-bus', '#597996');
  assert.ok(!n.d.profile.trim && n.d.profile.colors.top === '#597996' && !n.d.opts.gear); CD.releaseCitizen(n);
}

// ---- 2. people at their posts ----
const RP = await import('../public/npc/role-people.js');
{ // the library bundle has not arrived yet: wait quietly instead of throwing every frame
  const lib = globalThis.__koopLib; globalThis.requestAnimationFrame = () => 0; globalThis.__koopLib = undefined;
  const s = { key: 'early', role: 'driver', x: 0, y: 0, z: 0, yaw: 0 }, off = RP.place(s); RP.tick(1 / 60); assert.ok(!s.n); off(); globalThis.__koopLib = lib;
}
const R = 340; // how far away people are still built (FAR in role-people.js)
let loops = 0; globalThis.requestAnimationFrame = () => ++loops; // frames are stepped by hand below
const pos = globalThis.__game.st.pos, settle = async s => { for (let i = 0; i < 400 && !s.shown && !s.failed; i++) await new Promise(r => setTimeout(r, 5)); };
const parts = new Set(data('../avatar-assets/manifest.json').parts.map(p => p.id));
for (const [i, role] of Object.keys(RP.WEAR).entries()) {
  const events = [], s = { key: 'test-' + role, role, x: 40, y: 5, z: -30, yaw: .7, side: i % 2 ? 1 : -1, color: 0x5d8a3f, greet: role === 'vendor', onShow: on => events.push(on) };
  Object.assign(pos, { x: 40 + R + 5, z: -30 });
  const off = RP.place(s);
  RP.tick(1 / 60); assert.ok(!s.n, role + ' came in too early');
  pos.x = 43; RP.tick(1 / 60); await settle(s);
  assert.deepEqual(events, [true], role); assert.ok(s.n.o.parent === scene && s.n.o.position.y === 5);
  const p = s.n.d.profile; for (const k of ['head', 'top', 'legs', 'feet']) assert.ok(parts.has(p[k]), role + ' ' + p[k]);
  const does = { busker: 'guitar', flagger: 'baton', police: 'baton', gardener: 'broom' }[role]; assert.ok(!does || s.n.d.acts.playing(does), role + ' has nothing to do');
  for (let k = 0; k < 90; k++) {
    RP.tick(1 / 30);
    for (const o of Object.values(s.n.d.joints)) assert.ok(Number.isFinite(o.quaternion.w) && Math.abs(o.quaternion.length() - 1) < 1e-3, role + ' ' + o.name);
  }
  s.n.o.updateMatrixWorld(true);
  const local = name => s.n.o.worldToLocal(s.n.o.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
  if (role === 'busker') { const L = local('WristL'), R = local('WristR'); assert.ok(L.x > R.x + .15 && L.y > .9 && L.z > .1 && R.z > .05, 'both hands on the guitar ' + [L.toArray(), R.toArray()]); }
  if (role === 'flagger' || role === 'police') { const w = local(s.side > 0 ? 'WristL' : 'WristR'), o = local(s.side > 0 ? 'WristR' : 'WristL'); assert.ok(w.y > 1 && w.y > o.y + .15 && Math.sign(w.x) === s.side, 'the baton is up on the open side ' + w.toArray()); }
  if (role === 'vendor') { const want = Math.atan2(pos.x - s.x, pos.z - s.z); assert.ok(Math.abs(s.n.o.rotation.y - want) < .1, 'turns to the visitor'); }
  // walks away: inside the hold band the person stays, past it the simple figure is back
  pos.x = 40 + R + RP.HOLD - 2; RP.tick(1 / 60); assert.ok(s.n);
  pos.x = 40 + R + RP.HOLD + 2; RP.tick(1 / 60); assert.ok(!s.n && !scene.getObjectByName('role-person')); assert.deepEqual(events, [true, false]);
  assert.equal(alive, 0, role + ' leaked an avatar');
  // taken down while the avatar is still loading: nothing appears later
  pos.x = 41; RP.tick(1 / 60); off(); await new Promise(r => setTimeout(r, 60));
  assert.ok(!scene.getObjectByName('role-person') && !RP.people().length && alive === 0);
}
// The near body takes over the same officer. Its temporary fitting group must leave the contact list.
{
  const { everybody } = await import('../public/npc/anybody.js');
  const was = everybody.size;
  globalThis.__game.npc.nearAv.ownShade = false;
  for (let i = 0; i < 3; i++) {
    const s = { key: 'post', role: 'police', x: pos.x + 2, z: pos.z, y: 0, yaw: 0, side: 1 };
    const off = RP.place(s);
    RP.tick(1 / 60); await settle(s);
    const first = s.n.d;
    assert.ok(first.opts.lite);
    RP.tick(1 / 60); await new Promise(r => setImmediate(r));
    assert.ok(first.gone && !s.n.d.opts.lite && !s.n.d.gone);
    assert.equal(alive, 1);
    assert.equal(everybody.size, was + 1);
    off();
    assert.equal(alive, 0);
    assert.equal(everybody.size, was);
  }
  const s = { key: 'depart', role: 'police', x: pos.x + 2, z: pos.z, y: 0, yaw: 0, side: 1 };
  const off = RP.place(s);
  RP.tick(1 / 60); await settle(s);
  const make = avatar.makeDouble;
  let builds = 0;
  avatar.makeDouble = (...args) => { builds++; return make(...args); };
  try {
    RP.tick(1 / 60); off(); await new Promise(r => setImmediate(r));
    assert.equal(builds, 0, 'left before fitting');
    assert.equal(alive, 0); assert.equal(everybody.size, was);
  } finally { avatar.makeDouble = make; off(); }
}
assert.ok(loops > 0);
console.log(`[PASS] 400 officers in uniform (${seen.size} faces), cap covers the hair; ${Object.keys(RP.WEAR).length} roles come in, hold their tools and leave cleanly`);
process.exit(0);
