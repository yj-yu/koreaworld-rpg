// Chongjin Theatre, local +Z towards the forecourt. The return on the
// east of the plan, projection of the awnings and stage heights are estimates.
import { TAU, TEX, sin, cos, tint, mix } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

const deck=2.56, grey=0xb6b6ad, frost=0xeeeae4, ivory=0xf7f5f0, zinc=0xb8c4c9,
  shade=0x738490, rail=0xc5cdcd, steel=0x586369, chalk=0xe1e2df, night=0x223651,
  celadon=0x71a694, leaf=0x577738, bronze=0xaa7827;
const sides=[-1,1];
const bow=x=>59.86-.0061*x*x;
const line=(m,a,b,r,col)=>m.beam(a,b,r,col,4);

// The front, its wide shadow band and the open screen above it share
// the same bow. Only the canopy has a straight edge.
function band(m,a,b,lo,hi,depth,col,tex=0) {
  const [x,z]=a,[u,v]=b;
  const L=[x,lo,z],R=[u,lo,v],A=[x,hi,z],B=[u,hi,v];
  m.wall(L,R,A,B,col,tex,Math.hypot(x-u,z-v)/1.22,1);
  if(depth && m.near){
    m.face(A,B,[u,hi,v-depth],[x,hi,z-depth],tint(col,1.04));
    m.face([x,lo,z-depth],[u,lo,v-depth],R,L,tint(col,.71));
  }
}

function screen(m) {
  const n=m.near?20:10;
  for(let i=0;i<n;i++){
    const a=-24+48*i/n,b=-24+48*(i+1)/n;
    const p=(x,d)=>[x*(1+d*.01),bow(x)+d];
    const sill=(d,y,t,dep,c,cell)=>band(m,p(a,d),p(b,d),y,t,dep,c,cell);
    sill(.22,12.6,14.56,.54,ivory,TEX.rim);
    if(Math.abs(a+b)>33)sill(.15,6.02,7.78,.32,frost,TEX.rim);
    if(!m.near){
      sill(.25,15.12,16.23,.38,zinc);
      sill(.25,16.68,17.56,.38,chalk);
    }else{
      // Thin blades with a recessed lower pair and open sky between them.
      for(let j=0;j<8;j++){
        const y=14.8+.39*j;
        sill(j<2?-.18:.33,y,y+(j<2?.11:.22),.43,j<2?shade:chalk);
      }
      if(i%2===0 || i===n-1){
        const x=i===n-1?b:a;
        m.box(x,bow(x)-.17,.21,.35,14.48,18.26,zinc);
      }
    }
    // A single strip of metal runs around the tips of the projecting fins.
    sill(3.45,18.28,19.19,.29,frost,TEX.rim);
    sill(.13,18.02,18.45,.3,zinc);
    if(m.near)sill(1.84,18.18,18.45,.22,rail);
    if(m.near || i%2===0){
      const spoke=x=>line(m,point(p(x,-5.1),18.21),point(p(x,3.42),18.54),m.near?.14:.25,rail);
      spoke(a);
      if(m.near)spoke((a+b)/2);
      if(!i)spoke(24);
    }
  }
  for(const s of sides){
    const x=s*23.9;
    m.box(x,52.34,.42,9.3,14.34,18.35,zinc);
    m.box(x*1.016,54.75,.36,11.44,18.24,19.16,chalk);
    m.box(x,56.24,.26,.52,14.45,18.4,zinc);
  }
}

const point=([x,z],h)=>[x,h,z];
function crest(m) {
  // A small brass clef and open loop mounted above the canopy.
  const loop=[[.18,-.57],[.06,-.66],[-.04,-.63],[-.1,-.54],[-.04,-.45],[.02,-.5]];
  const outline=[[.18,-.57],[.21,-.44],[-.14,.37],[-.13,.53],[-.04,.72],[.06,.65],
    [.1,.52],[.08,.37],[-.23,.1],[-.31,-.05],[-.3,-.2],[-.22,-.31],[-.08,-.35],
    [.16,-.3],[.28,-.2],[.27,-.06],[.17,.03],[.04,.04],[-.05,-.03],[-.07,-.13],[0,-.17]];
  for(const pts of [loop,outline])for(let i=1;i<pts.length;i++){
    const p=([u,v])=>[u,13.58+v,60.19];
    line(m,p(pts[i-1]),p(pts[i]),.084,i%3?0xdaa438:bronze);
  }
}

