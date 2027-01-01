// Visible stone and excavated surfaces. Local origins are inferred from
// survey descriptions and terrain. See the three source records for limits.
import {sin,cos,PI,TAU,DEG,TEX,tint,mix,min,max,hypot} from './model-kit.mjs';

const granite=TEX.tower, limestone=TEX.station, flint=TEX.clock;
const pairs=[-1,1];
const noise=n=>.5+.5*sin(n*3.7711+cos(n*7.151+2.13)*8.483);
const tone=(c,n,t=.14)=>tint(c,1+t*(noise(n)-.5));
const lerp=(a,b,t)=>a+(b-a)*t;
const uv=(x,y)=>[(x-2.304)/251.392,(253.696-y)/251.392];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const cut=patch(7,7,144,144), pitted=patch(162,95,69,54);
const dust=patch(6,165,145,85), course=patch(161,4,90,80);
const sample=(s,w=89,h=38)=>patch(7+noise(s)*(144-w),7+noise(s+9)*(144-h),w,h);
function panel(m,a,b,c,d,color,tex,art=cut) {
  if(tex)m.face(a,b,c,d,color,tex,art);
  else m.face(a,b,c,d,color);
}
function lid(m,x,z,w,d,y,color,tex=0,art=dust) {
  m.turf(()=>panel(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],color,tex,art));
}

// Strata, worn corners and a top chipped out of the original block.
// Kept polygonal even at close range. The same outer points survive winter.
function outcrop(m,x,z,y,rx,rz,h,color,seed,tex=0,n=6,lean=.13) {
  const loop=(row,height,r,drift)=>Array.from({length:n},(_,i)=>{
    const s=seed*2.23+i*3.21,a=seed+i*TAU/n;
    const f=(.83+.226*noise(s))*r*(.916+.115*noise(row*5+s));
    return [x+rx*(f*cos(a)+drift*lean),y+h*(height+.129*(noise(row+s*3)-.5)),z+rz*(f*sin(a)-drift*.092)];
  });
  const rings=[loop(0,.007,.76,-.35),loop(1,.44,1,0),loop(2,.864,.7,.77)];
  const top=[x+rx*lean,y+h,z-.11*rz];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let k=0;k<2;k++){
      const a=rings[k],b=rings[k+1];
      const c=tint(tone(color,seed+3*i+11*k,.24),k?.99:.83);
      const draw=()=>panel(m,a[j],a[i],b[i],b[j],c,tex,tex?sample(seed+i+k):cut);
      if(k)m.turf(draw);else draw();
    }
    m.turf(()=>m.tri(rings[2][j],rings[2][i],top,tone(color,seed-i),tex,cut));
  }
}

// A compact canopy with solid branches behind the deciduous draw range.
function tuft(m,x,z,y,rx,rz,h,color,seed,n=6,full=m.near) {
  const q=[];
  for(let i=0;i<n;i++){
    const a=seed+i*TAU/n,k=.87+.23*noise(i+seed);
    q.push([x+rx*cos(a)*k,y+h*(.39+.19*noise(i-seed)),z+rz*sin(a)*k]);
  }
  const tip=[x+rx*.137,y+h,z-rz*.099],foot=[x-rx*.12,y,z+rz*.052];
  const upper=full?q.map(([a,b,c],j)=>{
    const w=.79+.24*noise(seed+7*j);
    return [x+(a-x)*w+.12*rx,y+(.74+.097*noise(seed+j))*h,z+(c-z)*w-.053*rz];
  }):null;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=q[i],b=q[j];
    m.tri(b,foot,a,tone(tint(color,.74),i*3+seed,.204));
    if(upper) {
      m.tri(b,a,upper[i],tone(tint(color,.94),i*1.7+seed,.26));
      m.tri(b,upper[i],upper[j],tone(color,i*2.59+seed,.3));
    }
    m.tri(upper?upper[j]:b,upper?upper[i]:a,tip,tone(color,i*2.91+seed,.22));
  }
}

function twig(m,u,v,t,w,bark) {
  const r=hypot(v[0]-u[0],v[2]-u[2]);
  const dx=w*(v[2]-u[2])/r,dz=w*(u[0]-v[0])/r;
  const point=(a,h)=>[a[0]+h*dx,a[1],a[2]+h*dz];
  const height=(a,h)=>[a[0],a[1]+h*w,a[2]];
  m.face(point(u,-.52),point(u,.52),point(v,.4),point(v,-.4),bark);
  m.face(point(v,-.4),point(v,.4),point(t,.27),point(t,-.27),bark);
  m.face(height(u,-.57),height(u,.57),height(v,.53),height(v,-.53),bark);
}

function tree(m,x,z,y,h,seed,evergreen=false,lean=0,fine=false) {
  const dark=evergreen?0x55453c:0x635442;
  const bark=tone(dark,seed,.25),leaf=tone(evergreen?0x48613e:0x668341,seed*5,.35);
  const a=[x,y-.25,z],b=[x+.091+lean*.4,y+h*.36,z+.036];
  const c=[x+lean,y+h*.73,z+.06],w=max(.133,h*.048);
  if(m.near){
    m.beam(a,b,w,bark,6);m.beam(b,c,w*.67,bark,5);
    for(let i=0;i<4;i++){
      const d=seed+i*1.561;
      m.beam([x,y+.14,z],[x+cos(d)*w*1.61,y-.036,z+sin(d)*w*1.6],w*.45,tint(bark,.85),4);
    }
  }else {
    m.beam(a,b,w,bark);
    m.beam(b,c,w*.72,bark,3);
  }
  m.rect(x+lean*.21,z+.023,w+.088,w+.07,y+.72*h);
  // Keep the trailing camera out of low branches over the path. The
  // underside clears a visitor on foot, leaving the trunk as the obstacle.
  if(h>4.2)m.block(Array.from({length:8},(_,j)=>{
    const a=(j+.5)*PI/4;
    return [x+lean*.57+h*.393*cos(a),z+.04+h*.39*sin(a)];
  }),y+h*.899,y+max(2.1,h*.347));
  const count=evergreen?6:5;
  for(let i=0;i<count;i++){
    const a=seed+2.42*i,f=i/(count-1),r=(.178-.081*f)*h;
    const u=[x+lean*(.32+.55*f),y+h*(.275+.368*f),z+.041];
    const v=[u[0]+cos(a)*r,u[1]+.12*h,u[2]+sin(a)*r];
    const t=[v[0]+cos(a+.75)*r*.25,v[1]+h*(.092+.047*f),v[2]+sin(a+.75)*r*.25];
    if(m.near){
      m.beam(u,v,max(.067,w*(.46-.14*f)),bark);
      m.beam(v,t,max(.05,.294*w),bark,3);
      m.beam(mix(u,v,.59),[v[0]-.43*r*sin(a),v[1]+h*.101,v[2]+.43*r*cos(a)],max(.052,w*.264),bark,3);
    }else if(fine){
      m.beam(u,v,w*(.467-.137*f),bark,3);
      m.beam(v,t,.315*w,bark,3);
    }else twig(m,u,v,t,w*(.488-.112*f),bark);
    const block=()=>{
      const height=h*(evergreen?.26:.326),Y=v[1]-h*.071;
      const w=h*(.203-.026*f)*(m.near?1:fine?1.093:1.217);
      tuft(m,v[0],v[2],Y,w,w*.93,height,tone(leaf,i),seed+i*2.28,m.near?7:4,m.near||fine);
      if(m.near)tuft(m,v[0]-.36*r*sin(a),v[2]+.36*r*cos(a),Y+h*.07,w*.713,w*.76,height*.882,tone(leaf,i+6),seed+i*1.49,5);
    };
    if(evergreen)m.turf(block);else m.foliage(block);
  }
  const crown=()=>{
    tuft(m,c[0],c[2],y+h*.602,h*.198,h*.192,h*.4,tint(leaf,1.1),seed+5,m.near?7:5,true);
  };
  if(evergreen)m.turf(crown);else m.foliage(crown);
}

