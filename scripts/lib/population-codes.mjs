// The day codes of the population sample (public/population-v1/clock.bin, 400,000 people) for the built game: how many people have each
// code goes into the index, the codes themselves into one small block for each 2 x 2 home tiles. public/npc/population-stream.js reads both.
import { clock, codeBlock, decodeCodes } from '../../public/npc/population-clock.js';

// read(name): the unpacked Buffer of a file of the sample. Returns the new index and the raw blocks by name.
export function splitCodes(read) {
  const index = JSON.parse(read('index')), all = new Uint8Array(read('clock')), N = index.count, full = clock(all), lists = new Map(), blocks = new Map();
  if (all.length !== 3 * N) throw new Error('population clock length');
  const head = new Uint32Array(1536);
  for (let i = 0; i < N; i++) full.codesOf(i).forEach((c, k) => head[k * 768 + c]++);
  index.clock = Buffer.from(head.buffer).toString('base64');
  for (const key of index.tiles) {
    const t = read(key), n = t.length / 65, rows = Buffer.alloc(3 * n), b = codeBlock(key);
    for (let i = 0; i < n; i++) { const j = t.readInt32LE(i * 4); for (let q = 0; q < 3; q++) rows[q * n + i] = all[q * N + j]; }
    (lists.get(b) || lists.set(b, []).get(b)).push([key, n, rows]);
  }
  for (const [b, list] of lists) {
    const h = Buffer.from(Int32Array.from([list.length, ...list.flatMap(([k, n]) => [...k.split('_').map(Number), n])]).buffer), raw = Buffer.concat([h, ...list.map(x => x[2])]);
    const back = decodeCodes(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
    if (list.some(([k, , rows]) => Buffer.compare(rows, back.get(k)))) throw new Error('population codes round trip ' + b);
    blocks.set(b, raw);
  }
  return { index, blocks };
}
