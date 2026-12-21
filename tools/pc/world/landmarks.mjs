// Native placement of the game's static GLB landmarks. Keep the same
// identity and fitted ground datum when swapping the art. One tile owns a
// landmark even if its geometry crosses into several neighbouring cells.
import { readFileSync } from './build-inputs.mjs';
import { hasFixedGround } from '../../../src/landmarks/ground-reference.js';
import { schedule } from './landmark-light.mjs';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import { surfaceAt } from '../surface.mjs';

const data = name => JSON.parse(readFileSync(new URL('../../../public/' + name,import.meta.url)));
const { origin } = data('chunks/manifest.json');
const { meta,skyline } = data('data/landmarks-meta.json');
const sites = new Map(WORLD_STATIC.heroLandmarks.map(site => [site.id,site]));
const byTile = new Map(), names = new Set();
export const landmarks = [];
for (const m of meta) {
  if (!m.glb) continue;
  const site = m.inline ? m : { ...sites.get(m.id), ...m };
  const { id,lat,lon,glb,ry=0,yOff=0,scale=1 } = site;
  const y = WORLD_STATIC.landmarkDemY[id], x = (lon-origin.lon)*origin.kx, z = (origin.lat-lat)*origin.kz;
  if (!id || names.has(id) || !/^models\/[\w/-]+\.glb$/.test(glb) ||
      ![x,y,z,ry,yOff,scale].every(Number.isFinite) || scale <= 0) throw Error('Invalid site ' + id);
  names.add(id);
  const tile = [Math.floor(x/size), Math.floor(z/size)];
  const row = { id, asset:glb.slice(0,-4), tile, x,y,z, ry,yOff,scale, height:site.h, radius:site.r,
    fixed:!!site.water || hasFixedGround(id), light:schedule(site,skyline),
    approxPosition:!!site.approxPosition, approxDims:!!site.approxDims, approxFacade:!!site.approxFacade };
  landmarks.push(row);
  const key = tile.join('_');
  if (!byTile.has(key)) byTile.set(key,[]);
  byTile.get(key).push(row);
}

export function placements(tx,tz,terrain) {
  const rows = byTile.get(tx+'_'+tz);
  if (!rows) return [];
  const sample = surfaceAt(terrain);
  return rows.map(row => {
    const { id,asset,x,z,ry,yOff,scale,approxPosition,approxDims,approxFacade } = row;
    const live = row.fixed ? null : sample(x,z);
    const height = (live ?? row.y) + yOff;
    if (!Number.isFinite(height)) throw Error('Missing ground for ' + id);
    return { id,asset, light:row.light, location:[(tz*size-z)*100,(x-tx*size)*100,height*100],
      yaw: -ry*180/Math.PI, scale:[scale,scale,scale], datum:live == null ? 'source' : 'terrain',
      approxPosition, approxDims, approxFacade };
  });
}

export const propIds = [
  ...data('data/rooftop-props-meta.json').files.map(file => 'models/' + file),
  'models/tree-pine','models/tree-zelkova','models/tree-ginkgo',
];
export function modelIds(profile, extraTiles=[]) {
  const tiles = new Set(extraTiles.map(t => t.join('_')));
  if (!['world','atlas'].includes(profile)) throw Error('Unknown native model profile');
  return [...new Set([...propIds,...landmarks.filter(l => profile === 'atlas' ||
    tiles.has(l.tile.join('_'))).map(l => l.asset)])];
}
