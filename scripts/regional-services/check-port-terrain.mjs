// Offline surface audit for the surveyed fishing port page.
import { readFileSync, existsSync } from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeSurfaceTile } from '../../src/streamer.js';

const root = new URL('../../public/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('chunks/manifest.json', root)));
const { rows } = JSON.parse(readFileSync(new URL('app-ext/regional-ports.json', root)));
const original = globalThis.fetch;
const missing = new Set();
globalThis.fetch = async input => {
  const file = new URL(input, root);
  if (!file.href.startsWith(root.href)) return new Response(null, { status: 404 });
  if (!existsSync(file)) {
    missing.add(file.pathname);
    return new Response(null, { status: 404 });
  }
  return new Response(readFileSync(file));
};
try {
  const kr = createKoreaStreamer({
    scene: null, manifest, assetUrl: path => path, seoulOv: null, seoulTilesByNum: new Map()
  });
  await kr.readyP;
  for (const [name, x, z] of rows) {
    const surface = await kr.buildTerrain(Math.floor(x / 1000), Math.floor(z / 1000));
    const { cover, x0, z0, cell, n } = decodeSurfaceTile(surface);
    const code = cover[Math.round((z - z0) / cell) * n + Math.round((x - x0) / cell)];
    if (code === 3 || code == null) throw Error('Wet or unknown arrival: ' + [name, x, z]);
  }
  if (missing.size) throw Error('Missing files: ' + [...missing].join(', '));
  console.log('Dry fishing port road arrivals:', rows.length);
} finally {
  globalThis.fetch = original;
}
