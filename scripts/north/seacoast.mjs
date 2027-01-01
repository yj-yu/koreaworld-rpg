// Three stops along the Kuryong trail. Lengths follow the mapped bridges
// and the river centreline. The banks and dressed stone are approximations.
import { PI, TAU, DEG, sin, cos, min, max, abs, hypot, mix, tint, turn, TEX } from './model-kit.mjs';

const sign=TEX.tower, wet=TEX.station, slab=TEX.clock, white=0xffffff;
const sides=[-1,1], loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const value=i=>{const x=sin(.5678+12.9898*i)*43758.5453;return x-Math.floor(x);};
const nudge=i=>2*value(i)-1;
const chalk=0xeee8d7,edge=0xc8c3b5,green=0x55927d,bark=0x624736;
const shade=0x837e75,iron=0x696d67,pipe=0xc9cec4,cinnabar=0xb74632;
const polar=(x,z,y,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const yaw=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);

function uv(x,y,w,h,flip=false){
  const u=(x-2.304)/251.392,v=1-(y-2.304)/251.392;
  const a=u+w/251.392,b=v-h/251.392;
  return flip?[[a,b],[u,b],[u,v],[a,v]]:[[u,b],[a,b],[a,v],[u,v]];
}
const grain=uv(4,5,247,153),seam=uv(233,7,-209,148),cut=uv(5,171,108,78),chips=uv(126,171,122,78);
const froth=uv(167,8,82,240),reach=uv(5,165,149,85),pool=uv(5,5,147,146);
const channel=[wet,164,5,88,246];

function span(m,a,b,fn){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,yaw(a,b),()=>fn(hypot(dx,dz)));
}
function plinth(m,x,z,w,d,y,t,col=shade,top=edge,deep=false){
  m.box(x,z,w,d,y,t,col,0,1,1,top);
  if(deep)m.rect(x,z,w,d,t);
}
function tread(m,x,z,w,d,y,t,col=edge,top=chalk){
  plinth(m,x,z,w,d,y,t,col,top);
  m.tread(x,z,w,d,t);
}
function front(m,x,z,w,y,t,color,ink=0,area){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],color,ink,area);
}
function cap(m,x,z,w,d,y,c,texture=0,patch){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,texture,patch);
}
function radial(m,x,z,r,ry,h,t,n,col,top=col){
  m.ring(x,z,r,ry,h,r,ry,t,col,n,top);
}
function bar(m,a,b,w,c){
  m.beam(a,b,w,c);
}
function splitStone(m,x,z,y,w,d,h,k,cutoff=.38){
  // A polygonal fracture through a mostly rounded block with a flatter, lighter cap.
  const q=m.near?6+(k%3):5;
  const a=1.7*value(41+k),c=[0xb9ab96,0xd6cabc,0x9b9489,0xbcb4a9,0xd4c4ad][k%5];
  const px=w*nudge(k+4)*.22,pz=d*nudge(41*k)*.25;
  const crown=[x+px,y+h,z+pz],deep=[x,y-max(1.2,h*.91),z];
  const rim=(tier,j)=>{
    const theta=a+j*TAU/q, o=nudge(k*42+j+1),v=nudge(j*3+25*k);
    const r=tier===0?1:tier===1?.99+o*.07:cutoff+.16*v;
    return [x+w*r*cos(theta)+px*tier*.42,
      y+(tier===0?-max(1,h*.65):tier===1?h*(.32+.27*o):h*(.82+.14*v)),
      z+d*r*sin(theta)+pz*tier*.42];
  };
  const foot=loop(q,i=>rim(0,i)),hip=loop(q,i=>rim(1,i)),ring=loop(q,i=>rim(2,i));
  for(let j=0;j<q;j++){
    const i=(j+1)%q,base=tint(c,.995+.09*nudge(j+41*k));
    if(m.near){
      m.face(foot[j],foot[i],hip[i],hip[j],tint(base,.68),slab,j%2?grain:seam);
      m.face(hip[j],hip[i],ring[i],ring[j],base,slab,j%2?seam:grain);
      m.tri(ring[j],ring[i],crown,tint(base,1.064),slab,grain);
    }else{
      m.face(foot[j],foot[i],hip[i],hip[j],tint(base,.77));
      m.tri(hip[j],hip[i],crown,base);
    }
    if(h<1.58&&m.near)m.tri(foot[i],foot[j],deep,tint(c,.63));
  }
}
function cobble(m,x,z,y,w,h,k){
  if(!m.near)return;
  const color=[0xb9b2a0,0x8a8374,0xc6b89e,0x706b62,0xd3c7b6,0x978776][k%6];
  const rim=loop(5,i=>[x+w*cos(i*TAU/5+k),y-.32*h,z+.79*w*sin(i*TAU/5+k)]);
  const a=[x+.17*w,y+h,z-.21*w],b=[x,y-max(.69,1.6*h),z];
  for(let i=0;i<5;i++){
    m.tri(a,rim[i],rim[(i+1)%5],tint(color,1+.128*nudge(k+i)));
    m.tri(b,rim[(i+1)%5],rim[i],tint(color,.75));
  }
}
function lobe(m,x,y,z,rx,h,rz,c,k,n=6){
  const p=[x+.076*rx,y+h,z-.13*rz],b=[x,y-.68*h,z];
  const ring=loop(n,i=>[x+rx*cos(i*TAU/n+k),y+.23*h*nudge(k+i),z+rz*sin(i*TAU/n+k)]);
  for(let i=0;i<n;i++){
    const u=ring[i],v=ring[(i+1)%n];
    m.tri(p,u,v,tint(c,.97+.084*nudge(i+21*k)));
    m.tri(b,v,u,tint(c,.743+.072*nudge(i+33*k)));
  }
}
function twig(m,p,q,w,col,tip=false){
  const [a,y,b]=p,[x,t,z]=q;
  const axis=Math.atan2(z-b,x-a);
  const rim=(j,r)=>loop(3,i=>{
    const f=axis+i*TAU/3;
    return [j[0]+r*cos(f),j[1]+.3*r*sin(f),j[2]+r*sin(f)];
  });
  const lower=rim(p,w);
  if(tip){
    for(let i=0;i<3;i++)m.tri(lower[i],lower[(i+1)%3],q,col);
  }else{
    const upper=rim(q,w*.59);
    for(let i=0;i<3;i++)m.face(lower[i],lower[(i+1)%3],upper[(i+1)%3],upper[i],col);
  }
}
function tree(m,x,z,y,h,k,pine=false,solid=true){
  const b=[x,y-.7,z],p=[x+.057*h*nudge(k+4),y+h*.377,z+.057*h*nudge(k*2)];
  const q=[x+.07*h*nudge(k+7),y+h*.716,z+.057*h*nudge(k+13)];
  const c=pine?0x406344:0x658142,r=h*.024;
  if(!m.near){
    twig(m,b,q,r*1.32,bark);
    const leaves=()=>lobe(m,q[0],q[1],q[2],h*.316,h*.257,h*.283,c,k,5);
    if(pine)leaves();else m.foliage(leaves);
    return;
  }
  if(solid){
    m.rect(x,z,max(.44,r*2.92),max(.44,r*2.92),y+h*.87);
    if(h>6.72)m.rect(x,z,h*1.061,h*1.061,y+h*1.041,y+h*.325);
  }
  twig(m,b,p,.032*h,bark);
  twig(m,p,q,r*.866,bark);
  twig(m,q,[q[0]+.037*h,y+.976*h,q[2]+.053*h],r*.451,0x70513d,true);
  if(pine){
    for(let i=0;i<6;i++){
      const a=k*1.37+i*2.333,l=h*(.326-i*.029),v=mix(p,q,i*.19);
      const u=polar(v[0],v[2],v[1]+.118*h,l*.69,a);
      twig(m,v,u,r*.63,0x654631,true);
      lobe(m,u[0],u[1]+h*.014,u[2],l,h*.126,l*.819,tint(c,.92+.038*i),i+k,8);
    }
    lobe(m,q[0],y+.857*h,q[2],h*.223,h*.148,h*.206,0x54794d,k,7);
  }else for(let i=0;i<5;i++){
    const a=k+i*2.395,v=mix(p,q,i*.201),l=h*(.264-i*.016);
    const u=polar(v[0],v[2],v[1]+h*.157,l*.711,a);
    twig(m,v,u,r*.653,bark);
    for(const f of sides){
      const t=polar(u[0],u[2],u[1]+h*(.161+.041*nudge(k+i+f)),l*.481,a+f*.563);
      twig(m,u,t,r*.384,0x70523f,true);
      const j=polar(t[0],t[2],t[1]-.023*h,l*.261,a+f*1.175);
      twig(m,mix(u,t,.536),j,r*.201,0x715343,true);
    }
    m.foliage(()=>lobe(m,u[0],u[1]+h*.053,u[2],l,h*.204,l*.927,tint(c,1+.093*nudge(k+i)),k+i));
  }
}
// The opposite slope needs a silhouette in autumn and after leaf fall.
// Keep sparse forks on the deciduous trunks even in the outer rows.
function grove(m,points,seed,avg,distant=false){
  if(!m.near)return;
  for(const [i,[x,z,y]]of points.entries()){
    const k=i+seed,pine=value(3*k)>.53,h=avg*(.91+.24*nudge(k))*(distant&&x>36&&x<58&&z<7?.586:1);
    const lower=[x,y-.61,z],top=[x+h*.076*nudge(3*k),y+.85*h,z+h*.067*nudge(k)];
    const knee=mix(lower,top,.525),wood=tint(0x715541,.87+.28*value(k));
    if(distant){
      twig(m,lower,top,h*.029,wood,true);
      const c=tint(pine?0x345742:0x536f3d,.836+.297*value(k+6));
      for(const s of sides){
        const j=k*2.39+s*1.437,pt=polar(knee[0],knee[2],knee[1]+h*(.169+.057*s),h*.221,j);
        twig(m,knee,pt,h*.021,wood,true);
        const paint=()=>lobe(m,pt[0],pt[1],pt[2],h*.34,h*(pine?.218:.296),h*.367,tint(c,1.06+.092*s),j,4);
        if(pine)paint();else m.foliage(paint);
      }
      if(pine)lobe(m,top[0],top[1],top[2],h*.263,h*.208,h*.281,tint(c,1.169),k,4);
      continue;
    }
    twig(m,lower,knee,h*.032,wood);
    twig(m,knee,top,h*.018,wood,true);
    const color=tint(pine?0x436345:0x668a46,.80+.24*value(k+6));
    for(let j=0;j<3;j++){
      const a=k*3.249+j*2.411,v=mix(knee,top,.211*j),l=h*(.327-.033*j);
      const pt=polar(v[0],v[2],v[1]+.155*h,l*.71,a);
      twig(m,v,pt,h*.017,wood,true);
      const leaves=()=>lobe(m,pt[0],pt[1],pt[2],l,l*(pine?.57:.843),l*.887,tint(color,.89+j*.116),a,5);
      if(pine)leaves();else m.foliage(leaves);
    }
    if(pine)lobe(m,top[0],top[1]+.05*h,top[2],h*.211,h*.136,h*.215,tint(color,1.166),k+4,5);
  }
}
function thicket(m,x,z,y,w,k,pine){
  if(!m.near)return;
  const p=nudge(k);
  const fn=()=>lobe(m,x,y,z,w,w*(.61+.16*p),w*.867,tint(pine?0x476342:0x6f8749,1+p*.102),k,5);
  if(pine)fn();else m.foliage(fn);
}
function railing(m,a,b,y,h,kind=0,guard=true){
  const c=kind===2?cinnabar:kind===1?green:pipe;
  span(m,a,b,l=>{
    if(guard)m.rect(0,0,l+.206,.249,y+h+.329);
    const section=max(1,Math.round(l/(kind===1?2.55:2.18)));
    if(!m.near){front(m,0,0,l,y+h-.37,y+h,c);return;}
    for(let j=0;j<=section;j++){
      const x=l*(j/section-.5);
      plinth(m,x,0,.083,.084,y-.04,y+h+.014,c);
      if(kind===2){
        radial(m,x,0,.086,.086,y+h-.042,y+h+.091,6,0xd44d39);
      }
    }
    for(const t of [.098,h-.052])plinth(m,0,0,l,.075,y+t,y+t+.06,kind===1?chalk:pipe);
    if(kind===1){
      front(m,0,0,l,y+.17,y+h-.07,white,sign,uv(163,6,87,67));
    }else if(kind===2){
      const n=section*3;
      for(let j=0;j<n;j++){
        const s=-l/2+l*(j+.5)/n;
        for(const side of sides){
          const u=[s+.498*l/n*side,y+h*.531,.018*side];
          bar(m,[s,y+.161,.018*side],u,.037,pipe);
          bar(m,u,[s,y+h-.063,.018*side],.037,pipe);
        }
      }
    }else{
      for(const t of [.38,.69])plinth(m,0,0,l,.045,y+t,y+t+.045,0xb4b7af);
    }
  });
}
function bed(m,parts,k,taper=false){
  // Centre, level, half width and transverse slope offsets of the banks.
  m.jet=channel;
  const rows=parts.map(([x,y,z,w,h],i)=>{
    const a=parts[max(0,i-1)],b=parts[min(parts.length-1,i+1)],l=hypot(b[2]-a[2],b[0]-a[0]);
    const vx=(a[2]-b[2])/l,vz=(b[0]-a[0])/l;
    const pt=(t,v=0,o=0)=>[x+vx*t-vz*o,y+v,z+vz*t+vx*o];
    const rise=taper&&(i===0||i===parts.length-1)?-1.4:min(1.7,h*.241);
    if(m.near&&i&&rise>0){
      const dx=x-a[0],dz=z-a[2],n=min(22,Math.round(hypot(dx,dz)*1.576));
      for(let j=0;j<n;j++){
        const q=k+43*i+j,bias=value(q*6);
        const r=.116+value(q)*.461,u=1+j%3;
        const [px,py,pz]=pt((j%2?-1:1)*(w+bias*h),bias*min(1,h*.215),value(q+39)*1.64);
        cobble(m,px,pz,py,r,r*(.65+u*.193),q);
      }
    }
    return {pt,w,h,rise};
  });
  for(let i=1;i<parts.length;i++){
    const a=rows[i-1],b=rows[i],drop=parts[i-1][1]-parts[i][1];
    const slope=drop/hypot(parts[i-1][0]-parts[i][0],parts[i-1][2]-parts[i][2]);
    const fast=slope>.184,col=slope>.217?0xb2cbc4:0x95b6aa;
    const n=m.near?4:1;
    for(let j=0;j<n;j++){
      const position=(r,u)=>r.pt(r.w*(2*u/n-1));
      m.face(position(a,j),position(a,j+1),position(b,j+1),position(b,j),
        tint(col,1+.053*nudge(k+13*i+j)),wet,reach);
    }
    for(const side of sides){
      const bank=(r,s=0,y=0)=>r.pt(side*(r.w+s*r.h),y);
      const shore=(r,t)=>bank(r,t,r.rise*t);
      m.face(bank(a),bank(b),shore(b,1),shore(a,1),0xccc7b9,slab,chips);
      m.face(shore(a,1),shore(b,1),bank(b,1.85,-5),bank(a,1.85,-5),0x968979,slab,seam);
      if(!m.near)continue;
      if(fast||value(i+k+side)>.384){
        const rx=k*17+side+i*27;
        const n=fast?6:1;
        for(let t=0;t<n;t++){
          const c=rx+t*33,u=(t+.12+value(c)*.73)/n;
          const w=fast?.012+.04*value(c+27):.009+.017*value(c+43);
          const point=(r,j,v)=>r.pt(side*r.w*(j+v),.048+.016*nudge(c+11));
          const f=(p,h,q)=>mix(point(a,u,p),point(b,u+.086*nudge(c+14),h),q);
          const start=-.025+.461*value(c+6),end=.951-.262*value(c+1);
          const u0=start+(end-start)*(.416+.19*nudge(c+14));
          const A=f(0,0,start),L=f(-w,-w*.811,u0),R=f(w,w*.97,u0);
          const left=f(-w,-w*1.163,end),right=f(w,w*.46,end);
          const shade=value(c+27)>.715?0xbbd1c1:0x82a595;
          m.tri(A,L,R,0x698e87,wet,froth);
          m.face(left,right,R,L,shade,wet,froth);
          m.tri(left,right,f(0,0,end+.129),0x779584,wet,froth);
        }
      }
    }
  }
}


