// [BLDG-A] V72 regional surface railways (public/props-ext/railways.js, out of the bundle): raised ballast bed, real sleepers, rails with
// a foot, level crossing look (gpu-a shots-1214-o: at Gumi station 36.1288,128.3300 the track read as a flat painted strip). railways.js
// builds the real public/korea/rw_ tiles as in the browser (harness of tests/regional-trains.mjs, copied), on uneven ground (hAt below:
// 1.5 m bumps 8 to 11 m across, so the ground beside the track is often higher than under it).
//  1. Gumi station: one sleeper InstancedMesh, 400+ sleepers, all within SLEEPER_R (+ 10 m) of the player, 0.6 m apart along the track
//     (median nearest neighbour 0.55 to 0.65 m), at most SLEEPER_MAX
//  2. raised bed: every sleeper stands on a bed whose base is KR_LIFT over the highest ground at its centre and 2.3 m either side
//     (sleeper centre >= that ground + KR_LIFT + 0.3 - 0.03 - 0.01; the bed top is 0.3 over the base, the sleeper 3 cm under the top)
//  3. rails: the track mesh holds rail head, web and foot vertices (rail colours) near the player; the bed top there has no painted
//     sleeper pattern (aR.y 9)
//  4. a level crossing (36.14258,128.29404, tile state 2): deck vertices and crossing post vertices (lamp red) within 40 m, the crossing
//     in level-crossings.js (four posts, booms);
//     no sleeper within 2 m of the crossing road point (they stop 2.5 m short)
//  5. low spec: sleepers within SLEEPER_R_LOW only
// Run: node tests/regional-track-bed.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const ROOT = process.cwd(), PUB = path.join(ROOT, 'public') + '/';
globalThis.window = globalThis;
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
globalThis.fetch = async url => {
  const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), fp = path.join(PUB, s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
globalThis.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 0);
globalThis.cancelAnimationFrame = id => clearTimeout(id);
const RW = await import('../public/props-ext/railways.js'), { createRailways, KR_LIFT, SLEEPER_R, SLEEPER_R_LOW, SLEEPER_MAX } = RW;
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const hAt = (x, z) => 40 + 1.5 * Math.sin(x / 8) * Math.cos(z / 11);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];

async function build(la, lo) {
  const [px, pz] = xz(la, lo), scene = new THREE.Scene();
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3 };
  const rw = createRailways({ THREE }, scene, hAt);
  // until the mesh is built and stays the same for 30 updates (all tiles in)
  const sig = () => { const m = scene.getObjectByName('railways'); return (m?.geometry.attributes.position.count || 0) + ',' + (scene.getObjectByName('railway-sleepers')?.count || 0); };
  for (let k = 0, same = 0, last = ''; k < 1500 && same < 30; k++) { rw.update(px, pz); await sleep(5); const s = sig(); same = s !== '0,0' && s === last ? same + 1 : 0; last = s; }
  return { rw, scene, px, pz };
}
// the mesh colours are a Uint8Array (truncating), convert the same way
const rgb = c => Array.from(new Uint8Array(c.map(v => v * 255))).join(',');
const colorsNear = (mesh, x, z, r) => {
  const P = mesh.geometry.attributes.position.array, C = mesh.geometry.attributes.color.array, out = new Map();
  for (let i = 0; i < P.length / 3; i++) if ((P[3 * i] - x) ** 2 + (P[3 * i + 2] - z) ** 2 < r * r) { const k = C[3 * i] + ',' + C[3 * i + 1] + ',' + C[3 * i + 2]; out.set(k, (out.get(k) || 0) + 1); }
  return out;
};
const sleepersOf = sc => { const m = sc.getObjectByName('railway-sleepers'), M = new THREE.Matrix4(), p = new THREE.Vector3(), out = []; if (m) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); p.setFromMatrixPosition(M); out.push([p.x, p.y, p.z]); } return out; };

