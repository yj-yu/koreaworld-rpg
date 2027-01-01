// Sajik Gymnasium, Busan. OpenStreetMap contributors (ODbL), ways
// 175902779 and 175902778. The south view shows the open stands
// below the folded metal cladding. The square roof, landing heights,
// parapets and opening sizes are estimates from public exterior views.
import assert from 'node:assert/strict';
import {mulberry32} from './lib/heritage-park-kit.mjs';
import {flat,inset,letters,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const {min,max,abs,cos,sin,PI,round,floor,hypot}=Math;
const id='busan-sajik-arena',name='사직실내체육관';
const x=183773,z=263413,ry=-.551,deck=.691,skirt=-17.115;
const rise=.16,ring=deck+52*rise,gallery=ring+36*rise;
const cornice=34.357,peak=43.106,mast=50.214;
const skin=civicGlass({seed:175902779,occupancy:.304,metal:.164,rough:.377,
  base:[59,89,107],amber:[[33,52,88],[116,173,215]]});
const {b,lit,entrance,glass,paint,setPixel}=skin;
const {coll,viewColl,far,wall,block,body,distant,box,bar,quad,panel,up,
  front,back,left,right,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const {grade,plane,plat,project}=civicGrade(b,ry);
const random=mulberry32(779571);
const slate=0x58636c,iron=0x273844,pearl=0xf1efe5,rim=0x838988,silver=0xbec6ca;
const zinc=0xc2ccd0,ash=0xbfbab1,stone=0xb4b3ac,sand=0xd1cbbc,porcelain=0xe3e0d5;
const bronze=0x676058,shadow=0x293239,glacier=0x8fabb9,pavement=0xbcbab0;
const navy=0x243f68,teal=0x426770,saffron=0xe5ac36;
const pane=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);
const point=([u,v],h)=>[u,h,v];
const blend=(P,Q,t)=>P.map((a,i)=>a+(Q[i]-a)*t);
const chest=[[-48.211,39.013],[-48.211,-39.244],[-38.621,-48.249],[39.513,-48.249],
  [48.028,-39.244],[48.028,39.014],[39.181,48.029],[-39.119,48.029]];
const shoulder=[[-51.499,44.646],[-53.742,-43.878],[-44.683,-53.298],[41.609,-53.086],
  [50.496,-44.027],[52.793,44.531],[43.849,53.43],[-42.391,53.222]];
const terrace=[[-65.91,-42.107],[-42.335,-65.944],[40.772,-65.944],[65.628,-41.736],
  [65.628,51.191],[48.715,68.304],[-40.529,68.304],[-65.91,42.736]];

// Connect each of the four walls and the short facets at the corners.
// The metal folds continue across the seams of the short facets.
function strip(P,y,Q,h,c){
  for(let i=0;i<P.length;i++){
    const j=(i+1)%P.length;
    quad([point(P[j],y),point(P[i],y),point(Q[i],h),point(Q[j],h)],c);
  }
}
function level(P,y,h,c){
  strip(P,y,P,h,c);
}
function band(height,top,offset,bright){
  const edge=inset(shoulder,offset),coping=inset(shoulder,offset-.92);
  const inner=inset(shoulder,-1.59);
  strip(inner,height,edge,height,bronze);
  level(edge,height,height+.187,rim);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const [a,d,e,f]=[point(edge[j],height+.187),point(edge[i],height+.187),
      point(coping[i],top),point(coping[j],top)];
    const count=round(hypot(d[0]-a[0],d[2]-a[2])/3.252);
    for(let k=0;k<count;k++){
      const u=k/count,v=(k+1)/count;
      const shade=(i*3+k*19)%7;
      const x=6+shade*72,t=bright?37:90;
      paint([blend(a,d,u),blend(a,d,v),blend(f,e,v),blend(f,e,u)],x,x+67,t,t+45);
      if(k>0){
        const at=t=>[blend(a,d,t),blend(f,e,t)];
        const n=wallFrame(edge[i],edge[j]).at(0,0,.022);
        const shift=p=>[p[0]+n[0]-edge[i][0],p[1],p[2]+n[2]-edge[i][1]];
        const [A,B]=at(u-.008/count),[C,D]=at(u+.008/count);
        quad([A,C,D,B].map(shift),rim);
      }
    }
  }
  strip(coping,top,inner,top,silver);
}
function cladding(){
  // A shallow return at each joint casts a narrow shadow. The top
  // panels behind the letters are cleaner than the grey courses below.
  for(let i=0;i<7;i++)for(let j=0;j<2;j++){
    for(let r=0;r<50;r++)for(let k=0;k<72;k++){
      const seam=k<5||k>68,fold=seam?54-abs(3-k%68)*1.3:0;
      const drip=(k%11===3?1.74:0)*min(1,(50-r)/21);
      const factor=190-11*j+17*(1-j)+cos(i*5.31)*4+cos(k*.18)*2;
      const h=factor+cos(r*.057)*4+random()*3-fold-drip;
      const m=(seam?.54:1)*(19-8*j+11*(r/50)**3);
      setPixel(i*72+4+k,35+j*53+r,[h+5,h+3,h-5],[m,m*1.055,m*1.17]);
    }
  }
  const low=18.763,inner=inset(shoulder,-1.59);
  prism(b,inner,low,cornice,0x5f5954,{bottom:true,top:false});
  wall(inset(shoulder,.173),cornice,low);
  for(const [y,h,d]of [[18.921,21.347,.041],[21.884,24.771,.09],
    [25.304,28.113,.125],[28.682,32.458,.166]])band(y,h,d,h>30);
  const cap=inset(shoulder,-.872);
  strip(inset(shoulder,-.754),32.458,cap,32.603,rim);
  level(cap,32.603,cornice,ash);
  return cap;
}
const eaves=cladding();


