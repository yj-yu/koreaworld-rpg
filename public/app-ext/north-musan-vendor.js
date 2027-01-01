// At the aisle end of the grain counter. The scoop passes from a
// basin to the open bag. The salesperson belongs to the local scene.
import {workshop,footprint} from './north-display-kit.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {skinned,heels,reach} from './north-pedestrian.js';
import {buyer} from './north-musan-buyer.js';

const {sin,cos,PI,min,max}=Math;
const sides=[-1,1],skin=0xbf8062,coat=0x615c70,lining=0x504652;
const apron=0x466b6c,edge=0x7d9f99,cloth=0x9c5455,grey=0x37393e;
const steel=0x849696,enamel=0xbacfc7,meal=0xe8c581,paper=0xbf9867;

function clothes(k){
  for(const n of sides){
    const v=n*.058;
    heels(frame(k,[n*.141,0,v],90-n*8),[0,0,0]);
    rings(k,[[.14*n,.079,v,.081,.063],[.139*n,.127,v,.073,.077,grey],
      [.137*n,.23,v,.089,.086,grey],[.117*n,.431,v+.061,.096,.091,grey],
      [.11*n,.497,v+.057,.099,.109,grey],[.101*n,.55,v+.04,.095,.103,grey],
      [.094*n,.82,-.071,.117,.124,grey]],8);
  }
  rings(k,[[0,.696,-.057,.206,.136],[0,.772,-.052,.226,.169,lining],
    [0,.833,-.037,.222,.163,coat],[0,.952,-.018,.217,.149,coat],
    [0,1.028,.027,.191,.138,coat],[0,1.191,.104,.226,.16,coat],
    [0,1.327,.153,.232,.149,coat],[0,1.398,.169,.131,.106,lining]],10);
  rings(k,[[0,1.337,.143,.138,.118],[0,1.39,.158,.166,.129,cloth],
    [0,1.427,.168,.132,.107,0xbb7367],[0,1.467,.194,.082,.086,cloth]],9);
  for(const n of sides){
    const a=[.091*n,1.218,.277],b=[.158*n,1.368,.244];
    k.face(a,[.137*n,1.209,.257],b,null,edge);
    k.face(a,b,[.136*n,1.374,.242],null,edge);
    k.face([0,1.248,.282],[.12*n,1.249,.267],[.159*n,1.024,.153],[0,1.017,.173],apron);
  }
  k.face([-.221,.616,.142],[.221,.616,.142],[.176,1.033,.161],[-.176,1.033,.161],apron);
  k.box(0,.991,.169,.394,.044,.019,edge);
  k.box(.04,.856,.165,.158,.141,.023,0x597e7c);
  k.box(.04,.917,.181,.158,.017,.012,edge);
}

function goods(k){
  k.barrel(.205,.627,[[.902,.136,steel],[1.022,.184,enamel],[1.037,.186,steel],
    [1.053,.18,enamel],[1.052,.166,meal],[1.085,.047]],10);
  k.barrel(-.194,.622,[[.903,.136,paper],[1.01,.154,paper],[1.143,.126,0xeed0a0],
    [1.166,.149,0xe2bc88],[1.197,.148,0xdeb988],[1.197,.123,0x8d6a48],
    [1.091,.104,meal],[1.108,.026]],8);
}

function arms(k,part){
  for(const n of sides){
    const x=.204*n;
    part('upper'+n,[x,1.296,.126]);
    rings(k,[[x,.958,.126,.071,.067],[x,1.04,.126,.077,.077,coat],
      [x,1.224,.126,.091,.087,coat],[x,1.315,.126,.081,.083,coat],
      [x,1.365,.126,.037,.042,coat]],8);
    part('lower'+n,[0,0,0]);
    rings(k,[[0,-.317,0,.047,.043],[0,-.286,0,.064,.056,lining],
      [0,-.262,0,.063,.061,cloth],[0,-.193,0,.069,.066,coat],
      [0,-.022,0,.079,.073,coat],[0,.042,0,.049,.048,coat]],8);
    part('hand'+n,[0,0,0]);
    rings(k,[[0,-.043,.009,.039,.051],[0,-.022,0,.054,.053,skin],
      [0,.028,0,.051,.048,skin],[0,.051,0,.038,.036,skin]],7);
    k.box(-n*.038,.023,.032,.032,.036,.065,skin);
  }
  part('scoop',[0,0,0]);
  k.box(0,.009,.081,.031,.023,.219,0x604536);
  k.barrel(0,.194,[[-.058,.056,steel],[.029,.074,steel],[.036,.079,enamel],
    [.044,.078,enamel],[.044,.069,steel],[-.041,.046]],9);
  part('heap',[0,0,0]);
  k.barrel(0,0,[[0,.061,meal],[.017,.029]],7);
  for(let i=0;i<4;i++){
    part('fall'+i,[0,0,0]);
    k.box(0,0,0,.018,.023,.021,meal);
  }
}

