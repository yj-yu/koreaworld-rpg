// The clear lacquer, road film, tyres and rain drops of vehicles: baked text, fallbacks, and what they may not cost.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { applyCoat, applyPlayerCoat, coatPlayer, coatTraffic, finish } from '../scripts/patches/car-coat.mjs';
import { applyCabin } from '../scripts/patches/car-cabin.mjs';
import { applyPaintLight } from '../scripts/patches/car-paint-light.mjs';
import { updateRoadLenses } from '../scripts/patches/road-lenses.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const meta = read('public/data/traffic-meta.json'), shaders = read('public/data/streamer-shaders.json');
const same = (f, raw, why) => assert.equal(JSON.stringify(f(JSON.parse(raw))) === raw, true, why);

// 1. The baked shaders are the patch, in any order with the patches that edit the same text.
same(applyCoat, meta, 'rebuild with node scripts/patches/car-coat.mjs --write');
same(applyPlayerCoat, shaders, 'rebuild with node scripts/patches/car-coat.mjs --write');
same(d => applyCoat(applyPaintLight(updateRoadLenses(applyCabin(applyCoat(d))))), meta, 'the patches do not undo one another');
execFileSync(process.execPath, ['scripts/patches/sign-finishes.mjs'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' }); // it owns plate[0..1]

// 2. The stock light loop stays, once, so a missing or older table falls back to it.
const V = JSON.parse(meta).veh, plate = JSON.parse(shaders).plate, include = '#include <lights_fragment_begin>';
assert.equal(V.length, 7); assert.equal(plate.length, 5);
assert.deepEqual([V[6], plate[2], plate[3], plate[4]], [coatTraffic[1], ...coatPlayer, finish]);
const traffic = read('src/traffic/index.js'), exterior = read('src/fleet/exterior.js');
assert.ok(traffic.includes(`V[6] || '${include}'`));
assert.ok(exterior.includes(`plate?.[3] || '${include}'`));

// 3. A low-spec device compiles the lights it had: all the rest sits inside the define, with every directive on its own line.
for (const [body, define] of [[coatTraffic[1], 'CAR_CABIN'], [coatPlayer[1], 'CAR_COAT']]) {
  assert.equal(body.split(include).length, 2);
  let depth = 0; const outside = [];
  for (const line of body.split('\n')) {
    if (/^#if/.test(line)) { if (!depth) assert.ok(line.includes(define), line); depth++; }
    else if (/^#endif/.test(line)) depth--;
    else { assert.ok(!/.#(if|endif|else|include)/.test(line), 'directive inside a line: ' + line.slice(0, 80)); if (!depth && line.trim()) outside.push(line.trim()); }
  }
  assert.equal(depth, 0); assert.deepEqual(outside, [include]);
}
assert.ok(coatTraffic[0].startsWith('#ifdef CAR_CABIN')); assert.ok(coatPlayer[0].startsWith('#ifdef CAR_COAT'));
assert.match(exterior, /plate\?\.\[3\] && !globalThis\.__game\?\.mobile\?\.lowSpecActive && .*CAR_COAT = 1/);

// 4. No texture, no discard, no loop but the one over the axles, and nothing left of it in the distance.
for (const s of [...coatTraffic, ...coatPlayer]) assert.equal(/\b(texture\w*|sampler\w*|discard|for)\b/.test(s.replace('for(int i=0;i<5;i++)', '')), false);
for (const s of [coatTraffic[1], coatPlayer[1]]) {
  assert.ok(s.includes('ctKind<3.5&&ctFar<110.'), 'the lacquer ends at 110 m');
  assert.ok(s.includes('smoothstep(24.,48.,ctFar)'), 'film and drops end at 48 m');
}

// 5. One wetness value for the road, traffic and the player's car.
assert.match(read('src/streamer.js'), /uWet: carWet/);
assert.match(traffic, /uniforms\.uWet = carWet/); assert.match(exterior, /uniforms\.uWet = carWet/);
console.log('car coat: baked, order independent, fallback kept, low-spec untouched, no texture, ends at 110 m');
