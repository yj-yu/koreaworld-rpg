// Pyongsong Youth Open-Air Theatre. Local +z faces the entrance plaza.
// OSM w989870403 fixes the axis and outline. Facade details, stage
// and capacity appear in reports from 2020. Step and seat spacing are estimates.
import { PI, sin, cos, min, max, round, hypot, tint, mix } from './model-kit.mjs';

const front=7, theatre=8, paving=9;
const chalk=0xfbfaf1, pearl=0xe8ebeb, shade=0xbcc7ce, cobalt=0x194382, china=0x263fa3;
const blue=0x73b7eb, pale=0xa9c6ee, slate=0x586675, steel=0xacbaca, brass=0xe7b356;
const floor=.08;
const sides=[-1,1];
function patch(x,y,w,h) {
  const point=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [point(x,y+h),point(x+w,y+h),point(x+w,y),point(x,y)];
}
const towerGlass=patch(133,54,52,120), archGlass=patch(5,135,118,65);
const dove=patch(193,54,57,55), lyre=patch(194,117,55,54);
const door=patch(5,207,117,44), grille=patch(130,210,51,38), globe=patch(222,212,26,26);
const seatBack=patch(5,6,68,55), seatTop=patch(82,6,62,55), mass=patch(155,6,95,54);
const velvet=patch(6,70,60,118), lamps=patch(74,71,30,117), backdrop=patch(112,71,137,103);
const hem=patch(115,185,134,60);
const shutter=patch(6,6,107,104), sail=patch(121,6,127,105), pavingSlabs=patch(6,119,128,129);
const louvers=patch(144,121,104,52), enamel=patch(144,183,103,65);
const up=([x,z],y)=>[x,y,z];
const len=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
const mid=(a,b)=>mix(a,b,.5);
const tangent=([x,z],a,d)=>[x+d*cos(a),z+d*sin(a)];
function wall(m,a,b,y,t,c,cell=0,img) {
  m.face(up(a,y),up(b,y),up(b,t),up(a,t),c,cell,img);
}
function cover(m,pts,y,c,cell=0,img) {
  const [a,b,d,e]=pts.map(p=>up(p,y));
  if(!e)m.tri(a,b,d,c,cell,img);
  else m.face(a,b,d,e,c,cell,img);
}
function line(m,a,b,y,t,w,c) {
  m.beam(up(a,y),up(b,t),w,c);
}
function barrier(m,points,y,low) {
  if(!m.near)return;
  const [a,b,c]=points;
  const cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
  m.block(cross>0?points:points.slice().reverse(),y,low);
}
function railBlock(m,a,b,depth,h,low) {
  if(!m.near)return;
  m.frame(...mid(a,b),bearing(a,b),()=>m.rect(0,0,len(a,b)+.04,depth,h,low));
}
function walkStrip(m,a,b,w,y,overlap=.06) {
  if(!m.near)return;
  m.frame(...mid(a,b),bearing(a,b),()=>m.tread(0,0,len(a,b)+overlap,w,y));
}
function upright(m,x,z,w,d,y,t,c,cell=0,img) {
  const A=[x-w/2,z+d/2],B=[x+w/2,z+d/2],C=[B[0],z-d/2],D=[A[0],C[1]];
  wall(m,A,B,y,t,c,cell,img);
  wall(m,B,C,y,t,tint(c,.84));
  wall(m,D,A,y,t,tint(c,.88));
  cover(m,[A,B,C,D],t,tint(c,1.04));
  if(y>floor)cover(m,[D,C,B,A],y,tint(c,.65));
}
function relief(m,outline,z,d,c) {
  const [x,y]=outline.reduce(([u,v],[x,y])=>[u+x/outline.length,v+y/outline.length],[0,0]);
  for(let j=0;j<outline.length;j++){
    const [a,b]=outline[j],[s,t]=outline[(j+1)%outline.length];
    m.tri([x,y,z],[a,b,z],[s,t,z],c);
    m.tri([x,y,z-d],[s,t,z-d],[a,b,z-d],tint(c,.78));
    m.face([a,b,z],[s,t,z],[s,t,z-d],[a,b,z-d],tint(c,.66));
  }
}

// The glass rotunda is recessed below its first white belt. A single
// layer of glass runs between belts so its gilded sign cannot shimmer.
const bow=x=>47.48-.024*x*x;
function torch(m) {
  const n=m.near?18:6,z=46.32;
  m.ring(0,z,.83,.53,13.42,1.14,.78,14.52,brass,n);
  if(m.near)for(const [h,r] of [[13.62,1.02],[13.83,1.08],[14.21,1.19],[14.423,1.29]]){
    m.ring(0,z,r,r*.66,h,r+.06,r*.66+.05,h+.137,0xfbd375,n);
  }
  const tongues=[
    [[-1.03,14.5],[-1.53,15.12],[-1.56,15.62],[-1.05,16.21],[-.92,15.7],[-.21,15.48],[.32,14.5]],
    [[-.57,14.48],[-.99,15.44],[-.66,16.14],[.23,16.71],[.16,16.02],[.61,15.58],[.49,14.5]],
    [[.04,14.46],[.09,15.39],[.68,16.08],[1.41,16.22],[1.15,15.51],[1.47,15.53],[1.1,14.84],[.69,14.46]]
  ];
  if(m.near)tongues.forEach((p,j)=>relief(m,p,z+.46+j*.085,.92,[0xc6191d,0xea2b24,0xc81720][j]));
  else relief(m,[[-1.02,14.5],[-1.6,15.28],[-1.06,16.14],[-.68,15.92],[.23,16.71],[.42,16.05],[1.39,16.29],[1.2,15.68],[1.46,15.42],[.69,14.5]],z+.5,.9,0xe12523);
}
function emblem(m,x,z,half=false) {
  const h=half?1.96:.82,w=half?1.67:.82,y=half?9.32:9.15;
  const q=half?lyre:dove,n=half?18:24;
  const point=(v,u)=>[x+w*v,y+h*u,z];
  const center=point(0,0),facing=(v,u)=>mix(mix(q[0],q[1],v*.5+.5),mix(q[3],q[2],v*.5+.5),half?1+u:.5+u*.5);
  const edge=i=>{
    const a=-(half?PI:2*PI)*i/n;
    return [point(cos(a),sin(a)),facing(cos(a),sin(a))];
  };
  const back=([x,y,z])=>[x,y,z-.25];
  for(let i=0;i<n;i++){
    const [a,t]=edge(i),[b,r]=edge(i+1);
    m.tri(center,a,b,0xffffff,front,[facing(0,0),t,r]);
    m.face(a,b,back(b),back(a),shade);
    if(half)m.beam(a,b,.066,pearl);
  }
  if(!half)return;
  const [a]=edge(0),[b]=edge(n);
  m.face(a,b,back(b),back(a),chalk);
  const harp=(x,y)=>[x,y,z+.066];
  for(const s of sides){
    const pts=[[.83,8.88],[.73,8.68],[.82,8.41],[.65,8.11],[.48,7.98],[0,7.91]];
    for(let j=1;j<pts.length;j++) {
      const p=([x,y])=>harp(s*x,y);
      m.beam(p(pts[j-1]),p(pts[j]),.066,brass);
    }
  }
  for(const x of [-.47,-.23,0,.23,.47])m.beam(harp(x,8),harp(x,8.75),.048,brass);
  m.beam(harp(-.84,8.76),harp(.84,8.76),.07,brass);
}

