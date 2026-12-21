// Outdoor landmarks are loaded by the original northern provider after
// its terrain, independently of the Seoul GLB catalogue. Run this only in
// an isolated region worker. The data loader records exactly the files
// selected for this tile, including a missing optional close-up.
import * as THREE from 'three';
import { inflateRawSync } from 'node:zlib';
import { decoder, landmarkContacts } from '../../../public/app-ext/pyongyang.js';
import { unpackDetail } from '../../../public/app-ext/north-world.js';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { readFileSync,existsSync } from './build-inputs.mjs';

const root=new URL('../../../public/north/',import.meta.url);
const siteKey=v=>typeof v==='string' && /^[a-z0-9_-]{1,80}$/i.test(v);
const detailKey=v=>typeof v==='string' && /^[a-f0-9]{16}$/.test(v);
function inflate(url) {
  const b=inflateRawSync(readFileSync(url),{maxOutputLength:64*1024*1024});
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}

export function openLandmarks(sites) {
  const tiles=new Map(),groups=new Map();
  for (const p of sites) {
    if (![p.x,p.z,p.y,p.angle].every(Number.isFinite) || !siteKey(p.key)) throw Error('Invalid landmark');
    const pack=p.pack || ((p.city||'평양')==='평양'?'models':'cities');
    if (!siteKey(pack)) throw Error('Invalid district');
    const tile=Math.floor(p.x/size)+'_'+Math.floor(p.z/size);
    if (!tiles.has(tile)) tiles.set(tile,[]);
    tiles.get(tile).push({p,pack});
  }
  function load(pack) {
    if (!groups.has(pack)) {
      if (groups.size>=8) groups.delete(groups.keys().next().value);
      groups.set(pack,decoder(THREE,inflate(new URL(pack+'.bin',root))));
    }
    return groups.get(pack);
  }
  function* buildings(tx,tz,close=true) {
    for (const {p,pack} of tiles.get(tx+'_'+tz)??[]) {
      const {directory,geo}=load(pack);
      const source=directory.get(p.key);
      if (!source) throw Error('Missing district building '+p.key);
      const extra=source.detail;
      let detail;
      if (close && extra) {
        if (!detailKey(extra.hash)) throw Error('Invalid detail identifier');
        const url=new URL('detail/'+extra.hash+'.bin',root);
        if (existsSync(url)) {
          const bytes=new Uint8Array(inflate(url));
          if (bytes.length!==extra.count*13) throw Error('Unexpected district geometry');
          detail=new DataView(unpackDetail(bytes).buffer);
        }
      }
      // Older districts may have their near mesh in the district itself.
      // A missing optional stream uses the same silhouette as the game.
      const level=close && (!extra || detail)?'near':'far';
      const range=detail?[0,extra.count]:source[level];
      const shine=detail?extra.shine:source[level+'Shine'];
      if (!range || !(range[1]>0) || range[1]%3) throw Error('Invalid district mesh');
      const geometry=geo(range,shine,detail);
      // Apply rotation in the authored frame and subtract the tile origin
      // in double precision before any Float32 storage. At 400 km even a
      // small balcony handrail can disappear in a global float position.
      geometry.rotateY(-p.angle*Math.PI/180);
      geometry.translate(p.x-tx*size,p.y,p.z-tz*size);
      const {position,normal,color,uv}=geometry.attributes;
      const part={pos:position.array,norm:normal.array,col:color.array,uv:uv.array,
        idx:Uint32Array.from({length:position.count},(_,i)=>i)};
      yield {key:p.key,part,pack,level,estimated:!!p.estimated,shine:shine??null,
        finish:p.finish??null};
    }
  }
  // A headless visit uses the same tile owners as the DEM. Register
  // contacts from the base directory only, even for a detailed close-up.
  function contacts(collider,north) {
    const active=new Map();
    return (wanted=new Set())=>{
      for (const [tile,boxes] of active) if (!wanted.has(tile)) {
        collider.removeExtra(boxes);
        north.releaseTreads(boxes);
        active.delete(tile);
      }
      for (const tile of wanted) {
        const rows=tiles.get(tile.replace(',','_'));
        if (!rows || active.has(tile)) continue;
        const boxes=[];
        const tread=(b,rise)=>north.registerTread(b,boxes,rise);
        try {
          for (const {p,pack} of rows) {
            const spec=load(pack).directory.get(p.key);
            if (!spec) throw Error('Missing district building '+p.key);
            boxes.push(...landmarkContacts(p,spec,tread));
          }
          collider.addExtra(boxes);
          active.set(tile,boxes);
        } catch (error) {
          north.releaseTreads(boxes);
          throw error;
        }
      }
    };
  }
  return {buildings,contacts};
}
