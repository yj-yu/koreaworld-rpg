import {rod} from './north-moorings.js';

const pipe=0x848d86,clip=0x616761,edge=0xbfc1ae;
const {sin,cos,PI}=Math;
function drain(k,x){
  const point=(i,y,r,z=.412)=>[x+r*cos(i*PI/4),y,z-r*sin(i*PI/4)];
  for(let j=0;j<8;j++){
    const a=j,b=j+1;
    k.face(point(a,.577,.081),point(b,.577,.081),point(b,20.129,.081),point(a,20.129,.081),pipe);
    k.face(point(a,20.129,.081),point(b,20.129,.081),point(b,20.342,.182),point(a,20.342,.182),edge);
    k.face(point(a,.32,.085,.653),point(b,.32,.085,.653),point(b,.577,.081),point(a,.577,.081),pipe);
    k.face([x,.32,.653],point(a,.32,.085,.653),point(b,.32,.085,.653),null,0x393e39);
  }
  for(let i=0;i<7;i++){
    const h=.858+i*2.801;
    k.box(x,h,.239,.182,.051,.227,clip);
    for(const s of [-1,1]){
      const l=x+.098*s;
      rod(k,[l,h,.252],[l,h,.456],.016,clip);
      rod(k,[l,h,.453],[x,h,.524],.018,clip);
    }
  }
}
export function* pipes(k,block){
  for(const x of [-27.88,-6.23,6.23,27.88]){
    drain(k,x);
    block(x,.483,.238,.438,20.282);
    yield;
  }
}
