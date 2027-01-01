// SETEC at Hangnyeoul Station. The long axes of Halls 1 and 3
// follow the two wings on either side of the diagonal lobby.
// OpenStreetMap contributors (ODbL), ways 583785165 to 583785168.
// The hall guide gives a 9.5 m ceiling and two 50 by 60 m floors
// flanking a 40 by 42 m floor. Roofs, finishes and grades are estimates.
// Run with --write to replace the three outlines on the Seoul map.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {farBox,flat,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {hideParcels} from './lib/slab-site.mjs';
import {heightAt} from './bake-props.mjs';

const {PI,sin,cos,abs,round,min,max,floor}=Math;
const id='setec',name='서울무역전시컨벤션센터',x=8296,z=7846,ry=-110.35*PI/180;
const random=mulberry32(583785165);
const skin=civicGlass({seed:583785167,base:[41,85,96],rough:.29,metal:.213,
  amber:[[241,128,39],[246,115,25]]});
const {b,paint,setPixel,lit,glass,entrance}=skin;
const {grade,plat,project,plane}=civicGrade(b,ry);
const skirt=-6.4,deck=.105,top=18.24;
const {coll,viewColl,far,wall,body,block,distant,box,bar,quad,panel,up,
  front,back,right,left,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const iron=0x3b454f,slate=0x535f6b,shadow=0x364049,steel=0x848f9b;
const silver=0xc0c7ca,pearl=0xe9edee,rim=0x808992,stone=0x968c80;
const paintBlue=0x20558e,teal=0x528d9a,ochre=0xe37627,apricot=0xee9244;
const doors=[0,1,2].map(i=>entrance({slot:i,leaves:4,left:8+i*132,top:275,glow:i===2?.95:.815}));
const bank=doorBanks(doors,{iron,rim,pearl,silver});
const inFrame=(f,u,v)=>{const [x,,z]=f.at(u,0,v);return [x,z];};
const patch=(f,a,d,s,t)=>[[a,s],[d,s],[d,t],[a,t]].map(([u,v])=>inFrame(f,u,v));
const rail=(f,a,d,y,h,s,t,c)=>rib(b,f,a,d,y,h,s,t,c);
const tint=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);

// Blue-grey folds in the cladding, broad seams on the roof and small
// shutter corrugations catch the light at different intervals. Share
// one pair of 512 px maps between these surfaces and the glazing.
for(let j=0;j<123;j++)for(let i=0;i<244;i++){
  const seam=i%40,fold=i%5;
  const tone=(seam===0?-46:seam===1?9:fold===0?-9:fold===2?4:0)
    +3*cos(i*.045+j*.003)+random()*.64-j*.113-(j>101?(j-101)*.83:0);
  setPixel(4+i,36+j,[170+tone,181+tone,192+tone],[2,3,5]);
  const flash=5*sin(i*.56)+(i%20===0?-52:i%20===1?23:0)-(j%60===0?25:0)+random()*.83;
  setPixel(262+i,36+j,[185+flash,191+flash,195+flash],[3,4,4]);
}
for(let j=0;j<95;j++)for(let i=0;i<164;i++){
  const shade=j%4===0?-42:j%4===1?20:-3;
  const t=shade+7*cos(i*.034)+j*.024;
  setPixel(6+i,169+j,[137+t,146+t,157+t],[2,3,4]);
  const h=(i%27===0||j%16===0?-36:i%27===1?8:0)+2.3*sin(3.19*floor(i/27)+.62*floor(j/16));
  setPixel(174+i,169+j,[211+h,215+h,216+h],[3,3,4]);
}

