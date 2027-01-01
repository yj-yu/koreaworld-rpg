import {fade} from './north-changgwang-art.js';

// Short pools on the pavement have the same grade as the clear path.
// Avoid a dynamic light or a separate texture for each fitting.
export function spill(k,floor){
  for(const side of [-1,1]){
    const x=.75+7.631*side;
    const warm=side<0,ink=warm?0xea3c2a:0x4590ef;
    k.front(x,6.328,-3.117,7.518,1.751,ink,fade);
  }
  for(const [x,w,d,col]of [[-8.018,5.622,8.747,0xb73531],[9.285,5.823,7.669,0x3266b7],
    [1.672,6.663,7.062,0xf2c087]]){
    const p=(u,v)=>[x+u*w*.5,floor(x+u*w*.5,v)+.014,v];
    const z=-3.387;
    k.face(p(-1,z),p(1,z),p(1,z+d),p(-1,z+d),col,fade);
  }
  k.box(.75,3.967,-3.094,12.931,.068,.077,0xffecb9);
  for(const x of [-9.72,11.27])k.box(x,4.201,-3.424,2.194,.057,.116,0xbaf2d4);
}
