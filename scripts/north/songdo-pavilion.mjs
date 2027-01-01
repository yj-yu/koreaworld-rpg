// Kwandok Pavilion, Mount Janam. Spans recorded in DR010200053419
// are treated as centre distances. Heights, the placement in the trees and the
// loose steps behind the maru are interpretations of the available views.
import {PI,TAU,sin,cos,tint,mix,TEX} from './model-kit.mjs';

const signs=TEX.screen,paint=TEX.ryomyong,clay=TEX.rim;
const both=[-1,1],each=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
const X=6.85/2,Z=4.58/2,stone=0xb2aea1,ivory=0xe7e1cc;
const cedar=0x813d2c,oak=0x835d42,fern=0x335448,shadow=0x372722;
const paper=0xffffff,ink=0x39332f;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const area=(x,y,a,b)=>[uv(x,b),uv(a,b),uv(a,y),uv(x,y)];
const plaque=area(4,4,252,83),tablet=area(4,92,252,251);
const ends=area(4,4,252,65),band=area(4,72,252,117);
const daub=area(5,195,251,251),wood=area(174,5,252,157);
const grain=[wood[3],wood[0],wood[1],wood[2]],rock=area(4,165,252,252);
const high=([x,y,z],h)=>[x,y+h,z];
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function plane(x,z,w,d,y){
  return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
}
function strip(m,p,q,c,cell=0,art){
  each(p.length,i=>{
    const j=(i+1)%p.length;
    m.face(p[i],p[j],q[j],q[i],c,cell,art);
  });
}
function plate(m,x,z,w,d,y,t,c,top=c,cell=0,art){
  const a=plane(x,z,w,d,y),b=plane(x,z,w,d,t);
  strip(m,a,b,c,cell,art);
  if(top!=null)m.face(...b,top,cell,art);
}
function panel(m,x,z,w,b,t,c,cell=0,art){
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,cell,art);
}
function fan(m,loop,centre,c){
  each(loop.length,i=>m.tri(centre,loop[i],loop[(i+1)%loop.length],c));
}
function rotunda(x,z,r,y,n){
  return Array.from({length:n},(_,i)=>[x+cos(TAU*i/n)*r,y,z+sin(TAU*i/n)*r]);
}
function margins(m,w,d,fn){
  for(const s of both){
    m.frame(0,s*d/2,s>0?0:PI,()=>fn(w,s>0?0:2));
    m.frame(s*w/2,0,-s*PI/2,()=>fn(d,s>0?1:3));
  }
}

// Return courses meet the front and back at a diagonal. Only the exposed
// stone is tiled, so that no second floor competes with a higher step.
function terrace(m,w,d,iw,id,b,t,c){
  const rise=.04;
  m.tread(0,0,w,d,t);
  margins(m,w,d,(l,side)=>{
    const n=Math.ceil(l/1.44),inner=side%2?id:iw;
    for(let i=0;i<n;i++){
      const x=l*(i/n-.5),u=l*((i+1)/n-.5),j=.014;
      const y=t-rise;
      const sh=tint(c,1+.052*sin(i*73+side*3));
      panel(m,(u+x)/2,0,u-x,b,y,tint(sh,.85),clay,rock);
      const a=x+rise*(i===0?1:0),e=u-rise*(i===n-1?1:0);
      m.face([x,y,0],[u,y,0],[e,t,-rise],[a,t,-rise],tint(sh,1.11));
      const z=-(side%2?w-iw:d-id)/2;
      const f=inner*(i/n-.5),g=inner*((i+1)/n-.5);
      m.face([a,t,-rise],[e,t,-rise],[g,t,z],[f,t,z],sh,clay,rock);
      if(i)m.face([a-j,t+.018,-rise],[a+j,t+.018,-rise],[f+j,t+.018,z],[f-j,t+.018,z],0x807868);
    }
  });
}

// Real recesses in the stone below the floor. A return and a dark back
// remain visible when the visitor looks obliquely along the plinth.
function vent(m,mid,w,side){
  // Across the three available views the two centres span roughly
  // 0.37 of a bay. Keep the stone joint in the middle of the bay.
  const x=mid-side*w*.132;
  const v=.593,r=.066,shade=0x2d2925;
  const ring=(i,z)=>[x+r*cos(i*PI/4),v+r*sin(i*PI/4),z];
  const l=mid-w*.5,a=l+w,b=.416,t=.747;
  const p=[[a,v,0],[a,t,0],[x,t,0],[l,t,0],[l,v,0],[l,b,0],[x,b,0],[a,b,0]];
  each(8,i=>{
    const A=ring(i,0),B=ring(i+1,0),C=ring(i+1,-.116),D=ring(i,-.116);
    const paperUV=([u,y])=>uv(5+243*(u-l)/w,166+84*(t-y)/(t-b));
    const pts=[p[i],p[(i+1)%8],B,A];
    m.face(...pts,0xfffdf4,clay,pts.map(paperUV));
    m.face(A,B,C,D,tint(0x746956,.75-.31*sin((i+.5)*PI/4)));
    m.tri([x,v,-.116],D,C,shade);
  });
}
function maru(m){
  terrace(m,11.02,9.06,9.04,6.92,.014,.228,0xd2ccba);
  terrace(m,9.04,6.92,7.02,4.76,.228,.416,0xc4bfb3);
  margins(m,7.02,4.76,(w,side)=>{
    const n=side%2?2:3,span=side%2?2*Z:2*X;
    each(n,i=>{
      const x=span*((i+.5)/n-.5),d=span/n;
      for(const s of both)vent(m,x+s*d*.25,d/2,s);
      panel(m,x,.014,d-.018,.748,.941,0x793528,clay,grain);
      panel(m,x,.022,d-.016,.936,.98,oak,clay,grain);
    });
  });
  m.tread(0,0,7.04,4.78,.98);
  m.face(...plane(0,0,7.04,4.78,.944),0x352821);
  const rng=random(65);
  const board=(x,z,w,d,light,along=false)=>{
    m.face(...plane(x,z,w,d,.98),tint(0x91775d,light),clay,along?wood:grain);
  };
  for(const z of [-Z,0,Z])board(0,z,7.03,.175,.94);
  for(const s of both){
    for(const x of [-X,-X/3,X/3,X])board(x,s*Z/2,.174,Z-.2,.88+rng()*.18,true);
    each(3,j=>each(8,i=>{
      const d=(Z-.196)/8;
      const z=s*(.098+d*(i+.5)),x=(j-1)*2*X/3;
      board(x,z,2*X/3-.195,d-.016,.89+rng()*.18);
    }));
  }
  // Portable rear access leaves the whole row of front air holes exposed.
  for(const [z,b,t,w,d] of [[-3.039,.397,.604,1.56,.398],[-2.601,.397,.792,1.39,.484]]){
    plate(m,0,z,w,d,b,t,0x775439,0x9c7852,clay,grain);
    m.tread(0,z,w,d,t);
    for(const x of [-.47,.47])panel(m,x,z-d/2-.019,.075,t-.129,t-.046,0x523829);
  }
}

