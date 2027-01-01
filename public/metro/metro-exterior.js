// Street side of the walkable station. The hall, doorway planes, treads
// and landings use the same world coordinates as the pedestrian camera.
import { entranceRoute, entrySlope, entryLine, levelGate } from './metro-concourse.js';
import { pierClear } from './metro-clearance.js';
import { shift } from './metro-rail.js';
import { medianAt } from '../props-ext/rail-viaduct.js';

const {abs,ceil,hypot,max,min,PI}=Math;
const zinc=0xb9c4ca, frame=0x43535e, fascia=0x73838d, sill=0xd8d9d3, pane=0x6798a9;
const panel=0xc6cacb, girder=0xa9aba8, concrete=0xa4a6a3;
// Vertex colours above one mark the lamps for the finish below.
const lamp='lamp';
const lift=(p,h)=>({...p,y:p.y+h});

// Sweep a section through both ends of a bend. Sharing the cross-section
// keeps the inside mitre closed even at the minimum turning radius.
function batch(T,origin) {
  const positions=[],colors=[],indices=[],palette=new Map();
  // A positive taper narrows the lower edge on both sides.
  function section(a,b,left,right,bottom,top,hex,taper=0) {
    let color=palette.get(hex);
    if(!color) palette.set(hex,color=hex===lamp?new T.Color(1.6,1.57,1.48):new T.Color(hex));
    const n=positions.length/3;
    for(const p of [a,b]) {
      const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const x of [left,right]) for(const y of [bottom,top]) {
        const u=y===bottom?x-Math.sign(x-(left+right)/2)*taper:x;
        positions.push(p.x-origin.x+c*u,p.y-origin.y+y,p.z-origin.z-s*u);
        colors.push(color.r,color.g,color.b);
      }
    }
    for(const i of faces) indices.push(n+i);
  }
  function box(p,w,h,d,y,hex,taper) {
    section(shift(p,0,-d/2),shift(p,0,d/2),-w/2,w/2,y-h/2,y+h/2,hex,taper);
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
      // The newel between the two escalators.
      section(a,b,-.36,.36,-.1,.86,sill);
      section(a,b,-.39,.39,.86,.94,frame);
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
    if(a.d>=pier && b.d<route.length-2 && footing(a,.95,.8,3)) pier=a.d+14;
    i=j;
  }
}

// Short bays, continuous fascia and separated panes around the shared
// floor. Split the wall *at* each numbered door, including side entries.
function envelope(solid,glass,room,path,accent,footing,beam) {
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
  // Portal frames: two columns under one cross beam, with edge girders
  // between the frames and strip lights on the soffit over the street.
  const n=ceil(half*2/14), bay=(half-1)*2/n;
  for(let i=0;i<=n;i++) {
    const p=shift(centre,(2*i/n-1)*(half-1),0);
    const feet=[-1,1].filter(end=>footing(shift(p,0,end*(depth/2-1)),1.04,1.04,0,true));
    // Over an avenue the frame stands on one wall pier in the median, as
    // the railway above does. Elsewhere only the floor beam shows.
    const middle=!feet.length && i%2===0 && footing.median(p);
    const drop=beam(p,depth,feet.length===2||middle?1.3:.8);
    for(const end of [-1,1]) {
      // The rainwater pipe stands on the outer face of the column.
      if(feet.includes(end))footing.pipe(shift(p,i%2?.3:-.3,end*(depth/2-.4)),drop);
      box(shift(p,0,end*(depth/2-1)),.38,3.4,.38,1.72,sill);
    }
    if(i<n) for(const x of [-.25,.25]) for(const z of [-.24,.24])
      box(shift(p,bay*(.5+x),depth*z),2.4,.07,.2,-.49,lamp);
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
    // Cladding hangs over the slab edge and hides the deck from below.
    box(shift(anchor,0,(short?side:rear?1:-1)*.12),2*length+(short?.1:.58),.66,.34,-.36,girder);
    let from=-length;
    for(const door of [...doors,length+1.72]) {
      const to=door-1.72,w=to-from;
      if(w>.01) {
        const bay=at((from+to)/2);
        box(bay,w,1.02,.23,.52,sill);
        box(bay,w,.11,.31,1.05,zinc);
        const n=ceil(w/1.93), step=w/n;
        // Every third group of four bays is closed with metal panels, the
        // way service rooms and shops interrupt the window ribbon.
        const closed=i=>n>7 && Math.floor(i/4)%3===1;
        for(let i=0;i<n;) {
          let j=i+1;
          while(j<n && closed(j)===closed(i)) j++;
          const span=at(from+step*(i+j)/2), wide=step*(j-i);
          if(closed(i)) {
            box(span,wide,1.8,.19,1.95,panel);
            box(span,wide,.035,.21,1.96,frame);
          } else {
            glass.box(span,wide,1.77,.045,1.98,0x59869a);
            box(span,wide,.075,.14,2.34,frame);
          }
          i=j;
        }
        for(let i=0;i<=n;i++) {
          const wide=i%4===0, inner=closed(i) && closed(i-1);
          if(inner) box(at(from+step*i),.035,1.8,.21,1.95,frame);
          else box(at(from+step*i),wide?.2:.077,wide?2.29:1.83,wide?.33:.15,wide?1.78:1.98,wide?zinc:frame);
        }
      }
      from=door+1.72;
    }
  }
}

