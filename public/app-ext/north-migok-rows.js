// A harvested strip between the road, maize and the next rows of
// cabbages. Geometry and colour are drawn locally for this field.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { vegetableBed, randomSeries } from './north-migok.js';
import { rod } from './north-moorings.js';

const {PI,sin,cos,abs,min,max,floor,round}=Math;
const tau=2*PI,blank=[500,12,0,0],white=0xffffff;
const soilArt=[5,5,286,148],blade=[303,5,103,148],maize=[418,5,60,148];
const ties=0xc89d54,rattan=0xa9854e;

function* atlas(T){
  const pixels=new Uint8Array(512*160*4).fill(255),rng=randomSeries(37169);
  function* stamp([x,y,w,h],paint){
    for(let j=-3;j<h+4;j++){
      for(let i=-3;i<w+4;i++){
        const a=4*(512*(159-y-j)+x+i);
        const [r,g,b]=paint(min(w,max(0,i)),min(h,max(0,j)));
        pixels[a]=min(255,max(0,r));pixels[a+1]=min(255,max(0,g));pixels[a+2]=min(255,max(0,b));
      }
      if(j%48===47)yield;
    }
  }
  // Two furrows per tile, with small clods, cracks and damp spots.
  yield* stamp(soilArt,(x,y)=>{
    const u=tau*x/286,v=tau*y/148;
    const ridge=cos(v*2+.227*sin(3*u)+.08*sin(9*u));
    const r=sin(u*7+v*5)+cos(4*v-2*u)+cos(6*u+v)*sin(11*v);
    const dust=(rng()-.5)*43+ridge*13+r*6.5;
    const grit=(sin(x*.327+r)+sin(y*.212+r))*7+(rng()<.05?40:0);
    const k=134+dust+grit;
    return [k+3,k*.786+3,k*.571+6];
  });
  yield* stamp(blade,(x,y)=>{
    const a=abs(x-51.5),d=1.6+.00066*y*y;
    if(a<d)return a<.72*d?[234,233,187]:[193,209,132];
    const t=y+a*.78+.012*a*a+2.8*sin(.205*y+.16*x);
    if(t%27<3)return [172,195,98];
    const k=sin(.18*x+.227*y)*7+cos(.489*x-.13*y)*4+rng()*30+21*cos(x*.06+y*.15);
    const pale=max(0,1-y/88);
    return t%27<8?[129+k,166+k,68+k]:[69+77*pale+k,116+61*pale+k,48+59*pale+k];
  });
  yield* stamp(maize,(x,y)=>{
    const f=abs(x-30);
    if(f<2.1+.009*y)return [174,193,92];
    const k=cos(x*3.28)*9+sin(x*.279)*13+y*.092;
    return [67+k,112+k,37+k];
  });
  const map=new T.DataTexture(pixels,512,160);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

function swatch(kit,a,b,c,d,col,art){
  const [x,y,w,h]=art;
  kit.face(a,b,c,null,col,art);
  kit.face(c,d,a,null,col,[x+w,y+h,-w,-h]);
}

// Use the same subdivisions on both sides of the diagonal. The skin
// sits below the basket bottoms and follows the existing walk surface.
function bed(kit,{start,w,d,soil},rng){
  const row=5.41,cols=[white,0xf6f0e6,0xf8f6fc,0xfffaef];
  const point=(i,j)=>{
    const x=start+i*w/12,z=row+j*d/12;
    return [x,soil(x,z)+.007,z];
  };
  for(let i=0;i<24;i++)for(let j=0;j<7;j++){
    // The narrow green edge turns back to the original crop extent.
    const col=cols[(i*23+floor(j/3))%4];
    const [x,y,u,v]=soilArt;
    const art=[x+(j%3)*u/3,y+i%2*v/2,u/3,v/2];
    swatch(kit,point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),col,art);
  }
  for(let i=0;i<198;i++){
    const x=start+rng()*2*w,z=row+.039+rng()*.115,y=soil(x,z)+.006;
    if(x>11.27&&x<13.355)continue;
    const d=.013+rng()*.013,f=.036+rng()*.063;
    kit.face([x-d,y,z],[x+.032,y+f,z+.025],[x+d,y,z+.012],null,i%3?0x758142:0x9b983d);
  }
}

function leaf(kit,base,angle,width,length,high,curl,col){
  const [x,y,z]=base,c=cos(angle),s=sin(angle);
  const p=(t,w,h)=>[x+c*length*t-s*w*width,y+h,z+s*length*t+c*w*width];
  const a=p(0,-.137,0),b=p(0,.138,0),m=p(.502,0,high);
  const u=p(.56,-1,high-.019),v=p(.587,.873,high+.006);
  const l=p(.886,-.677,curl-.005),r=p(.942,.55,curl+.018);
  const f=p(1,0,curl);
  const rib=p(0,0,.002);
  swatch(kit,a,rib,m,u,col,[303,69,50,84]);
  swatch(kit,rib,b,v,m,col,[353,69,53,84]);
  swatch(kit,u,m,f,l,col,[303,5,50,64]);
  swatch(kit,m,v,r,f,col,[353,5,53,64]);
}

