// Jeonju Jeondong Cathedral. North entrance and south apse follow the
// existing Overture polygon. Retain the game's estimated 29.1 m cross tip.
// Commons: Jeondong_Catholic_Cathedral_20230408_005.jpg,
// KOCIS_Jeonju_-_Jeondong_catholic_church_(5724347615).jpg, 전동성당_야경.JPG.
// All details, masonry patterns and light maps drawn procedurally.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { createHeritageBuilder, addBox, addPolyFrustum, addStrut, mulberry32 } from './lib/heritage-park-kit.mjs';
import { exportLandmarkAtlas } from './lib/landmark-atlas.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const id='church-kr-jeondong',path='public/data/landmarks-meta.json';
const catalog=JSON.parse(fs.readFileSync(path)),meta=catalog.meta.find(m=>m.id===id);
const b=createHeritageBuilder({emissive:[.95,.56,.16],waterOpts:{rough:.88,metal:0}});
const uv=[],pi=Math.PI,stone=0xab9682,cream=0xd9c5a5,shadow=0x493b39,roof=0x465055,bronze=0x504439;
const box=(...args)=>addBox(b,...args),beam=(...args)=>addStrut(b,...args);
const quad=(...args)=>b.pushQuad(0,...args);
const round=(cx,cz,y0,y1,r0,r1,hex,sides=16,bucket=0)=>addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,hex,sides,bucket,capTop:false});

