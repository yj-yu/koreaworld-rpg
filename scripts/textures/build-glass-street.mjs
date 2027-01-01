// Bake a local reflection probe from two shipped Jongno blocks. The footprint
// and height inputs are game data. Window bays, light and projection depth
// are estimates, not photographs or a survey of the opposite shop.
// Run from the repository root. R = daylight, G = roughness, B = night.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { decodeChunk } from '../../src/chunk-format.js';

const w=512, h=256, scale=112/w, buf=Buffer.alloc(3*w*h);
const noise=(a,b)=>((Math.imul((a+1)*7537 ^ b,0x9e3779b1)>>>16)&65535)/65535;
// Parallel to the west wall at the entrance to Danseongsa, in metres.
const angle=Math.atan2(1.9,20.2), tx=Math.sin(angle), tz=Math.cos(angle);
const rows=[];
for(const z of [-2,-1]) {
  const bytes=readFileSync('public/chunks/c_2_'+z+'.bin');
  const {buildings}=decodeChunk(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  for(const {pts,h} of buildings) {
    const p=[];
    for(let i=0;i<pts.length;i+=2) {
      const x=pts[i]-1260.8, z=pts[i+1]+500;
      p.push([x*tx+z*tz,z*tx-x*tz]);
    }
    const u=p.map(t=>t[0]), left=Math.min(...u), right=Math.max(...u);
    if(left>56 || right<-56 || !p.some(t=>t[1]>1 && t[1]<110)) continue;
    const k=rows.length;
    const floors=Math.max(1,Math.round(h/3.55));
    rows.push({left,right,p,h,k,floor:h/floors,bays:Math.max(1,Math.round((right-left)/1.95))});
  }
}

// Profile behind a pane, allowing a taller block to rise above a shop.
function profile(u) {
  const result=[];
  for(const b of rows) if(u>=b.left && u<b.right) {
    const p=b.p;
    let d=Infinity;
    for(let i=0;i<p.length;i++) {
      const [a,y]=p[i], [t,q]=p[(i+1)%p.length];
      if((a>u)===(t>u)) continue;
      const dist=y+(u-a)*(q-y)/(t-a);
      if(dist>2 && dist<d) d=dist;
    }
    if(d<108)result.push({...b,d});
  }
  return result.sort((a,b)=>a.d-b.d);
}
const frac=x=>x-Math.floor(x);
function sample(row,u,y) {
  if(y<0) return [y>-.18?106:y>-1.3?85:54, y>-.16?33:12];
  for(const b of row) {
    const {left,right,floor,bays,k,d}=b;
    const v=y*Math.max(d,18)/28;
    if(v>b.h+.22)continue;
    const col=(u-left)/(right-left)*bays, bay=Math.floor(col), fx=frac(col);
    const level=Math.floor(v/floor), fy=frac(v/floor);
    const salt=noise(k,53), bright=noise(k+bay,113*level+11);
    const ground=level===0, rail=ground ? .77 : .8;
    const sill=ground ? .03 : salt>.56 ? .15 : .29;
    const side=ground ? .045 : salt>.49 ? .055 : .14;
    const glass=fy>sill && fy<rail && fx>side && fx<1-side;
    const edge=(fy>.94 || fy<.048 || v>b.h-.1);
    let lum=106+62*salt, light=6;
    if(glass) {
      const lit=noise(k*937+Math.floor(bay/2),level*175+7);
      const slat=fy>.64 && bright>.7;
      lum=slat?119:40+bright*37+12*fy;
      if(ground) light=lit<.21?26:fy>.67?204:50+95*bright;
      else if(lit<.32)light=(slat ? .55 : 1)*(60+108*bright+(fy>.72?58:0));
    } else if(ground && fy>.8 && fy<.94 && fx>.08) {
      // Small pools of reflected light above a storefront. No lettering.
      lum=55+60*salt;
      light=bright>.36?230:51;
    } else if(edge) {
      lum=fy<.03?89:180;
      light=ground?33:9;
    }
    const haze=Math.min(1,Math.max(0,(d-38)/78));
    return [lum+(182-lum)*haze,light*(1-.75*haze)];
  }
  return [249,10];
}
const round=x=>Math.min(255,Math.round(x/4)*4);
for(let x=0;x<w;x++) {
  const u=(x+.5)*scale-56, wall=profile(u);
  for(let j=0;j<h;j++) {
    const y=(j+.5)*scale-6, [day,night]=sample(wall,u,y);
    const i=((h-1-j)*w+x)*3;
    buf[i]=round(day);buf[i+1]=239;buf[i+2]=round(night);
  }
}
const bytes=await sharp(buf,{raw:{width:w,height:h,channels:3}}).webp({lossless:true,effort:6}).toBuffer();
writeFileSync(process.argv[2] || 'public/textures/glass_rough.webp',bytes);
console.log('Jongno glass reflection',w,h,bytes.length);

// Opaque walls and their inset panes share a material. Retain every sample
// of the original green roughness channel and pack the same probe alongside.
if (!process.argv[2]) {
  const file = 'public/textures/wall_rough.webp';
  const wall = await sharp(file).raw().toBuffer();
  if (wall.length !== w*w*3) throw Error('Unexpected wall roughness dimensions');
  for (let y=0;y<w;y++) for (let x=0;x<w;x++) {
    const i=(y*w+x)*3, j=((y>>1)*w+x)*3;
    wall[i]=buf[j];
    wall[i+2]=buf[j+2];
  }
  const packed = await sharp(wall,{raw:{width:w,height:w,channels:3}}).webp({lossless:true,effort:6}).toBuffer();
  writeFileSync(file, packed);
}
