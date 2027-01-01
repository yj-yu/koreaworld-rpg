// Original procedural enamel and glass, 3 occupied apartment towers on one
// 512px pair of maps. See samseong-ipark.md for the public photo references.
import { mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, ShapeUtils, Vector2 } from 'three';
import sharp from 'sharp';
import { towers } from './fit-samseong-ipark.mjs';

const size=512, day=Buffer.alloc(size*size*3), night=Buffer.alloc(day.length);
function pixel(map,x,y,rgb,gain=1) {
  for (let c=0;c<3;c++) map[(x+y*size)*3+c]=Math.min(255,Math.max(0,Math.round(rgb[c]*gain)));
}
// An apartment usually spans several windows. Keep an interior colour per
// flat, light the living area more often and leave some curtains closed.
let seed=0x5061524b;
function random() {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
for (let row=0;row<47;row++) {
  const homes=Array.from({length:8},()=>({
    active:random()<.32,
    color:[[255,199,125],[251,223,185],[178,216,248],[255,235,203]][Math.floor(random()*4)],
  }));
  for (let bay=0;bay<32;bay++) {
    const glass=bay>=16, home=homes[Math.floor(bay/4)];
    const light=home.active && (bay%4===1 || random()<.48);
    const level=light ? .48+random()*.42 : 0;
    const shade=random(), drape=random()*7, glint=.93+random()*.18;
    const blue=glass?[55,103,112]:[66,91,97], frame=glass?[41,68,73]:[85,100,102];
    for (let i=0;i<16;i++) for (let j=0;j<10;j++) {
      const x=bay*16+i, y=row*10+j;
      const trim=i===8 || glass && i===0;
      const reveal=j===1 || j===8 || !glass && (i===1 || i===14);
      const pane=glass || (i>1 && i<14 && j>1 && j<8);
      const curtain=i<drape || i>17-drape;
      const c=curtain && shade>.55 ? [115,142,143] : blue;
      if (j===0 || j===9 || (!pane && !reveal)) {
        pixel(day,x,y,glass?[108,138,144]:[217,219,209],j===9 ? .76 : i===15 ? .92 : 1);
      } else if (trim || reveal || !pane) {
        pixel(day,x,y,frame,j===1?.65:j===8?1.35:1);
      } else {
        pixel(day,x,y,c,glint*(1.23-j*.045)*(1.06-row*.006)*(i===7?1.22:1));
        pixel(night,x,y,home.color,level*(curtain?.53:1)*(j===2?1.16:j>5?.74:1));
      }
    }
  }
}
// Solid samples on the same atlas serve all metal trims and luminous edges.
const finish=[[0xffffff,0],[0xb4b7b8,0xff2548],[0xa3bcc8,0x358dff],[0xc1cacc,0xc4e1f4]];
const rgb=c=>[c>>16,c>>8&255,c&255];
for(let i=0;i<512;i++) for(let j=474;j<512;j++) {
  const [a,b]=finish[i>>7];
  pixel(day,i,j,rgb(a));
  pixel(night,i,j,rgb(b));
}
const material=(i=0)=>[(i+.5)/4,493/512];
const paint=hex=>new Color(hex).toArray();
const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t);
const shade=(c,k)=>c.map(v=>v*k);
const pos=[],norm=[],uv=[],color=[],idx=[];
const key=new Map();