// Individual navy channel letters tilt back with the top course.
// Use metres along its face for both alphabets so the mounting depth
// stays constant even on the side that departs from a right angle.
function fasciaName(){
  const bottom=inset(shoulder,.166),top=inset(shoulder,-.754);
  const a=wallFrame(bottom[4],bottom[5]),d=wallFrame(top[4],top[5]);
  const place=(u,y,t=0)=>{
    const r=(y-28.869)/(32.458-28.869);
    return blend(a.at(a.L/2-u,y,t),d.at(d.L/2-u,y,t),r);
  };
  const blue={pushQuad(_bucket,...points){lit(points.slice(0,4),'amber');return true;}};
  for(const [i,ch]of [...'실내체육관'].entries()){
    const u=-7.314+6.178*i;
    signText(b,place,ch,u+.051,29.412,2.198,{w:.128,d:.113,hex:slate});
    signText(blue,place,ch,u,29.493,2.198,{w:.118,d:.182});
  }
  const type={pushQuad(_bucket,...points){
    lit(points.slice(0,4).map(p=>place(...p)),'amber');
    return true;
  }};
  letters(type,'GYMNASIUM',{x:26.446,z:.124,y:29.924,h:1.291,weight:.107,track:.166,depth:.022});
}
fasciaName();

// The roof is four long slopes with narrower chamfered hips. The
// raised seams form closed courses up to the ventilation monitor.
function roof(){
  const at=t=>eaves.map(([u,v])=>[(1-t)*u,(1-t)*v]);
  const ht=t=>cornice+t*(peak-cornice)/.918;
  const waist=at(.918);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    const A=point(eaves[j],cornice),B=point(eaves[i],cornice);
    const C=point(waist[i],peak),D=point(waist[j],peak);
    const n=i%2?5:34;
    for(let k=0;k<n;k++){
      const a=k/n,d=(k+1)/n;
      const colour=i%2?[silver,porcelain,pearl][k%3]:[0xc9d0d1,0xc5cccf,0xcbd1d2,0xc7cfd2][k%4];
      quad([blend(A,B,a),blend(A,B,d),blend(D,C,d),blend(D,C,a)],colour);
      if(k>0){
        const line=blend(A,B,a),toe=blend(D,C,a);
        const cross=t=>blend(line,toe,t);
        const delta=[(B[0]-A[0])*.00059,.027,(B[2]-A[2])*.00059];
        const p=(t,a)=>cross(t).map((q,j)=>q+delta[j]*(j===1?1:a));
        quad([p(0,-1),p(0,1),p(1,1),p(1,-1)],i%2?ash:0xa6b3bb);
      }
    }
    // The paired raised edges bound a diagonal service strip.
    const A0=point(eaves[i],cornice+.102),B0=point(waist[i],peak+.102);
    bar(A0,B0,.124,pearl);
    if(i===5||i===6){
      const normal=wallFrame(eaves[i],waist[i]);
      for(let j=0;j<43;j++){
        const a=(j+.17)/43,d=(j+.87)/43;
        const y=t=>cornice+.193+t*(peak-cornice);
        const p=(q,v)=>normal.at(q*normal.L,y(q),v);
        const l=i===5?.31:-.87;
        quad([p(a,l+.56),p(a,l),p(d,l),p(d,l+.56)],rim);
      }
    }
  }
  for(let k=1;k<=7;k++){
    const t=k*.117;
    level(at(t),ht(t),ht(t)+.374,0x707c85);
    strip(at(t),ht(t)+.374,at(t+.008),ht(t+.008)+.374,silver);
    strip(at(t+.008),ht(t+.008)+.374,at(t+.013),ht(t+.012),rim);
  }
  prism(b,waist,peak,peak+1.057,shadow);
  for(let i=0;i<8;i++){
    const f=wallFrame(waist[i],waist[(i+1)%8]);
    if(i%2)continue;
    const q=f.L/2;
    for(let k=1;k<=4;k++){
      const y=peak+k*.204;
      pane(f,.043,f.L-.043,y,y+.062,.071,rim);
    }
    for(const u of [.085,q,f.L-.085])
      rib(b,f,u-.072,u+.072,peak,peak+1.063,.028,.173,silver);
  }
  prism(b,inset(waist,.343),peak+1.017,peak+1.431,pearl,{bottom:true,roofHex:silver});
  box(-.824,.824,peak+1.4,peak+1.996,-.638,.638,slate);
  bar([0,peak+1.93,0],[0,mast-.28,0],.098,zinc);
  for(const [u,v]of [[1.823,-.012],[-1.621,1.257],[-1.345,-1.377]])
    bar([u,peak+1.42,v],[0,mast-2.48,0],.038,slate);
  box(-.155,.155,mast-.412,mast,-.155,.155,bronze);
  for(let i=0;i<4;i++){
    const a=i*PI*.5,t=a+PI*.5;
    const p=(q,h)=>[.264*cos(q+PI*.25),mast+h,.264*sin(q+PI*.25)];
    lit([p(t,-.317),p(a,-.317),p(a,-.063),p(t,-.063)],'red');
  }
}
roof();


// A level landing at the ticket windows and a lower one on the pool
// side. The link falls 1.058 m over 13.045 m. Split each verge at
// the same two breaks as the crossing so its slope matches underfoot.
const landing=[[-3.393,41.128],[42.1,15.133],[61.682,15.133],[61.682,45.385],
  [46.822,72.317],[8.241,72.317],[-3.393,63.718]];
