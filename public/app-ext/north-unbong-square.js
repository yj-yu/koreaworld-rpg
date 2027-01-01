import {soil,grit} from './north-unbong-clay.js';
import {plot} from './north-unbong-paths.js';

function* run(k,land,x,z,w,d){
  const m=Math.ceil(Math.hypot(w,d)/1.713),toe=land.ground(x,z);
  const point=(i,side,bottom)=>{
    const u=x+w*i/m+(d?side:0),v=z+d*i/m+(w?side:0);
    return [u,land.ground(u,v)+(bottom?-.093:.207),v];
  };
  for(let j=0;j<m;j++){
    const a=point(j,-.098),b=point(j,.098);
    const c=point(j+1,.098),e=point(j+1,-.098);
    k.face(a,b,c,e,j%2?0xd9d1bc:0xeee9db);
    k.face(point(j,-.098,1),point(j+1,-.098,1),e,a,0xbab099,null,.683);
    k.face(point(j+1,.098,1),point(j,.098,1),b,c,0xc7bea6,null,.635);
    if(!j)k.face(point(j,.098,1),point(j,-.098,1),a,b,0xbab19b);
    if(j===m-1)k.face(point(m,-.098,1),point(m,.098,1),c,e,0xaea48e);
  }
  land.block(x+w*.5,z+d*.5,w||.201,d||.201,
    Math.max(toe,land.ground(x+w,z+d))+.207,Math.min(toe,land.ground(x+w,z+d))-.22);
  yield;
}

export function* square(k,land){
  const g=land.ground,x=-9.472;
  yield* plot(k,g,x-15.657,39.668,31.314,22.138,grit,0xf3eee2,.067,.116);
  yield* plot(k,g,x-3.431,27.468,6.862,13.119,grit,0xf7f1e1,.079,.185);
  for(const s of [-1,1]){
    const u=x+s*9.04-4.508;
    yield* plot(k,g,u,30.493,9.016,7.047,soil,0xcca673,.065,.063);
    yield* run(k,land,u,30.493,9.016,0);
    yield* run(k,land,u,37.54,9.016,0);
    yield* run(k,land,u,30.593,0,6.847);
    yield* run(k,land,u+9.016,30.593,0,6.847);
  }
}
