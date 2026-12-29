// Near the Haeju Hotel entrance. The level of the landing follows the
// three doors. At the north end the low steps disappear into the grade.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {hotelTrim} from './north-haeju-hotel.js';
import {parkMesh} from './north-park-kit.js';

const {PI,sin,cos,hypot,abs,ceil,min,floor}=Math;
const cream=0xc3bcb0,slate=0x938879,stone=0xaba296,edge=0x867c70,ash=0x71685e;
const gold=0xf9cf72,bronze=0x84592a;
const offset=-2.143,half=6.136,door=7.597,lip=9.764,rise=.141,run=.393;
const top=.546,toe=lip+6*run;
const heights=[0xb6aca0,0xb2aca1,0xb8aea3];

// Two lines of raised lettering on the canopy. Keep the strokes in
// local coordinates, including the small counters on the lower line.
const letters={
  해:[[0.9,0.9,3.7,0.9],[0.1,2.9,4.5,2.9],[-1,2.3,6.3,1.8,2.2],
    [5.8,0.4,5.8,9.3],[5.8,4.8,9,4.8],[9,0.1,9,9.8]],
  주:[[1.3,0.5,8.4,0.5],[4.9,0.5,4.9,1.6,3.5,3.3,1.1,4.5],
    [4.8,1.9,8.9,4.1],[0.1,6,9.9,6],[5,6,5,9.9]],
  려:[[0.5,1,4.7,1,4.7,4.2,0.7,4.2,0.7,8.4,5.1,8.1],
    [5.6,2.9,8.8,2.9],[5.6,6,8.8,6],[8.8,0.1,8.8,9.8]],
  관:[[0.5,0.7,5.2,0.7,5.2,3.7],[2.3,2.4,2.3,5.1],
    [0.1,5.4,6.1,5.1],[7.5,0.2,7.5,6.8],[7.6,3.2,9.8,3.2],[1.8,6.9,1.8,9.5,8.8,9.5]],
  H:[[0,0,0,10],[0,5,7,5],[7,0,7,10]],
  A:[[0,10,3.5,0,7,10],[1.5,6.7,5.5,6.7]],
  E:[[7,0,0,0,0,10,7,10],[0,4.9,5.1,4.9]],
  J:[[2,0,7,0,7,8,5.6,10,1.7,10,0.1,8]],
  U:[[0,0,0,8,1.6,10,5.2,10,7,8,7,0]],
  O:[[-1,3.5,5,3.6,5]],T:[[0,0,7,0],[3.5,0,3.5,10]],L:[[0,0,0,10,7,10]]
};

function lettering(kit){
  function word(text,left,bottom,step,m){
    for(let j=0;j<text.length;j++){
      if(text[j]===' ')continue;
      const x=offset+left+j*step;
      function stroke(x1,y1,x2,y2){
        const dx=x2-x1,dy=y2-y1,f=.571/hypot(dx,dy);
        const pt=(u,v,t)=>[x+(u-t*dy*f)*m,bottom+(10-v-t*dx*f)*m,10.947];
        const a=pt(x1,y1,1),b=pt(x2,y2,1),c=pt(x2,y2,-1),d=pt(x1,y1,-1);
        const back=([u,v,w])=>[u,v,w-.087];
        kit.face(a,b,c,d,gold,null,.876);
        for(const [l,r]of [[a,b],[b,c],[c,d],[d,a]])kit.face(l,back(l),back(r),r,bronze);
      }
      for(const row of letters[text[j]]){
        if(row[0]===-1){
          const [,cx,cy,w,h]=row;
          const dot=i=>[cx+w*cos(PI*i/8),cy+h*sin(PI*i/8)];
          for(let i=0;i<16;i++)stroke(...dot(i),...dot(i+1));
        }else{
          for(let i=2;i<row.length;i+=2)stroke(row[i-2],row[i-1],row[i],row[i+1]);
        }
      }
    }
  }
  word('해주려관',-2.622,3.997,1.632,.0347);
  word('HAEJU HOTEL',-1.496,3.799,.286,.0139);
}

function stairs(kit){
  const {box,face}=kit;
  const wid=half*2;
  for(let j=0;j<=6;j++){
    const a=j?lip+(j-1)*run:door,b=lip+j*run,h=top-rise*j;
    const bottom=j===6?-.694:h-rise;
    box(offset,(bottom+h)*.5,(a+b)*.5,wid,h-bottom,b-a,heights[j%3]);
    box(offset,h-.043,b+.007,wid,.081,.027,slate);
    box(offset,h-.019,b+.02,wid,.021,.013,cream);
    for(let i=-5;i<=5;i++){
      const x=offset+1.047*i;
      const m=x-.008,n=x+.008;
      face([m,h+.002,b],[n,h+.002,b],[n,h+.002,a],[m,h+.002,a],edge);
    }
  }
  for(const s of [-1,1]){
    const x=offset+s*(half+.135);
    box(x,-.03,(lip+door)*.5,.298,1.571,lip-door,slate);
    box(x,.788,(lip+door)*.5,.351,.081,lip-door,cream);
    for(let i=0;i<6;i++){
      const y=.713-rise*i,v=lip+run*(i+.5);
      box(x,(y-.821)*.5,v,.298,y+.821,run,slate);
      box(x,y+.04,v,.351,.084,run+.016,stone);
    }
    box(x,.204,8.283,.398,1.264,.438,ash);
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle,y}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000);
  const centre=u=>({x:x+c*u,z:z+s*u,y:y-.697,angle});
  const surface=footprint(centre(offset),half,door,toe,1.262);
  const edges=[-1,1].map(k=>footprint(centre(offset+(half+.135)*k),.158,door,toe,1.54));
  let gone=false,mesh,level,job;
  surface.floor=(px,pz)=>{
    if(!mesh)return;
    const u=(px-x)*c+(pz-z)*s,v=(pz-z)*c-(px-x)*s;
    if(abs(u-offset)>half||v<door||v>toe)return;
    const h=y+top-rise*(v<=lip?0:min(6,ceil((v-lip)/run)));
    if(h>level(px,pz))return h;
  };
  function* build(tile){
    level=plotHeight(tx,tz,tile);
    const kit=workshop(T);
    kit.place(0,0,0,angle);
    stairs(kit);
    lettering(kit);
    yield* hotelTrim(T,kit);
    const model=yield* parkMesh(T,kit.finish());
    mesh=model.mesh;
    mesh.geometry.deleteAttribute('uv');
    mesh.name='KP Haeju Hotel entrance';
    mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(edges);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(edges);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
    level=mesh=null;
  }};
}
