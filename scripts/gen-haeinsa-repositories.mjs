// Haeinsa Janggyeong Panjeon. References on Commons: 합천 해인사 장경판전.jpg,
// 20170812.해인사 장경판전(Haeinsa Janggyeong Panjeon).02.jpg and
// Korea-Haeinsa-Tripitaka Koreana-01.jpg. Reconstructed estimates, no image reuse.
// Four axes fitted to OpenStreetMap contributor footprints in the game data.
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {tileCourses} from './lib/tile-courses.mjs';
import {weld} from '@gltf-transform/functions';
import {addBox,addQuad,addStrut,createHeritageBuilder,exportHeritageGlb} from './lib/heritage-park-kit.mjs';
import {stoneWash} from './lib/stone-wash.mjs';

const id='hapcheon-haeinsa-janggyeong';
const b=createHeritageBuilder({waterOpts:{rough:.85,metal:.015}});
const stone=0xb4aa96,wood=0x855c39,oak=0x684329,lime=0xead9b9,slate=0x5c6065;
const signs=[-1,1];
const block=(x,y,z,w,h,d,c)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c,0,{bottom:true});
const strut=(a,d,r,c)=>addStrut(b,a,d,r,c);
const uv=[];
function roofQuad(a,d,e,f,u,v,t,q){
  const n=b.buckets[1].pos.length;
  addQuad(b,a,d,e,f,0xffffff,1);
  if(b.buckets[1].pos.length!==n+12)throw Error('Degenerate tile panel');
  uv.push(...u,...v,...t,...q);
}

// Game terrain falls by about twelve metres from the uphill wall to the
// entrance. Adapt the courtyard in two flights with a broad middle landing.
for(const s of signs){
  for(const side of signs)for(let j=0;j<3;j++){
    const level=3.4-s*(4*j+(s>0?1:4))*.203;
    block(side*13.875,-3,s*(2.95+j*1.46),22.25,level+3,1.46,0xcbb696);
  }
  for(let i=0;i<12;i++){
    const z=s*(2.4+i*.365),y=3.4-s*(i+1)*.203;
    block(0,-3,z,5.5,y+3,.365,i%2?stone:0xbfb4a1);
  }
}
block(0,-3,0,50,6.4,4.44,0xc9b797);
for(const s of signs)block(0,-7,12*s,64,(s>0?.964:5.836)+7,11.1,0xa69d8c);

