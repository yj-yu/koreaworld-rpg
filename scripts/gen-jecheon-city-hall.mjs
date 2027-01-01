// Jecheon City Hall. OpenStreetMap contributors (ODbL), way 469363125.
// +u is east, +v is south towards the car park. The roof garden,
// window spacing, stair cores, heights and colours are estimates.
import {BUCKET,addBlob,addBox,addStrut,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,lathe,outward,prism,rect,rib,wallFrame} from './lib/modern-kit.mjs';
import {signText} from './lib/hangul-mesh.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const {sin,cos,PI,round,min,max,hypot,floor,ceil,abs}=Math;
const id='jecheon-city-hall',name='제천시청',ry=0,x=107032,z=48139;
const rng=mulberry32(469363125);
const skin=civicGlass({seed:268213049,rough:.34,metal:.18});
const {b,lit,setPixel,paint,entrance}=skin;
const {grade,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[],far=[];
const deck=1.926,skirt=-9.286,storey=3.851;
const roof=deck+20.771,top=30.87;
const shell=0xe9e4df,cream=0xded6ce,ash=0xbab3ae,stone=0x9e9992;
const bronze=0x813e3b,red=0xb95549,shadow=0x493d41,dark=0x232735;
const trim=0xcbd0cf,metal=0x75888f,silver=0xa9b1b3,rim=0x5c676f;
const sea=0x669693,jade=0x93c1b3,ink=0x213846;
const quad=(p,c)=>b.pushQuad(0,...p,c);
const box=(...a)=>addBox(b,...a);
const bar=(p,q,r,c)=>addStrut(b,p,q,r,c);
const slab=(a,d,v,w,h)=>[[a,h,w],[d,h,w],[d,h,v],[a,h,v]];
const panel=(f,a,d,y,h,t)=>[f.at(d,y,t),f.at(a,y,t),f.at(a,h,t),f.at(d,h,t)];
const south=(a,d,v)=>wallFrame([d,v],[a,v]);
const north=(a,d,v)=>wallFrame([a,v],[d,v]);
const west=(v,w,u)=>wallFrame([u,w],[u,v]);
const east=(v,w,u)=>wallFrame([u,v],[u,w]);
function wall(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:outward(P),h,...(low===undefined?{}:{low})});
}
function mass(P,y,h,c,cap=ash){
  prism(b,P,y,h,c,{bottom:y>skirt,roofHex:cap});
  wall(P,h,y===skirt?undefined:y);
}
function skyline(a,d,v,w,y,h,c){
  far.push(farBox((a+d)/2,(v+w)/2,d-a,w-v,y,h-y,c,ry));
}

// Red aluminium around the dark ribbon windows and pale, jointed tile.
// Rollers sit at different heights even within one strip. The reflected
// line of the hill falls across the upper glass and the opening lights.
const leaves=[0,1].map(i=>entrance({left:8+i*138,top:38,leaves:4,slot:i,glow:.88}));
for(let j=0;j<108;j++)for(let i=0;i<504;i++){
  const v=i%24===0?-22:i%24===1?5:j%27===0?-21:j%27===1?6:0;
  const n=v+sin(floor(i/24)*.63+floor(j/27)*4.37)*2.8+2.4*(rng()-.5);
  setPixel(i+4,j+82,[232+n,228+n,224+n],[0,0,0]);
}
for(let j=0;j<9;j++)for(let i=0;i<16;i++){
  const on=rng()<.284,shade=rng(),blind=shade<.47?0:round((shade-.44)*41);
  const warmth=rng()<.52?[157,147,126]:[177,147,102];
  for(let v=0;v<32;v++)for(let u=0;u<32;u++){
    const sill=v<2||v>29,frame=u<2||u>29||sill||u===15||v===19;
    const glint=10*cos((i*33+u)*.036+j*.51);
    const line=11.8+glint*.45+1.6*sin(.095*(u+i*32)+j);
    const tone=v<line?18-v*.5:-4+glint*.67;
    const rgb=frame?[125,57,55]:v<blind?[92+3*(v%2),95+3*(v%2),99+4*(v%2)]:
      [32+tone*.79,45+tone,57+tone*1.26];
    const k=frame||!on?0:v<blind ? .24 : v>18 ? .64 : .88;
    setPixel(i*32+u,208+j*32+v,rgb,warmth.map(t=>t*k));
  }
}
function clad(f,y,h,t=.017){
  const n=ceil(f.L/24),m=ceil((h-y)/4.62);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)
    paint(panel(f,i*f.L/n,(i+1)*f.L/n,y+(h-y)*j/m,y+(h-y)*(j+1)/m,t),
      5,5+min(501,max(8,round(f.L/n*20.8))),83,83+min(105,max(5,round((h-y)/m*23))));
}
function opening(f,a,d,y,h,i,j,t=.049){
  const col=i%16,row=j%9;
  // The two blue bays sample the end of rows 0 and 1. The entrance
  // mats use the gap between the two sets of windows in row 7.
  // The first two samples of row 6 carry the drive colours.
  if(row===8||row<2&&col>=12||row===6&&col<2||row===7&&col>=10&&col<14)
    throw Error('Window overlaps paving texture');
  paint(panel(f,a,d,y,h,t),col*32+1,col*32+30,209+row*32,238+row*32);
}
function reveal(f,a,d,y,h,deep){
  const r=deep ? .21 : .137;
  rib(b,f,a-.114,d+.114,y-.116,y+.009,.021,r+.038,ash);
  rib(b,f,a-.105,d+.105,h-.007,h+.087,.023,r,shell);
  for(const k of [a-.054,d+.054])rib(b,f,k-.053,k+.053,y+.004,h-.003,.019,r-.007,cream);
}

