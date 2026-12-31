// 추운 날 시민 입김: 기온 8도 밑에서 보이고 -4도에서 가장 짙음(추정), 숨 내쉬는 몫만 얼굴 앞에
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { breathK, BREATH, BR_EX, create } from '../public/npc/npc-places.js';
import { NOBODY } from '../public/npc/citizen-avatar.js';
assert.equal(breathK(15), 0); assert.equal(breathK(BREATH[0]), 0); assert.equal(breathK(undefined), 0); assert.equal(breathK(NaN), 0);
assert.equal(breathK(2), .5); assert.equal(breathK(-4), 1); assert.equal(breathK(-15), 1);
assert.ok(BR_EX > .3 && BR_EX < .6);
const scene = new THREE.Scene();
const places = await create({ scene, THREE, ar:{}, toX:x=>x, toZ:z=>z, ok:()=>true,
  getJ:async p=>JSON.parse(readFileSync(new URL('../public/'+p, import.meta.url))) });
const liveData = { tempC:2 }, st = { mode:'walk', pos:{x:1,y:2,z:3}, yaw:0 };
globalThis.__game = { weather:{liveData}, st };
const breath = () => scene.getObjectByName('npc-breath');
function check(n) {
  assert.equal(breath().count, n);
  assert.equal(breath().visible, n > 0);
}
places.props([], false, 2);
check(1);
assert.equal(breath().material.uniforms.uK.value, .5);
const m = new THREE.Matrix4();
breath().getMatrixAt(0,m);
assert.ok(m.elements[13] > st.pos.y + 1 && m.elements[14] > st.pos.z, 'in front of the face');
liveData.tempC = BREATH[0];
places.props([], false, 2);
check(0);
liveData.tempC = -4;
st.mode = 'drive';
places.props([], false, 2);
check(0);
// Sample a full breathing cycle, including frames without an avatar.
const a = { x:1, y:0, z:2, yaw:0, _cid:'cold' };
let puffs = 0;
for (let i = 0; i < 24; i++) {
  for (const h of [0, NOBODY]) {
    const draw = places.prepareProps([a], false, i / 6);
    a._held = h;
    draw();
    const n = h ? 0 : breath().count;
    assert.ok(n === 0 || n === 1);
    check(n);
    puffs += n;
  }
}
assert.ok(Math.abs(puffs - 24 * BR_EX) < 1);
places.dispose();
assert.equal(breath(), undefined);
delete globalThis.__game;
console.log('npc-breath ok');
