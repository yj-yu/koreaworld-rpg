// The upper Amnok and the Paektu plateau. Dimensions in local metres.
// Pavilion details, the exact post-relocation site and the individual trees
// are estimates. Rail bridge views are confined to the Manpo shore.
import { PI, TAU, TEX, abs, cos, hypot, max, min, mix, round, sin, tint } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, brackets, panel, roof }=templeCraft;
const pair=[-1,1], axes=[0,180], faces=[0,90,180,270];
const seq=n=>Array.from({length:n},(_,i)=>i);
const vary=k=>sin(23.427*k+18.371*sin(k*17.69+1.167));
const up=([x,y,z],dy)=>[x,y+dy,z];
const move=([x,y,z],u,v,w)=>[x+u,y+v,z+w];
const arch=TEX.arch,lime=0xeae1cf,stone=0xb8ad9c,ash=0x888177,tuft=0x6f8747;
const chestnut=0x713227,teal=0x2e5148,cream=0xefe4c6,joint=0x4b352a;
function patch(x,y,w,h) {
  const uv=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const grain=patch(65,166,46,44),floral=patch(121,5,126,30),cloud=patch(118,137,134,33);
const falls=patch(172,67,79,64),ripples=patch(4,138,106,20);
const bonded=patch(4,166,54,85),rivets=patch(64,217,47,34),wood=patch(119,231,132,21);
const waterName=patch(118,175,134,24),gateName=patch(118,203,134,23);
const basalt=k=>patch(4+11*(1+vary(k)),5+14*(1+vary(k+1)),84,95);

// Within the same frame as the mesh, each tread carries a horizontal
// contact surface. A loft has a second surface below for walkers underneath.
function platform(m,x,z,w,d,y,b,c,upper=false,top=c) {
  m.box(x,z,w,d,b,y,c,0,1,1,top);
  if(upper)m.loft(x,z,w,d,y,b);
  else m.tread(x,z,w,d,y);
}
function paving(m,x,z,w,d,y,n,k,c,uv=grain,h=.016){
  if(!m.near)return;
  const du=w/n,dv=d/k;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const a=x-w*.5+i*du+h,b=z-d*.5+j*dv+h;
    const u=a+du-h*2,v=b+dv-h*2;
    m.face([a,y,v],[u,y,v],[u,y,b],[a,y,b],tint(c,1+.059*vary(24*i+j)),arch,uv);
  }
}
function between(m,a,b,fn){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  m.frame(a[0],a[2],Math.atan2(dz,dx),()=>fn(hypot(dx,dz)));
}
function parapet(m,a,b,n,c,h=1.02,w=.081,collide=true){
  const p=(i,y)=>up(mix(a,b,i/n),y);
  m.beam(p(0,h),p(n,h),w*1.255,c);
  for(let j=0;j<=n;j++){
    m.beam(p(j,-.046),p(j,h+.047),w,c);
    if(m.near)m.beam(p(j,-.041),p(j,.143),w*1.55,tint(c,.812));
  }
  if(m.near)m.beam(p(0,h*.482),p(n,h*.482),w*.69,tint(c,.901));
  if(collide)between(m,a,b,l=>m.rect(l/2,0,l+w,w*1.36,max(a[1],b[1])+h));
}
function flight(m,x,z,start,end,width,run,count,c,flank=false){
  const t=(end-start)/count;
  if(!m.near){
    const d=run*count;
    m.face([x,start,z+width/2],[x+d,end,z+width/2],[x+d,end,z-width/2],[x,start,z-width/2],c);
    for(const s of pair){
      const v=z+s*width/2;
      m.tri([x,start,v],[x+d,start,v],[x+d,end,v],tint(c,.809));
    }
    return;
  }
  for(let i=0;i<count;i++){
    const u=x+(i+.5)*run,y=start+(i+1)*t;
    platform(m,u,z,run,width,y,start-.267,tint(c,.781+.041*vary(9+i)),false,tint(c,1+.043*vary(i)));
    const a=[u-run/2-.023,y-.066,z-width/2],b=[a[0],a[1],z+width/2];
    m.face(a,b,up(b,.066),up(a,.066),tint(c,1.157));
    if(flank)for(const s of pair){
      const v=z+s*(width/2+.107);
      m.box(u,v,run,.213,start-.38,y+.152,tint(c,1.08));
      m.rect(u,v,run,.215,y+.33);
    }
  }
}

// Polygonal section rings follow the same splits from bed to crown.
// Longer stones have conspicuous slanted joints along the exposed edges.
function rock(m,x,z,y,w,d,h,k,c=stone,solid=false){
  const n=m.near?7:5;
  const ring=(j,rx,rz,t,du,dv)=>seq(n).map(i=>{
    const a=k+i*TAU/n+.083*vary(k+2*i+7*j),r=1+.175*vary(k+9*i)+.073*vary(i+j+k);
    return [x+w*(du+rx*r*cos(a)),t+.104*h*vary(11*k+i*4+j),z+d*(dv+rz*r*sin(a))];
  });
  const row=[ring(0,.83,.77,y-max(h,1.735),0,0),ring(1,1,1,y+.238*h,0,0),
    ring(2,.71,.57,y+.849*h,.219*vary(k),.213*vary(1+k))];
  for(let i=0;i<n;i++){
    const p=(i+1)%n,u=tint(c,1+.113*vary(k+i));
    for(let j=1;j<3;j++){
      const a=row[j-1],b=row[j];
      m.face(a[p],a[i],b[i],b[p],tint(u,j===1?.78:1),arch,basalt(k+i+2*j));
    }
    m.tri(row[2][p],row[2][i],[x,y+h,z],tint(u,1.109),arch,grain);
  }
  if(solid)m.block(seq(8).map(i=>[x+w*cos(i*PI/4),z+d*sin(i*PI/4)]),y+h);
}
const poplar=[0x65813e,0x537839,0x687f3c,0x577d47,0x426239];
const larch=[0x355439,0x384c37,0x41653e,0x526e42,0x31604a];
function leaf(m,x,z,y,w,d,h,k,c,full=false){
  const n=full&&m.near?7:5;
  const low=[x,y-.52*h,z],top=[x+.14*w,y+h,z-.102*d];
  const rim=seq(n).map(i=>{
    const a=k+TAU*i/n,t=1+.162*vary(i+11*k);
    return [x+w*t*cos(a),y+.183*h*vary(3*i+k),z+d*t*sin(a)];
  });
  for(let i=0;i<n;i++){
    const a=rim[i],b=rim[(i+1)%n],u=tint(c,1+.117*vary(k+i));
    if(full&&m.near){
      const p=move(mix(a,top,.42),.186*(a[0]-x),.134*h,.211*(a[2]-z));
      const q=move(mix(b,top,.42),.186*(b[0]-x),.134*h,.211*(b[2]-z));
      m.face(b,a,p,q,u);
      m.tri(q,p,top,tint(u,1.11));
    }else m.tri(b,a,top,u);
    m.tri(a,b,low,tint(u,.702));
  }
}
function shrub(m,x,z,y,w,k,c=tuft){
  leaf(m,x,z,y+.189*w,w,w*.807,w*.86,k,c,true);
  if(!m.near)return;
  for(const s of pair){
    const a=k+s*1.329;
    leaf(m,x+w*.619*cos(a),z+w*.611*sin(a),y+.283*w,w*.622,w*.66,w*.496,
      a,tint(c,1+.107*vary(k+s)));
  }
}
function tree(m,x,z,y,h,k,fir=false,lean=0,wall=false){
  const base=[x,y-(wall?1.33:5.7),z],top=[x+lean,y+.947*h,z+.068*h*vary(k+1)];
  const r=max(.134,h*.034),c=fir?larch:poplar;
  const axis=t=>mix(base,top,(y+t*h-base[1])/(top[1]-base[1]));
  const oak=fir?0x674634:0x655745;
  if(!m.near){
    m.beam(base,top,r,oak,3);
    for(let i=0;i<2;i++){
      const [u,v,t]=axis((fir?.339:.467)+i*.339),d=h*(fir?.24-.089*i:.283-.077*i);
      leaf(m,u,t,v,d,d*.938,h*(fir?.437:.292),k+i,c[(i+k)%5]);
    }
    return;
  }
  const n=fir?8:6,fork=axis(.287);
  m.beam(base,fork,r,oak,6);
  m.beam(up(fork,-.042),top,.73*r,oak);
  if(!wall)m.rect(x+lean*.24,z,r*1.61,r*1.62,y+h*.63);
  for(let i=0;i<n;i++){
    const a=k+2.418*i,t=i/(n-1),p=axis(.341+t*.558);
    const d=h*(fir?.079-.061*t:.153-.055*t),w=h*(fir?.178-.121*t:.183-.032*t);
    const q=move(p,d*cos(a),h*(.065+.044*vary(i+k)),d*sin(a));
    m.beam(p,q,r*(.461-.188*t),oak,3);
    const paint=c[(i+k)%5];
    leaf(m,q[0],q[2],q[1],w,w*.916,h*(fir?.139:.188),a,paint,!fir);
    if(i%2===0){
      leaf(m,q[0]+w*.676*cos(a),q[2]+w*.609*sin(a),q[1]-.041*h,
        .637*w,.512*w,h*(fir?.105:.141),a+1,tint(paint,1.11));
    }
  }
}
function sign(m,x,z,y,width,height,uv,rot){
  at(m,x,z,rot,()=>{
    for(const s of pair)m.box(s*width*.406,0,.125,.126,y-.27,y+height+.48,joint);
    m.box(0,0,width,.19,y+.39,y+height+.39,teal);
    panel(m,0,.11,width-.092,y+.442,y+height+.337,uv);
    m.box(0,0,width+.179,.274,y+height+.39,y+height+.449,chestnut);
    m.rect(0,0,width,.23,y+height+.46);
  });
}

