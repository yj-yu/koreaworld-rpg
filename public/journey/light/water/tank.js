import { snell, epsilon, rad } from './optics.js';

export const fluids = [
  { name:['물','Water'], n:1.33 },
  { name:['소금물','Brine'], n:1.38 },
  { name:['기름','Oil'], n:1.47 }
];

export const surface = 114;
export const bed = 360;
export const sourceHeight = 42;
export const firstRing = 165;
export const secondRing = 288;
export const railX = value => 120 + 20 * value;
export const beamTilt = value => 4 * value;
export const bounds = [[0,20],[-12,12],[0,2]];

export function tankPath(board, values) {
  const [rail, tilt, fluid] = values;
  const n = fluids[fluid].n;
  const alpha = beamTilt(tilt) * rad;
  const beta = snell(alpha,1,n);
  const gamma = snell(beta,n,board.lower);
  const top = railX(rail);
  const entry = top + (surface-sourceHeight)*Math.tan(alpha);
  const middle = entry + (board.seam-surface)*Math.tan(beta);
  const at = y => y <= surface ? top + (y-sourceHeight)*Math.tan(alpha) :
    y <= board.seam ? entry + (y-surface)*Math.tan(beta) : middle + (y-board.seam)*Math.tan(gamma);
  const hits = [];
  let blocked = false;
  for (const [y,x,half] of board.targets) {
    const offset = at(y)-x;
    const met = !blocked && Math.abs(offset) <= half+epsilon;
    hits.push({ y, x, half, offset, met, blocked });
    blocked ||= !met;
  }
  // The rings are sensors, so display the entire path even when the
  // sequence fails. Clip the beam where it leaves the model.
  const path = [{x:top,y:sourceHeight}];
  let side = false;
  for (const y of [surface,board.seam,bed]) {
    const x = at(y);
    if (x < 0 || x > 640) {
      const last = path.at(-1);
      const edge = x < 0 ? 0 : 640;
      path.push({x:edge,y:last.y + (y-last.y)*(edge-last.x)/(x-last.x)});
      side = true;
      break;
    }
    path.push({x,y});
  }
  // Extrapolate the incident direction, showing where the observer
  // would point if the two boundaries had no refracting power.
  const ghost = entry + (bed-surface)*Math.tan(alpha);
  return {
    n, alpha, beta, gamma, entry, middle, ghost, hits, path, side,
    complete: !side && !blocked && hits.length > 0,
    error: hits.find(h => !h.met)
  };
}

// Targets are measured in drawing coordinates. Each hoop comes on
// only after the previous hoop; the last reading belongs to the pearl.
const charts = [
  {
    name:['얕은 만','Shallow bay'], start:[6,0,0],
    ranges:[[6,6],[-10,10],[0,0]], targets:[[360,351,8]]
  },
  {
    name:['서쪽 산호초','Western reef'], start:[12,5,0],
    ranges:[[12,12],[-12,8],[0,0]], targets:[[165,283,8],[360,190,7]]
  },
  {
    name:['움직이는 등대','Sliding lighthouse'], start:[13,-3,0],
    ranges:[[4,16],[-10,10],[0,0]], targets:[[165,298,6],[360,371,7]]
  },
  {
    name:['푸른 동굴','Blue grotto'], start:[6,4,0],
    ranges:[[1,18],[-12,12],[0,0]], targets:[[165,312,6],[288,260,7],[360,230,6]]
  },
  {
    name:['기름막','Oil slick'], start:[7,7,0], seam:254,
    targets:[[165,265,4],[288,327,5],[360,367,5]]
  },
  {
    name:['소금 호수','Salt lake'], start:[4,2,2], seam:204, lower:1.38,
    targets:[[165,354,3],[288,303,3],[360,273,3]]
  },
  {
    name:['쌍둥이 해구','Twin trenches'], start:[13,-5,1], seam:237, lower:1.33,
    targets:[[165,279,3],[288,352,3],[360,397,3]]
  },
  {
    name:['마지막 진주','Last pearl'], start:[5,9,0], seam:260, lower:1.38,
    targets:[[165,383,3],[288,316,3],[360,274,3]]
  }
];

export function tank(level) {
  return {
    mode:0, level, seam:220, lower:1.33, ranges:bounds, ...charts[level]
  };
}
