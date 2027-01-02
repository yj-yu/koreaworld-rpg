// Native placement of the game's GLB and procedural landmarks. Keep the same
// identity and fitted ground datum when swapping the art. One tile owns a
// landmark even if its geometry crosses into several neighbouring cells.
import { readFileSync } from './build-inputs.mjs';
import { resolveSites } from './landmark-rows.mjs';
import { parks } from './park-sites.mjs';
import { yardRows } from './yard-sites.mjs';
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';
import { surfaceAt } from '../surface.mjs';

const data = name => JSON.parse(readFileSync(new URL('../../../public/' + name,import.meta.url)));
const { origin } = data('chunks/manifest.json');
function catalogue() {
  const input=data('data/landmarks-meta.json');
  const locations=[...resolveSites(input,WORLD_STATIC,origin),...yardRows(origin)];
  return {locations,palaceGarden:input.specs.SEOKJOJEON_SPEC};
}
export const {locations,palaceGarden}=catalogue();
if (new Set(locations.map(s=>s.row.id)).size!==locations.length) throw Error('Duplicate landmark or outdoor place');
export const landmarks=locations.map(entry=>entry.row);
// Match the exact hosts of the original garden, bridge and stair plans.
export const palaces=locations.filter(({row:{id,fixed}})=>id==='changgyeonggung' || id==='daehanmun' || id==='seokjojeon' ||
  fixed && (id.startsWith('palace-') || id==='changdeokgung-donhwamun'));
const byTile = new Map();
const byPark = new Map(parks.map(site=>[site.id,site]));
for (const row of landmarks) {
  const key = row.tile.join('_');
  if (!byTile.has(key)) byTile.set(key,[]);
  byTile.get(key).push(row);
}

// The model belongs to its centre tile, but its entrance can be on the
// other side of a seam. Read that surface at the same level of detail.
// Use the plain reader for neighbours so their own entrances cannot
// start another load. Keep only heights, never a second set of instances.
export async function landmarkTerrain(tx,tz,read) {
  const tile=await read(tx,tz);
  const rows=byTile.get(tx+'_'+tz);
  if (!rows) return tile;
  const surfaces=new Map(),heights=new Map(),beds=new Map();
  const surface=async(a,b)=>{
    const key=a+'_'+b;
    if (!surfaces.has(key)) surfaces.set(key,surfaceAt(a===tx && b===tz?tile:await read(a,b)));
    return surfaces.get(key);
  };
  for (const row of rows) {
    if (byPark.has(row.id)) {
      const {fitPark}=await import('./park-ground.mjs');
      const bed=await fitPark(byPark.get(row.id),row.x,row.z,surface);
      heights.set(row.id,bed.y);
      beds.set(row.id,bed);
      continue;
    }
    if (row.fixed || !row.groundOffset) continue;
    const [dx,dz]=row.groundOffset;
    const a=Math.floor((row.x+dx)/size),b=Math.floor((row.z+dz)/size);
    if (a===tx && b===tz) continue;
    heights.set(row.id,approachHeight(row,await surface(a,b)));
  }
  return heights.size ? {...tile,entranceHeights:heights,...(beds.size ? {parkBeds:beds} : {})} : tile;
}

export function placements(tx,tz,terrain) {
  const rows = byTile.get(tx+'_'+tz);
  if (!rows) return [];
  const sample = surfaceAt(terrain);
  return rows.map(row => {
    const { id,asset,x,z,ry,yOff,scale,approxPosition,approxDims,approxFacade } = row;
    const live = row.fixed ? null : terrain.entranceHeights?.has(id)
      ? terrain.entranceHeights.get(id) : approachHeight(row,sample);
    const height = (live ?? row.y) + yOff;
    if (!Number.isFinite(height)) throw Error('Missing ground for ' + id);
    return { id,asset, light:row.light, location:[(tz*size-z)*100,(x-tx*size)*100,height*100],
      ...(row.skyline && {skyline:row.skyline}),
      yaw: -ry*180/Math.PI, scale:[scale,scale,scale], datum:live == null ? 'source' : 'terrain',
      approxPosition, approxDims, approxFacade };
  });
}

export const propIds = [
  ...data('data/rooftop-props-meta.json').files.map(file => 'models/' + file),
  'models/tree-pine','models/tree-zelkova','models/tree-ginkgo','models/wall-ac-unit',
];
export function selectedSites(profile, extraTiles=[]) {
  const tiles = new Set(extraTiles.map(t => t.join('_')));
  if (!['world','atlas'].includes(profile)) throw Error('Unknown native model profile');
  return locations.filter(({row}) => profile === 'atlas' || tiles.has(row.tile.join('_')));
}
export function modelIds(profile, extraTiles=[]) {
  return [...new Set([...propIds,...selectedSites(profile,extraTiles)
    .filter(({site})=>site.glb || site.previousGlb).map(({row})=>row.asset)])];
}
