// The four addresses share a skyline, but not a roof. Follow each
// doorstep to its own pad, including both of the 46-storey homes.
import assert from 'node:assert/strict';
import { checkFittedTowers } from './helpers/fitted-towers.mjs';

const sites=new Map([
  ['dogok-academy-suite',{
    tile:'13_17',index:25,center:[6534.652,8616.341],
    inward:[0,-1],landing:[-1.16,1.61,167.19],floors:51,
  }],
  ['dogok-acrovill-a',{
    tile:'12_17',index:62,center:[6419.54,8688.967],
    inward:[1,0],landing:[-2.64,-1.15,163.07],floors:46,
  }],
  ['dogok-acrovill-b',{
    tile:'12_17',index:60,center:[6465.579,8697.886],
    inward:[0,-1],landing:[-2.97,.08,163.07],floors:46,
  }],
  ['dogok-acrotel',{
    tile:'12_17',index:61,center:[6478.067,8656.2],
    inward:[-1,0],landing:[2.48,.91,132.2],floors:32,
  }],
]);

await checkFittedTowers(sites,'6_8',({site,u,v,h,roof,point,coll})=>{
  const clear=(x,z,y)=>{
    const p=point(x,z,y);
    assert.ok(!coll.push(p,.17,p.y),'unexpected wall at '+[x,z,y]);
  };
  if(site.floors===51){
    // The rim overhangs the round shaft. A square top would block
    // the corners, a cylinder extending down would close the gap.
    roof(u+10.72,v,h);
    clear(u+10.72,v,163);
    clear(u+9.2,v+9.2,166.8);
    for(const x of [-34.2,32.7])roof(x,.55,110.42);
    for(const x of [-24,23])roof(x,2,129.97);
    for(const x of [-16,14])roof(x,-3.1,145.91);
    roof(u,v+8.87,h);
  }else if(site.floors===32){
    roof(-8.63,7.21,121.58);
    roof(2,-11.4,131.23);
    roof(1.81,11.86,123.194);
    clear(-8.63,7.21,128);
  }else{
    const lower=7.43+31*(150.31-7.43)/44;
    const upper=7.43+36*(150.31-7.43)/44;
    const west=site.index===62;
    for(const [x,z,y] of west?[
      [-25,2,lower],[-17,-3,upper],[-17,1,upper+5.36],[6.11,-10,150.31],
    ]:[
      [9,19,lower],[1,14,upper],[-4,16,upper+5.36],[7.41,-7.4,150.31],
    ]){
      roof(x,z,y);
      clear(x,z,y+1);
    }
  }
});
console.log('Academy Suite, two Acrovill terraces and Acrotel roof levels and entrances');
