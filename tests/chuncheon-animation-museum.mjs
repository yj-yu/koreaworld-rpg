import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

await checkCivic({
  id:'chuncheon-animation-museum',x:62996,z:-36235,ry:-1.5708,h:17.486,dem:77.32,
  entry:[-1.24,7.29],fallback:116.114,hidden:[12],excludeYards:true,
  clearance:24.27,pathClearance:8.61,meshClearance:8.61,
  clearWalk:[[-4.22,8.25],[1.78,8.25],[.82,31.71],[10.237,31.71],[-8.598,31.71],[.82,41.33]],
  check({wall,walk,roof,sight}){
    const step=1.973,plaza=1.56;
    const slope=(_,v)=>step-(step-plaza)*Math.max(0,Math.min(1,(v-11.68)/6.5));
    for(const u of [-3.433,-1.971,-.509,.953]){
      wall(u,7.253,step+1.5,true);
      walk([[u,8.149],[u,11.68],[u,18.18],[u,31.71],[u,41.48]],slope);
      if(!sight)continue;
      assert.ok(sight(u,14.56,step+1.52,u,7.599).map,'sliding door');
      assert.equal(sight(u,14.56,step+1.132,u,7.631).map,null,'door marking');
      for(const v of [8.3,11.31,13.84,17.825,22.45,29.23,41.12])
        roof(u,v,slope(u,v),.056,slope(u,v)+1.52);
    }
    // Two supports frame the four sliding leaves. There is room
    // between the supports and the white wings, even past the return.
    for(const u of [-5.363,2.883])wall(u,10.936,step+1.41,true);
    for(const u of [-8.56,5.772])walk([[u,8.291],[u,22.131],[u,40.517]],slope);
    walk([[-15.32,9.201],[6.63,9.201]],()=>step);
    walk([[-15.32,12.452],[6.63,12.452]],slope);
    for(const v of [23.534,31.71,39.61])
      walk([[-26.714,v],[-11.842,v],[.82,v],[17.75,v]],()=>plaza);
    // The path from the car park changes direction in height twice.
    // Walk across both diagonals and stay on the paving in both directions.
    for(const f of [.2,.5]){
      const u=-6.907+24.797*f;
      walk([[u,40.73,plaza],[u,41.53,plaza],[u,41.53+12.76*f,plaza+.226*f],
        [u,54.29,1.944-.158*f],[u,54.29+13.57*f,1.944-3.304*f],
        [u,67.86-.31,-1.156-.204*f+.31*3.1/13.57]]);
    }
    wall(-11.848,21.293,plaza+.5,true);
    wall(-11.848,21.293,plaza+1.61,false);
    wall(-20.526,18.796,plaza+1.61,true);
    wall(7.576,15.64,6.233,true);
    wall(-20.63,12.28,4.782,true);
    wall(-30.241,-19.57,5.032,true);
    wall(44.53,-2.65,4.14,true);
    if(!sight)return;
    roof(5.612,3.554,12.214,.056);
    roof(3.85,8.912,7.198,.048);
    roof(12.839,11.733,15.362,.061);
    roof(-30.137,-9.882,10.873,.065);
    roof(.82,31.71,plaza+.027,.012);
    // The tapered lawn ends below the bank on the fast terrain.
    // Check both outer corners, where the ground drops most sharply.
    roof(62.506,11.711,-1.591,.027,.72);
    roof(66.334,12.044,-1.875,.032,.72);
    assert.ok(sight(-11.181,18.691,8.328,-11.181,7.412).map,'film window');
    // The metal lip is proud of the shell. Looking into the centre
    // of the opening must hit the recessed glazing, not the red skin.
    const s=Math.SQRT1_2,n=Math.hypot(35.83,23.217);
    const x=7.48+35.83*s,z=-.61+23.217*s,dx=23.217/n,dz=35.83/n;
    const look=(y,d)=>sight(x+dx*9,z+dz*9,y,x+dx*d,z+dz*d,.044);
    assert.ok(look(10.14,-.486).map,'porthole');
    assert.equal(look(12.236,.293).map,null,'metal ring');
    assert.equal(look(13.241,.197).map,null,'panel above');
  },
});
