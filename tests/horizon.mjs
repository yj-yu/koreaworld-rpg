// src/horizon.js: never hides anything a ray from the eye can reach, and does hide what stands squarely behind a block.
import assert from 'node:assert/strict';
import { BoxGeometry, Frustum, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { createHorizon } from '../src/horizon.js';
import { behind, shades, sunward } from '../public/people/behind.js';

let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const block = (x, z, w, d, yaw, top, extra = {}) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), pts = [];
  for (const [a, b] of [[-w, -d], [w, -d], [w, d], [-w, d]]) pts.push(x + a * c - b * s, z + a * s + b * c);
  const X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1);
  return { ridge: undefined, pts: Float32Array.from(rnd() < .5 ? pts : [0, 1, 2, 3].flatMap(i => [pts[6 - i * 2], pts[7 - i * 2]])),
    x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top, ...extra };
};
const camera = new PerspectiveCamera(60, 16 / 9, .3, 5000);
camera.userData.main = true;
const look = (x, y, z, yaw = 0) => { camera.position.set(x, y, z); camera.rotation.y = yaw; camera.updateMatrixWorld(); };
let lists = [];
const horizon = createHorizon(() => lists, () => 0);

const settle = () => { for (let i = 0; i < 200; i++) horizon.update(camera); }; // the walls are picked over several frames

// One block 20 m ahead.
lists = [[block(0, -30, 20, 10, 0, 20)]];
look(0, 1.7, 0); settle();
assert.ok(horizon.box(-3, 0, -60, 3, 5, -50), 'behind the block');
assert.ok(!horizon.box(-3, 0, -60, 3, 60, -50), 'stands out above it');
assert.ok(!horizon.box(-3, 0, -15, 3, 5, -12), 'in front of it');
assert.ok(!horizon.box(-80, 0, -60, 3, 5, -50), 'sticks out at the side');
assert.ok(!horizon.box(-3, 0, 50, 3, 5, 60), 'on the other side of the eye');
{
  const original = lists;
  const range = { runs: Float32Array.of(-3,0,-60,0,3,5,-50,0, -3,0,-60,0,3,60,-50,0) };
  const compare = () => {
    horizon.update(camera);
    for (const i of [0, 8]) assert.equal(horizon.shellRun(range, i), horizon.run(range.runs, i));
  };
  compare();
  assert.equal(horizon.shellRun(range, 0), true);
  assert.equal(horizon.shellRun(range, 8), false);
  look(0, 1.7, 0, Math.PI); compare();
  look(0, 40, 0); compare(); compare();
  assert.equal(horizon.shellRun(range, 0), false);
  look(0, 1.7, 0); settle(); compare();
  assert.equal(horizon.shellRun(range, 0), true);
  lists = []; compare(); compare();
  assert.equal(horizon.shellRun(range, 0), false);
  lists = original; settle(); compare();
  assert.equal(horizon.shellRun(range, 0), true);
  range.runs = range.runs.slice(); range.runs[5] = 60;
  compare();
  assert.equal(horizon.shellRun(range, 0), false);
}
// People (public/people/behind.js): asked with the eye of this frame, while the skyline is that of the last one.
assert.ok(behind(0, 0, -60, 1, 0, 0), 'somebody behind the block'); assert.ok(!behind(0, 0, -14, 1, 0, 0) && !behind(60, 0, -60, 1, 0, 0), 'in front of it, or beside it');
assert.ok(!behind(0, 0, -60, 1, 5, 0), 'nothing is hidden right after the eye has jumped'); assert.ok(!behind(0, -9, -60, 1, 0, 0), 'halls run under the block');
// Whole meshes, as three asks for them.
{
  const mesh = new Mesh(new BoxGeometry(4, 4, 4), new MeshBasicMaterial());
  mesh.geometry.computeBoundingSphere();
  mesh.position.set(0, 2, -60); mesh.updateMatrixWorld();
  assert.ok(horizon.hides(mesh, camera));
  assert.ok(!horizon.hides(mesh, new PerspectiveCamera()), 'mirrors and the reflection capture see everything');
  mesh.material.depthTest = false;
  assert.ok(!horizon.hides(mesh, camera), 'labels drawn over everything stay');
  mesh.material.depthTest = true;
  mesh.position.set(0, 2, 90); mesh.updateMatrixWorld();
  assert.ok(!horizon.hides(mesh, camera));
  mesh.userData.reach = 50; assert.ok(horizon.hides(mesh, camera), 'beyond its stated reach');
}
// What cannot be trusted hides nothing: stilts, pitched roofs, and any view from below the ground.
for (const extra of [{ pil: true }, { gw: 1 }, { proceduralFacade: 2 }, { ridge: [1, 2, 3, 4, 5, 6, 7] }]) {
  lists = [[block(0, -30, 20, 10, 0, 20, extra)]]; settle();
  assert.ok(!horizon.box(-3, 0, -60, 3, 5, -50));
}
lists = [[block(0, -30, 20, 10, 0, 20)]];
look(0, -8, 0); settle();
assert.ok(!horizon.box(-3, -12, -60, 3, -8, -50), 'metro halls run under the buildings');

