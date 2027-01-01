// Busan Museum. Keep the 1978 hall as the anchor, with a local west-facing
// stair. This is the builder's existing place(.0125) after part(PI / 2).
import {readFileSync, writeFileSync} from 'node:fs';

export const id = 'busan-museum';
const angle = .0125;
export const west = [0, 0, -Math.PI / 2 - angle], east = [0, 0, -angle];
const round = n => +n.toFixed(8);
export const xy = ([x,z,a],u,v) => [x + Math.cos(a)*u + Math.sin(a)*v, z - Math.sin(a)*u + Math.cos(a)*v];
export const plan = {
  west, east, floor: 2.6, base: .0625,
  gate: 18.16, canopy: 22.4, soffit: 5.50,
  // Outer edges in west-local v. Treads and risers are estimated from the
  // oblique and old straight-on views. A flat landing separates both runs.
  steps: [22.6, 25.435, 26.38, 28.9], upper: 9, lower: 8,
  half: 6.4, outside: 6.78, centre: .78, lamps: 10.15,
  apron: [-11.64, 11.64, 22.6, 44.54],
};

export function museumPads() {
  // A single 10 m sample under the court controls BOTH terrain levels.
  // Keep the bench of land small and well clear of the perimeter roads.
  const q = 40*105 + 74, cells = [];
  for (let j = -1; j <= 2; j++) for (let i = -5; i <= -2; i++)
    cells.push([105*j + i, 0]);
  cells.push([-1,0], [104,0], [105,0]);
  // Taper the north-west bank. The south-east slope overtopped the pale hall's granite foundation
  // in the detailed tile. Leave the coarser, lower hill untouched.
  const bank = [[-215,-21],[-214,-21],[-213,-20],[-212,-17],[-111,-13],[218,38]];
  return [[186,270,q,cells], [186,270,q,bank,1]];
}

export function museumAccess() {
  const coll = [], plat = [];
  const points = (axis,a,b,c,d) => [[a,c],[b,c],[b,d],[a,d]].map(([u,v]) =>
    xy(axis,u,v).map(n => +n.toFixed(4)));
  // Rectangles share the GLB's two yaw angles. Keep the baked catalogue
  // compact instead of storing a separate rotated polygon per post.
  const wall = (axis,a,b,c,d,h,low) => coll.push([
    Math.min(a,b),Math.max(a,b),Math.min(c,d),Math.max(c,d),h,axis[2],
    ...(low==null?[]:[low]),
  ].map(round));
  const front = (...args) => wall(west,...args);
  const deck = (a,b,c,d,y) => plat.push({pts:points(west,a,b,c,d), slope:[round(y),0,0]});
  const {floor,base,soffit,gate,canopy,steps:[a,b,c,d],upper,lower,half,outside,centre,lamps,apron} = plan;
  const rise = (floor-base)/(upper+lower), mid = base + lower*rise;

  front(-21.6,21.6,-a,a,floor);
  front(-17.06,17.06,-18.03,18.13,14);
  wall(east,36.2,84.6,-31.2,17.2,17);
  // The raised bridge and the canopy are open underneath. Only their
  // pier and the visible columns beside the doors stop a pedestrian.
  wall(east,17.8,37.2,-2.24,2.04,9,5);
  wall(east,31,32.4,-1.4,1.2,5);
  front(-6.3,6.3,17.8,gate,soffit);
  front(-6.3,6.3,17.8,canopy,6.5,soffit-.13);
  front(-28,28,-29,29,13.7,10.9);
  wall(east,32.4,88.4,-36,22,14.6,13.2);
  for (const j of [-1,1]) {
    const x = j*lamps;
    front(j*half,j*outside,21.41,(a+b)/2,floor+1.02);
    front(j*half,j*outside,(a+b)/2,c,mid+rise*upper/2+1.02);
    front(j*half,j*outside,c,(c+d)/2,mid+1.02);
    front(j*half,j*outside,(c+d)/2,d,base+rise*lower/2+1.02);
    front(j*7.16,j*11.50,22.62,25.71,1.62);
    front(x-.47,x+.47,26.28,27.22,2.78);
    // Join the balustrade and the tapered outer columns at their bases.
    // Only the guard runs below the rail height. Pillars stay solid above.
    front(j*6.54,j*20.9,21.43,21.87,floor+1.06);
    front(j*20.43,j*20.87,-21.4,21.4,floor+1.06);
    for (let i=0; i<10; i++) {
      const v = (2*i-9)*21.4/9;
      front(j*20.4-.51,j*20.4+.51,v-.51,v+.51,10.9);
    }
  }
  front(-20.4,20.4,-21.87,-21.43,floor+1.06);
  for (let i=1; i<9; i++) for (const j of [-1,1]) {
    const u = (2*i-9)*20.4/9;
    front(u-.51,u+.51,j*21.4-.51,j*21.4+.51,10.9);
  }
  // Front, sides and back of the colonnade are one continuous terrace.
  deck(-21.6,21.6,-a,a,floor);
  deck(...apron,base);
  deck(-half,half,b,c,mid);
  const flight = (near,far,lo,n) => {
    // platformAt evaluates rise as dz*(z+z0)+dx*(x+x0), then floors by
    // a step. Shift one mm towards the foot to meet the top tread exactly.
    const k = n*rise/(far-near);
    plat.push({pts:points(west,-half,half,near,far),slope:[
      lo+rise, Math.sin(angle)*k, 0, Math.cos(angle)*k, (far-.001)/Math.cos(angle), rise,
    ].map(round)});
    // Partition the centre flower trough so the camera can look across
    // the lower flight. Its top must still stop feet beside the door.
    for (let i=0; i<2; i++)
      front(-centre,centre,near+i*(far-near)/2,near+(i+1)*(far-near)/2,lo+n*rise*(1-i/2)+.56);
  };
  flight(a,b,mid,upper);
  front(-centre,centre,b,c,mid+.56);
  flight(c,d,base,lower);
  return {coll,viewColl:coll.map((_,i)=>i),plat,walkSlope:true};
}

