// From the network to the signs: major junctions, their approaches, the names and numbers of each arrow, a place for the post.
import { approaches, clusters, isMain, trace } from './junctions.mjs';
import { assignPlaces, choose, seen } from './choose.mjs';
import { createPlacer } from './place.mjs';
import { signedOn, signEnglish } from './osm.mjs';

const BROAD = 20, TAKEN = 200;
const HEADS = [0, -1, 1]; // ahead, left, right: the order of the routes in a tile

// A junction gets signs when a national road (class 1) runs through it, when two numbered roads meet, or when two broad avenues do
export function isMajor(list, numbered) {
  const main = [...new Set(list.flatMap(a => [a.edge, ...[...a.exits.values()].map(q => q.edge)]))].filter(e => isMain(e, numbered));
  if (main.some(e => e.c === 1) || new Set(main.map(numbered).filter(Boolean)).size > 1) return true;
  return list.some(a => a.edge.w >= BROAD && [...a.exits.values()].some(q => q.side && q.edge.w >= BROAD));
}

// the exit an arrow stands for: the main road on that side, the widest of them
const exitOf = (a, side) => [...a.exits.values()].filter(q => q.side === side).sort((p, q) => q.main - p.main || p.edge.c - q.edge.c || q.edge.w - p.edge.w)[0] || null;

export function makeSigns({ net, find, numbered, places, near, boards }) {
  const stats = { junctions: 0, approaches: 0, signs: 0, signedArrows: 0, estimatedArrows: 0, numberedArrows: 0 };
  let list = [];
  for (const j of clusters(net)) {
    const a = approaches(net, j, numbered);
    if (a.length && isMajor(a, numbered)) { stats.junctions++; list.push(...a); }
  }
  stats.approaches = list.length;
  stats.placesOffTheNetwork = assignPlaces(net, places, list);

  const grid = new Map(), cell = (x, z) => Math.floor(x / TAKEN) + ',' + Math.floor(z / TAKEN);
  for (const b of boards) { const k = cell(b.x, b.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
  const taken = m => {
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of grid.get(cell(m.x + i * TAKEN, m.z + j * TAKEN)) || [])
      if (b.dest.length && b.ux * m.ux + b.uz * m.uz > .8 && Math.hypot(b.x - m.x, b.z - m.z) < TAKEN) return true;
    return false;
  };
  // the wider road first: where two signs would stand too close, its sign stays
  list = list.sort((a, b) => a.edge.c - b.edge.c || b.edge.w - a.edge.w || a.junction.x - b.junction.x || a.junction.z - b.junction.z || a.ux - b.ux);
  const placer = createPlacer(near, taken), signs = [];
  for (const a of list) {
    const m = placer.find(a);
    if (!m) continue;
    const pick = choose(a.found.filter(f => seen(m, f.place, f.side))), names = { 0: pick.ahead.map(f => [f.place.ko, f.place.en]), '-1': pick.left && [[pick.left.place.ko, pick.left.place.en]], 1: pick.right && [[pick.right.place.ko, pick.right.place.en]] };
    const routes = [];
    let signed = 0;
    for (const [i, side] of HEADS.entries()) {
      const q = exitOf(a, side);
      if (q) {
        const t = trace(net, q.edge, 1, 130), tags = signedOn(find, t.line, t.L);
        if (tags.length) { names[side] = tags.slice(0, side ? 1 : 2).map(d => [d, signEnglish(d)]); signed |= 1 << i; }
      }
      routes.push(q && names[side]?.length ? numbered(q.edge) : '');
    }
    const left = names[-1]?.[0] || null, right = names[1]?.[0] || null;
    if (!left && !right) { stats.nameless = (stats.nameless || 0) + 1; continue; }
    placer.keep(m);
    signs.push({ x: m.x, z: m.z, ux: m.ux, uz: m.uz, hw: m.hw, ahead: names[0], left, right, routes, signed });
    for (const [i, side] of HEADS.entries()) if (names[side]?.length) { stats[signed >> i & 1 ? 'signedArrows' : 'estimatedArrows']++; if (routes[i]) stats.numberedArrows++; }
  }
  stats.signs = signs.length;
  stats.dropped = placer.dropped;
  return { signs, stats };
}