function lobby(m) {
  const n=m.near?24:8;
  const rim=(x,p=0)=>[x,bow(x)+p];
  for(let i=0;i<n;i++){
    const a=-12+24*i/n,b=-12+24*(i+1)/n;
    const A=rim(a),B=rim(b);
    const strip=(lo,hi,t,w=cobalt)=>wall(m,rim(a,t),rim(b,t),lo,hi,w);
    const edge=(lo,hi,t,w)=>{
      strip(lo,hi,t,w);
      cover(m,[A,B,rim(b,t),rim(a,t)],hi,pearl);
      cover(m,[rim(a,t),rim(b,t),B,A],lo,shade);
    };
    if(m.near) {
      edge(4.02,5.38,.14,chalk);edge(12.07,13.55,.16,chalk);
      for(const h of [8.13,8.47,8.81,9.15])edge(h,h+.156,.19,pearl);
      strip(5.38,5.47,.04,slate);strip(11.97,12.07,.05,slate);
    } else {
      strip(4.02,5.38,.05,chalk);strip(12.07,13.55,.05,chalk);strip(8.21,9.17,.05,shade);
    }
    const band=(lo,hi,x,y,w,h)=>{
      const u=x+w*(i%2)/2;
      wall(m,A,B,lo,hi,0xffffff,front,patch(u,y,w/2,h));
    };
    band(5.38,8.54,5,53,118,75);
    band(8.54,12.07,5,135,118,65);
    cover(m,[[a,41.52],[b,41.52],B,A],13.55,shade);
    if(m.near)cover(m,[A,B,[b,41.52],[a,41.52]],4.02,0x9babb2);
    railBlock(m,A,B,.25,13.55,4.02);
    if(m.near) {
      if(i%2===0)line(m,rim(a,.02),rim(a,.02),5.38,12.03,.055,0x535f6c);
    }
  }
  const divisions=m.near?8:4;
  for(let k=0;k<divisions;k++) {
    const x=-3.93+7.86*k/divisions,u=-3.93+7.86*(k+1)/divisions;
    wall(m,rim(x,.089),rim(u,.089),6.04,7.24,0xffffff,front,patch(5+244*k/divisions,5,244/divisions,40));
  }
  if(m.near)emblem(m,0,47.78,true);
  else wall(m,[-1.64,47.77],[1.64,47.77],7.4,9.36,0xffffff,front,lyre);
  torch(m);
}

