// Replay surveyed ground-level crossings on a full Overture rail bake.
// Fail closed when the underlying track has changed. Never add a gate
// to a different piece simply because it acquired the same index.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const fits = new URL('../../data/roads/korail-fits.json', import.meta.url);
const fingerprint = values => createHash('sha256').update(JSON.stringify(values)).digest('hex');

export function restoreGates(tiles, rows = JSON.parse(readFileSync(fits))) {
  for (const row of rows) {
    const track = tiles.get(row.tile)?.t[row.track];
    if (!track || track[0] !== 0) throw Error('Missing surveyed track in ' + row.tile);
    const values = track[1], before = fingerprint(values);
    if (before === row.result) continue;
    if (before !== row.base || row.offset % 3 || row.old.length % 3 || row.new.length % 3 ||
        !row.old.every((v, i) => values[row.offset + i] === v)) {
      throw Error('Recheck the surveyed crossing on tile ' + row.tile);
    }
    const update = values.slice();
    update.splice(row.offset, row.old.length, ...row.new);
    if (fingerprint(update) !== row.result) throw Error('Invalid crossing result on ' + row.tile);
    track[1] = update;
  }
}
