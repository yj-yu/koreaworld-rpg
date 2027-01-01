import {workshop} from './north-display-kit.js';
import {rings,arm} from './north-arm-poses.js';
import {features,skinned} from './north-pedestrian.js';
import {rod} from './north-moorings.js';
import {seine,white} from './north-samjigang-paint.js';
import {tank,stock} from './north-samjigang-tank.js';

const {PI,sin,cos}=Math;
const oil=0x12364c,hem=0x104968,coat=0x125373,trim=0x849fae;
const shoe=0x1e3032,hair=0x271d18,skin=0xcb916b,palm=0xb17555,mitt=0xeabc7a;
const angle=128,r=angle*PI/180,c=cos(r),s=sin(r);
const x=tank[0]-1.96*c,z=tank[1]-1.96*s;
const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];

function jacket(kit,ground,y){
  for(const k of [-1,1]){
    const v=.152*k,u=k*.079,h=ground(...pt(u,v))+.062-y;
    rings(kit,[[u+.049,h-.009,v,.148,.069],[u+.049,h+.038,v,.152,.073,0x172228],
      [u+.032,h+.087,v,.133,.069,shoe],[u,h+.128,v,.072,.063,shoe],
      [u,h+.296,v,.085,.072,shoe],[u,.319,v,.09,.079,0x516261]],8);
    rings(kit,[[u,.243,v,.062,.065],[u,.33,v,.079,.071,oil],
      [u,.36,v,.093,.083,coat],[u+.086,.459,v*.941,.097,.087,hem],
      [u+.092,.503,v*.929,.087,.085,oil],
      [u*.571,.719,v*.806,.103,.099,hem],
      [u*.352-.047,.887,v*.739,.119,.113,oil]],8);
  }
  rings(kit,[[-.052,.764,0,.114,.198],[-.039,.869,0,.143,.221,hem],
    [-.004,.934,0,.148,.207,oil],[.005,.957,0,.154,.209,hem],
    [.019,.997,0,.139,.192,coat],[.081,1.179,0,.142,.201,coat],
    [.149,1.253,0,.141,.216,coat],[.159,1.315,0,.128,.231,trim],
    [.164,1.353,0,.117,.183,trim],[.165,1.368,0,.094,.127,oil],
    [.177,1.391,0,.086,.096,coat],[.199,1.446,0,.068,.063,skin]],12);
  for(const k of [-1,1]){
    const a=[.296,1.314,k*.02],b=[.265,1.355,k*.106],d=[.284,1.24,k*.096];
    kit.face(a,b,d,null,hem);
    rod(kit,[.237,1.173,k*.073],[.223,1.173,k*.133],.012,hem);
  }
  rod(kit,[.158,.954,0],[.231,1.182,0],.005,oil);
  rod(kit,[.231,1.182,0],[.296,1.298,0],.005,oil);
}

// Stagger the grips on one wooden handle and bind both sleeves to it.
function dip(kit){
  const p=u=>[u,1.352-u*.502,0];
  const a=p(.488),b=p(.665);
  arm(kit,[.158,1.292,-.187],a,-1,coat,mitt);
  arm(kit,[.158,1.292,.187],b,1,coat,mitt);
  rod(kit,p(.312),p(.993),.016,0xc0985a);
  rod(kit,p(.936),p(1.04),.021,0x606c69);
  const rim=t=>[1.239+.213*cos(t),.831-.018*cos(t),.213*sin(t)];
  const knot=t=>[1.223+.081*cos(t),.644,.081*sin(t)];
  for(let j=0;j<12;j++){
    const t=PI*j/6,u=PI*(j+1)/6;
    rod(kit,rim(t),rim(u),.009,0xb2b6ac);
    kit.face(knot(t),knot(u),rim(u),rim(t),0xe3dcca,[seine[0]+(j%4)*28,seine[1],28,47]);
    kit.face(knot(t),[1.223,.619,0],knot(u),null,0xb5ac88);
  }
}

export function* sorting(T,map,ground,block,worker){
  const y=ground(x,z)+.063;
  const kit=workshop(T,256,white),groups=[];
  yield* stock(kit,ground,groups);
  const split=kit.count;
  function group(id,u,h){
    groups.push([id,[x+c*u,y+h,z+s*u],kit.count]);
  }
  block(x,z,.264,.258,1.722,angle,0,worker);
  group('feet',0,0);
  kit.place(x,y,z,angle);
  jacket(kit,ground,y);
  yield;
  group('scoop',.158,1.292);
  dip(kit);
  yield;
  group('head',.216,1.49);
  features(kit,.234,hair,skin,palm);
  rings(kit,[[.16,1.436,0,.031,.048],[.153,1.527,0,.031,.081,hair],
    [.168,1.616,0,.049,.088,hair]],8);
  kit.barrel(.225,0,[[1.571,.104,oil],[1.593,.109,hem],[1.644,.097,coat],
    [1.674,.073,hem],[1.687,.035]],12);
  kit.barrel(.225,0,[[1.685,.013,hem],[1.697,.011]],7);
  rings(kit,[[.328,1.571,0,.086,.105],[.328,1.583,0,.089,.105,oil]],10);
  const rig=skinned(T,kit,groups,map,'KP Samjigang scoop',new T.Vector3(tank[0],y+.84,tank[1]),2.754);
  const g=rig.mesh.geometry;
  const end=g.index.array.indexOf(split);
  const axis=new T.Vector3(-s,0,c);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let prev;
  function pose(now,pause,working){
    const count=working?g.index.count:end;
    if(g.drawRange.count!==count)g.setDrawRange(0,count);
    const time=pause||still?.matches?0:now;
    if(time===prev)return;
    prev=time;
    const lift=.5+.5*cos(time*PI/3174);
    rig.joints.scoop.quaternion.setFromAxisAngle(axis,-.076+.284*lift);
    rig.joints.head.quaternion.setFromAxisAngle(axis,-.583+.204*lift);
    for(let i=0;i<5;i++){
      const school=rig.joints['shoal'+i];
      const t=time*(.00111+i*.000168)+i*2.417;
      school.rotation.y=(i? .082 : .47)*sin(t);
      school.position.y=tankY+.007*sin(t*2.175);
    }
    rig.root.updateMatrixWorld(true);
  }
  const tankY=rig.joints.shoal0.position.y;
  pose(0,true,false);
  return {mesh:rig.mesh,pose};
}
