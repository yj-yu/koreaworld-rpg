// Two mapped bicycle lots in Rajin. One has covered stands, the other
// is a small open parking area. The frame types and colours are estimates
// from street photographs. These are parked objects, not traffic.
import { workshop,footprint } from './north-display-kit.js';
const tau=2*Math.PI,{sin,cos}=Math,both=[-1,1];
const rubber=0x232629,chromium=0xb5bec0,metal=0x606967,leather=0x43382e;
const sea=0x246279,paint=0x28536d;

// Tubes have no end caps. Joins meet under a sleeve, rim or weld.
function tubeKit(T,kit){
  const r=new T.Vector3(),s=new T.Vector3(),along=new T.Vector3();
  return (a,b,w,color,n=3)=>{
    along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    if(Math.abs(along.y)<.85)s.set(0,1,0);else s.set(1,0,0);
    r.crossVectors(along,s).normalize();
    s.crossVectors(r,along);
    const at=(p,j)=>{
      const t=tau*(j+.5)/n,u=.54*w*cos(t),v=.54*w*sin(t);
      return [p[0]+u*r.x+v*s.x,p[1]+u*r.y+v*s.y,p[2]+u*r.z+v*s.z];
    };
    for(let i=0;i<n;i++)kit.face(at(a,i),at(b,i),at(b,i+1),at(a,i+1),color);
  };
}

function* bicycle(kit,tube,style){
  const {box,face}=kit;
  const coat=[0x208276,0x394659,0x722f25][style],silver=style===2?0x929799:chromium;
  const crank=[0,.298,-.112],saddle=[0,.78,-.244],neck=[0,.805,.42];
  const frame=(a,b,w=.033,c=coat)=>tube(a,b,w,c);
  // The two rubber beads are joined by a tread. The opening remains
  // visible even from the end of the row, including between the spokes.
  for(const d of both){
    const z=d*.543,h=.349;
    const wheel=(a,r,x=0)=>[x,h+r*cos(a),z+r*sin(a)];
    const N=18;
    for(let j=0;j<N;j++){
      const a=j*tau/N,b=(j+1)*tau/N;
      face(wheel(a,h,-.022),wheel(a,h,.022),wheel(b,h,.022),wheel(b,h,-.022),rubber);
      for(const k of both){
        face(wheel(a,h,.022*k),wheel(b,h,.022*k),wheel(b,.306,.018*k),wheel(a,.306,.018*k),rubber);
      }
      if(j%2===0){
        face(wheel(a,.317),wheel(a+.041,.317),wheel(a+Math.PI,.317),wheel(a+Math.PI+.041,.317),silver);
      }
    }
    for(let j=0;j<10;j++){
      const a=j*.266-(d<0?1.69:1.31),b=a+.266;
      face(wheel(a,.374,-.033),wheel(b,.374,-.033),wheel(b,.374,.033),wheel(a,.374,.033),silver);
    }
    for(const k of both){
      const end=[k*.042,h,z];
      frame(end,d<0?saddle:neck,.024,d<0?coat:silver);
      if(d<0){
        frame(end,crank,.024);
        frame(end,[k*.087,.767,-.73],.016,silver);
      }
    }
    frame([-.064,h,z],[.064,h,z],.045,metal);
    const q=wheel(style+.8,.236);
    box(...q,.021,.044,.069,0xe1a342);
    yield;
  }
  frame(crank,saddle,.046);
  frame(crank,neck,.048);
  if(style===1)frame(saddle,neck,.043);
  else frame([0,.476,-.16],neck,.03);
  frame(saddle,[0,.875,-.272],.031,silver);
  frame(neck,[0,1.053,.353],.032,silver);
  // The saddle narrows at its nose.
  box(0,.877,-.294,.179,.073,.128,leather);
  box(0,.881,-.196,.081,.05,.12,leather);
  for(const k of both){
    frame([0,1.053,.353],[k*.212,1.097,.31],.027,silver);
    frame([k*.206,1.097,.313],[k*.303,1.091,.234],.041,rubber);
    const foot=[.1*k,.296+k*.106,-.112+k*.102];
    frame([.08*k,.296,-.112],foot,.023,silver);
    box(...foot,.089,.024,.063,rubber);
  }
  // Chain guard, lamp, luggage carrier and red tail reflector.
  box(.059,.34,-.303,.046,.097,.534,metal);
  box(0,.687,.607,.086,.074,.078,metal);
  box(0,.687,.653,.067,.057,.017,0xece5c1);
  for(const k of both)frame([.089*k,.771,-.791],[.089*k,.771,-.265],.023,silver);
  for(let i=0;i<4;i++)frame([-.095,.765,-.76+i*.149],[.095,.765,-.76+i*.149],.018,silver);
  box(0,.711,-.796,.061,.067,.025,0xb12315);
  if(style===1){
    box(0,.861,-.554,.334,.175,.356,0xb49f77);
    for(const k of both)box(k*.109,.861,-.554,.019,.184,.373,0x524239);
  }else{
    const rim=(u,d,t)=>[u*(.145+.051*t),.753+.222*t,.612+d*(.101+.043*t)];
    box(0,.749,.612,.298,.022,.215,metal);
    for(const k of both){
      frame(rim(k,1,1),rim(k,-1,1),.02,metal);
      frame(rim(1,k,1),rim(-1,k,1),.02,metal);
      for(let i=-4;i<=4;i++){
        const u=i/4;
        face(rim(u-.04,k,0),rim(u+.04,k,0),rim(u+.04,k,1),rim(u-.04,k,1),metal);
        if(i%2===0)face(rim(k,u-.059,0),rim(k,u+.059,0),rim(k,u+.059,1),rim(k,u-.059,1),metal);
      }
    }
    if(!style)box(0,.838,.61,.247,.151,.17,0x67594a);
  }
}

