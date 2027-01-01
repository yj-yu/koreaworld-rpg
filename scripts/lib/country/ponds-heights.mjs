// Rough heights of the ground for the bake of the pond farms, from the elevation tiles the game itself reads (Terrain Tiles on AWS, SRTM and others).
// The tiles are kept in TERRARIUM_CACHE, or in the temporary folder of the system.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';
import { O } from '../korea-cells.mjs';

const ZOOM = 13;
const SIDE = 256;
const AT_ONCE = 8;
const CACHE = process.env.TERRARIUM_CACHE || path.join(os.tmpdir(), 'terrarium-cache');
const tiles = new Map();

/** Position in pixels of the whole map */
function pixel(x, z) {
  const n = 2 ** ZOOM * SIDE;
  const lat = (O.lat - z / O.kz) * Math.PI / 180;
  return [(O.lon + x / O.kx + 180) / 360 * n, (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n];
}
const keyOf = (i, j) => `${ZOOM}_${Math.floor(i / SIDE)}_${Math.floor(j / SIDE)}`;

async function fetchTile(key) {
  const file = path.join(CACHE, key + '.png');
  if (!fs.existsSync(file)) {
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${key.replaceAll('_', '/')}.png`);
    if (!r.ok) throw Error(`elevation tile ${key}: ${r.status}`);
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  tiles.set(key, PNG.sync.read(fs.readFileSync(file)).data);
}

/** Reads the tiles under a list of points [x, z] and round them, before heightAt() is asked */
export async function readHeights(points) {
  const wanted = new Set();
  for (const [x, z] of points) {
    const [i, j] = pixel(x, z);
    for (const a of [-4, 4]) for (const b of [-4, 4]) wanted.add(keyOf(i + a, j + b));
  }
  const list = [...wanted].filter(k => !tiles.has(k));
  for (let i = 0; i < list.length; i += AT_ONCE) await Promise.all(list.slice(i, i + AT_ONCE).map(fetchTile));
  return list.length;
}

function sample(i, j) {
  const d = tiles.get(keyOf(i, j));
  const o = ((j % SIDE) * SIDE + i % SIDE) * 4;
  return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768;
}

export function heightAt(x, z) {
  const [px, pz] = pixel(x, z);
  const [i, j] = [Math.floor(px - .5), Math.floor(pz - .5)];
  const [u, v] = [px - .5 - i, pz - .5 - j];
  return (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v) + (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v;
}
