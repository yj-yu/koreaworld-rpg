// Former South Phyongan exhibition hall, 1923. X follows the long axis,
// +Z is the lower garden court. Window, eave and tower heights relative to
// the raised lawn follow a joint fit to southeast and southwest photographs.
// The north portico is inferred from the early street view. No interior.
import { TEX, PI, TAU, abs, sin, cos, min, max, round, hypot, tint } from './model-kit.mjs';

const G=2.54, lawn=G, yard=.08, landing=G+.24;
const half=PI/2, both=[-1,1];
const white=0xffffff, lime=0xeae3d5, shadow=0xbcb5a9, trim=0xd5ccbb;
const blue=0x90c6e0, slate=0x696c71, lead=0x464650, dark=0x3e4042;
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const crop=(cell,x,y,u,v)=>[cell,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]];
const windows=crop(TEX.screen,4,4,122,171), rounded=crop(TEX.screen,130,4,252,171);
const wave=crop(TEX.screen,5,177,251,219), vents=crop(TEX.screen,5,227,218,252);
const lamp=crop(TEX.screen,230,228,251,251);
const base=crop(TEX.ryomyong,4,111,252,159), roof=crop(TEX.ryomyong,4,168,252,252);
const door=crop(TEX.rim,4,4,109,128), small=crop(TEX.rim,116,4,177,128);
const towerPane=crop(TEX.rim,183,4,251,128), volute=crop(TEX.rim,4,136,128,242);
const rosettes=crop(TEX.rim,136,135,250,175);
const fan=crop(TEX.rim,136,183,204,250), louvre=crop(TEX.rim,210,183,252,250);
function flat(m,a,b,z,y,t,c,patch){
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,...(patch||[]));
}
function front(m,x,z,w,y,t,c,patch){flat(m,x-w*.5,x+w*.5,z,y,t,c,patch);}
function slab(m,x,z,w,d,y,c){
  const a=x-w*.5,b=x+w*.5,l=z-d*.5,h=z+d*.5;
  m.face([a,y,h],[b,y,h],[b,y,l],[a,y,l],c);
}
function strip(m,a,b,z,y,t,patch,pitch,c=white){
  const n=m.near?max(1,round((b-a)/pitch)):1;
  for(let j=0;j<n;j++)flat(m,a+(b-a)*j/n,a+(b-a)*(j+1)/n,z,y,t,c,patch);
}
// A projecting return with no hidden back face. Both the underside of
// the eaves and the deeply recessed window sills are visible from below.
function ledge(m,x,z,w,d,y,t,c,cap=c){
  const a=x-w*.5,b=x+w*.5,e=z+d;
  front(m,x,e,w,y,t,c);
  for(const u of [a,b])m.face([u,y,z],[u,y,e],[u,t,e],[u,t,z],tint(c,.9));
  slab(m,x,z+d*.5,w,d,t,cap);
  m.face([a,y,z],[b,y,z],[b,y,e],[a,y,e],tint(c,.72));
}
function courses(m,a,b,y,t,z=0){
  if(b-a<.018||t-y<.018)return;
  if(!m.near){flat(m,a,b,z,G+y,G+t,lime);return;}
  // Register the mortar to a continuous baseline across reveals, quoins
  // and the returns. Large stones above the rough three-course plinth.
  const repeat=4.32;
  const n=max(1,round((b-a)/6.6));
  for(let l=y;l<t-.01;){
    const f=(l-.96+2*repeat)%repeat,v=f>repeat-.001?0:f,r=min(l+repeat-v,t);
    for(let j=0;j<n;j++){
      const x=a+(b-a)*j/n,u=a+(b-a)*(j+1)/n;
      flat(m,x,u,z,G+l,G+r,white,crop(TEX.ryomyong,4,104-100*(v+r-l)/repeat,4+min(248,38*(u-x)),104-100*v/repeat));
    }
    l=r;
  }
}
function cornice(m,a,b,z,y,d=.08){
  const w=b-a,x=(a+b)/2;
  if(!m.near){front(m,x,z+.045,w,y,y+.47,shadow);return;}
  front(m,x,z+.03,w,y-.065,y+.52,0xb4a99b);
  ledge(m,x,z,w,d,y-.015,y+.46,trim);
  strip(m,a,b,z+d+.021,y,y+.46,wave,2.99);
  ledge(m,x,z,w,d+.032,y+.46,y+.537,lime);
}
function globe(m,x,z,y,r,c,n){
  // Terminate the polar triangles at a single point. A cap made from
  // another narrow ring would collapse at two-centimetre precision.
  for(let i=0;i<n;i++){
    const p=(j,h)=>{
      const w=r*Math.sqrt(1-h*h);
      return [x+w*cos(j*TAU/n),y+h*r,z+w*sin(j*TAU/n)];
    };
    for(const s of both){
      m.face(p(i,0),p(i+1,0),p(i+1,s*.662),p(i,s*.662),c);
      m.tri(p(i,s*.662),p(i+1,s*.662),p(i,s),c);
    }
  }
}
// Cut the wall around each opening. The masonry intrados is part of
// the mesh. The panes sit behind it even in views along the facade.
function opening(m,x,w,y,h,shape='sash',depth=.21){
  const a=x-w/2,b=x+w/2,t=y+h,arch=shape==='arch'||shape==='thinArch';
  const lower=shape==='doors',sash=shape==='sash'||shape==='arch';
  const patch=arch?rounded:lower?door:sash?windows:small;
  const slim=shape==='thinArch';
  if(!m.near){
    front(m,x,.037,w,G+y,G+t,white,patch);
    return;
  }
  const t0=G+y,t1=G+t,cut=arch?t1-min(h*.39,w*.5):t1,z=-depth;
  for(const u of [a,b])m.face([u,t0,z],[u,t0,0],[u,cut,0],[u,cut,z],u===b?0xc6bdac:0xa9a39a);
  slab(m,x,z/2,w,depth,t0,trim);
  if(arch){
    const n=slim?8:12;
    const r=w*.5,ry=t1-cut;
    const p=i=>[x+r*cos(i*PI/n),cut+ry*sin(i*PI/n),0];
    const back=([u,v])=>[u,v,z];
    const center=[x,cut,z];
    const glass=([u,v])=>uv(191+61*(u-x)/r,65-61*(v-cut)/ry);
    flat(m,a,b,z,t0,cut,white,crop(TEX.screen,130,65,252,171));
    for(let j=0;j<n;j++){
      const q=p(j),s=p(j+1),u=back(q),v=back(s);
      const top=([a])=>[a,t1,0];
      m.tri(center,u,v,white,TEX.screen,[glass(center),glass(q),glass(s)]);
      m.face(q,s,v,u,tint(0xb8b1a7,.96-.21*sin(PI*(j+.5)/n)));
      if(j===n/2-1)m.tri(q,s,top(q),lime);
      else if(j===n/2)m.tri(q,s,top(s),lime);
      else m.face(q,s,top(s),top(q),lime);
    }
  }else{
    front(m,x,z,w,t0,t1,white,patch);
    slab(m,x,z*.5,w,depth,t1,0xaaa293);
  }
  if(lower){
    for(const side of both){
      m.box(x+w*.433*side,-.072,w*.046,.15,t0,t1,0xd8b96f);
      const u=x+side*.099;
      m.beam([u,t0+.84,z+.078],[u,t0+1.33,z+.078],.046,0x956d38,5);
      for(const h of [.86,1.31])m.beam([u,t0+h,z],[u,t0+h,z+.088],.049,0xcaac69);
    }
    ledge(m,x,-.1,w,.142,t1-.081,t1,0xf2d896);
    return;
  }
  if(sash||arch){
    const mid=arch?cut-.065:t1-h*.357;
    ledge(m,x,z,w,.055,mid-.051,mid+.051,blue);
    ledge(m,x,z,min(.089,w*.066),.066,t0+.04,arch?mid:t1-.05,blue);
    if(arch){
      for(const s of both){
        const u=x+s*w*.165;
        front(m,u,z+.071,min(.071,w*.046),cut-.043,cut+(t1-cut)*.91,blue);
      }
    }
  }
  if(y>4.5)ledge(m,x,-.02,w+.23,.124,t0-.202,t0,trim,lime);
}
function storey(m,a,b,bottom,top,bays){
  if(!m.near){
    flat(m,a,b,0,G+bottom,G+top,lime);
    for(const bay of bays)opening(m,...bay);
    return;
  }
  const rows=bays.slice().sort((a,b)=>a[0]-b[0]);
  let u=a;
  for(const [x,w,y,h,style]of rows){
    const left=x-w/2,right=x+w/2;
    courses(m,u,left,bottom,top);
    courses(m,left,right,bottom,y);
    courses(m,left,right,y+h,top);
    opening(m,x,w,y,h,style);
    u=right;
  }
  courses(m,u,b,bottom,top);
}
function masonry(m,a,b,lower,upper,end=10.96){
  strip(m,a,b,.006,G-.048,G+.91,base,5.13,0xf9f7f5);
  storey(m,a,b,.91,5.28,lower);
  storey(m,a,b,5.28,end,upper);
  if(m.near){
    ledge(m,(a+b)/2,-.015,b-a,.095,G+.88,G+.98,trim,lime);
    for(const [x]of lower)front(m,x,.024,.164,G+4.65,G+4.84,0x817a6d);
  }
}
function downpipe(m,x,z,y,t){
  m.beam([x,y,z],[x,t-.23,z],.086,lead,6);
  m.beam([x,t-.24,z],[x,t,z+.27],.09,lead,6);
  m.beam([x,y+.06,z],[x,y-.08,z+.19],.103,dark,6);
  for(let b=1.36;b<t-y-.2;b+=2.86)m.box(x,z-.031,.123,.18,y+b,y+b+.061,0x64615c);
}
function wing(m,sign){
  const a=sign>0?7.08:-25.74,b=sign>0?25.74:-7.08,w=b-a,x=(a+b)*.5;
  const bays=[10.08,14.16,18.27,22.47].map(u=>u*sign);
  masonry(m,a,b,bays.map(u=>[u,1.96,1.18,2.83,'arch']),bays.map(u=>[u,2.06,6.02,3.28]));
  cornice(m,a,b,0,G+9.85);
  front(m,x,.04,w,G+10.61,G+11.42,0x706854);
  if(!m.near)return;
  ledge(m,x,0,w,.22,G+10.68,G+10.75,shadow);
  for(let i=0;i<20;i++){
    const u=a+w*(i+.5)/20;
    ledge(m,u,.036,.29,.4,G+10.765,G+11.14,0x756c5f);
  }
  ledge(m,x,.018,w,.46,G+11.12,G+11.37,lead);
  ledge(m,x,.3,w,.21,G+11.31,G+11.39,0x686863);
  for(const u of [7.48,15.91,24.36]){
    downpipe(m,u*sign,.181,G+.26,G+11.32);
    m.rect(u*sign,.186,.13,.143,G+11.31);
  }
}