// Each pallet door has its own apron. Turn the walking surface with
// its jambs, leaving the driveway elevations and lane markings alone.
function apron(f,u,width,reach,h,outer,tint){
  const a=u-width/2,d=u+width/2;
  const P=patch(f,a,d,-.037,reach);
  const [p,q,r,t]=P;
  const hv=([x,z],y)=>[x,y,z];
  const run=(outer-h)/(reach+.037);
  const du=(t[0]-p[0])*run/(reach+.037),dv=(t[1]-p[1])*run/(reach+.037);
  plane(P,h-du*p[0]-dv*p[1],du,dv);
  quad([hv(p,h),hv(q,h),hv(r,outer),hv(t,outer)],tint);
  for(const s of [a,d]){
    const l=f.at(s,h,-.037),m=f.at(s,outer,reach);
    const side=[[l[0],h-.64,l[2]],[m[0],outer-.64,m[2]],m,l];
    quad(s===a?side.reverse():side,stone);
  }
}
function freight(f,u,h,outer,reach){
  apron(f,u,7.25,reach,h,outer,0xaaa59c);
  const a=u-3.11,d=u+3.11;
  rail(f,a-.23,d+.23,h-.34,h+5.316,.014,.168,iron);
  paint(panel(f,a,d,h+.019,h+4.906,.182),7,168,171,262);
  for(const x of [a-.095,d+.095]){
    rail(f,x-.127,x+.127,h-.37,h+5.128,.186,.292,rim);
    rail(f,x-.16,x+.16,h+.027,h+1.191,.293,.351,shadow);
    for(let j=0;j<3;j++)tint(f,x-.152,x+.152,h+.186+j*.347,h+.345+j*.347,.362,apricot);
  }
  rail(f,a-.31,d+.31,h+5.084,h+5.271,.159,.947,steel);
  lit(panel(f,u-1.624,u+1.624,h+4.969,h+5.038,.193),'white');
  for(let i=0;i<4;i++){
    const l=u-2.532+i*1.38;
    tint(f,l,l+.933,h+2.367,h+2.82,.197,iron);
    lit(panel(f,l+.071,l+.862,h+2.421,h+2.758,.203),'shade');
  }
  wall(patch(f,a-.26,d+.26,-.21,.345),h+5.325);
  wall(patch(f,a-.31,d+.31,.16,.946),h+5.271,h+5.084);
}
const frame=(P,i)=>wallFrame(P[i],P[(i+1)%P.length]);
const wing=(u,v,r,width,depth)=>{
  const turn=r*PI/180,c=cos(turn),s=sin(turn);
  return rect(-width/2,width/2,-depth/2,depth/2).map(([a,d])=>[u+c*a-s*d,v+s*a+c*d]);
};
function hall(u,v,angle,w,d,eave,loader){
  const P=wing(u,v,angle,w,d);
  body(P,skirt,eave,steel,silver);
  far.push(farBox(u,v,w,d,-.196,eave+.326,'#aaafb6',ry,-angle*PI/180));
  for(let i=0;i<P.length;i++){
    const f=frame(P,i),n=round(f.L/10);
    for(let k=0;k<n;k++){
      const a=k*f.L/n,c=(k+1)*f.L/n;
      paint(panel(f,a,c,-2.363,eave-.329,.026),5,245,37,156);
      rail(f,a+.03,a+.144,-2.63,eave-.374,.029,.104,rim);
    }
    rail(f,-.093,f.L+.093,eave-.602,eave-.433,-.006,.177,slate);
    rail(f,-.238,f.L+.238,eave-.381,eave+.125,-.051,.24,ochre);
    rail(f,-.249,f.L+.249,eave+.12,eave+.275,-.186,.251,pearl);
    if(loader[0]===i)freight(f,...loader.slice(1));
  }
  // Standing seams run down both sides of a shallow ridged roof.
  // Box vents straddle the two planes. Keep the drains at the eaves.
  const F=frame(P,0),roof=(a,t)=>F.at(a,eave+.154+.043*min(t,d-t),-t);
  for(let i=0;i<6;i++){
    const a=i*w/6,c=(i+1)*w/6;
    for(const t of [0,d/2]){
      const j=t+d/2;
      paint([roof(a,j),roof(c,j),roof(c,t),roof(a,t)],264,503,38,157);
    }
  }
  for(const u of [0,w]){
    const corners=[roof(u,0),roof(u,d/2),roof(u,d)];
    b.pushTri(0,...(u===0?corners.reverse():corners),silver);
  }
  const crest=eave+.154+.043*d/2;
  for(let j=0;j<4;j++){
    const a=w*(j+.15)/4,c=w*(j+.85)/4;
    const box=(offset,extent,y,h,colour)=>rail(F,a-offset,c+offset,y,h,-d/2-extent,-d/2+extent,colour);
    box(0,.885,crest-.152,crest+.351,slate);
    box(.097,1.18,crest+.335,crest+.457,pearl);
    for(const k of [-1,1]){
      const t=-d/2+k*.896;
      bar(F.at(a,crest+.172,t),F.at(c,crest+.172,t),.048,steel);
    }
  }
  return P;
}
const one=hall(-49.58,16.425,46.35,63.65,53.05,11.342,[3,30,.025,-.159,4.041]);
const two=hall(11.076,-18.82,0,40.142,43.38,11.176,[0,7,-.276,-.615,4.624]);
const three=hall(68.17,17.19,-44.02,63.11,52.55,11.416,[1,10.87,-.059,-.203,2.634]);

