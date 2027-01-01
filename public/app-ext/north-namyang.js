// Namyang cooperative farm. See docs/NORTH_PHOTOS.md#namyang-farm.
// Roof drying, stacks, brush panels and grain are local estimates.
import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {geese} from './north-namyang-geese.js';

const {PI,sin,cos,abs,round,min,max,hypot,floor}=Math;
const turn=PI*2,degrees=180/PI;
const stalk=[4,4,168,73],fringe=[4,85,168,39],reeds=[180,4,167,120];
const cobs=[355,5,142,66],plank=[355,79,84,41],leaf=[447,79,49,41];
const bark=0x715441,stick=0x836647,dark=0x514334,wood=0xb79a74,rope=0xc2a576;
const straw=0xe1be82,flax=0xe7c785,husk=0xf5d89b,linen=0xfff8ec;
const seed=0xe8b659,chestnut=0x895d43,reed=0xb29167;
const tile=0x725249,grey=0x776e69,earth=0x896e52,slate=0x52504a;
function dice(){
  let key=2913;
  return ()=>((key=key*16807%2147483647)-1)/2147483646;
}

// Draw the split ends, ties and grains once. Keep an unpainted
// swatch in the corner for the solid colours on the birds.
function* materials(T){
  const pixels=new Uint8ClampedArray(4*512*128).fill(255);
  const rand=dice();
  function* paint([x,y,w,h],ink){
    for(let j=-3;j<h+3;j++){
      for(let i=-3;i<w+3;i++){
        const u=max(.5,min(w-.5,i+.5))/w,v=max(.5,min(h-.5,j+.5))/h;
        const k=((127-y-j)*512+x+i)*4;
        const [r,g,b,a=255]=ink(u,v,rand()-.5);
        pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;pixels[k+3]=a;
      }
      if(j%24===0)yield;
    }
  }
  // Curved strands with knots and loose awns projecting below the bundle.
  const offsets=Array.from({length:101},()=>rand());
  const strawInk=(edge)=>(u,v,g)=>{
    const t=u+.033*sin(5*v+8*u)+.016*sin(9*v+27*u);
    const n=offsets[floor(abs(t*91))];
    const s=183+38*g+67*n+18*cos(660*t+v)+15*sin(213*t+5*v);
    const a=edge&&v>.267+.699*n+g*.118?0:255;
    return [s+5,s+2,s-7,a];
  };
  yield* paint(stalk,strawInk(false));
  yield* paint(fringe,strawInk(true));
  yield* paint(plank,(u,v,g)=>{
    const knot=hypot((u-.39)*9,v-.54);
    const t=v+.067*sin(6*u+v)+.094*cos(7*knot)*max(0,1-knot);
    const s=218+27*g+19*sin(62*t)+11*cos(136*t+11*u)-(knot<.14?42:0);
    return [s+5,s,s-3];
  });
  yield* paint(leaf,(u,v,g)=>{
    const r=abs(2*u-1),line=(6*v+2*r*r);
    const vein=r<.077+v*.081||abs(line-round(line))<.08;
    const c=202+g*37+18*sin(u*36+7*v)+(vein?48:0);
    const w=.865*sin(v*2.27)**.427+.079*cos(38*v)+v*.246;
    return [c,c+7,c-11,r>w?0:255];
  });
  yield* paint(reeds,(u,v,g)=>{
    const a=36*u+sin(7*v+8*u)*.66+.17*sin(13*v+29*u);
    const i=floor(abs(a)),d=abs(a-floor(a)-.5);
    const s=202+102*(offsets[i]-.34)-124*d*d+43*g+27*sin(52*a+7*v);
    const cut=v<.19*offsets[i+37]+d*.066+g*.035;
    return [s+6,s+2,s-1,cut||d>.437+g*.113?0:255];
  });
  yield* paint(cobs,(u,v,g)=>{
    const h=16*u+.15*sin(13*v+11*u),k=3*v+.39*sin(floor(h)+.17);
    const x=h-floor(h)-.5,y=k-floor(k)-.5;
    const width=.456*(1-.317*y)+.03*g;
    const r=hypot(x/width,y*1.93);
    const mark=abs(sin(12*x+5*y)*cos(31*y));
    const f=229-37*r*r+34*mark+41*g+17*cos(floor(h)+13*floor(k));
    return r<=1?[f+19,f-48,f-158]:[139+g*42,83+g*39,29+g*25,230];
  });
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),512,128);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

