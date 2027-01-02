// KSG2 is optional and local to the same ground tile as KWR1. Retain the
// game's fitted lettering, boards, projecting signs and lamp housings as
// one unit. The Unreal client handles visibility, lighting and materials.
import { crc32,deflateSync } from 'node:zlib';
import { Color,DataUtils } from 'three';
import { bakeGlyphSign,countSignVerts } from '../../../src/signs.js';
import { disposeSignAtlas,getSignAtlas,GLYPH_CELL } from '../../../src/sign-glyphs.js';

const width=4096,cell=64,columns=width/cell;
const boardBytes=16,quadBytes=44;
const winding=[0,1,2,0,2,3],corners=[0,3,2,3,2,1,0,1];

// Let the original atlas assign every slot. Its node fallback creates the
// white patch and a map but has no canvas. Supply measured advances and R8
// ink once per new slot, including unbroken four-cell word strips.
export function lettering(book,strict) {
  const atlas=getSignAtlas(),adv=[],absent=new Set();
  const {glyph,word,adv:advance}=atlas;
  let complete=true;
  function fill(slot,label,span) {
    const entry=book.get(label);
    if (!entry) {
      if (strict) throw Error('Missing shop glyph '+JSON.stringify(label));
      absent.add(slot);
      return;
    }
    const {width:w,size,pixels}=entry,stride=cell*span;
    if (pixels.length!==stride*cell || !!size!==(span===4)) throw Error('Invalid shop glyph');
    const {data}=atlas.texture.image;
    const start=(Math.floor(slot/columns)*width+slot%columns)*cell;
    for (let y=0;y<cell;y++) data.set(pixels.subarray(y*stride,(y+1)*stride),start+y*width);
    adv[slot]=w;
    return entry;
  }
  return Object.assign(Object.create(atlas),{
    begin(){complete=true;},
    complete:()=>complete,
    glyph(label) {
      const before=atlas.count,s=glyph(label);
      if (s>=before) fill(s,label,1);
      if (!s || absent.has(s)) complete=false;
      return s;
    },
    adv:s=>adv[s]??advance(s),
    word(text) {
      const before=atlas.count,e=word(text);
      if (e && e[0]>=before) {
        const word=fill(e[0],'w:'+text,4);
        if (word) {e[1]=word.width;e[2]=word.size;}
      }
      if (!e || absent.has(e[0])) complete=false;
      return e;
    },
  });
}

// Positions stay double precision until the tile origin is removed. At
// Jeju, rounding a world position to float first can bury a raised letter.
function mesh(tx,tz,B,ends,atlas) {
  const height=Math.ceil(Math.min(atlas.count,columns*columns)/columns)*cell;
  const quads=B.v/4;
  const data=Buffer.alloc(ends.length*boardBytes+quads*quadBytes+width*height);
  const mm=(v,k)=>1000*(k===0?tz*1000-B.pos[v*3+2]:k===1?B.pos[v*3]-tx*1000:B.pos[v*3+1]);
  let offset=0,begin=0;
  const centre=[0,0,0];
  for (const end of ends) {
    for (let k=0;k<3;k++) {
      let low=Infinity,high=-Infinity;
      for (let v=begin;v<end;v++) {
        const x=mm(v,k);
        low=Math.min(low,x);high=Math.max(high,x);
      }
      centre[k]=Math.round((low+high)*.5);
      if (!Number.isSafeInteger(centre[k])) throw Error('Invalid shop sign centre');
      offset=data.writeInt32LE(centre[k],offset);
    }
    offset=data.writeUInt32LE((end-begin)/4,offset);
    for (let i=begin;i<end;i+=4) {
      // Implicit triangles and the four shared attributes are lossless
      // only while the source still emits a flat UV rectangle per quad.
      for (let j=0;j<6;j++) if (B.idx[i*1.5+j]!==i+winding[j]) throw Error('Changed shop faces');
      for (let j=0;j<4;j++) for (let k=0;k<3;k++)
        offset=data.writeInt16LE(Math.round(mm(i+j,k)-centre[k]),offset);
      const n=i*4,t=i*2;
      for (let j=4;j<16;j++) if (B.norm[n+j]!==B.norm[n+j%4] || B.half[n+j]!==B.half[n+j%4])
        throw Error('Changed shop surface');
      offset=data.writeInt8(-B.norm[n+2],offset);
      offset=data.writeInt8(B.norm[n],offset);
      offset=data.writeInt8(B.norm[n+1],offset);
      offset=data.writeInt8(B.norm[n+3],offset);
      const rect=[B.uv[t],B.uv[t+5],B.uv[t+2],B.uv[t+1]];
      for (let j=0;j<8;j++) if (B.uv[t+j]!==rect[corners[j]]) throw Error('Changed shop UVs');
      for (const u of rect) offset=data.writeUInt16LE(u,offset);
      for (let k=0;k<4;k++) offset=data.writeUInt16LE(B.half[n+k],offset);
    }
    begin=end;
  }
  const image=atlas.texture.image;
  if (image.width!==width || image.height<height || offset+width*height!==data.length)
    throw Error('Changed shop atlas');
  data.set(image.data.subarray(0,width*height),offset);
  const head=Buffer.alloc(32);
  head.write('KSG2');
  head.writeInt32LE(tx,4);head.writeInt32LE(tz,8);
  head.writeUInt32LE(ends.length,12);head.writeUInt32LE(quads,16);
  head.writeUInt32LE(height,20);head.writeUInt32LE(data.length,24);
  head.writeUInt32LE(crc32(data),28);
  // Even a lone shop may fit the Node buffer pool. Its worker transfer
  // must own the complete ArrayBuffer, including for those small tiles.
  const compressed=deflateSync(data,{level:3}),file=Buffer.alloc(head.length+compressed.length);
  head.copy(file);compressed.copy(file,head.length);
  return file;
}

