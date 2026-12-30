// Workboats in small groups between transverse lines. Use one mesh
// for all hulls and leave room beyond the foredeck for the breast rope.
import { rod } from './north-moorings.js';

const rope=0xd6c5a2,iron=0x494137,orange=0xe6753b;
const {PI,sin,cos}=Math;

export function* lines(k,boats){
  // Rows, the first two seen end-on from the inner wall.
  for(const [z,from,n] of [[51,11.6,5],[51,53,3],[76,11.3,4],[102,11.2,8]]){
    const at=boats.length;
    for(let i=0;i<n;i++){
      const phase=at*1.484+i*1.116;
      boats.push({x:from+i*3.53+.08*cos(phase),z:z+.179*sin(phase),
        a:PI/2+.032*cos(phase*.93),phase});
    }
    if(from<30){
      for(const j of [-1,1]){
        const v=z+j*6.07;
        const lead=j<0?.79:1.048;
        for(const [x,u] of [[6.6,9],[72.9,70.5]]){
          k.box(x,1.913,v,.245,.183,.208,iron);
          rod(k,[x,1.977,v],[u,lead,v],.022,rope);
        }
        rod(k,[9,lead,v],[70.5,lead,v],.018,rope);
        for(const u of [29.6,45.8,61.3])
          k.barrel(u,v,[[lead-.092,.078,orange],[lead,.118,orange],[lead+.085,.069]],6);
      }
    }
    for(let i=at;i<boats.length;i++){
      const {x,z:v,a}=boats[i];
      rod(k,[x+3.81*cos(a),1.122,v+3.81*sin(a)],[x+.214,1.048,z+6.07],.017,rope);
      rod(k,[x-.773-4.613*cos(a),.821,v-4.613*sin(a)],[x-.642,.79,z-6.07],.014,rope);
    }
    yield;
  }
}
