import { decodeVillages } from '../../../public/countryside/village-format.js';
import { boundaryTowns } from './town-boundaries.mjs';

// Input uses the original village registry. Reassign by an exact match of
// all three names only. Never drop a settlement or renumber the registry.
export function membership(names, locate = boundaryTowns()) {
  const ids = new Map(names.map((name, i) => [name, i]));
  if (ids.size !== names.length || names.length > 65536) throw Error('Invalid village registry');
  const stats = { villages: 0, unchanged: 0, corrected: 0, countyChanged: 0, provinceChanged: 0,
    outside: 0, absent: 0, tilesChanged: 0 };

  function tile(gx, gz, bytes) {
    const villages = decodeVillages(gx, gz, bytes);
    const copy = Buffer.from(bytes);
    let offset = 2, changed = false;
    for (const village of villages) {
      // v1 stores the u16 town index between the house count and the gate.
      const townAt = offset + 6;
      if (village.town >= names.length || copy.readUInt16LE(townAt) !== village.town) {
        throw Error('Unexpected registry reference');
      }
      offset += 15 + 6 * village.yards.length;
      stats.villages++;
      const label = locate(village.x, village.z);
      if (!label) { stats.outside++; continue; }
      const id = ids.get(label);
      if (id === undefined) { stats.absent++; continue; }
      if (id === village.town) { stats.unchanged++; continue; }
      const before = names[village.town].split('|'), after = label.split('|');
      const province = before[0] !== after[0];
      if (province) stats.provinceChanged++;
      if (province || before[1] !== after[1]) stats.countyChanged++;
      copy.writeUInt16LE(id, townAt);
      stats.corrected++;
      changed = true;
    }
    if (offset !== bytes.length) throw Error('Invalid village tile length');
    if (changed) stats.tilesChanged++;
    return changed ? copy : bytes;
  }
  return { stats, tile };
}

export function joinTownships(index, files, locate) {
  if (index.v !== 1) throw Error('Unknown village format');
  const join = membership(index.towns, locate);
  for (const key of index.tiles) {
    const name = 'v_' + key + '.bin';
    const [gx, gz] = key.split('_').map(Number);
    files.set(name, join.tile(gx, gz, files.get(name)));
  }
  if (join.stats.villages !== index.villages) throw Error('Unexpected village count');
  return join.stats;
}
