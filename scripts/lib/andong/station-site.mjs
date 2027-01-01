// The two run-through tracks and two platform loops are already in the
// railway tile. Keep their ground and rails separate from the entrance slab.
import {readFileSync,writeFileSync} from 'node:fs';
import {boxPts} from './hanok.mjs';

export const SPEC={x:1.8,ry:.0455};
export const ID='station-city-andong';
export const hall={
  floor:-3.78, back:-16, front:17.6, north:-34, south:17.6, curb:22.4,
  feet:[[-12.57,21.25,-2.8],[12.8,22.56,-3.94]],
  doors:[-16,5], posts:[-23,-9,-2,12], piers:[-13.2,0,13.2],
};
export const ROOF={z0:-66,m0:-4,m1:47,z1:100};

export function stationPads(){
  // Anchor at the original kerb. Ease out to the higher ground on the
  // far side of the underpass. Keep both road edges and the outer seam.
  const q=(110050-109980)/10*105+(149760-148980)/10;
  const cells=[];
  for(let z=-4;z<=5;z++){
    cells.push([105*z-1,0],[105*z-2,0]);
    if(z>=2)for(let i=1;i<=4;i++)cells.push([105*z-2-i,5*i]);
  }
  return [[149,110,q,cells]];
}

export function access(){
  const {back,front,north,south,curb,doors,posts,piers,floor}=hall;
  const coll=[];
  function wall(x1,x2,z1,z2,h,low){
    const slab={pts:boxPts(SPEC,x1,x2,z1,z2),h};
    if(low!==undefined)slab.low=low;
    coll.push(slab);
  }
  wall(back,front,north,south,5.5);
  for(const z of doors){
    wall(front,19.06,z-3.18,z+3.18,-.25);
    wall(front,19.41,z-3.4,z+3.4,-.08,-.355);
  }
  for(const z of posts)wall(21.2,21.6,z-.2,z+.2,.19);
  wall(front,22.65,-25,15,.56,.16);
  for(const x of piers)wall(x-1.13,x+1.13,40.5,42.7,2.58);
  // Match the footings of the two rendered railway supports.
  for(const [x,z] of hall.feet)wall(x-1.49,x+1.49,z-1.29,z+1.29,2.61);
  wall(-17.8,18.75,-34.4,45.6,5.64,2.52);
  // The roof floats above the platforms supplied by railways.js.
  wall(-17.4,17.4,ROOF.m0,ROOF.m1,14.72,13.14);
  return {
    coll,viewColl:coll.map((_,i)=>i),groundOffset:[32.2388434,-3.12458,-3.94],
    yOff:0,walkSlope:true,plat:[{pts:boxPts(SPEC,front,curb,-25,17.4),slope:[floor,0,0]}],
  };
}

export function registerStation(){
  const path=name=>new URL('../../../public/data/'+name+'.json',import.meta.url);
  const catalog=path('landmarks-meta'),atlas=path('korea-atlas');
  const text=readFileSync(catalog,'utf8'),ground=readFileSync(atlas,'utf8');
  const rows=JSON.parse(text).meta.filter(m=>m.id===ID);
  if(rows.length!==1||rows[0].ry!==0||rows[0].glb!=='models/heroes/'+ID+'.glb')
    throw Error('Unexpected Andong Station placement');
  const pads=JSON.parse(ground).cfg.pads, add=stationPads();
  const nearby=pads.filter(([x,z])=>x===149&&z===110);
  if(nearby.length&&JSON.stringify(nearby)!==JSON.stringify(add))
    throw Error('Check neighbouring terrace first');
  const token=JSON.stringify(rows[0]);
  if(text.split(token).length!==2)throw Error('Unexpected landmark row');
  const updated=text.replace(token,JSON.stringify({...rows[0],...access()}));
  if(updated!==text)writeFileSync(catalog,updated);
  if(!nearby.length){
    const key='"pads":[';
    if(ground.split(key).length!==2)throw Error('Unexpected terrace list');
    writeFileSync(atlas,ground.replace(key,key+JSON.stringify(add).slice(1,-1)+(pads.length?',':'')));
  }
}
