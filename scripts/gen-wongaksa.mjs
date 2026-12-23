// Wongaksa Pagoda (1467), Tapgol Park. Marble, ten storeys, about 12 m.
// Documented (Encyclopedia of Korean Culture, entry E0040581): three base tiers and
// storeys 1 to 3 on a stepped cross plan, storeys 4 to 10 square; dragons and lions on
// tier 1, figures and palaces on tier 2, arhats on tier 3; a railing at the foot of every
// body, round pillars at its corners, Buddhist assemblies on its faces, brackets below
// and tile ridges above every hipped and gabled roof; the third roof is double; the
// finial is lost. The glass enclosure dates from around 2000.
// Estimated: the depth of the plan steps, all widths and storey heights, the number of
// figures, brackets and tile rows, the drawing of each relief, enclosure and light.
import { stoneWash } from './lib/stone-wash.mjs';
import { NodeIO } from '@gltf-transform/core';
import { createHeritageBuilder, exportHeritageGlb, addBox, addQuad, addStrut } from './lib/heritage-park-kit.mjs';

const b=createHeritageBuilder({emissive:[.85,.72,.51]});
const box=(...args)=>addBox(b,...args);
const pale=0xcfc8b9, marble=0xb7afa1, recess=0x7d766b, edge=0xdcd5c7, stain=0x968f83, tile=0xa59e91;
const steel=0x3e5057;

// Outlines on a unit half width, counterclockwise seen from the south up. Every corner
// carries the eave lift: 1 on outward corners, 0 in the re-entrant ones.
const A=.56, B=.8;
const quadrant=[[A,1,1],[A,B,0],[B,B,1],[B,A,0],[1,A,1]];
const turn=([x,z,l],k)=>k?turn([z,-x,l],k-1):[x,z,l];
const cross=[0,1,2,3].flatMap(k=>quadrant.map(p=>turn(p,k)));
const square=[0,1,2,3].map(k=>turn([1,1,1],k));
// Split long edges so eaves can curve up to their corners.
function outline(plan,n){
  const out=[];
  plan.forEach((p,i)=>{
    const q=plan[(i+1)%plan.length], long=Math.hypot(q[0]-p[0],q[1]-p[1])>.5, m=long?n:1;
    for(let j=0;j<m;j++){
      const t=j/m, s=Math.abs(2*t-1);
      out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,j||!long?(j?s**3:p[2]):p[2]]);
    }
  });
  return out;
}
// rings: [height, half width, colour or (index)=>colour, corner lift]
function loft(plan,rings){
  const pt=([x,z,l],[y,r,,lift=0])=>[x*r,y+lift*l,z*r];
  for(let i=1;i<rings.length;i++) plan.forEach((u,j)=>{
    const v=plan[(j+1)%plan.length], c=rings[i][2];
    addQuad(b,pt(u,rings[i-1]),pt(v,rings[i-1]),pt(v,rings[i]),pt(u,rings[i]),typeof c==='function'?c(j):c);
  });
}
// Four turned copies: u runs along the face, v up, d out of it.
const faces=fn=>[0,1,2,3].forEach(k=>fn((u,v,d)=>{const [x,z]=turn([u,d,0],k);return [x,v,z]}));
const tri=(...a)=>b.pushTri(0,...a);
// A seated figure in low relief: arched halo, lap and shoulders, head.
function figure(P,u,v,d,w,h,c=pale,aura=true){
  const halo=[[-.44,.3],[.44,.3],[.42,.8],[.2,1],[-.2,1],[-.42,.8]].map(([x,y])=>P(u+x*w,v+y*h,d+.006));
  if(aura) for(let i=1;i<5;i++) tri(halo[0],halo[i],halo[i+1],stain);
  const l=P(u-.5*w,v,d),r=P(u+.5*w,v,d),a=P(u-.24*w,v+.62*h,d+.01),e=P(u+.24*w,v+.62*h,d+.01),x=P(u-.3*w,v+.24*h,d+.24*w),z=P(u+.3*w,v+.24*h,d+.24*w);
  // Folded knees below, chest leaning back above, one facet for each arm
  addQuad(b,l,r,z,x,c);addQuad(b,x,z,e,a,c);tri(r,e,z,marble);tri(l,x,a,marble);
  const q=[[-.15,.6],[.15,.6],[.13,.88],[-.13,.88]].map(([x,y])=>P(u+x*w,v+y*h,d+.01)),n=P(u,v+.75*h,d+.18*w);
  q.forEach((p,i)=>tri(p,q[(i+1)%4],n,i===2?edge:c));
}
// A dragon: one ridge winding across the panel, thick in the middle, plus a head.
function dragon(P,u0,u1,v,d,h){
  const n=7, at=i=>{const t=i/n;return [u0+(u1-u0)*t,v+h*.27*Math.sin(t*9.4),h*(.09+.1*Math.sin(Math.PI*t))]};
  for(let i=0;i<n;i++){
    const [a,y,s]=at(i),[c,z,t]=at(i+1);
    addQuad(b,P(a,y-s,d),P(c,z-t,d),P(c,z,d+.05),P(a,y,d+.05),marble);
    addQuad(b,P(a,y,d+.05),P(c,z,d+.05),P(c,z+t,d),P(a,y+s,d),edge);
  }
  const [x,y]=at(n), q=[[-.1,-.2],[.16,-.12],[.12,.2],[-.12,.24]].map(([a,e])=>P(x+a*h*1.4,y+e*h*1.3,d+.004));
  q.forEach((p,i)=>tri(p,q[(i+1)%4],P(x,y,d+.075),i===2?edge:pale));
}
// A small carved hall: pillars, body and a spreading roof.
function hall(P,u,v,d,w,h){
  for(const s of [-.3,.3]) addQuad(b,P(u+s*w-.012,v,d+.02),P(u+s*w+.012,v,d+.02),P(u+s*w+.012,v+.55*h,d+.02),P(u+s*w-.012,v+.55*h,d+.02),edge);
  const e=[P(u-.55*w,v+.55*h,d+.05),P(u+.55*w,v+.55*h,d+.05),P(u+.26*w,v+h,d+.005),P(u-.26*w,v+h,d+.005)];
  addQuad(b,...e,edge);
  addQuad(b,P(u-.5*w,v+.5*h,d),P(u+.5*w,v+.5*h,d),e[1],e[0],stain);
}

