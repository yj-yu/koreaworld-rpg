import fs from 'node:fs';

// Ordinary offline runs never fetch missing map tiles. Only the dedicated
// full-suite step opts into building missing coverage from the atlas sources.
export async function renderedTerrain(minTiles) {
  const required = process.argv.includes('--require-terrain');
  const dir = 'raw/terrain-cover';
  if (!required) {
    if (!fs.existsSync(dir) || fs.readdirSync(dir).length < minTiles) return null;
    const fetch = globalThis.fetch;
    globalThis.fetch = (url, options) => /^https?:/.test(String(url))
      ? Promise.resolve(new Response(null, { status: 599 })) : fetch(url, options);
  }
  const { renderTerrain } = await import('../../scripts/lib/render-terrain.mjs');
  return renderTerrain();
}
