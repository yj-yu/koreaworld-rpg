// Ryomyong Street. Each mapped pair stands on one continuous shop podium.
// Heights and keys follow the OSM survey used by the map. Visible bands,
// roof plant, colours and openings are estimates from Commons 132274538,
// 131813254, 131813255, 132274388, 132274469 and 141034632 to 141034637.
// The six street elevations reuse the capital atlas, including its light map.
import { ShapeUtils, Vector2 } from 'three';
import { PI, TAU, DEG, sin, cos, abs, min, max, hypot, round, turn, add, mix, tint, TEX } from './model-kit.mjs';

const chalk=0xf7f7f3, china=0xeceee9, stone=0xe0e0d8, shell=0xd5dad6, nickel=0xabb7b7;
const sage=0x82b6a6, jade=0x549589, pool=0x397c73, pine=0x2b6056, bay=0x477b72;
const night=0x213234, blue=0x355863, teal=0x264e4c, coal=0x26363c, smoke=0x697477;
const brass=0xe9be72, pink=0xc04742, orange=0xd07229;
const sides=[-1,1], lift=([x,z],y)=>[x,y,z], at=(x,z,r,a)=>[x+r*cos(a),z+r*sin(a)];
const amber=[[.395,.29],[.457,.29],[.457,.73],[.395,.73]];
const pixel=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const glow=[pixel(61,64),pixel(74,64),pixel(74,50),pixel(61,50)];

function slab(m,a,b,y,t,c,tex=0,uv) {
  m.face(lift(a,y),lift(b,y),lift(b,t),lift(a,t),c,tex,uv);
}
function ledge(m,a,b,u,v,y,c) {
  m.face(lift(a,y),lift(b,y),lift(v,y),lift(u,y),c);
}
function panel(m,x,z,w,y,t,c,tex=0,uv) {
  slab(m,[x-w*.5,z],[x+w*.5,z],y,t,c,tex,uv);
}
function light(m,x,z,w,y,t,c=china) {
  panel(m,x,z,w,y,t,c,TEX.flame,amber);
}
function edge(m,[x,z],[a,b],draw) {
  m.frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),()=>draw(hypot(a-x,b-z)));
}
function profile(m,pts,y,c) {
  const tris=ShapeUtils.triangulateShape(pts.map(([x,z])=>new Vector2(x,z)),[]);
  for(const [a,b,d] of tris)m.tri(lift(pts[a],y),lift(pts[b],y),lift(pts[d],y),c);
}
function windows(m,a,b,y,t,c,cols,rows,tex=TEX.ryomyong) {
  m.wall(lift(a,y),lift(b,y),lift(a,t),lift(b,t),c,tex,cols,rows);
}
function lip(m,x,w,z,y,t,d,c,underside=nickel) {
  const l=x-w*.5,r=x+w*.5;
  panel(m,x,z,w,y,t,c);
  if(!m.near)return;
  ledge(m,[l,z],[r,z],[l,z-d],[r,z-d],y,underside);
  ledge(m,[l,z],[r,z],[l,z-d],[r,z-d],t,china);
}
function blade(m,x,z,w,d,y,t,c) {
  const a=[x-.5*w,z],b=[x+.5*w,z];
  slab(m,a,b,y,t,c);
  if(!m.near)return;
  const shade=tint(c,.82);
  for(const p of [a,b])slab(m,p,[p[0],z-d],y,t,shade);
  ledge(m,a,b,[a[0],z-d],[b[0],z-d],t,china);
}

// Below a metre wide these elements span less than one pixel at 870 m.
// Keep two perpendicular silhouettes instead of baking every pipe segment.
function mast(m,x,z,w,y,t,c) {
  panel(m,x,z,w,y,t,c);
  slab(m,[x,z-w*.5],[x,z+w*.5],y,t,c);
}

// The four round corners flare at their feet. The upper portion has just
// one thin line of windows. Four continuous belts project well beyond it.
function corner(m,levels,roof) {
  const n=m.near?12:5,x=16.27,z=16.12;
  const arc=(i,r)=>at(x,z,r,(-66+222*i/n)*DEG);
  const wall=(r,y,t,c,tex=0,rows=1,R=r)=>{
    for(let j=0;j<n;j++){
      const a=arc(j,r),b=arc(j+1,r),u=arc(j,R),v=arc(j+1,R);
      if(tex)m.wall(lift(a,y),lift(b,y),lift(u,t),lift(v,t),c,tex,1,rows);
      else m.face(lift(a,y),lift(b,y),lift(v,t),lift(u,t),c);
    }
  };
  const shelf=(r,d,y,c)=>{
    for(let i=0;i<n;i++)ledge(m,arc(i,r),arc(i+1,r),arc(i,d),arc(i+1,d),y,c);
  };
  const normal=5.45;
  for(const [j,[y,t,floors,g]] of levels.entries()){
    const k0=j===0?8:0,h=(t-y)/floors;
    if(k0)wall(6.67,y,y+h*k0,china,TEX.ryomyong,k0,normal);
    if(m.near){
      for(let j=0;j<n;j++){
        const a=arc(j,normal),b=arc(j+1,normal);
        const slot=j===2||j===9;
        windows(m,a,b,y+h*k0,t,china,1,floors-k0,slot?TEX.dorm:TEX.panel);
      }
      for(let u=k0+1;u<floors;u++)wall(normal+.043,y+u*h-.108,y+u*h+.044,nickel);
    }else wall(normal,y+h*k0,t,china);
    if(!g)continue;
    const d=g-t;
    if(m.near){
      shelf(normal,6.28,t,pine);
      wall(6.28,t,t+d*.19,jade);
      wall(6.28,t+d*.19,t+d*.33,pool);
      shelf(6.28,7.41,t+d*.33,shell);
      wall(7.41,t+d*.33,t+d*.49,china);
      wall(7.41,t+d*.49,t+d*.74,0xadcbc8,TEX.glass);
      wall(7.41,t+d*.74,t+d*.88,china);
      shelf(7.41,6.1,t+d*.88,shell);
      wall(6.1,t+d*.88,g,sage);
      shelf(normal,6.1,g,china);
      for(let i=0;i<n;i++)slab(m,arc(i,7.47),arc(i+1,7.47),t+d*.341,t+d*.475,china,TEX.flame,amber);
    }else{
      wall(7.25,t,t+d*.31,pool);
      wall(7.25,t+d*.31,t+d*.52,china,TEX.flame);
      wall(7.25,t+d*.52,g,stone);
      shelf(normal,7.25,t,pool);
      shelf(normal,7.25,g,china);
    }
  }
  const top=levels.at(-1)[1];
  wall(5.53,top,roof+3.6,stone,TEX.rim,1,5.19);
  shelf(5.1,5.52,roof+3.6,china);
  m.disc(x,z,5.13,roof+2.97,roof+3.78,stone,m.near?16:8);
  if(m.near){
    for(let i=0;i<6;i++){
      const [u,v]=arc(1+i*2,5.437);
      m.box(u,v,.406,.406,top-.46,roof+4.07,china);
    }
    for(const j of [2,9])windows(m,arc(j,5.581),arc(j+1,5.581),top,top+5.81,stone,1,2,TEX.dorm);
    for(let j=3;j<9;j++)for(let q=0;q<3;q++){
      const y=roof+.754+q*.432;
      slab(m,arc(j,5.461),arc(j+1,5.461),y,y+.17,nickel);
    }
  }
}

