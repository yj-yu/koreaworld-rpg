// A visual service along an OSM route. Distance is measured on the
// complete two-way loop. The timetable and joint geometry are estimates.
import { service, paint } from './north-transit.js';
const {min,max,hypot,atan2,sin,cos,sqrt,floor}=Math;
const wrap=(x,m)=>x-m*floor(x/m);
function interval(rows,d){
  let a=0,b=rows.length-1;
  while(b-a>1){
    const j=(a+b)>>1;
    if(rows[j][0]<=d)a=j;
    else b=j;
  }
  return a;
}

// Use a curvature speed limit, then sweep backwards for braking and
// forwards for acceleration. Every platform is an exact zero-speed knot.
function timetable({xy,length},platforms){
  const start=platforms[0]/10,stops=new Set(platforms.map(v=>v/10));
  const arc=Array.from(stops);
  for(let d=start+2;d<start+length-.25;d+=2)if(!stops.has(d))arc.push(d);
  arc.push(start+length);
  arc.sort((a,b)=>a-b);
  const speeds=arc.map((d,i)=>{
    if(stops.has(d)||i===arc.length-1)return 0;
    const [a,b]=xy(d-3.5),[x,z]=xy(d),[u,v]=xy(d+3.5);
    const turn=Math.abs(atan2((x-a)*(v-z)-(z-b)*(u-x),(x-a)*(u-x)+(z-b)*(v-z)));
    return min(8.15,sqrt(3.5*1.24/max(.001,turn)));
  });
  for(let i=arc.length-2;i>0;i--)
    speeds[i]=min(speeds[i],sqrt(speeds[i+1]**2+2*1.23*(arc[i+1]-arc[i])));
  for(let i=1;i<arc.length;i++)
    speeds[i]=min(speeds[i],sqrt(speeds[i-1]**2+2*.86*(arc[i]-arc[i-1])));
  const legs=[],inverse=[];
  let duration=0;
  for(let i=0;i<arc.length-1;i++){
    const d=arc[i],v=speeds[i],next=speeds[i+1];
    const t=2*(arc[i+1]-d)/(v+next),a=(next-v)/t;
    legs.push([duration,d,v,a]);
    inverse.push([d,duration,v,a]);
    duration+=t;
    if(!next){
      legs.push([duration,arc[i+1],0,0]);
      duration+=14;
    }
  }
  legs.push([duration,start+length,0,0]);
  inverse.push([start+length,duration,0,0]);
  function distance(t){
    t=wrap(t,duration);
    const [k,d,v,a]=legs[interval(legs,t)],dt=t-k;
    return wrap(d+dt*(v+.5*a*dt),length);
  }
  function timeAt(s){
    s=wrap(s-start,length)+start;
    const [d,t,v,a]=inverse[interval(inverse,s)],ds=s-d;
    return ds<1e-8?t:t+2*ds/(v+sqrt(max(0,v*v+2*a*ds)));
  }
  function opening(t){
    t=wrap(t,duration);
    const i=interval(legs,t),[arrive,,v,a]=legs[i];
    if(a || v)return 0;
    const x=min(1,max(0,(min(t-arrive,legs[i+1][0]-t)-.65)/1.36));
    return x*x*(3-2*x);
  }
  return {duration,distance,timeAt,opening};
}

