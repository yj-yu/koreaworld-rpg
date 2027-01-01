// Two traditional compounds in North Pyongan. The Paengma hall grids
// follow the recorded spans. In Taechon the three upper halls, annexes
// and the open steps follow photographs. The remaining spans, terrace
// elevations, hidden rear faces and planting are estimates in metres.
import { PI, TAU, sin, cos, TEX, tint } from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,cedar=0x693b2c,red=0x963b2e,light=0xe3ce9c,green=0x2e6554;
const cold=0xc9c6bb,black=0x433634,plum=0x713020,tile=0x5a5955;
const rng=i=>{const a=sin(9.47*i+11.55)*728.13;return a-Math.floor(a);};
const move=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const mix=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t);

const point=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(id,x,y,w,h)=>[id,[point(x,y+h),point(x+w,y+h),point(x+w,y),point(x,y)]];
const west=(...q)=>patch(TEX.screen,...q),north=(...q)=>patch(TEX.ryomyong,...q);
const titles=Array.from({length:6},(_,i)=>west(i%3*85.32+2.96,Math.floor(i/3)*32+2.99,79.43,26));
const scroll=west(3,66,152,36),bands=west(161,66,92,36),flower=west(68,73,22,22);
const rafters=west(3,107,158,32),paint=west(166,107,87,32);
const figure=[west(3,144,36,108),west(44,144,37,108),west(86,144,22,108)];
const square=west(112,145,45,106),lace=west(162,145,43,106),boards=west(210,145,41,106);
const plank=north(111,3,60,68),plaster=north(177,4,74,67),rock=north(4,79,74,69),dry=north(86,78,86,71);
const moss=north(178,79,73,69),water=north(4,156,101,95),sand=north(112,156,72,95);
const grate=north(191,156,60,43),peony=north(190,206,61,44);
const reverse=([id,p])=>[id,[p[1],p[0],p[3],p[2]]];
function face(m,a,b,c,d,col,ink) {
  if(ink===moss){
    // The atlas holds neutral grass grain. Keep the summer pigment in
    // the vertices so the same ground can turn to straw or take snow.
    const grass=tint(0x88965c,((col>>8)&255)/213);
    m.turf(()=>m.face(a,b,c,d,grass,...ink));
  } else if(ink)m.face(a,b,c,d,col,...ink);
  else m.face(a,b,c,d,col);
}
function panel(m,x,z,w,y,t,c,uv) {
  face(m,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,uv);
}
function flat(m,x,z,w,d,y,col,uv) {
  const a=w/2,b=d/2;
  face(m,[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],col,uv);
}
function slab(m,x,z,w,d,y,t,c,wall,top=c,cap=wall) {
  const a=w/2,b=d/2;
  for(let j=0;j<4;j++){
    const pts=[[-a,b],[a,b],[a,-b],[-a,-b]];
    const [u,v]=pts[j],[h,k]=pts[(j+1)%4];
    face(m,[x+u,y,z+v],[x+h,y,z+k],[x+h,t,z+k],[x+u,t,z+v],tint(c,j===0?1:j===2?.84:.94),wall);
  }
  const a0=m.near&&(cap===sand||cap===rock);
  const cols=a0?Math.ceil(w/4.947):1,rows=a0?Math.ceil(d/4.633):1;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const wall0=i%2?reverse(cap):cap;
    flat(m,x+((i+.5)/cols-.5)*w,z+((j+.5)/rows-.5)*d,w/cols,d/rows,t,top,wall0);
  }
}
function deck(m,x,z,w,d,b,t,ink=sand,c=white) {
  m.tread(x,z,w,d,t);
  const edge=m.near?dry:null;
  slab(m,x,z,w,d,b,t,edge?0xcec3ae:0x938572,edge,ink?c:0xc5b89c,ink);
}
function stair(m,x,z,w,low,high,n,run,style=0) {
  const end=z+run*n,a=x-w/2,b=x+w/2;
  if(!m.near){
    m.face([a,low,end],[b,low,end],[b,high,z],[a,high,z],0xb0a797);
    for(const h of [a,b])m.tri([h,low,end],[h,low,z],[h,high,z],0x8e8371);
    return;
  }
  const rise=(high-low)/n;
  for(let j=0;j<n;j++){
    const h=high-rise*j,r=z+run*j,f=r+run;
    const width=w+(style===1?.123*rng(j):0);
    const c=tint(style===1?0xe1d3b9:0xf5efdd,.94+.12*rng(j*2+high));
    m.tread(x,r+run*.5,w,run,h);
    flat(m,x,r+run*.5,width,run,h,c,rock);
    panel(m,x,f,width,h-rise-.043,h,tint(c,.84),rock);
    for(const s of sides){
      const u=x+width*.5*s;
      m.face([u,low-.117,r],[u,low-.117,f],[u,h,f],[u,h,r],0x8b836f);
    }
    if(style===2)panel(m,x,f+.023,w+.062,h-.052,h,0xdfd5bd);
  }
  if(style===2)for(const s of sides){
    const u=x+(w*.5+.093)*s;
    m.beam([u,high+.036,z-.068],[u,low+.09,end+.123],.212,0xc4baa4);
    m.box(u,end+.04,.226,.395,low-.066,low+.284,0xbdb1a1);
  }
}

// Faces of the retaining walls follow the visible rubble joints. The
// flat underlying treads keep isolated stones out of the walking line.
function course(m,x,z,w,y,t,seed=1) {
  if(!m.near)return;
  const n=Math.ceil(w/2.628),h=t-y;
  for(let j=0;j<n;j++){
    const u=x-w*.5+w*(j+.5)/n;
    panel(m,u,z+.041,w/n,y,t,tint(white,.82+.18*rng(j+seed)),dry);
  }
  const count=Math.ceil(w/.97);
  for(let i=0;i<count;i++){
    const u=x-w*.5+w*(i+.5)/count;
    const l=w/count-.018,depth=.143+.067*rng(i+seed),a=t-Math.min(h,.16+.095*rng(3*i+seed));
    const c=tint(0xb2a596,.79+.29*rng(i+2*seed));
    const v=z+depth,b=u-l/2,d=u+l/2;
    m.face([b+.057,a,v],[d-.069,a+.014,v],[d,t-.032,v-.027],[b,t-.057,v-.022],c);
    m.face([b,t-.057,v-.022],[d,t-.032,v-.027],[d,t-.027,z-.02],[b,t-.027,z-.02],tint(c,1.12));
  }
}
function surround(m,x,z,w,d,b,t,seed=0) {
  for(const s of sides){
    m.frame(x,z+s*d/2,s===1?0:PI,()=>course(m,0,0,w,b,t,seed));
    m.frame(x+s*w/2,z,-s*PI/2,()=>course(m,0,0,d,b,t,seed+2));
  }
}
function piece(m,x,z,w,d,y,h,c,seed=0) {
  if(m.near&&w<.42){
    const point=i=>{
      const a=i*TAU/5+seed,r=.738+.218*rng(i%5+seed);
      return [x+w*r*cos(a),y-.116*h,z+d*r*sin(a)];
    };
    for(let i=0;i<5;i++)m.tri(point(i),point(i+1),[x-.192*w,y+h*.947,z+.091*d],tint(c,.78+.299*rng(i+seed)));
    return;
  }
  const n=m.near?7:4;
  const p=(i,l)=>{
    const a=i*TAU/n+seed,r=(.76+.23*rng(i% n+seed))*(l?.64:1);
    return [x+w*cos(a)*r,y+(l?h*(.76+.21*rng(i%n*2+seed)):-h*.47),z+d*sin(a)*r];
  };
  for(let i=0;i<n;i++){
    m.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),tint(c,.86+.263*rng(i+seed)));
    m.tri(p(i,1),p(i+1,1),[x-.087*w,y+h,z+.092*d],tint(c,1.04));
  }
}

function inscription(m,id,x,z,w,y) {
  if(!m.near)return;
  const h=w*.367;
  m.box(x,z,w,.127,y-h*.5,y+h*.5,0x522b24);
  m.box(x,z+.07,w-.066,.059,y-h*.5+.037,y+h*.5-.034,id>=2?0x905331:0xae6448);
  panel(m,x,z+.124,w-.092,y-h*.443,y+h*.443,white,titles[id]);
  for(const s of sides)m.box(x+s*w*.38,z-.17,.077,.372,y-.033,y+.066,cedar);
}

// A common edge drives the tiles, underside, eave boards and rafter ends.
// Double eaves stop at the front of the larger Paengma shrine.
function ends(m,a,b,nx,nz,fine,rich) {
  const depth=rich?.27:.237;
  const shift=(p,d,h)=>move(p,nx*d,h,nz*d);
  const u=shift(a,0,-depth),v=shift(b,0,-depth);
  m.face(a,b,v,u,0x736c61);
  if(!m.near)return;
  m.face(shift(a,.021,-.124),shift(b,.021,-.124),shift(b,.023,-.223),shift(a,.023,-.223),rich?0x984738:0x784332);
  const w=Math.hypot(a[0]-b[0],a[2]-b[2]);
  const n=Math.max(1,Math.round(w/(rich?.353:.407)));
  for(let i=0;i<n;i++){
    const mid=(i+.5)/n;
    const p=mix(a,b,mid),x=mix(a,b,mid-.46/n),z=mix(a,b,mid+.46/n);
    const shade=tint(0xcac3b4,.68+.24*rng(p[0]+p[2]));
    const peak=shift(p,.055,.06),foot=shift(p,.066,-.105);
    const l=shift(mix(x,p,.206),.056,-.009),r=shift(mix(z,p,.206),.056,-.009);
    m.face(l,peak,r,foot,shade);
    m.face(peak,l,shift(l,-.286,.031),shift(peak,-.286,.028),tint(shade,.77));
    if(!fine)continue;
    const e=shift(x,-.119,-depth-.083),f=shift(z,-.119,-depth-.083);
    m.face(e,f,shift(f,0,.112),shift(e,0,.112),rich?0xd1af84:0xb7b3a1);
    m.face(e,f,shift(f,-.435,.147),shift(e,-.435,.147),rich?0x6c342c:0x678272);
    if(rich){
      const h=shift(p,-.071,-depth-.021);
      m.face(move(h,-nz*.075,-.068,nx*.075),move(h,nz*.075,-.068,-nx*.075),
        move(h,nz*.075,.068,-nx*.075),move(h,-nz*.075,.068,nx*.075),0xf3e3c1,TEX.screen,flower[1]);
    }
  }
}