function nameplate(B,atlas,{text,x,y,z,yaw,w,h}) {
  if(typeof text!=='string' || !text || ![x,y,z,yaw,w,h].every(Number.isFinite) ||
     w<=0 || w>60 || h<=0 || h>60) throw Error('Invalid local nameplate');
  atlas.begin();
  const word=atlas.word('site:'+text);
  if(!word || !atlas.complete()) return false;
  const [u,v]=atlas.uv(word[0],[]);
  const nx=Math.sin(yaw),nz=Math.cos(yaw),white=DataUtils.toHalfFloat(1);
  const glow=DataUtils.toHalfFloat(.85);
  const unit=t=>Math.min(65535,Math.round(t*65535));
  for(let j=0;j<4;j++) {
    const left=j===0 || j===3,off=(left?-.5:.5)*w,k=B.v+j;
    B.pos.set([x+off*nz,y+(j<2?-.5:.5)*h,z-off*nx],k*3);
    B.norm.set([Math.round(nx*127),0,Math.round(nz*127),0],k*4);
    B.uv.set([unit(u+(left?0:4*cell/width)),unit(v+(j<2?cell/width:0))],k*2);
    B.half.set([white,white,white,glow],k*4);
  }
  for(const j of winding) B.idx[B.i++]=B.v+j;
  B.v+=4;
  return true;
}

// The same fall-back lettering as floor-signs.js for a trade without
// a separate light box. The PC shop material already draws its metal
// fascia, so mount directly on its physical surface, not out in the air.
const inks=['#171310','#f3ead6'].map((c,i)=>[...new Color(c).toArray(),i?1.5:.5].map(DataUtils.toHalfFloat));
function vinyl(B,page,{x,z,nx,nz,word,w,h,y,dark,inset}) {
  const slots=Array.from(word,c=>page.glyph(c));
  if(!page.complete())return;
  const advance=slots.reduce((n,s)=>n+page.adv(s),0);
  if(!(advance>0))return;
  // A cropped fascia must contain the whole first and last glyph quads.
  // The original pen advance can be shorter than the stamp at either end.
  const spanWidth=inset ? advance+Math.max(0,1/.78-Math.min(page.adv(slots[0]),page.adv(slots.at(-1)))) : advance;
  const squash=Math.max(.7,Math.min(1,w/(spanWidth*h)));
  const size=Math.min(h,w/(spanWidth*squash)),side=size/.78;
  const ink=inks[+dark],uv=[],d=.012;
  let pen=-.5*advance*size*squash;
  for(let j=0;j<slots.length;j++) {
    const s=slots[j],span=page.adv(s)*size*squash,m=pen+span*.5;
    pen+=span;
    if(!s || word[j]===' ') continue;
    page.uv(s,uv);
    for(let k=0;k<4;k++) {
      const i=B.v+k,right=k===1 || k===2,off=m+(right?.5:-.5)*side*squash;
      B.pos[3*i]=x+nx*d+nz*off;
      B.pos[3*i+1]=y+(k<2?-.5:.5)*side;
      B.pos[3*i+2]=z+nz*d-nx*off;
      B.norm[i*4]=Math.round(nx*127);
      B.norm[i*4+1]=0;
      B.norm[i*4+2]=Math.round(nz*127);
      B.norm[i*4+3]=0;
      B.uv[i*2]=Math.round(uv[right?2:0]*65535);
      B.uv[i*2+1]=Math.round(uv[k<2?3:1]*65535);
      B.half.set(ink,i*4);
    }
    for(const index of winding)B.idx[B.i++]=B.v+index;
    B.v+=4;
  }
}

