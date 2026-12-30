// The hand built places of Busan: every site builds from any ground, stays inside its cost limit, keeps clear of houses and does nothing far away.
import assert from 'node:assert/strict';
import { buildAll, shapes, walk, X, Z } from '../public/props-ext/site-kit.js';
import { PLACES } from '../public/props-ext/busan-places.js';
import { hillHome, hillView, VIEW, paintHill } from '../public/structs/hill-paint.js';
import { envelope, profile } from '../public/props-ext/blueline.js';

const LIMIT = 20500; // triangles of one place
const hills = (x, z) => 14 + 5 * Math.sin(x / 60) * Math.cos(z / 45) + 2 * Math.sin((x + z) / 17);
const block = (x, z, w, h, top) => ({ k: 2, top, pts: Float32Array.from([x, z, x + w, z, x + w, z + h, x, z + h]), x0: x, x1: x + w, z0: z, z1: z + h });
for (const [name, lon, lat, radius, load] of PLACES) {
  const { site } = await load(), d = Math.hypot(site.x - X(lon), site.z - Z(lat));
  assert.ok(site.show + d <= radius + 60, `${name}: its file is fetched before it has to show (${site.show} + ${d.toFixed(0)} > ${radius})`);
  // a grid of small houses round the middle, listed under every tile the site asks for
  const list = []; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) list.push(block(site.x + i * 23, site.z + j * 21, 8, 7, hills(site.x + i * 23, site.z + j * 21) + 5));
  const tiles = new Map(); for (const b of list) { const k = Math.floor(b.x0 / 500) + ',' + Math.floor(b.z0 / 500); tiles.set(k, [...(tiles.get(k) || []), b]); }
  for (const [label, ground] of [['hills', hills], ['flat', () => 3]]) {
    const K = shapes(site.x, site.z); buildAll(site, K, { ground, streamer: { collider: { byChunk: tiles } }, THREE: {}, hero: () => undefined });
    assert.ok(K.tris > 200 && K.tris < LIMIT, `${name} on ${label}: ${K.tris} triangles`);
    for (const L of [K.lists.far, K.lists.near]) { assert.ok(L.P.every(Number.isFinite) && L.N.every(Number.isFinite), `${name} on ${label}: finite corners`); assert.ok(L.I.every(i => i < L.P.length / 3), `${name}: indices in range`); }
    assert.ok(K.solids.every(s => s.pts.every(Number.isFinite) && s.x1 > s.x0 && s.z1 > s.z0), `${name}: solids`);
  }
  assert.ok(site.probes.length >= 3 && site.probes.every(([x, z]) => Math.hypot(x - site.x, z - site.z) < site.show), `${name}: probes near the site`);
}
// blueline: no steep climbs, cabins always clear of the ground
assert.deepEqual(envelope([0, 10, 0], 10, .1), [9, 10, 9]);
const L = profile(hills);
for (let i = 1; i < L.n; i++) { assert.ok(Math.abs(L.sky[i] - L.sky[i - 1]) < 8 * .036); assert.ok(L.sky[i] - L.G(i, -3.7) > 4 && L.sky[i] - L.tram[i] > 5.5); }
// paint: only houses of the village, deterministic, the statue looks over a free slope
assert.ok(hillHome(179230, 273950) && !hillHome(181000, 273950));
assert.ok([5, 12, 20].some(d => hillView(VIEW.x + VIEW.ux * d, VIEW.z + VIEW.uz * d) > 0));
const paint = (x, z) => { const w = [.4, .4, .4], r = [.3, .3, .3]; paintHill(w, r, x, z, 5); return [...w, ...r]; };
{ const w = [.5, .3, .6], r = [.3, .3, .3]; paintHill(w, r, VIEW.x - 40, VIEW.z - 40, 15, 60); assert.ok(Math.max(...w) - Math.min(...w) < .1, 'a school keeps plain walls'); }
assert.deepEqual(paint(179230, 273950), paint(179230, 273950)); assert.deepEqual(paint(181000, 273950), [.4, .4, .4, .3, .3, .3]);
assert.equal(walk([[0, 0], [10, 0]], 5).length, 2);
console.log('busan-places ok');
// lifetime: built in slices, moved with the ground, not rebuilt when nothing changed, given back when far
{
  const { createSite } = await import('../public/props-ext/site-kit.js');
  let level = 5, builds = 0; const scene = { list: new Set(), add(m) { this.list.add(m); m.scene = this; } }, extra = new Set();
  class Geo { constructor() { this.userData = {}; this.attributes = {}; } setAttribute(k, v) { this.attributes[k] = v; } setIndex(i) { this.index = i; i.count = i.array.length; } computeBoundingSphere() {} setDrawRange(a, b) { this.drawn = b; } dispose() { this.gone = true; } }
  const THREE = { BufferGeometry: Geo, BufferAttribute: class { constructor(a) { this.array = a; } }, MeshLambertMaterial: class {}, Mesh: class { constructor(g, m) { this.geometry = g; this.material = m; this.children = []; this.position = { set() {} }; } removeFromParent() { this.scene.list.delete(this); } } };
  const G = globalThis.__game = { st: { pos: { x: 0, z: 0 } }, camera: {}, heightAt: () => level, THREE, streamer: { collider: { addExtra: l => l.forEach(s => extra.add(s)), removeExtra: l => l.forEach(s => extra.delete(s)) } }, hour: 12 };
  const s = createSite(scene, { id: 't', x: 0, z: 0, show: 100, near: 50, probes: [[0, 0]], *build(K, { ground }) { builds++; K.box(0, ground(0, 0), 0, 1, 1, 1, 0xffffff); yield; K.block(0, 0, 1, 1, 3); yield; K.near(() => K.box(3, 0, 0, 1, 1, 1, 0xffffff)); } });
  const now = performance.now.bind(performance); let skip = 0; performance.now = () => now() + skip; const tick = async () => { skip += 3000; s.update(); await new Promise(r => setTimeout(r, 40)); s.update(); };
  await tick(); assert.equal(scene.list.size, 1); assert.equal(extra.size, 1); assert.equal(s.mesh.geometry.drawn, 60);
  G.st.pos.x = 80; await tick(); assert.equal(s.mesh.geometry.drawn, 30, 'small parts are left out from afar'); assert.equal(builds, 1);
  level = 2; await tick(); assert.equal(builds, 2, 'lower ground, new build'); assert.equal(scene.list.size, 1); assert.equal(extra.size, 1);
  G.st.pos.x = 500; for (let i = 0; i < 62; i++) s.update(); assert.equal(scene.list.size, 0); assert.equal(extra.size, 0);
  // Depart between generator slices, before there is a mesh to hide.
  G.st.pos.x = 0;
  skip += 3000;
  s.update();
  G.st.pos.x = 500;
  s.update();
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(scene.list.size, 0, 'a stale build cannot publish after departure');
  assert.equal(extra.size, 0);
  G.camera.position = { x: 0, z: 0 };
  await tick();
  assert.equal(extra.size, 1, 'the remote camera can still visit');
  G.streamer = { collider: {} };
  s.dispose();
  assert.equal(extra.size, 0, 'unregister with the collider that received the boxes');
  performance.now = now;
}
console.log('busan-places lifetime ok');

