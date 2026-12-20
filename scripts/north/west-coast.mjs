// Songchon Guesthouse. The surviving gate stands by itself in town.
// The axis and garden are estimates. Dimensions are between post centres.
// +Z faces the framed 望京樓 sign, the side called the rear in the archive.
import { TEX, PI, cos, sin, mix, tint } from './model-kit.mjs';

const sides=[-1,1], half=Math.PI/2;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const up=([x,y,z],h)=>[x,y+h,z];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(t,x,y,w,h)=>[t,[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)]];
const west=(...p)=>patch(TEX.ivy,...p),edge=(...p)=>patch(TEX.arch,...p),gate=(...p)=>patch(TEX.dorm,...p);
const board=west(4,4,248,84),planks=west(4,95,248,50),red=west(4,151,248,33);
const rail=west(4,191,248,30),cedar=west(4,229,248,22);
const lotus=edge(4,4,96,96),flowers=edge(107,74,145,24);
const lintel=edge(4,107,248,45),fly=edge(166,161,86,50),pearls=edge(4,220,248,32);
const tileEnds=gate(4,136,248,28),gable=gate(4,172,140,78),grit=gate(152,172,63,78);
const eye=gate(219,175,33,34),stud=gate(219,218,33,33);
const white=0xffffff,green=0x33655b,lake=0x245054,bronze=0xb48951,seal=0x984337;
const slate=0x444950,ink=0x352922;
const posts=[-5.3,-1.82,1.82,5.3],depth=2.825,base=.48,floor=3.68;
const courtX=6.86,courtZ=4.24,deckX=6.04,deckZ=3.52;
const stairX=-4.02,stairW=1.62,first=2.5,landing=-2.02,well=1.284;
const left=stairX-stairW/2,right=stairX+stairW/2;
function around(m,fn) {
  for(let i=0;i<4;i++)m.frame(0,0,i*half,()=>fn(i%2!==0,i));
}
function front(m,x,z,w,y,t,c,p=[]) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,...p);
}
function flat(m,x,z,w,d,y,c,p=[]) {
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,...p);
}
function strip(m,pts,width,c){
  for(let i=1;i<pts.length;i++)m.beam(pts[i-1],pts[i],width,c);
}
// A tapered post or drum with no hidden end caps. The sides of the
// exposed wooden columns take the grain along their length.
function shaft(m,x,z,n,levels,c,p,turn=0) {
  const p0=(i,[y,r])=>[x+r*cos(2*PI*i/n+turn),y,z+r*sin(2*PI*i/n+turn)];
  for(let j=1;j<levels.length;j++)for(let i=0;i<n;i++){
    const a=levels[j-1],b=levels[j],color=Array.isArray(c)?c[j-1]:c;
    const q=p0(i,a),r=p0(i,b),s=p0(i+1,b),t=p0(i+1,a);
    if(p)m.face(q,r,s,t,tint(color,i%3===0?.94:1),...p);
    else m.face(q,r,s,t,color);
  }
}
function fieldstones(m,rand,x0,x1,z,y,h) {
  const n=Math.max(1,Math.round((x1-x0)/(.401+rand()*.29)));
  for(let i=0;i<n;i++){
    const l=(x1-x0)/n,a=x0+l*i,b=a+l-.019,t=y+h;
    const h0=.022+.073*rand(),h1=.014+.059*rand(),d=z+.045+.107*rand();
    const l0=[a+.023,y+.004,d],l1=[a+h0,t-h1,d+.024],r0=[b-h1,y+.016,d-.014],r1=[b-.024,t-h0,d];
    const c=tint([0xfff6dd,0xe3decc,0xcee0eb,0xe7ccb3][i%4],.81+.18*rand());
    const crown=[a+.43*l,t-.121,d+.035+.082*rand()];
    m.tri(l0,r0,crown,tint(c,.75),...grit);
    m.tri(r0,r1,crown,tint(c,.92),...grit);
    m.tri(r1,l1,crown,c,...grit);
    m.tri(l1,l0,crown,tint(c,.87),...grit);
    m.face(l1,r1,[b,t,z],[a,t,z],tint(c,.85),...grit);
    m.face(l0,l1,[a,t,z],[a,y,z],0x73685a);
    m.face(r0,r1,[b,t,z],[b,y,z],0x6e6254);
  }
}
function stoneSteps(m,z,x,w){
  for(let i=0;i<2;i++){
    const y=.32-i*.16,v=z+.42*i,t=v+.42;
    m.tread(x,v+.21,w,.42,y);
    front(m,x,t,w,y-.21,y,0xc2b9aa,grit);
    flat(m,x,v+.21,w,.42,y,0xf2ede5,grit);
    for(const s of sides){
      const q=x+s*w*.5;
      m.face([q,-.04,v],[q,-.04,t],[q,y,t],[q,y,v],0xa49885,...grit);
      m.rect(q-s*.032,v+.21,.064,.42,y+.25);
    }
    if(m.near){
      front(m,x,t+.02,w,y-.05,y,0xeadfc8,grit);
      const u=x+(i?.11:-.16)*w;
      m.face([u,y+.019,v],[u+.027,y+.019,v],[u+.08,y+.019,t],[u+.04,y+.019,t],0x705e4b);
    }
  }
}
function plinth(m) {
  m.tread(0,0,2*courtX,2*courtZ,base);
  const rand=rng(6202),nx=m.near?5:1,nz=m.near?3:1;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const w=2*courtX/nx,d=2*courtZ/nz;
    flat(m,-courtX+(i+.5)*w,-courtZ+(j+.5)*d,w,d,base,
      tint(0xd4ccb5,.95+.05*rand()),grit);
  }
  around(m,(end,i)=>{
    const z=end?courtX:courtZ,a=end?courtZ:courtX;
    const gap=i===3?0:i===1?1.14:1.44;
    front(m,0,z,2*a,-.14,base,m.near?0x786d63:0xc3b9aa,grit);
    const spans=gap?[[-a,-gap],[gap,a]]:[[-a,a]];
    for(const [x,u]of spans){
      // The low riser may be left from above but cannot be scaled sideways.
      m.rect((x+u)/2,z+.056,u-x,.223,base+.242);
      if(!m.near)continue;
      fieldstones(m,rand,x,u,z,-.1,.285);
      fieldstones(m,rand,x,u,z,.175,.305);
    }
    if(gap)stoneSteps(m,z,0,2*gap);
  });
}
function columns(m) {
  for(const x of posts)for(const z of [-depth,0,depth]){
    const edge=!!z||Math.abs(x)>5;
    const r=edge?.249:.221;
    m.rect(x,z,r*2,r*2,edge?6.26:3.42);
    if(m.near) {
      m.ring(x,z,r+.122,r+.122,base-.024,r+.079,r+.079,.638,0x959384,8,0xbeb39c,.21);
      shaft(m,x,z,12,[[.62,r*.97],[1.42,r*1.13],[3.51,r*.92]],[0xebd6ba,0xefd8bc],red,.053);
      if(edge)shaft(m,x,z,12,[[floor-.023,.212],[4.38,.228],[6.11,.192]],0xf2dcc9,red,.053);
    }else {
      shaft(m,x,z,5,[[base,r],[edge?6.23:3.48,r*.87]],0x904f3d);
    }
  }
  if(!m.near)return;
  for(const x of posts)m.rect(x,0,.254,6.86,3.46,3.19);
  for(const x of posts)m.box(x,0,.254,6.86,3.19,3.46,0x6d4935);
  for(const z of [-depth,0,depth]) {
    const parts=z?[[-5.9,5.9]]:[[-5.9,left-.05],[right+.05,5.9]];
    for(const [a,b]of parts){
      m.box((a+b)/2,z,b-a,.24,3.27,3.54,0x8b5e44);
      m.rect((a+b)/2,z,b-a,.24,3.54,3.27);
    }
  }
}


