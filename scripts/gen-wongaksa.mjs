// Wongaksa Pagoda (1467), Tapgol Park. Elevations from Commons Wongaksa01.jpg
// and Tapgol_Park_Pagoda.jpg. Estimated mouldings, glass enclosure and light.
// The 12 m marble monument stands on a separate modern conservation plinth.
import { stoneWash } from './lib/stone-wash.mjs';
import { NodeIO } from '@gltf-transform/core';
import { createHeritageBuilder, exportHeritageGlb, addBox, addQuad, addStrut } from './lib/heritage-park-kit.mjs';

const b=createHeritageBuilder({emissive:[.85,.72,.51]});
const box=(...args)=>addBox(b,...args);
const pale=0xd2c9b6, marble=0xb9b09e, recess=0x80786b, edge=0xe5ddca;
const steel=0x3e5057;
const square=[[-1,1],[1,1],[1,-1],[-1,-1]];
const cross=[[-.53,1],[.53,1],[.53,.53],[1,.53],[1,-.53],[.53,-.53],
  [.53,-1],[-.53,-1],[-.53,-.53],[-1,-.53],[-1,.53],[-.53,.53]];
// Join successive contour rings, including the undersides of the projecting eaves.
function profile(plan, rings) {
  const pt=([x,z],[y,r,,lift=0])=>[x*r,y+lift*(Math.abs(x*z)),z*r];
  for(let i=1;i<rings.length;i++){
    for(let j=0;j<plan.length;j++){
      const u=plan[j],v=plan[(j+1)%plan.length];
      addQuad(b,pt(u,rings[i-1]),pt(v,rings[i-1]),pt(v,rings[i]),pt(u,rings[i]),rings[i][2]);
    }
  }
}
box(-4.6,4.6,-2,.2,-4.6,4.6,0x706e68);
box(-4.35,4.35,.2,.38,-4.35,4.35,0xa0998e);
box(-2.7,2.7,.38,.55,-2.7,2.7,marble);
let y=.55;
for(let i=0;i<3;i++){
  const r=2.25-i*.14;
  profile(cross,[[y,r],[y+.09,r,pale],[y+.14,r-.12,marble],[y+.42,r-.12,recess],
    [y+.5,r,pale],[y+.58,r,marble],[y+.6,r-.14,pale]]);
  for(let face=0;face<4;face++){
    const point=(u,v,d)=>[[u,v,d],[d,v,-u],[-u,v,-d],[-d,v,u]][face];
    for(let j=-4;j<=4;j++){
      const center=j*r*.104;
      for(let k=0;k<8;k++){
        const petal=t=>point(center+.096*Math.cos(t*Math.PI/4),y+.28+.133*Math.sin(t*Math.PI/4),r-.115);
        b.pushTri(0,petal(k),petal(k+1),point(center,y+.29,r-.05),k%2?pale:marble);
      }
    }
  }
  y+=.6;
}
for(let i=0;i<10;i++){
  const lower=i<3, plan=lower?cross:square;
  const r=lower?1.83-i*.255:1.035-(i-3)*.067;
  const h=lower?1.44:.84, cap=y+h;
  const next=i===2?1.035:r-(lower?.255:.067);
  const eave=r*1.13;
  profile(plan,[[y,r],[y+h*.06,r,pale],[y+h*.12,r*.93,marble],
    [y+h*.59,r*.93,marble],[y+h*.63,r,pale],[y+h*.69,r,recess],
    [y+h*.73,eave,marble,.055],[y+h*.79,eave,edge,.055],
    [y+h*.94,r*.85,marble],[cap,r*.85,pale],[cap,next,marble]]);
  // Pilasters and recessed relief frames, repeated on all four elevations.
  for(let face=0;face<4;face++){
    const point=(u,v,d)=>[[u,v,d],[d,v,-u],[-u,v,-d],[-d,v,u]][face];
    const span=r*(lower?.46:.87), d=r*.935;
    for(const side of [-1,1]){
      const u=side*span;
      addStrut(b,point(u,y+h*.1,d),point(u,y+h*.64,d),r*.054,pale);
      addStrut(b,point(u,y+h*.51,d),point(u,y+h*.74,eave),r*.048,edge);
    }
    for(let k=-1;k<=1;k++){
      const u=k*span*.59,w=span*.24,mid=y+h*.36;
      const panel=(a,lo,hi,z,color)=>addQuad(b,point(u-a,lo,z),point(u+a,lo,z),point(u+a,hi,z),point(u-a,hi,z),color);
      panel(w,y+h*.17,y+h*.56,d,recess);
      panel(w*.83,y+h*.2,y+h*.53,d+.009,marble);
      for(let j=0;j<8;j++){
        const leaf=t=>point(u+w*.59*Math.cos(t*Math.PI/4),mid+h*.14*Math.sin(t*Math.PI/4),d+.012);
        b.pushTri(0,leaf(j),leaf(j+1),point(u,mid,d+.06),j%2?pale:marble);
      }
    }
  }
  if(i===2) box(-next,next,cap-.09,cap,-next,next,marble,0,{bottom:true});
  y=cap;
}
box(-.46,.46,y-.03,y,-.46,.46,pale);

// Clear point-supported panels, a ventilated metal crown and maintenance posts.
for(const s of [-1,1]){
  for(const t of [-1,1]) box(s*4-.12,s*4+.12,.38,14.85,t*4-.12,t*4+.12,steel);
  for(const side of [false,true]){
    const p=(u,v,d)=>side?[s*d,v,u]:[u,v,s*d];
    addQuad(b,p(-4,.38,4),p(4,.38,4),p(4,14.6,4),p(-4,14.6,4),0x85b6bd,1);
    for(const u of [-2,0,2]){
      addStrut(b,p(u,.38,4.01),p(u,14.6,4.01),.014,steel);
      for(let v=2.4;v<14.6;v+=2.4) addStrut(b,p(u-.085,v,4.03),p(u+.085,v,4.03),.038,steel);
    }
    for(let v=2.4;v<14.6;v+=2.4) addStrut(b,p(-4,v,4.01),p(4,v,4.01),.013,steel);
    addStrut(b,p(-3.8,14.49,3.6),p(3.8,14.49,3.6),.048,0xffe4bc,2);
  }
}
box(-4.2,4.2,14.6,14.88,-4.2,4.2,steel,0,{bottom:true});
for(let i=-12;i<=12;i++) box(i*.32-.055,i*.32+.055,14.88,15,-4,4,0x79868a);
const prefix='seoul-wongaksa',outPath='public/models/heroes/'+prefix+'.glb';
console.log(await exportHeritageGlb(b,{prefix,outPath}));
const io=new NodeIO(),doc=await io.read(outPath);
const [,glass]=doc.getRoot().listMaterials();
glass.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,.085]).setDoubleSided(true);
stoneWash(doc,13,2.65,[.65,.51,.33]);
await io.write(outPath,doc);
