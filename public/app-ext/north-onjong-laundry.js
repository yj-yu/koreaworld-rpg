// Some galleries have a line strung between the pillars. Peg
// folded cloth over it, so the edge hangs outside the parapet.
import {step,sides,wing} from './north-onjong-plots.js';
import {rod} from './north-moorings.js';

const wash=[0xededdf,0xc3dfdf,0x7695a8,0xffeee9,0xf0bba9,0x4e7390];
function towel(k,x,y,z,col,borrow,w,h){
  const at=(i,j)=>{
    const u=i/6,t=j/2;
    return [x+w*u,y-h*t+.014*Math.cos(11*u+t),z+.04*(i%2)+borrow*t*t+.027*Math.sin(4*u+t)];
  };
  for(let i=0;i<6;i++){
    for(const j of [0,1])k.face(at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j),col,null,.87);
    if(i===1||i===5){
      const [a,b,c]=at(i,0);
      k.box(a,b+.021,c,.028,.114,.043,0xcba270);
    }
  }
}

export function* lines(k,plots,rows){
  for(const p of plots){
    const s=p.index%3===1?-1:1;
    const {x,w,y,z}=wing(p,s);
    const u=x-.716*s*w,v=z+1.195;
    const level=step*(1+p.index%2)+2.027;
    rows[p.index].place(y);
    for(const t of sides)rod(k,[u+t*1.351,level,z+.223],[u+t*1.39,level,v],.023,0x76726b);
    rod(k,[u-1.41,level,v],[u+1.41,level,v],.008,0x9b7b68);
    for(let j=0;j<3;j++){
      const b=p.index*3+j;
      towel(k,u-1.299+j*.898,level,v-.01,wash[(b+p.index)%wash.length],
        .142+.085*Math.cos(b),.563+.093*Math.cos(b),.843+.168*Math.sin(11*b));
    }
    yield;
  }
}