// The end walls rise above the slate. A carved wreath fills the apex
// on each narrow elevation. The wider central gable is a bare stone panel.
function gable(m,r,shoulder,ridge,deep){
  const y=G+shoulder,t=G+ridge;
  const l=[-r,y,0],u=[0,t,0],v=[r,y,0];
  m.tri(l,v,u,lime);
  for(const s of both){
    const end=[s*r,y,0],b=[s*r,y,-deep],q=[0,t,-deep];
    m.face(u,end,b,q,trim);
    m.tri(b,[0,y,-deep],q,trim);
  }
  if(!m.near)return;
  const dy=t-y,n=round(dy/.69);
  for(let j=0;j<n;j++){
    const a=y+dy*j/n,b=y+dy*(j+1)/n;
    front(m,0,.025,2*r*(1-j/n),a,a+.031,0xc2b9aa);
    for(let k=-4;k<=4;k++){
      const x=(k+(j%2)*.5)*1.83;
      if(abs(x)>r*(1-(j+1)/n)-.21)continue;
      front(m,x,.025,.027,a+.031,b,0xccc5b7);
    }
  }
  for(const s of both)m.beam([s*r,y+.025,.04],[0,t+.025,.04],.205,0xe2ddce);
}
function wreath(m){
  front(m,0,.042,1.72,G+4.06,G+5.38,white,volute);
  for(const s of both)m.beam([s*.078,G+4.11,.065],[s*.36,G+5.31,.074],.124,trim,5);
  const y=G+14.24;
  const point=(a,r,z)=>[r*cos(a),y+r*sin(a),z];
  for(let i=0;i<22;i++){
    const a=TAU*i/22,b=a+TAU/22;
    m.beam(point(a,.748,.082),point(b,.748,.082),.086,shadow);
    if(i<4||i>6)for(const dir of [-1,1]){
      const t=dir*.12;
      const root=point(a,.748,.118),tip=point(a+.32,.751+t,.163);
      const inner=point(a+.15,.726+t*.26,.199),outer=point(a+.15,.795+t,.119);
      m.tri(root,inner,tip,lime);m.tri(root,outer,tip,0xb5ac99);
      const edge=point(a+.212,.79+t*1.87,.169);
      m.tri(inner,edge,tip,trim);m.tri(inner,root,edge,0xc4b9a3);
    }
  }
  for(const off of [0,PI]){
    m.beam(point(off-.07,.665,.103),point(off+.07,.835,.16),.109,trim);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    m.beam([0,y-.719,.18],[.244*cos(a),y-.719+.244*sin(a),.215],.121,lime,5);
  }
}
function endWall(m){
  const lower=[-4.32,0,4.32].map(x=>[x,x?1:1.36,1.15,2.85,'thinArch']);
  const upper=[-4.32,0,4.32].map(x=>[x,x?.93:1.42,6.03,3.29,'slim']);
  masonry(m,-7.08,7.08,lower,upper,12.16);
  cornice(m,-7.08,7.08,0,G+9.85,.068);
  gable(m,7.08,12.16,15.93,.23);
  if(!m.near)return;
  ledge(m,0,0,14.17,.091,G+11.13,G+11.23,trim);
  for(const s of both){
    const x=s*6.88;
    ledge(m,x,-.46,.61,.62,G+9.27,G+12.28,trim);
    ledge(m,x,-.48,.76,.71,G+9.75,G+9.97,lime);
    ledge(m,x,-.48,.68,.67,G+12.16,G+12.31,lime);
    globe(m,x,-.162,G+12.42,.284,0xe4ddce,9);
  }
  wreath(m);
}
function porticoColumn(m,x,z,low,top,r,segments){
  if(!m.near){
    front(m,x,z+r,2*r,low,top,trim);
    if(r>.31)m.face([x,low,z-r],[x,low,z+r],[x,top,z+r],[x,top,z-r],trim);
    return;
  }
  m.box(x,z,r*2.7,r*2.7,low,low+.21,trim);
  m.disc(x,z,1.26*r,low+.21,low+.326,lime,segments);
  m.ring(x,z,1.13*r,1.13*r,low+.326,r,r,low+.48,shadow,segments,null);
  m.ring(x,z,r,r,low+.48,r*.893,r*.893,top-.40,lime,segments,null);
  m.disc(x,z,r*1.04,top-.4,top-.295,shadow,segments);
  m.ring(x,z,r,r,top-.296,r*1.25,r*1.25,top-.12,trim,segments,null);
  m.box(x,z,r*2.72,r*2.72,top-.12,top,0xe7e0d2);
}
function centreBand(m){
  courses(m,-7.08,7.08,9.68,12.49);
  gable(m,7.08,12.49,14.6,.38);
  if(!m.near){
    front(m,0,.044,14.25,G+9.77,G+10.53,0xcfc6b5);
    return;
  }
  ledge(m,0,0,14.24,.145,G+9.64,G+10.48,trim);
  ledge(m,0,.08,14.29,.113,G+9.66,G+9.74,0xe0dacd);
  ledge(m,0,.08,14.29,.11,G+10.39,G+10.51,lime);
  for(const s of both)for(const d of [2.61,6.45]){
    const x=s*d;
    front(m,x,.183,1.12,G+9.77,G+10.35,white,crop(TEX.rim,136,135,212,175));
    const a=x-.544,b=x+.544;
    m.rect(x,.04,1.11,.114,G+9.72);
    for(let j=0;j<10;j++){
      const y=G+.825+j*.89;
      ledge(m,x,-.012,b-a,.089,y,y+.868,j%3?0xe9e1d3:0xe5ddcf);
    }
  }
}
function gardenFront(m){
  const section=[-4.47,4.47];
  for(const s of both)strip(m,s>0?2.07:-7.08,s>0?7.08:-2.07,0,G-.04,G+.91,base,5);
  storey(m,-7.08,7.08,.91,5.28,[...section.map(x=>[x,1.35,1.01,2.96,'slim']),[0,1.73,.229,2.52,'doors']]);
  storey(m,-7.08,7.08,5.28,9.68,[...section.map(x=>[x,1.37,5.99,3.21,'slim']),[0,2.05,5.98,3.11]]);
  centreBand(m);
  front(m,0,.037,2.31,G+9.09,G+9.17,shadow);
  m.face([-1.13,G+9.15,.042],[1.13,G+9.15,.042],[.47,G+9.58,.042],[-.47,G+9.58,.042],trim);
  for(const s of both){
    flat(m,s>0?.864:-2.07,s>0?2.07:-.864,.023,G+.12,G+.91,lime);
    if(!m.near)continue;
    ledge(m,s*1.003,-.011,.263,.199,landing,G+2.89,trim);
    m.rect(s*1.002,.099,.291,.213,G+2.891);
    m.rect(s*1.56,.61,.084,1.203,G+3.101,G+2.698);
    m.beam([s*1.09,G+9.13,.09],[s*.473,G+9.57,.09],.085,shadow);
    m.beam([s*1.56,G+2.76,.095],[s*1.56,G+3.093,1.14],.065,shadow);
  }
  ledge(m,0,-.04,3.68,1.56,G+3.086,G+3.24,0xcfcbbd);
  m.rect(0,.745,3.72,1.57,G+3.25,G+3.075);
  if(m.near){
    ledge(m,0,1.46,3.72,.092,G+3.18,G+3.27,0x847e6f);
    slab(m,0,.69,.45,.31,G+3.055,0xf8d793);
    front(m,0,.891,.34,G+2.958,G+3.062,white,lamp);
  }
}
function streetFront(m){
  for(const s of both){
    const a=s>0?2.73:-7.08,b=s>0?7.08:-2.73;
    masonry(m,a,b,[[s*4.49,1.25,1.05,2.91,'slim']],[[s*4.49,1.22,6.09,3.16,'slim']],9.68);
    const x=s*2.73;
    m.face([x,G-.25,-2.45],[x,G-.25,0],[x,G+9.68,0],[x,G+9.68,-2.45],0xcac1af);
    porticoColumn(m,s*1.82,-.465,G+.06,G+9.63,.372,12);
    m.rect(1.82*s,-.465,.88,.88,G+9.68);
  }
  centreBand(m);
  m.face([-2.73,G+9.68,0],[2.73,G+9.68,0],[2.73,G+9.68,-2.4],[-2.73,G+9.68,-2.4],0xa79e8e);
  m.frame(0,-2.37,0,()=>{
    front(m,0,-.238,5.46,G-.17,G+9.66,0xa29a83);
    storey(m,-2.73,2.73,-.16,5.25,[[0,2.22,.06,3.14,'doors']]);
    storey(m,-2.73,2.73,5.25,9.68,[[0,2.43,5.89,3.26]]);
    if(m.near){
      ledge(m,0,0,3.23,.245,G+3.18,G+3.43,shadow);
      front(m,0,.039,2.816,G+3.78,G+4.625,0xebe9e3,rosettes);
    }
  });
  m.rect(0,-2.34,5.48,.22,G+11.61);
  m.rect(0,-1.175,5.56,2.39,G+14.59,G+9.68);
  m.box(0,-.975,5.49,2.75,G-.51,G+.055,0xccc7b9);
  m.tread(0,-.974,5.48,2.75,G+.055);
}

