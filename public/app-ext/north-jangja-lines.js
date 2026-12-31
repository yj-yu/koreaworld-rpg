import {rod,ring} from './north-moorings.js';
import {pivot,deck,stations,side,water,upper} from './north-jangja-berth.js';
import {white,board} from './north-jangja-paint.js';

const chalk=0xe5e6dd,navy=0x354249,oak=0xbc9d72;
function cleat(k,x,y,z){
  k.box(x,y+.057,z,.499,.128,.31,navy);
  k.box(x,y+.164,z,.149,.223,.174,navy);
  k.box(x,y+.281,z,.612,.11,.161,chalk);
}

function* line(k,x,u){
  const z=pivot-3.532,w=66.849;
  cleat(k,x,deck,z);cleat(k,u,deck,w);
  const p=t=>[x+t*(u-x),deck+.2-.631*t*(1-t),z+t*(w-z)];
  for(let j=0;j<8;j++)rod(k,p(j/8),p((j+1)/8),.032,oak);
  yield;
}

// An offset light rail follows the rising knuckle above the water.
function waterline(k,s){
  const point=([x,w],dy)=>{
    const bow=Math.max(0,(x-30.754)/6.966);
    return [x+(x<0?.38:-bow*2.66)*.092,
      water+.53+.49*bow*bow+dy,pivot+s*(w*.919+.158)];
  };
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    const face=[point(a,-.102),point(b,-.102),point(b,.102),point(a,.102)];
    if(s<0)face.reverse();
    k.face(...face,chalk,white);
  }
}

export function* ropes(k,block){
  for(const s of side){
    waterline(k,s);
    for(let i=1;i<stations.length;i++){
      const [x,w]=stations[i-1],[u,d]=stations[i];
      if(i===4)continue;
      const v=pivot+s*w,a=pivot+s*d;
      const rise=t=>.54*Math.max(0,(t-30.754)/6.966)**2;
      const h=deck+rise(x),y=deck+rise(u);
      const p=i=>[x,h+i,v],q=i=>[u,y+i,a];
      const b=[x,h,pivot],c=[u,y,pivot];
      k.face(p(0),q(0),c,b,0xb7aba2,board);
      for(const i of [.119,.56,1.018])rod(k,p(i),q(i),.047,i<.2?navy:chalk);
      rod(k,p(.017),p(1.046),.048,chalk);
    }
    const v=pivot+4.829*s;
    for(const x of [-6.76,13.871,29.601]){
      ring(k,x,water+.629,v,.381,.109);
      rod(k,[x-.137,deck+.043,v],[x,water+.928,v],.029,navy);
    }
    for(const x of [-5.24,26.373])ring(k,x,upper+.654,pivot+4.337*s,.346,.078,true);
    for(const [u,w,h]of [[-9.3,2.533,3.227],[31.053,1.566,3.182]]){
      const v=pivot+3.971*s;
      rod(k,[u,deck-.032,v],[u,deck+h,v],.064,navy);
      k.box(u,deck+h-.317,v,.058,.368,.143,0xf1ece1,white);
      k.box(u-w*.25,deck+1.038,v,w*.5,.06,.071,navy);
    }
    yield;
  }
  for(const x of [-11.72,34.24]){
    k.box(x,deck+.429,pivot,.822,.886,2.417,navy);
    k.box(x,deck+.828,pivot,.983,.21,2.521,chalk);
  }
  for(const [x,u] of [[-10.761,-14.53],[31.13,35.374]]){
    yield* line(k,x,u);
    block((x+u)*.5,deck-.412,68.25,Math.abs(u-x)+.527,3.06,.977);
  }
}
