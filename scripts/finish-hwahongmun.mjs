// Run after gen_hero_suwon_hwahongmun.py on its unlit Blender export.
// World metres at the Suwoncheon crossing. Terrain is the game's DEM,
// not a survey of the stream bed. Access stairs and lights are estimates.
import {PNG} from 'pngjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {NodeIO} from '@gltf-transform/core';
import {stoneWash} from './lib/stone-wash.mjs';
import {markHeritageGlb} from './lib/heritage-watermark.mjs';
const id='suwon-hwahongmun',name='수원 화성 화홍문',title='Hwahongmun Watergate, Suwon Hwaseong';
const x=3494.8,z=30954,glb='models/heroes/'+id+'.glb',path='public/'+glb;
const io=new NodeIO(),doc=await io.read(path),root=doc.getRoot();
const p=root.listMeshes()[0].listPrimitives()[0],pos=p.getAttribute('POSITION');
if(p.getAttribute('TEXCOORD_0')||pos.getMax([])[1]>10.32)throw Error('Expected original Blender output');
const lift=1.10,deck=3.48+lift,h=11.41;
for(let i=0;i<pos.getCount();i++){
  const v=pos.getElement(i,[]);v[1]+=lift;pos.setElement(i,v);
}
stoneWash(doc,12,20,[.94,.72,.46]);
const ramp=new PNG({width:128,height:8});
const tones=[[255,229,192],[255,119,63],[73,234,216],[103,165,211],
  [67,157,180],[255,199,120],[162,202,218],[255,241,194]];
for(const [row,channels] of tones.entries())for(let i=0;i<128;i++){
  const t=(i/127)**(1/2.2);
  ramp.data.set([...channels.map(c=>Math.round(c*t)),255],4*(128*row+i));
}
p.getMaterial().getEmissiveTexture().setImage(PNG.sync.write(ramp));
p.getMaterial().setEmissiveFactor([.87,.8,.72]);
const wash=p.getAttribute('TEXCOORD_0'),color=p.getAttribute('COLOR_0');
for(let i=0;i<pos.getCount();i++){
  const [u,y,v]=pos.getElement(i,[]),[r,g,b]=color.getElement(i,[]);
  const above=y>deck+.08;
  const lamp=Math.cos(Math.PI*u/3.5)**2;
  const row=above?(g>1.4*r?2:r>1.5*g?1:y>8?3:0):0;
  const gain=above?(y>8?.108:.32+.36*lamp):(.087+.71*lamp)*(.39+.61*Math.min(1,Math.abs(v)/3.5));
  wash.setElement(i,[Math.min(.99,Math.max(.008,gain*Math.max(r,g,b))),(row+.5)/8]);
}
// Additional geometry shares the light ramp. Slabs below the stairs
// extend down to the terrain to avoid unsupported approaches.
const xyz=[],rgb=[],normal=[],uv=[],idx=[];
function face(a,b,c,d,col,power,row=0){
  const k=xyz.length/3;
  const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i]);
  const n=[y*w-z*v,z*u-x*w,x*v-y*u],len=Math.hypot(...n);
  for(const t of [a,b,c,d]){
    xyz.push(...t);rgb.push(...col);normal.push(...n.map(e=>e/len));uv.push(power,(row+.5)/8);
  }
  idx.push(k,k+1,k+2,k,k+2,k+3);
}
function block(l,r,a,b,y,t,col,power){
  const q=[[l,y,a],[l,y,b],[r,y,b],[r,y,a]],s=q.map(([x,,z])=>[x,t,z]);
  face(...s,col,power);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(q[i],q[j],s[j],s[i],col,power*.61);
  }
}
const rect=(l,r,a,b)=>[[l,a],[r,a],[r,b],[l,b]].map(q=>q.map(v=>+v.toFixed(3)));
const plat=[{pts:rect(-13.35,13.35,-3.5,3.5),slope:[deck,0,0]}];
const coll=[[-13.35,13.35,-3.5,3.5,deck],[-5.56,5.56,-3.5,1.65,h],
  [-13.35,13.35,3.12,3.5,deck+.68],[-13.35,13.35,-3.5,-3.12,deck+.68]];
