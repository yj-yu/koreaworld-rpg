import { createTrails } from './north-masik-course.js';
import { railKit, fineGraphics, toGeometry, kitMaterial, curve, mat } from '../props-ext/rail-kit.js';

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

const {PI,abs,sin,cos,sqrt,atan2,hypot,ceil,max,min}=Math;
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
const paint={
  red:mat(.38,.034,.021,.3,.1), cream:mat(.76,.7,.55,.4,.05), glass:mat(.022,.034,.045,.06,.3),
  shade:mat(.05,.075,.095,.12,.2), dark:mat(.03,.036,.04,.6,.2), rubber:mat(.012,.013,.014,.85),
  steel:mat(.4,.41,.42,.35,.7), pale:mat(.6,.61,.62,.35,.5), worn:mat(.17,.17,.17,.5,.6),
  seat:mat(.5,.05,.035,.55), back:mat(.27,.032,.022,.55), wood:mat(.3,.17,.075,.65)
};
function grip(k,gondola){
  const {steel,worn,dark,pale}=paint;
  // Clamp jaws round the wire, spring tubes and the guide rollers above.
  k.box(0,-.055,0,.15,.09,.62,worn,.02);
  k.box(-.055,.0,0,.045,.12,.5,steel,.012);
  k.box(.06,.005,0,.05,.13,.5,steel,.012);
  if(gondola){
    for(const z of [-.2,.2]){
      k.rod([.05,.09,z],[.42,.09,z],.036,dark,12);
      if(k.fine)for(let i=0;i<6;i++)k.lathe([.1+i*.05,.09,z],[1,0,0],[[0,.03],[.008,.052],[.024,.052],[.032,.03]],pale,12);
    }
    for(const z of [-.31,.31])k.lathe([.1,.13,z],[1,0,0],[[0,0],[0,.06],[.012,.075],[.05,.075],[.062,.06],[.062,0]],dark,18);
  }
}
function cabin(k){
  const {red,cream,glass,shade,dark,rubber,steel,pale,worn,seat,wood}=paint;
  // Rounded square plan. The sides belly out below the glass and draw in
  // under the roof, as one smooth surface from the floor to the crown.
  const width=curve([[-4.0,.8],[-3.92,.89],[-3.7,.965],[-3.35,.995],[-3.1,1],[-2.5,.985],[-2.1,.955],[-1.96,.93],[-1.86,.86],[-1.79,.68],[-1.76,.4]]);
  const at=(a,y,off=0)=>{
    const s=sin(a),c=cos(a),r=(abs(s)**4.6+abs(c)**4.6)**(-1/4.6),w=width(y)*r+off;
    return [s*w,y,c*w*1.03];
  };
  const N=k.fine?64:32,turn=Array.from({length:N+1},(_,i)=>i/N*2*PI);
  const levels=[-4,-3.96,-3.92,-3.8,-3.7,-3.5,-3.35,-3.26,-3.19,-3.1,-2.9,-2.7,-2.5,-2.3,-2.1,-2.02,-1.96,-1.9,-1.86,-1.82,-1.79,-1.775,-1.76].filter(y=>k.fine||![-3.96,-3.8,-3.5,-2.9,-2.5,-2.3,-1.9,-1.775].includes(y));
  k.grid(turn.map(a=>levels.map(y=>at(a,y))),(_,j)=>{
    const y=levels[j];
    return y<-3.9?dark:y<-3.27?red:y<-3.2?cream:y<-2.13?glass:y<-2.03?shade:cream;
  },{crease:50});
  k.fan(turn.slice(0,N).reverse().map(a=>at(a,-4)),dark);
  k.fan(turn.slice(0,N).map(a=>at(a,-1.76)),cream);
  // Raised strips that follow the shell. The edges return to its surface.
  const strip=(a0,a1,y0,y1,m,h=.018,na=6,ny=10)=>{
    // Coarser strips stand a little further out to clear the coarser shell.
    if(!k.fine){na=ceil(na/2);ny=ceil(ny/3);h=h*1.4+.01;}
    const u=[a0,...Array.from({length:na+1},(_,i)=>a0+(a1-a0)*i/na),a1];
    const v=[y0,...Array.from({length:ny+1},(_,i)=>y0+(y1-y0)*i/ny),y1];
    k.grid(u.map((a,i)=>v.map((y,j)=>at(a,y,i&&j&&i<u.length-1&&j<v.length-1?h:-.01))),m,{crease:30});
  };
  for(let q=0;q<4;q++){
    const c=q*PI/2;
    strip(c+PI/4-.11,c+PI/4+.11,k.fine?-3.24:-3.165,k.fine?-1.98:-2.02,red,.02);
    strip(c-.82,c+.82,-2.03,-1.965,red,.024,18,2);
    strip(c-.82,c+.82,-3.235,-3.175,cream,.026,18,2);
    if(q%2===0)strip(c-.022,c+.022,-3.18,-2.03,rubber,.012);
  }
  k.sides(()=>{
    // Twin sliding leaves, seals, handle and the hinged ski rack.
    const c=PI/2;
    for(const [a,b] of [[c-.6,c-.56],[c+.56,c+.6],[c-.02,c+.02]])strip(a,b,-3.88,-2.04,rubber,.026,2,14);
    strip(c-.6,c+.6,-3.9,-3.86,rubber,.026,14,2);
    for(const d of [-.06,.06])k.tube([at(c+d,-3.02,.02),at(c+d,-2.99,.065),at(c+d,-2.67,.065),at(c+d,-2.64,.02)],.014,pale,7);
    k.box(.93,-3.95,0,.22,.035,1.16,worn,.012);
    k.tube([at(c-.46,-1.985,.055),at(c+.46,-1.985,.055)],.02,steel,7);
    for(const z of [-.79,.79]){
      k.box(1.015,-3.56,z*.92,.1,.34,.24,dark,.025);
      if(k.fine)for(const d of [-.075,0,.075])k.box(1.055,-3.44,z*.92+d,.09,.17,.022,pale,.006);
      k.box(1.055,-3.7,z*.92,.1,.04,.24,dark,.01);
    }
  });
  // Facing benches just behind the end panes, slatted backs above the sill.
  k.ends(()=>{
    strip(-.52,.52,-3.18,-2.86,seat,.004,12,3);
    if(k.fine)for(const y of [-3.07,-2.96])strip(-.52,.52,y-.012,y+.012,wood,.009,12,1);
    strip(-.55,.55,-2.36,-2.335,dark,.01,12,1);
    k.lathe([0,-3.58,1.005],[0,0,1],[[-.02,.17],[.02,.17],[.03,.155],[.024,.15],[.024,0]],i=>i<3?pale:cream,28);
    k.box(0,-3.93,.9,1.1,.09,.12,rubber,.03);
  });
  // Roof hatch, vents, damper plate and the curved hanger.
  k.box(0,-1.745,0,.64,.06,.64,worn,.02);
  k.box(0,-1.7,0,.44,.06,.44,dark,.02);
  for(const x of [-.55,.55])for(let i=0;i<4;i++)k.box(x,-1.765,-.27+i*.18,.24,.04,.09,dark,.012);
  k.sides(()=>k.lathe([.15,-1.67,0],[0,1,0],[[0,.055],[.03,.075],[.06,.055],[.09,.075],[.12,.055],[.12,0]],rubber,14));
  k.box(0,-1.53,0,.44,.05,.2,steel,.015);
  k.tube([[0,-1.55,0],[.04,-1.48,0],[.2,-1.42,0],[.36,-1.34,0],[.445,-1.2,0],[.46,-1.02,0],[.46,-.34,0],[.45,-.12,0],[.4,.02,0],[.29,.08,0],[.05,.08,0]],.06,pale,14);
  k.box(.46,-.78,0,.15,.2,.15,worn,.03);
}
function chair(k){
  const {dark,steel,pale,worn,seat,back,rubber}=paint;
  // Hanger, open tubular frame and two moulded seats with a swing bar.
  k.tube([[.05,.08,-.16],[.3,.08,-.16],[.42,.02,-.16],[.46,-.12,-.16],[.46,-1.1,-.16],[.43,-1.26,-.16],[.3,-1.36,-.16],[.12,-1.41,-.16],[0,-1.42,-.16]],.046,pale,14);
  k.box(.03,.03,-.08,.09,.09,.24,worn,.02);
  k.tube([[-.94,-2.62,.3],[-.94,-2.66,.1],[-.94,-2.66,-.22],[-.94,-2.56,-.33],[-.94,-2.3,-.34],[-.94,-1.7,-.2],[-.93,-1.52,-.17],[-.85,-1.43,-.16],[-.7,-1.42,-.16],[.7,-1.42,-.16],[.85,-1.43,-.16],[.93,-1.52,-.17],[.94,-1.7,-.2],[.94,-2.3,-.34],[.94,-2.56,-.33],[.94,-2.66,-.22],[.94,-2.66,.1],[.94,-2.62,.3]],.036,pale,12);
  k.box(.0,-1.42,-.16,.2,.14,.14,worn,.03);
  for(const z of [-.24,.22])k.rod([-.94,-2.68,z],[.94,-2.68,z],.026,steel,10);
  k.rod([-.93,-2.1,-.32],[.93,-2.1,-.32],.022,steel,10);
  k.sides(()=>{
    const pad=(prof,t,x0,x1,m)=>{
      const xs=[x0,x0+.015,x0+.05,(x0+x1)/2,x1-.05,x1-.015,x1],e=[0,.7,1,1,1,.7,0];
      const ring=xs.map((x,i)=>{
        const mid=prof.map(([y,z],j)=>{
          const a=prof[max(0,j-1)],b=prof[min(prof.length-1,j+1)],l=hypot(b[0]-a[0],b[1]-a[1]);
          return [y,z,(b[1]-a[1])/l,-(b[0]-a[0])/l];
        }),h=t*e[i]*.5;
        return [...mid.map(([y,z,u,v])=>[x,y+u*h,z+v*h]),...mid.slice().reverse().map(([y,z,u,v])=>[x,y-u*h,z-v*h])];
      });
      k.grid(ring.map(r=>r.slice().reverse()),m,{closed:true,crease:60});
    };
    pad([[-2.61,-.3],[-2.63,-.2],[-2.635,0],[-2.62,.2],[-2.605,.32],[-2.625,.38],[-2.67,.4]],.085,.03,.89,seat);
    pad([[-2.47,-.375],[-2.36,-.365],[-2.22,-.35],[-2.08,-.36],[-1.99,-.385]],.075,.03,.89,back);
    for(const x of [.2,.72])k.box(x,-2.5,-.36,.05,.32,.02,worn,.006);
    // Restraint bar lowered, with its foot rests.
    k.tube([[.985,-2.02,-.2],[.985,-2.08,.1],[.985,-2.15,.42],[.96,-2.17,.54],[.88,-2.18,.58],[0,-2.18,.58]],.026,dark,10);
    k.lathe([.93,-2.02,-.2],[1,0,0],[[0,0],[0,.05],[.09,.05],[.09,0]],worn,14);
    k.tube([[.44,-2.18,.58],[.44,-2.55,.62],[.44,-3.02,.66]],.021,steel,8);
    k.rod([.2,-3.05,.66],[.7,-3.05,.66],.026,steel,10);
    for(const x of [.27,.63])k.box(x,-3.07,.66,.17,.05,.13,rubber,.015);
    k.rod([.2,-2.18,.58],[.72,-2.18,.58],.036,rubber,12);
  });
}
// The same outline and colours for carriers more than FAR_M away.
const FAR_M=180, FINE_M=45;
function farCarrier(k,gondola){
  const {red,cream,glass,dark,pale,seat,back}=paint;
  if(gondola){
    const levels=[[-4,.8],[-3.9,.91],[-3.24,1],[-2.08,.95],[-1.9,.9],[-1.76,.4]],N=16;
    const ring=(y,w)=>Array.from({length:N},(_,i)=>{
      const a=-(i+.5)/N*2*PI,s=sin(a),c=cos(a),q=w*(abs(s)**4.6+abs(c)**4.6)**(-1/4.6);
      return [s*q,y,c*q*1.03];
    });
    const rows=levels.map(([y,w])=>ring(y,w));
    k.grid(rows,(i,j)=>i===2&&j%4===1?red:[dark,red,glass,cream,cream][i],{closed:true,crease:50});
    k.fan(rows[0],dark);
    k.fan(rows.at(-1).slice().reverse(),cream);
    k.box(.23,-1.45,0,.5,.12,.12,pale);
    k.box(.46,-.7,0,.12,1.5,.12,pale);
    k.box(.23,.03,0,.5,.12,.4,dark);
    return;
  }
  k.box(.46,-.65,-.16,.09,1.4,.09,pale);
  k.box(.23,-1.38,-.16,.5,.09,.09,pale);
  k.box(.23,.05,-.16,.5,.09,.2,pale);
  k.box(0,-1.42,-.16,1.9,.07,.07,pale);
  k.sides(()=>{
    k.box(.94,-2.05,-.26,.07,1.25,.07,pale);
    k.box(.46,-2.63,.03,.86,.085,.72,seat);
    k.box(.46,-2.23,-.36,.86,.5,.075,back);
    k.box(.48,-2.18,.56,.95,.05,.05,dark);
    k.box(.44,-2.6,.62,.05,.86,.05,pale);
    k.box(.45,-3.05,.66,.5,.05,.13,dark);
  });
}
function carrier(T,gondola,far,fine=false){
  const k=railKit({fine});
  if(far){farCarrier(k,gondola);return toGeometry(T,k.data());}
  grip(k,gondola);
  if(gondola)cabin(k);
  else chair(k);
  return toGeometry(T,k.data());
}
const carrierMaterial=T=>kitMaterial(T,{value:0,gain:1});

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
  // One mesh per level. Each carrier is drawn by the level its own distance
  // asks for, so a full line never shows more than a few detailed cabins.
  const material=carrierMaterial(T),levels={};
  function carriers(level){
    if(levels[level])return levels[level];
    const g=carrier(T,way.gondola,level==='far',level==='fine');
    const mesh=levels[level]=new T.InstancedMesh(g,material,way.count);
    mesh.name=way.key+' carriers'+(level==='near'?'':' '+level);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count=0;
    // All vehicles stay within five metres of a grip on this line.
    // Reuse its extent as they move, also for default camera culling.
    mesh.boundingSphere=bounds.clone();
    mesh.boundingSphere.radius+=5;
    frame.add(mesh);
    return mesh;
  }
  carriers('near');carriers('far');
  group.add(frame);
  const matrix=new T.Matrix4(),result={},step=path.period/way.count;
  const u=cos(angle),v=sin(angle);
  let time=0,last=-1,frozen=false,ax=Infinity,az=Infinity;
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
    if(distance>=1150**2){
      for(const k in levels)levels[k].visible=false;
      last=-1;
      return;
    }
    const detail=distance<FINE_M**2&&fineGraphics();
    // Pause outside this valley, including a hidden tab. Retain the last
    // cabin positions when reduced motion changes in the middle of a run.
    if(still&&frozen&&last>=0&&(x-ax)**2+(z-az)**2<9){last=now;return;}
    if(!still&&last>=0&&!frozen){
      if(now-last<(distance<370**2?1/45:1/14))return;
      time+=clamp(now-last,0,.25);
    }
    last=now;frozen=still;ax=x;az=z;
    for(const k in levels)levels[k].count=0;
    for(let j=0;j<way.count;j++){
      const p=cablePosition(path,time+j*step,result);
      matrix.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z);
      const d=(p.x-x)**2+(p.z-z)**2;
      const mesh=carriers(d>=FAR_M**2?'far':detail&&d<FINE_M**2?'fine':'near');
      mesh.setMatrixAt(mesh.count++,matrix);
    }
    for(const k in levels){
      const mesh=levels[k];
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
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
