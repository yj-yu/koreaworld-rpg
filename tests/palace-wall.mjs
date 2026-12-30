// The wall of Deoksugung (public/palaces/wall.js): a plain form with few triangles far off, the surveyed one near by, no piece drawn twice or missing,
// solid for walkers, clear of the visitor route, the streets and the buildings beside it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { decodeChunk } from '../src/chunk-format.js';

globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
globalThis.Image = class {};
const { createWall, createBed, pieces, plainGeometry, NEAR, FAR } = await import('../public/palaces/wall.js');
const { palaceSites } = await import('../public/palaces/sites.js');
const entrances = (await import('../public/palaces/entrances.js')).default;

const walls = entrances.deoksugung.walls, route = palaceSites(SEOUL_ORIGIN).routes.deoksugung, [ox, oz] = route[0], list = pieces(walls);
for (const [,, , l] of list) assert.ok(l > 2 && l <= 4.001, `a piece is ${l} m long`);
assert.ok(Math.abs(list.reduce((s, p) => s + p[3], 0) - walls.reduce((s, w) => s + Math.hypot(w[2] - w[0], w[3] - w[1]), 0)) < 1e-6);

const g = plainGeometry(T), P = g.attributes.position, uv = g.attributes.uv;
assert.ok(g.index.count / 3 < 40, 'few triangles');
assert.ok([...P.array, ...uv.array].every(Number.isFinite) && uv.array.every(v => v >= 0 && v <= 1), 'the picture is not left');
const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
for (let i = 0; i < g.index.count; i += 3) {
  [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, g.index.getX(i + k)));
  const n = b.clone().sub(a).cross(c.clone().sub(a)), mid = a.clone().add(b).add(c).divideScalar(3).sub(new T.Vector3(0, 3, 0));
  if (Math.abs(n.x) < 1e-9 && Math.abs(n.z) > Math.abs(n.y)) assert.ok(n.z * mid.z > 0, 'a face looks inward');
  if (Math.abs(n.x) > 1e-9) assert.ok(n.x * mid.x > 0, 'an end looks inward');
}

// The earth bed lies on the garden's side, faces up and ends without an edge.
{
  const bed = createBed(T, new T.Group(), [{ walls: walls.slice(4, 7) }], ox, oz, () => 40), p = bed.geometry.attributes.position, n = bed.geometry.attributes.normal, c = bed.geometry.attributes.color, tris = bed.geometry.index.count / 3;
  assert.ok(tris < 800, `${tris} triangles`);
  for (let i = 0; i < p.count; i++) { assert.ok(n.getY(i) > .99); assert.ok(p.getX(i) < 3 + (p.getZ(i) + 57.2) * .07 + 1, 'the bed lies on the street'); }
  assert.ok(Array.from({ length: p.count }, (_, i) => c.getW(i)).filter(a => !a).length >= p.count / 6);
}

// The stone wall street: one unbroken line from Daehanmun to the lane in the west, plain also near by, with earth on the palace's side
{
  const lane = walls.slice(7);
  assert.deepEqual(lane[0].slice(0, 2), walls[3].slice(2, 4), 'joined to the wall at Daehanmun');
  for (let i = 1; i < lane.length; i++) assert.deepEqual(lane[i].slice(0, 2), lane[i - 1].slice(2, 4), 'a gap');
  assert.ok(lane.every(w => w[5] === 1) && lane.reduce((s, w) => s + Math.hypot(w[2] - w[0], w[3] - w[1]), 0) > 400);
  const west = walls.slice(8).reverse().map(([a, b, c, d]) => [c, d, a, b]), p = createBed(T, new T.Group(), [{ walls: west, wide: 7 }], ox, oz, () => 40).geometry, n = p.attributes.normal;
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > .9);
  assert.ok(p.attributes.position.getX(2) > west[0][0], 'the bed lies in the palace');
}

