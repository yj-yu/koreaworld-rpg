// Ryonpho, Hamju. Two openings per garden in the long white walls.
// Distances are local to the bend in the northern street. The wall
// lines, gates and crop beds are estimates from the 2022 photographs.
import { footprint, plotHeight, workshop } from './north-display-kit.js';

const {abs,cos,sin,PI,max,min,round,hypot,floor,ceil}=Math;
export const lanes=[[-86.59,-60.14],[-50.01,-22.79],[-12.74,13.68],[24.55,51.33],[61.81,88.504]];
// Lower and upper fence, path facing the doors.
export const rows=[[5.31,23.31,6.47],[23.31,45.18,43.87],[48.99,70.51,52.34],[70.51,90.87,89.58]];
// Side paths, rear path, lane openings and feet of steps.
// Walk west to east across each of the four rows.
export const plots=[
  [-85.48,-61.62,19.91,14.31,13.89,[-69.09,6.48]],
  [-49.3,-24.27,20.04,14.31,14.31,[-42.44,7.05],[-33.86,7.05]],
  [-11.26,12.2,17.69,14.31,14.73,[-6.61,6.69],[4.25,6.69]],
  [26.03,49.85,19.03,14.31,13.89,[36.98,8.01]],
  [62.64,87.02,20.82,14.31,14.31,[67.95,9.82],[79.9,6.9]],
  [-85.21,-61.62,26.82,34.24,33.82,[-77.86,39.92],[-69.49,39.92]],
  [-48.53,-24.27,28.02,34.24,34.24,[-41.81,41.98],[-34.81,39.79]],
  [-11.26,12.2,25.85,34.24,34.66,[-3.99,43.4],[3.73,40.75]],
  [26.03,49.85,29.09,34.24,33.82,[35.4,41.6],[38.76,41.59]],
  [63.29,87.02,26.73,34.24,34.24,[71.62,40.09],[78.75,38.02]],
  [-85.96,-61.62,66.81,59.75,59.33,[-80.59,52.9],[-69.71,52.9]],
  [-49.11,-24.27,64.05,59.75,59.75,[-39.33,52.93],[-35.59,52.94]],
  [-11.26,12.2,66.46,59.75,60.17,[2.34,53.38]],
  [26.03,49.85,65.64,59.75,59.33,[43.12,53.41]],
  [62.61,87.02,63.55,59.75,59.75,[69.85,53.48],[77.19,53.48]],
  [-85.92,-61.62,75.51,80.69,80.27,[-77.02,86.32],[-72.96,86.32]],
  [-48.9,-24.27,74.9,88,80.69,[-42.78,86.44],[-33.58,86.45]],
  [-11.31,12.2,75.91,80.69,81.11,[-2.82,89.25],[2.12,89.24]],
  [26.03,49.85,74.92,80.69,80.27,[33.23,87.48],[40.11,87.48]],
  [62.61,87.02,74.97,80.69,80.69,[66.86,87.84]],
];

const chalk=0xfaf8ec,cement=0xbdbab1,white=0xffffff;
const grille=[5,5,208,63],leaf=[223,5,92,63],bricks=[325,5,182,63];
const clay=[5,78,190,45],greens=[205,78,158,45],roots=[373,78,132,45];