// Low vents, escape doors and vertical joint covers break the long
// walls into bays. The projecting orange trim has a dark return below.
function blankWall(P,i,h,a,d,floor,slot){
  const f=frame(P,i);
  const count=round((d-a)/4.777);
  for(let j=0;j<count;j++){
    const u=a+(j+.5)*(d-a)/count;
    tint(f,u-.069,u+.083,-2.862,h-.476,.037,0x87919d);
    rail(f,u-.052,u+.037,-2.761,h-.509,.038,.111,j%3?0xb8c0c7:silver);
    if(j%2===0){
      rail(f,u-.249,u+.249,6.046,6.237,.126,.323,slate);
      lit(panel(f,u-.222,u+.222,6.052,6.156,.334),'warm');
      lit([f.at(u+.22,6.027,.141),f.at(u-.22,6.027,.141),
        f.at(u-.22,6.027,.331),f.at(u+.22,6.027,.331)],'warm');
    }
  }
  for(const y of [1.277,7.84])
    tint(f,a,d,y,y+.063,.039,0x798790);
  for(let j=0;j<round((d-a)/15);j++){
    const u=a+6.18+14.175*j;
    if(u>d-1.9)break;
    rail(f,u-1.696,u+1.696,h-2.754,h-1.427,.078,.176,rim);
    tint(f,u-1.603,u+1.603,h-2.633,h-1.544,.192,iron);
    for(let k=0;k<6;k++){
      const y=h-2.557+k*.182;
      rail(f,u-1.575,u+1.575,y,y+.07,.196,.276,silver);
    }
  }
  if(slot==null)return;
  const u=slot;
  rail(f,u-1.552,u+1.552,floor-.447,floor+3.248,.048,.156,shadow);
  for(let k=0;k<2;k++){
    const j=u+1.445*(k-.5);
    tint(f,j-.704,j+.704,floor-.18,floor+2.986,.173,steel);
    tint(f,j-.505,j+.505,floor+1.63,floor+2.655,.187,iron);
    lit(panel(f,j-.449,j+.449,floor+1.71,floor+2.578,.199),'shade');
    rail(f,j-.544,j+.544,floor+1.018,floor+1.113,.181,.218,silver);
  }
  rail(f,u-1.72,u+1.72,floor+3.283,floor+3.412,.025,.897,slate);
  lit(panel(f,u-.57,u+.57,floor+3.073,floor+3.197,.194),'frost');
  wall(patch(f,u-1.552,u+1.552,-.237,.216),floor+3.261);
  wall(patch(f,u-1.718,u+1.718,-.18,.897),floor+3.413,floor+3.283);
}
blankWall(one,1,11.342,1.457,52.889,-.121,32.644);
blankWall(one,2,11.342,.126,63.467,-1.814,13.151);
blankWall(one,3,11.342,.085,22.513);
blankWall(one,3,11.342,36.172,52.943);
blankWall(three,3,11.416,.171,49.234,.388,26.126);
blankWall(three,2,11.416,.126,62.912,-.405,29.726);
blankWall(three,1,11.416,17.138,52.327);
blankWall(two,0,11.176,12.796,39.974,-.096,27.307);

// Large numerals identify the wings from the station approach. Lay
// out the horizontal strokes before turning the panel towards the lane.
function number(f,u,n,colour){
  rail(f,u-2.845,u+2.845,1.464,9.971,.096,.189,shadow);
  tint(f,u-2.704,u+2.704,1.631,9.855,.217,colour);
  const letter=(a,d,y,h)=>lit(panel(f,u+a,u+d,y,h,.254),'white');
  if(n===1){
    letter(-.357,.357,4.511,8.975);
    letter(.357,1.061,8.246,8.936);
    letter(-1.279,1.279,4.319,4.978);
  }else{
    for(const y of [4.319,6.312,8.366])letter(-1.37,1.521,y,y+.643);
    for(const y of [4.947,6.949])letter(-1.37,-.704,y,y+1.431);
  }
  lampText('전시실',(w,h,t)=>f.at(u-w,h,.239+t),0,2.338,.883);
  rail(f,u-2.988,u+2.988,9.943,10.135,.069,.387,iron);
  wall(patch(f,u-2.855,u+2.855,-.217,.267),10.146,1.474);
}
number(frame(one,1),14.774,1,paintBlue);
number(frame(three,3),37.383,3,0xb95631);

// The front edge of each side hall meets a common angled lobby.
// A pair of independent glass banks serves the central entrance.
// Leave the middle lane open under the roof and the inclined stays.
const foyer=[[-33.23,-4.26],[-25.51,-13.53],[46.57,-13.53],[54.59,-5.36],
  [29.961,21.99],[-10.38,21.99]];
body(foyer,skirt,9.842,steel,silver);
distant(-19.47,39.44,-11.72,21.96,-.28,9.79,silver);
const X=10.14;
for(let i=0;i<4;i++){
  const f=frame(foyer,i);
  if(i===1||i===3)continue;
  paint(panel(f,0,f.L,-1.07,9.788,.024),175,335,170,262);
  rail(f,0,f.L,9.647,9.943,.003,.226,pearl);
}
for(const side of [-1,1]){
  const a=X+(side<0?-10.39:10.39),d=X+(side<0?-19.386:18.509);
  const p=min(a,d),q=max(a,d),f=front(p,q,22.025);
  paint(panel(f,0,f.L,-.622,9.711,.014),175,335,170,262);
  const mark=side<0?paintBlue:ochre;
  const line=side<0?f.L-1.298:1.298;
  for(const k of [-1,1]){
    const u=line+.328*k;
    bar(f.at(u+.736*side,.332,.114),f.at(u-.779*side,9.551,.114),.172,k===1?mark:slate);
  }
}
block(X-10.396,X+10.396,14.821,21.941,9.791,11.835,slate,steel);
const fw=front(X-10.4,X+10.4,21.997);
for(let i=0;i<2;i++){
  glass(panel(fw,10.4*i,10.4*(i+1),deck-.005,5.794,.031),8,2,8+i*12,3);
  glass(panel(fw,10.4*i,10.4*(i+1),7.829,11.775,.084),8,2,i*9,6);
}
for(let i=0;i<=16;i++){
  const u=i*1.3;
  rail(fw,u-.052,u+.052,7.765,11.861,.077,.216,slate);
  if(i<3||i>13||i===8)rail(fw,u-.059,u+.059,deck-.226,5.862,.023,.165,rim);
}
rail(fw,0,20.796,9.681,9.792,.086,.22,slate);
for(const [u,i]of [[6.827,0],[13.973,1]])bank(fw,u,5.134,deck,i,.134);
rail(fw,-.133,20.933,5.632,7.941,.018,.436,slate);
rail(fw,-.213,21.013,7.776,7.993,.088,.551,pearl);
rail(fw,-.118,20.918,5.598,5.788,.122,.596,steel);
wall(patch(fw,-.128,20.93,-.116,.603),7.997,5.598);
wall(patch(fw,0,20.8,-.045,.195),5.631,3.24);
lampText(name,(u,h,t)=>fw.at(10.4-u,h,.441+t),0,6.157,1.007);
const guide=front(X-10.82,X+10.82,22.588);
for(const u of [2.514,10.82,19.126]){
  rail(guide,u-.34,u+.34,deck-.463,5.812,-.614,.068,slate);
  wall(patch(guide,u-.34,u+.34,-.615,.068),5.813);
  lit(panel(guide,u-.052,u+.052,.611,5.087,.079),'warm');
}
// A shallow hood across the door heads sits below the deep glass canopy.
block(X-10.481,X+10.481,22.122,25.769,4.71,4.98,iron,stone);
for(let i=0;i<8;i++){
  const u=X+2.55*(i-3.5);
  lit(up(u-.72,u+.72,24.04,24.196,4.689).reverse(),'warm');
}
box(X-10.472,X+10.472,4.776,5.095,25.643,25.821,steel);
lit(panel(front(X-10.421,X+10.421,25.828),0,20.842,4.909,4.974),'frost');

