// Wonju Gymnasium. OpenStreetMap contributors, way 639559446 (ODbL).
// The public operator's views place the folded glass porch at the
// square. The car park has a second, raised entrance over a ground
// floor arcade. The openings, heights, materials and grades are estimates.
import assert from 'node:assert/strict';
import {addBlob,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,prism,rect,rib,wallFrame,outward,inset} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {conventionKit} from './lib/convention-kit.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';

const {sin,cos,PI,abs,floor,hypot,min,max,round}=Math;
const id='wonju-gymnasium',name='원주종합체육관';
const x=85065,z=25241,ry=.664,deck=.376,skirt=-6.247;
const skin=civicGlass({seed:639559446,base:[23,82,107],rough:.267,metal:.231,occupancy:.334});
const {b,lit,entrance,paint,setPixel}=skin;
const {coll,viewColl,far,wall,block,distant,box,bar,quad,panel,up,front,
  left,right,lampText,doorBanks}=conventionKit(skin,ry,skirt);
const {grade,plane,plat,project}=civicGrade(b,ry);
const silver=0xb4c1c6,iron=0x384453,rim=0x697784,pearl=0xe8e5d9;
const shadow=0x28333a,sand=0xd5cdbd,ash=0xbab8ad,concrete=0xb3ada2;
const slate=0x505963,zinc=0x90a2ad,lake=0x58768e,mint=0x9cc2ca;
const stone=0xaaa59b,paving=0xc2beb5;
const random=mulberry32(4460559);
const N=64,turn=2*PI/N,radius=46.357;
const polar=(i,r=radius)=>[r*sin(i*turn),r*cos(i*turn)];
const dot=(i,r,h)=>{const [u,v]=polar(i,r);return [u,h,v];};
const roundPlan=(r=radius)=>Array.from({length:N},(_,i)=>polar(i,r));
const facade=(i,r=radius)=>wallFrame(polar(i+1,r),polar(i,r));
const lobby=radius*cos(2*turn),span=radius*sin(2*turn);
const side=radius*cos(4*turn),bay=radius*sin(4*turn);
const cornice=18.471,cap=25.403;
const upper=deck+28*.16;
const pane=(f,a,d,y,h,t,c)=>quad(panel(f,a,d,y,h,t),c);

// Main chord from -2 to +2. The wider chord from -20 to -12
// leaves room for a terrace in front of the car park doors.
const plan=outward(Array.from({length:N},(_,i)=>i-24)
  .filter(i=>abs(i)>=2&&abs(i+16)>=4).map(i=>polar(i)));
prism(b,plan,skirt,cornice-.28,concrete,{roofHex:slate});
wall(plan,cornice-.28);
wall(roundPlan(radius+.185),cornice,deck+8.108);
wall(roundPlan(43.527),21.386,cornice-.035);

// Radial standing seams meet a low circular cap. Separate bands at the
// crown, skirt and gutter give the roof depth from a street or the air.
function course(u,y,v,h,tint,under=false){
  for(let i=0;i<N;i++){
    const c=Array.isArray(tint)?tint[i%tint.length]:tint;
    const P=[dot(i,u,y),dot(i+1,u,y),dot(i+1,v,h),dot(i,v,h)];
    quad(under?P.reverse():P,c);
  }
}
function roof(){
  const ribs=[0xb9c1c5,0xb6bdbd,0xb4bcbd,0xb3b9ba,0xb5bcc0];
  const blue=[0x6185a0,0x60829f,0x60849f,0x6384a0];
  course(radius+.205,cornice-.407,radius+.205,cornice,rim);
  course(radius+.237,cornice,radius+.237,cornice+.091,silver);
  course(radius+.237,cornice+.091,42.944,cornice+.147,ash);
  course(43.122,cornice+.157,43.122,19.036,iron);
  course(43.187,19.03,42.806,21.491,blue);
  course(42.891,21.49,42.87,21.693,silver);
  course(42.87,21.693,42.57,21.691,slate);
  course(42.59,21.627,24.052,23.895,ribs);
  course(24.052,23.895,7.338,24.662,ribs.slice().reverse());
  for(let i=0;i<N;i++){
    const above=dot(i,24.052,23.923);
    bar(dot(i,42.523,21.662),above,.061,silver);
    bar(above,dot(i,7.368,24.699),.048,silver);
  }
  course(7.447,24.641,7.447,24.99,rim);
  course(7.493,24.99,6.913,25.265,silver);
  course(6.913,25.265,3.961,cap,ribs);
  flat(b,roundPlan(3.961),cap,0xc3c9c9);
  // Keep the white fascia above the recessed doors on the full arc.
  const under=deck+8.235;
  flat(b,roundPlan(radius+.191),under,ash,{up:false});
  for(let i=0;i<N;i++){
    const f=facade(i,radius+.134),w=f.L/3;
    for(let j=0;j<3;j++){
      const a=j*w,d=a+w;
      const c=[0xddd9c9,0xe0ddd2,0xdddacf,0xe1ddcf][(i*3+j)%4];
      pane(f,a,d,under,cornice-.382,0,c);
      rib(b,f,a+.001,a+.046,under,cornice-.394,.003,.056,0xaaa89f,{ends:false,under:false});
    }
    pane(f,0,f.L,under,under+.143,.061,rim);
    if(i%4===0){
      const u=f.L*.5;
      rib(b,f,u-.206,u+.206,cornice-.651,cornice-.39,.006,.099,zinc);
    }
  }
}
roof();

