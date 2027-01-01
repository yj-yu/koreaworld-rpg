// The three long buildings on the east edge of Songo-ri. Retain
// the two returns of the north shed and the gap between them.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {storehouse} from './north-songo-doors.js';

// First vertex and measured local frame. Height and use are estimates.
const outlines=[
  [-128127.4,-88006,-128087.051,-88021.102,-33.03,17.58, // w1137882944
    [[0,4.291,83.874,10.104],[-36.582,-5.04,10.886,8.558],[36.871,-5.04,10.117,8.56]]],
  [-128130.2,-88033.4,-128102.602,-88044.5,-32.417,18.11, // w1137882945
    [[0,0,58.395,10.846]]],
  [-128074.9,-87920,-128034.648,-87939.102,-32.323,17.37, // w1137882943
    [[0,0,88.282,10.804]]]
];
export default Object.assign(build,homes);

function build(...args){
  const {k,h,hEst,flags,pts:p}=args[0];
  if(k===0&&hEst&&h===12)for(const [i,[x0,z0,x,z,angle,y,parts]] of outlines.entries()){
    if(flags!==(i?28:12)||p.length!==(i?8:16)||Math.hypot(p[0]-x0,p[1]-z0)>.055)continue;
    const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
    // Return revised footprints to the original worker.
    for(let j=0;j<p.length;j+=2){
      const a=p[j]-x,b=p[j+1]-z;
      if(!parts.some(([u,v,w,d])=>Math.abs(Math.abs(a*c+b*s-u)-w/2)<.22&&
        Math.abs(Math.abs(b*c-a*s-v)-d/2)<.22))return homes(...args);
    }
    for(const [u,v,w,d]of parts){
      const site={x:x+u*c-v*s,y,z:z+u*s+v*c,angle};
      storehouse(mason(site,args),w,d,i,v<0,u);
    }
    return true;
  }
  return homes(...args);
}
