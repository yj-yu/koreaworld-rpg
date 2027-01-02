import { critical, epsilon, rad, snell } from './optics.js';

export const coreIndex = [1.46,1.54,1.62];
export const entrance = 80;
export const outlet = 560;
export const axis = 206;
export const launchAngle = angle => angle*3;
export const entryY = (board,setting) => axis + setting*board.height/10;

export function guide(board,values) {
  const [offset,angle,material] = values;
  const core = coreIndex[material];
  const incidence = launchAngle(angle)*rad;
  const beta = snell(incidence,1,core);
  const strike = Math.PI/2-Math.abs(beta);
  const threshold = critical(core,board.clad);
  const total = threshold !== null && strike > threshold + epsilon;
  let slope = Math.tan(beta);
  const path = [{x:entrance,y:entryY(board,offset)}];
  const reflections = [];
  const result = { core, incidence, beta, strike, threshold, total, path, reflections, complete:false };

  // A horizontal core of uniform thickness. Each wall encounter either
  // terminates the guided path or reverses just its vertical component.
  while (Math.abs(slope) > epsilon) {
    const point = path.at(-1);
    const side = Math.sign(slope);
    const y = axis + side*board.height/2;
    const x = point.x + (y-point.y)/slope;
    if (x >= outlet-epsilon) break;
    const hit = {x,y,side};
    path.push(hit);
    const damage = board.faults.find(([edge,start,end]) =>
      edge === side && x >= start-epsilon && x <= end+epsilon);
    if (damage) return { ...result,reason:'scratch',damage };
    if (!total) {
      const gamma = snell(strike,core,board.clad);
      return { ...result,reason:'leak',escape:gamma ?? Math.PI/2 };
    }
    reflections.push(hit);
    slope = -slope;
  }

  const last = path.at(-1);
  const y = last.y+(outlet-last.x)*slope;
  path.push({x:outlet,y});
  const offsetY = y-board.target;
  const reason = reflections.length !== board.count ? 'count' :
    Math.abs(offsetY) > board.half + epsilon ? 'outlet' : 'arrived';
  return { ...result, offsetY, reason, complete:reason === 'arrived' };
}

const charts = [
  {
    name:['첫 반사','First bounce'], height:146, clad:1.33, count:1, target:213,
    start:[0,0,0],ranges:[[0,0],[0,15],[0,0]]
  },
  {
    name:['빛이 새는 관','Leaky guide'], height:126, clad:1.42, count:1, target:184,
    start:[0,-15,0],ranges:[[0,0],[-16,-1],[0,0]]
  },
  {
    name:['낮은 천장','Low ceiling'], height:118, clad:1.33, count:2, target:177,
    start:[-3,4,0],ranges:[[-4,4],[0,16],[0,0]],faults:[[1,200,250]]
  },
  {
    name:['고리 두 개','Double loop'], height:100, clad:1.4, count:2, target:199,
    start:[-4,4,1],ranges:[[-4,4],[-16,16],[1,1]],faults:[[-1,150,240],[1,400,475]]
  },
  {
    name:['바닷속 케이블','Undersea cable'], height:105, clad:1.47, count:2, target:239,
    start:[-1,7,0],faults:[[-1,235,265],[1,465,505]]
  },
  {
    name:['폭풍의 흔적','Storm damage'], height:88, clad:1.39, count:3, target:184,
    start:[-3,-5,0],faults:[[1,134,161],[-1,249,312],[1,476,540]]
  },
  {
    name:['지그재그','Zigzag'], height:74, clad:1.45, count:3, target:227,
    start:[-4,-6,1],faults:[[-1,92,151],[1,285,358],[-1,465,510]]
  },
  {
    name:['먼 섬의 신호','Distant signal'], height:62, clad:1.41, count:4, target:219,
    start:[-2,10,0],faults:[[1,88,124],[-1,221,250],[1,313,356],[-1,460,520]]
  }
];

export function fibre(level) {
  return {mode:1, level, faults:[], half:level < 4 ? 6 : 3, ranges:[[-4,4],[-16,16],[0,2]], ...charts[level]};
}
