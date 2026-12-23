#!/usr/bin/env node
/**
 * fetch-han-parks.mjs: outlines of the Han River parks (한강공원) in Seoul with the places in them that must stay open.
 *
 * Source: OpenStreetMap through the Overpass API (ODbL). Outer rings of leisure=park named 한강공원, and as holes the inner rings,
 *   pitches, tracks, outdoor pools, car parks and squares inside them. Rings are thinned to 3 m (Douglas-Peucker).
 * Output: public/data/han-parks.json, read by public/props-ext/park-planting.js: { parks: [{ n, o: [ring], h: [ring] }] }, ring = [lat, lon, ...].
 * Usage: node scripts/fetch-han-parks.mjs [saved parks answer.json] [saved open places answer.json]
 */
import fs from 'node:fs';
import { pip } from '../public/props-ext/alley-life.js';

const HOSTS = ['overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee'], BOX = '(37.48,126.78,37.60,127.13)';
const PARKS = `[out:json][timeout:50];(way["leisure"="park"]["name"~"한강"]${BOX};relation["leisure"="park"]["name"~"한강"]${BOX};);out geom;`;
const IN = '(37.50,126.86,37.578,127.126)', OPEN = `[out:json][timeout:50];(way["leisure"~"^(pitch|track|swimming_pool|swimming_area|water_park|playground)$"]${IN};way["amenity"="parking"]${IN};way["place"="square"]${IN};);out geom;`;
const OUTSIDE = /구리|미사|남양주|수석/; // parks of the neighbouring cities
const M = [110950, 88237.38];

// the servers are often busy: ask each in turn, three rounds
async function answer(query, saved) {
  if (saved) return JSON.parse(fs.readFileSync(saved, 'utf8')).elements;
  for (let n = 0; n < 3; n++) for (const h of HOSTS) try {
    const r = await fetch(`https://${h}/api/interpreter`, { method: 'POST', headers: { 'User-Agent': 'map-data-script' }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(50000) });
    const t = await r.text(); if (r.ok && t[0] === '{') return JSON.parse(t).elements;
    console.warn(h, r.status, 'gave no data');
  } catch (e) { console.warn(h, e.message); }
  throw new Error('no Overpass server answered');
}
function thin(P, tol = 3) {
  if (P.length < 4) return P;
  const keep = new Set([0, P.length - 1]), todo = [[0, P.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), [ay, ax] = P[a], dy = (P[b][0] - ay) * M[0], dx = (P[b][1] - ax) * M[1], L = Math.hypot(dx, dy);
    let far = tol, at = -1;
    for (let i = a + 1; i < b; i++) { const y = (P[i][0] - ay) * M[0], x = (P[i][1] - ax) * M[1], d = L < 1 ? Math.hypot(x, y) : Math.abs(x * dy - y * dx) / L; if (d > far) { far = d; at = i; } }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  return P.filter((_, i) => keep.has(i));
}
// member ways of a relation come in pieces: join them end to end
function join(ways) {
  const left = ways.map(w => w.slice()), out = [], same = (a, b) => a[0] === b[0] && a[1] === b[1];
  while (left.length) {
    const r = left.shift();
    for (let i = 0; !same(r[0], r.at(-1)) && i < left.length;) {
      const w = left[i];
      if (same(r.at(-1), w[0])) r.push(...w.slice(1)); else if (same(r.at(-1), w.at(-1))) r.push(...w.reverse().slice(1)); else { i++; continue; }
      left.splice(i, 1); i = 0;
    }
    if (r.length > 3) out.push(r);
  }
  return out;
}
const pts = g => (g || []).map(p => [p.lat, p.lon]), flat = r => thin(r).flatMap(([a, b]) => [+a.toFixed(6), +b.toFixed(6)]);
const elements = [...await answer(PARKS, process.argv[2]), ...await answer(OPEN, process.argv[3])], parks = [];
for (const e of elements) {
  if (e.tags?.leisure !== 'park' || !/한강 ?공원/.test(e.tags.name) || OUTSIDE.test(e.tags.name)) continue;
  const of = role => join((e.members || []).filter(m => m.role === role).map(m => pts(m.geometry)));
  parks.push({ n: e.tags.name.replace(/한강 공원/, '한강공원').trim(), osm: e.type + '/' + e.id, o: (e.type === 'way' ? [pts(e.geometry)] : of('outer')).map(flat), h: of('inner').map(flat) });
}
let holes = 0;
for (const e of elements) {
  if (e.tags?.leisure === 'park' || e.type !== 'way') continue;
  const r = flat(pts(e.geometry)), p = parks.find(q => q.o.some(o => r.some((_, i) => i % 2 === 0 && pip(r[i], r[i + 1], o))));
  if (p && r.length > 6) { p.h.push(r); holes++; }
}
parks.sort((a, b) => a.osm < b.osm ? -1 : 1);
fs.writeFileSync('public/data/han-parks.json', JSON.stringify({ source: 'OpenStreetMap leisure=park named 한강공원 with pitches, pools, car parks and squares as holes (scripts/fetch-han-parks.mjs), 3 m', license: 'ODbL 1.0, © OpenStreetMap contributors', parks }) + '\n');
console.log(parks.length, 'parks,', parks.reduce((n, p) => n + p.o.length, 0), 'outlines,', holes, 'open places,', fs.statSync('public/data/han-parks.json').size, 'bytes');