function bush(m,x,z,y,w,h,seed) {
  const color=tone(0x6a813f,seed,.29);
  m.turf(()=>{
    const profile=!m.near;
    tuft(m,x,z,y-.152,profile?w*1.175:w,w*(profile?.893:.76),h+.168,color,seed,m.near?7:5,true);
    if(m.near)for(const s of pairs)tuft(m,x+s*w*.44,z+s*.152*w,y-.061,w*.67,w*.58,h*.849,
      tone(color,s+seed),seed+s,6);
  });
  if(h>.35)m.rect(x,z,w*1.62,w*1.16,y+h*.92);
}
function sedge(m,x,z,y,size,seed,cutback=1) {
  if(!m.near)return;
  m.turf(()=>{
    const blades=size<.115?5:6;
    for(let i=0;i<blades;i++){
      const a=seed+(blades===5?TAU/5:2.4)*i,f=.59+.54*noise(a);
      const dx=size*cos(a),dz=size*sin(a);
      m.tri([x+.21*dx+.174*dz,y-.03,z+.21*dz-.174*dx],
        [x+.21*dx-.174*dz,y-.03,z+.21*dz+.174*dx],
        [x+.77*dx,y+size*f*cutback,z+.77*dz],tone(0x8a904b,seed+i*3,.47));
    }
  });
}
// Heights in decimetres, relative to the three origins. These small
// dry patches use the same diagonal as the 10 m terrain. They only
// anchor the trails and stones during model generation.
function slope(yaw,x0,z0,grid) {
  const c=cos(yaw*DEG),s=sin(yaw*DEG);
  return (x,z)=>{
    const u=(x*c-z*s+x0)/10,v=(x*s+z*c+z0)/10;
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const p=grid[j][i],q=grid[j][i+1],r=grid[j+1][i],t=grid[j+1][i+1];
    return .1*(a+b<1?p+(q-p)*a+(r-p)*b:t+(r-t)*(1-a)+(q-t)*(1-b));
  };
}
const ridge=slope(55,37.48445,30.09545,[
  [70,81,80,80,76,79,85,92],
  [46,56,53,33,15,36,57,64],
  [22,28,13,2,0,6,25,35],
  [-3,4,0,0,0,0,0,6],
  [-26,-18,-9,0,0,-6,-17,-20],
  [-50,-44,-39,-13,-20,-44,-50,-45],
  [-74,-69,-71,-68,-73,-79,-75,-71]
]);
const slopeOfUmul=slope(6,38.52221,27.4036,[
  [109,122,136,149,163,177,190,204],
  [74,89,104,103,103,103,149,159],
  [49,61,83,95,95,95,106,115],
  [23,33,42,52,57,62,67,72],
  [-2,5,11,18,20,23,25,28],
  [-27,-23,-20,-16,-16,-16,-16,-16],
  [-33,-30,-28,-25,-25,-25,-25,-25],
  [-39,-37,-35,-33,-33,-33,-33,-33]
]);
const field=slope(0,33.3267,28.5379,[
  [-23,-21,-18,-16,-10,-5,1],
  [-17,-15,-13,-11,-6,-2,3],
  [-10,-8,-7,-6,-2,2,5],
  [1,1,1,0,3,7,10],
  [12,10,8,7,9,12,14],
  [23,20,16,13,15,17,18],
  [34,29,24,19,20,22,23]
]);
// Tops which hold snow are in the weather range. Upright faces and sheltered
// soffits keep their mineral colour. The apron never masks the game terrain.
const labelArt=patch(159,4,76,80),postArt=patch(239,7,14,141),noticeArt=patch(161,161,90,90);
function solid(m,x,z,w,d,y,t,c,tex=0,label=0,cap=1,underside=false) {
  const base=[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
  const crest=base.map(([a,b,u])=>[a,t,u]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,sign=i===0&&label&&m.near;
    panel(m,base[i],base[j],crest[j],crest[i],sign?0xffffff:tint(c,i===2?.81:i?.906:1),
      m.near?tex:0,sign?label:sample(x-z+1.4*i));
  }
  m.turf(()=>panel(m,...crest,tint(c,cap),m.near?tex:0,cut));
  if(underside)m.face(...base.reverse(),tint(c,.71));
}

// Flat flakes, fist-sized cobbles and blocks. Their upper planes tip in
// different directions. Embed the open base below the slope or rock bed.
function pebble(m,x,z,y,rx,rz,h,seed,color,tile=0,az=0,n=5) {
  const edge=[],foot=[],c=cos(az),s=sin(az),jitter=.53*noise(seed*6);
  const lean=.19*(noise(seed+34)-.5);
  for(let i=0;i<n;i++){
    const a=TAU*i/n+jitter,r=.79+.22*noise(i*5.61+seed);
    const u=rx*r*cos(a),v=rz*r*sin(a);
    const dx=u*c-v*s,dz=u*s+v*c;
    const q=.971+.209*noise(22+seed+i),lip=.603+.392*noise(seed+4.73*i);
    foot.push([x+dx*q,y,z+dz*q]);
    edge.push([x+dx*lip+rx*lean,y+h*(.49+.42*noise(i+seed)+lean*cos(a)),z+dz*lip]);
  }
  const tip=[x+rx*lean,y+h,z+rz*.11],mat=tile?sample(seed):cut;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    panel(m,foot[j],foot[i],edge[i],edge[j],tone(tint(color,.811),i+seed,.268),tile,mat);
    m.turf(()=>m.tri(edge[j],edge[i],tip,tone(color,i+seed,.24),tile,mat));
  }
}

function path(m,terrain,knots,seed,dirt,tile) {
  const p=[];
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i];
    const n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/(m.near?.69:1.89));
    for(let j=0;j<n;j++)p.push(mix(a,b,j/n));
  }
  p.push(knots.at(-1));
  const cross=p.map(([x,z,w],i)=>{
    const a=p[max(0,i-1)],b=p[min(i+1,p.length-1)],r=hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[1]-a[1])/r,dz=(a[0]-b[0])/r;
    return [-1,-.71,0,.71,1].map((side,j)=>{
      const q=side*w*(.94+.17*noise(j+i*5.16+seed)),u=x+dx*q,v=z+dz*q;
      return [u,terrain(u,v)+(j===0||j===4?m.near?.007+.02*sin(i*1.83+j):.046:.054),v];
    });
  });
  for(let i=1;i<cross.length;i++){
    const a=cross[i-1],b=cross[i];
    m.turf(()=>{
      if(!m.near)return panel(m,b[0],b[4],a[4],a[0],tint(dirt,.95),tile,dust);
      for(let j=0;j<4;j++){
        const c=tint(dirt,j===0||j===3?.925:1);
        panel(m,b[j],b[j+1],a[j+1],a[j],tone(c,i+1.09*j,.072),tile,dust);
      }
    });
    if(!m.near)continue;
    for(const j of [0,4]){
      const t=seed+i*6.06+j,[x,h,z]=mix(a[j],b[j],.32+noise(t)*.46);
      if(noise(t+3)>.43)sedge(m,x,z,terrain(x,z),.089+.043*noise(t),t,.617);
      if(noise(t+5)>.47){
        const f=.067+.056*noise(t+7);
        pebble(m,x,z,h-.047,f,f*.8,f+.026,t,tone(0xb9af97,t),0,t,4);
      }
    }
  }
}

// Broken sod at the edge of the field. The interrupted outline follows
// local ground heights in both LODs and takes the same snow as the rocks.
function swale(m,terrain,x,z,rx,rz,seed,color=0x929653,reach=.67) {
  const count=9,q=[];
  const angle=i=>TAU*i/count+seed;
  const point=(i,r,h)=>{
    const a=angle(i),s=r*(.746+.263*cos(3*a+seed)+.154*sin(5*a-seed));
    const px=x+rx*cos(a)*s,pz=z+rz*sin(a)*s;
    return [px,terrain(px,pz)+h,pz];
  };
  const hub=[x,terrain(x,z)+.071+.014*noise(seed),z];
  for(let i=0;i<count;i++)q.push(point(i,reach,.012+.04*sin(3*angle(i))));
  m.turf(()=>{
    for(let i=0;i<count;i++){
      const j=(i+1)%count;
      m.tri(q[i],hub,q[j],tone(color,seed+i,.126));
    }
  });
}
function fleck(m,terrain,x,z,rx,rz,seed,green=0x9b9f54) {
  if(!m.near)return;
  // Low blades broken into loose clusters, including the thin margin
  // between the grasses and the trodden soil.
  for(let i=0;i<18;i++){
    const b=seed+i*2.42,s=.2+.91*noise(b*3.47);
    const u=x+rx*s*cos(b),v=z+rz*s*sin(b),y=terrain(u,v);
    const f=terrain===slopeOfUmul?.071+.021*noise(b):.103+.076*noise(b);
    m.turf(()=>{
      for(const t of [b,b+2.341,b+3.73]) {
        const dx=cos(t)*f,dz=sin(t)*f;
        const a=[u-.58*dz,y-.027,v+.58*dx],c=[u+.58*dz,y-.027,v-.58*dx];
        m.tri(a,c,[u+dx,y+f*(.53+.577*noise(t)),v+dz],tone(green,b+t,.366));
      }
    });
  }
}

function meadow(m,terrain,x,z,rx,rz,seed,size=.32,clumps=11) {
  swale(m,terrain,x,z,rx,rz,seed,terrain===slopeOfUmul?0x87854b:0xa19c5e);
  if(!m.near)return;
  for(let i=0;i<clumps;i++){
    const a=seed+2.41*i,b=.16+.79*noise(i*.96+seed),u=x+b*rx*cos(a),v=z+b*rz*sin(a);
    const y=terrain(u,v),h=size*(.61+.54*noise(b+4.1*i));
    sedge(m,u,v,y,h*.76,a);
    if(h<.21||i%3===2)continue;
    // A bent dry seed head above the green blade, broad at its base.
    m.turf(()=>{
      for(let j=0;j<3;j++){
        const e=a+2.21*j;
        const dx=h*.37*cos(e),dz=h*.37*sin(e),t=h*(1.24+.41*noise(e));
        const l=[u-.043*sin(e),y-.04,v+.043*cos(e)];
        const r=[u+.043*sin(e),y-.04,v-.043*cos(e)];
        const mid=[u+dx*.64,y+t*.76,v+dz*.64];
        m.tri(l,r,mid,tone(0x999144,e,.29));
        m.tri([mid[0]-.036*sin(e),mid[1]-.06,mid[2]+.036*cos(e)],
          [mid[0]+.036*sin(e),mid[1]-.06,mid[2]-.036*cos(e)],
          [u+dx,y+t,v+dz],tone(0xd9c391,e,.27));
      }
    });
  }
}

