// The north walk by way 609707377. Each station pairs a point on the
// curving kerb with the landward edge of the paving. The meeting place,
// width of the walk, tree shapes and planting are estimates.
import { footprint, workshop } from './north-display-kit.js';

const {min,max,PI,sin,cos,sqrt,floor,round,abs,hypot}=Math;
const tau=2*PI;
const bank=[
  [[-4.53,-9.46],[-9.03,-12.58]],
  [[-2.5,-11.42],[-4.88,-16.2]],
  [[0.13,-13.56],[-1.55,-19.38]],
  [[2.98,-14.52],[2.55,-19.91]],
  [[5.2,-14.52],[6.9,-19.935]],
  [[7.25,-14.04],[9.88,-19.48]],
  [[12.32,-11.1],[17.1,-18.36]],
  [[13.83,-9.56],[18.74,-15.16]],
  [[14.68,-7.52],[19.65,-11.98]],
  [[14.89,-5.67],[19.93,-8.58]],
];
const grey=0xc6c4b6;
const granite=[6,6,104,64],bark=[121,6,61,103],masonry=[6,81,104,58];
const branch=[192,6,145,240],crown=[349,6,155,113];
const duckweed=[349,131,154,115],boxwood=[6,151,113,95];
const blade=[130,151,51,95];
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=([u,v],[x,z],t)=>[lerp(u,x,t),lerp(v,z,t)];
const offset=([u,v],y)=>[u,y,v];
const length=([x,z],[u,v])=>hypot(x-u,z-v);
function sequence(){
  let a=68827;
  return ()=>((a=Math.imul(a,1664525)+1013904223>>>0)>>>8)/16777216;
}