// Half-round dormers intersect each slate pitch. The barrel extends
// only to the line at which it disappears under the roof.
function dormer(m,x,z){
  const y=G+11.98,r=.796,h=.857;
  if(!m.near){
    const a=[x-r,y,z],b=[x+r,y,z],u=[x-.5,y+.647,z],v=[x+.5,y+.647,z],p=[x,y+h,z];
    const back=[x,y+h,z-1.671];
    m.face(a,b,v,u,white,...crop(TEX.screen,132,19,250,66));
    m.tri(u,v,p,slate);
    m.face(a,u,back,[x-r,y-.12,z-.4],lead);
    m.face(v,b,[x+r,y-.12,z-.4],back,lead);
    m.tri(u,p,back,slate);m.tri(p,v,back,slate);
    return;
  }
  const p=(i,k=1,d=0)=>[x+r*k*cos(i*PI/10),y+h*k*sin(i*PI/10),z+d];
  const point=([u,v])=>uv(191+61*(u-x)/(r*.79),65-61*(v-y)/(h*.79));
  const base=[x,y,z-.114];
  for(let i=0;i<10;i++){
    const j=i+1,a=p(i),b=p(j),c=p(j,.79),d=p(i,.79);
    const u=p(i,.79,-.114),v=p(j,.79,-.114);
    const depth=k=>-.28-1.58*sin(k*PI/10);
    m.face(a,b,p(j,1,depth(j)),p(i,1,depth(i)),tint(slate,.95+.14*cos(i*PI/10)));
    m.face(a,b,c,d,0xb1b2ae);
    m.face(d,c,v,u,lead);
    m.tri(base,u,v,0xf5ffff,TEX.screen,[point(base),point(u),point(v)]);
  }
  ledge(m,x,z-.34,1.697,.421,y-.152,y+.009,0xadb4b2);
}
function roofSkin(m,x,w,z,y,u,t,patch,count){
  const m1=m.near?count:1;
  for(let i=0;i<m1;i++){
    const a=x-w*.5+w*i/m1,b=x-w*.5+w*(i+1)/m1;
    const rows=m.near?2:1;
    const p=(x,r)=>[x,y+(t-y)*r/rows,z+(u-z)*r/rows];
    for(let j=0;j<rows;j++)m.face(p(a,j),p(b,j),p(b,j+1),p(a,j+1),white,...patch);
  }
}
function roofs(m){
  for(const s of both){
    m.frame(0,.12,s>0?0:PI,()=>{
      roofSkin(m,0,51.15,7.562,G+11.36,0,G+15.49,roof,6);
      for(const d of both)for(const x of [12.17,16.314,20.435])dormer(m,d*x,6.567);
    });
    m.frame(0,0,-s*half,()=>{
      roofSkin(m,0,18.998,7.04,G+12.275,0,G+14.451,roof,2);
      for(const d of both){
        front(m,d*8.11,7.067,2.704,G+10.41,G+12.28,lime);
        if(m.near)ledge(m,d*8.26,7.04,2.68,.13,G+12.13,G+12.28,trim);
      }
    });
    if(m.near){
      m.beam([-.11,G+14.43,9.32*s],[-.11,G+14.43,1.48*s],.096,trim);
      m.beam([5.02*s,G+15.49,.12],[25.56*s,G+15.49,.12],.119,0x939496);
    }
  }
}
// The corners of the lantern are square and capped. Its four recessed
// screens have three tall narrow lights, separated by rounded shafts.
function lantern(m){
  const r=2.81,t=G+20.42;
  m.box(0,.12,5.32,5.32,G+13.81,G+19.94,0xa09888);
  for(let i=0;i<4;i++)m.frame(0,.12,i*half,()=>{
    const z=2.694;
    front(m,0,z,4.93,G+14.49,G+18.22,0x867866);
    for(const x of [-1.242,0,1.242])front(m,x,z+.021,.866,G+14.81,G+17.56,0xe8e9eb,towerPane);
    for(let k=-1.5;k<2;k++)porticoColumn(m,k*1.242,z+.177,G+14.42,G+17.87,.21,8);
    if(!m.near){
      front(m,0,r+.16,5.993,G+17.86,G+19.94,trim);
      front(m,r-.18,r+.172,.734,G+13.92,t,lime);
      front(m,-r+.18,r+.172,.734,G+13.92,t,lime);
      return;
    }
    m.box(r-.18,r-.18,.69,.69,G+13.814,t,0xe3dac9);
    m.box(0,r-.02,4.85,.532,G+17.86,G+19.85,trim);
    ledge(m,0,r,4.824,.411,G+17.87,G+17.99,shadow);
    ledge(m,0,r,4.824,.459,G+18.39,G+18.54,lime);
    front(m,0,r+.292,4.69,G+18.564,G+19.162,0x978f80);
    for(const s of both){
      ledge(m,1.36*s,r+.237,1.641,.154,G+18.707,G+19.035,0xddd5c7);
      m.beam([s*2.188,G+18.51,r+.41],[s*2.188,G+19.074,r+.41],.127,lime);
    }
    front(m,0,r+.38,1.306,G+18.628,G+19.09,white,rosettes);
    ledge(m,0,r,4.73,.41,G+19.15,G+19.26,lime);
    strip(m,-2.278,2.278,r+.277,G+19.29,G+19.802,rosettes,1.62,0xf4eee8);
    ledge(m,0,r,4.744,.336,G+19.8,G+19.96,lime);
    m.box(r-.18,r-.18,.74,.74,t-.141,t+.013,trim);
    downpipe(m,2.21,3.019,G+14.57,G+18.47);
  });
  // The profile breaks at every projecting skirt, including the top.
  const halfSpan=2.726;
  function taper(a,b,y,v,c){
    for(let j=0;j<4;j++)m.frame(0,.12,j*half,()=>{
      m.face([-a,y,a],[a,y,a],[b,v,b],[-b,v,b],c);
    });
  }
  let prev=halfSpan;
  for(let i=0;i<6;i++){
    const r=halfSpan*(1-i/6),b=halfSpan*(1-(i+1)/6);
    const y=G+19.869+i*.622;
    if(m.near){
      taper(prev,r,y,y+.091,lead);
      taper(r,r-.046,y+.091,y+.166,0x92979a);
    }
    const v=i===5?.102:b-.124;
    taper(m.near?r-.046:r,m.near?v:max(.1,b),y+(m.near?.166:0),y+.622,i%2?0x545962:slate);
    prev=v;
  }
  m.box(0,.12,.23,.23,G+23.595,G+24.298,dark);
  if(m.near)globe(m,0,.12,G+24.24,.133,0x7c817d,8);
  m.beam([0,G+24.28,.12],[0,G+25.68,.12],.043,lead);
  for(const d of both){
    const x=3.498*d,z=3.05*d;
    m.box(x,z,1.07,1.31,G+13.299,G+15.544,0xd4cdbd);
    if(!m.near)continue;
    m.frame(x,z,-d*half,()=>{
      for(let i=-1.5;i<2;i++)front(m,i*.278,.565,.131,G+15.15,G+15.355,dark);
      for(const s of both){
        m.tri([.59*s,G+15.51,-.663],[.59*s,G+15.51,.663],[.59*s,G+15.861,0],trim);
        m.beam([-.609,G+15.55,s*.698],[.61,G+15.55,s*.698],.103,lime);
        m.face([-.594,G+15.54,s*.69],[.594,G+15.54,s*.69],[.594,G+15.85,0],[-.594,G+15.85,0],trim);
        if(m.near)front(m,0,s*.68,.35,G+15.533,G+15.68,dark);
      }
    });
  }
}
function hall(m){
  m.box(0,.12,50.838,13.576,1.88,G+10.93,0xbeb7a8);
  m.rect(0,.12,51.48,14.16,G+11.358);
  m.rect(0,.12,51.48,8.91,G+14.251,G+11.358);
  m.rect(0,.12,51.48,3.57,G+15.61,G+14.251);
  m.rect(0,.12,6.187,6.207,G+20.47,G+14.34);
  m.rect(0,.12,3.818,3.856,G+22.89,G+20.42);
  for(const s of both){
    const z=s>0?7.2:-6.96;
    m.frame(0,z,s>0?0:PI,()=>{for(const d of both)wing(m,d);});
    m.frame(s*25.74,.12,-s*half,()=>endWall(m));
    m.rect(s*25.751,.12,.153,14.18,G+1.002);
    m.frame(s*7.08,0,-s*half,()=>{
      for(const d of both){
        const a=7.2*d*s,b=9.596*d*s,u=(a+b)*.5;
        const start=d>0?7.2:6.96;
        const c=start*d*s;
        masonry(m,min(c,b),max(c,b),[[u,.682,1.24,1.85,'slim']],[[u,.68,6.58,2.148,'slim']],10.46);
      }
    });
    m.box(4.91*s,-7.83,3.73,2.94,1.828,G+11.97,0xbeb7a8);
    m.rect(4.91*s,-8.27,4.36,2.68,G+12.55);
  }
  m.box(0,8.031,13.614,2.574,1.824,G+12.27,0xc2b9a8);
  m.rect(0,8.368,14.16,2.525,G+12.52);
  m.frame(0,9.6,0,()=>gardenFront(m));
  m.frame(0,-9.6,PI,()=>streetFront(m));
  roofs(m);
  lantern(m);
}