// Low round-ended marker on an irregular two-part stone foot.
function marker(m,x,z,y,s,tile) {
  m.frame(x,z,0,()=>{
    const w=.228*s,d=.206*s,t=y+1.04*s;
    solid(m,0,0,.66*s,.53*s,y-.24,y+.086*s,0xcac7bd,tile);
    solid(m,0,0,.48*s,.38*s,y+.086*s,y+.18*s,0xe0dfd5,tile);
    solid(m,0,0,w,d,y+.18*s,t,0xf2f2e3,tile,postArt);
    if(m.near){
      const ring=[[-w*.52,t],[-w*.43,t+.035],[0,t+.066],[w*.43,t+.035],[w*.52,t]];
      for(let i=1;i<ring.length;i++){
        const [a,b]=ring[i-1],[c,f]=ring[i];
        for(const q of pairs)m.tri([0,t,d*.5*q],[a,b,d*.5*q],[c,f,d*.5*q],0xf0eee5);
        m.turf(()=>m.face([a,b,d/2],[c,f,d/2],[c,f,-d/2],[a,b,-d/2],0xeeeae2));
      }
    }
    m.rect(0,0,.46*s,.36*s,t+.062);
  });
}
// Kwansan-ri No. 1. The raised floor is 0.60 m above the knoll.
// On the open SW end there is no fourth slab. The NE slab stands outside
// the other two. Dimensions follow the AKS account and the survey photos.
function apron(m) {
  const ring=(w,d,y)=>[[-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d]];
  const edge=(w,d,v)=>{
    const a=v/2;
    return [
      [0,d+a,2*w+2*v,v],[0,-d-a,2*w+2*v,v],
      [w+a,0,v,2*d],[-w-a,0,v,2*d]
    ];
  };
  let w=1.76,d=1.91,p=ring(w,d,.6);
  m.tread(0,0,w*2,d*2,.6);
  panel(m,...p,0xb7a989,granite,dust);
  for(let i=0;i<4;i++){
    const q=ring(w+.36,d+.36,.46-.148*i);
    for(const a of edge(w,d,.36))m.tread(...a,.52-.148*i);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      m.turf(()=>panel(m,p[k],p[j],q[j],q[k],i===0?0xaea07b:0xa3aa6a,granite,dust));
    }
    w+=.36;d+=.36;p=q;
  }
  if(m.near)for(let i=0;i<54;i++){
    const a=.698*noise(i)+1.98,b=(noise(i-6)*2-1)*(a-.08),q=i%4,s=i%2?1:-1;
    const x=q<2?b:a*s,z=q<2?a*s:b,y=.58-(a-1.83)*.396;
    if((Math.abs(x)<1.02&&z>0)||y<.023)continue;
    sedge(m,x,z,y,.139+.093*noise(i+34),i,.87);
  }
}

// The depressions are carved into the plane. The counts are reported,
// their sizes and exact spacing are illustrative, with no lines or labels.
function cups(m,map,nx,nz,marks,color,tile=granite) {
  if(!m.near)return m.face(map(0,0,0),map(1,0,0),map(1,1,0),map(0,1,0),color,tile,cut);
  const art=(u,v)=>uv(8+142*u,8+142*(1-v));
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const mark=marks.find(q=>q[0]===i&&q[1]===j);
    const at=(x,z,t=0)=>map((i+x)/nx,(j+z)/nz,t);
    const uvAt=(x,z)=>art((i+x)/nx,(j+z)/nz);
    // Shared half-edge samples avoid hairline gaps after 2 cm packing.
    const rim=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]];
    if(!mark) {
      for(let k=0;k<8;k++){
        const a=rim[k],b=rim[(k+1)%8];
        m.tri(at(...a),at(...b),at(.5,.5),color,tile,[uvAt(...a),uvAt(...b),uvAt(.5,.5)]);
      }
      continue;
    }
    const [,,x,z,r]=mark,tip=at(x,z,r*.81);
    const u=hypot(...at(1,.5).map((q,k)=>q-at(0,.5)[k]));
    const v=hypot(...at(.5,1).map((q,k)=>q-at(.5,0)[k]));

    const inner=rim.map((_,k)=>[x+r/u*cos((k-3)*PI/4),z+r/v*sin((k-3)*PI/4)]);
    for(let k=0;k<8;k++){
      const l=(k+1)%8,a=rim[k],b=rim[l],c=inner[l],d=inner[k];
      m.face(at(...a),at(...b),at(...c),at(...d),color,tile,[a,b,c,d].map(p=>uvAt(...p)));
      m.tri(at(...d),at(...c),tip,tone(tint(color,.532),i+k,.34));
    }
  }
}

function sideStone(m,sign) {
  const corner=(u,v,t=0)=>[
    sign*(.82-.244*v+t),.566+2.184*v,lerp(-1.67+.063*v,1.83-.177*v,u)
  ];
  const a=corner(0,0),b=corner(1,0),c=corner(1,1),d=corner(0,1);
  // The side slabs lean inward by 6.4 degrees.
  const A=corner(0,0,.315),B=corner(1,0,.31),C=corner(1,1,.298),D=corner(0,1,.305);
  const marks=sign<0?[]:[
    [3,1,.626,.593,.064],[4,1,.339,.666,.052],[4,2,.51,.44,.058],
    [3,2,.593,.621,.046],[3,3,.63,.38,.056],[2,3,.624,.51,.043],[2,4,.41,.49,.048]
  ];
  cups(m,corner,5,5,marks,sign>0?0x747061:0x726f62);
  if(m.near) {
    // Broken leading arrises and a wider worn patch on the exposed side.
    // The inner lip follows the same ten samples as the cupped surface.
    const slice=i=>{
      const t=i/10,q=corner(1,t),p=mix(B,C,t);
      const f=sin(PI*t),k=sign*7.33+i;
      p[0]+=sign*.033*f*noise(k-2);
      p[2]+=.048*f*(noise(k)-.5);
      const r=mix(q,p,.163+.049*sin(k)),s=mix(q,p,.847+.027*sin(k));
      r[2]+=.024+.048*f*noise(k+3);
      s[2]+=.017+.028*f*noise(k+4);
      if(i===0||i===10){r[1]=q[1];s[1]=q[1];}
      return [q,r,s,p];
    };
    const mid=corner(.563,.492,.391);
    const sUV=i=>uv(149,148-139*i/10);
    const mUV=uv(91,79);
    const col=[0xb8b39f,0xd8d5c9,0xc4bda7];
    for(let i=0;i<10;i++){
      const p=slice(i),q=slice(i+1);
      const y=148-i*13.9;
      for(let j=0;j<3;j++){
        const art=patch(14+j*21,y-13.9,21,13.9);
        panel(m,p[j],p[j+1],q[j+1],q[j],tone(col[j],sign+i+3*j,.177),granite,art);
      }
      m.tri(p[3],q[3],mid,tone(0xc1beaf,i,.139),granite,[sUV(i),sUV(i+1),mUV]);
    }
    for(const [u,v,art] of [
      [A,B,[uv(9,148),sUV(0)]],[C,D,[sUV(10),uv(9,9)]],[D,A,[uv(9,9),uv(9,148)]]
    ])m.tri(u,v,mid,0xc9c5b4,granite,[...art,mUV]);
    for(let j=0;j<7;j++){
      const u=.12+.089*j,v=noise(j+sign)*.154+.091;
      const p=corner(u,v,.319);
      pebble(m,p[0],p[2],p[1]-.064,.048,.081,.14,j,0x8e9274,0,j,4);
    }
  }else {
    panel(m,B,b,c,C,0xcfcfc3,granite,sample(5,31,138));
    m.face(A,B,C,D,0xbbb9a9);
  }
  panel(m,A,a,d,D,0xb0ada3,granite,sample(7));
  m.rect(sign*.85,.06,.552,3.47,2.75);
}

function closingSlab(m) {
  // The inside photograph shows a narrow, uneven line of daylight
  // above the closing slab. Its top is lower than the two supports.
  const a=[-1.25,.55,-1.68],b=[1.25,.55,-1.68],c=[1.16,2.713,-1.62],d=[-1.14,2.683,-1.62];
  const p=[a,b,c,d],q=p.map(([x,y,z])=>[x,y,z-.25]);
  panel(m,...p,0x56564f,granite,cut);
  panel(m,...q,0xc2c0b2,granite,cut);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    panel(m,p[i],p[j],q[j],q[i],i===2?0x786e61:0xb8b4a9,granite,pitted);
  }
  m.rect(0,-1.775,2.47,.32,2.713);
}