// A tall block on the far bank. Both windings, including a wall
// straddling direction zero. A nearer row or an exposed roof stays visible.
for (const reverse of [false, true]) {
  const b = { x0: 488, x1: 512, z0: -35, z1: 35, top: 70, ridge: undefined,
    pts: Float32Array.of(488, -35, 512, -35, 512, 35, 488, 35) };
  if (reverse) b.pts = Float32Array.from([3, 2, 1, 0].flatMap(k => [b.pts[2 * k], b.pts[2 * k + 1]]));
  look(0, 2, 0);
  lists = [[b]]; settle();
  assert.ok(horizon.box(630, 0, -5, 685, 12, 5));
  assert.ok(!horizon.box(435, 0, -5, 465, 12, 5), 'before the wall');
  assert.ok(!horizon.box(630, 0, -5, 685, 115, 5), 'above the wall');
  assert.ok(!horizon.box(630, 0, -5, 685, 12, 70), 'past the corner');
  lists = [[]];
  horizon.update(camera);
  assert.ok(!horizon.box(630, 0, -5, 685, 12, 5), 'the departed tile no longer hides the bank');
}

// The eye comes straight down, as at the start or after a landing: the walls it could not see over from above count again.
lists = [[block(0, -30, 20, 10, 0, 20)]];
look(0, 300, 0); settle();
assert.equal(horizon.walls, 0, 'from high up nothing reaches above the eye');
look(0, 1.7, 0); settle();
assert.ok(horizon.box(-3, 0, -60, 3, 5, -50), 'after coming down in one spot');

// Driving through a large town: the walls are chosen while the eye moves on and tiles keep arriving, not only after a stop.
{
  const town = Array.from({ length: 20 }, (_, t) => Array.from({ length: 1000 }, (_, i) => block(-1500 + t * 160 + i % 40 * 4, 30 + (i / 40 | 0) * 120, 1.8, 8, 0, 15)));
  lists = [...town];
  let without = 0;
  for (let i = 0; i < 600; i++) {
    look(-300 + i * .25, 1.7, 0); // 54 km/h at 60 pictures a second
    if (i % 40 === 39) lists = [...town, [block(900, -30 - i, 20, 10, 0, 20)]];
    horizon.update(camera);
    if (i > 200 && !horizon.walls) without++;
  }
  assert.equal(without, 0, 'walls while driving');
  const gone = town[8]; lists = town.filter(l => l !== gone); horizon.update(camera);
  look(-140, 1.7, 0); settle();
  assert.ok(horizon.walls > 0);
}

