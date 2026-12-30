import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {terracePads} from '../src/korea-stream.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=1704,z=33245,ry=-.343603,deck=.682;
const tiles=createKoreaTiles('.');
tiles.around(x,z);
const roads=tiles.segsNear(x,z,203);
assert.ok(roads.length>0);
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const bench=26*105+71,verge=new Set();
const entry=27*105+72,forecourt=new Set(),other=new Set();
for(const [tx,tz,p,cells]of pads){
  if(tx!==1||tz!==33)continue;
  if(p===bench){
    for(const [offset]of cells)verge.add(p+offset);
    continue;
  }
  for(const [offset]of [[0],...cells])(p===entry?forecourt:other).add(p+offset);
}
assert.equal(forecourt.size,177);
for(const k of forecourt){
  assert.ok(!other.has(k));
  const a=1000+(k%105-2)*10,d=33000+(Math.floor(k/105)-2)*10;
  for(const [u,v,s,t,w]of roads)
    assert.ok(tiles.segP(a,d,u,v,s,t)[0]>w+Math.SQRT2*10,'terrain vertex influences road');
}
// The separate cut at the roadside is closer to the kerb. It can
// lower the outer shoulder draped over it, but none of the affected
// triangles reaches the centre line, even on a diagonal.
const bank=[[78,25,1],[79,27,2.1],[79,28,3.5]];
assert.ok(forecourt.has(bench));
assert.deepEqual(verge,new Set(bank.map(([i,j])=>j*105+i)),'clipped corner');
for(const k of verge){
  assert.ok(!forecourt.has(k)&&!other.has(k));
  const a=1000+(k%105-2)*10,d=33000+(Math.floor(k/105)-2)*10;
  for(const [u,v,s,t,w]of roads){
    const gap=tiles.segP(a,d,u,v,s,t)[0];
    assert.ok(gap>w+9&&gap>Math.SQRT2*10+2,'verge reaches centre line');
  }
}
// Repeat the cut on the steep bank, low ground and missing DEM.
// The datum must come from the level apron on both passes.
for(const [rise,offline]of [[7,false],[.1,false],[7,true]]){
  const ground=new Float64Array(105*105).fill(35+rise);
  const cover=new Uint8Array(ground.length),mask=new Uint8Array(ground.length);
  ground[entry]=35;
  mask.fill(offline?1:0);
  for(let pass=0;pass<2;pass++){
    terracePads(1,33,ground,cover,mask,pads);
    for(const [i,j,h]of bank){
      const expected=35+(offline?rise:Math.min(rise,h));
      assert.ok(Math.abs(ground[105*j+i]-expected)<.001,'verge elevation at '+[i,j]);
    }
    assert.equal(ground[28*105+80],35+rise,'adjacent bank');
  }
}
for(const [base,offline]of [[35,false],[35.3,false],[40.2,true]]){
  const ground=new Float64Array(105*105).fill(base);
  const mask=new Uint8Array(ground.length).fill(offline?1:0);
  terracePads(1,33,ground,new Uint8Array(ground.length),mask,pads);
  assert.equal(ground[entry],base);
  for(const [i,j,dy]of [[71,27,.2],[72,28,.2],[74,33,0],[79,27,0]])
    assert.ok(Math.abs(ground[105*j+i]-base-dy)<.001);
}
await checkCivic({
  id:'suwon-messe',x,z,ry,h:18.268,dem:35,fallback:40.2,hidden:[4],
  entry:toLocal(-4,5,ry),clearance:13,pathClearance:11,meshClearance:11,
  excludeYards:true,clearWalk:[
    [-18.045,49.411,'제1전시장 입구'],[18.045,49.411,'제2전시장 입구'],
    [-62.051,43.672,'주차장 쪽 출입구'],[61.812,43.672,'수원역 쪽 출입구'],
  ],
  check({wall,roof,walk,sight,dayBelow,nightBelow,nightAt}){
    // Look down through the visible mesh. The door mats stop
    // before the warning tiles. The latter join each pair of doors
    // without continuing through the glass or over the ramp.
    if(dayBelow){
      const at=(read,u,v)=>read(u,v,deck+.033,.012,deck+.463);
      function tactile(u,v){
        const [r,g,b]=at(dayBelow,u,v);
        assert.ok(r>g+36&&g>b+81,'warning and guidance tiles at '+[u,v]);
        const [x,y,z]=at(nightBelow,u,v);
        assert.ok(x>y&&y>z&&y>=20,'visible after dark at '+[u,v]);
      }
      for(const u of [-18.045,18.045]){
        for(const p of [u-2.377,u+2.377]){
          assert.ok(Math.max(...at(dayBelow,p,49.351))<97);
          tactile(p,49.846);
          tactile(p,50.362);
        }
        for(const p of [u-1.11,u,u+1.11])tactile(p,50.852);
        tactile(u,51.529);
      }
      for(const u of [-62.683,62.468])tactile(u,43.691);
      const [r,g,b]=nightAt(64.271,18.565,11.081,61.392,18.565,.12);
      assert.ok(r>g+31&&g>b+17&&g>37,'station screen catches warm light');
    }
    // Benches and planting beds belong to the solid geometry.
    // The changing grade at the end doors leaves a way around both.
    wall(-.092,47.715,deck+.354,true);
    wall(67.208,48.284,deck+1.643,true);
    walk([[-6.136,48.733,deck],[5.988,48.733,deck]]);
    walk([[65.021,43.672,deck],[65.021,51.337,deck],[57.871,51.337,deck]]);
    // The large old rectangle extended across the bevel beside
    // the station. The chamfer follows the wall on the plan.
    wall(53,-33,4.831,false);
    wall(43,-24,4.831,true);
    wall(0,31,2.469,true);
    wall(0,48,2.469,false);
    for(const u of [-18.045,18.045]){
      for(const offset of [-2.377,2.377]){
        const p=u+offset;
        walk([[p,49.052,deck],[p,52.271,deck]]);
        wall(p,48.411,deck+1.458,true);
        wall(p,49.149,deck+1.458,false);
        for(const d of [-1.61175,-.53725,.53725,1.61175])
          sight?.(p+d,52.113,deck+1.589,p+d,48.627);
      }
    }
    for(const [u,side]of [[-61.126,-1],[60.946,1]]){
      for(const p of [-1.401,-.467,.467,1.401]){
        const v=43.672+p;
        walk([[u+side*.888,v,deck],[u+side*5.118,v,deck]]);
        sight?.(u+side*4.769,v,deck+1.641,u+side*.278,v);
      }
    }
    for(const u of [-28.743,4.417]){
      wall(u,-44.19,2.684,false);
      wall(u,-43.073,2.684,true);
      sight?.(u,-53.678,2.375,u,-43.531);
    }
    roof?.(-57.594,-25.695,18.268,.039);
    // The rim of the raised roof light and the clear roof beside it.
    roof?.(28.431,-2.216,17.367,.017);
    roof?.(30.531,-2.216,17.05,.017);
  }
});
