// Both corners of the avenue in the June 2013 Hoeryong square view.
// See docs/NORTH_PHOTOS.md#hoeryong-roofs. Offsets from the game tile,
// keeping the outlines and ceiling heights of ways 1165368012 and 13.
import { workshop, footprint } from './north-display-kit.js';

const {PI,sin,cos,atan2,hypot,round,max,min,abs}=Math;
export const streetBlocks=[
  {top:9.83122,wall:[[-36.296875,-.375],[-29.796875,6.875],[16.90625,-29.3125],
    [5.09375,-42.375],[-2.5,-36.375],[2.703125,-30.625]]},
  {top:10.0024,wall:[[-3.203125,38.875],[3.296875,46.3125],[43.703125,15.5],
    [49.40625,22],[57.203125,16.125],[44.90625,2.3125]]}
];
const white=0xffffff,zinc=0x649cbe,navy=0x36536d;
const rise=1.684,overhang=.487;

function direction(a,b){
  const x=b[0]-a[0],z=b[1]-a[1],w=hypot(x,z);
  return [x/w,z/w];
}

function outline(wall){
  return wall.map(([x,z],i)=>{
    const [a,b]=direction(wall[(i+5)%6],wall[i]);
    const [u,v]=direction(wall[i],wall[(i+1)%6]);
    const s=overhang/(1+a*u+b*v);
    return [x-s*(b+v),z+s*(a+u)];
  });
}

function ridges(p,y){
  const middle=(i,j)=>[(p[i][0]+p[j][0])/2,(p[i][1]+p[j][1])/2];
  const bend=middle(2,5);
  function hip(i){
    const a=middle(i,i+1),[dx,dz]=direction(a,bend);
    return [a[0]+dx*5.187,a[1]+dz*5.187,y];
  }
  const one=hip(0),two=[...bend,y],three=hip(3);
  return [one,one,two,three,three,two];
}

// A single atlas for blue sheet metal, its dirty folded edge, the
// concrete vent stacks and the much darker strips below their caps.
function* metal(T){
  const pixels=new Uint8Array(512*256*4).fill(255);
  let seed=12219;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<492;i++){
    const drain=random()**6;
    for(let j=0;j<256;j++){
      const n=(random()+random()-1),wash=sin(i*.047+j*.033)+sin(j*.071-i*.101);
      let r,g,b;
      if(j<185){
        const rim=max(0,1-abs(j-172)/22);
        const v=13*n+4*wash-drain*(17+rim*16)-rim*14;
        r=104+v;g=170+v;b=211+v*.84;
      }else{
        const v=33*n+6*wash-drain*21-54*max(0,1-abs(j-197)/16);
        r=189+v;g=183+v;b=165+v;
      }
      const k=4*(i+(255-j)*512);
      pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;
    }
    if((i&31)===31)yield;
  }
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// Points on the sloping sheets use [x,z,y]. Each triangle has a
// horizontal edge, so the collision plane can use the same incline.
const xyz=([x,z,y])=>[x,y,z];
function slope(k,atlas,blocks,site,a,b,c,uv){
  const start=k.count;
  k.face(xyz(a),xyz(b),xyz(c),null,white);
  atlas.push([start,uv(a),uv(b),uv(c)]);
  const high=a[2]>c[2]?a:c;
  const x=site.x+high[0],z=site.z+high[1];
  const [u,v]=direction(a,b);
  const width=abs((c[0]-a[0])*v-(c[1]-a[1])*u);
  const ix=[a,b,c].map(p=>site.x+p[0]);
  const iz=[a,b,c].map(p=>site.z+p[1]);
  blocks.push({x0:min(...ix),x1:max(...ix),z0:min(...iz),z1:max(...iz),
    pts:[ix[0],iz[0],ix[1],iz[1],ix[2],iz[2]],walkableRoof:true,
    low:site.y+high[2]-rise-.193,top:site.y+high[2],
    ridge:[x,z,x+u,z+v,rise,width,0]});
}

function finish(k,atlas){
  const g=k.finish(),uv=g.attributes.uv;
  for(const [i,a,b,c] of atlas){
    uv.setXY(i,...a);uv.setXY(i+1,...b);uv.setXY(i+2,...c);
  }
  return g;
}

function fold(k,a,b,width,h,edge=0x4a7999,light=0x94c6da){
  const [u,v]=direction(a,b);
  const lip=([x,z,y],i)=>[x-i*v*width,y+(i ? .003 : h),z+i*u*width];
  k.face(lip(a,1),lip(b,1),lip(b,0),lip(a,0),light);
  k.face(lip(a,0),lip(b,0),lip(b,-1),lip(a,-1),edge);
}

// Cut each standing seam at the hip, valley or ridge, keeping its
// small bend where the triangles meet over a tapered wall.
function seams(k,p,q,r,at,step){
  const sides=[[p,q],[q,r],[r,p]].map(([a,b])=>{
    if(at(a)>at(b))[a,b]=[b,a];
    return [at(a),at(b),a,b];
  });
  const l=min(at(p),at(q),at(r)),h=max(at(p),at(q),at(r));
  for(let s=(Math.ceil(l/step-.5)+.5)*step;s<h;s+=step){
    const pair=[];
    for(const [x,z,a,b] of sides)if(s>=x&&s<z){
      const t=(s-x)/(z-x);
      pair.push(a.map((v,i)=>v+(b[i]-v)*t));
    }
    if(pair.length!==2)continue;
    const [a,b]=pair;
    if(hypot(b[0]-a[0],b[1]-a[1])<.051)continue;
    if(a[2]<b[2])fold(k,a,b,.026,.024);
    else fold(k,b,a,.026,.024);
  }
}