function capstone(m) {
  // About 34 m2, 8.75 x 4.50 m overall. Inner and outer rings let the
  // chipped lip vary in thickness without breaking the support contacts.
  const rim=[[-1.84,-3.58],[-1.98,-2.72],[-1.93,-1.47],[-2.01,-.16],
    [-2.14,1.06],[-2.25,2.08],[-2.16,2.94],[-1.84,3.72],[-1.46,4.02],
    [-.74,4.29],[-.08,4.375],[.66,4.28],[1.04,4.16],[1.87,3.64],
    [2.08,2.92],[2.04,1.92],[2.25,.87],[2.08,.36],[2.08,-1.16],
    [1.95,-1.94],[1.90,-3.56],[1.29,-4.03],[.39,-4.30],[-.33,-4.375],
    [-1.13,-4.19],[-1.55,-3.94]];
  const top=3.06;
  const outer=rim.map(([x,z],i)=>[x,top-.014-.038*noise(i+1),z]);
  const low=rim.map(([x,z],i)=>[x*.987,2.744+.052*(noise(i-1)-.53),z*.987]);
  const base=rim.map(([x,z])=>[x*.74,2.75,z*.74]);
  const heel=rim.map(([x,z],i)=>[x*(1-.019*noise(i)),2.823+.072*noise(i),z*(1-.016*noise(i+.3))-(z>3.8?.11*noise(i+11):0)]);
  const core=[[-1.46,top,-3.21],[-1.46,top,3.21],[1.46,top,3.21],[1.46,top,-3.21]];
  const corners=[0,7,13,20];
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    if(m.near) {
      const x=mix(low[i],heel[i],.61),y=mix(heel[i],heel[j],.4);
      y[0]+=.044*cos(i*1.83);y[2]+=.04*sin(i*1.83);y[1]+=.04*cos(i);
      const shade=tone(i>=8&&i<13?0x928978:0xa8a292,i,.26);
      m.tri(x,low[i],low[j],tint(shade,.79),granite,pitted);
      m.tri(x,low[j],y,tint(shade,.88),granite,pitted);
      m.tri(y,low[j],heel[j],shade,granite,pitted);
      m.tri(heel[i],x,y,shade,granite,pitted);
      m.tri(heel[i],y,outer[i],tone(0xdad5c7,i+2),granite,pitted);
      m.tri(y,heel[j],outer[j],tone(0xb5b6ab,i),granite,pitted);
      m.tri(outer[i],y,outer[j],tone(0xcdcbb8,i),granite,sample(i));
    } else panel(m,low[i],low[j],outer[j],outer[i],tone(0xbcb8a9,i));
    panel(m,base[i],low[i],low[j],base[j],tone(0xaaa594,i),granite,sample(i));
    m.tri([0,2.75,0],base[j],base[i],0x7b7466,granite,cut);
    const n=corners.findLastIndex(v=>v<=i),corner=core[n];
    m.turf(()=>{
      m.tri(corner,outer[i],outer[j],tone(0xcecbbd,i),granite,sample(i));
      if(corners.includes(j))m.tri(corner,outer[j],core[(n+1)%4],0xd4d0bf,granite,cut);
    });
  }
  m.turf(()=>cups(m,(u,v,d)=>[2.92*(v-.5),top-d,6.42*(u-.5)],6,4,[
    [0,0,.47,.51,.069],[0,2,.52,.66,.052],[1,0,.44,.38,.079],
    [1,2,.57,.56,.074],[1,3,.66,.39,.068],[2,2,.47,.57,.06],
    [2,3,.74,.33,.046],[3,1,.4,.7,.056],[3,2,.688,.372,.053],
    [4,0,.32,.86,.069],[4,1,.47,.53,.066],[4,3,.71,.49,.056],
    [5,2,.19,.62,.057],[5,3,.33,.21,.063]
  ],0xd7d4c7));
  m.block([[-1.87,-3.64],[-2.23,2.14],[-1.86,3.7],[-.74,4.3],[.78,4.27],
    [1.88,3.67],[2.24,.88],[1.91,-3.6],[.4,-4.31],[-.47,-4.37]],top,2.72);
}

function plaques(m) {
  const board=(x,z,w,h,art)=>{
    const y=ridge(x,z);
    solid(m,x,z,w+.29,.54,y-.15,y+.112,0xe4dfd4,granite);
    solid(m,x,z,w,.168,y+.112,y+h,0xf3eee2,granite,art);
    m.rect(x,z,w+.14,.379,y+h);
  };
  board(1.25,5.27,1.31,1.21,labelArt);
  marker(m,2.54,5.54,ridge(2.54,5.54),.952,granite);
  board(3.5,5.71,.87,.939,noticeArt);
}

// Clipped evergreens in the survey photographs. The branches stay filled
// in winter, while their upper surfaces can collect snow.
function juniper(m,x,z,y,w,h,seed) {
  const n=m.near?7:5;
  const p=(h0,r,twist)=>Array.from({length:n},(_,i)=>{
    const a=seed+TAU*i/n+twist,k=(.92+.13*noise(i+seed))*w*r;
    return [x+cos(a)*k,y+(h0+.057*noise(seed+i*4.31))*h,z+sin(a)*k];
  });
  const rows=m.near?[p(.06,.73,0),p(.36,1.01,.07),p(.738,.852,.149),p(.88,.51,.21)]:
    [p(.06,.885,0),p(.678,1.032,.117)];
  const top=[x+.08*w,y+h,z-.053*w],shade=tone(0x3c5b34,seed,.37);
  m.turf(()=>{
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.tri(rows[0][i],rows[0][j],[x,y-.17,z],tint(shade,.72));
      for(let k=1;k<rows.length;k++){
        const a=rows[k-1],b=rows[k];
        m.face(a[j],a[i],b[i],b[j],tone(tint(shade,.89+.11*k),i*1.17+seed,.34));
      }
      const u=rows.at(-1);
      m.tri(u[j],u[i],top,tone(tint(shade,1.26),i+seed,.31));
    }
    if(m.near)for(let i=0;i<14;i++){
      const a=2.392*i+seed,r=w*(i%2?.816:.698),height=h*(i%2?.228:.33);
      const bottom=y+h*(.16+.37*noise(i+seed));
      tuft(m,x+r*cos(a),z+r*sin(a),bottom,.241*w,.221*w,height,tone(shade,i+seed,.4),seed+i*1.464,4,false);
    }
  });
  m.rect(x,z,w*1.68,w*1.68,y+h*.94);
}