// A pitched glass plane rests on ten tapering outriggers. A blue
// underside, thin joints and four cables per mast keep the outline
// visible from both a parked car and the pedestrian median.
const lower=21.387,upper=33.756;
const roofY=t=>11.918+(t-lower)*.128;
const fly=(u,v,dy=0)=>[X+u,roofY(v)+dy,v];
for(let j=0;j<5;j++){
  const a=lower+(upper-lower)*j/5,d=lower+(upper-lower)*(j+1)/5;
  for(let i=0;i<9;i++){
    const l=(i-4.5)*2.486,r=l+2.486;
    const p=[fly(l,d),fly(r,d),fly(r,a),fly(l,a)];
    quad(p,i%2===j%2?teal:0x688d9a);
    lit(p.slice().reverse().map(([x,y,z])=>[x,y-.055,z]),(i+2*j)%5?'shade':'frost');
  }
  bar(fly(-11.291,d,.017),fly(11.291,d,.017),.084,silver);
  bar(fly(-11.216,d,-.118),fly(11.216,d,-.118),.069,slate);
}
for(let i=0;i<=9;i++){
  const l=(i-4.5)*2.486;
  bar(fly(l,lower-.413,.024),fly(l,upper+.099,.024),.128,iron);
  bar(fly(l,lower-.532,-1.216),fly(l,upper+.084,-.116),.099,slate);
  for(let j=0;j<5;j++){
    const v=lower+(upper-lower)*j/5;
    bar(fly(l,v,-1.193+j*.211),fly(l,v+1.229,-.05),.048,steel);
  }
}
wall(rect(X-11.24,X+11.24,lower,upper),13.669,10.69);
distant(X-11.24,X+11.24,22.12,upper,12.174,12.727,teal);
for(const k of [-1,1]){
  const a=X+k*11.572,p=X+k*13.558;
  const cap=[a,17.243,32.448];
  box(p-.437,p+.437,-.639,.697,30.95,31.866,stone);
  wall(rect(p-.437,p+.437,30.95,31.866),.697);
  bar([p,.581,31.41],cap,.259,pearl);
  bar(cap,[a,top-.094,32.448],.133,steel);
  box(a-.153,a+.153,top-.137,top,32.295,32.601,pearl);
  distant(a-.196,a+.196,32.251,32.645,-.213,top,steel);
  bar(cap,[X+k*25.476,11.61,17.305],.067,rim);
  bar(cap,[X+k*36.673,11.467,34.008],.058,slate);
  bar(cap,fly(k*10.82,upper,-.069),.064,steel);
  bar(cap,fly(k*2.2,upper,-.069),.052,steel);
  bar(cap,[X+k*5.78,16.57,33.124],.05,rim);
  wall([[p-.329,31.013],[p+.329,31.013],[p+.329,31.79],[p-.329,31.79]],4.393);
  wall(rect(min(a,p)-.26,max(a,p)+.26,31.271,32.734),17.324,4.356);
}
distant(X-6.568,X+6.568,32.982,33.259,12.721,14.128,slate);
distant(X-6.312,X+6.312,33.125,33.479,14.077,16.536,ochre);
for(const u of [-5.766,0,5.766])box(X+u-.07,X+u+.07,13.12,16.605,32.981,33.173,steel);
for(const h of [14.06,16.547])box(X-6.568,X+6.568,h,h+.103,33.08,33.203,rim);

