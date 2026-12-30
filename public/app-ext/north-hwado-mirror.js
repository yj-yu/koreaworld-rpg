// The brine is only a few centimetres deep. Intersect the sight
// line to each reflected point with that surface. A short strip per
// feature stays in the same draw as the bank. No reflection camera,
// second scene or render target is needed.
const {max,min,cos,sin,PI,hypot}=Math;
const chalk=0xc7c4b3,wood=0x6c6d62,light=0xa6a393;
const water=.037;

export function reflections(k){
  const lines=[];
  let limits=[2.56,28.28,-19.095,-5.501];
  function mark(a,b,w,tone,top=w){
    // Give the fixed sampler two complete triangles before first
    // render. They start below ground and are excluded when frozen.
    k.face([0,-.28,0],[1,-.28,0],[1,-.28,-.23],[0,-.28,-.23],tone,null,.847);
    lines.push({a,b,w,top,limits});
  }
  // Bicycle wheels, frame, basket, rear load and stand.
  const c=cos(-32*PI/180),s=sin(-32*PI/180);
  const bike=(x,h)=>[7.281+c*x,h,-12.773+s*x];
  for(const x of [-.549,.534]){
    const point=i=>bike(x+.323*cos(i*PI/10),.348+.323*sin(i*PI/10));
    for(let i=0;i<20;i++)mark(point(i),point(i+1),.028,wood);
    mark(bike(x,.348),bike(x<0?-.244:.366,x<0?.869:1.114),.035,wood);
  }
  mark(bike(-.56,.344),bike(-.075,.306),.022,wood);
  mark(bike(-.075,.306),bike(.49,.709),.029,wood);
  mark(bike(-.074,.321),bike(-.244,.875),.023,wood);
  mark(bike(.764,.776),bike(.786,1.081),.157,0x90836b,.214);
  mark(bike(-.59,.736),bike(-.593,.989),.187,0x747a71,.211);
  mark(bike(-.25,.029),bike(-.216,.343),.025,wood);
  mark(bike(-.32,.911),bike(-.141,.92),.051,wood);

  for(const n of [-1,1]){
    const z=10.78*n;
    for(const m of [-1,1]){
      limits=[m>0?2.56:-28.26,m>0?28.26:-2.56,n>0?5.48:-19.1,n>0?19.1:-5.48];
      const x=3.551*m,v=z-.317*m;
      mark([x,.001,v],[x,.813,v],.854,chalk,.081);
    }
    limits=[-.389,.389,n>0?4.62:-63,n>0?63:-4.62];
    for(const [i,v] of [10.78,25.26,40.79].entries()){
      const h=2.583+.107*i,d=v*n;
      mark([-.994,.15,d],[-.994,1.22,d],.093,light);
      mark([-.994,1.21,d],[-.994,h,d],.081,wood);
      mark([-1.066,h-.234,d],[.643,h-.234,d],.073,wood);
      mark([-.994,1.063,d],[.38,.151,d],.044,light);
      mark([.465,.186,d],[.465,h-.195,d],.019,wood);
    }
  }

  limits=[2.56,28.28,-19.095,-5.501];
  const first=lines.length,points={};
  const pin=id=>points[id]=[0,0,0];
  const hip=pin('hip'),neck=pin('neck'),hat=pin('hat'),tip=pin('tip'),grip=pin('grip');
  for(const n of [-1,1]){
    const shoe=pin('shoe'+n),knee=pin('knee'+n);
    const shoulder=pin('sleeve'+n),elbow=pin('forearm'+n),hand=pin('grip'+n);
    mark(shoe,knee,.089,0x595b54,.099);
    mark(knee,hip,.101,0x6d6e64,.135);
    mark(shoulder,elbow,.093,0x6d7162,.079);
    mark(elbow,hand,.061,0x887966,.048);
  }
  mark(hip,neck,.214,0x717663,.257);
  mark(neck,hat,.084,0x7d7568,.115);
  mark(tip,grip,.025,0x816749);

  // Joint translations are local to the salt worker. The foot,
  // shoulder, rake and hand positions are shared with the arm solve.
  const ax=cos(112*PI/180),az=sin(112*PI/180);
  function person(p,x,y,z){
    p[0]=5.773+ax*x-az*z;p[1]=y;p[2]=-10.108+az*x+ax*z;
  }
  person(hip,0,.802,-.079);
  for(const n of [-1,1]){
    person(points['shoe'+n],n*.172,.003,n<0?.184:-.234);
    person(points['knee'+n],n*.172,.495,n<0?.235:-.184);
  }
  function pose(joints){
    const copy=(p,j,h=0)=>person(p,j.position.x,j.position.y+h,j.position.z);
    for(const n of [-1,1])for(const part of ['sleeve','forearm','grip']){
      const id=part+n;
      copy(points[id],joints[id]);
    }
    copy(neck,joints.cap,-.087);copy(hat,joints.cap,.218);
    copy(tip,joints.rake);copy(grip,joints.grip1);
  }
  return {lines,first,pose};
}

export function mirror(T,packed,begin,marks){
  const {mesh,first}=packed,g=mesh.geometry,buf=g.attributes.position;
  const eye=new T.Vector3(),prior=new T.Vector3(Infinity,0,0);
  const U=32767/mesh.scale.x,H=32767/mesh.scale.y,V=32767/mesh.scale.z;
  const baked=begin+6*marks.first,all=g.index.count;
  let dirty=true,frozen=false,worker=false,far=true;
  const state=(cold,visible,moved)=>{
    dirty=dirty||moved||cold!==frozen||visible!==worker;
    frozen=cold;worker=visible;
  };
  g.setDrawRange(0,begin);
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    eye.setFromMatrixPosition(camera.matrixWorld);
    mesh.worldToLocal(eye).multiply(mesh.scale);
    if(frozen||eye.y<water+.09||eye.lengthSq()>(far?47:54)**2){
      if(!far)g.setDrawRange(0,begin);
      far=true;return;
    }
    if(!far&&!dirty&&prior.distanceToSquared(eye)<.0001)return;
    prior.copy(eye);far=dirty=false;
    const height=eye.y-water;
    const count=worker?marks.lines.length:marks.first;
    let offset=first*3;
    for(let i=0;i<count;i++){
      const {a,b,w,top,limits}=marks.lines[i];
      const pa=height/(height+a[1]),pb=height/(height+b[1]);
      const ax=eye.x+(a[0]-eye.x)*pa,az=eye.z+(a[2]-eye.z)*pa;
      const bx=eye.x+(b[0]-eye.x)*pb,bz=eye.z+(b[2]-eye.z)*pb;
      const len=max(.001,hypot(bx-ax,bz-az)),u=(bz-az)/len,v=(ax-bx)/len;
      const y=Math.round((.049+(i%17)*.00065)*H);
      for(let j=0;j<4;j++){
        const p=j>=2;
        const r=(p?pb*top:pa*w)*(j===0||j===3?-1:1);
        buf.array[offset++]=Math.round(U*min(limits[1],max(limits[0],(p?bx:ax)+r*u)));
        buf.array[offset++]=y;
        buf.array[offset++]=Math.round(V*min(limits[3],max(limits[2],(p?bz:az)+r*v)));
      }
    }
    buf.clearUpdateRanges();buf.addUpdateRange(first*3,offset-first*3);buf.needsUpdate=true;
    g.setDrawRange(0,worker?all:baked);
  };
  return state;
}
