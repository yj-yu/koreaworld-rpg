import { otherFace } from './metro-service.js';
import { WALL } from './metro-path.js';
import { bends, DECK, measure, passage, shift } from './metro-rail.js';

export { WALL };
const {PI,abs,ceil,hypot}=Math;
export const HALF=1.15;
// Widen into the gallery only once both adjacent rail envelopes are clear.
function galleryWidth(p,decks) {
  let half=1.62;
  for(const deck of decks) {
    const clearance=abs(p.y-deck.y);
    half=Math.min(half,HALF+Math.max(0,clearance-4.6)*.4);
  }
  return half;
}

// Leave all transfers accessible even at a five-line station. The near
// and far lanes also serve other directions and branch platforms.
function portals(lines,here,alternatives=[],islandFace=null) {
  const targets=lines.filter(id=>id!==here).map(id=>({id}));
  // The other face of this island is reached across the platform floor.
  // A separate branch platform on the same line still needs stairs.
  for (const platform of alternatives) {
    if (platform!==islandFace) targets.push({id:here,platform});
  }
  if (targets.length===1) targets.push({...targets[0]});
  return targets.map((target,i)=>{
    const inset=targets.length>2+i%2 ? 2.69+2.55*Math.floor(i/2) : 3.4;
    return {...target,side:i%2===0?1:-1,inset,half:HALF};
  });
}

// With one change and one footbridge, put the change at the pair of
// ends that give the shortest walk. Resolve once for both directions.
const ends=new WeakMap();
export function stationDoors(table,station,here,alternatives,islandFace) {
  const lines=table.lines(station);
  const doors=portals(lines,here,alternatives,islandFace);
  if(lines.length!==2 || doors.length!==2 || doors[1].id!==here) return doors;
  const [first,second]=lines.map(id=>table.platforms(station,id)[0]);
  if(!ends.has(first)) {
    const decks=lines.map(id=>{
      const platforms=table.platforms(station,id);
      if(platforms.length!==2) return;
      const run=table.runs(platforms[0])[0];
      return run.platforms[run.start];
    });
    if(decks.some(d=>!d || d.island)) return doors;
    const [a,b]=decks;
    let best=Infinity;
    for(const i of [1,-1]) for(const j of [1,-1]) {
      const start=mouth(a,{side:i,inset:3.4}),end=mouth(b,{side:j,inset:3.4});
      const length=transferPath(start,end)?.length ?? Infinity;
      if(length<best-.01) { best=length; ends.set(first,i); ends.set(second,j); }
    }
  }
  const side=ends.get(table.platforms(station,here)[0]) || 1;
  for(const p of doors) p.side*=side;
  return doors;
}

export function mouth(deck,portal) {
  const p=shift(deck,portal.side*WALL,-portal.inset-1.7);
  p.yaw+=portal.side*PI/2;
  p.away=portal.side;
  p.island=deck.island;
  return p;
}

const radius=1.9;
function stairs(a,rise,turn=0) {
  const points=[a];
  function run(d) {
    const p=shift(points.at(-1),0,d);
    points.push(p);
    return p;
  }
  run(2);
  const flights=ceil(abs(rise)/3-1e-8);
  const steps=ceil(abs(rise)/flights/.1667);
  for(let j=0;j<flights;j++) {
    for(let i=0;i<steps;i++) {
      const p=run(.30);
      p.y+=rise/(steps*flights);
      p.step=true;
    }
    // Turn only on level landings. Deep wells fold every two flights,
    // leaving a full storey of headroom above the previous landing.
    const angle=j===0 && flights===2 ? turn : j%2===1 && j+1<flights ? Math.sign(turn)*PI : 0;
    if (!angle) run(1.7);
    else {
      const r=Math.sign(angle)*radius, centre=shift(points.at(-1),r,0);
      const n=ceil(abs(angle)*radius/.48);
      for(let i=1;i<=n;i++) points.push(shift({...centre,yaw:centre.yaw+angle*i/n},-r,0));
    }
  }
  return points;
}

export function approachSteps(deck,portal,rise) {
  return measure(stairs(portal.a || mouth(deck,portal),rise));
}

