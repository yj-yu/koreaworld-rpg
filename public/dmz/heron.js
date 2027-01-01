// A solitary grey heron in the gap between the western reed beds.
// This is a seasonal scene at an illustrated location. Coordinates
// are relative to the fictional post, in metres. Local +X faces the bill.
import { random } from './paint.js';
import { FUR, dress } from './tiers.js';
const {sin,cos,PI,hypot,min,max,floor}=Math;
const tau=PI*2,sides=[-1,1];
export const shallows={x:8,z:16.73,yaw:1.12};
const point=(p,x,y,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=(a,b,t)=>{
  const u=min(1,max(0,(t-a)/(b-a)));
  return u*u*(3-2*u);
};
const ink=0x252b36,coal=0x353e4b,ash=0x7e8995,smoke=0x939ea9;
const pale=0xc6cace,white=0xedece1,cream=0xd9d6c2,leg=0x90845a;
const watch=0,stalk=1,fish=2,alert=3,flying=4;

// Sections through the neck from breast to nape, then the bill angle.
// During a strike the head reaches past the breast. In the air the
// neck retracts into the shoulders while the legs trail the tail.
const necks=[
  [[.108,.456],[.183,.44],[.191,.514],[.129,.586],[.103,.67],[.143,.758],[.203,.786],-.125],
  [[.11,.452],[.188,.41],[.25,.428],[.258,.496],[.216,.543],[.24,.592],[.297,.575],-.52],
  [[.115,.446],[.188,.403],[.249,.364],[.291,.322],[.333,.275],[.357,.221],[.38,.181],-1.08],
  [[.105,.46],[.16,.514],[.181,.61],[.165,.686],[.143,.77],[.162,.846],[.207,.885],-.037],
  [[.09,.454],[.159,.407],[.213,.42],[.229,.466],[.183,.492],[.195,.543],[.242,.56],.055]
];

function sculpt(pose,stroke=0,bind=false) {
  const xyz=[],colors=[],index=[];
  const airborne=pose===flying;
  function vertex(p,c) {
    if(bind)colors.push(c);
    xyz.push(...p);
    return xyz.length/3-1;
  }
  function face(a,b,c,d,shade) {
    const i=vertex(a,shade);
    vertex(b,shade);vertex(c,shade);vertex(d,shade);
    if(bind)index.push(i,i+1,i+2,i,i+2,i+3);
  }
  function strip(a,b,c) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      face(a[i],a[j],b[j],b[i],typeof c==='number'?c:c(i));
    }
  }
  const ring=(n,f)=>Array.from({length:n},(_,j)=>f(tau*(j+.5)/n));
  function tube(a,b,r,s,c,n=5) {
    const u=b[0]-a[0],v=b[1]-a[1],d=hypot(u,v)||1;
    const radial=(p,h)=>ring(n,q=>point(p,-v*h*cos(q)/d,u*h*cos(q)/d,h*sin(q)));
    strip(radial(a,r),radial(b,s),c);
  }
  function oval(c,x,y,z,shade,a=0,n=8) {
    let prev;
    for(const t of [-.996,-.81,-.35,.31,.81,.996]) {
      const r=Math.sqrt(1-t*t);
      const now=ring(n,q=>point(c,x*t*cos(a)-r*y*cos(q)*sin(a),
        x*t*sin(a)+r*y*cos(q)*cos(a),z*r*sin(q)));
      if(prev)strip(prev,now,shade);
      prev=now;
    }
  }

  // Long yellow-grey shanks. Rear toe and three splayed front toes.
  for(const s of sides) {
    const z=.044*s,foot=[s*.049,.023,z];
    const hock=airborne?[-.217,.348,z]:[s*.024-.046,.187,z];
    const heel=airborne?[-.419,.323,z]:foot;
    tube([-.015,.402,z],hock,.013,.009,leg);
    tube(hock,heel,.009,.0065,0xa39662);
    for(const [x,d] of [[.096,.003],[.061,.051],[.071,-.038],[-.038,0]]) {
      const q=airborne ? point(heel,-Math.abs(x),-.024,d*.3) : point(heel,x,-.019,d);
      tube(heel,q,.0054,.0026,0x827550,4);
    }
  }
  // Belly, short pale tail and darker mantle.
  oval([-.034,.441,0],.226,.111,.106,i=>i>=2&&i<=5?pale:ash,.185,12);
  oval([-.203,.425,0],.116,.04,.069,smoke,.20);
  oval([.116,.443,0],.103,.112,.089,cream,.22);
  const keys=necks[pose],tilt=keys.at(-1);
  // Insert half stations along the S curve. The tangent at a joint
  // belongs to both adjacent sections so the thinner throat stays shut.
  const path=[];
  for(let i=0;i<6;i++) {
    path.push(keys[i],keys[i].map((v,k)=>
      (9*(v+keys[i+1][k])-keys[max(0,i-1)][k]-keys[min(6,i+2)][k])/16));
  }
  path.push(keys[6]);
  const sections=path.map(([x,y],i)=>{
    const [ax,ay]=path[max(i-1,0)],[bx,by]=path[min(i+1,12)];
    const a=Math.atan2(by-ay,bx-ax);
    const r=[.078,.066,.057,.046,.039,.034,.031,.029,.029,.03,.032,.032,.03][i];
    return ring(10,q=>[x-r*sin(a)*cos(q),y+r*cos(a)*cos(q),r*.93*sin(q)]);
  });
  for(let i=1;i<sections.length;i++)
    strip(sections[i-1],sections[i],j=>j<1||j>7?smoke:j<3||j>5?pale:white);
  const [hx,hy]=keys[6];
  const skull=(x,y,z=0)=>[hx+x*cos(tilt)-y*sin(tilt),hy+x*sin(tilt)+y*cos(tilt),z];
  oval(skull(.017,0),.069,.045,.038,white,tilt,10);
  const root=skull(.055,-.004),tip=skull(.182,-.009);
  tube(root,tip,.016,.0019,i=>i===0||i===5?0xb59b6e:0xe6ae58,6);
  for(const s of sides){
    // Black eyebrow, swept crest, iris and a seam on the bill.
    oval(skull(-.006,.023,s*.028),.049,.012,.007,ink,tilt+.085,6);
    face(skull(-.028,.034,.024*s),skull(-.09,.018,.019*s),
      skull(-.088,.011,.019*s),skull(-.037,.016,.024*s),ink);
    face(skull(-.09,.018,.019*s),skull(-.138,-.001,.014*s),
      skull(-.131,-.004,.014*s),skull(-.088,.011,.019*s),ink);
    oval(skull(.042,.009,.034*s),.010,.009,.0045,0xf6bc39,tilt,6);
    oval(skull(.043,.009,.038*s),.0048,.005,.0028,ink,tilt,5);
    face(skull(.069,-.004,.015*s),skull(.168,-.008,.004*s),
      skull(.166,-.010,.004*s),skull(.069,-.007,.015*s),0x775d46);
    // Paired black streaks under the chin.
    for(let j=2;j<=8;j+=2) {
      const k=s===1?3:5;
      const a=sections[j][k],b=sections[j+1][k];
      tube(point(a,.001,0,s*.002),point(lerp(a,b,.88),.001,0,s*.002),.0043,.0015,coal,4);
    }
  }

  for(const s of sides) {
    // The dark shoulder shield is visible even with the wing folded.
    oval([.078,.487,s*.09],.068,.053,.021,ink,-.33);
    const shoulder=[.032,.492,s*.079];
    const outer=.88*sin(stroke-.63)+.06,inner=.74*sin(stroke)+.13;
    const elbow=airborne?point(shoulder,-.056,.25*sin(inner),s*.25*cos(inner)):[-.156,.49,s*.078];
    const wrist=airborne?point(elbow,.129,.271*sin(outer),s*.271*cos(outer)):[.085,.44,s*.113];
    const trailing=airborne?point(elbow,-.201,-.042):[-.214,.389,s*.083];
    const base=airborne?[-.186,.42,s*.095]:[-.212,.417,s*.066];
    const tip=airborne?point(wrist,-.228,-.048):[-.201,.351,s*.088];
    face(shoulder,elbow,trailing,base,smoke);
    face(elbow,wrist,tip,trailing,ash);
    // Scalloped secondary feathers cover the elbow joint.
    for(let j=0;j<9;j++) {
      const t=j/9,k=t+.111;
      const a=lerp(elbow,wrist,t),b=lerp(elbow,wrist,k);
      const e=lerp(trailing,tip,t),f=lerp(trailing,tip,k);
      const reach=(q,l)=>point(q,-.041-.047*sin(PI*l),-.032-.012*sin(PI*l),.008*s);
      face(a,b,reach(f,k),reach(e,t),[0x505868,coal,0x48505e][j%3]);
      const end=(q,l)=>point(lerp(q,l,.74),.01,.006,.012*s);
      face(point(a,.002,.006,.006*s),point(b,.002,.006,.006*s),end(b,f),end(a,e),j%2?smoke:0xa6b1be);
    }
    // Primaries fan beyond the wrist. The tip lags the upper arm on
    // the upstroke and the black fingers separate on the downstroke.
    const axis=.92*sin(stroke-1.12)+.04;
    const primary=(j,end)=>{
      const t=j/10;
      if(!airborne)return [end?-.295+.056*t:.072-.155*t,
        end?.413-.075*t:.45-.038*t,s*(end?.042+.05*t:.117-.002*t)];
      if(!end)return lerp(wrist,tip,t);
      const reach=.337*(1-.165*Math.exp(-10*t)-.87*t*t*t);
      return point(wrist,.025-.381*t,reach*sin(axis)-t*.076,s*reach*cos(axis));
    };
    for(let j=0;j<10;j++){
      const a=primary(j,0),b=primary(j+1,0),c=primary(j+1,1),d=primary(j,1);
      // Close the hand all the way to the wrist. Only the last fifth
      // of each finger separates from its neighbours.
      const e=lerp(b,c,.81),f=lerp(a,d,.81);
      const h=lerp(a,d,.36),k=lerp(b,c,.36);
      face(a,b,k,h,j%2?0x818c9a:ash);
      face(h,k,e,f,j%2?coal:0x404852);
      face(f,e,lerp(c,d,.081),lerp(d,c,.061),j%2?ink:0x303746);
    }
    // The lowest primary overlaps the rearmost secondary.
    face(tip,primary(9.1,1),primary(10,1),point(tip,-.07,-.035,s*.006),coal);
    for(let j=0;j<6;j++){
      const a=point(lerp(shoulder,elbow,j/6),0,.021,.016*s);
      const b=point(lerp(shoulder,elbow,(j+1)/6),0,.021,.016*s);
      const u=airborne?lerp(base,trailing,j/6):[-.123-.023*j,.357+.013*j,s*(.101-.006*j)];
      face(a,b,u,point(u,.016,-.006,.001*s),j%2?0xb0bac1:0x9da7b0);
    }
  }
  return {xyz:new Float32Array(xyz),colors,index};
}

