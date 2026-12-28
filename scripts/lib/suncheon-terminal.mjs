import { HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';
import { exportTerminal, placeTerminal } from './honam-terminal.mjs';

export function writeSuncheon(model,id,plan,finish) {
  const script = new URL('../blender/gen_hero_terminal_suncheon.py',import.meta.url);
  return exportTerminal(model,id,plan,{script,finish,register});
}

// 10 m grid under the building, the middle boarding bays and the car-park
// entrance. Relative to (45300, 290570), never absolute sea level. At the
// two ends of the long wing the original ground continues to the road.
export function suncheonPad() {
  const cells=[];
  const add=(dm,nodes)=>nodes.forEach(([x,z])=>cells.push([105*z+x,dm]));
  add(0,[[-1,0],[0,-1],[1,-1]]);
  add(2,[[-1,-1]]);
  add(6,[[-2,-2]]);
  add(10,[[-2,1]]);
  add(11,[[-2,2]]);
  add(12,[[-4,-1],[-3,-1],[-3,0],[-3,1],[-2,-1],[-2,0]]);
  add(14,[[-1,1],[0,1]]);
  add(15,[[-1,2],[-1,3],[0,2],[0,3],[1,0],[1,1],[1,2],[2,0],[2,2],[3,1]]);
  // Keep the far curb below a single step as the outer triangle changes.
  add(16,[[2,1]]);
  return [45,290,59*105+32,cells];
}

function register(id,plan,{solids,plat:surfaces}) {
  const prior=HONAM_OVERRIDES[id], {ry,yOff}=prior.meta;
  if (ry!==-2.528 || yOff!==-plan.ground || prior.meta.r!==46) throw Error('Unknown Suncheon frame');
  const c=Math.cos(ry), s=Math.sin(ry);
  const round=v=>+v.toFixed(4);
  const world=([u,v])=>[round(c*u+s*v),round(c*v-s*u)];
  // Preserve the coach heading and true tyre baseline of the old model.
  const a=Math.atan(plan.skew), b=Math.cos(a), d=Math.sin(a);
  const coaches=plan.coaches.map(x=>({
    pts:[[-1.24,-11.9],[1.24,-11.9],[1.24,-.3],[-1.24,-.3]]
      .map(([u,v])=>[round(x+b*u+d*v),round(-11.6+b*v-d*u)]),
    h:plan.apron+3.4
  }));
  const coll=[...solids,...coaches];
  // Platform polygons are world offsets. Both the ramp and the stairs
  // descend in +v, which points towards the public car park.
  const plat=surfaces.map(({pts,h,z,grade,rise})=>{
    const poly={pts:pts.map(world)};
    // A level stretch of this same walkSlope path must be available to
    // ground-only citizen queries too, including in the sheltered hall.
    if (!grade) return {...poly,slope:[h,0,0,0,0]};
    const slope=[h,grade*c,-c*z,grade*s,-s*z];
    if (rise) slope.push(rise);
    return {...poly,slope:slope.map(v=>+v.toFixed(9))};
  });
  const meta={...prior.meta,coll,plat,walkSlope:true,viewColl:coll.map((_,i)=>i)};
  const why='Original 49 + 31 m shell and coach alignment. Open connection from the central car-park doors to the boarding side, short stair and ramp, elevated beams and roof-mounted plant. Dimensions, concourse layout, light and paving are estimates. Heights are relative to the local terrain.';
  placeTerminal(id,{...prior,why,meta},suncheonPad());
}