export function trolleyRoute(data){
  const raw=service(data),{xy,length}=raw;
  const {grade,wire}=data;
  const levels=[],lines=[[],[]];
  for(let i=0;i<grade.length;i+=3)
    levels.push([grade[i]/10,grade[i+1]/100,grade[i+2]/100]);
  levels.at(-1)[0]=length;
  // Two independent conductors follow a common centre spline. The
  // collectors and displayed wire interpolate the very same vertices.
  for(let i=0;i<wire.length;i+=4){
    const s=i===wire.length-4?length:wire[i]/10;
    const [a,b]=xy(s-1.7),[u,v]=xy(s+1.7),k=.29/hypot(u-a,v-b);
    const x=wire[i+1]/100,z=wire[i+2]/100,y=wire[i+3]/100;
    for(const side of [-1,1])
      lines[(side+1)/2].push([s,x+side*(b-v)*k,y,z+side*(u-a)*k]);
  }
  function level(s,side){
    const d=wrap(s,length),i=interval(levels,d),a=levels[i],b=levels[i+1];
    const k=side<0?1:2;
    return a[k]+(b[k]-a[k])*(d-a[0])/(b[0]-a[0]);
  }
  function contact(s,side){
    const d=wrap(s,length),row=lines[side<0?0:1],i=interval(row,d),a=row[i],b=row[i+1];
    const f=(d-a[0])/(b[0]-a[0]);
    return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f];
  }
  // Estimate a rigid body from four tyre contact points. Follow the chord
  // through a curve, keeping the wheelbase fixed on the hairpin turns.
  function pose(s){
    const d=2.7,[a,b]=xy(s-d),[x,z]=xy(s+d),dx=x-a,dz=z-b;
    const al=level(s-d,-1),ar=level(s-d,1),bl=level(s+d,-1),br=level(s+d,1);
    const yaw=-atan2(dz,dx),pitch=atan2((bl+br-al-ar)*.5,hypot(dx,dz));
    const roll=atan2(al+bl-ar-br,3.76);
    const [u,v]=xy(s+5.4);
    const bend=atan2(dx*(v-z)-dz*(u-x),dx*(u-x)+dz*(v-z));
    // Chord midpoints are 4.05 m apart. Inner and outer front tyres
    // point to the same instantaneous turn centre.
    const steer=5.4*bend/4.05;
    return {x:(x+a)*.5,y:(al+ar+bl+br)*.25,z:(b+z)*.5,yaw,pitch,roll,steer,tyres:[al,ar,bl,br]};
  }
  // Roof bases pivot independently. Search behind the moving vehicle for
  // a wire contact at the rod's fixed length, even through terminal turns.
  function pickup(arc,side,foot){
    let lo=2,hi=10,tip;
    for(let j=0;j<13;j++){
      const d=(lo+hi)*.5;
      tip=contact(arc-d,side);
      const r=(tip[0]-foot.x)**2+(tip[1]-foot.y)**2+(tip[2]-foot.z)**2;
      if(r<6.12**2)lo=d;
      else hi=d;
    }
    return tip;
  }
  return {xy,length,nearest:raw.nearest,...timetable(raw,data.stops),lines,pose,pickup,level,contact};
}

// Intersect both conductors with each supporting cable. A bridge span
// or a two-way street can have four hangers on one crossarm.
export function suspension(data,route){
  const out=[];
  for(let i=0;i<data.spans.length;i+=8){
    const [,x,z,y,u,v,h,k]=data.spans.slice(i,i+8).map(n=>n*.01);
    const dx=u-x,dz=v-z,hooks=[];
    let high=k;
    for(const row of route.lines)for(let j=1;j<row.length;j++){
      const a=row[j-1],b=row[j],ex=b[1]-a[1],ez=b[3]-a[3],det=dx*ez-dz*ex;
      if(Math.abs(det)<.001)continue;
      const g=a[1]-x,f=a[3]-z,d=(g*ez-f*ex)/det,r=(g*dz-f*dx)/det;
      if(r<0||r>=1||d<0||d>1)continue;
      const top=a[2]+(b[2]-a[2])*r;
      high=max(high,top+.52);
      hooks.push([x+dx*d,top,z+dz*d]);
    }
    if(hooks.length)out.push([[x,y,z],[u,h,v],high,hooks]);
  }
  return out;
}

function strokes(T,count){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),count);
  const dir=new T.Vector3(),up=new T.Vector3(0,1,0),col=new T.Color(),o=new T.Object3D();
  mesh.count=0;
  const beam=([x,y,z],[a,b,c],w,colour)=>{
    dir.set(a-x,b-y,c-z);
    o.position.set((x+a)/2,(y+b)/2,(z+c)/2);
    o.scale.set(w,dir.length()+.012,w);
    o.quaternion.setFromUnitVectors(up,dir.normalize());
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count,o.matrix);
    mesh.setColorAt(mesh.count++,col.setHex(colour));
  };
  function finish(){
    mesh.visible=mesh.count>0;
    if(!mesh.visible)return;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  return {mesh,beam,finish};
}

