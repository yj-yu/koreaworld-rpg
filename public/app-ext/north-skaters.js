// Invented adult visitors on two closed courses. These local coordinates
// match river-ice.mjs and never enter the street crowd or resident records.
import {plainView} from '../lib/plain-view.js';
const {sin,cos,hypot,PI,min,max,abs,sqrt}=Math;
const skateNear=6,skateFar=20;
const tau=PI*2,clamp=(v,a,b)=>max(a,min(b,v));
const ice={x:-5,z:-.12,y:.59,half:14.8,r:[11.52,8.36],n:[5,4],speed:[3.28,2.47]};
const park={x:2,z:.86,y:.14,half:52,r:[24.35,21.18],n:[7,6],speed:[4.16,3.61]};

// Use distance along the oval, not an angular step around its centre.
// The tangent and the speed agree on both sides of each join.
export function course(inline,lane) {
  const {x,z,half:a,r}=inline?park:ice;
  const radius=r[lane],arc=radius*PI,lap=4*a+2*arc;
  function at(d){
    d=(d%lap+lap)%lap;
    if(d<2*a)return [x-a+d,z-radius,1,0,0];
    d-=2*a;
    if(d<arc){
      const u=d/radius;
      return [x+a+radius*sin(u),z-radius*cos(u),cos(u),sin(u),1/radius];
    }
    d-=arc;
    if(d<2*a)return [x+a-d,z+radius,-1,0,0];
    const u=(d-2*a)/radius;
    return [x-a-radius*sin(u),z+radius*cos(u),-cos(u),-sin(u),1/radius];
  }
  return {at,lap};
}

function visitors(inline){
  const {n,speed}=inline?park:ice,riders=[];
  for(let k=0;k<2;k++){
    const route=course(inline,k),step=route.lap/n[k],base=riders.length;
    for(let j=0;j<n[k];j++){
      // Leave a longer gap behind the two friends at the far end.
      const d=step*(j+(j===1?-.64:0)+(k?.81:.25));
      riders.push({id:base+j,route,d,pace:speed[k],v:speed[k],stride:j*1.71+1.12+k*.82,
        turn:0,slip:0,drift:0,target:0,forward:base+(j+1)%n[k]});
    }
  }
  return riders;
}

function advance(riders,dt,px,pz){
  // Steer around a player on the surface. A follower also eases off when
  // the person ahead slows. Keep both tracks inside their painted limits.
  for(const a of riders){
    const [x,z,u,v]=a.route.at(a.d),dx=px-x,dz=pz-z;
    const along=dx*u+dz*v,side=dx*v-dz*u;
    const ahead=riders[a.forward],gap=(ahead.d-a.d+a.route.lap)%a.route.lap;
    let target=0;
    if(along>=-1.28&&along<6&&abs(side)<1.46){
      const sign=abs(side)<.22&&a.target?Math.sign(a.target):side<0?1:-1;
      target=sign*clamp(1.31+sign*side,0,1);
    }
    a.target=target;
    let limit=min(a.pace,max(0,(gap-1.7)*1.49));
    if(along>0&&along<4.61&&abs(side-a.slip)<.85)
      limit=min(limit,max(0,(along-.96)*1.74));
    a.v+=clamp(limit-a.v,-6.16*dt,1.42*dt);
    a.drift+=(clamp((target-a.slip)*4.1,-1.23,1.23)-a.drift)*min(1,dt*11);
    a.slip=clamp(a.slip+a.drift*dt,-1,1);
  }
  for(const a of riders){
    const distance=dt*a.v;
    a.d=(a.d+distance)%a.route.lap;
    a.stride=(a.stride+distance*1.66)%tau;
    const curve=a.route.at(a.d+a.v*.15)[4];
    a.turn+=(clamp(curve*a.v*a.v/9.81,0,.18)-a.turn)*min(1,dt*5.8);
  }
}

