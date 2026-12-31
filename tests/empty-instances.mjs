// An instanced mesh without instances stays off the render list (scripts/vite-three-lean.mjs, skipHidden).
//
// It draws nothing, and renderBufferDirect already leaves at once for it. The walk over the scene still listed it in every frame:
// 104 of the 224 instanced meshes at Gangnam (the kinds of cars nobody drives just now, the boats of far harbours). This runs three's own
// projectObject, as the build changes it, on a small scene and counts what is listed and what objects.update is asked for.
//  1. the first walk still sees the geometry (that is what creates its vertex buffers); later walks leave the empty mesh out
//  2. with instances it is listed again in the same frame, and left out again when they are gone
//  3. a mesh with a render hook of its own is never left out, whenever the hook was set: the hook may be what fills it
//  4. a new geometry is seen once more; children, plain meshes, frustum and occlusion checks are as before
// Run: node tests/empty-instances.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene, SphereGeometry } from 'three';
import { EMPTY_MESH, skipHidden, threeLeanPlugin } from '../scripts/vite-three-lean.mjs';

const file = fileURLToPath(import.meta.resolve('three/src/renderers/WebGLRenderer.js'));
const stock = readFileSync(file, 'utf8'), code = threeLeanPlugin().transform(stock, file).code;

// The walk as the game ships it, cut out of the renderer with what it reads from around it.
function walker(source) {
  const start = source.indexOf('\t\tfunction projectObject( object, camera, groupOrder, sortObjects ) {');
  assert.ok(start > 0, 'projectObject is where it was');
  let depth = 0, end = source.indexOf('{', start);
  for (; end < source.length; end++) { const c = source[end]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
  const seen = { listed: [], updated: [], asked: [] };
  const objects = { update(o) { seen.updated.push(o); return o.geometry; } };
  const list = { push(o) { seen.listed.push(o); } }, state = { pushLight() {}, pushShadow() {} };
  const frustum = { inside: () => true }, vector = { copy() { return this; }, applyMatrix4() { return this; }, setFromMatrixPosition() { return this; }, z: 0 };
  const self = { occluded: null };
  const project = new Function('objects', 'currentRenderList', 'currentRenderState', '_frustum', '_frustumArray', '_vector4', '_projScreenMatrix', '_this',
    source.slice(start, end + 1) + '\nreturn projectObject;')(objects, list, state, frustum, frustum, vector, {}, self);
  return { seen, self, frustum, frame(scene, camera) { seen.listed.length = seen.updated.length = seen.asked.length = 0; project(scene, camera, 0, true); return seen; } };
}
// Frustum checks go through the object in this three: answer from the stand-in.
Object3D.prototype.intersectsFrustum ??= function (f) { return f.inside(this); };
Mesh.prototype.intersectsFrustum = function (f) { return f.inside(this); };

const camera = new PerspectiveCamera(), material = new MeshBasicMaterial();
const scene = new Scene(), group = new Group();
const plain = new Mesh(new BoxGeometry(), material);
const cars = new InstancedMesh(new BoxGeometry(), material, 8), boats = new InstancedMesh(new SphereGeometry(), material, 8);
const child = new Mesh(new BoxGeometry(), material);
cars.name = 'cars'; boats.name = 'boats'; plain.name = 'plain'; child.name = 'child';
cars.count = 3; boats.count = 0; boats.add(child);
scene.add(group); group.add(plain, cars, boats);
for (const m of [plain, cars, boats, child]) { m.frustumCulled = false; m.geometry.computeBoundingSphere(); }
const names = a => a.map(o => o.name).sort().join(' ');

const lean = walker(code);
// 1. The first walk sees every geometry, the empty one too. From the second on the empty mesh is neither listed nor asked about.
let f = lean.frame(scene, camera);
assert.equal(names(f.updated), 'boats cars child plain', 'the first walk creates the buffers of an empty mesh too');
assert.equal(names(f.listed), 'boats cars child plain');
f = lean.frame(scene, camera);
assert.equal(names(f.listed), 'cars child plain', 'an empty instanced mesh is not listed again');
assert.equal(names(f.updated), 'cars child plain', 'and costs no update');
for (let i = 0; i < 5; i++) assert.equal(names(lean.frame(scene, camera).listed), 'cars child plain', 'in no later frame either');

// 2. Instances arrive: listed in that very frame. They go: left out with the next one, without another first walk.
boats.count = 2;
assert.equal(names(lean.frame(scene, camera).listed), 'boats cars child plain', 'the first frame with instances draws');
boats.count = 0; cars.count = 0;
f = lean.frame(scene, camera);
assert.equal(names(f.listed), 'cars child plain', 'emptied again: boats is out at once, cars is seen empty for the first time');
assert.equal(names(lean.frame(scene, camera).listed), 'child plain');
cars.count = 1;
assert.equal(names(lean.frame(scene, camera).listed), 'cars child plain');

// 3. A hook of its own keeps the mesh on the list: it may be what fills the instances.
boats.onBeforeRender = () => {};
assert.equal(names(lean.frame(scene, camera).listed), 'boats cars child plain', 'a hook set after the mesh was seen empty still runs');
delete boats.onBeforeRender;
assert.equal(names(lean.frame(scene, camera).listed), 'cars child plain');
boats.onAfterRender = () => {};
assert.equal(names(lean.frame(scene, camera).listed), 'boats cars child plain', 'the hook after the draw as well');
delete boats.onAfterRender;
const hooked = new InstancedMesh(new BoxGeometry(), material, 4);
hooked.name = 'hooked'; hooked.count = 0; hooked.frustumCulled = false; hooked.onBeforeRender = function () { this.count = 2; };
group.add(hooked);
for (let i = 0; i < 3; i++) assert.ok(lean.frame(scene, camera).listed.includes(hooked), 'a mesh that was born with a hook is listed in every frame');
group.remove(hooked);

// 4. A new geometry is seen once, then left out again.
boats.geometry = new SphereGeometry(2); boats.geometry.computeBoundingSphere();
f = lean.frame(scene, camera);
assert.ok(f.updated.includes(boats) && f.listed.includes(boats), 'a new shape goes through objects.update once');
f = lean.frame(scene, camera);
assert.ok(!f.updated.includes(boats) && !f.listed.includes(boats));
// What is not an instanced mesh is never left out for a count of zero.
plain.count = 0;
assert.ok(lean.frame(scene, camera).listed.includes(plain), 'a plain mesh is not judged by a count');
delete plain.count;
// Children of an empty mesh, hidden meshes, the frustum and the occlusion answer are as before.
assert.ok(lean.frame(scene, camera).listed.includes(child), 'children of an empty mesh are still walked');
boats.visible = false;
assert.ok(!lean.frame(scene, camera).listed.includes(child), 'a hidden mesh hides its children, as in three');
boats.visible = true;
cars.frustumCulled = true; lean.frustum.inside = o => o !== cars;
assert.equal(names(lean.frame(scene, camera).listed), 'child plain', 'outside the view');
lean.frustum.inside = () => true;
lean.self.occluded = o => o === cars;
assert.equal(names(lean.frame(scene, camera).listed), 'child plain', 'behind the houses (src/horizon.js)');
lean.self.occluded = null; cars.frustumCulled = false;
assert.equal(names(lean.frame(scene, camera).listed), 'cars child plain');

// Stock three, for the difference: the empty mesh is listed and updated in every frame.
{
  boats.geometry = new SphereGeometry(); boats.geometry.computeBoundingSphere();
  const old = walker(stock);
  old.frame(scene, camera);
  const again = old.frame(scene, camera);
  assert.ok(again.listed.includes(boats) && again.updated.includes(boats), 'stock three lists it every frame');
  // A scene like the street: 104 empty kinds among 224. The list of the patched walk is that much shorter.
  const street = new Scene();
  for (let i = 0; i < 224; i++) { const m = new InstancedMesh(boats.geometry, material, 2); m.count = i < 104 ? 0 : 2; m.frustumCulled = false; street.add(m); }
  const patched = walker(code);
  old.frame(street, camera); patched.frame(street, camera);
  assert.equal(old.frame(street, camera).listed.length, 224);
  assert.equal(patched.frame(street, camera).listed.length, 120);
}

// The build keeps both parts or stops: the mark after objects.update and the question before it.
assert.equal(code.split(`if ( ${EMPTY_MESH} ) object._emptyOf = geometry.id;`).length, 2, 'the geometry is marked once it has been seen');
assert.equal(code.split(`! ( ${EMPTY_MESH} && object._emptyOf === object.geometry.id && ! Object.hasOwn( object, 'onBeforeRender' ) && ! Object.hasOwn( object, 'onAfterRender' ) ) && (`).length, 2);
assert.match(code, /object\.intersectsFrustum\( frustum \) && ! \( _this\.occluded && _this\.occluded\( object, camera \) \)/, 'the occlusion question is still asked');
assert.throws(() => skipHidden(stock.replace('const geometry = objects.update( object );\n\t\t\t\t\t\tconst material = object.material;\n\n\t\t\t\t\t\tif ( sortObjects ) {\n\n\t\t\t\t\t\t\tif ( object.boundingSphere', 'const geometry = objects.refresh( object );\n\t\t\t\t\t\tconst material = object.material;\n\n\t\t\t\t\t\tif ( sortObjects ) {\n\n\t\t\t\t\t\t\tif ( object.boundingSphere')), /projectObject changed/, 'a three that moved the update stops the build');
assert.throws(() => skipHidden(stock.replace('if ( ! object.frustumCulled || object.intersectsFrustum( frustum ) ) {\n\n\t\t\t\t\t\tconst geometry = objects.update( object );\n\t\t\t\t\t\tconst material = object.material;\n\n\t\t\t\t\t\tif ( sortObjects ) {\n\n\t\t\t\t\t\t\tif ( object.boundingSphere', 'if ( object.intersectsFrustum( frustum ) ) {\n\n\t\t\t\t\t\tconst geometry = objects.update( object );\n\t\t\t\t\t\tconst material = object.material;\n\n\t\t\t\t\t\tif ( sortObjects ) {\n\n\t\t\t\t\t\t\tif ( object.boundingSphere')), /projectObject changed/);
console.log('[PASS] empty instanced meshes stay off the render list', { listed: '224 to 120 in a street-sized scene' });
