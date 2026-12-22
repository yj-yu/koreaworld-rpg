// Amnok basin. Dimensions in metres, each site centred on its OSM way.
// The roof sections and finish colours are estimates from exterior views.
import { PI, TAU, TEX, sin, cos, mix, tint } from './model-kit.mjs';

const sides=[-1,1];
const vermilion=0x99402d, persimmon=0xb04c32, walnut=0x683824, teal=0x295353;
const ivory=0xf5e7cf, gilt=0xd5a560, stone=0xccc4b4, charcoal=0x575c60, muted=0x939385;
const rnd=i=>{const a=sin(i*21.924+12.31)*958.325;return a-Math.floor(a);};
const lift=([x,y,z],h)=>[x,y+h,z];
function uv(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const atlas=TEX.dorm;
const pavilion=uv(4,4,122,44), gate=uv(130,4,122,44);
const station=uv(4,54,150,28), platform=uv(158,54,94,28);
const flowers=uv(4,88,142,27), tips=uv(4,120,142,24), soffit=uv(4,149,142,31);
const timber=uv(4,185,142,29), rubble=uv(4,220,142,31);
const dial=uv(152,88,100,100), mural=uv(5,5,246,162);

function panel(m,x,z,w,y,t,patch,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,patch===mural?TEX.rim:atlas,patch);
}

function slab(m,x,z,w,d,b,h,c,material=TEX.paving) {
  m.box(x,z,w,d,b,m.near&&material?h-.02:h,c,m.near && material!==timber?TEX.stone:0,1.04,.43);
  m.tread(x,z,w,d,h);
  if(!m.near||!material)return;
  if(material===timber||material===rubble) {
    const nx=Math.ceil(w/3.5),nz=Math.ceil(d/1.61);
    const p=(u,v)=>[x+w*(u/nx-.5),h,z+d*(.5-v/nz)];
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),tint(0xfffefa,.91+.09*rnd(i*3+j)),atlas,material);
  } else {
    const p=(u,v)=>[x+w*u*.5,h,z+d*v*.5];
    m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,material,w/1.28,d/1.12);
  }
}

// The first tread meets the landing at z, and subsequent treads descend
// towards +z. Keep the edge of each walk surface on the visible riser.
function stairs(m,z,w,low,high,n,run,cheeks=false,wood=false) {
  const step=(high-low)/n;
  const c=wood?0x9c4c31:stone;
  if(!m.near){
    const p=(s,t)=>[s*w/2,high-(high-low)*t,z+n*run*t];
    m.face(p(-1,0),p(1,0),p(1,1),p(-1,1),c);
    for(const s of sides)m.tri(p(s,0),p(s,1),[s*w/2,low,z],muted);
    return;
  }
  for(let i=0;i<n;i++) {
    const h=high-i*step, v=z+(i+.5)*run;
    m.box(0,v,w,run,low-.16,h,tint(c,i%2?.955:1));
    m.tread(0,v,w,run,h);
    m.box(0,v+run/2,w,.058,h-.065,h,wood?walnut:0xbab6aa);
  }
  if(cheeks)for(const s of sides){
    const x=s*(w/2+.105);
    m.beam([x,high+.072,z],[x,low+.072,z+n*run],.216,0xddd6c6);
    for(let i=0;i<n;i++)
      m.box(x,z+(i+.5)*run,.207,run,low-.14,high-i*step+.03,muted);
  }
}

function shrub(m,x,z,b,r,seed) {
  const c=tint(0x466330,.85+.32*rnd(seed));
  m.ring(x,z,r*.58,r*.46,b,r,r*.86,b+.58*r,c,8,null);
  m.ring(x,z,r,r*.86,b+.58*r,.5*r,.45*r,b+1.17*r,tint(c,1.16),8);
  if(m.near)for(let i=0;i<6;i++) {
    const a=TAU*i/6;
    m.ring(x+.55*r*cos(a),z+.52*r*sin(a),.49*r,.43*r,b+.64*r,.24*r,.21*r,
      b+(.96+.37*rnd(seed+i))*r,tint(c,.96+.39*rnd(seed-i)),5);
  }
  if(r>.53)m.rect(x,z,r*1.25,r*1.19,b+r);
}

function signboard(m,y,z,w,patch) {
  const h=w*.36;
  m.box(0,z,w+.16,.174,y-h/2-.082,y+h/2+.082,walnut);
  panel(m,0,z+.114,w,y-h/2,y+h/2,patch);
  if(m.near)for(const s of sides)m.box(s*(w*.5+.029),z+.104,.046,.062,y-h/2-.05,y+h/2+.05,gilt);
}

function paintedBeam(m,x,z,w,d,y,h) {
  m.box(x,z,w,d,y,y+h,teal);
  if(!m.near)return;
  for(const s of sides)m.frame(x,z,s>0?0:PI,()=>panel(m,0,d/2+.023,w,y+.018,y+h-.018,flowers));
}

// Open timber posts on cut stone drums. Cantilevered arms support the
// second purlin and the crescent-shaped outer end of each roof bracket.
function post(m,x,z,b,t,r,base=true) {
  if(base && m.near)m.ring(x,z,r*1.45,r*1.45,b,r*1.28,r*1.28,b+.21,muted,8);
  m.ring(x,z,r,r,b+(base && m.near ? .205 : 0),.91*r,.91*r,t-.44,vermilion,m.near?12:6,null);
  m.rect(x,z,r*2.1,r*2.1,t,b);
  m.box(x,z,.67,.67,t-.52,t-.27,teal);
  if(!m.near)return;
  m.disc(x,z,r*1.046,t-.65,t-.507,gilt,10);
  for(const a of [0,PI/2])m.frame(x,z,a,()=>{
    m.box(0,0,1.2,.3,t-.33,t-.143,persimmon);
    m.box(0,0,1.57,.28,t-.156,t+.038,teal);
    for(const s of sides) {
      m.box(s*.506,0,.216,.41,t-.405,t-.216,teal);
      m.box(s*.662,0,.234,.385,t-.217,t-.047,gilt);
      m.beam([s*.73,t-.106,0],[s*.881,t+.042,0],.143,vermilion);
    }
  });
}

function frameBeams(m,xs,zs,y) {
  if(!m.near){
    for(const z of zs)m.box(0,z,xs.at(-1)-xs[0],.34,y,y+.42,0x704336);
    return;
  }
  for(const z of zs)for(let i=1;i<xs.length;i++)
    paintedBeam(m,(xs[i]+xs[i-1])/2,z,xs[i]-xs[i-1],.34,y,.42);
}

