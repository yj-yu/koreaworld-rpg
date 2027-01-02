// Same Terrarium zoom, pixel centres and height conversion as the game's
// far-hills and Korea streamer. The renderer only reads local files.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { fillPits } from '../../../src/korea-stream.js';
import { decodeDemPatches,patchHeight } from '../../../src/dem-patches.js';
import { LC,LN,readLand } from '../../../public/nature/sea.js';
import { existsSync,observe,readFileSync } from './build-inputs.mjs';

export const terrainFolder=fileURLToPath(new URL('../../../out/pc-sync/terrain/',import.meta.url));
export const terrainFile=(folder,x,y)=>join(folder,'10_'+x+'_'+y+'.png');
const pixels=256*2**10;
const east=(o,x)=>(o.lon+x/o.kx+180)/360*pixels-.5;
const south=(o,z)=>(1-Math.asinh(Math.tan((o.lat-z/o.kz)*Math.PI/180))/Math.PI)*.5*pixels-.5;

export function terrainKeys(origin,tx,tz,radius) {
  const keys=[];
  // One neighbouring cell for normal gradients, plus the interpolation
  // footprint across the source tile boundary.
  const x0=Math.floor(east(origin,(tx-radius)*1000-100)/256);
  const x1=Math.floor((east(origin,(tx+radius+1)*1000+100)+1)/256);
  const y0=Math.floor(south(origin,(tz-radius)*1000-100)/256);
  const y1=Math.floor((south(origin,(tz+radius+1)*1000+100)+1)/256);
  for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) keys.push([x,y]);
  return keys;
}

export function terrainSamples(bytes) {
  if (bytes.length<33 || bytes.length>1024*1024 || bytes.readUInt32BE(16)!==256 ||
      bytes.readUInt32BE(20)!==256) throw Error('Invalid Terrarium extent');
  const {data}=PNG.sync.read(bytes,{checkCRC:true});
  const out=new Int16Array(256**2);
  for (let i=0,p=0;i<out.length;i++,p+=4) {
    const h=data[p]*256+data[p+1]+data[p+2]/256-32768;
    out[i]=Math.max(-500,Math.min(32700,Math.round(h*10)));
  }
  fillPits(out);
  return out;
}

const smooth=t=>t*t*(3-2*t);
// Recheck each requested source once per kilometre, including absences.
// A newly installed, repaired or removed PNG is picked up on a revisit.
// No file work in the per-vertex loop after that first lookup.
export function elevationReader(origin,folder=terrainFolder) {
  const cache=new Map();
  let turn=0;
  function source(x,y) {
    const key=1024*y+x,prev=cache.get(key);
    if (prev?.turn===turn) return prev.data;
    const path=terrainFile(folder,x,y);
    observe(path);
    const stat=lstatSync(path,{bigint:true,throwIfNoEntry:false});
    const stamp=stat?.isFile() ? [stat.ino,stat.size,stat.mtimeNs].join('_') : null;
    const row={turn,stamp,data:null};
    if (prev && stamp===prev.stamp) row.data=prev.data;
    else if (stamp && stat.size<=1024*1024) {
      try {row.data=terrainSamples(readFileSync(path));}
      catch (e) {
        // Optional local files can arrive during play. Keep the original
        // overview on a missing or invalid tile. The offline CLI checks CRCs.
        if (e.code && e.code!=='ENOENT' && !e.code.startsWith('Z_')) throw e;
      }
    }
    cache.delete(key);
    if (cache.size>=12) cache.delete(cache.keys().next().value);
    cache.set(key,row);
    return row.data;
  }
  function height(x,z,base,weight=1) {
    if (weight<=0) return base;
    const u=east(origin,x),v=south(origin,z),gx=Math.floor(u/256),gy=Math.floor(v/256);
    const tile=source(gx,gy);
    if (!tile) return base;
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=i&255,q=j&255;
    // Blend into the normal overview within four samples of any missing
    // neighbour. Never interpret a missing corner as a sea-level sample.
    const dx=u-gx*256,dz=v-gy*256,fx=dx<4?-1:dx>251?1:0,fz=dz<4?-1:dz>251?1:0;
    const ax=fx<0?dx:255-dx,az=fz<0?dz:255-dz;
    let edge=4;
    if (fx && !source(gx+fx,gy)) edge=Math.min(edge,ax);
    if (fz && !source(gx,gy+fz)) edge=Math.min(edge,az);
    if (fx && fz && !source(gx+fx,gy+fz)) edge=Math.min(edge,Math.max(ax,az));
    if (edge<=0) return base;
    const row=q*256+p,north=tile[row],eastTile=p===255?source(gx+1,gy):tile;
    const southTile=q===255?source(gx,gy+1):tile;
    const diagonal=p===255 && q===255?source(gx+1,gy+1):p===255?eastTile:southTile;
    const se=((q+1)&255)*256,ne=(p+1)&255;
    const h=((north*(1-a)+eastTile[q*256+ne]*a)*(1-b)+
      (southTile[se+p]*(1-a)+diagonal[se+ne]*a)*b)*.1;
    return base+(h-base)*weight*smooth(edge/4);
  }
  return {begin(){turn++;},height};
}

