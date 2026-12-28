// The crossings by place. Loaded once, the first time a regional track is near.
import { decodeCrossings } from './codec.js';
const CELL = 1000, { floor } = Math;

export function crossingIndex(list) {
  const cells = new Map();
  for (const c of list) { const k = floor(c.x / CELL) + ',' + floor(c.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(c); }
  return (x, z, r) => {
    const out = [];
    for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) out.push(...cells.get(i + ',' + j) || []);
    return out;
  };
}

// near(): the crossings around a place, or null until the table is here. Without it no bank is built, one could block a road.
export function createCrossingTable(url, onReady) {
  let near = null, asked = false;
  return { near(x, z, r) {
    if (near) return near(x, z, r);
    if (!asked) {
      asked = true;
      fetch(url).then(q => { if (!q.ok) throw Error('Missing rail crossings'); return q.arrayBuffer(); }).then(b => { near = crossingIndex(decodeCrossings(b)); onReady?.(); }).catch(() => {});
    }
    return null;
  } };
}