function threshold(m) {
  // Straight landings between the radiused ends leave the covered entrance open.
  const n=m.near?6:1;
  for(let j=0;j<n;j++){
    const y=1.04-.96*j/n,t=y-.96/n;
    const z=46.46+3.1*j/n,U=46.46+3.1*(j+1)/n;
    const w=6.54+j*.219,v=6.54+(j+1)*.219;
    const A=[-w,z],B=[w,z],D=[-v,U],C=[v,U];
    cover(m,[A,B,C,D],y,j%2?0xdcd6c9:0xd4cdbf);
    wall(m,D,C,t,y,0xb0a99b);
    m.tread(0,(z+U)*.5,2*w-.035,U-z+.024,y);
    if(m.near){
      line(m,D,C,y,y,.048,pearl);
      for(const s of sides)wall(m,[s*w,z],[s*v,U],floor,y,0xbfb6a5);
    }
  }
  m.box(0,44.01,13.08,4.9,-.1,1.04,0xb1ad9f,0,1,1,0xc9c6bb);
  m.tread(0,44.01,13,4.9,1.04);
  if(!m.near)return;
  for(const s of sides){
    const at=s*8.86;
    m.box(at,43.68,4.59,4.68,-.04,1.08,0xd5d8d7,0,1,1,0x536e45);
    m.rect(at,43.68,4.6,4.68,1.72);
    const a=[s*6.56,46.01],b=[s*8.08,49.68],d=[s*11.16,46.01],c=[s*11.35,46.75];
    for(const [u,v] of [[a,b],[b,c],[c,d]]){
      wall(m,u,v,floor,1.21,pearl);
      line(m,u,v,1.2,1.2,.16,chalk);
      railBlock(m,u,v,.19,1.21);
    }
    cover(m,[a,b,c,d],1.06,0x506d40);
    barrier(m,[a,b,c,d],1.71);
    for(const x of [s*5.25,s*10.79]){
      m.disc(x,43.12,.24,1.016,4.05,shade,10);
      m.rect(x,43.12,.49,.49,4.05);
      m.disc(x,43.12,.32,.988,1.32,slate,10);
    }
    upright(m,s*8.16,41.94,6.46,.143,.98,4.03,pearl);
    for(const x of [6.41,8.52])wall(m,[s*(x-.4),42.06],[s*(x+.4),42.06],2.09,3.47,0xffffff,front,grille);
    globePost(m,...b);
  }
  wall(m,[-4.91,42.04],[4.91,42.04],1.05,4.1,0xffffff,front,door);
  m.rect(0,41.94,22.33,.28,4.1);
  for(let j=0;j<=8;j++){
    const x=(j-4)*1.23;
    line(m,[x,42.09],[x,42.09],1.02,4.02,.072,steel);
    if(j%2){
      for(const s of sides){
        const p=[x+.145*s,42.18];
        line(m,p,p,1.87,2.47,.05,brass);
        for(const y of [1.91,2.44])line(m,p,[p[0],42.06],y,y,.043,brass);
      }
    }
  }
  for(const y of [1.09,3.31,4])line(m,[-4.97,42.12],[4.97,42.12],y,y,.078,steel);
  for(const x of [-6,-3,0,3,6]) {
    const q=up([x,bow(x)-.94],3.97);
    const p=(dx,dz)=>[q[0]+dx,q[1],q[2]+dz];
    m.face(p(-.2,-.2),p(-.2,.2),p(.2,.2),p(.2,-.2),0xffffff,front,globe);
  }
}
function globePost(m,x,z) {
  m.box(x,z,.62,.62,.04,1.26,pearl);
  m.disc(x,z,.19,1.21,1.37,slate,8);
  const f=(i,j)=>{
    const t=(j-1.5)*PI/4.5,a=2*PI*i/8;
    return [x+.296*cos(t)*cos(a),1.6+.29*sin(t),z+.296*cos(t)*sin(a)];
  };
  for(let j=0;j<3;j++)for(let k=0;k<8;k++)m.face(f(k,j),f(k+1,j),f(k+1,j+1),f(k,j+1),chalk,front,globe);
  m.disc(x,z,.15,1.81,1.88,0xfdfbec,8);
  m.rect(x,z,.66,.66,1.89);
}
function returnBands(m,s) {
  const center=s*14.24;
  if(!m.near){
    upright(m,center,43.12,4.96,4.48,-.1,14.61,pearl);
    wall(m,[center-1.88,45.45],[center+1.88,45.45],1.04,12,0x293856);
    wall(m,[center-1.88,45.45],[center+1.88,45.45],12,14.62,china);
    return;
  }
  m.box(center,43.2,4.97,4.52,-.08,1.02,0xb8bcc1);
  m.rect(center,43.5,5.14,5.49,14.49);
  m.box(center,42.23,4.75,2.93,.9,12.31,pearl);
  const q=[],n=9;
  const arc=(a,b,c,u,v,k)=>{
    for(let j=0;j<=n;j++)q.push([a+u*cos(c+k*j/n),b+v*sin(c+k*j/n)]);
  };
  for(let j=0;j<=5;j++)q.push([46.11-.51*sin(PI*j/10),1.06+2.48*j/5]);
  q.push([45.56,6],[45.56,9.25]);
  arc(43.41,11.82,0,2.15,2.86,PI/2);
  q.push([40.64,14.68],[40.64,12.25]);
  function skin(a,b,l,r,d,c,uv){
    const p=(t,x)=>[center+x,t[1]+(t[1]>14.67&&d===.045 ? .059:0),t[0]+d];
    m.face(p(a,l),p(a,r),p(b,r),p(b,l),c,uv===enamel?paving:uv?front:0,uv);
  }
  for(let i=1;i<q.length;i++){
    const a=q[i-1],b=q[i],upper=b[1]>11.83;
    skin(a,b,-1.85,1.85,0,0xffffff,
      upper?enamel:patch(133,54+(11.82-b[1])*10.87,52,(b[1]-a[1])*10.87));
    for(const h of sides) {
      const l=1.85*h,r=2.5*h;
      skin(a,b,l,r,.054,chalk);
      if(a[1]!==b[1]&&b[0]>41) {
        m.face([center+r,a[1],a[0]+.055],[center+r,b[1],b[0]+.055],[center+r,b[1],40.45],[center+r,a[1],40.45],pearl);
      }
    }
    if(i<q.length-1)for(const w of [-.42,0,.42])skin(a,b,w-.056,w+.056,.045,pearl);
  }
  wall(m,[center-.54,45.52],[center+.54,45.52],.29,.83,0xffffff,front,grille);
  emblem(m,center,45.73);
  for(const y of [1.02,1.16])line(m,[center-2.55,46.08],[center+2.55,46.08],y,y,.12,pearl);
}
function wing(m,s) {
  const wing=27.84,out=33.32,p=43.91,r=35.94;
  const A=[s*16.43,p],B=[s*wing,p],C=[s*wing,r],D=[s*out,r],E=[s*out,20.91];
  const bay=(a,b,start,end,n)=>{
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      const P=mix(a,b,u),Q=mix(a,b,v);
      const h=start+u*(end-start),k=start+v*(end-start);
      wall(m,P,Q,1.13,min(h,k),0xffffff,front,towerGlass);
      if(h!==k)m.tri(up(P,h),up(Q,k),up(h>k?P:Q,min(h,k)),0x323943);
      if(m.near){
        if(i)line(m,P,P,1.11,h,.138,pearl);
        if(i===n-1&&b===E)line(m,Q,Q,1.11,k,.184,pearl);
      }
    }
  };
  const rim=(x,d=0)=>[s*x,p+d];
  // White arched cheek and its narrow blue return over the lower glazing.
  bay(A,B,13.49,12.28,m.near?4:1);
  const X=t=>19.34+3.42*t*t;
  const profile=t=>1.1+11.49*t;
  const n=m.near?12:3;
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    const panel=(x,z,u,v,d,c)=>{
      m.face(up(rim(x,d),profile(a)),up(rim(z,d),profile(a)),up(rim(v,d),profile(b)),up(rim(u,d),profile(b)),c);
    };
    const top=(u,v)=>(profile(u)+profile(v))*.5;
    const c=top(a,b)<2.18?pearl:top(a,b)<4.28?cobalt:pale;
    panel(X(a)+1.22,wing,X(b)+1.22,wing,.1,c);
    panel(X(a),X(a)+1.07,X(b),X(b)+1.07,.17,chalk);
    panel(X(a)+1.07,X(a)+1.35,X(b)+1.07,X(b)+1.35,.155,0x254d89);
  }
  if(m.near)for(let j=0;j<7;j++){
    const y=4.02+j*1.02,l=X((y-1.1)/11.49)+1.37;
    wall(m,rim(l,.193),rim(wing,.193),y,y+.072,pearl);
  }
  const base=(a,b,n)=>{
    wall(m,a,b,-.08,1.13,0xbec3cb);
    if(!m.near)return;
    line(m,a,b,1.09,1.09,.18,chalk);
    const shift=bearing(a,b)-s*PI/2;
    for(let j=0;j<n;j++){
      const c=mix(a,b,(j+.5)/n);
      const vent=tangent(c,shift,-.081);
      wall(m,tangent(vent,bearing(a,b),-.53),tangent(vent,bearing(a,b),.53),.28,.84,0xffffff,front,grille);
    }
    for(const y of [.42,.77])wall(m,tangent(a,shift,-.045),tangent(b,shift,-.045),y,y+.032,steel);
  };
  base(A,B,0);base(B,C,3);base(C,D,1);base(D,E,3);
  bay(B,C,12.58,12.58,m.near?3:1);
  bay(D,E,11.72,12.42,m.near?5:1);
  wall(m,C,D,1.13,11.85,pale);
  wall(m,[C[0],r+.06],[D[0],r+.06],2.07,4.2,cobalt);
  if(m.near) {
    for(let i=0;i<=6;i++)line(m,C,D,4.2+1.06*i,4.2+1.06*i,.08,chalk);
    line(m,B,B,.95,12.62,.245,pearl);
    line(m,C,C,1.06,12.62,.244,pearl);
    line(m,D,D,1.06,11.63,.28,pearl);
    for(const z of [26.2,31.1])wall(m,[s*(out+.043),z-1.11],[s*(out+.043),z+1.11],1.16,11.71,china);
    globePost(m,s*28.1,44.19);
  }
  // Raked zinc eaves over both setbacks.
  const canopy=(x,z,X,Z,h,t)=>{
    const p=[s*x,z],q=[s*X,z],r=[s*X,Z],w=[s*x,Z];
    m.face(up(p,h),up(q,t),up(r,t),up(w,h),0xd3d7da,paving,sail);
    m.face(up(p,h-.86),up(q,t-.86),up(q,t),up(p,h),chalk);
    if(m.near)m.face(up(p,h-.86),up(q,t-.86),up(r,t-.86),up(w,h-.86),shade);
    wall(m,q,r,t-.86,t,pearl);
    wall(m,w,p,h-.86,h,shade);
    if(m.near){
      line(m,p,q,h,t,.13,pearl);
      line(m,q,r,t,t,.14,chalk);
      for(let i=1;i<=5;i++)line(m,mix(p,q,i/6),mix(w,r,i/6),h+(t-h)*i/6,h+(t-h)*i/6,.065,steel);
    }
  };
  canopy(14.87,44.91,28.94,21.04,14.19,12.88);
  canopy(27.58,36.95,34.32,20.91,13.01,12.26);
  m.rect(s*22.18,32.78,11.44,22.54,13.55);
  m.rect(s*30.56,28.65,5.66,14.7,12.28);
}
function clubhouse(m) {
  m.box(0,32.69,33.15,18.23,-.12,13.46,pearl,0,1,1,0xc3cbd0);
  m.rect(0,32.69,33.15,18.23,13.46);
  lobby(m);
  threshold(m);
  for(const s of sides) {
    returnBands(m,s);
    wing(m,s);
  }
}