function centralBays(m,levels) {
  for(const [j,[base,top,count,next]] of levels.entries()){
    const h=(top-base)/count;
    for(const side of sides){
      const l=5.32*side,r=13.61*side;
      if(m.near){
        windows(m,[l,16.22],[r,16.22],base,top,0x56706e,2,count,TEX.glass);
        for(let i=0;i<count;i++){
          const y=base+i*h,z=18.471+(j?0:max(0,7-i)*.0603);
          lip(m,(l+r)*.5,abs(l-r),z,y,y+1.25,2.43,china,smoke);
          if(i%4===2||i<3)light(m,(l+r)*.5,z+.047,abs(l-r),y+.943,y+1.211);
        }
      }else windows(m,[l,18.56],[r,18.56],base,top,0xbdcfc5,1,count);
    }
    const w=11.2;
    if(m.near){
      panel(m,0,18.53,w,base,top,sage);
      for(const s of [-1,0,1]){
        const u=3.13*s;
        windows(m,[u-1,18.58],[u+1,18.58],base,top,0x91bea9,1,count,TEX.office);
      }
      for(const s of sides){
        blade(m,5.271*s,19.01,.53,2.9,base,top,jade);
        blade(m,1.575*s,18.93,.94,.407,base,top,stone);
        windows(m,[1.58*s-.285,18.972],[1.58*s+.285,18.972],base+.07,top-.12,0xcacac3,1,count,TEX.dorm);
        for(const u of [1.08,2.06,4.44])blade(m,s*u,18.832,.157,.37,base,top,china);
      }
      for(const y of [base,top-.412])blade(m,0,19.09,w,.56,y,y+.394,jade);
    }else windows(m,[-w*.5,18.79],[w*.5,18.79],base,top,0x83c5b2,3,count,TEX.dorm);
    if(next){
      const d=next-top;
      windows(m,[-12.8,19.023],[12.8,19.023],top,next,china,7,2);
      if(m.near)for(const s of sides)slab(m,[s*12.8,19.023],[s*12.8,22.17],top,next,stone);
      lip(m,0,25.4,19.2,top,top+d*.14,3.12,pool);
      if(m.near){
        lip(m,0,25.4,19.39,top+d*.37,top+d*.55,1.86,china);
        lip(m,0,25.4,19.37,top+d*.8,next,1.97,sage);
        light(m,0,19.449,25.4,top+d*.376,top+d*.536);
        for(const s of sides)for(const u of [1.57,4.44])blade(m,u*s,19.24,.31,.32,top+d*.14,top+d*.8,stone);
      }
    }
  }
}
function centralTower(m) {
  const h=m.site.h,roof=h-21.77,top=roof-5.16;
  const levels=[],bands=[14,11,11,11,11],between=7.41;
  const step=(top-15.56-4*between)/bands.reduce((a,b)=>a+b,0);
  let y=15.56;
  for(const [i,n] of bands.entries()){
    const t=y+n*step,b=i+1<bands.length?t+between:null;
    levels.push([y,t,n,b]);
    y=b;
  }
  m.box(0,0,32.29,32.06,15.3,roof,teal);
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    corner(m,levels,roof);
    centralBays(m,levels);
    windows(m,[-13.3,18.08],[13.3,18.08],top,roof,china,8,2,TEX.panel);
    if(m.near){
      for(let j=-4;j<=4;j++)blade(m,j*2.795,18.36,.32,2.48,top,roof+.27,china);
      light(m,0,18.53,24,roof-.73,roof-.389);
    }
  });
  // Louvred crown behind the four individual cylindrical caps.
  m.box(0,0,25.6,25.6,roof-.08,h-6.91,0xb0b2a7,TEX.office,2.85,2.3);
  m.box(0,0,19.4,19.4,h-6.88,h-5.87,shell);
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    if(m.near){
      for(let j=0;j<6;j++){
        const x=4.16*(j-2.5);
        panel(m,x-2.052,13.583,.227,roof+.366,h-7.36,china,TEX.clock,glow);
        for(let i=0;i<8;i++){
          const y=roof+1.18+i*1.435;
          lip(m,x,3.67,13.16,y,y+.478,.365,china);
        }
        for(const y of [roof+1.24,roof+6.982,roof+11.287])light(m,x,13.227,3.55,y,y+.377);
        for(let i=0;i<6;i++){
          const arc=a=>[x-2.05*cos(a*PI/6),h-7.33+1.66*sin(a*PI/6),13.425];
          m.beam(arc(i),arc(i+1),.394,china);
        }
        blade(m,x-2.05,13.54,.438,.62,roof,h-7.22,china);
        panel(m,x,13.26,3.9,roof+.26,roof+1.21,stone,TEX.clock,glow);
      }
    }else panel(m,0,13.13,25.6,h-7.72,h-5.65,china,TEX.clock,glow);
  });
  if(m.near){
    m.disc(0,0,.64,h-5.87,h-3.23,smoke,8);
    m.disc(0,0,.29,h-3.23,h,stone,6);
    m.box(0,0,2.1,.21,h-.426,h-.138,smoke);
  }else mast(m,0,0,.744,h-5.87,h,smoke);
  const pts=[];
  for(let i=0;i<4;i++)for(let u=0;u<=8;u++)pts.push(turn(...at(16.27,16.12,5.64,(-65+220*u/8)*DEG),i*PI/2));
  m.block(pts,roof+3.7,14.8);
  m.rect(0,0,26.8,26.8,h-5.65,roof);
}

