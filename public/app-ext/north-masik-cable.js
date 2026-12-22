import { createTrails } from './north-masik-course.js';

// OSM ways 781582731 (gondola) and 781582730 (double chair).
// [local east, local south, terrain level, cable level] in metres.
// Terminal alignment, platform guides, support heights, sag and speed
// are estimates. The lower line uses the Masik station axes. The short
// line uses the Taehwa terminal axes. See NORTH_PHOTOS.md for sources.
export const cableways=[
  {key:'masikBase',gondola:true,radius:2.39,speed:4.2,count:52,stops:[
    [0.28,-13.11,652.12,656.84],
    [0.28,15.96,652.12,656.84],
    [-1.97,37.05,652.27,668.06],
    [-13.93,162.6,688.65,706.65],
    [-11.05,409.33,770.92,791.92],
    [-11.74,531.6,819.19,836.59],
    [-14.72,652.06,869.76,888.11],
    [-17.22,848.82,937.55,954.15],
    [-19.36,1081.75,1016.51,1033.81],
    [-18.67,1178.33,1046.63,1061.18],
    [-23.4,1347.35,1102.07,1118.67],
    [-25.47,1513.53,1154,1169.9],
    [-25.4,1649.1,1196.12,1214.12],
    [-25.89,1791.65,1220.98,1239.38],
    [-26.29,2168.9,1336.47,1347.65],
    [-26.31,2188.11,1338.94,1347.04],
    [-26.42,2221.15,1338.28,1343],
    [-26.5,2235.54,1338.28,1343]
  ]},
  {key:'masikPeak',gondola:false,radius:2.23,speed:2.45,count:34,stops:[
    [762.8,-147.27,1239.5,1243.84],
    [723.56,-139.77,1231.44,1242.44],
    [627.75,-117.01,1211.98,1224.98],
    [589.61,-106.97,1213.15,1228.75],
    [383.95,-62.55,1245.7,1261.2],
    [340.39,-54.05,1260.87,1273.87],
    [282.59,-42.58,1281.34,1297.94],
    [111.32,-5.67,1333.46,1347.91],
    [25.91,10.94,1338.28,1342.42]
  ]},
];

const {PI,sin,cos,sqrt,atan2,hypot,ceil,max,min}=Math;
const steel=0x949c9c, rim=0xc8caca, charcoal=0x364246, wheel=0xa94634;
const facing=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);
const clamp=(x,l,h)=>max(l,min(h,x));

// The same path drives the line mesh and the grips of the cabins.
// Keep the two tracks separate round each sheave, then slow the gondolas
// down under the station roof. A chair stays attached to its moving line.
export function traceCable({stops,radius,gondola,speed}){
  const last=stops.length-1,curve=[];
  const headings=stops.map((_,i)=>facing(stops[max(0,i-1)],stops[min(last,i+1)]));
  let length=0,period=0;
  function append(x,y,z,yaw,v){
    const prev=curve.at(-1);
    if(prev){
      const span=hypot(prev.x-x,prev.y-y,prev.z-z);
      length+=span;
      period+=2*span/(prev.v+v);
    }
    curve.push({x,y,z,yaw,v,time:period});
  }
  const slow=gondola ? .79 : speed;
  for(const side of [1,-1]){
    const w=side*radius;
    for(let j=0;j<last;j++){
      const p=side>0?j:last-j,q=p+side;
      const a=stops[p],b=stops[q];
      const x=a[0]+w*cos(headings[p]),z=a[1]-w*sin(headings[p]);
      const dx=b[0]+w*cos(headings[q])-x,dz=b[1]-w*sin(headings[q])-z;
      const d=hypot(dx,dz),n=max(4,ceil(d/11));
      const inner=gondola&&(j===0||j===last-1);
      const sag=inner?0:min(8,.000114*d*d);
      for(let k=0;k<n;k++){
        const t=k/n,angle=headings[p]+t*(headings[q]-headings[p]);
        const travel=j===1?t*d:j===last-2?(1-t)*d:Infinity;
        const v=!gondola?speed:inner?slow:min(speed,sqrt(slow*slow+.91*travel));
        append(x+t*dx,a[3]+(b[3]-a[3])*t-4*sag*t*(1-t),z+t*dz,angle+(side<0?PI:0),v);
      }
    }
    const i=side>0?last:0,[x,z,,h]=stops[i],angle=headings[i]+(side<0?PI:0);
    for(let k=0;k<20;k++){
      const yaw=angle-PI*k/20;
      append(x+radius*cos(yaw),h,z-radius*sin(yaw),yaw,slow);
    }
  }
  const start=curve[0];
  append(start.x,start.y,start.z,start.yaw,start.v);
  return {curve,headings,period,length};
}