const coral=0xb75948,milk=0xf3f0dd,blue=0x244065,concrete=0xa9a59a;

// The front fascia turns down around a round window at one end. Divide
// both ellipses at the crown of the opening, so the viewer can see
// straight through the circular reveal. No transparency or cutout map.
function wing({face}){
  const y=1.59,z=4.42,rad=.422,mid=20.024,x=18.03;
  const edge=(a,b,h)=>x+a*Math.sqrt(Math.max(0,1-(h/b)**2));
  const at=(u,h,d=0)=>[u,y+h,z+d];
  const stops=[0];
  for(let i=1;i<=7;i++)stops.push(rad*sin(i*Math.PI/14));
  stops.push(.57,.74,.89,1,1.072,1.112,1.13,1.21,1.355,1.45,1.52,1.55);
  const heights=[...stops.slice(1).reverse().map(h=>-h),...stops];
  const outer=h=>edge(2.81,1.55,h),inner=h=>edge(1.12,1.13,h);
  function side(a,b,curve){
    face(at(curve(a),a),at(curve(b),b),at(curve(b),b,-.31),at(curve(a),a,-.31),milk);
  }
  function stripe(a,b,l,r,d,color){
    const A=at(l(a),a,d),B=at(r(a),a,d),C=at(r(b),b,d),D=at(l(b),b,d);
    if(A[0]===B[0])face(A,C,D,null,color);
    else face(A,B,C,C[0]===D[0]?null:D,color);
  }
  for(let j=1;j<heights.length;j++){
    const a=heights[j-1],b=heights[j],h=Math.max(Math.abs(a),Math.abs(b));
    side(a,b,outer);
    if(h<=1.13)side(a,b,inner);
    for(const d of [0,-.31]){
      if(h<=rad)for(const k of both){
        const hole=t=>mid+k*Math.sqrt(Math.max(0,rad*rad-t*t));
        if(!d)side(a,b,hole);
        stripe(a,b,k<0?inner:hole,k<0?hole:outer,d,coral);
      }else stripe(a,b,inner,outer,d,coral);
    }
    for(const [curve,shift] of [[outer,-.076],[inner,.074]]){
      if(h>1.13&&shift>0)continue;
      stripe(a,b,curve,t=>curve(t)+shift,.012,milk);
    }
  }
  const round=(j,r)=>at(mid+r*cos(j*tau/28),r*sin(j*tau/28),.016);
  for(let i=0;i<28;i++)face(round(i,rad),round(i+1,rad),round(i+1,.497),round(i,.497),milk);
}

