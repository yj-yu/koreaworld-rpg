// Puyong Pavilion and Songbul Temple. OSM outlines, the AKS descriptions
// and published post spans guide the footprint. Roof joints, concealed
// faces, colours, changes of level and plantings are interpretations.
import { DEG, PI, TAU, cos, sin, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], clay=0x933d2b, dark=0x512e25, jade=0x385953, gilt=0xd7a354;
const slate=0x525968, stone=0xbab3a3, shell=0xeee7d6, brown=0x71352b;
const ink=TEX.ryomyong;
const lift=([x,y,z],h)=>[x,y+h,z];
const noise=k=>{ const f=sin(74.852*k+7.13)*172.137; return f-Math.floor(f); };

// UV edges sit inside their own painted swatches on the Hwanghae atlas.
function swatch(x,y,w,h) {
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
}
const lattice=swatch(5,101,64,149), flower=swatch(183,108,28,20);
const guardians=[swatch(77,101,58,43),swatch(77,148,58,43)];
const votive=[swatch(77,195,14,18),swatch(93,195,14,18)], blossoms=swatch(110,195,25,18);
const lotus=swatch(142,101,109,35), fret=swatch(142,142,109,22);
const rafters=swatch(142,171,109,22), joists=swatch(142,201,109,50);
const wood=swatch(77,219,58,31);

function paint(m,x,z,w,b,t,uv,c=0xffffff) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}

function plaque(m,index,z,y,w) {
  if(!m.near)return;
  const uv=index<4?swatch(5+index%2*127,5+Math.floor(index/2)*35,117,30)
    :index===4?swatch(5,75,130,20):swatch(140+(index-5)*58,75,53,20);
  const h=w*(index===4?.203:index>4?.416:index===0?.39:.347);
  m.box(0,z,w+.12,.13,y-.06,y+h+.06,0x553424);
  // The photographed boards are tipped slightly towards the courtyard.
  m.face([-w/2,y,z+.08],[w/2,y,z+.08],[w/2,y+h,z+.19],[-w/2,y+h,z+.19],0xffffff,ink,uv);
}

function paving(m,x,z,w,d,b,y,c,planks=false) {
  m.box(x,z,w,d,b,y,c,planks||!m.near?0:TEX.stone,1.29,.47);
  m.tread(x,z,w,d,y);
  if(!planks || !m.near)return;
  const nx=Math.ceil(w/3.4),nz=Math.ceil(d/1.3);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const p=(u,v)=>[x-w*.5+(i+u)*w/nx,y+.02,z+d*.5-(j+v)*d/nz];
    m.face(p(0,0),p(1,0),p(1,1),p(0,1),tint(0xffffff,.91+.09*noise(i*9+j)),ink,wood);
  }
}

function steps(m,x,z,w,from,to,n,depth=.39) {
  for(let i=0;i<n;i++) {
    const t=to-(to-from)*i/n;
    paving(m,x,z+(i+.5)*depth,w,depth,from-.17,t,i%2===0?0xb3ae9c:0xbbb5a7);
  }
}

function flags(m,x,z,w,d,y,c) {
  if(!m.near)return;
  const p=(s,t)=>[x+s*w/2,y+.02,z+t*d/2];
  m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,TEX.paving,w/1.14,d/.93);
}

// Only the exposed horizontal turf follows the local snow line.
// Granite edging, shrubs and evergreen trees retain their colour.
function grass(m,x,z,w,d,b,t,edge=0xb9af98) {
  const p=(s,u,y)=>[x+s*w/2,y,z+u*d/2];
  for(const s of sides) {
    m.face(p(-1,s,b),p(1,s,b),p(1,s,t),p(-1,s,t),edge);
    m.face(p(s,-1,b),p(s,1,b),p(s,1,t),p(s,-1,t),edge);
  }
  m.turf(()=>m.face(p(-1,1,t),p(1,1,t),p(1,-1,t),p(-1,-1,t),0x718450));
}

function lawn(m,x,z,w,d,y) {
  grass(m,x,z,w,d,y-.08,y+.07);
  m.tread(x,z,w,d,y+.07);
  if(!m.near)return;
  for(const s of sides){
    m.box(x+s*(w-.14)/2,z,.14,d,y+.02,y+.105,0xb6b09c);
    m.box(x,z+s*(d-.14)/2,w,.14,y+.02,y+.105,0xb6b09c);
  }
}

// The park and the temple clearings replace inferred roadside scenery.
// Place only the trees within the graded yards, clear of the entrances.
function tree(m,x,z,y,h,narrow=false) {
  const leaf=narrow?0x405744:0x5a7846,r=h*(narrow?.141:.272),count=m.near?6:1;
  const canopy=draw=>narrow?draw():m.foliage(draw);
  m.ring(x,z,.2,.2,y,.109,.109,y+h*.66,0x604c38,6);
  m.rect(x,z,.34,.34,y+h*.61);
  for(let i=0;i<count;i++){
    const a=i*TAU/5,k=i?r*.58:0, w=r*(i?.64:1);
    const u=x+k*cos(a),v=z+k*sin(a),f=noise(11*i+x*.42+z*.8);
    const c=tint(leaf,.77+f*.42), b=y+h*(i?.29+.13*f:.39), t=y+h*(i?.67+.23*f:1);
    if(i)m.beam([x,y+Math.max(2.025,h*.18),z],[u,Math.max(y+2.125,b+.7),v],.094,0x5b4934);
    canopy(()=>{
      m.ring(u,v,w*.73,w*.68,b,w,w,b+.39*(t-b),c,6,null);
      m.ring(u,v,w,w,b+.39*(t-b),w*.31,w*.37,t,tint(c,1.16),6);
    });
  }
}

// A single roof valley joins the two arms of the L in the pond.
// Both surfaces evaluate the same points along its two diagonal edges.
const hipK=.46, wingZ=.196, wingHalf=3.855;
const valleyZ=(s,t)=>wingZ+s*wingHalf*(1-t);
const valleyA=(s,t)=>(valleyZ(s,t)-5.25)/(10.24-9.16*hipK*t);
function valley(s,t) {
  const u=t*hipK,a=valleyA(s,t);
  return [3.75-9.16*(1-u),6.08+3.5*u*(.49+.51*u)+3.5*.218*(1-.52*u)*a**4,valleyZ(s,t)];
}