// The fascia facing the parking area has a recessed course below
// the eaves. The two reveals end at the tall strips over the gallery.
function westCrown(){
  for(let i=-22;i< -14;i++){
    const f=facade(i,radius+.208),a=15.172,h=15.94;
    const end=i===-15?2.219:f.L;
    const bands=[0xccc9bc,0xd0cebe,0xcfcbbb];
    for(let j=0;j<3;j++){
      const u=j*end/3,v=(j+1)*end/3;
      pane(f,u,v,a,h,.039,bands[(j+i+24)%3]);
      pane(f,u,u+.026,a,h,.05,0x928f86);
    }
    rib(b,f,0,end,a-.143,a+.022,.008,.112,sand,{ends:false});
    rib(b,f,0,end,h-.065,h+.069,.012,.116,ash,{ends:false});
    if(i===-19){
      rib(b,f,1.179,3.35,a-.278,h+.236,.087,.165,iron);
      for(let j=0;j<7;j++){
        const y=a-.162+j*.153;
        rib(b,f,1.271,3.253,y,y+.057,.159,.226,rim,{ends:false});
      }
    }
    if(i===-22||i===-19||i===-15){
      const p=i===-22?.32:2.163;
      rib(b,f,p-.145,p+.159,deck+8.264,i===-15?cornice-.483:14.56,.005,.282,concrete);
      pane(f,p-.137,p-.069,deck+8.345,14.521,.288,rim);
    }
    const [x0,z0]=polar(i,radius+.545),[x1,z1]=polar(i+1,radius+.545);
    wall([[x0,z0],[x1,z1],polar(i+1),polar(i)],cornice,deck+8.216);
  }
}
westCrown();

// A wide curtain wall follows the bend into the hall. Leave the
// narrow ribbon on the other side of the drum high above the service
// yard. The reflections, lit concourse and dark partitions share a
// horizontal coordinate, even where the glazing starts at the podium.
function windows(){
  for(let i=0;i<64;i++){
    const inside=(i%9===4||i%11===5)?.31:1;
    const cell=8*i;
    for(let u=0;u<8;u++)for(let j=0;j<124;j++){
      const v=j/123,a=cell+u;
      const trim=u===0||j===0||j===123;
      const blind=j<13+(i%6)*1.44;
      const post=(a+2)%53<4;
      const sky=28*cos(a*.053+v*.87)+15*cos(a*.223)+23*(1-v);
      const view=sky-24*(v>.652+.04*cos(a*.139))-9*post+15*blind;
      const rgb=trim?[36,58,70]:[23+view*.66,83+view,117+view];
      const lamp=(j>=20&&j<26||j>=78&&j<83)&&!post;
      const light=inside*(post?.184:blind?.26:lamp?1.08:j>112?.23:.646+.141*cos(a*.166));
      const tint=i%7<2?[130,171,183]:[208,182,137];
      setPixel(a,50+j,rgb,trim?[1,4,6]:tint.map(c=>c*light));
    }
  }
  for(let i=-24;i<40;i++){
    if(i>=-2&&i<2||i>=-20&&i< -12)continue;
    const f=facade(i),n=f.L,k=(i+N)%N;
    const start=deck+(i>=-10&&i<9?.214:i===-11||i===9?2.549:4.874);
    const left=24*(k%21);
    paint(panel(f,0,n,start,deck+8.181,.033),left,left+23,50,173-round((start-deck)*14));
    for(let j=0;j<3;j++){
      const u=j*n/3;
      rib(b,f,u,u+.073,start-.033,deck+8.213,.01,.126,iron,{ends:false,under:false});
      pane(f,u,u+.067,start,deck+8.195,.132,rim);
    }
    rib(b,f,0,n,start-.135,start+.013,0,.135,zinc,{ends:false});
    if(start<deck+3){
      rib(b,f,0,n,deck+4.327,deck+4.429,0,.148,iron,{ends:false});
      if(start<deck+1)pane(f,0,n,deck+1.47,deck+1.53,.164,mint);
    }else{
      // Cold joints, recessed lintels and low ventilation louvres.
      pane(f,.013,n-.013,skirt+.31,start-.161,.014,i%3?ash:concrete);
      pane(f,.022,.064,skirt+.39,start-.145,.021,0x918f87);
      if(k%5===1){
        const c=n*.5;
        pane(f,c-1.26,c+1.26,start-1.334,start-.412,.033,shadow);
        for(let f1=0;f1<9;f1++){
          const y=start-1.304+f1*.096;
          pane(f,c-1.217,c+1.217,y,y+.028,.052,slate);
        }
      }
    }
  }
}
windows();