function drop(mesh){
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
}

function catenary(T,lines,supports,x,z,pool){
  const spans=[],wire=0x393b3b;
  const dist=([a,,b])=>(a-x)**2+(b-z)**2;
  for(const row of lines)for(let i=1;i<row.length;i++){
    const a=row[i-1].slice(1),b=row[i].slice(1);
    const range=dist(a);
    if(range<680**2)spans.push([a,b,range<185**2?.033:.046,wire]);
  }
  for(const [p,q,h,hooks] of supports){
    if(dist(p)>640**2)continue;
    const at=([u,,v],k=h)=>[u,k,v];
    spans.push([at(p),at(q),.031,wire]);
    for(const b of [p,q]){
      spans.push([at(b,b[1]-.15),at(b,h+.42),.146,0x828c8b]);
      spans.push([at(b,b[1]-.18),at(b,b[1]+.88),.255,0xe0ded1]);
      if(dist(b)<216**2){
        spans.push([at(b,h-.08),at(b,h+.09),.217,0x4c5151]);
        spans.push([at(b,h+.38),at(b,h+.49),.176,0x57605b]);
      }
    }
    for(const a of hooks){
      spans.push([a,at(a),.034,wire]);
      spans.push([at(a,a[1]+.03),at(a,a[1]+.18),.097,0x8b8077]);
    }
  }
  // The visible run changes every 92 m. Keep one set of buffers for
  // the entire visit, including returns through the two terminal turns.
  if(!pool || pool.mesh.instanceMatrix.count<spans.length){
    if(pool)drop(pool.mesh);
    pool=strokes(T,Math.max(1024,spans.length));
  }
  const {mesh,beam,finish}=pool;
  mesh.count=0;
  for(const s of spans)beam(...s);
  finish();
  mesh.name='KP trolley contact wires';
  return pool;
}

