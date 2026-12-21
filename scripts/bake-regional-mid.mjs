// Intermediate scale. Reuse the game's SKRR and SKLC surveys without
// asking the browser to inflate dozens of 16 km road packs per frame.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';
import { groundPixels } from '../src/atlas-ground.js';
import { regionPack } from '../src/region-pack.js';

const root='public/data/regional/';
mkdirSync(root,{recursive:true});
const data=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const groups=new Set(), roads=new Set();
for(let i=0;i<data.lcTiles.length;i+=2)
  groups.add((data.lcTiles[i]>>2)+'_'+(data.lcTiles[i+1]>>2));
for(let i=0;i<data.rTiles.length;i+=2) roads.add(data.rTiles[i]+'_'+data.rTiles[i+1]);
const load=f=>inflateRawSync(readFileSync('public/korea/'+f+'.bin'));
const side=1600;
const palette=[[251,174,78],[250,202,108],[255,226,158],[255,252,241]];
function draw(pixels,mask,x,y,kind) {
  const a=Math.floor(x), b=Math.floor(y);
  const width=[1.45,1.2,1,.78][kind];
  for(let j=b-1;j<=b+1;j++) for(let i=a-1;i<=a+1;i++) {
    if(i<0 || j<0 || i>=side || j>=side) continue;
    const n=j*side+i;
    const alpha=Math.min(1,width-Math.sqrt((x-i)**2+(y-j)**2));
    if(alpha<=0 || mask[n]<kind) continue;
    mask[n]=kind;
    for(let c=0;c<3;c++) pixels[4*n+c]+=alpha*(palette[kind][c]-pixels[4*n+c]);
  }
}
for (const key of groups) {
  const [gx,gz]=key.split('_').map(Number);
  const pixels=Buffer.alloc(side*side*4), mask=Buffer.alloc(side*side,255);
  for(let i=0;i<data.lcTiles.length;i+=2) {
    const a=data.lcTiles[i], b=data.lcTiles[i+1];
    if((a>>2)!==gx || (b>>2)!==gz) continue;
    const land=groundPixels(load('lc_'+a+'_'+b));
    for(let j=0;j<400;j++) pixels.set(land.subarray(j*1600,j*1600+1600),4*((b&3)*400*side+(a&3)*400+j*side));
  }
  for(let a=0;a<4;a++) for(let b=0;b<4;b++) {
    const id=(gx*4+a)+'_'+(gz*4+b);
    if(!roads.has(id)) continue;
    const {dv,u8}=regionPack(Uint8Array.from(load('r_'+id)).buffer,false);
    for(let slot=0;slot<1024;slot++) {
      let o=dv.getUint32(4+slot*4,true);
      if(o===dv.getUint32(8+slot*4,true)) continue;
      const x=a*400+(slot%32+.5)*12.5,z=b*400+((slot>>5)+.5)*12.5;
      const n=dv.getUint16(o,true);o+=2;
      for(let k=0;k<n;k++) {
        const kind=u8[o], len=dv.getUint16(o+4,true);o+=6;
        if(kind>3) { o+=len*4; continue; }
        let sx,sy;
        for(let j=0;j<len;j++,o+=4) {
          const ex=x+dv.getInt16(o,true)/400,ey=z+dv.getInt16(o+2,true)/400;
          if(j) {
            const steps=Math.ceil(Math.hypot(ex-sx,ey-sy)*1.5);
            for(let p=0;p<steps;p++) draw(pixels,mask,sx+(ex-sx)*p/steps,sy+(ey-sy)*p/steps,kind);
          }
          sx=ex;sy=ey;
        }
      }
    }
  }
  await sharp(pixels,{raw:{width:side,height:side,channels:4}})
    .resize(1200).webp({quality:85,effort:2}).toFile(root+key+'.webp');
}
writeFileSync(root+'index.json',JSON.stringify([...groups]));
console.log(groups.size+' intermediate tiles');
