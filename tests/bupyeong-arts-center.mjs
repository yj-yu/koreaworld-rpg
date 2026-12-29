import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const step=(9.524-2.8)/40;
const flight=[];
for(let i=0;i<10;i++){
  const v=43.335-i*5.4951;
  for(let j=0;j<=4;j++)
    flight.push([51.067,v-.211-.427*j,2.8+(i*4+j)*step]);
}

await checkCivic({
  id:'bupyeong-arts-center',x:-24092,z:9343,ry:-2.3562,h:27.862,dem:43.8,
  entry:[-.46,39.245],fallback:41.87,hidden:[10],excludeYards:true,
  // No isolated stripes at the bend beside the foyer. Leave the
  // parking spaces on the other side of the bend intact.
  parkingCells:{
    clip:[[-24113,9279],[-24109,9281]],
    keep:[[-24109,9275],[-24105,9279]],
  },
  clearance:6,pathClearance:5,meshClearance:4,
  clearWalk:[[-6.428,41.184],[-.46,40.364],[5.821,40.32]],
  check({wall,walk,sight,roof,nightAt}){
    if(nightAt){
      // From the lower passage the foyer reads as one lit space.
      // Check the glass below the bow, clear of the entrance frames.
      const lights=[];
      for(const v of [-12.533,-7.745,-4.552,5.024,9.813,17.793,20.985,25.774,28.966]){
        const [r,g,b]=nightAt(22,v,3.04,20.057,v);
        lights.push(r>105&&g>90&&r>b);
      }
      assert.ok(lights.filter(Boolean).length>=7,'warm foyer along the passage');
    }
    const t=1/Math.hypot(1,.15);
    const gates=[-5.528,0,5.528].map(a=>[-.46+a*t,39.245-a*.15*t,.15*t,t,2.8]);
    for(const z of [2.121,13.53])gates.push([20.184,z,1,0,1.324],[34.68,z,-1,0,1.324]);
    for(const [a,d,m,n,h] of gates){
      for(const offset of [-1.266,-.422,.422,1.266]){
        const x=a+n*offset,z=d-m*offset;
        const at=r=>[x+m*r,z+n*r];
        wall(...at(.088),h+1,true);
        wall(...at(.778),h+1,false);
        walk([[...at(.778),h],[...at(4.62),h]]);
        if(!sight)continue;
        assert.ok(sight(...at(3.12),h+1.271,...at(.037)).map,'clear glazing');
        assert.equal(sight(...at(3.12),h+1.016,...at(.129)).map,null,'metal rail');
        roof(...at(1.172),h,.053,h+2.14);
      }
    }
    // Two ways down to the lower link. Walk through the tunnel and
    // approach the ticket doors from both sides of the court.
    walk([[32.539,45.196,2.8],[32.539,39.8,2.8],[32.539,23.7,1.324],
      [32.539,13.53,1.324],[21.12,13.53,1.324]]);
    walk([[27.023,43.25,2.8],...Array.from({length:10},(_,i)=>[27.023,40.015-.43*i,2.8-i*.164]),
      [27.023,-19.71,1.324]]);
    // Both upper routes reach the same surface above the passage.
    walk([[37.41,45.921,2.8],[37.41,43.335,2.8],[37.41,-11.616,9.524],
      [37.41,-18.621,9.524],[24.112,-18.621,9.524]]);
    walk([...flight,[51.067,-13.54,9.524],[37.41,-13.54,9.524]]);
    // A planted seat and the light standards stay solid beside the paths.
    wall(13.27,40.876,3.207,true);
    wall(23.482,7.421,2.83,true);
    walk([[-16.328,43.176,2.8],[19.038,43.176,2.8]]);
    wall(27,-18.53,2.98,false);
    wall(27,-18.53,9.174,true);
    wall(9.136,14.741,14.678,true);
    if(roof){
      roof(27,-18.53,1.324,.05,4.726);
      roof(27,-18.53,9.524,.05);
      roof(37.41,15.8595,6.162,.042);
      for(const [x,z,y] of [flight[0],flight[21],flight[49]])roof(x,z,y,.043);
      roof(2.334,-5.283,27.5,.055);
    }
  },
});
