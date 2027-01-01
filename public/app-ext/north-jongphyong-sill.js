import {bicycle} from './north-insam-cycle.js';
import {earth} from './north-jongphyong-paint.js';
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';

const stone=0xaeafb2,shadow=0x8e9293,moss=0x74785a;
const khaki=0x576255,shade=0x464e47,sun=0x747c66;

// A folded jacket hangs from the parapet by one sleeve.
function jacket(k,x,y,z){
  const folds=[[-.21,0,.027],[-.172,.031,.044],[-.106,.054,0],
    [-.089,.035,-.036],[-.012,.071,0],[.086,.034,.081],[.126,.056,.025],
    [.167,.043,.041],[.203,.017,.03],[.219,.012,0]];
  const p=(j,v)=>{
    const [u,d,c]=folds[j];
    return v===0?[x+u,y+Math.max(.009,d),z+.197]:
      v===1?[x+u,y+d+.025,z-.057]:
      [x+u*.933+c*.112,y-.322+c,z-.049-d];
  };
  for(let j=1;j<folds.length;j++){
    const n=j-1;
    k.face(p(n,0),p(j,0),p(j,1),p(n,1),j%3?khaki:sun);
    k.face(p(n,2),p(j,2),p(j,1),p(n,1),j%2?khaki:shade);
  }
  rod(k,p(5,1),[x+.184,y-.07,z-.092],.047,shade);
  rod(k,[x+.172,y-.067,z-.092],[x+.26,y-.322,z-.122],.049,khaki);
  k.box(x+.262,y-.342,z-.121,.083,.05,.091,shade);
}

export function* edge(k,{ground,block}){
  const x=5.392,z=7.598,y=ground(x,z)+.792;
  k.box(x,y-.514,z,2.828,.987,.49,stone,earth);
  k.box(x,y-.031,z,2.863,.062,.508,0xd3d5db,earth);
  k.box(x-1.271,y-.55,z+.571,.28,1.077,.712,shadow,earth);
  k.box(x-1.267,y-.051,z+.592,.313,.081,.751,0xc5cac9,earth);
  block(x,z,2.875,.522,y);
  block(x-1.268,z+.606,.316,.779,y);
  for(let i=0;i<24;i++){
    const u=x-1.3+.109*i,z0=z-.249;
    const v=y-.18-.158*Math.sin(i*13.21);
    k.face([u,y-.894,z0],[u+.104,y-.852,z0],
      [u+.058,v-.318,z0],[u+.019,v,z0],i%4?0xacaaa6:moss,[4+i*5,12,9,55]);
  }
  yield;
  jacket(k,x+.723,y,z-.214);
  k.barrel(x+1.059,z-.057,[[y,.052,0x456275],[y+.09,.05,0x65879a],
    [y+.183,.052,0xd4d4ca],[y+.217,.036,0x911e19],[y+.236,.037]],10);
  yield;
  const a=4.822,b=6.875;
  const r=Math.atan((ground(a+.536,b)-ground(a-.536,b))/1.072);
  const h=.032+ground(a,b);
  yield* bicycle(frame(k,[a,h,b],0,-.177,r));
  block(a,b+.085,1.824,.486,h+1.103);
}