const low=-.367,start=33.763,end=46.808,width=15.126,drop=3.907;
const fall=(low-deck)/(end-start);
const verge=inset(landing,width);
function clip(P,u,sign){
  const result=[];
  for(let i=0;i<P.length;i++){
    const p=P[i],q=P[(i+1)%P.length],a=p[0]-u,d=q[0]-u;
    if(a*sign>=0)result.push(p);
    if(a*d<0)result.push([u,p[1]+(q[1]-p[1])*a/(a-d)]);
  }
  return result;
}
function ramp(P,base,du,dv,c){
  const middle=clip(clip(P,start,1),end,-1);
  for(const [piece,y,s]of [[clip(P,start,-1),deck,0],
    [middle,deck-start*fall,fall],[clip(P,end,1),low,0]]){
    if(piece.length<3)continue;
    plane(piece,y+base,du+s,dv);
    flat({pushTri(_,A,B,C){
      const tri=[A,B,C].map(([u,,v])=>[u,y+base+(du+s)*u+dv*v,v]);
      if(c)assert.ok(b.pushTri(0,...tri,c));
      else{
        assert.ok(b.pushTri(1,...tri,0xffffff));
        for(const [u,,v]of tri)skin.uv.push(((u+4.2)*7.47+.5)/512,(273.5+(v-14.65)*2.75)/512);
      }
    }},piece,0,pavement);
  }
}
const lampSpots=[[7.56,51.731],[16.363,51.731],[24.906,51.731],[31.038,58.812],
  [51.825,21.318],[51.825,29.513],[51.825,38.103],[57.294,47.063],
  [42.214,52.285],[34.615,66.28],[10.513,69.238]];
function paving(){
  // The pools of light are under the pendants on the underside
  // of the concourse. Keep the entrance band clear under the stairs.
  for(let j=0;j<165;j++)for(let i=0;i<507;i++){
    const u=i/7.47-4.2,v=j/2.75+14.65;
    const joint=i%9===0||j%3===0;
    const col=floor(i/9)+floor(j/3)*171;
    const shade=(v<60&&u<58?-13:3)+(joint?-17:0);
    const t=163+cos(col*13.617)*5+shade;
    const diag=abs(u+v-90.05)<.61||abs(u+v-92.91)<.61;
    const dark=diag||u>=32.156&&u<=33.763||u>=end&&u<=47.809;
    let light=4;
    for(const [p,q]of lampSpots){
      const r=(u-p)**2+(v-q)**2;
      if(r<29)light+=55/(1+.178*r)**2;
    }
    const a=dark?t-38:t,glow=dark?light*.86:light;
    setPixel(i,273+j,[a+8,a+5,a-3],[glow,glow*.87,glow*.73]);
  }
  ramp(landing,0,0,0);
  for(let i=0;i<landing.length;i++){
    const j=(i+1)%landing.length;
    const [u,v]=landing[i],[d,w]=landing[j];
    const f=-drop/(width*hypot(d-u,w-v)),du=(w-v)*f,dv=(u-d)*f;
    const h=-u*du-v*dv;
    assert.ok(abs(h+du*verge[i][0]+dv*verge[i][1]+drop)<.0001);
    const p=(k,t)=>blend(landing[k],verge[k],t);
    for(const [from,to,c]of [[0,.041,rim],[.041,.197,ash],[.197,1,stone]])
      ramp([p(i,from),p(j,from),p(j,to),p(i,to)],h,du,dv,c);
  }
}
paving();

// Cut the stairwell all the way to the edge. The deck is a
// separate floor above the lower arrivals, not a solid obstacle.
const stairTop=.254,stairEnd=stairTop+52*.46+3*1.92;
const inside=61.897,outside=68.304;
const platform=[...terrace.slice(0,6),[stairEnd,outside],[stairEnd,inside],
  [stairTop,inside],[stairTop,outside],...terrace.slice(6)];
const balcony=[[-4.127,47.396],[39.313,47.396],[47.428,39.372],
  [47.428,3.317],[56.153,3.317],[56.153,42.315],[42.442,56.156],[-4.127,56.156]];
const foundation=[...terrace.slice(0,4),[65.628,9.58],[34.195,9.58],
  [34.195,36.198],[-8.873,36.198],[-8.873,outside],...terrace.slice(6)];
function floors(){
  body(chest,skirt,18.791,slate);
  body(foundation,skirt,ring-.714,stone);
  body(platform,ring-.771,ring,sand,pavement);
  plane(platform,ring);
  body(balcony,gallery-.689,gallery,ash,pavement);
  plane(balcony,gallery);
  for(const [P,y]of [[platform,ring],[balcony,gallery]]){
    const outer=inset(P,.044);
    level(outer,y-.647,y-.566,rim);
    level(outer,y-.137,y-.048,pearl);
  }
  // The earth meets a low plinth on the hilly side. Long stretches
  // of exposed retaining wall have recessed joints and drain covers.
  for(let i=0;i<foundation.length;i++){
    if(i===5||i===6)continue;
    const f=wallFrame(foundation[i],foundation[(i+1)%foundation.length]);
    const count=max(2,round(f.L/5.707)),pitch=f.L/count;
    for(let k=0;k<count;k++){
      const u=k*pitch;
      pane(f,u+.034,u+pitch-.033,skirt+.276,ring-.879,.032,k%4===2?0xbab7ac:ash);
      pane(f,u+.017,u+.051,skirt+.302,ring-.875,.042,rim);
      if(k%3!==1)continue;
      const q=u+pitch/2,y=ring-2.348;
      pane(f,q-.867,q+.867,y-.629,y+.279,.054,shadow);
      for(let j=0;j<6;j++)
        pane(f,q-.84,q+.84,y-.556+j*.126,y-.493+j*.126,.065,slate);
    }
  }
}
floors();


