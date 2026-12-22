// One female water deer on the graded verge of the fictional central
// exhibit. All dimensions are in metres. Local +X points to the muzzle.
import { FUR, dress } from './tiers.js';
export const verge={x:-1.68,z:22.43,yaw:Math.PI-.021};
const {sin,cos,PI,atan2,sqrt,hypot,min,max}=Math;
const sides=[-1,1],tau=PI*2;
const amber=0xbb8151,clay=0x996542,russet=0x965e34,umber=0x694935;
const neck=0xc4915b,straw=0xd5ae7e,light=0xe1c69b,bib=0xf6e8d1;
const smoke=0x5b4b42,ink=0x201b20;
const stride=.394,cycles=9;
const clamp=t=>max(0,min(1,t));
function ease(a,b,x){
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}

// A short, streaked coat. Vary the angle of the guard hairs along the
// back. The coordinates are bound to the fur before the skeleton moves.
function pelt(T) {
  const size=96,pixels=new Uint8Array(size*size*4);
  let state=461873;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  pixels.fill(255);
  for(let i=0;i<3200;i++){
    const x=random()*size,y=random()*size,tilt=.08+.36*random();
    const n=1+5*random(),dark=random()**2;
    for(let j=0;j<n;j++){
      const k=((Math.floor(y+j)%size)*size+Math.floor(x+tilt*j)%size)*4;
      const shade=dark*(1-j/n);
      pixels[k]=251-133*shade;
      pixels[k+1]=251-142*shade;
      pixels[k+2]=251-127*shade;
    }
  }
  const map=new T.DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Pivot the cannon above each hoof. The upper two segments solve for
// the wrist or hock, placing the elbow behind the shoulder and the
// stifle ahead of the hip. The bones keep their lengths through a step.
function joints(front,side,dx,lift,bob){
  const x=front?.185:-.198,y=(front?.431:.436)+bob;
  const ankle=.045+lift;
  const foot=(front?.195:-.21)+side*(front?.024:-.044)+dx;
  const angle=(front?-.116:.355)+2.48*(foot-x);
  const r=front?.125:.157;
  const u=foot-sin(angle)*r,v=ankle+cos(angle)*r;
  const i=u-x,j=v-y,d=hypot(i,j);
  const b=front?.141:.155,c=front?.162:.177;
  const mid=(b*b-c*c+d*d)/(2*d);
  const offset=(front?-1:1)*sqrt(max(0,b*b-mid*mid));
  return [[x,y],[x+(mid*i-offset*j)/d,y+(mid*j+offset*i)/d],[u,v],[foot,ankle]];
}

// Four staggered footfalls. During stance the world X of a hoof is
// constant even across a slow frame. Ease in from a resting stance and
// finish with all four feet on the ground.
function stepAt(t,delay) {
  const count=Math.floor(t-delay),phase=t-delay-count;
  const step=x=>min(cycles,max(0,x+delay+.695));
  const from=step(count-1),to=step(count);
  const swing=ease(0,.39,phase);
  const advance=from+(to-from)*swing;
  const high=sin(PI*clamp(phase/.39))**2;
  const walk=min(cycles,max(0,t));
  return [(advance-walk)*stride,.076*high*(to-from)];
}

export function waterDeer(T) {
  const nodes=[],pos=[],rgb=[],pairs=[],uv=[],ids=[],weight=[];
  const tint=new T.Color();
  function joint(x,y,z,parent) {
    const n=new T.Object3D();
    n.position.set(x,y,z);
    if(parent){
      n.position.sub(parent.anchor);
      parent.add(n);
    }
    n.anchor=new T.Vector3(x,y,z);
    n.slot=nodes.length;nodes.push(n);
    return n;
  }
  const root=joint(0,0,0),body=joint(0,0,0,root);
  const throat=joint(.18,.431,0,body),head=joint(.391,.648,0,throat);
  const eyes=joint(.451,.647,0,head),jaw=joint(.435,.589,0,head);
  const tail=joint(-.301,.47,0,body),ears=[],legs=[];
  function point(x,y,z,color,bone,blend=0,other=body) {
    pos.push(x,y,z);
    tint.setHex(color);
    rgb.push(tint.r,tint.g,tint.b);
    uv.push((x+.47*z)*4.74,(y-.29*x)*3.6);
    ids.push(bone.slot,other.slot,0,0);
    weight.push(1-blend,blend,0,0);
  }
  function rings(n,rows,add) {
    let prev;
    for(const row of rows){
      const first=pos.length/3;
      for(let k=0;k<n;k++){
        const a=tau*k/n;
        add(row,cos(a),sin(a),k);
        if(prev==null)continue;
        const j=(k+1)%n;
        pairs.push(prev+k,prev+j,first+j,prev+k,first+j,first+k);
      }
      if(prev==null)for(let k=2;k<n;k++)pairs.push(first,first+k,first+k-1);
      prev=first;
    }
    for(let k=2;k<n;k++)pairs.push(prev,prev+k-1,prev+k);
  }
  // Each row goes from the upper ridge down the sides to the belly.
  function lengthwise(bone,rows,n=12) {
    rings(n,rows,([x,y,h,d,top,side,belly],a,b)=>
      point(x,y+a*h,b*d,a>.64?top:a<-.57?belly:side,bone));
  }
  function oval(bone,x,y,z,r,h,d,col,n=7) {
    rings(n,[-.96,-.66,0,.66,.96],(q,a,b)=>{
      const f=sqrt(1-q*q);
      point(x+r*q,y+h*a*f,z+d*b*f,col,bone);
    });
  }
  // Rounded rump notably higher than the shoulder, pale abdomen and
  // darker saddle. Water deer have no antlers and a very short tail.
  lengthwise(body,[
    [-.322,.422,.048,.042,clay,clay,straw],
    [-.296,.402,.1,.091,clay,amber,straw],
    [-.229,.402,.139,.128,russet,amber,straw],
    [-.16,.395,.14,.129,clay,amber,light],
    [-.061,.38,.135,.122,clay,amber,bib],
    [.039,.364,.138,.12,clay,neck,light],
    [.115,.368,.132,.111,clay,amber,straw],
    [.19,.378,.121,.098,clay,amber,straw],
    [.248,.387,.092,.086,amber,neck,straw],
    [.27,.403,.059,.054,amber,neck,straw]
  ],16);
  lengthwise(tail,[
    [-.365,.424,.008,.01,clay,light,bib],[-.35,.44,.023,.018,clay,straw,bib],
    [-.326,.454,.03,.026,clay,amber,bib],[-.298,.463,.019,.019,clay,clay,light]
  ],8);
  // Overlapping shoulder and neck rings let the base of the neck flex
  // without pulling the brisket away from the planted forelegs.
  rings(13,[
    [.155,.386,.103,.084,.95],[.191,.432,.111,.095,.48],
    [.228,.475,.105,.084,.09],[.277,.528,.091,.072,0],
    [.325,.58,.077,.063,0],[.359,.629,.064,.06,.0],
    [.387,.656,.045,.042,.0]
  ],([x,y,r,d,w],a,b)=>point(x-.729*a*r,y+.685*a*r,b*d,
    a>.58?clay:a<-.73?(x>.31?bib:straw):neck,throat,w));
  lengthwise(head,[
    [.32,.65,.031,.04,clay,clay,straw],
    [.35,.652,.066,.067,clay,amber,neck],
    [.399,.646,.079,.081,clay,amber,straw],
    [.444,.638,.068,.067,clay,amber,light],
    [.48,.619,.049,.05,clay,straw,bib],
    [.505,.597,.038,.042,clay,straw,bib],
    [.533,.571,.028,.037,smoke,light,bib],
    [.547,.557,.018,.026,smoke,smoke,smoke]
  ],14);
  lengthwise(jaw,[
    [.424,.582,.021,.038,clay,light,bib],[.464,.566,.022,.041,smoke,straw,bib],
    [.507,.545,.016,.034,smoke,bib,bib],[.531,.538,.012,.027,ink,light,bib]
  ],10);
  oval(head,.544,.554,0,.019,.015,.034,0x332d2c,10);
  for(const s of sides) {
    oval(head,.555,.558,.021*s,.009,.006,.008,ink);
    oval(head,.444,.649,.062*s,.023,.016,.008,light);
    oval(eyes,.449,.647,.065*s,.017,.013,.007,umber,9);
    oval(eyes,.452,.647,.068*s,.013,.01,.0063,0x231a1a,10);
    oval(eyes,.457,.651,.0736*s,.0028,.0026,.0023,0xfdfaf7,5);
    oval(head,.473,.634,.054*s,.006,.003,.002,umber);
    // Broad cupped ears. Recess the dark inner surface behind a cream rim.
    const ear=joint(.362,.692,s*.051,head);
    ears.push(ear);
    rings(12,[[0,.019,.016,clay],[.24,.035,.024,neck],
      [.54,.048,.025,straw],[.77,.043,.022,light],
      [.93,.028,.017,light],[1,.01,.01,light]],
      ([t,r,w,c],a,b,k)=>{
        const dx=w*b-(b>.45?.018*b*sin(PI*t):0);
        const inner=b>.44&&t>.13&&t<.9;
        point(.362-.016*t+dx,.689+.114*t-s*a*r*.59,
          s*(.051+.074*t)+a*r*.81,inner?(k===3?umber:0x936651):c,ear);
      });
  }
  // One continuous surface from the pastern to the shoulder on each
  // side. Shared vertices at the bends keep the outline closed.
  for(const front of [true,false])for(const side of sides) {
    const z=(front?.063:.072)*side;
    const rest=joints(front,side,0,0,0);
    const jointsAtRest=rest.map(([x,y])=>joint(x,y,z,root));
    const delay=(front?-.375:-.125)+(side>0?.5:0);
    const angles=rest.slice(0,3).map(([x,y],j)=>atan2(rest[j+1][1]-y,rest[j+1][0]-x));
    const [upper,,,hoof]=jointsAtRest;
    const [X,Y]=rest[3];
    const rows=[];
    function section(j,t,w,d,color,blend=0){
      const a=rest[j],b=rest[j+1];
      rows.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),w,d,color,
        jointsAtRest[j],blend,jointsAtRest[j+1]]);
    }
    section(2,1,.018,.017,smoke,.56);
    section(2,.79,.013,.013,straw);
    section(2,.3,.014,.013,clay);
    section(2,0,.019,.017,umber);
    section(1,.82,.018,.015,clay,.25);
    section(1,.58,front?.02:.031,front?.017:.025,clay);
    section(1,.28,front?.032:.052,front?.023:.044,front?neck:clay);
    section(1,0,front?.04:.078,front?.031:.054,amber);
    section(0,.72,front?.055:.095,front?.04:.06,amber,.43);
    section(0,.26,front?.07:.111,front?.05:.062,amber);
    rows.push([rest[0][0],rest[0][1]+.018,front?.066:.097,front?.043:.055,amber,upper,.64,body]);
    rows.push([rest[0][0],rest[0][1]+.061,.044,.035,clay,body,0,body]);
    rings(9,rows,([x,y,w,d,col,b,f,q],a,b1)=>
      point(x+b1*w,y,z+a*d,side*a<-.45?straw:col,b,f,q));
    // Split tapered hooves with a dark hairline gap at the toe.
    for(const s of sides){
      rings(7,[[.012,0,.027,.009,ink],[.013,.014,.029,.011,smoke],
        [.002,.031,.021,.011,umber],[0,.052,.013,.008,clay]],
        ([x,y,w,d,col],a,b)=>point(X+x+b*w,y,z+.011*s+a*d,col,hoof));
    }
    legs.push((t,bob)=>{
      const [dx,lift]=stepAt(t,delay);
      const pose=joints(front,side,dx,lift,bob);
      for(let i=0;i<4;i++){
        const n=jointsAtRest[i],[x,y]=pose[i];
        n.position.set(x,y,z);
        n.rotation.z=i<3?atan2(pose[i+1][1]-y,pose[i+1][0]-x)-angles[i]:-4*lift;
      }
    });
  }

  // Keep two tufts rooted in place in the same draw as the animal. The
  // muzzle reaches the blades at both ends of the short strip of grass.
  const ground=joint(0,0,0,root);
  for(const off of [0,cycles*stride])for(let i=0;i<61;i++){
    const a=i*2.39996,x=off+.47+.038*sqrt(i)*cos(a),z=.022*sqrt(i)*sin(a);
    const y=.057+.054*cos(i*3.088)**2;
    const col=i%3===0?0xaeba58:0x809746;
    const v=pos.length/3;
    for(const s of sides)point(x+s*.012*sin(a),-.007,z+s*.012*cos(a),0x506631,ground);
    point(x+.055*cos(a),y,z-.055*sin(a),col,ground);
    pairs.push(v,v+1,v+2);
  }

  const g=new T.BufferGeometry();
  g.setIndex(pairs);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(ids),4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
  g.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:pelt(T)});
  const mesh=new T.SkinnedMesh(g,mat);
  root.updateMatrixWorld(true);
  mesh.bindMode='detached';
  mesh.bind(new T.Skeleton(nodes));
  mesh.name='DMZ water deer';
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.42,0),cycles*stride+1);
  mesh.castShadow=mesh.receiveShadow=true;

  // Head and jaw counter-rotate as the neck lowers. The ear tips react
  // independently before the gaze leaves the grass.
  function pose(time,t,dip,turn,attentive) {
    const moving=t>0&&t<cycles;
    const bob=moving?.005*sin(t*tau*2):.0017*sin(time*2.6);
    const chew=dip*.5*(1+sin(time*14));
    body.position.y=bob;
    throat.rotation.set(0,.48*turn,-1.76*dip+(moving?.08*sin(t*tau):0),'YZX');
    head.rotation.set(0,.6*turn,1.37*dip+.015*chew+(1-dip)*(.035*sin(time*2)+.087*attentive),'ZYX');
    jaw.rotation.z=-.063*chew;
    eyes.scale.y=1-.93*Math.pow(max(0,cos(1.66*time+1.12)),145);
    for(let i=0;i<2;i++){
      const ear=ears[i],s=sides[i];
      const flick=Math.pow(max(0,sin(1.75*time-1.15*i)),34);
      ear.rotation.x=s*(.08+.31*flick-.26*attentive);
      ear.rotation.y=-.37*s+.47*turn+s*(.5*flick+.51*attentive);
      ear.rotation.z=.14*dip;
    }
    tail.rotation.z=.29*Math.pow(max(0,sin(2.14*time)),10);
    for(const step of legs)step(t,bob);
    const run=min(cycles,max(0,t))*stride;
    ground.position.x=-run;
    root.updateMatrixWorld(true);
    return run;
  }
  function dispose(){
    mesh.removeFromParent();
    mesh.skeleton.dispose();
    mesh.geometry.dispose();
    mat.map.dispose();
    mat.dispose();
  }
  return {mesh,pose,dispose};
}