export function cablePosition(path,seconds,result={}){
  const {curve,period}=path;
  const time=seconds%period;
  let i=0,j=curve.length-1;
  while(j-i>1){
    const k=(i+j)>>1;
    if(time>=curve[k].time)i=k;
    else j=k;
  }
  const a=curve[i],b=curve[j],t=(time-a.time)/(b.time-a.time);
  // Each straight portion has constant acceleration between its end speeds.
  const s=t*(2*a.v+t*(b.v-a.v))/(a.v+b.v);
  result.x=a.x+s*(b.x-a.x);result.y=a.y+s*(b.y-a.y);result.z=a.z+s*(b.z-a.z);
  let dy=b.yaw-a.yaw;
  if(dy>PI)dy-=2*PI;
  if(dy<-PI)dy+=2*PI;
  result.yaw=a.yaw+s*dy;
  return result;
}

// A single local mesh per kind of carrier. The grip follows the wire.
// The hanger bends around the guide rollers and the body stays upright.
function carrier(T,gondola){
  const points=[],colors=[],rgb=new T.Color();
  function quad(a,b,c,d,paint){
    rgb.setHex(paint);
    for(const p of (c===d?[a,b,d]:[a,b,d,b,c,d])){
      points.push(...p);
      colors.push(rgb.r,rgb.g,rgb.b);
    }
  }
  function box(x,y,z,w,h,d,c){
    const ring=(v)=>[[x-w/2,v,z-d/2],[x+w/2,v,z-d/2],[x+w/2,v,z+d/2],[x-w/2,v,z+d/2]];
    const a=ring(y-h/2),b=ring(y+h/2);
    quad(a[0],a[1],a[2],a[3],c);
    quad(b[0],b[3],b[2],b[1],c);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(a[i],b[i],b[j],a[j],c);
    }
  }
  box(0,-.021,0,.19,.16,.74,charcoal);
  if(gondola){
    // Roof vents, metal valance, chamfered panes and twin doors.
    const shape=[[-.78,1.04],[-1,.75],[-1,-.73],[-.72,-1.04],
      [.72,-1.04],[1,-.73],[1,.75],[.78,1.04]];
    function band(y,w,t,m,colors,close=false){
      const lower=shape.map(([x,z])=>[x*w,y,z*w]);
      const upper=shape.map(([x,z])=>[x*m,t,z*m]);
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        quad(lower[i],upper[i],upper[j],lower[j],colors[i%colors.length]);
        if(close){
          const centre=[0,t,0];
          if(t>y)quad(upper[j],upper[i],centre,centre,colors[0]);
          else quad(upper[i],upper[j],centre,centre,colors[0]);
        }
      }
    }
    box(.22,.08,0,.58,.11,.16,rim);
    box(.46,-.72,0,.112,1.62,.12,steel);
    box(.19,-1.52,0,.69,.18,.16,steel);
    box(0,-1.69,0,.2,.29,.23,steel);
    band(-3.83,.94,-4.07,.81,[charcoal],true);
    band(-3.85,.94,-3.28,1,[0xa53428,0xc03c31,0xb93d29,0xaf4233]);
    band(-3.28,1,-3.19,1.012,[0xefe3c4]);
    band(-3.19,1,-2.16,.966,[0x4b626d,0x243743,0x445568,0x3d515d]);
    band(-2.16,.966,-2.02,.95,[0x98b2bf,0x455b64,0x9ab4c6,0x536b76]);
    band(-2.02,.95,-1.9,1,[0x2d383d]);
    band(-1.9,1,-1.76,.87,[0xc8c3b4],true);
    box(0,-1.742,.18,.61,.07,.52,0x605e54);
    for(const s of [-1,1]){
      box(s*.964,-2.61,0,.092,1.17,.063,charcoal);
      box(s*.961,-2.69,.66,.087,1.36,.078,charcoal);
      box(s*.954,-3.5,0,.117,.62,.034,charcoal);
      box(0,-2.63,s*1.012,.052,1.2,.061,charcoal);
      box(s*.69,-2.64,s*1.003,.058,1.19,.064,charcoal);
      box(s*1.034,-3.49,.53,.178,.33,.39,0x303638);
    }
  }else{
    // Double chair. Two seat pans, the open frame and a low foot rail.
    box(.22,.08,-.16,.56,.081,.12,rim);
    box(.46,-.65,-.16,.083,1.48,.092,rim);
    box(0,-1.42,-.16,1.88,.08,.082,rim);
    box(0,-2.24,-.32,1.74,.42,.09,0x8d3129);
    for(const s of [-1,1]){
      box(s*.92,-2.02,-.16,.067,1.24,.086,rim);
      box(s*.445,-2.609,0,.851,.124,.79,0xbc3e31);
      box(s*.9,-2.31,.126,.066,.071,.72,charcoal);
      box(s*.635,-2.63,.615,.048,.96,.053,steel);
      box(s*.637,-3.079,.66,.58,.078,.13,charcoal);
    }
    box(0,-2.16,.574,1.92,.072,.083,charcoal);
    box(0,-2.695,0,1.93,.066,.46,steel);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

function cableStructure(T,group,way,path){
  const rows=[],rotation=new T.Quaternion(),axis=new T.Vector3(0,1,0);
  const c=new T.Vector3(),size=new T.Vector3(),d=new T.Vector3(),mat=new T.Matrix4();
  function beam(x,y,z,u,v,w,width,color,depth=width){
    d.set(u-x,v-y,w-z);
    const length=d.length();
    rotation.setFromUnitVectors(axis,d.normalize());
    c.set((u+x)/2,(v+y)/2,(w+z)/2);
    size.set(width,length+.025,depth);
    rows.push([mat.compose(c,rotation,size).clone(),color]);
  }
  const {curve,headings}=path,{stops,radius,gondola}=way;
  for(let k=1;k<curve.length;k++){
    const a=curve[k-1],b=curve[k];
    beam(a.x,a.y,a.z,b.x,b.y,b.z,gondola ? .064 : .052,charcoal);
  }
  for(let k=0;k<stops.length;k++){
    const [x,z,base,y]=stops[k],yaw=headings[k],u=cos(yaw),v=sin(yaw);
    if(k===0||k===stops.length-1){
      // The two terminals have an exposed red return wheel. Keep spokes and
      // bearing housing above the grips, away from the passenger area.
      for(let i=0;i<24;i++){
        const a=i*PI/12,b=a+PI/12,r=radius-.1;
        const p=x+r*cos(a),q=z+r*sin(a);
        beam(p,y+.16,q,x+r*cos(b),y+.16,z+r*sin(b),.23,wheel);
        if(i%3===0)beam(x,y+.16,z,p,y+.16,q,.143,wheel);
      }
      beam(x,y-.16,z,x,y+.98,z,.68,charcoal);
      if(!gondola){
        beam(x,base-2.6,z,x,y-.18,z,.67,steel);
        beam(x,base-.26,z,x,base+.82,z,.95,0x8c3935);
      }
      continue;
    }
    if(gondola&&(k===1||k===stops.length-2))continue;
    const l=base-2.8,w=radius-.29;
    beam(x,l,z,x,base+1,z,1.37,0x89887d);
    beam(x,base+.98,z,x,y-.57,z,.66,steel);
    beam(x,base+1,z,x,base+2.77,z,.78,k%2?0xbe4b37:0xae352c);
    beam(x-w*u,y-.67,z+w*v,x+w*u,y-.67,z-w*v,.31,steel,.33);
    for(const s of [-1,1]){
      beam(x,y-2.11,z,x+s*w*u,y-.7,z-s*w*v,.151,steel);
      beam(x+s*w*u,y-.77,z-s*w*v,x+s*w*u,y-.17,z-s*w*v,.147,steel);
      const a=x+s*radius*u,b=z-s*radius*v;
      const h=.92,q=x+s*w*u,r=z-s*w*v;
      beam(q-v*h,y-.205,r-u*h,q+v*h,y-.205,r+u*h,.155,charcoal);
      for(const p of [-.77,-.28,.28,.77]){
        const dx=a+v*p,dz=b+u*p;
        beam(dx-s*u*.29,y-.176,dz+s*v*.29,dx+s*u*.16,y-.176,dz-s*v*.16,.224,rim);
      }
    }
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),rows.length);
  const color=new T.Color();
  for(let i=0;i<rows.length;i++){
    mesh.setMatrixAt(i,rows[i][0]);
    mesh.setColorAt(i,color.setHex(rows[i][1]));
  }
  mesh.name=way.key+' cables';
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh.boundingSphere;
}

