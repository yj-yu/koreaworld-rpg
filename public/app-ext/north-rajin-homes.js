// The twelve small stepped plans along w1283011338 in Rajin. Use the
// surveyed walls on both sides of the lane. The one-storey profile,
// wing roofs and joinery follow photographs of nearby fishing villages.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {min,max,abs,hypot,round,fround}=Math;
const rgb=n=>[n>>16,n>>8&255,n&255].map(k=>(k/255)**2.2);
const tint=(c,f)=>c.map(t=>min(1,t*f));
const blue=rgb(0x398dbe),teal=rgb(0x326b77),sea=rgb(0x5786a0),pewter=rgb(0x667c83);
const pale=rgb(0xf3efe1),bone=rgb(0xede5d5),lime=rgb(0xe5e8da),wash=rgb(0xe3dfd6);
const iron=rgb(0x4c4d49),stone=rgb(0x938878),slab=rgb(0xb8b09e),mud=rgb(0x935337);
const dark=rgb(0x15252c),glass=rgb(0x475d6a),white=rgb(0xfff9ec),shade=rgb(0xb3a68d);
const seam=rgb(0x55534d),ash=rgb(0x817d71),timber=rgb(0x926448),umber=rgb(0x573d2c);
const sides=[-1,1];
// Footprint centre, front edge, doorway offset, trim and limewash.
const plans=[
  [294315.59,-514196.25,6,0.47,teal,pale],
  [294327.20,-514220.55,0,-0.255,sea,bone],
  [294355.70,-514213.25,0,-0.62,blue,lime],
  [294342.00,-514185.09,6,0.32,pewter,bone],
  [294372.91,-514172.66,6,0.76,blue,pale],
  [294397.25,-514163.45,6,-0.42,teal,wash],
  [294386.30,-514200.59,0,-0.21,umber,lime],
  [294411.89,-514192.64,0,0.34,sea,pale],
  [294450.50,-514172.50,0,0.41,blue,wash],
  [294436.61,-514141.41,6,-0.55,teal,bone],
  [294479.34,-514168.09,0,-0.344,blue,lime],
  [294465.25,-514134.75,6,0.19,sea,pale]
];

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args,{pts,k,h,hEst,flags}=b;
  if(k!==2||!hEst||h!==5||flags!==160||pts.length!==16)return homes(...args);
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<16;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const seed=plans.findIndex(t=>abs(t[0]-(x0+x1)*.5)<.16&&abs(t[1]-(z0+z1)*.5)<.16);
  if(seed<0)return homes(...args);
  const [,,front,shift,trim,paint]=plans[seed];
  const dx=pts[2]-pts[0],dz=pts[3]-pts[1],len=hypot(dx,dz);
  if(len<12.5||len>12.95)return homes(...args);
  const c=dx/len,s=dz/len;
  const x=(pts[0]+pts[2]+pts[12]+pts[14])*.25;
  const z=(pts[1]+pts[3]+pts[13]+pts[15])*.25;
  const axis=i=>(pts[2*i]-x)*c+(pts[2*i+1]-z)*s;
  const across=i=>(pts[2*i+1]-z)*c-(pts[2*i]-x)*s;
  const at=(u,y,v)=>[fround(x+u*c-v*s),fround(y),fround(z+u*s+v*c)];
  function face(B,p,nx,ny,nz,col,key=5000){
    // Use the diagonals of the packed face. A few centimetres of
    // rounding are visible on the small caps this far from the origin.
    const q=p.map(v=>at(...v)),[a,b,d,f=a]=q;
    const ux=d[0]-a[0],uy=d[1]-a[1],uz=d[2]-a[2];
    const vx=f[0]-b[0],vy=f[1]-b[1],vz=f[2]-b[2];
    const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;
    const dot=X*(nx*c-nz*s)+Y*ny+Z*(nz*c+nx*s);
    const r=(dot<0?-1:1)*hypot(X,Y,Z);
    quad(B,q,X/r,Y/r,Z/r,col,key);
  }
  const block=(B,u,y,v,w,r,d,col)=>box(B,...at(u,y,v),w,r,d,col,c,s,5000,true);
  const y=top-h,run=across(0),half=6.64,inset=3.58,rise=1.78,span=half-inset;
  const wing=max(axis(3),axis(4));
  const g={W,D,y,top,base,height,front,shift,trim,paint,seed,win:0,at,block,face};
  const e=top-rise;
  for(let i=0;i<8;i++){
    const j=(i+1)%8,X=pts[2*i],Z=pts[2*i+1];
    const dx=pts[2*j]-X,dz=pts[2*j+1]-Z,l=hypot(dx,dz);
    const nx=-dz/l,nz=dx/l;
    const side=(u,h,d)=>[fround(X+u*nz+d*nx),fround(h),fround(Z-u*nx+d*nz)];
    const band=(B,left,right,b,t,d,col)=>quad(B,[side(left,b,d),side(right,b,d),
      side(right,t,d),side(left,t,d)],nx,0,nz,col,5000);
    const plank=(u,h,d,w,r,t,col)=>box(D,...side(u,h,d),w,r,t,col,nz,-nx,5000,true);
    const jamb=(u,b,t,d,col,sign)=>{
      quad(D,[side(u,b,0),side(u,b,d),side(u,t,d),side(u,t,0)],sign*nz,0,-sign*nx,col,5000);
    };
    const f={side,band,plank,nx,nz,jamb};
    const low=i>=2&&i<=4;
    const cap=u=>low?e-.31-.071*(axis(i)+(axis(j)-axis(i))*u/l-6):e;
    const n=Math.ceil(l/2.17);
    for(let q=0;q<n;q++){
      const a=l*q/n,b=l*(q+1)/n;
      quad(W,[side(a,base,0),side(b,base,0),side(b,cap(b),0),side(a,cap(a),0)],nx,0,nz,paint,5000);
    }
    if(D){
      band(D,0,l,base,y+.487,.058,seed%3?mud:stone);
      band(D,0,l,y+.487,y+.559,.094,slab);
      if(!low){
        band(D,0,l,e-.252,e-.11,.089,trim);
        band(D,0,l,e-.11,e,.074,umber);
      }
    }
    if(i===front){
      entry(g,f,l*.5+shift);
      for(const a of [.114,.316,.684,.886])windowBay(g,f,l*a,1.62);
    }else if(i===0||i===6){
      for(const a of [.15,.387,.626,.858])windowBay(g,f,l*a,1.397);
    }else if(i===7){
      for(const a of [.268,.732])windowBay(g,f,l*a,1.41);
    }else if(i===3)windowBay(g,f,l*.5,1.238,true);
    else if(i===2||i===4)windowBay(g,f,l*.43,.989,true);
  }
  roof(g,span,run,inset,rise);
  shed(g,wing,across(2),across(5),e);
  const A=at(-span,top,0),B=at(span,top,0);
  const ridge=[A[0],A[2],B[0],B[2],rise,run,inset];
  if(D)coll.push({pts,x0,z0,x1,z1,top,k,ridge,gw:false,win:g.win,proceduralFacade:4});
  return true;
}