const ink=0x172533,black=0x1b1d23,snow=0xf7eee0,sole=0x3e4247,metal=0xb0c3cb;
const kit=[
  [0xc12f3a,0x2a3545,0xe6c29a],[0x3d8fc0,0x273d5a,0xf2ebe5],
  [0xe9e7de,0x29548d,0x8c2f38],[0x318675,0x292f40,0xf4c25b],
  [0xd9ac48,0x384a50,0x374861],[0x373d53,0x1d2532,0xdfd4b8],
  [0xad5567,0x403a47,0xf4ddc9],[0x5278a2,0x293951,0xc3d1da]
];

// The body, equipment and shadows share four instanced meshes per venue.
// Local positions avoid float precision loss so the blades stay below the boots.
// A close set repeats the larger parts with twice the segments. The old
// corners lie on the new surface, so it covers the plain set exactly.
function batches(T,group,count,extent,close=false){
  const material=new T.MeshLambertMaterial();
  const shade=new T.MeshBasicMaterial({color:0x2c3d4d,transparent:true,opacity:.205,depthWrite:false});
  const colour=new T.Color(),origin=new T.Vector3(),scale=new T.Vector3(),axis=new T.Vector3();
  const q=new T.Quaternion(),spin=new T.Quaternion(),up=new T.Vector3(0,1,0),mx=new T.Matrix4();
  let initial=true;
  const list=[];
  function batch(geometry,n,mat=material){
    const b=new T.InstancedMesh(geometry,mat,n*count);
    b.boundingSphere=new T.Sphere(new T.Vector3(),extent);
    b.castShadow=!close&&mat===material;b.receiveShadow=mat===material;b.count=0;
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(b);
    list.push(b);
    return b;
  }
  const oval=batch(close?new T.SphereGeometry(1,14,8):new T.SphereGeometry(1,7,4),close?24:40);
  const pipe=batch(close?new T.CylinderGeometry(.86,1,1,14):new T.CylinderGeometry(.86,1,1,7),16);
  const slab=close?null:batch(new T.BoxGeometry(1,1,1),24);
  const shadow=close?null:batch(new T.CircleGeometry(1,12).rotateX(-PI/2),3,shade);
  // Small pieces of the detailed version share one low bead and one box.
  const beads=close&&batch(new T.SphereGeometry(1,6,4),70),bars=close&&batch(new T.BoxGeometry(1,1,1),70);
  if(close)initial=true;
  function draw(b,x,y,z,w,h,d,c){
    mx.compose(origin.set(x,y,z),q,scale.set(w,h,d));
    b.setMatrixAt(b.count,mx);
    if((initial||close)&&c!=null)b.setColorAt(b.count,colour.setHex(c));
    b.count++;
  }
  return {
    start(){for(const b of list)b.count=0;},
    end(){
      for(const b of list){
        if(b.count>b.instanceMatrix.count)throw Error('Skater instance capacity');
        b.instanceMatrix.needsUpdate=true;
        if((initial||close)&&b.instanceColor)b.instanceColor.needsUpdate=true;
      }
      initial=false;
    },
    dispose(){
      for(const b of list){b.geometry.dispose();b.dispose();}
      group.clear();
      material.dispose();shade.dispose();
    },
    ball(x,y,z,w,h,d,c,yaw){
      q.setFromAxisAngle(up,yaw);
      if(close&&max(w,h,d)<.09)return;
      draw(oval,x,y,z,w,h,d,c);
    },
    block(x,y,z,w,h,d,c,yaw){
      q.setFromAxisAngle(up,yaw);
      if(!close)draw(slab,x,y,z,w,h,d,c);
    },
    link(x,y,z,u,v,a,w,d,c,yaw){
      if(close&&w<.02)return;
      axis.set(u-x,v-y,a-z);
      const h=axis.length();
      q.setFromUnitVectors(up,axis.multiplyScalar(1/h)).multiply(spin.setFromAxisAngle(up,yaw));
      draw(pipe,(x+u)/2,(y+v)/2,(z+a)/2,w,h,d,c);
    },
    contact(x,z,w,d,h,yaw){
      q.setFromAxisAngle(up,yaw);
      if(!close)draw(shadow,x,h,z,w,1,d,null);
    },
    // A bead or a bar turned to follow a sleeve, a finger or a lace.
    bit(x,y,z,u,v,a,w,d,c,yaw,square){
      axis.set(u-x,v-y,a-z);
      const h=axis.length();
      q.setFromUnitVectors(up,axis.multiplyScalar(1/h)).multiply(spin.setFromAxisAngle(up,yaw));
      draw(square?bars:beads,(x+u)/2,(y+v)/2,(z+a)/2,w,square?h:h/2,d,c);
    }
  };
}

