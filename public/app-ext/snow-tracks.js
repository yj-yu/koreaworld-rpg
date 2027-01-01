import {winterField} from '../winter/field.js';
// Metres. A single transparent batch of ground-aligned impressions, with
// independent circular histories so traffic cannot evict a walker's last step.
const { hypot, abs, min, max, sin, cos } = Math;
const stepTime = 1/20;
const vertexShader = `
attribute vec4 stamp;
uniform vec3 age;
varying vec2 p;
varying vec3 printInfo;
void main(){
  vec4 w=instanceMatrix*vec4(position,1.);
  float fill=(age.x-stamp.x)/(stamp.z==0.?42.:32.);
  float fade=max(fill,(age.y-stamp.y)/180.);
  float visible=age.z*(1.-smoothstep(.04,1.,fade))*(1.-smoothstep(20.,34.,distance(w.xyz,cameraPosition)));
  printInfo=vec3(stamp.z,visible,stamp.w+uv.y*length(instanceMatrix[1].xz)/.102);
  p=uv*2.-1.;
  gl_Position=visible>.003?projectionMatrix*viewMatrix*w:vec4(2.,2.,2.,1.);
}`;
const fragmentShader = `
varying vec2 p;
varying vec3 printInfo;
float noiseAt(vec2 q){return fract(52.982*fract(dot(floor(q),vec2(.06711,.00584))));}
void main(){
  float side=printInfo.x;
  float rim,groove,lit;
  float grit=noiseAt(p*vec2(24.,62.));
  if(side!=0.){
    // A rounded forefoot, narrow instep and an isolated heel block.
    vec2 q=vec2(p.x*side,p.y);
    q.x+=.10*q.y+.16*exp(-38.*(q.y+.19)*(q.y+.19));
    float toe=length(vec2(q.x/.671,(q.y-.34)/.514))-1.;
    float heel=length(vec2(q.x/.548,max(0.,abs(q.y+.535)-.10)/.21))-1.;
    float waist=length(vec2((q.x+.066)/.435,(q.y+.19)/.344))-1.;
    rim=min(min(toe,heel),waist)+.087*(grit-.5);
    float chevron=abs(fract(8.6*q.y+abs(q.x)*.81)-.5);
    groove=(1.-smoothstep(.08,.21,chevron))*(1.-smoothstep(-.32,-.15,rim));
    groove=max(groove,1.-smoothstep(.012,.049,abs(q.y+.285)));
    lit=.5+.47*q.x+.24*q.y;
  }else{
    // Continuous rolling phase in metres. Rib channels and staggered
    // shoulder blocks follow the wheel instead of restarting at joins.
    float x=abs(p.x),t=printInfo.z;
    rim=(x-.717)*2.+.205*(grit-.5);
    float channel=min(abs(x-.205),abs(x-.48));
    float tread=abs(fract(t-1.14*x+step(0.,p.x)*.38)-.5);
    groove=max(1.-smoothstep(.021,.05,channel),(1.-smoothstep(.064,.17,tread))*smoothstep(.06,.25,x));
    lit=.56+.43*p.x;
  }
  if(rim>.25)discard;
  float edge=smoothstep(-.075,.07,rim);
  float a=(1.-smoothstep(.04,.245,rim))*printInfo.y*(side==0.?.68:1.);
  float depth=.66-.33*groove+.17*(grit-.5)+.175*smoothstep(-.27,-.045,rim);
  vec3 shade=mix(vec3(.13,.166,.205),vec3(.30,.37,.44),groove);
  shade=mix(shade,vec3(.86,.925,.973),edge);
  gl_FragColor=vec4(shade,a*mix(depth,.28+.54*lit,edge));
  #include <colorspace_fragment>
  #include <premultiplied_alpha_fragment>
}`;