const doors=Array.from({length:8},(_,i)=>entrance({left:7+126*(i%4),top:224+floor(i/4)*46,
  leaves:4,slot:i,glow:[.87,.994,.91,.802,.865,.755,.78,.66][i]}));
const bank=doorBanks(doors,{iron,rim,pearl,silver});
function entranceHall(){
  const f=front(-span,span,lobby);
  const mid=f.L/2;
  paint(panel(f,0,f.L,deck+.038,deck+8.202,.015),7,116,50,173);
  for(const u of [-7.74,-6.372,-2.293,2.293,6.372,7.74])
    rib(b,f,mid+u-.078,mid+u+.078,deck,deck+6.306,.019,.147,silver);
  for(let i=0;i<3;i++)bank(f,mid+(i-1)*4.474,3.864,deck,i);
  for(const u of [-8.121,8.121]){
    const a=mid+u;
    rib(b,f,a-.432,a+.432,deck+.451,deck+2.561,.026,.172,iron);
    lit(panel(f,a-.351,a+.351,deck+.612,deck+2.394,.184),'frost');
    for(let j=0;j<5;j++){
      const y=deck+2.207-j*.29;
      pane(f,a-.278,a+.207,y-.08,y,.19,slate);
      pane(f,a-.277,a+.086,y-.157,y-.132,.191,iron);
    }
  }
  rib(b,f,mid-7.423,mid+7.423,deck+3.394,deck+5.751,.046,.281,0x285364);
  // Reserve space for the near plane when the short camera arm lifts
  // toward the projecting name and the lights below the porch.
  wall(rect(-7.54,7.54,lobby-.08,lobby+.438),deck+5.985,deck+3.226);
  lampText(name,(u,h,t)=>[u,h,lobby+.283+t],.155,deck+3.875,1.299);
  rib(b,f,0,f.L,deck+5.821,deck+5.953,0,.188,zinc);
}
entranceHall();

// Two ticket windows in the curved wall, with a low counter at one
// end. Align the solid limit with the projecting stone counter.
function ticketOffice(){
  const f=facade(3),m=f.L/2;
  const slot=(s,t)=>{const [u,,v]=f.at(m+s,0,t);return [u,v];};
  wall([slot(-2.176,.04),slot(2.176,.04),slot(2.176,.812),slot(-2.176,.812)],deck+3.659);
  rib(b,f,m-2.16,m+2.16,deck-.021,deck+3.658,.036,.228,iron);
  rib(b,f,m-2.151,m+2.151,deck+2.66,deck+3.571,.219,.399,0x285364);
  lampText('매표소',(s,h,t)=>f.at(m-s,h,t+.404),0,deck+2.855,.528);
  for(const i of [-1,1]){
    const a=m+i*1.053,y=deck+(i>0?.843:1.003);
    paint(panel(f,a-.916,a+.916,y+.025,deck+2.463,.257),198,228,79,145);
    rib(b,f,a-.981,a+.981,y-.113,y,.182,.818,silver);
    rib(b,f,a-.926,a+.926,deck-.017,y-.143,.212,.31,zinc);
    pane(f,a-.368,a+.368,y+.022,y+.154,.268,shadow);
    pane(f,a-.421,a+.421,y+.15,y+.202,.275,rim);
    for(let j=-2;j<=2;j++){
      const h=deck+1.541+.034*j;
      pane(f,a-.146,a+.146,h,h+.019,.285,iron);
    }
    lit(panel(f,a-.837,a+.837,deck+2.468,deck+2.517,.267),'warm');
    lit(panel(f,a-.785,a-.634,deck+2.03,deck+2.215,.279),i<0?'sky':'amber');
  }
  for(const a of [m-2.066,m,m+2.066])
    rib(b,f,a-.072,a+.072,deck,deck+2.675,.226,.386,pearl);
}
ticketOffice();