// Four roof surfaces share the exact same corner curve. The hips stop
// part way up at the two gables, or at the next floor on a tiered gate.
function tiledRoof(m,w,d,y,rise,hip,lower=false) {
  const W=w/2,D=d/2,stop=lower?1:.48;
  const rows=m.near?(lower?[0,.28,.62,1]:[0,.22,stop,.74,1]):lower?[0,1]:[0,stop,1];
  const bow=t=>(lower?.74:.78)*(1-.59*t);
  const grade=t=>y+rise*t*(.34+.66*t);
  const run=t=>hip*Math.min(t/stop,1);
  const inset=t=>D-(lower?hip:D)*t;
  const pitch=(s,a,t)=>[a*(W-run(t)),grade(t)+bow(t)*a**4,s*inset(t)];
  const end=(a,t)=>[a*inset(t),grade(t)+bow(t)*(a**4+(1-a**4)*t/stop),W-run(t)];
  function course(fn,n,last) {
    for(let i=0;i<n;i++) {
      const a=2*i/n-1,b=2*(i+1)/n-1;
      for(let j=0;j<last;j++){
        const p=fn(a,rows[j]),q=fn(b,rows[j]),u=fn(a,rows[j+1]),v=fn(b,rows[j+1]);
        m.face(p,q,v,u,tint(charcoal,.97+.063*j),TEX.tile);
        if(m.near)m.face(lift(p,-.32),lift(q,-.32),lift(v,-.32),lift(u,-.32),0xcca98b,atlas,soffit);
      }
      const p=fn(a,0),q=fn(b,0);
      m.face(lift(p,-.371),lift(q,-.371),q,p,0xffffff,atlas,tips);
      if(m.near) {
        m.beam(lift(p,.012),lift(q,.012),.074,0xa19884);
        m.beam(lift(p,-.366),lift(q,-.366),.086,teal);
      }
    }
  }
  const cap=(p,q,r)=>{
    m.beam(lift(p,.09),lift(q,.09),r,0xc9bfab);
    if(m.near)m.beam(lift(p,.09+.58*r),lift(q,.09+.58*r),r*.52,0x676867);
  };
  const count=m.near?Math.ceil(w/1.76):6;
  for(const s of sides){
    course((a,t)=>pitch(s,a,t),count,rows.length-1);
    for(const u of sides)for(let j=1;j<rows.length;j++)cap(pitch(s,u,rows[j-1]),pitch(s,u,rows[j]),.25);
  }
  for(const s of sides)m.frame(0,0,s*PI/2,()=>{
    const k=rows.indexOf(stop);
    course(end,m.near?Math.ceil(d/1.76):6,k);
    if(lower)return;
    const z=W-hip,b=end(0,stop)[1]-.26;
    const middle=[0,b,z-.14];
    for(const u of sides)for(let j=k;j<rows.length-1;j++) {
      const point=t=>[u*inset(t),grade(t)+bow(t)-.22,z-.14];
      const p=point(rows[j]),q=point(rows[j+1]);
      m.tri(middle,p,q,0x79382b);
      if(m.near)m.beam(p,q,.195,ivory);
    }
    m.box(0,z-.147,inset(stop)*2,.19,b-.13,b+.111,walnut);
    if(m.near)for(let i=1;i<5;i++) {
      const h=b+i*(grade(1)+bow(1)-b)/6;
      m.box(0,z-.035,inset(stop)*2*(1-i/6)**1.3,.048,h,h+.057,0x964636);
    }
    m.beam([0,grade(1)+bow(1)+.11,z-.14],[0,grade(1)+bow(1)+.53,z+.102],.242,charcoal);
  });
  if(!lower)for(let i=0;i<count;i++)cap(pitch(1,2*i/count-1,1),pitch(1,2*(i+1)/count-1,1),.39);
}

// Tonggun. Four unequal bays each way. Six interior posts frame a T of
// wooden floors, leaving the perimeter of the stone foundation exposed.
export function tonggun(m) {
  const xs=[-7.205,-3.69,0,3.69,7.205],zs=[-5.925,-3.01,0,3.01,5.925];
  slab(m,-3.5,0,46.4,30,-.46,.10,0x859455,0);
  slab(m,-20.88,0,11.54,4.4,-.24,.14,stone,TEX.paving);
  // The bank interpolates between the risers of the seven outdoor steps.
  const levels=7,run=.42,edge=12.23,base=.14,top=1.26;
  for(let i=0;i<levels;i++){
    const pad=(levels-i-1)*run;
    m.tread(0,0,edge*2+pad*2.0,21+pad*2,base+(top-base)*(i+1)/levels);
  }
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const W=i%2?10.5:edge,D=i%2?edge:10.5, r=run*levels;
    const spans=i===1?[[-1,-1.85/W],[1.85/W,1]]:[[-1,1]];
    for(const [a,b] of spans) {
      const p=(u,t)=>[u*W+(Math.abs(u)===1?u*t*r:0),top-.056-(top-base)*t,D+t*r];
      const n=m.near?8:2;
      for(let j=0;j<n;j++) {
        const l=a+(b-a)*j/n,h=a+(b-a)*(j+1)/n;
        m.face(p(l,1),p(h,1),p(h,0),p(l,0),tint(0x85944d,.96+.12*rnd(j*5+i)));
      }
    }
  });
  m.frame(0,0,PI/2,()=>stairs(m,edge,3.48,base,top,levels,run,true));
  slab(m,0,0,edge*2,21,.06,top,stone,rubble);
  slab(m,0,0,18.1,16.46,1.21,2.1,0xcebea4,rubble);
  for(const s of sides)m.frame(0,0,s*PI/2,()=>stairs(m,9.05,2.63,top,2.1,5,.36));
  if(m.near)for(const s of sides){
    for(const z of [-7.95,7.95])m.box(0,z,17.83,.29,2.052,2.134,stone);
    for(const z of [-4.66,4.66])m.box(s*8.86,z,.28,6.31,2.052,2.134,stone);
  }
  const low=3.02,high=3.35;
  slab(m,0,0,7.38,6.02,low-.22,low,0x8a4431,timber);
  slab(m,0,4.47,14.41,2.92,high-.24,high,0x87402d,timber);
  for(const s of sides){
    m.frame(s*3.69,-1.67,-s*PI/2,()=>stairs(m,0,1.35,2.1,low,5,.282,false,true));
    m.frame(s*1.79,3.01,PI,()=>stairs(m,0,2.74,low,high-.165,1,.34,false,true));
    for(const x of [-5.45,-1.84,1.84,5.45])m.box(x,4.47+s*1.025,.25,.23,2.09,high-.19,walnut);
  }
  if(m.near) {
    for(const x of xs) {
      m.box(x,4.47,.109,2.86,high-.028,high+.029,walnut);
      if(Math.abs(x)<4)m.box(x,0,.104,5.99,low-.028,low+.029,walnut);
    }
    for(const z of [-2.98,2.98])m.box(0,z,7.35,.104,low-.029,low+.031,walnut);
  }
  const beamY=5.91;
  for(const z of zs)for(const x of xs) {
    if(!z && Math.abs(x)<7)continue;
    post(m,x,z,2.10,beamY,.244);
  }
  frameBeams(m,xs,zs.filter(z=>z!==0),beamY);
  m.frame(0,0,PI/2,()=>frameBeams(m,zs,xs,beamY+.26));
  for(const z of [-6.54,-4.64,-2.27,0,2.27,4.64,6.54]){
    const t=1-Math.abs(z)/8.29,y=6.37+3.23*t*(.34+.66*t);
    m.box(0,z,Math.abs(z)>4?15.45:14.63,.28,y,y+.29,teal);
  }
  for(const x of xs)m.frame(x,0,PI/2,()=>{
    paintedBeam(m,0,0,13.59,.48,6.57,.418);
    if(!m.near)return;
    for(const s of sides) {
      m.box(s*3.04,0,.32,.38,6.97,7.70,vermilion);
      m.beam([s*3.036,7.56,0],[0,8.69,0],.26,teal);
      m.beam([s*6.09,6.89,0],[s*3.05,7.76,0],.24,walnut);
    }
    paintedBeam(m,0,0,7.15,.42,7.54,.35);
    for(let j=0;j<4;j++) {
      const h=7.848+j*.419;
      m.box(0,0,.884+j*.194,.42,h,h+.232,teal);
      m.box(0,0,.43,.79+j*.191,h+.219,h+.433,vermilion);
    }
  });
  m.frame(3.69,0,PI/2,()=>signboard(m,5.704,.338,2.46,pavilion));
  tiledRoof(m,19.62,16.58,6.92,3.23,2.84);
  // One freestanding information slab beside the landing, and globe lights.
  m.frame(-11.53,-3.17,PI/2,()=>{
    m.box(0,0,1.632,.70,1.236,1.47,stone);
    m.box(0,0,1.36,.462,1.462,2.98,0xe3dfd0);
    m.box(0,.24,1.182,.049,1.62,2.801,0xb3c5c0);
    m.rect(0,0,1.6,.7,2.98);
    if(m.near)for(let i=0;i<11;i++)
      m.box(0,.272,i===0?.403:i===10?.58:.91,.037,2.63-i*.087,2.663-i*.087,0x657d7b);
  });
  for(const x of [-11.3,11.3])for(const s of sides) {
    const z=s*9.41;
    m.disc(x,z,.138,top,1.86,muted,7);
    m.disc(x,z,.056,1.85,3.21,0xbab8ac,7);
    m.ring(x,z,.151,.151,3.18,.282,.282,3.47,ivory,9);
    m.ring(x,z,.282,.282,3.47,.112,.112,3.71,ivory,9);
    m.rect(x,z,.215,.215,3.21);
    shrub(m,x*.945,z*.77,top,1.04,x+z);
    shrub(m,x*.946,z*.62,top,.74,x-z);
    shrub(m,x*1.407,z*.67,.1,1.524,x*z);
  }
}