function roof(m,w,d,eave,rise,kind,rich=true,double=true) {
  const half=w/2,depth=d/2,hip=kind==='hip'||kind==='gate',gate=kind==='gate';
  const curve=hip?gate?.71:.842:Math.min(w*.042,.328);
  const inset=hip?Math.min(depth*.518,half*.421):0;
  const pointAt=(q,t,s)=>{
    const end=Math.min(1,t/.58),span=half-inset*end;
    const y=eave+rise*t*(.564+.436*t)+curve*q*q*q*q*(1-.742*t);
    return [span*q,y,s*depth*(1-t)];
  };
  const count=m.near?hip?10:6:4;
  const levels=m.near?[0,.27,.58,.804,1]:[0,.58,1];
  const tileUV=(a,b,d)=>{
    const cols=Math.max(2,Math.min(8,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.248)));
    const rows=Math.max(2,Math.min(7,Math.round(Math.hypot(d[0]-a[0],d[2]-a[2])/.254)));
    return north(4.2,4.4,cols*12,rows*9.41);
  };
  const sheet=(a,b,c,d,i,j)=>{
    const col=tint(0xf2efed,.93+.066*rng(i+j*11+eave));
    if(!m.near){m.face(a,b,c,d,tile);return;}
    face(m,a,b,c,d,col,tileUV(a,b,d));
    if(j===0||j===1){
      face(m,up(a,-.231),up(b,-.231),up(c,-.231),up(d,-.231),
        rich?0xb9a88c:0x998573,rich?rafters:plank);
    }
  };
  for(const s of sides) {
    for(let i=0;i<count;i++) {
      const a=2*i/count-1,b=2*(i+1)/count-1;
      for(let j=1;j<levels.length;j++){
        const q=levels[j-1],r=levels[j];
        sheet(pointAt(a,q,s),pointAt(b,q,s),pointAt(b,r,s),pointAt(a,r,s),i,j-1);
      }
      const u=pointAt(a,0,s),v=pointAt(b,0,s),fine=double||s>0;
      ends(m,u,v,0,s,fine,rich);
      if(m.near){
        const slide=(p,h)=>move(p,0,h,-s*.493);
        const offset=fine?.372:.244;
        m.face(slide(u,-offset),slide(v,-offset),slide(v,-.189),slide(u,-.189),rich?0x935340:0x548175);
        if(fine)m.beam(slide(u,-offset+.031),slide(v,-offset+.031),.092,rich?0x2c5751:0x556d62);
        const n=Math.max(1,Math.round(w/count/.492));
        for(let l=0;l<n;l++) {
          const x=a+(b-a)*(l+.5)/n;
          const p=pointAt(x,.087,s),q=pointAt(x,.49,s);
          const L=up(p,-offset-.071),R=up(q,-.317);
          const girder=rich?0x773d32:0x799589;
          m.beam(L,R,.152,girder);
          const z=move(L,0,.003,.124*s);
          m.face(move(z,-.085,-.064,0),move(z,.084,-.064,0),move(z,.084,.064,0),move(z,-.085,.064,0),0xe1cdad);
        }
      }
    }
    // Both ends have a closed timber triangle behind the ridge.
    const start=hip?.58:0,at=(u,v)=>pointAt(s,u,v);
    const east=at(start,1),west=at(start,-1),centre=at(1,1);
    const pin=[centre[0],east[1],0];
    const pv=[east,west].map(q=>up(q,-.28));
    const edgeStart=levels.indexOf(start);
    const timber=rich?0x8c4031:0x664231;
    if(m.near){
      const pegs=Math.max(3,Math.ceil(east[2]/.262));
      for(let i=1;i<pegs;i++){
        const u=i/pegs,q=at(1-u*(1-start),1);
        if(q[1]-pin[1]<.103)continue;
        for(const side of sides)m.face(
          [q[0]+s*.019,pin[1],q[2]*side-.042],[q[0]+s*.019,pin[1],q[2]*side+.042],
          [q[0]+s*.019,q[1]-.067,q[2]*side+.042],[q[0]+s*.019,q[1]-.067,q[2]*side-.042],tint(timber,1.11));
      }
    }
    for(const e of sides){
      for(let j=edgeStart+1;j<levels.length;j++){
        const u=at(levels[j-1],e),v=at(levels[j],e);
        m.tri(u,v,pin,timber);
        if(m.near)m.beam(move(u,s*.056,-.044,0),move(v,s*.056,-.044,0),.237,cedar);
        m.beam(up(u,.044),up(v,.044),m.near?.224:.245,0x88847d);
      }
    }
    m.face(east,west,pv[1],pv[0],timber);
    if(hip){
      const section=m.near?6:3;
      const side=(a,t)=>{
        const p=at(t,1);
        return [p[0],p[1]-curve*(1-a*a*a*a)*(1-t/.58),a*p[2]];
      };
      for(let i=0;i<section;i++) {
        const a=2*i/section-1,b=2*(i+1)/section-1;
        for(let j=1;j<=edgeStart;j++)sheet(side(a,levels[j-1]),side(b,levels[j-1]),side(b,levels[j]),side(a,levels[j]),i,j-1);
        ends(m,side(a,0),side(b,0),s,0,true,rich);
      }
      for(const e of sides){
        for(let j=1;j<=edgeStart;j++){
          const u=at(levels[j-1],e),v=at(levels[j],e);
          m.beam(up(u,.09),up(v,.09),.242,0x8a8172);
          if(m.near)m.beam(up(u,-.296),up(v,-.323),.31,rich?0x783629:cedar);
        }
        if(m.near){
          const a=at(0,e),b=at(.127,e);
          const t=move(a,s*.093,.287,e*.107);
          m.beam(up(b,.185),t,.177,0xa59784);
          m.beam(t,move(t,s*.035,.155,e*.011),.124,0x71695f);
        }
      }
    }
  }
  const n=m.near?6:2;
  for(let i=0;i<n;i++){
    const a=pointAt(2*i/n-1,1,1),b=pointAt(2*(i+1)/n-1,1,1);
    m.beam(up(a,.096),up(b,.096),.286,0x948c7c);
    if(m.near)m.beam(up(a,.239),up(b,.239),.161,0x655f58);
    if(m.near&&hip&&(i===0||i===n-1)){
      const h=i?b:a;
      m.beam(up(h,.183),move(h,i?.094:-.094,.46,0),.181,0x655f58);
    }
  }
}

// Paengma has tall light granite bases. The Taechon columns have lower
// shoes and rings of painted ornament where the brackets meet the beam.
function post(m,x,z,b,t,kind,open=false) {
  const aged=kind==='shrine',plain=kind==='plain';
  const r=aged?.226:plain?.153:kind==='hall'?.248:.193;
  const top=b+(aged?1.163:plain?.145:.207),n=m.near?10:4;
  const color=plain?0x673523:aged?0x933832:0x993732;
  if(open)m.rect(x,z,r*2+.127,r*2+.127,t);
  if(aged||m.near){
    const foot=m.near?8:4;
    m.ring(x,z,r*1.51,r*1.42,b-.057,r*1.25,r*1.22,top,aged?0xc7c4b7:0xa59c8e,foot,null,.197);
    if(m.near&&!aged)m.ring(x,z,r*1.27,r*1.27,top-.069,r*1.29,r*1.29,top+.022,cold,foot,null,.197);
    const v=j=>[x+r*(aged?1.25:1.29)*cos(.197+j*TAU/foot),aged?top:top+.022,z+r*(aged?1.22:1.29)*sin(.197+j*TAU/foot)];
    for(let j=0;j<foot;j++)m.tri(v(j),v(j+1),[x,top,z],cold);
  }
  m.ring(x,z,r,r,aged||m.near?top:b,r*.864,r*.864,t,color,n,null);
  if(!m.near||plain||aged)return;
  for(let i=0;i<n;i++){
    const u=(j,h)=>[x+r*.986*cos(j*TAU/n),t+h,z+r*.986*sin(j*TAU/n)];
    face(m,u(i,-.427),u(i+1,-.427),u(i+1,-.078),u(i,-.078),0xe8d7ba,west(161+23*(i%4),67,23,33));
  }
}

function hook(m,x,z,y,length,w,painted) {
  const p=(s,a,b)=>[x+w*s*.5,y+b,z+length*a];
  const profile=[[0,-.054],[.44,-.109],[.77,-.077],[1,.051],[.873,.153],[0,.098]];
  const c=painted?0x305b4f:0x577767;
  for(const s of sides){
    const q=profile.map(([a,b])=>p(s,a,b));
    m.face(q[0],q[1],q[4],q[5],c);
    m.face(q[1],q[2],q[3],q[4],tint(c,1.13));
    if(painted)m.face(p(s*1.38,.43,-.05),p(s*1.38,.73,-.032),p(s*1.38,.932,.074),p(s*1.38,.71,.005),light);
  }
  for(let i=0;i<5;i++) {
    const a=profile[i],b=profile[i+1];
    m.face(p(-1,...a),p(1,...a),p(1,...b),p(-1,...b),i===3?red:i===2?light:0x854231);
  }
}

function bracket(m,x,z,y,reach,kind,back=false) {
  const painted=kind!=='shrine',n=kind==='hall'?3:2;
  const length=back?.72:1;
  for(let j=0;j<n;j++){
    const h=y+j*.208,u=z+(j+1)*reach/n*length;
    hook(m,x,z,h,u-z,painted?.184:j?.205:.152,painted);
    if(back&&j===0)continue;
    const a=.381+j*.122;
    const c=painted?0x49725f:0x788c78;
    m.box(x,u-.163,a,.194,h+.078,h+.234,c);
    if(painted)panel(m,x,u-.028,a+.009,h+.101,h+.213,0xe3d1b4,bands);
    for(const s of sides)m.box(x+s*(a*.5-.112),u-.192,.151,.162,h+.199,h+.325,painted?red:c);
  }
}

function frieze(m,x,z,w,cap,kind,extra=0) {
  const colored=kind!=='shrine'&&kind!=='plain';
  const height=kind==='hall'?.752:colored?.636:kind==='shrine'?.461:.301;
  const h=cap+height;

  m.box(x,z,w,.247,cap-.187,cap+.082,colored?0x843426:kind==='shrine'?0x759384:cedar);
  m.box(x,z-.136,w,.181,cap+.052,h-.019,colored?0x785c47:0x775842);
  m.box(x,z+.087,w,.292,h-.078,h+.091,colored?0x365749:kind==='shrine'?0x718675:cedar);
  if(!colored)return;
  panel(m,x,z+.193,w-.028,cap-.156,cap+.054,0xdbc7ac,bands);
  panel(m,x,z+.262,w-.061,h-.048,h+.057,0xf8d6a9,paint);
  const n=1+extra;
  for(let j=0;j<n;j++){
    const v=x+((j+.5)/n-.5)*w;
    const width=w/n-.074;
    panel(m,v,z+.052,width,cap+.085,h-.081,0xead3ac,scroll);
    const point=(s,u,y)=>[v+s*u*width,cap+y,z+.112];
    const r=.263;
    m.face(point(-1,.216,.087),point(1,.216,.087),point(1,.092,r),point(-1,.092,r),0x5a352c);
    m.face(point(-1,.092,r),point(1,.092,r),point(1,.153,r+.094),point(-1,.153,r+.094),0x4c7c66);
    panel(m,v,z+.146,.224,cap+.124,cap+.34,white,flower);
    for(const s of sides)m.beam(point(s,.201,.103),point(s,.106,r+.071),.047,0xdac09a);
  }
}