// The round window, tapered uprights and paired stripes come from the
// red shelter in Pyongyang. Rajin has a mapped roof but no known colour.
function* canopy(kit,wall){
  const {box,face}=kit;
  box(-.88,2.943,0,39.73,.21,8.49,0x878986);
  box(-.88,3.064,0,39.86,.057,8.53,0xaeb2aa);
  wall(-.88,0,39.86,8.53,3.103,2.749);
  for(const k of both){
    box(-1.347,2.93,4.269*k,38.752,.42,.247,milk);
    box(-1.347,2.933,4.404*k,38.751,.29,.057,coral);
    for(const u of [-19.9,-13.62,-7.34,-1.64,1.64,7.34,13.62,18.55]){
      const z=3.66*k;
      box(u,1.432,z,.183,2.806,.217,milk);
      box(u,.315,z,.273,.553,.286,coral);
      box(u,2.488,z,.191,.059,.233,coral);
      box(u,2.606,z,.191,.059,.233,coral);
      wall(u,z,.27,.29,2.92);
    }
  }
  for(const u of [-19.9,-13.62,-7.34,-1.64,1.64,7.34,13.62,18.55]){
    box(u,2.776,0,.21,.141,8.41,milk);
    box(u+.416,2.802,0,.33,.091,1.74,metal);
    box(u+.416,2.741,0,.262,.062,1.612,0xfff6d9);
  }
  // Two thin portal fins project above the canopy at the crossing.
  for(const d of both){
    const x=d*1.69;
    box(x,1.96,4.162,.313,3.849,.651,milk);
    box(x,1.96,4.492,.222,3.849,.043,coral);
    wall(x,4.162,.315,.71,3.88);
    for(const s of both){
      const a=x+s*.157,b=x+s*.164;
      face([a,3,4.48],[a,3,-2.35],[a,3.47,-2.35],[a,3.88,4.48],milk);
      face([b,3.114,4.471],[b,3.114,-2.31],[b,3.391,-2.31],[b,3.779,4.471],coral);
    }
    box(0,3.38,.73+d*1.43,3.25,.157,.181,milk);
  }
  yield;
  wing(kit);
  yield;
  // Shallow, shuttered ticket booth. Leave the window in the wing open.
  box(17.121,1.292,3.074,3.531,2.51,2.118,coral);
  box(17.12,2.482,3.086,3.754,.211,2.36,milk);
  box(17.12,2.295,3.079,3.671,.095,2.254,coral);
  for(const d of both){
    const z=3.074+d*1.07,x=17.47;
    box(x,1.48,z,2.129,1.176,.118,milk);
    box(x,1.48,z+d*.073,1.993,1.037,.061,0x285257);
    for(const u of [-.5,0,.5])box(x+u,1.48,z+d*.11,.053,1.088,.045,chromium);
    box(x,.909,z+d*.151,2.23,.093,.399,metal);
    box(15.884,1.06,z,.744,2.06,.127,paint);
    box(15.884,1.522,z+d*.076,.581,.89,.065,0x536b72);
    box(16.112,.925,z+d*.13,.042,.28,.063,chromium);
  }
  wall(17.136,3.074,3.606,2.209,2.63);
  wall(19.9,4.266,1.941,.322,3.12);
  box(17.12,.247,4.266,1.831,.416,.311,coral);
}

// Cut the six characters of the bicycle parking sign out of straight
// strokes. The lettering and its cream outline share the building draw.
function letters({box,face}){
  const text=[
    [[1,3,14,3],[8,4,1,19],[7,9,14,18],[18,1,18,23],[18,10,23,10]],
    [[1,2,13,2],[7,3,1,14],[6,7,13,13],[13,7,20,7],[20,1,20,16],[5,16,5,22,20,22]],
    [[2,3,13,3,13,18],[14,11,20,11],[20,1,20,23]],
    [[4,1,4,14,20,14,20,1],[4,8,20,8],[12,14,12,21],[1,21,23,21]],
    [[1,2,13,2,13,10],[7,7,7,14],[1,14,16,14],[18,1,18,17],[18,9,23,9],[4,17,4,22,19,22]],
    [[12,2,3,14],[10,6,21,14],[12,14,12,21],[1,21,23,21]],
  ];
  box(0,2.958,4.584,3.02,.537,.171,milk);
  for(const [i,paths] of text.entries()){
    for(const path of paths)for(let j=2;j<path.length;j+=2){
      const [x,y,u,v]=path.slice(j-2,j+2);
      const a=Math.atan2(v-y,u-x);
      const p=(k,d)=>[.468*(i-2.5)+.015*((k?u:x)-12-1.38*d*sin(a)+(k?1:-1)*cos(a)),
        2.958-.015*((k?v:y)-12+1.38*d*cos(a)+(k?1:-1)*sin(a)),4.681];
      face(p(0,-1),p(1,-1),p(1,1),p(0,1),blue);
    }
  }
}

