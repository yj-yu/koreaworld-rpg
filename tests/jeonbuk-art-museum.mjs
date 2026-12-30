import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'jeonbuk-art-museum',x:11373,z:204005,ry:1.5733,h:23.96,dem:158.86,
  entry:[29.4,32.27],fallback:213.5679,hidden:[15],excludeYards:true,
  clearance:17.43,pathClearance:5.06,meshClearance:5.06,
  clearWalk:[[26.61,32.91],[32.3,32.94],[29.46,53.36],[19.84,21.91]],
  check({wall,walk,roof,sight}){
    // One door stands on the lower lawn. The other is more than
    // two metres higher, under the long curved canopy.
    for(const [u,v,y,end,k] of [[29.4,32.27,1.16,37.68,.388],[-45.18,18.64,3.51,23.92,.476]]){
      for(const du of [-2.619,2.619]){
        wall(u+du,v+.565,y+.5,true);
        wall(u+du,v+.773,y+.5,false);
        if(sight)assert.equal(sight(u+du,v+2,y+1.42,u+du,v+.359).map,null,'white jamb');
      }
      for(const du of [-1.9125,-.6375,.6375,1.9125]){
        const x=u+du;
        wall(x,v-.026,y+1.35,true);
        walk([[x,v+.71],[x,end],[x,54.39]],(a,z)=>y-k*Math.max(0,z-end));
        if(!sight)continue;
        assert.ok(sight(x,v+6,y+1.58,x,v+.074).map,'window in each leaf');
        assert.equal(sight(x,v+6,y+1.11,x,v+.152).map,null,'safety strip');
        roof(x,v+.946,y,.037,y+1.67);
        roof(x,49.78,y-k*(49.78-end),.044);
      }
    }
    // The sculpture plinth sits off the route across the grass and
    // must block an approach to the work from either side.
    wall(-37.06,25.78,3.07,true);
    for(const x of [-40.1,-34.17])
      walk([[x,19.56],[x,23.92],[x,35.46]],(_,v)=>3.51-.476*Math.max(0,v-23.92));
    // Opposite ends of the path have different falls. Check both
    // diagonals and ride back to the higher landing from the lounge.
    walk([[-65.03,21.91],[-55.29,21.91],[-8.54,21.91]],
      x=>3.51+Math.min(0,x+55.29)*8.91/16.92);
    const east=z=>3.48-(z-18.24)*.69/5.68;
    const crossing=(x,z)=>3.51+(east(23.92)-3.51)*(x+8.54)/27.87
      +Math.max(0,(x+8.54)/27.87-(z-18.24)/5.68)*.69;
    for(const z of [19.63,21.91,23.5]){
      walk([[-8.54,z],[19.33,z]],crossing);
      walk([[19.33,z],[20.64,z],[20.64,23.92],[20.64,31.51],[20.64,35.26],[29.4,35.26],[29.4,33]],
        (u,v)=>v<23.92?east(v):v<31.51?2.79-1.63*(v-23.92)/7.59:1.16);
    }
    walk([[37.92,34.73],[49.81,34.73],[62.97,34.73]],x=>1.16-Math.max(0,x-49.81)*6.58/13.38);
    for(const [x,a,d] of [[-54.8,4.48,3.51],[20.02,4.37,3.48]]){
      walk([[x,12.98],[x,15.43],[x,18.23]],(_,v)=>a+(d-a)*(v-12)/6.24);
    }
    // The raised wings and each column must block the upper camera
    // while both gates remain open for a walker.
    for(const x of [-54,-6.63,.54,12.17,19.81]){
      wall(x,15.51,5.6,false);
      wall(x,15.51,8.69,true);
    }
    for(const u of [-3.37,3.38,10.13,16.88])for(const v of [13.04,18.22])wall(u,v,5.18,true);
    for(const x of [-53,-23.5,6.1])wall(x,1.4,11.7,true);
    if(!sight)return;
    roof(-45.18,20.63,7.412+1.023*Math.sqrt(1-(2/2.71)**2),.05);
    roof(26.71,26.53,9.38);
    roof(-3.91,15.51,9.38);
    roof(-50.31,12.87,23.96-.28-.26);
    for(const p of [[-5.74,19.63],[7.6,20.02],[14.23,23.35]])roof(...p,crossing(...p),.042,5.5);
  },
});
