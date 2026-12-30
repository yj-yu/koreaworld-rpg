// Only the compact envelope and the game window slots travel in
// the normal worker batches. The nearby street supplies the joinery.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {house,sides,wing,step} from './north-onjong-plots.js';
import {roof,crest} from './north-onjong-roof.js';

const white=0xf6efdc,cream=0xe7d4b5;
const glass=0x485861,peach=0xd68d75;
const split=0xf3be97,shadow=0x626a6a,hard=0x928577;
const clays=[0xa9504c,0xb25251,0xab474b,0xb75151];

export default Object.assign(draw,homes);

function stripe(m,x,y,z,w,h,col){
  const a=x-w*.5,b=x+w*.5,l=y-h*.5,r=y+h*.5;
  m.face([[a,l,z],[b,l,z],[b,r,z],[a,r,z]],col);
}

function street(m,x,w,z,tone){
  const {block,pane}=m;
  // Tall stairwell between paired strips of white render.
  block(x,-.367,z+.148,5.162,8.921,.537,tone);
  for(const s of sides)stripe(m,x+s*1.459,4.204,z+.454,.304,8.676,white);
  for(const i of [1,2])pane(x,.264+step*i,z+.471,1.542,1.966,glass);
  stripe(m,x,1.042,z+.51,2.127,2.29,0x474e4e);
  block(x,2.392,z+1.231,4.721,.204,2.891,white);
  for(const s of sides){
    const u=x+s*w*.716;
    for(let i=0;i<3;i++){
      const y=i*step;
      pane(x+s*w*.409,y+.756,z+.067,1.868,1.482,glass);
      pane(u,y+.356,z+.067,2.628,1.889,shadow);
      stripe(m,u,y+.571,z+1.131,3.072,1.021,i?cream:tone);
      stripe(m,u,y+1.029,z+1.177,3.138,.095,white);
    }
    stripe(m,u+1.526*s,4.122,z+1.129,.179,8.352,white);
  }
}

function garden(m,x,w,z,tone,s){
  const n=w>11?4:3;
  for(let i=0;i<3;i++){
    const y=i*step+.723;
    for(let j=0;j<n;j++)for(const t of sides){
      const u=x+t*w*(j+.58)/n;
      m.pane(u,y,-z-.067,1.796,1.433,glass,-1,0);
    }
    for(const t of sides)m.pane(x+s*(w+.051),y,3.982*t,1.518,1.443,glass,0,-s);
  }
  stripe(m,x,4.19,-z-.064,-1.646,8.539,tone);
}

function draw(...args){
  const p=house(args[0]);
  if(!p)return homes(...args);
  const tile=clays[p.index%4],tone=p.index%3===2?split:peach;
  for(const s of sides){
    const {x,z,w,y}=wing(p,s),m=mason({...p,y},args);
    m.block(x,-5.318,0,2*w-.016,5.274,2*z+.092,hard);
    m.block(x,-.051,0,2*w-.018,8.611,z*2,cream);
    for(const t of sides)stripe(m,x,1.336,t*(z+.022),t*w*2,2.67,tone);

    street(m,x,w,z,tone);
    garden(m,x,w,z,tone,s);
    roof(m,x,w,z,s,tile,peach);
    m.hit(x,0,w*2,z*2+.114,crest+.088);
  }
  return true;
}