// Four slabs leave a full-height stair opening. Footing strips occupy
// the stair only. No walkable surface is promoted through the lower storey.
function gallery(m){
  function span(x0,x1,z0,z1){
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    m.loft(x,z,w,d,floor,3.43);
    const nx=m.near?Math.ceil(w/3.58):1,nz=m.near?Math.ceil(d/1.36):1;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=x0+w*(i+.5)/nx,b=z0+d*(j+.5)/nz;
      flat(m,a,b,w/nx,d/nz,floor,tint(0xcdd2d2,.94+.05*cos(i+2*j)),planks);
    }
    flat(m,x,z,w,d,3.43,0xb99484,planks);
  }
  span(-deckX,left,-deckZ,deckZ);span(right,deckX,-deckZ,deckZ);
  span(left,right,-deckZ,landing);span(left,right,well,deckZ);
  around(m,end=>front(m,0,end?deckX:deckZ,2*(end?deckZ:deckX),3.43,floor,0xdac7b3,cedar));
  for(const x of [left,right])m.face([x,3.43,landing],[x,3.43,well],[x,floor,well],[x,floor,landing],0x755039);
  for(const z of [well,landing])front(m,stairX,z,stairW,3.43,floor,0xbca487,cedar);
  const n=20,step=(first-landing)/n,rise=(floor-base)/n;
  m.rect(stairX,landing-.046,stairW,.092,3.285);
  // The upper lip also limits the camera as it follows the descent.
  m.rect(stairX,landing-.39,stairW,.136,floor+.39,floor-.12);
  for(let i=0;i<n;i++) {
    const z=first-i*step,h=base+(i+1)*rise;
    m.tread(stairX,z-step/2,stairW,step,h);
    flat(m,stairX,z-step/2,stairW,step,h,0xf9e6cd,cedar);
    front(m,stairX,z,stairW,h-rise,h,0xb39981,cedar);
    for(const x of [left,right])m.rect(x,z-step/2,.241,step,Math.min(h+.91,floor+.794));
    if(m.near)front(m,stairX,z+.027,stairW,h-.042,h,0xcaa778);
  }
  const a=left+.043,b=right-.043;
  m.face([a,base,first],[b,base,first],[b,3.45,landing],[a,3.45,landing],0x614335,...planks);
  for(const side of [a,b]){
    m.face([side,base,first],[side,base+.072,first],[side,floor,landing],[side,3.45,landing],0x724831,...cedar);
  }
  for(const x of [left,right]){
    const u=x+(x===left?.074:-.074);
    const a=[u,base+.055,first],b=[u,floor+.058,landing];
    m.beam(a,b,.207,0x76503c);
    m.beam(up(a,.72),up(b,.72),.067,0x96593f);
    if(m.near)for(let i=0;i<=4;i++){
      const p=mix(a,b,i/4);
      m.beam(p,up(p,.746),.098,0x754937);
    }
  }
  // Looking across the hall, the double strip of openings on the well
  // rail occupies only the far corner. The stair exits onto a landing.
  for(const x of [left,right])m.frame(x,(well+landing)*.5,x===right?-half:half,()=>{
    parapet(m,0,0,well-landing-.03,2,1);
    m.rect(0,0,well-landing,.184,5.112,floor-.03);
  });
  m.frame(stairX,well,0,()=>{
    parapet(m,0,0,stairW,2,1);
    m.rect(0,0,stairW,.123,5.112,floor-.054);
  });
}
// The raised outer rail is pierced. Split each timber around a real
// six-lobed hole so the garden remains visible through both faces.
function lozenge(m,x,z,w,y,h,c,deep=true) {
  const offsets=[[-1,0],[-.54,-.61],[-.3,-.59],[0,-1],[.31,-.59],[.60,-.58],[1,0]];
  const rx=Math.min(w>.675?.201:.172,w*.36),ry=h*.315;
  for(const s of sides){
    const q=offsets.map(([a,b])=>[x+a*rx,y-s*b*ry,z]);
    const L=[x-.5*w,y,z],R=[x+.5*w,y,z],A=up(L,s*h*.5),B=up(R,s*h*.5);
    if(!deep) {
      const path=[L,...q,R];
      const edge=p=>[p[0],A[1],p[2]];
      for(let i=1;i<path.length;i++)
        m.face(path[i-1],path[i],edge(path[i]),edge(path[i-1]),c);
      continue;
    }
    const C=[x,A[1],z];
    const wall=(a,b,c,d)=>m.face(a,b,c,d,0x423126);
    m.tri(L,q[0],A,c);m.tri(A,q[0],q[1],c);m.tri(A,q[1],q[2],c);
    m.face(A,q[2],q[3],C,c);m.face(C,q[3],q[4],B,c);
    m.tri(q[4],q[5],B,c);m.tri(q[5],q[6],B,c);m.tri(q[6],R,B,c);
    for(let i=0;i<6;i++) {
      const a=q[i],b=q[i+1];
      wall(a,b,[b[0],b[1],z-.036],[a[0],a[1],z-.036]);
    }
  }
}
function parapet(m,x,z,w,n,inside) {
  const pitch=w/n;
  m.frame(x,z,0,()=>{
    if(!m.near){
      front(m,0,0,w,floor,floor+.52,0xd9c9b9,rail);
      front(m,0,.03,w,floor+.73,floor+.83,0x8a6244);
      if(!inside)for(let j=0;j<n;j+=2)
        front(m,-w*.5+pitch*(j+.08),.067,.152,floor-.026,floor+.833,0x3d6b5c);
      return;
    }
    if(inside) {
      for(const y of [.167,.524])for(let j=0;j<2*n;j++){
        const a=pitch*(j+.5)/2-w*.5;
        lozenge(m,a,0,pitch*.5,floor+y,.353,
          tint(0x998375,.93+.058*cos(j)),false);
      }
      for(let j=1;j<n;j++)m.beam([pitch*j-w*.5,floor,.06],[pitch*j-w*.5,floor+.75,.06],.078,0x715d4b);
      m.beam([-w/2,floor+.705,0],[w/2,floor+.705,0],.08,0x806b55);
      m.beam([-w/2,floor+.35,0],[w/2,floor+.35,0],.077,0x75634e);
      return;
    }
    for(let j=0;j<n;j++){
      const a=pitch*(j+.5)-w*.5;
      front(m,a,0,pitch,floor,floor+.139,0xf0d2c5,red);
      front(m,a,0,pitch,floor+.379,floor+.526,0xe5d3cd,rail);
      for(const s of sides)lozenge(m,a+s*pitch*.25,0,pitch*.5,floor+.259,.24,
        tint(0xbb9c82,.9+.1*sin(j+s*3.4)));
    }
    for(const y of [.132,.38,.532])m.beam([-w/2,floor+y,0],[w/2,floor+y,0],.051,y===.38?0x916040:0x623f2e);
    for(let i=0;i<n;i++) {
      const a=pitch*i-w/2;
      const q=[a,floor-.116,.044],r=[a,floor+.521,.15],t=[a,floor+.83,.224];
      m.beam(q,r,.105,green);m.beam(r,t,.089,0x457460);
      for(let j=0;j<3;j++) {
        const u=mix(q,r,.17+.31*j);
        m.tri([a-.076,u[1],u[2]+.036],[a-.076,u[1]+.106,u[2]+.059],[a-.055,u[1]+.064,u[2]+.132],0x749681);
        m.face([a-.055,u[1]+.064,u[2]+.132],[a+.055,u[1]+.064,u[2]+.132],[a+.055,u[1]+.106,u[2]+.059],[a-.055,u[1]+.106,u[2]+.059],0x577d69);
      }
      m.beam([a,floor+.744,.15],t,.14,0x486c57);
    }
    m.beam([-w/2-.28,floor+.829,.21],[w/2+.28,floor+.829,.21],.092,0x986747,6);
  });
}
// The upstairs photograph shows dark boarded bays on two adjacent
// inner faces. Leave the garden side open behind the pierced timbers.
function boarding(m,z,L){
  for(let j=1;j<L.length;j++){
    const a=L[j-1]+.155,b=L[j]-.155;
    const n=(b-a)>3?3:2,d=(b-a)/n;
    for(let k=0;k<n;k++){
      const u=a+d*(k+.5);
      front(m,u,z-.083,d,floor+.069,floor+.708,k%2?0x779b88:0x8aaba0,planks);
      if(k>0)m.beam([u-d/2,floor,z-.094],[u-d/2,floor+.734,z-.094],.064,0x756048);
    }
    for(const y of [.081,.714])m.beam([a-.047,floor+y,z-.093],[b+.047,floor+y,z-.093],.087,0x695238);
    for(const u of [a,b])m.beam([u,floor,z-.099],[u,floor+.72,z-.099],.092,0x735b42);
  }
}
function rails(m){
  around(m,(end,i)=>{
    const w=(end?deckZ:deckX)*2,z=end?deckX:deckZ;
    parapet(m,0,z,w,end?7:12,0);
    if(m.near&&(i===0||i===1))boarding(m,z,end?[-depth,0,depth]:posts);
    // Clearance above the offset handhold keeps the third-person
    // shoulder in view while looking down from the gallery.
    m.rect(0,z+.088,w+.251,.302,floor+1.393,3.411);
  });
}


