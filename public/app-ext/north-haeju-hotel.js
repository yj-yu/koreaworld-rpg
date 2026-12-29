// Haeju Hotel on the west side of the square. Four floors along the
// pavement and one more next to the glazed stairwell. Dimensions above
// ground and the elevations away from the square are estimates.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {PI,hypot,sin,cos,max,min,abs,fround}=Math;
const rgb=n=>[n>>16,n>>8&255,n&255].map(k=>(k/255)**2.2);
const tint=(c,w)=>c.map(v=>v*w);
const plaster=rgb(0xd3d2ce),back=rgb(0xbdbcb7),sill=rgb(0xe7e5db),edge=rgb(0x908a84);
const joint=rgb(0x9c9891),stone=rgb(0x928781),soot=rgb(0x403e3d),steel=rgb(0x747572);
const trim=rgb(0x527e74),wash=rgb(0x71a190),roof=rgb(0x696862),glass=rgb(0x3f5153);
const gold=rgb(0xcda65a),bronze=rgb(0x846c4d),dark=rgb(0x222b30),iron=rgb(0x443935);
const curtains=[0x79908c,0x657976,0x838680,0x959284,0x48605c,0x666d63,0x9c9f91].map(rgb);
const signs=[-1,1];
const front=7.58,limit=32.87,tower=28.63,crown=9.206,main=14.413;
const plinth=.527,doors=-2.143;
const bays=Array.from({length:18},(_,i)=>-31.146+i*3.407);

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args;
  const {pts,k,h,hEst,flags}=b;
  if(k!==3||h!==18||!hEst||flags!==28||pts.length!==8)return homes(...args);
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<8;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)*.5,z=(z0+z1)*.5,y=top-18;
  if(abs(x+112124.04)>.16||abs(z+52712.57)>.16)return homes(...args);
  const dx=pts[4]-pts[2],dz=pts[5]-pts[3],len=hypot(dx,dz);
  if(abs(len-65.77)>.18||dz>-62||dx<19)return homes(...args);
  const c=dx/len,s=dz/len;
  const at=(u,v,w)=>[fround(x+u*c-w*s),fround(y+v),fround(z+u*s+w*c)];
  const solid=(B,u,v,w,a,b,d,col)=>box(B,...at(u,v-b*.5,w),a,b,d,col,c,s,5000,true);
  const sheet=(B,points,i,j,l,col)=>quad(B,points.map(q=>at(...q)),i*c-l*s,j,l*c+i*s,col,5000);
  const wall={W,solid,sheet,c,s,at,win:0};
  elevation(wall,base-y);
  if(D)coll.push({pts,x0,z0,x1,z1,top,k,gw:false,win:wall.win,proceduralFacade:0});
  return true;
}

// The worker batches the walls and the 175 addressable panes as usual.
// The entrance mesh carries the trim, machines and the sign in local
// coordinates. This also preserves the narrow gaps between the letters.
export function* hotelTrim(T,kit){
  const palette=new Map();
  const color=rgb=>{
    if(!palette.has(rgb))palette.set(rgb,new T.Color(...rgb));
    return palette.get(rgb);
  };
  const solid=(B,x,y,z,w,h,d,col)=>{if(B)kit.box(x,y,z,w,h,d,color(col),null,1);};
  const sheet=(B,[a,b,c,d],i,j,l,col)=>{if(B)kit.face(a,b,c,d,color(col));};
  const g={D:kit,solid,sheet};
  elevation(g,-.89);yield;
  lines(g,-.89);yield;
  plant(g);yield;
  letters(g);
}