// The top row has separate punched openings. In the three bands below
// it, shutters and opaque infills keep the full width of the ribbon.
function ribbon(f,y,h,n,j,near=false){
  const a=.19,p=(f.L-2*a)/n;
  reveal(f,a,f.L-a,y,h,near);
  for(let i=0;i<n;i++){
    const u=a+i*p;
    opening(f,u,u+p,y,h,i+j*3,j);
    if(i&&i%4===2)
      rib(b,f,u-.173,u+.174,y+.012,h-.012,.053,.088,stone);
    else if(i&&near)
      rib(b,f,u-.048,u+.048,y+.024,h-.026,.052,.114,red);
  }
}
function holes(f,y,h,n,j,ratio=.54){
  for(let i=0;i<n;i++){
    const p=f.L/n,m=(i+.5)*p,r=p*ratio/2;
    opening(f,m-r,m+r,y,h,i+2*j,j);
    reveal(f,m-r,m+r,y,h,false);
  }
}
const L=-32.537,R=39.416,F=6.927,B=-10.925;
const main=3.592,wing=-25.319;
mass(rect(L,R,B,F),skirt,roof,shell,0xa5a69a);
skyline(L,R,B,F,skirt,roof,'#e1ded9');
for(const f of [south(L,R,F),north(L,R,B),west(B,F,L),east(B,F,R)]){
  clad(f,deck-.417,roof-.216);
  rib(b,f,-.046,f.L+.046,roof-.245,roof+.121,-.036,.184,trim);
  rib(b,f,.047,f.L-.047,deck-.456,deck+.299,.024,.114,stone);
}
const level=i=>deck+1.067+i*storey+(i ? .306 : 0);
for(let j=0;j<5;j++){
  const y=level(j),h=y+(j===4?1.835:1.621);
  if(j===4){
    holes(south(-31.624,38.565,F),y,h,24,j,.597);
    holes(north(-31.927,2.462,B),y,h,12,j+1);
    holes(north(11.65,38.66,B),y,h,9,j+1);
  }else{
    const plain=j===1;
    if(j)ribbon(south(-28.669,plain?-3.866:35.947,F),y,h,plain?9:23,j,true);
    if(j<=1)ribbon(south(plain?10.872:12.514,35.947,F),y,h,9,j,true);
    if(j)holes(south(-32.024,-29.149,F),y,h,1,j,.44);
    holes(south(36.471,39.107,F),y,h,1,j,.48);
    if(j){
      ribbon(north(-31.71,3.766,B),y,h,13,j+2);
      ribbon(north(12.976,38.276,B),y,h,9,j+3);
    }else{
      ribbon(north(-14.162,3.814,B),y,h,6,4);
      ribbon(north(14.341,32.092,B),y,h,6,3);
    }
  }
  holes(west(-9.663,-6.728,L),y+.12,h,1,j+2,.418);
  holes(east(-8.421,4.646,R),y,h,3,j+3,.34);
}
for(const [u,v,r,k]of [[-32.794,-1.228,3.472,1],[7.835,-12.493,3.157,-1]]){
  // Slit windows only on the exposed arc of each round stair.
  const n=24,crown=roof+(k>0 ? .878 : 2.193);
  const P=ellipse(u,v,r,r,n);
  lathe(b,u,v,[[r,skirt],[r,crown]],cream,{sides:n});
  flat(b,P,crown,ash);
  wall(P,crown);
  for(let i=0;i<5;i++){
    const y=deck+i*storey+1.588;
    for(const a of (k>0?[9,11]:[16,19])){
      const f=wallFrame(P[a],P[a+1]);
      opening(f,.112,f.L-.112,y,y+1.135,a,i,.079);
      rib(b,f,.089,f.L-.089,y-.058,y+.004,.021,.158,stone);
    }
  }
  lathe(b,u,v,[[r+.019,crown-.321],[r+.088,crown-.057],[r+.076,crown+.063],
    [r-.122,crown+.053]],silver,{sides:n});
  skyline(u-r,u+r,v-r,v+r,skirt,crown,'#d8d2c6');
}

// Low service wing and the glazed lobby, set forward of the main bar.
const A=-39.272,D=-8.762,apron=14.173,head=deck+4.432;
mass(rect(A,D,6.742,apron),skirt,head,cream,0x949e87);
skyline(A,D,6.742,apron,skirt,head,'#d3cec3');
for(const f of [south(A,D,apron),east(F,apron,D),west(6.742,apron,A)]){
  clad(f,deck+.12,head-.054);
  rib(b,f,.015,f.L-.015,deck-.731,deck+.338,.024,.183,stone);
  rib(b,f,-.13,f.L+.13,head-.088,head+.157,-.264,.196,trim);
}
for(const [a,d]of [[A+.257,wing-3.485],[wing+3.383,D-.386]])
  holes(south(a,d,apron),deck+.83,deck+3.165,4,7,.448);
holes(west(7.216,13.672,A),deck+1.134,deck+3.062,3,7,.433);
const left=-5.781,right=12.323,face=11.817;
mass(rect(left,right,F-.118,face),skirt,head+.214,cream);
skyline(left,right,F,face,skirt,head+.214,'#dbd4cb');
for(const f of [west(F,face,left),east(F,face,right),south(left,right,face)])
  clad(f,deck-.281,head+.127);
for(const [a,d]of [[left+.231,main-5.712],[main+5.725,right-.175]])
  holes(south(a,d,face),deck+.651,deck+3.517,2,6,.718);
for(const f of [west(F+.283,face-.117,left),east(F+.216,face-.137,right)])
  holes(f,deck+.722,deck+3.354,2,4,.648);

