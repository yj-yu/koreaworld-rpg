import assert from 'node:assert/strict';
import { isWindowLit, windowBuildingSeed, windowLightProbability, windowUvOffset } from '../src/night-windows.js';

const seed = windowBuildingSeed(4312.75, 7119.5);
assert.equal(seed, windowBuildingSeed(4312.75, 7119.5));
const rates = Array.from({ length: 32 }, (_, i) => windowLightProbability('residential', 'night', i));
assert.ok(rates.every(p => p >= 0.2 && p <= 0.4));
assert.ok(Math.max(...rates) - Math.min(...rates) > 0.12);

const count = (kind, tod) => {
  let lit = 0;
  for (let bay = 0; bay < 128; bay++) for (let floor = 0; floor < 64; floor++) {
    if (isWindowLit(kind, tod, seed, bay, floor)) lit++;
  }
  return lit / (128 * 64);
};
const home = count('residential', 'night'), office = count('office', 'night'), retail = count('retail', 'night');
assert.ok(Math.abs(home - windowLightProbability('residential', 'night', seed)) < 0.03);
assert.ok(Math.abs(office - 0.22) < 0.03 && Math.abs(retail - 0.86) < 0.03);
assert.ok(count('office', 'sunset') > count('office', 'morning') && count('office', 'morning') > office);
assert.equal(count('residential', 'noon'), 0);

// Match the vertex and shader arithmetic across negative ground rows and Float32 UV quantization.
for (let building = 0; building < 32; building++) for (const commercial of [false, true]) {
  for (const floor of [-2, 0, 39, 220]) {
    const uv = Math.fround(windowUvOffset(building, commercial) + floor + 0.625);
    const row = Math.floor(uv), block = row >> 9, tag = block - 1;
    assert.equal(tag >> 1, building);
    assert.equal(tag & 1, Number(commercial));
    assert.equal(row - block * 512 - 16, floor);
    assert.equal(uv - row, 0.625);
  }
}
console.log('[PASS] T45 stable window rates, schedules and packed UV cells', { home, office, retail });
