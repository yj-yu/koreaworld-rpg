import {rod} from './north-moorings.js';

const copper=0x574230,porcelain=0xbccfc5,iron=0x56544d;
const ranks=[5.558,6.076,6.594,7.112,7.63];
const posts=[[-22.174,58.318],[12.456,57.593]];
const taps=[-1.114,-.687,-.326,.326,.687,1.114];

function* crossarms(k,x,y,z){
  k.barrel(x,z,[[y-.21,.179,0x7e786a],[y+.19,.17,0xcfccb4],
    [y+1.512,.154,0xa59982],[y+7.931,.086,0x6b6961],[y+8.034,.083]],9);
  for(const d of [-1,1]){
    k.box(x+d*.16,y+1.485,z,.057,.978,.085,iron);
    for(let i=0;i<6;i++){
      const v=y+2.49+i*.492;
      rod(k,[x,v,z],[x+d*.238,v,z],.02,iron);
    }
  }
  for(const h of ranks){
    const v=y+h;
    k.box(x+.055,v,z,.147,.112,2.474,0x73523f);
    k.box(x-.106,v,z,.062,.168,.209,iron);
    for(const d of [-1,1])
      rod(k,[x,v-.396,z],[x+.056,v-.038,z+d*.671],.021,iron);
    for(const d of taps){
      k.barrel(x+.054,z+d,[[v+.05,.023,iron],[v+.117,.023,porcelain],
        [v+.12,.063,porcelain],[v+.181,.041,iron],[v+.194,.036,porcelain],
        [v+.222,.047]],6);
    }
    yield;
  }
}

// The five short bars in the Jongju photograph stand out against
// the wall. Space the supports outside the steps and playing area.
export function* line(k,floor,block){
  const points=[];
  for(const [x,z] of posts){
    const y=floor(x,z);
    yield* crossarms(k,x,y,z);
    block(x,y,z,.356,.356,8.04);
    points.push([x+.054,y,z]);
  }
  const [[x,y,z],[u,v,w]]=points;
  for(const [i,h]of ranks.entries()){
    for(const b of [0,5]){
      const sag=.397+.045*i+b*.024;
      const p=t=>[x+t*(u-x),y+h+.193+(v-y)*t-4*sag*t*(1-t),z+t*(w-z)+taps[b]];
      for(let j=0;j<11;j++)rod(k,p(j/11),p((j+1)/11),.006,copper);
    }
    yield;
  }
}