// The side of the passage is a spring wall up to 2.10 m, then a
// continuous granite barrel vault. Both portals have separate voussoirs.
function arch(m) {
  const R=2.08,Y=2.1,H=5.22,D=7.48,N=m.near?21:9;
  const curve=(i,r=R)=>[r*cos(PI*i/N),Y+r*sin(PI*i/N)];
  const front=(i,r=R,z=D)=>[...curve(i,r),z];
  const back=i=>front(i,R,-D);
  for(let i=0;i<N;i++){
    const a=front(i),b=front(i+1);
    m.wall(a,b,back(i),back(i+1),0x918c7f,m.near?TEX.stone:0,1,14);
  }
  for(const s of sides){
    const x=R*s;
    m.wall([x,.08,-D],[x,.08,D],[x,Y,-D],[x,Y,D],0xa8a292,TEX.stone,15,5);
    const end=8.03*s;
    m.wall([end,.04,-D],[end,.04,D],[end,H,-D],[end,H,D],stone,TEX.stone,14,13);
    m.frame(0,0,s===1?0:PI,()=>{
      for(const sign of sides) {
        const u=R*sign,v=8.03*sign;
        m.wall([u,.04,D],[v,.04,D],[u,H,D],[v,H,D],stone,TEX.stone,6,13);
        if(m.near)for(let j=0;j<5;j++)
          m.box(u+sign*.201,D+.024,.399,.143,.08+j*.404,.474+j*.404,tint(stone,j%2?1.03:.96));
      }
      for(let i=0;i<N;i++){
        const a=front(i),b=front(i+1),keystone=i===(N-1)/2;
        m.face(a,b,[b[0],H,D],[a[0],H,D],tint(stone,i%2?.93:.98));
        const k=keystone?.544:.418;
        const p=front(i+.022,R,D+.068),q=front(i+.978,R,D+.068);
        const u=front(i+.022,R+k,D+.068),v=front(i+.978,R+k,D+.068);
        m.face(p,q,v,u,keystone?0xe1d5bb:tint(0xb8ac98,.94+.13*rnd(i)));
        if(m.near)m.face(p,q,b,a,muted);
      }
      m.box(0,D-.104,16.22,.416,H-.19,H+.018,0xe1d4ba);
    });
  }
  // Only the lower passage is sampled over the arch. The two upper
  // aisles have independent surfaces, guarded along the inside post line.
  m.box(0,0,16.06,2*D-.05,H-.326,H,0xc7b798);
  m.rect(0,0,R*2,D*2,H,Y+.52);
  for(const s of sides) {
    m.tread(s*(8.03+R)/2,0,8.03-R,D*2,H);
    m.rect(s*2.165,0,.104,13.66,H+.95,H+.12);
    if(m.near)for(const [a,b] of [[-6.85,-5],[-5,-2],[-2,2],[2,5],[5,6.85]]){
      const l=[s*2.165,H+.924,a],r=[s*2.165,H+.924,b],k=lift(mix(l,r,.5),-.12);
      m.beam(l,k,.052,walnut);
      m.beam(k,r,.052,walnut);
    }
  }
}

function turtle(m,x,z,y) {
  m.frame(x,z,0,()=>{
    m.box(0,-.033,1.04,1.48,y,y+.108,muted);
    m.ring(0,0,.57,.588,y+.116,.51,.51,y+.413,0x88887e,m.near?18:8);
    m.ring(0,0,.51,.51,y+.413,.352,.352,y+.60,stone,m.near?18:8);
    m.ring(0,.76,.18,.206,y+.238,.205,.245,y+.504,0xb9b8ab,9);
    m.ring(0,.76,.205,.245,y+.504,.131,.15,y+.598,stone,9);
    m.rect(0,.103,1.12,1.73,y+.60,y);
    if(!m.near)return;
    for(let i=0;i<18;i++)m.frame(0,0,i*TAU/18,()=>{
      const p=(s,z,h)=>[s*.069,y+h,z];
      m.face(p(-1,.544,.30),p(1,.544,.30),p(1,.514,.411),p(-1,.514,.411),0xbcb5a5);
      m.face(p(-1,.514,.411),p(1,.514,.411),p(1,.36,.606),p(-1,.36,.606),0x9d9c8f);
    });
    for(const s of sides){
      m.ring(.115*s,.931,.041,.047,y+.44,.052,.052,y+.503,0x474741,6);
      for(const u of sides)m.ring(.365*s,.396*u,.174,.209,y+.055,.139,.184,y+.178,0xb0ad9f,7);
    }
    m.beam([-.145,y+.393,.944],[0,y+.383,1.006],.037,0x615c55);
    m.beam([.145,y+.393,.944],[0,y+.383,1.006],.037,0x615c55);
    m.ring(0,-.59,.154,.138,y+.158,.095,.122,y+.314,muted,6);
  });
}

