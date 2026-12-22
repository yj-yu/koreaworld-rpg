// People at a post: police uniforms, and the busker, local heroes, road flagger and checkpoint officer (public/npc/role-people.js) built from
// the real avatar parts. Checks the uniform on many officers (no civilian pattern left), the hat over the hair, the badge on the shirt,
// the hands on the tool, and that people come in and leave with the player without leaking.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
const three = await import('../src/three-ns.js'); // the game's own namespace: a class it leaves out must fail here
globalThis.__koopLib = { THREE: { ...three }, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(data('world-static.json').avatarUi);
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
let alive = 0;
const avatar = { makeDouble: async (...a) => { const d = await mgr.makeDouble(...a), off = d.dispose; alive++; d.dispose = () => { alive--; off(); }; return d; } };
const scene = new THREE.Scene();
globalThis.__game = { avatar, ensureAvatar: async () => avatar, scene, st: { pos: { x: 0, z: 0 } } };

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

const v = new THREE.Vector3(), acc = o => { const r = []; o.traverse(m => { if (m.name === 'avatar-acc') r.push(m); }); return r; };
for (const id of ['patrol-1', 'patrol-2', 'patrol-3', 'patrol-5']) {
  const n = { o: new THREE.Group() };
  await CD.loadCitizen(n, id, CD.POLICE_TOP);
  assert.ok(n.d && !n.failed);
  n.d.step(.1, 0); n.o.updateMatrixWorld(true);
  const [hat, chest] = acc(n.o).sort((a, b) => b.getWorldPosition(new THREE.Vector3()).y - a.getWorldPosition(v).y);
  for (const m of [hat, chest]) assert.ok(m.geometry.attributes.position.array.every(Number.isFinite) && m.geometry.attributes.position.count < 1600 * 3);
  // the hat: no hair vertex sticks out above its brim line
  const hb = new THREE.Box3().setFromObject(hat, true), hc = hb.getCenter(new THREE.Vector3());
  let out = 0, hair = 0;
  n.o.traverse(m => {
    if (!m.isSkinnedMesh || !m.visible) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); if (v.y > hc.y) { hair++; if (v.y > hb.max.y || v.x > hb.max.x || v.x < hb.min.x || v.z > hb.max.z || v.z < hb.min.z) out++; } }
  });
  assert.equal(out, 0, `${id}: ${out} of ${hair} hair points outside the cap`);
  CD.releaseCitizen(n); CD.releaseCitizen(n);
}
assert.equal(alive, 0);
{ // a bus driver keeps the coloured jacket without the civilian pattern, a pulled-out driver keeps their own clothes
  const n = { o: new THREE.Group() }; await CD.loadCitizen(n, 'driver-bus', '#597996');
  assert.ok(!n.d.profile.trim && n.d.profile.colors.top === '#597996' && !n.d.profile.gear); CD.releaseCitizen(n);
}

// ---- 2. people at their posts ----
const RP = await import('../public/npc/role-people.js');
{ // the library bundle has not arrived yet: wait quietly instead of throwing every frame
  const lib = globalThis.__koopLib; globalThis.requestAnimationFrame = () => 0; globalThis.__koopLib = undefined;
  const s = { key: 'early', role: 'driver', x: 0, y: 0, z: 0, yaw: 0 }, off = RP.place(s); RP.tick(1 / 60); assert.ok(!s.n); off(); globalThis.__koopLib = lib;
}
let loops = 0; globalThis.requestAnimationFrame = () => ++loops; // frames are stepped by hand below
const pos = globalThis.__game.st.pos, settle = async s => { for (let i = 0; i < 400 && !s.shown && !s.failed; i++) await new Promise(r => setTimeout(r, 5)); };
const parts = new Set(fs.readdirSync(new URL('../public/avatar-assets/parts', import.meta.url)).map(f => f.replace('.glb', '')));
for (const [i, role] of Object.keys(RP.WEAR).entries()) {
  const events = [], s = { key: 'test-' + role, role, x: 40, y: 5, z: -30, yaw: .7, side: i % 2 ? 1 : -1, color: 0x5d8a3f, greet: role === 'vendor', onShow: on => events.push(on) };
  Object.assign(pos, { x: 40 + RP.IN + 5, z: -30 });
  const off = RP.place(s);
  RP.tick(1 / 60); assert.ok(!s.n, role + ' came in too early');
  pos.x = 43; RP.tick(1 / 60); await settle(s);
  assert.deepEqual(events, [true], role); assert.ok(s.n.o.parent === scene && s.n.o.position.y === 5);
  const p = s.n.d.profile; for (const k of ['head', 'top', 'legs', 'feet']) assert.ok(parts.has(p[k]), role + ' ' + p[k]);
  let tri = 0, draws = 0;
  s.n.o.traverse(m => { if (m.isMesh && m.visible) { draws++; tri += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; } });
  assert.ok(tri < 11000 && draws <= 18, `${role}: ${tri} triangles, ${draws} draws`);
  for (let k = 0; k < 90; k++) {
    RP.tick(1 / 30);
    s.n.o.traverse(o => { if (o.isBone) assert.ok(Number.isFinite(o.quaternion.w) && Math.abs(o.quaternion.length() - 1) < 1e-3, role + ' ' + o.name); });
  }
  s.n.o.updateMatrixWorld(true);
  const local = name => s.n.o.worldToLocal(s.n.o.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
  if (role === 'busker') {
    const L = local('WristL'), R = local('WristR');
    assert.ok(L.x > .25 && L.y > .95 && L.z > .1, 'left hand on the neck ' + L.toArray()); assert.ok(R.x < .05 && R.z > .2, 'right hand on the strings ' + R.toArray());
  }
  if (role === 'flagger' || role === 'police') {
    const w = local(s.side > 0 ? 'WristL' : 'WristR'), b = s.n.tool.position;
    assert.ok(w.y > 1.2 && Math.sign(w.x) === s.side, 'baton hand is up on the open side'); assert.ok(w.distanceTo(b) < .16, 'baton in the hand');
  }
  if (role === 'vendor') { const want = Math.atan2(pos.x - s.x, pos.z - s.z); assert.ok(Math.abs(s.n.o.rotation.y - want) < .1, 'turns to the visitor'); }
  // walks away: inside the hold band the person stays, past it the simple figure is back
  pos.x = 40 + RP.IN + RP.HOLD - 2; RP.tick(1 / 60); assert.ok(s.n);
  pos.x = 40 + RP.IN + RP.HOLD + 2; RP.tick(1 / 60); assert.ok(!s.n && !scene.getObjectByName('role-person')); assert.deepEqual(events, [true, false]);
  assert.equal(alive, 0, role + ' leaked an avatar');
  // taken down while the avatar is still loading: nothing appears later
  pos.x = 41; RP.tick(1 / 60); off(); await new Promise(r => setTimeout(r, 60));
  assert.ok(!scene.getObjectByName('role-person') && !RP.people().length && alive === 0);
}
assert.ok(loops > 0);
console.log(`[PASS] 400 officers in uniform (${seen.size} faces), cap covers the hair; ${Object.keys(RP.WEAR).length} roles come in, hold their tools and leave cleanly`);
process.exit(0);
