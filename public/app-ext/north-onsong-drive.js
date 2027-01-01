import {workshop,footprint} from './north-display-kit.js';
import {car,wheel} from './north-onsong-cars.js';
import {rider} from './north-onsong-rider.js';
import {position,run,turn,lap} from './north-onsong-circuit.js';

export function bays(k,block){
  for(const [u,col] of [[17.67,0xffb426],[22.21,0x167caf]]){
    const v=2.13;
    const floor=k.floor(u,v);
    k.place(u,floor+.039,v,-90);
    car(k,col);
    k.place(0,0,0,0);
    k.rect(u,v,.668,1.06,.045,0x505457);
    block(u,v,.408,.62,.738);
  }
  k.place(0,0,0,0);
}

function inserts(g,spokes){
  const p=g.attributes.position,source=[];
  for(const [x,a,b] of spokes)for(let i=a;i<b;i++)source.push(p.getX(i)-x,p.getY(i)-wheel);
  return d=>{
    const c=Math.cos(-d/wheel),s=Math.sin(-d/wheel);
    let at=0;
    p.clearUpdateRanges();
    for(const [x,a,b] of spokes){
      for(let i=a;i<b;i++){
        const u=source[at++],v=source[at++];
        p.setXY(i,x+c*u-s*v,wheel+s*u+c*v);
      }
      p.addUpdateRange(a*3,(b-a)*3);
    }
    p.needsUpdate=true;
  };
}

export function lesson(T,site,ground,collider){
  const k=workshop(T),spokes=[];
  car(k,0xe64924,spokes);rider(k);
  const g=k.finish(),spin=inserts(g,spokes);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.71}));
  mesh.name='KP practice kart';
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.visible=false;
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let hold,previous,speed=0,d=run+turn+1.02,live=false,roll=0,last=-Infinity;

  // A person can stand in the track. Halt first, then keep the hull
  // stationary until there is room to pull away. Moving carts never
  // displace the player. Slow down before the white stop line.
  function clear(){
    if(hold)collider?.removeExtra(hold);
    hold=null;
  }
  function frame(ms,pos,hour){
    const w=globalThis.__game?.weather?.mode;
    const on=pos&&hour>=8&&hour<18&&w!=='snow'&&w!=='rain'&&w!=='storm';
    if(!on||Math.hypot(pos.x-x,pos.z-z)>99){
      clear();previous=undefined;mesh.visible=live=false;return;
    }
    const dt=previous==null?0:Math.min(.126,Math.max(0,(ms-previous)*.001));
    const [u,v,a]=position(d);
    const px=x+c*u-s*v,pz=z+s*u+c*v;
    const dx=pos.x-px,dz=pos.z-pz,distance=Math.hypot(dx,dz);
    const stopped=still?.matches||distance<(hold?2.39:1.989);
    if(live&&stopped&&hold&&distance<2.39){previous=ms;return;}
    if(live&&!stopped&&ms>=previous&&dt<(distance<27?.021:.067))return;
    previous=ms;
    if(!stopped||distance>2.82)clear();
    if(stopped)speed=0;
    else{
      const crossing=run+turn+2.701;
      const desired=.92-.624*Math.exp(-((d-crossing)**2)/2.71);
      speed+=Math.max(-2*dt,Math.min(desired-speed,dt*.84));
    }
    roll=(roll+speed*dt)%(2*Math.PI*wheel);
    d=(d+speed*dt)%lap;
    const [l,b,t]=position(d),h=ground(l,b)+.043;
    const A=Math.cos(t),B=Math.sin(t);
    const slope=ground(l+.367*A,b+.367*B)-ground(l-.367*A,b-.367*B);
    mesh.position.set(x+c*l-s*b,y+h,z+s*l+c*b);
    const across=ground(l-.324*B,b+.324*A)-ground(l+.324*B,b-.324*A);
    mesh.rotation.set(-Math.atan2(across,.648),-r-t,Math.atan2(slope,.734),'YZX');
    if(last!==roll&&distance<22){spin(roll);last=roll;}
    mesh.visible=live=true;
    if(stopped&&!hold&&distance<2.43){
      const ref={x:px,z:pz,y:y+h,angle:angle+a*180/Math.PI};
      hold=[footprint(ref,.602,-.404,.404,1.081)];
      collider?.addExtra(hold);
    }
  }
  function dispose(){
    clear();
    mesh.removeFromParent();g.dispose();mesh.material.dispose();
  }
  return {mesh,frame,dispose};
}