// White lime caps follow the same 0.49 hip break and upsweep as the tiles.
// The high tips at all four corners and the two ends of the short ridge
// distinguish the old river pavilion from the more recent falls lookout.
function cappedRoof(m,w,d,y,h,c,tall=false){
  roof(m,w,d,y,h,{color:c,fine:tall});
  const W=w/2,D=d/2,fold=.49,inset=min(W*.49,D*.5);
  const rise=t=>h*t*(.58+.42*t),step=t=>h*(.22-.113*t);
  const edge=(s,t)=>[s*(W-inset*min(1,t/fold)),y+rise(t)+step(t)*s**4,D*(1-t)];
  const cap=(a,b,k)=>{
    const p=up(a,.168),q=up(b,.168);
    m.beam(p,q,k,lime);
    if(m.near)m.face(up(a,.079),up(b,.079),up(b,.168+k*.758),up(a,.168+k*.758),cream);
  };
  const r=tall?.232:.163,n=m.near?12:6;
  for(let i=0;i<n;i++)cap(edge(2*i/n-1,1),edge(2*(i+1)/n-1,1),r+.041);
  const ts=m.near?[0,.22,fold,.74,1]:[0,fold,1];
  for(const dir of axes)at(m,0,0,dir,()=>{
    for(const s of pair)for(let i=1;i<ts.length;i++)cap(edge(s,ts[i-1]),edge(s,ts[i]),r);
    if(!m.near)return;
    const a=edge(1,1);
    m.box(a[0]+.04,0,.151,.269,a[1]+.234,a[1]+(tall?.667:.455),lime);
    m.beam(move(a,-.646,.255,0),move(a,.051,tall?.593:.39,0),.15,lime);
    for(const s of pair){
      const p=edge(s,0),q=move(p,s*.1,tall?.711:.452,.179);
      m.beam(up(p,.047),q,r,lime);
      m.beam(move(edge(s,.22),0,.241,0),q,r*.743,lime);
      m.disc(q[0],q[2],.113,q[1]-.106,q[1]+.047,lime,7);
    }
    const ends=(count,w,front)=>{
      for(let i=0;i<count;i++){
        const s=(i+.5)*2/count-1;
        const p=[w*s,y+h*.22*s**4-h*.046,front-.051];
        m.beam(p,move(p,0,0,.114),min(.201,w*1.376/count),tint(c,1.15),6);
      }
    };
    if(!tall)for(const dir of [0,90])at(m,0,0,dir,()=>{
      const side=dir?D:W,front=dir?W:D,n=round(side*7);
      for(let i=0;i<n;i++){
        const s=(i+.5)*2/n-1;
        const p=[side*s,y+h*.22*s**4-h*.067,front-.047];
        m.beam([p[0]*.61,y-.711,p[2]*.62],up(p,-.153),.076,teal);
      }
    });
    ends(tall?56:21,W,D);
    at(m,0,0,90,()=>ends(tall?44:18,D,W));
  });
}
function paintedEaves(m,w,d,n,k,low,high){
  m.box(0,0,w+.816,d+.816,high-.73,high+.09,teal,0,1,1,0x554438);
  for(const dir of faces)at(m,0,0,dir,()=>{
    const a=dir%180?d:w,b=dir%180?w:d,bays=dir%180?k:n;
    brackets(m,a,b/2,bays,low,high-.547,false);
    if(!m.near)return;
    m.box(0,b/2,a+.511,.48,low-.125,low,0x66382e);
    for(let j=0;j<=bays;j++){
      const u=(j/bays-.5)*a;
      m.beam([u,low-.147,b/2+.036],[u,low+.487,b/2+.621],.159,0x477c60);
      m.box(u,b/2+.54,.41,.201,low+.392,low+.568,chestnut);
      panel(m,u,b/2+.654,.388,low+.4,low+.553,patch(121,5,30,28));
    }
  });
  if(!m.near)return;
  const e=high-.762;
  for(let j=0;j<=n;j++)m.box((j/n-.5)*w,0,.211,d+.197,e-.159,e,0x744339);
  for(let i=0;i<=k;i++)m.box(0,(i/k-.5)*d,w+.423,.178,e-.211,e-.087,teal);
  for(let j=0;j<n;j++)for(let i=0;i<k;i++){
    const x=(j/n-.5)*w+.101,z=(i/k-.5)*d+.094,a=x+w/n-.202,b=z+d/k-.188;
    m.face([x,e,b],[a,e,b],[a,e,z],[x,e,z],0xbdb69b,arch,floral);
  }
}

// The reference photograph looks along the nine-metre axis. The long
// columns are continuous through the floor and never occupy the middle bay.
const upper=2.984;
function column(m,x,z,b,t,r,c){
  m.ring(x,z,r*1.244,r*1.244,b,r*1.168,r*1.168,b+.131,ash,m.near?10:5);
  m.ring(x,z,r,r,b+.127,r*.878,r*.878,t,c,m.near?12:6);
  m.rect(x,z,r*1.937,r*1.937,t);
  if(!m.near)return;
  for(const h of [t-.391,t-.145])m.disc(x,z,r*.949,h,h+.062,teal,10);
  m.box(x,z,2.14*r,2.143*r,t-.17,t+.043,0x6b3029);
}
function balcony(m,w,z,n){
  const u=upper,a=w/n;
  m.box(0,z,w+.207,.168,u-.139,u+.083,joint);
  m.box(0,z,w+.199,.128,u+.71,u+.84,teal);
  m.rect(0,z,w+.18,.148,u+.847,u-.091);
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const x=(j+.5)*a-w/2;
    m.box(x,z,a-.063,.112,u+.109,u+.41,chestnut);
    for(const dir of axes)at(m,x,z,dir,()=>{
      panel(m,0,.067,a-.129,u+.127,u+.395,cloud);
    });
  }
  for(let i=0;i<=n;i++){
    const x=i*a-w/2;
    m.box(x,z,.122,.157,u-.109,u+.746,tint(chestnut,.88+.139*vary(22+i)));
    m.box(x,z,.152,.18,u+.67,u+.736,0x977048);
  }
}
function gallery(m){
  const w=9.45,d=6.1,h=upper,x0=-2.38,x1=2.38,z0=.806,z1=2.414;
  const boards=(a,b,u,v)=>{
    platform(m,(a+b)/2,(u+v)/2,b-a,v-u,h,h-.223,0x512f24,true,0x483529);
    paving(m,(a+b)/2,(u+v)/2,b-a,v-u,h+.022,
      max(1,round((b-a)/2.571)),round((v-u)/.24),0xa18077,wood,.009);
  };
  boards(-5.191,5.191,-3.529,z0);
  boards(-5.191,5.191,z1,3.529);
  boards(-5.191,x0,z0,z1);boards(x1,5.191,z0,z1);
  for(const dir of faces)at(m,0,0,dir,()=>{
    const a=dir%180?d:w,b=dir%180?w:d;
    balcony(m,a+.919,b/2+.417,dir%180?12:17);
    m.box(0,b/2,a+.816,.348,h-.481,h-.221,joint);
    if(!m.near)return;
    for(let j=0;j<=(dir%180?4:6);j++){
      const u=(j/(dir%180?4:6)-.5)*a;
      m.box(u,b/2+.228,.239,.68,h-.571,h-.374,0x5d382e);
      m.box(u,b/2+.571,.164,.094,h-.549,h-.428,0x834934);
    }
  });
  for(const s of pair){
    for(let i=0;i<=3;i++)column(m,(i/3-.5)*w,s*d/2,0,5.381,.251,0x91362d);
    column(m,s*w/2,0,0,5.381,.251,0x9b392c);
    m.box(s*1.575,-1.121,.291,4.049,h-.453,h-.124,chestnut);
  }
  m.box(0,0,w,.299,h-.497,h-.201,0x683928);
  if(m.near){
    for(let j=0;j<17;j++){
      const x=(j-8)*.568;
      const z=abs(x)<2.49?-.99:0;
      m.box(x,z,.115,z?3.474:d+.242,h-.325,h-.218,tint(0x83503a,1+.081*vary(j)));
    }
    const z=(z0+z1)/2;
    flight(m,x0,z,0,h,z1-z0,(x1-x0)/17,17,0x976141);
    for(const a of [z0,z1]){
      m.beam([x0,.018,a],[x1,h+.02,a],.152,0x4e362b);
      m.beam([x0,.991,a],[x1,h+1.011,a],.114,0x583022);
      for(let j=0;j<=4;j++){
        const p=mix([x0,.064,a],[x1,h,a],j/4);
        m.beam(p,up(p,1.029),.109,0x6e4533);
      }
      // The upper rail is solid only above the lower passage.
      m.box(0,a,x1-x0,.117,h+.919,h+1.046,chestnut);
      m.box(0,a,x1-x0,.144,h-.126,h+.089,joint);
      m.rect(0,a,x1-x0,.132,h+1.033,h-.168);
      m.rect(0,a,x1-x0,.117,h+.933);
      for(let j=1;j<=7;j++){
        const x=x0+(x1-x0)*j/8;
        m.box(x,a,.12,.136,h+.047,h+.98,0x593127);
      }
    }
    m.box(x0,z,.167,z1-z0,h+.919,h+1.045,chestnut);
    m.rect(x0,z,.158,z1-z0,h+1.045,h-.161);
    for(const a of [z0,z1])m.box(x0,a,.143,.148,h,h+1.029,chestnut);
  }
  paintedEaves(m,w,d,3,2,5.341,6.884);
  cappedRoof(m,13.985,10.397,6.884,2.4,0x484546,true);
}