// The first iron crossing is 28.07 m long. Its narrow girders sit beneath
// a straight deck. The path continues on both banks without a road curb.
function routeBoard(m){
  m.frame(-72.02,56.76,PI+.107,()=>{
    for(const x of [-1.61,1.61]){
      plinth(m,x,0,.17,.173,3.78,7.21,0xa6b4b7,0xdee5df);
      if(m.near)plinth(m,x,0,.312,.321,4.02,4.48,0x807c72);
    }
    plinth(m,0,0,3.15,.122,5,7.11,0xe5e5dc);
    front(m,0,.096,3.07,5.06,7.05,white,sign,uv(5,145,168,105));
    m.rect(0,0,3.49,.33,7.22);
  });
}
function ironCrossing(m){
  const base=4.2;
  span(m,[-58.336,47.754],[-52.809,20.233],l=>{
    tread(m,0,0,l+7.8,3.44,base-.348,base,shade,0xc2bdb0);
    for(const s of sides){
      const x=s*l*.5;
      plinth(m,x,0,1.28,3.77,-2.74,base-.334,0x807d72,0xb2aba1,true);
      plinth(m,x,0,1.584,3.89,base-.881,base-.339,0xaaa397);
      plinth(m,0,s*1.711,l+.46,.134,base-.548,base-.045,cinnabar);
      railing(m,[-l/2-(s>0?3.84:2.39),s*1.62],[l/2+2.39,s*1.62],base,1.089,2);
      if(!m.near)continue;
      plinth(m,0,s*1.659,l+.62,.23,base-.599,base-.516,0x7b3327);
      plinth(m,0,s*1.705,l+.6,.205,base-.067,base+.064,0xc45a3f);
      for(let j=0;j<14;j++){
        const u=(j-6.5)*l/14;
        front(m,u,1.79*s,l/14,base-.53,base-.069,white,sign,uv(184,148,66,97));
        plinth(m,u,s*1.748,.067,.174,base-.532,base-.072,0x993d2d);
      }
      for(const v of sides){
        plinth(m,x+.91*v,1.636*s,.2,.191,base-.29,base+1.302,0x993729);
        plinth(m,x+.91*v,1.636*s,.26,.232,base+1.293,base+1.352,0xb56655);
        m.rect(x+.91*v,1.636*s,.29,.279,base+1.421);
      }
    }
    if(!m.near)return;
    for(let i=0;i<=15;i++){
      const x=l*(i/15-.5);
      plinth(m,x,0,.155,3.41,base-.594,base-.308,0x663b35);
      cap(m,x,0,.042,3.166,base+.016,0x98998f);
    }
    for(let i=0;i<35;i++){
      const x=l*((i+.5)/35-.5);
      cap(m,x,0,l/35-.03,3.146,base+.011,tint(0xd4d0c7,.996+.052*nudge(i)),slab,grain);
    }
  });
  railing(m,[-60.04,47.901],[-66.65,51.11],base,.962,2);
  railing(m,[-66.65,51.11],[-82.29,49.41],base,.962,2);
  routeBoard(m);
}

function belvedere(m){
  // A low stone lookout, seen below the glazed dining room.
  const x=-45.21,z=18.642,b=4.2;
  const rim=[[-50.25,14.46],[-50.25,20.61],[-48.48,23.71],[-42.021,23.71],[-40.18,20.66],[-40.18,14.46]];
  const p=(i,h)=>[rim[i][0],h,rim[i][1]];
  for(let j=0;j<6;j++){
    const i=(j+1)%6;
    m.tri([x,b,z],p(j,b),p(i,b),edge,slab,grain);
    m.face(p(j,b-.48),p(i,b-.48),p(i,b),p(j,b),0xc2ac90);
    m.tri([x,b-.48,z],p(j,b-.48),p(i,b-.48),shade);
    if(j!==5)railing(m,j===0?[-50.25,18.067]:rim[j],rim[i],b,.846);
  }
  m.tread(x,17.537,10.036,6.154,b);
  for(let i=0;i<8;i++)m.tread(x,20.796+.384*i,9.636-.461*i,.397,b);
  m.rect(-49.07,23.311,1.521,.309,b+.84);
  m.rect(-41.341,23.311,1.517,.307,b+.84);
  for(const px of [-48.81,-42.93]){
    plinth(m,px,20,.729,.847,-2.25,b-.477,0x968876);
    m.rect(px,20,.729,.847,b-.48);
  }
  plinth(m,x,z,8.677,.69,b-1.038,b-.46,0x9d907e);
  if(m.near){
    for(let i=0;i<6;i++)cap(m,x,15.603+i*1.269,9.01,.032,b+.021,0x8c8b80);
    for(let i=0;i<6;i++)cap(m,x+(i-2.5)*1.224,18.888,.032,8.179,b+.018,0x918976);
  }
}

const cx=-25.12,cz=10.584;
function balustrade(m,a,b,y){
  span(m,a,b,l=>{
    m.rect(0,0,l+.034,.158,y+1.114,y>12?y-.07:undefined);
    if(!m.near){front(m,0,0,l,y+.533,y+1.086,green);return;}
    plinth(m,0,0,l,.144,y+.981,y+1.086,green);
    plinth(m,0,0,l,.109,y+.088,y+.164,0x699d80);
    const n=max(1,Math.round(l/1.86));
    for(let j=0;j<n;j++){
      const x=l*((j+.5)/n-.5);
      plinth(m,x-l*.5/n,0,.111,.151,y-.018,y+1.045,chalk);
      front(m,x,0,l/n-.089,y+.164,y+.987,white,sign,uv(163,6,87,67));
    }
  });
}
function curvedRoom(m){
  const n=m.near?24:10;
  const p=(t,r,y)=>polar(cx,cz,y,r,PI*(.5+t));
  const at=(t,r)=>[p(t,r,0)[0],p(t,r,0)[2]];
  m.block(loop(17,i=>at(i/16,6.859)),12.52);
  m.block(loop(13,i=>at(i/12,7.93)),13.486,11.934);
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n;
    const wall=(r,y,t,c,texture=0,patch)=>m.face(p(a,r,y),p(b,r,y),p(b,r,t),p(a,r,t),c,texture,patch);
    const strip=(r,s,y,c)=>m.face(p(a,r,y),p(b,r,y),p(b,s,y),p(a,s,y),c);
    const pie=(r,y,c)=>m.tri([cx,y,cz],p(a,r,y),p(b,r,y),c);
    wall(6.538,7.043,7.563,chalk);
    wall(6.519,7.555,10.936,0xebf4f2,sign,uv(5+50*(i%3),58,45,77));
    wall(6.545,10.914,11.979,0xedeadf);
    if(m.near){
      const q=9-i;
      if(q>=0&&q<6)wall(6.583,10.978,11.926,white,sign,uv(4+(q>>1)*50+(q%2)*23,4,23,46,true));
    }
    strip(6.511,7.827,11.956,0xc8c5b8);
    wall(7.827,11.956,12.317,chalk);
    pie(7.827,12.317,0xb3b4a8);
    if(i%2===0&&m.near){
      const [x,z]=at(i/n,6.499);
      m.frame(x,z,i*PI/n,()=>{
        plinth(m,0,0,.278,.357,7.072,11.02,0xf0ede3);
        plinth(m,0,0,.384,.423,10.738,10.959,0xe1e0d3);
        plinth(m,0,0,.382,.438,7.11,7.724,0xe1e1d4);
      });
    }
    pie(9.423,7.08,0xd4d1c5);
    wall(9.423,6.551,7.08,0xc4c5b9);
    strip(9.404,10.719,6.488,edge);
    wall(10.719,6.06,6.488,0xe4dfcd);
    pie(10.719,6.06,0x999485);
    if(!m.near)continue;
    wall(10.764,5.993,6.094,chalk);
    wall(6.612,7.407,7.521,green);
    wall(6.626,10.824,10.958,edge);
    wall(7.884,12.151,12.288,0xe5e5dd);
    if(i%2===1){
      const [x,z]=at((i+.5)/n,6.498);
      plinth(m,x,z,.068,.075,7.542,10.847,edge);
    }
    if(i%2===0){
      const [x,z]=at(a,10.064);
      const [u,v]=at(b+1/n,10.064);
      span(m,[x,z],[u,v],l=>front(m,0,0,l,6.472,7.292,white,sign,uv(163,6,87,67)));
    }
  }
  for(let i=0;i<16;i++){
    if(i<8)balustrade(m,at(i/16,9.304),at((i+1)/16,9.304),7.08);
    if(m.near)balustrade(m,at(i/16,7.696),at((i+1)/16,7.696),12.324);
  }
  // The outer rectangular tread corners are behind the curved guard.
  for(let i=0;i<8;i++){
    const angle=PI*(.5+(i+.5)/16);
    m.frame(cx,cz,angle,()=>m.tread(7.676,0,3.192,2.077,7.08));
  }

  for(let j=0;j<6;j++){
    const [x,z]=at(.029+.186*j,8.427);
    plinth(m,x,z,.702,.713,-2,5.776,0xa59c8d);
    if(m.near)plinth(m,x,z,1.164,1.158,5.713,6.086,edge);
    if(m.near){
      for(let k=0;k<9;k++)plinth(m,x,z,.762,.756,1.589+.443*k,1.999+.443*k,0xb9ad9a);
      plinth(m,x,z,1.043,1.079,.924,1.542,0xa99d89);
    }
  }
  if(m.near){
    const x=cx-2.89,z=cz+3.01;
    radial(m,x,z,.064,.064,12.303,16.812,6,pipe);
    radial(m,x,z,.109,.109,16.8,16.934,7,0xb88c50);
    const flag=(u,v)=>[x+u,16.706-v-.08*u,z+.16*sin(3.8*u)];
    const rows=[[0,.104,0x345682],[.104,.136,white],[.136,.747,0xb53a39],[.747,.779,white],[.779,.883,0x345682]];
    for(const [a,b,c]of rows)for(let j=0;j<6;j++){
      const u=j*.27,v=u+.27;
      m.face(flag(u,a),flag(v,a),flag(v,b),flag(u,b),c);
    }
    const crest=(i,r,o=0)=>{const v=flag(.456+r*cos(i*TAU/10),.442+r*sin(i*TAU/10));v[2]+=.044+o;return v;};
    for(let j=0;j<10;j++){
      m.tri(crest(0,0),crest(j,.214),crest(j+1,.214),white);
      m.tri(crest(0,0,.024),crest(j,j%2?.092:.179,.024),crest(j+1,j%2?.179:.092,.024),0xb53a39);
    }
  }
}