function flanks(m) {
  const top=5.22,begin=9.73,count=29,run=.28,end=begin+count*run;
  const Z=6.91;
  m.box(0,(begin+8.03)/2,2*Z,begin-8.03,.06,top,stone,TEX.stone,1,.42);
  m.tread(0,(begin+8.03)/2,2*Z,begin-8.03,top);
  stairs(m,begin,1.88,.14,top,count,run,true);
  for(const s of sides) {
    const point=(u,r,h=0)=>[s*u,.14+(top-.14)*r+h,end+(begin-end)*r];
    m.face(point(1.05,0),point(Z,0),point(Z,1),point(1.05,1),0x737e40);
    m.rect(s*(Z+1.125)/2,(begin+end)/2,Z-1.125,end-begin,top);
    const N=m.near?13:2;
    for(let i=0;i<N;i++){
      const a=i/N,b=(i+1)/N;
      const p=r=>[Z*s,.14+(top-.14)*r,begin];
      if(i===N-1)m.tri(point(Z,a),p(a),point(Z,b),stone);
      else m.wall(point(Z,a),p(a),point(Z,b),p(b),stone,TEX.stone,Math.ceil(8*(1-a)),1);
      if(m.near) {
        m.beam(point(Z,a),point(Z,b),.132,0xd6caba);
        for(let j=0;j<5;j++) {
          const k=i*6+j;
          const u=1.45+j*1.04+.42*rnd(k);
          m.tri(point(u,a,.037),point(u+.38,a,.037),point(u+.198,b,.037),tint(0x849148,.79+.22*rnd(k+15)));
        }
      }
    }
  }
}

function parapet(m) {
  // Three real openings per section, lower at the centre.
  for(let j=0;j<3;j++) {
    const x=4.18*(j-1),z=6.93;
    if(!m.near){
      m.box(x,z,4.128,.36,5.20,6.48,ivory);
      for(let i=-1;i<=1;i++){
        const u=x+i*1.376,h=5.77+.173*Math.abs(i);
        m.face([u-.18,h,z+.195],[u+.18,h,z+.195],[u+.18,h+.23,z+.195],[u-.18,h+.23,z+.195],charcoal);
      }
      continue;
    }
    m.box(x,z,4.128,.36,5.20,5.68,0xe6dac3);
    m.box(x,z,4.128,.362,6.22,6.48,ivory);
    m.box(x,z,4.174,.462,6.45,6.564,muted);
    m.rect(x,z,4.128,.36,6.56,5.2);
    for(let i=-1;i<=1;i++) {
      const u=x+i*1.376,y=5.77+.173*Math.abs(i);
      m.box(u,z,1.376,.36,5.67,y,ivory);
      m.box(u,z,1.376,.36,y+.23,6.24,ivory);
      for(const s of sides)m.box(u+s*.435,z,.506,.36,y,y+.23,ivory);
    }
  }
  for(const s of sides) {
    m.box(s*6.939,6.93,1.27,.37,5.22,6.33,ivory);
    m.box(s*6.939,6.93,1.33,.472,6.33,6.446,muted);
    m.rect(s*6.939,6.93,1.27,.37,6.33,5.2);
  }
}

function stairGate(m) {
  for(const s of sides){
    m.box(s*4.094,7.427,5.56,.34,5.204,6.367,ivory);
    m.box(s*4.094,7.427,5.657,.439,6.367,6.476,muted);
    m.rect(s*4.094,7.427,5.56,.34,6.44,5.2);
    m.box(s*1.245,7.427,.206,.214,5.22,7.49,vermilion);
    m.rect(s*1.245,7.427,.206,.214,7.49,5.22);
    const p=(x,z)=>[x,7.89-.203*Math.abs(x),7.427+z];
    m.face(p(0,.92),p(s*1.58,.92),p(s*1.58,-.92),p(0,-.92),charcoal,TEX.tile);
    m.beam(p(0,.92),p(s*1.58,.92),.13,ivory);
    m.beam(p(0,-.92),p(s*1.58,-.92),.13,ivory);
  }
  paintedBeam(m,0,7.427,3.104,.23,7.285,.243);
  m.beam([0,7.93,6.45],[0,7.93,8.4],.19,muted);
}

// Three bays and two galleries above the vaulted gate. The pair of
// tortoise plinths belong to the south posts of the four-column core.
export function kuju(m) {
  m.ring(0,0,19.6,25.4,-.36,19.47,25.25,.075,muted,44,0x8a9957);
  m.tread(0,0,10.8,47,.075);
  m.tread(0,0,26,33,.075);
  m.tread(0,0,37.62,9,.075);
  slab(m,0,0,4.23,15.44,.054,.144,0xc1bba9);
  for(const s of sides) {
    m.frame(0,0,s*PI/2,()=>{
      slab(m,0,18.576,1.96,1.475,.022,.14,0xcec8b9);
      flanks(m);
      stairGate(m);
    });
    m.frame(0,0,s===1?0:PI,()=>parapet(m));
    for(const u of sides) {
      for(const [x,z,r] of [[12.8,9.3,.62],[10.3,12.3,1.25],[7.9,12.6,.86],[4.58,10.99,.54]])
        shrub(m,x*s,z*u,.071,r*(u>0?1:.74),s*x+z*u);
    }
  }
  if(m.near) {
    const N=84;
    const p=i=>[19.452*cos(i*TAU/N),.076,25.231*sin(i*TAU/N)];
    for(let i=0;i<N;i++)m.beam(p(i),p(i+1),.174,i%2?0xbcbcad:stone);
    m.frame(18.37,4.32,-PI/2,()=>{
      m.box(0,0,1.27,.59,.063,.34,muted);
      m.box(0,0,1.02,.295,.32,1.66,stone);
      m.box(0,.157,.85,.042,.52,1.49,0xadb3af);
      for(let i=0;i<8;i++)m.box(0,.195,i?.72:.39,.036,1.32-.092*i,1.355-.092*i,0x667171);
      m.rect(0,0,1.24,.56,1.66);
    });
  }
  arch(m);
  const xs=[-5.35,-2.15,2.15,5.35],zs=[-5,-2,2,5];
  for(const x of xs)for(const z of zs){
    const carved=Math.abs(x)<3 && z===2;
    if(carved)turtle(m,x,z,5.22);
    post(m,x,z,carved?5.82:5.22,8.536,.262,!carved);
  }
  frameBeams(m,xs,zs,8.536);
  m.frame(0,0,PI/2,()=>frameBeams(m,zs,xs,8.72));
  for(const a of [0,PI/2,PI,3*PI/2])m.frame(0,0,a,()=>{
    const w=a%PI?10:10.7,d=a%PI?5.35:5;
    paintedBeam(m,0,d+.94,w+1.84,.344,9.12,.317);
    for(const x of [-w/2,0,w/2]) {
      m.beam([x,8.384,d],[x,9.32,d+1.37],.226,teal);
      if(m.near)m.box(x,d+.468,.37,.72,8.917,9.15,vermilion);
    }
  });
  tiledRoof(m,16.46,15.74,9.49,1.384,3.61,true);
  m.box(0,0,9.3,8.79,10.54,11.192,teal);
  m.box(0,0,8.95,8.64,11.18,11.295,0xb38456);
  const X=[-4.21,-2.15,2.15,4.21],Z=[-4.05,-2,2,4.05];
  for(const x of X)for(const z of Z) {
    const core=Math.abs(x)<3 && Math.abs(z)<3;
    post(m,x,z,core?9.1:11.266,13.37,.214,false);
  }
  frameBeams(m,X,Z,13.37);
  m.frame(0,0,PI/2,()=>frameBeams(m,Z,X,13.57));
  for(const a of [0,PI/2,PI,3*PI/2])m.frame(0,0,a,()=>{
    const w=a%PI?8.12:8.44,z=a%PI?4.294:4.14;
    m.box(0,z,w,.122,11.42,11.591,vermilion);
    m.box(0,z+.078,w+.065,.125,11.98,12.104,walnut);
    const n=m.near?18:6;
    for(let i=0;i<=n;i++) {
      const x=w*(i/n-.5);
      m.beam([x,11.29,z],[x,12.08,z+.08],i%3?.064:.106,vermilion);
      if(m.near && i%3===0)m.box(x,z+.08,.114,.115,12.081,12.173,gilt);
    }
    m.box(0,z-.57,w+.77,.369,13.962,14.28,teal);
  });
  m.box(0,0,4.32,4.04,14.33,14.48,0x8a593d);
  if(m.near)for(const a of [0,PI/2])m.frame(0,0,a,()=>{
    for(let i=-2;i<=2;i++)m.box(0,i,4.36,.079,14.227,14.36,teal);
  });
  for(const x of [-2.15,2.15])m.box(x,0,.345,.34,13.954,16.14,vermilion);
  m.box(0,0,7.74,.34,16.105,16.45,teal);
  signboard(m,12.96,4.512,2.57,gate);
  tiledRoof(m,12.81,12.28,14.24,2.49,2.219);
}

