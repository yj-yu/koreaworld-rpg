// Floor plan for the minimap while the player is inside a station, a shop
// or a home. It reads the same geometry that walls, stairs and doors use,
// so nothing here is a separate drawing of the building.
// map.js calls globalThis.__indoorMap(ctx, size, st) for a square canvas of
// any size. It returns false outdoors and on a moving train, where the
// street map should be drawn instead.
import { shift } from '../metro/metro-rail.js';
import { WALL } from '../metro/metro-path.js';
import { pitch } from '../metro/metro-readers.js';

const { sin, cos, abs, hypot, min, max, PI } = Math;
const ROUTE = 1.32;
const colors = { back:'#1b2734', floor:'#edf1f4', far:'#a9b6c0', wall:'#4a5b69', block:'#bcc8d1',
  step:'#8fa0ad', track:'#77848f', exit:'#ffd33d', lift:'#2f7de1', me:'#2f7de1' };
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const empty = () => ({ floors:[], blocks:[], steps:[], walls:[], rails:[], marks:[] });
const rect = (x0,z0,x1,z1) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];

// Split a straight wall around its doorways. Each opening is [centre, half].
export function wallParts(from,to,openings) {
  const parts=[];
  let at=from;
  for(const [centre,half] of [...openings].sort((a,b)=>a[0]-b[0])) {
    if(centre-half>at) parts.push([at,min(to,centre-half)]);
    at=max(at,centre+half);
  }
  if(at<to) parts.push([at,to]);
  return parts;
}

// A corridor or stair from sampled frames, with a line on every third tread.
function corridor(plan,points,half=ROUTE) {
  const left=[],right=[];
  let tread=0;
  for(const p of points) {
    const h=p.half || half;
    const a=shift(p,-h,0),b=shift(p,h,0);
    left.push([a.x,a.z]);
    right.push([b.x,b.z]);
    if(p.step && tread++%3===0) plan.steps.push([[a.x,a.z],[b.x,b.z]]);
  }
  // Quads, not one outline: a folded stair crosses itself in plan.
  for(let i=1;i<left.length;i++) plan.floors.push([left[i-1],right[i-1],right[i],left[i]]);
  plan.walls.push(left,right);
}

// Follow the stair away from a level only until there is headroom under it.
// The rest may fold back or cross the platform on another storey.
function stairs(plan,path,level) {
  const {landing,platform}=path, points=[], from=path.floor(level);
  const dir=level===landing?1:-1, count=Math.floor((platform-landing)/.32);
  let last=from;
  for(let i=0;i<=count;i++) {
    const z=level+dir*i*.32, y=path.floor(z);
    if(abs(y-from)>2.6) break;
    points.push({...path.frame(z),step:abs(y-last)>.01});
    last=y;
  }
  corridor(plan,points);
}

// Numbered lines and GTX letters read in both languages. Others keep their colour.
const lineMark=line=>({kind:'line',color:line?.color || '#247064',text:/^(?:GTX-)?([\dA-F])$/.exec(line?.id)?.[1] || ''});

