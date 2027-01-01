// Slotted white garden wall and short gate posts. Follow the
// court grade in small sections rather than spanning the slope.
import {sides} from './north-onjong-plots.js';
import {stone} from './north-onjong-paint.js';

const cement=0xe0d4bf,chalk=0xf9f3e4,shadow=0xbcaf9b;
export const beds=[
  [0,-3.681,9.16,4],[2,-3.98,9.242,5],[2,14.378,9.877,3],
  [3,-17.86,10.04,3],[5,-4.323,9.988,3],[6,12.385,9.854,4],
  [7,-3.69,9.465,4]
];

function panel(k,x,y,z,w){
  k.box(x,y-.207,z,w,.762,.246,shadow,stone);
  k.box(x,y+.217,z,w,.115,.248,chalk);
  for(let i=0;i<6;i++){
    const u=x+((i+.5)/6-.5)*w;
    k.box(u,y+.399,z,.149,.316,.181,cement);
  }
  k.box(x,y+.616,z,w,.153,.243,chalk);
}

export function* fences(k,rows,origin){
  for(const [i,left,v,n]of beds){
    const {level,solid}=rows[i].place(origin);
    const unit=1.837;
    const x=left+n*unit*.5;
    const y=level(x,v);
    solid(x,v,n*unit+.27,.393,y+1.119);
    for(let j=0;j<=n;j++){
      const u=left+j*unit,h=level(u,v);
      k.box(u,h+.174,v,.321,1.38,.322,cement);
      k.box(u,h+.856,v,.417,.108,.406,chalk);
      k.box(u,h+.954,v,.272,.099,.256,chalk);
      if(j<n)panel(k,u+unit*.5,level(u+unit*.5,v),v,unit-.272);
      if(j%3===1)yield;
    }
    for(const t of sides){
      const u=x+t*n*unit*.5;
      k.box(u,level(u,v+.36)-.07,v+.367,.224,.374,.868,0xb7a98d);
    }
  }
}
