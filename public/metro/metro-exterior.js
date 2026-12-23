// Street side of the walkable station. The hall, doorway planes, treads
// and landings use the same world coordinates as the pedestrian camera.
import { entranceRoute, entrySlope, entryLine, levelGate } from './metro-concourse.js';
import { pierClear } from './metro-clearance.js';
import { shift } from './metro-rail.js';

const {abs,ceil,hypot,max,min,PI}=Math;
const zinc=0xb9c4ca, frame=0x43535e, fascia=0x73838d, sill=0xd8d9d3, pane=0x6798a9;
const lift=(p,h)=>({...p,y:p.y+h});

// Sweep a section through both ends of a bend. Sharing the cross-section
// keeps the inside mitre closed even at the minimum turning radius.
function batch(T,origin) {
  const positions=[],colors=[],indices=[],palette=new Map();
  function section(a,b,left,right,bottom,top,hex) {
    let color=palette.get(hex);
    if(!color) palette.set(hex,color=new T.Color(hex));
    const n=positions.length/3;
    for(const p of [a,b]) {
      const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const x of [left,right]) for(const y of [bottom,top]) {
        positions.push(p.x-origin.x+c*x,p.y-origin.y+y,p.z-origin.z-s*x);
        colors.push(color.r,color.g,color.b);
      }
    }
    for(const i of faces) indices.push(n+i);
  }
  function box(p,w,h,d,y,hex) {
    section(shift(p,0,-d/2),shift(p,0,d/2),-w/2,w/2,y-h/2,y+h/2,hex);
  }
  function mesh(material,name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    // Flat shading derives face normals in the shader.
    g.computeBoundingSphere();
    const m=new T.Mesh(g,material);
    m.position.set(origin.x,origin.y,origin.z);
    m.name=name;
    m.receiveShadow=true;
    return m;
  }
  return {section,box,mesh};
}
const faces=[0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,1,5,7,1,7,3,0,2,6,0,6,4];

function gallery(solid,glass,route,mouth,accent,footing) {
  const {box,section}=solid;
  const points=route.points;
  // The street canopy contains the first flight or flat vestibule.
  const first=mouth.slope?14:1;
  const half=1.72;
  let post=points[first].d,pier=10;
  for(let i=first;i<points.length-1;) {
    const a=points[i];
    let j=i+1;
    const stair=points[j].step;
    while(j<points.length-1 && !!points[j+1].step===!!stair &&
        abs(points[j+1].yaw-a.yaw)<.32 && points[j+1].d-a.d<14 &&
        abs((points[j+1].y-points[j].y)-(points[j].y-points[j-1].y))<.001) j++;
    const b=points[j];
    section(a,b,-half,half,-.39,-.015,fascia);
    if(stair) {
      for(let k=i+1;k<=j;k++) {
        const p=points[k],q=points[k-1];
        section({...q,y:p.y},p,-1.53,1.53,-abs(p.y-q.y)-.04,.01,sill);
      }
    } else {
      section(a,b,-1.54,1.54,-.019,.01,sill);
      section(a,b,-.15,.15,.01,.025,0xe6b344);
    }
    section(a,b,-1.87,1.87,2.67,2.83,zinc);
    for(;post<=b.d;post+=2.15) {
      const p=route.at(post);
      for(const side of [-1,1]) {
        box(shift(p,side*half,0),.11,2.13,.11,1.59,frame);
        box(shift(p,side*1.56,0),.22,.05,.08,.95,frame);
      }
      box(p,3.73,.06,.07,2.85,fascia);
      box(p,3.16,.08,.14,2.63,sill);
    }
    for(const s of [-1,1]) {
      const x=s*half;
      section(a,b,x-.09,x+.09,-.17,.65,sill);
      section(a,b,x-.08,x+.08,.65,.73,frame);
      glass.section(a,b,x-.016,x+.016,.73,2.53,pane);
      section(a,b,x-.12,x+.12,2.49,2.68,frame);
      section(a,b,x-.13,x+.13,2.53,2.61,accent);
      section(a,b,s*1.46-.04,s*1.46+.04,.92,1,frame);
    }
    if(a.d>=pier && b.d<route.length-2 && footing(a,2.65,.58)) pier=a.d+14;
    i=j;
  }
}

