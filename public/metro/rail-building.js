import { lobbyApproach, lobbyLength } from './rail-hubs.js';
import { glassDoors } from './rail-glass.js';
import { railLines } from './intercity.js';
import { makePlate } from './metro-signs.js';

// Cladding, mullions and glass. The first two are also used along the
// inside face of the vestibule, so changing scenes preserves the reveal.
const palette={
  silver:[0xcdd2d1,0x415569,0x578093],cobalt:[0xd5d6d1,0x204d80,0x39739f],
  ivory:[0xebe7da,0x657680,0x51768a],stone:[0xa6a6a0,0x394756,0x436477],
  pine:[0xd6d6c7,0x306455,0x498578],sea:[0xc3cfce,0x325160,0x418d9f],
  sand:[0xddc6a6,0x856953,0x587e83],wood:[0xc28c58,0x643624,0x47616a],
  vermilion:[0xb76238,0x8e3326,0x355658],brick:[0xac634b,0x493d39,0x4d7a83],
  rose:[0xe2a58d,0x45514a,0x557981],clay:[0xbc6840,0x764737,0x435f67],
  plum:[0xe2e1d8,0x633855,0x424858]
};
const white=0xe4e4da,steel=0xa6b1b6,dark=0x243746,gold=0xe8b737;
function crown(kind,x) {
  switch(kind) {
    case 'arch': return 6*Math.sqrt(Math.max(0,1-x*x));
    case 'vault': return 4*(1-x*x);
    case 'shell': return 3.5*(1-x*x)+1.4*x;
    case 'bow': return 2.5-2*x*x;
    case 'sweep': return 1.2*Math.cos(3*x+1)+1;
    case 'wave': return 1.14*Math.sin(4.8*x);
    case 'fold': return 2.4*Math.abs(x+.24);
    case 'tilt': return 1.7*x;
    case 'tiled': return .9*x*x*x*x;
    case 'gable': case 'hapgak': return 2.8*(1-Math.abs(x));
    case 'steps': return Math.abs(x)<.5?1.5:0;
    default: return 0;
  }
}

