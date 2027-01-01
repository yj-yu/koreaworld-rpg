// Paektu and Samjiyon. Local heights are relative to the mapped summit
// or the building's forecourt. Positive Z faces the main entrance.
import { PI, DEG, TAU, sin, cos, max, min, abs, hypot, mix, tint, TEX } from './model-kit.mjs';

const ivory=0xf1ebe0, bronze=0xaf803c;
const ink=TEX.station;
function patch(x,y,w,h) {
  const p=(i,j)=>[(i/256-.009)/.982,1-(j/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
function panel(m,x,z,y,w,h,uv,color=0xffffff){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,ink,uv);
}
function dice(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function deck(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c,TEX.stone,1.6,.45);
  m.tread(x,z,w,d,t);
}
function paving(m,x,z,w,d,y,c){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c);
  if(!m.near)return;
  for(const axis of [0,1])m.frame(x,z,axis*PI/2,()=>{
    const a=axis?d:w,b=axis?w:d,n=Math.ceil(a/2.2);
    for(let i=1;i<n;i++){
      const u=a*(i/n-.5);
      m.face([u-.02,y+.015,b/2],[u+.02,y+.015,b/2],[u+.02,y+.015,-b/2],[u-.02,y+.015,-b/2],tint(c,.78));
    }
  });
}
function entrance(m,x,z,w,d,n,rise,run){
  const h=n*rise;
  deck(m,x,z-d/2,w,d,-.55,h,0xb5afa4);
  paving(m,x,z-d/2,w,d,h+.016,0xd7d1c6);
  for(let i=0;i<n;i++) {
    const y=h-(i+1)*rise;
    deck(m,x,z+run*(i+.5),w,run,-.45,y,0xa69e95);
    if(m.near)m.box(x,z+run*(i+.91),w,.078,y-.058,y+.016,ivory);
  }
}

// A broken fracture plane with a dark band and an uneven, smaller cap.
const aggregate=patch(3,3,96,96);
function outcrop(m,rnd,x,z,y,rx,rz,h,c){
  const n=m.near?7:5, phase=TAU*rnd(),lean=(rnd()-.5)*rx*.7;
  const profile=Array.from({length:n},(_,i)=>[phase+(i+rnd()*.42)*TAU/n,.76+rnd()*.45,.782+rnd()*.247]);
  const bands=m.near?[[0,1.21],[.72,1],[.85,.93],[.926,.84],[1,.57]]:[[0,1.17],[1,.67]];
  let prev;
  for(const [j,[t,r]]of bands.entries()){
    const rim=profile.map(([q,a,b])=>[x+lean*t+rx*r*a*cos(q),y+t*h*b,z+rz*r*a*sin(q)]);
    if(prev)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      m.face(prev[k],prev[i],rim[i],rim[k],tint(c,(j===3&&m.near ? .61:.88)+rnd()*.39),ink,aggregate);
    }
    prev=rim;
  }
  for(let i=0;i<n;i++)m.tri([x+lean,y+h*1.03,z],prev[(i+1)%n],prev[i],tint(c,1.15+rnd()*.15),ink,aggregate);
}
function post(m,x,z,y){
  m.box(x,z,.21,.21,y-.25,y+.8,0xe1dcd1);
  if(m.near){
    m.box(x,z,.245,.245,y-.07,y+.11,0xb0a795);
    m.box(x,z,.22,.22,y+.79,y+.84,0xf8f4e8);
    m.box(x,z,.226,.226,y+.65,y+.715,0x433f39);
  }
}
// Posts are connected by slack links. A narrow hull prevents stepping
// through a chain without creating a low ceiling above the inclined path.
function chain(m,p,q,sag){
  const [x,y,z]=p,[u,t,v]=q,w=hypot(u-x,v-z),n=m.near?5:1;
  const arc=i=>{
    const [a,b,c]=mix(p,q,i/n);
    return [a,b+.685-4*sag*i*(n-i)/(n*n),c];
  };
  for(let i=0;i<n;i++)m.beam(arc(i),arc(i+1),.042,0x403d3a);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>m.rect(0,0,w+.09,.155,max(y,t)+.81));
}
function fence(m,path,y=0,link=false){
  let last;
  for(const [i,[x,z]]of path.entries()){
    const p=[x,y,z];
    if(!link||(i&&i<path.length-1))post(m,x,z,y);
    if(last)chain(m,last,p,.225);
    last=p;
  }
}
function descent(m,a,b,count){
  const [x,y,z]=a,[u,t,v]=b,L=hypot(u-x,v-z),rise=(y-t)/count,run=L/count;
  m.frame(x,z,Math.atan2(v-z,u-x),()=>{
    const width=3.44;
    // The two level approaches overlap the square landings at their
    // outside corners. Start dropping only after the last corner clears.
    deck(m,-1,0,2,width,y-8,y,0xaaa092);
    if(m.near){
      for(let i=0;i<count;i++){
        const h=y-(i+1)*rise,k=run*i,r=k+run,c=tint(0xd3cabb,.97+.03*sin(i*6.1));
        m.face([k,h,1.72],[r,h,1.72],[r,h,-1.72],[k,h,-1.72],c,ink,aggregate);
        m.face([k,h,1.72],[k,h,-1.72],[k,h+rise,-1.72],[k,h+rise,1.72],0x9d9387);
        m.tread((r+k)/2,0,run,width,h);
      }
    }else m.face([0,y,1.72],[L,t,1.72],[L,t,-1.72],[0,y,-1.72],0xbfb29f);
    for(const k of [-1,1]){
      const n=Math.ceil(count/7),d=1.62*k;
      let last;
      for(let i=0;i<=n;i++){
        const ix=Math.round(i*count/n),p=[ix*run,y-ix*rise,d];
        post(m,p[0],p[2],p[1]);
        if(last){
          chain(m,last,p,.139);
          const [j,h]=last,[r,e]=p;
          const P=(x,y,u)=>[x,y,k*u];
          m.face(P(j,h-.26,1.56),P(r,e-.26,1.56),P(r,e+.08,1.82),P(j,h+.08,1.82),0x94887a);
          m.face(P(j,h+.08,1.82),P(r,e+.08,1.82),P(r,e-9,3.3),P(j,h-9,3.3),0x887967,ink,aggregate);
        }
        last=p;
      }
    }
  });
}