function reverse(points) {
  return points.slice().reverse().map((p,i)=>({...p,yaw:p.yaw+PI,step:!!points[points.length-i]?.step}));
}

function landings(a,rise) {
  if(!a.away) return [stairs(a,rise)];
  const turns=[0,a.away*PI];
  if(!a.island && abs(rise)<=6.001) turns.push(a.away*PI/2);
  return turns.map(angle=>stairs(a,rise,angle));
}

// Cross the intervening tracks at half levels. A stair core can run
// along either side of the station, in either direction, or beyond
// either end wall. Include the approach and departure in its cost.
function wells(deck,y,rise) {
  const choices=[];
  for (const side of [-1,1]) {
    const lip=mouth(deck,{side,inset:4.5});
    const outward=stairs({...lip,y},rise);
    choices.push(outward,reverse(stairs({...lip,y:y+rise},-rise)));
    const offset=side*(deck.island?18:14);
    for(const sign of [-1,1]) {
      const start=shift(deck.axis,-sign*WALL,offset);
      start.yaw+=sign*PI/2;
      choices.push(stairs({...start,y},rise),stairs({...start,y},rise,-side*sign*PI));
    }
  }
  return choices;
}

// Reject a bend that cuts back through its own stairwell or ceiling.
// Compare only the portions within one ceiling height of the landing.
function clearJoin(left,right) {
  const a=left.at(-1),b=right[0];
  const arc=passage(a,b,radius,true);
  const near=p=>abs(p.y-a.y)<3.5;
  const part=left.filter(near);
  const leftCount=part.length;
  part.push(...arc.points.slice(1,-1));
  const rightIndex=part.length;
  part.push(...right.filter(near));
  const distance=k=>k<leftCount ? part[k].d-a.d : k<rightIndex ? part[k].d : arc.length+part[k].d;
  for(let i=0;i<part.length;i++) {
    const p=part[i];
    for(let j=0;j<i;j++) {
      const q=part[j];
      if(abs(p.x-q.x)>3.32 || abs(p.z-q.z)>3.32 || abs(p.y-q.y)>=3.5) continue;
      if(j+1===i) continue;
      if(distance(i)-distance(j)>4.3 && (p.x-q.x)**2+(p.z-q.z)**2<3.32**2) return false;
    }
  }
  return true;
}

// Find the shortest complete chain, not just the closest stair on
// each floor. Test clearance only for candidates that can improve the cost.
export function transferPath(a,b,intermediate=[]) {
  const rise=b.y-a.y,dir=Math.sign(rise);
  const decks=[a,...intermediate.filter((d,i,all)=>(d.y-a.y)*dir>0 && (b.y-d.y)*dir>0 &&
    !all.slice(0,i).some(prev=>prev.y===d.y)),b];
  const layers=[landings(a,rise?(decks[1].y-a.y)/2:DECK/2)];
  for(let i=1;i<decks.length-1;i++) {
    layers.push(wells(decks[i],(decks[i-1].y+decks[i].y)/2,(decks[i+1].y-decks[i-1].y)/2));
  }
  layers.push(landings(b,rise?(decks.at(-2).y-b.y)/2:DECK/2).map(reverse));
  let prev=[];
  for(const layer of layers) {
    prev=layer.map(points=>{
      const length=measure(points).length;
      let parent,cost=prev.length?Infinity:length;
      for(const option of prev) {
        const arc=bends(option.points.at(-1),points[0],radius);
        const score=option.cost+length+arc.total;
        if(score<cost && clearJoin(option.points,points)) { cost=score; parent=option; }
      }
      return {points,parent,cost};
    });
  }
  const parts=[];
  if(!prev.some(p=>Number.isFinite(p.cost))) return null;
  for(let p=prev.reduce((x,y)=>x.cost<y.cost?x:y);p;p=p.parent) parts.unshift(p.points);
  const points=parts.shift();
  for(const part of parts) {
    const turn=passage(points.at(-1),part[0],radius,true).points;
    points.push(...turn.slice(1,-1),...part);
  }
  for(const p of points) p.half=galleryWidth(p,decks);
  return measure(points);
}