function elevation(g,low){
  const {W,D,solid,sheet}=g;
  const band=(B,u,v,w,a,h,col,k=1)=>sheet(B,[
    [u-a*.5,v,w],[u+a*.5,v,w],[u+a*.5,v+h,w],[u-a*.5,v+h,w]],0,0,k,col);
  const side=(B,u,v,w,a,h,col,k)=>sheet(B,[
    [u,v,w-a*.5],[u,v,w+a*.5],[u,v+h,w+a*.5],[u,v+h,w-a*.5]],k,0,0,col);
  const deck=(B,u,v,w,a,d,col,k=1)=>sheet(B,[
    [u-a*.5,v,w+d*.5],[u+a*.5,v,w+d*.5],[u+a*.5,v,w-d*.5],[u-a*.5,v,w-d*.5]],0,k,0,col);
  Object.assign(g,{band,side,deck});
  // Keep both roof lines and lit panes unchanged at middle distance.
  for(const k of signs){
    band(W,0,low,k*front,2*limit,main-low,k>0?plaster:back,k);
    side(W,k*limit,low,0,2*front,main-low,back,k);
    band(W,0,low-.03,k*(front+.031),2*limit,plinth-low+.03,stone,k);
    side(W,k*(limit+.027),low,0,2*front,plinth-low,stone,k);
    band(W,0,4.014,k*(front+.023),2*limit,.419,stone,k);
    for(let i=0;i<18;i++){
      const u=bays[i];
      if(k<0||abs(u-doors)>6.515)opening(g,u,1.664,k,0,i);
      for(let j=1;j<=3;j++)opening(g,u,5.103+(j-1)*3.115,k,j,i);
    }
    for(let j=0;j<4;j++)for(const w of [-4.081,0,4.081]){
      if(k<0||w<4)endWindow(g,k,w,j?5.103+(j-1)*3.115:1.664);
    }
  }
  deck(W,(crown-limit)/2,main,0,limit+crown,2*front,roof);
  const centre=(crown+limit)*.5,width=limit-crown;
  solid(W,centre,(main+17.79)*.5,0,width,17.79-main,2*front,back);
  solid(W,centre,17.859,0,width+.956,.282,front*2+1.11,trim);
  solid(W,centre,17.972,0,width+1.221,.092,front*2+1.331,wash);
  penthouse(g);
  entrance(g);
}

// One light address per opening, plus the glass landing on each floor.
// Curtains flank the panes so some rooms look wider than others by day.
function pane(g,u,b,w,h,k,v,col,across=false){
  if(!g.W)return;
  const {W,s,c,at}=g,slot=g.win++,light=7853;
  const nx=across?k*c:-k*s,nz=across?k*s:k*c;
  const emit=(i,j)=>W.v(...at(...(across?[v,b+j*h,u+i*w]:[u+i*w,b+j*h,v])),
    nx,0,nz,col,7020,slot+.176+i*.648,light+.186+j*.661);
  if(across?k>0:k<0)W.q(emit(1,0),emit(0,0),emit(0,1),emit(1,1));
  else W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
}

function opening(g,u,b,k,j,i){
  const {W,D,side,deck,band}=g,w=j?1.71:2.156,h=j?1.39:1.863;
  const n=(i*3+j*17+k+5)%19,drape=curtains[n%7];
  const depth=d=>(front+d)*k;
  const left=u-w/2,right=left+w,t=b+h;
  band(W,u,b-.074,depth(.064),w+.161,h+.161,dark,k);
  band(W,u,b,depth(.094),w,h,n===3||n===15?dark:glass,k);
  pane(g,left,b,w,h,k,depth(.115),tint(plaster,.791));
  if(!D)return;
  band(D,u,b-.162,depth(.182),w+.32,.096,sill,k);
  deck(D,u,b-.061,depth(.105),w+.317,.218,plaster);
  band(D,u,t+.053,depth(.154),w+.221,.073,edge,k);
  for(const m of signs){
    const x=u+m*(w/2+.094);
    side(D,x,b-.154,depth(.077),.155,h+.262,stone,-m);
    band(D,x,b-.149,depth(.158),.063,h+.276,edge,k);
    if(n===3||n===15)continue;
    const len=w*(.115+.069*((n+m+1)%4)),a=u+m*(w-len)*.5;
    band(D,a,b+.014,depth(.133),len,h-.029,drape,k);
    if(k>0)for(const r of signs){
      band(D,a+r*len*.222,b+.021,depth(.151),.057,h-.039,tint(drape,r>0? .724:1.129),k);
    }
  }
  band(D,u,b,depth(.171),.052,h,soot,k);
  if(!j||n%5===0)band(D,u,t-.344,depth(.177),w,.041,steel,k);
  if(k>0&&n%6===2){
    const dx=.453;
    const l=[left,b,front+.178],r=[left+dx,b,front+.468];
    const up=([x,y,z])=>[x,y+h,z];
    g.sheet(D,[l,r,up(r),up(l)],-.539,0,.842,glass);
    band(D,r[0],b,r[2]+.031,.056,h,soot);
  }
}

