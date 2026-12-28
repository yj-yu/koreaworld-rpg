import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

let basin=false;
await checkCivic({
  id:'gwangju-science',x:-11305,z:259246,ry:.956,h:35.13,dem:25.90,
  entry:[2.41,65.82],fallback:30.878,hidden:[12,12],pathClearance:40.44,meshClearance:40.44,
  // The refitted road follows the bend beside the eastern pond. The old
  // straight chord gave 86.265 m. Keep the old margin everywhere else.
  clearance(pts){
    if(pts.some(([u,v])=>u===65.07&&v===3.01)){
      assert.ok(!basin,'eastern pond only');
      basin=true;
      return 83.87;
    }
    return 86.2;
  },
  excludeYards:true,
  // Main doors, a grip, the LED strip above it, two columns, then Space 360.
  lookOut:[[2.41,67.337,.35],[4.49,67.337,.35],[6.57,67.337,.35],[2.549,67.337,.35],
    [2.41,67.817,.35],[2.41,68.757,.34],[-4.71,71.35,.32],[13.38,68.84,.34],[-40.21,118.03,5.61],
    [-40.404,118.03,5.61],[-41.43,118.03,5.61],[-38.99,118.03,5.61]],
  clearWalk:[[-4.75,122.7],[2.41,66.3],[60.11,95.29],[-66.84,104.57],[-39.71,129.13],[-85.77,31.27],[-34.18,-57.35],[65.07,3.01]],
  check({wall,roof,walk}){
    const line=v=>.363-.124*(v-65.55)/15.77;
    for(const u of [2.41,4.49,6.57]){
      walk([[u,66.3,line(66.3)],[u,81.32,.239],[u,96.3,.119],[u,108.4,.119],
        [u,116.2,-.449],[u>5?4.36:u,122.73,-1.34+.11*.891/6.64]]);
      wall(u,65.56,1.95,true);
      wall(u,66.21,3.65,true);
      wall(u,73.19,11.64,false);
      wall(u,72.12,18.45,true);
      roof?.(u,66.42,line(66.42),.067,3.03);
    }
    for(const v of [91.45,93.46,95.29]){
      const y=.239-(v-81.32)*.12/14.98;
      walk([[2.41,v,y],[14.26,v,y],[29.71,v,y],[60.11,v,y-.032*30.4]]);
    }
    // Cast between the tiles and both pairs of guide strips, where
    // a platform alone can leave the walk suspended above bare terrain.
    const east=.239-(93.46-81.32)*.12/14.98;
    roof?.(24.18,93.46,east,.004,.4);
    roof?.(33,93.46,east-.032*(33-29.71),.004,.4);
    roof?.(6.57,106.68,.119,.004,.4);
    roof?.(-17.02,106.37,.119,.004,.4);
    // Across the plaza, then around the spiral to the upper gallery.
    // Follow both rails and the centre line. Ray tests at the seams
    // between adjacent sectors check the heights against the rendered deck.
    for(const r of [21.31,22.45,23.55]){
      const sx=-42.32,sz=104.57,h=5.61;
      const path=[[2.41,106.37,.119],[sx+r,106.37,.119]];
      for(let j=0;j<=36;j++){
        const t=j*Math.PI/24,y=.119+(h-.119)*j/36;
        const u=sx+r*Math.cos(t),v=sz-r*Math.sin(t);
        path.push([u,v,y]);
        if(j>0&&j<36)roof?.(u,v,y,.021);
      }
      const u=sx+24.64-r;
      path.push([u,sz+r,h],[u,sz+12.47,h]);
      walk(path);
      roof?.(u,123.52,h,.047);
    }
    // These pools stop either side of the plaza. The approach between
    // them and the outer arc of the ramp must stay passable.
    for(const [x,v,y] of [[-46.36,15,.996],[38.3,23,.969]]){
      wall(x,v,y-.19,true);
      wall(x,v,y+.62,false);
      roof?.(x,v,y,.046);
    }
    wall(-13.36,80,.7,false);
    wall(14.82,76,.7,false);
    wall(-4.71,69.35,2,true);
    wall(-7.49,68.34,8.63,true);
    wall(-7.49,68.34,8.47,true);
    wall(-7.49,68.34,7.84,false);
    wall(-2.33,63.46,9.07,true);
    wall(-2.33,63.46,7.65,false);
    walk([[-8.63,66.59,line(66.59)],[-8.63,81.32,.239],[-8.63,96.3,.119]]);
    roof?.(-8.63,66.59,line(66.59),.066,6.44);
    wall(-4.71,67.46,2,false);
    wall(-42.32,104.57,10.34,true);
    wall(-40.03,116.46,7.11,true);
    wall(-40.03,117.77,7.11,false);
    // Clearance at both jambs with a full-size player, plus the header
    // and the water surface on the far side of the bridge.
    for(const u of [-41.43,-38.99]){
      wall(u,117.04,7.21,false);
      wall(u,116.81,9.53,true);
      wall(u,116.88,7.21,false);
      roof?.(u,117.04,5.61,.016);
    }
    for(const u of [-42.122,-38.298])wall(u,116.82,7.21,true);
    roof?.(-40.21,116.851,9.736,.019);
    roof?.(-42.32,88.86,.294,.052);
    wall(-42.32,88.86,.486,true);
    wall(-42.32,88.86,2.36,false);
    wall(-42.32,128.99,6.19,true);
    wall(-42.32,84.13,2.38,true);
    wall(-42.32,82.09,2.38,false);
    roof?.(1.92,2.81,35.13,.057);
    roof?.(-42.32,104.57,22.37,.083);
  },
});
assert.ok(basin,'eastern pond clearance measured');
