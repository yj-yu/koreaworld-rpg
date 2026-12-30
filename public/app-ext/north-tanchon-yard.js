// Narrow conifers, clipped shrubs, raised beds and a low painted
// iron railing. Leave a gap opposite the plank crossing and a second
// gap at the centre of the station for passengers leaving the hall.
import {rod} from './north-moorings.js';
import {pine,lamp,bed,noise} from './north-tanchon-paint.js';

const {cos,sin,PI,ceil}=Math;
const blue=0x699bbb,edge=0x487895,metal=0x293a43;
const cement=0xc4c5bb,stone=0x777b75,enamel=0xe9e8dd;
const level=.492;
function gate(k,block,x,z){
  k.box(x,1.004,z,.466,.277,.461,stone);
  k.box(x,1.742,z,.273,1.532,.279,blue);
  k.box(x,2.429,z,.36,.13,.36,edge);
  k.box(x,2.556,z,.415,.121,.417,enamel);
  k.barrel(x,z,[[2.617,.117,metal],[2.77,.149,metal],[2.799,.221]],8);
  k.barrel(x,z,[[2.791,.176,enamel],[3.119,.225]],8);
  k.barrel(x,z,[[3.119,.314,metal],[3.167,.327,metal],[3.294,.056]],8);
  for(let i=0;i<8;i++){
    const a=i*PI*2/9,b=a+PI*.25;
    const p=(t,y,r)=>[x+sin(t)*r,y,z+cos(t)*r];
    k.face(p(a,2.79,.187),p(b,2.79,.187),p(b,3.117,.24),p(a,3.117,.24),enamel,lamp);
  }
  block(x,z,.231,.23,2.831);
}

function* fence(k,block,L,R){
  const n=ceil((R-L)/4.55),step=(R-L)/n,v=10.862,h=1.358;
  block((L+R)/2,v,(R-L)*.5,.093,1.934);
  for(let j=0;j<=n;j++){
    const u=L+j*step;
    if(Math.abs(u+11.23)<.005||Math.abs(u+6.73)<.005)gate(k,block,u,v);
    else{
      k.box(u,h,v,.202,1.237,.23,blue);
      k.box(u,1.999,v,.244,.067,.274,edge);
      k.box(u,2.043,v,.214,.055,.26,enamel);
      k.box(u,.872,v,.265,.362,.273,stone);
    }
    if(!j)continue;
    for(const t of [1.034,1.771,1.904])k.box(u-step/2,t,v,step,.045,.058,t===1.034?edge:blue);
    for(let i=1;i<20;i++){
      const x=u-step*i/20;
      k.box(x,1.476,v,.024,1.032,.028,blue);
      if(i%4===2){
        rod(k,[x-.158,1.771,v],[x,1.512,v],.015,edge);
        rod(k,[x+.158,1.771,v],[x,1.512,v],.015,edge);
      }
    }
    if(j%3===0)yield;
  }
}

function* plant(k,block,x,z,w,rows){
  k.box(x,level+.133,z,w,.279,2.663,cement);
  k.box(x,level+.19,z,w+.077,.064,2.708,enamel);
  k.box(x,level+.255,z,w-.235,.068,2.438,0xf1e6d6,bed);
  block(x,z,w*.5,1.331,.394);
  const rand=noise(1009+Math.floor(x*100));
  for(const [u,h,r,leaf] of rows){
    const a=x+u,t=.755,light=leaf===0?0x496549:0x416446;
    k.barrel(a,z,[[t,.104,0x614b32],[t+.988,.073]],7);
    const slim=h>=4.9;
    k.barrel(a,z,[[t+.22,.139,0x273e2f],[t+h*.282,r*.522,0x304d35],
      [t+h*.51,r*(slim?.406:.504),0x35543d],[t+h*.717,r*.317,light],[t+h*.896,r*.046]],8);
    // Roughly conical tiers with a leafy outer margin. Each spray
    // points back into the crown so no viewing angle sees a flat fan.
    for(let j=0;j<8;j++)for(let i=0;i<9;i++){
      const d=i*PI*.25+j*1.918+rand()*.21;
      const A=cos(d),B=sin(d);
      const ca=h*(.136+.093*j+rand()*.048);
      const l=r*(1.018-rand()*.163)*(slim?.968-.101*j:Math.sin(.719+j*.288));
      const width=l*(.547+.104*rand());
      const p=(s,q,f)=>[a+width*A*s-l*B*f,t+ca+h*q,z+width*B*s+l*A*f];
      const col=i%4===2?light:i%3===0?0x37593a:0x4c6b46;
      const flare=j>5?.281:.642;
      k.face(p(-1,-.074,1),p(1,-.074,1),p(1,.172,flare),p(-1,.172,flare),col,pine,.772);
    }
    block(a,z,r*.625,r*.622,h+.249);
    yield;
  }
}

function bench(k,block,x,z){
  const wood=0x93634a;
  for(const n of [-1,1]){
    const u=x+n*.837;
    for(const v of [z-.202,z+.202])k.box(u,.735,v,.082,.464,.082,metal);
    k.box(u,.896,z,.096,.087,.565,metal);
    rod(k,[u,.831,z-.204],[u,1.423,z-.291],.039,metal);
  }
  for(let i=-1;i<=1;i++){
    k.box(x,.95,z+i*.174,2.256,.052,.154,wood);
    k.box(x,1.256+i*.129,z-.216-i*.023,2.256,.111,.062,i?wood:0xad7656);
  }
  block(x,z,1.136,.297,.947);
}

export function* garden(k,block){
  for(const [l,r] of [[-36.31,-11.23],[-6.73,-1.864],[1.864,35.73]])
    yield* fence(k,block,l,r);
  yield* plant(k,block,7.99,5.558,7.03,[[-2.311,6.822,1.224,0],[0,2.691,1.423,1],[2.17,3.048,1.381,1]]);
  yield* plant(k,block,-5.27,5.677,4.407,[[0,2.793,1.811,0]]);
  yield* plant(k,block,-19.34,5.297,9.783,[[-3.633,5.174,1.204,0],[-.625,3.719,1.534,1],[2.913,4.968,1.476,0]]);
  yield* plant(k,block,19.275,5.382,8.438,[[-2.38,3.121,1.731,1],[.427,5.239,1.401,0],[2.514,3.487,1.243,0]]);
  // Keep the shoulders of the rear ramp separate from the treads.
  for(const u of [-1.629,1.629]){
    for(const z of [-15.42,-17.33,-19.138]){
      const h=level*(1-(-15.34-z)/4.17);
      k.box(u,h+.387,z,.065,.93,.076,edge);
    }
    for(const t of [.448,.86])
      rod(k,[u,level+t,-15.34],[u,t,-19.326],.036,blue);
    block(u,-17.324,.059,1.998,1.06);
  }
  for(const x of [-26.13,-14.181,13.24,26.33])bench(k,block,x,7.162);
}