function roomWing(m,x,z,w,d,y,t,count,doors=[]){
  plinth(m,x,z,w,d,y,t,0xd9d7ca);
  m.rect(x,z,w+.456,d+.455,t+.43);
  for(let i=0;i<4;i++){
    const l=i%2?d:w,s=i%2?w:d;
    const a=i*PI/2,[u,v]=turn(0,s/2,a);
    m.frame(x+u,z+v,a,()=>{
      const n=i%2?max(1,Math.round(d/3.369)):count;
      const faceWidth=l/n;
      const opaque=i===1&&w>30;
      if(opaque)return;
      for(let j=0;j<n;j++){
        const px=faceWidth*(j+.5-n/2),width=faceWidth-.469;
        const open=i===0&&doors.includes(j),base=open?y+.076:y+.619;
        front(m,px,.024,width,base,t-.295,white,sign,uv(5+(j%3)*50,58,45,77));
        if(!m.near)continue;
        plinth(m,px-width/2,.039,.126,.182,base,t-.159,chalk);
        plinth(m,px+width/2,.039,.126,.182,base,t-.159,chalk);
        if(faceWidth>2.11)plinth(m,px,.047,.076,.09,base,t-.247,pipe);
        plinth(m,px,.05,width+.21,.216,base-.096,base,open?shade:edge);
        plinth(m,px,.047,width+.12,.12,t-1.015,t-.924,pipe);
        if(open)for(const s of sides)plinth(m,px+s*.146,.145,.049,.08,y+.89,y+1.482,0xb09361);
      }
    });
  }
}
function roofWall(m,x,z,w,d,y){
  plinth(m,x,z,w,d,y,y+.431,chalk,0xb0b2a7);
  m.rect(x,z,w+.167,d+.182,y+1.284,y-.066);
  for(const side of sides){
    const zz=z+(d*.5-.136)*side;
    if(!m.near){
      plinth(m,x,zz,w,.159,y+.43,y+.923,edge);
      continue;
    }
    plinth(m,x,zz,w,.174,y+.428,y+.657,edge);
    plinth(m,x,zz,w,.176,y+.929,y+1.173,chalk);
    plinth(m,x,zz,w+.054,.276,y+1.142,y+1.201,edge);
    const n=Math.round(w/2.826);
    for(let j=0;j<=n;j++){
      const px=x+(w-.294)*(j/n-.5);
      plinth(m,px,zz,.228,.198,y+.609,y+1.033,chalk);
      plinth(m,px,zz,.347,.318,y+1.116,y+1.257,0xe2dfd0);
    }
  }
}
function wingDeck(m){
  const y=7.08;
  roomWing(m,-11.169,-4.963,27.856,20.466,4.464,10.381,8);
  roomWing(m,18.359,-.242,31.918,16.885,4.912,10.784,10);
  roomWing(m,-8.234,9.052,33.813,10.54,7.035,11.287,9,[2,4,7]);
  roomWing(m,14.65,9.18,12.536,15.241,7.011,11.723,4,[0]);
  // Bedrock under the rear rooms rises almost to window-sill level.
  plinth(m,-10.69,-5.182,26.551,19.782,-3.8,4.513,shade);
  plinth(m,18.129,-.349,31.727,16.096,-3.74,4.953,shade);
  roofWall(m,-11.08,-5.278,29.07,21.819,10.373);
  roofWall(m,18.621,-.476,33.027,17.941,10.769);
  roofWall(m,-8.128,9.441,35.201,13.722,11.271);
  roofWall(m,14.431,9.573,14.577,17.72,11.715);
  plinth(m,13.721,-2.298,5.878,3.76,11.178,12.373,edge);
  plinth(m,13.719,-2.294,6.226,4.087,12.309,12.568,0xadab9f);
  tread(m,-1.032,12.03,48.183,15.962,6.47,y,0xc4bbae,0xd9d4c9);
  plinth(m,-2.167,17.33,46.196,5.823,6.059,6.495,0xdbd3c3,0xbab7ab);
  for(let j=0;j<=9;j++){
    const x=-24.012+5.089*j;
    plinth(m,x,16.594,.71,.681,-2.1,5.907,0x9c907d,0xb4ab9b);
    if(m.near)plinth(m,x,16.594,1.12,1.198,5.904,6.087,0xbbafa0);
    if(m.near){
      plinth(m,x,16.594,.862,.856,3.122,5.86,0xbbafa0);
      plinth(m,x,16.594,1.246,.915,3.044,3.388,0xaa9f90);
    }
  }
  if(m.near)for(let i=0;i<=6;i++){
    const x=-23.027+5.067*i;
    plinth(m,x,15.884,.274,.342,7.071,11.324,0xf1ede2);
    m.rect(x,15.884,.296,.365,11.32);
    if(m.near)plinth(m,x,15.884,.567,.526,10.936,11.282,edge);
  }
  if(m.near){
    for(let j=0;j<10;j++){
      const x=-22.852+4.56*j;
      front(m,x,20.291,4.57,6.486,7.077,white,sign,uv(163,8,87,65));
    }
    for(let i=0;i<38;i++)cap(m,-24.43+i*1.241,18.087,.031,3.433,7.093,0xb9b8af);
    for(const j of [2,6,10,14,18]){
      plinth(m,-18.55+1.51*j,16.249,.377,.428,10.868,11.018,0xac9b72);
      plinth(m,-18.55+1.51*j,16.249,.312,.347,10.794,10.864,0xe6dfc5);
    }
  }
  balustrade(m,[-25.135,19.888],[4.867,19.805],y);
  balustrade(m,[8.77,19.805],[22.899,19.805],y);
  balustrade(m,[22.899,19.805],[22.899,8.302],y);
  const z=20.011;
  if(!m.near)m.face([4.85,7.08,z],[8.79,7.08,z],[8.79,6,z+3.419],[4.85,6,z+3.419],edge);
  if(m.near)for(let i=0;i<6;i++){
    const h=y-.18*(i+1);
    tread(m,6.824,z+.284+.568*i,3.952,.569,5.46,h,0xa79e87,0xe0dccc);
    if(m.near)cap(m,6.814,z+.519+.568*i,3.869,.045,h+.017,0xaca89f);
  }
  if(m.near)for(const x of [4.915,8.738]){
    const a=[x,8.153,19.811],b=[x,7.052,23.587];
    bar(m,a,b,.188,edge);
    m.rect(x,21.653,.193,3.849,8.269);
    for(let i=0;i<4;i++){
      const p=mix(a,b,i/3);plinth(m,p[0],p[2],.193,.219,5.824,p[1],chalk);
    }
  }
  tread(m,10.346,25.201,11.599,3.574,5.623,6,0xc4bbaf,edge);
  for(const x of [4.643,16.036])balustrade(m,[x,23.476],[x,26.893],6);
  balustrade(m,[4.617,26.9],[16.041,26.9],6);
  balustrade(m,[8.738,23.483],[16.037,23.483],6);
  for(const x of [5.572,14.773])plinth(m,x,25.165,.693,.749,-2.667,5.69,0x9d917f);
}


function entrance(m){
  const z=3.211,w=3.71,y=4.2;
  tread(m,-46.436,z,1.952,w,3.671,y);
  if(!m.near){
    m.face([-45.46,y,z-w/2],[-45.46,y,z+w/2],[-36.50,7.08,z+w/2],[-36.50,7.08,z-w/2],edge);
    for(const s of sides){
      const v=z+w/2*s;
      m.tri([-45.46,y,v],[-36.5,7.08,v],[-36.5,y,v],shade);
    }
  }
  if(m.near)for(let j=0;j<18;j++){
    const px=-45.2105+.496*j,t=y+.16*(j+1);
    tread(m,px,z,.497,w,3.613,t,0xb5ac9e,0xe4e0d4);
    if(m.near)cap(m,px-.209,z,.041,w-.06,t+.019,0x8d8c7d);
  }
  for(const s of sides){
    const v=z+(w/2-.087)*s;
    const a=[-45.55,5.164,v],b=[-36.439,8.132,v];
    bar(m,a,b,.113,green);
    m.rect(-41.01,v,9.192,.164,8.15);
    if(m.near){
      bar(m,[a[0],a[1]-.41,v],[b[0],b[1]-.41,v],.054,green);
      for(let j=0;j<=8;j++){
        const t=mix(a,b,j/8);
        plinth(m,t[0],v,.077,.092,t[1]-1.173,t[1]+.021,green);
      }
    }
  }
  plinth(m,-30.766,5.844,11.529,9.496,4.066,7.057,0x988d7f,0xd2cdc2);
  m.tread(-30.766,5.844,11.536,9.496,7.08);
  balustrade(m,[-36.391,1.287],[-25.159,1.287],7.08);
  balustrade(m,[-36.398,4.99],[-36.398,10.485],7.08);
  balustrade(m,[-36.398,10.485],[-34.337,10.58],7.08);
  const x=-25.244;
  plinth(m,x,3.017,.327,2.43,7.03,10.317,0x8d8c7b);
  m.rect(x,3.017,.409,2.442,10.317);
  if(!m.near)return;
  m.frame(x-.171,3.017,PI/2,()=>{
    front(m,0,.014,2.216,7.122,10.231,white,sign,uv(55,58,45,77));
    for(const s of [-1.137,0,1.137])plinth(m,s,.054,.071,.082,7.124,10.244,chalk);
    for(const s of sides)plinth(m,.161*s,.128,.057,.112,8.071,8.684,0xac925e);
    plinth(m,0,.174,2.469,.692,10.273,10.474,0xc7c4b2);
  });
}

function woodlandGroup(m){
  // Small painted garden figures in the rocks beside the steps. The forms
  // are simplified to carved silhouettes with no facial or moving detail.
  if(!m.near)return;
  for(const [k,p]of [[-44.024,11.455,4.921,1.327,1.215,.435],[-41.143,9.14,5.14,1.861,1.124,.606],
    [-38.857,8.963,5.34,1.763,1.232,.415],[-40.118,12.38,4.796,1.268,.842,.621]].entries()){
    splitStone(m,p[0],p[1],p[2]-.6,p[3],p[4],p[5]+.6,k+2);
  }
  m.block([[-45.334,11.719],[-42.964,7.534],[-37.108,7.254],[-37.088,12.727],[-41.066,13.372],[-44.566,12.703]],7.37);
  for(let j=0;j<3;j++){
    const x=-42.384,z=12.414-.334*j;
    plinth(m,x,z,1.337,.35,3.871,4.271+j*.14,edge);
  }
  for(const [i,[x,z,h,scale]]of [[-44.04,11.387,5.12,.827],[-41.064,9.117,5.45,.826],
    [-39.162,8.946,5.362,.831],[-40.05,12.354,5.046,1.076]].entries()){
    m.frame(x,z,(i===3?1.513:.36)+i*.201,()=>{
      const color=i===3?0x825232:0xae3430;
      for(const side of sides)radial(m,.164*side,0,.114,.144,h-.306,h+.467,6,i===3?color:0x315c4b);
      m.ring(0,0,.311,.212,h+.355,.242,.187,h+scale, color,7);
      const t=h+scale+.168;
      lobe(m,0,t,.018,.338,.248,.282,i===3?0xcbaa61:0x589365,i,8);
      radial(m,0,0,.279,.238,t-.169,t-.086,8,0xd7dfcc);
      for(const side of sides){
        const b=[.387*side,t-.369+side*.147,.33];
        bar(m,[.213*side,t-.284,0],b,.151,color);
        radial(m,b[0],b[2],.092,.087,b[1]-.019,b[1]+.117,5,0xc6ad6c);
      }
      if(!i){
        lobe(m,0,h+.492,.339,.31,.388,.086,0xd7ae4c,3,7);
        plinth(m,0,.324,.104,.086,h+.69,h+1.533,0x4a3c2d);
        radial(m,0,.416,.118,.088,h+.451,h+.56,7,0x4a392a);
      }
      if(i===1)radial(m,0,.42,.283,.201,h+.407,h+.801,8,0x609797,0xdde5d9);
      if(i===2)bar(m,[.413,h+.79,.27],[0,h+.871,.189],.058,0xd8b264);
      if(i===3)bar(m,[0,t,.24],[.239,t,.777],.096,0xd7b061);
    });
  }
  for(const [a,b]of [[[-45.756,11.334],[-43.541,13.37]],[[-43.541,13.37],[-40.381,13.794]],[[-40.381,13.794],[-37.11,13.41]]]){
    span(m,a,b,l=>{
      m.rect(0,0,l+.095,.124,5.03);
      for(const s of sides)radial(m,s*l*.493,0,.063,.063,3.784,4.926,5,green);
      const p=i=>[(i/6-.5)*l,4.867-.226*sin(PI*i/6),0];
      for(let i=0;i<6;i++)bar(m,p(i),p(i+1),.037,pipe);
    });
  }
}

