// Regional metro exit number signs (public/props-ext/metro-entrances.js) and the rush hour flow at the entrances (public/npc/regional-crowd.js).
//  1. signNo: only a plain number 1 to 32 from the OSM ref gets a plate (no plate for an empty ref, a lift, 0, 33, '7-1');
//     atlas cells are distinct and inside the texture; the atlas draws each number once plus the generic 출구 / EXIT words, nothing else
//  2. createMetroEntrances at Seomyeon (real public/props-ext/regional-metro.json, fake canvas): one sign mesh; 2 quads (front and back)
//     for each placed canopy with a numbered ref; each front plate faces out of the mouth, stands on the beam top above the mouth,
//     shows its own number's cell; the back faces the other way with the same cell; moving away empties it; dispose removes it
//  3. flow: people in and out of one entrance in 10 min by hour: the weekday commute (08:00, 18:30) well above noon and the
//     weekend morning, near none at 03:00
// Run: node tests/korea-metro-exit-signs.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const W = path.resolve(import.meta.dirname, '..');
const ME = await import(W + '/public/props-ext/metro-entrances.js'), { createMetroFlow } = await import(W + '/public/npc/regional-crowd.js');
const { signNo, signUV, drawSignAtlas, SIGN_N, SIGN_S, SIGN_Y } = ME;