const stacks=[
  [-41.92,-6.51,1.95,2.65],[-11.46,-28.53,2.31,2.09],
  [-6.41,-30.77,2.36,1.91],[-5.83,-24.69,2.54,2.28],
  [1.04,-28.75,2.32,1.97],[3.56,-22.71,2.74,1.49],
  [8.93,-28.96,2.73,2.42],[18.61,46.01,1.87,2.05]
];
function stack(kit,rand,r,h,id){
  const ring=id===0?18:13;
  const tone=id%3===1?flax:id===3?reed:straw;
  const radius=Array.from({length:ring},()=>r*(.924+.149*rand()));
  // Shrink the same uneven rim at each level. Keep the stalk panels
  // flat even where one side of a bundle sits above the other.
  const rim=radius.map((r,i)=>{
    const t=(i+rand()*.157)*turn/ring;
    return [r*cos(t),h*.071*rand(),-r*sin(t)];
  });
  const row=(k,height)=>{
    return rim.map(([x,y,z])=>[x*k,h*height+y*k,z*k]);
  };
  const base=row(1,-.13);
  let prev=base;
  for(const [k,y]of [[.971,.173],[.888,.49],[.791,.721],[.512,.896],[.154,.984]]){
    const next=row(k,y);
    for(let i=0;i<ring;i++){
      const j=(i+1)%ring;
      kit.face(prev[i],prev[j],next[j],next[i],tone,stalk,y<.23?.51:.686+rand()*.18);
      if(k<.21)kit.face([0,1.068*h,0],next[i],next[j],null,husk,stalk);
      else{
        const depth=.115+.341*rand();
        const tip=([x,y,z])=>[x*1.119,y+.119*(y-next[i][1])-depth,z*1.119];
        const root=([x,y,z])=>[x*1.008,y+.008*(y-next[i][1])+.093,z*1.008];
        kit.face(tip(next[i]),tip(next[j]),root(next[j]),root(next[i]),rand()<.61?flax:straw,fringe,.602);
      }
    }
    prev=next;
  }
  if(id===4){
    // One stack in the autumn sequence carries a woven rain hat.
    const skirt=row(.806,.747),tip=row(.102,1.071);
    for(let i=0;i<ring;i++){
      const j=(i+1)%ring;
      kit.face(skirt[i],skirt[j],tip[j],tip[i],reed,stalk,.716);
      kit.face([0,h*1.167,0],tip[i],tip[j],null,wood,stalk);
      const tie=([x,y,z])=>[x*1.038,y+.063,z*1.038];
      rod(kit,tie(skirt[i]),tie(skirt[j]),.023,rope);
      if(i%3===0)rod(kit,tie(skirt[i]),tie(tip[i]),.024,rope);
    }
  }
  if(id)return;
  // The loose ends at the feeding side break up the profile at eye level.
  for(let i=0;i<135;i++){
    const a=rand()*turn;
    const x=cos(a),z=sin(a),u=r*(.856+.187*rand()),v=.16+rand()*1.46;
    const m=u-v*.239-.041,w=.027+rand()*.096;
    const last=m+.194+rand()*.199;
    kit.face([last*x,v-.22,last*z],[last*x+w*z,v-.24,last*z-w*x],
      [m*x+w*z,v+.236,m*z-w*x],[m*x,v+.256,m*z],rand()<.51?straw:husk,fringe,.627);
  }
}

