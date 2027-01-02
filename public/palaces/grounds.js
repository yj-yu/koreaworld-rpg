export {offload,fetchModel,warm,swap,enqueue} from './delivery.js';
// Photo-guided settings in metres, front = +Z. The planting and furniture
// coordinates are estimates, not survey points. Recycle with each detailed GLB.
const obstacles=new Map();
// Sample the same two triangles used for rendering, including the raised centre.
export function pavingHeight(x,z,ceiling){
  let top=-Infinity;
  for(const patch of obstacles.values()){
    const dx=x-patch.x,dz=z-patch.z;
    if(Math.abs(dx)>patch.r||Math.abs(dz)>patch.r)continue;
    const u=dx*patch.c-dz*patch.s,v=dx*patch.s+dz*patch.c;
    for(const {x0,z0,du,dv,nx,nz,h} of patch.paving){
      const a=(u-x0)/du,b=(v-z0)/dv,i=Math.floor(a),j=Math.floor(b);
      if(i<0||j<0||i>=nx||j>=nz)continue;
      const k=i*(nz+1)+j,l=k+nz+1,t=a-i,f=b-j;
      const y=h[k]*(1-Math.max(t,f))+h[l+1]*Math.min(t,f)+(t>f?h[l]*(t-f):h[k+1]*(f-t));
      if(y<=ceiling&&y>top)top=y;
    }
  }
  return top;
}
export function avoidPalaceProps(p){
  for(const {x,z,r,items} of obstacles.values()){
    if(Math.abs(p.x-x)>r||Math.abs(p.z-z)>r)continue;
    for(const [a,b,y,radius] of items){
      const dx=p.x-a,dz=p.z-b,s=dx*dx+dz*dz;
      if(s>=radius*radius||Math.abs(p.y-y)>1.5)continue;
      const f=radius/Math.sqrt(s||1);
      p.x=a+(s?dx*f:radius);p.z=b+dz*f;
    }
  }
}
const ranks=['正一品','從一品','正二品','從二品','正三品','從三品','正四品','正五品','正六品','正七品','正八品','正九品'];
const both=[-1,1];
const front={donhwamun:-Math.PI/2,heungnyemun:Math.PI,injeongmun:-Math.PI/2,'deoksu-bridge':Math.PI/2,'changdeok-bridge':-.24};
// The surveyed axes are not always aligned to the footpath.
export function approachYaw(w,name){
  return Math.atan2(w[8],w[10])+(front[name]||0);
}
export function fittingGeometry(T,key){
  return key==='block'||key==='brook'?new T.BoxGeometry():key==='round'?new T.CylinderGeometry(.5,.5,1,32):
    key==='shrub'?new T.SphereGeometry(.5,8,6):new T.SphereGeometry(.5,12,8);
}

export function paintLabel(board,text,vertical){
  board.width=vertical?160:512;board.height=vertical?768:230;
  const ctx=board.getContext('2d');ctx.fillStyle='#343733';ctx.fillRect(0,0,board.width,board.height);
  ctx.fillStyle='#f2ecda';ctx.textAlign='center';ctx.font='bold 64px serif';
  if(vertical)Array.from(text).forEach((ch,i)=>ctx.fillText(ch,80,225+i*107));
  else {ctx.fillText(text,256,105,460);ctx.font='32px sans-serif';ctx.fillText('Royal Palace',256,169);}
}

