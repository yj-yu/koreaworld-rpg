import {sweep,line} from './north-oxen.js';
import {rod} from './north-moorings.js';
const {sin,cos}=Math;
function sack(k,x,y,z,i){
  const yaw=sin(i*17.6)*.048;
  const body=i%3===0?0xb29e76:i%3===1?0xbba57b:0xb9ae92;
  const p=t=>[x+t,y+.012*cos(5*t+3*i),z+yaw*t];
  sweep(k,[
    [...p(-.419),.057,.134,0x968669],
    [...p(-.367),.102,.183,body],
    [...p(-.233),.132,.227,body],
    [...p(.051),.144,.245,i%3===1?0xc7ac7d:body],
    [...p(.226),.136,.206,body],
    [...p(.327),.091,.122,body],
    [...p(.353),.043,.063,0x96714d],
    [...p(.386),.055,.087,0xad9274],
    [...p(.401),.046,.095,0xc2a988]
  ],9);
  for(const t of [-.07,-.043]){
    const [u,v,w]=p(t);
    for(let m=0;m<12;m++){
      const at=a=>[u,v+.143*cos(a),w+.249*sin(a)];
      rod(k,at(m*.524),at((m+1)*.524),.007,i%3?0x847754:0x75644e);
    }
  }
}
export function freight(k){
  let n=0;
  for(const z of [-.245,.245])for(const x of [-.417,.468]){
    sack(k,x,.349,z,n++);sack(k,x+.034,.581,z+.016,n++);
  }
  for(const x of [-.398,.486]){
    sack(k,x,.791,.011,n++);
    const points=[];
    for(const [u,v] of [[.099,-.659],[.634,-.587],[.805,-.353],[.946,-.092],
      [.958,.078],[.771,.436],[.635,.581],[.091,.659]]){
      points.push([x+.122*v,u,v]);
    }
    line(k,points,.012,0x735539);
  }
}