function roof(m,w,d,y,rise,hip=false,kind='') {
  const W=w/2,D=d/2,k=hipK,run=hip?Math.min(W*.47,D*.46):0;
  const main=kind==='pond',wing=kind==='wing',gate=kind==='gate';
  const n=m.near?Math.ceil(w/2.15):4,ns=m.near?Math.ceil(d/2.15):4;
  const rows=m.near?[0,.21,k,.73,1]:[0,k,1], frost=hip?0xece4d4:0x696969;
  const ridge=t=>y+rise*t*(.49+.51*t),corner=t=>rise*(hip?.218:.14)*(1-.52*t);
  const pitch=(a,t)=>[a*(W-run*Math.min(t/k,1)),ridge(t)+corner(t)*a**4,D*(1-t)];
  const end=(a,t)=>[a*D*(1-t),ridge(t)+corner(t)*(a**4+(1-a**4)*t/k),W-run*t/k];
  // The west end has a gable. The east end has no hidden overlap
  // with the main roof, which turns south towards the pond.
  function extension(side,a,t) {
    const f=(side*a+1)/2;
    const [x,h]=valley(side,t);
    const u=-W+run*Math.min(t/k,1);
    return [side*(u+(x+7.81-u)*f),ridge(t)+corner(t)*(1-f)**4+(h-ridge(t))*f*f,D*(1-t)];
  }
  function slope(point,N,levels,channels=0) {
    const open=levels[0]===0;
    for(let i=0;i<N;i++){
      const a=i*2/N-1,b=(i+1)*2/N-1;
      for(let j=1;j<levels.length;j++) {
        const p=point(a,levels[j-1]),q=point(b,levels[j-1]),r=point(b,levels[j]),s=point(a,levels[j]);
        m.face(p,q,r,s,hip?0x56595e:0x686969,TEX.tile);
        if(m.near)m.face(lift(p,-.28),lift(q,-.28),lift(r,-.28),lift(s,-.28),
          gate?0xadd3cc:hip?0xe6dac6:0xc8c6ad,ink,joists);
      }
      if(!open)continue;
      const p=point(a,0),q=point(b,0),depth=m.near?.085:.32;
      m.face(lift(p,-depth),lift(q,-depth),q,p,hip?0x524337:0x36383b);
      if(m.near) {
        m.face(lift(p,-.4),lift(q,-.4),lift(q,-.085),lift(p,-.085),hip?0xffedc3:0xadc1b6,ink,rafters);
        m.beam(lift(p,.016),lift(q,.016),.069,0x64645b);
        if(hip||gate){
          m.beam(lift(p,-.419),lift(q,-.419),.068,gate?0x326975:0x4a3828);
          m.beam(lift(p,-.228),lift(q,-.228),.045,hip?0xb18339:0x86544a);
        }
      }
    }
    if(!m.near||!channels)return;
    // Rounded pan ends and raised terracotta rolls. The full courses
    // follow the timber camber, including the lifted last two tiles.
    const a=point(-1,0),b=point(1,0),width=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const count=Math.ceil(width/(hip?.344:.303));
    const arc=span=>[[-span,-.046],[-span,.037],[-.58*span,.098],[.58*span,.098],[span,.037],[span,-.046]];
    for(let i=0;i<count;i++){
      const u=(i+.5)/count*2-1,v=.148/width,p=point(u,0);
      const c=tint(0x666562,.868+.232*noise(i+w*y));
      const marks=arc(v).map(([e,h])=>lift(point(u+e,0),h));
      const mid=lift(p,-.046);
      for(let j=1;j<marks.length;j++)m.tri(mid,marks[j-1],marks[j],j===3?0x90908b:c);
      const mount=(t,z)=>lift(point(u+v*z,t),z?.025:.106);
      const depth=channels===1?[0,levels[1]]:levels;
      for(let j=1;j<depth.length;j++)for(const dir of sides){
        const l=depth[j-1],r=depth[j];
        m.face(mount(l,dir),mount(l,0),mount(r,0),mount(r,dir),dir===1?c:tint(c,1.18));
      }
    }
  }
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    if(main&&s>0){
      const cuts=rows.map(v=>v*k);
      for(const side of sides){
        const shift=(a,t)=>pitch(side*(1-(1-a)*.5*(1-side*valleyA(side,t/k))),t);
        slope(shift,side>0?7:2,cuts,2);
      }
      for(const side of sides){
        const shift=(a,t)=>pitch(side*(1-(1-a)*.5*(1-side*valleyA(side,1))),t);
        slope(shift,side>0?7:2,rows.slice(rows.indexOf(k)));
      }
    }else {
      const P=wing?(a,t)=>extension(s,a,t):pitch;
      slope(P,n,rows,hip||gate||kind==='hall'?2:1);
    }
    if(hip&&(!wing||s>0))m.frame(0,0,PI/2,()=>slope(end,ns,rows.slice(0,rows.indexOf(k)+1),1));
    for(let j=1;j<rows.length;j++)for(const side of sides){
      const P=wing?(a,t)=>extension(s,a,t):pitch;
      const u=P(side,rows[j-1]),v=P(side,rows[j]);
      const join=wing&&side===s;
      m.beam(lift(u,join?.039:.105),lift(v,join?.039:.105),join?.163:.224,join?0x494643:frost);
      if(m.near&&!join)m.beam(lift(u,.237),lift(v,.237),.113,slate);
    }
  });
  const summit=a=>wing?extension(1,a,1):pitch(a,1);
  for(let i=0;i<n;i++){
    const p=summit(i*2/n-1),q=summit((i+1)*2/n-1);
    m.beam(lift(p,.12),lift(q,.12),.31,frost);
    if(m.near)m.beam(lift(p,.31),lift(q,.31),.146,slate);
  }
  for(const s of sides)if(!wing||s===1)m.frame(0,0,s*PI/2,()=>{
    const setback=kind==='hall'?1.84:1.37;
    const z=W-(hip?run:setback),start=hip?rows.indexOf(k):0;
    const b=hip?ridge(k)+corner(k)-.19:y-.42,base=hip?0x8b4435:0x694435;
    const verge=(u,t)=>[D*u*(1-t),ridge(t)+corner(t)*(hip?1:(z/W)**4),z];
    for(let j=start+1;j<rows.length;j++)for(const u of sides){
      const p=verge(u,rows[j-1]),q=verge(u,rows[j]);
      m.face([p[0],b,z],[q[0],b,z],q,p,base);
      if(m.near)m.beam(lift(p,-.17),lift(q,-.17),.17,hip?0x633928:dark);
    }
    const span=D*(1-rows[start]);
    m.box(0,z,span*2,.18,b-.1,b+.11,jade);
    if(m.near){
      const count=hip?7:14;
      for(let i=-count;i<=count;i++){
        const x=i*span/(count+1),t=1-Math.abs(x)/D;
        m.box(x,z+.071,.093,.121,b,ridge(t)+corner(t)*(hip?1:(z/W)**4)-.099,
          tint(hip?0x713224:0x533933,.83+.26*noise(x)));
      }
      const half=span*.55;
      m.box(0,z+.135,2*half,.123,b+.512,b+.628,hip?0x593529:0x523429);
      if(!hip){
        m.box(0,z,span*1.953,.16,b-1.026,b-.02,0x774835);
        for(let i=-16;i<=16;i++)m.box(i*span/17,z+.104,.07,.098,b-1.044,b-.051,0x563e30);
        m.box(0,z+.114,span*1.986,.135,b-1.082,b-.993,jade);
      }
    }
    if(hip){
      const h=ridge(1)+corner(1);
      m.beam([0,h+.18,z-.22],[0,h+.49,z+.08],.24,slate);
      m.beam([0,h+.49,z+.08],[0,h+.73,z-.025],.163,0xa69883);
      if(m.near){
        m.beam([0,h+.305,z+.076],[0,h+.486,z+.202],.102,0xd1b78b);
        m.beam([0,h+.486,z+.202],[0,h+.622,z+.11],.118,0xc3bda7);
        for(const q of sides)m.tri([q*.092,h+.35,z+.07],[q*.136,h+.53,z+.123],[q*.073,h+.596,z-.038],0xc5b592);
      }
    }
  });
}

// A tapered timber on a square granite post. The rear structure stands
// on the bank and has round stone shoes at its foot instead.
function post(m,x,z,b,eave,open,pond=false) {
  const red=open?clay:brown,y=pond?b+2.62:eave-.86;
  const r=pond?.19:.221;
  m.ring(x,z,r,r,b,r*.869,r*.869,y,red,m.near?10:5);
  m.rect(x,z,2*r+.02,2*r+.02,y,b-.084);
  m.box(x,z,.447,.448,y-.084,y+.126,0x743526);
  if(!m.near)return;
  if(!pond)m.ring(x,z,.277,.277,b,.248,.248,b+.099,0xb1a289,8);
  m.box(x,z,.605,.561,y+.102,y+.247,jade);
  m.box(x,z,.414,.993,y+.242,y+.376,0xa36839);
  m.box(x,z,.88,.312,y+.376,y+.505,jade);
}