// Painted timber with a narrow shadow line on the soffit. Leave its
// tenoned ends inside the bearing blocks.
function ledger(m,x,z,w,d,y,t,p,bottom) {
  front(m,x,z+d/2,w,y,t,white,p);
  front(m,x,z-d/2,w,y,t,0xe5e7dd,p);
  flat(m,x,z,w,d,y,bottom);
  if(m.near)flat(m,x,z,w,d,t,0x785040);
}
function ceiling(m) {
  // Ten fields across the short axis in the interior photograph.
  const n=m.near?18:1,k=m.near?10:1,w=10.6/n,d=5.65/k;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const c=(j+i*3)%5===0?0xd4d2be:(i^j)&1?0xe8e5d2:0xf6e5dd;
    flat(m,(i+.5)*w-5.3,(j+.5)*d-depth,w,d,7.055,c,lotus);
  }
  if(!m.near)return;
  for(let i=1;i<n;i++){
    const x=i*w-5.3;
    m.beam([x,7.005,-depth],[x,7.005,depth],.076,0x264c41);
    flat(m,x,0,.028,depth*2,6.94,0xb4945a);
  }
  for(let j=1;j<k;j++){
    const z=j*d-depth;
    m.beam([-5.3,7.05,z],[5.3,7.05,z],.079,0x28463e);
    flat(m,0,z,10.6,.034,6.996,0xae8454);
  }
}
// Carved dragon protomes on the first order of the external brackets.
// A narrowing jaw, open mouth, raised brow, horns and paired eyes take
// their proportions from the view looking up beside the hanging board.
function dragon(m,y) {
  const crest=0x517463,jaw=0xbfb589,cheek=0x797e66;
  const rings=[
    [.11,.012,.143,.107],[.315,.057,.144,.126],[.468,.016,.12,.078],[.578,.038,.091,.061]
  ].map(([z,b,w,h])=>Array.from({length:6},(_,i)=>{
    const a=i*PI/3;
    return [w*cos(a),y+b+h*sin(a),z];
  }));
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
    const a=rings[j],b=rings[j+1],k=(i+1)%6;
    m.face(a[i],a[k],b[k],b[i],[crest,0x838569,crest,cheek,jaw,cheek][i]);
  }
  const lips=z=>[[-.102,y-.034,z],[.102,y-.034,z],[.084,y-.098,z+.04],[-.084,y-.098,z+.04]];
  m.face(...lips(.503),0x73372b);
  const f=rings[3];
  for(let j=1;j<5;j++)m.tri(f[0],f[j],f[j+1],jaw);
  m.face([-.085,y-.083,.316],[.085,y-.083,.316],[.084,y-.108,.55],[-.084,y-.108,.55],0x99754e);
  for(const s of sides){
    const q=(x,h,z)=>[x*s,y+h,z];
    m.tri(q(.088,.1,.37),q(.151,.077,.31),q(.187,.251,.133),bronze);
    m.tri(q(.069,.112,.31),q(.117,.062,.405),q(.193,.172,.208),0xd7b077);
    m.tri(q(.107,-.008,.436),q(.17,.029,.281),q(.262,-.07,.147),0xb29761);
    m.tri(q(.096,-.025,.45),q(.156,-.04,.316),q(.243,-.136,.223),0x809080);
    m.tri(q(.092,-.01,.525),q(.086,-.086,.51),q(.056,-.024,.551),0xe2d6a9);
    const a=q(.036,.003,.508),b=q(.173,.008,.391),c=q(.171,.159,.349),d=q(.04,.155,.474);
    m.face(a,b,c,d,white,...eye);
    m.tri(a,b,q(.127,-.056,.403),0x8a8257);
    m.tri(b,c,q(.096,.06,.192),0x50645b);
    m.tri(c,d,q(.055,.174,.243),0x887a55);
    m.tri(a,d,q(-.006,.044,.489),0xbca15e);
    m.tri(q(.031,.079,.531),q(.081,.092,.478),q(.103,.084,.569),0xb99f58);
    m.tri(q(.063,-.094,.551),q(.116,-.088,.442),q(.151,-.071,.37),0xaea676);
    m.tri(q(.116,-.088,.442),q(.172,-.039,.392),q(.151,-.071,.37),0xc8ab76);
    m.tri(q(.032,.056,.588),q(.078,.056,.578),q(.056,.027,.59),0x342f2e);
    m.tri(q(.025,.146,.503),q(.158,.173,.389),q(.153,.197,.278),0x34504a);
    m.tri(q(.088,.115,.44),q(.194,.191,.295),q(.105,.167,.356),0xe6b967);
    const p=[q(.077,.003,.568),q(.161,-.057,.598),q(.235,-.014,.524),q(.236,.024,.445)];
    for(let i=1;i<p.length;i++)m.face(p[i-1],p[i],up(p[i],-.023),up(p[i-1],-.023),0xc6ac74);
  }
}
// Both the outer topmost bracket and the first inner arm end in a bird.
function bird(m,y,z,big) {
  const w=big?.082:.066;
  for(const s of sides) {
    const x=w*s,p=(a,b,d=0)=>[x+s*d,y+b,z+a];
    m.face(p(-.2,-.07),p(.025,-.045),p(.089,.048),p(-.095,.111),seal);
    m.tri(p(.024,-.043),p(.188,-.084),p(.082,.05),0xe5a449);
    m.tri(p(-.099,.05,.022),p(-.185,.181,.008),p(.052,.064,.021),0xb64632);
    m.tri(p(-.127,.082),p(-.235,.092),p(-.153,.028),0xd79952);
    m.tri(p(.007,.034,.02),p(-.081,.081,.02),p(-.082,-.016,.02),0xeec98a);
    m.tri(p(-.025,.028,.04),p(-.066,.016,.04),p(-.052,.061,.04),ink);
  }
  m.face([-w,y+.111,z-.095],[w,y+.111,z-.095],[w,y+.048,z+.089],[-w,y+.048,z+.089],0x8d4530);
  m.face([-w,y+.048,z+.089],[w,y+.048,z+.089],[w,y-.084,z+.188],[-w,y-.084,z+.188],0xe9b259);
  m.face([-w,y-.07,z-.2],[w,y-.07,z-.2],[w,y-.045,z+.025],[-w,y-.045,z+.025],0x5a3728);
}
function arm(m,y,z,down,c) {
  const a=z-.19,u=down?-.09:.107;
  const corners=s=>[[s,y-.062,.04],[s,y-.066,a],[s,y+u-.048,z],[s,y+u+.069,z+.036],[s,y+.064,a],[s,y+.064,.04]];
  const w=.06+.024*(down?2:z>.62?1:0);
  const p=corners(-w),q=corners(w);
  for(let i=0;i<5;i++)m.face(p[i],q[i],q[i+1],p[i+1],i===2?bronze:c);
  for(const r of [p,q]){
    m.face(r[0],r[1],r[4],r[5],c);
    m.face(r[1],r[2],r[3],r[4],0xac4c36);
  }
  // Painted bud and calyx above a rising or drooping cutwater.
  const l=[-.086,y+u,z+.046],r=[.086,y+u,z+.046];
  m.tri(l,r,[0,y+u+(down?-.156:.142),z+.133],0xe4a468);
  m.tri(up(l,-.038),up(r,-.038),[0,y+u+(down?-.117:.106),z+.145],seal);
}
function bearing(m,core) {
  if(core)m.box(0,0,.321,.318,6.073,7.118,0x2b544a);
  dragon(m,6.155);
  for(let j=0;j<4;j++) {
    const y=6.306+j*.172,z=.44+.143*j;
    ledger(m,0,z-.117,.59+j*.184,.15,y-.09,y+.033,j%2?pearls:flowers,j%2?0x23473c:0x793629);
    if(j<3)arm(m,y,z+.13,j===2,j&1?0x357065:0x784234);
    else bird(m,y+.028,z+.085,true);
  }
  m.frame(0,0,PI,()=>{
    bird(m,6.173,.388,false);
    arm(m,6.46,.449,false,green);
    arm(m,6.729,.578,true,seal);
  });
}
// The painted face is bowed toward the viewer. Cut the rim round the
// ears, cheeks and chin to leave clear gaps to the adjacent scrolls.
function faceBracket(m) {
  const path=[
    [0,.333],[.235,.444],[.406,.371],[.427,.244],[.366,.135],
    [.465,.072],[.393,-.091],[.287,-.145],[.374,-.268],
    [.235,-.365],[.107,-.329],[0,-.421]
  ];
  const outline=path.concat(path.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
  const pos=([u,v],s)=>[.546*u,6.34+.446*v,.114*s];
  const tex=([u,v])=>uv(210+84*u,35-60*v);
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length];
    for(const s of sides)m.tri([0,6.34,.186*s],pos(a,s),pos(b,s),s>0?white:0xe3e5d9,TEX.arch,
      [uv(210,35),tex(a),tex(b)]);
    m.face(pos(a,1),pos(b,1),pos(b,-1),pos(a,-1),i%2?0x2b514f:0x466259);
  }
  for(const s of sides)for(const a of sides){
    const q=(u,v,r)=>[u*s,6.34+v,r*a];
    m.tri(q(.089,-.036,.159),q(.129,-.104,.16),q(.162,-.038,.132),0xe4c785);
    m.tri(q(.018,.113,.179),q(.16,.163,.123),q(.213,.206,.072),0xb59955);
    m.tri(q(.16,.163,.123),q(.202,.09,.121),q(.213,.206,.072),green);
  }
}
function bloom(m,x,y,r) {
  const p=(i,s)=>[x+cos(i*PI/4)*r,y+sin(i*PI/4)*r,.114*s];
  const b=(i,s)=>[x+cos(i*PI/4)*r*.61,y+sin(i*PI/4)*r*.61,.038*s];
  const t=i=>uv(52+36*cos(i*PI/4),52-36*sin(i*PI/4));
  for(let i=0;i<8;i++){
    for(const s of sides)m.tri([x,y,.147*s],p(i,s),p(i+1,s),white,TEX.arch,[uv(52,52),t(i),t(i+1)]);
    for(const s of sides)m.face(p(i,s),p(i+1,s),b(i+1,s),b(i,s),i%2?0xb87842:0x803e2d);
  }
}


