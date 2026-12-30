import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'seogwipo-arts-center',x:-37726,z:479302,ry:Math.PI,h:23.91,dem:54.86,
  entry:[-29,1.981],fallback:38.87,hidden:[13,15],excludeYards:true,
  // The outer line of each angled space used to disappear.
  parkingCells:{
    keep:[[-37707,479363],[-37687,479363]],
    clip:[[-37709,479363],[-37705,479363],[-37689,479363],[-37685,479363]],
  },
  clearance:32,pathClearance:21,meshClearance:21,
  clearWalk:[[-32.4,3.48],[-25.74,3.41],[-19.36,7.68],[-29.4,29.7]],
  check({wall,walk,roof,sight}){
    // The two sets of leaves face each other across a corner.
    for(let i=0;i<6;i++){
      const u=-29+(i-2.5)*1.154;
      wall(u,2.07,2.65,true);
      walk([[u,2.769,1.91],[u,14.61,1.91]]);
      if(!sight)continue;
      assert.ok(sight(u,7.6,3.28,u,2.038).map,'main glass');
      assert.equal(sight(u,7.6,3.019,u,2.11).map,null,'main rail');
      roof(u,3.32,1.91,.066,3.6);
    }
    for(let i=0;i<4;i++){
      const v=7.46+(i-1.5)*1.154;
      wall(-16.21,v,2.6,true);
      walk([[-16.94,v,1.91],[-33.4,v,1.91]]);
      if(!sight)continue;
      assert.ok(sight(-22,v,3.28,-16.257,v).map,'small hall glass');
      assert.equal(sight(-22,v,3.019,-16.329,v).map,null,'small hall rail');
    }
    for(const u of [-21.28,-19.65,-17.63]){
      for(const x of [-3.09,-1.36,.26]){
        walk([[-29,11.4,1.91],[u,11.4,1.91],[u,16.4,1.91],
          [u,43,5.62],[u,46.1,5.62],[x,46.1,5.62],[x,43,5.62],
          [x,-11.5,11.674],[x,-20.91,11.674]]);
      }
    }
    // The planter must leave the outer route open on the roof.
    for(const u of [7.6,9.13]){
      walk([[u,45.23,5.62],[u,43,5.62],[u,-11.5,11.674],[u,-22.31,11.674]]);
    }
    wall(6.09,-15.46,12.081,true);
    // Across the two corners of the roof approach, follow the
    // actual diagonal between each pair of paving triangles.
    for(const z of [44.28,46.12,48.14]){
      const t=(z-43)/6.6,y=2.877-.882*t;
      walk([[-58.13,z,-5.42+7.415*.05/13.47],
        [-58.18+13.47*t,z,-5.42+7.415*t],[-44.71,z,y],
        [-35.74,z,y],[-35.74+12.2*t,z,2.877+2.743*t],[-23.54,z,5.62],
        [10.74,z,5.62],[22.35,z,5.62-6.46*11.61/11.69]]);
    }
    // Measure the visible surface on both sides of the sloping stone
    // walk and the grass bank, including their shared diagonals.
    if(roof)for(const t of [.17,.43,.79]){
      const v=43+6.6*t;
      for(const s of [t-.09,t,t+.13]){
        const stone=2.877+2.743*s-.882*Math.max(0,t-s);
        const lawn=-5.42+7.415*s+.882*Math.max(0,s-t);
        roof(-35.74+12.2*s,v,stone,.012,stone+.5);
        roof(-58.18+13.47*s,v,lawn,.012,lawn+.5);
      }
    }
    const k=10.28/13.47,diagonal=49.6+23.2*k;
    walk([[-47.9,49.6,-5.42+7.415*k],[-47.9,diagonal,-5.42+1.44*k],
      [-47.9,72.61,-5.42+1.44*k]]);
    walk([[-41.18,49.6,1.995],[-41.18,72.61,-3.98+5.975*.19/23.2]]);
    // The same footprint must stop a walker beside the hall,
    // yet let another travel in both directions on its roof.
    for(const v of [6.91,17.6,27.5,37.5]){
      const h=11.674-(11.674-5.62)*(v+11.5)/54.5;
      wall(-2.9,v,h-.14,true);
      wall(-2.9,v,h+.4,false);
      wall(-15.74,v,h+.43,true);
      if(roof)roof(-2.9,v,h,.045);
    }
    wall(-29,-17.23,14.33,true);
    wall(-20,-49.4,17.28,true);
    if(roof){
      roof(-27,-18.14,16.16,.32);
      roof(-2.92,-20.8,11.674,.05);
    }
  },
});