function* hedges(kit,ground,shape,rand){
  // Spans stop on either side of the entrances. The two parallel
  // village lanes stay open from the yard to the north track.
  const runs=[
    [-52.31,-106.61,-52.31,-81.24,1.17],[-52.31,-76.26,-52.31,-56.34,1.31],
    [-52.31,-56.34,-43.71,-56.37,1.29],[-39.53,-56.37,-32.45,-56.12,1.33],
    [-22.61,-55.82,-17.64,-55.79,1.15],[-12.43,-55.78,-5.68,-55.78,1.27],
    [2.73,-55.58,10.01,-55.38,1.34],[13.72,-55.17,23.38,-55.08,1.45],
    [23.38,-55.08,24.04,-75.2,1.34],[24.23,-79.51,24.92,-107.47,1.24],
    [-12.97,-48.26,-4.49,-48.23,1.69],[7.35,-48.18,26.13,-47.91,1.62],
    [26.13,-47.91,26.56,-13.92,1.62],[26.65,-7.59,26.81,29.41,1.53],
    [26.83,34.36,27.18,62.72,1.52]
  ];
  for(const [a,b,c,d,h]of runs){
    const length=hypot(c-a,d-b),count=Math.ceil(length/3.29);
    const angle=Math.atan2(d-b,c-a)*degrees,unit=length/count;
    for(let k=0;k<count;k++){
      const p=k/count,x=a+(c-a)*p,z=b+(d-b)*p;
      const u=x+(c-a)/count,v=z+(d-b)/count;
      const y=ground(x,z),r=ground(u,v)-y;
      kit.place(x,y,z,angle);
      const post=t=>kit.box(t*unit,(h+r*t*2)*.5-.04,0,.124,h+.218,.14,bark,plank);
      post(0);
      if(k===count-1)post(1);
      const high=h+rand()*.132;
      kit.face([0,-.108,0],[unit,r-.102,0],[unit,r+high,0],[0,high,0],k%3?reed:wood,reeds,.73);
      for(const level of [.286,.758]){
        const y=h*level,z=level<.5?-.044:.061;
        rod(kit,[-.024,y,z],[unit+.025,y+r,z],.037,stick);
        if(level>.5){
          kit.front(.006,y,.104,.095,.117,rope,plank);
          kit.front(.006,y,-.078,.095,.117,rope,plank);
        }
      }
      for(let j=0;j<6;j++){
        const p=(j+rand())/6,x=p*unit,t=x+.176*(rand()-.5),z=.134*(rand()-.5);
        const tall=h+r*p+rand()*.21;
        kit.face([x,r*p-.071,z],[x+.049,r*p-.077,z],
          [t+.026,tall,z+.018],[t,tall+.056,z+.022],j%3?stick:wood,null,.67);
      }
      shape((x+u)/2,(z+v)/2,angle,unit/2,.098,h+.147);
    }
    yield;
  }
}