// The two upward blades are cut on both faces. Their painted edges
// change from oxide to gilded wood towards the tips.
function arms(m,h,levels,east=false) {
  if(!m.near)return;
  const gold=east?0xc6a86d:0xc1944e;
  for(let i=0;i<levels;i++){
    const y=h+.14+.182*i;
    const edge=[[.13,-.074],[.27,-.092],[.414,-.003],[.568,.015],[.766,.196]];
    const p=(j,side,t)=>[side*.092,y+edge[j][1]+t,.067*i+edge[j][0]];
    for(let j=1;j<edge.length;j++){
      for(const s of sides)m.face(p(j-1,s,0),p(j,s,0),p(j,s,.101),p(j-1,s,.101),
        j===1?jade:j===2?0x567698:j===3?0x963d29:0xa44a2d);
      m.face(p(j,-1,0),p(j,1,0),p(j-1,1,0),p(j-1,-1,0),gold);
      m.face(p(j,-1,.101),p(j,1,.101),p(j-1,1,.101),p(j-1,-1,.101),0xb3a661);
    }
    m.face(p(4,-1,0),p(4,1,0),p(4,1,.101),p(4,-1,.101),0xdab670);
    m.box(0,.231+i*.075,.617,.184,y+.128,y+.243,0x783627);
    paint(m,0,.368+i*.075,.633,y+.128,y+.244,lotus);
  }
  m.box(0,.33,.257,.204,h+.42,h+.718,0x7f5632);
  paint(m,0,.45,.227,h+.471,h+.685,flower);
  for(const s of sides){
    m.beam([s*.143,h+.36,.22],[s*.568,h+.667,.27],.095,0xac6937);
    m.box(s*.485,.265,.181,.222,h+.559,h+.73,gold);
  }
}

// The historic over-water hall used a ten-stem lotus support between
// the two columns in each bay. Each fan is 0.80 m across at the top.
function fan(m,x,h) {
  const b=h+.42,z=.207;
  const p=(u,v)=>[x+u,b+v,z];
  m.face(p(-.175,0),p(.175,0),p(.4,.33),p(-.4,.33),0x764329);
  for(let i=-5;i<5;i++){
    const s=(i+.5)/5;
    m.tri([x+s*.057,b+.021,z+.026],[x+s*.352-.026,b+.273,z+.026],
      [x+s*.352+.026,b+.273,z+.026],i%2?0xddac55:0x8bab87);
  }
  paint(m,x,z+.048,.206,b+.081,b+.292,flower);
}

function tie(m,x,z,length,bays,eave,open=true,pond=false,s=1,attached=false) {
  const y=pond?4.66:eave-.86;
  const c=open?0x916334:0x5d362a;
  m.box(x,z,length+.433,.313,y+.055,y+.374,open?0xb89155:jade);
  m.box(x,z,length+.603,.372,eave-.323,eave-.144,c);
  if(!m.near)return;
  m.frame(x,z,s<0?PI:0,()=>{
    const w=length/bays;
    for(let i=0;i<bays;i++){
      const u=(i+.5-bays/2)*w;
      paint(m,u,.179,w-.251,y+.064,y+.373,lotus,open?0xffebc3:0xaeccc5);
      if(open){
        m.frame(u,0,PI,()=>paint(m,0,.183,w-.226,y+.077,y+.36,lotus,0xefdaaf));
        if(pond)fan(m,u,y);
      }
    }
    for(let i=attached&&s<0?1:0;i<=bays;i++)m.frame((i-bays*.5)*w,0,0,()=>arms(m,y,2));
    if(open){
      m.box(0,.46,length+.47,.197,y+.768,y+.912,brown);
      m.box(0,.449,length+.47,.247,y+.682,y+.765,0xbe9260);
    }
  });
}

function frame(m,w,d,nx,nz,y,eave,attached=false,pond=false,gate=false) {
  const x=i=>w*(i/nx-.5),z=i=>d*(i/nz-.5);
  for(const s of sides){
    for(let i=0;i<=nx-(attached?1:0);i++)post(m,x(i),s*d/2,y,eave,true,pond);
    if(s<0||!attached)for(let i=1;i<nz;i++)post(m,s*w/2,z(i),y,eave,true,pond);
    tie(m,0,s*d/2,w,nx,eave,true,pond,s,attached);
    if(s<0||!attached)m.frame(s*w/2,0,-s*PI/2,()=>tie(m,0,0,d,nz,eave,true,pond,1));
  }
  if(!m.near)return;
  const high=gate?0x446e75:0x6e4130;
  const h=attached?.465:gate?.857:1.07;
  // Two bands of carved blocks beneath the middle beam, then a
  // ridge support and sloping props instead of central floor posts.
  for(let i=0;i<=nx-(attached?1:0);i++){
    const u=x(i),rise=h*((i===0||i===nx)&&!gate?.39:1);
    m.box(u,0,.314,d+.537,eave-.44,eave-.172,high);
    if(attached)continue;
    const y0=eave-.193,rise0=rise*.502;
    m.box(u,0,.245,d*.487,eave+rise0-.137,eave+rise0+.074,high);
    m.box(u,0,.201,.24,eave+rise0+.051,eave+rise+.134,high);
    for(const side of sides){
      const v=side*d/6;
      m.box(u,v,.241,.284,y0,eave+rise0-.105,high);
      for(const j of [0,1]){
        const h0=y0+.018+.118*j;
        m.box(u,v,.351,.598+.213*j,h0,h0+.109,j?0x774530:jade);
        if(!gate)paint(m,u,v+.315+.107*j,.311,h0,h0+.106,lotus);
      }
      m.beam([u,eave+rise0+.022,v],[u,eave+rise,0],.137,high);
      if(gate||pond)m.beam([u,eave-.191,side*d*.477],[u,eave+rise0,v],.116,high);
      const v0=side*d*.445;
      m.frame(u,v0,side*PI/2,()=>paint(m,0,.179,.923,y0-.221,y0+.015,lotus));
    }
  }
  m.box(0,0,w-2*w/nx+.326,.288,eave+h-.092,eave+h+.143,high);
}

// Carved goose-neck rail. The upper stem curves into the green collar
// and the flat skirt leans out beyond the edge of the deck.
function balustrade(m,x,z,l,angle,y,plain=false) {
  m.frame(x,z,angle,()=>{
    const n=Math.max(1,Math.round(l/(plain?.592:.468)));
    const top=y+(plain?.827:.94);
    m.box(0,0,l,.119,y+.017,y+.342,plain?dark:0x762e27);
    m.box(0,.025,l,.155,y+.333,y+.403,dark);
    m.box(0,.098,l,.111,top-.097,top,plain?dark:0x6b3526);
    m.rect(0,.037,l,.215,top+.008,y-.094);
    if(!m.near)return;
    const repeats=Math.ceil(n/4);
    for(let i=0;i<repeats;i++)for(const s of sides)m.frame(l*((i+.5)/repeats-.5),0,s>0?0:PI,()=>{
      paint(m,0,.076,l/repeats,y+.046,y+.336,fret,plain?0x698bc4:s>0?0xffeda1:0x84bdaf);
    });
    for(let i=0;i<n;i++){
      const u=l*((i+.5)/n-.5);
      if(plain){
        m.box(u,.057,.09,.086,y+.366,top-.071,0x66352a);
        continue;
      }
      const profile=[[-.018,.069,.116],[.053,.37,.091],[.133,.492,.081],[.093,.769,.068]];
      const p=(k,s,t)=>[u+s*.052,y+profile[k][1],profile[k][0]+t*profile[k][2]];
      for(let j=1;j<4;j++)for(const s of sides){
        m.face(p(j-1,s,1),p(j-1,s,-1),p(j,s,-1),p(j,s,1),0x843728);
        m.face(p(j-1,-1,s),p(j-1,1,s),p(j,1,s),p(j,-1,s),s===1?0xe5be87:0x71352d);
      }
      m.box(u,.093,.144,.152,y+.754,y+.863,0x49836a);
      m.face([u-.064,y+.399,.205],[u+.064,y+.399,.205],[u+.059,y+.464,.231],[u-.059,y+.464,.231],gilt);
    }
  });
}

const water=.128;
function pier(m,x,z) {
  const p=(a,b,r,h)=>[x+a*r,h,z+b*r];
  const levels=m.near?[[-1.08,.314],[water+.036,.281],[water+.224,.274],[1.72,.241]]:[[-1.08,.314],[1.72,.241]];
  for(let i=1;i<levels.length;i++)for(const s of sides){
    const [y,r]=levels[i-1],[h,v]=levels[i];
    const c=m.near&&i<=2?i===1?0x504638:0x978767:0xc6bca9;
    m.face(p(-1,s,r,y),p(1,s,r,y),p(1,s,v,h),p(-1,s,v,h),c);
    m.face(p(s,-1,r,y),p(s,1,r,y),p(s,1,v,h),p(s,-1,v,h),tint(c,.906));
  }
  m.rect(x,z,.57,.57,1.72,-1.08);
  if(m.near)m.box(x,z,.646,.638,1.573,1.719,0x9b866d);
}