box(-4.6,4.6,-2,.2,-4.6,4.6,0x706e68);
box(-4.35,4.35,.2,.38,-4.35,4.35,0xa0998e);
box(-2.7,2.7,.38,.55,-2.7,2.7,marble);
let y=.55;
const crossEdge=outline(cross,8), petals=j=>j%2?pale:marble;
for(let i=0;i<3;i++){
  const r=2.25-i*.14, d=r-.12, w=r*A;
  loft(cross,[[y,r],[y+.07,r,pale],[y+.14,d,marble],[y+.43,d,recess]]);
  loft(crossEdge,[[y+.43,d],[y+.5,r,petals]]);                 // lotus under the cap
  loft(cross,[[y+.5,r],[y+.57,r,edge],[y+.6,r-.14,marble]]);
  faces(P=>{
    // Corner posts of the sunk panels
    for(const s of [-1,1]) addQuad(b,P(s*w-.05*(s+1),y+.14,d+.014),P(s*w+.05*(1-s),y+.14,d+.014),P(s*w+.05*(1-s),y+.43,d+.014),P(s*w-.05*(s+1),y+.43,d+.014),pale);
    if(i===0) for(const s of [-1,1]) dragon(P,s*w*.88,s*w*.12,y+.285,d+.004,.27);
    if(i===1) for(let k=-3;k<=3;k++) k%2?hall(P,k*w*.265,y+.155,d,.28,.26):figure(P,k*w*.265,y+.16,d,.2,.25,pale,false);
    if(i===2) for(let k=-3;k<=3;k++) figure(P,k*w*.265,y+.16,d,.21,.25,k%2?marble:pale,false);
    // The set-back corners of the upper tiers carry one figure on each face
    if(i) for(const s of [-1,1]) figure(P,s*r*(A+B-.06)/2,y+.16,r*B-.12*B,.2,.24,pale,false);
  });
  y+=.6;
}