// Random towns: every box called hidden must be hidden along every ray to its surface.
const crosses = (b, ex, ey, ez, px, py, pz) => { // does the segment pass through the block below its roof?
  let t0 = 0, t1 = 1;
  const P = b.pts, n = P.length / 2;
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, nx = (P[j * 2 + 1] - P[i * 2 + 1]) * Math.sign(area), nz = -(P[j * 2] - P[i * 2]) * Math.sign(area);
    const at = nx * (ex - P[i * 2]) + nz * (ez - P[i * 2 + 1]), to = nx * (px - P[i * 2]) + nz * (pz - P[i * 2 + 1]);
    if (at > 0 && to > 0) return false;
    if (at > 0) t0 = Math.max(t0, at / (at - to)); else if (to > 0) t1 = Math.min(t1, at / (at - to));
  }
  if (t0 >= t1) return false;
  return Math.min(ey + (py - ey) * t0, ey + (py - ey) * t1) < b.top;
};
let hidden = 0, asked = 0;
for (let town = 0; town < 40; town++) {
  const list = [];
  for (let i = 0; i < 60; i++) {
    const a = rnd() * 7, r = 12 + rnd() * 250;
    list.push(block(Math.cos(a) * r, Math.sin(a) * r, 3 + rnd() * 14, 3 + rnd() * 14, rnd() * 3, 4 + rnd() * 40));
  }
  lists = [list];
  const yaw = rnd() * 7, eye = rnd() < .8 ? 1.7 : 12;
  look(0, eye, 0, yaw); settle();
  for (let i = 0; i < 400; i++) {
    const a = rnd() * 7, r = 10 + rnd() * 400, x = Math.cos(a) * r, z = Math.sin(a) * r, w = rnd() * 20, h = rnd() * 30, d = rnd() * 20;
    asked++;
    if (!horizon.box(x, 0, z, x + w, h, z + d)) continue;
    hidden++;
    for (let k = 0; k < 24; k++) {
      const px = x + (k & 1 ? w : k & 8 ? rnd() * w : 0), pz = z + (k & 2 ? d : k & 8 ? rnd() * d : 0), py = k & 4 ? h : rnd() * h;
      assert.ok(list.some(b => crosses(b, 0, eye, 0, px, py, pz)), `town ${town}: a hidden box can be seen at ${px.toFixed(1)}, ${py.toFixed(1)}, ${pz.toFixed(1)}`);
    }
  }
}
assert.ok(hidden > asked * .15, `hides too little: ${hidden} of ${asked}`);
console.log(`horizon: ${hidden} of ${asked} boxes hidden, none of them in sight`);
// A dense old town: 2,000 houses in reach, and the eye moves every frame.
{
  const list = [];
  for (let i = 0; i < 2000; i++) list.push(block((i % 45 - 22) * 17 + 8, (i / 45 - 22 | 0) * 17 + 8, 6, 6, rnd() * .3, 4 + rnd() * 12));
  lists = [list];
  const times = [];
  for (let i = 0; i < 400; i++) { look(i * .1, 1.7, 0, i * .02); const t = performance.now(); horizon.update(camera); times.push(performance.now() - t); }
  times.sort((a, b) => a - b);
  assert.ok(horizon.walls <= 160 && horizon.walls > 20, `${horizon.walls} walls kept`);
  console.log(`horizon: ${times[200].toFixed(3)} ms per frame, at most ${times[399].toFixed(1)} ms (${horizon.walls} of 2000 kept)`);
}

// The silhouette can span an axis (including the seam at +X), or
// touch one with a single corner. Its nearer edge can stick out even
// when both far corners are hidden. Check both sides in every direction.
for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
  lists = [[block(30 * x, 30 * z, x ? 5 : 12, z ? 5 : 12, 0, 20)]];
  look(0, 2, 0); settle();
  function behind(lo, hi) {
    const u = 60 * x + lo * z, v = 160 * x + hi * z;
    const a = 60 * z + lo * x, b = 160 * z + hi * x;
    return horizon.box(Math.min(u, v), 0, Math.min(a, b), Math.max(u, v), 5, Math.max(a, b));
  }
  for (const sign of [-1, 1]) {
    assert.ok(behind(-2 * sign, 3 * sign));
    assert.ok(behind(0, 3 * sign));
    assert.ok(!behind(-2 * sign, 45 * sign));
    assert.ok(!behind(4 * sign, 45 * sign));
  }
}

// A shadow that cannot reach the picture is left out (public/people/behind.js). Checked against points along the real shadow.
{
  lists = []; look(0, 2, 0); settle();
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), p = new Vector3();
  let left = 0, kept = 0;
  for (const [x, y, z] of [[.3, .9, .2], [.6, .3, -.7], [0, .5, 1], [-.9, .12, .1]]) {
    sunward({ position: { x: x * 100, y: y * 100, z: z * 100 }, target: { position: { x: 0, y: 0, z: 0 } } });
    for (let i = 0; i < 2000; i++) {
      const px = (rnd() - .5) * 200, pz = (rnd() - .5) * 200, on = shades(view, px, 0, pz, 0, 0);
      on ? kept++ : left++; if (on) continue;
      for (let h = 0; h <= 1.9; h += .1) { p.set(px - x / y * h, 0, pz - z / y * h); assert.ok(!view.containsPoint(p), `lost the shadow of ${px.toFixed(1)}, ${pz.toFixed(1)}`); }
    }
  }
  assert.ok(left > kept, `left out too few: ${left} of ${left + kept}`);
  sunward({ position: { x: 0, y: -1, z: 0 }, target: { position: { x: 0, y: 0, z: 0 } } }); assert.ok(shades(view, 0, 0, 90, 0, 0), 'no sun, no guess');
}
