import {pads} from './north-chongjin-footings.js';
import {sides,iron} from './north-chongjin-yard-paint.js';
import {rod} from './north-moorings.js';
import {bed,wheel} from './north-chongjin-handcart.js';

const binding=0x504135,cord=0xaba78e;
const {PI,cos,sin}=Math;
export function valise(k,x,h,z,w,d,c){
  k.box(x,h+.192,z,w,.392,d,c);
  k.box(x,h+.316,z,w+.018,.037,d+.018,0x573630);
  k.box(x,h+.383,z,w+.034,.061,d+.022,c);
  for(const a of sides){
    const u=x+a*w*.32;
    k.box(u,h+.208,z,.05,.424,d+.036,binding);
    k.box(u,h+.227,z,.068,.075,d+.05,0xae925c);
    rod(k,[x+a*.086,h+.412,z],[x+a*.067,h+.496,z],.016,binding);
    for(const b of sides)k.box(x+a*(w/2-.039),h+.053,z+b*(d/2-.033),.096,.081,.09,iron);
  }
  k.box(x,h+.493,z,.146,.031,.044,0x553431);
}
export function sack(k,x,h,z,w,H,col,i){
  // Gather each sack at one corner. Uneven seams lead up to the
  // knot, with a pair of folds flaring out above the string.
  const ring=(j,r,y)=>{
    const a=j*PI/5+i*.47;
    const t=w*r*(1+.073*sin(a*3+y*4+i));
    return [x+cos(a)*t+.065*y*i,h+H*y,z+sin(a)*t*1.22+.023*cos(y*4)];
  };
  const levels=[[.742,0],[1,.174],[1.034,.556],[.882,.788],[.194,.873],
    [.142,.912],[.343,.989]];
  for(let n=1;n<levels.length;n++){
    const [a,b]=levels[n-1],[u,v]=levels[n];
    for(let j=0;j<10;j++){
      const d=ring(j+1,u,v),e=ring(j,u,v);
      k.face(ring(j,a,b),ring(j+1,a,b),d,e,n===5?binding:col,null,n%2?.781:.887);
      if(n===6)k.face(d,e,ring(0,0,.958),null,col,null,.723);
    }
  }
  for(let j=1;j<4;j++){
    const [a,b]=levels[j],[u,v]=levels[j+1];
    rod(k,ring(3,a,b),ring(3,u,v),.008,cord);
  }
}
function cases(k){
  sack(k,-.131,.539,.048,.239,.933,0xc28f49,-1);
  sack(k,.341,.539,-.048,.238,1.069,0xa94542,0);
  sack(k,.822,.539,.052,.234,.88,0xae5540,1);
  for(const d of sides){
    const y=d<0?1.335:1.317;
    const p=[.346,1.512,d*.078];
    rod(k,[d<0?-.411:1.091,1.211,.311*d],[d<0?-.271:.876,y,.196*d],.013,cord);
    rod(k,[d<0?-.271:.876,y,.196*d],p,.013,cord);
  }
}
export function* parked(k,block){
  // The near end is clear of the stair. At the opposite end the
  // handles rest on a stand so the porter can reload the cart.
  for(const d of sides){
    const x=d*19.204,h=.28,z=-17.465;
    k.place(x,h,z,d>0?180:0);
    pads(k);
    for(const s of sides){wheel(k,s);yield;}
    bed(k,d===1?0x386660:0x6e4642);
    if(d<0)cases(k);
    else{
      valise(k,.431,.539,0,.725,.407,0x87533c);
      sack(k,-.195,.539,.008,.162,.464,0x48485f,-1);
    }
    block(x-.997*d,h,z,2.95,1.34,1.641);
    yield;
  }
  k.place(0,0,0,0);
}