// Two equal leg segments. Project the knee forward from the hip-ankle
// line, keeping it on the intersection of their two reach spheres.
export function knee(hip,ankle){
  const a=ankle[0]-hip[0],b=ankle[1]-hip[1],c=ankle[2]-hip[2];
  const d=hypot(a,b,c),h=hypot(a,b),r=sqrt(max(0,.419**2-d*d/4));
  return [hip[0]+a*(.5-c*r/(d*h)),hip[1]+b*(.5-c*r/(d*h)),hip[2]+c*.5+h*r/d];
}

function pose(b,a,inline,still,fine=false){
  const [x,z,dx,dz]=a.route.at(a.d),i=a.id;
  const turn=still?0:a.turn,pace=still?0:a.v/a.pace;
  const yaw=Math.atan2(dx,dz)+Math.atan2(a.drift,max(.94,a.v))*.64;
  const c=cos(yaw),s=sin(yaw),u=x+a.slip*dz,v=z-a.slip*dx;
  const h=[1,.965,1.046,1.091,.988][i%5],skin=i%3===0?0xe9ab84:0xd59a77;
  const [fabric,pants,trim]=kit[(inline?i:i+2)%kit.length],hair=0x211d22;
  const globe=(X,Y,Z,W,H,D,C,r=0)=>b.ball(u+h*(c*X+s*Z),h*Y,v+h*(c*Z-s*X),h*W,h*H,h*D,C,yaw+r);
  const box=(X,Y,Z,W,H,D,C,r=0)=>b.block(u+h*(c*X+s*Z),h*Y,v+h*(c*Z-s*X),h*W,h*H,h*D,C,yaw+r);
  const link=([X,Y,Z],[A,B,F],R,D,C)=>b.link(u+h*(c*X+s*Z),h*Y,v+h*(c*Z-s*X),
    u+h*(c*A+s*F),h*B,v+h*(c*F-s*A),h*R,h*D,C,yaw);
  const drive=sin(a.stride)*pace,weight=-drive*.071;
  const hipX=weight-turn*.46,waist=.994-.087*pace-.038*drive*drive;
  const shoulderX=weight*1.19-turn,lean=pace*(.132+.034*cos(i)),neck=waist+.51;
  // Only drawn on the close set, never listed among the shared fittings.
  const bit=([X,Y,Z],[A,B,F],R,D,C,square=false)=>fine&&b.bit(u+h*(c*X+s*Z),h*Y,v+h*(c*Z-s*X),
    u+h*(c*A+s*F),h*B,v+h*(c*F-s*A),h*R,h*D,C,yaw,square);
  b.part?.(i,'suit');
  link([hipX,waist-.037,0],[shoulderX,neck-.05,lean],.194,.136,fabric);
  link([hipX,waist+.018,.137],[shoulderX,neck-.061,lean+.118],.008,.008,trim);
  globe(hipX,waist-.024,0,.175,.118,.122,pants);
  globe(hipX,waist+.012,.001,.199,.046,.135,trim);
  globe(shoulderX,neck-.085,lean,.216,.102,.115,fabric);
  link([shoulderX,neck-.06,lean],[shoulderX,neck+.085,lean+.028],.071,.076,skin);
  globe(shoulderX,neck-.027,lean+.002,.116,.054,.092,trim);
  const faceX=shoulderX,faceZ=lean+.034,head=neck+.132;
  if(fine){
    // Zip pull, two pocket welts, a ribbed hem and a folded collar.
    bit([shoulderX,neck-.1,lean+.128],[shoulderX+.002,neck-.135,lean+.13],.006,.004,metal,true);
    for(const e of [-1,1]){
      bit([hipX+e*.085,waist+.125,.118],[hipX+e*.142,waist+.185,.098],.005,.006,trim,true);
      bit([shoulderX+e*.018,neck-.012,lean+.092],[shoulderX+e*.075,neck+.022,lean+.052],.021,.007,fabric,true);
    }
    for(let k=0;k<12;k++){
      const t=k*tau/12,X=hipX+.197*cos(t),Z=.133*sin(t);
      bit([X,waist-.02,Z],[X,waist+.04,Z],.007,.007,k%2?trim:fabric,true);
    }
  }
  b.part?.(i,'head');
  globe(faceX,head,faceZ,.107,.137,.104,skin);
  globe(faceX,head+.051,faceZ-.035,.12,.131,.115,hair);
  globe(faceX,head-.001,faceZ+.102,.016,.024,.017,skin);
  for(const side of [-1,1])
    box(faceX+.04*side,head+.035,faceZ+.097,.031,.007,.008,hair);
  box(faceX,head-.054,faceZ+.092,.046,.01,.008,0x914d4c);
  if(i%3===1){
    globe(faceX,head-.053,faceZ-.109,.085,.136,.063,hair);
    globe(faceX,head-.162,faceZ-.17,.045,.093,.047,hair);
  }
  if(fine){
    // Locks of hair at the nape and the sides, then lips and nostrils.
    for(let k=0;k<11;k++){
      const t=PI*(1.06+k*.088),X=.112*cos(t),Z=.108*sin(t)-.03;
      bit([faceX+X,head+.05,faceZ+Z],[faceX+X*.94,head-.055-.012*(k%3),faceZ+Z*.98],.017,.012,k%2?0x322a2c:hair);
    }
    bit([faceX-.019,head-.061,faceZ+.092],[faceX+.019,head-.061,faceZ+.092],.006,.006,0xa8605a);
    for(const e of [-1,1])bit([faceX+e*.006,head-.018,faceZ+.112],[faceX+e*.011,head-.018,faceZ+.108],.003,.003,0x7d4c3c);
  }
  b.part?.(i,'cap');
  if(inline){
    globe(faceX,head+.104,faceZ,.134,.109,.142,trim);
    globe(faceX,head+.082,faceZ,.135,.034,.146,ink);
    for(const q of [-1,1]){
      box(faceX+q*.033,head+.207,faceZ,.022,.014,.095,ink);
      link([faceX+q*.113,head+.055,faceZ+.044],[faceX+q*.078,head-.091,faceZ+.038],.009,.009,ink);
    }
  }else if(i%3===0){
    globe(faceX,head+.122,faceZ,.126,.093,.125,fabric);
    globe(faceX,head+.077,faceZ,.136,.036,.128,trim);
  }
  b.contact(u,v,.29*h,.446*h,.029,yaw);
  for(const side of [-1,1]){
    b.part?.(i,'face',side);
    globe(faceX+side*.041,head+.013,faceZ+.095,.013,.009,.009,black);
    globe(faceX+side*.11,head,faceZ-.014,.021,.033,.022,skin);
    if(fine){
      // White of the eye round the pupil, an upper lid and a glint.
      bit([faceX+side*.041-.017,head+.013,faceZ+.093],[faceX+side*.041+.017,head+.013,faceZ+.093],.0095,.009,0xf1ebe2);
      bit([faceX+side*.041-.017,head+.023,faceZ+.096],[faceX+side*.041+.017,head+.023,faceZ+.096],.004,.007,ink);
      bit([faceX+side*.041-.004,head+.015,faceZ+.104],[faceX+side*.041-.001,head+.019,faceZ+.104],.002,.002,0xffffff);
    }
    const phase=side*drive,reach=max(0,phase),swing=cos(a.stride)*side*pace;
    const lift=.094*reach*max(0,-swing);
    // A pushing leg trails on its inside edge. The supporting knee flexes,
    // the free skate lifts and comes back under the centre of weight.
    const foot=side*(.118+.275*reach),z0=.035*pace-.272*reach;
    const boot=.143+lift,r=side*(.056+.31*reach);
    const hip=[hipX+.098*side,waist-.034,0],ankle=[foot,boot+.035,z0];
    const joint=knee(hip,ankle);
    b.part?.(i,'leg',side);
    link(hip,joint,.094,.093,pants);
    link(joint,ankle,.079,.083,pants);
    globe(...joint,.083,.08,.082,pants);
    if(inline)globe(joint[0],joint[1],joint[2]+.056,.084,.08,.045,ink);
    const shoe=inline||i%2?ink:snow;
    b.part?.(i,'skate',side);
    box(foot,boot-.009,z0+.031,.126,.106,.259,shoe,r);
    globe(foot,boot+.025,z0,.077,.104,.109,shoe,r);
    globe(foot,boot+.076,z0,.086,.029,.108,inline?trim:sole,r);
    for(const k of [0,1]){
      const o=.064+k*.05;
      box(foot+sin(r)*o,boot+.078-k*.026,z0+cos(r)*o,.112,.018,.028,shoe===snow?metal:snow,r);
    }
    if(inline){
      box(foot,boot-.085,z0+.028,.058,.055,.323,metal,r);
      for(let j=0;j<4;j++){
        const w=.028+(j-1.5)*.081;
        globe(foot+sin(r)*w,lift+.039,z0+cos(r)*w,.023,.039,.039,j%3?sole:trim,r);
      }
    }else{
      for(const w of [-.068,.112])
        box(foot+w*sin(r),boot-.093,z0+w*cos(r),.029,.072,.042,metal,r);
      box(foot,lift+.013,z0+.023,.018,.026,.314,0x88969e,r);
    }
    b.contact(u+h*(foot*c+s*z0),v+h*(z0*c-foot*s),.085*h,.225*h,.033,yaw+r);
    if(fine){
      // Laces over the tongue, a heel loop and the bolts of the chassis.
      for(let k=0;k<4;k++){
        const o=.052+k*.021,Y=boot+.092-k*.017,X=foot+sin(r)*o,Z=z0+cos(r)*o,e=k%2?.008:-.008;
        bit([X-.047*cos(r),Y-.004,Z+.047*sin(r)+e],[X+.047*cos(r),Y-.004,Z-.047*sin(r)-e],.006,.006,shoe===snow?ink:snow,true);
      }
      bit([foot-sin(r)*.112,boot+.03,z0-cos(r)*.112],[foot-sin(r)*.106,boot+.1,z0-cos(r)*.106],.013,.006,inline?trim:metal,true);
      for(const w of inline?[-.1215,-.0405,.0405,.1215]:[-.068,.112]){
        const X=foot+sin(r)*(w+.028*inline),Z=z0+cos(r)*(w+.028*inline),Y=inline?lift+.039:boot-.075;
        bit([X-.031*cos(r),Y,Z+.031*sin(r)],[X+.031*cos(r),Y,Z-.031*sin(r)],inline?.011:.007,inline?.011:.007,inline?0xe4e6e4:sole);
      }
      // Seam down the outside of the trousers and a hem over the boot.
      bit([hip[0]+side*.092,hip[1]-.03,hip[2]],[joint[0]+side*.08,joint[1]+.03,joint[2]],.004,.011,trim,true);
      bit([joint[0]+side*.078,joint[1]-.04,joint[2]],[ankle[0]+side*.076,ankle[1]+.075,ankle[2]],.004,.011,trim,true);
    }
    const spread=i%3===2?.366:.152;
    b.part?.(i,'arm',side);
    const shoulder=[shoulderX+.177*side,neck-.088,lean];
    const elbow=[shoulderX+side*(.243+spread*.43),neck-.31,lean-.052*pace+.131*phase];
    const hand=[shoulderX+side*(.28+spread*pace),neck-.518+spread*.27*pace+.055*phase,lean+.089+.259*phase];
    link(shoulder,elbow,.079,.076,fabric);
    globe(...elbow,.067,.069,.068,inline?ink:fabric);
    link(elbow,hand,.059,.066,i%3===2?trim:fabric);
    globe(...hand,.054,.056,.058,inline?black:skin);
    globe(shoulder[0],shoulder[1],shoulder[2],.083,.071,.073,trim);
    if(fine){
      // Four fingers and a thumb past the palm, and a cuff at the wrist.
      const L=hypot(hand[0]-elbow[0],hand[1]-elbow[1],hand[2]-elbow[2]),a=elbow.map((v,k)=>(hand[k]-v)/L);
      const at=(l,f,o)=>[hand[0]+a[0]*l+side*o,hand[1]+a[1]*l,hand[2]+a[2]*l+f];
      for(let k=0;k<4;k++)bit(at(.012,(k-1.5)*.021,.004),at(.071-abs(k-1.4)*.006,(k-1.5)*.019,-.012),.0125,.0125,inline?ink:skin);
      bit(at(-.012,.046,-.006),at(.034,.056,-.022),.013,.013,inline?ink:skin);
      bit(at(-.068,0,0),at(-.046,0,0),.066,.071,trim);
      // Creases inside the elbow.
      for(const k of [-.022,.004,.028])bit([elbow[0]-side*.03,elbow[1]+k,elbow[2]+.058],[elbow[0]+side*.045,elbow[1]+k+.012,elbow[2]+.05],.006,.007,fabric);
    }
  }
}