// The lowest band catches dark ground and the neighbouring buildings.
// Separate mullions cross the blue reflections. Sharing the panel edges
// lets burnish average the reflected light across the two curved drums.
function panes(m,path,salt) {
  const n=path.length-1, ys=m.near?[deck,3.8,5.1,6.4,7.7,8.93,10.19,11.42,12.66]:[deck,6.4,12.66];
  const blue=[0x143560,0x15345b,0x24518a,0x284e80,0x255797,0x37679c,0x4e81b3,0x3f69a1];
  for(let i=0;i<n;i++){
    const a=path[i],b=path[i+1];
    for(let k=0;k<ys.length-1;k++){
      const y=ys[k],h=ys[k+1],j=m.near?k:1+4*k;
      const light=.92+.14*sin(i*1.53+salt)+.07*sin(j*1.1+i*4.2);
      const glint=Math.max(0,cos(i*.71+j*.47+salt))**5;
      const col=tint(blue[j],light+.35*glint);
      const at=m.data.length;
      m.face(point(a,y),point(b,y),point(b,h),point(a,h),col);
      if(!m.near || j<2)continue;
      for(let t=at;t<m.data.length;t+=6){
        const edge=m.data[t]===b[0]&&m.data[t+2]===b[1];
        const cool=.5+.5*cos(.45*(i+Number(edge))+salt+2.23*sin(m.data[t+1]*.38));
        if(cool>.68)m.data[t+3]=tint(col,1+1.2*(cool-.68));
      }
    }
  }
}


// The entrance reflects less daylight under the deep canopy than the
// glazing above it. Set the steel frames a few centimetres forward.
function doorPanes(m) {
  for(let i=-4;i<=4;i++){
    const a=i*2.4-1.2,b=a+2.4;
    m.frame(i*2.4,bow(i*2.4),Math.atan2(bow(b)-bow(a),b-a),()=>{
      for(const s of sides) {
        const x=s*.59;
        const c=tint(0x3e6285,.95+.14*cos(i*1.25+s*.62));
        for(const [base,top,factor] of [[deck,4.91,1],[4.91,5.73,1.34]]){
          const at=m.data.length;
          band(m,[x-.59,.168],[x+.59,.168],base,top,0,tint(c,factor));
          for(let k=at;k<m.data.length;k+=6)
            if(m.data[k+1]===top)m.data[k+3]=tint(c,factor*1.48);
        }
      }
    });
  }
}

