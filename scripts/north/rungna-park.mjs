// Rungna Island. The bridge side is +Z. The three road axes pass through
// the bays near local X = -10.47, 0 and 8.56 m. The ramp widths and the
// entire elevation are estimates. Keep all ground contacts in the verges.
import { sin, cos, PI, TAU, tint } from './model-kit.mjs';
import { pair, white, panel } from './sport-kit.mjs';

const sky=0x528baf, shell=0xfff9ee, zinc=0xb1c3ca, shade=0x8ca2ae;
const rainbow=[0x36528a,0x3579b5,0x459d67,0xe0bf47,0xde8134,0xb53c38];

// Interpolate the top and soffit separately so each canopy can taper.
function ribbon(m,a,b,z,d,under,top,c,n,solid=false){
  for(let i=0;i<n;i++){
    const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
    const l=under(x),r=under(u),h=top(x),t=top(u);
    const p=[x,l,z+d/2],q=[u,r,z+d/2],g=[u,t,z+d/2],s=[x,h,z+d/2];
    const v=[x,l,z-d/2],w=[u,r,z-d/2],j=[u,t,z-d/2],k=[x,h,z-d/2];
    m.face(p,q,g,s,c);
    m.face(w,v,k,j,c);
    m.face(s,g,j,k,c);
    m.face(v,w,q,p,tint(c,.73));
    if(!i)m.face(v,p,s,k,c);
    if(i===n-1)m.face(q,w,j,g,c);
    if(solid)m.loft((x+u)/2,z,u-x,d,Math.max(h,t),Math.min(l,r));
  }
}
function sail(m,left,right,crown){
  const x=(left+right)/2,r=(right-left)/2;
  const bow=u=>Math.sqrt(Math.max(0,1-((u-x)/r)**2));
  const lo=u=>3.36+(crown-3.36)*bow(u);
  const hi=u=>lo(u)+.49+.92*bow(u);
  const n=m.near?30:12;
  ribbon(m,left,right,0,5.28,lo,hi,shell,n,true);
  if(!m.near)return;
  for(const s of pair){
    ribbon(m,left,right,s*2.67,.13,lo,u=>lo(u)+.125,zinc,n);
    ribbon(m,left,right,s*2.68,.12,u=>hi(u)-.12,hi,white,n);
  }
  for(let k=2;k<15;k++){
    const u=x-r*cos(k*PI/16);
    m.beam([u,lo(u)-.035,-2.63],[u,lo(u)-.035,2.63],.034,zinc);
  }
}
function outerWing(m,s){
  // A pair of exposed bent ribs support the light roof above the footway.
  const rise=x=>4.62*Math.sqrt(Math.max(0,1-((x-15.55)/5.4)**2));
  const h=x=>rise(Math.abs(x));
  const a=s>0?15.84:-18.92,b=s>0?18.92:-15.84;
  ribbon(m,a,b,0,5.24,h,x=>h(x)+.32,shell,m.near?12:4,true);
  const foot=s>0?-.87:.55;
  for(const z of pair){
    const pt=t=>[s*(15.55+5.4*sin(t)),foot+(4.59-foot)*cos(t),z*2.5];
    for(let j=0,n=m.near?18:6;j<n;j++){
      const p=pt(PI*j/2/n),q=pt(PI*(j+1)/2/n);
      m.beam(p,q,.108,zinc,6);
      if(m.near&&z===1&&j%3===0)m.beam(p,[p[0],p[1],-2.5],.067,shade);
    }
    m.disc(20.95*s,z*2.5,.28,-1.42,foot+.25,shade,8);
    m.rect(20.95*s,z*2.5,.47,.47,foot+.73);
  }
}
function rainbowRibs(m){
  const h=x=>11.89-.0214*x*x;
  for(const s of pair){
    const a=s>0?2.72:-17.26,b=s>0?17.26:-2.72,n=m.near?24:10;
    if(m.near)ribbon(m,a,b,0,2.24,h,x=>h(x)+1.08,shade,n,true);
    for(let j=0;j<rainbow.length;j++){
      const d=j*.18;
      if(!m.near){
        ribbon(m,a,b,0,2.32,x=>h(x)+d,x=>h(x)+d+.18,rainbow[j],n);
        continue;
      }
      for(const v of pair)ribbon(m,a,b,v*1.16,.09,x=>h(x)+d,x=>h(x)+d+.18,rainbow[j],n);
    }
    for(const side of pair){
      for(const x of [5.3,10.4,14.8]){
        const low=x<7?7.23:x<13?8.17:6.9;
        m.beam([x*s,low,.93*side],[x*s,h(x),.93*side],.104,zinc);
      }
      if(m.near){
        m.beam([16.04*s,4.46,2.45*side],[17.14*s,h(17.14),.94*side],.12,zinc);
        m.beam([13.21*s,7.34,1.03*side],[14.77*s,h(14.77),.94*side],.093,zinc);
      }
    }
  }
}
// Seven separate circular signs share one texture cell, with a margin
// around each glyph. Both approaches read the park name left to right.
function badge(m,x,y,k){
  const r=.676,n=20;
  const p=i=>[x+r*sin(i*TAU/n),y+r*cos(i*TAU/n),1.435];
  const u=(k%3+.5)/3,v=1-(Math.floor(k/3)+.5)/3;
  const uv=i=>[u+.151*sin(i*TAU/n),v+.151*cos(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=p(i),b=p(i+1);
    m.tri([x,y,1.435],b,a,white,13,[[u,v],uv(i+1),uv(i)]);
    m.face(a,b,[b[0],b[1],1.254],[a[0],a[1],1.254],sky);
    m.tri([x,y,1.254],[a[0],a[1],1.254],[b[0],b[1],1.254],shade);
  }
  m.beam([x,y-.58,1.34],[x,y-1.48,1.34],.055,shade);
}

function flowerbed(m,x,y,w,z,d,seed){
  m.box(x,z,w,d,-1.33,y,zinc,0,4,4,0x785544);
  m.rect(x,z,w,d,y);
  const n=Math.round(d*1.6);
  for(let i=0;i<n;i++){
    const p=x+.15*sin(seed+i*2.31),v=z+d*((i+.5)/n-.5),r=.135+.05*sin(i*2);
    m.ring(p,v,.23,.38,y,r,.25,y+.29+.048*sin(seed+i),i%2?0x507345:0x486837,5);
    m.disc(p,v+.04,.087,y+.25,y+.36,i%5===1?0xf8c05c:i%3?0xd35844:0xf7d8a4,5);
  }
}
function verge(m,s){
  // The side verge is on the river side at +X. Set each base down into
  // the bank rather than flattening the island to a single height.
  const y=s<0?.59:-.68;
  flowerbed(m,s*16.82,y+.26,1.14,12,16,s*5);
  flowerbed(m,s*16.82,y+.22,1.14,-11,13,s*3);
  m.frame(s*18.035,18.57,0,()=>{
    m.disc(0,0,.25,-1.44,y+.33,zinc,10);
    m.disc(0,0,.083,y+.33,y+6.9,shade,8);
    m.rect(0,0,.37,.37,y+6.9);
    for(const v of pair){
      m.beam([0,y+6.12,0],[v*1.26,y+7.14,0],.061,zinc);
      m.ring(v*1.26,0,.29,.29,y+7.11,.38,.38,y+7.34,shell,10,shell,0,15);
      m.ring(v*1.26,0,.4,.4,y+7.35,.18,.18,y+7.47,shade,10);
    }
  });
}

export function rungnaGate(m){
  const piers=[-16.42,-6.43,5.84,16.42];
  for(const [i,x] of piers.entries()){
    const h=3.63,w=i===1?.78:i===2?.55:.96;
    m.box(x,0,w,5.12,-1.46,h,shell);
    m.rect(x,0,w,5.12,h);
    if(!m.near)continue;
    for(const s of pair){
      m.disc(x,s*2.5,w*.51,-1.49,h+.08,zinc,10);
      m.box(x,s*2.18,w+.09,.98,-1.47,1.09,shade);
    }
  }
  sail(m,piers[0],piers[1],6.92);
  sail(m,piers[1],piers[2],7.83);
  sail(m,piers[2],piers[3],6.92);
  rainbowRibs(m);
  for(const s of pair)outerWing(m,s);
  // Keep both faces of each blue lane sign above the vehicle envelope.
  for(let i=0;i<3;i++){
    const x=(piers[i+1]+piers[i])/2,w=piers[i+1]-piers[i]-.32;
    m.box(x,0,w,.29,5.28,6.47,sky);
    m.loft(x,0,w,.29,6.47,5.28);
    if(!m.near)continue;
    for(const side of pair){
      m.frame(x,0,side<0?PI:0,()=>{
        const u=(w-.16)/2,v=1-((side<0?2-i:i)+.5)/3;
        m.face([-u,5.31,.16],[u,5.31,.16],[u,6.43,.16],[-u,6.43,.16],white,14,
          [[0,v-.157],[1,v-.157],[1,v+.157],[0,v+.157]]);
      });
      m.beam([x+w*.27*side,6.38,0],[x+w*.27*side,7.44,0],.056,shade);
    }
  }
  if(!m.near)return;
  for(const s of pair){
    m.frame(0,0,s===1?0:PI,()=>{
      for(let i=0;i<7;i++){
        const x=(i-3)*1.37;
        badge(m,x,10.14-.0705*x*x,i);
      }
      for(const side of pair){
        const x=side*8.53,y=9.53;
        // Two leaping dolphins in the gap between the roofs and rainbow.
        const edge=[[-2.26,-.38],[-1.82,.04],[-.91,.5],[-.25,.59],[.05,.98],
          [.21,.62],[1.03,.41],[1.77,-.32],[2.15,-.11],[1.99,-.57],
          [2.21,-.97],[1.55,-.74],[.71,-.04],[.03,.18],[-.6,-.45],[-.51,.17],[-1.77,-.23]];
        const at=([u,v])=>[x+side*u,y+v,1.289];
        for(let i=0;i<edge.length;i++)m.beam(at(edge[i]),at(edge[(i+1)%edge.length]),.072,sky,5);
      }
    });
    verge(m,s);
  }
}

// The footprint and its western service bay follow w231343451.
// +Z is the drive. The profile, entrance levels, unseen elevations
// and interior are reconstructions, not a survey of the building.
const ivory=0xf8f7ed,foam=0xdae6ed,deep=0x235a85,sea=0x4c96b7;
const pier=0x8aa0a7,slate=0x415a68,cream=0xf3e8ce;
const floor=1.35;
const crest=z=>24.45-12.8*((z-14)/61)**2;
const curl=z=>2.35+(z<6?9.14:13.1)*((z-6)/49)**2+1.16*cos((z+27)*PI/33)
  -Math.max(0,-z-30)**2*.028+Math.max(0,z-38)**2*.067;
const bow=z=>z<40?0:(48-z)*.81;
const width=z=>31.9+.69*(1-z/48);

function mantle(m){
  // A bright membrane stretches over the glass band. The eaves curl
  // down towards the centre before lifting over the secondary arch.
  const n=m.near?48:24;
  for(let j=0;j<n;j++){
    const a=-48+96*j/n,b=-48+96*(j+1)/n;
    const ya=crest(a),yb=crest(b),xa=width(a),xb=width(b);
    const u=ya-.58-bow(a),v=yb-.58-bow(b);
    m.face([-xa,ya,a],[-xb,yb,b],[xb,yb,b],[xa,ya,a],ivory);
    m.face([-xa,u,a],[xa,u,a],[xb,v,b],[-xb,v,b],a>=40?cream:shade);
    if(m.near && a>=40){
      m.beam([-xa,u-.068,a],[xa,u-.068,a],.074,pier);
      for(let i=-5;i<=5;i++){
        const x=i*5.52+2.38;
        m.beam([x,u-.062,a],[x,v-.062,b],.065,zinc);
      }
    }
    if(!j||j===n-1){
      const front=j===n-1,r=front?xb:-xa,y=front?yb:ya,z=front?b:a;
      m.face([-r,front?v:u,z],[r,front?v:u,z],[r,y,z],[-r,y,z],shell);
    }
    // Keep consecutive landings a few centimetres over one another.
    // Rounding the rotated footprint must not open a slit at a seam.
    if(m.near){
      const parts=Math.max(1,Math.ceil(Math.abs(ya-yb)/.167));
      for(let k=0;k<parts;k++){
        const f=(k+.5)/parts,z=a+(b-a)*f;
        m.loft(0,z,width(z)*2,(b-a)/parts+.052,ya+(yb-ya)*f,Math.min(u,v));
      }
    }
    for(const s of pair){
      const point=(z,y,d=0)=>[s*(width(z)+d),y,z];
      const low=z=>point(z,curl(z));
      const high=z=>point(z,crest(z));
      const limb=(i,j,k,l,c,t)=>s>0?m.face(i,j,k,l,c,t):m.face(j,i,l,k,c,t);
      limb(low(b),low(a),high(a),high(b),ivory);
      // Blue markings taper independently of the white lower rim.
      for(const [l,r,w,o,c] of [[2,38,4.3,.78,deep],[-44,-20,1.09,.75,sea],[-46,-22,1.3,2.44,deep]]){
        const d=Math.max(a,l),e=Math.min(b,r);
        if(e-d<=0)continue;
        const arc=z=>curl(z)+o+(l>0?5.62*((z-l)/(r-l))**2:0);
        const q=z=>arc(z)+.17+w*(l>0?(z-l)/(r-l):(r-z)/(r-l));
        limb(point(e,arc(e),.065),point(d,arc(d),.065),
          point(d,Math.min(q(d),crest(d)-.08),.065),point(e,Math.min(q(e),crest(e)-.08),.065),c);
      }
      if(m.near){
        limb(low(b),low(a),point(a,curl(a)+.216,.025),point(b,curl(b)+.216,.025),foam);
        m.beam(point(a,ya-.076),point(b,yb-.076),.094,sea);
      }
      if(a>=40){
        limb(low(a),low(b),point(b,v,-.5),point(a,u,-.5),cream);
        continue;
      }
      const d=Math.min(40,b);
      // Darker curtain wall is recessed from the edge.
      const p=(z,y)=>point(z,y,-.85);
      limb(p(d,-1.34),p(a,-1.34),p(a,curl(a)+.21),p(d,curl(d)+.21),white,1);
      limb(low(d),low(a),p(a,curl(a)),p(d,curl(d)),shade);
      m.rect(s*(width((a+d)/2)-.76),(a+d)/2,1.41,d-a,Math.max(ya,yb));
    }
  }
}

function inscription(m){
  for(const s of pair){
    const label=(z,y)=>[s*(width(z)+.138),y,z];
    const a=9.5,b=-10.5;
    const d=s>0?a:b,u=s>0?b:a;
    m.face(label(d,13.1),label(u,13.1),label(u,17.19),label(d,17.19),white,2);
  }
}

function hood(m,r,z,l,h,d){
  const b=x=>l+h*Math.sqrt(Math.max(0,1-(x/r)**2));
  const a=x=>b(x)+.87;
  const n=m.near?24:12;
  ribbon(m,-r,r,z,d,b,a,foam,n,true);
  if(!m.near)return;
  ribbon(m,-r,r,z,.1+d,x=>a(x)-.17,a,sea,n);
  ribbon(m,-r,r,z,.12+d,x=>b(x)+.07,x=>b(x)+.16,ivory,n);
  for(let i=1;i<12;i++){
    const x=r*cos(i*PI/12);
    m.beam([x,b(x)+.04,z-d/2],[x,b(x)+.04,z+d/2],.058,slate);
  }
}
function portal(m){
  const door=3.4,jamb=5.96;
  for(const s of pair){
    // Shallow tilt away from the forecourt. Leave the middle bay open.
    const glass=(x,y)=>[s*x,y,40.4-(y-floor)*.12];
    const n=m.near?9:3;
    for(let i=0;i<n;i++){
      const a=door+(30.91-door)*i/n,b=door+(30.91-door)*(i+1)/n;
      m.face(glass(a,floor),glass(b,floor),glass(b,21.6),glass(a,21.6),white,1);
      if(m.near)m.beam(glass(a,floor),glass(a,21.6),.112,slate);
    }
    m.rect(s*17.2,39.29,27.57,2.22,21.6);
    if(m.near){
      for(const y of [jamb,10.2,14.43,18.62]){
        m.beam(glass(door,y),glass(30.91,y),.185,slate);
      }
      m.box(s*3.54,40.05,.39,1.55,floor,6.13,foam);
      m.box(s*3.24,40.03,.22,1.52,floor,5.81,deep);
      m.rect(s*3.355,40.05,.49,1.6,6.13);
    }
  }
  m.face([-door,jamb,39.85],[door,jamb,39.85],[door,21.6,38],[-door,21.6,38],white,1);
  m.box(0,39.97,7.2,1.42,5.72,6.17,sea);
  m.loft(0,39.5,6.81,2.47,21.6,5.72);
  hood(m,9.85,44.13,1.13,5.98,7.74);
  if(!m.near)return;
  panel(m,0,40.72,6.97,5.594,6.178,white,3);
  for(let i=-5;i<=5;i++){
    const x=i*5.52,z=44.92,y=crest(44)+(crest(46)-crest(44))*.46-.58-bow(z);
    // Recessed porch downlights. A narrow luminous disk below each socket.
    m.disc(x,z,.63,y-.46,y+.42,zinc,12);
    panelLight(m,x,z,y-.5,.496);
  }
  for(let i=1;i<7;i++){
    // The letters sit on the curved, illuminated outer band.
    const x=(i-3.5)*1.08;
    const y=1.13+5.98*Math.sqrt(1-(x/9.85)**2)+.45;
    const u=(i-1)/6;
    m.face([x-.45,y-.35,48.1],[x+.45,y-.35,48.1],
      [x+.45,y+.35,48.1],[x-.45,y+.35,48.1],white,4,
      [[u,0],[u+1/6,0],[u+1/6,1],[u,1]]);
  }
}
function panelLight(m,x,z,y,r){
  const p=i=>[x+r*cos(i*PI/6),y,z+r*sin(i*PI/6)];
  for(let j=0;j<12;j++)m.tri([x,y,z],p(j),p(j+1),white,15);
}
function lawn(m){
  // The floodlit berms return around the outer corners of the stair.
  for(const s of pair){
    const loops=[[7,40,31.2,41.1,1.66],[7,51.4,32,42.34,1.87],
      [9.45,53.83,35.8,44.9,1.25],[12.4,56.24,39,45.17,-1.12]];
    // Each cross section has an inner edge and a longer, curved outer edge.
    m.turf(()=>{
      for(let i=0;i<loops.length-1;i++){
        const a=loops[i],b=loops[i+1];
        const p=([x,z,t,v,h],f)=>[s*(x+(t-x)*f),h,z+(v-z)*f+1.38*sin(f*PI)];
        const n=m.near?14:4;
        for(const f of [0,1]){
          const v=p(a,f),u=p(b,f);
          m.face(v,u,level(u,-1.61),level(v,-1.61),0x628347);
        }
        for(let k=0;k<n;k++){
          m.face(p(a,k/n),p(b,k/n),p(b,(k+1)/n),p(a,(k+1)/n),i===0?0x7c9a46:0x688743);
          m.block([p(a,k/n),p(b,k/n),p(b,(k+1)/n),p(a,(k+1)/n)].map(([x,,z])=>[x,z]),Math.max(a[4],b[4]));
        }
      }
    });
    if(!m.near)continue;
    // A low kerb follows the return from the steps to the highway.
    for(let i=0;i<6;i++){
      const f=(i+.5)/6,x=s*(9.45+26.35*f),z=53.83-8.93*f+1.38*sin(f*PI);
      m.disc(x,z,.17,.61,1.53,slate,8);
      m.ring(x,z,.171,.171,1.53,.16,.16,1.71,white,8,slate,0,15);
    }
  }
}
function approach(m){
  m.box(0,-4.22,62.3,88.94,-1.2,floor,foam);
  m.tread(0,-4.22,62.3,88.94,floor);
  m.box(0,46.23,14,12.74,-1.2,floor,foam);
  m.tread(0,46.23,14,12.74,floor);
  const n=m.near?12:3;
  for(let i=0;i<n;i++){
    const d=5.76/n,z=58.36-(i+.5)*d,y=floor-1.896*(1-(i+1)/n);
    m.box(0,z,14,d,-1.43,y,i%2?foam:ivory);
    m.tread(0,z,14,d,y);
  }
  if(m.near)for(const s of pair){
    for(let i=0;i<=4;i++){
      const z=58.12-1.32*i,h=floor-.158*(11-i*2.75),x=6.81*s;
      m.disc(x,z,.066,h-.2,h+1.02,slate,6);
      m.rect(x,z,.15,.15,h+1.02);
    }
    for(const y of [.48,1.016]){
      m.beam([6.81*s,floor+y-1.738,58.12],[6.81*s,floor+y,52.84],.083,zinc,6);
    }
  }
  lawn(m);
}

// The 1,460 places reported in 2012 are split evenly around the sunken
// blue entrance. Row spacing, bank sizes and steps are estimated.
// A straight live passage is kept through the curved rear gallery.
const poolAxis=-11.7;
const fan=(a,r,y)=>[r*sin(a),y,poolAxis+r*cos(a)];
const foot=pts=>pts.map(([x,,z])=>[x,z]);
const level=(p,y)=>[p[0],y,p[2]];
const first=22.1,depth=.75,back=first+20*depth;
const rise=.3,topRow=floor+20*rise;
function row(m,fan,a,b,r,d,y,c,walk,last){
  const l=t=>a||Math.asin(2.69/t);
  const p=fan(l(r),r,y),q=fan(b,r,y),u=fan(b,r+d,y),v=fan(l(r+d),r+d,y);
  const pts=[v,u,q,p];
  m.face(...pts,c);
  m.face(q,p,level(p,y-.3),level(q,y-.3),tint(c,.81));
  if(walk)m.incline(foot(pts),y,y);
  else m.block(foot(pts),y+.72);
  if(last)m.face(v,u,level(u,floor),level(v,floor),shade);
  if(!a){
    m.face(p,v,level(v,floor),level(p,floor),ivory);
  }
}
function places(m,fan,a,b,r,y,n){
  // Three small arcs follow the pool. Place every separate seat pan
  // and upright on its own chord so the last row stays above the slab.
  const span=(b-(a||Math.asin(2.69/(r+.35))))/n;
  for(let i=0;i<n;i++){
    const t=b-span*(i+.5),u=t-.398*span,v=t+.398*span;
    const c=i%4===0?0xca432e:0xc63b2c;
    const p=fan(u,r+.16,y+.31),q=fan(v,r+.16,y+.31);
    const h=fan(u,r+.598,y+.27),j=fan(v,r+.598,y+.27);
    m.face(h,j,q,p,c);
    m.face(h,j,fan(v,r+.638,y+.777),fan(u,r+.638,y+.777),tint(c,.91));
    m.face(p,q,level(q,y-.035),level(p,y-.035),tint(c,.71));
  }
}
function stand(m,s){
  const side=(a,r,y)=>fan(a*s,r,y);
  for(let j=0;j<20;j++){
    const r=first+depth*j,y=floor+(j+1)*rise,count=27+j;
    const bands=[[0,.446,Math.ceil(count/2)],[.508,.832,Math.floor(count/2)]];
    for(const [a,b,num] of bands){
      const u=a||Math.asin(2.69/(r+.35));
      // Chords are short enough to keep the last row clear of the steps.
      for(let k=0;k<4;k++){
        row(m,side,!a&&!k?0:u+(b-u)*k/4,u+(b-u)*(k+1)/4,r,depth,y,cream,false,j===19);
      }
      places(m,side,a,b,r,y,num);
    }
    for(const u of [.446,.832])for(let k=0;k<2;k++){
      const h=y-(1-k)*rise/2;
      row(m,side,u,u+.062,r+k*depth/2,depth/2,h,k?0xe1d3b7:cream,true,j===19&&k===1);
    }
  }
  // Walls on both sides of the level tunnel rise above the red seats.
  const z=poolAxis+Math.sqrt(first**2-2.69**2),length=back-first+.16;
  const rail=(t,h)=>[s*2.49,floor+rise*20*t+h,z+length*t];
  for(let i=0;i<20;i++){
    const a=i/20,b=(i+1)/20;
    const l=rail(a,1.036),u=rail(b,1.036);
    const along=(p,d)=>[p[0]+d,p[1],p[2]];
    const p=along(l,-.218),q=along(l,.218),v=along(u,-.218),w=along(u,.218);
    m.face(v,w,q,p,cream);
    m.face(v,p,level(p,floor),level(v,floor),ivory);
    m.face(q,w,level(w,floor),level(q,floor),ivory);
    if(!i)m.face(p,q,level(q,floor),level(p,floor),foam);
    m.rect(s*2.49,(l[2]+u[2])/2,.441,u[2]-l[2],u[1]+.268);
    m.beam(l,u,.082,zinc);
    if(i%2===0)m.disc(l[0],l[2],.045,l[1]-.055,l[1]+.318,slate,6);
  }
  m.beam(rail(0,1.344),rail(1,1.344),.086,slate);
}

function balcony(m,s){
  // The top walk is independent of the curtain wall. It can be
  // reached from either radial staircase without crossing the stalls.
  const angles=[Math.asin(2.7/back),.16,.25,.35,.446,.508,.618,.725,.832,.894];
  for(let i=1;i<angles.length;i++){
    const a=angles[i-1]*s,b=angles[i]*s,y=topRow;
    const p=fan(a,back,y),q=fan(b,back,y),u=fan(b,39.21,y),v=fan(a,39.21,y);
    m.face(v,u,q,p,cream);
    m.incline(foot([v,u,q,p]),y,y);
    m.face(u,v,level(v,floor),level(u,floor),pier);
    if(i===1||i===angles.length-1){
      const [l,r]=i===1?[p,v]:[u,q];
      m.face(l,r,level(r,floor),level(l,floor),shade);
    }
    // Panoramic seascape behind the back row.
    const h=17.88;
    const t=fan(a,39.46,h),w=fan(b,39.46,h);
    m.face(v,u,w,t,white,5);
    m.face(t,w,level(w,20.82),level(t,20.82),deep);
    const [l,r]=[fan(a,39.6,y),fan(b,39.6,y)];
    m.block(foot([v,u,r,l]),20.83);
  }
}
function aisle(m){
  // Fill the two banks, then bridge the tunnel without raising the
  // ground-level visitor to the height of the upper seats.
  for(const s of pair){
    stand(m,s);
    balcony(m,s);
    m.box(s*16.4,29.07,28.25,.59,floor,21.64,foam);
    m.rect(s*16.4,29.07,28.25,.59,21.64);
    m.box(2.36*s,27.06,.23,3.95,floor,topRow-.02,cream);
    m.rect(2.36*s,27.06,.23,3.95,topRow-.02);
  }
  m.box(0,26.47,5.9,2.42,topRow-.56,topRow,cream);
  m.loft(0,26.47,5.9,2.42,topRow,topRow-.56);
  m.box(0,28.16,6.31,1.72,5.51,21.66,ivory);
  m.loft(0,28.16,6.31,1.72,21.66,5.51);
  m.box(0,25.46,4.93,.29,topRow,topRow+1.05,ivory);
  m.loft(0,25.46,4.93,.29,topRow+1.05,topRow);
  // Overhead strip and small location map, set into the upper gallery.
  m.box(0,27.08,4.91,.49,8.87,11.54,slate);
  m.frame(0,26.77,PI,()=>{
    panel(m,0,.01,4.71,8.98,11.41,white,10);
    for(const x of [-1.65,1.65])m.box(x,-.42,.085,.79,11.52,12.03,pier);
    panel(m,0,-.46,6.26,11.69,18.2,white,5);
  });
  m.box(0,28.21,4.48,2.41,5.11,5.64,deep);
  m.loft(0,28.21,4.48,2.41,5.64,5.11);
  panel(m,0,29.48,4.21,5.13,5.614,white,3);
  m.frame(0,27,PI,()=>panel(m,0,.09,4.23,5.16,5.598,white,7));
  for(let i=0;i<9;i++){
    m.box(0,11.38+2*i,4.44,.18,floor+.038,floor+.058,0x59a9cf);
  }
}

// The broad curved tank, front rail and blue walk meet the stage at
// the back. Only the auditorium is modelled, not the service tanks.
const water=2.24;
function lagoon(m){
  m.face([-30.68,floor+.027,28.8],[30.68,floor+.027,28.8],
    [30.68,floor+.027,-30],[-30.68,floor+.027,-30],0x5ca9c6);
  const n=64;
  const rim=(a,y,t=0)=>[(18.55+t)*sin(a),y,poolAxis+(a>PI/2||a< -PI/2?10.91+t:17.31+t)*cos(a)];
  const uv=a=>[.5+.49*sin(a),.5-.49*cos(a)];
  const hub=[0,water,poolAxis];
  for(let i=0;i<n;i++){
    const a=-PI+i*TAU/n,b=a+TAU/n;
    const p=rim(a,water),q=rim(b,water);
    m.tri(hub,p,q,white,8,[[.5,.5],uv(a),uv(b)]);
    const top=water+.155;
    const l=rim(a,top,.28),r=rim(b,top,.28);
    m.face(l,r,q,p,0xbbe3ee);
    m.face(r,l,level(l,floor),level(r,floor),0x368cb9);
    // Split the circular collider into sectors for the same outer edge
    // as the rail. A single convex hull would cover the side steps.
    const t=rim(a,top,.54),u=rim(b,top,.54);
    m.block(foot([hub,t,u]),water+1.05);
    if(Math.abs((a+b)/2)<1.713){
      const v=rim(a,water+.36,.54),w=rim(b,water+.36,.54);
      m.beam(v,w,.092,slate,6);
      m.beam(rim(a,1.91,.54),rim(b,1.91,.54),.038,pier);
      m.beam(level(v,floor),v,.051,zinc);
      if(i%3===0)m.disc(v[0],v[2],.093,floor,1.67,ivory,6);
    }
  }
  m.box(0,-25.08,39.34,9.86,floor,water+.14,0x91cfdb);
  m.rect(0,-25.08,39.34,9.86,water+.32);
  for(const s of pair){
    m.box(s*21.85,-19.61,6.96,19.67,floor,water+.08,sea);
    m.rect(s*21.85,-19.61,6.96,19.67,water+.09);
    for(let j=0;j<6;j++){
      const z=-9.56+j*.39,h=water+.08-(j+1)*.15;
      m.box(s*21.82,z,5.99,.43,floor,h,foam);
      m.tread(s*21.82,z,5.99,.43,h);
    }
    for(let j=0;j<2;j++){
      const x=s*(10.84+j*4.97);
      m.ring(x,-21.13,.72,.72,water+.14,.48,.48,water+.61,white,12);
      m.ring(x,-21.13,.56,.56,water+.61,.56,.56,water+.77,deep,12);
      m.ring(x,-21.13,.56,.56,water+.77,.36,.36,water+1.01,0xdf503b,12);
      m.rect(x,-21.13,1.36,1.36,water+1.01);
    }
  }
}
function cliff(m,x,z,y,h,k){
  const at=(j,v,t)=>{
    const a=j*PI/4,r=(.67+.22*cos(j*5.3+k))*(.74+h*.33)*v;
    return [x+r*cos(a)+h*.07*t,y+h*t,z+r*sin(a)];
  };
  const c=[0x7f7462,0xa5977c,0xb3a485,0x978971,0x967a55,0x797963];
  for(let i=0;i<8;i++){
    const a=at(i,1,.0),b=at((i+1)%8,1,.0),u=at((i+1)%8,.79,.68),v=at(i,.79,.68);
    const p=at(i,.39,1),q=at((i+1)%8,.39,1);
    m.face(a,b,u,v,c[(i+k)%6]);
    m.face(u,v,p,q,c[(i+k+1)%6]);
    m.tri([x,y+h,z],q,p,k%2===1?0x628048:0x94876e);
  }
  m.rect(x,z,h*.48+1.23,h*.48+1.23,y+h);
}
function proscenium(m){
  // Three suspended screens in front of a single panoramic mural.
  panel(m,0,-29.89,57.4,floor+.14,16.85,white,6);
  for(const [i,x] of [-9.73,0,9.73].entries()){
    const top=i===1?14.42:13.45;
    m.box(x,-27.92,9.58,.47,7.81,top,slate);
    m.loft(x,-27.92,9.58,.47,top,7.81);
    panel(m,x,-27.64,9.26,7.96,top-.14,white,9+i);
    for(const s of pair){
      const v=x+s*3.61;
      m.beam([v,top,-27.91],[v,17.76,-27.91],.12,slate);
    }
  }
  for(const s of pair){
    // Projecting control booths above the two side doors.
    const x=s*26.05;
    m.box(x,-20.45,7.69,7.01,floor,16.24,cream);
    m.rect(x,-20.45,7.69,7.01,16.24);
    m.box(x,-16.81,4.64,.36,floor,5.56,0x95835f);
    for(const d of pair){
      m.box(x+d*1.13,-16.58,2.18,.11,1.49,5.31,0xb19b76);
      m.box(x+d*.227,-16.48,.067,.11,2.2,2.75,foam);
    }
    m.box(x,-14.77,8.11,4.95,7.01,7.92,cream);
    m.loft(x,-14.77,8.11,4.95,7.92,7.01);
    m.box(x,-15.4,7.8,5.01,7.88,12.69,slate);
    m.loft(x,-15.4,7.8,5.01,12.69,7.88);
    panel(m,x,-12.81,7.6,8.07,12.43,white,1);
    for(let j=-3;j<=3;j++)m.box(x+j*1.26,-12.71,.093,.17,7.88,12.62,pier);
    for(const [j,[u,v,h]] of [[23,-25,5.2],[21.4,-23.75,3.7],[18.9,-25.3,2.91],
      [18,-26.22,4.21],[16.04,-25.63,1.86],[14.78,-26.24,1.51],
      [21.33,-19.34,3.17],[20.49,-18.19,1.57],[19.8,-19.12,1.86]].entries()){
      cliff(m,s*u,v,water-.39,h,j);
    }
  }
}

// Exposed trusses follow the crown. Leave the sightseeing roof free
// of poles and put the low floodlights above the gallery sightline.
function rig(m){
  const trusses=[];
  for(let i=0;i<10;i++){
    const z=-26.24+i*6.18,h=crest(z)-1.01;
    trusses.push([z,h]);
    const beam=(x,y)=>[x,h+y,z];
    for(const d of [0,-1.52]){
      m.beam(beam(-30.6,d),beam(30.6,d),.184,zinc);
    }
    for(let j=-10;j<10;j++){
      const y=j%2?-1.53:0;
      m.beam(beam(j*3.06,y),beam((j+1)*3.06,-1.53-y),.079,foam);
    }
    for(const s of pair){
      const x=30.32*s;
      m.beam([x,floor,z],beam(x,0),.264,pier);
      m.beam(beam(x,-4.67),beam(x-3.69*s,-1.53),.165,zinc);
    }
    if(i===0)continue;
    const [prev,top]=trusses[i-1];
    for(let j=-4;j<=4;j++){
      const x=j*6.12;
      m.beam([x,top,prev],beam(x,0),.14,pier);
      m.beam([x,top-1.58,prev],beam(x,-1.58),.092,zinc);
      if(i%2===0||j%2===0){
        m.beam([x,top,prev],beam(x,-1.51),.086,zinc);
      }
      if(i%2||j%2)continue;
      m.beam(beam(x,-1.46),beam(x,-2.04),.148,slate);
      m.box(x,z,1.68,.84,h-2.38,h-2.03,pier);
      m.face([x-.76,h-2.42,z-.35],[x+.76,h-2.42,z-.35],
        [x+.76,h-2.42,z+.35],[x-.76,h-2.42,z+.35],white,15);
    }
  }
  for(const s of pair){
    for(let i=0;i<5;i++){
      const z=-13.72+i*8.5,x=30.52*s;
      const p=[x,floor,z],q=[x,floor,z+8.5];
      m.face(p,q,level(q,18.17),level(p,18.17),white,5);
      m.face(level(p,18.17),level(q,18.17),level(q,crest(z+8.5)-.59),level(p,crest(z)-.59),deep);
    }
    m.box(s*28.6,-22.66,3.91,14.58,1.28,16.64,cream);
    m.rect(s*28.6,-22.66,3.91,14.58,16.64);
    m.rect(s*30.64,7.4,.28,42.9,19.53);
    // Each speaker array hangs above the service bay outside the pool.
    const x=s*18.81;
    m.beam([x,15.61,-20.06],[x,19.68,-20.06],.103,slate);
    for(let i=0;i<6;i++){
      const h=15.92-i*.62,z=-19.98+.031*i*i;
      m.box(x,z,1.52,.91,h-.56,h,0x243444);
      m.box(x,z+.49,1.18,.086,h-.454,h-.1,0x172939);
    }
    m.loft(x,-19.53,1.58,1.87,15.92,12.22);
  }
}

// A small pod above a broken wake. The figures are still poses, with
// separate beaks, dorsal fins, paired pectorals and horizontal flukes.
function dolphin(m,x,z,h,angle,scale,tilt){
  m.frame(x,z,angle,()=>{
    const at=(u,v,w=0)=>[scale*(u*cos(tilt)-v*sin(tilt)),h+scale*(u*sin(tilt)+v*cos(tilt)),scale*w];
    const path=[[-1.54,.12,.06,.054],[-1.24,.17,.11,.115],[-1.1,.22,.215,.201],
      [-.889,.259,.281,.266],[-.43,.27,.358,.312],[-.068,.211,.315,.294],
      [.245,.103,.248,.224],[.64,-.104,.177,.149],[.89,-.282,.118,.085],[1.117,-.441,.074,.061]];
    const coat=0x466379,belly=0xcddee0;
    const p=(i,j)=>{
      const [u,v,a,b]=path[i],t=j*PI/5;
      return at(u,v+a*cos(t),b*sin(t));
    };
    for(let j=0;j<10;j++){
      for(let i=1;i<path.length;i++){
        const c=j===4||j===5?belly:j===3||j===6?0x88a9b5:j===1||j===8?0x58778b:coat;
        m.face(p(i-1,j),p(i-1,j+1),p(i,j+1),p(i,j),c);
      }
      m.tri(at(-1.589,.115),p(0,j+1),p(0,j),coat);
    }
    for(const s of pair){
      const v=at(-.994,.223,.256*s);
      m.disc(v[0],v[2],scale*.043,v[1]-.031,v[1]+.04,0x12263c,5);
      const f=at(1.14,-.443,.078*s),t=at(1.39,-.69,.412*s),u=at(1.44,-.603,.05*s);
      for(const d of pair){
        const g=at(1.199,-.49+d*.048,.229*s);
        m.tri(f,g,t,coat);
        m.tri(u,g,t,coat);
        m.tri(f,u,g,coat);
      }
      m.tri(f,at(1.04,-.437),u,coat);
      m.face(at(-.77,.131,s*.174),at(-.52,.03,s*.185),
        at(-.043,-.23,s*.532),at(-.38,-.135,s*.526),coat);
      const a=at(-.33,.57,.065*s),b=at(.18,.4,.059*s);
      m.tri(a,b,at(.119,.69),coat);
      m.tri(a,at(.119,.69),at(.284,.94),coat);
    }
  });
}
function splash(m,x,z,r){
  const v=(a,q,y)=>[x+r*q*cos(a),water+y,z+.74*r*q*sin(a)];
  for(let i=0;i<24;i++){
    const a=i*PI/12,b=a+.26;
    const c=i%3===0?0x93d9db:0xddeee7;
    m.tri(v(a,.54,.06),v(b,.61,.05),v(a+.15,.75,.31+.206*cos(7*i)),c);
    for(let j=0;j<3;j++){
      const q=1.31+j*.55+.19*sin(3*a);
      if((i+j)%5===0)continue;
      m.face(v(a,q,.061),v(b,q,.043),v(b,q+.062,.047),v(a,q+.119,.048),c);
    }
    if(i%2===0){
      const p=v(a,1.046,.59+.351*cos(a*8.67));
      m.tri(p,[p[0]+.085,p[1]+.126,p[2]],[p[0]-.03,p[1]+.16,p[2]],ivory);
    }
  }
}
function pod(m){
  dolphin(m,-3.18,-7.62,4.18,.398,.914,-.48);
  dolphin(m,1.14,-7.05,4.91,.091,1.05,-.18);
  dolphin(m,5.21,-9.18,3.11,-.13,.93,-.39);
  for(const [x,z,r] of [[-2.03,-7.04,1.18],[2.34,-6.79,1.24],[6.11,-9.27,.91]])splash(m,x,z,r);
}

function foyer(m){
  // A small marine exhibition and two counters leave the route between
  // the arch and the lower balcony open. Layout and illustrations are new.
  for(const s of pair){
    const x=s*8.91;
    m.box(x,34.35,5.4,1.08,floor,2.32,deep);
    m.box(x,34.35,5.6,1.3,2.31,2.49,cream);
    m.rect(x,34.35,5.6,1.3,2.49);
    for(let i=-2;i<=2;i++){
      m.box(x+1.04*i,34.91,.88,.056,1.52,2.23,sea);
      m.box(x+1.04*i,34.31,.71,.49,2.48,2.555,foam);
    }
    for(const v of pair){
      const k=x+2.55*v;
      m.disc(k,34.3,.09,2.38,4.15,pier,8);
    }
    m.box(x,34.3,5.58,1.6,4.11,4.3,ivory);
    m.box(x,34.28,5.02,1.21,4.28,4.48,sea);
    m.loft(x,34.3,5.58,1.61,4.48,4.11);
    panel(m,x,35.133,4.28,3.72,4.12,white,3);
    for(let j=0;j<3;j++){
      const col=s*(15.17+6.11*j);
      m.box(col,29.56,4.49,.38,1.41,5.63,deep);
      m.rect(col,29.56,4.49,.38,5.63);
      panel(m,col,29.799,4.27,1.62,5.49,white,j%2?10:12);
      m.box(col,29.74,4.66,.91,5.55,5.87,ivory);
      m.box(col,30.12,4.129,.14,5.38,5.61,foam);
    }
    for(const z of [31.9,36.63])for(let i=0;i<3;i++){
      const u=s*(14.72+i*5.85);
      m.box(u,z,3.68,.66,1.78,1.87,0xa4805d);
      m.box(u,z-.35,3.68,.09,1.84,2.22,0x936d49);
      m.rect(u,z,3.68,.89,2.22);
      for(const d of pair)m.box(u+1.46*d,z,.19,.59,floor,1.79,slate);
    }
    m.box(s*3.75,29.63,1.91,.56,1.42,4.4,deep);
    m.rect(s*3.75,29.63,1.91,.56,4.4);
    panel(m,s*3.75,29.96,1.77,1.51,4.25,white,12);
  }
  m.box(0,34.16,61.14,10.36,6.81,7.24,ivory);
  m.loft(0,34.16,61.14,10.36,7.24,6.81);
  for(let j=-5;j<=5;j++){
    const x=j*5.74;
    for(const z of [31.34,37.42])panelLight(m,x,z,6.749,.39);
  }
  for(const s of pair){
    const x=s*2.08;
    m.box(x,33.43,.082,11.6,floor+.04,floor+.06,deep);
    for(let i=0;i<=8;i++){
      const z=10.12+i*2;
      m.box(x,z,.085,2,floor+.04,floor+.06,white);
    }
  }
}

function pierHouse(m){
  m.box(0,-39,63.52,17.8,-1.16,10.92,foam);
  m.rect(0,-39,63.52,17.8,10.92);
  m.box(-35.96,-22.24,8.17,17.12,-1.52,7.18,pier);
  m.rect(-35.96,-22.24,8.17,17.12,7.18);
  for(const s of pair){
    m.frame(s*33.46,-34.6,-s*PI/2,()=>{
      hood(m,9.58,0,.06,6.49,4.04);
      m.box(0,0,15.74,1,-1,.95,foam);
      m.rect(0,0,15.74,1,.95);
      m.box(0,-.22,11.5,.37,.91,5.21,white,1,4.1,4.3);
      m.rect(0,-.22,11.5,.37,5.21);
      if(m.near){
        for(let i=-3;i<=3;i++)m.box(1.5*i,.02,.119,.17,.94,5.34,slate);
        for(let i=1;i<=4;i++)m.box(0,.5+i*.39,10.8,.42,-.94,.95-.167*i,i%2?foam:shade);
      }
    });
  }
  if(!m.near)return;
  for(let i=-4;i<=4;i++){
    m.box(i*6.73,-47.96,5.4,.21,5.6,8.8,slate);
    for(let j=0;j<5;j++)m.box(i*6.73,-48.12,5.31,.25,5.86+j*.6,5.949+j*.6,pier);
  }
  for(const s of pair)m.box(17*s,-47.95,4.62,.2,.1,4.44,deep);
  m.box(-35.96,-22.24,8.45,17.41,7.14,7.53,ivory);
  m.loft(-35.96,-22.24,8.45,17.41,7.53,7.14);
  for(let i=-2;i<=2;i++){
    const z=-22.24+i*2.99;
    m.box(-40.14,z,.22,2.11,2.36,4.51,slate);
    for(const y of [3,3.66,4.31])m.box(-40.31,z,.18,2.08,y,y+.095,zinc);
  }
}
export function rungnaDolphin(m){
  mantle(m);
  approach(m);
  portal(m);
  pierHouse(m);
  if(!m.near)return;
  inscription(m);
  aisle(m);
  lagoon(m);
  proscenium(m);
  pod(m);
  rig(m);
  foyer(m);
}