// The unpaid hall, fare gates and paid landing, in world metres.
export function hallPlan(t) {
  const {path,room}=t, plan=empty();
  const {hall,gate,landing}=path, half=room.half, back=gate-1.3, neck=4.15;
  const at=(x,z)=>{ const p=shift(path.frame(max(z,hall)),x,min(0,z-hall)); return [p.x,p.z]; };
  const poly=(list,points)=>list.push(points.map(p=>at(...p)));
  corridor(plan,path.route.points);
  stairs(plan,path,landing);
  poly(plan.floors,rect(-half,hall,half,back));
  poly(plan.floors,rect(-neck,back,neck,landing));
  const port=room.connection;
  const doors=[...room.mouths,...(port?[port]:[])];
  const on=side=>doors.filter(m=>(m.side || 0)===side);
  for(const [a,b] of wallParts(-half,half,on(0).map(m=>[m.x,ROUTE]))) poly(plan.walls,[[a,hall],[b,hall]]);
  for(const side of [-1,1]) {
    for(const [a,b] of wallParts(hall,back,on(side).map(m=>[m.z,ROUTE]))) poly(plan.walls,[[side*half,a],[side*half,b]]);
    const rear=on(2).filter(m=>m.x*side>0).map(m=>[m.x*side,ROUTE]);
    for(const [a,b] of wallParts(neck,half,rear)) poly(plan.walls,[[side*a,back],[side*b,back]]);
    const branches=(path.branches || []).filter(p=>p.side===side);
    for(const [a,b] of wallParts(back,landing,branches.map(p=>[p.z,1.15]))) poly(plan.walls,[[side*neck,a],[side*neck,b]]);
    poly(plan.walls,[[side*neck,landing],[side*ROUTE,landing]]);
    for(const p of branches) plan.marks.push({...lineMark(p.line),p:at(side*(neck+1.4),p.z)});
  }
  const {layout}=room;
  if(layout) {
    // Furniture and shop units of a mainline hall, and the line of the paid area across the neck.
    for(const [x0,v0,x1,v1] of layout.solids) poly(plan.blocks,rect(x0,hall+v0,x1,hall+v1));
    poly(plan.blocks,rect(-neck,gate-.14,neck,gate+.14));
  // The reader cabinets stand between the lanes.
  } else for(let i=0;i<6;i++) { const x=(i-2.5)*pitch; poly(plan.blocks,rect(x-.16,gate-.9,x+.16,gate+.9)); }
  for(const m of room.mouths) plan.marks.push({kind:'exit',text:String(m.exit.number),on:m.exit===t.exit,
    p:m.side===2?at(m.x,m.z+1.6):at(m.x+(m.side || 0)*1.6,m.z-(m.side?0:1.6))});
  if(port) plan.marks.push({...lineMark(port.line),p:at(port.x+port.side*1.6,port.z-(port.side?0:1.6))});
  if(!path.levelGate) plan.marks.push({kind:'lift',p:at(3.05,landing-.4)});
  plan.marks.push({...lineMark(t.line),p:at(0,landing+1.2)});
  return plan;
}

// One platform, the track beside it and the platform it shares the box with.
export function platformPlan(t) {
  const {path}=t, plan=empty(), {platform,edge}=path;
  const deck=t.run.platforms[t.dock], other=!!t.view?.other;
  const at=(x,z)=>{ const p=shift(deck,x,z-edge-1.7); return [p.x,p.z]; };
  const poly=(list,points)=>list.push(points.map(p=>at(...p)));
  // Mirror about the middle of an island, or about the centre of the two tracks.
  const middle=deck.island?platform:edge+3.9;
  const faces=other?[z=>z,z=>2*middle-z]:[z=>z];
  const centres=t.line.brand?[-9.6,0,9.6]:[-14.4,-9.6,-4.8,0,4.8,9.6,14.4];
  for(const face of faces) {
    poly(plan.floors,rect(-WALL,face(platform),WALL,face(edge)));
    for(const [a,b] of wallParts(-WALL,WALL,centres.map(x=>[x,.68]))) poly(plan.walls,[[a,face(edge)],[b,face(edge)]]);
    for(const d of [-.72,.72]) poly(plan.rails,[[-60,face(edge+1.7+d)],[60,face(edge+1.7+d)]]);
    // The other face lists its own side doors only once you stand on it.
    if(face!==faces[0]) for(const x of [-WALL,WALL]) poly(plan.walls,[[x,face(platform)],[x,face(edge)]]);
  }
  for(const side of [-1,1]) {
    const doors=t.doors.filter(d=>d.side===side);
    for(const [a,b] of wallParts(platform,edge,doors.map(d=>[edge-d.inset,d.half]))) poly(plan.walls,[[side*WALL,a],[side*WALL,b]]);
    for(const d of doors) plan.marks.push({...lineMark(d.line),p:at(side*(WALL+1.5),edge-d.inset)});
  }
  if(!deck.island) for(const face of faces) for(const [a,b] of wallParts(-WALL,WALL,face===faces[0]?[[0,ROUTE]]:[]))
    poly(plan.walls,[[a,face(platform)],[b,face(platform)]]);
  stairs(plan,path,platform);
  const foot=path.frame(platform-1.6);
  plan.marks.push({kind:'exit',on:true,text:String(t.exit.number),p:[foot.x,foot.z]});
  return plan;
}

