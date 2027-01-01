// The red round tables and the curve of the chair backs are from
// a separate dining hall in Hoeryong. The place settings are inferred.
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {pine} from './north-hoeryong-paint.js';
import {sill} from './north-hoeryong-pavement.js';
const {cos,sin,PI}=Math;
const feet=0x645349,beech=0xc49760,linen=0xf1dfbf;
const gold=0xb39065,red=0xad3d38,steel=0x9da19d,china=0xe3e9e3;
const sides=[-1,1];

function seat(k){
  for(const d of sides){
    const x=.183*d;
    rod(k,[x,.01,.185],[x,.457,.163],.024,feet);
    rod(k,[x,.01,-.182],[x,.879,-.235],.022,beech);
    rod(k,[x,.879,-.235],[0,.932,-.238],.023,beech);
  }
  k.box(0,.446,0,.424,.07,.42,0xb49b70);
  k.box(0,.478,0,.399,.05,.392,linen);
  for(let j=-1;j<=1;j++){
    const x=j*.091;
    k.face([x-.02,.489,-.21],[x+.02,.489,-.21],[x+.02,.9,-.235],
      [x-.02,.9,-.235],0xe6c689);
  }
}

function table(k,x,v,c){
  const y=sill;
  k.barrel(x,v,[[y+.005,.304,feet],[y+.067,.283,feet],[y+.132,.102,0x72614c],
    [y+.73,.083]],8);
  // A shallow scalloped hem, a fine line of gold and the folded top.
  const p=(j,y,r)=>[x+cos(PI*j/8)*r,sill+y,v-sin(PI*j/8)*r];
  for(let j=0;j<16;j++){
    const hem=i=>p(i,i%2?.406:.346,i%2?.706:.748);
    const lip=i=>p(i,.762,.694);
    k.face(hem(j),hem(j+1),lip(j+1),lip(j),j%2?c:0x9a362e,null,.68);
    k.face(lip(j),lip(j+1),p(j+1,.779,.694),p(j,.779,.694),gold);
    k.face([x,y+.779,v],p(j,.779,.694),p(j+1,.779,.694),null,c);
  }
  k.barrel(x-.128,v,[[y+.779,.034,china],[y+.846,.046,0x72939a],
    [y+.865,.021,china],[y+.904,.023]],7);
  k.box(x+.083,y+.817,v-.018,.14,.076,.092,0x986545,pine);
  k.box(x+.083,y+.875,v-.018,.111,.04,.014,0xfdf4d6);
}

function placeSetting(k){
  k.box(-.173,.815,.131,.072,.013,.029,0xf5e8cf);
  for(const s of sides)rod(k,[-.171+s*.011,.807,.018],[-.17+s*.008,.826,.26],.0046,steel);
  rod(k,[.138,.789,.044],[.157,.789,.181],.0072,steel);
  k.box(.157,.794,.187,.033,.017,.07,china);
}

export const booths=[[-4.78,-18.829],[4.78,-18.829],[-7.961,-18.993],[7.961,-18.993],
  [-6.326,-22.774],[6.326,-22.774]];
export function* tables(k,block){
  for(const [i,[x,v]] of booths.entries()){
    table(k,x,v,i<2?0xbd413a:red);
    block(x,sill,v,1.202,1.202,.798);
    for(const a of (i<2?[0,97,180,263]:[0,120,240])){
      const t=a*PI/180,c=cos(t),s=sin(t);
      const u=x+s*.929,z=v-c*.929;
      seat(frame(k,[u,sill,z],a));
      block(u,sill,z,.422,.437,.956,a);
      if(i<2)placeSetting(frame(k,[x+s*.579,sill,v-c*.579],a));
    }
    yield;
  }
}