export function otherDoor(start,deck,options) {
  let best,dist=Infinity;
  for (const p of options) {
    const end=mouth(deck,p);
    const d=hypot(end.x-start.x,end.z-start.z);
    if (d<dist) { best=p;dist=d; }
  }
  return best;
}

export function nearestPortal(doors,side,inset) {
  let best;
  for(const p of doors) if(p.side===side && (!best || abs(inset-p.inset)<abs(inset-best.inset))) best=p;
  return best;
}

// Intervening lines in physical height order. Several services can
// share a level, so a line's array index is not a stair direction.
export function betweenDecks(table,station,a,b) {
  const sign=Math.sign(b.y-a.y),decks=[];
  for(const id of table.lines(station)) {
    const run=table.runs(table.platforms(station,id)[0])[0];
    const d=run.platforms[run.start];
    if((d.y-a.y)*sign>.01 && (b.y-d.y)*sign>.01) decks.push(d);
  }
  return decks.sort((u,v)=>sign*(u.y-v.y));
}

// A straight stair core outside the rail envelopes may pass several
// levels without turning into a separate passage on each floor.
function clearTracks(link,decks) {
  return decks.every(d=>{
    const {x,z,y,yaw}=d.axis,c=Math.cos(yaw),s=Math.sin(yaw);
    const clearance=(d.island?11.1:2.2)+2.95;
    return link.points.every(p=>p.y>y+3.8 || p.y+3.26<y-1.25 ||
      abs((p.x-x)*s+(p.z-z)*c)>clearance+p.half);
  });
}
function hallLink(a,b,between) {
  let best=transferPath(a,b,between);
  if(!between.length) return best;
  // Try one continuous shaft, then one landing. Always retain the
  // original routed option when the shortcut intersects a track.
  const options=between.length>1 ? [[],...between.map(d=>[d])] : [[]];
  for(const via of options) {
    const candidate=transferPath(a,b,via);
    if(candidate && (!best || candidate.length<best.length) && clearTracks(candidate,between))
      best=candidate;
  }
  return best;
}

// Test both walls before cutting any holes. At a five-line interchange
// there are only four slots and 24 possible assignments. Keep a distinct
// stair for each line and minimise the combined walk to the real portals.
export function paidBranches(table,station,here,path) {
  const ids=table.lines(station).filter(id=>id!==here);
  if(!ids.length) return [];
  const slots=[];
  for(let z=path.gate+2.62;z+1.15<path.landing;z+=3.4) for(const side of [-1,1]) {
    const a=shift(path.frame(z),side*4.55,0);
    a.yaw+=side*PI/2;
    slots.push({side,z,a});
  }
  const choices=ids.map(id=>{
    const [platform]=table.platforms(station,id),run=table.runs(platform)[0];
    const deck=run.platforms[run.start];
    const opposite=deck.island && otherFace(table,run,run.start,id)?.platform;
    const alternatives=table.platforms(station,id).filter(p=>p!==platform);
    const doors=stationDoors(table,station,id,alternatives,opposite).filter(d=>d.id===here);
    const between=betweenDecks(table,station,slots[0].a,deck);

    return slots.map(({side,z,a})=>{
      const out=otherDoor(a,deck,doors);
      const link=hallLink(a,mouth(deck,out),between);
      if(!link) return;
      const first=link.points.find(p=>p.step);
      return {id,platform,side,z,a,rise:first.y-a.y,link};
    });
  });
  let best,limit=Infinity;
  const picked=[];
  function search(mask,cost) {
    if(cost>=limit) return;
    if(picked.length===choices.length) {
      best=picked.slice();
      limit=cost;
      return;
    }
    choices[picked.length].forEach((p,i)=>{
      if(!p || mask & (1<<i)) return;
      picked.push(p);
      search(mask | (1<<i),cost+p.link.length+p.z-path.gate);
      picked.pop();
    });
  }
  search(0,0);
  return best?.sort((a,b)=>a.z-b.z) || [];
}