// Long stairs and transfers fold over themselves. Keep the storey around the walker.
function storeyOf(plan,points,height,half) {
  let run=[];
  for(const p of [...points,null]) {
    if(p && abs(p.y-height)<=4) run.push(p);
    else { if(run.length>1) corridor(plan,run,half); run=[]; }
  }
}
// Between the hall and the platform. The lift passage runs beside the stair.
export function flightPlan(t,height) {
  const {path}=t, plan=empty(), points=[];
  for(let z=path.landing;z<=path.platform;z+=.32) {
    const p=path.frame(z), before=points.at(-1);
    points.push({...p,step:!!before && abs(p.y-before.y)>.01});
  }
  storeyOf(plan,points,height,t.lift?4.4:ROUTE);
  const top=points[0],foot=points.at(-1);
  if(abs(top.y-height)<=4) plan.marks.push({kind:'exit',on:true,text:String(t.exit.number),p:[top.x,top.z]});
  if(abs(foot.y-height)<=4) plan.marks.push({...lineMark(t.line),p:[foot.x,foot.z]});
  return plan;
}
export function passagePlan(t,height) {
  const plan=empty(),{link,to}=t.cross;
  storeyOf(plan,link.points,height,1.62);
  const a=link.points[0],b=link.points.at(-1);
  plan.marks.push({...lineMark(t.line),p:[a.x,a.z]},{...lineMark(to.line),p:[b.x,b.z]});
  return plan;
}

// Rooms are small enough to show whole. O is the room's place in the world.
export function roomPlan({ext:[x0,x1,z0,z1],O,walls=[],solid=[],door,counter}) {
  const plan=empty(), at=(x,z)=>[x+O.x,z+O.z];
  const box=(list,[a,b,c,d])=>list.push(rect(a,b,c,d).map(p=>at(...p)));
  box(plan.floors,[x0,z0,x1,z1]);
  for(const b of solid) box(plan.blocks,[max(b[0],x0),max(b[1],z0),min(b[2],x1),min(b[3],z1)]);
  if(walls.length) { plan.solid=[]; for(const b of walls) box(plan.solid,b); }
  else {
    // Shop doors are on the +Z wall.
    for(const [a,b] of wallParts(x0,x1,[[door[0],.9]])) plan.walls.push([at(a,z1),at(b,z1)]);
    plan.walls.push([at(x0,z1),at(x0,z0),at(x1,z0),at(x1,z1)]);
  }
  if(counter?.length) plan.marks.push({kind:'text',text:'계산대',p:at(...counter)});
  if(door) plan.marks.push({kind:'door',p:at(...door)});
  plan.centre=at((x0+x1)/2,(z0+z1)/2);
  plan.radius=hypot(x1-x0,z1-z0)/2+.7;
  return plan;
}

// Rebuild only after the station, exit or platform behind it changes.
const cache=new WeakMap();
function cached(key,make) {
  let plan=cache.get(key);
  if(!plan) cache.set(key,plan=make());
  return plan;
}

export function indoorPlan(st,shop) {
  const t=st.metro, home=st.home?.active && st.home.room?.built && st.home.room;
  if(t) {
    if(t.ride) return null;
    const byStorey=(key,make,label)=>{
      const storey=Math.round(st.pos.y/2)*2, plans=cached(key,()=>new Map());
      if(!plans.has(storey)) plans.set(storey,make(t,storey));
      return {...plans.get(storey),label,north:true};
    };
    if(t.cross) return byStorey(t.cross,passagePlan,'환승 통로');
    const {z,path}=t;
    if(z>path.landing+4.6 && z<path.platform-4.6) return byStorey(t.lift || path.link,flightPlan,t.lift?'승강기':'계단');
    const below=z>=(path.landing+path.platform)/2;
    const plan=below ? cached(t.doors,()=>platformPlan(t)) : cached(path.route,()=>hallPlan(t));
    const train=below && t.adjacent && {pose:t.adjacent.pose,color:t.line.color};
    return {...plan,train,label:below?'승강장':z<path.hall?'출입구':'대합실',north:true};
  }
  if(home) return cached(home,()=>{
    const b=home.built,e=b.spots.find(s=>s.id==='door');
    return {...roomPlan({ext:b.ext,O:home.O,walls:b.walls,solid:b.solid,door:e && [e.x,e.z]}),north:true};
  });
  // Shop rooms all open at +Z whatever the street does, so they carry no north.
  if(shop) return cached(shop,()=>roomPlan({ext:[-shop.W/2,shop.W/2,-shop.D/2,shop.D/2],
    O:shop.group.position,solid:shop.solid,door:shop.door,counter:shop.counter}));
  return null;
}