// Sinuiju. The white tile finish follows the later facade, rather than
// the pale green finish in earlier photographs. The canopy and tracks
// are separate features from the front of the station.
const porcelain=0xeeeae2, shadow=0x938e84, steel=0x697074, dark=0x242931;
const bronze=0x927551, blue=0x586871;

function glassDoors(m,x,z,w,y,h,n) {
  m.box(x,z,w,.168,y,y+h,dark,TEX.glass,w/n,h*.72);
  if(!m.near)return;
  for(let j=0;j<=n;j++)
    m.box(x+w*(j/n-.5),z+.105,.098,.086,y,y+h,steel);
  for(const dh of [0,h*.72,h-.121])
    m.box(x,z+.117,w,.089,y+dh,y+dh+.118,steel);
  for(let i=1;i<n;i+=2)for(const s of sides) {
    const u=x+w*(i/n-.5)+s*.148;
    m.box(u,z+.19,.057,.068,y+1.03,y+1.79,bronze);
    for(const b of [1.1,1.72])m.box(u,z+.147,.046,.096,y+b,y+b+.065,bronze);
  }
}

// Each bay contains a pair of tall sash windows with a short transom.
function windows(m,x,z,w,y,h) {
  m.wall([x-w/2,y,z],[x+w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],blue,TEX.glass,4,2);
  if(!m.near)return;
  for(let j=-2;j<=2;j++) {
    const u=x+j*w/4;
    if(j===0||Math.abs(j)===2)m.box(u,z+.044,j?.143:.471,.159,y-.045,y+h+.078,porcelain);
    else m.box(u,z+.034,.064,.093,y,y+h,shadow);
  }
  m.box(x,z+.05,w,.113,y+h*.69,y+h*.69+.098,porcelain);
  m.box(x,z+.11,w+.338,.32,y-.19,y+.019,0xe0ddd2);
  m.box(x,z+.079,w+.176,.244,y+h-.066,y+h+.13,shadow);
}

function bays(m,width,z,n) {
  const span=width/n;
  for(let i=0;i<n;i++){
    const x=span*(i+.5-n/2);
    for(const y of [1.648,7.88,13.62])windows(m,x,z+.046,span*.772,y,y<3?4.1:3.43);
    if(m.near)m.box(x,z+.13,span*.89,.39,18.05,18.29,shadow);
  }
  for(let i=0;i<=n;i++){
    const u=span*(i-n/2);
    m.box(u,z+.193,.665,.627,.44,19.26,porcelain);
    if(m.near){
      m.box(u,z+.31,.727,.505,.344,1.12,steel);
      m.box(u,z+.29,.846,.579,18.07,18.46,0xe5dfce);
      m.box(u,z+.501,.264,.087,1.128,17.95,0xd5d3c9);
    }
  }
}

function wing(m,side) {
  const left=side<0?-45.1:13.06,right=side<0?-11.417:44.71;
  const x=(left+right)/2,w=right-left,tip=side<0?left+5.28:right-5.28;
  m.box(x,2.345,w,14.36,.09,19.574,porcelain);
  m.box(tip,-7.192,10.56,4.726,.09,19.574,porcelain);
  m.rect(x,2.345,w,14.36,19.58);
  m.rect(tip,-7.192,10.56,4.726,19.58);
  m.box(x,2.345,w+.544,14.87,18.78,19.37,0xdedcd2);
  m.box(x,2.345,w+.72,15.112,19.46,19.72,steel);
  m.box(tip,-7.547,10.96,4.69,19.46,19.72,steel);
  m.box(x,9.516,w,.489,.079,.89,steel);
  m.frame(x,0,0,()=>bays(m,w-.58,9.54,6));
  m.frame(tip+5.28*side,-.018,-side*PI/2,()=>bays(m,18.424,0,4));
  m.frame(tip,-9.574,PI,()=>bays(m,9.9,0,2));
  m.frame(x-5.28*side,-4.853,PI,()=>bays(m,w-11.23,0,4));
  // The skyline has individual red letter panels. Resolve their rhythm
  // and coloured faces only, without transcribing slogans or names.
  const n=side>0?14:13,step=(w-2.83)/n;
  for(let j=0;j<n;j++) {
    const u=x+(j-(n-1)/2)*step;
    m.box(u,9.315,step*.932,.19,19.724,22.296,0xe8e5da);
    const a=19.92,b=22.12;
    m.face([u-step*.4,a,9.447],[u+step*.4,a,9.447],[u+step*.4,b,9.447],[u-step*.4,b,9.447],0x9a352d);
    if(m.near) {
      m.beam([u,21.65,9.188],[u,19.682,7.828],.088,steel);
      m.box(u,9.49,step*.58,.044,21.541,21.635,0xac4035);
      m.box(u,9.49,step*.58,.044,20.22,20.315,0xa33731);
    }
  }
  // Platform-side exits are separate single-storey projections.
  const entry=x-3.17*side;
  m.frame(entry,-9.48,PI,()=>{
    m.box(0,-2.345,16.2,4.69,.16,6.952,porcelain,m.near?TEX.panel:0,.772,.68);
    m.rect(0,-2.345,16.2,4.69,7.12);
    m.box(0,-1.964,16.92,5.671,6.756,7.282,shadow);
    for(const u of [-5.14,0,5.14])glassDoors(m,u,.087,4.292,.62,4.295,4);
    panel(m,0,.126,3.642,5.166,6.198,platform);
  });
}

function clockFace(m,x,z,y,r) {
  const n=m.near?32:14;
  const pos=(a,d)=>[x+r*cos(a),y+r*sin(a),z+d];
  const tex=a=>mix(mix(dial[0],dial[1],.5+.5*cos(a)),mix(dial[3],dial[2],.5+.5*cos(a)),.5+.5*sin(a));
  for(let j=0;j<n;j++) {
    const a=j*TAU/n,b=(j+1)*TAU/n;
    m.face(pos(a,0),pos(b,0),pos(b,.217),pos(a,.217),steel);
    m.tri([x,y,z+.217],pos(a,.217),pos(b,.217),0xffffff,atlas,[mix(dial[0],dial[2],.5),tex(a),tex(b)]);
  }
}