// Eight flat faces. Each projecting grid folds back to a pair of recessed
// corner balconies. The folds continue vertically through the mechanical bands.
function gridWall(m,spans,y0,y1,w,z,tone,idx) {
  const f=6.74;
  windows(m,[-f,z-1.36],[f,z-1.36],y0,y1,tone,3,spans.at(-1).rows);
  const shades=idx%2===0;
  for(const side of sides){
    const a=side*w,b=side*f;
    if(m.near) {
      for(let i=0;i<spans.at(-1).rows;i++){
        const y=y0+(y1-y0)*i/spans.at(-1).rows;
        lip(m,(a+b)*.5,abs(a-b)+.21,z-.146,y,y+.77,1.6,china,pine);
      }
      if(shades)blade(m,side*(f-.064),z-.221,.267,1.28,y0,y1,china);
    }else windows(m,[a,z-.26],[b,z-.26],y0,y1,0x8db4a3,1,spans.at(-1).rows);
  }
  for(let j=0;j<spans.length;j++){
    const {y,t,bays,d,to,k}=spans[j];
    const p=(x,v,offset=0)=>[x,v?t:y,z+(v?to:d)+offset];
    const wall=(l,r,u,clr,b,n,tex)=>m.wall(p(l,0,u),p(r,0,u),p(l,1,u),p(r,1,u),clr,tex,b,n);
    const body=shades&&k===0?0x8bb2a4:tone;
    if(k===1)wall(-w,w,0,0xbabfbc,3,1,TEX.panel);
    else wall(-w,w,0,body,3,bays,TEX.office);
    if(!m.near)continue;
    for(const side of sides)m.face(p(w*side,0,.05),p(w*side,1,.05),[w*side,t,z-1.411],[w*side,y,z-1.411],shell);
    if(k===1){
      const strip=(x,t0)=>mix(p(x,0,.08),p(x,1,.08),t0);
      for(const u of [-1,0,1]){
        const x=w*u*.6667,a=x-w*.242,b=x+w*.242;
        m.face(strip(a,.17),strip(b,.17),strip(b,.81),strip(a,.81),teal);
      }
    }
    // The projecting ribs hinge over a half-height return strip.
    for(const u of [-1,-1/3,1/3,1]){
      const b=u*w,h=abs(u)>.9?.273:.181;
      const l=b-h,r=b+h;
      const c=k===1?nickel:chalk;
      m.face(p(l,0,.385),p(r,0,.385),p(r,1,.385),p(l,1,.385),c);
      for(const q of [l,r])m.face(p(q,0,.385),p(q,0,-.016),p(q,1,-.016),p(q,1,.385),shell);
      if(k===0&&abs(u)>.9&&idx%2===0)m.face(p(l,0,.423),p(r,0,.423),p(r,1,.423),p(l,1,.423),china,TEX.flame,amber);
    }
    if(k===0&&bays>2){
      const h=t-y;
      const row=round(bays*.49);
      const middle=y+row*h/bays;
      lip(m,0,w*2+.59,z+d+.49,middle-.533,middle+.558,.62,stone);
      for(let b=1;b<bays;b++){
        if(b===row)continue;
        const y0=y+h*b/bays;
        panel(m,0,z+d+.11,w*2,y0-.197,y0+.081,china);
      }
    }
  }
}
function crownRibs(m,top,floor,rad) {
  const width=.414214;
  const taper=y=>rad*(1.014-.133*(y-floor)/(top-floor));
  const v=(unit,y,forward=0)=>[unit*width*taper(y),y,taper(y)+forward];
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    const lo=floor-.38,hi=top-2.73;
    m.wall(v(-1,lo),v(1,lo),v(-1,hi),v(1,hi),0xb9c4c1,TEX.ryomyong,3,6);
    const y1=top-2.84,y2=top-1.19;
    m.face(v(-1,y1,.12),v(1,y1,.12),v(1,y2,.12),v(-1,y2,.12),china,TEX.flame,amber);
    if(!m.near)return;
    for(let k=0;k<=10;k++){
      const y=floor+.87+(top-4.77-floor)*k/10;
      const z=taper(y)+.433;
      lip(m,0,width*taper(y)*1.48,z,y,y+.351,.445,shell);
      if(k%4===1)light(m,0,z+.05,width*taper(y)*1.38,y+.025,y+.316);
    }
    for(const s of sides){
      m.beam(v(s,floor,.73),v(s,top-2.55,.31),.46,china);
      m.beam(v(s,top-2.79,.31),v(s,top-.19,.33),.311,china);
      m.beam(v(.741*s,floor+.31,.4),v(.741*s,top-3.21,.42),.452,china);
    }
    for(const u of [-4.48,-1.59,1.59,4.48]){
      const arch=[[u,floor-2.86,17.86],[u,floor+1.38,17.56],[u,floor+3.95,16.64],[u,floor+4.76,15.28],[u,floor+4.08,13.92],[u,floor+.25,rad+.42]];
      for(let j=0;j+1<arch.length;j++)m.beam(arch[j],arch[j+1],.438,china);
    }
  });
}
function steppedTower(m,rows,base,cap,counts,tone) {
  const h=m.site.h,top=h-cap,r=16.24;
  const level=(top-base)/rows;
  const spans=[];
  let y=base;
  const add=(size,bays,d,to=d,k=0)=>{
    const t=y+size*level;
    spans.push({y,t,bays,d,to,k,rows});y=t;
  };
  const starts=rows-counts.reduce((a,b)=>a+b,0)-(counts.length-.5);
  add(starts,round(starts),-.31);
  let last=-.31;
  for(const [j,n] of counts.entries()){
    const next=j%2?-.17:1.053;
    add(j===0?.5:1,1,last,next,1);
    add(n,n,next);
    last=next;
  }
  const first=PI/8;
  m.ring(0,0,17.62,17.62,base-.61,17.62,17.62,base+.036,stone,8,null,first);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    const w=i%2?4.17:4.6;
    if(m.near)gridWall(m,spans,base,top,w,r,tone,i);
    else {
      // One set of horizontal panes spans both narrow returns. The folded
      // grid in front hides its centre, even at a shallow viewing angle.
      const radius=r+.34,edge=radius*.414214+.014;
      windows(m,[-edge,radius],[edge,radius],base,top,0x859c92,6,rows);
      for(const {y,t,d,to,k} of spans){
        if(k)continue;
        panel(m,0,r+max(.395,d+.07),2*w+.54,y,t,tone,TEX.office,[[0,0],[.375,0],[.375,1],[0,1]]);
      }
    }
    const u=r+1.32;
    lip(m,0,10.26,u,top-.96,top+.123,3.16,china,stone);
    if(m.near){
      for(const s of sides)light(m,s*2.61,u+.05,4.92,top-.861,top-.207);
    }else{
      for(const side of sides){
        const p=(d,y,z)=>[side*4.48+d,y,z];
        m.face(p(-.28,top-.52,u),p(.28,top-.52,u),p(.28,top+3.96,u-.916),p(-.28,top+3.96,u-.916),china);
        if(!(i%2))light(m,side*4.543,u-.073,.427,base,top-.88);
      }
      panel(m,0,u-.916,9.27,top+3.76,top+4.33,china);
      light(m,0,u+.043,9.67,top-.86,top-.26);
    }
  });
  const rad=rows>50?9.43:9.08;
  const pts=Array.from({length:8},(_,i)=>at(0,0,17.69,PI/8+i*PI/4));
  profile(m,pts,top-.6,shell);
  m.block(pts,top+.11,base-.56);
  m.ring(0,0,rad*1.076,rad*1.076,top-.8,rad*.932,rad*.932,h-1.13,nickel,8,stone,first);
  crownRibs(m,h,top,rad+.044);
  m.disc(0,0,rad-1,h-1.17,h-.52,stone,8);
  if(!m.near)m.disc(0,0,rad-2,h-.52,h,stone,8);
  m.block(pts.map(([x,z])=>[x*.592,z*.592]),h,top-.82);
}

