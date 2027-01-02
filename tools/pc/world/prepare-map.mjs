// Optional offline PC preparation. The map workers never contact a server.
// Example: node tools/pc/world/prepare-map.mjs --pack coast --tile 431_36 --download
import { existsSync,lstatSync,mkdirSync,readFileSync,realpathSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { decodeMVT } from '../../../src/korea-stream.js';
import { MARGIN } from '../../../public/app-ext/beach-ground.js';
import { manifest,validTile } from './terrain.mjs';
import { places } from './visits.mjs';
import { publish } from './protocol.mjs';
import { catalogue,elevation,mapAddress,mapFolder,tileKey,validTemplate,digest,
  mapIndex,imageData,imageLimit,mapLimit } from './map-tiles.mjs';

const {values:{pack,place,tile,download,radius}}=parseArgs({options:{
  pack:{type:'string'},download:{type:'boolean'},radius:{type:'string',default:'3'},
  tile:{type:'string',multiple:true,default:[]},place:{type:'string',multiple:true,default:[]}
}});
const folder=mapFolder(pack),dest=join(folder,'Index.json');
const atlas=JSON.parse(readFileSync(new URL('../../../public/data/korea-atlas.json',import.meta.url)));
if (atlas.cfg.urls[0]!==catalogue || atlas.cfg.urls[1]!==elevation) throw Error('Review changed game tile sources');
if (!/^[0-8]$/.test(radius)) throw Error('Expected a radius in 0..8 km');
const targets=new Set(tile);
for (const key of place) {
  const found=places.filter(p=>key==='all' || p.key===key);
  if (!found.length) throw Error('Unknown location '+key);
  for (const p of found) targets.add(p.site.tile.join('_'));
}
if (download && !targets.size) throw Error('Select --place all, --place KEY or --tile X_Z');
if (download) mkdirSync(folder,{recursive:true});
if (resolve(realpathSync(folder))!==resolve(folder)) throw Error('Invalid map directory');
const old=existsSync(dest)?mapIndex(folder):null;
if (!download && !old) throw Error('No local map index');
const entries=new Map(old?.hashes),keys=new Map();
const o=manifest.origin;
// The game samples a 20 m halo and up to 420 m beyond it when
// removing radar bumps or fitting a beach. Request the shared border.
const margin=Math.max(MARGIN,420)+20;
const east=x=>Math.floor((o.lon+x/o.kx+180)/360*16384);
const south=z=>Math.floor((1-Math.asinh(Math.tan((o.lat-z/o.kz)*Math.PI/180))/Math.PI)*8192);
for (const stem of targets) {
  const [tx,tz]=stem.split('_').map(Number);
  if (stem!==tx+'_'+tz || !validTile(tx,tz)) throw Error('Invalid map tile '+stem);
  for (let x=east((tx-radius)*1000-margin);x<=east((tx+1+Number(radius))*1000+margin);x++)
    for (let y=south((tz-radius)*1000-margin);y<=south((tz+1+Number(radius))*1000+margin);y++)
      keys.set(tileKey(x,y),[x,y]);
}
if (!keys.size) for (const key of entries.keys()) keys.set(key,key.split('_').slice(1).map(Number));
if (new Set([...keys.keys(),...entries.keys()]).size>65536) throw Error('Split into smaller packs');
const known=s=>typeof s==='string' && s.split(',').every(k=>/^(srtm|gmted|etopo1)\//.test(k.trim()));
const credits=[
  'OpenFreeMap https://openfreemap.org/ © OpenMapTiles https://openmaptiles.org/ Data from OpenStreetMap contributors https://www.openstreetmap.org/copyright (ODbL)',
  'Mapzen Terrain Tiles. SRTM and GMTED2010 courtesy of the U.S. Geological Survey. ETOPO1 from NOAA.',
  'https://registry.opendata.aws/terrain-tiles/',
  'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'
];
let next=0,added=0,total=0,done=0;
async function request(url) {
  for (let attempt=0;attempt<4;attempt++) {
    if (Date.now()<next) await delay(next-Date.now());
    next=Date.now()+325;
    let resp;
    try {
      resp=await fetch(url,{signal:AbortSignal.timeout(30000),redirect:'error'});
    } catch(e) { if (attempt===3) throw e; }
    if (resp && ![429,500,502,503,504].includes(resp.status)) return resp;
    const seconds=Number(resp?.headers.get('retry-after'));
    if (seconds>60) throw Error('Map provider busy. Retry later.');
    next=Date.now()+Math.max(seconds*1000||0,2000*2**attempt);
  }
  throw Error('Source unavailable. Resume later.');
}
async function body(response,max) {
  if (Number(response.headers.get('content-length'))>max) throw Error('Oversized map response');
  const parts=[];
  let count=0;
  for await (const chunk of response.body) {
    if ((count+=chunk.length)>max) throw Error('Oversized map response');
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}
const marker=join(folder,'Source.json');
let template=old?.index.template;
if (!template && existsSync(marker)) template=JSON.parse(readFileSync(marker)).template;
if (!template && download) {
  const res=await request(catalogue);
  if (!res.ok) throw Error('Map catalogue unavailable');
  template=JSON.parse(await body(res,128*1024)).tiles.find(validTemplate);
  if (template) publish(marker,JSON.stringify({template}));
}
if (!validTemplate(template)) throw Error('Review map template');
function checked(bytes,vector) {
  if (!vector) imageData(bytes);
  else {
    if (!bytes.length || bytes.length>mapLimit || bytes[0]!==26) throw Error('Expected an uncompressed MVT');
    const read=decodeMVT(bytes);
    for (const layer of ['transportation','building','water']) read(layer);
  }
  total+=bytes.length;
  return digest(bytes);
}
async function prepare(x,y,vector) {
  const key=tileKey(x,y),filename=key+(vector?'.pbf':'.png'),file=join(folder,filename);
  const url=vector?mapAddress(template,x,y):elevation+'14/'+x+'/'+y+'.png',limit=vector?mapLimit:imageLimit;
  const meta=file+'.json',expected=entries.get(key)?.[+vector];
  if (existsSync(meta)) {
    const stat=lstatSync(meta);
    if (!stat.isFile() || stat.size>8192) throw Error('Invalid tile metadata');
    const note=JSON.parse(readFileSync(meta));
    if (note.url!==url || !note.accessed || expected!==undefined && expected!==note.sha256)
      throw Error('Changed tile source '+filename);
    if (note.sha256===null && (note.status===204 || note.status===404)) return null;
    const item=lstatSync(file);
    if (!item.isFile() || item.size>limit || !vector && !known(note.sources)) throw Error('Invalid input '+filename);
    const hash=checked(readFileSync(file),vector);
    if (hash!==note.sha256) throw Error('Changed map tile '+filename);
    return hash;
  }
  if (!download || expected!==undefined) throw Error('No source record '+filename);
  const response=await request(url);
  const {status}=response,accessed=new Date().toISOString();
  let sha256=null,sources;
  if (status===200) {
    const data=await body(response,limit);
    if (!vector) {
      sources=response.headers.get('x-amz-meta-x-imagery-sources');
      if (!known(sources)) throw Error('Review elevation attribution '+sources);
    }
    sha256=checked(data,vector);
    publish(file,data);
  } else if (status!==204 && status!==404) throw Error('Map source HTTP '+status+' '+url);
  publish(meta,JSON.stringify({url,accessed,status,sources,sha256}));
  added++;
  return sha256;
}
console.log(pack,template,'tiles',keys.size);
for (const [key,[x,y]] of keys) {
  entries.set(key,[await prepare(x,y,false),await prepare(x,y,true)]);
  if (++done%25===0) console.log(done,'of',keys.size,'files added',added);
}
if (download) {
  const tiles=Array.from(entries,([k,v])=>[...k.split('_').slice(1).map(Number),...v]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  publish(join(folder,'CREDITS.txt'),credits.join('\n')+'\n');
  publish(dest,JSON.stringify({schema:1,catalogue,elevation,template,credits,tiles})+'\n');
}
console.log('PC map',entries.size,'pairs, verified',done,'added',added,'bytes verified',total);