// Two edges of the main porch meet above a column between the
// centre and west banks. Each glass blade projects beyond the soffit.
const lowRoof=deck+6.178,tip=[-2.244,55.247];
const porch=[[-27.38,37.916],tip,[27.38,39.119]];
const posts=[],tips=[];
function porchRoof(){
  const body=outward([[-27.38,34.153],...porch,[27.38,34.153]]);
  prism(b,body,lowRoof,lowRoof+.461,0x95999a,{bottom:true,roofHex:silver});
  wall(body,lowRoof+.48,lowRoof-.147);
  for(let i=0;i<2;i++){
    const f=wallFrame(porch[i+1],porch[i]);
    const n=round(f.L/1.425);
    rib(b,f,0,f.L,lowRoof-.104,lowRoof+.122,-.232,.034,pearl);
    rib(b,f,0,f.L,lowRoof+.36,lowRoof+.493,-.09,.092,iron);
    const to=(u,t)=>f.at(u,lowRoof+.325+t*.117,t);
    tips.push(to(i?f.L:0,2.173));
    const top=(u,t)=>{const [x,y,z]=to(u,t);return [x,z];};
    wall([top(0,0),top(f.L,0),top(f.L,2.219),top(0,2.219)],lowRoof+.653,lowRoof+.251);
    wall([top(0,-.247),top(f.L,-.247),top(f.L,.116),top(0,.116)],lowRoof+.509,lowRoof-.157);
    for(let j=0;j<n;j++){
      const a=j*f.L/n,d=(j+1)*f.L/n;
      const glass=[to(a,0),to(a,2.173),to(d,2.173),to(d,0)];
      quad(glass.reverse(),j%3?mint:0x9dbfc2);
      bar(to(a,0),to(a,2.206),.072,rim);
      if(j%3!==2){
        const at=u=>f.at(u,lowRoof-.038,-.83);
        const [x,y,z]=at(a);
        const over=hypot(x,z)>46.63||z>lobby+.384;
        if(over){
          lit([f.at(a+.12,y,-.905),f.at(a+.12,y,-.688),
            f.at(d-.12,y,-.688),f.at(d-.12,y,-.905)],'warm');
        }
      }
    }
    bar(to(f.L,0),to(f.L,2.206),.072,rim);
    bar(to(0,2.166),to(f.L,2.166),.068,silver);
    for(const u of i?[13.382,23.248]:[0,10.512,19.834]){
      const [a,z]=porch[i+1],dx=porch[i][0]-a,dz=porch[i][1]-z;
      const at=i?f.L-u:u;
      posts.push([a+dx*at/f.L,z+dz*at/f.L-.332]);
    }
  }
  // The two glass runs meet above the corner column. Intersect
  // the outside trims, including the different angles of the wings.
  const [a,d]=tips;
  const m=(tip[1]-porch[0][1])/(tip[0]-porch[0][0]);
  const n=(tip[1]-porch[2][1])/(tip[0]-porch[2][0]);
  const u=(d[2]-a[2]+m*a[0]-n*d[0])/(m-n);
  const apex=[u,d[1],d[2]+n*(u-d[0])];
  const join=[[tip[0],lowRoof+.325,tip[1]],a,apex,d];
  quad(join,mint);
  bar(join[0],apex,.085,rim);
  bar(a,apex,.071,silver);
  bar(d,apex,.071,silver);
  wall(join.map(([u,,v])=>[u,v]),lowRoof+.653,lowRoof+.251);
}
porchRoof();
for(const [u,v] of posts){
  block(u-.242,u+.242,v-.242,v+.242,skirt,deck+.485,concrete,sand);
  const pier=ellipse(u,v,.149,.149,10);
  prism(b,pier,deck+.485,lowRoof+.004,pearl);
  wall(pier,lowRoof);
  box(u-.203,u+.203,lowRoof-.237,lowRoof-.09,v-.208,v+.208,zinc);
  lit(panel(front(u-.129,u+.129,v+.247),0,.258,deck+.213,deck+.331),'warm');
}