// Other sites can share this 1 km tile. Protect the anchor height, all edited
// cells and the reference cells of neighbouring pads, even with different keys.
export function withMuseumPads(rows) {
  const pads=museumPads(), [tx,tz,anchor]=pads[0];
  const cells=new Set([anchor,...pads.flatMap(([,,q,nodes])=>nodes.map(([offset])=>q+offset))]);
  const active=[];
  for (const row of rows) {
    const [x,z,q,nodes,,wet=[],sand=[],,paint=[]]=row;
    if (x!==tx || z!==tz) continue;
    if (q===anchor) active.push(row);
    else if (cells.has(q) || [nodes,wet,sand,paint].some(group=>group.some(([d])=>cells.has(q+d))))
      throw Error('Review overlapping Daeyeon grades first');
  }
  if (!active.length) return [...rows,...pads];
  if (JSON.stringify(active)!==JSON.stringify(pads)) throw Error('Review existing Busan Museum grades first');
  return rows;
}

export function registerMuseum() {
  const url = name => new URL('../../../public/data/'+name+'.json',import.meta.url);
  const catalog=url('landmarks-meta'), atlas=url('korea-atlas');
  const file=readFileSync(catalog,'utf8'), terrain=readFileSync(atlas,'utf8');
  const rows=JSON.parse(file).meta.filter(m=>m.id===id);
  if (rows.length!==1 || rows[0].ry || rows[0].yOff || rows[0].glb!=='models/heroes/'+id+'.glb')
    throw Error('Unexpected Busan Museum placement');
  const prev=JSON.parse(terrain).cfg.pads, next=withMuseumPads(prev);
  function replace(text,a,b) {
    const token=JSON.stringify(a);
    if (text.split(token).length!==2) throw Error('Unexpected Busan Museum register format');
    return text.replace(token,JSON.stringify(b));
  }
  const updated=replace(file,rows[0],{...rows[0],...museumAccess()});
  const graded=replace(terrain,prev,next);
  if (updated!==file) writeFileSync(catalog,updated);
  if (graded!==terrain) writeFileSync(atlas,graded);
}
