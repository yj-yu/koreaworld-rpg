// Junctions of the surveyed signal tiles (public/data/regional-signals/), for the match with the names.
import fs from 'node:fs';
import path from 'node:path';
import { decodeSignals, TILE } from '../../../public/traffic-ext/signal-survey/codec.js';

export function surveyedJunctions(root) {
  const dir = path.join(root, 'public/data/regional-signals'), tiles = new Map();
  const tile = id => {
    if (!tiles.has(id)) { const f = path.join(dir, id + '.bin'); tiles.set(id, fs.existsSync(f) ? decodeSignals(id, fs.readFileSync(f)).junctions : []); }
    return tiles.get(id);
  };
  return (x, z, r) => {
    for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) for (let j = Math.floor((z - r) / TILE); j <= Math.floor((z + r) / TILE); j++)
      if (tile(i + '_' + j).some(J => Math.hypot(J.x - x, J.z - z) <= r)) return true;
    return false;
  };
}
