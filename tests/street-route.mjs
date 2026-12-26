// The way along the streets to a place chosen on the map (public/nav/street-graph.js): real Seoul roads and small made up ones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { streetGraph, findWay, along } from '../public/nav/street-graph.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/' + f, import.meta.url)));
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

// A square block of 100 m sides. The south side is one way to the east.
{
  const roads = [[4, 6, 0, 0, 100, 0], [4, 6, 100, 0, 100, -100], [4, 6, 100, -100, 0, -100], [4, 6, 0, -100, 0, 0]];
  const G = streetGraph([{ roads, ow: '1000' }]);
  near(findWay(G, [10, 0], [90, 0], { mode: 'drive' }).len, 80, 2);
  near(findWay(G, [90, 0], [10, 0], { mode: 'walk' }).len, 80, 2);
  near(findWay(G, [90, 0], [10, 0], { mode: 'drive' }).len, 320, 4);
  const w = findWay(G, [10, 0], [100, -50], { mode: 'drive' }), at = along(w, 60, 3, 1);
  near(at.off, 3, .5); near(at.left, w.len - 50, 2);
}
// Nobody walks along a motorway, and a place without a road has no way.
{
  const G = streetGraph([{ roads: [[0, 20, 0, 0, 1000, 0]] }]);
  assert.ok(findWay(G, [0, 0], [1000, 0], { mode: 'drive' }));
  const w = findWay(G, [0, 0], [1000, 0], { mode: 'walk' });
  assert.ok(!w || w.len < 1, 'on foot along a motorway');
}

const m = read('chunks/manifest.json'), l = read('data/road-links.json'), s = read('data/side-roads.json'), t = read('data/tunnel-roads.json'), a = read('data/korea-atlas.json');
const G = streetGraph([{ roads: m.mapRoads, ow: m.mapOW }, { roads: t }, l.roads && { roads: l.roads, ow: l.ow }, { roads: s.roads, ow: s.ow }, { roads: a.roads, reach: 600 }].filter(Boolean));
const at = (lat, lon) => [(lon - m.origin.lon) * m.origin.kx, -(lat - m.origin.lat) * m.origin.kz];
const spots = { snu: at(37.4812, 126.9527), gangnam: at(37.4979, 127.0276), hongdae: at(37.5563, 126.9236), city: at(37.5665, 126.978), busan: at(35.1577, 129.0592) };
for (const [from, to, most] of [['snu', 'gangnam', 1.7], ['snu', 'hongdae', 1.7], ['hongdae', 'city', 1.8], ['snu', 'busan', 1.6]]) for (const mode of ['drive', 'walk']) {
  if (to === 'busan' && mode === 'walk') continue;
  const p = spots[from], q = spots[to], w = findWay(G, p, q, { mode }), straight = Math.hypot(p[0] - q[0], p[1] - q[1]);
  assert.ok(w, `${from} to ${to} (${mode})`);
  assert.ok(w.len > straight * .95 && w.len < straight * most, `${from} to ${to} (${mode}): ${Math.round(w.len)} m, straight ${Math.round(straight)} m`);
  assert.ok(w.end < 1500, 'the line ends at the place');
}
console.log('street route ok');
