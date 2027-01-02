// Species are estimates on the original sidewalk positions. Keep the
// geography, road selection and Jeju palm exclusions in the web provider.
import {CHUNK_SIZE as chunk,TERRAIN_TILE_SIZE as size} from '../../../src/chunk-format.js';
import {hash as heightSeed} from '../../../src/props/sidewalk-props-placement.js';
import {hash} from '../../../src/street-props.js';
import {parseStreetTrees} from '../../../src/street-trees.js';
import {decodeSurfaceTile} from '../../../src/streamer.js';
import {make} from '../../../public/props/regional-trees.js';
import {existsSync,readFileSync} from './build-inputs.mjs';
import {validTile,northernTile} from './terrain.mjs';

let grid;
function seoul(manifest) {
  if (grid===undefined) {
    const file=new URL('../../../public/'+(manifest.streetTreesUrl||'data/seoul-street-trees.bin'),import.meta.url);
    grid=existsSync(file)?parseStreetTrees(Uint8Array.from(readFileSync(file)).buffer):null;
  }
  return grid;
}

export async function regionalTrees(list,{tx,tz,roads,manifest,region,coll,inside,coverAt}) {
  const korea=region.korea,eligible=[];
  for (const p of list) {
    const {x,z}=p,key=Math.floor(x/chunk)+','+Math.floor(z/chunk);
    if (!inside(x,z) || coverAt(x,z)===1 || coverAt(x,z)===3 || korea.onPlazas?.(x,z)) continue;
    // The same gate as bvArgs in streamer.js. An empty Seoul cell is
    // deliberate. Streets outside that grid require a built-up chunk.
    const rc=manifest.chunks[key] ? (seoul(manifest)?.at(x,z)??-1) :
      coll.byChunk.get(key)?.length>25 ? -1 : 0;
    if (!rc) continue;
    const k=rc<0?0:rc-1;
    const h=(rc===3?7.5:rc===4?10.5:rc===5?5.8:8.8)+heightSeed(x,z)*2.2;
    eligible.push({...p,k,h});
  }
  if (!eligible.length) return [];
  const {remap}=make({hash}),cache=new Map(),needed=new Map();
  const ctx={manifest,regions:korea.regions,macroCoverAt:korea.macroCoverAt};
  function fine(x,z) {
    if (inside(x,z)) return coverAt(x,z);
    // The lamp provider treats every point outside the tile as water.
    // Use the owning DEM, with the original overview fallback beyond it.
    const a=Math.floor(x/size),b=Math.floor(z/size),key=a+','+b;
    if (!validTile(a,b) || northernTile(a,b)) return korea.macroCoverAt(x,z);
    const g=cache.get(key);
    if (!g) {
      needed.set(key,[a,b]);
      return 0;
    }
    return g.cover[Math.round((z-g.z0)/g.cell)*g.n+Math.round((x-g.x0)/g.cell)];
  }
  // A first pass with unknown cells dry visits all necessary neighbours.
  // Only roads whose macro probes see the sea request a fine sample.
  // Limit the independent campus generator to zero range. This layer owns
  // only existing pairs, never a second line of trees on a campus road.
  const args={roads,cx:(tx+.5)*size,cz:(tz+.5)*size,R:0,coverAt:fine};
  let out=remap(eligible,args,ctx);
  if (needed.size) {
    for (const [key,[x,z]] of needed) cache.set(key,decodeSurfaceTile(await region.ground(x,z)));
    out=remap(eligible,args,ctx);
  }
  return out.filter(t=>!t.campus);
}