// Sixteen small barrel vaults sit on a space frame above the apron.
function canopy(m) {
  const frontZ=8.48,backZ=30.68,base=16.62,bottom=13.83;
  const stride=2.75,side=j=>-22+j*stride,rows=m.near?5:1;
  const point=(i,j,y,d=0)=>[side(i),y,frontZ+(backZ-frontZ)*j/rows+d];
  for(let i=0;i<16;i++) {
    const arcs=m.near?8:2;
    const cap=t=>[side(i)+stride*t,base+.78*sin(t*PI)];
    for(let j=0;j<arcs;j++){
      const [x,h]=cap(j/arcs),[u,k]=cap((j+1)/arcs);
      m.face([x,h,frontZ],[u,k,frontZ],[u,k,backZ],[x,h,backZ],chalk,paving,sail);
      if(m.near)for(const z of [frontZ,backZ]){
        m.face([x,h,z],[u,k,z],[u,k-.11,z],[x,h-.11,z],pearl);
        m.beam([x,h-.12,z],[u,k-.12,z],.059,steel);
      }
    }
    if(!m.near){
      for(const z of [frontZ,backZ])m.tri([side(i),base,z],[side(i+1),base,z],[side(i+.5),base+.78,z],pearl);
      continue;
    }
    for(let j=1;j<rows;j++){
      const z=point(i,j,0)[2];
      for(const a of [0,.5]){
        const [x,h]=cap(a),[b,t]=cap(a+.5);
        m.beam([x,h-.1,z],[b,t-.1,z],.067,steel);
      }
    }
  }
  for(let j=0;j<=rows;j++) {
    if(m.near)m.beam(point(0,j,base-.08),point(16,j,base-.08),.173,steel);
    m.beam(point(.5,j,bottom),point(15.5,j,bottom),.205,0xd0d6da);
    if(m.near)for(let i=0;i<16;i++){
      const p=point(i+.5,j,bottom);
      m.beam(point(i,j,base-.12),p,.077,steel);
      m.beam(point(i+1,j,base-.12,.024),point(i+.5,j,bottom,.024),.072,0xc7cfd3);
      if(!j||j===rows){
        if(!i)m.beam(point(0,j,15.48,-.047),point(16,j,15.48,-.047),.085,0xe6e8e8);
        m.beam(point(i+.5,j,base+.63),point(i+.5,j,15.5),.065,shade);
      }
    }
    else for(let i=0;i<16;i+=2){
      m.tri(point(i,j,base-.12),point(i+2,j,base-.12),point(i+1,j,bottom),shade);
    }
  }
  if(m.near)for(let s=0;s<=16;s++) {
    const w=min(s+.5,15.5);
    m.beam(point(s,0,base-.08),point(s,rows,base-.08),.116,pearl);
    if(s===15)continue;
    m.beam(point(w,0,bottom),point(w,rows,bottom),.17,steel);
    for(let j=1;j<=rows;j++){
      const high=point(s,j%2?j-1:j,base-.13),low=point(w,j%2?j:j-1,bottom);
      m.beam(high,low,.09,steel);
      if(!s||s===16)m.beam(point(s,j%2?j:j-1,base-.11),point(w,j%2?j-1:j,bottom),.098,chalk);
    }
  }
  for(const s of sides){
    const x=s*20.625,z=11.66;
    if(m.near)m.disc(x,z,.49,.022,13.93,pearl,12);
    else wall(m,[x-.57,z],[x+.57,z],floor,13.99,pearl);
    m.rect(x,z,1.05,1.05,13.95);
    if(m.near) {
      for(const [y,w,c] of [[.09,.66,steel],[.49,.57,shade],[13.15,.69,shade],[13.48,.91,pearl]])m.disc(x,z,w,y,y+.34,c,10);
      for(const v of sides)line(m,[x,z],[x,z+v*2.02],12.26,13.84,.21,pearl);
      for(const u of [-15,-8,-2])m.box(u*s,25.65,.47,.53,13.38,13.9,slate);
    }
  }
}