function mokranBank(m){
  bed(m,[
    [46,4.414,17.866,2.76,8],[35,3.962,19.914,2.01,5.46],[27,3.214,21.606,2.34,5.77],
    [21,2.936,24.135,2.67,4.8],[16,1.96,25.324,2.017,5.24],[13,1.707,26.66,2.98,4.71],
    [8,1.568,27.73,2.19,4.35],[3,1.134,29.425,2.74,4.33],[-1,1.097,29.91,2.16,5.33],
    [-8,.947,30.449,2.81,6.54],[-13,.903,31.309,2.69,6.35],[-16,.558,32.059,2.064,5.67],
    [-23,.429,32.477,3.147,5.71],[-26,.247,33.012,2.79,6.417],[-30,.214,32.982,2.33,6.432],
    [-35,.202,33.581,2.758,6.109],[-39,.118,34.231,3.14,6.42],[-43,.102,34.521,3.613,6.77],
    [-49,.027,34.511,2.817,6.15],[-53,.021,33.559,2.658,6.087],[-56,-.056,33.062,2.961,6.392],
    [-62,-.134,32.453,3.297,5.65],[-67,-.276,32.84,2.989,6.087],[-71,-.563,31.347,3.117,6.594],
    [-76,-.938,27.693,2.854,6.577],[-84,-1.631,24.831,2.421,7.018],[-92,-2.874,21.653,3.256,6.956]
  ],103,true);
  for(const [k,[x,z,y,w,d,h]]of [
    [32,27,1.67,5.51,5.91,5.69],[21,30,1.69,3.21,3.93,4.59],[13,32,1.32,4.61,3.84,3.12],
    [2,35,1.53,4.789,4.21,2.983],[-7,39,1.261,5.174,5.3,4.176],[-12,35,.411,3.41,2.89,2.71],
    [-23,38,.512,3.82,4.017,4.916],[-26,34,.197,2.213,1.612,1.33],[-30,40,.901,4.574,5.388,3.516],
    [-38,37,.528,3.031,2.683,1.763],[-46,40,.331,3.697,3.182,2.491],[-49,37,-.08,1.423,1.424,1.544],
    [-18,24,.32,4.511,4.977,3.24],[-26,25,.56,3.261,2.85,1.826],
    [-32.93,29.77,-.04,2.738,2.273,2.424],[-39.18,25.368,.37,2.267,2.052,1.772],
    [-42.87,23.781,.529,2.342,2.164,2.923],[-49.911,22.031,.44,2.728,2.249,3.36],
    [-54.88,21.783,.51,3.095,3.311,3.163],[-62,38,-.34,2.578,3.016,1.397],[-66,38,-.455,3.699,3.6,2.302],[-74,42,-.111,5.727,4.6,3.573],[-52.67,40,-.458,3.207,4.109,3.699],
    [-62,19.662,-.57,4.991,5.556,4.331],[-72,36,-.06,3.663,3.01,2.236],
    [-68,24,-.48,2.316,1.788,1.673],[-74.32,23.991,-.59,4.262,3.734,1.84],
    [-81,36,-.771,3.671,3.366,5.244],[-93,14,-1.774,4.106,4.167,3.767],
    [1.21,20.41,.322,3.713,3.395,3.479],[20.77,14.346,2.611,4.54,7.448,3.013],
    [24.854,12.913,2.135,6.584,7.213,3.657],[33.59,8.283,1.692,6.331,7.19,3.141]
  ].entries())if(m.near||!(k%3))splitStone(m,x,z,y,w,d,h,11+k);
  if(m.near)for(let j=0;j<7;j++){
    const x=-32.41+4.912*j;
    plinth(m,x,21.131,4.92,3.041,-4.731,1.109,0xa5a092,0xaca594);
    if(m.near)front(m,x,22.676,4.899,-.824,1.139,0xcfc6b1,slab,chips);
  }
  for(const [k,[x,z,y,h,pine]]of [
    [-39.86,13.712,3.731,8.612,true],[-44.229,10.03,4.09,6.99,true],[-41.142,-4.598,4.083,8.892,true],
    [-54.476,-5.136,4.019,8.347,false],[-33.462,-7.851,4.141,11.216,true],[-29.211,-7.723,4.081,7.631,false],
    [-59.165,10.122,4.008,11.17,true],[-63.494,9.65,3.61,10.961,false],[-68.736,7.296,2.91,12.619,true],
    [-1.873,23.986,.829,4.473,true],[-22.29,22.347,.763,5.794,false],[-34.102,22.689,-.051,3.821,false],
    [-68.993,58.719,4.163,10.86,true],[-77.622,55.873,4.124,9.957,true],[-84.561,56.738,4.105,11.347,true],
    [-31.114,47.622,6.147,8.567,false],[-21.998,45.867,4.483,9.518,true],[-10.094,43.98,4.223,9.884,false],
    [5.123,38.289,6.767,10.436,true],[15.73,38.9,11.491,10.73,false]
  ].entries())if(m.near||k%2===0)tree(m,x,z,y,h,k+21,pine,k<15);
  grove(m,[
    [-86,11,-1.4],[-78,15,-1.6],[-72,17,-.56],[-64,13,4],[-62,15,4],[-58,-9,4],[-38,-8,4],
    [-32,-21,4.9],[-23,-24,5.9],[-13,-22,5.4],[-9,-23,6.5],[-4,-28,8],[4,-22,4.9],[11,-19,5.3],
    [19,-17,4],[27,-20,4.9],[37,-15,4],[-84,40,.3],[-81,43,.9],[-73,40,-1],[-70,41,.25],[-94,36,-2.8],
    [-76,39,-1.7],[-44,53,6.4],[-41,49,3.5],[-34,44,2.1],[-29,47,6.1],
    [-21,48,6.3],[-23,43,4],[-16,46,3.5],[-8,42,2.1],[-3,38,-.61],[2,45,15],[6,41,11.6],
    [12,44,18.5],[18,40,16.8],[24,38,16.5],[30,35,12.7],[37,32,13.6],[43,28,14.7],[48,24,13.8],[53,28,17.6]
  ],134,12.798);
  if(m.near){
    for(const [k,[x,z,y,h]]of [[-46.58,9.731,4.103,.448],[-33.618,-7.643,4.119,.844],[-36.524,-2.97,4.51,.864],
      [-42.36,9.35,4.272,.81],[-38.14,10.74,4.61,.966],[-36.215,11.69,4.371,.944],[-77.675,56.347,4.334,.931]].entries())
      thicket(m,x,z,y,h,k+114,k%3===0);
  }
}

export function mokranHouse(m){
  ironCrossing(m);
  belvedere(m);
  curvedRoom(m);
  wingDeck(m);
  entrance(m);
  woodlandGroup(m);
  mokranBank(m);
}


// Yangji. The second photographed crossing has two pale bows under a
// level deck. The petal railing is visible in a winter view of the route.
function flowerRail(m,s){
  const z=1.312*s,b=6.8,end=11.603,n=11,step=2*end/n;
  const paint=0xca5b37,orange=0xd57442,lip=0x9e452e;
  if(!m.near){
    front(m,0,z,2*end,7.225,7.81,paint);
    return;
  }
  m.rect(0,z,2*end+.226,.216,b+1.37);
  for(let i=0;i<=n;i++){
    const x=step*i-end,edge=i===0||i===n,r=edge?.188:.097;
    plinth(m,x,z,r,r,b-.271,b+1.075,paint,orange);
    plinth(m,x,z,r+.045,r+.052,b-.057,b+.139,lip,paint);
    plinth(m,x,z,r+.047,r+.055,b+1.046,b+(edge?1.197:1.115),orange,0xe89663);
    if(edge){
      radial(m,x,z,.152,.152,b+1.153,b+1.23,8,0xba532d,0xe19b6d);
      radial(m,x,z,.106,.106,b+1.217,b+1.283,8,paint,orange);
    }
  }
  bar(m,[-end,b+1.018,z],[end,b+1.018,z],.084,orange);
  for(const y of [.15,.815])bar(m,[-end,b+y,z],[end,b+y,z],.052,paint);
  for(let i=0;i<n;i++){
    const x=(i+.5)*step-end;
    for(const v of [-1,0,1]){
      bar(m,[x+v*.766,b+.156,z],[x+v*.766,b+.806,z],.037,lip);
      if(v)bar(m,[x+.589*v,b+.158,z],[x+.914*v,b+.81,z],.036,paint);
    }
    // Two pierced rosettes per bay. Coloured ribbons let light through.
    for(const u of [-.371,.371]){
      const petal=(j,r)=>{
        const a=j*TAU/24,d=r+.061*cos(4*a);
        return [x+u+cos(a)*d,b+.481+sin(a)*d,z+s*.037];
      };
      for(let j=0;j<24;j++){
        m.face(petal(j,.265),petal(j+1,.265),petal(j+1,.201),petal(j,.201),j%6<3?orange:paint);
      }
      for(const v of sides){
        const a=[x+u+.15,b+.481+.15*v,z+.03*s],q=[x+u-.15,b+.481-.15*v,z+.03*s];
        bar(m,a,q,.047,orange);
      }
    }
  }
}
function archSpan(m){
  const end=11.603,r=10.893,b=6.8,n=m.near?22:10;
  const steel=0x77847f,silver=0xabb6b3,channel=0x9ca6a0;
  tread(m,-.004,.004,2*end,2.981,b-.253,b,steel,0xb1afaa);
  for(const s of sides){
    flowerRail(m,s);
    const z=s*1.27;
    const p=(i,v=0,w=0)=>{
      const a=2*i/n-1;
      return [a*r,b-.813-3.598*a*a+v,z+s*w];
    };
    for(let i=0;i<n;i++){
      const web=(d,h,w,c)=>m.face(p(i,d,w),p(i+1,d,w),p(i+1,h,w),p(i,h,w),c);
      const flange=(d,w,c)=>m.face(p(i,d,-w),p(i+1,d,-w),p(i+1,d,w),p(i,d,w),c);
      web(-.203,.207,.128,silver);
      web(-.203,.207,-.128,steel);
      flange(.207,.195,0xc6cec4);
      flange(-.203,.195,0x536860);
      if(m.near){
        web(-.213,-.153,.199,channel);
        web(.146,.211,.199,0xd4dad1);
        web(-.201,-.153,-.199,steel);
      }
      if(!(i%2)){
        const [x,y]=p(i);
        plinth(m,x,z,.207,.277,y+.166,b-.274,channel,steel);
        if(m.near){
          plinth(m,x,z,.3,.354,y+.14,y+.319,silver);
          plinth(m,x,z,.351,.346,b-.763,b-.568,steel);
          if(i>=2&&i<=n-2&&abs(x)>4.12){
            bar(m,p(i,.18,-.001),[x-Math.sign(x)*1.93,b-.46,z],.158,channel);
          }
        }
      }
    }
    plinth(m,0,z,23.692,.306,b-.579,b-.212,steel,silver);
    plinth(m,s*11.027,.002,1.633,3.418,-1.195,2.627,0x817b6e,0x999280);
    plinth(m,s*11.059,.004,1.877,3.601,2.173,2.586,shade,edge);
    if(m.near){
      plinth(m,0,z,23.738,.414,b-.591,b-.514,channel);
      plinth(m,0,1.496*s,23.281,.061,b-.253,b+.048,edge);
      plinth(m,0,1.436*s,23.286,.145,b+.023,b+.126,0xc55c39);
      for(let j=0;j<11;j++){
        const x=r*((j+.5)/11-.5)*2;
        for(const v of sides){
          const t=b-(v>0?.45:.338),z1=z+.172*s;
          front(m,x+v*.846,z1,.078,t-.03,t+.03,0x556563);
        }
      }
    }
  }
  if(!m.near)return;
  for(let j=0;j<=11;j++){
    const x=(j/11*2-1)*r,y=b-.868-3.598*(x/r)**2;
    plinth(m,x,0,.221,2.726,b-.571,b-.209,steel);
    plinth(m,x,0,.209,2.605,y-.116,y+.096,channel);
    if(j<11){
      const t=x+r*2/11;
      for(const s of sides)bar(m,[x,b-.43,1.171*s],[t,b-.43,-1.171*s],.106,steel);
    }
  }
  for(let i=0;i<52;i++){
    const u=(i+.5)/52*2*end-end;
    cap(m,u,.009,end/26-.018,2.721,b+.013,tint(0xe4ded2,.84+.155*value(i)),slab,grain);
  }
}
function abutments(m){
  // Pads widen onto the bank. The public path bends before the first
  // pier. Keep the mapped centre clear all the way around both bends.
  const level=6.8;
  const face=(x,z,w,d,s)=>{
    tread(m,x,z,w,d,-1.41,level,0x989185,0xc1bcac);
    if(!m.near)return;
    const n=s===1?5:7,k=5;
    for(let j=0;j<k;j++)for(let i=0;i<n;i++){
      const u=x+w*((j+.5)/k-.5),v=z+d*((i+.5)/n-.5);
      cap(m,u,v,w/k-.035,d/n-.033,level+.018,tint(0xe0d8c5,.91+.08*nudge(7*i+j)),slab,j%2?grain:seam);
    }
    m.frame(x-s*(w*.5+.011),z,s*PI/2,()=>{
      for(let i=0;i<4;i++)front(m,(i-1.5)*d*.25,0,d*.25,1.122,6.576,0xddd2c1,slab,cut);
      plinth(m,0,0,d+.065,.228,6.584,6.755,edge,chalk);
    });
  };
  face(-17.212,-3.138,11.225,9.323,-1);
  face(15.736,2.081,8.283,7.212,1);
  for(const [a,b]of [
    [[-22.771,1.382],[-11.569,1.382]],[[-11.679,-1.426],[-11.679,-7.668]],
    [[-11.679,-7.668],[-17.767,-7.668]],[[11.734,-1.395],[18.869,-1.395]],
    [[11.741,1.477],[11.741,5.565]],[[11.741,5.565],[17.318,5.565]]
  ]){
    span(m,a,b,l=>{
      m.rect(0,0,l+.079,.291,8.118);
      plinth(m,0,0,l,.209,level-.072,level+.299,shade,edge);
      if(!m.near)return;
      const n=Math.ceil(l/1.993);
      plinth(m,0,0,l,.097,level+.918,level+1.035,0xc86440,0xe59257);
      for(let j=(a[1]===-7.668||a[1]===5.565?1:0);j<=n;j++){
        const x=(j/n-.5)*l;
        plinth(m,x,0,.174,.183,level+.211,level+1.104,0xb35e39);
        plinth(m,x,0,.231,.238,level+1.036,level+1.139,0xc56c46);
        if(j<n)bar(m,[x,level+.565,.005],[x+l/n,level+.565,.005],.072,0xbc6841);
      }
    });
  }
}

