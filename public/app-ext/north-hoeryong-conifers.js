// Tall narrow conifers by the Hoeryong pillars. The taper and gaps in
// the crowns come from the 2013 square view. See docs/NORTH_PHOTOS.md#hoeryong-conifers.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {sin,cos,min,max,floor,hypot,round,PI}=Math;
const positions=[
  [-18.57,-0.88,9.44,1.77],
  [-21.054,-3.072,6.83,1.448],
  [-26.209,-2.665,6.06,1.265],
  [-29.97,-2.34,10.72,1.621],
  [-33.926,-2.231,5.536,1.268],
  [-37.851,-2.226,6.771,1.423],
  [18.724,-1.376,8.66,1.698],
  [21.45,-3.629,6.91,1.308],
  [24.031,-4.865,5.83,1.178],
  [24.25,-8.623,7.5,1.469],
  [27.132,-11.892,6.765,1.532]
];
const white=0xffffff,bark=0x655749;
const tau=PI*2;
const twigs=[[4,6,142,244],[156,6,142,244],[308,6,142,244]];
const dirt=[461,9,31,107],wood=[461,135,31,110];

function random(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Three different sprays of needles, with a brown shoot through each.
// Opaque strips on the right carry bark, tree pits and vertex colours.
function* needles(T){
  const rand=random(80755);
  const pixels=new Uint8Array(512*256*4);
  const byte=v=>min(255,max(0,v))|0;
  function point(x,y,r,g,b,a=255){
    const i=4*(x+(255-y)*512);
    pixels[i]=byte(r);pixels[i+1]=byte(g);pixels[i+2]=byte(b);pixels[i+3]=a;
  }
  for(let x=0;x<512;x++){
    const stripe=rand()**2;
    for(let y=0;y<256;y++){
      if(x<456)point(x,y,49,80,52,0);
      else if(x<498){
        const n=rand()+rand()-1;
        const v=y<126?70*n:28*n+31*stripe+7*sin(x*.92+y*.053);
        point(x,y,84+v,69+v,54+v);
      }else point(x,y,255,255,255);
    }
    if((x&31)===31)yield;
  }
  function stroke(x,z,u,v,half,r,g,b){
    const n=max(1,Math.ceil(hypot(x-u,z-v)*1.51));
    for(let j=0;j<=n;j++){
      const t=j/n,k=half*(1-.51*t);
      const a=x+(u-x)*t,d=z+(v-z)*t;
      for(let i=round(a-k);i<=a+k+.5;i++)for(let y=round(d-k);y<=d+k+.5;y++){
        if((i-a)**2+(y-d)**2<(k+.38)**2)point(i,y,r,g,b);
      }
    }
  }
  for(let id=0;id<3;id++){
    const mid=75+id*152,base=246,turn=(id-1)*.061;
    const line=t=>mid+4*sin(t*7.113+id*2)-2*id+turn*t*150;
    for(let j=0;j<18;j++){
      const p=j/18,q=(j+1)/18;
      stroke(line(p),base-225*p,line(q),base-225*q,1.63-p,103,87,59);
    }
    for(let j=0;j<56;j++){
      const t=.055+(j+rand()*.84)*.922/56;
      const s=j%2?-1:1,px=line(t),py=base-225*t;
      const d=(18+42*sin(PI*t**.711))*(.55+.38*rand());
      const dx=s*d,dz=-d*(.38+rand()*.481);
      const sun=rand()*.52+.65;
      stroke(px,py,px+dx,py+dz,1.22,49*sun,71*sun,37*sun);
      for(let k=0;k<26;k++){
        const u=(k+rand())/26;
        const a=px+dx*u,b=py+dz*u,arm=k%2?-1:1;
        const r=(4+rand()*9)*(1-t*.459);
        const q=sun*(.715+rand()*.375+.23*u);
        const ex=s*r*(.652+arm*.511),ey=r*(-.53+arm*.869);
        stroke(a,b,a+ex,b+ey,.86,61*q,94*q,56*q);
        stroke(a+.7*ex,b+.7*ey,a+ex+r*s*.21,b+ey-.21*r,.55,84*q,119*q,67*q);
      }
      if(j%8===7)yield;
    }
  }
  const map=new T.DataTexture(pixels,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// A low square earth pocket, a tapered stem with a chalked base,
// and exposed roots. Tops of the white bands vary around each trunk.
function trunk(k,h,r,seed){
  const wiggle=.017*sin(seed*1.584);
  const shift=t=>wiggle*t*t;
  const edge=(j,y,width)=>{
    const a=j*tau/9,s=width*(1+.094*cos(5*a+seed));
    return [s*cos(a)+shift(y/h),y,-s*sin(a)];
  };
  for(let j=0;j<9;j++){
    const profile=[[-.05,1.341],[.206,1.11],[1.14+.105*cos(seed*1.7),.871],[h*.43,.691],[h*.714,.382],[h,.062]];
    const point=(i,t)=>{
      const [y,w]=profile[t];
      return edge(i,t===2?y+.023*sin(4*tau*i/9+seed):y,w*r);
    };
    for(let t=1;t<profile.length;t++){
      const p=point(j,t-1),q=point(j+1,t-1),b=point(j+1,t),a=point(j,t);
      k.face(p,q,b,null,t===1?0xd9d5c7:t===2?0xe9e9de:white,t>2?wood:null,.81);
      k.face(p,b,a,null,t===1?0xd9d5c7:t===2?0xe9e9de:white,t>2?wood:null,.89);
    }
  }
  k.face([-.454,.069,.454],[.454,.069,.454],[.454,.069,-.454],[-.454,.069,-.454],white,dirt);
  for(const s of [-1,1]){
    k.box(s*.496,.025,0,.104,.167,1.092,0xc2bfb5);
    k.box(0,.025,s*.496,.884,.167,.104,0xb7b6ad);
  }
  for(let i=0;i<5;i++){
    const a=seed+i*tau/5;
    const p=(d,y,v)=>[d*cos(a)-v*sin(a),y,d*sin(a)+v*cos(a)];
    const end=p(.38,.071,.034),high=p(r*.937,.286,0);
    k.face(p(.84*r,.059,-.064),high,end,null,bark);
    k.face(high,p(.87*r,.059,.066),end,null,0x887565);
  }
}

function branch(k,p,q,a,r){
  const dx=-sin(a)*r,dz=cos(a)*r;
  const point=([x,y,z],d,h)=>[x+d*dx,y+h*r,z+d*dz];
  const side=(d,h,b,t)=>k.face(point(p,d,h),point(p,b,t),
    point(q,b*.28,t*.28),point(q,d*.28,h*.28),bark,null,.77);
  side(1,0,-1,0);side(-1,0,0,1.2);side(0,1.2,1,0);
}

// Each spray turns about its own branch. The layers lean upwards near
// the leader and droop in the lower third of an older crown.
function fan(k,p,q,a,w,tilt,c,art){
  const len=hypot(q[0]-p[0],q[2]-p[2]),dy=q[1]-p[1],d=hypot(len,dy);
  const x=w*(-sin(a)*cos(tilt)-cos(a)*sin(tilt)*dy/d);
  const z=w*(cos(a)*cos(tilt)-sin(a)*sin(tilt)*dy/d);
  const y=w*sin(tilt)*len/d;
  const l=([u,h,v],s)=>[u+x*s,h+y*s,v+z*s];
  k.face(l(p,-1),l(p,1),l(q,1),l(q,-1),c,art,.685);
}

function* crown(k,h,r,id,rand){
  const count=round(4+h*.87),foot=1.763+rand()*.701;
  const advance=.532+rand()*.49;
  const open=[.231,.182,.044,.27,.106,.114,.211,.131,.183,.096,.152][id];
  const tint=[0xe8ede1,0xc6d7da,white,0xd9dbbc][id%4];
  for(let layer=0;layer<count;layer++){
    const t=(layer+rand()*.337)/count;
    const y=foot+(h-.172-foot)*t,outer=r*(.804+.339*sin(t*PI))*(1-.892*t);
    const n=layer===count-1?5:7+floor(rand()*2);
    const around=layer*advance+.205*rand();
    for(let j=0;j<n;j++){
      if(rand()<open&&layer>0&&layer<count-1)continue;
      const a=around+tau*(j+.46*rand())/n;
      const span=outer*(.594+.601*rand());
      const dy=(t*.349+rand()*.368-.212)*span;
      const lift=y+rand()*.231+.115*cos(a*1.64+layer);
      const p=[0,lift,0];
      const point=(turn,x,z)=>[cos(a+turn)*x*span,lift+z+dy*x,sin(a+turn)*x*span];
      const q=point(0,.972,0);
      branch(k,p,q,a,.013+.021*(1-t));
      const w=span*(.254+.125*rand());
      const art=twigs[(id+layer+j)%3],s=j%2?1:-1;
      fan(k,p,point(0,1.109,.102),a,w,s*.415,tint,art);
      fan(k,p,point(0,1.06,.076),a,w*.737,-s*1.047,tint,art);
      for(const side of [-1,1]){
        if(rand()<open+.117)continue;
        const flip=side*(.251+rand()*.148);
        const start=point(0,.315,.019),end=point(flip,1.016,.094+rand()*.251);
        const dir=Math.atan2(end[2]-start[2],end[0]-start[0]);
        fan(k,start,end,dir,w*.63,side*.593,tint,twigs[(id+j+side+1)%3]);
      }
    }
    if(layer%3===2)yield;
  }
  const p=[0,h-.64,0],q=[0,h+.157,0];
  for(let i=0;i<3;i++)fan(k,p,q,i*PI/3,.144,0,white,twigs[i]);
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const blocks=[];
  const tx=Math.floor(site.x/1000),tz=Math.floor(site.z/1000);
  let mesh,stopped=false,job;
  function* build(ground){
    const k=workshop(T,256,[507,13,0,0]);
    const a=site.angle*PI/180,c=cos(a),s=sin(a),rand=random(14312);
    for(const [i,[u,v,h,w]] of positions.entries()){
      const x=site.x+c*u-s*v,z=site.z+s*u+c*v,y=ground(x,z);
      const r=.087+.0087*h;
      k.place(u,y-242,v,0);
      trunk(k,h,r,i);
      blocks.push(footprint({x,y,z,angle:site.angle},r,-r,r,h));
      yield* crown(k,h,w,i,rand);
      yield;
    }
    const map=yield* needles(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.31,side:T.DoubleSide});
    mesh=new T.Mesh(k.finish(),material);
    mesh.position.set(site.x,242,site.z);
    mesh.rotation.y=-site.angle*PI/180;
    mesh.name='KP Hoeryong conifers';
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
