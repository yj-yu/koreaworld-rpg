// Keep new names independent from both the survey loader and the graph
// evaluator. The full node table is used only during a release rebuild.
import { GAP, mergeNodes } from './parse.mjs';
import { xz } from '../korea-cells.mjs';
import { nearDMZ } from '../../../src/dmz-range.js';
import { inSeoul } from '../../../public/props-ext/road-furniture-core.js';
import { REACH } from '../../../public/traffic-ext/junction-names/index.js';
import { tileOf } from '../../../public/traffic-ext/junction-names/codec.js';

export function nearby(rows) {
  const cells = new Map(), slot = v => Math.floor(v / GAP);
  for (const row of rows) {
    const key = slot(row.x) + ',' + slot(row.z);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(row);
  }
  return (x, z, radius) => {
    const hits = [];
    for (let i = slot(x - radius); i <= slot(x + radius); i++) {
      for (let j = slot(z - radius); j <= slot(z + radius); j++) {
        for (const r of cells.get(i + ',' + j) || []) {
          if (Math.hypot(x - r.x, z - r.z) <= radius) hits.push(r);
        }
      }
    }
    return hits;
  };
}

export function project([id, ko, lon, lat]) {
  if (!/^\d{10}$/.test(id) || !/^[가-힣0-9]{2,11}(?:[삼사오육칠네]거리|교차로|로터리|로타리)$/.test(ko) ||
      !(lon >= 124 && lon <= 132 && lat >= 33 && lat <= 39)) throw Error('Bad survey row ' + id);
  const [x, z] = xz(lon, lat);
  return { ko, x, z, id, lon, lat };
}

export function isolated(r, at) {
  return !at(r.x, r.z, GAP).some(row => row !== r &&
    (Math.hypot(row.x - r.x, row.z - r.z) <= 2 * REACH + 10 ||
      row.ko.replaceAll(' ', '') === r.ko.replaceAll(' ', '')));
}

export function candidates(nodes, names, tiles, chunks) {
  const source = nodes.map(project);
  const groups = mergeNodes(source).map(r => ({ ...r, x: Math.round(r.x), z: Math.round(r.z) }));
  const values = nearby(source), byName = nearby(groups), at = nearby(names);
  const result = [];
  for (const r of groups) {
    const { x, z } = r;
    if (nearDMZ(x, z) || inSeoul(x, z) || chunks[Math.floor(x / 500) + ',' + Math.floor(z / 500)]) continue;
    if (!tiles.has(tileOf(x, z)) || !isolated(r, at) || !isolated(r, byName)) continue;
    // A long chain of identically named nodes can span a block. Avoid
    // inferring the centre unless the entire group describes one crossing.
    const matches = values(x, z, 65).filter(other => other.ko === r.ko);
    if (matches.length !== r.nodes) continue;
    const points = matches.map(p => [p.id, p.lon, p.lat]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    result.push({ x, z, ko: r.ko, points });
  }
  return result;
}