// Two strips of running bond. Floodlights peak just above the ledges.
// The low-frequency falloff stays visible when individual bricks mip away.
function masonry(){
  const maps=[0,1].map(()=>new PNG({width:512,height:512}));
  const rand=mulberry32(1914);
  for(let row=0;row<128;row++){
    const buff=row>=64,base=buff?[178,152,127]:[153,76,60];
    const t=(row%64)/64;
    const shades=Array.from({length:64},()=>.82+.31*rand());
    for(let x=0;x<512;x++){
      const col=(x+4*(row%2))%512;
      const wash=(.47+.53*Math.cos(pi*x/128)**4)*(.49+.51*(1-t)**2);
      for(let j=0;j<4;j++){
        const i=((row*4+j)*512+x)*4;
        const val=shades[col>>3]*(j===0||col%8===0?.77:1);
        maps[0].data.set([...base.map(c=>c*val),255],i);
        maps[1].data.set([255,171,79].map(c=>c*val*wash*(buff?1:.98)).concat(255),i);
      }
    }
  }
  return maps.map(img=>PNG.sync.write(img));
}
// A facade plane has its local u axis along the wall and d pointing out.
function plane(x,z,a=0){
  const s=Math.sin(a),c=Math.cos(a);
  return (u,y,d=0)=>[x+c*u+s*d,y,z+s*u-c*d];
}
function wall(p,w,lo,hi,buff=false){
  if(hi-lo>7.1){
    const mid=(lo+hi)/2;
    wall(p,w,lo,mid,buff);
    wall(p,w,mid,hi,buff);
    return;
  }
  const y=buff?.503:.003;
  const width=Math.max(.25,Math.round(w/3.1)*.25);
  b.pushQuad(1,p(w/2,lo),p(-w/2,lo),p(-w/2,hi),p(w/2,hi),0xffffff);
  uv.push(width,y,0,y,0,y+.494,width,y+.494);
}
function block(x,z,w,d,lo,hi,buff=false){
  for(const sign of [-1,1]){
    wall(plane(x,z-sign*d/2,sign===1?0:pi),w,lo,hi,buff);
    wall(plane(x+sign*w/2,z,sign*pi/2),d,lo,hi,buff);
  }
  box(x-w/2,x+w/2,hi-.07,hi,z-d/2,z+d/2,stone);
}
function panel(p,u,y,w,h,d,c,k=0){
  b.pushQuad(k,p(u+w/2,y,d),p(u-w/2,y,d),p(u-w/2,y+h,d),p(u+w/2,y+h,d),c);
}
// Recessed semicircles, radial voussoirs and projecting jambs.
function arch(p,u,y,r,h,{rings=1,slats=false,door=false,lit=false}={}){
  const top=y+h,n=r>.8?16:8;
  const point=(i,rad,depth)=>p(u+rad*Math.cos(i*pi/n),top+rad*Math.sin(i*pi/n),depth);
  const dark=door?0x352322:0x242429;
  panel(p,u,y,r*2,h,.03,dark);
  for(let i=0;i<n;i++)b.pushTri(0,p(u,top,.03),point(i+1,r,.03),point(i,r,.03),dark);
  for(let k=0;k<rings;k++){
    const w=door?.14:.095,a=r+w*k,c=a+w,d=.07+k*.08;
    for(let i=0;i<n;i++){
      const color=(i+k)%3?stone:cream;
      quad(point(i,a,d),point(i+1,a,d),point(i+1,c,d),point(i,c,d),color);
      quad(point(i,a,d),point(i,a,d-.08),point(i+1,a,d-.08),point(i+1,a,d),shadow);
    }
    for(const s of [-1,1]){
      panel(p,u+s*(a+w/2),y,w,h,d,k%2?cream:stone);
      quad(p(u+s*a,y,d),p(u+s*a,y,d-.08),p(u+s*a,top,d-.08),p(u+s*a,top,d),shadow);
    }
  }
  if(slats)for(let j=.1;j<h;j+=.23)panel(p,u,y+j,1.88*r,.095,.055,0x674539);
  else if(door){
    for(let j=-3;j<=3;j++)panel(p,u+j*r*.235,y,r*.19,h*.82,.044,0x542e24);
    panel(p,u,y+h*.8,r*1.9,.11,.06,bronze);
  }else{
    for(const s of [-1,1])panel(p,u+s*r*.45,y+.09,r*.72,h-.13,.045,lit?0xc59968:0x45555a,lit?2:0);
    panel(p,u,y+h*.52,2*r,.08,.06,bronze);
  }
}
function dome(x,z,y,r,rise,tip){
  const ring=(i,j)=>{
    const t=j*pi/14,a=i*pi/10;
    return [x+r*Math.cos(a)*Math.cos(t),y+rise*Math.sin(t),z+r*Math.sin(a)*Math.cos(t)];
  };
  round(x,z,y-.18,y,r*.94,r*1.045,stone,20);
  for(let i=0;i<20;i++)for(let j=0;j<7;j++){
    quad(ring(i+1,j),ring(i,j),ring(i,j+1),ring(i+1,j+1),i%2?0x586562:0x465454);
    if(i%2===0)beam(ring(i,j),ring(i,j+1),.043,0x293637);
  }
  const t=y+rise;
  round(x,z,t-.03,t+.28,r*.14,r*.065,bronze,10);
  round(x,z,t+.28,t+.48,r*.065,r*.115,bronze,10);
  round(x,z,t+.48,t+.68,r*.115,.05,bronze,10);
  const arm=(tip-t)*.21;
  box(x-.048,x+.048,t+.6,tip,z-.05,z+.05,bronze);
  box(x-arm,x+arm,tip-arm-.085,tip-arm,z-.053,z+.053,bronze);
}
function lantern(x,z,y,r,h,main){
  const sides=main?12:8,dist=r*Math.cos(pi/sides),width=2*r*Math.sin(pi/sides);
  round(x,z,y-.32,y,r*1.09,r,cream,sides);
  for(let i=0;i<sides;i++){
    const a=2*pi*i/sides,p=plane(x+dist*Math.sin(a),z-dist*Math.cos(a),a);
    wall(p,width,y,y+h);
    arch(p,0,y+.22,width*.255,h-width*.34-.47,{lit:main&&i%3===0});
    const [cx,,cz]=p(width/2,y);
    round(cx,cz,y,y+h-.12,.092,.092,stone,6);
  }
  round(x,z,y+h-.23,y+h,r,r*1.11,cream,sides);
  round(x,z,y+h-.31,y+h-.22,r*1.01,r*1.04,0xe2a467,sides,2);
}
// Nave, paired lower aisles, exposed clerestory and the polygonal sanctuary.
box(-7.38,7.38,-2,1.18,-16.5,12.1,0x807a73);
block(0,-2.1,14.52,28.2,1.18,9.7);
block(0,-2.1,8.1,28.24,9.65,13.85);
for(const s of [-1,1]){
  const p=plane(s*7.26,-.72,s*pi/2),high=plane(s*4.05,-.72,s*pi/2);
  for(let j=-3;j<=3;j++){
    arch(p,j*3.55,2.43,.79,4.58,{lit:(j+s)%3===0});
    arch(high,j*3.55,10.45,.69,1.91);
  }
  for(let i=0;i<8;i++){
    const z=-13.14+3.55*i;
    block(s*7.28,z,.53,.59,.8,9.85,true);
    box(s*7.28-.35,s*7.28+.35,9.8,10,z-.38,z+.38,cream);
  }
  quad([s*7.65,9.74,-16.3],[s*7.65,9.74,12.3],[s*4,10.43,12.3],[s*4,10.43,-16.3],roof);
  quad([s*4.28,13.82,-16.45],[s*4.28,13.82,12.25],[0,17.95,12.25],[0,17.95,-16.45],roof);
  for(let j=0;j<36;j++)for(const [x,y,u,v] of [[7.65,9.76,4,10.46],[4.28,13.85,0,17.98]]){
    const z=-16.21+j*.8;
    beam([s*x,y,z],[s*u,v,z],.033,0x687174);
  }
  for(const z of [-16.22,12.03]){
    b.pushTri(0,[0,17.95,z],[s*4.1,13.8,z],[0,13.8,z],0x904836);
    beam([0,17.95,z],[s*4.15,13.82,z],.14,stone);
  }
  const u=s*6.01,z=-14.36;
  block(u,z,2.52,3.8,1.16,13.88,true);
  for(const [p,offset] of [[plane(u,-16.26),0],[plane(s*7.27,z,s*pi/2),.18]]){
    for(let j=0;j<3;j++){
      panel(p,offset,3+j*3.35,.36,1.03,.073,shadow);
      panel(p,offset,2.91+j*3.35,.57,.11,.085,cream);
    }
  }
  for(const y of [1.28,6.3,10.15])box(u-1.34,u+1.34,y,y+.15,z-1.98,z+1.98,stone);
  box(u-1.37,u+1.37,13.62,13.97,z-2,z+2,stone);
  lantern(u,z,14.3,1.28,2.48,false);
  dome(u,z,16.95,1.4,2.28,20.83);
}
for(const [z,r,h] of [[11.93,5.45,10.8],[17.22,2.38,8.1]]){
  round(0,z,-2,1.22,r+.1,r+.1,0x807a73);
  for(let i=-3;i<=3;i++){
    const a=pi+i*pi/6,p=plane(r*.966*Math.sin(a),z-r*.966*Math.cos(a),a);
    wall(p,r*.518,1.2,h);
    if(r>3&&Math.abs(i)===2)arch(p,0,3.4,.6,4.6);
  }
  round(0,z,h,h+2.4,r+.26,.02,roof,12);
}
block(0,19.2,2.5,3.8,-2,7.1,true);
box(-1.35,1.35,7,7.25,17.25,21.2,roof);

