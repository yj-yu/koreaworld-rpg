// Around the small pedestal in Raymond Cunningham's June 2013 frame.
// Recover the rake of the staffs and the direction of the wind. The far
// row is a guess. See docs/NORTH_PHOTOS.md#hoeryong-store.
import { workshop, plotHeight } from './north-display-kit.js';

const {PI,sin,cos,hypot,abs,sqrt,min,max,round}=Math;
const tau=PI*2;
const offWhite=0xf8f6df,blue=0x163c86,red=0xc4213d;
const ink=0xd11c31,gold=0xf4bc32,steel=0x50605a;
const star=[];
for(let i=0;i<10;i++){
  const a=i*tau/10,r=i%2?8.88:23.25;
  star.push([r*sin(a),-r*cos(a)]);
}
function inside(x,y,vertices){
  let on=false;
  for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
    const [u,v]=vertices[i],[p,q]=vertices[j];
    if((v>y)!==(q>y)&&x<u+(p-u)*(y-v)/(q-v))on=!on;
  }
  return on;
}

// A 216 by 108 panel gives the two white bands three rows each.
// The middle of the white disc is a third of the way from the pole.
function national(x,y){
  if(y<18||y>=90)return blue;
  if(y<21||y>=87)return offWhite;
  const u=x-72,v=y-54;
  if(u*u+v*v<24*24&&!inside(u,v,star))return offWhite;
  return red;
}

const brush=[[-2.6,30],[2.6,30],[2.6,-16],[4,-19],[3.4,-25],[-1.5,-34],[-1.2,-30],[-3.9,-24],[-4,-19],[-2.6,-16]];
const hoe=[[-25,24],[22,-17],[25,-13],[-21,28]];
const head=[[-34,-9],[-19,-25],[-13,-24],[-14,-19],[-28,-4]];
const handle=[[-27,-13],[-23,-17],[25,24],[21,28]];
function party(x,y){
  const u=x-108,v=y-54;
  if(abs(u)>37||abs(v)>35)return ink;
  if(inside(u,v,brush)||inside(u,v,hoe)||inside(u,v,head)||inside(u,v,handle))return gold;
  // The narrow curved blade and the long handle overlap at the ferrule.
  const x0=u-18,y0=v+1;
  if(u>11&&v<7&&x0*x0+y0*y0<17*17&&
    (x0+.51)**2+(y0-4.28)**2>14.3**2)return gold;
  return ink;
}