// Four-square at the foot, then eight planes at the timber joint.
function pier(m,x,z,back){
  const shape=(r,h,c)=>[[-r,r-c],[-r+c,r],[r-c,r],[r,r-c],[r,-r+c],[r-c,-r],[-r+c,-r],[-r,-r+c]]
    .map(([u,v])=>[x+u,h,z+v]);
  const rings=back?[[.232,.416,.036],[.226,.849,.054],[.188,1.02,.092]]:
    [[.245,.416,.032],[.238,.714,.032],[.207,.956,.115],[.19,1.808,.112]];
  let foot;
  for(let i=0;i<rings.length;i++){
    const r=shape(...rings[i]);
    if(i)strip(m,foot,r,i===1?0xa79f8f:i===2?0xa9a195:0xb6ae9f,clay,rock);
    else m.block((back?rotunda(x,z,.147,1.02,10):r).map(([a,,b])=>[a,b]),2.9);
    foot=r;
  }
  const b=back?1.02:1.808;
  fan(m,foot,[x,b,z],0xb7b1a1);
  let start=rotunda(x,z,.148,b,12);
  for(const [y,r,c]of [[b+.12,.145,0x68372e],[2.68,.124,0x7e3729],[2.83,.137,0x632721]]){
    const end=rotunda(x,z,r,y,12);
    strip(m,start,end,c,clay,wood);
    start=end;
  }
  plate(m,x,z,.362,.367,2.816,2.92,0x633228,0xa34d2e);
}
function tabletBoard(m){
  // Slight forward lean, a dark back and a raised edge around the white field.
  const x=.562,z=Z+.317,y=2.972;
  for(const u of [-.41,.41])m.beam([u,3.137,z-.084],[u,3.353,z-.228],.06,oak);
  const front=[[-x,y-.17,z-.046],[x,y-.17,z-.046],[x,y+.17,z+.067],[-x,y+.17,z+.067]];
  const back=front.map(([a,b,c])=>[a,b+.012,c-.086]);
  m.face(...front,paper,signs,plaque);strip(m,front,back,0x613727);m.face(...back,0x573321);
}

// One carved wing above each post. The colours stay at the ends of the
// purlins. A dark green centre and ash-grey undersides read at street level.
function wing(m,x){
  const shape=[[-.225,2.86],[.066,2.711],[.222,2.755],[.312,2.856],[.471,2.921],[.622,2.893],
    [.76,3.061],[.649,3.036],[.557,3.101],[.279,3.161],[.131,3.306],[-.225,3.303]];
  const face=s=>shape.map(([z,y])=>[x+s*.076,y,z]);
  const a=face(-1),b=face(1);
  strip(m,a,b,0xa3412b);
  for(const side of [a,b]){
    const tex=([,y,z])=>uv(6+(z+.225)*147,187-(y-2.71)*104);
    for(const [i,j,k]of [[0,1,2],[0,2,3],[0,3,11],[3,4,9],[4,5,7],[5,6,7],[4,7,8],[4,8,9],[9,10,11],[3,9,11]]){
      const p=[side[i],side[j],side[k]];
      m.tri(...p,paper,paint,p.map(tex));
    }
  }
  m.box(x,.248,.247,.491,3.113,3.266,0x5f3024);
  panel(m,x,.507,.235,3.116,3.283,paper,paint,area(163,124,222,185));
  // Painted end of the transverse member directly above the carved nose.
  m.box(x,.142,.248,.284,2.796,3.071,0x6f342a);
  panel(m,x,.305,.245,2.787,3.074,paper,paint,area(4,6,54,63));
  for(const y of [2.778,3.073])panel(m,x,.319,.276,y,y+.033,0x412728);
}
function beamFace(m,x,w,y,t,d,inside=false){
  m.frame(x,0,inside?PI:0,()=>{
    panel(m,0,d,w,y,t,paper,paint,ends);
    panel(m,0,d+.014,w-.036,y-.044,y,0x6a3526);
    panel(m,0,d+.026,w-.023,t,t+.069,paper,paint,band);
  });
}
function frame(m){
  for(const s of both){
    for(const x of [-X,-X/3,X/3,X])pier(m,x,s*Z,s<0&&Math.abs(x)<X);
    pier(m,s*X,0,false);
  }
  margins(m,2*X,2*Z,(l,side)=>{
    const n=side%2?2:3,d=l/n;
    const len=side%2?l-.36:l+.38;
    m.face(...plane(0,0,len,.336,2.896),0x373929);
    m.face(...plane(0,0,len,.336,3.214),0x3a453b);
    each(n,i=>{
      const x=d*(i+.5)-l/2;
      beamFace(m,x,d,2.889,3.138,.165);
      beamFace(m,x,d,2.889,3.138,.165,true);
      // A narrow red and gold line catches the underside of the lintel.
      m.beam([x-d/2,2.867,.169],[x+d/2,2.867,.169],.042,0xb68553);
      wing(m,x-d/2);
    });
    wing(m,l/2);
    m.beam([-l/2+.109,3.248,0],[l/2-.109,3.248,0],.117,0x435341,7);
  });
  // Open roof. Transverse ties carry the short posts beneath the collar beams.
  for(const s of both){
    const x=s*X/3;
    m.box(x,.013,.216,4.339,2.968,3.249,0x46533f);
    for(const a of both){
      m.frame(x,0,-a*PI/2,()=>panel(m,0,.127,4.22,2.997,3.237,paper,paint,ends));
      const z=1.305*a;
      m.box(x,z,.312,.433,3.21,3.412,0x763526);
      m.beam([x,3.39,z],[x,3.693,z],.185,0x8b4230,8);
      m.box(x,z,.338,.397,3.548,3.643,0x8e3f28);
      m.beam([x,3.456,z],[x,3.72,z+.312*a],.112,0x647454);
    }
    m.box(x,0,.234,3.22,3.6,3.827,fern);
    m.beam([x,3.8,0],[x,4.676,0],.185,0x7e352e,8);
    m.box(x,0,.314,.461,4.464,4.613,0x45503b);
  }
  for(const [z,y,d,len]of [[0,4.591,.194,4.72],[-1.344,3.827,.171,5.18],[1.344,3.827,.171,5.18]])
    m.beam([-len/2,y,z],[len/2,y,z],d,0x74382a,8);
  tabletBoard(m);
}