// These are local ridge points and directions on the worker's actual
// pitched planes. Check them against the roofs in the street sampler.
const roofs=[
  [12.9016,-99.11,6.6054,1.4661],
  [12.2531,-82.0162,6.3674,1.6755],
  [11.7531,-64.9225,6.2,1.2567],
  [-15.0047,-65.4225,6.2,1.2556],
  [-14.5047,-82.4225,6.3761,1.2556],
  [-13.8484,-99.61,6.6033,1.4661],
  [-40.8953,-99.5162,6.3852,1.2567],
  [-41.8953,-66.2975,6.1761,1.2567],
  [-41.5516,-83.2037,6.2693,1.2567]
];
function* dry(kit,rand){
  const y=z=>-z*2.52/4.54;
  for(const [index,[x,z,top,t]]of roofs.entries()){
    if(index===1||index===5)continue;
    kit.place(x,top,z,t);
    const s=index%3===0?1:-1,a=5.933*s;
    const from=.378+.648*rand(),rows=index%3===2?6:4;
    const wide=1.16+rand()*.508;
    // A shallow irregular bed of ears on the sun-facing sheet.
    for(let j=0;j<rows;j++){
      const p=from+.518*j,q=p+.518;
      const width=wide*(j===0?.615:j===1?.821:1);
      const l=a-width+rand()*.289,r=a+width-rand()*.332;
      const crown=(u,v)=>[u,y(v)+.096+.024*cos(5*u+2*v),v];
      for(let i=0;i<3;i++){
        const u=l+(r-l)*i/3,v=l+(r-l)*(i+1)/3;
        if(j===0&&i===index%3||i===1&&index===2&&j===3)continue;
        const A=crown(u,q),B=crown(v,q),C=crown(v,p),D=crown(u,p);
        kit.face(A,B,C,D,linen,cobs,.914);
        const under=([x,,z])=>[x,y(z)+.006,z];
        if(j===rows-1)kit.face(under(A),under(B),B,A,seed,cobs,.62);
        if(!i)kit.face(under(D),under(A),A,D,seed,cobs);
        if(i===2)kit.face(under(B),under(C),C,B,seed,cobs);
      }
      // Individual ears along the margins catch a separate highlight.
      for(let i=0;i<6;i++){
        const u=i<3?l-.158+.251*rand():r-.089+.241*rand(),v=p+.308*rand();
        const A=[u,y(v)+.119,v],B=[u+.067,y(v)+.116,v];
        const C=[u+.061,y(v+.244)+.107,v+.244],D=[u-.019,y(v+.238)+.109,v+.238];
        const E=[u+.032,y(v+.119)+.173,v+.119];
        for(const [l,r]of [[A,D],[D,C],[C,B],[B,A]])kit.face(l,r,E,null,rand()>.49?husk:seed);
      }
    }
    const end=from+.518*rows+.054;
    kit.box(a,y(end)+.068,end,2*wide+.17,.142,.13,stick,plank);
    yield;
  }
}

// An open, slatted store at the gap in the brush, with a shallow
// wooden trough and a scatter of kernels beside the grain.
function yard(kit,ground,shape,rand){
  const place=(x,z,t)=>kit.place(x,ground(x,z),z,t);
  place(.19,-45.81,-13);
  for(const d of [-1,1]){
    for(const e of [-1,1])kit.box(1.624*d,1.032,e*.952,.168,2.421,.154,stick,plank);
    kit.box(1.59*d,1.032,0,.081,2.293,1.997,reed,reeds);
    kit.face([-1.937,2.095,d*1.253],[1.937,2.095,d*1.253],
      [1.937,2.638,0],[-1.937,2.638,0],tile,plank,.911);
    kit.box(0,2.094,1.25*d,3.942,.128,.117,bark,plank);
    kit.box(0,2.156,.974*d,3.767,.142,.127,stick);
    for(const y of [.42,1.42])kit.box(d*1.627,y,0,.122,.091,2.131,wood,plank);
    kit.face([1.637*d,2.097,-1.235],[1.637*d,2.097,1.235],
      [1.637*d,2.63,0],null,stick,plank);
  }
  kit.box(0,2.635,0,3.936,.113,.176,grey);
  kit.front(0,1.068,-.952,3.239,2.147,bark,reeds);
  kit.box(0,.108,-.012,3.406,.274,1.977,earth,plank);
  shape(.19,-45.81,-13,1.681,1.016,2.61);
  for(const [x,z,h]of [[-.923,-.287,1.25],[-.146,-.26,.79],[.757,-.304,1.064]]){
    kit.barrel(x,z,[[.22,.27,bark],[.344,.307,wood],[h-.064,.295,rope],[h,.315,seed]],8);
  }
  place(-46.769,-7.391,72);
  for(const d of [-1,1]){
    kit.box(d*.771,.143,0,.106,.403,.563,dark,plank);
    kit.box(0,.348,d*.221,2.197,.233,.055,stick,plank);
    kit.box(d*1.061,.35,0,.06,.237,.411,bark,plank);
  }
  kit.box(0,.274,0,2.1,.07,.41,wood,plank);
  kit.box(0,.334,0,2.081,.051,.403,slate);
  shape(-46.769,-7.391,72,1.107,.251,.46);
  for(let i=0;i<126;i++){
    const a=-45.66+6.18*rand(),b=-3.53+2.401*rand(),d=turn*rand();
    kit.place(a,ground(a,b)+.013,b,d*degrees);
    const A=[-.027,0,.019],B=[.027,0,.012],C=[.017,.013,-.014],D=[-.021,.008,-.018];
    const hue=i%4?seed:husk;
    kit.face(A,B,C,null,hue);
    kit.face(A,C,D,null,hue);
  }
}