function lift(T,group,way,site){
  const frame=new T.Group(),angle=site.angle*PI/180;
  frame.name=way.key+' ropeway';
  frame.position.set(site.x,0,site.z);
  frame.rotation.y=-angle;
  const path=traceCable(way);
  const bounds=cableStructure(T,frame,way,path);
  const cabins=new T.InstancedMesh(carrier(T,way.gondola),
    new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),way.count);
  cabins.name=way.key+' carriers';
  cabins.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // All vehicles stay within five metres of a grip on this line.
  // Reuse its extent as they move, also for default camera culling.
  cabins.boundingSphere=bounds.clone();
  cabins.boundingSphere.radius+=5;
  frame.add(cabins);
  group.add(frame);
  const matrix=new T.Matrix4(),result={},step=path.period/way.count;
  const u=cos(angle),v=sin(angle);
  let time=0,last=-1,frozen=false;
  return (pos,now,still)=>{
    const a=pos.x-site.x,b=pos.z-site.z;
    const x=a*u+b*v,z=b*u-a*v;
    let distance=Infinity;
    for(let j=1;j<way.stops.length;j++){
      const [p,q]=way.stops[j-1],[r,s]=way.stops[j];
      const dx=r-p,dz=s-q;
      const t=clamp(((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz),0,1);
      distance=min(distance,(p+t*dx-x)**2+(q+t*dz-z)**2);
    }
    frame.visible=distance<1900**2;
    cabins.visible=distance<1150**2;
    if(!cabins.visible){last=-1;return;}
    // Pause outside this valley, including a hidden tab. Retain the last
    // cabin positions when reduced motion changes in the middle of a run.
    if(still&&frozen){last=now;return;}
    if(!still&&last>=0&&!frozen){
      if(now-last<(distance<370**2?1/45:1/14))return;
      time+=clamp(now-last,0,.25);
    }
    last=now;frozen=still;
    for(let j=0;j<way.count;j++){
      const p=cablePosition(path,time+j*step,result);
      matrix.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z);
      cabins.setMatrixAt(j,matrix);
    }
    cabins.instanceMatrix.needsUpdate=true;
  };
}

export function createScenery(T,group,sites){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const pistes=sites.find(s=>s.pistes)?.pistes;
  const skiing=pistes&&createTrails(T,group,pistes);
  const lifts=[];
  for(const way of cableways){
    const site=sites.find(p=>p.key===way.key);
    if(site)lifts.push(lift(T,group,way,site));
  }
  return (pos,now=performance.now()*.001,season,hour=12)=>{
    const still=!!reduced?.matches;
    for(const update of lifts)update(pos,now,still);
    skiing?.(pos,now,still,season,hour);
  };
}
