import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=-21210,z=6533,ry=.052,deck=.861;
const head=51.761,foot=64.976,low=.071;
const toe=head+5*.461;
const stairs=(u,v)=>v<toe?deck-.158*Math.max(0,Math.floor((v-head)/.461))
 :low-.12*Math.max(0,Math.min((u-20.451)/(32.872-20.451),(v-toe)/(foot-toe)));
const ramp=(u,v)=>{
  const progress=Math.min(1,Math.max(0,(v-head)/(foot-head)));
  if(u>32.872)return deck-.91*progress;
  return deck-.79*progress+.21*Math.max(0,progress-(u+28.353)/(28.353-3.161));
};
const banks=[
  ...[12.798,18.971,25.144,31.317].map(u=>[u,35.331,0,1,4.702]),
  ...[8.221,14.061,19.901].map(v=>[49.733,v,1,0,4.377]),
  [-13.981,40.738,0,1,4.618],
];
await checkCivic({
  id:'samsan-world-gymnasium',x,z,ry,h:36.874,dem:7.5,
  entry:[-57*Math.sin(ry),57*Math.cos(ry)],hidden:[13],excludeYards:true,
  clearance:17,pathClearance:17,meshClearance:17,
  clearWalk:[[21.526,42.276,'정문'],[4.831,61.183,'계단 서편'],[21.719,54.161,'계단'],
    [55.233,14.223,'동쪽 출입구'],[-14.327,43.656,'낮은 출입구']],
  lookOut:banks.map(([u,v,a,d])=>[u+a*1.47,v+d*1.47,deck,{yaw:Math.atan2(a,d)}]),
  check({walk,wall,roof,sight,nightAt,nightBelow,dayBelow}){
    for(const [u,v,a,d,w]of banks){
      for(const offset of [-.375,-.125,.125,.375]){
        const t=offset*w,p=r=>[u+a*r+d*t,v+d*r-a*t];
        walk([[...p(.861),deck],[...p(5.035),deck]]);
        wall(...p(.218),deck+1.775,true);
        sight?.(...p(2.419),deck+2.13,...p(.236));
        roof?.(...p(2.131),deck,.018,deck+1.833);
        if(nightAt){
          const [r,g,b]=nightAt(...p(2.419),deck+2.13,...p(.236));
          assert.ok(r>14&&r>g&&g>b,'door '+[u,v,t]);
          const lamp=nightAt(...p(2.419),deck+3.112,...p(.232));
          assert.ok(lamp[0]>190&&lamp[2]>242,'light '+[u,v,t]);
        }
      }
    }
    const stops=[49.172,...[0,1,2,3,4].map(i=>head+(i+.5)*.461),54.316,61.984];
    for(const u of [11.578,12.798,18.971,20.976,22.736,25.144,31.317,32.049]){
      walk(stops.map(v=>[u,v]),stairs);
      for(const v of stops)roof?.(u,v,stairs(u,v),.016,deck+2.213);
    }
    for(const u of [10.768,21.82,32.872])wall(u,52.814,deck+.423,true);
    for(const u of [-17.662,1.014,6.819,10.113,33.584,37.28,43.291,59.187])
      walk([[u,48.412],[u,foot-.718]],ramp);
    for(const u of [10.768,32.872]){
      for(const v of [54.763,58.924,62.31])wall(u,v,deck+.052,true);
      wall(u,63.843,deck+.021,false);
    }
    walk([[-22.52,48.253,deck],[55.043,48.253,deck],[55.043,-30.199,deck]]);
    roof?.(-13.141,-31.305,36.874,.012);
    roof?.(-1.238,40.738,deck+5.336,.013,deck+7.517);
    if(nightBelow){
      const [a,b,c]=nightBelow(14.728,46.327,deck,.012,deck+1.824);
      const [day]=dayBelow(14.728,46.327,deck,.012,deck+1.824);
      assert.ok(a>5&&a<16&&a>=b&&b>=c&&day>118);
    }
    for(const [u,v]of [[64.092,11.689],[-28.27,45.675],[55.516,-32.724]])
      wall(u,v,deck+.664,true);
    for(const [u,v]of [[11.821,50.163],[34.421,51.629],[51.457,31.313]])
      wall(u,v,deck+1.694,false);
    assert.ok(Math.abs(ramp(7,foot)-low)<1e-8);
  },
});
