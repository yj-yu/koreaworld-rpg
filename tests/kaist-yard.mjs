// Courts and bicycle stands of the KAIST campus: shapes, budget and fences, without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { REACH, openYard, push, shape } from '../public/campus/yard.js';

const read = () => JSON.parse(readFileSync('public/campus/yard.json', 'utf8')), { things } = read();
const count = k => things.filter(t => t.kind === k).length;
assert.deepEqual(['tennis', 'futsal', 'soccer', 'badminton', 'lanes'].map(count), [14, 2, 2, 2, 1]);
assert.ok(count('bikes') > 50 && count('fence') >= 4 && things.every(t => REACH[t.kind]));

const slope = (x, z) => .03 * x - .02 * z, scene = new THREE.Scene(), file = new THREE.Group(), mark = new THREE.Group();
const shell = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), camera = new THREE.PerspectiveCamera(), collider = {};
const game = { camera, streamer: { collider }, heightAt: (x, z) => 40 + slope(x - 500, z + 200) };
let arrive; file.add(shell);
const opening = openYard(THREE, shell, { game, load: () => new Promise(go => { arrive = go; }) });
mark.position.set(500, 40, -200); scene.add(mark); mark.add(shell); mark.updateMatrixWorld(true); arrive(read());
const yard = await opening, settle = async () => { for (let i = 0; i < 400 && yard.look(); i++) await new Promise(go => setTimeout(go, 5)); };
assert.equal(collider.yard, yard);

let most = 0;
for (const t of yard.things) {
  const s = shape(t, slope);
  for (const g of [s.solid, s.net]) assert.ok([...g.pos, ...g.nor, ...g.col].every(Number.isFinite) && g.idx.every(i => i < g.pos.length / 3), t.kind);
  assert.ok(s.solid.idx.length, `${t.kind} is empty`);
  for (let i = 0; i < s.solid.pos.length; i += 3) { const y = s.solid.pos[i + 1] - slope(s.solid.pos[i], s.solid.pos[i + 2]); assert.ok(y > -2.5 && y < 5.2, `${t.kind}: ${y} m from the ground`); }
  // The paint of a court stays inside its outline.
  if (['tennis', 'futsal', 'soccer'].includes(t.kind)) for (let i = 0; i < s.solid.pos.length; i += 3) {
    const a = s.solid.pos[i] - t.at[0], b = s.solid.pos[i + 2] - t.at[1], u = a * t.dir[0] + b * t.dir[1];
    assert.ok(Math.abs(u) < t.l / 2 + 1.2, `${t.kind}: ${u} of ${t.l / 2}`);
  }
}
// Wherever one stands: two draws and a bounded number of triangles.
for (const t of yard.things) {
  camera.position.set(500 + t.at[0], 42, -200 + t.at[1]); await settle();
  assert.ok(yard.near.includes(t), t.kind);
  assert.ok(yard.group.children.length <= 2);
  most = Math.max(most, yard.group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0));
}
assert.ok(most < 18000, `${most} triangles`);

// Nobody walks through a fence, at any angle, but its gate is open.
const fence = yard.things.find(t => t.kind === 'fence'), { hold } = shape(fence, slope), R = fence.ring;
const inside = p => { let hit = false; for (let i = 0, j = 3; i < 4; j = i++) if (R[j][1] > p.z !== R[i][1] > p.z && p.x < R[j][0] + (p.z - R[j][1]) * (R[i][0] - R[j][0]) / (R[i][1] - R[j][1])) hit = !hit; return hit; };
let out = 0;
for (let k = 0; k < 360; k++) {
  let p = { x: fence.at[0] + 4, z: fence.at[1] + 1 };
  for (let i = 0; i < 1200; i++) { const q = { x: p.x + Math.cos(k * Math.PI / 180) * .08, z: p.z + Math.sin(k * Math.PI / 180) * .08 }; push(hold, q, p); p = q; }
  if (!inside(p)) out++;
}
assert.ok(out > 0 && out < 60, `${out} of 360 straight walks left through the gate`);

// The same through the step of the walker, in the world.
camera.position.set(500 + fence.at[0], 42, -200 + fence.at[1]); await settle();
const P = new THREE.Vector3(500 + fence.at[0] + 4, 40, -200 + fence.at[1] + 1);
for (let i = 0; i < 900; i++) { const { x, z } = P; P.x += .06; P.z += .04; assert.equal(yard.walk(P, x, z), null); }
assert.ok(inside({ x: P.x - 500, z: P.z + 200 }));
// A stand on a carriageway stays empty.
assert.equal(shape(yard.things.find(t => t.kind === 'bikes'), slope, () => true).solid.idx.length, 0);

camera.position.set(9e4, 0, 0); await settle();
assert.equal(yard.group.children.length, 0, 'nothing is kept of what is far away');
shell.geometry.dispose();
assert.ok(!collider.yard && !yard.group.parent);
console.log(`[PASS] KAIST courts and bicycle stands: ${things.length} places, at most ${most} triangles in 2 draws`);