const apron=x=>10.71+.0149*x*x;
function platform(m) {
  const height=1.28,n=m.near?28:8;
  const right=17.08,step=2.66;
  for(let j=0;j<n;j++){
    const a=(2*j/n-1)*right,b=(2*(j+1)/n-1)*right;
    const p=[a,apron(a)],q=[b,apron(b)];
    // The audience sees this edge from the north.
    wall(m,q,p,floor,1.19,0xffffff,theatre,hem);
    wall(m,q,p,1.19,height,slate);
    cover(m,[p,q,[b,23.66],[a,23.66]],height,0xb6aeb1);
    if(m.near){
      const edge=max(apron(a),apron(b))+.04,normal=bearing(p,q)+PI/2;
      const trim=j===0 ? .027 : j===n-1 ? -.027 : 0;
      m.tread((a+b+trim)/2,(edge+23.65)/2,b-a-.015-Math.abs(trim),23.65-edge,height);
      const u=tangent(p,normal,.5),v=tangent(q,normal,.5);
      walkStrip(m,tangent(u,bearing(p,q),max(trim,0)),tangent(v,bearing(p,q),min(trim,0)),.95,height,.004);
    }
    if(m.near)line(m,p,q,height,height,.065,0xd6c8bb);
  }
  for(const s of sides){
    const x=s*right,z=apron(right);
    wall(m,[x,z],[x,23.58],floor,height,0x615561);
    if(!m.near)continue;
    const f=17.21;
    const low=[s*(right+2.79),f],high=[s*right,f];
    m.face(up(high,floor),up(low,floor),up(low,.31),up(high,1.42),0x774753);
    line(m,high,low,1.42,.31,.12,0x9c7065);
    railBlock(m,high,low,.17,1.67);
    railBlock(m,[s*right,f+step],[s*(right+2.79),f+step],.15,1.67);
    for(let j=0;j<5;j++){
      const h=1.08-j*.2,l=right+j*.54;
      const a=[s*l,f],b=[s*(l+.54),f],c=[s*(l+.54),f+step],d=[s*l,f+step];
      cover(m,[a,b,c,d],h,0xc5bdad);
      wall(m,b,c,h-.2,h,0x897574);
      wall(m,c,d,floor,h,0x9e726a);
      m.tread(s*(l+.27),f+step/2,j ? .517:.537,step-.07,h);
      line(m,b,c,h,h,.049,0xe8cd7d);
    }
    // A lit vertical truss flanks each red acoustic return.
    for(const w of [14.36,18.35]){
      const xx=w*s,frontZ=20.46;
      wall(m,[xx+.47,frontZ],[xx-.47,frontZ],1.25,13.74,0xffffff,theatre,lamps);
      m.rect(xx,frontZ+.23,.98,.61,13.85);
      for(const dx of [-.46,.46]){
        line(m,[xx+dx,frontZ],[xx+dx,frontZ],1.18,13.78,.122,steel);
        line(m,[xx+dx,frontZ+.406],[xx+dx,frontZ+.406],1.18,13.78,.116,slate);
        for(let k=0;k<10;k++){
          const z=k%2?frontZ+.406:frontZ;
          line(m,[xx+dx,z],[xx+dx,frontZ*2+.406-z],1.28+1.23*k,2.51+1.23*k,.071,shade);
        }
      }
      for(const k of [0,1,2,3]){
        const y=3.14+k*2.81;
        m.box(xx,frontZ-.1,.4,.27,y-.19,y+.19,slate);
        wall(m,[xx+.176,frontZ-.253],[xx-.176,frontZ-.253],y-.16,y+.16,0xffffff,front,globe);
      }
    }
  }
}
function stage(m) {
  canopy(m);
  platform(m);
  const left=-10.25,right=10.25;
  wall(m,[14.58,23.42],[-14.58,23.42],floor,12.97,0x173161);
  wall(m,[right,23.32],[left,23.32],1.27,10.75,0x131827);
  wall(m,[9.25,23.19],[-9.25,23.19],2.01,9.68,0xffffff,theatre,backdrop);
  m.rect(0,23.35,29.3,.44,13.09);
  for(const s of sides){
    const near=13.65*s,outer=18.72*s;
    const projection=[[near,23.52],[s*14.04,20.94],[outer,20.94],[outer,23.72]];
    barrier(m,projection,13.73);
    wall(m,projection[0],projection[1],1.21,13.64,0x1b3469);
    wall(m,[s*14.04,20.94],[outer,20.94],floor,13.67,0xffffff,theatre,velvet);
    wall(m,[s*14.04,20.86],[outer,20.86],6.41,7.72,0x887583);
    wall(m,[s*18.73,20.91],[s*33.37,20.91],floor,11.76,0xb5cce4);
    m.face([outer,11.76,20.91],[33.37*s,11.76,20.91],[33.37*s,12.21,20.91],[outer,13.53,20.91],pearl);
    m.rect(s*26.02,21.32,14.72,1.38,13.41);
    if(!m.near)continue;
    const n=16;
    const point=t=>[s*16.36+1.96*cos(t),13.67-2.05*sin(t),20.8];
    const badge=t=>mix(mix(lyre[3],lyre[2],.5-.5*cos(t)),mix(lyre[0],lyre[1],.5-.5*cos(t)),sin(t));
    for(let i=0;i<n;i++){
      const a=i*PI/n,b=(i+1)*PI/n;
      m.tri([s*16.36,13.67,20.8],point(a),point(b),0xffffff,front,[mid(lyre[3],lyre[2]),badge(a),badge(b)]);
      m.beam(point(a),point(b),.059,pearl);
    }
    line(m,[outer,20.76],[s*33.39,20.76],13.59,12.11,.29,pearl);
    for(const [x,w,c] of [[19.16,1.72,blue],[24.30,8.56,0xe4e6f1],[30.12,3.08,0x995052],[32.64,1.04,pearl]])wall(m,[(x-.5*w)*s,20.83],[(x+.5*w)*s,20.83],.72,11.68,c);
    for(let i=0;i<9;i++){
      const y=1.33+1.125*i;
      wall(m,[s*18.81,20.76],[s*32.21,20.76],y,y+.22,0x863c4d);
    }
    m.box(25.55*s,20.33,12.58,.68,-.03,.72,0x703342,0,1,1,0xad6773);
    m.rect(25.55*s,20.33,12.58,.68,.78);
    for(let i=0;i<5;i++){
      const x=(14.46+i*.95)*s;
      line(m,[x,20.85],[x,20.85],1.3,6.41,.128,0x8c1b23);
      line(m,[x,20.85],[x,20.85],7.7,11.62,.1,0x911b25);
    }
  }
  if(m.near){
    for(const z of [17.19,21.35]){
      for(const y of [12.19,13.18])line(m,[-18.67,z],[18.67,z],y,y,.133,steel);
      for(let i=0;i<32;i++){
        const h=i%2?13.18:12.19;
        line(m,[-18.56+i*1.16,z],[-17.4+i*1.16,z],h,25.37-h,.078,slate);
      }
      for(const x of [-16,-12,-8,-4,0,4,8,12,16]) {
        line(m,[x,z],[x,z],13.16,13.86,.091,slate);
        m.box(x,z,.47,.6,11.56,12.18,0x27333e);
        wall(m,[x+.2,z-.32],[x-.2,z-.32],11.69,12.08,0xffffff,front,globe);
      }
    }
  }
}

// Profile breaks coincide with the five clear radial stairs. Depth runs
// north, with two extra transverse landings after rows 15 and 30.
const bands=[[0,-.58],[.94,-.58],[6.57,-.08],[12.2,1.25],[13.92,1.25],[19.51,3.15],[25.32,5.68],[27.04,5.68],[30.4,7.73],[33.98,10.48]];
const edges=[[0,33.98],[21,33.98],[28,30.4],[32,27.04],[33,25.32],[36,19.51],[40,13.92],[41,12.2],[44,6.57]];
const rim=[[0,36.48,12.35],[10,37.88,3.4],[15,38.04,-3.58],[21,37.46,-9.55],[24,36.87,-13.35],
  [28,34.26,-18.75],[30,31.26,-22.42],[32,28.6,-25.8],[33,26.8,-27.65],[36,21.24,-32.58],
  [40,15.1,-38.06],[41,12.99,-39.04],[44,7.38,-42.41]];
