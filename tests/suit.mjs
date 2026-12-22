// node tests/suit.mjs : 실제 슈트 메시와 아바타의 키, 체형 기준을 대조한다.
import assert from 'node:assert/strict';
import { Box3, Group, PointLight, Scene, Vector3 } from 'three';
import { WIDTH, baseHeight, heightScale } from '../public/avatar/look.js';
import { makeSuit, setThrust, lendJetLight } from '../src/suit.js';
import { createSuitUp } from '../src/suit-up.js';

globalThis.window = {};
let profile, reads = 0;
const cine = createSuitUp(() => { reads++; return profile; });
const suit = makeSuit(), person = new Group(), scene = new Scene();
scene.add(person);
assert.equal(reads, 0, '부팅 때 프로필을 불러오지 않는다');

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
function bounds() {
  const box = new Box3(), v = new Vector3();
  suit.updateMatrixWorld();
  suit.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
  });
  near(box.min.y, 0);
  return box.getSize(v);
}
// 이전 모델의 삼각형 예산은 추진 불꽃이 모두 보일 때 기준이다.
for (const thrust of [1, 0]) {
  setThrust(suit, thrust);
  let visible = 0, triangles = 0;
  suit.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    visible++;
    triangles += (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;
  });
  assert.ok(visible > 0 && visible <= (thrust ? 12 : 10), `${visible} visible meshes`);
  assert.ok(triangles <= 2968, `${triangles} triangles`);
}
const original = bounds();
assert.ok(original.y > 1.8 && original.y < 1.92);
function checkScale(y, w) {
  near(suit.scale.y, y);
  near(suit.scale.x, w);
  near(suit.scale.z, w);
  const size = bounds();
  near(size.y, original.y * y);
  near(size.x, original.x * w);
  near(size.z, original.z * w);
}
for (const body of ['m', 'f']) for (let ht = -2; ht <= 2; ht++) for (let bw = -2; bw <= 2; bw++) {
  profile = { body, ht, bw };
  const y = baseHeight(body) * heightScale(profile) / baseHeight('m');
  cine.fit(suit);
  checkScale(y, Math.max(.75, y * WIDTH[bw + 2]));
}
for (const [p, y, w] of [
  [{ heightM: .8, bw: -2 }, .78, .75],
  [{ heightM: 2.3, bw: 2 }, 1.2, 1.32],
  [{ heightM: Infinity, ht: 25, bw: -3 }, 1, 1],
  [null, 1, 1],
]) {
  profile = p;
  cine.fit(suit);
  checkScale(y, w);
}

// 자세한 키가 있으면 ht보다 우선한다. 중도 생략해도 모든 부품을 제자리에 복구한다.
const pose = new Vector3(2, 0, -5), camera = { camYaw: 0, camPitch: .2, camDist: 7 };
for (const skip of [false, true]) {
  profile = { body: 'f', heightM: skip ? 1.55 : 1.83, ht: 2, bw: 1 };
  const y = profile.heightM / 1.74;
  let done = 0;
  const before = reads;
  setThrust(suit, 1); // 직전 비행 직후 슈트를 다시 꺼낸다.
  cine.start(suit, person, scene, pose, Math.PI, () => done++);
  assert.equal(suit.userData.light.intensity, 0);
  assert.ok(suit.userData.flames.every(f => !f.visible));
  assert.equal(cine.on, true);
  near(suit.scale.y, y);
  for (let i = 0; i < 130; i++) {
    cine.update(1 / 60, camera);
    if (skip && i === 96) cine.skip();
  }
  assert.equal(reads, before + 1, '변신 중 매 프레임 프로필을 다시 읽지 않는다');
  assert.equal(done, 1);
  assert.ok(!cine.on && person.visible && suit.position.equals(pose));
  checkScale(y, y * WIDTH[3]);
  setThrust(suit, 1);
  assert.ok(suit.userData.flames.every(f => f.visible));
  setThrust(suit, 0);
  checkScale(y, y * WIDTH[3]);
}
console.log('OK: 50 suit proportions, height limits, takeoff and skip');

// Flying adds no light to the scene (a new light count rebuilds every shader): the jets borrow the one that is always there.
{
  const lamp = new PointLight(0xffebca, 0, 19, 2);
  let lights = 0; suit.traverse(o => { if (o.isLight) lights++; });
  assert.equal(lights, 0);
  const parent = new Group(); parent.position.set(100, 0, 0); parent.add(suit); suit.visible = true;
  lamp.intensity = 2; setThrust(suit, 0); lendJetLight(suit, lamp);
  assert.equal(lamp.intensity, 2, 'a hall keeps its light');
  setThrust(suit, 1); lendJetLight(suit, lamp);
  assert.equal(lamp.intensity, 2.8); assert.equal(lamp.distance, 6);
  const at = suit.userData.light.getWorldPosition(new Vector3());
  assert.ok(lamp.position.distanceTo(at) < 1e-6 && Math.abs(at.x - 100) < 4);
  lendJetLight(person, lamp);
  assert.equal(lamp.intensity, 0, 'out after the suit is taken off');
  suit.removeFromParent();
}

// 낮은 프레임 속도에서도 같은 시각에는 같은 쪽에서 진입하고 같은 곳을 본다.
function sequence(hz, heightM) {
  profile = { heightM, bw: 1 };
  const cam = { camYaw: -2.7, camPitch: .27, camDist: 7 };
  const { ll, rl, la, ra } = suit.userData;
  const limbs = [ll, rl, la, ra], lamps = suit.children[1];
  const rest = limbs.map(o => o.position.clone()), frames = [];
  let launched = 0;
  cine.start(suit, person, scene, pose, .2, () => launched++);
  for (let n = 1; n <= hz * 2; n++) {
    cine.update(1 / hz, cam);
    const t = n / hz;
    for (const [i, o] of limbs.entries()) if (o.visible) {
      const p = rest[i];
      assert.ok((o.position.x - p.x) * Math.sign(p.x) >= 0, '반대편으로 넘어가지 않는다');
      assert.ok(o.position.y >= p.y);
      if (t >= 1.2 && t <= 1.4) assert.ok(Math.abs(o.position.x - p.x) >= .31);
      if (t >= 1.57) assert.ok(o.position.equals(p));
    }
    if (Math.abs(t - 1.56) > 1e-8) assert.equal(person.visible, t < 1.56);
    if (Math.abs(t - 1.72) > 1e-8) assert.equal(lamps.visible, t > 1.72);
    if (n % (hz / 10) === 0) frames.push(cam.camYaw, cam.camDist, ...limbs.flatMap(o => o.position.toArray()));
  }
  near(cam.camDist, 2.65 * heightM / 1.74);
  near(cam.camYaw, .2 - .34);
  cine.skip(); cine.skip();
  assert.equal(launched, 1);
  assert.ok(person.visible && lamps.visible);
  near(cine.focusY, 1.6);
  return frames;
}
for (const height of [1.38, 1.95]) {
  const a = sequence(20, height), b = sequence(60, height);
  a.forEach((x, i) => near(x, b[i]));
}
console.log('OK: paired approach, body lock, delayed ignition at 20 and 60 Hz');
const fly = { mode: 'fly', camDist: 12 };
cine.launch(2.65);
near(cine.distance(fly, 0), 2.65);
near(cine.distance(fly, .23), (12 + 2.65) / 2);
near(cine.distance(fly, .23), 12);
near(cine.focusY, 1.6);
cine.launch(3);
near(cine.distance({ mode: 'walk', camDist: 7 }, .01), 7);
near(cine.distance(fly, .01), 12);
