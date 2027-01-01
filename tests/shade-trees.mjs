// Winter trees on the folded crosswalk shades of Seocho (public/props-ext/shade-trees.js)
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { treeShape, createShadeTrees, HEIGHT, PLACES } from '../public/props-ext/shade-trees.js';

const { P, C, L } = treeShape();
assert.ok(P.every(Number.isFinite) && P.length === C.length && P.length === L.length * 3);
let top = 0, low = 9, r = 0;
for (let i = 0; i < P.length; i += 3) { top = Math.max(top, P[i + 1]); low = Math.min(low, P[i + 1]); r = Math.max(r, Math.hypot(P[i], P[i + 2])); }
assert.ok(Math.abs(top - HEIGHT) < .08 && low === 0, `3.5 m high: ${top}`);
assert.ok(Math.PI * r * r > 1.9 && Math.PI * r * r < 2.3, 'about 2 m2 of ground');
assert.ok(P.length / 9 < 4000, `${P.length / 9} triangles`);
for (const k of [1, 2, 3, 4, 5]) assert.ok(L.some(v => Math.floor(v) === k), 'every lamp group is there');

// one folded shade 40 m from Gangnam station, one far away
const o = { lat: 37.5665, lon: 126.978, kx: 88250, kz: 111320 }, [lat, lon] = PLACES.강남역, x = (lon - o.lon) * o.kx, z = (o.lat - lat) * o.kz;
const collider = new ChunkCollider(), solids = collider.extra;
globalThis.__game = { manifest: { origin: o }, month: 12, streetlights: { glow: 1 }, st: { pos: { x: 1e6, z: 0 } }, streamer: { collider } };
const scene = new THREE.Scene(), folds = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 2);
folds.name = 'seoul-crosswalk-shade-folded'; folds.setMatrixAt(0, new THREE.Matrix4().setPosition(x + 40, 27, z)); folds.setMatrixAt(1, new THREE.Matrix4().setPosition(x + 900, 27, z)); scene.add(folds);
let shut = false; const T = createShadeTrees({ THREE }, scene, () => shut);
T.update(x, z);
assert.ok(T.mesh.visible && Math.abs(T.mesh.position.x - x - 40) < .01 && T.mesh.position.y === 27, 'it stands round the nearest shade');
folds.setMatrixAt(0, new THREE.Matrix4().setPosition(x + 40, 26.8, z)); T.update(x, z);
assert.ok(Math.abs(T.mesh.position.y - 26.8) < 1e-4, 'and follows it when it settles on the pavement');
assert.ok(solids.length === 1 && solids[0].x1 - solids[0].x0 < 1.61, 'one solid stand');
// The paving sits above the height field. A walker descending onto the
// decoration must not reach the folded shade inside and be pushed off.
const p = T.mesh.position.clone(), base = p.y;
collider.propObstacles = [{ x0:p.x-.22, x1:p.x+.22, z0:p.z-.22, z1:p.z+.22, top:base+3.05,
  pts:[p.x-.22,p.z-.22,p.x+.22,p.z-.22,p.x+.22,p.z+.22,p.x-.22,p.z+.22] }];
assert.equal(collider.footingAt(p, base-.15, base+4), base+HEIGHT, 'land on the winter decoration');
assert.equal(collider.push(p,.35,base+HEIGHT+.5), null, 'stay on top');
T.update(x + 900, z); assert.equal(T.mesh.visible, false, 'a shade away from the named places stays plain'); assert.equal(solids.length, 0);
assert.equal(collider.footingAt(p, base-.15, base+4), base+3.05, 'only the folded shade remains');
T.update(x, z); globalThis.__game.month = 7; T.update(x, z); assert.equal(T.mesh.visible, false, 'not in summer');
shut = true; await new Promise(f => setTimeout(f, 1100)); assert.equal(T.mesh, null, 'cleared with its owner'); assert.equal(solids.length, 0);
console.log(`[PASS] shade trees: ${P.length / 9} triangles, December and January, on the shade nearest to each place`);