// The same flight builder runs along three different sides. Keep
// each tread level and give the riser a physical, contrasting edge.
function stairs(u,v,du,dv,width,y,counts,tread,rest,floorY,under){
  const at=(x,t,h)=>[u+dv*x+du*t,h,v-du*x+dv*t];
  const edge=width/2-.143;
  const field=(a,d,p,q)=>{
    const [x,,z]=at(a,p,0),[r,,s]=at(d,q,0);
    return [min(x,r),max(x,r),min(z,s),max(z,s)];
  };
  const top=(p,q,h,c)=>grade(...field(-edge+.121,edge-.121,p,q),h,c);
  // The high end meets another walkable level. Close the back
  // below that level so a visitor on the floor underneath cannot
  // enter the stair and pop up onto one of the lower treads.
  block(...field(-edge-.136,edge+.136,0,.319),under,y-.036,stone);
  const back=(u,h,t)=>at(u,-t,h);
  const face=(a,d,m,n,t)=>[back(a,m,t),back(d,m,t),back(d,n,t),back(a,n,t)].reverse();
  const height=y-floorY;
  for(let j=0;j<6;j++){
    const m=floorY+j*(height-.453)/6+.033;
    quad(face(-edge,edge,m,m+.033,.016),rim);
  }
  for(const off of [-.941,.941]){
    quad(face(off-.851,off+.851,floorY+1.217,floorY+3.874,.024),iron);
    for(let k=0;k<23;k++){
      const h=floorY+1.292+k*.109;
      quad(face(off-.799,off+.799,h,h+.073,.042),slate);
    }
    lit(face(off-.691,off+.691,floorY+4.254,floorY+4.368,.039),'warm');
  }
  function parapets(p,q,y,h){
    for(const mid of [-edge,edge]){
      const a=mid-.139,d=mid+.139;
      const A=at(a,p,y+.799),B=at(a,q,h+.799),C=at(d,q,h+.799),D=at(d,p,y+.799);
      const low=(r,t)=>at(r,t,under);
      quad([low(a,p),low(a,q),B,A],ash);
      quad([low(d,q),low(d,p),D,C],stone);
      quad([A,B,C,D],porcelain);
      if(!p)quad([low(d,p),low(a,p),A,D],ash);
      const n=max(1,round((q-p)/1.43));
      for(let i=0;i<n;i++){
        const v=i/n,r=p+(q-p)*v,t=p+(q-p)*(i+1)/n,x=y+(h-y)*v;
        bar(at(mid,r,x+.785),at(mid,r,x+1.183),.043,iron);
        wall(rect(...field(a,d,r,t)),x+1.177,under===skirt?undefined:under);
        const tint=mid<0?pearl:silver;
        const a1=r+.077,b1=t-.077,dy=(h-y)/(q-p);
        const off=mid+(mid<0?-.149:.149),level=t=>y+(t-p)*dy;
        const corner=(s,k)=>at(off,s,level(s)+k);
        const row=[corner(a1,.435),corner(b1,.435),corner(b1,.574),corner(a1,.574)];
        quad(mid<0?row:row.reverse(),tint);
      }
      bar(at(mid,p,y+1.147),at(mid,q,h+1.147),.059,silver);
      if(abs(h-floorY)<.002)quad([low(a,q),low(d,q),C,B],ash);
    }
  }
  let p=0;
  for(const [flight,count]of counts.entries()){
    const end=p+count*tread;
    for(let i=0;i<count;i++){
      const a=p+i*tread,d=a+tread,h=y-rise*i;
      const left=-edge+.127,right=edge-.127;
      top(a,d,h,ash);
      const face=(x,t,m,k,w=0)=>[at(x,d+w,m),at(t,d+w,m),at(t,d+w,k),at(x,d+w,k)];
      quad(face(left,right,h-rise-.008,h),rim);
      quad([at(left,d-.021,h+.008),at(right,d-.021,h+.008),
        at(right,d-.103,h+.008),at(left,d-.103,h+.008)],i===0||i===count-1?saffron:pearl);
      if(i%3===0||i===count-1){
        for(const r of [left+.241,right-.241])lit(face(r-.143,r+.143,h-.126,h-.046,.012),'warm');
      }
    }
    parapets(p,end,y,y-count*rise);
    p=end;
    y-=count*rise;
    if(flight<counts.length-1){
      top(p,p+rest,y,pavement);
      parapets(p,p+rest,y,y);
      for(const r of [-edge,edge]){
        const s=r+(r<0?.15:-.15);
        const lamp=[at(s,p+.24,y+.207),at(s,p+rest-.24,y+.207),
          at(s,p+rest-.24,y+.306),at(s,p+.24,y+.306)];
        lit(r<0?lamp.reverse():lamp,'white');
      }
      p+=rest;
    }
  }
  assert.ok(abs(y-floorY)<1e-6);
  for(const r of [-edge,edge]){
    block(...field(r-.139,r+.139,p-.072,p+.235),under,floorY+1.19,slate,silver);
    lit([at(r-.118,p+.248,y+.467),at(r+.118,p+.248,y+.467),
      at(r+.118,p+.248,y+.954),at(r-.118,p+.248,y+.954)],'white');
  }
  return p;
}
const length=stairs(stairTop,(inside+outside)/2,1,0,outside-inside,ring,[13,13,13,13],.46,1.92,deck,skirt);
assert.ok(abs(stairTop+length-stairEnd)<.0001);
stairs(-4.127,52.837,-1,0,5.346,gallery,[18,18],.431,1.966,ring,ring-.125);
stairs(52.836,3.317,0,-1,5.346,gallery,[18,18],.431,1.966,ring,ring-.125);


// Each bank has four leaves. The lower doors use the two different
// plaza elevations. The other rows open onto the ring and gallery.
const leaves=Array.from({length:12},(_,i)=>entrance({left:6+126*(i%4),top:146+41*floor(i/4),
  slot:i,leaves:4,
  sample:(x,y,rgb,light)=>setPixel(x,y,rgb.map((c,j)=>c+(i<5?[54,46,39]:[23,18,15])[j]),light),
  glow:[.88,.944,.909,.81,.886,.68,.756,.703,.671,.63,.989,.91][i]}));