// The long eaves and both shorter returns share one hip profile.
// t=0 is the tile lip, t=1 the spring of the gable and t=2 the ridge.
const W=5.14,D=4.02,HIP=2.35;
const extent=(end,t)=>(end?D:W)-HIP*Math.min(1,t)-.265*Math.max(0,t-1);
function roofPoint(end,u,t){
  const p=Math.abs(u),tip=.068*p*p+.28*p**4;
  if(t>1){
    const a=t-1;
    return [extent(false,t)*u,4.033+.827*(.66*a+.34*a*a)+tip*(.51+.15*a*a),(D-HIP)*(1-a)];
  }
  const y=3.28+.753*(.34*t+.66*t*t)+tip*(1-.49*t);
  return [extent(end,t)*u,y,(end?W:D)-HIP*t-.091*(1-p*p)*(1-t)];
}
function pitch(m,end){
  const n=m.near?(end?12:16):4;
  const stops=m.near?[0,.242,.5,.758,1]:[0,.49,1];
  if(!end)stops.push(...(m.near?[1.36,1.71,2]:[2]));
  each(n,i=>{
    const l=i*2/n-1,r=(i+1)*2/n-1;
    let a=roofPoint(end,l,0),b=roofPoint(end,r,0);
    if(m.near){
      m.face(a,b,high(b,-.137),high(a,-.137),0x743727,paint,area(6,72,88,82));
      m.face(high(a,-.137),high(b,-.137),high(b,-.183),high(a,-.183),0xceb779);
    }
    for(let j=1;j<stops.length;j++){
      const c=roofPoint(end,r,stops[j]),d=roofPoint(end,l,stops[j]);
      if(m.near){
        m.face(a,b,c,d,tint(0xa9aca7,.98+.062*cos(i*7+j)),clay,area(4,5,stops[j]<=.5?66:35,77));
        const points=[a,b,c,d].map(p=>high(p,-.183));
        m.face(...points,0x4d5f4d);
      }else m.face(a,b,c,d,0x626464);
      a=d;b=c;
    }
  });
}
function caps(m,end){
  // Parallel cap tiles terminate at a hip. The centre runs continue to
  // the ridge, avoiding a radial fan of tile lines above the gable.
  const count=end?12:16;
  for(let i=-count;i<=count;i++){
    const x=i*.31,a=Math.abs(x),rng=random(56+i);
    let stop=Math.min(1,((end?D:W)-a-.071)/HIP);
    if(!end&&stop===1)stop=1+Math.min(1,(W-HIP-a-.071)/.265);
    const row=(t,lip=0)=>{
      const z=roofPoint(end,x/extent(end,t),t);
      const sample=(u,v)=>[x+u,z[1]+v,z[2]+lip];
      return [sample(-.076,-.01),sample(-.042,.078),sample(.042,.078),sample(.076,-.01)];
    };
    let p=row(0,.072);
    for(const n of [.29,.558,.79,1,1.37,1.69,2]){
      const last=n>=stop-.049,t=last?stop:n;
      const q=row(t);
      each(3,j=>{
        const k=135.8+10*j;
        m.face(p[j],p[j+1],q[j+1],q[j],tint(0xb5b4af,[.903,1.086,.79][j]*(.94+rng()*.09)),
          clay,area(k,5,k+10,last&&t<.21?29:54));
      });
      if(last)break;
      p=q;
    }
    const [,y,z]=roofPoint(end,x/extent(end,0),0);
    const w=.071;
    const edge=j=>[x+w*cos(TAU*j/8),y+.018+w*sin(TAU*j/8),z+.081];
    fan(m,Array.from({length:8},(_,j)=>edge(j)),[x,y+.018,z+.098],tint(ivory,.836+rng()*.149));
    if(i<count){
      // Undulating lip of the flat tile running between adjacent half pipes.
      const lip=(dx,h)=>{
        const p=roofPoint(end,(x+dx)/extent(end,0),0);
        return [p[0],p[1]+h,p[2]+.051];
      };
      const color=tint(0x938579,.871+rng()*.157);
      for(const d of [.052,.155]){
        const u=d+.103,v=d===.052?-.024:-.066,j=d===.052?-.066:-.024;
        m.face(lip(d,v),lip(u,j),lip(u,j-.034),lip(d,v-.034),color);
      }
    }
  }
}
function rafter(m,end){
  const n=end?24:32;
  each(n+1,i=>{
    const t=(i-n/2)*.31/extent(end,0);
    const a=high(roofPoint(end,t,0),-.177);
    const b=high(roofPoint(end,t,.417),-.269);
    const c=high(roofPoint(end,t,.792),-.255);
    const p=high(roofPoint(end,t,1),-.235);
    const green=i%3===1?0x495643:0x4a5042;
    m.beam(a,b,.139,green);
    m.beam(b,c,.136,0x384f42);
    m.beam(c,p,.132,green);
    panel(m,a[0],a[2]+.042,.14,a[1]-.074,a[1]+.061,paper,paint,area(161,123,223,187));
    if(end)return;
    const q=high(roofPoint(false,t,1.53),-.232);
    const r=high(roofPoint(false,t,2),-.257);
    m.beam(p,q,.126,0x8e8972);m.beam(q,r,.126,0x817e66);
  });
  // Members at the four corners draw the weight back onto the piers.
  if(!end)for(const s of both){
    const p=[0,.397,.706,1].map(t=>high(roofPoint(false,s,t),-.24));
    each(3,i=>m.beam(p[i],p[i+1],.206,fern));
  }
}
function gable(m,s){
  m.frame(0,0,-s*PI/2,()=>{
    const w=D-HIP;
    const feet=[-1,-.5,0,.5,1].map(u=>high(roofPoint(true,u,1),-.178));
    const verge=t=>{
      const [x,y,z]=roofPoint(false,1,t);
      return [z,y-.152,x-.084];
    };
    const center=[0,4.377,W-HIP-.135];
    const a=(z,t)=>[z*t[0],t[1],t[2]];
    const fanPoints=[...feet,...[1,1.36,1.71].map(t=>verge(t)),verge(2),
      ...[1.71,1.36,1].map(t=>a(-1,verge(t)))];
    const skin=([u,y])=>uv(8+(u/w+1)*119,249-(y-3.8)*47);
    each(fanPoints.length,i=>{
      const v=[center,fanPoints[i],fanPoints[(i+1)%fanPoints.length]];
      m.tri(...v,ivory,paint,v.map(skin));
    });
    if(!m.near)return;
    m.beam([-w,3.988,W-HIP],[w,3.988,W-HIP],.123,0x723522);
    for(const sig of both){
      let b=a(sig,verge(1));
      const lift=([x,y,z])=>[x,y+.021,z+.095];
      for(const t of [1.36,1.71,2]){
        const c=a(sig,verge(t));
        m.beam(lift(b),lift(c),.162,0x752f24);
        const q=mix(b,c,.51);
        panel(m,q[0],q[2]+.194,.12,q[1]-.048,q[1]+.062,paper,paint,area(161,123,223,187));
        b=c;
      }
    }
    // Short cap course, with a small rise at each end above the white cheek.
    let p;
    for(const u of [-1,-.72,-.37,0,.37,.72,1]){
      const r=high(roofPoint(true,u,1),.026);
      if(p)m.beam(p,r,.117,0x51514d,6);
      p=r;
    }
  });
}
function ridge(m,rows,u,w){
  let prev;
  for(const [p,h]of rows){
    const q=(s,t)=>[p[0]+u[0]*w*s,p[1]+t,p[2]+u[1]*w*s];
    const a=[q(-1,-.036),q(1,-.036),q(.81,h-.056),q(-.81,h-.056)];
    const b=[q(-1.14,h-.054),q(1.14,h-.054),q(.98,h+.018),q(-.98,h+.018)];
    if(!prev||p===rows[rows.length-1][0]){
      m.face(...a,ivory);m.face(...b,0x454a47);
    }
    if(prev){
      const [left,right]=prev;
      for(const [i,j]of [[1,2],[3,0]]){
        m.face(left[i],left[j],a[j],a[i],0xf0ede7,clay,rock);
        m.face(right[i],right[j],b[j],b[i],0x535652);
      }
      m.face(right[2],right[3],b[3],b[2],0x444842);
    }
    prev=[a,b];
  }
}
function rooftop(m){
  for(const s of both){
    for(const end of [false,true]){
      m.frame(0,0,end?-s*PI/2:s>0?0:PI,()=>{
        pitch(m,end);
        if(m.near){caps(m,end);rafter(m,end);}
      });
    }
    gable(m,s);
  }
  if(!m.near){
    for(const s of both)for(const k of both){
      const p=[0,.49,1].map(t=>roofPoint(false,s,t).map((v,i)=>i===2?k*v:v));
      for(let j=0;j<2;j++)m.beam(high(p[j],.032),high(p[j+1],.032),.139,0xcdccbd);
    }
    for(const s of both)m.beam([0,4.944,0],[s*2.6,5.273,0],.237,ivory);
    return;
  }
  for(const side of both)for(const sign of both){
    const runs=[0,.17,.4,.67,.88,1,1.36,1.71,1.935,2];
    const strip=runs.map(t=>{
      const [x,y,z]=roofPoint(false,side,t);
      const h=.193+.045*cos(PI*t)+.108*Math.max(0,t-1.83)*5;
      return [[x,y,z*sign],h];
    });
    ridge(m,strip,[side*.707,-sign*.707],.132);
    m.frame(side*W,sign*D,-Math.atan2(side,sign),()=>{
      panel(m,0,.027,.227,3.271,3.493,0x45302a);
      panel(m,0,.048,.201,3.284,3.481,paper,paint,area(161,123,223,187));
    });
  }
  const row=[];
  for(const a of [-1,-.923,-.721,-.49,-.238,0,.238,.49,.721,.923,1]){
    row.push([roofPoint(false,a,2),.224+.132*Math.abs(a)**8]);
  }
  ridge(m,row,[0,1],.147);
}