export function janggunPeak(m){
  const rnd=dice(2750), bed=0xc1ae94;
  m.tread(-1.5,0,27,17,0);
  // An apron of pale pumice between the darker tuff ridges.
  const nx=m.near?9:3,nz=m.near?6:2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=27*i/nx-15,z=17*j/nz-8.5,w=27/nx,d=17/nz;
    m.face([x,0,z+d],[x+w,0,z+d],[x+w,0,z],[x,0,z],tint(0xe3d7c6,.95+.063*rnd()),ink,aggregate);
  }
  // The pale, trampled centre of the mapped path stays on the ash.
  if(m.near){
    let edge;
    for(let j=0;j<=12;j++){
      const x=-14.9+26.87*j/12,z=5.2-(x+6.1)*(x<-6.1 ? .273:.577);
      const points=[-1,0,1].map(k=>[x,.023,min(8.44,z+k*(1.4+.21*sin(j*2.3)))]);
      if(edge)for(let i=0;i<2;i++)m.face(edge[i],points[i],points[i+1],edge[i+1],tint(0xeee3cf,.96+.034*sin(j*1.1+i)),ink,aggregate);
      edge=points;
    }
  }
  const ring=[[-15,-8.5],[12,-8.5],[12,8.5],[-15,8.5]];
  for(let i=0;i<4;i++){
    const a=ring[i],b=ring[(i+1)%4],n=m.near?12:5;
    let prev;
    for(let j=0;j<=n;j++){
      const [x,z]=mix(a,b,j/n),p=[x,0,z];
      const q=[x*1.34,j&&j<n?-2.3-rnd()*1.6:-3.08,z*1.49],r=[x*2.16,-31,z*2.97];
      if(prev){
        m.face(prev[0],p,q,prev[1],tint(bed,.93+.13*rnd()),ink,aggregate);
        m.face(prev[1],q,r,prev[2],0x9e8870,ink,aggregate);
      }
      prev=[p,q,r];
    }
  }
  // The actual crest has a simple engraved upright on a stone plinth.
  m.frame(-2.8,-6.23,-55*DEG,()=>{
    m.box(0,0,1.04,.76,-.21,.13,0xa9a49f,TEX.stone);
    m.box(0,0,.98,.71,.13,.2,0xddd8d1);
    m.box(0,0,.68,.38,.2,1.59,0xd5d2ce,TEX.stone);
    m.box(0,0,.635,.341,1.59,1.62,0xf1eeeb);
    panel(m,0,.202,.22,.646,1.36,patch(106,3,35,98));
    m.rect(0,0,.95,.67,1.62);
  });
  fence(m,[[-14.4,6],[-14.4,2.6],[-14.4,-.8],[-13.3,-4.4],[-11,-7.3],[-7.8,-8],[-4.1,-8],[0,-8],[3.8,-8],[7.6,-8],[11.6,-7.3]]);
  fence(m,[[11.45,-3.2],[11.45,.4],[11.45,4],[10,7.9],[6.4,8],[2.8,8],[-.8,8],[-4.4,8],[-8,8],[-11.3,8]]);
  // OSM way 794410128 doubles back at the second landing.
  descent(m,[12.44,0,-5.2],[59.6,-22.4,4.83],128);
  deck(m,61.1,4.85,5.2,5.55,-31,-22.4,0xbcae9b);
  descent(m,[64.55,-22.4,3.55],[84.67,-32.9,-6.14],60);
  deck(m,86.1,-6.9,5.84,5.84,-39,-32.9,0xbcae9b);
  fence(m,[[11.6,-7.3],[12.78,-6.78]],0,true);
  fence(m,[[11.45,-3.2],[12.11,-3.61]],0,true);
  fence(m,[[59.27,6.42],[60,7.34],[62.96,7.34],[63.5,5.95],[65.25,5.01]],-22.4,true);
  fence(m,[[59.94,3.25],[61,2.36],[63.85,2.09]],-22.4,true);
  for(const [x,z,rx,rz]of [[-8,-10,6.4,1.7],[6,-10.2,5.3,1.4],[-16,-2.7,.9,5.8],[.35,10.2,9.35,1.5]]){
    const count=m.near?15:5;
    for(let k=0;k<count;k++){
      const a=(rnd()-.5)*2.24,r1=.52+rnd()*1.35,r2=.53+rnd()*1.14;
      outcrop(m,rnd,x+rx*a,z+rz*a,-4.8,r1,r2,4.8+rnd()*1.26,[0x857768,0x9b795c,0x715f52,0x827669][k%4]);
    }
  }
  if(!m.near)return;
  for(let i=0;i<222;i++){
    const x=rnd()*26.4-14.7,z=rnd()*16.2-8.1,r=.096+rnd()*.112;
    const h=r*(abs(x+1.5)>11.4||abs(z)>6.35 ? .78:.24);
    m.ring(x,z,r,r*.7,-.04,r*.33,r*.3,h,tint(0x9c8671,.66+rnd()*.74),5);
  }
  for(let i=0;i<57;i++){
    const t=rnd(),k=i%2?-1:1;
    outcrop(m,rnd,12.66+46.7*t,-5.1+9.7*t+k*(3.2+rnd()*2.5),-6-22.4*t,1.25,1.11,5.1+1.3*rnd(),0x97836e);
  }
}

