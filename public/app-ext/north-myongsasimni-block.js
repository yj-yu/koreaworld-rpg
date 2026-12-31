// The main mass travels on the same worker as the previous
// estimated shell. The entrance and cross passage stay open at
// every distance. The near mesh supplies doors, ribs and signs.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {blue,steel,sky,trim,grey,support,pierX,tower,face,roof,glass,foyer,sides} from './north-myongsasimni-enamel.js';

export default Object.assign(station,homes);
function station(...args){
  const {pts:p,flags,h,k,hEst}=args[0];
  if(!hEst||k!==3||h!==10||flags!==56||p.length!==8||
    Math.abs(p[0]-44556.8)>.04||Math.abs(p[1]+175964.7)>.04)return homes(...args);
  const m=mason({x:44569,y:1.5,z:-175986,angle:-80.6},args);
  function wing(a,b){
    const w=b-a,x=(a+b)/2;
    m.block(x,-.21,0,w,5.24,26.68,glass);
    m.block(x,5.03,0,w,.694,27.01,blue);
    m.hit(x,0,w,26.68,5.73);
  }
  wing(-45,-foyer);wing(foyer,39);
  m.block(0,4.996,12.965,foyer*2,.534,.956,steel);
  m.block(0,4.995,-13.026,foyer*2,3.985,.563,steel);
  m.block(-18.394,5.006,0,2.692,4.136,26.593,glass);
  const point=(x,z,add=0)=>[x,roof(x)+add,z];
  const depth=66.514,back=face-depth;
  for(let i=0;i<10;i++){
    const a=-41+i*7.51,b=a+7.51;
    m.face([[a,5.458,face-.27],[b,5.458,face-.27],
      point(b,face-.27),point(a,face-.27)],glass);
    m.face([point(a,face+.38),point(b,face+.38),point(b,back),point(a,back)],trim);
    m.face([[b,8.941,back],[a,8.941,back],point(a,back),point(b,back)],steel);
    m.face([[a,8.95,back],[b,8.95,back],[b,8.95,face],[a,8.95,face]],grey);
  }
  for(const d of sides){
    const x=d<0?-41:34.1;
    const p=[x,8.91,face-.15],q=[x,8.91,back];
    const a=point(x,face-.15),b=point(x,back);
    m.face(d>0?[p,q,b,a]:[q,p,a,b],0x9cabb5);
    m.block((-3.45)+d*95.48,8.723,-32.4,116.411,.682,59.374,0xc0c6c9);
    m.block(d*12.191,0,-13.228,10.011,5,.361,glass);
    m.hit(d*12.191,-13.228,10.011,.361,5);
  }
  m.block(-3.45,8.581,-57.494,75.1,.741,9.192,grey);
  m.block(tower,-.172,8.563,5.612,27.622,6.571,blue);
  m.block(tower,27.451,8.563,5.762,.842,6.718,sky);
  m.block(40.99,-.131,8.573,5.12,14.922,5.31,0x738694);
  m.hit(tower,8.563,5.612,6.571,28.3);
  m.hit(40.99,8.573,5.12,5.31,14.9);
  for(const d of sides){
    for(let i=0;i<8;i++){
      const x=d*pierX(i);
      for(const v of support){
        if(v>-14&&Math.abs(x)<45)continue;
        m.block(x,-.143,v,.617,9.107,.688,trim);
        m.hit(x,v,.617,.688,8.974);
      }
    }
    m.block(d*10.648,5.392,12.776,.462,3.762,.418,steel);
  }
  m.block(-30.238,5.432,-.123,21.414,3.589,26.81,glass);
  m.block(26.324,5.432,-.123,15.501,3.591,26.81,glass);
  return true;
}
