// Animals in three versions (design-principle/dynamic-assets): the street cat, the plaza pigeon and the DMZ animals. Checks the triangle budgets,
// that the versions share size and place, who gets which version, and cleanup.
import * as THREE from 'three';
import assert from 'node:assert/strict';
const three = await import('../src/three-ns.js'); // the game's own namespace: a class it leaves out must fail here

// ---- 1. cat and pigeon ----
{
  const S = await import('../public/journey/street-animals.js'), { COATS } = await import('../public/journey/cat-core.js'), T = { ...three };
  const count = g => g.index.count / 3, box = g => { g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()); };
  const MAX = [1500, 5000, 10000];
  const check = (name, make) => {
    const g = [0, 1, 2].map(make), c = g.map(count);
    c.forEach((n, l) => assert.ok(n > 0 && n <= MAX[l] && (!l || n > c[l - 1]), `${name} version ${l}: ${n}`));
    for (const x of g) { assert.ok(x.attributes.position.array.every(Number.isFinite) && x.attributes.normal.array.every(Number.isFinite)); assert.ok(Math.max(...x.index.array) < x.attributes.position.count); }
    const s = g.map(box); for (const x of s) for (const k of 'xyz') assert.ok(Math.abs(x[k] - s[1][k]) < .035, `${name} ${k} differs between versions`);
    g.forEach(x => x.dispose()); return c;
  };
  for (const coat of COATS) check(coat.id, l => S.catGeometry(T, coat, l));
  console.log('[PASS] cat', check('cat', l => S.catGeometry(T, COATS[0], l)), 'pigeon', check('pigeon', l => S.pigeonGeometry(T, l, true)), 'wing', check('wing', l => S.wingGeometry(T, l)));
  // left and right wings are mirror images
  const [r, l] = [1, -1].map(s => S.wingGeometry(T, 1, s)); r.computeBoundingBox(); l.computeBoundingBox();
  assert.ok(Math.abs(r.boundingBox.max.x + l.boundingBox.min.x) < 1e-6 && r.boundingBox.max.x > .2);
  assert.deepEqual([S.levelAt(3, false), S.levelAt(3, true), S.levelAt(10, false), S.levelAt(30, false), S.levelAt(5.5, false, 2), S.levelAt(5.5, false, 1)], [2, 1, 1, 0, 2, 1]);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1); let low = false;
  const drop = S.placeCat(T, scene, { x: 100, z: 50, yaw: 1, coat: COATS[1] }, 3, () => low), cat = scene.children[0];
  const from = d => { cam.position.set(100 + d, 3.2, 50); cam.updateMatrixWorld(); cat.onBeforeRender(null, scene, cam); return count(cat.geometry); };
  const [near, mid, far] = [from(2), from(10), from(40)]; assert.ok(near > mid && mid > far);
  low = true; assert.equal(from(2), mid, 'low quality never shows the detailed cat'); low = false;
  cam.fov = 12; cam.updateProjectionMatrix(); assert.equal(from(40), mid, 'zooming in asks for a better version');
  drop(); assert.ok(!scene.children.length);

  const flock = S.placeFlock(T, scene, 10, () => false), at = flap => i => ({ x: i, y: 2, z: 0, yaw: 0, flap });
  flock.draw(at(null)); assert.equal(scene.children.filter(o => o.visible).length, 1, 'a resting flock is one draw');
  flock.draw(at(.4)); assert.equal(scene.children.filter(o => o.visible).length, 3); assert.equal(scene.getObjectByName('journey-pigeons').visible, false);
  flock.draw(at(null)); assert.equal(scene.children.filter(o => o.visible).length, 1);
  flock.drop(); assert.ok(!scene.children.length);
  console.log('[PASS] cat and flock change version with distance and zoom, and clean up');
}

// ---- 2. DMZ animals: fur and feathers up close, a lighter body far away, one pose for all ----
{
  const { dress, FUR } = await import('../public/dmz/tiers.js');
  const { greyHeron } = await import('../public/dmz/heron.js'), { plumage } = await import('../public/dmz/cranes.js'), { longTailedGoral } = await import('../public/dmz/goral.js'), { waterDeer } = await import('../public/dmz/water-deer.js');
  const T = { ...three }, last = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } }, log = [];
  for (const [name, fur, make] of [['heron', 'heron', () => new THREE.Mesh(last(greyHeron(T)))], ['crane', 'crane', () => new THREE.Mesh(last(plumage(T, false)))], ['white-naped crane', 'crane', () => new THREE.Mesh(last(plumage(T, true)))],
    ['goral', 'goral', () => new THREE.Mesh(last(longTailedGoral(T)))], ['water deer', 'deer', () => waterDeer(T).mesh]]) {
    const m = make(), base = m.geometry, at = (d, low = false) => { dress(T, m, d, FUR[fur], low); return m.geometry; };
    const mid = at(15), t0 = performance.now(), near = at(3), ms = performance.now() - t0, far = at(60), n = [far, mid, near].map(g => g.index.count / 3);
    assert.equal(mid, base); assert.ok(n[0] <= 1550 && n[1] <= 5000 && n[2] <= 10000 && n[0] < n[1] && n[1] < n[2], name + ' ' + n);
    assert.equal(at(3, true), base, 'low quality keeps the normal version'); assert.equal(at(3), near, 'built once');
    for (const g of [near, far]) {
      assert.ok(Math.max(...g.index.array) < g.attributes.position.count);
      assert.equal(g.morphAttributes.position?.length, base.morphAttributes.position?.length);
      // every pose keeps the hair within a few centimetres of the body
      const sheets = [[g.attributes.position, base.attributes.position], ...(g.morphAttributes.position || []).map((p, i) => [p, base.morphAttributes.position[i]])];
      for (const [p, q] of sheets) { const a = new THREE.Box3().setFromBufferAttribute(p), b = new THREE.Box3().setFromBufferAttribute(q); assert.ok(p.array.every(Number.isFinite) && b.expandByScalar(.09).containsBox(a), name); }
    }
    let freed = 0; for (const g of [near, base, far]) g.addEventListener('dispose', () => freed++);
    near.dispose(); assert.equal(freed, 3, 'all versions are freed together');
    log.push(name + ' ' + n.join('/') + ' (' + ms.toFixed(0) + ' ms)');
  }
  console.log('[PASS] DMZ far/normal/detailed:', log.join(', '));
}
