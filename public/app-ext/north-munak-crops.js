import {source} from './north-kimchaek-kit.js';
import {clump} from './north-munak-grass.js';
import {foliage,path,stalk} from './north-munak-swatch.js';

// Leave both entrances clear. The last ridge ends before the bend in
// the road. These are plausible cultivated strips, not surveyed beds.
const plots=[
  [-23.37,16.091,10,15,1.371,1.199],
  [15.116,16.385,11,19,1.172,1.243],
  [-48.756,-17.245,14,19,1.42,1.746]
];
export function* ridges(k,land){
  for(const [x,v,n,m,dx,dz] of plots){
    const dy=dx*.448;
    for(let i=0;i<n;i++){
      const u=x+i*dx;
      let prev;
      for(let j=0;j<m+2;j+=2){
        const z=v+dz*Math.min(j,m);
        const row=[-dy,0,dy].map(d=>[u+d,land(u+d,z)+(d?.051:.146),z]);
        if(prev)for(let a=0;a<2;a++){
          k.face(row[a],row[a+1],prev[a+1],prev[a],a?0xae916c:0xd5b185,path);
        }
        prev=row;
      }
      if(i%3===0)yield;
    }
  }
}
function pepper(k,x,y,z,r){
  const h=.491+.463*r();
  clump(k,x,y,z,.837+r()*.378,h,r()*3,0xf1ffdd,foliage);
  if(r()>.364)return;
  for(let i=0;i<3;i++){
    const u=x+r()*.354-.22,b=y+.418*h+r()*.193;
    const v=z+.327+r()*.075;
    k.face([u-.019,b,v],[u-.034,b+.172,v-.055],[u+.034,b+.164,v-.049],null,0xbe3920);
    k.face([u-.019,b,v],[u+.034,b+.164,v-.049],[u+.018,b+.091,v+.017],null,0xe2421d);
  }
}
// Short leaves remain below the taller summer and autumn stalks.
export function* sprouts(k,land){
  const r=source(1866);
  for(const [x,v,n,m,dx,dz] of plots){
    for(let i=0;i<n;i++){
      for(let j=0;j<m;j++){
        const u=x+dx*i,z=v+(j+.412)*dz;
        const w=.342+r()*.219;
        clump(k,u,land(u,z)+.076,z,w,.224+r()*.15,r()*3,0xcfeca4,foliage);
      }
      if(i%2===1)yield;
    }
  }
}
export function* rows(k,land){
  const r=source(87142);
  for(const [x,v,n,m,dx,dz] of plots){
    for(let i=0;i<n;i++){
      for(let j=0;j<m;j++){
        const u=x+dx*i+(r()-.5)*.229,z=v+(j+.336+r()*.24)*dz;
        const y=land(u,z)+.063;
        if(x<0&&v>0)pepper(k,u,y,z,r);
        else clump(k,u,y,z,1.047+r()*.573,.896+r()*.938,r()*3,0xefffcd,stalk);
      }
      yield;
    }
  }
}