const bank=doorBanks(leaves,{iron,rim,pearl,silver});
const lobby=front(-39.119,39.181,48.029),pool=right(-39.244,39.014,48.028);
const park=back(-38.621,39.513,-48.249),service=left(-39.244,39.013,-48.211);
const mainDoors=[11.313,16.184,21.055],sideDoors=[27.338,32.209];
function projection(f,a,d,y,h,depth,base=-.036){
  const pt=(u,t)=>{
    const [x,,z]=f.at(u,0,t);
    return [x,z];
  };
  wall([pt(a,base),pt(d,base),pt(d,depth),pt(a,depth)],h,y);
}
function arrivals(){
  const banks=[
    ...mainDoors.map(u=>[lobby,39.181-u,deck]),
    ...sideDoors.map(v=>[pool,v+39.244,low]),
    [lobby,39.181+27.983,ring],[lobby,39.181-24.955,ring],
    [pool,24.413+39.244,ring],[park,38.621+.317,ring],[service,39.013+13.872,ring],
    [lobby,39.181-14.484,gallery],[pool,17.315+39.244,gallery],
  ];
  for(const [i,[f,u,y]]of banks.entries()){
    const width=i<5?4.043:4.337;
    bank(f,u,width,y,i,.063,y<ring?undefined:y-.117);
    if(i<5)continue;
    for(const a of [u-2.817,u+2.817]){
      rib(b,f,a-.332,a+.332,y+.719,y+2.348,.008,.154,iron);
      lit(panel(f,a-.239,a+.239,y+.831,y+2.21,.171),'frost');
      for(let k=0;k<6;k++){
        const h=y+2.062-k*.185;
        pane(f,a-.183,a+(k%3===0?.164:.092),h-.031,h,.188,navy);
      }
    }
    // The upper light strip projects beyond the lintel, even when
    // the door below is already out of the camera's line of sight.
    projection(f,u-2.525,u+2.525,y+3.206,y+3.689,.174);
    pane(f,u-2.511,u+2.511,y+3.273,y+3.656,.148,teal);
    for(let k=0;k<3;k++)
      lit(panel(f,u-1.731+1.243*k,u-.758+1.243*k,y+3.406,y+3.474,.155),'warm');
  }
  const mid=39.181-mainDoors[1];
  rib(b,lobby,mid-7.663,mid+7.663,deck+3.46,deck+5.447,.013,.342,0x1c3c5b);
  wall(rect(8.51,23.859,47.845,48.439),deck+5.528,deck+3.4);
  lampText(name,(u,y,t)=>lobby.at(mid-u,y,t+.377),0,deck+3.921,1.034,'white');
  rib(b,lobby,mid-8.068,mid+8.068,deck+5.491,deck+5.861,.017,2.442,porcelain);
  wall(rect(8.097,24.269,48.02,50.507),deck+5.911,deck+5.483);
  const side=(sideDoors[0]+sideDoors[1])/2+39.244;
  rib(b,pool,side-5.158,side+5.158,low+3.424,low+4.731,.069,.278,navy);
  lampText('사직',(u,y,t)=>pool.at(side-u,y,t+.291),0,low+3.628,.867,'white');
  wall(rect(47.994,48.405,24.585,34.933),low+4.768,low+3.381);
  for(const u of mainDoors){
    const p=lobby.at(39.181-u,deck+5.47,1.841);
    lit([[p[0]-.834,p[1],p[2]-.133],[p[0]+.834,p[1],p[2]-.133],
      [p[0]+.834,p[1],p[2]+.133],[p[0]-.834,p[1],p[2]+.133]],'warm');
  }
}
arrivals();

function curtain(){
  for(let i=0;i<8;i++){
    const f=wallFrame(chest[i],chest[(i+1)%8]);
    // Every facade gets a clerestory. Below the ring only the
    // open sides of the arcade need a second wall of glazing.
    const levels=[[ring,3.833,2],[gallery,3.753,1]];
    if(i>=4&&i<=6)levels.unshift([i===4?low:deck,6.08,2]);
    for(const [y,h,rows]of levels){
      const bays=round(f.L/1.658);
      const a=i===4&&y===low?49.56:0,d=i===6&&y===deck?47.918:f.L;
      const count=max(1,round(bays*(d-a)/f.L));
      glass(panel(f,a,d,y+.084,y+h,.023),count,rows,round((64-count)*random()),y<ring?0:y===ring?2:4);
      const piers=round(count/5);
      for(let k=0;k<=piers;k++){
        const u=a+(d-a)*k/piers;
        pane(f,u-.155,u+.155,y+.036,y+h+.123,.037,ash);
      }
      pane(f,a,d,y+h+.041,y+h+.123,.036,silver);
      pane(f,a,d,y+h+.244,y+h+.436,.038,bronze);
      if(y!==gallery)pane(f,a,d,y+h+.631,y+h+.802,.053,ash);
    }
    if(i===5){
      // The two floor lines meet on the short facet.
      pane(f,0,f.L,low-.61,deck+.159,.049,stone);
    }
    if(i>2)continue;
    // On the uphill faces a second pair of metal returns projects
    // over the walkway where the balcony stops.
    for(let k=0;k<2;k++){
      const y=ring+3.939+1.304*k;
      rib(b,f,.116,f.L-.116,y,y+1.089,.036,1.372,k===0?stone:porcelain);
      projection(f,.096,f.L-.096,y-.031,y+1.108,1.403);
      for(let j=0;j<round(f.L/3.38);j++){
        const t=(j+.5)*f.L/round(f.L/3.38);
        pane(f,t-.033,t+.033,y+.02,y+1.058,1.386,rim);
      }
    }
  }
}
curtain();

