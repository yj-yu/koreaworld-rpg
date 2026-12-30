// Rigid clothing, steel and leather share an indexed, skinned draw.
// Keep bones local even in the far corners of a world tile.
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const {sin,cos,floor,min,max,sqrt,PI,abs}=Math;
const tau=2*PI,sides=[-1,1];

export function skinned(T,kit,groups,map,name,centre,radius){
  const g=kit.finish(),ids=new Uint8Array(kit.count*4),w=new Uint8Array(ids.length);
  const joints={},root=new T.Object3D();
  const bones=groups.map(([id,point,first,parent],i)=>{
    const next=groups[i+1]?.[2]??kit.count;
    for(let j=first;j<next;j++){
      ids[4*j]=i;w[4*j]=255;
    }
    const joint=new T.Object3D();
    joint.name=id;
    joint.position.fromArray(point);
    joints[id]=joint;
    if(parent&&!parent.parent)root.add(parent);
    (parent??root).add(joint);
    return joint;
  });
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));
  const mat=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,alphaHash:true});
  const mesh=new T.SkinnedMesh(g,mat);
  root.updateMatrixWorld(true);
  mesh.bindMode='detached';
  mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(centre,radius);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  return {mesh,joints,root};
}

export function reach(T){
  const down=new T.Vector3(0,-1,0),dir=new T.Vector3(),bend=new T.Vector3();
  return function limb(a,b,to,l,r,x,y,z){
    dir.subVectors(to,a.position);
    const d=dir.length(),along=.5*(d+(l*l-r*r)/d);
    dir.multiplyScalar(1/d);
    bend.set(x,y,z);
    bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    b.position.copy(a.position).addScaledVector(dir,along)
      .addScaledVector(bend,sqrt(max(0,l*l-along*along)));
    dir.subVectors(b.position,a.position).normalize();
    a.quaternion.setFromUnitVectors(down,dir);
    dir.subVectors(to,b.position).normalize();
    b.quaternion.setFromUnitVectors(down,dir);
  };
}

// Keep the load, tyres and feet grounded on machines without a
// shadow map. One transparent mesh follows the slope of the slabs.
export function contacts(T,mesh,slots,name){
  const count=12,n=slots*(count+1),idx=[],circle=[];
  for(let i=0;i<count;i++)circle.push([cos(tau*i/count),sin(tau*i/count)]);
  for(let i=0;i<slots;i++)for(let j=0;j<count;j++){
    const p=i*(count+1);
    idx.push(p,p+1+(j+1)%count,p+1+j);
  }
  const g=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage);
  const rgb=new T.BufferAttribute(new Uint8Array(4*n).fill(255),4,true).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',xyz);g.setAttribute('color',rgb);g.setIndex(idx);
  const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,color:0x18131b,
    toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const shade=new T.Mesh(g,mat);
  shade.frustumCulled=false;
  shade.name=name;mesh.add(shade);
  let next;
  function patch(h,mid,x,z,w,d,density){
    const ground=h(x,z),y=ground-mid+.008;
    const a=(h(x+w,z)-h(x-w,z))*.5,b=(h(x,z+d)-h(x,z-d))*.5;
    xyz.setXYZ(next,x,y,z);
    rgb.array[4*next+3]=Math.round(density);next++;
    for(const [u,v] of circle){
      xyz.setXYZ(next,x+u*w,y+a*u+b*v,z+v*d);
      rgb.array[4*next+3]=0;next++;
    }
  }
  return {
    begin(opacity){
      shade.visible=opacity>0;
      next=0;
      mat.opacity=opacity;
      return shade.visible;
    },
    patch,
    finish(){
      xyz.needsUpdate=rgb.needsUpdate=true;
    }
  };
}

