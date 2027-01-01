// Birch frames and curled lamp arms along Chongbong Street, Samjiyon.
// The two views looking uphill and down are in docs/NORTH_PHOTOS.md#chongbong-lamps.
import {workshop,footprint,plotHeight} from './north-display-kit.js';

const {cos,sin,hypot,PI}=Math,both=[-1,1],tau=2*PI;
const white=0xf7f9f6,glaze=0xe4eae7,porcelain=0xf6f1df;
const pine=0x155442,green=0x2e7359,iron=0x47534d,base=0x6e7870;
const plain=[128,32,0,0],lit=[384,32,0,0];

// A tube following the white arm and the two scrolls welded below it.
// Turn the section with the curve so the joints have no open ends.
function bend(kit,points,radius,n){
  let prev;
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];
    const a=points[i?i-1:0],b=points[i+1]||points[i];
    const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy);
    const ring=Array.from({length:n},(_,j)=>{
      const t=tau*(j+.5)/n,r=cos(t)*radius/len;
      return [x-dy*r,y+dx*r,radius*sin(t)];
    });
    if(prev)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      kit.face(prev[j],prev[k],ring[k],ring[j],white,null,.883);
    }
    prev=ring;
  }
}
function lamp(kit){
  const {barrel,box,face}=kit;
  box(0,.091,0,.437,.501,.437,base);
  barrel(0,0,[
    [.245,.243,iron],[.415,.209,pine],[.483,.171,green],
    [1.973,.118,white],[5.537,.087,pine],[5.677,.088,white],
    [7.251,.074,green],[7.412,.093,pine],[7.594,.014],
  ],8);
  box(0,.317,0,.238,.258,.446,green);
  // Main S, a large curl at the post and a finer one under the crest.
  const curve=[];
  for(let j=0;j<=16;j++){
    const t=j/16;
    curve.push([3.142*t,6.328+.531*sin(tau*t-.325)+.225*(1-t)]);
  }
  bend(kit,curve,.077,6);
  function scroll(x,y,start,r,sign){
    const pts=[];
    for(let i=0;i<=14;i++){
      const a=start+sign*i*.466,d=r*(1-i*.055);
      pts.push([x+d*cos(a),y+d*sin(a)]);
    }
    return pts;
  }
  const stem=scroll(.613,6.21,PI*.5,.336,-1);
  bend(kit,[[.062,5.906],[.155,6.339],[.29,6.55],...stem],.042,4);
  bend(kit,scroll(1.244,6.717,PI*.475,.266,1),.03,4);
  // A short brace and the narrow copper-green band around the milk glass.
  box(0,5.901,0,.222,.123,.214,glaze);
  box(0,6.417,0,.193,.128,.206,glaze);
  barrel(2.843,0,[[5.754,.385,green],[5.821,.41,white],[5.982,.311,glaze],
    [6.015,.112,white],[6.14,.073]],12);
  const bell=(j,r,y)=>[2.843+r*cos(tau*j/12),y,-r*sin(tau*j/12)];
  for(let i=0;i<12;i++){
    const a=bell(i,.233,5.565),b=bell(i+1,.233,5.565);
    face(a,b,bell(i+1,.372,5.761),bell(i,.372,5.761),porcelain,lit,.94);
    face([2.843,5.512,0],b,a,null,porcelain,lit);
  }
}

