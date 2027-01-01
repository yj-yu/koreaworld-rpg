// The regional tracks of the game (public/korea/rw_*.json) and the ends where one of them stops.
// build-korea-railways.mjs leaves out every stretch that OSM marks as tunnel or cover, so a track that goes through a
// hill is two pieces with a loose end at each mouth.
import { readFileSync, readdirSync } from 'node:fs';
const { hypot, round } = Math;
export const nodeKey = (x, z) => round(x * 10) + ',' + round(z * 10);

export function readTracks(dir) {
  const out = [];
  for (const f of readdirSync(dir).filter(f => /^rw_-?\d+_-?\d+\.json$/.test(f)).sort()) {
    for (const [cls, a] of JSON.parse(readFileSync(dir + '/' + f, 'utf8')).t) {
      if (cls !== 0) continue; // trams and other gauges
      const p = [];
      let x = 0, z = 0, s = 0;
      for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; p.push([x / 10, z / 10, s & 3]); }
      if (p.length > 1) out.push(p);
    }
  }
  return out;
}

// Loose ends: { x, z, ux, uz (out of the track, into the gap), deck, back (the track from the end outward) }. The heading is taken over the last BACK metres,
// because the 0.1 m of the tiles turns a short last segment by several degrees.
const BACK = 40, WALK = 170;
export function looseEnds(tracks) {
  const used = new Map(), at = new Map();
  tracks.forEach((p, i) => { for (const e of [0, 1]) { const q = e ? p.at(-1) : p[0], k = nodeKey(q[0], q[1]); used.set(k, (used.get(k) || 0) + 1); (at.get(k) || at.set(k, []).get(k)).push([i, e]); } });
  const out = [];
  tracks.forEach((p, i) => {
    for (const e of [0, 1]) {
      const q = e ? p.at(-1) : p[0];
      if (used.get(nodeKey(q[0], q[1])) !== 1) continue;
      // out of the hill along the drawn track, over the joints of its pieces
      const back = [[q[0], q[1]]];
      let track = i, from = e, left = WALK;
      for (let guard = 0; guard < 12 && left > 0; guard++) {
        const line = from ? tracks[track].slice().reverse() : tracks[track];
        for (let k = 1; k < line.length && left > 0; k++) { left -= hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); back.push([line[k][0], line[k][1]]); }
        const end = back.at(-1), next = left > 0 && (at.get(nodeKey(...end)) || []).filter(([t]) => t !== track);
        if (!next || next.length !== 1) break;
        [track, from] = next[0];
      }
      let far = 1, run = 0;
      while (far < back.length - 1 && (run += hypot(back[far][0] - back[far - 1][0], back[far][1] - back[far - 1][1])) < BACK) far++;
      const b = back[far], l = hypot(q[0] - b[0], q[1] - b[1]);
      if (l > 3) out.push({ x: q[0], z: q[1], ux: (q[0] - b[0]) / l, uz: (q[1] - b[1]) / l, deck: q[2] === 1, back });
    }
  });
  return out;
}
