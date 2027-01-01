import { HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';
import { exportTerminal, placeTerminal } from './honam-terminal.mjs';

// The regional mesh is triangulated on a 10 m grid. Reference the same
// node under the back wall for live elevations and the local fallback.
// The doors and paving stay on the original +0.90 m ground-floor level.
export function kkotsimPad() {
  const rows=[[-1,9]];
  for(let i=-1;i<=4;i++) rows.push([i-210,12],[i-105,9]);
  return [12,193,76*105+88,rows];
}

export function writeKkotsim(L,id,ground,floor,finish) {
  const script=new URL('../blender/gen_hero_lib_jeonju_kkotsim.py',import.meta.url);
  return exportTerminal(L,id,{ground,floor},{script,finish,register});
}

function register(id,plan,{solids,plat,viewWalls}) {
  const prior=HONAM_OVERRIDES[id];
  if(prior.meta.ry!==0 || prior.meta.yOff!==-plan.ground || prior.meta.r!==38)
    throw Error('Kkotsim uses the original north-facing outline');
  const meta={...prior.meta,coll:solids,viewColl:solids.map((_,i)=>i),viewWalls,plat,walkSlope:true};
  const why='Retain the mapped 43 m north arm, the bent garden wing and solar roof. Open two doors from the paved forecourt. The double-height hall, stepped seating, tall shelves and stairs follow Korea Tourism Organization photographs. Layout, tread sizes, lighting and ground tie-in are estimates.';
  placeTerminal(id,{...prior,why,meta},kkotsimPad());
}
