// Gyeongju's old city up close (public/props/gyeongju-sites.js, tumuli-look.js): geometry, outlines, budget, loading and clean-up.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as FULL from 'three';
import * as G from '../public/props/gyeongju-sites.js';
import { WALL, POND } from '../public/props/gyeongju-sites-data.js';
import { moundGeometry, moundSolids, rise } from '../public/props/tumuli-look.js';

// These modules only get the classes that src/street-props-bundle.js hands over
const THREE = Object.fromEntries(fs.readFileSync('src/street-props-bundle.js', 'utf8').match(/THREE: \{([^}]+)\}/)[1].split(',').map(k => [k.trim(), FULL[k.trim()]]));
for (const f of ['hanok-signs.js', 'gyeongju-sites.js', 'tumuli-look.js']) for (const m of fs.readFileSync('public/props/' + f, 'utf8').matchAll(/\bTHREE\.([A-Za-z_]\w*)/g)) assert.ok(THREE[m[1]], f + ' uses THREE.' + m[1]);

const H = (x, z) => 56.2 + .3 * Math.sin(x * .02) + .2 * Math.cos(z * .03), date = new Date(Date.UTC(2026, 0, 15)), tris = {};
for (const s of G.SITES) {
  const w = s.build(H, date), g = G.geometry(THREE, w.list), p = g.attributes.position, n = g.attributes.normal;
  tris[s.id] = p.count / 3;
  assert.ok(p.array.every(Number.isFinite) && g.attributes.color.array.every(v => v >= 0 && v <= 1.6), s.id + ' finite');
  assert.ok(tris[s.id] > 500 && tris[s.id] < 22000, s.id + ' budget ' + tris[s.id]);
  // The winding agrees with the normal, or the face would vanish
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new THREE.Vector3(); let bad = 0;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); N.fromBufferAttribute(n, i); if (b.cross(c).dot(N) <= 0) bad++; }
  assert.equal(bad, 0, s.id + ' winding');
  for (const q of w.solids) assert.ok(q.x1 > q.x0 && q.z1 > q.z0 && q.top > 50 && q.pts.length === 8, s.id + ' solid');
}
// The bank stands on the water side of the mapped outline and its foot is under water
{ const { b } = G.buildPond(H), y = b.arrays().position[0].filter((_, i) => i % 3 === 1); assert.ok(Math.min(...y) < G.WATER - .5); }
const area = R => R.reduce((s, _, i) => i & 1 ? s : s + R[i] * R[(i + 3) % R.length] - R[(i + 2) % R.length] * R[i + 1], 0);
assert.ok(POND.rings.length === 3 && POND.rings.every(R => area(R) > 0) && WALL.runs.length > 3, 'rings run the same way round');
// Mounds: crown 1, toe 0 with no crease, faces up, and the lowest solid stops a walker before the slope
{ const g = moundGeometry(THREE), p = g.attributes.position, ix = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let down = 0;
  for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)).sub(a); c.fromBufferAttribute(p, ix.getX(i + 2)).sub(a); if (b.cross(c).y < -1e-9) down++; }
  assert.ok(!down && rise(0) === 1 && rise(1) === 0 && rise(.98) < .03, 'mound');
  const S = moundSolids({ x: 0, z: 0, y: 10, yaw: .4, s: [20, 12, 16] }); assert.ok(S[0].top > 10.5 && S.at(-1).top < 22 && S.every((q, i) => !i || q.top > S[i - 1].top)); }
// Loading: nothing far away, a mesh and solids beside the pond, all gone after dispose
{ const scene = new FULL.Scene(), extra = [], pool = new FULL.Mesh(new FULL.BufferGeometry(), new FULL.ShaderMaterial({ uniforms: { uGlow: { value: 1 } } })); pool.name = 'streetlight-pools'; scene.add(pool);
  const o = { scene, coll: { extra }, heightAt: H, streamer: { hasTerrainAt: () => true } }, m = G.create(o, THREE), run = (x, z) => { for (let i = 0; i < 121; i++) m.update(i, { x, z }); };
  run(190000, 192000); assert.equal(m.live.size, 0);
  run(POND.o[0] - 60, POND.o[1]); assert.ok(m.live.has('wolji') && extra.length > 20);
  assert.ok(m.live.get('wolji').mesh.material.userData.U.uGl.value > 1, 'lamps follow the street lights');
  assert.ok(scene.children.length - 1 <= 3); run(190000, 192000); assert.ok(m.live.size === 0 && extra.length === 0);
  run(POND.o[0], POND.o[1]); m.dispose(); assert.ok(scene.children.length === 1 && extra.length === 0); }
{ const { boards, WORDS, COLS, ROWS } = await import('../public/props/hanok-signs.js');
  const B = boards([{ x: 5, y: 3, z: 7, s: [.06, .5, 2.2] }, { x: 5, y: 3, z: 7, s: [.06, .5, 2.2], sg: 1, g: .4, nx: 0, nz: 1 }]);
  assert.ok(B.length === 2 && B[0].z > 7 && B[0].cell % COLS === 1 && B.every(b => b.cell < COLS * ROWS) && B[1].z > 7.5 && B[1].y < 1, 'a plaque and a leaning board per front');
  assert.ok(WORDS.length === COLS && WORDS.every(w => w.length === ROWS && new Set(w).size === ROWS)); }
for (const f of ['hanok-signs.js', 'gyeongju-sites.js', 'gyeongju-sites-data.js', 'tumuli-look.js']) assert.ok(!/[\u2014\u2013\u00b7]/.test(fs.readFileSync('public/props/' + f, 'utf8')), f);
console.log('[PASS] gyeongju-sites', JSON.stringify(tris));