// The east pair has a stepped white base under a dark green cylindrical
// shaft. Its parapet is a plane cut on a bias, with posts above the edge.
function roundCrown(m,base,r,segments) {
  const top=m.site.h,ang=-109*DEG;
  const pos=(i,R=r)=>at(0,0,R,i*TAU/segments);
  const ordinate=i=>base+(top-base-2.12)*(.552+.448*cos(TAU*i/segments-ang));
  const v=(i,R,h=0)=>lift(pos(i,R),ordinate(i)+h);
  for(let i=0;i<segments;i++){
    const j=i+1,wall=(R,y)=>lift(pos(i,R),y);
    const a=v(i,r),b=v(j,r);
    m.face(wall(r,base),lift(pos(j),base),v(j,r,-.97),v(i,r,-.97),china);
    m.face(a,b,v(j,r,-.97),v(i,r,-.97),coal);
    m.tri([0,base+(top-base-2.12)*.552,0],a,b,smoke);
    if(!m.near)continue;
    m.face(v(i,r+.085),v(j,r+.085),v(j,r+.085,-.87),v(i,r+.085,-.87),coal);
    m.face(v(i,r+.106),v(j,r+.106),v(j,r+.106,-.211),v(i,r+.106,-.211),china,TEX.flame,amber);
    for(let q=0;q<5;q++){
      const y=base+1.05+q*2.447;
      if(y+1.315>=min(ordinate(i),ordinate(j))-1.09||q>0&&(i+q)%6===1)continue;
      slab(m,pos(i+.12,r+.086),pos(i+.653,r+.086),y,y+1.013,night);
    }
  }
  for(let j=0;j<12;j++){
    const i=(j/12+ang/TAU)*segments;
    const a=pos(i,r+.35),y=ordinate(i)+2.12;
    if(m.near){
      m.disc(...a,.233,base-.84,y,china,6);
      m.disc(...a,.266,y-.36,y,nickel,6);
    }else mast(m,...a,.452,base-.1,y,china);
  }
  const a=pos(-segments*.089,4.17),radius=5.321;
  const theta=2*PI/segments;
  m.disc(...a,radius-.048,base+.72,base+(top-base)*.606+.022,teal,m.near?18:10);
  const dome=(i,p)=>lift(at(...a,radius*cos(p),i*theta),base+(top-base)*.606+3.42*sin(p));
  for(let i=0; i<segments; i++){
    const n=m.near?5:2;
    for(let j=0;j<n;j++){
      const u=PI*j/(2*n),v=PI*(j+1)/(2*n);
      if(j===n-1)m.tri(dome(i,u),dome(i+1,u),dome(i,v),pine);
      else m.face(dome(i,u),dome(i+1,u),dome(i+1,v),dome(i,v),bay);
    }
  }
}
function cylinder(m,base,rows) {
  const low=rows<36,n=m.near?48:20,top=m.site.h-(low?14.91:18.02);
  const r=low?18.196:18.21;
  const atH=j=>base+(top-base)*j/rows;
  const levels=low?[5,5,6,8,8,4,2,2,9,9,6,5]:[8,8,6,14,14,5,4,4,18,18,10,8];
  const mark=rows-(low?4:6);
  const p=(i,R=r)=>at(0,0,R,i*TAU/n);
  for(let i=0;i<n;i++){
    const j=i+1,first=levels[Math.floor((i+.5)*12/n)],mid=tint(0x527b72,1+.041*sin(i*11.4));
    const a=p(i),b=p(j);
    // Each patch samples a different run of windows. A repeated sample
    // would light a whole storey in unison around the cylinder at dusk.
    const shaft=(start,end,color)=>{
      const cols=m.near?1:2;
      for(let k=start;k<end;k+=8){
        const last=min(k+8,end);
        const u=((i*17+3*start+3*k/8|0)%(9-cols))/8;
        const v=(last-k)/8;
        slab(m,a,b,atH(k),atH(last),color,TEX.office,[[u,0],[u+cols/8,0],[u+cols/8,v],[u,v]]);
      }
    };
    shaft(0,first,china);
    shaft(first,mark,mid);
    shaft(mark,rows,china);
    if(!m.near){
      slab(m,p(i,r+.17),p(j,r+.17),atH(mark)+.29,atH(mark)+.73,china,TEX.flame,amber);
      continue;
    }
    // Taller coloured spandrels between the continuous runs of glazing.
    for(let k=0;k<rows;k++){
      const y=atH(k),white=k<first||k>=mark;
      const u=p(i,r+.12),v=p(j,r+.12);
      slab(m,u,v,y-.151,y+(white?.867:1.116),white?stone:mid);
      if((i%4===1&&k>=mark)||(k===1&&i%4===3)){
        const u=p(i+.134,r+.18),v=p(i+.393,r+.18);
        slab(m,u,v,y+.93,y+1.215,china,TEX.flame,amber);
      }
      if(white&&k<first)ledge(m,a,b,u,v,y,shell);
    }
    slab(m,p(i,r+.19),p(j,r+.19),atH(first)-.56,atH(first)+.32,china);
    slab(m,p(i,r+.179),p(j,r+.179),base+.175,base+.614,china,TEX.flame,amber);
    slab(m,p(i,r+.13),p(j,r+.13),atH(mark)+.241,atH(mark)+.467,china,TEX.flame,amber);
  }
  for(let i=0;i<12;i++){
    const pos=p(i*n/12,r+.227);
    const h=atH(max(levels[i],levels[(i+11)%12]))+.772;
    if(m.near)m.disc(...pos,.349,base,h,china,7);
    else mast(m,...pos,.57,base,h,china);
  }
  m.block(Array.from({length:28},(_,i)=>at(0,0,r,i*TAU/28)),top,base-.42);
  m.block(Array.from({length:19},(_,i)=>at(0,0,r-.1,i*TAU/19)),m.site.h-.94,top-.27);
  roundCrown(m,top,r,n);
}

// The stone strip follows the union of the mapped tower bases and the
// shared low building. Pull back the few corners that meet the road surface.
const northShops=[ // w1176255373
  [-59.79,-4.41],[-59.84,-7.61],[-60.71,-9.93],[-62.75,-11.38],[-65.05,-11.9],[-71.91,-11.88],
  [-74.03,-11.58],[-75.95,-9.88],[-76.79,-7.58],[-76.37,18.01],[-91.19,18.04],[-91.11,22.05],
  [-107.59,22.09],[-107.42,32.43],[-64.48,32.36],[-64.45,34.54],[-40.35,34.5],[-35.51,33.66],
  [-32.49,31.93],[-31.06,30.04],[-30.09,27.3],[-23.56,27.28],[-22.64,29.83],[-20.52,32.4],
  [-16.94,34.61],[-13.58,35.65],[-9.1,35.64],[-7.39,35.15],[-6.4,34.17],[-5.93,32.62],
  [-5.96,30.8],[1.44,30.79],[1.99,33.04],[3.37,34.68],[5.34,35.6],[7.5,35.59],
  [9.43,34.68],[10.75,33.02],[11.23,30.78],[33.5,30.61],[35.62,26.62],[35.41,14.08],
  [37.84,14.06],[37.47,-7.91],[42.92,-7.92],[44.48,-8.72],[45.39,-10.46],[45.19,-21.42],
  [44.29,-22.87],[42.65,-23.53],[5.43,-23.47],[2.5,-21.41],[1.61,-18.18],[-5.82,-18.19],
  [-6.76,-21.66],[-9.79,-23.46],[-20.98,-23.43],[-23.9,-21.38],[-24.51,-19.14],[-33.03,-19.13],
  [-33.71,-21.61],[-36.74,-23.41],[-47.93,-23.4],[-50.85,-21.34],[-51.69,-18.27],[-51.46,-4.26]
];
const southShops=[ // w1176290148
  [-16.28,6.66],[-6.92,15.71],[7.3,15.84],[16.5,6.66],[16.43,2.36],[18.59,2.36],
  [18.21,-21.56],[7.12,-21.56],[3.76,-22.73],[-0.54,-23.23],[-4.82,-22.78],[-8.4,-21.57],
  [-20.85,-21.57],[-20.71,-12.78],[-38.34,-12.78],[-41.17,-15.52],[-54.76,-15.52],[-57.59,-12.79],
  [-78.87,-12.79],[-80.86,-12.25],[-82.53,-11.11],[-83.63,-9.48],[-84.14,-7.51],[-83.55,30.42],
  [-70.29,30.43],[-70.73,2.34],[-64.14,2.34],[-63.97,12.03],[-54.21,21.44],[-40.63,21.42],
  [-31.2,11.99],[-31.37,2.34],[-16.35,2.36]
];
const eastShops=[ // w1178153346
  [8.23,-15.94],[2.6,-17.84],[3.07,-19.32],[-29.95,-30.14],[-32.71,-21.45],[-20.91,19.61],
  [-19.18,22.18],[-15.83,24.14],[21.29,36.49],[24.17,40.22],[28.55,43.73],[33.61,46.11],
  [39.07,47.23],[44.61,47.03],[49.08,45.75],[53.8,47.32],[60.87,25.18],[58.5,24.39],
  [57.6,18.06],[54.66,12.49],[50.04,8.18],[44.08,5.57],[45.32,1.65],[24.01,-5.44],
  [22.56,-0.88],[18.07,-2.38],[16.24,-7.89],[12.86,-12.53]
];