function distant(m){
  plate(m,0,0,11.02,9.06,-.15,.228,stone);
  plate(m,0,0,9.04,6.92,.197,.416,stone);
  plate(m,0,0,7.02,4.76,.413,.744,ivory);
  plate(m,0,0,7.023,4.76,.74,.98,cedar,oak);
  for(const s of both){
    for(const x of [-X,-X/3,X/3,X]){
      const back=s<0&&Math.abs(x)<X;
      if(!back)plate(m,x,Z*s,.4,.4,.416,1.81,stone);
      plate(m,x,Z*s,.247,.247,back?.952:1.79,2.923,cedar,null);
    }
    plate(m,X*s,0,.4,.4,.416,1.81,stone);
    plate(m,X*s,0,.247,.247,1.79,2.923,cedar,null);
  }
  margins(m,2*X,2*Z,(l,side)=>{
    m.beam([-l/2,3.052,0],[l/2,3.052,0],.357,fern);
  });
  panel(m,0,Z+.235,1.11,2.812,3.152,paper,signs,plaque);
}



// A shallow apron of mixed sand and loam with low tufts beside stones.
// The small level changes follow the winter surface rather than fighting it.
const pathAngle=Math.atan2(.5,.72);
function pathPoint(t,u){
  return [12+t*sin(pathAngle)+u*cos(pathAngle),-11.76-t*cos(pathAngle)+u*sin(pathAngle)];
}
function grass(m,x,y,z,rng,shade=false){
  const a=rng()*TAU,b=.053+rng()*.042;
  const height=.126+.161*rng();
  for(let j=0;j<5;j++){
    const v=a+j*2.42,u=cos(v),w=sin(v),r=.082+rng()*.173;
    const p=[x+b*(.46*u-w),y-.072,z+b*(.46*w+u)];
    const q=[x+b*(.46*u+w),y-.072,z+b*(.46*w-u)];
    const tip=[x+u*r,y+height*(.68+rng()*.31),z+w*r];
    m.tri(p,tip,q,tint(shade?0x6f813e:0x90934b,.82+.32*rng()));
  }
}
function court(m){
  m.tread(0,.26,16.16,14.46,.04);
  const rim=[[-12.86,6.61],[-10.22,8.24],[-7.83,9.86],[-4.38,10.46],[-.79,10.12],
    [3.34,9.32],[6.93,8.27],[10.3,7.17],[11.34,4.64],[11.89,1.37],[11.16,-3.06],
    [10.07,-5.39],pathPoint(-.983,1.16),pathPoint(-.983,-1.16),[6.21,-8.63],[1.18,-7.36],
    [-3.54,-7.69],[-7.22,-8.94],[-10.6,-7.98],[-12.12,-5.28],[-12.92,-2.74],[-12.41,1.94]];
  const rng=random(843),bank=[];
  each(rim.length,i=>{
    const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length];
    const n=i===12?1:Math.ceil(Math.hypot(x-u,z-v)/.68);
    each(n,j=>{
      const t=j/n,a=x+t*(u-x),b=z+t*(v-z);
      const r=i===12||!j?1:.973+.051*rng();
      const inner=[a*.566,.04,b*.566],sand=[a*r,.04,b*r];
      const leaf=1.011+.044*rng();
      const lip=[a*r*leaf,.02,b*r*leaf];
      const outside=[lip[0]*1.042,-.247,lip[2]*1.055];
      bank.push({inner,sand,lip,outside,gate:i===12});
      if((a<-7.57||a>6.2||b<-7.2)&&i!==12&&i!==13&&rng()>.467){
        const shaded=Math.abs(b)<3||a<-8;
        m.turf(()=>grass(m,lip[0],.018,lip[2],rng,shaded));
      }
    });
  });
  each(bank.length,i=>{
    const a=bank[i],b=bank[(i+1)%bank.length];
    const c=tint(0xe3d8c3,.975+rng()*.038);
    m.tri(a.inner,b.inner,[0,.04,0],0xe1d3bb,clay,[rock[0],rock[1],rock[2]]);
    m.face(a.sand,b.sand,b.inner,a.inner,c,clay,rock);
    if(!a.gate)m.turf(()=>{
      m.face(a.lip,b.lip,b.sand,a.sand,tint(0xb7a078,.82+.216*rng()),clay,rock);
      m.face(a.outside,b.outside,b.lip,a.lip,tint(0x978650,.79+.245*rng()),clay,rock);
    });
  });
  // The join is only one shallow rise between the sandstone and the sand.
  m.frame(-4.13,7.636,-.132,()=>{
    m.tread(0,0,3.99,4.68,.064);
    each(8,j=>{
      const n=j%2?6:5;
      each(n,i=>{
        const w=(j%2&&(!i||i===5))?.383:.789;
        const x=j%2?(i===0?-1.799:i===5?1.799:(i-2.5)*.8):(i-2)*.8;
        const z=(j-3.5)*.586;
        m.face(...plane(x,z,w-.012,.567,.064),tint(0xdacdb8,.94+rng()*.1),clay,rock);
      });
    });
  });
  for(let i=0;i<17;i++){
    const x=(i-8)*.65;
    m.face(...plane(x+.14,4.79,.628,.47,.058),tint(0xd7c9b1,.94+rng()*.1),clay,rock);
  }
  for(let i=0;i<12;i++){
    m.face(...plane(-5.781,.087+(i-5.5)*.772,.49,.748,.065),tint(0xc2b6a3,.96+rng()*.12),clay,rock);
  }
}
function marker(m){
  m.frame(-6.74,5.385,-.203,()=>{
    m.rect(0,0,1.19,.357,1.878);
    m.rect(0,0,1.38,.576,.17);
    plate(m,0,0,1.4,.588,-.038,.162,0xb0aa9b,0xd4ccbc,clay,rock);
    let a=plane(0,0,.896,.406,.153);
    for(const [w,d,h]of [[.896,.408,.241],[.576,.315,.598],[.972,.344,1.016]]){
      const b=plane(0,0,w,d,h);
      strip(m,a,b,0xbab5a5,clay,rock);a=b;
    }
    for(const side of both)for(const h of [-1,1]){
      const p=[0,.61+.182*h,.2],q=[.184*side,.61,.204];
      m.beam(p,q,.041,0x615f55);m.beam(high(p,.027),high(q,.027),.031,ivory);
    }
    const lower=plane(0,0,1.202,.333,1.012),upper=plane(0,0,1.202,.333,1.811);
    const top=plane(0,0,1.115,.287,1.862);
    strip(m,lower,upper,0xbdb9ae,clay,rock);
    strip(m,upper,top,0xccc8bc);
    m.face(...top,0xe6e0d4);
    m.face(...lower,0x8e897b);
    panel(m,0,.188,1.167,1.026,1.793,paper,signs,tablet);
  });
  m.frame(-7.83,5.73,-.32,()=>{
    m.rect(0,0,.18,.177,.731);
    plate(m,0,0,.178,.175,-.012,.716,0xbfb8a6,0xc6bda5,clay,rock);
    plate(m,0,0,.155,.152,.694,.745,0xb7b09e);
  });
}
function seats(m){
  const c=0xb7b5a6;
  function bench(x,z,theta,len=1.88){
    m.frame(x,z,theta,()=>{
      m.rect(0,0,len,.465,.56);
      for(const s of both){
        plate(m,s*len*.323,0,.235,.329,-.077,.375,0x979384,0xaaa797,clay,rock);
        plate(m,s*len*.323,0,.31,.394,.273,.379,0xa8a595,null,clay,rock);
      }
      plate(m,0,0,len,.464,.349,.472,c,0xd5d3c6,clay,rock);
      m.face(...plane(0,0,len,.464,.349),0x817e73);
    });
  }
  bench(-10.835,-1.24,PI/2,2.095);
  bench(-8.419,-1.24,PI/2,2.095);
  bench(-7.783,-7.208,.012,2.43);
  bench(9.371,2.547,1.252,2.24);
  m.frame(-9.634,-1.24,0,()=>{
    m.rect(0,0,.946,1.887,.819);
    for(const z of [-.576,.576]){
      const sections=[[-.026,.304],[.106,.266],[.578,.173],[.729,.309]];
      let p;
      for(const [h,r]of sections){
        const q=rotunda(0,z,r,h,8);
        if(p)strip(m,p,q,c,clay,rock);
        p=q;
      }
    }
    plate(m,0,0,.967,1.902,.693,.815,0xbab4a4,0xd3cfc3,clay,rock);
    m.face(...plane(0,0,.967,1.902,.693),0x858170);
  });
}