// Split granite along the pond and the temple terraces. The short
// returned edges keep the bedding visible when looking along the wall.
function blocks(m,x,z,l,b,t,dense=false) {
  if(!m.near)return;
  const levels=Math.ceil((t-b)/.344),dh=(t-b)/levels;
  for(let j=0;j<levels;j++){
    const h=b+j*dh,N=Math.ceil(l/(dense?.89:1.41))+(j%2);
    const p=(u,y,r)=>[u,h+y,z+r];
    for(let i=0;i<N;i++){
      const f=37*j+i+z;
      const pos=k=>x+l*(k/N-.5)+(k&&k<N?.185*(noise(f-i+k)-.5):0);
      const a=pos(i)+.013,v=pos(i+1)-.013,r=.029+.041*noise(f+172);
      const c=tint(dense?0xb9a782:0xb6aa95,.764+.37*noise(f+2));
      const A=p(a,.022,r),B=p(v,.017,r),C=p(v-.039,dh-.009,r),D=p(a+.037,dh-.021,r);
      m.face(A,B,C,D,c);
      m.face(D,C,p(v-.049,dh+.005,0),p(a+.035,dh,0),tint(c,1.099));
      if(dense)m.face(A,D,p(a+.016,dh,0),p(a,.018,0),tint(c,.841));
    }
  }
}

// Folded pads are split along the midrib. A few unopened buds stand
// just above the leaves, with open water around the granite supports.
function pads(m) {
  const count=m.near?796:78;
  for(let i=0;i<count;i++){
    const x=-21.91+43.16*noise(i+3.2),z=-6.45+29.11*noise(i+17.63);
    if((x>-12.583&&x<10.64&&z<12.95)||sin(x*.572)+cos(z*.73)<-.897)continue;
    const t=i*2.4,r=.205+noise(i+22)*(m.near?.323:.975),h=water+.038+.297*noise(i+321);
    const c=tint(0x43704a,.63+.67*noise(i-33));
    const p=(a,k=1)=>[x+k*r*cos(a+t),h+k*r*(.14+.25*sin(a)),z+k*r*sin(a+t)];
    const bud=i%17===1;
    m.foliage(()=>{
      if(!m.near){
        m.tri(p(0),p(1.45),p(4.23),c);
        m.tri(p(4.23),p(1.45),p(2.95),tint(c,1.146));
        return;
      }
      if(h>water+.182||bud){
        const u=x-.056,v=z+.051;
        const y=bud?h+.313:h;
        m.face([u-.018,water,v],[u+.021,water,v],[x+.021,y,z],[x-.018,y,z],0x6d6c35);
      }
      for(let j=0;j<7;j++)m.tri([x,h,z],p(j*.841),p((j+1)*.841),tint(c,.941+.125*sin(j)));
      if(i%4===1)m.tri(p(.61,.965),[x,h+.021,z],[x+.038,h+.018,z+.053],tint(c,1.19));
      if(!bud)return;
      for(let j=0;j<7;j++){
        const a=j*TAU/7+t,tip=[x+.13*cos(a),h+.52,z+.13*sin(a)];
        const base=b=>[x+.102*cos(b),h+.298,z+.102*sin(b)];
        m.tri(base(a-.99),tip,base(a+.99),j%2?0xdc878a:0xf1b7ab);
      }
    });
  }
}

function lotusPond(m) {
  const bank=1.05;
  for(const [x,z,w,d] of [[0,-14.95,68,16.1],[0,25.55,68,4.9],[-28.15,8.1,11.7,30],[27.85,8.1,12.3,30]]){
    paving(m,x,z,w,d,-1.619,bank,0x958c7b);
    flags(m,x,z,w,d,bank,0xc6bcaa);
  }
  // The south side faces the public street. Narrow the flights along
  // the slope and keep the South Gate approach level at the east end.
  for(const [i,l,r] of [
    [0,-28.2,19.6],[1,-26.2,14.4],[2,-24.9,9.5],[3,-23.5,4.6],
    [4,-22.3,-10.3],[4,-6.3,0],[5,-21,-19.3]
  ]){
    const h=i===0?.914:bank-.163*(i+1);
    paving(m,(l+r)/2,28+.39*(i+.5),r-l,.39,h-.509,h,0xb9b098);
  }
  // The pool cannot be entered from the bank. Its low exclusion volume
  // ends beneath the public passage and both parts of the wooden floor.
  m.rect(-.3,8.1,44,30,1.24);
  paving(m,29.34,-23.24,6.16,.48,.519,.942,0xb1ab93);
  paving(m,14.923,28.546,1.046,.312,.511,.781,0xb9b098);
  paving(m,-34.254,-5.35,.508,17.3,.531,.917,0xb4a891);
  paving(m,34.251,-7.125,.502,9.756,.435,.914,0xb4a891);
  for(const s of sides){
    lawn(m,s*29.92,3.314,5.75,16.1,bank);
    lawn(m,s*23.8,-20.37,14.64,3.85,bank);
    tree(m,s*30.67,4.46,bank,7.2);
    tree(m,s*19.74,-20.6,bank,8.56,true);
    tree(m,s*25.53,-20.17,bank,6.3);
  }
  for(const [x,z,h,v] of [[-15.19,-20.098,7.493,true],[-30.15,-2.85,5.726],
    [30.528,-2.248,6.131],[28.457,-20.616,7.068,true],[15.574,-20.831,7.617]]){
    tree(m,x,z,bank,h,v);
  }
  border(m,29.688,-3.808,3.176,1.517,bank+.07);
  border(m,-21.255,-20.084,5.235,1.49,bank+.07);
  border(m,-29.85,10.15,4.239,1.72,bank+.07);
  for(const s of sides){
    const a=-.3+s*22.15;
    m.box(a,8.1,.426,30,.891,bank+.097,0xd3cabe);
    m.rect(a,8.1,.29,30,bank+.659);
    m.frame(-.3+s*22,8.1,s*PI/2,()=>blocks(m,0,0,30,water-.15,.901));
    m.box(-.3,8.1+s*15.15,44.58,.42,.891,bank+.097,0xd4cbbf);
    m.rect(-.3,8.1+s*15.15,44.58,.255,bank+.659);
    m.frame(-.3,8.1+s*15,s>0?PI:0,()=>blocks(m,0,0,44,water-.15,.9));
  }
  // The water is a static surface at 56.128 m. Its lower value below
  // the hall represents shade rather than a second reflection pass.
  const n=m.near?19:5,rows=m.near?13:4;
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const at=(a,b)=>[-22.3+a*44/n,water,-6.9+b*30/rows];
    const [x,,z]=at(i+.5,j+.5);
    const shade=z<12.54&&x>-2.7&&x<10.47||z<3&&x>-12&&x<.58;
    const c=tint(shade?0x31433e:0x465f55,.948+.092*noise(i+j*17));
    m.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c);
  }
  if(m.near)for(let i=0;i<233;i++){
    const x=-21.5+42.14*noise(i+.123),z=-6.64+29.316*noise(i+2.771);
    const l=.126+.446*noise(i+.38),h=water+.018;
    const dark=x>-3&&x<10.45&&z<13.77;
    m.tri([x-l,h,z],[x,h,z-.023],[x+l,h,z+.024],dark?0x52604d:i%3?0x65786b:0x8d9481);
  }
  pads(m);
}