function promenade(m,shape,y,h,finish) {
  const east=shape===eastShops,central=shape===northShops;
  const n=central?4:3,high=y+h,level=h/n;
  profile(m,shape,high,stone);
  // At a bend each end of the eaves meets the next section on the bisector.
  const edgeNormal=([x,z],[u,v])=>turn(0,1,Math.atan2(v-z,u-x));
  const offset=shape.map((b,i)=>{
    const a=shape[(i+shape.length-1)%shape.length],d=shape[(i+1)%shape.length];
    const p=add(edgeNormal(a,b),edgeNormal(b,d));
    // Keep the cornice inside the kerb, including at the narrow join
    // between the east block and the neighbouring building w1178153345.
    const close=east&&(i===2||i===3);
    const byRoad=central?i===12||i===13||i===39||i===40:east?i>=15&&i<=17:i<4;
    const scale=close?.253:byRoad?.69:1;
    const n=scale*min(1.15,2/(p[0]**2+p[1]**2));
    return [p[0]*n,p[1]*n];
  });
  m.block(shape.map((p,i)=>add(p,offset[i].map(x=>.087*x))),high);
  // Expand the camera shell only above the lintel. Keep the shop doors
  // and all colliding edges at pavement level on the mapped building line.
  m.block(shape.map((p,i)=>add(p,offset[i].map(x=>.383*x))),high+.073,y+level-1.212);
  for(let i=0;i<shape.length;i++){
    const j=(i+1)%shape.length,a=shape[i],b=shape[j];
    const point=(i,t)=>add(shape[i],offset[i].map(q=>q*t));
    const trim=(r,y,t,c,tex,uv)=>slab(m,point(i,r),point(j,r),y,t,c,tex,uv);
    const soffit=(r,y,c)=>ledge(m,a,b,point(i,r),point(j,r),y,c);
    const w=hypot(a[0]-b[0],a[1]-b[1]);
    const street=central?i>=13&&i<=39:east?i>=4&&i<=15:i>=5&&i<=21;
    const blind=east&&(i===4||i===7);
    const paint=street?[0x657471,0x657375,0x6d6a62,0x586e73,0x798480,0x68706a][(i*7)%6]:0x779099;
    const f=central?(i>=13&&i<28?orange:i>=32&&i<=41?0xd89142:pool):finish;
    if(!m.near){
      windows(m,a,b,y-2,high,paint,w/3.51,n,TEX.glass);
      trim(.182,high-1.31,high+.04,finish);
      if(street)trim(.217,y+level-.29,y+level+.52,f);
      continue;
    }
    slab(m,a,b,y-2.25,y+.727,blind?pool:smoke);
    for(let k=0;k<n;k++){
      const top=y+level*(k+1),sill=y+level*k+(k?.33:.71);
      const lintel=top-(k===n-1?1.26:.916);
      if(blind&&k===0)slab(m,a,b,sill,lintel,pool);
      else windows(m,a,b,sill,lintel,paint,max(1,w/1.63),1,TEX.glass);
      const c=k===n-1?finish:k||!street?china:f;
      const r=k===n-1?.291:k?.194:.254;
      const t=min(top+.365,high);
      if(street){
        windows(m,point(i,r),point(j,r),lintel,t,c,w/.359,(t-lintel)/.35,TEX.stone);
      }else trim(r,lintel,t,c);
      soffit(r,lintel,smoke);
      soffit(r,t,k===n-1?chalk:nickel);
      if(k===n-1){
        trim(r+.046,t-.371,t,china);
        if(street)trim(r+.074,t-.226,t-.073,china,TEX.flame,amber);
      }else{
        trim(r+.041,t-.172,t-.083,stone);
        trim(r+.044,lintel+.061,lintel+.164,c===china?nickel:china);
      }
      if(street&&(!blind||k)){
        if(k===0)trim(.071,sill+.07,sill+.27,nickel);
        trim(.048,lintel-.717,lintel-.642,0x363c39);
        if(k===0&&central&&i<39){
          // Slim metal strips and a glazed transom above the shop fronts.
          trim(.121,lintel-.17,lintel-.034,0x48575b);
          if(i%3===1)trim(.124,lintel-.161,lintel-.085,china,TEX.flame,amber);
        }
      }
    }
    if(w<3.51)continue;
    edge(m,a,b,w=>{
      const count=max(1,round(w/(street?2.93:4.82))),spacing=w/count;
      for(let q=0;q<count;q++){
        const x=w*((q+.5)/count-.5),post=x-spacing*.5;
        panel(m,post,.077,.107,y+.49,high-.47,q%4?0x3b4946:0x758b83);
        if(!street)continue;
        for(let k=blind?1:0;k<n;k++){
          const code=i*11+q*5+7*k;
          const lo=y+k*level+(k?.37:.998),t=y+(k+1)*level-(k===n-1?1.325:.937);
          const v=t-.747;
          const width=spacing-.134;
          if(code%4!==2){
            const glass=[0x756e66,0x505958,0x717c76,0x8c948a,0x647577][code%5];
            panel(m,x,.041,width,lo+.027,v,glass,TEX.glass,[[.25,.129],[.503,.129],[.503,.244],[.25,.244]]);
          }
          if(code%9===5)panel(m,x,.05,width*.88,v+.165,t-.08,0xb3b9b0,TEX.glass);
          if(!k&&code%7===4){
            // Recessed display lights and sill inside the darker glass.
            panel(m,x,.064,width-.33,lo+.311,v-.17,blue);
            for(const s of sides){
              const u=x+s*width*.217;
              panel(m,u,.089,width*.312,v-.242,v-.192,china,TEX.clock,glow);
              panel(m,u,.079,width*.251,lo+.406,lo+.746,s>0?0x938670:0xa19182);
            }
            panel(m,x,.074,width-.427,lo+.369,lo+.441,nickel);
          }
          panel(m,x,.098,.053,lo,t,0x3c4743);
        }
      }
    });
  }
}

// Three legible shop signs from the 2018 and 2019 street photographs.
// Strokes are drawn in a unit square. Other shop fronts carry trim only.
const strokes={
  '려':[[.066,.842,.431,.842,.431,.558,.103,.558,.103,.226,.49,.226],[.553,.735,.799,.735],[.558,.414,.799,.414],[.799,.959,.799,.09]],
  '명':[[.087,.871,.446,.871,.446,.523,.087,.523,.087,.871],[.558,.812,.771,.812],[.558,.594,.771,.594],[.771,.948,.771,.46],{ring:[.502,.242,.284,.162]}],
  '거':[[.114,.832,.493,.832,.49,.614,.407,.371,.161,.148],[.554,.617,.79,.617],[.792,.954,.792,.084]],
  '리':[[.094,.853,.501,.853,.501,.564,.112,.564,.112,.189,.536,.189],[.799,.951,.799,.071]],
  '상':[[.34,.927,.32,.766,.091,.56],[.303,.791,.543,.57],[.696,.951,.696,.539],[.713,.77,.92,.77],{ring:[.472,.265,.297,.18]}],
  '점':[[.09,.91,.557,.91],[.34,.895,.325,.778,.098,.543],[.296,.805,.543,.548],[.526,.744,.739,.744],[.764,.956,.764,.539],[.196,.402,.783,.402,.783,.083,.196,.083,.196,.402]],
  '약':[{ring:[.324,.737,.222,.209]},[.693,.953,.693,.481],[.693,.861,.904,.861],[.693,.633,.904,.633],[.178,.376,.737,.376,.737,.062]],
  '국':[[.196,.919,.773,.919,.773,.701],[.078,.578,.912,.578],[.488,.575,.488,.347],[.161,.335,.788,.335,.788,.053]],
  '온':[{ring:[.487,.741,.251,.191]},[.081,.437,.904,.437],[.505,.527,.505,.44],[.23,.298,.23,.083,.808,.083]],
  '반':[[.127,.927,.127,.481,.495,.481,.495,.927],[.127,.705,.495,.705],[.698,.958,.698,.424],[.694,.713,.912,.713],[.214,.322,.214,.074,.805,.074]],
  '집':[[.067,.905,.565,.905],[.317,.901,.313,.777,.091,.57],[.284,.809,.558,.581],[.75,.963,.75,.537],[.199,.465,.199,.069,.756,.069,.756,.465],[.21,.298,.745,.298]]
};
function inscription(m,text,x,z,y,size,color,lit=false) {
  if(!m.near)return;
  const chars=Array.from(text);
  for(let i=0;i<chars.length;i++){
    const pos=(u,v)=>[x+size*(1.1*(i-(chars.length-1)/2)+u-.5),y+size*(v-.5),z];
    const draw=(p,q)=>{
      const [a,b]=p,[u,v]=q;
      const dx=u-a,dy=v-b,r=.054*size/hypot(dx,dy);
      const obj=([a,b,c],s,t)=>[a+r*(-dy*s+dx*t),b+r*(dx*s+dy*t),c];
      m.face(obj(p,1,-.4),obj(p,-1,-.4),obj(q,-1,.4),obj(q,1,.4),color,lit?TEX.clock:0,lit?glow:undefined);
      const back=p=>[p[0],p[1],z-.079];
      const l=obj(p,-1,-.4),h=obj(q,-1,.4);
      m.face(l,h,back(h),back(l),tint(color,.61));
    };
    for(const path of strokes[chars[i]]){
      if(path.ring){
        const [u,v,w,h]=path.ring;
        const ring=a=>pos(u+w*cos(a*TAU/10),v+h*sin(a*TAU/10));
        for(let j=0;j<10;j++)draw(ring(j),ring(j+1));
      }else for(let j=0;j<path.length-2;j+=2)draw(pos(path[j],path[j+1]),pos(path[j+2],path[j+3]));
    }
  }
}