// A small local atlas. Keep the silhouettes through every colour
// change. Even the thin willow tips are on the same material as the
// coping, so looking down the path doesn't split the draw.
function* paint(T){
  const rand=sequence(),bytes=new Uint8Array(512*256*4).fill(255);
  function write(x,y,r,g,b,a=255){
    const k=((255-y)*512+x)*4;
    bytes[k]=min(255,max(0,r));
    bytes[k+1]=min(255,max(0,g));
    bytes[k+2]=min(255,max(0,b));
    bytes[k+3]=a;
  }
  const clear=([x,y,w,h])=>{
    for(let j=y-4;j<y+h+4;j++)bytes.fill(0,((255-j)*512+x-4)*4,((255-j)*512+x+w+4)*4);
  };
  for(const [x,y,w,h] of [granite,bark,masonry]){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=i/w,v=j/h,g=rand()*35-17;
      if(x===bark[0]){
        const line=16*u+.29*sin(v*12+u*21)+.18*sin(v*17);
        const c=104+g+11*sin(31*u+5*v)-(abs(round(line)-line)<.14?32:0);
        write(i+x,j+y,c,c-10,c-24);
      }else if(y===masonry[1]){
        const a=v*2,b=u*1.5+.52*(floor(a)&1);
        const gap=abs(round(a)-a)<.037||abs(round(b)-b)<.017;
        const c=210+g-52*v-(gap?68:0)+16*sin(17*u+12*v);
        write(i+x,j+y,c,c-2,c-6);
      }else{
        const c=227+g+(rand()<.058?rand()*71-60:0)+6*cos(18*u+7*v+sin(v*10));
        write(i+x,j+y,c,c-2,c-5);
      }
    }
    yield;
  }
  for(const patch of [branch,crown,boxwood,duckweed,blade])clear(patch);
  // A sweep of short tapered strokes, shared by the sprays and the
  // separate tufts of grass between them.
  function stroke([x,y,w,h],u,v,a,b,r,tone){
    const n=max(1,round(hypot(a,b)));
    for(let i=0;i<=n;i++){
      const t=i/n,q=round(u+a*t),p=round(v+b*t),d=round(r*sqrt(1-(2*t-1)**2));
      for(let k=-d;k<=d;k++){
        const px=q+(abs(a)<abs(b)?k:0),py=p+(abs(a)<abs(b)?0:k);
        if(px>=1&&px<w-1&&py>=1&&py<h-1)write(x+px,y+py,tone,tone,tone);
      }
    }
  }
  for(let i=0;i<16;i++){
    const end=125+rand()*110,drift=-61+122*i/15,phase=rand()*tau;
    let u=68+rand()*9,v=1;
    for(let y=8;y<end;y+=7){
      const t=y/end,x=72+drift*(1-(1-t)**4)+3*sin(y*.041+phase);
      stroke(branch,u,v,x-u,y-v,1-t,123);
      const a=(rand()>.5?1:-1)*(4+rand()*7);
      stroke(branch,x,y,a,7+rand()*8,.8+rand()*.91,154+rand()*98);
      u=x;v=y;
    }
    if(i%4===3)yield;
  }
  for(const patch of [crown,boxwood,duckweed]){
    const [,,w,h]=patch;
    for(let i=0;i<1930;i++){
      const r=.455*sqrt(rand()),a=rand()*tau;
      const u=w*(.5+r*cos(a)),v=h*(.5+r*sin(a));
      const tone=165+rand()*89-65*r+28*(.5-v/h);
      const scale=patch===duckweed?.43:1;
      stroke(patch,u,v,scale*(rand()*14-7),scale*(rand()*9-2),scale*(1+2*rand()),tone);
      if(i%480===0)yield;
    }
  }
  for(let i=0;i<37;i++){
    const x=11+rand()*27;
    stroke(blade,x,95,rand()*32-16,-20-68*rand(),1.2,142+rand()*108);
  }
  const map=new T.DataTexture(bytes,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// A low wall with a dark waterline under the coping. The joints
// alternate between courses, including around the bends.
function edging(kit,a,b,c,d){
  const n=max(2,round(length(a,b)/.69));
  const across=(t,s,y)=>offset(mix(mix(a,b,t),mix(c,d,t),s),y);
  for(let i=0;i<n;i++){
    const l=i/n,r=(i+1)/n;
    const low=([g,h],col,art)=>{
      kit.face(across(l,0,g),across(r,0,g),across(r,0,h),across(l,0,h),col,art,.65);
    };
    low([-.928,-.375],0x847e64,masonry);
    low([-.375,-.098],0xb3ac96,masonry);
    const t=(i+.013)/n,k=(i+.987)/n;
    const p=across(t,-.005,.028),q=across(k,-.005,.028);
    const x=across(k,.068,.028),z=across(t,.068,.028);
    kit.face(p,q,x,z,0xfff9eb,granite);
    kit.face(across(t,-.005,-.104),across(k,-.005,-.104),q,p,grey,granite,.72);
    kit.face(across(k,.068,-.013),across(t,.068,-.013),z,x,grey);
    kit.face(across(l,0,-.103),across(r,0,-.103),across(r,0,.017),across(l,0,.017),0x625f53);
    kit.face(across(l,0,.017),across(r,0,.017),across(r,.068,.017),across(l,.068,.017),0x716c62);
  }
}

function* terrace(kit,rand){
  const stone=[0xf3eedf,0xf0ecdf,0xede6d5,0xe6dfd5,0xdedacf,0xfff8ed];
  function wall(a,b){
    const n=max(1,round(length(a,b)/1.5));
    for(let i=0;i<n;i++){
      const p=mix(a,b,i/n),q=mix(a,b,(i+1)/n);
      kit.face(offset(p,-.902),offset(q,-.902),offset(q,-.003),offset(p,-.003),grey,masonry,.58);
    }
  }
  for(let j=1;j<bank.length;j++){
    const [a,c]=bank[j-1],[b,d]=bank[j];
    edging(kit,a,b,c,d);
    wall(d,c);
    if(j===1)wall(c,a);
    if(j===bank.length-1)wall(b,d);
    kit.face(offset(a,-.011),offset(b,-.011),offset(d,-.011),offset(c,-.011),0x787668);
    // Sweep the trapezoids from the pond towards the grass. Shorter
    // courses have fewer stones. Avoid narrow slivers at the ends.
    const count=round((length(a,c)+length(b,d))*.5/.398);
    for(let i=0;i<count;i++){
      const l=.068+.932*(i+.016)/count,r=.068+.932*(i+.984)/count;
      const e=mix(a,c,l),f=mix(b,d,l),g=mix(a,c,r),h=mix(b,d,r);
      const pieces=max(1,round((length(e,f)+length(g,h))*.5/.603));
      const stagger=i%2&&pieces>1?.47:0;
      for(let k=0;k<pieces+(stagger?1:0);k++){
        const p=(max(0,k-stagger)+.012)/pieces,q=(min(pieces,k+1-stagger)-.012)/pieces;
        kit.face(offset(mix(e,f,p),0),offset(mix(e,f,q),0),offset(mix(g,h,q),0),
          offset(mix(g,h,p),0),stone[floor(rand()*stone.length)],granite);
      }
    }
    yield;
  }
}

// Footing covers the same sections as the pavers. A straight line
// from end to end would put a large invisible platform on the water.
function onWalk(u,v){
  function side(a,b){return (b[0]-a[0])*(v-a[1])-(b[1]-a[1])*(u-a[0]);}
  for(let i=1;i<bank.length;i++){
    const [a,c]=bank[i-1],[b,d]=bank[i];
    if(side(a,b)<=0&&side(b,d)<=0&&side(d,c)<=0&&side(c,a)<=0)return true;
  }
  return false;
}

// Tapering boughs fork outwards and then droop towards the water.
// The leaf sprays come last in the index so winter keeps the wood.
function limb(kit,line,n){
  let prev,side=[.97,.16,.197];
  // Transport the cross section up the limb. The grain turns with
  // the wood, even when a branch goes from upright to hanging down.
  for(let i=0;i<line.length;i++){
    const [x,y,z,r]=line[i],a=line[max(0,i-1)],b=line[min(i+1,line.length-1)];
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],d=hypot(u,v,w);
    const s=(u*side[0]+v*side[1]+w*side[2])/d/d;
    let p=side[0]-u*s,q=side[1]-v*s,e=side[2]-w*s;
    const h=hypot(p,q,e);
    p/=h;q/=h;e/=h;side=[p,q,e];
    const j=(q*w-e*v)/d,k=(e*u-p*w)/d,l=(p*v-q*u)/d;
    const ring=[];
    for(let t=0;t<n;t++){
      const a=t*tau/n,c=r*cos(a),b=r*sin(a);
      ring.push([x+p*c+j*b,y+q*c+k*b,z+e*c+l*b]);
    }
    if(prev)for(let t=0;t<n;t++){
      const next=(t+1)%n;
      // A turn can twist this span. Give each triangle its own normal.
      kit.face(prev[next],prev[t],ring[t],null,0xf0e2ce,bark,.908);
      kit.face(ring[t],ring[next],prev[next],null,0xeee2cd,bark);
    }
    prev=ring;
  }
  const [x,y,z]=line.at(-1);
  if(n>=5)for(let i=0;i<n;i++)kit.face(prev[(i+1)%n],prev[i],[x,y,z],null,0x665748);
}