// Keep each opening in the same worker slot at both distances. The
// slender joinery and projecting sills are for the nearest ring only.
function windowBay(g,f,u,w,small=false){
  const {W,D,y,trim,seed}=g,{nx,nz,band,side}=f;
  const l=u-w*.5,r=u+w*.5,t=y+(small?2.169:2.481),b=y+(small?1.174:.992);
  const slot=g.win++,phase=(2*seed+1)*512+16;
  const emit=(s,h,i,j)=>W.v(...side(s,h,.126),nx,0,nz,bone,7020,slot+i,phase+j);
  band(W,l,r,b,t,.064,(seed+slot)%6===0?shade:glass);
  W.q(emit(l,b,.18,.212),emit(r,b,.82,.212),emit(r,t,.82,.854),emit(l,t,.18,.854));
  if(!D)return;
  const edge=small?umber:trim;
  for(const a of [l-.095,r])band(D,a,a+.095,b-.088,t+.089,.183,edge);
  band(D,l,r,b-.088,b,.183,edge);
  f.jamb(l-.095,b-.088,t+.089,.183,tint(edge,.7),-1);
  f.jamb(r+.095,b-.088,t+.089,.183,tint(edge,.7),1);
  band(D,l,r,t,t+.089,.183,edge);
  const upper=(x,d)=>D.v(...side(x,t+.089,d),0,1,0,edge,5000);
  D.q(upper(l-.095,.01),upper(r+.095,.01),upper(r+.095,.19),upper(l-.095,.19));
  band(D,l-.121,r+.121,b-.15,b-.076,.215,stone);
  const shelf=(x,d)=>D.v(...side(x,b-.076,d),0,1,0,slab,5000);
  D.q(shelf(l-.121,.02),shelf(r+.121,.02),shelf(r+.121,.215),shelf(l-.121,.215));
  const pane=(a,b,c,d)=>band(D,a,b,c,d,.197,small?timber:white);
  for(const s of sides){
    if(small&&s<0)continue;
    const a=small?u:u+s*w*.161;
    pane(a-.037,a+.037,b,t);
  }
  pane(l,r,t-.439,t-.373);
  if(!small&&slot%3===1)pane(l,r,b+.436,b+.491);
}