// the beaches: the fountain of Dadaepo keeps its hours, its sea is water again and the parasols of Gwangalli stand apart from each other
{
  const { fountainMode, fountainJets, FOUNTAIN } = await import('../public/props-ext/busan-beach-dadaepo.js'), { spots } = await import('../public/props-ext/busan-beach-gwangalli.js');
  const at = day => Date.parse(day + 'T12:00:00+09:00');
  assert.equal(fountainMode(at('2026-08-01'), 20.1), 'show', 'Saturday in August'); assert.equal(fountainMode(at('2026-08-01'), 21.1), 'show', 'second show at the weekend');
  assert.equal(fountainMode(at('2026-08-04'), 21.1), null, 'one show on a Tuesday'); assert.equal(fountainMode(at('2026-08-03'), 20.1), null, 'closed on Mondays');
  assert.equal(fountainMode(at('2026-09-05'), 19.6), 'show', 'earlier in September'); assert.equal(fountainMode(at('2026-08-04'), 15.1), 'play'); assert.equal(fountainMode(at('2026-04-04'), 15.1), null); assert.equal(fountainMode(at('2026-01-10'), 20.1), null, 'no water in winter');
  for (const mode of ['show', 'play']) assert.ok(fountainJets(mode, () => 3).every(j => Math.hypot(j.at[0] - FOUNTAIN.x, j.at[2] - FOUNTAIN.z) < FOUNTAIN.r && j.h <= 55));
  assert.ok(spots.length > 60); spots.forEach(([x, z], i) => spots.slice(0, i).forEach(([a, b]) => assert.ok(Math.hypot(x - a, z - b) > 2.8, `parasols ${i}`)));
  // the pine wood of Dadaepo: planted in blocks, off the paths, filled up round the walker and taken away again with the place
  const { pines, plantPines } = await import('../public/props-ext/busan-beach-pines.js'), { inBelt } = await import('../public/app-ext/coast-pines.js'), all = pines().flat();
  assert.ok(all.length > 300 && all.length < 900, `${all.length} pines`); assert.ok(all.filter(([x, z]) => inBelt(x, z)).length > all.length * .9, 'the trees of the map turn to pines in the same wood');
  const stand = new Set(), lane = { ax: 175300, az: 279560, bx: 175500, bz: 279720, w: 3 }, data = {};
  const g = { camera: { position: { x: 175395, z: 279690 } }, scene: { userData: data }, streamer: { roadSegsAround: () => [lane], addTrees: (kind, m) => { const q = { kind, m }; stand.add(q); return () => stand.delete(q); } } };
  const count = () => [...stand].reduce((n, q) => n + q.m.length / 16, 0), fell = plantPines(g, () => 3), few = count();
  assert.ok(few > 0 && few < all.length * .6, 'a share is seen from afar'); assert.ok([...stand].every(q => q.kind === 'pine'));
  await new Promise(r => setTimeout(r, 900)); assert.ok(count() > few, 'fuller round the walker'); assert.ok(data.lakeTree(175395, 279690) < 20);
  for (const q of stand) for (let i = 0; i < q.m.length; i += 16) { const x = q.m[i + 12] - lane.ax, z = q.m[i + 14] - lane.az, L = Math.hypot(200, 160), t = (x * 200 + z * 160) / L; if (t > 0 && t < L) assert.ok(Math.abs(x * 160 - z * 200) / L > 2.1, 'no pine on the path'); }
  fell(); assert.equal(stand.size, 0); assert.equal(data.lakeTree, undefined);
  const { flatAt } = await import('../public/nature/tidal-flats.js'), wide = flatAt(35.0445, 128.9625, 1.2), delta = flatAt(35.06, 128.90, 1.2);
  assert.ok(wide.width * 4 < delta.width, 'the flat before Dadaepo is narrower than the one of the estuary');
}
console.log('busan beaches ok');
