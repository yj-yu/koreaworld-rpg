// The four long blocks on both sides of Pangyoyeok-ro. One file a pair in square/. This area is the pattern for the others.
import { createArea, saveArea, fin, ringArea } from '../site.mjs';
import * as square from './square/h-square.mjs';
import * as hipex from './square/hipex.mjs';

export default async function () {
  const a = createArea({ id: 'pangyo1-square', origin: [11600, 18290], seed: 2310 });
  // Two small helpers for this area: a square post s metres along a wall, and the side of a ring that faces out.
  a.post = (e, s, w, low, top, hex) => fin(a.b, e, s, s + w, a.up(low), a.up(top), -w, 0, hex);
  a.outward = ring => ringArea(ring) > 0 ? 1 : -1;
  const buildings = [];
  const add = (id, name, title, m) => buildings.push({ id: `pangyo1-${id}`, name, title, lot: m.lot, ...m.build(a) });
  add('h-square-n', 'H스퀘어 N동', 'H Square N', square.north);
  add('h-square-s', 'H스퀘어 S동', 'H Square S', square.south);
  add('hipex-a', '삼환하이펙스 A동', 'Samhwan Hipex A', hipex.a);
  add('hipex-b', '삼환하이펙스 B동', 'Samhwan Hipex B', hipex.b);
  return saveArea(a, {
    name: '판교테크노밸리 판교역로', title: 'Pangyo Techno Valley, Pangyoyeok-ro', buildings,
    notes: 'Four office blocks on mapped outlines with mapped heights and storeys (OpenStreetMap contributors, ODbL). Blue glass, the dark lower storeys of H Square and the pale panel, glass box and light panes of Hipex A follow photographs, the roofs aerial pictures, all looked at, not copied. Storey heights, bays, the walls of Hipex B, entrances, planting and lights are estimates. No logos or tenant signs.',
  });
}