// A wide flat canopy at the centre. The smaller door to the west has
// a shallow barrel vault, a narrow gutter and its own light fittings.
function gate(m,v,half,slot){
  const f=south(m-half,m+half,v),step=f.L/4,y=deck+.024,h=deck+2.825;
  viewWalls.push([m-half-.14,m+half+.14,v-.107,v+.258,deck+.014,deck+3.945]);
  rib(b,f,-.157,f.L+.157,deck+.021,deck+3.579,.012,.063,dark);
  for(let i=0;i<4;i++){
    const a=i*step,d=a+step,w=i%2?a+.172:d-.172;
    leaves[slot](panel(f,a+.057,d-.057,y,h,.094),i);
    quad(panel(f,a+.062,d-.062,y+.124,y+.194,.143),silver);
    quad(panel(f,a+.056,d-.056,y+1.282,y+1.33,.127),jade);
    lit(panel(f,a+.046,d-.046,h+.149,h+.593,.094),'lobby');
    rib(b,f,w-.029,w+.029,y+.836,y+1.856,.149,.206,trim);
    for(const p of [y+.912,y+1.782])
      rib(b,f,w-.022,w+.022,p-.019,p+.026,.079,.179,metal);
  }
  for(let i=0;i<=4;i++)
    rib(b,f,i*step-.055,i*step+.055,y,h+.651,.042,.167,metal);
  rib(b,f,-.061,f.L+.061,h+.017,h+.12,.038,.184,trim);
  rib(b,f,-.137,f.L+.137,h+.596,h+.731,.046,.231,metal);
  lit(panel(f,.124,f.L-.124,h+.619,h+.684,.241),'warm');
}
gate(main,face,4.178,0);
gate(wing,apron,2.269,1);
const mainNose=19.096,sideNose=19.014,lintel=deck+3.971;
const fittings=[];
function downlight(u,r,a,d,h){
  lit(slab(u-r,u+r,a,d,h).reverse(),'warm');
  fittings.push([u,a,d]);
}
mass(rect(main-5.764,main+5.764,face-.023,mainNose),lintel,lintel+.577,ash,sea);
box(main-5.876,main+5.876,lintel+.127,lintel+.536,mainNose-.08,mainNose+.174,cream);
box(main-5.863,main+5.863,lintel+.539,lintel+.643,mainNose-.021,mainNose+.213,jade);
for(const sign of [-1,1]){
  const u=main+sign*4.979;
  for(const v of [face+.507,mainNose-.825]){
    const r=.318;
    mass(rect(u-r,u+r,v-r,v+r),skirt,lintel+.012,stone);
    box(u-.271,u+.271,deck+.123,lintel-.086,v+.313,v+.377,cream);
    box(u-.361,u+.361,deck-.217,deck+.186,v-.357,v+.36,metal);
    box(u-.398,u+.398,lintel-.199,lintel+.069,v-.393,v+.401,silver);
  }
  for(let i=0;i<5;i++){
    const y=lintel-.018,v=face+1.257+i*1.243;
    downlight(u-sign*1.193,.069,v-.33,v+.33,y);
    if(sign>0)quad(slab(main-.143,main+.143,v-.413,v+.413,y+.007).reverse(),silver);
  }
}
// Fanlights at the back of the canopy. The opaque band sits between
// the glazing and the lower roof. Short blades shade the panes.
{
  const a=main-5.217,d=main+5.217,h=deck+8.328;
  mass(rect(a,d,F-.186,9.133),deck+3.396,h,metal);
  const f=south(a,d,9.133);
  for(let i=0;i<10;i++)
    opening(f,i*f.L/10,(i+1)*f.L/10,deck+4.576,h-.376,i,7,.087);
  for(let k=0;k<4;k++)
    rib(b,f,.781,f.L-.781,h-.68-.661*k,h-.545-.661*k,.049,.32,jade);
  for(const u of [a,d])box(u-.178,u+.185,deck+4.32,h+.113,F-.061,9.572,cream);
  rib(b,f,-.259,f.L+.259,h-.32,h+.182,-.143,.564,shell);
  for(let k=0;k<12;k++)
    box(a+.239+.831*k,a+.307+.831*k,lintel+.594,lintel+.691,face-.079,mainNose-.188,jade);
}
const span=3.654,spring=deck+3.898,rise=.604;
const arc=u=>spring+rise*(1-((u-wing)/span)**2);
for(let i=0;i<16;i++){
  const u=wing+span*(i/8-1),d=u+span/8,y=arc(u),h=arc(d);
  const A=[u,y,sideNose],C=[d,h,sideNose],E=[d,h,apron-.146],G=[u,y,apron-.146];
  quad([A,C,E,G],i%2?sea:jade);
  const low=[A,C,E,G].map(([a,q,v])=>[a,q-.168,v]);
  quad(low.slice().reverse(),0x98bdb2);
  quad([low[0],low[1],C,A],trim);
  if(i%2===0)bar(A,G,.059,silver);
  bar(A,C,.047,trim);
}
wall(rect(wing-span,wing+span,apron,sideNose),spring+rise,spring-.173);
for(const sign of [-1,1]){
  const u=wing+sign*3.361,v=sideNose-.472,r=.227;
  mass(rect(u-r,u+r,v-r,v+r),skirt,spring+.037,cream);
  box(u-.28,u+.28,deck-.147,deck+.234,v-.283,v+.283,stone);
  box(u-.264,u+.264,spring-.26,spring+.081,apron-.053,sideNose-.068,metal,0,{bottom:true});
  downlight(u-sign*.884,.092,apron+.477,v+.116,spring-.217);
}