function rim(m,grid,z,cap,reach,kind,back=false) {
  const rich=kind==='hall'||kind==='inner',last=grid.length-1;
  if(!m.near){
    const height=kind==='hall'?.861:kind==='shrine'?.569:kind==='plain'?.379:.778;
    const x=grid[0],u=grid[last],c=kind==='shrine'?0x6c7361:0x594333;
    panel(m,(x+u)/2,z+.124,u-x,cap-.161,cap+height,c);
    m.face([x,cap+height,z+.124],[u,cap+height,z+.124],[u,cap+height+.133,z-.41],[x,cap+height+.133,z-.41],c);
    return;
  }
  for(let i=0;i<=last;i++){
    const x=grid[i];
    if(kind!=='plain'&&m.near)bracket(m,x,z,cap+.109,reach,kind,back);
    if(i===last)continue;
    const w=grid[i+1]-x,k=rich&&!back&&w>2.33?(w>4.12?2:1):0;
    frieze(m,x+w*.5,z,w,cap,kind,k);
    if(m.near)for(let j=1;j<=k;j++)bracket(m,x+w*j/(k+1),z,cap+.108,reach*.923,kind);
  }
}

// Open gates are tunnelled through both wall lines. Each side chamber
// carries its own collision ring, leaving the central bay passable.
function gateChamber(m,x,z,w,d,b,cap) {
  m.rect(x,z,w+.087,d+.123,cap+.35);
  slab(m,x,z,w,d,b,cap,0xd9cfb9,boards,0x625044,plank);
  if(m.near){
    for(const k of [b+.104,cap-.436])m.box(x,z,w+.087,d+.106,k-.089,k+.041,0x85392d);
    for(const s of sides)m.box(x+s*w*.5,z,.17,.191,b,cap,0x8f3f32);
  }
}

// Front leaves have separate muntins, handles and lower painted panels.
function doors(m,x,z,w,b,t,n,style) {
  const trim=style==='white'?0xe1d3c7:style==='blue'?0xd4b65b:style==='amber'?0x945238:0x824130;
  const sill=b+(style==='white'?.179:.134),bar=sill+(style==='amber'?.412:.267);
  if(!m.near){panel(m,x,z,w,sill,t,style==='white'?0x374339:0x73503b);return;}
  const span=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*span;
    const size=span-.016;
    m.box(u,z+.037,size,.088,sill,t,trim);
    const pane=style==='amber'?lace:style==='plain'?plank:style==='shrine'||style==='dorm'?grate:square;
    panel(m,u,z+.106,size-.093,bar+.076,t-.07,style==='plain'?0x876551:style==='dorm'?0xaca798:white,pane);
    panel(m,u,z+.117,size-.091,sill+.064,bar-.004,style==='amber'?0xe7c49a:0xbaa782,
      style==='shrine'||style==='plain'||style==='dorm'?plank:peony);
    const a=i%2?-.5:.5,h=(t+sill)*.5;
    const X=u+a*(size-.082);
    m.box(X,z+.102,.067,.087,h-.082,h+.061,0x543a2b);
    if(style!=='plain'){
      const p=j=>[X+.053*cos(j*PI/3),h-.026+.057*sin(j*PI/3),z+.172];
      for(let j=0;j<6;j++)m.beam(p(j),p(j+1),.031,0x806b4e);
    }
  }
  m.box(x,z+.13,w+.087,.178,b+.037,sill,0x692c25);
  m.box(x,z+.016,w+.091,.068,t,t+.137,0x652d27);
}

// Painted dragon ends below the projecting corner beams. The corners
// and the two gate passages are accessible from the approach.
function head(m,x,z,y,sign) {
  if(!m.near)return;
  const jade=sign>0?0x3a7763:0xbd8844;
  const p=(a,b,c)=>[x+a,y+b,z+c];
  m.beam(p(0,.042,-.391),p(0,.175,.111),.319,jade,6);
  m.beam(p(0,.163,.058),p(0,.15,.324),.22,0xc18544,6);
  m.beam(p(0,.034,.119),p(0,-.023,.307),.151,0x993c27,5);
  m.disc(x,z+.366,.075,y+.025,y+.139,0xf0bb4d,7);
  for(const s of sides){
    m.disc(x+s*.105,z+.122,.061,y+.157,y+.266,0xeedcb0,7);
    m.disc(x+s*.125,z+.154,.036,y+.193,y+.253,0x29251d,6);
    m.beam(p(s*.067,.225,.238),p(s*.184,.289,.019),.081,red);
    m.beam(p(s*.139,.272,.06),p(s*.245,.432,-.22),.069,light);
    m.beam(p(s*.083,.083,.256),p(s*.122,-.018,.218),.058,light);
    m.beam(p(s*.077,.128,.331),p(s*.229,.055,.416),.052,0xd2a758);
    for(let j=0;j<3;j++){
      const a=.232-.083*j;
      m.beam(p(s*.134,a,-.026),p(s*(.253+.028*j),a+.079-.076*j,-.282),.086,j%2?red:0x30706a);
    }
  }
}

function gate(m,outer,b) {
  const w=outer?5.99:6.61,d=outer?3.629:4.016,gap=outer?2.009:2.331;
  const cap=b+(outer?2.594:2.903),h=cap+.839;
  const grid=[-w/2,-gap/2,gap/2,w/2];
  // One overhead volume stops the rear camera at the eaves but keeps
  // both passages clear from ground level through the central bays.
  m.rect(0,0,w+3.564,d+3.373,h+2.637,cap-.433);
  for(const s of sides){
    const z=s*d/2,x=s*(w+gap)/4;
    gateChamber(m,x,0,(w-gap)/2-.091,d-.071,b,cap);
    for(const u of grid)post(m,u,z,b,cap,'gate',true);
    m.frame(0,z,s===1?0:PI,()=>rim(m,grid,0,cap,.799,'gate',s<0));
    m.frame(s*w/2,0,-s*PI/2,()=>rim(m,[-d/2,0,d/2],0,cap,.698,'gate',false));
    if(m.near){
      m.box(s*gap/2,0,.156,d+.071,cap-.18,cap+.34,green);
      panel(m,x,z+s*.034,(w-gap)/2-.181,cap-.48,cap-.195,0xe2dbc5,plaster);
      m.frame(x,z+s*.137,s===1?0:PI,()=>panel(m,0,.041,(w-gap)/2-.066,cap-.198,cap+.081,white,scroll));
      for(const t of sides)m.box(s*gap/2,z*.78*t,.147,.143,b+.192,cap-.11,cedar);
    }
  }
  if(m.near) {
    const n=outer?6:7;
    for(let j=0;j<n;j++)for(let i=0;i<4;i++){
      const x=gap*((i+.5)/4-.5),z=d*((j+.5)/n-.5);
      flat(m,x,z,gap/4,d/n,h-.624,0xe6c5a5,flower);
    }
    for(const s of sides){
      m.box(0,s*.8,gap+.182,.204,cap-.004,cap+.215,0x763d29);
      flat(m,0,s*.8,gap,.209,cap-.035,white,bands);
      m.frame(0,s*.836,s===1?0:PI,()=>head(m,0,.057,cap-.115,s));
    }
    if(outer){
      // A second board is visible below the title. Small brush marks
      // preserve its dark and pale rhythm without supplying a quotation.
      m.box(0,d/2+.279,2.773,.127,cap+.074,cap+.301,0xe4d7b8);
      for(let j=0;j<10;j++) {
        const x=(j-4.5)*.257;
        for(let k=0;k<3;k++)m.face(
          [x-.073,cap+.148+.048*k,d/2+.376],[x+.074,cap+.159+.049*k,d/2+.376],
          [x+.041,cap+.193+.047*k,d/2+.376],[x-.045,cap+.181+.048*k,d/2+.376],0x45312a);
        m.box(x+.073*sin(j),d/2+.393,.037,.037,cap+.104,cap+.261,0x493326);
      }
    }
  }
  inscription(m,outer?3:4,0,d/2+.962,outer?1.03:1.213,cap+.648);
  roof(m,w+3.542,d+3.331,h,outer?1.896:2.102,'gate');
}

// The stepped granite base and the two rounded pieces above the shaft
// are the surviving parts visible in front of the main hall.
function pagoda(m,b) {
  m.rect(0,0,2.328,2.329,b+2.743);
  const slabs=[
    [2.119,0,.481,0xe3d9c7],[2.354,.481,.722,0xf9f0dd],
    [1.739,.722,.986,0xd8d2c8],[1.211,.986,1.231,0xe8e3db],
    [.84,1.231,1.447,0xf2eada]
  ];
  for(const [w,y,t,c] of slabs)slab(m,0,0,w,w,b+y,b+t,c,rock);
  const n=m.near?12:6;
  for(const [r,y,u,t]of [[.179,1.448,.171,1.84],[.283,1.84,.36,1.964],[.358,1.964,.242,2.038],[.19,2.038,.154,2.287],[.14,2.287,.222,2.374],[.222,2.374,.211,2.507],[.211,2.507,.143,2.563],[.142,2.563,.18,2.645],[.18,2.645,.123,2.791],[.123,2.791,.057,2.833]])
    m.ring(0,0,r,r,b+y,u,u,b+t,tint(0xa3a59c,.9+r*.38),n,t===2.833?0xc3c0b6:null);
  if(!m.near)return;
  for(const s of sides){
    m.box(s*.203,1.209,.167,.274,b-.025,b+.593,0x93928a);
    m.beam([s*.203,b+.611,1.217],[s*.203,b+.712,1.077],.161,0xa2a198);
  }
}

function mural(m,x,z,w,b,t,which,flip) {
  if(!m.near)return;
  panel(m,x,z,w,b,t,white,flip?reverse(figure[which]):figure[which]);
}