function entry(g,f,u){
  const {W,D,y,trim,seed,height}=g,{side,band,plank}=f;
  const b=y+.363,t=y+2.534,l=u-.612,r=u+.612;
  band(W,l-.138,r+.138,b,t+.134,.076,trim);
  band(W,l,r,b,t,.146,umber);
  if(!D)return;
  const wood=seed%2?timber:trim;
  for(const s of sides){
    const a=u+s*.304;
    band(D,a-.271,a+.271,b+.057,t-.057,.212,wood);
    band(D,a-.193,a+.193,t-1.016,t-.169,.271,glass);
    band(D,a-.192,a+.192,t-.622,t-.576,.305,wood);
    for(let i=0;i<3;i++){
      const d=b+.21+i*.267;
      band(D,a-.178,a+.178,d,d+.19,.274,tint(wood,.69));
    }
  }
  for(const s of sides)f.jamb(u+s*.75,b,t+.134,.175,trim,s);
  plank(u+.117,b+.957,.319,.084,.201,.107,iron);
  plank(u,t+.142,.19,1.725,.084,.492,trim);
  let n=1,rise;
  for(;n<=7;n++){
    const [x,,z]=side(u,b,.753+(n-1)*.328);
    rise=(b-height(x,z))/n;
    if(rise<=.179||n===7)break;
  }
  for(let i=0;i<n;i++){
    const a=i?.58+i*.328:.37,[x,,z]=side(u,b,a);
    const h=b-rise*i,m=min(h-.082,height(x,z)-.168);
    plank(u,m,a,1.701,h-m,i?.349:.743,i?stone:slab);
  }
}

