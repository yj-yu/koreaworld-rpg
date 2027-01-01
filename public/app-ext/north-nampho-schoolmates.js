import {person} from './north-pukan-coats.js';
import {pupil} from './north-pukan-pupils.js';
import {seams} from './north-pukan-skirt.js';
import {skinned} from './north-pedestrian.js';
import {workshop} from './north-display-kit.js';
import {bindActors} from './north-rigid-skin.js';

const kits=[
  {tones:[0xf7f5ec,0xd5d9dc,0x222f48,0xe9e4d7],
    ribbon:0xd5b585,stocking:0xbd865f,sock:0xf4f0de,flowers:false,
    bag:[0x263b59,0x446286,0xb5b8c2]},
  {tones:[0xe9f0ef,0xc4d2d5,0x263755,0xecf1f2],
    ribbon:0xc9deef,stocking:0xd4a27b,sock:0xf1ecdf,flowers:true,
    bag:[0x287079,0x43a39e,0xace8dc]}
];

// One straight walk between the posts and the porch, with independent
// planted feet around two half circles. Keep a whole stride count per lap.
const run=15.2,radius=.716,turn=radius*Math.PI;
const bend=Math.atan(.111),c=Math.cos(bend),s=Math.sin(bend);
const lane={length:2*(run+turn),strides:[44,48],route};
export function route(p,d,offset){
  let t=d-lane.length*Math.floor(d/lane.length);
  const h=run+turn,back=t>=h?-1:1,r=radius+offset;
  if(back<0)t-=h;
  const a=Math.max(0,t-run)/radius;
  const cos=back*Math.cos(a),sin=back*Math.sin(a);
  const x=back*(Math.min(t,run)-run/2)+r*sin,z=-r*cos;
  // The pavement turns away from the building and stands 23 cm
  // above the dirt. Follow its inside edge, including during turns.
  p.c=c*cos-s*sin;p.s=s*cos+c*sin;
  p.x=c*x-s*z-1.72;
  p.z=s*x+c*z+.044;
}

export function* schoolmates(T,site,crown){
  const k=workshop(T),groups=[],walkers=[];
  for(const i of [0,1]){
    const parent=new T.Object3D(),keys=[];
    const part=key=>{
      groups.push([i+'/'+key,[0,0,0],k.count,parent]);
      keys.push(key);
    };
    yield* person(k,part,1,kits[i]);
    walkers.push({parent,keys});
    yield;
  }
  const {mesh,root,joints}=skinned(T,k,groups,null,'KP Nampho schoolmates',
    new T.Vector3(0,.84,0),10);
  function dispose(){
    mesh.removeFromParent();
    mesh.skeleton.dispose();mesh.geometry.dispose();mesh.material.dispose();
  }
  let complete=false;
  try{
    seams(mesh,groups,0);seams(mesh,groups,1);
    yield* bindActors(T,mesh,0);
    const track={crown};
    const steps=walkers.map(({parent,keys},i)=>{
      const j=Object.fromEntries(keys.map(key=>[key,joints[i+'/'+key]]));
      return pupil(T,j,parent,track,i,lane);
    });
    mesh.position.set(site.x,site.y,site.z);
    mesh.rotation.y=-site.angle*Math.PI/180;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;
    function pose(d,frozen){
      steps[0](d,frozen);
      steps[1](d+.09+.115*Math.sin(4*Math.PI*d/lane.length),frozen);
      root.updateMatrixWorld(true);
    }
    pose(6,1);
    complete=true;
    return {mesh,dispose,pose,lap:lane.length};
  }finally{
    if(!complete)dispose();
  }
}