// The painted side hall has a pale blue porch and panels of birds,
// lotus stems and blossoms between the sets of brackets.
function heron(m,x,z,w,y){
  if(!m.near)return;
  const a=(u,v,f=0)=>[x+w*u,y+v,z+f];
  panel(m,x,z,w,y,y+.345,0x84a3a3);
  for(let j=-3;j<=3;j++){
    const u=j*.119,r=.067+.138*rng(j+x);
    m.tri(a(u-.026,.003,.025),a(u+.034,.018,.025),a(u+.043,r,.025),0x405e4c);
    m.face(a(u-.051,r,.029),a(u,r-.039,.029),a(u+.074,r+.013,.029),a(u+.057,r+.044,.029),0x40785a);
    if(j%2)continue;
    m.face(a(u-.042,r+.019,.054),a(u,r+.004,.054),a(u+.047,r+.057,.054),a(u-.021,r+.093,.054),0xbb4634);
    m.tri(a(u-.022,r+.057,.079),a(u+.023,r+.059,.079),a(u,r+.034,.079),0xe8aa57);
  }
  for(const s of sides){
    const u=s*.207;
    m.face(a(u-s*.059,.061,.076),a(u+s*.092,.047,.076),a(u+s*.048,.149,.076),a(u-s*.041,.121,.076),0xe2dbc8);
    m.face(a(u-s*.054,.074,.083),a(u-s*.023,.126,.083),a(u-s*.073,.242,.083),a(u-s*.094,.22,.083),0xe8e4d4);
    m.tri(a(u-s*.102,.249,.09),a(u-s*.053,.249,.09),a(u-s*.081,.204,.09),0xeeedd8);
    m.tri(a(u-s*.084,.231,.097),a(u-s*.094,.207,.097),a(u-s*.153,.217,.097),0x945e31);
  }
}

function shrineHall(m,type,b) {
  const great=type==='great',altar=type==='altar',painted=type==='painted';
  const finish=great?'hall':'inner';
  const w=great?14.42:altar?11.028:10.436,d=great?7.683:altar?6.414:6.054;
  const grid=great?[-w/2,-2.732,2.732,w/2]:altar?[-w/2,-3.428,-1.198,1.198,3.428,w/2]:
    [-w/2,-3.056,-1.308,1.308,3.056,w/2];
  const front=d/2;
  const height=great?3.114:altar?2.85:2.76;
  const cap=b+height,eave=cap+(great?1.163:1.022);
  m.rect(0,0,w+.292,d+.582,eave+1.387);
  slab(m,0,0,w-.103,d-.083,b,cap,painted?0xb2cce3:0xfffaf9,plaster,cedar,plank);
  for(const s of sides) {
    const z=s*front;
    for(const x of grid)post(m,x,z,b,cap,finish);
    m.frame(0,z,s===1?0:PI,()=>rim(m,grid,0,cap,great?.959:.878,finish,s<0));
    m.frame(s*w/2,0,-s*PI/2,()=>{
      const side=[-front,0,front];
      post(m,0,0,b,cap,finish);
      rim(m,side,0,cap,.864,finish);
      if(!m.near)return;
      if(great||painted)doors(m,-s*(front-.841),.043,.881,b,cap-.592,1,'white');
      m.box(0,.038,d,.209,b+.026,b+.207,red);
      m.box(0,.034,d,.208,cap-.403,cap-.241,red);
    });
    if((great||altar)&&m.near) {
      m.frame(s*w*.5,front,-s*.429,()=>head(m,0,.808,cap+.367,s));
      if(great)for(const u of [1.878,4.099])m.disc(s*u,front+.071,.088,b-.063,b+.054,0x4b3f34,6);
    }
  }
  for(let i=0;i<grid.length-1;i++){
    const a=grid[i],v=grid[i+1],mid=(a+v)/2,span=v-a,centre=Math.abs(mid)<.001;
    const edge=i===0||i===grid.length-2;
    const wd=great?(centre?3.355:2.105):painted?(centre?2.083:.831):edge?1.062:span-.737;
    const style=great?'white':painted?'blue':'amber';
    if(altar)panel(m,mid,front+.007,span,b,cap-.107,0x883526);
    if(painted){
      heron(m,mid,front+.229,span-.564,cap+.091);
      if(m.near&&centre)panel(m,mid,front+.036,span-.67,b+.024,cap-.274,0x5c4435,plank);
      else doors(m,mid,front+.011,wd,b,cap-.348,1,style);
    }else doors(m,mid,front+.015,wd,b,cap-.235,great&&centre?4:edge&&altar?1:2,style);
    if(great){
      for(const s of sides){
        const plain=centre;
        const x=mid+s*(span+wd)*.25;
        const which=plain?2:(s<0)===(i===0)?0:1;
        mural(m,x,front+.055,plain?.635:.794,b+.137,cap-.221,which,i===2);
      }
    }
    if(m.near) {
      m.box(mid,front+.038,span,.227,b-.033,b+.153,red);
      m.box(mid,-front,span,.186,b+.097,b+.242,red);
      if(painted)panel(m,mid,-front-.159,span-.682,b+.847,cap-.483,0x90a39e,boards);
    }
  }
  if(!painted)inscription(m,great?0:1,0,front+(great?1.16:.996),great?2.105:1.694,cap+.461);
  roof(m,w+(great?4.45:4.032),d+(great?4.505:3.844),eave,great?2.989:2.651,'hip');
}

// Side buildings have lighter posts, shallower ornament and lower roofs.
// The glazed face of Simgom Hall has a projecting hard-packed porch.
function residence(m,w,d,b,detail) {
  const cap=b+(detail?2.734:2.479),n=5;
  const grid=detail?[-w/2,-3.932,-1.517,.965,3.322,w/2]:[-w/2,-4.248,-2.431,-.381,3.249,w/2];
  m.rect(0,0,w+.207,d+.469,cap+.902);
  slab(m,0,0,w-.066,d-.067,b,cap,0xf6ecdc,plaster,cedar,plank);
  for(const s of sides) {
    const z=s*d/2;
    for(const x of grid)post(m,x,z,b,cap,'plain');
    m.frame(0,z,s===1?0:PI,()=>rim(m,grid,0,cap,.5,'plain',s<0));
    for(let i=0;i<n;i++){
      const x=(grid[i]+grid[i+1])/2;
      if(s>0) {
        const span=grid[i+1]-grid[i];
        if(detail&&i<4)doors(m,x,z+.039,span-.784,b,cap-.788,2,'dorm');
        if(!detail&&i>=2)doors(m,x,z+.034,span-.562,b,cap-.64,i===2?1:i===3?4:2,'plain');
        if(!m.near)continue;
        const height=detail?cap-.783:cap-.641;
        m.box(x,z+.038,span+.014,.173,height+.066,height+.181,0x78372e);
        if(detail&&i===4||!detail&&i===1){
          const v=detail?b+.53:b+.886;
          m.box(x,z+.047,.901,.184,v,v+.744,0x943728);
          panel(m,x,z+.174,.744,v+.076,v+.635,0x745341,plank);
        }
      }else if(m.near)panel(m,x,z-.116,1.343,b+.967,cap-.571,0xc2ceaf,grate);
    }
    m.frame(s*w/2,0,-s*PI/2,()=>{
      post(m,0,0,b,cap,'plain');
      m.box(0,0,d,.161,cap-.193,cap+.294,0x416251);
      if(m.near) {
        m.box(0,0,d,.146,b+.621,b+.743,plum);
        if(detail&&s>0)doors(m,1.332,.134,1.162,b,cap-.476,2,'plain');
      }
    });
  }
  if(detail)inscription(m,2,0,d/2+.461,1.603,cap+.027);
  roof(m,w+2.442,d+2.826,cap+.604,1.882,detail?'hip':'plain',false,false);
}

// Main and portrait halls on the upper terrace at Paengma. In the
// oblique archive view the front row of posts stands clear of a recess.
// The stone-and-timber proportions follow a closer view of the east hall.
function ancestral(m,large,b) {
  const w=large?11.85:7.55,d=large?7.55:4.5;
  const gap=large?1.844:1.233,cap=b+(large?2.978:2.807);
  const grid=large?[-5.925,-3.654,-1.337,1.337,3.654,5.925]:[-3.775,-1.352,1.352,3.775];
  const n=grid.length-1,depth=d/2;
  const side=large?[-depth,-1.055,depth-gap,depth]:[-depth,depth-gap,depth];
  m.rect(0,-gap*.5,w+.288,d-gap+.503,cap+1.824);
  slab(m,0,-gap*.5,w-.058,d-gap-.098,b,cap,0xf6ebd5,plaster,0x855D46,plank);
  for(const s of sides){
    for(const x of grid)post(m,x,s*depth,b,cap,'shrine',s>0);
    m.frame(0,s*depth,s===1?0:PI,()=>rim(m,grid,0,cap,large?.789:.723,'shrine',s<0));
    m.frame(s*w*.5,0,-s*PI/2,()=>{
      for(let j=1;j<side.length-1;j++)post(m,-s*side[j],0,b,cap,'shrine');
      const frame=s>0?side.map(q=>-q).reverse():side;
      rim(m,frame,0,cap,.55,'shrine');
      if(!m.near)return;
      const L=d-gap;
      for(const y of [b+.38,cap-.566])m.box(s*gap/2,.025,L,.238,y,y+.122,0x825d43);
      for(let j=0;j<2;j++)m.box(s*gap/2+L*(j-.5)*.435,.022,.114,.174,b+.065,cap-.482,0x976c50);
    });
    if(!m.near)continue;
    for(const x of grid){
      m.box(x,s*depth*.44,.203,d*.564,cap-.044,cap+.189,0x6b614d);
      m.box(x,s*depth*.442,.257,d*.61,cap+.186,cap+.279,0x809683);
    }
  }
  for(let j=0;j<n;j++){
    const x=(grid[j]+grid[j+1])/2,w0=grid[j+1]-grid[j];
    const z=depth-gap;
    if(j>0&&j<n-1){
      doors(m,x,z+.045,w0-.484,b,cap-.458,2,'shrine');
    }else{
      panel(m,x,z+.048,w0-.245,b+.181,cap-.413,0xdbccae,plaster);
      if(m.near)m.box(x,z+.074,.073,.12,b+.131,cap-.506,0x936954);
    }
    if(m.near){
      m.box(x,z+.071,w0+.018,.142,cap-.494,cap-.362,0x664436);
      m.box(x,z+.038,w0+.019,.117,b+.059,b+.205,0x6c4331);
      if(j<n-1)m.box(grid[j+1],z+.023,.114,.249,b+.022,cap-.068,cedar);
      m.box(x,-depth,w0,.179,b+.621,b+.741,0x674435);
    }
  }
  if(m.near){
    for(let j=0;j<3;j++)m.box(0,depth-gap*(j+.43)/3,w+.17,.186,cap+.153,cap+.334,0x6a6956);
    if(large)inscription(m,5,0,depth+.873,1.341,cap+.134);
  }
  roof(m,w+(large?1.884:1.526),d+(large?2.869:2.45),cap+.797,large?2.532:2.06,'shrine',false,!large);
}