// Use one profile across the broad faces and both hips. A light
// sweep at the eaves lifts only the four corners. The ridge and the
// hip covers sit above the courses and read against the sky.
function roof(g,span,run,inset,rise){
  const {W,D,top,seed,trim,block,face}=g;
  const tile=tint(ash,[1.26,.917,1.08,1.0,.823][seed%5]);
  const cap=tint(tile,1.18),edge=tint(tile,.687),end=1+.652/run;
  const surface=(sign,long,t,r)=>{
    const u=span+inset*t,v=run*t;
    const y=top-rise*t*(1.146-.146*t)+.132*t*t*r*r;
    return long?[u*r,y,sign*v]:[sign*u,y,v*r];
  };
  const lower=([x,y,z],d)=>[x,y-d,z];
  for(const sign of sides)for(const long of [true,false]){
    const at=(t,r)=>surface(sign,long,t,r);
    const n=long?8:6;
    for(let a=0;a<n;a++){
      const l=2*a/n-1,r=2*(a+1)/n-1;
      for(const [p,q] of [[0,.504],[.504,end]]){
        const A=at(p,l),B=at(p,r),C=at(q,r),E=at(q,l);
        const slope=rise*(1.146-.146*(p+q))/(long?run:inset);
        face(W,!long&&p===0?[A,C,E]:[A,B,C,E],long?0:sign*slope,1,long?sign*slope:0,tile,-10000);
      }
      const nx=long?0:sign,nz=long?sign:0;
      const A=at(end,l),B=at(end,r);
      face(W,[A,B,lower(B,.14),lower(A,.14)],nx,0,nz,edge);
      if(!D)continue;
      const C=at(.867,l),E=at(.867,r);
      face(D,[lower(A,.14),lower(B,.14),lower(B,.218),lower(A,.218)],nx,0,nz,trim);
      face(D,[lower(A,.218),lower(B,.218),lower(E,.218),lower(C,.218)],0,-1,0,timber);
      // Small bands of alternating barrel ends along the drip.
      const count=long?4:2;
      for(let j=0;j<count;j++){
        const b=l+(r-l)*(j+.5)/count,d=(r-l)*.064;
        const a1=at(end+.016,b-d),a2=at(end+.016,b+d);
        face(D,[lower(a1,.101),lower(a2,.101),lower(a2,-.024),lower(a1,-.024)],nx,0,nz,cap);
        face(D,[lower(a1,-.024),lower(a2,-.024),at(end-.151,b+d),at(end-.151,b-d)],0,1,0,cap);
      }
    }
    if(!long)continue;
    for(const side of sides){
      const f=(t,w,h)=>{
        const [x,y,z]=at(t,side);
        return [x+side*w,y+h,z-sign*w];
      };
      for(const [a,b] of [[0,.365],[.365,.75],[.75,end+.022]]){
        for(const s of sides){
          const u=.138*s;
          face(W,[f(a,u,.01),f(b,u,.01),f(b,0,.151),f(a,0,.151)],s*side,1,-s*sign,cap);
          face(W,[f(a,u,.028),f(b,u,.028),f(b,u,-.097),f(a,u,-.097)],s*side,0,-s*sign,edge);
        }
      }
      const t=end+.022;
      face(W,[f(t,-.138,-.092),f(t,.138,-.092),f(t,.138,.03),f(t,-.138,.03)],side,0,sign,edge);
      face(W,[f(t,-.138,.03),f(t,.138,.03),f(t,0,.151)],side,0,sign,cap);
    }
  }
  block(W,0,top-.056,0,span*2+.25,.19,.312,edge);
  block(W,0,top+.12,0,span*2+.41,.104,.248,cap);
  if(D){
    for(let j=-6;j<=6;j++){
      const u=j*span/7,l=u-.055,r=u+.055;
      for(const s of sides){
        face(D,[[l,top+.105,s*.171],[r,top+.105,s*.171],
          [r,top+.252,0],[l,top+.252,0]],0,1,s,edge);
      }
    }
    for(const s of sides)block(D,s*span,top+.175,0,.443,.154,.297,cap);
  }
  // Tall narrow vents with a dark flue. Vary both the weathering and
  // the cap. Their bases pass through the roof on the kitchen side.
  const a=1.603+.237*(seed%4),v=(g.front?1:-1)*2.579;
  const flue=seed%4===2?iron:timber;
  block(W,a,top-1.71,v,.394,2.402,.387,flue);
  block(W,a,top+.683,v,.44,.177,.428,seam);
  if(D){
    for(let k=0;k<4;k++)block(D,a,top-.927+k*.474,v,.449,.049,.447,seed%2?shade:stone);
    for(const s of sides)block(D,a+s*.146,top+.842,v,.08,.157,.299,iron);
    block(D,a,top+.991,v,.527,.088,.531,slab);
  }
}

function shed(g,wing,z1,z2,e){
  const {W,D,y,trim,paint,face,block}=g;
  const a=5.956,b=wing+.397,c=z1+.418,d=z2-.395;
  const h=x=>e-.31-.071*(x-6);
  const run=(l,r,from,to,lift,col,B)=>{
    const p=(u,v)=>[u,h(u)+lift,v];
    face(B,[p(l,from),p(r,from),p(r,to),p(l,to)],.071,1,0,col);
  };
  // Fill the narrow return between the low shed and the hip.
  const back=[[6.198,y+2.361,z1+.16],[6.509,y+2.361,z2-.16]];
  face(W,[...back,[6.509,e,z2-.16],[6.198,e,z1+.16]],1,0,0,paint);
  run(a,b,c,d,.049,stone,W);
  face(W,[[b,h(b)+.049,c],[b,h(b)+.049,d],[b,h(b)-.091,d],[b,h(b)-.091,c]],1,0,0,trim);
  for(const v of [c,d])face(W,[[a,h(a)+.049,v],[b,h(b)+.049,v],
    [b,h(b)-.091,v],[a,h(a)-.091,v]],0,0,v===c?1:-1,trim);
  if(!D)return;
  face(D,[[a,h(a)-.091,c],[b,h(b)-.091,c],[b,h(b)-.091,d],[a,h(a)-.091,d]],-.071,-1,0,umber);
  for(let j=0;j<17;j++){
    const z=d+(c-d)*(j+.5)/17;
    run(a,b,z-.036,z+.036,.111,ash,D);
  }
  block(D,b-.07,h(b)-.126,(c+d)*.5,.215,.087,c-d+.083,teal);
  const z=d+.549;
  block(D,b-.09,y-.615,z,.125,h(b)-y+.495,.121,teal);
  for(const u of [.59,1.94])block(D,b-.313,y+u,z,.533,.082,.161,iron);
}