export function trolleybus({T,scene,data,cars,decode}){
  const r=trolleyRoute(data),supports=suspension(data,r);
  const {directory,geo}=decode(T,cars);
  const levels=directory.get('body').fine?['near','fine']:['near'];
  const body=Object.fromEntries([...levels,'far'].map(k=>[k,geo(directory.get('body')[k])]));
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    map:paint(T,data.line,false),emissive:0xfff3dc,emissiveMap:paint(T,data.line,true),emissiveIntensity:.25});
  const hamhung=data.city==='함흥시';
  if(hamhung){
    // A small painted body number, as on the photographed 128.
    const c=material.map.image.getContext('2d');
    c.fillStyle='#e1d7b9';c.fillRect(0,384,128,128);
    c.fillStyle='#22446a';c.font='bold 90px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText('128',64,449,110);
  }
  const group=new T.Group(),count=hamhung?8:5,buses=[];
  group.name='KP trolleybus';
  // Wheels and doors follow the level of the body they belong to.
  const fittings=Object.fromEntries(levels.map(k=>{
    const part=(key,n)=>new T.InstancedMesh(geo(directory.get(key)[k]),material,count*n);
    return [k,{wheels:part('wheel',4),doors:part('door',6)}];
  })),moving=levels.flatMap(k=>[fittings[k].doors,fittings[k].wheels]);
  const poles=strokes(T,count*6);
  for(const k of levels){
    fittings[k].wheels.name='KP trolley wheels';
    fittings[k].doors.name='KP trolley doors';
  }
  poles.mesh.name='KP trolley poles';
  for(const mesh of moving)mesh.castShadow=true;
  group.add(...moving,poles.mesh);
  for(let i=0;i<count;i++){
    const mesh=new T.Mesh(body.near,material);
    mesh.name=data.city+' 무궤도전차 '+data.line;
    mesh.visible=false;
    mesh.receiveShadow=true;
    buses.push(mesh);
    group.add(mesh);
  }
  group.visible=false;scene.add(group);
  let phase,elapsed=0,last,wire,ax=Infinity,az=Infinity;
  const part=new T.Object3D(),base=new T.Vector3();
  const rev=Math.round(r.length/(.48*Math.PI*2))*Math.PI*2/r.length;
  function rebuild(x,z){
    if((x-ax)**2+(z-az)**2<92**2)return;
    ax=x;az=z;
    const {miss,arc}=r.nearest(x,z);
    group.visible=miss<655;
    if(!group.visible)return;
    wire=catenary(T,r.lines,supports,x,z,wire);
    if(!wire.mesh.parent)group.add(wire.mesh);
    if(phase==null){
      const stop=data.stops.find(d=>Math.abs(d*.1-arc)<18);
      phase=(stop==null?r.timeAt(arc-7):r.timeAt(stop*.1)-10)-elapsed;
    }
  }
  function instance(mesh,parent){
    part.updateMatrix();
    part.matrix.premultiply(parent);
    mesh.setMatrixAt(mesh.count++,part.matrix);
  }
  function frame(now,pos,skyHour){
    elapsed+=last==null?0:min(.18,max(0,(now-last)*.001));last=now;
    if(!group.visible)return;
    const hour=globalThis.__game?.clockH?.()??12,late=hour<5||hour>23;
    material.emissiveIntensity=Math.abs((skyHour??hour)-12)>6?.86:.24;
    for(const mesh of moving)mesh.count=0;
    poles.mesh.count=0;
    for(let i=0;i<count;i++){
      const m=buses[i],time=phase+elapsed+r.duration*i/count;
      const d=r.distance(time),[a,b]=r.xy(d),s=(pos.x-a)**2+(pos.z-b)**2;
      m.visible=s<425**2&&(!late||i===0||i===3);
      if(!m.visible)continue;
      const p=r.pose(d),near=s<136**2;
      const level=!near?'far':s<45**2&&body.fine?'fine':'near',{wheels,doors}=fittings[level]??{};
      m.geometry=body[level];m.castShadow=near;
      m.position.set(p.x,p.y,p.z);
      m.rotation.set(p.roll,p.yaw,p.pitch,'YZX');
      m.updateMatrix();
      for(const side of [-1,1]){
        base.set(-.84,3.45,side*.36).applyMatrix4(m.matrix);
        const tip=r.pickup(d,side,base),foot=[base.x,base.y,base.z];
        const along=k=>foot.map((v,j)=>v+(tip[j]-v)*k);
        poles.beam(foot,tip,.061,0x20262b);
        if(!near)continue;
        poles.beam(foot,along(.157),.112,0x4f5c62);
        poles.beam(along(.956),tip,.094,0x413c36);
        for(const axle of [-1,1]){
          part.position.set(2.7*axle,.48,.94*side);
          const delta=axle>0?atan2(p.steer,1-side*.94*p.steer/5.4):0;
          part.rotation.set(0,(side<0?Math.PI:0)-delta,-side*rev*d,'YXZ');
          instance(wheels,m.matrix);
          const h=p.tyres[(axle+1)+(side===1?1:0)];
          wheels.instanceMatrix.array[(wheels.count-1)*16+13]=h+.48;
        }
        const angle=1.38*r.opening(time);
        part.rotation.set(0,-side*angle,0);
        for(const x of [-4.32,-.03,4.26]){
          part.position.set(x+side*(.656-.32*cos(angle)),0,1.282-.32*sin(angle));
          instance(doors,m.matrix);
        }
      }
    }
    for(const mesh of moving){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    poles.finish();
  }
  function dispose(){
    if(wire)drop(wire.mesh);
    drop(poles.mesh);
    for(const mesh of moving){
      mesh.geometry.dispose();
      mesh.dispose();
    }
    scene.remove(group);
    for(const k in body)body[k].dispose();
    material.map.dispose();material.emissiveMap.dispose();material.dispose();
  }
  return {frame,rebuild,dispose};
}