function glazing(m) {
  const paths=[], n=m.near?40:12;
  const front=Array.from({length:n+1},(_,i)=>{const x=-24+48*i/n;return [x,bow(x)];});
  paths.push(front);
  for(const s of sides) {
    const x=s*27, z=51.8;
    const drum=Array.from({length:m.near?33:13},(_,i)=>{
      const a=TAU*(.25-i/(m.near?32:12));return [x+5*cos(a),z+5*sin(a)];
    });
    m.block(drum.slice(0,-1),15.65);
    paths.push(drum);
    const N=m.near?32:12;
    m.disc(x,z,5.09,12.61,14.47,ivory,N);
    m.disc(x,z,3.39,14.48,16.1,0x467597,N);
    m.disc(x,z,4.39,16.02,16.71,chalk,N);
    if(m.near){
      m.disc(x,z,4.12,15.94,16.08,shade,N);
      for(let j=1;j<=3;j++)m.ring(x,z,3.45,3.45,14.47+j*.34,3.45,3.45,14.54+j*.34,night,N,null);
      for(let j=0;j<20;j++){
        const a=TAU*j/20;
        line(m,[x+3.4*cos(a),14.38,z+3.4*sin(a)],[x+3.4*cos(a),16.08,z+3.4*sin(a)],.055,rail);
        line(m,[x+5.11*cos(a),12.63,z+5.11*sin(a)],[x+5.11*cos(a),14.45,z+5.11*sin(a)],.037,shade);
      }
    }
  }
  m.block([[-24,51],...front,[24,51]],14.56);
  for(const [x,z] of [front[0],front[n]])m.box(x,(z+51)/2,.46,z-51,deck,13.72,night);
  if(m.near)for(const [j,path] of paths.entries()) {
    const shift=([x,z])=>j?[x+(.008*(x-(j===1?-27:27))),z+.008*(z-51.8)]:[x,z+.047];
    for(let i=0;i<path.length;i++){
      const a=shift(path[i]);
      line(m,point(a,deck),point(a,12.66),i%5?.044:.065,i%5?night:steel);
      if(!i)continue;
      const b=shift(path[i-1]);
      for(const y of [3.8,5.1,6.4,7.7,8.93,10.19,11.42]){
        // Fine glazing rebates. A flat strip here leaves the glass reflections intact.
        band(m,b,a,y-.024,y+.024,0,night);
      }
    }
  }
  const start=m.data.length;
  paths.forEach((p,i)=>panes(m,p,i*7));
  doorPanes(m);
  burnish(m,start);
}

function canopy(m) {
  // Set the two pilasters back from the outer corners of the overhang.
  for(const s of sides){
    m.box(s*15.74,60.26,1.32,4.4,deck,6.18,zinc,TEX.rim,.53);
    m.rect(s*15.74,60.26,1.32,4.4,6.18);
  }
  m.box(0,61.33,34.12,7.46,5.96,7.41,ivory,TEX.rim,1.24,3,grey);
  if(!m.near)return;
  crest(m);
  m.box(0,61.47,33.98,7.09,5.88,6.02,0x829098);
  m.box(0,64.99,34.32,.24,7.41,7.52,zinc);
  m.box(0,65.06,34.25,.1,5.94,6.03,rail);
  for(let i=-8;i<=8;i++){
    const x=i*1.94;
    line(m,[x,5.86,60],[x,5.86,64.95],.04,steel);
    for(const z of [61.35,63.88]){
      for(const [y,r,col] of [[5.83,.21,shade],[5.8,.156,0xfff1c5]]){
        const tip=t=>[x+.22+r*cos(t),y,z+r*sin(t)];
        for(let j=0;j<8;j++)m.tri([x+.22,y,z],tip(TAU*j/8),tip(TAU*(j+1)/8),col);
      }
    }
  }
  for(let i=-4;i<=4;i++){
    const a=i*2.4-1.2,b=a+2.4;
    m.frame(i*2.4,bow(i*2.4),Math.atan2(bow(b)-bow(a),b-a),()=>{
      m.box(0,.2,2.37,.07,deck,deck+.14,steel);
      m.box(0,.49,2.36,.69,deck,deck+.04,zinc);
      for(const y of [4.84,5.62])m.box(0,.22,2.4,.09,y,y+.09,ivory);
      for(const x of [-1.17,0,1.17])m.box(x,.215,.064,.09,deck,5.69,rail);
      for(const s of sides){
        const x=s*.15;
        line(m,[x,3.26,.36],[x,3.97,.36],.048,ivory);
        for(const y of [3.3,3.93])line(m,[x,y,.23],[x,y,.38],.049,steel);
        m.box(s*.603,.21,1.08,.06,deck+.15,deck+.34,zinc);
      }
    });
  }
}