function yangjiBank(m){
  // The 10 m elevation grid ends its lowered bank short of the next rise.
  // Extend the upper reach along the mapped stream until both wet edges
  // enter the hillside. Keep the last tangent shared at the bend.
  bed(m,[
    [11.429,13.061,-105.798,2.377,5.481],[10.841,12.823,-100.614,2.165,5.692],
    [9.844,12.118,-95.234,3.177,6.224],[9.11,11.696,-85.99,2.75,5.991]
  ],572);
  // The nose of the channel disappears through a broken line of blocks.
  for(const [k,[x,z,y,w,d,h]]of [
    [8.356,-100.367,12.364,3.432,3.156,2.732],[13.799,-99.732,12.133,2.664,3.758,2.152],
    [15.616,-95.318,11.869,3.488,3.842,3.792],[4.273,-94.123,11.598,2.965,3.77,2.163],
    [7.182,-90.41,11.165,1.781,1.474,1.777],[13.463,-86.679,10.862,2.255,2.961,2.199],
    [3.834,-83.475,10.624,3.672,3.116,2.683],[12.931,-80.916,10.319,1.881,2.747,1.817],
    [6.438,-78.682,10.282,1.227,1.345,1.147],[15.416,-77.419,10.243,3.214,3.325,3.638]
  ].entries())if(m.near||k<2)splitStone(m,x,z,y,w,d,h,k+1429);
  bed(m,[
    [9.11,11.696,-85.99,2.75,5.991],[8.376,10.616,-76.746,2.052,6.614],[7.835,9.642,-68.73,2.43,4.71],
    [6.466,8.524,-60.607,3.762,5.72],[4.943,8.18,-53.458,3.28,7.87],[4.823,7.929,-47.528,2.202,5.269],
    [3.525,7.126,-44.438,2.639,5.344],[3.88,6.524,-39.735,1.983,7.159],[3.234,6.217,-35.777,2.786,6.6],
    [3.36,5.9,-30.22,3.499,5.884],[2.274,5.21,-25.426,2.323,5.286],[.92,4.471,-22.428,2.006,4.39],
    [1.321,4.119,-17.463,3.574,6.36],[1.2,4.08,-13.06,3.449,6.988],[.713,3.473,-10.192,2.08,4.527],
    [.251,3.167,-7.521,2.914,5.453],[-.211,3.024,-4.147,3.467,4.149],[-1.008,2.891,-.271,3.37,5.578],
    [-1.357,2.723,3.973,3.002,4.436],[-.69,2.588,7.162,2.639,5.816],[-1.154,1.871,9.425,1.98,4.777],
    [-2.785,1.716,13.099,2.368,6.051],[-2.904,1.109,16.777,2.77,5.882],[-3.146,.68,21.038,3.551,5.986],
    [-3.76,.48,25.706,3.607,6.581],[-4.408,.391,29.516,2.939,5.991],[-4.963,-.459,32.144,1.792,5.515],
    [-4.757,-.841,36.127,2.616,6.777],[-4.196,-1.151,40.793,3.618,6.625],[-4.03,-1.451,45.591,4.411,6.784],
    [-4.476,-1.799,51.682,2.589,6.477],[-6.998,-2.483,55.716,2.026,5.964],[-7.33,-3.314,61.08,3.039,7.118],
    [-8.524,-3.735,67.87,3.812,7.155],[-8.901,-4.526,74.88,2.289,6.754],[-9.732,-5.27,82.535,2.773,5.891]
  ],337);
}
export function yangjiSpan(m){
  archSpan(m);
  abutments(m);
  yangjiBank(m);
  yangjiRidge(m);
}

// Oblique sheets of exposed granite. A shallow recess between courses
// and a broken upper edge keep the distant river walls from reading as
// vertical shelves. Cut the sparse, dark seams into separate ribbons.
function crag(m,x,z,y,rx,rz,h,heading,k,stop=false){
  const n=m.near?9:5;
  const color=[0xc0b6a5,0xa69c8f,0xc8c1b5,0xd2beac,0xb3afa5][k%5];
  m.frame(x,z,heading*DEG,()=>{
    const offset=rx*nudge(13*k)*.27;
    const row=(t,l,f,shift,amp)=>loop(n,i=>{
      const a=(i+.328*nudge(k))*TAU/n;
      const g=.972+.143*nudge(17*k+i),v=.829+.244*value(71*k+i);
      return [l*rx*g*cos(a)+offset*t,
        y+h*(t+amp*nudge(i+31*k)+.111*t*cos(a)),
        rz*(sin(a)*v*f+shift)];
    });
    const foot=row(-.82,1.14,1.14,.039,.095),edge=row(.226,1.05,1.07,.04,.126);
    const joint=row(.574,.92,.977,-.145,.103),shadow=row(.592,.864,.88,-.158,.103);
    const lift=row(.635,.954,.86,-.134,.103),ledge=row(.891,.75,.633,-.236,.072);
    const top=row(.985,.437,.391,-.287,.039);
    const band=(a,b,mult,detail)=>{
      for(let j=0;j<n;j++){
        const i=(j+1)%n,c=tint(color,mult*(.987+.11*nudge(k+19*j)));
        m.face(a[j],a[i],b[i],b[j],c,m.near?slab:0,(k+j)%2===0?grain:seam);
        if(detail&&value(k+j)>.488){
          const p=(u,v)=>{
            const r=mix(mix(a[j],b[j],v),mix(a[i],b[i],v),u);
            r[0]*=1.014;r[2]*=1.017;return r;
          };
          const t=.661+.22*nudge(k*7+j),v=.804+.17*nudge(13*k+j);
          m.tri(p(.36,.04),p(t,v),p(t+.023,v-.017),tint(c,.604));
          m.tri(p(t,v),p(t+.047,v+.008),p(t-.071,.991),tint(c,.664));
        }
      }
    };
    if(stop&&m.near)m.rect(0,0,rx*1.852,rz*1.685,y+h*.988);
    if(m.near){
      band(foot,edge,.648,false);band(edge,joint,.848,true);band(joint,shadow,.636,false);
      band(shadow,lift,.711,false);band(lift,ledge,1.029,true);band(ledge,top,1.059,false);
    }else{
      band(foot,joint,.755,false);band(joint,top,1.018,false);
    }
    const c=[offset,y+h*1.046,-.26*rz];
    for(let j=0;j<n;j++)m.tri(top[j],top[(j+1)%n],c,tint(color,1.125),slab,grain);
  });
}
function yangjiRidge(m){
  // Outcrops on both sides of the stream frame the upstream opening.
  const cliffs=[
    [36,-41,6,11.5,8.7,20,72],[32,-28,5.65,7.541,7.38,12.39,62],[21,-36,4.782,6.763,5.167,9.832,49],
    [46,-60,7.94,16.43,9.71,24.894,76],[29,-67,8.15,9.336,7.886,17.74,84],
    [-28,-58,4.511,12.663,10.673,17.287,-41],[-14,-47,7.436,6.15,5.41,8.937,-63],
    [-2,-76,9.515,7.314,5.461,9.516,-56],[-33,19,1.054,11.659,8.411,10.85,-79],
    [-22,37,-2.45,9.832,7.216,11.492,-125],[-31,52,-3.529,12.736,9.527,14.416,-108],
    [21,44,-1.35,11.838,11.673,14.378,134],[13,63,-1.972,12.567,8.514,12.183,102],
    [56,29,7.284,16.847,10.191,21.706,86],[44,23,5.637,11.544,8.972,14.278,113],
    [-59,-29,6.432,8.612,13.241,13.413,-83],[-50,-9,5.483,10.871,6.167,9.481,-76],
    [24,-11,5.231,8.488,6.765,9.726,21],[14,-15,3.547,4.947,6.512,6.792,39]
  ];
  for(const [i,p]of cliffs.entries()){
    if(m.near||!(i%2))crag(m,...p,312+i,true);
  }
  for(const [i,[x,z,w,d,y,h]]of [
    [-5.381,-6.643,2.281,2.533,2.752,1.93],[-8.623,-8.375,2.746,3.613,2.337,4.195],
    [5.121,-6.773,2.385,2.671,2.318,2.113],[6.461,-10.193,3.251,2.454,3.193,2.269],
    [9.394,-7.393,3.737,3.716,2.805,3.471],[10.302,-2.727,2.341,2.858,1.572,3.806],
    [6.873,5.546,3.323,2.581,2.077,2.568],[11.893,8.878,4.271,2.888,1.387,5.102],
    [4.272,8.427,2.72,2.692,1.88,2.693],[2.346,12.117,1.716,2.224,1.466,2.187],
    [4.881,16.785,3.434,5.367,.717,5.146],[-9.641,4.916,3.879,3.947,2.183,2.943],
    [-13.171,6.193,4.17,4.107,1.652,5.244],[-7.89,9.224,2.646,2.176,1.829,2.73],
    [-10.51,14.115,4.641,4.073,.832,5.242],[-15.425,21.462,5.26,6.314,-.144,6.213],
    [13.878,22.973,5.244,7.821,-.158,7.482],[12.859,30.113,5.911,5.355,-1.431,8.354],
    [-13.177,-13.516,4.281,3.312,2.612,5.731],[-9.307,-21.348,5.84,6.38,4.014,7.892],
    [-15.92,-27.916,7.43,5.66,5.487,8.385],[14.653,-26.611,6.711,6.432,4.627,7.391],
    [-10.775,-36.323,6.632,5.17,5.618,8.376],[19.562,-47.992,7.328,8.512,7.292,8.465]
  ].entries()){
    if(m.near||!(i%5))splitStone(m,x,z,y,w,d,h,i+617);
    if(m.near&&i>=14)m.rect(x,z,w*1.419,d*1.366,y+h*.855);
  }
  if(!m.near)return;
  // A shallow thread of water leaves most of the coarse bed visible.
  for(let j=0;j<40;j++){
    const z=-71.64+3.437*j,y=2.63-.1023*z;
    if(abs(z)<5)continue;
    const x=-.599-.1124*z;
    for(const s of sides){
      const k=j*6+s+944,r=.64+value(k)*1.649;
      splitStone(m,x+s*(4.077+value(k+44)*2.651),z,y-.222,r,r*(.676+.812*value(k+18)),
        r*(.747+.544*value(k+2)),k,.51);
      if(value(k+937)>.393){
        const w=.413+.88*value(j+427);
        splitStone(m,x+s*(1.781+value(k*6)*1.872),z-1.387,y-.394,w,w*.864,w*1.119,k+110);
      }
    }
  }
  for(const [i,[x,z,y,h]]of [
    [-7.814,-2.33,2.31,3.195],[8.344,1.82,2.27,2.9],[-3.912,2.783,2.53,1.17],
    [2.162,-3.427,2.918,1.183],[.937,.473,2.741,.676],[-1.944,-6.426,2.953,.491],
    [.277,6.821,2.342,.512],[-4.329,-12.16,3.72,1.272],[-3.961,-19.28,4.118,2.117]
  ].entries())splitStone(m,x,z,y,h*1.222,h*.971,h,762+i);
  for(const [i,[x,z,y,h,pine]]of [
    [-25.06,3.71,5.599,11.45,true],[-29.432,1.735,6.19,9.833,false],[-34.24,-4.268,6.941,12.34,true],
    [-19.237,-16.77,5.75,9.484,false],[-25.43,-29.216,9.44,11.54,true],
    [16.683,-8.12,6.289,9.517,true],[24.446,-6.662,6.74,11.187,false],[30.231,-4.94,8.279,11.527,true],
    [17.125,11.51,6.232,10.375,false],[21.42,14.44,5.958,11.577,true],[31.23,16.413,7.112,12.964,true],
    [7.814,29.902,.019,9.938,true],[-17.686,16.983,2.66,10.61,true],[-15.361,11.78,3.953,9.078,false]
  ].entries())tree(m,x,z,y,h,503+i,pine);
  grove(m,[
    [-48,-21,11.4],[-40,-15,9.8],[-39,-12,9.3],[-31,-3,6.7],[-28,-.5,6.6],[-17,6,5.8],
    [-13,15,2.071],[-21,11,4.9],[-27,9,5],[-42,6,7.1],[-35,3,6.5],[-32,-34,11],[-25,-26,9],
    [-22,-22,8.1],[-17,-17,6.2],[-13,-17,2.6],[-13,-22,5.3],[-11,-29,4.5],[-20,-39,10.1],
    [-9,-48,7.6],[-16,-54,10.2],[-5,-66,8.5],[-4,-81,11.5],[16,-7,6.8],[20,-5,6.4],
    [24,-6,6.62],[30,-3,7.9],[32,-11,11.4],[21,-22,6.1],[19,-15,6.2],[16,-29,4.4],[23,-41,8.3],
    [25,-47,9.4],[21,-52,8.8],[23,-65,10.4],[17,-73,8.2],[25,-80,11.3],[15,11,6.4],
    [23,14,6.6],[29,17,6.9],[35,17,9.2],[41,11,11.5],[49,8,17.5],[54,4,18.9],
    [59,-3,21.8],[58,-11,24.1],[60,-19,26.2],[65,-31,29.1],[56,-47,22.5],
    [-19,24,0],[-21,16,2],[-14,34,-3.8],[-16,45,-3.4],[-23,54,-3],[-25,63,-4.1],
    [-24,71,-4.8],[10,20,1.1],[9,27,-.3],[7,35,-.7],[9,42,-.8],[9,49,1.8],
    [6,53,-.4],[6,61,-1.9],[6,68,2.5]
  ],925,13.591);
}

