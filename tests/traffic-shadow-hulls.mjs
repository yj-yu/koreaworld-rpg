import assert from 'node:assert/strict';
import { BoxGeometry, DirectionalLight, Matrix4, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hullFit, oncePerView, shadowHulls } from '../src/traffic/shadow-hulls.js';

const part = (w, h, l, x, y, z) => new BoxGeometry(w, h, l).translate(x, y, z);
const near = (a, b, e = 1e-5) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
// A saloon 1.45 m tall: body, a cabin set back from the middle and door
// mirrors that reach past the body above mid height.
const saloon = mergeGeometries([
  part(1.8, .9, 4.6, 0, .45, 0),
  part(1.5, .55, 2.2, 0, 1.175, -.3),
  part(2.1, .12, .2, 0, 1, .7),
]);
const fit = hullFit(saloon), belt = .62 * 1.45;
// Body: the full length, the width without the mirrors, sunk below the road.
near(fit[0], 0); near(fit[2], 0);
near(fit[3], 1.8); near(fit[5], 4.6);
near(fit[1] - fit[4] / 2, -.3);
near(fit[1] + fit[4] / 2, belt);
// Upper box: the cabin outline up to the roof. Its base sits on the sunk floor,
// because a base at the belt line would shade the bonnet and doors below it.
near(fit[6], 0); near(fit[8], -.3);
near(fit[9], 1.5); near(fit[11], 2.2);
near(fit[7] - fit[10] / 2, -.3);
near(fit[7] + fit[10] / 2, 1.45);
// A box van has no step. Its upper box keeps the whole outline.
const van = hullFit(part(2, 2.4, 6, 0, 1.2, 0));
near(van[9], 2); near(van[11], 6); near(van[7] + van[10] / 2, 2.4);
// The rider sits on the saddle whatever stands above the belt line.
const scooter = part(.7, 1.1, 1.85, 0, .55, 0), rider = hullFit(scooter, true);
near(rider[9], .5); near(rider[11], .6); near(rider[7] + rider[10] / 2, 1.62);
assert.deepEqual(hullFit(scooter).slice(0, 6), rider.slice(0, 6));

const hulls = shadowHulls(2), { mesh } = hulls;
const sun = new DirectionalLight(), camera = new PerspectiveCamera();
assert.equal(mesh.instanceMatrix.count, 4);
assert.ok(mesh.castShadow && !mesh.frustumCulled && !mesh.receiveShadow);
// The view camera never draws the boxes. The sun's camera does.
assert.ok(!mesh.layers.test(camera.layers));
assert.ok(hulls.begin(sun, camera) === false && !mesh.visible, 'no hulls while the sun casts nothing');
assert.equal(sun.shadow.camera.layers.mask, camera.layers.mask);
sun.castShadow = true;
assert.ok(hulls.begin(sun, camera) && mesh.visible);
assert.ok(mesh.layers.test(sun.shadow.camera.layers) && camera.layers.test(sun.shadow.camera.layers));
// Three reads the sun's own layers only when one besides the default is set.
assert.ok((sun.shadow.camera.layers.mask & 0xFFFFFFFE) !== 0);
const hits = [];
mesh.raycast(new Raycaster(new Vector3(0, 5, 0), new Vector3(0, -1, 0)), hits);
assert.equal(hits.length, 0);

// One parked car and one turned, pitched and scaled, as traffic stores them.
const pose = new Matrix4().compose(new Vector3(40, 3, -12), new Quaternion().setFromAxisAngle(new Vector3(.2, 1, .1).normalize(), 1.1), new Vector3(1.1, 1.1, 1.1));
const slots = new Float32Array(48);
new Matrix4().makeTranslation(5, 0, 7).toArray(slots, 16);
pose.toArray(slots, 32);
hulls.add(slots, 16, fit);
hulls.add(slots, 32, fit);
assert.equal(hulls.end(), 4);
assert.equal(mesh.count, 4);
const box = new Matrix4(), corner = new Vector3(), want = new Vector3();
for (const [slot, vehicle] of [[0, new Matrix4().makeTranslation(5, 0, 7)], [2, pose]]) for (const k of [0, 6]) {
  mesh.getMatrixAt(slot + k / 6, box);
  for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) {
    corner.set(x, y, z).applyMatrix4(box);
    want.set(fit[k] + x * fit[k + 3], fit[k + 1] + y * fit[k + 4], fit[k + 2] + z * fit[k + 5]).applyMatrix4(vehicle);
    assert.ok(corner.distanceTo(want) < 1e-4);
  }
}
// A full batch drops the vehicle instead of writing past the buffer.
hulls.add(slots, 16, fit);
assert.equal(hulls.end(), 4);
// A camera that shows a single rig keeps the shadow pass on its own layers.
camera.layers.set(30);
assert.ok(hulls.begin(sun, camera) === false && !mesh.visible);
assert.equal(sun.shadow.camera.layers.mask, 1);
assert.equal(hulls.end(), 0);
// Traffic can run a pass before any camera exists.
sun.shadow.camera.layers.enable(29);
assert.ok(hulls.begin(sun) === false && sun.shadow.camera.layers.mask === 1);
hulls.dispose();
// A long mast arm and a post tipped by a crash share the existing
// draw. Turning or moving the view does not move the light's box.
{
  const posts = shadowHulls(0, 1), c = new PerspectiveCamera();
  sun.target.position.set(-600, 16, 2400);
  sun.position.copy(sun.target.position).add(new Vector3(.3, 1, 0));
  sun.shadow.camera.right = 140;
  const m = new Matrix4().makeScale(2, 1, 1).setPosition(-604, 16, 2400);
  const a = m.toArray();
  assert.ok(posts.begin(sun, c) && posts.covers(a, 0));
  posts.post(a, 0, 2);
  posts.post(a, 0, 2);
  assert.equal(posts.end(), 4);
  posts.mesh.getMatrixAt(0, box);
  near(box.elements[0], .24);
  posts.mesh.getMatrixAt(2, box);
  near(box.elements[12], -604 + 3.92 + 5, .0001);
  near(box.elements[0], 2.32);
  c.position.set(0, 920, -470);
  c.layers.set(0);
  assert.ok(posts.begin(sun, c) && posts.covers(a, 0));
  assert.ok(!posts.covers(new Matrix4().makeTranslation(-600, 16, 2600).elements, 0));
  m.makeRotationZ(-Math.PI / 2).setPosition(-604, 16, 2400);
  posts.post(m.elements, 0, 0);
  assert.equal(posts.end(), 4);
  posts.mesh.getMatrixAt(0, box);
  near(box.elements[12], -604 + 2.8, .0001);
  sun.castShadow = false;
  assert.equal(posts.begin(sun, c), false);
  assert.equal(posts.end(), 0);
  posts.dispose();
}

console.log('traffic-shadow-hulls: ok');

// Sun boxes drawn ahead of a view share its pick of cars. Without them every render picks again, as before.
{
  const seen = [], pick = oncePerView(view => seen.push(view)), eye = new PerspectiveCamera(), other = new PerspectiveCamera(), boxes = [{ viewer: eye }, { viewer: eye }];
  for (const c of [...boxes, eye]) pick(c);
  assert.deepEqual(seen, [eye]);
  for (const c of [eye, other, eye, ...boxes, eye]) pick(c);
  assert.deepEqual(seen, [eye, eye, other, eye, eye]);
}
