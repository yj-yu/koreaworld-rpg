// Freestanding cast figures. The proportions follow front and oblique views.
// Depth, the hidden folds, hands and rear profiles are sculptural estimates.
import { add, diff, scale, mix, sin, cos, PI, TAU, hypot, abs, max, min, tint } from './model-kit.mjs';
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=p=>scale(p,1/(hypot(...p)||1));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const bronze=0x9b5739, high=0xaf704d, low=0x713b29, dark=0x472318;

// This contiguous, untextured portion of the mesh reuses its UV words for
// octahedral normals. Average only across gentle curves, retaining sharp hems.
export function burnish(m,start) {
  m.shine=start/6;
  const faces=[], at=new Map(), a=m.data;
  for(let i=start;i<a.length;i+=18) {
    const p=a.slice(i,i+3), q=a.slice(i+6,i+9), r=a.slice(i+12,i+15);
    const n=unit(cross(diff(q,p),diff(r,p)));
    for(let k=i;k<i+18;k+=6) {
      const key=[a[k],a[k+1],a[k+2]].map(v=>Math.round(v*1000)).join(',');
      if(!at.has(key))at.set(key,[]);
      const bucket=at.get(key);
      bucket.push(n);
      faces.push([k,n,bucket]);
    }
  }
  for(const [k,n,others] of faces) {
    let v=[0,0,0];
    for(const b of others)if(dot(n,b)>.67)v=add(v,b);
    const [x,y,z]=scale(v,1/(abs(v[0])+abs(v[1])+abs(v[2])||1));
    a[k+4]=.5+.5*(z<0?(1-abs(y))*(x<0?-1:1):x);
    a[k+5]=.5+.5*(z<0?(1-abs(x))*(y<0?-1:1):y);
  }
}

function shell(m,rows,c,closed=true) {
  for(let k=1;k<rows.length;k++) {
    const a=rows[k-1],b=rows[k];
    for(let i=0;i<a.length-(closed?0:1);i++) {
      const j=(i+1)%a.length;
      m.face(a[i],a[j],b[j],b[i],typeof c==='function'?c(k,i):c);
    }
  }
}
// Cross sections are ordered from the shoes up. The optional field at
// the end of a section pinches seams or pulls the cloth away from the body.
function profile(m,c,list,n=m.near?18:8) {
  const rows=list.map(([y,x,z,w,d,warp])=>Array.from({length:n},(_,i)=>{
    const a=i*TAU/n, p=[x+sin(a)*w,y,z+cos(a)*d];
    return warp?warp(p,a):p;
  }));
  shell(m,rows,c);
  return rows;
}
function oval(m,c,x,y,z,w,h,d,n=10,l=6) {
  profile(m,c,Array.from({length:l+1},(_,i)=>{
    const a=i*PI/l-PI/2;
    return [y+h*sin(a),x,z,w*cos(a),d*cos(a)];
  }),n);
}
// A moving plane along the limb keeps the sleeve cuff perpendicular at
// the wrist. Its unbroken edge also works for piping, glasses and fingers.
function sweep(m,c,list,n=m.near?10:6) {
  let right;
  const rows=list.map((q,i)=>{
    const p=q.slice(0,3),axis=unit(diff((list[i+1]||q).slice(0,3),(list[i-1]||q).slice(0,3)));
    if(!right)right=abs(axis[0])<.86?[1,0,0]:[0,0,1];
    const front=unit(cross(right,axis));
    right=cross(axis,front);
    return Array.from({length:n},(_,j)=>{
      const a=j*TAU/n;
      return add(p,add(scale(right,sin(a)*q[3]),scale(front,cos(a)*(q[4]??q[3]))));
    });
  });
  shell(m,rows,c);
  for(const i of [0,rows.length-1]){
    const row=rows[i],p=list[i].slice(0,3);
    for(let j=0;j<n;j++)m.tri(p,row[(j+(i?1:0))%n],row[(j+(i?0:1))%n],c);
  }
}
function line(m,c,w,pts,n=5) { sweep(m,c,pts.map(p=>[...p,w]),n); }
function flap(m,c,pts,t=.08) {
  const back=pts.map(p=>add(p,[0,0,-t]));
  for(let i=2;i<pts.length;i++) {
    m.tri(pts[0],pts[i-1],pts[i],c);
    m.tri(back[0],back[i],back[i-1],low);
  }
  shell(m,[back,pts],tint(c,.82));
}