// The station name on lit boxes along both long fascias and over the two
// ends, so it reads from every approach. One texture and one draw.
function nameBoards(T,solid,{station,room,path,accent,line}) {
  const W=896,H=128,wide=7.7,high=1.1;
  const canvas=document.createElement('canvas');
  canvas.width=W; canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1d303e'; ctx.fillRect(0,0,W,H);
  const paint='#'+accent.toString(16).padStart(6,'0');
  ctx.fillStyle=paint; ctx.fillRect(0,H-12,W,12);
  ctx.textAlign='center'; ctx.textBaseline='middle';
  // Seoul numbers its lines. The others keep the name alone.
  const numbered=/^[1-9]$/.test(line || '');
  const left=numbered?120:24;
  function text(name,size,x,y,room,color,weight='bold ') {
    ctx.fillStyle=color;
    ctx.font=weight+size+'px sans-serif';
    const wide=ctx.measureText(name).width, fit=min(size,Math.floor(size*room/wide));
    ctx.font=weight+fit+'px sans-serif';
    ctx.fillText(name,x,y);
  }
  if(numbered) {
    ctx.beginPath(); ctx.arc(68,58,43,0,PI*2);
    ctx.fillStyle=paint; ctx.fill();
    ctx.lineWidth=5; ctx.strokeStyle='#f2f5f6'; ctx.stroke();
    text(line,62,68,62,70,'#ffffff');
  }
  const free=W-left-24, name=station.labelName+'역';
  if(station.signEn) {
    text(name,74,left+free*.29,61,free*.54,'#f2f5f6');
    text(station.signEn,50,left+free*.79,63,free*.4,'#e4ecf0','');
  } else text(name,78,left+free/2,61,free,'#f2f5f6');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  const material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xa0a0a0,roughness:.58});
  const positions=[],normals=[],uvs=[],indices=[];
  const {half,depth,origin}=room, middle=shift(origin,0,path.hall+depth/2);
  function board(p) {
    // p faces along its own +z. The box stands on the canopy of a gallery
    // that arrives below it.
    solid.box(shift(p,0,-.13),wide+.16,high+.16,.24,0,frame);
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),n=positions.length/3;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      positions.push(p.x-origin.x+c*x*wide/2,p.y-origin.y+y*high/2,p.z-origin.z-s*x*wide/2);
      normals.push(s,0,c);
      uvs.push((x+1)/2,(y+1)/2);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  for(const side of [-1,1]) {
    for(const x of half>45?[-.62,0,.62]:half>24?[-.5,.5]:[0]) {
      const p=shift(middle,x*half,side*(depth/2+.77));
      p.y-=1.58;
      if(side<0) p.yaw+=PI;
      board(p);
    }
    const p=shift(middle,side*(half+.8),0);
    p.y-=1.58;
    p.yaw+=side*PI/2;
    board(p);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);
  mesh.position.set(origin.x,origin.y,origin.z);
  mesh.name='metro-station-fascia';
  return mesh;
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
  // A flare carries a narrow deck on a cross head. A framed column
  // ends in the beam above it, without a cap of its own.
  function footing(p,w,d,flare=0,framed=false) {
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
    solid.box(p,w,h+.42,d,-.52-h/2,concrete);
    if(flare) solid.box(p,flare,.62,d+.1,-.69,concrete,(flare-w)/2-.1);
    else if(!framed) solid.box(p,w+.38,.33,d+.22,-.57,zinc);
    return true;
  }
  footing.median=p=>{
    if(!plan.ways) return false;
    const y=p.y-1, at=medianAt(plan.ways(p.x,p.z),p.x,p.z,y,Math.cos(p.yaw),-Math.sin(p.yaw));
    if(!at || abs(at[0])>room.depth/2-.7) return false;
    // medianAt measures along (uz,-ux), the hall across (sin,cos).
    const q=shift(p,0,-at[0]);
    const h=q.y-surfaceAt(q.x,q.z);
    if(h<4 || exclusions.some(e=>hypot(e.x-q.x,e.z-q.z)<6)) return false;
    zones.push([q.x,q.z,q.y-h-.5,q.x,q.z,q.y-h-.5,1.1,h]);
    solid.box(q,2.2,h+.1,1.1,-.3-h/2,concrete);
    return true;
  };
  footing.pipe=(p,drop)=>{
    const h=p.y-surfaceAt(p.x,p.z)-drop+.2;
    if(h>1) solid.box(p,.15,h,.15,-drop-h/2,fascia);
  };
  // Cross beams keep 4.7 m clear over the street and stay off the stairs
  // that pass below the hall. Returns the depth of the underside.
  function beam(p,length,deep) {
    let room=deep;
    for(const z of [-.5,-.25,0,.25,.5]) {
      const q=shift(p,0,z*length);
      room=min(room,p.y-surfaceAt(q.x,q.z)-4.7);
      for(const route of routes) for(const w of route.points)
        if(w.y<p.y-.6 && hypot(w.x-q.x,w.z-q.z)<3.2) return 0;
    }
    if(room<.75) return 0;
    solid.box(p,1.16,room-.42,length-.1,-(room+.42)/2,concrete);
    return room;
  }
  envelope(solid,glass,room,path,accent,footing,beam);
  room.mouths.forEach((mouth,i)=>gallery(solid,glass,routes[i],mouth,accent,footing));
  const root=new T.Group();
  root.name='metro-exterior-'+station.id;
  const boards=nameBoards(T,solid,plan);
  root.add(solid.mesh(materials.solid,'metro-concourse-exterior'),glass.mesh(materials.glass,'metro-gallery-glass'));
  root.add(boards);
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
float mfLamp=step(1.2,vColor.r);
vec3 mfN=normalize(cross(dFdx(vMfR),dFdy(vMfR)));
float mfGrey=1.-smoothstep(.04,.12,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b));
mfGrey*=smoothstep(.12,.3,diffuseColor.g);
float mfDown=smoothstep(.5,.9,-mfN.y), mfSide=1.-smoothstep(.3,.7,abs(mfN.y));
float mfPx=max(length(fwidth(vMfR)),.002), mfDet=1.-smoothstep(.12,.6,mfPx);
// the underside is bare concrete: neutral grey whatever the box colour, a little darker towards the middle of a wide deck
if(mfDown>.01){
  float mid=mfNoise(mod(vMfW.xz,240.)*.08);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.395,.38)*(.92+.12*mid),mfDown*(1.-mfLamp));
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
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.95,.92,.86)*uMfDay*(.55*mfDown+.12*mfSide);
// strip lights under the hall: pale tubes by day, lit after dusk, with their glow on the soffit
totalEmissiveRadiance+=vec3(1.,.96,.86)*mfLamp*(.12+1.5*(1.-uMfDay));
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.95,.84)*(1.-uMfDay)*(.3*mfDown+.05*mfSide);
// piers that stand among the lit platforms below Seoul Station's main hall (deckLight in railways.js, same rectangle)
if(vMfW.x>-690.&&vMfW.x<-599.&&vMfW.z>1214.&&vMfW.z<1388.&&vMfW.y<38.3)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*(1.-uMfDay)*.5*mfSide;`);
  };
  material.customProgramCacheKey=()=>'metro-concrete-7';
}

export function streetStations(T,scene,layout,surfaceAt,streamer,reserve) {
  const day={value:1};
  const materials={
    solid:new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.64,metalness:.19}),
    glass:new T.MeshStandardMaterial({vertexColors:true,flatShading:true,transparent:true,opacity:.48,roughness:.23,metalness:.3,depthWrite:false})
  };
  concreteFinish(materials.solid,day);
  // the street bounce follows daylight: dark at night (env.dark is 1 after dusk)
  const dusk=()=>{const e=globalThis.__game?.env;return max({night:1,sunset:.5}[e?.tod]||0,min(1,+e?.dark||0));};
  materials.solid.onBeforeRender=()=>{day.value=1-dusk();};
  // The halls stay lit inside, so their windows glow over the street.
  materials.glass.emissive.set(0xfff0d6);
  materials.glass.onBeforeRender=()=>{materials.glass.emissiveIntensity=.62*dusk();};
  const active=new Map();
  function drop(key,entry) {
    reserve?.metro.replace(key);
    entry.root.removeFromParent();
    for(const mesh of entry.root.children) {
      mesh.geometry.dispose();
      // Only the name boards own their material.
      if(mesh.material.map) {
        mesh.material.map.dispose();
        mesh.material.dispose();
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
      plan.line=line;
      plan.ways=streamer?.roadWaysAround && ((x,z)=>[...streamer.roadWaysAround(x,z,30)]);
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
