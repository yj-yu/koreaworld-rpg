import {workshop,footprint} from './north-display-kit.js';
import {skinned,reach} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {family} from './north-musan-family.js';

const {PI,sin,cos}=Math;
const cream=0xffe2b4,brown=0xbb7951,black=0x322325;
const both=[-1,1];
function bear(k){
  const tuft=(x,y,z,r,c)=>rings(k,[[x,y-r,z,r*.52,r*.49],[x,y,z,r,r,c],
    [x,y+.76*r,z,r*.746,r*.743,c],[x,y+r,z,r*.48,r*.38,c]],6);
  rings(k,[[0,-.113,0,.054,.049],[0,-.081,0,.093,.076,brown],
    [0,.011,0,.092,.077,brown],[0,.078,0,.062,.051,brown]],8);
  tuft(0,.116,0,.096,brown);
  tuft(0,.094,.076,.037,cream);
  tuft(0,.106,.113,.012,black);
  for(const n of both){
    tuft(n*.072,.188,0,.035,brown);
    tuft(n*.04,.137,.087,.008,black);
    tuft(n*.09,.016,.042,.037,brown);
    tuft(n*.067,-.113,.06,.046,cream);
  }
  k.box(0,.047,.079,.128,.032,.03,0xbd3735);
  k.box(0,.053,.09,.032,.048,.03,0xdb4936);
}

function cradle(T,j){
  const solve=reach(T);
  function pose(small){
    const p=small?'small':'adult',body=small?j.jumper:j.coat;
    for(const n of both){
      const a=j[p+'Arm'+n],b=j[p+'Elbow'+n],hand=j[p+'Hand'+n];
      a.position.set(n*(small?.149:.193),small?.289:.477,.023)
        .applyQuaternion(body.quaternion).add(body.position);
      hand.position.set(n*(small?-.093:.103),small?.017:-.047,small?.072:-.029)
        .applyQuaternion(j.gift.quaternion).add(j.gift.position);
      hand.quaternion.copy(j.gift.quaternion);
      if(small)hand.rotateY(PI);
      solve(a,b,hand.position,small?.207:.321,small?.196:.304,
        (small?-1:1)*n*.818,-1,small?.247:-.385);
    }
  }
  return seconds=>{
    const phase=seconds*2*PI/6.84;
    const give=.5-.5*cos(phase),rock=.5-.5*cos(phase*3);
    j.coat.position.set(0,.801,-.019);
    j.coat.rotation.x=.314+.244*give;
    j.head.position.set(0,.566,.051).applyQuaternion(j.coat.quaternion).add(j.coat.position);
    j.head.rotation.set(.42+.323*rock,.148*sin(phase+.7),.065*sin(phase));
    j.jumper.position.set(0,.515,1.046);
    j.jumper.rotation.set(.097-.151*give,PI,0,'YXZ');
    j.cap.position.set(0,.359,.024).applyQuaternion(j.jumper.quaternion).add(j.jumper.position);
    j.cap.rotation.set(.081+.38*give,PI+.153*sin(phase*2),.038*cos(phase),'YXZ');
    j.gift.position.set(.021*sin(phase*2),.981-.108*give+.025*rock,.617+.07*give);
    j.gift.rotation.set(-.118+.237*give,.154*sin(phase*2),.128*sin(phase*3));
    pose(false);pose(true);
  };
}

export function* gift(T,scene,site,collider){
  const k=workshop(T),groups=[];
  // The diagonal of a twisted collar separates the two face normals.
  const parts={box:k.box,face(a,b,c,d,...style){
    k.face(a,b,c,null,...style);
    if(d)k.face(a,c,d,null,...style);
  }};
  const part=n=>groups.push([n,[0,0,0],k.count]);
  yield* family(parts,part);
  part('gift');bear(parts);yield;
  const {mesh,joints,root}=skinned(T,k,groups,null,'KP Musan bear',
    new T.Vector3(0,.814,.522),1.35);
  const r=site.angle*PI/180,c=cos(r),s=sin(r),angle=site.angle-90;
  const x=site.x-7.86*c-6.74*s,z=site.z-7.86*s+6.74*c,y=site.y+.12;
  const bounds=[footprint({x,z,y,angle},.339,-.198,.552,1.629),
    footprint({x,z,y,angle},.254,.552,1.254,1.253)];
  mesh.position.set(x,y,z);
  mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;scene.add(mesh);
  const motion=cradle(T,joints);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let last=-Infinity,still=false;
  function watch(pos,hour,ms=performance.now()){
    const d=pos?(pos.x-x-.523*c)**2+(pos.z-z-.523*s)**2:Infinity;
    const weather=globalThis.__game?.weather?.mode;
    const show=d<(mesh.visible?69:55)**2&&hour>=9&&hour<17.5&&weather!=='storm'&&weather!=='rain';
    if(show!==mesh.visible){
      if(show&&d<2.4)return;
      mesh.visible=show;last=-Infinity;
      if(show)collider?.addExtra(bounds);
      else collider?.removeExtra(bounds);
    }
    if(!show||ms-last<(d<729?36:169))return;
    if(quiet?.matches&&still&&last!==-Infinity)return;
    still=!!quiet?.matches;last=ms;
    motion(still?2.19:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {watch,dispose(){
    if(mesh.visible)collider?.removeExtra(bounds);
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
