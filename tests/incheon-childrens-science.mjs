import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

function stairs(d,size,landing){
  if(d<=0)return 0;
  const end=(landing-1)*size+1.624;
  if(d>end)return landing+Math.ceil((d-end)/size);
  return Math.min(landing,Math.ceil(d/size));
}
const grade=(u,v)=>1.334+.033*Math.max(0,u-40)+.079*Math.max(0,v-5);
function east(u,v){
  const step=stairs(u-61,.48,13);
  return grade(Math.min(u,61),v)-.123*step-.027*Math.max(0,u-61)+.009*v*Math.min(step/9,1);
}
const north=(_,v)=>1.334-.122*stairs(-v-32.11,.65,9)+.026*Math.min(0,v+32.11);
const west=u=>2.798+.191*Math.min(0,u+41.9);

// The two overlapping stock buildings came from different tiles.
const site=JSON.parse(readFileSync('public/data/world-static.json')).heroLandmarks
  .find(e=>e.id==='incheon-childrens-science');
assert.deepEqual(site.yardFootprints.map(b=>[b.tx,b.tz,b.pts.length/2]),[[-43,3,4],[-42,3,12]]);

await checkCivic({
  id:'incheon-childrens-science',x:-21000,z:1657,ry:-.432,h:21.288,dem:16.17,excludeYards:true,
  entry:[34,0],fallback:44.161,hidden:[4,12],clearance:4.69,pathClearance:5.17,meshClearance:4.69,
  clearWalk:[[31.35,0],[52.78,-6.08],[74.32,4.17],[-57.92,3.41],[-4.02,-44.115],[45.38,24.95]],
  check({wall,floor,roof,sight,walk}){
    // Seven decimal places in lat/lon shift the model 5.54 mm along v.
    // Six pulls sit on the closing edges, including the narrow north pair.
    for(const d of [-.117,.117]){
      sight?.(32,d,2.21,30.904,d,.008);
      sight?.(-6.2+d,-28,2.21,-6.2+d,-26.444,.008);
      sight?.(-33,d,3.71,-31.224,d,.008);
    }
    // Read all ten panes just above the blue safety stripes.
    // The glass should be visible between the door frames.
    if(sight){
      // The name above the entry must remain legible after dark.
      for(const v of [-1.71,1.71])
        assert.ok(sight(32,v,4.438,31.228,v,.008).emissiveMap,'backlit name board');
      for(const v of [-2.43,-1.07,.33,1.72])
        assert.ok(sight(32,v,2.461,30.794,v,.008).emissiveMap,'reflective door marks');
      for(const v of [-2.05,-.67,.67,2.05])
        assert.ok(sight(32,v,2.724,30.752,v,.008).emissiveMap);
      for(const u of [-6.68,-5.72])
        assert.ok(sight(u,-28,2.724,u,-26.292,.008).emissiveMap);
      for(const v of [-2.24,-.74,.74,2.24])
        assert.ok(sight(-33,v,4.188,-31.072,v,.008).emissiveMap);
    }
    wall(31.18,.117,2.21,true);
    wall(-6.317,-26.72,2.21,true);
    wall(-31.5,-.117,3.71,true);
    wall(31.18,.117,1.96,false);
    wall(31.18,1.13,2.21,false);
    // The entry frame has depth. Walk through the centre and
    // around both announcement cases, up to the stone return.
    for(const v of [-3.39,3.39]){
      wall(31.42,v,2.71,true);
      wall(31.57,v,2.71,false);
      sight?.(32,v,3.866,31.188,v,.009);
    }
    wall(31.39,1.14,2.72,false);
    wall(31.39,1.14,4.44,true);
    wall(34.47,4.63,2.65,true);
    wall(34.47,4.43,2.65,false);
    roof?.(31.128,.62,4.652,.004,4.861);
    roof?.(31.662,.734,1.371,.003,2.22);
    // Chosen off the inlaid stripes at the ends. The bronze edge
    // caps each tier without sharing the grass surface.
    for(let i=0;i<13;i++){
      const u=-19.22+.916*i,y=16.534-.25*i;
      roof?.(u+.44,22.31,y,.003,y+.15);
      roof?.(u+.87,22.31,y+.012,.003,y+.15);
    }
    // From the recessed glass entrance, over the plaza to the street.
    for(const v of [-4.17,-1.88,-.46,.714,1.9,4.15]){
      walk([[31.35,v],[40,v],[60.92,v],[74.418,v]],east);
      wall(30.61,v,2.8,true);
      for(const u of [43.81,58.82,61.19,67.62,74.1])roof?.(u,v,east(u,v),.05);
    }
    // Pass north of the coloured reflectors and between stone frames.
    walk([[35.37,-15.21],[56.8,-15.21],[56.8,0],[31.55,0]],grade);
    walk([[45.38,-24.24],[45.38,-5],[45.38,4.74],[45.38,24.95]],grade);
    walk([[38.13,23.74],[48.09,23.74],[48.09,1.11],[31.54,1.11]],grade);
    for(const [u,v]of [[49.223,-7.301],[52.609,-8.618],[50.17,-10.813],[46.43,-21.87]])
      wall(u,v,grade(u,v)+1.21,true);
    wall(46.43,-20.54,3.18,false);
    wall(46.43,-20.54,4.63,true);
    wall(51.31,7.36,2.39,true);
    wall(40.11,15.93,3.9,true);
    wall(43.15,15.82,3.122,true);
    wall(43.16,12.47,2.97,true);
    wall(37.44,.11,2.65,false);
    wall(37.44,.11,9.62,true);

    // Shorter north flight under the striped exhibit and the ramp
    // to the higher western door.
    for(const u of [-8.54,-6.2,-4.02]){
      walk([[u,-26.88],[u,-31.79],[u,-44.115]],north);
      wall(u,-26.15,2.41,true);
      for(const v of [-32.48,-33.064,-39.88,-43.31])roof?.(u,v,north(u,v),.034);
      wall(u,-27.11,3.24,false);
      wall(u,-27.11,5.71,u>-7.61);
    }
    for(const v of [-3.25,-.86,.7,3.41]){
      walk([[-31.72,v],[-41.9,v],[-57.92,v]],west);
      wall(-30.91,v,4.26,true);
      for(const u of [-42.36,-50.33,-57.83])roof?.(u,v,west(u),.032);
    }
    floor?.(-37,0,2.798,2.7);
    roof?.(2,-5,21.288,.025);
    roof?.(20,-12,18.534,.043);
  },
});