const birch=0xe6dfcf,black=0x554744,bark=0xbaa88d,tips=0x83715c;
const oak=0x996b43,timber=0x714b33,cut=0xd8b88b;
const lace=0x443e35,leaf=[64,0,448,48];
const shoots=[[-.426,-.086,-.613,.094,8.542],[.074,.172,.137,.395,10.215],[.43,-.161,.429,-.463,7.727]];
function stems(kit){
  const {box,face}=kit;
  for(const side of both){
    for(const j of both){
      const x=.805*side,z=.581*j;
      box(x,.537,z,.081,1.53,.092,oak);
      box(x,1.245,z,.093,.115,.106,cut);
    }
    box(.822*side,1.063,0,.094,.118,1.367,timber);
    box(0,1.181,.607*side,1.854,.111,.091,oak);
  }
  for(const [x,z,dx,dz,h] of shoots){
    // The middle stem is the tallest. Split the outer two above the
    // slats so that daylight remains visible through a winter planting.
    const at=(t,u,v)=>[x+dx*t+u,h*t,z+dz*t+v];
    const ring=(t,r,i)=>at(t,r*cos(i*tau/5),-r*sin(i*tau/5));
    for(let i=0;i<5;i++){
      const a=ring(-.041,.084,i),b=ring(-.041,.084,i+1);
      const c=ring(.415,.068,i+1),d=ring(.415,.068,i);
      face(a,b,c,d,birch,null,.774);
      face(d,c,ring(.721,.045,i+1),ring(.721,.045,i),bark);
      face(ring(.721,.045,i),ring(.721,.045,i+1),at(1,0,0),null,tips);
      // Dark narrow bark marks wrap alternate faces above the ties.
      for(const t of [.179+i*.021,.317+i*.018]){
        face(ring(t,.086,i),ring(t+.003,.086,i+1),ring(t+.016,.085,i+.65),null,black);
      }
    }
    for(let i=0;i<10;i++){
      const t=.293+i*.062,p=i*2.4+dx,v=sin(p),u=cos(p);
      const end=at(t+.157,u*.918,v*.918);
      const m=at(t+.054,.643*u,.643*v);
      face(at(t-.008,0,0),at(t+.008,0,0),[m[0],m[1]+.064,m[2]],m,i<4?bark:black);
      face(m,[m[0],m[1]+.064,m[2]],end,null,tips);
    }
    box(x+dx*.131,1.18,z+dz*.131,.183,.08,.163,lace);
  }
}

function crowns(kit){
  // The tufts grow up along the three stems. Offset the hanging tips
  // so the light can pass through at the sides as well as between trees.
  const tone=[0xd5e1cd,0xfaf2ce,0xdaded4,0xc9ddbe,0xfbffdf];
  for(const [x,z,dx,dz,h] of shoots){
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const a=i*tau/5+j*2.4+dx,b=sin(a),c=cos(a);
      const t=.381+j*.129+.038*b;
      const width=(.861-.053*j)*(.959+.22*sin(a*7));
      const u=x+t*dx,v=z+t*dz,y=h*t+.259*cos(a*5);
      const d=.682-.085*j,tip=.403*sin(4*a);
      const p=(r,m,s)=>[u+c*r-b*s,y+m+.311*s,v+b*r+c*s];
      kit.face(p(d+.174,-.746,-width),p(d+.174,-.746,width),
        p(d-.14+tip,1.465,width),p(d-.14+tip,1.465,-width),
        tone[(i+2*j)%5],leaf,.76);
    }
  }
}

// Short sprays carry clusters of pointed leaves. Use the same mask
// in the shadow pass. Keep a small white patch for bark and timber.
function tint(data,colour){
  for(let j=0;j<48;j++)for(let i=0;i<48;i++){
    const k=(i+j*48)*4;
    if(i<5&&j<5){data.fill(255,k,k+4);continue;}
    const grain=((i*113+j*59+i*j*127)%83)/262;
    const s=.793+grain+.163*j/48;
    for(let c=0;c<3;c++)data[k+c]=Math.min(255,Math.round(s*colour[c]));
    data[k+3]=0;
  }
  for(let i=0;i<139;i++){
    const a=i*2.4,r=Math.sqrt((i+.25)/139),x=26+17.94*cos(a)*r,y=24+19.49*sin(a)*r;
    const b=a*8+.721*i,c=cos(b),s=sin(b);
    const n=1.386+.507*cos(3*a);
    for(let v=Math.floor(y)-3;v<y+3;v++)for(let u=Math.floor(x)-3;u<x+3;u++){
      const dx=u-x,dy=v-y;
      const p=dx*c+dy*s,q=dy*c-dx*s;
      if(Math.abs(p)+1.994*q*q<n*1.194)data[(v*48+u)*4+3]=255;
    }
  }
}