function stoneHouse(m,w,d,b,n,lean=false) {
  const cap=b+(lean?1.855:2.172);
  m.rect(0,0,w+.182,d+.226,cap+.785);
  m.rect(0,0,w+1.213,d+1.362,cap+2.12,cap-.175);
  slab(m,0,0,w,d,b,cap,0xe2d4bc,plaster,cedar,plank);
  if(m.near){
    for(const s of sides) {
      for(let i=0;i<=n;i++){
        const x=w*(i/n-.5);
        m.box(x,s*d*.5,.226,.232,b,cap+.184,cedar);
        if(!i||s<0)continue;
        const u=x-w/(2*n);
        if(i===Math.ceil(n*.5)){
          doors(m,u,d*.5+.032,Math.min(1.56,w/n-.346),b,cap-.142,2,'plain');
        } else panel(m,u,d*.5+.045,w/n*.61,b+.824,cap-.296,0x7d6656,grate);
      }
      m.box(0,s*d*.5,w+.174,.124,b+.043,b+.185,0x624334);
      m.box(0,s*d*.5,w+.378,.307,cap-.116,cap+.176,0x663c33);
      m.box(s*w/2,0,.163,d+.261,cap-.127,cap+.164,0x765442);
    }
  }
  roof(m,w+1.152,d+1.295,cap+.288,lean?.941:1.417,'plain',false,false);
}

function steleShed(m,x,z,b,a) {
  m.frame(x,z,a,()=>{
    const w=1.718,d=1.179,cap=b+1.987;
    deck(m,0,0,2.26,1.752,b-.166,b+.121,rock);
    for(const s of sides){
      for(const t of sides)m.box(s*w/2,t*d/2,.15,.162,b+.098,cap,0x79503a);
      m.box(0,s*d/2,w+.19,.183,cap-.181,cap+.126,cedar);
      m.box(s*w/2,0,.181,d+.152,cap-.172,cap+.128,0x6f543e);
    }
    slab(m,0,0,1.079,.666,b+.118,b+.318,0xf5efe3,rock);
    slab(m,0,0,.737,.321,b+.318,b+1.638,0x9d9b8e,rock);
    m.rect(0,0,2.117,1.493,cap+.838);
    if(m.near) {
      m.box(0,0,.915,.514,b+1.631,b+1.74,0x9b9586);
      // Dark incisions stand for illegible vertical lines on the stelae.
      for(let j=-3;j<=3;j++){
        const t=b+1.175+.329*rng(x+j);
        panel(m,j*.087,.187,.039,b+.425,t,0x594f46);
      }
    }
    roof(m,w+.764,d+.981,cap+.18,.734,'plain',false,false);
  });
}

// Evergreen crowns have spreading, low whorls. The fruit trees at the
// foot of Paengma lose their pale crowns with the deciduous foliage.
function tree(m,x,z,b,h,t,kind='pine') {
  const deciduous=kind!=='pine',bloom=kind==='pear';
  const P=[x,b-1.08,z],Q=[x+.055*h*cos(t),b+.429*h,z+.074*h*sin(t)];
  const T=[x+.082*h*sin(t),b+.916*h,z+.075*h*cos(t)];
  const radius=h*(deciduous?.042:.031);
  m.rect(x,z,radius+.21,radius+.21,b+h*.479);
  if(m.near){
    m.beam(P,Q,radius,0x574030,6);
    m.beam(up(Q,-.047),T,radius*.736,0x47372e);
    for(let j=0;j<5;j++){
      const u=TAU*j/5+t,a=cos(u)*radius,d=sin(u)*radius;
      const q=[x+sin(u+.6)*radius*.63,b+.392,z+cos(u+.6)*radius*.63];
      m.tri([x+.077*d,b-.061,z-.414*a],q,[x+1.68*a,b-.09,z+1.68*d],0x503c2e);
    }
  }else m.beam(P,T,radius*.94,0x574030,3);
  const count=m.near?(bloom?9:7):3;
  for(let i=0;i<count;i++){
    const f=i/(count-1),a=t+i*2.391;
    const o=mix(Q,T,.886*f),r=h*(deciduous?.19:.205)*(1-.672*f);
    const tip=move(o,r*cos(a),h*(.057+.106*rng(x+i)),r*sin(a));
    const c=tint(bloom?0xbbcb99:deciduous?0x5c7842:0x365b43,.731+.394*rng(z+i)+.164*f);
    if(m.near) {
      const elbow=up(mix(o,tip,.45),-.1);
      m.beam(o,elbow,radius*.59,0x574131,3);
      m.beam(elbow,tip,radius*.436,0x62442b,3);
      if(deciduous){
        const split=move(tip,-.469*sin(a),.394,.417*cos(a));
        m.beam(elbow,split,.085,0x614733,3);
        m.tri(tip,up(tip,.117),move(split,-.171,.391,.288),0x5a412e);
      }
    }else if(deciduous){
      m.tri(o,up(o,-.263),tip,0x604c31);
    }
    const draw=()=>{
      const n=m.near?7:4;
      const [u,v,w]=tip,radius=h*(bloom?.293:deciduous?.243:.272)*(1-.435*f)*(m.near?1:1.238);
      const tall=bloom?.816:deciduous?.613:.264;
      const p=(j,s,l)=>{
        const q=a+TAU*j/n;
        const r=s*radius*(m.near?.818+.298*rng(j%n+u+3*l):1);
        const y=v+(l+(m.near&&s?.459*(rng(j%n+w+l)-.5):0))*tall*radius;
        return [u+cos(q)*r,y,w+sin(q)*r*.94];
      };
      for(let j=0;j<n;j++){
        const l=p(j,1,0),k=p(j+1,1,0);
        m.tri(l,k,p(0,0,-.616),tint(c,.741));
        const l2=p(j,.687,.754),k2=p(j+1,.687,.754);
        if(m.near){
          m.tri(l,k,l2,tint(c,.754+.295*rng(i+j)));
          m.tri(k,k2,l2,tint(c,.93+.246*rng(i+j)));
          m.tri(l2,k2,p(0,0,1.293),tint(c,1.123));
        }else m.tri(l,k,p(0,0,1.115),c);
        if(m.near&&bloom){
          const o=mix(l,k,.46),q=up(mix(l2,k2,.35),.151);
          m.tri(move(l,-.031,-.048,.012),move(o,.09,.21,-.067),q,0xe7e5c6);
          m.tri(q,move(l2,.051,.026,.151),move(o,.1,-.031,.116),0xcacfa4);
        }
      }
    };
    if(deciduous)m.foliage(draw);else draw();
  }
}

function hedge(m,x,z,y,r,c=0x476334) {
  m.rect(x,z,1.6*r,1.54*r,y+r*1.084);
  function cap(x,z,r,b,c,n){
    const u=i=>[x+r*(.856+.143*rng(i%n+z))*cos(i*TAU/n),b+r*.45,z+.835*r*sin(i*TAU/n)];
    for(let i=0;i<n;i++){
      const a=u(i),v=u(i+1);
      m.tri(a,v,[x,b-.16,z],tint(c,.784));
      m.tri(a,v,[x-.175*r,b+r*1.052,z+.101*r],tint(c,.882+.262*rng(i+x)));
    }
  }
  cap(x,z,r,y,c,m.near?7:4);
  if(m.near)for(let i=0;i<5;i++)cap(x+cos(i*2.11)*r*.57,z+sin(i*2.11)*r*.61,r*(.392+.23*rng(i+z)),
    y+r*(.289+.187*rng(x+i)),tint(c,.86+.254*rng(y+i)),5);
}

function flowers(m,x,z,w,d,b,t) {
  if(!m.near)return;
  const count=Math.ceil(w*d*6.83);
  for(let i=0;i<count;i++){
    const u=x+w*(rng(i+33+t)-.5),v=z+d*(rng(221+i+t)-.5);
    const y=b+.199+rng(i+x)*.219,l=.133+.088*rng(i+z);
    const c=tint(i%4?0xd99443:0xe4b242,.83+.18*rng(i*.182));
    m.foliage(()=>{
      const a=[u-l,y,v-.139],p=[u+l,y-.061,v-.111],q=[u+.064,y+.057,v+.164];
      m.tri(a,p,q,c);
      m.tri(a,q,[u,b,v],0x6d8137);
      m.tri(p,q,[u,b,v],0x54703b);
    });
  }
}

// Edge treatment follows the planted ledge and is independent of the
// solid shelf. Rectangles beneath the steps remain exactly level.
function slope(m,x,z,w,d,b,t,col=0xb4b690){
  const a=[x-w/2,b,z+d],u=[x+w/2,b,z+d],v=[x+w/2,t,z],c=[x-w/2,t,z];
  face(m,a,u,v,c,col,moss);
  for(const side of sides){
    const h=side===1?u:a,i=side===1?v:c;
    m.face(h,i,up(i,-Math.abs(t-b)-.683),up(h,-.683),0x766c59);
  }
}

// Two irregular strips of turf connect a narrow rubble lip to the
// natural hillside. Coordinates are [x, y, z] in the model frame.
function apron(m,layers,seed,rocky=false) {
  for(let i=1;i<layers.length;i++) {
    const [a,p]=layers[i-1],[b,q]=layers[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const n=m.near?Math.max(1,Math.ceil(length/3.984)):1;
    const profile=(s,j)=>{
      const top=mix(a,b,s),toe=mix(p,q,s);
      if(j===0)return top;
      if(j===2)return toe;
      const mid=mix(top,toe,.496);
      return move(mid,.163*sin(mid[2]),.123+.09*cos(2.66*mid[0]+mid[2]),.123*cos(mid[0]));
    };
    for(let k=0;k<n;k++){
      for(let j=0;j<2;j++){
        const c=tint(rocky?0xcaaf93:0xbfc197,.819+.185*rng(i+seed+j+k));
        const u=profile(k/n,j),v=profile((k+1)/n,j),r=profile((k+1)/n,j+1),t=profile(k/n,j+1);
        face(m,u,v,r,t,c,rocky&&j===0?dry:moss);
        if(m.near&&j===1){
          const a=mix(u,r,.378),b=mix(v,t,.527);
          for(const [x,y,z]of [a,b]){
            const r=.186+.254*rng(x+z);
            piece(m,x,z,r*.956,r*.788,y-.101,r*.891,tint(0x988b76,.77+.263*rng(z)),x);
          }
        }
      }
    }
  }
}

function edgeStones(m,x,z,w,b,n) {
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const t=i/(n-1),u=x+(t-.5)*w,d=.107*sin(x+i*.62);
    const h=.176+.159*rng(x+i+z);
    const a=[u-.105,b-.027,z+d],v=[u+.091,b-.038,z+d];
    const c=tint(0xb7aea1,.763+.264*rng(i+x));
    m.face(a,v,move(v,.116,h,-.088),move(a,.143,h-.034,-.059),c);
    m.face(move(a,.143,h-.034,-.059),move(v,.116,h,-.088),move(v,.087,h-.053,-.219),move(a,.133,h-.072,-.197),tint(c,1.157));
  }
}