function head(kit,at,x,z,r,angle){
  const y=at(x,z)+.016;
  kit.barrel(x,z,[[y-.015,r*.236,0x6b8a34],
    [y+.46*r,.354*r,0x9fbd4f],[y+.939*r,.329*r,0xabbe58],[y+1.096*r,.127*r]],7);
  const base=[x,y+.021,z];
  for(let k=0;k<12;k++){
    const a=angle+2.4*k;
    if(k<6){
      const f=.461+.151*cos(a*3);
      leaf(kit,base,a,.442*r,(1.082+.144*sin(a*6))*r,f*r,(f-.267)*r,k%2?0xcbe2a9:0x9ece9f);
    }else{
      // Arch a broad leaf out past the heart before curling over it.
      const q=.984+.101*cos(4*a);
      const tint=[0xe9f29f,white,0xf8faaa,0xd4da9a][(k+floor(7*angle))%4];
      const p=(b,d,h)=>[x+r*d*cos(a+b),y+r*h*q,z+r*d*sin(a+b)];
      const A=p(-.477,.24,.039),B=p(.477,.24,.039),S=p(0,.28,.014);
      const C=p(.701,.619,.461),D=p(-.73,.63,.477),M=p(.018,.691,.479);
      const L=p(-.703,.544,.943),R=p(.707,.553,.858),N=p(.082,.642,.956);
      const f=p(-.549,.336,1.092),g=p(.464,.357,1.064),tip=p(.059,.116,1.156);
      swatch(kit,A,S,M,D,tint,[303,97,51,56]);
      swatch(kit,S,B,C,M,tint,[354,97,52,56]);
      swatch(kit,D,M,N,L,tint,[303,42,51,55]);
      swatch(kit,M,C,R,N,tint,[354,42,52,55]);
      swatch(kit,L,N,tip,f,tint,[303,5,51,37]);
      swatch(kit,N,R,g,tip,tint,[354,5,52,37]);
    }
  }
}

function corn(kit,base,rng){
  const [x,y,z]=base,h=.481+rng()*.234;
  rod(kit,[x,y-.011,z],[x+.021,y+h,z-.008],.012,0x718b40);
  for(let k=0;k<7;k++){
    const a=PI*k+.615+rng()*.65,u=cos(a),v=sin(a);
    const b=y+h*(.131+.117*k),w=.029+rng()*.016,f=.142+.113*rng();
    const p=(l,m,r)=>[x+.012+u*f*l-w*v*m,b+r,z+v*f*l+w*u*m];
    const l=.113+k*.018;
    const A=p(.405,-1,l),B=p(.415,1,l-.006);
    swatch(kit,p(0,-.254,0),p(0,.254,0),B,A,white,[418,74,60,79]);
    swatch(kit,A,B,p(.817,.721,l+.035),p(.791,-.732,l+.046),white,[418,29,60,45]);
    kit.face(p(.791,-.732,l+.046),p(.817,.721,l+.035),p(.992,0,l-.114+.02*k),null,0x7c983f);
  }
}

function* harvest(kit,{soil},rng){
  // The outermost leaves spread over the furrow. Crop rows end at
  // different places around the patch that has just been picked.
  for(let i=0;i<20;i++){
    for(let j=0;j<3;j++){
      const x=10.821+i*.648+rng()*.115,z=9.014+j*.683+rng()*.094;
      if(j===0&&i<12&&i%3!==0)continue;
      head(kit,soil,x,z,.292+.056*rng(),rng()*tau);
    }
    if(i%4===3)yield;
  }
  for(let i=0;i<8;i++){
    for(let j=0;j<5;j++){
      const x=18.612+i*.61+rng()*.069,z=5.817+j*.607+rng()*.118;
      if(i===0&&j>2||i===2&&j===0)continue;
      head(kit,soil,x,z,.273+.071*rng(),rng()*tau);
    }
    if(i%3===2)yield;
  }
  for(let i=0;i<15;i++){
    const x=10.56+(i<9?i*.368:.22),v=i<9?6.742+.047*sin(i*2.45):7.091+(i-9)*.32;
    corn(kit,[x,soil(x,v)+.013,v],rng);
  }
  yield;
  const scraps=[0xe3e2a8,0xc3c886,0xb2c669,0xe4d5a1];
  for(let j=0;j<4;j++)for(let i=0;i<11;i++){
    const x=11.124+i*.658+rng()*.164,z=6.097+j*.752+rng()*.11;
    if(x<13.386&&j<2||z>7&&x<12.174||x>16.6&&x<17.37&&z<6.911)continue;
    const y=soil(x,z)+.016;
    const r=.029+rng()*.017;
    kit.barrel(x,z,[[y-.015,r*.9,0x87924a],[y+.022,r,0xc9c67f],[y+.033,r*.622]],6);
    for(let k=0;k<3;k++){
      const a=2.394*k+rng()*1.82;
      leaf(kit,[x,y+.009,z],a,.048+rng()*.034,.136+rng()*.093,
        .046+rng()*.033,.019+rng()*.049,scraps[(k+i)%4]);
    }
  }
  for(let i=0;i<95;i++){
    const x=10.779+rng()*7.525,z=5.61+rng()*3.274,y=soil(x,z)+.013;
    if(z<6.55&&x>11.12&&x<13.329)continue;
    if(i%3===0)leaf(kit,[x,y,z],rng()*tau,.051,.162,.042,.024,white);
    else rod(kit,[x,y,z],[x+.138,y+.009,z+.042*sin(i)],.003,i%2?ties:rattan);
  }
}