// 1) numbers and atlas
{
  assert.deepEqual(['1', '9', '10', '23', '32', 7].map(signNo), [1, 9, 10, 23, 32, 7]);
  assert.deepEqual(['', null, undefined, '엘리베이터', '0', '33', '7-1', '01', ' 3'].map(signNo), [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const cells = new Set();
  for (let k = 1; k <= SIGN_N; k++) { const c = signUV(k); assert.ok(c.every(v => v >= 0 && v <= 1) && c[2] > c[0] && c[3] > c[1]); cells.add(c.join()); }
  assert.equal(cells.size, SIGN_N, 'one cell per number');
  const texts = [];
  const g = new Proxy({ fillText: (t, x, y) => texts.push([String(t), x, y]) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
  assert.equal(drawSignAtlas({ getContext: () => g }), true);
  const nums = texts.filter(t => /^\d+$/.test(t[0])).map(t => +t[0]).sort((a, b) => a - b), words = new Set(texts.filter(t => !/^\d+$/.test(t[0])).map(t => t[0]));
  assert.deepEqual(nums, Array.from({ length: SIGN_N }, (_, i) => i + 1), 'each number once');
  assert.deepEqual([...words].sort(), ['EXIT', '출구'], 'only the generic words, no operator name or mark');
  // each number sits in its own cell (atlas 1024 x 512, v up)
  for (const [t, x, y] of texts.filter(t => /^\d+$/.test(t[0]))) { const [u0, v0, u1, v1] = signUV(+t); assert.ok(x / 1024 > u0 && x / 1024 < u1 && 1 - y / 512 > v0 && 1 - y / 512 < v1, `number ${t} in its cell`); }
  console.log(`[PASS] 1. plain numbers 1 to ${SIGN_N} only; ${SIGN_N} atlas cells; words: ${[...words].join(', ')}`);
}

// 2) the sign mesh at Seomyeon
{
  const D = JSON.parse(fs.readFileSync(W + '/public/props-ext/regional-metro.json', 'utf8')), meta = fs.readFileSync(W + '/public/data/subway-meta.json', 'utf8');
  const si = D.s.findIndex(s => s[0] === '서면' && s[4] === 'busan');
  const O = JSON.parse(fs.readFileSync(W + '/public/chunks/manifest.json', 'utf8')).origin, PX = (D.s[si][2] - O.lon) * O.kx, PZ = -(D.s[si][1] - O.lat) * O.kz;
  const of = globalThis.fetch, od = globalThis.document;
  globalThis.fetch = async u => { const s = String(u); return { ok: true, json: async () => JSON.parse(s.endsWith('regional-metro.json') ? JSON.stringify(D) : meta) }; };
  const g2 = new Proxy({}, { get: () => () => {}, set: () => true });
  globalThis.document = { baseURI: 'http://localhost/', createElement: () => ({ width: 0, height: 0, getContext: () => g2 }) };
  try {
    const scene = new THREE.Scene(), H = () => 5;
    const api = ME.createMetroEntrances({ THREE }, scene, H);
    for (let k = 0; k < 20 && !api.count; k++) { api.update(PX, PZ); await new Promise(r => setTimeout(r, 10)); }
    const mx = scene.userData.mx, sg = api.signs;
    assert.ok(api.count >= 5 && sg && scene.getObjectByName('regional-metro-exit-signs') === sg, `canopies ${api.count} and the sign mesh`);
    const numbered = mx.filter(m => signNo(m.ref));
    assert.ok(numbered.length >= 0.9 * mx.length, `most placed canopies are numbered (${numbered.length} of ${mx.length})`);
    const P = Float64Array.from(sg.geometry.attributes.position.array); for (let v = 0; v < P.length; v += 3) { P[v] += sg.position.x; P[v + 2] += sg.position.z; }
    const N = sg.geometry.attributes.normal.array, U = sg.geometry.attributes.uv.array;
    assert.equal(P.length / 3, numbered.length * 12, '2 quads (6 vertices each) per numbered canopy');
    numbered.forEach((m, i) => {
      const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), cell = signUV(signNo(m.ref));
      for (const [f, side] of [[0, 1], [1, -1]]) {
        const o = (i * 12 + f * 6) * 3, ou = (i * 12 + f * 6) * 2;
        let cx = 0, cy = 0, cz = 0, y0 = Infinity, y1 = -Infinity; for (let v = 0; v < 6; v++) { cx += P[o + v * 3] / 6; cy += P[o + v * 3 + 1] / 6; cz += P[o + v * 3 + 2] / 6; y0 = Math.min(y0, P[o + v * 3 + 1]); y1 = Math.max(y1, P[o + v * 3 + 1]); }
        assert.ok(Math.abs(N[o] * fx + N[o + 2] * fz - side) < 1e-6, `${D.s[si][0]} ${m.ref}: ${side > 0 ? 'front faces out of the mouth' : 'back faces in'}`);
        assert.ok(Math.abs(y0 - (m.y + SIGN_Y)) < 1e-4 && Math.abs(y1 - y0 - SIGN_S) < 1e-4, 'on the beam top');
        // centre over the canopy's front, about 3 m from the canopy centre towards the mouth, on its axis
        const along = (cx - m.x) * fx + (cz - m.z) * fz, side2 = (cx - m.x) * fz - (cz - m.z) * fx;
        assert.ok(along > 3 && along < 3.1 && Math.abs(side2) < 1e-3, `plate at the mouth end (${along.toFixed(2)} m out)`);
        const us = [], vs = []; for (let v = 0; v < 6; v++) { us.push(U[ou + v * 2]); vs.push(U[ou + v * 2 + 1]); }
        assert.ok(Math.min(...us) === cell[0] && Math.max(...us) === cell[2] && Math.min(...vs) === cell[1] && Math.max(...vs) === cell[3], `shows exit ${m.ref}`);
        // counter-clockwise seen from the side the normal points to (front-facing)
        const a = [P[o], P[o + 1], P[o + 2]], b = [P[o + 3], P[o + 4], P[o + 5]], c = [P[o + 6], P[o + 7], P[o + 8]];
        const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
        assert.ok(n.normalize().dot(new THREE.Vector3(N[o], N[o + 1], N[o + 2])) > 0.99, 'winding matches the normal');
      }
    });
    const refs = numbered.map(m => m.ref).sort((a, b) => a - b);
    api.update(PX + 50000, PZ + 50000);
    assert.equal(sg.geometry.attributes.position.count, 0, 'none far from any station');
    assert.equal(sg.visible, false);
    api.dispose();
    assert.ok(!scene.getObjectByName('regional-metro-exit-signs'), 'disposed');
    // all four cities have numbered entrances
    for (const c of ['busan', 'daegu', 'gwangju', 'daejeon']) { const n = D.e.filter(e => D.s[e[0]][4] === c && signNo(e[4])).length; assert.ok(n >= 50, `${c}: ${n} numbered entrances`); }
    console.log(`[PASS] 2. Seomyeon: ${numbered.length} of ${mx.length} canopies numbered (exits ${refs.join(' ')}), plates over the mouths facing out, each with its own number`);
  } finally { globalThis.fetch = of; if (od === undefined) delete globalThis.document; else globalThis.document = od; }
}

// 3) flow by hour (fake entrance and crowd, as tests/korea-regional-metro.mjs part 3)
{
  const y = -Math.PI / 2, mx = [{ x: 0, z: 0, yaw: y, mx: 2.6, mz: 0, y: 0 }];
  const mk = (i, x, z) => ({ x, z, y: 0, yaw: 0, pts: [x, z, x + 10, z], vi: 0, d: 1, wt: 0, ab: 0, st: 0 });
  const run = (h, wkEnd) => {
    const crowd = []; for (let i = 0; i < 60; i++) crowd.push(mk(i, -80 - i * 3, 40));
    const step = dt => { for (const a of crowd) { if (a.ab) continue; if (a.st) { const dx = a.st.x - a.x, dz = a.st.z - a.z, r = Math.hypot(dx, dz), s = Math.min(r, 1.4 * dt); if (r > .15) { a.x += dx / r * s; a.z += dz / r * s; } else if (a.st.h) a.ab = 1; } else if (a.pts.length > 4) { const i = Math.min(a.vi + 1, a.pts.length / 2 - 1), tx = a.pts[i * 2], tz = a.pts[i * 2 + 1], dx = tx - a.x, dz = tz - a.z, r = Math.hypot(dx, dz), s = Math.min(r, 1.4 * dt); if (r > .05) { a.x += dx / r * s; a.z += dz / r * s; } else a.vi = i; } } };
    const F = createMetroFlow(), ctx = { unseen: () => true, px: 0, pz: 0, h, wkEnd };
    for (let t = 0; t < 600; t += .2) { F.frame(.2, t, mx, crowd, ctx); step(.2); }
    return F.stats.up + F.stats.down;
  };
  const n8 = run(8, false), n185 = run(18.5, false), n13 = run(13, false), n8w = run(8, true), n3 = run(3, false);
  assert.ok(n8 > 1.8 * n13 && n185 > 1.8 * n13, `commute ${n8}, ${n185} over noon ${n13}`);
  assert.ok(n8 > 1.8 * n8w, `weekday 08 ${n8} over weekend 08 ${n8w}`);
  assert.ok(n3 <= 2, `03:00: ${n3}`);
  console.log(`[PASS] 3. people in and out of one entrance in 10 min: 08:00 ${n8}, 18:30 ${n185}, 13:00 ${n13}, weekend 08:00 ${n8w}, 03:00 ${n3}`);
}
console.log('[PASS] korea-metro-exit-signs');
