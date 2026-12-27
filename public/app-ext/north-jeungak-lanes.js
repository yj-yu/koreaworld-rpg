// Estimated cart tracks behind Jeungak Market. Points use the market
// axes in metres. The first five lanes lead to the cross street, the
// last one joins it to the south road. None of them carry motor traffic.
import {workshop} from './north-display-kit.js';

const {abs,min,max,hypot,sin,cos,floor,round,PI}=Math;
const tau=2*PI;
const routes=[
  [[-8.591,-65.48],[-5.519,-13.872],[-4.939,-11.47]],
  [[9.441,-75.449],[11.281,-44.996],[12.955,-15.096],[13.908,-11.31]],
  [[24.991,-56.824],[27.703,-21.568],[28.246,-14.364]],
  [[42.497,-54.091],[44.174,-35.949],[45.707,-18.367]],
  [[58.618,-52.904],[60.646,-38.932],[61.904,-17.446]],
  [[-6.26,-11.46],[-4.939,-11.47],[13.908,-11.31],[28.246,-14.364],[45.707,-18.367],[61.904,-17.446],[63.52,-17.38]],
  [[13.908,-11.31],[14.46,9.68]]
];

function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// A long tile of compact earth and another of foot-worn dirt.
// No tread on the strips between the gates and the front steps.
function* dirt(T){
  const data=new Uint8Array(512*192*4),rand=random(922);
  for(let i=0;i<512;i++){
    const t=i*tau/512;
    const wander=.036*sin(t)+.018*sin(3*t+.36);
    const gap=.446+.016*cos(2*t);
    const ridge=.049*sin(2*t-.97)+.057*cos(t*5)+.039*cos(t*9);
    for(let j=0;j<192;j++){
      const foot=j>118;
      const u=foot?(j-153.5)/29:(j-57.5)/56;
      const d=abs(u-wander);
      const grain=rand()-.5;
      const edge=.912+ridge*(u>0?1:-1)+.158*grain;
      const q=4*(j*512+i);
      if(i>=498&&j>=184){
        data.fill(255,q,q+4);
        continue;
      }
      if(d>min(edge,.994)||j>=184)continue;
      const smooth=foot?1-d*d:max(0,1-abs(d-gap)*6);
      const trace=foot?0:max(0,1-abs(d-gap+.007*sin(4*t))*25);
      const fringe=max(0,min(1,(d-.67)*4+.5*grain));
      const damp=cos(14*u+2*t)+.52*sin(32*u+7*t)+.82*cos(13*t-8*u);
      const grit=grain*(33-17*smooth)+(rand()<.024?93*grain:0);
      const tint=grit+4.2*damp+smooth*23-27*trace-16*fringe;
      data[q]=min(255,197+tint-27*fringe);
      data[q+1]=166+tint-9*fringe;
      data[q+2]=max(0,129+tint-19*fringe);
      data[q+3]=255;
    }
    if(i%32===31)yield;
  }
  const map=new T.DataTexture(data,512,192);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.wrapS=T.RepeatWrapping;map.repeat.x=16;map.needsUpdate=true;
  return map;
}

// Subdivide each strip at every crossed edge of the ten-metre
// relief grid, including the diagonal between opposite corners.
// Interpolate both texture axes at cuts to keep the ruts continuous.
function project(kit,paint,poly,level,lift,shade){
  for(const axis of [0,1,2]){
    const key=p=>axis===2?p[0]+p[1]:p[axis];
    let low=Infinity,high=-Infinity;
    for(const p of poly){
      const a=key(p);low=min(low,a);high=max(high,a);
    }
    const edge=10*(floor((low+.001)/10)+1);
    if(high<edge+.001)continue;
    const lower=[],upper=[];
    let a=poly[poly.length-1],da=key(a)-edge;
    for(const b of poly){
      const db=key(b)-edge;
      if(da*db<0){
        const t=da/(da-db);
        const point=a.map((x,j)=>x+(b[j]-x)*t);
        lower.push(point);upper.push(point);
      }
      if(db<=0)lower.push(b);
      if(db>=0)upper.push(b);
      a=b;da=db;
    }
    project(kit,paint,lower,level,lift,shade);
    project(kit,paint,upper,level,lift,shade);
    return;
  }
  const pts=poly.map(([x,z])=>[x,level(x,z)+lift,z]);
  for(let i=2;i<pts.length;i++){
    const a=pts[0],b=pts[i-1],c=pts[i];
    const area=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(area<.00001)continue;
    kit.face(a,b,c,null,shade);
    for(const k of [0,i-1,i])paint.push(poly[k][2],poly[k][3]);
  }
}