export function features(kit,x,hair,skin,palm,noseLength=.115){
  const {box,face}=kit;
  const cheeks=[
    [x+.046,1.422,0,.038,.039],[x+.032,1.437,0,.06,.059,palm],
    [x+.013,1.462,0,.079,.073,skin],[x+.011,1.497,0,.09,.083,skin],
    [x+.004,1.537,0,.092,.084,skin],[x-.004,1.569,0,.094,.085,skin],
    [x-.014,1.623,0,.083,.072,skin],[x-.014,1.646,0,.054,.039,hair]
  ];
  rings(kit,cheeks,18);
  // Trace the eye and the mouth around the actual cheek rings.
  function at(h,z,offset=.0012){
    let j=1;
    while(cheeks[j][1]<h)j++;
    function depth([p,,v,r,d]){
      const step=tau/18,t=Math.asin(min(.99,abs(z-v)/d));
      const a=floor(t/step)*step;
      const f=(abs(z-v)/d-sin(a))/(sin(a+step)-sin(a));
      return p+r*(cos(a)*(1-f)+cos(a+step)*f);
    }
    const l=cheeks[j-1],r=cheeks[j],f=(h-l[1])/(r[1]-l[1]);
    return [depth(l)*(1-f)+depth(r)*f+offset,h,z];
  }
  const nose=[x+noseLength,1.488,0],tip=[x+.098,1.48,0];
  for(const s of sides){
    const side=[x+.098,1.487,.016*s];
    face([x+.097,1.526,0],side,nose,null,s>0?skin:palm);
    face(side,nose,tip,null,0xb97856);
    const l=at(1.511,s*.019),r=at(1.513,s*.047);
    const u=at(1.516,s*.033),p=at(1.506,s*.034);
    face(l,u,p,null,0xe3cfb7);
    face(p,u,r,null,0xe3cfb7);
    rod(kit,l,u,.0016,0x4b322d);rod(kit,u,r,.0016,0x513431);
    rings(kit,[at(1.506,s*.033,.0029).concat(.002,.004),
      at(1.513,s*.033,.0032).concat(.0028,.005,0x402c2a),
      at(1.516,s*.033,.0027).concat(.0022,.003,hair)],8);
    box(...at(1.513,s*.032,.006),.0016,.0021,.0018,0xe2d4c7);
    const high=at(1.532,s*.037);
    rod(kit,at(1.529,s*.017),high,.0033,0x523934);
    rod(kit,high,at(1.53,s*.053),.0026,0x563934);
    rings(kit,[[x-.014,1.459,.074*s,.01,.008],[x-.009,1.479,.082*s,.015,.009,palm],
      [x-.016,1.513,.079*s,.022,.014,skin],[x-.019,1.527,.077*s,.014,.008,palm]],7);
    const mouth=at(1.46,.022*s),lip=at(1.457,.011*s,.0021);
    rod(kit,at(1.457,0),lip,.0021,0x943e36);
    rod(kit,lip,mouth,.0016,0xa35444);
    face(at(1.455,0),at(1.452,0),lip,null,0xc87764);
  }
}

// A short projecting toe, raised instep and block heel. The two
// contact patches stay under the same shoe throughout a step.
export function heels(kit,[x,,z]){
  const black=0x222329,leather=0x24252b;
  function layer(points,w,col){
    const p=(i,s)=>[x+points[i][0],points[i][1],z+s*points[i][2]*w];
    for(let j=0;j<points.length;j++){
      const k=(j+1)%points.length;
      kit.face(p(j,-1),p(k,-1),p(k,1),p(j,1),col);
    }
    for(const s of sides)for(let j=1;j<points.length-1;j++)
      kit.face(p(0,s),p(j,s),p(j+1,s),null,col);
  }
  layer([[-.059,0,.016],[-.026,0,.018],[-.004,.088,.025],[-.064,.088,.029]],1,black);
  layer([[.073,0,.041],[.161,0,.038],[.19,.018,.027],[.186,.032,.03],[.062,.027,.04]],1,black);
  layer([[-.072,.078,.029],[.067,.022,.042],[.187,.031,.036],[.174,.058,.042],
    [.036,.107,.046],[-.016,.158,.046],[-.065,.136,.034]],1,leather);
  for(const s of sides){
    rod(kit,[x+.061,.034,z+s*.043],[x+.178,.044,z+s*.038],.003,0x55545a);
  }
}

export function pavement({T,scene,sites:[site]},model,animate){
  let run,rig,gone=false;
  function* build(){
    const next=yield* model(T);
    rig=next;
    next.mesh.visible=false;
    run=animate(T,site,next);
    scene.add(next.mesh);
  }
  const job=build();
  const ready=(async()=>{
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  })();
  return {ready,frame(now,pos,light,walk){run?.(now,pos,light,walk);},dispose(){
    if(gone)return;
    gone=true;
    if(!rig){job.return();return;}
    const {mesh}=rig;
    scene.remove(mesh);
    mesh.skeleton.dispose();
    for(const part of [mesh,mesh.children[0]]){
      globalThis.__koopRest?.discard?.(part.geometry);
      part.geometry.dispose();part.material.map?.dispose();part.material.dispose();
    }
    run=rig=null;
  }};
}