// Chiseled post heads and two loose ropes mark the steep bank. The front
// path meets five risers before the stone pavement under the tower.
function coping(m,a,b,n){
  const p=(j,h)=>up(mix(a,b,j/n),h);
  for(let j=0;j<=n;j++){
    const [x,y,z]=p(j,0);
    m.box(x,z,.213,.228,y-.189,y+.647,0xd4cbba);
    if(!m.near)continue;
    m.ring(x,z,.153,.153,y+.646,.091,.091,y+.766,lime,4,lime,PI/4);
    m.box(x,z,.229,.244,y+.082,y+.176,0xbdb4a5);
  }
  for(let i=0;i<n;i++)for(const y of m.near?[.268,.54]:[.537]){
    const q=p(i+.5,y-(m.near?.109:0));
    m.beam(p(i,y),q,.041,joint);
    m.beam(q,p(i+1,y),.041,joint);
  }
  between(m,a,b,l=>m.rect(l/2,0,l+.159,.22,max(a[1],b[1])+.681));
}
function retaining(m,a,b,c,n=9){
  between(m,a,b,l=>{
    const p=(i,v)=>[i*l/n,a[1]+(b[1]-a[1])*i/n+v,0];
    for(let i=0;i<n;i++){
      const v=p(i,0),u=p(i+1,0);
      m.face(up(v,-5.417),up(u,-5.417),u,v,tint(c,1+.072*vary(i)),arch,basalt(i+41));
      m.face(v,u,move(u,0,-.21,-2.016),move(v,0,-.21,-2.016),tint(c,1.21));
    }
    if(!m.near)return;
    const rows=5;
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const x=i*l/n,u=(i+1)*l/n;
      const k=7*i+19*j,w=.709+.24*vary(i+j+2);
      const v=-j*.329,t=.112+.064*vary(k);
      const left=[x,p(i,v)[1],.087],right=[u,p(i+1,v)[1],.089];
      const l1=mix(left,right,.02),r1=mix(left,right,w);
      const q=move(l1,.028,-.322,t),s=move(r1,-.027,-.322,t);
      m.face(q,s,r1,l1,tint(c,1+.12*vary(k+9)),arch,grain);
      m.face(move(q,0,.012,-.312),move(s,0,.019,-.312),s,q,tint(c,.714));
      m.face(q,l1,move(l1,0,0,-.12),move(q,0,0,-.319),tint(c,.762));
    }
    m.rect(l/2,-.763,l,2.053,max(a[1],b[1])+.117);
  });
}
function hyesanBank(m){
  platform(m,0,0,15.36,11.896,0,-4.412,ash,false,0x827964);
  paving(m,0,0,15.339,11.875,.02,22,16,0xccc0a9,grain,.012);
  const foot=-.913,toe=-7.68-5*.437;
  flight(m,toe,0,foot,0,2.59,.437,5,0xbfb7a9,true);
  platform(m,-17.8325,0,15.935,3.6,foot,-2.541,ash,false,0x9b8e78);
  paving(m,-17.8325,0,15.912,3.58,foot+.024,18,4,0xb4a994);
  platform(m,-17.8325,-3.973,15.935,4.346,foot-.048,-4.241,0x8b7a66,false,0xb4a483);
  flight(m,7.68,0,0,1.48,2.811,.359,8,0xb4aa9b,true);
  platform(m,13.992,0,6.88,3.84,1.48,-1.416,ash,false,0xaa9d8d);
  paving(m,13.992,0,6.869,3.816,1.5,9,5,0xbcac97);
  platform(m,15.9,4.842,3.06,5.844,1.47,-1.422,stone,false,0xab9e84);
  if(m.near){
    paving(m,15.9,4.842,3.06,5.844,1.49,4,7,0xb4a890);
    for(let j=0;j<22;j++){
      const x=7.3-j*.696;
      m.box(x,-5.913,.672,.314,.014,.091,tint(0xbeb49e,1+.068*vary(j)));
    }
    coping(m,[-7.404,.046,-5.691],[7.381,.046,-5.691],10);
    coping(m,[-7.421,.023,-5.106],[-7.421,.023,-1.912],2);
    coping(m,[7.401,.022,-5.229],[7.401,.022,-1.917],2);
    coping(m,[-9.981,foot,-5.851],[-25.479,foot,-5.851],10);
    for(const s of pair)for(let j=0;j<8;j++){
      const z=s*(1.952+j*.506),v=.041+.049*vary(j);
      rock(m,-8.847,z,-.686,1.193,.657,.758+v,j+9*s,0x897963,true);
    }
    sign(m,6.298,-4.884,.027,1.567,.55,gateName,24);
    retaining(m,[11.8,1.703,5.953],[-9.771,1.609,5.953],0x706959,22);
  }
  for(let j=0;j<(m.near?23:9);j++){
    const u=-20+j*39/(m.near?22:8),v=vary(j+3);
    rock(m,u,-8.781,-4.286,2.46,2.071,3.556+.394*v,j+23,0x726859,false);
    if(m.near)shrub(m,u,-8.41,-1.338,.846+.291*v,j,tint(0x496d39,1+.18*v));
  }
  const trees=[
    [-20.81,-9.78,-2.8,9.43,-.38],[-11.8,-7.54,-1.71,9.08,-.75],[-6.441,-7.84,-1.85,12.8,.46],
    [1.75,-9.42,-2.21,9.21,.75],[8.461,-7.812,-1.773,11.194,.29],[14.42,-7.74,-1.792,12.851,.93],
    [-17.11,7.22,-.942,11.297,-2.831],[-10.93,7.18,-.39,12.184,-1.63],[-7.104,8.514,0,10.42,-.32],
    [-.091,9.355,.442,15.012,.683],[6.743,10.836,1.1,10.83,-1.073],[10.816,8.65,1.26,9.86,.24],
    [16.225,-4.127,1.108,11.246,1.114],[21.231,1.74,1.204,13.247,.037]
  ];
  for(const [i,[x,z,y,h,r]] of trees.entries()){
    tree(m,x,z,y,h,20+i,i%4===1,r);
    if(!m.near)continue;
    if(z>5&&x>-10.6&&x<11.75){
      rock(m,x,z,.59,3.27,2.127,1.399,i,0x645941);
      for(const t of pair)shrub(m,x+t*.963,z-.93,1.557,1.34,i+3*t);
    }
  }
  if(m.near)for(const s of pair)for(let i=0;i<6;i++){
    const x=-20+i*1.624,z=s*(s<0?6.97:3.129);
    shrub(m,x,z,s<0?-2.23:-1.442,.92+.188*vary(x),8+i,tint(tuft,1+.174*vary(i+7)));
  }
}
export function gwaegung(m){
  hyesanBank(m);
  gallery(m);
}