// Two rows of doors share the west chord. Keep the slab and the
// parapet above the walking space on the lower level.
const railU=-48.369,footU=-43.517;
const face=left(-bay,bay,-side);
function gallery(){
  const mid=face.L/2;
  pane(face,0,face.L,deck-.143,upper,.014,iron);
  paint(panel(face,0,face.L,upper,deck+8.205,.017),241,448,50,165);
  for(let i=0;i<3;i++){
    const at=mid+11.768*(i-1);
    bank(face,at,4.421,deck,3+i);
    for(const p of [at-2.524,at+2.524]){
      rib(b,face,p-.127,p+.127,deck-.049,upper-.453,.014,.193,sand);
      lit(panel(face,p-.067,p+.067,deck+.391,deck+2.762,.204),'warm');
    }
    rib(b,face,at-2.721,at+2.721,deck+3.264,deck+3.948,.091,.214,0x345566);
    wall(rect(-side-.283,-side+.05,bay-at-2.726,bay-at+2.726),upper-.4,deck+3.123);
    lampText('입구',(s,h,t)=>face.at(at-s,h,t+.22),0,deck+3.384,.439);
    for(const u of [railU+1.16,-side-1.003]){
      box(u-.186,u+.186,upper-.502,upper-.441,bay-at-1.395,bay-at+1.395,rim);
      lit(up(u-.138,u+.138,bay-at-1.34,bay-at+1.34,upper-.52).reverse(),'warm');
    }
  }
  for(let i=0;i<2;i++)bank(face,mid+(i-.5)*5.39,4.781,upper,6+i,0,upper-.065);
  for(let i=-7;i<=7;i++){
    const c=mid+i*2.267;
    if(abs(i)>=3)rib(b,face,c-.057,c+.057,upper,deck+8.206,.037,.213,rim);
    if(abs(i)%5===0||abs(i)%5===1)continue;
    paint(panel(face,c-.977,c+.977,deck+.51,upper-.649,.063),254,281,52,120);
    pane(face,c-.983,c+.983,deck+1.593,deck+1.689,.091,zinc);
  }
  for(const s of [-1,1]){
    const z=s*(bay-.11);
    block(railU,-side+.149,z-.168,z+.168,skirt,s<0?upper+.985:upper-.012,ash);
    rib(b,face,mid+5.735*s-.172,mid+5.735*s+.171,upper-.029,deck+8.279,.034,.287,pearl);
  }
  // The south parapet ends against the inside of the ascending rail.
  const slab=rect(railU,-side+.148,-bay,bay);
  prism(b,slab,upper-.448,upper,ash,{bottom:true,roofHex:paving});
  // Include the cap of the parapet and the lower drip edge at the
  // street side. The outline of the walkable floor stays on the slab.
  wall(rect(railU-.298,-side+.148,-bay,bay),upper,upper-.6);
  plane(slab,upper);
  // A metal guard continues the stair rail above a low concrete wall.
  block(railU-.121,railU+.158,-bay,bay,upper-.453,upper+.591,concrete,pearl);
  wall(rect(railU-.278,railU+.16,-bay,bay),upper+.673,upper+.577);
  wall(rect(railU-.067,railU+.063,-bay,bay),upper+1.163,upper+.636);
  for(let j=0;j<=26;j++){
    const v=(j/13-1)*bay;
    bar([railU,upper+.634,v],[railU,upper+1.119,v],.03,slate);
    if(j%2===0)box(railU-.059,railU+.059,upper+.647,upper+.741,v-.069,v+.069,rim);
  }
  for(const rise of [.873,1.127]){
    bar([railU,upper+rise,-bay],[railU,upper+rise,bay],rise<1?.026:.049,silver);
  }
  const outer=left(-bay,bay,railU-.129);
  rib(b,outer,0,outer.L,upper+.578,upper+.656,-.052,.142,pearl);
  rib(b,outer,0,outer.L,upper-.502,upper-.433,-.015,.072,slate);
  lampText(name,(u,y,d)=>outer.at(mid-u,y,d+.007),0,upper-.286,.725);
  for(let i=-3;i<=3;i++){
    const v=i*5.792;
    for(const a of [-2.136,2.136]){
      const k=mid-v+a;
      pane(outer,k,k+.024,upper-.427,upper+.573,.007,rim);
    }
    if(abs(i)%2===1)lit(up(railU+.524,railU+2.878,v-.062,v+.062,upper-.477).reverse(),'warm');
  }
  for(const v of [-15.167,-8.371,-4.35,4.35,8.371,15.167]){
    const u=railU+.642;
    block(u-.236,u+.236,v-.233,v+.233,skirt,upper-.421,sand);
    box(u-.273,u+.273,deck-.067,deck+.59,v-.281,v+.281,rim);
    const sign=left(v-.186,v+.186,u-.247);
    lit(panel(sign,.016,.36,deck+1.383,deck+2.169,.019),'sky');
    pane(sign,.046,.33,deck+1.511,deck+1.584,.028,iron);
  }
}
gallery();

// Small lights mark the start and end of each flight. The top of
// each tread is the same height as its movement plane.
const tread=.513,rest=2.342,rise=.16;
const flightEnd=bay+28*tread+2*rest;
function steps(){
  let v=bay,y=upper;
  const run=(w,next)=>{
    for(const u of [railU,footU]){
      const a=u-.134,d=u+.134;
      const A=[a,y+.168,v],B=[a,next+.168,w],C=[d,next+.168,w],D=[d,y+.168,v];
      const low=(k,p)=>[k,skirt,p];
      quad([low(a,w),low(a,v),A,B],concrete);
      quad([low(d,v),low(d,w),C,D],ash);
      quad([A,B,C,D],pearl);
      const n=max(1,round((w-v)/1.27));
      for(let j=0;j<n;j++){
        const f=j/n,p=v+(w-v)*f,h=y+(next-y)*f;
        const q=v+(w-v)*(j+1)/n;
        bar([u,h+.142,p],[u,h+1.132,p],.051,iron);
        wall(rect(a,d,p,q),h+1.121);
      }
      for(const h of [.458,1.127])bar([u,y+h,v],[u,next+h,w],.064,h<.6?rim:silver);
    }
    v=w;y=next;
  };
  for(const count of [9,10,9]){
    const end=v+count*tread;
    for(let j=0;j<count;j++){
      const a=v+j*tread,w=a+tread,h=y-j*rise;
      grade(railU+.119,footU-.119,a,w,h,stone);
      const f=front(railU+.11,footU-.11,w);
      pane(f,0,f.L,h-rise-.011,h,0,0x928e84);
      if(j%3===0||j===count-1)for(const u of [.243,f.L-.243]){
        lit(panel(f,u-.146,u+.146,h-.116,h-.046,.012),'warm');
      }
      quad(up(railU+.189,footU-.189,w-.088,w-.017,h+.009),pearl);
    }
    run(end,y-count*rise);
    if(end<flightEnd-.01){
      const w=end+rest;
      grade(railU+.119,footU-.119,end,w,y,paving);
      for(const u of [railU,footU]){
        const t=u===railU?right(end,w,u+.148):left(end,w,u-.148);
        lit(panel(t,.22,rest-.22,y+.036,y+.109),'warm');
      }
      run(w,y);
    }
  }
  assert.ok(abs(y-deck)<.00001&&abs(v-flightEnd)<.00001);
  for(const u of [railU,footU]){
    block(u-.159,u+.159,v-.031,v+.282,skirt,deck+1.182,slate,silver);
    lit(panel(front(u-.087,u+.087,v+.295),0,.174,deck+.526,deck+1.017),'white');
  }
  block(footU-.149,footU+.127,bay-.132,bay+.217,upper-.019,upper+1.131,slate);
}
steps();

