// Keep the regular peer root in mp-peers. The aircraft mesh is streamed and
// disposed independently, so it must never own an avatar's geometry.
export function seatPeer(e,place,view,dt){
  const {root,person,legs}=e;
  root.visible=true;
  person.visible=true;
  if(e.car)e.car.visible=false;
  e.label.visible=false;
  if(e.bub)e.bub.visible=false;
  e.seated=place.label;
  // The citizen rig solves hip and foot placement against a level floor.
  // Solve in seat space, then apply the aircraft bank and pitch to its parent.
  root.quaternion.identity();
  if(e.av){
    e.av.obj.visible=true;
    e.av.obj.rotation.set(0,0,0);
    e.av.obj.position.set(0,0,0);
    root.updateWorldMatrix(true,false);
    e.av.step(dt,0,undefined,e.sitPose??={sit:true,gaitMode:-2,yaw:0,_gy:0,st:{seatHeight:.45}});
  }
  if(view){
    const model=view.model;
    model.updateWorldMatrix(true,false);
    root.position.set(place.x,3.45,15.7-place.z).applyMatrix4(model.matrixWorld);
    model.getWorldQuaternion(root.quaternion);
  }else{
    const {x,y,z,yaw}=place.world;
    root.position.set(x,y,z);
    root.rotation.set(0,yaw,0);
  }
  // The normal walking character faces +Z. Use its seated animation while
  // available and articulate the lightweight fallback at hips and knees.
  person.rotation.set(0,0,0);
  person.position.y=-.34;
  if(!e.av&&!e.knees)fold(e,true);
}
// The lightweight body on a chair: thighs forward, shins down. Undone with on = false.
export function fold(e,on){
  const {person,legs}=e;
  if(on&&!e.knees){
    e.knees=[];
    for(const hip of [legs.ll,legs.rl]){
      const thigh=hip?.children[0];
      if(!thigh)continue;
      const shin=thigh.clone();
      thigh.scale.y=.43;
      thigh.position.y*=.43;
      hip.rotation.x=-Math.PI/2;
      shin.position.set(hip.position.x,.58,.32);
      shin.scale.y=.52;
      person.add(shin);
      e.knees.push({hip,thigh,shin});
    }
    for(const arm of [legs.la,legs.ra])if(arm)arm.rotation.x=-.46;
  }else if(!on){
    for(const {hip,thigh,shin} of e.knees||[]){
      hip.rotation.x=0;
      thigh.scale.y=1;
      thigh.position.y/=.43;
      shin.removeFromParent();
    }
    e.knees=null;
    person.position.y=0;
    for(const arm of [legs.la,legs.ra])if(arm)arm.rotation.x=0;
  }
}
export function standPeer(e){
  e.seated=null;
  e.person.visible=e.mode==='w';
  if(e.car)e.car.visible=e.mode==='a'||e.mode==='d';
  e.root.rotation.set(0,0,0);
  e.person.position.y=0;
  e.label.visible=true;
  if(e.bub)e.bub.visible=true;
  fold(e,false);
}
