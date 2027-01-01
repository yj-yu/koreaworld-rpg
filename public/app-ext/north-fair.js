// Temporary refreshments on the public forecourt of the Electronics Hall.
// All poses and shelves share one draw. The highlights on the glass are
// an independent, close-only surface so the products can show through.
import {figureTier} from './north-tiers.js';
import {baseOf} from '../lib/tier-set.js';
const {min,max,sin,cos,PI,abs}=Math;

export function decodeKiosk(T,bytes){
  const file=new DataView(bytes);
  if(bytes.byteLength<20||file.getUint32(0)!==0x4b504531)throw Error('Missing KP exhibition stall');
  const n=file.getUint16(4,true),fixed=file.getUint16(6,true),split=file.getUint16(8,true);
  const nc=file.getUint16(10,true),count=file.getUint32(12,true),shell=file.getUint32(16,true);
  if(!fixed || fixed>=split || split>=n || !nc || nc>255 || !shell || shell>=count ||
    count%3 || shell%3 || bytes.byteLength!==20+nc*4+2*count+7*n+6*(n-fixed))
    throw Error('Incomplete KP exhibition stall');
  const paint=new T.Color(),colors=new Uint8Array(nc*3);
  for(let i=0;i<nc;i++){
    paint.setHex(file.getUint32(20+i*4,true));
    colors[3*i]=Math.round(paint.r*255);
    colors[3*i+1]=Math.round(paint.g*255);
    colors[3*i+2]=Math.round(paint.b*255);
  }
  const index=new Uint16Array(bytes,20+nc*4,count).slice();
  for(let i=0,j=0;i<count;i++){
    j=(index[i]+j)&65535;
    if(j>=n)throw Error('Invalid KP exhibition triangle');
    index[i]=j;
  }
  const mm=new Int16Array(bytes,20+nc*4+count*2,n*3).slice();
  for(let j=3;j<mm.length;j++)mm[j]+=mm[j-3];
  const pigment=new Uint8Array(bytes,bytes.byteLength-n,n),rgb=new Uint8Array(n*3);
  for(let i=0;i<n;i++){
    const k=3*pigment[i];
    if(k>=colors.length)throw Error('Invalid KP exhibition colour');
    rgb[i*3]=colors[k];rgb[i*3+1]=colors[k+1];rgb[i*3+2]=colors[k+2];
  }
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(index,1));
  g.setAttribute('position',new T.BufferAttribute(mm,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3,true));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];
  let offset=20+nc*4+count*2+6*n;
  for(const [lo,hi] of [[fixed,split],[split,n]]){
    const delta=new Int16Array(n*3);
    delta.set(new Int16Array(bytes,offset,(hi-lo)*3),lo*3);
    offset+=(hi-lo)*6;
    g.morphAttributes.position.push(new T.BufferAttribute(delta,3));
  }
  g.boundingSphere=new T.Sphere(new T.Vector3(395,1176,0),3400);
  const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
  const kiosk=new T.Mesh(g,surface);
  kiosk.name='KP exhibition kiosk';
  kiosk.castShadow=kiosk.receiveShadow=true;
  kiosk.scale.setScalar(.001);
  kiosk.userData.shell=shell;
  return kiosk;
}

function cabinet(T){
  const positions=[],colors=[];
  function pane(left,right,drop,bottom,top,alpha,depth){
    const c=[.56,.78,.93];
    const a=[left,bottom,depth],b=[right,bottom,depth],
      p=[right+drop,top,depth],q=[left+drop,top,depth];
    for(const v of [a,b,p,a,p,q]){
      positions.push(...v);
      colors.push(...c,alpha*(v[1]===top?1:.48));
    }
  }
  for(let j=-1;j<=1;j++){
    const x=j*1318;
    for(const [a,b] of [[155,568],[610,1004]]){
      pane(x-630,x+630,0,a,b,.196,896);
      pane(x-530,x-438,267,a,b,.26,897);
      pane(x-418,x-393,267,a,b,.13,897);
      pane(x+215,x+231,267,a,b,.19,897);
    }
  }
  function shade(x,z,w,d,alpha){
    // A soft contact patch, batched with the glazing. Keep the outside
    // corners transparent so the seam is invisible when walking around.
    const edge=[[-w,-d],[-w,d],[w,d],[w,-d],[-w,-d]];
    const ink=k=>colors.push(.035,.035,.049,k);
    for(let j=0;j<4;j++){
      const [u,v]=edge[j],[a,b]=edge[j+1];
      for(const [s,t,k] of [[u,v,1],[a,b,1],[a,b,1.26],[u,v,1],[a,b,1.26],[u,v,1.26]]){
        positions.push(x+s*k,3,z+t*k);
        ink(k===1?alpha:0);
      }
      positions.push(x,3,z,x+u,3,z+v,x+a,3,z+b);
      ink(alpha);ink(alpha);ink(alpha);
    }
  }
  shade(0,-32,2043,1023,.41);
  shade(0,650,2012,278,.36);
  shade(-2270,490,214,430,.37);
  shade(2740,235,404,294,.31);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),4));
  const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true});
  const glass=new T.Mesh(g,m);
  glass.name='KP exhibition glass';
  return glass;
}

