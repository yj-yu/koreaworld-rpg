import { lobbyApproach, lobbyLength, seoulBays } from './rail-hubs.js';
import { glassDoors } from './rail-glass.js';
import { makePlate } from './metro-signs.js';

// The near GLB already has the canopy, station name, braces and five
// door bays. Its baked glazing and the opaque backing close the entire
// building. Cut those faces only while the walkable hall is present.
// Use local coordinates because the renderer can merge the GLB materials.
export function openSeoulFacade(scene) {
  let group,first,next=0;
  const originals=[];
  function restore() {
    for(const [g,index,start,count] of originals) {
      g.index.array.set(index);
      g.index.needsUpdate=true;
      g.setDrawRange(start,count);
    }
    originals.length=0;
    first=null;
  }
  function update() {
    if(!group?.parent) {
      if(performance.now()<next) return;
      next=performance.now()+450;
      group=scene.getObjectByName('lm-near-seoul-station');
    }
    if(!group || group.children[0]===first) return;
    restore();
    first=group.children[0];
    for(const {geometry:g} of group.children) {
      if(!g?.index) continue;
      const p=g.attributes.position,I=g.index,kept=[];
      for(let i=0;i<I.count;i+=3) {
        const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);
        const x0=Math.min(p.getX(a),p.getX(b),p.getX(c)),x1=Math.max(p.getX(a),p.getX(b),p.getX(c));
        const y0=Math.min(p.getY(a),p.getY(b),p.getY(c)),y1=Math.max(p.getY(a),p.getY(b),p.getY(c));
        const z0=Math.min(p.getZ(a),p.getZ(b),p.getZ(c)),z1=Math.max(p.getZ(a),p.getZ(b),p.getZ(c));
        const ground=x0>=-5.02 && x1<=-4.21 && y0<6.91 && z0<145 && z1>95;
        const curtain=x0>=-4.02 && x1<=-3.98 && y0>=10.5 && y1<=29.3 && z0>=79.99 && z1<=160.01;
        if(!ground && !curtain) kept.push(a,b,c);
      }
      if(kept.length===I.count) continue;
      // Reuse the existing GPU buffer, including on repeated visits.
      originals.push([g,I.array.slice(),g.drawRange.start,g.drawRange.count]);
      I.array.set(kept);
      I.needsUpdate=true;
      g.setDrawRange(0,kept.length);
    }
  }
  return {update,restore};
}

