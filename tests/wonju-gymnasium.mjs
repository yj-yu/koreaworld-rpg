import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=85065,z=25241,ry=.664,deck=.376,upper=4.856;
const fl=45.466263,side=-42.828283,bay=17.740056;
const risers=[];
let p=bay;
for(const count of [9,10,9]){
  for(let i=0;i<count;i++){
    p+=.513;
    risers.push(p);
  }
  p+=2.342;
}
const stairs=(_,v)=>upper-.16*risers.filter(z=>v>z).length;
const angle=7*Math.PI/64;
const ticket=(offset,depth)=>{
  const r=46.357*Math.cos(Math.PI/64)+depth;
  return [r*Math.sin(angle)-offset*Math.cos(angle),r*Math.cos(angle)+offset*Math.sin(angle)];
};
await checkCivic({
  id:'wonju-gymnasium',x,z,ry,h:25.403,dem:157.3,
  entry:[-4.346268,46.120602],hidden:[15],excludeYards:true,
  clearance:24,pathClearance:16,meshClearance:16,
  clearWalk:[[0,50.5,'주출입구'],[-46,31,'테라스 계단'],[-46,1.4,'서쪽 테라스'],
    [-45.21,-12.713,'서쪽 출입구'],[14.291,54.21,'매표소 앞']],
  lookOut:[
    [-4.474,46.559,deck,{underHood:true}],[0,46.559,deck,{underHood:true}],
    [4.474,46.559,deck,{underHood:true}],
    [...ticket(0,1.675),deck,{yaw:angle}],
    [-43.816,0,deck,{yaw:-Math.PI/2,underHood:true}],
    [-43.816,2.695,upper,{yaw:-Math.PI/2}],
  ],
  check({walk,wall,roof,sight,nightAt,nightBelow,dayBelow}){
    for(const u of [-4.474,0,4.474]){
      for(const t of [-.375,-.125,.125,.375]){
        const k=u+t*3.864;
        walk([[k,fl+.647,deck],[k,49.812,deck]]);
        sight?.(k,48.893,deck+1.817,k,fl+.191);
        wall(k,fl+.16,deck+1.312,true);
      }
      walk([[u,46.283,deck],[u,60.238,deck]]);
    }
    for(const y of [deck,upper]){
      const banks=y===deck?[-11.768,0,11.768]:[-2.695,2.695];
      for(const centre of banks)for(const t of [-.375,-.125,.125,.375]){
        const v=centre+(y===deck?4.421:4.781)*t;
        walk([[side-.644,v,y],[-46.663,v,y]]);
        sight?.(-46.413,v,y+1.855,side-.191,v);
        wall(side-.17,v,y+1.36,true);
      }
      walk([[-45.445,-16,y],[-45.445,16,y]]);
    }
    wall(-48.349,.137,deck+1.58,false);
    wall(-48.349,.137,upper+.59,true);
    wall(-48.349,.137,upper+1.121,true);
    // The handrail continues above the curb. Leave daylight between
    // the posts instead of a solid wall up to the top of the rail.
    sight?.(-51.417,.73,upper+.764,side-.191,.73);
    sight?.(-51.417,.73,upper+1.127,-48.418,.73,.018);
    for(const [u,v]of [[-13.298,56.246],[14.588,56.246],[-49.879,37.412]]){
      wall(u,v,deck+2.437,true);
      roof?.(u,v-1.672,deck+5.963,.024);
    }
    for(const [u,v]of [[-18.105,56.723],[18.927,54.579]]){
      wall(u,v-.706,deck+.433,true);
      roof?.(u+.252,v-.709,deck+.469,.013);
    }
    walk([[-50.71,0,deck],[side-.857,0,deck]]);
    for(const u of [-47.661,-46.142,-44.334])walk([[u,16.262],[u,38.592]],stairs);
    for(const [i,v]of risers.entries()){
      const y=upper-.16*i;
      roof?.(-45.901,v-.23,y,.025,y+1.838);
      if(nightAt&&[0,3,6,8,9,12,15,18,19,22,25,27].includes(i)){
        const u=-48.369+.11+.243;
        const [red,green,blue]=nightAt(u,v+.41,y-.084,u,v+.012);
        assert.ok(red>225&&green>170&&blue<170,'tread lamp '+i);
      }
      wall(-48.393,v-.22,y+.575,true);
      wall(-43.49,v-.22,y+.611,true);
    }
    for(const [u,v]of [[0,46.835],[.241,53.8],[-45.125,2.273],[-45.192,-12.11]]){
      roof?.(u,v,deck,.023,deck+2.031);
    }
    roof?.(-45.185,2.523,upper,.022,upper+1.481);
    roof?.(0,0,25.403,.014);
    roof?.(0,24.052,23.895,.141);
    roof?.(0,45.543,18.58,.061);
    assert.equal(risers.length,28);
    // The post at the fold should not sit between a visitor coming
    // from the ticket side of the square and the name over the doors.
    if(sight)for(let j=-30;j<=30;j++)sight(6.423,59.235,deck+4.636,j*.17,fl+.281,.093);
    for(const s of [-1,1]){
      const a=s*1.053,y=deck+(s>0?.843:1.003);
      const eye=ticket(a,2.87),counter=ticket(a,.814);
      wall(...ticket(a,.772),y-.03,true);
      sight?.(...eye,y-.039,...counter);
      sight?.(...eye,deck+1.933,...ticket(a,.257));
      if(nightAt)assert.ok(nightAt(...eye,deck+2.49,...ticket(a,.267))[0]>200);
    }
    if(nightAt)for(const v of [-11.768,0,11.768]){
      const [red,green,blue]=nightAt(-46.612,v-2.524,deck+2.114,side-.204,v-2.524);
      assert.ok(red>220&&green>180&&blue<170);
    }
    if(dayBelow)for(const [u,v,y]of [
      [0,53,deck],[4.474,48.1,deck],[16.126,48.2,deck],
      [-45.889,7.53,deck],[-45.889,8.21,upper],
      [-45.889,bay-.594,upper],[-45.889,risers.at(-1)+.594,deck],
      [-45.889,risers[8]+.439,upper-9*.16],[-45.889,risers[18]+.439,upper-19*.16],
    ]){
      const [r,g,b]=dayBelow(u,v,y+.016,.009,y+1.557);
      assert.ok(r>g+32&&g>b+67,'warning or guidance surface '+[u,v,y]);
    }
  },
});
