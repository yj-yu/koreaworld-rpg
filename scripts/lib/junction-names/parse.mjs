// OpenStreetMap elements to junction names: which tags name a junction, how the name is written on a plate, and one row for the
// several nodes of a wide junction. Plain arithmetic, no files.
import { LONGEST } from '../../../public/traffic-ext/junction-names/codec.js';

// What a junction is called ends in one of these. Other named signals carry the name of a road, a flat estate, a shop or a bus stop.
const JUNCTION = /(?:[삼사오육칠네]거리|교차로|로터리|로타리|광장|입구|[동서남북]단|앞)$/;
// Interchanges have green boards of their own (public/data/road-signs/)
const INTERCHANGE = /(?:IC|JC|나들목|분기점|출구|램프)$/i;
const NOT_A_JUNCTION = /motorway_junction|bus_stop|crossing/;

// The name as the plate shows it, or '' when the tags do not name a junction
export function junctionName(tags) {
  if (NOT_A_JUNCTION.test(tags.highway || '')) return '';
  for (const name of [tags['name:ko'], tags.name]) {
    const ko = String(name || '').replace(/\([^)]*\)/g, '').replace(/[\u00b7\u2013\u2014]/g, ',').replace(/\s+/g, ' ').trim();
    if (JUNCTION.test(ko) && !INTERCHANGE.test(ko) && [...ko].length <= LONGEST && !/[<>()/;]/.test(ko)) return ko;
  }
  return '';
}

// elements of all boxes, each once, to { ko, lon, lat }
export function parseOsm(boxes) {
  const seen = new Set(), rows = [], left = { elements: 0, other: 0 };
  for (const { elements } of boxes) for (const e of elements) {
    if (seen.has(e.type + e.id)) continue;
    seen.add(e.type + e.id); left.elements++;
    const ko = junctionName(e.tags || {}), at = e.center || e;
    if (!ko || !Number.isFinite(at.lat) || !Number.isFinite(at.lon)) { left.other++; continue; }
    rows.push({ ko, lon: at.lon, lat: at.lat });
  }
  return { rows, left };
}

// Nodes with the same name, spaces aside, no more than GAP from one another are one junction: a wide one has a node at every crossing
// of its carriageways. The row stands at their middle and is spelt as most of them are.
export const GAP = 150;
export function mergeNodes(rows) {
  const names = new Map(), out = [];
  for (const r of rows) { const k = r.ko.replace(/ /g, ''); (names.get(k) || names.set(k, []).get(k)).push(r); }
  for (const list of names.values()) {
    const free = new Set(list.sort((a, b) => a.x - b.x || a.z - b.z));
    for (const first of free) {
      free.delete(first);
      const group = [first];
      for (const g of group) for (const r of free) if (Math.hypot(r.x - g.x, r.z - g.z) <= GAP) { free.delete(r); group.push(r); }
      const spelt = new Map();
      for (const g of group) spelt.set(g.ko, (spelt.get(g.ko) || 0) + 1);
      const ko = [...spelt].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1))[0][0], mean = k => group.reduce((s, g) => s + g[k], 0) / group.length;
      out.push({ ko, x: mean('x'), z: mean('z'), nodes: group.length });
    }
  }
  return out;
}