export function kwansanStone(m) {
  apron(m);
  for(const s of pairs)sideStone(m,s);
  closingSlab(m);
  capstone(m);
  plaques(m);
  // The clipped shrubs seen from the front continue behind the back slab.
  // Gaps at both shoulders leave the outer walking route open.
  for(const s of pairs) {
    for(let i=1;i<=11;i++){
      if(i===7)continue;
      const a=(i===1?.26:i*.224),x=s*6.54*sin(a),z=-6.06*cos(a);
      const y=ridge(x,z),q=s*7+i;
      juniper(m,x,z,y,.664+.117*noise(q),1.49+.35*noise(2*q),q);
      meadow(m,ridge,x*1.1,z*1.08,.76,.76,q,.43,9);
    }
    for(const [x,z,w,d]of [[4.67,7.7,1.66,.86],[3.8,8.77,1.27,.87],
      [7.28,-5.63,1.71,2],[7.2,3.12,1.12,1.72],[3.81,-7,2.55,1.36]]){
      meadow(m,ridge,x*s,z,w,d,x+z*s,.47,14);
    }
  }
  for(const [x,z,w,d]of [[-2.26,6.24,1.52,2.23],[-4.91,4.23,1.68,.74],
    [-3.83,10.13,1.64,2.1],[2.22,9.2,1.87,2.64],[1.51,14.78,2.04,2.8],
    [3.98,4.71,1.26,1.24],[1.31,6.16,1.73,.52],[.73,3.86,.45,.68],
    [-2.61,-3.83,1.18,.68],[3.91,-.03,.62,2.31],[-3.99,-.83,.77,2.41]]) {
    swale(m,ridge,x,z,w,d,x*1.43+z,0x969a54,.843);
    fleck(m,ridge,x,z,w,d,x+z);
  }
  for(const [x,z,w,h]of [[1.36,5.84,.695,.213],[2.74,5.98,.42,.26],
    [4.19,6.32,.573,.347],[-3.88,7.13,.896,.476]]){
    meadow(m,ridge,x,z,w,.237,x+z,h,13);
  }
  path(m,ridge,[[.4,21.9,.327],[-.32,16.71,.414],[-1.04,10.3,.46],[-.45,6.89,.37],[-.1,3.47,.24]],6,0xb9ba7c,granite);
  for(const [x,z,h] of [[-12.62,-6.02,5.76],[13.52,-9.43,6.73],[14.96,-6.9,4.55]])
    tree(m,x,z,ridge(x,z),h,12+x,false,x*.021,true);
}
// Komun Moru. The old survey describes a narrow cavity whose ceiling
// was lost. Model the exposed limestone and the open observation ledge.
// The two lower returns, white curbs and markers come from the path views.
// The upper flight climbs to the local terrain shelf above the plain.
const pale=0xdddcd5,limestoneGrey=0x96948f;
function railStrip(m,x,z,w,d,h,t) {
  // A poured curb with a beveled upper edge.
  if(!m.near)return lid(m,x,z-d/2,w*2,d,h,pale);
  const point=(i,y,r=0)=>[x+r,y,z-d*i];
  const q=(i,top)=>[point(i,top-.34,-w),point(i,top-.34,w),
    point(i,top-.047,w),point(i,top,.68*w),point(i,top,-.68*w),point(i,top-.047,-w)];
  const a=q(0,h),b=q(1,t);
  for(let i=1;i<6;i++){
    const j=(i+1)%6;
    const draw=()=>m.face(a[i],a[j],b[j],b[i],i===1||i===5?0xbcbeb9:pale);
    if(i>=2&&i<=4)m.turf(draw);else draw();
  }
  for(const r of [a,b]){
    m.face(r[0],r[1],r[2],r[5],0xcccfc7);
    m.turf(()=>m.face(r[5],r[2],r[3],r[4],pale));
  }
}
function climb(m,x,z,y,turn,n,rise,run,lower=false) {
  const length=n*run,w=lower&&!turn ? .74 : .81,top=y+n*rise;
  m.frame(x,z,turn,()=>{
    for(const side of pairs) {
      const a=side*(w+.06);
      m.face([a,y-2.7,0],[a,top-2.7,-length],[a,top+.12,-length],[a,y+.12,0],0x9b9585,limestone,cut);
      if(m.near)railStrip(m,side*(w+.08),0,.08,length,y+.288,top+.158);
      else {
        const p=side*(w+.18);
        m.turf(()=>m.face([a,y+.28,0],[p,y+.28,0],[p,top+.16,-length],[a,top+.16,-length],pale));
      }
    }
    if(!m.near) {
      m.turf(()=>m.face([-w,y,0],[w,y,0],[w,top,-length],[-w,top,-length],0xc1bdb4));
      return;
    }
    for(let i=0;i<n;i++){
      const front=-run*i,back=front-run,h=y+rise*(i+1);
      const a=[-w,h,front],b=[w,h,front],c=[w,h,back],d=[-w,h,back];
      const f=tone(lower?0xaba8a1:0xb1b0a8,x+1.44*i,.11);
      panel(m,[-w,h-rise,front],[w,h-rise,front],b,a,tint(f,.867),limestone,sample(i+z,134,27));
      // A pale nose and a dark damp strip along the rear of each tread.
      const p=mix(a,d,.167),q=mix(b,c,.167);
      m.turf(()=>{
        panel(m,a,b,q,p,tint(f,1.24),limestone,sample(i+7,132,12));
        panel(m,p,q,c,d,tint(f,1.113),limestone,sample(i+1.67,135,47));
      });
      m.tread(0,front-run*.5,w*2,run,h);
      for(const side of pairs)m.rect((w+.092)*side,front-run*.5,.164,run,h+.17);
    }
  });
}
function rest(m,x,z,h,d,closed) {
  const half=d*.5;
  lid(m,x,z,1.8,d,h,0xcdcec4,limestone,sample(z,138,121));
  m.tread(x,z,1.8,d,h);
  const p=[[-.9,half],[.9,half],[.9,-half],[-.9,-half]];
  for(let i=0;i<4;i++) {
    const [a,b]=p[i],[u,v]=p[(i+1)%4];
    const tall=closed.includes(i);
    if(tall){
      const l=2.63;
      const span=hypot(u-a,v-b);
      const dx=(a+u)/2,dz=(b+v)/2;
      panel(m,[x+a,h-l,z+b],[x+u,h-l,z+v],[x+u,h,z+v],[x+a,h,z+b],0x969589,limestone,cut);
      const yaw=i%2?0:PI/2;
      m.frame(x+dx,z+dz,yaw,()=>{
        railStrip(m,0,span*.5-.027,.08,span-.054,h+.18,h+.18);
        m.rect(0,0,.16,span,h+.167);
      });
    }
  }
}
function hillsideSteps(m) {
  // Three extra lower risers carry the photographed run of ten steps
  // into the local slope. The three flatter stones ease the path joint.
  // The upper flight lengths and turn heights are inferred.
  for(const [z,d,y]of [[19.853,.366,-.337],[20.181,.29,-.46],[20.451,.25,-.557]]) {
    solid(m,-7.2,z,1.48,d,-.53,y,0xc6bfb1,limestone);
    m.tread(-7.2,z,1.48,d,y);
  }
  climb(m,-7.2,19.67,-.29,0,13,.16,.34,true);
  rest(m,-7.2,14.35,1.79,1.8,[2,3]);
  climb(m,-6.3,14.35,1.79,PI/2,8,1.39/8,.39,true);
  rest(m,-2.28,14.35,3.18,1.8,[0,1]);
  climb(m,-2.28,13.45,3.18,0,12,.18,.45);
  rest(m,-2.28,7.02,5.34,2.04,[1,3]);
  climb(m,-2.28,6,5.34,0,12,.18,.45);
  rest(m,-2.28,-.425,7.50,2.05,[1,3]);
  climb(m,-2.28,-1.45,7.50,0,13,2.16/13,.45);
}

// Flaky blocks in a dry-set wall. The pale cap stones overhang the
// dark face. Vary the bedding plane, the split front edge and the tails.
function tileRock(m,x,z,y,w,d,h,k,c) {
  const a=.166*sin(k),b=.064*sin(2.77*k);
  const rim=[[-.516,.13],[-.35,.49],[.249,.52],[.517,.17],[.41,-.47],[-.393,-.503]];
  const p=[],q=[];
  for(const [j,[u,v]]of rim.entries()) {
    const base=y+u*h*a+v*h*b,f=k+1.51*j;
    p.push([x+w*(u+.052*sin(f)),base-.043,z+d*v]);
    q.push([x+w*(u+.078*cos(f)),base+h*(.79+.218*noise(f)),z+d*(v+.093*sin(f))]);
  }
  for(let i=0;i<6;i++) {
    const j=(i+1)%6;
    panel(m,p[i],p[j],q[j],q[i],tone(c,k+i,.28),limestone,sample(k+i,132,28));
    m.turf(()=>m.tri(q[i],q[j],[x-.134*w,y+h,z-.05*d],tint(c,1.095),limestone,sample(k+i)));
  }
}

function stoneBreast(m) {
  const land=slopeOfUmul;
  const x0=-6.14,x1=.98,front=16.91;
  const top=x=>1.427+.107*sin(x+1.47)+.069*noise(x)-.33*max(0,x+.12);
  const height=x=>2.07+min(.99,max(0,.291*(x+6.2)))-.79*max(0,x+.05);
  const rock=[0xc5b397,0x948e7b,0x827e73,0xbab7ab,0x77726b];
  const cuts=11;
  for(let i=0;i<cuts;i++) {
    const a=lerp(x0,x1,i/cuts),b=lerp(x0,x1,(i+1)/cuts);
    const c=(a+b)/2;
    const q=[a,top(a),front],r=[b,top(b),front];
    panel(m,[a,land(a,front)-.21,front],[b,land(b,front)-.21,front],r,q,m.near?0x595147:0x9f9787,limestone,cut);
    m.turf(()=>panel(m,q,r,[b,height(b),15.26],[a,height(a),15.26],tone(0x808750,i,.32),limestone,dust));
    m.rect(c,16.025,b-a,1.9,height(c));
    const t=top(c);
    if(!m.near) {
      m.turf(()=>m.face([a,t+.06,front+.26],[b,t+.06,front+.26],[b,t+.06,front-.33],[a,t+.06,front-.33],0xe6e7de));
      continue;
    }
    tileRock(m,c,front-.02,t-.082,(b-a)*1.22,.69,.197,13+i,0xf3f1e7);
    const y=(height(c)+t)*.5;
    pebble(m,c,16.1,y-.25,.37+.233*noise(i),.545,.47+.56*noise(i+49),i,
      tone(0x948f81,i,.375),limestone,.22*sin(i),6);
    for(let j=0;j<5;j++) {
      const u=c+.346*sin(j+i*4.69);
      const v=.16+.65*noise(i*17.58+j),h=lerp(top(u),height(u),v);
      const seed=i+j*23;
      sedge(m,u,lerp(front,15.26,v),h,.18+.41*noise(seed),seed+.34);
    }
    if(i%3===2)m.turf(()=>tuft(m,c,16.41,lerp(t,y,.26),.446,.474,.53,tone(0x66713b,i),i,7));
  }
  if(!m.near)return;
  for(let j=0;j<6;j++){
    let x=x0+.088;
    for(let i=0;x<x1-.14;i++){
      const k=i*1.394+j*46.31;
      const w=min(x1-x,.206+.637*noise(k)),u=x+w*.51,v=front+.093*noise(k+2);
      const base=land(u,front),rise=(top(u)-base)/6;
      const h=rise*(1.013+.31*noise(-k)),c=rock[(i+j*2)%5];
      tileRock(m,u,v,base+rise*j-.02,w*1.093,.427+.154*noise(k+1),h,k,c);
      x+=w;
    }
  }
}

function siteMarkers(m) {
  marker(m,-5.06,18.16,slopeOfUmul(-5.06,18.16),1.092,limestone);
  const x=-3.32,z=17.99,y=slopeOfUmul(x,z);
  for(const s of pairs)solid(m,x+.367*s,z-.043,.045,.047,y-.23,y+.593,0x898783);
  solid(m,x,z,1.16,.068,y+.57,y+1.31,0xebece7,limestone,noticeArt,1,true);
  m.rect(x,z,1.13,.135,y+1.32);
  // Stone reading panel at the uphill turn.
  const u=-4.77,v=12.31,h=slopeOfUmul(u,v);
  solid(m,u,v,1.19,.56,h-.22,h+.164,0xbcb8ad,limestone);
  solid(m,u,v,.973,.226,h+.164,h+1.39,0xf8f7ee,limestone,labelArt);
  solid(m,u,v,1.18,.409,h+1.39,h+1.547,0xd9d9d3,limestone);
  m.rect(u,v,1.188,.552,h+1.55);
}