// At the foot of the cabbage rows, leave room for the cart lane.
// Low stakes face the threshing ground.
function patch(kit,ground,shape,rand){
  for(let j=0;j<3;j++){
    const x=12.406+1.184*j;
    for(let k=0;k<6;k++){
      const z=-25.254+1.309*k;
      const rim=(w,d,h)=>[x+w,ground(x+w,z+d)+h,z+d];
      kit.place(0,0,0,0);
      const left=rim(-.302,0,.103),right=rim(.302,0,.103);
      const top=rim(-.302,1.309,.103),back=rim(.302,1.309,.103);
      kit.face(top,back,right,left,k%2?earth:0x8c7054,plank);
      if(k===0)kit.face(rim(.302,0,-.042),rim(-.302,0,-.042),left,right,earth);
      if(k===5)kit.face(rim(-.302,1.309,-.042),rim(.302,1.309,-.042),back,top,earth);
      kit.face(rim(-.578,0,-.028),rim(-.578,1.309,-.028),top,left,dark,plank,.741);
      kit.face(rim(.578,1.309,-.028),rim(.578,0,-.028),right,back,stick,plank,.715);
    }
  }
  for(const [x,z,t,d]of [[13.54,-25.612,0,2.39],[11.212,-21.31,90,4.34],[13.49,-17.151,0,2.333]]){
    kit.place(x,ground(x,z),z,t);
    const n=Math.ceil(d*2);
    for(let j=0;j<=n;j++)kit.box(2*d*j/n-d,.291,0,.088,.763+rand()*.154,.098,chestnut);
    for(const h of [.233,.521])kit.box(0,h,-.072,2*d+.18,.059,.058,stick,plank);
    shape(x,z,t,d,.094,.713);
  }
}
function* greens(kit,ground,rand){
  for(let j=0;j<3;j++){
    const x=12.406+1.184*j;
    for(let k=0;k<12;k++){
      const z=-24.916+.6545*k;
      kit.place(x,ground(x,z)+.075,z,rand()*360);
      const body=.257+rand()*.103;
      // There is a curled inner head above each outer whorl. A pale rib
      // and side veins run up the two creased sections of each leaf.
      for(let i=0;i<11;i++){
        const a=i*2.39996,t=.243+.111*rand(),c=cos(a),s=sin(a);
        const p=(r,h,w)=>[r*c-w*s,h,r*s+w*c];
        const inner=i<5;
        const h=inner?body*(.924+.132*rand()):.141+.095*rand();
        const leafColor=inner?i%2?0xd1d868:0xb2cf61:i%2?0x75a649:0x659148;
        const w=inner?.116:.141,r=inner?.129:.151;
        const A=p(.038,0,-.064),B=p(.041,.01,.064);
        const C=p(r,h*.563,w),D=p(r,h*.568,-w);
        const tip=inner?.059:t;
        const E=p(tip,h,.145),F=p(r+.85*(tip-r),h*.932,-.121);
        kit.face(A,B,C,D,leafColor,[447,99,49,21],.572);
        kit.face(D,C,E,F,leafColor,[447,79,49,20],.873);
        if(inner)kit.face(E,[0,body-.021,0],F,null,0xdfdc86);
      }
    }
    yield;
  }
}

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y}=site,bounds=[],hay=[];
  let pen,flock,hidden,bare,cold,laid=false,job,move,gone=false;
  function* build(ground){
    const kit=workshop(T,128,[510,2,0,0]),rand=dice();
    function shape(u,v,angle,w,d,h){
      const box=footprint({x:x+u,z:z+v,y:y+ground(u,v),angle},w,-d,d,h);
      bounds.push(box);
      return box;
    }
    for(const [i,[u,v,r,h]]of stacks.entries()){
      kit.place(u,ground(u,v),v,0);
      stack(kit,rand,r,h,i);
      const ring=shape(u,v,0,r,r,h);
      ring.pts=[];
      for(let j=0;j<10;j++){
        const a=turn*j/10;
        ring.pts.push(x+u+r*cos(a),z+v+r*sin(a));
      }
      yield;
    }
    const start=kit.count;
    hay.push(...bounds.splice(0));
    yield* hedges(kit,ground,shape,rand);
    yard(kit,ground,shape,rand);
    patch(kit,ground,shape,rand);
    const sprouts=kit.count;
    yield* greens(kit,ground,rand);
    const first=kit.count;
    yield* dry(kit,rand);
    const map=yield* materials(T);
    const birds=yield* geese(T,ground,map);
    flock=birds.mesh;move=birds.move;
    const mat=flock.material;
    mat.alphaHash=false;mat.alphaTest=.395;
    flock.visible=false;
    pen=new T.Mesh(kit.finish(),mat);
    pen.name='KP Namyang farm';
    hidden=pen.geometry.index.array.indexOf(first);
    bare=pen.geometry.index.array.indexOf(start);
    cold=pen.geometry.index.array.indexOf(sprouts);
    pen.geometry.setDrawRange(bare,cold-bare);
    for(const obj of [pen,flock]){
      obj.position.set(x,y,z);
      obj.castShadow=obj.receiveShadow=true;
      obj.updateMatrix();obj.matrixAutoUpdate=false;
      scene.add(obj);
    }
    collider?.addExtra(bounds);
  }
  const ready=terrain(253,-597).then(data=>{
    if(gone)return;
    const h=plotHeight(253,-597,data);
    job=build((u,v)=>h(x+u,z+v)-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  let stamp,last,autumn,stored,summer;
  function watch(read,hour,pos,now=performance.now()){
    if(!pen)return;
    const ms=Date.now(),day=floor((ms+32400000)/86400000);
    if(stamp!==day||read!==last){
      last=read;stamp=day;
      const season=read?.(ms,42.946,y)?.k;
      autumn=season==='autumn';
      summer=season==='summer';
      stored=autumn||season==='bare';
    }
    if(laid!==stored){
      if(!stored){collider?.removeExtra(hay);laid=false;}
      else if(!pos||!hay.some(b=>pos.x>b.x0-.46&&pos.x<b.x1+.46&&
        pos.z>b.z0-.46&&pos.z<b.z1+.46)){
        collider?.addExtra(hay);laid=true;
      }
    }
    const first=laid?0:bare,end=autumn?pen.geometry.index.count:summer?hidden:cold;
    const range=pen.geometry.drawRange;
    if(range.start!==first||range.count!==end-first)pen.geometry.setDrawRange(first,end-first);
    const light=hour??globalThis.__game?.clockH?.()??12;
    const weather=globalThis.__game?.weather?.mode;
    const u=pos?.x-x,v=pos?.z-z;
    flock.visible=light>=7&&light<18.5&&weather!=='rain'&&weather!=='snow'&&weather!=='storm'
      &&(u+42)**2+(v+3)**2<81**2;
    if(flock.visible)move(u,v,now);
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(pen){
      collider?.removeExtra(bounds);
      if(laid)collider?.removeExtra(hay);
      flock.skeleton.dispose();
      for(const obj of [pen,flock]){
        scene.remove(obj);
        globalThis.__koopRest?.discard?.(obj.geometry);
        obj.geometry.dispose();
      }
      pen.material.map.dispose();pen.material.dispose();
    }
    job=pen=flock=move=null;
  }};
}