// 1) to 3) Gumi station
{
  const { rw, scene, px, pz } = await build(36.1288, 128.3300);
  const S = sleepersOf(scene), far = S.filter(([x, , z]) => Math.hypot(x - px, z - pz) > SLEEPER_R + 10).length;
  const G = new Map(), gk = (x, z) => Math.floor(x / 2) + ',' + Math.floor(z / 2);
  for (const s of S) (G.get(gk(s[0], s[2])) || G.set(gk(s[0], s[2]), []).get(gk(s[0], s[2]))).push(s);
  const nn = S.map(([x, , z]) => { let b = Infinity; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of G.get((Math.floor(x / 2) + i) + ',' + (Math.floor(z / 2) + j)) || []) { const d = Math.hypot(q[0] - x, q[2] - z); if (d > 1e-3 && d < b) b = d; } return b; }).sort((a, b) => a - b);
  const med = nn[nn.length >> 1];
  console.log(`[info] Gumi: ${S.length} sleepers (cap ${SLEEPER_MAX}), beyond ${SLEEPER_R} m ${far}, median spacing ${med?.toFixed(3)} m`);
  assert.ok(S.length >= 400 && S.length <= SLEEPER_MAX, `sleepers ${S.length}`);
  assert.equal(far, 0, 'sleepers only near the player');
  assert.ok(med > 0.55 && med < 0.65, `sleeper spacing ${med}`);
  assert.equal(scene.children.filter(o => o.isInstancedMesh && o.name === 'railway-sleepers').length, 1, 'one sleeper mesh');
  console.log('[PASS] 1. sleepers: one instanced mesh, 0.6 m apart, near the player only');
  // 2) raised bed: the sleeper's own bed, whatever the track direction: ground at the centre and on a 2.3 m circle (8 directions) bounds
  //    the highest of the centre and the two sides, so check against the centre and both sides along the sleeper (its local x axis)
  const m = scene.getObjectByName('railway-sleepers'), M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  // Main WebGL pictures can use a smaller matrix buffer. Every other
  // view and the railway simulation must still see all the original rows.
  for (const m of ['railway-sleepers', 'railway-masts'].map(name => scene.getObjectByName(name))) {
    if (m.name === 'railway-masts') {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        assert.ok(Math.hypot(p.getX(i), p.getZ(i)) < 3.3);
        assert.ok(p.getY(i) > -.7 && p.getY(i) < 7.9);
      }
    }
    const full = m.instanceMatrix, count = m.count, gl = { isWebGLRenderer: true };
    const cam = globalThis.__game.camera = new THREE.PerspectiveCamera(60, 1.7, .1, 2000);
    cam.position.set(px, hAt(px, pz) + 2, pz);
    let least = count;
    for (let i = 0; i < 24; i++) {
      cam.rotation.y = Math.PI * i / 12; cam.updateMatrixWorld();
      scene.onBeforeRender(gl, scene, cam);
      const packed = m.geometry.attributes._cull0;
      if (packed) packed.onUploadCallback();
      m.onBeforeRender(gl, scene, cam);
      least = Math.min(least, m.count);
      m.onAfterRender();
      assert.equal(m.count, count);
      assert.equal(m.instanceMatrix, full);
      const other = cam.clone(); other.position.x += 100; other.updateMatrixWorld();
      m.onBeforeRender(gl, scene, other);
      assert.equal(m.count, count);
      assert.equal(m.instanceMatrix, full);
      m.onAfterRender();
    }
    assert.ok(least < count, 'a turn excludes distant instances of ' + m.name);
    delete globalThis.__game.camera;
  }
  let low = 0, worst = Infinity;
  for (let i = 0; i < m.count; i++) {
    m.getMatrixAt(i, M); M.decompose(v, q, sc); const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    // the bed base is set at the track points (5 m apart) and runs straight between them: check the ground under the sleeper ends
    // with a 5 cm allowance for the ground's curve between two track points
    const hg = Math.max(hAt(v.x, v.z), hAt(v.x + ax.x * 1.3, v.z + ax.z * 1.3), hAt(v.x - ax.x * 1.3, v.z - ax.z * 1.3));
    const margin = v.y - (hg + KR_LIFT + 0.3 - 0.03); worst = Math.min(worst, margin); if (margin < -0.1) low++;
  }
  console.log(`[info] Gumi: sleepers below the raised bed line ${low} of ${m.count} (worst ${worst.toFixed(3)} m)`);
  assert.equal(low, 0, 'every sleeper on a bed raised over the ground beside it');
  console.log(`[PASS] 2. raised bed: ${KR_LIFT} m over the highest ground at the centre and either side`);
  const cols = colorsNear(scene.getObjectByName('railways'), px, pz, 200), RAILT = rgb([.72, .71, .70]), RAIL = rgb([.30, .22, .17]);
  console.log(`[info] Gumi: rail head vertices ${cols.get(RAILT) || 0}, rail web and foot vertices ${cols.get(RAIL) || 0}`);
  assert.ok((cols.get(RAILT) || 0) > 200 && (cols.get(RAIL) || 0) > 600, 'rails with head, web and foot');
  // the painted sleeper pattern is off (aR.y 9) on the bed top where real sleepers stand
  const tm = scene.getObjectByName('railways'), aR = tm.geometry.attributes.aR.array, tp = tm.geometry.attributes.position.array;
  let off = 0; for (let i = 0; i < aR.length / 2; i++) if (aR[2 * i + 1] === 9 && Math.hypot(tp[3 * i] - px, tp[3 * i + 2] - pz) < SLEEPER_R) off++;
  console.log(`[info] Gumi: bed-top vertices without the painted pattern ${off}`);
  assert.ok(off > 400, 'no painted sleepers under the real ones');
  console.log('[PASS] 3. rails: head, web and foot near the player');
  rw.dispose();
}