function elevation({p,body,glass,light,sign,station}) {
  const {front:w,eave,roof,doors,cladding}=p;
  const [stone,trim,tint]=palette[cladding],half=w/2;
  const tiled=roof==='tiled'||roof==='hapgak';
  const solid=tiled||['steps','gable','hip','clock','ribbon','mall','lantern'].includes(roof);
  const n=2*Math.ceil(w/2.8),dx=w/n;
  const arc=roof==='drum'?2.45:roof==='crescent'||roof==='oval'?1.45:0;
  const canopy=roof==='fan'?5.1:roof==='portico'?4.6:roof==='skylight'?3.8:2.36;
  const face=u=>.92-arc*(1-u*u);
  const rim=tiled?0x343e43:stone;
  for(let i=0;i<n;i++) {
    const u=i*2/n-1,v=u+2/n,t=(u+v)/2,x=t*half;
    const a=eave+crown(roof,u),b=eave+crown(roof,v),y=(a+b)/2;
    const z=face(t),pitch=Math.atan2(b-a,dx),yaw=-Math.atan2(face(v)-face(u),dx);
    const h=y-3.78,edge=Math.abs(t)>.75;
    const masonry=solid && (edge||roof==='mall'||roof==='ribbon'||roof==='gable');
    const panel=roof==='oval'||roof==='shell'||roof==='skylight';
    const band=panel?.54:roof==='tilt'?.12:.065;
    const lip=roof==='fan'?3.8:roof==='slab'?2.8:1.4;
    body.push([Math.hypot(dx,b-a)+.08,tiled?.38:.24,lip+1.65,x,y,z+.5-lip/2,rim,0,0,pitch],
      [dx+.045,h*band,.37,x,y-h*band/2,z-.07,tiled?0x356359:stone,0,0,pitch],
      [.075,h,.18,x-dx/2,3.75+h/2,face(u)-.08,trim]);
    if(masonry) {
      body.push([dx+.01,h,.34,x,3.76+h/2,z,stone]);
      if(roof!=='gable') body.push([dx-.18,Math.min(1.45,h*.58),.16,x,3.71+h*.54,z-.18,tint]);
    } else {
      glass.push([dx+.025,h*(1-band),.068,x,3.76+h*(1-band)/2,z,tint,0,yaw]);
      for(let j=1;j<h*(1-band)/1.36;j++) body.push([dx+.05,.058,.13,x,3.76+j*1.36,z-.048,trim,0,yaw]);
    }
    if(tiled) {
      for(let j=0;j<5;j++) body.push([.09,.12,lip+1.74,x+dx*(j-2)/5,y+.21+(b-a)*(j-2)/5,z+.5-lip/2,0x525b5e]);
      body.push([.24,.36,2.6,x,y-.35,z-.34,trim],[.48,.21,2.8,x,y-.33,z-.36,0x548b7c]);
    }
    if(roof==='fan') body.push([.32,.8,6.1,x,y+.03,-1.1,0x455861,.18,-t*.29]);
    if(roof==='fins'||roof==='oval') for(const offset of [-.33,0,.33])
      body.push([.1,roof==='oval'?h*band:h,.4,x+dx*offset,roof==='oval'?y-h*band/2:3.76+h/2,z-.23,stone]);
    if(roof==='twin'||roof==='tilt') body.push([.096,h+1,.18,x,y-h/2,z-.3,steel,0,0,(i%2?.24:-.24)]);
    if(roof==='arch'||roof==='vault'||roof==='bow') body.push([.085,h,.44,x,3.78+h/2,z-.25,white]);
    if(roof==='mall') for(let j=0;j<5;j++) body.push([dx+.01,.075,.23,x,4+j*h/5,z-.16,white]);
    // Fixed sidelights are split at the actual clear opening of each door.
    const left=x-dx/2,right=x+dx/2;
    let lo=left,hi=right;
    for(const door of doors) {
      if(door<=x) lo=Math.max(lo,door+1.53);
      else hi=Math.min(hi,door-1.53);
    }
    if(hi>lo+.015) {
      const mid=(lo+hi)/2;
      glass.push([hi-lo,3.04,.046,mid,1.52,.42,tint]);
      body.push([.072,3,.15,lo,1.5,.42,trim],[hi-lo,.115,.11,mid,.06,.42,steel],
        [hi-lo,.071,.1,mid,1.17,.4,white]);
    }
    if(roof==='arcade') {
      const y=3.8+1.14*Math.abs(Math.cos(t*1.5*Math.PI));
      body.push([dx+.04,.26,canopy+.45,x,y,-.55,stone,0,0,-.34*Math.sin(3*t*Math.PI)]);
    }
    if(roof==='skylight'||roof==='portico'||roof==='twin') {
      glass.push([dx,.08,canopy,x,3.83,.54-canopy/2,0x75a7b8]);
      body.push([.1,.18,canopy,x,3.78,.54-canopy/2,steel]);
    }
  }
  body.push([w,.76,.34,0,3.37,.48,trim],[w,.2,1.5,0,3.8,1.12,trim],
    [w+.4,.19,.24,0,3.83,.56-canopy,stone],[w,.18,4.1,0,-.09,.29,stone]);
  if(!['portico','skylight','twin'].includes(roof))
    body.push([w,.12,canopy,0,3.83,.58-canopy/2,tiled?trim:stone]);
  for(const k of [-1,1]) {
    const x=k*(half-.33);
    body.push([.52,eave,2.27,x,eave/2,1.33,stone],[.34,3.8,.34,x,1.9,1-canopy,trim],
      [.5,.45,.5,x,.22,1-canopy,steel]);
    if(roof==='box'||roof==='steps'||roof==='portico'||roof==='twin')
      body.push([1.26,eave,.97,x-k*.48,eave/2,.16,stone]);
    if(roof==='lantern') body.push([.64,Math.hypot(eave,3),.6,k*4,eave/2,-.86,white,.42,0,k*.21]);
  }
  if(roof==='tower'||roof==='clock') {
    const x=(roof==='tower'?-1:1)*(half-1.7),h=eave+2.3;
    body.push([2.42,h,2.18,x,h/2,.16,stone],[1.36,h-1,.16,x,h/2,-.98,trim]);
    if(roof==='clock') {
      for(let i=0;i<12;i++) {
        const a=i*Math.PI/6;
        light.push([.055,.13,.04,x+.48*Math.sin(a),h-1+.48*Math.cos(a),-1.1,white,0,0,-a]);
      }
      light.push([.034,.36,.04,x,h-.83,-1.12,white],[.28,.034,.04,x+.13,h-1,-1.12,white]);
    }
  }
  if(roof!=='vestibule') {
    const label=Math.min(10,w*.46),centre=eave+crown(roof,0);
    const large=centre>7.5,ht=large?1.94:1.31;
    const y=Math.max(4.71,centre-ht*.59-.25),z=face(0)-.65;
    body.push([label+.18,ht+.1,.24,0,y,z,trim]);
    sign('rail-name',label,ht,0,y,z-.13,station.name+'역',station.signEn);
  }
  for(const x of doors) {
    for(const k of [-1,1]) {
      body.push([.12,3.02,.21,x+k*1.57,1.51,.36,steel]);
      light.push([.046,2.83,.05,x+k*1.59,1.51,.235,0x89ffcf]);
      if(tiled||roof==='portico'||roof==='fan') body.push([.4,3.8,.44,x+k*2.95,1.9,1-canopy,trim]);
    }
    light.push([4.44,.049,.12,x,3.71,.8-canopy,0xfff5e0]);
    body.push([3.1,.026,.34,x,.02,.1,gold],[.36,.023,3.42,x,.02,-1.72,gold]);
    const brands=station.lines.map(id=>railLines[id].brand).map(b=>b==='mugunghwa'?'무궁화호':b.toUpperCase());
    sign('rail-entry',5.26,.64,x,3.35,.285,'타는 곳',[...new Set(brands)].join(' / '));
  }
}