// The northern building stands on dry land. Both stone flights open
// onto the continuous timber floor. The passage to the pond is 2.6 m
// wide between the outside edges of its rails and spans a 4 m gap.
export function puyong(m) {
  lotusPond(m);
  const y=2.04;
  paving(m,.95,-11.1,13.5,8.4,1.01,y-.26,stone);
  paving(m,.95,-11.1,13.5,8.4,y-.26,y,dark,true);
  m.frame(.95,-11.1,0,()=>{
    frame(m,12.1,7.14,5,3,y,5.97);
    roof(m,15.5,11.4,5.97,2.94,true);
    for(const s of sides)m.frame(0,0,s===1?0:PI,()=>blocks(m,0,4.2,13.5,1.07,1.738));
  });
  for(const s of sides)m.frame(.95+s*6.75,-11.1,-s*PI/2,()=>{
    steps(m,0,0,3.16,1.05,y,6,.442);
    for(const u of sides){
      m.rect(1.593*u,1.245,.096,2.486,y+.053,1.021);
      m.beam([1.611*u,y+.021,0],[1.611*u,1.16,2.628],.126,0xb6aa96);
    }
  });
  paving(m,.499,-4.9,2.6,4,1.68,y,brown,true);
  for(const s of sides)balustrade(m,.499+s*1.247,-4.9,3.951,-s*PI/2,y);
  // The two occupied axes are 10 and 12 m, with no middle posts.
  paving(m,3.75,4.725,12.5,15.25,1.72,y,brown,true);
  paving(m,-7.248,.13,9.496,6.06,1.72,y,brown,true);
  m.frame(3.75,5.25,0,()=>{
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)pier(m,2.5*i,3*j);
    m.frame(0,0,PI/2,()=>{
      frame(m,12,10,4,4,y,6.08,false,true);
      roof(m,20.48,18.32,6.08,3.5,true,'pond');
    });
    if(m.near)for(let i=-2;i<=2;i++)m.box(i*2.5,-.303,.231,14.14,1.521,1.715,0x542e26);
  });
  m.frame(-6.05,.75,0,()=>{
    for(let i=-2;i<2;i++)for(const s of sides)pier(m,i*2.4,s*1.5);
    frame(m,9.6,3,4,1,y,5.89,true,true);
    m.frame(1.2,0,0,()=>plaque(m,0,2.078,4.585,1.783));
  });
  m.frame(-7.81,wingZ,0,()=>roof(m,10.83,2*wingHalf,5.89,1.91,true,'wing'));
  for(const [x,z,len,a] of [
    [3.75,12.259,12.396,0],[9.887,4.695,15.147,-PI/2],[-2.397,7.689,9.226,PI/2],
    [-7.2,3.064,9.516,0],[-11.902,.13,6,PI/2],[-6.329,-2.813,11.274,PI],[5.883,-2.813,8.243,PI]
  ])balustrade(m,x,z,len,a,y);
}

// Songbul. The five-tier pagoda opposite Eungjin Hall stands 4.22 m
// above the little moss bed. Each course has three roof supports and a
// shallow rise towards the four corners, as in AKS E0029348.
function pagoda(m,base) {
  const grey=0x9d926f,ash=0xc5ac80,shadow=0x726f60;
  const layer=(w,b,t,c)=>m.box(0,0,w,w,base+b,base+t,c);
  layer(3.25,-.05,.01,0xc7bdab);
  grass(m,0,0,3.08,3.08,base+.01,base+.03,0x898e6c);
  if(m.near)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(let j=-1;j<=1;j++)m.box(j*1.074,1.596,1.056,.078,base+.01,base+.061,0xc5bca6);
    for(let j=0;j<26;j++){
      const v=1.106+.297*noise(73*i+1.257*j),x=(noise(83*j+i*3.151)-.5)*2.156;
      m.tri([x-.071,base+.046,v],[x+.092,base+.045,v+.059],[x-.054,base+.044,v+.069],
        j%2?0x7b775c:0xb3a988);
    }
  });
  layer(1.94,.03,.13,0xb3aa94);
  layer(1.52,.13,.51,grey);
  layer(1.96,.51,.64,0x8e856e);
  layer(1.67,.64,.72,grey);
  layer(1.22,.72,1.02,ash);
  layer(1.58,1.02,1.15,grey);
  layer(1.26,1.15,1.24,shadow);
  m.rect(0,0,1.95,1.95,base+4.22);
  if(m.near)for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    // Paired carved niches on each face of the two plinths. Small
    // radial petals are cut into the upper row only.
    for(const s of sides)for(const upper of [false,true]){
      const u=upper?.28:.35, z=upper?.634:.785, y=base+(upper?.86:.32);
      const p=(x,h,relief=0)=>[(s+x)*u,y+h,z+relief];
      const profile=[[-.91,-.12],[-.91,.008],[-.73,.035],[-.53,.077],[-.21,.07],[0,.113],[.21,.07],[.53,.077],[.73,.035],[.91,.008],[.91,-.12]];
      for(let j=1;j<profile.length;j++)m.tri(p(0,-.067),p(...profile[j-1]),p(...profile[j]),0x897e64);
      m.tri(p(0,-.067),p(...profile.at(-1)),p(...profile[0]),0x897e64);
      for(let j=1;j<profile.length;j++){
        const [a,b]=profile[j-1],[r,h]=profile[j];
        m.face(p(a,b,.019),p(r,h,.019),p(r*.83,h-.039,.046),p(a*.83,b-.039,.046),shadow);
      }
      if(upper)for(let i=-2;i<=2;i++){
        const a=i*.56;
        m.tri(p(-.19,-.084,.024),p(.19,-.084,.024),p(.69*sin(a),.13*cos(a)-.051,.024),0xc3b694);
      }
    }
  });
  let y=1.24;
  for(let i=0;i<5;i++) {
    const r=.785-i*.082, h=[.407,.305,.252,.212,.224][i], w=r*1.086;
    const c=tint(ash,.87+.14*noise(i+.5));
    layer(w,y,y+h,c);
    if(m.near)for(const a of sides)for(const b of sides)
      m.box(a*(w-.065)/2,b*(w-.065)/2,.118,.118,base+y,base+y+h,0xab9e86);
    y+=h;
    if(m.near)for(let j=0;j<3;j++)layer(w+.128*(j+1),y+.043*j,y+.043*(j+1),j%2?grey:shadow);
    else layer(w+.23,y,y+.129,grey);
    for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
      if(m.near){
        // Worn vertical tooling and iron stains sit below each eave.
        for(let k=0;k<5;k++){
          const v=w*((k+.44)/5-.5),z=w/2+.021;
          const dir=k%2?.025:-.024,top=base+y-.027;
          m.tri([v,top,z],[v+.028,top,z],[v+dir,top-h*(.32+.55*noise(side+3*i+k)),z],
            tint(c,k%2?.867:1.087));
        }
      }
      const n=m.near?6:2;
      // Fan the upper surface inwards to the base of the next shaft.
      const eaves=(a,b)=>[r*a,base+y+.117+b+.081*a**4,r];
      const edge=(a,t,b)=>{
        const [x,h,z]=eaves(a,.066),[u,v,w]=ridge(a);
        return [x+t*(u-x),h+t*(v-h)+b,z+t*(w-z)];
      };
      const ridge=a=>[a*w*.414,base+y+.252,w*.414];
      for(let j=0;j<n;j++){
        const a=2*j/n-1,b=2*(j+1)/n-1;
        m.face(eaves(a,0),eaves(b,0),eaves(b,.066),eaves(a,.066),shadow);
        m.face(eaves(a,.066),eaves(b,.066),ridge(b),ridge(a),tint(grey,.91+.022*j));
        if(m.near){
          m.tri(eaves(a,0),eaves(b,0),[0,base+y+.12,0],0x786d58);
          const s=.07+.106*noise(i+j+side);
          m.face(edge(a,0,.023),edge(b,0,.023),edge(b,s,.023),edge(a,s,.023),0x777564);
          if(r>.56)m.tri(edge(a,.36,.022),edge(b,.32,.022),edge((a+b)/2,.595,.026),
            j%3?0x928976:0xb5a384);
        }
      }
    });
    y+=.252;
  }
  // The extant cap is a small stone bud in the courtyard photographs.
  layer(.43,y,4,grey);
  m.ring(0,0,.155,.155,base+4,.105,.105,base+4.15,ash,8,null);
  m.ring(0,0,.105,.105,base+4.15,.044,.044,base+4.22,grey,8);
}

