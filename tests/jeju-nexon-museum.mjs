import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'jeju-nexon-museum',x:-43500,z:454305,ry:.1923,h:19.78,dem:149.58,
  excludeYards:true,entry:[4,17],fallback:143.909,hidden:[7],clearance:4.62,pathClearance:2.58,meshClearance:1.4,
  clearWalk:[[4.25,18.91],[-11.14,22.07],[-6.19,16.43],[25.23,19.72],[33.82,21.044],[27.06,-24.38],[13.93,-11.24],[22.12,-19.43]],
  check({wall,floor,roof,walk}){
    // The upper plaza is level up to and through the portal. Follow the
    // pavement out across the return and its inclined joint with the drive.
    const apron=u=>.524-.148*Math.max(0,u-25.24);
    for(const v of [18.1,18.91,19.72]){
      const line=[-11.28,-7.16,-2.2,6.65,15.42,25.24,29.44,32.14].map(u=>[u,v,apron(u)]);
      walk(line);
      wall(-7.87,v,1.49,false);
      wall(-4.9,v,3.91,false);
      wall(-4.9,v,4.22,true);
    }
    for(const v of [16.92,21.044])
      walk([2.84,15.42,25.24,29.44,32.14].map(u=>[u,v,apron(u)]));
    for(const u of [3,12,24,27,31.5])roof?.(u,18.73,apron(u),.054);
    floor?.(-6.1,18.91,.524);
    for(const u of [-6.96,-6.19,-5.42]){
      walk([[u,18.91,.524],[u,16.43,.524]]);
      wall(u,15.74,1.96,true);
    }
    walk([[-6.19,16.43],[-6.19,18.91],[-11.14,18.91],[-11.14,22.07],
      [-1.01,22.07],[-1.01,18.91],[25.24,18.91]].map(p=>[...p,.524]));
    wall(-3.2,16.14,1.96,true);
    wall(-4.91,20.67,1.96,true);
    wall(2.15,13.6,1.88,true);
    wall(11.18,14.78,1.26,true);
    wall(-8.06,16.74,1.56,true);
    wall(-12.65,19.14,1.02,true);
    wall(5.12,22.35,.987,true);
    wall(2.06,22.38,4.31,true);
    floor?.(7.1,21.87,.597);
    roof?.(7.1,21.87,.597);
    walk([[6.92,22.1,.597],[9.65,22.1,.597]]);

    // The other door lies on a diagonal below a projecting terrace.
    // Its slope changes twice before it meets the sloping ground.
    const point=(a,d)=>[13.22+(d-a)*Math.SQRT1_2,-10.53-(a+d)*Math.SQRT1_2];
    const grade=d=>-.768-.072*Math.max(0,d-4)-.16*Math.max(0,d-13);
    for(const a of [-.73,0,.73]){
      walk([.46,4,13,18.87,19.55].map(d=>[...point(a,d),grade(d)]));
      wall(...point(a,0),.41,true);
      wall(...point(a,.75),.41,false);
      for(const d of [5.5,11.49,16.23])roof?.(...point(a,d),grade(d),.048);
    }
    for(const s of [-1,1]){
      walk([1.86,4,13,18.87,19.55].map(d=>[...point(s*1.636,d),grade(d)]));
      wall(...point(s*2.216,8.36),grade(8.36)+.98,true);
      roof?.(...point(s*2.151,8.36),grade(8.36)+.106,.042);
      wall(...point(s*1.68,8.36),grade(8.36)+.98,false);
    }
    wall(...point(1.46,.53),.4,true);
    wall(15.73,-5.02,1,true);
    wall(15.73,-5.02,5,false);
    wall(5.3,4.29,14,true);
    wall(-14.2,-3.74,2.18,true);
    wall(-14.2,-3.74,6.03,false);
    roof?.(-5.31,19.41,4.56);
    roof?.(-14.4,-3.74,4.21);
    roof?.(1.19,-6.04,19.78);
    roof?.(4.22,5.78,17.34);
    roof?.(15.25,-12.94,2.43);
  },
});
