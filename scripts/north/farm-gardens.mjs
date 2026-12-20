// The 10 m terrain grid in the farm's frame, sampled from the decoded
// tile at the time of modelling. Heights are decimetres above the site
// origin. Paths and the foot of each wall follow the same diagonals.
import { PI, cos, sin, tint } from './model-kit.mjs';

const field=[
  [23,18,13,8,6,5,4,3,0,-2,-5,-7,-11,-14,-17],
  [21,15,9,4,3,1,0,-1,-4,-6,-9,-11,-14,-17,-20],
  [19,13,6,0,-1,-2,-4,-5,-7,-10,-12,-15,-17,-20,-22],
  [24,18,11,5,3,1,-2,-4,-7,-11,-14,-17,-20,-22,-24],
  [29,23,16,10,7,4,1,-2,-7,-11,-16,-20,-22,-24,-26],
  [34,28,21,15,11,7,3,-1,-7,-12,-17,-22,-24,-26,-27],
  [39,33,26,20,15,10,5,0,-6,-12,-19,-25,-26,-27,-29],
  [39,33,26,20,15,10,5,0,-6,-11,-17,-22,-24,-25,-26],
  [39,33,26,20,15,10,5,0,-5,-10,-15,-20,-21,-22,-24],
];
const r=1.54*PI/180,c=cos(r),s=sin(r);
function level(x,z){
  const X=(x*c-z*s+69.928)/10,Z=(x*s+z*c+50.699)/10;
  const i=Math.floor(X),j=Math.floor(Z),u=X-i,v=Z-j;
  const a=field[j][i],b=field[j][i+1],d=field[j+1][i],e=field[j+1][i+1];
  return (u+v<=1 ? a*(1-u-v)+b*u+d*v : b*(1-v)+d*(1-u)+e*(u+v-1))/10;
}
const both=[-1,1],white=0xffffff,sea=0x80af9c,cap=0x547f79;
const lime=0xeee9de,base=0x8f8a7b,russet=0x914a43,blue=0x4d8ab2;
// Blue double leaves are folded back into the court. The taper in the
// stone base takes up the crossfall without changing the walking surface.
function gate(m,x,z,paint){
  const foot=level(x,z),top=foot+1.56;
  m.frame(x,z,-PI/2,()=>{
    for(const sign of both){
      const u=1.66*sign;
      m.rect(u,0,.49,.49,top+.16);
      m.box(u,0,.45,.44,foot-.43,top+.058,russet);
      m.box(u,0,.52,.51,top,top+.067,lime);
      m.box(u,0,.56,.57,top+.061,top+.145,russet);
      const hinge=sign*1.31,h=foot+.23;
      m.box(hinge,-.74,.09,1.44,h,h+.91,paint);
      m.rect(hinge,-.74,.14,1.45,h+1.23);
      m.box(hinge,-.74,.122,1.48,h+1.18,h+1.24,paint);
      if(m.near){
        for(const k of both){
          m.box(u,k*.239,.293,.045,foot+.21,top-.12,sea);
          m.box(hinge,-.74+k*.691,.14,.084,h-.07,h+1.29,paint);
        }
        m.box(hinge,-.74,.13,1.43,h+.82,h+.901,paint);
        for(let i=0;i<8;i++){
          const v=-1.36+.177*i;
          m.box(hinge,v,.11,.157,h+.016,h+.81,tint(paint,.92+.13*cos(i*31)));
          m.box(hinge,v,.046,.046,h+.87,h+1.2,paint);
        }
        m.box(hinge,-1.29,.146,.165,h+.63,h+.693,0x454442);
      }
      for(let j=0;j<2;j++){
        const mid=sign*(3.11+j*2.53);
        const h=level(x,z-mid)+1.28;
        const y=foot-.69;
        m.box(mid,0,2.54,.25,y,h,lime);
        m.rect(mid,0,2.54,.33,h+.14);
        m.box(mid,0,2.55,.31,y,h-.93,base);
        m.box(mid,0,2.55,.33,h,h+.104,sea);
        if(!m.near)continue;
        m.box(mid,0,2.54,.39,h+.091,h+.15,cap);
        m.box(mid+sign*1.19,0,.14,.34,h-.96,h+.035,sea);
        for(const k of both){
          const a=k*.141;
          m.face([mid-1.26,h-.905,a],[mid+1.26,h-.905,a],
            [mid+1.26,h+.016,a],[mid-1.26,h+.016,a],white,13);
        }
      }
    }
  });
}
// Short runs of bare earth connect the five front steps. Fit each
// strip to the terrain instead of flattening the ground under a street.
function strip(m,x,z,a,b,w,h,kind,color){
  const len=Math.hypot(a-x,b-z),n=Math.ceil(len/(m.near?2.13:4.31));
  const point=(j,s)=>{
    const r=(j/n),d=s*w/2;
    const u=x+r*(a-x)-d*(b-z)/len,v=z+r*(b-z)+d*(a-x)/len;
    return [u,level(u,v)+h,v];
  };
  for(let i=0;i<n;i++){
    const c=tint(color,1+.025*sin(i*51+x*3));
    m.face(point(i,-1),point(i+1,-1),point(i+1,1),point(i,1),c,kind);
  }
}
function yards(m,homes){
  // Rectangular vegetable plots are visible between rows in photo
  // 47897354. The division of the land and plantings are estimates.
  const plot=(x,z,w,d)=>{
    const step=m.near?2.14:4.26,nx=Math.ceil(w/step),nz=Math.ceil(d/step);
    const point=(i,j)=>{
      const u=x+w*i/nx,v=z+d*j/nz;
      const f=.82+.096*cos(.22*u+.16*v)+.071*sin(.31*v-.15*u);
      const rgb=tint(0x9aaa56,f);
      return [[u,level(u,v)+(m.near?.032:.053),v],rgb];
    };
    const row=j=>Array.from({length:nx+1},(_,i)=>point(i,j));
    let a=row(0);
    for(let j=1;j<=nz;j++){
      const b=row(j);
      for(let i=0;i<nx;i++){
        m.vertex(...a[i],9,[0,0]);m.vertex(...a[i+1],9,[1,0]);m.vertex(...b[i],9,[0,1]);
        m.vertex(...a[i+1],9,[1,0]);m.vertex(...b[i+1],9,[1,1]);m.vertex(...b[i],9,[0,1]);
      }
      a=b;
    }
  };
  m.turf(()=>{
    plot(-51,-38.8,18,43.18);
    plot(-33,-38.8,18,45.13);
    plot(-15,-38.8,33,47.14);
    plot(18,-38.8,14,47.92);
    plot(32,-10.45,24,20.77);
    if(!m.near)return;
    for(const [x,z,a,b]of m.site.walks){
      // Leave the steps bare. Lanes meet the cross path at its edges.
      const door=homes.find(([u,v])=>Math.hypot(u+4.97-x,v+1.77-z)<.01);
      if(door){
        const first=door[0]+5.30+.333*door[3];
        strip(m,first,z,a-.92,b,1.88,.068,10,0xc2ac87);
      }else if(x===a)strip(m,x,z,a,b,1.84,.068,10,0xafa17c);
      else strip(m,x+.92,z,a-.92,b,1.84,.068,10,0xafa17c);
    }
  });
}
// Raised ridges and low leaves. Soil follows the first snow and remains
// visible once the plants have died back. Keep the road and all paths free.
function beds(m,x,z,n,length,phase){
  const gap=1.09;
  m.turf(()=>{
    const w=n*gap;
    strip(m,x+w/2,z,x+w/2,z+length,w,m.near?.085:.11,11,0x735331);
    if(!m.near)return;
    for(let j=0;j<n;j++){
      const u=x+(j+.5)*gap;
      const p=(v,s,t)=>[u+s,level(u+s,z+v)+t,z+v];
      for(let i=0;i<length;i+=2){
        const v=Math.min(i+2,length);
        for(const side of both){
          const a=side*.27,b=side*.49;
          m.face(p(i,a,.197),p(v,a,.197),p(v,b,.083),p(i,b,.083),0x674734,11);
        }
        m.face(p(i,-.27,.197),p(v,-.27,.197),p(v,.27,.197),p(i,.27,.197),0x8c6546,11);
      }
    }
  });
  m.foliage(()=>{
    for(let j=0;j<n;j++){
      const u=x+(j+.5)*gap;
      const green=tint(j%3?0x65813b:0x507438,1+.14*cos(j*52+phase));
      if(!m.near){
        strip(m,u,z,u,z+length,.68,.224,12,green);
        continue;
      }
      // Each rosette sits on top of its own sloping ridge. The outer
      // leaves curl outward and the lighter centre tips remain upright.
      for(let v=.36;v<length-.19;v+=.76){
        const x=u+.059*sin(j*4.4+v*6.2),w=z+v+.051*sin(7*v+3.1*j);
        const y=level(x,w)+.189,a=13.71*v+3*j;
        const c=tint(green,.97+.19*sin(a));
        const root=[x,y,w],size=.85+.13*cos(v*51+j*11);
        for(let i=0;i<6;i++){
          const t=a+i*2*PI/6,lift=.17+.065*sin(3*t+.5*j);
          const pt=(r,h,b=0)=>[x+r*size*cos(t+b),y+h*size,w+r*size*sin(t+b)];
          const left=pt(.247,lift+.02,-.69),right=pt(.24,lift,.68);
          const tip=pt(.392,lift*1.22);
          m.face(root,left,tip,right,tint(c,.94+.16*sin(7*i+v)));
          if(i%2===0){
            const k=pt(.11,.34);
            m.tri(root,right,k,tint(c,1.32));
            m.tri(root,k,left,tint(c,1.48));
          }
        }
      }
    }
  });
}
// Tall orange flower heads frame the blue gate in the 2013 view.
function flowers(m,x,z){
  if(!m.near)return;
  m.foliage(()=>{
    for(const s of both){
      for(let j=0;j<19;j++){
        const u=x+.48+.12*cos(j*2.47),v=z+s*(1.67+.108*j);
        const b=level(u,v),h=b+.46+.24*cos(j*4.31+s)+.46*(1-j/19);
        const a=[u,b+.021,v],p=[u+.16*sin(j*8),h,v+.12*cos(j*6.75)];
        m.beam(a,p,.023,0x454a23,3);
        for(let k=0;k<5;k++){
          const t=k*1.23+j*2.61,y=b+(h-b)*(.23+.12*k);
          const tip=[u+.25*cos(t),y+.15+.05*sin(j),v+.19*sin(t)];
          m.tri([u,y,v],tip,[u+.21*cos(t-.61),y+.09,v+.13*sin(t-.62)],
            tint(0x426329,1+.26*cos(j*3+k*2)));
        }
        const col=j%3===1?0xe37324:0xffa220;
        const edge=i=>[p[0]+.064*cos(i*PI/3),h+.018*cos(i*PI),p[2]+.064*sin(i*PI/3)];
        for(let i=0;i<6;i++){
          m.tri(edge(i),edge(i+1),[p[0],h+.049,p[2]],i%2?col:0xffbc39);
          m.tri(edge(i),edge(i+1),[p[0],h-.055,p[2]],col);
        }
      }
    }
  });
}

