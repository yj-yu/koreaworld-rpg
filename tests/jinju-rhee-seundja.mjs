import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const entry=1.032,deck=4.182,top=10.842;
const stair=v=>entry+.175*Math.min(18,Math.max(0,Math.ceil((-19.769-v)/.313)));
await checkCivic({
  id:'jinju-rhee-seundja',x:102797,z:265250,ry:.381,h:top,dem:21.15,
  hidden:[13],excludeYards:true,fallback:53.2,clearance:27,pathClearance:21,meshClearance:21,
  clearWalk:[[2.347,1.682],[3.161,-9.821],[8.53,6.234]],
  check({wall,walk,sight,roof,nightAt}){
    // Walk up through the pilotis and return by way of the eastern ramp.
    for(const u of [2.447,3.137,4.176]){
      const treads=Array.from({length:18},(_,i)=>[u,-19.769-.313*(i+.5)]);
      walk([[u,22.951],[u,-19.624],...treads,[u,-26.514]],(_,v)=>stair(v));
      walk([[u,-26.514,deck],[8.271,-26.517,deck],[8.216,-22.371,deck],
        [17.851,-22.382,deck],[17.851,-9.766,deck],[17.851,19.638,entry],
        [17.851,23.132,entry]]);
    }
    // Check the face towards the path, below the bottom rail.
    // The alternating posts in between should still be bare metal.
    if(nightAt){
      const z=j=>-9.628+47.904*(j+.046)/28.092;
      for(const j of [1,13,27]){
        const [r,g,b]=nightAt(-14.712,z(j),deck+.111,-15.19,z(j),.009);
        assert.ok(r>g&&g>b&&r>220);
      }
      sight(-14.712,z(2),deck+.111,-15.22,z(2),.009);
    }
    // The river walk follows the outside of the gallery.
    walk([[-13.418,37.964,deck],[-13.418,-8.214,deck],
      [-8.011,-21.572,deck],[-3.114,-22.408,deck],[-3.148,-26.525,deck],
      [3.137,-26.528,deck]]);
    for(const v of [-5.333,-9.727,-14.073,-18.421]){
      wall(1.017,v,entry+.719,true);
      wall(5.371,v,entry+1.214,true);
      wall(3.174,v,entry+1.221,false);
    }
    // Sample a round rim at the centre and shoulders. A square
    // fitting would project too far at the two outer samples.
    if(sight){
      for(const [u,z] of [[.434,-18.0651],[4.2825,-12.0375],[5.892,-6.0099]]){
        for(const dx of [-.098,0,.098]){
          const radius=dx===0?.143:.098;
          sight(u+dx,z+.611,4.325,u+dx,z+radius,.008);
        }
      }
    }
    // The east doors open onto the upper walk at a different height.
    walk([[11.958,-14.593,deck],[14.829,-14.593,deck],
      [18.057,-14.593,deck],[18.057,-10.271,deck]]);
    sight?.(17.616,-14.593,deck+1.642,11.145,-14.593);
    wall(11.085,-14.593,deck+1.32,true);
    // This diagonal used to catch on the projecting west wall.
    walk([[-12.438,-6.827,deck],[-12.438,-8.233,deck],[-8.217,-21.163,deck],
      [-4.61,-22.183,deck]]);
    wall(-.5,-10.544,entry+1.46,true);
    wall(7.228,-2.657,entry+.74,true);
    wall(17.821,10.866,entry+1.691,false);
    wall(15.553,10.866,entry+1.691,true);
    // The old generated outline covered both approaches to this door.
    sight?.(2.738,-10.926,entry+1.449,-.093,-10.926);
    sight?.(1.945,3.607,entry+1.543,-2.75,3.607);
    // Approach the river stair from below. Each tread must meet a
    // vertical face at its nose, even on low resolution terrain.
    for(const i of [0,9,22]){
      const v=38.276+i*.31+.282,h=deck-.176*i-.053;
      sight?.(-15.61,v,h,-15.254,v);
      sight?.(-11.341,v,h,-11.704,v);
    }
    sight?.(-15.61,46.17,-.419,-15.254,46.17);
    sight?.(-11.341,46.17,-.419,-11.704,46.17);
    sight?.(19.84,-25.327,-.175,20.107,-25.327);
    roof?.(-5.107,18.171,top-.061,.025);
    roof?.(3.137,-11.217,top-.061,.025);
    roof?.(3.137,-11.217,entry+.013,.024,entry+1.62);
    roof?.(17.851,4.936,(entry+deck)/2+.012,.031);
    roof?.(3.147,-21.212,stair(-21.212)+.013,.019);
  }
});