function colonnade(){
  const down=ring-.771,upstairs=gallery-.689;
  const ground=[[-4.363,66.384],[31.628,61.803],[45.972,65.921],[55.855,55.892],
    [63.51,47.897],[63.51,36.261],[63.51,24.623],[63.51,14.941],
    [-3.256,58.327],[5.136,58.327],[27.627,58.327],[39.664,58.327],
    [54.13,19.603],[54.13,40.183],[47.777,47.537]];
  const columns=[[-2.487,54.47],[7.801,54.47],[17.177,54.47],[29.136,54.47],
    [40.401,54.47],[47.992,48.089],[54.437,41.115],[54.437,31.528],
    [54.437,20.684],[54.437,11.515],[54.437,5.632]];
  for(const [sites,y,h,r]of [[ground,skirt,down,.539],[columns,ring-.086,upstairs,.429]]){
    for(const [u,v]of sites){
      block(u-r,u+r,v-r,v+r,y,h+.048,stone);
      const span=r+.285;
      block(u-span,u+span,v-span,v+span,h-.502,h+.076,ash);
      box(u-r-.094,u+r+.094,h-.624,h-.489,v-r-.094,v+r+.094,rim);
      if(y===skirt)box(u-r-.013,u+r+.013,-1.638,deck+.697,v-r-.013,v+r+.013,teal);
      else box(u-r-.039,u+r+.039,ring,ring+.624,v-r-.039,v+r+.039,rim);
    }
  }
  for(const [i,[u,v]]of lampSpots.entries()){
    if(i>=10)break;
    const y=down-.234;
    box(u-.639,u+.639,y,down+.012,v-.241,v+.241,slate);
    lit(up(u-.558,u+.558,v-.179,v+.179,y-.016).reverse(),i%3===0?'white':'warm');
    for(const z of [v+.258,v-.258]){
      const f=z>v?front(u-.563,u+.563,z):back(u-.563,u+.563,z);
      lit(panel(f,0,f.L,y+.034,y+.093),'warm');
    }
  }
}
colonnade();


// A solid kick plate, a sloping parapet and two thin rails. Keep
// the entire head of each stair open, including its last tread.
function guard(p,q,y){
  const f=wallFrame(p,q);
  const a=.014,d=f.L-.014;
  const at=(u,h,t)=>f.at(u,y+h,t);
  const footprint=(u,t)=>{const [x,,z]=at(u,0,t);return [x,z];};
  wall([footprint(a,-.416),footprint(d,-.416),footprint(d,.113),footprint(a,.113)],y+1.221,y-.226);
  const course=(v,h,t,k,c)=>quad([at(d,h,v),at(a,h,v),at(a,k,t),at(d,k,t)],c);
  course(.011,-.2,.087,.014,bronze);
  course(.087,.014,-.214,.763,porcelain);
  course(-.214,.763,-.412,.763,pearl);
  course(-.412,.763,-.412,-.018,ash);
  const n=max(1,round(f.L/3.136));
  for(let k=0;k<n;k++){
    const u=f.L*(k+.5)/n;
    rib(b,f,u-.053,u+.053,y+.726,y+1.194,-.38,-.259,slate);
    if(k%5===2){
      const r=f.L/n*.284;
      lit([at(u+r,.444,-.424),at(u-r,.444,-.424),
        at(u-r,.362,-.424),at(u+r,.362,-.424)],'warm');
    }
    if(k===0)continue;
    const t=f.L*k/n;
    quad([at(t+.031,.016,.106),at(t-.031,.016,.106),
      at(t-.031,.762,-.198),at(t+.031,.762,-.198)],rim);
  }
  for(const h of [.921,1.177])bar(at(0,h,-.317),at(f.L,h,-.317),.051,h<1?rim:silver);
}
function promenade(){
  for(let i=0;i<platform.length;i++){
    if(i===8)continue;
    guard(platform[i],platform[(i+1)%platform.length],ring);
  }
  for(const i of [4,5,6])guard(balcony[i],balcony[i+1],gallery);
  guard([48.028,3.317],[50.163,3.317],gallery);
  guard([55.509,3.317],[56.153,3.317],gallery);
  guard([-4.127,56.156],[-4.127,55.51],gallery);
  guard([-4.127,50.164],[-4.127,48.029],gallery);
}
promenade();


// Paired floodlights project from the handrail facing the southern
// approach. Keep their brackets on the outer side of the parapet.
function floodlights(){
  const edge=56.156;
  for(const [f,u]of [
    [front(-4.127,42.442,edge),42.442-.784],
    [front(-4.127,42.442,edge),42.442-34.756],
    [right(3.317,42.315,56.153),8.56-3.317],
    [right(3.317,42.315,56.153),36.741-3.317],
  ]){
    const y=gallery+4.631;
    const p=(x,h,t)=>f.at(u+x,h,t);
    bar(p(0,gallery+.644,-.313),p(0,y,-.313),.107,slate);
    bar(p(0,gallery+.722,-.313),p(0,gallery+1.534,-.313),.144,rim);
    bar(p(-.749,y-.123,-.313),p(.749,y-.123,-.313),.088,iron);
    projection(f,u-.097,u+.097,gallery+.643,y+.069,-.197,-.426);
    for(const c of [-.592,.592]){
      const a=u+c-.304,d=u+c+.304;
      rib(b,f,a,d,y+.014,y+.423,-.48,-.026,iron);
      rib(b,f,a+.084,d-.084,y-.153,y+.069,-.439,-.213,rim);
      for(const j of [0,1]){
        const k=a+.034+j*.276;
        lit(panel(f,k,k+.263,y+.047,y+.378,-.014),'white');
      }
      for(const i of [-1,0,1]){
        const k=y+.213+i*.11;
        quad([p(c-.249,k,-.489),p(c+.249,k,-.489),
          p(c+.249,k+.036,-.489),p(c-.249,k+.036,-.489)],rim);
      }
      pane({at:(s,h,t)=>p(-s,h,-t)},-c-.304,-c+.304,y+.014,y+.423,.481,slate);
    }
    projection(f,u-.94,u+.94,y-.198,y+.459,.014,-.523);
  }
}
floodlights();