// Drop the shared forecourt into the bank. Both canopies stand on the
// same level. The drive below them tilts east towards the lower lot.
// Leave a gap beyond the west kerb for the service buildings.
const U=[-39.823,-33.71,-32.961,-21.73,-2.887,10.436,28.284,34.322,41.914];
const V=[-23.428,-15.924,-10.789,6.121,16.636,21.277,30.962,43.625,55.776];
const levels=[
  [-2.526,-2.144,-2.388,-2.462,-2.681,-3.174,-3.451,-4.351,-4.585],
  [-2.118,1.742,1.794,deck,deck,deck,.686,-2.276,-4.261],
  [-2.741,1.976,deck,deck,deck,deck,deck,-.262,-4.785],
  [-2.539,deck,deck,deck,deck,deck,deck,-.217,-4.793],
  [-1.66,deck,deck,deck,deck,deck,deck,-.198,-4.41],
  [-1.687,deck,deck,deck,deck,deck,deck,-.447,-4.912],
  [-2.772,.163,1.498,1.498,1.481,1.481,.628,-1.872,-5.796],
  [-3.611,-1.146,-.714,-.696,-.948,-1.211,-2.461,-3.974,-6.871],
  [-4.816,-5.466,-5.848,-6.326,-7.561,-7.918,-8.976,-8.963,-9.177],
];
const paving=0xbdb6ab,drive=0x808387,bank=0x889268;
// Project both banks of lamps onto the paving, including the narrow
// raised joints. The last strip of the atlas holds the two thresholds.
function litCourt(m,door,col,left,right,slot){
  const p=V[3],q=V[5],x=4+125*slot;
  const rgb=c=>[c>>16,c>>8&255,c&255];
  function light(u,v,k){
    let sum=0;
    for(const [a,s,t]of fittings){
      const h=max(s-v,v-t,0);
      sum+=1/(1+.43*(a-u)**2+.51*h*h)**2;
    }
    const fade=max(0,min(1,(u-U[col]-.26)/.76,(U[col+1]-u-.26)/.76,
      (v-door+.733)/1.28,(q-v)/1.84));
    const r=min(137,sum*(slot?109:54))*k*fade;
    return [r,.74*r,.418*r];
  }
  for(let i=0;i<=120;i++)for(let j=0;j<=15;j++){
    const u=left+(right-left)*i/120,v=p+(q-p)*j/15;
    setPixel(x+i,191+j,rgb(paving),light(u,v,1));
    setPixel(x+250+i,191+j,rgb(stone),light(u,v,.82));
  }
  function panel(A,D,C,B,joint=false){
    const a=x+(joint?250:0);
    const column=u=>a+120*(u-left)/(right-left),row=v=>191+15*(v-p)/(q-p);
    paint([D,C,B,A],column(A[0]),column(B[0]),row(A[2]),row(D[2]));
  }
  function joint(a,d,v,w,h){
    panel([a,h,v],[a,h,w],[d,h,w],[d,h,v],true);
  }
  function mat(half){
    const widths=[[.343,1.102,.037,rim],[.386,1.065,.054,metal],[1.269,1.579,.046,0xd5a13e]];
    for(const [index,[a,d,h,c]]of widths.entries()){
      const start=324,y=433+15*slot+5*index;
      for(let i=0;i<=120;i++)for(let j=0;j<=3;j++)
        setPixel(start+i,y+j,rgb(c),light(m-half+2*half*i/120,door+a+(d-a)*j/3,.87));
      const column=u=>start+60*(1+(u-m)/half);
      const mark=(u,b)=>paint(slab(u,b,door+a,door+d,deck+h),column(u),column(b),y,y+3);
      if(index===0)mark(m-half,m+half);
      if(index===1)for(let u=m-half+.126;u<m+half-.142;u+=.309)mark(u,u+.126);
      if(index===2)for(let u=m-half+.078;u<m+half-.317;u+=.331)mark(u,u+.295);
    }
  }
  return {panel,joint,mat};
}
const lobby=litCourt(main,face,4,-5.749,12.32,0);
const westCourt=litCourt(wing,apron,2,-33.691,-8.774,1);
// The lower fork occupies the strip below the last windows. Keep
// the unlit paint and grass on the existing glazing draw.
const laneU=u=>3+505*(u-U[1])/(U[7]-U[1]);
const laneV=v=>466+42*(v-V[6])/(V[7]-V[6]);
const asphalt=mulberry32(469363126);
const guide=21.662,turn=.754;
const stripColour=[[119,125,129],[122,141,83],[202,198,182],[232,184,67],[179,173,149]];
function lowerColour(u,v){
  const x=abs(u-1),edge=22.641-.329*v-.056*v*v,offset=x-edge;
  const [road,grass,kerb,yellow,apron]=stripColour,white=[235,231,219];
  // The two lanes meet below the crossings. Carry the asphalt down
  // the grass bank to the point where it meets the game terrain.
  const t=V[7]-V[6]-v;
  const outer=v<6.025?offset-8.085:x-turn*t-guide;
  if(outer>1.202)return grass;
  if(outer>.676)return kerb;
  if(abs(outer)<.209)return yellow;
  if(v>11.087){
    const tip=x-2.605*t;
    if(tip<7.622)return apron;
    if(tip<8.348)return kerb;
    if(tip>8.926&&tip<9.521)return yellow;
  }
  if(v<11.44&&abs(offset)<.304)return kerb;
  if(offset<0&&v<11.087){
    if(v>10.628||abs(x-8.084)<.173)return kerb;
    if(x>8.084)return v<1.713?[79,101,52]:v<2.119?kerb:[128,144,79];
    // A broad paved apron, with yellow guides inside the dotted edges.
    if(abs(x-7.413)<.156&&v%1.436<.785)return white;
    if(abs(x-5.422)<.167&&v>1.465)return yellow;
    if(v<1.523&&abs(u-main)<2.441)return [188,184,173];
    return apron;
  }
  if(abs(offset-.873)<.168&&v<11.721)return yellow;
  if(offset>1.716&&offset<6.187&&v>8.431&&v<11.903&&floor((offset-1.716)/.681)%2===0)return white;
  if(v<6.416&&v>1.152){
    const h=v-1.152,l=offset-4.101;
    if(abs(l)<.228&&h<4.515||h>3.119&&abs(l)<(5.267-h)*.463)return white;
  }
  return road;
}
// Sample the curved lines more finely than the asphalt grain.
for(let j=0;j<=42;j++)for(let i=0;i<=505;i++){
  const u=U[1]+(U[7]-U[1])*i/505,v=(V[7]-V[6])*j/42;
  const light=3.33*cos(u*.352+v*.788)+2.831*sin(u*1.27+v*1.13)+9.141*(asphalt()-.5);
  const colour=[light,light,light];
  for(const du of [-.034,.034])for(const dv of [-.1,0,.1]){
    const c=lowerColour(u+du,v+dv);
    for(let k=0;k<3;k++)colour[k]+=c[k]/6;
  }
  setPixel(3+i,466+j,colour,[2,2,1]);
}
// The slope breaks on A-C. Map the texture to that same diagonal
// so a line crossing the change in grade stays on the ground.
function lowerLot(A,D,C,B){
  if(!b.pushQuad(BUCKET.WATER,A,D,C,B,0xffffff))throw Error('Empty parking panel');
  for(const [u,,v]of [A,D,C,B])skin.uv.push((laneU(u)+.5)/512,(laneV(v)+.5)/512);
}
// On the last slope the two drives converge. Cut both sides of
// each strip out of the original triangles, carrying their heights
// to every new edge. Thin kerbs stay sharp even when seen head on.
function cut(poly,distance){
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],a=distance(p),d=distance(q);
    if(a<=0)inside.push(p);
    if(a>=0)outside.push(p);
    if(a*d<0){
      const w=a/(a-d),r=p.map((v,k)=>v+w*(q[k]-v));
      inside.push(r);
      outside.push(r);
    }
  }
  return [inside,outside];
}
for(const [k,c]of stripColour.entries()){
  for(let i=0;i<12;i++)for(let j=0;j<16;j++)setPixel(k*12+i,408+j,c,[2,2,1]);
}
function footOfDrive(A,D,C,B){
  for(const tri of [[A,D,C],[A,C,B]])for(const sign of [-1,1]){
    let poly=cut(tri,p=>sign*(1-p[0]))[0];
    // From the outer grass verge in to the tip of the paved apron.
    for(const [slope,width,colour]of [
      [turn,guide+1.202,1],[turn,guide+.676,2],[turn,guide+.209,0],[turn,guide-.209,3],
      [2.605,9.521,0],[2.605,8.926,3],[2.605,8.348,0],[2.605,7.622,2],[0,0,4],
    ]){
      const [rest,piece]=cut(poly,p=>sign*(p[0]-1)+slope*(p[2]-V[7])-width);
      for(let i=2;i<piece.length;i++){
        if(!b.pushTri(BUCKET.WATER,piece[0],piece[i-1],piece[i],0xffffff))throw Error('Empty drive strip');
        for(let t=0;t<3;t++)skin.uv.push((colour*12+6)/512,416/512);
      }
      poly=rest;
      if(poly.length<3)break;
    }
  }
}
// One wide parking space and a striped transfer aisle fill the
// width of two ordinary bays. A white wheel and seat distinguish
// the blue surface even through the tinted glass of a vehicle.
for(let i=0;i<112;i++)for(let j=0;j<56;j++){
  const u=(i+.5)/112,v=(j+.5)/56;
  const x=(u-.337)*4.674,z=(v-.531)*4.962;
  const rim=abs(hypot(x+.163,z-.166)-.588)<.071&&(z>.089||x<-.317);
  const head=hypot(x+.372,z+.864)<.156;
  const seat=abs(x+.332-.146*(z+.539))<.089&&z>-.743&&z<.048||
    abs(z+.311)<.064&&x>-.317&&x<.228||abs(z)<.083&&x>-.342&&x<.552||
    abs(x-.512-.411*z)<.085&&z>-.065&&z<.569||
    abs(z-.554)<.078&&x>.636&&x<1.063;
  const line=u<.025||u>.981||abs(u-.688)<.013||v<.028||v>.971;
  const hatched=u>.688&&((u*4.73+v*5.24)%1)<.202;
  let tone=[37,118,172];
  if(rim||head||seat||line||hatched)tone=[236,235,219];
  setPixel(391+i,212+j,tone.map(q=>q+8*(asphalt()-.5)),[1,2,3]);
}
for(let j=0;j<V.length-1;j++)for(let i=0;i<U.length-1;i++){
  const a=levels[j],d=levels[j+1];
  const c=!i||i===U.length-2||j<2?bank:
    j>=5?drive:i===3&&j<4?0xa29c92:paving;
  const court=i===2?westCourt:i===4?lobby:null;
  let finish=court&&(j===3||j===4)?court.panel:c;
  if(i>0&&i<7&&j>=6)finish=j===6?lowerLot:footOfDrive;
  grade(U[i],U[i+1],V[j],V[j+1],[a[i],a[i+1],d[i+1],d[i]],finish);
}
for(const [a,d,v]of [[-33.691,-8.774,14.245],[-8.616,-5.929,7.122],
  [-5.749,12.32,11.977],[12.375,28.262,7.071]]){
  const joint=a<wing?westCourt.joint:a<main&&d>main?lobby.joint:
    (...rect)=>quad(slab(...rect),stone);
  for(let u=a+.985;u<d-.047;u+=1.528)joint(u,u+.03,v,21.24,deck+.016);
  for(let w=v+.947;w<21.16;w+=1.081)joint(a,d,w,w+.037,deck+.024);
}
lobby.mat(4.124);
westCourt.mat(2.248);
for(const m of [main,wing]){
  const h=levels[6][m===main?4:3]+.029;
  for(let k=-3;k<=3;k++){
    const a=m+k*.754-.243,d=a+.487;
    quad([[a,h,V[6]-.126],[d,h,V[6]-.126],[d,deck+.035,V[5]],[a,deck+.035,V[5]]],cream);
  }
}