function deck(m,x,z,w,d,top) {
  m.tread(x,z,w,d,top);
  const lo=x-w/2,hi=x+w/2,u=z-d/2,v=z+d/2;
  const corners=[[lo,u],[hi,u],[hi,v],[lo,v]];
  for(let i=0;i<4;i++)slab(m,corners[i],corners[(i+1)%4],top-.71,top,0xbcb9b3);
  m.wall([lo,top,u],[hi,top,u],[lo,top,v],[hi,top,v],0xf1ede2,m.near?TEX.paving:0,w/.907,d/.78);
}
function entrance(m,w,level,accent,bayType,narrow=false) {
  const green=bayType===2;
  const landing=level+.565;
  const edgeDepth=narrow?1.108:green?1.47:1.86,run=narrow?.325:.392;
  const frame=w*.5,cap=level+3.96;
  deck(m,0,edgeDepth*.5,w+.296,edgeDepth,landing);
  for(let j=0;j<3;j++)deck(m,0,edgeDepth+run*(j+.5),w+.61,run,landing-(j+1)*.145);
  if(!m.near){
    panel(m,0,.48,w,landing,cap,teal);
    panel(m,0,2.46,w+.94,cap,cap+.244,stone);
    ledge(m,[-frame-.47,.18],[frame+.47,.18],[-frame-.47,2.46],[frame+.47,2.46],cap+.244,stone);
    return;
  }
  for(const s of sides){
    const x=s*frame;
    m.box(x,.366,.526,.816,level-.49,cap+.41,accent);
    m.rect(x,.387,.54,.852,cap+.42);
  }
  m.rect(0,.239,w,.661,cap);
  m.box(0,1.17,w+.94,2.58,cap,cap+.244,stone);
  // A diagonal boom may meet the underside between the two outside edges.
  // Split at the beams to retain a useful zoom interval under the canopy.
  for(const i of [-1,0,1])for(const j of sides){
    const width=(w+1.033)/3;
    m.rect(width*i,1.18+.672*j,width,1.345,cap+.39,cap-1.182);
  }
  const glassWidth=w-.483;
  const n=w>4.6?6:4;
  const side=glassWidth/n;
  for(const x of sides){
    const p=x*(frame*.588);
    panel(m,p,.554,w*.23,cap-.55,cap-.472,stone,TEX.clock,glow);
  }
  for(let j=0;j<3;j++){
    const z=edgeDepth+run*(j+1);
    panel(m,0,z+.031,w+.549,landing-(j+1)*.145-.095,landing-(j+1)*.145-.04,smoke);
  }
  panel(m,0,.337,glassWidth,landing,cap,night);
  light(m,0,2.502,w+.71,cap+.048,cap+.176,accent);
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*side;
    const inside=j===n/2-1||j===n/2;
    panel(m,x,.413,side-.044,landing+.149,cap-.236,inside?0x8a9da1:0x607d88,TEX.glass,[[0,0],[.125,0],[.125,.125],[0,.125]]);
    panel(m,x,.427,side-.043,cap-.362,cap-.25,inside?stone:nickel);
    panel(m,x,.427,side-.043,landing+.088,landing+.224,shell);
    if(inside){
      const u=x+(x>0?-1:1)*side*.32;
      m.box(u,.521,.054,.092,landing+.666,landing+1.51,brass);
      panel(m,x,.439,side-.046,landing+1.51,landing+1.567,nickel);
    }
    panel(m,x+side*.5-.023,.486,.067,landing,cap,stone);
  }
  for(const s of sides){
    m.box(s*(frame-.34),1.166,.089,2.07,cap-.138,cap-.011,nickel);
    for(const a of [1.24,2.108]){
      const x=s*w*.313;
      m.face([x-.22,cap-.056,a],[x+.22,cap-.056,a],[x+.22,cap-.056,a+.202],[x-.22,cap-.056,a+.202],stone,TEX.clock,glow);
    }
  }
}