const cuts=[0,10,15,21,24,28,30,32,33,36,40,41,44];
function interp(table,r,i=1){
  let j=1;
  while(j+1<table.length&&r>table[j][0])j++;
  const a=table[j-1],b=table[j];
  return a[i]+(b[i]-a[i])*(r-a[0])/(b[0]-a[0]);
}
const span=j=>interp(edges,j);
const pitch=.816,crossing=1.918;
const dist=j=>pitch*j+crossing*((j>=15)+(j>=30));
const landing=j=>j===15||j===30;
const step=j=>floor+j*.2;
const locus=(s,x,d)=>[s*x,interp(bands,x)-d];
const edgeAt=(s,j,prior=false)=>locus(s,span(j),dist(j)-(prior&&landing(j)?crossing:0));
const rimDepth=rim.map(([i,x,z])=>[dist(i),x,z]);
function rimAt(s,j,prior=false) {
  const d=dist(j)-(prior&&landing(j)?crossing:0);
  return [s*interp(rimDepth,d),interp(rimDepth,d,2)];
}
function section(s,j,k,i,back=false) {
  const x=bands[i][0],u=bands[i+1][0],w=min(u,span(j)),v=min(u,span(k));
  if(w<=x+.01)return;
  const d=dist(j),e=dist(k)-(back&&landing(k)?crossing:0);
  const points=[locus(s,x,d),locus(s,w,d),locus(s,v,e)];
  if(v>x+.01)points.push(locus(s,x,e));
  return points;
}
const chairColour=(i,j)=>i<3||i===4&&j>=30?0x2c78db:i>6?0xf0ce4e:j<15?0xce3240:0xed805e;
function chairs(m,s,i,j,y) {
  // Each blue, coral or yellow shell has its own pan, back and dark riser.
  // The 5,000 places are reported. This symmetric distribution is inferred.
  const a=bands[i][0],b=min(span(j+1),bands[i+1][0]);
  if(a>=b-.01)return 0;
  const d=dist(j),u=locus(s,a,d),v=locus(s,b,d);
  const n=round(len(u,v)/.463)+(i===2&&j<2?1:0);
  const c=chairColour(i,j);
  for(let k=0;k<n;k++) {
    const p=(v,t,h)=>{
      const [x,z]=locus(s,a+(b-a)*(k+v)/n,d+t);
      return [x,y+h,z];
    };
    const left=p(.093,.53,.26),right=p(.907,.53,.26);
    if(!k||k+1===n||j%15===0||j%15===14||j===43) {
      const l=p(.964,.694,.56),r=p(.036,.694,.56);
      m.face(left,right,l,r,c,theatre,patch(5,15,68,46));
      m.face(r,l,p(.862,.716,.644),p(.138,.716,.644),tint(c,1.06),theatre,patch(6,6,66,9));
    } else m.face(left,right,p(.964,.722,.64),p(.036,.722,.64),c,theatre,seatBack);
    m.face(p(.064,.11,.226),p(.936,.11,.226),right,left,tint(c,.94),theatre,seatTop);
    m.face(p(.32,.37,0),p(.68,.37,0),p(.68,.37,.25),p(.32,.37,.25),0x565f67);
    if(k===0||k+1===n) {
      const f=k===0 ? .1:.9;
      m.tri(p(f,.11,.224),p(f,.53,.262),p(f,.48,.135),tint(c,.64));
      m.tri(p(f,.53,.264),p(f,.694,.558),p(f,.66,.251),tint(c,.59));
      const slot=k===0 ? .32:.68;
      m.face(p(slot,.21,0),p(slot,.49,0),p(slot,.49,.236),p(slot,.25,.22),0x727578);
    }
  }
  return n;
}
function transverse(m,s,i,j) {
  const x=bands[i][0],v=min(span(j),bands[i+1][0]);
  if(x>=v-.01)return;
  const d=dist(j),w=step(j),a=locus(s,x,d-crossing),b=locus(s,v,d-crossing),c=locus(s,v,d),e=locus(s,x,d);
  cover(m,[a,b,c,e],w,0xe9dfc9);
  if(!m.near)return;
  const l=mid(a,e),r=mid(b,c),ideal=crossing*(v-x)/len(l,r);
  walkStrip(m,l,r,ideal,w,.48);
  for(const u of [l,r])m.tread(...u,.33,crossing-.44,w);
  line(m,a,b,w,w,.053,0xe4c478);
}
function tiers(m,s) {
  let total=0;
  for(let j=0;j<44;j++) {
    const y=step(j+1);
    for(let i=0;i<bands.length-1;i++) {
      if(landing(j))transverse(m,s,i,j);
      const points=section(s,j,j+1,i,true);
      if(!points)continue;
      const aisle=i%3===0;
      cover(m,points,y,aisle?0xddd7cb:0xb2b2ae);
      wall(m,points[0],points[1],step(j),y,aisle?0xb1a180:0x92908b);
      if(!aisle){total+=chairs(m,s,i,j,y);continue;}
      const [x,z]=bands[i],w=bands[i+1][0]-x;
      if(i||s>0)m.tread(i?s*(x+w/2):0,z-dist(j)-pitch/2,i?w:2*w,pitch+.004,y);
      const [a,b]=points;
      line(m,a,b,y,y,.061,i?0xe8c453:0xd7c994);
    }
  }
  for(let p=1;p<cuts.length;p++){
    const start=cuts[p-1],end=cuts[p];
    for(let i=1;i<bands.length-1;i++)if(i%3){
      const q=section(s,start,end,i,true);
      if(q)barrier(m,q,step(end)+.64);
    }
  }
  if(total!==2500)throw Error('Unexpected theatre seating capacity '+total);
}

