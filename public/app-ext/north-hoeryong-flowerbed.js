// Hoeryong, June 2013. The pavement curves around the flowerbed.
// The coping drops between the end pockets. See docs/NORTH_PHOTOS.md#hoeryong-store.
import { workshop, plotHeight } from './north-display-kit.js';

const {sin,cos,PI,floor,round,max,min,abs}=Math;
const tau=PI*2,rx=3.05,rz=2.38,edges=64;
const mint=0xa7d2c4,pale=0xc2dfd2,chalk=0xede9da;
const shade=0x766f69,stone=0xbdbbb0;
const worn=[1,2,104,59],lime=[115,2,122,59],mix=[248,2,126,59],earth=[382,2,115,59];

function random(seed){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Plaster mottled by runoff, a chalked edge, aggregate and potting soil.
// The bottom row of each vertical section meets the dirt.
function* paint(T){
  const pixels=new Uint8Array(512*64*4).fill(255);
  const rand=random(5162013);
  for(let x=0;x<500;x++){
    const wet=5.7+1.9*sin(x*.213)+2.8*cos(.31*x);
    const cast=.027*sin(x*.61)+.021*sin(x*.15)+.019*sin(x*1.84);
    for(let y=0;y<64;y++){
      const i=4*(x+y*512);
      const noise=rand()-.5;
      let r,g,b;
      if(x<111){
        const faded=max(0,wet-y)*.027;
        const run=cast*(.51+y*.011)+.024*sin(y*.344)*cos(x*.331);
        const chipped=rand()<.004+(y<wet?.072:0);
        r=chipped?.58:.923+run+noise*.106-faded;
        g=r+faded*.26;
        b=r+faded*.17;
      }else if(x<243){
        r=.969+cast*.22+noise*.09-.072*max(0,3-y);
        g=r;b=r*.98;
      }else if(x<379){
        r=(rand()<.078?.751:.909)+noise*.195+cast*.61;
        g=b=r;
      }else{
        r=.745+noise*.471-.244*abs(cos(x*.439)*sin(y*.63));
        if(rand()<.029)r=1;
        g=r*.931;b=r*.873;
      }
      pixels[i]=min(255,round(r*255));
      pixels[i+1]=min(255,round(g*255));
      pixels[i+2]=min(255,round(b*255));
    }
    if(x%100===99)yield;
  }
  const map=new T.DataTexture(pixels,512,64);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function rise(t){
  const s=max(0,min(1,(abs(cos(t))-.664)*9));
  return .658+.346*s*s*(3-2*s);
}

function* curb(k,grade){
  // A low grey kerb follows the grade. Above it the rim stays level,
  // with just the two rounded shoulders rising above the middle.
  for(let i=0;i<edges;i++){
    const profile=t=>{
      const h=rise(t),x=cos(t),z=sin(t);
      const low=grade((rx+.132)*x,(rz+.132)*z);
      const p=(d,y)=>[(rx+d)*x,y<.3?y+low:y,(rz+d)*z];
      return [
        p(.133,-.366),p(.133,.112),p(.114,.139),p(.013,.139),
        p(.013,.178),p(-.019,.208),p(-.019,h-.091),
        p(.004,h-.071),p(.012,h-.026),p(-.003,h),
        p(-.148,h),p(-.162,h-.023),p(-.158,h-.091),
        p(-.148,.478),p(-.319,.492),[0,.482,0],
      ];
    };
    const t=-tau*i/edges,a=profile(t),b=profile(t-tau/edges);
    function panel(j,tint,uv,ao){
      k.face(a[j],b[j],b[j+1],a[j+1],tint,uv,ao);
    }
    panel(0,i%3===2?0xb2aea4:stone,mix,.64);
    panel(1,0xd8d7c9);
    panel(2,stone,mix);
    panel(3,0x665e54);
    panel(4,shade);
    panel(5,i%3===0?0xabd0c0:mint,[2+(i%7)*8,2,55+(i%3)*2,59],.69);
    panel(6,0x908c82);
    panel(7,chalk,lime,.91);
    panel(8,0xfffcf0);
    panel(9,chalk,lime);
    panel(10,chalk);
    panel(11,stone);
    panel(12,0x898077,worn);
    panel(13,0x4d3829,earth);
    k.face(a[14],b[14],b[15],null,0x76533b,earth,.77);
    if(i%4===0){
      const point=(d,y,n)=>{
        const u=(rx+d)*cos(t+n),v=(rz+d)*sin(t+n);
        return [u,y+grade(u,v),v];
      };
      k.face(point(.135,-.257,.002),point(.135,-.257,-.002),
        point(.135,.113,-.002),point(.135,.113,.002),shade);
      k.face(point(.114,.141,.002),point(.114,.141,-.002),
        point(.012,.141,-.002),point(.012,.141,.002),0x8b8479);
    }
    if(i%16===15)yield;
  }
}

function stand(k){
  // A plastered block with a wide white cap, a narrower raised bowl,
  // and a short pink pedestal with a flared head.
  function block(w,d,clip,profile){
    const corner=([y,q])=>{
      const x=w+q,z=d+q;
      return [[x-clip,y,z],[x,y,z-clip],[x,y,-z+clip],[x-clip,y,-z],
        [-x+clip,y,-z],[-x,y,-z+clip],[-x,y,z-clip],[-x+clip,y,z]];
    };
    let a=corner(profile[0]);
    for(let j=1;j<profile.length;j++){
      const [y,,col,art,ao]=profile[j];
      const b=corner(profile[j]);
      for(let i=0;i<a.length;i++){
        const t=(i+1)%a.length;
        k.face(a[i],a[t],b[t],b[i],col,art,ao);
        if(j===profile.length-1)k.face(b[i],b[t],[0,y,0],null,col);
      }
      a=b;
    }
  }
  block(1.452,.893,.179,[
    [.459,0],[.716,.031,0x817873,mix,.63],
    [.829,.051,0xaca497,mix],[.889,0,0x6a635c],
    [1.076,0,pale,worn,.73],[1.11,.056,0x657367],
    [1.393,.056,mint,worn,.94],[1.427,.073,0x716e66],
    [1.494,.092,chalk,lime],[1.521,.067,chalk],
  ]);
  block(.897,.637,.111,[
    [1.517,0],[1.566,.013,0x729082],[1.807,.068,mint,worn,.81],
    [1.83,.089,0xd9e5d8],[1.898,.089,chalk,lime],[1.917,.066,chalk],
  ]);
  block(.357,.325,.075,[
    [1.914,.051],[2.018,.051,0xcbad9e],[2.057,0,0xe3cdc4],
    [2.574,0,0xe6d5cb,lime,.83],[2.698,.176,0xb89889],
    [2.756,.202,0xd8beac],[2.826,.202,0xe9dfd3,lime],[2.842,.173,chalk],
  ]);
  // Small vents stay shaded below the coping on the two long faces.
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++)k.box(j*.484,1.104,.952*s,.2,.059,.016,0x424336);
    for(const i of [-1,1]){
      k.box(.447*s,1.306,.96*i,.019,.172,.029,0x99ae9e);
      k.box(.434*s,1.306,.964*i,.009,.173,.019,pale);
    }
  }
}