// Trade boards use the original floor-sign maker's secondary atlas entry
// point. It emits floats, so do the calculation in local metres before
// packing. A distant world origin can otherwise lose the letter depth.
function appendTrades(B,ends,trades,atlas,tx,tz) {
  const page=getSignAtlas(),old={glyph:page.glyph,adv:page.adv,word:page.word};
  // All calls below are synchronous in one tile worker. Only this page
  // sees the measured glyph advances and pixels from the offline book.
  Object.assign(page,{glyph:atlas.glyph,adv:atlas.adv,word:atlas.word});
  try {
    let reserve=trades.reduce((n,t)=>n+4*t.word.length,0);
    for(const trade of trades) {
      const {word,x,z,nx,nz,depth,free,y,seed,box,w,h}=trade;
      if(ends.length>=20000 || B.v>=B.pos.length/3 || page.count>=columns*columns-8) break;
      const e=x-tx*1000,s=z-tz*1000;
      if(![e,s,nx,nz,depth,free,y,w,h].every(Number.isFinite) || free<1.5 || free>24 ||
        Math.abs(nx*nx+nz*nz-1)>.001 || !word || word.length>16 || !(w>0&&w<=free&&h>0&&h<=1) ||
        typeof trade.dark!=='boolean') throw Error('Invalid trade face');
      atlas.begin();
      const simple=()=>{
        if(B.v+4*word.length>B.pos.length/3)return;
        const start=B.v;
        vinyl(B,atlas,trade);
        if(B.v!==start) ends.push(B.v);
      };
      // Keep a mix of printed and modelled trades across the whole
      // kilometre, including in the densest parts of the last chunk.
      reserve-=4*word.length;
      if(trade.inset || (seed>>>12)%4!==0) {simple(); continue;}
      const m=globalThis.__signBake(word,e,s,nx,nz,depth,free,y,seed,box,false);
      if(!m.v || !atlas.complete()) {atlas.begin();simple();continue;}
      if(m.v%4 || m.i!==m.v*1.5 || m.v>8192) throw Error('Unsupported trade mesh');
      if((m.v+B.v+reserve)*3>B.pos.length) {simple();continue;}
      const start=B.v;
      for(let j=0;j<m.v;j++) {
        const p=3*(start+j),c=4*(start+j);
        B.pos[p]=tx*1000+m.pos[j*3];
        B.pos[p+1]=m.pos[j*3+1];
        B.pos[p+2]=tz*1000+m.pos[j*3+2];
        for(let k=0;k<3;k++) B.half[c+k]=DataUtils.toHalfFloat(m.col[j*3+k]);
        B.half[c+3]=DataUtils.toHalfFloat(m.em[j]);
      }
      B.norm.set(m.norm.subarray(0,m.v*4),start*4);
      B.uv.set(m.uv.subarray(0,m.v*2),start*2);
      for(let k=0;k<m.i;k++) B.idx[B.i+k]=m.idx[k]+start;
      B.v+=m.v;
      B.i+=m.i;
      ends.push(B.v);
    }
  } finally {Object.assign(page,old);}
}

export function shopSigns(tx,tz,items,book,strict=false,labels=[],trades=[]) {
  if (!book || (!items.length && !labels.length && !trades.length)) return null;
  if (GLYPH_CELL!==cell || items.length+labels.length>20000) throw Error('Incompatible shop signs');
  const [vertices,indices]=countSignVerts(items);
  const nv=vertices+4*labels.length,ni=indices+6*labels.length;
  if (nv%4 || ni!==nv*1.5 || nv>2000000) throw Error('Incompatible shop geometry');
  const extra=trades.length?Math.min(trades.length*14+128,100000,500000-nv/4):0;
  const cap=nv+4*extra;
  const B={v:0,i:0,pos:new Float64Array(cap*3),norm:new Int8Array(cap*4),uv:new Uint16Array(cap*2),
    half:new Uint16Array(cap*4),idx:new Uint32Array(ni+6*extra)};
  // A fresh tile always has the same order, including the original limit
  // on extra faces. Never share a previous district's texture or slot IDs.
  disposeSignAtlas();
  try {
    const atlas=lettering(book,strict),ends=[];
    for (const item of items) {
      const {v,i}=B;
      atlas.begin();
      bakeGlyphSign(B,item,atlas);
      if (B.v>nv || B.i>ni || B.v%4 || B.i!==B.v*1.5) throw Error('Shop sign overflow');
      if (B.v===v || !atlas.complete()) {
        if (strict) throw Error('Incomplete shop sign');
        // One unsupported character must not produce a misleading name.
        B.v=v;B.i=i;
      } else ends.push(B.v);
    }
    for(const label of labels) {
      if(nameplate(B,atlas,label)) ends.push(B.v);
      else if(strict) throw Error('Incomplete local nameplate');
    }
    if(trades.length) appendTrades(B,ends,trades,atlas,tx,tz);
    return ends.length?mesh(tx,tz,B,ends,atlas):null;
  } finally {disposeSignAtlas();}
}
