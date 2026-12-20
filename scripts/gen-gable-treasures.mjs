// Heritage references: Wikimedia Commons 강릉 임영관 삼문 01, 02 and 03,
// 강진무위사극락전, 강진무위사극락전의분합문, 강진무위사극락전측면1.
// Centres and local axes fitted to OSM stock buildings via dump-korea-buildings.
// Bay widths, bracket profiles, timber colouring and illumination are estimates.
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { createHeritageBuilder, exportHeritageGlb, addEntasisPillar, addPolyFrustum, addBox, addQuad, addStrut } from './lib/heritage-park-kit.mjs';
import { stoneWash } from './lib/stone-wash.mjs';

const timber=0x815034, light=0xa56940, dark=0x55311f, ochre=0xe1ad58, stone=0xa19886;
const signs=[-1,1];
for(const hall of [false,true]){
  const id=hall?'gangjin-muwisa-geungnakbojeon':'gangneung-imyeonggwan-gate';
  const b=createHeritageBuilder({emissive:[.86,.55,.23]});
  const box=(x,y,z,w,h,d,hex,k=0)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,hex,k,{bottom:true});
  const beam=(p,q,r,c)=>addStrut(b,p,q,r,c);
  const bay=hall?3.8:4.15, X=1.5*bay, Z=hall?3.85:2.42;
  const deck=hall?.94:.14, head=deck+(hall?3.32:3.04);
  const width=hall?8:8.46, depth=hall?5.86:4.42;
  const eave=head+1.02, peak=eave+(hall?2.68:2.22);
  const posts=[-X,-bay/2,bay/2,X];
  const roof=(x,z)=>eave+.34*(x/width)**2+(peak-eave)*(1-Math.abs(z)/depth)**1.38;

  // Granite terrace, with split courses and a stair on the centre line.
  box(0,-2.8,0,2*X+1.6,deck+2.76,2*Z+1.5,stone);
  box(0,deck-.05,0,2*X+1.84,.05,2*Z+1.75,0xc6b9a0);
  if(hall){
    for(let i=0;i<3;i++) for(let j=-6;j<=6;j++){
      box(j*.99+(i%2?.12:0),i*.3,Z+.76,.974,.29,.13,(i+j)%2?0xb7aa90:stone);
    }
    for(let i=0;i<6;i++) box(0,-1,Z+1+i*.33,3.16,1+deck-i*.16,.34,i%2?stone:0xc2b39d);
    for(const s of signs) beam([s*1.62,deck+.1,Z+.86],[s*1.62,.13,Z+2.93],.16,stone);
  }
  function post(x,z){
    addPolyFrustum(b,{cx:x,cz:z,y0:deck,y1:deck+.21,r0:.39,r1:.33,sides:12,hex:stone});
    addEntasisPillar(b,x,z,deck+.21,head,.24,.267,.216,timber,14);
    // Two stepped bracket arms interlock over the bearing block.
    box(x,head-.14,z,.55,.28,.55,dark);
    for(let i=0;i<3;i++){
      const y=head+.14+i*.24;
      box(x,y,z,.96+i*.5,.13,.26,i===1?timber:light);
      box(x,y+.09,z,.24,.15,.86+i*.55,dark);
      for(const s of signs){
        box(x+s*(.36+i*.23),y+.13,z,.23,.12,.3,timber);
        beam([x,y,z+s*.26],[x,y+.2,z+s*(.53+i*.25)],.102,light);
      }
    }
  }
  for(const s of signs){
    for(const x of posts) post(x,s*Z);
    box(0,head-.18,s*Z,2*X+.28,.25,.25,dark);
    box(0,head+.78,s*Z,2*X+1.65,.27,.32,timber);
    box(0,head+.72,s*(Z+.83),2*X+1.52,.25,.24,light);
    for(const x of posts){
      for(const side of signs){
        beam([x,head+.35,s*(Z+.6)],[x+side*.63,head+.79,s*(Z+.86)],.097,timber);
      }
      box(x,head+.94,s*Z,.37,roof(x,Z)-head-1.05,.37,light);
    }
  }
  for(const x of posts) box(x,head+.43,0,.23,.26,2*Z+1.5,timber);
  for(const x of posts){
    box(x,head+.11,0,.33,.33,2*Z+.42,dark);
    box(x,head+.42,0,.28,peak-head-.7,.28,timber);
    for(const s of signs) beam([x,head+.52,s*Z],[x,peak-.35,0],.15,light);
  }
  if(!hall){
    // Three pairs of plank leaves, including paired projecting wooden pivots.
    for(const x of posts) box(x,deck,0,.38,head-deck+.33,.38,timber);
    for(const cx of [-bay,0,bay]){
      for(let j=0;j<16;j++){
        const x=cx+(j-7.5)*(bay-.38)/16;
        box(x,deck+.075,0,(bay-.38)/16-.009,2.48,.15,[0x925838,0x925e40,0x895539][j%3]);
      }
      for(const h of [.21,1.3,2.37]) box(cx,deck+h,-.12,bay-.38,.132,.11,dark);
      for(const s of signs){
        box(cx+s*.057,deck+.08,.095,.077,2.5,.06,dark);
        const x=cx+s*(bay/2-.36);
        box(x,deck+.015,0,.25,.28,.93,light);
        for(let i=0;i<10;i++){
          const pt=t=>[x+.13,deck+.15+.128*Math.sin(t*.55),.38+.123*Math.cos(t*.55)];
          beam(pt(i),pt(i+1),.016,dark);
        }
      }
      box(cx,deck+2.56,0,bay,.25,.35,dark);
      for(let j=-9;j<=9;j++) box(cx+j*.19,deck+2.8,0,.076,.39,.13,timber);
    }
  }else{
    // Close the gable under the recessed roof. Vertical boards behind the truss.
    for(const side of signs){
      for(let j=-15;j<=15;j++){
        const z=Z*j/15.5;
        box(side*(X-.11),head,z,.14,roof(X,z)-head-.15,2*Z/31,j%2?timber:light);
      }
      box(side*X,head+.67,0,.24,.23,2*Z,dark);
    }
    // Ochre gable walls and the three frontal bays of folding lattice doors.
    box(0,deck,-Z,2*X,head-deck,.16,ochre);
    for(const s of signs){
      box(s*X,deck,0,.16,head-deck,2*Z,ochre);
      for(const z of [-Z/3,Z/3]) post(s*X,z);
      for(const h of [.26,1.63,3.1]) box(s*X,deck+h,0,.25,.13,2*Z,timber);
      for(let i=-2;i<=2;i++){
        box(s*(X+.2),deck+1.12,i*1.46,.18,.46,.19,0x273d70);
        box(s*(X+.2),deck+1.55,i*1.46,.2,.21,.21,0xb23023);
      }
    }
    for(const cx of [-bay,0,bay]){
      const w=(bay-.38)/4;
      for(let j=0;j<4;j++){
        const x=cx+(j-1.5)*w;
        box(x,deck,Z,w-.012,2.84,.14,dark);
        box(x,deck+.12,Z+.08,w-.14,.41,.055,light);
        box(x,deck+.65,Z+.08,w-.11,2.03,.04,0xc3ae86,2);
        for(let i=0;i<5;i++) box(x+(i-2)*.164,deck+.63,Z+.12,.032,2.08,.035,timber);
        for(let i=0;i<=10;i++) box(x,deck+.65+i*.202,Z+.12,w-.09,.035,.035,timber);
        for(let i=0;i<5;i++) for(const s of signs)
          beam([x-s*.33,deck+.65+i*.404,Z+.13],[x+s*.33,deck+1.054+i*.404,Z+.13],.022,dark);
      }
      box(cx,deck+2.84,Z,bay-.28,.32,.19,timber);
    }
  }
  // Curved gable covering. End tiles rise with the eave, not a straight chord.
  const count=52, segments=6;
  for(const s of signs){
    for(let i=0;i<count;i++){
      const x=(i/count*2-1)*width, dx=2*width/count;
      for(let j=0;j<segments;j++){
        const z=depth*j/segments, dz=depth/segments;
        const p=(u,v,h=0)=>[u,roof(u,v)+h,s*v];
        const quad=(h,c)=>addQuad(b,p(x,z,h),p(x+dx,z,h),p(x+dx,z+dz,h),p(x,z+dz,h),c);
        quad(0,i%2?0x454b50:0x40454c);
        quad(-.18,0x946944);
        for(const side of signs)
          addQuad(b,p(x,z,.08),p(x+side*.059,z),p(x+side*.059,z+dz),p(x,z+dz,.08),0x777977);
        if(j>=3) beam(p(x,z,-.22),p(x,z+dz,-.22),.088,light);
        if(i===0||i===count-1){
          const end=i===0?-width:width;
          beam(p(end,z,-.14),p(end,z+dz,-.14),.21,dark);
          beam(p(end,z,.08),p(end,z+dz,.08),.104,0x30343a);
        }
      }
      const y=roof(x,depth),z=s*depth;
      box(x+dx/2,y-.192,z,dx,.19,.09,dark);
      beam([x,y-.028,z],[x,y-.028,z+s*.096],.096,0xc2b6a0);
      if(s>0) beam([x,roof(x,0)+.06,0],[x+dx,roof(x+dx,0)+.06,0],.19,0x30363a);
    }
  }
  if(hall){
    box(0,head-.56,Z+.24,2.44,.67,.18,dark);
    // The dedicated panel uses a right-to-left inscription. Do not reproduce
    // temporary festival banners visible in some photographs.
    addQuad(b,[-1.17,head-.52,Z+.34],[1.17,head-.52,Z+.34],
      [1.17,head+.07,Z+.34],[-1.17,head+.07,Z+.34],0xffffff,1);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  console.log(id,await exportHeritageGlb(b,{prefix:id,outPath}));
  const io=new NodeIO(),doc=await io.read(outPath);
  stoneWash(doc,peak+.6,12,[.64,.46,.29]);
  if(hall){
    const plaque=doc.getRoot().listMeshes()[1].listPrimitives()[0];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" fill="#402514"/><rect x="5" y="5" width="502" height="118" fill="none" stroke="#be995d" stroke-width="3"/><text x="256" y="100" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" font-size="98" letter-spacing="12" fill="#f2d086">殿寶樂極</text></svg>';
    const image=await sharp(Buffer.from(svg)).png().toBuffer();
    const texture=doc.createTexture('Hall plaque').setImage(image).setMimeType('image/png');
    plaque.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2')
      .setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Float32Array([0,1,1,1,1,0,0,0])));
    plaque.getMaterial().setName('Plaque').setMetallicFactor(0).setRoughnessFactor(.7)
      .setBaseColorTexture(texture).setEmissiveTexture(texture).setEmissiveFactor([.45,.35,.26]);
  }
  // The roof tiles are lit indirectly, below the brightness of the timber.
  const wood=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const position=wood.getAttribute('POSITION'),wash=wood.getAttribute('TEXCOORD_0');
  for(let i=0;i<position.getCount();i++){
    const [x,y,z]=position.getElement(i,[]);
    if(Math.abs(z)<=depth+.1 && y>=roof(x,z)-.04){
      wash.setElement(i,[Math.max(1/256,wash.getElement(i,[])[0]*.28),.5]);
    }
  }
  // Linear RGB and the one-dimensional wash fit standard normalized GLB attributes.
  for(const mesh of doc.getRoot().listMeshes()) for(const prim of mesh.listPrimitives()){
    const rgb=prim.getAttribute('COLOR_0'),uv=prim.getAttribute('TEXCOORD_0');
    rgb.setArray(Uint8Array.from(rgb.getArray(),v=>Math.round(v*255))).setNormalized(true);
    if(uv) uv.setArray(Uint16Array.from(uv.getArray(),v=>Math.round(v*65535))).setNormalized(true);
  }
  await io.write(outPath,doc);
}
