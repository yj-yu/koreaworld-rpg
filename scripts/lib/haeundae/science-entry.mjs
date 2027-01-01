// Busan National Science Museum. Metres, +x east, +z south. The two
// thresholds, collision, paving and Blender wings use the same local frames.
// https://junglim.com/busan-science-museum/ views 01, 02, 05, 06, 09.
// Dimensions, door count and orientation of the planetarium recess estimated.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {bakeEntryLight} from '../entry-light.mjs';

export const id='busan-national-science-museum';
export const floor=3/64;
const {sin,cos,PI,abs,max,hypot}=Math;
const point=p=>p.map(n=>+n.toFixed(3));
export const DOME=[-64.4,-15.2,14.6];
const wing=(tip,end)=>end.map((n,i)=>(n-tip[i])/hypot(end[0]-tip[0],end[1]-tip[1]));

export function sciencePlan(west,tip,east,left,right) {
  const [w,e]=[west,east].map(end=>wing(tip,end));
  const centre=tip.map((n,i)=>n+37*(w[i]+e[i])/2);
  const yaw=Math.atan2(w[1]-e[1],e[0]-w[0]), orbit=43*PI/180;
  return {
    link:[...left,Math.atan2(left[1]-right[1],right[0]-left[0])],
    length:hypot(left[0]-right[0],left[1]-right[1]),
    tip, sides:[w,e], span:[west,east].map(p=>hypot(p[0]-tip[0],p[1]-tip[1])),
    floor, dome:DOME,
    main:[...centre,yaw], planet:[...DOME.slice(0,2),orbit],
    gate:6.8, canopy:9.6, half:6.6, reveal:6, underside:3.91, cap:4.48,
    slice:10.86, sill:6.36, cheek:4.1, sectors:32,
    forecourt:[-14.4,14.4,0,16.8], court:[-8.8,8.8,10.52,26.4],
    benches:[-12.18,-9.46],
  };
}

export const xy=([x,z,a],u,v)=>[x+cos(a)*u+sin(a)*v,z-sin(a)*u+cos(a)*v];
const frame=(F,[a,b,c,d])=>[[a,c],[b,c],[b,d],[a,d]].map(([u,v])=>point(xy(F,u,v)));

export function thresholds(g,body) {
  const {main,planet,gate,canopy,half,reveal,cap,underside,slice,sectors}=g;
  const coll=[...body];
  const wall=(f,b,h,low)=>coll.push({pts:frame(f,b),h,...(low==null?{}:{low})});
  // Swing the camera under the porch. A single footprint across the front
  // would also push a walker back to the line of the cantilever.
  wall(main,[-half,half,-.1,gate+.10],cap);
  // Include the steel trims projecting 88 mm into each reveal.
  wall(main,[-half,.09-reveal,gate,canopy],cap);
  wall(main,[reveal-.09,half,gate,canopy],cap);
  wall(main,[-half,half,gate,canopy],cap,underside);
  for(const x of g.benches)wall(main,[x-1.04,x+1.04,1.42,2.18],.96);
  // The eye-level curtain leans out sharply. Reserve the first strip for
  // shoulders, then the rising glass above the two walks beside the portal.
  wall(main,[-14.39,14.39,-.2,.72],2.2);
  for(const [u,v] of [[.72,2.45],[2.45,4.7],[4.7,7.1],[7.1,10.8],[10.8,18.42]]){
    const w=14.45-u*.424;
    wall(main,[-w,w,u,v],13,+((u*.619)+1.52).toFixed(2));
  }
  // The shell widens above the door. Cut both profiles back to the jambs
  // so a camera can follow through the recessed entrance.
  for(const [r,h,low] of [[13.24,3.52,null],[14.56,24.2,3.52]]){
    const arc=[];
    for(let j=2;j<=sectors-2;j++){
      const t=j*2*PI/sectors;
      arc.push(point(xy(planet,r*sin(t),r*cos(t))));
    }
    // At eye height the inner faces lean into the opening. The higher
    // ring follows the last visible point of the taper below the soffit.
    const jamb=low==null?3.20:3.04;
    for(const [x,z] of [[-jamb,12.7],[-jamb,slice+.1],[jamb,slice+.1],[jamb,12.7]])
      arc.push(point(xy(planet,x,z)));
    coll.push({pts:arc,h,...(low==null?{}:{low})});
  }
  wall(planet,[-4.8,4.8,slice,14.25],9.8,g.sill-.2);
  wall(g.link,[-8,g.length,-1.35,.18],6.76);
  const plat=[[main,g.forecourt],[planet,g.court]].map(([F,rect])=>({pts:frame(F,rect),slope:[floor,0,0]}));
  return {coll,viewColl:coll.map((_,i)=>i),plat,walkSlope:true};
}