// The street and lawn are higher than the visitors' court. Stone risers,
// terrace edges and the lower doorway share the same local datum.
function terrace(m){
  const width=15.44,z=12.445,h=landing-.332;
  const light=0xdedbd4;
  m.box(0,10.898,width,2.68,-.054,h,light);
  m.frame(0,z,0,()=>{
    const panes=[[-4.007,1.416],[-.001,2.46],[4.007,1.416]];
    let from=-width*.5;
    for(const [x,w]of panes){
      const a=x-w*.5,b=x+w*.5,low=abs(x)<1?.08:.681;
      flat(m,from,a,0,-.037,h,light);
      if(low>.1)flat(m,a,b,0,-.037,low,light);
      flat(m,a,b,0,2.226,h,light);
      opening(m,x,w,low-G,2.226-low,low>.1?'slim':'doors',.161);
      from=b;
    }
    flat(m,from,width*.5,0,-.037,h,light);
    if(!m.near)return;
    for(const s of both){
      for(const x of [1.47,5.44]){
        ledge(m,x*s,-.019,.169,.094,yard,h,0xd0cec8);
        ledge(m,x*s,-.022,.323,.139,2.258,h,0xd8d4ce);
      }
      for(let j=0;j<3;j++){
        const y=.61+j*.623;
        for(const [x,w]of [[2.43,1.721],[6.24,2.905]])front(m,s*x,.021,w,y,y+.031,0x9e9e97);
      }
      m.beam([2.17*s,2.454,.241],[2.17*s,2.237,.241],.046,dark);
      front(m,2.17*s,.256,.191,2.106,2.253,white,lamp);
    }
    for(const s of both)m.face([s*width*.5,0,-.241],[s*width*.5,0,0],[s*width*.5,h,0],[s*width*.5,h,-.241],trim);
  });
  m.box(0,11.166,width+.241,3.164,h,landing,light,0,1,1,0xc8c5be);
  m.tread(0,10.877,width+.24,3.741,landing);
  if(m.near){
    front(m,0,12.767,width+.25,h+.066,h+.149,0xbcb8ad);
    for(let i=-8;i<=8;i+=2)slab(m,i*.93,11.17,.028,3.042,landing+.022,0xb6b4ab);
    const top=landing+1.007;
    for(let j=-12;j<=12;j++){
      const x=j*.639;
      m.beam([x,landing,12.483],[x,top,12.483],j%4?.033:.063,0x989d9b);
    }
    for(const ht of [.147,.764,1.017])
      m.beam([-7.659,landing+ht,12.493],[7.659,landing+ht,12.493],ht<1?.038:.077,ht<1?0x99a29f:0xb9c0b9);
    m.rect(0,12.493,width,.118,top+.04);
  }
}
function flights(m,s){
  const start=10.762,n=15,d=.268,rise=(landing-yard)/n,front=start+n*d;
  const w=3.528,x=s*(7.82+w*.5),outer=s*11.51;
  // A landing behind each flight connects the central terrace with
  // the shoulder of the garden without closing either side passage.
  m.box(s*9.476,8.422,4.71,2.462,-.054,lawn,0xcec9be);
  m.tread(s*9.476,8.422,4.71,2.461,lawn);
  m.box(s*9.43,9.312,4.72,2.9,1.42,landing,0xcfcac1);
  m.tread(s*9.43,9.312,4.72,2.9,landing);
  // While looking downhill, the camera ray can descend onto the slab.
  m.rect(s*9.43,9.312,4.72,2.9,landing,1.42);
  if(s<0){
    m.box(-12.062,9.323,.563,2.878,-.025,lawn,0xcac7b8);
    m.tread(-12.062,9.323,.563,2.878,lawn);
  }
  if(!m.near){
    m.face([x-w/2,landing,start],[x+w/2,landing,start],[x+w/2,yard,front],[x-w/2,yard,front],0xc8c5bc);
    for(const u of [x-w/2,x+w/2])m.tri([u,landing,start],[u,yard,front],[u,yard,start],shadow);
    return;
  }
  const x0=x-w*.5,x1=x+w*.5;
  flat(m,x0,x1,start,-.01,landing-.021,shadow);
  for(let j=0;j<n;j++){
    const y=landing-j*rise,z=start+j*d;
    slab(m,x,z+d*.5,w,d,y,j%2?0xc7c2b7:0xcbc7bc);
    flat(m,x0,x1,z+d,y-rise,y,0xaba79c);
    flat(m,x0,x1,z+d+.018,y-.031,y,0xece9de);
    for(const u of [x0,x1])m.face([u,yard,z],[u,yard,z+d],[u,y,z+d],[u,y,z],shadow);
    m.tread(x,z+d*.5,w,d,y);
    m.rect(outer,z+d*.5,.321,d,y+.973);
    m.rect(s*7.91,z+d*.5,.068,d,y+.973);
  }
  for(const dir of both){
    const u=outer+dir*.16;
    m.face([u,yard,start],[u,yard,front],[u,yard+.326,front],[u,landing+.326,start],0xbfb9ae);
  }
  m.beam([outer,landing+.274,start-.018],[outer,yard+.274,front+.018],.357,0xe0d9c7);
  for(const u of [x-s*1.674,outer]){
    const rail=j=>[u,landing+.968-j*rise,start+(j+.5)*d];
    for(let j=0;j<=n;j+=3){
      m.beam([u,landing-.111-j*rise,start+(j+.5)*d],rail(j),.058,0x969b9b);
    }
    m.beam(rail(-.38),rail(n+.31),.075,0xb2b8b7,6);
  }
}
// The two grass parcels have different outer limits in the street map.
// Their retaining walls meet the two flanking driveways above the curb.
const slopeStart=8.31,slopeEnd=19.931,toe=.516;
const turfY=z=>lawn+(toe-lawn)*max(0,min(1,(z-slopeStart)/(slopeEnd-slopeStart)));
function coping(m,x,z,a,b,h,t,low=0){
  m.face([x,low,z],[a,low,b],[a,t,b],[x,h,z],0xccc9bd);
  if(!m.near)return;
  m.beam([x,h-.046,z],[a,t-.046,b],.138,0xe2ddce);
  m.beam([x,h-.154,z],[a,t-.154,b],.053,0x949286);
}
function lawnWing(m,s){
  const inner=s>0?11.822:-12.323,end=s>0?33.916:-38.793;
  const edge=s*26.697,back=-8.832;
  const top=0x739047,vegetation=0x7b9549;
  const deep=(x,z,u,v,y,c)=>{
    const w=abs(u-x),d=v-z;
    m.box((x+u)/2,(z+v)/2,w,d,-.155,y,c);
    m.tread((x+u)/2,(z+v)/2,w,d,y);
  };
  deep(s*25.682,back,edge,slopeStart,lawn,shadow);
  deep(s*11.721,7.104,s*25.682,slopeStart,lawn,shadow);
  deep(s*7.033,-9.184,s*25.682,-6.802,lawn,0xc9c5b8);
  // Follow the curved outer curbs without letting the collision rectangles
  // reach into the road. Short treads follow the fall toward the lower gate.
  const r=2.19,q=3.42;
  function stripOfGrass(first,x0,z0,x1,z1,color){
    const y0=turfY(z0),y1=turfY(z1);
    const cols=m.near?max(1,round(abs(x0-first)/3.51)):1;
    m.turf(()=>{
      for(let j=0;j<cols;j++){
        const sample=(x,i)=>first+(x-first)*i/cols;
        const c=m.near?tint(color,(j%2?.987:1.019)*(.989+.014*cos(z1*.58))):color;
        m.face([sample(x0,j),y0,z0],[sample(x0,j+1),y0,z0],[sample(x1,j+1),y1,z1],[sample(x1,j),y1,z1],c);
      }
    });
    coping(m,x0,z0,x1,z1,y0+.075,y1+.075);
    const n=1+Math.floor(max(abs(x0-x1)/.682,abs(y0-y1)/.173));
    for(let i=0;i<n;i++){
      const v=(i+.5)/n,u=x0+v*(x1-x0),z=z0+v*(z1-z0);
      m.tread((first+u)/2,z,abs(u-first),(z1-z0)/n,turfY(z));
    }
  }
  const count=m.near?6:2;
  const corner=(j,front)=>{
    const angle=half*j/count;
    return front?[end-s*r*(1-cos(angle)),slopeEnd-r*(1-sin(angle))]
      :[end-s*q*(1-sin(angle)),back+q*(1-cos(angle))];
  };
  for(let j=0;j<count;j++){
    stripOfGrass(edge,...corner(j,false),...corner(j+1,false),vegetation);
    stripOfGrass(inner,...corner(j,true),...corner(j+1,true),top);
  }
  stripOfGrass(edge,end,back+q,end,slopeStart,vegetation);
  stripOfGrass(inner,end,slopeStart,end,slopeEnd-r,top);
  coping(m,edge,back,end-s*q,back,lawn+.064,lawn+.064);
  coping(m,inner,slopeStart,inner,slopeEnd,lawn+.074,toe+.074);
  coping(m,inner,slopeEnd,end-s*r,slopeEnd,toe+.074,toe+.074);
  if(!m.near)return;
  const n=round((abs(end-inner)-r)/1.748);
  for(let j=0;j<n;j++)front(m,inner+(end-s*r-inner)*j/n,slopeEnd+.022,.026,.002,toe-.083,0xaba89f);
}
function grounds(m){
  const w=24.142,z=17.24;
  m.box(-.259,z,w,6.456,-.161,yard,0xd8d6cf);
  m.tread(-.259,z,w,6.456,yard);
  m.box(0,12.941,15.663,2.326,-.14,yard,0xd8d6cf);
  m.tread(0,12.941,15.663,2.326,yard);
  if(m.near){
    for(const u of [-8,0,8])slab(m,u,z,.021,6.452,yard+.019,0xb7b4ad);
    for(const v of [14.116,17.282])slab(m,-.257,v,w,.025,yard+.022,0xbcbab1);
  }
  terrace(m);
  for(const s of both){
    flights(m,s);
    lawnWing(m,s);
  }
}


