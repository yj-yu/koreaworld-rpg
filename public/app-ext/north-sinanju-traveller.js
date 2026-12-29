// Waiting beside the east stair. A soft satchel over the left shoulder
// and a paper carrier in the other hand, as in Sinanju Station 01.JPG.
import {workshop,footprint} from './north-display-kit.js';
import {frame,portrait} from './north-kimchaek-kit.js';
import {arm,rings} from './north-arm-poses.js';
import {skinned} from './north-pedestrian.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos}=Math;
const jacket=0x747872,pants=0x424644,cuff=0x56574e,strap=0x776848;
const collar=0xc2bdb2,skin=0xd3986f,stitch=0x998761,sides=[-1,1];

function suit(k){
  for(const s of sides){
    const u=s*.044;
    const z=s*.141;
    rings(k,[
      [u+.045,0,z,.139,.055],[u+.052,.024,z,.145,.06,0x11151a],
      [u+.05,.039,z,.143,.06,0x1d2227],[u+.047,.069,z,.133,.057,0x25272b],
      [u,.124,z,.078,.054,0x302f32]
    ],9);
    for(const dx of [.065,.081,.097]){
      const y=.145-dx*.592;
      rod(k,[u+dx,y,z-.026],[u+dx,y,z+.026],.004,0x454344);
    }
    rings(k,[
      [u,.103,s*.141,.071,.061],[u,.134,s*.141,.082,.079,pants],
      [u,.181,s*.138,.067,.067,0x363833],[u+.032,.456,s*.112,.084,.076,pants],
      [u+.019,.493,s*.117,.079,.079,0x494b4a],
      [.004,.79,s*.088,.095,.087,pants],[0,.925,s*.082,.087,.08,pants]
    ],8);
  }
  rings(k,[
    [0,.829,0,.144,.225],[0,.85,0,.145,.225,cuff],
    [0,.95,0,.136,.205,jacket],[0,1.039,0,.121,.166,jacket],
    [.009,1.22,0,.133,.193,jacket],[.006,1.352,0,.124,.225,jacket],
    [.017,1.401,0,.104,.198,jacket],[.019,1.438,0,.084,.108,cuff]
  ],12);
  rings(k,[[.017,1.389,0,.079,.077],[.031,1.516,0,.073,.068,skin]],9);
  for(const s of sides){
    k.face([.128,1.336,.015*s],[.129,1.397,.124*s],[.079,1.448,.093*s],
      [.11,1.424,.019*s],collar);
    k.box(.131,1.17,s*.092,.026,.109,.098,jacket);
    k.box(.143,1.211,s*.092,.019,.036,.114,cuff);
    k.box(.155,1.21,s*.092,.009,.016,.013,stitch);
  }
  for(let i=0;i<5;i++)k.box(i>1?.145:.142,.912+i*.097,0,.01,.016,.014,0x41413a);
  k.box(.157,1.271,-.096,.006,.019,.032,0x892920);
  arm(k,[.011,1.35,-.198],[.167,1.256,-.197],-1,jacket,skin);
  // The shoulder strap bears against the jacket, with the bag behind it.
  rings(k,[
    [-.21,.73,-.185,.069,.073],[-.219,.756,-.187,.14,.147,0x564e31],
    [-.227,.881,-.176,.16,.151,0x686342],[-.203,1.126,-.166,.133,.123,0x6a684b],
    [-.155,1.257,-.161,.111,.081,0x7a714c],[-.15,1.301,-.161,.086,.074,strap]
  ],8);
  for(const d of [-.013,.013]){
    const p=[[-.192,1.268,-.16],[.01,1.426,-.16],[.159,1.299,-.187],
      [.172,1.226,-.19],[.071,1.056,-.201],[-.188,.85,-.233]];
    for(let i=1;i<p.length;i++){
      const at=([x,y,z])=>[x,y,z+d];
      rod(k,at(p[i-1]),at(p[i]),.015,strap);
    }
  }
  k.box(-.28,1.128,-.175,.219,.07,.231,0x635c3e);
  rod(k,[-.345,.812,-.205],[-.355,1.12,-.201],.012,stitch);
}