function endWindow(g,k,w,b){
  const {W,D,side}=g;
  side(W,(limit+.064)*k,b,w,1.367,1.48,glass,k);
  pane(g,w-.684,b,1.367,1.48,k,(limit+.091)*k,back,true);
  if(D){
    side(D,(limit+.134)*k,b-.165,w,1.625,.095,sill,k);
    side(D,(limit+.123)*k,b,w,.052,1.48,steel,k);
  }
}

function penthouse(g){
  const {W,D,band,solid}=g;
  const a=front+.337;
  solid(W,(tower+limit)*.5,9,front+.119,limit-tower,17.627,.497,trim);
  for(let j=0;j<5;j++){
    const b=j*3.214+1.213;
    band(W,30.706,b,a+.082,2.257,2.979,glass);
    pane(g,29.592,b,2.227,2.939,1,a+.103,sill);
    if(D){
      for(let k=-1;k<=1;k++)band(D,30.713+k*.655,b,a+.16,.071,2.986,steel);
      band(D,30.705,b+2.413,a+.156,2.256,.066,steel);
    }
  }
  for(const m of signs)solid(W,30.705+m*1.321,9.06,a+.01,.205,17.217,.296,wash);
  const width=(tower-crown)/5;
  for(let j=0;j<5;j++){
    const u=crown+width*(j+.5),w=width-.34;
    for(const k of signs){
      band(W,u,14.556,k*(front+.065),w,1.938,glass,k);
      pane(g,u-w*.5,14.57,w,1.904,k,k*(front+.093),back);
      if(D){
        for(let i=1;i<5;i++)band(D,u+w*(i/5-.5),14.549,k*(front+.155),.064,1.949,soot,k);
        band(D,u,15.973,k*(front+.155),w,.062,soot,k);
      }
    }
    solid(W,crown+width*j,15.94,front+.073,.33,3.477,.399,trim);
  }
  band(W,(tower+crown)*.5,16.509,front+.168,tower-crown,.214,wash);
}