// Short bays, continuous fascia and separated panes around the shared
// floor. Split the wall *at* each numbered door, including side entries.
function envelope(solid,glass,room,path,accent,footing) {
  const {half,depth,mouths}=room, mid=path.hall+depth/2;
  const floor=lift(room.origin,-5.1), centre=shift(floor,0,mid);
  const {box}=solid;
  box(centre,half*2+.45,.46,depth+.4,-.23,fascia);
  box(centre,half*2,.08,depth,.01,sill);
  box(centre,half*2+1.1,.24,depth+1,3.53,zinc);
  // Standing seams and paired clerestories break up the long roof.
  for(let x=-half+.6;x<half;x+=1.5)
    box(shift(centre,x,0),.046,.055,depth+.96,3.67,fascia);
  for(let x=-half+7;x<half-4;x+=14) {
    const p=shift(centre,x,0);
    box(p,7,.22,2.35,3.76,frame);
    for(let i=-2;i<=2;i++) box(shift(p,i*1.36,0),1.29,.057,2.17,3.90,pane);
  }
  for(const end of [-1,1]) {
    for(let i=0,n=ceil(half*2/14);i<=n;i++) {
      const p=shift(centre,(2*i/n-1)*(half-1),end*(depth/2-1));
      footing(p,1.04,1.04);
      box(p,.38,3.4,.38,1.72,sill);
    }
  }
  for(const side of [-1,1,0,2]) {
    const rear=side===2, short=!!side&&!rear;
    const anchor=shift(centre,short?side*half:0,short?0:(rear?1:-1)*depth/2);
    if(short) anchor.yaw-=PI/2;
    const length=short?depth/2:half;
    const at=x=>shift(anchor,x,0);
    const doors=mouths.filter(m=>m.side===side).map(m=>short?m.z-mid:m.x).sort((a,b)=>a-b);
    box(anchor,2*length+.6,.44,.45,3.21,frame);
    box(anchor,2*length+.64,.13,.49,3.11,accent);
    box(anchor,2*length+.12,.18,.15,2.91,sill);
    let from=-length;
    for(const door of [...doors,length+1.72]) {
      const to=door-1.72,w=to-from;
      if(w>.01) {
        const bay=at((from+to)/2);
        box(bay,w,.72,.23,.37,sill);
        box(bay,w,.11,.29,.75,zinc);
        glass.box(bay,w,2.07,.045,1.82,0x59869a);
        box(bay,w,.075,.14,2.28,frame);
        const n=ceil(w/1.93);
        for(let i=0;i<=n;i++) {
          const wide=i%4===0;
          box(at(from+w*i/n),wide?.2:.077,2.29,wide?.27:.115,1.78,wide?zinc:frame);
        }
      }
      from=door+1.72;
    }
  }
}

// The small street sign faces arriving pedestrians. Repeat the station
// name on both long fascias so it also reads from the opposite sidewalk.
function nameBoards(T,{station,room,path,accent}) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1d303e'; ctx.fillRect(0,0,512,96);
  ctx.fillStyle='#'+accent.toString(16).padStart(6,'0'); ctx.fillRect(0,86,512,10);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  function text(name,size,y,color) {
    ctx.fillStyle=color;
    ctx.font='bold '+size+'px sans-serif';
    const fit=min(size,Math.floor(size*472/ctx.measureText(name).width));
    ctx.font='bold '+fit+'px sans-serif';
    ctx.fillText(name,256,y);
  }
  text(station.labelName+'역',station.signEn?45:54,station.signEn?30:44,'#f2f5f6');
  if(station.signEn) text(station.signEn,21,68,'#c7d6de');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const board=new T.PlaneGeometry(6,1.125);
  const panel=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x656565,roughness:.58});
  const group=new T.Group();
  group.name='metro-station-fascia';
  for(const side of [-1,1]) {
    const p=shift(room.origin,0,path.hall+(side>0?room.depth:0)+side*.57);
    const sign=new T.Mesh(board,panel);
    sign.position.set(p.x,p.y-1.87,p.z);
    sign.rotation.y=p.yaw+(side<0?PI:0);
    group.add(sign);
  }
  return group;
}

