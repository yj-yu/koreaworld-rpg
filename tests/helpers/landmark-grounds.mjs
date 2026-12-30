import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TILE,decodeTile,tileName,tileOf} from '../../public/grounds/format.js';
import {decodeThing} from '../../public/grounds/points/format.js';
import {createElsewhere} from '../../scripts/lib/grounds/barriers/elsewhere.mjs';

// Check the exclusion and the shipped tile independently. Changing the
// outline alone cannot move something already baked at street level.
export function checkGroundPoints({keep,replace}){
  const reserved=createElsewhere(),tiles=new Map();
  function check([kind,x,z],present){
    const tx=tileOf(x),tz=tileOf(z),name=tileName('points',tx,tz);
    const where=kind+' at '+x+','+z;
    assert.equal(reserved(x,z),present?null:'landmark','landmark clearance for '+where);
    if(!tiles.has(name)){
      const rows=decodeTile(readFileSync('public/data/grounds/'+name));
      tiles.set(name,rows.map(r=>decodeThing(r,tx*TILE+r[0]/10,tz*TILE+r[1]/10)));
    }
    const found=tiles.get(name).filter(p=>p.kind===kind&&Math.hypot(p.x-x,p.z-z)<.2);
    assert.equal(found.length,present?1:0,'ground tile for '+where);
  }
  for(const p of keep)check(p,true);
  for(const p of replace)check(p,false);
}