function fence(m,a,b,high=.77) {
  const length=Math.hypot(...b.map((x,i)=>x-a[i]));
  const count=Math.ceil(length/1.84);
  const at=(t,h)=>{const p=mix(a,b,t);p[1]+=h;return p;};
  line(m,at(0,high),at(1,high),.09,ivory);
  if(!m.near)return;
  line(m,at(0,.36),at(1,.36),.048,rail);
  for(let i=0;i<=count;i++)line(m,at(i/count,-.1),at(i/count,high),.06,rail);
}

// Two flights with a broad middle landing. The side porch points in
// the opposite direction. Its first tread meets the same graded pavement.
function stairs(m,side) {
  const w=side?5.3:50.4, x=side?-35.34:0, edge=side?16.65:64.4, dir=side?-1:1;
  const pos=t=>edge+dir*t;
  const going=.39, landing=1.52, run=16*going+landing;
  const treads=[];
  for(let i=0;i<16;i++) {
    const z=pos((i+.5)*going+(i>=8?landing:0));
    const y=deck-i*.16;
    treads.push([z,going,y]);
    if(i===7)treads.push([pos(8*going+landing/2),landing,deck/2]);
  }
  if(m.near){
    for(const [z,d,y] of treads){
      m.tread(x,z,w,d,y);
      const b=z+dir*d/2;
      // Share the riser with the adjoining tread and keep a thin pale nosing.
      band(m,[x-w/2,b],[x+w/2,b],y-.16,y,0,grey,TEX.stone);
      band(m,[x-w/2,b+.02*dir],[x+w/2,b+.02*dir],y-.04,y,0,ivory);
      const l=x-w/2,r=x+w/2;
      m.face([l,y,z+d/2],[r,y,z+d/2],[r,y,z-d/2],[l,y,z-d/2],chalk);
    }
  }else{
    m.face([x-w/2,0,pos(run)],[x+w/2,0,pos(run)],[x+w/2,deck,edge],[x-w/2,deck,edge],chalk);
  }
  const sections=[[0,deck,8*going,deck/2],[8*going,deck/2,8*going+landing,deck/2],[8*going+landing,deck/2,run,0]];
  for(const s of sides) {
    const u=x+s*w/2;
    for(const [a,y,b,t] of sections) {
      const A=pos(a),B=pos(b),upper=y+.29,lower=t+.29;
      for(const e of sides){
        const l=u+e*.19;
        m.face([l,-.08,A],[l,-.08,B],[l,lower,B],[l,upper,A],grey);
      }
      m.face([u-.19,upper,A],[u+.19,upper,A],[u+.19,lower,B],[u-.19,lower,B],frost);
      fence(m,[u,upper,A],[u,lower,B],.46);
      if(!side){
        const k=s*12.23;
        m.face([k-1.3,y+.18,A],[k+1.3,y+.18,A],[k+1.3,t+.18,B],[k-1.3,t+.18,B],leaf);
        for(const r of sides){
          const d=k+r*1.3;
          line(m,[d,y+.23,A],[d,t+.23,B],.19,ivory);
          m.face([d,y+.23,A],[d,t+.23,B],[d,t-.05,B],[d,y-.05,A],grey);
        }
      }
    }
    // A low end stop at the foot of each cheek wall.
    m.box(u,pos(run),.38,.26,-.06,.42,chalk);
    m.rect(u,pos(run/2),.36,run+.16,deck+.81);
    if(!side){
      m.box(s*12.23,pos(run),2.82,.22,-.06,.24,chalk);
      m.rect(s*12.23,pos(run/2),2.72,run+.08,deck+.24);
    }
  }
}

