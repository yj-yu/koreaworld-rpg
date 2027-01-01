import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const entry=2.738,head=43.038,going=.346,rise=.16,children=1.692;
const middle=head+8*going,lower=middle+3.981,foot=lower+8*going;
const flight=(v,start)=>Math.max(0,Math.min(8,Math.ceil((v-start)/going)));
const stairs=(_,v)=>entry-rise*(flight(v,head)+flight(v,lower));
await checkCivic({
  id:'gwangju-museum-of-art',x:-8146,z:264448,ry:-.063184,h:entry+21.426,dem:51.72,
  hidden:[10,14],excludeYards:true,fallback:47.62,
  clearance:77,pathClearance:71,meshClearance:70,
  clearWalk:[[-1.937,35.082,'현관'],[-3.286,50.321,'계단'],[14.62,34.113,'테라스'],
    [25.419,-66.221,'어린이갤러리']],
  check({wall,walk,sight,roof,nightAt}){
    // The central stair breaks at the landing. Approach each flight
    // from above and from below before passing the canopy braces.
    for(const u of [-8.738,-2.196,1.933]){
      const treads=v=>Array.from({length:8},(_,i)=>[u,v+(i+.5)*going]);
      walk([[u,42.328],...treads(head),[u,middle+1.991],...treads(lower),[u,foot-.031]],stairs);
      walk([[u,41.794,entry],[16.24,41.794,entry],[16.24,11.149,entry]]);
    }
    for(const u of [.042,1.933])walk([[u,42.34,entry],[u,34.872,entry]]);
    for(const u of [-4.633,-1.896]){
      walk([[u,41.391,entry],[u,34.706,entry]]);
      wall(u,32.187,entry+1.598,true);
      wall(u,35.873,entry+1.598,false);
    }
    wall(1.221,37.481,entry+.451,true);
    wall(-7.84,37.596,entry+1.44,true);
    wall(19.389,23.146,entry+1.66,true);
    wall(4.142,35.344,entry+11.365,true);
    wall(4.142,35.344,entry+1.365,false);
    wall(-18.167,38.345,entry+1.322,true);
    sight?.(-1.896,38.637,entry+1.557,-1.896,34.021);
    sight?.(-4.642,37.713,entry+1.642,-4.642,32.342);
    // The middle pair of pulls stands clear of the curved panes.
    // Through the glass the lit hall fades into a darker sill.
    if(nightAt){
      for(const sign of [-1,1]){
        const pull=-1.896+sign*.172,glass=-1.896+sign*.226;
        sight(pull,35.681,entry+1.182,pull,34.053,.009);
        const sample=h=>nightAt(glass,35.681,entry+h,glass,33.946);
        const [r,g,b]=sample(1.637);
        assert.ok(r>g&&g>b&&b>110&&sample(.217)[0]<62);
      }
    }
    // Beyond the ends of the rails the sloping apron still has two
    // supported sides. Check the exposed return by the side garden too.
    sight?.(-9.887,56.859,-.412,-9.549,56.859);
    sight?.(3.432,56.859,-.412,3.046,56.859);
    for(const u of [21.91,23.269])sight?.(u,-23.851,.344,u,-24.111);
    roof?.(3.284,36.276,entry+18.97,.027);
    roof?.(-1.896,35.411,entry+4.72,.028,entry+7.76);
    roof?.(-1.896,35.411,entry,.021,entry+1.555);
    roof?.(-2.031,head+2.518,stairs(0,head+2.518),.02);

    // The east lawn climbs into a shallow bay. Keep both pillars in
    // front of the glass and a walkable strip along the windows.
    const lawn=1.939;
    for(const v of [-38.812,-35.691,-29.851]){
      walk([[34.661,v,.183+.8*(lawn-.183)/12.823],[22.638,v,lawn],[17.489,v,lawn]]);
      sight?.(17.863,v,lawn+1.46,15.485,v);
      wall(15.332,v,lawn+1.46,true);
    }
    walk([[17.489,-38.812,lawn],[17.489,-29.851,lawn]]);
    for(const v of [-34.193,-32.647])wall(19.264,v,lawn+1.46,true);
    roof?.(17.489,-38.812,lawn,.018,lawn+1.45);
    // Each slate pair sits on the paving, including its low edge.
    if(roof)for(let j=0;j<8;j++)for(const s of [-1,1]){
      for(const edge of [-.126,.126]){
        const u=16.353+j*1.309+edge,v=-35.691+s*.193;
        const y=lawn-Math.max(0,u-22.638)*(lawn-.183)/12.823;
        roof(u,v,y+.018,.005,lawn+1.39);
      }
    }

    // Turn out onto the lawn under the upper gallery, using the ramp
    // in either direction. The children's entrance has its own level.
    walk([[15.369,21.183,entry],[15.369,39.458,entry],[22.461,39.458,entry],
      [22.461,36.647,entry],[22.461,5.341,-1.14+.203*(entry+1.14)/(36.647-5.138)]]);
    for(const x of [22.143,25.232,28.411]){
      walk([[x,-58.682,.242+.252*(children-.242)/6.808],[x,-65.238,children],[x,-67.883,children],
        [33.148,-67.883,children],[40.669,-67.883,.273+1.419*.723/8.244]]);
      wall(x,-69.021,children+1.45,true);
      wall(x,-67.792,children+1.45,false);
    }
    sight?.(25.149,-65.72,children+1.497,25.149,-68.909);
    roof?.(24.637,-66.87,children);
    // At the children's gallery the grille stands in front of its
    // backing. Check a vertical bar, the gap and a crossbar in each bay.
    if(sight){
      for(let i=0;i<5;i++){
        const x=31.282+2.631*i;
        sight(x,-68.921,children+3.381,x,-70.643,.008);
        sight(x+.105,-68.921,children+3.381,x+.105,-70.755,.008);
        sight(x+.105,-68.921,children+3.492,x+.105,-70.627,.008);
      }
      // The name sits on the forward edge where it can be read from
      // the approach. The central lettering leaves both ends clear.
      for(const u of [22.742,27.948])
        sight(u,-66.82,children+4.031,u,-68.817,.008);
      roof(22.81,-68.852,children+4.608,.009,children+6.852);
      // Both round initials have an open centre. Test the lower
      // end of the first vowel and the thinner return below 갤.
      for(const u of [23.3,24.836])
        sight(u,-66.82,children+4.061,u,-68.817,.008);
      for(const [u,y]of [[23.689,3.73],[25.635,3.713]]){
        const [r,g,b]=nightAt(u,-66.82,children+y,u,-68.741,.007);
        assert.ok(b>g&&g>r&&r>190);
      }
      for(const u of [23.036,25.345,27.654]){
        const [r,g,b]=nightAt(u,-66.82,children+3.327,u,-68.465,.007);
        assert.ok(r>225&&r>g&&g>b);
      }
    }
  }
});