// Central campanile, twin louvres, recessed entry and spoke window.
const front=plane(0,-17.95);
block(0,-15.45,4.62,5,-2,21.07);
for(const s of [-1,1]){
  const x=s*2.11;
  for(const z of [-17.86,-13.12])block(x,z,.48,.48,-2,20.8,true);
  box(x-.34,x+.34,.37,1.6,-18.22,-17.64,stone);
  for(const y of [7.93,8.38,8.88]){
    round(x,-18.09,y,y+.45,.31,.21,cream,8);
    round(x,-18.09,y+.45,y+.51,.24,.31,stone,8);
  }
  round(x,-18.09,9.4,10.16,.28,.045,stone,8);
  arch(front,s*.48,8.27,.33,1.24,{lit:true});
  arch(plane(s*3.72,-16.2),0,.49,.92,3.88,{door:true,rings:2});
  arch(plane(s*3.72,-16.2),0,8.4,.64,1.58,{rings:2});
  const q=plane(s*3.72,-16.2);
  for(let j=0;j<12;j++){
    const point=(k,r)=>q(r*Math.cos(k*pi/6),12.39+r*Math.sin(k*pi/6),.05);
    b.pushTri(0,q(0,12.39,.05),point(j+1,.4),point(j,.4),shadow);
    quad(point(j,.4),point(j+1,.4),point(j+1,.49),point(j,.49),stone);
  }
}
for(let i=0;i<6;i++)box(-4.91,4.91,-2,.61-.19*i,-18.52-i*.31,-16.13,0x9f988d);
arch(front,0,.63,1.34,4.29,{door:true,rings:4});
for(const y of [7.55,13.68,20.94]){
  box(-2.49,2.49,y,y+.17,-18.22,-12.68,stone);
  box(-2.56,2.56,y+.17,y+.32,-18.27,-12.63,cream);
}
for(let i=-7;i<=7;i++)panel(front,i*.23,7.91,.105,.33,.22,cream);
panel(front,0,8.24,3.55,.11,.24,stone);
for(let side=0;side<4;side++){
  const a=side*pi/2,p=plane(2.31*Math.sin(a),-15.45-2.5*Math.cos(a),a);
  for(const s of [-1,1])arch(p,s*.84,14.38,.63,4.37,{rings:2,slats:true});
  const at=(t,r,d)=>p(Math.cos(t)*r,18.39+Math.sin(t)*r,d);
  for(let i=0;i<16;i++){
    const t=i*pi/16,w=t+pi/16;
    quad(at(t,1.76,.14),at(w,1.76,.14),at(w,1.94,.14),at(t,1.94,.14),i%2?cream:stone);
  }
}
for(let j=0;j<7;j++){
  const x=-1.38+j*.46;
  panel(front,x,7.47,.26,.07,.285,0xffdfaf,2);
}
const rose=(a,r,d)=>front(Math.cos(a)*r,11.66+Math.sin(a)*r,d);
for(let i=0;i<32;i++){
  const a=i*pi/16,c=a+pi/16;
  b.pushTri(0,front(0,11.66,.03),rose(c,1.08,.03),rose(a,1.08,.03),0x283a42);
  for(const [r,w,d,color] of [[.18,.28,.09,cream],[.95,1.05,.09,stone],[1.05,1.19,.13,cream],[1.19,1.32,.1,shadow]]){
    quad(rose(a,r,d),rose(c,r,d),rose(c,w,d),rose(a,w,d),color);
  }
  if(i%2===0)beam(rose(a,.22,.08),rose(a,.97,.08),.048,cream);
}
lantern(0,-15.45,21.62,2.17,2.92,true);
dome(0,-15.45,24.69,2.38,2.5,29.1);

