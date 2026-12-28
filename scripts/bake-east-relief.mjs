// Offline terrain for the two valleys in docs/ASSETS.md. A 60 or 90 m output grid preserves
// the shape of the coarser source cells when projecting to KO-OP. It adds no survey detail.
// node scripts/bake-east-relief.mjs [--check] [--from directory-of-local-<id>.bin.gz]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { encodeDemPatches } from '../src/dem-patches.js';

const root = new URL('../public/', import.meta.url);
const origin = JSON.parse(readFileSync(new URL('chunks/manifest.json', root))).origin;
const rev = '9f1b9d864d9005d9352ad8b563c94c86a6a6f169';
const base = 'https://raw.githubusercontent.com/agran/vershiny-dem/' + rev + '/tiles/global/';
const places = [
  { id: 'arihills', tile: '0/617/105', samples: 512, quant: 2, x0: 143820, z0: 20820, n: 67, cell: 60,
    sha256: '25d2ddf964d055ca5f70e44f3dc674d3d3b7d89b608778882e9bfa5568b6888d' },
  { id: 'yangbangsan', tile: '1/308/53', samples: 256, quant: 4, x0: 120800, z0: 63120, n: 61, cell: 90,
    sha256: '1059048dc79f4e2dcbd747e8cb907d53f86b9597c6f9a851d17af689df83e2dc' },
];

async function load({ id, tile, sha256, quant }) {
  const from = process.argv.indexOf('--from');
  let gzip;
  if (from > 0) gzip = readFileSync(join(process.argv[from + 1], id + '.bin.gz'));
  else {
    const response = await fetch(base + tile + '.bin.gz');
    if (!response.ok) throw Error(tile + ' status ' + response.status);
    gzip = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(gzip).digest('hex') !== sha256) throw Error('Unexpected DEM for ' + id);
  const raw = gunzipSync(gzip);
  if (raw.length !== 256 * 256 * 2) throw Error('Wrong tile size for ' + id);
  const h = new Int16Array(256 * 256);
  for (let j = 0; j < 256; j++) {
    let metres = 0;
    for (let i = 0; i < 256; i++) {
      const k = j * 256 + i;
      metres += quant * raw.readInt16LE(k * 2);
      h[k] = metres;
    }
  }
  return h;
}

for (const place of places) {
  const { id, tile, samples, x0, z0, n, cell } = place, [, tx, ty] = tile.split('/').map(Number);
  const H = await load(place), h = new Int16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const lon = origin.lon + (x0 + cell * i) / origin.kx, lat = origin.lat - (z0 + cell * j) / origin.kz;
    const a = (180 + lon) * samples - 256 * tx, b = (90 - lat) * samples - 256 * ty;
    if (!(a >= 0 && b >= 0 && a < 255 && b < 255)) throw Error('Outside ' + tile);
    const u = a % 1, v = b % 1, k = Math.floor(b) * 256 + Math.floor(a);
    const top = H[k] * (1 - u) + H[k + 1] * u, bottom = H[k + 256] * (1 - u) + H[k + 257] * u;
    h[j * n + i] = Math.round(10 * (top * (1 - v) + bottom * v));
  }
  const name = id + ' estimate, 1/' + samples + ' degree. Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.';
  const data = Buffer.from(encodeDemPatches([{ name, x0, z0, n, cell, h }]));
  const file = new URL('data/' + id + '.bin', root);
  if (process.argv.includes('--check')) {
    if (!data.equals(readFileSync(file))) throw Error('Stale relief for ' + id);
  } else writeFileSync(file, data);
  console.log(id, data.length, 'bytes');
}