function hall(cx,cz,base,side){
  const count=side?2:15, bay=side?3.57:4.02, X=count*bay/2,Z=side?2.32:4.29;
  const roofX=X+(side?.96:1.73), roofZ=Z+(side?.95:1.74);
  const head=base+(side?3.14:3.92);
  const at=(x,y,z)=>side?[cx-z,y,cz+x]:[cx+x,y,cz+z];
  const box=(x,y,z,w,h,d,c)=>{const [u,,v]=at(x,y,z);block(u,y,v,side?d:w,h,side?w:d,c);};
  const bar=(a,d,r,c)=>strut(at(...a),at(...d),r,c);
  box(0,-5.92,0,2*X+1.24,base+5.72,2*Z+1.08,0x9b9080);
  box(0,base-.2,0,2*X+1.39,.2,2*Z+1.21,stone);
  const passage=!side && cz>0;
  if(passage){
    for(const k of signs){
      box(k*(X+1.8)/2,base,0,X-1.8,head-base,2*Z-.31,0x241a12);
      box(k*1.75,base,0,.14,head-base,2*Z,wood);
      for(let j=0;j<8;j++)box(k*1.66,base+.53+j*.33,0,.12,.12,2*Z,oak);
    }
    box(0,head-.47,0,3.71,.57,2*Z,oak);
  }else box(0,base,0,2*X-.11,head-base,2*Z-.31,0x241a12);
  for(const s of signs){
    box(s*X,base,0,.18,head-base,2*Z,wood);
    for(let j=0;j<2;j++){
      box(s*X,base+.31,(j-.5)*Z,.23,head-base-.5,Z-.26,lime);
    }
    for(let j=0;j<=count;j++){
      const x=-X+j*bay;
      box(x,base,s*Z,.36,.32,.44,stone);
      box(x,base+.32,s*Z,.29,head-base-.06,.355,j%3?wood:oak);
      box(x,head-.16,s*Z,.51,.28,.55,oak);
    }
    for(let j=0;j<count;j++){
      const x=-X+(j+.5)*bay;
      const face=(dx,y,w,h,z,c)=>{
        const p=(u,v)=>at(x+u,v,s*(Z+z));
        addQuad(b,p(dx-w/2,y),p(dx+w/2,y),p(dx+w/2,y+h),p(dx-w/2,y+h),c);
      };
      if(passage && j===7){
        for(let k=-10;k<10;k++){
          const top=i=>at(i*.167,head-.39,s*Z);
          const arch=i=>at(i*.167,base+1.79+1.48*Math.sqrt(Math.max(0,1-(i/10)**2)),s*Z);
          addQuad(b,arch(k),arch(k+1),top(k+1),top(k),wood);
          strut(arch(k),arch(k+1),.067,0xae865c);
        }
        for(const d of signs)box(d*1.735,base,s*Z,.18,head-base,.22,wood);
        continue;
      }
      if(!side && j===7){
        box(x,base,s*Z,bay-.28,head-base,.18,oak);
        for(let k=0;k<16;k++)face((k-7.5)*.196,base+.07,.186,2.93,.102,k%2?wood:0x906744);
        for(const t of signs){
          for(const y of [.45,1.53,2.72])face(t*.79,base+y,1.52,.118,.112,oak);
          box(x+t*.137,base+1.23,s*(Z+.13),.069,.254,.058,0x2a251e);
        }
        face(0,head-.63,2.07,.52,.108,0x392819);
        continue;
      }
      box(x,base+.08,s*(Z-.065),bay-.28,head-base-.16,.12,wood);
      // The larger opening is low on the south wall and high on the north.
      for(let k=0;k<2;k++){
        const large=(s>0)===(k===0),w=bay*(large?.73:.46),h=(large?1.25:.68)*(side?.81:1);
        const y=base+(k===0?.49:side?1.89:2.23);
        if(k===1)face(0,base+(side?1.63:2.04),bay-.32,side?1.34:1.69,.008,lime);
        face(0,y-.084,w+.17,h+.168,.019,oak);
        face(0,y,w,h,.031,0x251e18);
        const n=large?18:12;
        for(let i=0;i<n;i++)face(w*((i+.5)/n-.5),y+.006,.068,h-.012,.057,i%3?0xab8152:0x997348);
        for(const t of signs)face(t*(w+.07)/2,y-.066,.074,h+.12,.079,wood);
      }
    }
    box(0,head-.12,s*Z,2*X+.45,.26,.46,oak);
    box(0,head+.13,s*Z,2*X+.59,.24,.63,wood);
  }
  // Hipped roofs, swept corners and rounded ends of the exposed rafters.
  const eave=head+.63, peak=base+(side?5.34:8.08),ridgeX=roofX-roofZ;
  const height=(u,t)=>eave+.65*Math.abs(u)**5+(peak-eave-.45*Math.abs(u)**5)*(1-t)**1.53;
  for(const s of signs){
    const p=(u,t)=>at(u*(ridgeX+roofZ*t),height(u,t),s*t*roofZ);
    for(let i=-10;i<10;i++){
      const u=i/10,v=(i+1)/10;
      const tex=(x,t)=>[x*(ridgeX+t*roofZ)/2.32,t*roofZ/2.32];
      for(let j=0;j<6;j++){
        const a=j/6,d=(j+1)/6;
        roofQuad(p(u,a),p(v,a),p(v,d),p(u,d),tex(u,a),tex(v,a),tex(v,d),tex(u,d));
      }
      const drop=q=>[q[0],q[1]-.224,q[2]];
      addQuad(b,p(u,1),p(v,1),drop(p(v,1)),drop(p(u,1)),slate);
      addQuad(b,drop(p(u,1)),drop(p(v,1)),at(v*X,head+.138,s*Z),at(u*X,head+.138,s*Z),oak);
    }
    const hip=(t,z)=>at(s*(ridgeX+t*roofZ),height(1,t),z*t*roofZ);
    for(let j=0;j<6;j++){
      const a=Math.max(.001,j/6),d=(j+1)/6;
      roofQuad(hip(a,-1),hip(a,1),hip(d,1),hip(d,-1),[-a,a],[a,a],[d,d],[-d,d]);
      for(const k of signs)strut(hip(a,k),hip(d,k),.14,slate);
    }
    const n=side?8:38;
    for(let i=-n;i<=n;i++){
      const u=i/n;
      bar([u*roofX,height(u,1)-.27,s*roofZ],[u*X,head+.22,s*Z],.074,0x966c45);
    }
  }
  for(let i=-8;i<8;i++)bar([ridgeX*i/8,height(i/8,0)+.085,0],[ridgeX*(i+1)/8,height((i+1)/8,0)+.085,0],.177,slate);
}
hall(0,12,1.38,false);
hall(0,-12,6.25,false);
for(const s of signs)hall(28.11*s,0,4.52,true);
// The outer entrance and Sudarajang have different inscriptions (20170812
// courtyard views 03 and 04). Keep a continuous path under both lintels.
function entrance(){
  block(0,-8.9,19.7,62,9.864,4.3,0x968a75);
  for(const k of signs){
    block(k*16.45,.964,20.33,29.1,1.83,.52,0xb0946d);
    block(k*16.45,2.79,20.33,29.28,.19,.81,slate);
    for(let i=0;i<7;i++)block(k*16.45,1.18+i*.231,20.33,29.1,.047,.563,wood);
    for(const z of [19.42,21.24]){
      block(k*1.79,.964,z,.37,3.58,.37,oak);
      block(k*1.79,3.96,z,.56,.35,.53,wood);
      block(k*1.79,4.31,z,.83,.22,.82,oak);
    }
    block(k*1.79,1,20.33,.26,3.34,2.07,wood);
    block(0,3.82,20.33+k*.93,4.18,.59,.28,wood);
    for(let j=0;j<4;j++){
      const p=(x,t)=>[x,4.57+1.31*(1-t)**1.54+.26*(x/2.93)**4,20.33+k*t*1.91];
      for(let i=-5;i<5;i++){
        const a=i*.586,d=(i+1)*.586,t=j/4,q=(j+1)/4;
        roofQuad(p(a,t),p(d,t),p(d,q),p(a,q),[a/2,t],[d/2,t],[d/2,q],[a/2,q]);
      }
      strut(p(2.93,j/4),p(2.93,(j+1)/4),.093,slate);
      strut(p(-2.93,j/4),p(-2.93,(j+1)/4),.093,slate);
    }
    for(let j=-10;j<=10;j++)strut([j*.279,4.49+.26*(j/10)**4,20.33+k*1.91],[j*.206,4.48,20.33+k*.91],.075,wood);
  }
  block(0,4.35,20.33,4.15,.29,2.61,wood);
  block(0,5.83,20.33,6.02,.23,.28,slate);
  for(let i=0;i<50;i++)block(0,-11,21.97+.24*i,4.38,11.964-(i+1)*.20,.24,i%3?stone:0xa99c87);
}
entrance();
// Horizontal courses on the exposed lower retaining wall. Split the
// courses at the stairs so they cannot intersect the approach.
for(const s of signs){
  for(let i=0;i<12;i++){
    const a=2.21,w=28.78;
    const p=(x,y)=>[s*x,y,21.884];
    addQuad(b,p(a,.943-i*.702),p(a+w,.943-i*.702),p(a+w,.26-i*.702),p(a,.26-i*.702),
      [0xa8a08e,0xafa595,0x9c9788][i%3]);
    for(let j=0;j<13;j++){
      const x=2.63+j*2.14+(i%2)*1.04;
      addQuad(b,[s*x,.943-i*.702,21.898],[s*(x+.022),.943-i*.702,21.898],[s*(x+.022),.26-i*.702,21.898],[s*x,.26-i*.702,21.898],0x7b7268);
    }
  }
}

