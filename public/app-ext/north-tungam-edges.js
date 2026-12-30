// Leaf litter hides the straight edge between the shade under the
// bushes and the path. Take the outside sprays from the hedge itself.
import {row,crown} from './north-tungam-hedge.js';
import {seed,trail,seam} from './north-tungam-paint.js';
import {plots} from './north-tungam-rows.js';
import {tuft} from './north-tungam-shoot.js';

export function* mulch(k,read){
  const r=seed(3719);
  for(const [i,a,b]of plots()){
    if(i>6)break;
    const n=Math.ceil((b-a)/2.169);
    for(let j=0;j<n;j++){
      const point=(m,d)=>{
        const x=a-.428+(j+m)*(b-a+.856)/n;
        const z=row(x,i)+d*(.891+.092*Math.sin(x*1.727));
        return [x,read(x,z)+.043,z];
      };
      k.face(point(1,-1),point(0,-1),point(0,1),point(1,1),0x796346,trail,.92);
      for(const d of [-1,1]){
        const m=d>0?1:0;
        k.face(point(m,d),point(1-m,d),point(1-m,d*1.187),point(m,d*1.187),0x947654,seam);
        if(i>2&&r()>.42)continue;
        const end=(m,t)=>{
          const x=a+(b-a)*(j+.174+.702*m)/n;
          const z=row(x,i),h=read(x,z);
          return [x,h+crown(x,i)*(t?.953:.341)+.146*(r()-.5),
            z+d*(t?.661:.531)+.098*(r()-.5)];
        };
        const tone=r()>.5?0x9eb171:0xb9c996;
        k.face(end(0,0),end(1,0),end(1,1),end(0,1),tone,tuft,.52);
      }
      if(j%18===0)yield;
    }
  }
}

export function* flanks(k,read){
  const r=seed(835);
  for(const [i,a,b]of plots()){
    if(i>11)break;
    const count=Math.floor((b-a)/(i<2?.824:2.85));
    for(let j=0;j<count;j++){
      const x=a+(j+r()*.3+.35)*(b-a)/count;
      const z=row(x,i),y=read(x,z),d=r()>.5?1:-1;
      const end=(side,t)=>[x+.415*side,
        y+crown(x,i)*(t?1.086:.644)+.184*(r()-.5),
        z+d*(.398+(t?.327:.144))+.131*side];
      k.face(end(-1,0),end(1,0),end(1,1),end(-1,1),0xc9d99c,tuft,.591);
      if(j%23===0)yield;
    }
  }
}

export function* verge(k,read){
  const r=seed(771);
  for(let i=0;i<206;i++){
    const x=53*r()-24;
    const z=i<111?-5.656+.233*Math.sin(x*.122): -2.426+.214*Math.sin(x*.11);
    if(x>1.21&&x<3.81||Math.abs(x+6.02)<1.13)continue;
    const d=.224+.422*r();
    const at=(s,v)=>{
      const u=x+s*d,p=z+s*.171;
      return [u,read(u,p)-.041+.253*v,p+v*.037];
    };
    k.face(at(-1,0),at(1,0),at(1,1),at(-1,1),0xe8db94,[195,215,239,39],.71);
    if(i%25===0)yield;
  }
}