// One roof: brackets, curved eave, tile rows, ridges. y0 bracket foot, y3 roof top.
function ridge(P,p,q,w,h,c){
  const [u0,v0,d0]=p,[u1,v1,d1]=q, o=(u,v,d,s)=>P(u+s*w*.7,v,d-s*w*.7);
  const m=P(u0,v0+h,d0),n=P(u1,v1+h,d1);
  addQuad(b,o(...p,-1),m,n,o(...q,-1),c);addQuad(b,m,o(...p,1),o(...q,1),n,c);
  tri(o(...p,-1),o(...p,1),m,stain);
}
function roof(plan,lower,rb,re,rt,y0,y1,y3,lift,bracketed=true,ends=true){
  const e=outline(plan,4), face=lower?A:1, k=lower?6:4, ye=y1+(y3-y1)*.2;
  if(bracketed) loft(plan,[[y0,rb],[y1,rb*1.05,recess]]);
  loft(e,[[y1,rb*1.05],[y1+.012,re,stain,lift],[ye,re*1.004,edge,lift]]);
  const ym=ye+(y3-ye)*.36, rm=re+(rt-re)*.5;
  loft(e,lower?[[ye,re*1.004,,lift],[ym,rm,tile,lift*.22],[y3,rt,tile]]:[[ye,re*1.004,,lift],[y3,rt,tile]]);
  faces(P=>{
    const put=(c,hw,d,n)=>{ for(let j=0;j<n;j++){           // bracket clusters, wider as they step out
      const u=c+hw*(2*(j+.5)/n-1), a=hw/n*.42, o=hw/n*.86, z=re*.93-rb+d;
      const p=[P(u-a,y0+.02,d+.012),P(u+a,y0+.02,d+.012),P(u+o,y1+.006,z),P(u-o,y1+.006,z)];
      addQuad(b,...p,j%2?pale:marble);
      tri(p[1],P(u+o*.8,y1+.006,d),p[2],stain);tri(p[0],p[3],P(u-o*.8,y1+.006,d),stain);
    }};
    if(bracketed) put(0,rb*face,rb,k);
    if(lower&&bracketed) for(const s of [-1,1]) put(s*rb*(A+B)/2,rb*(B-A)/2,rb*B,1);
    // Tile rows, straight down the slope
    const n=lower?8:6;
    for(let j=0;j<n;j++){
      const q=2*(j+.5)/n-1, l=lift*Math.abs(q)**3, g=re*face/n*.3, h=.026;
      const row=(r,v,z)=>[P(q*r*face-g,v,r),P(q*r*face,v+h*z,r+h*.5*z),P(q*r*face+g,v,r)];
      const a=row(re*1.006,ye+l,1.25), m=row(rm,ym+l*.22,1), c=row(rt,y3,.6);
      for(const [s,t] of lower?[[a,m],[m,c]]:[[a,c]]){
        addQuad(b,s[0],s[1],t[1],t[0],pale);addQuad(b,s[1],s[2],t[2],t[1],marble);
      }
      if(ends) tri(...a,stain);
    }
    // Hip ridges on the outward corners, tipped up at the eave
    for(const s of lower?[-1,1]:[1]){
      const c=(r,v)=>[s*r*face,v,r], m=c(rm,lower?ym+lift*.22:(ye+lift+y3)/2);
      if(lower) ridge(P,c(re*1.01,ye+lift),m,.035,.07,edge);
      ridge(P,lower?m:c(re*1.01,ye+lift),c(rt,y3),.035,.07,edge);
    }
    if(lower){
      // Gabled front: level main ridge with raised ends above each projecting face
      const g=rt*A*.96, z=rt+.05, v=y3-.02, t=.1;
      const q=[P(-g,v,z),P(g,v,z),P(g,v+t*1.7,z),P(g*.8,v+t,z),P(-g*.8,v+t,z),P(-g,v+t*1.7,z)];
      addQuad(b,q[0],q[1],q[3],q[4],edge);tri(q[1],q[2],q[3],edge);tri(q[0],q[4],q[5],edge);
      addQuad(b,P(-g,v+t,z),P(g,v+t,z),P(g,v+t,z-.09),P(-g,v+t,z-.09),pale);
      for(const s of [-1,1]) tri(P(s*g,v,z),P(s*g,v+t*1.7,z),P(s*g,v,z-.16),marble);
    }
  });
}

