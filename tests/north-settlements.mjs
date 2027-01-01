// Estimated houses (scripts/north/infill.py) must stay recognisable and modest.
// Byte 3 of a building record is 1 for them and 0 for a mapped outline.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { vectorSlots } from '../public/app-ext/north-world.js';

const north = new URL('../public/north/', import.meta.url);
const read = name => readFileSync(new URL(name, north));
const count = [0, 0];
const rimhan = [0, 0, 0];
let mixed = 0, gyenam = 0;
// Exercise the actual pages at Sinanju, Chongjin and the western line.
// A point test at the four corners misses a track through a house.
const yards = [[-243, -452], [489, -933], [-215, -209]].map(([x, z]) =>
  ({ x, z, gx: Math.floor(x / 32), gz: Math.floor(z / 32), track: [], houses: [] }));
function tracksInSlot(yard, rails) {
  for (const [tram, p] of rails) {
    if (tram || p[2] & 1) continue;
    // The first point is absolute, only the following points are deltas.
    let x = p[0] / 10 - yard.x * 500, z = p[1] / 10 - yard.z * 500;
    for (let j = 3; j < p.length; j += 3) {
      const dx = p[j] / 10, dz = p[j + 1] / 10, len = Math.hypot(dx, dz);
      if (len && Math.abs(x + dx / 2) < 300 + Math.abs(dx / 2) &&
          Math.abs(z + dz / 2) < 300 + Math.abs(dz / 2)) {
        const u = 2.3 * dz / len, v = -2.3 * dx / len;
        yard.track.push([[x - u, z - v], [x + u, z + v],
          [x + dx + u, z + dz + v], [x + dx - u, z + dz - v]]);
      }
      x += dx; z += dz;
    }
  }
}

// A separating edge of either convex outline leaves the ballast clear.
function separated(a, b) {
  return a.some(([x, z], i) => {
    const [u, v] = a[(i + 1) % 4];
    const project = ([s, t]) => s * (z - v) + t * (u - x);
    const l = a.map(project), r = b.map(project);
    return Math.max(...l) < Math.min(...r) || Math.max(...r) < Math.min(...l);
  });
}

for (const [hash, ...row] of JSON.parse(inflateRawSync(read('atlas.bin'))).pages) {
  const page = read('p_' + hash + '.bin');
  for (let i = 0, start = 0; i < row.length; start = row[i + 3], i += 4) {
    const yard = yards.find(y => y.gx === row[i + 1] && y.gz === row[i + 2]);
    if (yard && row[i] === 2) {
      tracksInSlot(yard, JSON.parse(inflateRawSync(page.subarray(start, row[i + 3]))).t);
    }
    if (row[i] !== 3) continue;
    const raw = inflateRawSync(page.subarray(start, row[i + 3]));
    const slot = vectorSlots(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), true);
    for (let s = 0; s < 1024; s++) {
      const { dv } = slot(s);
      let o = dv.getUint32(4 + s * 4, true), guessed = 0;
      if (dv.getUint32(8 + s * 4, true) <= o + 2) continue;
      const n = dv.getUint16(o, true); o += 2;
      for (let k = 0; k < n; k++) {
        const head = dv.getUint16(o, true), corners = head & 15, guess = corners ? dv.getUint8(o + 3) : 0;
        assert(guess < 2, 'Byte 3 only separates estimates from mapped outlines');
        count[guess]++;
        // Two rows of 21 mapped gables at Gyenam, including w588002173
        // whose old raster match placed the ridge at 21.5 metres.
        if (!guess && row[i + 1] === -8 && row[i + 2] === -5 && s === 26 * 32 + 17 &&
            head >>> 13 === 1 && (head >> 4 & 7) === 6) {
          assert.equal(dv.getUint8(o + 2), 9);
          assert.ok(head & 0x1000, 'Ridge height remains an estimate');
          gyenam++;
        }
        // The lane below Rimhan-ri crosses the two 500 m slots at x = -30000.
        // These tags drive the arch, twin gables and parapet in the worker.
        if (guess && row[i + 1] === -2 && row[i + 2] === -2 && (s === 323 || s === 324)) {
          const j = [0xdb24, 0xbb24, 0x9e24].indexOf(head);
          if (j >= 0 && dv.getUint8(o + 2) === [20, 12, 9][j]) {
            const dx = dv.getUint16(o + 8, true) - dv.getUint16(o + 4, true);
            const dz = dv.getUint16(o + 10, true) - dv.getUint16(o + 6, true);
            if (Math.abs(Math.hypot(dx,dz)/64 - [12.5,17.5,18.8][j]) < .025) {
              assert.ok(dx > 0 && dz < 0, 'Keep the front edge first');
              rimhan[j]++;
            }
          }
        }
        if (guess) {
          guessed++;
          if (yard && yard.gx * 32 + s % 32 === yard.x && yard.gz * 32 + (s >> 5) === yard.z) {
            const local = i => dv.getUint16(o + 4 + i * 2, true) / 64 - 250;
            yard.houses.push([0, 2, 4, 6].map(i => [local(i), local(i + 1)]));
          }
          assert.equal(corners, 4);
          assert.equal(head & 0x9000, 0x9000, 'Height and roof of an estimate are estimates');
          assert(dv.getUint8(o + 2) <= 31, 'No estimate is taller than 15.5 m');
          assert(![1, 3, 4].includes(head >> 4 & 7), 'No inferred school, shop or tower');
        }
        o += corners ? 4 + corners * 4 : 10;
      }
      if (guessed && guessed < n) mixed++;
    }
  }
}
for (const { x, z, track, houses } of yards) {
  assert(track.length && houses.length, `Missing rail or residential sample at ${x},${z}`);
  for (const house of houses) {
    assert(track.every(t => separated(house, t) || separated(t, house)),
      `Estimated house on rail ballast in slot ${x},${z} at ${house[0]}`);
  }
}
assert(count[0] > 1_200_000, 'Mapped buildings went missing');
assert(count[1] > 500_000, 'Rerun scripts/north/infill.py after atlas.py');
assert(mixed > 1000);
assert.deepEqual(rimhan, [10, 10, 6]);
assert.equal(gyenam, 21, 'Retain both rows and their explicit gable tags');
console.log(`[PASS] Northern settlements: ${count[0]} mapped and ${count[1]} estimated volumes`);
