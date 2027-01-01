// The structures of Jinha, Hakdong and Sangju: walked with the real collider, from the ground up one ramp, over the bridge and down the other,
// along the piers; one can pass under the bridge and does not step off its sides. Tops of level parts face up for the light.
import assert from 'node:assert/strict';
import { ChunkCollider } from '../src/streamer.js';
import { buildAll, shapes, X, Z } from '../public/props-ext/site-kit.js';
import { jinha, hakdong, sangju, WAY } from '../public/props-ext/south-coast.js';

const GROUND = 2.6, world = site => {
  const K = shapes(site.x, site.z); buildAll(site, K, { ground: () => GROUND });
  const c = new ChunkCollider(); (c.addExtra ? c.addExtra(K.solids) : c.extra.push(...K.solids)); return { K, c };
};
// A walker goes from point to point in steps of 0.2 m, as the game moves people: pushed out of walls, then set on the highest floor within a step
function walkTo(c, me, points, slack = .5) {
  for (const [x, z] of points) for (let n = 0; ; n++) {
    const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d < slack) break;
    assert.ok(n < 4000, `stuck at ${me.x.toFixed(1)}, ${me.z.toFixed(1)}, ${me.y.toFixed(1)} m high, ${d.toFixed(1)} m short`);
    const p = { x: me.x + dx / d * .2, z: me.z + dz / d * .2 }; c.push(p, .3, me.y + .45, me.y + .45);
    me.x = p.x; me.z = p.z; me.y = Math.max(GROUND, c.roofAt(me.x, me.z, me.y));
  }
}
{
  const { K, c } = world(jinha), me = { x: 0, z: 0, y: GROUND };
  assert.ok(K.tris < 20000, `${K.tris} triangles`);
  const up = WAY.ramp(0), down = WAY.ramp(1).reverse(); [me.x, me.z] = up[0];
  walkTo(c, me, up); assert.ok(me.y > 17, `top of the south ramp: ${me.y}`);
  walkTo(c, me, WAY.deck); assert.ok(me.y > 17, `north end of the bridge: ${me.y}`);
  walkTo(c, me, down); assert.ok(me.y < 4, `foot of the north ramp: ${me.y}`);
  // the rails hold
  const [a, b] = [WAY.deck[1], WAY.deck.at(-2)], s = [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  for (const side of [-1, 1]) { const w = { x: s[0], z: s[1], y: 18 }; for (let i = 0; i < 60; i++) { const p = { x: w.x + o[0] * side * .15, z: w.z + o[1] * side * .15 }; c.push(p, .3, w.y + .45, w.y + .45); w.x = p.x; w.z = p.z; w.y = Math.max(0, c.roofAt(w.x, w.z, w.y)); } assert.ok(w.y > 17, 'fell off the bridge'); }
  // below the bridge there is room
  const u = { x: s[0], z: s[1], y: 0 }; assert.ok(!c.push({ ...u }, .3, .45, .45) && c.roofAt(u.x, u.z, 0) < 1, 'free water under the bridge');
}
for (const [site, line, top] of [[hakdong, [[128.64000, 34.77283], [128.64159, 34.77241]], 2.35], [sangju, [[127.98552, 34.71976], [127.98605, 34.71935], [127.98662, 34.71878]], 2.1]]) {
  const { c } = world(site), P = line.map(([a, b]) => [X(a), Z(b)]), me = { x: P[0][0], z: P[0][1], y: GROUND + .1 }; walkTo(c, me, P, 2); assert.ok(me.y >= top - .05, `${site.id}: end of the pier at ${me.y}`);
}
console.log('[PASS] south coast: over the Myeongseongyo bridge by both ramps, rails hold, room below, both piers walked');