// Kuryongdae ascent. This is a walkable stretch of the recorded trail,
// not a relocation of the summit. The falls are a neighbouring model.
const lookout=62.02;
const upper=[-21.848,-94.729],bend=[-6.697,-90.091],lower=[20.753,-77.077];
function handrail(m,a,b,y,t,base=true){
  const dark=0x636762,steel=0xa4a6a0;
  span(m,a,b,l=>{
    if(base)m.rect(0,0,l+.127,.205,max(y,t)+1.194);
    if(!m.near){
      m.face([-l/2,y+.692,0],[l/2,t+.692,0],[l/2,t+1.074,0],[-l/2,y+1.074,0],dark);
      return;
    }
    const n=Math.ceil(l/1.743),p=(i,h)=>[l*(i/n-.5),y+(t-y)*i/n+h,0];
    for(const h of [.423,.684,1.034]){
      bar(m,p(0,h),p(n,h),h>1?.088:.046,h>1?steel:dark);
    }
    for(let i=0;i<=n;i++){
      if(!i&&!base)continue;
      const [x,h]=p(i,0);
      radial(m,x,0,.052,.052,h-.268,h+1.054,5,0x838682);
      plinth(m,x,0,.156,.155,h-.159,h+.083,dark,steel);
      plinth(m,x,0,.097,.102,h+.915,h+1.092,0x989587);
    }
  });
}
function ascent(m,a,b,first){
  const width=2.95,side=width/2-.097;
  const y=first?lookout:lookout-6.48,flights=first?2:4;
  const run=first?.312:.354,landing=first?1.094:1.141;
  const origin=first?2.412:1.241,end=hypot(b[0]-a[0],b[1]-a[1]);
  m.frame(...a,yaw(a,b),()=>{
    const flat=(start,stop,t,sunk=false)=>{
      const z=(start+stop)/2,l=stop-start;
      const level=sunk?t-.029:t;
      plinth(m,z,0,l,width,t-1.019,level,0x8f897a,edge);
      m.tread(z,0,l,width,t);
      if(m.near)cap(m,z,0,l-.031,width-.038,level+.017,0xe3dcd0,slab,grain);
    };
    flat(first?.433:-.18,origin,y,true);
    let x=origin;
    for(let j=0;j<flights;j++){
      const next=x+18*run,h=y-j*3.24,t=h-3.24;
      const span=next-x;
      // The steel stringers and each stone tread follow the same pitch.
      if(m.near){
        for(let k=0;k<18;k++){
          const u=x+run*(k+.5),top=h-(k+1)*.18;
          tread(m,u,0,run+.001,width,top-.433,top,shade,0xd1caba);
          cap(m,u,0,run-.019,width-.161,top+.016,tint(0xe5e1da,.95+.069*nudge(k+21*j)),slab,seam);
          cap(m,u+run*.381,0,.045,width-.297,top+.028,0x938f82);
        }
        for(const v of sides){
          const z=side*v;
          bar(m,[x,h-.283,z],[next,t-.283,z],.282,0x858479);
          bar(m,[x,h-.171,z],[next,t-.171,z],.148,0xaaa69f);
          for(let k=0;k<3;k++){
            const u=x+(k+.425)*span/3,level=h-(k+.425)*1.08;
            plinth(m,u,z,.31,.336,level-7.88,level-.305,0x7c7c72);
          }
        }
      }else{
        m.face([x,h,-width/2],[next,t,-width/2],[next,t,width/2],[x,h,width/2],edge);
      }
      for(const v of sides){
        const z=v*side;
        m.face([x,h-3.8,z],[next,t-3.8,z],[next,t-.379,z],[x,h-.379,z],0xaa9d89,slab,cut);
      }
      x=next;
      if(j<flights-1){
        flat(x,x+landing,t);
        x+=landing;
      }
    }
    const stop=end+(first?.159:2.941);
    flat(x,stop,y-3.24*flights);
    for(const v of sides){
      const z=side*v;
      const start=first?1.661+.309*v:.075;
      handrail(m,[start,z],[origin,z],y,y);
      for(let j=0;j<flights;j++){
        const a=origin+j*(18*run+landing),b=a+18*run,h=y-j*3.24,t=h-3.24;
        m.rect(a+9*run,z,18*run+.169,.232,h+1.189);
        handrail(m,[a,z],[b,z],h,t,false);
        const endPoint=j===flights-1?stop:b+landing;
        m.rect((b+endPoint)*.5,z,endPoint-b+.114,.209,t+1.174);
        handrail(m,[b,z],[endPoint,z],t,t,false);
      }
    }
  });
}
function graniteView(m){
  const h=lookout,x0=-46.06,x1=-20.243,z0=-97.872,z1=-79.809;
  const w=x1-x0,d=z1-z0;
  m.tread((x1+x0)*.5,(z0+z1)*.5,w,d,h);
  // Pale rock with joints. A broad supporting shoulder disappears
  // into the hillside below the outward face.
  const cols=m.near?6:2,rows=m.near?5:2;
  const point=(i,j)=>{
    const u=i/cols,v=j/rows,a=i*23+11*j;
    return [x0+w*u+(i&&i<cols?.897*nudge(a):0),h+(i&&j&&i<cols&&j<rows?.025*nudge(a+9):0),
      z0+d*v+(j&&j<rows?.766*nudge(a+7):0)];
  };
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
    m.face(e,c,b,a,tint(0xdad3c4,.981+.058*nudge(i*3+j)),slab,(i+j)%2?grain:seam);
    if(m.near&&i&&j%2===1){
      const p=f=>[a[0]+(e[0]-a[0])*f,h+.034,a[2]+(e[2]-a[2])*f];
      m.tri(p(.028),p(.961),[p(.614)[0]-.078,h+.035,p(.614)[2]],0x8f8a7d);
    }
  }
  const borders=[
    [[x0,z0],[x0,z1]],[[x0,z1],[x1,z1]],[[x1,z1],[x1,z0]],[[x1,z0],[x0,z0]]
  ];
  for(const [a,b]of borders){
    const n=m.near?6:1;
    for(let i=0;i<n;i++){
      const v=(f,t)=>{const p=mix(a,b,f/n);return [p[0],t,p[1]];};
      m.face(v(i,h-11.89),v(i+1,h-11.89),v(i+1,h),v(i,h),0xbcad99,slab,grain);
    }
  }
  const rim=[
    [[-45.94,-91.05],[-45.94,-83.037]],[[-45.94,-83.037],[-43.437,-79.939]],
    [[-43.437,-79.939],[-22.017,-79.939]],[[-22.017,-79.939],[-20.351,-81.781]],
    [[-20.351,-81.781],[-20.351,-92.706]],[[-20.351,-95.77],[-20.351,-97.773]],
    [[-20.351,-97.773],[-45.94,-97.773]],[[-45.94,-97.773],[-45.94,-96.33]]
  ];
  for(const [i,[a,b]]of rim.entries()){
    const start=i===0||i===5;
    if(!start)span(m,a,b,l=>m.rect(0,0,l+.127,.205,h+1.194));
    handrail(m,a,b,h,h,start);
  }
  // Two exposed bevels beyond the railing close the rectangular walk surface.
  m.rect(-45.397,-80.652,2.172,2.018,h+.516);
  m.rect(-20.893,-80.085,1.544,1.138,h+.537);
  for(const [i,[x,z,y,w,d,t]]of [
    [-45.217,-79.093,49.17,6.674,5.646,10.912],[-36.118,-77.427,43.511,8.662,6.567,15.336],
    [-26.515,-78.265,45.12,8.843,6.522,16.081],[-18.469,-82.13,44.328,5.46,7.027,15.911],
    [-51.122,-80.563,46.58,7.168,8.663,15.541],[-47.23,-69.116,40.754,11.257,8.733,13.429],
    [-30.581,-68.917,37.156,10.821,7.843,12.691],[-20.417,-67.182,36.294,8.372,6.342,11.76]
  ].entries())splitStone(m,x,z,y,w,d,t,217+i,.563);
  ascent(m,upper,bend,true);
  ascent(m,bend,lower,false);
}
export function sangpalPools(m){
  graniteView(m);
  whiteGranite(m);
  mantle(m,valley[0],916);
  mantle(m,valley[1],731);
  relief(m);
  ridgeGrowth(m);
}

// The first, second, fourth, sixth and last outlines retain the corners
// of the five mapped ponds. The small hollows between them are inferred.
// The index pairs select two open sides for the inflow and outflow.
const basins=[
  [-15.722,141.763,35.54,1,8,[
    [-21.062,148.717],[-17.109,148.81],[-13.18,148.901],[-11.127,148.95],[-7.809,145.001],
    [-8.753,140.352],[-10.65,135.47],[-17.039,132.918],[-18.12,134.486],[-20.36,137.736],[-22.959,141.506]
  ]],
  [-41.856,107.341,31.72,4,9,[
    [-49.466,102.473],[-46.625,112.004],[-38.577,121.757],[-34.88,122.777],[-33.931,121.088],
    [-31.88,117.437],[-30.23,114.5],[-36.716,107.61],[-40.351,94.685],[-43.613,94.502],
    [-47.089,94.307],[-50.648,94.108]
  ]],
  [-49.713,83.476,30.54,1,5,[
    [-52.718,88.562],[-49.87,89.941],[-46.676,89.754],[-43.716,86.103],[-45.272,80.913],
    [-47.966,78.004],[-51.168,77.945],[-54.611,81.186],[-54.163,85.385]
  ]],
  [-51.619,50.971,18.64,1,7,[
    [-57.037,59.713],[-53.629,59.64],[-49.543,59.553],[-46.625,59.491],[-41.419,55.076],
    [-41.18,50.66],[-42.363,44.38],[-43.995,43.758],[-47.316,42.491],[-50.886,41.129],
    [-53.957,40.896],[-60.822,49.029],[-62.243,54.61]
  ]],
  [-34.76,25.98,13.47,1,5,[
    [-39.776,27.047],[-37.981,29.281],[-34.814,30.032],[-31.442,29.091],[-30.454,26.844],
    [-30.981,23.765],[-33.433,21.744],[-36.442,22.119],[-39.974,24.287]
  ]],
  [-.186,.063,8.79,11,3,[
    [-3.079,5.115],[5.444,7.434],[9.468,5.348],[9.547,4.823],[10.166,.705],[10.412,-.932],
    [7.103,-3.484],[.476,-7.434],[-7.571,-6.269],[-9.706,-4.416],[-10.412,.466],[-8.97,1.38],[-5.411,3.638]
  ]],
  [44.448,19.144,4.26,0,6,[
    [36.435,17.041],[37.911,14.346],[41.768,13.742],[45.025,15.036],[48.859,15.627],[51.554,17.846],
    [52.301,20.665],[50.756,24.048],[46.917,25.224],[42.835,24.458],[38.632,22.569]
  ]],
  [77.455,29.071,1.78,8,3,[
    [73.846,32.531],[82.123,35.548],[84.496,33.696],[83.849,32.292],[82.262,28.847],
    [81.178,26.495],[79.996,24.631],[75.496,22.312],[70.29,25.563],[71.456,27.847]
  ]]
];
function stillBasin(m,basin,id){
  const [x,z,y,inlet,outlet,outline]=basin;
  const n=outline.length;
  const r=max(...outline.map(([u,v])=>hypot(x-u,z-v)));
  const uvAt=([u,,v])=>{
    const a=.488+.44*(u-x)/r,b=.506-.44*(v-z)/r;
    return [pool[0][0]+a*(pool[1][0]-pool[0][0]),pool[0][1]+b*(pool[2][1]-pool[0][1])];
  };
  const centre=[x,y,z],a=uvAt(centre);
  const color=[0x93bca7,0x8fa9a4,0x769493,0xb4d9bc,0x8da79b,0x9eccc3,0x99b7a7,0x86a9a0][id];
  const bank=(p,j,f=0)=>{
    const [u,v]=p,k=31*id+17*j+f*63;
    const angle=yaw([x,z],p),rad=hypot(u-x,v-z);
    const at=(d,h)=>polar(x,z,y+h,rad+d,angle);
    return [[u,y,v],at(.25+.163*value(k),.118+.116*value(k+11)),
      at(1.65+1.326*value(k+3),.437+1.34*value(k+42)),
      at(4.62+4.147*value(k+374),.814+(id===0||id===2?1.68:4.269)*value(k+51)),
      at(11.69+3.322*value(k+131),-29.34)];
  };
  const rows=outline.map((p,j)=>bank(p,j));
  const gate=i=>{
    const j=(i+1)%n;
    const u=outline[i],v=outline[j];
    const cx=(u[0]+v[0])/2,cz=(u[1]+v[1])/2;
    const pt=([a,b])=>{
      const angle=yaw([cx,cz],[a,b]),r=hypot(a-cx,b-cz);
      const at=(d,h)=>polar(cx,cz,y+h,r+d,angle);
      return [[a,y,b],at(.279,.09),at(1.717,.393),at(4.832,1.477),at(9.617,-27.546)];
    };
    rows[i]=pt(u);
    rows[j]=pt(v);
    return {x:cx,z:cz,y,p:[rows[i],rows[j]]};
  };
  const enter=gate(inlet),exit=gate(outlet);
  for(let j=0;j<n;j++){
    const i=(j+1)%n,P=rows[j],Q=rows[i],k=13*j+78*id;
    const opening=j===inlet||j===outlet;
    const n0=m.near&&!opening?max(1,Math.floor(hypot(P[0][0]-Q[0][0],P[0][2]-Q[0][2])/3.3)):1;
    let left=P;
    for(let s=1;s<=n0;s++){
      const t=s/n0;
      const p=mix(outline[j],outline[i],t);
      const bump=.206*nudge(k+328*s);
      const right=s===n0?Q:bank([p[0]+bump,p[1]-.727*bump],j,t);
      m.tri(centre,left[0],right[0],color,wet,[a,uvAt(left[0]),uvAt(right[0])]);
      if(!opening){
        if(m.near){
          m.face(left[0],right[0],right[1],left[1],0x867e6e,slab,grain);
          m.face(left[1],right[1],right[2],left[2],tint(0xd1c4ab,.938+.14*value(k+s)),slab,seam);
          m.face(left[2],right[2],right[3],left[3],tint(0xd9cdbe,.915+.125*value(k+s*2)),slab,grain);
        }else m.face(left[0],right[0],right[3],left[3],0xd6cbbd);
        m.face(left[3],right[3],right[4],left[4],0xb6a792,slab,seam);
      }
      left=right;
    }
  }
  if(m.near){
    // Irregular glints sit just above the flat, green centre.
    for(let j=0;j<36;j++){
      const k=j+37*id,p=outline[Math.floor(value(k+31)*n)],t=.241+.582*value(k+508);
      cap(m,x+(p[0]-x)*t,z+(p[1]-z)*t,.218+.676*value(k+1),
        .047+.066*value(k),y+.036,tint(0x9ab8ad,.713+.424*value(k+2)));
    }
  }
  return {enter,exit};
}