// Blend the low plinth into the field outside the path. Each pair
// specifies the inner and outer shore. The outer edge lies in the soil.
function verge(m,pairs,b,grass=0xe5efce){
  for(let j=1;j<pairs.length;j++){
    const [a,p]=pairs[j-1],[u,q]=pairs[j];
    const n=m.near?Math.max(1,Math.ceil(Math.hypot(a[0]-u[0],a[1]-u[1])/2.977)):1;
    const strip=t=>{
      const [x,z]=mix(a,u,t),[X,Z]=mix(p,q,t);
      const step=(r,y)=>[x+(X-x)*r,y,z+(Z-z)*r];
      return [step(0,b+.052),step(.353,b+.062),step(.735,b+.033),step(1,b-.342)];
    };
    for(let i=0;i<n;i++){
      const A=strip(i/n),B=strip((i+1)/n);
      if(!m.near) {
        face(m,A[0],B[0],B[2],A[2],grass,moss);
        continue;
      }
      for(let k=0;k<3;k++){
        const c=tint(grass,.839+.15*rng(i+2*k+j));
        face(m,A[k],B[k],B[k+1],A[k+1],c,moss);
      }
      const blades=Math.max(2,Math.floor(2.23*Math.hypot(B[0][0]-A[0][0],B[0][2]-A[0][2])));
      for(let d=0;d<blades;d++){
        const l=rng(j+d+i*21);
        const [x,y,z]=mix(mix(A[0],B[0],l),mix(A[1],B[1],l),rng(l));
        const w=.091+.109*rng(z),h=.071+.11*rng(x);
        m.foliage(()=>{
          for(let t=0;t<3;t++){
            const a=t*2.18+z,u=w*cos(a),v=w*sin(a);
            m.tri([x-u,y-.042,z-v],[x+u,y-.051,z+v],[x-v,y+h*(1-.212*t),z+u],
              tint(0x85924d,.881+.21*rng(t+i+j)));
          }
        });
      }
    }
  }
}

// Angular granite fragments weathered down to a broad, slightly sunken
// foot. Light planes catch the sky. A neighbouring chip breaks the line.
function boulder(m,x,z,w,d,b,h,seed){
  const n=m.near?9:5;
  const vertex=(i,l)=>{
    const k=i%n,q=TAU*k/n+seed;
    const r=(.741+.226*rng(k+seed))*[1,.946,.534][l];
    const f=[-.389,.215+.152*rng(k+seed),.783+.215*rng(k*3+seed)][l];
    return [x+w*(cos(q)*r-.131*l),b+h*f,z+d*(sin(q)*r+.071*l)];
  };
  for(let i=0;i<n;i++){
    const c=tint(0xb6afa2,.713+.159*rng(i+seed));
    const a=vertex(i,2),p=vertex(i+1,2);
    if(m.near){
      for(let j=0;j<2;j++){
        const u=vertex(i,j),v=vertex(i+1,j);
        face(m,u,v,vertex(i+1,j+1),vertex(i,j+1),tint(c,j?1.344:.961),rock);
      }
    }else m.face(vertex(i,0),vertex(i+1,0),p,a,c);
    m.tri(a,p,[x-.224*w,b+h,z+.089*d],tint(c,1.113));
  }
  if(m.near)piece(m,x+.743*w,z-.316*d,.48*w,.586*d,b,.457*h,0x9b9b85,seed+.78);
}

// The inlet, stone spillway, flower beds and roof reflected in the water
// set the first turn of the approach. A narrow solid bank encloses the
// shallow basin. Foliage is the only seasonal vertex range in these sites.
function basin(m,x,z,b) {
  const a=11.44,d=8.76,y=b-.112,n=m.near?40:16;
  const p=(j,r=1,h=y)=>{
    const s=j*TAU/n,t=r*(.948+.034*sin(3*s)+.013*cos(9*s));
    return [x+cos(s)*a*t,h,z+sin(s)*d*t];
  };
  const border=j=>{
    const s=j*TAU/n,l=1/Math.max(Math.abs(cos(s)),Math.abs(sin(s)));
    return [x+cos(s)*a*l,b,z+sin(s)*d*l];
  };
  const uv=t=>point(54.5+50.5*(t[0]-x)/a,203.49+46.44*(t[2]-z)/d);
  const q=[x,y,z];
  for(let i=0;i<n;i++){
    const u=p(i),v=p(i+1);
    m.tri(q,u,v,white,TEX.ryomyong,[uv(q),uv(u),uv(v)]);
    const c=tint(0xe7e4c8,.767+.224*rng(i+282));
    if(m.near){
      const edge=j=>{
        const v=border(j),t=.039+.029*sin(j*TAU/n*5);
        return [v[0]+(v[0]-x)*t,b+.046+.014*sin(j*TAU/n*7),v[2]+(v[2]-z)*t];
      };
      const toe=j=>{
        const v=edge(j);
        return [v[0]+(v[0]-x)*.017,b-.117,v[2]+(v[2]-z)*.014];
      };
      face(m,u,v,edge(i+1),edge(i),c,moss);
      face(m,edge(i),edge(i+1),toe(i+1),toe(i),c,moss);
    }else face(m,u,v,border(i+1),border(i),c,moss);
    if(m.near){
      for(let j=0;j<7;j++){
        const a=p(i+j/7,.991,y-.033),b=p(i+(j+.585)/7,.992,y-.036);
        const h=.117+.183*rng(j+i+3);
        const base=mix(a,b,.579);
        m.foliage(()=>{
          const c=tint(0x848741,.763+.289*rng(j+u[2]));
          m.tri(a,b,move(base,.087,h,-.061),c);
          m.tri(a,b,move(base,-.037,.824*h,.147),tint(c,1.126));
        });
      }
    }
    if(m.near)for(const f of [.24,.71]){
      const [X,Y,Z]=p(i+f,.975,y);
      const l=.151+.34*rng(i+f*83);
      piece(m,X,Z,l,l*.917,Y-.067,l*.712,0x999375,i+f);
    }
  }
  m.block(Array.from({length:16},(_,j)=>[x+cos(TAU*j/16)*a*.914,z+sin(TAU*j/16)*d*.907]),b+.495);
  if(!m.near)return;
  const sx=x-1.88,sz=z-d+.777;
  m.box(sx,sz,1.597,.742,b-.173,b+.328,0x736655);
  panel(m,sx,sz+.412,.913,b-.083,b+.306,0x332f29);
  slab(m,sx,sz,1.738,.898,b+.318,b+.462,0xeee9df,rock);
  for(const s of sides)m.box(sx+s*.527,sz+.653,.17,1.599,b-.116,b+.16,0xaba291);
  for(let i=0;i<7;i++){
    const a=sx-.351+i*.111;
    m.face([a,b-.026,sz+.426],[a+.073,b-.038,sz+.426],[a+.091,b-.106,sz+1.454],[a-.037,b-.099,sz+1.451],i%2?0x658685:0xa9b4a1);
  }
  for(let i=0;i<136;i++) {
    const s=(i%2?.61:2.76)+rng(i)*.466;
    const u=x+cos(s)*a*(.539+.341*rng(13+i)),v=z+sin(s)*d*(.63+.171*rng(i+43));
    const k=.082+.112*rng(i+x);
    m.foliage(()=>m.face([u-k,y+.042,v],[u,y+.033,v+k*.7],[u+k,y+.035,v],[u,y+.039,v-k*.792],
      tint(0x9da24f,.746+.238*rng(i+x))));
  }
}

function inscribedRock(m,x,z,b) {
  m.rect(x,z,1.159,.537,b+2.074);
  slab(m,x,z,1.142,.544,b-.178,b+1.874,0xe2d8c6,rock);
  if(!m.near)return;
  for(let j=0;j<13;j++)for(let i=0;i<16;i++) {
    const u=x+(j-6)*.072,r=b+.228+i*.088;
    if(rng(i*21+j)<.172)continue;
    panel(m,u,z+.301,.029,r,r+.069,0x7c7263);
  }
}

