// Short local rides, independent of the population and traffic lists.
// Two moving figures, both roadsters and their loads share one draw.
import {workshop} from './north-display-kit.js';
import {reach,skinned} from './north-pedestrian.js';
import {bicycle,R,arm,crank,hub,axle} from './north-kilju-cycle.js';
import {jacket,trousers,hip,inseam,shin} from './north-kilju-coats.js';
import {path} from './north-kilju-girders.js';
import {spans} from './north-spans.js';

const {sin,cos,PI,atan,min,max}=Math,both=[-1,1],offset=6.836;
const {span,apron}=spans.kilju;
function verge(u,s){
  // Leave the roadside fence on the inside of the west approach.
  const width=s===1?offset:6.934+.329*min(1,max(0,(Math.abs(u)-19)/4.25));
  return width*s+(u>span?-.059*(u-span):u< -span?.0087*(u+span):0);
}

export function* commute(T,scene,site,land){
  const k=workshop(T),groups=[],roots=[];
  for(const dir of both){
    const parent=new T.Object3D();
    roots.push(parent);
    const part=name=>groups.push([dir+'/'+name,[0,0,0],k.count,parent]);
    part('frame');
    jacket(k,dir===1);
    yield;
    bicycle(k,part,dir===1);
    yield;
    trousers(k,part);
    yield;
  }
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Kilju cyclists',
    new T.Vector3(0,.883,0),67);
  mesh.position.set(site.x,site.y,site.z);
  mesh.rotation.y=-site.angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  mesh.visible=false;scene.add(mesh);

  const limb=reach(T),goal=new T.Vector3();
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const trips=both.map((dir,i)=>{
    const bone=n=>joints[dir+'/'+n];
    const group=roots[i],pedals=bone('pedals');
    pedals.position.set(hub,crank,0);
    const riders=both.map(side=>{
      const thigh=bone('thigh'+side),leg=bone('shin'+side),foot=bone('shoe'+side),wheel=bone('rim'+side);
      thigh.position.set(hip[0],hip[1],hip[2]*side);
      wheel.position.set(axle*side,R,0);
      return {side,thigh,leg,foot,wheel};
    });
    function lane(u){
      if(u>=-span-apron&&u<=span)return path(u,dir);
      // The east access roads meet the paved walk at either end.
      const road=dir===1&&(u< -span-apron||u>23.05&&u<27.85||u>=29.95);
      return land(u,verge(u,dir))+(road ? .102 : 0);
    }
    return t=>{
      const d=127*(t-.5)+(dir===1?7.296:-3.741)*sin(PI*t);
      const u=dir*d,v=verge(u,dir);
      const fore=lane(u+dir*axle),aft=lane(u-dir*axle);
      const pitch=atan((fore-aft)/(2*axle));
      const yaw=atan((verge(u-axle,dir)-verge(u+axle,dir))/(2*axle));
      group.position.set(u,(fore+aft)*.5,v);
      group.rotation.set(0,dir===1?yaw:yaw+PI,pitch,'YXZ');
      const roll=-d/R,phase=roll*.421;
      pedals.rotation.z=phase;
      for(const {wheel,side,thigh,leg,foot} of riders){
        wheel.rotation.z=roll;
        const x=hub+side*arm*cos(phase),h=crank+side*arm*sin(phase);
        foot.position.set(x-.094,h+.013,side*.149);
        goal.set(x-.094,h+.122,side*.149);
        limb(thigh,leg,goal,inseam,shin,1,0,side*.082);
      }
    };
  });
  let last=-Infinity,start;
  function frame(now,pos,hour=globalThis.__game?.clockH?.()??12){
    const d2=(pos.x-site.x)**2+(pos.z-site.z)**2,mode=globalThis.__game?.weather?.mode;
    const show=d2<(mesh.visible?101:89)**2&&hour>=6.5&&hour<18.75&&mode!=='rain'&&mode!=='storm';
    if(!show){mesh.visible=false;return;}
    if(mesh.visible&&now-last<(d2<961?16:42))return;
    start??=now;last=now;mesh.visible=true;
    const t=quiet?.matches ? .422 : (.427+(now-start)/37450)%1;
    mesh.material.opacity=min(1,t*17,(1-t)*17);
    for(const ride of trips)ride(t);
    root.updateMatrixWorld(true);
  }
  return {frame,dispose(){
    scene.remove(mesh);mesh.skeleton.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
  }};
}
