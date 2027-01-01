import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
setTrafficMeta(JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')));
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'night' } };
const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
// every citizen counts as on the sidewalk (kind 4), the only kind a taxi stops for
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null });
await T.readySignals;
const [X, Z] = toXZ(37.5716, 126.9769);
st.pos.set(X, 0, Z); T.onTeleport(st.pos);
globalThis.dispatchEvent=()=>true;
for (let i=0;i<60;i++) T.update(1/30, st.pos, null, null);
let cops=T.agents.filter(a=>a.active && a.police && a.motion[1]>4);
// Gwanghwamun graph, a pedestrian on the verge of the same road. On the
// original simulation the car passed at cruising speed without ever stopping.
const patrol=cops.find(a=>a.edge.L-a.motion[0]>35);
assert.ok(patrol);
const m=patrol.motion;
st.pos.set(m[4]+m[7]*19-m[8]*4,m[5],m[6]+m[8]*19+m[7]*4);
T.wanted.add(2);
let tStop=-1, tEnd=-1, held=0;
for(let i=0;i<=195;i++){
  T.update(1/30,st.pos,null,null);
  if(T.wanted.patrol && tStop<0) {
    assert.equal(T.wanted.patrol,patrol);
    assert.ok(m[1]<.6);
    tStop=i;
  }
  if(!T.wanted.level && tEnd<0) tEnd=i;
  if(T.wanted.held) held++;
}
assert.ok(tStop>0 && tEnd>tStop && tEnd-tStop>=88);
assert.ok(held>40 && held<55);
assert.ok(!T.wanted.held && !T.wanted.patrol && !T.wanted.takeEscape());

// A bridge deck or solid wall must not turn proximity into an arrest.
for (const height of [9,0]) {
  T.wanted.add(2);
  coll.push=()=>height ? null : {};
  for (let i=0;i<115;i++) {
    st.pos.set(m[4]-m[8]*5,m[5]+height,m[6]+m[7]*5);
    T.update(1/30,st.pos,null,null);
    assert.ok(!T.wanted.patrol && !T.wanted.held);
  }
  T.wanted.clear();
}
T.dispose?.();
console.log('Patrol stop and resolution, frames at 30 Hz',tStop,tEnd,held);
