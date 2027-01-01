import { footprint, workshop } from './north-display-kit.js';
import { blank, parkSheet } from './north-haean-sheet.js';
import { exercise } from './north-haean-wheels.js';
import { soften } from './north-haean-shade.js';
import { notes } from './north-haean-notes.js';
import { swings } from './north-haean-swings.js';
import { bench, clearing, tread } from './north-haean-grass.js';

// Two unnamed mapped attractions, either side of the walk. Assignment
// to the photographed forms is an estimate. Keep the fork clear.
const plots=[
  {x:293343.376,y:2.834,z:-518637.621,angle:173.351,kind:'notes'},
  {x:293302.626,y:2.326,z:-518637.16,angle:-96.649,kind:'swings'}
];

export function createScenery({T,scene,collider,sites:[centre]}){
  const g=workshop(T,256,blank),bounds=[];
  let surface,closed=false;
  for(const site of plots){
    const {x,y,z,angle,kind}=site;
    const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    function put(u,h,v,turn=0){
      g.place(x-centre.x+c*u-s*v,h+y,z-centre.z+s*u+c*v,turn+angle);
    }
    function stop(u,v,r,top,depth){
      const p={x:x+c*u-s*v,z:z+s*u+c*v,y,angle};
      const b=footprint(p,r,-(depth||r),depth||r,Math.max(top,.748));
      if(!depth){
        b.pts=[];
        for(let j=0;j<16;j++){
          const t=j*Math.PI/8;
          b.pts.push(p.x+r*Math.cos(t),p.z+r*Math.sin(t));
        }
      }
      bounds.push(b);
    }
    put(0,0,0);
    clearing(g,kind);
    if(kind==='notes'){
      notes(g,put,stop);
      surface=footprint(site,5.71,-1.485,1.485,.23);
      surface.floor=(wx,wz)=>{
        if(closed)return;
        const dx=wx-x,dz=wz-z;
        const h=tread(kind,dx*c+dz*s,dz*c-dx*s);
        if(h!=null)return h+y;
      };
    }else{
      swings(g,put,stop);
      exercise(g,put,stop);
    }
    bench(g,kind,put,stop);
  }
  const map=parkSheet(T);
  const geo=g.finish();
  soften(geo,centre,plots);
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,vertexColors:true}));
  mesh.name='KP Haean play';
  mesh.position.set(centre.x,0,centre.z);
  mesh.receiveShadow=true;
  collider?.addExtra(bounds);scene.add(mesh);
  return {surface,dispose(){
    if(closed)return;
    closed=true;
    collider?.removeExtra(bounds);
    mesh.removeFromParent();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();map.dispose();mesh.material.dispose();
  }};
}