function entrance(g){
  const {W,D,solid,band}=g;
  band(W,doors,.274,front+.112,12.297,3.913,soot);
  for(let j=-1;j<=1;j++){
    const u=doors+j*3.907;
    band(W,u,.536,front+.151,3.18,2.934,glass);
    if(!D)continue;
    for(let k=-2;k<=2;k++){
      const x=u+k*.751;
      band(D,x,.642,front+.189,.098,2.816,bronze);
      band(D,x-.025,.698,front+.218,.047,2.666,gold);
      if(abs(k)===1){
        const side=u+k*.109;
        solid(D,side,1.762,front+.323,.043,.541,.093,gold);
        for(const s of signs)solid(D,side,1.762+s*.247,front+.221,.052,.052,.174,bronze);
      }
    }
    for(const h of [.639,2.954,3.444])band(D,u,h,front+.194,3.141,.079,bronze);
    for(const k of signs){
      const a=u+.792*k;
      band(D,a,.693,front+.184,1.414,.193,bronze);
      band(D,a,.865,front+.213,1.428,.029,gold);
      band(D,a,3.138,front+.195,.083,.227,tint(glass,1.397));
      band(D,u+k*1.233,.96,front+.197,.211,1.923,tint(glass,1.174));
      band(D,u+k*.842,1.328,front+.197,.05,1.556,tint(glass,1.259));
    }
    for(const k of signs)solid(D,u+k*1.693,2.13,front+.214,.362,3.638,.353,edge);
  }
  solid(W,doors,4.041,front+1.609,14.183,.697,3.337,stone);
  solid(W,doors,4.387,front+1.624,14.415,.096,3.461,edge);
  if(!D)return;
  band(D,doors,3.773,front+3.303,14.219,.544,back);
  for(const k of signs){
    solid(D,doors+6.54*k,2.135,front+.201,.563,3.561,.522,back);
    solid(D,doors+6.54*k,2.165,front+.471,.463,3.089,.069,plaster);
  }
  for(let k=-2;k<=2;k++){
    solid(D,doors+k*2.755,3.686,front+2.806,.484,.091,.406,steel);
    solid(D,doors+k*2.755,3.631,front+2.806,.387,.029,.279,sill);
  }
}

function lines({D,solid,band},low){
  for(const k of signs){
    for(const t of [4.619,7.913,10.996,13.958]){
      band(D,-2.23,t,k*(front+.035),61.64,.036,joint,k);
    }
    solid(D,-2.168,4.175,k*(front+.047),61.628,.078,.143,edge);
    for(let j=1;j<18;j++){
      const u=bays[j]-1.727;
      band(D,u,4.667,k*(front+.037),.038,main-4.787,joint,k);
    }
    for(let j=0;j<29;j++){
      const u=(j-14)*2.234;
      band(D,u,low,k*(front+.068),.047,plinth-low,steel,k);
      if(j%3===0&&abs(u-doors)>8){
        band(D,u,.189,k*(front+.106),.548,.224,soot,k);
        for(const v of [.232,.307,.377])band(D,u,v,k*(front+.138),.521,.033,steel,k);
      }
    }
  }
  for(const i of [1,4,7,10,12,15]){
    const u=(bays[i]+bays[i-1])*.5-.209;
    const end=abs(u-doors)<6.989?4.411:-.137;
    const h=main+.163-end;
    solid(D,u,end+h*.5,front+.193,.075,h,.079,sill);
    for(let v=end+1;v<main;v+=2.711)solid(D,u,v,front+.127,.128,.061,.226,steel);
    solid(D,u,main+.126,front-.119,.08,.088,.656,sill);
  }
  solid(D,.05,main+.015,-front+.21,limit*2-.071,.096,.37,back);
  for(let j=0;j<6;j++){
    const x=-30.619+6.927*j;
    solid(D,x,main+.251,-4.89,.48,.502,.629,stone);
    solid(D,x,main+.529,-4.89,.584,.093,.709,plaster);
  }
}

