// What only one beach of the east coast has: every place builds in summer and in winter, on any ground, inside its cost limit, and is fetched in time.
import assert from 'node:assert/strict';
import { buildAll, shapes, X, Z } from '../public/props-ext/site-kit.js';
import { PLACES } from '../public/props-ext/east-places.js';
import { isOpen, SEASON } from '../public/props-ext/east-beaches.js';

const LIMIT = 20000, waves = (x, z) => 4 + 2 * Math.sin(x / 60) * Math.cos(z / 45), house = (x, z, w, h) => ({ k: 2, top: 9, pts: Float32Array.from([x, z, x + w, z, x + w, z + h, x, z + h]), x0: x, x1: x + w, z0: z, z1: z + h });
const inside = (b, x, z) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
const near = (f, x, z) => Math.hypot(f.pts.reduce((s, q) => s + q[0] / 4, 0) - x, f.pts.reduce((s, q) => s + q[1] / 4, 0) - z) < 8;
const WALKS = { 'gyeongpo beach': [[70, [[37.80553, 128.90895], [37.8066, 128.90975]]]], 'maengbang beach': [[20, [[37.38813, 129.23725]]]], 'sokcho beach': [[60, [[38.1921, 128.6037]]]], 'naksan beach': [[15, [[38.1185, 128.6339]]]] };
const tris = {};
for (const open of [true, false]) {
  globalThis.__beachOpen = open;
  for (const [name, lon, lat, radius, load] of PLACES) {
    const { site } = await load(), d = Math.hypot(site.x - X(lon), site.z - Z(lat));
    assert.ok(site.show + d <= radius + 60, `${name}: its file is fetched before it has to show (${site.show} + ${d.toFixed(0)} > ${radius})`);
    assert.ok(site.probes.length >= 3 && site.probes.every(([x, z]) => Math.hypot(x - site.x, z - site.z) < site.show), `${name}: probes near the site`);
    const list = []; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) list.push(house(site.x + i * 23, site.z + j * 21, 8, 7));
    for (const [label, ground] of [['waves', waves], ['flat', () => 2], ['sea', () => -2]]) {
      const K = shapes(site.x, site.z); buildAll(site, K, { ground, streamer: { collider: { byChunk: new Map([['0,0', list]]) } }, THREE: {} });
      assert.ok(K.tris < LIMIT, `${name} on ${label}: ${K.tris} triangles`);
      for (const L of [K.lists.far, K.lists.near]) { assert.ok(L.P.every(Number.isFinite) && L.N.every(Number.isFinite), `${name} on ${label}: finite corners`); assert.ok(L.I.every(i => i < L.P.length / 3), `${name}: indices`); }
      assert.ok(K.solids.every(s => s.pts.every(Number.isFinite) && s.x1 > s.x0 && s.z1 > s.z0), `${name}: solids`);
      for (const [x, y, z, h] of K.pines || []) { assert.ok(!list.some(b => inside(b, x, z)), `${name}: no pine in a house`); assert.ok(y > .5 && h > 4 && h < 15, `${name}: pines stand on dry land`); }
      assert.ok((K.floors || []).every(f => f.pts.flat().every(Number.isFinite) && f.top > f.low), `${name}: floors`);
      if (label === 'flat' && open) for (const [n, at] of WALKS[name] || []) assert.ok(K.floors.length > n && at.every(([la, lo]) => K.floors.some(f => near(f, X(lo), Z(la)))), `${name}: its walk can be stood on`);
      if (label === 'flat') tris[name + open] = K.tris;
    }
  }
}
delete globalThis.__beachOpen;
// summer pieces go with the season, the rest stays
for (const n of ['gyeongpo', 'naksan']) assert.ok(tris[n + ' beachtrue'] > tris[n + ' beachfalse'] + 500, `${n}: summer pieces are taken in`);
for (const n of ['sokcho', 'jukdo', 'maengbang', 'anmok']) assert.equal(tris[n + ' beachtrue'], tris[n + ' beachfalse'], `${n}: stands all year`);
const at = (md, h = 12) => Date.parse(`2026-${md}T${String(h).padStart(2, '0')}:00:00+09:00`);
for (const [id, [a, b]] of Object.entries(SEASON)) { assert.ok(isOpen(id, at(a, 0)) && isOpen(id, at(b, 23)), `${id}: first and last day, Korean time`); assert.ok(!isOpen(id, at('01-10')) && !isOpen(id, at('09-10'))); }
console.log('east-beaches ok');