// Each head grows from a separate stem. The outer leaves meet along
// a raised midrib. Use triangles for the fold and for the turned petals.
function* garden(k,marks){
  const rand=random(9165876);
  const groups=[];
  for(const [n,r,phase] of [[59,.39,0],[51,.708,.5],[41,1.002,0]]){
    for(let i=0;i<n;i++){
      const a=tau*(i+phase+.35*rand())/n;
      const inset=r+rand()*.143-.05;
      const x=(rx-inset)*cos(a),z=(rz-inset)*sin(a);
      if(abs(x)<1.73&&abs(z)<1.108)continue;
      const end=abs(cos(a));
      const h=max(.642,rise(a)-.061)+rand()*.258+(.183*inset);
      groups.push([x,z,h,rand()*tau,end]);
    }
  }
  // Small clumps of dark grit remain when the bedding plants are gone.
  for(let i=0;i<247;i++){
    const t=rand()*tau,r=.174+rand()*1.214;
    const x=(rx-r)*cos(t),z=(rz-r)*sin(t);
    if(abs(x)<1.533&&abs(z)<.965)continue;
    const q=.014+rand()*.057;
    const a=[x-q,.488,z-q*.5],b=[x+q,.488,z-.5*q],c=[x,.488,z+q];
    const p=[x,.497+q*.39,z];
    k.face(a,c,p,null,0x614437);
    k.face(c,b,p,null,0x846445);
    k.face(b,a,p,null,0x70553f);
    if(i%32===0)yield;
  }
  marks.push(k.count);
  const green=[0x55722c,0x4c7426,0x6d922d,0x569146,0x789735,0x37733b];
  const buds=[];
  for(const [i,[x,z,h,dir,end]] of groups.entries()){
    const dx=cos(dir)*.096,dz=sin(dir)*.096;
    const u=x+dx,v=z+dz;
    function at(x,y,z,j){
      const a=j*tau/3;
      return [x+.009*cos(a),y,z-.009*sin(a)];
    }
    for(let j=0;j<3;j++){
      k.face(at(x,.469,z,j),at(x,.469,z,j+1),at(u,h,v,j+1),at(u,h,v,j),0x52742c,null,.4);
    }
    for(let j=0;j<11;j++){
      const a=dir+j*2.3999,c=cos(a),s=sin(a);
      const t=.122+j*.073,dist=(.23+rand()*.124)*(1.18-t*.658);
      const y=.475+t*(h-.475),l=x+dx*t,r=z+dz*t;
      const width=.02+dist*.129;
      const tip=[l+c*dist,y+.049+rand()*.102,r+s*dist];
      const foot=[l,y,r],rib=[l+c*dist*.524,y+.115,r+s*dist*.524];
      const col=green[floor(rand()*green.length)];
      for(const side of [-1,1]){
        const edge=[rib[0]-side*s*width,y+.081,rib[2]+side*c*width];
        const m=side===1?edge:rib,n=side===1?rib:edge;
        k.face(foot,m,n,null,col,null,.43);
        k.face(n,m,tip,null,col,null,.89);
      }
    }
    buds.push([u,h,v,dir,end]);
    if(i%9===8)yield;
  }
  marks.push(k.count);
  const pink=[0xd73f88,0xec599f,0xc4286c,0xac397e];
  const gold=[0xffa127,0xffbc27,0xf58720,0xffd550];
  for(const [i,[x,h,z,dir,end]] of buds.entries()){
    const bright=end+rand()*.22>.852;
    const col=(bright?pink:gold)[i%4];
    const petals=bright?6:8,w=.052+rand()*.047;
    const pt=(a,r,y)=>[x+cos(a)*r*w,h+(y+.22*sin(a+dir)*r)*w,z-sin(a)*r*w];
    const heart=[x,h+.319*w,z],core=[x,h-.013,z];
    for(let j=0;j<petals;j++){
      const span=tau/petals,a=j*span+dir;
      const b=pt(a,.257,.119),c=pt(a+span,.257,.119);
      const mid=pt(a+span*.5,1,.37);
      const edge=pt(a+span*.085,.82,.479),tip=pt(a+span*.92,.833,.553);
      k.face(b,c,heart,null,0xffdd5b);
      k.face(core,c,b,null,0x836a25);
      k.face(b,edge,mid,null,col);
      k.face(b,mid,c,null,col,null,.71);
      k.face(c,mid,tip,null,col);
    }
    if(i%7===6)yield;
  }
}

