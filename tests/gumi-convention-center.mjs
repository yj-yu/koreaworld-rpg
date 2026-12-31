import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {createKoreaTiles} from '../scripts/lib/korea-tiles.mjs';
import {terracePads} from '../src/korea-stream.js';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=129194,z=158087,ry=.01952,deck=.835,stage=7.875;
const tiles=createKoreaTiles('.');
tiles.around(x,z);
const roads=tiles.segsNear(x,z,246);
assert.ok(roads.length>0);
const pads=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
const entrance=15*105+21;
const mine=new Set(),other=new Set();
for(const [tx,tz,q,changes]of pads){
  if(tx!==129||tz!==158)continue;
  const part=q===entrance||q===entrance+1?mine:other;
  for(const [offset]of [[0],...changes])part.add(q+offset);
}
assert.ok(mine.size>185);
for(const i of mine){
  assert.ok(!other.has(i),'ground shared with a neighbouring site');
  const a=129000+(i%105-2)*10,b=158000+(Math.floor(i/105)-2)*10;
  for(const [u,v,s,t,w]of roads)
    assert.ok(tiles.segP(a,b,u,v,s,t)[0]>w+Math.SQRT2*10,'ground below the road');
}
for(const [base,offline]of [[46.6,false],[47.3,false],[68.2,true]]){
  const ground=new Float64Array(105*105).fill(base);
  const mask=new Uint8Array(ground.length).fill(offline?1:0);
  terracePads(129,158,ground,new Uint8Array(ground.length),mask,pads);
  assert.equal(ground[entrance],base);
  for(const i of [16,17,26,27]){
    assert.ok(Math.abs(ground[11*105+i]-base-7.1)<.0001);
    assert.ok(Math.abs(ground[15*105+i]-base)<=.11);
  }
}

