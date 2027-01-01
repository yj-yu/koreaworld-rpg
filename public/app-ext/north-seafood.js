// Temporary stall on the wide south bay of the Jangdok pier. The body,
// clothes and counter share the exhibition stall's two-pose format.
import {decodeKiosk} from './north-fair.js';
import {footprint} from './north-display-kit.js';

const {abs,cos,sin,min,max}=Math;
function ease(t){
  const u=max(0,min(1,t));
  return u*u*(3-2*u);
}

export function serveCatch(mesh,seconds,still){
  const a=seconds%7.1,b=seconds%9.2,weights=mesh.morphTargetInfluences;
  weights[0]=still?.32:ease((a-1.2)*.75)*ease((5.4-a)*.78);
  weights[1]=still?.58:ease((b-3.4)*.93)*ease((7.1-b)*.89);
}

export function seafood({T,scene,collider,bytes,site,x,z,spot}){
  const {angle}=spot,c=cos(angle),s=sin(angle),y=site.y;
  const center={x,y,z,angle:angle*180/Math.PI};
  const bounds=[footprint(center,2.49,-1.25,1.23,2.67)];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh;
  function hide(){
    if(!mesh?.visible)return;
    collider?.removeExtra(bounds);
    mesh.visible=false;
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
    const dx=pos.x-x,dz=pos.z-z,d2=dx*dx+dz*dz;
    const range=(game?.mobile?.lowSpecActive?42:83)+(mesh?.visible?8:0);
    if(h<8 || h>=20.5 || wx==='snow' || wx==='rain' || wx==='storm' || d2>range*range)return hide();
    if(!mesh?.visible){
      // Don't close the footprint around a player standing here at opening.
      if(abs(c*dx+s*dz)<2.99 && abs(c*dz-s*dx)<1.75)return;
      if(!mesh){
        mesh=decodeKiosk(T,bytes);
        mesh.name='KP Wonsan seafood';
        mesh.geometry.boundingSphere.center.set(0,1320,0);
        mesh.geometry.boundingSphere.radius=3200;
        mesh.position.set(x,y,z);
        mesh.rotation.y=-angle;
        scene.add(mesh);
      }
      collider?.addExtra(bounds);
      mesh.visible=true;
    }
    mesh.geometry.setDrawRange(0,d2>27*27?mesh.userData.shell:Infinity);
    serveCatch(mesh,seconds,reduced?.matches);
  }
  return {update,dispose(){
    if(!mesh)return;
    hide();
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh=null;
  }};
}
