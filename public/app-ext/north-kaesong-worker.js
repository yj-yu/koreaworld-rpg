// A seated worker rolls an ear between both hands in the open bay.
// Keep the shoes on the plank floor and both knees below the hands.
import {rings} from './north-arm-poses.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {heels,reach} from './north-pedestrian.js';
import {cob} from './north-kaesong-ears.js';

const sides=[-1,1],skin=0xbd7955,blue=0x324775,shade=0x233055;
const cloth=0x343944,crease=0x252832,trim=0x8798b4;

function seated(q){
  for(const n of sides){
    heels(frame(q,[n*.139,.093,.979],90-7*n),[0,0,0]);
    rings(q,[[n*.139,.173,.982,.068,.066],
      [n*.139,.22,.983,.074,.081,crease],[n*.137,.235,.985,.069,.078,cloth],
      [n*.129,.397,1.071,.085,.092,cloth],[n*.127,.513,1.133,.085,.091,crease],
      [n*.127,.551,1.126,.078,.063,cloth]],7);
    const a=frame(q,[n*.119,.484,.731],0,-Math.PI/2);
    rings(a,[[-n*.025,-.059,0,.082,.084],[-n*.021,.028,0,.102,.094,crease],
      [n*.003,.272,-.021,.091,.083,cloth],[n*.007,.391,-.024,.086,.071,cloth],
      [n*.009,.444,-.02,.069,.061,cloth]],8);
  }
  rings(q,[[0,.405,.707,.149,.093],[0,.483,.756,.202,.137,crease],
    [0,.538,.759,.193,.14,cloth],[0,.551,.757,.202,.147,shade],
    [0,.58,.759,.198,.146,blue],[0,.688,.801,.166,.127,shade],
    [0,.709,.803,.169,.136,blue],[0,.833,.826,.19,.139,blue],
    [0,.958,.858,.202,.102,blue],[0,.993,.872,.171,.089,blue],
    [0,1.028,.898,.081,.064,shade],[0,1.082,.929,.071,.06,skin]],10);
  for(const n of sides){
    q.face([0,.856,.965],[n*.145,.993,.924],[n*.076,1.012,.949],null,trim);
    q.face([0,.866,.977],[n*.073,.997,.963],[0,.995,.962],null,shade);
    q.box(n*.103,.803,.938,.078,.062,.014,shade);
    q.box(n*.103,.83,.942,.08,.017,.014,trim);
  }
  for(let i=0;i<5;i++)q.box(0,.592+.063*i,.906+.015*i,.014,.013,.015,0xe5d6ba);
}

export function* worker(k,parts,y){
  const p=[-2.711,y,-6.013],q=frame(k,p);
  seated(q);
  yield;
  function bone(id,x=0,h=0,z=0){parts.push([id,[x,h,z],k.count]);}
  bone('head',p[0],y+1.022,p[2]+.912);
  const head={face(a,b,c,d,...detail){
    k.face(a,b,c,null,...detail);
    if(d)k.face(a,c,d,null,...detail);
  }};
  portrait(frame(head,[p[0],y+1.124,p[2]+.952]),skin,0);
  yield;
  for(const n of sides){
    const x=n*.191;
    bone('arm'+n,p[0]+x,y+.935,p[2]+.861);
    rings(q,[[x,.637,.861,.052,.063],[x,.677,.861,.067,.066,shade],
      [x,.694,.861,.069,.065,trim],[x,.741,.861,.068,.067,blue],
      [x,.905,.861,.079,.077,blue],[x,.962,.861,.067,.065,blue],
      [x,.983,.861,.045,.048,blue]],8);
    bone('wrist'+n);
    rings(k,[[0,-.267,0,.034,.041],[0,-.239,0,.041,.044,skin],
      [0,-.152,0,.053,.052,skin],[0,-.146,0,.066,.064,trim],
      [0,-.125,0,.068,.068,shade],[0,-.067,0,.065,.066,blue],
      [0,.034,0,.046,.048,blue]],7);
    bone('palm'+n);
    rings(k,[[0,-.035,.016,.028,.033],[0,-.019,.023,.045,.051,skin],
      [0,.022,.018,.042,.046,skin],[0,.029,0,.031,.027,skin]],7);
    k.box(-.029*n,.026,.047,.021,.03,.07,skin);
    for(let i=-1;i<=1;i++)k.box(.019*i,-.016,.077,.021,.023,.046,skin);
  }
  bone('ear');
  cob(k);
  return p;
}

export function inspect(T,rig,[x,y,z]){
  const palmGrip=new T.Vector3(),limb=reach(T),j=rig.joints,ear=j.ear;
  const {sin,cos,PI}=Math;
  return function pose(now){
    const a=now*(PI/4250),lift=.5-.5*cos(2*a-.527*sin(2*a));
    ear.position.set(x+.024*sin(3*a),y+.696+.18*lift,z+1.212+.078*lift);
    ear.rotation.set(.802*sin(7*a)+.243*cos(5*a),.214*sin(3*a),.177*cos(4*a),'YZX');
    j.head.rotation.set(.476-.259*lift+.044*cos(4*a),.132*sin(3*a+.33),.056*cos(2*a));
    for(const n of sides){
      const palm=j['palm'+n];
      palm.position.set(n*.077,0,0).applyQuaternion(ear.quaternion).add(ear.position);
      palm.rotation.set(.126+.317*sin(7*a)*n,.221*sin(3*a),.149*n);
      palm.position.sub(palmGrip.set(0,.022,.062).applyQuaternion(palm.quaternion));
      limb(j['arm'+n],j['wrist'+n],palm.position,.277,.252,.979*n,-1,-.363);
    }
    rig.root.updateMatrixWorld(true);
  };
}