// Negative spaces in these brackets are open to the light. A flower
// vase and a blue mask alternate between the posts.
function hwaban(m,x,z,vase) {
  m.frame(x,z,0,()=>{
    const y=6.37;
    if(vase){
      for(const s of sides) {
        m.beam([0,y+.017,0],[s*.203,y+.235,0],.051,0x55805e);
        bloom(m,s*.193,y+.152,.092);
        m.tri([s*.076,6.427,0],[s*.162,6.399,.061],[s*.242,6.455,.044],0x749166);
        m.tri([s*.101,6.468,.031],[s*.118,6.565,.106],[s*.058,6.517,.081],0xbd7b48);
      }
      bloom(m,0,y+.209,.097);
      shaft(m,0,0,6,[[6.09,.069],[6.206,.158],[6.349,.078],[6.41,.123]],
        [bronze,lake,0x97784b]);
      for(const s of sides)ledger(m,0,s*.139,.21,.048,6.172,6.245,flowers,ink);
    }else{
      faceBracket(m);
      m.beam([-.197,6.158,0],[.197,6.158,0],.134,0x81673e);
      m.beam([-.199,6.509,0],[.199,6.509,0],.091,green);
    }
    for(const s of sides){
      const a=[s*.114,6.19,0],b=[s*.349,6.298,0],c=[s*.399,6.474,0];
      strip(m,[a,b,c],.075,vase?0x887046:green);
      m.tri(up(b,-.046),up(b,.084),[s*.562,6.428,.024],vase?green:bronze);
    }
    ledger(m,0,0,1.04,.154,6.518,6.663,pearls,green);
    ledger(m,0,0,.31,.209,6.638,6.91,lotus,seal);
    for(const s of sides)m.beam([s*.161,6.69,0],[s*.592,6.907,0],.108,0x37614d);
  });
}
function framework(m) {
  around(m,(end,i)=>{
    const a=end?depth:5.3,z=end?5.3:depth,o=end?.038:0;
    const xs=end?[-depth,0,depth]:posts;
    m.rect(0,z-.039,2*a+.295,.342,7.146,5.864+o);
    // A high reverse view across the hall can reach the inner arms and
    // phoenix heads before it reaches the main beam. Only those small
    // volumes above the gallery should shorten the camera arm.
    for(const x of xs)m.rect(x,z-.396,.417,.652,7.04,6.061+o);
    m.rect(0,z+.323,2*a+.81,.445,7.236,6.095);
    m.rect(0,z+.824,2*a+1.85,.526,7.405,6.497);
    if(m.near){
      for(const u of xs)m.frame(u,z,0,()=>bearing(m,!end||u===0));
      for(let j=1;j<xs.length;j++){
        const u=(xs[j]+xs[j-1])*.5;
        ledger(m,u,z,xs[j]-xs[j-1],.214,5.866+o,6.11+o,lintel,0x314a39);
        hwaban(m,u,z,(j+i)%2===1);
      }
      ledger(m,0,z,2*a+.62,.36,6.858+o,7.104+o,pearls,0x502e28);
      ledger(m,0,z+.43,2*a+1.38,.303,6.914+o,7.187+o,lintel,seal);
      ledger(m,0,z+.821,2*a+2.14,.231,7.056+o,7.314+o,pearls,green);
    }else {
      front(m,0,z,2*a+.16,5.89,6.134,white,lintel);
      front(m,0,z+.349,2*a+1.043,6.42,7.324,0x877572,pearls);
      for(const x of xs)front(m,x,z+.05,.44,6.08,6.57,green);
    }
    if(i===0){
      m.frame(0,z+.074,0,()=>{
        const a=.809,h=6.096,s=6.648;
        const l=[-a,h,.615],r=[a,h,.615],u=[a,s,.697],v=[-a,s,.697];
        m.face(l,r,u,v,white,...board);
        if(m.near) {
          const frame=[l,r,u,v,l];
          strip(m,frame,.043,0x653822);
          for(const x of sides)m.beam([x*.673,6.588,.671],[x*.673,6.545,.132],.069,green);
          m.face(...[l,r,u,v].map(([x,y,z])=>[x,y,z-.031]),0x92654a,...cedar);
        }
      });
    }
  });
  ceiling(m);
  m.rect(0,0,10.81,5.87,10.03,6.94);
  m.rect(0,0,16.26,10.82,7.79,6.954);
}