// Local coordinates in metres, each row runs east on the 10 m grid.
// Leave the whole of the offline tile untouched. On the other two
// grades the bank behind the terrace meets the west edge of the apron.
// The unmodified grid point (25,39) below the lobby is the reference.
function setSquare(){
  const at=(u,v)=>((x+u-85000)/10+2)+105*((z+v-25000)/10+2);
  const home=at(25,39),cells=[];
  const row=(u,v,rises)=>rises.forEach((rise,i)=>{
    const d=at(u,v)+i-home;
    assert.ok(Number.isInteger(d)&&d!==0);
    cells.push([d,rise]);
  });
  row(-55,-1,[17,14,20]);
  row(35,-1,[20,16]);
  row(-55,9,[9,1,8,16]);
  row(25,9,[18,10,3,12]);
  row(-55,19,[3,-4,0,8]);
  row(15,19,[13,7,1,0,4]);
  row(-55,29,[10,-1,-2,1]);
  row(15,29,[2,0,1,-1,1]);
  row(-35,39,[0,-1,-1,-1,-1,0]);
  row(35,39,[0,0,-2]);
  row(-35,49,[-5,-2,-1,0,0,0,0,-1,-2,-4]);
  row(-35,59,[-7,-3,-3,-2,-2,-2,-4,-7]);
  row(-35,69,[-11,-5,-4,-4,-4,-4,-7]);
  row(35,69,[-11]);
  row(-25,79,[-14,-11,-10,-10,-10,-12]);
  writeLandmarkPads([[85,25,home,cells,1]]);
}
setSquare();

const square=[[-51.637,-18.627],
  [-40.581,-18.627],
  [-40.581,19.721],
  [-24.617,35.671],
  [24.506,35.671],
  [24.506,55.199],
  [17.841,60.541],
  [-21.419,60.541],
  [-51.637,40.941]];
const standards=[[-13.298,56.246],[14.588,56.246],[-49.879,37.412]];
const width=7.7,edge=-.852,apron=inset(square,width);
function pave(){
  // Map the lighting in the square to the same coordinates as the
  // people, skirting the landing where the covered path turns.
  const lanterns=[[5.173,46.929],[-5.173,46.929],[0,46.789],
    [-45.231,-11.768],[-45.231,0],[-45.231,11.768],
    ...posts,[15.88,44.953],[-45.943,38.214],...standards];
  for(let j=0;j<190;j++)for(let i=0;i<504;i++){
    const u=i/6.32-53,v=j/2.33-19.68;
    const tile=floor((u+.72)*.83)+17*floor(v*.638);
    const joint=(i%10===0||j%4===0)?13:0;
    const path=abs(u)<8.938||v>42.72;
    const k=168-18*(u< -40&&u>railU&&abs(v)<bay)+cos(tile*7.32)*4-joint;
    let shade=3;
    for(const [a,h]of lanterns){
      const r=(u-a)**2+(v-h)**2;
      if(r<26)shade+=77/(1+r*.391)**2;
    }
    if(v>45.4&&v<51.7&&abs(u)<8)shade+=24*(51.7-v)/6.3;
    setPixel(i,318+j,path?[k+16,k+11,k+2]:[k+2,k+3,k+1],[shade,shade*.846,shade*.614]);
  }
  flat({pushTri(_,A,B,C){
    assert.ok(b.pushTri(1,A,B,C,0xffffff));
    for(const [u,,v]of [A,B,C])skin.uv.push(((u+53)*6.32+.5)/512,((v+19.68)*2.33+318.5)/512);
  }},square,deck,paving);
  plane(square,deck);

  for(let i=0;i<square.length;i++){
    const j=(i+1)%square.length;
    const [a,v]=square[i],[d,w]=square[j];
    const scale=(edge-deck)/width/hypot(d-a,w-v);
    const du=(w-v)*scale,dv=(a-d)*scale;
    const planeH=deck-a*du-v*dv;
    const h=([u,z])=>[u,planeH+u*du+z*dv,z];
    plane([square[i],square[j],apron[j],apron[i]],planeH,du,dv);
    const mix=(q,t)=>square[q].map((p,k)=>p+(apron[q][k]-p)*t);
    for(const [q,t,c]of [[0,.039,rim],[.039,.141,ash],[.141,1,stone]]){
      quad([h(mix(i,q)),h(mix(j,q)),h(mix(j,t)),h(mix(i,t))],c);
    }
    assert.ok(abs(h(apron[i])[1]-edge)<.0001);
  }
}
pave();