// A direct session and the Unreal cooker can consume the same palace
// layout before instancing. Keep coordinates, random calls and solid
// footprints identical without creating textures or canvas elements.
export function surround(T,obj,name,source,surface,garden,collect){
  const labels=collect?[]:null;
  obj.updateWorldMatrix(true,false);
  const w=obj.matrixWorld.elements,ox=w[12],oz=w[14],oy=w[13];
  const yaw=approachYaw(w,name),c=Math.cos(yaw),s=Math.sin(yaw);
  const group=new T.Group();group.name='grounds-'+name;
  group.matrixAutoUpdate=false;
  group.matrix.copy(obj.matrixWorld).invert().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(ox,oy,oz));
  obj.add(group);
  const X=(x,z)=>ox+c*x+s*z,Z=(x,z)=>oz-s*x+c*z;
  const H=(x,z)=>surface(X(x,z),Z(x,z))-oy;
  const buckets={},trees={},items=[],cleanup=[],dummy=new T.Object3D(),col=new T.Color();
  let seed=37;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function part(type,x,y,z,l,h,d,color,angle=0){
    dummy.position.set(x,y,z);dummy.scale.set(l,h,d);dummy.rotation.set(0,angle,0);dummy.updateMatrix();
    const m=dummy.matrix.clone();
    (buckets[type]??=[]).push([m,color]);return m.elements;
  }
  const box=(...args)=>part('block',...args);
  const plant=(...args)=>part('shrub',...args);
  const round=(...args)=>part('round',...args);
  const stone=0xc9bdab,cap=0x454344;
  function solid(x,z,r){items.push([X(x,z),Z(x,z),oy+H(x,z),r+.3]);}
  function tree(x,z,h,kind='zelk',base=null){
    const a=rand()*6.28,u=h*Math.cos(a),v=h*Math.sin(a);
    const px=X(x,z),pz=Z(x,z),y=(base??H(x,z))+oy;
    (trees[kind]??=[]).push(u,0,-v,0,0,h,0,0,v,0,u,0,px,y-.16,pz,1);
    solid(x,z,h*.021);
  }
  function shrubs(x,z,r,flowers=false){
    for(let j=0;j<12;j++){
      const a=rand()*6.28,l=rand()*r,u=x+Math.cos(a)*l,v=z+Math.sin(a)*l,b=.65+rand()*.75;
      const y=H(u,v);
      plant(u,y+.21,v,b,b*.72,b*.94,[0x476330,0x6e843f,0x395f32,0x627e32][j%4],a);
      if(flowers)for(let k=0;k<5;k++)plant(u+rand()*.46-.23,y+.5+b*.1,v+rand()*.45-.22,.13,.1,.15,[0xc35b60,0xe6b5ab,0xeae0c6][j%3]);
    }
  }
  // Pavement has four shared samples per tile. This avoids open seams on hills.
  const paving=[],pos=[],colors=[],uv=[],indices=[],samples=new Map();
  function pave(x,z,w,d,nx,nz,color,lift=.065,joint=.012){
    const dx=w/nx,dz=d/nz;
    function level(a,b){
      const k=a.toFixed(3)+','+b.toFixed(3);
      if(!samples.has(k))samples.set(k,H(a,b));
      return samples.get(k);
    }
    const top=(a,b)=>level(a,b)+(typeof lift==='function'?lift(b):lift);
    const h=new Float32Array((nx+1)*(nz+1));
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)h[i*(nz+1)+j]=top(x-w/2+dx*i,z-d/2+dz*j)+oy;
    paving.push({x0:x-w/2,z0:z-d/2,du:dx,dv:dz,nx,nz,h});
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const u=x-w/2+dx*i,v=z-d/2+dz*j,n=pos.length/3;
      col.setHex(color).multiplyScalar(joint ? .83+rand()*.26:.97+rand()*.055);
      for(const [l,t] of [[0,0],[0,1],[1,1],[1,0]]){
        const a=u+l*dx,b=v+t*dz;
        pos.push(a+(l?-.5:.5)*joint,top(a,b),b+(t?-.5:.5)*joint);
        colors.push(col.r,col.g,col.b);uv.push(a*.52,b*.52);
      }
      indices.push(n,n+1,n+2,n,n+2,n+3);
    }
  }
  function wall(x,z,width){
    const n=Math.ceil(width/2);
    for(let j=0;j<n;j++){
      const u=x-width/2+(j+.5)*width/n,y=H(u,z),d=width/n;
      box(u,y+.98,z,d+.025,3.26,.65,0xbda991);
      for(let k=0;k<9;k++)box(u,y+.14+k*.274,z,d,.262,.7,[0xc7b69d,0xaca08c,0xc9bda6][(j+k)%3]);
      box(u,y+2.53,z,d+.02,.13,.79,0xe1d2b8);
      for(const a of both){
        const m=box(u,y+2.76,z+a*.24,d+.02,.15,.59,cap);m[9]=-a*.22;
      }
      box(u,y+2.94,z,d+.03,.16,.24,0x635e55);
      for(let k=0;k<9;k++)round(u+(k-4)*d/9,y+2.69,z+.53,.115,.115,.115,0x878178);
      for(const a of [-.33,0,.33])solid(u+a*d,z,.48);
    }
  }
  function label(x,z,text,vertical=false){
    const y=H(x,z),h=vertical?2.48:1.22,d=vertical ? .54:1.32;
    box(x,y+h/2,z,d,h,.24,0x3b3830);
    const glyph=[x,y+(vertical?h/2:.86),z+.124,d,vertical?h:.66];
    if(labels){
      labels.push({glyph,text,vertical});
      solid(x,z,d*.46);
      return;
    }
    const board=document.createElement('canvas');paintLabel(board,text,vertical);
    const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(glyph[3],glyph[4]),new T.MeshStandardMaterial({map}));
    mesh.position.fromArray(glyph);group.add(mesh);solid(x,z,d*.46);
  }
  function court(start,end){
    const len=end-start,mid=(start+end)/2;
    pave(0,mid,name==='junghwajeon'?43:53,len,48,Math.round(len/.78),0xb9afa1,.105,.019);
    pave(0,mid,4.8,len,5,Math.round(len/.78),0xc5bcab,.157);
    pave(0,mid,2.16,len,2,Math.round(len/.78),0xd2c6b2,.213);
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.font='bold 61px serif';ctx.textAlign='center';ctx.fillStyle='#443a32';
    const points=[],tex=[];
    for(const a of both)ranks.forEach((rank,i)=>{
      const x=a*4.6,z=start+1+(len-2)*i/11,y=H(x,z)+.105;
      box(x,y+.06,z,.69,.19,.57,0xab9e8c);
      box(x,y+.48,z,.38,.67,.22,stone);
      part('arch',x,y+.8,z,.38,.14,.22,stone);
      solid(x,z,.31);
      if(a===1)Array.from(rank).forEach((ch,k)=>ctx.fillText(ch,128*i+64,78+70*k));
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        points.push(x+(u-.5)*.36,y+.21+v*.57,z+.112);tex.push((i+u)/12,v);
      }
    });
    const geo=new T.BufferGeometry(),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    group.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.35})));
  }
  // Local view estimates. Leave the central lanes clear even at closed gates.
  function rail(x,z,n,step=1.85,along=false){
    const pt=i=>[x+(along?0:i*step),z+(along?i*step:0)];
    for(let i=0;i<n;i++){
      const [u,v]=pt(i),y=H(u,v)+.13;
      round(u,y+.04,v,.31,.085,.31,0x484742);
      round(u,y+.46,v,.056,.85,.056,0x797570);
      solid(u,v,.125);
      if(i){
        const [l,t]=pt(i-1),h=H(l,t)+.13;
        const m=box((u+l)/2,(h+y)/2+.8,(t+v)/2,along?.035:step,.038,along?step:.035,0x545052);
        m[along?9:1]=y-h;
      }
    }
  }
  function lamp(x,z){
    const y=H(x,z);
    round(x,y+2.42,z,.135,4.95,.135,0x373935);
    round(x,y+.37,z,.26,.82,.26,0x3d4140);
    for(const a of both){
      box(x+a*.47,y+4.87,z,.99,.095,.1,0x353b40);
      round(x+a*.89,y+4.8,z,.47,.17,.47,0x343738);
      round(x+a*.89,y+4.69,z,.39,.08,.39,0xffedcd);
    }
    solid(x,z,.18);
  }
  function grove(rows){
    for(const [x,z,h,k] of rows)tree(x,z,h,k);
  }
  function fountain(){
    // Match the original pool polygon, rim, central jet and beds in landmarks-meta.
    const [cx,z]=garden.poolC,y=garden.poolTop-.29,bronze=0x445849;
    solid(cx,z,6.84);
    for(const side of both)solid(cx,z+side*5.85,3.48);
    // Cast animal figures and fine arcing water jets around the central bowl.
    for(let j=0;j<4;j++){
      const angle=j*Math.PI/2+.7854,dx=Math.sin(angle),dz=Math.cos(angle);
      const put=(r,h,w,b,l)=>part('arch',cx+dx*r,y+h,z+dz*r,w,b,l,bronze,angle);
      round(cx+3.35*dx,y+.26,z+3.35*dz,.97,.42,.97,bronze);
      put(3.35,.81,.52,.87,.54);put(3.21,1.19,.37,.38,.41);put(3.03,1.27,.29,.18,.25);
    }
    // The offline collector consumes the same nozzles without starting
    // a browser effect or retaining a live reference to this group.
    fountainSource={centre:[cx,y,z],reach:200};
    if(!collect){
      let field=null,gone=false;
      cleanup.push(()=>{gone=true;field?.dispose();});
      import(new URL('../app-ext/fountains.js',import.meta.url).href).then(F=>{if(!gone)field=F.jetField(T,group,F.gardenJets(cx,y,z),fountainSource.reach);}).catch(e=>console.warn('Garden fountain',e));
    }
    for(const [x0,x1,z0,z1] of garden.beds){
      const mx=(x0+x1)/2,mz=(z0+z1)/2;
      // Low, clipped perimeter and a second diamond around a clear centre.
      for(const side of both)for(let j=0;j<22;j++){
        const t=j/22;
        for(const [u,v] of [[side*3.7,(t-.5)*11],[(t-.5)*7.4,side*5.5],
          [side*2.7*Math.sin(t*Math.PI),4.15*Math.cos(t*Math.PI)]]){
          const x=mx+u,z=mz+v;
          plant(x,H(x,z)+.32,z,.93,.62,.95,j%3?0x54642d:0x64763d);
        }
      }
    }
    for(const a of both){
      for(const [x,z,h] of [[16,26,8],[19,34,9],[24,43,7],[26,67,11]])tree(a*x,z,h);
      for(let i=0;i<4;i++)tree(a*(38+rand()*3),-19+i*8,12+rand()*4,'pine');
    }
  }
  let channel,fountainSource;
  function waterway(half,span){
    const cd=name==='changdeok-bridge',ok=name==='okcheongyo';
    channel=[half,span,cd?2.45:ok?2.02:1.12];
    // The approach and deck retain the KHS mesh. Close the channel at each bank.

    for(const a of both){
      const dz=1.05;
      for(let i=0;i<14;i++){
        const x=a*(half+(i+.5)*dz);
        // Stagger the cap joints and keep walkers out of the recessed channel.
        for(const b of both){
          const z=b*span,y=H(x,z);
          box(x,y+.13,z,1.07,.55,.48,0x958b77);
          solid(x,z,.32);
          if(i===13)for(let k=0;k<=Math.ceil(span);k++)solid(x,b*k*span/Math.ceil(span),.34);
          box(x,y+.41,z,1.08,.13,.55,stone);
          if((i+2*a+b)%4===0)shrubs(x,z+b*1.15,.83,!ok&&i%3===0);
        }
        for(let j=0;j<5;j++){
          const z=(j-2)*span*.4,hh=H(x,z);
          const m=part('brook',x,hh+.001,z,1.07,.15,span*.412,0x495847);
          m[1]=H(x+.525,z)-H(x-.525,z);
          m[9]=H(x,z+.2*span)-H(x,z-.2*span);
          if(j===0||j===4)part('arch',x+.34*rand(),hh+.07,z*1.12,.28+rand()*.34,.14,.29,0x847b69);
        }
      }
      if(ok){
        for(const [u,v,h] of [[8,-8,6],[13,-8,7],[18,-9,6],[16,8,5]])tree(a*u,v,h);
      }else if(cd){
        for(const [u,v,h] of [[10,10,12],[17,11,14],[20,-11,10]])tree(a*u,v,h);
      }else{
        for(const [u,v,h] of [[8,-7,12],[10,7,13],[15,-8,14],[17,10,11]])tree(a*u,v,h);
      }
    }
  }
  if(name==='geunjeongjeon')court(37,81);
  if(name==='seokjojeon')fountain();
  if(name==='junghwajeon'||name==='myeongjeongjeon'){
    const j=name==='junghwajeon';
    court(j?22:18,j?54:59);
    for(const a of both){
      if(j){
        if(a>0)grove([[27,-9,13],[31,8,15],[30,22,12],[28,39,14],[31,48,11]]);
        else grove([[-28,-9,11],[-25,5,9],[-30,44,13]]);
      }else{
        for(const [x,z,h] of [[44,-8,12],[47,9,15],[45,26,11],[51,35,14]])tree(a*x,z,h);
      }
      for(let i=0;i<5;i++)tree(a*(6+i*7),-28-i%3*2,(j?8:13)+i%3*2);
    }
  }
  if(name==='gyeonghoeru'){
    for(const a of both){
      for(let i=0;i<9;i++)tree(-55+i*12,a<0?-72-rand()*9:78+rand()*7,13+rand()*6,i%3?'pine':'zelk');
    }
    for(const z of [-56,-40,-19,-6,17,35,52])tree(-106,z,12+Math.sin(z)*2);
  }
  if(name==='gwanghwamun'){
    // 월대 계단과 돌난간은 광장 모델의 보행 경사면에 맞춰 만든다 (scripts/gwanghwamun/woldae.mjs).
    for(const a of both){
      pave(a*20,28,10,28,9,24,0x899050,.085,0);
      rail(a*10.4,11,3,2.15,true);
      for(const [x,z,h] of [[37,-7,8],[45,-11,9],[54,-8,8]])tree(a*x,z,h,'pine');
    }
  }
  if(name==='heungnyemun'){
    pave(0,49,76,82,58,68,0xd2b58a,.135,0);
    pave(0,49,6.2,82,6,76,0xc6b9a4,.193,.021);
    for(const a of both)rail(a*4.5,9.8,4,1.65,true);
    rail(19,69,6,3.3);rail(19,74,6,3.3);
    label(-6.1,11,'흥례문');
    grove([[-68,-26,11],[-58,-25,12],[-54,-32,9],[62,-24,10],[69,-19,12]]);
  }
  if(name==='donhwamun'){
    // The terrace and the stairs stand all the time (terrace.js)
    for(const a of both){
      wall(26*a,1.2,22);
      for(const [x,z,h] of [[15,-18,15],[19,-26,16],[26,-24,14],[34,-34,13]])tree(a*x,z,h);
    }
    label(12.8,9,'돈화문');
  }
  if(name==='injeongmun'){
    pave(0,15,28,16,23,14,0xc3ab86,.09,0);
    pave(0,15,4.6,16,4,16,stone,.14);
    for(const a of both){
      pave(a*12.9,13,7,8,6,7,0xcab390,.108,0);
      rail(a*3.1,8,3,1.55,true);
    }
    label(-8,6.5,'인정문');
  }
  if(name==='honghwamun'||name==='daehanmun'){
    const hong=name==='honghwamun';
    pave(0,hong?8.7:9,17,5,17,6,stone,.1);
    for(const a of both){
      wall(a*(hong?12.5:10.25),1.6,hong?8.1:4.1);
      if(hong)tree(a*23,9,13);
      else for(const [x,z,h] of [[12,-9,11],[18,-13,14],[24,-23,12]])tree(a*x,z,h);
    }
    if(hong){
      label(-9.7,13.8,'창경궁',true);lamp(-13,14.2);
      pave(0,12.7,27,3.2,32,5,0xaaa398,.12);
      pave(0,14.15,24,.32,40,1,0xdab851,.15);
    }
    if(!hong){
      // The stone wall runs north from the ticket counter at a slight bend.
      for(const [x,z,h] of [[16,17,10],[22,17.4,12],[30,17.8,13],[39,18.1,10],[48,18.4,14],[54,18.6,11]]){
        tree(x,z,h,'gink');
        for(const a of both)box(x+a*.76,H(x,z)+.1,z,.12,.17,1.64,0x898475);
      }
      lamp(26,17.6);lamp(44,18.2);
      label(9.6,3,'대한문');
      pave(0,15,24,7,24,7,0xb1a99b,.104);
      for(const a of both)pave(a*6.8,15,.32,7,1,8,0x686861,.124);
      for(let i=0;i<10;i++){
        const x=14.6+4.28*i,z=14.1+i*.23;
        pave(x,z,4.28,5,6,8,0xb9a994,.135);
        pave(x,z+1.32,4.28,.4,8,1,0xd4ae5f,.156);
      }
    }
  }
  if(name==='junghwamun'){
    pave(0,9,42,4,32,5,0xc8a99a,.13,0);
    pave(0,14,21,14,19,14,0xc9af89,.095,0);
    pave(0,14,5,14,5,15,stone,.156);
    for(const a of both){
      for(let i=0;i<5;i++){
        const x=a*[12,19,22,24,29][i],z=[1,-5,6,-8,4][i];
        tree(x,z,i?10+i%3:6,i%2?'zelk':'pine');if(i>2)shrubs(x,z,1.3);
      }
    }
  }
  if(name==='okcheongyo'||name.endsWith('-bridge')){
    const deok=name==='deoksu-bridge',cd=name==='changdeok-bridge';
    waterway(cd?7.2:deok?3.7:4.55,cd?5.4:deok?3.5:5.9);
    // The joint stones already lift the deck above the ground. Ease the
    // next two courses into the path instead of adding a second step.
    const mid=cd?15:16,run=cd?15:7.2,lift=cd ? .118 : .115;
    const ramp=b=>{
      const end=run*.5-Math.abs(Math.abs(b)-mid);
      const lip=deok&&Math.abs(b)<mid ? .002 : .012;
      return lip+(lift-lip)*Math.max(0,Math.min(1,end/1.7));
    };
    for(const a of both)pave(0,a*mid,cd?6:5.9,run,6,cd?18:8,stone,ramp);
    if(name==='okcheongyo'){
      for(const a of both)wall(a*18,-28,19);
      label(-6,-24,'명정문');
    }
    if(deok){
      grove([[-6,17,13],[7,19,14,'pine'],[-7,24,12],[6,27,14],[-6,33,13],[8,34,11]]);
      lamp(5.6,15);label(4.5,16,'금천교');rail(-5,13,9,2.6,true);
    }
  }
  const patch={x:ox,z:oz,r:104,items,paving,c,s};
  if(collect){
    if(!channel&&(name==='okcheongyo'||name.endsWith('-bridge')))throw Error('Expected a bridge channel');
    collect({group,buckets,trees,labels,channel,fountainSource,pos,colors,uv,indices,patch});
    obstacles.set(obj,patch);
    return ()=>{obstacles.delete(obj);};
  }
  if(pos.length){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const noise=new Uint8Array(256*256*4);
    for(let i=0;i<noise.length;i+=4){
      const grain=168+rand()*73+7*Math.sin(i*.002)+6*Math.cos(i*.008);
      noise.set([grain,grain,grain,255],i);
    }
    const map=new T.DataTexture(noise,256,256);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
    map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
    const floor=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.94,vertexColors:true}));
    floor.receiveShadow=true;group.add(floor);
  }
  for(const [key,rows] of Object.entries(buckets)){
    const geo=fittingGeometry(T,key);
    const water=key==='brook';
    const material=new T.MeshStandardMaterial({roughness:water ? .26:.82});
    // Ray/plane intersection below the terrain cap. The near arch, masonry
    // and water move in perspective without cutting streamed map tiles.
    const recess=water?`
      vec2 ax=vec2(${c.toFixed(8)},${(-s).toFixed(8)});
      vec2 az=vec2(-ax.y,ax.x);
      vec2 baseSite=vSite.xz-vec2(${ox.toFixed(5)},${oz.toFixed(5)});
      vec3 eyeSite=vSite-cameraPosition;
      vec2 qSite=vec2(dot(ax,baseSite),dot(az,baseSite));
      vec2 dSite=vec2(dot(ax,eyeSite.xz),dot(az,eyeSite.xz))/max(.26,-eyeSite.y);
      float spanSite=${channel[1].toFixed(3)},depthSite=${channel[2].toFixed(3)};
      float halfSite=${channel[0].toFixed(3)};
      float sxSite=sign(qSite.x);
      float txSite=(abs(qSite.x)-halfSite)/max(.001,-sxSite*dSite.x);
      float tzSite=(spanSite-sign(dSite.y)*qSite.y)/max(.001,abs(dSite.y));
      float endSite=(halfSite+14.65-abs(qSite.x))/max(.001,sxSite*dSite.x);
      float tSite=clamp(min(txSite,min(tzSite,endSite)),0.,depthSite);
      vec2 pSite=qSite+tSite*dSite;
      float ySite=depthSite-tSite;
      vec2 tileSite=vec2((tSite==tzSite?pSite.x:pSite.y)*1.13,ySite*2.65);
      tileSite.x+=.48*mod(floor(tileSite.y),2.);
      vec2 jointSite=fract(tileSite);
      float gritSite=fract(sin(dot(floor(tileSite),vec2(53.7,19.6)))*1245.);
      float shadeSite=.68+.28*gritSite;
      if(min(jointSite.x,jointSite.y)<.036)shadeSite*=.53;
      if(ySite>.001){
        vec3 rockSite=vec3(.33,.297,.248)*shadeSite;
        if(txSite<min(tzSite,endSite)){
          float rSite=spanSite*.415;
          vec2 arcSite=vec2((abs(pSite.y)-spanSite*.49)/rSite,(ySite-.05)/(depthSite*.76));
          float radSite=length(arcSite);
          if(radSite<1.)rockSite=vec3(.018,.022,.017)*(.4+radSite*.6);
          else if(radSite<1.19)rockSite=vec3(.37,.34,.29)*(.62+.26*step(.05,fract(atan(arcSite.y,arcSite.x)*6.)));
        }
        diffuseColor.rgb=rockSite*(.46+.48*ySite/depthSite);
      }else{
        float waveSite=sin(pSite.y*16.+sin(pSite.x*4.))*sin(pSite.x*6.+sin(pSite.y*18.));
        diffuseColor.rgb*=.78+.125*waveSite+.06*sin(41.*pSite.y+pSite.x*3.);
        diffuseColor.rgb*=smoothstep(halfSite-.5,halfSite+2.,abs(pSite.x))*.75+.25;
      }
    `:'';
    if(water||key==='shrub'||key==='block'){
      // World coordinates keep the grain continuous across adjacent instances.
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nvSite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='varying vec3 vSite;\n'+shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\n'+(water?
          recess:
          'vec3 pSite=floor(vSite*42.); float grainSite=fract(dot(fract(pSite*.1031),fract(pSite.zxy*.11369))*37.); diffuseColor.rgb*=.78+.35*grainSite;'));
      };
      material.customProgramCacheKey=()=>water?'khs-water-'+name:'khs-grain';
    }
    const mesh=new T.InstancedMesh(geo,material,rows.length);
    rows.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.setHex(color));});
    mesh.receiveShadow=true;mesh.castShadow=!water;group.add(mesh);
  }
  for(const [kind,mats] of Object.entries(trees)){
    if(source?.addTrees)cleanup.push(source.addTrees(kind,new Float32Array(mats),[ox,oy+6,oz,118]));
  }
  obstacles.set(obj,patch);
  return ()=>{obstacles.delete(obj);for(const free of cleanup)free();};
}

