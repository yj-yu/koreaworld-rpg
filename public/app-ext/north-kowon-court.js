import {rod} from './north-moorings.js';
import {chutes} from './north-kowon-chutes.js';
import {arch} from './north-kowon-arch.js';
import {sand,render} from './north-kowon-print.js';

const blue=0x477b85,plaster=0xe1dacd,stucco=0xcfc9bd;
function* fence(k,x,z,n,block,toSide=false){
  const angle=toSide?90:0,w=3.048;
  k.place(x,0,z,angle);
  for(let j=0;j<n;j++){
    const u=j*w;
    k.box(u+w*.5,.147,0,w,.349,.209,stucco,render);
    for(const h of [.409,.984])k.box(u+w*.5,h,0,w,.039,.038,blue);
    for(let i=0;i<17;i++)
      k.box(u+.231+i*.162,.691,0,.024,.585,.021,i%7?blue:0x936c5a);
    k.box(u,.512,0,.241,1.072,.277,plaster,render);
    k.box(u,1.048,0,.288,.079,.316,plaster);
    k.barrel(u,0,[[1.087,.147,plaster],[1.177,.073,stucco],[1.195,.042]],8);
    yield;
  }
  k.box(n*w,.53,0,.241,1.099,.277,plaster);
  k.box(n*w,1.101,0,.263,.063,.296,stucco);
  const length=n*w;
  block(x+(toSide?0:length/2),0,z+(toSide?length/2:0),length+.213,.238,1.181,angle);
}

function* swings(k,block){
  k.place(-2.21,0,-37.904,0);
  for(const d of [-1,1]){
    for(const v of [-.794,.794]){
      rod(k,[1.374*d,-.05,v],[1.305*d,2.213,0],.042,blue);
      rod(k,[1.332*d,1.304,v*.41],[1.322*d,1.5,v*.322],.044,0xad5e44);
    }
    const x=d*.623;
    for(const s of [-1,1]){
      const u=x+.235*s;
      rod(k,[u,.491,0],[u,2.166,0],.012,0x74674d);
      k.box(u,2.184,0,.104,.141,.127,0x7f6551);
      k.box(u,.569,0,.072,.195,.041,0x595252);
    }
    k.box(x,.471,0,.587,.072,.237,0x976742);
    k.box(x,.428,0,.606,.03,.253,0x594638);
    yield;
  }
  rod(k,[-1.444,2.201,0],[1.444,2.201,0],.05,blue);
  block(-2.21,0,-37.904,2.803,1.493,2.256);
}

export function* court(k,block){
  k.place(0,0,0,0);
  k.box(-.31,-.021,-35.9,21.723,.073,9.219,0xbfa789,sand);
  for(let i=0;i<5;i++){
    const x=-9.002+4.346*i;
    k.box(x,1.058,-40.571,4.346,2.168,.262,plaster,render);
    k.box(x,1.048,-40.559,4.115,1.414,.338,stucco,render);
    k.box(x,1.055,-40.548,3.987,1.306,.353,plaster,render);
    k.box(x,2.156,-40.571,4.364,.136,.416,0x629482);
    for(let j=-9;j<=9;j++)k.box(x+.229*j,2.25,-40.571,.109,.078,.437,blue);
    yield;
  }
  block(-.31,0,-40.571,21.759,.379,2.306);
  yield* fence(k,-11.076,-40.454,3,block,true);
  yield* fence(k,10.441,-40.454,3,block,true);
  yield* fence(k,-11.076,-31.31,3,block);
  yield* fence(k,1.297,-31.31,3,block);
  yield* swings(k,block);
  yield* chutes(k,block);
  yield* arch(k,block);
}
