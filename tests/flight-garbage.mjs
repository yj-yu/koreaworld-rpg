// A fast flight must not lay out what is left behind before it is ready. Each skipped layout is garbage a phone would have to hold.
import assert from 'node:assert/strict';
import { createAutoFly } from '../src/autofly.js';
import * as THREE from 'three';
import { createBlockShade } from '../public/app-ext/block-shade.js';

class V {
  set(x, y, z) { Object.assign(this, { x, y, z }); return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  setLength(l) { const k = l / this.length(); return this.set(this.x * k, this.y * k, this.z * k); }
}

// 1. The look ahead goes through all boxes of the city a few times, not once for each of its 70 places, and still climbs over a tower.
let reads = 0;
const box = (x, z, w, top) => ({ get x1() { reads++; return x + w; }, x0: x - w, z0: z - w, z1: z + w, top });
const extra = Array.from({ length: 5000 }, (_, i) => box(i * 40 - 1e5, 9e4, 10, 30));
extra.push(box(500, 0, 20, 400));
const fly = createAutoFly({ extra, roofAt: () => -Infinity }, () => 0), out = new V(), P = { x: 0, y: 120, z: 0 };
fly.start({ x: 4000, z: 0 });
fly.step(1 / 60, P, out);
assert.ok(reads <= extra.length * 3 + 200, `one look ahead read ${reads} boxes of ${extra.length}`);
assert.ok(out.y > 0, 'climbs for the tower ahead');
let over = 0;
for (let i = 0; i < 3000 && P.x < 700; i++) {
  fly.step(1 / 60, P, out);
  P.x += out.x / 60; P.y += out.y / 60; P.z += out.z / 60;
  if (Math.abs(P.x - 500) < 20) over = over ? Math.min(over, P.y) : P.y;
}
assert.ok(over > 400, `passes over the 400 m tower at ${Math.round(over)} m`);

// 2. The shade of a tile is not built in fast flight, but tiles that are gone are let go. It is built once the flight slows down.
const house = (x = 0) => ({ x0: x, z0: 0, x1: x + 10, z1: 10, top: 30, pts: [x, 0, x + 10, 0, x + 10, 10, x, 10] });
const collider = { byChunk: new Map([['0,0', [house()]]]), quads: b => [b] };
const renderer = { shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearAlpha: () => 1, getClearColor: c => c, setClearColor() {}, clear() {}, render() {} };
const shade = createBlockShade({ THREE, renderer }), sun = new THREE.Vector3(0, .7, .7);
let now = 0;
const frames = n => { for (let i = 0; i < n; i++) shade.update(0, 100, 0, sun, collider, now += 16); };
frames(3);
assert.equal(shade.tiles.size, 1);
globalThis.__koopRush = true;
collider.byChunk.delete('0,0'); collider.byChunk.set('1,0', [house(500)]);
frames(5);
assert.equal(shade.tiles.size, 0, 'in fast flight the old tile goes and the new one is not built');
globalThis.__koopRush = false;
frames(3);
assert.ok(shade.tiles.get('1,0')?.parts.length, 'built after the flight');

console.log(`PASS flight garbage: one look ahead reads each box at most three times, 400 m tower passed at ${Math.round(over)} m, shade waits for the end of the flight`);