for(let i=0;i<10;i++){
  const lower=i<3, plan=lower?cross:square, face=lower?A:1;
  const r=lower?1.83-i*.255:1.035-(i-3)*.067;
  const h=lower?1.44:.84, cap=y+h, next=i===2?1.035:r-(lower?.255:.067);
  const rb=r*.88, re=r*(lower?1.12:1.17), wall=y+h*.18, head=y+h*(lower?.56:.55), eaves=y+h*(lower?.68:.7);
  // Foot with its carved railing, then the wall
  loft(plan,[[y,r],[y+h*.05,r*.965,edge],[y+h*.17,r*.965,marble],[y+h*.182,rb,edge],[head,rb,marble]]);
  faces(P=>{
    const rail=(c,hw,d,n)=>{ for(let j=0;j<n;j++){
      const u=c+hw*(2*(j+.5)/n-1), a=hw/n*.74, v0=y+h*.068, v1=y+h*.135;
      addQuad(b,P(u-a,v0,d+.004),P(u+a,v0,d+.004),P(u+a,v1,d+.004),P(u-a,v1,d+.004),recess);
    }};
    rail(0,r*.965*face,r*.965,lower?6:5);
    const w=rb*face*.8, v0=wall+h*.03, v1=head-h*.03, H=v1-v0, d=rb;
    // Sunk scene between the pillars, framed above and below
    addQuad(b,P(-w,v0,d+.004),P(w,v0,d+.004),P(w,v1,d+.004),P(-w,v1,d+.004),recess);
    if(lower){
      figure(P,0,v0+H*.08,d+.006,w*.5,H*.84,edge);
      for(const s of [-1,1]){
        figure(P,s*w*.47,v0+H*.05,d+.006,w*.36,H*.66);
        figure(P,s*w*.81,v0+H*.02,d+.006,w*.3,H*.52,marble,false);
        figure(P,s*rb*(A+B-.04)/2,v0+H*.06,rb*B,rb*.15,H*.8);
      }
    } else for(const s of [-1,0,1]) figure(P,s*w*.64,v0+H*.05,d+.006,w*(s?.5:.58),H*(s?.78:.92),s?pale:edge,!s);
    // Round pillars standing free on the corners
    const posts=lower?[[-A,1],[A,1],[B,B]]:[[1,1]];
    for(const [pu,pd] of posts){
      const q=.045*rb+.012, cu=pu*rb, cd=pd*rb;
      for(let j=-1;j<3;j++){                 // the two sides against the wall stay out
        const a=t=>[cu+q*Math.cos(t*Math.PI/3),cd+q*Math.sin(t*Math.PI/3)],[u0,d0]=a(j+1),[u1,d1]=a(j);
        addQuad(b,P(u0,wall,d0),P(u1,wall,d1),P(u1,head,d1),P(u0,head,d0),j%2?pale:edge);
      }
    }
  });
  if(i===2){                                                    // the double roof of storey 3
    roof(plan,true,rb,re,rb*.98,head-h*.1,eaves-h*.1,y+h*.76,.05);
    roof(plan,true,rb*.92,re*.9,next*1.01,y+h*.75,y+h*.82,cap,.045,false);
  } else roof(plan,lower,rb,re,Math.max(next,.5)*(lower?1.01:1.005),head,eaves,cap,lower?.06:.05,true,i<6);
  // The square storeys start on a slab that covers the corners of the cross
  if(i===2) box(-next*1.03,next*1.03,cap-.07,cap,-next*1.03,next*1.03,marble,0,{bottom:true});
  if(i===9) addQuad(b,[-next,cap,next],[next,cap,next],[next,cap,-next],[-next,cap,-next],marble);
  y=cap;
}
box(-.46,.46,y-.03,y+.02,-.46,.46,pale);

// Clear point-supported panels, a ventilated metal crown and maintenance posts.
for(const s of [-1,1]){
  for(const t of [-1,1]) box(s*4-.12,s*4+.12,.38,14.85,t*4-.12,t*4+.12,steel);
  for(const side of [false,true]){
    const p=(u,v,d)=>side?[s*d,v,u]:[u,v,s*d];
    addQuad(b,p(-4,.38,4),p(4,.38,4),p(4,14.6,4),p(-4,14.6,4),0x85b6bd,1);
    for(const u of [-2,0,2]){
      addStrut(b,p(u,.38,4.01),p(u,14.6,4.01),.014,steel);
      for(let v=2.4;v<14.6;v+=2.4) addQuad(b,p(u-.085,v-.035,4.035),p(u+.085,v-.035,4.035),p(u+.085,v+.035,4.035),p(u-.085,v+.035,4.035),steel);
    }
    for(let v=2.4;v<14.6;v+=2.4) addStrut(b,p(-4,v,4.01),p(4,v,4.01),.013,steel);
    addStrut(b,p(-3.8,14.49,3.6),p(3.8,14.49,3.6),.048,0xffe4bc,2);
  }
}
box(-4.2,4.2,14.6,14.88,-4.2,4.2,steel,0,{bottom:true});
for(let i=-6;i<=6;i++) box(i*.64-.1,i*.64+.1,14.88,15,-4,4,0x79868a);
const prefix='seoul-wongaksa',outPath=process.argv[2]||'public/models/heroes/'+prefix+'.glb';
console.log(await exportHeritageGlb(b,{prefix,outPath}));
const io=new NodeIO(),doc=await io.read(outPath);
const [,glass]=doc.getRoot().listMaterials();
glass.setAlphaMode('BLEND').setBaseColorFactor([1,1,1,.085]).setDoubleSided(true);
stoneWash(doc,13,2.65,[.65,.51,.33]);
await io.write(outPath,doc);

const {execFileSync}=await import('node:child_process');
execFileSync(process.execPath,['scripts/compress-heroes.mjs',outPath],{stdio:'inherit'});