function bucket(kit,x,y,z){
  const steel=0x8f9190,slate=0x4a463e;
  function rim(i,r,h){
    const a=tau*i/14;
    return [x+r*cos(a),y+h,z+r*sin(a)];
  }
  for(let i=0;i<14;i++){
    kit.face(rim(i,.104,-.011),rim(i+1,.104,-.011),rim(i+1,.136,.236),rim(i,.136,.236),slate,null,.77);
    rod(kit,rim(i,.138,.235),rim(i+1,.138,.235),.007,steel);
    kit.face(rim(i,.123,.146),rim(i+1,.123,.146),[x,y+.146,z],null,0x3a4b48);
    const p=j=>[x+.142*cos(PI*j/14),y+.198+.106*sin(PI*j/14),z+.114*sin(PI*j/14)];
    rod(kit,p(i),p(i+1),.004,i>=5&&i<9?0x27211b:steel);
  }
}

function kitBag(kit,soil){
  const x=15.541,z=7.806,y=soil(x,z)+.014;
  const blue=0x94b9dd,edge=0x748dab,tape=0x504b47,cap=0x403939;
  kit.box(x,y+.238,z,.281,.464,.185,blue);
  kit.box(x,y+.466,z,.264,.027,.175,edge);
  kit.box(x,y+.015,z,.297,.055,.188,tape);
  kit.barrel(x+.043,z,[[y+.474,.059,cap],[y+.493,.059,tape],[y+.503,.051]],10);
  for(const k of [-1,1]){
    const a=x+k*.127;
    kit.box(a,y+.28,z-.103,.022,.34,.026,edge);
    rod(kit,[a,y+.449,z+.026],[a+k*.112,y+.212,z+.044],.017,tape);
    rod(kit,[a+k*.112,y+.212,z+.044],[a,y+.055,z+.071],.017,tape);
  }
  rod(kit,[x-.086,y+.485,z+.049],[x-.086,y+.571,z+.049],.011,tape);
  rod(kit,[x-.086,y+.571,z+.049],[x+.084,y+.571,z+.049],.011,tape);
  rod(kit,[x+.084,y+.571,z+.049],[x+.084,y+.485,z+.049],.011,tape);
  bucket(kit,x+.41,soil(x+.41,z-.011)+.018,z-.011);
  // A small plot tag, without guessing at its inscription.
  const a=16.468,b=8.523,c=soil(a,b);
  kit.box(a,c+.182,b,.021,.397,.024,rattan);
  kit.box(a,c+.398,b,.254,.134,.017,0xd8d8c5);
  for(let k=0;k<3;k++)kit.box(a-.038,c+.432-k*.032,b-.012,.109+k*.019,.006,.004,0x8b8d7a);
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle}=site,t=angle*PI/180,c=cos(t),s=sin(t);
  const tx=floor(x/1000),tz=floor(z/1000),blocks=[];
  let gone=false,job,mesh,bare,total,packed=false,day,season;
  function watch(planted,working,pos){
    if(!mesh)return;
    const now=Date.now()+32400000,k=floor(now/86400000);
    if(k!==day){
      day=k;
      const m=new Date(now).getUTCMonth();
      season=m===5||m===8||m===9;
    }
    mesh.visible=!!planted&&season;
    const show=mesh.visible&&!!working;
    if(packed===show)return;
    const [b]=blocks;
    if(show&&pos&&pos.x>b.x0-.42&&pos.x<b.x1+.42&&pos.z>b.z0-.42&&pos.z<b.z1+.42)return;
    packed=show;
    mesh.geometry.setDrawRange(0,packed?total:bare);
    if(packed)collider?.addExtra(blocks);
    else collider?.removeExtra(blocks);
  }
  function* build(at){
    const kit=workshop(T,160,blank);
    const plot=vegetableBed(site,at),rng=randomSeries(2604215957);
    bed(kit,plot,rng);
    yield;
    yield* harvest(kit,plot,rng);
    yield;
    const split=kit.count;
    kitBag(kit,plot.soil);
    const u=15.743,v=7.791,y=plot.soil(u,v);
    blocks.push(footprint({x:x+c*u-s*v,y,z:z+s*u+c*v,angle},.363,-.153,.157,.552));
    const geometry=kit.finish();
    bare=geometry.index.array.indexOf(split);
    total=geometry.index.count;
    geometry.setDrawRange(0,bare);
    const map=yield* atlas(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP Migok cut field';
    mesh.position.set(x,0,z);mesh.rotation.y=-t;
    mesh.visible=false;mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline preview */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    if(packed)collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();
    mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