// Recessed entrances have a solid door plane, with open, walkable space
// under the canopy. The fine handles and narrow clerestory are near-only.
function doors(m,x,z,w,y,h,n){
  m.box(x,z-.1,w,.2,y-.16,y+h,0x29383b);
  if(!m.near)return;
  const step=w/n;
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)/2)*step;
    m.box(u,z+.03,step-.12,.065,y+.11,y+h-.19,i%4===1?0x604d37:0x453a2c);
    m.box(u,z+.078,step-.22,.063,y+.34,y+h-.85,i%3?0x273f41:0x314849);
    m.box(u,z+.08,step-.16,.068,y+h-.64,y+h-.22,0x85683b);
    const a=u+(i%2?-1:1)*(step*.5-.19);
    m.box(a,z+.158,.05,.056,y+.84,y+1.44,bronze);
    for(const t of [.85,1.42])m.box(a,z+.14,.06,.098,y+t,y+t+.04,bronze);
  }
  m.box(x,z+.075,w,.21,y+h-.81,y+h-.71,bronze);
  m.box(x,z+.085,w,.22,y+h-.16,y+h,0x9b7944);
}
function spruce(m,x,z,h,b=-.17){
  m.disc(x,z,.13,b-.95,b+h*.6,0x735443,6);
  m.rect(x,z,.35,.35,b+h);
  const layers=m.near?5:2;
  for(let j=0;j<layers;j++){
    const v=j/layers,r=h*(.207-.126*v),t=b+2.17+(h-2.17)*v,y=b+2.17+(h-2.17)*min(1,(j+1.68)/layers);
    const c=tint(0x24473b,1+.42*v);
    m.ring(x,z,r,r,t,.065,.065,y,c,m.near?9:6,tint(c,1.18),v*2.2);
  }
}
function shrub(m,x,z,b,r){
  const c=0x34513b,n=m.near?10:6;
  m.ring(x,z,.58*r,.58*r,b,r,r,b+.52*r,c,n,null);
  m.ring(x,z,r,r,b+.52*r,.57*r,.57*r,b+1.41*r,0x406347,n,0x5c7954);
  m.rect(x,z,1.48*r,1.48*r,b+1.37*r);
  if(m.near)for(let j=0;j<4;j++){
    const q=PI*j/2;
    m.ring(x+r*.67*cos(q),z+r*.67*sin(q),r*.42,r*.42,b+.38*r,r*.3,r*.27,b+r*(1+.21*sin(2*j)),0x39583b,6,0x4c6d49);
  }
}