function heading([u,v],[s,t]){
  const d=hypot(s-u,t-v);
  return [(s-u)/d,(t-v)/d,d];
}

// Endpoints of adjoining pieces share the same bevel so no wedge
// of the terrain shows at bends. Cross streets lie above side lanes.
function* lay(k,path,width,offset,lift,foot,finish){
  const directions=path.slice(1).map((p,i)=>heading(path[i],p));
  const edges=path.map(([x,z],i)=>{
    const [a,b]=directions[i?i-1:0];
    const [c,d]=directions[min(i,directions.length-1)];
    const w=width/(1+a*c+b*d);
    return [x,z,(b+d)*w,-(a+c)*w];
  });
  let travel=0;
  const total=directions.reduce((n,d)=>n+d[2],0);
  for(const [i,[,,length]]of directions.entries()){
    const n=Math.ceil(length/1.62);
    const first=edges[i],last=edges[i+1];
    function at(j,f){
      const t=j/n,d=travel+t*length;
      const [x,z,u,v]=first.map((a,q)=>a+t*(last[q]-a));
      const end=finish?min(d,total-d):d;
      const taper=foot||finish===null?1:min(1,.106+max(0,end)*.306);
      const sway=foot? .027*sin(5*d):.044*sin(d*1.2+offset);
      const w=taper*(f*(1+.047*cos(d*1.8-offset))+sway);
      return [x+u*w,z+v*w,(offset+d/(foot?4.234:7.85))/16,
        (foot?153.5+29*f:57.5+56*f)/192];
    }
    for(let j=0;j<n;j++){
      const poly=[at(j,-1),at(j+1,-1),at(j+1,1),at(j,1)];
      const tone=round(251+3.8*cos(offset+.41*travel+j*.56));
      project(k.kit,k.paint,poly,k.level,lift,tone*0x10101);
      if(j%12===11)yield;
    }
    travel+=length;
  }
}

// Keep the grass on the shoulder. Leave gaps at every gate and
// junction, including the verge on the other side of a bend.
function junction(paths,path,a,b){
  for(const other of paths){
    if(other===path)continue;
    const limit=other.foot? .82:1.52;
    for(let j=1;j<other.length;j++){
      const [x,z]=other[j-1],[u,v]=other[j];
      const h=u-x,l=v-z;
      const t=max(0,min(1,((a-x)*h+(b-z)*l)/(h*h+l*l)));
      if((x+t*h-a)**2+(z+t*l-b)**2<limit*limit)return true;
    }
  }
  return false;
}

function rosette(kit,x,y,z,rand){
  const r=rand()*tau;
  for(let j=0;j<6;j++){
    const t=r+j*2.39,h=rand()*.072+.054;
    const w=.039-.0021*j,a=sin(t),b=cos(t);
    const d=.187-j*.013;
    const tip=[x+d*a,y+h*.611,z+d*b];
    const l=[x+.61*d*a-w*b,y+h,z+.61*d*b+w*a];
    const p=[x+.61*d*a+w*b,y+h,z+.61*d*b-w*a];
    const tint=j%2?0x61743a:0x829645;
    kit.face([x,y,z],l,p,null,tint,null,.62);
    kit.face(p,l,tip,null,tint);
  }
}