// The two gates stand on the same line. Short landings divide the
// visible stair. Free-standing transverse halls flank the main square.
export function taechonYanghwa(m) {
  m.frame(-10.2,0,0,()=>{
    const foot=.063,t=1.162,inner=5.464,court=10.566,main=12.178;
    // Four edges meet the water without a coplanar floor underneath it.
    const cx=-16.923,cz=58.683;
    const right=cx+11.44,left=cx-11.44,north=cz-8.76,south=cz+8.76;
    const patch=(l,r,a,z)=>deck(m,(l+r)/2,(a+z)/2,r-l,z-a,-.721,foot,sand,0xe8dfcf);
    patch(-32.36,20.57,39.6,north);
    patch(-32.36,20.57,south,74.14);
    patch(-32.36,left,north,south);
    patch(right,20.57,north,south);
    basin(m,cx,cz,foot);
    verge(m,[
      [[-31.326,47.31],[-35.16,44.97]],[[-30.522,54.896],[-36.29,54.03]],
      [[-31.754,58.48],[-35.71,58.964]],[[-30.338,64.79],[-36.38,65.216]],
      [[-28.279,69.384],[-36.207,72.127]],[[-24.714,70.712],[-28.936,78.687]],
      [[-20.62,71.791],[-22.937,78.598]],[[-15.537,70.712],[-16.198,77.987]],
      [[-10.987,71.845],[-11.198,78.173]],[[-7.151,71.576],[-7.398,77.896]],
      [[-3.17,72.818],[-3.628,78.559]],[[2.922,72.252],[2.961,78.355]],
      [[7.492,71.187],[9.856,78.015]],[[12.496,69.264],[15.981,77.983]],
      [[14.318,67.349],[23.267,75.61]],[[17.682,60.94],[25.287,63.162]],
      [[15.571,54.516],[25.177,54.736]],[[13.617,49.65],[24.593,48.612]],
      [[15.497,42.227],[24.791,39.672]]
    ],foot);
    verge(m,[
      [[-31.926,48.883],[-34.341,36.453]],[[-26.184,46.451],[-25.83,35.933]],
      [[-22.941,47.021],[-24.118,35.481]],[[-17.472,44.932],[-18.731,34.156]],
      [[-13.628,42.992],[-14.183,35.13]],[[-10.315,43.081],[-9.328,36.813]]
    ],foot);
    verge(m,[
      [[-28.398,49.111],[-29.497,46.462]],[[-23.393,49.934],[-23.868,46.381]],
      [[-18.785,50.019],[-18.834,46.931]],[[-13.262,49.954],[-12.445,46.528]],
      [[-8.021,49.874],[-7.906,46.334]],[[-5.734,49.832],[-5.524,46.226]]
    ],foot);
    for(const [x,z,w,d] of [[-15.578,48.439,5.273,.953],[-9.712,48.549,4.077,1.263],
      [-6.368,49.386,1.612,1.014],[8.937,49.482,5.263,1.265],[13.778,47.357,4.1,1.034]])
      flowers(m,x,z,w,d,foot+.015,x-z);
    deck(m,0,43.257,9.87,17.896,-.334,t);
    surround(m,0,43.257,9.87,17.896,foot,t,6);
    stair(m,0,52.205,1.818,foot,t,6,.343,1);
    m.frame(0,47.469,0,()=>gate(m,true,t));
    m.frame(-4.935,44.238,PI/2,()=>stair(m,0,0,2.022,foot,t,6,.322));
    for(const s of sides){
      edgeStones(m,s*3.239,54.203,4.153,foot,21);
      flowers(m,s*2.683,53.004,2.985,1.672,foot,6);
      hedge(m,s*3.164,53.018,foot,.896,0x9a6837);
      if(m.near)flowers(m,s*3.167,53.012,1.095,1.021,.537,4);
    }
    const runs=[
      [32.353,29.04,t,2.231,6,.326,2.137],
      [27.09,24.704,2.231,3.326,6,.325,2.091],
      [22.724,21.042,3.326,4.382,6,.33,2.004],
      [19.128,12.397,4.382,inner,6,.319,2.15],
      [9.526,8.462,inner,7.101,9,.319,2.383],
      [5.322,4.332,7.101,8.866,10,.314,2.501],
      [1.21,0,8.866,court,10,.3122,2.783]
    ];
    for(const [back,front,b,y,n,run,w]of runs) {
      stair(m,0,back,w,b,y,n,run,1);
      for(const s of sides){
        const edge=y===inner?5.831:y<inner?4.269:4.683;
        const extent=back+n*run,l=w*.5+.083;
        const P=(x,h,z)=>[x*s,h,z];
        apron(m,[
          [P(l,y-.367,back+.093),P(l,b-.091,extent-.124)],
          [P((l+edge)/2,y-.209,back+.051),P(edge*.619,b-.038,extent-.056)],
          [P(edge,y-.279,back+.061),P(edge,b-.178,extent+.013)]
        ],s+back);
        m.rect(s*(edge+l)/2,(back+extent)/2,edge-l,extent-back,y-.126);
        if(m.near)for(let i=0;i<6;i++){
          const x=(l+.203+(edge-l-.377)*i/5)*s;
          piece(m,x,extent-.173,.328,.267,b-.037,.361+.114*rng(x),0xaaa28c,x);
        }
      }
      if(front===0)continue;
      const width=y===inner?12.148:y<inner?8.624:9.307;
      deck(m,0,(front+back)/2,width,back-front,b-.427,y);
      course(m,0,back,width,b-.417,y,back);
    }
    m.frame(0,15.759,0,()=>gate(m,false,inner));
    // Banks along the stepped path carry plantings and exposed rocks.
    for(const s of sides){
      const v=(x,y,z)=>[x*s,y,z];
      apron(m,[
        [v(4.941,t-.303,50.931),v(7.84,foot-.12,49.834)],
        [v(4.937,t-.224,46.283),v(8.559,foot-.031,46.197)],
        [v(4.962,foot-.077,46.146),v(8.591,foot-.18,46.071)],
        [v(4.942,foot-.03,42.373),v(11.071,foot-.14,42.204)],
        [v(4.963,t-.224,42.281),v(11.139,foot-.031,42.12)],
        [v(4.356,t-.143,34.363),v(13.64,-.488,34.412)],
        [v(4.321,2.019,31.98),v(13.86,.305,30.11)],
        [v(4.314,3.21,26.951),v(15.82,.851,26.35)],
        [v(4.293,4.101,22.67),v(16.716,1.716,22.014)],
        [v(6.117,5.216,19.211),v(18.744,2.572,18.911)],
        [v(6.101,5.216,12.418),v(17.88,3.928,12.21)],
        [v(4.71,6.586,9.536),v(15.028,4.941,8.774)],
        [v(4.68,8.731,5.312),v(16.785,5.303,5.608)]
      ],s+6);
      for(const [x,z,w,d,y] of [[6.632,48.658,3.591,4.925,t],[6.632,39.717,3.591,4.625,t],[8.736,33.63,8.816,7.774,2.081],
        [8.496,26.177,8.411,7.182,3.878],[11.18,15.403,10.07,11.48,5.315],
        [9.75,7.994,10.017,8.21,8.847]])m.rect(s*x,z,w,d,y);
      for(const [x,z,y,r] of [[3.663,36.26,t,.821],[2.322,30.125,2.231,.662],[3.352,25.432,3.326,.559],
        [3.066,21.591,4.382,.61],[4.89,18.447,inner,.792],[3.334,13.513,inner,.794],
        [3.496,9.194,7.101,.606]])hedge(m,s*x,z,y,r);
    }
    deck(m,1.039,-8.675,59.496,19.77,4.968,court);
    course(m,1.04,1.21,59.496,6.193,court,7);
    for(const s of sides){
      const X=s===1?30.788:28.664;
      apron(m,[
        [[4.717*s,court-1.974,1.241],[4.663*s,8.218,5.483]],
        [[13.118*s,court-1.594,1.288],[16.903*s,5.268,8.816]],
        [[19.969*s,court-.79,1.272],[22.836*s,4.879,10.977]],
        [[X*s,court-.436,1.247],[(X+3.482)*s,4.843,9.662]],
        [[X*s,court-.412,-6.383],[(X+4.781)*s,6.16,-5.997]],
        [[X*s,court-.258,-18.56],[(X+4.16)*s,8.812,-19.429]]
      ],s*2);
      m.rect(s*16.884,3.275,24.342,3.999,court-.441);
    }
    deck(m,0,-25.525,19.468,13.93,9.108,main,rock);
    surround(m,0,-25.525,19.468,13.93,court-.116,main,18);
    stair(m,0,-18.56,2.671,court,main,8,.381,1);
    m.frame(0,-25.612,0,()=>shrineHall(m,'great',main));
    m.frame(0,-12.284,0,()=>pagoda(m,court));
    // Irregular paving runs across the square from the two side halls.
    if(m.near)for(const s of sides)for(let i=0;i<11;i++){
      const x=s*(1.536+i*.604),z=-9.772+.271*s;
      for(let j=-1;j<2;j++){
        const y=court+.029+.015*rng(i+j+1);
        const u=x+.072*rng(i+j),v=z+j*.442+.078*rng(x+i);
        const a=[u-.25,y,v+.19],p=[u+.28,y,v+.17],q=[u+.219,y-.004,v-.15],d=[u-.27,y-.004,v-.212];
        face(m,a,p,q,d,tint(0xf3eadc,.816+.171*rng(i+v)),rock);
        m.face(a,p,up(p,-.054),up(a,-.061),0x8f866f);
      }
    }
    const rightDeck=court+.532,leftDeck=court+.517;
    deck(m,13.927,-9.448,8.916,14.333,court-.161,rightDeck,rock);
    surround(m,13.927,-9.448,8.916,14.333,court,rightDeck,3);
    m.frame(9.469,-9.448,PI/2,()=>stair(m,0,0,2.182,court,rightDeck,3,.349));
    m.frame(13.927,-9.448,PI/2,()=>residence(m,12.867,5.891,rightDeck,true));
    deck(m,-13.209,-9.204,8.109,13.981,court-.176,leftDeck);
    surround(m,-13.209,-9.204,8.109,13.981,court,leftDeck,8);
    m.frame(-9.1545,-9.204,-PI/2,()=>stair(m,0,0,2.097,court,leftDeck,3,.375));
    m.frame(-13.209,-9.204,-PI/2,()=>residence(m,12.461,5.25,leftDeck,false));

    // Two outlying shrines are reached on their own raised terraces.
    const L=12.668,R=13.106;
    for(const [x,z,w,d,t,b,type] of [[-20.436,-25.337,16.643,14.144,-18.265,L,'painted'],[21.732,-25.563,17.431,14.584,-18.271,R,'altar']]){
      deck(m,x,z,w,d,8.873,b);
      surround(m,x,z,w,d,court-.163,b,x);
      const n=type==='altar'?14:12;
      stair(m,x,t,1.842,court,b,n,.311,1);
      m.frame(x,z,0,()=>shrineHall(m,type,b));
      for(const s of sides)hedge(m,x+s*3.87,t+.943,court,.951);
    }
    inscribedRock(m,6.007,-1.515,court);
    for(const s of sides){
      hedge(m,s*3.187,-17.182,court,1.175,0x856437);
      hedge(m,s*6.451,-17.519,court,.834);
      flowers(m,s*5.387,-16.612,4.281,1.113,court,3.131);
      for(let j=0;j<8;j++){
        const u=1.456+j*.801;
        if(m.near)piece(m,s*u,-15.892,.511,.236,court,.253,0xa89d7f,j);
      }
    }
    for(const [x,z,y,h,k]of [
      [-17.374,-29.355,11.513,9.008,'pine'],[11.486,-27.046,11.123,9.486,'oak'],
      [-16.725,5.616,6.626,8.764,'oak'],[26.178,3.131,8.323,8.828,'pine'],
      [-28.461,43.391,foot,9.458,'oak'],[-13.692,40.553,foot,6.832,'oak'],
      [9.139,41.472,foot,9.657,'oak'],[16.858,51.831,foot,8.342,'oak'],
      [16.481,66.783,foot,8.159,'pine'],[-23.17,71.89,foot,10.268,'oak'],
      [-10.138,72.921,foot,8.794,'oak'],[-16.559,12.557,5.346,9.328,'oak'],
      [15.819,13.403,4.878,8.671,'oak'],[-8.186,25.758,2.593,8.455,'pine'],
      [7.724,30.726,1.341,7.925,'oak'],[9.268,23.746,3.124,8.297,'oak'],
      [-22.647,5.475,7.921,8.941,'oak'],[21.872,5.295,8.021,7.513,'pine'],
      [-19.124,47.843,foot,11.746,'oak'],[-30.417,56.185,foot,7.818,'oak'],
      [-26.873,68.449,foot,8.479,'oak'],[13.647,59.133,foot,7.728,'pine'],
      [8.237,53.662,foot,7.448,'oak'],[16.684,43.633,foot,7.731,'oak'],
      [-4.126,37.671,t,6.683,'oak'],[3.264,38.823,t,5.815,'oak'],
      [-4.407,17.815,inner,6.346,'pine'],[5.21,13.421,inner,8.371,'pine'],
      [-8.013,-4.147,court,5.847,'pine'],[8.447,-14.199,court,6.19,'oak'],
      [25.734,-12.449,court,7.385,'pine'],[-26.122,-11.883,court,8.946,'oak'],
      [28.384,-3.311,court,8.671,'oak'],[-21.014,-2.411,court,7.906,'pine'],
      [-7.498,-31.921,main,7.843,'oak'],[6.629,-31.387,main,7.062,'pine'],
      [-27.588,-27.834,L,7.617,'oak'],[29.243,-22.926,R,7.18,'oak']
    ])tree(m,x,z,y,h,x+z,k);
  });
}

