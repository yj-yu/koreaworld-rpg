// A traveller sits on the long bench near the gap in the blue fence.
// Clothes and posture follow the platform photograph. The paper and
// movement are incidental. The figure never joins the population.
import {workshop,footprint} from './north-display-kit.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {arm,rings} from './north-arm-poses.js';
import {skinned,heels} from './north-pedestrian.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math;
const jacket=0x75664b,shadow=0x574b38,collar=0x948569,skin=0xc88a64;
const trousers=0x383f44,leather=0x4c392e,flap=0x856647,strap=0x533b2b;

// A deep canvas bag with a rolled top and two leather straps. Kept on
// the bench with the passenger so nothing is left in the walking lane.
function bag(k){
  rings(k,[[0,0,0,.211,.123],[0,.041,0,.239,.151,leather],
    [0,.271,-.008,.231,.126,flap],[.011,.325,-.012,.215,.118,flap],
    [.014,.367,-.018,.174,.055,0xa4815b]],10);
  for(const n of [-1,1]){
    const u=n*.127;
    rod(k,[u,.038,.128],[u,.271,.109],.019,strap);
    rod(k,[u,.27,.109],[u,.367,.018],.016,strap);
    rod(k,[u,.368,.018],[u,.354,-.089],.015,strap);
    k.box(u,.164,.129,.049,.054,.019,0xb4925a);
    k.box(u,.164,.14,.031,.038,.012,leather);
    rod(k,[u,.356,-.004],[u*.5,.443,-.004],.017,strap);
  }
  rod(k,[-.064,.443,-.004],[.064,.443,-.004],.017,leather);
}

function seated(k){
  for(const n of [-1,1]){
    const u=.135*n,v=.396+n*.043;
    const shin=frame(k,[u,0,v]);
    heels(frame(shin,[0,0,0],90-n*8),[0,0,0]);
    rings(shin,[
      [0,.079,0,.074,.058],[0,.124,.004,.084,.074,trousers],
      [0,.157,-.008,.072,.081,0x2c3235],[.006*n,.313,.017,.085,.089,trousers],
      [.011*n,.47,.053,.081,.08,trousers],[0,.543,.04,.093,.097,trousers],
      [0,.592,.009,.083,.088,trousers],[0,.623,0,.072,.056,trousers]
    ],8);
    // The upper leg rests on the boards at y=.484. Rotate the ring
    // axis along the thigh, from the backrest towards the kneecap.
    const leg=frame(k,[.092*n,.569,-.073],0,-PI/2);
    rings(leg,[
      [0,0,0,.082,.078],[0,.129,0,.105,.084,trousers],
      [.017*n,.272,.009,.106,.084,trousers],
      [.043*n,v+.069,.03,.094,.082,trousers],
      [.043*n,v+.148,.044,.077,.045,trousers]
    ],8);
  }
  rings(k,[[0,.498,-.006,.151,.086],[0,.611,-.003,.208,.14,trousers],
    [0,.664,.012,.214,.141,shadow],[0,.71,.024,.201,.138,jacket],
    [0,.891,.092,.185,.12,jacket],[0,1.012,.125,.226,.121,jacket],
    [0,1.081,.139,.183,.119,jacket],[0,1.124,.154,.099,.082,shadow]],10);
  for(const n of [-1,1]){
    const q=frame(k,[n*.073,1.071,.242],n*17,.227);
    q.face([-n*.072,.044,.01],[n*.035,.065,.001],[n*.058,-.032,.021],
      [-n*.017,-.093,.029],collar);
    // arm() faces along its local X axis, the seated person along Z.
    arm(frame(k,[0,0,0],90),[.127,1.002,-n*.175],[.515,.792,-n*.102],-n,jacket,skin);
  }
  for(let i=0;i<3;i++)k.box(0,.777+.087*i,.189+.032*i,.016,.017,.017,0x312d24);
  const pocket=frame(k,[.099,.893,.19],-19,-.25);
  pocket.box(0,0,0,.107,.103,.009,jacket);
  pocket.box(0,.037,.005,.111,.031,.007,shadow);
  pocket.box(0,.035,.01,.011,.011,.006,0x312d24);
  rings(k,[[0,1.054,.171,.076,.063],[0,1.186,.213,.064,.058,skin]],8);
  const ticket=frame(k,[0,.818,.531],-5,-.92);
  ticket.box(0,0,0,.177,.093,.006,0xeae0c4);
  ticket.box(0,.017,-.005,.146,.014,.002,0xb97161);
  ticket.box(.026,-.013,-.005,.083,.008,.002,0x494541);
}

export function* waiting(T,scene,collider,site){
  const k=workshop(T),groups=[['seat',[0,0,0],0]];
  seated(k);
  yield;
  bag(frame(k,[-.615,.485,.014],14));
  groups.push(['glance',[0,1.12,.192],k.count]);
  // Some hair and ear panels turn across a diagonal. Retain both
  // normals instead of projecting the first triangle onto the second.
  const head={face(a,b,c,d,col,art,shade){
    k.face(a,b,c,null,col,art,shade);
    if(d)k.face(a,c,d,null,col,art,shade);
  }};
  portrait(frame(head,[0,1.229,.224],-6,-.157),skin,2);
  const {root,joints,mesh}=skinned(T,k,groups,null,'KP Tanchon passenger',new T.Vector3(-.219,.68,.184),1.215);
  const {angle}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const x=site.x-13.821*c-7.162*s,z=site.z-13.821*s+7.162*c,y=site.y+.492;
  mesh.position.set(x,y,z);mesh.rotation.y=-a;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
  scene.add(mesh);
  const bounds=[footprint({x,z,y,angle},.24,-.172,.679,1.437)];
  let last=-Infinity;
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function watch(pos,h,ms=performance.now()){
    const range=pos?(pos.x-x)**2+(pos.z-z)**2:Infinity;
    const wx=globalThis.__game?.weather?.mode;
    const visible=h>=6.5&&h<18&&range<(mesh.visible?91:77)**2&&
      wx!=='rain'&&wx!=='storm'&&wx!=='snow';
    if(mesh.visible!==visible){
      if(visible&&range<1.44)return;
      if(visible)collider?.addExtra(bounds);else collider?.removeExtra(bounds);
      mesh.visible=visible;
    }
    if(!visible||ms-last<(range<400?39:186))return;
    last=ms;
    const t=motion?.matches?0:ms*.001,turn=(1-cos(.585*t))*.5;
    const lift=turn*turn*(3-2*turn);
    joints.glance.rotation.x=.19-.272*lift+.017*sin(1.36*t);
    joints.glance.rotation.y=.047+.584*lift-.063*sin(t);
    root.updateMatrixWorld(true);
  }
  return {watch,dispose(){
    if(mesh.visible)collider?.removeExtra(bounds);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
