// Input to the original Korea streamer only. Rendering, movement and
// collisions must all use the same selected survey. No network access
// here. The optional preparation command publishes the index last.
import { createHash } from 'node:crypto';
import { lstatSync,realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join,resolve } from 'node:path';
import { PNG } from 'pngjs';
import { readFileSync } from './build-inputs.mjs';

export const mapRoot=fileURLToPath(new URL('../../../out/pc-sync/maps/',import.meta.url));
export const catalogue='https://tiles.openfreemap.org/planet';
export const elevation='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
export const digest=data=>createHash('sha256').update(data).digest('hex');
export const mapLimit=4*1024*1024;
export const imageLimit=1024*1024;
export const validTemplate=s=>typeof s==='string' &&
  /^https:\/\/tiles\.openfreemap\.org\/planet\/[a-zA-Z0-9_-]{1,56}\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(s);
export function mapFolder(pack,root=mapRoot) {
  if (typeof pack!=='string' || !/^[a-z][a-z0-9_-]{0,30}$/.test(pack)) throw Error('Invalid PC map pack name');
  return join(root,pack);
}
export function tileKey(x,y) {
  if (![x,y].every(v=>Number.isInteger(v) && v>=0 && v<16384)) throw Error('Invalid z14 coordinates');
  return '14_'+x+'_'+y;
}
export function mapAddress(template,x,y) {
  if (!validTemplate(template)) throw Error('Unknown map provider');
  tileKey(x,y);
  return template.replace('{z}',14).replace('{x}',x).replace('{y}',y);
}
function bounded(file,limit) {
  const stat=lstatSync(file);
  if (!stat.isFile() || stat.size>limit || resolve(realpathSync(file))!==resolve(file))
    throw Error('Invalid local map input '+file);
  return readFileSync(file);
}
export function imageData(bytes) {
  if (bytes.length<33 || bytes.length>imageLimit || bytes.readUInt32BE(16)!==256 ||
      bytes.readUInt32BE(20)!==256 || bytes[24]!==8 || ![2,6].includes(bytes[25]))
    throw Error('Expected a 256 px Terrarium tile');
  const png=PNG.sync.read(bytes,{checkCRC:true});
  if (png.data.length!==256*256*4) throw Error('Incomplete terrain image');
  return png.data;
}
export function mapIndex(folder) {
  const bytes=bounded(join(folder,'Index.json'),32*1024*1024);
  const index=JSON.parse(bytes);
  if (index.schema!==1 || index.catalogue!==catalogue || index.elevation!==elevation ||
      !validTemplate(index.template) || !Array.isArray(index.tiles) || !index.tiles.length || index.tiles.length>65536)
    throw Error('Invalid PC survey index');
  const hashes=new Map();
  for (const [x,y,dem,vector] of index.tiles) {
    const key=tileKey(x,y);
    if (hashes.has(key) || ![dem,vector].every(h=>h===null || typeof h==='string' && /^[0-9a-f]{64}$/.test(h)))
      throw Error('Invalid PC survey record');
    hashes.set(key,[dem,vector]);
  }
  return {index,hashes,identity:digest(bytes)};
}

export function selectedMap(pack=process.env.KOOP_MAP_PACK,root=mapRoot) {
  return pack ? mapIndex(mapFolder(pack,root)).identity : undefined;
}

// Like scripts/lib/korea-ground.mjs, expose only the small Canvas surface
// that getH16 needs. getH16 still decodes heights and runs the pit filter.
// Scope this adapter to the dedicated map process and restore its globals.
export function installSurvey(pack,local,root=mapRoot) {
  const folder=mapFolder(pack,root);
  const {index,hashes,identity}=mapIndex(folder);
  const prefix=index.template.split('{z}')[0];
  const stats={images:0,vectors:0,missing:0};
  const stored=new Map();
  function replace(k,value) {
    stored.set(k,Object.getOwnPropertyDescriptor(globalThis,k));
    Object.defineProperty(globalThis,k,{value,writable:true,configurable:true});
  }
  function restore() {
    for (const [k,previous] of stored) {
      if (previous) Object.defineProperty(globalThis,k,previous);
      else delete globalThis[k];
    }
    stored.clear();
  }
  // A missing catalogue entry is outside this survey, not an instruction
  // to fetch a newer tile. A missing indexed file must fail the whole bake.
  let problem;
  let lookup;
  const check=()=>{ if (problem) throw problem; };
  const original=globalThis.createImageBitmap,Canvas=globalThis.OffscreenCanvas;
  try {
    replace('OffscreenCanvas',class {
      constructor(width,height) {
        // A sign atlas, for example, asks for a 1024x64 drawing strip.
        // Leave its node fallback and measured glyph book in charge.
        if ((width!==256 || height!==256) && Canvas) return new Canvas(width,height);
        this.width=width;
        this.height=height;
      }
      getContext(kind) {
        if (kind!=='2d' || this.width!==256 || this.height!==256) return null;
        let data;
        return {clearRect(){ data=undefined; },drawImage(img){ data=img.data; },getImageData(){ return {data}; }};
      }
    });
    replace('createImageBitmap',async(blob,...args)=>{
      if (blob.type!=='image/png' && original) return original(blob,...args);
      try {
        return {width:256,height:256,data:imageData(Buffer.from(await blob.arrayBuffer()))};
      } catch(e) { problem=e; throw e; }
    });
    lookup=async(input,options)=>{
      const url=String(input);
      if (url===catalogue) return Response.json({tiles:[index.template],minzoom:0,maxzoom:14});
      const isMap=url.startsWith(prefix);
      if (!isMap && !url.startsWith(elevation)) return local(input,options);
      const parts=url.slice((isMap?prefix:elevation).length).match(/^14\/(\d{1,5})\/(\d{1,5})\.(png|pbf)$/);
      if (!parts || (parts[3]==='pbf')!==isMap) return new Response(null,{status:404});
      try {
        const key=tileKey(+parts[1],+parts[2]),row=hashes.get(key);
        if (!row) stats.missing++;
        const hash=row?.[+isMap];
        if (!hash) return new Response(null,{status:404});
        const name=key+(isMap?'.pbf':'.png');
        const bytes=bounded(join(folder,name),isMap?mapLimit:imageLimit);
        if (digest(bytes)!==hash) throw Error('Changed PC map input '+name);
        stats[isMap?'vectors':'images']++;
        return new Response(bytes,{headers:{'Content-Type':isMap?'application/x-protobuf':'image/png'}});
      } catch(e) { problem=e; throw e; }
    };
  } catch(e) { restore(); throw e; }
  return {restore,check,stats,lookup,template:index.template,identity};
}
