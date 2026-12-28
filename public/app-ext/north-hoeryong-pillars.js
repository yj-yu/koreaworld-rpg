// The two star finials at the far side of the Hoeryong square.
// See docs/NORTH_PHOTOS.md#hoeryong-pillars for the camera fit.
// The long inscriptions in the reference do not resolve into text.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {PI,cos,sin,min,max,floor,hypot}=Math;
const offsets=[-23.05,23.05],white=0xffffff;
const cream=0xf1eadb,granite=0xbbb6aa,ash=0x978f84;
const bronze=0x675041,ruby=0x922221,oxide=0x641d1b;
const span=1.721,rise=13.892,shoulder=2.058;
const cut=[4,4,151,246],rough=[4,263,151,239];
const faces=[[290,8,89,494],[389,8,89,494]];

// Oyster-coloured blocks under streaks of rain and old red pigment.
// Draw flecks in two columns, leaving the blank ends visible in the
// photograph. These are traces of colour, not a transcription.
function* stone(T){
  const raster=new Uint8Array(512*512*4);
  let seed=16931;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const level=x=>min(255,max(0,x))|0;
  const pixel=(x,y,r,g,b)=>{
    const i=4*(x+(511-y)*512);
    raster[i]=level(r);raster[i+1]=level(g);raster[i+2]=level(b);raster[i+3]=255;
  };
  const streak=Array.from({length:512},()=>noise()**5);
  for(let j=0;j<512;j++){
    for(let i=0;i<512;i++){
      if(i>485){pixel(i,j,255,255,255);continue;}
      const stone=i<158,coarse=stone&&j>255;
      const j0=stone?j%256:j*.5;
      const w=sin(i*.018+j*.012)*3+sin(j*.078+sin(i*.081)*4);
      const fleck=(noise()+noise()-1)*(coarse?60:31);
      const mica=noise()<.033?noise()*59:0;
      const rim=13*max(0,1-min(256-j0,j0)/13);
      const run=streak[i]*(.5+.5*cos(.023*j+.02*i));
      const q=fleck+w-mica-rim-run*24;
      const tone=stone?(coarse?182:213):226;
      pixel(i,j,tone+q+4,tone+q,tone+q-8);
    }
    if(j%24===23)yield;
  }
  function fleck(x,y,u,v,w,red){
    for(let i=floor(min(x,u)-w);i<=max(x,u)+w;i++){
      for(let j=floor(min(y,v)-w);j<=max(y,v)+w;j++){
        const t=min(1,max(0,((i-x)*(u-x)+(j-y)*(v-y))/((u-x)**2+(v-y)**2)));
        const d=hypot(i-x-(u-x)*t,j-y-(v-y)*t);
        // On the worn faces the red survives in irregular islands.
        const chips=sin(i*.461+j*.641)+cos(j*.53-i*.272)+.7*cos(i*.234+j*.05);
        if(d>=w||chips<-.52||noise()<.094+(.388*d/w)**2)continue;
        const wash=d/w>noise()*.29+.66?35:0;
        const n=wash+noise()*35+max(0,1-chips)*18;
        pixel(i,j,red+n,24+n,21+n);
      }
    }
  }
  for(let span=0;span<2;span++){
    const base=faces[span][0];
    for(let col=0;col<2;col++){
      const x=base+19+32*col;
      const count=span?(col?13:10):(col?7:12);
      const y=col?44:span?105:82;
      for(let j=0;j<count;j++){
        const top=y+j*32.2+noise()*2;
        const tone=86+noise()*27;
        const mark=(u,v,a,b,w)=>fleck(x+u,top+v,x+a,top+b,w,tone);
        const tip=2+noise()*7,tail=23-noise()*3;
        const join=9+noise()*3;
        const breadth=2+noise()*.64;
        // Broken pigment with a few denser patches protected near the edge.
        if(noise()<.57)mark(tip,4,11,3,breadth);
        if(noise()<.85)mark(3,join,15,join-2,2.4);
        if(noise()<.39)mark(tip,5,5,15,2.3);
        if(noise()<.47)mark(12,7,10,16,1.9);
        if(noise()<.45)mark(9,11,5,18,2.6);
        if(noise()<.56)mark(18,3,18,tail-3,2.3);
        else mark(21,7,19,15,2.6);
        if(noise()<.5)mark(18,join+1,23,join,1.9);
        if(noise()<.38)mark(12,15,14,19,1.8);
        if(noise()<.63)mark(tip,19,13,18,breadth);
        if(noise()<.27)mark(10,19,8,24,2.1);
        if(noise()<.69)mark(8,24,tail,22,2.3);
        else mark(15,21,17,24,2.8);
      }
      yield;
    }
  }
  const map=new T.DataTexture(raster,512,512);
  map.colorSpace=T.SRGBColorSpace;
  map.flipY=false;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// Rings across the arris, including the mitres of a projecting cap.
const outline=(x,z,b)=>[[x-b,z],[-x+b,z],[-x,z-b],[-x,-z+b],
  [-x+b,-z],[x-b,-z],[x,-z+b],[x,z-b]];

function course(k,y,h,w,d,c,art,edge=.032,inset=.016){
  const top=y+h;
  const points=t=>outline(w/2-t,d/2-t,edge);
  const outer=points(0),inner=points(inset);
  for(let j=0;j<8;j++){
    const a=(j+1)%8;
    const pt=([x,z],y)=>[x,y,z];
    const l=pt(outer[j],y+inset),r=pt(outer[a],y+inset);
    const m=pt(outer[j],top-inset),n=pt(outer[a],top-inset);
    const face=(p,q,r,s,t,im)=>k.face(p,q,r,s,t,im,.92);
    face(r,l,m,n,c,j%2?null:art);
    face(pt(inner[a],y),pt(inner[j],y),l,r,c,null);
    face(n,m,pt(inner[j],top),pt(inner[a],top),c,null);
    k.face([0,top,0],pt(inner[a],top),pt(inner[j],top),null,c);
    k.face([0,y,0],pt(inner[j],y),pt(inner[a],y),null,ash);
  }
}

function plinth(k,i){
  course(k,-.329,.489,span*2,2.824,ash,rough,.068,.029);
  course(k,.16,.115,3.382,2.81,0xb0a99d,cut);
  k.box(0,.746,0,3.159,.949,2.621,ash);
  for(const s of [-1,1]){
    k.box(1.595*s,.743,0,.069,.893,2.538,granite,rough,.78);
    for(let col=-2;col<=2;col++){
      const paper=i===1&&col===0?cut:rough;
      k.box(col*.642,.743,s*1.315,.633,.931,.072,white,paper,.81);
    }
    if(i===1){
      k.box(0,.765,s*1.362,1.87,.765,.051,ash);
      k.box(0,.765,s*1.391,1.776,.666,.029,white,cut);
    }
  }
  course(k,1.218,.171,3.317,2.775,granite,cut,.05,.027);
  course(k,1.389,.079,2.919,2.536,0xc3bbae,cut,.061,.012);
  course(k,1.468,.432,2.676,2.319,white,cut,.059,.024);
  course(k,1.9,.156,2.816,2.439,0xefeada,cut,.061,.023);
  k.box(0,2.076,0,1.451,.045,1.419,ash);
}

function shaft(k,i){
  const pitch=.744,bottom=shoulder+.039;
  const top=bottom+14*pitch;
  k.box(0,(bottom+top)/2,0,1.37,top-bottom,1.347,granite);
  for(let j=0;j<14;j++){
    const offset=14-j;
    const back=[166,8+31*offset,103,30];
    const face=faces[i],height=face[3]/14;
    const segment=[face[0],face[1]+(13-j)*height,face[2],height];
    const low=bottom+j*pitch;
    for(const s of [-1,1]){
      const c=offset%4===0?0xf6f4ed:white;
      const z=s*.684;
      k.box(.706*s,low+.371,0,.048,.737,1.356,c,cut);
      k.box(.705*s,low+.371,z,.049,.737,.051,cream);
      k.box(.705*s,low+.371,-z,.049,.737,.051,cream);
      k.box(0,low+.371,z,1.354,.737,.049,c,s>0?segment:back,.977);
    }
  }
  course(k,top,.097,1.528,1.495,cream,cut,.041);
  for(const s of [-1,1])for(const z of [-.326,.326]){
    k.barrel(s*.329,z,[[top+.097,.082,bronze],[top+.123,.082,bronze],
      [top+.134,.043,bronze],[top+.224,.045,bronze],[top+.232,.064,bronze],[top+.256,.064]],10);
  }
  return top+.256;
}

function plaque(k,bottom){
  const y=(rise+bottom)/2;
  course(k,bottom,rise-bottom,1.147,1.026,cream,cut,.046,.024);
  for(const s of [-1,1]){
    k.box(0,y,.515*s,1.056,1.03,.026,bronze);
    k.box(0,y,.531*s,1.009,.984,.025,white,cut);
    for(const a of [-1,1])for(const b of [-1,1]){
      k.box(a*.469,y+b*.449,s*.546,.028,.028,.019,ash);
    }
    // A raised five point star. Each fold catches the sky separately.
    const rim=(j,scale,z)=>{
      const a=j*PI/5,r=(j%2? .424:1)*scale;
      return [r*sin(a),y-.027+r*cos(a),s*z];
    };
    const centre=[0,y-.027,.663*s];
    for(let j=0;j<10;j++){
      const p=rim(j,.409,.581),q=rim(j+1,.409,.581);
      k.face(rim(j,.439,.544),rim(j+1,.439,.544),q,p,oxide);
      k.face(centre,p,q,null,j%2?ruby:0xb32f29);
    }
  }
}

function* pillars(k,site,ground,blocks){
  const angle=site.angle*PI/180,c=cos(angle),s=sin(angle);
  for(const [i,t] of offsets.entries()){
    const x=site.x+c*t,z=site.z+s*t;
    const y=ground(x,z);
    k.place(t,y-242,0,0);
    plinth(k,i);
    yield;
    const collar=shaft(k,i);
    yield;
    plaque(k,collar);
    const here={x,y,z,angle:site.angle};
    blocks.push(footprint(here,span,-1.413,1.413,shoulder),
      footprint(here,.733,-.717,.717,rise));
    yield;
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const blocks=[];
  const tx=Math.floor(site.x/1000),tz=Math.floor(site.z/1000);
  let mesh,stopped=false,job;
  function* build(ground){
    const k=workshop(T,512,[503,13,0,0]);
    yield* pillars(k,site,ground,blocks);
    const map=yield* stone(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(k.finish(),material);
    mesh.position.set(site.x,242,site.z);
    mesh.rotation.y=-site.angle*PI/180;
    mesh.name='KP Hoeryong pillars';
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();
    if(!mesh)return;
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