export function stationZones(room,path,routes) {
  // Share the actual floor and canopy elevations with tree placement.
  const zones=[];
  const middle=path.hall+room.depth/2;
  const l=shift(room.origin,-room.half,middle),r=shift(room.origin,room.half,middle);
  zones.push([l.x,l.z,l.y-5.6,r.x,r.z,r.y-5.6,room.depth/2+.5,4.6]);
  for(const route of routes){
    let a=shift(route.points[0],0,-1.8);
    for(const b of route.points) {
      zones.push([a.x,a.z,a.y-.4,b.x,b.z,b.y-.4,1.96,3.55]);
      a=b;
    }
  }
  return zones;
}

export function stationExterior(T,plan,materials,surfaceAt) {
  const {room,path,accent,station,roads}=plan;
  const solid=batch(T,room.origin), glass=batch(T,room.origin);
  const routes=room.mouths.map(m=>entranceRoute(path,room,m));
  const zones=stationZones(room,path,routes);
  const exclusions=room.mouths.map(({lip})=>shift(lip,0,-1));
  const streets=roads.concat(station._ns || []);
  function footing(p,w,d) {
    const h=p.y-surfaceAt(p.x,p.z)-.36;
    if(h<.35) return false;
    if(exclusions.some(q=>hypot(q.x-p.x,q.z-p.z)<6)) return false;
    // Never plant a support on another approach, even where two
    // switchbacks overlap in plan at different heights.
    for(const route of routes) for(const q of route.points)
      if(q.y<p.y-.6 && abs(p.x-q.x)<3 && hypot(p.x-q.x,p.z-q.z)<2.2+w/2) return false;
    const radius=hypot(w+.38,d+.22)/2;
    if(!pierClear(p.x,p.z,radius,streets))return false;
    zones.push([p.x,p.z,p.y-h-.9,p.x,p.z,p.y-h-.9,radius,h+1]);
    solid.box(p,w,h+.42,d,-.52-h/2,0x999991);
    solid.box(p,w+.38,.33,d+.22,-.57,zinc);
    return true;
  }
  envelope(solid,glass,room,path,accent,footing);
  room.mouths.forEach((mouth,i)=>gallery(solid,glass,routes[i],mouth,accent,footing));
  const root=new T.Group();
  root.name='metro-exterior-'+station.id;
  root.add(solid.mesh(materials.solid,'metro-concourse-exterior'),glass.mesh(materials.glass,'metro-gallery-glass'));
  root.add(nameBoards(T,plan));
  plan.zones=zones;
  return root;
}