function terrace(m) {
  function patio(x,z,w,d) {
    m.tread(x,z,w,d,deck);
    m.box(x,z,w-.15,d-.15,-.88,deck-.35,grey,m.near?TEX.stone:0,1.34,.68);
    m.box(x,z,w,d,deck-.54,deck,chalk,m.near?TEX.panel:0,1.2,1);
    if(m.near){
      const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,y=deck+.02;
      m.wall([a,y,e],[b,y,e],[a,y,c],[b,y,c],frost,TEX.paving,w/1.32,d/1.15);
    }
  }
  patio(0,56.7,67.2,15.4);
  patio(-35.55,32.825,7.42,32.35);
  patio(-36.43,51.8,5.66,5.6);
  stairs(m,false);
  stairs(m,true);
  // Low edges keep pedestrians on the high promenade.
  const barrier=(x,z,u,v)=>{
    fence(m,[x,deck,z],[u,deck,v]);
    m.rect((x+u)/2,(z+v)/2,Math.abs(x-u)+.12,Math.abs(z-v)+.12,deck+.8);
  };
  for(const s of sides)barrier(s*25.2,64.33,s*33.5,64.33);
  barrier(33.5,64.33,33.5,49.14);
  barrier(-33.5,64.33,-33.5,54.51);
  barrier(-33.5,54.51,-39.17,54.51);
  barrier(-39.17,54.51,-39.17,16.73);
  barrier(-39.17,16.73,-37.99,16.73);
  if(m.near){
    for(const s of sides)for(let j=0;j<4;j++){
      const x=s*(26.78+j*1.9);
      m.box(x,64.36,.72,.1,.33,1.3,steel);
      for(let i=0;i<4;i++)band(m,[x-.37,64.45],[x+.37,64.45],.46+i*.2,.51+i*.2,0,shade);
    }
    for(let i=0;i<6;i++){
      const z=19+i*5.95;
      m.box(-39.23,z,.14,1.96,.43,1.33,night);
      m.box(-39.35,z,.3,2.14,.38,.48,ivory);
      for(let j=-1;j<=1;j++)m.box(-39.31,z+j*.47,.07,.06,.44,1.35,zinc);
    }
  }
}