const shoulder=[.014,1.353,.193];
function carrier(k){
  const wrist=[.157,.841,.335],paper=0xb89b66;
  arm(k,shoulder,wrist,1,jacket,skin);
  const [x,,z]=wrist;
  k.box(x,.478,z,.337,.368,.152,paper);
  for(const s of sides){
    const v=z+.075*s;
    rod(k,[x-.079,.656,v],wrist,.009,strap);
    rod(k,[x+.079,.656,v],wrist,.009,strap);
    k.box(x,.655,v,.337,.045,.022,0xd3b57b);
    k.box(x,.339,v,.333,.032,.018,0x9e8454);
    k.box(x+s*.164,.483,z,.024,.353,.143,0x9e8454);
  }
}

export function* traveller({T,scene,collider,origin}){
  const k=workshop(T,128),rows=[];
  const group=(id,centre)=>rows.push([id,centre,k.count]);
  group('body',[0,0,0]);
  suit(k);
  yield;
  group('swing',shoulder);
  carrier(k);
  group('head',[.026,1.468,0]);
  portrait(frame(k,[.04,1.584,0],-90,.03),skin,2);
  yield;
  const {mesh,joints,root}=skinned(T,k,rows,null,'KP Sinanju traveller',new T.Vector3(0,.881,0),1.08);
  const {x,z,y,angle}=origin(-5.507,6.948,0,47);
  mesh.position.set(x,y,z);mesh.rotation.y=-angle*PI/180;
  mesh.material.alphaHash=false;
  mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  mesh.visible=false;scene.add(mesh);
  const body=[footprint({x,z,y,angle},.369,-.348,.412,1.752)];
  let cold=false,tick=-Infinity,lastRead,date;
  const uniform=mesh.geometry.getAttribute('color'),warm=uniform.array.slice();
  function coat(winter){
    if(cold===winter)return;
    const color=uniform;
    color.array.set(warm);
    if(!winter){cold=winter;color.needsUpdate=true;return;}
    const pairs=[[jacket,0x373e44],[pants,0x2a2f35],[collar,0x62686b],[cuff,0x21262a],[0x494b4a,0x333942],[0x363833,0x292b31]];
    for(const pair of pairs){
      const old=new T.Color(pair[0]),next=new T.Color(pair[1]);
      for(let i=0;i<color.count;i++){
        const f=color.getX(i)/old.r;
        if(f>.73&&f<1.06&&Math.abs(color.getY(i)-old.g*f)<.00005&&Math.abs(color.getZ(i)-old.b*f)<.00005)
          color.setXYZ(i,next.r*f,next.g*f,next.b*f);
      }
    }
    color.needsUpdate=true;cold=winter;
  }
  function watch(read,hour,pos,now=performance.now()){
    if(!pos)return;
    const r=(pos.x-x)**2+(pos.z-z)**2,day=hour??12;
    const weather=globalThis.__game?.weather?.mode;
    const show=r<(mesh.visible?96:78)**2&&day>=6&&day<19&&weather!=='storm'&&weather!=='rain';
    if(show!==mesh.visible){
      if(show&&r<1.21)return;
      if(show)collider?.addExtra(body);
      else collider?.removeExtra(body);
      mesh.visible=show;
    }
    if(!show||now-tick<(r<256?32:117))return;
    tick=now;
    const d=Math.floor((Date.now()+32400000)/86400000);
    if(date!==d||lastRead!==read){
      coat(read?.(Date.now(),39.602,13)?.k==='bare');
      lastRead=read;date=d;
    }
    const t=now*.001;
    joints.head.rotation.y=.047+.328*sin(.647*t)+.107*sin(.87*t);
    joints.head.rotation.z=.049+.058*sin(.847*t+.619);
    joints.swing.rotation.z=.018+.032*sin(1.617*t);
    root.updateMatrixWorld(true);
  }
  return {watch,dispose(){
    if(mesh.visible)collider?.removeExtra(body);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