function* willow(kit,x,y,z,scale,rand,leaves){
  function pt(u,h,v,r){return [x+u*scale,y+h*scale,z+v*scale,r*scale];}
  const lean=x<0?1:-1;
  limb(kit,[pt(0,-.32,0,.438),pt(.093,.17,.024,.399),pt(.145,.41,.067,.327),
    pt(.108,.895,.026,.295),pt(.032,1.28,-.03,.288),pt(-.02,1.755,-.127,.348),
    pt(.074,2.16,-.163,.173)],10);
  for(let i=0;i<7;i++){
    const t=i*tau/7+.041,c=cos(t),s=sin(t);
    limb(kit,[pt(.76*c,-.133,.76*s,.086),pt(.349*c,.074,.369*s,.147),
      pt(.094+.128*c,.586,.043+.128*s,.164)],5);
  }
  for(let j=0;j<3;j++){
    const k=j*tau/3+lean*.339,c=cos(k),s=sin(k),m=1.02+.59*rand();
    const turn=pt(c*m,3.48-.373*j,s*m,.139);
    limb(kit,[pt(.044,1.651,-.134,.188),pt(.38*c,2.192,.31*s-.183,.217),
      pt(.71*m*c,2.726-j*.221,.629*m*s-.101,.178),turn],7);
    for(let i=-1;i<2;i++){
      const t=k+i*.736+rand()*.18,a=cos(t),b=sin(t);
      const h=i===0?6.922+rand()*.754:4.76+rand()*1.197;
      const radius=(i===0?1.298:2.79)+rand()*.87;
      const u=radius*a,v=radius*b;
      const fork=pt(.798*u,h-.471,.798*v,.065);
      const start=pt(m*c*.92,3.218-.373*j,m*s*.92,.112);
      limb(kit,[start,pt(m*c*.695+u*.299,3.694-.321*j,m*s*.702+v*.222,.137),
        pt(m*c*.376+u*.493,h-.969,m*s*.336+v*.528,.103),fork],6);
      for(let l=-1;l<=1;l++){
        const f=t+.261*l,r=radius+rand()*.59;
        const u=r*cos(f),v=r*sin(f);
        const high=h+.566*rand(),tip=pt(u,h-.366,v,.016);
        const crown=pt(u*.934,high-.074,v*.941,.038);
        limb(kit,[fork,pt(u*.856,high-.199,v*.874,.051),crown,
          pt(u*.991,high-.214,v*.989,.028),tip],5);
        leaves.push([crown,f,scale,rand()],[tip,f-.56,scale,.23+rand()*.64]);
        for(let b=-1;b<=1;b++){
          const a=f+.4*rand(),m=b*.57,d=1.12+1.89*rand(),s=sin(a),c=cos(a);
          const x=u+m*s+.183*c,z=v-m*c+.204*s;
          limb(kit,[b===0?tip:crown,pt(x,h-.665+.322*b,z,.019),
            pt(x+.08*c+.143*m,h-d*.654,z+.13*s,.011),
            pt(x+.117*lean,h-d,z+.137,.0045)],3);
        }
      }
      yield;
    }
  }
}