// One continuous return around each bend. Join the strokes at their
// bisectors so the illuminated faces do not overlap on the same plane.
function nameStroke(u,points){
  const edges=points.slice(1).map(([x,y],k)=>{
    const [a,d]=points[k],len=Math.hypot(x-a,y-d);
    return [(d-y)/len,(x-a)/len];
  });
  const sections=points.map(([x,y],i)=>{
    const [a,d]=edges[max(0,i-1)],[p,q]=edges[min(i,edges.length-1)];
    const t=.299/(1+a*p+d*q);
    return [-1,1].map(k=>[u+x+k*(a+p)*t,13.934+y+k*(d+q)*t]);
  });
  for(let i=1;i<sections.length;i++){
    const [a,d]=sections[i-1],[c,e]=sections[i];
    const face=[a,c,e,d],back=face.map(p=>[...p,33.157]);
    const front=face.map(p=>[...p,33.503]);
    lit(front,'amber');
    quad(back.slice().reverse(),0x883b21);
    for(let j=0;j<4;j++){
      if((j===1&&i<edges.length)||(j===3&&i>1))continue;
      const k=(j+1)%4;
      quad([back[j],back[k],front[k],front[j]],0xb45521);
    }
  }
}
nameStroke(X-5.677,[[.787,2.383],[.515,2.606],[-.486,2.606],[-.815,2.279],
  [-.815,1.936],[-.469,1.587],[.483,1.322],[.816,.982],[.816,.635],
  [.471,.297],[-.471,.297],[-.805,.626]]);
for(const u of [X-2.837,X+2.837]){
  nameStroke(u,[[1.067,2.606],[-.701,2.606],[-.701,.299],[1.087,.299]]);
  nameStroke(u,[[-.402,1.457],[.897,1.457]]);
}
nameStroke(X,[[-1.137,2.606],[1.137,2.606]]);
nameStroke(X,[[0,0],[0,2.307]]);
nameStroke(X+5.756,[[.782,2.281],[.467,2.606],[-.414,2.606],[-.823,2.186],
  [-.823,.703],[-.408,.299],[.447,.299],[.797,.654]]);

// A separate three-storey convention building occupies the triangle
// between the load-in lane and the boundary. Its high auditorium has
// an almost blank west wall next to the full-height glass entrance.
const convention=[[-125.9,-37.43],[-123.85,-41.49],[-111.64,-46.95],[-98.75,-49.7],
  [-33.82,-56.92],[-94.56,-3.56]];
const roof=[[-126.77,-37.31],[-124.38,-42.04],[-111.86,-47.64],[-98.87,-50.41],
  [-32.96,-57.74],[-32.64,-57.0],[-94.61,-2.56]];
body(convention,skirt,13.684,silver,steel);
prism(b,roof,13.602,14.101,slate,{bottom:true,roofHex:0xc4c9cb});
for(let i=0;i<roof.length;i++){
  const e=frame(roof,i);
  rail(e,0,e.L,13.71,14.397,-.21,.176,silver);
  rail(e,-.042,e.L+.042,14.337,14.485,-.291,.21,pearl);
}
const flank=frame(convention,4);
for(const [a,d,w] of [[1.393,19.86,8.661],[19.86,44.719,22.528],[44.719,80.741,35.725]]){
  const [u,v]=inFrame(flank,(a+d)/2,-w/2);
  far.push(farBox(u,v,d-a,w,-.47,14.622,'#c9d0d4',ry,-138.7*PI/180));
}
for(let i=0;i<convention.length;i++){
  const f=frame(convention,i),N=max(1,round(f.L/12.36));
  for(let j=0;j<N;j++)paint(panel(f,j*f.L/N,(j+1)*f.L/N,-.756,13.598,.014),174,336,170,262);
  if(i===5){
    const cv=-.492;
    wall(patch(f,6.58,22.734,-.16,.181),13.52,2.91);
    glass(panel(f,6.583,22.73,cv-.136,13.527,.037),12,4,9,0);
    for(let j=0;j<=12;j++){
      const u=6.583+j*1.3455;
      rail(f,u-.047,u+.047,j>4&&j<8?2.914:cv-.12,13.567,.035,.144,rim);
    }
    for(const h of [2.927,5.411,7.86,10.309,12.341])
      rail(f,6.586,22.73,h-.052,h+.035,.046,.176,steel);
    apron(f,14.707,13.887,3.219,cv,-.569,0xafa89d);
    bank(f,14.707,5.174,cv,2,.139);
    rail(f,11.55,17.836,2.965,3.998,.142,.254,iron);
    wall(patch(f,11.55,17.836,-.078,.294),4.019,2.95);
    lampText('컨벤션센터',(u,h,t)=>f.at(14.707-u,h,.268+t),0,3.201,.524);
    rail(f,22.513,f.L-.734,10.143,12.947,.013,.129,teal);
    for(let j=0;j<=4;j++){
      const u=22.513+j*5.746;
      rail(f,u-.181,u+.183,9.984,13.604,.13,.341,silver);
    }
    for(let j=0;j<=18;j++){
      const u=j*f.L/18;
      rail(f,u-.054,u+.052,13.508,13.596,-.086,1.637,iron);
    }
    continue;
  }
  if(i===0||i===2)continue;
  for(let level=0;level<3;level++){
    const h=.435+level*4.249;
    for(let j=0;j<N;j++){
      const a=j*f.L/N+1.316,d=(j+1)*f.L/N-1.125;
      if(i===3&&j>=3&&level<2)continue;
      if(i===4&&j<2&&level===0)continue;
      const edge=i===4&&j===N-1;
      const y=edge?h-.85:h,H=edge?h+3.319:h+1.218;
      rail(f,a-.183,d+.183,y-.137,H+.114,.022,.116,iron);
      glass(panel(f,a,d,y,H,.132),8,1,3+8*(j%6),(2*j+level)%9);
      for(let r=1;r<4;r++){
        const u=a+(d-a)*r/4;
        rail(f,u-.063,u+.063,y,H,.137,.217,silver);
      }
      rail(f,a-.097,d+.097,y-.086,y+.023,.129,.296,pearl);
    }
  }
}
// Supply ducts and louvred housings align with the long side.
for(const [u,v,w,d]of [[48,-10,13.9,4.27],[57,-24,9.77,3.194],[70,-8,6.74,4.174]]){
  const y=14.086;
  rail(flank,u-w/2,u+w/2,y,15.677,v-d/2,v+d/2,steel);
  rail(flank,u-w/2-.192,u+w/2+.192,15.623,15.824,v-d/2-.152,v+d/2+.152,pearl);
  for(let j=0;j<5;j++)tint(flank,u-w/2+.135,u+w/2-.135,y+.295+j*.233,
    y+.442+j*.233,v+d/2+.017,shadow);
}