// The station hall is a walkable study between the two photographed
// elevations. The platform cart and entrance shop follow a travel account.
// The counters, queue space, lighting, clock and seats are estimates.
const ticketPatch=uv(154,193,96,17),shopPatch=uv(154,213,96,17),trainPatch=uv(154,233,96,17);
const lino=.982,trim=0x4a6965,stool=0x37616a,beech=0xa06238;
function doorway(m,x,z,w,d,h){
  m.box(x,z,w,d,.596,h,porcelain);
  m.rect(x,z,w,d,h,.596);
}
function ceilingLights(m){
  for(const x of [-5.86,0,5.86])for(const z of [-3.934,1.322,6.362,10.611]){
    m.box(x,z,2.146,.537,6.132,6.42,steel);
    const panelY=6.127;
    m.face([x-1,panelY,z-.193],[x+1,panelY,z-.193],[x+1,panelY,z+.193],[x-1,panelY,z+.193],0xffebc2,atlas,uv(179,130,5,5));
  }
}
// A row of moulded chairs with a shared metal rail.
function seats(m,x,z,y,angle){
  m.frame(x,z,angle,()=>{
    m.rect(0,0,3.196,.697,y+.897,y);
    if(!m.near){
      m.box(0,.011,3.17,.542,y+.382,y+.466,stool);
      m.box(0,-.24,3.17,.096,y+.462,y+.912,stool,0,1,1,trim);
      for(const s of sides){
        const u=s*1.064;
        m.face([u,y,-.25],[u,y,.25],[u,y+.382,.25],[u,y+.382,-.25],steel);
      }
      return;
    }
    m.box(0,-.021,3.183,.115,y+.287,y+.414,steel);
    for(const s of sides){
      m.box(s*1.064,0,.095,.533,y,y+.095,steel);
      m.box(s*1.064,0,.085,.083,y+.061,y+.391,shadow);
    }
    for(let k=-2;k<=2;k++){
      const u=k*.641;
      m.box(u,.011,.602,.542,y+.382,y+.466,stool);
      m.box(u,-.24,.602,.096,y+.462,y+.86,stool);
      m.box(u,-.238,.571,.107,y+.859,y+.912,trim);
    }
    for(const s of sides)m.box(s*1.574,-.015,.054,.443,y+.64,y+.718,steel);
  });
}
function casedBag(m,x,z,w,y,t,c){
  m.box(x,z,w,.308,y,y+t,c);
  if(!m.near)return;
  for(const s of sides){
    m.box(x+w*.295*s,z,.047,.319,y+.008,y+t+.014,bronze);
    m.box(x+.129*s,z,.034,.044,y+t,y+t+.092,walnut);
  }
  m.box(x,z,.289,.044,y+t+.083,y+t+.126,dark);
  m.box(x,z+.163,.152,.027,y+t*.55,y+t*.84,ivory);
}
function goods(m,x,z,y,n){
  for(let j=0;j<n;j++){
    const u=x+j*.161;
    m.box(u,z,.146,.146,y,y+.234,0x8fb6b1);
    m.box(u,z,.15,.151,y+.051,y+.141,0xf1e1b6);
    m.box(u,z,.067,.067,y+.234,y+.312,blue);
  }
}
function ticketDesk(m){
  m.frame(-10.21,5.395,-PI/2,()=>{
    m.rect(0,-.149,7.062,3.731,4.956,lino);
    m.box(0,.036,6.987,3.572,lino,lino+.926,trim);
    m.box(0,.062,7.083,3.57,4.754,5.258,trim);
    m.box(0,1.896,6.975,.381,1.917,2.023,beech);
    m.box(0,1.211,6.976,.093,2.047,4.8,walnut);
    if(!m.near){
      panel(m,0,1.908,2.847,4.752,5.256,ticketPatch);
      m.wall([-3.48,2.02,1.715],[3.48,2.02,1.715],[-3.48,4.76,1.715],[3.48,4.76,1.715],0x658086,TEX.glass,3);
      return;
    }
    for(let j=-1;j<=1;j++){
      const x=j*2.246;
      m.box(x,1.266,1.867,.062,2.227,4.676,0x425354);
      m.box(x,1.715,1.91,.079,2.382,4.62,0x658086,TEX.glass,3.4,2.6);
      for(const s of sides)m.box(x+.975*s,1.716,.058,.156,2.018,4.717,bronze);
      m.box(x,1.649,.762,.241,2.018,2.127,steel);
      m.box(x-.33,1.986,.191,.143,2.025,2.047,ivory);
      m.box(x-.33,1.986,.043,.145,2.047,2.067,0xa84434);
      m.box(x,1.765,.519,.028,3.197,3.264,bronze);
    }
    panel(m,0,1.908,2.847,4.752,5.256,ticketPatch);
  });
}
function shop(m){
  m.frame(10.156,6.43,PI/2,()=>{
    m.rect(0,0,6.784,3.489,4.935,lino);
    m.box(0,.068,6.689,3.364,lino,lino+.961,walnut);
    m.box(0,1.537,6.73,.667,1.899,2.038,0xd7b888);
    m.box(0,-.854,6.688,.689,lino+.95,4.828,walnut);
    m.box(0,0,6.712,3.516,4.526,5.178,bronze);
    for(const s of sides)m.box(s*3.272,.013,.141,3.418,lino+.92,4.586,beech);
    if(!m.near)return panel(m,0,1.816,3.515,4.531,5.16,shopPatch);
    for(let j=0;j<3;j++){
      const y=2.04+j*.749;
      m.box(0,-.332,6.678,.613,y,y+.081,beech);
      for(let i=0;i<14;i++){
        const x=(i-6.5)*.431,t=y+.482+.14*rnd(j*32+i);
        const col=[0xac4d36,0xd7b863,0x426466,0x8d4c2a,0x99ae90][Math.floor(rnd(i+41*j)*5)];
        m.box(x,-.253,.356,.293,y+.087,t,col);
        m.box(x,-.099,.289,.023,t-.256,t-.129,ivory);
      }
    }
    for(const x of [-2.934,1.983])goods(m,x,1.371,2.04,7);
    m.box(.642,1.446,.748,.343,2.041,2.216,0xdcd0b3);
    m.box(.642,1.392,.66,.181,2.211,2.477,steel);
    panel(m,0,1.816,3.515,4.531,5.16,shopPatch);
  });
}
function waitingRoom(m,half){
  // The clock tower spans the hall. Separate the walls from that upper floor
  // so walking under the clock never selects the roof.
  m.box(0,1.843,2*half,20.868,6.38,23.633,porcelain,m.near?TEX.panel:0,1.43,1.17);
  m.loft(0,2.706,25.327,23.364,24.159,6.38);
  slab(m,0,3.422,24.01,17.736,.377,lino,0xc2bba6);
  m.frame(0,-5.446,PI,()=>stairs(m,0,23.994,.62,lino,2,.489));
  for(const s of sides){
    doorway(m,s*(half-.22),1.843,.443,20.868,6.387);
    doorway(m,s*9.685,-6.826,4.565,3.526,6.387);
    doorway(m,s*7.863,-8.357,8.751,.462,6.387);
    doorway(m,s*9.793,11.964,4.918,.571,6.387);
    doorway(m,s*1.708,12.091,.295,.356,5.963);
    doorway(m,s*5.018,12.172,6.36,.172,5.971);
  }
  m.box(0,12.098,15.142,.377,5.968,6.389,porcelain);
  m.rect(0,12.098,15.142,.377,6.389,5.968);
  m.box(0,-8.43,7.384,.356,5.384,6.396,porcelain);
  m.rect(0,-8.43,7.384,.356,6.396,5.384);
  // The default and detailed meshes share one collision map, even while
  // the separate detail download is pending or unavailable.
  m.box(0,12.369,3.641,.144,4.641,5.979,dark);
  m.rect(0,12.369,3.641,.144,5.979,4.641);
  m.box(0,-8.678,3.874,.186,4.011,5.463,dark);
  m.rect(0,-8.678,3.874,.186,5.463,4.011);
  for(const s of sides){
    if(m.near){
      m.box(s*1.694,12.013,.184,1.992,lino,4.651,trim,TEX.glass,1.31,3.179);
      m.box(s*1.682,11.027,.232,.083,lino,4.667,bronze);
      m.box(s*1.552,11.564,.135,.107,1.922,2.868,bronze);
      m.box(s*2.671,-8.804,1.788,.197,.621,4.891,trim,TEX.glass,1.802,4.39);
      m.rect(s*2.671,-8.804,1.788,.197,4.891,.62);
      m.box(s*1.783,-8.909,.079,.221,.622,4.377,bronze);
      m.box(s*2.016,-8.67,.053,.095,1.688,2.381,ivory);
    }
    for(const z of [-4.477,.793])seats(m,s*5.437,z,lino,z<0?0:PI);
    seats(m,s*10.235,-2.487,lino,s*PI/2);
    m.box(s*3.764,-6.122,.187,1.356,lino-.367,1.974,steel);
    m.rect(s*3.764,-6.122,.187,1.356,1.974,.615);
  }
  if(m.near)ceilingLights(m);
  ticketDesk(m);
  shop(m);
  m.box(0,-8.184,4.379,.223,4.211,5.092,trim);
  panel(m,0,-8.026,4.147,4.28,5.031,trainPatch);
  if(m.near)for(const s of sides)clockFace(m,s*5.528,-8.065,4.414,.954);
  casedBag(m,-3.167,.791,.841,lino,.609,0x88432e);
  m.rect(-3.167,.791,.841,.338,1.706,lino);
  casedBag(m,3.077,-4.431,.762,lino,.537,0x596350);
  m.rect(3.077,-4.431,.762,.338,1.63,lino);
}
function refreshmentCart(m,x,z,y,angle){
  m.frame(x,z,angle,()=>{
    m.rect(0,0,1.827,.716,y+1.327,y);
    if(!m.near){
      m.box(0,0,1.648,.687,y+.16,y+.947,0x316768,0,1,1,ivory);
      for(const s of sides)m.box(.577*s,0,.35,.594,y,y+.345,shadow);
      m.box(0,0,1.192,.341,y+.946,y+1.263,beech);
      return;
    }
    const wheel=0x393330;
    for(const s of sides)for(const t of sides){
      const u=.577*s,v=.263*t;
      const roll=(a,r,b)=>[u+r*Math.sin(a),y+.182+r*Math.cos(a),v+b];
      for(let j=0;j<10;j++){
        const a=j*PI/5,b=(j+1)*PI/5;
        m.face(roll(a,.181,-.035),roll(b,.181,-.035),roll(b,.181,.035),roll(a,.181,.035),wheel);
        for(const h of [-.036,.036]){
          m.tri(roll(a,.181,h),roll(b,.181,h),roll(0,0,h),wheel);
          m.tri(roll(a,.114,h*1.24),roll(b,.114,h*1.24),roll(0,0,h*1.24),steel);
        }
      }
    }
    m.box(0,0,1.586,.636,y+.34,y+.88,0x316768);
    m.box(0,0,1.648,.687,y+.863,y+.947,ivory);
    for(const h of [.398,.736])m.box(0,0,1.591,.644,y+h,y+h+.053,0xe4cb90);
    for(const s of sides)m.box(.811,s*.269,.44,.062,y+.82,y+.881,steel);
    m.box(1.02,0,.083,.596,y+.813,y+.917,beech);
    for(const v of [-.167,.057])goods(m,-.633,v,y+.949,4);
    for(let j=0;j<7;j++){
      const u=.077+(j%3)*.235,v=-.172+Math.floor(j/3)*.171;
      const t=y+1.226+.08*rnd(j);
      m.box(u,v,.21,.155,y+.947,t,[0xd2944d,0xc5573a,0xc2b152][j%3]);
      m.box(u,v,.193,.164,t-.167,t-.083,ivory);
    }
  });
}