function edge(k,a,b){
  const len=hypot(b[0]-a[0],b[1]-a[1]);
  const turn=atan2(b[1]-a[1],b[0]-a[0])*180/PI;
  k.place(a[0],a[2],a[1],turn);
  k.box(len/2,-.135,-.414,len-.08,.111,.847,0xc9c6b5);
  k.box(len/2,-.083,-.081,len-.023,.153,.195,navy);
  k.box(len/2,-.066,.006,len+.019,.114,.068,zinc);
  k.box(len/2,-.016,.018,len+.064,.037,.105,0x88b5ce);
  k.box(len/2,-.219,-.384,len-.701,.112,.145,0xe5e3db);
  const count=round(len/2.6);
  for(let i=0;i<count;i++){
    k.box((i+.5)*len/count,-.166,-.14,.067,.053,.371,0x90969a);
  }
  k.place(0,0,0,0);
}

function sheets(k,atlas,blocks,site,a,b,c,d){
  const [u,v]=direction(a,b);
  const at=p=>(p[0]-a[0])*u+(p[1]-a[1])*v;
  const length=at(b),pitch=length/round(length/.49);
  const start=min(0,at(c),at(d)),range=max(length,at(c),at(d))-start;
  const uv=p=>[(7+472*(at(p)-start)/range)/512,(82+164*(p[2]-a[2])/rise)/256];
  slope(k,atlas,blocks,site,a,b,c,uv);
  seams(k,a,b,c,at,pitch);
  if(c!==d){
    slope(k,atlas,blocks,site,c,d,a,uv);
    seams(k,c,d,a,at,pitch);
  }
  fold(k,a,d,.092,.061,0x386489,0x729fbb);
  edge(k,a,b);
}

function chimney(k,blocks,site,a,b,t,across,top,extra){
  const [u,v]=direction(a,b);
  const x=a[0]+(b[0]-a[0])*t-v*across,z=a[1]+(b[1]-a[1])*t+u*across;
  const angle=atan2(v,u)*180/PI,w=extra?1.244:1.058;
  k.place(x,top,z,angle);
  const h=extra?2.061:1.96;
  k.box(0,h/2,0,w,h,.813,white,[47,193,101,57],.7);
  k.box(0,h-.064,0,w+.147,.099,.926,0x8d8577);
  k.box(0,h+.147,0,w-.098,.308,.606,0x3d4040);
  for(const s of [-1,1]){
    for(let i=-1;i<=1;i++){
      k.box(i*(w/2-.078),h+.159,s*.322,.094,.356,.132,0xa7a092);
    }
    k.box(s*(w/2-.05),h+.15,0,.096,.314,.08,0x746f64);
  }
  k.box(0,h+.345,0,w+.169,.116,.965,0x62605b);
  k.box(0,h+.417,0,w+.24,.041,1.003,0x858989);
  // A short metal flue with a rain hat beside a wider stack.
  if(extra){
    k.barrel(.946,0,[[.08,.125,navy],[1.813,.125,0x606262],[1.91,.107,0x475459],
      [2.471,.107,0x787875],[2.555,.211,0x464b4d],[2.597,.211,0x999799],[2.646,.064]],9);
    const px=site.x+x+.946*u,pz=site.z+z+.946*v,r=.211,pts=[];
    // The rain hat has the same nine sides as the visible flue.
    for(let j=0;j<9;j++){
      const t=atan2(v,u)-j*PI*2/9;
      pts.push(px+r*cos(t),pz+r*sin(t));
    }
    blocks.push({x0:px-r,x1:px+r,z0:pz-r,z1:pz+r,pts,
      low:site.y+top,top:site.y+top+2.597,walkableRoof:true});
  }
  const bounds=footprint({x:x+site.x,z:z+site.z,y:site.y+top,angle},
    (w+.24)/2,-.5015,.5015,h+.4375);
  bounds.walkableRoof=true;
  blocks.push(bounds);
  k.place(0,0,0,0);
}

function* roofs(k,atlas,blocks,site){
  for(const [i,block] of streetBlocks.entries()){
    const low=block.top+.141;
    const rim=outline(block.wall).map(p=>[...p,low]);
    const high=ridges(rim,low+rise);
    for(let j=0;j<6;j++){
      const next=(j+1)%6;
      sheets(k,atlas,blocks,site,rim[j],rim[next],high[next],high[j]);
      yield;
    }
    fold(k,high[0],high[2],.148,.063);
    fold(k,high[2],high[3],.148,.063);
    for(let j=0;j<5;j++){
      const side=(i?-1:1)*(j%2?-1.47:1.32);
      chimney(k,blocks,site,high[0],high[2],.072+j*.207,side,low,j===3);
    }
    chimney(k,blocks,site,high[2],high[3],.594,i?1.68:-1.54,low,true);
    yield;
  }
}

export function createScenery({T,scene,sites:[site],collider}){
  const blocks=[],atlas=[];
  let mesh;
  function* build(){
    const k=workshop(T,256,[504,9,0,0]);
    yield* roofs(k,atlas,blocks,site);
    const map=yield* metal(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(finish(k,atlas),material);
    mesh.position.set(site.x,site.y,site.z);
    mesh.name='KP Hoeryong roofs';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(blocks);
    atlas.length=0;
  }
  const job=build();
  function run(){
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  }
  return {ready:Promise.resolve().then(run),dispose(){
    job.return();
    if(!mesh)return;
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