// Rimyongsu. Groundwater emerges through the basalt itself. There is no
// river coming over the top or through the observation pavilion. The
// measured main drop is 15 m (7 and 8 m) and approximately 27 m across.
const faceProfile=[
  [-4.12,7.06],[.034,6.77],[.712,6.216],[2.158,5.746],[4.39,4.728],[5.751,3.78],
  [7.68,2.407],[7.99,1.783],[8.139,.468],[9.51,-.178],[10.718,-.597],
  [11.22,-1.342],[13.397,-2.142],[14.53,-3.029],[15.024,-3.374],[15.562,-4.483]
];
const basaltColors=[0x596057,0x475752,0x52564b,0x616256,0x475651];
const edgeNoise=x=>.19*sin(x*.49)+.257*cos(1.643*x+.113)+.078*sin(x*6.31);
function fringe(m,x,y,z,k,w,c){
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const a=move([x,y,z],w*.59*vary(i+k),0,.16*vary(34*k+i));
    const h=w*(.4+.269*vary(i+5*k)),t=.123*w;
    m.tri(move(a,-t*.42,0,0),move(a,t*.42,0,0),
      move(a,w*.179*vary(4*k+i),h,w*.13),tint(c,1+.184*vary(k+2*i)));
  }
}
function ledge(m){
  const n=m.near?58:20,w=17.1;
  const point=(i,j)=>{
    const [y,z]=faceProfile[j],edge=i===n||i===0;
    const a=(i*2/n-1)*w+(edge?0:.081*vary(3*i+5*j));
    const x=a+max(0,-a-12)*.343;
    const u=abs(x)*.05848,tilt=u**6;
    const b=.113*vary(i+17*j)+.179*sin(23*i)+.059*sin(1.9*x+2.1*j);
    return [x,y*(1-.058*tilt)+.203*b+.124*sin(.76*x),z+edgeNoise(x)+b-.857*tilt-max(0,-x-13)*.619];
  };
  let prev=seq(n+1).map(i=>point(i,0));
  for(let j=1;j<faceProfile.length;j++){
    if(!m.near&&[2,3,5,7,10,13].includes(j))continue;
    const next=seq(n+1).map(i=>point(i,j));
    for(let i=0;i<n;i++){
      const x=prev[i][0],k=9*i+j*41;
      const c=tint(basaltColors[(i*17+round(j/3))%5],
        .93+.089*vary(k)+(abs(x)>13?.14:0));
      const a=prev[i],b=prev[i+1],u=next[i],v=next[i+1];
      m.face(a,b,v,u,c,arch,basalt(k));
      if(!m.near)continue;
      if(j===7||j===11||j===14||j===4&&vary(k)>.33){
        const h=.137+.058*vary(k+6),r=.144+.107*vary(3*k);
        const p=move(u,0,-.031,r),q=move(v,0,-.017,r);
        m.face(p,q,v,u,tint(c,1.377),arch,grain);
        m.face(up(u,-h),up(v,-h),q,p,tint(c,.786),arch,grain);
        if(j===7&&vary(k)>.127)fringe(m,p[0],p[1]-.074,p[2]-.1,k,.756,tuft);
      }
      if(j>1&&j<14&&i%3!==1&&j!==8){
        const p=move(a,0,0,.031),q=move(u,0,0,.031);
        m.face(p,move(p,.051,0,0),move(q,.061,0,0),q,tint(c,.648));
      }
    }
    for(const s of [0,n]){
      const a=prev[s],b=next[s];
      m.face(a,[a[0],a[1],-14],[b[0],b[1],-14],b,0x584f45,arch,basalt(s+j));
    }
    prev=next;
  }
  for(let i=0;i<n;i++){
    const a=prev[i],b=prev[i+1],x=a[0],u=b[0];
    const height=q=>15.51-max(0,-q-11.48)*1.153;
    m.face(a,b,[u,height(u),-14],[x,height(x),-14],tint(0x616341,1+.135*vary(i)),arch,grain);
    if(i%2===1&&m.near){
      const y=a[1],z=a[2];
      shrub(m,x,z,y-.253,.592+.388*vary(i),i,tint(0x707f33,1+.147*vary(9*i)));
      fringe(m,x,y-.086,z+.283,i,1.16,0x958248);
    }
  }
  m.box(-.22,-14.2,33.66,2.04,-4.24,15.453,0x585d45);
  m.rect(1.48,-5.02,27.5,15.777,15.49);
  m.rect(.49,4.301,29.76,4.24,5.601);
  for(let j=0;j<6;j++){
    const x=14.23+j*1.719+.154*vary(j),z=-5.706+1.65*j;
    const w=3.28+.318*vary(11*j),y=14.91-j*1.12;
    rock(m,x,z,.013,w,6.242,y,j+5,0x605e4c);
    if(m.near)for(let i=0;i<3;i++){
      const p=x+w*.52*vary(j+i),q=z+1.83*vary(4*i+j);
      shrub(m,p,q,y*.781,1.62+.37*vary(i+3*j),29+i+4*j);
    }
  }
  // Turf grows along the break between the two falls, leaving the
  // main channels open. Moss and loose clasts catch the backlight.
  for(const [j,x] of [-14.3,-12.1,-9.051,-7.934,-3.88,-2.76,1.212,2.551,3.787,8.04,9.131,12.89,14.722].entries()){
    const z=1.072+edgeNoise(x)+.171*vary(41*j);
    rock(m,x,z,7.728,.89,.763,.836,j,0x696945);
    if(!m.near)continue;
    shrub(m,x,z+.057,8.024,.635+.198*vary(j),27+j,0x809049);
    fringe(m,x+.237,8.058,z+.417,j,.921,0xadb45a);
  }
  if(m.near)moss(m);
}
// Small wet projections divide the vents. Grass spills down from pockets
// in the fractured basalt, especially on the upper lip and the shelf.
function moss(m){
  const tufts=[
    [-13.458,-11.383],[-8.814,-7.743],[-4.047,-3.232],
    [.776,1.526],[6.116,7.128],[12.741,15.074]
  ];
  for(const [j,[left,right]] of tufts.entries()){
    for(let i=0;i<7;i++){
      const n=7*j+i;
      const [y,z]=faceProfile[[3,6,7,8,10,12,14][i]];
      const x=left+(right-left)*(.5+.479*vary(17*n+5)),h=y+.281*vary(n+3);
      const r=.594+.194*vary(n+9),q=z+edgeNoise(x)-.113;
      const w=i===6?1.343:i>=2&&i<=4?.898:.674;
      rock(m,x,q,h-.777,w,.735,.959+.276*vary(n+2),n+35,tint(0x61654c,.891+.139*vary(n)));
      if((i===1||i>2)&&i!==4){
        const c=i===3||i===6?0x738539:0x657339;
        leaf(m,x,q+.105,h+.211,r*1.163,r*.892,r*1.418,n+22,tint(c,1+.168*vary(19*n)),true);
      }
      if(i===0||i===4)continue;
      const c=i===2||i===5?0x75834a:0xa0a844;
      fringe(m,x,h-.223,q+.351,n+7,1.21,c);
      for(let k=0;k<5;k++){
        const g=n*7+k,x0=x+r*.651*vary(g),y0=h+.231*vary(g+2);
        const a=[x0,y0,q+.498],b=move(a,.119+.061*vary(g),.117,.022);
        m.tri(a,b,move(a,.086*vary(g+3),-.369-.244*vary(g+6),.267),tint(c,.84+.251*vary(g)));
      }
    }
  }
}
const drops=[
  [-9.852,-10.707,-11.798,1.813],[-5.17,-6.209,-6.819,3.472],
  [-1.277,-.946,-.441,1.893],[2.926,4.377,4.114,2.821],[9.167,9.703,10.825,2.429]
];
// The whole sampled streak runs from top (67) to bottom (131), with
// distance along a fall in the vertical UV coordinate. The horizontal
// water ripples occupy a separate part of the atlas.
function ribbons(m,x0,x1,span,k,top,thin=false,offset=0){
  const course=top?[
    [15,-3.189,.27],[14.792,-2.652,.42],[13.679,-1.911,.627],
    [12.289,-.996,.872],[11.117,-.538,.974],[10.743,-.124,1.143],
    [9.131,.631,1.012],[8.297,1.278,1.223],[8.024,1.662,1.14]
  ]:[
    [8.074,1.539,.941],[7.809,2.619,.916],[7.22,3.186,.933],
    [6.032,3.973,.783],[4.827,4.979,.95],[3.229,5.652,1.103],
    [2.118,6.431,1.144],[.577,7.134,1.269],[-.061,7.793,1.353]
  ];
  const qty=m.near?(thin?2:round(5+span*2.47)):thin?1:3;
  const pos=(j,y,z,w,i,r,f)=>{
    const u=j/(course.length-1),s=sin(PI*u),splay=.17*sin(3*u+k);
    const centre=x0*(1-u)+x1*u+.27*s*sin(k+4*u);
    const spread=1+u**1.426*(top?.163:.355);
    const stream=.136*sin(i+4*u+k*.717);
    const x=centre+span*w*spread*((i+.5+r)/qty-.5)+s*(.082*vary(k+3*i+j)+splay+stream);
    return [x,y,z+edgeNoise(centre)+.173+.135*vary(k+i)+f+.121*s*vary(i*9+k+j)];
  };
  const uv=(t,u)=>mix(mix(falls[3],falls[2],u),mix(falls[0],falls[1],u),t);
  for(let i=0;i<qty;i++){
    const g=7*i+19*k,fade=.866+.138*vary(g);
    const col=thin?0x93a99f:[0x9caeac,0xb2c7c8,0x8a9f9d,0xc5d5da,0xacbdc2][(i+abs(k))%5];
    const radius=m.near?(thin?.358:.499+.136*vary(i*5+k)):.492;
    const layer=(r,off,dx,c,jump)=>{
      let prev,a,b;
      for(let j=offset;j<course.length;j+=jump){
        const width=max(r*(.853+.187*vary(g+j)+.048*j),.0146*qty/(span*course[j][2]));
        const u=pos(j,...course[j],i,dx-width,off),v=pos(j,...course[j],i,dx+width,off);
        const t=j/(course.length-1),l=i/qty,h=(i+1)/qty;
        if(a)m.face(u,v,b,a,tint(c,fade+.097*vary(k+17*i+j)+(top?.008:.017)*j),arch,
          [uv(t,l),uv(t,h),uv(prev,h),uv(prev,l)]);
        a=u;b=v;prev=t;
      }
    };
    if(m.near&&!thin)layer(.632,-.097,.071,0x648488,1);
    layer(radius,0,0,col,m.near?1:2);
    if(!m.near||thin&&i>0)continue;
    layer(thin?.067:.157+.103*vary(g),.062,.216*vary(g+1),0xeafffd,1);
    if(thin||i%2)continue;
    for(let j=offset+1;j<7;j++){
      const t=pos(j,...course[j],i,.203,.114);
      const q=move(t,.086*vary(g+j),-.143-.288*abs(vary(j)),.181);
      m.tri(t,q,move(q,.042+.051*abs(vary(i*j)),.041,.013),0xf6ffff);
    }
  }
}
function spray(m,x,z,y,w,k,lower){
  const n=m.near?(lower?46:27):5;
  for(let i=0;i<n;i++){
    const a=i*2.398+k,r=.45+.551*abs(vary(i+k+11));
    const u=x+w*.735*r*cos(a),v=z+w*(lower?.531:.244)*r*sin(a),j=k+13*i;
    const height=(lower?.398:.197)*(.612+.999*abs(vary(j)));
    const p=[u,y-.072,v],q=[u+.117*cos(a),y+height,v+.281*sin(a)];
    const c=tint(i%3?0xecffff:0xc3d8db,.961+.057*vary(i+3*k));
    m.tri(move(p,-.102,0,.027),move(p,.104,0,0),q,c);
    if(m.near&&lower){
      const b=move(q,.091,.095+.14*vary(j),.071);
      m.tri(q,move(p,.096,.037,.1),move(p,.11,.048,-.21),c);
      m.tri(b,move(b,.043,.037,0),move(b,.017,.101,.049),c);
    }
  }
}
function springs(m){
  for(const [j,[a,b,c,w]] of drops.entries()){
    ribbons(m,a,b,w*.777,j+2,true);
    ribbons(m,b,c,w,j+2,false);
    spray(m,b,1.697+edgeNoise(b),8.17,w,13*j,false);
    spray(m,c,7.907+edgeNoise(c),.044,w*1.465,13*j+6,true);
    if(m.near)for(const s of pair){
      if(j===4&&s===1||j===0&&s===-1)continue;
      ribbons(m,a+s*w*.692,b+s*w*.656,.324,13*j+s,true,true);
      ribbons(m,b+s*w*.656,c+s*w*.963,.313,13*j+s,false,true);
    }
  }
  if(!m.near)return;
  for(const [j,[a,b,t]] of [[-9.545,-9.072,2],[-3.493,-3.732,1],[1.729,1.393,2],
    [5.765,6.471,4],[7.122,7.847,2],[11.988,13.4,1]].entries()){
    if(j%2===0)ribbons(m,a-.659,a,.289,39+j,true,true,t);
    ribbons(m,a,b,.323,39+j,false,true,j%2===0?0:t);
  }
}