// The initial stance is visible immediately. Only one additional pose
// is built per scenery tick. The finished geometry has a fixed layout.
export function* greyHeron(T) {
  const {xyz,colors,index}=sculpt(watch,0,true),g=new T.BufferGeometry();
  const rgb=[],tint=new T.Color();
  for(const c of colors){
    tint.setHex(c);
    rgb.push(tint.r,tint.g,tint.b);
  }
  g.setIndex(index);
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  yield g.clone();
  const poses=[];
  for(const pose of [stalk,fish,alert]) {
    poses.push(sculpt(pose).xyz);
    yield;
  }
  for(let j=0;j<8;j++){
    poses.push(sculpt(flying,tau*j/8).xyz);
    yield;
  }
  g.morphAttributes.position=poses.map(p=>new T.BufferAttribute(p,3));
  g.computeBoundingSphere();
  return g;
}

// A thin sheet of rainwater on the level patch. Its eroded margin and
// pebbles share one buffer. Water colour follows the same light and fog
// as the grass. A strike sends two small wave fronts across the surface.
function pool(T,clock) {
  const pos=[],rgb=[],index=[],tint=new T.Color();
  const vertex=(x,y,z,c)=>{
    pos.push(x,y,z);tint.setHex(c);rgb.push(tint.r,tint.g,tint.b);
    return pos.length/3-1;
  };
  const n=62;
  function edge(a) {
    return 1+.14*cos(3*a+.14)+.076*sin(5*a)+.031*cos(13*a)+.011*sin(19*a);
  }
  function rim(scale,height,col) {
    return Array.from({length:n},(_,i)=>{
      const a=i*tau/n;
      const r=scale*edge(a);
      return vertex(cos(a)*r*2.03,height,sin(a)*r*1.71,col);
    });
  }
  const centre=vertex(0,.027,0,0x637f85);
  let last;
  for(const ring of [rim(.62,.027,0x587878),rim(.93,.027,0x455f54),rim(1,.04,0x5c573d),
    rim(1.12,.062,0x75704b),rim(1.23,-.037,0x8b844f)]) {
    for(let j=0;j<n;j++) {
      const k=(j+1)%n;
      if(!last)index.push(centre,ring[k],ring[j]);
      else index.push(last[j],last[k],ring[j],last[k],ring[k],ring[j]);
    }
    last=ring;
  }
  // Cluster flat stones against the high-water mark. Leave a clear
  // strip beside the bill so the ripple spreads through open water.
  const r=random(7183);
  for(let i=0;i<20;i++){
    const a=tau*r(),t=.05+.115*r(),radius=(.74+.29*r())*edge(a);
    const x=radius*cos(a)*2.03,z=radius*sin(a)*1.71;
    const h=t*(.32+.36*r()),ring=[],top=[];
    const c=[0x8d8877,0x777466,0x969382,0x817b6a][i%4];
    const centre=vertex(x,t*.24+h+.028,z,c);
    for(let j=0;j<7;j++){
      const b=a+tau*j/7,u=1.43*t*cos(b),v=.93*t*sin(b),k=.55+.31*r();
      ring.push(vertex(x+u,.014,z+v,0x514d40));
      top.push(vertex(x+u*k,h+.022+t*r()*.13,z+v*k,c));
    }
    for(let j=0;j<7;j++){
      const k=(j+1)%7;
      index.push(centre,top[k],top[j],top[j],top[k],ring[j],top[k],ring[k],ring[j]);
    }
  }
  // Folded sedge blades grow in clumps on the margin.
  for(let i=0;i<39;i++) {
    const a=tau*r(),radius=(.89+.32*r())*edge(a);
    const x=radius*cos(a)*2.03,z=radius*sin(a)*1.71,h=.089+.248*r();
    for(let j=0;j<8;j++) {
      const b=a+j*2.4,d=cos(b),e=sin(b),u=x+.051*d,v=z+.051*e;
      const w=.009+.015*r(),k=h*(.48+.67*r()),shade=j%2?0x718241:0x85944e;
      const l=vertex(u+w*e,.009,v-w*d,0x373f20),q=vertex(u-w*e,.009,v+w*d,0x475226);
      const tip=vertex(u+d*k*.85,k,v+e*k*.85,shade);
      const ridge=vertex(u+d*k*.31,k*.81,v+e*k*.31,shade);
      index.push(l,q,ridge,q,tip,ridge,ridge,tip,l);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.computeVertexNormals();
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=>'dmz-summer-pool';
  material.onBeforeCompile=s=>{
    s.uniforms.kpPool=clock;
    s.vertexShader='varying vec3 basin;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n basin = position;');
    s.fragmentShader='varying vec3 basin; uniform vec3 kpPool;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      if(abs(basin.y-.027)<.00015) {
        vec2 p=basin.xz;
        float r=length(p-vec2(.46,0.));
        float t=kpPool.y;
        float d=r-t*.51;
        float crests=exp(-560.*d*d)+.67*exp(-760.*(d+.128)*(d+.128));
        float light=.07*(sin(12.*p.y+2.*p.x+2.*kpPool.x)+.46*cos(18.*p.x-3.*kpPool.x));
        float shade=1.-.54*exp(-13.*dot(p,p))*kpPool.z;
        float paths = sin(28.*p.y+1.7*sin(8.*p.x+kpPool.x)+kpPool.x*2.);
        float sparkle = smoothstep(.90,1.,paths)*smoothstep(.68,1.,sin(11.*p.x-5.*p.y-kpPool.x));
        diffuseColor.rgb *= vec3(shade+light);
        diffuseColor.rgb += vec3(.068,.087,.092)*sparkle;
        diffuseColor.rgb += vec3(.195,.228,.232)*crests*
            (1.-smoothstep(.34,1.81,t))*smoothstep(0.,.08,t);
      }`);
  };
  const surface=new T.Mesh(geometry,material);
  surface.name='DMZ reed pool';
  surface.receiveShadow=true;
  return surface;
}

export function reedVisitor(env,site) {
  const {scene,THREE:T}=env;
  const a=site.angle*PI/180,heading=a+shallows.yaw;
  const x=site.x+cos(a)*shallows.x-sin(a)*shallows.z;
  const z=site.z+sin(a)*shallows.x+cos(a)*shallows.z;
  const clock={value:new Float32Array(3)};
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let bird,water,build,range=Infinity,leave,wet,start,ready=false,daylight;
  function tick(now) {
    const stop=motion?.matches;
    const time=stop?0:max(0,now-start);
    const awake=ready && !stop && daylight;
    const close=awake ? 1-smooth(3.6,6.5,range) : 0;
    if(awake && leave==null && range<3.3)leave=now;
    if(stop)leave=wet=undefined;
    const t=leave==null?0:max(0,now-leave-.36);
    const air=smooth(0,.37,t);
    const bank=air*.132*sin(t*1.12);
    // The bill waits above the surface, darts forward and withdraws
    // more slowly. Start the ripple when it reaches the shallows.
    const phase=time%8.5;
    const crouch=smooth(.68,3.15,phase)*(1-smooth(4.92,6.43,phase));
    const dive=smooth(3.85,4.056,phase)*(1-smooth(4.22,4.68,phase));
    const focus=1-close;
    // A low frame rate can skip the brief moment of contact.
    if(awake && leave==null && focus>.962 && phase>=4.056 && phase<5.86)
      wet=now-(phase-4.056);
    clock.value[0]=time%tau;
    clock.value[1]=wet==null ? 3 : min(3,max(0,now-wet));
    clock.value[2]=daylight?1-air:0;
    bird.visible=daylight && t<12;
    if(!ready)return;
    const w=bird.morphTargetInfluences;
    w.fill(0);
    if(awake){
      w[0]=crouch*focus*(1-dive)*(1-air);
      w[1]=dive*focus*(1-air);
      w[2]=close*(1-air);
      const beat=(t*8*2.27+1)%8,j=floor(beat);
      w[3+j]=air*(1-beat+j);
      w[3+(j+1)%8]=air*(beat-j);
    }
    // Integrate the acceleration so speed never jumps at cruising height.
    const run=6.3*t-5.2*(1-Math.exp(-1.8*t))/1.8;
    const lift=smooth(0,.45,t)*(.41+min(18,2.03*t)+.041*sin(2.27*t*tau));
    bird.position.set(x+cos(heading)*run,water.position.y+lift,z+sin(heading)*run);
    bird.rotation.set(bank,-heading,.076*air,'YXZ');
  }
  function dispose() {
    for(const item of [bird,water])if(item){
      scene.remove(item);
      item.material.dispose();
      item.geometry.dispose();
    }
    bird=water=build=leave=wet=undefined;
    ready=false;
  }
  function update(pos,now=performance.now()/1000) {
    if(!env.terrain(x,z)||env.coverAt(x,z)===3){
      if(water)dispose();
      return;
    }
    const y=env.heightAt(x,z);
    if(!Number.isFinite(y))return;
    const game=globalThis.__game,tod=game?.env?.pinnedTod;
    const hour=tod==='night'?22:tod==='sunset'?18.25:tod==='morning'?8:tod==='noon'?12:game?.clockH?.()??12;
    daylight=hour>=5.5 && hour<19.5 && game?.weather?.mode!=='storm';
    range=hypot(x-pos.x,z-pos.z);
    if(!water) {
      water=pool(T,clock);
      water.rotation.y=-heading;
      scene.add(water);
      start=now;
      build=greyHeron(T);
    }
    water.position.set(x,y,z);
    if(build) {
      const step=build.next();
      if(!bird) {
        const m=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
        bird=new T.Mesh(step.value,m);
        bird.position.set(x,y,z);
        bird.rotation.y=-heading;
        bird.name='DMZ grey heron';
        bird.castShadow=bird.receiveShadow=true;
        bird.onBeforeRender=()=>tick(performance.now()/1000);
        scene.add(bird);
      } else if(step.done){
        bird.geometry.dispose();
        bird.geometry=step.value;
        bird.updateMorphTargets();
        build=null;
        ready=true;
        start=now;
      }
    }
    if(ready)dress(T,bird,range,FUR.heron);
    tick(now);
  }
  return {update,dispose};
}
