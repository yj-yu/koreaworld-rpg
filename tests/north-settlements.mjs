// Estimated houses (scripts/north/infill.py) must stay recognisable and modest.
// Byte 3 of a building record is 1 for them and 0 for a mapped outline.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { vectorSlots } from '../public/app-ext/north-world.js';

const north = new URL('../public/north/', import.meta.url);
const read = name => readFileSync(new URL(name, north));
const count = [0, 0];
let mixed = 0, gyenam = 0;
for (const [hash, ...row] of JSON.parse(inflateRawSync(read('atlas.bin'))).pages) {
  const page = read('p_' + hash + '.bin');
  for (let i = 0, start = 0; i < row.length; start = row[i + 3], i += 4) {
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
        if (guess) {
          guessed++;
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
assert(count[0] > 1_200_000, 'Mapped buildings went missing');
assert(count[1] > 500_000, 'Rerun scripts/north/infill.py after atlas.py');
assert(mixed > 1000);
assert.equal(gyenam, 21, 'Retain both rows and their explicit gable tags');
console.log(`[PASS] Northern settlements: ${count[0]} mapped and ${count[1]} estimated volumes`);