// Warning tiles use round studs, guidance tiles use longitudinal
// ridges. Reserve a strip of the glazing map between the windows and
// the doors so the small shadows survive a close view of a crossing.
function guidance(){
  for(let j=0;j<32;j++)for(let i=0;i<448;i++){
    const p=i%32;
    const seam=p===0||j===0;
    const h=(a,k)=>i<64?hypot(a%8-4,k%8-4)<2.282:k%8>=2&&k%8<6&&p>1&&p<31;
    const q=seam?-48:h(i,j)?(h(i-1,j-1)?7:32):h(i-1,j-1)?-42:0;
    setPixel(i+16,j+181,[221+q,163+q,56+q*.63],[28+q*.25,18+q*.19,4]);
  }
  const dot=(u,v,y=deck)=>{
    paint(up(u-.16,u+.16,v-.16,v+.16,y+.017),32,63,181,212);
  };
  const lane=(u,v,p,q,y=deck)=>{
    const d=hypot(p-u,q-v),i=(p-u)/d,j=(q-v)/d;
    assert.ok(d>.33&&(i===0||j===0));
    const at=(a,w)=>[u+i*a-j*w,y+.015,v+j*a+i*w];
    const n=Math.ceil((d-.32)/3.833);
    for(let k=0;k<n;k++){
      const a=.16+(d-.32)*k/n,t=.16+(d-.32)*(k+1)/n;
      const end=min(12,max(1,round((t-a)/.32)))*32;
      paint([at(a,.16),at(t,.16),at(t,-.16),at(a,-.16)],80,79+end,181,212);
    }
  };
  const junction=(u,v,p,q,y)=>{
    lane(u,v,p,q,y);
    dot(p,q,y);
  };
  const cross=51.643,main=[-4.474,0,4.474,16.126];
  for(const [index,u]of main.entries()){
    dot(u,cross);
    if(index>0)lane(main[index-1],cross,u,cross);
    junction(u,cross,u,u>6?45.425:46.624);
  }
  junction(0,cross,0,60.121);
  const u=-45.889;
  for(const v of [-11.768,0,11.768]){
    dot(u,v);
    junction(u,v,-43.881,v);
    if(v)lane(u,v,u,0);
  }
  junction(u,0,-51.213,0);
  for(const v of [-2.695,2.695]){
    dot(u,v,upper);
    junction(u,v,-43.881,v,upper);
  }
  lane(u,-2.695,u,2.695,upper);
  lane(u,2.695,u,bay-.594,upper);
  lane(u,flightEnd+.594,u,41.311);
  dot(u,41.311);
  const warning=(v,y)=>{
    for(let i=-6;i<=6;i++)dot(u+i*.32,v,y);
  };
  warning(bay-.594,upper);
  warning(flightEnd+.594,deck);
  for(const [n,z]of [[9,bay+9*tread],[19,bay+19*tread+rest]]){
    warning(z+.439,upper-n*rise);
    warning(z+rest-.439,upper-n*rise);
  }
}
guidance();