// Exterior compressors. Use the gaps and the changes in mounting
// height in the views from the square. The brackets are estimates.
function plant({D,solid,band,sheet}){
  const rows=[
    [2,4,6,9,11,13,14,15],
    [1,3,5,7,8,10,11,12,13,14,15,16,17],
    [3,5,6,7,8,9,10,11,12,13,14,15,16]
  ];
  function unit(x,y,n){
    const w=n%4===2? .861:.719,h=.531+.027*(n%3),d=front+.355;
    const col=n%3===2?back:plaster;
    solid(D,x,y,d,w,h,.409,col);
    solid(D,x,y-h*.5-.024,d,.883,.066,.465,steel);
    for(const k of signs)solid(D,x+.269*k,y-.371,d-.066,.046,.244,.29,edge);
    const cx=x-w*.137,t=d+.238;
    const point=(j,r,z)=>[cx+cos(j*PI/6)*r,y+sin(j*PI/6)*r,z];
    const p=[cx,y,t];
    for(let j=0;j<12;j++){
      const a=point(j,.199,t),b=point(j+1,.199,t);
      sheet(D,[p,a,b],0,0,1,j%3?soot:steel);
      sheet(D,[a,point(j,.242,t),point(j+1,.242,t),b],0,0,1,edge);
    }
    for(let j=-2;j<=2;j++){
      band(D,cx,y-.011+j*.079,t+.027,j===2||j===-2? .242:.364,.021,edge);
    }
    band(D,cx,y-.066,t+.056,.098,.117,plaster);
    // Two clips meet the wall behind each machine, with a pipe
    // dropping to the lower fixing.
    for(const k of signs)solid(D,x+.27*k,y-.308,front+.091,.069,.334,.207,steel);
    const tail=x+.5*w+.078;
    solid(D,tail,y-.096,front+.211,.045,.451,.048,edge);
    solid(D,tail-.054,y+.111,front+.211,.141,.052,.05,steel);
    solid(D,tail,y-.319,front+.124,.048,.046,.231,steel);
    const right=x+w*.328;
    band(D,right,y+.127,t,.154,.047,n%3?steel:trim);
    for(let j=0;j<3;j++)band(D,right,y-.139+.048*j,t,.116,.022,joint);
  }
  for(const [j,row]of rows.entries()){
    for(const i of row){
      unit(bays[i]-1.336,5.319+3.115*j+.082*sin(i*7+j*2),i+j*5);
    }
  }
  unit(20.167,1.822,22);
  unit(16.028,15.058,27);
}

// Strokes on the hotel roof in the view from the square. Draw these as
// freestanding metal letters, with an open gap beneath the lower strokes.
// Coordinates go from 0 to 10 down the face of each sign.
const label=[
  [[5,1,1,1,1,5,5,5],[7,0,7,5.8],[7,2.8,9.4,2.8],[-1,5,8,3.1,1.7]], // 당
  [[-1,3.2,3.2,2.5,2.4],[0.1,8.4,6.3,8.1],[8.3,0.2,8.3,9.9]], // 의
  [[-1,5,2.9,3.4,2.3],[0.2,6.5,9.7,6.5],[3,6.5,3,9.9],[7,6.5,7,9.9]], // 유
  [[-1,3.4,2.1,2.4,1.8],[8.3,0,8.3,4.3],[2,5.3,8.1,5.3,8.1,7.5,2,7.5,2,9.6,8.6,9.6]], // 일
  [[3.2,0.5,3.2,3.7,2.3,6.7,0.3,8.6],[3.1,4.4,5.8,8.3],[7.4,0.1,7.4,9.9],[7.4,4,9.8,4]], // 사
  [[3,0.2,3,1.7,2.4,3.3,0.5,5.1],[3,2.7,5.7,4.9],[7.3,0.1,7.3,5.7],[7.4,2.6,9.8,2.6],[-1,5,8,3.2,1.6]], // 상
  [[1.1,0.6,3.6,0.6],[0,2.4,4.5,2.4],[2.2,2.4,2.2,4.9,0,8.5],[2.3,5.2,4.3,8.2],[4.2,4.3,6.3,4.3],[6.3,0.3,6.3,9.3],[9,0.1,9,9.8]], // 체
  [[0.5,0.9,4.1,0.9,4.1,3.6,3.8,5.8,2.8,7.3,0.4,8.6],[4.6,3.3,6.3,3.3],[4.3,6.2,6.3,6.2],[6.3,0.3,6.3,9.5],[8.9,0.2,8.9,9.8]], // 계
  [[1.7,0.2,8.3,0.2,8.3,1.9,1.8,1.9,1.8,3.6,8.5,3.6],[0.4,5,9.7,5],[1.6,6.6,8.3,6.6,8.3,8.2,1.8,8.2,1.8,9.9,8.4,9.9]], // 를
  [[5.3,1.2,0.9,1.2,0.9,8.4,5.5,8.1],[4.2,4.5,8.2,4.5],[8.2,0.2,8.2,9.8]], // 더
  [[-1,5,2.1,3.2,1.8],[0.3,5.3,9.6,5.3],[5,5.1,5,7.1],[1.6,7.3,8.1,7.3,8.1,9.9]], // 욱
  [[1.8,0.1,4.9,0.1],[0.7,1.7,6,1.7],[3.1,1.8,2.8,3.2,0.6,4.8],[3.2,2.6,5.5,4.3],[5.8,2.9,8.4,2.9],[8.4,0,8.4,4.6],[1.8,5.8,8.1,5.8,8.1,7.7,1.9,7.7,1.9,9.8,8.6,9.8]], // 철
  [[0.4,1.3,5.9,1.3],[3.2,1.4,3.2,3.8,2.1,6.7,0.2,8.5],[3,4.8,5.8,8.2],[5.4,4.4,8.3,4.4],[8.3,0.1,8.3,9.6]], // 저
  [[1.7,0.6,4.9,0.6],[0.2,2.7,6.3,2.7],[-1,3.3,6.5,2.5,2.4],[8.3,0.2,8.3,9.9]], // 히
  [[2.4,0.7,2.4,4.1,1.3,7.4,0.1,8.5],[2.3,4.2,4.2,8.4],[4,4.1,6,4.1],[6,0.4,6,9.4],[9,0.2,9,9.7]], // 세
  [[-1,5,2.9,3.4,2.3],[0.3,6.4,9.6,6.4],[5,6.5,5,10]], // 우
  [[0.3,1.3,5.8,1.3],[3.1,1.4,3.1,4.1,2,6.8,0,8.5],[2.9,4.5,5.6,8.3],[7.2,0.2,7.2,9.9],[7.2,4.5,9.8,4.5]], // 자
  [[5,0.2,5,6.7],[5,8.9,5,9.7]] // !
];