function pool(m){
  const c=0x3e756f;
  const outline=[[-18.064,-2],[-14.84,4.84],[-14.33,11.841],[-11.62,18.76],
    [-6.314,26.881],[4.727,40.034],[24.804,43.214],[31.798,25.418],
    [28.991,11.972],[17.759,5.107],[15.488,-1.044]];
  m.block([[-14.76,6.38],[20.62,5.13],[28.913,16.33],[27.46,40.66],[4.71,39.34],
    [-10.43,21.876],[-14.483,11.71]],.914);
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
    const a=[x,0,z],b=[u,0,v],e=[1.25,0,15.44];
    m.tri(a,b,e,tint(c,1+.028*vary(i)));
    m.face(up(a,-3.831),up(b,-3.831),b,a,0x436760);
    if(!m.near||i>3&&i<8)continue;
    for(let k=0;k<3;k++){
      const [r,,s]=mix(a,b,k/3);
      rock(m,r,s,-.34,.767,.989,1.027+.381*vary(k+i),21*k+i,0x726d55);
    }
  }
  if(!m.near)return;
  // Small horizontal facets follow the reflected bands of sky and forest.
  for(let i=0;i<413;i++){
    const x=3+14.61*vary(i+.172),z=9.69+(i%29)*.548+.913*vary(i+27);
    if(x<z*.72-20.44)continue;
    const u=.49+.406*vary(i+1),v=.124+.086*vary(i),y=.019+(i%3)*.016;
    m.face([x-u,y,z+v],[x+u,y,z+v],[x+u+.146,y,z-v],[x-u+.146,y,z-v],
      tint(i%7===0?0xa8c7bc:0x649084,.956+.213*vary(i+12)),arch,ripples);
  }
  for(const [j,[,,x,w]] of drops.entries()){
    for(let i=0;i<4;i++){
      const a=(t,r)=>[x+(w*.721+r)*cos(t),.066+.018*i,7.804+(r+w*.303)*sin(t)];
      for(let k=0;k<9;k++){
        const u=PI*k/9,v=PI*(k+1)/9,t=.294+i*.409+.127*sin(j+k);
        if(i===3&&k%3===0)continue;
        m.face(a(u,t),a(v,t),a(v,t+.162),a(u,t+.13),tint(i%2?0xade4e1:0xdff7f1,.971+.087*vary(k+6*i)),arch,ripples);
      }
    }
  }
}

const veranda=17.654;
function baluster(m,a,b,n,rail,c){
  between(m,a,b,l=>{
    const h=a[1];
    m.box(l*.5,0,l,.122,h+.882,h+.997,rail);
    m.rect(l*.5,0,l,.142,h+.996);
    if(!m.near)return;
    m.box(l*.5,0,l,.103,h+.078,h+.173,c);
    for(let i=0;i<=n;i++){
      const x=i*l/n;
      m.box(x,0,.127,.136,h-.034,h+1.018,c);
      m.box(x,0,.153,.163,h+.794,h+.946,rail);
      if(i===n)continue;
      const u=(i+.5)*l/n;
      m.box(u,0,.076,.086,h+.156,h+.878,c);
      m.box(u,0,.133,.125,h+.407,h+.616,rail);
    }
  });
}
function belvedere(m){
  const h=veranda;
  platform(m,-1.391,-9.516,4.554,8.071,h,h-.407,0xd8cfc0,false,0xbfb297);
  platform(m,-5.184,-10.339,3.032,6.425,h-.028,h-.418,0xcdbfac,false,0xb7a789);
  paving(m,-1.391,-9.516,4.53,8.02,h+.018,5,9,0xbdb3a7);
  paving(m,-5.184,-10.339,3.028,6.392,h-.009,3,8,0xb5a592);
  const legs=[[-6.24,-7.587],[-3.958,-7.56],[-2.936,-6.058],[.331,-6.048],
    [-6.227,-12.803],[-3.146,-12.882],[.331,-12.91]];
  for(const [x,z] of legs){
    m.box(x,z,.451,.455,13.332,h-.305,0xa39987);
    if(m.near)m.box(x,z,.692,.708,h-.733,h-.399,0xd5c8b5);
  }
  baluster(m,[-6.501,h-.028,-7.277],[-3.512,h-.028,-7.277],4,cream,lime);
  baluster(m,[-3.517,h,-7.214],[-3.517,h,-5.627],2,cream,lime);
  baluster(m,[-3.384,h,-5.619],[.703,h,-5.619],6,cream,lime);
  baluster(m,[.72,h,-5.743],[.72,h,-13.315],9,cream,lime);
  baluster(m,[.59,h,-13.397],[-6.445,h,-13.397],9,cream,lime);
  baluster(m,[-6.587,h-.028,-13.315],[-6.587,h-.028,-11.664],2,cream,lime);
  baluster(m,[-6.592,h-.028,-9.024],[-6.592,h-.028,-7.398],2,cream,lime);
  for(const [dx,dz,w,d,t,r] of [[-1.596,-9.495,3.356,6.061,3.73,1.247],[-4.861,-10.184,2.596,4.534,3.217,1.084]]){
    at(m,dx,dz,0,()=>{
      for(const s of pair)for(const v of pair){
        const x=s*w/2,z=v*d/2;
        column(m,x,z,h,h+t-.934,.133,0xc6aa76);
      }
      paintedEaves(m,w,d,2,2,h+t-.994,h+t);
      cappedRoof(m,w+1.674,d+1.438,h+t,r,0x29666b);
    });
  }
  if(!m.near)return;
  for(const [x,z,w,t] of [[-1.6,-12.631,3.52,1.81],[-4.837,-12.543,2.63,1.424]]){
    m.box(x,z,w,.209,h+.051,h+t,0xbf955a);
    m.box(x,z,w+.127,.352,h+t-.026,h+t+.114,chestnut);
    m.box(x,z,w-.221,.236,h+.494,h+t-.131,0x9d6350);
    m.rect(x,z,w,.297,h+t+.106);
    for(let i=0;i<9;i++){
      const u=x+(i/8-.5)*(w-.27);
      m.box(u,z+.121,.056,.111,h+.494,h+t-.153,0xc98e5a);
    }
  }
}

// OSM nodes in order from the eastern bank of the pool. The first three
// links follow the headrace footbridge. The others double back up the hill.
const route=[
  [23.092,-5.338,83.496],[11.104,-2.48,67.784],[1.694,.974,51.113],[-14.494,.974,17.776],
  [-17.983,4.322,8.296],[-16.732,4.887,4.214],[-32.202,11.44,-6.549],[-17.922,11.44,-7.168],
  [-20.779,12.445,-11.435],[-9.396,17.614,-10.491],[-6.56,17.587,-10.338]
];
function handrail(m,x,u,v,y,t,n,c,cap,heavy){
  const p=(j,h)=>[x+(u-x)*j/n,y+(t-y)*j/n+h,v];
  const w=heavy?.122:.091;
  m.beam(p(0,.968),p(n,.968),w*1.173,cap);
  if(m.near)m.beam(p(0,.157),p(n,.157),w*.922,c);
  m.rect((x+u)*.5,v,u-x+w,.184,max(y,t)+1);
  const skip=m.near?1:2;
  for(let j=0;j<=n;j+=skip){
    m.beam(p(j,-.147),p(j,.993),w,c);
    if(!m.near)continue;
    m.beam(p(j,-.116),p(j,.171),w*1.579,tint(c,.792));
    if(j===n)continue;
    if(heavy){
      m.beam(p(j+.5,.146),p(j+.5,.877),w*.726,c);
      m.beam(p(j,.849),p(j+.5,.336),w*.58,cap);
      m.beam(p(j+.5,.336),p(j+1,.849),w*.58,cap);
    }else{
      m.beam(p(j+.5,.166),p(j+.5,.946),w*.77,c);
    }
  }
}
const landingWidth=i=>i<=3?4.37:i===6?5.85:2.536;
function span(m,j){
  const a=route[j],b=route[j+1];
  const bank=j<3,w=bank?3.493:2.167;
  const white=j===2||j===3?0x85b4b3:0xe2d6be;
  const cap=j===2||j===3?0x4c817f:lime;
  const dy=b[1]-a[1];
  const ascent=dy>.046,stairs=ascent&&j>=3;
  const n=stairs?Math.ceil(dy/.182):ascent?Math.ceil(dy/.138):1;
  const delta=j%2?.048:.023;
  const t0=a[1]-delta,t1=b[1]-delta;
  between(m,a,b,len=>{
    const stretch=(abs(a[0]-b[0])+abs(a[2]-b[2]))/len;
    const x=j===6?4.211:landingWidth(j)*stretch*.5+.088;
    const end=len-(j===9?.088:landingWidth(j+1)*stretch*.5+.088),size=end-x;
    const link=(a,b,y)=>platform(m,(a+b)/2,0,b-a,w,y,y-.416,0x9b8b71,false,0xc4b697);
    link(.201,x,t0);
    if(j!==9)link(end,len-.189,t1);
    const p=(t,v,h=0)=>[x+t*size,t0+t*(t1-t0)+h,v];
    const stair=w*.5;
    if(!m.near||n===1){
      for(const s of pair){
        m.face(p(0,s*stair,-.437),p(1,s*stair,-.437),p(1,s*stair),p(0,s*stair),0xa8947a);
      }
      m.face(p(0,stair),p(1,stair),p(1,-stair),p(0,-stair),0xb6aa93);
      m.face(p(0,-stair,-.436),p(1,-stair,-.436),p(1,stair,-.436),p(0,stair,-.436),0x6f6254);
      if(m.near)m.tread(x+size/2,0,size,w,max(t0,t1));
    }else{
      const run=size/n,height=(t1-t0)/n;
      for(let i=0;i<n;i++){
        const y=t0+(i+.5)*height,u=x+(i+.5)*run;
        platform(m,u,0,run,w,y,y-.362,0x947d64,false,tint(0xbfb29c,1+.038*vary(i)));
        const p=[u-.5*run-.024,y-.077,-stair],q=[p[0],p[1],stair];
        m.face(p,q,up(q,.077),up(p,.077),0xd2c5a9);
      }
    }
    for(const s of pair){
      const v=s*(stair-.089);
      handrail(m,x,end,v,t0,t1,max(2,round(size/(bank?1.96:1.274))),white,cap,bank);
      if(m.near){
        m.beam(p(0,v*.726,-.475),p(1,v*.726,-.475),.312,0x827462);
        m.beam(p(0,v*1.031,-.33),p(1,v*1.031,-.33),.138,tint(white,.841));
      }
    }
    const count=max(1,round(size/(bank?6.42:5.113)));
    for(let i=0;i<count;i++){
      const [u,y]=p((i+.5)/count,0);
      if(j===2&&i%2===0&&m.near){
        for(const s of pair)m.box(u,.92*s,.45,.43,-5.479,y-.276,0xb0a892);
      }else m.box(u,0,.487,1.02,-8.541,y-.212,0x9e917b);
      if(m.near)m.box(u,0,.58,w-.204,y-.958,y-.442,0x918469);
    }
  });
}
function landings(m){
  for(let i=0;i<route.length-1;i++){
    const [x,y,z]=route[i],w=landingWidth(i);
    if(m.near)landingRail(m,i,w);
    platform(m,x,z,w,w,y,y-.527,0xa8967f,false,0xc2af94);
    m.box(x,z,.653,1.336,-9.12,y-.49,0x867861);
    if(m.near)paving(m,x,z,w-.04,w-.04,y+.019,i<4?5:3,i<4?5:3,0xc2b6a3);
    span(m,i);
  }
}
export function rimyongsu(m){
  m.jet=[TEX.arch,172,67,79,64];
  ledge(m);
  springs(m);
  pool(m);
  landings(m);
  belvedere(m);
  ravine(m);
}

