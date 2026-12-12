// Regional cyclists ride generic bikes (gpu-a shots-1212-y section 3: the green frame and front basket read as a city's public bike):
//  the bike is generic: no green frame and no front basket (cyclists.js bikeRiderGeometry, also used by cyclists-city.js).
// Run: node tests/korea-cyclist-bike.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
// 1) a generic bike
{
  const { bikeRiderGeometry } = await import(new URL('../public/traffic-ext/cyclists.js', import.meta.url).href);
  const G = bikeRiderGeometry(THREE), P = G.attributes.position.array, C = G.attributes.color.array;
  let green = 0, front = 0;
  for (let i = 0; i < P.length; i += 3) {
    const r = C[i], g = C[i + 1], b = C[i + 2];
    if (g > r + 0.2 && g > b + 0.15) green++;
    // a basket: anything ahead of the handlebars (z > 0.45) above the front wheel's top (y > 0.7) wider than the bar ends
    if (P[i + 2] > 0.45 && P[i + 1] > 0.7) front++;
  }
  console.log(`[info] bike and rider: ${P.length / 3} vertices, ${green} green, ${front} ahead of the bars`);
  assert.equal(green, 0, 'no green frame');
  assert.equal(front, 0, 'no front basket');
  console.log('[PASS] 1. generic bike: no green frame, no front basket');
}
console.log('=== KOREA CYCLIST BIKE TESTS PASSED ===');