function letters({D,sheet,solid}){
  const depth=front-.699,h=main+.257;
  for(let i=0;i<label.length;i++){
    const x=-30.689+2.18*i;
    const point=(a,b)=>[x+(a-5)*.179+.027*(10-b),h+(10-b)*.181];
    function stroke(a,b,w=.163){
      const dx=b[0]-a[0],dy=b[1]-a[1],r=hypot(dx,dy);
      const u=dy*w*.5/r,v=-dx*w*.5/r;
      const A=[a[0]+u,a[1]+v,depth],B=[b[0]+u,b[1]+v,depth];
      const C=[b[0]-u,b[1]-v,depth],E=[a[0]-u,a[1]-v,depth];
      const rear=([a,b,d])=>[a,b,d-.116];
      const K=rear(A),L=rear(B),M=rear(C),N=rear(E);
      sheet(D,[A,B,C,E],0,0,1,iron);
      sheet(D,[K,N,M,L],0,0,-1,soot);
      sheet(D,[K,L,B,A],dy/r,-dx/r,0,soot);
      sheet(D,[M,N,E,C],-dy/r,dx/r,0,soot);
      sheet(D,[L,M,C,B],dx/r,dy/r,0,soot);
      sheet(D,[N,K,A,E],-dx/r,-dy/r,0,soot);
    }
    for(const line of label[i]){
      if(line[0]===-1){
        const [,a,b,r,t]=line;
        const arc=j=>point(a+cos(j*PI/7)*r,b+sin(j*PI/7)*t);
        for(let j=0;j<14;j++)stroke(arc(j),arc(j+1));
      }else{
        for(let k=2;k<line.length;k+=2){
          stroke(point(line[k-2],line[k-1]),point(line[k],line[k+1]),i===17? .318:.16);
        }
      }
    }
    for(const side of signs){
      solid(D,x+side*.506,main+.924,depth-.164,.042,1.881,.061,steel);
    }
  }
  for(const d of [.285,1.392])solid(D,-12.121,main+d,depth-.164,39.05,.048,.065,steel);
}