// From the ridge, the low screen over the first floor and the pitched
// array along the south parapet are visible against the planted roof.
function crown(a,d,v,w,y,h){
  for(const f of [north(a,d,v),south(a,d,w),west(v,w,a),east(v,w,d)])
    rib(b,f,.041,f.L-.038,y-.061,y+h,-.26,-.036,cream);
}
crown(L,R,B,F,roof,.717);
crown(A+.21,D-.21,F+.036,apron-.211,head,.38);
{
  const f=south(A+1.224,D-1.058,apron-.518);
  for(let i=0;i<24;i++){
    const a=i*f.L/24,d=(i+1)*f.L/24,h=head+.347;
    quad([[D-1.058-d,h,apron-.527],[D-1.058-a,h,apron-.527],
      [D-1.058-a,h+.622,apron-3.416],[D-1.058-d,h+.622,apron-3.416]],i%3?0x536e7a:0x587b87);
    bar(f.at(a,h,.009),f.at(a,h+.627,-2.898),.036,trim);
    if(i%4===1)bar(f.at(a,head,-2.89),f.at(a,h+.622,-2.89),.057,metal);
  }
}
const roofFront=5.998,roofBack=2.207;
for(let k=0;k<31;k++){
  const a=-28.717+k*1.379,d=a+1.314,h=roof+1.137;
  const A=[a,h,roofFront],C=[d,h,roofFront];
  const E=[d,h+1.474,roofBack],G=[a,h+1.474,roofBack];
  quad([A,C,E,G],k%5===0?0x334d66:0x365671);
  quad([G,E,C,A].map(([u,y,v])=>[u,y-.081,v]),rim);
  for(const v of [.25,.5,.75]){
    const at=u=>[u,h+v*1.474+.017,roofFront+(roofBack-roofFront)*v];
    bar(at(a),at(d),.018,metal);
  }
  bar(A,G,.042,silver);
  if(k%3===0){
    bar([a,roof+.042,roofBack],G,.086,silver);
    bar([a,roof+.087,roofFront],A,.061,metal);
    bar(A,[a,roof+.284,roofBack],.044,metal);
  }
}
for(const v of [roofFront,roofBack]){
  const y=roof+(v===roofFront?1.115:2.586);
  box(-28.771,14.044,y-.112,y+.036,v-.067,v+.089,trim);
}
mass(rect(-7.831,10.82,-8.647,1.132),roof-.093,roof+2.743,cream,stone);
mass(rect(11.294,14.399,-6.561,-.287),roof-.175,roof+1.652,stone,silver);
skyline(-7.831,10.82,-8.647,1.132,roof,roof+2.743,'#d6cfc7');
for(let i=0;i<9;i++)
  box(-6.712,8.731,roof+.552+i*.185,roof+.631+i*.185,-8.731,-8.628,metal);
{
  const u=6.723,v=-3.025,n=24;
  lathe(b,u,v,[[2.149,roof+2.669],[2.176,roof+4.178],[2.055,roof+4.37]],cream,{sides:n});
  flat(b,ellipse(u,v,2.051,2.051,n),roof+4.362,trim);
  const ant=-1.644,loc=-4.773;
  skyline(ant-.246,ant+.246,loc-.237,loc+.237,roof+2.701,top,'#828a91');
  const leg=(i,y)=>[ant+(.825-.091*y)*cos(2*PI*i/3),roof+2.721+y,loc+(.825-.091*y)*sin(2*PI*i/3)];
  for(let i=0;i<3;i++){
    bar(leg(i,0),leg(i,4.183),.064,metal);
    for(let j=0;j<6;j++){
      bar(leg(i,j*.694),leg(i+1,j*.694),.038,silver);
      bar(leg(i,j*.694),leg(i+1,(j+1)*.694),.033,metal);
    }
  }
  lathe(b,ant,loc,[[.197,roof+6.383],[.21,roof+7.512],[.092,top]],metal,{sides:9});
  lit(panel(south(ant-.108,ant+.111,loc+.189),.01,.205,roof+7.856,top-.033,0),'red');
  for(const k of [-1,1]){
    const u=ant+k*.74,y=roof+6.194;
    box(u-.195,u+.209,y-.629,y+.659,loc-.142,loc+.218,trim);
  }
}
// Stone broadens around a round planter between the green walls. Each
// wall has its own relief. Both use the spare strip beside the doors.
const garden=mulberry32(27218521);
function crownLeaf(u,v,y,a,d,r,c){
  addBlob(b,{x:u,z:v,y,rx:a,ry:r,rz:d,hex:c,seed:floor(rng()*99999),jit:.165,sub:0});
}
{
  const y=roof+.159,centre=26.639,row=-.762;
  const leaves=[[58,91,49],[105,142,58],[165,174,64],[185,70,50],[120,48,42]];
  // Warm leaves appear in drifts, interspersed with smaller sprays of
  // yellow. The darker pockets below them keep the lower stems visible.
  for(let j=0;j<=40;j++)for(let i=0;i<=140;i++){
    const v=j+4.3*sin(i*.116)+2.1*cos(i*.483);
    const tone=sin(i*.209+v*.057)+.341*sin(v*.253-i*.341)+garden()*.636;
    const k=abs(v-14)<6&&tone>.24?tone>.91?3:4:
      v<26&&tone>.717?2:v<33&&tone>-.121?1:0;
    const gain=.657+.527*garden()+.138*cos(i*1.15+j*.77);
    setPixel(268+i,36+j,leaves[k].map(c=>c*gain),[0,0,0]);
  }
  // Match stones along repeat edges by measuring between joints on a
  // periodic grid. Each patch spans four bays of the curved path.
  const seeds=Array.from({length:176},(_,i)=>[
    (i%16+.12+.76*garden())*5.75,(floor(i/16)+.15+.7*garden())*4,garden()*23]);
  for(let j=0;j<=44;j++)for(let i=0;i<=92;i++){
    let first=Infinity,next=Infinity,hue;
    for(const [sx,sy,c]of seeds){
      const a=abs(sx-i),d=abs(sy-j),r=hypot(min(a,92-a),min(d,44-d));
      if(r<first){next=first;first=r;hue=c;}
      else next=min(next,r);
    }
    const light=hue-53*max(0,1-(next-first)*1.85);
    setPixel(415+i,34+j,[183+light,180+light,169+light],[0,0,0]);
  }
  quad(slab(15.187,38.221,-9.742,5.885,y),bank);
  for(const [a,d,v,w]of [[15.364,18.116,-9.637,5.356],[35.161,37.611,-9.29,4.636]]){
    box(a,d,y-.115,y+.086,v,w,cream);
    for(let k=a+.426;k<d-.103;k+=.841)
      quad(slab(k,k+.017,v,w,y+.106),ash);
  }
  const height=y+.086;
  const half=u=>1.223+1.063*max(0,cos(min(PI,abs(u-centre)*.574)))**2;
  for(let i=0;i<16;i++){
    const a=18.116+(35.161-18.116)*i/16,d=18.116+(35.161-18.116)*(i+1)/16;
    const A=[a,height,row+half(a)],C=[d,height,row+half(d)];
    const E=[d,height,row-half(d)],G=[a,height,row-half(a)];
    const left=415+23*(i%4);
    paint([A,C,E,G],left,left+23,34,78);
    for(const [p,q]of [[A,C],[E,G]])
      quad([[p[0],y-.033,p[2]],[q[0],y-.033,q[2]],q,p],ash);
  }
  lathe(b,centre,row,[[1.038,y+.023],[1.038,y+.337],[.924,y+.337],[.924,y+.238]],
    [stone,cream,ash],{sides:20});
  flat(b,ellipse(centre,row,.934,.934,20),y+.248,0x604e38);
  // The narrow evergreen rises above the parapet but below the mast.
  bar([centre,y+.215,row],[centre,y+1.35,row],.105,0x65503d);
  // Overlapping upright sprays break up the silhouette from the square.
  const foliage=[0x2f522d,0x486932,0x375e29,0x547630];
  const sprout=(u,v,h,a,r,d,c,seed)=>
    addBlob(b,{x:u,z:v,y:y+h,rx:a,ry:r,rz:d,hex:c,seed,jit:.235,sub:0});
  const tiers=[[.24,.57],[.562,.733],[.61,1.158],[.549,1.796],[.456,2.453],
    [.363,3.078],[.228,3.662],[.068,4.114]];
  let last;
  for(const [r,h]of tiers){
    const tip=h===4.114;
    const ring=Array.from({length:9},(_,i)=>{
      const t=i*2*PI/9,k=tip?r:r*(.827+.358*garden());
      return [centre+k*cos(t),y+h+(tip?0:.23*(garden()-.5)),row+k*sin(t)];
    });
    if(last)for(let i=0;i<9;i++){
      const j=(i+1)%9;
      quad([last[j],last[i],ring[i],ring[j]],foliage[floor(garden()*4)]);
    }
    last=ring;
  }
  flat(b,ellipse(centre,row,.068,.068,9),y+4.114,0x64813a);
  for(let i=0;i<23;i++){
    const t=i*2.4,h=.983+i*.116,r=.555-.141*(h-1);
    sprout(centre+r*cos(t),row+r*sin(t),h,.157,.323+garden()*.19,.161,
      foliage[i%4],3580+i);
  }
  for(let i=0;i<12;i++){
    const t=i*PI/6,r=.637+.027*cos(i*3.18);
    sprout(centre+r*cos(t),row+r*sin(t),.393,.285,.148+garden()*.081,.269,
      [0xaa3835,0x718739,0xc48332,0xb33444][i%4],2741+i);
  }
  for(let i=0;i<12;i++){
    const a=18.558+i*1.29;
    box(a,a+1.216,y-.028,y+.23,2.874,5.556,0x9b6d54);
    for(let j=1;j<5;j++)
      quad(slab(a+.243*j-.011,a+.243*j+.011,2.875,5.555,y+.241),0x754834);
    if(i%3===2){
      for(const v of [3.742,4.941])
        box(a-.192,a+.316,y+.174,y+.573,v-.071,v+.071,rim);
      box(a-.272,a+.372,y+.511,y+.641,3.576,5.104,0x845942);
    }
  }
  // Fold each pair of leaves over a ridge pointing out of the trellis.
  function spray(u,v,h,sign,colors){
    const phase=rng()*PI;
    const z=v+sign*.198;
    for(let j=0;j<9;j++){
      const t=phase+j*2.4,r=.174+.272*garden();
      const dx=cos(t),dy=sin(t),w=.061+garden()*.052;
      const point=(a,d,b)=>[u+dx*a-dy*d*sign,h+dy*a+sign*dx*d,z+sign*b];
      const base=point(.01,0,-.068),tip=point(r,0,.193+garden()*.104);
      const light=colors[(j+1)%3],dark=colors[j%3];
      b.pushTri(0,base,tip,point(r*.511,w,.209),light);
      b.pushTri(0,base,point(r*.511,-w,.265),tip,dark);
    }
  }
  for(const v of [-8.946,2.252]){
    const a=v>0?18.694:18.456,d=34.928;
    box(a,d,y-.118,y+1.867,v-.114,v+.121,rim);
    for(const h of [.087,1.841])box(a-.05,d+.05,y+h,y+h+.105,v-.332,v+.332,0x394b49);
    for(const u of [a,d])box(u-.043,u+.043,y+.148,y+1.875,v-.327,v+.327,0x40534d);
    for(const f of [south(a,d,v),north(a,d,v)]){
      const at=(i,j)=>f.at(f.L*i/20,y+.165+.565*j,
        .234+.054*sin(i*2.38+j*1.84)+.026*cos(i*5.51-j));
      for(let i=0;i<20;i++)for(let j=0;j<3;j++){
        const x=268+14*(9-i%10),z=36+13*(2-j);
        paint([at(i+1,j),at(i,j),at(i,j+1),at(i+1,j+1)],x,x+14,z,z+13);
      }
    }
    for(let i=0;i<20;i++){
      const u=a+.423+i*.812,sign=i%3?1:-1;
      const green=[0x597934,0x7f9b42,0x395f28],warm=[0x953b36,0xb55639,0xc88d3a];
      spray(u,v,y+.541+.522*rng(),sign,green);
      if(i%4)spray(u+.061,v,y+1.279+.273*rng(),-sign,i%5<2?green:warm);
    }
  }
  for(let i=0;i<7;i++){
    const u=19.732+i*2.243,v=-4.626+sin(i*1.526)*.598;
    const h=1.926+.338*cos(i*1.729);
    bar([u,y,v],[u-.214,y+h,v+.218],.098,0x70543b);
    for(const k of [-1,1])bar([u+k*.614,y-.043,v+.22],[u-.132,y+.982,v+.095],.047,0xb18d5b);
    crownLeaf(u-.142,v+.116,y+h,.912,.794,.836,i%2?0x718d3e:0x5d793b);
    sprout(u+.375,v-.147,h+.19,.628,.62,.567,i%2?0x658443:0x7c923f,2521+i);
    const f=south(u+.188,u+.674,v+.706);
    box(u+.411,u+.449,y-.015,y+.562,v+.635,v+.687,rim);
    rib(b,f,0,f.L,y+.432,y+.607,-.062,.012,ink);
    quad(panel(f,.036,f.L-.036,y+.542,y+.569,.024),cream);
  }
}