// The broad planes run to the main ridge. The shorter slopes stop at
// the timber gable. They share their corner curves down to the eaves.
const hip=.554,outerX=8.38,outerZ=5.52,bargeX=5.32;
function skin(end,t,u) {
  const k=Math.min(1,t/hip),x=outerX-(outerX-bargeX)*k,z=outerZ*(1-t),v=u**4;
  const y=7.52+.78*t+1.13*t*t+.38*t**3+(.676-.33*t)*v+(end?.31*k*k*(1-v):0);
  return end?[z*u,y,x]:[x*u,y,z];
}
function rafter(m,end,u,flyer){
  const a=flyer?.001:.139,b=flyer?.252:.481;
  const drop=flyer?.325:.609;
  const r=flyer?.087:.103;
  const at=(t,i)=>{
    const [x,y,z]=skin(end,t,u);
    const angle=flyer?(.5+i)*half:i*PI/3;
    const k=flyer?1.278:1;
    return [x+cos(angle)*r*k,y-drop+sin(angle)*r*k,z];
  };
  const center=up(skin(end,a,u),-drop);
  for(let j=flyer?1:2;j<=(flyer?3:6);j++){
    const p=at(a,j),q=at(a,j+1);
    const p0=flyer?fly:edge(5,160+(j%3)*17,154,17);
    m.face(p,at(b,j),at(b,j+1),q,flyer?0xc7c7c6:0xd2d8d5,...p0);
  }
  if(flyer){
    m.face(at(a,2),at(a,3),at(a,0),at(a,1),0xc1b6b1,...stud);
  }else {
    const v=i=>uv(134+27*cos(i*PI/3),34-27*sin(i*PI/3));
    for(let i=0;i<6;i++)m.tri(center,at(a,i),at(a,i+1),0xe5d8b4,TEX.arch,[uv(134,34),v(i),v(i+1)]);
  }
}
function tiles(m,end) {
  const large=m.near,n=large?(end?12:20):(end?4:6),count=end?36:60;
  const rows=large?[0,.2,.396,hip,.772,1]:[0,hip,1];
  const p=(j,k)=>skin(end,rows[k],j*2/n-1);
  for(let j=0;j<n;j++){
    for(let k=0;k<rows.length-1;k++){
      if(end&&rows[k]>=hip)break;
      const u=large?j%4/4:0,v=large?u+.25:1;
      const t=large?(k<3?k/3:(k-3)/2):0,b=large?t+(k<3?1/3:1/2):1;
      const map=(x,y)=>uv(4+248*x,132-128*y);
      m.face(p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1),0xe6e4dc,TEX.dorm,
        [map(u,t),map(v,t),map(v,b),map(u,b)]);
    }
    const a=p(j,0),b=p(j+1,0),c=up(a,large?-.239:-.415),d=up(b,large?-.239:-.415);
    m.face(c,d,b,a,0xe7e1dd,...(large?gate(4,136,93,28):tileEnds));
    const q=up(p(j,large?3:1),-.502),r=up(p(j+1,large?3:1),-.502);
    m.face(c,d,r,q,large?0x483a32:0x493a33);
    if(large){
      m.beam(up(c,.036),up(d,.036),.084,0x813e30);
      const A=up(skin(end,.183,j*2/n-1),-.462),B=up(skin(end,.183,(j+1)*2/n-1),-.462);
      m.beam(A,B,.096,0x354e44);
    }
  }
  if(!large)return;
  for(let j=0;j<count;j++) {
    const u=(j+.5)*2/count-1;
    rafter(m,end,u,true);
    rafter(m,end,u,false);
  }
}
// One bowed timber gable closes each short side. Its bargeboards rise
// from the hip and the tip projects just beyond the weathered planking.
function tympanum(m) {
  const n=m.near?8:4,x=bargeX-.114;
  const a=i=>Math.abs(1-2*i/n);
  const p=i=>{
    const [u,y]=skin(true,hip,i*2/n-1);
    return [u,y-.081,x];
  };
  const q=i=>{
    const [u,y]=p(i);
    const [,t]=skin(false,1-a(i)*(1-hip),1);
    return [u,t-.051,x];
  };
  for(let j=0;j<n;j++){
    const b=i=>[uv(4+140*i/n,249),uv(4+140*i/n,173+73*a(i))];
    m.face(p(j),p(j+1),q(j+1),q(j),white,TEX.dorm,[b(j)[0],b(j+1)[0],b(j+1)[1],b(j)[1]]);
    if(!m.near)continue;
    m.beam(p(j),p(j+1),.092,0x4f3529);
    if(j>0&&j<n-1)m.beam(p(j),q(j),j===n/2?.107:.047,0x7d4536);
  }
  if(!m.near)return;
  for(const s of sides){
    const points=[0,.54,.78,1].map(t=>{
      const [v,y]=p(n*(1+s*t)/2);
      return [v,y+(.068+1.144*(1-t)**2.44),x+.081];
    });
    strip(m,points,.071,0x4d352c);
  }
  front(m,0,x+.161,.267,9.446,9.714,0xd6b58e,lotus);
}
// Raised spines and the small turned-up terminations are modelled in
// both levels. The stepped edging under the cap is reserved for close-up.
function ridge(m,points,w,c) {
  if(!m.near){
    strip(m,points,w,c);
    return;
  }
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j];
    m.beam(up(a,-w*.273),up(b,-w*.273),w*1.079,0x40454b);
    m.beam(up(a,w*.047),up(b,w*.047),w*1.367,0x686b6c);
    m.beam(up(a,w*.495),up(b,w*.495),w*.701,c,6);
  }
}
function roof(m) {
  around(m,(end,i)=>{
    tiles(m,end);
    if(end){tympanum(m);return;}
    for(const s of sides) {
      const along=t=>up(skin(false,t,s),.073);
      const legs=m.near?[-.02,.06,.17,.32,.44,hip]:[-.02,.21,hip];
      const top=legs.map((t,j)=>up(along(t),j===0?.174:0));
      ridge(m,top,.166,slate);
      const pitch=(m.near?[hip,.656,.772,.891,1]:[hip,.78,1]).map(along);
      ridge(m,pitch,.168,slate);
      if(!m.near)continue;
      const tip=top[0];
      shaft(m,tip[0],tip[2],6,[[tip[1]-.149,.134],[tip[1]+.111,.092],[tip[1]+.244,.048]],
        [slate,0x555b60]);
      m.beam(up(tip,.195),up(tip,.286),.087,0x343e46);
      for(let j=1;j<top.length;j++)m.beam(up(top[j-1],-.469),up(top[j],-.469),.204,0x773829);
    }
  });
  const count=m.near?12:6;
  const spine=Array.from({length:count+1},(_,j)=>up(skin(false,1,j*2/count-1),.109));
  ridge(m,spine,.223,slate);
  for(const s of sides) {
    const tip=spine[s>0?count:0],end=[s*5.416,10.606,0];
    m.beam(tip,end,.197,0x424a4d);
    if(m.near){
      shaft(m,end[0],0,7,[[10.211,.102],[10.533,.123],[10.69,.074]],[0x414649,0x53565a]);
      m.tri([end[0],10.61,-.115],[end[0],10.61,.115],[end[0]+s*.022,10.74,0],0x434a4d);
    }
  }
}