function streetTree(m,x,z,y,r,seed) {
  const h=3.15+(seed%5)*.19;
  if(m.near)m.ring(x,z,.182,.182,y-.65,.103,.103,y+h+.77,0x6a5740,6,null);
  else mast(m,x,z,.263,y-.65,y+h+.77,0x6a5740);
  m.rect(x,z,.364,.364,y+h+.86);
  // Include the diagonal branches, leaving the path under the crown clear.
  m.block(Array.from({length:9},(_,i)=>at(x,z,r*1.472,i*TAU/9)),y+h+2.8,y+1.675);
  for(let k=0;k<3;k++){
    const a=seed+k*2.04,u=x+.62*r*cos(a),v=z+.62*r*sin(a);
    if(m.near)m.beam([x,y+h*.56,z],[u,y+h+.152,v],.147,0x735f46,3);
    if(!m.near&&k)continue;
    m.foliage(()=>{
      const X=m.near?u:x,Z=m.near?v:z;
      const R=m.near?r*.67:r;
      const c=[0x507747,0x4f7943,0x69874c][(seed+k)%3],n=m.near?6:5;
      m.ring(X,Z,R*.41,R*.32,y+h-.17,R,R*.91,y+h+R,c,n,null);
      m.ring(X,Z,R,R*.91,y+h+R,R*.293,R*.374,y+h+R*2.31,tint(c,1.055),n,null);
      for(let i=0;i<n;i++){
        const u=j=>[X+.293*R*cos(TAU*j/n),y+h+R*2.31,Z+.374*R*sin(TAU*j/n)];
        m.tri(u(i),u(i+1),[X,y+h+R*2.54,Z],tint(c,1.19));
      }
    });
  }
}
function shrub(m,x,z,y,r,k) {
  const n=m.near?6:4,c=k%2?0x56733f:0x3e6552;
  m.ring(x,z,r*.7,r*.65,y-.34,r,r*.85,y+.27*r,c,n,null);
  m.ring(x,z,r,r*.85,y+.27*r,r*.55,r*.45,y+1.1*r,tint(c,1.06),n,sage);
}
function border(m,x,z,w,d,y,seed,tree=false) {
  const top=y+.42;
  m.box(x,z,w,d,y-.61,top,0xb3aba1);
  m.rect(x,z,w,d,top+.926);
  const edge=.16;
  m.turf(()=>ledge(m,[x-w/2+edge,z-d/2+edge],[x+w/2-edge,z-d/2+edge],
    [x-w/2+edge,z+d/2-edge],[x+w/2-edge,z+d/2-edge],top+.044,0x829950));
  if(tree){
    const roadside=d<1.5&&w>7;
    streetTree(m,x,roadside?z-.29:z,top,roadside?1.192:1.43,seed);
  }
  if(!m.near)return;
  const n=max(1,round(w/1.29));
  for(let i=0;i<n;i++){
    if(tree&&abs(i+.5-n*.5)<.61)continue;
    shrub(m,x+w*((i+.5)/n-.5),z,top,.52+.066*(i%3),i+seed);
  }
}
function terrace(m,x,z,w,y,n) {
  m.box(x,z,w,1.32,y-.17,y+.453,china);
  if(!m.near)return;
  for(let j=0;j<n;j++)shrub(m,x+w*((j+.5)/n-.5),z,y+.48,.64+.083*((j*7)%4),j);
}
function pavementLamp(m,x,z,y,a) {
  if(!m.near){
    mast(m,x,z,.256,y-.45,y+6.44,shell);
    m.frame(x,z,a,()=>light(m,.871,.1,1.256,y+6.33,y+6.62));
    return;
  }
  m.disc(x,z,.22,y-.48,y+.392,nickel,7);
  m.disc(x,z,.101,y+.382,y+6.45,shell,6);
  m.rect(x,z,.42,.42,y+6.67);
  m.frame(x,z,a,()=>{
    m.beam([0,y+5.73,0],[.72,y+6.48,0],.096,nickel);
    m.box(.88,0,1.02,.296,y+6.39,y+6.6,shell);
    m.face([.419,y+6.34,-.14],[1.321,y+6.34,-.14],[1.321,y+6.34,.14],[.419,y+6.34,.14],chalk,TEX.clock,glow);
  });
}
function condensers(m,x,z,n,y) {
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*1.28;
    m.box(u,z,1.147,.473,y,y+.781,shell);
    panel(m,u+.18,z+.264,.736,y+.103,y+.682,smoke);
    for(let j=0;j<5;j++)panel(m,u+.18,z+.284,.718,y+.14+j*.117,y+.168+j*.117,nickel);
  }
}

function northDeck(m) {
  promenade(m,northShops,0,15.636,china);
  // The walk between the two rounded shop windows opens to a smaller
  // doorway. White tile, a burnt orange stripe and green tile alternate.
  m.frame(-26.8,27.29,0,()=>entrance(m,4.61,0,pool,1));
  m.frame(-2.26,30.794,0,()=>entrance(m,4.49,0,pool,1));
  m.frame(22.27,30.692,-.44*DEG,()=>entrance(m,5.76,0,china,1));
  m.frame(24.04,-23.501,PI,()=>entrance(m,5.13,0,shell,1));
  if(m.near) {
    // Raised shop lettering and pharmacy cross. The other inscriptions
    // in the photos are too foreshortened to identify with confidence.
    panel(m,-1.98,31.114,3.253,7.037,8.185,0x9a9b95);
    panel(m,-1.98,31.155,3.152,7.091,8.143,china,TEX.stone);
    inscription(m,'상점',-1.98,31.288,7.59,.811,brass,true);
    inscription(m,'약',-12.69,36.065,7.551,.714,pool);
    inscription(m,'국',-10.41,36.065,7.551,.714,pool);
    panel(m,-11.54,36.082,.914,7.411,7.769,pool);
    panel(m,-11.54,36.115,.393,7.04,8.13,pool);
    for(const x of [-5.26,.76]){
      blade(m,x,31.155,.747,.422,.12,14.64,sage);
      windows(m,[x-.367,31.218],[x+.367,31.218],.125,14.56,sage,3,39,TEX.stone);
      m.rect(x,31.03,.789,.42,14.73);
    }
    for(const [x,z,angle] of [[-16.94,34.61,24.13],[1.99,33.04,52.13],[10.75,33.02,-53.51]]){
      m.frame(x,z,angle*DEG,()=>{
        blade(m,0,.501,.895,.964,.11,14.631,sage);
        windows(m,[-.437,.543],[.437,.543],.113,14.62,sage,3,41,TEX.stone);
        m.rect(0,.028,.891,1.033,14.68);
      });
    }
    for(const z of [3.03,7.93,11.875]){
      panel(m,6.45,35.967,2.1,z,z+.293,stone);
      panel(m,-11.546,35.969,4.408,z,z+.181,stone);
    }
    for(const x of [16.61,27.75,29.47])blade(m,x,31.071,.687,.407,4.39,14.34,pool);
    m.frame(37.67,3.04,-90.95*DEG,()=>{
      panel(m,0,.384,4.88,3.13,4.45,pool);
      inscription(m,'상점',0,.511,3.79,.856,pink,true);
    });
    for(const x of [-1.1,-.11,1.1])light(m,x,31.327,.214,12.621,12.92);
  }
  terrace(m,6.5,30.58,10.5,15.61,6);
  terrace(m,-13.11,31.06,14,15.61,10);
  terrace(m,23.21,27.12,14.57,15.61,8);
  terrace(m,-50.21,31.22,18.53,15.61,10);
  deck(m,-17.89,38.981,94.92,4.21,.126);
  deck(m,-26.8,33.608,5.12,6.62,.126);
  deck(m,-2.26,35.272,5.07,3.52,.126);
  deck(m,22.27,35.27,6.15,3.61,.126);
  border(m,-8.81,41.048,8.39,1.467,0,2,true);
  border(m,-19.51,41.052,5.32,1.431,0,1);
  pavementLamp(m,-33.73,41.76,0,-.54);
}
function northSide(m) {
  m.frame(-45.5,34.515,-.1*DEG,()=>entrance(m,5.19,0,pool,1));
  border(m,-56.77,41.058,7.808,1.43,0,2,true);
  pavementLamp(m,-67.34,40.78,-.06,.01);
  if(!m.near)return;
  m.frame(-85.93,32.389,-.092*DEG,()=>{
    for(let i=-2;i<=2;i++){
      blade(m,i*7.674,.403,.46,.44,-.14,14.15,i===0?pool:china);
      m.rect(i*7.674,.1,.47,.663,14.17);
    }
    panel(m,-2.23,.437,5.26,3.12,4.41,pool);
    inscription(m,'상점',-2.174,.554,3.819,.85,brass);
  });
  panel(m,-45.5,34.863,6.4,3.14,4.249,orange);
}
function southDeck(m) {
  const y=-.5;
  promenade(m,southShops,y,12.321,0xe0dcd2);
  m.frame(-14.5,-21.57,PI,()=>entrance(m,5.11,y,stone,1));
  m.frame(12.61,-21.56,PI,()=>entrance(m,4.161,y,pool,1));
  deck(m,-27.51,-29.46,95.68,6.34,y+.129);
  deck(m,-14.5,-25.467,5.73,1.83,y+.122);
  deck(m,12.61,-25.461,4.78,1.83,y+.122);
  if(m.near){
    m.frame(0,0,PI,()=>{
      for(let i=-3;i<=3;i++){
        const u=.53+i*1.77,z=23.454-.0385*(u-.5)**2;
        blade(m,u,z,.304,1.159,y+.39,y+10.83,stone);
        m.rect(u,z-.415,.308,1.104,y+10.88);
        light(m,u,z+.035,.159,y+4.597,y+10.41);
      }
      for(const u of [-12.61,14.51]){
        panel(m,u,21.873,6.44,y+3.35,y+4.41,jade);
        light(m,u,21.917,6.15,y+4.1,y+4.265);
      }
    });
    m.frame(18.41,-9.61,-90.91*DEG,()=>{
      condensers(m,3.12,.318,3,y+.288);
      m.rect(3.12,.412,3.978,.62,y+1.19);
    });
  }
  terrace(m,-4.33,-18.93,22.71,y+12.32,11);
  border(m,26.51,-27.267,6.1,2.614,y,2,true);
  border(m,-3.28,-25.217,8.186,1.523,y,0);
  pavementLamp(m,18.721,-25.81,y,.873);
}
function southSide(m) {
  m.frame(-47.96,-15.53,PI,()=>entrance(m,5.51,0,stone,1));
  m.frame(-65.11,-12.79,PI,()=>entrance(m,4.43,0,pool,1));
  deck(m,-47.96,-22.354,9.49,8.31,.143);
  deck(m,-65.11,-21.068,5.44,10.92,.14);
  for(const x of [-38.96,-56.66])border(m,x,-20.07,5.502,2.913,0,1,x>-45);
  border(m,-74.25,-19.96,6.01,3.05,0,3,true);
  if(m.near) {
    m.frame(-47.96,-15.53,PI,()=>{
      for(const x of [-6.39,-4.856,4.856,6.39]){
        blade(m,x,.391,.446,.431,-.17,11.02,shell);
        m.rect(x,.282,.5,.468,11.02);
      }
    });
    terrace(m,-29.44,-9.78,13.28,12.32,9);
  }
}

