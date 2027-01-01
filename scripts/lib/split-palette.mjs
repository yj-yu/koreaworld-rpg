// Keep the warm brown midtones distinct from the blue shade on dark glass.
// Fit a palette to each half independently so that changing the lighting
// cannot recolour the daylight facade or vice versa. Offline only.
import assert from 'node:assert/strict';
import {crc32} from 'node:zlib';
import {zlibSync} from 'three/addons/libs/fflate.module.js';

function fit(rgb,width,height,start,palette,indices){
  const colors=new Map();
  const half=width/2;
  for(let y=0;y<height;y++)for(let x=start;x<start+half;x++){
    const i=(y*width+x)*3,key=rgb.readUIntBE(i,3);
    let swatch=colors.get(key);
    if(!swatch){
      swatch={rgb:[rgb[i],rgb[i+1],rgb[i+2]],n:0};
      colors.set(key,swatch);
    }
    swatch.n++;
  }
  // Split along the channel with the largest weighted squared error.
  // Keep small highlights such as lamps even on an otherwise dark sheet.
  function box(samples){
    const sum=[0,0,0],sq=[0,0,0];
    let weight=0;
    for(const {rgb,n} of samples){
      weight+=n;
      for(let c=0;c<3;c++){
        sum[c]+=n*rgb[c];
        sq[c]+=n*rgb[c]**2;
      }
    }
    const mean=sum.map(v=>v/weight);
    const err=sq.map((v,c)=>v-sum[c]*mean[c]);
    const score=Math.max(...err);
    return {samples,mean,score,axis:err.indexOf(score)};
  }
  const boxes=[box([...colors.values()])];
  while(boxes.length<128){
    const b=boxes.reduce((a,b)=>b.score>a.score?b:a);
    if(b.score<1e-6)break;
    const l=[],r=[];
    for(const s of b.samples)(s.rgb[b.axis]<b.mean[b.axis]?l:r).push(s);
    boxes.splice(boxes.indexOf(b),1,box(l),box(r));
  }
  for(const {samples,mean} of boxes){
    for(const s of samples)s.index=palette.length/3;
    palette.push(...mean.map(Math.round));
  }
  for(let y=0;y<height;y++)for(let x=start;x<start+half;x++){
    indices[y*(width+1)+1+x]=colors.get(rgb.readUIntBE((y*width+x)*3,3)).index;
  }
}

const be=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
function chunk(name,data){
  const body=Buffer.concat([Buffer.from(name),data]);
  return Buffer.concat([be(data.length),body,be(crc32(body))]);
}

export function splitPalette(rgb,width,height){
  assert.ok(width%2===0 && width>0 && height>0 && rgb.length===3*width*height);
  const palette=[],indices=Buffer.alloc((width+1)*height);
  fit(rgb,width,height,0,palette,indices);
  fit(rgb,width,height,width/2,palette,indices);
  // Indexed, 8 bits per pixel. Each scanline starts with filter 0.
  const header=Buffer.concat([be(width),be(height),Buffer.from([8,3,0,0,0])]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',header),chunk('PLTE',Buffer.from(palette)),
    chunk('IDAT',zlibSync(indices,{level:9})),chunk('IEND',Buffer.alloc(0)),
  ]);
}
