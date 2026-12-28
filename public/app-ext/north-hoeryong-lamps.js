// Slender blue lamp heads on the four inward-facing posts around
// Hoeryong square. See docs/NORTH_PHOTOS.md#hoeryong-lamps.
import { workshop, footprint, plotHeight } from './north-display-kit.js';

const {sin,cos,abs,hypot,PI,min,max,floor}=Math,tau=2*PI;
const posts=[[-28.267,9.631],[27.897,11.991],[-31.078,40.412],[31.638,47.679]];
const blue=0x20467e,sky=0x4071af,navy=0x142d58;
const cast=0x545351,grit=0xa79d8f,silver=0xd2d1c6,cream=0xeeeae0;
const rust=0x815643,iron=0x4b4440,white=0xffffff;
const blank=[225,20,0,0],panel=[9,6,124,244],lit=[302,119,175,90],rim=[302,23,175,96];

// The first half of the atlas is unlit. The second half is the
// fluted diffuser, selected separately by the small emission map.
function* sheet(T){
  const rgba=new Uint8Array(512*256*4);
  rgba.fill(255);
  const put=(u,v,r,g,b)=>{
    const i=(u+(255-v)*512)*4;
    rgba[i]=min(255,max(0,r));rgba[i+1]=min(255,max(0,g));rgba[i+2]=min(255,max(0,b));
  };
  const line=(x,y,u,v,p,q,width)=>{
    const dx=p-u,dy=q-v;
    const t=max(0,min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
    return (x-u-dx*t)**2+(y-v-dy*t)**2<=width**2;
  };
  const oval=(x,y,w,h,r)=>abs(hypot(x,y*w/h)-w)<r;
  function date(x,y){
    return oval(x-27,y-221,10,10,2.6)
      ||line(x,y,17,221,18,211,2.7)||line(x,y,18,211,26,199,2.7)
      ||line(x,y,26,199,34,199,2.7)||line(x,y,34,199,37,201,2.7)
      ||hypot(x-48,y-229)<3.6
      ||line(x,y,60,204,68,198,2.54)||line(x,y,68,198,68,230,2.72)
      ||line(x,y,61,231,76,231,2.44)
      ||oval(x-98,y-208,10,10.3,2.7)
      ||line(x,y,108,208,107,217,2.63)||line(x,y,107,217,100,230,2.63)
      ||line(x,y,100,230,92,231,2.7)||line(x,y,92,231,88,229,2.7);
  }
  for(let v=0;v<256;v++){
    for(let u=0;u<144;u++){
      const x=u-9,y=v-6,d=x-62;
      const n=3*cos(x*2.1)-6*cos(.152*x+y*.018)+sin(.4*y)*2;
      const red=y<84+d*d*.0061;
      const gold=red&&(line(x,y,43,67,75,26,2.7)||line(x,y,44,28,82,67,2.9)
        ||line(x,y,39,38,53,24,4)||line(x,y,62,68,62,23,2.64)
        ||line(x,y,62,23,62,16,4)||oval(d-3,y-42,22,18,2.5)&&y>28);
      if(gold)put(u,v,247+n,183+n,40+n);
      else if(red)put(u,v,191+n*1.7,25+n,33+n);
      else if(date(x,y)||y>238)put(u,v,45+n,91+n,157+n);
      else{
        const a=hypot(d+26,y-158),b=hypot(d-16,y-177);
        const haze=min(1,max(0,(158-y)*.009));
        const pale=abs(a-33)<1.6||abs(b-47)<1.7||a<15||b<23;
        const blue=pale?69:32*haze;
        put(u,v,245-blue+n,244-blue*.49+n,232+blue*.23+n);
      }
    }
    for(let u=151;u<200;u++){
      const n=sin(u*5.674+v*.043)*12+sin(u*1.531-v*.32)*7+sin(u*1.478+v*5.86)*9;
      put(u,v,222+n,222+n,219+n);
    }
    for(let u=277;u<501;u++){
      const flute=16*cos(u*.462)+8*cos(u*.924)+10*cos(v*.314);
      put(u,v,234+flute,237+flute,231+flute);
    }
    if(v%19===0)yield;
  }
  const tex=new T.DataTexture(rgba,512,256);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}

// Sweep the metal arms in a vertical plane. Keep an open return at
// each end so the tubes sit inside the cast neck and the lamp shell.
function sweep(k,pts,n,col){
  let prev;
  for(let j=0;j<pts.length;j++){
    const [x,y,r]=pts[j],a=pts[max(0,j-1)],b=pts[min(j+1,pts.length-1)];
    const u=b[0]-a[0],v=b[1]-a[1],len=hypot(u,v);
    const ring=Array.from({length:n},(_,i)=>{
      const t=i*tau/n,s=r*cos(t)/len;
      return [x-v*s,y+u*s,r*sin(t)];
    });
    if(prev)for(let i=0;i<n;i++){
      const h=(i+1)%n;
      k.face(prev[i],prev[h],ring[h],ring[i],col,null,.92);
    }
    prev=ring;
  }
}

function post(k){
  k.box(0,-.052,0,.544,.274,.531,grit);
  k.barrel(0,0,[[.074,.235,cast],[.124,.224,silver],[.214,.189,cream],
    [.715,.164,white],[.757,.163,cast],[.781,.171]],12);
  k.barrel(0,0,[[2.184,.152,silver],[5.641,.123,grit],[7.422,.102,cream],[7.706,.093]],12);
  for(const x of [-.201,.201])for(const z of [-.196,.196]){
    k.barrel(x,z,[[.079,.0335,iron],[.114,.0335,rust],[.119,.026]],6);
  }
  // Tapered socket and drain cover.
  k.box(0,.477,.157,.156,.315,.044,cream);
  k.box(0,.486,.181,.094,.215,.013,silver);
  for(const y of [.407,.521])k.box(0,y,.189,.052,.009,.009,cast);
  for(const y of [7.125,7.601]){
    k.barrel(0,0,[[y,.108,cast],[y+.033,.108,silver],[y+.068,.098]],10);
  }
  const metal=[156,8,39,235];
  for(let j=0;j<12;j++){
    const p=(i,y,r)=>[r*cos(i*tau/12),y,-r*sin(i*tau/12)];
    k.face(p(j,.781,.171),p(j+1,.781,.171),p(j+1,2.184,.152),p(j,2.184,.152),grit,metal,.87);
  }
  const neck=[[0,7.654,.067],[0,8.12,.062]];
  for(let i=1;i<=8;i++){
    const a=i*1.097/8;
    neck.push([.921*(1-cos(a)),8.12+.921*sin(a),.062-.0012*i]);
  }
  neck.push([1.924,9.671,.051],[2.116,9.731,.048],[2.376,9.769,.046]);
  sweep(k,neck,9,cream);
}

function blade(k){
  // Low blue shell, darker drip lip and a rounded lens set into it.
  const pos=(u,v,z)=>[2.812+u*.989-v*.148,9.865+u*.148+v*.989,z];
  const ring=(i,v,w,d)=>pos(w*cos(i*tau/18),v,-d*sin(i*tau/18));
  const profile=[[-.156,.431,.116,white,lit],[-.129,.512,.163,white,rim],
    [-.076,.527,.174,navy],[-.067,.684,.212,blue],
    [-.021,.713,.229,sky],[.064,.61,.205,blue],[.132,.462,.168,sky],[.171,.306,.101]];
  for(let i=0;i<18;i++){
    const p=(j,a)=>ring(j,...profile[a]);
    k.face(pos(0,-.161,0),p(i+1,0),p(i,0),null,white,[384,211,0,0]);
    for(let a=0;a<profile.length-1;a++){
      k.face(p(i,a),p(i+1,a),p(i+1,a+1),p(i,a+1),profile[a][3],profile[a][4],.91);
    }
    k.face(pos(0,.171,0),p(i,7),p(i+1,7),null,blue);
  }
  for(let i=-3;i<=3;i++){
    const u=i*.075;
    k.face(pos(u-.011,.168,.084),pos(u+.011,.168,.084),pos(u+.011,.199,.075),pos(u-.011,.199,.075),navy);
    k.face(pos(u-.011,.168,-.084),pos(u+.011,.168,-.084),pos(u+.011,.199,-.075),pos(u-.011,.199,-.075),navy);
    for(const s of [-1,1]){
      const w=u+s*.011;
      k.face(pos(w,.165,-.086),pos(w,.165,.086),pos(w,.199,.075),pos(w,.199,-.075),blue);
    }
    k.face(pos(u-.011,.199,-.075),pos(u+.011,.199,-.075),pos(u+.011,.199,.075),pos(u-.011,.199,.075),sky);
  }
}

// Roll the canvas over its two rails. Its reverse is printed the
// right way round when approached from the other end of the street.
function hang(k,sign){
  const x=sign*.968,y=3.499,w=1.393,h=2.655;
  for(const t of [-1,1]){
    const top=y+t*h/2;
    k.barrel(0,0,[[top-.091,.164,cast],[top+.091,.164]],12);
    k.box(sign*.126,top,.062,.146,.129,.167,rust);
    k.box(sign*.878,top,0,1.754,.069,.068,silver);
    k.box(sign*1.775,top,0,.063,.113,.111,blue);
    k.box(x,top-t*.033,0,w,.106,.081,t===1?0xa5222f:blue);
  }
  const point=(u,v,t)=>{
    const bulge=.053*sin(PI*v);
    return [x+w*(u-.5),y+h*(.5-v),.021*t+bulge*(1+.264*sin(u*tau*3.47+v*2.1))];
  };
  for(let i=0;i<12;i++)for(let j=0;j<4;j++){
    const p=(a,b,t)=>point((i+a)/12,(j+b)/4,t);
    const tile=(u,v)=>[panel[0]+u*panel[2]/12,panel[1]+v*panel[3]/4,panel[2]/12,panel[3]/4];
    k.face(p(0,1,1),p(1,1,1),p(1,0,1),p(0,0,1),white,tile(i,j),.968);
    k.face(p(1,1,-1),p(0,1,-1),p(0,0,-1),p(1,0,-1),white,tile(11-i,j),.968);
    if(i===0||i===11){
      const u=i===0?0:1;
      k.face(p(u,0,1),p(u,1,1),p(u,1,-1),p(u,0,-1),j?cream:0xba2735);
    }
  }
  // One red pennant angled up and out from the outer bracket.
  sweep(k,[[-sign*.078,4.71,.028],[-sign*1.117,5.646,.027]],6,iron);
  const edge=(j,t)=>{
    const p=j/10;
    return [-sign*(.356+.739*t+.236*p+.057*sin(7*p)),
      4.944+.668*t-.975*p,p*(.084+.144*sin(p*5.78+t*3.641))];
  };
  for(let i=0;i<10;i++)for(let j=0;j<5;j++){
    const a=edge(i+1,j/5),b=edge(i+1,(j+1)/5),c=edge(i,(j+1)/5),d=edge(i,j/5);
    const l=15+j*22,t=12+i*6.5;
    k.face(a,b,c,null,0xffebd9,[l,t,22,6.5],.94);
    k.face(c,d,a,null,0xffebd9,[l+22,t+6.5,-22,-6.5]);
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const blocks=[],a=site.angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(site.x/1000),tz=floor(site.z/1000);
  let stopped=false,job,mesh,cut,day,june=false,dark=false;
  const glass=new T.DataTexture(new Uint8Array(8*16*4),8,16);
  glass.magFilter=glass.minFilter=T.LinearFilter;
  glass.needsUpdate=true;
  function watch(h,now=Date.now()){
    if(stopped)return;
    h??=globalThis.__game?.clockH?.()??12;
    const night=h<6||h>=18;
    if(dark!==night){
      dark=night;
      // Keep the outer lip several stops below the centre of the lens.
      const pixels=glass.image.data;
      for(let j=0;j<16;j++){
        const l=dark?(.089+.88*cos(j*PI/30)**2)*(j%2 ? .91:1):0;
        for(let i=4;i<8;i++)pixels.set([246*l,188*l,99*l,255],4*(8*j+i));
      }
      glass.needsUpdate=true;
    }
    const date=floor((now+32400000)/86400000);
    if(day===date)return;
    day=date;june=new Date(date*86400000).getUTCMonth()===5;
    if(mesh)mesh.geometry.setDrawRange(0,june?mesh.geometry.index.count:cut);
  }
  function* build(ground){
    const k=workshop(T,256,blank),heights=[];
    for(const [x,z]of posts){
      const px=site.x+c*x-s*z,pz=site.z+s*x+c*z,y=ground(px,pz);
      heights.push(y-242);
      blocks.push(footprint({x:px,z:pz,y,angle:site.angle},.233,-.233,.233,7.712));
      k.place(x,y-242,z,x<0?0:180);
      post(k);blade(k);yield;
    }
    const normal=k.count;
    for(let i=2;i<4;i++){
      const [x,z]=posts[i];
      k.place(x,heights[i],z,0);
      hang(k,x<0?1:-1);yield;
    }
    const map=yield* sheet(T);
    const material=new T.MeshLambertMaterial({
      map,emissive:0xffffff,emissiveMap:glass,vertexColors:true,side:T.DoubleSide
    });
    mesh=new T.Mesh(k.finish(),material);
    cut=mesh.geometry.index.array.indexOf(normal);
    if(day===undefined)watch();
    mesh.geometry.setDrawRange(0,june?mesh.geometry.index.count:cut);
    mesh.position.set(site.x,242,site.z);
    mesh.rotation.y=-site.angle*PI/180;
    mesh.name='KP Hoeryong lamps';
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
  return {ready,watch,dispose(){
    if(stopped)return;
    stopped=true;
    job?.return();glass.dispose();
    if(!mesh)return;
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