function greenEntrance(m,w,y,sign) {
  const shade=0x367664;
  entrance(m,w,y,shade,2);
  for(const s of sides){
    const x=s*(w*.59+.68);
    m.box(x,.272,1.131,.677,y-.22,y+8.12,shade);
    m.rect(x,.273,1.133,.79,y+8.23);
  }
  if(!m.near)return;
  const span=w+1.49;
  panel(m,0,.282,span,y+4.231,y+8.05,night);
  for(let i=0;i<17;i++){
    const x=(i-8)*span/17;
    blade(m,x,.532,.172,.258,y+4.232,y+8.01,shell);
  }
  lip(m,0,span+.298,.793,y+4.1,y+4.441,.66,shell);
  for(let k=-2;k<=2;k++)light(m,1.23*k,.832,.36,y+4.17,y+4.36);
  const crest=a=>[.546*cos(a),y+7.024+.517*sin(a),.733];
  for(let i=0;i<12;i++)m.tri([0,y+7.024,.728],crest(TAU*i/12),crest(TAU*(i+1)/12),brass);
  panel(m,0,.824,.499,y+6.85,y+7.062,china,TEX.clock,glow);
  if(sign){
    inscription(m,'려명거리',-1.63,.788,y+5.567,.618,0x3a5170,true);
    inscription(m,'온반집',1.3,.788,y+5.54,.897,pink,true);
  }else inscription(m,'상점',0,.758,y+5.47,.979,brass,true);
}
function eastDeck(m) {
  const y=.46;
  promenade(m,eastShops,y,12.316,pool);
  m.frame(-26.81,-.92,73.97*DEG,()=>{
    greenEntrance(m,5.437,0,true);
    deck(m,0,6.719,37.92,5.48,.209);
    deck(m,0,3.238,6.22,1.723,.151);
    for(const x of [-9.35,9.35]){
      if(m.near){
        condensers(m,x,.452,3,.297);
        m.rect(x,.496,4,.71,1.09);
      }
      border(m,x,2.24,8.38,2.391,0,3,x<0);
    }
    pavementLamp(m,16,2.56,0,.07);
    if(m.near){
      for(const s of sides){
        for(let i=0;i<3;i++)blade(m,s*(15.05+i*1.53),.541,.499,.67,.392,8.55,sage);
        m.rect(s*16.58,.276,3.87,.61,8.71);
      }
      inscription(m,'상점',8.29,.457,8.116,.67,brass);
    }
    terrace(m,-3.77,-2.538,13.18,y+12.31,7);
  });
  m.frame(2.73,30.32,18.4*DEG,()=>{
    greenEntrance(m,5.341,y,false);
    deck(m,0,5.47,34.851,4.341,y+.139);
    deck(m,0,3.06,6.23,1.025,y+.135);
    border(m,-9.241,1.888,9.29,2.2,y,1);
    terrace(m,-1.49,-2.63,24.1,y+12.31,15);
    if(m.near){
      for(const x of [-14.86,14.86]){
        blade(m,x,.52,1.22,.607,y-.25,y+10.91,pool);
        m.rect(x,.207,1.22,.698,y+10.94);
      }
      m.rect(-16.98,.296,4.26,.933,y+7.31,y+3.47);
      for(let i=0;i<6;i++)lip(m,-16.98,4.19,.711,y+4.113+i*.483,y+4.329+i*.483,.647,china);
    }
  });
}

function eastSide(m) {
  const y=.032;
  m.frame(40.09,47.19,-.023,()=>{
    entrance(m,3.91,y,pool,2,true);
    for(const s of sides){
      blade(m,3.481*s,.262,.468,.81,y-.23,10.78,pool);
      m.rect(3.481*s,.037,.546,.49,10.867);
    }
  });
  m.frame(34.51,-1.95,-161.6*DEG,()=>entrance(m,4.83,-.095,stone,2));
  m.frame(36.496,43.05,18.4*DEG,()=>terrace(m,0,0,9.667,12.268,5));
  m.frame(23.96,41.292,42.475*DEG,()=>border(m,0,0,3.164,1.135,y,3,true));
  m.frame(40.04,48.972,17.611*DEG,()=>deck(m,0,0,11.827,4.219,.143));
  if(!m.near)return;
  trimArc(m);
}
function trimArc(m) {
  for(let i=8;i<15;i++){
    const a=eastShops[i],b=eastShops[i+1];
    edge(m,a,b,w=>{
      for(let j=0;j<6;j++)lip(m,0,w,.462,5.25+j*.539,5.495+j*.539,.407,china);
      light(m,0,.423,w,4.573,4.693);
    });
  }
}

// Each lower frontage uses the taller tower's coordinates. Convert once
// at the beginning of the secondary model and retain each map origin.
function partner(m,x,z,angle,draw) {
  const a=-angle*DEG;
  m.frame(...turn(-x,-z,a),a,()=>draw(m));
}
export function ryomyong(m) {
  centralTower(m);
  northDeck(m);
}
export function ryomyong55(m) {
  steppedTower(m,46,15.56,17.9,[7,7,7,7,7],0xc4d6ce);
  partner(m,-54.43391,11.76606,1,northSide);
}
export function ryomyong70(m) {
  steppedTower(m,61,11.76,19.17,[7,7,7,7,7,7,7],0xd5e1de);
  southDeck(m);
}
export function ryomyong40(m) {
  steppedTower(m,32,12.26,15.84,[5,5,5,5,4],0xc4d9d4);
  partner(m,-47.70501,5.34458,-.1,southSide);
}
export function ryomyong50(m) {
  cylinder(m,12.728,44);
  eastDeck(m);
}
export function ryomyong35(m) {
  cylinder(m,12.228,30);
  partner(m,40.24327,23.24034,2.5,eastSide);
}
