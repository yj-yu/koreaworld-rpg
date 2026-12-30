// Paper flowers threaded between the wing mirrors, across the grille
// and along both sides of the load bed. The geometry is shared with
// the steps, truck and buildings.
import {rod} from './north-moorings.js';
import {sides} from './north-onjong-plots.js';

const palette=[0xd93456,0xffc8b7,0xf04a80,0xffe4d5,0xffba46];
function flower(k,p,i){
  const [x,y,z]=p,tone=palette[i%5],a=i*1.571;
  const point=j=>{
    const b=a+j*Math.PI/3;
    return [x+.063*Math.cos(b),y+.056*Math.sin(b),z+(j%2?.016:-.041)];
  };
  const q=[x,y,z+.044];
  for(let j=0;j<6;j++)k.face(point(j),point(j+1),q,null,tone);
  k.face([x-.023,y,z],[x-.117,y-.052,z-.012],[x-.053,y+.027,z+.017],null,0x4e863b);
  k.face([x+.017,y-.029,z],[x+.118,y+.068,z],[x+.052,y+.045,z-.043],null,0x47934a);
}

function* strand(k,start,end,n,drop,arc){
  const at=i=>{
    const t=i/n,w=4*t*(1-t);
    return start.map((v,j)=>v+t*(end[j]-v)+w*[0,-drop,arc][j]);
  };
  let a;
  for(let i=0;i<=n;i++){
    const b=at(i);
    if(i)rod(k,a,b,.007,0xf4eaca);
    flower(k,b,i);
    if(i%10===9)yield;
    a=b;
  }
}

export function* festoon(k){
  yield* strand(k,[-.994,2.604,2.176],[.994,2.604,2.176],16,.072,.047);
  yield* strand(k,[-.814,1.846,2.221],[.814,1.846,2.221],12,.032,.05);
  for(const s of sides){
    yield* strand(k,[0,1.439,3.779],[s*1.057,1.529,3.697],9,.172,.023);
    yield* strand(k,[s*.297,1.731,3.626],[s*.988,2.581,2.199],11,.028,.063);
    yield* strand(k,[s*1.259,2.203,1.919],[s*1.267,2.026,-3.565],26,.386,.064);
    yield* strand(k,[s*.432,1.477,3.774],[s*1.151,.878,3.713],7,.293,.07);
    k.face([0,1.479,3.824],[s*.226,1.616,3.826],[s*.146,1.351,3.831],null,0xd92439);
    k.face([s*.063,1.45,3.815],[s*.15,1.393,3.82],[s*.101,.876,3.885],
      [s*.031,.942,3.879],0xf5384e);
  }
}
