// Run from the repository root after updating Seoul terrain tiles.
import { readFileSync } from 'node:fs';
import { streets, annotations } from './seoul-detail.mjs';
import sharp from 'sharp';
import { decodeTerrainTile, decodeTerrainOverview } from '../src/chunk-format.js';

const read = file => readFileSync('public/' + file);
const { grid, terrain } = JSON.parse(read('chunks/manifest.json'));
const { nx: width, nz: height, cell } = grid;
const colors = ['f8f7f3','c6e4ad','d6ecc0','a9d3f4','f0e3cb','dcebcf','eceae4','d4e7bc',
  'f6ebca','e5dbc5','bedab4','e5eccb','eeeae1','f1d8c9','eae9e5','eae9e5'].map(c => Buffer.from(c,'hex'));
const pixels = Buffer.alloc(width * height * 3);
function put(x, y, type) {
  if (x < 0 || x >= width || y < 0 || y >= height) return;
  (colors[type] || colors[0]).copy(pixels, (y * width + x) * 3);
}
// The overview covers the outskirts where there are no detailed tiles.
const ov = decodeTerrainOverview(read(terrain.overview));
for (let y = 0; y < height; y++) {
  const j = Math.round((grid.z0 + y * cell - ov.z0) / ov.cell);
  for (let x = 0; x < width; x++) {
    const i = Math.round((grid.x0 + x * cell - ov.x0) / ov.cell);
    put(x, y, ov.cover[j * ov.nx + i]);
  }
}
for (const key of terrain.tiles) {
  const [tx,tz] = key.split(',');
  const t = decodeTerrainTile(read(terrain.template.replace('{tx}', tx).replace('{tz}', tz)));
  if (t.cell !== cell) throw Error(key);
  for (let j = t.halo; j < t.n - t.halo; j++)
    for (let i = t.halo; i < t.n - t.halo; i++)
      put((t.x0 - grid.x0) / cell + i, (t.z0 - grid.z0) / cell + j, t.cover[j * t.n + i]);
}
annotations();
await streets(pixels);
await sharp(pixels, { raw: { width, height, channels: 3 } })
  .webp({ quality: 94, effort: 5 })
  .toFile('public/data/seoul-atlas.webp');
