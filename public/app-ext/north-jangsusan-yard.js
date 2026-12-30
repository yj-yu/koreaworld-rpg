// Jangsusan Hotel, Pyongsong. Local X runs along the room balconies
// and local Z leads down to the channel. See docs/NORTH_PHOTOS.md.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {board,brass,paving,glass,entranceArt} from './north-jangsusan-ink.js';
import {saloon} from './north-jangsusan-car.js';
import {beds,flowers} from './north-jangsusan-gardens.js';

const {cos,sin,PI,abs,min,max,ceil}=Math;
const sides=[-1,1],white=0xffffff,cream=0xe5d9c3,stone=0x9e988d;
const red=0x884338,brick=0xb45646,dark=0x363231,zinc=0x888b89;
const brassRim=0xb79362,tile=0xe29c7b;

function metal({face,box,front}){
  // Fifteen individual folded metal panels. The hotel's own name
  // replaces the long inscription that used to stand on the canopy.
  for(let j=-7;j<=7;j++){
    const u=j*.854,t=5.115+(j%4)*.003,v=9.318;
    box(u,t,v,.853,1.049,.112,j%2?0xa3a6a3:0xabaeaf);
    front(u-.397,t,v+.061,.028,1.041,cream);
    front(u+.418,t,v+.063,.016,1.043,zinc);
    if(j%3===0){
      const [x,y,w,h]=board;
      front(u,t,v+.067,.825,1.047,white,[x+(2+j/3)*w/5,y,w/5,h]);
    }
    if(j%2===0)box(u,4.746,v-.19,.039,.32,.337,zinc);
  }
  for(const k of sides){
    box(8.535*k,4.527,5.363,.087,.083,9.025,zinc);
    front(k*1.875,2.965,.487,1.632,.505,0x282929);
    front(k*2.832,1.283,.663,.105,.267,0x786856);
  }
  box(0,3.05,.575,1.991,.617,.176,brassRim);
  front(0,3.051,.669,1.926,.553,white,brass);
  // Pale underside and shallow lights recessed into the soffit.
  face([-8.48,3.742,-.036],[8.48,3.742,-.036],[8.48,3.742,9.716],
    [-8.48,3.742,9.716],0xd7d7cb);
  for(const v of [2.198,5.171,8.536]){
    box(0,3.729,v,16.96,.024,.028,0xa49e90);
    for(const k of sides){
      box(k*2.278,3.68,v-.152,.629,.094,.393,0xbfb9a9);
      box(k*2.278,3.636,v-.152,.538,.063,.307,0xf6ebcf);
    }
  }
  // The six glass leaves are framed separately. The low kicking plates
  // are aligned with the bronze handles on the worker's doors.
  for(const u of [-1.873,0,1.873]){
    for(const k of sides){
      const p=u+.428*k;
      front(p,.158,.522,.807,.067,brassRim);
      front(p,2.351,.506,.731,.037,0x5a695e);
      front(p,1.601,.504,.739,.048,0x43575a);
      for(const j of sides)
        front(p+j*.373,1.356,.506,.021,2.154,j===-1?0x6b7871:dark);
      const at=(a,b)=>[p+k*a,b,.503];
      if(k>0)face(at(-.33,.477),at(-.19,.477),at(.311,2.21),at(.167,2.21),0x485f62);
      else face(at(.22,.391),at(.11,.391),at(-.349,2.21),at(-.241,2.21),0x485e61);
      for(const y of [.932,1.44]){
        box(p-k*.30,y,.525,.073,.042,.088,0x946738);
        front(p-k*.30,y,.591,.038,.034,0xd3ae65);
      }
    }
  }
  // A few scuffed bands at the threshold leave the turn on the steps clear.
  for(const k of sides)
    box(k*1.53,.01,.739,2.949,.022,.336,0xb0a38a);
  // Column shoes, a stone plinth and a cable running along the eave.
  for(const u of [-6.31,-3.19,3.19,6.31]){
    box(u,.081,7.434,.863,.162,.947,stone);
    box(u,3.694,7.434,.87,.132,.958,cream);
    front(u-.332,1.95,7.868,.024,3.485,0xf4eddf);
  }
  box(0,4.178,9.821,17.217,.033,.041,red);
  for(let i=0;i<6;i++){
    const t=-.144*i-.081,v=8.603+.392*i;
    for(const k of sides)front(k*(i%2 ? .537:1.379),t,v+.016,.804,.032,0x868675);
  }
  for(const u of [-5.112,5.112]){
    for(const k of sides)
      front(u+k*.909,1.509,.466,.683,1.812,0xd2d5de,glass);
  }
  for(let i=0;i<10;i++){
    const u=-40.42+3.51*(i+.5);
    if(u>-6.1)break;
    front(u,1.651,-.014,2.854,2.191,white,glass);
  }
  // A blue-grey and cream border on the blind stair riser. Concentric
  // rings catch the side light even without shadows or a normal texture.
  function ring(x,y,r,n){
    const at=(i,p,d)=>[x+r*p*cos(i*2*PI/n),y+r*p*sin(i*2*PI/n),d];
    for(let j=0;j<n;j++){
      face(at(j,1,.023),at(j+1,1,.023),at(j+1,.86,.149),at(j,.86,.149),tile,null,.71);
      face(at(j,.86,.149),at(j+1,.86,.149),at(j+1,.69,.079),at(j,.69,.079),brick);
    }
  }
  for(let i=0;i<2;i++){
    for(const y of [5.14,15.16])ring(6.659+i*2.186,y,.311,12);
    for(let j=0;j<5;j++)ring(5.853+2.212*i+j*.402,16.454,.151,7);
  }
  for(const y of [16.19,16.705])box(7.636,y,.138,4.842,.107,.154,cream);
  for(let i=0;i<4;i++)box(-9.56+i*4.596,16.728,-1.074,4.073,.699,.142,cream);
  front(7.73,17.502,.088,4.994,.586,0xf3e6d7);
}