function ease(t,a,b){
  const p=min(1,max(0,(t-a)/(b-a)));
  return p*p*(3-2*p);
}

function serve(T,b){
  const limb=reach(T),right=b.hand1.position,left=b['hand-1'].position;
  return t=>{
    const over=ease(t,2,3.42)-ease(t,4.91,6.19);
    const lift=ease(t,1.06,2.3)-ease(t,5.64,6.78);
    const tip=ease(t,3.42,3.98)-ease(t,4.24,4.84);
    const take=ease(t,.18,.76)-ease(t,1.16,1.62);
    right.set(.204-.331*over,1.198+.198*lift-.104*take,.41+.04*take+.024*lift);
    left.set(-.254+.018*sin(t*.87),1.168+.012*sin(t*1.77),.485);
    limb(b.upper1,b.lower1,right,.313,.316,.83,-1,-.37);
    limb(b['upper-1'],b['lower-1'],left,.313,.316,-.63,-1,-.44);
    b.scoop.position.copy(right);
    b.scoop.rotation.z=b.hand1.rotation.z=tip*1.88;
    b.head.rotation.y=.26-.55*over;
    b.buyer.rotation.y=.221*sin(t*.869);
    b.buyer.rotation.z=.109*cos(t*.869);
    b.head.rotation.x=.23-.19*lift+.021*sin(t*1.037);
    // The meal sits below the lip until the wrist turns. The falling
    // pieces land inside the bag. Keep hidden parts below the counter.
    const a=b.scoop.rotation.z,fill=ease(t,.55,.936)-ease(t,3.63,3.919);
    b.heap.position.set(right.x-.028*sin(a),right.y+.028*cos(a),right.z+.194);
    b.heap.rotation.z=a;
    b.heap.scale.setScalar(max(.001,fill));
    for(let j=0;j<4;j++){
      const grain=b['fall'+j],q=(t-3.699-j*.103)/.237;
      if(q<0||q>1)grain.position.set(0,.564,.572);
      else grain.position.set(-.185+.022*sin(7*j)-.038*q,1.387-.289*q*q,.614+.041*cos(j*5));
    }
  };
}

export function* vendor(T,scene,collider,site){
  const k=workshop(T),groups=[],part=(name,p)=>groups.push([name,p,k.count]);
  part('body',[0,0,0]);
  clothes(k);goods(k);
  yield;
  part('head',[0,1.407,.177]);
  // Split bent panels at their diagonal before computing normals.
  const head={face(a,b,c,d,...style){
    k.face(a,b,c,null,...style);
    if(d)k.face(a,c,d,null,...style);
  }};
  portrait(frame(head,[0,1.523,.208],0,-.184),skin,0);
  yield;
  arms(k,part);
  yield;
  part('coat',[0,0,0]);
  buyer({...head,box:k.box},part);
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Musan grain stall',new T.Vector3(-1.289,.835,-3.376),5.152);
  const r=site.angle*PI/180,c=cos(r),s=sin(r),angle=site.angle-90;
  const x=site.x+2.494*c-21.329*s,z=site.z+2.494*s+21.329*c,y=site.y+.033;
  mesh.position.set(x,y,z);mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;scene.add(mesh);
  const move=serve(T,joints),motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const u=x-7.004*c-2.619*s,v=z-7.004*s+2.619*c;
  const bounds=[footprint({x,z,y,angle},.364,-.234,.414,1.68),
    footprint({x:u,z:v,y,angle:angle-63},.409,-.231,.375,1.697)];
  let last=-Infinity;
  function watch(pos,ms=performance.now()){
    const d=pos?(pos.x-x)**2+(pos.z-z)**2:Infinity;
    const hour=globalThis.__game?.clockH?.()??12;
    const near=d<(mesh.visible?71:56)**2;
    const show=near&&hour>=9&&hour<17.5&&globalThis.__game?.weather?.mode!=='storm';
    if(mesh.visible!==show){
      if(show&&(d<1.44||(pos.x-u)**2+(pos.z-v)**2<1.44))return;
      if(show)collider?.addExtra(bounds);else collider?.removeExtra(bounds);
      mesh.visible=show;last=-Infinity;
    }
    if(!show||ms-last<(d<529?35:162))return;
    last=ms;
    move(motion?.matches?2.34:(ms*.001)%7.23);
    root.updateMatrixWorld(true);
  }
  return {watch,dispose(){
    if(mesh.visible)collider?.removeExtra(bounds);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
