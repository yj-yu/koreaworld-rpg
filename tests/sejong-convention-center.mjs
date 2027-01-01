import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=25748,z=118222,ry=.00539;
const lower=-2.927,deck=1.073,dock=2.324;
await checkCivic({
  id:'sejong-convention-center',x,z,ry,h:28.743,dem:34.2,
  entry:[1.902951,18.01051],hidden:[6],excludeYards:true,
  clearance:17,pathClearance:17,meshClearance:17,
  clearWalk:[
    [-16.061,19.224,'본관 출입구'],[-65.269,12.348,'서쪽 로비'],[43.374,19.037,'저층 마당'],
    [20.371,27.066,'바깥 계단'],[51.773,-25.316,'하역장 진입로'],
  ],
  lookOut:[
    [-16.061,18.591,deck,{underHood:true}],[-9.389,18.553,deck,{underHood:true}],
    [43.374,18.619,lower,{underHood:true}],
    [-63.169,12.348,deck,{yaw:-Math.PI/2,underHood:true}],
    [51.773,-24.381,dock,{yaw:Math.PI}],
  ],
  check({wall,walk,roof,sight,nightAt,nightBelow,dayBelow}){
    // Use all four leaves of each bank. The panes sit in front of
    // the facade. The lower lobby has its own floor below the gallery.
    function doors(cx,cz,w,y,dx,dz,reach,limit){
      for(const t of [-.375,-.125,.125,.375]){
        const u=cx+dz*w*t,v=cz-dx*w*t;
        const at=d=>[u+dx*d,v+dz*d];
        walk([[...at(.629),y],[...at(limit),y]]);
        sight?.(...at(reach),y+1.814,u,v);
        wall(...at(.155),y+1.37,true);
      }
    }
    for(const x of [-16.061,-9.389])doors(x,17.506,6.022,deck,0,1,3.221,19.71);
    doors(-62.211,12.348,6.154,deck,-1,0,3.419,5.474);
    doors(43.374,17.458,5.664,lower,0,1,3.744,19.416);
    doors(51.773,-23.408,3.774,dock,0,-1,2.791,3.252);

    // Walk directly over the lower approach, then repeat it one
    // storey down. Only the rail above should stop a lateral move.
    for(const y of [deck,lower])walk([[31.607,20.411,y],[56.047,20.411,y]]);
    walk([[-21.213,21.235,deck],[55.769,21.235,deck]]);
    wall(43.374,23.466,deck+.625,true);
    wall(43.374,23.466,lower+1.643,false);
    wall(37.489,22.619,lower+1.561,true);
    roof?.(43.374,21.522,4.943);
    roof?.(43.374,21.522,deck,.044,deck+1.661);
    roof?.(43.374,21.522,lower,.044,lower+1.661);
    walk([[54.317,37.873,lower],[57.952,37.873,lower]]);
    wall(56.942,38.619,lower+1.143,true);
    wall(56.147,38.483,lower+.373,true);
    // Three flights drop four metres. Check the tread heights and
    // both 2.636 m landings independently of the baked walk surface.
    const risers=[11.268,18.4,25.532].flatMap((first,i)=>
      Array.from({length:i===2?9:8},(_,k)=>first+.562*k));
    const stairs=u=>deck-.16*risers.filter(r=>r<u).length;
    for(const v of [24.676,27.419,31.124])walk([[10.09,v],[30.83,v]],stairs);
    for(const v of [32.628,35.734,37.193])walk([[10.706,v,deck],[30.028,v,lower]]);
    for(const u of [13.412,16.431,20.013,23.513,27.457]){
      wall(u,31.732,stairs(u)+.526,true);
      wall(u,23.992,stairs(u)+.602,true);
    }
    sight?.(-13.1653,30,16.5181,-13.1653,21.6124,.066);

    if(nightAt){
      // A pair of amber lamps every third riser, a dimmer patch on
      // the tread above, and a dark middle. Each flight starts a new pair.
      for(const first of [11.268,18.4,25.532])for(const i of [0,3,6]){
        const u=first+.562*i,y=stairs(u-.28);
        const lamp=v=>nightAt(u+.43,v,y-.08,u,v);
        const tread=v=>nightBelow(u-.16,v,y,.024,y+1.65);
        assert.ok(lamp(27.816)[0]<26&&tread(27.816)[0]<35,'dark middle at '+u);
        for(const v of [25.043,30.417]){
          const [r,g,b]=lamp(v),spill=tread(v)[0];
          assert.ok(r>201&&g>131&&g>b+45,'step lights at '+[u,v]);
          assert.ok(spill>56&&spill<r*.6,'light on the tread at '+[u,v]);
        }
      }
      for(const [u,y] of [[15.821,deck-1.28],[22.984,deck-2.56]]){
        const [r,g,b]=nightBelow(u,25.389,y,.025,y+1.5);
        assert.ok(r>57&&r>g&&g>b,'lit landing at '+u);
      }
      for(const [u,y] of [[10.031,deck],[30.716,lower]]){
        const [r,g,b]=dayBelow(u,26.538,y+.016,.01,y+1.5);
        const stone=dayBelow(u-.272,26.538,y,.025,y+1.5);
        assert.ok(r>g+28&&g>b+66&&stone[2]>b+58,'warning tiles at '+u);
      }
      for(const u of [44.47,45.419,46.958]){
        const [r,g,b]=nightAt(u,-28.12,dock+3.21,u,-23.214);
        assert.ok(b>g&&g>r&&r>48&&b<145,'cool wash on the shutter at '+u);
      }
    }

    // Clear all three east columns and pass the two dock bollards.
    for(const v of [8.2,12.989,17.778])wall(60.136,v,lower+1.752,true);
    for(const u of [42.226,48.652])wall(u,-24.354,dock+.57,true);
    walk([[45.439,-23.987,dock],[45.439,-26.738,dock],[45.439,-39.061,-1.081]]);
  }
});
