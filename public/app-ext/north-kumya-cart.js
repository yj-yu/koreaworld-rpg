// Plank sides, an open tail and a removable crossbar at the front.
import {rod} from './north-moorings.js';
import {line} from './north-oxen.js';
import {wheel} from './north-kumya-wheel.js';

const {sin}=Math;
const dark=0x67554d,wood=0x9e8774,light=0xb4a392,post=0x877564;
const fibre=0xcaaf85,metal=0x494748;
const sides=[-1,1];
function floor(k){
  k.box(0,0,0,.121,.115,1.648,dark);
  for(let i=-3;i<=3;i++){
    k.box(.067,.117,i*.151,2.123,.041,.147,i%2?wood:post);
    for(const x of [-.712,.829])k.box(x,.139,i*.151,.018,.008,.018,metal);
    for(let j=0;j<2;j++){
      const x=.178*sin(5*i+j*2.4)+j*.833-.846,z=i*.151+j*.047-.026;
      rod(k,[x,.139,z],[x+.542,.14,z+.008],.003,dark);
    }
  }
  for(const s of sides){
    k.box(.053,.061,.499*s,2.246,.086,.124,dark);
    k.box(.77*s,.064,0,.094,.079,1.214,wood);
  }
  for(let j=0;j<3;j++)k.box(-.914,.216+.118*j,0,.046,.113,1.132,j?post:wood);
  k.box(-.91,.532,0,.063,.058,1.207,light);
}
function plank(k,s){
  const z=.561*s;
  const lengths=[2.126,2.059,1.986,1.959];
  for(let i=0;i<4;i++){
    const y=.19+i*.117,w=lengths[i];
    const tint=[post,wood,0xa59281,light][i];
    k.box(.051,y,z,w,.112,.042,tint);
    for(let j=0;j<3;j++){
      const h=y+.031*sin(j*5.51+i);
      const x=-.758+.456*j+.102*sin(i*5+j);
      rod(k,[x,h,z+s*.022],[x+.344,h+.012,z+s*.022],
        .0028,j%2?light:dark);
    }
    for(const x of [-.804,.866]){
      k.box(x,y,z+s*.027,.029,.029,.015,dark);
      k.box(x,y,z+s*.038,.012,.012,.013,metal);
    }
  }
  for(const x of [-.929,.947]){
    k.box(x,.336,z+s*.044,.084,.641,.062,post);
    for(const y of [.129,.242,.54]){
      k.box(x,y,z+s*.084,.032,.032,.017,metal);
    }
  }
  k.box(.385,.619,z,1.206,.029,.056,wood);
  k.box(-.562,.627,z,.69,.042,.061,light);
}

function shaft(k,s){
  for(let i=0;i<6;i++){
    const at=(j,y,z)=>{
      const u=j/6,w=.043+.014*u;
      return [u,.054*y-.176*sin(u*2.661)+.078*u,w*z+s*.051*sin(u*3.142)];
    };
    for(const q of sides){
      k.face(at(i,q,-1),at(i+1,q,-1),at(i+1,q,1),at(i,q,1),q>0?light:dark);
      k.face(at(i,-1,q),at(i+1,-1,q),at(i+1,1,q),at(i,1,q),wood);
    }
    if(i===1||i===4){
      const p=at(i,0,0);
      k.box(p[0],p[1],p[2],.023,.119,.129,post);
    }
  }
  for(const x of [.011,.025,.039]){
    k.box(x,-.017,0,.008,.127,.109,fibre);
  }
  k.box(.988,0,0,.037,.133,.139,dark);
}
export function* wagon(k,part){
  part('yoke');
  for(const s of sides){
    line(k,[[0,0,0],[0,-.024,s*.141],[0,-.116,s*.298],[0,-.128,s*.692]],.053,post);
    k.box(.007,-.121,.675*s,.124,.124,.069,dark);
    for(let i=0;i<5;i++)k.box(.003,-.127,(.379+i*.026)*s,.127,.126,.022,fibre);
    line(k,[[0,0,.153*s],[.013,-.129,.254*s],[.027,-.346,.251*s],
      [.089,-.564,.192*s],[.096,-.607,0]],.015,0x76563d);
  }
  for(const s of sides){
    part('pole'+s);shaft(k,s);
    part('wheel'+s);wheel(k,s);
    yield;
  }
  part('bed');
  floor(k);
  for(const s of sides)plank(k,s);
}