export function meadowVisitor(env,site) {
  const {scene,THREE:T}=env;
  const a=site.angle*PI/180,heading=a+verge.yaw;
  const x=site.x+cos(a)*verge.x-sin(a)*verge.z;
  const z=site.z+sin(a)*verge.x+cos(a)*verge.z;
  const c=cos(heading),s=sin(heading);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let animal,house,first,stamp,leave,walk=0,y;
  let watch=false,attention=0,bearing=0,turn=0;
  function move(now){
    const dt=stamp==null?0:max(0,now-stamp);
    if(motion?.matches && stamp!=null){
      // Preserve the pose and position if motion is reduced mid-stride.
      first+=dt;
      if(leave!=null)leave+=dt;
      stamp=now;
      animal.mesh.position.y=y;
      return;
    }
    stamp=now;
    const time=now-first;
    // The bearing wraps behind the animal. Limit angular speed and
    // relax the neck gradually when the visitor steps back.
    turn+=max(-4.6*dt,min(4.6*dt,bearing-turn));
    attention=clamp(attention+dt*(watch?1/.47:-1/.92));
    const alert=ease(0,1,attention);
    const t=leave==null?-.7:min(cycles+.7,max(-.7,(now-leave-.79)*1.73-.7));
    const moving=ease(-.4,.3,t)*(1-ease(cycles-.3,cycles+.4,t));
    const low=motion?.matches?0:ease(-.42,.65,sin(.972*time-.8));
    const dip=(.968+.029*sin(time*9.8))*low*(1-alert)*(1-moving);
    const look=((1-alert)*.29*sin(1.31*time)+alert*turn)*(1-dip)*(1-moving);
    walk=animal.pose(time,t,dip,look,max(alert,moving));
    animal.mesh.position.set(x+walk*c,y,z+walk*s);
  }
  function dispose(){
    animal?.dispose();
    animal=house=first=stamp=leave=undefined;
    watch=false;
    walk=turn=attention=bearing=0;
  }
  function update(pos,now=performance.now()/1000) {
    const game=globalThis.__game,tod=game?.env?.pinnedTod;
    const hour=tod==='night'?22:tod==='sunset'?18.25:tod==='morning'?8:tod==='noon'?12:game?.clockH?.()??12;
    const dx=pos.x-x-walk*c,dz=pos.z-z-walk*s;
    const d=hypot(dx,dz);
    if(d>76 || hour<5 || hour>=19.5 || game?.weather?.mode==='storm' ||
        !env.terrain(x,z) || env.coverAt(x,z)===3) {
      if(animal)dispose();
      return;
    }
    if(!house?.parent)house=scene.getObjectByName(site.name);
    if(!house?.visible || !house.parent?.visible){
      if(animal)dispose();
      return;
    }
    y=env.heightAt(x,z);
    if(!Number.isFinite(y)){
      if(animal)dispose();
      return;
    }
    if(!animal) {
      first=now;
      animal=waterDeer(T);
      animal.mesh.rotation.y=-heading;
      animal.mesh.onBeforeRender=()=>move(performance.now()/1000);
      scene.add(animal.mesh);
    }
    dress(T,animal.mesh,d,FUR.deer);
    move(now);
    if(!motion?.matches){
      if(d<7)watch=true;
      if(d>8.8)watch=false;
      if(d<3.8)leave??=now;
      bearing=max(-1.29,min(1.29,atan2(dx*s-dz*c,dx*c+dz*s)));
    }
  }
  return {update,dispose};
}