export function drawIndoor(g,size,st,plan) {
  const k=size/460, c=size/2, radius=plan.radius || 23, ppm=c/radius;
  const angle=st.miniUp?0:st.camYaw || 0, ca=cos(angle),sa=sin(angle);
  const [ox,oz]=plan.centre || [st.pos.x,st.pos.z];
  const pt=(x,z)=>[c+((x-ox)*ca-(z-oz)*sa)*ppm,c+((x-ox)*sa+(z-oz)*ca)*ppm];
  const trace=(points,close)=>{
    points.forEach((p,i)=>g[i?'lineTo':'moveTo'](...pt(...p)));
    if(close) g.closePath();
  };
  const shapes=(list,fill)=>{
    if(!list?.length) return;
    // Fill one at a time. Overlapping stair quads must not cancel out.
    g.fillStyle=fill;
    for(const p of list) { g.beginPath(); trace(p,true); g.fill(); }
  };
  const lines=(list,color,width)=>{
    if(!list.length) return;
    g.strokeStyle=color; g.lineWidth=width; g.beginPath();
    for(const p of list) trace(p);
    g.stroke();
  };
  g.save();
  g.setTransform(1,0,0,1,0,0);
  g.lineCap=g.lineJoin='round';
  g.fillStyle=colors.back; g.fillRect(0,0,size,size);
  lines(plan.rails,colors.track,3*k);
  shapes(plan.floors,colors.floor);
  shapes(plan.holes,colors.far);
  shapes(plan.blocks,colors.block);
  shapes(plan.solid,colors.wall);
  lines(plan.steps,colors.step,2.5*k);
  lines(plan.walls,colors.wall,6*k);
  if(plan.path?.length>1) lines([plan.path],'#1aa7d8',7*k);
  if(plan.train) {
    const {pose,color}=plan.train;
    const body=rect(-WALL,-1.5,WALL,1.5).map(([x,z])=>{ const p=shift(pose,x,z); return [p.x,p.z]; });
    shapes([body],color);
  }
  const compact=globalThis.document?.body?.classList?.contains('mb-touch');
  const font=n=>{ g.font=`800 ${n*k}px Pretendard Variable,system-ui,sans-serif`; };
  g.textAlign='center'; g.textBaseline='middle';
  const rim=c-34*k, used=[];
  if(plan.north) used.push([c+(c-20*k)*sa,c-(c-20*k)*ca]);
  const r=(compact?27:21)*k*(plan.radius>60?.72:1);
  // The chosen exit is placed first and stays on the rim when out of view.
  for(const m of [...plan.marks].sort((a,b)=>!!b.on-!!a.on)) {
    let [x,y]=pt(...m.p);
    const d=hypot(x-c,y-c);
    if(d>rim) {
      if(m.kind!=='exit' && m.kind!=='line') continue;
      x=c+(x-c)*rim/d; y=c+(y-c)*rim/d;
    }
    if(used.some(([a,b])=>hypot(a-x,b-y)<r*2)) continue;
    used.push([x,y]);
    if(m.kind==='text') {
      font(compact?34:24);
      const text=tr(m.text);
      g.lineWidth=6*k; g.strokeStyle='#fff'; g.strokeText(text,x,y);
      g.fillStyle='#24313d'; g.fillText(text,x,y);
      continue;
    }
    g.beginPath();
    if(m.kind==='line') g.arc(x,y,r*.86,0,2*PI);
    else g.roundRect(x-r*.86,y-r*.86,r*1.72,r*1.72,r*.36);
    g.fillStyle=m.color || (m.kind==='lift'?colors.lift:colors.exit); g.fill();
    g.strokeStyle='#fff'; g.lineWidth=3*k; g.stroke();
    if(m.text) {
      font((compact?33:25)*(m.text.length>2?.62:m.text.length>1?.8:1)*(plan.radius>60?.72:1));
      g.fillStyle=m.kind==='exit'?'#1c242b':'#fff';
      g.fillText(m.text,x,y+k);
    } else if(m.kind==='lift') {
      g.fillStyle='#fff';
      for(const s of [-1,1]) { g.beginPath(); g.moveTo(x-r*.4,y+s*r*.14); g.lineTo(x+r*.4,y+s*r*.14); g.lineTo(x,y+s*r*.62); g.fill(); }
    } else if(m.kind==='door') {
      g.strokeStyle='#1c242b'; g.lineWidth=4*k; g.beginPath();
      g.moveTo(x-r*.45,y); g.lineTo(x+r*.4,y); g.moveTo(x+r*.05,y-r*.36); g.lineTo(x+r*.42,y); g.lineTo(x+r*.05,y+r*.36); g.stroke();
    }
  }
  const [px,py]=pt(st.pos.x,st.pos.z);
  g.save(); g.translate(px,py); g.rotate(PI-(st.yaw || 0)+angle); g.scale(k,k);
  g.fillStyle=colors.me; g.strokeStyle='#fff'; g.lineWidth=6; g.beginPath();
  g.moveTo(0,-30); g.lineTo(21,23); g.lineTo(0,11); g.lineTo(-21,23); g.closePath(); g.stroke(); g.fill();
  g.restore();
  if(plan.north) {
    font(24); g.fillStyle='#ff8d7a';
    g.fillText('N',c+(c-20*k)*sa,c-(c-20*k)*ca);
  }
  if(plan.label) {
    const text=tr(plan.label);
    font(compact?38:27);
    const w=g.measureText(text).width/2+15*k,h=(compact?26:20)*k;
    // Move to the top when north points down.
    const inset=(compact?60:50)*k, y=plan.north && ca<-.8?inset:size-inset;
    g.fillStyle='#0b1825e0'; g.beginPath(); g.roundRect(c-w,y-h,w*2,h*2,h); g.fill();
    g.fillStyle='#fff'; g.fillText(text,c,y+k);
  }
  g.restore();
}

