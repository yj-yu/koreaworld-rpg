import { readFileSync } from 'node:fs';
import { HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';
import { exportTerminal, placeTerminal } from './honam-terminal.mjs';
import { yeosuFinish } from './yeosu-finishes.mjs';

const round = x => +x.toFixed(3);
const outline = shape => ({...shape,pts:shape.pts.map(p=>p.map(round))});

export function writeYeosu(model,id,plan) {
  const script = new URL('../blender/gen_hero_terminal_yeosu.py',import.meta.url);
  return exportTerminal(model,id,plan,{script,finish:yeosuFinish(model),register:place});
}

// Interior grid only. Origin of this 105 by 105 halo tile is 64980,
// 310980. Use the cell under the west hall (65200,311580), never a fixed
// elevation. The porch and both roads keep their original terrain samples.
export function yeosuPad() {
  const cells = [];
  // Coordinates here are 10 m intervals from 65210,311590.
  const set = (x,z,h) => cells.push([(z+1)*105+x+1,h]);
  for (const [i,j] of [[-3,-1],[-2,-1],[0,-1],[-1,0],[0,0]]) set(i,j,0);
  for (const [row,first,last] of [[-5,0,2],[-4,0,2],[-3,0,1],[-2,1,4],[-1,1,4],[0,1,4],[1,3,4]]) {
    for (let i=first;i<=last;i++) set(i,row,18);
  }
  return [65,311,60*105+22,cells];
}

function place(id,plan,{solids,plat}) {
  const prior=HONAM_OVERRIDES[id], {ry,yOff}=prior.meta;
  if (ry!==-.436 || yOff!==-plan.ground || prior.meta.r!==64) throw Error('Unknown Yeosu frame');
  const [L,A,B,C,R,Z]=plan.bounds;
  const [H,W,E]=plan.levels;
  const coll=[
    [L,A,-Z,Z,W+.65], [A,B,-Z,Z,H+.76], [B,C,-Z,Z,E+.59], [C,R,-Z,Z,plan.floor+3.9],
    [-11.8,-4.7,-1.8,6.04,H+3.26], [-1.5,C,-13.28,-Z,plan.floor+3.75,null,plan.floor+3.2],
    ...plan.coaches.map(([x,z])=>[x-1.25,x+1.25,z-5.6,z+5.6,plan.apron+3.55]),
    ...Array.from({length:8},(_,i)=>[-.2+5.2*i,5.2*i,-12.7,-12.5,plan.floor+3.45]),
    ...Array.from({length:8},(_,i)=>[1+4.8*i,2.9+4.8*i,-10.4,-9.95,plan.floor+.46]),
    ...solids,
  ].map(a=>a.map(v=>v===null?v:round(v)));
  const c=Math.cos(ry), s=Math.sin(ry);
  // Platforms use world offsets, while boxes above retain model axes.
  // For the steps the origin is on the upper landing, so floor() gives
  // the next lower riser as soon as the foot leaves the landing.
  const turn=([x,z])=>[c*x+s*z,c*z-s*x];
  const surfaces=plat.map(({pts,x,base,gradient,rise})=>{
    const [u,v]=turn([x,0]);
    const slope=[base,-s*gradient,-v,c*gradient,-u];
    if (rise) slope.push(rise);
    return outline({pts:pts.map(turn),slope:slope.map(v=>+v.toFixed(9))});
  });
  const meta={...prior.meta,coll,plat:surfaces,walkSlope:true,viewColl:coll.map((_,i)=>i)};
  // Keep the existing centre radius. Two 15 m circles on the end wings
  // and two 10 m circles among the coaches are wholly on this side of
  // Jwasuyeong-ro. A single 51 m circle would clear the opposite pavement.
  const {origin:{kx,kz}}=JSON.parse(readFileSync('public/chunks/manifest.json'));
  const clearings=[[36,0,15],[-36,0,15],[-6,-41,10],[28,-19,10]].map(([x,z,r])=>{
    const [u,v]=turn([x,z]);
    return [+(prior.hero.lat-v/kz).toFixed(9),+(prior.hero.lon+u/kx).toFixed(9),r];
  });
  const patch={...prior,meta,treeClear:30,clearings};
  placeTerminal(id,patch,yeosuPad());
}