// Trim each landing's railing to both entering flights. The acute turning
// point in the west has a wide common deck before the next flight starts.
function landingRail(m,i,w){
  const [x,y,z]=route[i],r=w/2-.077;
  const links=[route[i-1]||[28.338,-5,89.772],route[i+1]];
  const open=(u,v)=>links.some(([a,,b],j)=>{
    const l=hypot(a-x,b-z),dx=(a-x)/l,dz=(b-z)/l;
    const width=i+j<=3?1.88:1.116;
    return u*dx+v*dz>-.13&&abs(u*dz-v*dx)<width;
  });
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const p=t=>[x+r*dz+t*dx,y,z-r*dx+t*dz];
    let start;
    const steps=64;
    for(let j=0;j<=steps;j++){
      const t=r*(2*j/steps-1);
      if(j<steps&&!open(r*dz+t*dx,-r*dx+t*dz)){
        start??=t;
        continue;
      }
      if(start!=null&&t-start>.264){
        const color=i===3?0x70a7a2:0xd8cfbc;
        parapet(m,p(start+.052),p(t-.052),max(1,round((t-start)/1.381)),color,.959,.089);
      }
      start=undefined;
    }
  }
}
function ravine(m){
  // Pockets of woodland between the switchbacks leave the white stair
  // rail visible in profile. The taller larches continue over the brow.
  const woodland=[
    [-34.613,-25.216,14.83,16.711],[-24.54,-27.14,19.82,17.764],[-15.566,-29.81,18.19,16.221],
    [-5.21,-26.528,17.196,17.346],[2.389,-26.134,18.223,15.33],[15.28,-25.674,17.311,15.18],
    [23.225,-23.946,18.346,18.134],[31.43,-21.18,18.07,17.218],
    [-39.271,-2.131,4.36,13.91],[-34.964,-13.191,6.724,15.13],
    [-28.441,-14.773,7.42,12.331],[-22.453,-17.126,9.147,13.137],
    [-18.35,-19.812,11.656,14.49],[-12.037,-16.99,11.946,15.672],
    [-8.777,-18.103,12.987,11.436],[-3.71,-17.483,13.676,15.782],
    [3.761,-18.331,14.307,16.622],[10.214,-15.712,14.512,15.263],
    [13.361,-8.521,14.552,12.421],[18.026,-8.59,11.866,10.681],
    [22.381,-5.104,8.22,12.901],[26.174,.218,5.32,13.684],
    [29.321,4.275,3.32,11.322],[28.074,-9.172,15.137,13.322],
    [6.137,-22.87,15.877,13.942],[-17.076,-23.43,16.396,11.162]
  ];
  const scrub=[
    [-14.3,-5.093,13.667,8.89],[-33.119,-12.321,6.43,10.008],[20.21,1.932,8.64,9.411],
    [-37.22,6.6,2.952,10.15],[-33.712,1.294,2.246,13.917],
    [-28.37,1.512,.96,10.933],[-25.641,5.115,.6,9.741],[-22.216,7.49,-.714,9.231],
    [-26.911,13.581,.948,8.374],[-30.164,13.482,.376,10.427],
    [9.117,-6.693,15.208,7.863],[17.841,1.854,8.261,7.827],
    [20.582,4.052,6.105,8.271],[24.712,6.447,2.677,8.737],
    [11.013,-10.718,14.327,8.327],[-9.172,-5.152,15.251,6.839]
  ];
  for(const [j,[x,z,y,h]] of [...woodland,...scrub].entries()){
    if(!m.near&&j%2===1)continue;
    tree(m,x,z,y,h,j+17,j<woodland.length,vary(j),false);
  }
  for(const [j,[x,z,w,d,h]] of [
    [-37.87,-6.457,4.46,6.515,10.643],[-29.033,-9.732,5.113,4.266,10.877],
    [-25.37,-8.218,4.117,3.811,9.811],[-21.514,-7.751,4.014,6.328,10.073],
    [-18.994,-9.563,4.164,4.661,10.662],[-12.192,-14.643,6.077,2.981,12.473],
    [-16.578,-3.023,3.243,3.519,9.039],[-27.431,5.214,4.01,6.832,4.622],
    [16.913,2.813,4.193,3.744,8.832],[17.52,4.762,4.271,3.45,6.727],
    [23.876,9.126,6.969,4.03,4.26],[27.622,5.22,5.412,5.419,4.237]
  ].entries()){
    rock(m,x,z,-.181,w,d,h,j+21,tint(0x5e624e,1+.126*vary(j)));
  }
  if(!m.near)return;
  for(let i=0;i<25;i++){
    const k=i+13,w=1.237+.369*vary(k);
    const x=13.664+8.57*(i/24)+.62*vary(k+2),z=6.07-9.14*(i/24)+.779*vary(k);
    shrub(m,x,z,2.453+(i/24)*6.014,w,k,tint(0x6e9142,1+.117*vary(13*k)));
  }
  for(let i=0;i<25;i++){
    const x=-14.131+i*.923,z=-5.525+.38*vary(i);
    shrub(m,x,z,14.994,1.001+.314*vary(i),i+21,tint(0x74843b,1+.115*vary(i+11)));
  }
  for(let j=0;j<32;j++){
    const x=2.72+2.087*vary(11*j),z=3.789+.869*vary(j),h=4.322+1.255*vary(j+2);
    const u=j%2===1?x-5.171:x+1.194;
    const v=6.89-.399*h+z*.037+edgeNoise(u);
    const width=.219+.113*vary(j);
    rock(m,u,v,h-.497,width,.42,.545,j+14,tint(0x606b53,1+.109*vary(j)));
  }
  for(let j=0;j<22;j++){
    const x=-33.72+j*.556,z=5.963+1.651*vary(j);
    const w=1.61+.349*vary(4*j);
    shrub(m,x,z,-.778,w,j+26,tint(0x659039,1+.123*vary(j+3)));
  }
  // A marker on the left bank, away from both bridge landings.
  sign(m,-20.94,12.024,.38,2.354,.721,waterName,12);
}

// Amnok railway bridge, viewed from the Manpo riverbank. +X follows the
// surveyed railway towards town. The river path passes UNDER the approach.
// No track, pier cap or far-bank geometry is registered as a walking route.
const iron=0x514740,rust=0x6c5042,soot=0x3d3734;
const railhead=16,terminal=-199.735;
const supports=[0,-28.491,-55.173,-103.36,-151.548,terminal];
const farLength=587;
const spanCount=20;