// Cast concrete on the plain boxes of the street halls, in world space so
// it needs no UVs: formwork lines every 1.2 m and panel joints every 2.4 m
// on walls and piers, rain stains running down, dirt at the foot, and
// the underside lit by light thrown up from the street (a soffit is never
// black by day). Only grey, unsaturated colours get it; painted metal and
// glass frames stay as they are. Pitches and strengths are by eye.
const FINISH=`
// no sin() hash: it breaks into dots where the GPU keeps fewer bits (Dave Hoskins' hash stays smooth)
float mfHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mfNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mfHash(i),mfHash(i+vec2(1,0)),f.x),mix(mfHash(i+vec2(0,1)),mfHash(i+vec2(1,1)),f.x),f.y);}
float mfLine(float v,float pitch,float w,float px){float d=abs(fract(v/pitch+.5)-.5)*pitch;return 1.-smoothstep(w,w+px,d);}
`;
function concreteFinish(material,state) {
  material.onBeforeCompile=s=>{
    s.uniforms.uMfDay=state;
    s.vertexShader='varying vec3 vMfW;\nvarying vec3 vMfR;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvMfW=(modelMatrix*vec4(transformed,1.)).xyz;\n// camera relative: world x and z are kilometres, too coarse in 32 bits for the slopes taken per pixel\nvMfR=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;');
    s.fragmentShader='uniform float uMfDay;\nvarying vec3 vMfW;\nvarying vec3 vMfR;\n'+FINISH+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
vec3 mfN=normalize(cross(dFdx(vMfR),dFdy(vMfR)));
float mfGrey=1.-smoothstep(.04,.12,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b));
mfGrey*=smoothstep(.12,.3,diffuseColor.g);
float mfDown=smoothstep(.5,.9,-mfN.y), mfSide=1.-smoothstep(.3,.7,abs(mfN.y));
float mfPx=max(length(fwidth(vMfR)),.002), mfDet=1.-smoothstep(.12,.6,mfPx);
// the underside is bare concrete: neutral grey whatever the box colour, a little darker towards the middle of a wide deck
if(mfDown>.01){
  float mid=mfNoise(mod(vMfW.xz,240.)*.08);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.395,.38)*(.92+.12*mid),mfDown);
  mfGrey=max(mfGrey,mfDown);
}
if(mfGrey>.01){
  vec2 t=normalize(vec2(-mfN.z,mfN.x)+1e-5);
  vec2 mfQ=mod(vMfW.xz,240.); // keep the noise inputs small: world x and z are kilometres and sin() loses precision
  float u=dot(mfQ,t), y=vMfW.y;
  float form=mfLine(y,1.2,.006,mfPx)*mfSide, joint=mfLine(u,2.4,.01,mfPx)*mfSide;
  float run=smoothstep(.62,1.,mfNoise(vec2(u*1.15,0.)))*smoothstep(.25,.75,mfNoise(vec2(u*.4+3.,y*.35)))*mfSide;
  float broad=mfNoise(mfQ*.35+y*.2), beam=mfLine(mfQ.x+mfQ.y,2.5,.03,mfPx)*mfDown;
  float k=mfGrey*mfDet;
  diffuseColor.rgb*=(1.+mfDet*.14*(broad-.5))*(1.-k*(.13*form+.2*joint+.28*run+.35*beam));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.84,.8,.72),k*.6*run);
}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
// light thrown up by the sunlit street and walls onto the soffit and the lower sides
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.95,.92,.86)*uMfDay*(.55*mfDown+.12*mfSide);`);
  };
  material.customProgramCacheKey=()=>'metro-concrete-5';
}

export function streetStations(T,scene,layout,surfaceAt,streamer,reserve) {
  const day={value:1};
  const materials={
    solid:new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.64,metalness:.19}),
    glass:new T.MeshStandardMaterial({vertexColors:true,flatShading:true,transparent:true,opacity:.48,roughness:.23,metalness:.3,depthWrite:false})
  };
  concreteFinish(materials.solid,day);
  // the street bounce follows daylight: dark at night (env.dark is 1 after dusk)
  materials.solid.onBeforeRender=()=>{const d=+globalThis.__game?.env?.dark;day.value=Number.isFinite(d)?1-Math.min(1,d):1;};
  const active=new Map();
  function drop(key,entry) {
    reserve?.metro.replace(key);
    entry.root.removeFromParent();
    for(const mesh of entry.root.children) {
      if(mesh.isMesh) mesh.geometry.dispose();
      else {
        const board=mesh.children[0];
        board.geometry.dispose();
        board.material.map.dispose();
        board.material.dispose();
      }
    }
    active.delete(key);
  }
  function update(pos,main,extra) {
    const wanted=new Map();
    let changed=false;
    function consider(s,x,z,pin) {
      if((pos.x-x)**2+(pos.z-z)**2>760**2) return;
      const number=pin?.[3]||1,exit={s,pin,number};
      if(entrySlope(exit)<0) return;
      const line=entryLine(s,number,pin),direct=levelGate(exit);
      wanted.set(s.id+'/'+line+(direct?'/direct':''),{s,line,direct});
    }
    for(const s of main) consider(s,s.exitX,s.exitZ,s.exits?.[0]);
    for(const a of extra) consider(a.s,a.x,a.z,a.e);
    for(const [key,entry] of active) if(!wanted.has(key)) drop(key,entry);
    for(const [key,{s,line,direct}] of wanted) {
      const old=active.get(key);
      const plan=layout(s,line,direct,old?.stamp);
      if(!plan) continue;
      const root=stationExterior(T,plan,materials,surfaceAt);
      if(old) drop(key,old);
      scene.add(root);
      reserve?.metro.replace(key,plan.zones);
      changed=true;
      active.set(key,{root,stamp:plan.stamp});
    }
    if(changed && reserve)streamer.reserveRail(reserve);
  }
  return {update,dispose(){
    for(const [key,entry] of active) drop(key,entry);
    for(const m of Object.values(materials)) m.dispose();
  }};
}
