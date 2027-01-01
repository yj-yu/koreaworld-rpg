// Cook the finite input domain of the local PC practice into the game pack.
// There is no second formula for power, scoring, records or water contacts.
import { MAX_SKIPS, WIND_MAX_S, PERIOD, skipsFor } from '../../public/journey/skip-core.js';
import { throwStone } from './stone.mjs';

const rolls = 1000000, intervals = 4;
const header = 208, stride = 520;
const requireMatch = ok => { if (!ok) throw Error('stone rules changed, update the KWS1 adapter'); };

export function cookSkips(shore) {
  const count = WIND_MAX_S * 1000 + 1;
  requireMatch(count === 6001 && MAX_SKIPS === 12 && shore.limit === WIND_MAX_S && shore.period === PERIOD);
  const out = Buffer.alloc(header + count * stride);
  out.write('KWS1');
  const gravity = throwStone(shore, 0, 0, 0, 0).gravity;
  [count, rolls, MAX_SKIPS].forEach((n, i) => out.writeUInt32LE(n, 4 + 4*i));
  out.writeDoubleLE(gravity, 16);
  out.writeUInt32LE(stride, 24);
  const records = new Set();
  for (let ms = 0; ms < count; ms++) {
    const start = header + ms * stride;
    const full = throwStone(shore, ms, rolls - 1, 0, 0);
    out.writeDoubleLE(full.pw, start);
    let pos = start + 72;
    for (const point of full.points) for (const x of point) {
      requireMatch(Number.isFinite(x));
      out.writeDoubleLE(x, pos);
      pos += 8;
    }
    for (const rough of [0, 1]) {
      // The web rule is monotone in the random draw at fixed power. Find
      // its exact integer breakpoints, including floating point boundaries.
      const score = draw => skipsFor(full.pw, () => draw / rolls, rough);
      let first = 0;
      for (let i = 0; first < rolls; i++) {
        const n = score(first);
        requireMatch(i < intervals && Number.isInteger(n) && n >= 0 && n <= full.n);
        let lo = first + 1, hi = rolls;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (score(mid) === n) lo = mid + 1;
          else hi = mid;
        }
        const offset = start + 8 + 32*rough + i*8;
        out.writeUInt32LE(lo, offset);
        out.writeUInt32LE(n, offset + 4);
        for (const draw of [first, (first + lo - 1) >>> 1, lo - 1]) {
          const actual = throwStone(shore, ms, draw, 0, 41, rough);
          requireMatch(actual.n === n && actual.throws === 42 && actual.pw === full.pw &&
            actual.gravity === gravity && actual.points.length === n + 2 &&
            actual.points.every((p, j) => p.every((v, k) => v === full.points[j][k])));
        }
        if (!records.has(n)) {
          for (let prev = 0; prev <= MAX_SKIPS; prev++) {
            const actual = throwStone(shore, ms, first, prev, 0, rough);
            requireMatch(actual.prev === prev && actual.n === n &&
              actual.best >= 0 && actual.best <= MAX_SKIPS && actual.throws === 1);
            out[32 + n*13 + prev] = actual.best;
          }
          records.add(n);
        }
        first = lo;
      }
    }
  }
  requireMatch(records.size === MAX_SKIPS + 1);
  // Repeated triangle-wave phases can be identical. Share a row only when
  // every byte matches, never round a threshold or contact to save space.
  const index = Buffer.alloc(count * 2);
  const rows = new Map();
  for (let ms = 0; ms < count; ms++) {
    const key = out.toString('latin1', header + ms*stride, header + (ms+1)*stride);
    if (!rows.has(key)) rows.set(key, rows.size);
    index.writeUInt16LE(rows.get(key), ms*2);
  }
  out.writeUInt32LE(rows.size, 28);
  return Buffer.concat([out.subarray(0, header), index, ...Array.from(rows.keys(), key => Buffer.from(key, 'latin1'))]);
}