function ease(t){
  const u=min(1,max(0,t));
  return u*u*(3-2*u);
}
export function serve(mesh,elapsed,still){
  const a=elapsed%8.3,b=elapsed%10.6;
  const w=mesh.morphTargetInfluences;
  w[0]=still?.23:ease((a-1.4)*1.1)*(1-ease((a-3.4)*.92));
  w[1]=still?.62:ease((b-3.15)*.84)*(1-ease((b-6.22)*.71));
}

// Fit the base to the continuous 8 cm tread below the stairs and ramps.
// The side tubs share the footprint. Never materialise around a player.
export function exhibition({T,scene,site,collider,bytes,x,z}){
  const a=site.angle*PI/180,c=cos(a),s=sin(a),y=site.y+.08;
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  function box(lo,b,hi,d,height){
    const pts=[...at(lo,b),...at(hi,b),...at(hi,d),...at(lo,d)];
    const xs=pts.filter((_,i)=>!(i%2)),zs=pts.filter((_,i)=>i%2);
    return {pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),low:y,top:y+height};
  }
  const bounds=[box(-2.08,-1.03,2.08,1.02,2.35),
    box(-2.502,.052,-2.06,.957,.51),box(2.16,-.22,3.29,.74,.95)];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh,glass,active=false;
  function show(value){
    if(active===value)return;
    if(value)collider?.addExtra(bounds);
    else collider?.removeExtra(bounds);
    mesh.visible=active=value;
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
    const u=pos.x-x,v=pos.z-z,d2=u*u+v*v;
    const reach=(game?.mobile?.lowSpecActive?45:75)+(active?8:0);
    if(h<9||h>=17.5||wx==='snow'||wx==='rain'||wx==='storm'||d2>reach*reach||
       (!active&&abs(u*c+v*s-.4)<3.44&&abs(v*c-u*s)<1.57)){
      show(false);
      return;
    }
    if(!mesh){
      mesh=decodeKiosk(T,bytes);
      glass=cabinet(T);
      mesh.add(glass);
      mesh.position.set(x,y,z);
      mesh.rotation.y=-a;
      mesh.onBeforeRender=()=>serve(mesh,performance.now()/1000,reduced?.matches);
      scene.add(mesh);
    }
    baseOf(mesh).setDrawRange(0,d2>42*42?mesh.userData.shell:Infinity);
    figureTier(T,mesh,Math.sqrt(d2),null,.001);
    glass.visible=d2<24*24;
    show(true);
    serve(mesh,seconds,reduced?.matches);
  }
  function dispose(){
    if(!mesh)return;
    show(false);
    scene.remove(mesh);
    for(const part of [mesh,glass]){
      part.geometry.dispose();
      part.material.dispose();
    }
    mesh=glass=null;
  }
  return {update,dispose};
}

// A temporary flower table at the Seomun stop in Hamhung. Fit the
// folding legs to the actual footway. Leave the kerb and cycle track open.
export function flowers({T,scene,collider,bytes,x,z}){
  const a=149.204*PI/180,c=cos(a),s=sin(a);
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  function box(left,back,right,front,base,top){
    const pts=[...at(left,back),...at(right,back),...at(right,front),...at(left,front)];
    const xs=pts.filter((_,i)=>!(i%2)),zs=pts.filter((_,i)=>i%2);
    return {pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),low:base,top};
  }
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh,bounds;
  function gesture(seconds){
    const phase=seconds%11;
    const w=mesh.morphTargetInfluences;
    w[0]=reduced?.matches ? .43 : ease((phase-1)*.65)*(1-ease((phase-6.4)*.58));
    w[1]=reduced?.matches ? .31 : ease((phase-2.3)*.68)*(1-ease((phase-5.2)*.68));
  }
  function hide(){
    if(!mesh?.visible)return;
    collider.removeExtra(bounds);
    mesh.visible=false;
  }
  function update(pos,light,seconds=performance.now()/1000){
    const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
    const dx=pos.x-x,dz=pos.z-z,d2=dx*dx+dz*dz;
    const range=(game?.mobile?.lowSpecActive?31:57)+(mesh?.visible?6:0);
    if(h<8 || h>=18 || wx==='snow' || wx==='rain' || wx==='storm' || d2>range*range)return hide();
    if(!mesh?.visible){
      const u=c*dx+s*dz,v=c*dz-s*dx;
      if(u>-1.52 && u<2 && v>-1.51 && v<1.15)return;
      // The nearby road chunk might still be loading on a fast arrival.
      const y=collider?.sidewalkAt?.(x,z);
      if(!Number.isFinite(y))return;
      if(!mesh){
        mesh=decodeKiosk(T,bytes);
        mesh.name='KP Seomun florist';
        mesh.rotation.y=-a;
        mesh.onBeforeRender=()=>gesture(performance.now()/1000);
        scene.add(mesh);
      }
      mesh.position.set(x,y,z);
      bounds=[box(-.96,-.064,.79,.65,y-.044,y+1.24),
        box(-.633,-.568,.348,-.057,y-.044,y+1.72),
        box(.916,-.118,1.376,.552,y-.047,y+1.706)];
      collider.addExtra(bounds);
      mesh.visible=true;
    }
    baseOf(mesh).setDrawRange(0,d2>41*41?mesh.userData.shell:Infinity);
    figureTier(T,mesh,Math.sqrt(d2),null,.001);
    gesture(seconds);
  }
  function dispose(){
    if(!mesh)return;
    hide();
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh=null;
  }
  return {update,dispose};
}
