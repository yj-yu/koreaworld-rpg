import {stalk} from './north-kumya-blade.js';
import {dirt,field} from './north-kumya-paint.js';
import {source} from './north-kimchaek-kit.js';

const {sin,cos,floor}=Math;
// A footpath runs between the short and long strips. The west
// plot stays inside the turning circle of the ox and both wheels.
const strips=[
  [6.315,-21.222,1.073,18,1],[6.315,3.687,32.617,18,1],
  [-6.401,-13.721,4.616,11,-1],[-6.401,6.966,26.471,11,-1],
  [-25.038,-14.584,1.534,13,-1],[-25.038,4.273,24.193,13,-1]
];
const pitch=.839;
// Shorten the six furrows under the raised shelter and its ladder.
// Keep the head of the path open between the two blocks of maize.
const last=(x,i,start,end)=>x>0&&start<0&&i<6?-3.413:end;

export function* ridges(k,land){
  for(const [x,start,end,n,s] of strips){
    for(let i=0;i<n;i++){
      const u=x+i*s*pitch,tip=last(x,i,start,end);
      const rows=Math.ceil((tip-start)/3.65);
      function p(h,v,z){
        return [u+v,land(u+v,z)+h,z];
      }
      let old;
      for(let j=0;j<=rows;j++){
        const z=start+(tip-start)*j/rows;
        const h=j===0||j===rows?.044:.139;
        const row=[p(.025,-pitch/2,z),p(h,0,z),p(.025,pitch/2,z)];
        if(old)for(let t=0;t<2;t++){
          k.face(old[t],row[t],row[t+1],old[t+1],
            t?0x886046:0x9a7153,dirt,shade(i,j));
        }
        old=row;
      }
      if(i%5===0)yield;
    }
  }
}
function shade(i,j){
  return .937+.057*sin(i*31+j);
}

export function* stand(k,land){
  const r=source(11823);
  for(const [x,start,end,n,s] of strips){
    for(let j=0;j<n;j++){
      const u=x+j*s*pitch;
      const near=j===0&&x> -20;
      const tip=last(x,j,start,end);
      const count=Math.ceil((tip-start)/(near?.659:1.365));
      for(let i=0;i<count;i++){
        const a=u+.103*(r()-.5);
        const z=start+(i+.416+r()*.168)*(tip-start)/count;
        const h=1.986+r()*.689,base=land(a,z)-.037;
        if(near){
          stalk(k,r,a,base,z,h);
          if(i%9===0)yield;
          continue;
        }
        const tone=[0xf6f7f1,0xb6c1ad,0xd2d2c8,0xced9c2][floor(4*r())];
        function card(t,d){
          const dx=cos(t)*d,dz=sin(t)*d,lean=(r()-.5)*.193;
          const p=(m,l)=>[a+m*dx+lean*l,base+h*l,z+m*dz];
          k.face(p(-1,0),p(1,0),p(1,1),p(-1,1),tone,field[floor(r()*3)],.512);
        }
        card(1.335+r()*.427,.906+r()*.181);
        if(j<3||j===n-1||i<2||i>=count-2||(i+j)%4===0){
          card(.61*r()-.325,.765);
        }
      }
      if(j%5===0)yield;
    }
  }
}