// Reuse the game's 40 m ESA WorldCover cells and connected-sea bit. The
// two-kilometre national cover would otherwise paint a uniform hillside
// across a coastal town or turn a peninsula into open water.
function landReader(korea) {
  const listed=new Set(),cache=new Map(),pairs=korea.atlas?.lcTiles??[],cells=LC/LN;
  for (let i=0;i<pairs.length;i+=2) listed.add(pairs[i]*4096+pairs[i+1]);
  return (x,z)=>{
    const gx=Math.floor(x/LC),gz=Math.floor(z/LC),key=gx*4096+gz;
    if (!listed.has(key)) return;
    if (!cache.has(key)) {
      if (cache.size>=12) cache.delete(cache.keys().next().value);
      const file=new URL('../../../public/korea/lc_'+gx+'_'+gz+'.bin',import.meta.url);
      const size=8+LN*LN;
      const raw=existsSync(file) ? inflateRawSync(readFileSync(file),{maxOutputLength:size+LN*LN/8}) : null;
      if (raw && !([size,size+LN*LN/8].includes(raw.length) && raw.toString('ascii',0,4)==='SKLC' &&
          raw.readUInt16LE(4)===LN && raw.readUInt16LE(6)===cells)) throw Error('Invalid ground map');
      cache.set(key,raw && {raw,water:readLand(raw)});
    }
    const tile=cache.get(key);
    if (!tile) return;
    const k=Math.floor((z-gz*LC)/cells)*LN+Math.floor((x-gx*LC)/cells);
    return {kind:tile.raw[8+k],water:tile.water[k]};
  };
}

export function horizonRelief(origin,korea,folder) {
  const sampled=elevationReader(origin,folder),land=landReader(korea);
  const file=new URL('../../../public/data/dem-patches.bin',import.meta.url);
  const patches=existsSync(file) ? decodeDemPatches(Uint8Array.from(readFileSync(file)).buffer) : [];
  let local=[];
  function begin(x,z) {
    sampled.begin();
    local=patches.filter(p=>p.x1>=x-200 && p.x0<=x+1200 && p.z1>=z-200 && p.z0<=z+1200);
  }
  function water(x,z) {
    return land(x,z)?.water ?? (korea.macroCoverAt(x,z)===3?1:-1);
  }
  function point(x,z,weight) {
    const cover=land(x,z),coarse=korea.macroCoverAt(x,z);
    if (cover?.water===1 || (!cover && coarse===3)) return [0,3];
    const patch=local.length && patchHeight(local,x,z);
    let h=sampled.height(x,z,korea.macroHeightAt(x,z),weight);
    if (patch) h+=patch[1]*(patch[0]-h);
    const kind=cover?.kind<13 ? cover.kind : cover?.kind===13 ? 3 : coarse;
    return [Math.max(0,h-3.2),kind];
  }
  return {begin,water,point};
}