// Rotate once into the map frame. Geometry, normals, physics and distance
// silhouettes share the same axis. Local negative Z faces Taejo-ro.
const angle=.1676,c=Math.cos(angle),s=Math.sin(angle);
const project=(x,z)=>[+(x*c+z*s).toFixed(3),+(z*c-x*s).toFixed(3)];
for(const bucket of b.buckets){
  for(const arr of [bucket.pos,bucket.norm])for(let i=0;i<arr.length;i+=3){
    const x=arr[i],z=arr[i+2];
    arr[i]=x*c+z*s;arr[i+2]=z*c-x*s;
  }
}
const file='public/'+meta.glb;
const stats=await exportLandmarkAtlas(b,id,file,uv,masonry());
console.log(id,stats.triangles,markHeritageGlb(id,file));
const rect=(x,z,w,d,h)=>({pts:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>project(x+u*w/2,z+v*d/2)),h});
meta.coll=[rect(0,-2.1,14.6,28.2,17.95),rect(0,-15.45,4.7,5.25,21.26),
  rect(0,14.5,9.6,5.2,12.7),rect(0,19,2.8,4.2,7.25)];
const far=[];
function mass(x,z,y,w,h,d,col){
  const [a,t]=project(x,z);
  far.push(['b',a,y,t,w,h,d,angle,col]);
}
mass(0,-2.1,0,14.6,10,28.2,0x964f3e);
mass(0,-2.1,10,8.1,4,28.2,0x974e3c);
mass(0,14,0,9.8,11.4,6.1,0x944538);
const [rx,rz]=project(0,-2.1);
far.push(['f',rx,14,rz,6,20,.15,20,3.95,4,angle,roof]);
for(const x of [-6.01,0,6.01]){
  const z=x?-14.36:-15.45,r=x?1.32:2.38,h=x?16.95:24.69;
  mass(x,z,0,r*2,h,r*2,x?0xb0927a:0x9d5541);
  const [a,t]=project(x,z);
  far.push(['f',a,h,t,r,r,.45,.45,x?2.28:2.5,8,angle,roof]);
}
mass(0,-15.45,27.19,.13,1.91,.13,bronze);
catalog.farShapes[id]=far;
fs.writeFileSync(path,JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
