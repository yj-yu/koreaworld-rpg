import { compass, dot, epsilon, along, frameHit, minus, rad, turn } from './optics.js';

export const centre = {x:278,y:154};
export const radius = 126;
export const screen = 480;
export const wavelengths = [0.656,0.436];
export const glasses = [
  { name:['보통 유리','Crown'], a:1.493,b:0.0045 },
  { name:['분산 유리','Flint'], a:1.563,b:0.009 },
  { name:['고굴절 유리','Dense flint'], a:1.633,b:0.014 }
];

export const launchY = step => 104 + 6*step;
export const rotation = step => step*2;

export function refractiveIndex(material,colour) {
  const { a,b } = glasses[material];
  return a + b / wavelengths[colour]**2;
}

export function prismEdges(tilt) {
  const points = [-90,30,150].map(angle =>
    along(centre,compass((angle + tilt)*rad),radius));
  return points.map((start,i) => {
    const end = points[(i+1)%3];
    const diff = minus(end,start);
    const length = Math.hypot(diff.x,diff.y);
    const normal = { x:diff.y/length, y:-diff.x/length };
    return {start,end,normal,length,index:i};
  });
}

export function nearestFace(edges, origin, direction) {
  let nearest = null;
  for (const edge of edges) {
    const denom = dot(edge.normal,direction);
    if (Math.abs(denom) < epsilon) continue;
    const distance = dot(edge.normal,minus(edge.start,origin))/denom;
    if (distance <= epsilon || distance >= (nearest?.distance ?? Infinity)) continue;
    const point = along(origin,direction,distance);
    const t = dot(minus(point,edge.start),minus(edge.end,edge.start))/edge.length**2;
    if (t < -epsilon || t > 1+epsilon) continue;
    nearest = { edge,point,distance,vertex:t < epsilon || t > 1-epsilon };
  }
  return nearest;
}

export function cast(edges, origin, n) {
  let direction = {x:1,y:0};
  const path = [origin];
  const events = [];
  // Follow the transmitted branch, except at a total internal reflection.
  // Vertex hits lack a unique normal. Count them as blocked.
  for (let step = 0; step < 12; step++) {
    const hit = nearestFace(edges,path.at(-1),direction);
    if (!hit) {
      if (step === 0) path.push({ x:screen,y:origin.y });
      return {path,events,reason:'miss'};
    }
    path.push(hit.point);
    if (hit.vertex) return {path,events,reason:'vertex'};
    const out = hit.edge.normal;
    const normal = step ? out : { x:-out.x,y:-out.y };
    const event = turn(direction,normal,step ? n : 1,step ? 1 : n);
    events.push({...event,point:hit.point,normal,index:hit.edge.index});
    direction = event.direction;
    if (step && !event.reflected) {
      const end = frameHit(hit.point,direction,0,screen,0,420);
      path.push(end);
      if (end.x < screen-epsilon) return { path,events,reason:'escape' };
      return { path,events,reason:'screen',y:end.y };
    }
  }
  return {path,events,reason:'trapped'};
}

export function spectrum(board,values) {
  const [height,tilt,material] = values;
  const origin = { x:32,y:launchY(height) };
  const edges = prismEdges(rotation(tilt));
  const rays = wavelengths.map((_,i) => {
    const n = refractiveIndex(material,i);
    const ray = cast(edges,origin,n);
    const target = board.targets[i];
    const offset = ray.y == null ? null : ray.y-target;
    return {
      ...ray,n,target,offset,enabled:target != null,
      met:target != null && (!board.internal || ray.events.some(e => e.reflected)) && offset != null && Math.abs(offset) <= board.half+epsilon
    };
  });
  return { edges, rays, complete:rays.every(r => !r.enabled || r.met) };
}

const charts = [
  {
    name:['빨간 부표','Red buoy'],start:[1,8,0],targets:[300,null],half:4,
    ranges:[[0,12],[8,8],[0,0]]
  },
  {
    name:['파란 등대','Blue beacon'],start:[7,4,0],targets:[null,319],half:3,
    ranges:[[7,7],[0,17],[0,0]]
  },
  {
    name:['쌍둥이 부두','Twin piers'],start:[1,11,1],targets:[327,347],half:3,
    ranges:[[0,10],[2,15],[1,1]]
  },
  {
    name:['안개 너머','Beyond the mist'],start:[8,10,0],targets:[340,375],half:2,
    ranges:[[2,12],[0,16],[0,1]]
  },
  {
    name:['상단 정박지','Upper anchorage'],start:[4,6,1],targets:[32,19],half:2
  },
  {
    name:['벌어진 항로','Diverging lanes'],start:[11,13,0],targets:[337,386],half:1.5
  },
  {
    name:['우회 항로','Indirect passage'],start:[3,14,0],targets:[251,249],half:1,internal:true
  },
  {
    name:['반짝이는 좁은 문','Glimmering narrows'],start:[6,12,1],targets:[304,302],half:0.75,internal:true
  }
];

export function prism(level) {
  return {mode:2,level,ranges:[[0,19],[0,18],[0,2]], ...charts[level]};
}