// Paving rises gently from the passenger loop. Split each verge on
// the same diagonal that the walker uses. Keep the tactile route
// clear of the two support shoes and the central light column.
const paving=[0xb8ad9c,0xc4baac,0xa49d93];
for(const [i,[u,v]] of [[-2.09,2.03],[2.03,6.12],[6.12,10.14],[10.14,14.15],[14.15,18.23],[18.23,22.37]].entries()){
  const edge=k=>.038+.004*max(0,k-12);
  grade(u,v,21.738,25.912,deck,paving[i%2]);
  grade(u,v,25.912,33.726,[deck,deck,edge(v),edge(u)],paving[(i+1)%2]);
  for(const p of [u+.032,(u+v)/2]){
    quad(up(p-.019,p+.019,21.898,25.91,deck+.009),stone);
    quad([[p-.02,edge(p)+.009,33.706],[p+.02,edge(p)+.009,33.706],
      [p+.02,deck+.009,25.91],[p-.02,deck+.009,25.91]],stone);
  }
}
for(const p of [6.567,13.713]){
  const edge=.038+.004*max(0,p-12);
  quad(up(p-.27,p+.27,22.763,25.91,deck+.014),apricot);
  for(let i=0;i<6;i++){
    const v=23.146+i*.416;
    quad(up(p-.607,p+.607,v,v+.339,deck+.019),0xe4b551);
  }
  for(let k=-2;k<=2;k++){
    const u=p+k*.116;
    quad([[u-.049,edge+.017,33.675],[u+.049,edge+.017,33.675],
      [u+.049,deck+.017,25.91],[u-.049,deck+.017,25.91]],k%2===0?0xf1bd51:0xd6a344);
  }
}

// Taper the kerbs back to the sloping ground beside the shop and
// outer posts. Close the short front edge down into the ground.
for(const [u,d,a,h] of [[-4.227,-2.09,-.049,-.041],[22.37,24.677,-.121,-.039]]){
  const wedge=(v,w,p,q,r,t)=>grade(u,d,v,w,u<0?[p,q,r,t]:[q,p,t,r],0xaba193);
  const lip=u<0?.038:.038+.004*(u-12);
  wedge(21.738,25.912,a,deck,deck,h);
  wedge(25.912,33.726,h,deck,lip,u<0?.036:.106);
}
const toe=(u,h)=>[u,h,33.726];
for(const [a,d,l,h]of [[-4.227,-2.09,.036,.038],[-2.09,10.14,.038,.038],
  [10.14,22.37,.038,.07948],[22.37,24.677,.07948,.106]])
  quad([toe(a,-.281),toe(d,-.281),toe(d,h),toe(a,l)],stone);

// The shop is a separate Seoul prop, centred on the west return of
// the original entrance at (8270.6, 7836.3), yaw 2.76. Fit the room
// behind the existing glazing. The shelf and freezer still project
// outwards from its left-hand bay. Keep the central doorway clear.
{
  const u=-.26163,v=27.18789,t=2.76-ry;
  const point=(a,d)=>[u+cos(t)*a+sin(t)*d,v-sin(t)*a+cos(t)*d];
  const f=wallFrame(point(3.015,0),point(-3.015,0));
  const room=patch(f,0,6.03,-2.657,-.026).reverse();
  body(room,skirt,3.787,steel,slate);
  wall(patch(f,.263,5.764,-.119,.362),2.765);
  wall(patch(f,4.194,5.432,.313,1.003),.82);
  wall(patch(f,.219,5.821,-.256,.637),3.448,2.686);
  const edge=patch(f,-.146,6.176,-2.844,.767);
  body(edge,3.615,3.947,slate,rim);
  const inward=frame(room,2);
  glass(panel(inward,.223,5.804,.695,3.261,.032),5,1,27,5);
  for(let i=0;i<=5;i++){
    const a=.232+i*1.112;
    rail(inward,a-.042,a+.042,.643,3.313,.035,.084,slate);
  }
  for(const k of [1,3]){
    const side=frame(room,k);
    paint(panel(side,.024,side.L-.024,.28,3.471,.045),176,225,171,236);
    rail(side,.22,side.L-.22,.621,1.473,.052,.083,slate);
    for(let i=0;i<6;i++)rail(side,.263,side.L-.263,.696+.127*i,.741+.127*i,.084,.137,rim);
  }
  lit(panel(f,.347,5.683,3.713,3.826,.788),'frost');
}

