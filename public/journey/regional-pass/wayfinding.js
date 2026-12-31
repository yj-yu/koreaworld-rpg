import {distance} from './planner.js';
import {atLanding} from './progress.js';

const directions = [
  ['북쪽','North'],
  ['북동쪽','Northeast'],
  ['동쪽','East'],
  ['남동쪽','Southeast'],
  ['남쪽','South'],
  ['남서쪽','Southwest'],
  ['서쪽','West'],
  ['북서쪽','Northwest']
];

// East is +X. North is -Z in the game world. No compass permission,
// geolocation, terrain raycasts or additional game-loop observers.
export function octant(dx,dz) {
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || (dx===0 && dz===0)) return null;
  const angle = Math.atan2(dx,-dz);
  return (Math.round(angle*4/Math.PI)+8)%8;
}

export function direction(index,en=false) {
  return directions[index]?.[en?1:0]??'';
}

export function displayKm(km) {
  if (km===null || !Number.isFinite(km) || km<0) return '';
  return km<1 ? Math.round(km*1000)+' m' : km.toFixed(1)+' km';
}

// Report the unvisited part of an ordered route. Do not use the closest
// checkpoint as the next destination, even if the player is beyond it.
export function remaining(active,position,toXZ,reach) {
  const {route,index} = active;
  if (!Number.isInteger(index) || index<0 || index>=route.stops.length) return null;
  const target = route.stops[index];
  const located = Number.isFinite(position?.x) && Number.isFinite(position?.z);
  let {x,z} = active;
  if (located && atLanding(active.landing,position.x,position.z)) [x,z] = active.landing;
  else if (active.stop !== target) [x,z] = toXZ(target[2],target[3]);
  const metres = located ? Math.hypot(x-position.x,z-position.z) : null;
  const km = Number.isFinite(metres) ? metres/1000 : null;
  let after = 0;
  const stops = [];
  for (let i=index;i<route.stops.length;i++) {
    const stop = route.stops[i];
    const leg = i===index ? km : distance(route.stops[i-1],stop);
    if (i>index) after += leg;
    stops.push({stop,index:i,leg});
  }
  return {
    count:route.stops.length-index,
    next:km,
    bearing:km===null?null:octant(x-position.x,z-position.z),
    reached:km!==null && km*1000<=reach,
    after,
    total:km===null?null:km+after,
    stops
  };
}
