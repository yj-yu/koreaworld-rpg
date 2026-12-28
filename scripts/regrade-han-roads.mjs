// Reconcile the Han survey with the separately engineered A2 carriageway
// levels. Run on fresh survey outputs. Never change the original base DEM,
// class codes, survey controls or calibrated shoreline transition bands.
import {HAN_RIVER} from './lib/han-river.mjs';
import {setHanRiverData} from '../src/hanriver.js';
setHanRiverData(HAN_RIVER);
import {decodeSurfaceTile} from '../src/streamer.js';
import fs from 'node:fs';
import path from 'node:path';
import {decodeTerrainTile,decodeChunk,quadH,quadFlip} from '../src/chunk-decode.js';
const src='public/chunks', out=process.argv[2];
if(!out || path.resolve(src)===path.resolve(out))throw Error('Supply a separate output directory');
fs.mkdirSync(out,{recursive:true});
const {floor,max,min,round}=Math, masks=new Map(),tiles=[];
const json=name=>JSON.parse(fs.readFileSync('tests/han-bank-'+name+'.json'));
const id=(i,j)=>i*2048+j;
const names=fs.readdirSync(src);
for(const file of names.filter(x=>/^height_.*\.bin$/.test(x))){
  if(fs.statSync(src+'/'+file).size<=33091)continue;
  const b=fs.readFileSync(src+'/'+file),t=decodeTerrainTile(b,1);
  tiles.push({file,b,t});
  for(const key of t.fine.keys())masks.set(key,new Uint8Array(2500));
  // Include all HTM1 transition vertices outside a survey patch.
  for(let i=t.tx*20-1;i<=t.tx*20+20;i++)for(let j=t.tz*20-1;j<=t.tz*20+20;j++)
    if(!masks.has(id(i,j)))masks.set(id(i,j),new Uint8Array(2500));
}
const blocks=new Set(tiles.flatMap(({t})=>[...t.fine].filter(([,h])=>h.length>2601).map(([k])=>k)));
function paint(x,z,X,Z,r,fade,lock=false) {
  const dx=X-x,dz=Z-z,s=1/(dx*dx+dz*dz||1);
  const l=floor(min(x,X)-r-fade),u=max(x,X)+r+fade;
  const a=floor(min(z,Z)-r-fade),b=max(z,Z)+r+fade;
  for(let i=floor(l/50);i<=floor(u/50);i++)for(let j=floor(a/50);j<=floor(b/50);j++){
    const m=masks.get(id(i,j));if(!m)continue;
    const right=min(u,i*50+49),bottom=min(b,j*50+49);
    for(let v=max(a,j*50);v<=bottom;v++)for(let h=max(l,i*50);h<=right;h++){
      const k=(v-j*50)*50+h-i*50;
      if(!lock&&m[k]===255)continue;
      const t=max(0,min(1,((h-x)*dx+(v-z)*dz)*s));
      const d=Math.sqrt((h-x-t*dx)**2+(v-z-t*dz)**2);
      const f=max(0,min(1,(d-r)/fade)),q=round(255*f*f*(3-2*f));
      m[k]=lock?min(m[k],q):max(m[k],255-q);
    }
  }
}
for(const file of names.filter(x=>/^c_-?\d+_-?\d+\.bin$/.test(x))){
  const [,i,j]=file.split('.')[0].split('_').map(Number);
  if(!masks.has(id(i*10,j*10))&&!masks.has(id(i*10+9,j*10+9)))continue;
  for(const {pts:p,w,c,flags} of decodeChunk(fs.readFileSync(src+'/'+file),true).roads) {
    if(c>4||flags&1)continue;
    for(let i=2;i<p.length;i+=2)paint(p[i-2],p[i-1],p[i],p[i+1],w/2+2,16);
  }
}
console.log('Mapped ground road widths');
for(const [x,z] of [...json('anchors'),...json('extension')])paint(x,z,x,z,2,12,true);
for(const [i,j] of json('rim'))paint(i*50+25,j*50+25,i*50+25,j*50+25,52,15,true);
function weight(x,z){
  const i=floor(x/50),j=floor(z/50);
  return (masks.get(id(i,j))?.[(z-j*50)*50+x-i*50]||0)/255;
}
function level(t,x,z){
  const u=(x-t.x0)/10,v=(z-t.z0)/10,a=floor(u),b=floor(v);
  const {heights:h,n}=t,k=b*n+a;
  return quadH(h[k],h[k+1],h[k+n],h[k+n+1],u-a,v-b,quadFlip(h,t.cover,k,n));
}
let points=0,changed=0;
for(const {file,b,t} of tiles){
  let p=33091;
  const ranges=[];
  for(const tag of ['YDM1','HBM1']){
    if(b.toString('ascii',p,p+4)!==tag)continue;
    const count=b.readUInt16LE(p+4);p+=6;
    for(let n=0;n<count;n++){
      const i=b.readInt16LE(p),j=b.readInt16LE(p+2);
      ranges.push([i,j,p+4]);p+=tag==='HBM1'?5858:5206;
    }
  }
  const before=Buffer.from(b);
  if(b.toString('ascii',p,p+4)==='HTM1'){
    for(p+=6;p<b.length;p+=4){
      const k=b.readUInt16LE(p),x=t.x0+k%t.n*10,z=t.z0+floor(k/t.n)*10;
      const h=b.readInt16LE(p+2);
      b.writeInt16LE(round(h+(t.heights[k]*100-h)*weight(x,z)),p+2);
    }
  }
  const adjusted=decodeSurfaceTile(b);
  for(const [i,j,offset] of ranges){
    const h=t.fine.get(id(i,j));
    // YDM1 has its own metre-grade fit, including Mapo's measured south
    // approach. The 10 m street correction applies only to the HBM1 extension.
    if (h.length === 2601) continue;
    for(let k=0;k<2601;k++){
      const u=k%51,v=floor(k/51),x=i*50+u,z=j*50+v;
      // Shared vertices must use the same interpolation even across tiles.
      // At an outside corner any of four adjacent patches can be missing.
      const di=u===50?1:u===0?-1:0,dj=v===50?1:v===0?-1:0;
      const edge=(di||dj)&&(!blocks.has(id(i+di,j))||!blocks.has(id(i,j+dj))||!blocks.has(id(i+di,j+dj)));
      const f=weight(x,z),a=h[k];
      if(edge && (h.length>2601||blocks.has(id(i+di,j))||blocks.has(id(i,j+dj))))h[k]=round(level(adjusted,x,z)*100);
      else if(f)h[k]=round(a+(level(t,x,z)*100-a)*f);
      if(a!==h[k])points++;
      const d=h[k]-(k?h[u?k-1:k-51]:0);
      b[offset+k]=d&255;b[offset+2601+k]=d>>8;
    }
  }
  if(!b.equals(before)){fs.writeFileSync(path.join(out,file),b);changed++;}
}
console.log({points,changed});