// Warm stone washes and cool window lights share the building's material.
// Photographic night view 09, no texture or light source loaded at runtime.
function illuminate(g,x,y,z,r,a,b){
  if(y<-.3)return [0,0];
  if(r>.97&&a>.70&&b<.50)return [.53,.04];
  if(r>.78&&a>.97&&b>.98)return [.17,.21];
  const [cx,cz,w]=g.main,u=abs((x-cx)*cos(w)-(z-cz)*sin(w)),v=(x-cx)*sin(w)+(z-cz)*cos(w);
  const [px,pz,o]=g.planet,t=abs((x-px)*cos(o)-(z-pz)*sin(o)),d=(x-px)*sin(o)+(z-pz)*cos(o);
  const lobby=(u<6.15&&v>6&&v<7.5&&y<4.1),planet=(t<3.75&&d>10&&d<11.3&&y<6.45);
  const window=a>r*1.38&&b>r*1.7&&r<.20&&a>.045;
  const pool=(x,q)=>Math.exp(-((x/q)**2));
  if(window&&(lobby||planet)){
    // Broad transoms pick up the cold sky, adjacent leaves look into
    // differently lit parts of the hall. Keep rubber seals unlit.
    const high=y>(planet?3.18:2.69);
    const bay=r>.059?.96:r>.048?.30:r>.033?.56:.16;
    const q=bay*(.46+.54*pool(y-2.95,1.6));
    if(high)return [.029+q*.037,.056+q*.109];
    if(planet)return [.012+q*.067,.033+q*.155];
    return [.015+q*.31,.031+q*.14];
  }
  if(y<.16) return [.073*pool(u,7)*pool(v-7,4),.068*pool(t,6)*pool(d-11,5)];
  if(z>28&&y>13&&y<21&&r<.045)return [.44,.17]; // existing name strokes
  if(x<-44&&z<2&&z>-34){
    if(y>8&&b>.6&&a>.58)return [.004,.016*pool(x+69,11)];
    if(t<6&&d>9&&y<8)return [.02,.05];
  }
  if(x<0&&y<10){
    const [dx,dz]=g.sides[0], p=x-g.tip[0], q=z-g.tip[1];
    const side=p*dz-q*dx,k=p*dx+q*dz;
    if(k>38&&k<84&&abs(side)<.10){
      const wash=pool(Math.cos((k-39)*PI/5.21),.47)*pool(y,4.7);
      return [.039*wash,.168*wash];
    }
  }
  if(z>12&&y<14){
    if(window)return [.036*pool(u,7.4),.032*pool(y,8.8)];
    if(u<6.73&&v<10&&y<4.5&&r>.52)return [.076,.059];
    return [.02*pool(u,10),.012*pool(y,10)];
  }
  if(y>22&&v>2)return [.027,.011];
  if(abs(r-.275)<.012&&abs(a-.255)<.013&&abs(b-.188)<.019)return [.18,.021];
  return [.072*pool(y,3.1)*pool(z,34),.004];
}

export function instruments(L,plan) {
  L.everyDevice=true;
  const dir=mkdtempSync(join(tmpdir(),'busan-science-'));
  try{
    const py=resolve(import.meta.dirname,'../../blender/busan_science.py');
    const input=join(dir,'plan.json'),output=join(dir,'triangles.json');
    writeFileSync(input,JSON.stringify(plan));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',py,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for(const [fine,col,...points] of JSON.parse(readFileSync(output,'utf8')))
      if(!(fine?L.d:L.b).pushTri(0,...points,col))throw Error('Invalid science museum face');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
  return (doc,id)=>bakeEntryLight(doc,id+'_panel',(...a)=>illuminate(plan,...a));
}