function ravine(m,start,end,crossings,id){
  const points=crossings.map(([x,y,z,w])=>({x,y,z,w}));
  if(start)points.unshift(start);
  if(end)points.push(end);
  const sections=points.map((point,i)=>{
    const {x,y,z,w}=point;
    const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
    const d=id===8&&i===points.length-1?PI/2:Math.atan2(b.z-a.z,b.x-a.x)+PI/2;
    if(point.p){
      const [left,right]=point.p;
      const l=left[0];
      return (l[0]-x)*cos(d)+(l[2]-z)*sin(d)>0?[left,right]:[right,left];
    }
    return [1,-1].map(s=>{
      const q=(r,level)=>polar(x,z,y+level,s*(w+r),d);
      const u=i*43+s+id*83,deep=id===8&&x>99,plunge=id===3&&z<69;
      return [q(0,0),q(.26+.19*value(u),.128+.13*value(u+7)),
        q(1.358+.93*value(u+12),.428+.815*value(u+14)),
        q(deep?2.627:plunge?5.452:4.76+3.171*value(u+9),deep?.471:id===1?.94+.652*value(u+21):2.184+2.844*value(u+21)),
        q(deep?4.123:11.393+2.717*value(u),deep?-9.882:-27.718)];
    });
  });
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i],p=points[i-1],q=points[i];
    const len=hypot(p.x-q.x,p.z-q.z),drop=p.y-q.y,slope=drop/len;
    const n=m.near?7:1;
    const clip=(sec,t)=>mix(sec[0][0],sec[1][0],t);
    for(let j=0;j<n;j++){
      const A=clip(a,j/n),B=clip(a,(j+1)/n),C=clip(b,j/n),D=clip(b,(j+1)/n);
      const r=j*7+i*13+id*17,e=abs((j+.5)/n-.5);
      const rapid=slope>.238,flow=slope>.102;
      const tint0=rapid?(e>.391?0x9ab5ac:slope>1.29?0xf6fffe:0xd1e4e1):flow?0x9cb9ae:0x97b9a7;
      const patch=flow?uv(167+j*78/n,7+12*value(r),78/n,221):reach;
      m.face(C,D,B,A,tint(tint0,.916+.142*value(r+4)),wet,patch);
      if(!m.near||!flow||len<.41)continue;
      const f=(along,across)=>{
        const v=mix(mix(A,B,across),mix(C,D,across),along);
        v[1]+=.048;
        if(slope>.442){
          v[0]+=(q.x-p.x)*.05/len;
          v[2]+=(q.z-p.z)*.05/len;
        }
        return v;
      };
      const u=.344+.175*nudge(r+3),v=.361+.185*nudge(r);
      if(value(r+9)>.26)m.tri(f(u,v),f(u,v+.285),f(u+.345,v+.052),rapid?0xf1f4e7:0xb9d8ce);
    }
    for(let j=0;j<2;j++){
      const [A,B]=[a[j],b[j]],right=j===0;
      const face=(s,t,c,patch)=>m.face(A[s],B[s],B[t],A[t],c,slab,patch);
      if(m.near){
        face(0,1,0x736d5a,grain);
        face(1,2,0xbaa991,right?grain:seam);
        face(2,3,tint(0xc9bdac,.964+.168*value(i+id+j)),right?seam:grain);
      }else face(0,3,0xb6ae9c,grain);
      face(3,4,0xad9d8c,seam);
    }
    if(m.near&&i===sections.length-1&&end){
      // Small broken arcs on the lower side of the whitewater.
      const normal=Math.atan2(q.z-p.z,q.x-p.x),d=normal+PI/2;
      for(let j=0;j<24;j++){
        const k=j*5+id*7,w=.071+.353*value(k),r=1.598*nudge(k+2);
        const [x,,z]=polar(q.x,q.z,0,r,d);
        const f=(v,u)=>polar(x+v*cos(d),z+v*sin(d),q.y+.054,w*u+.039+j*.054,normal);
        m.tri(f(-w*.55,.32),f(w*.66,.26),f(w*.4,.991),tint(0xcbe5da,.851+.184*value(k+3)));
      }
    }
  }
}
function whiteGranite(m){
  m.jet=channel;
  const bowls=basins.map((b,i)=>stillBasin(m,b,i));
  const route=[
    [[-11.391,38.83,181.097,2.243],[-13.873,37.776,170.34,2.729],[-14.373,36.812,159.367,1.948],[-15.183,36.108,151.765,1.961]],
    [[-21.998,35.354,133.584,1.74],[-25.376,34.518,130.189,1.421],[-27.655,33.974,126.642,1.683],[-30.114,32.01,121.214,1.796]],
    [[-46.009,31.35,92.332,1.422],[-47.113,30.794,91.082,1.483]],
    [[-50.296,30.314,74.237,1.664],[-51.416,30.008,70.348,1.316],[-50.991,29.442,66.819,1.547],
      [-50.851,28.408,64.99,1.162],[-51.128,26.38,63.922,.942],[-51.584,21.58,62.033,1.219],[-51.738,19.207,60.786,1.615]],
    [[-44.811,18.377,40.895,1.418],[-42.829,17.842,38.779,1.304],[-40.017,16.139,36.426,1.771],[-38.332,15.761,33.235,1.222],[-36.496,14.073,31.243,1.433]],
    [[-31.174,13.052,20.456,1.258],[-27.874,12.834,15.802,1.144],[-24.918,11.854,10.518,1.798],
      [-20.642,11.296,8.052,1.485],[-13.817,10.5,5.172,2.208],[-9.88,9.337,4.031,1.417]],
    [[13.754,8.534,3.521,2.106],[18.67,7.376,5.639,1.889],[20.438,6.902,6.854,2.288],
      [25.411,6.415,8.523,1.362],[28.171,5.294,9.16,1.992],[32.993,4.463,13.243,1.39]],
    [[54.401,3.873,23.148,1.804],[58.776,3.288,24.261,1.441],[61.994,2.76,24.943,1.019],
      [65.943,2.496,25.087,1.184],[68.596,2.103,25.991,1.111]],
    [[86.294,1.561,31.462,1.871],[91.341,1.295,32.017,1.886],[96.627,.931,34.311,2.401],
      [103.381,.491,35.48,2.769],[105.988,.313,36.81,3.161],[109.113,.233,38.354,3.447],[113.161,.052,40.771,3.837]]
  ];
  for(const [j,rows]of route.entries())ravine(m,bowls[j-1]?.exit,bowls[j]?.enter,rows,j);
}

// The floral margin appears on a winter photograph of the climb. Its
// face and size here are estimates. Leave the centre without lettering.
function relief(m){
  m.frame(-29.742,-98.771,-.047,()=>{
    const base=lookout;
    const rim=[[-3.42,-10.74],[-3.576,-.38],[-2.693,3.891],[-1.748,5.02],[.958,5.725],
      [1.936,5.069],[2.219,4.291],[3.182,3.612],[3.744,1.728],[3.135,-2.177],[3.842,-10.74]];
    const p=(i,t=0)=>[rim[i][0],base+rim[i][1],t];
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      m.tri(p(i),p(j),[0,base+1.836,0],tint(0xc5b799,.97+.05*value(21+i)),slab,grain);
      m.face(p(i),p(j),p(j,-3.934),p(i,-3.934),tint(0xbfb49f,.816+.14*value(17+i)),slab,seam);
    }
    m.rect(0,-1.643,7.947,4.46,base+5.95);
    if(!m.near)return;
    plinth(m,-.378,.061,2.686,.176,base+1.432,base+4.989,0x7a6d56,0xafa384);
    front(m,-.374,.176,2.498,base+1.491,base+4.895,0xe2d2b5,slab,grain);
    // Each bud and petal rises a little above its chipped outline.
    const blossom=(x,y,r,start)=>{
      const petal=(a,d,w,l,z,c)=>{
        const f=(i,j,o)=>[x+r*(i*cos(a)-j*sin(a)),base+y+r*(i*sin(a)+j*cos(a)),z+o*r];
        const leaf=[[d-l*.133,0],[d+l*.495,-w],[d+l*.841,-w*.78],[d+l,0],[d+l*.81,w*.81],[d+l*.518,w]];
        for(let j=0;j<leaf.length;j++){
          const A=leaf[j],B=leaf[(j+1)%leaf.length],P=f(...A,.041),Q=f(...B,.041);
          m.tri(P,Q,f(d+l*.511,0,.148),tint(c,.94+.096*sin(a+j)));
          m.face(f(...A,-.29),f(...B,-.29),Q,P,tint(c,.724));
        }
      };
      for(let j=0;j<7;j++)petal(j*TAU/7+start,.14,.24,.803,.093,0xb9a788);
      for(let j=0;j<5;j++)petal(j*TAU/5-start,.047,.151,.515,.159,0xd3c09d);
      lobe(m,x,base+y,.22,r*.163,r*.167,.115,0xa9906b,31,6);
    };
    for(const [x,y,r,a]of [[-1.53,.731,.572,.75],[-.659,.876,.653,.37],[.342,.686,.589,.23],
      [1.286,1.074,.619,.611],[1.743,2.01,.576,.481],[1.653,2.851,.428,.03]])blossom(x,y,r,a);
    const tendril=[[-2.308,.788],[-1.716,.377],[-.459,.254],[1.175,.483],[1.998,1.022],
      [2.367,2.096],[1.995,3.173],[1.447,3.476],[1.354,3.965]];
    for(let i=1;i<tendril.length;i++){
      const pt=([x,y])=>[x,base+y,.101];
      bar(m,pt(tendril[i-1]),pt(tendril[i]),.112,0xbba98e);
    }
    for(const [x,y]of [[1.423,3.608],[1.764,3.299],[2.136,2.877],[2.443,1.556],[2.139,.926],[.896,.375],[-.143,.311]]){
      lobe(m,x,base+y,.14,.18,.237,.096,0xbea984,5,6);
    }
  });
}