// Beds along the east steps sit below the stone terrace, as seen from
// the courtyard. Low shrubs stay out of the path between the halls.
function border(m,x,z,w,d,y) {
  m.box(x,z,w,d,y-.09,y+.11,0xbcb69f);
  grass(m,x,z,w-.2,d-.2,y+.11,y+.135,0x6e8051);
  const deep=d>2;
  m.rect(x,z,w+.177,d+.084,y+(deep?1.753:1.334));
  const n=Math.floor(w/1.07);
  for(let i=0;i<n;i++) {
    // In the spring view the shrubs rise toward the main stair.
    const inward=deep&&(x<0?i===n-1:i===0);
    const u=x+w*((i+.5)/n-.5),v=z+.23*sin(3*i);
    const h=y+.452+.354*noise(i*9+x)+(inward?.647:0);
    const c=tint(0x3a6849,.86+.31*noise(12+i*.3));
    if(m.near){
      m.beam([u,y+.11,v],[u,h,v],.094,0x594736);
      for(let k=0;k<3;k++){
        const a=u+.31*cos(2.1*k),b=v+.26*sin(2.1*k),top=h+.037+.13*sin(i+k);
        const q=inward?1.237:1,leaf=tint(c,.84+.282*noise(i+v+k));
        m.ring(a,b,.411*q,.452*q,inward?h-.864:h-.287,.48*q,.463*q,top,leaf,6,null);
        m.ring(a,b,.48*q,.463*q,top,.175,.189,top+.23,tint(leaf,1.18),6);
      }
    } else m.ring(u,v,.65,.53,y+.14,.54,.48,h,c,6);
  }
}

// Eungjin Hall has one projecting bracket row, a broad timber resting
// on the column and a separate, narrower row between adjacent posts.
function gongpo(m,x,z,h,onPost,rear) {
  m.frame(x,z,0,()=>{
    const y=h-.98;
    m.box(0,.094,.426,.331,y+.052,y+.204,0x5a4335);
    if(!m.near)return;
    if(rear){
      m.box(0,.173,.894,.142,y+.246,y+.394,jade);
      m.beam([0,y+.33,.067],[0,y+.551,.806],.181,brown);
      m.box(0,.692,.763,.213,y+.584,y+.714,jade);
      paint(m,0,.813,.627,y+.583,y+.704,lotus);
      return;
    }
    m.box(0,.12,.461,.36,y+.188,y+.263,0x7b6042);
    const cross=(a,b,w)=>{
      m.box(0,a,w,.147,y+b,y+b+.113,jade);
      for(const s of sides){
        m.beam([s*(w/2-.162),y+b+.055,a],[s*(w/2+.076),y+b+.154,a],.094,0x714433);
        m.box(s*(w/2-.116),a,.164,.151,y+b+.126,y+b+.213,0xbc9566);
      }
      paint(m,0,a+.092,w-.03,y+b,y+b+.094,lotus,0x8cb1ab);
    };
    cross(.155,.26,onPost?.914:.824);
    cross(.703,.61,onPost?.795:.687);
    const blade=(b,a,up)=>{
      const v=[[.048,.065],[.452,.071],[a-.142,up],[a,up-.087]];
      for(let i=1;i<v.length;i++){
        const p=(j,s,t)=>[s*.064,y+b+v[j][1]+t,v[j][0]];
        for(const s of sides)m.face(p(i-1,s,.006),p(i,s,.006),p(i,s,.128),p(i-1,s,.128),
          i===1?0x395848:i===2?0x745441:0x976740);
        m.face(p(i,1,0),p(i-1,1,0),p(i-1,-1,0),p(i,-1,0),0x8d6041);
      }
      m.box(0,a-.017,.147,.053,y+b+up-.078,y+b+up+.045,0x6e4130);
    };
    blade(.221,.851,-.021);blade(.444,.907,.208);
    m.box(0,.641,.23,.182,y+.348,y+.624,0x395747);
    m.box(0,.587,.323,.272,y+.497,y+.551,0xa38352);
    m.box(0,.149,.244,.248,y+.496,y+.833,0x694533);
    paint(m,0,.801,.234,y+.385,y+.613,flower,0xb3b778);
  });
}

function entasis(m,x,z,b,t,red) {
  m.rect(x,z,.506,.506,t,b-.085);
  if(!m.near){m.ring(x,z,.226,.226,b,.193,.193,t,red,5);return;}
  m.ring(x,z,.318,.318,b,.301,.301,b+.135,0xb9aa8e,8);
  const bell=b+(t-b)*.366;
  m.ring(x,z,.217,.217,b+.119,.251,.251,bell,red,10,null);
  m.ring(x,z,.251,.251,bell,.177,.177,t,red,10,null);
  m.box(x,z,.414,.385,t-.121,t+.125,0x603b2e);
  m.ring(x,z,.205,.205,t-.242,.207,.207,t-.167,0x537465,9,null);
}

// Alternate stamped floral panels with the finer diamond screens.
// The shallow recess represents the shadows of the open centre bay.
function leafDoor(m,x,z,w,b,t,flowers,paper) {
  const base=flowers?0x213e41:paper?0xe1d0ac:0x3e5a50;
  m.box(x,z,w,.095,b,t,base);
  if(!m.near)return;
  const q=paper?0xaf8e68:flowers?0xa9b8ad:0x9fca9f;
  paint(m,x,z+.078,w-.058,b+.043,t-.042,lattice,q);
  if(paper){
    m.box(x,z+.114,w-.164,.037,b+.443,t-.215,0xe1d4b9);
    for(let j=-1;j<=1;j++)m.box(x+j*w*.227,z+.142,.027,.029,b+.459,t-.226,0x796240);
    for(let j=1;j<=4;j++){
      const u=b+.469+(t-b-.702)*j/5;
      m.box(x,z+.142,w-.186,.029,u,u+.032,0x796240);
    }
  }else{
    const sep=b+.396;
    if(flowers)for(let i=0;i<3;i++){
      const h=(t-sep-.12)/3;
      paint(m,x,z+.106,w-.142,sep+h*i,sep+h*(i+1),blossoms,i%2?0xb19d7d:0xffeecd);
    }
    for(const y of [b+.075,b+.224,sep,t-.11]){
      m.box(x,z+.117,w-.079,.048,y,y+.049,flowers?0x497068:0x865040);
    }
    if(flowers)paint(m,x,z+.137,w-.144,b+.127,b+.21,lotus);
    m.box(x+w*.342,z+.153,.053,.043,b+.707,b+.815,0xbd914b);
  }
  m.box(x-w/2+.022,z+.128,.056,.068,b,t,flowers?0x514133:0x743f31);
}