// The outer kerb is low enough to step onto. Use the narrower mint
// wall for contact, so the player can follow the curve to either side.
function border(x,y,z,a){
  const pts=[],xs=[],zs=[],c=cos(a),s=sin(a);
  for(let i=0;i<edges;i+=2){
    const u=rx*cos(tau*i/edges),v=rz*sin(tau*i/edges);
    const px=x+c*u-s*v,pz=z+s*u+c*v;
    pts.push(px,pz);xs.push(px);zs.push(pz);
  }
  return {pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),low:y-.374,top:y+2.85};
}

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {angle}=site,a=angle*PI/180;
  const x=site.x-4.198*cos(a)-7.862*sin(a),z=site.z-4.198*sin(a)+7.862*cos(a);
  const tx=floor(x/1000),tz=floor(z/1000);
  const blocks=[],marks=[];
  let mesh,stopped=false,job,read,day,season=2;
  function watch(calendar,now=Date.now()){
    if(stopped||!calendar)return;
    const d=floor((now+32400000)/86400000);
    if(day===d&&calendar===read)return;
    read=calendar;day=d;
    const {k,a}=calendar(now,42.4392,244);
    const stage=k==='bare'||(k==='autumn'&&a>.66)?0:k==='spring'||k==='autumn'?1:2;
    if(stage===season)return;
    season=stage;
    if(mesh)mesh.geometry.setDrawRange(0,marks[season]);
  }
  function* build(data){
    const ground=plotHeight(tx,tz,data),y=ground(x,z);
    const c=cos(a),s=sin(a);
    const grade=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c)-y;
    const k=workshop(T,64,[507,5,0,0]);
    k.place(0,0,0,angle);
    yield* curb(k,grade);
    stand(k);
    yield;
    yield* garden(k,marks);
    const map=yield* paint(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    const geo=k.finish();
    // The kit stores the sections in vertex order. Resolve
    // each cut once, after the faces have their final triangle indices.
    marks[1]=geo.index.array.indexOf(marks[1]);
    marks[0]=geo.index.array.indexOf(marks[0]);
    marks.push(geo.index.count);
    geo.setDrawRange(0,marks[season]);
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Hoeryong flowerbed';
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    blocks.push(border(x,y,z,a));
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const ready=terrain(tx,tz).then(data=>{
    if(stopped)return;
    job=build(data);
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