// The smooth channels on the pink granite turn through a broad S. Each
// row runs from the low wet edge to the lip of the adjoining wooded spur.
const valley=[
  [
    [-9.86,181,38.83,21.94,182,55],[-11.7,165,37.26,20.76,161,59],
    [-11.35,148.92,35.54,23.25,138,56],[-8.76,140.36,35.54,19.72,117.13,52],
    [-14.51,134.31,35.54,9.716,101.24,56],[-24.56,125,33.76,-3.61,85.72,47],
    [-30.23,114.5,31.72,-11.55,73.64,42],[-34.81,108.67,31.72,-13.81,71.16,42],
    [-39.64,95.07,31.72,-17.483,66.93,40],[-44.04,84,30.54,-18.612,62.5,39.65],
    [-48.21,74.28,30.314,-19.33,58.83,40.25],[-49.63,65.68,28.75,-20.655,55.83,41.7],
    [-49.92,62,21.74,-16.653,53.46,41.38],[-45.73,59.74,18.64,-16.324,52.23,43.63],
    [-41.72,55.07,18.64,-13,47,42],[-41.15,49.77,18.64,-10,42,44],
    [-42.93,41,18.05,-7.34,39,40],[-39.17,37.58,16.73,-6,36,36],
    [-35.77,32.11,14.82,-4.51,33.43,31.75],[-30.86,26.93,13.47,-2.18,32.17,26.73],
    [-32.16,22.76,13.41,1.71,31.68,24.23],[-25.25,14.54,12.83,3.67,33.2,23.97],
    [-19.81,9.43,11.21,5.88,32.9,22.36],[-7.61,5.7,9.01,11.83,35.64,28.38],
    [4.68,7.33,8.79,17.36,39.49,24.41],[13.75,5.54,8.35,23.87,42.76,20.12],
    [20.17,8.94,6.91,30.65,47.31,21.31],[28.36,11.05,5.4,35.7,51.7,19.03],
    [36.19,17.48,4.26,44.31,52.92,16.88],[40.74,24.17,4.26,48.4,52.32,19.95],
    [47.23,25.97,4.25,54.74,56.31,20.03],[56.64,25.2,3.54,60.13,59.84,23.71],
    [66.17,26.08,2.46,66.73,60.05,17.78],[73.89,32.4,1.78,77.15,58.73,13.62],
    [81.12,35.39,1.78,85.13,59.64,11.83],[86.43,33.48,1.53,92.79,57.63,9.62],
    [96.61,36.8,.91,99.32,51.64,5.66],[104.31,38.73,.42,105.93,49.75,3.79],
    [111.57,44.88,.11,111.41,51.25,1.31]
  ],[
    [-13.7,181,38.83,-54.35,178.4,58.7],[-16.91,160,36.87,-56.48,165,62.1],
    [-21.61,148.073,35.54,-70.05,154,64.1],[-22.74,141.54,35.54,-72.44,142.89,59.6],
    [-27.89,127.14,33.97,-74.17,137.01,55.67],[-35.7,122.52,31.72,-78.32,130.37,49.67],
    [-45.05,113.48,31.72,-83.92,117.65,50.38],[-49.06,103.42,31.72,-83.87,108.07,57.31],
    [-50.34,94.11,31.72,-85.27,99.44,56.02],[-54.01,85.17,30.54,-87.62,91.21,60.37],
    [-54.36,80.82,30.54,-90.94,82.83,66.71],[-52.49,70.26,30.03,-92.22,77.06,65.38],
    [-52.55,65.17,28.52,-94.53,66.82,64.71],[-52.84,61.39,20.61,-96.41,59.48,56.47],
    [-57.17,59.73,18.64,-94.66,54.46,53.17],[-62.26,54.62,18.64,-98.59,48.47,57.87],
    [-60.85,48.19,18.64,-97.44,30.36,56.42],[-56.52,43.25,18.64,-96.74,14.16,53.27],
    [-48.76,41.43,18.64,-86.62,6.28,47.87],[-43.34,36.36,16.29,-81.33,-1.23,44.06],
    [-38.33,30.54,13.85,-68.21,-7.54,39.27],[-39.28,25.31,13.47,-58.11,-11.37,32.56],
    [-33.84,20.73,13.39,-45.41,-16.23,28.83],[-26.74,10.54,11.88,-36.52,-21.11,24.27],
    [-16.37,4.77,10.69,-29.84,-22.97,19.73],[-10.4,.44,8.79,-23.74,-27.76,17.23],
    [-7.55,-6.22,8.79,-16.68,-30.17,16.16],[.68,-7.45,8.79,-4.72,-30.7,15.86],
    [9.73,-.89,8.79,9.71,-31.4,21.12],[19.45,4.1,7.09,22.75,-25.53,24.53],
    [27.99,7.58,5.4,36.16,-23.47,29.47],[37.82,14.23,4.26,53.36,-21.75,23.64],
    [47.91,15.62,4.26,62.46,-14.74,26.89],[56.46,22.64,3.67,70.89,-9.25,24.47],
    [66.18,24.32,2.44,74.54,-3.42,21.78],[75.49,22.51,1.78,80.35,-2.37,19.37],
    [83.47,28.45,1.68,87.92,3.68,15.29],[90.41,30.41,1.46,96.11,12.34,12.66],
    [99.35,32.23,.75,104.61,18.52,6.74],[110.72,35.53,.21,111.47,22.74,1.27]
  ]
];
function mantle(m,profile,k){
  const rows=[];
  for(let j=0;j<profile.length;j++){
    const a=profile[j],b=profile[j+1],n=b&&m.near?max(1,Math.round(hypot(a[0]-b[0],a[1]-b[1])/5.75)):1;
    for(let i=0;i<n;i++){
      const [x,z,y,u,v,t]=b?mix(a,b,i/n):a,r=41*j+k+81*i;
      const h=t-y;
      const at=(p,level,d=0)=>[x+(u-x)*p+d*nudge(r),level,z+(v-z)*p+d*nudge(r+54)];
      rows.push([at(0,y-.61),at(.122+.025*nudge(r+7),y+h*.033,.359),
        at(.337+.065*nudge(r+8),y+h*(.164+.086*nudge(r+6)),.741),
        at(.541+.072*nudge(r+9),y+h*(.438+.167*nudge(r+32)),.824),
        at(.768+.06*nudge(r+24),y+h*(.861+.096*nudge(r+91)),1.333),
        at(1,t,1.227),at(1.14,y-(x>75?22:28),.226)]);
    }
  }
  const trees=[],inner=k===916;
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j];
    const [x,y,z]=a[5],q=j*17+k;
    // The east bank carries a larger, darker central grove.
    if(x<89&&!(z<-.1&&x> -54&&x<28)){
      if(m.near){
        const brush=inner?.683:.327;
        for(let t=3;t<=5;t++){
          const [u,h,v]=a[t],chance=value(q+t*4);
          if((chance<brush||t===5)&&!(u< -16&&u> -29&&v>28&&v<105&&t<5)){
            const p=mix(mix(a[t],b[t],.145),b[t-1],.082);
            if(!(u>18&&u<46&&v< -7))trees.push([p[0],p[2],p[1]-.269]);
          }
          if((t===4||t===5)&&value(t*87+q)>.108&&!(u>14&&u<53&&v< -4)){
            thicket(m,u,v,h+.783,4.77+value(q)*2.527,q+t,false);
            thicket(m,u+.523,v-.863,h+.612,3.632+value(q+11)*2.227,q*3+t,true);
          }
        }
      }else if(j%5===1)lobe(m,x,y+1.324,z,6.7,4.621,6.43,0x4b6849,q,5);
    }
    const strip=(u,v,c,q)=>{
      const color=tint(c,.898+.161*value(j*11+43*u+k));
      m.face(a[u],b[u],b[v],a[v],color,m.near?slab:0,q?grain:seam);
      if(!m.near||u<1||u>3||value(j*47+u+k)>.36)return;
      // A dark cleft in the corner of a pale slab.
      const p=mix(a[u],a[v],.18),h=mix(a[u],b[u],.217),t=mix(a[u],a[v],.827);
      for(const v of [p,h,t])v[1]+=.041;
      m.tri(p,mix(p,h,.098),t,tint(color,.69));
    };
    if(m.near){
      strip(0,1,0xcec3ab,true);strip(1,2,0xdbd0bb,j%2);
      strip(2,3,0xc7bdb0,j%3);strip(3,4,0xb5ab9c,j%2);
      strip(4,5,0x9c9b80,false);
      strip(5,6,0x80735d,j%3);
    }else{
      strip(0,3,0xccbdac,true);
      strip(3,5,0xa6a28a,false);
      strip(5,6,0x897a61,false);
    }
  }
  grove(m,trees,k,inner?9.251:10.436,true);
}

function ridgeGrowth(m){
  // Seams on the vertical faces catch dwarf pines. Larger trees gather
  // at the inner bend and behind the last flight of stone steps.
  const cliffs=[
    [-58,-81,51.79,8.716,7.48,12.227,36],[-69,-89,54.41,12.34,9.43,14.53,56],
    [-43,-103.4,51.37,7.479,3.452,12.881,8],[-20.29,-102.36,49.671,5.648,4.283,14.842,-34],
    [-33.255,-107.78,51.581,9.867,5.879,13.941,-11],[-13.832,-107.15,42.884,6.476,4.333,18.762,-46],
    [-10.683,-78.432,40.671,6.115,5.336,13.781,42],[5.951,-95.29,36.441,8.725,5.623,15.201,-8],
    [16.641,-90.575,32.787,6.417,5.761,11.72,-61],[37.611,-97.675,27.491,10.61,8.342,16.661,-51],
    [-58,-51,34.328,12.551,10.324,21.14,64],[-68,-28,27.339,13.878,11.519,24.667,68],
    [-92,27,31.571,18.473,11.057,31.63,-87],[-93,67,36.37,17.36,9.878,32.561,-106],
    [-76.51,84,31.089,13.96,7.815,27.457,-111],[-78,113,29.054,12.903,8.111,23.267,-54],
    [-77.853,146,35.051,17.743,10.137,23.356,-104],[-45.73,171.45,31.747,13.231,10.686,19.638,-73],
    [3.41,122.36,28.361,11.421,9.6,21.119,53],[8.3,77.39,22.711,12.811,11.387,23.233,13],
    [-8.486,51,21.561,11.813,10.18,17.726,109],[31.46,-26.811,11.361,12.815,10.653,10.438,-74],
    [9.936,-34.214,12.938,9.871,7.661,11.392,-31],[77.68,-11.833,1.763,14.827,10.381,12.88,-68],
    [32.514,70.65,8.877,21.439,19.733,20.734,82],[52.74,67.69,2.253,16.733,13.036,20.074,126],
    [84.36,64.38,-8.393,15.123,13.943,19.784,97]
  ];
  for(const [i,p]of cliffs.entries()){
    if(m.near)crag(m,...p,i+28,i<12);
  }
  if(!m.near)return;
  // Broken capstones either side of the largest chute.
  for(const [i,[x,z,y,w,d,t]]of [
    [-19.078,-87.38,46.6,4.343,4.516,14.316],[-14.931,-84.92,44.02,6.163,4.779,12.887],
    [-10.023,-84.26,43.599,4.867,3.517,9.642],[-5.663,-81.891,42.898,4.98,3.785,8.6],
    [-61.6,70.3,19.3,7.917,8.3,14.792],[-40.81,67.37,19.14,8.028,8.776,13.412],
    [-58.423,63.53,15.461,4.591,3.678,12.68],[-45.307,64.614,15.353,3.254,4.284,13.84],
    [-38.21,54.7,12.455,4.292,5.163,10.586],[-66.56,61.66,15.821,5.443,7.739,16.644],
    [-49.43,37.642,14.545,4.235,4.878,6.197],[-42.1,20.61,12.05,3.954,4.424,3.165],
    [-32.844,14.57,8.391,3.36,3.93,6.223],[-24.384,23.159,10.326,4.424,4.143,6.785],
    [-1.27,13.68,5.967,6.679,5.781,7.043],[16.03,-4.921,4.63,5.52,4.587,7.919],
    [34.765,1.243,2.51,7.791,5.29,6.544],[47.778,34.84,1.475,9.27,5.64,7.762],
    [68.858,15.977,-2.12,6.359,6.809,9.168],[80.959,42.484,-3.76,7.556,6.32,9.243]
  ].entries())splitStone(m,x,z,y,w,d,t,431+i,.416);
  for(const [i,[x,z,y,h,pine]]of [
    [-53.29,-84.62,60.98,11.117,true],[-51.746,-81.131,59.327,8.553,false],
    [-42.5,-102.072,61.59,9.963,true],[-35.76,-109.358,56.818,9.713,false],
    [-23.834,-104.671,56.677,9.173,true],[-14.524,-76.461,50.39,10.331,true],
    [-8.357,-79.737,51.449,7.23,false],[6.73,-94.842,47.315,9.646,true],
    [19.057,-90.532,41.621,9.353,true],[23.721,-87.322,41.625,9.627,false]
  ].entries())tree(m,x,z,y,h,i+898,pine);
  grove(m,[
    [-65,-85,66],[-54,-79,59.5],[-59,-93,63.1],[-55,-80,59.5],[-53,-85,61.3],
    [-56.4,-76.31,60.21],[-53.81,-70,59.2],[-15,-74,50.2],[0,-71,43.9],[16,-65,41.3],[31,-62,39],
    [19,-54,34.5],[-62,-121,68.1],[-54,-111,63.4],[-44,-105,61.7],[-39,-110,58.2],
    [-33,-106,56.5],[-25,-108,53.7],[-21,-101,55.9],[-12,-102,52.1],[-5,-101,47.3],
    [7,-96,45.7],[17,-94,37],[23,-87,41.6],[29,-89,38.5],[39,-85,40.1],[51,-88,31.6],
    [-50,-45,46.4],[-63,-38,48.2],[-70,-31,48.9],[-98,-23,59.7],[-75,-4,43.4],
    [57,-49,34.4],[52,-34,26.8],[72,-38,25.8],[80,-26,16.2],[81,-11,5.8],
    [8,51,20.3],[12,60,20.2],[-7,78,32.4],[1,88,29.3],[5,54,22.4],[-8,59,29.8],
    [17,72,20],[28,89,15.5],[17,106,23.7],[4,112,29.4],[11,126,27.9],[27,158,27.6],
    [-38,183,41.8],[-69,157,57.5],[-89,129,63.6],[-75,33,45],[-106,67,61.7],[-112,77,65.5],
    [-101,112,65.2],[-71,110,46.5],[-100,18,55.8],[-63,3,38.8],[-69,0,41],
    [32,-25,14.9],[48,-18,17.1],[73,3,-.8],[90,0,-4],[76,77,-16.6]
  ],783,10.166,true);
}
