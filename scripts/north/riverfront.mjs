import { TEX, tint } from './model-kit.mjs';

import { promenade } from './embankment.mjs';
import { reviewingStand } from './reviewing-stand.mjs';
import { perimeter } from './civic.mjs';

const edge=0xf7efdd;
const side=[-1,1];

// Curved hip, raised corners, hip ridges, eave shadow and a separate under-eave frieze.
export function roof(m,x,z,w,d,y,rise,paint=0x277978,lip=0xc8d2c5) {
  const n=m.near?14:8, rows=m.near?6:3;
  const a=w/2,b=d/2,dx=Math.max(0,a-b)*.88,dz=Math.max(0,b-a)*.88;
  const corners=[[a,b],[a,-b],[-a,-b],[-a,b]];
  const crown=[[dx,dz],[dx,-dz],[-dx,-dz],[-dx,dz]];
  function point(i,u,v) {
    const j=(i+1)%4, q=u*2-1;
    const mix=k=>(1-v)*((1-u)*corners[i][k]+u*corners[j][k])+v*((1-u)*crown[i][k]+u*crown[j][k]);
    const curve=(.35*v+.65*v*v);
    const h=rise*(curve+Math.pow(q,6)*(.19*(1-v)*(1-v)+.07*v*v));
    return [x+mix(0),y+h,z+mix(1)];
  }
  m.box(x,z,w*.85,d*.85,y-1.25,y+.15,0x254c4e);
  for(let i=0;i<4;i++){
    for(let k=0;k<n;k++){
      const u=k/n,v=(k+1)/n,p=point(i,u,0),q=point(i,v,0);
      const down=([x,y,z],h)=>[x,y-h,z];
      m.face(p,q,down(q,.65),down(p,.65),0x224b4d);
      m.face(p,q,down(q,.16),down(p,.16),lip);
      for(let t=0;t<rows;t++){
        const l=t/rows,r=(t+1)/rows;
        m.face(point(i,u,l),point(i,v,l),point(i,v,r),point(i,u,r),
          tint(paint,.84+l*.22+(k%2)*.025),TEX.tile);
      }
      if(m.near && k%2===0) m.beam(down(p,.26),[x+(p[0]-x)*.80,p[1]-1.2,z+(p[2]-z)*.80],.29,0x944c38);
    }
    for(let j=0;j<rows;j++) m.beam(point(i,0,j/rows),point(i,0,(j+1)/rows),.46,lip);
    if((i%2===0 && dz>0)||(i%2===1 && dx>0))
      for(let j=0;j<n;j++)m.beam(point(i,j/n,1),point(i,(j+1)/n,1),.61,lip);
  }
}

export { study } from './study-house.mjs';
export { juche } from './stone-tower.mjs';

export function square(m) {
  promenade(m);
  const pavement=(a,b,z,c)=>{
    m.wall([a,.10,c],[b,.10,c],[a,.10,z],[b,.10,z],0xcac3b8,TEX.paving,12,16);
  };
  // Avoid lifting the roads that cross the west and mid-square axes.
  if(m.near) {
    for(let x=-135;x<0;x+=15) for(let z=-55;z<95;z+=15)pavement(x,x+15,z,z+15);
    for(let x=33;x<123;x+=15) for(let z=-25;z<65;z+=15)pavement(x,x+15,z,z+15);
  }
  reviewingStand(m);
  perimeter(m);
  // Lamp standards along the two margins of the square.
  if (m.near) for (const s of side) for(let i=0;i<6;i++){
    const x=-120+i*21, z=21+s*87;
    m.box(x,z,.25,.25,-1,7.6,0x5e6866);
    m.beam([x,7.55,z],[x,8.6,z-s*2.8],.2,0x667273);
    m.box(x,z-s*3,.52,1.1,8.4,8.74,0xfffae3);
  }
}

export { theatre } from './grand-theatre.mjs';