for(const [z,y,w,h] of [[21.451,3.72,2.36,.72],[16.53,4.72,2.36,.52],[7.48,4.72,2.36,.52],[-7.52,9.53,2.07,.52]]){
  block(0,y-.052,z-.031,w+.108,h+.104,.07,oak);
  addQuad(b,[-w/2,y,z+.01],[w/2,y,z+.01],[w/2,y+h,z+.01],[-w/2,y+h,z+.01],0xffffff,2);
}
const outPath='public/models/heroes/'+id+'.glb';
const stats=await exportHeritageGlb(b,{prefix:id,outPath});
const io=new NodeIO(),doc=await io.read(outPath);
stoneWash(doc,15,40,[.39,.31,.23]);
const [body,roof]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0');
for(let i=0;i<pos.getCount();i++){
  const [x,y,z]=pos.getElement(i,[]);
  const gain=y<.5?.055:Math.abs(z)>17?.26:.43+.45*Math.exp(-Math.abs(x)/4);
  wash.setElement(i,[Math.max(.006,Math.min(.99,wash.getElement(i,[])[0]*gain)),.5]);
}
tileCourses(doc,roof,uv);
const plaque=doc.getRoot().listMeshes()[2].listPrimitives()[0];
const names=['經藏大萬八','藏羅多修','藏羅多修','殿寶法'];
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 384 384"><rect width="384" height="384" fill="#34261f"/>'+names.map((name,i)=>
  '<text x="192" y="'+(73+i*96)+'" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" font-size="68" fill="#e2c083">'+name+'</text>').join('')+'</svg>';
const lettering=doc.createTexture('Hall names').setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png');
plaque.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(
  new Float32Array(names.flatMap((_,i)=>i===2?[1,(i+1)/4,0,(i+1)/4,0,i/4,1,i/4]:[0,(i+1)/4,1,(i+1)/4,1,i/4,0,i/4]))));
plaque.getMaterial().setBaseColorTexture(lettering).setEmissiveTexture(lettering).setEmissiveFactor([.22,.17,.11]);
for(const prim of [body,roof]){
  const color=prim.getAttribute('COLOR_0');
  color.setArray(Uint8Array.from(color.getArray(),v=>Math.round(v*255))).setNormalized(true);
}
wash.setArray(Uint16Array.from(wash.getArray(),v=>Math.round(v*65535))).setNormalized(true);
await doc.transform(weld());
await io.write(outPath,doc);
console.log(stats);
