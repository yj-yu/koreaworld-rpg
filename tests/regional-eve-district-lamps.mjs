// [BLDG-B] Ulsan Samsan-dong and Changwon Sangnam-dong (public/traffic-ext/nightlife.js NIGHT_SPOTS since the weekday evening patch,
// gpu-a shots-1214-c): nightlife districts for the crowd and the taxis, but kept out of the downtown lamp layer (lamps 0;
// public/props/downtown-lamps.js): their c3 streets have lamps since the Ulsan and Changwon street lamp patch, and the street south
// east of the Samsan middle (tests/regional-downtown-lamps.mjs ulsan-out 35.5385,129.3400) stays lamp-free.
//  1. both districts are nightlife spots: a weight there at 21:00 on Friday and on a Tuesday evening, none at noon;
//  2. the lamp layer's downtowns (spotsOf, the only places it puts lamps) leave both out and keep the four older downtowns.
// Run: node tests/regional-eve-district-lamps.mjs (offline)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as sp from '../src/street-props.js';
import { NIGHT_SPOTS, createNightlife } from '../public/traffic-ext/nightlife.js';

const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
const EVE = [['Samsan-dong', 35.5380, 129.3395], ['Sangnam-dong', 35.2240, 128.6795]];

// 1. nightlife weight (wd 5 Friday, 2 Tuesday)
const NL = createNightlife(toXZ);
for (const [name, la, lo] of EVE) {
  const s = NIGHT_SPOTS.find(q => q[0] === name);
  assert.ok(s, `${name} in NIGHT_SPOTS`);
  assert.equal(s[4]?.lamps, 0, `${name}: lamps 0`);
  const [x, z] = toXZ(la, lo), fri = NL.at(x, z, 21, 5), tue = NL.at(x, z, 21, 2), noon = NL.at(x, z, 12, 5);
  assert.ok(fri.w > 0.5 && fri.name === name, `${name}: Friday 21:00 weight (${fri.w})`);
  assert.ok(tue.w > 0 && tue.w < fri.w, `${name}: Tuesday 21:00 weight between 0 and Friday's (${tue.w}, ${fri.w})`);
  assert.equal(noon.w, 0, `${name}: none at noon`);
}
console.log('[PASS] 1. Samsan-dong and Sangnam-dong: nightlife weight on Friday and weekday evenings, none at noon');

// 2. the lamp layer's downtowns
const DL = await import('../public/props/downtown-lamps.js');
const DM = DL.make({ THREE, createStreetProps: sp.createStreetProps, pip: sp.pip, run: sp.run, mergeParts: sp.mergeParts, warm: sp.warm, isBldg: sp.isBldg, ring: sp.ring, hash: sp.hash });
const W = DM.spotsOf(O), names = W.map(s => s.name);
for (const [name, la, lo] of EVE) {
  assert.ok(!names.includes(name), `${name}: not a lamp downtown`);
  const [x, z] = toXZ(la, lo);
  assert.ok(W.every(s => Math.hypot(s.x - x, s.z - z) > s.r + 1000), `${name}: no lamp downtown within reach`);
}
for (const n of ['Seomyeon', 'Dongseong-ro', 'Chungjang-ro', 'Eunhaeng-dong']) assert.ok(names.includes(n), `${n}: still a lamp downtown`);
console.log(`[PASS] 2. lamp downtowns ${names.join(', ')}; Samsan-dong and Sangnam-dong left out`);
console.log('=== REGIONAL EVENING DISTRICT LAMPS TESTS PASSED ===');
