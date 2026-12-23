// Every street exit gets its door on the side of the fare hall it stands on.
// A passage must not run through the hall, loop back and enter from behind.
import assert from 'node:assert/strict';
import { fareHalls, lifts } from '../scripts/lib/metro-halls.mjs';
import { hallFits } from '../public/metro/metro-hall-fits.js';

const {abs,PI}=Math;
const used=new Set(), wrong=[];
const loops=walk=>walk.hit>1 || walk.turn>1.2*PI;
let count=0, worst=0, early=0, sadang;
for(const hall of fareHalls()) {
  const {s,line}=hall, room=hall.plan(), {half}=room;
  if(hallFits[s.id+'/'+line]) used.add(s.id+'/'+line);
  const doors=room.mouths.map(m=>[m.side,m.x,m.z]);
  doors.forEach(([side,x,z],i)=>{
    assert.ok([-1,0,1,2].includes(side) && abs(x)<=half,s.name);
    if(side===2) assert.ok(abs(x)>6.5,s.name+' door inside the fare bank');
    for(const [k,u,v] of doors.slice(i+1)) if(k===side) assert.ok(abs(u-x)+abs(v-z)>3.6,s.name+' doors overlap');
  });
  room.walks.forEach((walk,i)=>{
    const {number}=room.mouths[i].exit;
    count++;
    worst=Math.max(worst,walk.turn);
    if(loops(walk)) wrong.push([s.name,line,number,walk.hit,Math.round(walk.turn*180/PI)].join(' '));
    if(s.id==='sadang' && number==='8') sadang={side:room.mouths[i].side,...walk};
  });
  // Exits or tracks a little off their height, as while the terrain loads.
  for(let i=1;i<lifts.length;i++) early+=hall.plan(undefined,i).walks.filter(loops).length;
}
console.log('exits',count,'fitted halls',used.size,'widest turn',Math.round(worst*180/PI),'early',early,'Sadang 8',sadang);
assert.ok(count>3500);
assert.deepEqual(wrong,[],'run node scripts/bake-metro-halls.mjs');
assert.ok(early<6,'loops when heights move a little '+early);
assert.equal(used.size,Object.keys(hallFits).length,'unused fit, run node scripts/bake-metro-halls.mjs');
assert.equal(sadang.side,2);
assert.ok(sadang.length<75 && sadang.turn<PI/2);
console.log('PASS exit doors face their exits');