// On board, keep the street map and add the line being travelled.
function rideLayer(g,pt,half,st) {
  const t=st.metro, ride=t?.ride;
  if(!ride) return;
  g.save();
  g.strokeStyle=t.line.color; g.lineWidth=9; g.lineJoin='round';
  for(let i=max(0,ride.index-1);i<=ride.index+1;i++) {
    const track=t.run.tracks[i];
    if(!track) continue;
    g.beginPath();
    track.points.forEach((p,j)=>g[j?'lineTo':'moveTo'](...pt(p.x,p.z)));
    g.stroke();
  }
  g.fillStyle='#fff'; g.lineWidth=5;
  for(let i=max(0,ride.index-1);i<=ride.index+2;i++) {
    const p=t.run.platforms[i];
    if(!p) continue;
    const [x,y]=pt(p.x,p.z);
    if(hypot(x-half,y-half)>half) continue;
    g.beginPath(); g.arc(x,y,9,0,2*PI); g.fill(); g.stroke();
  }
  g.restore();
}

export function installIndoorMap(root=globalThis) {
  if(root.__indoorMap) return;
  root.__indoorMap=(g,size,st)=>{
    const plan=root.__game?.streamer?.collider?.airport?.hub?.map?.(st,size) || indoorPlan(st,st.stay?.solid ? st.stay : root.__game?.interact?.floor); // life/stay-room.js
    if(plan) drawIndoor(g,size,st,plan);
    return !!plan;
  };
  (root.__miniLayers ||= []).push(rideLayer);
}
installIndoorMap();
