import {suit} from './north-hyoksin-uniform.js';
import {skirt} from './north-hyoksin-hem.js';
import {flags} from './north-hyoksin-flags.js';
import {satchel} from './north-hyoksin-bag.js';

const {PI,cos,sin}=Math;
export function* group(T,k,add){
  const rows=[],joins=[];
  for(let row=0;row<2;row++)for(const d of [-1,1])for(let n=0;n<3;n++){
    const i=rows.length,id=i+'/',parent=new T.Object3D();
    const mark={u:d*(2.703+3.238*n+row*.112)+.052*cos(11*i),
      v:26.244+row*3.594+.084*sin(7*i),a:PI*.5+.064*cos(i*7.74),
      h:.993+.036*sin(7.69*i)};
    const part=name=>add(id+name,parent);
    const skin=yield* suit(k,part,i);
    skirt(k,part,joins,i);
    flags(k,part,joins,skin);
    satchel(k,part,i);
    rows.push({i,id,parent,mark});yield;
  }
  return {rows,joins};
}