// Shallow roof pitches show on the overhead view. Interrupt the ridge
// for the taller stage tower, a narrow service court and the side lobbies.
function roof(m,x,z,w,d,y,rise) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  for(const s of sides){
    const end=x+s*w/2;
    const p=[end,y,a],q=[end,y,b],r0=[x,y+rise,a],r1=[x,y+rise,b];
    m.face(p,q,r1,r0,s===1?celadon:0x80b39f);
    if(m.near)for(let i=1;i<d/1.85;i++){
      const t=i/Math.ceil(d/1.85);
      line(m,mix(p,q,t),mix(r0,r1,t),.085,0x649586);
    }
  }
  for(const v of [a,b])m.tri([l,y,v],[r,y,v],[x,y+rise,v],chalk);
  if(m.near)line(m,[x,y+rise,a],[x,y+rise,b],.28,0x578173);
}
function hall(m) {
  const wing=(x,z,w,d,h)=>{
    m.rect(x,z,w,d,h);
    m.box(x,z,w,d,-.9,deck,grey,m.near?TEX.stone:0,1.45,.84);
    m.box(x,z,w,d,deck,h,0x88b4ec,TEX.glass,m.near?2.13:4,1.54);
    for(const y of [6.3,h-1.74]){
      if(y>=h)continue;
      m.box(x,z,w+.28,d+.28,y,Math.min(y+1.72,h),frost,m.near?TEX.rim:0,1.4);
    }
  };
  wing(0,5.95,63.67,91.6,14.6);
  wing(-.17,-15.5,71.14,40.42,16);
  wing(0,-45,63.45,23.16,14.65);
  m.box(40.62,12.44,10.18,16.88,-.76,6.88,zinc,TEX.office,2.46,3.14);
  m.rect(40.62,12.44,10.18,16.88,6.88);
  roof(m,40.62,12.44,10.48,17.38,6.88,.94);
  // The side lobby is joined to the main volume over the service door.
  m.box(33.57,12.44,3.8,16.88,-.76,6.88,grey,TEX.panel);
  m.rect(33.57,12.44,3.8,16.88,6.88);
  m.box(0,-31.22,41.9,17.56,13.88,23.77,chalk,TEX.panel,1.8,1.64);
  m.box(0,-31.22,42.41,18.11,23.15,23.83,rail);
  m.rect(0,-31.22,42.41,18.11,24.92,13.88);
  roof(m,0,-31.22,42.48,18.36,23.83,1.09);
  roof(m,0,2.95,49.24,48.88,14.66,3.06);
  roof(m,0,39.08,44.65,22.96,14.66,1.78);
  for(const s of sides){
    const x=s*25.44;
    m.box(x,-56.65,13.02,5.62,-.86,14.58,zinc,TEX.office,2.33,3.42);
    m.rect(x,-56.65,13.02,5.62,14.58);
    roof(m,x,-50.24,13.22,18.91,14.58,1.46);
    m.box(s*32.1,-15.54,9.2,41.06,15.67,16.32,frost);
    // Pale comb of projecting blades around the side elevation.
    for(const [u,v,len,h] of [[35.32,-15.5,40.8,16.93],[31.8,25,38,15.29], [31.8,-45.5,19.8,15.36]]){
      m.box(s*(u+2.58),v,.48,len,h,h+1.02,ivory,TEX.rim,1.29);
      m.box(s*(u-.09),v,.59,len,h-.7,h+.4,rail);
      const n=m.near?Math.ceil(len/1.32):3;
      for(let i=0;i<=n;i++){
        const z=v+(i/n-.5)*len;
        line(m,[s*(u-.32),h+.14,z],[s*(u+2.58),h+.35,z],.16,zinc);
      }
    }
    for(const j of [-1,1]){
      m.box(s*33.7,-15.49+j*20.42,8.75,.32,16.86,17.97,ivory);
      if(!m.near)continue;
      m.box(s*32.16,24.5+j*17,1.08,.47,2.35,15.19,frost,TEX.rim);
      m.box(s*32.7,24.5+j*17,.26,.42,5.67,12.09,steel);
      m.box(s*35.97,-15.57+j*19.5,.62,1.18,-.32,16.56,ivory,TEX.rim);
    }
  }
  m.box(-35.55,20.12,10.94,16.38,6.51,7.67,chalk,TEX.rim,1.3);
  m.rect(-35.55,20.12,10.94,16.38,7.67,6.51);
  for(const z of [18.25,22.48,26.73]){
    m.disc(-38.37,z,.39,deck,6.55,zinc,m.near?12:6);
    m.rect(-38.37,z,.76,.76,6.82);
  }
  if(!m.near)return;
  m.box(-31.92,22.33,.22,8.19,deck,5.98,night,TEX.glass,1.02,2.75);
  for(let i=-4;i<=4;i++)m.box(-32.07,22.33+i,.07,.068,deck,5.86,ivory);
  // Backstage loading doors with hood, vertical runners and picket vents.
  for(let i=-1;i<=1;i++){
    const x=9.85*i;
    m.box(x,-56.91,5.12,.72,-.41,4.92,steel);
    m.box(x,-57.31,4.62,.09,-.44,4.62,rail);
    m.rect(x,-56.94,5.16,.91,4.96);
    for(let j=0;j<17;j++)band(m,[x+2.28,-57.41],[x-2.28,-57.41],.31+j*.248,.36+j*.248,0,shade);
    m.box(x,-57.71,5.7,2.53,4.94,5.26,zinc);
  }
  for(const s of sides){
    for(let i=-3;i<=3;i++){
      const v=-31.22+s*8.88,x=5.34*i;
      m.box(x,v,3.78,.37,20.47,22.52,night);
      for(let k=0;k<6;k++)band(m,[x-1.98,v+.38*s],[x+1.98,v+.38*s],20.49+k*.34,20.61+k*.34,0,zinc);
    }
    for(const v of [13,34]){
      m.box(s*27.6,v,2.15,5.11,14.36,15.44,steel,TEX.panel);
      for(let i=-1;i<=1;i++)m.disc(s*27.6,v+i*1.57,.61,15.44,15.71,shade,10);
    }
  }
}


