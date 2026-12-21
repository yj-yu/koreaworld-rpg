// Use the same decoder and source order as the game streamer. One Seoul
// crossing cell extends beyond the authored chunks into the national grid.
import { decodeSeoulCrossings } from '../../../src/crossing-data.js';
import { readFileSync } from './build-inputs.mjs';

let seoul;
export function crossingMarks(x,z,regional) {
  if (!seoul) {
    const bytes=readFileSync(new URL('../../../public/data/seoul-crossings.bin',import.meta.url));
    seoul=decodeSeoulCrossings(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  }
  const local=seoul.get(x+','+z);
  if (!local?.length && !regional?.length) return;
  return Float32Array.from([...(local??[]),...(regional??[])]);
}
