// Winter visitors. One indexed 3D mesh per bird with articulated pose
// samples for a feeding arc, neck extension and a two-joint wing stroke.
// The local axes are forward, up and right. Dimensions are in metres.
import { random } from './paint.js';
import { FUR, dress } from './tiers.js';

const { abs, sin, cos, PI, max, min, hypot, floor }=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=(a,b,x)=>{
  const t=min(1,max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const line=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const add=(p,x,y,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const tau=2*PI;

function sculpt(grey,feed,flight,stroke) {
  const xyz=[],colors=[],indices=[];
  const scale=grey ? .823 : 1;
  const coal=0x29252a, nape=0xf3f1dd, ink=0x1c2229;
  const back=grey?0x72767e:0xf8f7ea;
  const flank=grey?0x9097a4:0xeeeade;
  const legs=grey?0xba7260:0x474242;
  const mask=grey?0xbe2f1d:coal;
  const bill=grey?0xc7a968:0x9d9270;
  function face(a,b,c,d,col) {
    const i=xyz.length/3;
    for(const p of [a,b,c,d]) {
      xyz.push(p[0]*scale,p[1]*scale,p[2]*scale);
      colors.push(col);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function join(a,b,col) {
    for(let i=0;i<a.length;i++) {
      const k=(i+1)%a.length;
      face(a[i],a[k],b[k],b[i],typeof col==='number'?col:col(i));
    }
  }
  const ring=(n,f)=>Array.from({length:n},(_,i)=>f((i+.5)*tau/n));
  // Elliptical cross sections keep body, cheek and wing volume in profile.
  function oval(c,x,y,z,col,a=0,n=8) {
    const dx=cos(a),dy=sin(a);
    let last;
    for(const f of [-.995,-.81,-.34,.26,.73,.995]){
      const r=Math.sqrt(1-f*f);
      const points=ring(n,t=>{
        const q=y*r*cos(t);
        return add(c,x*f*dx-q*dy,x*f*dy+q*dx,z*r*sin(t));
      });
      if(last)join(last,points,col);
      last=points;
    }
  }
  function shaft(a,b,r,s,col,n=5) {
    const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy)||1;
    const end=(p,h)=>ring(n,t=>add(p,-dy/d*h*cos(t),dx/d*h*cos(t),h*sin(t)));
    join(end(a,r),end(b,s),col);
  }
  // Bent hocks straighten backwards as the feet leave the stubble.
  for(const side of [-1,1]) {
    const z=.068*side,step=side*.093;
    const hip=[-.014,.792,z];
    const hock=line([step*.46-.052,.355,z],[-.452,.705,z],flight);
    const foot=line([step,.029,z],[-.785,.66,z],flight);
    shaft(hip,hock,.025,.016,legs);
    shaft(hock,foot,.015,.011,legs);
    oval(hock,.021,.024,.018,legs,0,5);
    for(let i=-1;i<=1;i++) shaft(foot,add(foot,mix(.113-.021*abs(i),-.13,flight),-.02,.049*i),.008,.004,legs,4);
  }
  const dip=.016*feed,body=[0,.832-dip*.55,0];
  oval(body,.395,.195,.171,back,-.153*feed,12);
  oval(add(body,-.263,.063),.294,.086,.136,back,.086+.17*feed);
  for(let i=-2;i<=2;i++) {
    const root=add(body,-.24,.079,.032*i);
    shaft(root,add(root,-.33,.076*feed,.018*i),.052,.011,back);
  }

  // Nine links follow the characteristic S, reaching down to peck, then
  // straightening forward instead of folding like a heron in flight.
  const up=[4,29,62,94,106,101,86,49,24];
  const down=[-11,-27,-45,-60,-68,-83,-86,-78,-66];
  const long=[13,10,3,-3,-6,-3,2,4,5];
  let p=[.25,.928-.01*feed-dip,0],previous;
  for(let j=0;j<=up.length;j++) {
    const k=min(j,8),a=mix(mix(up[k],down[k],feed),long[k],flight)*PI/180;
    const r=[.108,.083,.065,.05,.044,.042,.041,.041,.042,.049][j];
    const section=ring(10,t=>add(p,-r*sin(a)*cos(t),r*cos(a)*cos(t),r*sin(t)));
    if(previous)join(previous,section,i=>{
      if(j===1 && !grey)return back;
      if(i<1 || i>=8)return nape;
      return grey ? (i===1 || i===7 ? 0x626468 : 0x48494a) : ink;
    });
    previous=section;
    if(j<9) p=add(p,.089*cos(a),.089*sin(a));
  }
  const a=-.13-feed*1.018+.15*flight;
  const cranium=add(p,.037*cos(a),.037*sin(a));
  const local=(x,y,z=0)=>add(cranium,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z);
  oval(cranium,.081,.066,.056,grey?nape:ink,a,10);
  oval(local(-.012,.05),.064,.021,.044,grey?nape:0xd53324,a);
  oval(local(-.061,.027),.032,.036,.045,nape,a);
  shaft(local(.044,0),local(.255,-.005),.03,.003,bill,7);
  shaft(local(.061,-.013),local(.25,-.006),.019,.002,0x807252);
  for(const side of [-1,1]) {
    oval(local(.016,.007,side*.048),.049,.037,.012,mask,a,7);
    oval(local(.025,.018,side*.059),.012,.012,.006,0xb1905b,a,6);
    oval(local(.026,.018,side*.064),.007,.008,.005,ink,a,5);
  }

  // Shoulder, elbow, wrist and splayed primaries. The outer feathers
  // trail the elbow on the upstroke. The black inner secondaries hang
  // below the white tail at rest.
  for(const side of [-1,1]) {
    const arm=.22+.98*sin(stroke),hand=.12+1.12*sin(stroke-.63);
    function wing(t,chord=0,elev=0) {
      const s=min(1,t/.54),u=max(0,(t-.54)/.46);
      const rise=.535*s*sin(arm)+.516*u*sin(hand);
      const span=.535*s*cos(arm)+.516*u*cos(hand);
      const air=[.264+.06*s-.235*u-chord,.921+rise+elev,side*(.115+span)];
      const folded=[.24-.638*t-.81*chord,.941-dip-.204*t-.23*chord+elev,
        side*(.109+.087*sin(t*PI)+.034*chord-.055*t)];
      return line(folded,air,flight);
    }
    const trailing=t=>.246-.134*t;
    for(let i=0;i<12;i++) {
      const t=i/14,u=(i+1)/14;
      const v=trailing(t),w=trailing(u);
      const a=wing(t),b=wing(u),c=wing(t,v,.071),d=wing(u,w,.071);
      const e=wing(t,v,-.053),f=wing(u,w,-.053);
      face(a,b,d,c,back);
      face(c,d,f,e,flank);
      face(a,b,f,e,flank);
    }
    for(let j=0;j<21;j++){
      const t=j/23,primary=j>=12;
      const root=trailing(t)*.63;
      const end=t+(primary ? .186 : .071),c=root+(primary ? .39-.022*(j-12):.36-.061*t);
      const color=primary ? grey ? 0x414349 : j%2 ? 0xf4f1e1 : 0xe8e9e2 : j%2 ? 0x272730 : 0x34343a;
      const edge=primary ? .01 : -.19*(1-flight);
      const p=wing(t,root,.015),q=wing(t+.074,root,.015);
      const m=wing((t+end)*.5-.01,(root+c)*.55,edge*.67);
      const n=wing((t+end)*.5+.067,(root+c)*.55,edge*.67);
      const a=wing(end,c,edge),b=wing(end+.023,c-.007,edge);
      face(p,q,n,m,color);
      face(m,n,b,a,color);
    }
  }
  return {xyz:new Float32Array(xyz),colors,indices};
}

export function* plumage(T,grey) {
  const {xyz,colors,indices}=sculpt(grey,0,0,0);
  const g=new T.BufferGeometry(),col=new T.Color(),rgb=[];
  for(const c of colors) {
    col.setHex(c);
    rgb.push(col.r,col.g,col.b);
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  // Draw the standing pair on the first visit even on slower devices.
  // A geometry that the renderer has seen must keep its attribute layout.
  yield g.clone();
  // Only neighbouring poses are blended. The middle dip keeps the bill
  // outside the breast throughout the feeding arc.
  const poses=[];
  for(const t of [.5,1]) { yield; poses.push(sculpt(grey,t,0,0).xyz); }
  for(let j=0;j<8;j++) { yield; poses.push(sculpt(grey,0,1,j*tau/8).xyz); }
  yield;
  g.morphAttributes.position=poses.map(p=>new T.BufferAttribute(p,3));
  g.computeBoundingSphere();
  return g;
}

function pose(b,dip,air,stroke) {
  const weights=b.morphTargetInfluences;
  weights.fill(0);
  const i=dip*2;
  weights[0]=(1-abs(1-i))*(1-air);
  weights[1]=max(0,i-1)*(1-air);
  const k=stroke%8,j=floor(k);
  weights[2+j]=air*(1-k+j);
  weights[2+(j+1)%8]=air*(k-j);
}

// A pair in the meadow beside each of the two lowland exhibits. These are
// hand-placed wildlife vignettes, not known wintering sites or bird counts.
const exhibits=[
  {key:'reeds',x:-11694.8,z:-55579.5,grey:false,yaw:.13},
  {key:'field',x:24701.7,z:-85970.7,grey:true,yaw:2.89}
];

function habitat(env,kp,pos,runs,clearance) {
  const distance=p=>hypot(p.x-pos.x,p.z-pos.z);
  if(kp)for(const spot of exhibits) if(distance(spot)<112)return spot;
  const {heightAt,coverAt}=env;
  let best,dist=88;
  for (const run of runs) {
    if(run.q || run.cx>61700) continue;
    const rng=random(run.seed^412571);
    if(rng()>.34) continue;
    const x=run.cx,z=run.cz,d=hypot(x-pos.x,z-pos.z);
    if(d>=dist || ![2,10,11].includes(coverAt(x,z)))continue;
    if(heightAt(x,z)>310 || abs(heightAt(x+4,z)-heightAt(x-4,z))>1.1 ||
        abs(heightAt(x,z+4)-heightAt(x,z-4))>1.1 || !clearance(env,kp,x,z,5)) continue;
    best={x,z,key:run.key,yaw:tau*rng(),grey:rng()<.46};
    dist=d;
  }
  return best;
}

export function winterVisitors(env,clearance) {
  const {THREE:T,scene}=env;
  const cache=new Map();
  let spot,material,flock=[],leave,range=1000;
  function clear() {
    for(const b of flock) scene.remove(b);
    spot=null;
    flock=[];
    leave=undefined;
  }
  function dispose() {
    clear();
    for(const row of cache.values()) {
      row.preview?.dispose();
      row.mesh?.dispose();
    }
    cache.clear();
    material?.dispose();
    material=null;
  }
  // Use the same clock for both birds. Distances are game metres. Close
  // approach interrupts foraging, with a staggered start and a short run.
  function tick(now) {
    if(!spot || !flock.length || !flock[0].morphTargetInfluences)return;
    if(leave==null && range<6.2)leave=now;
    for(let i=0;i<flock.length;i++) {
      const b=flock[i],{x,y,z,yaw}=b.userData;
      const t=leave==null?0:max(0,now-leave-.32-i*.37);
      const air=ramp(.14,1.10,t),speed=1.5+3.8*min(1,t/3);
      const travel=speed*t;
      const bank=.23*sin(.8*t+i)*air;
      const lift=air*(.24+1.8*t+.18*sin(.49*t));
      const feeding=(1+cos(now*1.06+i*3.11))*.5;
      const peck=.981+.019*sin(13*now+i);
      const dip=ramp(.2,.87,feeding)*ramp(6.1,8.35,range)*peck*(1-air);
      const stroke=t*8*1.83+i;
      const bob=.045*air*cos(stroke*tau/8);
      pose(b,dip,air,stroke);
      b.position.set(x+cos(yaw)*travel,y+lift+bob,z+sin(yaw)*travel);
      b.rotation.set(bank,-yaw,.047*air,'YXZ');
      b.visible=t<18;
    }
  }
  function update(pos,owner,runs,now=performance.now()/1000) {
    if(spot && hypot(spot.x-pos.x,spot.z-pos.z)>122)clear();
    if(!spot) spot=habitat(env,owner,pos,runs,clearance);
    if(!spot)return;
    const {x,z,yaw,grey}=spot;
    range=hypot(x-pos.x,z-pos.z);
    if(!env.terrain(x,z) || env.coverAt(x,z)===3){ clear();return; }
    let row=cache.get(grey);
    if(!row) {
      row={process:plumage(T,grey)};
      cache.set(grey,row);
    }
    // Spread the pose samples over streaming ticks on a cold visit.
    if(!row.mesh) {
      const result=row.process.next();
      if(result.done) {
        row.mesh=result.value;
        row.process=null;
        for(const bird of flock) {
          bird.geometry=row.mesh;
          bird.updateMorphTargets();
        }
        row.preview.dispose();
        row.preview=null;
      } else if(result.value) row.preview=result.value;
    }
    if(!flock.length) {
      material??=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
      for(let i=0;i<2;i++) {
        const b=new T.Mesh(row.mesh||row.preview,material);
        const u=x+i*2.21,v=z+i*.71;
        b.userData={x:u,y:env.heightAt(u,v),z:v,yaw:yaw+i*.37};
        b.position.set(u,b.userData.y,v);
        b.rotation.y=-b.userData.yaw;
        b.name=grey?'DMZ white-naped crane':'DMZ red-crowned crane';
        b.castShadow=b.receiveShadow=true;
        b.scale.setScalar(i ? .966 : 1);
        b.onBeforeRender=()=>tick(performance.now()/1000);
        flock.push(b);
        scene.add(b);
      }
    }
    if(row.mesh)for(const b of flock)dress(T,b,range,FUR.crane);
    tick(now);
  }
  return {update,dispose};
}
