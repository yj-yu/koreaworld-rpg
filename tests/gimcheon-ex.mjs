import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'gimcheon-ex',x:106831,z:159499,ry:-.221,h:109.53,dem:92.73,
  entry:[0,21.22],fallback:118.751,hidden:[4,12],clearance:6.2,pathClearance:6.2,
  excludeYards:true,
  // Lobby, handle and both columns. Look up under the central hood too.
  lookOut:[[-4.92,22.72,1.49],[0,22.72,1.49,{underHood:true}],[4.92,22.72,1.49],[.153,22.72,1.49],
    [-8.42,25.86,1.2],[8.42,25.86,1.2],
    // Close enough for the door to stop the player. Turn to face the garden.
    ...[-4.92,0,4.92].flatMap(u=>[-.217,.153].map(dx=>[u+dx,21.73,1.58,{atDoor:true,pitches:[.08,.28]}])),
    // Walking east out of the pergola, look back through its soffit,
    // then across a post. Shallow views pass under the rafters.
    [-51.75,63.61,-2.227,{yaw:Math.PI/2,pitches:[.28,.38,.55,.8]}],
    [-50.87,61.99,-2.313,{yaw:Math.PI/2}]],
  clearWalk:[[0,22],[0,33],[-17.4,44],[-21.35,56.44],[-22,68],[-27.21,80],[-29.53,112.82],[-31.13,125.36]],
  check({wall,roof,floor,walk}){
    // Follow a continuous route from the entrance around the west side of
    // the planted oval, crossing each change of grade in both directions.
    const path=[[0,21.73,1.584],[0,27.76,1.01],[-3.85,33.16,.41],[-13.1,39.28,-.25],
      [-20.15,46.62,-1.07],[-22.83,56.44,-2.06],[-22.28,65.64,-2.48],[-24.26,73.36,-2.99],
      [-27.21,80.81,-3.78],[-29.41,88.17,-4.6],[-30.88,98.82,-5.82],[-30.23,107.12,-6.81],[-29.53,112.82,-7.55]];
    walk(path);
    for(const [u,v,h] of path.slice(2))roof?.(u,v,h,.095);
    // The lowest treads meet the coarse terrain. Keep both flights
    // connected to the ramp and the centre of the landing.
    const flight=[path.at(-1)];
    for(let i=1;i<=30;i++){
      const v=113+(i-.5)*.37+(i>15?1.32:0),y=-7.57-i*.164;
      flight.push([-29.53,v,y]);
      roof?.(-29.53,v,y,.037);
      if(i===15)flight.push([-29.53,v+1.32,y]);
    }
    walk(flight);
    // Cast from below the lower handrail. Each flight and the landing
    // must have a continuous stone top under the open rail.
    for(const u of [-31.657,-28.343]){
      for(const [v,h] of [[115.775,-8.67],[119.21,-9.9],[122.645,-11.13]])
        roof?.(u,v,h,.02,h+.22);
    }
    wall(-31.66,117.51,-8.99,true);
    wall(-28.34,121.8,-10.08,true);
    // Follow the cross path below the pergola. Leave an opening between
    // the four posts and test the back of the seat and the overhead beams.
    const terrace=-2.06-.42*(63.61-56.44)/9.2,centre=-54.49;
    walk([[centre,63.61],[centre+32,63.61]],u=>terrace+(u<centre+3.47?.16:0));
    wall(centre-2.71,63.61,terrace+.5,true);
    wall(centre,63.61,terrace+3.31,true);
    wall(centre+1.62,61.99,terrace+1.8,true);
    wall(-42,53.62,0,true);
    roof?.(centre,63.61,terrace+3.68);
    roof?.(-42,63.61,terrace);
    // Each solar canopy has a clear lane on both sides of its supports.
    // Its lower edge slopes downhill. Test one column and one open bay.
    for(const [x,z,y,s] of [[72.1,87.8,4.34,.139],[87.62,88.6,2.95,.113],
      [105.39,86.1,1.26,.081],[123.21,86.9,.66,.062]]){
      const u=x+.32*13+1.64,v=z+13-.32*1.64,h=y-13*s-.046*1.64;
      wall(x+.32*12,z+12,h-1.7,true);
      wall(u,v,h-1.77,false);
      wall(u,v,h-.1,true);
      roof?.(u,v,h,.045);
    }
    // Keep a walker who turns
    // at the glass from putting the camera inside a grip.
    for(const x of [.153,-.217,4.92+.153,-4.92-.217]){
      wall(x,21.63,2.1,true);
      wall(x,21.73,2.1,false);
    }
    wall(0,20.97,2,true);
    wall(0,23.61,6.37,true);
    wall(8.42,24,2.46,true);
    wall(0,54,3.1,true);
    wall(0,57,11,false);
    wall(-61,-15,11.74,true);
    wall(52.47,31,15.12,true);
    wall(0,0,94,true);
    wall(-36.67,34,8,false);
    wall(53.84,-51,25.2,true);
    wall(53.84,-51,26.81,false);
    wall(9,12.86,107.79,true);
    roof?.(0,24.36,6.81);
    roof?.(0,12.84,109.53);
    roof?.(7,2.18,105.09);
    roof?.(-60.5,-30,26.63,.14);
    roof?.(53.84,17,19.97);
  },
});
