import { readFileSync } from 'node:fs';
const file = new URL('../../data/places/island-starts.json', import.meta.url);

// Join after district assignment. Keep the pin, name order and district
// intact. The optional sixth value reaches only pages containing wet pins.
// Zero marks water with no verified alternative. A pair is a walk offset.
export function attachIslandStarts(islands, starts = JSON.parse(readFileSync(file, 'utf8'))) {
  const index = new Map();
  for (const row of islands) {
    const key = JSON.stringify(row.slice(0, 3));
    if (row[3] !== 'island' || row.length !== 5 || index.has(key)) throw Error('Invalid island pin');
    index.set(key, row);
  }
  for (const record of starts) {
    if (!Array.isArray(record) || record.length !== 4) throw Error('Invalid island start');
    const key = JSON.stringify(record.slice(0, 3));
    const row = index.get(key);
    if (!row) throw Error('Stale or repeated island start: ' + key);
    index.delete(key);
    const offset = record[3];
    if (offset !== 0) {
      if (!Array.isArray(offset) || offset.length !== 2 || !offset.every(Number.isSafeInteger) ||
          !row[4] || !Math.hypot(...offset) || Math.hypot(...offset) > 120 ||
          (row[1] + offset[0]) % 10 || (row[2] + offset[1]) % 10) {
        throw Error('Invalid walk offset: ' + key);
      }
    }
    row.push(offset);
  }
}