function rubbleBank(m,tag,x,z,rx,rz,h,tile=limestone) {
  const y=slopeOfUmul(x,z);
  outcrop(m,x,z,y-.362*h,rx*(m.near?1:1.188),rz*(m.near?1:1.238),1.36*h,tone(limestoneGrey,tag,.315),tag,tile,m.near?8:4);
  if(m.near){
    for(let j=0;j<7;j++){
      const t=tag+j*1.332,a=x+.796*rx*cos(t),b=z+.821*rz*sin(t);
      const bottom=slopeOfUmul(a,b),height=h*(.25+.58*noise(t));
      pebble(m,a,b,bottom-.25*h,rx*(.216+.245*noise(t+3)),rz*.337,height+.26*h,t,
        tone(0xacaa9d,j+tag,.366),tile,t*.24,5);
      sedge(m,a,b,bottom+.064,.243,t);
    }
  }
  m.rect(x,z,rx*1.62,rz*1.64,y+h*.961);
}

// A low broken face with dark collapse debris, a pale limestone band and
// an exposed earthen brow. No tunnel or gallery is inferred.
function limestoneFace(m) {
  const sampleAt=(x,z)=>slopeOfUmul(x,z);
  const n=m.near?52:26;
const layers=[
    [0,-10.82,-.67,.33],[.2,-11.14,.27,.48],[.46,-11.05,.68,.32],
    [.59,-11.52,.974,.42],[.71,-11.39,1.43,.59],[.89,-11.94,1.82,.39],
    [.91,-12.69,2.14,.293],[.94,-13.77,2.47,.18],[1,-15.89,.913,.14],
    [1,-17.18,-1.51,.27]];
  const c=[0x8a7865,0x77706b,0xb9b1a2,0x8d8e88,0x74767b,0x9c988b,0x918e76,0x849350,0x89935a];
  const region=m.near?layers:layers.filter((q,i)=>[0,2,5,7,9].includes(i));
  const ring=region.map((layer)=>Array.from({length:n+1},(_,i)=>{
    const [f,z0,y,d]=layer,row=layers.indexOf(layer);
    const r=i/n,x=-15+30*r,k=x*3.161+6.47*row;
    const u=x+.136*sin(k);
    const z=z0+.354*sin(x*.741)+.19*cos(x-2)+(row>5?.116:.272)*(noise(k)-.5);
    const end=max(0,1-((x-.74)/15.81)**4);
    const height=sampleAt(u,z)+min(0,y)+end*(max(0,y)+f*(.342*cos(x*.41)+.157*sin(x*.987))+d*(noise(k*.637)-.41));
    return [u,height,z];
  }));

  for(let j=1;j<region.length;j++){
    const idx=layers.indexOf(region[j-1]);
    const q=ring[j-1],r=ring[j];
    for(let i=0;i<n;i++){
      // In the distant mesh the dark lower band retains the colour of
      // the loose limestone which obscures much of the cliff base.
      const rubble=!m.near&&idx===2;
      const base=tone(rubble?0x858784:c[idx],i*3+j,.308);
      const tile=idx===8?dust:idx===1||idx===4||rubble?pitted:sample(i+1.462*j);
      const draw=()=>panel(m,q[i],q[i+1],r[i+1],r[i],base,limestone,tile);
      if(idx===0||idx===2||idx>=5)m.turf(draw);else draw();
    }
  }
  for(const i of [0,n]) {
    const p=ring.map(q=>q[i]);
    for(let j=1;j<p.length-1;j++)m.tri(p[0],p[j],p[j+1],0x7e7871,limestone,cut);
  }
  for(let i=0;i<10;i++) {
    const x=-13.5+i*3;
    m.rect(x,-13.9,3.02,5.92,sampleAt(x,-12.47)+4.18);
  }
  const lip=ring[region.indexOf(layers[7])];
  for(let j=1;j<lip.length-1;j++) {
    const [x,y,z]=lip[j];
    const seed=3.783*j;
    if(!m.near||j%2===0)m.turf(()=>tuft(m,x,z,y-.28,.628+.341*noise(seed),.787,.91+.48*noise(seed+3),tone(0x70803d,seed,.38),seed,m.near?6:4));
    if(m.near)for(let i=0;i<6;i++){
      const k=j*1.133+i*7.913;
      const p=mix(ring[6][j],ring[7][j],noise(k));
      sedge(m,p[0]+.38*cos(k),p[2],p[1]-.035,.253+.191*noise(k+2),k);
    }
  }
  if(!m.near)return;
  for(let j=0;j<67;j++){
    const k=j*4.139,x=-14.57+29.1*j/66;
    const z=-10.81+.24*sin(x*.741)+.35*noise(k);
    const y=sampleAt(x,z);
    pebble(m,x,z,y-.221,.3+.214*noise(k),.41+.25*noise(k-2),.45+.51*noise(k+2),k,
      tone(0x85847d,j,.4),limestone,.93*k,6);
    if(!(j%3)){
      const p=x+.36;
      pebble(m,p,z+.48,sampleAt(p,z+.48)-.13,.267,.233,.36,k+2,0xa8a599,limestone,.93*k,5);
    }
    const a=ring[3][j%n],b=ring[5][j%n];
    const u=mix(a,b,noise(k+4)*.71);
    pebble(m,u[0],u[2]+.08,u[1]-.31,.426,.37,.59,k+9,tone(0x949084,k+2,.43),limestone,5.23,6);
  }
  // Dark, pitted weathering within the surviving strata. Each small
  // hollow is cut into a rock face and never represents a loose artefact.
  for(const [x,z,w,h,seed]of [[-5.62,-10.15,1.47,.797,7],[1.16,-10.05,1.74,.91,19],[6.53,-10.09,1.26,.822,24]]) {
    const base=sampleAt(x,z)-.081;
    const at=(u,v,d=0)=>[x+(u-.5)*w,base+h*v-.13*d,z-.33*v-d];
    const a=at(0,0),b=at(1,0),c=at(1,1),e=at(0,1);
    const marks=[];
    for(let i=0;i<5;i++)for(let j=0;j<3;j++) {
      const n=i+5*j+seed;
      if(noise(n+9)<.39)continue;
      marks.push([i,j,.44+.131*noise(n),.416+.143*noise(n-3),.053+.022*noise(n+5)]);
    }
    cups(m,at,5,3,marks,0x737776,limestone);
    for(const [p,q]of [[a,e],[c,b],[e,c]]) {
      const rear=t=>[t[0],t[1]+.06,t[2]-.77];
      const make=()=>panel(m,p,q,rear(q),rear(p),0x696b69,limestone,pitted);
      if(p===e)m.turf(make);else make();
    }
    m.rect(x,z-.41,w,.81,base+h+.06);
  }
}