function distantTiers(m,s) {
  for(const [a,b] of [[0,15],[15,21],[21,28],[28,30],[30,32],[32,33],[33,36],[36,40],[40,41],[41,44]]){
    for(let i=0;i<bands.length-1;i++) {
      if(landing(a))transverse(m,s,i,a);
      const q=section(s,a,b,i,true);
      if(!q)continue;
      const aisle=i%3===0,y=step(a)+(aisle?0:.46),h=step(b)+(aisle?0:.45);
      const pts=q.map((p,k)=>up(p,k<2?y:h));
      const c=aisle?0xd2ccbd:chairColour(i,a);
      if(q.length===3)m.tri(...pts,c);
      else if(aisle)m.face(...pts,c);
      else m.face(...pts,c,theatre,mass);
      if(!aisle&&(landing(a)||!a))wall(m,q[0],q[1],step(a),y,tint(c,.66));
    }
  }
}
function parapet(m,s,a,b,ya,yb,rail) {
  const normal=bearing(a,b)-s*PI/2;
  const p=tangent(a,normal,.27),q=tangent(b,normal,.27);
  m.face(up(a,-.12),up(b,-.12),up(b,yb),up(a,ya),cobalt);
  if(!m.near){
    m.face(up(a,ya),up(b,yb),up(b,yb+.28),up(a,ya+.28),pearl);
    return;
  }
  m.face(up(p,ya),up(q,yb),up(q,.02),up(p,.02),0x264c90);
  m.face(up(a,ya),up(b,yb),up(q,yb),up(p,ya),chalk);
  railBlock(m,mid(a,p),mid(b,q),.39,max(ya,yb)+.91);
  const toe=tangent(a,normal,-.106),heel=tangent(b,normal,-.106);
  wall(m,toe,heel,-.08,.69,0xb8c0c7);
  const joints=Math.ceil(len(a,b)/3.8);
  for(let k=1;k<joints;k++){
    const f=k/joints,u=tangent(mix(a,b,f),normal,-.012);
    line(m,u,u,.72,ya+(yb-ya)*f-.17,.045,0x1d4073);
  }
  line(m,a,b,ya,yb,.183,chalk);
  line(m,a,b,ya-.29,yb-.29,.085,0xb4ceea);
  line(m,toe,heel,.68,.68,.116,pearl);
  if(!rail)return;
  for(const h of [.26,.64,.99])line(m,a,b,ya+h,yb+h,.08,pearl);
  const count=Math.ceil(len(a,b)/3.6);
  for(let j=0;j<count;j++){
    const p=mix(a,b,j/count),y=ya+(yb-ya)*j/count;
    line(m,p,p,y,y+1.1,.14,chalk);
    m.disc(...p,.145,y+1.08,y+1.21,shade,6);
  }
}
function perimeter(m,s) {
  const count=m.near?Array.from({length:45},(_,k)=>k):cuts;
  for(let k=1;k<count.length;k++){
    const j=count[k-1],i=count[k],h=step(i);
    const a=edgeAt(s,j),b=rimAt(s,j),u=edgeAt(s,i,true),v=rimAt(s,i,true);
    const approach=(a,b,u,v,y,t)=>{
      const p=mid(a,b),q=mid(u,v);
      if(!m.near){
        m.face(up(a,y),up(b,y),up(v,t),up(u,t),0xbfc3c3);
        return;
      }
      cover(m,[a,b,v,u],t,0xd4d1c8);
      if(t>y) {
        wall(m,a,b,y,t,0xa5a297);
        line(m,a,b,t,t,.052,0xe8cd82);
      }
      walkStrip(m,p,q,min(len(a,b),len(u,v))-.03,t,.24);
    };
    approach(a,b,u,v,step(j),h);
    if(landing(i))approach(u,v,edgeAt(s,i),rimAt(s,i),h,h);
  }
  const top=i=>max(3.98,step(i)+1.72);
  for(let i=1;i<rim.length;i++) {
    const j=rim[i-1][0],k=rim[i][0],p=rimAt(s,j),q=rimAt(s,k);
    parapet(m,s,p,q,top(j),top(k),j>=21);
  }
  const a=edgeAt(s,44),b=rimAt(s,44),c=[0,-44.11],d=[0,-.58-dist(44)];
  const u=locus(s,.94,dist(44));
  cover(m,[a,b,c,u],step(44),0xc7c5bc);
  cover(m,[u,c,d],step(44),0xc7c5bc);
  parapet(m,s,b,c,top(44),top(44),true);
  m.tread(s*3.44,-41.17,6.95,2.71,step(44));
  m.tread(s*6.96,-41,1.04,1.92,step(44));
}
function booth(m) {
  m.box(0,-42.94,10.84,2.23,8.81,11.37,pearl);
  m.rect(0,-42.94,10.87,2.26,11.65);
  m.box(0,-42.85,11.51,2.69,11.33,11.69,0x78abd3);
  if(m.near)for(const x of [-3.39,0,3.39]) {
    upright(m,x,-41.79,1.91,.12,9.8,10.67,0xffffff,front,archGlass);
    line(m,[x-1,-41.68],[x+1,-41.68],9.77,9.77,.088,steel);
  }
}

function arch(m,x,rise,width,z,top,open,hue) {
  const half=width/2,n=m.near?12:4;
  if(!m.near){
    wall(m,[x-half,z],[x+half,z],open?top-1.06:rise,top,0xa5c7db);
    for(let i=0;i<4;i++){
      const p=(i,r)=>[x+r*cos(PI*i/4),top+r*sin(PI*i/4),z];
      m.face(p(i,half),p(i,half-.32),p(i+1,half-.32),p(i+1,half),hue);
    }
    return;
  }
  for(const s of sides) {
    const u=x+s*(half-.14);
    m.box(u,z,.244,.56,rise-.03,top,hue);
    m.rect(u,z,.29,.55,top+.26);
  }
  for(let i=0;i<n;i++){
    const pos=(j,r,d)=>[x+r*cos(PI*j/n),top+r*sin(PI*j/n),z+d];
    const face=(r,d,v,w,c)=>m.face(pos(i,r,d),pos(i+1,r,d),pos(i+1,v,w),pos(i,v,w),c);
    face(half,.26,half,-.26,blue);
    for(const q of [-.26,.26])face(half,q,half-.28,q,hue);
    face(half-.28,.26,half-.28,-.26,0x4e9ac2);
    if(!open&&i%3===1)m.beam(pos(i,half-.23,0),[x,top-.06,z],.038,steel);
  }
  for(const q of [-.18,.18]){
    const a=[x-half+.22,z+q],b=[x+half-.22,z+q];
    wall(m,a,b,top-1.06,top+.01,0xffffff,paving,louvers);
    if(!open)wall(m,a,b,rise,top-1.06,0xffffff,paving,shutter);
  }
  if(open){
    railBlock(m,[x-half,z],[x+half,z],.48,top+.09,top-1.06);
    m.box(x,z,width-.38,.48,top-1.15,top-1.07,shade);
  } else m.rect(x,z,width-.29,.37,top);
  for(const q of [-.19,.19]){
    for(const y of [top-.08,top-1.01])line(m,[x-half+.12,z+q],[x+half-.12,z+q],y,y,.105,chalk);
    if(!open)for(const y of [rise+.29,rise+1.22])line(m,[x-.22,z+q],[x+.22,z+q],y,y,.062,steel);
  }
}
function gate(m,s) {
  // The central shutter is raised for free passage. The other two retain
  // their pale horizontal ribs as seen from the square and the apron.
  const a=[s*33.34,21.22],b=rimAt(s,0),stride=len(a,b)/3;
  m.frame(...mid(a,b),bearing(a,b),()=>{
    for(const j of [-1,0,1])arch(m,j*stride,floor,stride,0,4.02,j===0,0x61b5e4);
  });
}
function stair(m,s) {
  const x=39.63*s,width=2.82,z=7.09,d=.54,n=26,top=4.5,f=z-26*d;
  const run=[s*38.22,s*41.04];
  if(!m.near){
    const a=[run[0],z],b=[run[1],z],c=[run[1],f],q=[run[0],f];
    m.face(up(a,floor),up(b,floor),up(c,top),up(q,top),shade);
    m.face(up(b,-.15),up(c,-.15),up(c,top+.37),up(b,.36),pearl);
    m.box(x,f-1.76,width,3.52,-.14,top+.72,pearl);
    m.frame(s*37.72,f-1.79,PI/2,()=>arch(m,0,top,3.43,0,7.32,false,blue));
    return;
  }
  for(let i=0;i<n;i++){
    const h=floor+.17*(i+1),a=z-i*d,u=a-d;
    cover(m,[[run[0],a],[run[1],a],[run[1],u],[run[0],u]],h,0xd3cec2);
    wall(m,[run[0],a],[run[1],a],h-.17,h,0xaaa69b);
    line(m,[run[0],a],[run[1],a],h,h,.063,pearl);
    m.tread(x,a-d/2,width,d+.01,h);
  }
  const tip=f-3.58;
  m.box(s*39.16,(tip+f)/2,3.75,f-tip,4.06,top,pearl);
  m.tread(s*39.16,(tip+f)/2,3.75,f-tip,top);
  for(const u of run) {
    const a=[u,z],b=[u,f],h=.86;
    m.face(up(a,-.08),up(b,top-.65),up(b,top+.18),up(a,floor+.18),pearl);
    line(m,a,b,floor+h,top+h,.093,chalk);
    line(m,a,b,floor+.47,top+.47,.062,chalk);
    for(let i=0;i<=13;i++){
      const q=mix(a,b,i/13),y=floor+.34*i;
      line(m,q,q,y,y+.96,.128,pearl);
    }
    for(let i=0;i<7;i++){
      const p=mix(a,b,i/7),q=mix(a,b,(i+1)/7);
      railBlock(m,p,q,.21,.98+.64*(i+1));
    }
  }
  const b=[s*41.04,f],c=[s*41.04,tip],e=[s*37.34,tip];
  for(const [p,q]of [[b,c],[c,e]]){
    railBlock(m,p,q,.22,5.45);
    wall(m,p,q,top,top+.86,chalk);
    line(m,p,q,top+.89,top+.89,.082,steel);
  }
  m.frame(s*37.72,(tip+f)/2,PI/2,()=>arch(m,0,top,3.43,0,7.32,false,blue));
  // Piers below the stairs extend into the plinth, behind the white rake.
  for(const i of [4,10,16,22,27,31]){
    const u=z-d*i,y=min(top-.28,floor+.17*i-.18);
    m.box(x,u,width-.13,.42,-.04,y,pearl);
  }
  const a=[run[0],z],b1=[run[1],z],c1=[run[1],f],q1=[run[0],f];
  m.face(up(a,-.25),up(b1,-.25),up(c1,top-.46),up(q1,top-.46),shade);
}