// The larger bushes are clipped evergreens. Only the low flower bed
// and the crowns along the old street disappear with deciduous leaves.
function canopy(m,x,z,r,h,y){
  if (!m.near)return;
  const ring=Array.from({length:10},(_,i)=>[x+r*cos(i*TAU/10),z+.931*r*sin(i*TAU/10)]);
  m.block(ring,h,y);
}
function greenery(m){
  let seed=4891;
  const rnd=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  function crown(x,z,y,r,height,c,tall=false,n=10){
    if(!m.near){
      const point=(i,f,k)=>[x+r*f*cos(TAU*i/6),y+height*k,z+r*f*.92*sin(TAU*i/6)];
      for(let i=0;i<6;i++){
        const a=point(i,1,.293),b=point(i+1,1,.293),p=point(i,.744,.819),q=point(i+1,.744,.819);
        m.tri(a,b,[x,y,z],tint(c,.72));
        m.face(a,b,q,p,c);
        m.tri(p,q,[x,y+height,z],tint(c,1.045));
      }
      return;
    }
    const layers=tall?[[.084,.04],[.81,.115],[1,.29],[.881,.594],[.738,.841],[.556,.947],[.139,1]]
        :[[.073,.014],[.77,.113],[1,.355],[.914,.641],[.668,.847],[.115,1]];
    const cols=n;
    const noise=Array.from({length:cols},()=>.92+.143*rnd());
    const pts=layers.map(([w,h],j)=>noise.map((b,i)=>{
      const t=TAU*(i+.32*(j%2))/cols;
      const rr=w*b*(.96+.077*rnd())*r;
      return [x+cos(t)*rr,y+height*(h+.044*(rnd()-.5)),z+sin(t)*rr*.92];
    }));
    for(let j=1;j<layers.length;j++)for(let i=0;i<cols;i++){
      const a=(i+1)%cols;
      const f=[pts[j-1][i],pts[j-1][a],pts[j][a],pts[j][i]];
      const light=.616+.384*j/(layers.length-1)+rnd()*.182;
      if(n>10&&j>1&&j<layers.length-1){
        const factor=1.024+rnd()*.057;
        const mid=[x,y,z].map((v,k)=>v+f.reduce((u,p)=>u+(p[k]-v),0)*(k===1?1:factor)/4);
        for(let k=0;k<4;k++)m.tri(f[k],f[(k+1)%4],mid,tint(c,light*(.889+.211*rnd())));
      }else m.face(...f,tint(c,light));
      if(j===layers.length-1){
        m.tri(pts[j][a],pts[j][i],[x,y+height*1.012,z],c);
        m.tri(pts[0][i],pts[0][a],[x,y,z],tint(c,.61));
      }
    }
  }
  for(const s of both){
    for(const tall of [true,false]){
      const x=tall?(s>0?12.938:-13.307):(s>0?31.212:-34.75);
      const z=tall?(s>0?16.091:15.152):(s>0?16.138:15.371);
      const y=turfY(z),r=tall?1.075:1.397,ht=tall?4.12:1.834;
      if(m.near)m.beam([x,y-.13,z],[x,y+.99,z],.157,0x66563e,5);
      else front(m,x,z,.193,y-.044,y+.96,0x66563e);
      if(m.near)for(const d of both)m.beam([x,y+.181,z],[x+d*.382,y+.79,z],.097,0x584b36);
      crown(x,z,y+.264,r,ht,tall?0x3f5431:0x475e36,tall,18);
      canopy(m,x,z,1.181*r,y+ht+.312);
    }
    if(m.near)m.foliage(()=>{
      for(let i=0;i<44;i++){
        const x=s*(13.118+.298*i),z=20.173+rnd()*.114;
        const h=.376+rnd()*.28,y=.077;
        const c=tint(i%7?0x6b843f:0x94a55a,.7+rnd()*.428);
        for(let j=0;j<3;j++){
          const u=x+.173*(j-1),v=z+.128*(rnd()-.5),t=h*(.79+rnd()*.319);
          m.tri([u-.179,y,v],[u+.167,y,v+.052],[u+.084,t,v-.154],c);
          m.tri([u-.129,y,v+.13],[u+.096,t,v+.093],[u+.13,y,v-.133],tint(c,.886));
          if(rnd()<.452){
            const rose=[0xdd8590,0xdda24f,0xa23251,0xefcdc1][Math.floor(4*rnd())];
            m.tri([u-.051,t,v],[u+.051,t-.036,v],[u,t+.053,v+.041],rose);
            m.tri([u,t-.066,v-.048],[u+.047,t+.031,v],[u,t+.083,v+.051],tint(rose,.823));
          }
        }
      }
    });
  }
  // The lawn north of the rear drive is a separate mapped strip.
  const x=-3.114,z=-18.548,w=71.455,d=3.024,t=G-.027;
  m.box(x,z,w,d,G-.328,t-.039,0xc7c4ba);
  m.tread(x,z,w,d,t);
  m.turf(()=>slab(m,x,z,w-.147,d-.152,t,0x798d4e));
  for(const [u,z]of [[-33.712,-18.55],[-18.212,-18.61],[2.396,-18.68],[19.14,-18.73],[30.191,-18.79]]){
    const h=6.289+.317*sin(u),a=3.58,b=t+h;
    if(m.near)m.beam([u,t-.086,z],[u,b-.792,z],.189,0x675846,6);
    else front(m,u,z,.215,t-.044,b-.792,0x675846);
    m.rect(u,z,.28,.28,b);
    if(m.near)for(let j=0;j<5;j++){
      const p=j*TAU/5,x1=u+cos(p)*1.308,z1=z+sin(p)*1.108;
      m.beam([u,b-3.36,z],[x1,b-.191,z1],.103,0x60503d,5);
      m.beam([(x1+u)*.5,b-1.802,(z+z1)*.5],[x1+.415,b-.729,z1-.274],.059,0x6b5544);
    }
    m.foliage(()=>crown(u,z,b-2.63,2.212,a,0x73894b,false,10));
    canopy(m,u,z,2.65,b+1.04,b-2.673);
  }
}
function lanternPost(m,x,z,y,h){
  if(!m.near){front(m,x,z,.226,y,y+h,0xc6c7bd);return;}
  m.box(x,z,.441,.441,y-.182,y+.283,0xaaa89d);
  m.beam([x,y+.261,z],[x,y+h-.516,z],.069,0x949493,6);
  m.rect(x,z,.393,.393,y+h);
  const t=y+h;
  m.ring(x,z,.071,.071,t-.761,.176,.176,t-.619,0x8e908e,9,null);
  m.disc(x,z,.18,t-.62,t-.581,0xb1b4b2,10);
  for(let i=0;i<8;i++){
    const p=(j,h,r=.164)=>[x+cos(j*TAU/8)*r,h,z+sin(j*TAU/8)*r];
    m.face(p(i,t-.582),p(i+1,t-.582),p(i+1,t-.061),p(i,t-.061),white,...lamp);
  }
  m.ring(x,z,.167,.167,t-.065,.104,.104,t,0xf2f2dd,8);
}
function fittings(m){
  for(const s of both){
    lanternPost(m,s*(s>0?12.758:13.152),19.525,.588,2.931);
    lanternPost(m,s>0?32.408:-36.519,4.614,lawn,3.672);
    if(!m.near)continue;
    for(const x of [13.03,23.27]){
      const a=x*s;
      m.box(a,7.608,1.04,.568,lawn,lawn+.155,0xb4b2ab);
      m.box(a,7.589,.81,.454,lawn+.15,lawn+.967,0xe7e7e0);
      front(m,a,7.834,.738,lawn+.197,lawn+.931,white,fan);
      m.frame(a,7.589,-s*half,()=>front(m,0,.429,.398,lawn+.191,lawn+.935,white,louvre));
      m.rect(a,7.552,.952,.598,lawn+1.001);
    }
  }
}
export function exhibitHouse(m){
  hall(m);
  grounds(m);
  greenery(m);
  fittings(m);
}
