import {stiles,landing} from './north-foreshore-landing.js';
import {pair} from './north-foreshore-pair.js';
import {shoal} from './north-foreshore-tread.js';
import {footprint} from './north-display-kit.js';
import {bank} from './north-foreshore-beach.js';
import {sand,wash} from './north-foreshore-stones.js';

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  function ob(u,v,w,d,h){
    return footprint({x:x+c*u-s*v,z:z+s*u+c*v,angle,y:v<0?sand(v):0},w,-d,d,h);
  }
  const bounds=[...stiles(site,c,s),
    ob(-1.511,-1.303,1.879,.659,.631),ob(.759,-1.312,.448,.297,.783),
    ob(-6.589,.72,1.178,.684,.674),ob(-4.96,1.15,.657,.662,.421),
    ob(3.073,1.129,.756,.58,.456),ob(4.68,2.617,1.011,.709,.479),
    ob(5.886,1.064,1.229,.601,.514),ob(7.664,1.013,1.052,.556,.448),
    ob(12.49,1.55,1.12,.816,.612)
  ];
  const panels=[],mesh=bank(T,panels);
  mesh.position.set(x,0,z);mesh.rotation.y=-r;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  scene.add(mesh);
  collider?.addExtra(bounds);
  let removed=false,active=false,people,stamp;
  const work=[ob(1.271,-3.2,.316,.324,1.06),ob(1.871,1.533,.282,.337,1.35)];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function hide(){
    if(!active)return;
    people.mesh.visible=active=false;
    collider?.removeExtra(work);
    stamp=undefined;
  }
  function frame(now,pos,h){
    if(removed)return;
    const game=globalThis.__game,wx=game?.weather,mode=wx?.mode;
    h=h??game?.clockH?.()??12;
    const d2=(x-pos.x)**2+(z-pos.z)**2;
    const radius=(game?.mobile?.lowSpecActive?38:66)+(active?8:0);
    if(h<6.5||h>=18||mode==='snow'||mode==='rain'||mode==='storm'
      ||wx?.feelsC<6||d2>radius*radius)return hide();
    if(!active){
      if(work.some(b=>pos.x>b.x0-.82&&pos.x<b.x1+.82&&pos.z>b.z0-.82&&pos.z<b.z1+.82))return;
      if(!people){
        people=pair(T);
        mesh.add(people.mesh);
      }
      people.mesh.visible=active=true;
      collider?.addExtra(work);
    }
    const t=reduced?.matches?0:now;
    if(t===stamp)return;
    stamp=t;people.pose(t*.001);
  }
  const dry=shoal(x+52.2,z-4.52);
  const surface={...dry,z1:dry.z1+2,floor(wx,wz){
    const dx=wx-x,dz=wz-z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    return landing(u,v)??wash(panels,u,v)??dry.floor(wx,wz);
  }};
  return {frame,surface,dispose(){
    if(removed)return;
    removed=true;
    hide();people?.dispose();
    collider?.removeExtra(bounds);
    mesh.removeFromParent();mesh.geometry.dispose();
    mesh.material.map.dispose();mesh.material.dispose();
  }};
}