// A faceted roof slopes up to a radial lantern. The ribs and tall corner
// folds follow the angular plan of the museum's three exhibition halls.
function hall(m,points,x,z,base,top){
  const n=points.length;
  m.block(points,base);
  for(let i=0;i<n;i++){
    const q=points[i],r=points[(i+1)%n],w=hypot(q[0]-r[0],q[1]-r[1]);
    const at=(u,y,f=1)=>[x+(q[0]+(r[0]-q[0])*u-x)*f,y,z+(q[1]+(r[1]-q[1])*u-z)*f];
    m.wall(at(1,-.6),at(0,-.6),at(1,base),at(0,base),0xd8d6d1,TEX.stone,w/3.1,base/2);
    const e=at(1,base),a=at(0,base),b=at(0,top,.16),c=at(1,top,.16);
    m.face(e,a,b,c,i%2?0xc5c5c1:0xe6e3da);
    m.tri(b,c,[x,top,z],0x828a89);
    m.beam(a,b,.64,ivory);
    m.beam(e,a,.66,0xefeee9);
    if(!m.near)continue;
    for(let j=0;j<w/4;j++){
      const u=(j+.5)/Math.ceil(w/4),d=.59/w;
      m.face(at(u+d,2.44,1.006),at(u-d,2.44,1.006),at(u-d,5.92,1.006),at(u+d,5.92,1.006),0x344d47);
      m.beam(at(u-d,5.92,1.01),at(u+d,5.92,1.01),.16,ivory);
    }
    const edge=(s,f)=>at(s,base+(top-base)*(1-f)/.84+.095,f);
    m.face(edge(.18,.87),edge(.82,.87),edge(.82,.69),edge(.18,.69),0x748987);
    for(let j=0;j<=6;j++){
      const t=.18+.64*j/6;
      m.beam(edge(t,.89),edge(t,.67),.135,ivory);
    }
    for(const f of [.68,.88])m.beam(edge(.17,f),edge(.83,f),.17,ivory);
  }
}
function scroll(m,k){
  // Rolled white bands flanking the green glass in the front elevation.
  const pts=[[15.1,9.78],[20.7,9.78]];
  for(let j=1;j<=10;j++){
    const a=PI*j/10;
    pts.push([20.7+.79*sin(a),8.99+.79*cos(a)]);
  }
  pts.push([17.21,8.2]);
  for(let j=1;j<=10;j++){
    const a=PI*j/10;
    pts.push([17.21-.79*sin(a),7.41+.79*cos(a)]);
  }
  pts.push([25.9,6.62]);
  for(let j=1;j<pts.length;j++){
    const p=(i,d)=>[k*pts[i][0],pts[i][1]+d,54.44];
    m.beam(p(j-1,-.114),p(j,-.114),.543,0x908e87);
    m.beam(p(j-1,0),p(j,0),.62,0xf3f2ed);
  }
}
function museumFront(m){
  const low=37.55,high=18.16,h=16.72,d=54.04,a=27.18,w=y=>low+(high-low)*(y+.53)/(h+.53);
  for(const s of [1,-1]){
    const u=y=>s*w(y);
    m.face([s*low,-.53,a],[s*low,-.53,d],[s*high,h,d],[s*high,h,a],0xdcd9d2);
    for(const z of [a,d]){
      const c=z===d?0xd8d6d2:0xc2c1bb;
      m.wall([0,-.53,z],[s*low,-.53,z],[0,h,z],[s*high,h,z],c,TEX.stone,17,10);
    }
    m.beam([s*low,-.53,d-.13],[s*high,h,d-.13],.52,0xe7e6e1);
    if(m.near){
      for(const t of [a+1,a+10,d-8,d-1])m.beam([s*low,-.37,t],[s*high,h+.15,t],.19,ivory);
      for(const y of [1.16,2.68,4.2,5.72,7.24,8.76,10.28,11.8,13.32,14.84]){
        m.beam([0,y,d+.04],[u(y),y,d+.04],.042,0xc1bfb9);
        m.beam([u(y),y,a],[u(y),y,d],.085,0xc2c2be);
      }
      for(let j=1;j<15;j++){
        const x=2.51*j,y=min(h,(low-x)*(h+.53)/(low-high)-.53);
        m.beam([s*x,0,d+.058],[s*x,y,d+.058],.038,0xc5c2bb);
      }
      for(const t of [0,1]){
        const y=t?10.52:14.14;
        m.beam([s*(w(4.4)-3.3*t-1.53),4.4,54.26],[s*(w(y)-3.3*t-1.53),y,54.26],.133,0x777570);
      }
      for(let i=0;i<3;i++){
        const x=s*(14.45+1.21*i);
        m.box(x,54.16,.79,.25,1.74,3.73,0xb7b1a7);
        m.box(x,54.31,.59,.055,1.87,3.61,0x245642);
      }
      scroll(m,s);
    }
  }
  m.box(0,40.6,2*high,27.13,h-.14,h+.16,0xe1dfda);
  m.rect(0,(a+d)/2,2*low,d-a,h);
  m.box(0,54.26,35.31,.35,7.88,15.38,0xd0cec7);
  panel(m,0,54.46,7.98,34.88,7.33,patch(3,109,250,61));
  m.box(0,54.45,35.51,.59,15.28,15.57,ivory);
  if(m.near)for(const s of [1,-1]){
    m.box(14.92*s,54.54,5.2,.27,7.87,8.61,0xdfddd6);
    m.box(16.09*s,54.56,2.83,.27,8.61,9.61,0xdfddd6);
  }
  // Sloping portico sides terminate at the edges of a recessed doorway.
  const r=10.69,t=3.7,f=63.19,p=3.87,b=3.91;
  for(const s of [-1,1]){
    m.face([s*r,-.5,54],[s*r,-.5,f],[s*t,8.26,f],[s*t,8.26,54],0xe0ded8);
    m.wall([s*p,-.5,f],[s*r,-.5,f],[s*p,b,f],[s*7.17,b,f],0xcac8c0,TEX.stone,4,3);
    m.face([s*p,-.5,f],[s*p,-.5,61.64],[s*p,b,61.64],[s*p,b,f],0x85827b);
    m.rect((p+r)*.5*s,58.61,r-p,9.16,b);
    if(m.near){
      for(let i=0;i<2;i++)m.beam([s*(r-1.7-i*1.14),1.85+i*1.07,63.27],[s*(t-.21-i*1.04),7.97-i*.27,63.27],.104,0x86817a);
      m.beam([s*7.16,b,f+.04],[s*t,8.26,f+.04],.165,ivory);
    }
  }
  m.wall([-7.17,b,f],[7.17,b,f],[-t,8.26,f],[t,8.26,f],0xd6d4cd,TEX.stone,5,3);
  m.box(0,58.66,t*2,9.13,8.14,8.35,ivory);
  m.box(0,62.68,8.49,3.14,b-.16,b+.16,ivory);
  m.box(0,64.25,8.77,.22,b-.17,b+.04,0x9b8b70);
  panel(m,0,63.28,4.67,6.56,1.07,patch(3,176,250,36));
  if(m.near){
    for(const [u,v,a,c]of [[-1.12,6.35,-.41,7.05],[-.41,7.05,-.07,6.71],[-.07,6.71,.26,7.34],[.26,7.34,1.16,6.35],[-1.18,6.29,1.18,6.29]])
      m.beam([u,v,63.34],[a,c,63.34],.119,bronze);
  }
  const y=.68;
  doors(m,0,61.72,7.75,y,b-y,6);
  m.rect(0,57.92,7.74,7.88,b);
  m.rect(0,62.94,8.44,2.5,8.26,b-.14);
  entrance(m,0,66.03,8.24,4.44,4,.17,.4);
}
export function paektuMuseum(m){
  hall(m,[[-30.49,-12.21],[-30.42,-45.85],[-4.54,-59.7],[21.79,-44.13],[22.48,-12.29],[5.91,-1.67],[-10.94,-.92]],-3.9,-28.7,16.82,20.8);
  hall(m,[[-50,-1.88],[-49.81,-57.1],[-30.42,-45.85],[-30.49,-12.21]],-39.53,-28.83,9.01,14.77);
  hall(m,[[21.79,-44.13],[41.81,-54.31],[41.63,-.93],[22.48,-12.29]],31.77,-27.36,9.01,14.77);
  m.box(-2.47,12.74,16.67,29.63,-.5,14.16,0xd6d4ce,TEX.stone,3,2);
  m.rect(-2.47,12.74,16.67,29.63,14.16);
  for(const s of [-1,1]){
    m.box(-2.47+s*7.88,12.74,.91,29.63,14.06,14.62,ivory);
    if(m.near)for(let i=0;i<9;i++)m.box(-2.47+s*8.362,1.16+2.88*i,.14,1.65,5.15,10.24,0x2f564e);
  }
  m.frame(-3.05,0,0,()=>{
    museumFront(m);
    paving(m,0,62.05,79,15.48,-.15,0xb1aaa0);
    for(const k of [-1,1]){
      const x=13.94*k;
      m.box(x,60.25,18.66,10.73,-.38,.1,0x7d745d,TEX.paving);
      m.rect(x,60.25,18.66,10.73,.42);
      for(const s of [-1,1])m.box(x+s*9.26,60.25,.29,10.9,-.48,.4,0xbebcb3);
      for(const z of [54.92,65.58])m.box(x,z,18.86,.28,-.52,.43,0xbebcb3);
      for(let i=0;i<3;i++)shrub(m,k*(8.25+5.36*i),63.82,.07,1.05);
      for(let i=0;i<6;i++)spruce(m,44*k,48-i*10,6.81+1.33*sin(i*1.4+k));
    }
  });
}

