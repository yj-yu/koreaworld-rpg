// Street lamp light pools screen-blend onto what lies under them (src/props/streetlights.js makePoolMat). gpu-a shots-1213-t Daegu
// Beomeo-dong, 1213-y Gwangju 35.1468,126.9178 and 1214-a Haeundae Gunam-ro 35.1605,129.1615: crosswalks under a lamp blew out flat
// white. At Gunam-ro no two pools overlap (brightest point 0.99 of one pool): the pool was added in full on top of the bright zebra
// paint, which went past 1. Screen (dst + src x (1 - dst)) never passes 1 and adds less on bright paint; on dark asphalt it is close
// to the old additive pool.
//  1. the pool material (street lamps and bus stops; block-yards, promenades, ped-streets, apt-night, bridge details reuse the street
//     lamp one by name) is a screen blend: CustomBlending, AddEquation, src OneMinusDstColorFactor, dst OneFactor; no depth write
//  2. the blend: zebra paint keeps its stripes under a pool (below 1, and still brighter than the asphalt beside it), asphalt keeps
//     at least 85 % of the additive pool light
//  3. src/three-ns.js exports the four constants (the public layers get THREE from it)
// Run: node tests/pool-screen-blend.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';

const { makePoolMat } = await import('../src/props/streetlights.js');

// 1
const m = makePoolMat({ value: 1 }, [1, 0.82, 0.64], 'gl_FragColor=vec4(uColor*uGlow,1.);');
assert.equal(m.blending, THREE.CustomBlending, 'custom blending');
assert.equal(m.blendEquation, THREE.AddEquation, 'add equation');
assert.equal(m.blendSrc, THREE.OneMinusDstColorFactor, 'src x (1 - dst)');
assert.equal(m.blendDst, THREE.OneFactor, '+ dst');
assert.equal(m.depthWrite, false, 'no depth write');
assert.ok(m.transparent && m.polygonOffset, 'transparent, offset above the road');
const bs = fs.readFileSync('src/props/bus-stops.js', 'utf8');
assert.ok(/makePoolMat\(/.test(bs), 'bus stop pools use makePoolMat');
for (const f of ['block-yards', 'promenades', 'ped-streets', 'apt-night', 'bridge-details']) {
  const s = fs.readFileSync(`public/props/${f}.js`, 'utf8');
  assert.ok(s.includes("getObjectByName?.('streetlight-pools')"), `${f} reuses the street lamp pool material`);
  assert.ok(!/AdditiveBlending/.test(s), `${f} has no additive pool of its own`);
}
console.log('[PASS] 1. pool material is a screen blend, shared by the pool layers');

// 2 (display values 0..1, as the canvas holds them: the scene is tone-mapped straight to it)
const screen = (d, s) => d + s * (1 - d), add = (d, s) => Math.min(1, d + s);
const ZEBRA = 0.85, ASPHALT = 0.08;
for (const s of [0.2, 0.4, 0.6, 0.8, 1]) {
  const z = screen(ZEBRA, s), a = screen(ASPHALT, s);
  assert.ok(z <= 1 && (s < 1 ? z < 1 : true), `zebra under pool ${s}: ${z.toFixed(3)} not past 1`);
  assert.ok(s === 1 || z - a > 0.015, `zebra brighter than asphalt under pool ${s} (${z.toFixed(3)} against ${a.toFixed(3)})`);
  assert.ok(a - ASPHALT >= 0.85 * (add(ASPHALT, s) - ASPHALT), `asphalt keeps the pool light at ${s} (${a.toFixed(3)} against ${add(ASPHALT, s).toFixed(3)})`);
}
const was = [0.4, 0.6].map(s => add(ZEBRA, s)), now = [0.4, 0.6].map(s => screen(ZEBRA, s));
console.log(`[PASS] 2. zebra 0.85 under a pool of 0.4 / 0.6: was ${was.map(v => v.toFixed(2)).join(' / ')} (clipped white), now ${now.map(v => v.toFixed(2)).join(' / ')}; asphalt keeps 85 %+ of the light`);

// 3
const ns = fs.readFileSync('src/three-ns.js', 'utf8');
for (const k of ['CustomBlending', 'AddEquation', 'OneMinusDstColorFactor', 'OneFactor']) assert.ok(new RegExp(`^\\s*${k},`, 'm').test(ns) && THREE[k] !== undefined, `three-ns exports ${k}`);
console.log('[PASS] 3. three-ns exports the blend constants');
console.log('=== POOL SCREEN BLEND TESTS PASSED ===');
