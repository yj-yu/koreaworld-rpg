// Buseoksa Muryangsujeon. Estimated from the OpenStreetMap roof outline and
// Commons Muryangsujeon2.jpg, 영주부석사무량수전과부석.jpg, 영주부석사무량수전외부공포.jpg.
// Generated surfaces only. No photographic textures.
import {PNG} from 'pngjs';
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import {addBox,addQuad,addStrut,addEntasisPillar,createHeritageBuilder,exportHeritageGlb} from './lib/heritage-park-kit.mjs';
import {stoneWash} from './lib/stone-wash.mjs';
import {tileCourses} from './lib/tile-courses.mjs';

const id='yeongju-buseoksa-muryangsujeon';
const b=createHeritageBuilder({waterOpts:{rough:.85,metal:.015}});
const stone=0xbdb29c, oak=0x75452e, pine=0x96603c, shadow=0x4c3024, ochre=0xc77b38, lime=0xd7cbb0, slate=0x48494b;
const signs=[-1,1], xs=[-9.5,-5.96,-2.1,2.1,5.96,9.5], zs=[-5.65,-1.92,1.92,5.65];
const box=(x,y,z,w,h,d,c)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c,0,{bottom:true});
const bar=(a,d,r,c)=>addStrut(b,a,d,r,c);
const floor=1.2,head=floor+4.1;
// The 10 m terrain pad in korea-atlas levels the hall and the three stairs.
box(0,-3,-.75,24.1,3.96,15.1,0x958977);
box(0,.96,-.75,24.1,.24,15.1,stone);
for(let row=0;row<3;row++){
  const n=row%2?13:14;
  for(let i=0;i<n;i++){
    const x=(i+.5)*24.1/n-12.05;
    box(x,.64-row*.32,6.818,24.1/n-.018,.305,.09,[stone,0xa79985,0xb4a993][(i+row)%3]);
  }
}
for(const x of [-7.7,0,7.7]){
  const width=x?2.32:3.56;
  for(let i=0;i<5;i++){
    box(x,-1,6.96+i*.32,width,2.025-.2*i,.32,i%2?stone:0xb5ab98);
  }
  for(const s of signs){
    const u=x+s*(width/2+.113);
    bar([u,1.26,6.78],[u,.09,8.44],.132,stone);
  }
}
for(const s of signs)box(s*11.48,-3,7.55,1.14,4.2,1.5,stone);

