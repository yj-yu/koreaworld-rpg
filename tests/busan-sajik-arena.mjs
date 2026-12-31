import assert from 'node:assert/strict';
import {checkCivic} from './helpers/civic-landmark.mjs';

const x=183773,z=263413,ry=-.551,deck=.691,low=-.367,ring=9.011,gallery=14.771;
const rise=.16;
const slope=u=>deck+(low-deck)*Math.max(0,Math.min(1,(u-33.763)/13.045));
const banks=[
  ...[11.313,16.184,21.055].map(u=>[u,48.029,0,1,deck]),
  ...[27.338,32.209].map(v=>[48.028,v,1,0,low]),
  [-27.983,48.029,0,1,ring],[24.955,48.029,0,1,ring],
  [48.028,24.413,1,0,ring],[.317,-48.249,0,-1,ring],[-48.211,-13.872,-1,0,ring],
  [14.484,48.029,0,1,gallery],[48.028,17.315,1,0,gallery],
];

await checkCivic({
  id:'busan-sajik-arena',x,z,ry,h:50.214,dem:33.5,
  entry:[34.471917,80.930136],hidden:[4],excludeYards:true,
  clearance:15,pathClearance:15,meshClearance:15,
  clearWalk:[[32.777,65.301,'계단 입구'],[10.935,65.471,'남쪽 계단'],
    [54.269,28.32,'수영장 쪽 출입구'],[-54.093,-13.774,'서쪽 출입구'],
    [.164,-54.346,'북쪽 출입구']],
  lookOut:banks.map(([u,v,a,d,y])=>[u+a*1.293,v+d*1.293,y,
    {yaw:Math.atan2(a,d),underHood:y===gallery||y===ring&&(u===24.955||v===24.413)}]),
  check({walk,wall,roof,sight,nightAt,nightBelow,dayBelow}){
    // Sample a line at the centre of every leaf. The same horizontal
    // position hosts doors at three heights on the open sides.
    for(const [u,v,a,d,y]of banks){
      for(const i of [-.375,-.125,.125,.375]){
        const t=i*(y<ring?4.043:4.337);
        const p=r=>[u+a*r+t*d,v+d*r-t*a];
        walk([[...p(.684),y],[...p(3.645),y]]);
        wall(...p(.202),y+1.733,true);
        sight?.(...p(2.839),y+1.955,...p(.254));
        if(nightAt){
          const [r,g,b]=nightAt(...p(2.374),y+1.955,...p(.254));
          assert.ok(r>14&&r>g&&g>b);
          const wash=nightAt(...p(2.374),y+3.111,...p(.25));
          assert.ok(wash[0]>190&&wash[2]>240,'door head '+[u,v,y]);
        }
      }
    }
    // Walk the three flights up and down on the centre line and at
    // both sides. Each riser and rest has its own collision height.
    let steps=0,lamps=0;
    function climb(u,v,a,d,width,high,flights,tread,rest){
      const pt=(r,t)=>[u+a*r+d*t,v+d*r-a*t];
      // The stair head is a wall when approached one floor below.
      // An open end lets the walker enter a void and jump several
      // steps when the descending flight reaches stepping height.
      const y=high===ring?deck:ring;
      for(const t of [-1.926,-.944,0,.944,1.926]){
        wall(...pt(.139,t),y+1.593,true);
        sight?.(...pt(-.719,t),y+3.998,...pt(0,t),.021);
      }
      if(nightAt)for(const t of [-.941,.941]){
        const [r,g,b]=nightAt(...pt(-.719,t),y+4.307,...pt(-.039,t));
        assert.ok(r>220&&g>170&&b<170);
      }
      const edges=[],stops=[-1.172];
      let p=0;
      for(let j=0;j<flights.length;j++){
        if(j>0){
          const y=high-rise*edges.length;
          roof?.(...pt(p+rest/2,0),y,.018,y+1.752);
          stops.push(p+rest/2);
          p+=rest;
        }
        for(let i=0;i<flights[j];i++){
          const y=high-rise*edges.length;
          p+=tread;
          edges.push(p);
          stops.push(p-tread/2);
          steps++;
          roof?.(...pt(p-tread/2,0),y,.017,y+1.74);
          for(const side of [-1,1]){
            const edge=side*(width/2-.143);
            wall(...pt(p-.217,edge),y+.474,true);
            if(i%3===0||i===flights[j]-1){
              const t=side*(width/2-.511);
              if(nightAt){
                const [r,g,b]=nightAt(...pt(p+.335,t),y-.072,...pt(p+.012,t));
                assert.ok(r>225&&g>170&&b<170,'tread lamp '+[u,v,i,j,side]);
              }
              lamps++;
            }
          }
        }
      }
      function height(x,z){
        const r=(x-u)*a+(z-v)*d;
        return high-rise*edges.filter(s=>s<r).length;
      }
      stops.push(p+2.147);
      // The corner post used to nudge players sideways on the
      // last step when they passed close to the handrail.
      for(const t of [-2.013,-1.667,0,1.667,2.013])
        walk(stops.map(s=>pt(s,t)),height);
    }
    climb(.254,65.1005,1,0,6.407,ring,[13,13,13,13],.46,1.92);
    climb(-4.127,52.837,-1,0,5.346,gallery,[18,18],.431,1.966);
    climb(52.836,3.317,0,-1,5.346,gallery,[18,18],.431,1.966);
    assert.equal(steps,124);
    assert.equal(lamps,96);
    for(const [i,u]of [.373,2.385,4.397,6.409].entries()){
      const y=deck+(i===0?.823:1.013);
      wall(u,48.673,y-.043,true);
      roof?.(u,48.638,y+.037,.014,y+1.466);
      sight?.(u+.386,51.227,deck+2.283,u+.386,48.25,.018);
      if(nightAt){
        const [r,g,b]=nightAt(u+.386,51.119,deck+2.283,u+.386,48.25);
        assert.ok(r>44&&r>g&&g>b,'counter '+i+' '+[r,g,b]);
        // Read the first visible surface through each lit digit and
        // along the metal shelf, including the lower first counter.
        const x=u+(i===0?.005:.088);
        const [red,,blue]=nightAt(x,51.117,deck+3.252,x,48.373);
        assert.ok(blue>241&&red>189,'number '+(i+1));
        const lamp=nightAt(u,51.112,y-.052,u,48.892);
        assert.ok(lamp[0]>231&&lamp[2]<162);
      }
    }
    for(const u of [7,18.25,29.577,34.47,39.842,45.419,50.487]){
      const y=slope(u);
      roof?.(u,54.518,y,.012,y+2.311);
    }
    for(const [u,v,y]of [[16.252,52.793,deck],[52.32,32.877,low],
      [34.121,51.671,ring],[50.72,25.251,ring],[17.269,50.862,gallery]]){
      wall(u,v,y+1.715,false);
      roof?.(u,v,y,.014,y+1.847);
    }
    roof?.(0,0,50.214,.018);
    roof?.(-.832,49.952,34.8,.5);
    for(const [u,v]of [[16.363,51.731],[51.825,29.513]]){
      if(nightBelow){
        const y=slope(u);
        const [r,g,b]=nightBelow(u,v,y,.015,y+2.27);
        const [day]=dayBelow(u,v,y,.015,y+2.27);
        assert.ok(day>80&&r>41&&r>g&&g>b);
      }
    }
    // The post at the foot of the broad stair stays clear of the
    // landing. Link the arcade to both ends of the sloping court.
    walk([[3.257,49.724,deck],[3.257,54.684,deck],[29.934,54.684,deck],
      [29.934,59.043,deck],[30.584,60.512,deck],[30.584,65.1,deck],[33.741,65.1,deck]]);
    walk([[31.417,65.101],[35.631,65.101],[35.631,57.234],[49.938,43.864],
      [50.596,41.226],[50.596,26.221]],slope);
  },
});