// Local +Z points west from the plaza. The stair profile is also the
// controller's elevation curve. The top landing is the common hall.
export function buildSeoul(T,boxes,parent,station,indoor,hall=0) {
  const {rise:h,depth,half}=station.hub,run=lobbyLength(h),back=run+depth;
  const root=new T.Group();
  root.name='seoul-east-concourse';
  root.position.set(0,indoor?-5.1-h:0,indoor?hall-run:-2.6);
  parent.add(root);
  const solid=[],lights=[],panes=[];
  const metal=0x80909c,steel=0xbecbd0,dark=0x233845,white=0xe7e9e7,stone=0xbfc0b7;
  const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.13});
  const lamps=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const glass=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.25,
    depthWrite:false,roughness:.18,metalness:.28});
  const batch=(specs,material,x=0)=>{
    const m=new T.Mesh(boxes(specs),material);
    m.position.x=x;
    root.add(m);
    return m;
  };
  function sign(x,y,z,w,a,b,angle=Math.PI) {
    makePlate(T,root,'office',w,.59,x,y,z,angle).paint(a,b);
  }
  // The eastern block of the landmark ends 10.4 m behind the doors.
  const footing=10.4;
  // A glass wind lobby at each of the five existing portal frames.
  // Keep the foreground paving, original canopy and high fascia outside.
  const stair=[],marks=[];
  const route=lobbyApproach({x:0,y:0,z:0,yaw:0},{x:0,y:h,z:run,yaw:0});
  let last=route.points[0];
  for(const p of route.points.slice(1)) {
    const dz=p.z-last.z,y=last.y,z=(p.z+last.z)/2;
    stair.push([7.98,.24,dz+.003,0,y-.12,z,p.step?0xa6afb2:stone]);
    if(p.step) {
      stair.push([7.98,.018,.036,0,y+.009,p.z-.022,0xe3cc85]);
    } else stair.push([.38,.018,dz,0,y+.012,z,0xe9b633]);
    last=p;
  }
  for(let i=1;i<route.points.length;) {
    const a=route.points[i-1];
    let j=i;
    while(route.points[j+1]?.step && route.points[i].step) j++;
    const b=route.points[j],dy=b.y-a.y,dz=b.z-a.z,angle=-Math.atan2(dy,dz),len=Math.hypot(dz,dy);
    for(const x of [-3.51,3.51]) {
      stair.push([.072,.083,len+.04,x,.92+(a.y+b.y)/2,(a.z+b.z)/2,metal,angle]);
      for(let k=0;k<Math.ceil(len/1.2);k++) {
        const u=k/Math.ceil(len/1.2);
        stair.push([.052,1,.052,x,.43+a.y+dy*u,a.z+dz*u,metal]);
      }
    }
    i=j+1;
  }
  for(const side of [-1,1]) {
    const x=side*2.76;
    stair.push([.092,3.22,.16,side*1.54,1.61,.59,steel],
      [2.45,.095,.13,x,1.15,.59,0xb9dfe7],[2.45,.18,.15,x,.09,.59,steel]);
    marks.push([.12,.075,7,side*2.21,5.46,4,0xffefd9],
      [.055,2.84,.05,side*1.62,1.48,.48,0x8efad6]);
    for(let j=0;j<4;j++) stair.push([.056,5.39,.12,side*(1.53+.81*j),2.7,.64,dark]);
  }
  stair.push([8.2,.66,.24,0,3.29,.58,dark],[8.2,.075,.08,0,2.96,.43,steel]);
  marks.push([7.88,.051,.056,0,3.65,.49,0x75c7ff]);
  const stepMesh=batch(stair,shell),markMesh=batch(marks,lamps);
  for(const x of seoulBays) {
    if(x) for(const m of [stepMesh,markMesh]) {
      const copy=m.clone(); copy.position.x=x;
      root.add(copy);
    }
    for(const s of [-1,1]) {
      panes.push([2.48,3,.031,x+s*2.78,1.5,.6,0x97ccdb]);
      solid.push([.48,6.85,.32,x+4.54*s,3.4,.72,metal],
        [.12,5.84,.18,x+3.63*s,3.65,.41,steel,0,0,-s*.19]);
    }
    panes.push([8,2.39,.031,x,4.84,.6,0x8ec3d3]);
    sign(x,3.28,.439,5.92,'↑  KTX   열차 타는 곳','Trains   /   Tickets');
    if(!indoor) {
      panes.push([8.3,2.91,.06,x,7.45,.94,0x608798]);
      solid.push([8.37,.135,.18,x,6.12,.77,metal]);
    }
    sign(x,h+2.87,run-.1,4.5,'나가는 곳   서울역광장','Exit   /   Seoul Station Square',0);
    solid.push([4.63,.68,.12,x,h+2.87,run-.2,dark]);
    for(const side of [-1,1]) solid.push([.04,12.46,.04,x+side*1.92,h+9.33,run-.2,metal]);
  }
  solid.push([50,.18,7.2,0,5.6,4.3,0xa4aaa9]);
  for(let i=-25;i<=25;i+=10) {
    solid.push([1.98,6.87,1.27,i,3.41,1.12,dark],
      [2,.11,run-1.4,i,h+1.14,(run+1.4)/2,metal]);
    // The walls between the flights stand on the ground only in front of
    // the tracks. Beyond that they hang from the hall and follow the
    // steps, so trains and one platform pass freely underneath.
    solid.push([1.96,h+1.07,footing-1.4,i,(h+1.07)/2,(footing+1.4)/2,stone]);
    let from=footing,low=Infinity;
    for(const p of route.points) {
      if(p.z<=footing) continue;
      low=Math.min(low,p.y-.8);
      if(p.z-from<1.6 && p!==last) continue;
      const tall=h+1.07-low,dz=p.z-from;
      solid.push([1.96,tall,dz+.003,i,low+tall/2,from+dz/2,Math.abs(i)===25 ? 0x858c90 : stone]);
      from=p.z;
      low=Infinity;
    }
  }
  for(const s of [-1,1]) {
    solid.push([14.2,h,.19,s*33,h/2,1.59,0x34546a],
      [14.2,.25,run,s*33,h-.125,run/2,stone]);
  }
  // Main curtain wall and the high roof. The landmark keeps its external
  // lettering. Repeat its mullion pitch on the inside of the glass.
  panes.push([80,18.6,.05,0,h+9.3,.32,0x5f99aa]);
  // Keep the original raised lettering readable against the roof steel.
  if(!indoor) solid.push([14.67,8.98,.055,0,h+12.87,.45,0x17394c]);
  for(let x=-40;x<=40;x+=4)
    solid.push([.14,18.8,.22,x,h+9.34,.56,metal]);
  for(let i=0;i<=6;i++) solid.push([80,.118,.29,0,h+i*3.1,.66,metal]);
  // Past the glazed front the hall runs under the roof parking, whose deck
  // is 4 m lower than the entrance roof.
  const step=17,under=4.4,drop=z=>z>step-1?under:0;
  solid.push([80,.23,step,0,h+18.9,step/2,0x87979e],
    [80,.23,back-step,0,h+18.9-under,(step+back)/2,0x87979e],
    [80,under,.2,0,h+18.9-under/2,step,0xabb4b6]);
  for(let z=2;z<=back;z+=6) {
    const top=h-drop(z);
    solid.push([80,.18,.21,0,top+15.6,z,steel],[80,.16,.2,0,top+18.5,z,white]);
    for(let i=0;i<20;i++) {
      const x=i*4-38;
      solid.push([5,.136,.14,x,top+17.03,z,white,0,0,(i%2?1:-1)*.63]);
    }
    for(const x of [-33,-18,-6,6,18,33]) {
      solid.push([.05,3.1,.05,x,top+14.2,z,metal]);
      lights.push([2.8,.145,.37,x,top+12.69,z,0xfff6d7]);
    }
  }
  for(let x=-39;x<=39;x+=6) solid.push([.18,.17,step,x,h+15.42,step/2,steel],
    [.18,.17,back-step,x,h+15.42-under,(step+back)/2,steel]);
  // The upper retail gallery turns along both sides of the hall.
  for(const s of [-1,1]) {
    solid.push([.31,15.1,step,s*half,h+11.34,step/2,0xabb4b6],
      [.31,15.1-under,back-step,s*half,h+11.34-under/2,(step+back)/2,0xabb4b6],
      [.31,3.8,run,s*half,h+1.88,run/2,0xabb4b6],
      [6.3,.52,back,s*36.9,h+5.27,back/2,white],
      [.16,1.25,back,s*33.81,h+5.93,back/2,metal],
      [.12,.093,back,s*33.71,h+6.67,back/2,dark]);
    for(let z=3;z<back;z+=6) {
      solid.push([.85,15.3-drop(z),.79,s*34.15,h+7.63-drop(z)/2,z,white],
        [.15,5.4,5.33,s*39.62,h+8.43,z,0x3e5965]);
      lights.push([5.26,.1,.17,s*36.74,h+4.95,z,0xfff2d6]);
    }
  }
  solid.push([80,15.14-under,.36,0,h+11.35-under/2,back,0xc1c9cb],
    [80,.61,4,0,h+5.36,back-1.82,white],[80,.14,.17,0,h+6.78,back-3.77,dark]);
  for(let x=-39;x<40;x+=3) {
    solid.push([2.91,4.36,.14,x,h+8.06,back-.23,0x374e60],
      [.058,1.17,.083,x,h+6.19,back-3.77,metal]);
    lights.push([2.69,.11,.12,x,h+5,back-2.64,0xffe9b8]);
    // The food hall upstairs is lit. A few bays stay dark between units.
    const bay=(x+39)/3;
    if(bay%7===3) continue;
    lights.push([2.74,2.9,.02,x,h+7.42,back-.305,[0xa98a5f,0x8f9797,0xb0946c,0x9c7a55][bay%4]],
      [2.3,.06,.02,x,h+8.62,back-.32,0xfff0cf]);
    solid.push([1.9,.5,.05,x,h+8.05,back-.34,[0x5c3b2a,0x2c4b55,0x6e5a36,0x3f4a3f][(bay*3)%4]]);
  }
  // Joints of the tall cladding panels above the gallery.
  for(let x=-36;x<=36;x+=4) solid.push([.05,7.9-under,.03,x,h+14.6-under/2,back-.19,0x8f999d]);
  for(const y of [11.6,13.2]) solid.push([80,.05,.03,0,h+y,back-.19,0x8f999d]);
  panes.push([80,1.09,.04,0,h+6.19,back-3.75,0x79a9b3]);
  if(!indoor) solid.push([80,.26,depth,0,h-.13,run+depth/2,stone]);
  batch(solid,shell);
  batch(lights,lamps);
  batch(panes,glass);
  const slide=glassDoors(T,boxes,root,seoulBays,.56);
  return {slide};
}