// Plaster backing, ochre upper panels and individual bracket arms over posts.
box(0,floor,0,18.96,3.19,11.25,lime);
box(0,floor+3.19,0,18.96,1.88,11.25,ochre);
function post(x,z,side){
  box(x,floor,z,.86,.18,.86,stone);
  addEntasisPillar(b,x,z,floor+.18,head-.04,.276,.323,.224,oak,14);
  const sx=side?Math.sign(x):0,sz=side?0:Math.sign(z);
  for(let j=0;j<3;j++){
    const y=head-.19+j*.33, span=.78+j*.52;
    box(x,y,z,side?.41:span,.2,side?span:.41,pine);
    box(x+sx*j*.21,y+.18,z+sz*j*.21,side?span:.26,.18,side?.26:span,oak);
    for(const k of signs){
      const d=k*(span-.3)/2;
      box(x+(side?0:d),y+.18,z+(side?d:0),.27,.16,.27,shadow);
    }
  }
  bar([x,head-.28,z],[x+sx*1.48,head+.95,z+sz*1.48],.119,pine);
}
for(const s of signs){
  for(const x of xs)post(x,s*5.65,false);
  for(const z of zs.slice(1,-1))post(s*9.5,z,true);
  for(const y of [floor+.21,floor+3.1,head+.75]){
    box(0,y,s*5.65,19.5,.19,.32,oak);
    box(s*9.5,y,0,.32,.19,11.7,oak);
  }
  for(const t of signs){
    const x=s*11.65,z=t*7.96;
    box(x,floor-.08,z,.54,.25,.54,stone);
    addEntasisPillar(b,x,z,floor+.17,head+1.72,.135,.144,.125,shadow,10);
    box(x,head+1.6,z,.39,.35,.39,oak);
  }
}
// Framed west door and east slatted screen under the overhang.
box(-9.53,floor+.4,0,.17,2.7,1.84,oak);
box(-9.62,floor+.41,0,.08,2.49,1.52,pine);
for(let j=0;j<6;j++)box(-9.68,floor+.42,-.62+j*.248,.06,2.33,.238,j%2?oak:0x855436);
box(9.52,floor+.43,3.78,.18,1.84,3.15,shadow);
for(let j=0;j<10;j++)box(9.65,floor+.48+j*.187,3.78,.15,.075,3.12,pine);
for(const z of [2.24,3.27,4.3,5.33])box(9.69,floor+.43,z,.12,1.87,.1,oak);
// Three leaves in each outer opening, four in the middle. Thin wooden grille
// strips over paper and recessed lower kick panels.
const face=(x,y,z,w,h,c)=>addQuad(b,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c);
for(let i=0;i<5;i++){
  const n=i===2?4:3,w=(xs[i+1]-xs[i]-.48)/n;
  for(let j=0;j<n;j++){
    const x=xs[i]+.24+j*w;
    box(x+w/2,floor+.4,5.67,w-.015,2.7,.135,shadow);
    face(x+.063,floor+.48,5.75,w-.126,.39,pine);
    face(x+.066,floor+.95,5.75,w-.132,2.05,0xa89c7c);
    for(let k=1;k<9;k++)face(x+.054+k*(w-.13)/9,floor+.95,5.767,.028,2.05,oak);
    for(let k=1;k<17;k++)face(x+.061,floor+.94+k*.121,5.78,w-.122,.026,shadow);
    for(const y of [.93,2.19,2.58,2.98])box(x+w/2,floor+y,5.77,w,.058,.07,oak);
    box(x+w*.81,floor+1.24,5.82,.087,.134,.06,0x322a24);
  }
}
// Curved paljak slopes with a vertical gable above each half hip.
const uv=[], E=12.45, D=8.65, G=9.32, split=.5;
const rise=(u,t)=>head+1.22+.91*u**6+(4.31-.52*u**6)*(1-t)**1.48;
const span=t=>G+Math.max(0,2*t-1)*(E-G);
function panel(a,d,e,f,side=false){
  addQuad(b,a,d,e,f,0xffffff,1);
  for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2.32,x/2.32]:[x/2.32,z/2.32]));
}
const lower=([x,y,z],h=.24)=>[x,y-h,z];
for(const s of signs){
  const p=(u,t)=>[u*span(t),rise(u,t),s*D*t];
  const hip=(t,u)=>[s*span(t),rise(1,t)-.42*(1-u*u)*(2*t-1),u*D*t];
  for(let i=-12;i<12;i++){
    const u=i/12,v=(i+1)/12;
    for(let j=0;j<8;j++){
      const a=j/8,d=a+.125;
      panel(p(u,a),p(v,a),p(v,d),p(u,d));
      if(a>=split)panel(hip(a,u),hip(a,v),hip(d,v),hip(d,u),true);
    }
    for(const side of [true,false]){
      const edge=k=>side?hip(1,k):p(k,1);
      const inner=k=>side?[9.5*s,head+.95,k*5.65]:[k*9.5,head+.95,s*5.65];
      addQuad(b,edge(u),edge(v),lower(edge(v)),lower(edge(u)),slate);
      addQuad(b,lower(edge(u)),lower(edge(v)),inner(v),inner(u),pine);
      for(let k=0;k<3;k++){
        const q=u+k/36;
        bar(lower(edge(q),.31),inner(q),.069,oak);
        bar(lower(edge(q),.145),lower(edge(q+.026),.145),.051,0x777570);
      }
    }
  }
  for(const k of signs)for(let j=0;j<8;j++){
    const a=j/8,d=a+.125;
    const g=t=>[s*span(t),rise(1,t),k*D*t];
    bar(g(a),g(d),.153,slate);
    if(a<split)addQuad(b,g(a),g(d),[s*G,head+.93,k*D*d],[s*G,head+.93,k*D*a],shadow);
  }
}
for(let i=-12;i<12;i++){
  const crown=j=>[G*j/12,rise(j/12,0)+.083,0];
  bar(crown(i),crown(i+1),.19,0x756b5a);
}
box(0,head-.63,5.96,2.15,.86,.2,shadow);
addQuad(b,[-1,head-.57,6.07],[1,head-.57,6.07],[1,head+.17,6.07],[-1,head+.17,6.07],0xffffff,2);
const outPath='public/models/heroes/'+id+'.glb';
const stats=await exportHeritageGlb(b,{prefix:id,outPath});
const io=new NodeIO(),doc=await io.read(outPath);
stoneWash(doc,14,17,[.49,.307,.155]);
const [body,roof]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0');
for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  const gain=y<.5?.055:Math.abs(z)>17?.26:.43+.45*Math.exp(-Math.abs(x)/4);
  wash.setElement(i,[Math.max(.006,Math.min(.99,wash.getElement(i,[])[0]*gain)),.5]);
}
// Vertical grain for the turned columns, horizontal grain for beams.
const grain=new PNG({width:128,height:128});
for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const wave=i+.8*Math.sin(j*Math.PI/32)+.4*Math.cos(j*Math.PI/16);
  const v=Math.round(238+8*Math.sin(wave*Math.PI/4)+5*Math.cos(wave*Math.PI/2)-(i*17+j*19)%8);
  grain.data.set([v,v-1,v-3,255],(j*128+i)*4);
}
const grainUV=[],normal=body.getAttribute('NORMAL');
for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]),[u,v,w]=normal.getElement(i,[]).map(Math.abs);
  const run=u>w?z:x;
  grainUV.push(...(v>.7?[x,z]:y>head-.3?[y,run/2]:[run,y/2]));
}
body.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0])
  .setArray(new Float32Array(grainUV)));
body.getMaterial().setBaseColorTexture(doc.createTexture('Timber grain')
  .setImage(PNG.sync.write(grain)).setMimeType('image/png')).getBaseColorTextureInfo().setTexCoord(1);
tileCourses(doc,roof,uv);
const plaque=doc.getRoot().listMeshes()[2].listPrimitives()[0];

const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128" viewBox="0 0 384 96"><rect width="384" height="96" fill="#34261f"/>'+
  '<text x="192" y="73" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" font-size="68" fill="#e2c083">殿壽量無</text></svg>';
const lettering=doc.createTexture('Hall names').setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png');
plaque.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(
  new Float32Array([0,1,1,1,1,0,0,0])));
plaque.getMaterial().setBaseColorTexture(lettering).setEmissiveTexture(lettering).setEmissiveFactor([.22,.17,.11]);
for(const prim of [body,roof]){
  const color=prim.getAttribute('COLOR_0');
  color.setArray(Uint8Array.from(color.getArray(),v=>Math.round(v*255))).setNormalized(true);
}
wash.setArray(Uint16Array.from(wash.getArray(),v=>Math.round(v*65535))).setNormalized(true);
await doc.transform(weld());
await io.write(outPath,doc);
console.log(stats);

await import('./gen-haeinsa-repositories.mjs');