// Forked fruit trees beside the short garden walls, as in the street
// views. Winter removes the crown but keeps both trunk and bare twigs.
function orchard(m,x,z,h,phase){
  const b=level(x,z),trunk=0x604a39;
  m.rect(x,z,.38,.38,b+.55*h);
  m.ring(x,z,.156,.15,b-.14,.05,.05,b+h*.77,trunk,5);
  const n=m.near?7:1;
  for(let j=0;j<n;j++){
    const a=j*2.41+phase,r=m.near?h*(.245-.032*j):0;
    const p=[x+r*cos(a),b+h*(m.near?.51+.054*j:.71),z+r*sin(a)];
    if(m.near){
      const q=[x+.54*r*cos(a+.35),p[1]-.119*h,z+.54*r*sin(a+.35)];
      m.beam([x,p[1]-.25*h,z],q,.134,trunk);
      m.beam(q,p,.081,trunk);
      for(const s of both){
        const u=a+.91*s;
        m.beam(p,[p[0]+.136*h*cos(u),p[1]+.101*h,p[2]+.136*h*sin(u)],.04,trunk);
      }
    }
    m.foliage(()=>{
      const size=m.near?.207:.333;
      const corner=(i,k,v)=>{
        const t=i*PI/3+a,d=k*size*h*(1+.23*cos(3*t+j));
        return [p[0]+d*cos(t),p[1]+size*h*(v+.17*sin(t*2.31+j)),p[2]+d*sin(t)];
      };
      const green=tint(0x466534,.79+.06*j+.09*cos(phase*5));
      for(let i=0;i<6;i++){
        const u=corner(i,1,-.31),v=corner(i+1,1,-.31);
        m.tri([p[0],p[1]-size*h*.91,p[2]],u,v,tint(green,.84));
        const t=[p[0],p[1]+.94*size*h,p[2]];
        if(!m.near){m.tri(u,v,t,green);continue;}
        const g=corner(i,.73,.53),l=corner(i+1,.73,.53);
        m.face(u,v,l,g,tint(green,.94+.136*cos(7*i+j)));
        m.tri(g,l,t,tint(green,1.28));
        if(!(i%2))m.tri(u,v,corner(i+.28,1.19,0),tint(green,1.19));
      }
    });
  }
}
export function gardens(m,homes){
  yards(m,homes);
  for(const row of [
    [9.12,-4.33,5.92,.17],[7.4,5.94,3.31,1.14],[3.04,-8.37,5.79,.74],
    [-26.61,4.96,5.11,.58],[-23.94,-6.94,4.07,.5],[-26.18,-22.41,5.29,.73],
    [10.08,-31.41,5.47,.08],[47.17,7.15,4.03,.79],[49.83,-2.18,5.29,.17],
    [30.94,-5.26,4.87,1.43],[32.34,4.47,4.45,1.21],
  ])orchard(m,...row);
  gate(m,10.87,1.77,blue);
  flowers(m,10.87,1.77);
  gate(m,51.86,3.83,cap);
  gate(m,-22.71,-26.57,blue);
  beds(m,20.44,-7.24,9,15,2);
  beds(m,-16.59,-8.26,6,12,0);
  beds(m,18.26,-36.73,11,20,1);
  beds(m,-16.23,-34.12,6,19,3);
  beds(m,-49.11,-36.77,5,18,4);
}