// Keep a sightline to the doors above the low pines in the median.
// The clipped crowns branch horizontally. The two side rows are taller.
// Each planter samples its own ground on the sloping station forecourt.
function ground(u,v){
  const [[dx,dz]]=project([[u,v]]);
  return heightAt(x+dx,z+dz)-19.3;
}
function foliage([u,h,v],rx,ry,rz,hex){
  addBlob(b,{x:u,y:h,z:v,rx,ry,rz,sub:0,jit:.275,hex,flattenBottom:.618,
    seed:floor(random()*1e8),skyBias:.34});
}
function pine(u,v,size,start){
  const g=ground(u,v),bark=0x624737;
  const greens=[0x284631,0x384e28,0x46612c,0x54693c];
  const foot=rect(u-.681,u+.681,v-.93,v+.93);
  prism(b,foot,g-.41,g+.262,0x827969,{roofHex:0xb3a390});
  flat(b,rect(u-.534,u+.534,v-.752,v+.752),g+.273,0x4f4435);
  for(const k of [-1,1]){
    foliage([u+.074*k,g+.397,v+k*.55],.428,.237,.391,greens[1]);
    lit(up(u-.246,u+.246,v+.841*k-.038,v+.841*k+.038,g+.276),'warm');
  }
  const pt=(t,a=0,d=0)=>[u+.186*sin(start+t*8.1)*t+a,g+size*t,v+.17*t*cos(t*8.716)+d];
  let last=pt(.043);
  for(const t of [.334,.608,.931]){
    const next=pt(t);
    bar(last,next,.18-.103*t,bark);
    last=next;
  }
  for(let k=0;k<6;k++){
    const a=start+k*2.409,h=.56+k*.071,r=(.995-.097*k)*min(1,size*.337);
    const mid=pt(h-.056,r*.634*sin(a),r*.634*cos(a));
    const tip=pt(h,r*1.23*sin(a),r*1.23*cos(a));
    bar(pt(h-.216),mid,.065,bark);
    bar(mid,tip,.042,bark);
    const crown=.927-.038*k;
    foliage(tip,crown,.33+size*.019,crown*.834,greens[k%4]);
    for(const side of [-1,1]){
      const a1=a+side*(.432+.216*random());
      const end=pt(h+random()*.063,1.42*r*sin(a1),1.42*r*cos(a1));
      foliage(end,crown*.667,.26,crown*.573,greens[(k+(side>0?1:2))%4]);
    }
    foliage(pt(h+.084,r*sin(a),r*cos(a)),.657,.323,.598,greens[(k+1)%4]);
  }
  foliage(pt(.977),.773,.417,.747,0x54692d);
  for(let i=0;i<4;i++){
    const a=start+1.52*i;
    foliage(pt(1-.024*i,.648*sin(a),.464*cos(a)),.473,.253,.391,greens[(i+2)%4]);
  }
  wall(foot,g+.418);
  wall(rect(u-.248,u+.248,v-.274,v+.274),g+size*.879);
}
for(const [k,v]of [49.126,60.984,73.155,86.743].entries())
  pine(10.263-(v-36)*.0331,v,[2.94,3.194,2.676,2.845][k],k*.918);
for(const [k,[u,v,h]]of [[-6.247,53.124,4.896],[24.506,54.883,5.234],
  [-5.297,76.397,5.665],[24.053,79.021,5.376]].entries())pine(u,v,h,2.142*k);

// Paired timber shades next to the pedestrian aisles. The seat rests
// and crossed roof braces are independent of the narrow lamp posts.
const wood=0x966548,plank=0xb68252,cedar=0x734232;
function shade(u,v,g){
  const h=g+2.986;
  for(const a of [u-2.598,u+2.598])for(const d of [v-1.381,v+1.381]){
    box(a-.214,a+.214,g-.542,g+.223,d-.214,d+.214,stone);
    box(a-.128,a+.128,g+.162,h,d-.128,d+.128,cedar);
    wall(rect(a-.213,a+.213,d-.213,d+.213),h);
    bar([a,h-.611,d],[a+.758*Math.sign(u-a),h-.117,d],.092,wood);
    bar([a,h-.701,d],[a,h-.103,d+.582*Math.sign(v-d)],.083,wood);
  }
  for(const d of [v-1.381,v+1.381]){
    box(u-3.16,u+3.16,h-.209,h+.05,d-.123,d+.123,cedar);
    const lights=up(u-1.169,u+1.169,d-.047,d+.047,h-.223);
    lit(lights.reverse(),'warm');
    box(u-1.66,u+1.66,h-.172,h+.024,d-.13,d+.13,wood);
  }
  for(let i=-8;i<=8;i++){
    const a=u+i*.362;
    box(a-.082,a+.082,h+.019,h+.245,v-1.902,v+1.902,i%2?plank:wood);
  }
  wall(rect(u-3.17,u+3.17,v-1.912,v+1.912),h+.247,h-.217);
  for(const side of [-1,1]){
    const a=u+1.277*side,z=v-.497;
    for(const s of [-1,1]){
      const f=a+.832*s;
      box(f-.078,f+.078,g-.386,g+.427,z-.312,z+.32,iron);
      bar([f,g+.397,z-.242],[f,g+.947,z-.38],.064,slate);
      bar([f,g+.339,z+.242],[f,g+.649,z+.242],.035,rim);
      bar([f,g+.627,z-.318],[f,g+.627,z+.242],.035,rim);
    }
    for(let i=0;i<4;i++){
      const d=z-.298+i*.162;
      box(a-1.077,a+1.077,g+.38,g+.476,d,d+.129,i%2?plank:wood);
    }
    for(let j=0;j<2;j++){
      const d=z-.322-.048*j,l=g+.599+.162*j;
      box(a-1.082,a+1.082,l,l+.127,d-.059,d,plank);
    }
    wall(rect(a-1.084,a+1.084,z-.436,z+.331),g+.935);
  }
}
shade(-10.914,64.145,.713);
shade(27.945,57.965,.639);