function banks({kit,level,paths},path,rand,grasses){
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1];
    const [du,dv,d]=heading(path[i-1],path[i]);
    for(const f of [-1,1]){
      const r=f*(grasses?1.33:.927);
      for(let t=.46+rand();t<d-.34;t+=.48+rand()*1.21){
        const dist=r+(rand()-.5)*.231;
        const a=x+t*du+dist*dv,b=z+t*dv-dist*du;
        if(junction(paths,path,a,b))continue;
        if(!grasses){
          const y=level(a,b)+.024;
          const s=.021+rand()*.047,tint=rand()<.5?0x928574:0xb4a084;
          const tip=[a,y+.46*s,b];
          let p=[a+s,y-s*.16,b];
          for(let i=1;i<=5;i++){
            const q=[a+s*cos(i*tau/5),y-s*.16,b+s*.723*sin(i*tau/5)];
            kit.face(p,tip,q,null,tint,null,.64);
            p=q;
          }
          continue;
        }
        if(rand()<.351)rosette(kit,a,level(a,b)-.002,b,rand);
        if(rand()<.09)continue;
        const h=.08+.221*rand();
        for(let j=0;j<7;j++){
          const r=tau*rand(),c=cos(r),s=sin(r);
          const w=.011+.014*rand(),d=h*(.25+.54*rand());
          const p=a+c*.127,q=b+s*.127;
          const y=level(p,q)-.008,top=y+h*(.63+.51*rand());
          const tip=[p+d*c,top,q+d*s];
          const tint=[0x8c9144,0x92984a,0xa1944e,0x6f7c37,0xb8aa6b][floor(5*rand())];
          const stem=(f,t)=>[p+f*s*w+t*c*d,y+(top-y)*(t? .708:0),q-f*c*w+t*s*d];
          const left=stem(-.59,.342),right=stem(.59,.342);
          kit.face(stem(-1,0),stem(1,0),right,left,tint,null,.42);
          kit.face(left,right,tip,null,tint);
        }
      }
    }
  }
}

export function* cartPaths(T,site,level,courts){
  const {x,z,angle}=site,t=angle*PI/180,c=cos(t),s=sin(t);
  const toWorld=([a,b])=>[x+c*a-s*b,z+s*a+c*b];
  const kit=workshop(T,192,[31.5,5,0,0]);
  kit.place(-x,0,-z,0);
  const k={kit,paint:[],level},rand=random(163);
  const ways=routes.map(route=>route.map(toWorld));
  k.paths=ways.slice();
  for(const [i,path]of ways.entries()){
    const across=i===5;
    yield* lay(k,path,across?1.582:1.411,rand(),across? .032:.022,false,i===6?null:across);
    yield;
  }
  for(const [i,[a,b,r,w,d]]of courts.entries()){
    const h=cos(r*PI/180),l=sin(r*PI/180);
    for(const shift of w>14?[-.129,.129]:[i%2?-.051:.06]){
      const at=m=>toWorld([a+w*shift*h-m*l,b+w*shift*l+m*h]);
      const path=[at(1.249),at(d+1.129)];
      path.foot=true;
      k.paths.push(path);
      yield* lay(k,path,.698,rand(),.014,true);
    }
    yield;
  }
  for(const path of ways){
    banks(k,path,rand,false);
    yield;
  }
  const fixed=kit.count;
  for(const path of ways){
    banks(k,path,rand,true);
    yield;
  }
  const g=kit.finish(),uv=g.attributes.uv;
  for(let i=0;i<k.paint.length;i+=2)uv.setXY(i/2,k.paint[i],k.paint[i+1]);
  const cut=g.index.array.indexOf(fixed);
  const map=yield* dirt(T);
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.41});
  const mesh=new T.Mesh(g,mat);
  mesh.position.set(x,0,z);mesh.name='KP Jeungak lanes';
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
  return {mesh,cut};
}