for (const tower of towers) {
  const {ring,at,h,top,shoulder,n,floors,index}=tower;
  function polygon(points,col,tex=0) {
    const [A,B,C]=points, a=B.map((v,i)=>v-A[i]), b=C.map((v,i)=>v-A[i]);
    const nx=a[1]*b[2]-a[2]*b[1], ny=a[2]*b[0]-a[0]*b[2], nz=a[0]*b[1]-a[1]*b[0];
    const len=Math.hypot(nx,ny,nz);
    if (len<1e-5) throw Error('Check degenerate triangle');
    const N=[(nx-nz)*Math.SQRT1_2/len,ny/len,(nx+nz)*Math.SQRT1_2/len];
    const ids=points.map(([u,y,v],j)=>{
      const [x,z]=at(u,v), p=[x,y+tower.y,z];
      const c=Array.isArray(col)?col[j]:paint(col), t=Array.isArray(tex)?tex[j]:material(tex);
      const k=[...p,...N,...c,...t].map(s=>Math.round(s*1e5)).join(',');
      if (key.has(k)) return key.get(k);
      const i=pos.length/3;
      pos.push(...p); norm.push(...N); color.push(...c); uv.push(...t);
      key.set(k,i);
      return i;
    });
    idx.push(ids[0],ids[1],ids[2]);
    if(ids.length===4) idx.push(ids[0],ids[2],ids[3]);
  }
  const pt=([u,v],y)=>[u,y,v];
  const rect=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
  function band(A,B,y,hi,c,t=0) {
    for (let i=0;i<A.length;i++) {
      const j=(i+1)%A.length;
      polygon([pt(A[i],y),pt(B[i],hi),pt(B[j],hi),pt(A[j],y)],c,t);
    }
  }
  function slab(u,v,w,d,y,hi,c,t=0) {
    const r=rect(u,v,w,d);
    band(r,r,y,hi,c,t);
    polygon(r.map(p=>pt(p,y)),0x616e79);
    polygon(r.toReversed().map(p=>pt(p,hi)),c);
  }
  function cap(r,y,c) {
    for (const [a,b,d] of ShapeUtils.triangulateShape(r.map(([u,v])=>new Vector2(u,v)),[])) {
      polygon([a,d,b].map(i=>pt(r[i],y)),c);
    }
  }
  function offset(r,d) {
    const N=r.map(([x,z],i)=>{
      const [a,b]=r[(i+1)%r.length],l=Math.hypot(x-a,z-b);
      return [(b-z)/l,(x-a)/l];
    });
    return r.map(([u,v],i)=>{
      const [a,b]=N[(i+r.length-1)%r.length],[c,e]=N[i],s=d/(1+a*c+b*e);
      return [u+(a+c)*s,v+(b+e)*s];
    });
  }
  // The ordinary near worker already makes a 20cm balcony lip. Fold the
  // shell round every surveyed turn and keep the original ground floor open.
  function skin(r,lo,hi,first,count,off) {
    const P=offset(r,off);
    let start=(index*5)%13;
    for(let i=0;i<r.length;i++) {
      const a=P[i], b=P[(i+1)%P.length];
      const len=Math.hypot(a[0]-b[0],a[1]-b[1]), x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
      const glass=x>6 && (z>5 || z< -9.5);
      const bays=Math.max(1,Math.round(len/(glass?2.56:2.86)));
      const left=((glass?16:0)+start%(17-bays))/32;
      // Give each wing a different run of apartments even across a shared atlas.
      const flip=(index+i)%2===1;
      const y0=(46-first)*10/size, y1=(46-first-count)*10/size;
      const bright=len<1.69 ? .57 : glass ? .97 : .98;
      const edge=(k,side)=>[k*(side?.92:.98),k*(side?.96:.99),k];
      const widths=len<1.69 ? [0,1] : [0,.08,.92,1];
      for(let s=1;s<widths.length;s++) {
        const u=widths[s-1],v=widths[s],p=mix(a,b,u),q=mix(a,b,v);
        const tint=(t,y)=>edge((.74+.26*y/top)*bright*(t===0||t===1?.78:1),x<0);
        const _u=left+(flip?1-u:u)*bays/32, _v=left+(flip?1-v:v)*bays/32;
        polygon([pt(p,lo),pt(p,hi),pt(q,hi),pt(q,lo)],
          [tint(u,lo),tint(u,hi),tint(v,hi),tint(v,lo)],
          len<1.69?0:[[_u,y0],[_u,y1],[_v,y1],[_v,y0]]);
      }
      start+=bays+3;
    }
    return P;
  }
  const shell=skin(ring,4,h,0,floors-1,.285);
  const lower=offset(ring,.02);
  band(lower,shell,3.78,4,0x536971);
  band(shell,lower,h,h+.15,0xb1bdc0);
  // Setback facing the southwest plaza. Keep the low wing of the east
  // building substantially lower. A second stepped roof joins the lantern.
  const step=[...ring.slice(0,19),[-4.95,ring[18][1]-.03],[-4.95,-5.8]];
  const roof=skin(step,h-.05,shoulder,floors-1,n-floors,.18);
  cap(roof,shoulder,0x85939b);
  const lip=offset(step,.38);
  band(roof,lip,shoulder-.92,shoulder-.76,0x5c6d77);
  band(lip,lip,shoulder-.76,shoulder+.01,0xe2e8ec,2);
  band(lip,roof,shoulder+.01,shoulder+.04,0xc0cdd5);
  // Blue-green corner windows, the bright horizontal reveals on the last
  // floors and a small equipment plinth below the centre of the canopy.
  // Dusk photos show six floor-edge lights on the projecting corner.
  // Match the folds of that wall rather than bridging the recessed bays.
  const trim=offset(step,.29);
  for (let i=0;i<trim.length;i++) {
    const a=trim[i], b=trim[(i+1)%trim.length];
    if (Math.min(a[0],b[0])<9.6 || Math.min(a[1],b[1])<5) continue;
    for (let j=0;j<6;j++) {
      const y=shoulder-1.6-j*3.12;
      if (y<h+.12) continue;
      polygon([pt(a,y),pt(a,y+.23),pt(b,y+.23),pt(b,y)],0xbccbd4,3);
    }
  }
  slab(1.5,5.5,12.2,19,shoulder-.1,top-1.26,0x4d6474);
  slab(1.5,5.5,13.2,19.5,shoulder+.04,shoulder+.47,0xbfcbd8,2);
  const inner=rect(1.5,5.5,12.4,19.1), outer=rect(1.5,5.5,19.7,21);
  for(let i=0;i<4;i++) {
    const k=(i+1)%4, bays=i%2?9:7;
    for(let j=0;j<bays;j++) {
      const t=(j+.5)/bays, [a,b]=mix(inner[i],inner[k],t),[c,d]=mix(outer[i],outer[k],t);
      band(rect(a,b,.38,.38),rect(c,d,.58,.58),shoulder+.43,top-1.24,0xc7cfd0);
    }
  }
  slab(1.5,5.5,20.7,21.6,top-1.32,top-.65,0x8d9fa8);
  slab(1.5,5.5,22.4,22.6,top-.87,top,0xd8dbdc,1);
  slab(1.5,5.5,16,15,top-.01,top+.13,0x71858f);
}