function hall(m,w,d,W,D,nx,nz,b,eave,rise,board) {
  const main=board===1,west=board===6,north=board===3;
  const bay=W/nx,front=D/2,red=main?0x734137:west?0x72452f:0x893c2b;
  const x=i=>bay*(i-nx/2),z=i=>main?[0,1.7,5,6.7][i]-D*.5:D*(i/nz-.5);
  const brick=west?0xe8dbc2:0xe2d6bd;
  const header=eave-1.136;
  m.box(0,-.31,W,D-.62,b,eave-.875,brick);
  m.box(0,0,W-.043,D-.029,eave-.885,eave+.35,dark);
  m.rect(0,.062,W+.239,D+.369,eave+rise);
  for(const s of sides){
    for(let i=0;i<=nx;i++)entasis(m,x(i),s*front,b,eave-.951,red);
    for(let i=1;i<nz;i++)entasis(m,s*W/2,z(i),b,eave-.951,red);
    m.box(s*W/2,0,.256,D,eave-1.23,eave-.772,brown);
    m.box(s*W/2,0,.243,D,b+.074,b+.196,0x5e3428);
    m.box(s*W/2,front-.319,.148,.716,b,eave-.826,brick);
    m.box(0,s*front,W,.247,b+.026,b+.201,0x724432);
    m.frame(0,s*front,s>0?0:PI,()=>{
      m.box(0,0,W+.628,.396,header-.053,header+.156,0x794937);
      m.box(0,.006,W+.596,.42,header+.151,header+.237,jade);
      if(main){
        for(let i=0;i<2*nx+1;i++)gongpo(m,x(i/2),0,eave,i%2===0,s<0);
        m.beam([-W/2-.783,eave-.211,.727],[W/2+.783,eave-.211,.727],.236,0x354f43,m.near?8:4);
        m.beam([-W/2-.921,eave-.074,.192],[W/2+.921,eave-.074,.192],.281,0x764737,m.near?8:4);
      }
      if(m.near){
        for(let i=0;i<nx;i++){
          paint(m,x(i+.5),.233,bay-.215,header-.05,header+.144,lotus,0xadbe9c);
          if(!west&&s===1&&!main)armsAtBay(m,x(i),eave,north?3:2);
          if(main&&s===1)for(let j=0;j<3;j++){
            const a=x(i+(j+.5)/3);
            paint(m,a,.349,.824,eave-.887,eave-.293,votive[(j+i)%2]);
          }
          if(west&&s<0){
            const v=x(i+.5);
            m.box(v,.02,1.434,.097,b+.535,header-.316,0x503629);
            for(let j=-2;j<=2;j++)m.box(v+j*.247,.09,.173,.071,b+.601,header-.37,0xc3b192);
          }
        }
        if(!main&&!west&&s===1)armsAtBay(m,x(nx),eave,north?3:2);
      }
    });
    if(m.near){
      m.box(s*W/2,0,.278,D+.245,eave-1.527,eave-1.384,0x633d2e);
      for(let j=0;j<nz;j++){
        const v=(z(j)+z(j+1))/2;
        m.box(s*(W/2+.031),v,.154,.123,b+.213,eave-1.431,0x533828);
      }
    }
  }
  for(let i=0;i<nx;i++){
    const u=x(i+.5),end=i===0||i===nx-1,shadow=main&&i===3;
    const y0=b+.207,y1=header-.075;
    if(shadow){
      m.box(u,front-.562,bay-.263,.087,y0,y1,0x1f1b19);
      if(m.near){
        m.box(u,front-.316,bay-.335,.64,y0-.079,y0,0x8c644f);
        m.box(u,front-.311,bay-.335,.624,y1-.026,y1+.038,0x694431);
        for(const s of sides){
          m.box(u+s*(bay*.5-.236),front-.26,.157,.712,y0,y1,0x493531);
          m.box(u+s*(bay*.5-.254),front+.112,.119,.104,y0,y1,0x65816c);
        }
      }
    }else{
      m.box(u,front-.304,bay-.045,.627,y0-.061,y1+.165,brick);
      if(main&&end){
        if(m.near)paint(m,u,front+.062,bay-.356,y0+.044,y1-.026,guardians[i===0?0:1]);
      }else{
        const leaves=west?2:north&&i===1?4:3;
        const width=west?bay*.664:bay-.41;
        m.box(u,front+.04,width+.118,.132,y0,y1,0x4d352b);
        for(let j=0;j<leaves;j++){
          const a=u+width*((j+.5)/leaves-.5);
          leafDoor(m,a,front+.121,width/leaves-.016,y0+.012,y1-.031,north&&(i===1?j===1||j===2:j!==1),west);
        }
      }
    }
    m.box(u,front+.139,bay-.121,.174,y1-.035,y1+.104,brown);
    if(m.near)m.box(u,front+.124,bay-.13,.217,y0-.067,y0+.016,0x784935);
  }
  plaque(m,board,front+(main?.955:.761),eave-(main?1.136:1.29),
    main?2.26:north?2.298:west?1.471:1.627);
  roof(m,w,d,eave,rise,false,main?'hall':'');
}
function armsAtBay(m,x,y,n) {
  m.frame(x,0,0,()=>arms(m,y-1.025,n,true));
}

// The suspended wooden fish is visible from the centre passage.
// The mouth and fins are separate from its fluted, painted body.
function woodenFish(m) {
  const y=3.27,brown=0x775635,green=0x688647,orange=0xb45332;
  const P=(x,v,z=0)=>[x,y+v,z];
  const stations=[[-.907,.013,.149,.129],[-.687,.015,.228,.203],[-.364,.016,.254,.218],
    [.36,.027,.216,.193],[.735,.011,.146,.139],[.938,.029,.091,.074]];
  const point=(i,k)=>{
    const [x,h,r,d]=stations[i],a=k*TAU/12;
    return P(x,h+r*sin(a),d*cos(a));
  };
  for(let i=1;i<stations.length;i++)for(let j=0;j<12;j++){
    const c=j>=7&&j<=10?0xb49a4c:j>2&&j<6?0x787439:green;
    m.face(point(i-1,j),point(i,j),point(i,j+1),point(i-1,j+1),tint(c,.86+.23*noise(j+i)));
  }
  for(const s of sides) {
    for(let i=0;i<8;i++)for(let j=-1;j<=1;j++){
      const u=-.658+.164*i+(j===0?.066:0);
      const r=u>0?.217-.09*u:.217;
      const z=s*(r*(j===0?1:.791)+.029);
      const v=.124*j+.017;
      const row=[[.067,0],[.043,.059],[-.049,.081],[-.104,.035],[-.111,-.032],[-.029,-.082],[.046,-.064]];
      const tip=P(u+.057,v,z+s*.027);
      for(let k=1;k<row.length;k++){
        const a=row[k-1],b=row[k];
        m.tri(tip,P(u+a[0],v+a[1],z),P(u+b[0],v+b[1],z),
          tint(k<=2||k>4?0xc7ae55:0x829246,.81+.253*noise(j+i*k)));
      }
    }
    const tail=P(.7,.015,s*.04);
    for(let i=0;i<5;i++){
      const fin=j=>P(1.169+.206*Math.abs(j-2)/2,.074+(j-2)*.162,s*.029);
      m.tri(tail,fin(i),fin(i+1),i%2?0x7c793a:0x657946);
    }
    m.beam(P(-.827,.091,s*.154),P(-1.24,.124,s*.098),.161,green);
    m.beam(P(-1.27,.093,s*.11),P(-.937,.04,s*.176),.074,orange);
    m.beam(P(-1.276,-.068,s*.111),P(-.839,-.068,s*.146),.066,orange);
    for(let j=0;j<6;j++){
      const a=-1.243+j*.052,t=s*(.115+j*.009);
      m.tri(P(a,.029,t),P(a+.043,.018,t),P(a+.02,-.02,t),0xe6ddbe);
    }
    const side=(radius,depth,c)=>{
      const h=t=>P(-.889+radius*cos(t*PI/4),.118+radius*sin(t*PI/4),s*depth);
      for(let i=0;i<8;i++)m.tri(P(-.889,.118,s*depth),h(i),h(i+1),c);
    };
    side(.094,.217,0xb3722e);side(.069,.234,0xe8c561);side(.037,.258,0x2c2417);
    m.tri(P(-.71,-.051,s*.199),P(-.609,-.169,s*.213),P(-.291,-.255,s*.285),orange);
    m.beam(P(-.872,.131,s*.098),P(-.791,.437,s*.16),.052,0xc8a765);
    m.beam(P(-.842,.297,s*.152),P(-.701,.346,s*.231),.043,0xdabe7a);
    for(const x of [-.428,.489])m.beam(P(x,.115,s*.167),P(x+s*.093,.804,s*.176),.043,0xc6aa68);
  }
  m.box(-1.11,0,.32,.207,y-.044,y+.033,0x402415);
  m.box(-1.066,0,.421,.197,y-.165,y-.095,green);
  m.box(-1.224,0,.124,.2,y+.043,y+.156,orange);
  m.beam(P(-1.194,-.112),P(-.946,-.275),.061,0xce9140);
  for(let i=0;i<5;i++){
    const x=-.558+.225*i;
    m.tri(P(x,.203),P(x+.259,.194),P(x+.132,.286),0xb44e31);
  }
  m.box(0,0,3.188,.387,4.023,4.181,0x723828);
  for(const s of sides)m.box(s*1.543,0,.17,.455,4.051,4.327,0x4e6958);
}

