// Heights of a few buildings on Jong-ro that the map only had as a placeholder. Only the height of a record changes, so
// building numbers and outlines stay. A record is found by its centre, and one that already has its height is left alone.
//   node scripts/jongno/fit-avenue-heights.mjs [--write]
// Gwancheol-dong 45-1: ten storeys (Overture Maps; photographs mediahub.seoul.go.kr archives/2013518 and 2019059), 3.65 m each, estimated.
// The glass building beside Tapgol Park is one block of eight storeys in the aerial picture. The map cuts it in seven pieces and
// has 28.6 m for the largest, which the others now share. YMCA sports hall: lower than the main block in the sketch of
// mediahub.seoul.go.kr archives/956890, height estimated. Tapgol Park: the public toilet
// is a low building, not 24.5 m (thread of the park, height estimated). All stay marked as estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk } from '../../src/chunk-format.js';
import { centre } from '../snu-station/build.mjs';
export const HEIGHTS = [
  [553.6, -358.4, 36.5], [538.4, -355.3, 36.5], [968.4, -468.8, 28.6], [960.2, -450.3, 28.6], [992.6, -451.9, 28.6], [991.8, -465.3, 28.6], [985.6, -463.8, 28.6], [984, -456.3, 28.6],
  [625.3, -468.9, 15.5], [887.9, -456.4, 4.5],
];
const TILE = '1_-1', at = p => new URL('../../public/' + p, import.meta.url), sha = b => createHash('sha256').update(b).digest('hex');
if (process.argv[1]?.endsWith('fit-avenue-heights.mjs')) {
  const file = at(`chunks/c_${TILE}.bin`), src = readFileSync(file), d = decodeChunk(Uint8Array.from(src).buffer), encode = () => Buffer.from(encodeChunk(d.tx, d.tz, d.buildings, d.roads));
  assert.ok(src.equals(encode()), 'lossy tile update');
  for (const [x, z, h] of HEIGHTS) {
    const hit = d.buildings.filter(b => { const [a, c] = centre(b.pts); return Math.hypot(a - x, c - z) < 1.5; });
    assert.equal(hit.length, 1, `building at ${x}, ${z}`);
    if (Math.abs(hit[0].h - h) > .06) { console.log(x, z, hit[0].h, '->', h, hit[0].hEst ? '' : '(was a recorded height)'); hit[0].h = h; hit[0].hEst = true; }
  }
  const out = encode();
  if (out.equals(src)) console.log('heights current');
  else {
    assert.ok(process.argv.includes('--write'), 'change the heights with --write'); assert.equal(out.length, src.length);
    const from = sha(src), to = sha(out), index = at('data/arch-map/index.json'), inst = at(`data/arch-inst/${TILE}.bin`), table = readFileSync(index, 'utf8'), bytes = readFileSync(inst);
    assert.equal(table.split(from).length, 2); assert.equal(bytes.toString('hex', 16, 48), from);
    bytes.write(to, 16, 'hex');
    writeFileSync(file, out); writeFileSync(inst, bytes); writeFileSync(index, table.replace(from, to));
    console.log('heights written');
  }
}