await checkCivic({
  id:'gumi-convention-center',x,z,ry,h:25.391,dem:46.6,fallback:68.2,
  entry:toLocal(-4,43,ry),hidden:[8],clearance:24,pathClearance:18,
  meshClearance:15,excludeYards:true,
  clearWalk:[[-9.929,39.21,'정문'],[-49.392,7.914,'서문'],[49.624,7.914,'동문']],
  check({wall,walk,roof,sight,dayBelow,nightBelow,nightAt}){
    // Check the visible surface under the canopy, including both
    // turns, the dark door mats and the break at the drainage grate.
    if(dayBelow){
      const floor=(at,u,v)=>at(u,v,deck,.011,deck+.533);
      for(const u of [-13.112,-6.746]){
        for(const v of [38.847,39.72,40.314]){
          const [r,g,b]=floor(dayBelow,u,v);
          assert.ok(r>g+39&&g>b+87,'tactile paving at '+[u,v]);
        }
        const [r,g,b]=floor(nightBelow,u,39.78);
        assert.ok(r>g&&g>b&&g>20,'canopy light on the approach');
        assert.ok(Math.max(...floor(dayBelow,u,37.921))<88);
      }
      for(const u of [-11.423,-9.929,-8.463]){
        const [r,g,b]=floor(dayBelow,u,40.314);
        assert.ok(r>g+38&&g>b+85,'branch to the sliding doors');
      }
      const [r,g,b]=floor(dayBelow,-9.929,41.686);
      assert.ok(r>g+37&&g>b+78,'run from the kerb');
      assert.ok(Math.max(...floor(dayBelow,-9.929,42.522))<162);
    }
    // Cross between the groups of masts, with a clear approach
    // to the exhibition doors. Check one steel foot in each group.
    for(const [u,v,y]of [[5.916,40.922,10.162],[20.236,42.248,10.911],[35.868,41.218,10.162]]){
      wall(u,v,deck+.87,true);
      wall(u+.827,v,deck+.87,false);
      roof?.(u+.011,v,y,.038);
    }
    for(const u of [3.284,15.779,27.728,41.764]){
      walk([[u,42.735,deck],[u,39.54,deck]]);
    }
    // Enter the terrace from the west landing, turn south, then
    // walk right along the face of the second-floor meeting rooms.
    const patio=7.778;
    for(const u of [-50.311,-47.223,-44.395]){
      walk([[-43.634,7.914,stage],[u,7.914,stage],[u,13.165,stage],
        [u,24.729,patio],[u,41.314,patio],[-26.847,41.314,patio]]);
      if(roof)roof(u,19.577,7.835,.031);
    }
    wall(-51.728,26.663,patio+.492,true);
    wall(-25.317,48.431,patio+.764,true);
    wall(-24.514,40,patio+.838,true);
    for(const v of [44.371,44.553,46.151]){
      walk([[-47.223,v,patio],[-25.407,v,patio]]);
    }
    wall(-37.977,45.351,patio+.32,true);
    wall(-40.89,43.32,patio+1.14,true);
    if(roof)roof(-40.885,44.39,patio+3.155,.016);
    // The roof garden has its own floor and a rail around both
    // open sides. Do not let the rail block the lower entrance.
    const terrace=13.859;
    for(const z of [14.366,33.714]){
      wall(25.558,z,terrace+1.6,true);
      wall(26.313,z,terrace+1.6,false);
      sight?.(28.443,z+.398,terrace+1.538,25.66,z+.398);
      walk([[26.313,z,terrace],[41.741,z,terrace]]);
    }
    wall(43.612,8.011,terrace+1.016,true);
    wall(44.568,8.011,stage+1.311,false);
    wall(35.138,36.248,terrace+.663,true);
    walk([[28.36,14.366,terrace],[28.36,33.714,terrace]]);
    walk([[26.313,14.366,terrace],[35.433,14.366,terrace],
      [35.433,33.714,terrace],[26.313,33.714,terrace]]);
    for(const z of [11.186,19.082,26.193])walk([[28.826,z,terrace],[35.621,z,terrace]]);
    wall(31.188,23.921,terrace+.41,true);
    wall(32.525,22.637,terrace+.372,true);
    wall(33.563,23.921,terrace+.412,false);
    if(roof)roof(28.36,19.023,terrace+.009,.011);
    sight?.(31.483,8.803,terrace+4.289,31.483,4.43);
    sight?.(35.435,8.861,20.583,35.435,4.474);
    // The roof has two falls, with vents on either side of the ridge.
    if(roof){
      const x=-42.566+85.998*4/56,r=-16.5445;
      roof(x,r,22.264,.012);
      roof(-7.133,10.731,25.062,.015);
      roof(-31.798,10.421,24.575,.013);
      roof(16.201,13.443,23.287,.015);
      roof(16.201,17.418,22.79,.015);
      for(const z of [r-10.339,r+10.339]){
        roof(x+.647,z,22.393,.012);
        roof(x+1.831,z,21.906,.015);
        wall(x,z,22.173,true);
      }
    }
    wall(-9.929,36.371,2.836,true);
    wall(-9.929,37.766,2.836,false);
    wall(-43.571,7.914,stage+1.5,false);
    wall(43.121,7.914,stage+1.5,true);
    for(const u of [-13.112,-6.746]){
      walk([[u,49.397,.317],[u,46.418,.517],[u,42.783,deck],[u,37.621,deck]]);
      sight?.(u+.546,40.276,deck+1.6,u+.546,37.157);
    }
    // The service lane continues behind the hall. Both door
    // landings lead to the raised lot without a step off the edge.
    wall(41.39,-37.153,8.766,true);
    wall(41.39,-38.169,8.766,false);
    const apron=7.374-(-37.412+40.775)*.158/6.725;
    walk([[-43.634,7.914,stage],[-47.457,7.914,stage],[-47.457,3.714,stage],
      [-47.457,-.267,7.374],[-47.457,-37.412,7.374],[-47.457,-40.775,apron],
      [54.013,-40.775,apron],[54.013,-37.412,7.374],[54.013,-.267,7.374],
      [54.013,3.714,stage],[54.013,7.914,stage],[44.524,7.914,stage]]);
    // The central freight doors sit under a high canopy. The
    // inspection path crosses the bay in front of both bumpers.
    const cross=(v)=>7.374-(-37.412-v)*.158/6.725;
    for(const u of [-3.488,.433,4.354]){
      wall(u,-37.56,8.893,true);
      wall(u,-38.595,8.893,false);
    }
    walk([[-6.229,-38.596,cross(-38.596)],[6.981,-38.596,cross(-38.596)]]);
    for(const s of [-1,1]){
      const buffer=.433+3.921*s,leaf=.433+1.762*s;
      sight?.(buffer,-40.973,8.281,buffer,-37.987);
      sight?.(leaf,-40.973,8.943,leaf,-37.643);
    }
    sight?.(.433,-40.973,8.943,.433,-37.72);
    // The twin charging pedestals share a low plinth. Leave
    // a passage both in front of and behind the cable loops.
    for(const v of [-12.656,-7.434]){
      wall(60.201,v,8.611,true);
      wall(59.148,v,8.611,false);
      wall(61.214,v,8.611,false);
      sight?.(57.451,v,8.757,60.072,v);
    }
    walk([[61.214,-16.016,7.374],[61.214,-3.028,7.374]]);
    // Match the outside of the west stair to the terrain and
    // to the slope of the plaza. Neither edge gets another riser.
    const edge=(v)=>3.791+(-1.405-3.791)*(v-13.165)/(34.835-13.165);
    for(const v of [13.18,19,23,27.5,34.71]){
      if(roof)roof(-64.804,v,edge(v),.025,edge(v)+1.101);
    }
    walk([[-61.312,13.165,stage],[-61.312,34.835,deck],[-61.312,36.021,deck]]);
    // Check the complete climb both ways. The west and east
    // entrances are on the same floor as the exhibition space.
    for(const [u,door]of [[-57.246,-43.634],[48.431,44.524]]){
      const path=[[door,7.914,stage],[u,7.914,stage]];
      for(let j=0;j<4;j++){
        const v=13.165+j*(11*.377+1.694);
        for(let i=0;i<11;i++){
          const t=v+(i+.5)*.377,y=stage-(11*j+i)*.16;
          const edge=t+.377/2;
          path.push([u,edge-.042,y],[u,edge+.042,y-.16]);
          if(roof)roof(u,t,y,.016,y+.344);
          if(nightAt&&(i===0||i===5||i===10)){
            // Approach the recessed light from below. Walk back down
            // and check that the same tread has a visible outer edge.
            const side=u<0?[-60.414,-54.333]:[45.891,50.866];
            const middle=nightBelow(u,t,y,.016,y+.344);
            for(const x of side){
              const lamp=nightAt(x,edge+.227,y-.078,x,edge,.02);
              assert.ok(lamp[0]>215&&lamp[1]>159&&lamp[2]<153,'step light at '+[x,edge]);
              const lip=nightBelow(x,edge-.023,y+.008,.006,y+.367);
              assert.ok(lip[0]>57&&lip[0]>lip[1]&&lip[1]>lip[2],'lit stair edge');
              assert.ok(middle[0]<.7*lip[0],'keep the middle of the tread darker');
              if(i===10&&j<3){
                const rest=nightBelow(x,edge+.51,y-.16,.016,y+.33);
                assert.ok(rest[0]>55&&rest[1]>rest[2],'light on the next landing');
              }
            }
          }
        }
      }
      walk([...path,[u,36.021,deck],[u,42.783,deck]]);
      const d=door>0?43.97:-43.104;
      sight?.(u,8.542,stage+1.423,d,8.542);
    }
  }
});