const doc=new Document(), buffer=doc.createBuffer(),scene=doc.createScene();
const attr=(array,t)=>doc.createAccessor().setBuffer(buffer).setType(t).setArray(array);
async function map(data,name) {
  const image=await sharp(data,{raw:{width:size,height:size,channels:3}})
    .png({palette:true,colours:96,dither:0,effort:8}).toBuffer();
  return doc.createTexture(name).setImage(image).setMimeType('image/png');
}
const mat=doc.createMaterial('I-Park residential').setRoughnessFactor(.39).setMetallicFactor(.105)
  .setBaseColorTexture(await map(day,'infill')).setEmissiveTexture(await map(night,'rooms')).setEmissiveFactor([1,1,1]);
const prim=doc.createPrimitive().setMaterial(mat).setIndices(attr(Uint16Array.from(idx),'SCALAR'));
for (const [k,a,type] of [['POSITION',pos,'VEC3'],['NORMAL',norm,'VEC3'],['COLOR_0',color,'VEC3'],['TEXCOORD_0',uv,'VEC2']])
  prim.setAttribute(k,attr(Float32Array.from(a),type));
scene.addChild(doc.createNode('Samseong-dong I-Park').setMesh(doc.createMesh().addPrimitive(prim)));
const tmp=mkdtempSync(join(tmpdir(),'samseong-ipark-'));
try {
  const raw=join(tmp,'ipark.glb');
  await new NodeIO().write(raw,doc);
  execFileSync('node_modules/.bin/gltf-transform',['meshopt',raw,'public/models/heroes/samseong-ipark.glb','--level','high']);
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
console.log('Samseong-dong I-Park',idx.length/3,'triangles, one draw');