function* curtains(kit,leaves){
  for(const [i,[[x,y,z],a,scale,t]] of leaves.entries()){
    const s=sin(a),c=cos(a),h=scale*(2.09+1.79*t),r=scale*.85;
    const col=[0xa2bc69,0xb5c767,0xa2b554,0x8dac5e][i%4];
    for(let j=0;j<3;j++){
      const b=a+1.83*j,dx=cos(b)*r,dz=sin(b)*r;
      const u=x+r*.54*c,v=z+r*.54*s,k=y+.21*t;
      const l=u+.21*r,m=v+.13*r;
      kit.face([l-dx,k-h,m-dz],[l+dx,k-h,m+dz],[u+dx,k,v+dz],[u-dx,k,v-dz],col,branch,.88);
      const p=[x-dx,y-.33*r,z-dz],q=[x+dx,y-.33*r,z+dz];
      kit.face(p,q,[q[0]+dz,y+.66*r,q[2]-dx],[p[0]+dz,y+.66*r,p[2]-dx],col,crown);
    }
    kit.face([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],col,crown);
    if(i%21===0)yield;
  }
}

// Clipped evergreen mounds with short live tips breaking the silhouette.
function bush(kit,x,y,z,r,h,rand){
  const count=11;
  const point=(j,i)=>{
    const a=tau*i/count,b=[-.12,.53,1.02,1.438][j],s=r*cos(b);
    return [x+s*cos(a),y+h*sin(b),z+s*sin(a)];
  };
  for(let i=0;i<count;i++){
    for(let k=0;k<3;k++){
      kit.face(point(k,i+1),point(k,i),point(k+1,i),point(k+1,i+1),0x435f36,null,.61);
    }
    kit.face(point(3,i),[x,y+h,z],point(3,i+1),null,0x526b43);
  }
  for(let i=0;i<67;i++){
    const a=tau*rand(),b=rand()*1.56,s=cos(a),t=sin(a),l=.434*r;
    const u=x+(r+.048)*cos(b)*s,v=z+(r+.048)*cos(b)*t,p=y+(h+.041)*sin(b);
    const g=sin(b)*l*.88;
    kit.face([u-l*t+g*s,p-l*cos(b),v+l*s+g*t],[u+l*t+g*s,p-l*cos(b),v-l*s+g*t],
      [u+l*t-g*s,p+l*cos(b),v-l*s-g*t],[u-l*t-g*s,p+l*cos(b),v+l*s-g*t],
      [0x718448,0x8da15b,0x4c7442][i%3],boxwood,.72);
  }
}

// Duckweed gathers at the still margin. Leave the middle of the
// reflective surface clear. Do not carry any of it onto the ice.
function* floats(kit,height,rand){
  for(let i=1;i<bank.length;i++){
    const [a,c]=bank[i-1],[b,d]=bank[i];
    const n=round(3.7*length(a,b));
    for(let k=0;k<n;k++){
      const s=rand(),t=(k+rand())/n;
      const [x,z]=mix(mix(a,b,t),mix(c,d,t),-.025-.268*s*s);
      const y=height+.022+.009*rand(),r=.114+rand()*.69,q=r*(.51+.53*rand());
      kit.face([x-r,y,z+q],[x+r,y,z+q],[x+r,y,z-q],[x-r,y,z-q],
        [0x89a238,0x798f36,0xa2ba4e][k%3],duckweed);
    }
    yield;
  }
}