const foliage={spring:[149,183,83],summer:[107,154,72],autumn:[231,170,51]};

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle,lat,y}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const fences=[],obj=new T.Object3D();
  const lamps=workshop(T,64,plain),trees=workshop(T,48,[26,45.5,0,0]);
  let off=false,job,row,grove,bare,day,season,stage='summer',litNow=false;
  const map=()=>new T.DataTexture(new Uint8Array(8).fill(255),2,1);
  const light=map(),leaves=new T.DataTexture(new Uint8Array(48*48*4),48,48);
  light.image.data.fill(0);light.needsUpdate=true;
  leaves.colorSpace=T.SRGBColorSpace;
  leaves.generateMipmaps=true;leaves.minFilter=T.LinearMipmapLinearFilter;
  leaves.magFilter=T.LinearFilter;
  function recolour(){
    if(!grove)return;
    const g=grove.geometry;
    g.setDrawRange(0,stage==='bare'?bare:g.index.count);
    tint(leaves.image.data,foliage[stage]||foliage.summer);
    leaves.needsUpdate=true;
  }
  function watch(read,h,now=Date.now()){
    if(off)return;
    h??=globalThis.__game?.clockH?.()??12;
    const dark=h<6 || h>=18;
    if(litNow!==dark){
      litNow=dark;
      light.image.data.set(dark?[255,191,97,255]:[0,0,0,255],4);
      light.needsUpdate=true;
    }
    const date=Math.floor((now+32400000)/86400000);
    if(!read || (read===season && date===day))return;
    day=date;season=read;
    const {k}=read(now,lat,y);
    if(k!==stage){stage=k;recolour();}
  }
  function repeat(name,geometry,attributes,count){
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...attributes});
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.name=name;mesh.position.set(x,y,z);mesh.receiveShadow=true;
    mesh.castShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    return mesh;
  }

  function* build(tile){
    const ground=plotHeight(118,-470,tile);
    const posts=[-90.89,-52.31,-21.79,13.11,48.28,87.19];
    const plots=[-80,-68.3,-41.1,-37.4,-10.5,3.1,28.8,39.4,62.4,72.6];
    lamp(lamps);
    yield;
    stems(trees);
    const firstLeaf=trees.count;
    yield;
    crowns(trees);
    yield;
    row=repeat('KP Chongbong lamps',lamps.finish(),
      {emissive:0xffffff,emissiveMap:light},posts.length*2);
    grove=repeat('KP Chongbong birches',trees.finish(),{map:leaves,alphaTest:.38},plots.length*2);
    bare=grove.geometry.index.array.indexOf(firstLeaf);
    recolour();
    // Matrices remain close to zero even at this elevation. Collisions
    // and the foot of every post both follow the sampled mountain slope.
    let count=0,stands=0;
    for(const side of both){
      function plant(mesh,index,u,v,turn,scale,w,d,h){
        const ox=u*c-v*s,oz=u*s+v*c,alt=ground(x+ox,z+oz);
        obj.position.set(ox,alt-y,oz);
        obj.rotation.y=turn-a;obj.scale.set(1,scale,1);
        obj.updateMatrix();mesh.setMatrixAt(index,obj.matrix);
        fences.push(footprint({x:x+ox,y:alt,z:z+oz,angle},w,-d,d,h*scale));
      }
      for(const u of posts)plant(row,count++,u,7.397*side,side*PI/2,1,.243,.243,7.58);
      for(const u of plots){
        const scale=1+.084*sin(u*2.24+side);
        plant(grove,stands++,u,11.38*side,u*side>0?PI:0,scale,.898,.659,1.305);
      }
    }
    for(const mesh of [row,grove]){
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    collider?.addExtra(fences);
  }
  const ready=terrain(118,-470).then(tile=>{
    if(off)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source-only viewers */ }
  });
  return {ready,watch,dispose(){
    if(off)return;
    off=true;
    job?.return();
    if(fences.length)collider?.removeExtra(fences);
    for(const mesh of [row,grove])if(mesh){
      scene.remove(mesh);
      globalThis.__koopRest?.discard(mesh.geometry);
      mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
    }
    leaves.dispose();light.dispose();
    row=grove=job=null;
    fences.length=0;
  }};
}
