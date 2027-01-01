// Oilcloth jacket over dark trousers, a knitted collar and a flat cap.
import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
const trouser=0x50533c,shade=0x373d34,coat=0x674e4d,fold=0x493c3d;
const both=[-1,1],dusk=0x463f3b,hem=0x916b5d,skin=0xc18462;

function collar(k){
  rings(k,[[0,.729,-.012,.205,.124],[0,.818,-.041,.235,.161,fold],
    [0,.866,-.032,.23,.166,coat],[0,.938,-.008,.232,.173,coat],
    [0,1.064,.013,.213,.151,coat],[0,1.217,.068,.246,.17,coat],
    [0,1.342,.101,.237,.136,coat],[0,1.402,.112,.139,.088,fold]],10);
  rings(k,[[0,1.354,.115,.141,.108],[0,1.391,.126,.172,.125,fold],
    [0,1.425,.146,.117,.098,0x876447],[0,1.463,.154,.082,.077,skin]],10);
  function flap(a,b,c,d,col){
    k.face(a,b,d,null,col);
    k.face(b,c,d,null,col);
  }
  for(const s of both){
    flap([.018*s,1.202,.244],[.108*s,1.296,.239],[.169*s,1.392,.17],
      [.081*s,1.377,.238],hem);
    flap([.053*s,.944,.179],[.17*s,.928,.122],[.169*s,.972,.119],
      [.047*s,.985,.163],fold);
  }
  for(let j=0;j<4;j++){
    const z=[.143,.175,.178,.211][j];
    k.box(-.013,.847+.099*j,z,.019,.021,.02,0xd0a782);
  }
}

function sleeves(k,n,part){
  const x=n*.214,z=.091;
  part('shoulder'+n,[x,1.318,z]);
  rings(k,[[x,.978,z,.068,.066],[x,1.057,z,.079,.078,fold],
    [x,1.141,z,.083,.083,coat],[x,1.286,z,.099,.103,coat],
    [x,1.349,z,.086,.09,coat],[x,1.393,z,.038,.053,coat]]);
  part('elbow'+n,[0,0,0]);
  rings(k,[[0,-.305,0,.051,.049],[0,-.277,0,.056,.051,dusk],
    [0,-.244,0,.069,.064,fold],[0,-.216,0,.077,.069,hem],
    [0,-.159,0,.078,.072,coat],[0,-.096,0,.081,.071,coat],
    [0,-.019,0,.083,.078,coat],[0,.046,0,.061,.057,coat]]);
  part('grip'+n,[0,0,0]);
  const glove=0xc4ad91;
  rings(k,[[0,-.036,.014,.038,.034],[0,-.015,.009,.043,.044,glove],
    [0,.031,0,.055,.046,glove],[0,.058,-.008,.044,.037,glove]]);
  k.box(-n*.045,.015,.019,.034,.043,.05,glove);
  for(let i=0;i<3;i++)k.box(n*(i-.5)*.023,0,.047,.007,.033,.008,0x957c62);
}

export function* neighbour(k,part){
  part('legs',[0,0,0]);
  for(const n of both){
    const x=.139*n,z=n*.043+.092;
    heels(frame(k,[x,0,z],87+n*9),[0,0,0]);
    rings(k,[[x,.081,z,.069,.067],[x,.122,z,.079,.079,shade],
      [x,.152,z,.083,.084,trouser],[x,.196,z,.078,.085,trouser],
      [n*.127,.424,z+.064,.092,.094,trouser],
      [.12*n,.5,z+.066,.107,.111,trouser],
      [.118*n,.544,z+.04,.106,.112,trouser],
      [.103*n,.79,-.051,.116,.131,trouser],[.1*n,.838,-.036,.097,.123,shade]]);
  }
  part('coat',[0,.811,-.048]);
  collar(k);
  yield;
  part('face',[0,1.407,.136]);
  // Split the bent panels of the face along the diagonal.
  const q=frame({face(a,b,c,d,...style){
    k.face(a,b,c,null,...style);
    if(d)k.face(a,c,d,null,...style);
  }},[0,1.532,.169],0,-.16);
  portrait(q,skin,2);
  rings(q,[[0,.043,-.012,.113,.132],[0,.077,-.005,.121,.136,dusk],
    [0,.123,.009,.138,.152,0x383434],[0,.154,.011,.114,.128,0x4c4040],
    [0,.173,-.027,.013,.015,dusk]],11);
  q.box(0,.049,.121,.183,.018,.076,0x2e3030);
  rod(q,[-.084,.052,.156],[.086,.052,.156],.007,dusk);
  yield;
  for(const n of both)sleeves(k,n,part);
}