export function komunMoru(m) {
  const land=slopeOfUmul;
  hillsideSteps(m);
  stoneBreast(m);
  siteMarkers(m);
  limestoneFace(m);
  // Short stakes are described in a visitor account. Their placement and
  // number are interpretive, and the bare bench remains open to view.
  for(const [x,z]of [[-10,-9.76],[-5.46,-9.33],[.29,-9.54],[4.86,-9.68],[9.3,-9.71]]){
    const y=land(x,z),h=.49+.173*noise(x);
    solid(m,x,z,.172,.163,y-.176,y+h,0x796347);
    m.rect(x,z,.18,.173,y+h);
  }
  for(const [i,a]of [
    [-8.1,11.4,1.84,1.48,1.5],[-10.1,13.4,1.64,1.32,2.02],[-10.7,16.4,2.41,2.86,1.18],
    [-5.49,8.22,1.88,1.77,1.16],[-4.93,4.65,1.43,1.91,1.03],[-5.16,1.01,1.94,2.08,1.58],
    [-5.28,-2.85,1.77,2.21,1.28],[-6.48,-5.9,1.5,.87,1.4],
    [.31,14.21,1.7,1.31,1.4],[.18,11.38,1.31,2.12,1.49],[.34,7.48,1.44,1.86,1.24],
    [.33,3.39,1.41,2.47,1.74],[.41,-1.14,1.69,1.74,1.3],[1.79,-4.57,1.73,1.56,1.388]
  ].entries())rubbleBank(m,i*4.73,...a);
  for(const [x,z,w,h]of [[-9.32,9.72,1.36,1.61],[-11.3,16.16,1.59,1.25],
    [-12.37,12.32,1.81,2.16],[4.19,10.4,1.55,1.576],[2.8,7.4,1.33,1.87],
    [2.69,-1.48,1.421,1.29],[-16.31,-8.78,1.55,1.38],[13.67,-7.91,1.12,1.86],
    [-9.83,12.77,1.59,1.73],[-10.14,16.91,1.78,1.49],[.88,16.45,1.27,1.97],
    [-6.58,9.93,1.91,2.44],[-5.25,4.19,1.604,1.96],[2.03,11.2,2.56,2.43],
    [-13.9,-10.6,1.24,1.32],[10.7,-10.96,1.45,1.38]])
    bush(m,x,z,land(x,z),w,h,x+z);
  for(const [i,p] of [[-12.59,12.93,10.67],[-10.39,6.62,7.71],
    [7.1,10.41,10.77],[11.38,17.04,9.43],[15.61,16.03,9.79],
    [-14.58,-15.24,6.91],[16.99,-10.5,7.61],[-18.63,17.4,9.64],[-9.53,15.41,8.64],[7.02,-16.33,6.79],[-5.44,-16.21,8.31]].entries()){
    const [x,z,h]=p;
    tree(m,x,z,land(x,z),h,i*7.3,false,.27*sin(i),i===1||i===2);
  }
  for(const [x,z,rx,rz]of [[-5.81,17.74,.44,.82],[-.79,17.32,1.99,1.29],
    [-5.71,20.42,.93,1.28],[-2.04,19.66,2.22,.91],[-9.37,18.71,1.46,1.11],
    [-9.14,21.21,.84,2.27],[-5.52,23.83,.73,2.68],[-1.87,23.36,2.7,1.38],
    [-8.9,-9.52,2.14,.64],[4.29,-7.13,2.34,.62],[8.4,-7.21,1.84,.49],
    [-6.83,-7.18,.98,.242],[-2.84,-9.8,1.68,.47]]) {
    swale(m,land,x,z,rx,rz,x+.97*z,z>0?0x7f914b:0x9a9265,.88);
    fleck(m,land,x,z,rx,rz,z+x,z>0?0x77873f:0x959454);
  }
  path(m,land,[[-12.07,-8.39,.22],[-8,-8.31,.361],[-2.16,-8.42,.456],[3.65,-8.51,.339],[9.5,-8.45,.367],[11.18,-8.48,.197]],3,0xaea681,limestone);
  path(m,land,[[-7.46,29.73,.51],[-7.06,24.42,.87],[-7.2,21.44,1.03],[-7.2,20.666,.76]],3,0xb3aa8f,limestone);
  for(const [x,z,w,d]of [[6,16.23,2.61,1.86],[-11.12,18.26,1.56,1.3],[-12.18,2.18,3.16,3.12],
    [-8.63,-2.41,2.64,2.06],[4.56,4.67,2.84,2.7],[4.23,-3.07,3.44,1.96],[10.92,-3.27,2.36,2.04],
    [-10.96,-10.52,2.16,.66],[9.86,-10.37,1.5,.37],[-17.73,-3.75,2.18,2.53]])
    meadow(m,land,x,z,w,d,x+z,.368,17);
}
// Chonjin-dong, one of several groups recorded at Chimchon-ri. Six low
// cover stones in a bent line, three separate settings and one shared bed.
// The excavated cists are not a modern walk-in exhibit. No grave goods
// or exposed remains are placed on the surface.
const fieldstone=[0xbba98e,0xe0ccad,0xc3ad8e,0xc8b497,0x988672,0xc9b99d];
function loose(m,x,z,y,rx,rz,h,seed,n=5) {
  const c=tone(fieldstone[Math.floor(noise(seed)*5.99)],seed,.18);
  const p=[],q=[],a=seed*1.47;
  for(let i=0;i<n;i++){
    const b=a+TAU*i/n,r=.8+.23*noise(5.27*i+seed);
    const u=rx*cos(b)*r,v=rz*sin(b)*r;
    p.push([x+u,y,z+v]);
    const lip=.52+.39*noise(i+seed*3.71);
    q.push([x+u*lip+rx*.07,y+h*(.41+.54*noise(seed+i+8)),z+v*lip-rz*.092]);
  }
  const apex=[x-rx*.19,y+h,z+rz*.096];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const shade=tone(tint(c,.79),i+seed,.23);
    if(!m.near){
      m.turf(()=>m.tri(p[j],p[i],apex,tone(c,i-seed),flint,cut));
      continue;
    }
    panel(m,p[j],p[i],q[i],q[j],shade,flint,sample(i+seed));
    m.turf(()=>m.tri(q[j],q[i],apex,tone(c,i-seed),flint,sample(i+5*seed)));
  }
}

// Cover stone outlines are individual estimates. Broken shoulders and
// a displaced thin rim are visible even from the height of the walker.
const capForms=[
  [[-.99,-.41],[-.8,-.78],[-.44,-.93],[.36,-.88],[.82,-.65],[.98,-.34],[.92,.53],[.57,.81],[-.1,.99],[-.88,.64]],
  [[-.73,-.79],[-.18,-1],[.74,-.73],[.99,-.46],[.91,.14],[.74,.29],[.71,.74],[.23,.97],[-.48,.84],[-.87,.42],[-1,-.24]],
  [[-.8,-.46],[-.24,-.92],[.22,-.8],[.47,-.86],[.86,-.31],[1,.24],[.63,.68],[.15,1],[-.69,.57],[-.97,.09]],
  [[-.93,-.67],[-.49,-.84],[-.35,-.75],[-.1,-.92],[.58,-.81],[1,-.32],[.86,.69],[.49,.98],[-.26,.79],[-.69,.91],[-1,.11]],
  [[-.9,-.28],[-.75,-.77],[-.35,-.99],[.21,-.89],[.83,-.67],[.99,.43],[.68,.81],[.07,.91],[-.68,.77],[-.95,.39]],
  [[-.98,-.54],[-.74,-1],[-.41,-.93],[-.1,-.77],[.45,-.88],[.83,-.52],[.93,-.08],[.72,.58],[.31,.93],[-.41,.8],[-.99,.36]]
];
function coverStone(m,no,w,d,y,h,tilt) {
  const form=capForms[no],n=form.length;
  const tone0=[0xbaa68e,0xaaa38f,0xb6ae9c,0xc9b99e,0xb2a58f,0xc9af96][no];
  const p=[],q=[],r=[],u=[],v=[];
  for(let i=0;i<n;i++){
    const [a,b]=form[i],k=31*no+4.34*i,x=.5*w*a,z=.5*d*b,lo=y+z*tilt+x*.041;
    p.push([x*.87,lo-.06*h,z*.89]);
    q.push([x*.971,lo+.232*h,z*.95]);
    r.push([x,lo+(.57+.21*noise(k))*h,z]);
    u.push([x*(.806+.18*noise(k+1)),lo+h*(.844+.132*noise(k+4)),z*.86]);
    v.push([x*.61,lo+h*(.965+.063*noise(k-6)),z*.65]);
  }
  const center=[w*(.083*sin(no)),y+h*1.061,d*.044];
  const layers=m.near?[p,q,r,u,v]:[p,r,v];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,seed=no*41+i;
    for(let k=1;k<layers.length;k++){
      const a=layers[k-1],b=layers[k];
      const c=tone(tint(tone0,k===1?.67:k===2?.888:1.036),seed+.29*k,.263);
      const draw=()=>{
        const art=k===2?pitted:sample(seed+k);
        if(!m.near||k!==2||i%2===0){
          m.tri(a[j],a[i],b[i],c,flint,art);
          m.tri(a[j],b[i],b[j],tone(c,seed*1.43),flint,[art[1],art[2],art[3]]);
        }else{
          const v=mix(a[j],b[i],.58);
          const p=[v[0]*.956,v[1]-.034,v[2]*.94];
          m.tri(a[j],a[i],p,tint(c,.81),flint,pitted);
          m.tri(a[i],b[i],p,tint(c,.87),flint,cut);
          m.tri(b[i],b[j],p,tone(c,seed*1.43),flint,cut);
          m.tri(b[j],a[j],p,tint(c,1.131),flint,pitted);
        }
      };
      if(k===layers.length-1)m.turf(draw);else draw();
    }
    m.turf(()=>m.tri(v[j],v[i],center,tone(tone0,seed,.129),flint,cut));
    m.tri(p[i],p[j],[0,y-.041,0],tint(tone0,.49));
  }
}
function cist(m,no,x,z,w,d,az,h,rise,tilt) {
  const y=field(x,z),c=cos(az),s=sin(az);
  const own=no<3;
  const groundAt=(a,b)=>field(x+c*a-s*b,z+s*a+c*b);
  m.frame(x,z,az,()=>{
    // Heavy side plates are specifically recorded at nos. 1 and 4.
    const inner=no===0?.39:no===3?.279:.334;
    const sw=no===0?.29:no===3?.251:.184;
    for(const side of pairs){
      const left=side*(inner+sw*.5);
      const depth=d*(no===0?.74:.713);
      const a=left-sw*.5,b=left+sw*.5,q=depth/2;
      const y0=y+rise+.088;
      const xz=[[a,q],[b,q],[b,-q],[a,-q]];
      const foot=xz.map(([a,b])=>[a,groundAt(a,b)-.126,b]);
      const top=xz.map(([a,b])=>[a-side*.052,y0+b*tilt+a*.04,b*.942]);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        panel(m,foot[i],foot[j],top[j],top[i],tone(0xb19c7d,i+no),flint,sample(i+no));
      }
      m.turf(()=>m.face(...top,0xb7ab8e));
    }
    for(const side of pairs){
      const q=d*.306*side;
      solid(m,0,q,inner*2,.122,groundAt(0,q)-.121,y+rise+.039+q*tilt,0x88765e,flint);
    }
    m.frame(no===3?.127:.025*sin(no),.069*cos(no),no===3?.17:0,()=>{
      coverStone(m,no,w,d,y+rise,h,tilt);
    });
    const top=y+rise+h+.083;
    const cap=[[-.44,-.32],[-.19,-.48],[.31,-.44],[.473,-.23],
      [.459,.281],[.21,.456],[-.29,.42],[-.459,.18]];
    m.block(cap.map(([u,v])=>[u*w,v*d]),top);
    if(!own)return;
    const N=m.near?20:10;
    const ring=(r,h,seed)=>Array.from({length:N},(_,j)=>{
      const a=j*TAU/N,v=1+.075*cos(seed+a*3)+.043*sin(7*a+seed);
      const u=w*r*v*cos(a),z=d*r*v*sin(a);
      return [u,groundAt(u,z)+h,z];
    });
    // Coarser stone packing is included in the long-view bank profile.
    const base=ring(.918,-.036,no),lip=ring(m.near?.71:.788,m.near?.191:.264,no);
    const middle=ring(.42,m.near?.312:.36,no);
    m.turf(()=>{
      for(let i=0;i<N;i++){
        const j=(i+1)%N;
        panel(m,base[j],base[i],lip[i],lip[j],tone(0xa48f70,i),flint,dust);
        panel(m,lip[j],lip[i],middle[i],middle[j],tone(0x90795c,i),flint,course);
        m.tri(middle[j],middle[i],[0,y+.266,0],0x846e56,flint,dust);
      }
    });
    for(let i=0;i<(m.near?81:10);i++){
      const a=i*2.394+no,k=1.391*i-no;
      const v=m.near?.47+noise(k)*.375:.746;
      const u=w*v*cos(a),z=d*v*sin(a),r=(m.near?.121:.328)+.17*noise(k+6);
      const b=groundAt(u,z);
      loose(m,u,z,b+.142-(v-.42)*.425,r,r*(.7+noise(i)*.56),.12+.24*noise(i+no),k,m.near?5:4);
      if(m.near&&i%3===0)sedge(m,u*1.14,z*1.14,groundAt(u*1.14,z*1.14),.192,k);
    }
    m.rect(0,0,1.15*w,1.17*d,y+.39);
  });
}


