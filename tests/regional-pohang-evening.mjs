// [BLDG-B] Pohang Jukdo market and Yeongildae beach front in the evening (gpu-a shots-1214-v, 20:00: 2 citizens and 5 lamps within
// 80 m at jd0 36.0350,129.3650 and jd1 36.0358,129.3642 on Jukdo-ro by the market; few strollers on the beach road yi1 36.0568,129.3772):
//  1. public/traffic-ext/nightlife.js NIGHT_SPOTS has Jukdo and Yeongildae (estimated): the shot points are in them, and on a Wednesday
//     at 20:00 the walking crowd there is lifted (regional-crowd.js down weight) above the same street 2 km away;
//  2. public/props/downtown-lamps.js takes both as lamp downtowns (its lane lamps are placed only inside them);
// Run: node tests/regional-pohang-evening.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { NIGHT_SPOTS } from '../public/traffic-ext/nightlife.js';
import { createRegionalCrowd } from '../public/npc/regional-crowd.js';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const SHOTS = [['jd0', 36.0350, 129.3650, 'Jukdo'], ['jd1', 36.0358, 129.3642, 'Jukdo'], ['yi1', 36.0568, 129.3772, 'Yeongildae'], ['yi2', 36.0553, 129.3775, 'Yeongildae']];

// 1. spots and the evening crowd (wd 3 Wednesday, day 11: no five-day market)
const C = createRegionalCrowd({ markets: [] }, toXZ), out = [];
for (const [id, la, lo, name] of SHOTS) {
  assert.ok(NIGHT_SPOTS.some(q => q[0] === name), `${name} in NIGHT_SPOTS`);
  const [x, z] = toXZ(la, lo), r = C.at(x, z, 20, 11, 3), far = C.at(x + 2000, z + 2000, 20, 11, 3);
  assert.equal(r.down, name, `${id}: in the ${name} downtown`);
  assert.ok(r.f > far.f * 1.2, `${id}: evening crowd lifted (${r.f.toFixed(2)} against ${far.f.toFixed(2)})`);
  out.push(`${id} ${r.f.toFixed(2)}/${far.f.toFixed(2)}`);
}
console.log('[PASS] 1. Wednesday 20:00 crowd: ' + out.join(', '));

// 2. lamp downtowns
const DL = await import('../public/props/downtown-lamps.js');
const DM = DL.make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash });
const W = DM.spotsOf(O);
for (const [id, la, lo, name] of SHOTS) {
  const s = W.find(q => q.name === name); assert.ok(s, `${name}: a lamp downtown`);
  const [x, z] = toXZ(la, lo); assert.ok(Math.hypot(s.x - x, s.z - z) < s.r, `${id}: inside the ${name} lamp downtown`);
}
console.log('[PASS] 2. Jukdo and Yeongildae are lamp downtowns holding the shot points');

console.log('=== REGIONAL POHANG EVENING TESTS PASSED ===');
