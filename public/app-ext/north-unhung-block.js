// Three existing estimated shells at the uphill end of the site.
// Match the footprint and height tags. Other homes in both tiles
// keep their usual builder and collision shapes.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';

const annexes=[
  [-99565.5,-198657.406,16,14,0,11],
  [-99539.703,-198659.5,12,9,0,11],
  [-99503.797,-198633.594,28,14,2,5]
];
export default Object.assign(annex,homes);
function annex(...args){
  const {pts:p,flags,h,k,hEst}=args[0];
  const i=hEst&&p.length===8?annexes.findIndex(([x,z,f,a,b])=>flags===f&&h===a&&k===b&&
    Math.abs(p[0]-x)<.039&&Math.abs(p[1]-z)<.039):-1;
  if(i<0)return homes(...args);
  const dx=p[2]-p[0],dz=p[3]-p[1],w=Math.hypot(dx,dz),d=Math.hypot(p[4]-p[2],p[5]-p[3]);
  const site={x:(p[0]+p[4])*.5,z:(p[1]+p[5])*.5,y:66.2,angle:Math.atan2(dz,dx)*180/Math.PI};
  const m=mason(site,args),bays=annexes[i][5],span=w/bays,n=i===2?1:2,r=3.358*n+.631;
  const chalk=0xf6f3e4,green=0x77ae96,tin=0x408d7f,glass=0x52666b;
  m.block(0,-.51,0,w,.968,d,0x837f74);
  m.block(0,.411,0,w,r-.411,d,i===1?0xd2e1bf:0xa6cbb6);
  m.block(0,r-.29,0,w+.436,.327,d+.436,chalk);
  for(const s of [-1,1]){
    const q=s*d/2;
    const ridge=(x,y)=>[x*(w+.81)*.5,r+1.539*(1-y),y*(q+.42*s)];
    const roof=[ridge(-s,1),ridge(s,1),ridge(s,0),ridge(-s,0)];
    m.face(roof,tin);
    m.block(0,r-.041,q+s*.272,w+.762,.152,.401,green);
    const a=(w+.064)*s*.5;
    m.face([[a,r,q],[a,r,-q],[a,r+1.513,0]],chalk);
    for(let j=0;j<bays;j++){
      const x=(j-(bays-1)*.5)*span;
      for(let l=0;l<n;l++){
        const t=l*3.358;
        const entry=!l&&j===Math.floor(bays/2)&&s>0;
        m.rail(x,t+(entry?.324:1.002),q+s*.061,2.315,entry?2.65:1.926,.122,chalk);
        m.pane(x,t+(entry?.411:1.131),q+s*.153,2.033,entry?2.446:1.686,glass,s);
        m.rail(x,t+(entry?.412:1.121),q+s*.187,.097,entry?2.464:1.702,.094,green);
      }
    }
    m.block(a,r-.182,0,.181,.184,d,tin);
    if(n>1)m.rail(0,3.47,q+s*.093,w,.231,.189,chalk);
  }
  m.block(0,r+1.466,0,w+.798,.142,.262,tin);
  m.block(0,2.964,d*.5+.683,4.146,.291,1.543,tin);
  m.hit(0,0,w,d,r+1.51);
  return true;
}