// A few broad slabs at the lookout. Narrow facets round their edges but
// the clear walking parts remain level at the authored centimetre heights.
function outcrop(m){
  m.frame(3.874,-9.083,.119,()=>{
    const edge=(w,d,h,k)=>{
      const u=w/2,v=d/2;
      return [[-u+k,h,v],[u-k,h,v],[u,h,v-k],[u,h,-v+k],
        [u-k,h,-v],[-u+k,h,-v],[-u,h,-v+k],[-u,h,v-k]];
    };
    for(const [w,d,b,t,c]of [[4.02,3.85,-.914,.184,0xaaa495],[3.391,2.806,.172,.368,0xbcb8a7],[2.709,1.881,.34,.501,0xb9b3a9]]){
      const q=edge(w,d,t-.054,.32),r=edge(w-.18,d-.159,t,.312);
      strip(m,edge(w+.136,d+.091,b,.404),q,tint(c,.8),clay,rock);
      strip(m,q,r,c,clay,rock);
      each(8,i=>m.tri(r[i],r[(i+1)%8],[.075,t,.03],tint(c,1.037+.032*cos(i*8)),clay,[rock[0],rock[1],rock[2]]));
      m.tread(0,0,w-.205,d-.217,t);
    }
    for(const p of [[[-1.044,-.415],[-.64,-.159],[-.518,-.161],[-.19,.215]],
      [[.786,.756],[.581,.489],[.574,.267],[.121,-.126]]]){
      each(p.length-1,i=>{
        const [x,z]=p[i],[u,v]=p[i+1];
        m.face([x,.523,z],[u,.523,v],[u+.03,.523,v],[x+.038,.523,z],0x897d69);
      });
    }
  });
}
// Small courses along the open side of the path. They sit below the
// stepping surface, leaving the whole width of the flight clear.
function retaining(m,len,y,seed){
  const rng=random(seed*719);
  const blocks=Math.ceil(len/.57);
  each(3,j=>{
    const n=blocks+j%2,t=y-.025-j*.271,b=t-.259;
    each(n,i=>{
      const a=(i/n-.5)*len+.009,v=((i+1)/n-.5)*len-.009;
      const d=.039+j*.018+.031*rng(),k=d+.027;
      const c=tint(0xa69d89,.741+.19*rng());
      m.face([a,b,k],[v,b,k],[v-.019,t,d],[a+.017,t,d],c,clay,rock);
      m.face([a+.017,t,d],[v-.019,t,d],[v-.034,t+.019,0],[a+.029,t+.019,0],tint(c,1.176));
    });
  });
}
function hillside(m){
  // Three stretches of footpath separated by long stone landings.
  // Distances follow the interpolated terrain towards the old quarter.
  const marks=[-.983,.68,1.18,1.68,2.21,2.718,3.782,5.629,7.475,9.336,
    10.482,11.005,11.512,12.019,12.504,12.825,13.116,13.405,13.709,14,14.294,14.575,14.809,14.996];
  m.frame(12,-11.76,pathAngle,()=>{
    for(let i=0;i<marks.length-1;i++){
      const t=marks[i],u=marks[i+1],y=i===22?-3.931:.04-i*.18-Math.max(0,i-13)*.0064,z=-(t+u)*.5,len=u-t;
      const c=tint(0xc0b6a0,.92+.07*sin(i*18));
      m.tread(0,z,2.32,len+.008,y);
      const seam=.194*sin(i*3.11);
      for(const s of both){
        const x=(1.16*s+seam)*.5,w=1.153-s*seam;
        const n=Math.ceil(len/.751);
        each(n,j=>{
          const h=z+len*((j+.5)/n-.5);
          const tone=1.056+.027*s+.042*sin(i*5+s+j*6.7);
          m.face(...plane(x,h,w,len/n,y),tint(c,tone),clay,rock);
          if(j)m.face(...plane(x,h-len/n*.5,w,.033,y+.017),0x766849);
        });
        panel(m,x,-u,w,y-(i===marks.length-2?.54:.22),y,tint(c,.837),clay,rock);
        m.frame(1.157*s,z,-s*PI/2,()=>{
          panel(m,0,0,len,y-.961,y,tint(c,.731),clay,rock);
          if(i>=5&&i<=12&&s===-1)retaining(m,len,y,i);
        });
      }
    }
    // Measured against the same triangulated slope as the stone courses.
    const bank=[[0,-.35,-.7,-1.05,-1.4,-1.75,-1.94,-2.04,-2.13,-2.23,-2.33,-2.68,-3.04,-3.4,-3.76,-4.15],
      [0,-.30,-.65,-.91,-1.01,-1.10,-1.2,-1.3,-1.40,-1.49,-1.59,-1.91,-2.27,-2.83,-3.44,-4.05]];
    const rng=random(1780);
    m.turf(()=>bank.forEach((side,j)=>side.forEach((h,i)=>{
      if(rng()>.32)grass(m,j?1.5:-1.5,h,-i,rng,true);
    })));
  });
}