// The concrete shafts are oblong in plan, with rounded noses, a slight
// batter below the high-water mark and a flared bearing cap.
function pier(m,x,i){
  const truss=i>=2&&i<=5,close=m.near&&i<=5;
  const n=close?8:3,rx=truss?2.271:1.639,rz=truss?3.845:2.526;
  const profile=close?[
    [-4.28,1.221],[.042,1.171],[.61,1.151],[1.408,1.116],
    [2.561,1.107],[2.691,1.08],[7.694,1.019],[11.664,.964],
    [11.842,.991],[13.413,1.283],[13.707,1.286]
  ]:[[-4,1.211],[11.789,1],[13.699,1.264]];
  const loop=(y,k)=>{
    const a=[];
    for(const side of pair)for(let j=0;j<=n;j++){
      const angle=PI*j/n;
      a.push([x+side*k*rx*cos(angle),y,(rz-rx+rx*k*sin(angle))*side]);
    }
    return a;
  };
  const length=(n+1)*2,c=i%3?0x9f8f7e:0xb0a18f;
  let prev=loop(...profile[0]);
  if(i<=5)m.block(prev.map(([a,,b])=>[a,b]),13.719);
  for(let j=1;j<profile.length;j++){
    const next=loop(...profile[j]);
    const base=next[0][1],color=base<1?0x655b4e:base<2.6?0x897865:c;
    for(let p=0;p<length;p++){
      const r=(p+1)%length;
      m.face(prev[r],prev[p],next[p],next[r],tint(color,1+.051*vary(p+19*i+8*j)),arch,bonded);
      if(j+1===profile.length)m.tri(next[r],next[p],[x,base,0],tint(c,.821));
      if(!close||j===1||j>=9||p%2===0)continue;
      const q=mix(next[p],next[r],.441);
      const t=mix(prev[p],prev[r],.423);
      const step=([u,y,z],s)=>[u+(u-x)*s,y,z*(1+s)];
      m.tri(step(q,.016),step(mix(t,q,.25),.014),step(mix(q,next[r],.071),.016),0x706252);
    }
    prev=next;
  }
  if(!close)return;
  for(const s of pair){
    const z=s*(truss?2.533:1.571);
    for(const t of pair){
      m.box(x+t*.784,z,.907,.94,13.699,13.873,0x584e47);
      m.box(x+t*.784,z,.671,.709,13.861,14.096,0x665444);
      m.box(x+t*.784,z,.813,.868,14.066,14.172,iron);
    }
  }
  for(const s of pair)for(let j=0;j<2;j++){
    const z=s*(rz+.644+.16*j),a=x-1.431,b=x+1.431;
    const h=13.67+j*.311;
    m.beam([a,h,z],[b,h,z],.061,iron);
    if(j)for(let k=0;k<=4;k++){
      const u=a+(b-a)*k/4;
      m.beam([u,h,z],[u,13.344,z-.197*s],.052,iron);
    }
  }
}
function web(m,a,b,width,c,solid=false){
  if(!m.near){
    m.beam(a,b,width,c);
    return;
  }
  const dx=b[0]-a[0],dy=b[1]-a[1],length=hypot(dx,dy);
  const p=(t,x,z=0)=>move(mix(a,b,t),-dy*x/length,dx*x/length,z);
  const h=width*.5;
  if(solid)m.beam(a,b,width*.814,soot);
  for(const s of pair){
    m.beam(p(0,s*h),p(1,s*h),width*.309,c);
    m.face(p(0,s*h,-.417*width),p(1,s*h,-.417*width),
      p(1,s*h,.417*width),p(0,s*h,.417*width),tint(c,.79));
  }
  for(const s of pair){
    const z=s*.209*width;
    m.face(p(0,-h*.667,z),p(1,-h*.667,z),p(1,-h*.313,z),p(0,-h*.313,z),rust);
    m.face(p(0,h*.313,z),p(1,h*.313,z),p(1,h*.667,z),p(0,h*.667,z),iron);
  }
  const n=max(3,round(length/.875));
  for(let j=0;j<n;j++){
    const t=(j+.26)/n;
    m.beam(p(t,-h),p(t,h),width*.198,rust);
    for(const s of pair){
      const z=.182*s*width,u=j/n,v=(j+1)/n;
      const w=.117*width;
      m.face(p(u,-h-w,z),p(v,-h-w,z),p(v,-h+w,z),p(u,-h+w,z),lime,arch,rivets);
    }
  }
}
// Three through spans are visible between the short plate-girder runs.
// Open webs, the knee braces and the cross ties remain visible from below.
function warren(m,a,b){
  const left=a+.318,right=b-.318,high=24.327,low=15.517;
  const x=i=>left+(right-left)*i/8;
  for(const s of pair){
    const z=s*2.674;
    m.box((a+b)/2,z,b-a-.253,.51,high-.28,high+.301,iron,0,1,1,rust);
    m.box((a+b)/2,z,b-a-.229,.501,low-.68,low+.277,soot,0,1,1,iron);
    for(let j=0;j<8;j++){
      const p=[x(j),j%2?low:high,z],q=[x(j+1),j%2?high:low,z];
      web(m,p,q,.434,j%2?rust:iron);
    }
    for(const u of [left,right])web(m,[u,low,z],[u,high,z],.46,rust,true);
    if(!m.near)continue;
    for(let i=0;i<=8;i++){
      const u=x(i),t=i%2?low:high,v=i%2?1:-1;
      m.box(u,z,.653,.576,t-.273,t+.241,rust);
      for(const q of pair){
        const w=z+q*.307;
        const l=[u-.72,t,w],r=[u+.72,t,w];
        m.face(l,r,[u+.358,t+.753*v,w],[u-.358,t+.753*v,w],0xe2c0af,arch,rivets);
      }
      if(i%2===0&&i>0&&i<8){
        m.beam([u,high-.29,z],[u,high-1.711,z-1.13*s],.148,rust);
      }
    }
    for(let i=0;i<8;i++){
      const u=x(i),v=x(i+1);
      if(i%2===0)m.beam([u,high-.136,z],[v,high-.136,-z],.123,iron);
      else m.beam([u,high-.253,z],[v,high-.253,-z],.128,iron);
      m.beam([u,low-1.239,z],[v,low-1.239,-z],.162,soot);
    }
  }
  for(let i=0;i<=8;i+=2){
    const u=x(i);
    m.box(u,0,.468,5.408,high-.48,high+.119,iron);
    if(!m.near)continue;
    if(i===0||i===8)for(const s of pair){
      m.beam([u,high-2.181,s*2.631],[u,high-.297,s*1.615],.26,iron);
      m.beam([u,low+.261,s*1.962],[u,low+1.747,s*2.619],.226,iron);
      for(let j=0;j<7;j++){
        const z=(j-3)*.724;
        m.box(u+.262*s,z,.097,.072,high-.48,high+.128,rust);
      }
    }
  }
}
function shortGirder(m,a,b,close){
  const x=(a+b)*.5,w=b-a-.278;
  for(const s of pair){
    const z=s*1.436;
    m.box(x,z,w,.271,14.136,15.508,iron);
    if(!close)continue;
    m.box(x,z,w+.087,.638,14.102,14.28,rust);
    m.box(x,z,w+.087,.621,15.419,15.561,rust);
    const n=round(w/1.436);
    for(let j=0;j<=n;j++){
      const p=x+(j/n-.5)*w;
      m.box(p,z,.131,.606,14.269,15.482,soot);
      const h=z+.317*s;
      m.face([p-.093,14.236,h],[p+.096,14.236,h],[p+.096,15.47,h],[p-.093,15.47,h],cream,arch,rivets);
    }
    for(let i=0;i<6;i++){
      const u=x-w/2+i*w/6;
      m.beam([u,14.17,z],[u+w/6,14.17,-z],.123,iron);
    }
  }
}
function railway(m){
  // The retained land railway starts at (-.033,.038) after streets.py
  // rounds the OSM endpoint to decimetres in world space. Align the running
  // rails to that point and leave a narrow joint at the end of the deck.
  const len=-terminal,track=len-.04;
  m.frame(terminal,0,Math.atan2(.038,track),()=>{
    for(const s of pair){
      m.box(track/2,.7175*s,track,.071,15.832,railhead,iron,0,1,1,0xb4a997);
      m.box(track/2,.457*s,track,.076,15.811,15.961,rust);
      if(m.near)m.box(track/2,.7175*s,track,.145,15.784,15.877,0x5e5146);
    }
  });
  m.box(-len*.5,0,len,3.08,15.261,15.627,soot,0,1,1,0x5d4940);
  for(const s of pair){
    m.box(-len*.5,s*1.776,len,.219,14.661,15.501,iron);
    if(!m.near)continue;
    for(let i=0;i<48;i++){
      const u=terminal+(i+.5)*len/48;
      m.box(u,s*1.636,.271,2.821,14.848,15.154,soot);
    }
  }
  m.box(-len*.5,-3.374,len,.991,15.284,15.719,0x685347);
  if(m.near){
    const n=round(len/.689);
    for(let i=0;i<n;i++){
      const x=terminal+(i+.5)*len/n;
      m.box(x,0,.268,2.973,15.576,15.83,tint(0x866855,.9+.086*vary(i)));
    }
    parapet(m,[terminal,15.684,-3.814],[0,15.684,-3.814],97,iron,1.051,.078,false);
    for(let j=0;j<48;j++){
      const x=terminal+(j+.5)*len/48;
      m.beam([x,15.219,-3.792],[x,14.261,-1.536],.178,iron);
    }
  }
  // The steel deck is an overhead obstacle along the river road.
  m.rect(-len*.5,-.459,len,7.016,17.21,14.03);
  m.rect((terminal+supports[2])/2,0,supports[2]-terminal,5.926,24.62,23.237);
  const edges=supports.slice();
  for(let j=1;j<=spanCount-5;j++)edges.push(terminal-j*(farLength+terminal)/(spanCount-5));
  for(let i=1;i<edges.length;i++){
    const x=edges[i],end=edges[i-1];
    if(i<edges.length-1)pier(m,x,i);
    if(i>=3&&i<=5)warren(m,x,end);
    else shortGirder(m,x,end,m.near&&i<=2);
  }
  // The far approach is just a silhouette across the river. It has no
  // route, deck collision or off-map station, and no surface to land on.
  const width=farLength+terminal;
  m.box(terminal-width*.5,0,width,4.035,15.469,15.891,soot);
  for(const s of pair)m.box(terminal-width*.5,s*1.924,width,.104,15.891,16.784,iron);
  m.box(-farLength,0,3.2,6.2,-3,15.787,ash);
  // Small distant portal seen beyond the line of approach piers.
  for(const s of pair){
    m.box(-farLength,s*3.47,2.166,1.779,15.741,30.833,0x665852);
    m.box(-farLength,s*3.47,2.347,1.957,30.819,31.591,0xa09584);
  }
  m.box(-farLength,0,1.74,5.168,26.601,29.667,0x78665c);
}
export function manpoRail(m){
  railway(m);
  abutment(m);
  riverWalk(m);
}

