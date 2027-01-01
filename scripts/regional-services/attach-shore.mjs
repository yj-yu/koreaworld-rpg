import { readFileSync } from 'node:fs';

const file = new URL('../../data/places/shore-starts.json', import.meta.url);

// Bind offsets to exact pins. Moved registry entries need a new audit.
export function attachShoreStarts(groups, records = JSON.parse(readFileSync(file, 'utf8'))) {
  const pending = new Map(), names = new Set();
  for (const record of records) {
    if (!Array.isArray(record) || record.length !== 6) throw Error('Invalid shore record');
    const [name, x, z, kind, dx, dz] = record;
    if (!name || !groups.has(kind) || kind === 'island' || kind === 'bus' ||
        ![x, z, dx, dz].every(Number.isSafeInteger) || !(dx || dz) ||
        Math.hypot(dx, dz) > 50 || (x + dx) % 10 || (z + dz) % 10) {
      throw Error('Invalid shore start: ' + name);
    }
    const key = JSON.stringify(record.slice(0, 4));
    if (pending.has(key)) throw Error('Duplicate shore start: ' + name);
    pending.set(key, [dx, dz]);
    names.add(name);
  }
  for (const rows of groups.values()) for (const row of rows) {
    if (!names.has(row[0])) continue;
    const key = JSON.stringify(row.slice(0, 4));
    const shore = pending.get(key);
    if (!shore) continue;
    if (row.length !== 5 || !row[4]) throw Error('Invalid shore pin: ' + row[0]);
    row.push({ shore });
    pending.delete(key);
  }
  if (pending.size) throw Error('Stale shore start: ' + pending.keys().next().value);
}
