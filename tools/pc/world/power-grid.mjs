// Resolve only the original 16 km pages that can contribute a tower or
// wire. A page stores a span at its first tower, with a copy of the other
// endpoint where necessary. There is no national walk over tower data.
import {TILE,EDGE,nameOf,read} from '../../../public/props-ext/power-tiles.js';
import {TERRAIN_TILE_SIZE as size} from '../../../src/chunk-format.js';
import {existsSync,readFileSync} from './build-inputs.mjs';
import {validTile,northernTile} from './terrain.mjs';

const root=new URL('../../../public/data/',import.meta.url);
const pages=new Map();
let index;
function available() {
  if (!index) {
    const file=new URL('power-grid.json',root);
    const {tiles}=existsSync(file)?JSON.parse(readFileSync(file)):{tiles:[]};
    index=new Set();
    for(let i=0;i<tiles.length;i+=2) index.add(tiles[i]+'_'+tiles[i+1]);
  }
  return index;
}

// Endpoints shared with another tile have zero area. A segment entirely
// on an edge belongs to the positive side, including on negative tiles.
export function powerInterval(tx,tz,a,b,pad=0) {
  let lo=0,hi=1;
  for(const [x,y,left] of [[a[0],b[0],tx*size],[a[2],b[2],tz*size]]) {
    const right=left+size+pad,d=y-x;
    if(!d) {
      if(x<left-pad || x>=right) return;
    } else {
      const p=(left-pad-x)/d,q=(right-x)/d;
      lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));
      if(hi-lo<1e-10) return;
    }
  }
  return [lo,hi];
}

function page(gx,gz) {
  const key=gx+'_'+gz;
  const saved=pages.get(key);
  if(saved) {
    pages.delete(key);pages.set(key,saved);
    return saved;
  }
  if(!available().has(key)) return;
  const path=new URL('power/w_'+key+'.bin',root);
  if(!existsSync(path)) return;
  const bytes=readFileSync(path);
  const {t,s,own}=read(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),gx,gz);
  const rows=new Map(),names=t.map(nameOf);
  const row=(x,z)=>{
    const k=x+','+z;
    if(!rows.has(k)) rows.set(k,{towers:[],spans:[]});
    return rows.get(k);
  };
  for(let i=0;i<t.length;i++) {
    // The 0.32 m source step is exact in centimetres. Normalise the two
    // ways to decode a border tower before computing its heading and feet.
    const v=t[i];
    v[0]=Math.round(v[0]*100)/100;v[1]=Math.round(v[1]*100)/100;
    if(i<own) row(Math.floor(v[0]/size),Math.floor(v[1]/size)).towers.push([names[i],v]);
  }
  for(const [a,b] of s) {
    if(a>=own || b>=t.length || names[a]===names[b]) throw Error('Invalid power connection '+key);
    const A=t[a],B=t[b],u=[A[0],0,A[1]],v=[B[0],0,B[1]];
    // Half the tower height exceeds every original cross-arm reach.
    const pad=Math.max(A[2],B[2])*.5;
    const span={a:names[a],b:names[b],A,B};
    for(let x=Math.floor((Math.min(A[0],B[0])-pad)/size);x<=Math.floor((Math.max(A[0],B[0])+pad)/size);x++)
      for(let z=Math.floor((Math.min(A[1],B[1])-pad)/size);z<=Math.floor((Math.max(A[1],B[1])+pad)/size);z++)
        if(powerInterval(x,z,u,v,pad)) row(x,z).spans.push(span);
  }
  // A long live journey must not retain every prior regional index.
  if(pages.size>=9) pages.delete(pages.keys().next().value);
  pages.set(key,rows);
  return rows;
}

export function powerGrid(tx,tz) {
  const towers=new Map(),spans=[],pairs=new Set();
  if(!validTile(tx,tz) || northernTile(tx,tz)) return {towers,spans};
  // EDGE is 1.8 km, covering the bake's 1.3 km maximum and its arm tips.
  for(let gx=Math.floor((tx*size-EDGE)/TILE);gx<=Math.floor(((tx+1)*size+EDGE)/TILE);gx++)
    for(let gz=Math.floor((tz*size-EDGE)/TILE);gz<=Math.floor(((tz+1)*size+EDGE)/TILE);gz++) {
      const row=page(gx,gz)?.get(tx+','+tz);
      if(!row) continue;
      for(const [id,t] of row.towers) towers.set(id,t);
      for(const span of row.spans) {
        const {a,b}=span,key=a<b?a+'|'+b:b+'|'+a;
        if(!pairs.has(key)) { pairs.add(key);spans.push(span); }
      }
    }
  return {towers,spans};
}