const parent = new T.Group(), model = new T.Group(), extra = [];
model.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()));
globalThis.__game = { streamer: { collider: { addExtra(l) { extra.push(...l); }, removeExtra(l) { for (const q of l) extra.splice(extra.indexOf(q), 1); } } } };
let fetched = 0;
const wall = createWall(T, parent, walls, ox, oz, () => 40, async () => { fetched++; return model; });
wall.update({ x: ox + 200, z: oz });
assert.equal(fetched, 0, 'the survey waits until somebody is near');
assert.equal(wall.plain.count, list.length);
for (const [x, z] of [[4, -80], [4, -80], [8, -60], [-20, -150]]) {
  const at = { x: ox + x, z: oz + z };
  wall.update(at); await new Promise(r => setTimeout(r, 5)); wall.update(at);
  const near = list.filter(p => !p[5] && Math.hypot(p[0] - x, p[1] - z) < NEAR).length, far = list.filter(p => p[5] || Math.hypot(p[0] - x, p[1] - z) >= FAR).length;
  assert.equal(wall.fine.length, 1);
  const n = wall.fine[0][0].count;
  assert.equal(n + wall.plain.count, list.length, 'every piece once');
  assert.ok(n >= near && list.length - n >= far && n <= 9, `${n} surveyed pieces`);
}
// A turn can leave every surveyed piece behind the camera. Check the
// view again after a walk along the wall replaces the nearby pieces.
{
  const mesh = wall.fine[0][0], camera = new T.PerspectiveCamera(60, 2, .1, 1000);
  globalThis.__game.camera = camera;
  parent.position.set(ox, 0, oz);
  parent.updateMatrixWorld(true);
  const draw = (c, gl = true) => {
    mesh.onBeforeRender({ isWebGLRenderer: gl }, parent, c);
    const count = mesh.count;
    mesh.onAfterRender();
    return count;
  };
  for (const z of [-80, -50]) {
    wall.update({ x: ox + 4, z: oz + z });
    const all = mesh.count;
    assert.ok(all > 1);
    camera.position.set(ox + 30, 42, oz + z);
    camera.lookAt(ox + 60, 42, oz + z);
    camera.updateMatrixWorld();
    assert.equal(draw(camera), 0);
    assert.equal(mesh.count, all, 'restore the shadow list');
    assert.equal(draw(camera.clone()), all);
    assert.equal(draw(camera, false), all);
    camera.lookAt(ox, 42, oz + z);
    camera.updateMatrixWorld();
    assert.equal(draw(camera), all);
    camera.fov = 22; camera.updateProjectionMatrix();
    let partial = false;
    for (let dz = -24; dz <= 24; dz++) {
      camera.lookAt(ox, 42, oz + z + dz); camera.updateMatrixWorld();
      const n = draw(camera);
      if (n > 0 && n < all) partial = true;
      assert.equal(mesh.count, all);
    }
    assert.ok(partial, 'a turn can leave a visible prefix');
    camera.fov = 60; camera.updateProjectionMatrix();
  }
}
assert.equal(fetched, 1);
wall.solid(true); wall.solid(true); assert.equal(extra.length, list.length); wall.solid(false); assert.equal(extra.length, 0);

const cross = (p, q, r, s) => { const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0; };
const lines = walls.map(([x0, z0, x1, z1]) => [[ox + x0, oz + z0], [ox + x1, oz + z1]]);
for (let i = 1; i < route.length; i++) for (const [p, q] of lines) assert.ok(!cross(route[i - 1], route[i], p, q), 'the visitor route runs through the wall');
const man = JSON.parse(fs.readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
for (const k of ['-1,0', '-1,-1']) {
  const f = fs.readFileSync(new URL('../public/chunks/' + man.chunks[k].file, import.meta.url)), t = decodeChunk(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
  for (const [p, q] of lines.slice(4)) {
    for (const r of t.roads) for (let i = 2; i < r.pts.length; i += 2) assert.ok(!cross([r.pts[i - 2], r.pts[i - 1]], [r.pts[i], r.pts[i + 1]], p, q), 'a street runs through the wall');
    for (const h of t.buildings) for (let i = 0; i < h.pts.length; i += 2) { const j = (i + 2) % h.pts.length; assert.ok(!cross([h.pts[i], h.pts[i + 1]], [h.pts[j], h.pts[j + 1]], p, q), 'a house stands in the wall'); }
  }
}
console.log(`ok palace wall: ${list.length} pieces, ${g.index.count / 3} triangles each far off`);