// A locking rail and three wheel channels. Keep the two public aisles
// and the gaps between adjacent stands open for the player.
function stand(kit,tube,wall,x,z,dir){
  const {box,face}=kit;
  // Behind the tyre, clear of the spokes and the chain guard.
  const rail=z+dir*.958;
  box(x,.047,z,2.46,.016,1.859,0x837e75);
  box(x,.347,rail,2.475,.065,.067,sea);
  for(const k of both)box(x+k*1.183,.241,rail,.078,.431,.089,sea);
  for(const k of [-1,0,1]){
    const u=x+k*.795;
    box(u,.059,z,.22,.016,1.64,0x655e56);
    for(const d of both){
      const a=u+.082*d;
      tube([a,.065,rail-dir*.683],[a,.412,rail-dir*.003],.036,chromium);
      tube([a,.412,rail+dir*.186],[a,.077,rail+dir*.005],.035,metal);
    }
    face([u-.22,.044,z-.939],[u+.22,.044,z-.939],[u+.22,.044,z-.912],[u-.22,.044,z-.912],milk);
  }
  wall(x,z+.034*dir,2.51,1.949,1.18);
}

function* station(T,p,hits,material){
  const {x,z,y,angle,covered}=p,a=angle*tau/360,c=cos(a),s=sin(a);
  const wall=(u,v,w,d,top,low=-.23)=>{
    const floor=y+p.dx*u+p.dz*v;
    const q={x:x+u*c-v*s,z:z+u*s+v*c,y:floor,angle};
    hits.push({...footprint(q,w/2,-d/2,d/2,top),low:floor+low});
  };
  const kit=workshop(T),tube=tubeKit(T,kit);
  const {box}=kit;
  const w=covered?42.22:5.87,d=covered?9.09:4.29;
  box(0,-.084,0,w,.24,d,concrete);
  const stands=[];
  if(covered){
    yield* canopy(kit,wall);
    letters(kit);
    for(const k of both){
      // Five racks at the back and three by the street. Leave the
      // crossing and ticket window clear.
      const centers=k<0?[-16.18,-4.51,4.48,10.27,16.12]:[-9.79,-4.51,10.27];
      for(const u of centers)stands.push([u,k*2.54,k]);
      box(0,.044,k*1.29,40.84,.014,.062,0xe8dfc8);
    }
    for(let i=-10;i<=10;i++)box(i*1.952,.039,0,.018,.005,d,0x857e77);
  }else{
    for(const k of both)stands.push([k*1.365,-.739,-1]);
    for(const k of both){
      box(0,.048,k*1.946,5.64,.019,.087,milk);
      box(k*2.753,.046,0,.084,.018,3.85,milk);
    }
  }
  yield;
  for(const [i,place] of stands.entries()){
    stand(kit,tube,wall,...place);
    if(i%3===2)yield;
  }
  yield;
  const body=new T.Mesh(kit.finish(),material);
  body.name='KP cycle parking';body.position.set(x,y,z);body.rotation.y=-a;
  // Shear the entire assembly onto the local grade once. This keeps
  // posts vertical, with tyres and locking rails on a common plane.
  body.updateMatrix();
  body.matrix.multiply(new T.Matrix4().set(1,0,0,0,p.dx,1,p.dz,0,0,0,1,0,0,0,0,1));
  body.matrixAutoUpdate=false;
  body.receiveShadow=true;
  return {body,stands};
}

export function createScenery({T,scene,collider,sites}){
  const hits=[],meshes=[];
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  let closed=false,bikes;
  function* build(){
    const kit=workshop(T),tube=tubeKit(T,kit);
    for(let i=0;i<3;i++){
      kit.place((i-1)*.795,.069,[.034,-.03,0][i],[3,-1.8,.73][i]);
      yield* bicycle(kit,tube,i);
      yield;
    }
    bikes=kit.finish();
    yield;
    const obj=new T.Object3D();
    for(const p of sites){
      const {body,stands}=yield* station(T,p,hits,material);
      const row=new T.InstancedMesh(bikes,material,stands.length);
      row.name='KP parked bicycles';
      for(const [i,[x,z,k]] of stands.entries()){
        obj.position.set(x,0,z);
        obj.rotation.y=k>0?Math.PI:0;
        obj.updateMatrix();row.setMatrixAt(i,obj.matrix);
        row.setColorAt(i,new T.Color([0xf9ffeb,0xe4e9ff,0xffdcbc,0xf7feff][i%4]));
      }
      row.receiveShadow=true;
      row.computeBoundingSphere();
      body.add(row);
      meshes.push(body);
    }
    for(const body of meshes)scene.add(body);
    collider?.addExtra(hits);
  }
  // Cut the first visit into wheel, frame and shelter work. A player
  // can leave while the shared frame queue still holds this iterator.
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source-only clients */ }
  return {ready,dispose(){
    if(closed)return;
    closed=true;
    job.return();
    if(meshes.length)collider?.removeExtra(hits);
    for(const body of meshes){
      scene.remove(body);body.geometry.dispose();body.children[0].dispose();
    }
    meshes.length=0;
    bikes?.dispose();material.dispose();
  }};
}
