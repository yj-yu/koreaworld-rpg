// Optional offline preparation. No game or editor module imports this CLI.
// node tools/pc/world/prepare-horizon.mjs --download
// Without --download only the current local files are checked.
import { createHash } from 'node:crypto';
import { lstatSync,mkdirSync,readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { terrainFile,terrainFolder,terrainKeys,terrainSamples } from './horizon-relief.mjs';
import { outerRadius } from './horizon-distant.mjs';
import { manifest } from './terrain.mjs';
import { places } from './visits.mjs';
import { publish } from './protocol.mjs';

const {values:{download,place,country}}=parseArgs({options:{
  download:{type:'boolean'},country:{type:'boolean'},place:{type:'string',default:'all'}}});
const targets=places.filter(site=>place==='all' || site.key===place);
if (!targets.length || country && place!=='all') throw Error('Unknown inspection selection');
const atlas=JSON.parse(readFileSync(new URL('../../../public/data/korea-atlas.json',import.meta.url)));
const base=atlas.cfg.urls[1];
if (base!=='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/') throw Error('Review changed terrain source');
const keys=new Map();
for (const {site} of targets)
  for (const [x,y] of terrainKeys(manifest.origin,...site.tile,outerRadius)) keys.set(x+'_'+y,[x,y]);
if (country) {
  // Restrict the additional survey to listed 16 km building and land
  // cover cells. A half-tile radius centres an even number of 1 km tiles.
  for (const table of [atlas.lcTiles,atlas.mTiles]) for (let i=0;i<table.length;i+=2) {
    const tx=table[i]*16+7.5,tz=table[i+1]*16+7.5;
    for (const [x,y] of terrainKeys(manifest.origin,tx,tz,7.5)) keys.set(x+'_'+y,[x,y]);
  }
}
const digest=data=>createHash('sha256').update(data).digest('hex');
const registry='https://registry.opendata.aws/terrain-tiles/';
const license='https://github.com/tilezen/joerd/blob/master/docs/attribution.md';
const credits='Mapzen Terrain Tiles. SRTM and GMTED2010 courtesy of the U.S. Geological Survey. ETOPO1 from NOAA.';
const limit=1024*1024;
const known=s=>typeof s==='string' && s.split(',').every(part=>/^(srtm|gmted|etopo1)\//.test(part.trim()));
function checked(file,note,url) {
  const tile=lstatSync(file,{throwIfNoEntry:false}),meta=lstatSync(note,{throwIfNoEntry:false});
  if (tile && !tile.isFile() || meta && !meta.isFile()) throw Error('Invalid terrain cache entry');
  if (!tile || !meta || tile.size>limit || meta.size>8192) return;
  const data=readFileSync(file);
  try {
    const row=JSON.parse(readFileSync(note));
    if (row.url!==url || row.sha256!==digest(data) || row.license!==license || row.registry!==registry ||
        row.credits!==credits || !known(row.sources) || !row.accessed) return;
    terrainSamples(data);
    return data.length;
  } catch (e) {if (e.code && !e.code.startsWith('Z_')) throw e;}
}

let next=0;
async function request(url) {
  for (let attempt=0;attempt<3;attempt++) {
    if (Date.now()<next) await delay(next-Date.now());
    next=Date.now()+600;
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
    if (![429,503].includes(response.status)) return response;
    await response.body?.cancel();
    const retry=response.headers.get('retry-after');
    const wait=Number(retry)*1000 || Date.parse(retry)-Date.now() || 0;
    next=Date.now()+Math.max(wait,2000*2**attempt);
  }
  throw Error('Terrain source busy, rerun to resume');
}

let bytes=0,added=0;
if (download) mkdirSync(terrainFolder,{recursive:true});
for (const [x,y] of keys.values()) {
  const url=base+'10/'+x+'/'+y+'.png',file=terrainFile(terrainFolder,x,y),note=file+'.json';
  let size=checked(file,note,url);
  if (!size) {
    if (!download) throw Error('Missing or damaged terrain '+x+','+y);
    const response=await request(url),length=Number(response.headers.get('content-length'));
    if (!response.ok || response.headers.get('content-type')!=='image/png' ||
        !Number.isSafeInteger(length) || length<33 || length>limit) throw Error('Invalid terrain response '+url);
    const data=Buffer.from(await response.arrayBuffer());
    if (data.length!==length) throw Error('Incomplete terrain response '+url);
    terrainSamples(data);
    const sources=response.headers.get('x-amz-meta-x-imagery-sources');
    if (!known(sources)) throw Error('Review new terrain credits '+sources);
    const row={url,registry,license,credits,sources,accessed:new Date().toISOString(),sha256:digest(data)};
    publish(note,JSON.stringify(row,null,2)+'\n');
    publish(file,data);
    size=checked(file,note,url);
    if (!size) throw Error('Incomplete terrain cache write '+url);
    added++;
    if (added%25===0) console.log('New tiles',added);
  }
  bytes+=size;
}
console.log('Terrarium z10',keys.size,'verified tiles,',added,'downloads,',bytes,'bytes');