for(const side of [-1,1]){
  const count=side<0?23:14,rise=side<0?.22:.225;
  for(let i=0;i<count;i++){
    const s=13.35+i*.31,l=side<0?-s-.31:s,r=l+.31,t=deck-(i+1)*rise;
    block(l+.002,r-.002,1.28,3.48,-1.3,t,i%2?[.49,.45,.38]:[.43,.39,.32],.13+.05*Math.cos(i*.62));
    plat.push({pts:rect(l-.001,r+.001,1.28,3.48),slope:[+t.toFixed(3),0,0]});
    coll.push([+l.toFixed(3),+r.toFixed(3),1.28,3.48,+t.toFixed(3)]);
  }
  // Staggered granite cheeks under the stairs.
  for(let j=0;j<10;j++){
    const t=deck-.5-j*.51;
    const length=Math.min(count,Math.floor((deck-t)/rise))*.31;
    if(!length)continue;
    for(let a=0;a<length-.02;){
      const d=Math.min(length-a,j%2&&!a?.47:1.11);
      const l=side<0?-13.35-a-d:13.35+a;
      for(const z of [1.22,3.475])block(l+.008,l+d-.008,z,z+.064,t-.49,t,
        j%2?[.47,.43,.36]:[.39,.35,.31],.11);
      a+=d;
    }
  }
  for(let j=0;j<4;j++){
    const a=side<0?-10.11+j*1.65:3.51+j*1.65;
    for(let k=0;k<3;k++){
      for(const u of [-13.38,11.93]){
        const t=side>0?1.57-.07*j:1.33+.07*j;
        block(u,u+1.45,a+.01,a+1.64,k===0?-1.35:t-(3-k)*.51,t-(2-k)*.51-.01,[.39+.025*j,.38,.34],.06+.01*k);
      }
    }
  }
  const l=side<0?-13.35:11.94;
  block(l,l+1.41,-3.51,3.51,-1.35,lift,[.34,.31,.27],.08);
}
// Low weir downstream, apron at both banks. Shallow ripples pick up
// the estimated floodlights under each of the seven vaults.
for(let j=-20;j<20;j++){
  const z=j*.5,y=z<5?1.22:1.08-.045*(z-5);
  for(let i=0;i<42;i++){
    const x=-11.97+i*.57;
    const wave=.5+.5*Math.sin(i*.79+j*16.78+Math.sin(j*10.41+i*.41));
    const lamp=Math.cos((x+.28)*Math.PI/3.5+.26*wave)**8;
    const light=.044+.037*lamp/(1+.09*Math.abs(z));
    face([x,y,z],[x,y,z+.5],[x+.57,y,z+.5],[x+.57,y,z],
      [.039+.013*wave,.123+.022*wave,.149+.025*wave],light,4);
    if(Math.abs(z)>3.6&&wave>.64){
      const l=x-.1+.25*wave,r=l+.27+.23*wave,t=z+.1+.32*wave;
      face([l,y+.008,t],[l+.13,y+.008,t+.057],[r,y+.008,t+.046],[r-.05,y+.008,t],
        [.25,.39,.45],.081+.33*lamp,lamp>.23?5:6);
    }
  }
  if(z>=4.5)face([-11.97,y,z+.5],[11.97,y,z+.5],[11.97,y-.2,z+.5],[-11.97,y-.2,z+.5],[.34,.49,.51],.054,6);
}
// Fade each reach into the terrain, without an exposed vertical water edge.
for(const side of [-1,1]){
  for(let i=0;i<14;i++){
    const a=-11.97+i*1.71,b=a+1.71,y=side>0?.88:1.22;
    const end=x=>[x*.65,-1.22,side*(15.6+1.6*Math.cos(x*.42))];
    face([a,y,side*10],[b,y,side*10],end(b),end(a),[.052,.144,.155],.035,4);
  }
}
const accessor=(type,data)=>doc.createAccessor().setType(type).setBuffer(root.listBuffers()[0]).setArray(data);
const access=doc.createPrimitive().setMaterial(p.getMaterial())
  .setIndices(accessor('SCALAR',new Uint16Array(idx)))
  .setAttribute('POSITION',accessor('VEC3',new Float32Array(xyz)))
  .setAttribute('NORMAL',accessor('VEC3',new Float32Array(normal)))
  .setAttribute('COLOR_0',accessor('VEC3',new Float32Array(rgb)))
  .setAttribute('TEXCOORD_0',accessor('VEC2',new Float32Array(uv)));
root.listMeshes()[0].addPrimitive(access);
await io.write(path,doc);
execFileSync('node_modules/.bin/gltfpack',['-i',path,'-o',path,'-kn','-ke','-km','-vp','16','-vt','16','-vn','8']);
markHeritageGlb(id,path);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
upsert(world.heroLandmarks,{id,name,gu:'경기 수원시',lat,lon,h,exclusionRadius:14,kr:1,est:1});
world.landmarkDemY[id]=59.6;
upsert(catalog.meta,{id,r:24,far:false,near:700,pre:270,ev:410,approxDims:true,approxFacade:true,emissiveNight:1.16,glb,ry:0,coll,plat,walkSlope:true,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,14,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