// The pines are trained over the low beds. The trunk leans, then
// splits below each fan of branches. Leave a through path between
// the beds, both entrance canopies and the two crossings.
function pine(u,v,a,d,scale,base=deck){
  const P=rect(u-a,u+a,v-d,v+d),y=base+.532;
  prism(b,P,base-.327,y,ash,{roofHex:0x665441});
  wall(P,y+.338);
  const f=south(u-a,u+a,v+d);
  rib(b,f,.018,f.L-.018,base+.091,y-.071,.016,.059,cream);
  for(let i=0;i<9;i++){
    const x=u+a*(i-4)*.212,w=v+(rng()-.5)*d;
    crownLeaf(x,w,y+.148,a*.239,d*.873,.184,i%3===2?0x5b712f:0x778135);
  }
  if(!scale)return;
  const pos=(x,h,z)=>[u+x*scale,y+h*scale,v+z*scale];
  const bend=.218*(rng()<.5?-1:1);
  bar(pos(0,-.042,0),pos(bend,1.53,.021),.157*scale,0x544134);
  bar(pos(bend,1.51,.021),pos(-bend,3.731,-.075),.092*scale,0x5e4638);
  for(let i=0;i<6;i++){
    const t=i*2.419+u,r=(5-i)*.207+.125;
    const x=r*cos(t),z=r*sin(t),h=2.817+.338*i;
    bar(pos(bend*(1-i*.334),1.73+i*.318,.016),pos(x,h,z),.063*scale,0x5a4538);
    crownLeaf(u+x*scale,v+z*scale,y+h*scale,1.073*scale,.852*scale,.378*scale,
      i%2?0x395f35:0x416c38);
    crownLeaf(u+(x+.171)*scale,v+(z-.117)*scale,y+(h+.224)*scale,
      .814*scale,.706*scale,.332*scale,i%2?0x4d783a:0x537c42);
  }
}
for(const [a,d]of [[-31.477,.616],[-13.676,1.059]])pine(a,16.484,d,.666,.93);
pine(-3.558,13.615,.709,.945,0);
pine(10.991,13.567,.634,1.064,0);
for(const [a,r]of [[17.617,1.178],[21.738,1.539],[25.276,.723]])
  pine(a,10.787,r,.364,1.026+(a-22)*.032);