// Inspect the batch order and fittings without advancing the live course.
const liftAboveCourse=.033;
export function skateFittings(inline,visitor){
  for(const rider of visitors(inline))pose(visitor,rider,inline,true);
}

export function skateDeck(inline){
  const surface=(inline?park:ice).y;
  return {surface,draw:surface+liftAboveCourse};
}

export function skaters({T,scene,site}){
  const inline=site.key==='skatePark',plan=inline?park:ice,group=new T.Group();
  const yaw=site.angle*PI/180,c=cos(yaw),s=sin(yaw);
  group.name=inline?'KP inline skaters':'KP ice skaters';
  group.position.set(site.x,site.y+plan.y+liftAboveCourse,site.z);
  group.rotation.y=-yaw;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const riders=visitors(inline),b=batches(T,group,riders.length,inline?89:36);
  let near;
  let last,settled=false;
  group.visible=false;
  scene.add(group);
  function frame(now,pos){
    const dt=last==null?0:clamp((now-last)*.001,0,.15);
    last=now;
    const x=pos.x-site.x,z=pos.z-site.z;
    const u=c*x+s*z,v=c*z-s*x;
    const still=!!reduced?.matches;
    if(still&&settled){dressUp(u,v,still);return;}
    if(!still){
      const onFloor=abs(pos.y-group.position.y)<1.83;
      advance(riders,dt,onFloor?u:1e4,onFloor?v:1e4);
    }
    b.start();
    for(const rider of riders)pose(b,rider,inline,still);
    b.end();
    dressUp(u,v,still);
    settled=still;
    group.visible=true;
  }
  // The plain set is the far version. Skaters within 20 m also get the
  // rounded parts, and within 6 m the small fittings on medium quality.
  // The PC client dresses the plain set itself.
  function dressUp(u,v,still){
    const low=plainView(),on=[];
    if(!globalThis.__koopActivities)for(const a of riders){
      const [x,z]=a.route.at(a.d),d=hypot(x-u,z-v);
      a.tier=!low&&d<skateNear+(a.tier===2)?2:d<skateFar+(a.tier>0)*2?1:0;
      if(a.tier)on.push(a);
    }
    if(!on.length&&!near)return;
    near??=batches(T,group,riders.length,inline?89:36,true);
    near.start();
    for(const a of on)pose(near,a,inline,still,a.tier===2);
    near.end();
  }
  function dispose(){
    scene.remove(group);
    near?.dispose();
    b.dispose();
  }
  return {frame,dispose};
}
