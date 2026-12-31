// A hanok village is set on the ground a piece at a time (public/props/landmark-ground.js, public/lib/nearest-poly.js): the house of
// every piece, the order of the fine parts and the moved corners have to be those of the plain way, and no step may do it all.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { nearestPoly, outlines } from '../public/lib/nearest-poly.js';
import { layStrips, make, nearStrips } from '../public/props/landmark-ground.js';

let seed = 11;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * random();

// 1. The nearest outline, asked the way a model asks: many pieces of one house, then a jump to another
const ring = (x, z, r, n, turn) => ({ pts: Array.from({ length: n }, (_, i) => [x + r * Math.cos(turn + i / n * 2 * Math.PI), z + r * .7 * Math.sin(turn + i / n * 2 * Math.PI)]), h: 5 });
const houses = Array.from({ length: 240 }, () => ring(between(-300, 300), between(-300, 300), between(3, 11), 3 + Math.floor(random() * 6), random()));
houses.push(houses[7], ring(900, 900, 5, 4, 0)); // the same outline twice, one far away
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const side = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
const away = (x, z, P) => inside(x, z, P) ? 0 : Math.min(...P.map((p, i) => side(x, z, P[(i || P.length) - 1], p)));
const scan = (x, z) => { let best = 0, bd = Infinity; houses.forEach((h, b) => { const d = away(x, z, h.pts); if (d < bd) { bd = d; best = b; } }); return best; };
const out = outlines(houses), find = nearestPoly(out);
let asked = 0;
for (let k = 0; k < 300; k++) {
  const h = houses[Math.floor(random() * houses.length)].pts[0];
  for (let i = 0; i < 12; i++) { const x = h[0] + between(-9, 9), z = h[1] + between(-9, 9); assert.equal(find(x, z), scan(x, z), `piece at ${x}, ${z}`); asked++; }
  const x = between(-2e3, 2e3), z = between(-2e3, 2e3); assert.equal(find(x, z), scan(x, z), `far piece at ${x}, ${z}`);
}
for (let k = 0; k < 2000; k++) { const b = Math.floor(random() * houses.length), [cx, cz] = houses[b].pts[1], x = cx + between(-20, 20), z = cz + between(-20, 20); assert.equal(out.away(b, x, z), away(x, z, houses[b].pts)); }
assert.equal(find(NaN, 0), 0);
let looks = 0; const counted = nearestPoly({ ...out, away: (...a) => (looks++, out.away(...a)) });
for (let i = 0; i < 500; i++) counted(houses[3].pts[0][0] + between(-1, 1), houses[3].pts[0][1] + between(-1, 1));
assert.ok(looks < 500 * 6, `pieces of one house look at few others (${looks} looks)`);

// 2. The triangles of each strip in the order in which they lie along it, equal places in their old order
function strips(z) {
  const tris = 6000, S = 300, P = new Float32Array((S + tris * 3) * 3), at = [S, S + 3 * 1500, S + 3 * 1500, S + 3 * 1501, S + 3 * tris];
  for (let i = 0; i < P.length; i++) P[i] = Math.round(between(-40, 40)) * (random() < .02 ? 0 : 1); // whole metres: many equal places, and both zeros
  const g = new THREE.BufferGeometry(), o = new THREE.Mesh(g);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: S + tris * 3 }, (_, k) => k), 1));
  o.position.set(3.25, 1, -2.5); o.scale.set(1.5, 1, .75); o.userData = { standardCount: S, strips: { z, p0: -60, w: 30, at, most: tris * 3 } };
  return o;
}
for (const z of [0, 1]) {
  const o = strips(z), { at } = o.userData.strips, S = at[0], ix = o.geometry.index.array.slice(), P = o.geometry.attributes.position; o.updateMatrix();
  const m = o.matrix.elements, place = new Float32Array((ix.length - S) / 3);
  for (let t = 0; t < place.length; t++) for (let j = 0; j < 3; j++) { const i = ix[S + 3 * t + j]; place[t] += (z ? m[0] * P.getX(i) + m[12] : m[10] * P.getZ(i) + m[14]) / 3; }
  let steps = 0; for (const _ of layStrips(o)) steps++;
  assert.ok(steps >= at.length - 1, 'a strip a step');
  const { all, side: laid } = o.userData.laid, want = ix.slice(), wantSide = new Float32Array(place.length);
  for (let k = 0; k + 1 < at.length; k++) { const a = (at[k] - S) / 3; Array.from({ length: (at[k + 1] - at[k]) / 3 }, (_, i) => a + i).sort((i, j) => place[i] - place[j]).forEach((t, i) => { wantSide[a + i] = place[t]; want.set(ix.subarray(S + 3 * t, S + 3 * t + 3), at[k] + 3 * i); }); }
  assert.deepEqual(all, want); assert.deepEqual(laid.map(v => v + 0), wantSide.map(v => v + 0));
  assert.deepEqual(o.geometry.index.array, ix, 'nothing on the picture changes before the village is near');
  const plain = strips(z); plain.geometry = o.geometry.clone(); // without the way through prepareSteps
  for (const [dx, dz] of [[0, 0], [25, -10], [-70, 40]]) { nearStrips(o, dx, dz); nearStrips(plain, dx, dz); assert.equal(o.userData.n, plain.userData.n); assert.deepEqual(o.geometry.index.array.slice(0, o.userData.n), plain.geometry.index.array.slice(0, plain.userData.n)); }
  assert.ok(!o.userData.laid, 'the list is handed over, not kept twice');
}

// 3. A village and the props of a street move with their ground, many steps for many corners
const G = make(THREE);
function village(n) {
  const P = [], coll = [];
  for (let k = 0; k < n; k++) { const x = k % 40 * 12, z = Math.floor(k / 40) * 12, y = random() * 4; coll.push({ pts: [[x - 4, z - 4], [x + 4, z - 4], [x + 4, z + 4], [x - 4, z + 4]], h: 5 });
    const g = new THREE.BoxGeometry(6, 3, 6, 4, 4, 4).translate(x, y + 1.5, z), q = g.toNonIndexed().attributes.position.array; for (const v of q) P.push(v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3)); g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i));
  return { mesh: new THREE.Mesh(g), coll };
}
const height = (x, z) => Math.sin(x / 50) * 6 + z / 40;
for (const props of [false, true]) {
  const { mesh, coll } = village(160), before = mesh.geometry.attributes.position.array.slice(), e = { x: 0, z: 0, ry: 0, scale: 1, coll, h: 5, fitProps: props };
  const it = G.prepareSteps(e, [mesh]); let steps = 0, r; while (!(r = it.next()).done) steps++;
  const F = r.value; assert.ok(steps > before.length / 3 / 16384 * 2, `${steps} steps`);
  const moving = F.conformSteps(e, height, 0, null, 0); let pieces = 0, last; while (!(last = moving.next()).done) pieces++;
  assert.equal(last.value, true); assert.ok(pieces >= before.length / 3 / 16384, `${pieces} pieces`); assert.equal(F.conform(e, height, 0, null, 0), false, 'the same ground: nothing to do');
  const after = mesh.geometry.attributes.position.array, [part] = F.parts;
  for (let i = 0; i < part.n; i++) { const up = F.delta[part.own[part.cid[i]]]; assert.equal(after[i * 3], before[i * 3]); assert.equal(after[i * 3 + 1], Math.fround(before[i * 3 + 1] + up)); assert.equal(after[i * 3 + 2], before[i * 3 + 2]); }
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position); assert.deepEqual(mesh.geometry.boundingBox, box);
}
console.log(`PASS village-steps (${asked} pieces, ${looks} looks for 500 pieces of one house)`);
