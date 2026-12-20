// Reconstructed open pavilion above the Wolji embankment. Commons references
// Korea-Gyeongju-Anapji_Pond-05.jpg, Anapji,_S_Korea.jpg and Anapji_Pond.jpg.
// Proportions, balustrade patterns and night lighting estimated.
import {markHeritageGlb} from './heritage-watermark.mjs';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import {addBox,addEntasisPillar,addPolyFrustum,addQuad,addStrut,createHeritageBuilder,exportHeritageGlb,mulberry32} from './heritage-park-kit.mjs';
import {stoneWash} from './stone-wash.mjs';
import {finishStone} from './stone-grain.mjs';
import {templeRoof} from './sansa-halls.mjs';
import {tileCourses} from './tile-courses.mjs';

const id='gyeongju-donggung-wolji',outPath='public/models/heroes/'+id+'.glb';
const b=createHeritageBuilder({waterOpts:{rough:.9,metal:.01}}),uv=[],rand=mulberry32(674);
const both=[-1,1],red=0x913b29,oak=0x603122,green=0x256750,jade=0x42938b,gold=0xd7ae59;
const X=7.24,Z=4.38,F=3.27,H=6.87,E=8.12,peak=10.88;
const box=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col,0,{bottom:y>F});
const bar=(a,d,r,c)=>addStrut(b,a,d,r,c);
const tile=(a,d,e,f,side=false)=>{
  if(addQuad(b,a,d,e,f,0xffffff,1)){
    for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2.16,x/2.16]:[x/2.16,z/2.16]));
  }
};
const stone=()=>[0xbeb39d,0xada89a,0xc8bdac,0xc3bba9,0xb6ab98,0xa39585][Math.floor(rand()*6)];
box(0,-1.83,0,16.29,F+1.43,10.68,0x72675c);
box(0,F-.4,0,16.71,.224,11.11,0xd3c9b8);
box(0,F-.176,0,16.68,.176,11.08,oak);
box(0,H,0,2*X,.19,2*Z,0x5b3220);
for(const side of [false,true])for(const s of both){
  const U=side?Z:X,V=side?X:Z,n=side?3:5,pitch=2*U/n;
  const p=(u,y,d)=>side?[s*(V+d),y,-s*u]:[s*u,y,s*(V+d)];
  const block=(u,y,d,w,h,t,col)=>box(...p(u,y,d),side?t:w,h,side?w:t,col);
  const A=side?5.486:8.27;
  for(let row=0;row<9;row++){
    const y=F-.4-(row+1)*.403;
    for(let x=-A;x<A-.001;){
      const end=A-x<1.59?A:Math.min(A,x+.67+rand()*.82);
      block((x+end)/2,y, .945,end-x-.013,.388,.144+rand()*.037,stone());
      x=end;
    }
  }
  for(let j=0;j<=n;j++){
    const u=j*pitch-U;
    if(!side||j>0&&j<n){
      const [x,,z]=p(u,0,0);
      addPolyFrustum(b,{cx:x,cz:z,y0:F,y1:F+.176,r0:.369,r1:.328,hex:stone(),sides:12});
      addEntasisPillar(b,x,z,F+.176,H,.198,.212,.166,red,12);
    }
    if(j===n)continue;
    if(!side&&s===-1&&j===2)continue;
    const q=u+pitch/2;
    for(const y of [.071,.403,.85])block(q,F+y,.763,pitch,.079,.093,y===.403?jade:red);
    for(let k=0;k<8;k++){
      const v=u+pitch*k/8;
      block(v,F,.763,.054,k%4===0?1:.483,.066,k%4===0?oak:green);
      if(k%4===0)block(v,F+.97,.763,.119,.095,.119,gold);
      const a=p(v,F+.269,.792),c=p(v+pitch/16,F+.146,.792),d=p(v+pitch/8,F+.269,.792);
      bar(a,c,.026,jade);bar(c,d,.026,jade);
    }
  }
  for(const [j,col] of [green,jade,red,green,gold].entries()){
    block(0,H-.285+j*.289,.117+j*.151,2*U+.52,.163,.191,col);
  }
  for(let j=0;j<=n*3;j++){
    const u=j*pitch/3-U;
    for(let i=0;i<3;i++){
      const y=H-.264+i*.418,d=.175+i*.29;
      block(u,y,d,.234,.22,.78,green);
      block(u,y+.16,d,.463+i*.182,.136,.248,i===1?oak:jade);
      block(u,y+.06,d+.394,.127,.106,.02,gold);
    }
    bar(p(u,H-.19,0),p(u,E-.28,1.55),.105,green);
    if(j%3===0)for(const t of both)bar(p(u,H-.5,.086),p(u+t*.51,H+.066,.089),.081,jade);
  }
}
// Interior ceiling beams and ridge-end ornaments.
for(let i=0;i<=5;i++)box(i*2*X/5-X,H-.13,0,.262,.232,2*Z+.36,green);
for(let i=0;i<=3;i++)box(0,H-.17,i*2*Z/3-Z,2*X+.3,.157,.192,red);
templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak,rafters:48},false,10.39,7.26,peak);
for(const k of both){
  for(let i=0;i<8;i++){
    const t=i/7;
    box(k*(7.34+.32*t),peak+.084+.064*i,0,.443-.22*t,.098,.242-.116*t,0x41474b);
  }
  for(let j=-9;j<=9;j++){
    const t=Math.abs(j)/10;
    box(7.492*k,E+1.05,j*.346,.059,Math.max(.069,1.65*(1-t)**1.42),.34,red);
  }
}
// The landward flight runs to a break in the perimeter rail.
for(let i=0;i<18;i++)box(0,-.74,-5.66-.264*i,3.02,.74+(18-i)*F/18,.281,stone());
const stats=await exportHeritageGlb(b,{prefix:id,outPath});
const io=new NodeIO(),doc=await io.read(outPath);
stoneWash(doc,14,15,[.87,.52,.208]);
finishStone(doc);
const [body,roof]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
tileCourses(doc,roof,uv);
const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
const tex=body.getMaterial().getEmissiveTexture(),png=PNG.sync.read(tex.getImage());
for(let i=128;i<256;i++){
  png.data[i*4+1]*=.74;
  png.data[i*4+2]*=.53;
}
tex.setImage(PNG.sync.write(png));
for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]),[r,g]=color.getElement(i,[]);
  const u=Math.abs(x)>8.05?z:x;
  const base=y<F-.17;
  const [nx,ny,nz]=body.getAttribute('NORMAL').getElement(i,[]);
  const shade=Math.max(.18,.56+.24*ny+.25*nz-.18*nx);
  const stair=z<-5.53&&Math.abs(x)<1.6;
  const glow=stair?.35*r*shade:base?(.22+.72*Math.cos(u*1.206)**4)*Math.max(.12,1-y*.241)*r:
    (.009+.82*Math.max(r,g))*(.81+.19*Math.cos(x))*shade;
  wash.setElement(i,[Math.min(.99,glow),r>g*2?.75:.25]);
}
for(const p of [body,roof]){
  const c=p.getAttribute('COLOR_0');
  c.setArray(Uint8Array.from(c.getArray(),v=>Math.round(255*v))).setNormalized(true);
}
await doc.transform(weld());
await io.write(outPath,doc);
execFileSync('node_modules/.bin/gltfpack',['-i',outPath,'-o',outPath,'-kn','-km','-ke','-vp','16','-vt','16','-vn','8']);
markHeritageGlb(id, outPath);
console.log(id,stats.triangles,stats.maxY);