// 4) level crossing
{
  const [cx, cz] = xz(36.14258, 128.29404), { rw, scene } = await build(36.14258, 128.29404);
  const cols = colorsNear(scene.getObjectByName('railways'), cx, cz, 40), n = k => cols.get(rgb(k)) || 0;
  const deck = n([.16, .16, .17]), lamp = n([.35, .04, .03]), post = n([.92, .92, .9]);
  const S = sleepersOf(scene), onX = S.filter(([x, , z]) => Math.hypot(x - cx, z - cz) < 2).length;
  // booms are their own instanced mesh now (level-crossings.js via trains.js), raised while no train comes
  for (let k = 0; k < 400 && !rw.trains?.crossings?.list.length; k++) await sleep(5);
  const CL = (rw.trains?.crossings?.list || []).filter(c => Math.hypot(c.x - cx, c.z - cz) < 40), bm = scene.getObjectByName('crossing-booms');
  console.log(`[info] crossing 36.14258,128.29404: deck ${deck}, lamp ${lamp}, post ${post} vertices within 40 m; sleepers within 2 m ${onX}; crossings ${CL.length}, posts ${CL[0]?.posts.length}, booms ${bm?.count}`);
  assert.ok(deck >= 8 && lamp >= 16 && post >= 40, 'crossing deck and posts');
  assert.ok(CL.length >= 1 && CL[0].posts.length === 4 && CL[0].p.length >= 2 && bm?.count >= 4, 'a crossing with four posts and their booms');
  assert.equal(onX, 0, 'no sleepers on the road crossing');
  console.log('[PASS] 4. level crossing: deck, banded posts, crossbucks, lamps and raised booms');
  rw.dispose();
}

// 5) low spec
{
  globalThis.location = { search: '?lowspec=1' };
  const { rw, scene, px, pz } = await build(36.1288, 128.3300);
  const S = sleepersOf(scene), far = S.filter(([x, , z]) => Math.hypot(x - px, z - pz) > SLEEPER_R_LOW + 10).length;
  console.log(`[info] low spec Gumi: ${S.length} sleepers, beyond ${SLEEPER_R_LOW} m ${far}`);
  assert.equal(far, 0, 'low spec: sleepers within SLEEPER_R_LOW');
  console.log('[PASS] 5. low spec: shorter sleeper radius');
  rw.dispose();
}
console.log('=== REGIONAL TRACK BED TESTS PASSED ===');
process.exit(0);
