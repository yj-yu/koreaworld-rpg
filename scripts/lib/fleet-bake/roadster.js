// Rocket demonstration car: the active rear wing and ground-effect air system
// are separate assemblies from the ten cold-gas outlets that propel the car.
import * as THREE from 'three';
const rigs=new WeakMap();
function addNozzles(root,{shape,tri,quad,beam,box,part},{W,L}){
  const body=shape();
  // Six perimeter outlets unfold between the axles. Four rear ports fire independently for acceleration.
  const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.60,depthWrite:false});
  function nozzle(rear=false){
    const shell=shape(),jet=shape(),sides=8;
    const vertex=(radius,y,k)=>[radius*Math.cos(k*2*Math.PI/sides),y,radius*Math.sin(k*2*Math.PI/sides)];
    const sections=[[.062,0],[.067,-.070],[.087,-.104],[.112,-.233],[.125,-.245],[.122,-.275],[.094,-.274],[.053,-.125]];
    for(let k=0;k<sides;k++){
      for(let band=1;band<sections.length;band++){
        const [a,ay]=sections[band-1],[b,by]=sections[band];
        const metal=[0,0x545c60,0x939c9e,0x54585a,rear?0xb69b72:0xb7babe,rear?0x896e4b:0x737a7d,rear?0xb69b72:0xa0a9aa,0x262e35][band];
        quad(shell,metal,vertex(a,ay,k),vertex(b,by,k),vertex(b,by,k+1),vertex(a,ay,k+1));
      }
      tri(shell,0x1b2226,vertex(.053,-.125,k),[0,-.13,0],vertex(.053,-.125,k+1));
      // Cold, expanding air leaves a pale plume with a denser core at the mouth.
      tri(jet,k%2?0xc3d5db:0xdae7e9,vertex(.089,0,k),vertex(.089,0,k+1),vertex(.14,-.46,k));
      tri(jet,0xe4eef1,vertex(.14,-.46,k),vertex(.14,-.46,k+1),vertex(.089,0,k+1));
      tri(jet,0xbac9cc,vertex(.14,-.46,k),vertex(.14,-.46,k+1),[0,-.83,0]);
      tri(jet,0xf4f7f5,vertex(.095,-.01,k),vertex(.095,-.01,k+1),[0,-.24,0]);
    }
    const spare=new THREE.Group(),bell=part(spare,"bell",shell),flame=part(spare,"jet",jet);
    flame.material=material;flame.castShadow=false;flame.receiveShadow=false;
    flame.position.y=-.274;flame.removeFromParent();bell.add(flame);return bell;
  }
  const bell=nozzle(),lift=new THREE.Group();lift.name="thrusters";root.add(lift);lift.visible=false;
  for(const side of [-1,1])for(const z of [-.43,-.01,.41]){
    const x=W*.79*side,at=z*L;
    box(body,0x14191d,x,.143,at,.32,.046,.31);
    beam(body,0x747b7e,[x-.11,.162,at],[x+.11,.162,at],.044);
    const pod=bell.clone();pod.position.set(x,.235,at);pod.userData.side=side;
    pod.rotation.z=-side*1.47;lift.add(pod);
  }
  const rearBell=nozzle(true),boosters=new THREE.Group();boosters.name="boost-nozzles";root.add(boosters);
  for(const side of [-1,1])for(const offset of [.135,.405]){
    const port=rearBell.clone();port.scale.setScalar(.77);port.rotation.x=Math.PI/2;
    port.position.set(W*offset*side,.425,-L+.12);boosters.add(port);
    port.getObjectByName("jet").visible=false;
  }
  part(root,"thruster-mounts",body);
}
function addLiftFans(root,{shape,tri,quad,beam,part},{onSkin,W,L}){
  const wing=shape(),stands=shape(),duct=shape(),seal=shape(),rotor=shape();
  const underside=0x272b2d,shell=0xe3e5e3,lip=0x9fa6a7;
  const y=onSkin(-.95,0,.023)[1],z=-.925*L;
  // Narrow black underside, long painted leading edge, tapered drooping end plates.
  const sections=[[-.94,-.086,.095,.005],[-.79,-.125,.142,.010],[0,-.131,.154,.018],
                  [.79,-.125,.142,.010],[.94,-.086,.095,.005]];
  function profile([f,back,front,rise]){
    const x=f*W;
    return [[x,rise+.021,front],[x,rise+.024,-.027],[x,rise+.008,back],[x,rise-.008,back],[x,rise-.010,front-.017]];
  }
  for(let i=1;i<sections.length;i++){
    const a=profile(sections[i-1]),b=profile(sections[i]);
    for(let k=0;k<5;k++)quad(wing,[shell,shell,lip,underside,lip][k],a[k],b[k],b[(k+1)%5],a[(k+1)%5]);
  }
  for(const side of [-1,1]){
    const x=side*W*.94,tip=side*W*1.015;
    const p=[[x,.026,.103],[x,.013,-.098],[tip,-.135,-.168],[tip,-.162,.045]];
    quad(wing,shell,...p);
    const q=p.map(a=>[a[0]-side*.013,a[1],a[2]]);
    quad(wing,underside,...q);
    for(let i=0;i<4;i++)quad(wing,lip,p[i],q[i],q[(i+1)%4],p[(i+1)%4]);
    // A pair of inclined links per side remains attached to both pivots at full extension.
    beam(stands,0x303638,[side*.43,-.010,.14],[side*.43,.275,-.031],.028);
    beam(stands,0x53595b,[side*.43,-.010,-.104],[side*.43,.278,.040],.025);
  }
  const blade=part(root,"rocket-wing",wing);blade.position.set(0,y,z);
  const links=part(root,"rocket-wing-links",stands);links.position.set(0,y-.01,z);links.visible=false;

  // Four separate exhaust cells below the four round boost outlets, as seen in the rear view.
  const rear=-L-.021,spacing=.285*W,cy=.256,r=.091;
  const corners=[[-.60,.165],[-.58,.357],[.58,.357],[.60,.165],[.55,.141],[-.55,.141]];
  const aperture=corners.map(([x,h])=>[W*x,h,rear]);
  for(let i=1;i<aperture.length-1;i++)tri(duct,0x15191a,aperture[0],aperture[i],aperture[i+1]);
  for(let j=0;j<4;j++){
    const cx=(j-1.5)*spacing,phase=Math.PI*2/12;
    const ring=(i,rad,depth)=>[cx+Math.sin(i*phase)*rad,cy+Math.cos(i*phase)*rad,rear-depth];
    for(let i=0;i<12;i++)quad(duct,0x343a3c,ring(i,r+.009,.003),ring(i+1,r+.009,.003),ring(i+1,r,.004),ring(i,r,.004));
    if(j>0)beam(duct,0x434748,[cx-spacing/2,.158,rear-.008],[cx-spacing/2,.342,rear-.008],.013);
  }
  part(root,"rocket-ground-duct",duct);
  const radial=(radius,a,depth)=>[Math.sin(a)*radius,Math.cos(a)*radius,depth];
  for(let k=0;k<7;k++){
    const a=k*2*Math.PI/7;
    quad(rotor,0x454c4e,radial(.017,a,0),radial(.085,a+.09,.001),radial(.080,a+.53,.002),radial(.024,a+.33,.001));
    tri(rotor,0x6c7474,[0,0,-.004],radial(.022,a,0),radial(.022,a+2*Math.PI/7,0));
  }
  const fans=new THREE.Group();fans.name="rocket-ground-fans";root.add(fans);
  const fan=part(fans,"impeller",rotor);
  for(let j=0;j<4;j++){
    const item=j===0?fan:fan.clone();item.position.set((j-1.5)*spacing,cy,rear-.008);
    if(j)fans.add(item);
  }
  // A deployable perimeter seal contains the low-pressure underfloor plenum.
  for(const side of [-1,1]){
    const line=[[-.89,.53],[-.62,.62],[-.43,.73],[.39,.73],[.62,.58],[.82,.55]];
    for(let i=1;i<line.length;i++){
      const [az,ax]=line[i-1],[bz,bx]=line[i];
      quad(seal,underside,[side*ax*W,0,az*L],[side*bx*W,0,bz*L],[side*(bx-.014)*W,-.102,bz*L],[side*(ax-.014)*W,-.102,az*L]);
    }
  }
  const skirt=part(root,"rocket-ground-seal",seal);skirt.position.y=.144;skirt.visible=false;
}
function fans(root,liftPower,dt=1/60){
  let rig=rigs.get(root);
  if(!rig){
    const wing=root.getObjectByName("rocket-wing");if(!wing)return;
    rig={wing,links:root.getObjectByName("rocket-wing-links"),rotors:root.getObjectByName("rocket-ground-fans"),
      seal:root.getObjectByName("rocket-ground-seal"),y:wing.position.y,z:wing.position.z,t:0,angle:0};
    rigs.set(root,rig);
  }
  const change=Math.max(0,Math.min(dt,.10)),target=liftPower>0?1:0;
  if(!target&&!rig.t)return;
  rig.t+=Math.sign(target-rig.t)*Math.min(Math.abs(target-rig.t),change*2.75);
  const f=rig.t*rig.t*(3-2*rig.t);
  rig.wing.position.y=rig.y+.27*f;rig.wing.position.z=rig.z-.034*f;rig.wing.rotation.x=-.085*f;
  rig.links.visible=rig.seal.visible=f>.012;
  rig.links.scale.y=Math.max(.015,f);rig.seal.scale.y=f;
  rig.angle=(rig.angle+change*36*f)%(Math.PI*2);
  rig.rotors.children.forEach((item,i)=>{item.rotation.z=(i%2?1:-1)*rig.angle;});
}
export { addNozzles, addLiftFans, fans };
export default { addNozzles, addLiftFans, fans };
