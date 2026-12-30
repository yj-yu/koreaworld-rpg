// Two terrain sources put the same pivot 12 m apart vertically.
// A relative pad under the actual forecourt leaves the stored fallback
// elevation, the road network, the surrounding town and the lake alone.
import { readFileSync, writeFileSync } from 'node:fs';
import { exportTerminal, placeTerminal } from './honam-terminal.mjs';
import { jeonbukFinish } from './jeonbuk-finishes.mjs';
import { HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

export function namakPad() {
  // Grid node (-45450,305160). The centre falls 0.303 m above this
  // sample on both terrain sources. The stair ends at z=43.1, almost
  // exactly on the row z=43.12. Heights in this file are decimetres.
  const cells=[[-106,13],[-105,8],[-1,5]];
  for (let i=-9;i<=13;i++) {
    if (i>=3 && i<=8) cells.push([i,-16]);
    for (let j=1;j<=4;j++) {
      let rise=-22;
      if (j===3) rise=i>=10 ? -20 : -23;
      if (j===4) rise=i<=-6 ? -27 : i<2 ? -29 : i===2 ? -31 : i===3 ? -36 : i<=9 ? -42 : -18;
      cells.push([j*105+i,rise]);
    }
  }
  return [-46,305,18*105+57,cells];
}

function register(id,plan,{solids,platforms}) {
  const prev=HONAM_OVERRIDES[id], old=prev.meta.coll;
  const rear=old[0][0]===-93.3 ? 11 : 3;
  if (prev.meta.ry!==0 || !old[rear].pts || old[rear+15][0]!==-79.8)
    throw new Error('Unknown Jeonnam footprint');
  // Reuse the rear wings, the basins, the west arcade and the chamber.
  // Interior passage through the office is not represented.
  const coll=[...old.slice(0,3),...old.slice(rear,rear+16),...solids];
  coll[0]=[-93.7,-54.9,-46.1,-5.8,105];
  coll[1]=[-87,38,-22.6,19.43,22.1];
  coll[2]=[38,83.3,-22.6,10.48,22.1];
  const meta={...prev.meta,coll,plat:platforms,walkSlope:true,viewColl:coll.map((_,i)=>i)};
  // The old exclusion already removed both mapped buildings. Keep that
  // baseline for procedural parking, clipping only the footprint and the
  // three approaches. An extra circle would rotate unrelated parking rows.
  const outline=prev.hero.exclusionOutline;
  if (outline[13][0]!==147 || outline[13][1]!==4) throw Error('Unknown Namak boundary');
  const hero={...prev.hero,excludeYards:true,yardFootprints:[],
    exclusionOutline:[...outline.slice(0,14),[130,23],[130,38],[81,38],[81,53.2],
      [40,53.2],[40,38],[-70,38],[-70,44],[-80,44],[-80,38],[-86,38],[-86,20],[-114,20]]};
  const why='The mapped 10,221 and 3,162 square metre outlines place the 105 m tower on the north-west wing, x -93 to -55 and z -46 to -6 after allowing for aerial lean. The 2017 photograph shows its projecting crown, oval window, lime drum and tall open colonnade. A relative grade under the forecourt seats the three approaches on detailed and fallback ground. Door and step dimensions are estimates.';
  const path='public/data/world-static.json';
  const data=readFileSync(path,'utf8');
  const row=JSON.parse(data).heroLandmarks.find(h=>h.id===id);
  const before=JSON.stringify(row), after=JSON.stringify({...row,...hero});
  if (!row || data.split(before).length!==2) throw Error('Unknown Namak registration');
  placeTerminal(id,{...prev,why,meta,hero},namakPad());
  if (before!==after) writeFileSync(path,data.replace(before,()=>after));
}

export function buildNamak(L,id,plan) {
  // Share the existing provincial office finish maps and the build-time
  // Honam exporter. Both LODs use one opaque, lit primitive.
  const bake=jeonbukFinish(L);
  return exportTerminal(L,id,plan,{
    script:new URL('../blender/gen_hero_civic_jeonnam_office.py',import.meta.url),
    register,
    finish(doc) {
      bake(doc);
      doc.getRoot().listTextures()[2].setName('Namak surfaces');
    },
  });
}