// A lower counter at the end of the row, a recessed shutter case
// and a grille under each pane. The glazing faces the same plaza
// as the main entrance, with the ledges kept out of the doorway.
function ticketWindows(){
  const c=39.181-3.391;
  rib(b,lobby,c-4.468,c+4.468,deck-.054,deck+3.597,.034,.162,porcelain);
  rib(b,lobby,c-4.608,c+4.608,deck+3.594,deck+3.917,.047,.845,teal);
  projection(lobby,c-4.621,c+4.621,deck+3.558,deck+3.956,.913);
  projection(lobby,c-4.479,c+4.479,deck-.071,deck+3.638,.178);
  pane(lobby,c-4.414,c+4.414,deck+3.616,deck+3.885,.857,navy);
  lampText('매표',(u,y,t)=>lobby.at(c-u,y,t+.869),0,deck+3.638,.225);
  // Number the low counter first, from left to right as seen from
  // the court. A seven-segment display keeps the two draw calls.
  function number(u,n){
    const strokes=[
      [-.069,.069,.134,.168],[.069,.105,.011,.14],[.069,.105,-.14,-.011],
      [-.069,.069,-.168,-.134],[-.105,-.069,-.14,-.011],
      [-.105,-.069,.011,.14],[-.069,.069,-.017,.017],
    ];
    const h=deck+3.167;
    for(const segment of ['12','01643','01623','5612'][n-1]){
      const [a,d,r,s]=strokes[segment],x=n===1?u+.082:u;
      lit(panel(lobby,x-d,x-a,h+r,h+s,.344),'white');
    }
  }
  for(let i=0;i<4;i++){
    const u=c-3.018+i*2.012,h=deck+(i===3?.823:1.013);
    const a=u-.938,d=u+.938;
    rib(b,lobby,a,d,h-.193,deck+2.918,.133,.206,iron);
    // A lit back wall, a service shelf and a partly drawn blind.
    // This narrow strip sits below the paving map and clear of the
    // curtain wall atlas. It never samples a random dark office.
    const start=4+i*126;
    for(let k=0;k<124;k++)for(let j=0;j<11;j++){
      const stripe=j===7||j===8;
      const blind=i===0?j<6:j<(i===1?3:2);
      const frame=k<6||k>117||k>=60&&k<65;
      const light=frame?9:stripe?35:blind?67:163-6*j+23*cos(k*.041+i);
      const day=frame?83:blind?207+18*(j%2):stripe?127:189+17*cos(k*.083-2*i);
      setPixel(start+k,440+j,[day-13,day+5,day+15],[light,light*.858,light*.621]);
    }
    paint(panel(lobby,a+.081,d-.081,h+.026,deck+2.837,.221),start+2,start+121,440,450);
    for(const m of [a+.116,d-.153,u-.027])
      rib(b,lobby,m,m+.057,h,deck+2.849,.218,.272,silver);
    rib(b,lobby,a-.011,d+.011,h-.107,h,.128,.843,slate);
    rib(b,lobby,a+.009,d-.009,h,h+.037,.159,.836,silver);
    projection(lobby,a-.019,d+.019,h-.116,h+.055,.872);
    pane(lobby,a+.01,d-.01,h-.107,h-.018,.852,i===3?saffron:porcelain);
    lit(panel(lobby,u-.62,u+.62,h-.074,h-.034,.863),'warm');
    // Ticket trays and two bands of slots in a stainless voice grille.
    pane(lobby,u-.347,u+.347,h+.021,h+.265,.281,silver);
    pane(lobby,u-.318,u+.318,h+.021,h+.237,.284,shadow);
    pane(lobby,u-.277,u+.277,h+.048,h+.146,.294,ash);
    pane(lobby,u-.159,u+.159,h+.268,h+.779,.281,pearl);
    for(let j=0;j<9;j++){
      const t=h+.303+j*.052;
      for(const s of [-.131,.019])
        pane(lobby,u+s,u+s+.112,t,t+.022,.293,slate);
    }
    rib(b,lobby,a,d,deck+2.939,deck+3.391,.165,.316,navy);
    for(const s of [-1,1])
      lit(panel(lobby,u+s*.76-.038,u+s*.76+.038,deck+3.072,deck+3.26,.327),'warm');
    number(u,4-i);
    rib(b,lobby,a+.032,d-.032,deck+2.843,deck+2.921,.216,.347,pearl);
    lit(panel(lobby,a+.138,d-.138,deck+2.861,deck+2.902,.359),'warm');
    const y=deck+3.584;
    const at=(q,t)=>lobby.at(q,y,t);
    lit([at(a+.126,.663),at(d-.126,.663),at(d-.126,.434),at(a+.126,.434)],'warm');
    // Metal trim below the window, stepped down with the sill.
    pane(lobby,a+.01,d-.01,deck+.031,h-.138,.176,i===3?glacier:teal);
    for(let j=0;j<10;j++){
      const s=a+.087+j*.188;
      pane(lobby,s-.011,s+.011,deck+.043,h-.156,.189,silver);
    }
  }
  for(const t of [-4.308,4.308])
    rib(b,lobby,c+t-.073,c+t+.073,deck+.086,deck+3.534,.153,.344,stone);
}
ticketWindows();