function sheet(T){
  const pixels=new Uint8Array(512*128*4).fill(255);
  function paint([x,y,w,h],pixel){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const u=(i+.5)/w,v=(j+.5)/h;
      const dust=((i*47+j*261+529+abs(i*j)%517)%29)-14;
      const [r,g,b,a=255]=pixel(u,v,dust);
      const k=((127-y-j)*512+x+i)*4;
      pixels[k]=min(255,r);pixels[k+1]=min(255,g);pixels[k+2]=min(255,b);pixels[k+3]=a;
    }
  }
  const span=u=>abs(u-round(u));
  // Offset holes in three courses. A shaded inner rim gives depth
  // without a separate mesh for each opening.
  paint(grille,(u,v,grain)=>{
    const y=v*3,j=floor(y),x=u*9+(j%2)*.5;
    const a=span(x-.5),b=span(y-.5),r=hypot(a,b*1.24);
    const joint=min(.5-a,.5-b)<.027;
    const t=grain*.56+(r<.33?119:r<.364?221:joint?142:189);
    return [t+1,t+2,t,r<.255&&u>.024&&u<.976?0:255];
  });
  paint(leaf,(u,v)=>{
    const x=span(7*u),y=span(v*2);
    const frame=u<.073||u>.927||v<.089||v>.912;
    const inner=x<.116||abs(v-.411)<.031||abs(x+y-.493)<.071;
    const c=frame?244:x>.075?165:219;
    return [c,c,c-3,frame||inner?255:0];
  });
  paint(bricks,(u,v,d)=>{
    const y=v*4,x=u*9+(floor(y)%2)*.5;
    const c=min(span(x),span(y))<.04?146:217+d+8*cos(floor(x)*4-floor(y));
    return [c+6,c+1,c-14];
  });
  paint(clay,(u,v,d)=>{
    const y=cos(v*PI*8),t=d+12*y+7*sin(24*u+y*.78);
    return [112+t,88+t,66+t];
  });
  paint(greens,(u,v,d)=>{
    const x=span(u*9-.5)*2,y=1-v;
    const cut=.405+Math.sqrt(max(0,1-x*x))*(.486+.091*sin(23*u));
    const t=31*sin(u*138+v*3.4)+d+68*y;
    return [96+t,124+t*.92,48+t*.726,y<=cut&&x<.96?255:0];
  });
  paint(roots,(u,v,d)=>{
    const x=span(7*u-.5),h=v*.114+.037;
    const blade=sin(87*u+3*v)*.256;
    return [102+d,165+d,73+d,abs(x-.24-blade)<h||v>.84?255:0];
  });
  const map=new T.DataTexture(pixels,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Work in the lane grid. Adjacent back gardens share one wall and one
// pair of end posts. Keep both openings clear even on the short lots.
function fences(kit,level,collide,pillars,l,r,t,b,west,east,shared){
  function wall(x,z,u,v,gateA=false,gateB=false){
    const len=hypot(x-u,z-v),dx=(u-x)/len,dz=(v-z)/len;
    const bays=max(1,round(len/3.13));
    collide((x+u)/2,(z+v)/2,len,dz!==0);
    function end(i){
      const a=x+(u-x)*i/bays,b=z+(v-z)*i/bays,h=level(a,b);
      const gate=i===0&&gateA||i===bays&&gateB;
      const w=gate?.292:.221,top=gate?1.196:1.032;
      const id=round(a*1000)+','+round(b*1000);
      if(!pillars.has(id)){
        pillars.add(id);
        kit.box(a,h+top/2-.072,b,w,top+.144,w,chalk,null,.764);
        if(gate)kit.box(a,h+top+.034,b,.363,.068,.363,white);
      }
      return (y,d=0)=>[a-dz*d,h+y,b+dx*d];
    }
    let p=end(0);
    for(let i=1;i<=bays;i++){
      const q=end(i);
      // Render both sides of the concrete sill and coping. A single
      // pierced screen between them keeps the holes aligned in profile.
      function rail(y0,y1,w,c){
        kit.face(p(y0,w),q(y0,w),q(y1,w),p(y1,w),c,null,.726);
        kit.face(q(y0,-w),p(y0,-w),p(y1,-w),q(y1,-w),c,null,.726);
        kit.face(p(y1,w),q(y1,w),q(y1,-w),p(y1,-w),chalk);
      }
      rail(-.16,.276,.083,cement);
      kit.face(p(.275),q(.275),q(.861),p(.861),white,grille,.746);
      rail(.86,.977,.092,chalk);
      p=q;
    }
  }
  if(!shared)wall(l,t,r,t);
  wall(l,b,r,b);
  for(const [x,lane,side] of [[l,west,-1],[r,east,1]]){
    wall(x,t,x,lane-1.154,false,true);
    wall(x,lane+1.154,x,b,true);
    for(const sign of [-1,1]){
      const u=x+.192*side,a=lane+sign*1.154,b=a+sign*.981;
      const y=level(u,a);
      kit.face([u,y+.146,a],[u,y+.146,b],[u,y+.989,b],[u,y+.989,a],white,leaf,.846);
    }
  }
}

// Match the feet of the steps rather than the building centres. Split
// paths into short slabs so the paving follows the relief triangles.
function yard(kit,level,l,r,t,b,front,index,crops){
  const [a,e,rear,west,east,...steps]=plots[index],w=.436;
  const sign=front>rear?1:-1;
  const path=(x,z,height=.032)=>[x,level(x,z)+height,z];
  function pave(x,z,u,v){
    if(u<=x||v<=z)return;
    const across=u-x>v-z,n=ceil(max(u-x,v-z)/3.14);
    for(let k=0;k<n;k++){
      const p=x+(u-x)*k/n,q=x+(u-x)*(k+1)/n;
      const f=z+(v-z)*k/n,g=z+(v-z)*(k+1)/n;
      if(across)kit.face(path(p,v),path(q,v),path(q,z),path(p,z),white,bricks);
      else kit.face(path(x,f),path(x,g),path(u,g),path(u,f),white,bricks);
    }
  }
  // The west passage at the second southern house is too narrow
  // behind the gate. Turn the paving straight towards the front.
  const narrow=index===16;
  pave(a+w,front-w,e-w,front+w);
  pave(narrow?a-w:a+w,rear-w,e-w,rear+w);
  const from=narrow?west:rear;
  pave(a-w,min(front,from)-w,a+w,max(front,from)+w);
  pave(e-w,min(front,rear)-w,e+w,max(front,rear)+w);
  pave(l-.23,west-w,a-w,west+w);
  pave(e+w,east-w,r+.23,east+w);
  for(const [u,v] of steps){
    if(sign*(front-v)>w)pave(u-.62,min(v,front-sign*w),u+.62,max(v,front-sign*w));
  }
  const edge=sign>0?t+.297:b-.297;
  const depth=abs(edge-rear)-w-.09;
  const runs=max(1,round(depth/.671)),parts=6;
  // Six short runs across each rear patch with foot gaps at the
  // middle and ends. Slightly raised soil remains visible in winter.
  for(let i=0;i<parts;i++){
    const x=a+(e-a)*i/parts+(i===3?.28:.06);
    const u=a+(e-a)*(i+1)/parts-(i===2?.28:.06);
    const f=edge+sign*depth;
    const soil=i<3?0xeee5dd:white;
    const A=path(x,edge,.055),B=path(u,edge,.055);
    const C=path(u,f,.055),D=path(x,f,.055);
    kit.face(A,B,C,D,soil,clay);
    for(let j=0;j<runs;j++){
      const z=edge+sign*(j+.48)*depth/runs;
      const type=(index+floor(i/3)+floor(j/3))%3;
      crops.push([x,z,u,type]);
    }
  }
}

function plant(kit,level,[x,z,u,type]){
  const h=type===1?.38:type===2?.314:.254;
  const art=type===1?roots:greens;
  const col=type===2?0xb5db9d:white;
  for(const s of [-1,1]){
    const a=level(x,z),b=level(u,z);
    kit.face([x,a+.023,z-s*.059],[u,b+.023,z-s*.059],
      [u,b+h,z+s*.094],[x,a+h,z+s*.094],col,art,.54);
  }
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const a=origin.angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(origin.x/1000),tz=floor(origin.z/1000),bounds=[];
  const centre=(u,v)=>[origin.x+c*u-s*v,origin.z+s*u+c*v];
  let stopped=false,mesh,job,cut,season,lastDay,growing=true;
  function watch(read){
    if(!read||stopped)return;
    const now=Date.now(),day=floor((now+32400000)/86400000);
    if(season===read&&day===lastDay)return;
    season=read;lastDay=day;
    const k=read(now,origin.lat,origin.y).k;
    growing=k==='summer'||k==='autumn';
    if(mesh)mesh.geometry.setDrawRange(0,growing?mesh.geometry.index.count:cut);
  }
  function* build(north,south){
    const kit=workshop(T,128,[318,74,0,0]),pillars=new Set(),crops=[];
    kit.place(0,0,0,origin.angle);
    function level(u,v){
      const [x,z]=centre(u,v);
      return (z<(tz+1)*1000?north:south)(x,z);
    }
    function collide(u,v,len,side){
      const [x,z]=centre(u,v),y=level(u,v);
      const angle=origin.angle+(side?90:0);
      bounds.push(footprint({x,z,y,angle},len/2+.118,-.13,.13,1.13));
    }
    for(const [i,[t,b,front]] of rows.entries()){
      for(const [j,[l,r]] of lanes.entries()){
        const index=i*lanes.length+j,[,,,west,east]=plots[index];
        fences(kit,level,collide,pillars,l,r,t,b,west,east,i%2);
        yard(kit,level,l,r,t,b,front,index,crops);
        yield;
      }
    }
    const start=kit.count;
    for(const [i,crop] of crops.entries()){
      plant(kit,level,crop);
      if(i%128===127)yield;
    }
    const geo=kit.finish();
    cut=geo.index.array.indexOf(start);
    geo.setDrawRange(0,growing?geo.index.count:cut);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:sheet(T),side:T.DoubleSide,alphaTest:.42});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Ryonpho kitchen gardens';
    mesh.position.set(origin.x,0,origin.z);
    mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  // The relief tile boundary runs through the northernmost row.
  const ready=Promise.all([terrain(tx,tz),terrain(tx,tz+1)]).then(([a,b])=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,a),plotHeight(tx,tz+1,b));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(stopped)return;
    stopped=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