// Samjiyon Hotel. Each change in height matches a separate mapped part.
// The two guest wings share a module, but only the east wing has the
// multi-storey black curtain wall. The outer corners have half drums.
const storey=3.2,salmon=0xcf967b,cream=0xefe8db,capRed=0xb84f44,clearGlass=0x263643;
function room(m,x,z,floor,index,width=2.12){
  if(!m.near)return;
  const y=floor*storey;
  panel(m,x,z,y+.57,width,2.12,patch(32*(index&7)+3,216,26,35));
}
function curtain(m,x,z,w,low,high){
  const n=Math.ceil((high-low)/6.6);
  for(let i=0;i<n;i++){
    panel(m,x,z,low+i*(high-low)/n,w,(high-low)/n,patch(147,55,106,47));
  }
}
function roomFace(m,left,right,levels,balcony,from=0){
  const [first,trim]=balcony||[0,0];
  const n=max(1,Math.round((right-left)/3.28)),step=(right-left)/n;
  const x=(right+left)*.5,w=right-left,a=from*storey,b=levels*storey;
  if(!m.near){
    m.wall([left,a,.16],[right,a,.16],[left,b,.16],[right,b,.16],balcony?0xdededa:0xe5c3ac,TEX.office,n,levels-from);
    return;
  }
  for(let i=0;i<n;i++){
    const u=left+(i+.5)*step,open=balcony&&i>=first&&i<n-trim;
    for(let j=from;j<levels;j++){
      room(m,u,.172,j,3*i+j*5+levels,min(step*.77,open?2.4:2.02));
    }
    if(!open&&n>1)m.box(left+i*step,.13,.145,.24,a+.18,b-.13,cream);
  }
  if(!balcony||n<=first+trim)return;
  const width=w-(first+trim)*step,center=x+(first-trim)*step*.5;
  // The higher segment already owns the post at each shared edge.
  const own=i=>from>0 ? i<n : i>0;
  for(let j=max(1,from);j<levels;j++){
    const y=j*storey;
    m.box(center,.52,width,1.14,y-.07,y+.13,0xdddcd6);
    m.box(center,1.07,width,.13,y+.14,y+.64,0xb8bfc1);
    m.box(center,1.09,width,.16,y+.96,y+1.05,0xf2f0e9);
    for(let i=first;i<=n-trim;i++){
      const u=left+i*step;
      if(own(i))m.box(u,1.07,.115,.13,y+.61,y+.97,0xf9f7ef);
      if(i<n-trim)m.box(u+step*.5,1.07,.077,.11,y+.61,y+.97,0xf9f7ef);
    }
  }
  for(let i=first;i<=n-trim;i++)if(own(i))m.box(left+i*step,.39,.16,.79,a,b-.14,cream);
}
function drum(m,x,z,r,sign,from,to){
  const n=m.near?12:8,a=from*storey-.18,b=storey*to;
  const point=(i,y,R=r)=>[x+sign*R*sin(PI*i/n),y,z+R*cos(PI*i/n)];
  const perimeter=[];
  for(let i=0;i<=n;i++){
    const [u,,v]=point(i,0);
    perimeter.push([u,v]);
    if(m.near)m.box(u,v,.375,.375,a,b,ivory);
    if(!i)continue;
    const face=(lo,hi,c,R=r)=>m.face(point(i-1,lo,R),point(i,lo,R),point(i,hi,R),point(i-1,hi,R),c);
    face(a,b,0xca9076);
    if(m.near){
      for(let j=from;j<to;j++)face(j*storey+.49,j*storey+2.67,i%2?0x304053:0x26303a,r+.05);
    }else face(a+.39,b-.38,clearGlass,r+.05);
    face(b-.16,b+.56,ivory,r+.24);
    m.tri([x,b+.56,z],point(i,b+.56,r+.24),point(i-1,b+.56,r+.24),0xdad7cf);
    if(!from)face(-.54,.42,0xcdc6bb,r+.08);
  }
  m.block(perimeter,b,from?a:undefined);
}
function parapet(m,x,z,w,d,t){
  m.box(x,z,w+.43,d+.47,t-.32,t+.03,ivory);
  m.box(x,z,w+.26,d+.26,t+.03,t+.38,capRed);
  if(m.near){
    for(const s of [-1,1]){
      m.box(x,z+s*(d*.5-.15),w,.22,t+.39,t+.58,0xcd6558);
      m.box(x+s*(w*.5-.15),z,.215,d,t+.39,t+.58,0xcd6558);
    }
    for(let i=0;i<w-1;i+=1.12){
      m.face([x-w*.5+i,t+.4,z+d*.5],[x-w*.5+i+.046,t+.4,z+d*.5],[x-w*.5+i+.046,t+.4,z-d*.5],[x-w*.5+i,t+.4,z-d*.5],0x923f37);
    }
  }
}
function wing(m,parts,side,depth){
  const south=side<0;
  for(const [i,[left,right,floors,roundFrom]]of parts.entries()){
    const t=floors*storey,w=right-left,x=(left+right)*.5;
    const tip=south?left:right,inner=south?right:left,outer=i+1===parts.length;
    // Shared party walls are drawn only above the adjoining roof.
    m.rect(x,-depth/2,w,depth,t);
    m.face([left,-.6,0],[right,-.6,0],[right,t,0],[left,t,0],salmon);
    m.wall([right,-.53,-depth],[left,-.53,-depth],[right,t,-depth],[left,t,-depth],0xd5a48b,TEX.office,w/3.18,floors);
    const floor=outer?-.55:parts[i+1][2]*storey-.09;
    m.wall([tip,floor,0],[tip,floor,-depth],[tip,t,0],[tip,t,-depth],0xc9957a,TEX.office,6,(t-floor)/storey);
    if(!i)m.face([inner,-.55,0],[inner,-.55,-depth],[inner,t,-depth],[inner,t,0],salmon);
    parapet(m,x,-depth/2,w,depth,t);
    if(m.near){
      m.box(x,-depth,w,.37,-.47,.47,0xb3a999);
      m.box(tip-side*.23,-depth,.51,.42,.47,t-.28,cream);
      for(let j=3;j<floors;j+=3)m.box(x,-depth,w,.41,j*storey-.09,j*storey+.15,cream);
    }
    if(roundFrom!=null)drum(m,tip,-depth*.5,4.51,side,roundFrom,floors);
    for(const a of [left+.16,right-.16])m.box(a,.176,.34,.53,-.28,t-.12,ivory);
    if(!south&&!i){
      curtain(m,x,.213,w-3.82,.4,t-1.17);
      for(let k=0;k<=5;k++)m.box(x+(k/5-.5)*(w-3.69),.36,.83,.61,.19,t-.28,cream);
      for(const k of [8,10])m.box(x,.39,w+.13,.83,k*storey-.57,k*storey+.09,ivory);
      m.box(x,.68,w+.28,.69,8*storey+.09,8*storey+.36,capRed);
      for(const a of [left+1.02,right-1.02])for(let j=0;j<floors;j++)room(m,a,.167,j,j+i,1.23);
    }else if(south){
      for(let k=0;k<3;k++){
        const a=k*storey;
        curtain(m,x,.225,w-1.08,.3+a,2.28+a);
        m.box(x,.25,w,.59,a+2.29,a+3.14,0xc6bdb2);
      }
      if(floors>3)roomFace(m,left,right,floors,[[0,1],[0,0],[1,0],[1,1]][i],3);
      m.box(x,.39,w,.84,9.24,9.55,ivory);
      m.box(x,.46,w,.97,9.54,9.81,capRed);
    }else roomFace(m,left,right,floors,i<2?null:(i===2?[1,0]:[0,1]));
    m.box(x,.14,w,.49,-.55,.41,0xc9c3ba);
  }
}
function highRise(m){
  const t=19*storey,mid=16*storey;
  m.box(-27.3,-21.95,33.6,20.7,-.55,t,0xd3a58a,TEX.office,3.36,storey);
  m.rect(-27.3,-21.95,33.6,20.7,t);
  m.box(-18.72,-37.7,14.18,11.04,-.54,11*storey,0xd7b296,TEX.office,3.3,storey);
  m.rect(-18.72,-37.7,14.18,11.04,11*storey);
  parapet(m,-18.72,-37.7,14.18,11.04,11*storey);
  if(m.near){
    for(const x of [-43.76,-33.86,-26.23,-10.84])m.box(x,-32.39,.52,.43,.19,t,cream);
    for(const x of [-25.57,-11.91])m.box(x,-43.19,.56,.39,-.13,11*storey,cream);
    for(const z of [-31.91,-23.50,-12.17])m.box(-44.09,z,.41,.54,-.14,t,cream);
    for(let i=0;i<19;i+=3){
      const y=i*storey;
      m.box(-44.18,-21.93,.47,20.72,y,y+.24,ivory);
      m.box(-27.35,-32.39,33.61,.46,y,y+.24,ivory);
    }
  }
  // A chamfer at the re-entrant corner turns the high glass shaft and
  // the crown towards the diagonal entrance, between the stepped wings.
  const a=[-22.31,-3.5],b=[-10.5,-11.6],l=hypot(b[0]-a[0],b[1]-a[1]);
  m.block([[-44.26,-11.6],b,a,[-44.26,-3.5]],mid);
  m.box(-33.28,-7.55,21.95,8.1,-.55,mid,0xd1a58d,TEX.office,3.25,storey);
  m.tri([-22.31,t,-11.6],[a[0],t,a[1]],[b[0],t,b[1]],ivory);
  m.frame(-16.405,-7.55,Math.atan2(-8.1,11.81),()=>{
    m.box(0,-.33,l,.66,-.4,t,salmon);
    curtain(m,1.9,.129,l-6.6,8.52,t-.65);
    for(const x of [-2.1,5.81])m.box(x,.209,.47,.65,9.36,t,ivory);
    m.box(l*.5-.76,.19,1.47,.62,8.55,t,ivory);
    for(let j=4;j<16;j++)m.box(-4.73,.046,4.66,.11,j*storey-.05,j*storey+.053,0xe5bda3);
    m.box(0,.31,l+.44,.94,mid-.55,mid+.97,ivory);
    m.box(-6.29,.21,1.54,.54,mid,t,ivory);
    m.box(0,.31,l+.51,1.42,t-.69,t+2.51,ivory);
    panel(m,0,1.057,t-.57,14.4,2.88,patch(146,3,107,24));
  });
  m.box(-22.53,-7.54,.59,8.39,mid-.31,t,0xe5e0d8);
  m.box(-22.51,-7.55,.81,8.64,t-.62,t+2.49,ivory);
  // East-facing return and projecting upper rooms.
  m.frame(-10.5,-21.95,-PI*.5,()=>{
    m.box(0,.11,20.66,.36,35.1,t,salmon);
    m.box(-9.86,.192,1.35,.58,35.08,t,ivory);
    m.box(9.81,.28,1.21,.63,35.08,t,ivory);
    for(let j=11;j<18;j++){
      for(let k=0;k<3;k++)room(m,-6.62+3.2*k,.337,j,k+j);
      if(m.near){
        m.box(-3.25,.86,9.71,1.73,j*storey-.24,j*storey+.12,ivory);
        m.box(-3.25,1.66,9.71,.17,j*storey+.14,j*storey+.84,0xdfd8cc);
      }
    }
    curtain(m,-.04,.336,18.36,18*storey,t);
    m.box(0,.13,21.13,1.67,t-.45,t+2.56,ivory);
    panel(m,0,1.018,t-.1,15.88,2.19,patch(146,29,107,21));
  });
  m.box(-27.28,-21.94,33.96,20.91,t-.15,t+.41,capRed);
  for(const s of [-1,1]){
    m.box(-27.33,-21.98+s*10.23,34.08,.68,t-.34,t+2.65,ivory);
    m.box(-27.33+s*16.52,-21.93,.66,20.71,t-.36,t+2.66,ivory);
  }
  for(const y of [14,15,16,17,18]){
    const z=y<16?-3.28:-11.43;
    curtain(m,-33.16,z,20.47,y*storey+.27,y*storey+2.73);
    m.box(-33.17,z+.08,21.93,.41,y*storey+2.75,(y+1)*storey+.18,ivory);
    for(let j=0;j<=5;j++)m.box(-43.38+4.08*j,z+.17,.28,.42,y*storey,(y+1)*storey,cream);
  }
  for(const j of [-43.66,-35.22,-23.01])m.box(j,-4.1,.81,.86,mid,mid+4.32,ivory);
  m.box(-33.26,-4.09,21.62,.87,mid+3.8,mid+4.86,ivory);
  for(const j of [-43.66,-23.01])m.box(j,-7.68,.78,7.24,mid+3.8,mid+4.84,ivory);
}