export function createSnowTracks(T,scene,game){
  const field=winterField(T,scene,game);
  const low=game.env?.quality==='low';
  const cap=low?768:1792;
  const plane=new T.PlaneGeometry(1,1);
  const stamp=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);
  plane.setAttribute('stamp',stamp);
  const age=new T.Vector3();
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{age:{value:age}},
    transparent:true,blending:T.MultiplyBlending,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  mat.forceSinglePass=true;
  const mesh=new T.InstancedMesh(plane,mat,cap);
  mesh.name='snow-tracks'; mesh.count=0;mesh.frustumCulled=false;
  scene.add(mesh);
  const prev=new WeakMap(),matrix=new T.Matrix4(), road=new Uint8Array(cap);
  const pool=(start,size)=>({start,size,next:0,count:0});
  const feet=pool(0,low?192:448),tyres=pool(feet.size,cap-feet.size);
  const coll=game.streamer.collider;
  const height=(x,z,y)=>game.surfaceAt(x,z,y,.39);
  let frame=0,elapsed=0,placed=false,focus,npcBudget,carBudget;
  let latestFall=0,latestTime=0;
  // Keep pending uploads bounded even if simulation ticks without rendering.
  function dirty(attr,index){
    const n=attr.itemSize,list=attr.updateRanges,tail=list[list.length-1];
    if(tail?.count===attr.array.length)return;
    if(tail && tail.start+tail.count===index*n)tail.count+=n;
    else if(list.length<32)attr.addUpdateRange(index*n,n);
    else {attr.clearUpdateRanges();attr.addUpdateRange(0,attr.array.length);}
  }
  function clear(x,y,z){
    const q=field.at(x,y,z);return q.clean||q.snow<.04;
  }
  function mark(x,y,z,dx,dz,width,len,side,phase){
    if(age.z<=0 || clear(x,y,z))return;
    const h=height(x,z,y);
    if(!(abs(h-y)<.36))return;
    const l=len*.5,r=width*.5;
    const a=height(x-l*dx,z-l*dz,h),b=height(x+l*dx,z+l*dz,h);
    const c=height(x+r*dz,z-r*dx,h),d=height(x-r*dz,z+r*dx,h);
    if(!(abs(a+b-2*h)<.077&&abs(c+d-2*h)<.077&&abs(b-a)<len*.53&&abs(c-d)<width*.53))return;
    const pool=side?feet:tyres;
    const k=pool.start+pool.next;
    pool.next=(pool.next+1)%pool.size;pool.count=min(pool.size,pool.count+1);
    // The plane's local +Y is the direction of travel. Tilt both axes to
    // the sampled surface, skipping discontinuities at kerbs and stairs.
    matrix.set(width*dz,len*dx,0,x,c-d,b-a,1,h+.008,-width*dx,len*dz,0,z,0,0,0,1);
    mesh.setMatrixAt(k,matrix);
    stamp.setXYZW(k,age.x,age.y,side,phase);
    road[k]=coll.kindAt(x,z,true,h)?1:0;
    field.contact(x,h,z,dx,dz,side,len);
    dirty(mesh.instanceMatrix,k);dirty(stamp,k);
    latestFall=age.x;latestTime=age.y;placed=true;
  }
  // Read the planted shoe from the animated ankle and toe. Near citizens
  // share joint rows relative to their group, player bones are scene nodes.
  const ankle=new T.Vector3(),toe=new T.Vector3(),bone=new T.Matrix4();
  let root,rig;
  function soles(a,y,size,body,origin){
    if(body && !body.own)return false;
    if(!body){
      const person=game.getPerson?.();
      if(!person || game.avatar?.standing===false)return false;
      if(root!==person || !rig?.[0]?.parent || !rig[0].parent.parent){
        root=person;
        rig=['FootL','ToeL','FootR','ToeR'].map(name=>root.getObjectByName(name));
      }
      if(!rig.every(Boolean))return false;
    }
    for(let i=0;i<2;i++){
      if(body){
        if(!body.joint(i?'Foot.R':'Foot.L',bone))return false;
        ankle.setFromMatrixPosition(bone).add(origin);
        if(!body.joint(i?'Toe.R':'Toe.L',bone))return false;
        toe.setFromMatrixPosition(bone).add(origin);
      }else{
        rig[i*2].getWorldPosition(ankle);
        rig[i*2+1].getWorldPosition(toe);
      }
      const dx=toe.x-ankle.x,dz=toe.z-ankle.z,len=hypot(dx,dz);
      if(len<.09*size || ankle.y-y>.137*size || toe.y-y>.093*size || abs(ankle.y-y)>.27)continue;
      const x=ankle.x+dx*.42,z=ankle.z+dz*.42;
      const last=a[i];
      if(last && hypot(x-last.x,z-last.z)<.37*size)continue;
      a[i]={x,z};
      mark(x,y,z,dx/len,dz/len,.172*size,.327*size,i?-1:1,0);
    }
    return true;
  }
  function walk(id,x,y,z,size=1,body,origin){
    let a=prev.get(id);
    if(!a){a={};prev.set(id,a);}
    const u=x-a.x,v=z-a.z,dist=hypot(u,v);
    if(a.frame===frame-1 && dist>.002 && dist<max(.72,elapsed*10) && abs(y-a.y)<.4){
      if(soles(a,y,size,body,origin)){
        a.frame=frame;a.x=x;a.y=y;a.z=z;a.travel=0;return;
      }
      // Distant walkers use baked clips with no joint rows. Integrate
      // steps along the distance traversed, even at a lower frame rate.
      const dx=u/dist,dz=v/dist;
      const stride=min(.94,.47+.092*dist/elapsed)*size;
      a.travel=min(stride,a.travel);
      for(let t=stride-a.travel;t<=dist;t+=stride){
        const side=a.side;
        const turn=side*.096;
        mark(a.x+t*dx+side*.094*dz*size,y,a.z+t*dz-side*.094*dx*size,
          dx*cos(turn)+dz*sin(turn),dz*cos(turn)-dx*sin(turn),.172*size,.327*size,side,0);
        a.side=-side;
      }
      a.travel=(a.travel+dist)%stride;
    }else if(a.frame!==frame-1||dist>.3){a.travel=0;a.side=1;a[0]=a[1]=null;}
    a.frame=frame;a.x=x;a.y=y;a.z=z;
  }
  function walker(a,body,origin){
    if(npcBudget<=0||a.ab||a.sit||a.inside||a.tip||a.guestScene||a.kdT>0||!Number.isFinite(a._gy))return;
    if((a.x-focus.x)**2+(a.z-focus.z)**2>22**2||abs(a._gy-focus.y)>5)return;
    npcBudget--;walk(a,a.x,a._gy,a.z,min(1.14,max(.64,a._size||1)),body,origin);
  }
  function car(id,x,y,z,fx,fz,front,back,half,spawn){
    let a=prev.get(id);
    if(!a){a={points:[]};prev.set(id,a);}
    const reset=a.frame!==frame-1||spawn!==a.spawn||hypot(x-a.x,z-a.z)>max(4,elapsed*82)||
      abs(a.y-y)>1||fx*a.fx+fz*a.fz<.64;
    a.frame=frame;a.spawn=spawn;a.x=x;a.z=z;a.y=y;a.fx=fx;a.fz=fz;
    for(let i=0;i<(half?4:2);i++){
      const along=i<(half?2:1)?front:back, across=i%2?half:-half;
      const X=x+along*fx+across*fz,Z=z+along*fz-across*fx;
      let p=a.points[i];
      if(reset||!p){a.points[i]={x:X,z:Z,y,phase:0};continue;}
      const u=X-p.x,v=Z-p.z,dist=hypot(u,v);
      if(dist<.18)continue;
      const n=Math.ceil(dist/.69),len=dist/n;
      for(let j=0;j<n;j++){
        const f=(j+.5)/n;
        mark(p.x+u*f,p.y+(y-p.y)*f,p.z+v*f,u/dist,v/dist,half?min(.401,.36*half):.155,len+.008,0,p.phase);
        p.phase=(p.phase+len/.102)%1;
      }
      p.x=X;p.y=y;p.z=Z;
    }
  }
  return {
    field,
    update(dt,pos,cover,fall){
      field.update(dt,pos,cover,fall);
      age.x+=dt*fall;age.y+=dt;age.z=min(1,max(0,(cover-.06)*2.25));
      elapsed+=dt;if(elapsed<stepTime)return;
      frame++;focus=pos;placed=false;
      const {st,fleet,traffic,npc}=game;
      if(st.mode==='walk'&&st.onGround&&!st.seat&&!st.bike&&!traffic?.riding&&!st.metro&&!st.inside)
        walk(st,pos.x,pos.y,pos.z);
      if(st.mode==='drive'&&!fleet.isAircraft&&!fleet.isBoat){
        const c=st.car,p=c.pos,k=fleet.snowAxles;
        if(k)car(c,p.x,p.y,p.z,-sin(c.yaw),-cos(c.yaw),k.f,k.b,k.w,fleet.currentId);
      }
      npcBudget=low?12:32;
      if(npc?.nearAv?.walkers)npc.nearAv.walkers(walker);
      else if(npc?.active)for(const a of npc.active)walker(a);
      carBudget=low?6:14;
      if(traffic?.agents)for(const a of traffic.agents){
        if(!a.active||a.off||a.im?.winter||!a.len||!a.wid)continue;
        const m=a.motion;
        if(!m || m[1]<.05 || (m[4]-pos.x)**2+(m[6]-pos.z)**2>25**2||abs(m[5]-pos.y)>5)continue;
        // Reuse the axle positions that animate each traffic mesh. The
        // wheel table is sorted from rear to front and pads unused slots.
        const mat=a.im?.rIM?.material;
        const fitted=mat?.wB>0;
        const rear=fitted?mat.wA[0]:-a.len*.29;
        const front=fitted?rear+mat.wB:-rear;
        const half=fitted && Number.isFinite(mat.halfTrack)?mat.halfTrack:(a.wid<1?0:a.wid*.407);
        car(a,m[4],m[5],m[6],m[7],m[8],front,rear,half,a.spawnN);
        if(!--carBudget)break;
      }
      mesh.visible=age.x-latestFall<42 && age.y-latestTime<180;
      if(!mesh.visible){elapsed=0;return;}
      // Retire earlier tracks under ploughs in small slices.
      let erased=false;
      const M=mesh.instanceMatrix.array;
      for(let i=frame%24;i<mesh.count;i+=24){
        if(!road[i])continue;
        const k=i*16+12;
        if(clear(M[k],M[k+1],M[k+2])){stamp.setY(i,-1e5);dirty(stamp,i);road[i]=0;erased=true;}
      }
      if(placed){
        mesh.count=tyres.count?feet.size+tyres.count:feet.count;
        mesh.instanceMatrix.needsUpdate=true;
      }
      if(placed||erased)stamp.needsUpdate=true;
      elapsed=0;
    },
    dispose(){field.dispose();scene.remove(mesh);mesh.dispose();plane.dispose();mat.dispose();}
  };
}