function head(m,parka) {
  const rx=parka?1.12:1.02, z=.16;
  profile(m,low,[[17.7,0,-.12,1.12,1.04],[18.86,0,0,.95,.92],[19.76,0,.04,.89,.87]]);
  // The cheeks, orbits and mouth are part of the same loft as the jaw.
  const plane=([x,y,v],a)=>{
    const q=(u,h,w,d)=>Math.exp(-(((abs(x)-u)/w)**2+((y-h)/d)**2));
    if(cos(a)>0)v+=(.14*q(.55,20.04,.32,.26)-.096*q(.45,20.48,.28,.16)
      +.092*q(.48,20.75,.35,.13)+.11*q(0,19.62,.52,.28)+.08*q(.02,19.22,.38,.25))*cos(a);
    return [x,y,v];
  };
  const lines=[[18.94,.34,.35,.51],[19.04,.16,.65,.83],[19.18,.13,.80,1],
    [19.4,.09,.92,1.04],[19.58,.06,.958,1.06],[19.75,.06,.985,1.07],
    [19.91,.04,1,1.09],[20.09,.03,1.02,1.1],[20.28,.015,1,1.09],
    [20.45,0,.998,1.09],[20.61,0,1,1.1],[20.76,0,.99,1.1],[21.03,-.03,.97,1.08],
    [21.22,-.04,.91,1.03],[21.44,-.06,.78,.91],[21.66,-.1,.44,.6],[21.74,-.1,0,0]];
  profile(m,high,lines.filter((_,i)=>m.near||i%3===0||i===16).map(([y,d,w,h])=>[y,0,z+d,rx*w,h,plane]),m.near?36:10);
  const hair=parka?0x894831:0x82442c;
  const lift=parka?.105:.068;
  const lineY=a=>.64*Math.min(0,cos(a))+(parka?.63:.521)*Math.max(0,cos(a))+(parka?.08:.13)*sin(a*2);
  const caps=Array.from({length:m.near?7:4},(_,i)=>{
    const t=i/(m.near?6:3),k=cos(t*PI*.5);
    return Array.from({length:m.near?44:10},(_,j)=>{
      const a=j*TAU/(m.near?44:10),fr=Math.max(0,cos(a));
      const puff=1+.1*sin(PI*t)+(m.near?(parka?.051:.021)*cos((parka?11:17)*a+t*(parka?3:-4)):0);
      return [rx*1.055*sin(a)*k*puff-.085*t,20.61+lineY(a)+(1.23+lift-lineY(a))*sin(t*PI*.5),
        z-.14-.11*t+1.26*cos(a)*k*puff-.04*fr];
    });
  });
  shell(m,caps,hair);
  if(!m.near)return;
  for(let j=0;j<44;j+=2) {
    const points=caps.slice(0,6).map((r,i)=>r[(j+Math.round(i*(parka?.18:-.42))+r.length)%r.length]);
    line(m,0x96573a,.036,points,4);
  }
  profile(m,high,[[19.9,0,1.31,.13,.1],[19.99,0,1.4,.24,.17],[20.11,0,1.41,.19,.24],
    [20.36,0,1.27,.13,.19],[20.61,0,1.18,.15,.15],[20.78,0,1.14,.13,.07]],12);
  for(const s of [-1,1]){
    oval(m,high,s*rx,20.04,.20,.21,.4,.24);
    oval(m,low,s*(rx+.106),20.07,.27,.124,.27,.154,8,4);
    line(m,high,.052,[[s*rx,19.77,.23],[s*(rx+.168),19.96,.38],[s*(rx+.17),20.25,.33],[s*rx,20.36,.17]]);
    oval(m,bronze,s*.188,20.02,1.384,.122,.111,.121,8,4);
    oval(m,dark,s*.166,19.983,1.483,.062,.038,.045,7,4);
    const curve=(c,w,pts)=>line(m,c,w,pts.map(([x,y,r])=>[s*x,y,r]));
    curve(low,.042,[[.17,20.66,1.33],[.42,20.765,1.27],[.64,20.74,1.17],[.81,20.66,1.02]]);
    curve(high,.04,[[.205,20.41,1.241],[.39,20.52,1.195],[.58,20.5,1.106],[.725,20.434,1]]);
    curve(dark,.025,[[.239,20.39,1.237],[.415,20.45,1.216],[.55,20.441,1.13],[.706,20.405,1.023]]);
    curve(high,.04,[[.25,20.34,1.237],[.44,20.315,1.196],[.705,20.389,1.033]]);
    oval(m,low,.447*s,20.414,1.18,.08,.059,.05,7,4);
    curve(bronze,.047,[[.26,20.04,1.365],[.47,19.9,1.269],[.57,19.69,1.14],[.53,19.57,1.115]]);
    curve(dark,.019,[[.34,19.94,1.311],[.44,19.815,1.281],[.478,19.72,1.219]]);
    // Thin frames. The glass itself is open like the cast relief.
    const rim=Array.from({length:21},(_,i)=>{
      const a=i*TAU/20, f=v=>parka?Math.sign(v)*abs(v)**.69:v,x=.53+.427*f(cos(a));
      return [x,20.44+(parka?.232:.303)*f(sin(a))+.038*cos(a),1.53-.31*(x**2)];
    });
    curve(low,parka?.054:.039,rim);
    curve(high,.028,rim.map(([x,y,z])=>[x,y+.019,z+.023]));
    curve(low,.045,[[.904,20.58,1.3],[rx*.992,20.54,.88],[rx+.039,20.39,.281]]);
  }
  line(m,low,.043,[[-.134,20.51,1.505],[0,20.56,1.531],[.134,20.51,1.505]]);
  // A joined, upward curving smile retains the thin parting line at distance.
  const curve=(h,d,w=.372)=>Array.from({length:17},(_,i)=>{
    const t=(i-8)/8,a=t*t;
    return [w*t,19.63+.087*a+h*(1-a*.88),1.469-.232*a+d*(1-a)];
  });
  shell(m,[curve(-.126,-.029),curve(.126,-.038)],dark,false);
  shell(m,[curve(-.018,.001,.335),curve(.073,-.001,.335)],0xc7835d,false);
  line(m,bronze,.046,curve(.097,.008,.381));
  line(m,high,.056,curve(-.128,-.012,.376));
}
function legs(m,parka) {
  for(const s of [-1,1]){
    // One shoe is planted ahead of the other, both turned away from centre.
    const u=s*(parka?1.77:1.91),v=(s<0?.36:-.21)+(parka?.14:0);
    m.frame(u,v,-s*(s<0?.51:.36),()=>{
      const toe=p=>{p[0]*=1+.083*(p[2]-.6);return p;};
      profile(m,low,[[.03,0,.63,0,0],[.03,0,.63,.77,1.74,toe],[.22,0,.63,.786,1.74,toe],
        [.31,0,.63,.77,1.73,toe],[.51,0,.57,.735,1.64,toe],[.62,0,.41,.706,1.49],
        [.88,0,.06,.647,1.06],[1.29,0,0,.66,.89],[1.44,0,0,0,0]]);
      if(m.near) {
        profile(m,bronze,[[.203,0,.631,.797,1.765,toe],[.274,0,.63,.792,1.757,toe]]);
        for(let j=0;j<4;j++)line(m,bronze,.034,[[-.392,.702+j*.079,1.3-.147*j],[0,.756+j*.079,1.36-.147*j],[.392,.702+j*.079,1.3-.147*j]]);
      }
    });
    const fold=(p,a)=>[p[0],p[1]-.29*cos(a)+.11*sin(a*2),p[2]];
    const crease=(p,a)=>[p[0],p[1],p[2]+.119*cos(a)*Math.pow(abs(cos(a)),20)];
    const rows=[[.69,u,v,.884,1,fold],[.84,u,v,.897,1.038,fold],[1.28,u-s*.065,v,.912,1.01],
      [1.53,u-s*.066,v,.965,1.09,(p,a)=>[p[0],p[1]+s*.31*sin(a),p[2]]],[1.77,u-.09*s,v,.863,.929],
      [2.39,u-.162*s,v-.04,.899,.937,crease],[4.97,s*1.461,v*.58,.964,1.034,crease],
      [5.61,s*1.42,v*.54,1.01,1.089,crease],[6.1,s*1.394,v*.45,1,1.09,crease],
      [7.77,s*1.287,.008,1.1,1.238,crease],[9.8,s*1.204,-.093,1.23,1.3,crease],
      [11.4,s*1.168,-.141,1.29,1.58,crease],[12.6,s*1.16,-.099,1.26,1.48]];
    profile(m,0x955537,m.near?rows:rows.filter((_,i)=>[0,2,6,9,11,12].includes(i)),m.near?16:8);
    if(m.near){
      line(m,low,.034,rows.slice(4,12).map(([y,x,z,r])=>[x+s*r,y,z-.04]));
      line(m,bronze,.041,[[u-s*.77,1.9,v+.42],[u,1.45,v+1.087],[u+s*.832,1.276,v+.531]]);
    }
  }
}
function dress(m,parka) {
  const r=parka?1.11:1;
  const body=[[10.07,0,-.26,1.57,.86],[10.62,0,-.267,2.25,1.477],
    [11.13,0,-.15,2.45,1.659],[12.25,0,-.069,2.42,1.862],[13.47,0,.01,2.35,1.906],
    [14.76,0,.01,2.373,1.872],[16.42,0,-.026,2.614,1.766],[17.94,0,-.076,2.792,1.619],
    [18.484,0,-.117,2.623,1.458],[18.925,0,-.096,1.405,1.214],[19.06,0,-.071,.668,.856]];
  const levels=body.map(([y,x,z,w,d])=>[y,x,z,w*r,d*r]);
  profile(m,parka?0x914e32:0x935335,levels);
  if(m.near) {
    if(parka)for(const side of [-1,1]){
      line(m,low,.04,[[side*.117,12.353,2],[side*.109,11.092,1.716],[side*.27,10.217,1.35]]);
      for(const i of [1,2,3])line(m,bronze,.052,[[side*i*.33,12.451,2.036-.02*i*i],
        [side*i*.318,11.558,1.862-.024*i*i],[side*i*.414,10.329,1.426-.045*i*i]]);
    }
    const points=levels.slice(parka?3:1,10).map(([y,,z,,d])=>[0,y,z+d+.019]);
    line(m,low,.043,points);
    if(parka) {
      for(const [i,h] of [[2,11.48],[3,12.39]]) {
        const [,,z,w,d]=levels[i];
        profile(m,low,[[h,0,z,w+.087,d+.108],[h+.073,0,z,w+.073,d+.1]]);
      }
      for(const s of [-1,1])line(m,bronze,.029,points.map(([x,y,z])=>[s*.069,y,z]));
    } else {
      flap(m,high,[[-1.07,18.896,1.082],[1.07,18.896,1.082],[0,15.29,1.943]]);
      flap(m,low,[[-.34,18.511,1.584],[.34,18.511,1.584],[.173,17.961,1.734],
        [.345,16.154,1.952],[0,15.047,2.019],[-.345,16.154,1.952],[-.173,17.961,1.734]]);
      for(const s of [-1,1]) {
        flap(m,bronze,[[s*.95,18.921,1.25],[s*1.28,18.46,1.267],[s*.978,17.94,1.463],
          [0,14.915,2.036],[s*.715,17.913,1.632]]);
        line(m,low,.042,[[0,12.93,1.9],[s*.141,11.336,1.676],[s*.492,10.744,1.535],[s*1.133,10.446,1.22]]);
      }
    }
    for(const s of [-1,1]){
      flap(m,high,[[s*1.02,19.216,.772],[s*1.249,18.475,1.391],[s*.75,17.862,1.66],
        [s*.133,18.572,1.641]]);
      if(!parka)for(const y of [14.6,13.53])oval(m,low,s*.866,y,1.809,.105,.105,.078,8,4);
    }
  }
  // The gap between the lower fronts shows a complete suit and trousers.
  const base=parka ? [[8.28,3.05,2.23,.37],[8.54,3.112,2.173,.405],[10.61,3.16,2.34,.384],
    [12.89,3.177,2.422,.323],[14.59,3.184,2.372,.239],[16.54,3.18,2.188,.24],
    [17.74,3.181,2.055,.288],[18.27,3.161,1.894,.363],[18.748,2.677,1.637,.454],
    [19.12,1.637,1.376,.662],[19.39,1.31,1.292,.581]] :
    [[5.646,4.082,2.575,.47],[6.007,4.05,2.546,.473],[8.362,3.822,2.47,.511],
    [10.66,3.493,2.353,.402],[12.75,3.144,2.265,.261],[14.68,2.915,2.094,.205],
    [16.38,2.851,1.99,.292],[17.917,2.944,1.819,.381],[18.427,2.829,1.642,.47],
    [18.87,1.72,1.35,.579],[19.15,1.274,1.145,.524]];
  const point=([y,w,d,b],a,q=0)=>{
    const t=(parka?9:7),flare=max(0,min(1,(13.7-y)/t));
    const open=max(0,cos(a))*flare*(parka?1:.24),x=sin(a),z=cos(a);
    const ridge=(.139*flare+.088)*(cos(12*a+y*.12)+.325*sin(22*a));
    const swept=parka?open*(x>0?2.561:.06):-.866*flare;
    return [x*(w+ridge-q)+swept,y+flare*(parka?x*.62:-x*.437)+.046*cos(5*a),
      -.181+z*(d+ridge-q)-(parka&&x>0?.599*open:0)];
  };
  const n=m.near?40:12;
  const row=(r,q)=>Array.from({length:n+1},(_,i)=>point(r,r[3]+i*(TAU-2*r[3])/n,q));
  const sides=base.filter((_,i)=>m.near||i%2===0).map(r=>row(r,0));
  shell(m,sides,parka?0x945235:bronze,false);
  if(m.near) {
    const lining=base.map(r=>row(r,parka?.217:.148));
    shell(m,lining,0x71402e,false);
    for(const i of [0,10])shell(m,[lining[i],sides[i]],high,false);
    for(const i of [0,n]){
      const edge=sides.map(r=>r[i]), interior=lining.map(r=>r[i]);
      shell(m,[edge,interior],bronze,false);
      line(m,high,parka?.081:.057,edge,6);
      if(parka)line(m,low,.034,interior,4);
    }
    for(const s of [-1,1]){
      const at=(k,a,q=-.049)=>point(base[k],s*a,q);
      if(parka) {
        const epaulet=[at(9,.62),at(8,1.022),at(7,1.005),at(7,.58),at(8,.398)];
        flap(m,high,epaulet,.19);
        line(m,low,.054,epaulet);
        for(const [i,j] of [[2,3],[4,5]]) {
          const p=[at(i,.626),at(i,1.376),mix(at(i,1.34),at(j,1.34),.83),mix(at(i,.65),at(j,.65),.804)];
          flap(m,bronze,p);
          line(m,low,.041,[p[0],p[1],p[2],p[3],p[0]]);
          line(m,high,.09,[p[2],p[3]]);
        }
        for(const k of [.27,.52,.728])line(m,bronze,.057,[at(5,k+.109),at(6,k+.137),at(7,k+.169)]);
      } else {
        const edge=[at(4,.26),at(7,.804),at(7,.64),at(8,.82),at(10,.615)];
        flap(m,high,edge,.12);
        line(m,low,.033,edge);
        line(m,high,.076,[at(3,.822),at(3,1.453)]);
        line(m,low,.037,[at(3,.852),at(3,1.485)]);
        for(const k of [3,4,5])oval(m,low,...at(k,base[k][3]+.12,-.074),.109,.108,.097,8,4);
      }
    }
    line(m,low,.028,base.map(r=>point(r,PI,-.038)));
  }else for(const i of [0,n])line(m,high,.115,sides.map(r=>r[i]),4);
}
function arms(m,parka) {
  // The bent arm passes behind the right silhouette. The wrist disappears
  // between the hip and the flared edge of the outer garment.
  for(const s of [-1,1])oval(m,bronze,s*(parka?2.72:2.61),17.7,-.103,1.028,1.079,1.09,m.near?14:7,6);
  const bent=parka?[[2.3,17.68,0,1.17],[2.85,17.81,-.09,1.122],[3.54,17.02,-.26,1.04],
    [4.274,16.25,-.49,1.029],[4.447,15.832,-.465,1.033],[4.28,15.27,-.327,.988],
    [3.781,14.53,.028,.926],[3.508,14.147,.253,.885],[3.205,13.802,.387,.79],[3.068,13.65,.431,.738]]:
    [[2.168,17.973,-.052,.996],[2.849,17.725,-.124,.953],[3.426,17.05,-.295,.909],
      [4.389,16.057,-.646,.872],[4.578,15.72,-.638,.841],[4.377,15.36,-.586,.809],
      [3.728,14.637,-.311,.803],[3.518,14.376,-.226,.802],[3.197,14.027,-.039,.722],[3.096,13.853,.172,.682]];
  const raised=[[-2.188,17.986,.016,1.076],[-2.874,18.307,.501,1.03],[-3.282,18.582,1.216,.962],
    [-4.221,19.246,2.655,.844],[-4.545,19.539,3.074,.851],[-4.973,19.984,3.811,.793],
    [-5.371,20.575,4.54,.758],[-5.488,20.699,4.727,.74],[-5.597,20.836,4.873,.771]];
  const down=[[-2.211,17.532,-.071,1.108],[-2.926,17.496,.005,1.019],[-3.311,16.737,.154,1.014],
    [-3.548,15.1,.287,.948],[-3.531,14.597,.411,.99],[-3.479,13.837,.627,.955],
    [-3.408,12.531,.826,.824],[-3.34,11.649,.909,.769],[-3.306,11.375,.929,.691]];
  for(const path of [bent,parka?down:raised]){
    sweep(m,bronze,path,m.near?16:7);
    if(!m.near)continue;
    for(const [i,j,h] of (parka?[[3,4,.3],[4,5,.28],[5,6,.34],[6,7,.36],[7,8,.87]]:[[3,4,.38],[7,8,.93]])) {
      const a=mix(path[i],path[j],h),b=mix(path[i],path[j],h+.149);
      a[3]+=.059;b[3]+=.055;
      sweep(m,i===7?low:0xa86344,[a,b],14);
      if(parka) {
        const d=mix(a,b,1.94);
        d[3]-=.062;
        sweep(m,high,[b,d],14);
      }
    }
  }
  oval(m,bronze,2.929,13.341,.493,.564,.819,.482,9,5);
  if(m.near) {
    sweep(m,high,[[3.37,13.783,.601,.234],[3.288,13.276,.973,.215],[3.14,12.986,1.077,.158],[3.004,12.901,1.094,.094]]);
    for(let j=0;j<4;j++) {
      const z=.549-.269*j;
      sweep(m,bronze,[[3.254,13.451,z,.196],[3.305,12.925+.054*j,z,.169],
        [3.153,12.472+.096*j,z,.146],[3.011,12.438+.106*j,z,.114]],6);
    }
    if(parka) {
      for(const j of [0,1,2,3]) {
        const h=12.3+.642*j;
        line(m,bronze,.086,[[-4.168,h+.252,.259],[-4.087,h+.072,1.089-j*.054],[-3.666,h-.196,1.574-j*.097],[-3.158,h,1.544-j*.082]]);
        line(m,high,.071,[[3.16+.21*j,h+1.974,.866],[3.687+.24*j,h+2.181,1.04-j*.134],[4.193+.232*j,h+2.019,.433-j*.101]]);
      }
    }
  }
  if(parka) {
    sweep(m,high,[[-3.292,11.39,.908,.502,.542],[-3.366,10.926,.983,.45,.654],
      [-3.311,10.441,1,.43,.619],[-3.225,10.167,1.02,.362,.547]],m.near?12:6);
    if(m.near){
      for(let i=0;i<4;i++){
        const z=1.442-i*.289,d=.054*(i-1.23)**2;
        sweep(m,high,[[-3.544,10.578,z,.196],[-3.494,10.081+d,z,.174],
          [-3.277,9.738+d,z,.168],[-3.003,9.787+d,z,.143],[-2.956,9.938+d,z,.098]],7);
      }
      sweep(m,bronze,[[-3.213,10.993,1.295,.247],[-3.084,10.561,1.554,.204],[-3.112,10.184,1.524,.168],[-3.179,10.117,1.451,.088]]);
    }
  }else {
    const root=[-5.573,20.825,4.851];
    const axis=unit([-.42,.675,.69]),palm=unit(cross([.216,.744,-.637],axis)),across=cross(axis,palm);
    const q=(u,v,w,r)=>[...add(root,add(scale(axis,u),add(scale(across,v),scale(palm,w)))),r];
    sweep(m,low,[q(.023,0,0,.588),q(.266,0,0,.512)]);
    shell(m,[.11,.498,1.003,1.312].map((u,k)=>Array.from({length:m.near?14:7},(_,i)=>{
      const a=i*TAU/(m.near?14:7);
      return q(u,sin(a)*[.413,.489,.572,.51][k],cos(a)*[.38,.294,.244,.185][k],0).slice(0,3);
    })),high);
    for(let i=0;i<4;i++){
      const v=.412-i*.278,l=[2.304,2.46,2.335,2.103][i];
      sweep(m,high,[q(1.069,v*.99,.006,.154),q(1.506,v,.016,.155),q(l-.324,v*1.009,.071,.132),
        q(l-.068,v*1.019,.157,.127),q(l,v*1.017,.177,.073)],m.near?8:4);
    }
    sweep(m,bronze,[q(.498,.261,.159,.249),q(.851,.586,.217,.225),q(1.226,.789,.249,.184),
      q(1.663,.882,.301,.172),q(1.765,.871,.294,.099)],m.near?9:4);
  }
}

export function figure(m,parka) {
  legs(m,parka);
  dress(m,parka);
  arms(m,parka);
  m.frame(0,0,parka?.134:.053,()=>head(m,parka));
}

export { shell, profile, oval, sweep, line, flap };