function lobby(m){
  const corners=[[-22.33,-3.53],[-10.55,-11.69],[1.43,-11.75],[1.43,1.01],[-12.48,13.42],[-22.33,13.42]];
  m.block(corners,9.63);
  const center=[-8,9.58,.2];
  for(const [i,a]of corners.entries()){
    const b=corners[(i+1)%corners.length],w=hypot(a[0]-b[0],a[1]-b[1]);
    const p=([x,z],y)=>[x,y,z];
    m.face(p(a,-.43),p(b,-.43),p(b,9.34),p(a,9.34),0xb8a991);
    m.tri(center,p(a,9.58),p(b,9.58),0xb45142);
    m.beam(p(a,9.41),p(b,9.41),.71,ivory);
    if(i<2||i>4)continue;
    m.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(a[1]-b[1],a[0]-b[0]),()=>{
      curtain(m,0,.102,w-.23,4.56,8.98);
      m.box(0,.23,w+.05,.69,8.66,9.43,cream);
      for(const u of [w*.5-.23,.24-w*.5])m.box(u,.34,.81,1.04,-.3,10.46,0xd7c9b8);
    });
  }
  m.frame(-4.91,6.66,-41.8*DEG,()=>{
    // The mapped entrance projects beyond the glazed lobby along the
    // bisector of the two wings. Keep the centreline clear to the doors.
    doors(m,0,.196,8.13,.68,3.72,6);
    m.rect(0,.106,8.14,.37,4.48);
    entrance(m,0,3.83,9.28,3.79,4,.17,.41);
    for(const s of [-1,1]){
      curtain(m,s*6.37,.088,4.22,.39,4.61);
      m.box(s*4.42,.57,.58,.88,.37,4.72,ivory);
      m.box(s*4.41,1.031,.21,.084,1.58,3.26,0xffdfa1);
      m.rect(s*4.42,.57,.58,.88,4.72);
      for(const [x,z]of [[4.93,5.44],[4.09,12.39]]){
        m.disc(s*x,z,.32,-.49,4.41,ivory,10);
        m.disc(s*x,z,.43,-.36,.32,0xadaa9e,10);
        m.disc(s*x,z,.41,4.17,4.58,0xc6bdb0,10);
        m.rect(s*x,z,.76,.76,4.54);
      }
      m.box(s*4.92,3.11,.19,5.74,4.09,4.49,bronze);
    }
    m.box(0,4.82,10.28,9.52,4.29,4.71,0xefe7d9);
    m.rect(0,4.82,10.28,9.52,4.71,4.23);
    const n=m.near?32:16;
    m.disc(.52,10.4,6.37,4.16,4.56,0xe3ddd1,n);
    m.disc(.52,10.4,6.4,4.56,4.7,0xc1945e,n);
    m.disc(.52,10.4,6.33,4.7,4.92,ivory,n);
    m.ring(.52,10.4,6.17,6.17,4.93,1.41,1.41,5.56,0xd5d2ca,n,0xe5e4dd);
    m.block(Array.from({length:n},(_,i)=>[.52+6.4*cos(TAU*i/n),10.4+6.4*sin(TAU*i/n)]),5.56,4.16);
    if(m.near)for(let i=0;i<16;i++){
      const u=cos(TAU*i/16),v=sin(TAU*i/16);
      m.beam([.52+u*1.39,5.59,v*1.39+10.4],[.52+6.23*u,4.94,10.4+6.23*v],.082,ivory);
      m.disc(.52+u*5.38,10.4+v*5.38,.15,4.09,4.16,0xffdfa6,8);
    }
    paving(m,0,24.91,11.29,38.63,-.105,0xbbb7ae);
  });
}

export function samjiyonHotel(m){
  highRise(m);
  m.frame(0,-11.78,0,()=>wing(m,[
    [-10.5,14.1,11],[14.1,19.1,10,7],[19.1,31.6,7,5],[31.6,44.05,5,0]
  ],1,20.74));
  m.frame(-22.35,0,-PI/2,()=>wing(m,[
    [-10.5,-3.5,14],[-17.4,-10.5,13],[-24.35,-17.4,12,10],[-36.1,-24.35,10,3],[-47.8,-36.1,3,0]
  ],-1,22.02));
  lobby(m);
  paving(m,3.43,26.22,48.7,24.48,-.151,0xaea99f);
  for(const [x,z,h]of [[-16.07,31.6,5.72],[-9.44,40.7,6.72],[24.8,6.68,5.77],[33.2,8.43,7.13],[43.11,8.48,5.5]]){
    m.disc(x,z,1.41,-.44,.16,0xb9b5ad,10);
    m.disc(x,z,1.25,.17,.23,0x71644c,10);
    m.rect(x,z,2.52,2.52,.28);
    spruce(m,x,z,h,.24);
  }
}
