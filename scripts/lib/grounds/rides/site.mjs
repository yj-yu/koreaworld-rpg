// What a track runs over: the ground, the roofs of the game's buildings, its roads, and the places where the track passes itself.
import { cellOf, inPoly } from '../../korea-cells.mjs';
import { reliefOf } from '../pits/relief.mjs';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { onRoad } from '../clear.mjs';

let all = null;
/** Heights of a place of the rides, as reliefOf() gives them: data/grounds/rides-relief.json.gz */
export function heightsOf(id) {
  all ||= JSON.parse(gunzipSync(readFileSync(new URL('../../../../data/grounds/rides-relief.json.gz', import.meta.url))));
  return reliefOf(id, all);
}

/** Height of the roof over a place, or null. gap: metres round a building that count as it */
export function roofAt(x, z, relief, gap = 0) {
  const spots = gap ? [[0, 0], [gap, 0], [-gap, 0], [0, gap], [0, -gap]] : [[0, 0]];
  let top = null;
  for (let i = Math.floor((x - 60) / 500); i <= Math.floor((x + 60) / 500); i++) {
    for (let j = Math.floor((z - 60) / 500); j <= Math.floor((z + 60) / 500); j++) {
      const c = cellOf(i, j);
      c.b.forEach((B, k) => {
        if (Math.abs(B[0] - x) > 200 || Math.abs(B[1] - z) > 200 || !spots.some(([a, b]) => inPoly(x + a, z + b, B))) return;
        const corners = Array.from({ length: B.length / 2 }, (_, q) => relief.at(B[2 * q], B[2 * q + 1])).filter(Number.isFinite);
        const foot = corners.length ? corners.reduce((s, v) => s + v, 0) / corners.length : relief.at(x, z);
        top = Math.max(top ?? -Infinity, foot + (c.bm[k]?.[1] ?? 6));
      });
    }
  }
  return top;
}

const ROAD = 4.8; // metres of clear height over a road: 도로의 구조ㆍ시설 기준에 관한 규칙 asks for 4.5
const WIDE = 1.6; // half the width a train and its riders take

/** For each point of a way: { ground, least (lowest height of the track that clears ground, roofs and roads), roof } */
export function under(way, relief, clear) {
  return way.map(([x, z]) => {
    const ground = Math.max(...[[0, 0], [WIDE, 0], [-WIDE, 0], [0, WIDE], [0, -WIDE]].map(([a, b]) => relief.at(x + a, z + b)));
    const roof = roofAt(x, z, relief, WIDE);
    const road = onRoad(x, z, WIDE) ? ground + ROAD : -Infinity;
    return { ground, roof, least: Math.max(ground + clear, road) };
  });
}

/** Pairs of points of a way that lie within `near` metres of one another though the way between them is long: [i, j] */
export function passes(way, closed, near = 3.4, apart = 14) {
  const n = way.length;
  const squares = new Map();
  const key = (x, z) => Math.floor(x / near) + ',' + Math.floor(z / near);
  way.forEach(([x, z], i) => {
    const k = key(x, z);
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(i);
  });
  const out = [];
  way.forEach(([x, z], i) => {
    for (const a of [-1, 0, 1]) {
      for (const b of [-1, 0, 1]) {
        for (const j of squares.get(key(x + a * near, z + b * near)) || []) {
          const along = closed ? Math.min(j - i, n - j + i) : j - i;
          if (j > i && along > apart && Math.hypot(way[j][0] - x, way[j][1] - z) < near) out.push([i, j]);
        }
      }
    }
  });
  return out;
}
