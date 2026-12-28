// Pale planter walls by the pillars in Hoeryong square. In the game
// a separate mapped building shortens the right pavement. Turn the
// second bed along it. See docs/NORTH_PHOTOS.md#hoeryong-planters.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {PI,sin,cos,min,max,abs,floor}=Math;
const beds=[[-32.775,.221,0,6.38],[27.396,-4.275,90,5.212]];
const white=0xffffff,lime=0xeeeae0,cream=0xf7f4ed,ash=0xb9b6a8,shade=0x837969;
const stone=[5,6,158,113],base=[177,5,156,114],peat=[343,5,151,114];

function generator(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function* texture(T){
  const pixels=new Uint8Array(512*128*4).fill(255);
  const rand=generator(3019);
  for(let i=0;i<502;i++){
    const earth=i>337;
    const stain=rand()**6;
    for(let j=0;j<128;j++){
      const tone=i>171?222:246;
      const fleck=rand()+rand()-1;
      const field=sin(j*.36+1.24*sin(i*.061))*cos(i*.119+j*.048);
      const grit=rand()<.047?rand()*46:0;
      const wear=6+grit+stain*21+24*max(0,1-j/36);
      const v=earth?9*field+37*fleck+grit:7*field+17*fleck-wear;
      const k=4*(j*512+i);
      pixels[k]=min(255,(earth?89:tone)+v);
      pixels[k+1]=min(255,(earth?68:tone)+v);
      pixels[k+2]=min(255,(earth?56:tone-3)+v);
    }
    if(i%41===0)yield;
  }
  const map=new T.DataTexture(pixels,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// The kit maps the sides of a box. The horizontal soil needs its
// own upward-facing patches between the walls of the bed.
function soil(k,x,top,w,h,d){
  k.box(x,top-h/2,0,w,h,d,0x614d3b);
  const n=Math.ceil(w/1.29);
  const a=top+.003;
  for(let i=0;i<n;i++){
    const l=x-w/2+w*i/n,r=l+w/n;
    k.face([l,a,d/2],[r,a,d/2],[r,a,-d/2],[l,a,-d/2],white,peat);
  }
}

function rim(k,half){
  // Smooth rises at the two ends and the sides of the centre bowl.
  const edge=1.787,last=half-.785;
  const arch=(u,y,span,h,n)=>Array.from({length:n},(_,j)=>{
    const t=(j+1)/n;
    return [u+span*t,y+h*(1-cos(t*PI))*.5];
  });
  const right=[[0,.87],[edge,.87],...arch(edge,.87,.457,-.411,8),
    [last-.442,.459],...arch(last-.442,.459,.442,.312,7),[half-.11,.771]];
  const line=[...right.slice(1).reverse().map(([u,y])=>[-u,y]),...right];
  const fade=(x,v)=>.82+.11*v+.045*cos(7*x);
  for(const sign of [-1,1]){
    let prev;
    for(const [x,h] of line){
      const path=[
        [x,-.218,sign*.726],[x,.123,sign*.726],
        [x,.142,sign*.694],[x,h-.127,sign*.694],
        [x,h-.085,sign*.737],[x,h-.037,sign*.737],
        [x,h,sign*.699],[x,h,sign*.528],
        [x,h-.063,sign*.492],[x,.17,sign*.492]
      ];
      if(prev){
        const shadeAt=fade(x,sign*.5);
        for(let j=1;j<path.length;j++){
          k.face(prev[j-1],path[j-1],path[j],prev[j],
            j===1?shade:j===3?lime:j===9?ash:cream,j===1?base:stone,
            j===3?shadeAt:.94);
        }
      }
      prev=path;
    }
  }
  k.box(0,.058,0,half*2-.321,.467,1.015,0x614d3b);
  // Give the higher banks their own capped end slabs.
  for(const s of [-1,1]){
    k.box(1.74*s,.524,0,.124,.658,1.057,ash,base);
    k.box(1.739*s,.834,0,.175,.074,1.23,cream,stone);
    k.box((last+.095)*s,.49,0,.135,.475,1.06,ash,stone);
    k.box((half-.095)*s,.278,0,.226,.957,1.45,lime,stone,.68);
    k.box((half-.094)*s,.737,0,.269,.088,1.473,cream,stone);
    soil(k,(half-.428)*s,.673,.597,.16,1.074);
    soil(k,(edge+(last-edge)/2)*s,.3355,last-edge+.27,.051,1.018);
  }
  soil(k,0,.748,3.446,.112,1.011);
}

function* stems(k,feet,heads){
  const rand=generator(17649);
  const leaf=[0x376432,0x5b7528,0x6b8832,0x47612e,0x637337];
  for(const [offset,bottom,v0,angle,half] of feet){
    k.place(offset,bottom,v0,angle);
    // A raised centre, two lower banks, and a pocket at either end.
    const banks=[[-1.55,1.55,.745,13,0]];
    for(const side of [-1,1]){
      banks.push([side*2.077,side*(half-1.003),.331,10,side]);
      banks.push([side*(half-.57),side*(half-.293),.672,2,2*side]);
    }
    for(const [l,r,base,count,group] of banks){
      for(let i=0;i<count;i++)for(let row=0;row<2;row++){
        const x=l+(r-l)*(i+.19+rand()*.62)/count;
        const z=(row-.5)*.417+rand()*.133-.061;
        const a=rand()*PI*2,height=.231+rand()*.154;
        const tx=cos(a)*.082,tz=sin(a)*.086;
        const h=base+height;
        const p=(dx,dz,t)=>[x+dx+tx*t,base+t*height,z+dz+tz*t];
        const dark=0x5e7134;
        k.face(p(-.008,0,0),p(.008,0,0),p(.008,0,1),p(-.008,0,1),dark);
        k.face(p(0,0,0),p(0,.013,0),p(0,.013,1),p(0,0,1),dark);
        for(let j=0;j<9;j++){
          const t=j*.067+.095,dir=a+2.4*j;
          const u=cos(dir),v=sin(dir);
          const len=(.205+rand()*.123)*(1-.51*t);
          const w=.271*len,c=leaf[floor(rand()*leaf.length)];
          const point=(s,d,dy)=>[x+tx*t+s*u-d*v,base+t*height+dy,z+tz*t+s*v+d*u];
          const root=p(0,0,t),tip=point(len,0,.036+rand()*.056);
          const rib=point(.59*len,0,.11);
          const edge=point(.51*len,w,.099),other=point(.57*len,-w,.078);
          k.face(root,edge,rib,null,c,null,.61);
          k.face(root,rib,other,null,c,null,.71);
          k.face(rib,edge,tip,null,c);
          k.face(rib,tip,other,null,c,null,.85);
        }
        heads.push([offset,bottom,v0,angle,x+tx,h,z+tz,a,group]);
      }
      yield;
    }
  }
}

function* blossom(k,heads){
  const reds=[0xbb316b,0xc44e84,0xc43369,0xa53360];
  const yellows=[0xf3bd44,0xe9a32a,0xe68628,0xf5b34c];
  const rand=generator(31755);
  for(const [i,[ox,oy,oz,angle,x,h,z,dir,group]] of heads.entries()){
    k.place(ox,oy,oz,angle);
    const pink=group===0||abs(group)===2||(i%10===4);
    const size=.074+rand()*.04;
    const colors=pink?reds:yellows;
    const turn=.055+rand()*.19;
    const ring=(a,w,dy)=>[x+size*w*cos(a),h+size*(dy+turn*sin(dir+a)*w),z-size*w*sin(a)];
    const heart=[x,h+.337*size,z];
    for(let j=0;j<8;j++){
      const a=dir+j*.25*PI,b=a+.25*PI,r=ring(a,.272,.122),s=ring(b,.272,.122);
      k.face(r,s,heart,null,0xffce42);
      const col=colors[(i+j)%4];
      const m=ring(a+.39,.988,.368+rand()*.19);
      const left=ring(a+.085,.786,.51),right=ring(b-.08,.798,.473);
      k.face(r,left,m,null,col);
      k.face(r,m,s,null,col,null,.64);
      k.face(s,m,right,null,col);
      k.face([x,h-.009,z],s,r,null,0x8a6c31);
    }
    if(i%10===9)yield;
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000);
  const blocks=[],marks=[];
  let mesh,stopped=false,job,day,calendar,season=2;
  function watch(read,now=Date.now()){
    if(stopped||!read)return;
    const d=floor((now+32400000)/86400000);
    if(day===d&&calendar===read)return;
    calendar=read;day=d;
    const {k,a}=read(now,42.439,244);
    const next=k==='bare'||(k==='autumn'&&a>.66)?0:k==='summer'?2:1;
    if(season===next)return;
    season=next;
    if(mesh)mesh.geometry.setDrawRange(0,marks[next]);
  }
  function* build(ground){
    const k=workshop(T,128,[508,8,0,0]),feet=[],heads=[];
    for(const [u,v,turn,half] of beds){
      const px=x+c*u-s*v,pz=z+s*u+c*v;
      const y=ground(px,pz),bearing=angle+turn;
      const origin={x:px,z:pz,y,angle:bearing};
      feet.push([u,y-242,v,turn,half]);
      k.place(u,y-242,v,turn);
      rim(k,half);
      blocks.push(footprint(origin,half+.017,-.725,.725,.579));
      blocks.push(footprint(origin,1.886,-.73,.73,.871));
      yield;
    }
    marks.push(k.count);
    yield* stems(k,feet,heads);
    marks.push(k.count);
    yield* blossom(k,heads);
    const map=yield* texture(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    const geo=k.finish();
    marks[0]=geo.index.array.indexOf(marks[0]);
    marks[1]=geo.index.array.indexOf(marks[1]);
    marks.push(geo.index.count);
    geo.setDrawRange(0,marks[season]);
    mesh=new T.Mesh(geo,material);
    mesh.position.set(x,242,z);
    mesh.rotation.y=-a;
    mesh.name='KP Hoeryong stone planters';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(plotHeight(tx,tz,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline viewer */ }
  });
  return {ready,watch,dispose(){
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