// Two rows of event pennants. Fold plain cloth around a stitched
// diagonal. Each hem is clear of the next mast and of the lane below.
const colours=[0x216294,0xe39b42,0x3d8385,0xb14d42,0x40578b];
for(const side of [-1,1])for(let k=0;k<5;k++){
  const u=(side<0?-9.312:25.446)+(k-2)*1.914,v=46.564-.061*u;
  const h=ground(u,v),peak=h+8.271+.188*cos(k*1.27);
  const foot=rect(u-.202,u+.202,v-.202,v+.202);
  prism(b,foot,h-.284,h+.157,stone,{roofHex:silver});
  bar([u,h+.102,v],[u,peak,v],.069,rim);
  bar([u,peak-.159,v],[u,peak-.011,v],.087,ochre);
  box(u-.091,u+.091,peak-.044,peak+.024,v-.091,v+.091,apricot);
  wall(rect(u-.139,u+.139,v-.139,v+.139),peak);
  const p=(t,q,d)=>{
    const z=t*6.283+k*.815;
    return [u+.067+t*1.447,peak-.259-.134*t+.067*sin(z)*t-q*.961,
      v+d-.231*t+.126*sin(z+q*.619)*t];
  };
  for(let j=0;j<6;j++){
    const a=j/6,c=(j+1)/6;
    const band=t=>[0,.41+.32*t,.551+.321*t,1];
    const A=band(a),C=band(c);
    for(let i=0;i<3;i++){
      const paint=i===1?pearl:colours[(side<0?k:k+3)%5];
      const leaf=d=>[p(a,A[i+1],d),p(c,C[i+1],d),p(c,C[i],d),p(a,A[i],d)];
      quad(leaf(.013),paint);
      quad(leaf(-.013).reverse(),paint);
    }
  }
}

// Follow both outlines in a single loop. The short connection crosses
// the service lane between the two buildings and avoids the two sheds.
// Keep the three indices and road graph. The two shop pins inside
// the old halls have no street facade once the halls are replaced.
const plan=project([
  ...one.slice(0,1),[-32.964,-4.58],foyer[1],[-8.995,-13.53],two[0],two[1],
  [31.147,-13.53],foyer[2],[54.14,-5.81],three[1],three[2],three[3],
  [28.933,21.99],[21,21.99],[21,33.817],[-.69,33.817],[-.69,21.99],
  [-9.31,21.99],one[2],one[3],[-72.55,-5.64],[-80.67,-15.77],
  convention[5],...convention.slice(0,5),[-80.46,-15.96],[-72.29,-5.87],
]);
const dem=+heightAt(x,z).toFixed(3);
assert.equal(dem,19.3);
hideParcels('16_15',[
  {index:31,key:'d311e09a075594f79ca6502feca318eb3de1e51a30afd499d924e2689a19afc4'},
  {index:32,key:'90b4611734543f183197e99d52be6eda7aa3d6d603da52386a61aaeb3d8c9f74'},
  {index:33,key:'d9895cefaba4d38f1034e0f238d4b254cdda9413f51e71239d46650ee4ee9212'},
],false);

// The Seoul school field bake also fingerprints building outlines.
// No field should move when the exhibition halls change.
if(process.argv.includes('--write')){
  const fields=()=>JSON.parse(readFileSync('public/chunks/manifest.json')).playgrounds;
  const before=fields();
  execFileSync(process.execPath,['scripts/build-playgrounds.mjs'],{stdio:'inherit'});
  assert.deepEqual(fields(),before,'unexpected school field change near SETEC');
}
await writeOffice({id,name,title:'Seoul Trade Exhibition & Convention Center (SETEC)',
  gu:'강남구',seoul:true,x,z,ry,top,deck,dem,plan,coll,plat,viewColl,far,
  walls:far.map(()=>0),radius:142,treeRadius:17.143,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'SETEC, Gangnam-gu. Generated by scripts/gen-setec.mjs. OpenStreetMap contributors (ODbL), ways 583785165 to 583785168. Estimated roofs, cladding, glazing, masts, planting and grades.'});
clearLandmarkTrees({name,x,z,ry},[
  [-65.4,6.14,21.131,'제1전시실 하역구'],[-36.67,19.23,23.456,'제1전시실'],
  [10.2,-22.56,22.986,'제2전시실'],[2.103,-38.391,11.856,'제2전시실 하역구'],
  [58.98,17.307,24.013,'제3전시실'],[80.112,-2.39,17.174,'제3전시실 하역구'],
  [10.31,21.369,20.714,'전시장 입구'],[-84.92,-36.43,21.119,'컨벤션홀'],
  [-106.14,-16.782,15.463,'컨벤션센터 입구'],
]);