// The visible stair and the controller sample the same landings. Closed
// risers matter when looking back down a flight or into an SRT entrance.
function approaches({station,p,body,light,sign,indoor}) {
  const h=station.hub.rise,run=lobbyLength(h);
  const route=lobbyApproach({x:0,y:0,z:0,yaw:0},{x:0,y:h,z:run,yaw:0});
  const [stone,trim,tint]=palette[p.cladding];
  const ceiling=Math.max(p.eave,h+p.height);
  const span=p.width/2;
  for(const x of p.doors) {
    const w=p.doors.length===1?7:5.8;
    let a=route.points[0];
    for(const b of route.points.slice(1)) {
      const d=b.z-a.z,z=(b.z+a.z)/2;
      if(!indoor && a.z>2.6) break;
      body.push([w,.22,d+.003,x,a.y-.11,z,0xb9b7ac]);
      if(b.step) body.push([w,.017,.045,x,a.y+.01,b.z-.026,0xe4ca83]);
      else body.push([.36,.022,d,x,a.y+.013,z,gold]);
      a=b;
    }
    for(const k of [-1,1]) {
      const u=x+k*(w/2-.14);
      for(let j=1;j<route.points.length;) {
        const a=route.points[j-1];
        while(route.points[j].step && route.points[j+1]?.step) j++;
        const b=route.points[j++],d=b.z-a.z,v=b.y-a.y;
        if(!indoor && a.z>2.6) break;
        const angle=-Math.atan2(v,d),L=Math.hypot(d,v);
        body.push([.11,.082,L,u,(a.y+b.y)/2+.96,(a.z+b.z)/2,steel,angle],
          [.22,.23,L,u,(a.y+b.y)/2+.1,(a.z+b.z)/2,trim,angle]);
        for(let i=0;i<Math.ceil(d/1.45);i++) {
          const f=i/Math.ceil(d/1.45);
          body.push([.056,.9,.056,u,a.y+v*f+.5,a.z+d*f,steel]);
        }
      }
      light.push([.13,.06,2.3,u-k*.5,3.59,1.7,0xfff6df]);
    }
    if(indoor) {
      const z=run-.14;
      body.push([4.04,.71,.12,x,h+2.84,z,dark]);
      sign('office',4,.68,x,h+2.84,z+.071,'나가는 곳','Exit',0);
      const drop=ceiling-h-3.19;
      for(const k of [-1,1]) body.push([.038,drop,.045,x+k*1.64,h+3.19+drop/2,z,steel]);
    }
  }
  if(!indoor) {
    // Return the ends of the facade so freestanding buildings have depth
    // from an oblique approach. Keep this within the entrance wing.
    const w=p.front,depth=p.vestibuleDepth ?? Math.min(run+2,7),height=p.eave;
    for(const k of [-1,1]) {
      const x=k*(w/2-.19);
      body.push([.34,height,depth,x,height/2,depth/2+.34,stone],
        [.13,2.72,depth-.55,x+k*.2,1.72,depth/2+.34,tint]);
      for(let j=1;j<depth;j+=1.25) body.push([.12,2.77,.09,x+k*.32,1.73,j,trim]);
    }
    body.push([w,height,.19,0,height/2,depth+.32,stone],
      [w-.6,.19,depth-.92,0,height-.18,depth/2+.8,trim],
      [w-.45,2.92,.12,0,1.64,depth+.14,tint],
      [w-.3,.23,depth,0,-.16,depth/2,stone]);
    for(let j=1;j<depth;j+=2.24) light.push([w-.72,.08,.11,0,3.58,j,0xfff3da]);
    // Recesses below the canopy, in the 2.6 m clear of the map collider.
    for(let x=-p.front/2+1.5;x<p.front/2-1;x+=3) {
      if(p.doors.some(u=>Math.abs(x-u)<3.3)) continue;
      body.push([2.97,3.7,.13,x,1.85,2.33,stone],[2.76,2.64,.09,x,1.65,2.19,tint],
        [.88,1.67,.32,x,.84,1.7,trim],[.68,.17,.2,x,.83,1.44,steel]);
      light.push([.66,.46,.04,x,1.28,1.5,0xa7d6e5]);
    }
    return;
  }
  const low=Math.min(h,0);
  for(const k of [-1,1]) body.push([.18,ceiling-low,run,k*span,(ceiling+low)/2,run/2,stone]);
  body.push([p.width,.17,run,0,ceiling,run/2,stone],
    [p.width,ceiling-3.73,.16,0,(ceiling+3.73)/2,.52,tint]);
  const sorted=[...p.doors].sort((a,b)=>a-b);
  const edge=sorted.length===1?3.5:2.9;
  // Solid spandrels between the flights, never across a path to the street.
  let left=-span;
  for(const x of [...sorted,span+edge]) {
    const right=x-edge,w=right-left,u=(right+left)/2;
    if(w>.01) {
      body.push([w,ceiling-low,run-.81,u,(ceiling+low)/2,(run+.81)/2,stone],
        [w-.08,2.62,.08,u,h+1.7,run+.01,tint],
        [w,.2,.17,u,h+.12,run+.04,trim]);
      for(let i=1;i<w/1.3;i++) body.push([.069,2.62,.11,left+i*1.3,h+1.7,run+.046,steel]);
    }
    left=x+edge;
  }
  for(let z=2;z<run;z+=3) light.push([p.width-.6,.064,.17,0,ceiling-.13,z,white]);
}