// Two-sided street lights and benches face the open forecourt.
// Keep them outside the paths to the doors and the ticket windows.
function squareLights(){
  const h=deck+6.574;
  for(const [u,v]of standards){
    const s=u>0?-1:1;
    block(u-.236,u+.236,v-.232,v+.232,skirt,deck+.314,slate,concrete);
    const shaft=ellipse(u,v,.123,.123,9);
    wall(shaft,h+.064);
    prism(b,shaft,deck+.313,h+.064,rim);
    for(const y of [deck+.348,deck+1.155,h-.746]){
      prism(b,ellipse(u,v,.149,.149,9),y,y+.057,silver);
    }
    box(u-.093,u+.093,h-.637,h-.454,v-.511,v+.682,iron);
    // The small round lamp faces the street. The flat lamp hangs
    // from the longer arm, over the path along the front.
    const p=u+s*.517;
    bar([u,h-.545,v+.589],[p,h-.545,v+.589],.114,slate);
    const at=(i,r,t)=>[p+r*cos(PI*i/8),h-.544+r*sin(PI*i/8),v+.624+t];
    for(let i=0;i<16;i++){
      quad([at(i,.396,-.141),at(i+1,.396,-.141),at(i+1,.396,.103),at(i,.396,.103)],zinc);
      quad([at(i,.396,.103),at(i+1,.396,.103),at(i+1,.282,.104),at(i,.282,.104)],silver);
      quad([at(i+1,.396,-.141),at(i,.396,-.141),at(i,.134,-.157),at(i+1,.134,-.157)],rim);
    }
    wall(rect(p-.419,p+.419,v+.437,v+.746),h-.136,h-.962);
    for(let i=1;i<14;i+=2){
      lit([0,i,i+1,i+2].map(j=>at(j,.283,.089)),'warm');
      quad([i+2,i+1,i,0].map(j=>at(j,.134,-.156)),slate);
    }
    wall(rect(u-.234,u+.234,v-2.223,v+.391),h-.417,h-.841);
    bar([u,h-.587,v-.394],[u,h-.697,v-1.352],.107,iron);
    box(u-.223,u+.223,h-.797,h-.66,v-2.206,v-.986,rim);
    box(u-.147,u+.147,h-.66,h-.611,v-2.081,v-1.117,zinc);
    lit(up(u-.187,u+.187,v-2.171,v-1.033,h-.809).reverse(),'warm');
  }
}
function benches(){
  const wood=[0x966748,0xa47551,0x946044,0xaa7651];
  for(const [u,v]of [[-18.105,56.723],[18.927,54.579]]){
    // A shallow stone planter stands behind the seat. The planting
    // and the seat share a curb, clear of the guidance strip.
    block(u-2.283,u+2.283,v-.286,v+.712,skirt,deck+.417,concrete,sand);
    quad(up(u-2.179,u+2.179,v-.187,v+.603,deck+.428),0x62503e);
    for(let i=-4;i<=4;i++){
      const k=u+.47*i,green=random()>.5?0x64723f:0x627650;
      addBlob(b,{x:k,y:deck+.71+.08*random(),z:v+.202,rx:.33,ry:.41,rz:.32,
        hex:green,shadeHex:0x394730,sunHex:0x91a05e,jit:.18,seed:floor(random()*1e6)});
      if(abs(i)===3)for(let j=0;j<3;j++){
        addBlob(b,{x:k,y:deck+1.18+j*.336,z:v+.242,rx:.391-j*.079,ry:.52,rz:.372-j*.068,
          hex:0x566c41,shadeHex:0x334538,sunHex:0x7f904f,jit:.116,seed:floor(random()*1e6)});
      }
    }
    wall(rect(u-2.259,u+2.259,v-.24,v+.694),deck+1.096);
    for(const a of [-1.414,1.414])
      wall(rect(u+a-.27,u+a+.27,v-.123,v+.552),deck+2.231);
    wall(rect(u-1.445,u+1.445,v-.916,v-.264),deck+.486);
    for(const a of [-1.235,0,1.235]){
      box(u+a-.083,u+a+.083,deck,deck+.397,v-.864,v-.29,iron);
      box(u+a-.066,u+a+.066,deck+.391,deck+.92,v-.44,v-.357,iron);
    }
    for(let i=0;i<4;i++){
      const t=v-.897+i*.133;
      box(u-1.441,u+1.441,deck+.391,deck+.469,t,t+.113,wood[i]);
    }
    for(let i=0;i<3;i++){
      const y=deck+.553+i*.139;
      box(u-1.45,u+1.45,y,y+.119,v-.501,v-.43,wood[i+1]);
    }
    wall(rect(u-1.445,u+1.445,v-.501,v-.238),deck+.957);
    for(const a of [-2.076,2.076])
      lit(panel(front(u+a-.093,u+a+.093,v+.732),0,.186,deck+.102,deck+.273),'warm');
  }
}
squareLights();
benches();

// Keep the blue eaves and the raised centre visible on approach. The
// successive widths follow the drum at the midpoints of the strips.
function skyline(){
  function drum(n,r,y,h,c){
    for(let i=0;i<n;i++){
      const v=r*(2*i/n-1),w=v+2*r/n;
      const u=Math.sqrt(r*r-((v+w)/2)**2);
      distant(-u,u,v,w,y,h,c);
    }
  }
  drum(9,46.312,skirt,deck+8.237,0x8d9c9e);
  drum(9,46.4,deck+8.237,cornice,sand);
  drum(7,42.681,cornice,21.533,lake);
  drum(5,35.25,21.533,23.71,silver);
  drum(3,19.365,23.71,24.719,zinc);
  distant(-6.897,6.897,-6.897,6.897,24.719,cap,silver);
  distant(-15.72,15.72,lobby,51.092,lowRoof,lowRoof+.518,pearl);
  distant(railU,-side,-bay,bay,upper-.443,upper+.967,concrete);
}
skyline();

const plot=project(outward([
  ...Array.from({length:17},(_,i)=>polar(12+i*2,49.241)),
  [-53.14,-27.23],[-60.25,-27.13],[-60.25,45.541],[-23.549,68.992],
  [21.36,68.992],[33.273,59.367],[33.273,38.664],
]));
await writeOffice({
  id,name,title:'Wonju Gymnasium',gu:'강원특별자치도 원주시',x,z,ry,
  top:cap,deck,dem:157.3,groundOffset:[25,39,0],plan:plot,radius:85,
  coll,viewColl,plat,far,walls:far.map(()=>0),
  excludeYards:true,preserveYardRows:true,groundsByOutline:true,excludeUnderstory:true,
  treeRadius:47.36,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Wonju Gymnasium. Generated by scripts/gen-wonju-gymnasium.mjs. OpenStreetMap contributors (ODbL), way 639559446. Estimated envelope, materials, entrance details, lighting and pavement heights. The adjacent gym and service buildings keep their mapped footprints.',
});
clearLandmarkTrees({name,x,z,ry},[
  [-48.013,-11.113,13.774,'서쪽 출입구'],[-47.252,8.613,13.316,'서쪽 테라스'],
  [-46.439,25.216,13.673,'테라스 계단'],[-42.618,39.014,13.546,'계단 입구'],
  [-24.819,47.787,14.969,'광장 서편'],[-8.168,52.291,15.761,'주출입구'],
  [10.971,52.314,15.77,'매표소 앞'],[21.461,40.625,12.467,'광장 동편'],
]);
