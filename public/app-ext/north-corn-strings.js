// One little texture for all the ears. Stagger the rows and soften
// the shadows between kernels. The last strip stays white for straw,
// lashings and timber. No image request or canvas is needed.
function kernels(T){
  const w=96,h=192,pixels=new Uint8Array(w*h*4).fill(255);
  for(let j=0;j<176;j++)for(let i=0;i<w;i++){
    const v=(j+.5)/8,row=Math.floor(v),u=(i+.5)/8+(row&1)*.18;
    const x=u-Math.floor(u)-.5,y=v-row-.5;
    const n=((Math.floor(u)%12*37+row*81)%29)/29;
    const rim=Math.min(1,(x*x+y*y)*2.68);
    const l=(.51+.49*(1-rim*rim)-.18*y)*(.86+.14*n);
    const k=(j*w+i)*4;
    pixels[k]=Math.min(255,244*l+22);
    pixels[k+1]=Math.min(255,(191+n*58)*l);
    pixels[k+2]=(158+n*90)*l*l;
  }
  const map=new T.DataTexture(pixels,w,h);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Model the line close to the origin. Absolute world coordinates in
// the northern provinces can round small stalks to several centimetres.
function garland(T){
  const pos=[],color=[],uv=[],idx=[];
  const rgb=new T.Color();
  let seed=29173;
  const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function point(x,y,z,c,u=.5,v=.97){
    rgb.setHex(c);
    color.push(rgb.r,rgb.g,rgb.b);
    uv.push(u,v);
    pos.push(x,y,z);
    return pos.length/3-1;
  }
  function join(a,b,c,d){idx.push(a,b,d,b,c,d);}
  function pole(x,y,z,w,h,d,c){
    const a=pos.length/3;
    for(const j of [-1,1])for(const i of [-1,1])for(const k of [-1,1])
      point(x+i*w*.5,y+j*h*.5,z+k*d*.5,c);
    join(a,a+1,a+3,a+2);join(a+4,a+6,a+7,a+5);
    for(const [s,t]of [[0,1],[1,3],[3,2],[2,0]])join(a+s,a+t,a+t+4,a+s+4);
  }
  // Gather two ears over each knot. Side folds in the husks curl
  // out from behind the cobs, leaving gaps between the pairs.
  function ear(x,z,side){
    const gap=side*(.024+.006*next()),lean=side*(.023*next()-.013);
    const depth=.018*(next()-.5),r=.0235+.007*next();
    const neck=-.051-.115*next(),len=.176+.092*next();
    const tip=neck-len,base=x+gap;
    const straw=next()<.5?0xf3d490:0xd7b36d;
    const a=point(x-.013,.016,.168,0xa97939);
    const b=point(x+.013,.016,.168,0xaf803f);
    const c=point(base+.02,neck,z,straw),d=point(base-.02,neck,z,straw);
    join(a,b,c,d);
    const spine=point(base,neck+.012,z+r,0xf9dd9c);
    idx.push(a,b,spine,b,c,spine,d,a,spine);
    const edge=point(base+side*(r+.011),neck-.027,z-.003,straw);
    const fold=point(base+side*(r+.017),neck-.082-next()*.066,z+.021,0xf5d896);
    idx.push(side<0?a:b,spine,edge,edge,spine,fold);
    if(next()<.67){
      const sign=next()<.31?-side:side,flare=sign*(.024+next()*.043);
      const start=point(x,.004,.212,0xa17a4d);
      const bend=point(x+flare*.67,neck*.55,z+.045,0xf1d894);
      const cut=point(x+flare,neck*.63,z+.047,straw);
      const tail=point(x+flare*1.13,neck-.045-next()*.084,z+.051+next()*.021,0xe5b96e);
      idx.push(start,cut,bend,bend,cut,tail);
    }
    const gold=[0xf5c978,0xecbe67,0xdd9b54,0xffe496,0xf4cc82][Math.floor(next()*5)];
    const start=pos.length/3;
    for(const [t,radius,tone] of [[0,.63,0xbf8a45],[.123,1,gold],[.77,.9,gold],[.975,.51,0xf2c985]]){
      for(let i=0;i<=7;i++){
        const p=i/7*Math.PI*2;
        point(base+lean*t+Math.cos(p)*r*radius,neck-t*len,z+depth*t+Math.sin(p)*r*radius,
          tone,i/7,(2+t*172)/192);
      }
    }
    const end=point(base+lean,tip,z+depth,0xd1a368);
    for(let i=start;i<start+7;i++){
      idx.push(i+1,i,spine,i+24,i+25,end);
      for(let j=i;j<i+24;j+=8)join(j,j+1,j+9,j+8);
    }
  }
  for(const x of [-.949,.949]){
    pole(x,-.042,.094,.048,.044,.244,0x71523d);
    pole(x,.002,.146,.055,.073,.018,0x927453);
  }
  pole(0,.006,.181,2,.047,.047,0x9c723e);
  for(let i=0;i<15;i++){
    const x=(i-7)*.126+.026*(next()-.5);
    pole(x-.008,.006,.181,.021,.059,.057,0xcfaa65);
    pole(x+.009,.006,.181,.009,.061,.059,0xaa7e45);
    ear(x,.143+.008*next(),-1);
    ear(x,.227-.008*next(),1);
  }
  const g=new T.BufferGeometry();
  for(const [key,list,n]of [['position',pos,3],['color',color,3],['uv',uv,2]]){
    g.setAttribute(key,new T.BufferAttribute(new Float32Array(list),n));
  }
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// One draw across nearby houses. Keep an origin near the first
// bracket, including after crossing from one streamed cell to another.
export function ears(T,scene,limit){
  const g=garland(T),map=kernels(T);
  const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,flatShading:true});
  const mesh=new T.InstancedMesh(g,m,limit);
  mesh.name='KP maize under the eaves';
  mesh.count=0;
  const pose=new T.Matrix4(),tint=new T.Color();
  let active=[];
  scene.add(mesh);
  function show(rails){
    if(active.length===rails.length&&rails.every(r=>active.includes(r)))return;
    active=rails;
    if(!rails.length){mesh.count=0;return;}
    const {x,y,z}=rails[0];
    mesh.position.set(x,y,z);
    mesh.count=rails.length;
    rails.forEach((r,i)=>{
      const {nx,nz,seed}=r;
      const w=r.width*(.409+(seed%97)/1000),h=.824+((seed>>>8)%173)/1000;
      mesh.setMatrixAt(i,pose.set(
         nz*w,0,nx,r.x-x,
         0,h,0,r.y-y,
        -nx*w,0,nz,r.z-z,
         0,0,0,1));
      mesh.setColorAt(i,tint.setHex([0xf1efde,0xeee1b9,0xffffff][seed%3]));
    });
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  return {show,dispose(){
    scene.remove(mesh);
    mesh.dispose();g.dispose();m.dispose();map.dispose();
    active=[];
  }};
}