function openPavilion(m) {
  const middle=.378,y=.545,eave=4.357;
  paving(m,0,0,3.292,8.49,-.224,middle-.114,stone);
  paving(m,0,0,3.292,8.49,middle-.114,middle,dark,true);
  for(const s of sides){
    paving(m,s*4.942,0,6.592,8.49,-.262,y-.158,stone);
    paving(m,s*4.942,0,6.592,8.49,y-.158,y,dark,true);
  }
  frame(m,15.74,7.57,5,2,y,eave,false,false,true);
  roof(m,17.6,10,eave,2.596,false,'gate');
  plaque(m,2,4.018,eave-1.266,2.033);
  m.frame(0,0,PI,()=>plaque(m,4,4.118,eave-1.182,2.385));
  for(const s of sides){
    m.frame(0,0,s>0?0:PI,()=>{
      // Stone cheeks flank the lower step and meet the side terraces.
      steps(m,0,4.245,3.17,.04,middle,2,.485);
      for(const j of sides){
        const edge=j*1.717;
        m.rect(edge,4.661,.264,.849,y+.214);
        m.box(edge,4.547,.264,.604,.015,y+.019,0xb6aa97);
        m.box(edge,4.967,.264,.236,.015,y-.104,0xaa9c87);
      }
      balustrade(m,-7.918,0,7.498,PI/2,y,true);
      for(const u of sides){
        balustrade(m,u*4.783,3.811,6.16,0,y,true);
        blocks(m,u*4.94,4.245,6.583,.028,y-.147,true);
      }
    });
    const x=s*1.438,z=-2.984;
    m.box(x,z,.139,1.464,middle,3.064,0x613125);
    m.rect(x,z,.205,1.53,3.073,middle-.119);
    if(m.near)m.frame(x,z,s*PI/2,()=>{
      m.box(0,.038,1.431,.079,middle+.136,2.912,0x442926);
      paint(m,0,.109,1.243,middle+.307,2.687,guardians[s<0?1:0],0xdac2b3);
      for(const u of sides)m.box(u*.661,.121,.109,.086,middle,3.054,0x6a3225);
      for(const h of [.442,.609,2.705,2.884]){
        m.box(0,.112,1.421,.104,h,h+.074,0x80523a);
      }
    });
    if(m.near){
      m.box(.083,s*3.756,3.518,.344,3.139,3.528,0x254e48);
      for(let j=-1;j<=1;j++)paint(m,j*1.113,s*3.756+.19,1.121,3.21,3.478,lotus);
      for(const v of [0,1]){
        const a=3.945+.155*v;
        m.box(s*.589,0,.084,7.485,a,a+.055,0x35626c);
      }
    }
  }
  if(m.near)m.frame(4.385,.571,0,()=>woodenFish(m));
}

function marker(m,x,z,b,ang,colour=0x923c2f) {
  m.frame(x,z,ang,()=>{
    m.box(0,0,.236,.264,b,b+1.154,0xd5cebc);
    m.rect(0,0,.24,.28,b+1.235,b-.088);
    if(!m.near)return;
    m.beam([0,b+1.119,-.132],[0,b+1.119,.132],.229,0xd5cebc,8);
    for(let i=0;i<9;i++){
      const y=b+.145+i*.104;
      m.face([-.036,y,.152],[.033,y+.023,.152],[.037,y+.057,.152],[-.043,y+.041,.152],colour);
      m.face([-.012,y,.158],[.019,y,.158],[.031,y+.085,.158],[-.008,y+.076,.158],colour);
    }
  });
}

// The entrances remain in the surveyed plot. The small signs and the
// path edges are interpreted from the entrance and winter photographs.
function entry(m,b){
  const x=-1.442,z=26.532;
  m.box(x,z,1.881,.161,b+.578,b+1.847,0x9a8d76);
  m.box(x,z,2.28,.389,b+.431,b+.66,0xb2a692);
  m.rect(x,z,2.259,.402,b+1.854);
  marker(m,x+1.457,z,b,.125);
  for(const u of sides)m.box(x+u*.666,z,.184,.236,b,b+.516,0x826f5a);
  if(!m.near)return;
  m.box(x,z+.086,1.79,.049,.747,1.782,0xd2c9b5);
  // Lines indicate the inscription without fabricating a transcription.
  for(let i=0;i<7;i++){
    const y=1.392-i*.076;
    m.box(x,z+.131,1.02+noise(i)*.529,.027,y,y+.033,0x776856);
  }
  m.box(x,z+.131,.985,.027,1.561,1.645,0x4e5143);
}

// The temple's three stone terraces and the split floor of the gate
// are individually walkable. Their steps line up with the open bays.
function dais(m,w,d,b,t,stepsN,width,run) {
  paving(m,0,0,w,d,-.215,t,0x93856d);
  flags(m,0,0,w,d,t,0xd2c2a2);
  steps(m,0,d/2,width,b,t,stepsN,run);
  for(const s of sides){
    m.frame(0,0,s>0?0:PI,()=>blocks(m,0,d/2,w,b,t-.039,true));
    m.frame(0,0,s*PI/2,()=>blocks(m,0,w/2,d,b,t-.039));
    const x=(width/2+.082)*s;
    m.rect(x,d/2+stepsN*run/2,.166,stepsN*run+.083,t+(stepsN===2?.351:.148),b-.1);
    m.beam([x,t+.052,d/2],[x,b+.071,d/2+stepsN*run],.14,0xb8a98d);
  }
}

export function songbul(m) {
  const court=.04;
  paving(m,-3.084,3,44.832,52,-.52,court,0xd4c39f);
  for(const [x,z,w,d] of [[-20,-15.5,8.5,10],[-20,17,8.5,13],[11.2,-17,15.2,9.3],[17.89,2,2.702,23]])
    lawn(m,x,z,w,d,court);
  for(const [x,z,h,narrow] of [
    [-19.1,-16.7,7.3],[-21.9,20.4,6.94],[7.9,-15.94,7.28],[13,-18.3,8.72,true],
    [17.56,-15.51,6.58],[18.7,5.7,7.44,true],[-17.677,18.323,7.732],
    [18.421,-4.782,8.433],[-11.829,24.938,6.271],[-23.272,-19.2,6.03],
    [5.097,-19.476,8.731,true],[-9.927,-21.79,8.766,true],
    [17.785,.734,9.206],[17.315,-9.293,8.894],[18.253,11.952,9.126,true],
    [14.693,-13.467,8.827],[9.582,-19.834,8.855],[-.736,-22.58,8.708]
  ])tree(m,x,z,court,h,narrow);

  m.frame(-5.6,.3,0,()=>pagoda(m,court));
  marker(m,-4.34,.07,court,PI*.814);
  m.frame(9.85,2.5,89.31*DEG,()=>{
    const t=1.183;
    dais(m,27.78,13.14,court,t,7,2.538,.409);
    hall(m,26.43,11.35,22.75,6.7,7,3,t,5.89,2.84,1);
    for(const s of sides)border(m,7.032*s,7.78,10.156,2.36,court);
  });
  m.frame(-5.6,-14.86,0,()=>{
    const t=1.069;
    dais(m,16.26,11.72,court,t,6,3.01,.437);
    hall(m,15.46,10.9,12,6.3,3,2,t,5.29,2.91,3);
    for(const s of sides)border(m,s*3.971,6.531,3.08,1.416,court);
  });
  m.frame(-6.08,15.27,PI+2.71*DEG,()=>openPavilion(m));
  m.frame(-19.51,.22,-88.97*DEG,()=>{
    const t=.4;
    // A low stone plinth runs round the west building. The centre
    // stepping stone extends out beyond this plinth.
    paving(m,0,0,17.578,11.48,-.18,.205,0x998e7d);
    dais(m,16.83,10.75,court,t,2,2.86,.425);
    hall(m,16.35,10.04,13.64,6.64,4,2,t,4.04,2.25,6);
  });
  paving(m,11.36,16.7,9.29,2.6,-.18,1.27,stone);
  m.frame(12.4,22.13,82.21*DEG,()=>{
    const t=1.263;
    dais(m,10.94,12.14,court,t,7,2.656,.398);
    hall(m,10.54,11.3,8.25,7.05,3,3,t,5.46,2.38,5);
  });
  entry(m,court);
}
