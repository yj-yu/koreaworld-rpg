// The paired white three-storey blocks beyond Hoeryong square.
// See docs/NORTH_PHOTOS.md#hoeryong-windows for visible and inferred bays.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { streetBlocks } from './north-hoeryong-roofs.js';

const {PI,atan2,hypot,cos,sin,round,min,max,floor}=Math;
const white=0xffffff,limestone=0xe2e3dc,concrete=0xb5b5ad;
const trim=0xc5c7bb,sills=0xc0c3bc,slate=0x646966;
const lime=[413,5,73,112],skirt=[413,129,73,56],panel=[413,194,73,57];
const glass=i=>[4+101*(i%4),4+84*floor(i/4),93,76];
const signs=[-1,1];

// Reflections above the trees, gathered cloth behind the glass, and
// a few dark rooms with the outer sash open. All panes share one atlas.
function* panes(T){
  const pixels=new Uint8Array(512*256*4).fill(255);
  let seed=203371205;
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const level=v=>min(255,max(0,v))|0;
  const ink=(x,y,r,g,b)=>{
    const k=4*(x+(255-y)*512);
    pixels[k]=level(r);pixels[k+1]=level(g);pixels[k+2]=level(b);
  };
  const curtain=[[195,174,125],[189,187,174],[134,158,158],[189,142,139]];
  for(let i=0;i<12;i++){
    const a=101*(i%4),b=84*floor(i/4);
    const clear=i===2||i===8;
    const [r,g,h]=curtain[i%4];
    const half=i===4?44:i===7?36:7+noise()*21;
    for(let x=0;x<101;x++){
      const branch=44+6*sin(i+x*.13)+4*sin(.087*x+i*3)+2*noise();
      for(let y=0;y<84;y++){
        const sash=i%4===0&&x<30,grain=5*noise();
        const l=half*(1-.51*sin(.033*y)),right=half*(.57-.31*sin(.028*y));
        const folds=.377+.115*sin(.587*x+y*.013)+.064*sin(.192*x)+.046*cos(.814*x);
        const edge=max(0,min(1,.52+.34*max(l-x,x-101+right)));
        const drape=(i===9||i===1||i===11) ? .63 : 0;
        const shade=clear||sash?0:max(edge,drape)*folds*min(1,max(0,(78-y)*.42));
        const sky=sash?0:(y<branch?35*(1-y/102):9)+3*noise();
        const streak=max(0,1-.064*Math.abs(x+y*.5-62));
        const d=grain+11+sky*.75+streak*9;
        const wash=.69+.31*min(1,x*.09,y*.06);
        ink(a+x,b+y,(d+6+shade*r)*wash,(d+11+shade*g+sky*.35)*wash,
          (d+10+shade*h+sky*.78)*wash);
      }
    }
    yield;
  }
  for(let i=406;i<492;i++){
    const run=noise()**6;
    for(let j=0;j<256;j++){
      const v=sin(i*.57+j*.142)+.54*cos(i*.071-j*.09);
      const w=3*v+(noise()-.5)*15;
      if(j<123){
        const grime=run*(24*max(0,1-j/56)+6)-min(0,j-27)*.4;
        ink(i,j,232+w-grime,233+w-grime,227+w-grime);
      }else if(j<190){
        const mire=run*18+max(0,j-170)*1.1;
        ink(i,j,121+w-mire,121+w-mire,117+w-mire);
      }else{
        const s=w-run*17;
        ink(i,j,86+s,113+s,111+s);
      }
    }
  }
  yield;
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

function wall(k,x,z,w,t,b,ink=white,art=lime){
  if(t>b)k.front(x,(t+b)/2,z,w,t-b,ink,art,.933);
}

// Three sides of the recess, looking from the street into the room.
function jamb(k,x,b,t,w){
  const l=x-w/2,r=x+w/2,d=.207,p=.063;
  k.face([l,b,d],[l,b,p],[l,t,p],[l,t,d],limestone,null,.84);
  k.face([r,b,p],[r,b,d],[r,t,d],[r,t,p],limestone,null,.84);
  k.face([l,t,d],[r,t,d],[r,t,p],[l,t,p],0x8e918e);
}

function casement(k,x,b,t,width,idx){
  const alpha=idx%2 ? .557 : .869;
  const w=width*.291,ux=cos(alpha),uz=sin(alpha);
  const p=(u,y)=>[x+u*ux,y,.113+u*uz];
  const plank=(l,r,y,h,c,art)=>k.face(p(l,y),p(r,y),p(r,y+h),p(l,y+h),c,art);
  const y=b+.03,h=t-b-.06;
  const art=glass(idx%2?6:2);
  plank(.036,w-.036,y+.055,h-.11,0xe4f2ff,[art[0]+29,art[1],30,76]);
  plank(0,.036,y,h,trim);
  plank(w-.036,w,y,h,limestone);
  plank(.036,w-.036,y,.055,trim);
  plank(.036,w-.036,y+h-.055,.055,trim);
  const a=p(w,y),d=p(w,y+h);
  k.face(a,[a[0]+.033,a[1],a[2]-.022],[d[0]+.033,d[1],d[2]-.022],d,slate);
}

function windowBay(k,x,y,w,seed,upper){
  const h=1.429,l=x-w/2,b=y-h/2,t=y+h/2;
  const i=upper&&seed%7===1?4*(seed%3):4*(seed%3)+1+floor(seed/5)%3;
  jamb(k,x,b,t,w);
  k.front(x,y,.064,w,h,0xf4fbff,glass(i),.86);
  // Sun catches the two dividing bars and the top of the stone sill.
  for(const s of signs){
    const u=x+s*w*.198;
    k.front(u,y,.125,.048,h,trim);
    for(const side of signs){
      const a=u+side*.024;
      k.face([a,b,.064],[a,b,.125],[a,t,.125],[a,t,.064],slate);
    }
    k.front(x+s*(w/2-.024),y,.101,.048,h,sills);
  }
  k.front(x,t-.028,.111,w,.056,trim);
  k.front(x,b+.029,.121,w,.058,0x858b8a);
  k.box(x,b-.012,.173,w+.154,.077,.255,sills);
  k.front(x,b-.071,.21,w+.086,.043,concrete);
  if(i%4===0)casement(k,l+.04,b,t,w,seed);
}

function doorway(k,u,grade,t,w){
  const h=t-grade-.09;
  jamb(k,u,grade,t,w);
  k.front(u,t-h*.5,.071,w,h,slate);
  for(const side of signs){
    const x=u+side*w*.25,d=w*.5-.028;
    k.box(x,t-h/2,.107,d,h-.039,.06,white,panel);
    k.front(x,t-.527,.149,d-.139,.844,white,[112,16,63,45]);
    k.front(x,t-.497,.162,d-.128,.042,0xbcbcb3);
    k.box(x,t-.959,.167,d-.091,.047,.077,0x98aaa6);
    k.front(x,grade+.525,.153,d-.146,.52,0xc2cac4,panel);
    const a=u+side*.132;
    k.box(a,grade+1.059,.178,.079,.257,.053,0x494b49);
    k.box(a,grade+1.058,.225,.043,.205,.062,0xd0b285);
    k.box(u+side*(w/2+.116),t+.001,.475,.063,.106,.584,0x6e797a);
  }
  // The paving falls away from the doors. A low threshold sits on it.
  k.box(u,grade-.077,.251,w+.149,.329,.5,concrete);
  k.box(u,t+.109,.475,w+.61,.105,1.018,0x9aabb1);
  k.box(u,t+.157,.497,w+.653,.054,1.057,0x5e869a);
}

function spout(k,x,top,base){
  const h=top-.315;
  k.barrel(x,.296,[[base,.088,slate],[base+.132,.081,0x999b9b],
    [h-.465,.076,0x788386],[h-.217,.127,0x9ba6a7],[h+.15,.148]],8);
  for(let j=0;j<3;j++){
    k.box(x,h-1.46-3*j,.247,.207,.047,.342,0x777a75);
  }
}

const counts=[[3,19,6,3,2,16],[3,16,2,3,6,20]];
function* wallRun(k,site,ground,blocks,index,j){
  const {wall:points,top}=streetBlocks[index];
  const [x,z]=points[j],[px,pz]=points[(j+1)%6];
  const len=hypot(px-x,pz-z),ux=(px-x)/len,uz=(pz-z)/len;
  const angle=atan2(uz,ux)*180/PI;
  const at=(u,v)=>[site.x+x+u*ux-v*uz,site.z+z+u*uz+v*ux];
  const grade=(u,v)=>ground(...at(u,v))-site.y;
  const bays=counts[index][j],pitch=len/bays,face=.207;
  k.place(x,0,z,angle);
  for(let i=0;i<bays;i++){
    const u=(i+.5)*pitch,base=grade(u,.38);
    const low=round(base*6)/6+.424;
    const door=bays>10&&(i===3||i===bays-4);
    const w=door?1.86:min(1.81,pitch*.623);
    const tint=(j+i)%7===3?0xf9fafa:white;
    const dx=(pitch+w)/4,post=(pitch-w)/2;
    for(const s of signs){
      wall(k,u+s*dx,face,post,top-.127,low,tint);
      wall(k,u+s*dx,.221,post,low,low-1.132,white,skirt);
    }
    let roof=top-.127;
    for(let level=0;level<3;level++){
      if(door&&level===2){
        const t=base+2.491;
        wall(k,u,face,w,roof,t,tint);
        doorway(k,u,base,t,w);
        const [a,b]=at(u,0);
        blocks.push(footprint({x:a,z:b,y:base+site.y,angle},w*.5+.087,.125,.492,2.68));
        break;
      }
      const seed=i*43+j*53+index*97+level*19;
      const y=level===2?min(top-7.604,low+1.592):top-1.76-3.024*level;
      wall(k,u,face,w,roof,y+.7145,tint);
      windowBay(k,u,y,w,seed,level!==2);
      roof=y-.7145;
      if(level===2){
        wall(k,u,face,w,roof,low,tint);
        wall(k,u,.221,w,low,low-1.132,white,skirt);
      }
    }
    if(i%3===2)yield;
  }
  const foot=min(grade(0,.38),grade(len*.5,.38),grade(len,.38));
  const [a,b]=at(len/2,0);
  blocks.push(footprint({x:a,z:b,y:site.y+foot-.4,angle},len/2,0,.226,top-foot+.32));
  k.box(len/2,top-.252,.16,len+.08,.235,.318,0xe2e1db);
  if(bays>=6)for(const u of [pitch,len-pitch]){
    const bottom=grade(u,.298)+.24;
    spout(k,u,top,bottom);
    const [x,z]=at(u,0);
    blocks.push(footprint({x,z,y:site.y+bottom,angle},.095,.202,.383,top-bottom));
  }
  // Continue the pale render around the six mitred corners.
  const y=grade(0,.3)+.408;
  k.box(0,(top-.198+y)/2,0,.483,top-.198-y,.478,white,lime);
  k.box(0,y-.423,0,.492,.865,.493,white,skirt);
}

function* buildings(k,site,ground,blocks){
  for(let i=0;i<2;i++)for(let j=0;j<6;j++){
    yield* wallRun(k,site,ground,blocks,i,j);
    yield;
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const blocks=[];
  const tx=Math.floor(site.x/1000),tz=Math.floor(site.z/1000);
  let mesh,stopped=false,job;
  function* build(ground){
    const k=workshop(T,256,[503,13,0,0]);
    yield* buildings(k,site,ground,blocks);
    const map=yield* panes(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(k.finish(),material);
    mesh.position.set(site.x,site.y,site.z);
    mesh.name='KP Hoeryong windows';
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