// Irregular split granite, with darker planes down towards the hollow.
function boulder(m,x,z,b,w,d,h,k){
  const rng=random(k*191),n=7,phase=k*.716;
  const radii=Array.from({length:n},()=>.89+.12*rng());
  const tier=(t,r,edge,shake)=>radii.map((s,i)=>{
    const a=phase+i*TAU/n+edge;
    return [x+w*(r*s*cos(a)+.09*t),b+h*(t+(rng()-.5)*shake),z+d*(r*s*sin(a)-.075*t)];
  });
  const base=tier(-.8,1,0,.14),waist=tier(.433,1,.015,.34),tip=tier(.873,.75,.136,.13);
  const stone=tint(0xb3aa98,.925+rng()*.14);
  strip(m,base,waist,tint(stone,.789),clay,rock);
  each(n,i=>{
    const a=(i+1)%n;
    m.face(waist[i],waist[a],tip[a],tip[i],tint(stone,.845+rng()*.153),clay,rock);
    m.tri(tip[i],tip[a],[x,b+h,z],tint(stone,1.009+rng()*.12),clay,[rock[0],rock[1],rock[3]]);
  });
  m.block(waist.map(([a,,c])=>[a,c]),b+h);
}
function granite(m){
  const stones=[
    [-8.91,4.613,0,1.113,.807,1.05],[-8.81,3.704,0,.971,.554,.571],
    [-9.827,5.581,0,.842,.739,.854],[-10.99,5.261,.03,.733,.629,.739],
    [-10.854,3.774,0,.847,.717,.634],[-11.503,2.858,-.122,.66,.626,.87],
    [-7.96,4.94,.02,.503,.392,.534],[-10.017,6.449,0,.552,.338,.379],
    [10.88,.435,0,.836,.697,.732],[11.915,.162,0,.812,.597,.994],[12.6,1.617,0,.88,.793,.617],
    [10.569,-.386,0,.518,.513,.481],
    [1.574,-9.541,-.26,.733,1.331,.665],[1.191,-11.27,-.675,1.344,.976,.916],
    [2.79,-11.693,-.638,.952,.819,1.03],[4.689,-11.563,-.614,1.506,.821,.89],
    [5.95,-10.579,-.262,.746,.852,.617],[6.36,-11.62,-.438,.926,.706,.827],
    [7.772,-13.931,-.418,1.891,1.722,1.28],[9.326,-13.262,-.903,1.286,1.077,1.336],
    [6.426,-14.319,-.416,1.084,.811,.952],[10.558,-15.615,-1.653,1.52,1.792,1.564],
    [11.088,-17.683,-2.717,1.417,1.353,1.557],
    [15.931,-11.635,-.852,1.351,1.298,1.521],[16.729,-12.959,-1.123,1.242,.81,1.392],
    [17.03,-10.216,-.589,1.235,1.13,.866],
    [20.514,-17.541,-1.849,1.266,1.04,1.314],[21.847,-18.339,-2.039,1.282,1.354,1.456],
    [17.094,-23.483,-3.866,1.064,.711,1.279],[16.107,-22.441,-3.638,1.331,1.289,1.28]];
  stones.forEach((p,i)=>boulder(m,...p,i+1));
}