// Retaining beds at the lip of the lower car park. Each plinth steps
// down with the crossfall. The west and east entries remain visible
// between the crowns as a visitor crosses the drive.
pine(-19.76,32.271,.579,.501,1.088,1.271);
pine(13.914,32.271,.502,.445,1.154,1.121);
pine(21.748,32.271,1.229,.587,1.213,.695);

// Keep both sets of lettering on the same material as the glass.
const lettering={pushQuad(_bucket,A,B,C,D){lit([A,B,C,D],'white');return true;}};
for(const [m,v,s]of [[main,mainNose+.181,0],[wing,sideNose+.018,1]]){
  const width=s?1.253:2.161,y=s?spring:lintel+.344;
  box(m-width,m+width,y-.246,y+.245,v-.062,v+.031,ink,0,{bottom:true});
  signText(lettering,(u,Y,t)=>[u,Y,v+t],s?'민원실':'제천시청',m,y-.166,.332,
    {w:.111,d:.047,gap:.28});
}
for(const [u,v]of [[-29.447,15.769],[-19.672,15.834],[-9.981,15.917],
    [-4.114,18.549],[11.129,18.566],[14.986,10.782],[24.692,10.78]]){
  const P=ellipse(u,v,.131,.131,8);
  lathe(b,u,v,[[.138,deck-.032],[.118,deck+.793],[.156,deck+.841],[.152,deck+.894]],rim,{sides:8});
  flat(b,ellipse(u,v,.152,.152,8),deck+.894,metal);
  for(let i=0;i<8;i++){
    const f=wallFrame(P[i],P[(i+1)%8]);
    lit(panel(f,.008,f.L-.008,deck+.597,deck+.788,.013),'warm');
  }
  wall(P,deck+.894);
}
// Project the painted bays onto the same two triangles as the drive.
// A flat marking would disappear at one end of the row.
function onDrive(u,v,offset=.057){
  const i=U.findIndex(t=>t>=u)-1,j=5;
  const s=(u-U[i])/(U[i+1]-U[i]),t=(v-V[j])/(V[j+1]-V[j]);
  const p=levels[j+1][i]-deck,q=levels[j+1][i+1]-deck;
  return [u,deck+q*min(s,t)+p*max(0,t-s)+offset,v];
}
for(const [u,n]of [[-20.616,7],[9.324,7]]){
  const w=2.426,access=u<0?0:n-2;
  const a=u+access*w+.106,d=a+2*w-.212;
  for(let j=0;j<10;j++){
    const v=24.68+j*.492,w=v+.492;
    paint([onDrive(a,w,.027),onDrive(d,w,.027),onDrive(d,v,.027),onDrive(a,v,.027)],
      391,502,212+5.5*j,212+5.5*(j+1));
  }
  for(let i=0;i<=n;i++){
    if(i===access+1)continue;
    const a=u+w*i,d=a+.095;
    for(let j=0;j<6;j++){
      const v=24.561+j*.854;
      quad([onDrive(a,v+.854),onDrive(d,v+.854),onDrive(d,v),onDrive(a,v)],shell);
    }
    if(i===access)quad([onDrive(d,24.65),onDrive(a+w*2,24.65),
      onDrive(a+w*2,24.561),onDrive(d,24.561)],shell);
    else if(i<n)quad([onDrive(d,24.65),onDrive(a+w,24.65),
      onDrive(a+w,24.561),onDrive(d,24.561)],shell);
  }
}

