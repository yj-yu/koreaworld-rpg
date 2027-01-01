import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=167463,z=-20574,ry=-1.609,deck=.682;
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const all=atlas.cfg.pads.filter(([i,j])=>i===167&&j===-21);
const datum=45*105+57;
const here=all.filter(([,,q])=>q===datum||q===datum-105);
assert.equal(here.length,2);
const core=here.find(([,,q])=>q===datum),rim=here.find(([,,q])=>q===datum-105);
assert.ok(core[3].length>150&&rim[3].length>75);
assert.ok(!core[4]&&rim[4]&&rim[9],'only cut the hillside when the DEM is present');
const taken=new Set();
for(const row of all){
  if(here.includes(row))continue;
  const [,,ref,changes]=row;
  taken.add(ref);
  for(const [offset]of changes)taken.add(ref+offset);
}
const K=createKoreaTiles('.');
K.around(x,z);
const roads=K.segsNear(x,z,276);
assert.ok(roads.length>0);
const origin=45*105+48;
for(const [,,ref,patch]of here){
  for(const [delta]of [[0],...patch]){
    const p=ref+delta;
    assert.ok(!taken.has(p),'shared terrain cell '+p);
    taken.add(p);
    const a=167000+(p%105-2)*10,b=-21000+(Math.floor(p/105)-2)*10;
    for(const [u,v,s,t,w]of roads)
      assert.ok(K.segP(a,b,u,v,s,t)[0]>w+Math.SQRT2*10,'changed road ground');
  }
}
assert.equal(core[3].find(([d])=>datum+d===origin)[1],18);

await checkCivic({
  id:'gangneung-city-hall',x,z,ry,h:77.468,dem:57.1,fallback:33.9,
  entry:toLocal(-3,4,ry),hidden:[14],clearance:75,pathClearance:60,
  meshClearance:60,excludeYards:true,
  clearWalk:[[5.029,-29.518,'중앙 차양'],[-60.924,-24.759,'북관 앞'],
    [85.616,-3.579,'보조 출입구'],[93.78,19.247,'남쪽 보행로']],
  check({wall,walk,roof,sight,nightAt,nightBelow}){
    if(nightBelow){
      // Follow the paired lights from the main canopy onto the apron.
      // At the side entrance, the two light strips run across the drive.
      const warm=(u,v)=>{
        const [r,g,b]=nightBelow(u,v,deck,.008,deck+.52);
        assert.ok(r>g&&g>b&&b>4,'warm paving at '+[u,v]);
        return r;
      };
      const mid=warm(5.029,-27.64);
      for(const v of [-29.136,-26.144])assert.ok(warm(5.029,v)>mid+8);
      for(const v of [-7.641,.056])warm(83.867,v);
      // Check the first and last letters, looking in from the drive.
      for(const [u,y]of [[6.9098,11.5133],[3.0179,10.8182]]){
        const [r,g,b]=nightAt(u,-36.816,y,u,-24.191);
        assert.ok(b>g&&g>r&&r>=200);
      }
    }
    for(const u of [2.694,4.248,5.804,7.353]){
      walk([[u,-43.857,.031],[u,-36.927,deck],[u,-30.011,deck],[u,-24.426,deck]]);
      wall(u,-23.688,deck+1.524,true);
      wall(u,-24.411,deck+1.524,false);
      sight?.(u,-30.713,deck+1.539,u,-23.806);
    }
    for(const v of [-6.152,-4.604,-3.056,-1.508]){
      walk([[87.511,v,deck],[82.876,v,deck]]);
      wall(82.119,v,deck+1.572,true);
      wall(82.862,v,deck+1.572,false);
      sight?.(87.209,v,deck+1.586,82.286,v);
    }
    // Follow the stone wings, crossing under the projecting canopies.
    const path=pts=>walk(pts.map(([u,v])=>[u,v,deck]));
    path([[-84.532,27.617],[-84.532,-31.436],[86.776,-31.436],[86.776,-4.615]]);
    path([[86.313,-6.022],[86.313,26.293],[-82.188,26.293]]);
    // Take each lane past the planted island. The walker checks the
    // kerb at shin height. Neither it nor the porch trees are shortcuts.
    for(const sign of [-1,1]){
      const u=5.029+sign*16.862;
      walk([[u,-69,-.801],[u,-44.286,-.01],[u,-36.927,deck],[u,-32.4,deck],
        [5.029,-32.4,deck],[5.029,-24.508,deck]]);
      wall(5.029+sign*9.867,-28.081,deck+1.642,true);
      wall(5.029+sign*28.352,-27.763,deck+.5,true);
      wall(5.029+sign*5.941,-49.281,.328,true);
    }
    walk([[-22.61,-69,-.801],[45.711,-69,-.801]]);
    wall(38.07,-58.62,.031,true);
    wall(5.029,-51.477,.26,true);
    wall(5.029,-47.929,.374,false);
    roof?.(5.029,-50.543,.058,.018);
    for(const u of [.651,9.407])wall(u,-24.714,deck+1.631,true);
    wall(5.032,-28.428,5.977,true);
    roof?.(5.032,-28.428,6.166,.026,8.422);
    // The verge drops towards the northeast. Its outer edge must
    // disappear into the hillside below the approach on both sides.
    const verge=[[-96.57,-81.491,-14.773],[-96.57,-36.927,-3.989],
      [-87.631,-36.927,-.225],[-87.631,-81.491,-11.01]];
    for(const [u,v,y] of verge)roof?.(u,v,y,.022);
    walk(verge);
    roof?.(-3,-82.511,-4.884,.024);
    // The glass between floors bows out, but the side window stays
    // straight. Look between the shades from both sides of the axis.
    for(const y of [24.386,43.337,62.156]){
      sight?.(5.029,-23.91,y,5.029,-12.032);
      sight?.(19.809,-23.91,y,19.809,-10.691);
      sight?.(-9.751,-23.91,y,-9.751,-10.691);
    }
    for(const t of [.1875,.4375,.8125]){
      roof?.(-75.911+48.265*t,5.443,13.43+3.618*(1-(2*t-1)**2),.043);
    }
    roof?.(4.625,-8.142,77.453,.044);
  }
});
