// Regional cyclists ride generic bikes (gpu-a shots-1212-y section 3: the green frame and front basket read as a city's public bike):
//  the bike is generic: no green frame and no front basket (bicycle.js 'city'), and nobody is part of its model: riders are the game's citizens (cycle-rider.js).
// Run: node tests/korea-cyclist-bike.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
// 1) a generic bike
{
  const { bikeGeometry } = await import(new URL('../public/traffic-ext/bicycle.js', import.meta.url).href);
  const G = bikeGeometry(THREE, 'city'), P = G.attributes.position.array, C = G.attributes.color.array;
  let green = 0, front = 0, top = 0;
  for (let i = 0; i < P.length; i += 3) {
    const r = C[i], g = C[i + 1], b = C[i + 2];
    if (g > r + 0.2 && g > b + 0.15) green++;
    top = Math.max(top, P[i + 1]);
    // a basket: anything ahead of the handlebars (z > 0.45) above the front wheel's top (y > 0.7) wider than the bar ends
    if (P[i + 2] > 0.45 && P[i + 1] > 0.7) front++;
  }
  console.log(`[info] bike: ${P.length / 3} vertices, ${green} green, ${front} ahead of the bars`);
  assert.equal(green, 0, 'no green frame');
  assert.equal(front, 0, 'no front basket');
  assert.ok(top < 1.2, `nobody sits in the bicycle model: top ${top.toFixed(2)} m`);
  console.log('[PASS] 1. generic bike: no green frame, no front basket, no person in the model');
}
console.log('=== KOREA CYCLIST BIKE TESTS PASSED ===');
