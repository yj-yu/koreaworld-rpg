// w1475435518. The public entrance overlooks the roundabout.
// The fallback counter on the long rear gable is for the generic shop.
import {service} from './north-tongchon-service.js';
import shops from './north-fronts.js';
import {mason} from './north-rajin-masonry.js';
import {outline,bays,floors,span,curb,doors} from './north-tongchon-walls.js';

export default Object.assign(build,shops);
function build(...args){
  const [{h,hEst,k,flags,pts:p},W,D,coll,,,,,,earcut]=args;
  if(hEst&&h===10&&k===3&&flags===24&&p.length===8&&
    Math.abs(p[0]-80580.4)<.04&&Math.abs(p[1]+153931.6)<.04&&
    Math.abs(p[2]-80618.4)<.04&&Math.abs(p[3]+153906.1)<.04){
    service(args);
    return true;
  }
  if(!(hEst&&h===10&&k===3&&flags===12&&p.length===24&&
    Math.abs(p[0]-80561.1)<.04&&Math.abs(p[1]+153951.8)<.04&&
    Math.abs(p[2]-80561.3)<.04&&Math.abs(p[3]+153947.8)<.04))return shops(...args);
  const x=80569.84,z=-153950.21,y=2.67,angle=37.45;
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
  const at=(u,v)=>[Math.fround(x+c*u-s*v),Math.fround(z+c*v+s*u)];
  const pts=new Float32Array(outline.flatMap(([u,v])=>at(u,v)));
  const m=mason({x,y,z,angle},args),top=y+curb;
  const tris=earcut(pts),first=W.p.length/3;
  for(let i=0;i<pts.length;i+=2)W.v(pts[i],top,pts[i+1],0,1,0,[.181,.17,.164],5000);
  for(let j=0;j<tris.length;j+=3)W.t(first+tris[j],first+tris[j+1],first+tris[j+2]);
  let win=0;
  for(const b of bays){
    const {i,x:u,z:v,c:a,s:d,w,round}=b;
    const [l,r]=outline[i],[e,f]=outline[(i+1)%outline.length];
    const front=i<12,main=i===doors;
    const paint=front?(round?0xd7d0c2:0xbaab9b):0xbeb3a6;
    m.face([[l,-1.12,r],[e,-1.12,f],[e,curb,f],[l,curb,r]],paint);
    const [X,Z]=at(u,v);
    const t=mason({x:X,y,z:Z,angle:angle+b.a},args);
    t.block(0,-.71,0,w+.018,1.36,.163,0x6f6860);
    t.block(0,curb-.245,0,w+.047,.34,.409,0x928778);
    if(front){
      for(const ledge of [3.58,7.09,10.36]){
        t.block(0,ledge,0,w+.04,.119,.35,0x918576);
      }
      const stone=round?.29:.434;
      t.block(-w*.5,.57,0,stone,10.823,.425,0xa09383);
      if(i===11)t.block(w*.5,.63,0,.73,10.806,.43,0xa09383);
      if(main)t.block(0,3.92,.691,w+2.78,.239,1.809,0xc2b9a8);
    }
    for(const [j,level] of floors.entries()){
      const door=main&&!j;
      const n=front?1:Math.floor(w/3.54);
      for(let t=0;t<n;t++){
        const off=w*((t+.5)/n-.5),width=front?span(b):1.41;
        const high=front?(door?2.797:2.018):1.536;
        const col=(i+j+t)%3===0?0x434b4a:0x505963;
        m.pane(u+a*off-d*.059,door?.787:level,v+d*off+a*.059,width,high,col,a,d);
        win++;
      }
    }
  }
  m.block(-1.66,curb,-20.8,4.78,2.04,3.841,0xafa493);
  m.block(-1.66,curb+2.01,-20.8,5.161,.153,4.244,0x787369);
  if(D){
    const xs=pts.filter((_,i)=>i%2===0),zs=pts.filter((_,i)=>i%2);
    coll.push({pts,x0:Math.min(...xs),z0:Math.min(...zs),x1:Math.max(...xs),
      z1:Math.max(...zs),top,k,gw:false,win,proceduralFacade:0});
  }
  return true;
}