function apronSlabs(m) {
  const slabs=(w,z,t,n,r)=>{
    if(!m.near){n=1;r=1;}
    for(let i=0;i<n;i++)for(let j=0;j<r;j++) {
      const x=w*(i/n-.5),u=w*((i+1)/n-.5),a=z+(t-z)*j/r,b=z+(t-z)*(j+1)/r;
      const c=tint(0xfffbf0,.98+.016*sin(i*2.91+j*5.73));
      cover(m,[[x,a],[u,a],[u,b],[x,b]],floor,c,paving,pavingSlabs);
    }
    m.tread(0,(z+t)/2,w,t-z,floor);
    const a=[-w/2,z],b=[w/2,z],c=[w/2,t],d=[-w/2,t];
    for(const [p,q]of [[a,d],[b,c]])wall(m,p,q,-.19,floor,0x9f9d98);
  };
  slabs(75.1,-.58,5.6,10,1);
  slabs(92,5.6,69.8,12,8);
  wall(m,[-46,69.8],[46,69.8],-.15,floor,0xbcb9ab);
  for(const s of sides)wall(m,[s*37.55,5.6],[s*46,5.6],-.13,floor,0xbcb9ab);
  if(m.near){
    for(let i=-2;i<=2;i++) {
      const x=i*14.45;
      line(m,[x,51],[x,69.74],floor,floor,.042,0xaaa8a3);
    }
    for(const z of [51.0,60.71,68.7])line(m,[-45.94,z],[45.94,z],floor,floor,.043,0xb8b4ae);
    for(const s of sides)for(const z of [21.22,45.8]){
      const x=42.05*s;
      cover(m,[[x-.28,z-1.21],[x+.28,z-1.21],[x+.28,z+1.21],[x-.28,z+1.21]],floor+.027,0xb6bab8,front,grille);
    }
  }
}
function verge(m,s) {
  // Only the line of deciduous crowns at the edge of the foreground
  // is visible in the completion photograph. The planter limits are a fit.
  const x=s*38.43,z=65.17;
  m.box(x,z,13.34,6.58,-.07,.37,0xbeb7ab,0,1,1,0x72685a);
  m.rect(x,z,13.45,6.62,.82);
  if(m.near){
    for(const q of sides) {
      m.box(x+q*6.59,z,.27,6.74,.35,.53,0xd1cbbb);
      m.box(x,z+q*3.22,12.85,.265,.36,.515,0xeee4d1);
    }
  }
  if(m.near)for(let i=0;i<16;i++){
    const a=x+5.83*cos(i*PI/8),b=z+2.44*sin(i*PI/8);
    const y=.79+.14*sin(i*2.1);
    m.ring(a,b,.77,.58,.36,.81,.56,y,i%3?0x476045:0x5f7048,7,0x61754c,i);
  }
  for(const [i,j,k,h,c] of [[-4.31,-.69,2.21,3.69,0x496847],[-.32,1.11,2.28,3.87,0x465b38],[3.81,-.51,2.36,3.64,0x627947]]) {
    const a=x+s*i,b=z+j;
    const trunk=[a,h*.58,b];
    if(m.near)m.beam([a,.33,b],trunk,.192,0x594236,5);
    else wall(m,[a-.15,b],[a+.15,b],.33,h,0x594236);
    m.rect(a,b,.47,.47,h+.61);
    const branches=m.near?7:1;
    for(let q=0;q<branches;q++){
      const angle=q*2*PI/7+.83*i;
      const t=m.near?(q ? .57:.12)*k:0,dx=t*cos(angle),dz=t*sin(angle);
      const r=m.near?k*(.51+.124*sin(q*2.66)):k;
      const y=h+(m.near?(q ? .62*sin(angle*2.28):1.17):0);
      if(m.near) {
        const root=mix([a,.54,b],trunk,.67),end=[a+dx,y-.22,b+dz];
        const fork=mix(root,end,.66);
        m.beam(root,end,.092,0x6a493a);
        for(const s of sides)m.beam(fork,[end[0]+s*.4*sin(angle),y+.22,end[2]-s*.44*cos(angle)],.056,0x604d37);
      }
      m.foliage(()=>{
        const n=m.near?6:4;
        const pos=(idx,s,v)=>{
          const d=angle+idx*PI*2/n,R=r*s*(1+.18*sin(7*d+3*v));
          return [a+dx+R*cos(d),y+r*(v+.13*sin(3*d+q)),b+dz+R*sin(d)];
        };
        for(let j=0;j<n;j++){
          const p=pos(j,1,.04),u=pos(j+1,1,.04);
          m.tri([a+dx,y-r*.91,b+dz],p,u,tint(c,.68+.1*sin(j+i)));
          if(m.near){
            const v=pos(j,.54,.7),w=pos(j+1,.54,.7);
            m.face(p,v,w,u,tint(c,.98+.15*sin(q+j)));
            m.tri(v,[a+dx,y+r*1.04,b+dz],w,tint(c,1.15+.16*cos(i+j)));
          } else m.tri(p,[a+dx,y+r,b+dz],u,c);
        }
      });
    }
  }
}

export function pyongsong(m) {
  apronSlabs(m);
  clubhouse(m);
  stage(m);
  for(const s of sides){
    gate(m,s);
    stair(m,s);
    if(m.near)tiers(m,s);
    else distantTiers(m,s);
    perimeter(m,s);
    verge(m,s);
  }
  booth(m);
}