function abutment(m){
  // A stone-faced cheek on either side of the short earth approach.
  for(const s of pair){
    const z=s*3.992;
    m.box(-4.214,z,8.431,.674,3.921,15.539,0x827662,TEX.stone,1.021,.574);
    m.box(-4.114,z,8.896,.893,15.527,15.791,stone);
    m.rect(-4.211,z,8.577,.799,15.79);
    if(!m.near)continue;
    const a=[-8.354,15.368,z],b=[-4.843,11.623,s*15.764],u=[-13.726,9.198,s*9.873];
    m.face(up(u,-5),up(b,-5),b,u,0x79715e,arch,basalt(s));
    m.tri(a,b,u,0x6f763f,arch,grain);
    m.tri(a,u,up(u,-2.964),0x726248);
    for(let j=0;j<8;j++){
      const t=j/7,x=-1.88-5.86*t,h=15.627-4.68*t;
      m.box(x,s*(3.966+11.14*t),1.629,2.259,5.22,h,0x968575,TEX.stone,1.16,.623);
      m.box(x,s*(3.966+11.14*t),1.747,2.341,h,h+.19,0xb9aa94);
      m.rect(x,s*(3.966+11.14*t),1.641,2.25,h+.176);
    }
  }
  m.box(-6.811,0,3.642,7.616,4.31,14.104,0x827462,TEX.stone,1.18,.732);
  m.box(-6.881,0,3.999,7.793,13.871,14.215,0xb2a48d);
  m.rect(-6.811,0,3.778,7.624,14.21);
  if(!m.near)return;
  // Small ledge at the visible service side of the steelwork.
  m.box(-3.654,-4.758,7.291,1.734,14.861,15.689,0xb7afa2);
  parapet(m,[-7.195,15.632,-5.487],[-.027,15.632,-5.487],5,iron,.98,.081,false);
  // The closed rail segment ends at the land seam. The public path
  // beneath it stays free, including both shoulders of the road.
  m.rect(-.311,0,.621,8.87,18.514,14.63);
}
const upperBank=4.188,lowerBank=1.529;
function riverStone(m,z0,z1){
  const n=round((z1-z0)/1.116),k=6;
  const p=(i,j,off=0)=>{
    const t=j/k;
    return [-38.591+5.107*t+off,lowerBank-.17+(upperBank-lowerBank+.17)*t,z0+(z1-z0)*i/n];
  };
  if(!m.near){
    m.face(p(0,0),p(n,0),p(n,k),p(0,k),0x625748);
    return;
  }
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
    const r=i*7+j*19,u=vary(r),h=abs(u)*.111;
    const a=p(i,j),b=p(i+1,j),q=p(i+1,j+1),t=p(i,j+1);
    m.face(a,b,q,t,0x514b42,arch,grain);
    const inset=(a,b,c,d)=>move(mix(mix(a,b,.024),mix(c,d,.023),.043),-.067-h,.056,0);
    const e=inset(a,b,t,q),f=inset(b,a,q,t),g=inset(q,t,b,a),v=inset(t,q,a,b);
    const c=tint(0x777063,.907+.193*u);
    m.face(e,f,g,v,c,arch,grain);
    m.face(v,g,q,t,tint(c,1.082));
    m.face(e,a,b,f,tint(c,.831));
    if(i%5===1&&j===4)fringe(m,v[0],v[1]-.136,v[2],r,.667,0x80834c);
  }
}
function peg(m,x,z,y,w){
  m.box(x,z,w,w,y-.091,y+.569,0xafa28d);
  m.box(x,z,w+.021,w+.021,y+.559,y+.624,0xd1c3af);
  m.rect(x,z,w,w,y+.644);
}
function bankFlight(m,z){
  const x=-38.535,w=2.801,u=-33.583,run=(u-x)/17;
  flight(m,x,z,lowerBank,upperBank,w,run,17,0xb5a899,true);
  if(!m.near)return;
  for(const s of pair){
    const v=z+1.49*s;
    const a=[x+.015,lowerBank+.181,v],b=[u-.117,upperBank,v];
    parapet(m,a,b,4,0x696358,.96,.078);
    const p=[x,lowerBank,v],q=[u,upperBank,v];
    m.face(up(p,-2.69),up(q,-5.698),q,p,0x766a54,arch,bonded);
  }
}
function bankGravel(m,x,z,w,d,y,n,c){
  if(!m.near)return;
  const count=round(d/1.293);
  for(let i=0;i<n;i++)for(let j=0;j<count;j++){
    const a=x-w/2+w*i/n+.019,b=z-d/2+d*j/count+.029;
    const u=a+w/n-.038,v=b+d/count-.058;
    const r=17*i+31*j;
    m.face([a,y,v],[u,y,v],[u,y,b],[a,y,b],tint(c,1+.068*vary(r)),arch,grain);
    if(vary(3*r)>.13)continue;
    const e=a+.38,f=b+.367;
    m.tri([e,y+.024,f],[e+.171,y+.031,f+.034],[e+.113,y+.048,f+.137],tint(c,.876));
  }
}
function shore(m){
  const range=105.416,n=m.near?92:27;
  const stoneAt=(j,h=0)=>{
    const t=j/n,u=abs(vary(j+33));
    return [-45.702-1.619*u-.903*cos(19*t),-.69-.286*u+h,range*t-7.621];
  };
  for(let j=0;j<n;j++){
    const z=range*j/n-7.621,v=range*(j+1)/n-7.621;
    const a=stoneAt(j),b=stoneAt(j+1);
    const q=[-41.792,lowerBank-.039,z],r=[-41.792,lowerBank-.039,v];
    m.face(a,b,r,q,tint(0x8f806e,1+.076*vary(j)),arch,grain);
    if(!m.near)continue;
    const u=vary(7*j+51);
    rock(m,-43.384+.873*u,z,.189,.721+.32*u,.828,.614+.351*vary(j),j,0x877869);
    if(j%3===1){
      rock(m,-45.391,z,-.299,.719,.716,.469+.316*u,117+j,0x786754);
      fringe(m,-42.027,.916,z,j,.857,0x787b42);
    }
  }
}
function riversideTrees(m){
  const row=[
    [-9.756,-21.216,9.692,12.42],[-10.167,-29.433,9.29,10.75],
    [-8.112,-38.815,9.56,14.451],[-12.644,-51.412,8.123,12.322],
    [-10.34,22.123,9.05,12.762],[-9.37,34.114,7.465,10.988],
    [-8.527,49.668,6.764,11.346],[1.17,41.13,8.15,12.81],
    [-7.342,65.127,7.335,10.72],[-7.544,83.771,7.669,12.71],
    [-3.719,90.876,8.42,14.81],[-5.851,104.265,7.899,14.109]
  ];
  for(const [j,[x,z,y,h]] of row.entries()){
    tree(m,x,z,y,h,j+12,false,.731*vary(j));
    if(!m.near)continue;
    for(let i=0;i<3;i++){
      const a=x-.615*abs(vary(i)),b=z+2.99*vary(j*7+i);
      shrub(m,a,b,y-1.611,1.749+.356*vary(i+j),i+4*j,0x4c7239);
    }
  }
  if(!m.near)return;
  // Rank grass and scrub grow through the joints on the slope, clear
  // of both walking surfaces and the short stair down to the lower bank.
  for(let i=0;i<32;i++){
    const x=-37.347+2.476*abs(vary(i)),z=15+i*2.556;
    if(abs(z-25.718)<3.11)continue;
    shrub(m,x,z,1.266+(x+38.538)*.548,.556+.279*vary(i+5),i,tint(tuft,1+.168*vary(7*i)));
  }
}
function riverWalk(m){
  const a=upperBank,b=lowerBank;
  platform(m,-30.343,53.77,6.48,84.64,a,-1.462,0x82775f,false,0x908471);
  platform(m,-33.644,-8.49,4.227,39.88,a,-1.642,0x817761,false,0x8d8070);
  platform(m,-40.164,53.77,3.258,84.64,b,-1.858,0x72695a,false,0x908974);
  bankGravel(m,-30.343,53.77,6.446,84.62,a+.02,4,0xab9e82);
  bankGravel(m,-33.644,-8.49,4.199,39.82,a+.024,3,0xa89b7f);
  bankGravel(m,-40.164,53.77,3.211,84.607,b+.02,3,0xa69b82);
  for(const [start,end] of [[11.45,24.174],[27.262,96.09]]){
    const l=end-start,z=(end+start)/2;
    riverStone(m,start,end);
    m.box(-33.444,z,.318,l,a-.338,a+.239,0x9d8e78);
    m.rect(-33.446,z,.321,l,a+.684);
    if(m.near)for(let i=0;i<l/7.112;i++)peg(m,-33.394,start+.347+i*7.112,a+.123,.232);
  }
  if(m.near){
    m.box(-35.642,-8.491,.264,39.88,a-.225,a+.271,0xa79e89);
    m.rect(-35.642,-8.491,.276,39.88,a+.642);
    for(let i=0;i<6;i++)peg(m,-35.649,10.713-7.256*i,a+.21,.251);
    for(let i=0;i<17;i++){
      const z=11.45+(i+.5)*84.64/17;
      m.box(-41.641,z,.282,84.64/17-.058,b-.128,b+.161,0xaba28c);
    }
    m.rect(-41.637,53.77,.231,84.64,b+.519);
  }
  bankFlight(m,25.718);
  shore(m);
  gravelBar(m);
  riversideTrees(m);
  shoulders(m);
}

function gravelBar(m){
  // The shallow patch in the river mask is dry in the ground mesh.
  // Follow its footprint with weathered sand and washed pebbles.
  const edges=[[-60,15.4],[-56,10.1],[-51,8.5],[-47,11.4],[-44.1,13.4],
    [-43.1,28.7],[-48,34.7],[-53.5,35.4],[-62.6,31.8],[-65.1,24.8]];
  const hub=[-55.748,2.397,21.716];
  const p=(j,t)=>{
    const [x,z]=edges[j%edges.length],v=mix(hub,[x,-.271,z],t);
    return up(v,t>.81?0:.626*t);
  };
  for(let j=0;j<edges.length;j++){
    const q=t=>p(j+1,t);
    m.tri(hub,p(j,.613),q(.613),tint(0x988570,1+.09*vary(j)),arch,grain);
    m.face(p(j,.613),p(j,1),q(1),q(.613),tint(0x948272,1+.072*vary(j)),arch,grain);
  }
  if(!m.near)return;
  for(let i=0;i<44;i++){
    const j=i%edges.length,t=.3+.638*abs(vary(i+5)),r=.344+.253*vary(i);
    const [x,y,z]=mix(p(j,t),p(j+1,t),.547+.387*vary(i+2));
    rock(m,x,z,y-.163,r,r*.754,.248+.332*r,i+16,tint(0x8b755e,1+.154*vary(i)));
    if(i%6===0)fringe(m,x,y-.227,z,i,.92,0x6d8037);
  }
}
function shoulders(m){
  if(!m.near)return;
  const cap=(x,z,w,h)=>{
    m.box(x,z,w,.231,h-.104,h+.295,0xb0a28a);
    m.rect(x,z,w,.229,h+.653);
    for(const s of pair)peg(m,x+s*(w/2-.154),z,h+.131,.208);
  };
  cap(-33.63,-28.267,4.201,upperBank);
  cap(-40.13,11.646,3.232,lowerBank);
  cap(-40.13,95.913,3.232,lowerBank);
  cap(-30.33,95.907,6.408,upperBank);
  for(let i=0;i<30;i++){
    const z=12.11+i*2.863,x=-26.191+.144*vary(i),t=i<13?2.519:i<19?3.173:3.496;
    if(z>62&&z<89)continue;
    rock(m,x,z,t-1.18,1.356,1.888,1.221+.19*vary(i),i+24,0x857960);
    if(i%3!==1)shrub(m,x,z,t-.393,.976+.282*vary(i+2),i,0x64723e);
  }
  // The wall against the bank carries a narrow cap. The centre section
  // drops to pavement level at the opening from the mapped street.
  for(const [front,rear] of [[12.11,71.966],[82.528,95.832]]){
    const z=(front+rear)/2;
    m.box(-27.217,z,.256,rear-front,upperBank-.249,upperBank+.242,0xa29987);
    m.rect(-27.217,z,.258,rear-front,upperBank+.645);
  }
}