const willows=[[-11.77,-3.83,1.14],[21.38,-10.09,1.06]];
const hedges=[
  [-8.62,-14.17,.66,.94],[-9.91,-12.96,.67,.78],
  [2.47,-20.8,.716,.81],[4.06,-20.9,.891,.949],[5.46,-20.86,.59,.64],
  [7.6,-20.92,.791,.904],[9.2,-20.35,.623,.622],[10.9,-20.06,.702,.796],
  [13.12,-19.94,.794,.84],[14.7,-19.52,.649,.722],
  [20.16,-14.55,.738,1.09],[20.29,-13.173,.64,.721],[20.61,-11.961,.512,.903],
  [18.34,-6.59,.756,.967],[17.026,-5.992,.651,.684],
];
function grass(kit,x,y,z,r,rand){
  for(let i=0;i<18;i++){
    const t=rand()*tau,k=.71*r+rand()*.48;
    const h=.154+rand()*.279,w=h*.49;
    const p=x+k*cos(t),q=z+k*sin(t),m=w*sin(t),n=w*cos(t);
    kit.face([p-m,y-.07,q+n],[p+m,y-.07,q-n],[p+.73*m,y+h,q-.73*n],
      [p-.73*m,y+h,q+.73*n],0xabb863,blade,.62);
  }
}

export function createScenery({T,scene,terrain,sites:[site],collider,sampleTri}){
  const {x,y,z,level}=site;
  const surface=footprint(site,20,-20,-5,1);
  const blocks=[];
  function plant(u,v,h,r,height){
    const centre={x:x+u,y:y+h,z:z+v,angle:0};
    blocks.push(footprint(centre,r,-r,r,height));
  }
  surface.floor=(p,q)=>mesh&&onWalk(p-x,q-z)?y:undefined;
  let mesh,gone=false,firstLeaf,lastLeaf,job,season='summer',reader,day;
  function change(){
    const g=mesh.geometry;
    g.setDrawRange(0,season==='bare'?firstLeaf:g.index.count);
    if(season==='bare')return;
    const colors=g.getAttribute('color');
    const tint=new T.Color(season==='autumn'?0xc8a345:season==='spring'?0xc5c96a:0xa3bd60);
    for(let i=g.index.getX(firstLeaf);i<lastLeaf;i++){
      const shade=.82+.18*((floor(i/4)*7)%11)/10;
      colors.setXYZ(i,tint.r*shade,tint.g*shade,tint.b*shade);
    }
    colors.needsUpdate=true;
  }
  function watch(read,now=Date.now()){
    if(!read||gone)return;
    const d=floor((now+32400000)/86400000);
    if(reader===read&&d===day)return;
    reader=read;day=d;
    const k=read(now,site.lat,y).k;
    if(k!==season){season=k;if(mesh)change();}
  }
  function* build({heights,cover}){
    const grid=heights.map(v=>round(10*v)*.1);
    const h=(u,v)=>sampleTri(grid,105,105,-106020,-163020,10,x+u,z+v,cover)-y;
    const kit=workshop(T,256,[159,127,0,0]),rand=sequence(),leaves=[];
    yield* terrace(kit,rand);
    for(const [u,v,r,t] of hedges){
      bush(kit,u,h(u,v),v,r,t,rand);
      plant(u,v,h(u,v),r*.79,t);
      yield;
    }
    for(const [u,v,s] of willows){
      yield* willow(kit,u,h(u,v),v,s,rand,leaves);
      plant(u,v,h(u,v),s*.36,3*s);
    }
    const split=kit.count;
    yield* curtains(kit,leaves);
    lastLeaf=kit.count;
    for(const [u,v,r] of hedges)grass(kit,u,h(u,v),v,r,rand);
    yield* floats(kit,level-y,rand);
    const map=yield* paint(T),geometry=kit.finish();
    firstLeaf=geometry.index.array.indexOf(split);
    const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.34,side:T.DoubleSide});
    mesh=new T.Mesh(geometry,material);
    mesh.name='KP Pyongyang pond walk';mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    change();
    scene.add(mesh);collider?.addExtra(blocks);
  }
  const ready=terrain(-106,-163).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=reader=null;
  }};
}