// Infill where a shared low-detail corridor was cut at triangle centroids.
// Only the short returns beyond the outermost columns are covered.
export function connect(T,obj,name,ground,draw=true){
  const wing=name==='heungnyemun'||name==='injeongmun';
  if(!wing&&name!=='deoksu-bridge')return;
  const parts=[],o=new T.Object3D();
  function block(x,y,z,w,h,d,color,angle=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(angle,0,0);
    o.updateMatrix();parts.push([o.matrix.clone(),color]);
  }
  let matrices;
  if(wing){
    const isH=name==='heungnyemun',root=new T.Group();
    if(!isH)root.rotation.y=-Math.PI/2;
    const edge=isH?8.1:8.25,end=isH?13:12.7,w=end-edge;
    for(const side of [-1,1]){
      const x=side*(edge+end)/2;
      block(x,-.24,0,w,1.06,2.2,0xb7ab98);
      block(x,1.97,0,w,3.4,.29,0xba7964);
      for(let j=0;j<4;j++)block(side*(edge+j*w/3),1.98,0,.23,3.53,.4,0x772e24);
      for(const y of [.41,1.22,3.46])block(x,y,0,w,.14,.43,0x803728);
      block(x,3.72,0,w,.33,1.12,0x325c4b);
      for(const s of [-1,1])block(x,4.01,s*.95,w,.16,2.16,0x404047,s*.39);
      block(x,4.48,0,w,.17,.34,0xbab2a0);
    }
    if(isH)root.position.z=-3.85;
    obj.add(root);obj=root;
  }else{
    // Follow the sampled ground at each paving joint, including the walk surface.
    // The lawn rises on the western bank. Ease the deck onto the paving.
    const deck=obj.children[0];
    obj.updateWorldMatrix(true,false);
    const point=new T.Vector3();
    const bank=(x,z)=>{
      point.set(x,0,z).applyMatrix4(obj.matrixWorld);
      return ground(point.x,point.z)-obj.matrixWorld.elements[13]+.13;
    };
    // Keep the tilt of the survey. The fitted palace datum can put the
    // crown below the terrain. Raise just this deck and its walking plane
    // together until the paving meets the higher bank across the full width.
    // The surveyed stone strip is about 3.5 m wide. The sandy walks
    // either side are 9 cm lower. Span the narrow joints in the strip.
    const top=(x,z)=>.27-.043*x-(Math.abs(z)>1.75 ? .09 : 0);
    let lift=0;
    for(const x of [-3.5,0,3.5])for(const z of [-3.025,0,3.025])
      lift=Math.max(lift,bank(x,z)-top(x,z));
    deck.position.y+=.19+lift;
    deck.rotation.z=-.043;
    const half=3.5,length=1.28,width=1.21,rows=7;
    // End the transition at a joint. Feather the last two courses
    // into the bank to avoid a step when the visitor leaves the paving.
    const level=(x,z,lane=z)=>{
      const edge=top(Math.sign(x)*half,lane)+lift;
      const t=Math.min(1,Math.max(0,(Math.abs(x)-half)/(5*length)));
      const run=(Math.abs(x)-half)/length;
      const paving=bank(x,z)-.113*Math.max(0,run-(rows-2))/2;
      return Math.max(paving,edge*(1-t)+paving*t);
    };
    const palette=[0xb2a38c,0xbcae97,0xc1b59f,0xb8ac98,0xafa28f];
    for(const s of [-1,1])for(let i=0;i<rows;i++)for(let j=-2;j<=2;j++){
      // The mesh ends in an uneven stone lip. Extend the first slab
      // under it along its own slope without moving any outer joint.
      const inset=i===0 ? .18 : 0,w=length+inset;
      const start=half+i*length,x=s*(start+(length-inset)/2),z=j*width;
      const a=level(s*start,z),b=level(s*(start+length),z),slope=(b-a)/length;
      block(x,(a+b)/2-.13-inset*.5*slope,z,w-.006,.26,width-.006,palette[(i*3+j+2)%5]);
      const m=parts.at(-1)[0].elements;
      m[1]=s*slope*m[0];
      m[9]=(level(x,z+width/2,z)-level(x,z-width/2,z))*m[10]/width;
    }
    // Read the plane of the same block under each foot. The matrices
    // also cover the 6 mm joints, without another terrain query per step.
    obj.userData.walkHeight=(x,z)=>{
      if(Math.abs(x)<=half)return top(x,z)+lift;
      const row=Math.min(rows-1,Math.floor((Math.abs(x)-half)/length));
      const col=Math.max(0,Math.min(4,Math.round(z/width)+2));
      const i=((x<0?0:rows)+row)*5+col;
      const m=matrices,k=16*i;
      return m[k+13]+m[k+5]/2+(x-m[k+12])*m[k+1]/m[k]+(z-m[k+14])*m[k+9]/m[k+10];
    };
    // A direct session needs exactly the same float planes, without the
    // rendered joints, GPU buffers or material.
    if(!draw){
      matrices=new Float32Array(16*parts.length);
      parts.forEach(([matrix],i)=>matrix.toArray(matrices,16*i));
      return;
    }
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.91}),parts.length);
  matrices=mesh.instanceMatrix.array;
  parts.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c));});
  mesh.name='palace-join-'+name;mesh.receiveShadow=true;mesh.castShadow=wing;obj.add(mesh);
}
