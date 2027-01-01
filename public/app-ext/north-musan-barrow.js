// A barrow outside the grain gate, facing the main lane. Its load
// rests on planks across the axle. The handles clear the sloped apron.
import {rod} from './north-moorings.js';
import {mat,roll,boards} from './north-musan-paint.js';

const {cos,sin,PI}=Math,sides=[-1,1];
const wood=0x936f45,iron=0x4e5550,rim=0x979683,tire=0x343538;

function wheel(k,x){
  const count=16;
  const p=(u,r,t)=>[x+u,.439+r*cos(t*2*PI/count),r*sin(t*2*PI/count)];
  for(let j=0;j<count;j++){
    for(const [a,b,r,s,col] of [[-.047,.047,.439,.439,tire],[.047,.037,.439,.353,tire],
      [-.037,-.047,.353,.439,tire],[.037,-.037,.353,.353,rim]]){
      k.face(p(a,r,j),p(b,s,j),p(b,s,j+1),p(a,r,j+1),col,null,.74);
    }
    if(!(j%2))rod(k,[x,.439,0],p(0,.356,j),.012,rim);
  }
  k.box(x,.439,0,.203,.113,.113,iron);
}

export function barrow(k){
  k.place(5.882,.037,31.331,58);
  k.face([-.6,.005,.6],[.6,.005,.6],[.6,.005,-.719],[-.6,.005,-.719],0x857e70);
  k.box(0,.444,0,1.472,.097,.104,iron);
  for(const n of sides){
    wheel(k,.673*n);
    k.box(n*.406,.548,0,.082,.121,1.724,iron);
    rod(k,[n*.488,.557,.633],[n*.397,.798,1.851],.053,iron);
    rod(k,[n*.397,.798,1.83],[n*.396,.821,2.125],.054,wood);
    rod(k,[n*.355,.546,.662],[n*.354,.041,.85],.041,iron);
    k.box(n*.355,.036,.85,.132,.072,.161,iron);
  }
  k.box(0,.623,0,1.137,.064,1.692,wood,boards);
  for(const n of sides){
    for(const m of sides)k.box(n*.513,.849,m*.767,.081,.599,.078,iron);
    for(const h of [.741,.934]){
      k.box(n*.551,h,0,.047,.144,1.624,wood,boards);
      k.box(0,h,n*.796,1.04,.144,.053,wood,boards);
    }
  }
  for(const [x,z,w,h,d,col,art] of [
    [-.21,-.363,.535,.595,.641,0xf0d6af,mat],[.261,-.334,.38,.498,.634,0xd8e1ca,mat],
    [0,.351,.913,.627,.685,0x718988,roll],[-.09,-.231,.659,.346,.508,0xce7e66,roll]
  ]){
    const y=z===-.231?1.259:.655;
    k.box(x,y+h*.5,z,w,h,d,col,art);
    k.box(x,y+h+.014,z,w+.016,.028,d+.018,col,art);
    for(const n of sides)k.box(x+w*n*.284,y+h*.5+.021,z,.029,h+.052,d+.035,0xc8ae7e);
  }
  k.place(0,0,0,0);
}
