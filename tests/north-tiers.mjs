// The northern figures in three versions (design-principle/dynamic-assets). Budgets, shared size and pose,
// low quality, seasons, the PC source and cleanup. Skaters and skiers add parts to one plain set.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as THREE from '../src/three-ns.js'; // the game's own namespace
import { northFigures, bakeFar } from '../scripts/north/people-far.mjs';
import { figureTier, readFar, NEAR, FAR } from '../public/app-ext/north-tiers.js';
import { skaters } from '../public/app-ext/north-skaters.js';

const T = { ...THREE }, raw = inflateRawSync(readFileSync(new URL('../public/north/people-far.bin', import.meta.url)));
assert.ok((await bakeFar()).raw.equals(raw), 'node scripts/north/people-far.mjs');

// Until the list arrives, or when it fails to load, a distant figure keeps its own mesh.
{
  const { fetch, setTimeout } = globalThis, warn = console.warn;
  const { g } = northFigures(T).passenger0, m = new T.Mesh(g);
  const requests = [], retries = [], warnings = [];
  const away = () => { figureTier(T, m, 60, 'passenger0', .001, false); assert.equal(m.geometry, g); };
  try {
    globalThis.fetch = async url => { requests.push(url); return new Response('', { status: 404 }); };
    globalThis.setTimeout = (retry, ms) => retries.push({ retry, ms });
    console.warn = (...args) => warnings.push(args);
    away(); away();
    await new Promise(setImmediate);
    away();
    assert.deepEqual(requests, ['north/people-far.bin']);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0][1].message, /Northern far figures 404/);
    assert.deepEqual(retries.map(r => r.ms), [30000]);
    retries[0].retry();
    away();
    await new Promise(setImmediate);
    assert.deepEqual(requests, ['north/people-far.bin', 'north/people-far.bin']);
    assert.equal(warnings.length, 2);
    assert.deepEqual(retries.map(r => r.ms), [30000, 30000]);
  } finally {
    globalThis.fetch = fetch; globalThis.setTimeout = setTimeout; console.warn = warn;
    g.dispose();
  }
}
readFar(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

const count = g => Math.min(g.drawRange.count, g.index.count) / 3, log = [];
for (const [key, { g: base, mesh, k, people, far, actor }] of Object.entries(northFigures(T))) {
  const m = mesh || new T.Mesh(base), row = far ? key : null, at = (d, low = false) => { figureTier(T, m, d, row, k, low); return m.geometry; };
  const mid = at(15), near = at(3), away = at(60), n = [away, mid, near].map(count);
  assert.equal(mid, base);
  assert.equal(at(3, true), base, 'low quality keeps the normal version');
  assert.equal(at(3), near, 'built once');
  at(NEAR + .5); assert.equal(m.userData.tier, 2, 'no flicker at the edge'); at(NEAR + 1.5); assert.equal(m.userData.tier, 1);
  if (far) { at(FAR + 1); assert.equal(m.userData.tier, 1); at(FAR + 3); assert.equal(m.userData.tier, 0); assert.ok(n[0] <= far && n[0] < n[1], key + ' ' + n); }
  assert.ok(n[2] - n[1] > 700 * Math.min(people, 2) && (n[2] - n[1]) / people < 5000, key + ' ' + n);
  if (people === 1) assert.ok(n[1] <= 5000 && n[2] <= 10000, key + ' ' + n);
  const versions = far ? [near, away] : [near];
  for (const g of versions) {
    assert.ok(g.index.array.every(i => i < g.attributes.position.count));
    // Every pose keeps the added pieces on the body, and no far version shrinks it.
    const used = g === near ? null : new Set(g.index.array), box = a => { const b = new T.Box3(), v = new T.Vector3(); for (let i = 0; i < a.count; i++) if (!used || used.has(i)) b.expandByPoint(v.fromBufferAttribute(a, i)); return b; };
    const a = box(g.attributes.position), b = new T.Box3().setFromBufferAttribute(base.attributes.position);
    assert.ok(b.clone().expandByScalar(.02 / k).containsBox(a), key + ' grows');
    if (g === away && people === 1 && !key.startsWith('angler')) assert.ok(a.expandByScalar(.03 / k).containsBox(b), key + ' shrinks');
    for (const [i, p] of (g.morphAttributes.position || []).entries()) assert.ok(p.array.every(Number.isFinite) && p.count === g.attributes.position.count, key + i);
  }
  // Changing a palette must refresh cached trim, and restoring it must restore
  // every colour byte. Never regenerate geometry or repaint an unchanged palette.
  const source = base.attributes.color, saved = source.array.slice(), color = near.attributes.color;
  const before = color.array.slice(), extra = saved.length;
  source.array.fill(0);
  source.needsUpdate = true;
  assert.equal(at(3), near);
  assert.deepEqual(color.array.subarray(0, extra), source.array, key);
  assert.notDeepEqual(color.array.subarray(extra), before.subarray(extra), key);
  source.array.set(saved);
  source.needsUpdate = true;
  assert.equal(at(3), near);
  assert.deepEqual(color.array, before, key);
  const version = color.version;
  at(3);
  assert.equal(color.version, version, key);
  if (actor) { // a change of season repaints the added pieces too
    const before = at(3).attributes.color.array.slice(-3000); actor.dress(-5, 1); at(3);
    assert.notDeepEqual(m.geometry.attributes.color.array.slice(-3000), before, key);
    if (key === 'officer') { assert.equal(count(m.geometry), m.geometry.index.count / 3); at(60); assert.equal(count(m.geometry), away.index.count / 3); assert.ok(count(m.geometry) > n[0]); at(3); actor.dress(15, 5); at(3); assert.equal(count(m.geometry), n[2]); }
  }
  globalThis.__koopActivities = () => {}; for (const d of [2, 60]) assert.equal(at(d), base, 'the PC client reads the full figure'); delete globalThis.__koopActivities;
  let freed = 0; for (const g of [base, ...versions]) g.addEventListener('dispose', () => freed++);
  versions.at(-1).dispose(); assert.equal(freed, versions.length + 1, 'all versions are freed together');
  log.push(key + ' ' + n.join('/'));
}
console.log('[PASS] north far/normal/detailed:', log.join(', '));

// Skaters: the plain set always holds everyone, in the order the PC client expects.
for (const key of ['outdoorRink', 'skatePark']) {
  const scene = new T.Scene(), crowd = skaters({ T, scene, site: { key, x: 0, y: 0, z: 0, angle: 0 } }), group = scene.children[0];
  const total = () => group.children.reduce((s, b) => s + b.count, 0), stand = (x, z) => { crowd.frame(0, { x, y: .6, z }); return group.children.map(b => b.count); };
  const away = stand(400, 400); assert.equal(group.children.length, 4);
  globalThis.__game = { env: { quality: 'med' }, mobile: {} };
  const v = new T.Matrix4(); group.children[0].getMatrixAt(0, v); const [x, , z] = v.elements.slice(12);
  const near = stand(x, z); assert.equal(group.children.length, 8);
  assert.deepEqual(near.slice(0, 4), away, 'the plain set does not change'); assert.ok(near[4] > 0 && near[6] > 0 && near[7] > 0);
  globalThis.__game.env.quality = 'low'; const low = stand(x, z); assert.ok(low[4] > 0 && !low[6] && !low[7], 'low quality has no fittings');
  globalThis.__game.env.quality = 'med'; assert.deepEqual(stand(400, 400).slice(4), [0, 0, 0, 0]);
  crowd.dispose(); assert.ok(!scene.children.length && !group.children.length); assert.ok(total() === 0);
  delete globalThis.__game;
}
console.log('[PASS] skaters add rounded parts and fittings nearby without touching the plain set');