// The two mapped footprints on the slope fix the positions of the
// upper and lower ranges. Seven separate roofs are represented here.
// The positions of the two narrow stele shelters are reconstructed.
export function paengmaHyonchung(m) {
  const base=.012,low=.946,mid=3.169,high=6.214;
  const sx=12.318,sw=2.239;
  deck(m,2.46,14.455,40.071,16.561,-.747,base,sand,0xe9e5d7);
  verge(m,[
    [[20.721,10.126],[27.795,9.184]],[[19.388,12.869],[28.928,13.161]],
    [[16.299,15.627],[29.358,15.635]],[[14.288,17.736],[29.477,17.724]],
    [[13.816,19.626],[29.367,19.398]],[[14.963,21.252],[28.951,20.719]],
    [[16.838,21.925],[27.732,22.844]],[[18.197,22.178],[23.314,24.592]],
    [[13.94,22.23],[14.917,24.953]]
  ],base,0xccfbc2);
  verge(m,[
    [[-12.039,9.779],[-19.368,8.574]],[[-12.216,13.884],[-20.824,13.996]],
    [[-12.073,18.196],[-20.593,18.355]],[[-12.095,22.282],[-20.327,23.427]],
    [[-12.173,22.569],[-15.381,25.468]]
  ],base);
  deck(m,-.923,15.65,22.127,16.606,base-.117,low);
  surround(m,-.923,15.65,22.127,16.606,base,low,8);
  m.frame(10.14,14.922,-PI/2,()=>stair(m,0,0,2.512,base,low,5,.361,1));
  // The lower L has two different ridge heights, a short stone apron
  // and a flower tree along its open eastern side.
  m.frame(-6.281,13.445,-PI/2,()=>stoneHouse(m,9.331,4.639,low,3));
  m.frame(.198,20.927,PI,()=>stoneHouse(m,15.991,3.262,low,6,true));

  deck(m,3.311,5.026,32.144,6.212,-.453,mid,sand,0xf1e3ca);
  surround(m,3.311,5.026,32.144,6.212,.011,mid,9);
  deck(m,4.894,-5.521,34.518,14.926,-.143,high,sand,0xece8d9);
  surround(m,4.894,-5.521,34.518,14.926,mid-.146,high,3);
  stair(m,sx,8.132,sw,base,mid,17,.321,1);
  stair(m,sx,1.942,sw,mid,high,17,.297,1);
  steleShed(m,-8.481,4.997,mid,-.048);
  steleShed(m,4.793,4.724,mid,.082);

  const west=high+.676,east=high+.489;
  deck(m,-3.122,-4.927,13.853,10.492,high-.031,west,rock);
  surround(m,-3.122,-4.927,13.853,10.492,high,west,2);
  stair(m,-3.122,.319,1.851,high,west,4,.342,1);
  m.frame(-3.122,-5.092,0,()=>ancestral(m,true,west));
  deck(m,8.738,-7.084,9.402,6.398,high-.119,east,rock);
  surround(m,8.738,-7.084,9.402,6.398,high,east,5);
  stair(m,8.738,-3.885,1.433,high,east,3,.344,1);
  m.frame(8.738,-6.981,0,()=>ancestral(m,false,east));
  m.frame(17.536,-6.744,0,()=>stoneHouse(m,6.825,3.111,high,3,true));

  // Field walls follow the climb in the colour photograph. The slabs
  // carry all walking contacts. Rubble is kept away from the steps.
  for(const [x,w] of [[-.966,22.735],[16.71,5.455]]){
    apron(m,[[[x-w/2,4.826,1.948],[x-w/2,mid-.031,3.47]],[[x+w/2,4.897,1.956],[x+w/2,mid-.031,3.213]]],x);
    m.rect(x,2.594,w,1.261,high-.183);
  }
  apron(m,[
    [[13.589,mid-.369,8.177],[13.6,base-.052,12.337]],
    [[16.099,mid-.521,8.155],[16.87,base-.118,13.915]],
    [[19.339,mid-.338,8.173],[21.46,base-.138,12.824]],
    [[19.437,mid-.548,5.616],[25.254,-.318,10.791]],
    [[19.452,mid-.147,2.092],[24.895,-.378,6.651]]
  ],8);
  m.rect(16.818,10.011,6.56,3.87,mid-.313);
  m.rect(21.614,6.53,4.657,8.29,mid-.163);
  slope(m,-.655,8.12,20.99,1.18,low+.055,mid-.148);
  m.rect(-.655,8.671,20.99,1.166,mid-.172);
  apron(m,[
    [[13.475,high-.618,1.955],[13.483,mid-.011,3.152]],
    [[19.279,high-.478,1.955],[19.358,mid-.009,3.184]],
    [[22.161,high-.268,1.955],[25.228,-.411,6.839]],
    [[22.214,high-.411,-3.142],[27.74,-.21,2.787]],
    [[22.263,high-.165,-7.327],[29.134,.512,-4.479]],
    [[22.189,high-.357,-12.961],[27.22,3.366,-12.966]],
    [[16.26,high-.154,-13.094],[17.663,5.223,-17.92]],
    [[-6.293,high-.348,-13.026],[-8.005,5.681,-18.874]],
    [[-12.421,high-.174,-12.948],[-18.185,4.483,-16.564]],
    [[-12.392,high-.327,-3.911],[-19.418,.669,-5.95]],
    [[-12.409,high-.369,1.94],[-17.261,-.271,3.222]],
    [[-12.818,mid-.187,4.493],[-19.61,-.269,5.38]],
    [[-12.823,mid-.349,8.125],[-16.836,-.209,10.461]],
    [[-11.937,low-.259,10.207],[-14.818,base-.093,10.593]]
  ],4);
  m.rect(24.116,-5.445,4.026,16.451,high-.13);
  m.rect(-14.082,-4.123,3.497,18.826,high-.13);
  m.rect(-14.271,6.979,3.414,4.423,mid-.194);
  m.rect(2.544,-14.091,33.52,2.221,high-.263);
  if(m.near) {
    for(const [x,z,w,d,t] of [[-3.782,2.144,6.889,.37,4.499],[1.922,2.565,2.823,.294,4.107],
      [14.953,8.612,2.155,.57,2.227],[16.863,10.442,2.629,.642,1.565]])flowers(m,x,z,w,d,t,z);
  }
  for(const [x,z,w,d,b,h] of [[17.9,16.89,1.531,1.273,base,.916],[15.43,20.86,.867,.779,base,.624],
    [14.72,19.06,.679,.585,base,.543],[20.27,10.59,1.22,1.13,base,.589],[-14.57,18.97,.83,1.08,base,.595]]){
    boulder(m,x,z,w,d,b,h,x+z);m.rect(x,z,w*1.33,d*1.41,b+h);
  }
  for(const [x,z,h,b,t]of [[.181,14.716,7.436,low,'pear'],[-.615,13.964,5.336,low,'pear'],[6.944,16.57,4.307,low,'pear'],
    [16.66,4.389,7.942,mid,'oak'],[18.916,10.879,7.079,1.551,'oak'],
    [-17.205,17.471,8.893,base,'oak'],[-16.973,8.677,7.248,.409,'pine'],
    [-17.414,-2.197,10.607,2.758,'oak'],[-11.538,-16.768,8.719,5.181,'oak'],
    [-18.433,-7.166,8.441,2.873,'oak'],[-17.363,2.671,7.682,1.731,'oak'],
    [24.303,-4.347,7.597,4.883,'oak'],[25.917,3.029,7.295,1.546,'oak'],
    [-14.319,-13.389,8.046,5.144,'pine'],[-4.148,-15.227,8.417,5.613,'oak'],
    [4.413,-15.612,7.392,5.833,'oak'],[11.056,-15.374,8.342,5.78,'pine'],
    [19.558,-14.524,7.919,5.191,'oak'],[23.067,-10.867,8.677,4.828,'oak'],
    [-11.06,5.884,7.65,mid,'pine'],[-11.003,-7.831,7.387,high,'oak'],
    [1.905,-11.453,6.802,high,'oak'],[14.314,-11.479,6.531,high,'pine'],
    [20.179,-10.633,5.984,high,'oak'],[-15.731,13.427,8.584,base,'pine'],
    [-15.902,20.644,7.086,base,'oak'],
    [22.762,.561,7.816,5.34,'oak'],[19.504,-2.259,7.261,high,'pine'],
    [15.627,1.079,7.643,high,'oak'],[-10.391,1.039,7.978,high,'oak'],
    [-10.352,17.369,5.305,low,'pear'],[-4.324,-11.791,7.328,high,'pine'],
    [7.114,-11.966,7.72,high,'pine'],[-15.512,.58,7.447,3.269,'oak']])tree(m,x,z,b,h,x+z,t);
  for(const [x,z,r,b]of [[-4.827,4.419,.843,mid],[-5.838,.962,.643,high],[1.34,4.884,.761,mid],
    [9.43,5.816,.866,mid],[15.763,15.034,.756,base],[9.154,10.543,.719,low],
    [-1.49,11.678,.831,low],[6.064,19.18,.48,low],[-14.66,15.241,.767,base]])
    hedge(m,x,z,b,r);
  for(const [x,z,b]of [[16.595,18.34,base],[20.619,13.317,base],[14.619,13.573,.032],[-13.422,11.452,base],
    [5.891,.689,high],[17.511,-1.937,high],[-10.978,-.725,high],[10.451,1.273,high]]){
    hedge(m,x,z,b,.55+.48*rng(x),0x5f743e);
  }
  if(m.near){
    for(let j=0;j<15;j++){
      const z=3.73+rng(j+730)*2.753,x=14.369+4.37*rng(j+471);
      piece(m,x,z,.183+.39*rng(x),.289,mid-.037,.168+.229*rng(j+562),0x8d8575,j);
    }
    for(let j=0;j<18;j++){
      const u=1.676*rng(j)+14.326,v=15.683+2.977*rng(j+32);
      piece(m,u,v,.173+.1*rng(j),.231,base+.043,.125+.113*rng(j+u),0x96907e,j);
    }
    flowers(m,16.81,15.233,2.21,1.17,base,2);
    flowers(m,7.113,18.368,2.536,1.02,low,4);
    for(let j=0;j<14;j++){
      const x=14.728+j*.422,z=13.041-.039*j;
      piece(m,x,z,.285,.205,base+.021,.113+rng(j)*.14,0x988d77,j);
    }
  }
}
