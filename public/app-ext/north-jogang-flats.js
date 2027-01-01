// Three equal spans on the paddy side of Jogang-ri. A survey changing
// a footprint or supplying a height must win over this photo estimate.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {gables} from './north-jogang-roof.js';
import {limewash,apron} from './north-jogang-lime.js';
import {flats} from './north-jogang-bays.js';

const row=[
  [-34053.3,-24400.1,8,0xe6e6dc], // w442862815
  [-34032.2,-24385.1,7.5,0xdddeda], // w503420818
  [-34008.9,-24369.3,8,0xe6e4de], // w503420819
];
export default Object.assign(houses,homes);

function houses(...args){
  const [{pts:p,k,h,flags,hEst},,near,coll,,,ground]=args;
  if(!hEst||flags!==140||k!==2||p.length!==8)return homes(...args);
  const i=row.findIndex(([x,z,y])=>h===y&&Math.abs(x-p[0])<.008&&Math.abs(z-p[1])<.008);
  if(i<0)return homes(...args);
  const u=p[2]-p[0],v=p[3]-p[1],w=Math.hypot(u,v),c=u/w,s=v/w;
  const x=(p[0]+p[2]+p[4]+p[6])/4,z=(p[1]+p[3]+p[5]+p[7])/4;
  const d=Math.hypot(p[4]-p[2],p[5]-p[3]),a=w*.5,b=d*.5;
  if(Math.abs(w-19.38)>.14||Math.abs(d-11.81)>.14||Math.abs(c-.814)>.01||s<0)
    return homes(...args);
  for(let n=0;n<4;n++){
    const h=n===0||n===3?-a:a,t=n<2?b:-b;
    if(Math.hypot(x+c*h-s*t-p[2*n],z+s*h+c*t-p[2*n+1])>.135)return homes(...args);
  }
  // The north side abuts a bank. Set the shared entry on that grade.
  const y=ground(x-s*b,z+c*b),door=ground(x+s*b,z-c*b)-y;
  const m=mason({x,z,y,angle:Math.atan2(s,c)*180/Math.PI},args);
  const lime=row[i][3],floor=2.76,eave=.71+3*floor,rise=2.44;
  m.block(0,-1.35,0,w,2.06,d,0x928e84);
  m.block(0,.71,-.585,w,eave-.71,d-1.17,lime);
  m.block(0,.71,b-.585,8.46,eave-.71,1.17,lime);
  for(const side of [-1,1])m.block(side*(a+7.72)*.5,.71,b-.585,a-7.72,eave-.71,1.17,lime);
  flats(m,i,a,b,floor,door,near);
  gables(m,i,a,b,eave,rise,lime,near);
  if(near){
    limewash(m,i,a,b,floor,eave);
    apron(m,i,b,(u,v)=>ground(x+c*u-s*v,z+s*u+c*v)-y);
    m.hit(0,0,w,d,eave+rise);
    const part=coll[coll.length-1];
    part.pts=p;
    part.x0=Math.min(p[0],p[2],p[4],p[6]);
    part.x1=Math.max(p[0],p[2],p[4],p[6]);
    part.z0=Math.min(p[1],p[3],p[5],p[7]);
    part.z1=Math.max(p[1],p[3],p[5],p[7]);
    part.ridge=[x-c*a,z-s*a,x+c*a,z+s*a,rise,b,0];
    // A second ridge lets a walker follow the valley where the planes meet.
    m.hit(0,b*.5,8.54,b,eave+rise,eave);
    coll[coll.length-1].ridge=[x,z,x-s*b,z+c*b,rise,4.27,0];
  }
  return true;
}