function concourse(m) {
  waitingRoom(m,12.24);
  m.box(0,2.711,24.938,23.167,23.308,23.887,0xd2cfc5);
  m.box(0,2.711,25.327,23.364,23.86,24.159,steel);
  for(const s of sides) {
    m.box(s*10.04,13.152,4.4,1.793,.056,23.308,porcelain);
    m.rect(s*10.04,13.152,4.4,1.793,23.308);
    if(m.near)for(let j=0;j<6;j++)
      m.box(s*10.04,14.069,4.324,.074,9.29+1.825*j,9.37+1.825*j,0xbcb9af);
    glassDoors(m,s*10.01,14.12,2.622,1.14,4.21,2);
    m.box(s*10.012,14.331,3.15,.374,1.037,1.648,steel);
  }
  m.box(0,13.145,15.711,1.779,19.336,23.366,porcelain);
  m.rect(0,13.145,15.71,1.779,23.366,19.336);
  panel(m,0,14.115,16.37,20.042,22.991,station);
  m.box(0,13.197,15.615,.64,7.736,19.392,dark);
  m.wall([-7.724,7.77,13.55],[7.724,7.77,13.55],[-7.724,19.29,13.55],[7.724,19.29,13.55],0x35343c,TEX.glass,9,7);
  if(m.near) {
    for(let j=-4;j<=4;j++)m.box(j*1.72,13.578,.053,.067,7.749,19.35,0x38363a);
    for(let j=1;j<=6;j++)m.box(0,13.58,15.49,.084,7.75+j*1.65,7.814+j*1.65,0x393a40);
  }
  clockFace(m,0,13.62,15.928,1.439);
  // Raised entrance, glazed vestibule and cantilevered portico.
  slab(m,0,15.213,28.1,5.992,.05,.982,0xb1aa9d);
  stairs(m,18.209,26.496,.122,.982,5,.382,true);
  m.box(0,15.095,29.16,6.24,6.631,7.698,0xd7d6cd);
  m.box(0,15.147,29.488,6.398,7.689,7.934,shadow);
  m.loft(0,15.147,29.488,6.398,7.934,6.631);
  for(const s of sides){
    m.box(11.51*s,17.14,.772,.764,.982,6.695,porcelain);
    m.rect(11.51*s,17.14,.772,.764,6.695);
    for(const x of [2.128,3.011,6.567,7.472,12.278]) {
      const u=x*s;
      // Both caps of the short-range columns meet the slab and canopy.
      if(m.near)m.disc(u,16.99,.151,.978,6.658,0xd6d5c9,10);
      else m.ring(u,16.99,.151,.151,.978,.151,.151,6.658,0xd6d5c9,6,null);
      m.rect(u,16.99,.294,.294,6.658);
      if(m.near) {
        m.disc(u,16.99,.218,.971,1.34,steel,8);
        m.disc(u,16.99,.239,6.187,6.651,ivory,8);
      }
    }
  }
  for(const x of [-4.984,4.984])glassDoors(m,x,12.363,4.534,.987,4.989,4);
  m.frame(0,-8.632,PI,()=>{
    for(const s of sides)glassDoors(m,s*2.741,.16,1.843,.62,4.791,2);
    m.box(0,.938,13.754,2.274,6.731,7.151,steel);
    m.box(0,.4,12.742,1.324,14.287,14.642,steel);
    m.loft(0,.947,13.754,2.274,7.151,6.731);
    for(const s of sides){
      m.box(s*6.19,.322,.553,.779,.62,14.341,porcelain);
      m.rect(s*6.19,.322,.553,.779,14.341);
      if(m.near)m.beam([s*5.72,12.563,.431],[s*5.72,14.442,1.132],.082,steel);
    }
    m.box(0,.678,6.432,.443,7.127,11.17,shadow);
    panel(m,0,.937,6.214,7.294,11.053,mural);
  });
}