// Keep the garage immediately to the east and the outbuildings on
// the far side of the west drive. The hill behind the stairs stays.
const plan=project([[-40.093,-23.696],[42.083,-23.696],
  [42.083,56.387],[-40.093,56.387]]);
await writeOffice({id,name,title:'Jecheon City Hall',gu:'충북 제천시',
  x,z,ry,top,deck,dem:267.17,plan,coll,plat,viewColl,viewWalls,far,
  walls:far.map(()=>0),radius:73,treeRadius:17.468,treeOffset:[3.77,1.613],
  excludeYards:true,preserveYardRows:true,
  ...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Jecheon City Hall. Generated by scripts/gen-jecheon-city-hall.mjs. OpenStreetMap contributors (ODbL), way 469363125. Heights, glazing, roof garden and entrance details are estimates. See audit/regional-landmarks/jecheon-city-hall.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-26.633,1.963,17.358,'서관'],[-10.261,-1.627,15.481,'본관 서쪽'],
  [18.232,-.924,15.643,'본관 동쪽'],[31.612,-2.294,13.453,'동관'],
  [-26.282,20.784,14.585,'민원실'],[-10.914,18.624,13.33,'서측 보행로'],
  [4.699,20.821,14.769,'중앙 현관'],[22.733,17.692,14.482,'동측 진입로'],
]);