// The photograph shows a line of clipped shrubs and staked saplings
// below the terrace. The small trees at both ends are an estimate.
function borders(m) {
  function spray(x,y,z,r,h,col,phase,n) {
    const v=i=>{
      const a=phase+TAU*i/n,d=r*(1+.12*sin(a*3+.43));
      return [x+cos(a)*d,y+sin(5*a)*h*.24,z+sin(a)*d];
    };
    const peak=[x+.16*r,y+h,z-.1*r],root=[x,y-.88*h,z];
    for(let i=0;i<n;i++){
      const c=tint(col,1+.116*cos(phase+i*1.35));
      m.tri(v(i+1),v(i),peak,c);
      m.tri(v(i),v(i+1),root,tint(c,.68));
    }
  }
  for(const s of sides) {
    m.box(33*s,66.13,14.8,3.26,-.12,.075,0xc9bda0,0,1,1,0x879654);
    if(!m.near)continue;
    m.box(33*s,67.77,14.98,.13,-.06,.1,grey);
    for(let i=0;i<8;i++){
      const x=(26.2+1.91*i)*s;
      const z=66.76-.3*cos(i),r=.45+.066*sin(i*2);
      spray(x,.34,z,r,.31,0x617b41,i,8);
      spray(x+.14,.4,z+.14,r*.75,.29,0x748847,i+2.4,6);
      spray(x-.25,.32,z+.08,r*.69,.23,0x506736,i+1.6,6);
    }
    for(const u of [28.94,35.76]) {
      const x=u*s,z=65.48;
      const pos=[x,1.31,z];
      line(m,[x,.065,z],[x,2.92,z],.075,0x6a5844);
      for(let j=0;j<3;j++) {
        const a=j*TAU/3+.3;
        line(m,[x+.81*cos(a),.07,z+.81*sin(a)],pos,.045,0xb9a88c);
        for(let k=0;k<2;k++){
          const t=a+k*1.13;
          const p=[x+cos(t)*.46,1.94+.56*k+.24*sin(t+u),z+sin(t)*.46];
          line(m,[x,p[1]-.65,z],p,.046,0x675341);
          spray(...p,.46,.38,k?0x6d8843:0x587840,t+u,7);
        }
      }
      spray(x,2.83,z,.62,.59,0x78934c,x,8);
      m.rect(x,z,.26,.26,2.8);
    }
  }
}

function square(m) {
  const d=m.near;
  const l=-45, r=45, b=112, a=54, h=.025;
  m.face([l,h,b],[r,h,b],[r,h,a],[l,h,a],0xcbb998);
  if(!d)return;
  for(let i=-6;i<=6;i++){
    const x=i*6.66;
    m.face([x-.03,.05,b],[x+.03,.05,b],[x+.03,.05,73],[x-.03,.05,73],0xbcb29f);
  }
  for(let i=0;i<6;i++){
    const z=73.18+i*6.66;
    m.face([l,.05,z+.04],[r,.05,z+.04],[r,.05,z-.04],[l,.05,z-.04],0xbcb29f);
  }
}

// Cull panes and sections of trim buried in the main hall. Keep every
// triangle crossing a wall, including its original specular normals.
// The inset leaves room for the 2 cm packing grid.
function trimInterior(m){
  const a=m.data,split=m.shine*6;
  const inside=i=>Math.abs(a[i])<31.79 && a[i+1]>0 && a[i+1]<14.55 &&
    a[i+2]>-39.8 && a[i+2]<51.7;
  let to=0;
  for(let i=0;i<a.length;i+=18){
    if(i===split)m.shine=to/6;
    if(inside(i)&&inside(i+6)&&inside(i+12))continue;
    if(i!==to)a.copyWithin(to,i,i+18);
    to+=18;
  }
  a.length=to;
}

export function chongjinTheatre(m) {
  square(m);
  hall(m);
  terrace(m);
  borders(m);
  canopy(m);
  screen(m);
  glazing(m);
  trimInterior(m);
}