// Low openwork screen in the archival view, with a gap aligned to the
// central passage. The exact length and present extent are unknown.
function gardenScreen(m,x) {
  const z=9.324,w=7.2,n=3;
  m.rect(x,z,w+.22,.266,1.383);
  m.frame(x,z,0,()=>{
    for(let i=0;i<=n;i++){
      const a=w*(i/n-.5);
      if(m.near)m.box(a,0,.208,.247,-.213,1.041,0xb6b8ae);
      else front(m,a,.038,.18,-.15,1.04,0xabaea4);
    }
    if(!m.near){
      front(m,0,0,w,.058,1.023,0xb8bbaf,grit);
      return;
    }
    m.box(0,0,w+.3,.281,1.01,1.08,0xbdbfb1);
    m.box(0,0,w,.136,-.19,.112,0x88897e);
    m.beam([-w*.5,.556,.03],[w*.5,.556,.03],.044,0xa7a99d);
    for(const y of [.337,.779])m.beam([-w*.5,y,.03],[w*.5,y,.03],.044,0xafb19e);
    for(let j=0;j<n;j++)for(let k=0;k<5;k++){
      const a=-w/2+j*w/n+.331+.434*k;
      m.beam([a,.106,0],[a,1.019,0],.056,0x989989);
      for(const y of [.337,.779]){
        const p=(i,r)=>[a+r*cos(i*PI/5),y+r*sin(i*PI/5),.071];
        for(let i=0;i<10;i++)
          m.face(p(i,.167),p(i,.219),p(i+1,.219),p(i+1,.167),i<5?0xbfc0af:0x969789);
      }
    }
  });
}
function marker(m) {
  m.frame(-8.15,-4.394,-half,()=>{
    m.rect(0,0,.829,.595,1.316);
    m.box(0,0,.842,.608,-.048,.122,0xb6b4a8);
    const q=[[-.35,.12,.261],[.35,.12,.261],[.35,1.318,.077],[-.35,1.318,.077]];
    m.face(...q,0xf0ebe4,...grit);
    front(m,0,-.226,.7,.12,1.318,0xded7cc,grit);
    flat(m,0,-.075,.7,.305,1.318,0xf0e9d9,grit);
    for(const s of sides){
      const x=s*.35;
      m.face([x,.12,.261],[x,.12,-.226],[x,1.318,-.226],[x,1.318,.077],0xafa99c);
    }
  });
}
function patchGround(m,x,z,rx,rz,y,seed,color,art) {
  const n=m.near?17:8,rand=rng(seed),rim=[];
  for(let i=0;i<n;i++) {
    const a=i*PI*2/n,k=art?.84+rand()*.25:.70+rand()*.04;
    rim.push([x+cos(a)*rx*k,y+rand()*.018,z+sin(a)*rz*k]);
  }
  for(let i=0;i<n;i++) {
    const p=rim[i],q=rim[(i+1)%n];
    m.tri([x,y+.032,z],p,q,tint(color,.92+.087*rand()),...(art||[]));
    if(m.near){
      const f=art?.116:.413;
      const toe=([u,h,v])=>[u+f*(u-x),h-(art?.088:.064),v+f*(v-z)];
      m.face(p,toe(p),toe(q),q,tint(color,.86+.15*rand()),...(art||[]));
    }
  }
}
// Ragged, earth-coloured walking strips join the small flight to the
// existing street verge. Turf is isolated for the runtime snow line.
function garden(m) {
  for(const s of sides)gardenScreen(m,s*5.237);
  marker(m);
  for(const [x,z,w,d]of [[0,-5.95,1.23,1.53],[0,5.91,1.29,1.49],[-11.11,-.17,4.21,1.431]])
    patchGround(m,x,z,w,d,.021,8221+x*13,0xe3c797,grit);
  if(m.near) {
    patchGround(m,-8.87,3.216,.899,3.626,.047,407,0xd5bd91,grit);
    patchGround(m,-4.154,7.317,5.634,.72,.072,130,0xd9c295,grit);
    patchGround(m,4.862,7.01,3.149,.78,.036,151,0xd9c295,grit);
  }
  m.turf(()=>{
    for(const [x,z,w,d]of [[-5.55,-6.27,3.26,1.16],[5.216,-6.12,3.061,1.06],
      [-4.726,5.696,2.574,.92],[4.34,5.86,2.371,.85],[9.761,.042,1.826,4.378]]){
      patchGround(m,x,z,w,d,.026,8348+z*31,0x81945a);
    }
  });
}
// Weeping willow silhouettes frame both elevations. A forked crown and
// hanging sprays catch different light. The deciduous range disappears
// in winter while the branching frame remains over the ground.
function willow(m,x,z,h,r,seed){
  const rand=rng(seed),n=m.near?11:5;
  const dir=seed%2===0?-1:1;
  const base=[x,-.249,z],a=[x+.209*dir,h*.311,z+.063],b=[x+.044,h*.566,z-.243],top=[x+.321*dir,h*.834,z-.066];
  m.rect(x+.098*dir,z,.472,.457,h*.56);
  m.block(Array.from({length:8},(_,i)=>{
    const a=i*PI*.25;
    return [x+1.315*r*cos(a),z+1.315*r*sin(a)];
  }),h*.972,h*.26);
  const pt=(u,v,d)=>[u[0]+v[0]*d,u[1],u[2]+v[1]*d];
  if(m.near){
    const levels=[[base,.233],[[x,.47,z],.184],[a,.143],[b,.106],[top,.047]];
    for(let i=0;i<8;i++){
      const vec=j=>[cos(j*PI/4),sin(j*PI/4)];
      for(let j=1;j<levels.length;j++){
        const [p,w]=levels[j-1],[q,t]=levels[j];
        m.face(pt(p,vec(i),w),pt(p,vec(i+1),w),pt(q,vec(i+1),t),pt(q,vec(i),t),
          tint(0x5b4d3d,.87+.22*rand()));
      }
    }
  }else m.beam(base,b,.268,0x5f5141);
  const polar=(i,d,y,l=0)=>{
    const u=i*2*PI/n+seed*.71,v=cos(u),w=sin(u);
    return [x+r*(d*v-l*w),h*y,z+r*(d*w+l*v)];
  };
  const winter=rng(seed+2008);
  const middle=[x+.172*dir,h*.964,z-.112],inner=[],outer=[],skirt=[];
  for(let i=0;i<n;i++){
    const k=(i+1)%3;
    inner.push(polar(i,.491+.146*rand(),.867+.052*rand()));
    outer.push(polar(i,.832+.163*rand(),.755+.046*rand()+.018*k));
    skirt.push(polar(i,.849+.161*rand(),.547+.108*rand()));
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    const u=polar(i,.457,.604+.111*rand()),v=mix(u,outer[i],.861);
    if(m.near){
      m.beam(i%3===1?a:b,u,.104,0x695947);
      m.beam(u,v,.071,0x645443);
      m.beam(v,skirt[i],.052,0x705941);
      const fork=mix(outer[j],skirt[j],.391);
      m.beam(u,fork,.054,0x635445);
      // Fine tapering branchlets remain after the seasonal leaves fall.
      // Keep them inside the crown and above the occupied footpaths.
      for(let k=0;k<3;k++){
        const a=k===0?skirt[i]:k===1?fork:mix(v,skirt[i],.48);
        const d=i+(k===0?-.08:k===1?1.19:.29)+winter()*.18;
        const height=.312+winter()*.139;
        const radius=.839+winter()*.265;
        const b=polar(d,radius,a[1]/h*.582+height*.418);
        const c=polar(d+.049,radius-.049,height);
        const u=[a[0]+.037,a[1],a[2]+.028],w=[b[0]+.031,b[1],b[2]+.022];
        m.face(a,b,w,u,0x634d36);
        m.tri(b,c,w,0x66503e);
        if(k===1)m.tri(b,w,polar(d-.204,radius+.068,height+.036),0x806146);
      }
    }else m.beam(b,v,.071,0x66543e,3);
    m.foliage(()=>{
      const c=tint([0x557d43,0x729149,0x627f47][i%3],.85+.174*rand());
      m.tri(middle,inner[i],inner[j],tint(c,1.146));
      m.face(inner[i],inner[j],outer[j],outer[i],tint(c,1.04));
      m.face(outer[i],outer[j],skirt[j],skirt[i],tint(c,.93));
      m.tri(skirt[i],skirt[j],b,tint(c,.645));
      const count=m.near?8:2;
      for(let k=0;k<count;k++){
        const l=(k+.278*rand())/count;
        const q=mix(inner[i],inner[j],l),g=mix(outer[i],outer[j],l);
        const A=up(mix(q,g,.374+rand()*.354),r*(.022+rand()*.03));
        const d=Math.hypot(g[0]-x,g[2]-z)/r+.036+.061*rand();
        const B=polar(i+l,d,g[1]/h-.022+rand()*.065,-.029);
        const C=polar(i+l,d+.094+rand()*.109,.508+rand()*.138,.024);
        const D=polar(i+l,d+.113+rand()*.053,.274+rand()*.292,.037);
        const w=m.near?.069+rand()*.059:.224;
        const L=[B[0]+(B[2]-z)*w,B[1]-.032,B[2]-(B[0]-x)*w];
        const R=[C[0]+(C[2]-z)*w*.629,C[1]+.055,C[2]-(C[0]-x)*w*.629];
        const col=tint(c,.874+rand()*.344);
        m.tri(A,B,L,tint(col,1.07));
        m.face(B,C,R,L,col);
        m.tri(C,D,R,tint(col,.915));
        if(m.near&&k%2){
          const mid=mix(B,C,.491);
          m.tri(mid,mix(C,R,.462),polar(i+l,d+.16,.41+rand()*.113,-.069),tint(c,1.19));
        }
      }
    });
  }
}
function sapling(m,x,z,h,seed){
  if(!m.near)return;
  const rand=rng(seed),bud=[x,h*.37,z];
  m.rect(x,z,.427,.458,h*.795);
  m.block(Array.from({length:8},(_,j)=>{
    const a=j*PI/4;
    return [x+.876*cos(a),z+.876*sin(a)];
  }),h*.937,h*.365);
  m.beam([x,-.16,z],bud,.087,0x67533f);
  for(let i=0;i<5;i++){
    const a=i*2*PI/5,p=cos(a),q=sin(a),d=.338+rand()*.177;
    const b=[x+d*.674*p,h*(.568+.22*rand()),z+d*.674*q];
    m.beam(bud,b,.045,0x72593e);
    m.foliage(()=>{
      const c=tint(0x698947,.82+rand()*.405);
      const u=up(b,h*.147),v=up(b,-h*.173);
      const pt=i=>[b[0]+.302*cos(i*half),b[1],b[2]+.341*sin(i*half)];
      for(let j=0;j<4;j++){
        m.tri(u,pt(j),pt(j+1),c);
        m.tri(v,pt(j),pt(j+1),tint(c,.736));
      }
    });
  }
}
function plantings(m) {
  willow(m,10.411,3.927,9.413,2.492,166);
  willow(m,-11.443,-8.376,9.942,2.503,577);
  willow(m,-12.346,6.378,8.57,2.09,371);
  willow(m,6.324,-9.106,8.114,2.32,193);
  sapling(m,-5.328,-6.057,2.032,340);
  sapling(m,8.684,-4.29,2.58,72);
  sapling(m,-5.69,9.783,.975,51);
  sapling(m,6.497,9.791,1.227,842);
}


export function songchonGate(m) {
  plinth(m);
  columns(m);
  gallery(m);
  rails(m);
  framework(m);
  roof(m);
  garden(m);
  plantings(m);
}