// Cast square slabs down the cross fall. Both the car and the player
// use the same diagonal in every slab. A short skirt meets the grass.
const left=-42.1,back=-.21,pitch=3.557,nx=18,nz=12;
const right=left+pitch*nx,front=back+pitch*nz;
function* court({face},height){
  const grid=[],read=(i,j)=>grid[(nx+1)*j+i];
  for(let j=0;j<=nz;j++){
    for(let i=0;i<=nx;i++){
      const u=left+i*pitch,v=back+j*pitch;
      grid.push([u,height(u,v)+.071,v]);
    }
    yield;
  }
  function skirt(a,b){
    const under=([x,y,z])=>[x,y-.167,z];
    face(under(a),under(b),b,a,stone,null,.7);
  }
  const patches=[0xe9e5df,0xebe6de,0xe4e4e1,0xe6dfd6,0xe1deda];
  for(let j=0;j<nz;j++){
    for(let i=0;i<nx;i++){
      const a=read(i,j+1),b=read(i+1,j+1),c=read(i+1,j),d=read(i,j);
      face(a,b,c,d,patches[(i*7+j*j*23+i*j)%5],paving);
      if(i===0)skirt(d,a);
      if(j===nz-1)skirt(a,b);
      if(i===nx-1)skirt(b,c);
      if(j===0)skirt(c,d);
    }
    yield;
  }
  return (u,v)=>{
    const x=(u-left)/pitch,z=(v-back)/pitch;
    const i=min(nx-1,Math.floor(x)),j=min(nz-1,Math.floor(z));
    const p=x-i,q=z-j;
    const a=read(i,j+1)[1],c=read(i+1,j)[1];
    return p+q<1?a*q+c*p+read(i,j)[1]*(1-p-q)
      :a*(1-p)+c*(1-q)+read(i+1,j+1)[1]*(p+q-1);
  };
}

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,y,z,angle}=site,t=angle*PI/180,c=cos(t),s=sin(t);
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const bounds=[];
  let mesh,job,grade,cutoff,last,day,gone=false;
  const surface=footprint(site,-left,back,front,0);
  surface.floor=(a,b)=>{
    if(!mesh)return;
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    if(u<left||u>right||v<back||v>front)return;
    if(abs(u)<6.212&&v<=10.549)return y-.144*max(0,ceil((v-8.589)/.392));
    return y+grade(u,v);
  };
  function* build(height){
    const kit=workshop(T,128,[509,11,0,0]);
    grade=yield* court(kit,height);
    const bound=(u,v,a,w,d,h)=>{
      const [p,q]=point(u,v);
      bounds.push(footprint({x:p,y:y+grade(u,v),z:q,angle:angle+a*180/PI},w,-d,d,h));
    };
    metal(kit);
    yield;
    const petals=yield* beds(kit,bound);
    yield* saloon(kit,grade,bound);
    kit.place(0,0,0,0);
    const start=kit.count;
    flowers(kit,petals);
    const map=yield* entranceArt(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.39});
    mesh=new T.Mesh(kit.finish(),material);
    cutoff=mesh.geometry.index.array.indexOf(start);
    mesh.geometry.setDrawRange(0,cutoff);
    mesh.name='KP Jangsusan entrance';
    mesh.position.set(x,y,z);
    mesh.rotation.y=-t;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(-99,-187).then(data=>{
    if(gone)return;
    const h=plotHeight(-99,-187,data);
    job=build((u,v)=>h(...point(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* previews and tests */ }
  });
  function watch(read){
    if(!mesh)return;
    const now=Date.now(),n=Math.floor((now+32400000)/86400000);
    if(n===day&&last===read)return;
    day=n;last=read;
    const season=read?.(now,39.247,y)?.k;
    const open=season==='summer'||season==='autumn';
    mesh.geometry.setDrawRange(0,open?mesh.geometry.index.count:cutoff);
  }
  return {surface,ready,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(bounds);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.map.dispose();mesh.material.dispose();
    }
    mesh=job=grade=null;
  }};
}
