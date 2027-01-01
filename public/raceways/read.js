// Reads public/data/raceways/<site>.json: lines are differences in decimetres from the middle of the site, offsets are whole decimetres.
import { createLoop } from './loop.js';

export function unpack(line) {
  const out = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < line.length; i += 2) {
    x += line[i];
    z += line[i + 1];
    out.push([x / 10, z / 10]);
  }
  return out;
}
const metres = a => Float32Array.from(a, v => v / 10);

/** The site with its tracks as loops (T, see loop.js). way: racing line, left and right: barriers, all in metres from the middle of the asphalt */
export function readSite(data) {
  return {
    ...data,
    tracks: data.tracks.map(({ line, way, left, right, ...t }) => ({ ...t, T: createLoop(unpack(line)), way: metres(way), left: metres(left), right: metres(right) })),
    paths: data.paths.map(({ line, ...p }) => ({ ...p, points: unpack(line) })),
  };
}

/** Fetched when the player comes near, see list.js */
export async function loadSite(id, signal) {
  const r = await fetch(new URL(`../data/raceways/${id}.json`, import.meta.url), { signal });
  if (!r.ok) throw Error(`raceways/${id}.json ${r.status}`);
  return readSite(await r.json());
}
