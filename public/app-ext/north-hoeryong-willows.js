// Weeping trees down both pavements beyond the square. The spacing
// leaves a clear way to the doors in the long walls. For the references
// and the choice of species, see docs/NORTH_PHOTOS.md#hoeryong-willows.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {PI,sin,cos,hypot,abs,min,max,floor,round}=Math;
const tau=2*PI;
const cream=0xece8e0,stucco=0xc6c4bb,bark=0x695644,white=0xffffff;
const swags=[[4,5,141,244],[156,5,141,244],[308,5,141,244]];
const leaves={
  spring:[164,192,82],summer:[92,130,57],autumn:[215,157,52]
};
const latitude=42.439;

function random(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Paint each hanging strand downwards. The centre vein keeps its
// lighter tone through the first spring greens and the autumn ochres.
function* foliage(T){
  const pixels=new Uint8Array(512*256*4),ink=new Uint8Array(456*256);
  const rand=random(317);
  for(let i=0;i<512;i++){
    for(let j=0;j<256;j++){
      const k=4*(512*j+i);
      if(i<456){
        pixels[k]=52;pixels[k+1]=72;pixels[k+2]=33;
      }else if(i<501){
        const n=sin(i*.811+j*.047)*9+(rand()+rand()-1)*41;
        pixels[k]=92+n;pixels[k+1]=74+n;pixels[k+2]=59+n;pixels[k+3]=255;
      }else pixels.fill(255,k,k+4);
    }
    if((i&31)===31)yield;
  }
  for(let i=0;i<3;i++){
    const draw=(x,y,v)=>{
      const u=round(x),w=round(y);
      if(u<6||u>143||w<6||w>247)return;
      const index=(255-w)*456+u+i*152;
      ink[index]=min(255,v);
    };
    for(let j=0;j<21;j++){
      const s=(j%2?-1:1)*(j/23);
      const spread=s*56;
      const depth=(209+rand()*21)*(1-.46*abs(s)**1.63);
      const wave=j*1.891,shine=126+rand()*74;
      const x=t=>74+spread*(1-(1-t)**3)+sin(11*t+wave)*3.8+sin(t*6+i)*9*t;
      for(let y=0;y<depth;y++){
        const t=y/depth,u=x(t);
        draw(u,y+6,80);
        draw(u+.767,y+6,91);
      }
      for(let row=0;row<38;row++){
        const t=.047+.935*(row+.21*rand())/38;
        const x0=x(t),y0=6+depth*t,turn=row%2?-1:1;
        const tilt=(.28+rand()*.616)*turn,width=1.3+1.64*rand(),len=9+rand()*12;
        const light=shine*(.71+.54*rand());
        for(let d=0;d<=len;d++){
          const v=d/len,h=width*sin(PI*v)**.7;
          const centre=x0+tilt*d*(1.22-.51*v);
          for(let q=round(-h);q<=h;q++){
            draw(centre+q,y0+d,q===0?light*1.25:light*(.78+.23*v));
          }
        }
      }
      if(j%5===4)yield;
    }
    // Reserve 1 in the coverage mask for pendulous woody switches.
    // They stay visible when the remaining pixels turn transparent.
    for(let j=-2;j<=2;j++){
      const len=224-9*abs(j)+8*sin(j*6.22+i),d=(j+.055*i)*22.35;
      for(let v=0;v<len;v++){
        const t=v/len;
        const x=74+d*(1-(1-t)**3)+2.3*sin(12*t+j)*t+5*sin(t*5+i)*t;
        draw(x,6+v,1);draw(x+1.11-t*.41,6+v,1);
        if(t<.26)draw(x+1.89,6+v,1);
        if(t>.19&&t<.61){
          const w=(t-.19)*2.375;
          draw(x+(j%2?1:-1)*(7*w+6*sin(w*2.1)),v+6,1);
        }
      }
    }
  }
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  function tint(stage){
    const bare=stage==='bare';
    const [r,g,b]=leaves[stage]||leaves.summer;
    for(let i=0;i<ink.length;i++){
      if(!ink[i])continue;
      const k=4*(i+56*floor(i/456)),v=ink[i]/169;
      if(ink[i]===1){
        pixels[k]=bare?126:101;pixels[k+1]=bare?103:92;pixels[k+2]=bare?80:56;pixels[k+3]=255;
        continue;
      }
      if(bare){
        pixels[k]=99;pixels[k+1]=77;pixels[k+2]=55;pixels[k+3]=0;
        continue;
      }
      pixels[k]=min(255,r*v);pixels[k+1]=min(255,g*v);pixels[k+2]=min(255,b*v);
      pixels[k+3]=255;
    }
    map.needsUpdate=true;
  }
  return {map,tint};
}

// A round kerb, with a small inward return above the soil.
function well(k){
  const section=[[-.137,.544,0x98968d],[.082,.558,stucco],[.311,.596,cream],
    [.367,.61,white],[.384,.585,cream],[.384,.461,stucco],
    [.317,.443,0x856d51],[.268,.435]];
  k.barrel(0,0,section,12);
  k.barrel(0,0,[
    [.258,.232,stucco],[.553,.167,cream],[1.287,.146,bark],
    [2.576,.132,bark],[3.579,.116,bark],[4.447,.088,bark],
    [5.916,.048,bark],[6.475,.014]
  ],8);
}

// Triangular branches taper towards the hanging leaf stems. Each ring
// lies in the vertical plane at right angles to its branch's bearing.
function limb(k,a,b,r,w){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  const len=hypot(dx,dz),ux=dx/len,uz=dz/len;
  const ring=([x,y,z],r)=>[[x,y+r,z],[x-r*uz,y-r*.52,z+r*ux],[x+r*uz,y-r*.52,z-r*ux]];
  const l=ring(a,r),q=ring(b,w);
  for(let j=0;j<3;j++){
    const n=(j+1)%3;
    k.face(l[j],l[n],q[n],q[j],white,[462,12,35,221],.81);
  }
}

function* branches(k,tips){
  well(k);
  const rand=random(176403);
  for(let j=0;j<14;j++){
    const a=j*2.401+rand()*.197,t=j/14;
    const y=2.584+t*3.31,height=y+1.064+rand()*.83;
    const span=(1.91+.408*rand())*(1-.672*t*t);
    const step=(w,turn,h)=>[span*w*cos(a+turn),h,span*w*sin(a+turn)];
    const root=[0,y,0],joint=step(.389,0,y+.748);
    const bow=step(.789,.027,height);
    limb(k,root,joint,.109-.049*t,.071);
    limb(k,joint,bow,.071,.041);
    for(const s of [-1,0,1]){
      const bend=s*(.316+rand()*.38);
      const end=step(s?1.015:1.209,bend,height-(s ? .192 : .47)+rand()*.347);
      const from=s?joint:bow;
      limb(k,from,end,s ? .042 : .037,.014);
      const weight=(1+.41*rand())*(s?1:.88);
      tips.push([end,bend+a,weight,j]);
    }
    if(j%4===3)yield;
  }
}

function swagsAt(k,tips){
  const rand=random(550);
  const outer=[],inner=[];
  for(const [p,angle,width,j] of tips){
    const [x,y,z]=p;
    const fall=min(y-2.386,1.952+.826*rand());
    for(let i=0;i<4;i++){
      const turn=angle+.467+i*PI*.731;
      const dx=cos(turn),dz=sin(turn);
      const w=(.583+rand()*.309)*width;
      const depth=i===3 ? .451 : .753+rand()*.482;
      const swing=(i===3?-.356:.184)+.268*rand();
      const a=fall*depth;
      const upper=i===3 ? .47 : -.011;
      const top=(s)=>[x+s*w*dx,y+upper,z+s*w*dz];
      const low=(s)=>[x+s*w*dx-swing*dz,max(y-a,2.346),z+s*w*dz+swing*dx];
      const col=i===3?0xf6efcd:i===1?0xd7e3c8:white;
      (i<2?outer:inner).push([low(-1),low(1),top(1),top(-1),col,swags[(j+i)%3],.717]);
    }
  }
  for(const quad of outer)k.face(...quad);
  const bare=k.count;
  for(const quad of inner)k.face(...quad);
  return bare;
}

function kerb(x,y,z,s,h){
  const pts=[],r=.593*s;
  for(let j=0;j<12;j++){
    const a=-j*tau/12;
    pts.push(x+r*cos(a),z+r*sin(a));
  }
  return {pts,x0:x-r,x1:x+r,z0:z-r,z1:z+r,low:y-.174,top:y+.485*h};
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000);
  const blocks=[];
  let job,mesh,stopped=false,paint,day,reader,stage='summer',cut;
  function colour(){
    const g=mesh.geometry;
    g.setDrawRange(0,stage==='bare'?cut:g.index.count);
    paint(stage);
  }
  function watch(read,now=Date.now()){
    if(!read||stopped)return;
    const today=floor((now+32400000)/86400000);
    if(reader===read&&day===today)return;
    reader=read;day=today;
    const {k}=read(now,latitude,242);
    if(k===stage)return;
    stage=k;
    if(mesh)colour();
  }
  function* build(ground){
    const k=workshop(T,256,[505,8,0,0]),tips=[];
    yield* branches(k,tips);
    const bare=swagsAt(k,tips);
    const {map,tint}=yield* foliage(T);
    paint=tint;
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.365});
    const g=k.finish();cut=g.index.array.indexOf(bare);
    mesh=new T.InstancedMesh(g,mat,18);
    mesh.position.set(x,242,z);
    mesh.rotation.y=-a;
    mesh.name='KP Hoeryong willows';
    mesh.castShadow=mesh.receiveShadow=true;
    const helper=new T.Object3D(),tone=new T.Color();
    for(let i=0;i<18;i++){
      const u=i<9?-15.714:16.796;
      const v=-19.719-i%9*6.64-(i<9?0:1.173);
      const px=x+c*u-s*v,pz=z+s*u+c*v,y=ground(px,pz);
      const h=1+.103*sin(i*2.044),w=1+.081*cos(i*7.741);
      helper.position.set(u,y-242,v);
      helper.scale.set(w,h,w);helper.rotation.y=i*2.418;
      helper.updateMatrix();mesh.setMatrixAt(i,helper.matrix);
      mesh.setColorAt(i,tone.setHex([white,0xe8eedb,0xf4ecd6,0xdde5e2,0xf1f2eb][i%5]));
      blocks.push(kerb(px,y,pz,w,h),footprint({x:px,z:pz,y,angle},.166,-.166,.166,4.2*h));
    }
    colour();
    mesh.computeBoundingSphere();mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,watch,dispose(){
    if(stopped)return;
    stopped=true;job?.return();
    if(!mesh)return;
    collider?.removeExtra(blocks);
    scene.remove(mesh);mesh.dispose();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;paint=null;
  }};
}