function crown(m,centre,w,d,h,col,seed,light=false){
  const a0=seed*3.66,rng=random(seed*43),n=light?5:7;
  const [x,y,z]=centre;
  const edge=Array.from({length:n},(_,i)=>{
    const a=a0+TAU*i/n,r=.79+rng()*.367;
    return [x+r*w*cos(a),y+h*(.082+.32*rng()),z+r*d*sin(a)];
  });
  const peak=[x+.148*w,y+h,z-.124*d];
  const low=[x-.081*w,y-h*.171,z+.078*d];
  if(light){
    fan(m,edge,low,tint(col,.68));
    fan(m,edge,peak,col);return;
  }
  const rim=edge.map(p=>high(mix(p,peak,.44),h*(.121+rng()*.208)));
  each(n,i=>{
    const j=(i+1)%n;
    m.tri(low,edge[j],edge[i],tint(col,.62+.129*rng()));
    m.face(edge[i],edge[j],rim[j],rim[i],tint(col,.784+rng()*.247));
    m.tri(rim[i],rim[j],peak,tint(col,1.047+rng()*.162));
    if(w>.876&&i%2){
      // A smaller spray extends past the dark lower edge of a bough.
      const l=mix(edge[i],edge[j],.507);
      const v=high(mix(centre,l,1.32),h*(.028+.15*sin(i+seed)));
      const u=high(mix(centre,l,1.058),h*.455);
      m.tri(edge[i],v,edge[j],tint(col,.675));
      m.tri(edge[i],u,v,tint(col,.927));
      m.tri(v,u,edge[j],tint(col,1.074));
    }
  });
}
function pine(m,x,z,b,h,k){
  const rng=random(734+k);
  const trunk=0x654539;
  const p=(t,r,a)=>[x+r*cos(a),b+t*h,z+r*sin(a)];
  const a=.561+k*2.15;
  const root=p(-.089,0,a),turn=p(.353,h*.059,a),bend=p(.561,h*.033,a-.86);
  const stem=p(.826,h*.112,a+.39);
  const top=p(.943,h*.147,a+.165);
  m.beam(root,turn,h*.057,trunk,6);
  m.beam(turn,bend,h*.049,0x5e4338,5);
  m.beam(bend,stem,h*.038,trunk,5);
  m.beam(stem,top,h*.024,trunk,5);
  m.rect(x+.114*cos(a),z+.114*sin(a),.552,.539,b+2.18);
  for(let i=0;i<6;i++){
    const t=i*.121+.195,theta=k+i*2.36;
    const base=i<3?mix(turn,bend,t+.12):mix(bend,stem,t-.09);
    const u=(.323-i*.025+rng()*.038)*h;
    const leaf=[base[0]+u*cos(theta),base[1]+h*(.064+rng()*.13),base[2]+u*sin(theta)];
    const elbow=high(mix(base,leaf,.517),-h*.056);
    m.beam(base,elbow,h*.022,trunk,5);
    m.beam(elbow,leaf,h*.014,0x6d4e38);
    const fork=[leaf[0]+.094*h*sin(theta),leaf[1]-.084*h,leaf[2]-.138*h*cos(theta)];
    m.beam(elbow,fork,.078,trunk,3);
    const c=tint(0x41623c,.887+rng()*.239);
    crown(m,leaf,h*(.211-.012*i),h*.168,.113*h,c,k*9+i);
    crown(m,fork,h*.131,h*.102,h*.077,tint(c,.957),k*22+i);
  }
  crown(m,top,h*.225,h*.198,h*.118,0x48683c,k*13);
  for(let i=0;i<4;i++)m.beam(p(.084,.086,i*1.6),p(k>29?-.106:-.072,h*.161,i*1.6),h*.026,trunk);
}
function zelkova(m,x,z,b,h,k){
  const rng=random(k*317),root=[x,b-.422,z],bend=[x-.136,b+h*.219,z+.101],yoke=[x+.245,b+h*.387,z-.132];
  const bark=0x66594a;
  m.beam(root,bend,h*.068,bark,7);m.beam(bend,yoke,h*.052,0x5d5143,7);
  m.rect(x,z,h*.079,h*.079,b+2.49);
  for(let i=0;i<6;i++){
    const a=i*2.4+k,r=(.123+.096*rng())*h;
    const source=mix(bend,yoke,.22+i*.139);
    const fork=[x+r*cos(a),b+h*(.429+rng()*.195),z+r*sin(a)];
    m.beam(source,fork,h*.028,bark,5);
    for(const s of both){
      const t=a+s*(.529+rng()*.536),u=.127*h;
      const branch=[fork[0]+u*cos(t),fork[1]+h*(.142+rng()*.166),fork[2]+u*sin(t)];
      m.beam(fork,branch,h*.016,bark);
      for(let j=0;j<3;j++){
        const theta=t+j*1.39,rad=h*(.072+rng()*.129);
        const tip=[branch[0]+rad*cos(theta),branch[1]+h*(.035+rng()*.141),branch[2]+rad*sin(theta)];
        m.beam(branch,tip,h*.008,0x514439,3);
        const end=high(mix(branch,tip,1.37),-.11*h);
        m.beam(mix(branch,tip,.618),end,.037,bark);
      }
      const colour=tint(0x5f813b,.912+.214*rng());
      const seed=k*26+2*i+(s+1)/2;
      m.foliage(()=>crown(m,high(branch,-h*.063),h*.21,h*.197,h*.187,colour,seed));
    }
  }
  for(let i=0;i<7;i++)m.beam([x,b+.275,z],[x+h*.124*cos(i*.914),b-.081,z+h*.124*sin(i*.914)],h*.024,bark);
}
function grove(m){
  pine(m,-12.42,-4.18,0,5.89,3);
  pine(m,-7.41,-9.61,0,6.32,7);
  pine(m,3.82,-16.41,-.398,6.36,48);
  pine(m,14.67,-4.3,0,5.22,32);
  pine(m,11.66,1.42,0,6.38,11);
  pine(m,13.72,7.67,0,5.24,19);
  pine(m,16.43,-9.37,-.19,5.46,12);
  pine(m,12.27,-19.73,-2.47,5.42,21);
  pine(m,22.65,-20.856,-3.23,5.88,37);
  pine(m,19.66,-28.36,-6.13,5.67,34);
  zelkova(m,-10.48,4.26,0,7.79,14);
  zelkova(m,-3.47,-12.45,-.26,7.19,9);
  for(const [x,z,y,h,k]of [[-11.51,5.98,.045,.766,1],[-9.41,3.164,.082,.59,7],[-11.86,2.153,.08,.617,18],
    [10.91,-.614,.249,.823,8],[12.47,.711,.12,1.087,3],[12.85,1.939,.15,.46,6],[8.073,-14.14,.67,.783,19],
    [11.26,-16.77,-1.51,.71,26],[17.61,-11.43,-.592,.869,41],[20.92,-17.54,-.722,.724,43]]){
    crown(m,[x,y,z],h,.823*h,.61*h,tint(0x5b723e,.95+.12*cos(k*5)),k*3);
  }
}
function silhouette(m){
  for(const [x,z,b,h,k]of [[-10.48,4.26,0,7.79,14],[11.66,1.42,0,6.38,11],[-7.41,-9.61,0,6.32,7]]){
    m.beam([x,b-.34,z],[x+.309,b+.857*h,z],.303,0x614b38);
    for(const s of both){
      const leafy=k===14,draw=()=>crown(m,[x+s*h*.112,b+h*(s===1?.62:.457),z+s*.552],
        h*.298,h*.28,h*(leafy?.332:.206),leafy?0x66863d:0x465f38,k+s,true);
      if(leafy)m.foliage(draw);else draw();
    }
  }
  m.face(...plane(0,0,18,14,.04),0xc5b59a);
}

export function kwandok(m){
  if(m.near){
    court(m);
    maru(m);
    frame(m);
    marker(m);
    seats(m);
    outcrop(m);
    hillside(m);
    granite(m);
    grove(m);
  }else{
    distant(m);
    silhouette(m);
  }
  rooftop(m);
}
