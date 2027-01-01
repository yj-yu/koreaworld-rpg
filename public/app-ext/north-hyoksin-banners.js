// The photographs show a second line of red standards on white
// feet. Keep them behind the moving line and off the entrance route.
import {rod} from './north-moorings.js';
const {PI,sin,cos}=Math;
export const stands=[];
for(const s of [-1,1])for(const u of [6.68,10.821]){
  stands.push([u*s,21.614]);
}

export function standards(k,at,add){
  add('standards');
  for(const [x,z] of stands){
    const y=at(x,z);
    for(let j=0;j<3;j++){
      const a=2*PI*j/3;
      rod(k,[x,y+.278,z],[x+.291*cos(a),y+.021,z+.291*sin(a)],.051,0xe0ddd4);
    }
    k.barrel(x,z,[[y+.085,.031,0xf4ebe1],[y+2.69,.021,0xf1edd8],
      [y+2.727,.042,0xb8a97c],[y+2.812,.002,0xe1b750]],7);
    const p=(i,j)=>{
      const u=i/6,a=u*.51+j*.254;
      return [x-u*(.891+.126*j),y+2.633-j*.967-.27*u+.069*u*cos(a*8+x),
        z+.297*u+(.104+.045*u)*sin(2*i+.426*j+x)*Math.min(1,4*u)];
    };
    for(let i=0;i<6;i++)
      k.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),i%2?0xe32530:0xce152d);
  }
}