function* bunting(T){
  const pixels=new Uint8Array(512*128*4).fill(255);
  for(const [left,dye] of [[4,national],[240,party]]){
    for(let y=-1;y<109;y++){
      for(let x=-1;x<217;x++){
        const i=4*(left+x+512*(127-7-y));
        const col=dye(x+.5,y+.5);
        // Fine selvedges and a double stitched fly.
        const weave=1-.033*((x+y)&1);
        const edge=x===1||x===212||x===214||y===1||y===106;
        const q=weave*(edge?.812:x<4?.94:1);
        for(let t=0;t<3;t++)pixels[i+t]=round(q*(col>>(16-8*t)&255));
      }
      if(y%30===28)yield;
    }
  }
  const texture=new T.DataTexture(pixels,512,128);
  texture.colorSpace=T.SRGBColorSpace;
  texture.generateMipmaps=true;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

// Base, tip, length of fly and pattern for each staff in the fan.
// Stagger the front and back sockets so a free edge can pass a shaft.
const staffs=[
  [[.037,2.822,-.032],[.077,6.734,-.133],1.654,0],
  [[-.689,1.887,-.37],[-1.923,5.727,-1.267],1.563,1],
  [[-.311,1.887,-.528],[-.787,5.975,-2.018],1.582,0],
  [[.262,1.887,-.508],[.734,5.738,-1.493],1.621,1],
  [[.654,1.887,-.316],[1.946,5.546,-1.151],1.562,0],
  [[-1.302,1.488,-.416],[-2.903,4.709,-.626],1.535,0],
  [[1.283,1.488,-.392],[2.879,4.618,-.426],1.51,0],
  [[-1.312,1.489,.59],[-2.433,4.471,1.076],1.47,0],
  [[-.657,1.889,.412],[-1.49,5.296,.507],1.509,1],
  [[-.219,1.888,.551],[-.624,4.998,1.239],1.451,0],
  [[.261,1.888,.571],[.553,5.594,.298],1.574,1],
  [[.66,1.888,.391],[1.423,5.202,1.403],1.48,0],
  [[1.263,1.488,.601],[2.419,4.666,.625],1.52,0],
];

function staff(k,row){
  const [[u,h,v],[x,y,z],span]=row;
  const len=hypot(x-u,y-h,z-v);
  const dx=(x-u)/len,dy=(y-h)/len,dz=(z-v)/len;
  const at=(d,w=0,r=0)=>[x-d*dx+r*cos(w),y-d*dy,z-d*dz+r*sin(w)];
  // The mast tapers towards its cap. A pair of narrow collars holds
  // the sewn sleeve. The base plates sit proud of the stone.
  const profile=[
    [len,.078,0x435049],[len-.102,.073,0x929384],
    [len-.153,.048,steel],[len-.168,.031,0x3f5a56],
    [span*.5+.131,.018,0xb49b70],[span*.5+.104,.027,0xede3b6],
    [span*.5+.08,.021,0x738583],[.126,.019,0xb4a37c],
    [.094,.028,0xd7b35e],[.071,.019,steel],[.011,.018,0xa28044],
    [-.013,.035,0xe4ba60],[-.056,.022,0xd5a64b],
  ];
  for(let i=0;i<7;i++){
    const a=-tau*i/7,b=-tau*(i+1)/7;
    for(let j=0;j<profile.length-1;j++){
      const [d,r,col]=profile[j],[e,s]=profile[j+1];
      k.face(at(d,a,r),at(d,b,r),at(e,b,s),at(e,a,s),col,null,.867);
    }
    k.face(at(-.056,a,.022),at(-.056,b,.022),at(-.102),null,0xe0b964);
  }
  return at;
}

// Integrate each row outwards from the mast. Advancing by its projected
// length shortens the silhouette where a fold runs towards the viewer,
// instead of stretching the weave at the free edge.
const cols=16,rows=7;
function cloth(k,waves,at,row,i){
  const [,,span,pattern]=row;
  const phase=i*2.534;
  const left=pattern?240:4;
  const width=216/cols,height=108/rows;
  const pitch=span/cols;
  function pose(clock){
    const points=[];
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      const [x,y,z]=at(.106+v*span*.5);
      const strip=[[x-.017,y,z]];
      for(let col=1;col<=cols;col++){
        const u=col/cols,along=u*span;
        const roll=sin(phase+u*8.93+v*.682);
        const fall=along*(.087+u*.087+.043*cos(phase))+.009*roll*u;
        const a=phase-u*7.873+v*.924+clock;
        const gust=(.045+.029*v)*u*(2-u);
        const t=y-fall+.352*gust*sin(a+.53);
        const d=z+.072*roll*u+along*(.049+.044*sin(phase))+gust*sin(a);
        const [px,py,pz]=strip[col-1];
        strip.push([px-sqrt(max(0,pitch*pitch-(t-py)**2-(d-pz)**2)),t,d]);
      }
      points.push(strip);
    }
    return points;
  }
  const base=pose(0),shapes=[pose(PI*.5),pose(PI),pose(PI*1.5)];
  function point(col,j){
    const p=base[j][col];
    for(let n=0;n<shapes.length;n++){
      const q=shapes[n][j][col];
      for(let axis=0;axis<3;axis++)waves[n].push(round(32767*(q[axis]-p[axis])));
    }
    return p;
  }
  for(let j=0;j<rows;j++)for(let h=0;h<cols;h++){
    const art=[left+h*width,7+j*height,width,height];
    k.face(point(h,j+1),point(h+1,j+1),point(h+1,j),point(h,j),0xffffff,art,.976);
  }
}

// Four poses around a cycle, including the rest shape. Catmull-Rom
// interpolation keeps the velocity continuous across the last fold.
function wind(weights,phase,gain){
  const section=phase*4/tau;
  const t=section-Math.floor(section),j=Math.floor(section)%4;
  const a=t*t,b=a*t;
  const put=(i,q)=>{
    const target=(i+j)%4;
    if(target)weights[target-1]=q*gain;
  };
  put(3,-.5*t+a-.5*b);
  put(0,1-2.5*a+1.5*b);
  put(1,.5*t+2*a-1.5*b);
  put(2,-.5*a+.5*b);
}

export function createScenery({T,scene,sites:[site],terrain}){
  const {x,z,angle}=site;
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh,stopped=false,job;
  function* build(data){
    const k=workshop(T,128,[502,2,0,0]);
    const poles=[];
    for(const row of staffs){
      poles.push(staff(k,row));
      if(poles.length%3===0)yield;
    }
    const fixed=k.count*3;
    const waves=[[],[],[]];
    for(const [i,row] of staffs.entries()){
      cloth(k,waves,poles[i],row,i);
      if(i%2===1)yield;
    }
    const map=yield* bunting(T),geo=k.finish();
    geo.morphTargetsRelative=true;
    geo.morphAttributes.position=[];
    for(const wave of waves){
      const displacement=new Int16Array(k.count*3);
      displacement.set(wave,fixed);
      geo.morphAttributes.position.push(new T.BufferAttribute(displacement,3,true));
    }
    geo.boundingSphere.radius+=.234;
    geo.boundingBox.expandByScalar(.234);
    const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,map,side:T.DoubleSide});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Hoeryong flags';
    mesh.position.set(x,plotHeight(tx,tz,data)(x,z),z);
    mesh.rotation.y=-angle*PI/180;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(data);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,frame(ms,pos){
    if(!mesh||!pos)return;
    const weights=mesh.morphTargetInfluences;
    const d2=(pos.x-x)**2+(pos.z-z)**2;
    if(d2>109**2||reduced?.matches){
      weights[0]=weights[1]=weights[2]=0;
      return;
    }
    const a=ms*.00421+.523*sin(ms*.00141);
    wind(weights,a,min(1,(109**2-d2)/5700));
  },dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();
    if(!mesh)return;
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