export function buildTerminal(T,boxes,parent,station,indoor,hall=0) {
  const {plan,rise}=station.hub,root=new T.Group();
  // The lobby sits below the upper concourse on the landmark. Reuse the
  // doors, stairs and wayfinding at their original offsets. The interior
  // still needs the full elevation when looking back through the glass.
  const vestibule=!indoor && plan.vestibule;
  // Keep the street marker and the concourse in the first door's frame.
  // Only the exterior geometry is centred between the two doors.
  const offset=vestibule ? plan.vestibuleOffset || 0 : 0;
  const p=vestibule ? {...plan,front:vestibule,roof:'vestibule',eave:4.15,
    doors:offset ? plan.doors.map(x=>x-offset) : plan.doors} : plan;
  root.name='rail-hall-'+station.id;
  root.position.set(offset,indoor?-5.1-rise:0,indoor?hall-lobbyLength(rise):-2.6);
  parent.add(root);
  const body=[],glass=[],light=[];
  function sign(kind,w,h,x,y,z,main,sub,angle=Math.PI) {
    makePlate(T,root,kind,w,h,x,y,z,angle).paint(main,sub,railLines[station.lines[0]]);
  }
  const layout={station,p,body,glass,light,sign,indoor};
  elevation(layout);
  approaches(layout);
  root.add(new T.Mesh(boxes(body),new T.MeshStandardMaterial({vertexColors:true,roughness:.52})),
    new T.Mesh(boxes(light),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})),
    new T.Mesh(boxes(glass),new T.MeshStandardMaterial({vertexColors:true,roughness:.23,
      transparent:true,opacity:.41,depthWrite:false})));
  const slide=glassDoors(T,boxes,root,p.doors,.36);
  return offset ? (u,v)=>slide(u-offset,v) : slide;
}