// Both terrain modes use the unmodified point south of the concourse.
// In decimetres relative to it, each row runs east on the 10 m grid.
// Use the zero on the seventh column of the fourth row for a ceiling
// under the uphill stands. Leave low ground and offline data alone.
function terraces(){
  const at=(u,v)=>((x+u-183000)/10+2)+105*((z+v-263000)/10+2);
  const home=at(-13,87),datum=at(7,37),cells=[],ceiling=[];
  const row=(u,v,levels)=>levels.forEach((h,i)=>{
    const d=at(u,v)+i-home;
    assert.ok(Number.isInteger(d)&&d!==0);
    cells.push([d,h]);
  });
  row(-33,7,[75,62,71,71,71,71,75]);
  row(-43,17,[64,52,36,46,47,48,49,49,47,58]);
  row(-53,27,[62,47,29,11,17,18,19,20,21,23,33]);
  row(-53,37,[46,33,15,-2,-1,-1,0,-1,-8,-2,9,24]);
  row(-53,47,[31,22,5,5,5,5,5,1,-17,-15,-6,2]);
  row(-43,57,[11,-3,5,5,5,3,-5,-6,-12,-24,-25]);
  row(-43,67,[8,5,5,5,5,-1,-8,-6,-15,-28,-38]);
  row(-33,77,[2,5,5,2,-6,-6,-15,-26]);
  row(-3,87,[-5,-11]);
  assert.ok(cells.some(([d,h])=>home+d===datum&&h===0));
  function trim(a,d,v){
    for(let u=a;u<=d;u+=10)ceiling.push([at(u,v)-datum,79]);
  }
  trim(-33,7,-53);
  trim(-53,27,-43);
  trim(-63,37,-33);
  trim(-63,37,-23);
  trim(-73,47,-13);
  trim(-73,47,-3);
  trim(-63,-43,7);
  trim(37,47,7);
  trim(-63,-53,17);
  writeLandmarkPads([[183,263,home,cells,1],[183,263,datum,ceiling,1,[],[],null,[],1]]);
}
terraces();

function skyline(){
  function clipped(r,d,k,a,h,c){
    distant(-r,r,k-d,d-k,a,h,c);
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      const f=k/3,t=d-k+j*f,u=r-(j+.5)*f;
      const v=sign<0?-t-f:t;
      distant(-u,u,v,v+f,a,h,c);
    }
  }
  clipped(65.7,66.9,21.818,skirt,ring+.547,ash);
  clipped(48.1,48.1,9.129,ring+.547,18.752,teal);
  distant(-4.12,42.367,48.081,56.027,gallery-.61,gallery+.76,porcelain);
  distant(48.081,56.031,3.317,42.411,gallery-.61,gallery+.76,porcelain);
  clipped(52.417,53.495,9.044,18.752,28.623,stone);
  clipped(52.417,53.495,9.044,28.623,cornice,porcelain);
  for(let i=0;i<6;i++){
    const u=47.29-7.31*i,h=cornice+(peak-cornice)*i/6;
    distant(-u,u,-u,u,h,cornice+(peak-cornice)*(i+1)/6,zinc);
  }
  distant(-4.713,4.713,-4.713,4.713,peak,peak+1.43,rim);
  distant(-.14,.14,-.14,.14,peak+1.43,mast,slate);
}
skyline();

const plot=project(inset([
  ...terrace.slice(0,4),[65.628,.007],[76.808,.007],[76.808,49.281],
  [55.752,87.443],[3.258,87.443],[-18.519,71.347],[-18.519,68.304],
  ...terrace.slice(6),
],.968));
await writeOffice({
  id,name,title:'Sajik Gymnasium',gu:'부산광역시 동래구',x,z,ry,
  top:mast,deck,dem:33.5,groundOffset:[-13,87,0],plan:plot,radius:106,
  coll,viewColl,plat,far,walls:far.map(()=>0),treeRadius:57.98,
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Sajik Gymnasium in Busan. Generated by scripts/gen-busan-sajik-arena.mjs. OpenStreetMap contributors (ODbL), ways 175902779 and 175902778. Estimated roof levels, folded metal courses, gallery, entrances, external stairs, lighting and forecourt. The pool, baseball park and main stadium remain separate.',
});
clearLandmarkTrees({name,x,z,ry},[
  [-48.117,-49.815,14.813,'북서쪽 모서리'],[-62.343,-34.875,12.737,'서쪽 회랑 북편'],
  [-62.333,-15.179,12.186,'서쪽 출입구'],[-62.33,5.748,12.746,'서쪽 회랑'],
  [-62.341,26.284,13.744,'서쪽 회랑 남편'],[-58.573,43.341,13.147,'서쪽 모서리'],
  [-43.365,57.58,13.18,'서남쪽 모서리'],[-27.173,62.757,13.981,'남쪽 회랑 서편'],
  [-7.244,66.402,15.677,'남쪽 계단 위'],[15.439,67.174,16.419,'남쪽 계단'],
  [35.968,67.971,15.744,'계단 입구'],[51.238,61.737,13.875,'남동쪽 모서리'],
  [61.492,48.614,13.038,'광장 동편'],[61.717,30.846,13.528,'수영장 쪽 출입구'],
  [60.933,11.431,13.749,'동쪽 회랑 남편'],[60.916,-10.115,13.366,'동쪽 회랑'],
  [60.936,-30.149,12.971,'동쪽 회랑 북편'],[53.389,-46.53,13.784,'동쪽 모서리'],
  [40.121,-59.296,13.469,'북동쪽 모서리'],[22.891,-62.59,13.377,'북쪽 회랑 동편'],
  [2.734,-62.712,12.687,'북쪽 출입구'],[-17.603,-62.488,12.476,'북쪽 회랑'],
  [-36.002,-59.548,13.498,'북쪽 회랑 서편'],
]);
