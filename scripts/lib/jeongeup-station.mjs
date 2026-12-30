// The plaza steps share the datum of the existing Jeongeup concourse.
// The detailed terrain can arrive after the first walk. Keep the station
// anchored to the centre sample in the same tile in either case.
import { HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';
import { exportTerminal, placeTerminal } from './honam-terminal.mjs';
import { jeongeupFinish } from './jeongeup-light.mjs';

const id = 'station-branch-jeongeup';
export const plan = {
  ground:2.5, plaza:2.53, hall:8.75, west:.15,
  flights:3, perFlight:12, tread:.395, rest:1.65, bottom:58.7,
  left:-15.7, right:-4.1, threshold:30.9
};

export function stationPad() {
  // 10 m vertices relative to (-11980,220890). Keep the track bed,
  // the west street and the road across the plaza on their original grade.
  const square = [[3,4],[3,5],[4,3],[4,4],[4,5],[4,6],[5,3],[5,4],[5,5],[5,6],
    [6,3],[6,4],[6,5],[6,6],[7,4],[7,5]];
  return [-12,220,91*105+4,square.map(([x,z])=>[105*z+x,24])];
}

function register(name,site,{ solids, plat:walks }) {
  const old = HONAM_OVERRIDES[name], { ry, yOff, coll:boxes } = old.meta;
  // Retain the old roof and deck, track pillars, enclosed passage, stairs,
  // lift tower and green roof office on every rebuild.
  const start = boxes.findIndex(b=>b[0]===-32 && b[2]===16.9);
  if (ry!==1.006 || yOff!==-site.ground || start<0 || boxes.length-start!==55)
    throw Error('Unknown Jeongeup station frame');
  const snap = t=>+t.toFixed(5), c = Math.cos(ry), s = Math.sin(ry);
  const world = ([x,z])=>[snap(x*c+z*s),snap(z*c-x*s)];
  const plat = walks.map(({pts,h,start=0,grade=0,step})=>{
    const slope = [h,grade*c,-c*start,grade*s,-s*start];
    if (step) slope.push(step);
    return {pts:pts.map(world), slope:slope.map(n=>+n.toFixed(10))};
  });
  const screens = solids.map(b=>b.map(n=>n==null?n:snap(n)));
  const coll = [...boxes.slice(0,2),...screens,...boxes.slice(start)];
  // Looking back down the stairs, a low camera behind the walker can
  // be inside the uphill steps. Bound the higher of both flights without
  // treating those same steps as walls for feet or the automatic doors.
  const {left,right,bottom,plaza,hall,flights,perFlight,tread,rest}=site;
  const run=perFlight*tread, length=flights*run+(flights-1)*rest;
  const viewWalls=Array.from({length:12},(_,i)=>{
    const start=i*length/12,end=(i+1)*length/12;
    const n=Math.floor(end/(run+rest));
    const stairs=(n+Math.min(1,(end-n*(run+rest))/run))/flights;
    const top=Math.min(hall,plaza+(hall-plaza)*Math.max(stairs,end/length)+.18);
    return [left,right,snap(bottom-end),snap(bottom-start),plaza,snap(top)];
  });
  const meta = {...old.meta,coll,viewColl:coll.map((_,i)=>i),viewWalls,plat,walkSlope:true};
  // Only the covered entrance and the pedestrian cut through the parked
  // cars need a wider exclusion than the automatic 60 m building clearance.
  const clearings = [[35.57518421,126.84285327,9.6]];
  const why = 'The original pivot and bearing are unchanged. The original aerial study places the hall 10 m left and 5 m in front of the pivot, with the mapped tracks within 2 m of the photograph. The side passage runs along the south-west edge and the two rear blocks form the green roof office. The 16 x 10 m record in front is open paving. Height h measures from the model base. Two posts and an open flight in the June 2023 photograph replace the estimated doors on the plaza. Height, stair count, vestibule depth and lights are estimates.';
  placeTerminal(name,{...old,why,meta,clearings},stationPad());
}

export async function writeJeongeup(model,name) {
  if (name!==id) throw Error('Unknown station');
  const script = new URL('../blender/gen_hero_station_branch_jeongeup.py',import.meta.url);
  return exportTerminal(model,name,plan,{script,finish:jeongeupFinish(model),register});
}
