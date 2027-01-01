// Bake the game-space approaches to the UECO steps and Iksan museum bridge.
// node scripts/regional-landmarks/grade-cultural-entries.mjs [--write]
// All heights are relative to nearby terrain samples. The first UECO row
// fits the fallback relief. When the detailed tile returns the next row
// restores its local profile, including the slope up from the road.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const file='public/data/korea-atlas.json';
const raw=readFileSync(file,'utf8'), atlas=JSON.parse(raw);
const rows=atlas.cfg.pads, before=JSON.stringify(rows);
assert.equal(raw.split(before).length,2);

const patches=[];
function add(tx,tz,x,z,nodes,needsDem=0) {
  const index=(x,z)=>{
    const i=x/10-tx*100+2, j=z/10-tz*100+2;
    assert.ok(Number.isInteger(i) && Number.isInteger(j) && i>=0 && j>=0 && i<105 && j<105);
    return i+j*105;
  };
  const q=index(x,z);
  patches.push([tx,tz,q,nodes.map(([a,b,h])=>[index(a,b)-q,h]),needsDem]);
}

// Two anchor samples just east of the stair, outside the walk and the
// edited cells. [local x, z in m, fallback rise, detailed rise in dm].
const forecourt=[
  [50,50,-23,-64], [60,50,-38,-42], [70,50,-30,-20],
  [50,60,-20,-41], [60,60,-35,-26], [70,60,-13,-12], [80,60,-1,0],
  [80,70,-2,-1], [90,70,-2,-1], [100,70,-3,-7],
  [90,80,-3,-2], [100,80,-3,-8], [110,80,-3,-15],
  [80,90,-3,-5], [90,90,-3,-6], [100,90,-3,-11], [110,90,-3,-19], [120,90,-3,-30], [130,90,-3,-37], [140,90,-3,-36],
  [90,100,-3,-13], [100,100,-3,-19], [110,100,-3,-26], [120,100,-3,-36], [130,100,-3,-40], [140,100,-3,-39],
  [100,110,-3,-26], [110,110,-3,-32], [120,110,-3,-40], [130,110,-3,-42], [140,110,-3,-43],
  [120,120,-3,-42], [130,120,-3,-46]
];
add(190,223,190090,223060,forecourt.map(([x,z,h])=>[190000+x,223000+z,h]));
add(190,223,190090,223050,forecourt.map(([x,z,,h])=>[190000+x,223000+z,h]),1);

// Under the two red arches, hold the court below the spring of the arch.
// Keep the shoulder sloping into the unedited ground. Repeat every sample
// shared by both terrain tiles, including the outer interpolation margin.
for (const tx of [10,11]) {
  add(tx,174,11020,174790,[
    [10980,174800,-20],[10980,174810,-7],[10990,174790,-19],
    [10990,174800,-7],[11000,174790,-9]
  ]);
  add(tx,174,11000,174780,[
    [10980,174790,-14],[10990,174780,-11],...(tx===10?[[10970,174800,-14]]:[])
  ]);
}

const existing=[];
for(const [x,z,q,cells] of patches) {
  const edited=new Set(cells.map(([delta])=>q+delta));
  for(const [i,row] of rows.entries()) {
    if(row[0]!==x || row[1]!==z)continue;
    if(row[2]===q) {
      assert.ok(row[3].length && row.length===5 && row[3].every(([d])=>edited.has(q+d)),
        'Another site uses this anchor '+[x,z,q]);
      existing.push(i);
    } else if (!patches.some(r=>r[0]===x&&r[1]===z&&r[2]===row[2])) {
      assert.ok(!edited.has(row[2]) && !row[3].some(([d])=>edited.has(row[2]+d)),
        'Overlapping ground at '+[x,z,row[2]]);
    }
  }
}
assert.ok(existing.length===0 || existing.length===patches.length);
if(existing.length) {
  for(const [i,k] of existing.entries()) {
    assert.ok(!i || k>existing[i-1],'Pad order matters');
    rows[k]=patches[i];
  }
} else rows.push(...patches);
const after=JSON.stringify(rows);
if(process.argv.includes('--write') && before!==after) {
  const next=raw.replace(before,()=>after);
  assert.deepEqual(JSON.parse(next),atlas);
  writeFileSync(file,next);
} else assert.equal(before===after,true,'Rebuild the entrance pads with --write');
console.log('Grade at UECO and Iksan',forecourt.length,8,'nodes');
