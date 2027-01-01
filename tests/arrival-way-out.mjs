import assert from 'node:assert/strict';
import { canLeave } from '../src/arrival.js';
// Axis aligned blocks pushed like buildings: to the nearest side, plus the shoulder radius.
const blocks = list => ({ push(p, r) {
  for (let k = 0; k < 3; k++) for (const [x0, z0, x1, z1] of list) {
    if (p.x <= x0 - r || p.x >= x1 + r || p.z <= z0 - r || p.z >= z1 + r) continue;
    const d = [p.x - x0 + r, x1 + r - p.x, p.z - z0 + r, z1 + r - p.z], i = d.indexOf(Math.min(...d));
    if (i < 2) p.x += i ? d[1] : -d[0]; else p.z += i === 3 ? d[3] : -d[2];
  }
} });
const flat = () => 0, p = { x: 0, y: 0, z: 0 };
const yard = [[-6, -6, 6, -3], [-6, 3, 6, 6], [-6, -6, -3, 6], [3, -6, 6, 6]];
assert.equal(canLeave(blocks([]), p, flat), true, 'open ground');
assert.equal(canLeave(blocks(yard), p, flat), false, 'closed courtyard');
assert.equal(canLeave(blocks([...yard.slice(0, 3), [3, -6, 6, 0], [3, 1.6, 6, 6]]), p, flat), true, 'courtyard with a 1.6 m passage');
console.log('An arrival in a closed courtyard is told apart from one with a way out');