// A thin roof over open tracks. The two rows of full-height posts sit
// on their respective platform centrelines, outside the running lines.
function shed(m,x,z,length,depth,eave,rise,piers,n) {
  const W=length/2,D=depth/2,base=eave-.662;
  const at=(u,v)=>[x+u,eave+rise*(1-(v/D)**2),z+v];
  // Follow the curved ribs on winter platform views. Match the walk
  // surface in narrow strips instead of leaving a box across the eaves.
  const cuts=piers.length===2?24:12;
  for(let j=0;j<cuts;j++){
    const p=D*(2*j/cuts-1),q=D*(2*(j+1)/cuts-1);
    const a=at(-W,p),b=at(W,p),c=at(-W,q),d=at(W,q);
    m.wall(c,d,a,b,0x9faeb0,m.near?TEX.panel:0,length/2.83,(q-p)/4.25);
    m.face(lift(b,-.17),lift(a,-.17),lift(c,-.17),lift(d,-.17),0xa3a29a);
    for(const [r,s] of [[c,a],[b,d]])m.face(lift(r,-.17),lift(s,-.17),s,r,0x596971);
    if(!j||j===cuts-1){
      const [r,s]=j?[c,d]:[b,a];
      m.face(lift(r,-.17),lift(s,-.17),s,r,steel);
    }
    if(m.near){
      // Resolve the steeper edges in half courses. Each step stays below
      // 20 cm, while the roof still fits in the original set of draws.
      const n=Math.ceil(Math.abs(c[1]-a[1])/.198);
      for(let k=0;k<n;k++){
        const t=(k+.5)/n;
        m.loft(x,z+p+t*(q-p),length,(q-p)/n,a[1]+t*(c[1]-a[1]),base-.24);
      }
      if(j%2===0)m.beam(lift(a,-.231),lift(b,-.231),.145,steel);
    }
  }
  for(let i=0;i<n;i++){
    const u=length*((i+.5)/n-.5),p=x+u;
    for(const v of piers) {
      const b=piers.length===2?.811:.702;
      m.box(p,v,b,b,.48,base,0xc6c5bb);
      m.rect(p,v,b,b,base);
      if(m.near) {
        m.box(p,v,b+.037,b+.038,.548,1.52,steel);
        m.box(p,v,b+.223,b+.344,base-.5,base+.08,shadow);
      }
    }
    m.beam([p,base,z-D],[p,base,z+D],.227,steel);
    if(m.near) {
      const count=piers.length===2?16:4;
      for(let j=0;j<count;j++){
        const a=D*(2*j/count-1),b=D*(2*(j+1)/count-1);
        const bottom=v=>[p,base,z+v],top=v=>lift(at(u,v),-.21);
        m.beam(j%2?top(a):bottom(a),j%2?bottom(b):top(b),.119,steel);
        if(j%2)m.beam(top(a),bottom(a),.108,shadow);
      }
      for(const v of piers) {
        m.box(p+1.692,v,1.611,.398,base-.24,base-.095,ivory);
        m.beam([p,base,v],[p+2.491,base,v],.102,steel);
      }
    }
  }
  for(const v of piers) {
    m.beam([x-W,base,v],[x+W,base,v],.222,steel);
    if(m.near)for(const s of sides){
      const p=x+s*(W-12.69);
      m.frame(p,v,s*PI/2,()=>{
        m.box(0,0,3.92,.135,base-1.813,base-.71,porcelain);
        for(const t of sides) {
          m.frame(0,0,t>0?0:PI,()=>panel(m,0,.099,3.73,base-1.742,base-.785,platform));
          m.box(t*1.258,0,.078,.077,base-.717,base,steel);
        }
      });
    }
  }
}

function island(m,x,z,w,d) {
  const h=.721;
  m.box(x,z,w,d,.013,h-.02,0x9f9e95,m.near?TEX.stone:0,2.1,.5);
  m.tread(x,z,w,d,h);
  if(m.near) {
    m.wall([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x-w/2,h,z-d/2],[x+w/2,h,z-d/2],0xbbb7aa,TEX.paving,w/1.94,d/1.64);
    for(const s of sides){
      m.box(x,z+s*(d/2-.71),w,.121,h-.009,h+.034,0xe8d493);
      m.box(x,z+s*(d/2-.111),w,.224,h-.057,h+.022,0xd3cdb7);
    }
  }
  for(const s of sides)m.frame(x+s*w/2,z,-s*PI/2,()=>stairs(m,0,d-.32,.25,h,3,.455));
}

export function sinuiju(m) {
  slab(m,0,23.93,109,65.92,-.34,.122,0xadafa9,TEX.paving);
  for(const s of sides) {
    wing(m,s);
    m.box(.71+s*.268,38.52,.175,36.56,.108,.151,0xc8b485);
    // Paired planters on the outer portions of the forecourt.
    for(const x of [20.82,35.64]) {
      m.box(x*s,13.56,4.64,1.781,.093,.536,0xbdb4a0,TEX.stone,1.08,.388);
      m.box(x*s,13.56,4.384,1.568,.529,.648,0x67553d);
      m.rect(x*s,13.56,4.64,1.78,.626);
      for(const j of [-1,0,1])shrub(m,x*s+j*1.34,13.56,.63,j?.757:.982,x*s+j);
    }
  }
  slab(m,0,-11.571,96,13.72,.043,.62,0xb7b8b2,TEX.paving);
  for(const s of sides)m.frame(48*s,-12.42,-s*PI/2,()=>stairs(m,0,10.42,.149,.62,3,.44));
  m.frame(.815,0,0,()=>concourse(m));
  shed(m,0,-15.03,91.08,8.79,12.19,1.28,[-15.27],8);
  for(const x of [-17.08,-5.72,5.72,17.08]){
    if(!m.near){
      m.box(x+.61,-15.26,.34,.34,.614,1.39,0x285741,0,1,1,0x1d2a26);
      continue;
    }
    m.disc(x+.61,-15.26,.18,.614,1.38,0x285741,10);
    m.disc(x+.61,-15.26,.148,1.383,1.409,0x1d2a26,10);
    m.rect(x+.61,-15.26,.34,.34,1.39);
  }
  refreshmentCart(m,11.812,-15.517,.62,0);
  refreshmentCart(m,1.2,-40.865,.721,PI);
  island(m,141,-40.827,363.29,8.915);
  island(m,141,-57.47,363.29,6.19);
  shed(m,140.759,-48.389,370.766,46.282,9.678,2.37,[-40.827,-57.47],26);
}
