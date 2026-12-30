import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkCivic} from './helpers/civic-landmark.mjs';
import {toLocal,toWorld} from '../scripts/lib/modern-kit.mjs';

const C=19.61,ry=-.147;
const main=[[62.02,4.12-(62.02-44.8)*5.73/17.26],[44.8,4.12],[38.4,4.12],
  [31.58,7.64],[28.4,7.64],[22.46,10.52]];
for(let j=0;j<9;j++)main.push([13.8-15*j,10.52+2.56*j],[8.04-15*j,13.08+2.56*j]);
main.push([-117.71,33.56]);
const data=k=>JSON.parse(fs.readFileSync('public/'+k+'.json','utf8'));
const {origin}=data('chunks/manifest');
const circles=data('data/landmark-tree-clear').circles.filter(c=>c[3]?.includes('여수 예울마루'));
assert.equal(circles.length,5);
assert.equal(new Set(circles.map(c=>c[3])).size,5);
assert.ok(circles.every(([,,r])=>r>37&&r<39),'protect the valley, leave the wooded slopes');
for(const [v] of main)for(const u of [C-8,C,C+8]){
  const [a,d]=toWorld(u,v,ry);
  assert.ok(circles.some(([la,lo,r])=>Math.hypot((lo-origin.lon)*origin.kx-60630-a,
    (origin.lat-la)*origin.kz-312455-d)<r-3),'trees near the steps');
}
const rows=data('data/korea-atlas').cfg.pads.filter(([x,z,k])=>x===60&&z===312&&(k===5736||k===5212));
assert.deepEqual(rows.map(r=>[r[2],!!r[4]]),[[5736,false],[5212,true]]);
for(const [,,anchor,points]of rows){
  const cells=new Set(points.map(([offset])=>offset+anchor));
  assert.equal(cells.size,points.length);
  assert.ok(cells.size>350&&cells.size<420&&!cells.has(anchor));
}
for(const [,,anchor,points]of rows)for(const [offset,rise]of points){
  const k=anchor+offset;
  const [u,v]=toLocal((k%105-2)*10-630,(Math.floor(k/105)-2)*10-455,ry);
  assert.ok(Math.abs(u-C)<95&&v<46.78&&v> -204&&Number.isInteger(rise),'earthworks remain uphill');
}
await checkCivic({
  id:'yeosu-yeulmaru',x:60630,z:312455,ry,h:40.15,dem:9.9,
  excludeYards:true,entry:toLocal(10,65,ry),fallback:3.3,hidden:[15],clearance:20.68,pathClearance:2.5,meshClearance:2.5,
  clearWalk:[[C-6.31,61.8],[C+6.21,61.8],[C,13.8],[C-20.17,36.25],[C+20.17,36.25]],
  check({wall,roof,walk}){
    for(const delta of [-6.31,-3.49,0,3.47,6.21]){
      const u=C+delta;
      walk(main.map(([v,y])=>[u,v,y]));
      wall(u,-118.49,34.94,true);
    }
    // On each side pass the end of the guard, go up the entrance
    // grade, and return across the fountain apron.
    for(const s of [-1,1]){
      // Below the rail, the sloping cap meets the curb, then the
      // curb descends to the fountain. Test both ends of the coping.
      roof?.(C+s*8.76,35.78,5.742,.02,6.2);
      roof?.(C+s*8.76,36.54,5.52,.02,6.2);
      roof?.(C+s*8.76,39.68,4.755,.02,5.31);
      for(const d of [9.12,29.74])roof?.(C+s*d,35.43,10.326,.02,11.71);
      // The grass meets the entire width of the plaza. Cross both
      // facets of each bank, including the change in cross fall.
      for(const v of [45.31,49.6,54.11,58.04]){
        const t=(v-44.8)/17.26;
        const verge=u=>4.091-5.73*t-.31*Math.min((u-C)*s-11.16,10.21*t);
        walk([[C+s*11.31,v],[C+s*21.14,v]],verge);
        for(const d of [12.06,19.43]){
          const u=C+s*d;
          roof?.(u,v,verge(u),.045);
        }
      }
      wall(C+s*16.43,43.13,4.51,true);
      wall(C+s*20.24,43.13,8.93,true);
      wall(C+s*16.43,44.17,4.51,false);
      for(const d of [16.47,18.34,20.17]){
        const u=C+d*s;
        walk([[C,41.75,4.12],[u,41.75,4.12],[u,41.08,4.12],[u,37.16,5.31],[u,36.25,5.31]]);
        wall(u,35.47,6.94,true);
      }
      // A column used to stand in front of both intermediate doors.
      for(const [v,y]of [[17.96,10.52],[3.27,13.08],[-25.94,18.2],[-87.54,28.44]]){
        walk([[C,v,y],[C+8.23*s,v,y]]);
        wall(C+9.07*s,v,y+1.68,true);
      }
    }
    roof?.(C+1.18,41.62,4.12,.049);
    roof?.(C-3.49,34.809,6.04,.096,7.64);
    roof?.(C-2.1,19.14,10.52,.053,11.82);
    roof?.(C+1.18,-56,23.32,.059,24.9);
    roof?.(C-2.17,-115.82,33.56,.063,35.44);
    roof?.(C+1.18,31.01,16.98,.09);
    roof?.(C-1.18,-116.1,40.08,.09);
  },
});