function sharedBed(m) {
  // Approximate surviving cover-stone line on the communal southern apron.
  const at=t=>[1.86+t*2.19+.44*sin(t*6.28),-3.22+t*16.09];
  const width=t=>1.8+.368*cos(5.82*t)+.42*sin(12.87*t)-.9*(2*t-1)**8;
  const rim=(t,k,h,i=0)=>{
    const [x,z]=at(t),a=x+width(t)*k-.48*max(0,-k);
    return [a,field(a,z)+h+.051*sin(i+12*t),z];
  };
  const n=m.near?29:14;
  const rows=Array.from({length:n+1},(_,j)=>{
    const t=j/n;
    const f=min(1,min(t,1-t)*17),h=(m.near?.31:.395)*f;
    return [rim(t,-1.03,-.054),rim(t,m.near?-.81:-.87,h*.71,2),rim(t,-.42,h,3),rim(t,.24,h*1.04,5),
      rim(t,m.near?.72:.818,.74*h,7),rim(t,1,-.073)];
  });
  m.turf(()=>{
    for(let i=0;i<n;i++)for(let j=0;j<5;j++){
      const a=rows[i],b=rows[i+1],edge=j===0||j===4;
      panel(m,b[j],b[j+1],a[j+1],a[j],tone(edge?0xa79073:m.near?0x958061:0xa58c72,i+j*2),flint,edge?dust:course);
    }
  });
  for(let i=0;i<8;i++){
    const t=(i+.5)/8,[x,z]=at(t),d=width(t);
    m.rect(x-.09,z,d*1.57,2.04,field(x,z)+.438);
  }
  const stones=m.near?381:23;
  for(let i=0;i<stones;i++) {
    const s=i*1.96+14.93,t=(i+.5)/stones,w=m.near?2*noise(s)-1:i%2?.76:-.81;
    const [x,y,z]=rim(t,w,.23-.14*w*w),r=.138+.148*noise(s+2);
    const q=m.near?1:2.046;
    loose(m,x,z,y-.093,r*q,r*q*(.681+noise(s+4)*.461),r*((m.near?1.06:1.39)+.346*noise(s-4)),s,m.near?5:4);
    if(m.near&&i%4===0) {
      const [a,b,c]=rim(t,w<0?-1.036:1.04,0);
      const h=field(a,c);
      if(noise(s+.3)>.29)sedge(m,a,c,h,.19,s);
      loose(m,a+.09,c,h-.062,.126,.117,.163,s+7,4);
    }
  }
}

// The historic group lies at the edge of fields in a broad valley.
// Keep the low grassy ridges outside the six settings and the visitor loop.
function bank(m,x,z,length,width,angle,k) {
  const n=Math.ceil(length/1.64),rows=[];
  const c=cos(angle),s=sin(angle);
  for(let i=0;i<=n;i++){
    const f=i/n,t=length*f;
    const u=x+c*t-.38*s*sin(7*f+k),v=z+s*t+.38*c*sin(7*f+k);
    const w=width*(.61+.45*noise(k+i))*(i===0||i===n?.287:1);
    const y=field(u,v);
    rows.push([[u-w*s,field(u-w*s,v+w*c)-.031,v+w*c],[u,y+.097+.028*noise(i+17),v],
      [u+w*s,field(u+w*s,v-w*c)-.013,v-w*c]]);
    if(m.near && i%2===0)fleck(m,field,u,v,w+.33,w+.72,k+i,0xa89a4e);
  }
  m.turf(()=>{
    for(let i=0;i<n;i++){
      const a=rows[i],b=rows[i+1];
      for(let j=0;j<2;j++) {
        const color=tone(j?0xafad6b:0xa6a864,i+k,.167);
        panel(m,a[j],a[j+1],b[j+1],b[j],color,flint,dust);
      }
    }
  });
}
function fieldEdge(m) {
  bank(m,-11.81,-6.29,22.91,1.11,1.594,1);
  bank(m,-10.46,-5.91,21.17,.466,1.556,2);
  bank(m,9.68,-8.31,23.78,.815,1.599,5);
  bank(m,-10.61,-18.82,18.47,.737,.12,8);
  for(const [x,z,w,d]of [[-10.83,-3.04,.74,1.24],[-11.67,.72,.81,1.683],
    [-11.87,7.64,.64,1.83],[-11.71,14.12,.98,1.29],[-6.21,-18.86,1.66,.371],
    [9.823,2.17,.169,1.81],[9.814,7.92,.166,1.72],[9.817,12.72,.169,1.88]])
    meadow(m,field,x,z,w,d,z*1.8,.413,13);
}

export function chimchon(m) {
  fieldEdge(m);
  sharedBed(m);
  // The northern group and the first cover stone of the southern row
  // are separated by about eight metres in the excavation report.
  for(const [n,row]of [
    [-9.03,-12.89,1.86,2.59,1.05,.539,.57,.047],
    [-3.48,-11.91,1.76,2.18,1.82,.413,.398,-.077],
    [2.01,-9.16,1.58,2.11,.31,.387,.438,.116],
    [1.93,-.89,1.62,2.48,.37,.451,.451,.032],
    [3.21,4.13,1.91,2.71,-.147,.54,.452,-.082],
    [3.85,10.27,1.79,2.34,.716,.441,.39,.053]
  ].entries())cist(m,n,...row);
  for(const [x,z,w,d]of [[-.72,.67,.61,1.75],[.61,3.68,.81,2.81],
    [-5.61,1.73,1.18,1.45],[-4.91,7.71,1.03,3.57],[-1.44,10.16,.84,2.72],
    [5.93,8.31,.86,1.7],[6.21,-1.44,1.73,1.74],[5.94,3.17,.98,2.14],
    [8.38,-5.78,2.29,2.31],[8.19,15.92,2.34,1.49],[-8.83,17.61,2.33,2.71],
    [-3.51,-7.49,2.46,1.14],[-8.29,-7.43,2.31,1.17],[-11.16,-2.77,1.93,2.32]]) {
    swale(m,field,x,z,w,d,z,0xa4a461,.96);
    fleck(m,field,x,z,w,d,z);
  }
  path(m,field,[[-4.29,21.33,.34],[-3.25,14.48,.46],[-3.73,6.04,.59],[-3.4,-1,.53],
    [-2.72,-4.26,.626],[-1.926,-6.31,.361]],11,0xb9aa81,flint);
  for(const [x,z,h,i]of [[-18.6,-9.34,6.4,1],[-17.95,-5.83,5.1,3],
    [14.8,-8.67,6.6,4],[15.83,-12.36,8.34,5],[14.31,7.89,5.67,6],
    [-11.74,21.7,7.27,7],[-5.48,22.41,4.36,11]])
    tree(m,x,z,field(x,z),h,i,i===3||i===6,.41*cos(i),i===3||i===5||i===6);
  for(const [x,z,r,h]of [[-16.37,-9.6,1.23,1.29],[-17.21,-8.55,1.19,1.49],
    [14.14,-5.94,1.38,1.24],[13.61,6.34,1.18,1.03],[15.1,5.41,1.44,1.69],
    [9.64,21.96,1.43,1.66],[-6.29,20.28,1.51,1.63],[2.61,-20.02,1.63,1.4]])
    bush(m,x,z,field(x,z),r,h,z);
  for(const [x,z,w,d]of [[-8.57,-10.39,2.62,.79],[-1.6,-13.62,2.7,1.58],[4.41,-10,1.36,1.21],
    [2.31,-3.29,1.63,.52],[5.56,1.14,1.63,1.5],[5.71,6.4,1.31,1.42],[6.42,10.84,.98,2.22],
    [-9.61,10.17,2.33,3.67],[-8.04,4.74,2.42,1.78],[-9.42,-.66,1.74,2.21],
    [1.36,14.13,1.59,.83],[-.73,7.69,1.32,2.24],[3.54,-13.38,3.91,1.32]])
    meadow(m,field,x,z,w,d,x+z,.379,19);
}
